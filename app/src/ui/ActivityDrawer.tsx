import { useEffect } from 'react'
import { useStore, NAMES } from '../state/store'
import { db } from '../data/db'
import { useDb, paths, timeAgo, type Activity } from '../data/club'
import { now } from '../data/clock'

/** The card catalogue drawer that slides out when you tap the reading lamp. */
export function ActivityDrawer() {
  const me = useStore((s) => s.me)!
  const activity = useDb<Record<string, Activity>>(paths.activity) ?? {}
  const items = Object.values(activity)
    .sort((a, b) => b.at - a.at)
    .slice(0, 50)
  const close = () => useStore.getState().close()

  useEffect(() => {
    db.set(paths.seen(me), now())
  }, [me])

  return (
    <div className="drawer-wrap" onClick={close}>
      <div className="drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Recent activity">
        <div className="drawer-front">
          <span className="brass-label">Recent Activity</span>
          <button className="hud-btn small" onClick={close} aria-label="Close the drawer">
            ×
          </button>
        </div>
        <div className="cards">
          {items.length ? (
            items.map((a, i) => (
              <div className={`index-card${a.who === me ? ' mine' : ''}`} key={i}>
                <div className="ic-who">{a.who === me ? 'You' : NAMES[a.who]}</div>
                <div className="ic-text">{a.text}</div>
                <div className="ic-when">{timeAgo(a.at)}</div>
              </div>
            ))
          ) : (
            <div className="index-card empty">Nothing yet. The lamp will glow when there’s something new.</div>
          )}
        </div>
      </div>
    </div>
  )
}
