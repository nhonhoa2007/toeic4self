import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'

// Chỉ dùng với bản TEST của scripts/test-release.sh, cả máy chủ và DB đều cách ly.
async function exercise() {
  const port = Number(process.env.SMOKE_PORT)
  assert(Number.isInteger(port) && port > 0 && port <= 65535)
  const origin = 'http://127.0.0.1:' + port
  const get = (path: string) => fetch(origin + path, { redirect: 'error', signal: AbortSignal.timeout(10000) })
  assert.equal((await get('/api/ready')).status, 200)
  const lessons = await (await get('/api/lessons')).json()
  assert.equal(lessons[0].title, 'TEST 01')
  const landing = await (await get('/')).text()
  assert(!/TEST B tsl12|explanationsVi|correctIndex|TEST reviewer|Bản thử nội bộ/.test(landing))
  for (const { id } of lessons) {
    const html = await (await get('/bai/' + id)).text()
    assert(html.includes('TEST ' + id) && html.includes('/?lesson=' + id))
    assert(!/TEST B tsl12|explanationsVi|correctIndex|TEST reviewer|Bản thử nội bộ/.test(html))
    const image = await get('/bai/' + id + '/anh')
    assert.equal(image.status, 200)
    assert.equal(image.headers.get('content-type'), 'image/png')
    assert((await image.arrayBuffer()).byteLength > 1000)
  }
  const deck = await (await get('/api/deck')).text()
  const rows = deck.trimEnd().split('\n')
  assert.equal(rows.length, 100)
  assert(rows.every(row => row.split('\t').length === 9))
  console.log('Đủ 10 trang, 10 ảnh và 100 thẻ TEST.')

  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, userAgent: 'ChamTu QA' })
    page.setDefaultTimeout(10000)
    const errors: string[] = []
    const events: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', response => {
      const req = response.request()
      if (response.status() >= 400) errors.push(req.url() + ' HTTP ' + response.status())
      if (req.url() === origin + '/api/events' && req.method() === 'POST') {
        const event = req.postDataJSON()
        if (event.source !== 'community' || response.status() !== 200) errors.push(event.name)
        events.push(event.name)
      }
    })
    await page.goto(origin + '/bai/01?src=community')
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
    const consent = page.getByRole('checkbox', { name: /Tôi đồng ý/ })
    await expect(consent).not.toBeChecked()
    assert.equal(await page.evaluate(() => localStorage.length), 0)
    await consent.check()
    await expect(page.getByText(/Đã bật đo lường/)).toBeVisible()
    await page.getByRole('link', { name: /Làm 5 câu/ }).click()
    for (let i = 0; i < 5; i++) {
      await page.getByRole('radio').nth(1).check()
      const grade = page.waitForResponse(origin + '/api/grade')
      await page.getByRole('button', { name: 'Nộp đáp án' }).click()
      const { cardId, reviewToken } = await (await grade).json()
      assert(reviewToken)
      if (!i) {
        const early = await page.request.post(origin + '/api/review', { data: { cardId, reviewToken } })
        assert.equal(early.status(), 403)
        await page.getByText('Xem lời giải và ví dụ').click()
        await page.getByText('Báo lỗi câu hỏi').click()
        await page.getByRole('button', { name: 'Gửi báo lỗi' }).click()
        await expect(page.getByText(/Đã gửi báo lỗi/)).toBeVisible()
      }
      await page.getByRole('button', { name: i === 4 ? /Xem kết quả/ : /Câu tiếp theo/ }).click()
    }
    await expect(page.getByText('5 nghĩa đã vào sổ ôn.')).toBeVisible()
    await expect.poll(() => events.length).toBe(9)
    assert.equal(events.filter(e => e === 'answer_submitted').length, 5)
    for (const name of ['lesson_started','explanation_opened','lesson_completed','issue_reported']) assert(events.includes(name))
    await page.goto(origin + '/huong-dan')
    await page.getByRole('button', { name: 'Rút đồng ý' }).click()
    await expect(page.getByRole('checkbox', { name: /Tôi đồng ý/ })).not.toBeChecked()
    page.once('dialog', dialog => dialog.accept())
    await page.getByRole('button', { name: 'Xóa sự kiện đo lường' }).click()
    await expect(page.getByText(/Đã dừng đo.*Không còn/)).toBeVisible()
    assert.deepEqual(errors, [])
    console.log('Chromium 360 px hoàn tất 5 câu, báo lỗi, ghi 9 sự kiện tự nguyện và yêu cầu xóa.')
  } finally {
    await browser.close()
  }
}

exercise().catch(error => {
  console.error(error)
  process.exitCode = 1
})
