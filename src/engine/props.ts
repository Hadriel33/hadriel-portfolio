// Éléments de décor du moteur v6 : sol, rochers, saules, torches, herbe en traits, braises.
// Les volumes (sol, rochers, troncs) passent par la grille de glyphes ; les choses fines (brins d'herbe,
// braises, lucioles) sont dessinées par-dessus, à pleine résolution, comme dans les jeux de référence.
import * as THREE from 'three'
import { lit, LIGHTS, MAX_PTS } from './lit'
import { engineAtlas, ACOLS, AROWS, ai } from './atlas'

// ---------- hasard et bruit reproductibles ----------
export function rng(seed = 1) {
  let s = seed >>> 0 || 1
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
}
const hash = (x: number, y: number, z: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return h - Math.floor(h)
}
const sm = (t: number) => t * t * (3 - 2 * t)
export function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi)
  const l = (a: number, b: number, t: number) => a + (b - a) * t
  const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz)
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf),
    l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf),
    zf,
  )
}
export const fbm = (x: number, y: number, z: number, o = 4) => {
  let a = 0, f = 1, w = 0.5
  for (let i = 0; i < o; i++) { a += w * (noise3(x * f, y * f, z * f) * 2 - 1); f *= 2.03; w *= 0.5 }
  return a
}

// ---------- sol ----------
export type Ground = { mesh: THREE.Mesh; height: (x: number, z: number) => number }
/** Sol ondulé. `path(x, z)` renvoie 0..1 là où passe le sentier (il y est aplani et changé de matière). */
export function makeGround(w = 90, d = 90, seg = 160, amp = 0.5): Ground {
  const height = (x: number, z: number) => fbm(x * 0.06, 0, z * 0.06, 4) * amp * 2 + fbm(x * 0.4, 3, z * 0.4, 2) * 0.08
  const g = new THREE.PlaneGeometry(w, d, seg, seg)
  g.rotateX(-Math.PI / 2)
  const p = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
  g.computeVertexNormals()
  const mesh = new THREE.Mesh(g, lit('sol'))
  return { mesh, height }
}

// ---------- rochers ----------
export function makeRock(r = 1, seed = 1, mat = 'pierre'): THREE.Mesh {
  const g = new THREE.IcosahedronGeometry(r, 4)
  const p = g.attributes.position as THREE.BufferAttribute
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = v.clone().normalize()
    const k = 1 + fbm(n.x * 1.6 + seed, n.y * 1.6, n.z * 1.6, 4) * 0.35
    // facettes : on quantifie un peu le rayon, la pierre se lit par plans
    v.copy(n).multiplyScalar(r * k)
    v.y *= 0.72
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  const m = new THREE.Mesh(g, lit(mat))
  return m
}

// ---------- saule ----------
export function makeTree(seed = 3, h = 5): THREE.Group {
  const R = rng(seed)
  const grp = new THREE.Group()
  // tronc : un tube courbé, plus épais en bas
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= 8; i++) {
    const t = i / 8
    pts.push(new THREE.Vector3(Math.sin(t * 2.2 + seed) * 0.35 * t, t * h, Math.cos(t * 1.7 + seed) * 0.25 * t))
  }
  const curve = new THREE.CatmullRomCurve3(pts)
  const tube = new THREE.TubeGeometry(curve, 24, 1, 10, false)
  const tp = tube.attributes.position as THREE.BufferAttribute
  // rayon variable le long du tube
  const v = new THREE.Vector3()
  for (let i = 0; i < tp.count; i++) {
    v.fromBufferAttribute(tp, i)
    const t = Math.min(1, Math.max(0, v.y / h))
    const c = curve.getPoint(t)
    const rad = 0.42 * (1 - t * 0.7) * (1 + fbm(v.x * 3, v.y * 3, v.z * 3, 2) * 0.25)
    const dir = v.clone().sub(c)
    dir.y = 0
    dir.normalize().multiplyScalar(rad)
    tp.setXYZ(i, c.x + dir.x, v.y, c.z + dir.z)
  }
  tube.computeVertexNormals()
  grp.add(new THREE.Mesh(tube, lit('bois')))
  // houppier : des masses de feuillage
  for (let i = 0; i < 7; i++) {
    const a = R() * Math.PI * 2, rr = 0.6 + R() * 1.4
    const blob = makeRock(1.1 + R() * 0.8, seed * 10 + i, 'feuillage')
    blob.scale.set(1.2, 0.9, 1.2)
    blob.position.set(Math.cos(a) * rr, h - 0.3 + R() * 1.1, Math.sin(a) * rr)
    grp.add(blob)
  }
  grp.userData.top = h
  return grp
}

