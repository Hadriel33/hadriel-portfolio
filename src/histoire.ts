// L'histoire de la marche : la route est la vie d'un produit. On part dans le flou, et à chaque arrêt quelque chose
// bloque ; la pièce ramassée débloque la suite, sous nos yeux. C'est ce qui rend l'arrêt logique.
//   Data      la route est dans le noir      la lanterne   les bornes s'allument, une à une, jusqu'à la porte
//   UX/UI     la route s'arrête dans l'eau   les bottes    des pierres sortent de l'eau sous ses pas
//   Tech      des ronces barrent la route    la lame       les ronces tombent
//   Marketing il n'y a personne              la cape       des gens arrivent, avec leurs feux
//   IA        la porte est fermée            le serpent    il marche à côté, se glisse entre les barreaux, la grille monte
// Tout suit le niveau de la pièce (0..1) et la position du voyageur : on remonte la page, l'obstacle revient.
import type { Hero, Look } from './engine/hero'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { lit } from './engine/lit'
import { rng } from './engine/props'
import { DECK, WATER } from './chaussee'

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ss = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t) }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
type Emit = (x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, ch: string, col: THREE.Color, size: number) => void
type PathX = (z: number) => number

/** Fusionne les pièces fixes d'un groupe, une géométrie par matière : la carte graphique dessine une ronce entière en
 *  une fois au lieu de cent quarante morceaux. */
export function bake(grp: THREE.Object3D) {
  grp.updateMatrixWorld(true)
  const inv = grp.matrixWorld.clone().invert(), by = new Map<number, { mat: THREE.Material; g: THREE.BufferGeometry[] }>()
  const old: THREE.Mesh[] = []
  grp.traverse((o) => { if ((o as THREE.Mesh).isMesh) old.push(o as THREE.Mesh) })
  for (const m of old) {
    const mat = m.material as THREE.ShaderMaterial, id = mat.uniforms.uMatId.value as number
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
    g.applyMatrix4(inv.clone().multiply(m.matrixWorld))
    if (!by.has(id)) by.set(id, { mat, g: [] })
    by.get(id)!.g.push(g); m.geometry.dispose()
  }
  grp.clear()
  for (const { mat, g } of by.values()) grp.add(new THREE.Mesh(mergeGeometries(g)!, mat))
  return grp
}

// ---------- 2. le gué : des pierres qui sortent de l'eau ----------
export const FORD = [-32.6, -41.4] as const // la route y manque
export function buildFord(pathX: PathX, parent: THREE.Object3D) {
  const R = rng(12), rows: { m: THREE.Mesh; z: number; k: number }[] = []
  for (let z = FORD[0] - 0.45, i = 0; z > FORD[1] + 0.2; z -= 0.98, i++) {
    // une grosse pierre plate, un peu de travers, à huit pans
    const g = new THREE.CylinderGeometry(0.98 + R() * 0.12, 0.8, 0.5, 9, 1)
    g.scale(1.12, 1, 0.45)
    const m = new THREE.Mesh(g, lit('pavé', { grain: 0.5, grainScale: 3.4 }))
    m.position.set(pathX(z) + (i % 2 ? 0.13 : -0.13), 0, z)
    m.rotation.y = (R() - 0.5) * 0.35
    parent.add(m); rows.push({ m, z, k: 0 })
  }
  const col = new THREE.Color(0.8, 0.6, 0.9)
  return (level: number, heroZ: number, dt: number, emit: Emit | null) => {
    for (const r of rows) {
      const want = level > 0.4 && r.z > heroZ - 4.6 ? 1 : 0, k0 = r.k
      r.k += (want - r.k) * Math.min(1, dt * 5)
      r.m.position.y = DECK - 0.25 - (1 - ss(r.k)) * 0.62
      if (emit && want && k0 < 0.45 && r.k >= 0.45) for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283; emit(r.m.position.x + Math.cos(a) * 1.0, WATER + 0.05, r.z + Math.sin(a) * 0.4, Math.cos(a) * 0.5, 0.7 + Math.random() * 0.8, Math.sin(a) * 0.3, 0.45 + Math.random() * 0.25, "'.:~"[Math.floor(Math.random() * 4)], col, 0.12) }
    }
  }
}

