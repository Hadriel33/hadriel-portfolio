// Affiches en glyphes (réf. « noai ») : une image source devient une affiche de points, de caractères ou de traits,
// à la couleur du projet, qui dérive lentement.
//
// Source : `public/sources/<id>.png` (ou .jpg, .webp) si le fichier existe. La liste des fichiers présents est
// lue au build par un petit plugin Vite (`virtual:poster-sources`, voir vite.config.ts) : pas de requête qui
// échoue, donc pas d'erreur 404 en console. Sans fichier, une forme dessinée ici en canvas sert de source
// (Rhinov : un canapé dans une pièce ; MaCoque : une coque de téléphone ; Padel Snipe : une raquette et une balle).
// Ce n'est jamais une fausse capture : c'est une illustration assumée, en glyphes.
//
// Perf : une seule boucle pour toutes les affiches, 30 images par seconde au plus, coupée hors écran ; la grille
// de luminance est calculée une fois par taille ; à chaque image on ne fait que des drawImage et des fillRect.
import SOURCES from 'virtual:poster-sources'

export type PosterMode = 'dots' | 'chars' | 'lines'
type Area = { x: number; y: number; w: number; h: number }
type Shape = (g: CanvasRenderingContext2D, a: Area) => void

const MONO = '"Departure Mono", ui-monospace, monospace'
const RAMP = ' .:-=+*#%@'
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------- formes de secours, dessinées en blanc sur noir (le blanc devient de l'encre) ----------
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const grey = (v: number) => `rgb(${Math.round(v * 255)},${Math.round(v * 255)},${Math.round(v * 255)})`

/** Rhinov : une pièce en perspective, une fenêtre, sa lumière au sol, un canapé, une lampe, une plante. */
const room: Shape = (g, a) => {
  const X = (u: number) => a.x + u * a.w, Y = (v: number) => a.y + v * a.h
  // mur du fond et sol en perspective
  g.fillStyle = grey(0.07); g.fillRect(X(0.16), Y(0.08), a.w * 0.68, a.h * 0.6)
  g.fillStyle = grey(0.03)
  g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(0.16), Y(0.08)); g.lineTo(X(0.16), Y(0.68)); g.lineTo(X(0), Y(0.9)); g.fill()
  g.beginPath(); g.moveTo(X(1), Y(0)); g.lineTo(X(0.84), Y(0.08)); g.lineTo(X(0.84), Y(0.68)); g.lineTo(X(1), Y(0.9)); g.fill()
  const fl = g.createLinearGradient(0, Y(0.68), 0, Y(1))
  fl.addColorStop(0, grey(0.14)); fl.addColorStop(1, grey(0.3))
  g.fillStyle = fl
  g.beginPath(); g.moveTo(X(0.16), Y(0.68)); g.lineTo(X(0.84), Y(0.68)); g.lineTo(X(1), Y(0.9)); g.lineTo(X(1), Y(1)); g.lineTo(X(0), Y(1)); g.lineTo(X(0), Y(0.9)); g.fill()
  // lames du parquet, en fuite vers le centre
  g.strokeStyle = grey(0.04); g.lineWidth = Math.max(1, a.w / 250)
  for (let i = 0; i <= 8; i++) { const u = i / 8; g.beginPath(); g.moveTo(X(0.16 + u * 0.68), Y(0.68)); g.lineTo(X(-0.2 + u * 1.4), Y(1)); g.stroke() }
  // fenêtre sur le mur de gauche, et sa lumière posée au sol
  g.fillStyle = grey(0.95)
  g.beginPath(); g.moveTo(X(0.03), Y(0.16)); g.lineTo(X(0.12), Y(0.2)); g.lineTo(X(0.12), Y(0.52)); g.lineTo(X(0.03), Y(0.58)); g.fill()
  g.fillStyle = grey(0.62)
  g.beginPath(); g.moveTo(X(0.16), Y(0.74)); g.lineTo(X(0.42), Y(0.74)); g.lineTo(X(0.5), Y(0.92)); g.lineTo(X(0.12), Y(0.92)); g.fill()
  // tableau au mur
  g.fillStyle = grey(0.55); g.fillRect(X(0.38), Y(0.18), a.w * 0.2, a.h * 0.15)
  g.fillStyle = grey(0.3); g.fillRect(X(0.395), Y(0.2), a.w * 0.17, a.h * 0.11)
  // canapé : dossier, assise, accoudoirs, coussins
  g.fillStyle = grey(0.55); rr(g, X(0.3), Y(0.42), a.w * 0.44, a.h * 0.16, a.w * 0.02); g.fill()
  g.fillStyle = grey(0.78); rr(g, X(0.3), Y(0.54), a.w * 0.44, a.h * 0.1, a.w * 0.015); g.fill()
  g.fillStyle = grey(0.42); g.fillRect(X(0.3), Y(0.63), a.w * 0.44, a.h * 0.06)
  g.fillStyle = grey(0.66); rr(g, X(0.27), Y(0.48), a.w * 0.05, a.h * 0.2, a.w * 0.015); g.fill(); rr(g, X(0.72), Y(0.48), a.w * 0.05, a.h * 0.2, a.w * 0.015); g.fill()
  g.fillStyle = grey(0.92); rr(g, X(0.34), Y(0.45), a.w * 0.11, a.h * 0.1, a.w * 0.015); g.fill(); rr(g, X(0.58), Y(0.45), a.w * 0.11, a.h * 0.1, a.w * 0.015); g.fill()
  g.fillStyle = grey(0.2); g.fillRect(X(0.32), Y(0.69), a.w * 0.015, a.h * 0.03); g.fillRect(X(0.71), Y(0.69), a.w * 0.015, a.h * 0.03)
  // lampe sur pied, à droite
  g.fillStyle = grey(0.5); g.fillRect(X(0.8), Y(0.3), a.w * 0.006, a.h * 0.42)
  g.fillStyle = grey(1); g.beginPath(); g.moveTo(X(0.775), Y(0.3)); g.lineTo(X(0.835), Y(0.3)); g.lineTo(X(0.82), Y(0.22)); g.lineTo(X(0.79), Y(0.22)); g.fill()
  // plante en pot, à gauche
  g.fillStyle = grey(0.5); g.fillRect(X(0.2), Y(0.62), a.w * 0.05, a.h * 0.08)
  g.fillStyle = grey(0.7)
  for (let i = 0; i < 7; i++) { const t = i / 6; g.beginPath(); g.ellipse(X(0.225 + (t - 0.5) * 0.07), Y(0.55 - Math.sin(t * Math.PI) * 0.07), a.w * 0.012, a.h * 0.06, (t - 0.5) * 1.2, 0, Math.PI * 2); g.fill() }
}

