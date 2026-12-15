// Scènes en glyphes des cartes de la matrice (méthode d'Ansenjeo, docs/VEILLE.md) : une petite scène peinte en
// couleur, puis convertie en caractères colorés. Chaque scène a deux ou trois plans (fond, sujet, avant-plan),
// chacun sur son canvas : les plans glissent l'un sur l'autre quand la carte tourne ou suit le pointeur.
//
// Pour chaque plan : la peinture est faite sur une grille d'un pixel par cellule ; la luminance de la cellule
// choisit le glyphe, sa couleur est celle de la peinture. Les parties claires reçoivent un halo (la même grille,
// floutée et ajoutée par-dessus). Sur la carte du centre seulement : une lumière lente passe en biais, quelques
// glyphes changent, et ce qui vit dans la scène bouge (balle, fumée, anneaux, aiguilles).
//
// Ce que montre chaque scène, fidèle au projet (src/content.ts) :
//   snipe    un terrain de padel la nuit, derrière la vitre ; à chaque tour de l'horloge, le créneau s'ouvre
//   smash    le jeu en pixel art, filmé de côté comme à la télé : le joueur frappe, la balle sort de la vitre
//   echo     l'agent au centre ; ses ondes passent sur les clients, ceux à relancer restent allumés
//   campus   des post-its sur un mur, sous une lampe de bureau
//   village  une maison de village la nuit, sa fenêtre allumée, un villageois, l'herbe au vent, des lucioles
//   nexta    un cockpit à l'aube : deux jauges et une courbe, pour le DG
//   oae      un violon sous le projecteur ; six lampes de rampe, une par palier de don, s'allument une à une
//   rhinov   un salon au crépuscule, la lampe allumée
//   audit    une coque de téléphone devant un radar à huit axes, les huit axes de l'audit
//
// Perf : la peinture d'un plan vivant coûte une grille de quelques milliers de pixels, les glyphes sont copiés
// depuis un atlas (une tuile par glyphe et par couleur, dessinée une fois) ; seule la carte du centre
// est animée (20 images par seconde au plus), les autres gardent leur dernière image. Aucune animation en
// mouvement réduit. Une seule boucle pour toutes les cartes, coupée hors écran.
//
// zoomSource() et drawZoom() servent à l'entrée dans un projet (src/matrix.ts) : la scène est redessinée à
// n'importe quel grossissement, pour passer entre les caractères.

const MONO = '"Departure Mono", ui-monospace, monospace'
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const TAU = Math.PI * 2
const RAMP = ' .:-=+*#%@'
const DITH = 0.2
const OCC = '#050408' // le fond de la fenêtre (--pw dans matrix.css)
const fract = (x: number) => x - Math.floor(x)
const h1 = (n: number) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453)
const sm = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// ---------- types ----------
/** Ce que reçoit la peinture : unité = hauteur de la scène ; x va de 0 à A. kx, ky : une cellule. */
type S = { A: number; t: number; kx: number; ky: number }
type Paint = (g: CanvasRenderingContext2D, s: S) => void
type Layer = {
  d: number // profondeur : 1 au fond, 0 au plan de la carte, négatif devant (parallaxe, en CSS)
  paint: Paint
  ramp?: string // glyphes, du vide au plus dense
  pick?: (v: number, x: number, y: number, t: number) => string // glyphe choisi par la scène (herbe, rideau)
  live?: boolean // repeint à chaque image (carte du centre)
  glow?: number // force du halo
  gate?: number // luminance à partir de laquelle une cellule brille
  cut?: number // luminance sous laquelle la cellule reste vide
  sweep?: boolean // la lumière en biais passe sur ce plan
  flick?: number // part des glyphes qui changent à chaque image
  edge?: boolean // glyphes de contour (par défaut : oui, sauf si la scène choisit ses glyphes)
}

// ---------- outils de peinture ----------
const rgba = (r: number, g: number, b: number, a = 1) => `rgba(${r},${g},${b},${a})`
function vgrad(g: CanvasRenderingContext2D, y0: number, y1: number, stops: [number, string][]) {
  const gr = g.createLinearGradient(0, y0, 0, y1)
  for (const [o, c] of stops) gr.addColorStop(o, c)
  return gr
}
function glowDisc(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: [number, number, number], a = 1) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r)
  gr.addColorStop(0, rgba(c[0], c[1], c[2], a)); gr.addColorStop(0.35, rgba(c[0], c[1], c[2], a * 0.45)); gr.addColorStop(1, rgba(c[0], c[1], c[2], 0))
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill()
}
function poly(g: CanvasRenderingContext2D, pts: number[]) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath() }
function stars(g: CanvasRenderingContext2D, s: S, n: number, y1: number, c: [number, number, number], seed: number) {
  for (let i = 0; i < n; i++) {
    const a = 0.25 + 0.75 * h1(seed + i * 3.1) ** 2
    g.fillStyle = rgba(c[0], c[1], c[2], a)
    g.fillRect(h1(seed + i) * s.A, h1(seed + i * 7.3) * y1, s.kx, s.ky)
  }
}
const grass = (v: number, x: number, y: number, t: number) => {
  const w = Math.sin(x * 6 - t * 1.4 + Math.sin(y * 9) * 0.8) + 0.6 * Math.sin(x * 17 + y * 5 - t * 0.6)
  if (v < 0.16) return h1(x * 91 + y * 37) > 0.5 ? '.' : ','
  if (v > 0.62) return w > 0.3 ? '/' : w < -0.7 ? '\\' : '|'
  return w > 0.55 ? '/' : w < -0.55 ? '\\' : w > 0 ? '|' : '\''
}

