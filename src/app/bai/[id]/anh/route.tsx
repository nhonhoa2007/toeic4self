import { ImageResponse } from 'next/og'
import { lessonPreview } from '../../preview'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const info = await lessonPreview(id)
  const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': info?.index ? 'index' : 'noindex' }
  if (!info) return new Response(null, { status: 404, headers })
  return new ImageResponse(
    <div style={{ display: 'flex', width: '100%', height: '100%', background: '#edf2e9', padding: 48 }}>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#fffefa', color: '#203f30', width: '100%', borderRadius: 38, padding: 62 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 36 }}>
          <span>Chạm Từ</span><span>{info.draft ? 'Bản thử nội bộ · ' : ''}Part 5 / Bài {id}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ color: '#904b30', fontSize: 34 }}>{info.title}</span>
          <span style={{ fontSize: info.heading.length > 21 ? 66 : 83, letterSpacing: -3 }}>{info.heading}</span>
        </div>
        <span style={{ fontSize: 32 }}>5 câu điền từ · Lời giải tiếng Việt</span>
      </div>
    </div>, { width: 1200, height: 630, headers },
  )
}
