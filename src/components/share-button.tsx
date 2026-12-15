'use client'

import { Share2 } from 'lucide-react'
import { useState } from 'react'

export function ShareButton({ lessonId, origin }: { lessonId: string; origin?: string }) {
  const [message, setMessage] = useState('')
  async function share() {
    const url = new URL('/bai/' + lessonId, origin ?? window.location.origin).href
    setMessage('')
    try {
      if (navigator.share) await navigator.share({ title: 'Chạm Từ · Thử 5 câu Part 5', url })
      else {
        await navigator.clipboard.writeText(url)
        setMessage('Đã sao chép liên kết bài học.')
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      setMessage('Sao chép liên kết này để chia sẻ · ' + url)
    }
  }
  return (
    <>
      <button type="button" className="button button-secondary" onClick={share}><Share2 size={16} /> Chia sẻ bài</button>
      {message && <span className="share-message" role="status">{message}</span>}
    </>
  )
}
