import Link from 'next/link'
import { SiteFrame } from '@/components/site-frame'

export default function NotFound() {
  return (
    <SiteFrame>
      <section className="content-narrow state-panel state-panel-error">
        <h1>Trang này hiện không có sẵn.</h1>
        <p>Đường dẫn có thể đã thay đổi hoặc bài học đang tạm ẩn. Lịch ôn đã lưu trên trình duyệt vẫn được giữ lại.</p>
        <Link className="button button-primary" href="/">Về trang chủ</Link>
      </section>
    </SiteFrame>
  )
}
