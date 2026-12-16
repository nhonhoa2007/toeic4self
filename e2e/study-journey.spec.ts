import { expect, test, type Page } from '@playwright/test'
import lessons from '../content/lessons.json'

const lessonOne = lessons.find(item => item.id === '01')!
const lessonTwo = lessons.find(item => item.id === '02')!
const letters = ['A', 'B', 'C', 'D']

async function practiceWithGuesses(page: Page, guessCount: number) {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.clock.setFixedTime(new Date('2026-12-14T23:30:00+07:00'))
  await page.goto('/')
  const start = page.getByRole('button', { name: 'Làm 5 câu · Bài 01' })
  await expect(start).toBeInViewport({ ratio: 1 })
  await start.click()
  for (const [index, { a }] of lessonOne.pairs.entries()) {
    await expect(page.getByRole('heading', { name: a.prompt })).toBeFocused()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    await page.getByRole('radio').nth(a.correctIndex).check()
    if (index < guessCount) await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: 'Nộp đáp án' }).click()
    await page.getByRole('button', { name: index === 4 ? 'Xem kết quả' : 'Câu tiếp theo' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Bạn đã hoàn thành 5 câu.' })).toBeVisible()
  await expect(page.getByRole('main')).toBeFocused()
}

test('360px, keyboard, hoàn thành bài, xem sổ lỗi và ôn câu B đến hạn', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.clock.install({ time: new Date('2026-12-14T12:00:00+07:00') })
  const gradeRequests: string[] = []
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/api/grade') gradeRequests.push(request.postData() ?? '')
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Chọn chủ đề để bắt đầu/ })).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(10)
  await page.screenshot({ path: test.info().outputPath('mobile-home.png'), fullPage: true })

  await page.getByRole('button', { name: 'Bắt đầu 5 câu' }).first().click()
  await expect(page.getByRole('heading', { name: lessonOne.pairs[0].a.prompt })).toBeVisible()
  await expect(page.getByRole('radio')).toHaveCount(4)

  const firstQuestion = lessonOne.pairs[0].a
  const wrongIndex = firstQuestion.correctIndex === 0 ? 1 : 0
  const firstRadio = page.getByRole('radio', { name: letters[wrongIndex] + '. ' + firstQuestion.options[wrongIndex] })
  await firstRadio.focus()
  await page.keyboard.press('Space')
  await expect(firstRadio).toBeChecked()
  expect(gradeRequests).toHaveLength(0)
  await page.getByRole('button', { name: 'Nộp đáp án' }).click()
  await expect(page.locator('.answer-feedback')).toBeVisible()
  await expect(page.locator('.option-explanation')).toHaveCount(4)
  await expect.poll(() => gradeRequests.length).toBe(1)

  for (let questionIndex = 1; questionIndex < lessonOne.pairs.length; questionIndex += 1) {
    await page.getByRole('button', { name: 'Câu tiếp theo' }).click()
    const question = lessonOne.pairs[questionIndex].a
    await expect(page.getByRole('heading', { name: question.prompt })).toBeVisible()
    const correct = page.getByRole('radio', { name: letters[question.correctIndex] + '. ' + question.options[question.correctIndex] })
    await correct.check()
    expect(gradeRequests).toHaveLength(questionIndex)
    await page.getByRole('button', { name: 'Nộp đáp án' }).click()
    await expect(page.locator('.answer-feedback')).toBeVisible()
    await expect.poll(() => gradeRequests.length).toBe(questionIndex + 1)
  }
  await page.getByRole('button', { name: 'Xem kết quả' }).click()
  await expect(page.getByRole('heading', { name: 'Bạn đã hoàn thành 5 câu.' })).toBeVisible()
  await expect(page.locator('.score-panel')).toContainText('4')
  await expect(page.locator('.summary-review-note time')).toContainText('15 tháng 12')
  await page.screenshot({ path: test.info().outputPath('mobile-summary.png'), fullPage: true })

  await page.getByRole('button', { name: 'Mở sổ lỗi' }).click()
  const focusCardId = lessonOne.pairs[0].cardId
  const focusCard = lessonOne.cards.find(card => card.id === focusCardId)!
  await expect(page.getByRole('heading', { name: 'Sổ học của bạn' })).toBeVisible()
  await expect(page.getByRole('heading', { name: new RegExp(focusCard.word) })).toBeVisible()
  await expect(page.getByText('Có câu trả lời sai')).toBeVisible()

  await page.clock.fastForward(24 * 60 * 60 * 1000)
  await page.reload()
  await expect(page.getByRole('heading', { name: /Chọn chủ đề để bắt đầu/ })).toBeVisible()
  await expect(page.locator('.mobile-nav').getByRole('button', { name: /Đến hạn/ })).toBeVisible()
  await page.locator('.mobile-nav').getByRole('button', { name: /Đến hạn/ }).click()
  await expect(page.getByRole('heading', { name: 'Ôn những từ đã đến hạn.' })).toBeVisible()
  await expect(page.getByRole('heading', { name: lessonOne.pairs[0].b.prompt })).toBeVisible()
  await expect(page.locator('.review-word-context, .option-explanation')).toHaveCount(0)
  await expect(page.getByText(focusCard.meaningVi)).toHaveCount(0)
  const reviewQuestion = lessonOne.pairs[0].b
  await page.getByRole('radio', { name: letters[reviewQuestion.correctIndex] + '. ' + reviewQuestion.options[reviewQuestion.correctIndex] }).check()
  await page.getByRole('button', { name: 'Nộp đáp án' }).click()
  await expect(page.locator('.answer-feedback')).toBeVisible()
  await expect.poll(() => gradeRequests.length).toBe(6)
  await expect(page.locator('.review-word-context')).toContainText(focusCard.meaningVi)
  await page.getByRole('button', { name: 'Xem kết quả' }).click()
  await expect(page.getByRole('heading', { name: /Đã ôn xong/ })).toBeVisible()
  await expect(page.locator('.summary-intro')).toContainText('1 câu đúng không đoán')
})