// ---------- torche ----------
export function makeTorch(): { group: THREE.Group; flame: THREE.Mesh } {
  const group = new THREE.Group()
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.6, 8), lit('bois'))
  post.position.y = 0.8
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.18, 10), lit('pierre'))
  cup.position.y = 1.65
  // un petit cœur de braise : la flamme elle-même est faite de glyphes qui montent (couche fine, voir journey.ts)
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 8), lit('flamme', { emitBoost: 1.2 }))
  flame.position.y = 1.8
  group.add(post, cup, flame)
  return { group, flame }
}

// ---------- couche fine : herbe en traits ----------
const GRASS_V = /* glsl */ `
attribute vec4 aBlade; // x, z, hauteur, phase
attribute vec3 aTint;
uniform float uTime, uWind;
uniform vec3 uPush; // position du voyageur (les brins s'écartent)
uniform vec4 uPt[${MAX_PTS}]; uniform vec4 uPtC[${MAX_PTS}];
uniform vec3 uMoonCol, uAmb, uFogCol, uFillCol; uniform vec2 uFog;
varying vec3 vC; varying float vA;
void main() {
  float t = position.y; // 0 au pied, 1 au bout
  vec3 base = vec3(aBlade.x, aBlade.y, aBlade.z);
  float h = aBlade.w;
  float ph = fract(sin(dot(base.xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831;
  vec2 wind = vec2(sin(uTime * 1.3 + base.x * 0.35 + base.z * 0.2), cos(uTime * 0.9 + base.z * 0.3)) * uWind;
  vec2 lean = vec2(cos(ph), sin(ph)) * 0.25 + wind;
  vec2 away = base.xz - uPush.xz; float dl = length(away);
  lean += (dl < 1.4 ? normalize(away + 1e-4) * (1.4 - dl) * 0.9 : vec2(0.0));
  vec3 p = base + vec3(lean.x * t * t * h, t * h, lean.y * t * t * h);
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  p += right * position.x * (1.0 - t); // largeur du brin face à la caméra, nulle au bout
  vec3 light = uAmb * 1.0 + uMoonCol * (0.12 + 0.4 * t) + uFillCol * (0.25 + 0.35 * t);
  for (int i = 0; i < ${MAX_PTS}; i++) {
    vec4 P = uPt[i]; vec4 C = uPtC[i];
    if (C.a <= 0.0) continue;
    float d = length(P.xyz - p);
    light += C.rgb * C.a * pow(clamp(1.0 - d / P.w, 0.0, 1.0), 2.0) * 0.8;
  }
  vec4 mv = viewMatrix * vec4(p, 1.0);
  // trop près de la caméra, un brin couvrirait l'écran : il s'efface
  // les grands roseaux s'effacent plus tôt : de près, ils couvraient l'image comme des panneaux
  float nearK = smoothstep(2.0 + abs(h) * 2.0, 6.0 + abs(h) * 3.0, -(viewMatrix * vec4(base, 1.0)).z); // abs : les rameaux des saules pendent (h négatif)
  if (nearK <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec3(0.0); vA = 0.0; return; }
  float f = smoothstep(uFog.x, uFog.y, -mv.z);
  vC = mix(aTint * light * (0.55 + 0.6 * t), uFogCol, f);
  vA = (1.0 - f * 0.9) * nearK;
  gl_Position = projectionMatrix * mv;
}
`
const GRASS_F = /* glsl */ `
varying vec3 vC; varying float vA;
void main() { gl_FragColor = vec4(vC * vA, 1.0); }
`

