import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { type Intent, evalIntent, lerpAngle } from './nav'
import { useStore, type Reader } from '../state/store'
import { blobTex } from './textures'
import { tagAnchors } from './tags'
import { now } from '../data/clock'
import { lanternAnchors, lanternLevel } from './lanterns'

/**
 * Cute big-headed characters, built from simple shapes and animated in code.
 * Their look is just data, so Khushi can restyle them: hair, outfit, colours.
 */
interface Look {
  skin: string
  hair: string
  style: 'long' | 'short'
  outfit: string
  dress: boolean
  trim: string
  legs: string
  shoes: string
  book: string
}

export const LOOKS: Record<Reader, Look> = {
  khushi: {
    skin: '#c88c66',
    hair: '#1d110c',
    style: 'long',
    outfit: '#7b2d3b',
    dress: true,
    trim: '#f0e2c4',
    legs: '#4a2a2a',
    shoes: '#7a2e26',
    book: '#5b1d1d',
  },
  karan: {
    skin: '#b97b57',
    hair: '#140c08',
    style: 'short',
    outfit: '#2f4a3e',
    dress: false,
    trim: '#e8dcc0',
    legs: '#3d4a5a',
    shoes: '#8a5530',
    book: '#1f3a33',
  },
}

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt))

export function Characters() {
  const me = useStore((s) => s.me)
  const myIntent = useStore((s) => s.myIntent)
  const others = useStore((s) => s.others)
  const phase = useStore((s) => s.phase)
  if (phase === 'exterior') return null
  return (
    <>
      {me && myIntent && <Character who={me} intent={myIntent} isMe />}
      {(Object.keys(others) as Reader[])
        .filter((w) => w !== me && others[w]?.intent)
        .map((w) => (
          <Character key={w} who={w} intent={others[w]!.intent!} isMe={false} />
        ))}
    </>
  )
}

