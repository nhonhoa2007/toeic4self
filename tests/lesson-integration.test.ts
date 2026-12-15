import { expect, it } from 'vitest'
import { readImport } from '../scripts/vocabulary'
import { GET as practice } from '@/app/api/practice/route'
import { POST as grade } from '@/app/api/grade/route'
import { POST as review } from '@/app/api/review/route'
import { loadDrafts } from '@/server/lessons'
import type { Answer, Question } from '@/lib/contracts'

function submit(endpoint: string, data: unknown) {
  return new Request('http://localhost/api/' + endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

it('đối chiếu thẻ, câu luyện và câu ôn với từ trọng tâm trong kế hoạch', async () => {
  const [batch, lessons] = await Promise.all([readImport(), loadDrafts()])
  const sources = new Map(batch.entries.map(entry => [entry.id, entry]))
  expect(lessons.map(lesson => lesson.id)).toEqual([...new Set(batch.selection.map(item => item.lessonId))])
  for (const lesson of lessons) {
    const planned = batch.selection.filter(item => item.lessonId === lesson.id)
    expect(lesson.cards.map(card => card.id)).toEqual(planned.map(item => item.entryId))
    expect(lesson.pairs.map(pair => pair.cardId)).toEqual(planned.filter(item => item.focus).map(item => item.entryId))
    for (const card of lesson.cards) {
      expect(sources.get(card.id)).toMatchObject({
        word: card.word, license: card.license, source_ids: card.sourceIds,
      })
    }

    const response = await practice(new Request('http://localhost/api/practice?lessonId=' + lesson.id))
    expect(response.status).toBe(200)
    const questions: Question[] = await response.json()
    const targets = planned.filter(item => item.focus)
    expect(questions).toHaveLength(targets.length)
    for (const question of questions) {
      const result = await grade(submit('grade', { questionId: question.id, selectedIndex: 0 }))
      expect(result.status).toBe(200)
      const answer: Answer = await result.json()
      const index = targets.findIndex(item => item.entryId === answer.cardId)
      expect(index).toBeGreaterThanOrEqual(0)
      const [target] = targets.splice(index, 1)
      expect(question.options[answer.correctIndex]).toBe(target.word)

      const next = await review(submit('review', { cardId: target.entryId }))
      expect(next.status).toBe(200)
      const followUp: Question = await next.json()
      expect(followUp.prompt).not.toBe(question.prompt)
      const selectedIndex = followUp.options.indexOf(target.word)
      const graded = await grade(submit('grade', { questionId: followUp.id, selectedIndex }))
      expect(graded.status).toBe(200)
      expect(await graded.json()).toMatchObject({ cardId: target.entryId, correctIndex: selectedIndex })
    }
    expect(targets).toHaveLength(0)
  }
})

it('100 câu có đề riêng, một chỗ trống và lời giải khớp từng lựa chọn', async () => {
  const lessons = await loadDrafts()
  const questions = lessons.flatMap(lesson => lesson.pairs.flatMap(({ a, b }) => [a, b]))
  expect(new Set(questions.map(question => question.prompt)).size).toBe(100)
  for (const { id, prompt, options, explanationsVi } of questions) {
    expect(id).toMatch(/^q-[a-f0-9]{16}$/)
    expect(prompt.match(/_+/g)).toEqual(['___'])
    options.forEach((option, index) => {
      expect(explanationsVi[index].toLowerCase()).toContain(option.toLowerCase())
    })
  }
})
