// Browser-only mode (no Firebase settings): two tabs in one browser share data and presence.
import { chromium } from 'playwright'
const base = (process.env.BASE || 'http://localhost:5173/') + '?no3d&skip'
const browser = await chromium.launch()
const ctx = await browser.newContext()
const errors = []
const open = async (tag) => {
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push(`${tag}: ${e.message}`))
  await p.goto(base)
  await p.waitForFunction(() => !!window.__store, null, { polling: 500, timeout: 60000 })
  await p.waitForTimeout(1000)
  return p
}
const pin = async (p, who, code) => {
  await p.evaluate((who) => window.__store.getState().open({ kind: 'pin', who }), who)
  await p.waitForTimeout(800)
  for (const d of code + code) { await p.keyboard.press(d); await p.waitForTimeout(250) }
  await p.waitForTimeout(1500)
}
const A = await open('A'); await pin(A, 'khushi', '1234')
const B = await open('B'); await pin(B, 'karan', '5678')
await A.waitForTimeout(2500)
const a = await A.evaluate(() => ({ me: window.__store.getState().me, others: Object.keys(window.__store.getState().others) }))
await A.evaluate(() => window.__db.update('months/test/reads/khushi', { title: 'Rebecca' }))
await B.waitForTimeout(800)
const t = await B.evaluate(() => window.__db.get('months/test/reads/khushi')?.title)
console.log(a.me === 'khushi' ? 'PASS' : 'FAIL', ' Khushi signs in with a PIN', JSON.stringify(a))
console.log(a.others.includes('karan') ? 'PASS' : 'FAIL', ' the other tab shows up live')
console.log(t === 'Rebecca' ? 'PASS' : 'FAIL', ' writing reaches the other tab', t)
console.log(errors.length ? errors.join('\n') : 'no errors')
await browser.close()
