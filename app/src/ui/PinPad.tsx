import { useCallback, useEffect, useState } from 'react'
import { useStore, NAMES, type Reader } from '../state/store'
import { db } from '../data/db'
import { paths, hashPin } from '../data/club'

type Mode = 'enter' | 'create' | 'confirm'

/** A library card with a four-digit PIN. First visit: choose one. Remembered on this device. */
export function PinPad({ who }: { who: Reader }) {
  const stored = db.get<{ pin?: string }>(paths.auth(who))?.pin
  const [mode, setMode] = useState<Mode>(stored ? 'enter' : 'create')
  const [digits, setDigits] = useState('')
  const [first, setFirst] = useState('')
  const [error, setError] = useState('')
  const [shake, setShake] = useState(0)
  const [remember, setRemember] = useState(true)
  const close = () => useStore.getState().close()

  const succeed = useCallback(
    (hash: string) => {
      try {
        if (remember) localStorage.setItem(`un.remember.${who}`, hash)
        else localStorage.removeItem(`un.remember.${who}`)
      } catch {
        /* private mode */
      }
      useStore.getState().login(who)
      useStore.getState().say(`Welcome back, ${NAMES[who]}.`)
    },
    [remember, who],
  )

  // remembered on this device: sit straight down
  useEffect(() => {
    try {
      if (stored && localStorage.getItem(`un.remember.${who}`) === stored) succeed(stored)
    } catch {
      /* ignore */
    }
  }, [])

  const fail = (msg: string) => {
    setError(msg)
    setShake((n) => n + 1)
    setDigits('')
  }

  const submit = (pin: string) => {
    if (mode === 'enter') {
      if (hashPin(pin) === stored) succeed(stored)
      else fail('That’s not it. Try again.')
    } else if (mode === 'create') {
      setFirst(pin)
      setMode('confirm')
      setDigits('')
      setError('')
    } else {
      if (pin === first) {
        const hash = hashPin(pin)
        db.set(paths.auth(who), { pin: hash })
        succeed(hash)
      } else {
        setMode('create')
        fail('They didn’t match. Choose again.')
      }
    }
  }

  const press = (d: string) => {
    if (digits.length >= 4) return
    const next = digits + d
    setDigits(next)
    setError('')
    if (next.length === 4) setTimeout(() => submit(next), 180)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') setDigits((d) => d.slice(0, -1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const sub =
    mode === 'enter' ? 'Your PIN, please.' : mode === 'create' ? 'Choose a four-digit PIN.' : 'Once more, to be sure.'

  return (
    <div className="overlay" onClick={close}>
      <div className="library-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`${NAMES[who]}'s library card`}>
        <div className="lc-head">
          <span>Library Card</span>
          <span>No. {who === 'khushi' ? '001' : '002'}</span>
        </div>
        <div className="lc-name">{NAMES[who]}</div>
        <div className="lc-sub">{error || sub}</div>
        <div className={`lc-dots${shake ? ' shake' : ''}`} key={shake}>
          {[0, 1, 2, 3].map((i) => (
            <i key={i} className={i < digits.length ? 'f' : ''} />
          ))}
        </div>
        <div className="lc-keys">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button key={d} onClick={() => press(d)}>
              {d}
            </button>
          ))}
          <button className="lc-aux" onClick={close} aria-label="Cancel">
            ×
          </button>
          <button onClick={() => press('0')}>0</button>
          <button className="lc-aux" onClick={() => setDigits((d) => d.slice(0, -1))} aria-label="Delete">
            ⌫
          </button>
        </div>
        <label className="lc-remember">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Remember me on this device
        </label>
      </div>
    </div>
  )
}
