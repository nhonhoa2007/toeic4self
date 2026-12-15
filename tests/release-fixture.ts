import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { readImport } from '../scripts/vocabulary'
import { buildRelease, prepareReview } from '../src/server/release-format'

// Chỉ dùng danh sách từ và nguồn. Không nhận đường dẫn, bài nháp hay phiếu duyệt từ ngoài.
export async function testRelease(version = 1) {
  if (process.env.NODE_ENV !== 'test') throw new Error('Chỉ chạy trong môi trường kiểm thử.')
  const { entries, selection } = await readImport()
  const lessons = Array.from({ length: 10 }, (_, index) => {
    const id = String(index + 1).padStart(2, '0')
    const cards = selection.filter(row => row.lessonId === id).map(({ entryId }) => {
      const entry = entries.find(item => item.id === entryId)!
      return {
        id: entryId, word: entry.word, partOfSpeech: 'TEST', meaningVi: 'Thử nghiệm ' + entryId,
        collocation: 'Test phrase', exampleEn: 'Test example.', exampleVi: 'Ví dụ kiểm thử.',
        sourceIds: entry.source_ids, license: entry.license,
      }
    })
    const pairs = cards.slice(0, 5).map(({ id: cardId, word }) => {
      const question = (variant: string) => ({
        id: variant + cardId, prompt: 'TEST ' + variant + ' ' + cardId + ' ___',
        options: [word, 'test1', 'test2', 'test3'], correctIndex: 0,
        explanationsVi: [word, 'test1', 'test2', 'test3'].map(value => 'TEST ' + value),
      })
      return { cardId, a: question('A'), b: question('B') }
    })
    return { id, title: 'TEST ' + id, version: index === 0 ? version : 1, cards, pairs }
  })
  const reviews = prepareReview(lessons).map(row => ({
    ...row, author: 'TEST author', reviewer: 'TEST reviewer', decision: 'approved', reviewedAt: new Date().toISOString(),
  }))
  return buildRelease(lessons, reviews)
}

export async function temporaryRelease() {
  const release = await testRelease()
  const dir = await mkdtemp(join(tmpdir(), 'part5-test-'))
  const path = join(dir, 'test.json')
  await writeFile(path, JSON.stringify(release), { flag: 'wx', mode: 0o600 })
  return { dir, path, release }
}

if (basename(process.argv[1] ?? '') === 'release-fixture.ts') {
  temporaryRelease().then(({ path }) => console.log(path)).catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
