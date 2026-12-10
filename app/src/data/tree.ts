/** Helpers for reading and writing a nested JSON tree by path ("months/2026-12/reads/khushi"). */

export function getAt(tree: any, path: string) {
  if (!path) return tree
  let cur = tree
  for (const k of path.split('/')) {
    if (cur == null || typeof cur !== 'object') return null
    cur = cur[k]
  }
  return cur ?? null
}

export function setAt(tree: any, path: string, value: unknown) {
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

export const clone = <T>(v: T): T => (v == null ? v : structuredClone(v))
