import { expect, test } from '@playwright/test'
import lessons from '../content/lessons.json'

test.use({ viewport: { width: 360, height: 800 } })

for (const lesson of lessons) {
  test('lật 10 thẻ trên màn hình 360px · ' + lesson.title, async ({ page }) => {
    await page.goto('/')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const topic = page.getByRole('article').filter({ has: page.getByRole('heading', { name: lesson.title, exact: true }) })
    await topic.getByRole('button', { name: 'Xem thẻ' }).click()
    await expect(button('Trước')).toBeDisabled()
    const card = page.locator('.flashcard')
    for (const [index, entry] of lesson.cards.entries()) {
      if (index > 0) await button('Tiếp theo').click()
      await expect(card).toContainText(entry.word)
      await expect(card).not.toContainText(entry.meaningVi)
      await card.click()
      await expect(card).toContainText(entry.meaningVi)
      await expect(card).toContainText(entry.exampleEn)
      await expect(card).toContainText(entry.exampleVi)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    }
    await expect(button('Tiếp theo')).toBeDisabled()
  })
}

test('kiểm tra tiến độ sau khi hủy hoặc xác nhận xóa', async ({ page }) => {
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const lesson = lessons.find(item => item.id === '02')!
  await page.getByRole('article').filter({ hasText: lesson.title }).getByRole('button', { name: 'Xem thẻ' }).click()
  await button('Làm 5 câu luyện').click()
  const first = lesson.pairs[0]
  await expect(page.getByRole('heading', { name: first.a.prompt })).toBeVisible()
  await page.getByRole('radio').nth(first.a.correctIndex).check()
  await page.getByRole('checkbox').check()
  await button('Nộp đáp án').click()
  await expect(button('Câu tiếp theo')).toBeEnabled()
  await button('Sổ lỗi').click()
  const entry = page.getByRole('article').filter({ hasText: first.a.options[first.a.correctIndex] })
  await expect(entry).toContainText('Có câu đánh dấu đoán')
  await page.reload()
  await button('Sổ lỗi').click()
  await expect(entry).toBeVisible()
  page.once('dialog', dialog => dialog.dismiss())
  await button('Xóa tiến độ').click()
  await expect(entry).toBeVisible()
  page.once('dialog', dialog => dialog.accept())
  await button('Xóa tiến độ').click()
  await expect(page.getByRole('heading', { name: 'Sổ học đang trống' })).toBeVisible()
  await page.reload()
  await button('Sổ lỗi').click()
  await expect(page.getByRole('heading', { name: 'Sổ học đang trống' })).toBeVisible()
  await expect(button('Xóa tiến độ')).toBeDisabled()
})
