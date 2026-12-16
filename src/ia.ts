// Section #ia : comment Hadriel construit et encadre l'IA, en cinq systèmes réels (AI_SYSTEMS, content.ts), posés
// en grille éditoriale (2 + 3 sur bureau, une colonne sur mobile). Rien n'est piloté par le défilement.
// Chaque fiche porte un petit schéma en glyphes sur une grille de 44 × 14 cases : boîtes en traits, liens, l'humain en
// double trait lime, l'IA dans le vert du serpent, les outils en bleu de lune, l'attente en ambre de lanterne, le
// signal en magenta (les couleurs des matières du voyage).
// Le schéma est fixe et lisible. Il s'assemble une fois, quand la fiche entre à l'écran (les caractères brouillés se
// fixent), puis ne bouge plus ; au survol ou au focus seulement, le système vit : des impulsions parcourent les liens,
// l'humain valide, la jauge monte.
// Sobriété : un canvas 2D par fiche, dessiné une fois puis seulement pendant l'assemblage ou le survol, jamais hors
// de l'écran ; rien n'est alloué par image (grilles construites une fois, glyphes et couleurs pris dans des tables).
// Mouvement réduit : ni brouillage ni animation, le schéma s'affiche entier.
import { AI_SYSTEMS } from './content'
import { esc, srcHTML } from './charts'
import './ia.css'

type Opts = { reduced: boolean; typo: (n: Node) => void }

const GW = 44, GH = 14, N = GW * GH
// couleurs : cadre, encre, gris, lien, outil, humain, signal, attente, IA
const BOX = 0, INK = 1, DIM = 2, LINK = 3, TOOL = 4, HUMAN = 5, HOT = 6, WAIT = 7, AI = 8
const PAL = ['#b9b5c3', '#f2efe8', '#8d8a99', '#625c78', '#9fb4ff', '#d9ef3a', '#ff2bd6', '#ffb347', '#59c96b']
const NOISE = [...'·:-=+*%#░▒<>/\\|_~^01xo']
const SINGLE: Record<number, string> = { 1: '│', 2: '│', 3: '│', 4: '─', 8: '─', 12: '─', 10: '┌', 6: '┐', 9: '└', 5: '┘', 11: '├', 7: '┤', 14: '┬', 13: '┴', 15: '┼' }
const DOUBLE: Record<number, string> = { 3: '║', 12: '═', 10: '╔', 6: '╗', 9: '╚', 5: '╝' }
const U = 1, D = 2, L = 4, R = 8
const NB = ' ' // une case vide qui coupe un trait (titre posé sur un cadre)

// ------------------------------------------------------------------------------------------------------------
// Une planche : la grille d'un système, construite une fois
// ------------------------------------------------------------------------------------------------------------
type Ev = { k: 'go' | 'lit' | 'txt'; ref: number; t0: number; t1: number; c?: number; s?: string; x?: number; y?: number; blink?: boolean }
type Pen = {
  put: (x: number, y: number, s: string, c: number, al?: number) => void
  w: (a: number) => number
  pulse: (ref: number, f: number) => void
  lit: (ref: number, c: number, al: number) => void
}
class Sheet {
  ch: string[] = new Array<string>(N).fill('')
  col = new Uint8Array(N)
  m = new Uint8Array(N)
  dm = new Uint8Array(N)
  lc = new Uint8Array(N)
  links: Int16Array[] = []
  boxes: { x: number; y: number; w: number; h: number; cells: Int16Array }[] = []
  ev: Ev[] = []
  /** durée d'un cycle de vie (survol) ; `still` : l'instant montré quand rien ne bouge */
  T = 8
  still = 0
  byCol: Int16Array[] = []
  thr = new Float32Array(N)
  minX = GW; minY = GH; maxX = 0; maxY = 0
  tick?: (t: number, a: number, pen: Pen, live: boolean) => void

