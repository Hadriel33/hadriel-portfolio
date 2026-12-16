// Le voyage (v6) : le monde de l'accueil, rendu par le moteur de glyphes (src/engine/).
// Un voyageur traverse le marais de nuit, le long d'un sentier éclairé de torches. À chaque stèle, une compétence
// devient une pièce de son équipement : la lanterne (Data), les bottes (UX/UI), la lame (Tech), la cape (Marketing),
// le serpent (IA). Il marche au rythme du scroll : on arrête de défiler, il s'arrête ; on remonte, il fait demi-tour.
// Au bout, la porte de pierre, puis la salle des projets (les cartes sont dans le DOM, voir matrix.ts).
// Même interface que l'ancien monde (set, layout, pause, pulse) : main.ts n'a presque rien à changer.
import * as THREE from 'three'
import './journey.css'
import { GlyphRenderer } from './engine/renderer'
import { LIGHTS, setPoint, lit, MAX_PTS } from './engine/lit'
import { makeGround, makeRock, makeTorch, Grass, Sparks, rng, fbm, logoGeometry } from './engine/props'
import { Hero, lantern, blade, snakeCoil, bootMesh, type Piece } from './engine/hero'

export type WorldState = {
  open: number // 0..1 l'accueil se met en place
  leave: number // 0..1 on quitte l'accueil (la caméra passe derrière le voyageur)
  dive: number // 0..1 le voyage, de la lisière à la salle
  u: number // carte au centre de la salle (continu)
  dash: number // 0..1 la caméra entre dans une carte (clic)
  tint: string
  tintK: number
}
export type WorldAPI = {
  set: (s: Partial<WorldState>) => void
  layout: (spacingPx: number, floorPx: number, rowPx: number) => void
  pause: (b: boolean) => void
  pulse: (x: number, y: number) => void
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const sss = (t: number) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10) }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

// ---------- le plan ----------
/** Le sentier : abscisse du milieu du chemin pour une profondeur z. */
export const pathX = (z: number) => 2.0 * Math.sin(z * 0.07) + 1.1 * Math.sin(z * 0.023 + 1)
const START_Z = 3
const GATE_Z = -96
const HALL_Z = -112

type Station = { piece: Piece; skill: string; name: string; line: string; z: number; side: number }
// Une ligne par étape : un fait réel, déjà sourcé dans le site (content.ts, dossiers.ts).
const STATIONS: Station[] = [
  { piece: 'lanterne', skill: 'Data', name: 'la lanterne', line: '64 388 conversations du Compagnon IA analysées, chez Rhinov.', z: -13, side: 1 },
  { piece: 'bottes', skill: 'UX/UI', name: 'les bottes', line: 'Orchestre à l’École : la jauge de don et le parcours d’un élève en 5 étapes, prototypés en code.', z: -30, side: -1 },
  { piece: 'lame', skill: 'Tech', name: 'la lame', line: 'Village Vivant : 117 820 lignes de Java, dans 471 fichiers.', z: -47, side: 1 },
  { piece: 'cape', skill: 'Marketing', name: 'la cape', line: 'Padel Snipe : ×11 impressions Google en 5 mois.', z: -64, side: -1 },
  { piece: 'serpent', skill: 'IA', name: 'le serpent', line: 'Écho : 93 % de cas réussis sur un jeu de test séparé (28 sur 30).', z: -81, side: 1 },
]

// les glyphes et la couleur de chaque pièce (éclats, lumière, symbole gravé)
const PIECE_GLYPH: Record<Piece, string> = { lanterne: '*~^', bottes: '=-:', lame: '@%/', cape: '(%&', serpent: 'vVA' }
const PIECE_COL: Record<Piece, THREE.Color> = {
  lanterne: new THREE.Color(1.5, 0.9, 0.3), bottes: new THREE.Color(1.0, 0.7, 0.45), lame: new THREE.Color(0.95, 1.15, 0.45),
  cape: new THREE.Color(1.3, 0.3, 1.1), serpent: new THREE.Color(0.4, 1.2, 0.5),
}

// ---------- l'aube : la lumière monte avec le voyage ----------
// Le voyage commence avant le lever du jour (le feu de camp dans l'heure bleue) et finit au soleil levant : chaque
// pièce ramassée éclaircit le ciel, la porte au logo prend la première lumière dorée, la salle des projets est claire.
// Une table de clés (t de 0 à 1), interpolée à chaque image sans rien allouer.
type DawnKey = {
  t: number; top: string; mid: string; low: string; cloud: string; mist: string; bg: string
  key: [number, number, number]; amb: [number, number, number]
  fill: number; stars: number; clouds: number; gain: number; boost: number; sat: number; thr: number; bloom: number
}
const DAWN_KEYS: DawnKey[] = [
  // l'heure bleue : la nuit pâlit déjà, le feu de camp reste la lumière chaude
  { t: 0, top: '#0c1232', mid: '#1d2a5c', low: '#51507f', cloud: '#6c6a9c', mist: '#2b3560', bg: '#05070f', key: [0.24, 0.3, 0.5], amb: [0.035, 0.04, 0.07], fill: 0.02, stars: 1, clouds: 0.55, gain: 1.75, boost: 2.15, sat: 0.8, thr: 0.8, bloom: 0.75 },
  // la première lueur : l'horizon rosit, les étoiles s'éteignent
  { t: 0.3, top: '#1a2864', mid: '#4b5aa0', low: '#d0899a', cloud: '#eaa0b4', mist: '#6a6b9c', bg: '#080b18', key: [0.52, 0.4, 0.5], amb: [0.05, 0.048, 0.075], fill: 0.06, stars: 0.3, clouds: 0.75, gain: 1.8, boost: 2.2, sat: 0.88, thr: 0.86, bloom: 0.7 },
  // l'aurore : pêche et lavande, la brume se lève sur le marais
  { t: 0.6, top: '#3260aa', mid: '#9497cc', low: '#f6ad86', cloud: '#ffd0b4', mist: '#b8a6bc', bg: '#0e0f1a', key: [0.8, 0.6, 0.5], amb: [0.09, 0.082, 0.09], fill: 0.15, stars: 0, clouds: 0.8, gain: 1.7, boost: 2.25, sat: 0.95, thr: 0.95, bloom: 0.65 },
  // le soleil se lève derrière la porte : lumière dorée, rasante
  { t: 0.85, top: '#4a7fc6', mid: '#b4b6d6', low: '#ffc583', cloud: '#fff0d6', mist: '#ead0ae', bg: '#17130f', key: [1.1, 0.84, 0.55], amb: [0.13, 0.115, 0.105], fill: 0.3, stars: 0, clouds: 0.7, gain: 1.45, boost: 2.3, sat: 1, thr: 1.1, bloom: 0.6 },
  // le jour : la salle des projets est claire
  { t: 1, top: '#2d5fb0', mid: '#7099d4', low: '#ffd49a', cloud: '#fff4e0', mist: '#f0dfc4', bg: '#1d1915', key: [1.15, 1.0, 0.8], amb: [0.24, 0.2, 0.16], fill: 0.36, stars: 0, clouds: 0.6, gain: 1.35, boost: 2.3, sat: 1, thr: 1.2, bloom: 0.55 },
]
const DAWN_C = DAWN_KEYS.map((k) => ({ top: new THREE.Color(k.top), mid: new THREE.Color(k.mid), low: new THREE.Color(k.low), cloud: new THREE.Color(k.cloud), mist: new THREE.Color(k.mist), bg: new THREE.Color(k.bg) }))
type Dawn = { top: THREE.Color; mid: THREE.Color; low: THREE.Color; cloud: THREE.Color; mist: THREE.Color; bg: THREE.Color; key: THREE.Color; amb: THREE.Color; fill: number; stars: number; clouds: number; gain: number; boost: number; sat: number; thr: number; bloom: number }
/** La lumière du voyage au temps t (0 = l'heure bleue, 1 = le jour), écrite dans `o`. */
function dawnAt(t: number, o: Dawn) {
  t = clamp(t)
  let i = 0
  while (i < DAWN_KEYS.length - 2 && t > DAWN_KEYS[i + 1].t) i++
  const a = DAWN_KEYS[i], b = DAWN_KEYS[i + 1], ca = DAWN_C[i], cb = DAWN_C[i + 1]
  const k = sss((t - a.t) / (b.t - a.t))
  o.top.lerpColors(ca.top, cb.top, k); o.mid.lerpColors(ca.mid, cb.mid, k); o.low.lerpColors(ca.low, cb.low, k)
  o.cloud.lerpColors(ca.cloud, cb.cloud, k); o.mist.lerpColors(ca.mist, cb.mist, k); o.bg.lerpColors(ca.bg, cb.bg, k)
  o.key.setRGB(mix(a.key[0], b.key[0], k), mix(a.key[1], b.key[1], k), mix(a.key[2], b.key[2], k))
  o.amb.setRGB(mix(a.amb[0], b.amb[0], k), mix(a.amb[1], b.amb[1], k), mix(a.amb[2], b.amb[2], k))
  for (const n of ['fill', 'stars', 'clouds', 'gain', 'boost', 'sat', 'thr', 'bloom'] as const) o[n] = mix(a[n], b[n], k)
  return o
}

