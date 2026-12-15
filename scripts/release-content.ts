import { loadDrafts } from '../src/server/lessons'
import { source } from '../src/server/release-format'
import { readImport } from './vocabulary'

export async function readCandidate() {
  const [drafts, batch] = await Promise.all([loadDrafts(), readImport()])
  const entries = new Map(batch.entries.map(entry => [entry.id, entry]))
  for (const { lessonId, position, entryId } of batch.selection) {
    const entry = entries.get(entryId)
    const card = drafts.find(item => item.id === lessonId)?.cards[position - 1]
    if (!entry || !card || card.id !== entryId || card.word !== entry.word || card.license !== entry.license ||
        card.sourceIds.join() !== entry.source_ids.join()) {
      throw new Error('Thẻ không khớp nguồn hoặc kế hoạch ở bài ' + lessonId + ', vị trí ' + position)
    }
  }
  if (batch.sha256 !== source.sha256 || batch.metadata.version !== source.version) {
    throw new Error('Nguồn hoặc kế hoạch đã thay đổi. Cần kiểm tra quyền và cập nhật dấu vân tay.')
  }
  return drafts.map(({ id, title, version, cards, pairs }) => ({ id, title, version, cards, pairs }))
}