/** MaCoque : une coque de téléphone inclinée, son bloc photo, un reflet ; une seconde coque derrière. */
const phoneCase: Shape = (g, a) => {
  const s = Math.min(a.w / 0.55, a.h / 0.92)
  const cw = s * 0.36, ch = s * 0.74, r = s * 0.06
  const one = (cx: number, cy: number, rot: number, k: number) => {
    g.save(); g.translate(cx, cy); g.rotate(rot)
    const body = g.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2)
    body.addColorStop(0, grey(0.78 * k)); body.addColorStop(0.55, grey(0.55 * k)); body.addColorStop(1, grey(0.7 * k))
    g.fillStyle = body; rr(g, -cw / 2, -ch / 2, cw, ch, r); g.fill()
    // bord de la coque
    g.strokeStyle = grey(1 * k); g.lineWidth = s * 0.02; rr(g, -cw / 2, -ch / 2, cw, ch, r); g.stroke()
    // bloc photo et trois objectifs
    g.fillStyle = grey(0); rr(g, -cw / 2 + s * 0.03, -ch / 2 + s * 0.03, s * 0.19, s * 0.19, s * 0.045); g.fill()
    for (const [ox, oy] of [[0.075, 0.075], [0.175, 0.075], [0.125, 0.17]]) {
      g.fillStyle = grey(0.95 * k); g.beginPath(); g.arc(-cw / 2 + s * ox, -ch / 2 + s * oy, s * 0.04, 0, Math.PI * 2); g.fill()
      g.fillStyle = grey(0.02); g.beginPath(); g.arc(-cw / 2 + s * ox, -ch / 2 + s * oy, s * 0.024, 0, Math.PI * 2); g.fill()
    }
    // logo rond au centre, et le reflet en biais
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

/** Padel Snipe : une raquette de padel percée, et une balle. */
const racket: Shape = (g, a) => {
  const s = Math.min(a.w * 0.72, a.h * 1.08)
  g.save(); g.translate(a.x + a.w * 0.42, a.y + a.h * 0.56); g.rotate(-0.62)
  // manche et gorge
  g.fillStyle = grey(0.45); rr(g, -s * 0.045, s * 0.12, s * 0.09, s * 0.36, s * 0.03); g.fill()
  g.strokeStyle = grey(0.2); g.lineWidth = s * 0.008
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-s * 0.045, s * (0.2 + i * 0.045)); g.lineTo(s * 0.045, s * (0.17 + i * 0.045)); g.stroke() }
  g.fillStyle = grey(0.6); g.beginPath(); g.moveTo(-s * 0.13, -s * 0.02); g.lineTo(s * 0.13, -s * 0.02); g.lineTo(s * 0.05, s * 0.14); g.lineTo(-s * 0.05, s * 0.14); g.fill()
  // tamis : le cadre, la surface éclairée, les trous
  const tam = g.createRadialGradient(-s * 0.08, -s * 0.3, s * 0.02, 0, -s * 0.18, s * 0.3)
  tam.addColorStop(0, grey(1)); tam.addColorStop(1, grey(0.55))
  g.fillStyle = tam; g.beginPath(); g.ellipse(0, -s * 0.2, s * 0.2, s * 0.25, 0, 0, Math.PI * 2); g.fill()
  g.strokeStyle = grey(0.9); g.lineWidth = s * 0.02; g.stroke()
  g.fillStyle = grey(0.08)
  for (let y = -3; y <= 3; y++) for (let x = -2; x <= 2; x++) {
    const px = x * s * 0.065 + (y % 2 ? s * 0.0325 : 0), py = -s * 0.2 + y * s * 0.062
    if ((px / (s * 0.16)) ** 2 + ((py + s * 0.2) / (s * 0.21)) ** 2 > 1) continue
    g.beginPath(); g.arc(px, py, s * 0.022, 0, Math.PI * 2); g.fill()
  }
  g.restore()
  // la balle, avec sa couture
  const bx = a.x + a.w * 0.76, by = a.y + a.h * 0.26, br = s * 0.085
  const bg = g.createRadialGradient(bx - br * 0.4, by - br * 0.4, br * 0.1, bx, by, br)
  bg.addColorStop(0, grey(1)); bg.addColorStop(1, grey(0.6))
  g.fillStyle = bg; g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill()
  g.strokeStyle = grey(0.15); g.lineWidth = s * 0.012
  g.beginPath(); g.arc(bx - br * 1.15, by, br * 0.85, -0.7, 0.7); g.stroke()
  g.beginPath(); g.arc(bx + br * 1.15, by, br * 0.85, Math.PI - 0.7, Math.PI + 0.7); g.stroke()
}

