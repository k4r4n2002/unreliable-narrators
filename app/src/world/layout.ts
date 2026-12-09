/** Room layout in metres. +x right, +y up, +z toward the entrance door. */

export const ROOM = { x0: -10, x1: 10, zBack: -5, zFront: 7, h: 8 }

/** The two big bookcase blocks on the back wall, either side of the fireplace. */
export const CASE = { depth: 0.45, front: -4.55, plinth: 0.3, row: 0.55, top: 5.25, rows: 9 }

/** Top surface of the shelf board at the bottom of row i (row 0 sits on the plinth). */
export const rowY = (i: number) => CASE.plinth + CASE.row * i

export const BAY = {
  L1: [-9.8, -6.05],
  L2: [-6.05, -2.3],
  R1: [2.3, 6.05],
  R2: [6.05, 9.8],
} as const

export const CHAIRS = {
  khushi: { x: -2.3, z: -2.35, rotY: 1.0, leather: '#a5512b' },
  karan: { x: 2.3, z: -2.35, rotY: -1.0, leather: '#2f5a40' },
} as const

export const TABLE = { x: 0, z: -2.05 }
export const MANTEL_Y = 1.72
export const LAMP = { x: 9.25, z: -1.75 }
export const CATALOGUE = { x: 9.72, z: -0.45 }

/** The entrance: a palace door set in a thick stone facade. */
export const DOOR = { halfWidth: 2.2, springY: 4.8, z: 7.45, wallZ0: 7, wallZ1: 8 }
