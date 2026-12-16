import { rename, rm, writeFile } from 'node:fs/promises'
import { afterEach, expect, it, vi } from 'vitest'
import { GET as lessons } from '@/app/api/lessons/route'
import { GET as practice } from '@/app/api/practice/route'
import { POST as grade } from '@/app/api/grade/route'
import { POST as review } from '@/app/api/review/route'
import { GET as deck } from '@/app/api/deck/route'
import { deckTsv } from '@/server/deck'
import { getContent } from '@/server/release'
import { buildRelease, prepareReview, verifyRelease } from '@/server/release-format'
import { readCandidate } from '../scripts/release-content'
import { temporaryRelease, testRelease } from './release-fixture'

const get = (path = '') => new Request('http://localhost/api/' + path, { headers: { host: 'example.org:3000' } })
const post = (data: object) => new Request(get(), {
  method: 'POST', headers: { host: 'example.org:3000', 'content-type': 'application/json' }, body: JSON.stringify(data),
})
let dir: string | undefined
async function start() {
  const fixture = await temporaryRelease()
  dir = fixture.dir
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('CONTENT_RELEASE_PATH', fixture.path)
  vi.stubEnv('REVIEW_SECRET', 'x'.repeat(32))
  vi.stubEnv('DISABLED_CARD_IDS', undefined)
  vi.stubEnv('ANKI_ENABLED', undefined)
  return fixture
}

afterEach(async () => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  if (dir) await rm(dir, { recursive: true, force: true })
  dir = undefined
})

it('chỉ tạo mẫu trống cho 10 bài thật, nguồn và kế hoạch khớp 100 thẻ', async () => {
  const candidate = await readCandidate()
  const template = prepareReview(candidate)
  expect(template).toHaveLength(10)
  expect(new Set(template.map(row => row.sha256)).size).toBe(10)
  for (const row of template) expect(row).toMatchObject({ author: '', reviewer: '', reviewedAt: '', decision: 'pending' })
  expect(() => buildRelease(candidate, template)).toThrow()
  candidate[0].cards[0].sourceIds = ['tsl12']
  expect(() => prepareReview(candidate)).toThrow(/nguồn/)
})

it('chặn thiếu quyết định, tự duyệt, thời điểm mơ hồ, phiên bản hoặc băm không khớp', async () => {
  const { lessons, approvals } = await testRelease()
  expect(() => buildRelease(lessons, approvals.slice(1))).toThrow()
  for (const change of [
    { decision: 'pending' }, { reviewer: ' TEST  AUTHOR ' }, { reviewer: '' }, { id: '02' },
    { reviewedAt: '2025-01-01T13:01:02' }, { reviewedAt: '2999-12-31T01:01:00Z' },
    { reviewedAt: '2025-02-30T10:15:00Z' }, { version: 2 }, { sha256: '0'.repeat(64) },
  ]) {
    expect(() => buildRelease(lessons, [{ ...approvals[0], ...change }, ...approvals.slice(1)])).toThrow()
  }
  lessons[0].pairs[0].a.explanationsVi[3] += '!'
  expect(() => buildRelease(lessons, approvals)).toThrow(/mã băm/)
})

it('không kèm dữ liệu thô, người học hay nháp, chặn sửa metadata và trường thừa', async () => {
  const release = await testRelease()
  expect(verifyRelease(release)).toEqual(release)
  expect(JSON.stringify(release)).not.toMatch(/needs_review|scenewords_id|entries|sessionId/)
  expect(() => verifyRelease({ ...release, events: [] })).toThrow()
  release.approvals[0].reviewer += '!'
  expect(() => verifyRelease(release)).toThrow(/băm/)
})

it('không quay về nháp khi cấu hình sai, tệp hỏng hoặc thay đổi sau lần đọc trước', async () => {
  const { path, release } = await start()
  vi.stubEnv('LOCAL_DRAFTS', '1')
  expect((await getContent('localhost')).mode).toBe('release')
  vi.stubEnv('REVIEW_SECRET', 'x'.repeat(31))
  expect((await getContent('localhost')).mode).toBe('unavailable')
  vi.stubEnv('REVIEW_SECRET', 'x'.repeat(32))
  vi.stubEnv('CONTENT_RELEASE_PATH', 'content/lessons.json')
  expect((await getContent('localhost')).mode).toBe('unavailable')
  vi.stubEnv('CONTENT_RELEASE_PATH', path)
  release.lessons[0].cards[0].word = 'modified'
  for (const data of [JSON.stringify(release), '{']) {
    await writeFile(path, data)
    expect((await getContent('localhost')).mode).toBe('unavailable')
    expect((await lessons(get())).status).toBe(503)
    expect((await deck(get())).status).toBe(503)
  }
})

