import type { Spot } from './nav'
import { CHAIRS, LAMP } from './layout'

export type StationId =
  | 'currentlyReading'
  | 'session'
  | 'dnf'
  | 'archive'
  | 'ripple'
  | 'envelope'
  | 'trophies'
  | 'lamp'
  | 'chair-khushi'
  | 'chair-karan'

export interface StationDef {
  id: StationId
  label: string
  hint: string
  /** What will live here, shown while the station is still being built. */
  about: string
  built: boolean
  /** Camera framing: the centre of the thing to look at and how much of it must fit. */
  center: [number, number, number]
  size: [number, number]
  /** Direction from the target towards the camera (normalised later). */
  view?: [number, number, number]
  spot: Spot
}

const FACE_WALL = Math.PI // looking towards -z, i.e. at the back wall

export const STATIONS: Record<StationId, StationDef> = {
  currentlyReading: {
    id: 'currentlyReading',
    label: 'Currently Reading',
    hint: 'Tap a book to open it',
    about: "This month's two books, one each.",
    built: true,
    center: [-4.175, 1.6, -4.4],
    size: [3.4, 3.8],
    view: [0, 0.18, 1],
    spot: { x: -4.2, z: -3.95, rotY: FACE_WALL, anim: 'browse' },
  },
  session: {
    id: 'session',
    label: 'The Session',
    hint: 'Tap the journal to open it',
    about:
      "This month's journal: The Pitch, The Deep Dive, Cast Your Book, The Jury Vote with its rubber stamp, and The Worst Character Competition with its running tally on the inside back cover.",
    built: false,
    center: [-4.6, 1.35, -4.4],
    size: [3.2, 3.0],
    view: [0, 0.2, 1],
    spot: { x: -5.35, z: -3.95, rotY: FACE_WALL, anim: 'read' },
  },
  dnf: {
    id: 'dnf',
    label: 'The DNF Wall',
    hint: 'Books we gave up on, no guilt',
    about:
      'Abandoned books lying face-down. Each opens to a weathered page: who gave up, when, and why. One amnesty per person per quarter.',
    built: false,
    center: [-7.6, 1.45, -4.4],
    size: [3.9, 3.2],
    view: [0, 0.2, 1],
    spot: { x: -6.85, z: -3.95, rotY: FACE_WALL, anim: 'browse' },
  },
  archive: {
    id: 'archive',
    label: 'The Archive',
    hint: 'Swipe along the shelf',
    about:
      'Every book the club has read, spines tinted by the jury verdict, with gold stars on the Wildcard months.',
    built: false,
    center: [6.05, 1.5, -4.4],
    size: [7.6, 3.4],
    view: [0, 0.18, 1],
    spot: { x: 6.0, z: -3.95, rotY: FACE_WALL, anim: 'browse' },
  },
  ripple: {
    id: 'ripple',
    label: 'The Ripple List',
    hint: 'Things our books sparked',
    about:
      'A corkboard of pinned notes: a book, film, song, place or idea sparked by a current read, who added it and which book triggered it.',
    built: false,
    center: [7.6, 1.15, -4.4],
    size: [3.2, 2.7],
    view: [0, 0.2, 1],
    spot: { x: 6.75, z: -3.95, rotY: FACE_WALL - 0.35, anim: 'browse' },
  },
  envelope: {
    id: 'envelope',
    label: 'The Book Envelope',
    hint: 'Next month’s picks, sealed',
    about:
      'Each of you locks in your next pick. When both are in, the box glows amber, and you open it together.',
    built: false,
    center: [0, 1.35, -4.3],
    size: [2.6, 2.8],
    view: [0, 0.18, 1],
    spot: { x: 0, z: -3.7, rotY: FACE_WALL, anim: 'idle' },
  },
  trophies: {
    id: 'trophies',
    label: 'The Unreliables',
    hint: 'Our annual awards',
    about:
      'One trophy per year. Best Book, Most Surprising Pick, Most Regretted Read, Character We’d Want to Have Dinner With, The One That Still Haunts Us.',
    built: false,
    center: [0, 5.3, -4.35],
    size: [3.6, 1.3],
    view: [0, -0.3, 1],
    spot: { x: 0.55, z: -3.7, rotY: FACE_WALL, anim: 'lookUp' },
  },
  lamp: {
    id: 'lamp',
    label: 'The Reading Lamp',
    hint: 'It glows when there’s news',
    about: 'Everything new from both of you, in the card catalogue.',
    built: true,
    center: [LAMP.x - 0.25, 1.0, LAMP.z + 0.35],
    size: [2.8, 2.4],
    view: [-1, 0.25, 0.5],
    spot: { x: 8.4, z: -2.6, rotY: Math.PI / 2, anim: 'idle' },
  },
  'chair-khushi': {
    id: 'chair-khushi',
    label: "Khushi's Chair",
    hint: '',
    about: 'Your stats: books read, verdicts, DNFs, wildcards, awards and your favourite emoji.',
    built: false,
    center: [CHAIRS.khushi.x + 0.2, 0.85, CHAIRS.khushi.z],
    size: [2.2, 1.8],
    view: [0.45, 0.35, 1],
    spot: { x: CHAIRS.khushi.x, z: CHAIRS.khushi.z, rotY: CHAIRS.khushi.rotY, anim: 'sit' },
  },
  'chair-karan': {
    id: 'chair-karan',
    label: "Karan's Chair",
    hint: '',
    about: 'Your stats: books read, verdicts, DNFs, wildcards, awards and your favourite emoji.',
    built: false,
    center: [CHAIRS.karan.x - 0.2, 0.85, CHAIRS.karan.z],
    size: [2.2, 1.8],
    view: [-0.45, 0.35, 1],
    spot: { x: CHAIRS.karan.x, z: CHAIRS.karan.z, rotY: CHAIRS.karan.rotY, anim: 'sit' },
  },
}