export function Character({ who, intent }: { who: Reader; intent: Intent; isMe: boolean }) {
  const look = LOOKS[who]
  const intentRef = useRef(intent)
  intentRef.current = intent

  const root = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const legL = useRef<THREE.Group>(null!)
  const legR = useRef<THREE.Group>(null!)
  const armL = useRef<THREE.Group>(null!)
  const armR = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Group>(null!)
  const eyes = useRef<THREE.Group>(null!)
  const book = useRef<THREE.Group>(null!)
  const shadow = useRef<THREE.Mesh>(null!)
  const tagAnchor = useRef<THREE.Group>(null!)
  const lantern = useRef<THREE.Group>(null!)
  const lanternGlass = useRef<THREE.Mesh>(null!)
  useEffect(() => {
    tagAnchors.set(who, tagAnchor.current)
    lanternAnchors.set(who, lanternGlass.current)
    return () => {
      if (tagAnchors.get(who) === tagAnchor.current) tagAnchors.delete(who)
      if (lanternAnchors.get(who) === lanternGlass.current) lanternAnchors.delete(who)
      lanternLevel.set(who, 0)
    }
  }, [who])
  const J = useRef({
    legL: 0, legR: 0, armLx: 0, armRx: 0, armLz: 0.12, armRz: -0.12, headX: 0, bob: 0, book: 0, lantern: 0,
    spawn: 0, rotY: NaN, blink: 0, nextBlink: 1.5,
  })

  const m = useMemo(
    () => ({
      skin: new THREE.MeshStandardMaterial({ color: look.skin, roughness: 0.7 }),
      hair: new THREE.MeshStandardMaterial({ color: look.hair, roughness: 0.5 }),
      outfit: new THREE.MeshStandardMaterial({ color: look.outfit, roughness: 0.78 }),
      trim: new THREE.MeshStandardMaterial({ color: look.trim, roughness: 0.8 }),
      legs: new THREE.MeshStandardMaterial({ color: look.legs, roughness: 0.8 }),
      shoes: new THREE.MeshStandardMaterial({ color: look.shoes, roughness: 0.4 }),
      eye: new THREE.MeshStandardMaterial({ color: '#160c08', roughness: 0.25 }),
      white: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      blush: new THREE.MeshBasicMaterial({ color: '#e46a6a', transparent: true, opacity: 0.33, depthWrite: false }),
      mouth: new THREE.MeshBasicMaterial({ color: '#4a1f18' }),
      book: new THREE.MeshStandardMaterial({ color: look.book, roughness: 0.6 }),
      lanternGlass: new THREE.MeshStandardMaterial({ color: '#3a2410', emissive: '#ffb45a', emissiveIntensity: 3, roughness: 0.3 }),
      lanternFrame: new THREE.MeshStandardMaterial({ color: '#3a2e22', metalness: 0.4, roughness: 0.6 }),
      paper: new THREE.MeshStandardMaterial({ color: '#efe2c4', roughness: 0.9 }),
    }),
    [look],
  )
  const shoulderX = look.dress ? 0.16 : 0.19

  useFrame((state, dt) => {
    const p = evalIntent(intentRef.current, now())
    const j = J.current
    const t = state.clock.elapsedTime
    root.current.position.set(p.x, p.y, p.z)
    j.rotY = Number.isNaN(j.rotY) ? p.rotY : lerpAngle(j.rotY, p.rotY, 1 - Math.exp(-10 * dt))
    root.current.rotation.y = j.rotY
    // pop in when arriving
    j.spawn = Math.min(1, j.spawn + dt * 2.2)
    const s = j.spawn
    root.current.scale.setScalar(s < 1 ? Math.max(0.001, 1 - Math.pow(1 - s, 3)) * (1 + Math.sin(s * Math.PI) * 0.12) : 1)

    let lL = 0
    let lR = 0
    let aLx = 0
    let aRx = 0
    let aLz = 0.12
    let aRz = -0.12
    let hX = Math.sin(t * 0.7 + (who === 'karan' ? 2 : 0)) * 0.05
    let bob = 0
    let bk = 0
    let ln = 0
    switch (p.anim) {
      case 'walk': {
        const ph = t * 10
        lL = Math.sin(ph) * 0.75
        lR = -lL
        aLx = -Math.sin(ph) * 0.6
        aRx = -aLx
        bob = Math.abs(Math.sin(ph)) * 0.035
        hX = 0
        break
      }
      case 'sit':
        lL = lR = -1.45
        aLx = aRx = -0.55
        aLz = 0.3
        aRz = -0.3
        break
      case 'read':
        aLx = aRx = -1.15
        aLz = 0.42
        aRz = -0.42
        hX = 0.28
        bk = 1
        break
      case 'lookUp':
        hX = -0.42
        aLz = 0.2
        aRz = -0.2
        break
      case 'wave':
        aRz = -2.5 + Math.sin(t * 9) * 0.35
        break
      case 'browse':
        // lantern held up to the shelf, the other hand reaching for a spine
        aRx = -1.05 + Math.sin(t * 1.3) * 0.04
        aRz = -0.22
        aLx = -0.45 + Math.sin(t * 0.8 + 1) * 0.12
        aLz = 0.18
        hX = -0.16 + Math.sin(t * 0.6) * 0.05
        ln = 1
        break
    }
    const k = 12
    j.legL = damp(j.legL, lL, k, dt)
    j.legR = damp(j.legR, lR, k, dt)
    j.armLx = damp(j.armLx, aLx, k, dt)
    j.armRx = damp(j.armRx, aRx, k, dt)
    j.armLz = damp(j.armLz, aLz, k, dt)
    j.armRz = damp(j.armRz, aRz, k, dt)
    j.headX = damp(j.headX, hX, 6, dt)
    j.bob = damp(j.bob, bob, 20, dt)
    j.book = damp(j.book, bk, 8, dt)
    j.lantern = damp(j.lantern, ln, 5, dt)
    legL.current.rotation.x = j.legL
    legR.current.rotation.x = j.legR
    armL.current.rotation.set(j.armLx, 0, j.armLz)
    armR.current.rotation.set(j.armRx, 0, j.armRz)
    head.current.rotation.set(j.headX, 0, Math.sin(t * 0.9 + (who === 'karan' ? 1 : 0)) * 0.035)
    body.current.position.y = j.bob + Math.sin(t * 2.2) * 0.005
    book.current.visible = j.book > 0.05
    book.current.scale.setScalar(Math.max(0.001, j.book))
    lantern.current.visible = j.lantern > 0.03
    lantern.current.scale.setScalar(Math.max(0.001, j.lantern))
    // the lantern hangs straight down from the hand whatever the arm is doing
    lantern.current.rotation.set(-j.armRx, 0, -j.armRz, 'ZYX')
    lanternLevel.set(who, j.lantern)
    j.nextBlink -= dt
    if (j.nextBlink < 0) {
      j.blink = 0.13
      j.nextBlink = 2 + Math.random() * 3.5
    }
    if (j.blink > 0) j.blink -= dt
    eyes.current.scale.y = j.blink > 0 ? 0.12 : 1
    shadow.current.visible = p.anim !== 'sit' && p.y < 0.05
  })

  return (
    <group ref={root}>
      <mesh ref={shadow} rotation-x={-Math.PI / 2} position-y={0.012}>
        <planeGeometry args={[0.62, 0.62]} />
        <meshBasicMaterial map={blobTex()} transparent depthWrite={false} />
      </mesh>
      <group ref={body}>
        {/* legs: -x is the character's right */}
        {([-1, 1] as const).map((sd) => (
          <group key={sd} ref={sd < 0 ? legR : legL} position={[sd * 0.075, 0.3, 0]}>
            <mesh position={[0, -0.11, 0]} material={m.legs}>
              <capsuleGeometry args={[0.05, 0.12, 6, 10]} />
            </mesh>
            <mesh position={[0, -0.245, 0.025]} scale={[1, 0.72, 1.4]} material={m.shoes}>
              <sphereGeometry args={[0.06, 12, 10]} />
            </mesh>
          </group>
        ))}
        {look.dress ? (
          <mesh position={[0, 0.47, 0]} material={m.outfit}>
            <cylinderGeometry args={[0.12, 0.22, 0.38, 24]} />
          </mesh>
        ) : (
          <mesh position={[0, 0.47, 0]} material={m.outfit}>
            <capsuleGeometry args={[0.15, 0.15, 8, 16]} />
          </mesh>
        )}
        <mesh position={[0, 0.645, 0]} rotation-x={Math.PI / 2} material={m.trim}>
          <torusGeometry args={[0.075, 0.022, 8, 20]} />
        </mesh>
        <mesh position={[0, 0.67, 0]} material={m.skin}>
          <cylinderGeometry args={[0.045, 0.05, 0.06, 12]} />
        </mesh>
        {([-1, 1] as const).map((sd) => (
          <group key={sd} ref={sd < 0 ? armR : armL} position={[sd * shoulderX, 0.6, 0]}>
            <mesh position={[0, -0.1, 0]} material={m.outfit}>
              <capsuleGeometry args={[0.042, 0.12, 6, 10]} />
            </mesh>
            <mesh position={[0, -0.2, 0]} material={m.skin}>
              <sphereGeometry args={[0.045, 12, 10]} />
            </mesh>
            {sd < 0 && (
              <group position={[0, -0.22, 0]}>
                <group ref={lantern}>
                  <mesh position={[0, -0.02, 0]} material={m.lanternFrame}>
                    <torusGeometry args={[0.018, 0.005, 6, 12]} />
                  </mesh>
                  <mesh position={[0, -0.05, 0]} material={m.lanternFrame}>
                    <coneGeometry args={[0.045, 0.035, 6]} />
                  </mesh>
                  <mesh ref={lanternGlass} position={[0, -0.1, 0]} material={m.lanternGlass}>
                    <cylinderGeometry args={[0.032, 0.032, 0.07, 6]} />
                  </mesh>
                  <mesh position={[0, -0.14, 0]} material={m.lanternFrame}>
                    <cylinderGeometry args={[0.04, 0.036, 0.015, 6]} />
                  </mesh>
                </group>
              </group>
            )}
          </group>
        ))}
        <group ref={book} position={[0, 0.5, 0.24]} rotation-x={-0.6}>
          <mesh material={m.book}>
            <boxGeometry args={[0.22, 0.16, 0.035]} />
          </mesh>
          <mesh position={[0, 0, 0.019]} material={m.paper}>
            <planeGeometry args={[0.2, 0.14]} />
          </mesh>
        </group>
        <group ref={head} position={[0, 0.92, 0]}>
          <mesh material={m.skin}>
            <sphereGeometry args={[0.26, 32, 24]} />
          </mesh>
          {([-1, 1] as const).map((sd) => (
            <mesh key={sd} position={[sd * 0.255, -0.02, 0]} material={m.skin}>
              <sphereGeometry args={[0.045, 10, 8]} />
            </mesh>
          ))}
          <group ref={eyes} position={[0, -0.01, 0]}>
            {([-1, 1] as const).map((sd) => (
              <group key={sd}>
                <mesh position={[sd * 0.088, 0, 0.237]} scale={[0.032, 0.046, 0.02]} material={m.eye}>
                  <sphereGeometry args={[1, 16, 12]} />
                </mesh>
                <mesh position={[sd * 0.08 + 0.006, 0.016, 0.255]} material={m.white}>
                  <sphereGeometry args={[0.011, 8, 6]} />
                </mesh>
              </group>
            ))}
          </group>
          {([-1, 1] as const).map((sd) => (
            <mesh key={sd} position={[sd * 0.09, 0.075, 0.243]} rotation-z={sd * -0.12} material={m.hair}>
              <boxGeometry args={[0.065, 0.013, 0.012]} />
            </mesh>
          ))}
          <mesh position={[0, -0.035, 0.258]} material={m.skin}>
            <sphereGeometry args={[0.016, 8, 6]} />
          </mesh>
          <mesh position={[0, -0.085, 0.246]} rotation-z={Math.PI} material={m.mouth}>
            <torusGeometry args={[0.03, 0.007, 6, 16, Math.PI]} />
          </mesh>
          {([-1, 1] as const).map((sd) => (
            <mesh key={sd} position={[sd * 0.15, -0.055, 0.205]} rotation-y={sd * 0.62} material={m.blush}>
              <circleGeometry args={[0.038, 20]} />
            </mesh>
          ))}
          <Hair style={look.style} material={m.hair} />
        </group>
      </group>
      <group ref={tagAnchor} position={[0, 1.3, 0]} />
    </group>
  )
}

