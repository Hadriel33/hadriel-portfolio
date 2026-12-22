// La chaussée du voyage : une route de dalles posée sur l'eau, qui file du feu de camp à la porte HD.
// C'est elle qui donne la profondeur : les joints en travers se resserrent au loin, les deux bordures et leurs petites
// lumières convergent vers la porte. À chaque stèle, elle s'élargit en une place ronde. Autour, presque rien : l'eau,
// quelques nénuphars à plat (des ellipses qui s'écrasent avec la distance), des touffes de joncs, des piles en ruine.
import * as THREE from 'three'
import { lit } from './engine/lit'
import { rng, fbm } from './engine/props'

export const DECK = 0.03 // le dessus des dalles
export const WATER = -0.32
const HALF = 1.38 // demi-largeur de la route

export type Plaza = { x: number; z: number; r: number }

/** Des prismes à quatre côtés (dalles, bordures) réunis dans une seule géométrie, chacun avec son ton. */
class Prisms {
  pos: number[] = []; nor: number[] = []; col: number[] = []; idx: number[] = []
  /** c : quatre coins (x, z) dans le sens qui tourne ; du bas `y0` au dessus `y1` ; `k` : le ton de la pierre */
  add(c: [number, number][], y0: number, y1: number, k: number, tilt = 0) {
    const top = c.map(([x, z], i) => [x, y1 + (i < 2 ? tilt : -tilt), z])
    const face = (v: number[][], n: number[]) => {
      const o = this.pos.length / 3
      for (const p of v) { this.pos.push(...p); this.nor.push(...n); this.col.push(k, k, k) }
      this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3)
    }
    face(top, [0, 1, 0])
    for (let i = 0; i < 4; i++) {
      const a = c[i], b = c[(i + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1
      face([[a[0], y0, a[1]], [b[0], y0, b[1]], top[(i + 1) % 4], top[i]], [-dz / l, 0, dx / l])
    }
  }
  mesh(mat: string, o: Parameters<typeof lit>[1] = {}) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    g.setIndex(this.idx)
    return new THREE.Mesh(g, lit(mat, { vertexColors: true, side: THREE.DoubleSide, tone: 1, ...o }))
  }
}

/** La route, ses bordures, ses places rondes et ses bornes. `lamps` : où brillent les petites lumières. */
export function buildCauseway(pathX: (z: number) => number, z0: number, z1: number, plazas: Plaza[], gap: readonly [number, number]) {
  const R = rng(77), P = new Prisms(), group = new THREE.Group()
  const at = (s: number, z: number): [number, number] => {
    // un point de la route : `s` mètres à droite de l'axe, perpendiculairement à la courbe
    const d = (pathX(z + 0.05) - pathX(z - 0.05)) / 0.1, l = Math.hypot(1, d)
    return [pathX(z) + s / l, z - (s * d) / l]
  }
  const inPlaza = (x: number, z: number, m = 0) => plazas.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + m)
  const quad = (s0: number, s1: number, za: number, zb: number, y0: number, y1: number, k: number, tilt = 0) => P.add([at(s0, za), at(s1, za), at(s1, zb), at(s0, zb)], y0, y1, k, tilt)
  // les dalles : des rangées de deux ou trois, décalées d'une rangée à l'autre
  // `gap` : là, la route manque (le gué, voir histoire.ts)
  const hole = (a: number, b: number) => b < gap[0] && a > gap[1]
  let z = z0
  for (let row = 0; z > z1; row++) {
    const d = 0.78 + R() * 0.3, g = 0.032
    const cuts = row % 2 ? [-HALF, -HALF + 0.78 + R() * 0.3, HALF - 0.7 - R() * 0.3, HALF] : [-HALF, -0.15 + R() * 0.5, HALF]
    if (!hole(z, z - d)) for (let i = 0; i < cuts.length - 1; i++) {
      quad(cuts[i] + g, cuts[i + 1] - g, z, z - d + g * 2, -0.7, DECK - R() * 0.01, 0.78 + R() * 0.34, (R() - 0.5) * 0.006)
    }
    z -= d
  }
  // le lit de la route, sombre, sous les joints
  for (z = z0; z > z1; z -= 1) if (!hole(z, z - 1)) quad(-HALF, HALF, z, z - 1, -0.9, DECK - 0.03, 0.62)
  // les bordures : deux rangs de pierres hautes, les lignes qui fuient
  for (const s of [-1, 1]) for (z = z0; z > z1;) {
    const d = 1.0 + R() * 0.25, m = at(s * (HALF + 0.12), z - d / 2)
    if (!inPlaza(m[0], m[1], 0.05) && !hole(z, z - d)) quad(s * HALF + (s < 0 ? -0.26 : 0.02), s * HALF + (s < 0 ? -0.02 : 0.26), z, z - d + 0.05, -0.9, DECK + 0.1 + R() * 0.025, 1.0 + R() * 0.25)
    z -= d
  }
  // les places rondes : un cœur, deux couronnes de dalles
  for (const p of plazas) {
    const ring = (r0: number, r1: number, n: number, y: number, off: number) => {
      for (let i = 0; i < n; i++) {
        const g = 0.05 / r1, a0 = ((i + off) / n) * Math.PI * 2 + g, a1 = ((i + 1 + off) / n) * Math.PI * 2 - g, k = 0.76 + R() * 0.34, y1 = y - R() * 0.015
        // trois petits pans par dalle : le bord reste rond
        for (let j = 0; j < 3; j++) {
          const b0 = a0 + ((a1 - a0) * j) / 3, b1 = a0 + ((a1 - a0) * (j + 1)) / 3, c = (r: number, a: number): [number, number] => [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r]
          P.add([c(r0, b0), c(r1, b0), c(r1, b1), c(r0, b1)], -0.8, y1, k)
        }
      }
    }
    const top = DECK + 0.008, w = p.r - 0.24
    ring(0.02, w * 0.36, 5, top, 0.1)
    ring(w * 0.36 + 0.05, w * 0.68, 9, top, 0.4)
    ring(w * 0.68 + 0.05, w, 13, top, 0)
    ring(w + 0.04, p.r, 22, top + 0.012, 0.5)
  }
  const road = P.mesh('pavé')
  road.frustumCulled = false
  group.add(road)

  // les bornes : des petits piliers bas, par paires, une braise au sommet ; vus d'enfilade, ils mènent l'œil à la porte
  const B = new Prisms(), lamps: THREE.Vector3[] = [], beads = new Prisms()
  for (z = z0 - 9.6; z > z1 + 3; z -= 4.25) for (const s of [-1, 1]) {
    const [x, zz] = at(s * (HALF + 0.14), z)
    if (inPlaza(x, zz, 0.35) || hole(zz + 0.4, zz - 0.4)) continue
    const box = (h: number, y0: number, y1: number, q: Prisms, k: number) => q.add([[x - h, zz + h], [x + h, zz + h], [x + h, zz - h], [x - h, zz - h]], y0, y1, k)
    box(0.115, -0.9, 0.5, B, 0.95); box(0.15, 0.5, 0.56, B, 1.15); box(0.15, 0.72, 0.77, B, 1.15); box(0.06, 0.56, 0.72, beads, 1)
    lamps.push(new THREE.Vector3(x, 0.64, zz))
  }
  const posts = B.mesh('pavé', { grainScale: 6 }), glow = beads.mesh('lampe', { emitBoost: 1.15, grain: 0.05, wave: true })
  posts.frustumCulled = glow.frustumCulled = false
  group.add(posts, glow)
  return { group, lamps, inPlaza }
}

