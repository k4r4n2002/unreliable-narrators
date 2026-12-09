import { type ReactNode, useEffect, useRef, useState } from 'react'

/**
 * An open book with real page turns. On wide screens it's a two-page spread (left page is the
 * cover page, right is the content, as in the brief). On phones it's one page at a time.
 * Turn with the arrows, the keyboard, or a swipe.
 */

function useSingle() {
  const q = '(max-aspect-ratio: 1/1), (max-width: 760px)'
  const [single, setSingle] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setSingle(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return single
}

const End = () => (
  <div className="pg pg-end">
    <div className="fleuron">❦</div>
  </div>
)

export function Book({ cover, pages, onClose }: { cover: ReactNode; pages: ReactNode[]; onClose: () => void }) {
  const single = useSingle()
  const [i, setI] = useState(0)
  const [turn, setTurn] = useState<0 | 1 | -1>(0)
  const swipe = useRef<{ x: number; y: number } | null>(null)

  const seq: (ReactNode | null)[] = single ? [cover, ...pages] : [null, cover, ...pages]
  if (!single && seq.length % 2) seq.push(<End key="end" />)
  const count = single ? seq.length : seq.length / 2

  // switching between one page and a spread: keep roughly the same place
  const prevSingle = useRef(single)
  useEffect(() => {
    if (prevSingle.current === single) return
    prevSingle.current = single
    setTurn(0)
    setI((n) => (single ? Math.max(1, n * 2 - 1) : Math.max(1, Math.ceil(n / 2))))
  }, [single])

  const canNext = i < count - 1
  const canPrev = i > 1
  const go = (dir: 1 | -1) => {
    if (turn) return
    if (dir === 1 && !canNext) return
    if (dir === -1 && !canPrev) return
    setTurn(dir)
  }

  // the book opens itself a moment after it appears
  useEffect(() => {
    const t = setTimeout(() => setTurn((cur) => (cur === 0 ? 1 : cur)), 420)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // finish a turn exactly once: on the leaf's own animationend, or after a safety timeout
  const turnId = useRef(0)
  const finished = useRef(-1)
  const done = () => {
    if (finished.current === turnId.current) return
    finished.current = turnId.current
    setI((n) => n + turn)
    setTurn(0)
  }
  useEffect(() => {
    if (!turn) return
    turnId.current += 1
    const t = setTimeout(done, 1400)
    return () => clearTimeout(t)
  }, [turn])

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('input,textarea,button,label,select,[data-noswipe]')) return
    swipe.current = { x: e.clientX, y: e.clientY }
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1)
  }

  let body: ReactNode
  if (single) {
    const cur = seq[i]
    const under = turn === 1 ? seq[i + 1] : cur
    body = (
      <div className="book single" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
        <div className="side solo">
          <div className="paper solo">{under}</div>
        </div>
        {turn !== 0 && (
          <div className={`leaf ${turn === 1 ? 'fwd' : 'unturn'}`} onAnimationEnd={(e) => e.target === e.currentTarget && done()}>
            <div className="face front">
              <div className="paper solo">{turn === 1 ? cur : seq[i - 1]}</div>
            </div>
            <div className="face back">
              <div className="paper solo back-of-page" />
            </div>
          </div>
        )}
      </div>
    )
  } else {
    const L = (k: number) => seq[2 * k] ?? null
    const R = (k: number) => seq[2 * k + 1] ?? null
    const left = turn === -1 ? L(i - 1) : L(i)
    const right = turn === 1 ? R(i + 1) : R(i)
    const front = turn === 1 ? R(i) : L(i)
    const back = turn === 1 ? L(i + 1) : R(i - 1)
    const closed = i === 0 && turn === 0
    body = (
      <div className={`book spread${closed ? ' closed' : ''}`} onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
        <div className="side">{left && <div className="paper left">{left}</div>}</div>
        <div className="side">{right && <div className="paper right">{right}</div>}</div>
        {turn !== 0 && (
          <div className={`leaf ${turn === 1 ? 'fwd' : 'back'}`} onAnimationEnd={(e) => e.target === e.currentTarget && done()}>
            <div className="face front">
              <div className={`paper ${turn === 1 ? 'right' : 'left'}`}>{front}</div>
            </div>
            <div className="face back">
              <div className={`paper ${turn === 1 ? 'left' : 'right'}`}>{back}</div>
            </div>
          </div>
        )}
      </div>
    )
  }

  const folio = i === 0 ? '' : single ? `${i} of ${count - 1}` : `${i} of ${count - 1}`

  return (
    <div className="overlay book-overlay" onClick={onClose}>
      <div className="book-stage" onClick={(e) => e.stopPropagation()}>
        {body}
        <div className="book-nav">
          <button onClick={() => go(-1)} disabled={!canPrev || !!turn} aria-label="Previous page">
            ‹
          </button>
          <span className="folio">{folio}</span>
          <button onClick={() => go(1)} disabled={!canNext || !!turn} aria-label="Next page">
            ›
          </button>
        </div>
      </div>
      <button className="hud-btn close-x" onClick={onClose} aria-label="Close the book">
        ×
      </button>
    </div>
  )
}

/** The leather front cover shown before the book opens. */
export function Cover({ color, title, sub, kind = 'book' }: { color: string; title: string; sub?: string; kind?: 'book' | 'journal' }) {
  return (
    <div className={`cover-face ${kind}`} style={{ ['--leather' as string]: color }}>
      <div className="cover-inner">
        <div className="cover-title">{title}</div>
        <div className="cover-orn">❦</div>
        {sub && <div className="cover-sub">{sub}</div>}
      </div>
    </div>
  )
}
