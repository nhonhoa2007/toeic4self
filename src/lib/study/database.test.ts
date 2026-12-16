import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, expect, it, vi } from 'vitest'
import type { Answer, Card, Question } from '@/lib/contracts'
import { clearLocalStudyData, getDueEntries, getLocalStudyData, getStudyDatabase, recordPracticeAnswer, recordReviewAnswer, reviewAvailability, studyRevision } from './database'

const question: Question = { id: 'q-01', prompt: 'Choose the word.', options: ['receipt', 'invoice', 'coupon', 'refund'] }
const answer: Answer = {
  correctIndex: 0,
  explanationsVi: ['Đúng.', 'Chưa đúng.', 'Chưa đúng.', 'Chưa đúng.'],
  cardId: 'tsl12-0033',
}

afterEach(async () => {
  vi.useRealTimers()
  await clearLocalStudyData()
})

it('nâng cấp sổ v2 giữ nguyên lịch và lượt làm, từ chối phản hồi về sau khi xóa', async () => {
  const db = getStudyDatabase()
  await db.delete()
  const legacy = new Dexie(db.name)
  legacy.version(2).stores({
    attempts: '++id, &[sessionId+questionId], sessionId, lessonId, createdAt, mode',
    notebook: '&cardId, lessonId, status, dueOn',
  })
  const attempt = { id: 1, sessionId: 'old', questionId: question.id, cardId: answer.cardId }
  const entry = { cardId: answer.cardId, status: 'due', dueOn: '2026-12-15', intervalDays: 1 }
  await legacy.table('attempts').add(attempt)
  await legacy.table('notebook').put(entry)
  legacy.close()
  const data = await getLocalStudyData()
  expect(data).toEqual({ attempts: [attempt], notebook: [entry] })
  const revision = await studyRevision()
  await clearLocalStudyData()
  await recordPracticeAnswer('late', '01', question, answer, 0, true, 2, revision)
  await recordReviewAnswer('stale', '01', question, answer, 0, false, 2, data.notebook[0])
  expect(await getLocalStudyData()).toEqual({ attempts: [], notebook: [] })
  await recordPracticeAnswer('new', '01', question, answer, 0, true, 2, await studyRevision())
  expect((await getLocalStudyData()).attempts).toHaveLength(1)
})

it('chỉ ghi một lần luyện cho cùng phiên và câu hỏi', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-14T12:00:00+07:00'))

  await recordPracticeAnswer('practice-session', '01', question, answer, 1, false)
  await recordPracticeAnswer('practice-session', '01', question, answer, 0, false)

  const data = await getLocalStudyData()
  expect(data.attempts).toHaveLength(1)
  expect(data.attempts[0]).toMatchObject({ selectedIndex: 1, correct: false, mode: 'practice' })
  expect(data.notebook).toMatchObject([{ cardId: answer.cardId, intervalDays: 1, dueOn: '2026-12-15', wrongAtLeastOnce: true }])
})

it('không cộng lịch ôn lần hai khi gửi lại cùng câu B', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-14T12:00:00+07:00'))
  await recordPracticeAnswer('practice-session', '01', question, answer, 1, false)

  const reviewQuestion: Question = { ...question, id: 'q-01-b', prompt: 'The clerk gave me a receipt.' }
  await recordReviewAnswer('review-session', '01', reviewQuestion, answer, 0, false)
  await recordReviewAnswer('review-session', '01', reviewQuestion, answer, 1, true)

  const data = await getLocalStudyData()
  expect(data.attempts).toHaveLength(2)
  expect(data.attempts.filter(item => item.mode === 'review')).toHaveLength(1)
  expect(data.attempts.find(item => item.mode === 'review')).toMatchObject({ correct: true, guessed: false })
  expect(data.notebook).toMatchObject([{ cardId: answer.cardId, intervalDays: 3, dueOn: '2026-12-17', status: 'due' }])
})

it('giữ phiên bản cũ trong lịch sử và thay mã hẹn khi chấm ôn', async () => {
  await recordPracticeAnswer('first', '01', question, { ...answer, reviewToken: 'first-token' }, 0, true, 2)
  expect((await getLocalStudyData()).notebook[0]).toMatchObject({ reviewToken: 'first-token', version: 2 })
  await recordReviewAnswer('second', '01', { ...question, id: 'q-01-b' }, { ...answer, reviewToken: 'next-token' }, 0, false, 2)
  const { attempts, notebook } = await getLocalStudyData()
  expect(attempts.map(item => item.version)).toEqual([2, 2])
  expect(attempts[0]).not.toHaveProperty('reviewToken')
  expect(notebook).toMatchObject([{ reviewToken: 'next-token', intervalDays: 3 }])
})

it('ưu tiên câu B chưa thử trước các câu đã ôn đến hạn', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-14T12:00:00+07:00'))
  await recordPracticeAnswer('seen', '01', question, { ...answer, cardId: 'a-seen' }, 0, true)
  await recordPracticeAnswer('unseen', '01', question, { ...answer, cardId: 'z-unseen' }, 1, false)
  vi.setSystemTime(new Date('2026-12-15T12:00:00+07:00'))
  await recordReviewAnswer('review', '01', { ...question, id: 'review-seen' }, { ...answer, cardId: 'a-seen' }, 0, false)
  expect((await getDueEntries('2026-12-18')).map(entry => entry.cardId)).toEqual(['z-unseen', 'a-seen'])
})

it('giữ lịch cũ nhưng chặn ôn khi thiếu mã, đổi phiên bản hoặc bài tạm ẩn', async () => {
  await recordPracticeAnswer('first', '01', question, answer, 1, false)
  const [entry] = (await getLocalStudyData()).notebook
  const lessons = [{ id: '01', title: 'Bài 1', version: 2, cards: [{ id: answer.cardId } as Card] }]
  expect(reviewAvailability(entry, lessons, true)).toBe('ready')
  expect(reviewAvailability(entry, lessons, false)).toBe('outdated')
  expect(reviewAvailability({ ...entry, version: 1, reviewToken: 'old' }, lessons, false)).toBe('outdated')
  expect(reviewAvailability(entry, [], false)).toBe('hidden')
  await recordPracticeAnswer('retry', '01', question, { ...answer, reviewToken: 'fresh' }, 0, true, 2)
  const next = await getLocalStudyData()
  expect(next.attempts).toHaveLength(2)
  expect(next.notebook).toHaveLength(1)
  expect(reviewAvailability(next.notebook[0], lessons, false)).toBe('ready')
})
