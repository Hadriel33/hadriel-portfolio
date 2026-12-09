// Le décor du voyage : ce qu'on traverse en descendant la page, de l'accueil jusqu'à la salle des projets.
// Méthode du décor d'Ansenjeo : un paysage composé puis converti en caractères colorés. Rien n'est une image :
// chaque élément est une trame de glyphes posés en 3D, ombrés à la main (lune derrière, à droite ; torches chaudes).
//   - le ciel : un dégradé très sombre, la lune et son halo, des étoiles qui scintillent ;
//   - trois plans de lointain : montagnes, collines, ligne de forêt (la profondeur vient de leur parallaxe) ;
//   - le long du sentier : saules qui pleurent, pins, rochers, torches, brume qui dérive ;
//   - les ruines, puis la porte de pierre : on la franchit pour entrer dans la salle où les projets sont exposés.
// Le marais (roseaux, eau, lucioles) est dans world.ts : il reçoit la lumière des mêmes torches.
import * as THREE from 'three'
import { gi } from './glyphs'

// plan du voyage (unités du monde) ; la caméra va de z = 9 (accueil) à z = -106 (devant les cartes, posées à -120)
export const FLOOR = -3.0
export const GATE_Z = -92
export const LAKE = { x0: 6, x1: 24, z0: -70, z1: -38 }
export const MOON = new THREE.Vector3(70, 75, -330)

const T = { still: 0, leaf: 1, fire: 2, star: 3, mist: 4 } as const

export const DECOR_V = /* glsl */ `
attribute float aGlyph, aSize, aSeed, aType; attribute vec3 aCol;
uniform float uTime, uPx, uMotion, uAlpha, uFogNear, uFogFar;
uniform vec4 uL[8];
varying vec3 vCol; varying float vGlyph; varying float vSize;
float h(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
void main(){
  vec3 p = position;
  float t = uTime * uMotion;
  float g = aGlyph, k = 1.;
  if (aType > .5 && aType < 1.5) {
    // feuillage : le vent pousse les branches, plus fort sur les brins qui pendent (aSeed porte la souplesse)
    float soft = fract(aSeed);
    p.x += (sin(t * .9 + p.z * .3 + p.y * .4 + floor(aSeed) * .37) * .06 + sin(t * 2.3 + floor(aSeed)) * .015) * (1. + soft * 4.);
  } else if (aType < 2.5) {
    // feu : chaque glyphe de flamme change de forme une dizaine de fois par seconde et monte un peu
    float f = h(aSeed + floor(uTime * 11. + aSeed * 3.));
    g = f < .3 ? ${gi('^').toFixed(1)} : f < .55 ? ${gi('*').toFixed(1)} : f < .8 ? ${gi("'").toFixed(1)} : ${gi('"').toFixed(1)};
    p.y += fract(uTime * .8 * uMotion + h(aSeed)) * .22;
    p.x += (h(aSeed * 2.1 + floor(uTime * 9.)) - .5) * .05;
    k = .65 + .7 * f;
  } else if (aType < 3.5) {
    k = .3 + .7 * pow(.5 + .5 * sin(uTime * (.6 + h(aSeed) * 1.8) + aSeed * 40.), 3.);
  } else if (aType < 4.5) {
    float sp = .18 + h(aSeed) * .3;
    p.x = mod(position.x + t * sp + 45., 90.) - 45.;
    k = smoothstep(45., 30., abs(p.x)) * (.6 + .4 * sin(t * .4 + aSeed));
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  float z = -mv.z;
  float px = aSize * uPx / max(z, .05);
  float fog = 1. - smoothstep(uFogNear, uFogFar, z);
  float nearCam = smoothstep(.5, 2.2, z) * (1. - smoothstep(42., 66., px));
  // lumière des torches : chaude, elle décroît vite
  float tl = 0.;
  for (int i = 0; i < 8; i++) { vec3 d = p - uL[i].xyz; tl += uL[i].w * exp(-dot(d, d) * .3); }
  vec3 col = aCol + vec3(1., .55, .22) * dot(aCol, vec3(.4, .5, .1)) * tl * 3.;
  vCol = col * k * fog * nearCam * uAlpha;
  vGlyph = g;
  vSize = px;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(px, 1., 64.);
}`

