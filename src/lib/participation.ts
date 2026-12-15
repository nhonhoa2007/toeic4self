export const issueTypes = ['answer', 'translation', 'explanation', 'typo', 'technical', 'other'] as const
export type IssueType = typeof issueTypes[number]

export interface ContentRef {
  lessonId: string
  version: number
  questionId?: string
  cardId?: string
}

export interface IssueReport extends ContentRef {
  requestId: string
  type: IssueType
}

export const eventNames = [
  'lesson_started', 'answer_submitted', 'explanation_opened', 'lesson_completed',
  'review_answered', 'deck_downloaded', 'issue_reported',
] as const

export type LearningEvent = {
  sessionId: string
} & (
  | { name: 'deck_downloaded' }
  | (ContentRef & { name: 'lesson_started' | 'lesson_completed' | 'issue_reported' })
  | (ContentRef & { name: 'explanation_opened'; questionId: string })
  | (ContentRef & {
      name: 'answer_submitted' | 'review_answered'
      questionId: string
      cardId: string
      correct: boolean
      guessed: boolean
    })
)
