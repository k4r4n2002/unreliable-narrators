import { useStore } from '../state/store'
import { STATIONS, type StationId } from '../world/stations'

/** An index card tucked on a shelf that isn't finished yet, saying what will live there. */
export function NoteCard({ station }: { station: StationId }) {
  const st = STATIONS[station]
  const close = () => useStore.getState().close()
  return (
    <div className="overlay" onClick={close}>
      <div className="note-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={st.label}>
        <div className="nc-eyebrow">Still being built</div>
        <h2>{st.label}</h2>
        <p>{st.about}</p>
        <button className="ink-btn" onClick={close}>
          Back to the library
        </button>
      </div>
    </div>
  )
}
