// Read-only check of the real Firebase settings and rules (creates nothing).
// Needs the dev server running with app/.env.local.
import { chromium } from 'playwright'
const base = (process.env.BASE || 'http://localhost:5173/') + '?no3d&skip'
const browser = await chromium.launch()
const page = await browser.newPage()
const msgs = []
page.on('console', (m) => m.text().includes('[library]') && msgs.push(m.text().slice(0, 200)))
await page.goto(base)
await page.waitForFunction(() => !!window.__firebaseCheck, null, { timeout: 60000, polling: 500 })
const res = await page.evaluate(() => window.__firebaseCheck())
console.log(JSON.stringify(res, null, 2))
if (msgs.length) console.log(msgs.join('\n'))
await browser.close()