  i(x: number, y: number) { return y * GW + x }
  text(x: number, y: number, s: string, c = INK) {
    for (let k = 0; k < s.length; k++) if (s[k] !== ' ' && x + k < GW) { const i = this.i(x + k, y); this.ch[i] = s[k]; this.col[i] = c }
  }
  box(x: number, y: number, w: number, h: number, c = BOX, dbl = false) {
    const mm = dbl ? this.dm : this.m
    const cells: number[] = []
    const put = (cx: number, cy: number, bits: number) => { const i = this.i(cx, cy); mm[i] |= bits; this.lc[i] = c; cells.push(i) }
    for (let cx = x; cx < x + w; cx++) {
      const hb = (cx > x ? L : 0) | (cx < x + w - 1 ? R : 0)
      put(cx, y, hb | (cx === x || cx === x + w - 1 ? D : 0))
      put(cx, y + h - 1, hb | (cx === x || cx === x + w - 1 ? U : 0))
    }
    for (let cy = y + 1; cy < y + h - 1; cy++) { put(x, cy, U | D); put(x + w - 1, cy, U | D) }
    this.boxes.push({ x, y, w, h, cells: Int16Array.from(cells) })
    return this.boxes.length - 1
  }
  /** Lien orthogonal entre des points [x0, y0, x1, y1, ...] ; ses cases, dans l'ordre, servent aux impulsions. */
  path(pts: number[], c = LINK) {
    const seq: number[] = []
    for (let p = 0; p + 3 < pts.length; p += 2) {
      let x = pts[p], y = pts[p + 1]
      const x1 = pts[p + 2], y1 = pts[p + 3]
      const dx = Math.sign(x1 - x), dy = Math.sign(y1 - y)
      if (!seq.length) seq.push(this.i(x, y))
      while (x !== x1 || y !== y1) {
        const a = this.i(x, y)
        x += dx; y += dy
        const b = this.i(x, y)
        this.m[a] |= dx > 0 ? R : dx < 0 ? L : dy > 0 ? D : U
        this.m[b] |= dx > 0 ? L : dx < 0 ? R : dy > 0 ? U : D
        if (!this.lc[a]) this.lc[a] = c
        if (!this.lc[b]) this.lc[b] = c
        seq.push(b)
      }
    }
    this.links.push(Int16Array.from(seq))
    return this.links.length - 1
  }
  go(ref: number, t0: number, t1: number) { this.ev.push({ k: 'go', ref, t0, t1 }) }
  lit(ref: number, t0: number, t1: number, c: number) { this.ev.push({ k: 'lit', ref, t0, t1, c }) }
  say(x: number, y: number, s: string, t0: number, t1: number, c: number, blink = false) { this.ev.push({ k: 'txt', ref: 0, x, y, s, t0, t1, c, blink }) }

  /** Fige la planche : glyphes des traits, cases rangées par couleur, seuils d'assemblage, cadre utile. */
  done(seed: number) {
    let s = seed
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
    for (let i = 0; i < N; i++) {
      if (!this.ch[i] && (this.m[i] || this.dm[i])) {
        const m = this.m[i], dm = this.dm[i]
        let g = ''
        if (!dm) g = SINGLE[m] ?? '┼'
        else if (!m) g = DOUBLE[dm] ?? '═'
        else if (dm === 12) g = m & U && m & D ? '╪' : m & D ? '╤' : '╧'
        else if (dm === 3) g = m & L && m & R ? '╫' : m & L ? '╢' : '╟'
        else g = DOUBLE[dm] ?? '═'
        this.ch[i] = g; this.col[i] = this.lc[i] || LINK
      }
    }
    const lists: number[][] = PAL.map(() => [])
    for (let i = 0; i < N; i++) {
      if (!this.ch[i]) continue
      if (this.ch[i] !== NB) lists[this.col[i]].push(i)
      const x = i % GW, y = (i / GW) | 0
      this.minX = Math.min(this.minX, x); this.maxX = Math.max(this.maxX, x)
      this.minY = Math.min(this.minY, y); this.maxY = Math.max(this.maxY, y)
      // l'assemblage part du haut à gauche, comme on lit, avec du désordre
      this.thr[i] = 0.62 * rnd() + 0.38 * ((x / GW) * 0.45 + (y / GH) * 0.55)
    }
    this.byCol = lists.map((l) => Int16Array.from(l))
    return this
  }
}

