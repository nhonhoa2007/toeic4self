import Link from 'next/link'
import { StudyApp } from '@/components/study-app'
import { SiteFrame } from '@/components/site-frame'
import { WorkplaceIllustration } from '@/components/workplace-illustration'
import { getSite } from './site'

export default async function HomePage({ searchParams }: { searchParams: Promise<{ lesson?: string | string[] }> }) {
  const { mode, lessons, ankiEnabled, analytics, origin } = await getSite()
  const { lesson } = await searchParams
  if (mode === 'unavailable' || !lessons.length) {
    return (
      <SiteFrame>
        <section className="welcome-panel">
          <div className="welcome-copy">
            <span className="welcome-tag">Tiếng Anh công sở · Part 5</span>
            <h1>Bài học tạm thời chưa mở.</h1>
            <p>Bạn có thể quay lại sau bằng trình duyệt này. Hãy giữ dữ liệu trang để lần tới vẫn còn sổ lỗi và lịch ôn.</p>
            <div className="welcome-meta">
              <Link href="/huong-dan" className="button button-primary">Xem cách học</Link>
              <Link href="/huong-dan#lien-he">Liên hệ</Link>
            </div>
          </div>
          <div className="welcome-visual"><WorkplaceIllustration /></div>
        </section>
      </SiteFrame>
    )
  }
  // Chỉ truyền các trường công khai của bài. Các cặp câu luôn ở máy chủ.
  const available = lessons.map(({ id, version, title, cards }) => ({ id, version, title, cards }))
    .sort((a, b) => a.id.localeCompare(b.id))
  return <StudyApp key={String(lesson)} lessons={available} requestedId={typeof lesson === 'string' ? lesson : undefined}
    draft={mode === 'draft'} ankiEnabled={ankiEnabled} analytics={analytics} origin={origin} />
}
