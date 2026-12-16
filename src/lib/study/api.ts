import type { Answer, Question } from '@/lib/contracts'

export class StudyApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message)
    this.name = 'StudyApiError'
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, { cache: 'no-store', ...init })
  } catch {
    throw new StudyApiError('Không kết nối được. Hãy kiểm tra mạng rồi thử lại.')
  }
  const data = await response.json().catch(() => null) as T | { error?: string } | null
  if (!response.ok) {
    const message = data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
      ? data.error
      : 'Chưa thể tải dữ liệu. Vui lòng thử lại.'
    throw new StudyApiError(message, response.status)
  }
  if (data === null) throw new StudyApiError('Phản hồi không hợp lệ. Hãy thử tải lại trang.')
  return data as T
}

export const studyApi = {
  practice: (lessonId: string, signal?: AbortSignal) => requestJson<Question[]>('/api/practice?lessonId=' + encodeURIComponent(lessonId), { signal }),
  review: (cardId: string, reviewToken?: string) => requestJson<Question>('/api/review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cardId, reviewToken }),
  }),
  grade: (questionId: string, selectedIndex: number, guessed: boolean, version: number, reviewToken?: string) => requestJson<Answer>('/api/grade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ questionId, selectedIndex, guessed, version, reviewToken }),
  }),
}