// ciel : un grand plan au fond, presque noir, une bande plus claire à l'horizon et la lueur de la lune
export const SKY_F = /* glsl */ `
uniform vec2 uMoon; uniform float uK; varying vec2 vUv;
void main(){
  float y = vUv.y;
  vec3 hz = vec3(.0016, .0028, .0055), top = vec3(0.);
  vec3 c = mix(hz, top, smoothstep(.36, .8, y));
  c *= smoothstep(.3, .36, y) * (1. - smoothstep(.36, .52, y) * .85);
  vec2 d = (vUv - uMoon) * vec2(2., 1.);
  c += vec3(.008, .0085, .011) * exp(-dot(d, d) * 40.);
  gl_FragColor = vec4(c * uK, 1.);
}`

class Buf {
  pos: number[] = []; glyph: number[] = []; col: number[] = []; size: number[] = []; seed: number[] = []; type: number[] = []
  add(x: number, y: number, z: number, ch: string, c: THREE.Color, k: number, s: number, seed: number, type: number) {
    this.pos.push(x, y, z); this.glyph.push(gi(ch)); this.col.push(c.r * k, c.g * k, c.b * k); this.size.push(s); this.seed.push(seed); this.type.push(type)
  }
  geometry() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('aGlyph', new THREE.Float32BufferAttribute(this.glyph, 1))
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.col, 3))
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(this.size, 1))
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(this.seed, 1))
    g.setAttribute('aType', new THREE.Float32BufferAttribute(this.type, 1))
    return g
  }
}

export type Decor = { near: THREE.BufferGeometry; far: THREE.BufferGeometry; torches: THREE.Vector3[] }

