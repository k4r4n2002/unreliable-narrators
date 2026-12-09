// Screenshot the app in a headless browser so changes can be checked visually.
// Usage: node scripts/shot.mjs "name|query|desktop|4000" "name2|me=khushi&skip|phone|6000"
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const base = process.env.BASE || 'http://localhost:5173/'
const sizes = {
  desktop: { width: 1440, height: 900 },
  ipad: { width: 1180, height: 820 },
  phone: { width: 390, height: 844 },
}
const shots = process.argv.slice(2).map((a) => {
  const [name, query = '', size = 'desktop', wait = '4000', click = ''] = a.split('|')
  return { name, query, size, wait: Number(wait), click }
})

mkdirSync('shots', { recursive: true })
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
for (const s of shots) {
  const phone = s.size === 'phone'
  const ctx = await browser.newContext({ viewport: sizes[s.size], deviceScaleFactor: 1, hasTouch: phone, isMobile: phone })
  const page = await ctx.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text().slice(0, 300)}`)
  })
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  await page.goto(base + (s.query ? `?${s.query}` : ''))
  await page.waitForTimeout(s.wait)
  if (s.click) {
    for (const step of s.click.split(';')) {
      const [x, y, w] = step.split(',').map(Number)
      await page.mouse.click(x, y)
      await page.waitForTimeout(w || 1500)
    }
  }
  await page.screenshot({ path: `shots/${s.name}.png` })
  console.log(`${s.name}: ${errors.length ? '\n  ' + [...new Set(errors)].slice(0, 10).join('\n  ') : 'ok'}`)
  await ctx.close()
}
await browser.close()
