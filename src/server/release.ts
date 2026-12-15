import { readFile } from 'node:fs/promises'
import { isAbsolute } from 'node:path'
import type { DraftLesson } from '@/lib/contracts'
import { loadDrafts } from './lessons'
import { digest, verifyRelease } from './release-format'

interface Content {
  mode: 'draft' | 'release' | 'unavailable'
  lessons: DraftLesson[]
  ankiEnabled: boolean
}

export function allowDrafts(host: string) {
  return process.env.CONTENT_RELEASE_PATH === undefined &&
    (process.env.NODE_ENV !== 'production' || process.env.LOCAL_DRAFTS === '1') &&
    /^(localhost|127[.]0[.]0[.]1|\[::1\])(:[0-9]+)?$/i.test(host)
}

// Đọc lại tệp ở mỗi yêu cầu, kể cả khi đổi liên kết sang bản cũ.
// Chỉ dùng lại kết quả kiểm tra khi toàn bộ nội dung vẫn giống hệt.
let previous: { raw: string, lessons: DraftLesson[] } | undefined
async function releasedLessons(path: string) {
  const raw = await readFile(path, 'utf8')
  if (raw === previous?.raw) return structuredClone(previous.lessons)
  const release = verifyRelease(JSON.parse(raw))
  const lessons = release.lessons.map((lesson, index): DraftLesson => {
    // Mã API phụ thuộc cả phiên bản và nội dung, kể cả với khách cũ không gửi version.
    for (const { a, b } of lesson.pairs) {
      for (const q of [a, b]) q.id = 'q-' + digest([release.approvals[index].sha256, q.id]).slice(0, 16)
    }
    // Trường status chỉ thuộc kiểu dữ liệu biên tập nội bộ. Quyền truy cập do mode quyết định.
    return { ...lesson, status: 'needs_review' }
  })
  previous = { raw, lessons: structuredClone(lessons) }
  return lessons
}

export async function getContent(host: string): Promise<Content> {
  const unavailable: Content = { mode: 'unavailable', lessons: [], ankiEnabled: false }
  try {
    const path = process.env.CONTENT_RELEASE_PATH
    const disabledList = process.env.DISABLED_CARD_IDS?.trim()
    const disabled = new Set(disabledList?.split(',').map(id => id.trim()).filter(Boolean))
    let mode: 'release' | 'draft'
    let all: DraftLesson[]
    if (path !== undefined) {
      if (!isAbsolute(path) || (process.env.REVIEW_SECRET?.trim().length ?? 0) < 32) return unavailable
      mode = 'release'
      all = await releasedLessons(path)
    } else {
      if (!allowDrafts(host)) return unavailable
      mode = 'draft'
      all = await loadDrafts()
    }
    const lessons = all.filter(lesson => !lesson.cards.some(card => disabled.has(card.id)))
    if (!lessons.length) return unavailable
    // Như lệnh xuất TSV, chỉ mở tải khi danh sách chặn để trống.
    const ankiEnabled = mode === 'release' && !disabledList && process.env.ANKI_ENABLED === '1'
    return { mode, lessons, ankiEnabled }
  } catch {
    return unavailable
  }
}
