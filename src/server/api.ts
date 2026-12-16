import { z } from 'zod'
import type { DraftLesson } from '@/lib/contracts'
import { allowDrafts, getContent } from './release'

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export function failure(status: number, error: string) {
  return json({ error }, status)
}

function sameOrigin(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false
  const origin = request.headers.get('origin')
  if (origin === null) return true // Các lệnh kiểm tra trực tiếp không gửi Origin.
  try {
    const url = new URL(request.url)
    const protocol = request.headers.get('x-forwarded-proto') ?? url.protocol.slice(0, -1)
    if (protocol !== 'http' && protocol !== 'https') return false
    // Proxy giữ Host và đặt lại giao thức; không dùng X-Forwarded-Host do khách gửi.
    const target = new URL(protocol + '://' + (request.headers.get('host') ?? url.host))
    return new URL(origin).origin === origin && origin === target.origin
  } catch {
    return false
  }
}

export async function body<T>(request: Request, schema: z.ZodType<T>) {
  if (!sameOrigin(request) || !request.body ||
      request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return null
  }
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
  try {
    reader = request.body.getReader()
    const bytes = new Uint8Array(2048)
    let offset = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      // Đếm cả nội dung truyền từng phần, không tin riêng Content-Length.
      if (offset + value.length > bytes.length) {
        void reader.cancel().catch(() => {})
        return null
      }
      bytes.set(value, offset)
      offset += value.length
    }
    const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, offset)))
    const result = schema.safeParse(value)
    return result.success ? result.data : null
  } catch {
    return null
  } finally {
    reader?.releaseLock()
  }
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
