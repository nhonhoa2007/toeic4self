import { z } from 'zod'
import { body, failure, json, lockedReview, withContent } from '@/server/api'
import { identifier, publicQuestion } from '@/server/lessons'
import { dueStage } from '@/server/review'

const review = z.strictObject({ cardId: identifier, reviewToken: z.string().max(256).optional() })

export async function POST(request: Request) {
  const input = await body(request, review)
  if (!input) return failure(400, 'Cần gửi mã thẻ hợp lệ.')
  return withContent(request, (lessons, release) => {
    for (const { version, pairs } of lessons) {
      const pair = pairs.find(item => item.cardId === input.cardId)
      if (!pair) continue
      if (release && !dueStage(pair, version, input.reviewToken)) return lockedReview()
      return json(publicQuestion(pair.b))
    }
    return failure(404, 'Không tìm thấy câu ôn cho thẻ này.')
  })
}

export { methodNotAllowed as GET, methodNotAllowed as PUT, methodNotAllowed as PATCH, methodNotAllowed as DELETE } from '@/server/api'
