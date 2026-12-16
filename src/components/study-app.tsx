'use client'

import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  Headset,
  Home,
  Hotel,
  Landmark,
  Layers,
  Mail,
  Plane,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  TriangleAlert,
  Truck,
  Wrench,
  X,
} from 'lucide-react'
import type { Answer, Card, Lesson, Question } from '@/lib/contracts'
import {
  clearLocalStudyData,
  findCard,
  getDueEntries,
  getLocalStudyData,
  observeLocalStudyData,
  recordPracticeAnswer,
  recordReviewAnswer,
  reviewAvailability,
  studyRevision,
  type NotebookEntry,
  type PracticeAttempt,
} from '@/lib/study/database'
import { StudyApiError, studyApi } from '@/lib/study/api'
import { vietnamDateKey } from '@/lib/study/schedule'
import { QuestionPanel } from './question-panel'
import { WorkplaceIllustration } from './workplace-illustration'

import Link from 'next/link'
import { track } from '@/lib/participation-client'
import { makeSessionId } from '@/lib/study/session'
import { ConsentSettings } from './consent-settings'
import { IssueForm } from './issue-form'
import { Footer } from './site-frame'
import { ShareButton } from './share-button'

interface StudyProps {
  lessons: Lesson[]
  draft: boolean
  analytics: boolean
  ankiEnabled: boolean
  requestedId?: string
  origin?: string
}

type Screen = 'home' | 'lesson' | 'cards' | 'practice' | 'summary' | 'notebook' | 'review' | 'review-done'
type LocalStatus = 'loading' | 'ready' | 'error'

interface LocalData {
  attempts: PracticeAttempt[]
  notebook: NotebookEntry[]
}

interface CompletedAnswer {
  question: Question
  answer: Answer
  selectedIndex: number
  guessed: boolean
  correct: boolean
}

interface ToastMessage {
  text: string
  kind: 'success' | 'error'
}

const EMPTY_LOCAL_DATA: LocalData = { attempts: [], notebook: [] }
function localDateLabel(dateKey: string | null) {
  if (!dateKey) return 'Đã học'
  const date = new Date(dateKey + 'T12:00:00+07:00')
  return new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: 'numeric', month: 'long' }).format(date)
}

const topics: Record<string, { icon: typeof FileText; description: string }> = {
  '01': { icon: FileText, description: 'Phân biệt hóa đơn với biên lai và tìm hiểu cách yêu cầu hoàn tiền.' },
  '02': { icon: Mail, description: 'Đọc thông báo về hạn chót, gửi kèm tài liệu và phản hồi email.' },
  '03': { icon: BriefcaseBusiness, description: 'Đọc yêu cầu tuyển dụng, kiểm tra điều kiện ứng tuyển và tìm hiểu vai trò của người giám sát.' },
  '04': { icon: CalendarDays, description: 'Chọn địa điểm, báo cho người tham dự khi hoãn họp và sắp xếp lịch mới.' },
  '05': { icon: Truck, description: 'Xác minh người nhận, gửi hàng và báo lỗi khi sản phẩm bị hỏng.' },
  '06': { icon: Plane, description: 'Đọc lịch trình công tác, kiểm tra giờ khởi hành và hỏi về hành lý.' },
  '07': { icon: Hotel, description: 'Hỏi phòng trống, đặt xe đưa đón và tìm hiểu dịch vụ miễn phí.' },
  '08': { icon: Wrench, description: 'Mô tả sự cố điện, yêu cầu kiểm tra thiết bị và tìm linh kiện thay thế.' },
  '09': { icon: Landmark, description: 'Đọc thông tin giao dịch, đối chiếu khoản rút tiền và tìm hiểu kỳ kiểm toán.' },
  '10': { icon: Headset, description: 'Xin ý kiến khách hàng và viết lời hồi đáp lịch sự, chân thành.' },
}

function lessonIcon(id: string) {
  const Icon = topics[id].icon
  return <Icon size={22} aria-hidden="true" />
}

function getCompletedSessionCount(attempts: PracticeAttempt[]) {
  const sessions = new Map<string, Set<string>>()
  for (const attempt of attempts) {
    if (attempt.mode !== 'practice') continue
    const completed = sessions.get(attempt.sessionId) ?? new Set<string>()
    completed.add(attempt.questionId)
    sessions.set(attempt.sessionId, completed)
  }
  return Array.from(sessions.values()).filter(questions => questions.size >= 5).length
}