export function buildDecor(lite: boolean): Decor {
  let seed = 11
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
  const near = new Buf(), far = new Buf()
  const C = (h: string) => new THREE.Color(h)
  const tmp = new THREE.Color()
  // lumière de lune : derrière la scène, en haut à droite ; elle dessine un liseré froid sur les volumes
  const L = new THREE.Vector3(0.45, 0.62, -0.64).normalize()
  const moonRim = C('#b9c6dc')
  // la lune éclaire par derrière : sans une lumière d'appoint (froide, de face, à gauche) tout ce qui nous fait face
  // serait noir ; l'appoint donne le volume, la lune donne le liseré
  const F = new THREE.Vector3(-0.35, 0.5, 0.8).normalize()
  const shade = (base: THREE.Color, lit: THREE.Color, n: THREE.Vector3, out: THREE.Color) => {
    const d = Math.max(0, n.dot(L)), f = Math.max(0, n.dot(F))
    return out.copy(base).lerp(lit, Math.min(1, 0.18 + f * 0.55 + d * 0.9)).lerp(moonRim, Math.pow(d, 3) * 0.45)
  }

  // ---------- ciel : lune et étoiles ----------
  const cMoon = C('#f3ead6'), cCrater = C('#c9bfa8')
  const R = 9
  for (let y = -R; y <= R; y += 0.85) for (let x = -R; x <= R; x += 0.62) {
    const r = Math.hypot(x, y * 1.0)
    if (r > R) continue
    const cr = Math.sin(x * 0.9 + 1.3) * Math.sin(y * 1.1 - 0.4) + Math.sin(x * 2.3 - y * 1.7) * 0.4
    const edge = r > R - 0.9
    far.add(MOON.x + x, MOON.y + y, MOON.z, edge ? 'o' : cr > 0.55 ? '%' : cr > 0.2 ? '#' : '@', cr > 0.55 ? cCrater : cMoon, edge ? 0.9 : 1.25, 1.05, rnd() * 100, T.still)
  }
  const cStar = C('#c7d3ff')
  for (let i = 0; i < (lite ? 380 : 760); i++) {
    const x = (rnd() * 2 - 1) * 520, y = 18 + Math.pow(rnd(), 0.7) * 320
    far.add(x, y, -470 - rnd() * 40, rnd() < 0.08 ? '+' : rnd() < 0.5 ? '·' : '.', cStar, 0.25 + rnd() * 0.5, 1.7 + rnd() * 0.8, rnd() * 100, T.star)
  }

  // ---------- lointains : trois crêtes, de la plus bleue à la forêt ----------
  const ridge = (x: number, layer: number) => {
    if (layer === 0) return 34 + 26 * Math.sin(x * 0.011 + 0.6) + 14 * Math.sin(x * 0.031 + 2.1) + 6 * Math.abs(Math.sin(x * 0.083))
    if (layer === 1) return 16 + 10 * Math.sin(x * 0.019 + 1.7) + 6 * Math.sin(x * 0.047) + 2.5 * Math.abs(Math.sin(x * 0.13))
    return 6 + 2.2 * Math.sin(x * 0.05 + 0.3) + 2.6 * Math.abs(Math.sin(x * 0.9)) * (0.6 + 0.4 * Math.sin(x * 0.21))
  }
  const LAY = [
    { z: -330, step: 2.4, size: 2.6, base: C('#2a3358'), lit: C('#8494c4'), k: 0.5 },
    { z: -250, step: 1.8, size: 2.0, base: C('#223a4c'), lit: C('#6a95a8'), k: 0.55 },
    { z: -180, step: 1.15, size: 1.3, base: C('#1b3d34'), lit: C('#5f9a7c'), k: 0.6 },
  ]
  LAY.forEach((lay, li) => {
    for (let x = -300; x <= 300; x += lay.step) {
      const top = ridge(x, li), prev = ridge(x - lay.step, li), next = ridge(x + lay.step, li)
      const slope = next - prev
      for (let y = FLOOR; y <= top; y += lay.step * 1.25) {
        const depth = top - y
        const isTop = depth < lay.step * 1.25
        if (!isTop && rnd() > 0.55 - Math.min(0.35, depth * 0.01)) continue
        let ch = ':'
        if (isTop) ch = li === 2 ? (top > prev && top > next ? '^' : rnd() < 0.5 ? '*' : '^') : top >= prev && top >= next ? '^' : slope > 0 ? '/' : '\\'
        else ch = depth < 6 ? (rnd() < 0.5 ? ':' : li === 2 ? '*' : '.') : '.'
        const lit = isTop ? Math.min(1, Math.max(0, -slope * 0.25 + 0.55)) : 0.1 * Math.max(0, 1 - depth / 30)
        tmp.copy(lay.base).lerp(lay.lit, lit)
        far.add(x + (rnd() - 0.5) * lay.step * 0.4, y, lay.z, ch, tmp, lay.k * (isTop ? 2.2 : 1.3), lay.size, rnd() * 100, T.still)
      }
    }
  })

  // ---------- le long du sentier ----------
  const torches: THREE.Vector3[] = []
  const nrm = new THREE.Vector3()
  const free = (x: number, z: number) => Math.abs(x) > 2.6 && !(x > LAKE.x0 - 1 && x < LAKE.x1 + 1 && z > LAKE.z0 - 1 && z < LAKE.z1 + 1) && z > GATE_Z + 3
  const willow = (x: number, z: number, s: number) => {
    const th = (2.0 + rnd() * 1.1) * s
    const cBark = C('#4a3a2a')
    for (let y = 0; y < th; y += 0.19) near.add(x + Math.sin(y * 0.8) * 0.06, FLOOR + y, z, y < 0.3 ? 'W' : rnd() < 0.2 ? '(' : '|', cBark, 1.1, 0.2 * s, rnd() * 100, T.still)
    const cx = x, cy = FLOOR + th + 0.5 * s, cz = z, r = (1.5 + rnd() * 0.8) * s
    const base = C('#123128'), lit = C('#6f9c74')
    const sd = Math.floor(rnd() * 500)
    for (let i = 0; i < 420 * s; i++) {
      nrm.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1)
      const l = nrm.length()
      if (l > 1 || l < 0.55) continue
      nrm.divideScalar(l)
      const px = cx + nrm.x * r * l, py = cy + nrm.y * r * 0.7 * l, pz = cz + nrm.z * r * l
      shade(base, lit, nrm, tmp)
      const d = Math.max(0, nrm.dot(L))
      near.add(px, py, pz, d > 0.7 ? '&' : d > 0.45 ? '%' : d > 0.2 ? '*' : '"', tmp, 1.5, 0.23 * s, sd + 0.15, T.leaf)
    }
    // les brins qui pendent : la signature du saule
    const nS = 12 + Math.floor(rnd() * 8)
    for (let k = 0; k < nS; k++) {
      const a = rnd() * Math.PI * 2, rr = r * (0.75 + rnd() * 0.25)
      const sx = cx + Math.cos(a) * rr, sz = cz + Math.sin(a) * rr, sy = cy - 0.15 * s
      const len = (1.2 + rnd() * 1.4) * s
      for (let y = 0; y < len; y += 0.2) {
        tmp.copy(base).lerp(lit, 0.35 + 0.3 * Math.max(0, Math.cos(a - 0.6)))
        near.add(sx, sy - y, sz, y + 0.2 >= len ? ',' : '|', tmp, 1.4, 0.18 * s, sd + 0.4 + (y / len) * 0.59, T.leaf)
      }
    }
  }
  const pine = (x: number, z: number, s: number) => {
    const hgt = (3.2 + rnd() * 2.2) * s, r0 = (1.0 + rnd() * 0.4) * s
    const base = C('#0f2a24'), lit = C('#4f7f62'), cBark = C('#3f3226')
    for (let y = 0; y < 0.9 * s; y += 0.19) near.add(x, FLOOR + y, z, '|', cBark, 1.0, 0.2 * s, rnd() * 100, T.still)
    const levels = Math.round(hgt / 0.34)
    const sd = Math.floor(rnd() * 500)
    for (let i = 0; i < levels; i++) {
      const f = i / levels, rad = r0 * (1 - f) * (0.85 + 0.15 * Math.sin(i * 2.1)), y = FLOOR + 0.8 * s + i * 0.34
      const n = Math.max(1, Math.round(rad * 9))
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2 + i
        const px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad * 0.8
        nrm.set(Math.cos(a), 0.45, Math.sin(a)).normalize()
        shade(base, lit, nrm, tmp)
        const ch = i === levels - 1 ? '^' : Math.cos(a) > 0.35 ? '\\' : Math.cos(a) < -0.35 ? '/' : rnd() < 0.5 ? '*' : '^'
        near.add(px, y, pz, ch, tmp, 1.7, 0.2 * s, sd + 0.05, T.leaf)
      }
    }
  }
  const rock = (x: number, z: number, s: number) => {
    const base = C('#2c2f38'), lit = C('#8a8fa0')
    for (let i = 0; i < 16 * s; i++) {
      nrm.set(rnd() * 2 - 1, rnd(), rnd() * 2 - 1).normalize()
      const px = x + nrm.x * 0.5 * s, py = FLOOR + nrm.y * 0.4 * s, pz = z + nrm.z * 0.45 * s
      shade(base, lit, nrm, tmp)
      near.add(px, py, pz, nrm.y > 0.7 ? 'n' : rnd() < 0.5 ? '@' : '#', tmp, 1.3, 0.19 * s, rnd() * 100, T.still)
    }
  }
  const torch = (x: number, z: number, y0 = FLOOR, post = 1.3) => {
    const cPost = C('#5a4430'), cFire = C('#ffb24a'), cCore = C('#fff1c4')
    for (let y = 0; y < post; y += 0.18) near.add(x, y0 + y, z, y < 0.2 ? 'A' : '|', cPost, 0.6, 0.17, rnd() * 100, T.still)
    near.add(x, y0 + post, z, 'U', cPost, 0.8, 0.2, rnd() * 100, T.still)
    for (let i = 0; i < 9; i++) near.add(x + (rnd() - 0.5) * 0.18, y0 + post + 0.12 + rnd() * 0.3, z + (rnd() - 0.5) * 0.1, '^', i < 3 ? cCore : cFire, i < 3 ? 1.7 : 1.3, 0.16, rnd() * 100, T.fire)
    torches.push(new THREE.Vector3(x, y0 + post + 0.3, z))
  }

  // arbres : une haie irrégulière de chaque côté, plus dense au loin, jamais sur le sentier ni dans le lac
  for (let z = -7; z > GATE_Z + 4; z -= 1.7 + rnd() * 1.6) {
    for (const side of [-1, 1]) {
      if (rnd() < 0.25) continue
      const x = side * (3 + Math.pow(rnd(), 0.8) * 16)
      if (!free(x, z)) continue
      const s = 0.85 + rnd() * 0.5
      if (rnd() < 0.5) willow(x, z, s); else pine(x, z, s)
    }
  }
  // rochers : au bord du sentier et au bord du lac
  for (let i = 0; i < (lite ? 26 : 46); i++) {
    const z = -4 - rnd() * 86
    const x = (rnd() < 0.5 ? -1 : 1) * (1.5 + rnd() * 10)
    if (z < GATE_Z + 3) continue
    rock(x, z, 0.6 + rnd() * 0.9)
  }
  // torches : elles jalonnent le sentier, un côté puis l'autre
  for (let k = 0, z = -16; z > GATE_Z + 8; z -= 12, k++) torch(k % 2 ? 1.9 : -1.9, z)

  // le sentier : de la terre tassée, puis des dalles avant la porte
  const cDirt = C('#5f5142'), cSlab = C('#77736c')
  for (let z = 6; z > -118; z -= 0.22) {
    const paved = z < GATE_Z + 6
    for (let x = -1.15; x <= 1.15; x += 0.24) {
      if (!paved && rnd() < 0.55) continue
      const jx = x + (rnd() - 0.5) * 0.1
      const ch = paved ? (Math.abs(((z * 0.9) % 1)) < 0.2 || Math.abs((x + 1.15) % 0.96) < 0.1 ? '_' : rnd() < 0.3 ? '.' : ' ') : rnd() < 0.4 ? ',' : '.'
      if (ch === ' ') continue
      near.add(jx, FLOOR + 0.01, z, ch, paved ? cSlab : cDirt, paved ? 0.8 : 0.75, 0.17, rnd() * 100, T.still)
    }
  }

  // ---------- les ruines, puis la porte ----------
  const cStone = C('#3b3a40'), cStoneLit = C('#a59f92'), cMoss = C('#4c7a4e')
  const block = (x0: number, y0: number, z: number, w: number, hgt: number, broken = 0) => {
    const nx = Math.round(w / 0.2), ny = Math.round(hgt / 0.26)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const top = j === ny - 1 - Math.floor(broken * Math.abs(Math.sin(i * 1.7)) * 3)
      if (j > ny - 1 - Math.floor(broken * Math.abs(Math.sin(i * 1.7)) * 3)) continue
      const edgeX = i === 0 || i === nx - 1
      nrm.set(i === 0 ? -1 : i === nx - 1 ? 1 : 0, top ? 1 : 0, 0.6).normalize()
      shade(cStone, cStoneLit, nrm, tmp)
      const joint = j % 3 === 0 ? '=' : edgeX ? (i === 0 ? '[' : ']') : (i + j) % 4 === 0 ? '#' : ':'
      near.add(x0 + i * 0.2, y0 + j * 0.26, z, top ? (rnd() < 0.45 ? '"' : '^') : joint, top && rnd() < 0.45 ? cMoss : tmp, 1.3, 0.21, rnd() * 100, T.still)
    }
  }
  for (let i = 0; i < 10; i++) {
    const z = -66 - i * 2.2 - rnd()
    const side = i % 2 ? 1 : -1
    block(side * (2.8 + rnd() * 3.5), FLOOR, z, 0.6 + rnd() * 0.5, 1.4 + rnd() * 3, 1)
  }
  // la porte : deux piliers et un linteau, du lierre qui pend, une torche de chaque côté
  block(-3.9, FLOOR, GATE_Z, 1.0, 6.3)
  block(2.9, FLOOR, GATE_Z, 1.0, 6.3)
  block(-4.3, FLOOR + 6.3, GATE_Z, 8.6, 0.9)
  for (let k = 0; k < 26; k++) {
    const x = -4 + rnd() * 8, len = 0.4 + rnd() * 1.6
    for (let y = 0; y < len; y += 0.2) near.add(x, FLOOR + 6.25 - y, GATE_Z + 0.08, y + 0.2 >= len ? ',' : '|', cMoss, 1.2, 0.17, 40 + k + 0.5 + (y / len) * 0.49, T.leaf)
  }
  torch(-2.5, GATE_Z + 0.6, FLOOR, 2.2)
  torch(2.5, GATE_Z + 0.6, FLOOR, 2.2)
  // la salle : une colonnade de chaque côté et un mur d'arches au fond, à peine éclairés
  for (let z = -100; z > -150; z -= 6) for (const side of [-1, 1]) block(side * 12.5 - 0.3, FLOOR, z, 0.6, 7)
  for (let x = -20; x <= 20; x += 5) {
    block(x - 0.3, FLOOR, -152, 0.6, 7.5)
    for (let a = 0; a <= 1; a += 0.08) {
      const ax = x + 0.3 + a * 4.4, ay = FLOOR + 7.5 + Math.sin(a * Math.PI) * 1.4
      near.add(ax, ay, -152, a < 0.5 ? '/' : '\\', cStoneLit, 0.8, 0.22, rnd() * 100, T.still)
    }
  }
  torch(-8, -146, FLOOR, 2.4)
  torch(8, -146, FLOOR, 2.4)

  // ---------- brume basse : des bandes de ~ qui dérivent, à toutes les profondeurs ----------
  const cMist = C('#8ea2bd')
  for (let i = 0; i < (lite ? 700 : 1500); i++) {
    far.add((rnd() * 2 - 1) * 45, FLOOR + 0.2 + Math.pow(rnd(), 1.6) * 1.1, 4 - rnd() * 150, rnd() < 0.6 ? '~' : '-', cMist, 0.05 + rnd() * 0.08, 0.26, rnd() * 100, T.mist)
  }

  return { near: near.geometry(), far: far.geometry(), torches }
}
