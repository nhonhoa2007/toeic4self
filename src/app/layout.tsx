import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { getSite } from './site'
import './globals.css'

export async function generateMetadata(): Promise<Metadata> {
  const { index, origin, mode } = await getSite()
  return {
    metadataBase: origin ? new URL(origin) : null,
    title: 'Chạm Từ · Luyện từ vựng Anh–Việt' + (mode === 'draft' ? ' | Bản thử nội bộ' : ''),
    description: 'Làm 5 câu điền từ Part 5, xem lời giải tiếng Việt và ôn lại bằng câu mới.',
    robots: { index, follow: index },
    referrer: 'no-referrer',
  }
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="vi" data-scroll-behavior="smooth"><body>{children}</body></html>
}
