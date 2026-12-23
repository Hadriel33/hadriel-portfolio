// Le voyage (v6) : le monde de l'accueil, rendu par le moteur de glyphes (src/engine/).
// Un voyageur traverse le marais au couchant, sur une chaussée de dalles bordée de lumières. À chaque stèle, une compétence
// devient une pièce de son équipement : la lanterne (Data), les bottes (UX/UI), la lame (Tech), la cape (Marketing),
// le serpent (IA). Il marche au rythme du scroll : on arrête de défiler, il s'arrête ; on remonte, il fait demi-tour.
// Au bout, la porte de pierre, puis la salle des projets (les cartes sont dans le DOM, voir matrix.ts).
// Même interface que l'ancien monde (set, layout, pause, pulse) : main.ts n'a presque rien à changer.
import * as THREE from 'three'
import './journey.css'
import { GlyphRenderer, type SkyParams } from './engine/renderer'
import { LIGHTS, setPoint, lit, MAX_PTS } from './engine/lit'
import { makeGround, makeRock, makeTorch, Grass, Sparks, rng, fbm, logoGeometry } from './engine/props'
import { Hero, lantern, blade, snakeCoil, bootMesh, type Piece } from './engine/hero'
import { buildSanctuary, SANCT } from './sanctuaire'
import { FORD, buildFord, buildThorns, buildFolk, buildGate, Companion } from './histoire'
import { buildCauseway, buildLilies, pillar, DECK, WATER, type Plaza } from './chaussee'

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
  /** ce que le son a besoin de savoir (src/son.ts) */
  etat: () => { marche: number; feu: number; pieces: number; salle: number }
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
// une courbe ample, à peine : la route fuit loin devant et la porte reste au bout du regard
// sur la fin, elle se redresse : on arrive droit dans l'axe de la porte, et la baie de la salle se voit à travers
const curve = (z: number) => 1.15 * Math.sin(z * 0.052 + 0.4) + 0.9 * Math.sin(z * 0.021 + 1)
const GATE_X = curve(-74)
export const pathX = (z: number) => { const k = sss((-62 - z) / 16); return curve(z) * (1 - k) + GATE_X * k }
const START_Z = 3
// à l'accueil, il nous tourne le dos, à peine tourné vers son feu : il regarde le couchant et, au bout du sentier, la porte
// Le départ : il est assis au bord du feu, de trois quarts vers nous, comme à la fin du voyage (campfire.ts). Au scroll il
// se lève (de SEAT à STAND) et part vers le nord, dans le noir.
const FACE = V(-0.88, 0, 0.475).normalize()
const STAND = V(pathX(START_Z), 0, START_Z), SEAT = STAND.clone().addScaledVector(FACE, -0.3), CAMP = SEAT.clone().add(V(-1.0, 0, 0.2))
const HOME_YAW = Math.atan2(FACE.x, FACE.z)
const GATE_Z = -96
const HALL_Z = -112

type Station = { piece: Piece; etape: string; skill: string; name: string; block: string; line: string; z: number; side: number }
// Cinq arrêts : les étapes d'un produit, dans l'ordre. Chaque page projet refait la même route, avec les mêmes mots
// (src/recits.ts, ETAPES). `block` : ce qui bloque la route ; `line` : comment je m'y prends, et
// un fait vrai (docs/SOURCES.md, « Arrêts »). Aucun chiffre ici : ils sont dans les projets.
const STATIONS: Station[] = [
  { piece: 'lanterne', etape: 'Comprendre', skill: 'Data', name: 'la lanterne', block: 'La route est dans le noir.', line: 'Sur Écho, les chiffres ont contredit ma première analyse. Je l’ai jetée et j’ai recommencé.', z: -13, side: 1 },
  { piece: 'bottes', etape: 'Concevoir', skill: 'UX/UI', name: 'les bottes', block: 'La route s’arrête dans l’eau.', line: 'Chez Rhinov, j’écris ce que chaque écran doit faire, et dans quel cas. Puis je vérifie qu’il le fait.', z: -30, side: -1 },
  { piece: 'lame', etape: 'Construire', skill: 'Tech', name: 'la lame', block: 'Des ronces barrent le passage.', line: 'Dans mon jeu de padel, un serveur arbitre chaque point, pour bloquer la triche.', z: -47, side: 1 },
  { piece: 'cape', etape: 'Lancer', skill: 'Marketing', name: 'la cape', block: 'La route est prête, mais vide.', line: 'Sur Padel Snipe, des gens s’inscrivaient sans jamais voir le produit marcher. Je leur offre un premier essai.', z: -64, side: -1 },
  { piece: 'serpent', etape: 'Améliorer', skill: 'IA', name: 'le serpent', block: 'La porte est fermée.', line: 'Chaque nouvelle version d’Écho repasse le même examen. Une fois, la note a baissé : cette version n’est jamais sortie.', z: -81, side: 1 },
]

// les glyphes et la couleur de chaque pièce (éclats, lumière, symbole gravé)
const PIECE_GLYPH: Record<Piece, string> = { lanterne: '*~^', bottes: '=-:', lame: '@%/', cape: '(%&', serpent: 'vVA' }
const PIECE_COL: Record<Piece, THREE.Color> = {
  lanterne: new THREE.Color(1.5, 0.9, 0.3), bottes: new THREE.Color(1.0, 0.7, 0.45), lame: new THREE.Color(0.95, 1.15, 0.45),
  cape: new THREE.Color(1.3, 0.3, 1.1), serpent: new THREE.Color(0.4, 1.2, 0.5),
}

