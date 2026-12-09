import * as THREE from 'three'
import { woodTex, plasterTex, tiled } from './textures'

const once = <T,>(f: () => T) => {
  let v: T | undefined
  return () => (v ??= f())
}

/**
 * Shared materials, in Khushi's palette: creams, browns, oranges and pops of green.
 * Call them like functions: mat.walnut(). Created on first use.
 */
export const mat = {
  // bookcases and trim: a warm chestnut brown, lighter than before so the books and room read
  walnut: once(() => new THREE.MeshStandardMaterial({ map: tiled(woodTex('chestnut', true), 2, 1), roughness: 0.55, color: '#f4e0c6' })),
  walnutV: once(() => new THREE.MeshStandardMaterial({ map: tiled(woodTex('chestnut'), 1, 2), roughness: 0.55, color: '#f4e0c6' })),
  caseBack: once(() => new THREE.MeshStandardMaterial({ map: tiled(woodTex('walnut'), 3, 1), roughness: 0.8, color: '#d8b898' })),
  mahogany: once(() => new THREE.MeshStandardMaterial({ map: tiled(woodTex('mahogany', true), 1, 1), roughness: 0.45, color: '#f6dcc8' })),
  // the carved fireplace and the beams
  carved: once(() => new THREE.MeshStandardMaterial({ map: tiled(woodTex('chestnut'), 1, 1), roughness: 0.5, color: '#eccbaa' })),
  carvedDark: once(() => new THREE.MeshStandardMaterial({ map: tiled(woodTex('walnut'), 1, 1), roughness: 0.55, color: '#e2c0a0' })),
  beams: once(() => new THREE.MeshStandardMaterial({ map: tiled(woodTex('honey', true), 4, 1), roughness: 0.7, color: '#e8cfb0' })),
  ceiling: once(() => new THREE.MeshStandardMaterial({ map: tiled(plasterTex('#efe3cc', 21), 4, 3), roughness: 0.95 })),
  wall: once(() => new THREE.MeshStandardMaterial({ map: tiled(plasterTex('#e2d2b2', 17), 4, 2), roughness: 0.92 })),
  marble: once(() => new THREE.MeshStandardMaterial({ map: tiled(plasterTex('#c9bca4', 8), 1, 1), roughness: 0.4, color: '#e8dcc8' })),
  brass: once(() => new THREE.MeshStandardMaterial({ color: '#c99d4a', metalness: 0.7, roughness: 0.42, emissive: '#3b280c', emissiveIntensity: 0.35 })),
  gold: once(() => new THREE.MeshStandardMaterial({ color: '#e0b65c', metalness: 0.72, roughness: 0.3, emissive: '#6a4a16', emissiveIntensity: 0.5 })),
  iron: once(() => new THREE.MeshStandardMaterial({ color: '#2a2622', metalness: 0.55, roughness: 0.6 })),
  paper: once(() => new THREE.MeshStandardMaterial({ color: '#efe2c4', roughness: 0.9 })),
  candle: once(() => new THREE.MeshStandardMaterial({ color: '#f2e8d2', roughness: 0.6, emissive: '#5a3a14', emissiveIntensity: 0.3 })),
  flame: once(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 2.1, 0.7) })),
  book: once(() => new THREE.MeshStandardMaterial({ roughness: 0.78, map: spineTex() })),
  glassWarm: once(() => new THREE.MeshStandardMaterial({ color: '#2a1a0c', emissive: '#f0a24c', emissiveIntensity: 1.5, roughness: 0.3 })),
  soot: once(() => new THREE.MeshStandardMaterial({ color: '#120c09', roughness: 1 })),
  velvet: once(() => new THREE.MeshStandardMaterial({ color: '#2f5a3e', roughness: 0.85, side: THREE.DoubleSide })),
  terracotta: once(() => new THREE.MeshStandardMaterial({ color: '#b8603a', roughness: 0.85 })),
}

/** Slight shading across a book's spine so instanced books read as rounded. */
function spineTex() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 64, 0)
  g.addColorStop(0, '#9a9a9a')
  g.addColorStop(0.25, '#f2f2f2')
  g.addColorStop(0.6, '#ffffff')
  g.addColorStop(1, '#8a8a8a')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`
    ctx.fillRect(Math.random() * 64, Math.random() * 64, 1, 2)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export const BOX = new THREE.BoxGeometry(1, 1, 1)
