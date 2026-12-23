// Le voyageur. Corps : le mannequin animé de Quaternius (Universal Animation Library, licence CC0), chargé
// depuis public/models/voyageur.json (glTF en JSON, données embarquées). Les vêtements sont des enveloppes du corps : on reprend sa géométrie,
// on la gonfle le long des normales et on la découpe par zone d'os, si bien qu'ils suivent chaque mouvement.
// Il part léger (tunique, capuche). Chaque compétence lui ajoute une pièce : lanterne (Data), bottes (UX/UI),
// lame (Tech), cape à l'emblème (Marketing), serpent (IA). `equip(piece, k)` règle une pièce (k de 0 à 1).
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
// le décodeur en JavaScript pur : l'aperçu peut refuser le WebAssembly, et le modèle est petit (quelques millisecondes)
import { MeshoptDecoder } from './meshopt.js'
import { lit, setPoint, LIGHTS } from './lit'
import { MATS } from './materials'

export type Piece = 'lanterne' | 'bottes' | 'lame' | 'cape' | 'serpent'
export const PIECES: Piece[] = ['lanterne', 'bottes', 'lame', 'cape', 'serpent']

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const mesh = (g: THREE.BufferGeometry, mat: string, o: Parameters<typeof lit>[1] = {}) => new THREE.Mesh(g, lit(mat, o))

// ---------- zones du corps, par os dominant ----------
type Zone = 'tete' | 'mains' | 'tunique' | 'jambes' | 'pieds'
const ZONES: Zone[] = ['tete', 'mains', 'tunique', 'jambes', 'pieds']
function zoneOf(bone: string, y: number): Zone {
  if (/head|neck/.test(bone)) return 'tete'
  if (/hand|thumb|f_/.test(bone)) return 'mains'
  if (/foot|toe/.test(bone)) return 'pieds'
  if (/shin/.test(bone)) return y < 0.3 ? 'pieds' : 'jambes'
  if (/thigh/.test(bone)) return y > 0.6 ? 'tunique' : 'jambes'
  return 'tunique'
}

/** Enveloppe d'une zone : triangles de la zone, gonflés le long des normales, lissés (le tissu efface l'anatomie),
 * évasés vers le bas si `flare` > 0, avec le même squelette que le corps. */
