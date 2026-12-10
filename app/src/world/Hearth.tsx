import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { MANTEL_Y } from './layout'
import { mat } from './materials'
import { flameMaterial, glowTex } from './shaders'
import { tileTex, tiled, plasterTex } from './textures'
import { HitBox, Plaque } from './interact'
import { InstancedBoxes, type BoxItem } from './Instanced'

const Z = -4.5 // face of the chimney breast

/** The chimney breast: a carved wooden fireplace, the Book Envelope, a painting, the trophy shelf. */
export function Hearth() {
  return (
    <group>
      <ChimneyBreast />
      <WoodenSurround />
      <Fire />
      <HearthTiles />
      <Candlesticks />
      <EnvelopeBox />
      <Painting />
      <TrophyShelf />
    </group>
  )
}

function ChimneyBreast() {
  // one piece, cut around the fire opening, so the plaster runs on without a seam
  const geo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-2.25, 0)
    s.lineTo(-0.78, 0)
    s.lineTo(-0.78, 0.98)
    s.lineTo(0.78, 0.98)
    s.lineTo(0.78, 0)
    s.lineTo(2.25, 0)
    s.lineTo(2.25, 8)
    s.lineTo(-2.25, 8)
    s.lineTo(-2.25, 0)
    return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false })
  }, [])
  const plaster = useMemo(
    () => new THREE.MeshStandardMaterial({ map: tiled(plasterTex('#d9c6a3', 41), 0.3, 0.3), roughness: 0.95 }),
    [],
  )
  return (
    <group>
      <mesh geometry={geo} position={[0, 0, -5]} material={plaster} />
      {[-2.16, 2.16].map((x) => (
        <group key={x}>
          <mesh position={[x, 4.75, -4.46]} material={mat.walnutV()}>
            <boxGeometry args={[0.16, 6.1, 0.08]} />
          </mesh>
          <mesh position={[x, 1.78, -4.44]} material={mat.walnutV()}>
            <boxGeometry args={[0.22, 0.12, 0.11]} />
          </mesh>
        </group>
      ))}
      {/* a wooden cornice and skirting on the chimney breast */}
      <mesh position={[0, 7.86, -4.47]} material={mat.walnutV()}>
        <boxGeometry args={[4.6, 0.22, 0.12]} />
      </mesh>
    </group>
  )
}

/** Khushi: "can you make the fireplace wooden". Fluted pilasters, a carved frieze, a stepped mantel. */
function WoodenSurround() {
  const items = useMemo<BoxItem[]>(() => {
    const out: BoxItem[] = []
    for (const sx of [-1, 1]) {
      const x = sx * 1.12
      out.push({ p: [x, 0.07, -4.36], s: [0.74, 0.14, 0.3] }) // plinth
      out.push({ p: [x, 0.75, -4.38], s: [0.62, 1.22, 0.24] }) // pilaster
      out.push({ p: [x, 1.41, -4.355], s: [0.76, 0.1, 0.31] }) // capital
      out.push({ p: [x, 1.35, -4.34], s: [0.68, 0.04, 0.28] })
    }
    out.push({ p: [0, 1.23, -4.4], s: [1.62, 0.46, 0.2] }) // frieze
    out.push({ p: [0, 1.485, -4.37], s: [3.0, 0.05, 0.3] }) // mantel mouldings, stepping out
    out.push({ p: [0, 1.535, -4.36], s: [3.2, 0.05, 0.34] })
    out.push({ p: [0, MANTEL_Y - 0.05, -4.36], s: [3.5, 0.1, 0.42] }) // the shelf itself
    return out
  }, [])
  const carving = useMemo<BoxItem[]>(() => {
    const out: BoxItem[] = []
    for (const sx of [-1, 1]) for (const dx of [-0.17, 0, 0.17]) out.push({ p: [sx * 1.12 + dx, 0.76, -4.255], s: [0.04, 1.0, 0.012] }) // flutes
    out.push({ p: [0, 1.23, -4.295], s: [0.48, 0.3, 0.02] }) // carved oval panel (shaped below)
    return out
  }, [])
  return (
    <group>
      <InstancedBoxes items={items} material={mat.carved()} />
      <InstancedBoxes items={carving} material={mat.carvedDark()} />
      {/* carved medallion and rosettes on the frieze */}
      <mesh position={[0, 1.23, -4.28]} rotation-x={Math.PI / 2} scale={[1.6, 1, 1]} material={mat.carved()}>
        <cylinderGeometry args={[0.12, 0.13, 0.04, 32]} />
      </mesh>
      <mesh position={[0, 1.23, -4.255]} scale={[1.6, 1, 1]} material={mat.gold()}>
        <torusGeometry args={[0.1, 0.008, 6, 32]} />
      </mesh>
      {[-0.55, 0.55].map((x) => (
        <group key={x} position={[x, 1.23, -4.29]}>
          <mesh rotation-x={Math.PI / 2} material={mat.carved()}>
            <cylinderGeometry args={[0.07, 0.075, 0.03, 20]} />
          </mesh>
          <mesh position={[0, 0, 0.02]} material={mat.carvedDark()}>
            <sphereGeometry args={[0.03, 12, 8]} />
          </mesh>
        </group>
      ))}
      {/* cast-iron frame around the fire opening */}
      {[
        [-0.79, 0.5, 0.08, 1.0],
        [0.79, 0.5, 0.08, 1.0],
        [0, 0.99, 1.66, 0.08],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, -4.47]} material={mat.iron()}>
          <boxGeometry args={[w, h, 0.06]} />
        </mesh>
      ))}
    </group>
  )
}

