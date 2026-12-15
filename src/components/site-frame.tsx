import type { ReactNode } from 'react'
import { BookOpen } from 'lucide-react'
import Link from 'next/link'

export function Footer({ ankiEnabled }: { ankiEnabled: boolean }) {
  return (
    <footer className="app-footer">
      <span>Chạm Từ · Tiến độ lưu trên trình duyệt</span>
      <nav aria-label="Thông tin">
        <Link prefetch={false} href="/huong-dan">Hướng dẫn</Link>
        {ankiEnabled && <Link prefetch={false} href="/huong-dan#anki">Tải thẻ Anki</Link>}
        <Link prefetch={false} href="/huong-dan#nguon">Nguồn</Link>
        <Link prefetch={false} href="/huong-dan#dieu-khoan">Điều khoản</Link>
        <Link prefetch={false} href="/huong-dan#rieng-tu">Quyền riêng tư</Link>
        <Link prefetch={false} href="/huong-dan#lien-he">Liên hệ</Link>
      </nav>
    </footer>
  )
}

export function SiteFrame({ draft, ankiEnabled, children }: { draft?: boolean; ankiEnabled?: boolean; children: ReactNode }) {
  return (
    <div className="study-app info-page">
      <a className="skip-link" href="#main-content">Bỏ qua điều hướng</a>
      <header className="app-header">
        <Link className="brand-mark" href="/" prefetch={false} aria-label="Về trang chủ">
          <span className="brand-icon"><BookOpen size={21} /></span>
          <span className="brand-wordmark"><strong>Chạm Từ</strong><small>Học tiếng Anh qua ngữ cảnh</small></span>
        </Link>
        {draft && <span className="draft-chip">Bản thử nội bộ</span>}
      </header>
      <main className="app-main" id="main-content" tabIndex={-1}>{children}</main>
      <Footer ankiEnabled={Boolean(ankiEnabled)} />
    </div>
  )
}
