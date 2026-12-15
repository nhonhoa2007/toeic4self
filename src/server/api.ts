import { z } from 'zod'
import type { DraftLesson } from '@/lib/contracts'
import { allowDrafts, getContent } from './release'

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export function failure(status: number, error: string) {
  return json({ error }, status)
}

export async function body<T>(request: Request, schema: z.ZodType<T>) {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return null
  }
  const result = schema.safeParse(await request.json().catch(() => null))
  return result.success ? result.data : null
}

export async function withContent(request: Request, handle: (lessons: DraftLesson[], release: boolean, ankiEnabled: boolean) => Response) {
  const host = request.headers.get('host') ?? new URL(request.url).host
  const { mode, lessons, ankiEnabled } = await getContent(host)
  if (mode === 'unavailable') {
    if (process.env.CONTENT_RELEASE_PATH === undefined && !allowDrafts(host)) {
      return failure(403, 'Bài chưa được duyệt. Chỉ có thể học thử trên máy cục bộ.')
    }
    return failure(503, 'Chưa thể đọc bài học. Vui lòng thử lại sau.')
  }
  return handle(lessons, mode === 'release', ankiEnabled)
}

export function lockedReview() {
  return failure(403, 'Câu ôn chưa đến hạn hoặc mã ôn không còn hợp lệ. Hãy kiểm tra lịch hoặc luyện lại bài.')
}

export function methodNotAllowed() {
  return failure(405, 'Phương thức không được hỗ trợ.')
}