it('không lộ đáp án và B, chặn nộp sai phiên bản, đổi bản rồi quay lại được', async () => {
  const next = await testRelease(2)
  const { path, release } = await start()
  async function activate(candidate: typeof release) {
    await writeFile(path + '.next', JSON.stringify(candidate), { flag: 'wx' })
    await rename(path + '.next', path)
  }
  vi.stubEnv('ANKI_ENABLED', '1')
  const publicLessons = await (await lessons(get())).json()
  expect(publicLessons).toHaveLength(10)
  expect(Object.keys(publicLessons[0]).sort()).toEqual(['cards', 'id', 'title', 'version'])
  const questions = await (await practice(get('practice?lessonId=01'))).json()
  expect(questions).toHaveLength(5)
  expect(Object.keys(questions[0]).sort()).toEqual(['id', 'options', 'prompt'])
  expect(JSON.stringify(questions)).not.toContain('TEST B')
  const input = { questionId: questions[0].id, selectedIndex: 0 }
  expect((await grade(post({ ...input, version: 2 }))).status).toBe(409)
  expect((await grade(post({ ...input, guessed: 1 }))).status).toBe(400)
  expect((await grade(post(input))).status).toBe(200)
  const ticket = await (await grade(post({ ...input, guessed: true }))).json()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.now() + 86400000)
  const open = () => review(post({ cardId: ticket.cardId, reviewToken: ticket.reviewToken }))
  await activate(next)
  expect((await grade(post(input))).status).toBe(404)
  expect((await open()).status).toBe(403)
  expect(await (await deck(get())).text()).toBe(deckTsv(next.lessons))
  await activate(release)
  expect((await grade(post(input))).status).toBe(200)
  expect((await open()).status).toBe(200)
  expect(await (await deck(get())).text()).toBe(deckTsv(release.lessons))
})

it('chỉ cho xem và chấm đúng B theo lịch 1, 3, 7 ngày Việt Nam, sai hoặc đoán về ngày mai', async () => {
  await start()
  const [lesson] = (await getContent('example.org')).lessons
  const [{ a, b, cardId }, other] = lesson.pairs
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2030-12-31T23:59:59+07:00'))
  const submit = (questionId: string, selectedIndex = 0, guessed = false, reviewToken?: string) =>
    grade(post({ questionId, version: lesson.version, selectedIndex, guessed, reviewToken }))
  const open = (reviewToken?: string, id = cardId) => review(post({ cardId: id, reviewToken }))
  expect(await (await submit(a.id)).json()).not.toHaveProperty('reviewToken')
  const { reviewToken: first } = await (await submit(a.id, 0, true)).json()
  expect(first).toMatch(/^1\.2031-01-01\./)
  expect((await (await submit(a.id, 1)).json()).reviewToken).toEqual(first)
  expect((await open(first)).status).toBe(403)
  expect((await submit(b.id, 0, false, first)).status).toBe(403)
  vi.setSystemTime(new Date('2031-01-01T00:00:00+07:00'))
  for (const invalid of [undefined, 'bad', first.replace('2031', '2030'), first.replace(/^1/, '7')]) {
    expect((await open(invalid)).status).toBe(403)
    expect((await submit(b.id, 0, false, invalid)).status).toBe(403)
  }
  expect((await open(first, other.cardId)).status).toBe(403)
  expect((await submit(other.b.id, 0, false, first)).status).toBe(403)
  expect(await (await open(first)).json()).toEqual({ id: b.id, prompt: b.prompt, options: b.options })
  const { reviewToken: second } = await (await submit(b.id, 0, false, first)).json()
  expect(second).toMatch(/^3\.2031-01-04\./)
  expect((await open(second)).status).toBe(403)
  vi.setSystemTime(new Date('2031-01-05T11:00:00+07:00'))
  expect((await (await submit(b.id, 1, false, second)).json()).reviewToken).toMatch(/^1\.2031-01-06\./)
  expect((await (await submit(b.id, 0, true, second)).json()).reviewToken).toMatch(/^1\.2031-01-06\./)
  const { reviewToken: third } = await (await submit(b.id, 0, false, second)).json()
  expect(third).toMatch(/^7\.2031-01-12\./)
  vi.setSystemTime(new Date('2031-01-12T00:00:00+07:00'))
  expect(await (await submit(b.id, 0, false, third)).json()).not.toHaveProperty('reviewToken')
})

