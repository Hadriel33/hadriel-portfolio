// Les dioramas de la salle des projets : chaque carte montre un petit décor en volume, rendu par le même moteur de
// glyphes que le voyage (src/engine/). Un socle, l'objet du projet posé dessus, la lune derrière qui dessine les
// contours, une lumière chaude devant qui fait sortir l'objet ; le décor autour reste sourd.
//
//   snipe    une raquette de padel contre la vitre, dans un coin de terrain, une balle qui rebondit
//   smash    une borne d'arcade, l'écran allumé sur le jeu
//   echo     une balise qui émet des ondes, une enveloppe qui flotte à côté
//   campus   un tableau de liège couvert de post-its
//   village  une maison la nuit, sa fenêtre allumée, un arbre, des lucioles
//   nexta    un bureau, l'écran allumé sur un tableau de bord
//   oae      un violon sous le projecteur, son archet
//   rhinov   un coin de salon : canapé, lampadaire, plante
//   audit    un téléphone allumé devant sa coque
//
// Perf : UN seul GlyphRenderer pour toute la salle. Seule la carte du centre est rendue en direct (un plateau qui
// tourne lentement, 24 images par seconde au plus, seulement quand la salle est à l'écran et qu'aucune page projet
// n'est ouverte). Les autres cartes montrent une image fixe (un canvas 2D, copié du canvas du moteur), refaite
// quand la carte arrive au centre et quand elle le quitte. Mouvement réduit : rien ne tourne.
// La page d'un projet reprend ce même moteur (page() et unpage()) : quand on entre dans une carte, la salle n'est
// plus rendue, et le canvas du moteur passe dans l'en-tête de la page, en grand, le temps qu'elle reste ouverte.
// Les lumières sont des uniformes partagés avec le voyage et la fiche du CV : toutes celles dont on a besoin sont
// posées juste avant chaque rendu, les lumières inutiles éteintes.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { GlyphRenderer } from './engine/renderer'
import { LIGHTS, setPoint, lit, MAX_PTS, type LitOpts } from './engine/lit'
import { canRender3D } from './journey'
import { makeRock } from './engine/props'

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const TAU = Math.PI * 2
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const BG = '#0d0e17' // le fond de la fenêtre de la carte (--pw dans matrix.css)

// ---------- outils de construction ----------
type Light = { p: THREE.Vector3; col: string; r: number; k: number; local?: boolean }
type Ctx = {
  root: THREE.Group // le plateau qui tourne
  ov: THREE.Group // couche fine (cordes, traits) : suit le plateau
  anim: ((t: number) => void)[]
  lights: Light[]
  blobs: [number, number, number, number][] // ombres au sol (x, z, rayon, force), dans le repère du plateau
}
/** yaw : angle de vue de départ ; swing : amplitude du plateau ; elev : hauteur de la caméra (rad) ; margin : part
 *  de la fenêtre que l'objet occupe. */
type Def = { build: (c: Ctx) => void; yaw: number; swing: number; elev: number; margin?: number }

const mats = new Map<string, THREE.ShaderMaterial>()
function M(name: string, tinted = false, o: LitOpts = {}) {
  const key = name + (tinted ? '+' : '') + JSON.stringify(o)
  let m = mats.get(key)
  if (!m) { m = lit(name, { ...o, vertexColors: tinted }); mats.set(key, m) }
  return m
}
function tintGeo(g: THREE.BufferGeometry, hex: string) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return g
}
/** Un volume dans une matière. `tint` donne la teinte (le moteur règle l'éclat d'après la lumière et la matière). */
function mesh(g: THREE.BufferGeometry, mat: string, tint?: string, o?: LitOpts) {
  if (tint) tintGeo(g, tint)
  return new THREE.Mesh(g, M(mat, !!tint, o))
}
function put<T extends THREE.Object3D>(p: THREE.Object3D, o: T, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): T {
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o
}
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
const rbox = (w: number, h: number, d: number, r: number, s = 3) => new RoundedBoxGeometry(w, h, d, s, r)
const cyl = (rt: number, rb: number, h: number, s = 20, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open)
const sph = (r: number, s = 16) => new THREE.SphereGeometry(r, s, Math.max(8, Math.round(s * 0.75)))
function lines(c: Ctx, pts: number[][], color: string, parent?: THREE.Object3D, closed = false) {
  const g = new THREE.BufferGeometry().setFromPoints(pts.map((p) => V(p[0], p[1], p[2])))
  const m = new THREE.LineBasicMaterial({ color })
  const l = closed ? new THREE.LineLoop(g, m) : new THREE.Line(g, m)
  l.userData.parent = parent
  c.ov.add(l)
  return l
}

/** Le socle de chaque diorama : une dalle sourde, dessus à y = 0 ; `top` donne la matière du dessus. */
function block(c: Ctx, w: number, d: number, top = 'socle', topTint = '#7a7684', sideTint = '#5a5662') {
  put(c.root, mesh(box(w, 0.12, d), 'socle', sideTint), 0, -0.1, 0)
  put(c.root, mesh(new THREE.BoxGeometry(w, 0.04, d, 10, 1, 10), top, top === 'socle' || top === 'mur' || top === 'peint' ? topTint : undefined), 0, -0.02, 0)
}

// ---------- Padel Snipe : le logo de la marque en relief (la tête de raquette et la mire du « sniper ») ----------
// Tracé repris de padelsnipe.com (public/logo-dark.svg, viewBox 32 × 38) : tête arrondie, mire (cercle, quatre
// branches, point), manche à deux bagues. Bleu de la marque #013BDA, en émail qui éclaire ses glyphes.
const snipe: Def = { yaw: -0.3, swing: 0.32, elev: 0.18, margin: 0.9, build(c) {
  const r = c.root
  block(c, 1.3, 1.0, 'gazon', '', '#3d4a78')
  put(r, mesh(box(1.3, 0.012, 0.035), 'craie'), 0, 0.006, 0.1)
  const U = 0.045 // une unité du SVG, en mètres de diorama
  const BLUE = '#2a63ff'
  const logo = put(r, new THREE.Group(), 0, 0.05, 0)
  const ext = (sh: THREE.Shape, d = 0.09) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 18 }); g.translate(0, 0, -d / 2); return g }
  const sx = (x: number) => (x - 16) * U, sy = (y: number) => (38 - y) * U
  const rrect = (x: number, y: number, w: number, h: number, rad: number) => {
    const sh = new THREE.Shape(), X0 = sx(x), X1 = sx(x + w), Y0 = sy(y + h), Y1 = sy(y), R = rad * U
    sh.moveTo(X0 + R, Y0); sh.lineTo(X1 - R, Y0); sh.quadraticCurveTo(X1, Y0, X1, Y0 + R); sh.lineTo(X1, Y1 - R); sh.quadraticCurveTo(X1, Y1, X1 - R, Y1)
    sh.lineTo(X0 + R, Y1); sh.quadraticCurveTo(X0, Y1, X0, Y1 - R); sh.lineTo(X0, Y0 + R); sh.quadraticCurveTo(X0, Y0, X0 + R, Y0)
    return sh
  }
  // un contour (épaisseur du trait du logo) = une forme pleine moins la même forme rentrée
  const ring = (x: number, y: number, w: number, h: number, rad: number, t: number) => {
    const o = rrect(x - t / 2, y - t / 2, w + t, h + t, rad + t / 2), i = rrect(x + t / 2, y + t / 2, w - t, h - t, Math.max(0.1, rad - t / 2))
    o.holes.push(new THREE.Path(i.getPoints(48).reverse())); return o
  }
  const head = ring(2, 1, 28, 23, 8, 2.2), handle = ring(13, 24, 6, 10, 3, 2.2)
  const circ = new THREE.Shape(); circ.absarc(sx(16), sy(12.5), 6.3 * U, 0, TAU, false)
  const hole = new THREE.Path(); hole.absarc(sx(16), sy(12.5), 4.7 * U, 0, TAU, true); circ.holes.push(hole)
  const dot = new THREE.Shape(); dot.absarc(sx(16), sy(12.5), 1.8 * U, 0, TAU, false)
  const arm = (x0: number, y0: number, x1: number, y1: number) => rrect(Math.min(x0, x1) - 0.8, Math.min(y0, y1) - 0.8, Math.abs(x1 - x0) + 1.6, Math.abs(y1 - y0) + 1.6, 0.8)
  for (const sh of [head, handle, circ, dot, arm(16, 3.5, 16, 7.5), arm(16, 17.5, 16, 21.5), arm(5, 12.5, 9, 12.5), arm(23, 12.5, 27, 12.5)])
    put(logo, mesh(ext(sh), 'émail', BLUE, { emitBoost: 0.55 }))
  // la face de la raquette, sombre et percée de petits trous derrière la mire : on lit une raquette, pas un cadre vide
  const face = rrect(3.1, 2.1, 25.8, 20.8, 7)
  for (let yy = 4; yy < 22; yy += 2.6) for (let xx = 5; xx < 28; xx += 2.6) {
    const dx = xx - 16, dy = yy - 12.5
    if (Math.hypot(dx, dy) < 7.2 || Math.abs(dx) < 1.2 || Math.abs(dy) < 1.2) continue
    const h = new THREE.Path(); h.absarc(sx(xx), sy(yy), 0.55 * U, 0, TAU, true); face.holes.push(h)
  }
  put(logo, mesh(ext(face, 0.03), 'socle', '#10204f'), 0, 0, -0.02)
  // les deux bagues du manche
  for (const yy of [28, 30.5]) put(logo, mesh(box(5 * U, 0.5 * U, 0.1), 'émail', '#7ea0ff', { emitBoost: 0.3 }), sx(16), sy(yy), 0)
  logo.scale.setScalar(0.92)
  c.anim.push((t) => { logo.rotation.y = Math.sin(t * 0.6) * 0.35; logo.position.y = 0.05 + Math.sin(t * 1.1) * 0.02 })
  // une balle qui rebondit devant
  const ball = put(r, mesh(sph(0.07, 18), 'balle'), 0.42, 0.07, 0.32)
  c.blobs.push([0.42, 0.32, 0.16, 0.7])
  c.anim.push((t) => { const ph = (t * 0.7) % 1; ball.position.y = 0.07 + Math.sin(ph * Math.PI) * 0.35 })
  c.lights.push({ p: V(0.9, 1.6, 1.8), col: '#cfe0ff', r: 6, k: 1.6 })
} }

