import { afterEach, expect, it, vi } from 'vitest'
import { GET as lessons } from '@/app/api/lessons/route'
import { GET as practice } from '@/app/api/practice/route'
import { POST as grade } from '@/app/api/grade/route'
import { POST as review } from '@/app/api/review/route'
import { loadDrafts, parseDrafts } from './lessons'

const get = (path: string) => new Request('http://127.0.0.1:3000/api/' + path)
const post = (data: unknown) => new Request('http://localhost/api/', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
})

afterEach(() => vi.unstubAllEnvs())

it('chỉ trả thẻ và 5 đề A của mỗi bài khi bắt đầu', async () => {
  const drafts = await loadDrafts()
  const result = await lessons(get('lessons'))
  expect(result.status).toBe(200)
  expect(result.headers.get('Cache-Control')).toContain('no-store')
  expect(await result.json()).toEqual(drafts.map(({ id, title, version, cards }) => ({ id, title, version, cards })))
  for (const lesson of drafts) {
    const questions = await practice(get('practice?lessonId=' + lesson.id))
    expect(await questions.json()).toEqual(lesson.pairs.map(({ a }) => ({ id: a.id, prompt: a.prompt, options: a.options })))
  }
})

it('mỗi thẻ trọng tâm chỉ nhận một câu B, chấm cả hai dạng sau khi nộp', async () => {
  const drafts = await loadDrafts()
  for (const { cardId, a, b } of drafts.flatMap(lesson => lesson.pairs)) {
    const question = await review(post({ cardId }))
    expect(await question.json()).toEqual({ id: b.id, prompt: b.prompt, options: b.options })
    for (const { id, correctIndex, explanationsVi } of [a, b]) {
      for (const selectedIndex of [0, 1, 2, 3]) {
        const answer = await grade(post({ questionId: id, selectedIndex }))
        expect(await answer.json()).toEqual({ cardId, correctIndex, explanationsVi })
        expect(answer.headers.get('X-Answer-Correct')).toBe(String(selectedIndex === correctIndex))
      }
    }
  }
})

it('từ chối dữ liệu thiếu, sai kiểu, sai phạm vi hoặc tự cung cấp đáp án', async () => {
  const questionId = (await loadDrafts())[0].pairs[0].a.id
  const invalid = [
    practice(get('practice')), practice(get('practice?lessonId=01&lessonId=02')),
    review(post({})), review(post({ cardId: ' ' })), grade(post(null)),
    grade(new Request('http://localhost', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' })),
    grade(post({ questionId, selectedIndex: 0, correctIndex: 0 })),
    ...[-1, 4, 1.5, '0', null, undefined].map(selectedIndex => grade(post({ questionId, selectedIndex }))),
  ]
  for (const response of await Promise.all(invalid)) {
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: expect.any(String) })
  }
})

it('trả 404 cho mã không tồn tại hoặc thẻ không có câu ôn', async () => {
  const lesson = (await loadDrafts())[0]
  const extra = lesson.cards.find(card => !lesson.pairs.some(pair => pair.cardId === card.id))!
  expect((await review(post({ cardId: extra.id }))).status).toBe(404)
  expect((await grade(post({ questionId: 'unknown', selectedIndex: 2 }))).status).toBe(404)
  expect((await practice(get('practice?lessonId=99'))).status).toBe(404)
})

it('chặn bài nháp khi chạy production mặc định hoặc dùng tên miền ngoài', async () => {
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('LOCAL_DRAFTS', undefined)
  expect((await lessons(get('lessons'))).status).toBe(403)
  vi.stubEnv('LOCAL_DRAFTS', '1')
  expect((await lessons(get('lessons'))).status).toBe(200)
  expect((await lessons(new Request('https://example.org/api/lessons'))).status).toBe(403)
})

it('chặn bài thiếu giấy phép, trùng mã câu hoặc cặp nhầm thẻ', async () => {
  const drafts = await loadDrafts()
  const [first, second] = drafts
  first.cards[0].license = ''
  expect(() => parseDrafts(drafts)).toThrow()
  first.cards[0].license = second.cards[0].license
  first.pairs[0].b.id = second.pairs[0].a.id
  expect(() => parseDrafts(drafts)).toThrow()
  first.pairs[0].b.id = 'new-id'
  first.pairs[0].cardId = second.cards[0].id
  expect(() => parseDrafts(drafts)).toThrow()
})

it('từ chối cặp gắn vào thẻ bổ trợ hoặc chấm sai từ trọng tâm', async () => {
  const [lesson] = await loadDrafts()
  const pair = lesson.pairs[0]
  const extra = lesson.cards[5]
  pair.cardId = extra.id
  pair.a.options[pair.a.correctIndex] = extra.word
  pair.b.options[pair.b.correctIndex] = extra.word
  expect(() => parseDrafts([lesson])).toThrow('Cặp câu không hợp lệ')
  pair.cardId = lesson.cards[0].id
  pair.a.options[pair.a.correctIndex] = lesson.cards[0].word
  expect(() => parseDrafts([lesson])).toThrow('Cặp câu không hợp lệ')
})

it('trả lỗi JSON khi sai phương thức hoặc lỗi đọc tệp bài', async () => {
  const { GET } = await import('@/app/api/grade/route')
  const wrongMethod = GET()
  expect(wrongMethod.status).toBe(405)
  expect(await wrongMethod.json()).toEqual({ error: expect.any(String) })
  const cwd = vi.spyOn(process, 'cwd').mockReturnValue('/missing-test-folder')
  try {
    const unavailable = await lessons(get('lessons'))
    expect(unavailable.status).toBe(503)
    expect(await unavailable.json()).toEqual({ error: expect.not.stringContaining('missing-test-folder') })
  } finally {
    cwd.mockRestore()
  }
})