test('360px, thử chấm lại giữ lựa chọn và chỉ câu đúng không đoán qua mốc 1 ngày', async ({ page }) => {
  await practiceWithGuesses(page, 2)
  await expect(page.locator('.summary-review-note time')).toHaveAttribute('datetime', '2026-12-15')
  await page.clock.setFixedTime(new Date('2026-12-15T00:01:00+07:00'))
  await page.reload()
  await page.getByRole('button', { name: /Đến hạn 2/ }).click()
  const due = lessonOne.pairs.slice(0, 2).sort((a, b) => a.cardId.localeCompare(b.cardId))
  for (const [index, { cardId, b }] of due.entries()) {
    const card = lessonOne.cards.find(item => item.id === cardId)!
    const context = page.locator('.review-word-context')
    await expect(page.getByRole('heading', { name: b.prompt })).toBeFocused()
    await expect(context).toHaveCount(0)
    await expect(page.getByText(card.meaningVi)).toHaveCount(0)
    await expect(page.locator('.option-explanation, .is-correct, .option-mark')).toHaveCount(0)
    const selected = page.getByRole('radio').nth(b.correctIndex)
    await selected.check()
    const guess = page.getByRole('checkbox')
    if (index === 0) {
      await guess.check()
      await page.route('**/api/grade', route => route.fulfill({ status: 503, json: { error: 'Chưa chấm được.' } }), { times: 1 })
      await page.getByRole('button', { name: 'Nộp đáp án' }).click()
      await expect(page.getByRole('main').getByRole('alert')).toContainText('Chưa chấm được.')
      await expect(context).toHaveCount(0)
      await expect(page.locator('.option-explanation')).toHaveCount(0)
      await expect(selected).toBeChecked()
      await expect(guess).toBeChecked()
      await page.getByRole('button', { name: 'Thử lại' }).click()
    } else {
      await expect(guess).not.toBeChecked()
      await page.getByRole('button', { name: 'Nộp đáp án' }).click()
    }
    await expect(context).toBeVisible()
    await expect(context).toContainText(card.word)
    await expect(context).toContainText(card.meaningVi)
    await expect(page.locator('.option-explanation')).toHaveCount(4)
    await expect(selected).toBeChecked()
    await expect(guess).toBeChecked({ checked: index === 0 })
    await page.getByRole('button', { name: index === 0 ? 'Câu tiếp theo' : 'Xem kết quả' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Đã ôn xong 2 từ.' })).toBeVisible()
  await expect(page.locator('.summary-intro')).toContainText('1 câu đúng không đoán')
  await expect(page.locator('.storage-notice')).toHaveCount(0)
  await page.getByRole('button', { name: 'Xem sổ học' }).click()
  const entries = page.getByRole('article')
  await expect(entries.nth(0)).toContainText('Nhịp 1 ngày')
  await expect(entries.nth(0)).toContainText('Ôn ngày 16 tháng 12')
  await expect(entries.nth(1)).toContainText('Nhịp 3 ngày')
  await expect(entries.nth(1)).toContainText('Ôn ngày 18 tháng 12')
})

test('lỗi ghi sổ ở câu đầu không được báo đã lên lịch dù các câu sau lưu được', async ({ page }) => {
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === 'notebook') throw new DOMException('Hết bộ nhớ', 'QuotaExceededError')
      return put.apply(this, args)
    }
  })
  await practiceWithGuesses(page, 1)
  await expect(page.locator('.storage-notice')).toContainText('Chưa xác nhận được lịch ôn cho 1 nghĩa')
  await expect(page.locator('.summary-review-note')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Mở sổ lỗi' })).toHaveCount(0)
})

