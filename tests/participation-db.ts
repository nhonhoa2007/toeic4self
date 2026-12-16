import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { Client } from 'pg'
import { POST as event, DELETE as erase } from '../src/app/api/events/route'
import { POST as issue, GET as inbox } from '../src/app/api/issues/route'
import { getContent } from '../src/server/release'
import { checkDatabase } from '../src/server/participation'

const socket = process.env.OPERATIONS_TEST_SOCKET
assert(socket && /^\/tmp\/toeic-ops\.[a-zA-Z0-9]{8}$/.test(socket), 'Chỉ chạy qua scripts/test-operations.sh')
const connectionString = 'postgresql://test_ops@localhost:5432/postgres?host=' + socket
assert(process.env.DATABASE_URL === connectionString, 'Môi trường thử không đúng.')
const db = new Client({ connectionString })
function ops(...args: string[]) {
  return JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/operations.ts', ...args], {
    encoding: 'utf8', env: { ...process.env, DATABASE_URL: connectionString },
  }))
}

async function submit(handler: typeof event, data: object | string, status = 200, agent = 'test', host = '127.0.0.1:3000') {
  const response = await handler(new Request('http://localhost/', {
    method: handler === erase ? 'DELETE' : 'POST', headers: { 'Content-Type': 'application/json', 'user-agent': agent, host },
    body: typeof data === 'string' ? data : JSON.stringify(data),
  }))
  assert.equal(response.status, status)
  if (status === 200) assert.deepEqual(await response.json(), { ok: true })
}

async function verifyThresholds() {
  // 50 người đã qua D7. 20 người đầu sai 50 cặp, 10 người đầu quay lại đúng D7.
  await db.query(`WITH people AS (
      SELECT n, sha256(n::text::bytea) AS browser, gen_random_uuid() AS session,
        CASE WHEN n <= 20 THEN 'video' WHEN n <= 39 THEN 'community' ELSE 'anki' END AS source
      FROM generate_series(1,50) n
    ), activity AS (
      SELECT *, step BETWEEN 1 AND CASE WHEN n <= 10 THEN 3 WHEN n <= 20 THEN 2 ELSE 0 END AS missed
      FROM people CROSS JOIN generate_series(0,6) step
    )
    INSERT INTO participation.events (browser_hash, session_id, cohort, source, lesson_id, version,
      received_at, kind, card_id, question_id, variant, correct, guessed, first_start, first_miss)
    SELECT browser, session, 'public', source, '01', 1,
      current_date - 29 + time '00:00' + CASE WHEN step=6 THEN interval '30 min 4 sec' ELSE step * interval '1 second' END,
      CASE WHEN step=0 THEN 'lesson_started' WHEN step=6 THEN 'explanation_opened' ELSE 'answer_submitted' END,
      CASE WHEN step>0 THEN 'card-' || least(step,5) END, CASE WHEN step>0 THEN 'a-' || least(step,5) END,
      CASE WHEN step>0 THEN 'A' END, CASE WHEN step BETWEEN 1 AND 5 THEN NOT missed END,
      CASE WHEN step BETWEEN 1 AND 5 THEN false END, step=0, missed FROM activity
    UNION ALL
    SELECT browser, gen_random_uuid(), 'public', source, '01', 1,
      current_date - 29 + CASE WHEN n<=10 THEN 7 ELSE 1 END + time '00:00',
      'review_answered', 'card-' || step, 'b-' || step, 'B', true, n>10, false, false
    FROM activity WHERE missed`)
  const day = (await db.query('SELECT (current_date - 29)::text AS day')).rows[0].day
  const result = ops('report', day, day)
  const [, small, enough, all] = result.totals
  assert.deepEqual([small.source, small.eligible_d7, small.completed_pct, small.d7_pct], ['community',19,null,null])
  assert.deepEqual([enough.source, enough.eligible_d7, enough.completed_pct, enough.d7_pct], ['video',20,100,50])
  assert.deepEqual([all.starts, all.completions, all.eligible_d7, all.returned_d7, all.d7_pct], [50,50,50,10,20])
  assert.deepEqual([all.missed_pairs, all.tried_b, all.reused_b, all.reused_pct], [50,50,30,60])
  assert.deepEqual(result.recent_pairs, [{ cohort: 'public', reviewers: 20, tried_b: 50 }])
  assert.equal(result.top_wrong.length, 3)
  assert.equal(ops('purge').removed, 0)
  assert.deepEqual(ops('report', day, day), result)
}

