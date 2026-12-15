import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { SiteFrame } from '@/components/site-frame'
import { ShareButton } from '@/components/share-button'
import { ConsentSettings } from '@/components/consent-settings'
import { campaign } from '../../site'
import { lessonPreview } from '../preview'

type Params = Promise<{ id: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params
  const info = await lessonPreview(id)
  if (!info) return { robots: { index: false, follow: false } }
  const title = info.heading + ' · ' + info.title + ' | Chạm Từ' + (info.draft ? ' · Bản thử nội bộ' : '')
  const description = info.explanation
  const url = info.origin && info.origin + '/bai/' + id
  const images = url ? [{ url: url + '/anh', width: 1200, height: 630, alt: info.heading }] : []
  return {
    title, description,
    alternates: { canonical: url },
    openGraph: { type: 'article', locale: 'vi_VN', title, description, url, images },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}

export default async function LessonPage({ params, searchParams }: {
  params: Params
  searchParams: Promise<{ src?: string | string[] }>
}) {
  const { id } = await params
  const info = await lessonPreview(id)
  if (!info) notFound()
  const src = campaign((await searchParams).src)
  const practice = '/?lesson=' + id + (src ? '&src=' + src : '')
  return (
    <SiteFrame draft={info.draft} ankiEnabled={info.ankiEnabled}>
      <article className="content-narrow preview">
        <div className="preview-intro">
          <span className="eyebrow">PART 5 · BÀI {id} · {info.title}</span>
          <h1>{info.heading}</h1>
          <p>{info.explanation}</p>
          <div className="preview-actions">
            <Link prefetch={false} className="button button-primary" href={practice}>Làm 5 câu · Bài {id} <ArrowRight size={17} /></Link>
            <ShareButton lessonId={id} origin={info.origin} />
          </div>
          {info.analytics && <ConsentSettings enabled compact />}
        </div>
        <h2>So sánh hai cách dùng</h2>
        <div className="example-grid">
          {[info.left, info.right].map(card => (
            <section className="example-card" key={card.id}>
              <h3 lang="en">{card.word}</h3>
              <p>{card.meaningVi}</p>
              <p lang="en">{card.exampleEn}</p>
              <p>{card.exampleVi}</p>
            </section>
          ))}
        </div>
        <p className="preview-note">Ví dụ từ thẻ học · Phiên bản {info.version} · <Link href="/huong-dan#nguon">Nguồn và giấy phép CC BY-SA 4.0</Link></p>
        <Link href="/" className="back-link">Xem các bài khác <ArrowRight size={16} /></Link>
      </article>
    </SiteFrame>
  )
}
