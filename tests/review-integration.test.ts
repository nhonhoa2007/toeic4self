import 'fake-indexeddb/auto'
import { afterEach, expect, it, vi } from 'vitest'
import { GET as practice } from '@/app/api/practice/route'
import { POST as grade } from '@/app/api/grade/route'
import { POST as review } from '@/app/api/review/route'
import type { Answer, Question } from '@/lib/contracts'
import {
  clearLocalStudyData,
  getDueEntries,
  getLocalStudyData,
  recordPracticeAnswer,
  recordReviewAnswer,
} from '@/lib/study/database'

function post(data: unknown) {
  return new Request('http://localhost', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

async function submit(question: Question, selectedIndex: number): Promise<Answer> {
  const result = await grade(post({ questionId: question.id, selectedIndex }))
  expect(result.status).toBe(200)
  return result.json()
}

afterEach(async () => {
  vi.useRealTimers()
  await clearLocalStudyData()
})

it('ghi đúng câu đoán, ôn qua năm mới theo giờ Việt Nam, hoàn tất rồi xóa tiến độ', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-31T23:59:58+07:00'))
  const response = await practice(new Request('http://localhost/api/practice?lessonId=02'))
  const questions: Question[] = await response.json()
  const question = questions.find(q => q.options.includes('deadline'))!
  const selected = question.options.indexOf('deadline')
  const answer = await submit(question, selected)
  await recordPracticeAnswer('first', '02', question, answer, selected, true)
  expect(await getDueEntries()).toHaveLength(0)
  expect((await getLocalStudyData()).attempts).toMatchObject([{ correct: true, guessed: true }])

  for (const [day, dueOn] of [['01', '2027-01-04'], ['04', '2027-01-11'], ['11', null]] as const) {
    vi.setSystemTime(new Date('2027-01-' + day + 'T00:00:01+07:00'))
    const due = await getDueEntries()
    expect(due).toMatchObject([{ cardId: answer.cardId, dueOn: '2027-01-' + day }])
    const next: Question = await (await review(post({ cardId: due[0].cardId }))).json()
    expect(next.id).not.toBe(question.id)
    const index = next.options.indexOf('deadline')
    const graded = await submit(next, index)
    await recordReviewAnswer('review-' + day, '02', next, graded, index, false)
    expect((await getLocalStudyData()).notebook).toMatchObject([
      { cardId: answer.cardId, status: dueOn ? 'due' : 'learned', dueOn },
    ])
    expect(await getDueEntries()).toHaveLength(0)
  }
  expect((await getLocalStudyData()).attempts).toHaveLength(4)
  await clearLocalStudyData()
  expect(await getLocalStudyData()).toEqual({ attempts: [], notebook: [] })
})
