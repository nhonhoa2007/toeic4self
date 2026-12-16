import { z } from 'zod'
import type { Answer } from '@/lib/contracts'
import { body, failure, json, lockedReview, withContent } from '@/server/api'
import { choiceIndex, identifier, publicQuestion } from '@/server/lessons'
import { dueStage, nextToken } from '@/server/review'

const submission = z.strictObject({
  questionId: identifier,
  selectedIndex: choiceIndex,
  guessed: z.boolean().optional(),
  version: z.int().positive().optional(),
  reviewToken: z.string().max(256).optional(),
})

export async function POST(request: Request) {
  const input = await body(request, submission)
  if (!input) return failure(400, 'Cần gửi mã câu hỏi và phương án từ 0 đến 3.')
  return withContent(request, (lessons, release) => {
    for (const { version, pairs } of lessons) {
      const pair = pairs.find(({ a, b }) => a.id === input.questionId || b.id === input.questionId)
      if (!pair) continue
      if (input.version !== undefined && input.version !== version) {
        return failure(409, 'Phiên bản đã thay đổi. Vui lòng tải lại bài.')
      }
      const review = pair.b.id === input.questionId
      const stage = release && review ? dueStage(pair, version, input.reviewToken) : null
      if (release && review && stage === null) return lockedReview()
      const { correctIndex, explanationsVi } = review ? pair.b : pair.a
      const correct = input.selectedIndex === correctIndex
      const answer: Answer = { correctIndex, explanationsVi, cardId: pair.cardId }
      if (review) answer.comparison = {
        question: publicQuestion(pair.a),
        answer: { correctIndex: pair.a.correctIndex, explanationsVi: pair.a.explanationsVi },
      }
      if (release) answer.reviewToken = nextToken(pair, version, stage, correct, input.guessed ?? false)
      const result = json(answer)
      result.headers.set('X-Answer-Correct', String(correct))
      return result
    }
    return failure(404, 'Không tìm thấy câu hỏi. Vui lòng tải lại bài.')
  })
}

export { methodNotAllowed as GET, methodNotAllowed as PUT, methodNotAllowed as PATCH, methodNotAllowed as DELETE } from '@/server/api'
