import { useStore, type Reader } from '../state/store'
import type { Intent } from '../world/nav'

/**
 * Live presence: who is in the library and where their character is walking.
 * Local version uses a BroadcastChannel (works between tabs on one computer). The Firebase version
 * will write the same messages to presence/{who} with an onDisconnect cleanup.
 */

type Msg =
  | { type: 'state'; who: Reader; intent: Intent | null }
  | { type: 'leave'; who: Reader }
  | { type: 'hello' }

export function startPresence(): () => void {
  if (!('BroadcastChannel' in window)) return () => {}
  const ch = new BroadcastChannel('un.presence.v1')

  const post = () => {
    const { me, myIntent } = useStore.getState()
    if (me) ch.postMessage({ type: 'state', who: me, intent: myIntent } satisfies Msg)
  }

  ch.onmessage = (e: MessageEvent<Msg>) => {
    const m = e.data
    const s = useStore.getState()
    if (m.type === 'hello') post()
    else if (m.type === 'state' && m.who !== s.me) s.setOther(m.who, m.intent)
    else if (m.type === 'leave') s.dropOther(m.who)
  }

  const unsub = useStore.subscribe((s, p) => {
    if (s.myIntent !== p.myIntent || s.me !== p.me) post()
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