// ---------- Padel Snipe : le terrain la nuit, derrière la vitre ----------
// u : largeur du terrain (0 à 1), v : profondeur (0 au fond, 1 vers nous). Filet en v = 0,5.
function court(s: S) {
  const yF = 0.4, yN = 1.04
  return (u: number, v: number): [number, number] => {
    const vv = v * v * 0.35 + v * 0.65
    const hw = mix(s.A * 0.2, s.A * 0.66, vv)
    return [s.A * 0.5 + (u - 0.5) * 2 * hw, mix(yF, yN, vv)]
  }
}
const snipeOpen = (t: number) => { const ph = fract(t / 8); return Math.exp(-ph * 3.2) } // le créneau s'ouvre à chaque tour
const SNIPE: Layer[] = [
  { d: 1, ramp: ' .·:+*', cut: 0.05, glow: 0.5, gate: 0.5, paint: (g, s) => {
    g.fillStyle = vgrad(g, 0, 0.42, [[0, rgba(14, 17, 48, 0)], [0.7, rgba(24, 34, 92, 0.6)], [1, rgba(46, 70, 150, 0.85)]])
    g.fillRect(0, 0, s.A, 0.42)
    stars(g, s, 34, 0.3, [245, 240, 232], 3)
    // la ligne d'arbres et le club, au loin
    g.fillStyle = rgba(18, 30, 60, 0.9)
    g.beginPath(); g.moveTo(0, 0.42)
    for (let i = 0; i <= 24; i++) { const x = (i / 24) * s.A; g.lineTo(x, 0.37 - 0.03 * h1(i + 5) - (i > 9 && i < 15 ? 0.03 : 0)) }
    g.lineTo(s.A, 0.42); g.fill()
  } },
  { d: 0.4, live: true, sweep: true, flick: 0.004, glow: 0.7, gate: 0.7, cut: 0.045, paint: (g, s) => {
    const P = court(s), on = snipeOpen(s.t)
    const quad = (u0: number, v0: number, u1: number, v1: number) => poly(g, [...P(u0, v0), ...P(u1, v0), ...P(u1, v1), ...P(u0, v1)])
    // la vitre du fond et le grillage des côtés
    const [bx0, by0] = P(0, 0), [bx1] = P(1, 0)
    g.fillStyle = rgba(110, 218, 255, 0.16); g.fillRect(bx0, by0 - 0.1, bx1 - bx0, 0.1)
    g.fillStyle = rgba(110, 218, 255, 0.5)
    for (let i = 0; i <= 4; i++) g.fillRect(mix(bx0, bx1, i / 4) - s.kx * 0.5, by0 - 0.1, s.kx, 0.1)
    // le sol, plus clair vers nous ; au moment où le créneau s'ouvre, la lumière monte
    const [, yF] = P(0, 0), [, yN] = P(0, 1)
    g.fillStyle = vgrad(g, yF, yN, [[0, rgba(30, 62, 160, 0.75 + 0.2 * on)], [1, rgba(46, 96, 215, 0.95)]])
    quad(0, 0, 1, 1); g.fill()
    if (on > 0.02) { g.fillStyle = rgba(110, 218, 255, 0.35 * on); quad(0, 0, 1, 0.5); g.fill() }
    // les lignes
    g.strokeStyle = rgba(245, 240, 232, 0.95); g.lineWidth = s.ky * 0.7
    const line = (u0: number, v0: number, u1: number, v1: number) => { g.beginPath(); g.moveTo(...P(u0, v0)); g.lineTo(...P(u1, v1)); g.stroke() }
    line(0, 0, 0, 1); line(1, 0, 1, 1); line(0, 0, 1, 0)
    line(0, 0.153, 1, 0.153); line(0, 0.847, 1, 0.847); line(0.5, 0.153, 0.5, 0.847)
    // le filet : la bande de mailles, la bande blanche du haut, les poteaux
    const [nx0, ny] = P(-0.03, 0.5), [nx1] = P(1.03, 0.5), nh = 0.06
    g.fillStyle = rgba(140, 150, 170, 0.45); g.fillRect(nx0, ny - nh, nx1 - nx0, nh)
    g.fillStyle = rgba(245, 240, 232, 1); g.fillRect(nx0, ny - nh, nx1 - nx0, s.ky * 0.8)
    g.fillRect(nx0 - s.kx, ny - nh, s.kx * 1.4, nh); g.fillRect(nx1 - s.kx * 0.4, ny - nh, s.kx * 1.4, nh)
    // les projecteurs : quatre mâts, des cônes de lumière sur le terrain
    for (const [u, v] of [[-0.12, 0.02], [1.12, 0.02], [-0.16, 0.62], [1.16, 0.62]]) {
      const [x, y] = P(u, v), top = y - (v < 0.5 ? 0.3 : 0.5)
      g.fillStyle = rgba(70, 80, 110, 0.9); g.fillRect(x - s.kx * 0.5, top, s.kx, y - top)
      const k = 0.65 + 0.35 * on
      const cone = g.createLinearGradient(x, top, s.A * 0.5, y)
      cone.addColorStop(0, rgba(190, 235, 255, 0.32 * k)); cone.addColorStop(1, rgba(110, 218, 255, 0))
      g.fillStyle = cone; poly(g, [x, top, ...P(u < 0.5 ? 0.15 : 0.45, v * 0.6), ...P(u < 0.5 ? 0.55 : 0.85, v * 0.6 + 0.35)]); g.fill()
      glowDisc(g, x, top, 0.05 + 0.02 * on, [235, 248, 255], 0.95)
    }
    // l'horloge de l'ouverture : la trotteuse fait un tour en 8 s, le créneau s'ouvre à midi
    const cx = s.A * 0.84, cy = 0.16, r = 0.1
    g.strokeStyle = rgba(245, 240, 232, 0.85); g.lineWidth = s.ky * 0.8; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke()
    g.fillStyle = rgba(245, 240, 232, 0.7)
    for (let i = 0; i < 12; i += 3) { const a = (i / 12) * TAU; g.fillRect(cx + Math.sin(a) * r * 0.78 - s.kx * 0.5, cy - Math.cos(a) * r * 0.78 - s.ky * 0.5, s.kx, s.ky) }
    const a = fract(s.t / 8) * TAU
    g.strokeStyle = rgba(150, 230, 255, 1); g.lineWidth = s.kx * 1.1
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * r * 0.85, cy - Math.cos(a) * r * 0.85); g.stroke()
    if (on > 0.05) glowDisc(g, cx, cy, r * 1.6, [150, 230, 255], 0.5 * on)
    // la balle : de notre côté vers le fond, au-dessus du filet, avec son ombre
    const ph = fract(s.t / 3.2)
    const [x0, y0] = P(0.3, 0.9), [x1, y1] = P(0.7, 0.18)
    const bx = mix(x0, x1, ph), byg = mix(y0, y1, ph), lift = Math.sin(Math.PI * ph) * 0.26
    g.fillStyle = rgba(0, 0, 20, 0.5); g.fillRect(bx - s.kx, byg - s.ky * 0.4, s.kx * 2, s.ky * 0.8)
    glowDisc(g, bx, byg - lift, 0.035, [232, 255, 90], 1)
  } },
  { d: -0.7, ramp: ' .·:|', cut: 0.06, glow: 0.25, gate: 0.6, paint: (g, s) => {
    // la vitre devant nous : ses montants et deux reflets en biais
    g.fillStyle = rgba(150, 200, 230, 0.55)
    g.fillRect(s.A * 0.015, 0, s.kx * 1.6, 1); g.fillRect(s.A * 0.985 - s.kx * 1.6, 0, s.kx * 1.6, 1)
    g.fillStyle = rgba(190, 235, 255, 0.16)
    poly(g, [s.A * 0.12, 0, s.A * 0.2, 0, s.A * 0.02, 1, -s.A * 0.06, 1]); g.fill()
    poly(g, [s.A * 0.26, 0, s.A * 0.29, 0, s.A * 0.11, 1, s.A * 0.08, 1]); g.fill()
  } },
]

// ---------- Padel Snipe Smash : le jeu en pixel art, de côté ----------
const SPRITE = [
  '....hhh.....',
  '...hhhhh....',
  '...ffff.....',
  '...fefe.....',
  '...ffff..r..',
  '..ttttt.rrr.',
  '.tttttttrrr.',
  '.t.tttt..r..',
  '.f.tttt.....',
  '...tttt.....',
  '...pppp.....',
  '...pp.pp....',
  '..ff...ff...',
  '..ff...ff...',
  '.ss....ss...',
]
const SPC: Record<string, [number, number, number]> = { h: [70, 40, 30], f: [240, 190, 150], e: [20, 20, 30], t: [255, 242, 0], p: [30, 50, 120], s: [250, 250, 250], r: [110, 218, 255] }
function smashGeo(s: S) { const floor = 0.86, px = 0.04; return { floor, px, sx: s.A * 0.14, sy: floor - SPRITE.length * px, glass: s.A * 0.9, net: s.A * 0.54 } }
const SMASH: Layer[] = [
  { d: 1, ramp: ' .·:+*#', cut: 0.05, glow: 0.6, gate: 0.55, paint: (g, s) => {
    // les gradins dans le noir, le public en points, les rampes de lumière du toit
    g.fillStyle = vgrad(g, 0.12, 0.62, [[0, rgba(20, 30, 70, 0.2)], [1, rgba(30, 44, 100, 0.75)]])
    g.fillRect(0, 0.12, s.A, 0.5)
    for (let i = 0; i < 140; i++) {
      const x = h1(i + 1) * s.A, y = 0.2 + h1(i * 1.7 + 3) * 0.4, k = h1(i * 2.3)
      g.fillStyle = k > 0.85 ? rgba(255, 242, 0, 0.8) : k > 0.6 ? rgba(240, 190, 150, 0.6) : rgba(130, 150, 220, 0.5)
      g.fillRect(x, y, s.kx, s.ky)
    }
    for (let i = 0; i < 5; i++) glowDisc(g, s.A * (0.1 + i * 0.2), 0.12, 0.06, [255, 250, 220], 0.9)
  } },
  { d: 0.35, live: true, sweep: true, flick: 0.003, glow: 0.6, gate: 0.6, cut: 0.05, paint: (g, s) => {
    const G = smashGeo(s)
    // le sol du terrain, vu de côté, et ses lignes de fuite
    g.fillStyle = vgrad(g, G.floor, 1, [[0, rgba(40, 90, 210, 1)], [1, rgba(20, 50, 140, 0.9)]])
    g.fillRect(0, G.floor, s.A, 1 - G.floor)
    g.fillStyle = rgba(253, 252, 246, 0.9); g.fillRect(0, G.floor, s.A, s.ky * 0.7)
    // les vitres au bout du terrain, des deux côtés
    for (const x of [s.A * 0.02, G.glass]) {
      g.fillStyle = rgba(110, 218, 255, 0.22); g.fillRect(x, 0.3, s.A * 0.08, G.floor - 0.3)
      g.fillStyle = rgba(170, 235, 255, 0.85); g.fillRect(x, 0.3, s.A * 0.08, s.ky * 0.8); g.fillRect(x, 0.3, s.kx, G.floor - 0.3); g.fillRect(x + s.A * 0.08 - s.kx, 0.3, s.kx, G.floor - 0.3)
    }
    // le filet
    g.fillStyle = rgba(150, 160, 190, 0.7); g.fillRect(G.net - s.A * 0.006, G.floor - 0.16, s.A * 0.012, 0.16)
    g.fillStyle = rgba(150, 160, 190, 0.3); g.fillRect(G.net - s.A * 0.06, G.floor - 0.16, s.A * 0.12, 0.16)
    g.fillStyle = rgba(253, 252, 246, 1); g.fillRect(G.net - s.A * 0.012, G.floor - 0.17, s.A * 0.024, s.ky)
    // la balle : frappée par le joueur, elle file vers la vitre, rebondit, retombe ; une traînée derrière elle
    const ph = fract(s.t / 3)
    const st = { x: G.sx + 10 * G.px, y: G.sy + 5 * G.px }, hit = { x: G.glass - s.kx, y: 0.42 }, land = { x: G.net + s.A * 0.14, y: G.floor - G.px * 0.5 }
    const at = (p: number) => {
      if (p < 0.55) { const k = p / 0.55; return [mix(st.x, hit.x, k), mix(st.y, hit.y, k) - Math.sin(Math.PI * k) * 0.18] }
      const k = (p - 0.55) / 0.45; return [mix(hit.x, land.x, k), mix(hit.y, land.y, k * k)]
    }
    for (let i = 5; i >= 1; i--) { const p = ph - i * 0.018; if (p < 0) continue; const [x, y] = at(p); g.fillStyle = rgba(255, 242, 0, 0.5 - i * 0.08); g.fillRect(x - G.px * 0.4, y - G.px * 0.4, G.px * 0.8, G.px * 0.8) }
    const [bx, by] = at(ph)
    glowDisc(g, bx, by, 0.05, [255, 250, 120], 1)
    const f = Math.max(0, 1 - Math.abs(ph - 0.55) * 8)
    if (f > 0) { g.fillStyle = rgba(200, 245, 255, 0.85 * f); g.fillRect(G.glass, hit.y - 0.12, s.kx * 2, 0.24) }
  } },
  { d: -0.35, live: true, edge: false, ramp: ' ░▒▓█', cut: 0.06, glow: 0.3, gate: 0.7, paint: (g, s) => {
    // le joueur, en vrais pixels ; il plie les jambes au rythme de l'échange
    const G = smashGeo(s), bob = Math.sin(fract(s.t / 3) * TAU) > 0.6 ? G.px * 0.5 : 0
    SPRITE.forEach((row, j) => [...row].forEach((c, i) => {
      if (c === '.') return
      const [r, gg, b] = SPC[c]; g.fillStyle = rgba(r, gg, b, 1)
      g.fillRect(G.sx + i * G.px, G.sy + j * G.px + (j < 11 ? bob : 0), G.px + 0.002, G.px + 0.002)
    }))
    g.fillStyle = rgba(0, 0, 30, 0.6); g.fillRect(G.sx, G.floor, G.px * 9, s.ky * 0.8)
  } },
]

