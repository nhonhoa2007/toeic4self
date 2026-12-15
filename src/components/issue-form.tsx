'use client'

import { Flag } from 'lucide-react'
import { useRef, useState } from 'react'
import { issueTypes, type ContentRef, type IssueType } from '@/lib/participation'
import { reportIssue, track } from '@/lib/participation-client'
import { makeSessionId } from '@/lib/study/session'

const labels: Record<IssueType, string> = {
  answer: 'Đáp án', translation: 'Bản dịch', explanation: 'Lời giải', typo: 'Lỗi chính tả',
  technical: 'Sự cố kỹ thuật', other: 'Khác',
}

export function IssueForm({ content, sessionId, analytics }: { content: ContentRef; sessionId?: string; analytics: boolean }) {
  const [type, setType] = useState<IssueType>(content.questionId ? 'answer' : 'translation')
  const [state, setState] = useState<'idle' | 'busy' | 'error' | 'sent'>('idle')
  const request = useRef<string | null>(null)

  async function submit() {
    setState('busy')
    request.current ??= makeSessionId()
    try {
      await reportIssue({ ...content, requestId: request.current, type })
      setState('sent')
      if (analytics) track({ name: 'issue_reported', ...content, sessionId: sessionId ?? makeSessionId() })
    } catch {
      setState('error')
    }
  }

  return (
    <details className="issue-form">
      <summary><Flag size={15} /> Báo lỗi {content.questionId ? 'câu hỏi' : 'thẻ'}</summary>
      {state === 'sent' ? <p role="status">Đã gửi báo lỗi. Cảm ơn bạn!</p> : (
        <>
          <p>Chỉ gửi loại lỗi, mã yêu cầu và mã nội dung kèm phiên bản {content.version}. Không cần email.</p>
          <label>Loại lỗi
            <select value={type} disabled={state === 'busy'} onChange={event => {
              request.current = null
              setState('idle')
              setType(event.target.value as IssueType)
            }}>
              {issueTypes.map(item => <option key={item} value={item}>{labels[item]}</option>)}
            </select>
          </label>
          <button type="button" className="button button-secondary" onClick={submit} disabled={state === 'busy'}>
            {state === 'busy' ? 'Đang gửi…' : state === 'error' ? 'Gửi lại báo lỗi' : 'Gửi báo lỗi'}
          </button>
          {state === 'error' && <p role="alert">Chưa gửi được. Bạn có thể thử lại hoặc dùng mục Liên hệ.</p>}
        </>
      )}
    </details>
  )
}
