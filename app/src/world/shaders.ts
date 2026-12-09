import * as THREE from 'three'

const NOISE = /* glsl */ `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
`

const VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`

/** A licking flame on a flat card. Several cards with different seeds make a fire. */
export function flameMaterial(seed: number, strength = 2.6) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSeed: { value: seed }, uStrength: { value: strength } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uSeed; uniform float uStrength;
      varying vec2 vUv;
      ${NOISE}
      void main(){
        vec2 uv = vUv;
        float n = fbm(vec2(uv.x * 3.0 + uSeed * 7.0, uv.y * 2.2 - uTime * 1.7 + uSeed));
        float n2 = fbm(vec2(uv.x * 6.0 - uSeed, uv.y * 4.0 - uTime * 2.6));
        float h = uv.y;
        float x = (uv.x - 0.5) * 2.0 + (n - 0.5) * 0.8 * h;
        float width = mix(0.95, 0.05, pow(h, 0.8));
        float shape = 1.0 - smoothstep(width * 0.5, width, abs(x));
        float body = shape * smoothstep(1.0, 0.25, h + (n2 - 0.5) * 0.5) * smoothstep(0.0, 0.1, h);
        vec3 col = mix(vec3(0.9, 0.16, 0.02), vec3(1.0, 0.6, 0.16), smoothstep(0.1, 0.6, body));
        col = mix(col, vec3(1.0, 0.92, 0.7), smoothstep(0.7, 1.0, body) * (1.0 - h));
        gl_FragColor = vec4(col * body * uStrength, body);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
}

/** The view out of a library window: a bright garden by day, a starry sky by night. */
export function windowGlassMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uNight: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uNight;
      varying vec2 vUv;
      ${NOISE}
      void main(){
        vec2 uv = vUv;
        float ridge = 0.22 + 0.05 * sin(uv.x * 9.0) + 0.05 * fbm(vec2(uv.x * 12.0, 1.0));
        float ground = 1.0 - smoothstep(ridge - 0.01, ridge + 0.01, uv.y);
        // day: soft blue sky, warm haze, drifting clouds, a green garden line
        vec3 day = mix(vec3(1.0, 0.92, 0.76), vec3(0.58, 0.75, 0.92), smoothstep(0.2, 0.95, uv.y));
        float cl = fbm(vec2(uv.x * 3.0 + uTime * 0.015, uv.y * 4.0));
        day = mix(day, vec3(1.0, 0.98, 0.94), smoothstep(0.55, 0.8, cl) * smoothstep(0.35, 0.85, uv.y) * 0.75);
        day = mix(day, vec3(0.36, 0.52, 0.28) * (0.85 + 0.3 * fbm(uv * 30.0)), ground);
        day *= 1.2;
        // night: deep blue with twinkling pale-yellow stars
        vec3 night = mix(vec3(0.02, 0.03, 0.07), vec3(0.08, 0.1, 0.2), uv.y);
        vec2 g = uv * vec2(26.0, 40.0);
        vec2 id = floor(g);
        vec2 f = fract(g) - 0.5;
        float r = hash(id);
        vec2 o = (vec2(fract(r * 5.0), fract(r * 9.0)) - 0.5) * 0.6;
        float star = step(0.86, r) * (1.0 - smoothstep(0.0, 0.07 + 0.06 * fract(r * 13.0), length(f - o)));
        float tw = 0.55 + 0.45 * sin(uTime * (1.0 + fract(r * 7.0) * 3.0) + r * 40.0);
        night += vec3(1.0, 0.93, 0.6) * star * tw * 1.8;
        night = mix(night, vec3(0.03, 0.04, 0.035), ground);
        gl_FragColor = vec4(mix(day, night, uNight), 1.0);
      }`,
  })
}

/**
 * Soft glowing points that can twinkle: fairy lights, candle halos, crystal sparkle.
 * Sizes are in metres. Additive, so they never darken anything.
 */
export function glowPointsMaterial(color: string, intensity: number, twinkle: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uScale: { value: 800 },
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: intensity },
      uTwinkle: { value: twinkle },
    },
    vertexShader: /* glsl */ `
      attribute float aSize; attribute float aPhase;
      uniform float uTime; uniform float uScale; uniform float uTwinkle;
      varying float vTw;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float sp = 1.2 + fract(aPhase * 7.13) * 2.8;
        vTw = 1.0 - uTwinkle + uTwinkle * (0.5 + 0.5 * sin(uTime * sp + aPhase * 6.2831));
        gl_PointSize = aSize * uScale / max(0.2, -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uIntensity;
      varying float vTw;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float d2 = dot(c, c);
        float a = exp(-d2 * 70.0) + exp(-d2 * 12.0) * 0.3;
        gl_FragColor = vec4(uColor * a * uIntensity * vTw, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}

/** Normalise a ShapeGeometry's UVs to 0..1 so shaders can use them. */
export function normaliseUVs(geo: THREE.BufferGeometry) {
  geo.computeBoundingBox()
  const bb = geo.boundingBox!
  const pos = geo.attributes.position
  const uv = new Float32Array(pos.count * 2)
  const w = bb.max.x - bb.min.x || 1
  const h = bb.max.y - bb.min.y || 1
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - bb.min.x) / w
    uv[i * 2 + 1] = (pos.getY(i) - bb.min.y) / h
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return geo
}

/** Radial white glow, for fake light pools and haze. */
let glow: THREE.Texture | null = null
export function glowTex() {
  if (glow) return glow
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.4, 'rgba(255,255,255,0.45)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  glow = new THREE.CanvasTexture(c)
  return glow
}
