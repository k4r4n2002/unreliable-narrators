import type { TitleFontSpec } from './textures'

/**
 * Choices Khushi is likely to change, in one place.
 */

export type TitleFont = 'pinyon' | 'berkshire' | 'cormorant' | 'fraktur' | 'uncial' | 'cinzel' | 'playfair'

/** The lettering above the gate. Options are compared in shots/title-fonts.png. */
const DEFAULT_TITLE_FONT: TitleFont = 'berkshire'

export const TITLE_FONTS: Record<TitleFont, TitleFontSpec & { label: string }> = {
  pinyon: { css: '"Pinyon Script"', text: 'Unreliable Narrators', weight: 400, crooked: 'words', label: 'Calligraphy, like an engraved invitation' },
  berkshire: { css: '"Berkshire Swash"', text: 'Unreliable Narrators', weight: 400, crooked: 'words', label: 'Storybook swash, like a fairy-tale cover' },
  cormorant: { css: '"Cormorant Garamond"', text: 'Unreliable Narrators', weight: 700, style: 'italic', crooked: 'words', label: 'Literary italic, like a classic novel' },
  fraktur: { css: '"UnifrakturMaguntia"', text: 'Unreliable Narrators', weight: 400, label: 'Gothic blackletter, old and dramatic' },
  uncial: { css: '"Uncial Antiqua"', text: 'Unreliable Narrators', weight: 400, label: 'Medieval storybook' },
  cinzel: { css: '"Cinzel Decorative"', text: 'Unreliable Narrators', weight: 700, label: 'Decorative capitals (round 1)' },
  playfair: { css: '"Playfair Display"', text: 'UNRELIABLE NARRATORS', weight: 700, label: 'Playfair capitals (the original)' },
}

function pick(): TitleFont {
  if (import.meta.env.DEV) {
    const q = new URLSearchParams(location.search).get('titleFont')
    if (q && q in TITLE_FONTS) return q as TitleFont
  }
  return DEFAULT_TITLE_FONT
}

export const TITLE_FONT = pick()
