// Transitions d'immersion entre les parties de la page.
// À chaque frontière, la partie qu'on quitte se défait en caractères au rythme du scroll : une bande de glyphes
// à sa couleur mord sur la partie suivante, de plus en plus clairsemée, puis s'efface. Rien ne joue tout seul :
// le front suit le scroll, on peut revenir en arrière. Même méthode que les ouvertures d'Omalauncher, à l'envers.
// Une seule toile par frontière, redessinée seulement quand le front bouge.
import { FONT_M } from './glyphs'

const RAMP = ' .·:-=+*#%@'

type Curtain = { el: HTMLElement; cv: HTMLCanvasElement; g: CanvasRenderingContext2D; next: HTMLElement; col: string; spark: string; last: number; w: number; h: number; cell: number; noise: Float32Array; cols: number; rows: number }

const bgOf = (el: HTMLElement) => {
  const c = getComputedStyle(el).backgroundColor
  return c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent' ? c : getComputedStyle(document.body).backgroundColor
}
const h2 = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
/** bruit de valeur lissé, 0 à 1 */
const vn = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y)
  let f = x - i, g = y - j
  f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g)
  const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1)
  return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g
}
const lumOf = (c: string) => {
  const m = c.match(/[\d.]+/g)
  if (!m) return 0
  const [r, g, b] = m.map(Number)
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255
}

export function initCurtains(pairs: [HTMLElement, HTMLElement][], reduced: boolean) {
  if (reduced) return
  const list: Curtain[] = []
  for (const [prev, next] of pairs) {
    const el = document.createElement('div')
    el.className = 'curtain'
    el.setAttribute('aria-hidden', 'true')
    const cv = document.createElement('canvas')
    el.appendChild(cv)
    next.prepend(el)
    const g = cv.getContext('2d')!
    // la scène 3D n'a pas de couleur de fond CSS : on la quitte dans la prune du couchant
    const pc = prev.id === 'stage' ? 'rgb(66, 34, 66)' : bgOf(prev)
    const nc = bgOf(next)
    // deux fonds sombres voisins : le front serait invisible, on le dessine en indigo, un ton au-dessus (couleur pleine : en transparence, les cases se
    // chevauchaient et dessinaient une grille grise)
    const col = Math.abs(lumOf(pc) - lumOf(nc)) < 0.12 ? 'rgb(34, 29, 72)' : pc
    list.push({ el, cv, g, next, col, spark: lumOf(nc) > 0.5 ? 'rgba(21, 19, 26, .55)' : 'rgba(217, 239, 58, .8)', last: -1, w: 0, h: 0, cell: 14, noise: new Float32Array(0), cols: 0, rows: 0 })
  }

  const size = () => {
    const pr = Math.min(devicePixelRatio, 2)
    for (const c of list) {
      c.w = innerWidth; c.h = Math.round(innerHeight * 0.55)
      c.cell = innerWidth < 700 ? 8 : 9 // même finesse que le monde en glyphes
      c.cv.width = Math.round(c.w * pr); c.cv.height = Math.round(c.h * pr)
      c.cv.style.width = c.w + 'px'; c.cv.style.height = c.h + 'px'
      c.g.setTransform(pr, 0, 0, pr, 0, 0)
      c.cols = Math.ceil(c.w / (c.cell * 0.62)); c.rows = Math.ceil(c.h / c.cell)
      // bruit fixe par case : le front est irrégulier mais stable d'une image à l'autre
      c.noise = new Float32Array(c.cols * c.rows)
      for (let i = 0; i < c.noise.length; i++) {
        const x = i % c.cols, y = Math.floor(i / c.cols)
        // de grandes masses souples, des mèches, puis un grain : rien de régulier (les sinus faisaient des stalactites en série)
        const u = x * c.cell * 0.62, v = y * c.cell
        const n = (vn(u / 230, v / 420) - 0.5) * 1.5 + (vn(u / 58 + 9, v / 150) - 0.5) * 0.75 + (vn(u / 9 + 31, v / 13) - 0.5) * 0.42
        c.noise[i] = n
      }
      c.last = -1
    }
  }

  const draw = (c: Curtain, f: number) => {
    const { g, w, h, cell, cols, rows, noise } = c
    g.clearRect(0, 0, w, h)
    if (f >= 1) return
    g.font = `400 ${cell}px ${FONT_M}`
    g.textBaseline = 'top'
    const cw = cell * 0.62
    // f = 0 : la partie précédente couvre toute la bande ; f = 1 : elle a fondu
    for (let y = 0; y < rows; y++) {
      const ty = y / rows
      let run = -1 // début d'une suite de cases pleines : une seule bande dessinée au lieu de centaines de carrés
      for (let x = 0; x <= cols; x++) {
        // distance au front : positive = encore du côté de la partie précédente
        const d = x < cols ? (1 - ty) * 0.75 + noise[y * cols + x] * 0.32 - f * 1.25 : -1
        if (d > 0.3) { if (run < 0) run = x; continue }
        if (run >= 0) { g.fillStyle = c.col; g.fillRect(run * cw, y * cell, (x - run) * cw + 0.5, cell + 0.5); run = -1 }
        if (d <= 0) continue
        const ch = RAMP[Math.floor((d / 0.3) * (RAMP.length - 1))]
        if (ch === ' ') continue
        // quelques étincelles au bord du front, à la couleur d'accent
        g.fillStyle = d < 0.03 && (x * 7 + y * 13) % 29 === 0 ? c.spark : c.col
        g.fillText(ch, x * cw, y * cell)
      }
    }
  }

  const tick = () => {
    const H = innerHeight
    for (const c of list) {
      const r = c.el.getBoundingClientRect()
      if (r.bottom < -50 || r.top > H + 50) continue
      // le front part quand la bande entre par le bas et finit quand son haut atteint le tiers de l'écran
      const f = Math.min(1, Math.max(0, (H - r.top) / (H - H * 0.33 + c.h) * 1.1 - 0.05))
      const q = Math.round(f * 120) / 120
      if (q !== c.last) { c.last = q; draw(c, q) }
    }
    requestAnimationFrame(tick)
  }
  size()
  addEventListener('resize', size)
  document.fonts.ready.then(() => { for (const c of list) c.last = -1 })
  requestAnimationFrame(tick)
}
