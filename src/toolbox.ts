// Boîte à outils : une grille de tuiles plein cadre, sans gouttière. Chaque tuile a sa couleur et le nom d'un outil
// rendu dans une technique de glyphes (texte ASCII, trame de points, lignes de balayage, contour en pixels, aplat,
// tramage, caractères Departure Mono colorés). Zéro y court en pixels, dans toutes les tuiles à la fois, rendu
// chaque fois dans la technique de la tuile. Quand il sort d'une tuile par la droite, il rentre par la gauche :
// d'une tuile à sa voisine, on lit une seule course qui change de matière.
//
// Perf : un seul canvas 2D pour toute la grille, une seule boucle. Tout ce qui est fixe (mot, marches de fond,
// planches de sprites dans chaque technique) est dessiné une fois par taille d'écran ; à chaque image on ne fait
// que des drawImage. Rien n'est alloué par image. Pixel ratio plafonné à 2, boucle coupée hors écran.
// Les étiquettes (nom et usage) sont du vrai texte HTML, posé par-dessus, que Zéro ne croise jamais.
import { TOOLS } from './content'
import { esc } from './charts'

type Tech = 'ascii' | 'dots' | 'scan' | 'outline' | 'flat' | 'dither' | 'glyph'
/** bg fond, blk marches du fond, word couleur du mot, wa son opacité, c1 / c2 les deux encres de Zéro, fg étiquette */
type Look = { tech: Tech; bg: string; blk: string; word: string; wa: number; c1: string; c2: string; fg: string; stairs: 'low' | 'high' | 'both' }

const LOOK: Record<string, Look> = {
  'Claude Code': { tech: 'ascii', bg: '#0b0a10', blk: '#16131d', word: '#a29d8e', wa: 1, c1: '#efe6d2', c2: '#ff7a45', fg: '#efe6d2', stairs: 'high' },
  Supabase: { tech: 'dots', bg: '#8c1d1b', blk: '#a92a25', word: '#ff8f7d', wa: 0.9, c1: '#3fd0b6', c2: '#3fd0b6', fg: '#fdebe6', stairs: 'low' },
  'Next.js': { tech: 'scan', bg: '#cf137c', blk: '#e03d93', word: '#ffd3ec', wa: 0.85, c1: '#3a0425', c2: '#3a0425', fg: '#ffffff', stairs: 'both' },
  Vercel: { tech: 'outline', bg: '#07060b', blk: '#121019', word: '#b9b2a4', wa: 0.8, c1: '#ff3b30', c2: '#07060b', fg: '#f2efe8', stairs: 'low' },
  'three.js': { tech: 'flat', bg: '#e3363a', blk: '#c8262c', word: '#ffb4a8', wa: 0.85, c1: '#f7eedb', c2: '#f7eedb', fg: '#fff7ec', stairs: 'low' },
  Figma: { tech: 'dither', bg: '#dde4ec', blk: '#f4f7fa', word: '#5f7a4e', wa: 0.9, c1: '#141218', c2: '#71809a', fg: '#141218', stairs: 'both' },
  HubSpot: { tech: 'glyph', bg: '#120f22', blk: '#1b1733', word: '#6edaff', wa: 0.9, c1: '#ff2bd6', c2: '#d9ef3a', fg: '#f2efe8', stairs: 'high' },
  Stripe: { tech: 'dots', bg: '#56633f', blk: '#6a7850', word: '#d8e0b4', wa: 0.85, c1: '#0d0e09', c2: '#0d0e09', fg: '#f4f2e4', stairs: 'low' },
  Railway: { tech: 'scan', bg: '#0b3bd6', blk: '#2350ea', word: '#b8c8ff', wa: 0.85, c1: '#ffffff', c2: '#ffffff', fg: '#ffffff', stairs: 'high' },
  BullMQ: { tech: 'outline', bg: '#f2e24a', blk: '#e4cf2c', word: '#8a6a00', wa: 0.85, c1: '#d7141a', c2: '#15130c', fg: '#15130c', stairs: 'low' },
  'Search Console': { tech: 'ascii', bg: '#1d6747', blk: '#257652', word: '#d9ef3a', wa: 1, c1: '#ffffff', c2: '#d9ef3a', fg: '#ffffff', stairs: 'both' },
  GA4: { tech: 'dither', bg: '#efbd45', blk: '#f6d06a', word: '#8a4410', wa: 0.85, c1: '#2a1458', c2: '#8a5ad8', fg: '#1c1206', stairs: 'high' },
  Meta: { tech: 'flat', bg: '#e8e1d3', blk: '#d6ccb8', word: '#c4472d', wa: 0.85, c1: '#15120e', c2: '#15120e', fg: '#15120e', stairs: 'low' },
  Playwright: { tech: 'dots', bg: '#471ec6', blk: '#5630d8', word: '#c9baff', wa: 0.85, c1: '#d9ef3a', c2: '#d9ef3a', fg: '#ffffff', stairs: 'both' },
  Python: { tech: 'glyph', bg: '#0e1130', blk: '#171b45', word: '#ff2bd6', wa: 0.9, c1: '#6edaff', c2: '#fff200', fg: '#f5f0e8', stairs: 'low' },
  MCP: { tech: 'flat', bg: '#d6ec38', blk: '#c4da22', word: '#55600a', wa: 0.85, c1: '#07060b', c2: '#07060b', fg: '#07060b', stairs: 'high' },
}

