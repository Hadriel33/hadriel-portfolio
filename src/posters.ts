// Affiches en glyphes (réf. « noai », et l'affiche de Rhinov qu'Hadriel aime) : une forme simple, propre au
// projet, devient une affiche de points, de caractères, de traits ou de pixels, à la couleur du projet.
//
// Chaque projet a sa forme, dessinée ici en canvas, en blanc sur noir (le blanc devient l'encre) :
//   snipe   un terrain de padel vu de haut et l'horloge d'ouverture (la moitié du terrain s'allume à la seconde)
//   smash   un joueur en pixel art, la balle qui rebondit sur la vitre
//   echo    l'orbe, ses orbites et ses courbes de données
//   campus  les post-its
//   village une maison de village, un villageois, la fumée de la cheminée
//   nexta   un cockpit : trois jauges et une courbe
//   oae     un violon posé sur une portée où passent des notes
//   rhinov  le canapé dans sa pièce
//   audit   les coques de téléphone
// Une forme a une partie fixe (échantillonnée une fois par taille) et, si besoin, une partie vivante redessinée à
// chaque image sur une petite grille (une cellule = un pixel) : l'animation reste sobre et ne coûte presque rien.
//
// Source optionnelle : `public/sources/<id>.png` remplace la forme dessinée (liste lue au build, voir
// vite.config.ts). Ce n'est jamais une fausse capture : c'est une illustration assumée, en glyphes.
//
// Perf : une seule boucle pour toutes les affiches, 30 images par seconde au plus, coupée hors écran. Les points
// sont tirés d'un atlas pré-rendu (drawImage), rien n'est alloué à chaque image.
//
// posterZoom() sert à la transition d'entrée dans un projet (src/matrix.ts) : il redessine l'affiche d'une carte
// à n'importe quel grossissement, pour passer entre les caractères.
import SOURCES from 'virtual:poster-sources'

export type PosterMode = 'dots' | 'chars' | 'lines' | 'pixels'
type Area = { x: number; y: number; w: number; h: number }
type Shape = (g: CanvasRenderingContext2D, a: Area) => void
type Live = (g: CanvasRenderingContext2D, a: Area, t: number) => void

const MONO = '"Departure Mono", ui-monospace, monospace'
const RAMP = ' .:-=+*#%@'
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const TAU = Math.PI * 2