// Le voyage en « temps de scroll » (dive 0..1) : marche, halte à chaque stèle, marche, ... puis la porte.
const WALK = 0.105, HOLD = 0.062
function heroZAt(d: number) {
  let t = d, z = START_Z - 1
  for (let i = 0; i < STATIONS.length; i++) {
    const target = STATIONS[i].z + 1.4
    if (t < WALK) return mix(z, target, sss(t / WALK))
    t -= WALK; z = target
    if (t < HOLD) return z
    t -= HOLD
  }
  // dernière marche : jusqu'au pied de la porte (il y arrive à d = 0,9, ensuite la caméra seule avance)
  return mix(z, GATE_Z + 3.5, sss(t / (0.9 - STATIONS.length * (WALK + HOLD))))
}

// ---------- décor ----------
function stele(seed: number) {
  // un menhir : plus haut que large, irrégulier, le sommet en pointe de biais (pas une pierre tombale arrondie)
  const g = new THREE.BoxGeometry(0.8, 2.6, 0.45, 6, 16, 3)
  const p = g.attributes.position as THREE.BufferAttribute
  const tilt = (seed % 2 ? 1 : -1) * 0.35
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const t = (y + 1.3) / 2.6
    const k = 1 - t * 0.38 // s'affine vers le haut
    const r = 1 + fbm(x * 2.5 + seed, y * 2, z * 2.5, 3) * 0.14
    // le sommet monte en biais : une pointe d'un côté
    const top = y > 1.1 ? (x * tilt + 0.15) * (y - 1.1) * 4 : 0
    p.setXYZ(i, x * k * r, y + top, z * k * r)
  }
  g.translate(0, 1.3, 0)
  g.computeVertexNormals()
  return new THREE.Mesh(g, lit('pierre', { grain: 0.9, grainScale: 5 }))
}
/** Le symbole de la pièce, gravé sur la face de la stèle et éclairé de sa couleur : on lit la stèle de loin. */
function rune(piece: Piece, col: THREE.Color) {
  let g: THREE.BufferGeometry
  const ext = (sh: THREE.Shape) => new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false, curveSegments: 24 })
  if (piece === 'serpent') {
    const c = new THREE.CatmullRomCurve3([[0.12, 0.2], [-0.02, 0.22], [-0.11, 0.12], [0.0, 0.0], [0.11, -0.12], [0.02, -0.22], [-0.12, -0.2]].map(([x, y]) => new THREE.Vector3(x, y, 0)))
    g = new THREE.TubeGeometry(c, 40, 0.028, 6, false)
    g.scale(1, 1, 0.4)
  } else {
    const sh = new THREE.Shape()
    if (piece === 'lanterne') {
      sh.absarc(0, -0.02, 0.15, 0, Math.PI * 2, false)
      const h = new THREE.Path(); h.absarc(0, -0.02, 0.09, 0, Math.PI * 2, true); sh.holes.push(h)
      const top = new THREE.Shape(); top.moveTo(-0.05, 0.13); top.lineTo(0.05, 0.13); top.lineTo(0.03, 0.22); top.lineTo(-0.03, 0.22); top.closePath()
      g = mergeTwo(ext(sh), ext(top))
    } else if (piece === 'bottes') {
      // une botte : tige évasée, revers, pied arrondi, talon
      sh.moveTo(-0.1, 0.24); sh.lineTo(0.06, 0.24); sh.lineTo(0.05, 0.17); sh.lineTo(0.03, 0.17); sh.lineTo(0.035, -0.04)
      sh.quadraticCurveTo(0.08, -0.08, 0.16, -0.1); sh.quadraticCurveTo(0.2, -0.12, 0.19, -0.17); sh.lineTo(0.19, -0.2)
      sh.lineTo(-0.02, -0.2); sh.lineTo(-0.02, -0.23); sh.lineTo(-0.09, -0.23); sh.lineTo(-0.09, -0.2)
      sh.lineTo(-0.085, 0.17); sh.lineTo(-0.11, 0.17); sh.closePath()
      g = ext(sh)
    } else if (piece === 'lame') {
      sh.moveTo(-0.025, -0.06); sh.lineTo(0.025, -0.06); sh.lineTo(0.025, 0.2); sh.lineTo(0, 0.26); sh.lineTo(-0.025, 0.2); sh.closePath()
      const guard = new THREE.Shape(); guard.moveTo(-0.065, -0.1); guard.lineTo(0.065, -0.1); guard.lineTo(0.065, -0.065); guard.lineTo(-0.065, -0.065); guard.closePath()
      const grip = new THREE.Shape(); grip.moveTo(-0.018, -0.24); grip.lineTo(0.018, -0.24); grip.lineTo(0.018, -0.1); grip.lineTo(-0.018, -0.1); grip.closePath()
      g = mergeTwo(mergeTwo(ext(sh), ext(guard)), ext(grip))
    } else {
      sh.moveTo(-0.07, 0.2); sh.lineTo(0.07, 0.2); sh.lineTo(0.17, -0.2); sh.lineTo(-0.17, -0.2); sh.closePath()
      const h = new THREE.Path(); h.absarc(0, 0.12, 0.035, 0, Math.PI * 2, true); sh.holes.push(h)
      g = ext(sh)
    }
  }
  const n = g.attributes.position.count, c = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) c.set([col.r, col.g, col.b], i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(c, 3))
  return new THREE.Mesh(g, lit('lune', { vertexColors: true, emitBoost: 0.55, grain: 0.1 }))
}
function mergeTwo(a: THREE.BufferGeometry, b: THREE.BufferGeometry) {
  const ai = a.index ? a.toNonIndexed() : a, bi = b.index ? b.toNonIndexed() : b
  const pa = ai.attributes.position.array as Float32Array, pb = bi.attributes.position.array as Float32Array
  const na = ai.attributes.normal.array as Float32Array, nb = bi.attributes.normal.array as Float32Array
  const g = new THREE.BufferGeometry()
  const pos = new Float32Array(pa.length + pb.length); pos.set(pa); pos.set(pb, pa.length)
  const nor = new Float32Array(na.length + nb.length); nor.set(na); nor.set(nb, na.length)
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  return g
}

