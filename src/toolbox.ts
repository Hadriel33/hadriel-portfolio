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
import { zeroGrid, zeroBodyPath, RUN_BOB, ZERO_W, ZERO_H, ZERO_LH, type Cell } from './zero'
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

// ---------- Zéro qui court : les quatre images de course de zero.ts ----------
// Le même Zéro en caractères que la mascotte (zero.ts est la seule source du dessin). Chaque case de sa grille a un
// rôle (corps, bord, œil, bouche, antenne, pied) et une lumière : chaque technique de tuile les rend à sa manière.
const NF = 4
const RUN = Array.from({ length: NF }, (_, f) => zeroGrid({ run: f }))
const GW = ZERO_W, GH = ZERO_H
/** marge haute (en lignes) pour le rebond de la course */
const TOPM = 0.4
const RAMP = ' .:-=+*#%@'
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
const BAYER2 = [0.125, 0.625, 0.875, 0.375]
const MONO = '"Departure Mono", ui-monospace, monospace'
const DISPLAY = '"Anybody Variable", "Arial Narrow", sans-serif'

const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c }
const ctx2 = (c: HTMLCanvasElement, read = false) => c.getContext('2d', read ? { willReadFrequently: true } : undefined)!
const light = (hex: string) => { const v = parseInt(hex.slice(1), 16); return ((v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) / 255 > 0.55 }
const letters = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '')
function mix(a: string, b: string, k: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16)
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k)
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`
}

/** Planche de 4 images de Zéro dans la technique de la tuile. U : largeur d'une colonne (px du canvas). */
function zeroSheet(L: Look, name: string, U: number): HTMLCanvasElement {
  const lh = U * ZERO_LH
  const fw = Math.ceil(GW * U), fh = Math.ceil((GH + TOPM) * lh)
  const c = mk(fw * NF, fh), g = ctx2(c)
  const seq = letters(name)
  const fs = U / 0.636
  g.textAlign = 'center'; g.textBaseline = 'middle'
  RUN.forEach((grid, f) => {
    const ox = f * fw, oy = (TOPM + RUN_BOB[f]) * lh
    // ombre au sol, plus courte quand il monte
    g.globalAlpha = 0.2; g.fillStyle = '#000'
    const shw = RUN_BOB[f] < 0 ? 5.4 : 6.6
    g.beginPath(); g.ellipse(ox + 10.5 * U, (TOPM + GH - 0.2) * lh, shw * U, lh * 0.24, 0, 0, Math.PI * 2); g.fill()
    g.globalAlpha = 1
    // découpe : le corps et une marge au fond de la tuile, pour que Zéro se détache du mot derrière
    // (les orbites et la bouche restent des creux au fond de la tuile)
    g.fillStyle = L.bg
    zeroBodyPath(g, ox, oy, U, 1, 0.9)
    g.fill()
    for (let r = 0; r < GH; r++) for (let q = 0; q < GW; q++) {
      const k = grid[r][q]
      if (k && (k.part === 'antenna' || k.part === 'foot')) g.fillRect(ox + (q - 0.6) * U, oy + (r - 0.25) * lh, U * 2.2, lh * 1.5)
    }
    for (let r = 0; r < GH; r++) for (let q = 0; q < GW; q++) {
      const k: Cell = grid[r][q]
      if (!k) continue
      const px = ox + q * U, py = oy + r * lh
      const lum = k.lum ?? 0.5
      const part = k.part
      switch (L.tech) {
        case 'flat': {
          // silhouette pleine ; l'œil est un pavé d'encre au fond de son orbite, la bouche un creux
          if (part === 'mouth') { g.fillStyle = L.c1; g.fillRect(px, py + lh * 0.6, U + 0.5, lh * 0.18); break }
          if (part === 'eye') { g.fillStyle = light(L.c1) ? mix(L.c1, '#ffffff', 0.6) : L.c1; g.fillRect(px - U * 0.1, py + lh * 0.05, U * 1.2, lh * 0.9); break }
          g.fillStyle = L.c1; g.fillRect(px, py, U + 0.5, lh + 0.5)
          break
        }
        case 'outline': {
          // le bord et le visage à l'encre, le ventre dans la seconde couleur
          g.fillStyle = part === 'body' ? L.c2 : L.c1
          if (part === 'mouth') { g.fillRect(px, py + lh * 0.55, U + 0.5, lh * 0.22); break }
          g.fillRect(px, py, U + 0.5, lh + 0.5)
          break
        }
        case 'scan': {
          // deux lignes de balayage par case, plus épaisses dans la lumière
          g.fillStyle = L.c1
          if (part === 'mouth') { g.fillRect(px, py + lh * 0.6, U + 0.5, Math.max(1, lh * 0.16)); break }
          const t = Math.max(1, lh * (0.14 + 0.24 * (part === 'eye' ? 1 : lum)))
          g.fillRect(px, py + lh * 0.1, U + 0.5, t)
          g.fillRect(px, py + lh * 0.56, U + 0.5, t)
          break
        }
        case 'dots': {
          // trame de points : deux points par case (une case est haute), la taille suit la lumière
          g.fillStyle = L.c1
          if (part === 'mouth') { g.beginPath(); g.arc(px + U / 2, py + lh * 0.62, U * 0.24, 0, Math.PI * 2); g.fill(); break }
          const kk = part === 'eye' ? 1 : part === 'edge' ? 0.85 : 0.3 + lum * 0.65
          for (const j of [0.27, 0.73]) { g.beginPath(); g.arc(px + U / 2, py + lh * j, (U / 2) * Math.sqrt(kk) * 1.02, 0, Math.PI * 2); g.fill() }
          break
        }
        case 'dither': {
          // tramage de Bayer 2 × 3 sous-cases : la lumière dessine le volume
          if (part === 'mouth') { g.fillStyle = L.c1; g.fillRect(px, py + lh * 0.5, U + 0.5, lh * 0.25); break }
          const v = part === 'eye' ? 1.2 : part === 'edge' ? 0.12 : lum
          const sw = U / 2, sh = lh / 3
          for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
            const t = BAYER2[((r * 3 + j) % 2) * 2 + ((q * 2 + i) % 2)]
            g.fillStyle = part === 'eye' ? L.c2 : v > t ? L.c2 : L.c1
            g.fillRect(px + i * sw, py + j * sh, sw + 0.5, sh + 0.5)
          }
          break
        }
        case 'ascii': {
          // les lettres de l'outil font la matière ; le bord, les yeux et la bouche gardent les caractères de Zéro
          g.font = `${(part === 'eye' ? fs * 1.5 : fs).toFixed(1)}px ${MONO}`
          g.fillStyle = part === 'antenna' ? L.c2 : part === 'body' ? mix(L.c1, L.bg, 0.3 - lum * 0.3) : L.c1
          const ch = part === 'body' ? seq[(q + r * 5) % seq.length] : k.ch
          g.fillText(ch, px + U / 2, py + lh / 2 + (part === 'eye' ? lh * 0.25 : 0))
          break
        }
        case 'glyph': {
          // le vrai Zéro en caractères : sa palette d'origine, ou recoloré entre les deux encres de la tuile
          g.font = `${(part === 'eye' ? fs * 1.5 : fs).toFixed(1)}px ${MONO}`
          const own = L.c1 === '#ff2bd6'
          g.fillStyle = own || part === 'eye' ? k.col : mix(L.c1, L.c2, Math.min(1, lum))
          g.fillText(k.ch, px + U / 2, py + lh / 2 + (part === 'eye' ? lh * 0.25 : 0))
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
  const setF = () => { mg.font = `italic 900 ${stretch} ${fs.toFixed(1)}px ${DISPLAY}` }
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
    case 'ascii': {
      // lettres faites de lettres : la silhouette du mot est pleine (c'est elle qui se lit de loin), chaque case
      // y est percée du caractère suivant du nom, dans la couleur du fond (le détail qui se lit de près)
      const cw = cell(13, 4), chh = Math.round(cw * 1.25)
      g.font = `${Math.round(cw * 1.32)}px ${MONO}`
      const on = (x: number, y: number) => cov(sharp, x, y) > 0.42
      const edgeC = mix(L.word, L.bg, 0.3)
      let n = 0
      for (let y = chh / 2; y < h; y += chh) for (let x = cw / 2; x < w; x += cw) {
        if (!on(x, y)) continue
        const inner = on(x - cw, y) && on(x + cw, y) && on(x, y - chh) && on(x, y + chh)
        g.fillStyle = inner ? L.word : edgeC
        g.fillRect(Math.round(x - cw / 2), Math.round(y - chh / 2), Math.ceil(cw), Math.ceil(chh))
        g.fillStyle = L.bg
        g.fillText(seq[n++ % seq.length], x, y + chh * 0.04)
      }
      break
    }
    case 'glyph': {
      const cw = cell(11, 5), chh = Math.round(cw * 1.4)
      g.font = `${Math.round(cw * 1.3)}px ${MONO}`
      for (let y = chh / 2; y < h; y += chh) for (let x = cw / 2; x < w; x += cw) {
        if (cov(sharp, x, y) <= 0.45) continue
        const col = mix(L.word, L.c2, x / w)
        g.fillStyle = col
        g.globalAlpha = 0.5; g.fillRect(x - cw / 2, y - chh / 2, cw, chh); g.globalAlpha = 1
        g.fillText(RAMP[Math.min(RAMP.length - 1, 5 + Math.floor(cov(soft, x, y) * (RAMP.length - 5)))], x, y)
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
      // comme le coureur de la référence : environ 40 % de la hauteur de la tuile, posé sur l'étiquette
      const SH = (GH + TOPM) * ZERO_LH
      const U = Math.max(2, Math.floor(Math.min((h * 0.42) / SH, (free * 0.8) / SH)))
      const zy = Math.round(free - SH * U)
      // le mot occupe le haut de la tuile et descend un peu derrière Zéro : on le reconnaît toujours
      const wTop = Math.round(h * 0.08), wBot = Math.round(Math.max(h * 0.5, zy + SH * U * 0.4))
      return { x: x0, y: y0, w, h, look: L, word: wordLayer(L, TOOLS[i].name, w, h, wTop, wBot), strip: stairsStrip(L, w, h, i * 1.37), sheet: zeroSheet(L, TOOLS[i].name, U), U, zy }
    })
    ready = true
    draw(performance.now())
  }

  const CROSS = 3.6 // secondes pour traverser une tuile
  function draw(now: number) {
    const t = reduced ? 0 : now / 1000
    const f = reduced ? 1 : Math.floor(t * 10) % NF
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
      const zw = Math.ceil(GW * T.U)
      // même position relative dans toutes les tuiles, calée sur la grille des cases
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
    document.fonts.load(`italic 900 expanded 100px ${DISPLAY}`),
    document.fonts.load(`22px ${MONO}`),
  ]).catch(() => null).then(build)
}