// ---------- outils de dessin ----------
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const grey = (v: number) => { const c = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${c},${c},${c})` }
const fract = (x: number) => x - Math.floor(x)
const sm = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }

// ---------- Padel Snipe : le terrain vu de haut, l'horloge d'ouverture ----------
// Le terrain est en légère perspective (le fond plus étroit). u : longueur (0 à 1, filet à 0,5), v : largeur.
function courtMap(a: Area) {
  const W = a.w * 0.74, H = a.h * 0.62, x0 = a.x + a.w * 0.02, y0 = a.y + a.h * 0.32
  return (u: number, v: number): [number, number] => {
    const k = 0.8 + 0.2 * v
    return [x0 + W * 0.5 + (u - 0.5) * W * k, y0 + v * H]
  }
}
const snipe: Shape = (g, a) => {
  const P = courtMap(a)
  const quad = (u0: number, v0: number, u1: number, v1: number) => { g.beginPath(); g.moveTo(...P(u0, v0)); g.lineTo(...P(u1, v0)); g.lineTo(...P(u1, v1)); g.lineTo(...P(u0, v1)); g.closePath() }
  const line = (u0: number, v0: number, u1: number, v1: number, w: number, c: number) => { g.strokeStyle = grey(c); g.lineWidth = w; g.beginPath(); g.moveTo(...P(u0, v0)); g.lineTo(...P(u1, v1)); g.stroke() }
  // le sol, un peu plus clair vers nous
  const fl = g.createLinearGradient(0, P(0, 0)[1], 0, P(0, 1)[1])
  fl.addColorStop(0, grey(0.1)); fl.addColorStop(1, grey(0.2))
  g.fillStyle = fl; quad(0, 0, 1, 1); g.fill()
  const lw = Math.max(1.5, a.w * 0.011)
  // vitres du fond (les deux petits côtés) et grillage sur les grands côtés
  line(0, 0, 0, 1, lw * 2.6, 0.75); line(1, 0, 1, 1, lw * 2.6, 0.75)
  g.setLineDash([lw * 1.2, lw * 1.6]); line(0, 0, 1, 0, lw * 1.4, 0.4); line(0, 1, 1, 1, lw * 1.4, 0.45); g.setLineDash([])
  // lignes de service et ligne centrale
  line(0.1525, 0, 0.1525, 1, lw, 0.8); line(0.8475, 0, 0.8475, 1, lw, 0.8)
  line(0.1525, 0.5, 0.8475, 0.5, lw, 0.8)
  // le filet et ses poteaux
  line(0.5, -0.04, 0.5, 1.04, lw * 2, 1)
  g.fillStyle = grey(1)
  for (const v of [-0.05, 1.05]) { const [x, y] = P(0.5, v); g.beginPath(); g.arc(x, y, lw * 1.6, 0, TAU); g.fill() }
}
const snipeLive: Live = (g, a, t) => {
  const P = courtMap(a)
  // l'horloge : la trotteuse fait un tour en 8 s ; quand elle passe midi, le créneau s'ouvre et la moitié droite
  // du terrain s'allume, puis s'éteint doucement
  const s = Math.min(a.w, a.h)
  const cx = a.x + a.w * 0.82, cy = a.y + a.h * 0.22, r = s * 0.2
  const ph = fract(t / 8)
  const flash = Math.exp(-ph * 4.5)
  g.fillStyle = grey(0.22 + 0.5 * flash)
  g.beginPath(); g.moveTo(...P(0.5, 0)); g.lineTo(...P(1, 0)); g.lineTo(...P(1, 1)); g.lineTo(...P(0.5, 1)); g.closePath(); g.fill()
  g.fillStyle = grey(0); g.beginPath(); g.arc(cx, cy, r * 1.12, 0, TAU); g.fill()
  g.strokeStyle = grey(0.9); g.lineWidth = s * 0.03; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke()
  g.fillStyle = grey(0.85)
  for (let i = 0; i < 12; i++) { const an = (i / 12) * TAU; const k = i % 3 ? 0.06 : 0.11; g.save(); g.translate(cx + Math.sin(an) * r * 0.82, cy - Math.cos(an) * r * 0.82); g.rotate(an); g.fillRect(-s * 0.008, -s * k * 0.5, s * 0.016, s * k); g.restore() }
  const hand = (an: number, len: number, w: number, c: number) => { g.strokeStyle = grey(c); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(an) * len, cy - Math.cos(an) * len); g.stroke() }
  hand(-0.0001, r * 0.6, s * 0.03, 0.8)
  hand(ph * TAU, r * 0.86, s * 0.014, 1)
  g.fillStyle = grey(1); g.beginPath(); g.arc(cx, cy, s * 0.025, 0, TAU); g.fill()
}

// ---------- Padel Snipe Smash : un joueur en pixel art, la balle sur la vitre ----------
const SPRITE = [
  '....hhh....',
  '...hhhhh...',
  '...ffff....',
  '...fefe....',
  '...ffff....',
  '..ttttt..r.',
  '.ttttttt.rr',
  '.t.tttt.rrr',
  '.f.tttt..r.',
  '...tttt....',
  '...llll....',
  '...ll.ll...',
  '..ll...ll..',
  '..ll...ll..',
  '.ss....ss..',
]
const SPV: Record<string, number> = { h: 0.55, f: 0.85, e: 0.15, t: 1, l: 0.5, s: 0.8, r: 0.95 }
function smashGeo(a: Area) {
  const floor = a.y + a.h * 0.9, px = a.h * 0.048
  return { floor, px, glass: a.x + a.w * 0.9, net: a.x + a.w * 0.52, sx: a.x + a.w * 0.08, sy: floor - SPRITE.length * px }
}
const smash: Shape = (g, a) => {
  const G = smashGeo(a)
  // sol et vitre du fond (deux panneaux, des reflets en biais)
  g.fillStyle = grey(0.5); g.fillRect(a.x, G.floor, a.w, a.h * 0.05)
  g.fillStyle = grey(0.18); g.fillRect(a.x, G.floor + a.h * 0.05, a.w, a.h * 0.05)
  const gw = a.w * 0.08
  g.fillStyle = grey(0.12); g.fillRect(G.glass, a.y + a.h * 0.08, gw, G.floor - a.y - a.h * 0.08)
  g.fillStyle = grey(0.55)
  g.fillRect(G.glass, a.y + a.h * 0.08, gw, G.px * 0.7); g.fillRect(G.glass, a.y + a.h * 0.49, gw, G.px * 0.6)
  g.fillRect(G.glass, a.y + a.h * 0.08, G.px * 0.7, G.floor - a.y - a.h * 0.08)
  g.fillStyle = grey(0.3)
  for (const k of [0.2, 0.6]) g.fillRect(G.glass + gw * 0.35, a.y + a.h * k, G.px * 0.6, a.h * 0.16)
  // le filet : poteau et mailles
  const nh = a.h * 0.2
  g.fillStyle = grey(0.7); g.fillRect(G.net, G.floor - nh, G.px * 0.8, nh)
  g.fillStyle = grey(0.32)
  for (let i = 0; i < 4; i++) g.fillRect(G.net - a.w * 0.07 + i * a.w * 0.035, G.floor - nh * 0.9, G.px * 0.45, nh * 0.9)
  g.fillRect(G.net - a.w * 0.08, G.floor - nh, a.w * 0.09, G.px * 0.6)
  // le joueur
  SPRITE.forEach((row, j) => [...row].forEach((c, i) => { if (c === '.') return; g.fillStyle = grey(SPV[c]); g.fillRect(G.sx + i * G.px, G.sy + j * G.px, G.px + 0.5, G.px + 0.5) }))
}
const smashLive: Live = (g, a, t) => {
  const G = smashGeo(a)
  // un échange en 3 s : frappe, la balle file vers la vitre, rebondit, retombe au sol près du filet
  const ph = fract(t / 3)
  const start = { x: G.sx + 10.5 * G.px, y: G.sy + 6 * G.px }, hit = { x: G.glass - G.px, y: a.y + a.h * 0.36 }, land = { x: G.net + a.w * 0.12, y: G.floor - G.px }
  const at = (p: number) => {
    if (p < 0.5) { const k = p / 0.5; return { x: start.x + (hit.x - start.x) * k, y: start.y + (hit.y - start.y) * k - Math.sin(Math.PI * k) * a.h * 0.16 } }
    const k = (p - 0.5) / 0.5
    return { x: hit.x + (land.x - hit.x) * k, y: hit.y + (land.y - hit.y) * k * k }
  }
  const bs = G.px * 1.5
  for (let i = 5; i >= 0; i--) {
    const p = ph - i * 0.02
    if (p < 0) continue
    const q = at(p)
    g.fillStyle = grey(i ? 0.5 - i * 0.07 : 1)
    const s = i ? bs * 0.7 : bs
    g.fillRect(q.x - s / 2, q.y - s / 2, s, s)
  }
  // la vitre s'allume au choc
  const f = Math.max(0, 1 - Math.abs(ph - 0.5) * 9)
  if (f > 0) { g.fillStyle = grey(0.35 + 0.6 * f); g.fillRect(hit.x - G.px * 0.5, hit.y - a.h * 0.12, G.px * 1.2, a.h * 0.24) }
}

// ---------- Village Vivant : une maison, un villageois, la fumée ----------
function villageGeo(a: Area) {
  const b = a.h * 0.055 // un bloc
  const ground = a.y + a.h * 0.9
  return { b, ground, hx: a.x + a.w * 0.42, hw: b * 7, hh: b * 5 }
}
const village: Shape = (g, a) => {
  const { b, ground, hx, hw, hh } = villageGeo(a)
  // l'herbe et la terre
  for (let i = 0; i * b < a.w; i++) { g.fillStyle = grey(i % 2 ? 0.42 : 0.36); g.fillRect(a.x + i * b, ground, b + 0.5, b) }
  g.fillStyle = grey(0.16); g.fillRect(a.x, ground + b, a.w, a.h * 0.1)
  // les murs en blocs, un sur deux un peu plus clair
  const top = ground - hh
  for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { g.fillStyle = grey((i + j) % 2 ? 0.46 : 0.38); g.fillRect(hx + i * b, top + j * b, b + 0.5, b + 0.5) }
  // le toit en escalier
  for (let k = 0; k < 4; k++) { g.fillStyle = grey(0.7 - k * 0.03); g.fillRect(hx - b + k * b, top - (k + 1) * b, hw + 2 * b - 2 * k * b, b + 0.5) }
  // la cheminée, la porte, la fenêtre (allumée dans la partie vivante)
  g.fillStyle = grey(0.52); g.fillRect(hx + 5 * b, top - 4 * b, b, 2.2 * b)
  g.fillStyle = grey(0.02); g.fillRect(hx + 1 * b, top + 2 * b, b * 1.4, b * 3)
  g.fillStyle = grey(0.8); g.fillRect(hx + 2.1 * b, top + 3.4 * b, b * 0.25, b * 0.25)
  g.fillStyle = grey(0.06); g.fillRect(hx + 3.6 * b, top + 1.2 * b, b * 2.2, b * 1.8)
  // un arbre à droite
  g.fillStyle = grey(0.3); g.fillRect(hx + 9.6 * b, ground - 3 * b, b, 3 * b)
  for (const [i, j, v] of [[8.6, -6, 0.55], [9.6, -6, 0.6], [10.6, -6, 0.5], [8.6, -5, 0.6], [9.6, -5, 0.66], [10.6, -5, 0.58], [9.6, -7, 0.5], [8.6, -4, 0.5], [10.6, -4, 0.52]] as const) { g.fillStyle = grey(v); g.fillRect(hx + i * b, ground + j * b, b + 0.5, b + 0.5) }
  // le villageois : grosse tête, long nez, sourcil unique, robe, bras croisés
  const vx = a.x + a.w * 0.1, s = b * 0.9
  const px = (i: number, j: number, w: number, h: number, v: number) => { g.fillStyle = grey(v); g.fillRect(vx + i * s, ground + j * s, w * s + 0.5, h * s + 0.5) }
  px(0, -9.5, 3, 3, 0.78)
  px(0.2, -8.6, 2.6, 0.45, 0.12)
  px(1.15, -8.1, 0.7, 1.9, 0.95)
  px(0.25, -7.9, 0.5, 0.5, 0.05); px(2.25, -7.9, 0.5, 0.5, 0.05)
  px(-0.2, -6.5, 3.4, 6.5, 0.5)
  px(-0.4, -5.3, 3.8, 1.2, 0.64)
}
const villageLive: Live = (g, a, t) => {
  const { b, ground, hx, hh } = villageGeo(a)
  const top = ground - hh
  // la fenêtre, une lumière qui vacille un peu
  const v = 0.78 + 0.16 * Math.sin(t * 2.3) * Math.sin(t * 0.7 + 1)
  g.fillStyle = grey(v)
  g.fillRect(hx + 3.75 * b, top + 1.35 * b, b * 0.9, b * 0.7); g.fillRect(hx + 4.75 * b, top + 1.35 * b, b * 0.9, b * 0.7)
  g.fillRect(hx + 3.75 * b, top + 2.15 * b, b * 0.9, b * 0.7); g.fillRect(hx + 4.75 * b, top + 2.15 * b, b * 0.9, b * 0.7)
  // la fumée : quatre blocs qui montent, dérivent et s'effacent
  for (let i = 0; i < 4; i++) {
    const p = fract(t / 4.5 + i / 4)
    const x = hx + 5 * b + Math.sin(p * 4 + i) * b * 0.6 + p * b * 1.4
    const y = top - 4.4 * b - p * a.h * 0.3
    const s = b * (0.6 + p * 0.6)
    g.fillStyle = grey(0.62 * (1 - p))
    g.fillRect(x, y, s, s)
  }
}

// ---------- Nexta : un cockpit, trois jauges et une courbe ----------
const GAUGE = [0.28, 0.6, 0.82]
function nextaGeo(a: Area) {
  const r = Math.min(a.w * 0.13, a.h * 0.22)
  return { r, cy: a.y + a.h * 0.36, cx: [0.2, 0.5, 0.8].map((k) => a.x + a.w * k), y0: a.y + a.h * 0.62, y1: a.y + a.h * 0.94 }
}
const CURVE = [0.32, 0.36, 0.3, 0.42, 0.4, 0.52, 0.48, 0.6, 0.66, 0.62, 0.74, 0.8]
const nexta: Shape = (g, a) => {
  const G = nextaGeo(a)
  G.cx.forEach((cx) => {
    g.lineCap = 'butt'
    g.strokeStyle = grey(0.42); g.lineWidth = G.r * 0.3; g.beginPath(); g.arc(cx, G.cy, G.r, Math.PI, TAU); g.stroke()
    g.fillStyle = grey(0.95)
    for (let i = 0; i <= 10; i++) { const an = Math.PI + (i / 10) * Math.PI; const k = i % 5 ? 0.16 : 0.3; g.save(); g.translate(cx + Math.cos(an) * G.r * 1.34, G.cy + Math.sin(an) * G.r * 1.34); g.rotate(an + Math.PI / 2); g.fillRect(-G.r * 0.05, -G.r * k / 2, G.r * 0.1, G.r * k); g.restore() }
  })
  // la courbe : un trait de base, l'aire, la ligne
  const X = (i: number) => a.x + a.w * (0.04 + (i / (CURVE.length - 1)) * 0.92), Y = (v: number) => G.y1 - v * (G.y1 - G.y0)
  g.fillStyle = grey(0.35); g.fillRect(a.x + a.w * 0.04, G.y1, a.w * 0.92, Math.max(1.5, a.h * 0.008))
  g.beginPath(); CURVE.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)))); g.lineTo(X(CURVE.length - 1), G.y1); g.lineTo(X(0), G.y1); g.closePath()
  g.fillStyle = grey(0.3); g.fill()
  g.beginPath(); CURVE.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v))))
  g.strokeStyle = grey(1); g.lineWidth = Math.max(2, a.h * 0.03); g.lineJoin = 'round'; g.stroke()
}
const nextaLive: Live = (g, a, t) => {
  const G = nextaGeo(a)
  G.cx.forEach((cx, i) => {
    const k = GAUGE[i] + Math.sin(t * 0.8 + i * 1.7) * 0.05
    // l'arc rempli jusqu'à la valeur, puis l'aiguille
    g.strokeStyle = grey(0.9); g.lineWidth = G.r * 0.3; g.lineCap = 'butt'; g.beginPath(); g.arc(cx, G.cy, G.r, Math.PI, Math.PI + k * Math.PI); g.stroke()
    const an = Math.PI + k * Math.PI
    g.strokeStyle = grey(1); g.lineWidth = G.r * 0.14; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, G.cy); g.lineTo(cx + Math.cos(an) * G.r * 0.95, G.cy + Math.sin(an) * G.r * 0.95); g.stroke()
    g.fillStyle = grey(1); g.beginPath(); g.arc(cx, G.cy, G.r * 0.14, 0, TAU); g.fill()
  })
  // un curseur parcourt la courbe, avec son repère vertical
  const n = CURVE.length - 1, p = fract(t / 7) * n, i = Math.floor(p), f = p - i
  const v = CURVE[i] + (CURVE[Math.min(n, i + 1)] - CURVE[i]) * f
  const x = a.x + a.w * (0.04 + (p / n) * 0.92), y = G.y1 - v * (G.y1 - G.y0)
  g.fillStyle = grey(0.4); g.fillRect(x - 1, G.y0 - a.h * 0.04, Math.max(1.5, a.w * 0.005), G.y1 - G.y0 + a.h * 0.04)
  g.fillStyle = grey(1); g.beginPath(); g.arc(x, y, a.h * 0.03, 0, TAU); g.fill()
}

// ---------- Orchestre à l'École : un violon sur une portée ----------
function staff(a: Area) { const top = a.y + a.h * 0.26, gap = a.h * 0.085; return { top, gap, lines: [0, 1, 2, 3, 4].map((i) => top + i * gap) } }
const oae: Shape = (g, a) => {
  const S = staff(a)
  g.fillStyle = grey(0.32)
  for (const y of S.lines) g.fillRect(a.x, y, a.w, Math.max(1.5, a.h * 0.01))
  // le violon, incliné, à droite
  const s = a.h
  g.save(); g.translate(a.x + a.w * 0.7, a.y + a.h * 0.56); g.rotate(-0.42)
  const body = (y: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(0, y, rx, ry, 0, 0, TAU); g.fill() }
  const gr = g.createLinearGradient(-s * 0.2, -s * 0.3, s * 0.2, s * 0.3)
  gr.addColorStop(0, grey(0.95)); gr.addColorStop(1, grey(0.62))
  g.fillStyle = gr
  body(-s * 0.13, s * 0.15, s * 0.14); body(s * 0.15, s * 0.19, s * 0.17)
  g.fillRect(-s * 0.1, -s * 0.06, s * 0.2, s * 0.12)
  // la taille (les deux creux du violon)
  g.fillStyle = grey(0)
  g.beginPath(); g.ellipse(-s * 0.14, s * 0.01, s * 0.045, s * 0.06, 0, 0, TAU); g.fill()
  g.beginPath(); g.ellipse(s * 0.14, s * 0.01, s * 0.045, s * 0.06, 0, 0, TAU); g.fill()
  // les ouïes, le manche, le chevalet, la volute
  g.strokeStyle = grey(0.05); g.lineWidth = s * 0.016
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * s * 0.07, -s * 0.02); g.bezierCurveTo(sx * s * 0.1, s * 0.05, sx * s * 0.04, s * 0.1, sx * s * 0.075, s * 0.17); g.stroke() }
  g.fillStyle = grey(0.62); g.fillRect(-s * 0.03, -s * 0.52, s * 0.06, s * 0.5)
  g.fillStyle = grey(0.2); g.fillRect(-s * 0.018, -s * 0.5, s * 0.036, s * 0.62)
  g.fillStyle = grey(0.8); g.fillRect(-s * 0.06, s * 0.07, s * 0.12, s * 0.018)
  g.fillStyle = grey(0.7); g.beginPath(); g.arc(0, -s * 0.56, s * 0.04, 0, TAU); g.fill()
  g.fillStyle = grey(0.85); g.fillRect(-s * 0.05, s * 0.27, s * 0.1, s * 0.04)
  g.restore()
  // l'archet, en travers à gauche
  g.strokeStyle = grey(0.7); g.lineWidth = Math.max(1.5, s * 0.012)
  g.beginPath(); g.moveTo(a.x + a.w * 0.08, a.y + a.h * 0.92); g.lineTo(a.x + a.w * 0.56, a.y + a.h * 0.12); g.stroke()
}
const NOTES = [0, 2, 1, 3, 2, 4, 3, 1]
const oaeLive: Live = (g, a, t) => {
  const S = staff(a)
  const s = a.h
  // des notes défilent de droite à gauche sur la portée, en boucle
  NOTES.forEach((step, i) => {
    const p = fract(t / 16 + i / NOTES.length)
    const x = a.x + a.w * (1.05 - p * 1.15)
    const y = S.top + step * S.gap * 0.5 + S.gap * 0.5
    g.fillStyle = grey(0.95)
    g.save(); g.translate(x, y); g.rotate(-0.35); g.beginPath(); g.ellipse(0, 0, s * 0.032, s * 0.024, 0, 0, TAU); g.fill(); g.restore()
    g.fillRect(x + s * 0.026, y - s * 0.14, Math.max(1.5, s * 0.01), s * 0.14)
  })
  // les cordes vibrent : quatre fils sur le violon
  g.save(); g.translate(a.x + a.w * 0.7, a.y + a.h * 0.56); g.rotate(-0.42)
  g.strokeStyle = grey(1); g.lineWidth = Math.max(1, s * 0.006)
  for (let k = 0; k < 4; k++) { const o = (k - 1.5) * s * 0.013 + Math.sin(t * 30 + k) * s * 0.0025; g.beginPath(); g.moveTo(o, -s * 0.5); g.lineTo(o, s * 0.27); g.stroke() }
  g.restore()
}

// ---------- Rhinov : une pièce, une fenêtre, un canapé, une lampe, une plante ----------
const room: Shape = (g, a) => {
  const X = (u: number) => a.x + u * a.w, Y = (v: number) => a.y + v * a.h
  g.fillStyle = grey(0.07); g.fillRect(X(0.16), Y(0.08), a.w * 0.68, a.h * 0.6)
  g.fillStyle = grey(0.03)
  g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(0.16), Y(0.08)); g.lineTo(X(0.16), Y(0.68)); g.lineTo(X(0), Y(0.9)); g.fill()
  g.beginPath(); g.moveTo(X(1), Y(0)); g.lineTo(X(0.84), Y(0.08)); g.lineTo(X(0.84), Y(0.68)); g.lineTo(X(1), Y(0.9)); g.fill()
  const fl = g.createLinearGradient(0, Y(0.68), 0, Y(1))
  fl.addColorStop(0, grey(0.14)); fl.addColorStop(1, grey(0.3))
  g.fillStyle = fl
  g.beginPath(); g.moveTo(X(0.16), Y(0.68)); g.lineTo(X(0.84), Y(0.68)); g.lineTo(X(1), Y(0.9)); g.lineTo(X(1), Y(1)); g.lineTo(X(0), Y(1)); g.lineTo(X(0), Y(0.9)); g.fill()
  g.strokeStyle = grey(0.04); g.lineWidth = Math.max(1, a.w / 250)
  for (let i = 0; i <= 8; i++) { const u = i / 8; g.beginPath(); g.moveTo(X(0.16 + u * 0.68), Y(0.68)); g.lineTo(X(-0.2 + u * 1.4), Y(1)); g.stroke() }
  g.fillStyle = grey(0.95)
  g.beginPath(); g.moveTo(X(0.03), Y(0.16)); g.lineTo(X(0.12), Y(0.2)); g.lineTo(X(0.12), Y(0.52)); g.lineTo(X(0.03), Y(0.58)); g.fill()
  g.fillStyle = grey(0.62)
  g.beginPath(); g.moveTo(X(0.16), Y(0.74)); g.lineTo(X(0.42), Y(0.74)); g.lineTo(X(0.5), Y(0.92)); g.lineTo(X(0.12), Y(0.92)); g.fill()
  g.fillStyle = grey(0.55); g.fillRect(X(0.38), Y(0.18), a.w * 0.2, a.h * 0.15)
  g.fillStyle = grey(0.3); g.fillRect(X(0.395), Y(0.2), a.w * 0.17, a.h * 0.11)
  g.fillStyle = grey(0.55); rr(g, X(0.3), Y(0.42), a.w * 0.44, a.h * 0.16, a.w * 0.02); g.fill()
  g.fillStyle = grey(0.78); rr(g, X(0.3), Y(0.54), a.w * 0.44, a.h * 0.1, a.w * 0.015); g.fill()
  g.fillStyle = grey(0.42); g.fillRect(X(0.3), Y(0.63), a.w * 0.44, a.h * 0.06)
  g.fillStyle = grey(0.66); rr(g, X(0.27), Y(0.48), a.w * 0.05, a.h * 0.2, a.w * 0.015); g.fill(); rr(g, X(0.72), Y(0.48), a.w * 0.05, a.h * 0.2, a.w * 0.015); g.fill()
  g.fillStyle = grey(0.92); rr(g, X(0.34), Y(0.45), a.w * 0.11, a.h * 0.1, a.w * 0.015); g.fill(); rr(g, X(0.58), Y(0.45), a.w * 0.11, a.h * 0.1, a.w * 0.015); g.fill()
  g.fillStyle = grey(0.2); g.fillRect(X(0.32), Y(0.69), a.w * 0.015, a.h * 0.03); g.fillRect(X(0.71), Y(0.69), a.w * 0.015, a.h * 0.03)
  g.fillStyle = grey(0.5); g.fillRect(X(0.8), Y(0.3), a.w * 0.006, a.h * 0.42)
  g.fillStyle = grey(1); g.beginPath(); g.moveTo(X(0.775), Y(0.3)); g.lineTo(X(0.835), Y(0.3)); g.lineTo(X(0.82), Y(0.22)); g.lineTo(X(0.79), Y(0.22)); g.fill()
  g.fillStyle = grey(0.5); g.fillRect(X(0.2), Y(0.62), a.w * 0.05, a.h * 0.08)
  g.fillStyle = grey(0.7)
  for (let i = 0; i < 7; i++) { const t = i / 6; g.beginPath(); g.ellipse(X(0.225 + (t - 0.5) * 0.07), Y(0.55 - Math.sin(t * Math.PI) * 0.07), a.w * 0.012, a.h * 0.06, (t - 0.5) * 1.2, 0, Math.PI * 2); g.fill() }
}

// ---------- MaCoque : une coque de téléphone inclinée et une seconde derrière ----------
const phoneCase: Shape = (g, a) => {
  const s = Math.min(a.w / 0.55, a.h / 0.92)
  const cw = s * 0.36, ch = s * 0.74, r = s * 0.06
  const one = (cx: number, cy: number, rot: number, k: number) => {
    g.save(); g.translate(cx, cy); g.rotate(rot)
    const body = g.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2)
    body.addColorStop(0, grey(0.78 * k)); body.addColorStop(0.55, grey(0.55 * k)); body.addColorStop(1, grey(0.7 * k))
    g.fillStyle = body; rr(g, -cw / 2, -ch / 2, cw, ch, r); g.fill()
    g.strokeStyle = grey(1 * k); g.lineWidth = s * 0.02; rr(g, -cw / 2, -ch / 2, cw, ch, r); g.stroke()
    g.fillStyle = grey(0); rr(g, -cw / 2 + s * 0.03, -ch / 2 + s * 0.03, s * 0.19, s * 0.19, s * 0.045); g.fill()
    for (const [ox, oy] of [[0.075, 0.075], [0.175, 0.075], [0.125, 0.17]]) {
      g.fillStyle = grey(0.95 * k); g.beginPath(); g.arc(-cw / 2 + s * ox, -ch / 2 + s * oy, s * 0.04, 0, Math.PI * 2); g.fill()
      g.fillStyle = grey(0.02); g.beginPath(); g.arc(-cw / 2 + s * ox, -ch / 2 + s * oy, s * 0.024, 0, Math.PI * 2); g.fill()
    }
    g.strokeStyle = grey(0.85 * k); g.lineWidth = s * 0.008; g.beginPath(); g.arc(0, ch * 0.08, s * 0.04, 0, Math.PI * 2); g.stroke()
    g.save(); rr(g, -cw / 2, -ch / 2, cw, ch, r); g.clip()
    g.fillStyle = grey(1 * k); g.globalAlpha = 0.55
    g.beginPath(); g.moveTo(-cw, ch * 0.1); g.lineTo(cw, -ch * 0.35); g.lineTo(cw, -ch * 0.2); g.lineTo(-cw, ch * 0.25); g.fill()
    g.restore()
    g.restore()
  }
  one(a.x + a.w * 0.62, a.y + a.h * 0.46, 0.16, 0.3)
  one(a.x + a.w * 0.42, a.y + a.h * 0.52, -0.1, 1)
}

// ---------- Écho : l'orbe, ses orbites, trois courbes de données ; les satellites tournent ----------
function orbGeo(a: Area) { const s = Math.min(a.w, a.h); return { s, cx: a.x + a.w * 0.5, cy: a.y + a.h * 0.42, r: s * 0.27 } }
const orb: Shape = (g, a) => {
  const { s, cx, cy, r } = orbGeo(a)
  g.lineWidth = s * 0.018; g.lineCap = 'round'
  ;[[0.35, 0.9, 0.0], [0.55, 0.75, 1.3], [0.8, 0.6, 2.4]].forEach(([lv, amp, ph]) => {
    g.strokeStyle = grey(lv); g.beginPath()
    for (let i = 0; i <= 60; i++) {
      const u = i / 60, x = a.x + u * a.w
      const y = a.y + a.h * (0.92 - u * 0.5 * amp) + Math.sin(u * 9 + ph) * s * 0.035
      if (i) g.lineTo(x, y); else g.moveTo(x, y)
    }
    g.stroke()
  })
  const gr = g.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.05, cx, cy, r)
  gr.addColorStop(0, grey(1)); gr.addColorStop(0.45, grey(0.7)); gr.addColorStop(1, grey(0.22))
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill()
  g.strokeStyle = grey(0.85); g.lineWidth = s * 0.012
  g.beginPath(); g.ellipse(cx, cy, r * 1.55, r * 0.42, -0.35, 0, Math.PI * 2); g.stroke()
  g.strokeStyle = grey(0.55)
  g.beginPath(); g.ellipse(cx, cy, r * 1.3, r * 0.3, 0.5, 0, Math.PI * 2); g.stroke()
}
const orbLive: Live = (g, a, t) => {
  const { s, cx, cy, r } = orbGeo(a)
  for (const [t0, k] of [[0.6, 1], [2.7, 0.8], [4.6, 0.9]]) {
    const an = t0 + t * 0.35
    // derrière l'orbe (moitié haute de l'ellipse), le satellite passe caché
    if (Math.sin(an) < -0.2 && Math.abs(Math.cos(an)) < 0.6) continue
    const x = cx + Math.cos(an) * r * 1.55 * Math.cos(-0.35) - Math.sin(an) * r * 0.42 * Math.sin(-0.35)
    const y = cy + Math.cos(an) * r * 1.55 * Math.sin(-0.35) + Math.sin(an) * r * 0.42 * Math.cos(-0.35)
    g.fillStyle = grey(k); g.beginPath(); g.arc(x, y, s * 0.032, 0, Math.PI * 2); g.fill()
  }
}

// ---------- Post-it campus : deux notes posées, ruban, lignes écrites, coin relevé ----------
const postit: Shape = (g, a) => {
  const s = Math.min(a.w / 1.05, a.h * 1.12)
  const note = (cx: number, cy: number, rot: number, k: number, lines: boolean) => {
    const w = s * 0.5
    g.save(); g.translate(cx, cy); g.rotate(rot)
    g.fillStyle = grey(0.05); g.globalAlpha = 0.6; g.fillRect(-w / 2 + s * 0.02, -w / 2 + s * 0.03, w, w); g.globalAlpha = 1
    const gr = g.createLinearGradient(0, -w / 2, 0, w / 2)
    gr.addColorStop(0, grey(0.95 * k)); gr.addColorStop(1, grey(0.72 * k))
    g.fillStyle = gr
    g.beginPath(); g.moveTo(-w / 2, -w / 2); g.lineTo(w / 2, -w / 2); g.lineTo(w / 2, w / 2 - w * 0.16); g.lineTo(w / 2 - w * 0.16, w / 2); g.lineTo(-w / 2, w / 2); g.fill()
    g.fillStyle = grey(0.45 * k)
    g.beginPath(); g.moveTo(w / 2, w / 2 - w * 0.16); g.lineTo(w / 2 - w * 0.16, w / 2); g.lineTo(w / 2 - w * 0.13, w / 2 - w * 0.13); g.fill()
    if (lines) {
      g.fillStyle = grey(0.25)
      ;[0.62, 0.8, 0.5, 0.7].forEach((l, i) => g.fillRect(-w / 2 + w * 0.12, -w / 2 + w * (0.3 + i * 0.15), w * l * 0.8, w * 0.045))
      g.fillStyle = grey(1); g.globalAlpha = 0.85; g.fillRect(-w * 0.18, -w / 2 - w * 0.06, w * 0.36, w * 0.12); g.globalAlpha = 1
    }
    g.restore()
  }
  note(a.x + a.w * 0.64, a.y + a.h * 0.46, 0.2, 0.45, false)
  note(a.x + a.w * 0.42, a.y + a.h * 0.5, -0.07, 1, true)
}

const SHAPES: Record<string, Shape> = { snipe, smash, echo: orb, campus: postit, village, nexta, oae, rhinov: room, audit: phoneCase }
const LIVE: Record<string, Live> = { snipe: snipeLive, smash: smashLive, echo: orbLive, village: villageLive, nexta: nextaLive, oae: oaeLive }

// ---------- le moteur ----------
type AreaName = 'top' | 'right' | 'full' | 'card'
type Poster = {
  cv: HTMLCanvasElement; g: CanvasRenderingContext2D; id: string; mode: PosterMode; area: AreaName
  ink: string; acc: string; bg: string
  cols: number; rows: number; cell: number; lum: Float32Array; cur: Float32Array; dust: Float32Array
  atlas: HTMLCanvasElement | null; dots: HTMLCanvasElement | null
  live: Live | null; dyn: CanvasRenderingContext2D | null
  visible: boolean; last: number; src: CanvasImageSource | null; ready: boolean
}
const all = new Set<Poster>()
const byCanvas = new WeakMap<HTMLCanvasElement, Poster>()
let looping = false

function sourceFile(id: string) { return (SOURCES as string[]).find((f) => f.replace(/\.[^.]+$/, '') === id) }

function areaOf(area: AreaName, w: number, h: number): Area {
  if (area === 'card') return { x: w * 0.06, y: h * 0.06, w: w * 0.88, h: h * 0.56 }
  if (area === 'full') return { x: w * 0.03, y: h * 0.04, w: w * 0.94, h: h * 0.92 }
  return area === 'right' ? { x: w * 0.38, y: h * 0.04, w: w * 0.6, h: h * 0.92 } : { x: w * 0.04, y: h * 0.03, w: w * 0.92, h: h * 0.5 }
}

const lumOf = (d: Uint8ClampedArray, i: number) => { const l = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; return Math.pow(Math.max(0, (l - 0.06) / 0.94), 1.15) }

/** Grille de luminance : la source dessinée dans sa zone, moyennée sur des cellules. */
function sample(p: Poster) {
  const W = p.cv.width, H = p.cv.height
  p.cols = Math.max(8, Math.floor(W / p.cell)); p.rows = Math.max(8, Math.floor(H / p.cell))
  const full = document.createElement('canvas'); full.width = W; full.height = H
  const fg = full.getContext('2d')!
  fg.fillStyle = '#000'; fg.fillRect(0, 0, W, H)
  const a = areaOf(p.area, W, H)
  if (p.src) {
    const im = p.src as HTMLImageElement
    const k = Math.max(a.w / im.naturalWidth, a.h / im.naturalHeight)
    const dw = im.naturalWidth * k, dh = im.naturalHeight * k
    fg.save(); fg.beginPath(); fg.rect(a.x, a.y, a.w, a.h); fg.clip()
    fg.drawImage(im, a.x + (a.w - dw) / 2, a.y + (a.h - dh) / 2, dw, dh)
    fg.restore()
    if (light(p.bg)) { fg.globalCompositeOperation = 'difference'; fg.fillStyle = '#fff'; fg.fillRect(a.x, a.y, a.w, a.h); fg.globalCompositeOperation = 'source-over' }
    const fade = (x0: number, y0: number, x1: number, y1: number) => { const gr = fg.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); return gr }
    const e = Math.min(a.w, a.h) * 0.12
    fg.fillStyle = fade(a.x, 0, a.x + e, 0); fg.fillRect(a.x, a.y, e, a.h)
    fg.fillStyle = fade(a.x + a.w, 0, a.x + a.w - e, 0); fg.fillRect(a.x + a.w - e, a.y, e, a.h)
    fg.fillStyle = fade(0, a.y + a.h, 0, a.y + a.h - e); fg.fillRect(a.x, a.y + a.h - e, a.w, e)
  } else SHAPES[p.id]?.(fg, a)
  const smc = document.createElement('canvas'); smc.width = p.cols; smc.height = p.rows
  const sg = smc.getContext('2d', { willReadFrequently: true })!
  sg.imageSmoothingQuality = 'high'
  sg.drawImage(full, 0, 0, p.cols, p.rows)
  const d = sg.getImageData(0, 0, p.cols, p.rows).data
  p.lum = new Float32Array(p.cols * p.rows)
  for (let i = 0; i < p.lum.length; i++) p.lum[i] = lumOf(d, i)
  p.cur = new Float32Array(p.lum)
  // la partie vivante est dessinée directement sur une grille d'une cellule par pixel
  p.live = p.src ? null : LIVE[p.id] ?? null
  if (p.live) { const dc = document.createElement('canvas'); dc.width = p.cols; dc.height = p.rows; p.dyn = dc.getContext('2d', { willReadFrequently: true }) }
  p.dust = new Float32Array(Math.round(p.cols * p.rows * 0.03) * 3)
  for (let i = 0; i < p.dust.length; i += 3) { p.dust[i] = Math.random(); p.dust[i + 1] = Math.random(); p.dust[i + 2] = Math.random() * 6.28 }
  if (p.mode === 'chars') {
    const at = document.createElement('canvas'); at.width = p.cell * RAMP.length; at.height = p.cell * 2
    const ag = at.getContext('2d')!
    ag.font = `${Math.round(p.cell * 1.4)}px ${MONO}`; ag.textAlign = 'center'; ag.textBaseline = 'middle'
    ;[p.ink, p.acc].forEach((c, row) => { ag.fillStyle = c; for (let i = 0; i < RAMP.length; i++) ag.fillText(RAMP[i], (i + 0.5) * p.cell, (row + 0.55) * p.cell) })
    p.atlas = at
  }
  if (p.mode === 'dots') p.dots = dotAtlas(p.cell, p.ink, p.acc)
  p.ready = true
}

// atlas de points : DOTS rayons pour l'encre (rangée 0) et pour l'accent (rangée 1)
const DOTS = 24
function dotAtlas(cell: number, ink: string, acc: string) {
  const at = document.createElement('canvas'); at.width = cell * DOTS; at.height = cell * 2
  const ag = at.getContext('2d')!
  ;[ink, acc].forEach((c, row) => {
    ag.fillStyle = c
    for (let k = 1; k <= DOTS; k++) { const r = (cell * 0.5 * 0.96 * k) / DOTS; ag.beginPath(); ag.arc((k - 0.5) * cell, (row + 0.5) * cell, r, 0, TAU); ag.fill() }
  })
  return at
}

function light(hex: string) {
  const m = hex.trim().match(/^#?([0-9a-f]{6})$/i)
  if (!m) return false
  const n = parseInt(m[1], 16)
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 140
}

/** Met à jour la partie vivante : la forme fixe, plus ce qui bouge, redessiné sur la petite grille. */
function animate(p: Poster, t: number) {
  if (!p.live || !p.dyn) return
  const g = p.dyn, W = p.cv.width, H = p.cv.height
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = '#000'; g.fillRect(0, 0, p.cols, p.rows)
  g.setTransform(p.cols / W, 0, 0, p.rows / H, 0, 0)
  p.live(g, areaOf(p.area, W, H), t)
  const d = g.getImageData(0, 0, p.cols, p.rows).data
  for (let i = 0; i < p.cur.length; i++) { const v = lumOf(d, i); p.cur[i] = v > p.lum[i] ? v : p.lum[i] }
}

function draw(p: Poster, t: number) {
  const { g, cols, rows, cell } = p
  const lum = p.cur
  const W = p.cv.width, H = p.cv.height
  g.fillStyle = p.bg; g.fillRect(0, 0, W, H)
  const sx = Math.sin(t * 0.13) * cell * 0.5, sy = Math.cos(t * 0.11) * cell * 0.3
  for (let j = 0; j < rows; j++) {
    const y = j * cell + sy
    for (let i = 0; i < cols; i++) {
      const v0 = lum[j * cols + i]
      if (v0 < 0.03) continue
      const wave = 0.86 + 0.14 * Math.sin(i * 0.21 - t * 0.7 + Math.sin(j * 0.13 + t * 0.35) * 2.2)
      const v = Math.min(1, v0 * wave)
      const x = i * cell + sx
      if (p.mode === 'dots' && p.dots) {
        const k = Math.round(Math.sqrt(v) * DOTS)
        if (k < 1) continue
        g.drawImage(p.dots, (k - 1) * cell, v > 0.82 ? cell : 0, cell, cell, x, y, cell, cell)
      } else if (p.mode === 'pixels') {
        const s = cell * (0.3 + 0.62 * v)
        g.fillStyle = v > 0.82 ? p.acc : p.ink
        g.fillRect(x + (cell - s) / 2, y + (cell - s) / 2, s, s)
      } else if (p.mode === 'lines') {
        const len = cell * (0.25 + v * 1.1)
        g.fillStyle = v > 0.85 ? p.acc : p.ink
        g.fillRect(x + (cell - len) / 2, y + cell * 0.36, len, Math.max(1, cell * 0.3))
      } else if (p.atlas) {
        const k = Math.min(RAMP.length - 1, 1 + Math.floor(v * (RAMP.length - 1)))
        if (v > 0.35) { g.globalAlpha = (v - 0.35) * 0.3; g.fillStyle = p.ink; g.fillRect(x, y, cell, cell); g.globalAlpha = 1 }
        g.drawImage(p.atlas, k * cell, v > 0.85 ? cell : 0, cell, cell, x, y, cell, cell)
      }
    }
  }
  g.fillStyle = p.ink
  const ds = Math.max(1, Math.round(cell * 0.25))
  for (let i = 0; i < p.dust.length; i += 3) {
    const a = 0.5 + 0.5 * Math.sin(t * 1.3 + p.dust[i + 2])
    if (a < 0.55) continue
    g.globalAlpha = (a - 0.55) * 1.6
    const dy = p.dust[i + 1] * H
    if (p.area === 'top' && dy > H * 0.55) continue
    g.fillRect(p.dust[i] * W, dy, ds, ds)
  }
  g.globalAlpha = 1
}

function tick(now: number) {
  let any = false
  for (const p of all) {
    if (!p.cv.isConnected) { all.delete(p); continue }
    if (!p.visible || !p.ready) continue
    any = true
    if (now - p.last < 33) continue
    p.last = now
    animate(p, now / 1000)
    draw(p, now / 1000)
  }
  looping = any
  if (any) requestAnimationFrame(tick)
}
const wake = () => { if (!looping && !reduced) { looping = true; requestAnimationFrame(tick) } }

/** Monte toutes les affiches `canvas[data-poster]` d'un conteneur. Couleurs lues sur --bg, --ink, --acc. */
export function mountPosters(root: ParentNode) {
  root.querySelectorAll<HTMLCanvasElement>('canvas[data-poster]').forEach((cv) => {
    if (cv.dataset.on) return
    cv.dataset.on = '1'
    const cs = getComputedStyle(cv)
    const p: Poster = {
      cv, g: cv.getContext('2d')!, id: cv.dataset.poster!, mode: (cv.dataset.mode as PosterMode) || 'dots', area: (cv.dataset.area as AreaName) || 'top',
      ink: cs.getPropertyValue('--acc').trim() || '#fff', acc: cs.getPropertyValue('--ink').trim() || '#fff', bg: cs.getPropertyValue('--bg').trim() || '#000',
      cols: 0, rows: 0, cell: 8, lum: new Float32Array(0), cur: new Float32Array(0), dust: new Float32Array(0), atlas: null, dots: null,
      live: null, dyn: null, visible: false, last: 0, src: null, ready: false,
    }
    const fit = () => {
      const dpr = Math.min(2, devicePixelRatio || 1)
      const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr)
      if (!w || !h || (w === cv.width && h === cv.height && p.ready)) return
      cv.width = w; cv.height = h
      // une cellule de 5 à 11 px : assez fin pour lire la forme, assez gros pour voir le glyphe
      const per = p.mode === 'chars' ? 52 : p.mode === 'pixels' ? 70 : 96
      p.cell = Math.round(Math.max(p.mode === 'chars' ? 7 : 5, Math.min(11, cv.clientWidth / per)) * dpr)
      sample(p)
      const t = reduced ? 3 : performance.now() / 1000
      animate(p, t)
      draw(p, t)
    }
    const file = sourceFile(p.id)
    const start = () => { new ResizeObserver(fit).observe(cv); fit() }
    if (file) {
      const im = new Image()
      im.onload = () => { p.src = im; start() }
      im.onerror = () => start()
      im.src = `./sources/${file}`
    } else document.fonts.load(`22px ${MONO}`).catch(() => null).then(start)
    new IntersectionObserver(([en]) => { p.visible = en.isIntersecting; if (p.visible) wake() }).observe(cv)
    all.add(p)
    byCanvas.set(cv, p)
  })
}

// ---------- grossissement de l'affiche, pour entrer dans une carte ----------
export type ZoomSrc = { p: Poster; rect: DOMRect; c: number; fx: number; fy: number; ink: string; acc: string; bg: string }

/** Prépare le grossissement d'une affiche : son rectangle à l'écran et le point visé, un vide entre deux
 *  caractères près du centre de la forme (on passe entre eux, on ne fonce pas dans un point). */
export function zoomSource(cv: HTMLCanvasElement | null): ZoomSrc | null {
  const p = cv ? byCanvas.get(cv) : undefined
  if (!cv || !p || !p.ready || !p.cols) return null
  const rect = cv.getBoundingClientRect()
  const c = rect.width / p.cols
  const a = areaOf(p.area, p.cv.width, p.cv.height)
  const ci = Math.floor((a.x + a.w * 0.5) / p.cell), cj = Math.floor((a.y + a.h * 0.5) / p.cell)
  const L = p.cur
  let bi = ci, bj = cj, best = 1e9
  for (let j = Math.max(1, cj - 10); j < Math.min(p.rows - 2, cj + 10); j++) for (let i = Math.max(1, ci - 12); i < Math.min(p.cols - 2, ci + 12); i++) {
    const dark = L[j * p.cols + i] + L[j * p.cols + i + 1] + L[(j + 1) * p.cols + i] + L[(j + 1) * p.cols + i + 1]
    if (dark > 0.06) continue
    const d = (i - ci) ** 2 + (j - cj) ** 2
    if (d < best) { best = d; bi = i; bj = j }
  }
  return { p, rect, c, fx: rect.left + (bi + 1) * c, fy: rect.top + (bj + 1) * c, ink: p.ink, acc: p.acc, bg: p.bg }
}

/** Dessine l'affiche grossie k fois : le point visé (fx, fy) de l'affiche tombe en (tx, ty) à l'écran (CSS px). */
export function drawZoom(g: CanvasRenderingContext2D, z: ZoomSrc, k: number, tx: number, ty: number, vw: number, vh: number) {
  const { p, rect, c, fx, fy } = z
  const L = p.cur
  const s = c * k
  const X = (x: number) => tx + (x - fx) * k, Y = (y: number) => ty + (y - fy) * k
  // seules les cellules à l'écran (inverse de X et Y)
  const i0 = Math.max(0, Math.floor(((-s * 2 - tx) / k + fx - rect.left) / c)), i1 = Math.min(p.cols - 1, Math.ceil(((vw + s - tx) / k + fx - rect.left) / c))
  const j0 = Math.max(0, Math.floor(((-s * 2 - ty) / k + fy - rect.top) / c)), j1 = Math.min(p.rows - 1, Math.ceil(((vh + s - ty) / k + fy - rect.top) / c))
  const glyph = p.mode === 'chars'
  if (glyph) { g.font = `${Math.round(s * 1.4)}px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle' }
  // deux passes, une par couleur : un seul tracé rempli par couleur, c'est ce qui rend le zoom fluide
  for (const hot of [false, true]) {
    g.fillStyle = hot ? z.acc : z.ink
    if (p.mode === 'dots') g.beginPath()
    for (let j = j0; j <= j1; j++) {
      const y = Y(rect.top + j * c)
      for (let i = i0; i <= i1; i++) {
        const v = L[j * p.cols + i]
        if (v < 0.03 || (v > 0.82) !== hot) continue
        const x = X(rect.left + i * c)
        if (p.mode === 'dots') { const r = s * 0.5 * 0.96 * Math.sqrt(v); g.moveTo(x + s / 2 + r, y + s / 2); g.arc(x + s / 2, y + s / 2, r, 0, TAU) }
        else if (p.mode === 'lines') { const len = s * (0.25 + v * 1.1); g.fillRect(x + (s - len) / 2, y + s * 0.36, len, Math.max(1, s * 0.3)) }
        else if (p.mode === 'pixels') { const q = s * (0.3 + 0.62 * v); g.fillRect(x + (s - q) / 2, y + (s - q) / 2, q, q) }
        else g.fillText(RAMP[Math.min(RAMP.length - 1, 1 + Math.floor(v * (RAMP.length - 1)))], x + s / 2, y + s * 0.55)
      }
    }
    if (p.mode === 'dots') g.fill()
  }
}