export class Grass {
  mesh: THREE.InstancedMesh | THREE.Mesh
  mat: THREE.ShaderMaterial
  private bl: THREE.InstancedBufferAttribute
  private tn: THREE.InstancedBufferAttribute
  private geo: THREE.InstancedBufferGeometry
  private R: () => number
  private tried = 0
  /** `lazy` : la couche est créée vide, `grow(n)` la remplit par paquets (le décor se construit entre les images). */
  constructor(private count: number, private place: (R: () => number) => { x: number; y: number; z: number; h: number; tint: THREE.Color } | null, seed = 5, lazy = false) {
    // un brin = un triangle fin (deux sommets au pied, un au bout)
    const blade = new THREE.BufferGeometry()
    blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.011, 0, 0, 0.011, 0, 0, 0, 1, 0], 3))
    this.R = rng(seed)
    const g = new THREE.InstancedBufferGeometry()
    g.index = null
    g.setAttribute('position', blade.attributes.position)
    this.bl = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4)
    this.tn = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3)
    g.setAttribute('aBlade', this.bl)
    g.setAttribute('aTint', this.tn)
    g.instanceCount = 0
    this.geo = g
    if (!lazy) this.grow(count)
    this.mat = new THREE.ShaderMaterial({
      vertexShader: GRASS_V, fragmentShader: GRASS_F,
      uniforms: { ...LIGHTS, uTime: { value: 0 }, uWind: { value: 0.35 }, uPush: { value: new THREE.Vector3(0, -99, 0) } },
      side: THREE.DoubleSide, depthWrite: true,
    })
    this.mesh = new THREE.Mesh(g, this.mat)
    this.mesh.frustumCulled = false
  }
  /** Essaie `n` places de plus (une place peut rester vide) ; renvoie vrai quand la couche est pleine. */
  grow(n: number) {
    const a = this.bl.array as Float32Array, b = this.tn.array as Float32Array
    const n0 = this.geo.instanceCount
    let k = n0
    for (const end = Math.min(this.count, this.tried + n); this.tried < end; this.tried++) {
      const s = this.place(this.R)
      if (!s) continue
      a[k * 4] = s.x; a[k * 4 + 1] = s.y; a[k * 4 + 2] = s.z; a[k * 4 + 3] = s.h
      b[k * 3] = s.tint.r; b[k * 3 + 1] = s.tint.g; b[k * 3 + 2] = s.tint.b
      k++
    }
    if (k > n0) {
      // seule la partie nouvelle part vers la carte graphique (three.js vide la liste après l'envoi)
      this.bl.addUpdateRange(n0 * 4, (k - n0) * 4); this.bl.needsUpdate = true
      this.tn.addUpdateRange(n0 * 3, (k - n0) * 3); this.tn.needsUpdate = true
      this.geo.instanceCount = k
    }
    return this.tried >= this.count
  }
  update(t: number) { this.mat.uniforms.uTime.value = t }
}

// ---------- couche fine : glyphes-particules (braises, runes, lucioles) ----------
const PART_V = /* glsl */ `
attribute float aGlyph; attribute vec3 aCol; attribute float aSize;
uniform float uPx;
varying float vG; varying vec3 vC; varying float vF;
uniform vec3 uFogCol; uniform vec2 uFog;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(aSize * uPx / -mv.z, 26.0); // près de la caméra, une braise ne couvre pas l'écran
  vG = aGlyph; vC = aCol;
  vF = (1.0 - smoothstep(uFog.x, uFog.y, -mv.z)) * smoothstep(0.6, 2.2, -mv.z);
}
`
const PART_F = /* glsl */ `
uniform sampler2D uAtlas; uniform vec2 uAtlasGrid;
varying float vG; varying vec3 vC; varying float vF;
void main() {
  vec2 a = vec2(mod(vG, uAtlasGrid.x), floor(vG / uAtlasGrid.x));
  float g = texture2D(uAtlas, (a + gl_PointCoord) / uAtlasGrid).r;
  if (g < 0.05) discard;
  gl_FragColor = vec4(vC * g * vF, 1.0);
}
`
let sharedAtlas: THREE.Texture | null = null
export const partAtlas = () => (sharedAtlas ??= engineAtlas(48))