// ------------------------------------------------------------------------------------------------------------
// Les cinq systèmes (coordonnées dans la grille de 44 × 14)
// ------------------------------------------------------------------------------------------------------------
/** Écho : l'agent prépare, le brouillon attend un commercial ; le raccourci vers l'envoi est coupé. */
function valider() {
  const S = new Sheet()
  S.T = 9; S.still = 5
  S.box(0, 0, 11, 3); S.text(2, 1, 'Comptes')
  const A = S.box(14, 0, 14, 3, AI); S.text(16, 1, 'Agent Écho')
  const Bd = S.box(31, 0, 13, 3); S.text(33, 1, 'Brouillon')
  const G = S.box(29, 7, 15, 5, HUMAN, true); S.text(31, 8, 'Commercial')
  const E = S.box(14, 8, 10, 3); S.text(16, 9, 'Envoi')
  const l0 = S.path([10, 1, 14, 1])
  const l1 = S.path([27, 1, 31, 1])
  const l2 = S.path([37, 2, 37, 7])
  const l3 = S.path([29, 9, 23, 9])
  // le raccourci de l'agent vers l'envoi : en pointillé, coupé
  S.text(20, 3, '┊', LINK); S.text(20, 4, '┊', LINK); S.text(20, 5, '×', HOT); S.text(20, 6, '┊', LINK); S.text(20, 7, '┊', LINK)
  S.text(22, 5, 'jamais direct', DIM)
  S.go(l0, 0, 0.7); S.lit(A, 0.7, 2.4, AI)
  S.go(l1, 2.0, 2.7); S.lit(Bd, 2.7, 3.6, INK)
  S.go(l2, 3.4, 4.2)
  S.say(31, 10, 'en attente', 0, 4.2, DIM)
  S.say(31, 10, 'à valider', 4.2, 6.4, WAIT, true)
  S.lit(G, 6.4, 7.4, HUMAN)
  S.say(31, 10, 'validé', 6.4, 9.1, HUMAN)
  S.go(l3, 6.8, 7.5); S.lit(E, 7.5, 8.6, HUMAN)
  return S.done(11)
}

/** Écho : onze versions sur le même jeu de test ; la régression de la v12 en magenta, la version examinée en vert.
 *  L'axe ne part pas de zéro : il est coupé (≈) sous 60 %, et chaque barre porte la même coupure. */
const PASSES = [93, 93, 90, 77, 90, 97, 93, 93, 93, 93, 93]
function mesurer() {
  const S = new Sheet()
  S.T = 6.6; S.still = 0
  // une rangée = 5 points de 55 à 100 % ; la rangée 9, juste au-dessus de la ligne de base, porte la coupure de l'axe
  S.text(0, 0, '100 %', DIM); S.text(1, 2, '90 %', DIM); S.text(1, 4, '80 %', DIM); S.text(1, 6, '70 %', DIM); S.text(1, 8, '60 %', DIM)
  S.text(2, 10, '0 %', DIM)
  S.path([6, 0, 6, 10, 43, 10])
  S.text(5, 9, '≈≈≈', INK)
  S.text(8, 11, 'v3.1', DIM); S.text(17, 11, 'v12', HOT); S.text(38, 11, 'v19', DIM)
  S.text(8, 13, 'même jeu de test, onze versions', DIM)
  S.done(23)
  // les barres poussent avec l'assemblage ; au survol, l'examen passe d'une version à l'autre. Le score écrit est
  // toujours celui de la barre allumée (la dernière au repos) ; la v12 garde le sien, en magenta.
  S.tick = (t, a, pen, live) => {
    const cur = live ? Math.floor((t / S.T) * 11) % 11 : 10
    PASSES.forEach((v, i) => {
      const x = 8 + i * 3
      const h = ((v - 50) / 5) * pen.w(a)
      const full = Math.floor(h), half = h - full >= 0.5
      const c = v < 85 ? HOT : i === cur ? AI : BOX
      const al = i === cur || c === HOT ? 1 : 0.42
      for (let r = 0; r < full; r++) pen.put(x, 9 - r, r === 0 ? '≈≈' : '██', c, r === 0 ? al * 0.75 : al)
      if (half) pen.put(x, 9 - full, '▄▄', c, al)
      if (a > 0.9 && (i === cur || c === HOT)) pen.put(x, half ? 8 - full : 9 - full, String(v), c)
    })
  }
  return S
}