async function verifyFirstBExposure() {
  // B đã học sau một A đoán đúng không thể trở thành câu mới sau một A sai về sau.
  const browser = Buffer.alloc(32, 97)
  await db.query(`INSERT INTO participation.events
      (browser_hash, session_id, cohort, source, lesson_id, version, received_at,
       kind, card_id, question_id, variant, correct, guessed, first_start, first_miss)
    SELECT $1, gen_random_uuid(), 'public', 'origin', '01', 1,
      current_date - 14 + n * interval '1 day',
      CASE WHEN n % 2 = 0 THEN 'answer_submitted' ELSE 'review_answered' END,
      'first-b-card', CASE WHEN n % 2 = 0 THEN 'first-b-a' ELSE 'first-b-b' END,
      CASE WHEN n % 2 = 0 THEN 'A' ELSE 'B' END, n <> 2, n = 0, false, n = 2
    FROM generate_series(0,3) n`, [browser])
  const result = await db.query(`SELECT
      count(*) FILTER (WHERE mature AND first_miss) AS missed,
      count(*) FILTER (WHERE mature AND tried) AS tried,
      count(*) FILTER (WHERE mature AND tried AND reused) AS reused
    FROM participation.outcomes WHERE browser_hash = $1`, [browser])
  assert.deepEqual(result.rows[0], { missed: '1', tried: '0', reused: '0' })
}

