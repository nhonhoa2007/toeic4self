import Dexie, { liveQuery, type Table } from 'dexie'
import type { Answer, Lesson, Question } from '@/lib/contracts'
import { decideNextReview, isDueOnOrBefore, vietnamDateKey } from './schedule'

export interface PracticeAttempt {
  id?: number
  sessionId: string
  lessonId: string
  version?: number
  questionId: string
  cardId: string
  selectedIndex: number
  correct: boolean
  guessed: boolean
  mode: 'practice' | 'review'
  createdAt: string
}

export interface NotebookEntry {
  // Trường không lập chỉ mục, các bản ghi Dexie cũ vẫn đọc được.
  reviewToken?: string
  cardId: string
  lessonId: string
  version?: number
  status: 'due' | 'learned'
  intervalDays: 1 | 3 | 7
  dueOn: string | null
  guessedAtLeastOnce: boolean
  wrongAtLeastOnce: boolean
  updatedAt: string
}

class StudyDatabase extends Dexie {
  attempts!: Table<PracticeAttempt, number>
  notebook!: Table<NotebookEntry, string>
  resets!: Table<number, string>

  constructor() {
    super('toeic4self-study')
    this.version(1).stores({
      attempts: '++id, sessionId, lessonId, createdAt, mode',
      notebook: '&cardId, lessonId, status, dueOn',
    })
    this.version(2).stores({
      attempts: '++id, &[sessionId+questionId], sessionId, lessonId, createdAt, mode',
      notebook: '&cardId, lessonId, status, dueOn',
    })
    // A counter only. A late grade must not restore data after a reset in another tab.
    this.version(3).stores({ resets: '' })
  }
}

let database: StudyDatabase | undefined
export function getStudyDatabase(): StudyDatabase {
  database ??= new StudyDatabase()
  return database
}

export async function studyRevision() {
  return (await getStudyDatabase().resets.get('revision')) ?? 0
}

export function observeLocalStudyData(
  onChange: (data: Awaited<ReturnType<typeof getLocalStudyData>>, revision: number) => void,
  onError: () => void,
) {
  const db = getStudyDatabase()
  const subscription = liveQuery(() => db.transaction('r', db.attempts, db.notebook, db.resets, async () => ({
    data: await getLocalStudyData(), revision: await studyRevision(),
  }))).subscribe({
    next({ data, revision }) { onChange(data, revision) },
    error: onError,
  })
  return () => subscription.unsubscribe()
}

function toAttempt(
  sessionId: string,
  lessonId: string,
  question: Question,
  answer: Answer,
  selectedIndex: number,
  guessed: boolean,
  mode: PracticeAttempt['mode'],
): PracticeAttempt {
  return {
    sessionId,
    lessonId,
    questionId: question.id,
    cardId: answer.cardId,
    selectedIndex,
    correct: selectedIndex === answer.correctIndex,
    guessed,
    mode,
    createdAt: new Date().toISOString(),
  }
}

export async function recordPracticeAnswer(
  sessionId: string,
  lessonId: string,
  question: Question,
  answer: Answer,
  selectedIndex: number,
  guessed: boolean,
  version?: number,
  revision?: number,
): Promise<void> {
  const db = getStudyDatabase()
  const attempt = toAttempt(sessionId, lessonId, question, answer, selectedIndex, guessed, 'practice')
  await db.transaction('rw', db.attempts, db.notebook, db.resets, async () => {
    if (revision !== undefined && revision !== await studyRevision()) return
    const existing = await db.attempts.where('[sessionId+questionId]').equals([sessionId, question.id]).first()
    if (existing) return
    await db.attempts.add({ ...attempt, version })
    if (!attempt.correct || guessed) {
      const previous = await db.notebook.get(answer.cardId)
      const today = vietnamDateKey()
      const decision = decideNextReview(previous?.intervalDays ?? null, false, guessed, today)
      await db.notebook.put({
        cardId: answer.cardId,
        lessonId,
        version,
        reviewToken: answer.reviewToken,
        status: decision.status,
        intervalDays: decision.intervalDays,
        dueOn: decision.dueOn,
        guessedAtLeastOnce: Boolean(previous?.guessedAtLeastOnce || guessed),
        wrongAtLeastOnce: Boolean(previous?.wrongAtLeastOnce || !attempt.correct),
        updatedAt: new Date().toISOString(),
      })
    }
  })
}

