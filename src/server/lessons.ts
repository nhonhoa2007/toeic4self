import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type { DraftLesson, Question } from '@/lib/contracts'

const text = z.string().trim().min(1)
export const identifier = text.max(128)
export const choiceIndex = z.int().min(0).max(3)

const card = z.strictObject({
  id: identifier,
  word: text,
  partOfSpeech: text,
  meaningVi: text,
  collocation: text,
  exampleEn: text,
  exampleVi: text,
  sourceIds: z.array(z.enum(['tsl12', 'scenewords'])).nonempty(),
  license: z.literal('CC-BY-SA-4.0'),
})

const question = z.strictObject({
  id: identifier,
  prompt: text,
  options: z.array(text).length(4).refine(items => new Set(items).size === 4),
  correctIndex: choiceIndex,
  explanationsVi: z.array(text).length(4),
})

export const lessonSchema = z.strictObject({
  id: z.string().regex(/^(0[1-9]|10)$/),
  title: text,
  version: z.int().positive(),
  cards: z.array(card).length(10),
  pairs: z.array(z.strictObject({ cardId: identifier, a: question, b: question })).length(5),
})

const draft = lessonSchema.extend({ status: z.literal('needs_review') })

export function parseDrafts(data: unknown): DraftLesson[] {
  const lessons = z.array(draft).min(1).max(10).parse(data)
  validateLessons(lessons)
  return lessons
}

export function validateLessons(lessons: Omit<DraftLesson, 'status'>[]) {
  const ids = new Set<string>()
  function register(id: string) {
    if (ids.has(id)) throw new Error('Trùng mã nội dung.')
    ids.add(id)
  }
  for (const lesson of lessons) {
    register(lesson.id)
    const available = new Map(lesson.cards.slice(0, 5).map(card => [card.id, card.word]))
    for (const card of lesson.cards) register(card.id)
    for (const { cardId, a, b } of lesson.pairs) {
      const target = available.get(cardId)
      if (!target || a.prompt === b.prompt ||
          a.options[a.correctIndex] !== target || b.options[b.correctIndex] !== target) {
        throw new Error('Cặp câu không hợp lệ.')
      }
      available.delete(cardId)
      register(a.id)
      register(b.id)
    }
  }
}

export async function loadDrafts() {
  const file = await readFile(join(process.cwd(), 'content', 'lessons.json'), 'utf8')
  return parseDrafts(JSON.parse(file))
}

export function publicQuestion({ id, prompt, options }: Question): Question {
  return { id, prompt, options }
}