async function run() {
  await db.connect()
  assert.equal((await db.query('SHOW unix_socket_directories')).rows[0].unix_socket_directories, socket)
  assert.equal((await db.query('SHOW listen_addresses')).rows[0].listen_addresses, '')
  await db.query("SET TIME ZONE 'Asia/Ho_Chi_Minh'")
  // Chỉ các yêu cầu HTTP dùng quyền hạn chế của tài khoản web.
  process.env.DATABASE_URL = connectionString.replace('test_ops@', 'learner_api@')
  assert(await checkDatabase())
  assert.equal(inbox().status, 405)
  const [lesson] = (await getContent('127.0.0.1:3000')).lessons
  const [pair, other] = lesson.pairs
  const ref = { lessonId: lesson.id, version: lesson.version }
  const item = { ...ref, questionId: pair.a.id, cardId: pair.cardId }
  const report = { ...item, requestId: randomUUID(), type: 'answer' }
  const sample = { ...ref, browserId: randomUUID(), consent: true, sessionId: randomUUID(), source: 'community', name: 'lesson_started' }
  process.env.ANALYTICS_ENABLED = '0'
  await submit(event, sample, 204)
  await Promise.all([submit(issue, report), submit(issue, report)])
  await submit(issue, { ...report, email: 'test' }, 400)
  await submit(issue, { ...report, version: ref.version + 1 }, 409)
  await submit(issue, { ...report, cardId: other.cardId }, 400)
  await submit(issue, { ...report, browserId: sample.browserId }, 400)
  await submit(issue, { ...report, sessionId: sample.sessionId }, 400)
  process.env.DISABLED_CARD_IDS = pair.cardId
  await submit(issue, report, 404)
  delete process.env.DISABLED_CARD_IDS
  await submit(issue, report, 503, 'test', 'outside.invalid')
  const issues = ops('issues')
  assert.equal(issues.length, 1)
  const id = issues[0].id
  assert.equal(ops('issues',id,'confirmed','blocking').blocking, true)
  process.env.ANALYTICS_ENABLED = '1'
  process.env.COHORT = 'internal'
  await submit(event, sample, 204)
  process.env.COHORT = 'closed'
  await submit(event, sample, 204, 'Googlebot/2.1')
  await submit(event, { ...sample, consent: false }, 400)
  await submit(event, { ...sample, text: 'x'.repeat(3000) }, 400)
  await submit(event, { ...sample, source: 'extra' }, 400)
  await submit(event, { ...sample, cohort: 'public' }, 400)
  await submit(event, { ...sample, name: 'explanation_opened' }, 400)
  await submit(event, { ...sample, ...item, name: 'review_answered', correct: true, guessed: true }, 400)
  assert.equal((await db.query('SELECT * FROM participation.events')).rowCount, 0)
  for (const [i,source] of ['community','video','anki'].entries()) {
    const start = { ...sample, source, browserId: i === 0 ? sample.browserId : randomUUID(), sessionId: randomUUID() }
    await Promise.all([submit(event, start), submit(event, start)])
    for (const [index,p] of lesson.pairs.entries()) {
      const answer = { ...start, source: 'origin', name: 'answer_submitted', questionId: p.a.id, cardId: p.cardId,
        correct: index > 0, guessed: index === 1 }
      await submit(event, answer)
      await submit(event, { ...answer, correct: !answer.correct })
    }
    await submit(event, { ...start, name: 'lesson_completed' })
    await submit(event, { ...start, name: 'explanation_opened', ...item })
    if (!i) await submit(event, { ...start, name: 'issue_reported', ...item })
    const days = [30, 7, 10][i]
    await db.query(`UPDATE participation.events SET received_at = current_date - $2::int + time '00:01'
      + CASE WHEN $2 = 10 AND kind = 'explanation_opened' THEN interval '30 minutes' ELSE interval '0' END
      WHERE session_id = $1`, [start.sessionId, days])
    const review = { ...start, name: 'review_answered', questionId: pair.b.id, cardId: pair.cardId, correct: true,
      guessed: i === 2, sessionId: randomUUID() }
    await submit(event, review)
    await db.query(`UPDATE participation.events SET received_at = current_date - $2::int + time '00:00'
      WHERE session_id = $1`, [review.sessionId, days - 7])
    await submit(event, { ...start, sessionId: randomUUID() })
    if (i === 2) await submit(event, { ...review, guessed: false, sessionId: randomUUID() })
  }
  const before = ops('report')
  const totals = before.totals.at(-1)
  assert.deepEqual([totals.starts,totals.completions,totals.eligible_d7,totals.returned_d7], [3,2,1,1])
  assert.deepEqual([totals.missed_pairs,totals.tried_b,totals.reused_b,totals.reported], [2,2,1,1])
  assert.deepEqual(before.totals.slice(0,3).map((r: {source:string}) => r.source), ['anki','community','video'])
  assert.equal(before.totals[0].d7_pct, null)
  assert.equal(before.top_wrong[0].wrong, 3)
  assert.equal(before.quality.at(-1).open_blocking, 1)
  assert.equal(before.versions[0].confirmed_per_1000, 52.63)
  assert.equal(before.recent_pairs[0].reviewers, 1)
  assert.equal(ops('report', before.today_vn, before.today_vn).totals[0].eligible_d7, 0)
  assert.equal(ops('purge').removed, 9)
  assert.equal(ops('purge').removed, 0)
  assert.deepEqual(ops('report'), before)
  assert.equal((await db.query('SELECT FROM participation.events WHERE day < current_date - 29')).rowCount, 0)
  assert.equal((await db.query("SELECT FROM participation.archive WHERE source='community' AND returned_d7=1")).rowCount, 1)
  assert.equal((await db.query(`SELECT FROM information_schema.columns WHERE table_schema='participation'
    AND table_name='archive' AND column_name IN ('browser_hash','session_id','received_at','digest')`)).rowCount, 0)
  const archived = (await db.query('SELECT * FROM participation.archive ORDER BY dimension, question_id')).rows
  const fresh = { ...sample, browserId: randomUUID() }
  await submit(event, fresh)
  process.env.COHORT = 'public'
  await submit(event, fresh)
  assert.equal((await db.query('SELECT FROM participation.events WHERE session_id=$1', [sample.sessionId])).rowCount, 2)
  assert.equal(ops('report').totals.at(-1).cohort, 'public')
  process.env.ANALYTICS_ENABLED = '0'
  process.env.DISABLED_CARD_IDS = pair.cardId
  const key = { browserId: fresh.browserId }
  await submit(erase, { ...key, sessionId: sample.sessionId }, 400)
  await submit(erase, { browserId: key.browserId.toUpperCase() })
  assert.equal((await db.query('SELECT FROM participation.events WHERE session_id=$1', [sample.sessionId])).rowCount, 0)
  await submit(erase, key)
  delete process.env.DISABLED_CARD_IDS
  process.env.ANALYTICS_ENABLED = '1'
  await submit(event, fresh, 409)
  assert.deepEqual(ops('report'), before)
  assert.equal((await db.query(`SELECT FROM participation.erased
    WHERE expires_at - now() BETWEEN interval '9 minutes 50 seconds' AND interval '10 minutes'`)).rowCount, 1)
  await db.query("UPDATE participation.erased SET expires_at=now() - interval '1 second'")
  await submit(event, fresh)
  assert.equal(ops('purge').removed, 0)
  assert.equal((await db.query('SELECT FROM participation.erased')).rowCount, 0)
  await submit(erase, key)
  assert.equal(ops('issues',id,'fixed').state, 'fixed')
  const fixed = ops('report').versions[0]
  assert.deepEqual([fixed.confirmed, fixed.open_answer, fixed.open_blocking], [1,0,0])
  // Xóa phần chi tiết còn lại của chính người đã được gộp ở ngày -30.
  await submit(erase, { browserId: sample.browserId })
  assert.deepEqual((await db.query('SELECT * FROM participation.archive ORDER BY dimension, question_id')).rows, archived)
  assert.equal(ops('report').versions[0].answers, fixed.answers - 1)
  assert.equal(ops('issues').length, 1)
  await submit(event, { ...sample, browserId: randomUUID(), startedIn: ['public'] })
  assert.equal(ops('report').totals.at(-1).starts, 0)
  await verifyThresholds()
  await verifyFirstBExposure()

  const burst = { ...sample, sessionId: randomUUID(), browserId: randomUUID() }
  await submit(event, JSON.stringify(burst).padEnd(2049), 400)
  await submit(event, JSON.stringify(burst).padEnd(2048))
  await db.query(`INSERT INTO participation.events (browser_hash, session_id, cohort, source, kind, first_start, first_miss)
    SELECT browser_hash, gen_random_uuid(), cohort, source, 'deck_downloaded', false, false
    FROM participation.events CROSS JOIN generate_series(1,88) WHERE session_id=$1`, [burst.sessionId])
  await submit(event, { ...burst, sessionId: randomUUID() })
  await submit(event, { ...burst, sessionId: randomUUID() }, 429)
  await db.query("UPDATE participation.events SET received_at=now() - interval '61 seconds' WHERE session_id=$1", [burst.sessionId])
  await submit(event, { ...burst, sessionId: randomUUID() })

  // Đặt mốc phút kế tiếp để phép thử giới hạn không phụ thuộc lúc đổi phút.
  await db.query(`UPDATE participation.limits SET minute=now() + interval '1 minute',
    total=CASE action WHEN 'issue' THEN 59 WHEN 'event' THEN 1199 ELSE 119 END`)
  for (const [handler, body] of [[issue, report], [event, { ...sample, browserId: randomUUID() }], [erase, key]] as const) {
    await submit(handler, body)
    await submit(handler, body, 429)
  }
  await db.query("UPDATE participation.limits SET minute=now() - interval '2 minutes'")
  await submit(issue, { ...report, requestId: randomUUID() })
  assert.equal((await db.query("SELECT total FROM participation.limits WHERE action='issue'")).rows[0].total, 1)
  console.log('50 người đủ D7, 10 quay lại. 20 người thử 50 cặp, 30 lần B đúng không đoán. Giữ đủ 30 ngày.')
  console.log('Đạt kiểm thử ba kênh, D7, A/B, chống trùng, giới hạn, xóa, gộp ngày và hộp lỗi.')
}

run().finally(() => db.end())