// ---------- Zéro qui court : 6 images tirées du sprite de mascot.ts ----------
// Exactement le corps de la mascotte (16 × 14, antenne comprise), ses yeux 3 × 3 à pupille 2 × 2 tournée vers
// l'avant, sa bouche ouverte. Seules les jambes changent : courtes, terminées par un pied de 3 pixels comme les
// pieds de la mascotte, elles passent d'avant en arrière et se replient pour revenir.
// Codes : K contour, M corps, L lumière, S ombre, A antenne, W blanc des yeux, E pupille, O bouche, R langue,
// G jambes, Q ombre au sol.
const BODY = [
  '.......A........',
  '.......S........',
  '...KKKKKKKKKK...',
  '..KLLMMMMMMMMK..',
  '.KLMMMMMMMMMMMK.',
  '.KMMMMMMMMMMMMK.',
  '.KMMMMMMMMMMMMK.',
  '.KMMMMMMMMMMMMK.',
  'KKMMMMMMMMMMMMKK',
  'KMMMMMMMMMMMMMMK',
  'KKSMMMMMMMMMMSKK',
  '.KSSMMMMMMMMSSK.',
  '..KSSSSSSSSSSK..',
  '...KKKKKKKKKK...',
]
// une jambe par image : décalage du pied (dx) et hauteur du pied replié (lift). Appui : devant, dessous, poussée ;
// puis la jambe se replie et revient vers l'avant.
const STEP: [number, number][] = [[3, 0], [0, 0], [-3, 0], [-2, 1], [0, 2], [2, 1]]
// le corps descend en appui et remonte à la poussée
const BOB = [0, 1, -1, 0, 1, -1]
export const GW = 22, GH = 21, NF = 6
/** hauteur utile de la silhouette, en pixels du sprite (antenne aux pieds) */
const FIG = 18

