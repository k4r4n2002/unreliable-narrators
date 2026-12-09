import { useEffect } from 'react'
import { useStore, READERS, NAMES } from '../state/store'
import { STATIONS } from '../world/stations'
import { Nametags } from '../world/tags'

export function Hud() {
  const phase = useStore((s) => s.phase)
  const me = useStore((s) => s.me)
  const focus = useStore((s) => s.focus)
  const overlay = useStore((s) => s.overlay)
  const toast = useStore((s) => s.toast)
  const others = useStore((s) => s.others)
  const night = useStore((s) => s.night)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => useStore.setState({ toast: null }), 2700)
    return () => clearTimeout(t)
  }, [toast])

  const st = focus ? STATIONS[focus] : null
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
        <button className="hud-btn back" aria-label="Back to the room" onClick={() => useStore.getState().focusStation(null)}>
          ←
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
        </div>
      )}
      {inLibrary && me && !focus && <div className="hint wander-hint">Tap a shelf to wander over</div>}
      {toast && (
        <div className="toast" key={toast.at}>
          {toast.text}
        </div>
      )}
    </div>
  )
}