// ---------- Padel Snipe Smash : la borne d'arcade ----------
const smash: Def = { yaw: -0.58, swing: 0.3, elev: 0.26, margin: 0.92, build(c) {
  const r = c.root
  block(c, 1.2, 1.1, 'socle', '#4b4f9a', '#3a3c66')
  // le profil de la borne (z vers l'avant, y vers le haut), extrudé sur la largeur
  const P = [[-0.34, 0], [0.3, 0], [0.3, 0.76], [0.46, 0.84], [0.46, 0.88], [0.22, 0.94], [0.17, 0.96], [0.07, 1.42], [0.18, 1.46], [0.18, 1.68], [-0.34, 1.68]]
  const prof = (k: number) => { const s = new THREE.Shape(); s.moveTo(P[0][0] * k, P[0][1]); for (const p of P.slice(1)) s.lineTo(p[0] * k, p[1]); s.closePath(); return s }
  const slab = (k: number, depth: number, x: number, mat: string, tint: string) => {
    const g = new THREE.ExtrudeGeometry(prof(k), { depth, bevelEnabled: false }); g.rotateY(-Math.PI / 2)
    put(r, mesh(g, mat, tint), x, 0, 0)
  }
  slab(1, 0.72, 0.36, 'peint', '#4a3d6e') // le corps
  slab(1.04, 0.04, -0.36, 'peint', '#e43b44') // les flancs rouges
  slab(1.04, 0.04, 0.4, 'peint', '#e43b44')
  // l'écran, penché en arrière, et le jeu dessus : le terrain, le filet, le joueur, la balle
  const scr = put(r, new THREE.Group(), 0.02, 1.192, 0.132, -0.21, 0, 0)
  put(scr, mesh(box(0.6, 0.44, 0.01), 'écran', '#1d2f8a'))
  put(scr, mesh(box(0.58, 0.11, 0.01), 'émail', '#3d6be8', { emitBoost: 0.8 }), 0, -0.165, 0.006)
  put(scr, mesh(box(0.58, 0.014, 0.01), 'émail', '#fdfcf6'), 0, -0.11, 0.008)
  put(scr, mesh(box(0.018, 0.13, 0.01), 'émail', '#c8d2ff', { emitBoost: 0.8 }), 0.07, -0.05, 0.008)
  const pl = put(scr, new THREE.Group(), -0.15, -0.03, 0.009)
  put(pl, mesh(box(0.05, 0.022, 0.01), 'émail', '#5a3a2a', { emitBoost: 0.6 }), 0, 0.105, 0)
  put(pl, mesh(box(0.044, 0.04, 0.01), 'émail', '#f0be96'), 0, 0.075, 0)
  put(pl, mesh(box(0.07, 0.07, 0.01), 'émail', '#fff200'), 0, 0.02, 0)
  put(pl, mesh(box(0.06, 0.05, 0.01), 'émail', '#3046a8', { emitBoost: 0.8 }), 0, -0.04, 0)
  put(pl, mesh(box(0.024, 0.09, 0.01), 'émail', '#6edaff'), 0.055, 0.045, 0, 0, 0, -0.5)
  const sball = put(scr, mesh(box(0.026, 0.026, 0.01), 'émail', '#e8ff5a'), 0.1, 0.08, 0.01)
  c.anim.push((t) => { const ph = (t * 0.45) % 1; sball.position.x = -0.1 + ph * 0.36; sball.position.y = -0.02 + Math.sin(ph * Math.PI) * 0.15 })
  // le fronton lumineux (sans texte), le panneau de commande, la porte des jetons
  put(r, mesh(box(0.7, 0.17, 0.02), 'émail', '#fff200', { emitBoost: 0.85 }), 0.02, 1.57, 0.19)
  const pan = put(r, new THREE.Group(), 0.02, 0.905, 0.34, Math.atan2(0.06, 0.24), 0, 0)
  put(pan, mesh(cyl(0.012, 0.012, 0.09, 8), 'acier', '#c9ced8'), -0.16, 0.045, 0)
  put(pan, mesh(sph(0.036, 14), 'plastique', '#e43b44'), -0.16, 0.1, 0)
  ;([['#fff200', -0.02], ['#6edaff', 0.07], ['#ff2bd6', 0.16]] as const).forEach(([col, x]) => put(pan, mesh(cyl(0.026, 0.026, 0.02, 14), 'plastique', col), x, 0.012, 0.02))
  put(r, mesh(box(0.22, 0.24, 0.012), 'socle', '#9aa0ae'), 0.02, 0.36, 0.305)
  for (const x of [-0.04, 0.08]) put(r, mesh(box(0.035, 0.07, 0.01), 'émail', '#ff9a3c', { emitBoost: 0.8 }), x, 0.4, 0.313)
  c.blobs.push([0.02, 0, 0.55, 0.55])
  c.lights.push({ p: V(-1.0, 2.0, 1.6), col: '#ffcf9a', r: 7, k: 1.6 })
  c.lights.push({ p: V(0.02, 1.15, 0.6), col: '#7f9cff', r: 1.3, k: 0.9, local: true })
} }

