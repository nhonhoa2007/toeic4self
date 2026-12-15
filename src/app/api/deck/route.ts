import { failure, withContent } from '@/server/api'
import { deckTsv } from '@/server/deck'

export function GET(request: Request) {
  return withContent(request, (lessons, _, ankiEnabled) => {
    if (!ankiEnabled) return failure(404, 'Bản tải Anki chưa mở.')
    return new Response(deckTsv(lessons), { headers: {
      'Content-Type': 'text/tab-separated-values; charset=utf-8',
      'Content-Disposition': 'attachment; filename="part5-en-vi.tsv"',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    } })
  })
}

export { methodNotAllowed as POST, methodNotAllowed as PUT, methodNotAllowed as PATCH, methodNotAllowed as DELETE } from '@/server/api'