/** Nexta : une étagère de douze Skills ; une routine en prend un, rend un fichier, le DG le lit. */
function automatiser() {
  const S = new Sheet()
  S.T = 7; S.still = 0
  const Rt = S.box(0, 0, 12, 3, AI); S.text(2, 1, 'Routine')
  const Fi = S.box(16, 0, 12, 3); S.text(18, 1, 'Fichier')
  const DG = S.box(32, 7, 12, 4, HUMAN, true); S.text(34, 8, 'Le DG'); S.text(34, 9, 'lundi', DIM)
  S.box(0, 6, 24, 7); S.text(9, 6, NB + 'Skills' + NB, INK)
  S.text(2, 8, 'data', DIM); S.text(2, 9, 'SEO', DIM); S.text(2, 10, 'B2B', DIM)
  const lS = S.path([5, 6, 5, 2])
  const l0 = S.path([11, 1, 16, 1])
  const l1 = S.path([27, 1, 37, 1, 37, 7])
  S.go(lS, 0.5, 1.2); S.lit(Rt, 1.2, 2.6, AI)
  S.go(l0, 2.0, 2.7); S.lit(Fi, 2.7, 3.7, INK)
  S.go(l1, 3.3, 4.5); S.lit(DG, 4.5, 6.2, HUMAN)
  S.done(37)
  const SHELF: [number, number][] = []
  for (let j = 0; j < 6; j++) SHELF.push([8 + j * 2, 8])
  for (let j = 0; j < 3; j++) SHELF.push([8 + j * 2, 9])
  for (let j = 0; j < 3; j++) SHELF.push([8 + j * 2, 10])
  S.tick = (t, a, pen, live) => {
    const cyc = Math.floor(t / S.T), ph = t % S.T
    const on = live ? (cyc * 5 + 3) % 12 : -1
    const shown = Math.floor(pen.w(a) * 12.99)
    SHELF.forEach(([x, y], k) => {
      if (k >= shown) return
      const lit = k === on && ph < 1.6
      pen.put(x, y, '■', lit ? HOT : AI, lit ? 1 : 0.8)
    })
  }
  return S
}

