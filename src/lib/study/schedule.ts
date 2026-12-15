export type ReviewStage = 1 | 3 | 7

export interface ReviewDecision {
  intervalDays: ReviewStage
  dueOn: string | null
  status: 'due' | 'learned'
}

/** A calendar date as seen in Vietnam, independent of the visitor's device timezone. */
export function vietnamDateKey(at: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at)
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
  return values.year + '-' + values.month + '-' + values.day
}

/** Add whole Vietnam calendar days without relying on local DST or machine timezone. */
export function addCalendarDays(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  const result = new Date(Date.UTC(year, month - 1, day + days))
  return [result.getUTCFullYear(), String(result.getUTCMonth() + 1).padStart(2, '0'), String(result.getUTCDate()).padStart(2, '0')].join('-')
}

/** Learning ladder 1 → 3 → 7 days. A wrong or guessed answer returns to tomorrow. */
export function decideNextReview(
  currentInterval: number | null,
  isCorrect: boolean,
  guessed: boolean,
  today: string,
): ReviewDecision {
  if (!isCorrect || guessed) {
    return { intervalDays: 1, dueOn: addCalendarDays(today, 1), status: 'due' }
  }
  if (currentInterval === 1) {
    return { intervalDays: 3, dueOn: addCalendarDays(today, 3), status: 'due' }
  }
  if (currentInterval === 3) {
    return { intervalDays: 7, dueOn: addCalendarDays(today, 7), status: 'due' }
  }
  if (currentInterval === 7) {
    return { intervalDays: 7, dueOn: null, status: 'learned' }
  }
  // A successful first exposure still starts at the one-day checkpoint.
  return { intervalDays: 1, dueOn: addCalendarDays(today, 1), status: 'due' }
}

export function isDueOnOrBefore(dueOn: string | null, today: string): boolean {
  return Boolean(dueOn && dueOn <= today)
}