// ---------- Écho : la balise et ses ondes, l'enveloppe ----------
const echo: Def = { yaw: -0.45, swing: 0.32, elev: 0.3, margin: 0.9, build(c) {
  const r = c.root
  block(c, 1.35, 1.25, 'socle', '#6f6a80', '#514c60')
  // le socle de pierre, la cage d'acier, le cœur allumé, le toit
  put(r, mesh(cyl(0.26, 0.33, 0.34, 24), 'pierre'), 0, 0.17, 0)
  put(r, mesh(cyl(0.3, 0.3, 0.06, 24), 'pierre'), 0, 0.37, 0)
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; put(r, mesh(box(0.03, 0.56, 0.03), 'acier', '#aab2c2'), Math.cos(a) * 0.21, 0.68, Math.sin(a) * 0.21) }
  for (const y of [0.42, 0.95]) put(r, mesh(new THREE.TorusGeometry(0.215, 0.018, 8, 32).rotateX(Math.PI / 2), 'acier', '#aab2c2'), 0, y, 0)
  put(r, mesh(new THREE.ConeGeometry(0.31, 0.26, 24), 'acier', '#8a92a6'), 0, 1.09, 0)
  put(r, mesh(sph(0.04, 12), 'or'), 0, 1.25, 0)
  const core = put(r, mesh(sph(0.13, 22), 'émail', '#d9ef3a'), 0, 0.68, 0)
  // les ondes : trois anneaux qui s'élargissent et s'éteignent
  const rings = [0, 1, 2].map(() => {
    const g = tintGeo(new THREE.TorusGeometry(1, 0.022, 6, 72), '#d9ef3a')
    return put(r, new THREE.Mesh(g, lit('émail', { vertexColors: true })), 0, 0.68, 0)
  })
  c.anim.push((t) => {
    rings.forEach((m, i) => {
      const ph = (t * 0.3 + i / 3) % 1, s = 0.24 + ph * 0.62
      m.scale.set(s, s, 1)
      ;(m.material as THREE.ShaderMaterial).uniforms.uEmitBoost.value = 1.3 * (1 - ph) ** 1.5
    })
    core.scale.setScalar(1 + Math.sin(t * 2.4) * 0.05)
  })
  // l'enveloppe, qui flotte à côté de la balise : le rabat aux couleurs d'Écho, le cachet
  const env = put(r, new THREE.Group(), 0.55, 0.62, 0.42, -0.1, -0.3, 0.1)
  env.scale.setScalar(1.1)
  put(env, mesh(box(0.56, 0.36, 0.024), 'peint', '#efe6d2'))
  const flap = new THREE.Shape(); flap.moveTo(-0.28, 0.18); flap.lineTo(0.28, 0.18); flap.lineTo(0, -0.04); flap.closePath()
  put(env, mesh(new THREE.ExtrudeGeometry(flap, { depth: 0.01, bevelEnabled: false }), 'peint', '#9d86ff'), 0, 0, 0.012, 0.12, 0, 0)
  put(env, mesh(cyl(0.045, 0.045, 0.014, 18), 'émail', '#d9ef3a', { emitBoost: 0.6 }), 0, -0.03, 0.03, Math.PI / 2, 0, 0)
  // les plis du rabat, en traits fins
  lines(c, [[-0.27, 0.17, 0.026], [-0.035, -0.015, 0.026]], '#c9bcff', env)
  lines(c, [[0.27, 0.17, 0.026], [0.035, -0.015, 0.026]], '#c9bcff', env)
  lines(c, [[-0.28, -0.18, 0.014], [-0.06, -0.01, 0.014]], '#8f86b0', env)
  lines(c, [[0.28, -0.18, 0.014], [0.06, -0.01, 0.014]], '#8f86b0', env)
  c.anim.push((t) => { env.position.y = 0.62 + Math.sin(t * 1.3) * 0.05; env.rotation.z = 0.1 + Math.sin(t * 0.9) * 0.05 })
  c.blobs.push([0, 0, 0.5, 0.55])
  c.lights.push({ p: V(1.3, 1.9, 1.6), col: '#ffc98f', r: 6.5, k: 1.6 })
  c.lights.push({ p: V(0, 0.68, 0), col: '#c9f25a', r: 1.4, k: 1.1, local: true })
} }

// ---------- Post-it campus : le tableau de liège ----------
const campus: Def = { yaw: -0.36, swing: 0.28, elev: 0.24, margin: 0.92, build(c) {
  const r = c.root
  block(c, 1.7, 0.75, 'socle', '#8a7460', '#5e4e42')
  const b = put(r, new THREE.Group(), 0, 0.8, -0.05, -0.08, 0, 0)
  put(b, mesh(box(1.42, 0.94, 0.05), 'liège'))
  // le cadre et les pieds
  for (const y of [0.5, -0.5]) put(b, mesh(box(1.54, 0.06, 0.08), 'bois'), 0, y, 0)
  for (const x of [-0.74, 0.74]) put(b, mesh(box(0.06, 1.68, 0.08), 'bois'), x, -0.31, 0)
  for (const x of [-0.74, 0.74]) put(r, mesh(box(0.09, 0.05, 0.44), 'bois'), x, 0.025, -0.05)
  // les post-its, épinglés de travers
  const notes: [number, number, number, string][] = [
    [-0.44, 0.2, 0.08, '#f3e54a'], [-0.06, 0.23, -0.06, '#ff8fb8'], [0.34, 0.18, 0.1, '#8fd3ee'],
    [-0.3, -0.19, -0.1, '#d9ef3a'], [0.1, -0.16, 0.05, '#f3e54a'], [0.47, -0.21, -0.08, '#ff8fb8'],
  ]
  notes.forEach(([x, y, a, col], i) => {
    const n = put(b, new THREE.Group(), x, y, 0.03 + i * 0.002, 0, 0, a)
    put(n, mesh(box(0.28, 0.28, 0.008), 'peint', col))
    put(n, mesh(sph(0.024, 10), 'plastique', '#e8202a'), 0, 0.1, 0.02)
  })
  // un post-it tombé au pied du tableau
  put(r, mesh(box(0.26, 0.006, 0.26), 'peint', '#f3e54a'), 0.44, 0.004, 0.22, 0, 0.5, 0)
  c.lights.push({ p: V(0.6, 1.9, 1.6), col: '#ffd7a3', r: 6, k: 1.7 })
} }

// ---------- Village Vivant : la maison la nuit ----------
const village: Def = { yaw: -0.62, swing: 0.3, elev: 0.4, margin: 0.92, build(c) {
  const r = c.root
  block(c, 1.7, 1.7, 'sol', '', '#5e4a3a')
  const h = put(r, new THREE.Group(), -0.1, 0, -0.16)
  put(h, mesh(box(0.92, 0.6, 0.68), 'pierre', '#e8dcc0'), 0, 0.3, 0)
  const roof = new THREE.Shape(); roof.moveTo(-0.56, 0); roof.lineTo(0.56, 0); roof.lineTo(0, 0.44); roof.closePath()
  const rg = new THREE.ExtrudeGeometry(roof, { depth: 0.82, bevelEnabled: false }); rg.translate(0, 0, -0.41)
  put(h, mesh(rg, 'bois', '#c05a3e'), 0, 0.6, 0)
  put(h, mesh(box(0.11, 0.28, 0.11), 'pierre', '#c8bfae'), 0.24, 0.9, -0.1)
  // la fenêtre allumée et ses croisillons, la porte, une fenêtre de côté
  put(h, mesh(box(0.22, 0.22, 0.02), 'lampe'), 0.18, 0.33, 0.342)
  put(h, mesh(box(0.018, 0.22, 0.012), 'socle', '#3a2a20'), 0.18, 0.33, 0.356)
  put(h, mesh(box(0.22, 0.018, 0.012), 'socle', '#3a2a20'), 0.18, 0.33, 0.356)
  put(h, mesh(box(0.18, 0.34, 0.02), 'bois', '#7a5038'), -0.24, 0.17, 0.342)
  put(h, mesh(box(0.02, 0.18, 0.18), 'lampe', undefined, { emitBoost: 0.7 }), 0.462, 0.33, 0)
  // le chemin de pierres jusqu'à la porte
  for (let i = 0; i < 4; i++) { const s = makeRock(0.075, 40 + i); s.scale.y = 0.35; put(r, s, -0.34 + i * 0.07, 0.01, 0.3 + i * 0.16) }
  // l'arbre
  put(r, mesh(cyl(0.045, 0.07, 0.6, 10), 'bois'), 0.6, 0.3, -0.48)
  ;([[0.6, 0.8, -0.48, 0.3], [0.47, 0.66, -0.38, 0.22], [0.72, 0.66, -0.58, 0.22]] as const).forEach(([x, y, z, s], i) => put(r, makeRock(s, 70 + i, 'feuillage'), x, y, z))
  // des fleurs roses dans l'herbe
  for (let i = 0; i < 7; i++) { const a = i * 2.4; put(r, mesh(sph(0.024, 8), 'peint', '#ff8fb8'), 0.36 + Math.cos(a) * 0.26, 0.02, 0.48 + Math.sin(a) * 0.2) }
  // les lucioles
  const flies = [0, 1, 2].map((i) => put(r, mesh(sph(0.024, 8), 'émail', '#d9ef3a'), 0, 0, 0))
  c.anim.push((t) => flies.forEach((m, i) => {
    const k = t * (0.35 + i * 0.08) + i * 2.1
    m.position.set(0.32 + Math.sin(k) * 0.4 + i * 0.08, 0.34 + Math.sin(k * 1.7 + i) * 0.13 + i * 0.07, 0.36 + Math.cos(k * 0.8) * 0.28 - i * 0.1)
  }))
  c.blobs.push([-0.1, -0.16, 0.66, 0.45])
  c.lights.push({ p: V(0.08, 0.38, 0.36), col: '#ffae55', r: 1.6, k: 2.0, local: true })
  c.lights.push({ p: V(-1.4, 1.9, 1.4), col: '#ffd7a3', r: 6, k: 0.8 })
} }

