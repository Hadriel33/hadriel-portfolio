// Boîte à outils : seize dalles de pierre sombre, jointes par un filet de 1 px. Sur chaque dalle, le nom de l'outil
// est gravé en glyphes : la lettre est taillée (Anybody italique), éclairée par la lune en haut à gauche, et chaque
// case prend dans la rampe le caractère de sa lumière (dense sur l'arête éclairée, léger dans l'ombre). Encre et gris
// seulement ; une seule couleur par dalle, prise dans les matières du voyage (ambre de la lanterne, vert du serpent,
// lime de la lame, bleu de lune, magenta de la cape, rarement). Elle n'apparaît que sur l'arête éclairée, très
// atténuée, et dans la torche : au survol, une lumière chaude suit le pointeur et réveille les glyphes autour de lui.
//
// Perf : un seul canvas 2D sous la grille. Chaque dalle est rendue une fois par taille d'écran en deux versions
// (au repos, sous la torche) ; ensuite on ne fait que des drawImage, et seulement sur la dalle qui change. La
// boucle ne tourne que pendant l'allumage et tant qu'une torche bouge ou s'éteint ; elle est coupée hors écran.
// Les dalles ne sont construites qu'à l'approche de la section. Pixel ratio plafonné à 2.
// Les étiquettes (nom et usage) sont du vrai texte HTML posé par-dessus.
import { TOOLS } from './content'
import { esc } from './charts'

/** Les couleurs des matières du voyage : une par dalle, au plus. */
const EMBER = '#ffb347', CAPE = '#ff2bd6', BLADE = '#d9ef3a', SCALE = '#59c96b', MOON = '#9fb4ff'
const ACCENT: Record<string, string> = {
  'Claude Code': EMBER, Supabase: SCALE, 'Next.js': MOON, Vercel: BLADE,
  'three.js': CAPE, Figma: BLADE, HubSpot: EMBER, Stripe: MOON,
  Railway: MOON, BullMQ: EMBER, 'Search Console': SCALE, GA4: BLADE,
  Meta: BLADE, Playwright: SCALE, Python: EMBER, MCP: CAPE,
}

const SLAB = '#0a0910' // la pierre
const JOINT = '#1d1b25' // le filet entre deux dalles
const RAMP = ' .:-=+*#%@'
const STONE = '.,:;`\'oQ80'
const MONO = '"Departure Mono", ui-monospace, monospace'
const DISPLAY = '"Anybody Variable", "Arial Narrow", sans-serif'

