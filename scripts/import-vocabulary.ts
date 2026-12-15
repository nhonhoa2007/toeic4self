import 'dotenv/config'
import { Client } from 'pg'
import { readImport, writeImport } from './vocabulary'

async function run() {
  const args = process.argv.slice(2)
  if (args.length && args.join(' ') !== '--write') throw new Error('Chỉ dùng --write để ghi dữ liệu.')
  const batch = await readImport()
  const { entries, selection, metadata, sha256 } = batch
  const drafts = selection.filter(row => row.status === 'needs_review').length
  console.log(`Nguồn ${metadata.version} · ${metadata.license} · SHA-256 ${sha256}`)
  console.log(`${entries.length} mục, chọn ${selection.length} từ, ${drafts} cần duyệt, ${selection.length - drafts} cần viết.`)
  if (!args.length) {
    for (const row of selection) console.log(`${row.lessonId}  ${row.focus ? '★' : '·'}  ${row.entryId}  ${row.word}`)
    console.log('Chỉ xem trước. Chưa kết nối cơ sở dữ liệu.')
    return
  }
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('Thiếu DATABASE_URL.')
  const client = new Client({ connectionString, connectionTimeoutMillis: 5000 })
  try {
    await client.connect()
    console.log(await writeImport(client, batch) ? 'Đã nhập dữ liệu.' : 'Phiên bản này đã được nhập. Giữ nguyên dữ liệu.')
  } finally {
    await client.end()
  }
}

run().catch(error => {
  // Lỗi trình điều khiển hoặc JSON có thể chứa địa chỉ hoặc dữ liệu nguồn.
  const reason = error instanceof Error && /^(Chỉ dùng |Thiếu DATABASE_URL|Nguồn không hợp lệ|Trùng |Cần đủ |Sai thứ tự |Bài \d{2} |Dữ liệu thay đổi)/.test(error.message)
    ? error.message : 'Kiểm tra tệp nguồn và kết nối kho từ.'
  console.error('Không thể nhập từ vựng.', reason)
  process.exitCode = 1
})