it('chỉ mở cặp A và lời giải A sau khi đã chấm B đúng phiên bản và đến hạn', async () => {
  await start()
  const [lesson] = (await getContent('example.org')).lessons
  const { a, b, cardId } = lesson.pairs[0]
  const first = await grade(post({ questionId: a.id, selectedIndex: 1, version: lesson.version }))
  const answer = await first.json()
  expect(answer).not.toHaveProperty('comparison')
  expect(answer.reviewToken).toEqual(expect.any(String))
  const submit = (reviewToken = answer.reviewToken, version = lesson.version) =>
    grade(post({ questionId: b.id, selectedIndex: 1, reviewToken, version }))
  const early = await submit()
  expect(early.status).toBe(403)
  expect(await early.json()).not.toHaveProperty('comparison')
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.now() + 86400000)
  const question = await review(post({ cardId, reviewToken: answer.reviewToken }))
  expect(Object.keys(await question.json()).sort()).toEqual(['id', 'options', 'prompt'])
  for (const response of [await submit('invalid'), await submit(answer.reviewToken, lesson.version + 1)]) {
    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(await response.json()).not.toHaveProperty('comparison')
  }
  const graded = await submit()
  expect(graded.status).toBe(200)
  expect((await graded.json()).comparison).toEqual({
    question: { id: a.id, prompt: a.prompt, options: a.options },
    answer: { correctIndex: a.correctIndex, explanationsVi: a.explanationsVi },
  })
})

it('chặn Anki mặc định, xuất đúng 100 hàng và 9 cột cùng phiên bản đã duyệt, ẩn cả bài lỗi', async () => {
  const { release } = await start()
  expect((await deck(get())).status).toBe(404)
  vi.stubEnv('ANKI_ENABLED', '1')
  const response = await deck(get())
  expect(response.headers.get('content-type')).toMatch(/tab-separated-values; charset=utf-8/)
  expect(response.headers.get('cache-control')).toContain('no-store')
  const tsv = await response.text()
  expect(tsv).toEqual(deckTsv(release.lessons))
  const rows = tsv.trimEnd().split('\n').map(line => line.split('\t'))
  expect(rows).toHaveLength(100)
  expect(new Set(rows.map(row => row[0])).size).toBe(100)
  for (const row of rows) {
    expect(row).toHaveLength(9)
    expect(row[7]).toContain('Charles Browne')
    expect(row[7]).toContain('CC BY-SA 4.0')
    expect(row[8]).toBe('1')
  }
  expect(rows.filter(row => row[7].includes('Dictation Trainer'))).toHaveLength(80)
  const { cards, pairs } = (await getContent('localhost')).lessons[0]
  vi.stubEnv('DISABLED_CARD_IDS', ' ' + cards[9].id + ', ' + rows[10][0])
  expect(await (await lessons(get())).json()).toHaveLength(8)
  expect((await practice(get('practice?lessonId=01'))).status).toBe(404)
  expect((await grade(post({ questionId: pairs[0].a.id, selectedIndex: 0 }))).status).toBe(404)
  expect((await review(post({ cardId: cards[0].id }))).status).toBe(404)
  expect((await deck(get())).status).toBe(404)
  vi.stubEnv('CONTENT_RELEASE_PATH', undefined)
  vi.stubEnv('DISABLED_CARD_IDS', undefined)
  vi.stubEnv('LOCAL_DRAFTS', '1')
  expect((await deck(new Request('http://localhost/api/deck'))).status).toBe(404)
  expect((await lessons(get())).status).toBe(403)
})

it('tạm dừng Anki như CLI khi danh sách chặn chỉ có dấu phẩy, ngừng phục vụ khi ẩn hết bài', async () => {
  const { release } = await start()
  vi.stubEnv('ANKI_ENABLED', '1')
  vi.stubEnv('DISABLED_CARD_IDS', ' , ')
  expect((await deck(get())).status).toBe(404)
  expect(await (await lessons(get())).json()).toHaveLength(10)
  vi.stubEnv('DISABLED_CARD_IDS', release.lessons.map(lesson => lesson.cards[9].id).join(','))
  expect((await lessons(get())).status).toBe(503)
  expect((await deck(get())).status).toBe(503)
  vi.stubEnv('DISABLED_CARD_IDS', '')
  expect((await deck(get())).status).toBe(200)
})

it('TSV giữ ID khi sửa nghĩa và giữ nguyên số cột với tab, xuống dòng và dấu ngoặc kép', async () => {
  const { lessons } = await testRelease()
  const rows = () => deckTsv(lessons).trimEnd().split('\n')
  const before = rows()
  lessons[0].cards[0].meaningVi = 'thử\t"nghĩa"\r\nmới'
  const after = rows()
  expect(after).toHaveLength(100)
  expect(after.slice(1)).toEqual(before.slice(1))
  expect(after[0].split('\t')).toHaveLength(9)
  expect(after[0].split('\t')[0]).toBe(before[0].split('\t')[0])
  expect(after[0].split('\t')[3]).toBe('"thử ""nghĩa"" mới"')
})
