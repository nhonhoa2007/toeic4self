import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { deleteEvents, getConsent, reportIssue, setConsent, track } from '@/lib/participation-client'

const data = new Map<string,string>()
const storage = {
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => data.set(key, value),
  removeItem: (key: string) => data.delete(key),
}
const send = vi.fn<typeof fetch>()
const start = { name: 'lesson_started', lessonId: '01', version: 1, sessionId: crypto.randomUUID() } as const
const report = { lessonId: '01', version: 1, requestId: crypto.randomUUID(), type: 'translation' } as const
const payload = (i: number) => JSON.parse(String(send.mock.calls[i][1]?.body))

beforeEach(() => {
  data.clear()
  vi.stubGlobal('window', Object.assign(new EventTarget(), { location: { search: '?src=anki' } }))
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('fetch', send.mockReset().mockImplementation(async () => Response.json({ ok: true })))
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('không tạo khóa, ghi lựa chọn hay gửi sự kiện trước khi đồng ý, vẫn nhận phản hồi', async () => {
  const generate = vi.spyOn(crypto, 'randomUUID')
  expect(getConsent()).toBe(false)
  track(start)
  setConsent(false)
  await deleteEvents()
  expect(generate).not.toHaveBeenCalled()
  expect(send).not.toHaveBeenCalled()
  expect(data.size).toBe(0)
  await reportIssue(report)
  expect(send).toHaveBeenCalledTimes(1)
  expect(send.mock.calls[0][0]).toBe('/api/issues')
  expect(payload(0)).toEqual(report)
})

it('giữ kênh đầu, hủy lượt đang gửi khi rút đồng ý, không gửi lại các lượt đã bỏ qua', () => {
  setConsent(true)
  track(start)
  expect(getConsent()).toBe(true)
  setConsent(false)
  expect(send.mock.calls[0][1]?.signal?.aborted).toBe(true)
  track(start)
  window.location.search = '?src=video'
  setConsent(true)
  track(start)
  expect(send).toHaveBeenCalledTimes(2)
  expect(payload(1)).toEqual({ ...start, browserId: payload(0).browserId, source: 'anki', consent: true })
})

it('giữ đúng mã để xóa lại khi rớt mạng hoặc chưa có xác nhận và đổi mã khi tham gia lại', async () => {
  window.location.search = '?src=unlisted'
  setConsent(true)
  track(start)
  expect(payload(0).source).toBe('origin')
  const { browserId } = payload(0)
  setConsent(false)
  send.mockRejectedValueOnce(new Error('Mất mạng'))
  await expect(deleteEvents()).rejects.toThrow()
  send.mockResolvedValueOnce(Response.json({ ok: false }))
  await expect(deleteEvents()).rejects.toThrow()
  setConsent(true)
  expect(getConsent()).toBe(false)
  track(start)
  await deleteEvents()
  expect(send).toHaveBeenCalledTimes(4)
  for (const i of [1,2,3]) {
    expect(send.mock.calls[i][1]?.method).toBe('DELETE')
    expect(payload(i)).toEqual({ browserId })
  }
  expect(data.size).toBe(0)
  setConsent(true)
  track(start)
  expect(payload(4).browserId).not.toBe(browserId)
})

it('không đo khi trình duyệt chặn lưu trữ, không cản gửi báo lỗi', async () => {
  vi.spyOn(storage, 'getItem').mockImplementation(() => { throw new Error('Chặn lưu trữ') })
  setConsent(true)
  expect(getConsent()).toBe(false)
  track(start)
  await reportIssue(report)
  expect(send).toHaveBeenCalledTimes(1)
  expect(payload(0)).toEqual(report)
})

it('ghi nhớ nhóm có lượt bắt đầu được máy chủ xác nhận', async () => {
  setConsent(true)
  send.mockResolvedValueOnce(Response.json({ ok: true }, { headers: { 'X-Started-In': 'closed' } }))
  track(start)
  await vi.waitFor(() => expect([...data.values()][0]).toContain('closed'))
  setConsent(false)
  setConsent(true)
  track(start)
  expect(payload(1).startedIn).toEqual(['closed'])
})

it('không báo đã nhận lỗi khi phản hồi thiếu xác nhận và giữ mã khi thử lại', async () => {
  for (const response of [Response.json({ ok: false }), new Response(null, { status: 204 }), new Response('html')]) {
    send.mockResolvedValueOnce(response)
    await expect(reportIssue(report)).rejects.toThrow()
  }
  await reportIssue(report)
  for (let i = 0; i < 4; i++) expect(payload(i)).toEqual(report)
})

it('hủy yêu cầu đang chờ khi tab khác rút đồng ý, vẫn có thể báo lỗi', async () => {
  setConsent(true)
  track(start)
  const [key, raw] = [...data.entries()][0]
  data.set(key, JSON.stringify({ ...JSON.parse(raw), status: 'declined' }))
  window.dispatchEvent(Object.assign(new Event('storage'), { key }))
  expect(send.mock.calls[0][1]?.signal?.aborted).toBe(true)
  track(start)
  await reportIssue(report)
  expect(send).toHaveBeenCalledTimes(2)
  expect(payload(1)).toEqual(report)
})

it('đọc đồng ý mới từ tab khác sau khi đã rút đồng ý hoặc xóa sự kiện ở tab này', async () => {
  setConsent(true)
  for (const remove of [false, true]) {
    if (remove) await deleteEvents()
    else setConsent(false)
    const key = 'toeic4self.analytics.v1'
    const browserId = crypto.randomUUID()
    data.set(key, JSON.stringify({ browserId, source: 'video', status: 'accepted' }))
    window.dispatchEvent(Object.assign(new Event('storage'), { key }))
    expect(getConsent()).toBe(true)
    track(start)
    expect(payload(send.mock.calls.length - 1)).toMatchObject({ browserId, source: 'video' })
  }
})

it('vẫn dừng gửi tại tab này khi không lưu được lựa chọn rút đồng ý', () => {
  setConsent(true)
  track(start)
  vi.spyOn(storage, 'setItem').mockImplementation(() => { throw new Error('Hết bộ nhớ') })
  setConsent(false)
  expect(getConsent()).toBe(false)
  expect(send.mock.calls[0][1]?.signal?.aborted).toBe(true)
  track(start)
  expect(send).toHaveBeenCalledTimes(1)
})

it('không gửi dữ liệu từ lựa chọn đã hỏng', () => {
  setConsent(true)
  const [key, raw] = [...data.entries()][0]
  data.set(key, JSON.stringify({ ...JSON.parse(raw), browserId: 'invalid' }))
  expect(getConsent()).toBe(false)
  track(start)
  expect(send).not.toHaveBeenCalled()
})
