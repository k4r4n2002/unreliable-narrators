import { useEffect, useState } from 'react'
import { db } from './db'
import { now } from './clock'
import type { Reader } from '../state/store'

export type PairingKind = 'snack' | 'fragrance' | 'season'

export interface CurrentRead {
  title?: string
  author?: string
  color?: string
  pairing?: { kind?: PairingKind; text?: string }
  photo?: { src: string; caption?: string }
  dedication?: { to?: string; why?: string }
  emojis?: string[]
  sealed?: boolean
}

export interface SessionState {
  open?: boolean
  openedBy?: Reader
  openedAt?: number
}

export interface Activity {
  who: Reader
  kind: string
  text: string
  at: number
}

export const paths = {
  read: (month: string, who: Reader) => `months/${month}/reads/${who}`,
  session: (month: string) => `months/${month}/session`,
  activity: 'activity',
  seen: (who: Reader) => `seen/${who}`,
  /** photos live apart from the rest so they're only downloaded when a page shows them */
  photo: (month: string, who: Reader) => `photos/${month}/${who}`,
  /** public flag: has this reader chosen a PIN yet (Firebase) */
  member: (who: Reader) => `members/${who}`,
  /** browser-only mode keeps a hash of the PIN here */
  auth: (who: Reader) => `auth/${who}`,
}

export const LEATHERS = ['#5b1d1d', '#1f3a33', '#22314f', '#4a2a1a', '#5a2c45', '#6b5523']

export function monthKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function monthLabel(key: string) {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleString('en-GB', { month: 'long', year: 'numeric' })
}

/** Subscribe a component to one path in the database. */
export function useDb<T>(path: string | null): T | null {
  const [value, setValue] = useState<T | null>(() => (path ? db.get<T>(path) : null))
  useEffect(() => {
    if (!path) {
      setValue(null)
      return
    }
    let last = JSON.stringify(db.get(path))
    setValue(db.get<T>(path))
    return db.subscribe(path, (v) => {
      const s = JSON.stringify(v)
      if (s !== last) {
        last = s
        setValue(v as T)
      }
    })
  }, [path])
  return value
}

/** Adds to the activity feed. Repeats of the same thing within ten minutes refresh one entry. */
export function logActivity(who: Reader, kind: string, text: string) {
  const all = db.get<Record<string, Activity>>(paths.activity) || {}
  const at = now()
  const recent = Object.entries(all).find(([, a]) => a.who === who && a.kind === kind && at - a.at < 10 * 60_000)
  if (recent) db.update(`${paths.activity}/${recent[0]}`, { at, text })
  else db.push(paths.activity, { who, kind, text, at } satisfies Activity)
}

/** Not real security — a PIN gate for two people. Real accounts come with Firebase. */
export function hashPin(pin: string) {
  let h = 2166136261
  for (const c of `unreliable:${pin}`) {
    h ^= c.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16)
}

export function timeAgo(at: number) {
  const s = Math.max(1, Math.round((now() - at) / 1000))
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} hr ago`
  const d = Math.round(h / 24)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

/** Shrink a photo in the browser so it can be stored with the rest of the data. */
export async function shrinkPhoto(file: File, max = 1100, quality = 0.8): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bitmap.width * scale)
  c.height = Math.round(bitmap.height * scale)
  c.getContext('2d')!.drawImage(bitmap, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', quality)
}
