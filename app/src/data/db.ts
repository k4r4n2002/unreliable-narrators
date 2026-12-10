/**
 * A tiny path-based database ("months/2026-12/reads/khushi") with two backends:
 *  - Firebase Realtime Database, when the Firebase environment variables are set (see env.example)
 *  - this browser's storage otherwise (syncs between tabs on one computer, handy for testing)
 * Both implement the same five methods, so nothing else in the app cares which one is running.
 */
import { getAt, setAt, clone } from './tree'
import { usingFirebase, FirebaseDb } from './firebase'

export type Listener = (value: unknown) => void

export interface Db {
  get<T = any>(path: string): T | null
  set(path: string, value: unknown): void
  /** Multi-path update: keys may themselves contain '/' ("pairing/text"). */
  update(path: string, patch: Record<string, unknown>): void
  push(path: string, value: unknown): string
  subscribe(path: string, cb: Listener): () => void
}

const KEY = 'un.db.v1'

class LocalDb implements Db {
  private tree: any
  private listeners = new Map<string, Set<Listener>>()

  constructor() {
    this.tree = this.load()
    window.addEventListener('storage', (e) => {
      if (e.key === KEY) {
        this.tree = this.load()
        this.emit()
      }
    })
  }

  private load() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '{}')
    } catch {
      return {}
    }
  }

  private persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.tree))
    } catch (e) {
      console.warn('Could not save to this browser (storage full?)', e)
    }
    this.emit()
  }

  private emit() {
    for (const [p, set] of this.listeners) {
      const v = getAt(this.tree, p)
      set.forEach((cb) => cb(clone(v)))
    }
  }

  get<T = any>(path: string): T | null {
    return clone(getAt(this.tree, path)) as T | null
  }

  set(path: string, value: unknown) {
    setAt(this.tree, path, clone(value))
    this.persist()
  }

  update(path: string, patch: Record<string, unknown>) {
    for (const [k, v] of Object.entries(patch)) setAt(this.tree, path ? `${path}/${k}` : k, clone(v))
    this.persist()
  }

  push(path: string, value: unknown): string {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
    this.set(`${path}/${id}`, value)
    return id
  }

  subscribe(path: string, cb: Listener): () => void {
    let set = this.listeners.get(path)
    if (!set) this.listeners.set(path, (set = new Set()))
    set.add(cb)
    return () => {
      set!.delete(cb)
      if (set!.size === 0) this.listeners.delete(path)
    }
  }
}

export const db: Db = usingFirebase ? new FirebaseDb() : new LocalDb()