function HearthTiles() {
  const top = useMemo(() => new THREE.MeshStandardMaterial({ map: tiled(tileTex(), 3.4 / 0.6, 1), roughness: 0.75 }), [])
  return (
    <group>
      <mesh position={[0, 0.025, -4.2]} material={mat.terracotta()}>
        <boxGeometry args={[3.4, 0.05, 0.62]} />
      </mesh>
      <mesh position={[0, 0.0505, -4.2]} rotation-x={-Math.PI / 2} material={top}>
        <planeGeometry args={[3.4, 0.62]} />
      </mesh>
    </group>
  )
}

function Fire() {
  const flames = useMemo(
    () =>
      [
        { x: -0.22, w: 0.5, h: 0.7, z: -4.74, seed: 0.13 },
        { x: 0.18, w: 0.55, h: 0.78, z: -4.72, seed: 0.57 },
        { x: 0.0, w: 0.62, h: 0.62, z: -4.68, seed: 0.91 },
        { x: -0.05, w: 0.42, h: 0.5, z: -4.65, seed: 0.33 },
      ].map((f) => ({ ...f, mat: flameMaterial(f.seed, 2.8) })),
    [],
  )
  const light = useRef<THREE.PointLight>(null!)
  const embers = useRef<THREE.MeshBasicMaterial>(null!)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    for (const f of flames) f.mat.uniforms.uTime.value = t
    const flick = Math.sin(t * 8.1) * 0.5 + Math.sin(t * 13.7 + 1.3) * 0.3 + Math.sin(t * 3.3) * 0.4
    light.current.intensity = 34 + flick * 6
    embers.current.color.setRGB(2.2 + flick * 0.3, 0.6 + flick * 0.08, 0.1)
  })
  return (
    <group>
      <mesh position={[0, 0.49, -4.74]}>
        <boxGeometry args={[1.56, 0.98, 0.48]} />
        <meshStandardMaterial color="#110b08" roughness={1} side={THREE.BackSide} />
      </mesh>
      {[
        [-0.12, 0.08, -4.72, 0.35],
        [0.14, 0.08, -4.75, -0.3],
        [0.0, 0.2, -4.73, 0.05],
      ].map(([x, y, z, ry], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, ry, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.08, 0.7, 10]} />
          <meshStandardMaterial color="#2a1a10" roughness={0.9} emissive="#ff5a10" emissiveIntensity={0.25} />
        </mesh>
      ))}
      <mesh position={[0, 0.03, -4.72]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.1, 0.36]} />
        <meshBasicMaterial ref={embers} map={glowTex()} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {flames.map((f, i) => (
        <mesh key={i} position={[f.x, 0.08 + f.h / 2, f.z]} material={f.mat}>
          <planeGeometry args={[f.w, f.h]} />
        </mesh>
      ))}
      <pointLight ref={light} position={[0, 0.6, -4.05]} color="#ff8a3d" intensity={34} distance={10} decay={2} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.06, -3.4]}>
        <planeGeometry args={[4.2, 2.6]} />
        <meshBasicMaterial map={glowTex()} color="#ff8a3d" transparent opacity={0.14} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  )
}

