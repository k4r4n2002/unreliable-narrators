import { useEffect, useRef, useState } from 'react'
import { useStore, NAMES, otherOf, type Reader } from '../state/store'
import { db } from '../data/db'
import {
  useDb,
  paths,
  monthKey,
  monthLabel,
  logActivity,
  shrinkPhoto,
  LEATHERS,
  type CurrentRead,
  type SessionState,
  type PairingKind,
} from '../data/club'
import { Book, Cover } from './Book'
import { Field } from './Field'

/** This month's book for one reader: cover page, pairing, shelf photo, dedication, emoji review. */
export function CurrentReadBook({ owner }: { owner: Reader }) {
  const me = useStore((s) => s.me)!
  const month = monthKey()
  const path = paths.read(month, owner)
  const read = useDb<CurrentRead>(path) ?? {}
  const session = useDb<SessionState>(paths.session(month))
  const mine = owner === me
  const color = read.color ?? (owner === 'khushi' ? LEATHERS[0] : LEATHERS[1])
  const title = read.title
  const ctx = { owner, me, mine, path, read, month, title }

  const pages = [
    <TitlePage key="t" {...ctx} color={color} />,
    <PairingPage key="p" {...ctx} />,
    <PhotoPage key="ph" {...ctx} />,
    <DedicationPage key="d" {...ctx} />,
    <EmojiPage key="e" {...ctx} sessionOpen={!!session?.open} />,
  ]

  return (
    <Book
      cover={<Cover color={color} title={title || 'Still choosing'} sub={`${NAMES[owner]} · ${monthLabel(month)}`} />}
      pages={pages}
      onClose={() => useStore.getState().close()}
    />
  )
}

interface Ctx {
  owner: Reader
  me: Reader
  mine: boolean
  path: string
  read: CurrentRead
  month: string
  title?: string
}

function TitlePage({ owner, me, mine, path, month, color }: Ctx & { color: string }) {
  return (
    <div className="pg pg-title">
      <div className="eyebrow">Currently Reading</div>
      <Field
        path={path}
        k="title"
        placeholder="Title of the book"
        className="title-field"
        readOnly={!mine}
        onCommit={(v) => v && logActivity(me, 'title', `started reading ${v}`)}
      />
      <div className="by">
        <span>by</span>
        <Field path={path} k="author" placeholder="the author" className="author-field" readOnly={!mine} />
      </div>
      <div className="fleuron">❦</div>
      <div className="owner-line">
        {NAMES[owner]}’s read · {monthLabel(month)}
      </div>
      {mine && (
        <div className="swatches" data-noswipe>
          {LEATHERS.map((c) => (
            <button
              key={c}
              className={c === color ? 'on' : ''}
              style={{ background: c }}
              onClick={() => db.update(path, { color: c })}
              aria-label="Choose cover colour"
            />
          ))}
          <span>cover</span>
        </div>
      )}
    </div>
  )
}

const PAIRING_HINT: Record<PairingKind, string> = {
  snack: 'salted caramel popcorn, eaten far too fast…',
  fragrance: 'old paper, bergamot, a little smoke…',
  season: 'the first cold week of November…',
}

function PairingPage({ me, mine, path, read, title, owner }: Ctx) {
  const kind = read.pairing?.kind
  return (
    <div className="pg">
      <h2>Book Pairing</h2>
      <p className="lede">If this book were a…</p>
      <div className="stamps" data-noswipe>
        {(['snack', 'fragrance', 'season'] as const).map((kd) => (
          <button
            key={kd}
            disabled={!mine}
            className={`stamp-toggle${kind === kd ? ' on' : ''}`}
            onClick={() => db.update(path, { 'pairing/kind': kd })}
          >
            {kd}
          </button>
        ))}
      </div>
      <Field
        path={path}
        k="pairing/text"
        multiline
        rows={5}
        placeholder={mine ? PAIRING_HINT[kind ?? 'snack'] : `${NAMES[owner]} hasn’t paired it yet.`}
        readOnly={!mine}
        onCommit={(v) => v && logActivity(me, 'pairing', `paired ${title ?? 'their book'} with ${v.length > 48 ? v.slice(0, 48) + '…' : v}`)}
      />
    </div>
  )
}

