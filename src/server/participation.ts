import { createHash } from 'node:crypto'
import { Pool, type PoolClient } from 'pg'
import { z } from 'zod'
import { issueTypes, type ContentRef } from '@/lib/participation'
import { failure, json } from './api'
import { getContent } from './release'

const id = z.string().min(1).max(128)
const reference = { lessonId: id, version: z.int32().positive(), cardId: id.optional(), questionId: id.optional() }
const issue = z.strictObject({ ...reference, requestId: z.uuid(), type: z.enum(issueTypes) })
const deletion = z.strictObject({ browserId: z.uuidv4() })
const consent = {
  ...deletion.shape, sessionId: z.uuid(), consent: z.literal(true),
  source: z.enum(['community', 'video', 'anki', 'origin']),
}
const event = z.discriminatedUnion('name', [
  z.strictObject({ ...consent, name: z.literal('deck_downloaded') }),
  z.strictObject({ ...consent, ...reference, name: z.literal('lesson_started'), startedIn: z.array(z.enum(['closed','public'])).max(2).optional() }),
  z.strictObject({ ...consent, ...reference, name: z.enum(['lesson_completed', 'issue_reported']) }),
  z.strictObject({ ...consent, ...reference, name: z.literal('explanation_opened'), questionId: id }),
  z.strictObject({
    ...consent, ...reference, name: z.enum(['answer_submitted', 'review_answered']),
    cardId: id, questionId: id, correct: z.boolean(), guessed: z.boolean(),
  }),
])

let pool: Pool | undefined
function database() {
  const connectionString = process.env.DATABASE_URL?.trim()
  if (!connectionString) throw new Error('Thiếu DATABASE_URL.')
  if (!pool) {
    pool = new Pool({ connectionString, max: 5, connectionTimeoutMillis: 2000, statement_timeout: 3000, allowExitOnIdle: true })
    pool.on('error', () => console.error('Mất kết nối kho phản hồi.'))
  }
  return pool
}

export async function checkDatabase(): Promise<boolean> {
  try {
    await database().query(`SELECT e.first_start, i.state, l.total, d.expires_at
      FROM participation.events e, participation.issues i, participation.limits l, participation.erased d LIMIT 0`)
    return true
  } catch {
    return false
  }
}

function group() {
  const value = process.env.COHORT
  return value === 'public' || value === 'closed' ? value : 'internal'
}

const badRequest = () => failure(400, 'Dữ liệu không hợp lệ.')
const unavailable = () => failure(503, 'Chưa kết nối được. Vui lòng thử lại sau.')
const limited = () => failure(429, 'Quá nhiều yêu cầu. Vui lòng thử lại sau một phút.')
const ok = () => json({ ok: true })
const bot = /bot\b|crawler|spider|slurp|headlesschrome|lighthouse|facebookexternalhit|preview|bingbot|googlebot/i

// Đếm cả nội dung truyền từng phần, không tin riêng Content-Length.
async function read<T>(request: Request, schema: z.ZodType<T>): Promise<T | null> {
  if (!request.body || !/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '')) return null
  const reader = request.body.getReader()
  const bytes = new Uint8Array(2048)
  let offset = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (offset + value.length > bytes.length) {
        void reader.cancel().catch(() => {})
        return null
      }
      bytes.set(value, offset)
      offset += value.length
    }
    return schema.parse(JSON.parse(new TextDecoder().decode(bytes.subarray(0, offset))))
  } catch {
    return null
  } finally {
    reader.releaseLock()
  }
}

async function validate(request: Request, ref: ContentRef | null) {
  const content = await getContent(request.headers.get('host') ?? new URL(request.url).host)
  if (content.mode === 'unavailable') return failure(503, 'Bài học chưa sẵn sàng.')
  if (!ref) return content.ankiEnabled ? {} : badRequest()
  const lesson = content.lessons.find(item => item.id === ref.lessonId)
  if (!lesson) return failure(404, 'Không tìm thấy bài học.')
  if (ref.version !== lesson.version) return failure(409, 'Phiên bản đã thay đổi. Vui lòng tải lại bài.')
  if (ref.cardId && !lesson.cards.some(card => card.id === ref.cardId)) return badRequest()
  if (!ref.questionId) return { cardId: ref.cardId }
  const pair = lesson.pairs.find(item => item.a.id === ref.questionId || item.b.id === ref.questionId)
  if (!pair || (ref.cardId && pair.cardId !== ref.cardId)) return badRequest()
  return { cardId: pair.cardId, variant: pair.a.id === ref.questionId ? 'A' : 'B' }
}

// Hạn mức dùng chung cho các tiến trình, tách riêng từng loại yêu cầu và không dùng IP.
async function allowed(action: 'event' | 'issue' | 'erase', limit: number) {
  const result = await database().query(
    `INSERT INTO participation.limits AS l (action, minute, total) VALUES ($1, date_trunc('minute', now()), 1)
     ON CONFLICT (action) DO UPDATE SET minute = greatest(l.minute, excluded.minute),
       total = CASE WHEN l.minute < excluded.minute THEN 1 ELSE l.total + 1 END
     WHERE l.minute < excluded.minute OR l.total < $2 RETURNING total`, [action, limit])
  return result.rowCount === 1
}