function runFrames(): string[][] {
  const out: string[][] = []
  for (let f = 0; f < NF; f++) {
    const g = Array.from({ length: GH }, () => Array<string>(GW).fill('.'))
    const put = (x: number, y: number, c: string) => { if (x >= 0 && y >= 0 && x < GW && y < GH) g[y][x] = c }
    const bx = 3, by = 2 + BOB[f]
    // ombre au sol, plus courte quand il remonte
    const sh = BOB[f] < 0 ? 2 : 0
    for (let x = bx + 2 + sh; x <= bx + 13 - sh; x++) put(x, GH - 1, 'Q')
    // jambes : celle de derrière (en décalage d'une demi-foulée), puis celle de devant
    const leg = (hx: number, [dx, lift]: [number, number]) => {
      const y0 = by + 14
      if (lift === 0) {
        put(hx + Math.round(dx * 0.33), y0, 'G'); put(hx + Math.round(dx * 0.33) + 1, y0, 'G')
        put(hx + Math.round(dx * 0.66), y0 + 1, 'G'); put(hx + Math.round(dx * 0.66) + 1, y0 + 1, 'G')
        for (let k = 0; k < 3; k++) put(hx + dx + k, y0 + 2, 'G')
      } else if (lift === 1) {
        put(hx + Math.round(dx * 0.5), y0, 'G'); put(hx + Math.round(dx * 0.5) + 1, y0, 'G')
        for (let k = 0; k < 3; k++) put(hx + dx + k, y0 + 1, 'G')
      } else {
        for (let k = 0; k < 3; k++) put(hx + dx + k, y0, 'G')
      }
    }
    leg(bx + 3, STEP[(f + 3) % NF])
    leg(bx + 10, STEP[f])
    BODY.forEach((row, r) => { for (let c = 0; c < 16; c++) if (row[c] !== '.') put(bx + c, by + r, row[c]) })
    // l'antenne traîne un peu vers l'arrière quand il remonte
    if (BOB[f] < 0) { put(bx + 7, by, '.'); put(bx + 6, by, 'A') }
    // yeux de la mascotte : blanc 3 × 3, pupille 2 × 2 tournée vers l'avant
    for (const ex of [4, 9]) for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) put(bx + ex + x, by + 5 + y, x >= 1 && y >= 1 ? 'E' : 'W')
    // bouche ouverte de la mascotte : 4 × 2, la langue au milieu
    for (let x = 6; x <= 9; x++) put(bx + x, by + 9, 'O')
    put(bx + 6, by + 10, 'O'); put(bx + 7, by + 10, 'R'); put(bx + 8, by + 10, 'R'); put(bx + 9, by + 10, 'O')
    out.push(g.map((r) => r.join('')))
  }
  return out
}
const FRAMES = runFrames()

const SOLID = 'KMLSAEG'
const HOLE = 'WOR'
const INK: Record<string, number> = { K: 1, S: 0.95, M: 0.78, L: 0.52, A: 0.9, E: 1, G: 1 }
const LUM: Record<string, number> = { K: 0.06, S: 0.3, M: 0.52, L: 0.82, A: 0.95, E: 0.04, G: 0.1, W: 1, O: 0.04, R: 0.6 }
// la palette d'origine de Zéro (mascot.ts), éclaircie là où le contour nuit disparaîtrait sur un fond sombre
const ZPAL: Record<string, string> = { K: '#8a2477', M: '#ff2bd6', L: '#ff9cec', S: '#c0189f', A: '#d9ef3a', W: '#ffffff', R: '#ff5a36', G: '#c0189f', T: '#ff9cec' }
const RAMP = ' .:-=+*#%@'
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
const BAYER2 = [0.125, 0.625, 0.875, 0.375]
const MONO = '"Departure Mono", ui-monospace, monospace'
const DISPLAY = '"Mona Sans Variable", "Arial Narrow", sans-serif'