/** Village Vivant : IA activée ou non ; la dépense monte jusqu'au plafond, puis les répliques écrites prennent le relais. */
function plafonner() {
  const S = new Sheet()
  S.T = 3; S.still = 0
  S.box(0, 0, 14, 3); S.text(2, 1, 'Villageois')
  S.box(0, 4, 16, 3, WAIT); S.text(2, 5, 'IA activée ?', INK)
  const Ha = S.box(24, 0, 20, 3, AI); S.text(26, 1, 'Claude Haiku')
  const So = S.box(24, 4, 20, 3, AI); S.text(26, 5, 'Claude Sonnet')
  const Re = S.box(0, 10, 21, 3); S.text(2, 11, 'Répliques écrites')
  const l0 = S.path([7, 2, 7, 4])
  const l1 = S.path([15, 5, 20, 5, 20, 1, 24, 1])
  const l2 = S.path([15, 5, 24, 5])
  const l3 = S.path([7, 6, 7, 10])
  S.text(16, 4, 'oui', DIM); S.text(9, 8, 'non', DIM)
  S.text(24, 9, 'dépense du jour', DIM)
  S.text(24, 11, '0 $', DIM); S.text(41, 11, '3 $', WAIT)
  S.done(53)
  // un appel par cycle ; plafond atteint, les villageois puisent dans les répliques écrites jusqu'au lendemain
  const PLAN = [1, 2, 1, 2, 1, 2, 1, 2]
  const COST = [0, 0.15, 0.25]
  const links = [l3, l1, l2], boxes = [Re, Ha, So], cols = [INK, AI, AI]
  const GAUGE = 20
  S.tick = (t, a, pen, live) => {
    let spent = 0.55, capped = false
    if (live) {
      const cyc = Math.floor(t / S.T), ph = (t % S.T) / S.T
      const k = cyc % PLAN.length
      spent = 0
      let who = 0
      for (let j = 0; j <= k; j++) {
        const w = spent >= 1 ? 0 : PLAN[j]
        if (j === k) who = w
        if (j < k || ph > 0.75) spent += COST[w]
      }
      spent = Math.min(1, spent)
      capped = spent >= 1
      if (a > 0.95) {
        if (ph < 0.25) pen.pulse(l0, ph / 0.25)
        else if (ph < 0.6) pen.pulse(links[who], (ph - 0.25) / 0.35)
        else pen.lit(boxes[who], cols[who], 1 - (ph - 0.6) / 0.4)
      }
    }
    const n = spent * GAUGE * pen.w(a)
    for (let j = 0; j < GAUGE; j++) pen.put(24 + j, 10, j < n ? '█' : '░', j < n ? (capped ? WAIT : BOX) : LINK, j < n ? (capped ? 0.95 : 0.7) : 0.5)
    if (capped && a > 0.9) pen.put(24, 12, 'plafond atteint', WAIT, 0.55 + 0.45 * Math.round((t * 2.5) % 1))
  }
  return S
}

/** Padel Snipe : Claude Code écrit, les tests vérifient, la pull request rejoint l'historique. */
// l'historique des commits, de gauche (ancien) à droite (récent) : une branche part et revient, sur 12 cases
const HIST = ['   ╭──■──■╮ ', '   │      │ ', '■──┴──■───┴─']
const HX = 33 // largeur de l'historique, en cases
function construire() {
  const S = new Sheet()
  S.T = 6.4; S.still = 6.3
  const CC = S.box(0, 0, 15, 3, AI); S.text(2, 1, 'Claude Code')
  const Te = S.box(17, 0, 9, 3, TOOL); S.text(19, 1, 'Tests')
  const PR = S.box(28, 0, 16, 3); S.text(30, 1, 'Pull request')
  const l0 = S.path([14, 1, 17, 1])
  const l1 = S.path([25, 1, 28, 1])
  const l2 = S.path([35, 2, 35, 8, HX, 8])
  S.text(0, 10, 'historique', DIM)
  S.go(l0, 0, 0.7); S.lit(CC, 0, 0.9, AI)
  S.lit(Te, 0.7, 2.6, TOOL)
  S.say(19, 3, '···', 0.7, 2.6, DIM, true)
  S.say(19, 3, 'ok', 2.6, 6.5, HUMAN)
  S.say(19, 3, 'ok', 0, 0.7, HUMAN)
  S.go(l1, 2.6, 3.3); S.lit(PR, 3.3, 4.5, INK)
  S.go(l2, 4.2, 5.2)
  S.done(71)
  S.minY = 0; S.maxY = 10
  S.tick = (t, a, pen, live) => {
    // l'historique avance de trois cases à chaque fusion ; le commit le plus récent est en lime
    const cyc = Math.floor(t / S.T), ph = t % S.T
    const shift = live ? cyc * 3 + (ph > 5.2 ? 3 : 0) : 0
    const cols = Math.round(HX * pen.w(a))
    let newest = -1
    for (let x = HX - 1; x >= 0 && newest < 0; x--) if (HIST[2][(x + shift) % 12] === '■') newest = x
    for (let x = HX - cols; x < HX; x++) {
      const fade = Math.min(1, (x + 1) / 9)
      for (let r = 0; r < 3; r++) {
        const g = HIST[r][(x + shift) % 12]
        if (g === ' ') continue
        const isNew = r === 2 && x === newest
        pen.put(x, 6 + r, g, g === '■' ? (isNew ? HUMAN : AI) : LINK, fade * (g === '■' ? 0.9 : 0.8) + (isNew ? 0.1 : 0))
      }
    }
  }
  return S
}

