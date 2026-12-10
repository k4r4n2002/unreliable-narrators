import { useStore, type Reader } from './state/store'
import { STATIONS, type StationId } from './world/stations'
import { db } from './data/db'

/**
 * Local-development shortcuts (ignored in production builds):
 *   ?skip                 start inside the library
 *   ?me=khushi            sit down as Khushi (no PIN)
 *   ?focus=archive        jump to a station (add &settled to skip the walk)
 *   ?open=currentRead:khushi | session | activity | note:archive
 *   ?enter                tap the door automatically
 */
export function applyDevParams() {
  if (!import.meta.env.DEV) return
  ;(window as any).__db = db
  ;(window as any).__store = useStore
  ;(window as any).__firebaseCheck = () => import('./data/firebaseCheck').then((m) => m.firebaseCheck())
  const q = new URLSearchParams(location.search)
  if (q.has('skip') || q.has('me') || q.has('focus') || q.has('open')) useStore.setState({ phase: 'library' })
  const me = q.get('me')
  if (me === 'khushi' || me === 'karan') useStore.getState().login(me as Reader)
  const focus = q.get('focus')
  if (focus && focus in STATIONS) {
    useStore.getState().focusStation(focus as StationId)
    if (q.has('settled')) {
      const it = useStore.getState().myIntent
      if (it) useStore.setState({ myIntent: { ...it, startedAt: it.startedAt - 120_000 } })
    }
  }
  const open = q.get('open')
  if (open) {
    const [kind, arg] = open.split(':')
    const s = useStore.getState()
    if (kind === 'currentRead' && (arg === 'khushi' || arg === 'karan')) s.open({ kind, owner: arg })
    else if (kind === 'session') s.open({ kind })
    else if (kind === 'activity') s.open({ kind })
    else if (kind === 'help') s.open({ kind })
    else if (kind === 'note' && arg in STATIONS) s.open({ kind, station: arg as StationId })
    else if (kind === 'pin' && (arg === 'khushi' || arg === 'karan')) s.open({ kind, who: arg })
  }
  if (q.has('enter')) setTimeout(() => useStore.getState().enter(), 800)
  if (q.has('night')) useStore.getState().setNight(true)
  if (q.has('day')) useStore.getState().setNight(false)
}
