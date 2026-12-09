import type { TitleFontSpec } from './textures'

/**
 * Choices Khushi is likely to change, in one place.
 */

export type TitleFont = 'garamondCaps' | 'garamond' | 'garamondItalic'

/**
 * The lettering above the gate. Khushi, round 2: "Garamond… clean, classy basically. And even the
 * colours, they're off." So: Garamond, champagne gold, only the faintest crookedness.
 */
const DEFAULT_TITLE_FONT: TitleFont = 'garamondCaps'

const GARAMOND = '"EB Garamond"'

export const TITLE_FONTS: Record<TitleFont, TitleFontSpec & { label: string }> = {
  garamondCaps: { css: GARAMOND, text: 'UNRELIABLE NARRATORS', weight: 500, tracking: 0.16, crookedness: 0.25, label: 'Garamond capitals, widely spaced' },
  garamond: { css: GARAMOND, text: 'Unreliable Narrators', weight: 500, tracking: 0.03, crookedness: 0.25, crooked: 'words', label: 'Garamond' },
  garamondItalic: { css: GARAMOND, text: 'Unreliable Narrators', weight: 500, style: 'italic', tracking: 0.02, crookedness: 0.25, crooked: 'words', label: 'Garamond italic' },
}

function pick(): TitleFont {
  if (import.meta.env.DEV) {
    const q = new URLSearchParams(location.search).get('titleFont')
    if (q && q in TITLE_FONTS) return q as TitleFont
  }
  return DEFAULT_TITLE_FONT
}

export const TITLE_FONT = pick()
