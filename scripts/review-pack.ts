import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { prepareReview } from '../src/server/release-format'
import { readCandidate } from './release-content'

async function main() {
  const [folder, extra] = process.argv.slice(2)
  if (!folder || extra || !/^[a-zA-Z0-9_-]+$/.test(folder)) throw new Error('Dùng pnpm content:review <tên-đợt>')
  const lessons = await readCandidate()
  const decisions = prepareReview(lessons)
  const task = ['# Phiếu giải độc lập · Chạm Từ',
    'Tài liệu nội bộ. Giải hết 100 câu trước khi mở tài liệu đối chiếu. Với mỗi câu, ghi lựa chọn và dấu hiệu trong đề. Đánh dấu mọi câu có hơn một cách hiểu hợp lý.']
  const key = ['# Đối chiếu sau khi đã giải · Chạm Từ',
    'Tài liệu nội bộ. Rà nghĩa, từ loại, ví dụ, bản dịch, quyền sử dụng và từng phương án. Nếu còn vấn đề, ghi mã câu hoặc mã thẻ và giữ bài ở trạng thái chờ duyệt. Xem docs/content.md và docs/release.md.']
  const labels = 'ABCD'
  for (const [index, lesson] of lessons.entries()) {
    const title = '## Bài ' + lesson.id + ' · ' + lesson.title + ' · v' + lesson.version
    task.push(title)
    key.push(title, 'SHA-256 ' + decisions[index].sha256)
    for (const c of lesson.cards) {
      key.push('### ' + c.word + ' · ' + c.id, [c.partOfSpeech, c.meaningVi, c.collocation].join(' · '),
        c.exampleEn, c.exampleVi, c.sourceIds.join(', ') + ' · ' + c.license)
    }
    for (const variant of ['a','b'] as const) {
      for (const [pos, pair] of lesson.pairs.entries()) {
        const q = pair[variant]
        const heading = '### ' + variant.toUpperCase() + (pos + 1) + ' · ' + q.id
        const prompt = q.prompt
        task.push(heading, prompt, q.options.map((o, i) => labels[i] + '. ' + o).join('　'), 'Chọn …　Dấu hiệu …')
        key.push(heading, prompt, '**' + labels[q.correctIndex] + '. ' + q.options[q.correctIndex] + '** · ' + pair.cardId,
          q.options.map((o, i) => '- ' + labels[i] + '. ' + o + ' — ' + q.explanationsVi[i]).join('\n'))
      }
    }
  }
  await mkdir('releases', { recursive: true, mode: 0o700 })
  const destination = join('releases', folder)
  await mkdir(destination, { mode: 0o700 })
  for (const [file, data] of [['01-de.md', task.join('\n\n')], ['02-doi-chieu.md', key.join('\n\n')], ['duyet.json', JSON.stringify(decisions, null, 2)]]) {
    await writeFile(join(destination, file), data + '\n', { flag: 'wx', mode: 0o600 })
  }
  console.log('Đã chuẩn bị ' + destination + ' · 10 bài chờ duyệt.')
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
