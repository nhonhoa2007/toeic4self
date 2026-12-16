import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { readCandidate } from './release-content'
import { reviewPackContent } from './review-pack-content'

async function main() {
  const [folder, extra] = process.argv.slice(2)
  if (!folder || extra || !/^[a-zA-Z0-9_-]+$/.test(folder)) throw new Error('Dùng pnpm content:review <tên-đợt>')
  const { exam, key, decisions } = reviewPackContent(await readCandidate())
  await mkdir('releases', { recursive: true, mode: 0o700 })
  const destination = join('releases', folder)
  await mkdir(destination, { mode: 0o700 })
  for (const [file, data] of [['01-de.md', exam], ['02-doi-chieu.md', key], ['duyet.json', JSON.stringify(decisions, null, 2) + '\n']]) {
    await writeFile(join(destination, file), data, { flag: 'wx', mode: 0o600 })
  }
  console.log('Đã chuẩn bị ' + destination + ' · 10 bài chờ duyệt.')
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