// ---------- Nexta : le bureau, l'écran du tableau de bord ----------
const nexta: Def = { yaw: -0.42, swing: 0.28, elev: 0.3, margin: 0.92, build(c) {
  const r = c.root
  block(c, 1.62, 0.95, 'socle', '#4f6f6a', '#3c4f4c')
  put(r, mesh(box(1.5, 0.05, 0.7), 'bois', '#c79a6c'), 0, 0.72, -0.05)
  for (const [x, z] of [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.25], [0.7, 0.25]]) put(r, mesh(cyl(0.022, 0.022, 0.7, 8), 'socle', '#9aa0ae'), x, 0.35, z)
  // l'écran : pied, cadre, dalle allumée
  put(r, mesh(box(0.28, 0.015, 0.16), 'acier', '#7a808d'), 0, 0.755, -0.22)
  put(r, mesh(box(0.045, 0.22, 0.03), 'acier', '#7a808d'), 0, 0.86, -0.24)
  const s = put(r, new THREE.Group(), 0, 1.13, -0.2, -0.06, 0, 0)
  put(s, mesh(rbox(1.04, 0.62, 0.04, 0.015), 'socle', '#4a4f5c'))
  put(s, mesh(box(0.98, 0.56, 0.006), 'écran', '#14413b', { emitBoost: 0.7 }), 0, 0, 0.021)
  // le tableau de bord : trois tuiles, un histogramme, une courbe (sans texte)
  for (let i = 0; i < 3; i++) put(s, mesh(box(0.28, 0.11, 0.006), 'émail', '#3fa596', { emitBoost: 0.5 }), -0.32 + i * 0.32, 0.19, 0.026)
  for (let i = 0; i < 3; i++) put(s, mesh(box(0.11, 0.024, 0.006), 'émail', '#f5f1ec', { emitBoost: 0.8 }), -0.38 + i * 0.32, 0.2, 0.03)
  ;[0.1, 0.16, 0.13, 0.22, 0.18, 0.28].forEach((hh, i) => put(s, mesh(box(0.05, hh, 0.006), 'émail', '#ff6b4a'), -0.4 + i * 0.075, -0.22 + hh / 2, 0.028))
  const curve: number[][] = []
  for (let i = 0; i <= 24; i++) { const u = i / 24; curve.push([0.08 + u * 0.36, -0.17 + u * 0.18 + Math.sin(u * 9) * 0.035, 0.035]) }
  lines(c, curve, '#d9ef3a', s)
  lines(c, curve.map((p) => [p[0], p[1] - 0.004, p[2]]), '#d9ef3a', s)
  // le clavier, la souris, la tasse
  put(r, mesh(rbox(0.52, 0.025, 0.17, 0.01), 'acier', '#9aa0ac'), -0.05, 0.757, 0.13)
  put(r, mesh(rbox(0.06, 0.025, 0.09, 0.012), 'acier', '#9aa0ac'), 0.32, 0.757, 0.14)
  put(r, mesh(cyl(0.05, 0.045, 0.11, 16), 'peint', '#efe6d2'), 0.56, 0.8, 0.05)
  put(r, mesh(new THREE.TorusGeometry(0.03, 0.009, 6, 14), 'peint', '#efe6d2'), 0.61, 0.8, 0.05)
  // la lampe de bureau (la lumière chaude) : pied, deux bras, abat-jour
  put(r, mesh(cyl(0.07, 0.08, 0.02, 16), 'socle', '#9aa0ae'), -0.58, 0.755, -0.2)
  const arm = (a: THREE.Vector3, b: THREE.Vector3) => {
    const m = mesh(cyl(0.012, 0.012, a.distanceTo(b), 8), 'socle', '#9aa0ae')
    m.position.copy(a).add(b).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
    r.add(m)
  }
  arm(V(-0.58, 0.76, -0.2), V(-0.66, 1.12, -0.12)); arm(V(-0.66, 1.12, -0.12), V(-0.56, 1.18, 0.06))
  const shade = put(r, mesh(cyl(0.035, 0.085, 0.11, 18, true), 'lampe', undefined, { side: THREE.DoubleSide }), -0.55, 1.15, 0.08)
  shade.rotation.set(0.6, 0, -0.2)
  c.blobs.push([0, -0.05, 0.85, 0.4])
  c.lights.push({ p: V(-0.5, 1.0, 0.14), col: '#ffb35c', r: 1.8, k: 1.8, local: true })
  c.lights.push({ p: V(0, 1.1, 0.45), col: '#6fe0c8', r: 1.3, k: 0.7, local: true })
} }

// ---------- Orchestre à l'École : le violon sous le projecteur ----------
function violinGeo() {
  const half: [number, number][] = [
    [0.13, 0.02], [0.21, 0.06], [0.255, 0.14], [0.258, 0.24], [0.225, 0.33], [0.172, 0.38], [0.15, 0.42], [0.145, 0.47],
    [0.15, 0.52], [0.172, 0.56], [0.205, 0.61], [0.215, 0.7], [0.19, 0.79], [0.13, 0.85], [0.05, 0.89],
  ]
  const s = new THREE.Shape()
  s.moveTo(0, 0)
  s.splineThru([...half.map(([x, y]) => new THREE.Vector2(x, y)), new THREE.Vector2(0, 0.9)])
  s.splineThru([...half.slice().reverse().map(([x, y]) => new THREE.Vector2(-x, y)), new THREE.Vector2(0, 0)])
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.022, bevelSegments: 3, curveSegments: 36 })
  g.translate(0, 0, -0.035)
  return g
}
const oae: Def = { yaw: -0.2, swing: 0.3, elev: 0.2, margin: 0.95, build(c) {
  const r = c.root
  block(c, 1.0, 0.75, 'socle', '#a07a58', '#5e4636')
  // le violon debout sur son berceau, penché en arrière
  const v = put(r, new THREE.Group(), 0.05, 0.1, 0.06, -0.22, 0, 0.05)
  put(v, mesh(violinGeo(), 'laque'))
  const F = 0.068 // la table (la face avant)
  put(v, mesh(box(0.06, 0.4, 0.05), 'laque'), 0, 1.08, 0)
  put(v, mesh(box(0.066, 0.56, 0.016), 'acier', '#3a3236'), 0, 0.98, F + 0.008)
  put(v, mesh(box(0.052, 0.12, 0.06), 'laque'), 0, 1.33, -0.005)
  put(v, mesh(new THREE.TorusGeometry(0.034, 0.018, 8, 18), 'laque'), 0, 1.42, 0, 0, Math.PI / 2, 0)
  for (let i = 0; i < 4; i++) put(v, mesh(cyl(0.009, 0.009, 0.12, 6), 'bois', '#3a2418'), 0, 1.29 + (i % 2) * 0.05, 0, 0, 0, Math.PI / 2)
  put(v, mesh(box(0.08, 0.2, 0.014), 'acier', '#3a3236'), 0, 0.17, F + 0.004)
  put(v, mesh(box(0.13, 0.05, 0.012), 'peint', '#e2c28e'), 0, 0.37, F + 0.02, -0.15, 0, 0)
  for (const x of [-0.1, 0.1]) put(v, mesh(box(0.016, 0.15, 0.012), 'ombre'), x, 0.45, F + 0.002, 0, 0, x > 0 ? -0.12 : 0.12)
  // les cordes : quatre traits fins, du cordier au sillet, par-dessus le chevalet
  for (let i = 0; i < 4; i++) {
    const x0 = (i - 1.5) * 0.014, x1 = (i - 1.5) * 0.009
    lines(c, [[x0, 0.27, F + 0.014], [(i - 1.5) * 0.016, 0.395, F + 0.046], [x1, 1.26, F + 0.02]], '#9c8c6c', v)
  }
  // le berceau
  put(r, mesh(rbox(0.36, 0.1, 0.24, 0.03), 'bois', '#7a5038'), 0.05, 0.05, 0.08)
  // l'archet, appuyé à côté
  const bw = put(r, new THREE.Group(), -0.38, 0.0, 0.12, -0.14, 0, -0.3)
  put(bw, mesh(cyl(0.01, 0.013, 1.36, 8), 'bois', '#6a3c24'), 0, 0.68, 0)
  put(bw, mesh(box(0.032, 0.08, 0.04), 'acier', '#3a3236'), 0.014, 0.12, 0)
  lines(c, [[0.032, 0.12, 0], [0.024, 1.33, 0]], '#8f887a', bw)
  c.blobs.push([0.05, 0.08, 0.4, 0.5])
  c.lights.push({ p: V(0.6, 2.2, 1.6), col: '#ffc46b', r: 6.5, k: 1.7 })
} }