const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c }
const ctx2 = (c: HTMLCanvasElement, read = false) => c.getContext('2d', read ? { willReadFrequently: true } : undefined)!
const rgb = (hex: string) => { const v = parseInt(hex.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255] }
const css = (c: number[]) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`
const lerp3 = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

const C_SHADOW = rgb('#3b3846'), C_DIM = rgb('#8d8a99'), C_INK = rgb('#f2efe8')
const C_STONE0 = rgb('#14121b'), C_STONE1 = rgb('#24212e')
const C_BLOCK0 = rgb('#2a2734'), C_BLOCK1 = rgb('#514d5f')

/** Une dalle rendue : au repos, et sous la torche (plus claire, teintée de sa couleur). */
type Slab = { x: number; y: number; w: number; h: number; rest: HTMLCanvasElement; lit: HTMLCanvasElement; accent: string }

/**
 * Grave le nom de l'outil sur une dalle, deux fois : au repos et sous la torche.
 * band : la bande verticale où tient le mot (au-dessus de l'étiquette), en px du canvas.
 */
function carve(name: string, accent: string, w: number, h: number, top: number, bottom: number, seed: number): { rest: HTMLCanvasElement; lit: HTMLCanvasElement } {
  // ---- la silhouette du mot, à demi-résolution : on ne l'échantillonne qu'au centre des cases ----
  const S = 2, mw = Math.ceil(w / S), mh = Math.ceil(h / S)
  const m = mk(mw, mh), mg = ctx2(m, true)
  const lines = (name.includes(' ') ? name.split(' ') : [name]).map((l) => l.toUpperCase())
  // un nom court s'élargit : plus de cases dans chaque trait, la lettre se lit mieux en glyphes
  const longest = Math.max(...lines.map((l) => l.length))
  const stretch = longest <= 6 ? 'expanded' : 'normal'
  const band = (bottom - top) / S
  let fs = band / (lines.length > 1 ? 1.62 : 0.84)
  mg.font = `italic 900 ${stretch} ${fs.toFixed(1)}px ${DISPLAY}`
  // la largeur dessinée (l'italique dépasse de la chasse) : le mot tient entre les marges de l'étiquette
  mg.textAlign = 'left'
  const fit = mw * 0.86
  const widest = Math.max(...lines.map((l) => mg.measureText(l).actualBoundingBoxRight))
  if (widest > fit) fs *= fit / widest
  mg.font = `italic 900 ${stretch} ${fs.toFixed(1)}px ${DISPLAY}`
  mg.textAlign = 'left'; mg.textBaseline = 'alphabetic'
  // la grille de glyphes se cale sur la lettre : la ligne de capitale et la ligne de pied tombent sur un bord de
  // case. Une lettre plate remplit ses cases ; le petit dépassement d'un O ou d'un G ne crée pas de case en trop.
  const A = mg.measureText('H').actualBoundingBoxAscent * S
  const rows = Math.max(3, Math.round(A / (Math.max(5, (fs * S) / 13) * 1.3)))
  const ch = A / rows, cw = Math.max(5, Math.round(ch / 1.3))
  const lh = (Math.round((fs * 0.86 * S) / ch) * ch) / S
  // le bloc du mot (hauteur de capitale 0,72) centré dans sa bande, au-dessus de l'étiquette
  const capH = 0.72 * fs + (lines.length - 1) * lh
  const base = top / S + (band + capH) / 2 - (lines.length - 1) * lh
  const x0 = mw * 0.07 // calé à gauche, comme l'étiquette
  const draw = (blur: number) => {
    mg.filter = 'none'
    mg.fillStyle = '#000'; mg.fillRect(0, 0, mw, mh)
    mg.filter = blur ? `blur(${blur}px)` : 'none'
    mg.fillStyle = '#fff'
    lines.forEach((l, i) => mg.fillText(l, x0, base + i * lh))
    mg.filter = 'none'
    return mg.getImageData(0, 0, mw, mh).data
  }
  const sharp = draw(0)
  const soft = draw(Math.max(1, fs / 14))
  const at = (d: Uint8ClampedArray, x: number, y: number) => {
    const qx = (x / S) | 0, qy = (y / S) | 0
    return qx < 0 || qy < 0 || qx >= mw || qy >= mh ? 0 : d[(qy * mw + qx) * 4] / 255
  }

  // ---- la grille de glyphes : deux à trois cases dans l'épaisseur d'un trait ----
  const oy = ((((base * S - A) % ch) + ch) % ch) - ch // le haut de la première rangée de cases
  const fpx = Math.round(cw * 1.45)
  const rest = mk(w, h), lit = mk(w, h)
  const rg = ctx2(rest), lg = ctx2(lit)
  const acc = rgb(accent)
  let s = seed * 7919 + 17
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
  for (const g of [rg, lg]) {
    g.fillStyle = SLAB; g.fillRect(0, 0, w, h)
    g.font = `400 ${fpx}px ${MONO}`
    g.textAlign = 'center'; g.textBaseline = 'middle'
  }
  // la lune en haut à gauche : la pierre y est un peu plus claire
  const moon = (x: number, y: number) => clamp(1 - Math.hypot(x / w, y / h * 0.8) * 0.75)
  const d = cw * 1.1
  // les cases de la lettre ; une case seule au-dessus ou au-dessous d'un trait (le dépassement d'un O ou d'un C)
  // est retirée : elle se lirait comme un accent
  const nx = Math.ceil(w / cw), ny = Math.ceil((h - oy) / ch)
  const on = new Uint8Array(nx * ny)
  // la part de la case couverte par la lettre (cinq points) : un creux étroit (le S, le E) reste ouvert
  const qx = cw * 0.28, qy = ch * 0.28
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const cx = (i + 0.5) * cw, cy = oy + (j + 0.5) * ch
    const k = at(sharp, cx, cy) * 2 + at(sharp, cx - qx, cy - qy) + at(sharp, cx + qx, cy - qy) + at(sharp, cx - qx, cy + qy) + at(sharp, cx + qx, cy + qy)
    on[j * nx + i] = k > 3.1 ? 1 : 0
  }
  const isOn = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < ny && on[j * nx + i] === 1
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (on[j * nx + i] && !isOn(i - 1, j) && !isOn(i + 1, j) && (!isOn(i, j - 1) || !isOn(i, j + 1))) on[j * nx + i] = 0
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i + 0.5) * cw, y = oy + (j + 0.5) * ch
    const y0 = Math.round(oy + j * ch), y1 = Math.round(oy + (j + 1) * ch)
    const r = rnd()
    if (on[j * nx + i]) {
      // l'arête qui regarde la lune s'allume, celle d'en face tombe dans l'ombre
      const gx = at(soft, x + d, y) - at(soft, x - d, y)
      const gy = at(soft, x, y + d) - at(soft, x, y - d)
      const face = clamp(0.48 + (gx * 0.8 + gy) * 0.95 + (1 - y / h) * 0.1 - 0.05)
      const ci = Math.min(RAMP.length - 2, 3 + Math.round(face * (RAMP.length - 5)))
      // la face taillée de la case : un bloc de pierre plus claire, qui donne sa forme pleine à la lettre
      const blk = lerp3(C_BLOCK0, C_BLOCK1, face)
      const c = face < 0.5 ? lerp3(C_SHADOW, C_DIM, face / 0.5) : lerp3(C_DIM, C_INK, (face - 0.5) / 0.5)
      // la couleur de la dalle ne touche que l'arête éclairée, à peine
      const restC = face > 0.7 ? lerp3(c, acc, 0.3 * (face - 0.7) / 0.3) : c
      rg.fillStyle = css(blk)
      rg.fillRect(Math.round(x - cw / 2), y0, cw, y1 - y0)
      rg.fillStyle = css(restC)
      rg.fillText(RAMP[ci], x, y)
      // sous la torche : plus clair, plus chaud, plus dense
      lg.fillStyle = css(lerp3(lerp3(blk, C_DIM, 0.25), acc, 0.18))
      lg.fillRect(Math.round(x - cw / 2), y0, cw, y1 - y0)
      lg.fillStyle = css(lerp3(lerp3(c, C_INK, 0.5), acc, 0.35))
      lg.fillText(RAMP[Math.min(RAMP.length - 1, ci + 1)], x, y)
    } else {
      // le grain de la pierre : des glyphes sombres, plus serrés au bord des lettres (l'éclat de la taille)
      const near = at(soft, x, y)
      if (r > 0.3 + near * 0.35) continue
      const mo = moon(x, y)
      const c = lerp3(C_STONE0, C_STONE1, clamp(mo * 0.8 + near * 0.25))
      const glyph = STONE[Math.floor(rnd() * (near > 0.15 ? STONE.length : 6))]
      rg.fillStyle = css(c)
      rg.fillText(glyph, x, y)
      lg.fillStyle = css(lerp3(lerp3(c, C_DIM, 0.5), acc, 0.28))
      lg.fillText(glyph, x, y)
    }
  }
  return { rest, lit }
}

export function initToolbox(root: HTMLElement) {
  const grid = root.querySelector<HTMLElement>('.tb-grid')!
  const cv = root.querySelector<HTMLCanvasElement>('.tb-cv')!
  const g = cv.getContext('2d')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  grid.innerHTML = TOOLS.map((t) => `<li style="--c:${ACCENT[t.name] ?? MOON}"><p><b>${esc(t.name)}</b><span class="u">${esc(t.use)}</span><span class="s" aria-hidden="true">${esc(t.short)}</span></p></li>`).join('')
  const lis = [...grid.children] as HTMLElement[]
  let slabs: Slab[] = []
  let dpr = 1
  let built = false, near = false, visible = false, raf = 0

  // la torche : une seule à la fois, qui suit le pointeur et s'éteint en douceur
  const torch = { i: -1, x: 0, y: 0, tx: 0, ty: 0, k: 0, on: false, off: 0 }
  // l'allumage : les dalles s'éclairent l'une après l'autre la première fois qu'on les voit
  let ign = -1, ignDone = false // instant de départ (ms), -1 : pas encore vu
  const IGN_STEP = 55, IGN_DUR = 520
  const scratch = mk(1, 1), sg = ctx2(scratch)

  function build() {
    dpr = Math.min(2, devicePixelRatio || 1)
    const W = grid.clientWidth, H = grid.offsetHeight
    if (!W || !H) return
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
    cv.style.height = H + 'px'
    let maxW = 1, maxH = 1
    const gr = grid.getBoundingClientRect()
    slabs = lis.map((li, i) => {
      // bords fractionnaires arrondis de la même façon : deux dalles voisines partagent exactement leur bord
      const r = li.getBoundingClientRect()
      const x0 = Math.round((r.left - gr.left) * dpr), y0 = Math.round((r.top - gr.top) * dpr)
      const x1 = Math.round((r.right - gr.left) * dpr), y1 = Math.round((r.bottom - gr.top) * dpr)
      const w = x1 - x0, h = y1 - y0
      maxW = Math.max(maxW, w); maxH = Math.max(maxH, h)
      // le mot tient au-dessus de l'étiquette, jamais dessous
      const label = li.firstElementChild as HTMLElement
      const top = Math.round(h * 0.08), bottom = Math.round((label.offsetTop - 16) * dpr)
      const accent = ACCENT[TOOLS[i].name] ?? MOON
      return { x: x0, y: y0, w, h, accent, ...carve(TOOLS[i].name, accent, w, h, top, Math.max(top + h * 0.3, bottom), i + 1) }
    })
    scratch.width = maxW; scratch.height = maxH
    built = true
    drawAll(performance.now())
  }

  /** L'allumage d'une dalle (0 éteinte, 1 allumée). */
  const ignite = (i: number, now: number) => (reduced ? 1 : ign < 0 ? 0 : clamp((now - ign - i * IGN_STEP) / IGN_DUR))

  function drawSlab(i: number, now: number) {
    const T = slabs[i]
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.fillStyle = SLAB; g.fillRect(T.x, T.y, T.w, T.h)
    const a = ignite(i, now)
    if (a > 0) {
      // une flamme qu'on allume : elle hésite un instant avant de tenir
      g.globalAlpha = a >= 1 ? 1 : a * (0.75 + 0.25 * Math.sin(a * 23 + i))
      g.drawImage(T.rest, T.x, T.y)
      g.globalAlpha = 1
    }
    if (torch.i === i && torch.k > 0.002 && a > 0) {
      // sous la torche : la version éclairée, découpée par un disque de lumière qui vacille un peu
      const fl = reduced ? 1 : 0.93 + 0.05 * Math.sin(now / 97) + 0.03 * Math.sin(now / 41 + 1.7)
      const R = Math.max(T.w, T.h) * 0.42 * fl
      sg.globalCompositeOperation = 'copy'
      sg.drawImage(T.lit, 0, 0)
      sg.globalCompositeOperation = 'destination-in'
      const gr = sg.createRadialGradient(torch.x, torch.y, 0, torch.x, torch.y, R)
      gr.addColorStop(0, 'rgba(0,0,0,1)')
      gr.addColorStop(0.35, 'rgba(0,0,0,.7)')
      gr.addColorStop(1, 'rgba(0,0,0,0)')
      sg.fillStyle = gr
      sg.fillRect(0, 0, T.w, T.h)
      g.globalAlpha = torch.k * a
      g.drawImage(scratch, 0, 0, T.w, T.h, T.x, T.y, T.w, T.h)
      g.globalAlpha = 1
    }
    // le filet entre les dalles : 1 px à droite et en bas
    g.fillStyle = JOINT
    const px = Math.max(1, Math.round(dpr))
    g.fillRect(T.x + T.w - px, T.y, px, T.h)
    g.fillRect(T.x, T.y + T.h - px, T.w, px)
  }

  function drawAll(now: number) {
    for (let i = 0; i < slabs.length; i++) drawSlab(i, now)
  }

  /** Une image : on ne redessine que ce qui bouge. Renvoie vrai s'il faut une image de plus. */
  function step(now: number): boolean {
    let more = false
    // l'allumage
    if (!reduced && ign >= 0 && !ignDone) {
      if (now - ign >= IGN_DUR + IGN_STEP * slabs.length) { ignDone = true; drawAll(now) }
      else { for (let i = 0; i < slabs.length; i++) { const a = ignite(i, now); if (a > 0 && a < 1) drawSlab(i, now) } more = true }
    }
    // la torche
    if (torch.i >= 0) {
      const target = torch.on ? 1 : 0
      if (reduced) { torch.k = target; torch.x = torch.tx; torch.y = torch.ty }
      else {
        torch.k += (target - torch.k) * 0.14
        torch.x += (torch.tx - torch.x) * 0.22
        torch.y += (torch.ty - torch.y) * 0.22
      }
      drawSlab(torch.i, now)
      if (!torch.on && torch.k < 0.003) { torch.k = 0; drawSlab(torch.i, now); torch.i = -1 }
      else more = !reduced || Math.abs(target - torch.k) > 0.003
    }
    return more
  }

  const loop = (now: number) => {
    raf = 0
    if (!built || !visible) return
    if (step(now)) raf = requestAnimationFrame(loop)
  }
  const kick = () => { if (!raf && built && visible) raf = requestAnimationFrame(loop) }

  // ---------- la torche suit le pointeur ----------
  const point = (e: PointerEvent) => {
    const li = (e.target as HTMLElement).closest?.('li')
    const i = li ? lis.indexOf(li as HTMLElement) : -1
    if (i < 0 || !built) return
    const r = li!.getBoundingClientRect()
    const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr
    if (torch.i !== i) {
      // une autre dalle : l'ancienne s'éteint aussitôt, la nouvelle s'allume là où entre le pointeur
      if (torch.i >= 0) { const o = torch.i; torch.i = -1; drawSlab(o, performance.now()) }
      torch.i = i; torch.k = 0; torch.x = x; torch.y = y
    }
    torch.tx = x; torch.ty = y; torch.on = true
    clearTimeout(torch.off)
    // au doigt, la torche reste un moment puis s'éteint seule
    if (e.pointerType !== 'mouse') torch.off = window.setTimeout(() => { torch.on = false; kick() }, 1400)
    kick()
  }
  grid.addEventListener('pointermove', point)
  grid.addEventListener('pointerdown', point)
  grid.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { torch.on = false; kick() } })

  // ---------- construit à l'approche, anime seulement à l'écran ----------
  const fontsReady = Promise.all([
    document.fonts.load(`italic 900 expanded 100px ${DISPLAY}`),
    document.fonts.load(`22px ${MONO}`),
  ]).catch(() => null)
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !near) { near = true; fontsReady.then(() => { if (!built) build(); kick() }) }
  }, { rootMargin: '900px 0px' }).observe(root)
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting
    if (visible && ign < 0) ign = performance.now()
    if (visible) kick()
    else if (raf) { cancelAnimationFrame(raf); raf = 0; if (built && ign >= 0) { ignDone = true; ign = 0; drawAll(performance.now()) } }
  }, { threshold: 0.08 }).observe(grid)

  let rt = 0, lastW = 0
  new ResizeObserver(() => {
    if (!near) return
    const w = grid.clientWidth
    if (w === lastW && built) return
    lastW = w
    clearTimeout(rt); rt = window.setTimeout(() => fontsReady.then(build), built ? 140 : 0)
  }).observe(grid)
}