/** Écho : un orbe éclairé, ses orbites, et trois courbes de données qui montent. */
const orb: Shape = (g, a) => {
  const s = Math.min(a.w, a.h)
  const cx = a.x + a.w * 0.5, cy = a.y + a.h * 0.42, r = s * 0.27
  // courbes de données, derrière l'orbe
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
  // l'orbe : lumière en haut à gauche, bord net
  const gr = g.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.05, cx, cy, r)
  gr.addColorStop(0, grey(1)); gr.addColorStop(0.45, grey(0.7)); gr.addColorStop(1, grey(0.22))
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill()
  // orbites
  g.strokeStyle = grey(0.85); g.lineWidth = s * 0.012
  g.beginPath(); g.ellipse(cx, cy, r * 1.55, r * 0.42, -0.35, 0, Math.PI * 2); g.stroke()
  g.strokeStyle = grey(0.55)
  g.beginPath(); g.ellipse(cx, cy, r * 1.3, r * 0.3, 0.5, 0, Math.PI * 2); g.stroke()
  // trois satellites : les signaux suivis
  for (const [t, k] of [[0.6, 1], [2.4, 0.8], [4.2, 0.9]]) {
    const x = cx + Math.cos(t) * r * 1.55 * Math.cos(-0.35) - Math.sin(t) * r * 0.42 * Math.sin(-0.35)
    const y = cy + Math.cos(t) * r * 1.55 * Math.sin(-0.35) + Math.sin(t) * r * 0.42 * Math.cos(-0.35)
    g.fillStyle = grey(k); g.beginPath(); g.arc(x, y, s * 0.03, 0, Math.PI * 2); g.fill()
  }
}