// ---------- Écho : l'agent, ses ondes, les clients ----------
const ECHO_ROWS = 7
function echoDot(s: S, r: number, c: number): [number, number, number] {
  const v = (r + 1) / ECHO_ROWS, vv = v * v
  const y = mix(0.56, 1.02, vv), hw = mix(s.A * 0.18, s.A * 0.95, vv)
  const n = 6 + r * 2, x = s.A * 0.5 + ((c + 0.5) / n - 0.5) * 2 * hw
  return [x, y, n]
}
const ECHO: Layer[] = [
  { d: 1, ramp: ' .·:+*', cut: 0.05, glow: 0.55, gate: 0.45, paint: (g, s) => {
    g.fillStyle = vgrad(g, 0.2, 0.58, [[0, rgba(71, 30, 198, 0)], [0.8, rgba(100, 60, 230, 0.35)], [1, rgba(140, 110, 255, 0.6)]])
    g.fillRect(0, 0.2, s.A, 0.38)
    glowDisc(g, s.A * 0.5, 0.56, 0.5, [130, 90, 255], 0.5)
    stars(g, s, 30, 0.45, [217, 239, 58], 11)
    stars(g, s, 20, 0.45, [247, 245, 252], 41)
  } },
  { d: 0.35, live: true, sweep: true, flick: 0.004, glow: 0.8, gate: 0.7, cut: 0.045, paint: (g, s) => {
    const cx = s.A * 0.5, cy = 0.56
    // le sol, juste un voile
    g.fillStyle = vgrad(g, 0.5, 1, [[0, rgba(120, 80, 255, 0)], [0.15, rgba(120, 80, 255, 0.3)], [1, rgba(60, 30, 160, 0.1)]]); g.fillRect(0, 0.5, s.A, 0.5)
    // les ondes : une toutes les 3,2 s, deux à la fois
    const rings: number[] = [fract(s.t / 3.2), fract(s.t / 3.2 + 0.5)]
    for (const p of rings) {
      const rx = 0.05 + p * s.A * 0.75, ry = rx * 0.26
      g.strokeStyle = rgba(217, 239, 58, 0.95 * (1 - p) ** 0.7); g.lineWidth = s.ky * 1.1
      g.beginPath(); g.ellipse(cx, cy + 0.02, rx, ry, 0, 0, TAU); g.stroke()
    }
    // les clients : un point chacun ; l'onde les allume en passant, ceux à relancer restent allumés
    for (let r = 0; r < ECHO_ROWS; r++) {
      const n = 6 + r * 2
      for (let c = 0; c < n; c++) {
        const [x, y] = echoDot(s, r, c)
        const risk = h1(r * 31 + c * 7) > 0.86
        let hit = 0
        for (const p of rings) { const rx = 0.05 + p * s.A * 0.75, ry = rx * 0.26; const e = Math.hypot((x - cx) / rx, (y - cy - 0.02) / ry); hit = Math.max(hit, Math.exp(-((e - 1) ** 2) * 30) * (1 - p)) }
        const sz = (0.8 + r * 0.2)
        if (risk) { glowDisc(g, x, y, s.ky * 2 * sz, [217, 239, 58], 0.8); g.fillStyle = rgba(240, 255, 150, 1); g.fillRect(x - s.kx * sz, y - s.ky * 0.5 * sz, s.kx * 2 * sz, s.ky * sz) }
        else { g.fillStyle = rgba(mix(170, 250, hit) | 0, mix(150, 250, hit) | 0, 255, 0.6 + 0.4 * hit); g.fillRect(x - s.kx * sz, y - s.ky * 0.5 * sz, s.kx * 2 * sz, s.ky * sz) }
      }
    }
    // l'agent : un pilier de lumière et un cœur blanc, qui respire
    const br = 0.85 + 0.15 * Math.sin(s.t * 1.6)
    g.fillStyle = vgrad(g, 0, cy, [[0, rgba(200, 180, 255, 0)], [1, rgba(220, 210, 255, 0.5)]]); g.fillRect(cx - s.kx * 0.5, 0, s.kx, cy)
    glowDisc(g, cx, cy - 0.1, 0.28, [140, 100, 255], 0.9 * br)
    g.fillStyle = rgba(250, 248, 255, 1); g.beginPath(); g.arc(cx, cy - 0.1, 0.07, 0, TAU); g.fill()
    glowDisc(g, cx, cy - 0.1, 0.11, [255, 255, 255], 1)
  } },
  { d: -0.5, ramp: ' .·+*', cut: 0.06, glow: 0.4, gate: 0.5, paint: (g, s) => {
    // des parcelles qui flottent devant, hors du plan de netteté
    for (let i = 0; i < 9; i++) {
      const x = h1(i + 70) * s.A, y = 0.1 + h1(i * 3.3 + 70) * 0.8
      g.fillStyle = i % 3 ? rgba(200, 190, 255, 0.35) : rgba(217, 239, 58, 0.45)
      g.fillRect(x, y, s.kx, s.ky)
    }
  } },
]

// ---------- Post-it campus : des post-its sous une lampe ----------
const NOTES: { x: number; y: number; w: number; r: number; c: [number, number, number] }[] = [
  { x: 0.2, y: 0.3, w: 0.26, r: -0.12, c: [243, 229, 74] },
  { x: 0.5, y: 0.22, w: 0.24, r: 0.08, c: [250, 240, 140] },
  { x: 0.8, y: 0.34, w: 0.25, r: 0.14, c: [243, 229, 74] },
  { x: 0.34, y: 0.66, w: 0.27, r: 0.05, c: [255, 130, 110] },
  { x: 0.66, y: 0.7, w: 0.26, r: -0.09, c: [243, 229, 74] },
]
function note(g: CanvasRenderingContext2D, s: S, n: typeof NOTES[number], lift: number, lamp: [number, number]) {
  const x = n.x * s.A, d = Math.hypot(x - lamp[0], n.y - lamp[1]), k = Math.max(0.55, 1.1 - d * 0.45)
  const [r, gg, b] = n.c, w = n.w
  g.save(); g.translate(x, n.y); g.rotate(n.r)
  g.fillStyle = rgba(0, 0, 0, 0.55); g.fillRect(-w / 2 + 0.012, -w / 2 + 0.02, w, w)
  g.fillStyle = vgrad(g, -w / 2, w / 2, [[0, rgba(r * k | 0, gg * k | 0, b * k | 0, 1)], [1, rgba(r * k * 0.8 | 0, gg * k * 0.8 | 0, b * k * 0.7 | 0, 1)]])
  const c = w * (0.16 + lift)
  poly(g, [-w / 2, -w / 2, w / 2, -w / 2, w / 2, w / 2 - c, w / 2 - c, w / 2, -w / 2, w / 2]); g.fill()
  // le coin relevé
  g.fillStyle = rgba(r * k * 1.1 | 0, gg * k * 1.1 | 0, b * k | 0, 1); poly(g, [w / 2, w / 2 - c, w / 2 - c, w / 2, w / 2 - c * 0.9, w / 2 - c * 0.9]); g.fill()
  // l'écriture : quelques traits
  g.fillStyle = rgba(60 * k | 0, 40 * k | 0, 20, 0.75)
  for (let i = 0; i < 3; i++) g.fillRect(-w / 2 + w * 0.14, -w / 2 + w * (0.34 + i * 0.18), w * (0.7 - (i % 2) * 0.22), s.ky * 0.7)
  // la punaise
  glowDisc(g, 0, -w / 2 + w * 0.12, s.ky * 2.2, [215, 20, 26], 1)
  g.restore()
}
const CAMPUS: Layer[] = [
  { d: 1, ramp: ' .·:', cut: 0.05, paint: (g, s) => {
    // le mur, éclairé par la lampe en haut à gauche
    const gr = g.createRadialGradient(s.A * 0.1, 0, 0, s.A * 0.1, 0, s.A * 0.95)
    gr.addColorStop(0, rgba(150, 120, 70, 0.5)); gr.addColorStop(0.6, rgba(80, 62, 40, 0.12)); gr.addColorStop(1, rgba(60, 46, 30, 0))
    g.fillStyle = gr; g.fillRect(0, 0, s.A, 1)
  } },
  { d: 0.3, live: true, sweep: true, flick: 0.003, glow: 0.3, gate: 0.92, cut: 0.05, paint: (g, s) => {
    const lamp: [number, number] = [s.A * 0.08, 0.02]
    NOTES.forEach((n, i) => note(g, s, n, i === 2 ? 0.08 + 0.07 * Math.sin(s.t * 2.2) : 0, lamp))
  } },
  { d: -0.6, ramp: ' .·:-=+*#', cut: 0.05, glow: 0.8, gate: 0.75, paint: (g, s) => {
    // la lampe de bureau, son abat-jour et son cône
    const x = s.A * 0.07, y = 0.02
    const cone = g.createRadialGradient(x, y, 0, x, y, s.A * 0.7)
    cone.addColorStop(0, rgba(255, 240, 180, 0.3)); cone.addColorStop(1, rgba(255, 240, 180, 0))
    g.fillStyle = cone; poly(g, [x - 0.04, y, x + 0.08, y, s.A * 0.75, 1, -0.1, 1]); g.fill()
    g.fillStyle = rgba(60, 56, 50, 1); poly(g, [x - 0.13, -0.05, x + 0.13, -0.05, x + 0.09, 0.07, x - 0.09, 0.07]); g.fill()
    glowDisc(g, x, 0.07, 0.08, [255, 246, 210], 1)
  } },
]

