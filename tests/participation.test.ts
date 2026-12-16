import { randomUUID } from 'node:crypto'
import { Pool } from 'pg'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { POST as event, DELETE as erase } from '@/app/api/events/route'
import { POST as issue, GET as inbox } from '@/app/api/issues/route'
import { loadDrafts } from '@/server/lessons'

function post(input: unknown, headers: Record<string, string> = {}, method = 'POST') {
  return new Request('http://localhost/api/', {
    method, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(input),
  })
}

beforeEach(() => {
  vi.stubEnv('CONTENT_RELEASE_PATH', undefined)
  vi.stubEnv('DISABLED_CARD_IDS', undefined)
  vi.stubEnv('ANALYTICS_ENABLED', '1')
  vi.stubEnv('COHORT', 'closed')
  vi.stubEnv('DATABASE_URL', 'postgresql://unused.invalid/test')
  // Chỉ thay I/O bên ngoài; vẫn chạy kiểm tra nội dung và các nhánh HTTP thật.
  vi.spyOn(Pool.prototype, 'query').mockImplementation(() => { throw new Error('offline') })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

async function payloads() {
  const [lesson] = await loadDrafts()
  const [pair, other] = lesson.pairs
  const ref = { lessonId: lesson.id, version: lesson.version, cardId: pair.cardId, questionId: pair.a.id }
  const key = { browserId: randomUUID() }
  return {
    pair, other, ref, key,
    report: { ...ref, requestId: randomUUID(), type: 'answer' },
    sample: { ...key, sessionId: randomUUID(), consent: true, source: 'community', name: 'answer_submitted',
      ...ref, correct: false, guessed: false },
  }
}

it('không ghi đo khi tắt, nhóm nội bộ hoặc bot; thiếu đồng ý bị từ chối', async () => {
  const { sample } = await payloads()
  vi.stubEnv('ANALYTICS_ENABLED', '0')
  expect((await event(post(sample))).status).toBe(204)
  vi.stubEnv('ANALYTICS_ENABLED', '1')
  vi.stubEnv('COHORT', 'internal')
  expect((await event(post(sample))).status).toBe(204)
  vi.stubEnv('COHORT', 'closed')
  expect((await event(post(sample, { 'user-agent': 'Googlebot/2.1' }))).status).toBe(204)
  expect((await event(post({ ...sample, consent: false }))).status).toBe(400)
  const missing: Partial<typeof sample> = { ...sample }
  delete missing.consent
  expect((await event(post(missing))).status).toBe(400)
  const unavailable = await event(post(sample))
  expect(unavailable.status).toBe(503)
  expect(await unavailable.json()).toEqual({ error: expect.not.stringContaining('offline') })
})

it('chặn nguồn ngoài và JSON quá lớn ở đo lường, báo lỗi và xóa', async () => {
  const { sample, report, key } = await payloads()
  for (const [handler, input, method] of [[event, sample, 'POST'], [issue, report, 'POST'], [erase, key, 'DELETE']] as const) {
    for (const headers of [{ origin: 'https://outside.invalid' }, { 'sec-fetch-site': 'cross-site' }] as Record<string, string>[]) {
      const response = await handler(post(input, headers, method))
      expect(response.status).toBe(400)
      expect(response.headers.get('cache-control')).toContain('no-store')
    }
    expect((await handler(new Request('http://localhost/api/', {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input).padEnd(2049),
    }))).status).toBe(400)
  }
})

it('báo lỗi không cần đồng ý hoặc email, hộp lỗi không mở cho khách', async () => {
  const { report, sample } = await payloads()
  vi.stubEnv('ANALYTICS_ENABLED', '0')
  expect(inbox().status).toBe(405)
  expect((await issue(post(report))).status).toBe(503)
  expect((await issue(post({ ...report, email: 'person@example.invalid' }))).status).toBe(400)
  expect((await issue(post({ ...report, browserId: sample.browserId }))).status).toBe(400)
  expect((await issue(post({ ...report, sessionId: sample.sessionId }))).status).toBe(400)
})

it('kiểm tra phiên bản, cặp và biến thể sự kiện trước khi ghi', async () => {
  const { report, sample, other } = await payloads()
  expect((await issue(post({ ...report, version: report.version + 1 }))).status).toBe(409)
  expect((await issue(post({ ...report, cardId: other.cardId }))).status).toBe(400)
  expect((await event(post({ ...sample, name: 'review_answered' }))).status).toBe(400)
  expect((await event(post({ ...sample, name: 'lesson_completed' }))).status).toBe(400)
  vi.stubEnv('DISABLED_CARD_IDS', report.cardId)
  expect((await issue(post(report))).status).toBe(404)
  expect((await event(post(sample))).status).toBe(404)
  vi.stubEnv('ANALYTICS_ENABLED', '0')
  // Còn đường xóa khi đã tắt đo và ẩn bài, lỗi DB được báo để khách thử lại.
  const deleted = await erase(post({ browserId: sample.browserId }, {}, 'DELETE'))
  expect(deleted.status).toBe(503)
  expect(await deleted.json()).toEqual({ error: expect.any(String) })
})