// ------------------------------------------------------------------------------------------------------------
// Le rendu d'une fiche
// ------------------------------------------------------------------------------------------------------------
function makeView(canvas: HTMLCanvasElement, S: Sheet) {
  const g = canvas.getContext('2d')!
  const glow = document.createElement('canvas'), gg = glow.getContext('2d')!
  const bg = document.createElement('canvas'), bgg = bg.getContext('2d')!
  let W = 0, H = 0, dpr = 1, fs = 11, cw = 7, chh = 14, ox = 0, oy = 0, font = ''

  /** La taille de la case suit la largeur : 11 px (k = 2) ou 16,5 px (k = 3) ; rend la hauteur voulue. */
  const size = (w: number) => {
    // par demi-pas (cases entières sur un écran à densité 2), entre 2 et 3 ; plus étroit, la case suit la largeur
    const kk = (w - 24) / (GW * 3.5)
    const k = kk >= 2 ? Math.min(3, Math.floor(kk * 2) / 2) : Math.max(1, (w - 16) / (GW * 3.5))
    return { k, h: Math.round((GH + 3) * 7 * k) }
  }
  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight
    if (!W || !H) return false
    dpr = Math.min(2, devicePixelRatio || 1)
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    const { k } = size(W)
    // Departure Mono est dessinée sur une grille : un corps multiple de 5,5 px garde des cases entières
    fs = 5.5 * k; cw = 3.5 * k; chh = 7 * k
    font = `400 ${fs}px "Departure Mono", ui-monospace, monospace`
    // la planche, cadre utile au centre
    const uw = (S.maxX - S.minX + 1) * cw, uh = (S.maxY - S.minY + 1) * chh
    ox = Math.round((W - uw) / 2 - S.minX * cw); oy = Math.round((H - uh) / 2 - S.minY * chh)
    glow.width = Math.max(1, Math.round(W / 4)); glow.height = Math.max(1, Math.round(H / 4))
    // le sol : une trame de points très légère, calée sur la grille
    bg.width = canvas.width; bg.height = canvas.height
    bgg.setTransform(dpr, 0, 0, dpr, 0, 0)
    bgg.fillStyle = '#0b0a1a'; bgg.fillRect(0, 0, W, H) // la nuit de la page (--night)
    bgg.font = font
    let s = 5
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
    const c0 = Math.floor(-ox / cw), r0 = Math.floor(-oy / chh)
    const nc = Math.ceil(W / cw) + 1, nr = Math.ceil(H / chh) + 1
    for (let y = r0; y < r0 + nr; y++) for (let x = c0; x < c0 + nc; x++) {
      const r = rnd()
      if (r > 0.42) continue
      bgg.globalAlpha = 0.05 + r * 0.12
      bgg.fillStyle = r < 0.03 ? '#9fb4ff' : '#8d8a99'
      bgg.fillText(r < 0.08 ? ':' : '·', ox + x * cw, oy + y * chh + fs)
    }
    bgg.globalAlpha = 1
    return true
  }
  const X = (x: number) => ox + x * cw
  const Y = (y: number) => oy + y * chh

  let aCur = 1
  const pen: Pen = {
    put(x, y, s, c, al = 1) {
      g.globalAlpha = al * Math.min(1, aCur * 1.2)
      g.fillStyle = PAL[c]
      g.fillText(s, X(x), Y(y) + fs)
    },
    w: (a) => a * a * (3 - 2 * a),
    pulse(ref, f) { pulse(ref, f) },
    lit(ref, c, al) { lit(ref, c, al) },
  }
  function pulse(ref: number, f: number) {
    const seq = S.links[ref]
    if (!seq) return
    const n = seq.length
    const head = Math.floor(f * (n - 1) + 0.5)
    g.fillStyle = PAL[HOT]
    for (let k = 0; k < 4; k++) {
      const j = head - k
      if (j < 0 || j >= n) continue
      const i = seq[j]
      g.globalAlpha = 1 - k / 4
      g.fillText(k === 0 ? '■' : S.ch[i], X(i % GW), Y((i / GW) | 0) + fs)
    }
  }
  function lit(ref: number, c: number, al: number) {
    const b = S.boxes[ref]
    g.globalAlpha = Math.max(0, Math.min(1, al))
    g.fillStyle = c === INK ? '#ffffff' : PAL[c]
    for (let k = 0; k < b.cells.length; k++) { const i = b.cells[k]; g.fillText(S.ch[i], X(i % GW), Y((i / GW) | 0) + fs) }
  }

  /** a : assemblage (0 à 1) ; live : le système vit (survol) ; t : son temps ; frame : compteur du brouillage */
  function draw(a: number, live: boolean, t: number, frame: number) {
    if (!W) return
    aCur = a
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.drawImage(bg, 0, 0, W, H)
    g.font = font
    g.textBaseline = 'alphabetic'
    // le fond des boîtes : la trame ne passe pas à travers une boîte assemblée
    g.fillStyle = '#100e18'
    g.globalAlpha = Math.min(1, a * 1.4)
    for (const b of S.boxes) g.fillRect(X(b.x) + cw / 2, Y(b.y) + chh / 2, (b.w - 1) * cw, (b.h - 1) * chh)
    const tick = frame >> 2 // le brouillage change de glyphe toutes les 4 images
    for (let c = 0; c < PAL.length; c++) {
      const list = S.byCol[c]
      if (!list.length) continue
      g.fillStyle = PAL[c]
      for (let k = 0; k < list.length; k++) {
        const i = list[k]
        const u = Math.min(1, Math.max(0, (a * 1.35 - S.thr[i]) / 0.35))
        if (u <= 0) continue
        const x = X(i % GW), y = Y((i / GW) | 0) + fs
        if (u < 1) { g.globalAlpha = u * 0.7; g.fillText(NOISE[(i * 7 + tick * 13 + (i >> 3)) % NOISE.length], x, y) }
        else { g.globalAlpha = 1; g.fillText(S.ch[i], x, y) }
      }
    }
    // la vie du système : impulsions et boîtes allumées au survol ; les états affichés, toujours
    const tt = live ? t % S.T : S.still
    if (a > 0.98) {
      for (const e of S.ev) {
        if (tt < e.t0 || tt >= e.t1) continue
        const f = (tt - e.t0) / (e.t1 - e.t0)
        if (e.k === 'go') { if (live) pulse(e.ref, f) }
        else if (e.k === 'lit') { if (live) lit(e.ref, e.c!, 1 - f * 0.7) }
        else {
          g.fillStyle = PAL[e.c!]
          g.globalAlpha = e.blink && live ? 0.55 + 0.45 * Math.round((tt * 2.5) % 1) : 1
          g.fillText(e.s!, X(e.x!), Y(e.y!) + fs)
        }
      }
    }
    if (S.tick) S.tick(live ? t : S.still, a, pen, live)
    // lueur : la scène réduite au quart puis rajoutée par-dessus, en lumière, très bas
    g.globalAlpha = 1
    gg.globalCompositeOperation = 'copy'
    gg.drawImage(canvas, 0, 0, glow.width, glow.height)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'lighter'
    g.globalAlpha = 0.4
    g.drawImage(glow, 0, 0, canvas.width, canvas.height)
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
  }

  return { size, resize, draw }
}

