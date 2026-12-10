# Build plan

## Decisions (9 Dec 2026)

| Topic | Decision |
|---|---|
| What it is | Khushi's book club (see `SPEC.md`) as a real-time 3D library, with the feel of Focustown |
| Look | Her palette (creams, browns, oranges, pops of green), bright by day; Focustown's simple, chunky shapes. See `FEEDBACK.md` |
| Day and night | Night is the same room a touch darker plus twinkling pale-yellow lights. Follows the clock (7pm–6am), ☀/☾ button to switch |
| Characters | Yes. Cute big-headed characters built in code, visible to each other live. Tap to walk, no joystick |
| Door | Her Slack note wins on scale (huge, palace-like, ivy, columns); the prompt's details stay (ajar, amber light, crooked gold letters) |
| Opening the box | Both online at once, both holding their side |
| Opening the session | A candle on the journal that either person lights on meeting day; it unseals the emoji reviews |
| Backend | Firebase Realtime Database + Auth (setup in `FIREBASE.md`), switched on by env vars; without them the app keeps data in the browser. Hosting on Render |
| Photos | Shrunk in the browser and stored in the database under `photos/`, fetched only when shown (no card on file needed) |

## Stack

Vite + React + TypeScript · Three.js via React Three Fiber, drei, postprocessing · zustand ·
book pages are HTML (crisp text, real typing) with CSS 3D page turns · fonts Playfair Display + Lora.
Textures are drawn in code for now; hero models can be upgraded later (Meshy/Tripo, CC0 packs).

## Milestones

1. **The door and the room** ✅ (9 Dec 2026) — palace door, door opening, library with every station in place,
   armchair login with PIN, characters walking and sitting, Currently Reading working end to end,
   the lamp and activity drawer, the session candle (unseals emoji reviews).
2. **The Session journal** — Pitch, Deep Dive, Cast Your Book, Jury Vote stamp, Worst Character tally.
3. **The shelves** — Archive (verdict tints, wildcard stars), DNF Wall with amnesty counter, Ripple List.
4. **The ceremonies** — Book Envelope reveal with confetti, The Unreliables awards, profile stats in the chairs.
5. **Real world** — Firebase, live presence across devices, sound, polish, deploy, try on her iPad.

## Running it

```
cd app
npm install
npm run dev        # opens on http://localhost:5173 (and your LAN address for phones)
```

**Trying both readers on one computer:** open two tabs. Sit as Khushi in one and Karan in the other;
each sees the other's character walk around live, and the lamp glows for the other person's news.

Dev shortcuts (local only): `?skip` starts inside the library, `?me=khushi` logs in as Khushi,
`?focus=archive` jumps to a station, `?open=currentRead:khushi` opens a book, `?nofx` turns off
post-processing, `?day` / `?night` forces the time of day, `?titleFont=fell` tries another gate font.

Checking visually: `npm run shot -- "name|me=khushi|phone|7000"` saves a headless screenshot to
`shots/`; `node scripts/flow.mjs` runs the whole flow (door → chair → PIN → second reader → writing).

## Where things live

| What | File |
|---|---|
| Room layout, chair positions | `src/world/layout.ts` |
| Each station: label, camera framing, where your character stands | `src/world/stations.ts` |
| The door and palace facade, ivy, lanterns | `src/world/Exterior.tsx` |
| Bookcases, filler books, the shelf stations | `src/world/Shelves.tsx` |
| Fireplace, mantel, envelope box, painting, trophies | `src/world/Hearth.tsx` |
| Armchairs, tea table, lamp, card catalogue | `src/world/Furniture.tsx` |
| Characters' looks (hair, outfit, colours) | `LOOKS` in `src/world/Character.tsx` |
| Gate lettering font | `src/world/style.ts` |
| Chandelier, candles, fairy lights, plants | `Chandelier.tsx`, `Candles.tsx`, `FairyLights.tsx`, `Plants.tsx` in `src/world/` |
| The painting | `public/art/bookworm.jpg` |
| Painted textures (stone, wood, rug, gold title) | `src/world/textures.ts` |
| Book pages | `src/ui/*.tsx` |
| Data: browser or Firebase | `src/data/db.ts`, `src/data/firebase.ts`, `src/data/auth.ts`, `src/net/presence.ts` |
| Database security rules | `firebase/database.rules.json` |
