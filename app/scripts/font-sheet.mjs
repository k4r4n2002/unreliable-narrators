// Builds shots/title-fonts.png: the gate title in each candidate lettering, for Khushi to pick.
// First render each option: npm run shot -- "font-garamond|titleFont=garamond&night|desktop|16000"
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'

const opts = [
  ['garamondCaps', 'A · Garamond capitals, widely spaced'],
  ['garamond', 'B · Garamond'],
  ['garamondItalic', 'C · Garamond italic'],
]
const img = (n) => `data:image/png;base64,${readFileSync(`shots/font-${n}.png`).toString('base64')}`
const html = `<!doctype html><html><body style="margin:0;background:#120c08;font-family:Georgia,serif;color:#f3dfb4;padding:24px">
<div style="font-size:26px;margin:0 0 18px 6px">Garamond, clean and classy: which one?</div>
<div style="display:grid;gap:16px">
${opts
  .map(
    ([k, label]) => `<div><div style="font-size:17px;margin:0 0 6px 6px">${label}</div>
<div style="width:620px;height:170px;overflow:hidden;border-radius:10px;position:relative">
<img src="${img(k)}" style="position:absolute;left:-410px;top:-140px;width:1440px"></div></div>`,
  )
  .join('')}
</div></body></html>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 668, height: 700 } })
await page.setContent(html)
await page.waitForTimeout(300)
await page.screenshot({ path: 'shots/title-fonts.png', fullPage: true })
await browser.close()
console.log('wrote shots/title-fonts.png')
