// L'histoire de la marche : la route est la vie d'un produit. On part dans le flou, et à chaque arrêt quelque chose
// bloque ; la pièce ramassée débloque la suite, sous nos yeux. C'est ce qui rend l'arrêt logique.
//   Data      la route est dans le noir      la lanterne   les bornes s'allument, une à une, jusqu'à la porte
//   UX/UI     la route s'arrête dans l'eau   les bottes    des pierres sortent de l'eau sous ses pas
//   Tech      des ronces barrent la route    la lame       les ronces tombent
//   Marketing il n'y a personne              la cape       des gens arrivent, avec leurs feux
//   IA        la porte est fermée            le serpent    il marche à côté, se glisse entre les barreaux, la grille monte
// Tout suit le niveau de la pièce (0..1) et la position du voyageur : on remonte la page, l'obstacle revient.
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
  return (level: number, emit: Emit | null) => {
    const k = ss((level - 0.35) / 0.6)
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
export function buildFolk(pathX: PathX, parent: THREE.Object3D) {
  const R = rng(9), all: { g: THREE.Group; x: number; z: number; d: number; ph: number }[] = [], lights: { f: Folk; d: number }[] = []
  // à gauche, au bord des dalles ; à droite, sur des pierres dans l'eau (la caméra passe de ce côté)
  const rows = [-66.9, -68.3, -69.4, -70.9, -72.2, -73.4, -74.9, -76.1, -84.6, -86.2, -87.6, -89.2]
  rows.forEach((z, n) => {
    for (const s of [-1, 1]) {
      if (s > 0 && (z < -78 || n < 2)) continue // la stèle suivante est de ce côté
      const zz = z + (R() - 0.5) * 0.5, x = pathX(zz) + (s < 0 ? -1.12 - R() * 0.12 : 2.35 + R() * 0.5), out = s > 0
      const h = 1.42 + R() * 0.32, m = ['laine', 'capuche', 'cuir', 'toile'][(n * 2 + (s > 0 ? 1 : 0)) % 4], g = new THREE.Group()
      const PRO: [number, number][] = [[0.001, 0], [0.33, 0], [0.29, 0.22], [0.23, 0.5], [0.275, 0.68], [0.235, 0.755], [0.13, 0.785], [0.185, 0.84], [0.18, 0.925], [0.09, 1], [0.001, 1.02]]
      const cloak = new THREE.Mesh(new THREE.LatheGeometry(PRO.map(([q, y]) => new THREE.Vector2(q, y * h)), 16), lit(m, { grain: 0.4, grainScale: 12 }))
      cloak.scale.x = 0.8 // des épaules, tournées vers la route
      // la lumière qu'il tient devant lui, et le bras qui la porte
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.11), lit('lampe', { emitBoost: 1.1, grain: 0.05 })); lamp.position.set(-s * 0.4, h * 0.56, 0.05)
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.34, 7), lit(m, { grain: 0.4 })); arm.rotation.z = -s * 1.35; arm.position.set(-s * 0.26, h * 0.64, 0.05)
      g.add(cloak, lamp, arm)
      if (out) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.7, 11), lit('pavé', { grainScale: 5 })); st.position.y = -0.35; g.add(st) }
      bake(g); g.position.set(x, DECK, zz); g.rotation.y = (R() - 0.5) * 0.5; parent.add(g)
      const d = clamp((-66 - z) / 24) * 0.62 + (s > 0 ? 0.06 : 0)
      all.push({ g, x, z: zz, d, ph: R() * 6 })
      if (n % 2 === 0) lights.push({ f: { p: V(x - s * 0.42, DECK + h * 0.6, zz), k: 0 }, d })
    }
  })
  const warm = new THREE.Color(1.5, 0.95, 0.45)
  return {
    folk: lights.map((l) => l.f),
    update(k: number, t: number, emit: Emit | null) {
      for (const c of all) {
        const v = ss((k - c.d) / 0.2), was = c.g.visible
        c.g.visible = v > 0.01
        // ils sortent de l'ombre, du bas vers le haut, dans une gerbe d'étincelles
        c.g.scale.set(0.6 + 0.4 * v, Math.max(0.01, v), 0.6 + 0.4 * v)
        c.g.rotation.z = Math.sin(t * 1.1 + c.ph) * 0.018
        if (emit && c.g.visible && !was) for (let i = 0; i < 10; i++) emit(c.x + (Math.random() - 0.5) * 0.5, DECK + Math.random() * 1.2, c.z + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.3, 0.5 + Math.random() * 0.6, 0, 0.7, '.*+\''[i % 4], warm, 0.13)
      }
      for (const l of lights) l.f.k = ss((k - l.d) / 0.2)
    },
  }
}

// ---------- 5. la grille de la porte ----------
export function buildGate(x: number, z: number, hw: number, spring: number, parent: THREE.Object3D) {
  const g = new THREE.Group(), n = 6, bar = (w: number, h: number, bx: number, by: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.09), lit('fer')); b.position.set(bx, by, 0); g.add(b) }
  // les barreaux suivent l'arche de la porte
  for (let i = -n + 1; i < n; i++) {
    const bx = (i * hw) / n, h = spring + Math.sqrt(hw * hw - bx * bx) + 0.1
    bar(0.085, h - 0.1, bx, h / 2 + 0.05)
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 4), lit('fer')); tip.position.set(bx, 0.04, 0); tip.rotation.x = Math.PI; g.add(tip)
  }
  for (const y of [0.9, 2.2, spring]) bar(hw * 2, 0.1, 0, y)
  bake(g); g.position.set(x, 0, z); parent.add(g)
  // elle monte dans l'épaisseur du mur : la façade la cache
  return (k: number) => { g.position.y = ss(k) * (spring + hw + 0.3); g.visible = k < 0.995 }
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
    const env = Math.min(1, s * 5) * (1 - s * 0.35), A = 0.13 + 0.03 * still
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