// ---------- Village Vivant : la maison la nuit, l'herbe, les lucioles ----------
const VILLAGE: Layer[] = [
  { d: 1, ramp: ' .·:-+*', cut: 0.05, glow: 0.6, gate: 0.6, paint: (g, s) => {
    g.fillStyle = vgrad(g, 0, 0.7, [[0, rgba(10, 20, 40, 0)], [1, rgba(30, 64, 70, 0.7)]]); g.fillRect(0, 0, s.A, 0.7)
    stars(g, s, 40, 0.5, [244, 239, 223], 21)
    // la lune et son halo
    glowDisc(g, s.A * 0.82, 0.17, 0.2, [200, 220, 230], 0.35)
    g.fillStyle = rgba(244, 239, 223, 1); g.beginPath(); g.arc(s.A * 0.82, 0.17, 0.055, 0, TAU); g.fill()
    // les collines
    g.fillStyle = rgba(30, 60, 36, 0.8); g.beginPath(); g.moveTo(0, 0.75)
    for (let i = 0; i <= 30; i++) { const x = (i / 30) * s.A; g.lineTo(x, 0.6 - 0.06 * Math.sin(i * 0.5) - 0.03 * Math.sin(i * 1.7)) }
    g.lineTo(s.A, 0.75); g.fill()
  } },
  { d: 0.35, live: true, sweep: true, flick: 0.003, glow: 0.7, gate: 0.72, cut: 0.05, paint: (g, s) => {
    const b = 0.055, ground = 0.82, hx = s.A * 0.4, top = ground - 5 * b
    // le sol, la terre battue devant la porte
    g.fillStyle = rgba(60, 110, 50, 0.8); g.fillRect(0, ground, s.A, 1 - ground)
    // la lumière de la fenêtre sur le sol
    const lw = 0.82 + 0.12 * Math.sin(s.t * 2.3) * Math.sin(s.t * 0.7 + 1)
    g.fillStyle = rgba(255, 190, 110, 0.35 * lw); poly(g, [hx + 3.6 * b, ground, hx + 6 * b, ground, hx + 8.5 * b, 1, hx + 3 * b, 1]); g.fill()
    // les murs : un bloc sur deux un peu plus clair ; le toit en escalier ; la cheminée
    for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { const k = (i + j) % 2 ? 1 : 0.86; g.fillStyle = rgba(150 * k | 0, 112 * k | 0, 76 * k | 0, 1); g.fillRect(hx + i * b, top + j * b, b + 0.001, b + 0.001) }
    for (let k = 0; k < 4; k++) { g.fillStyle = rgba(120 - k * 6, 50, 44, 1); g.fillRect(hx - b + k * b, top - (k + 1) * b, 9 * b - 2 * k * b, b + 0.001) }
    g.fillStyle = rgba(110, 100, 96, 1); g.fillRect(hx + 5 * b, top - 4 * b, b, 2 * b)
    // la porte, la fenêtre allumée
    g.fillStyle = rgba(40, 24, 16, 1); g.fillRect(hx + 1 * b, top + 2 * b, b * 1.4, b * 3)
    g.fillStyle = rgba(255, 200 * lw | 0, 120, 1); g.fillRect(hx + 3.7 * b, top + 1.2 * b, b * 2, b * 1.6)
    g.fillStyle = rgba(90, 60, 40, 1); g.fillRect(hx + 4.65 * b, top + 1.2 * b, b * 0.12, b * 1.6)
    // la fumée : des blocs qui montent et s'effacent
    for (let i = 0; i < 4; i++) {
      const p = fract(s.t / 4.5 + i / 4), x = hx + 5 * b + Math.sin(p * 4 + i) * b * 0.6 + p * b * 1.6, y = top - 4.4 * b - p * 0.28, z = b * (0.6 + p * 0.7)
      g.fillStyle = rgba(170, 175, 180, 0.6 * (1 - p)); g.fillRect(x, y, z, z)
    }
    // l'arbre
    g.fillStyle = rgba(90, 60, 36, 1); g.fillRect(hx + 9.6 * b, ground - 3 * b, b, 3 * b)
    for (const [i, j, k] of [[8.6, -6, 0.8], [9.6, -6, 1], [10.6, -6, 0.75], [8.6, -5, 0.9], [9.6, -5, 1], [10.6, -5, 0.85], [9.6, -7, 0.8], [8.6, -4, 0.7], [10.6, -4, 0.75]] as const) { g.fillStyle = rgba(60 * k | 0, 130 * k | 0, 60 * k | 0, 1); g.fillRect(hx + i * b, ground + j * b, b + 0.001, b + 0.001) }
    // le villageois : grosse tête, long nez, robe ; de temps en temps, un cœur monte (il a des amis)
    const vx = s.A * 0.14, u = b * 0.85
    const px = (i: number, j: number, w: number, hh: number, c: string) => { g.fillStyle = c; g.fillRect(vx + i * u, ground + j * u, w * u, hh * u) }
    px(0, -9.5, 3, 3, rgba(220, 170, 130)); px(0.2, -8.6, 2.6, 0.45, rgba(60, 40, 30)); px(1.15, -8.1, 0.7, 1.9, rgba(235, 180, 140))
    px(-0.2, -6.5, 3.4, 6.5, rgba(110, 80, 60)); px(-0.4, -5.3, 3.8, 1.2, rgba(140, 100, 70))
    const hp = fract(s.t / 5)
    if (hp < 0.6) glowDisc(g, vx + 1.5 * u + Math.sin(hp * 9) * u * 0.4, ground - 10.5 * u - hp * 0.2, s.ky * 2, [255, 143, 184], 1 - hp / 0.6)
  } },
  { d: -0.6, live: true, pick: grass, cut: 0.06, glow: 0.7, gate: 0.6, paint: (g, s) => {
    // l'herbe au premier plan : plus claire vers le haut des brins, éclairée par la fenêtre au centre
    g.fillStyle = vgrad(g, 0.8, 1, [[0, rgba(110, 180, 80, 0.55)], [1, rgba(40, 90, 40, 0.9)]])
    g.beginPath(); g.moveTo(0, 1)
    for (let i = 0; i <= 40; i++) { const x = (i / 40) * s.A; g.lineTo(x, 0.86 - 0.05 * h1(i * 3.7) - 0.03 * Math.sin(i * 0.8 + s.t * 0.9)) }
    g.lineTo(s.A, 1); g.fill()
    g.fillStyle = rgba(255, 200, 120, 0.3); g.fillRect(s.A * 0.55, 0.84, s.A * 0.2, 0.16)
    // les lucioles
    for (let i = 0; i < 7; i++) {
      const x = fract(h1(i + 3) + s.t * 0.012 * (1 + h1(i))) * s.A, y = 0.45 + 0.4 * h1(i * 2.1) + Math.sin(s.t * 0.9 + i) * 0.04
      const a = 0.5 + 0.5 * Math.sin(s.t * 2.1 + i * 1.7)
      if (a > 0.2) glowDisc(g, x, y, s.ky * 2.2, i % 3 ? [217, 239, 58] : [255, 143, 184], a)
    }
  } },
]