// Le voyage en « temps de scroll » (dive 0..1) : marche, halte à chaque stèle, marche, ... puis la porte.
const WALK = 0.105, HOLD = 0.062
function heroZAt(d: number) {
  let t = d, z = START_Z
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
export function replica(p: Piece): THREE.Object3D {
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
  el.innerHTML = `<span class="st-block">${s.block}</span><span class="st-skill">${s.etape}</span><span class="st-dom">${s.skill}</span><span class="st-line">${s.line}</span>`
  el.style.opacity = '0'
  return el
}

/** Le moteur a-t-il ce qu'il lui faut (WebGL 2) ? Sinon, le voyage passe en version texte (voir `textJourney`).
 *  La réponse ne change pas pendant la visite : on la garde. Le voyage la donne en créant son propre contexte (pas
 *  de contexte d'essai jeté aussitôt : sur un téléphone, chacun coûte une longue tâche au chargement). */
let can3D: boolean | null = null
export function canRender3D() {
  if (can3D !== null) return can3D
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2')
    can3D = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch { can3D = false }
  return can3D
}
const NO_GL = new Error('webgl2 indisponible')

/** Le voyage sans 3D : la même histoire, en texte. Un ciel de nuit en dégradé, puis les cinq étapes, une à la fois,
 *  au rythme du scroll (le même découpage que la marche du voyageur). Rien ne casse ailleurs : les cartes ont leurs
 *  scènes 2D, le CV se passe du portrait. */
function textJourney(host: HTMLElement): WorldAPI {
  host.classList.add('jfb')
  const box = document.createElement('div')
  box.className = 'jfb-steps'
  box.innerHTML = `<p class="jfb-k">Le voyage</p>` + STATIONS.map((s, i) =>
    `<div class="jfb-step" data-i="${i}"><span class="st-block">${s.block}</span><span class="st-skill">${s.etape}</span><span class="st-dom">${s.skill}</span><span class="st-line">${s.line}</span></div>`).join('')
  host.appendChild(box)
  const steps = [...box.querySelectorAll<HTMLElement>('.jfb-step')]
  return {
    etat: () => ({ marche: 0, feu: 0, pieces: 0, salle: 0 }),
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
  if (can3D === false || typeof WebGL2RenderingContext === 'undefined') return textJourney(host)
  try { return initWorld3D(host) } catch (e) {
    if (e === NO_GL) can3D = false
    else console.error(e)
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
  // le contexte, demandé avec les attributs que three.js demandera ensuite (il reprend celui-ci) : s'il n'y en a pas,
  // le voyage passe en texte, sans erreur
  if (!canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })) throw NO_GL
  can3D = true
  host.appendChild(canvas)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 260)
  // L'heure bleue : le soleil vient de passer sous l'horizon, devant le voyageur, un peu à droite du sentier.
  // Le ciel va du bleu profond (en haut) au violet puis à la braise (sur l'horizon, côté couchant) ; de l'autre
  // côté, l'ombre de la Terre, sa bande rose et la pleine lune qui se lève. Le décor lointain se fond dans le ciel, le proche s'y découpe.
  const SUN = V(0.5, -0.05, -0.86).normalize()
  const C = (h: string) => new THREE.Color(h)
  const sky: SkyParams = {
    zenith: C('#0e1b4d'), upper: C('#2b2c72'), low: C('#6b3d7e'), ember: C('#e2733c'), glow: C('#d9662e'),
    shadow: C('#2f3762'), belt: C('#9c5a86'), ground: C('#0d0b18'),
    sunDir: SUN.clone(), moonDir: V(-0.267, 0.03, 0.963).normalize(), silhouette: C('#0d0c1c'),
    backdrop: 0.5, glyphs: 1.35, clouds: 1, stars: 1, fogNear: 18, fogFar: 74, far: 200, time: 0,
  }
  const gr = new GlyphRenderer(canvas, scene, camera, { cell: 7, ss: 1, bloom: 0.75, fill: 0.1, refl: true, sky })
  // la grille de glyphes fixe la finesse : au-delà de 1,5 pixel physique par pixel CSS, le gain ne se voit pas
  gr.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  // la lumière du voyage ; réappliquée à chaque image (la fiche du CV et les dioramas ont leur propre lumière sur
  // les mêmes uniformes) : une lumière rasante chaude venue du couchant, un appoint froid venu du ciel opposé,
  // un contre-jour qui brille quand on regarde vers le couchant
  const KEY = V(SUN.x, 0.3, SUN.z).normalize()
  const applyLights = () => {
    LIGHTS.uFog.value.set(sky.fogNear, sky.fogFar)
    LIGHTS.uFar.value = sky.far
    LIGHTS.uMoonDir.value.copy(KEY)
    LIGHTS.uMoonCol.value.setRGB(0.6, 0.34, 0.19)
    LIGHTS.uAmb.value.setRGB(0.03, 0.03, 0.055)
    LIGHTS.uFillDir.value.set(-0.55, 0.6, 0.6).normalize()
    LIGHTS.uFillCol.value.setRGB(0.1, 0.14, 0.32)
    LIGHTS.uRim.value = 0.7
    LIGHTS.uRimSun.value = 1
    LIGHTS.uFogCol.value.setRGB(0.05, 0.045, 0.13)
    LIGHTS.uFogSun.value.setRGB(0.42, 0.15, 0.1)
    LIGHTS.uFogSunK.value = 1
  }
  // Le couchant grandit avec chaque pièce portée : à l'accueil, le ciel violet où la lune se lève (inchangé) ;
  // à chaque stèle, la braise de l'horizon s'avive un peu ; derrière la porte, tout le couchant est en feu.
  // `dusk` (0..1) suit les pièces portées (leur niveau, déjà lissé) et le passage de la porte. Rien n'est alloué
  // par image : on mélange des couleurs préparées ici.
  const DUSK = {
    ember: [sky.ember.clone(), C('#ff5a1f')], glow: [sky.glow.clone(), C('#ff7326').multiplyScalar(1.25)],
    low: [sky.low.clone(), C('#8e3a6c')], belt: [sky.belt.clone(), C('#c4607a')], upper: [sky.upper.clone(), C('#33297a')],
    key: [new THREE.Color(0.6, 0.34, 0.19), new THREE.Color(0.82, 0.4, 0.16)],
    fogSun: [new THREE.Color(0.42, 0.15, 0.1), new THREE.Color(0.66, 0.2, 0.08)],
  } as const
  const SUN_FIRE = V(SUN.x, -0.012, SUN.z).normalize() // le soleil remonte à fleur d'horizon : la lueur s'étale
  let dusk = 0
  const applyDusk = (k: number, inHall: number) => {
    sky.ember.lerpColors(DUSK.ember[0], DUSK.ember[1], k)
    sky.glow.lerpColors(DUSK.glow[0], DUSK.glow[1], k)
    sky.low.lerpColors(DUSK.low[0], DUSK.low[1], k)
    sky.belt.lerpColors(DUSK.belt[0], DUSK.belt[1], k)
    sky.upper.lerpColors(DUSK.upper[0], DUSK.upper[1], k)
    sky.sunDir.lerpVectors(SUN, SUN_FIRE, k)
    LIGHTS.uMoonCol.value.lerpColors(DUSK.key[0], DUSK.key[1], k)
    LIGHTS.uFogSun.value.lerpColors(DUSK.fogSun[0], DUSK.fogSun[1], k)
    // dans le sanctuaire, la roche coupe le couchant et l'appui du ciel : il fait chaud dedans (les braseros),
    // froid dehors (le ciel par la baie) ; quelques étoiles de plus dans la baie
    LIGHTS.uMoonCol.value.multiplyScalar(1 - 0.5 * inHall)
    LIGHTS.uFillCol.value.multiplyScalar(1 - 0.75 * inHall)
    // par la baie, on ne voit qu'une tranche du ciel : on l'étire en hauteur (la braise en bas, le violet et ses
    // étoiles en haut) et la lueur du soleil se resserre, sinon toute la baie virerait au rose uni
    sky.stretch = 1 + inHall * 4.5
    sky.pivot = 0.095
    sky.glow.multiplyScalar(1 - 0.65 * inHall)
    sky.stars = 1 + inHall * 7
  }

  // La nuit du départ : rien que le feu, et des étoiles. La lanterne fait venir l'aube, et la route se découvre. C'est la
  // nuit du feu de la fin (campfire.ts, mêmes couleurs) : le site commence et finit au même endroit. Idée d'Hadriel, 22 déc.
  const NUIT = {
    sky: { zenith: C('#0b0a1a'), upper: C('#0b0a1a'), low: C('#110f27'), ember: C('#15112c'), glow: C('#000000'), shadow: C('#0e0c22'), belt: C('#100e25'), ground: C('#0b0a1a'), silhouette: C('#0b0a1a') },
    key: new THREE.Color(0.07, 0.09, 0.19), amb: new THREE.Color(0.016, 0.016, 0.036), fill: new THREE.Color(0.03, 0.04, 0.09), fog: new THREE.Color(0.012, 0.01, 0.03), fogSun: new THREE.Color(0.012, 0.01, 0.03),
  }
  const JOUR = { zenith: sky.zenith.clone(), shadow: sky.shadow.clone(), ground: sky.ground.clone(), silhouette: sky.silhouette.clone() }
  const applyNight = (n: number) => {
    sky.zenith.copy(JOUR.zenith); sky.shadow.copy(JOUR.shadow); sky.ground.copy(JOUR.ground); sky.silhouette.copy(JOUR.silhouette)
    sky.backdrop = mix(0.5, 1, n); sky.clouds = mix(1, 0.2, n)
    if (n < 0.002) return
    for (const k of Object.keys(NUIT.sky) as (keyof typeof NUIT.sky)[]) sky[k].lerp(NUIT.sky[k], n)
    sky.stars = mix(sky.stars, 3.2, n)
    LIGHTS.uMoonCol.value.lerp(NUIT.key, n); LIGHTS.uAmb.value.lerp(NUIT.amb, n); LIGHTS.uFillCol.value.lerp(NUIT.fill, n)
    LIGHTS.uFogCol.value.lerp(NUIT.fog, n); LIGHTS.uFogSun.value.lerp(NUIT.fogSun, n)
  }

  // La mise en route se fait en petites tâches, sous l'écran de chargement : le sol, le sentier, le feu de camp, les
  // crêtes, puis les shaders (compilés en trois fois), puis la première image ; le reste du décor suit (voir `jobs`).
  const boot: (() => void)[] = []

  type Torch = { flame: THREE.Mesh | null; p: THREE.Vector3; camp?: boolean; road?: boolean; folk?: { k: number } }
  const torches: Torch[] = []
  // --- l'eau, la chaussée, les îlots ---
  // La route est plate, à 35 cm au-dessus de l'eau ; tout le reste est de l'eau, d'où sortent quelques îlots bas.
  const PLAZAS: Plaza[] = [
    { x: pathX(START_Z), z: START_Z, r: 3.3 },
    ...STATIONS.map((s) => ({ x: pathX(s.z) + s.side * 2.05, z: s.z, r: 1.75 })),
    { x: pathX(GATE_Z + 2), z: GATE_Z + 2.4, r: 5.6 },
  ]
  let ground: ReturnType<typeof makeGround> | null = null
  const H = (x: number, z: number) => {
    const dx = Math.abs(x - pathX(z))
    if (dx < 1.45) return DECK
    for (const p of PLAZAS) if (Math.hypot(x - p.x, z - p.z) < p.r) return DECK
    // des îlots : rares, bas, jamais contre la route
    const n = fbm(x * 0.085 + 7, 0, z * 0.085, 3) - 0.1
    return -1.1 + clamp(n * 5) * 1.15 * clamp((dx - 3.6) / 2.5) + fbm(x * 0.5, 3, z * 0.5, 2) * 0.12
  }
  boot.push(() => { ground = makeGround(110, 170, lite ? 110 : 170, 0.5); ground.mesh.position.z = -55 })
  boot.push(() => {
    const p = ground!.mesh.geometry.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i) - 55, y = H(x, z)
      p.setY(i, y === DECK ? -1.1 : y)
    }
    ground!.mesh.geometry.computeVertexNormals()
    scene.add(ground!.mesh)
  })
  // l'eau s'étend jusqu'à l'horizon : un miroir (voir REFL_F dans renderer.ts), le couchant y descend jusqu'à nos pieds
  const water = new THREE.Mesh(new THREE.PlaneGeometry(700, 700, 1, 1).rotateX(-Math.PI / 2), lit('eau', { grain: 0.1, grainScale: 1.5 }))
  water.position.set(0, WATER, -55)
  scene.add(water)
  let deck: THREE.Object3D | null = null
  // l'histoire (histoire.ts) : ce qui bloque à chaque arrêt, et ce que la pièce débloque
  let ford: ReturnType<typeof buildFord> | null = null, thorns: ReturnType<typeof buildThorns> | null = null, folk: ReturnType<typeof buildFolk> | null = null, grille: ReturnType<typeof buildGate> | null = null
  const snake = new Companion(pathX)
  scene.add(snake.root)
  let rise = 0, night = 1 // il se lève (0 assis, 1 debout) ; la nuit, jusqu'à la lanterne
  let wave = 0, crowd = 0, snakeZ = 0, snakeOff = 0.8 // la lumière qui court sur la route, les gens qui arrivent, le serpent
  // les bornes : éteintes la nuit, même au bord du feu ; la lanterne les rallume, des plus proches aux plus lointaines
  const lampFront = () => mix(mix(STATIONS[0].z + 1.5, START_Z + 12, sss(night)), GATE_Z - 4, wave)
  boot.push(() => {
    const cw = buildCauseway(pathX, START_Z + 11, GATE_Z + 4, PLAZAS, FORD)
    deck = cw.group
    scene.add(cw.group)
    ford = buildFord(pathX, scene); thorns = buildThorns(pathX, scene);  grille = buildGate(pathX(GATE_Z), GATE_Z - 0.5, SANCT.door.hw, SANCT.door.spring, scene)
  })

  // --- le décor se construit par morceaux, après la première image ---
  // Rochers, saules, herbe, torches, stèles, porte et salle : une centaine de petits travaux, passés quelques-uns à la
  // fois entre les images (10 ms par tâche) au lieu d'un seul bloc au chargement. L'accueil (le sol, le feu de camp,
  // le voyageur, le ciel) se dessine d'abord ; le reste arrive du plus proche au plus lointain.
  const jobs: (() => void)[] = []
  let pumpT = 0, booted = false
  const pump = () => {
    pumpT = 0
    const t0 = performance.now()
    while (jobs.length && performance.now() - t0 < 10) jobs.shift()!()
    if (jobs.length) pumpT = window.setTimeout(pump, 0)
  }
  const startJobs = () => { if (!pumpT && jobs.length) pumpT = window.setTimeout(pump, 0) }

  // --- rochers, saules, roseaux ---
  const R = rng(21)
  const rocks: { z: number; x: number; s: number; i: number; ry: number }[] = []
  for (let i = 0; i < 30; i++) {
    const z = START_Z - R() * (START_Z - GATE_Z + 4), side = R() < 0.5 ? -1 : 1
    rocks.push({ z, x: pathX(z) + side * (4.2 + R() * 12), s: 0.3 + R() * 1.0, i, ry: R() * 6 })
  }
  rocks.sort((a, b) => b.z - a.z) // du feu de camp vers la porte
  const rockList: THREE.Object3D[] = [] // (atelier : pour vérifier les plans des arrêts)
  for (const r of rocks) jobs.push(() => {
    const rk = makeRock(r.s, r.i + 3)
    rk.position.set(r.x, Math.max(H(r.x, r.z), WATER) - 0.08, r.z)
    rk.rotation.y = r.ry; rk.scale.set(1.25, 0.62, 1.1) // plats, à demi noyés
    scene.add(rk)
    if (import.meta.env.DEV) rockList.push(rk)
  })
  const FRONDS = 1900
  const trunks: THREE.Object3D[] = []
  // les rameaux des saules et l'herbe : des couches fines remplies au fur et à mesure (vides au départ)
  let frondPts: { x: number; y: number; z: number; h: number; tint: THREE.Color }[] = [], fi = 0
  const fronds = new Grass(14 * FRONDS, () => frondPts[fi++] ?? null, 9, true)
  fronds.mat.uniforms.uWind.value = 0.25
  gr.overlay.add(fronds.mesh)
  const wv = V()
  for (let i = 0; i < 14; i++) {
    const z = START_Z - 4 - i * 7.2 - R() * 3, side = i % 2 ? -1 : 1
    let x = pathX(z) + side * (8.4 + R() * 5)
    const hh = 4.5 + R() * 2
    // chaque stèle se tient dans une clairière : le saule qui serait juste derrière elle, ou là où se tient la caméra
    // de l'arrêt (de l'autre côté du sentier), recule au loin ; sinon, à l'arrêt, ses rameaux tombent du haut de
    // l'image et passent sous le menu
    const clear = STATIONS.some((s) => (s.side === side && z < s.z + 3 && z > s.z - 12) || (s.side !== side && z < s.z + 9 && z > s.z - 2))
    if (clear) x = pathX(z) + side * (17 + (x - pathX(z)) * side * 0.5)
    jobs.push(() => {
      const t = willow(i + 1, hh, trunks, frondPts)
      t.position.set(x, Math.max(H(x, z), WATER - 0.35) - 0.2, z)
      scene.add(t)
      t.updateMatrixWorld(true)
      frondPts = t.userData.fronds()
      for (const f of frondPts) { wv.set(f.x, f.y, f.z).applyMatrix4(t.matrixWorld); f.x = wv.x; f.y = wv.y; f.z = wv.z }
      fi = 0
      fronds.grow(FRONDS)
    })
  }
  // des touffes de joncs, au bord des îlots et des piles : serrées, presque droites, et de l'eau nue entre elles
  // (l'ancienne herbe semait 52 000 brins au hasard : des bâtonnets partout, aucune forme)
  const NREED = lite ? 1500 : 3400, tuft = { x: 0, z: 0, n: 0, h: 1, dry: 0 }
  const reeds = new Grass(NREED, (r) => {
    if (tuft.n-- <= 0) {
      const z = START_Z + 2 - r() * (START_Z + 2 - GATE_Z), sd = r() < 0.5 ? -1 : 1
      tuft.x = pathX(z) + sd * (3.4 + r() * r() * 15); tuft.z = z; tuft.n = 14 + Math.floor(r() * 16); tuft.h = 0.6 + r() * 0.75; tuft.dry = r()
      if (PLAZAS.some((p) => Math.hypot(tuft.x - p.x, tuft.z - p.z) < p.r + 0.7)) tuft.n = 0
    }
    if (tuft.n <= 0) return null
    const a = r() * 6.283, d = r() * 0.24, k = 0.45 + r() * 0.5
    const x = tuft.x + Math.cos(a) * d * 1.5, z = tuft.z + Math.sin(a) * d
    return { x, y: Math.max(H(x, z), WATER) - 0.04, z, h: tuft.h * (0.6 + r() * 0.6), tint: new THREE.Color(mix(0.26, 0.56, tuft.dry) * k, mix(0.38, 0.4, tuft.dry) * k, mix(0.28, 0.2, tuft.dry) * k) }
  }, 5, true)
  reeds.mat.uniforms.uWind.value = 0.07
  gr.overlay.add(reeds.mesh)
  jobs.push(() => { reeds.grow(NREED) })
  jobs.push(() => {
    const lilies = buildLilies(pathX, START_Z + 4, GATE_Z + 6, lite ? 420 : 900, (x, z) => H(x, z) < WATER && !PLAZAS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 0.4))
    scene.add(lilies)
  })
  // les restes d'une grande allée : des piles en ruine par paires, de plus en plus petites vers la porte
  for (let i = 0; i < 7; i++) for (const sd of [-1, 1]) {
    const z = START_Z - 8 - i * 13, x = pathX(z) + sd * (8.6 + ((i * 7 + sd) % 3) * 0.35), hh = [4.2, 2.0, 4.9, 3.0, 4.6, 1.5, 3.8, 5.0][(i * 3 + (sd > 0 ? 0 : 5)) % 8]
    if (STATIONS.some((s) => s.side === sd && z < s.z + 2 && z > s.z - 13)) continue // jamais derrière une stèle : c'est elle qu'on regarde
    jobs.push(() => {
      const pl = pillar(i * 2 + sd, hh)
      pl.position.set(x, WATER - 0.5, z); pl.rotation.y = 0.1 * sd
      scene.add(pl)
      if (import.meta.env.DEV) rockList.push(pl)
    })
  }

  // --- torches le long du sentier ---
  jobs.push(() => {
    for (let z = START_Z - 5, k = 0; z > GATE_Z + 2; z -= 8.5, k++) {
      const side = k % 2 ? -1 : 1
      const x = pathX(z) + side * 1.9
      const t = makeTorch()
      // chaque torche a sa pile de pierre, au ras de la bordure
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.5), lit('pavé', { grainScale: 6 }))
      foot.position.set(x, DECK - 0.5, z)
      scene.add(foot)
      t.group.position.set(x, DECK + 0.1, z)
      scene.add(t.group)
      t.group.updateMatrixWorld(true)
      torches.push({ flame: t.flame, p: t.flame.getWorldPosition(V()).add(V(0, 0.15, 0)), road: true })
    }
  })

  // --- le feu de camp du départ : il éclaire le voyageur à l'accueil ---
  boot.push(() => {
    const fx = CAMP.x, fz = CAMP.z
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
    torches.unshift({ flame, p: V(fx, fy + 0.45, fz), camp: true })
    // la pierre où il est assis
    const seat = makeRock(0.3, 17)
    seat.scale.set(1.05, 1, 0.9); seat.position.set(SEAT.x - FACE.x * 0.04, fy + 0.16, SEAT.z - FACE.z * 0.04); seat.rotation.y = 0.7
    scene.add(seat)
  })

  // --- stèles et pièces qui flottent au-dessus ---
  type StopObj = { s: Station; stele: THREE.Mesh; top: THREE.Vector3; el: HTMLElement; item: THREE.Object3D; done: boolean; dwell: number; level: number; hk: number }
  const stationObjs: StopObj[] = []
  STATIONS.forEach((s, i) => jobs.push(() => {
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
    stationObjs.push({ s, stele: st, top, el, item, done: false, dwell: 0, level: 0, hk: 0 })
  }))

  // les étapes, pour les lecteurs d'écran (le monde lui-même est décoratif)
  const sr = document.createElement('ol')
  sr.className = 'sr-only'
  sr.setAttribute('aria-label', 'Les étapes du voyage')
  sr.innerHTML = STATIONS.map((s) => `<li>${s.block} ${s.skill}, ${s.name} : ${s.line}</li>`).join('')
  host.parentElement?.appendChild(sr)

  // --- la porte de pierre et la salle ---
  const winLight = V()
  let emblem: THREE.Mesh | null = null
  jobs.push(() => {
    const gx = pathX(GATE_Z)
    // le logo HD, en relief doré au-dessus de l'arche (la façade elle-même : sanctuaire.ts)
    logoGeometry(3.2, 0.22, 96).then((g) => {
      if (!g) return
      const emb = new THREE.Mesh(g, lit('blason', { grain: 0.2 }))
      emb.position.set(gx, 8.1, GATE_Z + 0.62)
      scene.add(emb); emblem = emb
    })
    // salle : des dalles au sol
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 40, 52, 80).rotateX(-Math.PI / 2), lit('dalle', { grain: 0.6, grainScale: 1.2, patch: 0.6 }))
    floor.position.set(gx, 0.02, HALL_Z)
    scene.add(floor)
  })
  jobs.push(() => {
    const gx = pathX(GATE_Z)
    // le sanctuaire : la salle est taillée dans la roche (murs courbes, niches et leurs braseros, baie au fond).
    // Les braseros des niches comptent parmi les torches : ils prennent les lumières les plus proches.
    const sanct = buildSanctuary(scene, gx, GATE_Z, HALL_Z)
    for (const b of sanct.braziers) torches.push(b)
    winLight.copy(sanct.winLight)
  })
  // le ciel (dégradé, nuages, étoiles, pleine lune) est dessiné par le moteur derrière le décor : `sky`.
  // Tout autour, au loin, des crêtes basses : sur le couchant elles se découpent en contre-jour, à l'opposé elles
  // s'ouvrent en vallée là où la lune se lève
  boot.push(() => {
    const N = 320, cz = -55, rows = 4, sunTh = Math.atan2(SUN.x, SUN.z)
    const pos: number[] = [], idx: number[] = []
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2 - Math.PI
      const cx = Math.sin(th), cs = Math.cos(th)
      const valley = 1 - 0.85 * Math.exp(-(((th + 0.2) / 0.32) ** 2))
      // côté couchant, les crêtes restent basses : la braise de l'horizon passe au-dessus
      const sunK = 1 - 0.6 * Math.pow(Math.max(0, Math.cos(th - sunTh)), 1.4)
      const hgt = (7 + 15 * Math.max(0, fbm(cx * 2.2 + 3, cs * 2.2, 0.5, 4) + 0.35) + 5 * Math.abs(fbm(cx * 9, cs * 9, 2, 2))) * valley * sunK
      const R = 150 + fbm(cx * 3, cs * 3, 9, 3) * 18
      for (let r = 0; r < rows; r++) {
        const t = r / (rows - 1)
        const rr = R - (1 - t) * 26, y = -3 + (hgt + 3) * Math.pow(t, 0.8)
        pos.push(cx * rr, y, cz + cs * rr)
      }
      if (i < N) for (let r = 0; r < rows - 1; r++) {
        const a = i * rows + r, b = a + rows
        idx.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    const ridge = new THREE.Mesh(g, lit('crête', { side: THREE.DoubleSide, fog: 0.55 }))
    ridge.frustumCulled = false
    scene.add(ridge)
  })

  // --- le voyageur ---
  let hero: Hero | null = null
  Hero.load(new URL('./models/voyageur.json', document.baseURI).href, 0).then((h) => {
    hero = h
    // les gens de l'arrêt Marketing : le corps du voyageur, une personne par tâche ; leurs lanternes comptent parmi les lumières
    const fk = folk = buildFolk(pathX, scene, h)
    for (const job of fk.jobs) jobs.push(() => { const n = fk.folk.length; job(); for (const f of fk.folk.slice(n)) torches.push({ flame: null, p: f.p, folk: f }) })
    if (booted) startJobs()
    h.addTo(scene, gr.overlay)
    h.sit = 1 - rise; h.cloth.floor = DECK + 0.015
    h.root.position.copy(SEAT).setY(DECK + h.drop)
    h.root.rotation.y = HOME_YAW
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
  let w = innerWidth, h = innerHeight, level = 0
  const resize = () => {
    w = innerWidth; h = innerHeight
    // le grain : des cases fines (l'image se lit comme une peinture, les caractères comme sa matière) et un seul
    // échantillon par case. Avant : 12 px et 4 échantillons, le même coût pour des blocs trois fois plus gros.
    gr.p.cell = (innerWidth < 760 ? 6 : lite ? 8 : 7) + (level > 0 ? 2 : 0)
    // la lune se lève entre le titre et le voyageur (bureau), au-dessus de son épaule (téléphone, cadre étroit)
    const mAz = narrow() ? -0.47 : -0.27, mEl = narrow() ? 0.075 : 0.045
    sky.moonDir.set(Math.sin(mAz) * Math.cos(mEl), Math.sin(mEl), Math.cos(mAz) * Math.cos(mEl))
    gr.setSize(w, h); gr.regrid()
    sparks.px = h * gr.renderer.getPixelRatio() * 0.9
  }
  addEventListener('resize', resize)
  resize()

  const pointer = { x: 0, y: 0 }
  addEventListener('pointermove', (e) => { pointer.x = (e.clientX / w) * 2 - 1; pointer.y = (e.clientY / h) * 2 - 1 }, { passive: true })

  const clock = new THREE.Clock()
  let t = 0, heroZ = START_Z, heroYaw = HOME_YAW, acc = 0
  const cam = V(), look = V(), camS = V(), lookS = V()
  let first = true
  let flashT = -9
  const flashCol = new THREE.Color()
  let viewShift = 0
  let hallK = 0
  const tmp = V(), proj = V()
  const lightRef = V()
  const WIN_COL = new THREE.Color(0.5, 0.42, 1.0)
  // vecteurs et couleurs de travail : rien n'est alloué à chaque image
  const HOME = V(pathX(START_Z), 0, START_Z), stopCam = V(), stopLook = V(), sv = V(), sv2 = V()
  const GATE_CAM = [V(pathX(GATE_Z), 2.4, GATE_Z + 15), V(pathX(GATE_Z), 2.4, GATE_Z + 21)], GATE_LOOK = V(pathX(GATE_Z), 5.1, GATE_Z)
  const HALL_CAM = V(pathX(GATE_Z), 3.4, HALL_Z + 9.5), HALL_LOOK = V(pathX(GATE_Z), 2.0, HALL_Z - 6), LINTEL = V(pathX(GATE_Z), 7.4, GATE_Z + 2.4)
  const FILL = new THREE.Color('#ffe9cf'), fillC = new THREE.Color(), pieceC = new THREE.Color(), FIREFLY = new THREE.Color(0.8, 1.35, 0.4)
  // les torches les plus proches (indices et distances), triées sur place
  const nearI = new Int32Array(6), nearD = new Float64Array(6)

  // l'arrêt à chaque stèle : un plan par stèle, [écart de côté (vers la stèle si positif), hauteur, recul, hauteur
  // du regard, part du chemin vers la stèle où se pose le regard]. Le voyageur et la stèle tiennent en entier dans
  // le cadre, aucun saule, aucune torche ne passe sous le menu (plans vérifiés par projection, voir `__journey`).
  // Bureau : la caméra se tient en retrait, le plus souvent du côté opposé à la stèle ; le voyageur sur un tiers, la
  // stèle sur l'autre, l'étiquette dans la place libre à côté de lui. Lanterne en contre-plongée, bottes en plongée.
  const SHOT_D: number[][] = [[-0.25, 0.95, 5.5, 1.5, 0.21], [-1.8, 2.45, 5.8, 1.6, 0.36], [-1.45, 1.35, 4.8, 1.15, 0.22], [-1.95, 1.65, 5.4, 1.4, 0.31], [0.35, 1.45, 8.2, 2.75, 0.25]]
  // téléphone : plus loin et plus en biais (le cadre est étroit), le voyageur et la stèle côte à côte sous l'étiquette
  const SHOT_M: number[][] = [[-3.5, 0.8, 5.3, 1.8, 0.32], [-4.4, 2.55, 5.2, 1.7, 0.7], [-4.25, 1.45, 4.65, 1.7, 0.31], [-3.4, 2.05, 6.2, 1.85, 0.32], [-3.55, 1.3, 4.85, 1.7, 0.36]]
  function shotFor(o: StopObj, hp: THREE.Vector3, nw: boolean, outCam: THREE.Vector3, outLook: THREE.Vector3) {
    const S = (nw ? SHOT_M : SHOT_D)[STATIONS.indexOf(o.s)], sp = o.stele.position, sd = o.s.side
    outLook.set(hp.x + (sp.x - hp.x) * S[4], hp.y + S[3], hp.z + (sp.z - hp.z) * S[4])
    outCam.set(hp.x + sd * S[0], hp.y + S[1], hp.z + S[2])
  }

  // hors de l'écran (sections du bas, page projet), le monde ne se dessine plus
  let onScreen = true
  new IntersectionObserver(([en]) => { onScreen = en.isIntersecting }).observe(host)
  // qualité adaptative : si les images prennent trop de temps, on allège (échantillons, densité de pixels)
  let slow = 0, warm = 0, shownOnce = false
  const degrade = () => {
    level++
    if (level === 1) resize()
    else if (level === 2) { gr.renderer.setPixelRatio(1); resize() }
    else if (level === 3) { gr.p.bloom = 0.4 }
  }

  function frame() {
    requestAnimationFrame(frame)
    if (paused || document.hidden || !onScreen) { clock.getDelta(); return }
    const raw = clock.getDelta()
    const dt = Math.min(raw, 1 / 20)
    t += dt
    if (t > 2 && level < 3 && !jobs.length) { slow = raw > 1 / 38 ? slow + 1 : Math.max(0, slow - 1); if (slow > 90) { slow = 0; degrade() } }
    // la lanterne ouvre la vue : dans la nuit du départ, au-delà du feu, on ne voit presque rien
    sky.fogNear = mix(mix(15, 21, sss(wave)), 6, night); sky.fogFar = mix(mix(66, 84, sss(wave)), 21, night)
    applyLights()
    sky.time = reduced ? 0 : t
    const open = sss(S.open), leave = sss(S.leave), d = clamp(S.dive)

    // --- le voyageur suit le scroll, à son pas (il ne téléporte pas : il marche ou court pour rattraper) ---
    // il se lève au scroll ; il ne part qu'une fois debout, et revenu au feu, il se rassoit
    const riseT = heroZ < START_Z - 0.15 ? 1 : sss(clamp(S.open * 0.8 + S.leave * 0.55 - 0.08))
    rise = reduced ? riseT : rise + clamp(riseT - rise, -1.5 * dt, 1.5 * dt)
    const targetZ = rise < 0.97 ? START_Z : heroZAt(d)
    const gap = targetZ - heroZ
    const maxV = reduced ? 40 : 4.2 + Math.abs(targetZ - heroZ) * 1.6 // il court pour rattraper un scroll rapide
    const step = clamp(gap, -maxV * dt, maxV * dt)
    heroZ += Math.abs(gap) < 0.002 ? gap : step
    const speed = Math.abs(step) / Math.max(dt, 1e-4)
    if (hero) {
      const hx = pathX(heroZ)
      hero.root.position.set(hx, H(hx, heroZ), heroZ)
      hero.sit = 1 - rise; hero.breath = reduced ? 0 : t * 1.37
      if (rise < 1) { const e = 1 - rise; hero.root.position.lerp(sv.copy(SEAT).setY(DECK), e); hero.root.position.y += hero.drop * e }
      // marche : la vitesse réelle règle l'animation ; à l'arrêt devant une stèle, il se tourne vers elle
      const wk = reduced ? 0 : clamp(speed / 1.4)
      hero.walk += (wk - hero.walk) * Math.min(1, dt * 6)
      const dir = Math.sign(gap) || -1
      const ahead = heroZ + dir * 0.5
      let yaw = Math.atan2(pathX(ahead) - hx, ahead - heroZ)
      let near: StopObj | null = null
      for (const o of stationObjs) if (Math.abs(heroZ - (o.s.z + 1.4)) < 0.6) { near = o; break }
      if (near && hero.walk < 0.25) yaw = Math.atan2(near.stele.position.x - hx, near.stele.position.z - heroZ)
      if (rise < 0.8) yaw = HOME_YAW
      else if (Math.abs(gap) < 0.01 && heroZ > START_Z - 0.2) yaw = Math.PI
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
            const dst = sv.copy(hero.root.position).add(tmp.set(0, 1.2, 0))
            const src = sv2.copy(o.top).add(tmp.set(Math.cos(a) * r, (Math.random() - 0.5) * 0.4, Math.sin(a) * r))
            const v = dst.sub(src).multiplyScalar(1 / (0.6 + Math.random() * 0.4))
            sparks.emit(src.x, src.y, src.z, v.x, v.y, v.z, 0.65 + Math.random() * 0.3, g[Math.floor(Math.random() * g.length)], PIECE_COL[o.s.piece], 0.2 + Math.random() * 0.12)
          }
        } else if (o.done && before) o.done = false
        // le moment de l'arrêt (0..1) : il cadre la caméra et fait apparaître l'étiquette
        const nearStop = Math.abs(heroZ - hold) < 1.0 && speed < 0.9 ? 1 : 0
        o.hk += (nearStop - o.hk) * Math.min(1, dt * (nearStop ? 2.2 : 3.5))
        // la pièce se forme sur lui pendant que les éclats arrivent
        o.level += ((o.done ? 1 : 0) - o.level) * Math.min(1, dt * (reduced ? 20 : 2.6))
        // le serpent ne monte pas sur lui : il marche à côté (Companion), l'épaule reste libre
        hero.equip(o.s.piece, o.s.piece === 'serpent' ? 0 : o.level)
      }
      // --- l'histoire : ce que chaque pièce débloque ---
      const L = (k: number) => stationObjs.find((o) => o.s === STATIONS[k])?.level ?? 0
      const run = (v: number, to: number, up: number, down: number) => (reduced ? to : v + clamp(to - v, -down * dt, up * dt))
      const emit = reduced ? null : (sparks.emit.bind(sparks) as Parameters<NonNullable<typeof ford>>[3])
      night = reduced ? (L(0) > 0.3 ? 0 : 1) : night + ((L(0) > 0.3 ? 0 : 1) - night) * Math.min(1, dt * (L(0) > 0.3 ? 0.85 : 2.4))
      wave = run(wave, L(0) > 0.3 ? 1 : 0, 0.32, 1.2) // la lumière court de borne en borne, jusqu'à la porte
      LIGHTS.uWaveZ.value = lampFront()
      crowd = run(crowd, L(3) > 0.3 ? 1 : 0, 0.4, 1)
      ford?.(L(1), heroZ, dt, emit); thorns?.(L(2), emit, heroZ); folk?.update(crowd, t, emit)
      // le serpent descend de sa stèle, rejoint le voyageur et avance à son pas ; à la porte il passe devant, se glisse
      // entre les barreaux, et la grille monte. Derrière la porte, il devient le guide du site (mascot.ts).
      const lvS = L(4), so = stationObjs.find((o) => o.s === STATIONS[4])
      const ahead2 = sss((d - 0.868) / 0.034), inGate = sss((d - 0.9) / 0.03)
      snake.root.visible = lvS > 0.02 && inGate < 0.6
      if (so && lvS > 0.02) {
        const from = STATIONS[4].z + 0.6, beside = heroZ - 0.35
        const zt = mix(mix(from, beside, sss(lvS)), GATE_Z - 2.2, ahead2)
        const offT = mix(mix(STATIONS[4].side * 2.0, 0.82, sss(lvS)), 0.19, sss((d - 0.862) / 0.02))
        const kz = Math.min(1, dt * 7)
        if (!snakeZ || lvS < 0.05) { snakeZ = zt; snakeOff = offT }
        const z0 = snakeZ
        snakeZ += (zt - snakeZ) * kz; snakeOff += (offT - snakeOff) * kz
        snake.update(snakeZ, snakeOff, snakeZ > z0 + 0.002 ? 1 : -1, Math.abs(snakeZ - z0) / Math.max(dt, 1e-3), t, dt)
      }
      // une case de l'image, en mètres, à la distance de la porte : ni les barreaux ni le logo ne passent en dessous
      const cellM = (2 * Math.abs(camS.z - GATE_Z) * Math.tan((camera.fov * Math.PI) / 360) * gr.p.cell) / h
      grille?.(sss((d - 0.896) / 0.03), cellM)
      if (emblem) { const s = clamp((cellM * 27) / 3.2, 1, 1.75); emblem.scale.set(s, s, 1); emblem.position.y = 8.1 + (s - 1) * 0.35 }
      // la nuit, un contre-jour froid dessine son contour, comme au feu de la fin
      hero.rim.uHRim.value = mix(0.9, 1.45, night); hero.rim.uHRimCol.value.setRGB(mix(0.62, 0.42, night), mix(0.6, 0.52, night), 0.98)
      hero.update(dt)
      reeds.mat.uniforms.uPush.value.copy(hero.root.position)
    }

    // --- caméra : elle tourne autour du voyageur, du portrait de face (accueil) à la vue de jeu (derrière, en hauteur) ---
    const hp = hero ? hero.root.position : HOME
    const nw = narrow()
    // la caméra ne quitte vraiment le portrait qu'une fois le titre parti (sinon le voyageur glisse sous le nom)
    const k = sss(clamp(open * 0.1 + leave * 0.9))
    // angle autour du voyageur, mesuré depuis +z (derrière lui quand il regarde le sentier)
    const low = 1 - rise // assis : la caméra est plus près, à sa hauteur, le feu dans le cadre
    const az = mix(mix(nw ? 0.02 : 0.16, nw ? -0.02 : 0.1, low), nw ? 0.1 : 0.32, k)
    const dist = mix(mix(nw ? 9.6 : 6.6, nw ? 6.9 : 5.3, low), nw ? 5.4 : 4.5, k)
    const camH = mix(mix(1.2, 0.95, low), nw ? 2.7 : 2.05, k)
    const by = Math.max(hp.y, DECK) // (assis, l'origine du modèle est sous les dalles)
    cam.set(hp.x + Math.sin(az) * dist, by + camH, hp.z + Math.cos(az) * dist)
    // derrière l'épaule : on regarde loin devant, le sentier s'enfonce vers la lune
    // sur mobile, le voyageur se tient plus bas, entre le titre et l'accroche
    // sur mobile, on regarde moins loin : le voyageur reste au centre de l'écran, pas au bord
    look.set(hp.x - (nw ? 0.42 * low : 0) - (nw ? 0 : 0.3) * k, by + mix(mix(nw ? 1.62 : 1.42, nw ? 1.12 : 0.98, low), nw ? 1.0 : 1.25, k), hp.z - (nw ? 5 : 8) * k)
    // à l'accueil, le voyageur passe dans le tiers droit (le titre occupe la gauche)
    viewShift = mix(nw ? 0 : -0.2 - 0.035 * low, 0, sss(leave))
    // l'arrêt : la caméra se rapproche et cadre le voyageur avec la stèle (de l'autre côté du sentier)
    let stop: StopObj | null = null, stopK = 0
    for (const o of stationObjs) if (!stop || o.hk > stop.hk) stop = o
    if (stop && stop.hk > 0.001 && hero) {
      shotFor(stop, hp, nw, stopCam, stopLook)
      const kk = sss(stop.hk) * (1 - sss((d - 0.86) / 0.04))
      stopK = kk
      cam.lerp(stopCam, kk)
      look.lerp(stopLook, kk)
    }
    // la porte : la caméra lève les yeux vers le linteau et le logo, puis passe sous l'arche et entre dans la salle
    const gate = sss((d - 0.88) / 0.05)
    if (gate > 0) {
      cam.lerp(GATE_CAM[nw ? 1 : 0], gate)
      look.lerp(GATE_LOOK, gate)
    }
    const hall = sss((d - 0.93) / 0.07)
    hallK = hall
    if (hall > 0) {
      // un peu plus haut qu'avant, le regard un peu plus plongeant : au-dessus de la carte du centre, la baie
      // cadre le bas du ciel (la braise de l'horizon sous le violet), les dalles prennent la lumière des niches
      cam.lerp(HALL_CAM, hall)
      look.lerp(HALL_LOOK, hall)
    }
    cam.z -= sss(S.dash) * 8
    cam.x += pointer.x * 0.25 * (1 - hall)
    cam.y -= pointer.y * 0.15 * (1 - hall)
    if (first) { camS.copy(cam); lookS.copy(look); first = false }
    const ks = Math.min(1, dt * 4)
    camS.lerp(cam, ks); lookS.lerp(look, ks)
    camera.position.copy(camS)
    camera.lookAt(lookS)
    // en portrait, la salle s'ouvre un peu plus large : la baie ne passe pas derrière le titre
    // en marche, le cadre s'ouvre (la route fuit, les bornes défilent) ; à l'arrêt, il se resserre sur la stèle
    camera.fov = mix(30, mix(47, 36, Math.max(stopK, gate)), k) + hallK * (nw ? 8 : 0) + sss(S.dash) * 24
    if (Math.abs(viewShift) > 0.001) camera.setViewOffset(w, h, viewShift * w, 0, w, h)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()

    // --- le couchant : il suit les pièces portées, puis la porte ---
    let lv = 0
    for (const o of stationObjs) lv += o.level
    const duskT = clamp((lv / STATIONS.length) * 0.82 + gate * 0.18)
    dusk = reduced ? duskT : dusk + (duskT - dusk) * Math.min(1, dt * 2.5)
    applyDusk(dusk, hall)
    applyNight(night)

    // --- lumières : la lanterne (0), les torches les plus proches (1..5), l'appoint du voyageur (6), la pièce qui
    // attend (7). Dans la salle, le voyageur est resté à la porte : son appoint va à un sixième brasero, la lumière
    // de la pièce va à la baie ; les torches retenues sont les plus proches de ce que la caméra regarde.
    lightRef.copy(camS).lerp(lookS, hall)
    const front = lampFront()
    // la nuit, seul le feu du camp brûle ; les autres s'allument avec l'aube
    const lit0 = night < 0.6
    const lighted = (o: Torch) => o.camp || (lit0 && (o.folk ? o.folk.k > 0.5 : !o.road || o.p.z > front))
    for (const o of torches) if (!o.camp && o.flame) o.flame.visible = lit0 && (!o.road || o.p.z > front)
    const inHall = hall > 0.5
    // les plus proches, triées par insertion dans deux petits tableaux (pas de tableau ni d'objet par image)
    const nMax = inHall ? 6 : 5
    let nN = 0
    for (let i = 0; i < torches.length; i++) {
      if (!lighted(torches[i])) continue
      const dd = torches[i].p.distanceToSquared(lightRef)
      if (nN === nMax && dd >= nearD[nN - 1]) continue
      let j = nN < nMax ? nN++ : nMax - 1
      while (j > 0 && nearD[j - 1] > dd) { nearD[j] = nearD[j - 1]; nearI[j] = nearI[j - 1]; j-- }
      nearD[j] = dd; nearI[j] = i
    }
    for (let j = nN; j < nMax; j++) LIGHTS.uPtC.value[1 + j].w = 0 // le décor n'est pas encore là : pas de lumière fantôme
    for (let j = 0; j < nN; j++) {
      const ni = nearI[j], o = torches[ni]
      const fl = reduced ? 0.9 : 0.85 + Math.sin(t * 11 + ni * 3) * 0.08 + Math.sin(t * 23 + ni) * 0.06
      const camp = o.camp
      // dans la salle, les braseros portent plus loin : des flaques chaudes sur les dalles et les colonnes
      // dans la salle, les braseros des niches font des flaques chaudes serrées : la roche autour reste sombre
      setPoint(1 + j, o.p, (camp ? mix(7, 5, night) : o.folk ? 3.6 : 5.5) * (1 - hallK * 0.18), '#ff9a3c', (camp ? mix(2.6, 3.1, night) : 2.0) * fl * (1 + hallK * 0.25))
      // de tout près, le cœur de braise deviendrait un gros cône plein : il s'efface, les étincelles font la flamme
      const nk = 0.12 + 0.88 * sss((Math.sqrt(o.p.distanceToSquared(camS)) - 1.6) / 3.2)
      if (o.flame) o.flame.scale.set(nk, fl * 1.1 * nk, nk)
    }
    for (const o of stationObjs) {
      o.item.visible = !o.done
      o.item.rotation.y = t * 0.6
      o.item.position.y = o.top.y + Math.sin(t * 1.4 + o.s.z) * 0.08
    }
    // une lumière froide accompagne le voyageur (au-dessus, côté caméra) : il reste lisible dans la nuit
    // à mi-hauteur : le buste et les jambes ; à la prise d'une pièce, un éclair de sa couleur l'enveloppe
    const fk = reduced ? 0 : Math.max(0, 1 - (t - flashT) / 1.4)
    const fill = fillC.copy(FILL).lerp(flashCol, fk * 0.85)
    if (!inHall) setPoint(6, sv.set(hp.x + 0.45, hp.y + 1.75, hp.z + 1.35), 3.1 + fk * 0.8, fill, mix(1.7, 0.16 + 0.34 * rise, night) + fk * 0.7) // serrée sur lui : elle n'éclaire presque pas les dalles
    // la prochaine pièce flotte au-dessus de sa stèle, dans sa lumière
    let next: StopObj | null = null
    for (const o of stationObjs) if (!o.done) { next = o; break }
    if (next && gate < 0.01) {
      const c = PIECE_COL[next.s.piece]
      setPoint(7, sv.copy(next.top).add(tmp.set(0, 0.9, 0.6)), 3.4, pieceC.setRGB(c.r / 2.4, c.g / 2.4, c.b / 2.4), 1.0 + Math.sin(t * 2) * 0.15)
      if (!reduced && Math.random() < 0.25) {
        const g = PIECE_GLYPH[next.s.piece], a = Math.random() * Math.PI * 2
        sparks.emit(next.top.x + Math.cos(a) * 0.35, next.top.y - 0.25 + Math.random() * 0.5, next.top.z + Math.sin(a) * 0.35, 0, 0.25, 0, 1.2, g[Math.floor(Math.random() * g.length)], c, 0.16)
      }
    } else if (inHall) {
      // le ciel entre par la baie : une lumière froide, violette, sur l'encadrement et les dalles devant elle
      setPoint(7, winLight, 8, WIN_COL, 1.9)
    } else {
      // toutes les pièces sont portées : la lumière éclaire le logo du linteau
      setPoint(7, LINTEL, 5, '#ffd28a', 0.9)
    }

    // --- braises, lucioles ---
    acc += dt
    while (acc > 1 / 60) {
      acc -= 1 / 60
      if (reduced) break
      for (let j = 0; j < Math.min(4, nN); j++) {
        const p = torches[nearI[j]].p
        if (torches[nearI[j]].folk) continue // des lanternes : une lumière, pas de flamme
        if (Math.random() < 0.7) sparks.emit(p.x + (Math.random() - 0.5) * 0.15, p.y, p.z + (Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.25, 0.7 + Math.random() * 0.9, (Math.random() - 0.5) * 0.25, 0.5 + Math.random() * 0.8, FIRE[Math.floor(Math.random() * FIRE.length)], fireC[Math.floor(Math.random() * 3)], 0.15 + Math.random() * 0.1)
        // les flammes : des langues de glyphes, serrées à la base, qui montent en s'effilant (plus grandes au feu de camp)
        const camp = torches[nearI[j]].camp
        for (let k = 0; k < (camp ? 3 : 2); k++) {
          const a = Math.random() * Math.PI * 2, r = Math.random() * (camp ? 0.22 : 0.09)
          sparks.emit(p.x + Math.cos(a) * r, p.y - (camp ? 0.4 : 0.12), p.z + Math.sin(a) * r, -Math.cos(a) * r * 0.6, (camp ? 0.9 : 0.6) + Math.random() * 0.6, -Math.sin(a) * r * 0.6, (camp ? 0.35 : 0.22) + Math.random() * 0.3, '^*\'/|'[Math.floor(Math.random() * 5)], fireC[Math.floor(Math.random() * 3)], (camp ? 0.2 : 0.14) + Math.random() * 0.1)
        }
      }
      if (Math.random() < 0.35) {
        const z = camS.z - 4 - Math.random() * 26, x = pathX(z) + (Math.random() - 0.5) * 22
        sparks.emit(x, WATER + 0.3 + Math.random() * 1.4, z, (Math.random() - 0.5) * 0.2, 0.04, (Math.random() - 0.5) * 0.2, 3 + Math.random() * 3, Math.random() < 0.5 ? '.' : '*', FIREFLY, 0.13)
      }
    }
    sparks.tick(dt)
    reeds.update(t)
    fronds.update(t)

    // --- étiquettes : visibles quand le voyageur est à la stèle ---
    for (const o of stationObjs) {
      const vis = sss(o.hk) * (1 - gate)
      o.el.classList.toggle('on', vis > 0.52)
      o.el.classList.toggle('got', o.level > 0.3) // l'obstacle d'abord ; la réponse quand il a ramassé la pièce
      // le panneau et son texte arrivent ensemble (jamais un cadre vide à moitié transparent)
      o.el.style.opacity = sss((vis - 0.5) / 0.3).toFixed(3)
      o.el.style.visibility = vis < 0.5 ? 'hidden' : ''
      if (vis > 0.01) {
        // bureau : sur le côté opposé à la stèle, à mi-hauteur, quand il y a la place sans toucher le voyageur ;
        // sinon (mobile, plan serré) en haut au centre, comme un sous-titre de jeu. Jamais sur lui ni sur la stèle.
        proj.copy(hp).add(tmp.set(0, 1.0, 0)).project(camera)
        const heroX = (proj.x * 0.5 + 0.5) * w
        o.stele.getWorldPosition(proj); proj.project(camera)
        const steleRight = proj.x > 0
        const nwL = w < 760, PW = Math.min(440, w * 0.32), M = Math.max(40, w * 0.06)
        let side = 0, sx = w / 2, sy = nwL ? 76 : 88 // en haut au centre : sous le menu, jamais dessous
        if (!nwL) {
          if (steleRight && M + PW < heroX - 70) { side = 1; sx = M; sy = h * 0.4 }
          else if (!steleRight && w - M - PW > heroX + 70) { side = -1; sx = w - M; sy = h * 0.4 }
        }
        o.el.style.transform = `translate(${sx.toFixed(0)}px, ${sy.toFixed(0)}px) translate(${side > 0 ? '0' : side < 0 ? '-100%' : '-50%'}, ${side ? '-50%' : '0'})`
        o.el.style.width = side ? PW + 'px' : ''
        o.el.classList.toggle('mid', side === 0)
        o.el.classList.toggle('left', side < 0)
      }
    }

    // les trois premières images préparent la carte graphique passe par passe (la scène dans la grille, la couche fine,
    // la passe de glyphes), chacune dans sa tâche : la première vraie image n'a plus tout à préparer d'un coup
    if (warm < 3) {
      const r = gr.renderer
      if (warm < 2) {
        r.setRenderTarget(warm === 0 ? gr.glyphs.gbuf : gr.composer.renderTarget1)
        r.render(warm === 0 ? scene : gr.overlay, camera)
        r.setRenderTarget(null)
      } else gr.glyphs.render(r, gr.composer.renderTarget1) // la passe de glyphes entière, sans la lueur
      warm++
      return
    }
    gr.render()
    host.dataset.depart = `${rise.toFixed(2)} ${night.toFixed(2)}` // (contrôles : assis ou debout, nuit ou aube)
    if (!shownOnce) { shownOnce = true; host.classList.add('on') }
  }
  // les shaders, chacun dans sa tâche (la scène dans le tampon de la grille, la couche fine, la passe de glyphes) : la
  // première image n'a plus à tout compiler d'un coup
  const rr = gr.renderer
  const compile = (o: THREE.Object3D) => { rr.setRenderTarget(gr.glyphs.gbuf); rr.compile(o, camera); rr.setRenderTarget(null) }
  boot.push(() => compile(scene), () => compile(gr.overlay), () => compile((gr.glyphs.quad as unknown as { _mesh: THREE.Mesh })._mesh))
  const runBoot = () => {
    boot.shift()?.()
    if (boot.length) { setTimeout(runBoot, 0); return }
    // la première image (et les deux qui préparent la carte graphique), puis le décor, morceau par morceau ; le
    // minuteur sert aussi d'appoint quand l'onglet est en arrière-plan (pas d'image, le décor se construit quand même)
    requestAnimationFrame(frame)
    setTimeout(() => { booted = true; startJobs() }, 150)
  }
  setTimeout(runBoot, 0)

  if (import.meta.env.DEV) (window as any).__journey = { scene, LIGHTS, camera, stationObjs, hz: () => heroZ, pathX, H, shotFor, SHOT_D, SHOT_M, gr, jobs, trunks, torches, rockList }
  return {
    set: (s) => Object.assign(S, s),
    layout: () => {},
    pause: (b) => { paused = b },
    etat: () => ({ marche: rise > 0.9 ? hero?.walk ?? 0 : 0, feu: clamp(1 - Math.abs(heroZ - START_Z) / 14), pieces: stationObjs.filter((o) => o.level > 0.5).length, salle: clamp((S.dive - 0.8) / 0.15) }),
    pulse: (x, y) => {
      if (reduced) return
      // un clic dans le décor : une gerbe de glyphes jaillit du sol à cet endroit
      const ray = new THREE.Raycaster()
      ray.setFromCamera(new THREE.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), camera)
      const hit = ray.intersectObjects(deck ? [deck, water] : [water])[0]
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
