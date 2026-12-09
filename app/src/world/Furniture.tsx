import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { CHAIRS, TABLE, LAMP, CATALOGUE } from './layout'
import { mat } from './materials'
import { rugTex } from './textures'
import { HitBox, Plaque } from './interact'
import { useStore, NAMES, type Reader } from '../state/store'
import { useDb, paths, type Activity } from '../data/club'

export function Furniture() {
  return (
    <group>
      <Rug />
      <Armchair who="khushi" />
      <Armchair who="karan" />
      <TeaTable />
      <ReadingLamp />
      <CardCatalogue />
      <HitBox id="lamp" position={[LAMP.x + 0.1, 0.95, LAMP.z + 0.65]} size={[0.9, 1.9, 2.2]} />
    </group>
  )
}

function Rug() {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 0.95 }), [])
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.006, -2.25]} material={m} receiveShadow>
      <planeGeometry args={[5.4, 3.75]} />
    </mesh>
  )
}

/** A chesterfield-ish leather armchair with a brass nameplate. Tap yours to sit down. */
function Armchair({ who }: { who: Reader }) {
  const c = CHAIRS[who]
  const leather = useMemo(() => new THREE.MeshStandardMaterial({ color: c.leather, roughness: 0.46 }), [c.leather])
  const tuft = useMemo(() => new THREE.MeshStandardMaterial({ color: new THREE.Color(c.leather).multiplyScalar(0.55), roughness: 0.5 }), [c.leather])
  const id = `chair-${who}` as const
  const glow = useRef<THREE.Group>(null!)
  useFrame(({ clock }) => {
    // before anyone has sat down, the chairs breathe gently to say "choose me"
    const s = useStore.getState()
    const pulse = s.phase === 'library' && !s.me ? 1 + Math.sin(clock.elapsedTime * 2.2 + (who === 'karan' ? 1.5 : 0)) * 0.015 : 1
    glow.current.scale.setScalar(pulse)
  })
  return (
    <group position={[c.x, 0, c.z]} rotation-y={c.rotY}>
      <group ref={glow}>
        {[
          [-0.36, -0.32],
          [0.36, -0.32],
          [-0.36, 0.32],
          [0.36, 0.32],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.05, z]} material={mat.mahogany()}>
            <cylinderGeometry args={[0.03, 0.025, 0.1, 8]} />
          </mesh>
        ))}
        <RoundedBox args={[0.92, 0.32, 0.84]} radius={0.06} smoothness={3} position={[0, 0.26, 0]} material={leather} />
        <RoundedBox args={[0.64, 0.14, 0.64]} radius={0.06} smoothness={3} position={[0, 0.47, 0.07]} material={leather} />
        <RoundedBox args={[0.92, 0.82, 0.22]} radius={0.09} smoothness={3} position={[0, 0.8, -0.33]} rotation-x={-0.1} material={leather} />
        {[-1, 1].map((s) => (
          <group key={s}>
            <RoundedBox args={[0.16, 0.3, 0.8]} radius={0.06} smoothness={3} position={[s * 0.39, 0.55, 0.01]} material={leather} />
            <mesh position={[s * 0.4, 0.71, 0.01]} rotation-x={Math.PI / 2} material={leather}>
              <cylinderGeometry args={[0.1, 0.1, 0.8, 16]} />
            </mesh>
          </group>
        ))}
        {[0.66, 0.95].flatMap((y) =>
          [-0.27, -0.09, 0.09, 0.27].map((x) => (
            <mesh key={`${x}${y}`} position={[x, y, -0.21 + (y - 0.8) * 0.1]} material={tuft}>
              <sphereGeometry args={[0.018, 8, 6]} />
            </mesh>
          )),
        )}
        <Plaque id={id} text={NAMES[who]} position={[0, 0.27, 0.425]} width={0.46} />
      </group>
      <HitBox id={id} position={[0, 0.55, 0]} size={[1.0, 1.1, 0.95]} />
    </group>
  )
}

