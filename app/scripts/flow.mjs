// End-to-end check of the real flow: door → enter → choose chair → PIN → walk → second reader live.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

mkdirSync('shots', { recursive: true })
const base = process.env.BASE || 'http://localhost:5173/'
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
const errors = []
const watch = (p, tag) => {
  p.on('pageerror', (e) => errors.push(`${tag} pageerror: ${e.message}`))
  p.on('console', (m) => m.type() === 'error' && errors.push(`${tag} console: ${m.text().slice(0, 200)}`))
}
const state = (p) => p.evaluate(() => {
  const s = window.__un?.store.getState()
  return s && { phase: s.phase, me: s.me, focus: s.focus, overlay: s.overlay?.kind, others: Object.keys(s.others) }
})

// Khushi arrives at the door and taps it
const a = await ctx.newPage()
watch(a, 'A')
await a.goto(base)
await a.waitForTimeout(5000)
await a.mouse.click(640, 520) // the door
await a.waitForTimeout(3200)
await a.screenshot({ path: 'shots/flow-1-opening.png' })
await a.waitForTimeout(9000)
console.log('after entering:', await state(a))

// she taps her chair (find it on screen by projecting its position)
const chairXY = await a.evaluate(() => {
  const { camera } = window.__un
  const v = camera.position.clone().set(-2.3, 0.6, -2.35).project(camera)
  return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]
})
await a.mouse.click(chairXY[0], chairXY[1])
await a.waitForTimeout(1500)
console.log('after chair tap:', await state(a))
await a.keyboard.type('1234')
await a.waitForTimeout(1200)
await a.keyboard.type('1234')
await a.waitForTimeout(2500)
console.log('after PIN:', await state(a))
await a.screenshot({ path: 'shots/flow-2-seated.png' })

// Karan joins in another tab and walks to the Archive
const b = await ctx.newPage()
watch(b, 'B')
await b.goto(`${base}?me=karan`)
await b.waitForTimeout(6000)
await b.evaluate(() => window.__un.store.getState().focusStation('archive'))
await a.waitForTimeout(1800)
await a.screenshot({ path: 'shots/flow-3-karan-walking.png' })
console.log('A sees:', await state(a))

// Khushi opens her book and writes a pairing
await a.evaluate(() => window.__un.store.getState().focusStation('currentlyReading'))
await a.waitForTimeout(2500)
await a.evaluate(() => window.__un.store.getState().open({ kind: 'currentRead', owner: 'khushi' }))
await a.waitForTimeout(2500)
await a.fill('.title-field', 'The Secret History')
await a.waitForTimeout(400)
await a.click('.stamp-toggle >> text=fragrance')
await a.fill('textarea.field', 'old paper, bergamot and a little cold smoke')
await a.waitForTimeout(1500)
await a.screenshot({ path: 'shots/flow-4-writing.png' })
await a.keyboard.press('Escape')
await a.waitForTimeout(2500)
await a.screenshot({ path: 'shots/flow-5-cover.png' })

// on Karan's side, the lamp should be glowing and the drawer should show it
await b.evaluate(() => window.__un.store.getState().open({ kind: 'activity' }))
await b.waitForTimeout(2000)
await b.screenshot({ path: 'shots/flow-6-drawer.png' })

console.log(errors.length ? errors.join('\n') : 'no errors')
await browser.close()