/** Un nuage de particules-glyphes. L'état vit dans des tableaux ; `tick` les fait vivre. */
export class Sparks {
  points: THREE.Points
  pos: Float32Array; col: Float32Array; size: Float32Array; glyph: Float32Array
  vel: Float32Array; life: Float32Array; age: Float32Array
  geo: THREE.BufferGeometry
  constructor(public n: number) {
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3)
    this.size = new Float32Array(n); this.glyph = new Float32Array(n)
    this.vel = new Float32Array(n * 3); this.life = new Float32Array(n); this.age = new Float32Array(n).fill(1e9)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aGlyph', new THREE.BufferAttribute(this.glyph, 1).setUsage(THREE.DynamicDrawUsage))
    this.geo = g
    const m = new THREE.ShaderMaterial({
      vertexShader: PART_V, fragmentShader: PART_F,
      uniforms: { uAtlas: { value: partAtlas() }, uAtlasGrid: { value: new THREE.Vector2(ACOLS, AROWS) }, uPx: { value: 600 }, uFogCol: LIGHTS.uFogCol, uFog: LIGHTS.uFog },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    })
    this.points = new THREE.Points(g, m)
    this.points.frustumCulled = false
  }
  set px(v: number) { (this.points.material as THREE.ShaderMaterial).uniforms.uPx.value = v }
  /** Fait naître une particule dans la première case libre. */
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, ch: string, c: THREE.Color, size: number) {
    for (let i = 0; i < this.n; i++) {
      if (this.age[i] < this.life[i]) continue
      const j = i * 3
      this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z; this.vel[j] = vx; this.vel[j + 1] = vy; this.vel[j + 2] = vz
      this.life[i] = life; this.age[i] = 0; this.glyph[i] = ai(ch); this.size[i] = size
      this.col[j] = c.r; this.col[j + 1] = c.g; this.col[j + 2] = c.b
      return i
    }
    return -1
  }
  tick(dt: number, fade = true) {
    for (let i = 0; i < this.n; i++) {
      if (this.age[i] >= this.life[i]) { this.size[i] = 0; continue }
      this.age[i] += dt
      const k = i * 3
      this.pos[k] += this.vel[k] * dt; this.pos[k + 1] += this.vel[k + 1] * dt; this.pos[k + 2] += this.vel[k + 2] * dt
      if (fade) {
        const a = 1 - this.age[i] / this.life[i]
        this.col[k] *= 0.985 + a * 0.015; this.col[k + 1] *= 0.975 + a * 0.02; this.col[k + 2] *= 0.97 + a * 0.02
      }
    }
    for (const n of ['position', 'aCol', 'aSize', 'aGlyph']) this.geo.attributes[n].needsUpdate = true
  }
}

// ---------- le logo HD en relief ----------
/** Construit le logo du menu (le même SVG) en petits pavés : on le dessine dans un canevas, chaque pixel allumé
 *  devient un pavé. Face vers +z, centré, largeur `width`. Renvoie null si le logo est introuvable. */
export async function logoGeometry(width: number, depth = 0.08, res = 72): Promise<THREE.BufferGeometry | null> {
  const svg = document.querySelector('.mark svg')
  if (!svg) return null
  // le SVG en ligne n'a pas d'espace de noms : sans lui, il ne se décode pas comme image
  let src = svg.outerHTML.replace(/currentColor/g, '#ffffff')
  if (!/xmlns=/.test(src)) src = src.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
  src = src.replace(/width="[^"]*"/, `width="${res}"`).replace(/height="[^"]*"/, `height="${Math.round(res * 720 / 1740)}"`)
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src)
  try { await img.decode() } catch { return null }
  const W = res, H = Math.round(res * 720 / 1740)
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, 0, 0, W, H)
  const d = g.getImageData(0, 0, W, H).data
  const px = width / W
  const pos: number[] = [], nor: number[] = [], idx: number[] = []
  const quad = (a: number[], b: number[], cc: number[], dd: number[], n: number[]) => {
    const o = pos.length / 3
    pos.push(...a, ...b, ...cc, ...dd); for (let k = 0; k < 4; k++) nor.push(...n)
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 110
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!on(x, y)) continue
    const x0 = (x - W / 2) * px, x1 = x0 + px, y0 = (H / 2 - y - 1) * px, y1 = y0 + px, z0 = -depth / 2, z1 = depth / 2
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]) // face
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]) // dos
    if (!on(x - 1, y)) quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0])
    if (!on(x + 1, y)) quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0])
    if (!on(x, y - 1)) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0])
    if (!on(x, y + 1)) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0])
  }
  if (!pos.length) return null
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  geo.setIndex(idx)
  return geo
}
