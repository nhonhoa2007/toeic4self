import { expect, test } from '@playwright/test'
import lessons from '../content/lessons.json'
import type { IssueReport, LearningEvent } from '../src/lib/participation'

test.use({ viewport: { width: 360, height: 800 } })

test('10 trang chia sẻ có ví dụ, metadata sạch và không lộ câu ôn', async ({ page, request }) => {
  for (const lesson of lessons) {
    const path = '/bai/' + lesson.id
    const response = await page.goto(path + '?src=video&score=5&user=private')
    expect(response?.status()).toBe(200)
    const html = await response!.text()
    for (const { b } of lesson.pairs) expect(html).not.toContain(b.prompt)
    expect(html).not.toContain('correctIndex')
    await expect(page.locator('.example-card')).toHaveCount(2)
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', new RegExp(path + '$'))
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', new RegExp(path + '/anh$'))
    await expect(page.getByRole('link', { name: 'Làm 5 câu · Bài ' + lesson.id })).toHaveAttribute('href', '/?lesson=' + lesson.id + '&src=video')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  }
  const image = await request.get('/bai/07/anh')
  expect(image.headers()['content-type']).toContain('image/png')
  const bytes = await image.body()
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630])
  expect((await request.get('/bai/11/anh')).status()).toBe(404)
})

test('chia sẻ bằng bàn phím, mất mạng giữ đáp án và gửi lại báo lỗi không trùng', async ({ page, context }) => {
  const lesson = lessons[3]
  const reports: IssueReport[] = []
  const events: string[] = []
  await page.route('**/api/events', route => { events.push(route.request().method()); return route.fulfill({ json: { ok: true } }) })
  await page.route('**/api/issues', route => {
    reports.push(route.request().postDataJSON())
    return route.fulfill({ status: reports.length === 1 ? 503 : 200, json: { ok: reports.length > 1 } })
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: ({ url }: { url: string }) => { document.body.dataset.share = url } })
  })
  await page.goto('/bai/04?src=community&score=5&user=private')
  await page.getByRole('button', { name: 'Chia sẻ bài' }).press('Enter')
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
  await expect(page.locator('body')).toHaveAttribute('data-share', canonical!)
  await page.getByRole('link', { name: 'Làm 5 câu · Bài 04' }).press('Enter')
  await expect(page.getByRole('heading', { name: lesson.pairs[0].a.prompt })).toBeFocused()
  await expect(page.locator('.issue-form')).toHaveCount(0)
  const radio = page.getByRole('radio').first()
  await radio.press('Space')
  await page.getByRole('checkbox').check()
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Nộp đáp án' }).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Không kết nối được')
  await expect(radio).toBeChecked()
  await expect(page.getByRole('checkbox')).toBeChecked()
  await context.setOffline(false)
  const grade = page.waitForRequest('**/api/grade')
  await page.getByRole('button', { name: 'Thử lại' }).click()
  expect((await grade).postDataJSON()).toMatchObject({ guessed: true, version: lesson.version, selectedIndex: 0 })
  await page.getByText('Xem lời giải và ví dụ').press('Enter')
  await page.getByText('Báo lỗi câu hỏi').click()
  await page.getByRole('combobox').selectOption('explanation')
  await page.getByRole('button', { name: 'Gửi báo lỗi' }).click()
  await page.getByRole('button', { name: 'Gửi lại báo lỗi' }).click()
  await expect(page.locator('.issue-form')).toContainText('Đã gửi báo lỗi')
  expect(reports[0]).toEqual(reports[1])
  expect(reports[0]).toEqual({ lessonId: '04', version: lesson.version, cardId: lesson.pairs[0].cardId,
    questionId: expect.any(String), type: 'explanation', requestId: expect.stringMatching(/^[\da-f-]{36}$/) })
  await page.getByRole('button', { name: 'Thẻ học' }).click()
  await page.getByText('Báo lỗi thẻ').click()
  await page.getByRole('button', { name: 'Gửi báo lỗi' }).click()
  await expect(page.locator('.issue-form')).toContainText('Đã gửi báo lỗi')
  expect(reports[2]).not.toHaveProperty('questionId')
  expect(reports[2].cardId).toEqual(lesson.cards[0].id)
  expect(events).toEqual([])
})

test('trang hướng dẫn có chính sách, liên hệ và chỉ hiển thị Anki khi mở', async ({ page }) => {
  await page.goto('/huong-dan#rieng-tu')
  for (const id of ['rieng-tu', 'nguon', 'dieu-khoan', 'lien-he']) await expect(page.locator('#' + id)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  if (await page.getByText('Bản thử nội bộ', { exact: true }).count()) {
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.getByText(/Anki/)).toHaveCount(0)
  }
})

test('đồng ý đo, mở lời giải một lần, rút và xóa sự kiện độc lập với sổ lỗi', async ({ page }) => {
  const events: (LearningEvent & { source: string; browserId: string })[] = []
  const deletions: object[] = []
  await page.route('**/api/events', route => {
    const request = route.request()
    if (request.method() === 'DELETE') deletions.push(request.postDataJSON())
    else events.push(request.postDataJSON())
    return route.fulfill({ json: { ok: true } })
  })
  await page.goto('/bai/01?src=video')
  const consent = page.getByRole('checkbox', { name: /Tôi đồng ý/ })
  test.skip(!await consent.count(), 'Cần máy chủ bật ANALYTICS_ENABLED=1 và có DATABASE_URL')
  await expect(consent).not.toBeChecked()
  await consent.check()
  await page.getByRole('link', { name: 'Làm 5 câu · Bài 01' }).click()
  await page.getByRole('radio').first().check()
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Nộp đáp án' }).click()
  const explanation = page.getByText('Xem lời giải và ví dụ')
  for (let i = 0; i < 3; i++) await explanation.click()
  await expect.poll(() => events.length).toBe(3)
  expect(events.map(event => event.name)).toEqual(['lesson_started', 'answer_submitted', 'explanation_opened'])
  expect(new Set(events.map(event => event.sessionId)).size).toBe(1)
  expect(events.every(event => event.source === 'video' && !('reviewToken' in event))).toBeTruthy()
  await page.getByRole('link', { name: 'Quyền riêng tư' }).click()
  await page.getByRole('button', { name: 'Rút đồng ý' }).click()
  await expect(consent).not.toBeChecked()
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Xóa sự kiện đo lường' }).click()
  await expect.poll(() => deletions).toEqual([{ browserId: events[0].browserId }])
  await page.goto('/')
  await page.getByRole('button', { name: 'Sổ lỗi' }).click()
  await expect(page.locator('.notebook-entry')).toHaveCount(1)
  expect(events).toHaveLength(3)
})
