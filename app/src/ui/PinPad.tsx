import { useEffect, useRef, useState } from 'react'
import { useStore, NAMES, type Reader } from '../state/store'
import { db } from '../data/db'
import { paths, hashPin, useDb } from '../data/club'
import { usingFirebase } from '../data/firebase'
import { signInReader, createReader, signedInReader, type AuthResult } from '../data/auth'

type Mode = 'enter' | 'create' | 'confirm'

const PROBLEM: Record<Exclude<AuthResult, 'ok'>, string> = {
  wrong: 'That’s not it. Try again.',
  taken: 'Already set up on another device. Enter your PIN.',
  busy: 'Too many tries. Wait a minute, then try again.',
  offline: 'Can’t reach the library. Check your connection.',
  error: 'Something went wrong. Try again.',
}

/**
 * A library card with a four-digit PIN. First time: choose one. With Firebase the PIN unlocks a real
 * account, so it works on every device; this device remembers you unless you untick the box.
 */
export function PinPad({ who }: { who: Reader }) {
  const fire = usingFirebase
  const localHash = fire ? undefined : db.get<{ pin?: string }>(paths.auth(who))?.pin
  const member = useDb<boolean>(fire ? paths.member(who) : null)
  const known = fire ? !!member : !!localHash
  const [mode, setMode] = useState<Mode>(known ? 'enter' : 'create')
  const [digits, setDigits] = useState('')
  const [first, setFirst] = useState('')
  const [error, setError] = useState('')
  const [shake, setShake] = useState(0)
  const [busy, setBusy] = useState(false)
  const [remember, setRemember] = useState(true)
  const touched = useRef(false)
  const close = () => useStore.getState().close()

  // whether you've set a PIN can arrive a moment after the card opens
  useEffect(() => {
    if (!touched.current) setMode(known ? 'enter' : 'create')
  }, [known])

  const sitDown = () => {
    useStore.getState().login(who)
    useStore.getState().say(`Welcome back, ${NAMES[who]}.`)
    // the first time on this device, show how the library works
    try {
      if (!localStorage.getItem('un.helpSeen')) {
        localStorage.setItem('un.helpSeen', '1')
        setTimeout(() => useStore.getState().open({ kind: 'help' }), 900)
      }
    } catch {
      /* private mode */
    }
  }

  const rememberLocal = (hash: string) => {
    try {
      if (remember) localStorage.setItem(`un.remember.${who}`, hash)
      else localStorage.removeItem(`un.remember.${who}`)
    } catch {
      /* private mode */
    }
  }

  // already signed in on this device as this reader: sit straight down
  useEffect(() => {
    if (fire) {
      signedInReader().then((r) => r === who && sitDown())
    } else {
      try {
        if (localHash && localStorage.getItem(`un.remember.${who}`) === localHash) sitDown()
      } catch {
        /* ignore */
      }
    }
  }, [])

  const fail = (msg: string) => {
    setError(msg)
    setShake((n) => n + 1)
    setDigits('')
  }

  const submit = async (pin: string) => {
    if (mode === 'create') {
      setFirst(pin)
      setMode('confirm')
      setDigits('')
      setError('')
      return
    }
    if (mode === 'enter') {
      if (!fire) return hashPin(pin) === localHash ? (rememberLocal(localHash!), sitDown()) : fail(PROBLEM.wrong)
      setBusy(true)
      const r = await signInReader(who, pin, remember)
      setBusy(false)
      return r === 'ok' ? sitDown() : fail(PROBLEM[r])
    }
    // confirming a new PIN
    if (pin !== first) {
      setMode('create')
      return fail('They didn’t match. Choose again.')
    }
    if (!fire) {
      const hash = hashPin(pin)
      db.set(paths.auth(who), { pin: hash })
      rememberLocal(hash)
      return sitDown()
    }
    setBusy(true)
    const r = await createReader(who, pin, remember)
    setBusy(false)
    if (r === 'ok') {
      db.set(paths.member(who), true)
      return sitDown()
    }
    if (r === 'taken') setMode('enter')
    fail(PROBLEM[r])
  }

  const press = (d: string) => {
    if (busy || digits.length >= 4) return
    touched.current = true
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

  const sub = busy
    ? 'Opening the library…'
    : mode === 'enter'
      ? 'Your PIN, please.'
      : mode === 'create'
        ? 'Choose a four-digit PIN.'
        : 'Once more, to be sure.'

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
            <button key={d} onClick={() => press(d)} disabled={busy}>
              {d}
            </button>
          ))}
          <button className="lc-aux" onClick={close} aria-label="Cancel">
            ×
          </button>
          <button onClick={() => press('0')} disabled={busy}>
            0
          </button>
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
