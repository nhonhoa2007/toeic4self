import { createHmac, timingSafeEqual } from 'node:crypto'
import type { DraftLesson } from '@/lib/contracts'
import { decideNextReview, isDueOnOrBefore, vietnamDateKey, type ReviewStage } from '@/lib/study/schedule'

type Pair = DraftLesson['pairs'][number]

function signature(pair: Pair, version: number, schedule: string) {
  const secret = process.env.REVIEW_SECRET
  if (!secret || secret.trim().length < 32) throw new Error('Thiếu khóa ký lịch ôn.')
  return createHmac('sha256', secret)
    .update(JSON.stringify(['review-v1', pair.cardId, pair.b.id, version, schedule]))
    .digest('base64url')
}

export function dueStage(pair: Pair, version: number, token?: string): ReviewStage | null {
  const match = /^([137])\.(\d{4}-\d{2}-\d{2})\.([\w-]{43})$/.exec(token ?? '')
  if (!match) return null
  const [, interval, dueOn, mac] = match
  const expected = signature(pair, version, interval + '.' + dueOn)
  if (!timingSafeEqual(Buffer.from(expected), Buffer.from(mac)) || !isDueOnOrBefore(dueOn, vietnamDateKey())) return null
  return Number(interval) as ReviewStage
}

export function nextToken(pair: Pair, version: number, stage: ReviewStage | null, correct: boolean, guessed: boolean) {
  if (stage === null && correct && !guessed) return undefined
  const next = decideNextReview(stage, correct, guessed, vietnamDateKey())
  if (!next.dueOn) return undefined
  const schedule = next.intervalDays + '.' + next.dueOn
  return schedule + '.' + signature(pair, version, schedule)
}
