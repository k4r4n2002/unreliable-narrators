import { useEffect, useRef, useState } from 'react'
import { db } from '../data/db'
import { useDb } from '../data/club'

const dig = (o: any, k: string) => k.split('/').reduce((a, p) => (a == null ? a : a[p]), o)

/** A handwritten-style line on a page. Saves as you type (and when you leave the field). */
export function Field({
  path,
  k,
  placeholder,
  multiline,
  readOnly,
  className = '',
  rows,
  onCommit,
}: {
  path: string
  k: string
  placeholder?: string
  multiline?: boolean
  readOnly?: boolean
  className?: string
  rows?: number
  onCommit?: (value: string) => void
}) {
  const doc = useDb<any>(path)
  const remote: string = dig(doc, k) ?? ''
  const [v, setV] = useState(remote)
  const focused = useRef(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!focused.current) setV(remote)
  }, [remote])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const commit = (val: string) => {
    const clean = val.trim()
    db.update(path, { [k]: clean || null })
    onCommit?.(clean)
  }

  if (readOnly) {
    return <div className={`field ro ${multiline ? 'multi' : ''} ${className}`}>{remote || <span className="muted">{placeholder}</span>}</div>
  }

  const props = {
    value: v,
    placeholder,
    className: `field ${className}`,
    onFocus: () => {
      focused.current = true
    },
    onBlur: () => {
      focused.current = false
      window.clearTimeout(timer.current)
      if (v.trim() !== remote) commit(v)
    },
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const val = e.target.value
      setV(val)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => commit(val), 900)
    },
  }
  return multiline ? <textarea rows={rows ?? 4} {...props} /> : <input {...props} />
}
