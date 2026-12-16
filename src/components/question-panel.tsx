'use client'

import { Check, CheckCircle2, CircleHelp, LoaderCircle, Send } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import type { Answer, Lesson, Question } from '@/lib/contracts'
import { track } from '@/lib/participation-client'
import { IssueForm } from './issue-form'

interface QuestionPanelProps {
  lesson: Lesson
  sessionId: string
  analytics: boolean
  question: Question
  number: number
  total: number
  selectedIndex: number | null
  onSelect: (index: number) => void
  guessed: boolean
  onGuessed: (value: boolean) => void
  onSubmit: () => void
  submitting: boolean
  result: Answer | null
  error: string | null
  onRetry?: () => void
  onNext: () => void
  isLast: boolean
  mode: 'practice' | 'review'
}

export function QuestionPanel({
  question,
  lesson,
  sessionId,
  analytics,
  number,
  total,
  selectedIndex,
  onSelect,
  guessed,
  onGuessed,
  onSubmit,
  submitting,
  result,
  error,
  onRetry,
  onNext,
  isLast,
  mode,
}: QuestionPanelProps) {
  const opened = useRef(false)
  const feedback = useRef<HTMLDivElement>(null)
  const retry = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    // The submit button becomes disabled. Resume tab order just before the explanation.
    const target = result ? feedback.current : error ? retry.current : null
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [result, error])
  const card = result && lesson.cards.find(item => item.id === result.cardId)
  const content = { lessonId: lesson.id, version: lesson.version, questionId: question.id, cardId: result?.cardId }
  const letters = ['A', 'B', 'C', 'D']
  const isCorrect = result ? selectedIndex === result.correctIndex : false

  return (
    <section className="question-card" aria-labelledby="question-prompt">
      <div className="question-meta">
        <span className="eyebrow">{mode === 'practice' ? 'LUYỆN TẬP' : 'ÔN TẬP'}</span>
        <span className="question-count">Câu {number}<span aria-hidden="true"> / </span>{total}</span>
      </div>
      <div className="question-progress" role="progressbar" aria-label="Tiến độ bài làm" aria-valuemin={0} aria-valuemax={total} aria-valuenow={number}>
        <span style={{ width: String((number / total) * 100) + '%' }} />
      </div>
      <p className="question-kicker">Chọn một từ phù hợp nhất để hoàn thành câu.</p>
      <h2 id="question-prompt" className="question-prompt" tabIndex={-1}>{question.prompt}</h2>

      <fieldset className="answers" disabled={Boolean(result) || submitting}>
        <legend className="sr-only">Các lựa chọn</legend>
        {question.options.map((option, index) => {
          const chosen = selectedIndex === index
          const correct = result?.correctIndex === index
          const incorrectChoice = result && chosen && !isCorrect
          let className = 'answer-option'
          if (chosen) className += ' is-selected'
          if (correct) className += ' is-correct'
          if (incorrectChoice) className += ' is-incorrect'
          return (
            <label key={question.id + '-' + index} className={className}>
              <input
                type="radio"
                name={'answer-' + question.id}
                value={index}
                checked={chosen}
                onChange={() => onSelect(index)}
                aria-label={letters[index] + '. ' + option}
              />
              <span className="option-letter" aria-hidden="true">{letters[index]}</span>
              <span className="option-copy">
                <span className="option-text">{option}</span>
                {result && (
                  <span className="option-explanation">
                    {correct && <strong>Đáp án đúng · </strong>}
                    {incorrectChoice && <strong>Bạn đã chọn · </strong>}
                    {result.explanationsVi[index]}
                  </span>
                )}
              </span>
              {correct && <Check className="option-mark" size={19} aria-label="Đúng" />}
              {incorrectChoice && <span className="option-mark option-mark-wrong" aria-label="Chưa đúng">×</span>}
            </label>
          )
        })}
      </fieldset>

      <label className={'guess-toggle' + (result ? ' guess-toggle-locked' : '')}>
        <input type="checkbox" checked={guessed} onChange={event => onGuessed(event.target.checked)} disabled={Boolean(result) || submitting} />
        <span className="guess-icon"><CircleHelp size={17} /></span>
        <span>Mình đang đoán</span>
        <span className="guess-hint">Đánh dấu để ôn lại, kể cả khi đúng</span>
      </label>

      {error && (
        <div className="inline-error" role="alert">
          <p>{error}</p>
          {onRetry && <button ref={retry} className="button button-secondary button-small" type="button" onClick={onRetry}>Thử lại</button>}
        </div>
      )}

      {result && (
        <div ref={feedback} tabIndex={-1} className={'answer-feedback ' + (isCorrect ? 'feedback-correct' : 'feedback-incorrect')} role="status" aria-live="polite">
          {isCorrect ? <CheckCircle2 size={20} aria-hidden="true" /> : <CircleHelp size={20} aria-hidden="true" />}
          <div>
            <strong>{isCorrect ? (guessed ? 'Đúng, nhưng bạn vẫn đang đoán.' : 'Chính xác!') : 'Chưa chính xác.'}</strong>
            <p>{isCorrect && !guessed ? 'Xem lý do cho từng phương án ở trên.' : 'Hãy so sánh các lời giải để phân biệt cách dùng từng từ.'}</p>
          </div>
        </div>
      )}

      {result && card && selectedIndex !== null && (
        <details className="explanation-detail" onToggle={event => {
          if (!event.currentTarget.open || opened.current) return
          opened.current = true
          if (analytics) track({ ...content, sessionId, name: 'explanation_opened' })
        }}>
          <summary>Xem lời giải và ví dụ</summary>
          <p><strong>{question.options[selectedIndex]}</strong> · {result.explanationsVi[selectedIndex]}</p>
          {!isCorrect && <p><strong>{card.word}</strong> · {result.explanationsVi[result.correctIndex]}</p>}
          <p lang="en">{card.exampleEn}</p>
          <p>{card.exampleVi}</p>
        </details>
      )}
      {mode === 'review' && result?.comparison && (
        <details className="explanation-detail review-comparison">
          <summary>So sánh câu A và câu B</summary>
          {[
            { label: 'Câu A · Lần luyện', question: result.comparison.question, answer: result.comparison.answer },
            { label: 'Câu B · Lần ôn', question, answer: result },
          ].map(item => (
            <section key={item.question.id}>
              <h3>{item.label}</h3>
              <p lang="en">{item.question.prompt}</p>
              <ol type="A">
                {item.question.options.map((option, index) => (
                  <li key={index}>
                    <span lang="en">{option}</span>
                    {index === item.answer.correctIndex && <strong> · Đáp án đúng</strong>}
                    <p>{item.answer.explanationsVi[index]}</p>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </details>
      )}
      <div className="question-actions">
        {!result ? (
          <button className="button button-primary button-submit" type="button" onClick={onSubmit} disabled={selectedIndex === null || submitting}>
            {submitting ? <><LoaderCircle size={18} className="spin" /> Đang chấm…</> : <><Send size={17} /> Nộp đáp án</>}
          </button>
        ) : (
          <button className="button button-primary button-submit" type="button" onClick={onNext} disabled={submitting}>
            {isLast ? 'Xem kết quả' : 'Câu tiếp theo'}
            {!isLast && <span aria-hidden="true">→</span>}
          </button>
        )}
      </div>
      {result && <IssueForm content={content} sessionId={sessionId} analytics={analytics} />}
    </section>
  )
}