const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c }
const ctx2 = (c: HTMLCanvasElement, read = false) => c.getContext('2d', read ? { willReadFrequently: true } : undefined)!
const light = (hex: string) => { const v = parseInt(hex.slice(1), 16); return ((v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) / 255 > 0.55 }
const letters = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '')
function mix(a: string, b: string, k: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16)
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k)
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`
}

/** Planche de 6 images de Zéro dans la technique de la tuile (cellule U px écran, paire). */
function zeroSheet(L: Look, name: string, U: number): HTMLCanvasElement {
  const W = GW * U, c = mk(W * NF, GH * U), g = ctx2(c)
  const seq = letters(name)
  const font = `${Math.round(U * 1.32)}px ${MONO}`
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const h2 = U / 2
  FRAMES.forEach((fr, f) => {
    const ox = f * W
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= GW || y >= GH ? '.' : fr[y][x])
    const isBody = (ch: string) => SOLID.includes(ch) || HOLE.includes(ch)
    // découpe : la silhouette et un pixel de marge au fond de la tuile, pour que Zéro se détache du mot derrière
    g.fillStyle = L.bg
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      let near = false
      for (let j = -1; j <= 1 && !near; j++) for (let i = -1; i <= 1 && !near; i++) near = isBody(at(x + i, y + j))
      if (near) g.fillRect(ox + x * U, y * U, U, U)
    }
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const ch = fr[y][x]
      if (ch === '.') continue
      const px = ox + x * U, py = y * U
      if (ch === 'Q') { g.globalAlpha = 0.22; g.fillStyle = '#000'; g.fillRect(px, py + U * 0.25, U, U * 0.5); g.globalAlpha = 1; continue }
      const solid = SOLID.includes(ch)
      switch (L.tech) {
        case 'flat': {
          // silhouette claire : la pupille devient un creux sombre, sinon l'œil se lit à l'envers
          g.fillStyle = ch === 'E' && light(L.c1) ? mix(L.bg, '#000000', 0.55) : solid ? L.c1 : L.bg
          g.fillRect(px, py, U, U)
          break
        }
        case 'outline': {
          if (ch === 'T') { g.fillStyle = L.c1; g.fillRect(px, py + U * 0.375, U, U * 0.25); break }
          const edge = !isBody(at(x - 1, y)) || !isBody(at(x + 1, y)) || !isBody(at(x, y - 1)) || !isBody(at(x, y + 1))
          g.fillStyle = edge || ch === 'W' || ch === 'O' || ch === 'R' ? L.c1 : L.c2
          if (ch === 'E') g.fillStyle = L.c2
          g.fillRect(px, py, U, U)
          break
        }
        case 'scan': {
          const lh = Math.max(2, Math.round(U * 0.42))
          if (ch === 'T') { g.globalAlpha = 0.6; g.fillStyle = L.c1; g.fillRect(px, py + U - lh, U, lh); g.globalAlpha = 1; break }
          if (!solid) continue
          g.fillStyle = L.c1
          // deux lignes par pixel du sprite, la seconde plus fine : le balayage reste lisible à petite taille
          g.fillRect(px, py, U, lh)
          if (U >= 8 && INK[ch] > 0.7) g.fillRect(px, py + h2 + 1, U, Math.max(1, lh - 2))
          break
        }
        case 'dots': {
          const k = ch === 'T' ? 0.45 : solid ? INK[ch] : 0
          if (k <= 0) continue
          g.fillStyle = L.c1
          const sub = U >= 8 ? 2 : 1, s = U / sub
          for (let j = 0; j < sub; j++) for (let i = 0; i < sub; i++) {
            if (ch === 'T' && j === 0) continue
            g.beginPath(); g.arc(px + s * (i + 0.5), py + s * (j + 0.5), (s / 2) * Math.sqrt(k) * 0.98, 0, Math.PI * 2); g.fill()
          }
          break
        }
        case 'dither': {
          if (ch === 'T') { g.fillStyle = L.c2; g.fillRect(px, py + h2, U, h2); break }
          // lumière venue d'en haut : le tramage dessine le volume
          const lum = (LUM[ch] ?? 0.5) + (0.5 - y / GH) * 0.3
          for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
            const t = BAYER2[((y * 2 + j) % 2) * 2 + ((x * 2 + i) % 2)]
            g.fillStyle = ch === 'W' ? L.bg : lum > t ? L.c2 : L.c1
            g.fillRect(px + i * h2, py + j * h2, h2, h2)
          }
          break
        }
        case 'ascii': {
          if (ch === 'T') { g.fillStyle = L.c2; g.font = font; g.fillText('-', px + h2, py + h2); break }
          if (!solid) continue
          // un voile très léger derrière chaque caractère : la silhouette tient, même en lettres fines
          g.globalAlpha = 0.14; g.fillStyle = L.c1; g.fillRect(px, py, U, U); g.globalAlpha = 1
          g.font = font
          g.fillStyle = ch === 'A' ? L.c2 : L.c1
          g.fillText(ch === 'E' ? 'O' : seq[(x + y * 5 + f * 3) % seq.length], px + h2, py + h2)
          break
        }
        case 'glyph': {
          if (ch === 'E' || ch === 'O') continue
          const lum = LUM[ch] ?? 0.5
          const own = L.c1 === '#ff2bd6' // la tuile « palette d'origine »
          const col = own ? ZPAL[ch] ?? L.c1 : ch === 'W' ? '#ffffff' : mix(L.c1, L.c2, y / GH)
          if (ch !== 'T') { g.globalAlpha = 0.2; g.fillStyle = col; g.fillRect(px, py, U, U); g.globalAlpha = 1 }
          g.font = font
          g.fillStyle = col
          const r = ch === 'T' ? '-' : ch === 'W' ? '@' : RAMP[Math.min(RAMP.length - 1, 4 + Math.floor(lum * (RAMP.length - 4)))]
          g.fillText(r, px + h2, py + h2)
          break
        }
      }
    }
  })
  return c
}

/** Le mot, grand et net, derrière Zéro : rendu une fois dans la technique de la tuile.
 *  Capitales (pour que « BullMQ » ne se lise pas « BuIIMQ »), deux lignes pour les noms en deux mots, et une
 *  taille de cellule calée sur la graisse des lettres : le mot se lit même dans les techniques les plus grossières. */
function wordLayer(L: Look, name: string, w: number, h: number, top: number, bottom: number): HTMLCanvasElement {
  const m = mk(w, h), mg = ctx2(m, true)
  const lines = (name.includes(' ') ? name.split(' ') : [name]).map((l) => l.toUpperCase())
  const longest = Math.max(...lines.map((l) => l.length))
  const stretch = longest <= 6 ? 'expanded' : 'normal'
  const band = bottom - top
  let fs = band / (lines.length > 1 ? 1.85 : 1.05)
  const setF = () => { mg.font = `850 ${stretch} ${fs.toFixed(1)}px ${DISPLAY}` }
  setF()
  const widest = () => Math.max(...lines.map((l) => mg.measureText(l).width))
  const fit = w * 0.88
  if (widest() > fit) { fs *= fit / widest(); setF() }
  mg.textAlign = 'center'; mg.textBaseline = 'middle'
  const lh = fs * 0.92
  const cy = top + band / 2
  const draw = (blur: number) => {
    mg.clearRect(0, 0, w, h)
    mg.fillStyle = '#000'; mg.fillRect(0, 0, w, h)
    mg.filter = blur ? `blur(${blur}px)` : 'none'
    mg.fillStyle = '#fff'
    lines.forEach((l, i) => mg.fillText(l, w / 2, cy + (i - (lines.length - 1) / 2) * lh))
    mg.filter = 'none'
    return mg.getImageData(0, 0, w, h).data
  }
  const sharp = draw(0)
  const soft = draw(Math.max(1, fs / 36))
  const cov = (d: Uint8ClampedArray, x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[((y | 0) * w + (x | 0)) * 4] / 255)
  // une cellule ≈ un dixième du corps : environ deux cellules dans l'épaisseur d'un trait
  const cell = (k: number, min: number) => Math.max(min, Math.round(fs / k))

  const out = mk(w, h), g = ctx2(out)
  g.fillStyle = L.word
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const seq = letters(name)
  switch (L.tech) {
    case 'flat':
    case 'outline': {
      const c = cell(L.tech === 'outline' ? 13 : 11, 3)
      const on = (x: number, y: number) => cov(sharp, x * c + c / 2, y * c + c / 2) > 0.5
      for (let y = 0; y * c < h; y++) for (let x = 0; x * c < w; x++) {
        if (!on(x, y)) continue
        if (L.tech === 'outline' && on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1)) continue
        g.fillRect(x * c, y * c, c, c)
      }
      break
    }
    case 'scan': {
      const pitch = cell(9, 3), t = Math.max(2, Math.round(pitch * 0.55))
      for (let y = 0; y < h; y += pitch) {
        let run = -1
        for (let x = 0; x <= w; x++) {
          const v = x < w && cov(sharp, x, y + t / 2) > 0.5
          if (v && run < 0) run = x
          if (!v && run >= 0) { g.fillRect(run, y, x - run, t); run = -1 }
        }
      }
      break
    }
    case 'dots': {
      const pitch = cell(10, 4)
      for (let y = pitch / 2; y < h; y += pitch) for (let x = pitch / 2; x < w; x += pitch) {
        const k = cov(soft, x, y)
        if (k < 0.2) continue
        g.beginPath(); g.arc(x, y, (pitch / 2) * Math.min(1, Math.sqrt(k) * 1.05), 0, Math.PI * 2); g.fill()
      }
      break
    }
    case 'dither': {
      const c = cell(18, 2)
      for (let y = 0, j = 0; y < h; y += c, j++) for (let x = 0, i = 0; x < w; x += c, i++) {
        const k = cov(sharp, x + c / 2, y + c / 2) * 0.82 + cov(soft, x + c / 2, y + c / 2) * 0.18
        if (k > BAYER4[(j % 4) * 4 + (i % 4)] * 0.9) g.fillRect(x, y, c, c)
      }
      break
    }
    case 'ascii':
    case 'glyph': {
      const cw = L.tech === 'ascii' ? cell(12, 5) : cell(11, 5), chh = Math.round(cw * (L.tech === 'ascii' ? 1.25 : 1.4))
      g.font = `${Math.round(cw * 1.3)}px ${MONO}`
      let n = 0
      for (let y = chh / 2; y < h; y += chh) for (let x = cw / 2; x < w; x += cw) {
        if (cov(sharp, x, y) <= 0.45) continue
        const col = L.tech === 'glyph' ? mix(L.word, L.c2, x / w) : L.word
        g.fillStyle = col
        // un aplat sous les caractères : la forme de la lettre tient, les caractères font la matière
        g.globalAlpha = L.tech === 'ascii' ? 0.62 : 0.5; g.fillRect(x - cw / 2, y - chh / 2, cw, chh); g.globalAlpha = 1
        g.fillStyle = mix(L.word.startsWith('#') ? L.word : '#ffffff', '#ffffff', 0.45)
        if (L.tech === 'glyph') g.fillStyle = col
        const r = L.tech === 'glyph' ? RAMP[Math.min(RAMP.length - 1, 5 + Math.floor(cov(soft, x, y) * (RAMP.length - 5)))] : seq[n++ % seq.length]
        g.fillText(r, x, y)
      }
      break
    }
  }
  if (L.wa >= 1) return out
  const fin = mk(w, h), fg = ctx2(fin)
  fg.globalAlpha = L.wa
  fg.drawImage(out, 0, 0)
  return fin
}

/** Marches de fond en gros pixels, sur une bande qui boucle (elle défile lentement vers la gauche). */
function stairsStrip(L: Look, w: number, h: number, seed: number) {
  const B = Math.max(8, Math.round(h / 7 / 2) * 2)
  const n = Math.ceil(w / B) + 1
  const c = mk(n * B, h), g = ctx2(c)
  g.fillStyle = L.blk
  const col = (i: number, k: number, ph: number) => {
    const a = (i / n) * Math.PI * 2
    return Math.round(1.6 + 1.5 * Math.sin(a * k + ph) + 0.9 * Math.sin(a * (k + 1) + ph * 2.3))
  }
  for (let i = 0; i < n; i++) {
    if (L.stairs !== 'high') { const hb = Math.max(0, col(i, 1, seed)); g.fillRect(i * B, h - hb * B, B, hb * B) }
    if (L.stairs !== 'low') { const ht = Math.max(0, col(i, 2, seed + 1.7) - 1); g.fillRect(i * B, 0, B, ht * B) }
  }
  return c
}

type Tile = { x: number; y: number; w: number; h: number; look: Look; word: HTMLCanvasElement; strip: HTMLCanvasElement; sheet: HTMLCanvasElement; U: number; zy: number }

export function initToolbox(root: HTMLElement) {
  const grid = root.querySelector<HTMLElement>('.tb-grid')!
  const cv = root.querySelector<HTMLCanvasElement>('.tb-cv')!
  const g = cv.getContext('2d')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  grid.innerHTML = TOOLS.map((t) => {
    const L = LOOK[t.name]
    return `<li style="--fg:${L.fg}"><p><b>${esc(t.name)}</b><span class="u">${esc(t.use)}</span><span class="s" aria-hidden="true">${esc(t.short)}</span></p></li>`
  }).join('')
  const lis = [...grid.children] as HTMLElement[]
  let tiles: Tile[] = []
  let ready = false, visible = false, running = false

  function build() {
    const dpr = Math.min(2, devicePixelRatio || 1)
    const W = root.clientWidth, H = grid.offsetHeight
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
    cv.style.height = H + 'px'
    tiles = lis.map((li, i) => {
      const L = LOOK[TOOLS[i].name]
      const x0 = Math.round(li.offsetLeft * dpr), y0 = Math.round(li.offsetTop * dpr)
      const x1 = Math.round((li.offsetLeft + li.offsetWidth) * dpr), y1 = Math.round((li.offsetTop + li.offsetHeight) * dpr)
      const w = x1 - x0, h = y1 - y0
      // Zéro court au-dessus de l'étiquette, jamais dessus
      const label = (li.firstElementChild as HTMLElement)
      const free = (label.offsetTop - 6) * dpr
      // comme le coureur de la référence : environ 35 % de la hauteur de la tuile, dans la moitié basse
      const U = Math.max(2, Math.min(Math.round((h * 0.37) / FIG), Math.floor((free * 0.64) / FIG)))
      const zy = Math.round(free - GH * U)
      // le mot occupe le haut de la tuile et descend un peu derrière Zéro : on le reconnaît toujours
      const wTop = Math.round(h * 0.08), wBot = Math.round(Math.max(h * 0.5, zy + (GH - FIG + 6) * U))
      return { x: x0, y: y0, w, h, look: L, word: wordLayer(L, TOOLS[i].name, w, h, wTop, wBot), strip: stairsStrip(L, w, h, i * 1.37), sheet: zeroSheet(L, TOOLS[i].name, U), U, zy }
    })
    ready = true
    draw(performance.now())
  }

  const CROSS = 3.6 // secondes pour traverser une tuile
  function draw(now: number) {
    const t = reduced ? 0 : now / 1000
    const f = reduced ? 1 : Math.floor(t * 12) % NF
    const xf = reduced ? 0.5 : (t / CROSS) % 1
    for (let i = 0; i < tiles.length; i++) {
      const T = tiles[i], L = T.look
      g.save()
      g.beginPath(); g.rect(T.x, T.y, T.w, T.h); g.clip()
      g.fillStyle = L.bg; g.fillRect(T.x, T.y, T.w, T.h)
      const sw = T.strip.width
      const off = reduced ? 0 : Math.floor((t * T.w * 0.09) % sw)
      for (let sx = -off; sx < T.w; sx += sw) g.drawImage(T.strip, T.x + sx, T.y)
      g.drawImage(T.word, T.x, T.y)
      const zw = GW * T.U
      // même position relative dans toutes les tuiles, calée sur la grille de pixels du sprite
      let zx = Math.floor((xf * T.w - (reduced ? zw / 2 : 0)) / T.U) * T.U
      if (reduced) zx = Math.round((T.w - zw) / 2)
      g.drawImage(T.sheet, f * zw, 0, zw, T.sheet.height, T.x + zx, T.y + T.zy, zw, T.sheet.height)
      // la partie sortie à droite rentre à gauche : d'une tuile à sa voisine, la course se lit d'un seul trait
      if (!reduced && zx + zw > T.w) g.drawImage(T.sheet, f * zw, 0, zw, T.sheet.height, T.x + zx - T.w, T.y + T.zy, zw, T.sheet.height)
      g.restore()
    }
  }

  function loop(now: number) {
    if (!visible || reduced) { running = false; return }
    if (ready) draw(now)
    requestAnimationFrame(loop)
  }
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting
    if (visible && !running && !reduced) { running = true; requestAnimationFrame(loop) }
  }, { rootMargin: '80px 0px' }).observe(root)

  let rt = 0
  new ResizeObserver(() => { clearTimeout(rt); rt = window.setTimeout(build, ready ? 120 : 0) }).observe(grid)
  Promise.all([
    document.fonts.load(`850 expanded 100px ${DISPLAY}`),
    document.fonts.load(`22px ${MONO}`),
  ]).catch(() => null).then(build)
}