function shell(src: THREE.SkinnedMesh, zoneIdx: Uint8Array, zones: Zone[], off: number, mat: string, o: Parameters<typeof lit>[1] = {}, smooth = 0, flare = 0) {
  const g = src.geometry
  const pos = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute
  const index = g.index!
  const keep: number[] = []
  const want = new Set(zones.map((z) => ZONES.indexOf(z)))
  // chaque triangle va à la zone de la majorité de ses sommets : aucun triangle n'est perdu entre deux zones
  // (exiger les trois sommets dans la zone laissait des trous aux coutures, au genou et à la taille)
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2)
    const za = zoneIdx[a], zb = zoneIdx[b], zc = zoneIdx[c]
    const zone = za === zb || za === zc ? za : zb === zc ? zb : za
    if (want.has(zone)) keep.push(a, b, c)
  }
  const n = pos.count
  const p2 = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const y = pos.getY(i)
    // évasement : sous la taille, le tissu s'écarte du corps (horizontalement)
    // le maillage est centré (y de -0,94 à 0,94, la taille vers -0,05) : seule la jupe de la tunique s'évase,
    // sous la taille. (Évaser depuis y = 1 gonflait tout le buste comme une doudoune.)
    const fl = flare > 0 ? Math.max(0, -0.05 - y) * flare : 0
    const nx = nor.getX(i), nz = nor.getZ(i), h = Math.hypot(nx, nz) || 1
    p2[i * 3] = pos.getX(i) + nx * off + (nx / h) * fl
    p2[i * 3 + 1] = y + nor.getY(i) * off
    p2[i * 3 + 2] = pos.getZ(i) + nz * off + (nz / h) * fl
  }
  if (smooth > 0) {
    // sommets confondus (coutures d'UV) : un seul groupe, sinon le lissage ouvre les coutures
    const key = new Map<string, number>(), grp = new Int32Array(n)
    for (let i = 0; i < n; i++) {
      const k = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`
      let id = key.get(k)
      if (id === undefined) { id = key.size; key.set(k, id) }
      grp[i] = id
    }
    const G = key.size
    const nb: Set<number>[] = Array.from({ length: G }, () => new Set())
    for (let t = 0; t < keep.length; t += 3) {
      const a = grp[keep[t]], b = grp[keep[t + 1]], c = grp[keep[t + 2]]
      nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b)
    }
    const gp = new Float32Array(G * 3), cnt = new Float32Array(G)
    for (let i = 0; i < n; i++) { const q = grp[i]; gp[q * 3] += p2[i * 3]; gp[q * 3 + 1] += p2[i * 3 + 1]; gp[q * 3 + 2] += p2[i * 3 + 2]; cnt[q]++ }
    for (let q = 0; q < G; q++) if (cnt[q]) { gp[q * 3] /= cnt[q]; gp[q * 3 + 1] /= cnt[q]; gp[q * 3 + 2] /= cnt[q] }
    const tmp = new Float32Array(G * 3)
    for (let it = 0; it < smooth; it++) {
      for (let q = 0; q < G; q++) {
        const s0 = nb[q]
        if (!s0.size) { tmp[q * 3] = gp[q * 3]; tmp[q * 3 + 1] = gp[q * 3 + 1]; tmp[q * 3 + 2] = gp[q * 3 + 2]; continue }
        let x = 0, y = 0, z = 0
        for (const r of s0) { x += gp[r * 3]; y += gp[r * 3 + 1]; z += gp[r * 3 + 2] }
        const k = 1 / s0.size
        tmp[q * 3] = gp[q * 3] * 0.5 + x * k * 0.5
        tmp[q * 3 + 1] = gp[q * 3 + 1] * 0.5 + y * k * 0.5
        tmp[q * 3 + 2] = gp[q * 3 + 2] * 0.5 + z * k * 0.5
      }
      gp.set(tmp)
    }
    for (let i = 0; i < n; i++) { const q = grp[i]; p2[i * 3] = gp[q * 3]; p2[i * 3 + 1] = gp[q * 3 + 1]; p2[i * 3 + 2] = gp[q * 3 + 2] }
  }
  const ng = new THREE.BufferGeometry()
  ng.setAttribute('position', new THREE.BufferAttribute(p2, 3))
  ng.setAttribute('skinIndex', g.attributes.skinIndex)
  ng.setAttribute('skinWeight', g.attributes.skinWeight)
  ng.setIndex(keep)
  ng.computeVertexNormals()
  const sm = new THREE.SkinnedMesh(ng, lit(mat, o))
  sm.bind(src.skeleton, src.bindMatrix)
  sm.frustumCulled = false
  return sm
}

// ---------- cape : tissu en points reliés (Verlet) ----------
export class Cloth {
  W = 15
  H = 21
  pos: THREE.Vector3[] = []
  prev: THREE.Vector3[] = []
  rest: number
  geo: THREE.BufferGeometry
  mesh: THREE.Mesh
  ready = false
  /** le sol : assis, le manteau s'y pose au lieu de passer dessous */
  floor = -1e9
  /** la frange : deux fils par point du bord bas, en traits fins (pas en glyphes), comme le crin chez Ansenjeo */
  fringe: THREE.LineSegments
  /** `flare` : le tissu s'élargit vers le bas (un manteau ample, pas une bannière) */
  constructor(public width = 0.74, public length = 1.14, mat = 'manteau', public flare = 0.8) {
    const fg = new THREE.BufferGeometry()
    fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.W * 2 * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage))
    this.fringe = new THREE.LineSegments(fg, new THREE.LineBasicMaterial({ color: '#b0258f', transparent: true, opacity: 0.85 }))
    this.fringe.frustumCulled = false
    this.rest = length / (this.H - 1)
    this.geo = new THREE.PlaneGeometry(width, length, this.W - 1, this.H - 1)
    // les plis : des creux plus sombres qui s'ouvrent vers le bas, et un galon terre cuite au bord (sans eux, le
    // manteau vu de dos est un rectangle uni)
    const tone = new Float32Array(this.W * this.H * 3)
    for (let j = 0; j < this.H; j++) for (let i = 0; i < this.W; i++) {
      const v = j / (this.H - 1), x = (i / (this.W - 1)) * 2 - 1
      const f = 0.5 + 0.5 * Math.cos(x * 10.5 + Math.sin(v * 2.4 + x * 2) * 0.7), deep = 0.25 + 0.75 * Math.min(1, v * 1.8)
      const k = (1 - (1 - f) * 0.78 * deep) * (1 - Math.abs(x) ** 3 * 0.25), hem = j === this.H - 2 || j === this.H - 3
      tone.set(hem ? [0.78 * k, 0.36 * k, 0.27 * k] : [k, k * (0.94 + 0.06 * f), k * (0.9 + 0.1 * f)], (j * this.W + i) * 3)
    }
    this.geo.setAttribute('color', new THREE.BufferAttribute(tone, 3))
    this.mesh = new THREE.Mesh(this.geo, lit(mat, { side: THREE.DoubleSide, grain: 0.35, grainScale: 14, vertexColors: true, tone: 1 }))
    this.mesh.frustumCulled = false
    for (let k = 0; k < this.W * this.H; k++) { this.pos.push(V()); this.prev.push(V()) }
  }
  /** Le tissu voyage avec le corps : on déplace (et tourne) tous ses points avec lui, en gardant un léger retard. Sans
   *  ça, sur un appareil lent, le corps avance de vingt centimètres entre deux images et le manteau traîne derrière. */
  carry(from: THREE.Vector3, to: THREE.Vector3, yaw: number) {
    if (!this.ready) return
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z
    const lag = Math.min(0.22, 0.012 / Math.max(1e-4, Math.hypot(dx, dz))) // au plus 1,2 cm de retard par image
    const k = 1 - lag, c = Math.cos(yaw * 0.9), s = Math.sin(yaw * 0.9)
    for (const L of [this.pos, this.prev]) for (const p of L) {
      const x = p.x - from.x, z = p.z - from.z
      p.x = from.x + x * c + z * s + dx * k
      p.z = from.z - x * s + z * c + dz * k
      p.y += dy
    }
  }
  step(dt: number, pin: (i: number) => THREE.Vector3, wind: THREE.Vector3, body: { c: THREE.Vector3; r: number }[], t: number) {
    const W = this.W, H = this.H, g = -9.8 * dt * dt
    if (!this.ready) {
      for (let k = 0; k < this.pos.length; k++) {
        this.pos[k].copy(pin(k % W)).add(V(0, -Math.floor(k / W) * this.rest, 0))
        this.prev[k].copy(this.pos[k])
      }
      this.ready = true
    }
    for (let k = W; k < this.pos.length; k++) {
      const p = this.pos[k], q = this.prev[k]
      const j = Math.floor(k / W)
      const vx = (p.x - q.x) * 0.96, vy = (p.y - q.y) * 0.96, vz = (p.z - q.z) * 0.96
      q.copy(p)
      const fl = 1 + Math.sin(t * 3.1 + k * 0.71) * 0.35 + Math.sin(t * 5.3 + j * 0.9) * 0.2
      const wk = (j / H) * dt * dt * fl
      p.x += vx + wind.x * wk
      p.y += vy + g + wind.y * wk
      p.z += vz + wind.z * wk
    }
    for (let i = 0; i < W; i++) { this.pos[i].copy(pin(i)); this.prev[i].copy(this.pos[i]) }
    const restX = this.width / (W - 1)
    const tmp = V()
    for (let it = 0; it < 10; it++) {
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const k = j * W + i
        if (i < W - 1) this.solve(k, k + 1, restX * (1 + this.flare * (j / H)))
        if (j < H - 1) this.solve(k, k + W, this.rest)
      }
      for (let k = W; k < this.pos.length; k++) {
        const p = this.pos[k]
        for (const b of body) {
          tmp.copy(p).sub(b.c)
          const l = tmp.length()
          if (l < b.r) p.copy(b.c).addScaledVector(tmp.normalize(), b.r)
        }
        if (p.y < this.floor) { p.y = this.floor; this.prev[k].lerp(p, 0.5) } // il frotte
      }
    }
    const a = this.geo.attributes.position as THREE.BufferAttribute
    for (let k = 0; k < this.pos.length; k++) a.setXYZ(k, this.pos[k].x, this.pos[k].y, this.pos[k].z)
    a.needsUpdate = true
    this.geo.computeVertexNormals()
    this.geo.computeBoundingSphere()
    // la frange suit le bord bas, dans le prolongement du tissu
    const fp = this.fringe.geometry.attributes.position as THREE.BufferAttribute
    const last = (this.H - 1) * W, d = V()
    for (let i = 0; i < W; i++) {
      const p = this.pos[last + i], q = this.pos[last - W + i]
      d.copy(p).sub(q).normalize()
      for (let k = 0; k < 2; k++) {
        const sx = (k - 0.5) * (this.width / W) * 0.5, len = 0.07 + ((i * 7 + k * 3) % 5) * 0.012
        fp.setXYZ((i * 2 + k) * 2, p.x + sx, p.y, p.z)
        fp.setXYZ((i * 2 + k) * 2 + 1, p.x + sx + d.x * len, p.y + d.y * len - 0.01, p.z + d.z * len)
      }
    }
    fp.needsUpdate = true
  }
  private solve(a: number, b: number, rest: number) {
    const W = this.W
    const pa = this.pos[a], pb = this.pos[b]
    const dx = pb.x - pa.x, dy = pb.y - pa.y, dz = pb.z - pa.z
    const l = Math.hypot(dx, dy, dz) || 1e-6
    const diff = (l - rest) / l
    if (a < W && b < W) return
    if (a < W) { pb.x -= dx * diff; pb.y -= dy * diff; pb.z -= dz * diff; return }
    const h = diff * 0.5
    pa.x += dx * h; pa.y += dy * h; pa.z += dz * h
    pb.x -= dx * h; pb.y -= dy * h; pb.z -= dz * h
  }
}

// ---------- pièces rigides ----------
export function lantern() {
  const g = new THREE.Group()
  const glow = mesh(new THREE.SphereGeometry(0.05, 12, 10), 'braise', { emitBoost: 2.4 })
  const top = mesh(new THREE.ConeGeometry(0.085, 0.07, 6), 'acier')
  top.position.y = 0.12
  const base = mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.025, 6), 'acier')
  base.position.y = -0.095
  const ring = mesh(new THREE.TorusGeometry(0.035, 0.01, 6, 12), 'acier')
  ring.position.y = 0.18
  for (let i = 0; i < 6; i++) {
    const bar = mesh(new THREE.BoxGeometry(0.012, 0.17, 0.012), 'acier')
    const a = (i / 6) * Math.PI * 2
    bar.position.set(Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07)
    g.add(bar)
  }
  g.add(glow, top, base, ring)
  g.userData.glow = glow
  return g
}
export function blade() {
  const g = new THREE.Group()
  const shape = new THREE.Shape()
  shape.moveTo(-0.028, 0); shape.lineTo(0.028, 0); shape.lineTo(0.024, 0.66); shape.lineTo(0, 0.78); shape.lineTo(-0.024, 0.66); shape.closePath()
  const steel = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.006, bevelSegments: 1 }), 'fer')
  steel.position.z = -0.004
  const guard = mesh(new THREE.BoxGeometry(0.2, 0.035, 0.045), 'or')
  const grip = mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.19, 8), 'sellier')
  grip.position.y = -0.11
  const pommel = mesh(new THREE.SphereGeometry(0.03, 8, 6), 'or')
  pommel.position.y = -0.215
  g.add(steel, guard, grip, pommel)
  return g
}
function hoodGeo() {
  // une coque de tissu sur la tête, étirée en pointe vers l'arrière et évasée sur les épaules, ouverte devant sur le
  // visage. L'ouverture est une ogive : le haut du crâne reste couvert, le front est dans l'ombre du bord. C'est
  // cette ouverture, bordée d'un liseré clair, qui dit « capuche » de loin.
  const R = 0.158, WS = 40, HS = 24, TL = Math.PI * 0.86
  const T_TOP = Math.PI * 0.345, A = Math.PI * 0.33 // haut de l'ouverture (depuis le sommet) et demi-largeur en bas
  const deform = (v: THREE.Vector3) => {
    let { x, y, z } = v
    // derrière, le tissu tombe en pointe : il s'allonge vers l'arrière et se resserre en arête vers le haut (de dos,
    // la capuche est une ogive, pas un casque)
    if (z < 0) {
      const up = Math.max(0, y / R), back = -z / R
      z *= 1 + up * 0.55; y += Math.max(0, -z) * 0.16 * up
      x *= 1 - 0.42 * back * up
    }
    x *= 1 - 0.18 * Math.max(0, y / R) ** 2 // le sommet s'arrondit en pointe
    if (y < -0.05) { const k = (-0.05 - y) / 0.1; x *= 1 + k * 0.45; z *= 1 + k * 0.3 } // le camail prend le relais sur les épaules
    return v.set(x, y, z)
  }
  const sph = (ph: number, th: number, r = R) => V(-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th), r * Math.sin(ph) * Math.sin(th))
  // dans l'ouverture : une demi-ellipse dans le plan (écart au devant, angle depuis le sommet), ouverte vers le bas
  const inside = (ph: number, th: number) => {
    const d = Math.atan2(Math.sin(ph - Math.PI / 2), Math.cos(ph - Math.PI / 2))
    return (d / A) ** 2 + ((th - TL) / (TL - T_TOP)) ** 2 < 1
  }
  const g = new THREE.SphereGeometry(R, WS, HS, 0, Math.PI * 2, 0, TL)
  const p = g.attributes.position as THREE.BufferAttribute
  const v = V()
  for (let i = 0; i < p.count; i++) { deform(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z) }
  // on retire les triangles dont le centre tombe dans l'ouverture
  const idx = g.index!, keep: number[] = []
  const angles = (i: number) => [((i % (WS + 1)) / WS) * Math.PI * 2, (Math.floor(i / (WS + 1)) / HS) * TL]
  for (let t = 0; t < idx.count; t += 3) {
    let ph = 0, th = 0, sx = 0, sy = 0
    for (let k = 0; k < 3; k++) { const [a, b] = angles(idx.getX(t + k)); sx += Math.cos(a); sy += Math.sin(a); th += b / 3 }
    ph = Math.atan2(sy, sx)
    if (!inside(ph, th)) keep.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2))
  }
  g.setIndex(keep)
  g.computeVertexNormals()
  // le bord de l'ouverture, pour le liseré : l'ogive, d'un côté du cou à l'autre en passant sur le front
  const edge: THREE.Vector3[] = []
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI
    const d = A * Math.cos(a), th = TL - (TL - T_TOP) * Math.sin(a)
    edge.push(deform(sph(Math.PI / 2 + d, th, R * 1.04)))
  }
  return { geo: g, edge }
}

export function snakeCoil() {
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= 48; i++) {
    const t = i / 48, a = t * Math.PI * 5.2
    pts.push(V(Math.cos(a) * 0.075, 0.06 - t * 0.26, Math.sin(a) * 0.075))
  }
  pts.push(V(0.09, -0.24, 0.1), V(0.12, -0.28, 0.18))
  const curve = new THREE.CatmullRomCurve3(pts.reverse())
  const g = new THREE.TubeGeometry(curve, 160, 0.022, 8, false)
  const p = g.attributes.position as THREE.BufferAttribute
  const rad = 9
  for (let i = 0; i <= 160; i++) {
    const t = i / 160, c = curve.getPoint(t)
    const k = t > 0.75 ? 0.25 + (1 - t) * 3 : Math.min(1, 0.7 + t * 2) // tête marquée, queue fine
    for (let j = 0; j < rad; j++) {
      const idx = i * rad + j
      if (idx >= p.count) continue
      const v = V(p.getX(idx), p.getY(idx), p.getZ(idx)).sub(c).multiplyScalar(k)
      p.setXYZ(idx, c.x + v.x, c.y + v.y, c.z + v.z)
    }
  }
  g.computeVertexNormals()
  const grp = new THREE.Group()
  grp.add(mesh(g, 'écailles', { grain: 0.5, grainScale: 60 }))
  const head = mesh(new THREE.SphereGeometry(0.034, 12, 8), 'écailles')
  head.scale.set(0.85, 0.55, 1.35)
  const h0 = curve.getPoint(0), h1 = curve.getPoint(0.02)
  head.position.copy(h0)
  head.lookAt(h0.clone().add(h0.clone().sub(h1)))
  grp.add(head)
  grp.userData.head = head
  return grp
}


/** Une botte (pour la stèle et les pages projet) : une tige qui s'évase, un revers, un pied arrondi, une semelle, une sangle. */
export function bootMesh() {
  const g = new THREE.Group()
  const lathe = (p: number[][], m: string) => mesh(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 20), m)
  const shaft = lathe([[0.056, 0.03], [0.058, 0.08], [0.052, 0.13], [0.058, 0.22], [0.068, 0.3], [0.07, 0.31]], 'cuir')
  const cuff = lathe([[0.07, 0.295], [0.084, 0.3], [0.088, 0.325], [0.083, 0.352], [0.07, 0.356], [0.055, 0.34]], 'sellier')
  const foot = mesh(new THREE.SphereGeometry(1, 18, 12), 'cuir'); foot.scale.set(0.058, 0.052, 0.115); foot.position.set(0, 0.052, 0.055)
  const toe = mesh(new THREE.SphereGeometry(1, 16, 10), 'cuir'); toe.scale.set(0.055, 0.04, 0.06); toe.position.set(0, 0.044, 0.125)
  const sole = mesh(new THREE.CapsuleGeometry(0.056, 0.13, 4, 14), 'sellier'); sole.rotation.x = Math.PI / 2; sole.scale.set(1.04, 1, 0.2); sole.position.set(0, 0.012, 0.062)
  const heel = mesh(new THREE.BoxGeometry(0.09, 0.026, 0.06), 'sellier'); heel.position.set(0, 0.002, -0.018)
  const strap = mesh(new THREE.TorusGeometry(0.058, 0.009, 6, 22), 'sellier'); strap.rotation.x = Math.PI / 2 - 0.25; strap.position.y = 0.115
  const buckle = mesh(new THREE.BoxGeometry(0.03, 0.03, 0.012), 'or'); buckle.position.set(0.052, 0.118, 0.034); buckle.rotation.y = 1
  g.add(shaft, cuff, foot, toe, sole, heel, strap, buckle)
  return g
}
/** La cape portée par personne : elle garde la forme des épaules, ses plis s'ouvrent vers le bas. Vue de dos, avec l'emblème. */
export function capeMesh() {
  const U = 44, W = 30, pos: number[] = [], idx: number[] = [], g = new THREE.Group()
  for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) {
    const v = j / W, u = (i / U) * 2 - 1, a = u * 1.72, sh = Math.sin(Math.min(1, v * 5) * Math.PI / 2)
    const r = 0.09 + 0.12 * sh + 0.12 * v * v, fold = (0.02 + 0.05 * v) * Math.min(1, v * 1.6) * Math.sin(u * 13 + Math.sin(u * 4) * 1.2)
    pos.push(Math.sin(a) * (r * 1.18 + fold), 0.46 - 0.05 * sh - v * 0.93 + Math.cos(u * 6.4) * 0.014 * v, Math.cos(a) * (r * 0.72 + fold))
    if (i < U && j < W) { const p = j * (U + 1) + i; idx.push(p, p + U + 1, p + 1, p + 1, p + U + 1, p + U + 2) }
  }
  const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); c.setIndex(idx); c.computeVertexNormals()
  g.add(new THREE.Mesh(c, lit('cape', { side: THREE.DoubleSide, grain: 0.35, grainScale: 14 })))
  const col = mesh(new THREE.TorusGeometry(0.1, 0.026, 8, 26), 'cape'); col.rotation.x = Math.PI / 2; col.scale.set(1.1, 0.78, 1); col.position.y = 0.455
  const em = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 26), 'or'); em.rotation.x = Math.PI / 2; em.position.set(0, 0.12, 0.2)
  g.add(col, em)
  return g
}
/** Le serpent au repos, le même corps que sur la route : il ondule à plat, la tête levée. */
export function snakeRest() {
  const g = new THREE.Group(), N = 90, R = 10, pos: number[] = [], nor: number[] = [], idx: number[] = []
  const at = (s: number) => { const up = Math.max(0, (0.24 - s) / 0.24) ** 1.7; return V(-0.62 + s * 1.3 + up * 0.1, 0.055 + up * 0.3, Math.sin(s * 13.5 + 0.6) * 0.17 * Math.min(1, s * 4) * (1 - s * 0.3)) }
  for (let i = 0; i <= N; i++) {
    const s = i / N, c = at(s), t = at(Math.max(0, s - 0.01)).sub(at(Math.min(1, s + 0.01))).normalize(), u = V(0, 1, 0).cross(t).normalize(), w = V().crossVectors(t, u)
    const r = 0.062 * (s < 0.1 ? 0.78 + s * 2.2 : 1) * Math.min(1, (1.02 - s) * 2.6)
    for (let j = 0; j <= R; j++) { const q = (j / R) * Math.PI * 2, n = u.clone().multiplyScalar(Math.cos(q)).addScaledVector(w, Math.sin(q)); pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); nor.push(n.x, n.y, n.z); if (i < N && j < R) { const p = i * (R + 1) + j; idx.push(p, p + R + 1, p + 1, p + 1, p + R + 1, p + R + 2) } }
  }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); b.setIndex(idx)
  g.add(new THREE.Mesh(b, lit('écailles', { grain: 0.4, grainScale: 26, side: THREE.DoubleSide })))
  const h = new THREE.Group(); h.position.copy(at(0)); h.rotation.set(0, -Math.PI / 2 + 0.35, 0)
  const sk = mesh(new THREE.SphereGeometry(0.1, 16, 12), 'écailles'); sk.scale.set(0.84, 0.6, 1.4); sk.position.z = 0.05; h.add(sk)
  for (const x of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.02, 8, 6), 'lune', { emitBoost: 1 }); e.position.set(x * 0.055, 0.034, 0.1); h.add(e) }
  const to = mesh(new THREE.BoxGeometry(0.014, 0.008, 0.11), 'cape', { emitBoost: 1 }); to.position.set(0, -0.012, 0.235); h.add(to)
  g.add(h)
  return g
}

// Le modèle est un glTF en JSON dont les données sont embarquées en base64 (data:). L'aperçu des artefacts interdit
// de lire une adresse data: avec fetch : on décode nous-mêmes chaque tampon en blob, puis on donne le JSON au
// chargeur. Un seul fichier servi, aucune requête bloquée. Le modèle est partagé entre le voyage et la fiche du CV.
const modelCache = new Map<string, Promise<string>>()
async function modelJSON(url: string) {
  const j = await (await fetch(url)).json()
  for (const b of j.buffers ?? []) {
    const m = /^data:[^;,]*;base64,(.*)$/.exec(b.uri ?? '')
    if (!m) continue
    const raw = atob(m[1])
    const bytes = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
    b.uri = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }))
  }
  return JSON.stringify(j)
}
export async function loadModel(url: string) {
  if (!modelCache.has(url)) modelCache.set(url, modelJSON(url))
  const text = await modelCache.get(url)!
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(text, url.replace(/[^/]*$/, ''))
}

/** Le contre-jour propre au voyageur : un liseré de lumière sur son contour, de la couleur et du côté qu'on veut,
 *  réglé par chaque scène (le crépuscule du voyage, le feu du contact, la fiche du CV). Il se règle sur l'instance :
 *  le voyage, la fiche et le feu ont chacun leur voyageur, donc chacun son contre-jour. */
export type HeroRim = { uHRim: { value: number }; uHRimCol: { value: THREE.Color }; uHRimDir: { value: THREE.Vector3 } }
const RIM_DECL = 'uniform vec2 uFog;'
const RIM_AT = 'light += uMoonCol * rim;'
function rimify(m: THREE.Material, rim: HeroRim) {
  const sm = m as THREE.ShaderMaterial
  if (!sm.isShaderMaterial || sm.userData.rim || !sm.fragmentShader.includes(RIM_AT)) return
  sm.userData.rim = true
  sm.fragmentShader = sm.fragmentShader
    .replace(RIM_DECL, RIM_DECL + '\nuniform float uHRim; uniform vec3 uHRimCol, uHRimDir;')
    .replace(RIM_AT, RIM_AT + `
  {
    vec3 Ng = nz(vN) * (gl_FrontFacing ? 1.0 : -1.0);
    float hr = p01(1.0 - dot(Ng, V), 2.4) * uHRim * clamp(dot(Ng, uHRimDir) * 0.55 + 0.5, 0.0, 1.0);
    light += uHRimCol * hr * 0.6;
    spec += uHRimCol * hr * 0.45;
  }`)
  Object.assign(sm.uniforms, rim)
}

const MAT_CAPE = MATS.findIndex((m) => m.name === 'cape'), MAT_MANTEAU = MATS.findIndex((m) => m.name === 'manteau')
/** réglage de la ceinture (rayon en x, en z, hauteur et avance par rapport au bassin) */
export const BELT = { rx: 0.17, rz: 0.15, y: 0.08, z: 0.02 }

type Part = 'peau' | 'haut' | 'bas' | 'pieds'
/** Quelqu'un d'autre : le même corps, une autre tenue. Couleurs en hexadécimal ; `t` choisit l'instant de la pose. */
export type Look = { coat: string; legs: string; hair?: string; head: 'capuche' | 'court' | 'chignon' | 'long' | 'bonnet'; robe?: number; scarf?: string; pack?: string; lamp?: boolean; t: number; bow?: number; sit?: boolean }

export class Hero {
  private parts: { m: THREE.SkinnedMesh; part: Part }[] = []
  private face: THREE.Mesh[] = []
  private hood!: THREE.Mesh
  private cowl!: THREE.Mesh
  private clips: THREE.AnimationClip[] = []
  root = new THREE.Group()
  model!: THREE.Object3D
  body!: THREE.SkinnedMesh
  bones: Record<string, THREE.Bone> = {}
  mixer!: THREE.AnimationMixer
  actions: Record<string, THREE.AnimationAction> = {}
  pieces = {} as Record<Piece, THREE.Object3D[]>
  level = { lanterne: 0, bottes: 0, lame: 0, cape: 0, serpent: 0 } as Record<Piece, number>
  cloth = new Cloth()
  emblem!: THREE.Mesh
  strap?: THREE.Mesh
  lanternLight = V()
  /** contre-jour du voyageur (par défaut : la lune qui se lève derrière lui, froide, au crépuscule du voyage) */
  rim: HeroRim = { uHRim: { value: 0.9 }, uHRimCol: { value: new THREE.Color(0.62, 0.6, 0.95) }, uHRimDir: { value: V(-0.25, 0.55, 0.8).normalize() } }
  walk = 0
  speed = 1.25
  /** assis au bord du feu : 1 ; debout : 0 ; entre les deux, il se lève. Le modèle n'a pas d'animation assise : la pose
   *  est posée os par os, par-dessus le repos. `armed` : la main droite sur le pommeau de la lame plantée. */
  sit = 0
  armed = false
  breath = 0
  /** de combien le bassin descend quand il est assis (à appliquer à root.position.y) */
  drop = 0
  private t = 0
  private now = V()
  private last = V()
  private lastYaw = 0
  private hasLast = false
  constructor(public lightIndex = 0) {}

  static async load(url: string, lightIndex = 0) {
    const h = new Hero(lightIndex)
    const gltf = await loadModel(url)
    h.build(gltf.scene, gltf.animations)
    return h
  }

  addTo(scene: THREE.Object3D, overlay?: THREE.Object3D) {
    scene.add(this.root, this.cloth.mesh)
    // la frange est une couche fine : dans la couche de dessus si on en a une, sinon dans la scène
    ;(overlay ?? scene).add(this.cloth.fringe)
  }

  private build(scene: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.model = scene; this.clips = clips
    this.root.add(scene)
    const skinned: THREE.SkinnedMesh[] = []
    scene.traverse((o) => {
      if ((o as THREE.Bone).isBone) this.bones[o.name.replace('DEF-', '')] = o as THREE.Bone
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) skinned.push(o as THREE.SkinnedMesh)
    })
    scene.updateMatrixWorld(true)
    // le corps : on garde le maillage principal ; les vêtements le remplacent à l'écran
    const body = skinned.find((m) => (m.material as THREE.Material).name === 'M_Main') ?? skinned[0]
    for (const m of skinned) m.visible = false
    this.body = body
    const g = body.geometry
    const sk = g.attributes.skinIndex as THREE.BufferAttribute, sw = g.attributes.skinWeight as THREE.BufferAttribute
    const pos = g.attributes.position as THREE.BufferAttribute
    const zone = new Uint8Array(pos.count)
    const names = body.skeleton.bones.map((b) => b.name)
    for (let i = 0; i < pos.count; i++) {
      let best = 0, bw = -1
      for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = sk.getComponent(i, k) } }
      zone[i] = ZONES.indexOf(zoneOf(names[best], pos.getY(i)))
    }
    const parent = body.parent!
    const add = (m: THREE.SkinnedMesh, part?: Part) => { parent.add(m); if (part) this.parts.push({ m, part }); return m }
    // les articulations (un second maillage, même squelette) : habillées comme le reste, elles bouchent la taille,
    // les coudes et les genoux
    const joints = skinned.find((m) => (m.material as THREE.Material).name === 'M_Joints')
    if (joints) {
      const jg = joints.geometry, jk = jg.attributes.skinIndex as THREE.BufferAttribute, jw = jg.attributes.skinWeight as THREE.BufferAttribute, jp = jg.attributes.position as THREE.BufferAttribute
      const jz = new Uint8Array(jp.count), jn = joints.skeleton.bones.map((b) => b.name)
      for (let i = 0; i < jp.count; i++) {
        let best = 0, bw = -1
        for (let k = 0; k < 4; k++) { const w = jw.getComponent(i, k); if (w > bw) { bw = w; best = jk.getComponent(i, k) } }
        jz[i] = ZONES.indexOf(zoneOf(jn[best], jp.getY(i)))
      }
      add(shell(joints, jz, ['tete', 'mains'], 0.002, 'visage', { grain: 0.15 }), 'peau')
      add(shell(joints, jz, ['tunique'], 0.014, 'laine', { grain: 0.55, grainScale: 18 }), 'haut')
      add(shell(joints, jz, ['jambes', 'pieds'], 0.016, 'chausses', { grain: 0.5, grainScale: 16 }), 'bas')
    }
    // chaque zone a sa matière, donc son motif de glyphes : peau lisse, laine tramée, chausses en plis, cuir piqué
    add(shell(body, zone, ['tete'], 0, 'visage', { grain: 0.15 }), 'peau')
    add(shell(body, zone, ['mains'], 0.002, 'visage', { grain: 0.2 }), 'peau')
    add(shell(body, zone, ['tunique'], 0.012, 'laine', { grain: 0.55, grainScale: 18 }, 3, 0.28), 'haut')
    add(shell(body, zone, ['jambes'], 0.018, 'chausses', { grain: 0.5, grainScale: 16 }, 4), 'bas')
    const feet = add(shell(body, zone, ['pieds'], 0.006, 'chausses'))
    const boots = add(shell(body, zone, ['pieds'], 0.024, 'sellier', { grain: 0.4, grainScale: 20 }), 'pieds')
    boots.userData.hideWhenOn = feet
    this.pieces.bottes = [boots]

    // ceinture de cuir à boucle dorée, bourse à la hanche, baudrier en travers du buste (il porte la lame)
    {
      const hips = this.bones['hips'], hp = hips.getWorldPosition(V())
      const belt = mesh(new THREE.TorusGeometry(1, 0.13, 8, 40), 'sellier', { grain: 0.4, grainScale: 20 })
      belt.scale.set(BELT.rx, BELT.rx, BELT.rz); belt.rotation.x = Math.PI / 2
      belt.position.set(hp.x, hp.y + BELT.y, hp.z + BELT.z)
      const buckle = mesh(new THREE.BoxGeometry(0.055, 0.045, 0.02), 'liseré', { emitBoost: 1.4 })
      buckle.position.set(hp.x, hp.y + BELT.y, hp.z + BELT.z + BELT.rz * 1.15)
      const pouch = mesh(new THREE.BoxGeometry(0.08, 0.1, 0.05), 'sellier')
      pouch.position.set(hp.x - 0.15, hp.y + 0.0, hp.z + 0.07); pouch.rotation.y = -0.6
      for (const o of [belt, buckle, pouch]) { scene.add(o); hips.attach(o) }
      const sp = this.bones['spine003'], s3 = sp.getWorldPosition(V())
      const strap = new THREE.CatmullRomCurve3([
        V(s3.x + 0.14, s3.y + 0.1, s3.z + 0.13), V(s3.x - 0.02, s3.y - 0.1, s3.z + 0.17), V(hp.x - 0.15, hp.y + 0.12, hp.z + 0.12),
        V(hp.x - 0.17, hp.y + 0.12, hp.z - 0.1), V(s3.x - 0.02, s3.y - 0.05, s3.z - 0.19), V(s3.x + 0.14, s3.y + 0.12, s3.z - 0.1),
      ], true)
      const st = mesh(new THREE.TubeGeometry(strap, 60, 0.02, 6, true), 'sellier', { grain: 0.4, grainScale: 20 })
      scene.add(st); sp.attach(st)
      this.strap = st
    }

    // capuche sur la tête
    const head = this.bones['head']
    // le regard : deux yeux sous les sourcils, le nez, un trait de bouche. À cette échelle, quelques taches bien placées
    // font un visage ; sans elles, on ne lit qu'une peau lisse.
    {
      body.skeleton.update()
      const box = new THREE.Box3()
      const bp = body.geometry.attributes.position as THREE.BufferAttribute, v = V()
      for (let i = 0; i < bp.count; i++) if (zone[i] === 0) box.expandByPoint(body.localToWorld(body.getVertexPosition(i, v)))
      const cx = (box.min.x + box.max.x) / 2, top = box.max.y, hgt = top - head.getWorldPosition(V()).y
      // la peau n'est pas plate : chaque trait se pose sur le point le plus en avant du visage à cet endroit
      const front = (x: number, y: number) => {
        let z = -9
        for (let i = 0; i < bp.count; i++) if (zone[i] === 0) { body.localToWorld(body.getVertexPosition(i, v)); if (Math.abs(v.x - x) < 0.03 && Math.abs(v.y - y) < 0.034) z = Math.max(z, v.z) }
        return z
      }
      const at = (g: THREE.BufferGeometry, mat: string, x: number, y: number, out: number, sx: number, sy: number, sz: number) => {
        const m = mesh(g, mat, { grain: 0.1 }), Y = top - hgt * y
        m.position.set(cx + x, Y, front(cx + x, Y) + out); m.scale.set(sx, sy, sz); scene.add(m); head.attach(m); this.face.push(m)
      }
      const ball = new THREE.SphereGeometry(1, 12, 10)
      for (const s of [-1, 1]) {
        at(ball, 'œil', s * 0.032, 0.55, -0.006, 0.0175, 0.0065, 0.014)
        at(ball, 'barbe', s * 0.033, 0.45, -0.004, 0.025, 0.0055, 0.015) // les sourcils
      }
      at(ball, 'visage', 0, 0.62, 0.004, 0.0115, 0.028, 0.014)
      at(ball, 'barbe', 0, 0.84, -0.007, 0.026, 0.0042, 0.012) // la bouche, un trait
    }
    const hg = hoodGeo()
    const hood = mesh(hg.geo, 'capuche', { side: THREE.DoubleSide, grain: 0.6, grainScale: 22 })
    // le liseré clair qui borde l'ouverture : le visage se lit dans son arc, même à 25 cases de haut
    const trim = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hg.edge), 48, 0.006, 5, false), 'liseré', { emitBoost: 0.12 })
    hood.add(trim)
    // l'intérieur de la capuche, dans l'ombre : sans lui, on voyait l'herbe à travers, de chaque côté du visage
    const inner = mesh(new THREE.SphereGeometry(0.146, 24, 18), 'œil', { side: THREE.BackSide }); inner.position.y = -0.012; hood.add(inner)
    hood.position.copy(head.getWorldPosition(V())).add(V(0, 0.105, -0.012)) // elle couvre tout le crâne et le front ; le visage est en retrait, dans son ombre
    scene.add(hood)
    head.attach(hood)
    this.hood = hood
    // le camail : la capuche descend en pèlerine sur les épaules (un tissu, pas un rembourrage), bordée d'un liseré
    // qui plonge en pointe sur la poitrine. Il donne au voyageur ses épaules et sa silhouette de pèlerin.
    {
      const sp = this.bones['spine003'], np = this.bones['neck'].getWorldPosition(V())
      const sw = this.bones['upper_armL'].getWorldPosition(V()).distanceTo(this.bones['upper_armR'].getWorldPosition(V())) / 2
      const prof = [[0.44, 0.04], [0.6, 0.012], [0.92, -0.03], [1.12, -0.07], [1.19, -0.11], [1.18, -0.13]]
      const SEG = 36
      const cg = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * sw, y)), SEG)
      const cp = cg.attributes.position as THREE.BufferAttribute
      const dip = (x: number, z: number) => 0.055 * Math.max(0, z / Math.hypot(x, z)) ** 3 // la pointe sur la poitrine
      for (let i = 0; i < cp.count; i++) {
        const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i)
        const low = THREE.MathUtils.smoothstep(-y, 0.0, 0.15)
        cp.setXYZ(i, x, y - dip(x, z) * low, z * 0.78)
      }
      cg.computeVertexNormals()
      const cowl = mesh(cg, 'capuche', { side: THREE.DoubleSide, grain: 0.6, grainScale: 22 })
      const hem: THREE.Vector3[] = []
      const [rb, yb] = prof[prof.length - 1]
      // le liseré ne borde que le devant, d'une épaule à l'autre (de dos, deux points brillants feraient des yeux)
      for (let i = 0; i <= SEG; i++) {
        const a = (i / SEG - 0.5) * Math.PI * 1.1, x = Math.sin(a) * rb * sw * 1.02, z = Math.cos(a) * rb * sw * 1.02
        hem.push(V(x, yb - dip(x, z) - 0.002, z * 0.78))
      }
      const hemTrim = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hem), 48, 0.008, 5, false), 'liseré', { emitBoost: 0.12 })
      cowl.add(hemTrim)
      cowl.position.set(np.x, np.y, np.z + 0.005)
      scene.add(cowl)
      sp.attach(cowl)
      this.cowl = cowl
    }

    // lanterne dans la main gauche, lame dans le dos
    // la lanterne pend sous la main par son anneau, toujours d'aplomb (repositionnée à chaque image, voir update)
    const lan = lantern()
    scene.add(lan)
    this.pieces.lanterne = [lan]
    const bl = blade()
    const spine = this.bones['spine003']
    bl.position.copy(spine.getWorldPosition(V())).add(V(0.02, 0.0, -0.27))
    bl.rotation.set(0, 0, Math.PI + 0.55)
    scene.add(bl)
    spine.attach(bl)
    this.pieces.lame = this.strap ? [bl, this.strap] : [bl] // le baudrier vient avec la lame

    // cape et emblème
    this.emblem = mesh(new THREE.CircleGeometry(0.1, 28), 'or', { side: THREE.DoubleSide })
    this.emblem.frustumCulled = false
    this.pieces.cape = [this.cloth.mesh]
    this.cloth.mesh.add(this.emblem)

    // serpent enroulé sur le bras droit
    const snake = snakeCoil()
    const ua = this.bones['upper_armR']
    snake.position.copy(ua.getWorldPosition(V())).add(V(-0.02, -0.06, 0))
    scene.add(snake)
    ua.attach(snake)
    snake.userData.base = 1.55 // assez grand pour se lire sur l'épaule
    this.pieces.serpent = [snake]

    // animations : la base (repos / marche) sans le bras gauche, et le bras gauche à part (il tient la lanterne)
    this.mixer = new THREE.AnimationMixer(scene)
    // three retire les points des noms d'os (DEF-hand.L devient DEF-handL)
    const ARM = /DEF-(shoulder|upper_arm|forearm|hand|thumb\d+|f_[a-z]+\d+)L\./
    const by = (n: string) => clips.find((c) => c.name === n)!
    const split = (c: THREE.AnimationClip, arm: boolean, name: string) =>
      new THREE.AnimationClip(name, c.duration, c.tracks.filter((t) => ARM.test(t.name) === arm))
    const mk = (c: THREE.AnimationClip) => { const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); return a }
    this.actions.idle = mk(split(by('Idle_Loop'), false, 'idle'))
    this.actions.walk = mk(split(by('Walk_Loop'), false, 'walk'))
    this.actions.armIdle = mk(split(by('Idle_Loop'), true, 'armIdle'))
    this.actions.armWalk = mk(split(by('Walk_Loop'), true, 'armWalk'))
    this.actions.armTorch = mk(split(by('Idle_Torch_Loop'), true, 'armTorch'))
    for (const n of ['PickUp_Table', 'Interact', 'Sword_Idle', 'Spell_Simple_Idle_Loop']) {
      const c = by(n)
      if (c) { const a = this.mixer.clipAction(c); a.setEffectiveWeight(0); this.actions[n] = a }
    }
    for (const p of PIECES) this.equip(p, 0)
    // la hauteur du bassin assis : celle qui pose ses pieds au sol
    this.actions.idle.setEffectiveWeight(1); this.actions.armIdle.setEffectiveWeight(1)
    this.mixer.update(0); this.sit = 1; this.pose()
    this.drop = 0.075 - this.bones['footL'].getWorldPosition(V()).y
    this.sit = 0; this.mixer.update(0.001)
    this.rimify(this.root)
    this.rimify(this.cloth.mesh)
  }

  /** Une silhouette figée dans une pose, habillée selon `k` : trois ou quatre maillages, origine aux pieds, face à +z.
   *  Rend aussi le point de sa lanterne, dans son repère. */
  person(k: Look) {
    const keep = Object.values(this.bones).map((b) => ({ b, p: b.position.clone(), q: b.quaternion.clone(), s: b.scale.clone() }))
    const mx = new THREE.AnimationMixer(this.model), clip = (n: string) => this.clips.find((c) => c.name === n)!
    const ARM = /DEF-(shoulder|upper_arm|forearm|hand|thumb\d+|f_[a-z]+\d+)L\./
    const play = (n: string, arm: boolean) => { const c = clip(n); mx.clipAction(new THREE.AnimationClip(n + arm, c.duration, c.tracks.filter((t) => ARM.test(t.name) === arm))).play() }
    play('Idle_Loop', false); play(k.lamp ? 'Idle_Torch_Loop' : 'Idle_Loop', true)
    mx.setTime(k.t)
    const was = { sit: this.sit, armed: this.armed, breath: this.breath }
    if (k.sit) { this.sit = 1; this.armed = false; this.breath = k.t * 3; this.root.updateMatrixWorld(true); this.pose() }
    if (k.bow) this.bones['head'].rotateX(k.bow)
    this.root.updateMatrixWorld(true)
    const inv = this.root.matrixWorld.clone().invert(), v = V(), C = new THREE.Color()
    const cloth: THREE.BufferGeometry[] = [], skin: THREE.BufferGeometry[] = [], dark: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = []
    /** range une géométrie, dans le repère de la personne, avec sa couleur */
    const put = (to: THREE.BufferGeometry[], g0: THREE.BufferGeometry, m: THREE.Matrix4 | null, col?: string) => {
      let g = g0.index ? g0.clone() : g0.clone()
      for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a)
      if (m) g.applyMatrix4(m)
      if (!g.index) g = mergeVertices(g)
      const n = g.attributes.position.count, c = new Float32Array(n * 3); C.set(col ?? '#ffffff')
      for (let i = 0; i < n; i++) c.set([C.r, C.g, C.b], i * 3)
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); to.push(g)
    }
    for (const { m, part } of this.parts) {
      const ix = m.geometry.index!, map = new Map<number, number>(), pos: number[] = [], idx: number[] = [], M = inv.clone().multiply(m.matrixWorld)
      m.skeleton.update()
      for (let i = 0; i < ix.count; i++) {
        const a = ix.getX(i); let b = map.get(a)
        if (b === undefined) { b = map.size; map.set(a, b); m.getVertexPosition(a, v).applyMatrix4(M); pos.push(v.x, v.y, v.z) }
        idx.push(b)
      }
      let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
      g = mergeVertices(g, 1e-4); g.computeVertexNormals()
      put(part === 'peau' ? skin : cloth, g, null, part === 'haut' ? k.coat : part === 'bas' ? k.legs : part === 'pieds' ? '#4a3226' : undefined)
    }
    const at = (n: string) => this.bones[n].getWorldPosition(V()).applyMatrix4(inv), T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z)
    const hips = at('hips'), neck = at('neck'), head = at('head'), chest = at('spine003')
    // le pan du manteau : des hanches aux mollets, des plis qui se creusent vers le bas, fendu devant
    if (k.robe) {
      const S = 44, R = 10, y0 = hips.y + 0.1, y1 = y0 - k.robe * (y0 - 0.1), pos: number[] = [], idx: number[] = []
      for (let r = 0; r <= R; r++) for (let i = 0; i <= S; i++) {
        const u = r / R, a = (i / S) * Math.PI * 2, fold = 1 + (0.05 + 0.1 * u) * u * Math.sin(a * 9 + Math.sin(a * 2 + k.t * 5) * 1.6)
        const w = 0.185 + 0.13 * u ** 0.8, slit = 1 - 0.16 * u * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.22) ** 2))
        pos.push(hips.x + Math.sin(a) * w * fold * slit, y0 + (y1 - y0) * u + 0.025 * u * Math.sin(a * 3 + k.t), hips.z + 0.01 + Math.cos(a) * w * 0.86 * fold * slit)
        if (r < R && i < S) { const p = r * (S + 1) + i; idx.push(p, p + S + 1, p + 1, p + 1, p + S + 1, p + S + 2) }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
      put(cloth, g, null, k.coat)
    }
    // assis, un poncho : du cou aux coudes, il couvre les épaules et tombe en plis (sans lui, un corps de mannequin)
    if (k.sit) {
      const S = 40, R = 9, pos: number[] = [], idx: number[] = [], sh = at('spine003')
      for (let r = 0; r <= R; r++) for (let i = 0; i <= S; i++) {
        const u = r / R, a = (i / S) * Math.PI * 2, c = Math.cos(a), w = 0.085 + 0.27 * Math.sin(Math.min(1, u * 1.25) * 1.45), fold = 1 + 0.09 * u * u * Math.sin(a * 8 + Math.sin(a * 3 + k.t * 4) * 1.4)
        // devant, il se pose sur les cuisses ; derrière, il descend plus bas
        const y = neck.y + 0.045 - 0.05 * u - (0.4 - 0.07 * c) * u * u - 0.015 * u * Math.sin(a * 5 + k.t)
        const z0 = neck.z + (sh.z - 0.03 - neck.z) * Math.min(1, u * 1.6)
        pos.push(neck.x + Math.sin(a) * w * 1.08 * fold, y, z0 + c * w * (c > 0 ? 1.02 : 0.8) * fold)
        if (r < R && i < S) { const p = r * (S + 1) + i; idx.push(p, p + S + 1, p + 1, p + 1, p + S + 1, p + S + 2) }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
      put(cloth, g, null, k.coat)
    }
    const belt = new THREE.TorusGeometry(1, 0.11, 6, 30); put(cloth, belt, T(hips.x, hips.y + 0.1, hips.z + 0.012).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).scale(V(0.178, 0.16, 0.2)), '#5b3a26')
    if (k.scarf) for (const [y, w] of [[0.02, 0.092], [0.055, 0.082]]) put(cloth, new THREE.TorusGeometry(w, 0.036, 8, 22), T(neck.x, neck.y + y, neck.z + 0.012).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 + 0.18)), k.scarf)
    if (k.pack) {
      put(cloth, new THREE.CapsuleGeometry(0.13, 0.2, 5, 14), T(chest.x, chest.y - 0.06, chest.z - 0.23).scale(V(1.12, 1, 0.72)), k.pack)
      put(cloth, new THREE.CapsuleGeometry(0.052, 0.27, 4, 10), T(chest.x, chest.y + 0.16, chest.z - 0.22).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)), '#c9b28c')
    }
    for (const f of this.face) put((f.material as THREE.ShaderMaterial).userData.matId === (this.face[4].material as THREE.ShaderMaterial).userData.matId ? skin : dark, f.geometry, inv.clone().multiply(f.matrixWorld), '#2a1a14')
    const sk = head.clone().add(V(0, 0.105, -0.012)), hair = k.hair ?? '#3a2318'
    if (k.head === 'capuche') { put(cloth, this.hood.geometry, inv.clone().multiply(this.hood.matrixWorld), k.coat); put(cloth, this.cowl.geometry, inv.clone().multiply(this.cowl.matrixWorld), k.coat) }
    else {
      // les cheveux : une calotte posée sur le crâne, plus basse derrière que devant
      const cap = new THREE.SphereGeometry(0.128, 26, 18), p = cap.attributes.position as THREE.BufferAttribute, wool = k.head === 'bonnet'
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i), y = p.getY(i), low = z > 0.02 ? (wool ? 0.03 : 0.052) : z > -0.03 ? -0.03 : -0.085
        if (y < low) { p.setY(i, low); const s = 0.86; p.setX(i, p.getX(i) * s); p.setZ(i, z * s) }
      }
      cap.computeVertexNormals()
      put(cloth, cap, T(sk.x, sk.y + 0.012, sk.z).scale(V(0.86, wool ? 1.12 : 1, 1.02)), wool ? k.scarf ?? k.coat : hair)
      if (wool) put(cloth, new THREE.TorusGeometry(0.113, 0.02, 8, 26), T(sk.x, sk.y + 0.045, sk.z).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 + 0.12)).scale(V(0.9, 1.04, 1)), '#d9c3a0')
      if (k.head === 'chignon') put(cloth, new THREE.SphereGeometry(0.058, 14, 10), T(sk.x, sk.y + 0.1, sk.z - 0.1), hair)
      if (k.head === 'long') put(cloth, new THREE.CapsuleGeometry(0.082, 0.2, 5, 14), T(sk.x, sk.y - 0.12, sk.z - 0.075).scale(V(1.15, 1, 0.6)), hair)
    }
    const hand = at('handL'), lamp = V(hand.x, hand.y - 0.25, hand.z)
    if (k.lamp) {
      const l = lantern(); l.position.copy(lamp); l.scale.setScalar(1.15); l.updateMatrixWorld(true)
      l.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) put(o === l.userData.glow ? glow : cloth, m.geometry, o === l.userData.glow ? m.matrixWorld.clone().scale(V(1.35, 1.5, 1.35)) : m.matrixWorld, '#6b5138') })
    }
    const g = new THREE.Group(), mats: THREE.ShaderMaterial[] = []
    const mk = (l: THREE.BufferGeometry[], mat: string, o: Parameters<typeof lit>[1]) => { if (!l.length) return; const m = lit(mat, o); mats.push(m); g.add(new THREE.Mesh(mergeGeometries(l)!, m)) }
    mk(cloth, 'étoffe', { vertexColors: true, tone: 0.55, side: THREE.DoubleSide, grain: 0.5, grainScale: 16 })
    mk(skin, 'visage', { grain: 0.15 }); mk(dark, 'barbe', { grain: 0.1 }); mk(glow, 'lampe', { emitBoost: 1.5, grain: 0.05 })
    Object.assign(this, was)
    mx.stopAllAction(); mx.uncacheRoot(this.model)
    for (const { b, p, q, s } of keep) { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(s) }
    this.root.updateMatrixWorld(true)
    return { g, lamp, show: (x: number) => { for (const m of mats) m.uniforms.uShow.value = x } }
  }

  private q1 = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private q3 = new THREE.Quaternion()
  private v1 = V(); private v2 = V(); private rest = new Map<string, THREE.Quaternion>()
  /** tourne un os pour que son axe (vers l'os enfant) pointe dans une direction, dans le repère du voyageur */
  private aim(name: string, x: number, y: number, z: number) {
    const b = this.bones[name]
    if (!b) return
    let k = this.rest.get(name)
    if (!k) this.rest.set(name, (k = new THREE.Quaternion()))
    k.copy(b.quaternion)
    b.getWorldQuaternion(this.q1)
    this.v1.set(0, 1, 0).applyQuaternion(this.q1)
    this.v2.set(x, y, z).normalize().applyQuaternion(this.root.quaternion)
    this.q2.setFromUnitVectors(this.v1, this.v2).multiply(this.q1)
    b.parent!.getWorldQuaternion(this.q3)
    b.quaternion.copy(this.q3.invert().multiply(this.q2))
    b.updateMatrixWorld(true)
  }
  /** La pose assise, mêlée à la pose debout selon `sit`. Chaque membre se détache du corps : on la lit en glyphes. */
  pose() {
    if (this.sit <= 0.001) return
    this.root.updateMatrixWorld(true)
    const b = Math.sin(this.breath), up = Math.sin(this.sit * Math.PI) // pour se lever, il bascule d'abord vers l'avant
    const lean = 0.26 + b * 0.025 + up * 0.55
    this.aim('hips', 0, 1, -0.1 + up * 0.25)
    this.aim('spine001', 0, 1, lean * 0.4); this.aim('spine002', 0, 1, lean * 0.8); this.aim('spine003', 0, 1, lean * 0.95 - b * 0.02)
    this.aim('neck', 0, 1, 0.32); this.aim('head', -0.05, 1, 0.42 + b * 0.02) // il regarde le feu
    this.aim('thighL', 0.38, 0.12, 1); this.aim('shinL', 0.06, -1, 0.08); this.aim('footL', 0.12, -0.45, 1)
    this.aim('thighR', -0.2, 0.06, 1); this.aim('shinR', -0.08, -1, 0.3); this.aim('footR', -0.08, -0.45, 1)
    // l'avant-bras gauche sur la cuisse, la main pend au-delà du genou ; le droit pareil, ou sur le pommeau de la lame
    this.aim('upper_armL', 0.32, -0.8, 0.5 + b * 0.02); this.aim('forearmL', 0.08, -0.32, 1); this.aim('handL', 0.02, -0.9, 0.45)
    if (this.armed) { this.aim('upper_armR', -0.3, -0.72, 0.62); this.aim('forearmR', -0.05, -0.15, 1); this.aim('handR', 0, -0.45, 1) }
    else { this.aim('upper_armR', -0.26, -0.8, 0.52 + b * 0.02); this.aim('forearmR', 0.3, -0.34, 1); this.aim('handR', 0.2, -0.85, 0.5) }
    if (this.sit < 0.999) for (const [n, k] of this.rest) { const q = this.bones[n].quaternion; q.slerpQuaternions(k, this.q1.copy(q), this.sit) }
    this.root.updateMatrixWorld(true)
  }

  /** Donne le contre-jour du voyageur à tous les matériaux sous `o` (à appeler avant la première image). */
  rimify(o: THREE.Object3D) {
    o.traverse((c) => { const m = (c as THREE.Mesh).material; if (m) for (const x of Array.isArray(m) ? m : [m]) rimify(x, this.rim) })
  }

  /** Règle une pièce : k = 0 absente, k = 1 portée. */
  equip(p: Piece, k: number) {
    this.level[p] = k
    const vis = k > 0.01
    for (const o of this.pieces[p] ?? []) {
      o.visible = vis
      if (o.userData.hideWhenOn) (o.userData.hideWhenOn as THREE.Object3D).visible = !vis
      if ((p === 'lanterne' || p === 'lame' || p === 'serpent') && o !== this.strap) o.scale.setScalar((0.3 + 0.7 * k) * (o.userData.base ?? 1))
    }
    if (p === 'cape') {
      // le manteau est là depuis le départ : la pièce lui donne sa couleur et l'emblème
      const on = k > 0.5
      this.cloth.mesh.visible = this.cloth.fringe.visible = true
      ;(this.cloth.mesh.material as THREE.ShaderMaterial).uniforms.uMatId.value = on ? MAT_CAPE : MAT_MANTEAU
      ;(this.cloth.fringe.material as THREE.LineBasicMaterial).color.set(on ? '#b0258f' : '#8d6552')
      this.emblem.visible = vis
      this.emblem.scale.setScalar(Math.max(0.01, k))
    }
  }

  /** Joue un geste une fois (ramasser, interagir), puis revient à la marche ou au repos. */
  gesture(name: string, fade = 0.3) {
    const a = this.actions[name]
    if (!a) return
    a.reset().setLoop(THREE.LoopOnce, 1)
    a.setEffectiveWeight(1).fadeIn(fade).play()
    const d = a.getClip().duration
    setTimeout(() => a.fadeOut(fade), Math.max(0, d - fade) * 1000)
  }

  update(dt: number, wind = V(0.12, 0.05, -0.5)) {
    this.t += dt
    const w = this.walk, lan = this.level.lanterne > 0.5 ? 1 : 0
    // un geste en cours (ramasser une pièce) prend le pas sur la base, sans s'y mélanger à moitié
    let gw = 0
    for (const n of ['PickUp_Table', 'Interact']) { const a = this.actions[n]; if (a?.isRunning()) gw = Math.max(gw, a.getEffectiveWeight()) }
    const base = 1 - Math.min(1, gw)
    this.actions.idle.setEffectiveWeight((1 - w) * base)
    this.actions.walk.setEffectiveWeight(w * base)
    this.actions.armIdle.setEffectiveWeight((1 - lan) * (1 - w) * base)
    this.actions.armWalk.setEffectiveWeight((1 - lan) * w * base)
    this.actions.armTorch.setEffectiveWeight(lan * base)
    this.mixer.update(dt)
    this.root.updateMatrixWorld(true)
    this.pose()

    // ombre au sol sous le voyageur
    const hp = this.bones['hips'].getWorldPosition(V())
    LIGHTS.uBlob.value[0].set(hp.x, hp.z, 0.75, 0.75)
    // lumière de la lanterne (Data) : elle suit la flamme
    const L = this.pieces.lanterne[0]
    {
      // l'anneau sous la paume : on place la lanterne dans le repère de son parent, puis on annule sa rotation
      // pour qu'elle pende droite, avec un léger balancement qui suit la marche
      const hand = this.bones['handL'], par = L.parent!
      const hw = hand.getWorldPosition(V())
      const s = L.scale.y
      const target = hw.clone().add(V(0, -(0.19 + 0.06) * s, 0))
      L.position.copy(par.worldToLocal(target))
      const pq = par.getWorldQuaternion(new THREE.Quaternion()).invert()
      const sw = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(this.t * 2.3) * 0.08 * (0.3 + this.walk), 0, Math.sin(this.t * 1.7) * 0.06))
      L.quaternion.copy(pq.multiply(sw))
    }
    ;(L.userData.glow as THREE.Object3D).getWorldPosition(this.lanternLight)
    const flick = 0.9 + Math.sin(this.t * 13) * 0.05 + Math.sin(this.t * 7.3) * 0.05
    setPoint(this.lightIndex, this.lanternLight, 5, '#ffb35c', 1.8 * this.level.lanterne * flick)

    // manteau : épinglé d'une épaule à l'autre, par-dessus la nuque
    {
      // les os « shoulder » sont les clavicules, presque au centre : on épingle sur le haut des bras
      const sL = this.bones['upper_armL'].getWorldPosition(V()), sR = this.bones['upper_armR'].getWorldPosition(V())
      const neck = this.bones['neck'].getWorldPosition(V())
      const back = this.root.getWorldDirection(V()).multiplyScalar(-1)
      const pin = (i: number) => {
        const u = i / (this.cloth.W - 1)
        const p = sR.clone().lerp(sL, -0.14 + u * 1.28) // d'un bord d'épaule à l'autre : les bras passent sous le tissu
        const arch = Math.sin(u * Math.PI)
        p.y = THREE.MathUtils.lerp(p.y - 0.035, neck.y - 0.02, arch * 0.55) + 0.04
        p.addScaledVector(back, 0.03 + arch * 0.075) // juste au-dessus de la tunique, posée sur les épaules
        return p
      }
      const sp = this.bones['spine002'].getWorldPosition(V()), hips = this.bones['hips'].getWorldPosition(V())
      const body = [
        { c: sp.clone().addScaledVector(back, 0.02), r: 0.2 },
        { c: hips.clone(), r: 0.21 },
        // (assis, ses jambes ne sont plus sous lui)
        ...(this.sit < 0.5 ? [{ c: hips.clone().add(V(0, -0.35, 0)), r: 0.27 }, { c: hips.clone().add(V(0, -0.7, 0)), r: 0.22 }] : []),
        ...(['forearmL', 'forearmR', 'handL', 'handR'] as const).map((n, i) => ({ c: this.bones[n].getWorldPosition(V()).addScaledVector(back, 0.03), r: i < 2 ? 0.1 : 0.085 })),
      ]
      const wd = wind.clone().addScaledVector(back, this.speed * w * 2.2)
      const rp = this.root.getWorldPosition(this.now), ry = this.root.rotation.y
      if (this.hasLast) this.cloth.carry(this.last, rp, Math.atan2(Math.sin(ry - this.lastYaw), Math.cos(ry - this.lastYaw)))
      this.last.copy(rp); this.lastYaw = ry; this.hasLast = true
      // pas fixes de 1/60 s (trois au plus) : le tissu tombe pareil à 30 et à 120 images par seconde
      const sub = Math.max(1, Math.min(3, Math.round(dt * 60)))
      for (let i = 0; i < sub; i++) this.cloth.step(1 / 60, pin, wd, body, this.t)
      // l'emblème est cousu au milieu du dos
      const W = this.cloth.W, k = 4 * W + (W >> 1)
      const n = V().fromBufferAttribute(this.cloth.geo.attributes.normal as THREE.BufferAttribute, k)
      if (n.dot(back) < 0) n.negate()
      this.emblem.position.copy(this.cloth.pos[k]).addScaledVector(n, 0.012)
      this.emblem.lookAt(this.emblem.position.clone().add(n))
    }
    const sh = this.pieces.serpent[0]?.userData.head as THREE.Object3D | undefined
    if (sh) sh.rotation.z = Math.sin(this.t * 1.7) * 0.25
  }
}