export async function receiveIssue(request: Request) {
  const input = await read(request, issue)
  if (!input) return badRequest()
  try {
    const ref = await validate(request, input)
    if (ref instanceof Response) return ref
    if (!await allowed('issue', 60)) return limited()
    await database().query(
      `INSERT INTO participation.issues (request_id, cohort, lesson_id, version, card_id, question_id, kind)
       VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (request_id) DO NOTHING`,
      [input.requestId, group(), input.lessonId, input.version, ref.cardId, input.questionId, input.type])
    return ok()
  } catch {
    return unavailable()
  }
}

// Chỉ giữ SHA-256 của khóa ngẫu nhiên. Khóa xóa trễ dùng miền băm riêng.
async function withBrowser(browserId: string, write: (db: PoolClient, hash: Buffer, erased: Buffer) => Promise<Response>) {
  const hash = createHash('sha256').update(browserId.toLowerCase()).digest()
  const erased = createHash('sha256').update('erased:' + browserId.toLowerCase()).digest()
  const db = await database().connect()
  try {
    await db.query('BEGIN')
    await db.query('SELECT pg_advisory_xact_lock($1)', [hash.readBigInt64BE()])
    const result = await write(db, hash, erased)
    await db.query('COMMIT')
    return result
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  } finally {
    db.release()
  }
}

export async function eraseEvents(request: Request) {
  const input = await read(request, deletion)
  if (!input) return badRequest()
  try {
    if (!await allowed('erase', 120)) return limited()
    return await withBrowser(input.browserId, async (db, hash, erased) => {
      await db.query('DELETE FROM participation.events WHERE browser_hash = $1', [hash])
      await db.query(`INSERT INTO participation.erased VALUES ($1, clock_timestamp() + interval '10 minutes')
        ON CONFLICT (digest) DO UPDATE SET expires_at = excluded.expires_at`, [erased])
      return ok()
    })
  } catch {
    return unavailable()
  }
}

export async function receiveEvent(request: Request) {
  const cohort = group()
  if (process.env.ANALYTICS_ENABLED !== '1' || !process.env.DATABASE_URL?.trim() || cohort === 'internal' ||
      bot.test(request.headers.get('user-agent') ?? '')) return new Response(null, { status: 204 })
  const input = await read(request, event)
  if (!input) return badRequest()
  try {
    const lesson = input.name === 'deck_downloaded' ? null : input
    const ref = await validate(request, lesson)
    if (ref instanceof Response) return ref
    if ((input.name === 'answer_submitted' && ref.variant !== 'A') ||
      (input.name === 'review_answered' && ref.variant !== 'B') ||
      (['lesson_started', 'lesson_completed'].includes(input.name) && (ref.cardId || lesson?.questionId))) return badRequest()
    if (!await allowed('event', 1200)) return limited()
    return await withBrowser(input.browserId, async (db, hash, erased) => {
      const previous = await db.query(
        `SELECT EXISTS (SELECT FROM participation.erased WHERE digest = $1 AND expires_at > now()) AS erased,
          (SELECT count(*) FROM participation.events WHERE browser_hash = $2 AND received_at > now() - interval '1 minute') AS recent`,
        [erased, hash])
      if (previous.rows[0].erased) return failure(409, 'Khóa đã xóa.')
      if (Number(previous.rows[0].recent) >= 90) return limited()
      await db.query(
        `WITH past AS (SELECT * FROM participation.events WHERE browser_hash = $1 AND cohort = $2)
         INSERT INTO participation.events
          (browser_hash, cohort, session_id, source, kind, lesson_id, version, card_id, question_id,
           variant, correct, guessed, first_start, first_miss)
         SELECT $1,$2,$3,coalesce((SELECT source FROM past ORDER BY id LIMIT 1),$4),$5,$6,$7,$8,$9,$10,$11,$12,
           $5 = 'lesson_started' AND NOT $13::boolean AND NOT EXISTS (SELECT FROM past WHERE kind = 'lesson_started'),
           $5 = 'answer_submitted' AND $11 IS FALSE AND NOT EXISTS (
             SELECT FROM past WHERE kind = 'answer_submitted' AND NOT correct AND card_id = $8 AND version = $7)
         ON CONFLICT DO NOTHING`,
        [hash, cohort, input.sessionId, input.source, input.name, lesson?.lessonId, lesson?.version, ref.cardId,
          lesson?.questionId, ref.variant, 'correct' in input ? input.correct : null, 'guessed' in input ? input.guessed : null,
          input.name === 'lesson_started' && !!input.startedIn?.includes(cohort)])
      const response = ok()
      if (input.name === 'lesson_started') response.headers.set('X-Started-In', cohort)
      return response
    })
  } catch {
    return unavailable()
  }
}
