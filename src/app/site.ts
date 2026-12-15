import { cache } from 'react'
import { headers } from 'next/headers'
import { getContent } from '@/server/release'

// Chỉ dùng trên máy chủ. Không tạo liên kết chia sẻ từ Host bên ngoài.
export const getSite = cache(async () => {
  const host = (await headers()).get('host') ?? ''
  const content = await getContent(host)
  const siteUrl = process.env.SITE_URL?.trim()
  const local = /^(localhost|127[.]0[.]0[.]1|\[::1\])(:[0-9]+)?$/i.test(host)
  const url = siteUrl && URL.canParse(siteUrl) ? new URL(siteUrl) : undefined
  const origin = url && ['https:', 'http:'].includes(url.protocol) ? url.origin : local ? 'http://' + host : undefined
  const email = process.env.CONTACT_EMAIL?.trim() ?? ''
  return {
    ...content,
    origin,
    contact: /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email) ? email : undefined,
    index: content.mode === 'release' && process.env.COHORT === 'public',
    analytics: process.env.ANALYTICS_ENABLED === '1' && Boolean(process.env.DATABASE_URL?.trim()) &&
      (process.env.COHORT === 'closed' || process.env.COHORT === 'public'),
  }
})

export function campaign(src?: string | string[]) {
  return typeof src === 'string' && ['community', 'video', 'anki'].includes(src) ? src : undefined
}
