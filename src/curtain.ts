// Les passages d'une partie à l'autre. Au moment où une partie quitte l'écran, la suivante la grignote par le bas : ses
// caractères montent, à SA couleur exacte, jusqu'à la recouvrir. Il n'y a donc jamais de ligne entre les deux (avant, une
// bande indigo était posée en haut de la suivante et on voyait la coupure ; retour d'Hadriel, 22 déc.).
// Rien ne joue tout seul : le front suit le scroll, on peut revenir en arrière. Une toile par passage, redessinée
// seulement quand le front bouge.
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
export function initCurtains(pairs: [HTMLElement, HTMLElement][], reduced: boolean) {
  if (reduced) return
  const list: Curtain[] = []
  for (const [prev, next] of pairs) {
    const el = document.createElement('div')
    el.className = 'curtain'
    el.setAttribute('aria-hidden', 'true')
    const cv = document.createElement('canvas')
    el.appendChild(cv)
    prev.append(el)
    const g = cv.getContext('2d')!
    const col = bgOf(next)
    list.push({ el, cv, g, next, col, spark: 'rgba(255, 170, 90, .85)', last: -1, w: 0, h: 0, cell: 14, noise: new Float32Array(0), cols: 0, rows: 0 })
  }

  const size = () => {
    const pr = Math.min(devicePixelRatio, 2)
    for (const c of list) {
      c.w = innerWidth; c.h = Math.round(innerHeight * 0.62)
      c.cell = innerWidth < 700 ? 7 : 8 // même finesse que le monde en glyphes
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
    if (f <= 0) return
    g.font = `400 ${cell}px ${FONT_M}`
    g.textBaseline = 'top'
    const cw = cell * 0.62
    // f = 0 : la partie est intacte ; f = 1 : la suivante l'a recouverte. ty = 0 en haut de la bande, 1 au bord du bas
    for (let y = 0; y < rows; y++) {
      const ty = (y + 0.5) / rows, edge = Math.max(0, (ty - 0.9) / 0.1) // le tout dernier rang est toujours plein : pas de ligne
      let run = -1
      for (let x = 0; x <= cols; x++) {
        const d = x < cols ? f * 1.55 - (1 - ty) * 1.05 + noise[y * cols + x] * 0.34 * (1 - edge) - 0.12 + edge * Math.min(1, f * 14) * 0.6 : -1
        if (d > 0.3) { if (run < 0) run = x; continue }
        if (run >= 0) { g.fillStyle = c.col; g.fillRect(run * cw, y * cell, (x - run) * cw + 0.5, cell + 0.5); run = -1 }
        if (d <= 0) continue
        const ch = RAMP[Math.floor((d / 0.3) * (RAMP.length - 1))]
        if (ch === ' ') continue
        // sous le glyphe, un voile de la même couleur : la matière s'assombrit avant de disparaître
        g.globalAlpha = (d / 0.3) * 0.7; g.fillStyle = c.col; g.fillRect(x * cw, y * cell, cw + 0.5, cell + 0.5); g.globalAlpha = 1
        g.fillStyle = d < 0.035 && (x * 7 + y * 13) % 41 === 0 ? c.spark : c.col
        g.fillText(ch, x * cw, y * cell)
      }
    }
  }

  const tick = () => {
    const H = innerHeight
    for (const c of list) {
      const r = c.el.getBoundingClientRect()
      if (r.bottom < -50 || r.top > H + 50) continue
      // le front part quand le bas de la partie entre dans l'écran, et finit quand il a remonté des trois quarts
      const f = Math.min(1, Math.max(0, (H - r.bottom) / (H * 0.78)))
      const q = Math.round(f * 150) / 150
      // la couleur se lit au moment de dessiner : la feuille de style d'une partie peut arriver après nous
      if (q !== c.last) { c.last = q; c.col = bgOf(c.next); draw(c, q) }
    }
    requestAnimationFrame(tick)
  }
  size()
  addEventListener('resize', size)
  document.fonts.ready.then(() => { for (const c of list) c.last = -1 })
  requestAnimationFrame(tick)
}
