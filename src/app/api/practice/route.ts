import { failure, json, withContent } from '@/server/api'
import { publicQuestion } from '@/server/lessons'

export function GET(request: Request) {
  const ids = new URL(request.url).searchParams.getAll('lessonId')
  if (ids.length !== 1 || !/^\d{2}$/.test(ids[0])) return failure(400, 'Mã bài không hợp lệ.')
  return withContent(request, lessons => {
    const lesson = lessons.find(item => item.id === ids[0])
    if (!lesson) return failure(404, 'Không tìm thấy bài học.')
    return json(lesson.pairs.map(({ a }) => publicQuestion(a)))
  })
}

export { methodNotAllowed as POST, methodNotAllowed as PUT, methodNotAllowed as PATCH, methodNotAllowed as DELETE } from '@/server/api'
