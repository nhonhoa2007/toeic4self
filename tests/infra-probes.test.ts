import { afterEach, expect, it, vi } from 'vitest'
import { GET as health } from '@/app/api/health/route'
import { GET as ready } from '@/app/api/ready/route'

const { getContent, checkDatabase } = vi.hoisted(() => ({ getContent: vi.fn(), checkDatabase: vi.fn() }))
vi.mock('@/server/release', () => ({ getContent }))
vi.mock('@/server/participation', () => ({ checkDatabase }))

const request = new Request('http://localhost/api/ready', { headers: { host: 'localhost:3000' } })
const release = { mode: 'release', lessons: [{}] }
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

it('health không phụ thuộc dữ liệu hoặc cấu hình', async () => {
  const response = health()
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toContain('no-store')
  expect(await response.json()).toEqual({ ok: true })
  expect(getContent).not.toHaveBeenCalled()
  expect(checkDatabase).not.toHaveBeenCalled()
})

it('ready chuyển nguyên Host và chỉ đạt khi có bản phát hành, khóa ký và DB', async () => {
  getContent.mockResolvedValue(release)
  checkDatabase.mockResolvedValue(true)
  vi.stubEnv('REVIEW_SECRET', 'x'.repeat(31))
  expect((await ready(request)).status).toBe(503)
  vi.stubEnv('REVIEW_SECRET', 'x'.repeat(32))
  const response = await ready(request)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toContain('no-store')
  expect(getContent).toHaveBeenCalledWith('localhost:3000')
  expect(await response.json()).toEqual({ ok: true })
  checkDatabase.mockResolvedValue(false)
  expect((await ready(request)).status).toBe(503)
})

it.each(['draft', 'unavailable', 'release'])('chặn %s rỗng hoặc không được phát hành', async mode => {
  vi.stubEnv('REVIEW_SECRET', 'x'.repeat(32))
  getContent.mockResolvedValue({ mode, lessons: mode === 'release' ? [] : [{}] })
  checkDatabase.mockResolvedValue(true)
  expect((await ready(request)).status).toBe(503)
  expect(checkDatabase).not.toHaveBeenCalled()
})

it('giới hạn thời gian chờ và ẩn chi tiết lỗi', async () => {
  vi.stubEnv('REVIEW_SECRET', 'x'.repeat(32))
  getContent.mockResolvedValue(release)
  checkDatabase.mockRejectedValueOnce(new Error('private')).mockReturnValueOnce(new Promise(() => {}))
  const error = await ready(request)
  expect(error.status).toBe(503)
  expect(await error.json()).toEqual({ ok: false })
  vi.useFakeTimers()
  const pending = ready(request)
  await vi.advanceTimersByTimeAsync(3000)
  expect((await pending).status).toBe(503)
})
