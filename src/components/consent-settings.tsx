'use client'

import Link from 'next/link'
import { useState, useSyncExternalStore } from 'react'
import { deleteEvents, getConsent, setConsent } from '@/lib/participation-client'
import { clearLocalStudyData } from '@/lib/study/database'

const change = 'consent-changed'
function subscribe(refresh: () => void) {
  window.addEventListener('storage', refresh)
  window.addEventListener(change, refresh)
  return () => {
    window.removeEventListener('storage', refresh)
    window.removeEventListener(change, refresh)
  }
}

export function ConsentSettings({ enabled, compact = false }: { enabled: boolean; compact?: boolean }) {
  const consent = useSyncExternalStore(subscribe, getConsent, () => false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  function update(value: boolean) {
    setConsent(value)
    window.dispatchEvent(new Event(change))
    setMessage(getConsent() !== value ? 'Chưa lưu được lựa chọn. Hãy kiểm tra quyền lưu trữ hoặc thử xóa sự kiện lần nữa.'
      : value ? 'Đã bật đo lường tự nguyện.' : 'Đã dừng gửi sự kiện mới.')
  }

  async function remove(local: boolean) {
    if (!window.confirm(local ? 'Xóa sổ lỗi, lịch ôn và mọi lượt làm trên trình duyệt này?'
      : 'Dừng đo và yêu cầu xóa sự kiện chi tiết của trình duyệt này? Lịch ôn vẫn được giữ lại.')) return
    setBusy(true)
    setMessage('Đang xóa…')
    try {
      if (local) await clearLocalStudyData()
      else await deleteEvents()
      setMessage(local ? 'Đã xóa tiến độ trên trình duyệt.' : 'Đã dừng đo. Không còn sự kiện chi tiết gắn với mã hiện tại cần xóa.')
    } catch {
      setMessage(local ? 'Chưa xóa được tiến độ. Kiểm tra quyền lưu trữ rồi thử lại.'
        : 'Đã dừng đo nhưng chưa xác nhận xóa. Hãy giữ dữ liệu trình duyệt và thử lại khi có mạng.')
    } finally {
      window.dispatchEvent(new Event(change))
      setBusy(false)
    }
  }

  return (
    <div className="consent-settings">
      {enabled ? (
        <label><input type="checkbox" checked={consent} disabled={busy} onChange={event => update(event.target.checked)} />
          Tôi đồng ý cho Chạm Từ đo lượt học và lượt quay lại.</label>
      ) : <p>Chức năng đo lường đang tắt.</p>}
      {compact ? <span>Tự nguyện · Mã trình duyệt, kênh và hoạt động học trong 30 ngày. <Link href="/huong-dan#rieng-tu">Chi tiết và cách xóa</Link></span> : (
        <div className="privacy-actions">
          <button className="button button-secondary" disabled={busy || !consent} onClick={() => update(false)}>Rút đồng ý</button>
          <button className="button button-danger-quiet" disabled={busy} onClick={() => remove(false)}>Xóa sự kiện đo lường</button>
          <button className="button button-danger-quiet" disabled={busy} onClick={() => remove(true)}>Xóa tiến độ trên máy</button>
        </div>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  )
}
