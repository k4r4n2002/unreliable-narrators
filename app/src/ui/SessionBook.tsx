import { useStore } from '../state/store'
import { db } from '../data/db'
import { useDb, paths, monthKey, monthLabel, logActivity, type SessionState } from '../data/club'
import { Book, Cover } from './Book'
import { now } from '../data/clock'

/** The month's journal. For now: the session candle. The session flow is the next milestone. */
export function SessionBook() {
  const me = useStore((s) => s.me)!
  const month = monthKey()
  const session = useDb<SessionState>(paths.session(month))
  const lit = !!session?.open

  const light = () => {
    db.set(paths.session(month), { open: true, openedBy: me, openedAt: now() })
    logActivity(me, 'session', `lit the candle. The ${monthLabel(month)} session is open`)
  }
  const snuff = () => db.update(paths.session(month), { open: false })

  const pages = [
    <div key="a" className="pg pg-title">
      <div className="eyebrow">The Session</div>
      <h1>{monthLabel(month)}</h1>
      <div className="fleuron">❦</div>
      <p className="lede center">
        Light the candle when you sit down together.
        <br />
        It unseals both emoji reviews.
      </p>
      <div className={`candle${lit ? ' lit' : ''}`}>
        <div className="flame" />
        <div className="wick" />
        <div className="wax" />
      </div>
      <div className="center" data-noswipe>
        {lit ? (
          <button className="ink-btn" onClick={snuff}>
            Snuff it out
          </button>
        ) : (
          <button className="ink-btn primary" onClick={light}>
            Light the candle
          </button>
        )}
      </div>
    </div>,
    <div key="b" className="pg">
      <h2>At the bindery</h2>
      <p className="lede">The rest of this journal is being bound:</p>
      <ol className="toc">
        <li>
          <b>The Pitch</b>
          <span>five minutes to sell it</span>
        </li>
        <li>
          <b>The Deep Dive</b>
          <span>the moment, the character, the ending</span>
        </li>
        <li>
          <b>Cast Your Book</b>
          <span>who plays whom</span>
        </li>
        <li>
          <b>The Jury Vote</b>
          <span>Acquitted · Hung Jury · Dismissed</span>
        </li>
        <li>
          <b>The Worst Character Competition</b>
          <span>tally on the inside back cover</span>
        </li>
      </ol>
    </div>,
  ]

  return (
    <Book
      cover={<Cover kind="journal" color="#4a2a1a" title="The Session" sub={monthLabel(month)} />}
      pages={pages}
      onClose={() => useStore.getState().close()}
    />
  )
}
