import { readFile, writeFile } from 'node:fs/promises'
import { z } from 'zod'
import { deckTsv } from '../src/server/deck'
import { buildRelease, prepareReview, verifyRelease } from '../src/server/release-format'
import { readCandidate } from './release-content'

async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, 'utf8'))
}

async function save(path: string, data: unknown) {
  await writeFile(path, typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n', {
    mode: 0o600, flag: 'wx',
  })
  console.log('Đã tạo ' + path)
}

async function main() {
  const [command, input, output, extra] = process.argv.slice(2)
  if (command === 'prepare' && input && !output) return save(input, prepareReview(await readCandidate()))
  if (command === 'build' && input && output && !extra) {
    const release = buildRelease(await readCandidate(), await readJson(input))
    await save(output, release)
    console.log('SHA-256 ' + release.sha256)
    return
  }
  if (command === 'verify' && input && !output) {
    const release = verifyRelease(await readJson(input))
    console.log('Đủ 10 bài, 100 thẻ, 50 cặp. SHA-256 ' + release.sha256)
    return
  }
  if (command === 'deck' && input && output && !extra) {
    const release = verifyRelease(await readJson(input))
    if (process.env.DISABLED_CARD_IDS?.trim()) throw new Error('Đang tạm dừng bản tải.')
    return save(output, deckTsv(release.lessons))
  }
  throw new Error('Dùng pnpm content:release prepare <duyet.json> | build <duyet.json> <ban.json> | verify <ban.json> | deck <ban.json> <the.tsv>')
}

main().catch(error => {
  if (error instanceof z.ZodError) {
    console.error('Kiểm tra trường ' + error.issues[0].path.join('.') + ' — ' + error.issues[0].message)
  } else console.error(error.message)
  process.exitCode = 1
})