function willow(seed: number, h: number, trunk: THREE.Object3D[], fronds: { x: number; y: number; z: number; h: number; tint: THREE.Color }[]) {
  const R = rng(seed)
  const grp = new THREE.Group()
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(V(Math.sin(t * 2.3 + seed) * 0.5 * t, t * h, Math.cos(t * 1.9 + seed) * 0.35 * t)) }
  const curve = new THREE.CatmullRomCurve3(pts)
  const tube = new THREE.TubeGeometry(curve, 28, 1, 10, false)
  const tp = tube.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < tp.count; i++) {
    const v = V().fromBufferAttribute(tp, i)
    const t = clamp(v.y / h)
    const c = curve.getPoint(t)
    const rad = 0.38 * (1 - t * 0.65) * (1 + fbm(v.x * 2.5, v.y * 2.5, v.z * 2.5, 3) * 0.3) + (t < 0.08 ? (0.08 - t) * 3 : 0)
    const d = v.clone().sub(c); d.y = 0; d.normalize().multiplyScalar(rad)
    tp.setXYZ(i, c.x + d.x, v.y, c.z + d.z)
  }
  tube.computeVertexNormals()
  const tr = new THREE.Mesh(tube, lit('bois', { grain: 0.7, grainScale: 5 }))
  grp.add(tr); trunk.push(tr)
  // houppier : quelques masses sombres, et surtout des milliers de rameaux qui pendent (couche fine)
  const top = curve.getPoint(1)
  for (let i = 0; i < 3; i++) {
    const a = R() * Math.PI * 2, rr = 0.3 + R() * 0.8
    const blob = makeRock(0.6 + R() * 0.45, seed * 10 + i, 'feuillage')
    blob.scale.set(1.15, 0.7, 1.15)
    blob.position.set(top.x + Math.cos(a) * rr, top.y - 0.1 + R() * 0.5, top.z + Math.sin(a) * rr)
    grp.add(blob)
  }
  grp.userData.fronds = () => {
    const out: typeof fronds = []
    for (let i = 0; i < 1900; i++) {
      // les rameaux partent d'un dôme (pas d'un disque plat) et pendent à des longueurs irrégulières, par touffes
      const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * 2.9
      const x = top.x + Math.cos(a) * rr, z = top.z + Math.sin(a) * rr
      const dome = 1 - (rr / 2.9) ** 2
      const y = top.y + 0.1 + dome * 0.9 + (R() - 0.5) * 0.35
      const clump = 0.5 + 0.5 * Math.sin(a * 5 + seed) * Math.sin(a * 3.3 + seed * 2)
      const k = 0.5 + R() * 0.5
      out.push({ x, y, z, h: -(0.8 + R() * 2.2 + (rr / 2.9) * 1.6) * (0.7 + 0.5 * clump), tint: new THREE.Color(0.3 * k, 0.5 * k, 0.32 * k) })
    }
    return out
  }
  return grp
}

// ---------- la pièce qui attend sur sa stèle ----------
function replica(p: Piece): THREE.Object3D {
  const g = new THREE.Group()
  if (p === 'lanterne') { const l = lantern(); l.scale.setScalar(2.2); g.add(l) }
  else if (p === 'bottes') { const a = bootMesh(), b = bootMesh(); a.position.x = -0.12; b.position.x = 0.12; b.rotation.y = 0.3; g.add(a, b); g.scale.setScalar(1.8); g.position.y -= 0.3 }
  else if (p === 'lame') { const b = blade(); b.rotation.z = Math.PI; b.position.y = 0.35; g.add(b); g.scale.setScalar(1.3) }
  else if (p === 'cape') {
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.0, 8, 10), lit('cape', { side: THREE.DoubleSide, grain: 0.5, grainScale: 14 }))
    const pp = cloth.geometry.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin(pp.getX(i) * 9) * 0.05 + Math.sin(pp.getY(i) * 5) * 0.04)
    cloth.geometry.computeVertexNormals()
    const emb = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), lit('or', { side: THREE.DoubleSide }))
    emb.position.set(0, 0.05, 0.07)
    g.add(cloth, emb)
  } else { const sn = snakeCoil(); sn.scale.setScalar(2.6); g.add(sn) }
  return g
}

// ---------- étiquettes des étapes (DOM, posées sur la stèle à l'écran) ----------
function labelEl(s: Station) {
  const el = document.createElement('div')
  el.className = 'st-label'
  el.setAttribute('aria-hidden', 'true')
  el.innerHTML = `<span class="st-skill">${s.skill}</span><span class="st-piece">${s.name}</span><span class="st-line">${s.line}</span>`
  el.style.opacity = '0'
  return el
}

/** Le moteur a-t-il ce qu'il lui faut (WebGL 2) ? Sinon, le voyage passe en version texte (voir `textJourney`). */
export function canRender3D() {
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2')
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch { return false }
}

/** Le voyage sans 3D : la même histoire, en texte. Un ciel de nuit en dégradé, puis les cinq étapes, une à la fois,
 *  au rythme du scroll (le même découpage que la marche du voyageur). Rien ne casse ailleurs : les cartes ont leurs
 *  scènes 2D, le CV se passe du portrait. */
function textJourney(host: HTMLElement): WorldAPI {
  host.classList.add('jfb')
  const box = document.createElement('div')
  box.className = 'jfb-steps'
  box.innerHTML = `<p class="jfb-k">Le voyage</p>` + STATIONS.map((s, i) =>
    `<div class="jfb-step" data-i="${i}"><span class="st-skill">${s.skill}</span><span class="st-piece">${s.name}</span><span class="st-line">${s.line}</span></div>`).join('')
  host.appendChild(box)
  const steps = [...box.querySelectorAll<HTMLElement>('.jfb-step')]
  return {
    set: (st) => {
      if (st.dive == null) return
      const d = clamp(st.dive)
      const i = Math.min(STATIONS.length - 1, Math.floor(d / (WALK + HOLD)))
      const on = d > 0.02 && d < 0.9
      box.style.opacity = on ? '1' : '0'
      steps.forEach((el, k) => el.classList.toggle('on', on && k === i))
    },
    layout: () => {},
    pause: () => {},
    pulse: () => {},
  }
}

export function initWorld(host: HTMLElement): WorldAPI {
  if (!canRender3D()) return textJourney(host)
  try { return initWorld3D(host) } catch (e) {
    console.error(e)
    host.querySelectorAll('canvas').forEach((c) => c.remove())
    return textJourney(host)
  }
}

