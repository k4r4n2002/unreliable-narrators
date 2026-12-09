import { useEffect } from 'react'
import { useStore } from '../state/store'
import { PinPad } from './PinPad'
import { CurrentReadBook } from './CurrentReadBook'
import { SessionBook } from './SessionBook'
import { NoteCard } from './NoteCard'
import { ActivityDrawer } from './ActivityDrawer'

export function Overlays() {
  const overlay = useStore((s) => s.overlay)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const s = useStore.getState()
      if (s.overlay) s.close()
      else if (s.focus) s.focusStation(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!overlay) return null
  switch (overlay.kind) {
    case 'pin':
      return <PinPad who={overlay.who} />
    case 'currentRead':
      return <CurrentReadBook owner={overlay.owner} />
    case 'session':
      return <SessionBook />
    case 'note':
      return <NoteCard station={overlay.station} />
    case 'activity':
      return <ActivityDrawer />
  }
}
