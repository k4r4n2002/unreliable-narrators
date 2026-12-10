import { create } from 'zustand'
import { type Intent, planIntent, seatedIntent, evalIntent } from '../world/nav'
import { STATIONS, type StationId } from '../world/stations'
import { now as clockNow } from '../data/clock'

export type Reader = 'khushi' | 'karan'
export const READERS: Reader[] = ['khushi', 'karan']
export const NAMES: Record<Reader, string> = { khushi: 'Khushi', karan: 'Karan' }
export const otherOf = (r: Reader): Reader => (r === 'khushi' ? 'karan' : 'khushi')

export type Phase = 'exterior' | 'entering' | 'library'

export type Overlay =
  | { kind: 'pin'; who: Reader }
  | { kind: 'currentRead'; owner: Reader }
  | { kind: 'session' }
  | { kind: 'note'; station: StationId }
  | { kind: 'activity' }
  | { kind: 'help' }

interface Store {
  phase: Phase
  enterStartedAt: number
  /** when you last walked back out to the door (0 = never), for the doors closing behind you */
  leftAt: number
  me: Reader | null
  focus: StationId | null
  hovered: StationId | null
  pan: number
  overlay: Overlay | null
  toast: { text: string; at: number } | null
  myIntent: Intent | null
  others: Partial<Record<Reader, { intent: Intent | null; lastSeen: number }>>
  /** Night: the same room a touch darker, with twinkling lights. Follows the clock unless toggled. */
  night: boolean

  enter: () => void
  finishEntering: () => void
  /** Step back out to the entrance. You stay signed in; going back in seats you in your chair. */
  leave: () => void
  setHovered: (id: StationId | null) => void
  setPan: (pan: number) => void
  open: (o: Overlay) => void
  close: () => void
  say: (text: string) => void
  login: (who: Reader) => void
  focusStation: (id: StationId | null) => void
  setOther: (who: Reader, intent: Intent | null) => void
  dropOther: (who: Reader) => void
  setNight: (night: boolean) => void
}

const hour = new Date().getHours()

export const useStore = create<Store>((set, get) => ({
  phase: 'exterior',
  enterStartedAt: 0,
  leftAt: 0,
  me: null,
  focus: null,
  hovered: null,
  pan: 0,
  overlay: null,
  toast: null,
  myIntent: null,
  others: {},
  night: hour >= 19 || hour < 6,

  enter: () => {
    const { phase, me } = get()
    if (phase !== 'exterior') return
    // coming back in: you're already signed in, so you're back in your chair
    set({ phase: 'entering', enterStartedAt: performance.now(), myIntent: me ? seatedIntent(me) : null })
  },
  leave: () => {
    if (get().phase !== 'library') return
    set({ phase: 'exterior', leftAt: performance.now(), focus: null, overlay: null, hovered: null, pan: 0 })
  },
  finishEntering: () => set({ phase: 'library', pan: 0 }),
  setHovered: (hovered) => set({ hovered }),
  setPan: (pan) => set({ pan }),
  open: (overlay) => set({ overlay }),
  close: () => set({ overlay: null }),
  say: (text) => set({ toast: { text, at: Date.now() } }),

  login: (who) => set({ me: who, overlay: null, myIntent: seatedIntent(who) }),

  focusStation: (id) => {
    const { me, myIntent } = get()
    if (id && me) {
      const st = STATIONS[id]
      const isOtherChair = id.startsWith('chair-') && id !== `chair-${me}`
      if (!isOtherChair) {
        const now = clockNow()
        const from = myIntent ? evalIntent(myIntent, now) : null
        const intent = planIntent(from, st.id === `chair-${me}` ? 'sit' : st.spot, me, now)
        set({ myIntent: intent })
      }
    }
    set({ focus: id, pan: 0, hovered: null })
  },

  setOther: (who, intent) =>
    set((s) => ({ others: { ...s.others, [who]: { intent, lastSeen: Date.now() } } })),
  dropOther: (who) =>
    set((s) => {
      const o = { ...s.others }
      delete o[who]
      return { others: o }
    }),
  setNight: (night) => set({ night }),
}))

/** Non-reactive interaction state shared between the DOM drag handler and 3D click handlers. */
export const input = {
  suppressClick: false,
  panRange: 0,
  metersPerPixel: 0.01,
}