function PhotoPage({ me, mine, path, read, title, owner, month }: Ctx) {
  const file = useRef<HTMLInputElement>(null)
  const stored = useDb<string>(paths.photo(month, owner))
  const src = stored ?? read.photo?.src
  const [busy, setBusy] = useState(false)
  const onFile = async (f: File) => {
    setBusy(true)
    try {
      const shrunk = await shrinkPhoto(f)
      db.set(paths.photo(month, owner), shrunk)
      logActivity(me, 'photo', `posted a shelf photo${title ? ` of ${title}` : ''}`)
    } catch (e) {
      console.warn(e)
      useStore.getState().say('That photo wouldn’t develop. Try another?')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="pg">
      <h2>Shelf Photo</h2>
      <div className="polaroid">
        {src ? (
          <img src={src} alt={`${NAMES[owner]}'s shelf photo`} />
        ) : (
          <div className="ph-empty">{mine ? 'No photo yet' : 'Nothing pinned yet'}</div>
        )}
        <Field path={path} k="photo/caption" placeholder={mine ? 'a caption…' : ''} readOnly={!mine} className="caption" />
      </div>
      {mine && (
        <div className="center" data-noswipe>
          <button className="ink-btn" onClick={() => file.current?.click()} disabled={busy}>
            {busy ? 'Developing…' : src ? 'Replace the photo' : 'Add a shelf photo'}
          </button>
          <input
            ref={file}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onFile(f)
              e.target.value = ''
            }}
          />
        </div>
      )}
    </div>
  )
}

function DedicationPage({ mine, path, owner }: Ctx) {
  return (
    <div className="pg pg-dedication">
      <h2>Dedication</h2>
      <p className="lede">If this book were dedicated to someone in your life…</p>
      <div className="for-line">
        <span>For</span>
        <Field path={path} k="dedication/to" placeholder={mine ? 'whom?' : '—'} readOnly={!mine} className="for-field" />
      </div>
      <Field
        path={path}
        k="dedication/why"
        multiline
        rows={5}
        placeholder={mine ? 'because…' : `${NAMES[owner]} hasn’t written one yet.`}
        readOnly={!mine}
        className="why-field"
      />
    </div>
  )
}

const PALETTE = [
  '📚', '🔥', '😭', '💔', '🤯', '😍', '🙄', '😴', '🫠', '👻', '🕯️', '🌧️',
  '☕️', '🗡️', '💀', '🤡', '❤️‍🔥', '🥀', '🌙', '✨', '🍷', '😤', '🫣', '🎭',
]

function graphemes(s: string) {
  const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  return [...seg.segment(s)].map((x) => x.segment).filter((g) => /\p{Extended_Pictographic}/u.test(g))
}

function EmojiPage({ me, mine, path, read, owner, sessionOpen }: Ctx & { sessionOpen: boolean }) {
  const [draft, setDraft] = useState<string[]>(read.emojis ?? [])
  const key = JSON.stringify(read.emojis ?? [])
  useEffect(() => setDraft(read.emojis ?? []), [key])
  const sealed = !!read.sealed
  const other = NAMES[otherOf(me)]

  if (!mine && !sessionOpen) {
    return (
      <div className="pg pg-center">
        <h2>Emoji Review</h2>
        <p className="lede">Five emojis. No explanation.</p>
        <div className="wax-seal">UN</div>
        <p className="center">
          {sealed ? `${NAMES[owner]} has sealed theirs.` : `${NAMES[owner]} hasn’t sealed theirs yet.`}
          <br />
          <span className="muted">It opens when the session candle is lit.</span>
        </p>
      </div>
    )
  }

  if (sessionOpen || sealed) {
    const shown = read.emojis ?? []
    return (
      <div className="pg pg-center">
        <h2>Emoji Review</h2>
        <p className="lede">{sessionOpen ? 'Unsealed at the session.' : `Sealed. ${other} can’t see it until the session.`}</p>
        <div className="emoji-reveal">{shown.length ? shown.join(' ') : <span className="muted">— none —</span>}</div>
        {mine && sealed && !sessionOpen && (
          <div className="center" data-noswipe>
            <button className="ink-btn" onClick={() => db.update(path, { sealed: false })}>
              Break the seal and change it
            </button>
          </div>
        )}
      </div>
    )
  }

  const add = (e: string) => setDraft((d) => (d.length >= 5 ? d : [...d, e]))
  return (
    <div className="pg">
      <h2>Emoji Review</h2>
      <p className="lede">Five emojis, no explanation. Sealed until the session.</p>
      <div className="emoji-slots" data-noswipe>
        {[0, 1, 2, 3, 4].map((n) => (
          <button key={n} className="emoji-slot" onClick={() => setDraft((d) => d.filter((_, j) => j !== n))} aria-label="Remove">
            {draft[n] ?? ''}
          </button>
        ))}
      </div>
      <div className="emoji-palette" data-noswipe>
        {PALETTE.map((e) => (
          <button key={e} onClick={() => add(e)}>
            {e}
          </button>
        ))}
      </div>
      <input
        className="field emoji-type"
        placeholder="or type your own…"
        onChange={(ev) => {
          const g = graphemes(ev.target.value)
          if (g.length) {
            setDraft((d) => [...d, ...g].slice(0, 5))
            ev.target.value = ''
          }
        }}
      />
      <div className="center" data-noswipe>
        <button
          className="ink-btn primary"
          disabled={draft.length < 5}
          onClick={() => {
            db.update(path, { emojis: draft, sealed: true })
            logActivity(me, 'emoji', 'sealed an emoji review')
          }}
        >
          Seal it
        </button>
      </div>
    </div>
  )
}
