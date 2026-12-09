import * as THREE from 'three'

/**
 * Every texture in the library is painted in code on a canvas. That keeps the app light, works
 * offline, and makes "a little darker, a little more worn" a one-line change.
 */

export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const cache = new Map<string, unknown>()
function memo<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key) as T
}

function cnv(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!]
}

function tex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}

/** A copy of a texture with its own repeat (shares the image on the GPU). */
export function tiled(t: THREE.Texture, rx: number, ry: number) {
  const c = t.clone()
  c.repeat.set(rx, ry)
  c.needsUpdate = true
  return c
}

function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, seed: number) {
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  const r = rng(seed)
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amount
    d[i] += n
    d[i + 1] += n
    d[i + 2] += n
  }
  ctx.putImageData(img, 0, 0)
}

// ---------------------------------------------------------------------------

type WoodKind = 'walnut' | 'mahogany' | 'door' | 'oak' | 'dark' | 'chestnut' | 'honey'
const WOOD: Record<WoodKind, [string, string]> = {
  walnut: ['#4b2e1b', '#1d1009'],
  chestnut: ['#6e4426', '#2e1a0c'],
  honey: ['#9a6a3e', '#4a2e16'],
  mahogany: ['#5a2317', '#220807'],
  door: ['#3d2717', '#140b06'],
  oak: ['#7a5332', '#3e2614'],
  dark: ['#2a1a10', '#0e0805'],
}