function initWorld3D(host: HTMLElement): WorldAPI {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const narrow = () => innerWidth < 760
  const lite = innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4
  const canvas = document.createElement('canvas')
  canvas.className = 'journey-canvas'
  host.appendChild(canvas)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 260)
  const gr = new GlyphRenderer(canvas, scene, camera, { cell: lite ? 10 : 12, ss: lite ? 1 : 2, bloom: 0.75 })
  // la grille de glyphes fixe la finesse : au-delà de 1,5 pixel physique par pixel CSS, le gain ne se voit pas
  gr.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  // la lumière du voyage ; réappliquée à chaque image (la fiche du CV a sa propre lumière sur les mêmes uniformes)
  const dawn: Dawn = { top: new THREE.Color(), mid: new THREE.Color(), low: new THREE.Color(), cloud: new THREE.Color(), mist: new THREE.Color(), bg: new THREE.Color(), key: new THREE.Color(), amb: new THREE.Color(), fill: 0, stars: 0, clouds: 0, gain: 0, boost: 0, sat: 0, thr: 0, bloom: 0 }
  // la lune de face au départ ; le soleil de trois quarts derrière la caméra pendant la marche ; dans la salle, le
  // jour entre par l'arche du fond (contre-jour) : les murs restent dans une ombre chaude, les cartes ressortent
  const MOON_DIR = V(-0.4, 0.8, -0.45).normalize(), SUN_DIR = V(0.5, 0.55, 0.67).normalize(), HALL_DIR = V(0.25, 0.55, -0.8).normalize()
  const skyDir = V(), skyP = V()
  let bloomCap = 1 // la qualité adaptative peut baisser la lueur
  // un astre (direction dans le monde) projeté à l'écran : x, y de 0 à 1, rayon en fraction de la hauteur
  const placeDisc = (out: THREE.Vector4, az: number, el: number, ang: number, k: number) => {
    skyDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))
    skyP.copy(camera.position).addScaledVector(skyDir, 150).project(camera)
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    out.set((skyP.x + 1) / 2, (skyP.y + 1) / 2, Math.tan(ang) / (2 * tanH), skyP.z < 1 ? k : 0)
  }
  const applyLights = (tDawn: number, hallK: number) => {
    dawnAt(tDawn, dawn)
    // la brume du matin : on voit plus loin quand le jour se lève, et le lointain se fond dans le ciel
    LIGHTS.uFog.value.set(mix(16, 20, tDawn), mix(62, 92, tDawn))
    LIGHTS.uFar.value = 200
    // la lune de face dessine les formes ; le soleil, de trois quarts derrière la caméra, prend le relais
    LIGHTS.uMoonDir.value.copy(MOON_DIR).lerp(SUN_DIR, sss((tDawn - 0.25) / 0.6)).lerp(HALL_DIR, hallK).normalize()
    LIGHTS.uMoonCol.value.copy(dawn.key)
    LIGHTS.uAmb.value.copy(dawn.amb)
    LIGHTS.uFogCol.value.copy(dawn.mist)
    // elle se lève avec l'aurore et reste dehors : dans la salle, l'air est clair
    LIGHTS.uMist.value = sss(tDawn * 1.6) * (1 - hallK)
    const p = gr.p
    p.sky = 1
    p.skyTop.copy(dawn.top); p.skyMid.copy(dawn.mid); p.skyLow.copy(dawn.low); p.cloudCol.copy(dawn.cloud); p.bg.copy(dawn.bg)
    p.clouds = dawn.clouds; p.stars = dawn.stars; p.fill = dawn.fill
    p.gain = dawn.gain; p.boost = dawn.boost; p.sat = dawn.sat
    p.bloomThreshold = dawn.thr; p.bloom = dawn.bloom * bloomCap
    p.mist = 1; p.mistNear = mix(26, 22, tDawn); p.mistFar = mix(140, 100, tDawn)
    p.skyDrift = reduced ? 0 : 1
    // le soleil se lève droit devant : à la porte, il paraît dans l'embrasure, sous le logo ; dans la salle, il est
    // monté au-dessus du mur. La lune descend et pâlit derrière le voyageur.
    const sunEl = tDawn < 0.8 ? mix(-0.14, 0.08, sss((tDawn - 0.3) / 0.5)) : mix(0.08, 0.34, sss((tDawn - 0.8) / 0.2))
    p.sunCol.setRGB(1.0, mix(0.45, 0.78, tDawn), mix(0.2, 0.42, tDawn))
    placeDisc(p.sun, -0.03, sunEl, 0.045, sss((sunEl + 0.03) / 0.08) * mix(0.5, 1, tDawn))
    // à l'accueil, la lune est haute entre le nom et le voyageur (à droite du nom sur mobile) ; elle se couche quand
    // le jour vient
    const nw = narrow()
    placeDisc(p.moon, nw ? -2.66 : -2.84, mix(nw ? 0.28 : 0.13, -0.04, sss(tDawn / 0.6)), 0.019, 1 - sss(tDawn / 0.55))
    p.moonCol.setRGB(1.15, 1.15, 1.3)
  }

  // --- sol, sentier, eau ---
  const ground = makeGround(110, 170, lite ? 140 : 220, 0.5)
  ground.mesh.position.z = -55
  // le sol est décalé de -55 en z : on aplanit le chemin et on creuse les mares en modifiant ses sommets
  {
    const p = ground.mesh.geometry.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i) - 55
      const dx = Math.abs(x - pathX(z))
      let y = p.getY(i) * clamp((dx - 1.2) / 3, 0.15, 1) // le sentier est presque plat
      const pond = fbm(x * 0.08 + 7, 0, z * 0.08, 3)
      if (dx > 5 && pond > 0.12) y -= (pond - 0.12) * 4 // des mares sur les côtés
      // sous la salle, le sol s'efface sous les dalles
      if (z < GATE_Z + 3.8 && Math.abs(x - pathX(GATE_Z)) < 12.8) y = Math.min(y, -0.6)
      // sur les bords, il s'enfonce dans l'eau (l'horizon se perd dans la brume, sans marche)
      const edge = clamp(Math.min(55 - Math.abs(x), 85 - Math.abs(p.getZ(i))) / 10)
      y = mix(-0.42, y, edge)
      p.setY(i, y)
    }
    ground.mesh.geometry.computeVertexNormals()
  }
  scene.add(ground.mesh)
  const H = (x: number, z: number) => {
    const dx = Math.abs(x - pathX(z))
    let y = ground.height(x, z + 55) * clamp((dx - 1.2) / 3, 0.15, 1)
    const pond = fbm(x * 0.08 + 7, 0, z * 0.08, 3)
    if (dx > 5 && pond > 0.12) y -= (pond - 0.12) * 4
    return y
  }
  // l'eau du marais s'étend jusqu'à l'horizon, où elle se fond dans la brume du matin
  const water = new THREE.Mesh(new THREE.PlaneGeometry(700, 700, 1, 1).rotateX(-Math.PI / 2), lit('eau', { grain: 0.3, grainScale: 1.5 }))
  water.position.set(0, -0.32, -55)
  scene.add(water)
  // le sentier : un ruban de terre battue qui suit la courbe
  {
    const n = 220, w = 1.5
    const pos: number[] = [], idx: number[] = []
    for (let i = 0; i <= n; i++) {
      const z = START_Z + 6 - (i / n) * (START_Z + 6 - HALL_Z + 4)
      const x = pathX(z)
      for (const s of [-1, 1]) {
        const ww = w * (1 + fbm(z * 0.3, s, 0, 2) * 0.25)
        pos.push(x + s * ww, H(x + s * ww, z) + 0.03, z)
      }
      if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    scene.add(new THREE.Mesh(g, lit('terre', { grain: 0.7, grainScale: 3 })))
  }

  // --- rochers, saules, roseaux ---
  const R = rng(21)
  for (let i = 0; i < 46; i++) {
    const z = START_Z - R() * (START_Z - GATE_Z + 4), side = R() < 0.5 ? -1 : 1
    const x = pathX(z) + side * (2.6 + R() * 12)
    const rk = makeRock(0.3 + R() * 1.1, i + 3)
    rk.position.set(x, H(x, z) - 0.15, z)
    rk.rotation.y = R() * 6
    scene.add(rk)
  }
  const frondPts: { x: number; y: number; z: number; h: number; tint: THREE.Color }[] = []
  const trunks: THREE.Object3D[] = []
  for (let i = 0; i < 14; i++) {
    const z = START_Z - 4 - i * 7.2 - R() * 3, side = i % 2 ? -1 : 1
    const x = pathX(z) + side * (5 + R() * 6)
    const t = willow(i + 1, 4.5 + R() * 2, trunks, frondPts)
    t.position.set(x, H(x, z) - 0.2, z)
    scene.add(t)
    t.updateMatrixWorld(true)
    for (const f of t.userData.fronds()) { const w = V(f.x, f.y, f.z).applyMatrix4(t.matrixWorld); frondPts.push({ ...f, x: w.x, y: w.y, z: w.z }) }
  }
  let fi = 0
  const fronds = new Grass(frondPts.length, () => frondPts[fi++] ?? null, 9)
  fronds.mat.uniforms.uWind.value = 0.25
  gr.overlay.add(fronds.mesh)
  const grass = new Grass(lite ? 22000 : 52000, (r) => {
    const z = START_Z + 8 - r() * (START_Z + 8 - GATE_Z + 2)
    const x = pathX(z) + (r() - 0.5) * 34
    const dx = Math.abs(x - pathX(z))
    if (dx < 1.25 && r() < 0.9) return null // le sentier reste dégagé
    const y = H(x, z)
    if (y < -0.3) return null // pas d'herbe sous l'eau
    const reed = y < -0.05 || dx > 9
    const k = 0.5 + r() * 0.5
    return reed
      ? { x, y, z, h: 0.5 + r() * 0.8, tint: new THREE.Color(0.36 * k, 0.4 * k, 0.24 * k) }
      : { x, y, z, h: 0.12 + r() * 0.3, tint: new THREE.Color(0.24 * k, 0.42 * k, 0.28 * k) }
  })
  gr.overlay.add(grass.mesh)

  // --- torches le long du sentier ---
  const torches: { flame: THREE.Mesh; p: THREE.Vector3 }[] = []
  for (let z = START_Z - 5, k = 0; z > GATE_Z + 2; z -= 8.5, k++) {
    const side = k % 2 ? -1 : 1
    const x = pathX(z) + side * 1.9
    const t = makeTorch()
    t.group.position.set(x, H(x, z), z)
    scene.add(t.group)
    t.group.updateMatrixWorld(true)
    torches.push({ flame: t.flame, p: t.flame.getWorldPosition(V()).add(V(0, 0.15, 0)) })
  }

  // --- le feu de camp du départ : il éclaire le voyageur à l'accueil ---
  {
    const fx = pathX(START_Z) + 1.0, fz = START_Z - 1.5
    const fy = H(fx, fz)
    const fire = new THREE.Group()
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      const st = makeRock(0.16 + Math.random() * 0.05, 40 + i)
      st.position.set(Math.cos(a) * 0.45, 0.04, Math.sin(a) * 0.45)
      fire.add(st)
    }
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.7, 6), lit('bois'))
      log.rotation.set(Math.PI / 2 - 0.35, (i / 3) * Math.PI * 2, 0)
      log.position.y = 0.12
      fire.add(log)
    }
    // un cœur de braise, petit : le feu lui-même est fait de glyphes qui montent (couche fine)
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 8), lit('flamme', { emitBoost: 1.1 }))
    flame.position.y = 0.2
    fire.add(flame)
    fire.position.set(fx, fy, fz)
    scene.add(fire)
    fire.updateMatrixWorld(true)
    torches.unshift({ flame, p: V(fx, fy + 0.55, fz), camp: true } as any)
  }

  // --- stèles et pièces qui flottent au-dessus ---
  const stationObjs = STATIONS.map((s, i) => {
    const x = pathX(s.z) + s.side * 2.4
    const st = stele(i)
    st.position.set(x, H(x, s.z) - 0.05, s.z)
    st.rotation.y = -s.side * 0.5
    scene.add(st)
    // le symbole gravé, sur la face tournée vers le sentier
    const rc = PIECE_COL[s.piece].clone().multiplyScalar(1 / Math.max(PIECE_COL[s.piece].r, PIECE_COL[s.piece].g, PIECE_COL[s.piece].b))
    const rn = rune(s.piece, rc)
    rn.position.set(0, 1.35, 0.2)
    if (s.piece === 'lame') rn.rotation.z = -0.6 // la lame en biais : droite, elle se lisait comme une croix
    st.add(rn)
    const el = labelEl(s)
    host.appendChild(el)
    // la pièce attend au-dessus de la stèle, elle tourne lentement dans sa propre lumière
    const top = V(x, H(x, s.z) + 3.05, s.z)
    const item = replica(s.piece)
    item.position.copy(top)
    scene.add(item)
    return { s, stele: st, top, el, item, done: false, dwell: 0, level: 0, hk: 0 }
  })

  // les étapes, pour les lecteurs d'écran (le monde lui-même est décoratif)
  const sr = document.createElement('ol')
  sr.className = 'sr-only'
  sr.setAttribute('aria-label', 'Les étapes du voyage')
  sr.innerHTML = STATIONS.map((s) => `<li>${s.skill}, ${s.name} : ${s.line}</li>`).join('')
  host.parentElement?.appendChild(sr)

  // --- la porte de pierre et la salle ---
  {
    const gx = pathX(GATE_Z)
    for (const s of [-1, 1]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.2, 1.1, 4, 16, 4), lit('pierre', { grain: 0.9, grainScale: 4, patch: 0.4 }))
      pil.position.set(gx + s * 2.6, 3.1, GATE_Z)
      scene.add(pil)
    }
    // deux braseros au pied de la porte
    for (const sd of [-1, 1]) {
      const bx = gx + sd * 3.7, bz = GATE_Z + 1.6
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.2, 10), lit('pierre', { grain: 0.8, grainScale: 4 }))
      ped.position.set(bx, 0.6, bz)
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.25, 0.3, 14), lit('acier'))
      bowl.position.set(bx, 1.3, bz)
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 10), lit('flamme', { emitBoost: 1.2 }))
      fl.position.set(bx, 1.72, bz)
      scene.add(ped, bowl, fl)
      torches.push({ flame: fl, p: V(bx, 1.95, bz) })
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(7, 1.7, 1.3, 16, 4, 3), lit('pierre', { grain: 0.9, grainScale: 4 }))
    lintel.position.set(gx, 7.0, GATE_Z)
    scene.add(lintel)
    // le logo HD, en relief doré au milieu du linteau
    logoGeometry(3.2, 0.22, 96).then((g) => {
      if (!g) return
      const emb = new THREE.Mesh(g, lit('blason', { grain: 0.2 }))
      emb.position.set(gx, 7.0, GATE_Z + 0.76)
      scene.add(emb)
    })
    // salle : dalles, colonnes à base et chapiteau, braseros entre les colonnes, mur du fond percé d'une arche
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 40, 52, 80).rotateX(-Math.PI / 2), lit('dalle', { grain: 0.6, grainScale: 1.2, patch: 0.6 }))
    floor.position.set(gx, 0.02, HALL_Z)
    scene.add(floor)
    const colMat = lit('pierre', { grain: 0.8, grainScale: 4, patch: 0.3 })
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const z = HALL_Z + 9 - i * 6, x = gx + s * 7.2
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 7, 16, 6), colMat)
      shaft.position.set(x, 3.7, z)
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 1.5), colMat)
      base.position.set(x, 0.2, z)
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.5), colMat)
      cap.position.set(x, 7.4, z)
      scene.add(shaft, base, cap)
      if (i < 4) {
        // brasero : un pied de pierre, une coupe, une flamme ; il compte parmi les torches (lumière la plus proche)
        const bz = z - 3, bx = gx + s * 5.6
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.1, 10), colMat)
        ped.position.set(bx, 0.55, bz)
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.28, 14), lit('acier'))
        bowl.position.set(bx, 1.2, bz)
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 10), lit('flamme', { emitBoost: 1.2 }))
        fl.position.set(bx, 1.6, bz)
        scene.add(ped, bowl, fl)
        torches.push({ flame: fl, p: V(bx, 1.85, bz) })
      }
    }
    // le fond de la salle : un mur plus proche, percé d'une grande arche, deux braseros contre lui ; les cartes
    // se lisent devant un lieu, pas devant le vide
    const wz = HALL_Z - 13
    for (const sd of [-1, 1]) {
      const pan = new THREE.Mesh(new THREE.BoxGeometry(9, 12, 1.2, 18, 24, 1), lit('pierre', { grain: 0.9, grainScale: 2, patch: 0.5 }))
      pan.position.set(gx + sd * 7.5, 6, wz)
      scene.add(pan)
    }
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(6, 4.4, 1.2, 12, 8, 1), lit('pierre', { grain: 0.9, grainScale: 2 }))
    archTop.position.set(gx, 9.8, wz)
    scene.add(archTop)
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 8, 40, Math.PI), lit('pierre', { grain: 0.8, grainScale: 3 }))
    arch.position.set(gx, 7.6, wz + 0.7)
    scene.add(arch)
    // par l'arche, le ciel du matin au-dessus d'une ligne d'arbres lointaine, prise dans la brume
    for (let i = 0; i < 12; i++) {
      const tr = makeRock(2.6 + R() * 2.2, 70 + i, 'feuillage')
      tr.scale.set(1.5, 0.75 + R() * 0.5, 1.1)
      tr.position.set(gx - 44 + i * 8 + (R() - 0.5) * 4, 0.6 + R() * 1.4, wz - 36 - R() * 14)
      scene.add(tr)
    }
    for (const sd of [-1, 1]) {
      const bx = gx + sd * 4.2, bz = wz + 1.6
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.4, 10), lit('pierre', { grain: 0.8, grainScale: 4 }))
      ped.position.set(bx, 0.7, bz)
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.28, 0.32, 14), lit('acier'))
      bowl.position.set(bx, 1.5, bz)
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 10), lit('flamme', { emitBoost: 1.2 }))
      fl.position.set(bx, 1.75, bz)
      scene.add(ped, bowl, fl)
      torches.push({ flame: fl, p: V(bx, 1.95, bz), wall: true } as any)
    }
  }
  // --- ciel : la lune et le soleil sont dessinés par le moteur, dans les cases du ciel (renderer.ts) ---

  // --- le voyageur ---
  let hero: Hero | null = null
  Hero.load(new URL('./models/voyageur.json', document.baseURI).href, 0).then((h) => {
    hero = h
    h.addTo(scene, gr.overlay)
    h.root.position.set(pathX(START_Z), H(pathX(START_Z), START_Z), START_Z)
    h.root.rotation.y = Math.PI // il regarde le sentier (vers -z)
    // l'emblème de la cape : le logo HD
    logoGeometry(0.26, 0.02, 56).then((g) => { if (g) h.emblem.geometry = g })
    // il apparaît dans une gerbe de glyphes (le modèle arrive après le décor)
    if (!reduced) for (let i = 0; i < 90; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.3 + Math.random() * 0.6, y = Math.random() * 1.9
      const p = h.root.position
      sparks.emit(p.x + Math.cos(a) * r, p.y + y, p.z + Math.sin(a) * r, -Math.cos(a) * 0.5, 0.2 + Math.random() * 0.4, -Math.sin(a) * 0.5, 0.6 + Math.random() * 0.5, '.:*+%'[Math.floor(Math.random() * 5)], new THREE.Color(0.9, 0.95, 1.2), 0.14)
    }
  })

  // --- particules : braises, lucioles, éclats des pièces ---
  const sparks = new Sparks(lite ? 900 : 1800)
  gr.overlay.add(sparks.points)
  const FIRE = "^*'.`"
  const fireC = [new THREE.Color(2.2, 0.9, 0.25), new THREE.Color(2.4, 1.5, 0.5), new THREE.Color(1.6, 0.45, 0.12)]

  // --- état ---
  const S: WorldState = { open: 0, leave: 0, dive: 0, u: 0, dash: 0, tint: '#6f6c66', tintK: 0 }
  let paused = false
  let w = innerWidth, h = innerHeight
  const resize = () => {
    w = innerWidth; h = innerHeight
    gr.p.cell = innerWidth < 760 ? 10 : 12
    gr.setSize(w, h); gr.regrid()
    sparks.px = h * gr.renderer.getPixelRatio() * 0.9
  }
  addEventListener('resize', resize)
  resize()

  const pointer = { x: 0, y: 0 }
  addEventListener('pointermove', (e) => { pointer.x = (e.clientX / w) * 2 - 1; pointer.y = (e.clientY / h) * 2 - 1 }, { passive: true })

  const clock = new THREE.Clock()
  let t = 0, heroZ = START_Z, heroYaw = Math.PI, acc = 0
  const cam = V(), look = V(), camS = V(), lookS = V()
  let first = true
  let flashT = -9
  const flashCol = new THREE.Color()
  const SUNLIGHT = new THREE.Color('#ffc78a')
  const fillCol = new THREE.Color(), FILL_NIGHT = new THREE.Color('#a9bcff'), FILL_DAY = new THREE.Color('#ffe6c4')
  let snakeLeft = false
  let tDawnS = 0
  const rootStyle = document.documentElement.style
  let viewShift = 0
  const tmp = V(), proj = V()

  // hors de l'écran (sections du bas, page projet), le monde ne se dessine plus
  let onScreen = true
  // hors de la scène, le menu et le reste de la page retrouvent la nuit
  new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; if (!onScreen) document.documentElement.style.setProperty('--aube', '0') }).observe(host)
  // qualité adaptative : si les images prennent trop de temps, on allège (échantillons, densité de pixels)
  let slow = 0, level = 0
  const degrade = () => {
    level++
    if (level === 1) { gr.p.ss = 1; gr.regrid() }
    else if (level === 2) { gr.renderer.setPixelRatio(1); resize() }
    else if (level === 3) { bloomCap = 0.55; grass.mesh.visible = !lite }
  }

  function frame() {
    requestAnimationFrame(frame)
    if (paused || document.hidden || !onScreen) { clock.getDelta(); return }
    const raw = clock.getDelta()
    const dt = Math.min(raw, 1 / 20)
    t += dt
    if (t > 2 && level < 3) { slow = raw > 1 / 38 ? slow + 1 : Math.max(0, slow - 1); if (slow > 90) { slow = 0; degrade() } }
    const open = sss(S.open), leave = sss(S.leave), d = clamp(S.dive)
    // le jour monte avec le voyage : un peu au départ, une marche à chaque pièce ramassée, le reste à la porte
    const equip = stationObjs.reduce((a, o) => a + o.level, 0) / stationObjs.length
    const tDawn = clamp(0.08 * leave + 0.64 * Math.max(equip, sss(d / 0.85) * 0.85) + 0.28 * sss((d - 0.84) / 0.16))
    tDawnS += (tDawn - tDawnS) * Math.min(1, dt * (reduced ? 20 : 1.6))

    // --- le voyageur suit le scroll, à son pas (il ne téléporte pas : il marche ou court pour rattraper) ---
    const targetZ = heroZAt(d)
    const gap = targetZ - heroZ
    const maxV = reduced ? 40 : 4.2 + Math.abs(targetZ - heroZ) * 1.6 // il court pour rattraper un scroll rapide
    const step = clamp(gap, -maxV * dt, maxV * dt)
    heroZ += Math.abs(gap) < 0.002 ? gap : step
    const speed = Math.abs(step) / Math.max(dt, 1e-4)
    if (hero) {
      const hx = pathX(heroZ)
      hero.root.position.set(hx, H(hx, heroZ), heroZ)
      // marche : la vitesse réelle règle l'animation ; à l'arrêt devant une stèle, il se tourne vers elle
      const wk = reduced ? 0 : clamp(speed / 1.4)
      hero.walk += (wk - hero.walk) * Math.min(1, dt * 6)
      const dir = Math.sign(gap) || -1
      const ahead = heroZ + dir * 0.5
      let yaw = Math.atan2(pathX(ahead) - hx, ahead - heroZ)
      const near = stationObjs.find((o) => Math.abs(heroZ - (o.s.z + 1.4)) < 0.6)
      if (near && hero.walk < 0.25) yaw = Math.atan2(near.stele.position.x - hx, near.stele.position.z - heroZ)
      if (d < 0.01) yaw = Math.PI // à l'accueil, il regarde le chemin
      let dy = yaw - heroYaw
      dy = Math.atan2(Math.sin(dy), Math.cos(dy))
      heroYaw += dy * Math.min(1, dt * 5)
      hero.root.rotation.y = heroYaw
      hero.speed = 1.3
      // l'arrêt à la stèle : il arrive, se tourne vers elle, ramasse la pièce qui vole jusqu'à lui.
      // Une stèle dépassée laisse sa pièce équipée ; on remonte avant elle, la pièce repart.
      for (const o of stationObjs) {
        const hold = o.s.z + 1.4
        const atStop = Math.abs(heroZ - hold) < 0.35 && speed < 0.4
        o.dwell = atStop ? o.dwell + dt : 0
        const passed = heroZ < hold - 0.6
        const before = heroZ > hold + 1.2
        if (!o.done && (o.dwell > 0.45 || passed)) {
          o.done = true
          if (!reduced && !passed) { hero.gesture('PickUp_Table', 0.35); flashT = t; flashCol.copy(PIECE_COL[o.s.piece]) }
          if (!reduced) for (let i = 0; i < 45; i++) {
            const a = Math.random() * Math.PI * 2, r = Math.random() * 0.5
            const g = PIECE_GLYPH[o.s.piece]
            const dst = hero.root.position.clone().add(V(0, 1.2, 0))
            const src = o.top.clone().add(V(Math.cos(a) * r, (Math.random() - 0.5) * 0.4, Math.sin(a) * r))
            const v = dst.sub(src).multiplyScalar(1 / (0.6 + Math.random() * 0.4))
            sparks.emit(src.x, src.y, src.z, v.x, v.y, v.z, 0.65 + Math.random() * 0.3, g[Math.floor(Math.random() * g.length)], PIECE_COL[o.s.piece], 0.2 + Math.random() * 0.12)
          }
        } else if (o.done && before) o.done = false
        // le moment de l'arrêt (0..1) : il cadre la caméra et fait apparaître l'étiquette
        const nearStop = Math.abs(heroZ - hold) < 1.0 && speed < 0.9 ? 1 : 0
        o.hk += (nearStop - o.hk) * Math.min(1, dt * (nearStop ? 2.2 : 3.5))
        // la pièce se forme sur lui pendant que les éclats arrivent
        o.level += ((o.done ? 1 : 0) - o.level) * Math.min(1, dt * (reduced ? 20 : 2.6))
        // à la porte, le serpent quitte l'épaule du voyageur : il devient le guide du reste du site (mascot.ts)
        if (o.s.piece === 'serpent') {
          const gone = sss((d - 0.9) / 0.03)
          if (gone > 0.5 && !snakeLeft) {
            snakeLeft = true
            const sn = hero.pieces.serpent[0]
            if (!reduced && sn && o.level > 0.5) {
              const p0 = sn.getWorldPosition(V())
              for (let i = 0; i < 40; i++) sparks.emit(p0.x, p0.y, p0.z, (Math.random() - 0.5) * 1.2, 1.2 + Math.random() * 1.6, 1.4 + Math.random(), 0.8 + Math.random() * 0.4, 'vVA<>'[Math.floor(Math.random() * 5)], PIECE_COL.serpent, 0.18)
            }
          } else if (gone < 0.5) snakeLeft = false
          hero.equip('serpent', o.level * (1 - gone))
        } else hero.equip(o.s.piece, o.level)
      }
      hero.update(dt)
      grass.mat.uniforms.uPush.value.copy(hero.root.position)
    }

    // --- caméra : elle tourne autour du voyageur, du portrait de face (accueil) à la vue de jeu (derrière, en hauteur) ---
    const hp = hero ? hero.root.position : V(pathX(START_Z), 0, START_Z)
    const nw = narrow()
    // la caméra ne quitte vraiment le portrait qu'une fois le titre parti (sinon le voyageur glisse sous le nom)
    const k = sss(clamp(open * 0.1 + leave * 0.9))
    // angle autour du voyageur, mesuré depuis +z (derrière lui quand il regarde le sentier)
    const az = mix(Math.PI - 0.42, nw ? 0.1 : 0.32, k)
    const dist = mix(nw ? 6.4 : 5.2, nw ? 5.6 : 4.4, k)
    const camH = mix(1.25, nw ? 3.0 : 2.3, k)
    cam.set(hp.x + Math.sin(az) * dist, hp.y + camH, hp.z + Math.cos(az) * dist)
    // derrière l'épaule : on regarde loin devant, le sentier s'enfonce vers la lune
    // sur mobile, le voyageur se tient plus bas, entre le titre et l'accroche
    // sur mobile, on regarde moins loin : le voyageur reste au centre de l'écran, pas au bord
    look.set(hp.x - (nw ? 0 : 0.3) * k, hp.y + mix(nw ? 1.75 : 1.0, nw ? 1.0 : 1.25, k), hp.z - (nw ? 2.2 : 5) * k)
    // à l'accueil, le voyageur passe dans le tiers droit (le titre occupe la gauche)
    viewShift = mix(nw ? 0 : -0.2, 0, sss(leave))
    // l'arrêt : la caméra se rapproche et cadre le voyageur avec la stèle (de l'autre côté du sentier)
    const stop = stationObjs.reduce((b, o) => (o.hk > b.hk ? o : b), stationObjs[0])
    if (stop.hk > 0.001 && hero) {
      const sp = stop.stele.position, sd = stop.s.side
      // chaque arrêt a son plan : contre-plongée sur la lanterne, plongée sur les bottes, profil pour la lame,
      // plan large pour la cape (le vent), gros plan sur l'épaule pour le serpent
      const SHOT = [[-1.2, 1.15, 3.0, 1.3], [-1.0, 2.7, 3.0, 0.7], [0.9, 1.35, 3.6, 1.3], [0.5, 1.9, 4.2, 1.2], [-0.8, 1.75, 2.1, 1.45]][STATIONS.indexOf(stop.s)]
      const mx = nw ? 0.42 : 0.5
      const mid = V(hp.x + (sp.x - hp.x) * mx, hp.y + SHOT[3], hp.z + (sp.z - hp.z) * mx)
      const stopCam = V(hp.x + sd * SHOT[0] * (nw ? 0.5 : 1), hp.y + SHOT[1] + (nw ? 0.6 : 0), hp.z + SHOT[2] * (nw ? 1.9 : 1)) // en portrait, on recule : la stèle reste dans le cadre
      const kk = sss(stop.hk) * (1 - sss((d - 0.86) / 0.04))
      cam.lerp(stopCam, kk)
      look.lerp(mid, kk)
    }
    // la porte : la caméra lève les yeux vers le linteau et le logo, puis passe sous l'arche et entre dans la salle
    const gx = pathX(GATE_Z)
    const gate = sss((d - 0.88) / 0.05)
    if (gate > 0) {
      cam.lerp(V(gx + 0.6, 2.4, GATE_Z + (nw ? 18 : 12.5)), gate)
      look.lerp(V(gx, 5.9, GATE_Z), gate)
    }
    const hall = sss((d - 0.93) / 0.07)
    if (hall > 0) {
      cam.lerp(V(gx, 2.6, HALL_Z + 9.5), hall)
      look.lerp(V(gx, 2.2, HALL_Z - 6), hall)
    }
    cam.z -= sss(S.dash) * 8
    cam.x += pointer.x * 0.25 * (1 - hall)
    cam.y -= pointer.y * 0.15 * (1 - hall)
    if (first) { camS.copy(cam); lookS.copy(look); first = false }
    const ks = Math.min(1, dt * 4)
    camS.lerp(cam, ks); lookS.lerp(look, ks)
    camera.position.copy(camS)
    camera.lookAt(lookS)
    camera.fov = mix(30, 36, k) + sss(S.dash) * 24
    if (Math.abs(viewShift) > 0.001) camera.setViewOffset(w, h, viewShift * w, 0, w, h)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    applyLights(tDawnS, hall)
    rootStyle.setProperty('--aube', tDawnS.toFixed(3))

    // --- lumières : la lanterne (0), les torches les plus proches (1..6), la pièce qui attend (7) ---
    const near = torches.map((o, i) => ({ i, d: o.p.distanceToSquared(camS) })).sort((a, b) => a.d - b.d).slice(0, 5)
    near.forEach((n, j) => {
      const o = torches[n.i]
      const fl = reduced ? 0.9 : 0.85 + Math.sin(t * 11 + n.i * 3) * 0.08 + Math.sin(t * 23 + n.i) * 0.06
      const camp = (o as any).camp
      // au jour, les flammes comptent moins : la lumière vient du ciel
      setPoint(1 + j, o.p, camp ? 7 : 5.5, '#ff9a3c', (camp ? 2.6 : 2.0) * fl * (1 - 0.3 * tDawnS))
      o.flame.scale.set(1, fl * 1.1, 1)
    })
    for (const o of stationObjs) {
      o.item.visible = !o.done
      o.item.rotation.y = t * 0.6
      o.item.position.y = o.top.y + Math.sin(t * 1.4 + o.s.z) * 0.08
    }
    // une lumière froide accompagne le voyageur (au-dessus, côté caméra) : il reste lisible dans la nuit
    // à mi-hauteur : le buste et les jambes ; à la prise d'une pièce, un éclair de sa couleur l'enveloppe
    const fk = reduced ? 0 : Math.max(0, 1 - (t - flashT) / 1.4)
    const fill = fillCol.copy(FILL_NIGHT).lerp(FILL_DAY, tDawnS).lerp(flashCol, fk * 0.85)
    if (hall < 0.02) setPoint(6, V(hp.x + 0.5, hp.y + 1.3, hp.z + 1.5), 6 + fk * 2, fill, mix(1.5, 1.1, tDawnS) + fk * 1.3)
    // dans la salle, le voyageur est sorti du cadre : cette lumière devient le jour qui entre par l'arche du fond,
    // une nappe chaude sur les dalles derrière les cartes
    else setPoint(6, V(gx, 3.2, HALL_Z - 9), 24, SUNLIGHT, 1.7 * hall)
    // la prochaine pièce flotte au-dessus de sa stèle, dans sa lumière
    const next = stationObjs.find((o) => !o.done)
    if (next && gate < 0.01) {
      const c = PIECE_COL[next.s.piece]
      setPoint(7, next.top.clone().add(V(0, 0.9, 0.6)), 3.4, new THREE.Color(c.r / 2.4, c.g / 2.4, c.b / 2.4), 1.0 + Math.sin(t * 2) * 0.15)
      if (!reduced && Math.random() < 0.25) {
        const g = PIECE_GLYPH[next.s.piece], a = Math.random() * Math.PI * 2
        sparks.emit(next.top.x + Math.cos(a) * 0.35, next.top.y - 0.25 + Math.random() * 0.5, next.top.z + Math.sin(a) * 0.35, 0, 0.25, 0, 1.2, g[Math.floor(Math.random() * g.length)], c, 0.16)
      }
    } else {
      // toutes les pièces sont portées : la lumière éclaire le logo du linteau
      const gx2 = pathX(GATE_Z)
      setPoint(7, V(gx2, 6.4, GATE_Z + 2.0), 5, '#ffd28a', 0.9)
    }

    // --- braises, lucioles ---
    acc += dt
    while (acc > 1 / 60) {
      acc -= 1 / 60
      if (reduced) break
      for (const n of near.slice(0, 4)) {
        const p = torches[n.i].p
        if (Math.random() < 0.7) sparks.emit(p.x + (Math.random() - 0.5) * 0.15, p.y, p.z + (Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.25, 0.7 + Math.random() * 0.9, (Math.random() - 0.5) * 0.25, 0.5 + Math.random() * 0.8, FIRE[Math.floor(Math.random() * FIRE.length)], fireC[Math.floor(Math.random() * 3)], 0.15 + Math.random() * 0.1)
        // les flammes : des langues de glyphes, serrées à la base, qui montent en s'effilant (plus grandes au feu de camp)
        const camp = (torches[n.i] as any).camp
        for (let k = 0; k < (camp ? 3 : 2); k++) {
          const a = Math.random() * Math.PI * 2, r = Math.random() * (camp ? 0.22 : 0.09)
          sparks.emit(p.x + Math.cos(a) * r, p.y - (camp ? 0.4 : 0.12), p.z + Math.sin(a) * r, -Math.cos(a) * r * 0.6, (camp ? 0.9 : 0.6) + Math.random() * 0.6, -Math.sin(a) * r * 0.6, (camp ? 0.35 : 0.22) + Math.random() * 0.3, '^*\'/|'[Math.floor(Math.random() * 5)], fireC[Math.floor(Math.random() * 3)], (camp ? 0.2 : 0.14) + Math.random() * 0.1)
        }
      }
      if (Math.random() < 0.35) {
        const z = camS.z - 4 - Math.random() * 26, x = pathX(z) + (Math.random() - 0.5) * 22
        sparks.emit(x, H(x, z) + 0.3 + Math.random() * 1.4, z, (Math.random() - 0.5) * 0.2, 0.04, (Math.random() - 0.5) * 0.2, 3 + Math.random() * 3, Math.random() < 0.5 ? '.' : '*', new THREE.Color(0.8, 1.35, 0.4), 0.13)
      }
    }
    sparks.tick(dt)
    grass.update(t)
    fronds.update(t)

    // --- étiquettes : visibles quand le voyageur est à la stèle ---
    for (const o of stationObjs) {
      const vis = sss(o.hk) * (1 - gate)
      o.el.classList.toggle('on', vis > 0.6)
      o.el.style.opacity = vis.toFixed(3)
      o.el.style.visibility = vis < 0.01 ? 'hidden' : ''
      if (vis > 0.01) {
        // une place fixe à l'écran, du côté opposé au voyageur, dans le haut du cadre : jamais sur la stèle ni sur lui
        proj.copy(hp).add(tmp.set(0, 1.2, 0)).project(camera)
        const heroLeft = proj.x < 0
        const nwL = w < 760
        // en haut, au centre, comme un sous-titre de jeu : ni sur la stèle ni sur le voyageur, quel que soit le plan
        void heroLeft
        const sx = w / 2
        const sy = nwL ? h * 0.2 : Math.max(150, h * 0.19)
        const side = 0
        o.el.style.transform = `translate(${sx.toFixed(0)}px, ${sy.toFixed(0)}px) translate(${side > 0 ? '0' : side < 0 ? '-100%' : '-50%'}, -50%)`
        o.el.classList.toggle('mid', side === 0)
        o.el.classList.toggle('left', side < 0)
      }
    }

    gr.render()
  }
  frame()

  if (import.meta.env.DEV) (window as any).__journey = { scene, LIGHTS, camera, stationObjs, hz: () => heroZ }
  return {
    set: (s) => Object.assign(S, s),
    layout: () => {},
    pause: (b) => { paused = b },
    pulse: (x, y) => {
      if (reduced) return
      // un clic dans le décor : une gerbe de glyphes jaillit du sol à cet endroit
      const ray = new THREE.Raycaster()
      ray.setFromCamera(new THREE.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), camera)
      const hit = ray.intersectObject(ground.mesh)[0]
      if (!hit) return
      for (let i = 0; i < 40; i++) {
        const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 1.6
        sparks.emit(hit.point.x, hit.point.y + 0.05, hit.point.z, Math.cos(a) * s * 0.5, 1 + Math.random() * 2, Math.sin(a) * s * 0.5, 0.6 + Math.random() * 0.6, '.*o+'[Math.floor(Math.random() * 4)], new THREE.Color(0.9, 1.5, 0.5), 0.16)
      }
    },
  }
}
// pour les tests et l'atelier
export const JOURNEY = { STATIONS, heroZAt, MAX_PTS, WALK, HOLD }