// ---------- Rhinov : un coin de salon ----------
const rhinov: Def = { yaw: -0.3, swing: 0.18, elev: 0.46, margin: 0.93, build(c) {
  const r = c.root
  block(c, 1.8, 1.15, 'socle', '#8a6a4c', '#5e4636')
  // le tapis
  put(r, mesh(rbox(1.3, 0.012, 0.8, 0.006), 'socle', '#d8c8a8'), 0.08, 0.006, 0.02)
  // le canapé : un cadre terracotta, des coussins crème (assise et dossier), les accoudoirs
  const s = put(r, new THREE.Group(), 0.06, 0, -0.24)
  put(s, mesh(rbox(1.2, 0.2, 0.56, 0.04), 'velours', '#c4472d'), 0, 0.14, 0)
  put(s, mesh(rbox(1.2, 0.46, 0.14, 0.05), 'velours', '#b33a24'), 0, 0.37, -0.22)
  for (const x of [-0.64, 0.64]) put(s, mesh(rbox(0.15, 0.36, 0.58, 0.06), 'velours', '#c4472d'), x, 0.24, 0)
  for (const x of [-0.285, 0.285]) {
    put(s, mesh(rbox(0.55, 0.1, 0.46, 0.04), 'velours', '#efe2c6'), x, 0.29, 0.04)
    put(s, mesh(rbox(0.53, 0.3, 0.1, 0.045), 'velours', '#e6d6b4'), x, 0.47, -0.12, -0.22, 0, 0)
  }
  put(s, mesh(rbox(0.2, 0.2, 0.07, 0.03), 'velours', '#c4472d'), -0.4, 0.44, -0.02, -0.3, 0.3, 0.12)
  // la table basse
  put(r, mesh(cyl(0.18, 0.18, 0.03, 28), 'bois', '#e0c8a0'), 0.22, 0.22, 0.32)
  put(r, mesh(cyl(0.022, 0.04, 0.2, 10), 'socle', '#9aa0ae'), 0.22, 0.1, 0.32)
  // le lampadaire (la lumière chaude)
  put(r, mesh(cyl(0.1, 0.11, 0.025, 20), 'socle', '#9aa0ae'), -0.74, 0.012, -0.36)
  put(r, mesh(cyl(0.013, 0.013, 1.02, 6), 'acier', '#8a909c'), -0.74, 0.52, -0.36)
  put(r, mesh(cyl(0.11, 0.16, 0.21, 24, true), 'lampe', undefined, { side: THREE.DoubleSide }), -0.74, 1.08, -0.36)
  // la plante
  put(r, mesh(cyl(0.12, 0.09, 0.22, 18), 'pierre', '#e2d6bb'), 0.8, 0.11, -0.3)
  for (let i = 0; i < 10; i++) {
    const a = i * 2.39, tilt = 0.3 + (i % 3) * 0.24
    const lf = put(r, new THREE.Group(), 0.8, 0.2, -0.3, tilt, a, 0)
    lf.rotation.order = 'YXZ'
    put(lf, mesh(sph(1, 10).scale(0.065, 0.24, 0.016), 'feuillage', '#6fb57a'), 0, 0.22, 0)
  }
  c.blobs.push([0.06, -0.24, 0.72, 0.45])
  c.lights.push({ p: V(-0.62, 0.95, -0.12), col: '#ffb35c', r: 2.4, k: 1.7, local: true })
  c.lights.push({ p: V(1.1, 1.8, 1.7), col: '#ffd7a3', r: 6, k: 1.0 })
} }

// ---------- Audit MaCoque : le téléphone et sa coque ----------
const audit: Def = { yaw: -0.3, swing: 0.32, elev: 0.22, margin: 0.92, build(c) {
  const r = c.root
  block(c, 1.15, 0.85, 'socle', '#6a6e80', '#4c5060')
  // la coque, debout derrière, vue de dos : la découpe de l'appareil photo, les objectifs
  const k = put(r, new THREE.Group(), -0.26, 0.0, -0.22, -0.1, 0.4 + Math.PI, 0)
  put(k, mesh(rbox(0.5, 0.98, 0.06, 0.07), 'plastique', '#dfe3ec'), 0, 0.49, 0)
  put(k, mesh(rbox(0.2, 0.2, 0.02, 0.045), 'acier', '#2b2e38'), -0.11, 0.82, -0.03)
  for (const [x, y] of [[-0.155, 0.865], [-0.065, 0.865], [-0.155, 0.775]]) put(k, mesh(cyl(0.03, 0.03, 0.02, 14), 'verre'), x, y, -0.042, Math.PI / 2, 0, 0)
  // le téléphone, debout devant sur un petit support, écran allumé
  put(r, mesh(box(0.34, 0.06, 0.16), 'socle', '#9aa0ae'), 0.2, 0.03, 0.2)
  const p = put(r, new THREE.Group(), 0.2, 0.06, 0.18, -0.16, -0.16, 0)
  put(p, mesh(rbox(0.44, 0.9, 0.05, 0.06), 'acier', '#3a3d46'), 0, 0.45, 0)
  put(p, mesh(rbox(0.4, 0.85, 0.01, 0.05), 'écran', '#1a2266'), 0, 0.45, 0.024)
  put(p, mesh(rbox(0.1, 0.026, 0.006, 0.012), 'ombre'), 0, 0.83, 0.03)
  // l'écran : un radar à huit axes (traits fins) et trois barres de note
  const cy = 0.6, R = 0.14
  const P = (a: number, s2: number) => [Math.cos(a) * R * s2, cy + Math.sin(a) * R * s2, 0.032]
  for (let i = 0; i < 8; i++) lines(c, [[0, cy, 0.032], P((i / 8) * TAU, 1)], '#7d86ff', p)
  lines(c, Array.from({ length: 8 }, (_, i) => P((i / 8) * TAU, 1)), '#5a62d0', p, true)
  lines(c, [0.8, 0.55, 0.9, 0.62, 0.7, 0.45, 0.85, 0.66].map((s2, i) => P((i / 8) * TAU, s2)), '#d9ef3a', p, true)
  ;([[0.3, '#7d86ff'], [0.22, '#7d86ff'], [0.26, '#d9ef3a']] as const).forEach(([w, col], i) => put(p, mesh(box(w, 0.035, 0.006), 'émail', col, { emitBoost: 0.7 }), -0.15 + w / 2, 0.34 - i * 0.07, 0.031))
  c.blobs.push([0, 0, 0.55, 0.35])
  c.lights.push({ p: V(1.2, 1.9, 1.7), col: '#ffd2a0', r: 6.5, k: 1.7 })
  c.lights.push({ p: V(0.2, 0.6, 0.6), col: '#8f9cff', r: 1.0, k: 0.6, local: true })
} }

const DEFS: Record<string, Def> = { snipe, smash, echo, campus, village, nexta, oae, rhinov, audit }

// ---------- un diorama construit, et son cadrage ----------
type Built = Ctx & { def: Def; pts: Float32Array; fit: { aspect: number; target: THREE.Vector3; dist: number } | null }

function build(id: string): Built | null {
  const def = DEFS[id]
  if (!def) return null
  const root = new THREE.Group()
  const b: Built = { root, ov: new THREE.Group(), anim: [], lights: [], blobs: [], def, pts: new Float32Array(0), fit: null }
  def.build(b)
  // des points de la scène, à plusieurs instants de son animation : le cadrage les fera tous tenir
  const out: number[] = [], v = V()
  for (const t of [0, 0.66, 1.4, 2.9]) {
    b.anim.forEach((f) => f(t))
    root.updateMatrixWorld(true)
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const p = m.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 160))
      for (let i = 0; i < p.count; i += step) { v.fromBufferAttribute(p as THREE.BufferAttribute, i).applyMatrix4(m.matrixWorld); out.push(v.x, v.y, v.z) }
    })
  }
  b.pts = new Float32Array(out)
  b.ov.matrixAutoUpdate = false
  for (const l of b.ov.children) l.matrixAutoUpdate = false
  return b
}