export function woodTex(kind: WoodKind, horizontal = false) {
  return memo(`wood:${kind}:${horizontal}`, () => {
    const [base, grain] = WOOD[kind]
    const W = 512
    const H = 512
    const [c, ctx] = cnv(W, H)
    const r = rng(kind.length * 977 + 11)
    ctx.fillStyle = base
    ctx.fillRect(0, 0, W, H)
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.07})`
      const x = r() * W
      const w = 10 + r() * 50
      ctx.fillRect(x, 0, w, H)
      ctx.fillRect(x - W, 0, w, H)
    }
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = `rgba(255,214,170,${0.015 + r() * 0.035})`
      const x = r() * W
      const w = 6 + r() * 30
      ctx.fillRect(x, 0, w, H)
      ctx.fillRect(x - W, 0, w, H)
    }
    ctx.strokeStyle = grain
    ctx.lineCap = 'round'
    for (let i = 0; i < 240; i++) {
      ctx.globalAlpha = 0.05 + r() * 0.22
      ctx.lineWidth = 0.6 + r() * 1.8
      const x0 = r() * W
      const amp = 1.5 + r() * 5
      const k = 1 + Math.floor(r() * 3)
      const ph = r() * Math.PI * 2
      for (const off of [0, -W, W]) {
        ctx.beginPath()
        for (let y = 0; y <= H; y += 8) {
          const a = (y / H) * Math.PI * 2 * k + ph
          const x = x0 + off + Math.sin(a) * amp + Math.sin(a * 3) * amp * 0.25
          if (y === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
    speckle(ctx, W, H, 12, 5)
    if (!horizontal) return tex(c)
    const [c2, ctx2] = cnv(W, H)
    ctx2.translate(W / 2, H / 2)
    ctx2.rotate(Math.PI / 2)
    ctx2.drawImage(c, -W / 2, -H / 2)
    return tex(c2)
  })
}

/** Big palace stone blocks with grime streaks and a little moss. Tile = 4 m. */
export function stoneTex() {
  return memo('stone', () => {
    const W = 1024
    const rows = 8
    const rh = W / rows
    const [c, ctx] = cnv(W, W)
    const [b, bctx] = cnv(W, W)
    const r = rng(42)
    ctx.fillStyle = '#29251f'
    ctx.fillRect(0, 0, W, W)
    bctx.fillStyle = '#000'
    bctx.fillRect(0, 0, W, W)
    for (let row = 0; row < rows; row++) {
      const y = row * rh
      const x0 = -r() * 200
      const widths: number[] = []
      let sum = 0
      while (sum < W) {
        const w = 190 + r() * 190
        widths.push(w)
        sum += w
      }
      widths[widths.length - 1] -= sum - W
      if (widths[widths.length - 1] < 110 && widths.length > 1) {
        const last = widths.pop()!
        widths[widths.length - 1] += last
      }
      let x = x0
      for (const w of widths) {
        const l = 33 + r() * 14
        const s = 5 + r() * 9
        const h = 30 + r() * 16
        for (const off of [0, W, -W]) {
          const bx = x + off + 3
          const by = y + 3
          const bw = w - 6
          const bh = rh - 6
          if (bx > W || bx + bw < 0) continue
          const g = ctx.createLinearGradient(0, by, 0, by + bh)
          g.addColorStop(0, `hsl(${h},${s}%,${l + 6}%)`)
          g.addColorStop(1, `hsl(${h},${s}%,${l - 7}%)`)
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.roundRect(bx, by, bw, bh, 6)
          ctx.fill()
          const v = (190 + r() * 50) | 0
          bctx.fillStyle = `rgb(${v},${v},${v})`
          bctx.beginPath()
          bctx.roundRect(bx + 2, by + 2, bw - 4, bh - 4, 10)
          bctx.fill()
        }
        x += w
      }
    }
    for (let i = 0; i < 80; i++) {
      const x = r() * W
      const y = r() * W
      const len = 60 + r() * 280
      const g = ctx.createLinearGradient(0, y, 0, y + len)
      g.addColorStop(0, 'rgba(8,6,4,0.3)')
      g.addColorStop(1, 'rgba(8,6,4,0)')
      ctx.fillStyle = g
      ctx.fillRect(x, y, 4 + r() * 16, len)
    }
    for (let i = 0; i < 45; i++) {
      const x = r() * W
      const y = r() * W
      const rad = 20 + r() * 80
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
      g.addColorStop(0, 'rgba(58,78,40,0.2)')
      g.addColorStop(1, 'rgba(58,78,40,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
    speckle(ctx, W, W, 26, 9)
    speckle(bctx, W, W, 50, 10)
    return { map: tex(c), bump: tex(b, false) }
  })
}

/** Rounded cobblestones for the ground outside the door. Tile = 3 m. */
export function cobbleTex() {
  return memo('cobble', () => {
    const W = 1024
    const [c, ctx] = cnv(W, W)
    const [b, bctx] = cnv(W, W)
    const r = rng(7)
    ctx.fillStyle = '#16130f'
    ctx.fillRect(0, 0, W, W)
    bctx.fillStyle = '#000'
    bctx.fillRect(0, 0, W, W)
    const n = 16
    const cell = W / n
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const cx = (i + 0.5) * cell + (r() - 0.5) * 16
        const cy = (j + 0.5) * cell + (r() - 0.5) * 16
        const rx = 25 + r() * 7
        const ry = 21 + r() * 7
        const rot = r() * Math.PI
        const l = 22 + r() * 16
        const s = 4 + r() * 9
        for (const ox of [0, -W, W]) {
          for (const oy of [0, -W, W]) {
            const x = cx + ox
            const y = cy + oy
            if (x < -40 || x > W + 40 || y < -40 || y > W + 40) continue
            const g = ctx.createRadialGradient(x - 6, y - 8, 2, x, y, rx)
            g.addColorStop(0, `hsl(32,${s}%,${l + 10}%)`)
            g.addColorStop(1, `hsl(28,${s}%,${l - 6}%)`)
            ctx.fillStyle = g
            ctx.beginPath()
            ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
            ctx.fill()
            const bg = bctx.createRadialGradient(x, y, 2, x, y, rx)
            bg.addColorStop(0, '#fff')
            bg.addColorStop(1, '#444')
            bctx.fillStyle = bg
            bctx.beginPath()
            bctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
            bctx.fill()
          }
        }
      }
    }
    speckle(ctx, W, W, 22, 3)
    return { map: tex(c), bump: tex(b, false) }
  })
}

/** Dark walnut floor planks running towards the fireplace. Tile ≈ 2.9 m. */
export function planksTex() {
  return memo('planks', () => {
    const W = 1024
    const [c, ctx] = cnv(W, W)
    const r = rng(19)
    const cols = 16
    const pw = W / cols
    ctx.fillStyle = '#3a2412'
    ctx.fillRect(0, 0, W, W)
    for (let i = 0; i < cols; i++) {
      let y = -r() * 400
      while (y < W) {
        const len = 220 + r() * 320
        const l = 30 + r() * 10
        for (const off of [0, W]) {
          const yy = y + off
          if (yy > W || yy + len < 0) continue
          ctx.fillStyle = `hsl(${29 + r() * 6},${30 + r() * 10}%,${l}%)`
          ctx.fillRect(i * pw + 1.5, yy + 1.5, pw - 3, len - 3)
          ctx.strokeStyle = 'rgba(10,5,2,0.35)'
          for (let k = 0; k < 7; k++) {
            ctx.globalAlpha = 0.2 + r() * 0.4
            ctx.lineWidth = 0.6 + r()
            const gx = i * pw + 4 + r() * (pw - 8)
            ctx.beginPath()
            ctx.moveTo(gx, yy + 4)
            ctx.bezierCurveTo(gx + (r() - 0.5) * 10, yy + len * 0.3, gx + (r() - 0.5) * 10, yy + len * 0.7, gx + (r() - 0.5) * 6, yy + len - 4)
            ctx.stroke()
          }
          ctx.globalAlpha = 1
        }
        y += len
      }
    }
    speckle(ctx, W, W, 10, 4)
    return tex(c)
  })
}

export function plasterTex(color: string, seed = 3) {
  return memo(`plaster:${color}`, () => {
    const W = 512
    const [c, ctx] = cnv(W, W)
    const r = rng(seed)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, W, W)
    for (let i = 0; i < 70; i++) {
      const x = r() * W
      const y = r() * W
      const rad = 30 + r() * 120
      const dark = r() < 0.6
      for (const ox of [0, -W, W]) {
        for (const oy of [0, -W, W]) {
          const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad)
          g.addColorStop(0, dark ? 'rgba(0,0,0,0.07)' : 'rgba(255,240,210,0.05)')
          g.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.fillStyle = g
          ctx.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2)
        }
      }
    }
    speckle(ctx, W, W, 10, seed + 1)
    return tex(c)
  })
}

/** An old rug in Khushi's palette: cream field, deep green border, burnt-orange accents. */
export function rugTex() {
  return memo('rug', () => {
    const W = 1024
    const H = 720
    const [c, ctx] = cnv(W, H)
    const r = rng(23)
    ctx.fillStyle = '#e4d3ae'
    ctx.fillRect(0, 0, W, H)
    const band = (inset: number, width: number, color: string) => {
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.strokeRect(inset + width / 2, inset + width / 2, W - 2 * inset - width, H - 2 * inset - width)
    }
    band(0, 46, '#2f4f3a')
    band(46, 6, '#c26a2e')
    band(52, 34, '#f0e4c8')
    band(86, 5, '#2f4f3a')
    ctx.fillStyle = '#d8a45a'
    for (let x = 30; x < W - 20; x += 34) {
      for (const y of [23, H - 23]) diamond(ctx, x, y, 9, 13)
    }
    for (let y = 30; y < H - 20; y += 34) {
      for (const x of [23, W - 23]) diamond(ctx, x, y, 9, 13)
    }
    ctx.fillStyle = '#c26a2e'
    for (let x = 60; x < W - 40; x += 36) {
      for (const y of [69, H - 69]) diamond(ctx, x, y, 7, 10)
    }
    ctx.fillStyle = '#cdb98e'
    for (let x = 120; x < W - 100; x += 48) {
      for (let y = 120; y < H - 100; y += 48) diamond(ctx, x + ((y / 48) % 2) * 24, y, 9, 13)
    }
    const cx = W / 2
    const cy = H / 2
    const rings: [number, number, string][] = [
      [250, 190, '#2f4f3a'],
      [232, 174, '#d8a45a'],
      [222, 164, '#f2e6cc'],
      [176, 128, '#c26a2e'],
      [160, 116, '#3d6248'],
      [100, 72, '#efe2c2'],
      [72, 52, '#c26a2e'],
      [40, 28, '#2f4f3a'],
    ]
    for (const [rx, ry, col] of rings) {
      ctx.fillStyle = col
      diamond(ctx, cx, cy, rx, ry)
    }
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = `rgba(${r() < 0.5 ? '60,40,20' : '255,240,215'},${0.04 + r() * 0.05})`
      ctx.fillRect(r() * W, r() * H, 2, 2)
    }
    speckle(ctx, W, H, 16, 6)
    const t = tex(c)
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
    return t
  })
}

/** Terracotta hearth tiles. Tile = 0.6 m. */
export function tileTex() {
  return memo('tiles', () => {
    const W = 256
    const [c, ctx] = cnv(W, W)
    const r = rng(88)
    ctx.fillStyle = '#5a3420'
    ctx.fillRect(0, 0, W, W)
    const n = 4
    const s = W / n
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const l = 38 + r() * 10
        ctx.fillStyle = `hsl(${17 + r() * 6},${52 + r() * 10}%,${l}%)`
        ctx.fillRect(i * s + 2, j * s + 2, s - 4, s - 4)
      }
    }
    speckle(ctx, W, W, 18, 3)
    return tex(c)
  })
}

/** A long pointed leaf for ferns and palms, white so it can be tinted. */
export function bladeTex() {
  return memo('blade', () => {
    const [c, ctx] = cnv(64, 256)
    ctx.beginPath()
    ctx.moveTo(32, 252)
    ctx.bezierCurveTo(4, 180, 6, 60, 32, 4)
    ctx.bezierCurveTo(58, 60, 60, 180, 32, 252)
    const g = ctx.createLinearGradient(0, 0, 64, 0)
    g.addColorStop(0, '#c9d3c0')
    g.addColorStop(0.5, '#ffffff')
    g.addColorStop(1, '#c9d3c0')
    ctx.fillStyle = g
    ctx.fill()
    ctx.strokeStyle = 'rgba(70,90,60,0.55)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(32, 250)
    ctx.lineTo(32, 10)
    ctx.stroke()
    ctx.lineWidth = 1
    for (let y = 40; y < 240; y += 16) {
      ctx.beginPath()
      ctx.moveTo(32, y)
      ctx.lineTo(12, y - 12)
      ctx.moveTo(32, y)
      ctx.lineTo(52, y - 12)
      ctx.stroke()
    }
    return tex(c)
  })
}

function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath()
  ctx.moveTo(x, y - ry)
  ctx.lineTo(x + rx, y)
  ctx.lineTo(x, y + ry)
  ctx.lineTo(x - rx, y)
  ctx.closePath()
  ctx.fill()
}

/** A five-lobed ivy leaf, white so each instance can be tinted. */
export function leafTex() {
  return memo('leaf', () => {
    const S = 128
    const [c, ctx] = cnv(S, S)
    const cx = 64
    const cy = 70
    ctx.beginPath()
    for (let i = 0; i <= 120; i++) {
      const th = (i / 120) * Math.PI * 2
      const phi = th + Math.PI / 2
      const rad = 54 * (0.6 + 0.4 * Math.pow(Math.abs(Math.cos(2.5 * phi)), 0.55))
      const x = cx + Math.cos(th) * rad
      const y = cy + Math.sin(th) * rad * 0.95
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    const g = ctx.createRadialGradient(cx, cy - 6, 4, cx, cy, 60)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(1, '#c8d0c0')
    ctx.fillStyle = g
    ctx.fill()
    ctx.strokeStyle = 'rgba(70,80,60,0.5)'
    ctx.lineWidth = 2
    for (let k = 0; k < 5; k++) {
      const th = -Math.PI / 2 + (k - 2) * ((Math.PI * 2) / 5)
      ctx.beginPath()
      ctx.moveTo(cx, cy + 6)
      ctx.lineTo(cx + Math.cos(th) * 44, cy + Math.sin(th) * 42)
      ctx.stroke()
    }
    return tex(c)
  })
}

export function corkTex() {
  return memo('cork', () => {
    const W = 512
    const [c, ctx] = cnv(W, W)
    const r = rng(31)
    ctx.fillStyle = '#9a7146'
    ctx.fillRect(0, 0, W, W)
    for (let i = 0; i < 9000; i++) {
      const v = r()
      ctx.fillStyle = v < 0.5 ? `rgba(60,35,15,${0.2 + r() * 0.4})` : `rgba(220,180,130,${0.15 + r() * 0.3})`
      ctx.beginPath()
      ctx.arc(r() * W, r() * W, 0.6 + r() * 2.2, 0, Math.PI * 2)
      ctx.fill()
    }
    return tex(c)
  })
}

/** An engraved brass plaque with a label. */
export function plaqueTex(text: string) {
  return memo(`plaque:${text}`, () => {
    const W = 1024
    const H = 200
    const [c, ctx] = cnv(W, H)
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, '#a8843c')
    g.addColorStop(0.35, '#f3dc98')
    g.addColorStop(0.55, '#d3b066')
    g.addColorStop(1, '#9c7834')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = 'rgba(60,40,10,0.7)'
    ctx.lineWidth = 6
    ctx.strokeRect(14, 14, W - 28, H - 28)
    ctx.strokeStyle = 'rgba(255,240,190,0.5)'
    ctx.lineWidth = 2
    ctx.strokeRect(22, 22, W - 44, H - 44)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    let size = 96
    ctx.font = `700 ${size}px "Playfair Display"`
    while (ctx.measureText(text.toUpperCase()).width > W - 110 && size > 40) {
      size -= 4
      ctx.font = `700 ${size}px "Playfair Display"`
    }
    ctx.fillStyle = 'rgba(255,248,222,0.7)'
    ctx.fillText(text.toUpperCase(), W / 2, H / 2 + 4)
    ctx.fillStyle = '#241605'
    ctx.fillText(text.toUpperCase(), W / 2, H / 2 + 1)
    speckle(ctx, W, H, 14, 8)
    return tex(c)
  })
}

export interface TitleFontSpec {
  css: string
  text: string
  weight: number
  style?: 'normal' | 'italic'
  /** 'letters': each letter a little crooked. 'words': for joined-up scripts, each word tilts instead. */
  crooked?: 'letters' | 'words'
  /** 0 = perfectly straight, 1 = the full "unreliable" wobble. */
  crookedness?: number
  /** Extra space between letters, as a fraction of the font size. */
  tracking?: number
}

/** UNRELIABLE NARRATORS in engraved champagne gold, with the tagline beneath. */
export function titleTex(font: TitleFontSpec = { css: '"Playfair Display"', text: 'UNRELIABLE NARRATORS', weight: 700 }) {
  return memo(`title:${JSON.stringify(font)}`, () => {
    const W = 2048
    const H = 600
    const [c, ctx] = cnv(W, H)
    const r = rng(1207)
    const k = font.crookedness ?? 1
    // champagne gold: soft and even, no fiery orange
    const gold = (top: number, bottom: number) => {
      const g = ctx.createLinearGradient(0, top, 0, bottom)
      g.addColorStop(0, '#fbf3dc')
      g.addColorStop(0.35, '#ead5a2')
      g.addColorStop(0.62, '#c9a96c')
      g.addColorStop(0.85, '#e8d4a4')
      g.addColorStop(1, '#bd9b62')
      return g
    }
    const byWord = font.crooked === 'words'
    const pieces = byWord ? font.text.split(' ') : [...font.text]
    ctx.textBaseline = 'alphabetic'
    let size = 200
    let gap = 0
    let widths: number[] = []
    let total = Infinity
    let overL = 0
    let overR = 0
    let ascent = 0
    let descent = 0
    // fit the line in width and height, including swashes that reach past the letters' boxes
    while (size > 50) {
      ctx.font = `${font.style ?? 'normal'} ${font.weight} ${size}px ${font.css}`
      const track = size * (font.tracking ?? 0.08)
      gap = byWord ? ctx.measureText(' ').width * 1.1 : track
      widths = pieces.map((p) => ctx.measureText(p).width + (byWord ? track * (p.length - 1) : 0))
      const first = ctx.measureText(pieces[0])
      const last = ctx.measureText(pieces[pieces.length - 1])
      overL = Math.max(0, first.actualBoundingBoxLeft) + size * 0.06
      overR = Math.max(0, last.actualBoundingBoxRight - widths[widths.length - 1]) + size * 0.06
      total = widths.reduce((a, b) => a + b, 0) + gap * (pieces.length - 1) + overL + overR
      const all = ctx.measureText(font.text)
      ascent = all.actualBoundingBoxAscent
      descent = all.actualBoundingBoxDescent
      if (total <= W - 260 && ascent + descent <= 260) break
      size -= 4
    }
    const track = size * (font.tracking ?? 0.08)
    const baseline = 255 + (ascent - descent) / 2
    let x = (W - total) / 2 + overL
    pieces.forEach((piece, i) => {
      const w = widths[i]
      if (piece !== ' ') {
        // intentionally imperfect, as the brief says, but only just
        const rot = k * (byWord ? (i === 0 ? -0.03 : 0.025) : (r() - 0.5) * 0.08 + (i === 6 ? 0.1 : 0) + (i === 14 ? -0.08 : 0))
        const dy = k * (byWord ? (i === 0 ? -6 : 8) : (r() - 0.5) * 16 + (i === 9 ? 8 : 0))
        ctx.save()
        ctx.translate(x + w / 2, baseline + dy)
        ctx.rotate(rot)
        if (byWord && track) ctx.letterSpacing = `${track}px`
        // a soft engraved shadow, then the gold
        ctx.fillStyle = 'rgba(16,10,4,0.6)'
        ctx.fillText(piece, -w / 2 + 2, 3)
        ctx.fillStyle = gold(-ascent, descent + 4)
        ctx.fillText(piece, -w / 2, 0)
        ctx.restore()
      }
      x += w + gap
    })
    ctx.save()
    ctx.font = 'italic 400 88px "EB Garamond", "Playfair Display"'
    ctx.textAlign = 'center'
    ctx.translate(W / 2, 478)
    ctx.rotate(-0.006 * k)
    ctx.fillStyle = 'rgba(16,10,4,0.55)'
    ctx.fillText('two readers, two truths', 2, 3)
    ctx.fillStyle = gold(-60, 10)
    ctx.fillText('two readers, two truths', 0, 0)
    ctx.restore()
    const t = tex(c)
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
    return t
  })
}

/** The night-landscape oil painting above the mantel. */
export function paintingTex() {
  return memo('painting', () => {
    const W = 512
    const H = 400
    const [c, ctx] = cnv(W, H)
    const r = rng(77)
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62)
    sky.addColorStop(0, '#111733')
    sky.addColorStop(0.6, '#363052')
    sky.addColorStop(1, '#7a5350')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,240,210,${0.3 + r() * 0.6})`
      ctx.fillRect(r() * W, r() * H * 0.45, 1.5, 1.5)
    }
    const mg = ctx.createRadialGradient(380, 92, 6, 380, 92, 80)
    mg.addColorStop(0, 'rgba(255,240,200,0.55)')
    mg.addColorStop(1, 'rgba(255,240,200,0)')
    ctx.fillStyle = mg
    ctx.fillRect(280, 0, 200, 200)
    ctx.fillStyle = '#f6ecd0'
    ctx.beginPath()
    ctx.arc(380, 92, 24, 0, Math.PI * 2)
    ctx.fill()
    const hills = (y: number, amp: number, col: string, seed: number) => {
      const rr = rng(seed)
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.moveTo(0, H)
      for (let x = 0; x <= W; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.012 + seed) * amp + rr() * 6)
      ctx.lineTo(W, H)
      ctx.fill()
    }
    hills(230, 22, '#232a3c', 1)
    ctx.fillStyle = '#141824'
    const castle: [number, number, number, number][] = [
      [140, 160, 18, 70],
      [160, 185, 60, 45],
      [220, 150, 16, 80],
      [236, 178, 40, 52],
    ]
    for (const [x, y, w, h] of castle) ctx.fillRect(x, y, w, h)
    for (const [x, y, w] of [[140, 160, 18], [220, 150, 16]] as const) {
      ctx.beginPath()
      ctx.moveTo(x - 3, y)
      ctx.lineTo(x + w / 2, y - 30)
      ctx.lineTo(x + w + 3, y)
      ctx.fill()
    }
    ctx.fillStyle = '#f2b45e'
    for (const [x, y] of [[146, 180], [226, 172], [180, 200], [250, 196], [196, 200]]) ctx.fillRect(x, y, 4, 6)
    hills(250, 14, '#161c22', 2)
    const lake = ctx.createLinearGradient(0, 290, 0, H)
    lake.addColorStop(0, '#2a2c44')
    lake.addColorStop(1, '#0f121c')
    ctx.fillStyle = lake
    ctx.fillRect(0, 290, W, H - 290)
    ctx.fillStyle = 'rgba(255,236,190,0.35)'
    for (let y = 296; y < H; y += 6) ctx.fillRect(380 - 18 + r() * 10, y, 24 + r() * 14, 2)
    speckle(ctx, W, H, 26, 12)
    return tex(c)
  })
}

