import { expect, test, type Page } from '@playwright/test'
import lessons from '../content/lessons.json'

const lesson = lessons.find(item => item.id === '01')!
const { a, b } = lesson.pairs[0]
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true })

async function scheduleFirstCard(page: Page) {
  await page.clock.setFixedTime(new Date('2026-12-14T23:30:00+07:00'))
  await page.goto('/?lesson=01')
  await page.getByRole('radio').nth(a.correctIndex).check()
  await page.getByRole('checkbox').check()
  await button(page, 'Nộp đáp án').click()
  await expect(button(page, 'Câu tiếp theo')).toBeEnabled()
}

test('bàn phím đi từ lựa chọn đến lời giải rồi sang câu kế tiếp', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/?lesson=01')
  await expect(page.getByRole('heading', { name: a.prompt })).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('radio').nth(1)).toBeChecked()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await expect(page.getByRole('checkbox')).toBeChecked()
  await page.keyboard.press('Tab')
  await expect(button(page, 'Nộp đáp án')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(button(page, 'Câu tiếp theo')).toBeEnabled()
  await page.keyboard.press('Tab')
  await expect(page.getByText('Xem lời giải và ví dụ')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.explanation-detail p[lang=en]')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(button(page, 'Câu tiếp theo')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: lesson.pairs[1].a.prompt })).toBeFocused()
})

test.describe('Cảm ứng 360px ở múi giờ khác Việt Nam', () => {
  // Keep each engine's own user agent; this is touch emulation, not a physical phone.
  test.use({ deviceScaleFactor: 2, isMobile: true, hasTouch: true, viewport: { width: 360, height: 800 }, timezoneId: 'America/Los_Angeles' })

  test('nộp hai lần, giữ màn hình trống qua nửa đêm Việt Nam và chỉ tải B khi bắt đầu ôn', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-31T23:58:00+07:00') })
    const requests: string[] = []
    page.on('request', request => requests.push(new URL(request.url()).pathname))
    const practice = page.waitForResponse('**/api/practice?lessonId=01')
    const home = await page.goto('/?lesson=01')
    const html = await home!.text()
    for (const lesson of lessons) for (const { b } of lesson.pairs) expect(html).not.toContain(b.prompt)
    expect(await (await practice).json()).toEqual(lesson.pairs.map(({ a: { id, prompt, options } }) => ({ id, prompt, options })))
    await page.getByRole('radio').nth(a.correctIndex).tap()
    await page.getByRole('checkbox').tap()
    const submit = button(page, 'Nộp đáp án')
    const pending = Promise.withResolvers<void>()
    await page.route('**/api/grade', async route => {
      await pending.promise
      await route.continue()
    }, { times: 1 })
    await submit.tap()
    const grading = button(page, 'Đang chấm…')
    await expect(grading).toBeDisabled()
    await grading.tap({ force: true })
    pending.resolve()
    await expect(button(page, 'Câu tiếp theo')).toBeEnabled()
    expect(requests.filter(path => path === '/api/grade')).toHaveLength(1)
    await button(page, 'Đến hạn').tap()
    const empty = page.getByRole('heading', { name: 'Chưa có thẻ đến hạn' })
    await expect(empty).toBeVisible()
    await page.clock.fastForward(3 * 60 * 1000)
    await expect(button(page, 'Đến hạn 1')).toBeVisible()
    await expect(empty).toHaveCount(0)
    expect(requests).not.toContain('/api/review')
    await page.getByRole('main').getByRole('button', { name: /Bắt đầu ôn/ }).tap()
    await expect(page.getByRole('heading', { name: b.prompt })).toBeVisible()
    await expect(page.locator('.review-word-context, .option-explanation')).toHaveCount(0)
    await page.getByRole('radio').nth(b.correctIndex).tap()
    await submit.tap()
    await button(page, 'Xem kết quả').tap()
    await button(page, 'Xem sổ học').tap()
    await expect(page.locator('.notebook-entry')).toContainText('Ôn ngày 4 tháng 1')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    expect(requests).not.toContain('/api/events')
  })
})