// ---------- Nexta : un cockpit à l'aube ----------
const CURVE = [0.32, 0.36, 0.3, 0.42, 0.4, 0.52, 0.48, 0.6, 0.66, 0.62, 0.74, 0.8]
const NEXTA: Layer[] = [
  { d: 1, ramp: ' .·:-=+*', cut: 0.05, glow: 0.65, gate: 0.55, paint: (g, s) => {
    const hz = 0.5
    g.fillStyle = vgrad(g, 0.05, hz, [[0, rgba(40, 110, 100, 0.2)], [0.7, rgba(150, 90, 80, 0.35)], [1, rgba(220, 120, 90, 0.55)]]); g.fillRect(0, 0.05, s.A, hz - 0.05)
    glowDisc(g, s.A * 0.6, hz, 0.42, [255, 150, 110], 0.75)
    g.fillStyle = rgba(255, 236, 210, 1); g.beginPath(); g.arc(s.A * 0.6, hz, 0.075, Math.PI, TAU); g.fill()
    // la terre : des lignes qui filent vers l'horizon
    g.fillStyle = rgba(30, 90, 80, 0.45); g.fillRect(0, hz, s.A, 1 - hz)
    g.strokeStyle = rgba(140, 220, 200, 0.7); g.lineWidth = s.ky * 0.6
    for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(s.A * 0.6, hz); g.lineTo(s.A * 0.6 + i * s.A * 0.3, 1.1); g.stroke() }
  } },
  { d: 0.25, live: true, sweep: true, flick: 0.003, glow: 0.7, gate: 0.72, cut: 0.05, paint: (g, s) => {
    // les montants du pare-brise et la planche de bord
    // le noir de la cabine masque le paysage ; le pare-brise n'est qu'un trait
    g.fillStyle = rgba(0, 0, 0, 1)
    poly(g, [0, 0, s.A * 0.1, 0, s.A * 0.04, 0.62, 0, 0.62]); g.fill()
    poly(g, [s.A, 0, s.A * 0.9, 0, s.A * 0.96, 0.62, s.A, 0.62]); g.fill()
    g.fillRect(0, 0, s.A, 0.05); g.fillRect(0, 0.6, s.A, 0.4)
    g.strokeStyle = rgba(150, 190, 180, 0.8); g.lineWidth = s.ky * 0.6
    g.beginPath(); g.moveTo(0, 0.05); g.lineTo(s.A, 0.05); g.moveTo(s.A * 0.1, 0.05); g.lineTo(s.A * 0.04, 0.62); g.moveTo(s.A * 0.9, 0.05); g.lineTo(s.A * 0.96, 0.62); g.stroke()
    g.fillStyle = rgba(245, 241, 236, 0.8); g.fillRect(0, 0.6, s.A, s.ky * 0.6)
    // deux jauges, leurs aiguilles qui respirent
    for (const [x, base] of [[s.A * 0.19, 0.62], [s.A * 0.81, 0.4]]) {
      const cy = 0.82, r = 0.13, v = base + Math.sin(s.t * 0.8 + x) * 0.06
      g.strokeStyle = rgba(120, 150, 144, 1); g.lineWidth = r * 0.28; g.beginPath(); g.arc(x, cy, r, Math.PI * 0.8, Math.PI * 2.2); g.stroke()
      g.strokeStyle = rgba(255, 107, 74, 1); g.beginPath(); g.arc(x, cy, r, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * v)); g.stroke()
      const a = Math.PI * (0.8 + 1.4 * v)
      g.strokeStyle = rgba(245, 241, 236, 1); g.lineWidth = s.kx * 1.2; g.beginPath(); g.moveTo(x, cy); g.lineTo(x + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9); g.stroke()
    }
    // l'écran du milieu : la courbe qui monte, un repère qui la parcourt
    const x0 = s.A * 0.36, x1 = s.A * 0.64, y0 = 0.68, y1 = 0.94
    g.strokeStyle = rgba(120, 150, 144, 1); g.lineWidth = s.ky * 0.6; g.strokeRect(x0, y0, x1 - x0, y1 - y0)
    const X = (i: number) => mix(x0 + 0.02, x1 - 0.02, i / (CURVE.length - 1)), Y = (v: number) => mix(y1 - 0.02, y0 + 0.02, v)
    g.beginPath(); CURVE.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)))); g.lineTo(X(CURVE.length - 1), y1); g.lineTo(X(0), y1); g.closePath()
    g.fillStyle = rgba(255, 107, 74, 0.35); g.fill()
    g.beginPath(); CURVE.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)))); g.strokeStyle = rgba(245, 241, 236, 1); g.lineWidth = s.ky * 0.8; g.stroke()
    const p = fract(s.t / 7) * (CURVE.length - 1), i = Math.floor(p), v = mix(CURVE[i], CURVE[Math.min(CURVE.length - 1, i + 1)], p - i)
    glowDisc(g, X(p), Y(v), s.ky * 2.4, [255, 140, 110], 1)
  } },
  { d: -0.6, ramp: ' .·:', cut: 0.06, glow: 0.2, gate: 0.7, paint: (g, s) => {
    // un reflet du soleil sur le pare-brise
    g.fillStyle = rgba(255, 170, 130, 0.18)
    poly(g, [s.A * 0.62, 0.05, s.A * 0.7, 0.05, s.A * 0.5, 0.6, s.A * 0.42, 0.6]); g.fill()
  } },
]

// ---------- Orchestre à l'École : un violon sous le projecteur, six lampes de rampe ----------
// La jauge de don a six paliers (src/dossiers.ts) : chaque palier ajoute un instrument à la musique. Ici, les six
// lampes de la rampe s'allument une à une, et plus il y en a, plus les notes montent du violon.
const oaeLevel = (t: number) => Math.min(6, 1 + Math.floor(fract(t / 14) * 8)) // 1 à 6 paliers, puis on recommence
function violin(g: CanvasRenderingContext2D, s: S, x: number, y: number, z: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z)
  const body = (cy: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(0, cy, rx, ry, 0, 0, TAU); g.fill() }
  g.fillStyle = vgrad(g, -0.3, 0.32, [[0, rgba(235, 160, 70)], [1, rgba(190, 100, 36)]])
  body(-0.13, 0.15, 0.14); body(0.15, 0.19, 0.17); g.fillRect(-0.1, -0.06, 0.2, 0.12)
  g.fillStyle = rgba(0, 0, 0, 1)
  g.beginPath(); g.ellipse(-0.14, 0.01, 0.045, 0.06, 0, 0, TAU); g.fill()
  g.beginPath(); g.ellipse(0.14, 0.01, 0.045, 0.06, 0, 0, TAU); g.fill()
  g.strokeStyle = rgba(40, 20, 8, 1); g.lineWidth = 0.018
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 0.07, -0.02); g.bezierCurveTo(sx * 0.1, 0.05, sx * 0.04, 0.1, sx * 0.075, 0.17); g.stroke() }
  g.fillStyle = rgba(170, 100, 44, 1); g.fillRect(-0.03, -0.52, 0.06, 0.4)
  g.fillStyle = rgba(30, 16, 8, 1); g.fillRect(-0.016, -0.5, 0.032, 0.62)
  g.fillStyle = rgba(255, 240, 200, 1); g.fillRect(-0.06, 0.07, 0.12, 0.02)
  g.fillStyle = rgba(255, 245, 220, 0.9); for (const o of [-0.009, 0.009]) g.fillRect(o - 0.002, -0.5, 0.004, 0.76)
  g.fillStyle = rgba(200, 130, 60, 1); g.beginPath(); g.arc(0, -0.56, 0.045, 0, TAU); g.fill()
  g.fillStyle = rgba(40, 24, 12, 1); g.fillRect(-0.05, 0.27, 0.1, 0.04)
  g.restore()
}
const OAE: Layer[] = [
  { d: 1, pick: (v) => (v < 0.14 ? '.' : v < 0.32 ? ':' : '|'), cut: 0.05, paint: (g, s) => {
    // le rideau, de chaque côté : des plis éclairés par la rampe d'en bas
    for (let i = 0; i < 30; i++) {
      const u = i / 30, x = u * s.A, side = Math.min(u, 1 - u)
      if (side > 0.24) continue
      const k = 0.55 + 0.45 * Math.sin(i * 1.4)
      g.fillStyle = vgrad(g, 0, 0.8, [[0, rgba(120 * k | 0, 24, 20, 0.45)], [1, rgba(220 * k | 0, 50 * k | 0, 30, 0.9)]])
      g.fillRect(x, 0, s.A / 30 + 0.002, 0.8)
    }
  } },
  { d: 0.3, live: true, sweep: true, flick: 0.003, glow: 0.75, gate: 0.82, cut: 0.05, paint: (g, s) => {
    const fl = 0.8, cx = s.A * 0.5, lvl = oaeLevel(s.t)
    // le cône du projecteur et sa flaque sur le plancher
    const cone = g.createLinearGradient(0, 0, 0, fl)
    cone.addColorStop(0, rgba(255, 240, 200, 0.04)); cone.addColorStop(1, rgba(255, 225, 160, 0.2))
    g.fillStyle = cone; poly(g, [cx - 0.03, 0, cx + 0.03, 0, cx + 0.34, fl + 0.04, cx - 0.34, fl + 0.04]); g.fill()
    // le plancher, ses lames en perspective
    g.fillStyle = vgrad(g, fl, 1, [[0, rgba(170, 120, 60, 0.75)], [1, rgba(110, 70, 34, 0.7)]]); g.fillRect(0, fl, s.A, 1 - fl)
    g.strokeStyle = rgba(60, 36, 16, 1); g.lineWidth = s.ky * 0.5
    for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(cx + i * s.A * 0.05, fl); g.lineTo(cx + i * s.A * 0.14, 1); g.stroke() }
    g.fillStyle = rgba(255, 230, 170, 0.55); g.beginPath(); g.ellipse(cx, fl + 0.05, 0.32, 0.05, 0, 0, TAU); g.fill()
    // le violon, debout sur son pied
    violin(g, s, cx, 0.46, 0.78, -0.2)
    glowDisc(g, cx, 0.015, 0.05, [255, 250, 225], 1)
    // les six lampes de la rampe, une par palier
    for (let k = 0; k < 6; k++) {
      const x = s.A * (0.16 + k * 0.136), y = 0.89, on = k < lvl
      g.fillStyle = rgba(80, 60, 40, 1); g.fillRect(x - 0.035, y, 0.07, 0.05)
      if (on) { glowDisc(g, x, y, 0.07, [255, 193, 8], 1); g.fillStyle = rgba(255, 240, 180, 1); g.fillRect(x - 0.02, y - s.ky * 0.5, 0.04, s.ky) }
      else { g.fillStyle = rgba(120, 100, 70, 0.8); g.fillRect(x - 0.02, y - s.ky * 0.5, 0.04, s.ky) }
    }
  } },
  { d: -0.5, live: true, ramp: ' .♪♫', cut: 0.1, glow: 0.5, gate: 0.5, edge: false, paint: (g, s) => {
    // des notes montent du violon : deux par palier atteint
    const lvl = oaeLevel(s.t)
    for (let k = 0; k < lvl * 2; k++) {
      const p = fract(s.t / 4 + k * 0.29), x = s.A * 0.5 + (h1(k + 4) - 0.5) * 0.7 + Math.sin(p * 5 + k) * 0.04
      g.fillStyle = rgba(255, 253, 230, (1 - p) * 0.95); g.fillRect(x, 0.5 - p * 0.45, s.kx, s.ky)
    }
  } },
]