/** Les nénuphars : des disques entaillés, à plat sur l'eau, par nappes ; quelques fleurs pâles. */
export function buildLilies(pathX: (z: number) => number, z0: number, z1: number, n: number, free: (x: number, z: number) => boolean) {
  const R = rng(31), group = new THREE.Group()
  const pos: number[] = [], col: number[] = [], fp: number[] = [], fc: number[] = []
  const cl: { x: number; z: number; r: number }[] = []
  for (let i = 0; i < 46; i++) { const z = z0 + (z1 - z0) * ((i + R()) / 46), s = R() < 0.5 ? -1 : 1; cl.push({ x: pathX(z) + s * (3.2 + R() * R() * 13), z, r: 0.8 + R() * 1.7 }) }
  for (let i = 0; i < n; i++) {
    const c = cl[Math.floor(R() * cl.length)], a = R() * 6.283, d = Math.sqrt(R()) * c.r, x = c.x + Math.cos(a) * d * 1.5, z = c.z + Math.sin(a) * d
    if (Math.abs(x - pathX(z)) < 2.1 || !free(x, z)) continue
    const r = 0.13 + R() * 0.2, a0 = R() * 6.283, k = 0.7 + R() * 0.6, y = WATER + 0.018 + R() * 0.012, S = 12
    for (let j = 0; j < S - 1; j++) {
      const u = a0 + (j / S) * 6.283, v = a0 + ((j + 1) / S) * 6.283
      pos.push(x, y, z, x + Math.cos(v) * r, y, z + Math.sin(v) * r, x + Math.cos(u) * r, y, z + Math.sin(u) * r)
      for (let q = 0; q < 3; q++) col.push(k, k * (0.9 + R() * 0.1), k * 0.95)
    }
    if (R() < 0.07) for (let j = 0; j < 6; j++) {
      const u = (j / 6) * 6.283, w = 0.09
      fp.push(x, y + 0.02, z, x + Math.cos(u + 0.5) * w, y + 0.09, z + Math.sin(u + 0.5) * w, x + Math.cos(u) * w, y + 0.09, z + Math.sin(u) * w)
      for (let q = 0; q < 3; q++) fc.push(1.0, 0.72, 0.74)
    }
  }
  const mk = (p: number[], c: number[], m: string, o = {}) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals()
    const me = new THREE.Mesh(g, lit(m, { vertexColors: true, side: THREE.DoubleSide, ...o })); me.frustumCulled = false
    return me
  }
  group.add(mk(pos, col, 'nénuphar'), mk(fp, fc, 'craie', { emitBoost: 1 }))
  return group
}

/** Les piles : deux rangées de piliers en ruine dans l'eau, de part et d'autre, comme les restes d'une grande allée.
 *  Même hauteur au départ, cassés chacun à sa façon : la série rapetisse vers la porte, et la porte paraît immense. */
export function pillar(seed: number, h: number) {
  const g = new THREE.BoxGeometry(0.95, h, 0.95, 5, Math.max(6, Math.round(h * 3)), 5)
  const p = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) + h / 2, z = p.getZ(i), t = y / h
    const drum = 1 - 0.07 * (Math.abs((y % 1.15) - 0.575) > 0.52 ? 1 : 0) // les tambours empilés
    const k = drum * (1 - t * 0.1) * (1 + fbm(x * 2 + seed * 3, y * 1.4, z * 2, 3) * 0.12) * (t < 0.06 ? 1.25 : 1)
    const brk = t > 0.8 ? (x * (seed % 2 ? 0.9 : -0.9) + fbm(x * 1.5 + seed * 7, 1, z * 1.5, 2) * 0.5) * (t - 0.8) * 5 : 0 // le haut est cassé en biais
    p.setXYZ(i, x * k, y + brk, z * k)
  }
  g.computeVertexNormals()
  return new THREE.Mesh(g, lit('roche', { grain: 0.8, grainScale: 3.6, patch: 0.4 }))
}