export function StudyApp({ lessons, draft, analytics, ankiEnabled, requestedId, origin }: StudyProps) {
  const mainRef = useRef<HTMLElement>(null)
  const practiceLoad = useRef<AbortController | null>(null)
  const requested = lessons.find(item => item.id === requestedId)
  const [screen, setScreen] = useState<Screen>(requested ? 'lesson' : 'home')
  const [activeLessonId, setActiveLessonId] = useState(requested?.id ?? lessons[0].id)
  const [storageState, setStorageState] = useState<LocalStatus>('loading')
  const [storageError, setStorageError] = useState<string | null>(null)
  const [localData, setLocalData] = useState<LocalData>(EMPTY_LOCAL_DATA)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const [cardIndex, setCardIndex] = useState(0)
  const [cardFlipped, setCardFlipped] = useState(false)

  const [practiceQuestions, setPracticeQuestions] = useState<Question[]>([])
  const [practiceIndex, setPracticeIndex] = useState(0)
  const [practiceSessionId, setPracticeSessionId] = useState('')
  const [practiceSelection, setPracticeSelection] = useState<number | null>(null)
  const [practiceGuessed, setPracticeGuessed] = useState(false)
  const [practiceResult, setPracticeResult] = useState<Answer | null>(null)
  const [practiceResults, setPracticeResults] = useState<CompletedAnswer[]>([])
  const [practiceBusy, setPracticeBusy] = useState(false)

  const [reviewQueue, setReviewQueue] = useState<NotebookEntry[]>([])
  const [reviewSessionId, setReviewSessionId] = useState('')
  const [reviewPosition, setReviewPosition] = useState(0)
  const [reviewQuestion, setReviewQuestion] = useState<Question | null>(null)
  const [reviewSelection, setReviewSelection] = useState<number | null>(null)
  const [reviewGuessed, setReviewGuessed] = useState(false)
  const [reviewResult, setReviewResult] = useState<Answer | null>(null)
  const [reviewResults, setReviewResults] = useState<CompletedAnswer[]>([])
  const [reviewBusy, setReviewBusy] = useState(false)
  const [reviewLoading, setReviewLoading] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [reviewUnavailable, setReviewUnavailable] = useState(false)
  const [today, setToday] = useState(() => vietnamDateKey())
  const [waiting, setWaiting] = useState(Boolean(requested))

  const activeLesson = lessons.find(lesson => lesson.id === activeLessonId) ?? lessons[0] ?? null
  const activeQuestion = practiceQuestions[practiceIndex] ?? null
  const currentReviewEntry = reviewQueue[reviewPosition] ?? null
  const reviewLesson = lessons.find(lesson => lesson.id === currentReviewEntry?.lessonId)
  const currentReviewCard = reviewResult ? findCard(lessons, reviewResult.cardId) : null
  const dueEntries = useMemo(() => {
    return localData.notebook.filter(item => item.status === 'due' && item.dueOn && item.dueOn <= today && reviewAvailability(item, lessons, draft) === 'ready')
  }, [localData.notebook, today, lessons, draft])
  const unavailableCount = localData.notebook.filter(entry => entry.status === 'due' && reviewAvailability(entry, lessons, draft) !== 'ready').length
  const completedSessions = useMemo(() => getCompletedSessionCount(localData.attempts), [localData.attempts])

  // Keep the skip link first in the tab order on the initial page load.
  const position = screen === 'practice' ? practiceIndex : screen === 'review' ? reviewQuestion?.id : screen === 'cards' ? cardIndex : null
  const locationKey = screen + '/' + position
  const previousLocation = useRef(locationKey)
  useLayoutEffect(() => {
    if (previousLocation.current === locationKey) return
    previousLocation.current = locationKey
    const main = mainRef.current
    const target = main?.querySelector<HTMLElement>('#question-prompt, .flashcard') ?? main
    target?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [locationKey])

  async function refreshLocalData() {
    try {
      const data = await getLocalStudyData()
      setLocalData(data)
      setStorageState('ready')
      setStorageError(null)
      return true
    } catch {
      setStorageState('error')
      setStorageError('Trình duyệt chưa lưu được tiến độ trên thiết bị này. Bạn vẫn có thể học, nhưng lịch ôn có thể không được giữ lại.')
      return false
    }
  }

  useEffect(() => {
    let previousRevision: number | undefined
    const unsubscribe = observeLocalStudyData((data, revision) => {
      if (previousRevision !== undefined && previousRevision !== revision) {
        setReviewQueue([])
        setReviewResults([])
        setPracticeResults([])
        setActionError(null)
        setScreen(current => ['practice', 'summary', 'review', 'review-done'].includes(current) ? 'notebook' : current)
      }
      previousRevision = revision
      setLocalData(data)
      setStorageState('ready')
      setStorageError(null)
    }, () => {
      setStorageState('error')
      setStorageError('Trình duyệt chưa lưu được tiến độ trên thiết bị này. Bạn vẫn có thể học, nhưng lịch ôn có thể không được giữ lại.')
    })
    const updateDay = () => setToday(vietnamDateKey())
    const timer = window.setInterval(updateDay, 30000)
    window.addEventListener('focus', updateDay)
    return () => {
      unsubscribe()
      window.clearInterval(timer)
      window.removeEventListener('focus', updateDay)
    }
  }, [])

  function showToast(message: string, kind: ToastMessage['kind'] = 'success') {
    setToast({ text: message, kind })
    window.setTimeout(() => setToast(current => current?.text === message ? null : current), 3600)
  }

  function cancelPracticeLoad() {
    if (practiceLoad.current) {
      practiceLoad.current.abort()
      practiceLoad.current = null
      setPracticeBusy(false)
    }
    setWaiting(false)
  }

  function navigate(next: Screen) {
    cancelPracticeLoad()
    setScreen(next)
  }

  function openCards(lesson = activeLesson) {
    if (!lesson) return
    setActiveLessonId(lesson.id)
    setCardIndex(0)
    setCardFlipped(false)
    navigate('cards')
  }

  async function startPractice(lesson = activeLesson) {
    if (!lesson || practiceBusy) return
    const controller = new AbortController()
    practiceLoad.current = controller
    setActionError(null)
    setPracticeBusy(true)
    try {
      const questions = await studyApi.practice(lesson.id, controller.signal)
      if (practiceLoad.current !== controller) return
      if (questions.length !== 5) throw new Error('Bài học chưa có đủ 5 câu luyện. Vui lòng thử lại sau.')
      setActiveLessonId(lesson.id)
      setPracticeQuestions(questions)
      setPracticeIndex(0)
      setPracticeSelection(null)
      setPracticeGuessed(false)
      setPracticeResult(null)
      setPracticeResults([])
      const sessionId = makeSessionId()
      setPracticeSessionId(sessionId)
      if (analytics) track({ name: 'lesson_started', sessionId, lessonId: lesson.id, version: lesson.version })
      setScreen('practice')
    } catch (error) {
      if (practiceLoad.current !== controller) return
      setActionError(error instanceof Error ? error.message : 'Chưa thể mở bài luyện. Vui lòng thử lại.')
    } finally {
      if (practiceLoad.current === controller) {
        practiceLoad.current = null
        setPracticeBusy(false)
        setWaiting(false)
      }
    }
  }

  const startRequested = useEffectEvent(() => startPractice(requested))
  const opened = useRef(false)
  useEffect(() => {
    if (!requestedId || !requested || opened.current) return
    opened.current = true
    void startRequested()
  }, [requestedId, requested])

  async function submitPractice() {
    if (!activeQuestion || practiceSelection === null || practiceBusy || practiceResult) return
    setPracticeBusy(true)
    setActionError(null)
    try {
      const revision = studyRevision().catch(() => null)
      const answer = await studyApi.grade(activeQuestion.id, practiceSelection, practiceGuessed, activeLesson.version)
      const correct = practiceSelection === answer.correctIndex
      if (analytics) {
        const session = { sessionId: practiceSessionId, lessonId: activeLessonId, version: activeLesson.version }
        track({ ...session, name: 'answer_submitted', questionId: activeQuestion.id, cardId: answer.cardId, correct, guessed: practiceGuessed })
        if (practiceIndex === practiceQuestions.length - 1) track({ ...session, name: 'lesson_completed' })
      }
      setPracticeResult(answer)
      setPracticeResults(current => [...current, {
        question: activeQuestion,
        answer,
        selectedIndex: practiceSelection,
        guessed: practiceGuessed,
        correct,
      }])
      try {
        const beforeSubmit = await revision
        if (beforeSubmit === null) throw new Error('Chưa đọc được trạng thái lưu tiến độ.')
        await recordPracticeAnswer(practiceSessionId, activeLessonId, activeQuestion, answer,
          practiceSelection, practiceGuessed, activeLesson.version, beforeSubmit)
        await refreshLocalData()
      } catch {
        setStorageState('error')
        setStorageError('Câu trả lời đã được chấm, nhưng trình duyệt chưa lưu được tiến độ trên thiết bị này.')
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Chưa thể chấm câu trả lời. Hãy thử gửi lại.')
    } finally {
      setPracticeBusy(false)
    }
  }

  function nextPracticeQuestion() {
    if (practiceIndex === practiceQuestions.length - 1) {
      setScreen('summary')
      return
    }
    setPracticeIndex(index => index + 1)
    setPracticeSelection(null)
    setPracticeGuessed(false)
    setPracticeResult(null)
    setActionError(null)
  }

  async function loadReviewQuestion(queue: NotebookEntry[], position: number) {
    setReviewQuestion(null)
    setReviewResult(null)
    setReviewSelection(null)
    setReviewGuessed(false)
    const entry = queue[position]
    if (!entry) return
    setReviewUnavailable(false)
    setReviewLoading(true)
    setActionError(null)
    try {
      const question = await studyApi.review(entry.cardId, entry.reviewToken)
      setReviewQuestion(question)
    } catch (error) {
      setReviewQuestion(null)
      setReviewUnavailable(error instanceof StudyApiError && [400, 403, 404, 409, 410].includes(error.status ?? 0))
      setActionError(error instanceof Error ? error.message : 'Chưa thể tải câu ôn. Hãy thử lại.')
    } finally {
      setReviewLoading(false)
    }
  }

  async function startReview() {
    if (reviewBusy || reviewLoading) return
    cancelPracticeLoad()
    setActionError(null)
    setReviewSessionId(makeSessionId())
    setReviewResult(null)
    setReviewResults([])
    setReviewQuestion(null)
    setReviewQueue([])
    setReviewPosition(0)
    try {
      const due = (await getDueEntries()).filter(entry => reviewAvailability(entry, lessons, draft) === 'ready')
      setReviewQueue(due)
      setScreen('review')
      if (due.length) await loadReviewQuestion(due, 0)
    } catch {
      setStorageState('error')
      setStorageError('Chưa đọc được lịch ôn trên thiết bị này. Hãy thử tải lại trang.')
      setScreen('review')
    }
  }

  async function submitReview() {
    if (!reviewQuestion || !reviewLesson || !currentReviewEntry || reviewSelection === null || reviewBusy || reviewResult) return
    setReviewBusy(true)
    setActionError(null)
    try {
      const answer = await studyApi.grade(reviewQuestion.id, reviewSelection, reviewGuessed, reviewLesson.version, currentReviewEntry.reviewToken)
      const correct = reviewSelection === answer.correctIndex
      try {
        const saved = await recordReviewAnswer(reviewSessionId, currentReviewEntry.lessonId, reviewQuestion, answer,
          reviewSelection, reviewGuessed, reviewLesson.version, currentReviewEntry)
        await refreshLocalData()
        if (!saved) {
          setStorageError('Lịch ôn đã thay đổi ở lượt khác. Câu này không được ghi thêm lần nữa.')
          setScreen('notebook')
          return
        }
      } catch {
        setStorageState('error')
        setStorageError('Câu trả lời đã được chấm, nhưng lịch ôn chưa lưu được trên thiết bị này.')
      }
      if (analytics) track({
        name: 'review_answered', sessionId: reviewSessionId, lessonId: reviewLesson.id, version: reviewLesson.version,
        questionId: reviewQuestion.id, cardId: answer.cardId, correct, guessed: reviewGuessed,
      })
      setReviewResult(answer)
      setReviewResults(current => [...current, {
        question: reviewQuestion,
        answer,
        selectedIndex: reviewSelection,
        guessed: reviewGuessed,
        correct,
      }])
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Chưa thể chấm câu ôn. Hãy thử gửi lại.')
    } finally {
      setReviewBusy(false)
    }
  }

  async function nextReviewQuestion() {
    const next = reviewPosition + 1
    if (next >= reviewQueue.length) {
      setScreen('review-done')
      return
    }
    setReviewPosition(next)
    await loadReviewQuestion(reviewQueue, next)
  }

  async function clearProgress() {
    const accepted = window.confirm('Xóa toàn bộ sổ lỗi, lịch ôn và tiến độ học được lưu trên trình duyệt này? Thao tác này không thể hoàn tác.')
    if (!accepted) return
    try {
      await clearLocalStudyData()
      setLocalData(EMPTY_LOCAL_DATA)
      setStorageState('ready')
      setStorageError(null)
      showToast('Đã xóa lịch ôn và tiến độ học trên thiết bị này.')
      setScreen('notebook')
    } catch {
      setStorageState('error')
      setStorageError('Chưa xóa được dữ liệu. Hãy kiểm tra quyền lưu trữ của trình duyệt rồi thử lại.')
    }
  }

  const navItems = [
    { id: 'home', label: 'Trang chủ', icon: <Home size={18} /> },
    { id: 'cards', label: 'Thẻ học', icon: <Layers size={18} /> },
    { id: 'notebook', label: 'Sổ lỗi', icon: <BookOpen size={18} /> },
    { id: 'review', label: 'Đến hạn', icon: <Clock3 size={18} /> },
  ] as const

  function openNavigation(id: typeof navItems[number]['id']) {
    if (id === 'cards') openCards(activeLesson)
    else if (id === 'review') void startReview()
    else navigate(id)
  }

  let content: React.ReactNode

  if (waiting) {
    content = <div className="state-panel" role="status"><span className="loading-mark" /><p>Đang mở bài học…</p></div>
  } else if (screen === 'home') {
    content = (
      <>
        {requestedId && !requested && <StorageNotice text="Bài trong liên kết hiện chưa mở. Bạn có thể chọn một bài khác bên dưới." />}
        <section className="welcome-panel">
          <div className="welcome-copy">
            <span className="welcome-tag"><Sparkles size={15} /> Học qua tình huống công việc</span>
            <h1>Nhớ từ lâu hơn khi hiểu đúng ngữ cảnh.</h1>
            <p>Thử 5 câu điền từ, xem lời giải cho từng lựa chọn rồi ôn lại bằng một câu mới.</p>
            {activeLesson && (
              <button type="button" className="button button-primary welcome-practice" disabled={practiceBusy} onClick={() => startPractice(activeLesson)}>
                {practiceBusy ? 'Đang mở…' : 'Làm 5 câu · Bài ' + activeLesson.id} <ArrowRight size={16} />
              </button>
            )}
            <div className="welcome-meta"><span><Check size={15} /> Không cần tài khoản</span>{draft && <span className="draft-chip">Bản thử nội bộ</span>}<Link href="/huong-dan">Cách học</Link></div>
          </div>
          <div className="welcome-visual"><WorkplaceIllustration /></div>
        </section>

        {storageError && <StorageNotice text={storageError} />}

        {analytics && <ConsentSettings enabled compact />}
        <section className="progress-overview" aria-labelledby="progress-title">
          <div className="section-heading section-heading-tight">
            <div><span className="eyebrow">TIẾN ĐỘ TRÊN THIẾT BỊ NÀY</span><h2 id="progress-title">Hành trình của bạn</h2></div>
            {storageState === 'ready' && <span className="local-save-badge"><ShieldCheck size={15} /> Chỉ lưu trên máy</span>}
          </div>
          {storageState === 'loading' ? <p className="muted-line">Đang kiểm tra sổ học trên trình duyệt…</p> : (
            <div className="progress-metrics">
              <div><strong>{storageState === 'ready' ? completedSessions : '—'}</strong><span>bài đã làm đủ 5 câu</span></div>
              <div><strong>{storageState === 'ready' ? localData.notebook.length : '—'}</strong><span>nghĩa trong sổ học</span></div>
              <div><strong>{storageState === 'ready' ? dueEntries.length : '—'}</strong><span>đến hạn hôm nay</span></div>
            </div>
          )}
        </section>

        <section className="lesson-section" aria-labelledby="lessons-title">
          <div className="section-heading">
            <div><span className="eyebrow">BÀI HỌC ĐANG MỞ</span><h2 id="lessons-title">Chọn chủ đề để bắt đầu</h2></div>
            <span className="section-count">{lessons.length} bài</span>
          </div>
          <div className="lesson-grid">
            {lessons.map((lesson, index) => (
              <article className="lesson-card" key={lesson.id}>
                <div className="lesson-card-top">
                  <span className={'lesson-icon lesson-icon-' + lesson.id}>{lessonIcon(lesson.id)}</span>
                  <span className="lesson-number">BÀI {lesson.id}</span>
                  {draft && <span className="lesson-status">Nháp · cần duyệt</span>}
                </div>
                <h3><Link prefetch={false} href={'/bai/' + lesson.id}>{lesson.title} <ArrowRight size={16} aria-hidden="true" /></Link></h3>
                <p>{topics[lesson.id].description}</p>
                <div className="lesson-facts"><span>{lesson.cards.length} thẻ từ</span><span>5 câu Part 5</span><span>Ôn bằng câu mới</span></div>
                <div className="lesson-card-actions">
                  <button className="button button-primary" type="button" onClick={() => startPractice(lesson)} disabled={practiceBusy}>
                    {practiceBusy && activeLessonId === lesson.id ? 'Đang mở…' : 'Bắt đầu 5 câu'} <ArrowRight size={16} />
                  </button>
                  <button className="button button-text" type="button" onClick={() => openCards(lesson)}><BookOpen size={16} /> Xem thẻ</button>
                </div>
                {index === 0 && <span className="lesson-callout">Bắt đầu tại đây</span>}
              </article>
            ))}
          </div>
          {actionError && <p className="inline-error home-action-error" role="alert">{actionError}</p>}
        </section>

        <p className="attribution">Từ vựng chuyển thể từ TOEIC® Service List 1.2 và Scenewords · <Link href="/huong-dan#nguon">Nguồn và giấy phép CC BY-SA 4.0</Link>. TOEIC® là nhãn hiệu đã đăng ký của ETS. ETS không bảo trợ hay phê duyệt sản phẩm này.</p>
      </>
    )
  } else if (screen === 'lesson' && activeLesson) {
    content = (
      <section className="lesson-detail content-narrow">
        <button className="back-link" type="button" onClick={() => navigate('home')}><ArrowLeft size={17} /> Tất cả bài học</button>
        <div className="detail-label-row"><span className="lesson-icon lesson-icon-large">{lessonIcon(activeLesson.id)}</span><span className="lesson-number">BÀI {activeLesson.id}</span>{draft && <span className="lesson-status">Bản nháp cần duyệt</span>}</div>
        <h1>{activeLesson.title}</h1>
        <p className="detail-intro">{topics[activeLesson.id].description}</p>
        <div className="detail-stats"><div><strong>{activeLesson.cards.length}</strong><span>thẻ từ và ví dụ</span></div><div><strong>5</strong><span>câu điền từ A</span></div><div><strong>1 ngày</strong><span>mốc ôn đầu tiên</span></div></div>
        <div className="lesson-start-panel">
          <h2>Học theo cách bạn muốn</h2>
          <p>Thẻ học giúp làm quen từ trước. Bài luyện kiểm tra cách dùng từ trong câu.</p>
          <div className="start-choice-grid">
            <button className="start-choice start-choice-featured" type="button" onClick={() => startPractice(activeLesson)} disabled={practiceBusy}>
              <span className="choice-icon"><Sparkles size={20} /></span><span className="choice-copy"><strong>Làm 5 câu luyện</strong><small>Chấm sau khi nộp, giải thích từng phương án</small></span><ArrowRight size={18} />
            </button>
            <button className="start-choice" type="button" onClick={() => openCards(activeLesson)}>
              <span className="choice-icon"><Layers size={20} /></span><span className="choice-copy"><strong>Xem {activeLesson.cards.length} thẻ từ</strong><small>Lật thẻ để xem nghĩa và ví dụ</small></span><ArrowRight size={18} />
            </button>
          </div>
          {actionError && <p className="inline-error" role="alert">{actionError}</p>}
          <p className="local-privacy"><ShieldCheck size={16} /> Bạn có thể học không cần đăng nhập. Lịch ôn chỉ có trên trình duyệt này.</p>
        </div>
        {storageError && <StorageNotice text={storageError} />}
      </section>
    )
  } else if (screen === 'cards' && activeLesson) {
    const card = activeLesson.cards[cardIndex]
    content = card ? (
      <section className="flashcards-view content-narrow">
        <button className="back-link" type="button" onClick={() => navigate('lesson')}><ArrowLeft size={17} /> Quay lại bài học</button>
        <div className="flashcards-heading"><div><span className="eyebrow">THẺ TỪ · BÀI {activeLesson.id}</span><h1>{activeLesson.title}</h1></div><span className="question-count">{cardIndex + 1} / {activeLesson.cards.length}</span></div>
        <div className="flashcard-progress" role="progressbar" aria-label="Tiến độ thẻ từ" aria-valuemin={0} aria-valuemax={activeLesson.cards.length} aria-valuenow={cardIndex + 1}><span style={{ width: String(((cardIndex + 1) / activeLesson.cards.length) * 100) + '%' }} /></div>
        <button className={'flashcard' + (cardFlipped ? ' flashcard-back' : '')} type="button" aria-pressed={cardFlipped} onClick={() => setCardFlipped(value => !value)} aria-label={cardFlipped ? 'Thẻ đã lật. Bấm để xem mặt trước.' : 'Bấm để lật thẻ và xem nghĩa'}>
          {!cardFlipped ? (
            <span className="flashcard-front"><span className="flashcard-label">TỪ VỰNG</span><strong>{card.word}</strong><span className="part-of-speech">{card.partOfSpeech}</span><span className="flashcard-prompt">Chạm để lật thẻ <RotateCcw size={15} /></span></span>
          ) : (
            <span className="flashcard-back-copy"><span className="flashcard-label">NGHĨA TIẾNG VIỆT</span><strong>{card.meaningVi}</strong><span className="collocation-line">{card.collocation}</span><span className="example-en">{card.exampleEn}</span><span className="example-vi">{card.exampleVi}</span></span>
          )}
        </button>
        <div className="flashcard-actions">
          <button className="button button-secondary" type="button" onClick={() => { setCardIndex(index => Math.max(0, index - 1)); setCardFlipped(false) }} disabled={cardIndex === 0}><ChevronLeft size={17} /> Trước</button>
          <button className="button button-secondary" type="button" onClick={() => { setCardIndex(index => Math.min(activeLesson.cards.length - 1, index + 1)); setCardFlipped(false) }} disabled={cardIndex === activeLesson.cards.length - 1}>Tiếp theo <ChevronRight size={17} /></button>
        </div>
        <IssueForm key={card.id} analytics={analytics} content={{ lessonId: activeLesson.id, version: activeLesson.version, cardId: card.id }} />
        {actionError && <p role="alert" className="inline-error">{actionError}</p>}
        <button className="button button-primary cards-practice-cta" type="button" onClick={() => startPractice(activeLesson)} disabled={practiceBusy}>Làm 5 câu luyện <ArrowRight size={16} /></button>
      </section>
    ) : <section className="state-panel"><p>Bài học này chưa có thẻ từ.</p></section>
  } else if (screen === 'practice' && activeQuestion) {
    content = (
      <section className="practice-view content-narrow">
        <button className="back-link" type="button" onClick={() => navigate('lesson')}><ArrowLeft size={17} /> {activeLesson?.title ?? 'Bài học'}</button>
        <p className="storage-caption"><ShieldCheck size={16} /> Tiến độ chỉ lưu trên trình duyệt này. Đổi máy hoặc xóa dữ liệu trình duyệt có thể làm mất sổ học. Bạn có thể xóa tiến độ trong Sổ lỗi.</p>
        {storageError && <StorageNotice text={storageError} />}
        <QuestionPanel
          key={activeQuestion.id}
          sessionId={practiceSessionId}
          lesson={activeLesson}
          analytics={analytics}
          question={activeQuestion}
          number={practiceIndex + 1}
          total={practiceQuestions.length}
          selectedIndex={practiceSelection}
          onSelect={setPracticeSelection}
          guessed={practiceGuessed}
          onGuessed={setPracticeGuessed}
          onSubmit={submitPractice}
          submitting={practiceBusy}
          result={practiceResult}
          error={actionError}
          onRetry={submitPractice}
          onNext={nextPracticeQuestion}
          isLast={practiceIndex === practiceQuestions.length - 1}
          mode="practice"
        />
      </section>
    )
  } else if (screen === 'summary') {
    const correctCount = practiceResults.filter(item => item.correct).length
    const needsReview = practiceResults.filter(item => !item.correct || item.guessed)
    const nextLesson = lessons.length > 1 ? lessons[(lessons.findIndex(lesson => lesson.id === activeLessonId) + 1) % lessons.length] : null
    // A card can already have a due date from an older practice session.
    const savedCards = new Set(localData.attempts
      .filter(attempt => attempt.sessionId === practiceSessionId && (!attempt.correct || attempt.guessed))
      .map(attempt => attempt.cardId))
    const dates = localData.notebook.flatMap(entry =>
      savedCards.has(entry.cardId) && entry.dueOn ? [entry.dueOn] : []
    ).sort()
    const nextDate = dates[0]
    const unconfirmed = needsReview.length - dates.length
    content = (
      <section className="summary-view content-narrow">
        <div className="summary-icon"><CheckCircle2 size={31} /></div>
        <span className="eyebrow">HOÀN THÀNH BÀI {activeLessonId}</span>
        <h1>Bạn đã hoàn thành 5 câu.</h1>
        <p className="summary-intro">Kết quả của riêng phiên này, được chấm theo đáp án của bài học.</p>
        <div className="score-panel"><strong>{correctCount}<span> / 5</span></strong><span>câu trả lời đúng</span></div>
        {nextDate && (
          <div className="summary-review-note"><Clock3 size={19} /><p><strong>{dates.length} nghĩa đã vào sổ ôn.</strong><br />Lần ôn tiếp theo vào ngày <time dateTime={nextDate}>{localDateLabel(nextDate)}</time> bằng câu B.</p></div>
        )}
        {unconfirmed > 0 && <StorageNotice text={'Chưa xác nhận được lịch ôn cho ' + unconfirmed + ' nghĩa trong bài này.'} />}
        {needsReview.length === 0 && (
          <div className="summary-clean-note"><Check size={18} /><p>Không có câu sai hoặc được đánh dấu đoán trong phiên này, nên không tạo lịch ôn.</p></div>
        )}
        <div className="summary-actions">
          {nextDate && <button className="button button-primary" type="button" onClick={() => navigate('notebook')}>Mở sổ lỗi <ArrowRight size={16} /></button>}
          {needsReview.length === 0 && nextLesson && <button className="button button-primary" type="button" disabled={practiceBusy} onClick={() => startPractice(nextLesson)}>Bài tiếp theo · {nextLesson.title} <ArrowRight size={16} /></button>}
          <button className={nextDate || (needsReview.length === 0 && nextLesson) ? 'button button-secondary' : 'button button-primary'} type="button" disabled={practiceBusy} onClick={() => startPractice(activeLesson)}>Làm lại bài này <RotateCcw size={16} /></button>
          <ShareButton lessonId={activeLessonId} origin={origin} />
          <button className="button button-text" type="button" onClick={() => navigate('home')}>Về trang chủ</button>
        </div>
        {actionError && <p role="alert" className="inline-error">{actionError}</p>}
        <div className="summary-answer-list">
          <h2>Xem lại câu trả lời</h2>
          {practiceResults.map((item, index) => (
            <div className="summary-answer-row" key={item.question.id}>
              <span className={item.correct ? 'summary-answer-mark is-right' : 'summary-answer-mark is-wrong'}>{item.correct ? <Check size={16} /> : <X size={16} />}</span>
              <span><strong>Câu {index + 1}</strong><small>{item.question.options[item.selectedIndex]}{item.guessed ? ' · đã đánh dấu đoán' : ''}</small></span>
              <span className="summary-answer-state">{item.correct ? 'Đúng' : 'Ôn lại'}</span>
            </div>
          ))}
        </div>
        {storageError && !unconfirmed && <StorageNotice text={storageError} />}
      </section>
    )
  } else if (screen === 'notebook') {
    const cardsById = new Map<string, { lesson: Lesson; card: Card }>()
    for (const entry of localData.notebook) {
      const found = findCard(lessons, entry.cardId)
      if (found) cardsById.set(entry.cardId, found)
    }
    content = (
      <section className="notebook-view content-wide">
        <div className="page-heading-row"><div><span className="eyebrow">TIẾN ĐỘ TRÊN THIẾT BỊ</span><h1>Sổ học của bạn</h1><p className="page-lead">Những nghĩa bạn trả lời sai hoặc đánh dấu đoán sẽ ở đây cho lần ôn tiếp theo.</p></div>
          <button className="button button-danger-quiet" type="button" onClick={clearProgress} disabled={localData.attempts.length === 0 && localData.notebook.length === 0}><Trash2 size={16} /> Xóa tiến độ</button>
        </div>
        <p className="storage-caption"><ShieldCheck size={16} /> Lịch ôn và sổ lỗi chỉ nằm trong bộ nhớ của trình duyệt này. Xóa dữ liệu trình duyệt có thể làm mất tiến độ.</p>
        {storageError && <StorageNotice text={storageError} />}
        {storageState === 'loading' ? <div className="state-panel"><p>Đang đọc sổ học…</p></div> : localData.notebook.length === 0 ? (
          <div className="empty-panel"><span className="empty-icon"><BookOpen size={24} /></span><h2>Sổ học đang trống</h2><p>Chỉ câu sai hoặc câu được đánh dấu đoán mới được lưu vào đây.</p><button className="button button-primary" type="button" onClick={() => navigate('home')}>Chọn bài học <ArrowRight size={16} /></button></div>
        ) : (
          <div className="notebook-list">
            {localData.notebook.map(entry => {
              const found = cardsById.get(entry.cardId)
              const availability = reviewAvailability(entry, lessons, draft)
              if (!found || availability === 'hidden') return (
                <article className="notebook-entry" key={entry.cardId}>
                  <p>Bài {entry.lessonId} đang tạm ẩn. Lịch ôn vẫn được giữ trên máy.</p>
                </article>
              )
              if (availability === 'outdated' && entry.status === 'due') return (
                <article className="notebook-entry" key={entry.cardId}>
                  <div><h2>{found.card.word}</h2><p>Lịch ôn thuộc phiên bản cũ hoặc chưa có mã hẹn phù hợp. Làm lại bài và đánh dấu đoán ở từ cần ôn để đặt lịch mới.</p></div>
                  <button type="button" className="button button-secondary" disabled={practiceBusy} onClick={() => startPractice(found.lesson)}>Làm lại bài {entry.lessonId}</button>
                </article>
              )
              const isDue = entry.status === 'due' && Boolean(entry.dueOn && entry.dueOn <= today)
              return (
                <article className="notebook-entry" key={entry.cardId}>
                  <div className="notebook-entry-main"><div className="notebook-entry-top"><span className="lesson-number">BÀI {entry.lessonId}</span><span className={isDue ? 'due-pill' : entry.status === 'learned' ? 'learned-pill' : 'scheduled-pill'}>{entry.status === 'learned' ? 'Đã học' : isDue ? 'Đến hạn' : 'Ôn ngày ' + localDateLabel(entry.dueOn)}</span></div><h2>{found.card.word}<small>{found.card.partOfSpeech}</small></h2><p>{found.card.meaningVi}</p><div className="notebook-reasons">{entry.wrongAtLeastOnce && <span>Có câu trả lời sai</span>}{entry.guessedAtLeastOnce && <span>Có câu đánh dấu đoán</span>}</div></div>
                  <div className="notebook-entry-side"><span className="review-step">Nhịp {entry.intervalDays} ngày</span><span className="muted-line">{found.lesson.title}</span></div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    )
  } else if (screen === 'review') {
    const hasQueue = reviewQueue.length > 0
    content = (
      <section className="review-view content-narrow">
        <button className="back-link" type="button" onClick={() => navigate('home')}><ArrowLeft size={17} /> Trang chủ</button>
        <div className="review-heading"><span className="eyebrow">ÔN TẬP CÂU B</span><h1>Ôn những từ đã đến hạn.</h1><p>Câu mới giúp bạn thử lại cùng nghĩa trong một ngữ cảnh khác.</p></div>
        {storageError && <StorageNotice text={storageError} />}
        {unavailableCount > 0 && <p className="storage-caption">Có {unavailableCount} lịch ôn của bài tạm ẩn hoặc cần cập nhật. Xem Sổ lỗi để biết thêm.</p>}
        {reviewLoading ? <div className="state-panel" role="status"><span className="loading-mark" /><p>Đang tải câu ôn…</p></div> : !hasQueue && dueEntries.length > 0 ? (
          <div className="empty-panel">
            <h2>Bạn có {dueEntries.length} thẻ đến hạn</h2>
            <button className="button button-primary" type="button" onClick={startReview}>Bắt đầu ôn <ArrowRight size={16} /></button>
          </div>
        ) : !hasQueue ? (
          <div className="empty-panel"><span className="empty-icon"><Clock3 size={24} /></span><h2>Chưa có thẻ đến hạn</h2><p>Khi bạn sai hoặc đánh dấu đoán, câu ôn mới sẽ xuất hiện theo lịch 1, 3 và 7 ngày.</p><button className="button button-primary" type="button" onClick={() => navigate('home')}>Chọn bài học <ArrowRight size={16} /></button></div>
        ) : reviewQuestion && reviewLesson ? (
          <>
            {currentReviewCard && <div className="review-word-context"><span>TỪ ĐANG ÔN</span><strong>{currentReviewCard.card.word}</strong><small>{currentReviewCard.card.meaningVi} · {currentReviewCard.card.partOfSpeech}</small></div>}
            <QuestionPanel
              key={reviewQuestion.id}
              sessionId={reviewSessionId}
              lesson={reviewLesson}
              analytics={analytics}
              question={reviewQuestion}
              number={reviewPosition + 1}
              total={reviewQueue.length}
              selectedIndex={reviewSelection}
              onSelect={setReviewSelection}
              guessed={reviewGuessed}
              onGuessed={setReviewGuessed}
              onSubmit={submitReview}
              submitting={reviewBusy}
              result={reviewResult}
              error={actionError}
              onRetry={submitReview}
              onNext={nextReviewQuestion}
              isLast={reviewPosition === reviewQueue.length - 1}
              mode="review"
            />
          </>
        ) : actionError ? (
          <div className="inline-error" role="alert">
            <p>{actionError}</p>
            {reviewUnavailable && <p>Lịch cũ vẫn được giữ. Nếu bài đã đổi, hãy luyện lại và đánh dấu đoán để nhận lịch mới.</p>}
            <button className="button button-secondary" type="button" onClick={() => loadReviewQuestion(reviewQueue, reviewPosition)}>Thử tải lại</button>
            {reviewPosition + 1 < reviewQueue.length && <button className="button button-secondary" type="button" onClick={nextReviewQuestion}>Bỏ qua câu này</button>}
          </div>
        ) : null}
      </section>
    )
  } else if (screen === 'review-done') {
    const correctCount = reviewResults.filter(item => item.correct && !item.guessed).length
    const savedCount = localData.attempts.filter(attempt => attempt.sessionId === reviewSessionId).length
    content = (
      <section className="summary-view content-narrow review-finished">
        <div className="summary-icon"><CheckCircle2 size={31} /></div><span className="eyebrow">HOÀN TẤT LƯỢT ÔN</span><h1>Đã ôn xong {reviewResults.length} từ.</h1>
        <p className="summary-intro">Bạn có {correctCount} câu đúng không đoán, đủ điều kiện qua mốc ôn hiện tại. Câu sai hoặc đánh dấu đoán cần ôn lại sau 1 ngày.</p>
        {savedCount < reviewResults.length && !storageError && <StorageNotice text="Chưa xác nhận được toàn bộ lịch ôn trong lượt này." />}
        <div className="summary-actions"><button className="button button-primary" type="button" onClick={() => navigate('notebook')}>Xem sổ học <ArrowRight size={16} /></button><button className="button button-secondary" type="button" onClick={() => navigate('home')}>Về trang chủ</button></div>
        {storageError && <StorageNotice text={storageError} />}
      </section>
    )
  } else {
    content = <section className="state-panel"><p>Chọn một bài học để bắt đầu.</p><button type="button" className="button button-primary" onClick={() => navigate('home')}>Về trang chủ</button></section>
  }

  return (
    <div className="study-app">
      <a className="skip-link" href="#main-content">Bỏ qua điều hướng</a>
      <header className="app-header">
        <button className="brand-mark" type="button" onClick={() => navigate('home')} aria-label="Về trang chủ">
          <span className="brand-icon"><BookOpen size={21} /></span><span className="brand-wordmark"><strong>Chạm Từ</strong><small>Học tiếng Anh qua ngữ cảnh</small></span>
        </button>
        <nav className="desktop-nav" aria-label="Điều hướng chính">
          {navItems.map(item => <button key={item.id} type="button" className={screen === item.id || (item.id === 'home' && screen === 'lesson') ? 'nav-link is-active' : 'nav-link'} onClick={() => openNavigation(item.id)}>{item.icon}<span>{item.label}</span>{item.id === 'review' && dueEntries.length > 0 && <span className="nav-count">{dueEntries.length}</span>}</button>)}
        </nav>
        {draft ? <span className="header-beta"><span /> Bản thử nội bộ</span> : <Link className="guide-link" href="/huong-dan">Hướng dẫn</Link>}
      </header>

      {toast && <div className={'toast-message toast-' + toast.kind} role="status"><CheckCircle2 size={18} />{toast.text}<button type="button" onClick={() => setToast(null)} aria-label="Đóng thông báo"><X size={16} /></button></div>}

      <main ref={mainRef} id="main-content" className="app-main" tabIndex={-1}>
        {content}
      </main>

      <Footer ankiEnabled={ankiEnabled} />

      <nav className="mobile-nav" aria-label="Điều hướng chính">
        {navItems.map(item => <button key={item.id} type="button" className={screen === item.id || (item.id === 'home' && screen === 'lesson') ? 'mobile-nav-item is-active' : 'mobile-nav-item'} onClick={() => openNavigation(item.id)} aria-current={screen === item.id ? 'page' : undefined}>{item.icon}<span>{item.label}</span>{item.id === 'review' && dueEntries.length > 0 && <span className="mobile-nav-count">{dueEntries.length}</span>}</button>)}
      </nav>
    </div>
  )
}

function StorageNotice({ text }: { text: string }) {
  return <div className="storage-notice" role="status"><TriangleAlert size={18} /><p>{text}</p></div>
}