// ---------- Rhinov : un salon au crépuscule ----------
const RHINOV: Layer[] = [
  { d: 1, ramp: ' .·:-=+*#', cut: 0.05, glow: 0.5, gate: 0.7, paint: (g, s) => {
    const X = (u: number) => u * s.A
    // le mur du fond, le sol, la fenêtre au crépuscule
    g.fillStyle = rgba(150, 110, 84, 0.3); g.fillRect(0, 0, s.A, 0.7)
    g.fillStyle = vgrad(g, 0.7, 1, [[0, rgba(150, 110, 76, 0.5)], [1, rgba(190, 140, 96, 0.7)]]); g.fillRect(0, 0.7, s.A, 0.3)
    g.fillStyle = vgrad(g, 0.1, 0.58, [[0, rgba(60, 70, 130, 1)], [0.6, rgba(196, 100, 70, 1)], [1, rgba(255, 190, 130, 1)]]); g.fillRect(X(0.06), 0.1, X(0.22), 0.48)
    g.fillStyle = rgba(40, 30, 26, 1); g.fillRect(X(0.17) - s.kx * 0.5, 0.1, s.kx, 0.48); g.fillRect(X(0.06), 0.33, X(0.22), s.ky * 0.6)
    // la lumière de la fenêtre au sol
    g.fillStyle = rgba(255, 180, 120, 0.25); poly(g, [X(0.06), 0.72, X(0.28), 0.72, X(0.42), 1, X(0.1), 1]); g.fill()
    // un cadre au mur
    g.fillStyle = rgba(233, 227, 214, 0.55); g.fillRect(X(0.44), 0.16, X(0.16), 0.16)
    g.fillStyle = rgba(196, 71, 45, 0.6); g.fillRect(X(0.455), 0.185, X(0.13), 0.11)
  } },
  { d: 0.3, live: true, sweep: true, flick: 0.003, glow: 0.7, gate: 0.9, cut: 0.05, paint: (g, s) => {
    const X = (u: number) => u * s.A, lamp = 0.9 + 0.06 * Math.sin(s.t * 1.7) * Math.sin(s.t * 0.4)
    // le tapis
    g.fillStyle = rgba(233, 227, 214, 0.45); poly(g, [X(0.3), 0.8, X(0.8), 0.8, X(0.88), 0.96, X(0.24), 0.96]); g.fill()
    // le canapé : dossier, assise, accoudoirs, coussins
    g.fillStyle = rgba(196, 71, 45, 1); g.fillRect(X(0.34), 0.48, X(0.42), 0.16)
    g.fillStyle = rgba(220, 96, 66, 1); g.fillRect(X(0.34), 0.6, X(0.42), 0.1)
    g.fillStyle = rgba(150, 50, 32, 1); g.fillRect(X(0.34), 0.69, X(0.42), 0.05)
    g.fillStyle = rgba(176, 60, 38, 1); g.fillRect(X(0.31), 0.53, X(0.05), 0.2); g.fillRect(X(0.74), 0.53, X(0.05), 0.2)
    g.fillStyle = rgba(205, 192, 172, 1); g.fillRect(X(0.38), 0.5, X(0.1), 0.1); g.fillRect(X(0.6), 0.5, X(0.1), 0.1)
    // le lampadaire : le pied, l'abat-jour allumé, la lumière sur le mur
    glowDisc(g, X(0.86), 0.3, 0.28, [255, 210, 150], 0.35 * lamp)
    g.fillStyle = rgba(80, 70, 60, 1); g.fillRect(X(0.86) - s.kx * 0.5, 0.3, s.kx, 0.45)
    g.fillStyle = rgba(255, 236, 200, lamp); poly(g, [X(0.82), 0.32, X(0.9), 0.32, X(0.88), 0.22, X(0.84), 0.22]); g.fill()
    // la plante
    g.fillStyle = rgba(150, 110, 80, 1); g.fillRect(X(0.21), 0.64, X(0.06), 0.1)
    for (let i = 0; i < 7; i++) { const t = i / 6; g.fillStyle = rgba(80, 140, 80, 1); g.beginPath(); g.ellipse(X(0.24 + (t - 0.5) * 0.08), 0.56 - Math.sin(t * Math.PI) * 0.08, s.kx * 1.5, 0.06, (t - 0.5) * 1.2, 0, TAU); g.fill() }
  } },
  { d: -0.5, live: true, ramp: ' .·', cut: 0.08, glow: 0.3, gate: 0.6, paint: (g, s) => {
    // de la poussière dans la lumière de la fenêtre
    for (let i = 0; i < 12; i++) {
      const p = fract(h1(i) + s.t * 0.02 * (0.5 + h1(i + 9))), x = s.A * (0.08 + h1(i * 1.9) * 0.3) + p * 0.05, y = 0.2 + fract(h1(i * 4.1) + p) * 0.7
      g.fillStyle = rgba(255, 220, 180, 0.5 + 0.4 * Math.sin(s.t + i)); g.fillRect(x, y, s.kx, s.ky)
    }
  } },
]

// ---------- Audit MaCoque : une coque devant le radar des huit axes ----------
function phone(g: CanvasRenderingContext2D, s: S, cx: number, cy: number, rot: number, k: number, shine: number) {
  const w = 0.3, hh = 0.62, r = 0.05
  g.save(); g.translate(cx, cy); g.rotate(rot)
  g.fillStyle = vgrad(g, -hh / 2, hh / 2, [[0, rgba(217 * k | 0, 221 * k | 0, 230 * k | 0, 1)], [1, rgba(120 * k | 0, 128 * k | 0, 150 * k | 0, 1)]])
  g.beginPath(); g.roundRect(-w / 2, -hh / 2, w, hh, r); g.fill()
  g.fillStyle = rgba(10, 12, 20, 1); g.beginPath(); g.roundRect(-w / 2 + 0.03, -hh / 2 + 0.03, 0.13, 0.13, 0.03); g.fill()
  for (const [ox, oy] of [[0.065, 0.065], [0.125, 0.065], [0.095, 0.125]]) glowDisc(g, -w / 2 + ox, -hh / 2 + oy, 0.025, [140, 150, 255], 0.9 * k)
  // le reflet qui glisse sur la coque
  g.save(); g.beginPath(); g.roundRect(-w / 2, -hh / 2, w, hh, r); g.clip()
  g.fillStyle = rgba(255, 255, 255, 0.5 * k); const y = mix(-hh, hh, shine)
  poly(g, [-w, y + 0.1, w, y - 0.2, w, y - 0.12, -w, y + 0.18]); g.fill()
  g.restore(); g.restore()
}
const AUDIT: Layer[] = [
  { d: 1, live: true, ramp: ' .·:-+*#', cut: 0.05, glow: 0.6, gate: 0.6, paint: (g, s) => {
    const cx = s.A * 0.5, cy = 0.5, R = 0.44
    // le radar : huit axes, trois cercles, un balayage qui tourne
    g.strokeStyle = rgba(110, 120, 255, 0.8); g.lineWidth = s.ky * 0.7
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R * 1.3, cy + Math.sin(a) * R); g.stroke() }
    for (const k of [0.35, 0.68, 1]) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = (i / 8) * TAU; const x = cx + Math.cos(a) * R * 1.3 * k, y = cy + Math.sin(a) * R * k; if (i) g.lineTo(x, y); else g.moveTo(x, y) } g.stroke() }
    const a = s.t * 0.7
    for (let i = 0; i < 10; i++) { const b = a - i * 0.06; g.strokeStyle = rgba(150, 160, 255, 0.7 * (1 - i / 10)); g.lineWidth = s.ky * 0.8; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(b) * R * 1.3, cy + Math.sin(b) * R); g.stroke() }
    for (let i = 0; i < 8; i++) { const b = (i / 8) * TAU, d = fract((a - b) / TAU); glowDisc(g, cx + Math.cos(b) * R * 1.3, cy + Math.sin(b) * R, s.ky * 2.2, [180, 190, 255], d < 0.2 ? 1 - d * 4 : 0.2) }
  } },
  { d: 0.2, live: true, sweep: true, flick: 0.002, glow: 0.45, gate: 0.85, cut: 0.05, paint: (g, s) => {
    const sh = fract(s.t / 6)
    phone(g, s, s.A * 0.62, 0.48, 0.18, 0.45, fract(sh + 0.5))
    phone(g, s, s.A * 0.44, 0.53, -0.1, 1, sh)
  } },
]