// ---------- 3. les ronces ----------
export const THORNS_Z = -50.6
export function buildThorns(pathX: PathX, parent: THREE.Object3D) {
  const R = rng(5), cx = pathX(THORNS_Z), sides = [-1, 1].map((s) => {
    const grp = new THREE.Group()
    grp.position.set(cx + s * 2.0, WATER, THORNS_Z)
    for (let i = 0; i < 14; i++) {
      // chaque ronce part du bord de la route, s'arque et retombe au milieu
      const h = 0.35 + R() * 1.75, reach = 1.5 + R() * 2.0, z0 = (R() - 0.5) * 0.9, z1 = (R() - 0.5) * 0.9
      const pts = [V(R() * 0.3 * s, -0.4, z0), V(-s * reach * 0.18, h * (0.4 + R() * 0.6), z0 * 0.7), V(-s * reach * (0.4 + R() * 0.12), h * (0.7 + R() * 0.6), (R() - 0.5) * 0.9), V(-s * reach * (0.62 + R() * 0.12), h * (0.3 + R() * 0.8), z1), V(-s * reach * 0.88, h * (0.5 + R() * 0.6), (R() - 0.5) * 0.9), V(-s * reach, 0.25 + R() * 0.5, z1 * 1.2)]
      const c = new THREE.CatmullRomCurve3(pts), rad = 0.035 + R() * 0.03
      grp.add(new THREE.Mesh(new THREE.TubeGeometry(c, 22, rad, 6, false), lit('ronce')))
      for (let j = 2; j < 11; j++) {
        const p = c.getPoint(j / 11.5), th = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.15, 4), lit('ronce', { emitBoost: 1 }))
        th.position.copy(p); th.rotation.set(R() * 6, R() * 6, R() * 6); th.translateY(rad + 0.05); grp.add(th)
      }
    }
    parent.add(bake(grp))
    return { grp, s }
  })
  let was = 0
  const green = new THREE.Color(0.55, 0.9, 0.45), steel = new THREE.Color(1.3, 1.5, 0.9)
  return (level: number, emit: Emit | null, heroZ: number) => {
    // coupées à l'arrêt Tech ; passées derrière lui, elles ont fini de tomber (la caméra ne traverse pas de branche)
    const k = Math.max(ss((level - 0.35) / 0.6), level > 0.3 ? ss((THORNS_Z - 0.6 - heroZ) / 1.6) : 0)
    for (const { grp, s } of sides) {
      grp.visible = k < 0.985
      grp.rotation.z = -s * k * 1.25; grp.position.x = cx + s * (2.0 + k * 0.9); grp.position.y = WATER - k * 1.5
    }
    if (emit && was < 0.36 && level >= 0.36) for (let i = 0; i < 60; i++) {
      const t = Math.random() * 2 - 1, cut = i < 26 // l'éclair de la lame, en travers ; puis les feuilles
      emit(cx + t * 1.5, 0.95 + t * 0.55 + (cut ? 0 : (Math.random() - 0.5) * 0.9), THORNS_Z + 0.5, cut ? t * 1.2 : (Math.random() - 0.5) * 2, cut ? 0.2 : 0.6 + Math.random(), 0.5, cut ? 0.35 : 0.9 + Math.random() * 0.5, cut ? '/=/-'[i % 4] : "'\"*,"[i % 4], cut ? steel : green, cut ? 0.2 : 0.14)
    }
    was = level
  }
}