/** Brass holders for the two mantel candles (the candles themselves flicker in RoomCandles). */
function Candlesticks() {
  return (
    <group>
      {[-1.4, 1.4].map((x) => (
        <group key={x} position={[x, MANTEL_Y, -4.36]}>
          <mesh position={[0, 0.02, 0]} material={mat.brass()}>
            <cylinderGeometry args={[0.07, 0.08, 0.04, 16]} />
          </mesh>
          <mesh position={[0, 0.16, 0]} material={mat.brass()}>
            <cylinderGeometry args={[0.018, 0.026, 0.26, 10]} />
          </mesh>
          <mesh position={[0, 0.285, 0]} material={mat.brass()}>
            <cylinderGeometry args={[0.045, 0.03, 0.015, 14]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0.85, MANTEL_Y + 0.025, -4.38]} rotation-y={0.2} material={mat.mahogany()}>
        <boxGeometry args={[0.3, 0.05, 0.22]} />
      </mesh>
      <mesh position={[0.86, MANTEL_Y + 0.07, -4.38]} rotation-y={-0.1}>
        <boxGeometry args={[0.26, 0.04, 0.19]} />
        <meshStandardMaterial color="#2f5a3e" roughness={0.8} />
      </mesh>
    </group>
  )
}

/** The Book Envelope: a small wooden box on the mantel. */
function EnvelopeBox() {
  return (
    <group>
      <HitBox id="envelope" position={[0, MANTEL_Y + 0.22, -4.32]} size={[1.1, 0.46, 0.42]} />
      <group position={[0, MANTEL_Y, -4.36]}>
        <mesh position={[0, 0.085, 0]} material={mat.mahogany()}>
          <boxGeometry args={[0.38, 0.17, 0.25]} />
        </mesh>
        <mesh position={[0, 0.198, 0.002]} material={mat.mahogany()}>
          <boxGeometry args={[0.4, 0.055, 0.265]} />
        </mesh>
        <mesh position={[0, 0.14, 0.128]} material={mat.brass()}>
          <boxGeometry args={[0.06, 0.07, 0.012]} />
        </mesh>
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} position={[sx * 0.19, 0.17, sz * 0.125]} material={mat.brass()}>
              <boxGeometry args={[0.035, 0.035, 0.035]} />
            </mesh>
          )),
        )}
      </group>
      <Plaque id="envelope" text="The Book Envelope" position={[0, MANTEL_Y - 0.06, -4.145]} width={0.8} />
    </group>
  )
}

/**
 * Khushi: "the painting needs to be better". Carl Spitzweg, The Bookworm (c. 1850, public domain):
 * a reader up a library ladder, in exactly her creams, browns and greens. Swap the file in
 * public/art/ for any other painting or a photo.
 */