const SCENES: Record<string, Layer[]> = { snipe: SNIPE, smash: SMASH, echo: ECHO, campus: CAMPUS, village: VILLAGE, nexta: NEXTA, oae: OAE, rhinov: RHINOV, audit: AUDIT }

// ---------- le moteur ----------
// couleurs quantifiées sur 5 bits par canal : une chaîne par couleur, créée une seule fois
const CSS: string[] = new Array(32768)
const css = (k: number) => CSS[k] ?? (CSS[k] = `rgb(${((k >> 10) << 3) | 4},${(((k >> 5) & 31) << 3) | 4},${((k & 31) << 3) | 4})`)

type LI = {
  L: Layer; cv: HTMLCanvasElement; g: CanvasRenderingContext2D
  lo: HTMLCanvasElement; lg: CanvasRenderingContext2D // la peinture, une cellule par pixel
  gl: HTMLCanvasElement; gg: CanvasRenderingContext2D; gi: ImageData // le halo, même grille
  gb: HTMLCanvasElement; gbg: CanvasRenderingContext2D // le halo flouté (demi-grille)
  ch: string[]; ck: Uint16Array
}
type Inst = {
  id: string; el: HTMLElement; slot: HTMLElement | null; layers: LI[]
  cols: number; rows: number; cw: number; chh: number; W: number; H: number; s: S
  visible: boolean; ready: boolean; last: number; active: boolean
  lx: number; ly: number; lk: number; lt: number; lit: boolean // la lumière du pointeur : position (0 à 1), force, cible
  lum: Float32Array; jit: Float32Array; dith: Float32Array // un tirage fixe par cellule : grain des aplats, tramage des zones sombres
}
const all = new Set<Inst>()
const byEl = new WeakMap<HTMLElement, Inst>()
let looping = false

