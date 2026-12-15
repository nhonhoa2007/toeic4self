import { checkDatabase } from '@/server/participation'
import { getContent } from '@/server/release'

export const dynamic = 'force-dynamic'

async function ready(host: string) {
  if ((process.env.REVIEW_SECRET?.trim().length ?? 0) < 32) return false
  const content = await getContent(host)
  return content.mode === 'release' && content.lessons.length > 0 && await checkDatabase()
}

export async function GET(request: Request) {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const ok = await Promise.race([
      ready(request.headers.get('host') ?? ''),
      new Promise<false>(resolve => { timer = setTimeout(() => resolve(false), 3000) }),
    ]).catch(() => false)
    return Response.json({ ok }, { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } })
  } finally {
    clearTimeout(timer)
  }
}
