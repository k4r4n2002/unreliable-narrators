/**
 * A tiny path-based database ("months/2026-12/reads/khushi").
 *
 * This local version keeps everything in the browser and syncs between tabs, so both readers can
 * be tested on one computer. The Firebase Realtime Database version will implement the same five
 * methods, so nothing else in the app has to change when it's switched on.
 */

type Listener = (value: unknown) => void
const KEY = 'un.db.v1'

function getAt(tree: any, path: string) {
  if (!path) return tree
  let cur = tree
  for (const k of path.split('/')) {
    if (cur == null || typeof cur !== 'object') return null
    cur = cur[k]
  }
  return cur ?? null
}

function setAt(tree: any, path: string, value: unknown) {
  const ks = path.split('/')
  let cur = tree
  for (let i = 0; i < ks.length - 1; i++) {
    if (typeof cur[ks[i]] !== 'object' || cur[ks[i]] === null) cur[ks[i]] = {}
    cur = cur[ks[i]]
  }
  const last = ks[ks.length - 1]
  if (value === null || value === undefined) delete cur[last]
  else cur[last] = value
}

const clone = <T>(v: T): T => (v == null ? v : structuredClone(v))

class LocalDb {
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

  /** Multi-path update: keys may themselves contain '/' ("pairing/text"). */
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

export const db = new LocalDb()