test('đúng chắc chắn cả 5 câu giữ sổ trống và không tạo lịch giả', async ({ page }) => {
  await practiceWithGuesses(page, 0)
  await expect(page.locator('.score-panel')).toContainText('5')
  await expect(page.locator('.summary-clean-note')).toContainText('không tạo lịch ôn')
  await expect(page.locator('.summary-review-note')).toHaveCount(0)
  await page.getByRole('button', { name: 'Bài tiếp theo · ' + lessonTwo.title, exact: true }).click()
  await expect(page.getByRole('heading', { name: lessonTwo.pairs[0].a.prompt })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Sổ lỗi', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Sổ học đang trống' })).toBeVisible()
  await page.getByRole('button', { name: 'Trang chủ', exact: true }).click()
  await expect(page.locator('.progress-metrics strong').first()).toHaveText('1')
})

test('không có IndexedDB vẫn làm đủ 5 câu, giữ lời giải và báo rõ lịch chưa lưu', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Chặn lưu trữ', 'SecurityError') }
  })
  await practiceWithGuesses(page, 1)
  await expect(page.locator('.summary-answer-row')).toHaveCount(5)
  await expect(page.locator('.storage-notice')).toContainText('Chưa xác nhận được lịch ôn cho 1 nghĩa')
  await expect(page.locator('.summary-review-note')).toHaveCount(0)
  await page.getByRole('button', { name: 'Sổ lỗi', exact: true }).click()
  await expect(page.locator('.storage-notice')).toContainText('chưa lưu được tiến độ')
})

for (const start of [2, 4, 6, 8]) {
  const topics = lessons.slice(start, start + 2)
  test('luyện và ôn chung hai chủ đề ' + topics.map(topic => topic.id).join(' và '), async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.clock.setFixedTime(new Date('2026-12-14T23:30:00+07:00'))
    await page.goto('/')
    const button = (name: string) => page.getByRole('main').getByRole('button', { name })
    async function answer(question: typeof lessonOne.pairs[number]['a'], guessed: boolean) {
      await expect(page.getByRole('heading', { name: question.prompt, exact: true })).toBeVisible()
      await expect(page.locator('.option-explanation, .review-word-context')).toHaveCount(0)
      await page.getByRole('radio').nth(question.correctIndex).check()
      if (guessed) await page.getByRole('checkbox').check()
      await button('Nộp đáp án').click()
      await expect(page.locator('.option-explanation')).toContainText(question.explanationsVi)
      await expect(page.locator('.feedback-correct')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    }
    for (const lesson of topics) {
      const topic = page.getByRole('article').filter({ has: page.getByRole('heading', { name: lesson.title, exact: true }) })
      await topic.getByRole('button', { name: 'Bắt đầu 5 câu' }).click()
      for (const [index, pair] of lesson.pairs.entries()) {
        await answer(pair.a, index === 0)
        await button(index === 4 ? 'Xem kết quả' : 'Câu tiếp theo').click()
      }
      await expect(page.locator('.summary-review-note')).toContainText('1 nghĩa đã vào sổ ôn')
      await button('Về trang chủ').click()
    }
    await page.clock.setFixedTime(new Date('2026-12-15T00:01:00+07:00'))
    await page.reload()
    await page.getByRole('button', { name: /Đến hạn 2/ }).click()
    const due = topics.map(topic => topic.pairs[0]).sort((a, b) => a.cardId.localeCompare(b.cardId))
    for (const [index, pair] of due.entries()) {
      await answer(pair.b, false)
      await expect(page.locator('.review-word-context')).toContainText(pair.b.options[pair.b.correctIndex])
      await button(index === 1 ? 'Xem kết quả' : 'Câu tiếp theo').click()
    }
    await button('Xem sổ học').click()
    await expect(page.getByRole('article')).toHaveCount(2)
    for (const topic of topics) {
      const entry = page.getByRole('article').filter({ hasText: topic.title })
      await expect(entry).toContainText(topic.cards[0].meaningVi)
      await expect(entry).toContainText('Nhịp 3 ngày')
    }
  })
}

test('desktop hiển thị đủ 10 chủ đề và không tràn ngang', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Chọn chủ đề để bắt đầu/ })).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(10)
  await expect(page.getByRole('button', { name: 'Bắt đầu 5 câu' })).toHaveCount(10)
  await expect(page.getByRole('navigation', { name: 'Điều hướng chính' }).first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.screenshot({ path: test.info().outputPath('desktop-home.png'), fullPage: true })
  const skip = page.getByRole('link', { name: 'Bỏ qua điều hướng' })
  await expect(skip).not.toBeInViewport()
  await page.keyboard.press('Tab')
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await expect(skip).not.toBeInViewport()

  await page.getByRole('button', { name: 'Bắt đầu 5 câu' }).nth(1).click()
  await expect(page.getByRole('heading', { name: lessonTwo.pairs[0].a.prompt })).toBeVisible()
})
