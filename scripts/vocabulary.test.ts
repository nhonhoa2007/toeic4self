import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { prepareImport, readImport } from './vocabulary'

const data = JSON.parse(readFileSync('vocabulary-en-vi-tsl12.json', 'utf8'))
const plan = readFileSync('Ke-hoach-12-tuan.md', 'utf8')

it('giữ nguồn và chọn đúng 100 ID, 5 từ trọng tâm mỗi bài và dấu trong résumé', async () => {
  const batch = await readImport()
  expect(batch.sha256).toBe(prepareImport(data, plan).sha256)
  expect(batch.metadata.sources).toEqual(data.sources)
  expect(batch.entries).toHaveLength(1250)
  expect(new Set(batch.selection.map(item => item.entryId)).size).toBe(100)
  expect(batch.selection.find(item => item.word === 'résumé')?.entryId).toBe('tsl12-0026')
  for (const id of new Set(batch.selection.map(row => row.lessonId))) {
    const rows = batch.selection.filter(row => row.lessonId === id)
    expect(rows.filter(row => row.focus)).toHaveLength(5)
    expect(rows.filter(row => row.status === 'needs_review')).toHaveLength(8)
    expect(rows.filter(row => row.status === 'needs_content')).toHaveLength(2)
  }
})

it('từ chối ID thiếu, trùng, sai thứ hạng và nguồn thiếu quyền', () => {
  for (const patch of [{ id: '' }, { id: 'tsl12-0002' }, { license: '' }, { license: 'unknown' }, { source_ids: [] }]) {
    const copy = structuredClone(data)
    Object.assign(copy.entries[0], patch)
    expect(() => prepareImport(copy, plan)).toThrow()
  }
  const duplicate = structuredClone(data)
  duplicate.entries[0] = duplicate.entries[1]
  expect(() => prepareImport(duplicate, plan)).toThrow('Trùng ID')
  const missingLicense = structuredClone(data)
  delete missingLicense.sources.scenewords.license_url
  expect(() => prepareImport(missingLicense, plan)).toThrow()
  expect(() => prepareImport(data, plan.replace('invoice, receipt, refund', 'invoice, invoice, refund'))).toThrow('Trùng từ')
})

it('từ chối nội dung thiếu nguồn, giấy phép TSL sai và mã đối chiếu sai định dạng', () => {
  const copy = structuredClone(data)
  copy.entries[0].meaning_vi = 'chưa có nguồn'
  expect(() => prepareImport(copy, plan)).toThrow()
  for (const patch of [{ license_url: 'https://example.invalid/' }, { sha256_csv: 'invalid' }]) {
    const changed = structuredClone(data)
    Object.assign(changed.sources.tsl12, patch)
    expect(() => prepareImport(changed, plan)).toThrow()
  }
})
