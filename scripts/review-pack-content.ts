import { prepareReview } from '../src/server/release-format'
import type { readCandidate } from './release-content'

export function reviewPackContent(lessons: Awaited<ReturnType<typeof readCandidate>>) {
  const decisions = prepareReview(lessons)
  const exam = ['# Phiếu giải độc lập · Chạm Từ',
    'Tài liệu nội bộ. Giải hết 100 câu trước khi mở tài liệu đối chiếu. Với mỗi câu, ghi lựa chọn và dấu hiệu trong đề. Đánh dấu mọi câu có hơn một cách hiểu hợp lý.']
  const key = ['# Đối chiếu sau khi đã giải · Chạm Từ',
    'Tài liệu nội bộ. Rà nghĩa, từ loại, ví dụ, bản dịch, quyền sử dụng và từng phương án. Nếu còn vấn đề, ghi mã câu hoặc mã thẻ và giữ bài ở trạng thái chờ duyệt. Xem docs/content.md và docs/release.md.']
  const labels = 'ABCD'
  for (const [index, lesson] of lessons.entries()) {
    const title = '## Bài ' + lesson.id + ' · ' + lesson.title + ' · v' + lesson.version
    exam.push(title)
    key.push(title, 'SHA-256 ' + decisions[index].sha256)
    for (const c of lesson.cards) {
      key.push('### ' + c.word + ' · ' + c.id, [c.partOfSpeech, c.meaningVi, c.collocation].join(' · '),
        c.exampleEn, c.exampleVi, c.sourceIds.join(', ') + ' · ' + c.license)
    }
    for (const variant of ['a','b'] as const) {
      for (const [pos, pair] of lesson.pairs.entries()) {
        const q = pair[variant]
        const heading = '### ' + variant.toUpperCase() + (pos + 1) + ' · ' + q.id
        exam.push(heading, q.prompt, q.options.map((o, i) => labels[i] + '. ' + o).join('　'), 'Chọn …　Dấu hiệu …')
        key.push(heading, q.prompt, '**' + labels[q.correctIndex] + '. ' + q.options[q.correctIndex] + '** · ' + pair.cardId,
          q.options.map((o, i) => '- ' + labels[i] + '. ' + o + ' — ' + q.explanationsVi[i]).join('\n'))
      }
    }
  }
  return { exam: exam.join('\n\n') + '\n', key: key.join('\n\n') + '\n', decisions }
}
