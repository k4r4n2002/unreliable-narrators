import { useStore } from '../state/store'

const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

/** "How the library works": an index card, opened from the ? button (and once, the first time you sit). */
export function HelpCard() {
  const close = () => useStore.getState().close()
  return (
    <div className="overlay" onClick={close}>
      <div className="note-card help-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="How the library works">
        <div className="nc-eyebrow">A note from the librarian</div>
        <h2>How the library works</h2>
        <ul className="help-list">
          <li>
            <b>Tap the door</b> to go in. The <b>entrance</b> button at the top left brings you back out.
          </li>
          <li>
            <b>Tap your armchair</b> to sit down with your PIN. This device remembers you.
          </li>
          <li>
            <b>Tap a shelf</b> to walk over to it, then <b>tap a book</b> to open it.
          </li>
          <li>
            <b>{touch ? 'The ← button steps back' : 'Esc steps back'}</b>, one level at a time: from a book to its shelf,
            from a shelf to the room, from the room to the door.{touch ? '' : ' The ← button does the same.'}
          </li>
          <li>
            <b>{touch ? 'Swipe sideways' : 'Drag or scroll sideways'}</b> to look along a long shelf.
          </li>
          <li>
            <b>Turn pages</b> {touch ? 'with the arrows or a swipe' : 'with the arrows, a swipe or the ← → keys'}.
          </li>
          <li>
            <b>☀ / ☾</b> switches between day and night.
          </li>
          <li>
            <b>The reading lamp</b> in the corner glows when the other person has done something new. Tap it to see what.
          </li>
        </ul>
        <button className="ink-btn" onClick={close}>
          Got it
        </button>
      </div>
    </div>
  )
}