// ------------------------------------------------------------------------------------------------------------
export function initIA(sec: HTMLElement, { reduced, typo }: Opts) {
  const grid = sec.querySelector<HTMLUListElement>('#ia-grid')!
  grid.innerHTML = AI_SYSTEMS.map((s, i) => `<li class="ia-card" style="--k:${i < 2 ? i : i - 2}" tabindex="0" aria-labelledby="ia-h-${s.id}">
    <div class="ia-fig"><canvas aria-hidden="true"></canvas></div>
    <div class="ia-head"><h3 id="ia-h-${s.id}">${esc(s.k)}</h3><p class="ia-proj">${esc(s.proj)}</p></div>
    <p class="ia-txt">${esc(s.p)}</p>
    <p class="ia-num"><b>${esc(s.fig)}</b><span>${esc(s.figL)}</span></p>
    <p class="ia-src">Source : ${srcHTML(s.src)}</p>
  </li>`).join('')
  typo(grid)

  const builders = [valider, mesurer, automatiser, plafonner, construire]
  type P = { el: HTMLElement; fig: HTMLElement; view: ReturnType<typeof makeView>; vis: boolean; on: boolean; a: number; t0: number; t: number; hover: boolean }
  const panels: P[] = [...grid.querySelectorAll<HTMLElement>('.ia-card')].map((el, i) => {
    const fig = el.querySelector<HTMLElement>('.ia-fig')!
    return { el, fig, view: makeView(fig.querySelector('canvas')!, builders[i]()), vis: false, on: reduced, a: reduced ? 1 : 0, t0: 0, t: 0, hover: false }
  })

  // ---------- une image : seulement les fiches visibles qui s'assemblent ou qu'on survole ----------
  let raf = 0, last = 0, frame = 0
  const busy = (p: P) => p.vis && p.on && (p.a < 1 || p.hover)
  const loop = (now: number) => {
    raf = 0
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
    last = now
    frame++
    let more = false
    for (const p of panels) {
      if (!busy(p)) continue
      if (p.a < 1) p.a = now < p.t0 ? 0 : Math.min(1, (now - p.t0) / 1100)
      if (p.hover && p.a >= 1) p.t += dt
      p.view.draw(p.a, p.hover && p.a >= 1, p.t, frame)
      more = true
    }
    if (more) raf = requestAnimationFrame(loop); else last = 0
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop) }
  const still = (p: P) => { if (p.vis) p.view.draw(p.on ? p.a : 0, false, 0, frame) }

  // ---------- tailles : la hauteur du schéma suit la largeur de la fiche ----------
  const fit = () => {
    for (const p of panels) p.fig.style.height = p.view.size(p.fig.clientWidth).h + 'px'
    for (const p of panels) { p.view.resize(); still(p) }
  }
  let fitQueued = 0
  new ResizeObserver(() => { if (!fitQueued) fitQueued = requestAnimationFrame(() => { fitQueued = 0; fit() }) }).observe(grid)
  document.fonts.load('11px "Departure Mono"').catch(() => null).then(fit)

  // ---------- entrée : chaque fiche se montre une fois, son schéma s'assemble ----------
  const io = new IntersectionObserver((ens) => {
    for (const en of ens) {
      const p = panels.find((q) => q.el === en.target)
      if (!p) continue
      p.vis = en.isIntersecting
      if (p.vis && !p.on && en.intersectionRatio >= 0.15) {
        p.on = true
        p.el.classList.add('in')
        p.t0 = performance.now() + 260 + Number(p.el.style.getPropertyValue('--k')) * 110
      }
      if (p.vis) { still(p); kick() }
    }
  }, { threshold: [0, 0.15] })
  panels.forEach((p) => {
    if (reduced) p.el.classList.add('in')
    io.observe(p.el)
    if (reduced) return
    // au survol ou au focus, le système vit ; il repart du début à chaque fois
    const start = () => { if (p.hover) return; p.hover = true; p.t = 0; kick() }
    const stop = () => { if (!p.hover || p.el.matches(':hover') || p.el.contains(document.activeElement)) return; p.hover = false; still(p) }
    p.el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') start() })
    p.el.addEventListener('pointerleave', () => requestAnimationFrame(stop))
    p.el.addEventListener('focusin', start)
    p.el.addEventListener('focusout', () => requestAnimationFrame(stop))
  })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = 0; kick() } })
}