/** Cadrage : la caméra regarde de trois quarts haut ; on cherche la distance et le point visé qui font tenir tous
 *  les points de la scène dans la fenêtre, sur toute l'amplitude du plateau, centrés. */
function fitOf(b: Built, cam: THREE.PerspectiveCamera) {
  const d = b.def, el = d.elev, m = d.margin ?? 0.92
  const vf = (cam.fov * Math.PI) / 180
  const tv = Math.tan(vf / 2) * m, th = Math.tan(vf / 2) * cam.aspect * m
  const dir = V(0, Math.sin(el), Math.cos(el)), up = V(0, Math.cos(el), -Math.sin(el))
  const P = b.pts, n = P.length / 3
  const yaws = reduced ? [d.yaw] : [d.yaw - d.swing - 0.12, d.yaw, d.yaw + d.swing + 0.12]
  const R: number[] = []
  for (const a of yaws) {
    const ca = Math.cos(a), sa = Math.sin(a)
    for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; R.push(x * ca + z * sa, y, -x * sa + z * ca) }
  }
  const target = V()
  for (let i = 0; i < R.length; i += 3) target.add(V(R[i], R[i + 1], R[i + 2]))
  target.multiplyScalar(3 / R.length)
  let D = 1
  for (let it = 0; it < 5; it++) {
    D = 0
    for (let i = 0; i < R.length; i += 3) {
      const qx = R[i] - target.x, qy = R[i + 1] - target.y, qz = R[i + 2] - target.z
      const y = qy * up.y + qz * up.z, z = qy * dir.y + qz * dir.z
      D = Math.max(D, Math.max(Math.abs(qx) / th, Math.abs(y) / tv) + z)
    }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
    for (let i = 0; i < R.length; i += 3) {
      const qx = R[i] - target.x, qy = R[i + 1] - target.y, qz = R[i + 2] - target.z
      const y = qy * up.y + qz * up.z, z = D - (qy * dir.y + qz * dir.z)
      x0 = Math.min(x0, qx / z); x1 = Math.max(x1, qx / z); y0 = Math.min(y0, y / z); y1 = Math.max(y1, y / z)
    }
    target.x += ((x0 + x1) / 2) * D
    target.addScaledVector(up, ((y0 + y1) / 2) * D)
  }
  return { aspect: cam.aspect, target, dist: D }
}

// ---------- la salle ----------
type Card = { i: number; id: string; art: HTMLElement; snap: HTMLCanvasElement; g: CanvasRenderingContext2D; dio: Built | null; t: number; dirty: boolean; failed: boolean }
export type Zoom = { c: number; fx: number; fy: number; draw: (g: CanvasRenderingContext2D, k: number, tx: number, ty: number, vw: number, vh: number) => void }
export type Hall = {
  /** À chaque image (main.ts) : la salle est-elle montrée, et quelle carte est au centre (-1 : aucune). */
  update: (show: boolean, center: number) => void
  /** Le pointeur sur la carte du centre (x, y de 0 à 1 dans sa fenêtre), ou null. */
  pointer: (art: HTMLElement, x: number | null, y?: number) => void
  /** Entrer dans la carte : la scène, figée, à grossir jusqu'à passer entre ses caractères. */
  zoom: (art: HTMLElement) => Zoom | null
  /** La page d'un projet : son diorama en grand dans `host`, rendu par le moteur de la salle (déplacé, pas
   *  recréé). `thumb` reçoit l'image fixe d'une autre carte (le projet suivant). Résout false si le diorama ne
   *  peut pas être rendu : la page garde alors la scène 2D. */
  page: (id: string, host: HTMLElement, thumb?: { id: string; canvas: HTMLCanvasElement }) => Promise<boolean>
  /** La page se ferme : le moteur revient à la taille des cartes. */
  unpage: () => void
}

/** Monte les dioramas dans les cartes de `root`. Renvoie null si le navigateur n'a pas WebGL 2 ;
 *  `fallback(el)` remonte la scène 2D d'une carte (son .pc-win) quand son diorama ne peut pas se construire. */