function Hair({ style, material }: { style: Look['style']; material: THREE.Material }) {
  if (style === 'long') {
    return (
      <group>
        <mesh position={[0, 0.012, -0.01]} rotation-x={-0.32} material={material}>
          <sphereGeometry args={[0.276, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
        </mesh>
        {[
          [-0.1, 0.135, 0.2, 0.5],
          [0.02, 0.155, 0.212, 0.2],
          [0.13, 0.125, 0.19, -0.3],
        ].map(([x, y, z, rz], i) => (
          <mesh key={i} position={[x, y, z]} rotation-z={rz} scale={[0.12, 0.068, 0.06]} material={material}>
            <sphereGeometry args={[1, 16, 10]} />
          </mesh>
        ))}
        <mesh position={[0, -0.13, -0.085]} scale={[1.2, 1, 0.75]} material={material}>
          <capsuleGeometry args={[0.21, 0.22, 8, 16]} />
        </mesh>
        {([-1, 1] as const).map((sd) => (
          <mesh key={sd} position={[sd * 0.215, -0.17, 0.03]} rotation-z={sd * 0.08} material={material}>
            <capsuleGeometry args={[0.07, 0.26, 6, 12]} />
          </mesh>
        ))}
      </group>
    )
  }
  return (
    <group>
      <mesh position={[0, 0.012, -0.01]} rotation-x={-0.26} material={material}>
        <sphereGeometry args={[0.273, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
      </mesh>
      {[
        [0.0, 0.2, 0.14, 0.0],
        [-0.11, 0.19, 0.12, 0.4],
        [0.11, 0.2, 0.12, -0.35],
        [0.03, 0.24, 0.05, 0.1],
      ].map(([x, y, z, rz], i) => (
        <mesh key={i} position={[x, y, z]} rotation-z={rz} scale={[0.11, 0.07, 0.09]} material={material}>
          <sphereGeometry args={[1, 14, 10]} />
        </mesh>
      ))}
      {([-1, 1] as const).map((sd) => (
        <mesh key={sd} position={[sd * 0.245, -0.03, 0.06]} material={material}>
          <boxGeometry args={[0.03, 0.1, 0.06]} />
        </mesh>
      ))}
    </group>
  )
}
