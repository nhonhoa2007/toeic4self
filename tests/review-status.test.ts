import { spawnSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { buildRelease, prepareReview } from '@/server/release-format'
import { reviewStatus } from '../scripts/review-status'
import { readCandidate } from '../scripts/release-content'
import { testRelease } from './release-fixture'

let folder: string | undefined
afterEach(async () => {
  if (folder) await rm(folder, { recursive: true, force: true })
  folder = undefined
})

function status(...args: string[]) {
  return spawnSync(process.execPath, ['--import', 'tsx', 'scripts/release.ts', 'status', ...args], {
    cwd: process.cwd(), encoding: 'utf8', timeout: 10000,
  })
}

it('status không có phiếu báo đủ mười bài đang chờ duyệt và thoát 2', () => {
  const result = status()
  expect(result.status).toBe(2)
  const report = JSON.parse(result.stdout)
  expect(report.ready).toBe(false)
  expect(report.lessons).toHaveLength(10)
  expect(report.lessons.map((row: { id: string }) => row.id)).toEqual(['01','02','03','04','05','06','07','08','09','10'])
  expect(report.lessons.every((row: { version: number; status: string }) => row.version > 0 && row.status === 'pending')).toBe(true)
  expect(result.stderr).toBe('')
})

it('chỉ sẵn sàng khi đúng mười quyết định độc lập khớp, không lộ danh tính hoặc thay đổi đầu vào', async () => {
  const { lessons, approvals } = await testRelease()
  const before = JSON.stringify([lessons, approvals])
  const report = reviewStatus(lessons, approvals)
  expect(report.ready).toBe(true)
  expect(report.exitCode).toBe(0)
  expect(report.lessons.map(row => row.status)).toEqual(Array(10).fill('approved'))
  expect(report.errors).toEqual([])
  expect(JSON.stringify(report)).not.toMatch(/TEST author|TEST reviewer|reviewedAt|sha256/)
  expect(JSON.stringify([lessons, approvals])).toBe(before)
  expect(() => buildRelease(lessons, approvals)).not.toThrow()
})

it('phiếu trắng hoặc thiếu bài vẫn chờ duyệt, chỉ các quyết định thật khớp mới được tính', async () => {
  const { lessons, approvals } = await testRelease()
  const blank = prepareReview(lessons)
  expect(reviewStatus(lessons, blank).lessons.every(row => row.status === 'pending')).toBe(true)
  const partial = reviewStatus(lessons, [approvals[0], ...blank.slice(1,9)])
  expect(partial.exitCode).toBe(2)
  expect(partial.lessons.map(row => row.status)).toEqual(['approved', ...Array(9).fill('pending')])
  expect(() => buildRelease(lessons, blank)).toThrow()
})

it('băm hoặc phiên bản cũ được báo stale dù quyết định còn pending', async () => {
  const { lessons, approvals } = await testRelease()
  const rows = prepareReview(lessons)
  rows[0].sha256 = '0'.repeat(64)
  rows[1].version += 1
  const report = reviewStatus(lessons, [rows[0], rows[1], ...approvals.slice(2)])
  expect(report.exitCode).toBe(1)
  expect(report.lessons.map(row => row.status)).toEqual(['stale', 'stale', ...Array(8).fill('approved')])
})

it.each([
  { author: '' }, { reviewer: '' }, { reviewer: ' TEST AUTHOR ' }, { reviewer: 'ＴＥＳＴ author' },
  { reviewer: 'Reviewer\u200b' }, { reviewer: 'Reviewer\nName' },
  { reviewedAt: '2025-01-01' }, { reviewedAt: '2025-01-01T12:00:00' },
  { reviewedAt: '2025-02-30T12:00:00Z' }, { reviewedAt: '2999-01-01T00:00:00Z' },
  { version: '1' }, { sha256: 'invalid' }, { decision: 'rejected' }, { token: 'private-review-token' },
])('cùng quy tắc build chặn quyết định không hợp lệ mà không in dữ liệu riêng: %j', async change => {
  const { lessons, approvals } = await testRelease()
  const decisions = [{ ...approvals[0], ...change }, ...approvals.slice(1)]
  const report = reviewStatus(lessons, decisions)
  expect(report.exitCode).toBe(1)
  expect(report.lessons[0].status).toBe('invalid')
  expect(report.lessons.slice(1).every(row => row.status === 'approved')).toBe(true)
  expect(() => buildRelease(lessons, decisions)).toThrow()
  expect(JSON.stringify(report)).not.toMatch(/TEST author|TEST reviewer|private-review-token|Reviewer/)
})

it('pending có metadata sai vẫn invalid, quyết định trùng hoặc sai thứ tự không thể sẵn sàng', async () => {
  const { lessons, approvals } = await testRelease()
  const blank = prepareReview(lessons)
  blank[0].reviewedAt = '2999-01-01T00:00:00Z'
  expect(reviewStatus(lessons, blank).lessons[0].status).toBe('invalid')
  const duplicate = reviewStatus(lessons, [approvals[0], approvals[0], ...approvals.slice(2)])
  expect(duplicate.exitCode).toBe(1)
  expect(duplicate.lessons[0].status).toBe('invalid')
  expect(duplicate.lessons[1].status).toBe('pending')
  const reordered = reviewStatus(lessons, [approvals[1], approvals[0], ...approvals.slice(2)])
  expect(reordered.exitCode).toBe(1)
  expect(reordered.lessons.slice(0,2).map(row => row.status)).toEqual(['invalid', 'invalid'])
  expect(reviewStatus(lessons, [...approvals, { ...approvals[0], id: '99' }]).exitCode).toBe(1)
})

it.each([null, {}, 'private-review-token', [null]])('từ chối cấu trúc phiếu sai: %j', async decisions => {
  const { lessons } = await testRelease()
  const report = reviewStatus(lessons, decisions)
  expect(report.ready).toBe(false)
  expect(report.exitCode).toBe(1)
  expect(report.lessons).toHaveLength(10)
  expect(JSON.stringify(report)).not.toContain('private-review-token')
})

it('CLI lỗi JSON hoặc thiếu tệp trả 1 an toàn và không ghi lại phiếu', async () => {
  folder = await mkdtemp(join(tmpdir(), 'review-status-'))
  const path = join(folder, 'malformed.json')
  const raw = '{"reviewer":"Private Reviewer","token":"secret-review-token", invalid}'
  await writeFile(path, raw)
  for (const input of [path, join(folder, 'missing.json')]) {
    const result = status(input)
    expect(result.status).toBe(1)
    const report = JSON.parse(result.stdout)
    expect(report.lessons.every((row: { status: string }) => row.status === 'invalid')).toBe(true)
    expect(result.stdout + result.stderr).not.toMatch(/Private Reviewer|secret-review-token/)
  }
  expect(await readFile(path, 'utf8')).toBe(raw)
})

it('CLI đọc phiếu trắng hoặc stale và giữ nguyên tệp', async () => {
  folder = await mkdtemp(join(tmpdir(), 'review-pending-'))
  const path = join(folder, 'pending.json')
  const blank = prepareReview(await readCandidate())
  await writeFile(path, JSON.stringify(blank))
  expect(status(path).status).toBe(2)
  blank[0].sha256 = '0'.repeat(64)
  const stale = JSON.stringify(blank)
  await writeFile(path, stale)
  const result = status(path)
  expect(result.status).toBe(1)
  expect(JSON.parse(result.stdout).lessons[0].status).toBe('stale')
  expect(await readFile(path, 'utf8')).toBe(stale)
})

it('CLI chỉ trả 0 cho nội dung TEST đã duyệt, không tạo hoặc thay tệp', async () => {
  // 100 thẻ/câu đều ghi TEST; không tạo quyết định cho bài thật.
  const { lessons, approvals } = await testRelease()
  folder = await mkdtemp(join(tmpdir(), 'review-ready-'))
  await mkdir(join(folder, 'content'))
  const candidate = JSON.stringify(lessons.map(lesson => ({ ...lesson, status: 'needs_review' })))
  const decisions = JSON.stringify(approvals)
  const path = join(folder, 'decisions.json')
  await writeFile(join(folder, 'content', 'lessons.json'), candidate)
  await writeFile(path, decisions)
  for (const name of ['vocabulary-en-vi-tsl12.json', 'Ke-hoach-12-tuan.md']) {
    await copyFile(resolve(name), join(folder, name))
  }
  const before = await readdir(folder)
  const result = spawnSync(process.execPath, ['--import', import.meta.resolve('tsx'), resolve('scripts/release.ts'), 'status', path], {
    cwd: folder, encoding: 'utf8', timeout: 10000,
  })
  expect(result.status).toBe(0)
  expect(JSON.parse(result.stdout).ready).toBe(true)
  expect(result.stdout + result.stderr).not.toMatch(/TEST author|TEST reviewer/)
  expect(await readdir(folder)).toEqual(before)
  expect(await readFile(path, 'utf8')).toBe(decisions)
  expect(await readFile(join(folder, 'content', 'lessons.json'), 'utf8')).toBe(candidate)
})

it('CLI từ chối ứng viên không đọc được và tham số thừa', async () => {
  folder = await mkdtemp(join(tmpdir(), 'review-empty-'))
  const result = spawnSync(process.execPath, ['--import', import.meta.resolve('tsx'), resolve('scripts/release.ts'), 'status'], {
    cwd: folder, encoding: 'utf8', timeout: 10000,
  })
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('Ứng viên hoặc nguồn không hợp lệ')
  expect(status('first.json', 'second.json').status).toBe(1)
  expect(status('').status).toBe(1)
})
