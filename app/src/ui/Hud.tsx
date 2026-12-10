import { useEffect } from 'react'
import { useStore, READERS, NAMES } from '../state/store'
import { STATIONS } from '../world/stations'
import { Nametags } from '../world/tags'

const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

/** A little arched doorway, for the "back to the entrance" button. */
const DoorIcon = () => (
  <svg width="20" height="22" viewBox="0 0 20 22" aria-hidden>
    <path d="M3 21V9a7 7 0 0 1 14 0v12" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M1 21h18" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="12.6" cy="14" r="1.1" fill="currentColor" />
  </svg>
)

export function Hud() {
  const phase = useStore((s) => s.phase)
  const me = useStore((s) => s.me)
  const focus = useStore((s) => s.focus)
  const overlay = useStore((s) => s.overlay)
  const toast = useStore((s) => s.toast)
  const others = useStore((s) => s.others)
  const night = useStore((s) => s.night)
  const hovered = useStore((s) => s.hovered)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => useStore.setState({ toast: null }), 2700)
    return () => clearTimeout(t)
  }, [toast])

  const st = focus ? STATIONS[focus] : null
  // on a laptop, hovering a shelf names it (the brass labels are small from across the room)
  const hv = hovered && !focus && !touch ? STATIONS[hovered] : null
  const inLibrary = phase === 'library' && !overlay

  return (
    <div className="hud">
      <Nametags />
      {phase === 'exterior' && <div className="hint enter-hint">Tap the door to enter</div>}
      {inLibrary && !me && (
        <div className="hint choose-hint">
          <em>Two chairs by the fire.</em> Choose yours.
        </div>
      )}
      {inLibrary && focus && (
        <button className="hud-btn back" aria-label="Back to the room" title="Back to the room" onClick={() => useStore.getState().focusStation(null)}>
          ←
        </button>
      )}
      {inLibrary && !focus && (
        <button className="hud-btn back entrance" aria-label="Back to the entrance" title="Back to the entrance" onClick={() => useStore.getState().leave()}>
          <DoorIcon />
        </button>
      )}
      <div className="top-right">
        {me &&
          READERS.map((r) => {
            const on = r === me || !!others[r]
            return (
              <div key={r} className={`medallion${on ? ' on' : ''}`} title={on ? `${NAMES[r]} is here` : `${NAMES[r]} is away`}>
                <i />
                {NAMES[r]}
              </div>
            )
          })}
        {!overlay && phase !== 'entering' && (
          <button className="hud-btn small" onClick={() => useStore.getState().open({ kind: 'help' })} aria-label="How the library works" title="How the library works">
            ?
          </button>
        )}
        {!overlay && (
          <button
            className="hud-btn small sky-toggle"
            onClick={() => useStore.getState().setNight(!night)}
            aria-label={night ? 'Switch to day' : 'Switch to night'}
            title={night ? 'Switch to day' : 'Switch to night'}
          >
            {night ? '☾' : '☀'}
          </button>
        )}
      </div>
      {inLibrary && st && !st.id.startsWith('chair-') && (
        <div className="station-plaque" key={st.id}>
          <div className="sp-title">{st.label}</div>
          {st.hint && <div className="sp-hint">{st.hint}</div>}
          <div className="sp-keys">{touch ? '← to step back' : 'Esc to step back'}</div>
        </div>
      )}
      {inLibrary && hv && (
        <div className="station-plaque hover-plaque" key={`hover-${hv.id}`}>
          <div className="sp-title">{hv.label}</div>
          <div className="sp-hint">{me ? 'Click to walk over' : hv.id.startsWith('chair-') ? 'Click to sit down' : 'Take a seat first'}</div>
        </div>
      )}
      {inLibrary && me && !focus && !hv && (
        <div className="hint wander-hint">
          Tap a shelf to wander over{touch ? ' · swipe to look around' : ' · Esc for the entrance'}
        </div>
      )}
      {toast && (
        <div className="toast" key={toast.at}>
          {toast.text}
        </div>
      )}
    </div>
  )
}