/** Front cover of a face-out book on the Currently Reading shelf. */
export function coverTex(o: { title?: string; author?: string; color: string; owner: string; month: string }) {
  return memo(`cover:${JSON.stringify(o)}`, () => {
    const W = 512
    const H = 740
    const [c, ctx] = cnv(W, H)
    ctx.fillStyle = o.color
    ctx.fillRect(0, 0, W, H)
    const v = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 460)
    v.addColorStop(0, 'rgba(255,230,200,0.08)')
    v.addColorStop(1, 'rgba(0,0,0,0.45)')
    ctx.fillStyle = v
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#d4af62'
    ctx.lineWidth = 4
    ctx.strokeRect(26, 26, W - 52, H - 52)
    ctx.lineWidth = 1.5
    ctx.strokeRect(38, 38, W - 76, H - 76)
    ctx.fillStyle = '#e8c878'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    if (o.title) {
      let size = 62
      let lines: string[] = []
      do {
        ctx.font = `700 ${size}px "Playfair Display"`
        lines = wrap(ctx, o.title, W - 120)
        size -= 4
      } while (lines.length > 4 && size > 30)
      const lh = size * 1.18
      let y = 270 - ((lines.length - 1) * lh) / 2
      for (const l of lines) {
        ctx.fillText(l, W / 2, y)
        y += lh
      }
      if (o.author) {
        ctx.font = 'italic 400 32px "Lora"'
        ctx.fillText(o.author, W / 2, Math.max(y + 30, 450))
      }
    } else {
      ctx.font = '700 230px "Playfair Display"'
      ctx.fillText('?', W / 2, 380)
      ctx.font = 'italic 400 34px "Lora"'
      ctx.fillText('still choosing', W / 2, 460)
    }
    ctx.font = '400 40px "Playfair Display"'
    ctx.fillText('❦', W / 2, 560)
    ctx.font = '600 26px "Playfair Display"'
    ctx.fillText(`${o.owner.toUpperCase()} · ${o.month.toUpperCase()}`, W / 2, 640)
    speckle(ctx, W, H, 18, 2)
    const t = tex(c)
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
    return t
  })
}

/** A small paper card with handwritten-style serif lines. */
export function cardTex(lines: string[], key: string) {
  return memo(`card:${key}:${lines.join('|')}`, () => {
    const W = 512
    const H = 320
    const [c, ctx] = cnv(W, H)
    ctx.fillStyle = '#efe1c2'
    ctx.fillRect(0, 0, W, H)
    const v = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 320)
    v.addColorStop(0, 'rgba(255,255,255,0)')
    v.addColorStop(1, 'rgba(120,80,30,0.28)')
    ctx.fillStyle = v
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#3b2814'
    ctx.textAlign = 'center'
    ctx.font = 'italic 400 40px "Lora"'
    lines.forEach((l, i) => ctx.fillText(l, W / 2, 120 + i * 56))
    speckle(ctx, W, H, 14, 5)
    return tex(c)
  })
}

export function blobTex() {
  return memo('blob', () => {
    const S = 128
    const [c, ctx] = cnv(S, S)
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62)
    g.addColorStop(0, 'rgba(0,0,0,0.55)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, S, S)
    return tex(c)
  })
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w
    if (ctx.measureText(next).width > max && cur) {
      lines.push(cur)
      cur = w
    } else cur = next
  }
  if (cur) lines.push(cur)
  return lines
}