function Painting() {
  const canvas = useMemo(() => {
    const t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}art/bookworm.jpg`)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.65, color: '#fff6ea' })
  }, [])
  const W = 1.0
  const H = W / 0.537
  const cy = 3.17
  const f = 0.15
  const sides = useMemo<BoxItem[]>(
    () => [
      { p: [0, H / 2 + f / 2, 0], s: [W + 2 * f, f, 0.09] },
      { p: [0, -H / 2 - f / 2, 0], s: [W + 2 * f, f, 0.09] },
      { p: [-W / 2 - f / 2, 0, 0], s: [f, H, 0.09] },
      { p: [W / 2 + f / 2, 0, 0], s: [f, H, 0.09] },
      // inner lip and outer bead
      { p: [0, H / 2 + 0.012, 0.03], s: [W + 0.05, 0.03, 0.06] },
      { p: [0, -H / 2 - 0.012, 0.03], s: [W + 0.05, 0.03, 0.06] },
      { p: [-W / 2 - 0.012, 0, 0.03], s: [0.03, H, 0.06] },
      { p: [W / 2 + 0.012, 0, 0.03], s: [0.03, H, 0.06] },
    ],
    [H],
  )
  return (
    <group position={[0, cy, Z + 0.05]}>
      <InstancedBoxes items={sides} material={mat.gold()} />
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sy], i) => (
        <mesh key={i} position={[sx * (W / 2 + f / 2), sy * (H / 2 + f / 2), 0.05]} material={mat.gold()}>
          <sphereGeometry args={[0.06, 16, 12]} />
        </mesh>
      ))}
      <mesh position={[0, H / 2 + f + 0.05, 0.01]} rotation-x={Math.PI / 2} scale={[1.6, 1, 1]} material={mat.gold()}>
        <cylinderGeometry args={[0.07, 0.07, 0.04, 24]} />
      </mesh>
      <mesh position={[0, 0, 0.005]} material={canvas}>
        <planeGeometry args={[W, H]} />
      </mesh>
      <mesh position={[0, H / 2 + f + 0.17, 0.12]} rotation-z={Math.PI / 2} material={mat.brass()}>
        <cylinderGeometry args={[0.03, 0.03, 0.9, 10]} />
      </mesh>
      <mesh position={[0, H / 2 + f + 0.13, 0.13]}>
        <boxGeometry args={[0.82, 0.012, 0.02]} />
        <meshBasicMaterial color={new THREE.Color(3, 2.1, 1.1)} />
      </mesh>
    </group>
  )
}

function TrophyShelf() {
  const cup = useMemo(() => {
    const pts = [
      [0, 0], [0.09, 0], [0.09, 0.03], [0.05, 0.05], [0.03, 0.1], [0.025, 0.16],
      [0.05, 0.19], [0.1, 0.23], [0.125, 0.31], [0.13, 0.37],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    return new THREE.LatheGeometry(pts, 32)
  }, [])
  const y = 5.05
  return (
    <group>
      <HitBox id="trophies" position={[0, y + 0.35, -4.32]} size={[3.4, 0.8, 0.4]} />
      <mesh position={[0, y - 0.03, -4.33]} material={mat.carved()}>
        <boxGeometry args={[3.4, 0.06, 0.34]} />
      </mesh>
      {[-1.2, 1.2].map((x) => (
        <mesh key={x} position={[x, y - 0.17, -4.42]} material={mat.carved()}>
          <boxGeometry args={[0.06, 0.24, 0.16]} />
        </mesh>
      ))}
      <group position={[-0.7, y, -4.33]}>
        <mesh geometry={cup}>
          <meshStandardMaterial color="#d6ad55" metalness={0.75} roughness={0.3} emissive="#5a3f12" emissiveIntensity={0.5} side={THREE.DoubleSide} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.14, 0.29, 0]} rotation-y={s > 0 ? 0 : Math.PI} material={mat.gold()}>
            <torusGeometry args={[0.045, 0.011, 8, 16, Math.PI]} />
          </mesh>
        ))}
      </group>
      <group position={[0.15, y + 0.42, -4.47]}>
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.1, 0.1, 0.02, 24]} />
          <meshStandardMaterial color="#b0532a" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.012]} rotation-x={Math.PI / 2} material={mat.gold()}>
          <cylinderGeometry args={[0.045, 0.045, 0.01, 20]} />
        </mesh>
        {[-0.04, 0.04].map((x) => (
          <mesh key={x} position={[x, -0.17, 0]} rotation-z={x > 0 ? -0.12 : 0.12}>
            <planeGeometry args={[0.05, 0.2]} />
            <meshStandardMaterial color="#b0532a" roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      <group position={[0.9, y + 0.2, -4.4]} rotation-x={-0.12}>
        <mesh material={mat.gold()}>
          <boxGeometry args={[0.42, 0.32, 0.03]} />
        </mesh>
        <mesh position={[0, 0, 0.017]} material={mat.paper()}>
          <planeGeometry args={[0.34, 0.24]} />
        </mesh>
      </group>
      <Plaque id="trophies" text="The Unreliables" position={[0, y - 0.13, -4.42]} width={0.8} />
    </group>
  )
}
