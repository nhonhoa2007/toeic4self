import assert from 'node:assert/strict'
import type { Answer, Lesson, Question } from '../src/lib/contracts'

// Exercise only a local copy of the production server. No events or reports are sent.
const port = Number(process.env.SMOKE_PORT ?? '3000')
assert(Number.isInteger(port) && port > 0 && port < 65536, 'SMOKE_PORT không hợp lệ')
const origin = 'http://127.0.0.1:' + port
const latencies: number[] = []
let requests = 0
let serverErrors = 0

async function request<T>(path: string, body?: object): Promise<T> {
  requests++
  const start = performance.now()
  const response = await fetch(origin + path, {
    redirect: 'error', signal: AbortSignal.timeout(10000),
    ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  })
  if (response.status >= 500) serverErrors++
  assert.equal(response.status, 200, path + ' HTTP ' + response.status)
  const value = await response.json()
  if (path === '/api/grade') {
    latencies.push(performance.now() - start)
    assert.equal(response.headers.get('x-answer-correct'), String(value.correctIndex === (body as { selectedIndex: number }).selectedIndex))
  }
  return value
}

async function study(index: number) {
  const lessons = await request<Lesson[]>('/api/lessons')
  assert.equal(lessons.length, 10)
  assert(lessons.every(item => !('pairs' in item) && item.cards.length === 10))
  const lesson = lessons.find(item => item.id === String(index % 10 + 1).padStart(2, '0'))
  assert(lesson)
  const questions = await request<Question[]>('/api/practice?lessonId=' + lesson.id)
  assert.equal(questions.length, 5)
  const seen = new Set<string>()
  for (const q of questions) {
    assert.deepEqual(Object.keys(q).sort(), ['id', 'options', 'prompt'])
    assert.equal(q.options.length, 4)
    const selectedIndex = (index + seen.size) % 4
    const result: Answer = await request<Answer>('/api/grade', { questionId: q.id, selectedIndex, guessed: true, version: lesson.version })
    assert.equal(result.explanationsVi.length, 4)
    assert(result.reviewToken, 'Thiếu mã hẹn ôn của bản phát hành')
    const card: Lesson['cards'][number] | undefined = lesson.cards.find(item => item.id === result.cardId)
    assert(card)
    assert.equal(q.options[result.correctIndex], card.word)
    seen.add(card.id)
  }
  assert.equal(seen.size, 5)
}

async function main() {
  const results = await Promise.allSettled(Array.from({ length: 20 }, (_, i) => study(i)))
  const failures = results.filter(r => r.status === 'rejected')
  const p95 = latencies.sort((a, b) => a - b)[Math.ceil(latencies.length * 0.95) - 1]
  console.log({ completed: results.length - failures.length, requests, serverErrors, grades: latencies.length, p95Ms: p95 })
  if (failures.length) throw failures[0].reason
  assert.equal(latencies.length, 100)
  assert(serverErrors / requests < 0.01 && p95 < 1000, 'Chưa đạt chỉ tiêu vận hành')
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