/** Smash : une balle en gros pixels, sa traînée, son ombre et la ligne du court. */
const pixelBall: Shape = (g, a) => {
  const s = Math.min(a.w, a.h)
  const P = s / 22, cx = a.x + a.w * 0.62, cy = a.y + a.h * 0.4
  const R = 6
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const d = Math.hypot(i + 0.5, j + 0.5)
    if (d > R) continue
    // lumière en haut à gauche, couture en S
    let v = 0.95 - ((i + j + 2 * R) / (4 * R)) * 0.55
    const seam = Math.abs(i - Math.round(Math.sin((j / R) * 2.2) * 2.6) - 2) < 1 || Math.abs(i + Math.round(Math.sin((j / R) * 2.2) * 2.6) + 3) < 1
    if (seam && d < R - 0.8) v = 0.12
    if (d > R - 1) v *= 0.7
    g.fillStyle = grey(v); g.fillRect(Math.round(cx + i * P), Math.round(cy + j * P), Math.ceil(P), Math.ceil(P))
  }
  // traînée : des blocs de plus en plus petits et sombres
  for (let k = 1; k <= 7; k++) {
    const x = cx - (R + 1 + k * 2.4) * P, y = cy + (k * 0.9 - 1) * P, sz = (R - k * 0.7) * P
    g.fillStyle = grey(0.7 - k * 0.08)
    for (let q = -1; q <= 1; q++) g.fillRect(Math.round(x), Math.round(y + q * sz * 0.5), Math.ceil(P * 1.5), Math.ceil(P))
  }
  // ombre au sol et ligne du court
  g.fillStyle = grey(0.35)
  for (let i = -5; i <= 5; i++) g.fillRect(Math.round(cx + i * P - P * 1.5), Math.round(cy + 9.5 * P), Math.ceil(P), Math.ceil(P * (1 - Math.abs(i) / 7)))
  g.fillStyle = grey(0.6); g.fillRect(a.x, Math.round(cy + 11 * P), a.w, Math.ceil(P * 0.6))
}

/** Post-it campus : trois notes posées, la première avec du ruban, des lignes écrites et un coin relevé. */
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
    // coin relevé
    g.fillStyle = grey(0.45 * k)
    g.beginPath(); g.moveTo(w / 2, w / 2 - w * 0.16); g.lineTo(w / 2 - w * 0.16, w / 2); g.lineTo(w / 2 - w * 0.13, w / 2 - w * 0.13); g.fill()
    if (lines) {
      g.fillStyle = grey(0.25)
      ;[0.62, 0.8, 0.5, 0.7].forEach((l, i) => g.fillRect(-w / 2 + w * 0.12, -w / 2 + w * (0.3 + i * 0.15), w * l * 0.8, w * 0.045))
      // ruban adhésif
      g.fillStyle = grey(1); g.globalAlpha = 0.85; g.fillRect(-w * 0.18, -w / 2 - w * 0.06, w * 0.36, w * 0.12); g.globalAlpha = 1
    }
    g.restore()
  }
  note(a.x + a.w * 0.64, a.y + a.h * 0.46, 0.2, 0.45, false)
  note(a.x + a.w * 0.42, a.y + a.h * 0.5, -0.07, 1, true)
}

const SHAPES: Record<string, Shape> = { rhinov: room, audit: phoneCase, snipe: racket, echo: orb, smash: pixelBall, campus: postit }

// ---------- le moteur ----------
type Poster = {
  cv: HTMLCanvasElement; g: CanvasRenderingContext2D; id: string; mode: PosterMode; area: 'top' | 'right' | 'full'
  ink: string; acc: string; bg: string
  cols: number; rows: number; cell: number; lum: Float32Array; dust: Float32Array
  atlas: HTMLCanvasElement | null; visible: boolean; last: number; src: CanvasImageSource | null; ready: boolean
}
const all = new Set<Poster>()
let looping = false

function sourceFile(id: string) { return (SOURCES as string[]).find((f) => f.replace(/\.[^.]+$/, '') === id) }

function areaOf(p: Poster, w: number, h: number): Area {
  if (p.area === 'full') return { x: w * 0.03, y: h * 0.04, w: w * 0.94, h: h * 0.92 }
  return p.area === 'right' ? { x: w * 0.38, y: h * 0.04, w: w * 0.6, h: h * 0.92 } : { x: w * 0.04, y: h * 0.03, w: w * 0.92, h: h * 0.5 }
}

