import { ref, onValue, set, remove, onDisconnect, serverTimestamp } from 'firebase/database'
import { onAuthStateChanged } from 'firebase/auth'
import { useStore, READERS, type Reader } from '../state/store'
import type { Intent } from '../world/nav'
import { usingFirebase, fb, emailFor, isMemberEmail } from '../data/firebase'
import { setClockOffset } from '../data/clock'

/**
 * Live presence: who is in the library and where their character is walking. Only intents are
 * shared (a path, when it started, how it ends), never per-frame positions.
 *  - Firebase: presence/{who}, removed automatically when that phone disconnects or is put away.
 *  - Local: a BroadcastChannel between tabs on one computer.
 */
export function startPresence(): () => void {
  return usingFirebase ? startFirebasePresence() : startLocalPresence()
}

// ---------------------------------------------------------------------------

function startFirebasePresence(): () => void {
  const { database, auth } = fb()
  const offs: (() => void)[] = []
  let watching: (() => void) | null = null
  let hidden = document.visibilityState === 'hidden'

  // agree on time with the server, so a character mid-walk is in the same place on both phones
  offs.push(onValue(ref(database, '.info/serverTimeOffset'), (s) => setClockOffset(Number(s.val()) || 0)))

  const signedInAs = (who: Reader) => auth.currentUser?.email === emailFor(who)
  /** You're "in the library" when signed in, inside (not at the door) and the app is in front. */
  const publish = () => {
    const { me, phase, myIntent } = useStore.getState()
    if (!me || hidden || phase === 'exterior' || !signedInAs(me)) return
    const r = ref(database, `presence/${me}`)
    onDisconnect(r).remove().catch(() => {})
    set(r, { intent: myIntent, at: serverTimestamp() }).catch((e) => console.warn('[library] presence:', e.message))
  }
  const leave = () => {
    const me = useStore.getState().me
    if (me && signedInAs(me)) remove(ref(database, `presence/${me}`)).catch(() => {})
  }

  offs.push(onValue(ref(database, '.info/connected'), (s) => s.val() === true && publish()))
  offs.push(
    useStore.subscribe((s, p) => {
      if (s.phase === 'exterior' && p.phase !== 'exterior') leave() // walked back out to the door
      else if (s.myIntent !== p.myIntent || s.me !== p.me || s.phase !== p.phase) publish()
    }),
  )
  offs.push(
    onAuthStateChanged(auth, (user) => {
      watching?.()
      watching = null
      if (!user || !isMemberEmail(user.email)) return
      publish()
      watching = onValue(ref(database, 'presence'), (snap) => {
        const all = (snap.val() ?? {}) as Partial<Record<Reader, { intent?: Intent | null }>>
        const s = useStore.getState()
        for (const who of READERS) {
          if (who === s.me) continue
          const e = all[who]
          if (e) s.setOther(who, e.intent ?? null)
          else if (s.others[who]) s.dropOther(who)
        }
      })
    }),
  )

  // putting the phone away or switching apps counts as stepping out of the library
  const onVis = () => {
    hidden = document.visibilityState === 'hidden'
    if (hidden) leave()
    else publish()
  }
  document.addEventListener('visibilitychange', onVis)
  window.addEventListener('pagehide', leave)

  return () => {
    leave()
    offs.forEach((off) => off())
    watching?.()
    document.removeEventListener('visibilitychange', onVis)
    window.removeEventListener('pagehide', leave)
  }
}

// ---------------------------------------------------------------------------

type Msg =
  | { type: 'state'; who: Reader; intent: Intent | null }
  | { type: 'leave'; who: Reader }
  | { type: 'hello' }

function startLocalPresence(): () => void {
  if (!('BroadcastChannel' in window)) return () => {}
  const ch = new BroadcastChannel('un.presence.v1')

  const post = () => {
    const { me, myIntent, phase } = useStore.getState()
    if (me && phase !== 'exterior') ch.postMessage({ type: 'state', who: me, intent: myIntent } satisfies Msg)
  }

  ch.onmessage = (e: MessageEvent<Msg>) => {
    const m = e.data
    const s = useStore.getState()
    if (m.type === 'hello') post()
    else if (m.type === 'state' && m.who !== s.me) s.setOther(m.who, m.intent)
    else if (m.type === 'leave') s.dropOther(m.who)
  }

  const unsub = useStore.subscribe((s, p) => {
    if (s.phase === 'exterior' && p.phase !== 'exterior' && s.me) ch.postMessage({ type: 'leave', who: s.me } satisfies Msg)
    else if (s.myIntent !== p.myIntent || s.me !== p.me || s.phase !== p.phase) post()
  })

  const beat = window.setInterval(() => {
    post()
    const s = useStore.getState()
    for (const [who, o] of Object.entries(s.others)) {
      if (o && Date.now() - o.lastSeen > 7000) s.dropOther(who as Reader)
    }
  }, 2000)

  const bye = () => {
    const me = useStore.getState().me
    if (me) ch.postMessage({ type: 'leave', who: me } satisfies Msg)
  }
  window.addEventListener('pagehide', bye)
  ch.postMessage({ type: 'hello' } satisfies Msg)

  return () => {
    bye()
    window.clearInterval(beat)
    unsub()
    window.removeEventListener('pagehide', bye)
    ch.close()
  }
}
