// Builds shots/title-fonts.png: the gate title in each candidate font, for Khushi to pick.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
const opts = [
  ['playfair', 'Before: Playfair capitals'],
  ['pinyon', 'A · Calligraphy, like an engraved invitation'],
  ['berkshire', 'B · Storybook swash, like a fairy-tale cover'],
  ['cormorant', 'C · Literary italic, like a classic novel'],
  ['fraktur', 'D · Gothic blackletter, old and dramatic'],
  ['uncial', 'E · Medieval storybook'],
]
const img = (n) => `data:image/png;base64,${readFileSync(`shots/font-${n}.png`).toString('base64')}`
const html = `<!doctype html><html><body style="margin:0;background:#120c08;font-family:Georgia,serif;color:#f3dfb4;padding:24px">
<div style="font-size:26px;margin:0 0 18px 6px">Which lettering for the gate?</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
${opts.map(([k, label], i) => `<div style="${i === 0 ? 'opacity:.75' : ''}"><div style="font-size:17px;margin:0 0 6px 6px">${label}</div>
<div style="width:620px;height:170px;overflow:hidden;border-radius:10px;position:relative">
<img src="${img(k)}" style="position:absolute;left:-410px;top:-140px;width:1440px"></div></div>`).join('')}
</div></body></html>`
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1304, height: 760 } })
await page.setContent(html)
await page.waitForTimeout(300)
await page.screenshot({ path: 'shots/title-fonts.png', fullPage: true })
await browser.close()
console.log('wrote shots/title-fonts.png')
