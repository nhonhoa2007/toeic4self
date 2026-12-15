import type { Lesson } from '@/lib/contracts'
import { json, withContent } from '@/server/api'

export function GET(request: Request) {
  return withContent(request, lessons => json(lessons.map(({ id, title, version, cards }): Lesson => (
    { id, title, version, cards }
  ))))
}

export { methodNotAllowed as POST, methodNotAllowed as PUT, methodNotAllowed as PATCH, methodNotAllowed as DELETE } from '@/server/api'
