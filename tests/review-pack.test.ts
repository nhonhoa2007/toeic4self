import { expect, it } from 'vitest'
import { reviewPackContent } from '../scripts/review-pack-content'
import { testRelease } from './release-fixture'

it('phiếu giải chỉ chứa 100 đề và lựa chọn, không đổi khi sửa lời giải hoặc nghĩa thẻ', async () => {
  const { lessons } = await testRelease()
  const before = reviewPackContent(lessons)
  expect(before.exam.match(/^### [AB][1-5] · /gm)).toHaveLength(100)
  expect(before.exam.match(/^A\. .+　B\. .+　C\. .+　D\. .+$/gm)).toHaveLength(100)
  expect(before.exam).not.toMatch(/correctIndex|explanationsVi|SHA-256|\*\*/)
  for (const { cards, pairs } of lessons) {
    cards.forEach(card => { card.meaningVi = 'PRIVATE MEANING'; card.exampleVi = 'PRIVATE EXAMPLE' })
    pairs.forEach(({ a, b }) => {
      for (const question of [a, b]) question.explanationsVi = Array(4).fill('PRIVATE EXPLANATION')
    })
  }
  const after = reviewPackContent(lessons)
  expect(after.exam).toBe(before.exam)
  expect(after.exam).not.toMatch(/PRIVATE/)
  expect(after.key).not.toBe(before.key)
})

it('đối chiếu có 100 thẻ, 100 đáp án, 400 lời giải và dấu vân tay từng bài', async () => {
  const { lessons } = await testRelease()
  const { key, decisions } = reviewPackContent(lessons)
  expect(key.match(/^### [^\n]+ · tsl12-\d{4}$/gm)).toHaveLength(100)
  expect(key.match(/^\*\*[ABCD]\. /gm)).toHaveLength(100)
  expect(key.match(/^- [ABCD]\. /gm)).toHaveLength(400)
  expect(key.match(/^SHA-256 [a-f0-9]{64}$/gm)).toHaveLength(10)
  for (const row of decisions) {
    expect(row).toMatchObject({ decision: 'pending', author: '', reviewer: '', reviewedAt: '' })
    expect(key).toContain('SHA-256 ' + row.sha256)
  }
})