test('hai tab nộp cùng lượt ôn chỉ tăng một nhịp', async ({ context, page }) => {
  await scheduleFirstCard(page)
  await page.clock.setFixedTime(new Date('2026-12-15T00:01:00+07:00'))
  const other = await context.newPage()
  for (const tab of [page, other]) {
    await tab.goto('/')
    await button(tab, 'Đến hạn 1').click()
    await tab.getByRole('radio').nth(b.correctIndex).check()
  }
  await button(page, 'Nộp đáp án').click()
  await expect(button(page, 'Xem kết quả')).toBeEnabled()
  await button(other, 'Nộp đáp án').click()
  await expect(other.getByText(/Lịch ôn đã thay đổi/)).toBeVisible()
  await page.reload()
  await button(page, 'Sổ lỗi').click()
  await expect(page.locator('.notebook-entry')).toContainText('Nhịp 3 ngày')
  await expect(page.locator('.notebook-entry')).toContainText('Ôn ngày 18 tháng 12')
})

test('sổ học và số thẻ đến hạn cập nhật khi tab khác học hoặc ôn', async ({ context, page }) => {
  await page.clock.setFixedTime(new Date('2026-12-14T23:30:00+07:00'))
  await page.goto('/')
  const other = await context.newPage()
  await scheduleFirstCard(other)
  await button(page, 'Sổ lỗi').click()
  await expect(page.locator('.notebook-entry')).toHaveCount(1)
  for (const tab of [page, other]) {
    await tab.clock.setFixedTime(new Date('2026-12-15T00:01:00+07:00'))
    await tab.evaluate(() => window.dispatchEvent(new Event('focus')))
  }
  await button(page, 'Đến hạn 1').click()
  await expect(page.getByRole('heading', { name: b.prompt })).toBeVisible()
  await button(other, 'Đến hạn 1').click()
  await other.getByRole('radio').nth(b.correctIndex).check()
  await button(other, 'Nộp đáp án').click()
  await expect(button(other, 'Xem kết quả')).toBeEnabled()
  await button(page, 'Đến hạn').click()
  await expect(page.getByRole('heading', { name: 'Chưa có thẻ đến hạn' })).toBeVisible()
  await button(page, 'Sổ lỗi').click()
  await expect(page.locator('.notebook-entry')).toContainText('Nhịp 3 ngày')
  await expect(page.locator('.notebook-entry')).toContainText('Ôn ngày 18 tháng 12')
})

test('mở Đến hạn trong lúc liên kết bài đang tải vẫn giữ câu B khi câu A về chậm', async ({ page }) => {
  await scheduleFirstCard(page)
  await page.clock.setFixedTime(new Date('2026-12-15T12:00:00+07:00'))
  const pending = Promise.withResolvers<void>()
  const loading = Promise.withResolvers<void>()
  const delivered = Promise.withResolvers<void>()
  await page.route('**/api/practice?lessonId=01', async route => {
    loading.resolve()
    await pending.promise
    try { await route.continue() } finally { delivered.resolve() }
  }, { times: 1 })
  await page.reload()
  await loading.promise
  await button(page, 'Đến hạn 1').click()
  await expect(page.getByRole('heading', { name: b.prompt })).toBeVisible()
  pending.resolve()
  await delivered.promise
  await button(page, 'Nộp đáp án').waitFor({ state: 'visible' })
  await page.getByRole('radio').nth(b.correctIndex).check()
  await button(page, 'Nộp đáp án').click()
  await expect(page.locator('.review-comparison')).toBeVisible()
  await expect(page.getByRole('heading', { name: b.prompt })).toBeVisible()
})

