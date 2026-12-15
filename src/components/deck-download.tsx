'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
import { track } from '@/lib/participation-client'
import { makeSessionId } from '@/lib/study/session'

export function DeckDownload({ analytics }: { analytics: boolean }) {
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle')
  async function download() {
    setState('busy')
    try {
      const response = await fetch('/api/deck', { cache: 'no-store', redirect: 'error' })
      if (!response.ok) throw new Error()
      const data = await response.blob()
      if (!data.size) throw new Error()
      const link = document.createElement('a')
      link.href = URL.createObjectURL(data)
      link.download = 'cham-tu.tsv'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 60000)
      setState('idle')
      if (analytics) track({ name: 'deck_downloaded', sessionId: makeSessionId() })
    } catch {
      setState('error')
    }
  }
  return (
    <>
      <button className="button button-primary" type="button" disabled={state === 'busy'} onClick={download}>
        <Download size={16} /> {state === 'busy' ? 'Đang tải…' : 'Tải thẻ Anki (.tsv)'}
      </button>
      {state === 'error' && <p role="alert">Chưa tải được tệp. Kiểm tra mạng hoặc tải lại trang để xem bản đang mở.</p>}
    </>
  )
}