export function mountDioramas(root: HTMLElement, fallback: (el: HTMLElement) => void): Hall | null {
  // le type peut exister sans qu'on obtienne de contexte (3D désactivée, pilote bloqué) : on essaie pour de vrai
  if (!canRender3D()) return null
  const cards: Card[] = [...root.querySelectorAll<HTMLElement>('.pc-art[data-scene]')].map((art, i) => {
    const snap = document.createElement('canvas')
    snap.className = 'dio'
    snap.setAttribute('aria-hidden', 'true')
    art.appendChild(snap)
    return { i, id: art.dataset.scene!, art, snap, g: snap.getContext('2d')!, dio: null, t: 4 + i * 1.7, dirty: true, failed: false }
  })
  const lite = innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4
  let gr: GlyphRenderer | null = null
  let canvas: HTMLCanvasElement | null = null
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 40)
  let W = 0, H = 0, live = -1, last = 0, onScreen = false, dead = false, ready = false
  const PR = Math.min(devicePixelRatio || 1, lite ? 1.25 : 1.5)
  let starting: Promise<void> | null = null
  const state = { show: false, center: -1 }
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 }

  const giveUp = (c: Card) => { c.failed = true; c.dio = null; c.snap.remove(); const win = c.art.closest<HTMLElement>('.pc-win'); if (win) fallback(win) }

  async function start() {
    await document.fonts.load('10px "Departure Mono"').catch(() => null)
    try {
      canvas = document.createElement('canvas')
      canvas.className = 'dio dio-live'
      canvas.setAttribute('aria-hidden', 'true')
      gr = new GlyphRenderer(canvas, scene, camera, { cell: 8, ss: lite ? 1 : 2, bloom: 0.42, bloomRadius: 0.3, bloomThreshold: 0.86, bg: new THREE.Color(BG), gain: 2.15, boost: 2.9, sat: 1, jitter: 0.3 })
      gr.renderer.setPixelRatio(PR)
    } catch {
      dead = true
      cards.forEach(giveUp)
      return
    }
    for (const c of cards) {
      try {
        c.dio = build(c.id)
        if (!c.dio) { giveUp(c); continue }
        c.dio.root.visible = false; c.dio.ov.visible = false
        scene.add(c.dio.root); gr.overlay.add(c.dio.ov)
      } catch { giveUp(c) }
    }
    // les shaders se compilent en tâche de fond (le voyage ne doit pas hoqueter pendant que la salle se prépare)
    if (gr.renderer.extensions.has('KHR_parallel_shader_compile')) {
      try {
        for (const c of cards) if (c.dio) c.dio.root.visible = true
        await gr.renderer.compileAsync(scene, camera)
      } catch { /* ils se compileront au premier rendu */ }
    }
    for (const c of cards) if (c.dio) c.dio.root.visible = false
    ready = true
    resize()
    new ResizeObserver(() => resize()).observe(cards[0].art)
    idle()
  }
  const ensure = () => (starting ??= start())

  // la taille des cartes (une page ouverte garde le moteur à sa taille : la salle attend qu'elle se ferme)
  function resize(force = false) {
    if (!gr || !ready || pg) return
    const a = cards[0].art
    const w = a.clientWidth, h = a.clientHeight
    if (!w || !h || (!force && w === W && h === H)) return
    W = w; H = h
    gr.renderer.setPixelRatio(PR)
    gr.p.cell = w < 320 ? 7 : 8
    gr.setSize(w, h)
    gr.regrid()
    const s = gr.renderer.getDrawingBufferSize(new THREE.Vector2())
    // une image fixe n'est refaite que si sa taille change (au retour d'une page projet, elles restent bonnes)
    for (const c of cards) {
      if (c.snap.width !== s.x || c.snap.height !== s.y) { c.snap.width = s.x; c.snap.height = s.y; c.dirty = true }
      if (c.dio) c.dio.fit = null
    }
    if (live >= 0) draw(cards[live], true)
  }

  // ce que le rendu des dioramas change dans les uniformes partagés, pour le remettre en place après
  const keep = (() => {
    const L = LIGHTS
    const moonDir = V(), moonCol = new THREE.Color(), amb = new THREE.Color(), fogCol = new THREE.Color(), fog = new THREE.Vector2()
    const fillDir = V(), fillCol = new THREE.Color(), fogSun = new THREE.Color()
    let rimSun = 0, fogSunK = 0
    const pt = L.uPt.value.map((v) => v.clone()), ptc = L.uPtC.value.map((v) => v.clone()), blob = L.uBlob.value.map((v) => v.clone())
    let rim = 0, far = 0
    return {
      save() {
        moonDir.copy(L.uMoonDir.value); moonCol.copy(L.uMoonCol.value); amb.copy(L.uAmb.value); fogCol.copy(L.uFogCol.value); fog.copy(L.uFog.value)
        rim = L.uRim.value; far = L.uFar.value
        fillDir.copy(L.uFillDir.value); fillCol.copy(L.uFillCol.value); fogSun.copy(L.uFogSun.value); rimSun = L.uRimSun.value; fogSunK = L.uFogSunK.value
        pt.forEach((v, i) => v.copy(L.uPt.value[i])); ptc.forEach((v, i) => v.copy(L.uPtC.value[i])); blob.forEach((v, i) => v.copy(L.uBlob.value[i]))
      },
      restore() {
        L.uMoonDir.value.copy(moonDir); L.uMoonCol.value.copy(moonCol); L.uAmb.value.copy(amb); L.uFogCol.value.copy(fogCol); L.uFog.value.copy(fog)
        L.uRim.value = rim; L.uFar.value = far
        L.uFillDir.value.copy(fillDir); L.uFillCol.value.copy(fillCol); L.uFogSun.value.copy(fogSun); L.uRimSun.value = rimSun; L.uFogSunK.value = fogSunK
        pt.forEach((v, i) => L.uPt.value[i].copy(v)); ptc.forEach((v, i) => L.uPtC.value[i].copy(v)); blob.forEach((v, i) => L.uBlob.value[i].copy(v))
      },
    }
  })()

  // la lumière de la salle, à l'heure bleue comme le voyage : le couchant derrière (un contour chaud), le ciel
  // froid en appoint de face, l'appoint chaud devant, la lumière propre de l'objet (fenêtre, écran, lampe)
  const tmp = V()
  function lights(b: Built) {
    LIGHTS.uMoonDir.value.set(-0.5, 0.75, -0.45).normalize()
    LIGHTS.uMoonCol.value.setRGB(0.34, 0.25, 0.34)
    LIGHTS.uAmb.value.setRGB(0.022, 0.022, 0.04)
    LIGHTS.uFillDir.value.set(0.4, 0.5, 0.75).normalize()
    LIGHTS.uFillCol.value.setRGB(0.05, 0.07, 0.15)
    LIGHTS.uRimSun.value = 0
    LIGHTS.uFogSunK.value = 0
    LIGHTS.uFogCol.value.setRGB(0.02, 0.016, 0.03)
    LIGHTS.uFog.value.set(40, 80)
    LIGHTS.uFar.value = 20
    LIGHTS.uRim.value = 0.75
    for (let i = 0; i < MAX_PTS; i++) LIGHTS.uPtC.value[i].w = 0
    b.lights.slice(0, MAX_PTS).forEach((l, i) => {
      tmp.copy(l.p)
      if (l.local) tmp.applyMatrix4(b.root.matrixWorld)
      setPoint(i, tmp, l.r, l.col, l.k)
    })
    for (let i = 0; i < 4; i++) {
      const o = b.blobs[i]
      if (!o) { LIGHTS.uBlob.value[i].set(0, 0, 1, 0); continue }
      tmp.set(o[0], 0, o[1]).applyMatrix4(b.root.matrixWorld)
      LIGHTS.uBlob.value[i].set(tmp.x, tmp.z, o[2], o[3])
    }
  }

  function pose(c: Card, interactive: boolean) {
    const b = c.dio!, d = b.def
    if (interactive) { ptr.x += (ptr.tx - ptr.x) * 0.15; ptr.y += (ptr.ty - ptr.y) * 0.15 }
    const px = interactive ? ptr.x : 0, py = interactive ? ptr.y : 0
    b.root.rotation.y = d.yaw + (reduced ? 0 : d.swing * Math.sin(c.t * 0.3)) + px * 0.24
    for (const f of b.anim) f(c.t)
    b.root.updateMatrixWorld(true)
    // les traits fins prennent la place de leur objet (le violon, l'écran, le téléphone)
    for (const l of b.ov.children) l.matrix.copy(((l.userData.parent as THREE.Object3D | undefined) ?? b.root).matrixWorld)
    if (!b.fit || b.fit.aspect !== camera.aspect) b.fit = fitOf(b, camera)
    const el = d.elev - py * 0.08
    const { target, dist } = b.fit
    camera.position.set(target.x, target.y + Math.sin(el) * dist, target.z + Math.cos(el) * dist)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
  }

  function draw(c: Card, interactive = false) {
    if (!gr || !c.dio) return
    for (const o of cards) if (o.dio) { const on = o === c; o.dio.root.visible = on; o.dio.ov.visible = on }
    pose(c, interactive)
    // les lumières sont partagées : on les rend telles qu'on les a trouvées (le voyage ne repose pas tout à
    // chaque image : ni le contre-jour, ni la couleur du brouillard, ni les ombres au sol)
    keep.save()
    lights(c.dio)
    gr.render()
    keep.restore()
  }
  function snap(c: Card) {
    if (!gr || !c.dio || !canvas || pg) return
    draw(c, c.i === live)
    c.g.clearRect(0, 0, c.snap.width, c.snap.height)
    c.g.drawImage(canvas, 0, 0, c.snap.width, c.snap.height)
    c.dirty = false
  }

  // la carte du centre prend le canvas du moteur ; celle qui part garde une image fixe, refaite à son départ
  function setLive(i: number) {
    if (i === live || !canvas) return
    if (live >= 0) { snap(cards[live]); canvas.remove() }
    live = -1
    ptr.x = ptr.y = ptr.tx = ptr.ty = 0
    const c = cards[i]
    if (i >= 0 && c?.dio) { live = i; snap(c); c.art.appendChild(canvas); last = performance.now() }
  }

  // en attendant la salle : les images fixes se préparent une par une, quand le navigateur a du temps
  const ric: (f: () => void) => void = 'requestIdleCallback' in window ? (f) => requestIdleCallback(() => f(), { timeout: 2000 }) : (f) => setTimeout(f, 120)
  function idle() {
    if (dead || pg) return // une page ouverte : la file reprend à sa fermeture
    const c = nextDirty()
    if (!c) return
    if (!state.show) snap(c)
    ric(idle)
  }
  function nextDirty() {
    let best: Card | null = null, bd = 1e9
    const ref = state.center >= 0 ? state.center : live >= 0 ? live : 0
    for (const c of cards) if (c.dirty && c.dio && c.i !== live) { const d = Math.abs(c.i - ref); if (d < bd) { bd = d; best = c } }
    return best
  }

  // ---------- la page d'un projet ----------
  // Le canvas du moteur passe dans l'en-tête de la page, à sa taille, avec des glyphes un peu plus grands. Le
  // plateau tourne comme sur la carte du centre (24 images par seconde au plus), seulement quand l'en-tête est à
  // l'écran ; mouvement réduit : une image fixe. Le pointeur l'incline, comme sur la carte.
  type Page = { c: Card; host: HTMLElement; vis: boolean; raf: number; ro: ResizeObserver; io: IntersectionObserver; off: () => void }
  let pg: Page | null = null, pageTok = 0
  function pageSize() {
    if (!gr || !pg) return
    const w = pg.host.clientWidth, h = pg.host.clientHeight
    if (!w || !h) return
    gr.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1.5 : 2))
    gr.p.cell = w < 420 ? 8 : w < 640 ? 9 : 10
    gr.setSize(w, h)
    gr.regrid()
    if (pg.c.dio) pg.c.dio.fit = null
    draw(pg.c, true)
  }
  function pageTick(now: number) {
    if (!pg) return
    pg.raf = 0
    if (!pg.vis || reduced || document.hidden) return
    pg.raf = requestAnimationFrame(pageTick)
    if (now - last < 1000 / 24 - 2) return
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    pg.c.t += dt
    draw(pg.c, true)
  }
  const kick = () => { if (pg && !pg.raf && pg.vis && !reduced) { last = performance.now(); pg.raf = requestAnimationFrame(pageTick) } }
  function unpage() {
    pageTok++
    if (!pg) return
    const p = pg
    pg = null
    if (p.raf) cancelAnimationFrame(p.raf)
    p.ro.disconnect(); p.io.disconnect(); p.off()
    // l'en-tête garde une image fixe de la dernière vue : la page peut rester à l'écran pendant la sortie (les glyphes
    // de la carte reviennent par-dessus elle), l'en-tête ne doit pas se vider d'un coup
    if (canvas && gr && p.c.dio && p.host.isConnected) {
      try {
        draw(p.c, true)
        const still = document.createElement('canvas')
        still.className = canvas.className
        still.setAttribute('aria-hidden', 'true')
        still.width = canvas.width; still.height = canvas.height
        still.style.cssText = canvas.style.cssText
        still.getContext('2d')!.drawImage(canvas, 0, 0)
        p.host.appendChild(still)
      } catch { /* l'en-tête se vide, rien de plus */ }
    }
    canvas?.remove()
    ptr.x = ptr.y = ptr.tx = ptr.ty = 0
    resize(true)
    idle()
  }
  async function page(id: string, host: HTMLElement, thumb?: { id: string; canvas: HTMLCanvasElement }) {
    unpage()
    const tok = pageTok
    await ensure()
    if (tok !== pageTok || !host.isConnected) return true // la page a changé entre-temps
    const c = cards.find((o) => o.id === id)
    if (dead || !gr || !canvas || !c?.dio) return false
    // la carte du centre rend son canvas (elle garde son image fixe), puis l'image du projet suivant, s'il en faut une
    setLive(-1)
    const tc = thumb && cards.find((o) => o.id === thumb.id)
    if (tc?.dio && thumb) {
      if (tc.dirty) snap(tc)
      if (!tc.dirty) {
        thumb.canvas.width = tc.snap.width; thumb.canvas.height = tc.snap.height
        thumb.canvas.getContext('2d')!.drawImage(tc.snap, 0, 0)
        thumb.canvas.classList.add('on')
      }
    }
    for (const o of cards) if (o.dio) { o.dio.root.visible = false; o.dio.ov.visible = false }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || reduced) return
      const r = host.getBoundingClientRect()
      ptr.tx = (e.clientX - r.left) / r.width - 0.5; ptr.ty = (e.clientY - r.top) / r.height - 0.5
    }
    const leave = () => { ptr.tx = 0; ptr.ty = 0 }
    host.addEventListener('pointermove', move)
    host.addEventListener('pointerleave', leave)
    pg = {
      c, host, vis: true, raf: 0,
      ro: new ResizeObserver(() => pageSize()),
      io: new IntersectionObserver(([en]) => { if (!pg) return; pg.vis = en.isIntersecting; kick() }),
      off: () => { host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave) },
    }
    ptr.x = ptr.y = ptr.tx = ptr.ty = 0
    host.appendChild(canvas)
    pageSize()
    pg.ro.observe(host)
    pg.io.observe(host)
    kick()
    return true
  }

  new IntersectionObserver(([en]) => { onScreen = en.isIntersecting }).observe(root)
  // le moteur se prépare quand la page a fini de charger (ou dès que la salle apparaît)
  const later = () => setTimeout(() => ric(() => { ensure() }), 1500)
  if (document.readyState === 'complete') later()
  else addEventListener('load', later, { once: true })

  if (import.meta.env.DEV) (window as any).__dioramas = { shot: async (i: number, t?: number) => { await ensure(); const c = cards[i]; if (t != null) c.t = t; snap(c); return c.snap.toDataURL() } }

  return {
    update(show, center) {
      state.show = show && onScreen
      state.center = center
      if (!gr || !ready) { if (state.show) ensure(); return }
      if (pg) return // une page projet a pris le moteur
      const want = state.show && center >= 0 && cards[center]?.dio ? center : -1
      if (want !== live) setLive(want)
      if (!state.show) return
      // une image fixe en retard, au plus une par image
      const c = nextDirty()
      if (c) snap(c)
      // la carte du centre : le plateau tourne, 24 images par seconde au plus
      if (live >= 0 && !reduced) {
        const now = performance.now()
        if (now - last >= 1000 / 24 - 2) {
          const dt = Math.min(0.1, (now - last) / 1000)
          last = now
          const lc = cards[live]
          lc.t += dt
          draw(lc, true)
        }
      }
    },
    pointer(art, x, y = 0.5) {
      if (reduced || live < 0 || cards[live].art !== art) return
      if (x === null) { ptr.tx = 0; ptr.ty = 0; return }
      ptr.tx = x - 0.5; ptr.ty = y - 0.5
    },
    page,
    unpage,
    zoom(art) {
      const c = cards.find((o) => o.art === art)
      if (!c || !c.dio || !gr || !canvas || !ready || pg) return null
      const R = c.snap.getBoundingClientRect()
      if (!R.width) return null
      // l'image de la carte telle qu'on la voit (avec sa lueur), puis une image trois fois plus fine et sans
      // lueur : les glyphes restent nets pendant qu'ils grossissent, et l'espace entre eux reste noir
      snap(c)
      const pr = gr.renderer.getPixelRatio(), bloom = gr.p.bloom
      gr.renderer.setPixelRatio(Math.min(4, pr * 3)); gr.setSize(W, H); gr.regrid()
      gr.p.bloom = 0
      draw(c, c.i === live)
      gr.p.bloom = bloom
      const hi = document.createElement('canvas')
      hi.width = canvas.width; hi.height = canvas.height
      const hg = hi.getContext('2d', { willReadFrequently: true })!
      hg.drawImage(canvas, 0, 0)
      const cp = (gr.glyphs.mat.uniforms.uCellPx.value as THREE.Vector2).clone()
      gr.renderer.setPixelRatio(pr); gr.setSize(W, H); gr.regrid()
      if (live === c.i) draw(c, true)
      const sx = R.width / hi.width, sy = R.height / hi.height
      const cw = cp.x * sx, ch = cp.y * sy
      const cols = Math.round(hi.width / cp.x), rows = Math.round(hi.height / cp.y)
      // le point visé : le cœur lumineux de la scène (barycentre de la lumière), calé entre deux colonnes de
      // caractères ; en grossissant, l'écran reste plein de glyphes (on ne plonge jamais dans le vide autour du décor)
      const img = hg.getImageData(0, 0, hi.width, hi.height).data
      let sw = 0, sx0 = 0, sy0 = 0
      const st = Math.max(2, Math.round(cp.x / 2))
      for (let y = 0; y < hi.height; y += st) for (let x = 0; x < hi.width; x += st) {
        const o = (y * hi.width + x) * 4, w = img[o] + img[o + 1] + img[o + 2]
        if (w < 60) continue
        sw += w; sx0 += x * w; sy0 += y * w
      }
      const mx = sw ? sx0 / sw : hi.width / 2, my = sw ? sy0 / sw : hi.height * 0.48
      const bi = Math.max(1, Math.min(cols - 2, Math.round(mx / cp.x) - 1)), bj = Math.max(1, Math.min(rows - 2, Math.floor(my / cp.y)))
      const fx = R.left + (bi + 1) * cw, fy = R.top + (bj + 0.5) * ch
      return {
        c: cw, fx, fy,
        draw(g, k, tx, ty, vw, vh) {
          // seule la partie visible de l'image est copiée (à fort grossissement, quelques pixels)
          const X = (x: number) => tx + (x - fx) * k, Y = (y: number) => ty + (y - fy) * k
          const x0 = Math.max(R.left, fx - tx / k), x1 = Math.min(R.right, fx + (vw - tx) / k)
          const y0 = Math.max(R.top, fy - ty / k), y1 = Math.min(R.bottom, fy + (vh - ty) / k)
          if (x1 <= x0 || y1 <= y0) return
          g.imageSmoothingEnabled = true
          g.imageSmoothingQuality = 'high'
          g.drawImage(hi, (x0 - R.left) / sx, (y0 - R.top) / sy, Math.max(1, (x1 - x0) / sx), Math.max(1, (y1 - y0) / sy), X(x0), Y(y0), (x1 - x0) * k, (y1 - y0) * k)
          // la lueur s'efface dans les premiers instants
          const a = 1 - Math.min(1, Math.log(k) / Math.log(4))
          if (a > 0.01) {
            const ox = c.snap.width / R.width, oy = c.snap.height / R.height
            g.globalAlpha = a
            g.drawImage(c.snap, (x0 - R.left) * ox, (y0 - R.top) * oy, Math.max(1, (x1 - x0) * ox), Math.max(1, (y1 - y0) * oy), X(x0), Y(y0), (x1 - x0) * k, (y1 - y0) * k)
            g.globalAlpha = 1
          }
        },
      }
    },
  }
}