for (const correct of [true, false]) {
  test('chỉ đối chiếu A/B sau khi nộp câu B ' + (correct ? 'đúng' : 'sai'), async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await scheduleFirstCard(page)
    await expect(page.locator('.review-comparison')).toHaveCount(0)
    await page.clock.setFixedTime(new Date('2026-12-15T00:01:00+07:00'))
    await page.reload()
    const review = page.waitForResponse('**/api/review')
    await button(page, 'Đến hạn 1').click()
    expect(await (await review).json()).toEqual({ id: b.id, prompt: b.prompt, options: b.options })
    await expect(page.locator('.review-comparison, .review-word-context, .option-explanation')).toHaveCount(0)
    await page.getByRole('radio').nth(correct ? b.correctIndex : (b.correctIndex + 1) % 4).check()
    const grade = page.waitForResponse('**/api/grade')
    await button(page, 'Nộp đáp án').click()
    expect((await (await grade).json()).comparison).toEqual({
      question: { id: a.id, prompt: a.prompt, options: a.options },
      answer: { correctIndex: a.correctIndex, explanationsVi: a.explanationsVi },
    })
    const comparison = page.locator('.review-comparison')
    await expect(comparison).toBeVisible()
    await comparison.locator('summary').press('Enter')
    for (const question of [a, b]) {
      await expect(comparison.getByText(question.prompt, { exact: true })).toBeVisible()
      await expect(comparison.getByText(question.explanationsVi[question.correctIndex], { exact: true })).toBeVisible()
    }
    await expect(comparison.getByText('· Đáp án đúng', { exact: true })).toHaveCount(2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    if (!correct) await page.screenshot({ path: test.info().outputPath('mobile-comparison.png'), fullPage: true })
    await button(page, 'Xem kết quả').click()
    await button(page, 'Xem sổ học').click()
    await expect(page.locator('.notebook-entry')).toContainText(correct ? 'Nhịp 3 ngày' : 'Nhịp 1 ngày')
  })
}

test('ôn đủ nhịp 1, 3, 7 ngày, đã học rồi sai ở A sẽ trở lại lịch 1 ngày', async ({ page }) => {
  await scheduleFirstCard(page)
  for (const [day, label, due] of [
    ['2026-12-15', 'Nhịp 3 ngày', 'Ôn ngày 18 tháng 12'],
    ['2026-12-18', 'Nhịp 7 ngày', 'Ôn ngày 25 tháng 12'],
    ['2026-12-25', 'Nhịp 7 ngày', 'Đã học'],
  ]) {
    await page.clock.setFixedTime(new Date(day + 'T12:00:00+07:00'))
    await page.reload()
    await button(page, 'Đến hạn 1').click()
    await expect(page.getByRole('heading', { name: b.prompt })).toBeVisible()
    await expect(page.locator('.review-comparison, .review-word-context, .option-explanation')).toHaveCount(0)
    await page.getByRole('radio').nth(b.correctIndex).check()
    await button(page, 'Nộp đáp án').click()
    await button(page, 'Xem kết quả').click()
    await button(page, 'Xem sổ học').click()
    await expect(page.locator('.notebook-entry')).toContainText(label)
    await expect(page.locator('.notebook-entry')).toContainText(due)
  }
  await page.reload()
  await button(page, 'Sổ lỗi').click()
  await expect(page.locator('.notebook-entry')).toContainText('Đã học')
  await button(page, 'Đến hạn').click()
  await expect(page.getByRole('heading', { name: 'Chưa có thẻ đến hạn' })).toBeVisible()
  await page.goto('/?lesson=01')
  await page.getByRole('radio').nth((a.correctIndex + 1) % 4).check()
  await button(page, 'Nộp đáp án').click()
  await button(page, 'Sổ lỗi').click()
  await expect(page.locator('.notebook-entry')).toHaveCount(1)
  await expect(page.locator('.notebook-entry')).toContainText('Nhịp 1 ngày')
  await expect(page.locator('.notebook-entry')).toContainText('Ôn ngày 26 tháng 12')
})

test('giữ lịch cũ khi bài đổi phiên bản và không tải B của bản mới', async ({ page }) => {
  const calls: string[] = []
  page.on('request', request => calls.push(new URL(request.url()).pathname))
  await scheduleFirstCard(page)
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const opening = indexedDB.open('toeic4self-study')
      opening.onsuccess = () => resolve(opening.result)
      opening.onerror = () => reject(opening.error)
    })
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('notebook', 'readwrite')
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
        const store = tx.objectStore('notebook')
        const read = store.openCursor()
        read.onsuccess = () => {
          const cursor = read.result!
          cursor.update({ ...cursor.value, version: cursor.value.version + 1 })
        }
      })
    } finally { db.close() }
  })
  await page.clock.setFixedTime(new Date('2026-12-15T00:01:00+07:00'))
  await page.reload()
  await button(page, 'Đến hạn').click()
  await expect(page.getByText(/Có 1 lịch ôn của bài tạm ẩn hoặc cần cập nhật/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Chưa có thẻ đến hạn' })).toBeVisible()
  await button(page, 'Sổ lỗi').click()
  await expect(page.locator('.notebook-entry')).toHaveCount(1)
  await expect(button(page, 'Làm lại bài 01')).toBeVisible()
  expect(calls).not.toContain('/api/review')
})

