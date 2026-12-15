import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import type { Client } from 'pg'

const nonBlank = z.string().trim().min(1)
const license = z.literal('CC-BY-SA-4.0')
const licenseUrl = z.literal('https://creativecommons.org/licenses/by-sa/4.0/')
const source = z.looseObject({ title: nonBlank, url: z.url(), license_url: z.url(), data_url: z.url() })
const entry = z.looseObject({
  id: z.string().regex(/^tsl12-\d{4}$/),
  tsl_rank: z.int().min(1).max(1250),
  headword: nonBlank,
  word: nonBlank,
  license,
  source_ids: z.union([z.tuple([z.literal('tsl12')]), z.tuple([z.literal('tsl12'), z.literal('scenewords')])]),
  status: z.enum(['needs_review', 'needs_content']),
  scenewords_id: nonBlank.nullable(),
  meaning_vi: nonBlank.nullable(),
  part_of_speech: nonBlank.nullable(),
  example_en: nonBlank.nullable(),
}).refine(row => row.id === `tsl12-${String(row.tsl_rank).padStart(4, '0')}`, 'ID không khớp thứ hạng.')
  .refine(row => row.status === 'needs_review'
    ? row.source_ids.length === 2 && !!(row.scenewords_id && row.meaning_vi && row.part_of_speech && row.example_en)
    : row.source_ids.length === 1 && !row.scenewords_id && !row.meaning_vi && !row.part_of_speech && !row.example_en &&
      row.definition_en == null && row.topic == null && row.topic_vi == null && row.word === row.headword,
  'Trạng thái và nguồn không khớp.')

const vocabulary = z.looseObject({
  version: nonBlank,
  language_pair: z.literal('en-vi'),
  license,
  license_url: licenseUrl,
  attribution: nonBlank,
  changes_vi: nonBlank,
  sources: z.object({
    tsl12: source.extend({ authors: z.array(nonBlank).nonempty(), license_url: licenseUrl, sha256_csv: z.string().regex(/^[a-f0-9]{64}$/i) }),
    scenewords: source.extend({ author: nonBlank, commit: z.string().regex(/^[a-f0-9]{40}$/i) }),
  }),
  entries: z.array(entry).length(1250),
})

export function prepareImport(data: unknown, plan: string) {
  const parsed = vocabulary.safeParse(data)
  if (!parsed.success) {
    const path = parsed.error.issues[0].path.join('.')
    throw new Error(`Nguồn không hợp lệ tại ${path}. Kiểm tra mã, giấy phép và nội dung.`)
  }
  const { entries, ...metadata } = parsed.data
  if (new Set(entries.map(item => item.id)).size !== entries.length) throw new Error('Trùng ID từ vựng.')

  const rows = [...plan.matchAll(/^\| (\d{2}) · [^|\n]+\|([^|\n]+)\|([^|\n]+)\|/gm)]
  if (rows.length !== 10) throw new Error('Cần đủ 10 bài trong bảng từ của kế hoạch.')
  const selection = rows.flatMap(([, lessonId, focus, extra], index) => {
    if (lessonId !== String(index + 1).padStart(2, '0')) throw new Error('Sai thứ tự bài học.')
    return [focus, extra].flatMap((group, groupIndex) => {
      const words = group.trim().split(/,\s*/)
      if (words.length !== 5) throw new Error(`Bài ${lessonId} thiếu hoặc thừa từ.`)
      return words.map((word, i) => {
        const matches = entries.filter(item => item.headword === word)
        if (matches.length !== 1) throw new Error(`Không xác định được ID duy nhất cho ${word}.`)
        const { id, status } = matches[0]
        return { lessonId, entryId: id, position: 5 * groupIndex + i + 1, focus: groupIndex === 0, word, status }
      })
    })
  })
  if (new Set(selection.map(item => item.entryId)).size !== 100) throw new Error('Trùng từ trong kế hoạch.')
  const sha256 = createHash('sha256').update(JSON.stringify([metadata, entries, selection])).digest('hex')
  return { metadata, entries, selection, sha256 }
}

export async function readImport() {
  const [file, plan] = await Promise.all([
    readFile('vocabulary-en-vi-tsl12.json', 'utf8'),
    readFile('Ke-hoach-12-tuan.md', 'utf8'),
  ])
  return prepareImport(JSON.parse(file), plan)
}

// Ghi cả lô trong một giao dịch. Mỗi phiên bản nguồn bất biến sau lần nhập đầu.
export async function writeImport(client: Client, batch: ReturnType<typeof prepareImport>) {
  const { metadata, sha256, entries, selection } = batch
  const { version } = metadata
  await client.query('BEGIN')
  try {
    const inserted = await client.query(`
      INSERT INTO "SourceSnapshot" (version, sha256, metadata) VALUES ($1, $2, $3)
      ON CONFLICT (version) DO NOTHING`, [version, sha256, metadata])
    if (inserted.rowCount === 0) {
      const existing = await client.query('SELECT sha256 FROM "SourceSnapshot" WHERE version = $1', [version])
      if (existing.rows[0].sha256 !== sha256) throw new Error('Dữ liệu thay đổi. Hãy dùng phiên bản nguồn mới.')
    } else {
      await client.query(`
        INSERT INTO "VocabularyEntry" (version, id, headword, word, license, "sourceIds", status, original)
        SELECT $1, row->>'id', row->>'headword', row->>'word', row->>'license',
          ARRAY(SELECT jsonb_array_elements_text(row->'source_ids')), (row->>'status')::"EditorialStatus", row
        FROM jsonb_array_elements($2::jsonb) AS item(row)`, [version, JSON.stringify(entries)])
      await client.query(`
        INSERT INTO "PlannedCard" (version, "entryId", "lessonId", position, focus)
        SELECT $1, "entryId", "lessonId", position, focus FROM jsonb_to_recordset($2::jsonb)
        AS item("entryId" text, "lessonId" text, position int, focus boolean)`, [version, JSON.stringify(selection)])
    }
    await client.query('COMMIT')
    return inserted.rowCount === 1
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  }
}