/** Grille de luminance : la source dessinée dans sa zone, moyennée sur des cellules. */
function sample(p: Poster) {
  const W = p.cv.width, H = p.cv.height
  p.cols = Math.max(8, Math.floor(W / p.cell)); p.rows = Math.max(8, Math.floor(H / p.cell))
  const full = document.createElement('canvas'); full.width = W; full.height = H
  const fg = full.getContext('2d')!
  fg.fillStyle = '#000'; fg.fillRect(0, 0, W, H)
  const a = areaOf(p, W, H)
  if (p.src) {
    // image fournie : cadrée en « cover » dans sa zone, bords adoucis ; sur fond clair, le sombre devient l'encre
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
  const sm = document.createElement('canvas'); sm.width = p.cols; sm.height = p.rows
  const sg = sm.getContext('2d', { willReadFrequently: true })!
  sg.imageSmoothingQuality = 'high'
  sg.drawImage(full, 0, 0, p.cols, p.rows)
  const d = sg.getImageData(0, 0, p.cols, p.rows).data
  p.lum = new Float32Array(p.cols * p.rows)
  for (let i = 0; i < p.lum.length; i++) { const l = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; p.lum[i] = Math.pow(Math.max(0, (l - 0.06) / 0.94), 1.15) }
  // poussière : des points épars qui scintillent dans le vide, comme sur les affiches de la référence
  p.dust = new Float32Array(Math.round(p.cols * p.rows * 0.03) * 3)
  for (let i = 0; i < p.dust.length; i += 3) { p.dust[i] = Math.random(); p.dust[i + 1] = Math.random(); p.dust[i + 2] = Math.random() * 6.28 }
  // atlas de la rampe de caractères, à la couleur de l'encre
  if (p.mode === 'chars') {
    const at = document.createElement('canvas'); at.width = p.cell * RAMP.length; at.height = p.cell * 2
    const ag = at.getContext('2d')!
    ag.font = `${Math.round(p.cell * 1.4)}px ${MONO}`; ag.textAlign = 'center'; ag.textBaseline = 'middle'
    ;[p.ink, p.acc].forEach((c, row) => { ag.fillStyle = c; for (let i = 0; i < RAMP.length; i++) ag.fillText(RAMP[i], (i + 0.5) * p.cell, (row + 0.55) * p.cell) })
    p.atlas = at
  }
  p.ready = true
}

function light(hex: string) {
  const m = hex.trim().match(/^#?([0-9a-f]{6})$/i)
  if (!m) return false
  const n = parseInt(m[1], 16)
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 140
}

function draw(p: Poster, t: number) {
  const { g, cols, rows, cell, lum } = p
  const W = p.cv.width, H = p.cv.height
  g.fillStyle = p.bg; g.fillRect(0, 0, W, H)
  // dérive lente : une houle de luminance qui traverse l'affiche, et un glissement d'une demi-cellule
  const sx = Math.sin(t * 0.13) * cell * 0.5, sy = Math.cos(t * 0.11) * cell * 0.3
  for (let j = 0; j < rows; j++) {
    const y = j * cell + sy
    for (let i = 0; i < cols; i++) {
      const v0 = lum[j * cols + i]
      if (v0 < 0.03) continue
      const wave = 0.82 + 0.18 * Math.sin(i * 0.21 - t * 0.7 + Math.sin(j * 0.13 + t * 0.35) * 2.2)
      const v = Math.min(1, v0 * wave)
      const x = i * cell + sx
      if (p.mode === 'dots') {
        const r = cell * 0.5 * Math.sqrt(v) * 0.96
        if (r < 0.5) continue
        g.fillStyle = v > 0.82 ? p.acc : p.ink
        g.beginPath(); g.arc(x + cell / 2, y + cell / 2, r, 0, 6.2832); g.fill()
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
      cv, g: cv.getContext('2d')!, id: cv.dataset.poster!, mode: (cv.dataset.mode as PosterMode) || 'dots', area: (cv.dataset.area as Poster['area']) || 'top',
      ink: cs.getPropertyValue('--acc').trim() || '#fff', acc: cs.getPropertyValue('--ink').trim() || '#fff', bg: cs.getPropertyValue('--bg').trim() || '#000',
      cols: 0, rows: 0, cell: 8, lum: new Float32Array(0), dust: new Float32Array(0), atlas: null, visible: false, last: 0, src: null, ready: false,
    }
    const fit = () => {
      const dpr = Math.min(2, devicePixelRatio || 1)
      const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr)
      if (!w || !h || (w === cv.width && h === cv.height && p.ready)) return
      cv.width = w; cv.height = h
      // une cellule de 6 à 9 px : assez fin pour lire la forme, assez gros pour voir le glyphe
      p.cell = Math.round(Math.max(p.mode === 'chars' ? 7 : 5, Math.min(11, cv.clientWidth / (p.mode === 'chars' ? 52 : 96))) * dpr)
      sample(p)
      draw(p, performance.now() / 1000)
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
  })
}
