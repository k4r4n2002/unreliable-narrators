import { TITLE_FONT, TITLE_FONTS } from './style'

/** Wait for the fonts so the gold lettering and plaques (painted on canvases) use them. */
export const fontsReady: Promise<void> = (async () => {
  if (!('fonts' in document)) return
  const title = TITLE_FONTS[TITLE_FONT]
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load(`${title.style ?? 'normal'} ${title.weight} 64px ${title.css}`),
        document.fonts.load('italic 400 64px "EB Garamond"'),
        document.fonts.load('700 64px "Playfair Display"'),
        document.fonts.load('600 64px "Playfair Display"'),
        document.fonts.load('italic 400 64px "Playfair Display"'),
        document.fonts.load('400 64px "Lora"'),
        document.fonts.load('italic 400 64px "Lora"'),
      ]),
      new Promise((r) => setTimeout(r, 4000)),
    ])
  } catch {
    /* fall back to Georgia */
  }
})()
