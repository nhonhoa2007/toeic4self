import { describe, expect, it } from 'vitest'
import { addCalendarDays, decideNextReview, isDueOnOrBefore, vietnamDateKey } from './schedule'

describe('lịch ôn theo ngày Việt Nam', () => {
  it('đổi thời điểm sát nửa đêm UTC sang đúng ngày ở Việt Nam', () => {
    expect(vietnamDateKey(new Date('2026-12-14T16:59:59.000Z'))).toBe('2026-12-14')
    expect(vietnamDateKey(new Date('2026-12-14T17:00:00.000Z'))).toBe('2026-12-15')
  })

  it('cộng ngày lịch, kể cả khi qua tháng và năm mới', () => {
    expect(addCalendarDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addCalendarDays('2027-02-27', 3)).toBe('2027-03-02')
  })

  it('đi theo nhịp 1, 3, 7 ngày rồi chuyển sang đã học', () => {
    expect(decideNextReview(1, true, false, '2026-12-14')).toEqual({ intervalDays: 3, dueOn: '2026-12-17', status: 'due' })
    expect(decideNextReview(3, true, false, '2026-12-17')).toEqual({ intervalDays: 7, dueOn: '2026-12-24', status: 'due' })
    expect(decideNextReview(7, true, false, '2026-12-24')).toEqual({ intervalDays: 7, dueOn: null, status: 'learned' })
  })

  it('trả về một ngày nếu sai hoặc còn đoán', () => {
    expect(decideNextReview(7, false, false, '2026-12-14')).toEqual({ intervalDays: 1, dueOn: '2026-12-15', status: 'due' })
    expect(decideNextReview(3, true, true, '2026-12-14')).toEqual({ intervalDays: 1, dueOn: '2026-12-15', status: 'due' })
  })

  it('chỉ xem là đến hạn khi ngày hạn không muộn hơn hôm nay', () => {
    expect(isDueOnOrBefore('2026-12-13', '2026-12-14')).toBe(true)
    expect(isDueOnOrBefore('2026-12-14', '2026-12-14')).toBe(true)
    expect(isDueOnOrBefore('2026-12-15', '2026-12-14')).toBe(false)
    expect(isDueOnOrBefore(null, '2026-12-14')).toBe(false)
  })
})