function TeaTable() {
  return (
    <group position={[TABLE.x, 0, TABLE.z]}>
      <mesh position={[0, 0.6, 0]} material={mat.mahogany()}>
        <cylinderGeometry args={[0.36, 0.36, 0.04, 32]} />
      </mesh>
      <mesh position={[0, 0.32, 0]} material={mat.mahogany()}>
        <cylinderGeometry args={[0.04, 0.06, 0.54, 12]} />
      </mesh>
      <mesh position={[0, 0.03, 0]} material={mat.mahogany()}>
        <cylinderGeometry args={[0.22, 0.25, 0.05, 20]} />
      </mesh>
      {[-0.14, 0.14].map((x) => (
        <group key={x} position={[x, 0.62, 0.06]}>
          <mesh position={[0, 0.005, 0]} material={mat.paper()}>
            <cylinderGeometry args={[0.075, 0.07, 0.012, 20]} />
          </mesh>
          <mesh position={[0, 0.04, 0]} material={mat.paper()}>
            <cylinderGeometry args={[0.045, 0.034, 0.065, 16]} />
          </mesh>
          <mesh position={[0, 0.068, 0]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.04, 16]} />
            <meshStandardMaterial color="#6b3a1c" roughness={0.2} />
          </mesh>
        </group>
      ))}
      <mesh position={[0.02, 0.64, -0.16]} rotation-y={0.4}>
        <boxGeometry args={[0.22, 0.04, 0.16]} />
        <meshStandardMaterial color="#1f3a33" roughness={0.8} />
      </mesh>
    </group>
  )
}

/** Glows brighter when the other person has done something you haven't seen yet. */
function ReadingLamp() {
  const me = useStore((s) => s.me)
  const activity = useDb<Record<string, Activity>>(paths.activity)
  const seen = useDb<number>(me ? paths.seen(me) : null)
  const unseen = useMemo(() => {
    if (!me || !activity) return 0
    return Object.values(activity).filter((a) => a.who !== me && a.at > (seen ?? 0)).length
  }, [me, activity, seen])
  const light = useRef<THREE.PointLight>(null!)
  const shade = useRef<THREE.MeshStandardMaterial>(null!)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const k = unseen > 0 ? 1 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.4)) : 0
    light.current.intensity = 5 + k * 9
    shade.current.emissiveIntensity = 0.5 + k * 0.9
  })
  return (
    <group position={[LAMP.x, 0, LAMP.z]}>
      <mesh position={[0, 0.02, 0]} material={mat.brass()}>
        <cylinderGeometry args={[0.18, 0.2, 0.04, 24]} />
      </mesh>
      <mesh position={[0, 0.74, 0]} material={mat.brass()}>
        <cylinderGeometry args={[0.016, 0.02, 1.44, 8]} />
      </mesh>
      <mesh position={[0, 1.66, 0]}>
        <cylinderGeometry args={[0.17, 0.27, 0.32, 28, 1, true]} />
        <meshStandardMaterial ref={shade} color="#efdcb8" emissive="#ffae55" emissiveIntensity={0.5} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.6, 0]} material={mat.flame()}>
        <sphereGeometry args={[0.045, 12, 8]} />
      </mesh>
      <pointLight ref={light} position={[0, 1.66, 0]} color="#ffbe73" intensity={5} distance={6} decay={2} />
    </group>
  )
}

function CardCatalogue() {
  const drawers = useMemo(() => {
    const out: { x: number; y: number }[] = []
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) out.push({ x: -0.32 + c * 0.32, y: 0.32 + r * 0.19 })
    return out
  }, [])
  const front = useMemo(() => new THREE.MeshStandardMaterial({ color: '#7a5034', roughness: 0.55 }), [])
  return (
    <group position={[CATALOGUE.x, 0, CATALOGUE.z]} rotation-y={-Math.PI / 2}>
      <mesh position={[0, 0.66, 0]} material={mat.walnutV()}>
        <boxGeometry args={[1.02, 1.12, 0.5]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} material={mat.walnutV()}>
        <boxGeometry args={[1.08, 0.12, 0.54]} />
      </mesh>
      {drawers.map((d, i) => (
        <group key={i} position={[d.x, d.y, 0.255]}>
          <mesh material={front}>
            <boxGeometry args={[0.28, 0.165, 0.02]} />
          </mesh>
          <mesh position={[0, -0.035, 0.016]} material={mat.brass()}>
            <boxGeometry args={[0.07, 0.022, 0.018]} />
          </mesh>
          <mesh position={[0, 0.035, 0.012]} material={mat.paper()}>
            <planeGeometry args={[0.09, 0.04]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
