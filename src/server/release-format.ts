import { createHash } from 'node:crypto'
import { z } from 'zod'
import type { DraftLesson } from '@/lib/contracts'
import { lessonSchema, validateLessons } from './lessons'

// Hai dấu vân tay của readImport() và danh sách thẻ ở mục 3 của kế hoạch.
// Máy chủ chỉ cần bản phát hành, không mang theo 1.250 mục từ thô.
export const source = {
  version: '1.0.0',
  sha256: 'ef7a9ac16f078ddb9af013cd5c0dc538e7b405647eae4b0920e64b10503414ff',
  tsl12: 'TOEIC® Service List 1.2 — Charles Browne & Brent Culligan https://www.newgeneralservicelist.com/toeic-service-list',
  scenewords: 'Scenewords — Dictation Trainer https://github.com/goodspeed2011/scenewords',
  license: 'CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/',
  changes: 'Chọn và nhóm từ, biên soạn nghĩa Việt, cụm từ, ví dụ và bản dịch.',
} as const
const selectionHash = 'b8e0b7e126ee305d54af99d87d797a5804cd968acab33755f247bbd43299c8c6'

export function digest(data: unknown) {
  return createHash('sha256').update(JSON.stringify(data)).digest('hex')
}

const hash = z.string().regex(/^[a-f0-9]{64}$/)
const person = z.string().trim().min(1).max(128).regex(/\p{L}/u).refine(name => !/[\p{Cc}\p{Cf}]/u.test(name))
const instant = z.iso.datetime({ offset: true }).refine(value => Date.parse(value) <= Date.now(), 'Cần thời điểm thực đã qua.')
const approval = z.strictObject({
  id: lessonSchema.shape.id,
  version: lessonSchema.shape.version,
  sha256: hash,
  author: person,
  reviewer: person,
  reviewedAt: instant,
  decision: z.literal('approved'),
})
const approvals = z.array(approval).length(10)
const artifact = z.strictObject({
  format: z.literal(1),
  source: z.strictObject({
    version: z.literal(source.version), sha256: z.literal(source.sha256),
    tsl12: z.literal(source.tsl12), scenewords: z.literal(source.scenewords),
    license: z.literal(source.license), changes: z.literal(source.changes),
  }),
  builtAt: instant,
  approvals,
  lessons: z.array(lessonSchema).length(10),
  sha256: hash,
})

type Content = Omit<DraftLesson, 'status'>

function validateSelection(lessons: Content[]) {
  validateLessons(lessons)
  const selection = lessons.flatMap(({ id, cards }) => cards.map(card =>
    [id, card.id, card.word, card.license, card.sourceIds]))
  if (digest(selection) !== selectionHash) throw new Error('Sai danh sách thẻ, nguồn hoặc giấy phép của 10 bài.')
  const prompts = new Set<string>()
  for (const { cards, pairs } of lessons) {
    pairs.forEach(({ cardId, a, b }, i) => {
      if (cards[i].id !== cardId) throw new Error('Sai thứ tự từ trọng tâm.')
      for (const question of [a, b]) {
        if (prompts.has(question.prompt) || question.prompt.match(/_+/g)?.join() !== '___') {
          throw new Error('Cần đề riêng với một chỗ trống cho câu ' + question.id)
        }
        prompts.add(question.prompt)
      }
    })
  }
}

function reference(lesson: Content) {
  return { id: lesson.id, version: lesson.version, sha256: digest([source, lesson]) }
}

export function prepareReview(lessons: Content[]) {
  validateSelection(lessons)
  return lessons.map(lesson => ({
    ...reference(lesson), author: '', reviewer: '', reviewedAt: '', decision: 'pending',
  }))
}

function identity(name: string) {
  return name.normalize('NFKC').replace(/[\s\p{Cf}]/gu, '').toLowerCase()
}

export function verifyRelease(data: unknown) {
  const parsed = artifact.parse(data)
  const { sha256, ...payload } = parsed
  if (digest(payload) !== sha256) throw new Error('Mã băm bản phát hành không khớp.')
  validateSelection(parsed.lessons)
  parsed.lessons.forEach((lesson, index) => {
    const review = parsed.approvals[index]
    const expected = reference(lesson)
    if (review.id !== expected.id || review.version !== expected.version || review.sha256 !== expected.sha256) {
      throw new Error('Cần duyệt đúng phiên bản và mã băm của bài ' + lesson.id)
    }
    if (identity(review.author) === identity(review.reviewer) || Date.parse(review.reviewedAt) > Date.parse(parsed.builtAt)) {
      throw new Error('Cần người duyệt độc lập và ngày duyệt hợp lệ cho bài ' + lesson.id)
    }
  })
  return parsed
}

export function buildRelease(lessons: Content[], decisions: unknown) {
  const payload = {
    format: 1, source, builtAt: new Date().toISOString(), approvals: approvals.parse(decisions), lessons,
  }
  return verifyRelease({ ...payload, sha256: digest(payload) })
}
