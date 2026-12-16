import type { IssueReport, LearningEvent } from './participation'
import { makeSessionId } from './study/session'

const preference = 'toeic4self.analytics.v1'
const channels = ['community', 'video', 'anki', 'origin']
const browserKey = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
// Các trạng thái có cùng độ dài để khi rút đồng ý không cần thêm dung lượng.
type Preference = {
  browserId: string
  source: string
  status: 'accepted' | 'declined' | 'deleting'
  startedIn?: ('closed' | 'public')[]
}
const sending = new Set<AbortController>()
let stopped = false

function readPreference(): Preference | null {
  const value = JSON.parse(localStorage.getItem(preference) ?? 'null')
  if (!value) return null
  if (typeof value.browserId !== 'string' || !browserKey.test(value.browserId) || !channels.includes(value.source) ||
    (value.startedIn !== undefined && (!Array.isArray(value.startedIn) || value.startedIn.length > 2 ||
      value.startedIn.some((v: unknown) => v !== 'closed' && v !== 'public'))) ||
    !['accepted', 'declined', 'deleting'].includes(value.status)) throw new Error('Không đọc được lựa chọn đo lường.')
  return value
}

export function getConsent(): boolean {
  try {
    return !stopped && readPreference()?.status === 'accepted'
  } catch {
    return false
  }
}

function stopSending() {
  stopped = true
  for (const controller of sending) controller.abort()
}

export function setConsent(value: boolean): void {
  if (!value) stopSending()
  try {
    const current = readPreference()
    if (current?.status === 'deleting' || (!value && !current)) {
      stopped = false
      return
    }
    const src = new URLSearchParams(window.location.search).get('src')
    const next: Preference = {
      browserId: current?.browserId ?? makeSessionId(),
      source: current?.source ?? (src && channels.includes(src) ? src : 'origin'),
      startedIn: current?.startedIn,
      status: value ? 'accepted' : 'declined',
    }
    localStorage.setItem(preference, JSON.stringify(next))
    // Sau khi lưu thành công, trạng thái chung chặn gửi; tab khác vẫn có thể cập nhật đồng ý.
    stopped = false
  } catch {
    stopSending()
  }
}

async function send(path: string, payload: object, method = 'POST', controller = new AbortController()) {
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(path, {
      method, body: JSON.stringify(payload), signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
    })
    if (path === '/api/events' && method === 'POST' && response.status === 204) return null
    if (!response.ok || (await response.json().catch(() => null))?.ok !== true) {
      throw new Error('Yêu cầu chưa được ghi nhận. Vui lòng thử lại.')
    }
    return response.headers.get('X-Started-In')
  } finally {
    clearTimeout(timer)
  }
}

export function track(event: LearningEvent): void {
  if (stopped) return
  try {
    const current = readPreference()
    if (current?.status !== 'accepted') return
    const { browserId, source } = current
    const controller = new AbortController()
    function onStorage(change: StorageEvent) {
      if (change.key !== preference && change.key !== null) return
      try {
        const latest = readPreference()
        if (latest?.status === 'accepted' && latest.browserId === browserId) return
      } catch {
        // Không còn xác minh được đồng ý cho mã đang gửi.
      }
      controller.abort()
    }
    const page = window
    page.addEventListener('storage', onStorage)
    sending.add(controller)
    const startedIn = event.name === 'lesson_started' ? current.startedIn : undefined
    void send('/api/events', { ...event, browserId, source, consent: true, startedIn }, 'POST', controller)
      .then(group => {
        // Sau khi máy chủ gộp ngày cũ, trình duyệt vẫn nhớ đã bắt đầu ở nhóm nào.
        if (controller.signal.aborted || (group !== 'closed' && group !== 'public')) return
        const latest = readPreference()
        if (latest?.browserId !== browserId || latest.status !== 'accepted' || latest.startedIn?.includes(group)) return
        latest.startedIn = [...(latest.startedIn ?? []), group]
        localStorage.setItem(preference, JSON.stringify(latest))
      })
      .catch(() => {}).finally(() => {
        page.removeEventListener('storage', onStorage)
        sending.delete(controller)
      })
  } catch {
    // Đo lường là tùy chọn. Mất quyền lưu trữ không làm gián đoạn bài học.
  }
}

export async function deleteEvents(): Promise<void> {
  stopSending()
  const current = readPreference()
  if (!current) {
    stopped = false
    return
  }
  // Giữ khóa để thử lại cả khi máy chủ đã xóa nhưng phản hồi bị mất.
  localStorage.setItem(preference, JSON.stringify({ ...current, status: 'deleting' }))
  stopped = false
  await send('/api/events', { browserId: current.browserId }, 'DELETE')
  if (readPreference()?.browserId === current.browserId) localStorage.removeItem(preference)
}

export async function reportIssue(report: IssueReport): Promise<void> {
  await send('/api/issues', report)
}