// l'atlas des glyphes : chaque couple (glyphe, couleur) est dessiné une fois dans une tuile, puis copié
// (drawImage) ; bien plus rapide qu'un fillText par cellule. Un atlas par taille de cellule, partagé par les cartes.
type Atlas = { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; w: number; h: number; fs: number; map: Map<number, number>; n: number }
const AC = 64 // tuiles par côté
const atlases = new Map<string, Atlas>()
const glyphId = new Map<string, number>()
function atlasFor(cw: number, chh: number): Atlas {
  const w = Math.ceil(cw), h = Math.ceil(chh), k = `${w}x${h}`
  let A = atlases.get(k)
  if (!A) {
    const cv = canvas(w * AC, h * AC), g = cv.getContext('2d')!
    A = { cv, g, w, h, fs: Math.round(chh * 1.02), map: new Map(), n: 0 }
    atlases.set(k, A)
  }
  return A
}
function tile(A: Atlas, c: string, key: number) {
  let gi = glyphId.get(c)
  if (gi === undefined) { gi = glyphId.size; glyphId.set(c, gi) }
  const id = key * 256 + gi
  let n = A.map.get(id)
  if (n === undefined) {
    if (A.n >= AC * AC) { A.g.clearRect(0, 0, A.cv.width, A.cv.height); A.map.clear(); A.n = 0 }
    n = A.n++; A.map.set(id, n)
    const g = A.g
    g.font = `${A.fs}px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = css(key)
    g.fillText(c, ((n % AC) + 0.5) * A.w, (Math.floor(n / AC) + 0.56) * A.h)
  }
  return n
}

function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

function size(I: Inst) {
  const lw = I.layers[0].cv.clientWidth, lh = I.layers[0].cv.clientHeight
  if (!lw || !lh) return false
  const dpr = Math.min(2, devicePixelRatio || 1)
  const W = Math.round(lw * dpr), H = Math.round(lh * dpr)
  if (W === I.W && H === I.H && I.ready) return false
  // une cellule de 4,4 à 6 px de large (CSS), à la proportion du glyphe de Departure Mono (0,636)
  const cw = Math.max(4.4, Math.min(6, lw / 68)) * dpr, chh = cw / 0.636 * 0.94
  I.W = W; I.H = H; I.cw = W / Math.floor(W / cw); I.chh = H / Math.floor(H / chh)
  I.cols = Math.round(W / I.cw); I.rows = Math.round(H / I.chh)
  I.s.A = lw / lh; I.s.kx = I.s.A / I.cols; I.s.ky = 1 / I.rows
  for (const li of I.layers) {
    li.cv.width = W; li.cv.height = H
    li.lo.width = I.cols; li.lo.height = I.rows
    li.gl.width = I.cols; li.gl.height = I.rows; li.gi = li.gg.createImageData(I.cols, I.rows)
    li.gb.width = Math.max(1, I.cols >> 1); li.gb.height = Math.max(1, I.rows >> 1)
    li.ch = new Array(I.cols * I.rows).fill(''); li.ck = new Uint16Array(I.cols * I.rows)
  }
  const N = I.cols * I.rows
  I.lum = new Float32Array(N); I.jit = new Float32Array(N); I.dith = new Float32Array(N)
  for (let o = 0; o < N; o++) { I.jit[o] = h1(o * 1.37 + 0.5); I.dith[o] = h1(o * 2.71 + 9.1) }
  I.ready = true
  return true
}

function render(I: Inst, li: LI, t: number, fx: boolean) {
  const { L, g, lg } = li, { cols, rows, cw, chh, s } = I
  s.t = t
  lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, cols, rows)
  lg.setTransform(cols / s.A, 0, 0, rows, 0, 0)
  L.paint(lg, s)
  const d = lg.getImageData(0, 0, cols, rows).data
  const gd = li.gi.data; gd.fill(0)
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, I.W, I.H)
  const A = atlasFor(cw, chh), aw = A.w, ah = A.h, atl = A.cv
  const ramp = L.ramp ?? RAMP, n = ramp.length, cut = L.cut ?? 0.05, gate = L.gate ?? 0.6
  const sweep = fx && L.sweep, flick = fx ? L.flick ?? 0 : 0
  const lk = fx ? I.lk : 0, lx = I.lx * s.A, ly = I.ly
  const edges = L.edge ?? !L.pick
  // 1. l'intensité de chaque cellule : entre la luminance et le canal le plus fort, pour que les couleurs
  //    saturées (rouge de rideau, bleu de nuit) ne disparaissent pas
  const lum = I.lum
  for (let o = 0, k = 0; o < lum.length; o++, k += 4) {
    const r = d[k], gg = d[k + 1], b = d[k + 2]
    lum[o] = (((r * 0.3 + gg * 0.59 + b * 0.11) * 0.55 + Math.max(r, gg, b) * 0.45) / 255) * (d[k + 3] / 255)
  }
  // la lumière en biais : une bande qui traverse la scène toutes les 9 s
  const band = fract(t / 9) * (s.A + 1.6) - 0.8
  for (let j = 0; j < rows; j++) {
    const y = (j + 0.5) / rows
    for (let i = 0; i < cols; i++) {
      const o = j * cols + i, k = o * 4
      const v0 = lum[o]
      // une peinture opaque et sombre cache les plans de derrière (le noir de la cabine, le mur d'une maison)
      if (v0 < cut * 0.8) { li.ch[o] = ''; if (d[k + 3] > 200) { g.fillStyle = OCC; g.fillRect(i * cw, j * chh, cw + 1, chh + 1) } continue }
      let v = v0 * (0.9 + 0.2 * I.jit[o])
      const x = ((i + 0.5) / cols) * s.A
      let wb = 0
      if (sweep) { const e = x - y * 0.45 - band; wb = Math.exp(-e * e * 30); v *= 1 + 0.4 * wb }
      // la lumière du pointeur : un disque doux qui éclaire et fait sortir des glyphes de l'ombre, là où il passe
      let lb = 0
      if (lk > 0.003) { const dx = x - lx, dy = y - ly; lb = lk * Math.exp(-(dx * dx + dy * dy) * 12); v *= 1 + lb; wb += lb * 0.6 }
      // sous le seuil, rien ; dans les zones sombres, une cellule sur deux, trois, quatre (tramage fixe) : le noir
      // reste noir, les dégradés deviennent des semis de glyphes
      if (v < cut || (v < DITH && I.dith[o] * DITH > v * 1.15)) { li.ch[o] = ''; continue }
      let c = L.pick ? L.pick(v, x, y, t) : ramp[Math.min(n - 1, 1 + Math.floor(v * (n - 1)))]
      // 2. les contours : là où l'intensité change fort, le glyphe suit le bord (| - / \), un peu plus clair
      let edge = 0
      if (edges && i > 0 && j > 0 && i < cols - 1 && j < rows - 1) {
        const gx = lum[o + 1] - lum[o - 1] + 0.5 * (lum[o - cols + 1] - lum[o - cols - 1] + lum[o + cols + 1] - lum[o + cols - 1])
        const gy = lum[o + cols] - lum[o - cols] + 0.5 * (lum[o + cols - 1] - lum[o - cols - 1] + lum[o + cols + 1] - lum[o - cols + 1])
        const mg = Math.hypot(gx, gy)
        if (mg > 0.34 && v0 > 0.22) {
          edge = Math.min(1, (mg - 0.34) * 2)
          const ax = Math.abs(gx), ay = Math.abs(gy) * 1.4
          c = ax > ay * 2.2 ? '|' : ay > ax * 2.2 ? (gy > 0 ? '_' : '-') : gx * gy > 0 ? '/' : '\\'
        }
      }
      if ((flick || lb > 0.35) && Math.random() < flick + lb * 0.06) c = ramp[1 + Math.floor(Math.random() * (n - 1))] || c
      // couleur : celle de la peinture, portée à une intensité qui suit la luminance
      let r = d[k], gg = d[k + 1], b = d[k + 2]
      const m = Math.max(r, gg, b, 1), q = (78 + 177 * Math.sqrt(Math.min(1, v * 1.2 + edge * 0.25))) / m
      const wl = wb * 34
      r = Math.min(255, r * q + wl); gg = Math.min(255, gg * q + wl); b = Math.min(255, b * q + wl)
      const key = ((r >> 3) << 10) | ((gg >> 3) << 5) | (b >> 3)
      li.ch[o] = c; li.ck[o] = key
      const tn = tile(A, c, key)
      g.drawImage(atl, (tn % AC) * aw, Math.floor(tn / AC) * ah, aw, ah, i * cw, j * chh, aw, ah)
      if (v0 > gate) { const w = Math.min(1, (v0 - gate) / (1 - gate) + 0.25); gd[k] = r * w; gd[k + 1] = gg * w; gd[k + 2] = b * w; gd[k + 3] = 255 }
    }
  }
  // le halo : la grille des cellules claires, floutée, ajoutée par-dessus
  if (L.glow) {
    li.gg.putImageData(li.gi, 0, 0)
    const gb = li.gbg
    gb.clearRect(0, 0, li.gb.width, li.gb.height)
    gb.imageSmoothingEnabled = true; gb.drawImage(li.gl, 0, 0, li.gb.width, li.gb.height)
    g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true
    g.globalAlpha = L.glow; g.drawImage(li.gb, 0, 0, I.W, I.H)
    g.globalAlpha = L.glow * 0.5; g.drawImage(li.gl, 0, 0, I.W, I.H)
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
  }
}

function renderAll(I: Inst, t: number, fx: boolean, liveOnly = false) {
  for (const li of I.layers) if (!liveOnly || li.L.live || (fx && li.L.sweep)) render(I, li, t, fx)
}

function tick(now: number) {
  let any = false
  for (const I of all) {
    if (!I.el.isConnected) { all.delete(I); continue }
    if (!I.visible || !I.ready) continue
    any = true
    const on = !!I.slot?.classList.contains('center')
    if (!on) { if (I.active) { I.active = false; renderAll(I, now / 1000, false) } continue }
    if (now - I.last < 50) continue
    I.last = now
    // la lumière du pointeur glisse vers sa cible ; tant qu'elle est là, tous les plans sont repeints, puis une
    // dernière fois sans elle
    I.lk += (I.lt - I.lk) * 0.3
    if (I.lt === 0 && I.lk < 0.003) I.lk = 0
    const lit = I.lk > 0
    renderAll(I, now / 1000, true, I.active && !lit && !I.lit)
    I.lit = lit
    I.active = true
  }
  looping = any
  if (any) requestAnimationFrame(tick)
}
const wake = () => { if (!looping && !reduced) { looping = true; requestAnimationFrame(tick) } }

/** Monte la scène de chaque `[data-scene]` d'un conteneur : un canvas par plan, la profondeur en --d. */
export function mountScenes(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-scene]').forEach((el) => {
    const id = el.dataset.scene!, sc = SCENES[id]
    if (!sc || byEl.has(el)) return
    const layers: LI[] = sc.map((L) => {
      const cv = canvas(1, 1); cv.className = 'lyr'; cv.style.setProperty('--d', String(L.d)); cv.setAttribute('aria-hidden', 'true')
      el.appendChild(cv)
      const lo = canvas(1, 1), gl = canvas(1, 1), gb = canvas(1, 1)
      const gbg = gb.getContext('2d')!
      if ('filter' in gbg) gbg.filter = 'blur(1px)'
      return { L, cv, g: cv.getContext('2d')!, lo, lg: lo.getContext('2d', { willReadFrequently: true })!, gl, gg: gl.getContext('2d')!, gi: new ImageData(1, 1), gb, gbg, ch: [], ck: new Uint16Array(0) }
    })
    const I: Inst = { id, el, slot: el.closest('.slot'), layers, cols: 0, rows: 0, cw: 0, chh: 0, W: 0, H: 0, s: { A: 1, t: 0, kx: 0, ky: 0 }, visible: false, ready: false, last: 0, active: false, lx: 0.5, ly: 0.5, lk: 0, lt: 0, lit: false, lum: new Float32Array(0), jit: new Float32Array(0), dith: new Float32Array(0) }
    const fit = () => { if (size(I)) renderAll(I, reduced ? 2.2 : performance.now() / 1000, false) }
    document.fonts.load(`10px ${MONO}`).catch(() => null).then(() => { new ResizeObserver(fit).observe(el); fit() })
    new IntersectionObserver(([en]) => { I.visible = en.isIntersecting; if (I.visible) wake() }).observe(el)
    all.add(I)
    byEl.set(el, I)
  })
}

/** La lumière du pointeur sur une scène (x, y de 0 à 1 dans sa fenêtre), ou null pour l'éteindre. Visible sur la
 *  carte du centre seulement, qui est la seule animée. */
export function sceneLight(el: HTMLElement, x: number | null, y = 0.5) {
  const I = byEl.get(el)
  if (!I || reduced) return
  if (x === null) { I.lt = 0; return }
  // les plans débordent de 5 % de chaque côté de la fenêtre (.lyr, matrix.css)
  I.lx = (x + 0.05) / 1.1; I.ly = (y + 0.05) / 1.1; I.lt = 1
  wake()
}

// ---------- grossissement de la scène, pour entrer dans une carte ----------
export type ZoomSrc = { I: Inst; rects: DOMRect[]; c: number; fx: number; fy: number }

/** Le point visé : une cellule vide dans tous les plans, près du centre (on passe entre les caractères). */
export function zoomSource(el: HTMLElement | null): ZoomSrc | null {
  const I = el ? byEl.get(el) : undefined
  if (!el || !I || !I.ready || !I.cols) return null
  const rects = I.layers.map((li) => li.cv.getBoundingClientRect())
  const R = rects[Math.min(1, rects.length - 1)], box = el.getBoundingClientRect()
  const c = R.width / I.cols, ch = R.height / I.rows
  const ci = Math.floor((box.left + box.width / 2 - R.left) / c), cj = Math.floor((box.top + box.height * 0.48 - R.top) / ch)
  const empty = (i: number, j: number) => I.layers.every((li, n) => { const r = rects[n]; const ii = Math.floor((R.left + (i + 0.5) * c - r.left) / (r.width / I.cols)), jj = Math.floor((R.top + (j + 0.5) * ch - r.top) / (r.height / I.rows)); return ii < 0 || jj < 0 || ii >= I.cols || jj >= I.rows || !li.ch[jj * I.cols + ii] })
  let bi = ci, bj = cj, best = 1e9
  for (let j = Math.max(1, cj - 8); j < Math.min(I.rows - 2, cj + 8); j++) for (let i = Math.max(1, ci - 14); i < Math.min(I.cols - 2, ci + 14); i++) {
    if (!empty(i, j) || !empty(i + 1, j)) continue
    const dd = ((i - ci) / 1.6) ** 2 + (j - cj) ** 2
    if (dd < best) { best = dd; bi = i; bj = j }
  }
  return { I, rects, c, fx: R.left + (bi + 1) * c, fy: R.top + (bj + 0.5) * ch }
}

/** Dessine la scène grossie k fois : le point visé (fx, fy) tombe en (tx, ty) à l'écran (px CSS). */
export function drawZoom(g: CanvasRenderingContext2D, z: ZoomSrc, k: number, tx: number, ty: number, vw: number, vh: number) {
  const { I, rects, fx, fy } = z
  const X = (x: number) => tx + (x - fx) * k, Y = (y: number) => ty + (y - fy) * k
  g.textAlign = 'center'; g.textBaseline = 'middle'
  I.layers.forEach((li, n) => {
    const r = rects[n], cw = r.width / I.cols, ch = r.height / I.rows, sw = cw * k, sh = ch * k
    const i0 = Math.max(0, Math.floor((fx + (-sw - tx) / k - r.left) / cw)), i1 = Math.min(I.cols - 1, Math.ceil((fx + (vw + sw - tx) / k - r.left) / cw))
    const j0 = Math.max(0, Math.floor((fy + (-sh - ty) / k - r.top) / ch)), j1 = Math.min(I.rows - 1, Math.ceil((fy + (vh + sh - ty) / k - r.top) / ch))
    g.font = `${Math.round(sh * 1.02)}px ${MONO}`
    for (let j = j0; j <= j1; j++) {
      const y = Y(r.top + (j + 0.56) * ch)
      for (let i = i0; i <= i1; i++) {
        const o = j * I.cols + i, c = li.ch[o]
        if (!c) continue
        g.fillStyle = css(li.ck[o])
        g.fillText(c, X(r.left + (i + 0.5) * cw), y)
      }
    }
    if (li.L.glow) {
      g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true
      g.globalAlpha = li.L.glow * (1 - Math.min(1, Math.log(k) / 3))
      if (g.globalAlpha > 0.01) g.drawImage(li.gb, X(r.left), Y(r.top), r.width * k, r.height * k)
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
    }
  })
}
