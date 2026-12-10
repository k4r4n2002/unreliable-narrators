// Two browsers (separate devices, as far as Firebase can tell) against the Firebase emulator:
// both readers create PINs, see each other live, share writing, the rules hold, a reload stays
// signed in, and a stranger can't get in. Uses ?no3d so it runs fast without rendering the room.
// Needs: emulator running, and `vite --mode emulator --port 5174`.
import { chromium } from 'playwright'

const base = (process.env.BASE || 'http://localhost:5174/') + '?no3d&skip'
const browser = await chromium.launch()
const results = []
const check = (name, ok, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? `  (${detail})` : ''}`)
const errors = []

async function device(tag) {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 760 } })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(`${tag} pageerror: ${e.message}`))
  page.on('console', (m) => {
    const t = m.text()
    if (m.type() === 'error' || t.includes('[library]')) errors.push(`${tag} ${m.type()}: ${t.slice(0, 200)}`)
  })
  await page.goto(base)
  await page.waitForFunction(() => !!window.__store && !!window.__db, null, { timeout: 60000, polling: 500 })
  await page.waitForTimeout(1500)
  return { ctx, page }
}
const state = (p) =>
  p.evaluate(() => {
    const s = window.__store.getState()
    return { me: s.me, overlay: s.overlay?.kind, others: Object.keys(s.others), otherEnd: Object.values(s.others)[0]?.intent?.end }
  })
const openCard = (p, who) => p.evaluate((who) => window.__store.getState().open({ kind: 'pin', who }), who)
async function typePin(page, pin) {
  for (const d of pin) await page.keyboard.press(d)
  await page.waitForTimeout(2500)
}
const sub = (p) => p.evaluate(() => document.querySelector('.lc-sub')?.textContent)
const month = (() => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
})()

try {
// Khushi, on her phone, chooses a PIN
const A = await device('khushi')
await openCard(A.page, 'khushi')
await A.page.waitForTimeout(1000)
check('Khushi is asked to choose a PIN the first time', (await sub(A.page))?.includes('Choose'), await sub(A.page))
await typePin(A.page, '1234')
await typePin(A.page, '1234')
check('Khushi is seated after creating her PIN', (await state(A.page)).me === 'khushi', JSON.stringify(await state(A.page)))

// Karan, on his phone
const B = await device('karan')
await openCard(B.page, 'karan')
await B.page.waitForTimeout(1000)
await typePin(B.page, '5678')
await typePin(B.page, '5678')
check('Karan is seated after creating his PIN', (await state(B.page)).me === 'karan', JSON.stringify(await state(B.page)))
await A.page.waitForTimeout(2000)
check('Khushi sees Karan in the library', (await state(A.page)).others.includes('karan'), JSON.stringify(await state(A.page)))
check('Karan sees Khushi in the library', (await state(B.page)).others.includes('khushi'), JSON.stringify(await state(B.page)))

// Karan walks to the Archive; Khushi sees where he's going
await B.page.evaluate(() => window.__store.getState().focusStation('archive'))
await A.page.waitForTimeout(2000)
const end = (await state(A.page)).otherEnd
check('Khushi sees Karan walk to the Archive', end && Math.abs(end.x - 6.0) < 0.01, JSON.stringify(end))

// Khushi writes in her book; it reaches Karan's phone, and his lamp has the news
await A.page.evaluate(() => window.__store.getState().open({ kind: 'currentRead', owner: 'khushi' }))
await A.page.waitForTimeout(2500)
await A.page.fill('.title-field', 'The Secret History')
await A.page.locator('.title-field').blur()
await B.page.waitForTimeout(2000)
const seen = await B.page.evaluate((m) => window.__db.get(`months/${m}/reads/khushi`), month)
check("Khushi's title appears on Karan's phone", seen?.title === 'The Secret History', JSON.stringify(seen))
const lamp = await B.page.evaluate(() => Object.values(window.__db.get('activity') ?? {}).map((a) => a.text))
check("Karan's lamp has Khushi's news", lamp.some((t) => t.includes('The Secret History')), JSON.stringify(lamp))

// a photo, stored on its own path, reaches the other phone too
await A.page.evaluate((m) => window.__db.set(`photos/${m}/khushi`, 'data:image/jpeg;base64,AAAA'), month)
const photo = await B.page.evaluate(
  (m) =>
    new Promise((r) => {
      const off = window.__db.subscribe(`photos/${m}/khushi`, (v) => v && (off(), r(v)))
      setTimeout(() => r(null), 4000)
    }),
  month,
)
check("Khushi's shelf photo reaches Karan's phone", photo === 'data:image/jpeg;base64,AAAA', String(photo).slice(0, 40))

// the rules: Karan can't overwrite Khushi's book
await B.page.evaluate((m) => window.__db.update(`months/${m}/reads/khushi`, { title: 'Hacked' }), month)
await A.page.waitForTimeout(2000)
const still = await A.page.evaluate((m) => window.__db.get(`months/${m}/reads/khushi`)?.title, month)
check("Karan can't edit Khushi's book", still === 'The Secret History', still)

// Khushi reloads: she's remembered and sits straight down
await A.page.reload()
await A.page.waitForFunction(() => !!window.__store, null, { timeout: 60000, polling: 500 })
await A.page.waitForTimeout(1500)
await openCard(A.page, 'khushi')
await A.page.waitForTimeout(2500)
check('After a reload Khushi sits straight down (no PIN)', (await state(A.page)).me === 'khushi', JSON.stringify(await state(A.page)))

// A stranger with the link can't get in or read anything
const C = await device('stranger')
await openCard(C.page, 'khushi')
await C.page.waitForTimeout(1500)
check('A stranger is asked for the existing PIN, not to make a new one', (await sub(C.page))?.includes('Your PIN'), await sub(C.page))
await typePin(C.page, '0000')
check('A wrong PIN is refused', (await state(C.page)).me === null && (await sub(C.page))?.includes('not it'), await sub(C.page))
const peek = await C.page.evaluate((m) => window.__db.get(`months/${m}/reads/khushi`), month)
check("A stranger's browser can't read the club's data", peek === null, JSON.stringify(peek))

// Karan closes the app: he leaves Khushi's library
await B.ctx.close()
await A.page.waitForTimeout(4000)
check('When Karan closes the app, he leaves the room', !(await state(A.page)).others.includes('karan'), JSON.stringify(await state(A.page)))

} catch (e) {
  errors.push(`test stopped early: ${e.message.split('\n')[0]}`)
}
console.log(results.join('\n'))
console.log(errors.length ? `\nconsole/page messages:\n${[...new Set(errors)].slice(0, 15).join('\n')}` : '\nno errors')
await browser.close()