// ---------- 4. les gens : ils arrivent au bord de la route, une lumière à la main ----------
export type Folk = { p: THREE.Vector3; k: number }
// Neuf personnes, chacune la sienne : on se parle, on regarde passer le voyageur, on attend devant la porte. Le corps est
// celui du voyageur (hero.ts, person) ; avant, des formes tournées au tour, « trop moches » (Hadriel, 22 déc.).
// x : écart au milieu de la route ; yaw : 0 face à la caméra, ±π/2 vers la route, π vers la porte.
type Who = Look & { z: number; x: number; yaw: number; h: number }
const WHO: Who[] = [
  { z: -68.6, x: -1.2, yaw: 0.85, h: 0.97, coat: '#b9713c', legs: '#3d3448', head: 'chignon', hair: '#4a2a1c', robe: 0.62, scarf: '#ead7b2', lamp: true, t: 0.3 },
  { z: -69.5, x: -1.42, yaw: 0.35, h: 0.72, coat: '#c9a45a', legs: '#4b4560', head: 'bonnet', scarf: '#b2452f', t: 1.1 },
  { z: -72.6, x: 1.22, yaw: -1.0, h: 1.03, coat: '#5f6b46', legs: '#3b3040', head: 'court', hair: '#1f1714', robe: 0.42, pack: '#8a5a34', lamp: true, t: 1.7 },
  { z: -74.6, x: -1.2, yaw: 2.3, h: 1.0, coat: '#8c3f35', legs: '#352c3c', head: 'capuche', robe: 0.9, lamp: true, t: 0.8 },
  { z: -75.5, x: -1.3, yaw: 0.55, h: 0.95, coat: '#d2b68c', legs: '#54405a', head: 'long', hair: '#8a4a26', robe: 0.75, t: 2.2, bow: 0.12 },
  { z: -79.6, x: -1.2, yaw: 1.5, h: 1.04, coat: '#6d4a6b', legs: '#2f2838', head: 'bonnet', scarf: '#d59a4a', robe: 0.5, lamp: true, t: 0.5 },
  { z: -85.4, x: -1.25, yaw: 2.6, h: 0.99, coat: '#a8763f', legs: '#40364a', head: 'capuche', robe: 0.85, lamp: true, t: 1.4 },
  { z: -86.3, x: -1.05, yaw: 3.0, h: 0.7, coat: '#c2593c', legs: '#4b4560', head: 'court', hair: '#5a3520', t: 0.2 },
  { z: -88.2, x: 1.25, yaw: -2.7, h: 1.01, coat: '#7a7f5a', legs: '#352c3c', head: 'chignon', hair: '#c9b7a0', robe: 0.8, scarf: '#a63d4a', lamp: true, t: 2.0 },
]
export function buildFolk(pathX: PathX, parent: THREE.Object3D, hero: Hero) {
  const all: { g: THREE.Group; show: (x: number) => void; x: number; z: number; d: number; ph: number; f: Folk | null }[] = []
  const jobs = WHO.map((w, n) => () => {
    const { g, lamp, show } = hero.person(w), x = pathX(w.z) + w.x
    g.scale.setScalar(w.h); g.position.set(x, DECK, w.z); g.rotation.y = w.yaw; g.updateMatrixWorld(true); g.visible = false; parent.add(g)
    const f = w.lamp ? { p: lamp.applyMatrix4(g.matrixWorld), k: 0 } : null
    if (f) folk.push(f)
    all.push({ g, show, x, z: w.z, d: clamp((-66 - w.z) / 24) * 0.62, ph: n * 1.7, f })
  })
  const folk: Folk[] = [], warm = new THREE.Color(1.5, 0.95, 0.45)
  return {
    jobs, folk,
    update(k: number, t: number, emit: Emit | null) {
      for (const c of all) {
        const v = clamp((k - c.d) / 0.24), was = c.g.visible
        c.g.visible = v > 0.01
        if (c.g.visible) { c.show(v > 0.99 ? 2 : v); c.g.rotation.z = Math.sin(t * 0.9 + c.ph) * 0.012 }
        // des étincelles là où la silhouette est en train de se composer
        if (emit && v > 0.01 && v < 0.95 && (!was || Math.random() < 0.6)) emit(c.x + (Math.random() - 0.5) * 0.55, DECK + v * 1.7 + (Math.random() - 0.5) * 0.3, c.z + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.3, 0.4 + Math.random() * 0.5, 0, 0.6, '.*+\''[Math.floor(Math.random() * 4)], warm, 0.12)
        if (c.f) c.f.k = v
      }
    },
  }
}

// ---------- 5. la grille de la porte ----------
export function buildGate(x: number, z: number, hw: number, spring: number, parent: THREE.Object3D) {
  const g = new THREE.Group(), n = 5, mat = lit('fer'), up: THREE.Mesh[] = [], flat: THREE.Mesh[] = []
  // les barreaux suivent l'arche de la porte
  for (let i = -n + 1; i < n; i++) {
    const bx = (i * hw) / n, h = spring + Math.sqrt(hw * hw - bx * bx) + 0.1
    const b = new THREE.Mesh(new THREE.BoxGeometry(1, h - 0.1, 0.1), mat), tip = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.26, 4), mat)
    b.position.set(bx, h / 2 + 0.05, 0); tip.position.set(bx, 0.02, 0); tip.rotation.x = Math.PI; up.push(b, tip); g.add(b, tip)
  }
  for (const y of [0.9, 2.2, spring]) { const b = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 1, 0.1), mat); b.position.y = y; flat.push(b); g.add(b) }
  g.position.set(x, 0, z); parent.add(g)
  // Elle monte dans l'épaisseur du mur : la façade la cache. `cell` : la taille d'une case de l'image, à cette distance ;
  // un barreau plus fin qu'une case disparaissait une fois sur deux.
  return (k: number, cell = 0) => {
    g.position.y = ss(k) * (spring + hw + 0.3); g.visible = k < 0.995
    const w = clamp(cell * 1.08, 0.095, 0.26)
    for (const b of up) { b.scale.x = w; if (b.geometry.type === 'ConeGeometry') b.scale.z = 0.09 }
    for (const b of flat) b.scale.y = w
  }
}