export async function recordReviewAnswer(
  sessionId: string,
  lessonId: string,
  question: Question,
  answer: Answer,
  selectedIndex: number,
  guessed: boolean,
  version?: number,
  expected?: NotebookEntry,
): Promise<boolean> {
  const db = getStudyDatabase()
  const attempt = toAttempt(sessionId, lessonId, question, answer, selectedIndex, guessed, 'review')
  return db.transaction('rw', db.attempts, db.notebook, async () => {
    const existing = await db.attempts.where('[sessionId+questionId]').equals([sessionId, question.id]).first()
    if (existing) return false
    // A second tab may have already used, replaced or deleted this checkpoint.
    const previous = await db.notebook.get(answer.cardId)
    if (!previous || previous.status !== 'due' || (expected && (
      previous.cardId !== expected.cardId || previous.dueOn !== expected.dueOn ||
      previous.intervalDays !== expected.intervalDays || previous.updatedAt !== expected.updatedAt ||
      previous.reviewToken !== expected.reviewToken || previous.version !== expected.version
    ))) return false
    await db.attempts.add({ ...attempt, version })
    const today = vietnamDateKey()
    const decision = decideNextReview(previous?.intervalDays ?? null, attempt.correct, guessed, today)
    const entry: NotebookEntry = {
      cardId: answer.cardId,
      lessonId,
      version,
      reviewToken: answer.reviewToken,
      status: decision.status,
      intervalDays: decision.intervalDays,
      dueOn: decision.dueOn,
      guessedAtLeastOnce: Boolean(previous?.guessedAtLeastOnce || guessed),
      wrongAtLeastOnce: Boolean(previous?.wrongAtLeastOnce || !attempt.correct),
      updatedAt: new Date().toISOString(),
    }
    await db.notebook.put(entry)
    return true
  })
}

export async function getLocalStudyData() {
  const db = getStudyDatabase()
  await db.open()
  const [attempts, notebook] = await Promise.all([db.attempts.toArray(), db.notebook.toArray()])
  return { attempts, notebook }
}

export async function getDueEntries(today = vietnamDateKey()): Promise<NotebookEntry[]> {
  const { attempts, notebook } = await getLocalStudyData()
  const reviewed = new Set(attempts.filter(attempt => attempt.mode === 'review').map(attempt => attempt.cardId))
  return notebook.filter(entry => entry.status === 'due' && isDueOnOrBefore(entry.dueOn, today))
    .sort((left, right) => Number(reviewed.has(left.cardId)) - Number(reviewed.has(right.cardId)) ||
      left.dueOn!.localeCompare(right.dueOn!) || left.cardId.localeCompare(right.cardId))
}

export async function clearLocalStudyData(): Promise<void> {
  const db = getStudyDatabase()
  await db.transaction('rw', db.attempts, db.notebook, db.resets, async () => {
    await db.resets.put((await studyRevision()) + 1, 'revision')
    await db.attempts.clear()
    await db.notebook.clear()
  })
}

export function findCard(lessons: Lesson[], cardId: string) {
  for (const lesson of lessons) {
    const card = lesson.cards.find(item => item.id === cardId)
    if (card) return { lesson, card }
  }
  return null
}

export function reviewAvailability(entry: NotebookEntry, lessons: Lesson[], draft: boolean) {
  const lesson = lessons.find(item => item.id === entry.lessonId)
  if (!lesson?.cards.some(item => item.id === entry.cardId)) return 'hidden'
  if ((!draft && !entry.reviewToken) || (entry.version !== undefined && entry.version !== lesson.version)) return 'outdated'
  return 'ready'
}