test('xóa tiến độ từ trang riêng tư cũng làm trống sổ ở tab đang mở', async ({ context, page }) => {
  await scheduleFirstCard(page)
  await button(page, 'Sổ lỗi').click()
  await expect(page.locator('.notebook-entry')).toHaveCount(1)
  const guide = await context.newPage()
  await guide.goto('/huong-dan#rieng-tu')
  guide.once('dialog', dialog => dialog.accept())
  await button(guide, 'Xóa tiến độ trên máy').click()
  await expect(guide.getByText('Đã xóa tiến độ trên trình duyệt.')).toBeVisible()
  await expect(page.locator('.notebook-entry')).toHaveCount(0)
  await expect(button(page, 'Xóa tiến độ')).toBeDisabled()
})

test('phản hồi chấm về chậm không khôi phục tiến độ đã xóa ở tab khác', async ({ context, page }) => {
  await scheduleFirstCard(page)
  await button(page, 'Câu tiếp theo').click()
  await page.getByRole('radio').first().check()
  await page.getByRole('checkbox').check()
  const pending = Promise.withResolvers<void>()
  await page.route('**/api/grade', async route => {
    await pending.promise
    await route.continue()
  }, { times: 1 })
  await button(page, 'Nộp đáp án').click()
  await expect(button(page, 'Đang chấm…')).toBeDisabled()
  const guide = await context.newPage()
  await guide.goto('/huong-dan#rieng-tu')
  guide.once('dialog', dialog => dialog.accept())
  await button(guide, 'Xóa tiến độ trên máy').click()
  await expect(page.getByRole('heading', { name: 'Sổ học đang trống' })).toBeVisible()
  const grade = page.waitForResponse('**/api/grade')
  pending.resolve()
  await grade
  await page.reload()
  await button(page, 'Sổ lỗi').click()
  await expect(page.getByRole('heading', { name: 'Sổ học đang trống' })).toBeVisible()
  await expect(button(page, 'Xóa tiến độ')).toBeDisabled()
})

test('hai hồ sơ độc lập, xóa sự kiện lỗi mạng vẫn thử lại được mà không gửi thêm lượt học', async ({ page, browser }) => {
  const requests: { method: string; browserId: string }[] = []
  await page.route('**/api/events', route => {
    const request = route.request()
    requests.push({ method: request.method(), browserId: request.postDataJSON().browserId })
    if (request.method() === 'DELETE' && requests.length === 2) return route.abort()
    return route.fulfill({ json: { ok: true } })
  })
  await page.goto('/')
  const consent = page.getByRole('checkbox', { name: /Tôi đồng ý/ })
  test.skip(!await consent.count(), 'Cần máy chủ bật đo lường')
  await consent.check()
  await button(page, 'Bắt đầu 5 câu').first().click()
  await expect.poll(() => requests.length).toBe(1)
  const remove = async () => {
    await page.goto('/huong-dan#rieng-tu')
    page.once('dialog', dialog => dialog.accept())
    await button(page, 'Xóa sự kiện đo lường').click()
  }
  await remove()
  await expect(page.getByText(/chưa xác nhận xóa/)).toBeVisible()
  await expect(consent).not.toBeChecked()
  await scheduleFirstCard(page)
  await remove()
  await expect(page.getByText(/Không còn sự kiện chi tiết/)).toBeVisible()
  expect(requests.map(item => item.method)).toEqual(['POST', 'DELETE', 'DELETE'])
  expect(new Set(requests.map(item => item.browserId)).size).toBe(1)
  await page.goto('/')
  await button(page, 'Sổ lỗi').click()
  await expect(page.locator('.notebook-entry')).toHaveCount(1)
  const guest = await browser.newPage()
  try {
    await guest.goto(page.url())
    await expect(guest.getByRole('checkbox', { name: /Tôi đồng ý/ })).not.toBeChecked()
    await button(guest, 'Sổ lỗi').click()
    await expect(guest.getByRole('heading', { name: 'Sổ học đang trống' })).toBeVisible()
    await expect(button(guest, 'Xóa tiến độ')).toBeDisabled()
  } finally {
    await guest.close()
  }
})