// ---------- 5. le serpent, au sol, à côté de lui ----------
/** Il avance comme un vrai serpent : l'onde reste en place sur la route et le corps y glisse. */
export class Companion {
  root = new THREE.Group()
  private N = 46; private RAD = 7; private L = 1.9
  private geo: THREE.BufferGeometry
  private head = new THREE.Group()
  private tongue: THREE.Mesh
  private dir = -1
  /** l'ampleur de l'onde (1 : à terre ; plus : il nage) */
  amp = 1
  private c = V(); private a = V(); private b = V(); private u = V(); private w = V()
  constructor(private pathX: PathX) {
    const n = (this.N + 1) * (this.RAD + 1), idx: number[] = []
    for (let i = 0; i < this.N; i++) for (let j = 0; j < this.RAD; j++) { const p = i * (this.RAD + 1) + j, q = p + this.RAD + 1; idx.push(p, q, p + 1, q, q + 1, p + 1) }
    this.geo = new THREE.BufferGeometry()
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage))
    this.geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage))
    this.geo.setIndex(idx)
    const body = new THREE.Mesh(this.geo, lit('écailles', { grain: 0.4, grainScale: 26, side: THREE.DoubleSide, emitBoost: 1 }))
    body.frustumCulled = false
    const sk = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), lit('écailles', { grain: 0.25, grainScale: 30 })); sk.scale.set(0.85, 0.6, 1.5); sk.position.z = 0.06
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), lit('lune', { emitBoost: 0.8 })); e.position.set(s * 0.052, 0.032, 0.1); this.head.add(e) }
    this.tongue = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.13), lit('cape', { emitBoost: 1 })); this.tongue.position.set(0, -0.012, 0.24)
    this.head.add(sk, this.tongue)
    this.root.add(body, this.head)
    this.root.visible = false
  }
  /** un point du corps : `s` de 0 (la tête) à 1 (la queue) */
  private at(s: number, zH: number, off: number, t: number, still: number, out: THREE.Vector3, y0: number) {
    const z = zH - this.dir * s * this.L
    const env = Math.min(1, s * 5) * (1 - s * 0.35), A = (0.13 + 0.03 * still) * this.amp
    const x = this.pathX(z) + off + Math.sin(z * 6.4 + still * Math.sin(t * 0.8) * 0.25) * A * env
    const up = ss((0.2 - s) / 0.2) // le cou se dresse
    return out.set(x, y0 + 0.055 + up * (0.17 + 0.05 * still + Math.sin(t * 1.7) * 0.012), z - this.dir * up * -0.1)
  }
  update(zH: number, off: number, dir: number, speed: number, t: number, dt: number, y0 = DECK) {
    this.dir += (dir - this.dir) * Math.min(1, dt * 4)
    const still = 1 - clamp(speed / 0.8), P = this.geo.attributes.position as THREE.BufferAttribute, Q = this.geo.attributes.normal as THREE.BufferAttribute
    for (let i = 0; i <= this.N; i++) {
      const s = i / this.N
      this.at(s, zH, off, t, still, this.c, y0); this.at(Math.max(0, s - 0.012), zH, off, t, still, this.a, y0); this.at(Math.min(1, s + 0.012), zH, off, t, still, this.b, y0)
      this.a.sub(this.b); if (this.a.lengthSq() < 1e-9) this.a.set(0, 0, -1); this.a.normalize()
      this.u.set(0, 1, 0).cross(this.a); if (this.u.lengthSq() < 1e-6) this.u.set(1, 0, 0); this.u.normalize(); this.w.crossVectors(this.a, this.u)
      const r = 0.068 * (s < 0.12 ? 0.8 : 1) * Math.min(1, (1.02 - s) * 2.4)
      for (let j = 0; j <= this.RAD; j++) {
        const q = (j / this.RAD) * 6.283, cx = Math.cos(q), cy = Math.sin(q), k = i * (this.RAD + 1) + j
        const nx = this.u.x * cx + this.w.x * cy, ny = this.u.y * cx + this.w.y * cy, nz = this.u.z * cx + this.w.z * cy
        P.setXYZ(k, this.c.x + nx * r, this.c.y + ny * r, this.c.z + nz * r); Q.setXYZ(k, nx, ny, nz)
      }
    }
    P.needsUpdate = Q.needsUpdate = true
    this.at(0, zH, off, t, still, this.head.position, y0)
    // à l'arrêt, il lève les yeux vers le voyageur ; en marche, il regarde devant
    this.head.rotation.y = (this.dir < 0 ? Math.PI : 0) + Math.sin(t * 0.7) * 0.2 + still * 0.7 * (off > 0 ? 1 : -1)
    this.head.rotation.x = -still * 0.25
    const f = (t * 0.55) % 1
    this.tongue.visible = f < 0.16 && Math.sin(t * 60) > -0.4
  }
}
