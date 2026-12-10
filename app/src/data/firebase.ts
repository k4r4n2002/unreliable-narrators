import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getDatabase, connectDatabaseEmulator, ref, onValue, set, update, push, type Database } from 'firebase/database'
import { getAuth, connectAuthEmulator, onAuthStateChanged, type Auth } from 'firebase/auth'
import type { Db, Listener } from './db'
import { getAt, clone } from './tree'

/**
 * Firebase is switched on by environment variables (see env.example). Without them the app keeps
 * everything in the browser, exactly as before.
 */
const env = import.meta.env

export const firebaseConfig = env.VITE_FIREBASE_API_KEY
  ? {
      apiKey: env.VITE_FIREBASE_API_KEY as string,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string,
      databaseURL: env.VITE_FIREBASE_DATABASE_URL as string,
      projectId: env.VITE_FIREBASE_PROJECT_ID as string,
      appId: env.VITE_FIREBASE_APP_ID as string,
    }
  : null

export const usingFirebase = firebaseConfig !== null

/**
 * Each reader is a real Firebase account behind their PIN. No emails are ever sent. The "members."
 * prefix keeps these apart from the two older accounts in the book-club project (from April).
 */
export const MEMBER_DOMAIN = 'members.unreliable-narrators.club'
export const emailFor = (who: 'khushi' | 'karan') => `${who}@${MEMBER_DOMAIN}`
export const isMemberEmail = (e?: string | null) => e === emailFor('khushi') || e === emailFor('karan')

let handles: { app: FirebaseApp; database: Database; auth: Auth } | null = null

export function fb() {
  if (!firebaseConfig) throw new Error('Firebase is not configured')
  if (!handles) {
    const app = initializeApp(firebaseConfig)
    const database = getDatabase(app)
    const auth = getAuth(app)
    if (env.VITE_FIREBASE_EMULATOR) {
      connectDatabaseEmulator(database, '127.0.0.1', 9000)
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    }
    handles = { app, database, auth }
  }
  return handles
}

/** Branches kept fully in memory (small, and read synchronously by the UI). */
const MIRRORED = ['members', 'months', 'activity', 'seen']
/** Readable before signing in, so the library card knows whether you've chosen a PIN yet. */
const PUBLIC = new Set(['members'])

/**
 * The same five methods as the in-browser database, backed by the Firebase Realtime Database.
 * The club's data is mirrored in memory so reads stay instant; Firebase applies our own writes
 * locally straight away and syncs the other person's within a moment. Photos are fetched only
 * when a page that shows one is open.
 */
export class FirebaseDb implements Db {
  private tree: Record<string, unknown> = {}
  private listeners = new Map<string, Set<Listener>>()
  private branches = new Map<string, () => void>()
  private lazy = new Map<string, { value: unknown; detach: (() => void) | null; count: number }>()
  private member = false
  private database: Database

  constructor() {
    const { database, auth } = fb()
    this.database = database
    this.attach('members')
    onAuthStateChanged(auth, (user) => {
      const member = !!user && isMemberEmail(user.email)
      if (member === this.member) return
      this.member = member
      if (member) {
        for (const b of MIRRORED) if (!this.branches.has(b)) this.attach(b)
        for (const [p, l] of this.lazy) if (!l.detach) l.detach = this.listenLazy(p)
      } else {
        for (const [b, off] of this.branches) {
          if (PUBLIC.has(b)) continue
          off()
          this.branches.delete(b)
          delete this.tree[b]
          this.emitUnder(b)
        }
        for (const l of this.lazy.values()) {
          l.detach?.()
          l.detach = null
          l.value = null
        }
      }
    })
  }

  private attach(branch: string) {
    const off = onValue(
      ref(this.database, branch),
      (snap) => {
        this.tree[branch] = snap.val()
        this.emitUnder(branch)
      },
      (err) => console.warn(`[library] can't read ${branch}:`, err.message),
    )
    this.branches.set(branch, off)
  }

  private listenLazy(path: string) {
    return onValue(
      ref(this.database, path),
      (snap) => {
        const l = this.lazy.get(path)
        if (!l) return
        l.value = snap.val()
        this.listeners.get(path)?.forEach((cb) => cb(clone(l.value)))
      },
      (err) => console.warn(`[library] can't read ${path}:`, err.message),
    )
  }

  private emitUnder(branch: string) {
    for (const [p, set] of this.listeners) {
      if (p === branch || p.startsWith(`${branch}/`)) {
        const v = getAt(this.tree, p)
        set.forEach((cb) => cb(clone(v)))
      }
    }
  }

  private mirrored(path: string) {
    return MIRRORED.includes(path.split('/')[0])
  }

  get<T = any>(path: string): T | null {
    if (this.mirrored(path)) return clone(getAt(this.tree, path)) as T | null
    return clone((this.lazy.get(path)?.value ?? null) as T | null)
  }

  set(path: string, value: unknown) {
    set(ref(this.database, path), value ?? null).catch((e) => console.warn(`[library] couldn't save ${path}:`, e.message))
  }

  update(path: string, patch: Record<string, unknown>) {
    const clean: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(patch)) clean[k] = v === undefined ? null : v
    update(ref(this.database, path), clean).catch((e) => console.warn(`[library] couldn't save ${path}:`, e.message))
  }

  push(path: string, value: unknown): string {
    const r = push(ref(this.database, path))
    set(r, value).catch((e) => console.warn(`[library] couldn't save ${path}:`, e.message))
    return r.key!
  }

  subscribe(path: string, cb: Listener): () => void {
    let set = this.listeners.get(path)
    if (!set) this.listeners.set(path, (set = new Set()))
    set.add(cb)
    if (!this.mirrored(path)) {
      let l = this.lazy.get(path)
      if (!l) this.lazy.set(path, (l = { value: null, detach: null, count: 0 }))
      l.count += 1
      if (!l.detach && this.member) l.detach = this.listenLazy(path)
    }
    return () => {
      set!.delete(cb)
      if (set!.size === 0) this.listeners.delete(path)
      const l = this.lazy.get(path)
      if (l && --l.count <= 0) {
        l.detach?.()
        this.lazy.delete(path)
      }
    }
  }
}
