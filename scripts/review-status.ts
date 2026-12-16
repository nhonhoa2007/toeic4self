import { z } from 'zod'
import { buildRelease, prepareReview } from '../src/server/release-format'
import type { readCandidate } from './release-content'

type Candidate = Awaited<ReturnType<typeof readCandidate>>
type Readiness = 'pending' | 'approved' | 'stale' | 'invalid'

export interface ReviewStatus {
  ready: boolean
  exitCode: 0 | 1 | 2
  lessons: { id: string; version: number; status: Readiness; action: string }[]
  errors: string[]
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function reviewStatus(lessons: Candidate, decisions?: unknown): ReviewStatus {
  const expected = prepareReview(lessons)
  const rows: ReviewStatus['lessons'] = expected.map(({ id, version }) => ({
    id, version, status: 'pending', action: 'Chưa có quyết định; cần người khác giải độc lập và duyệt bài.',
  }))
  if (decisions === undefined) return { ready: false, exitCode: 2, lessons: rows, errors: [] }
  if (!Array.isArray(decisions)) {
    return { ready: false, exitCode: 1, errors: ['Cần đọc được tệp JSON chứa mảng quyết định.'],
      lessons: rows.map(row => ({ ...row, status: 'invalid', action: 'Kiểm tra đường dẫn, JSON và cấu trúc phiếu.' })),
    }
  }

  // Dùng chính schema của build cho kiểu trường, thời điểm và dữ liệu thừa.
  // Chỉ bỏ qua các ô trống được tạo bởi prepare khi decision vẫn là pending.
  const invalid = new Map<number, Set<string>>()
  let accepted = false
  try {
    buildRelease(lessons, decisions)
    accepted = true
  } catch (error) {
    if (error instanceof z.ZodError) {
      for (const issue of error.issues) {
        const [index, field] = issue.path
        if (typeof index !== 'number') continue
        const row: unknown = decisions[index]
        if (record(row) && row.decision === 'pending' &&
            (field === 'decision' || (['author', 'reviewer', 'reviewedAt'].includes(String(field)) && row[String(field)] === ''))) continue
        const fields = invalid.get(index) ?? new Set<string>()
        // Không in khóa lạ hoặc giá trị do người nhập cung cấp.
        fields.add(['id', 'version', 'sha256', 'author', 'reviewer', 'reviewedAt', 'decision'].includes(String(field))
          ? String(field) : 'cấu trúc')
        invalid.set(index, fields)
      }
    }
  }

  const errors: string[] = []
  const byId = new Map<string, { index: number; value: Record<string, unknown> }[]>()
  for (const [index, value] of decisions.entries()) {
    if (!record(value) || !expected.some(row => row.id === value.id)) {
      errors.push('Dòng ' + (index + 1) + ': cần mã bài 01–10 và cấu trúc quyết định hợp lệ.')
      continue
    }
    const id = String(value.id)
    byId.set(id, [...(byId.get(id) ?? []), { index, value }])
  }
  if (decisions.length > expected.length) errors.push('Phiếu có quá 10 quyết định; loại dòng thừa hoặc trùng sau khi đối chiếu.')

  for (const [position, row] of rows.entries()) {
    const matches = byId.get(row.id) ?? []
    if (!matches.length) continue
    const [{ index, value }] = matches
    if (matches.length > 1) {
      row.status = 'invalid'
      row.action = 'Trùng quyết định cho bài; đối chiếu bản gốc và giữ đúng một dòng.'
    } else if (invalid.has(index)) {
      row.status = 'invalid'
      row.action = 'Sửa trường: ' + [...invalid.get(index)!].join(', ') + '; giữ bằng chứng thực tế.'
    } else if (decisions.length === expected.length && index !== position) {
      row.status = 'invalid'
      row.action = 'Giữ thứ tự bài 01–10 như phiếu gốc; không đổi ID hoặc băm.'
    } else if (value.version !== expected[position].version || value.sha256 !== expected[position].sha256) {
      row.status = 'stale'
      row.action = 'Phiên bản hoặc băm không khớp; tạo bộ mới ở tên riêng và duyệt lại phần thay đổi.'
    } else {
      // Cùng phép chuẩn hóa định danh như verifyRelease; build kiểm lại toàn bộ ở trên.
      const identity = (name: unknown) => typeof name === 'string'
        ? name.normalize('NFKC').replace(/[\s\p{Cf}]/gu, '').toLowerCase() : ''
      if (identity(value.author) && identity(value.author) === identity(value.reviewer)) {
        row.status = 'invalid'
        row.action = 'Cần người duyệt độc lập với người biên soạn và thời điểm duyệt thực.'
      } else if (value.decision === 'approved') {
        row.status = 'approved'
        row.action = 'Quyết định hợp lệ, phiên bản và băm khớp; còn bước kiểm cuối và quyết định phát hành.'
      } else {
        row.action = 'Đang chờ người duyệt giải độc lập, đối chiếu và ghi quyết định thực tế.'
      }
    }
  }
  const allApproved = rows.every(row => row.status === 'approved')
  if (allApproved && !accepted && !errors.length) errors.push('Bộ quyết định chưa vượt kiểm tra build; đối chiếu phiếu và thời điểm duyệt.')
  const ready = accepted && allApproved && !errors.length
  const blocked = errors.length > 0 || rows.some(row => row.status === 'invalid' || row.status === 'stale')
  return { ready, exitCode: ready ? 0 : blocked ? 1 : 2, lessons: rows, errors }
}
