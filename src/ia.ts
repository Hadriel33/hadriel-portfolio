// Section #ia : comment Hadriel construit et encadre l'IA, en cinq systèmes réels (AI_SYSTEMS, content.ts).
// À gauche, une fenêtre de jeu collée à l'écran : chaque système y est dessiné en glyphes sur une grille de 44 × 24
// cases (boîtes en traits, liens, l'humain en double trait lime, l'IA dans le vert du serpent, les outils en bleu de
// lune, l'attente en ambre de lanterne : les couleurs des matières du voyage). À droite, les fiches défilent ; la plus
// proche du centre choisit le système affiché.
// Le défilement pilote l'assemblage : en arrivant sur une fiche, les caractères brouillés se fixent un à un, en
// partant de l'endroit où lit l'œil. Entre deux fiches, la fenêtre n'est jamais vide : le système précédent reste,
// figé et assombri, pendant que le suivant se forme par-dessus, puis s'efface. Le temps ne sert qu'à la vie du
// système : des impulsions parcourent les liens, l'humain valide, le compteur monte.
// Sobriété : un seul canvas 2D, une boucle suspendue hors écran, rien n'est alloué par image (grilles construites une
// fois, glyphes et couleurs pris dans des tables). Lueur : la scène réduite puis agrandie en mode « lighter ».
// Mouvement réduit : pas de brouillage ni d'impulsions qui courent ; chaque système s'affiche entier, dessiné au
// défilement seulement.
import { AI_SYSTEMS, AI_STACK } from './content'
import { esc } from './charts'
import './ia.css'

type Opts = { reduced: boolean; typo: (n: Node) => void }

const GW = 44, GH = 24, N = GW * GH
// couleurs : cadre, encre, gris, lien, outil, humain, signal, attente, IA
const BOX = 0, INK = 1, DIM = 2, LINK = 3, TOOL = 4, HUMAN = 5, HOT = 6, WAIT = 7, AI = 8
// outil : bleu de lune ; humain : lime de la lame ; signal : magenta de la cape ; attente : ambre de la lanterne ;
// IA : vert du serpent
const PAL = ['#b9b5c3', '#f2efe8', '#8d8a99', '#625c78', '#9fb4ff', '#d9ef3a', '#ff2bd6', '#ffb347', '#59c96b']
const NOISE = [...'·:-=+*%#░▒<>/\\|_~^01xo']
const SINGLE: Record<number, string> = { 1: '│', 2: '│', 3: '│', 4: '─', 8: '─', 12: '─', 10: '┌', 6: '┐', 9: '└', 5: '┘', 11: '├', 7: '┤', 14: '┬', 13: '┴', 15: '┼' }
const DOUBLE: Record<number, string> = { 3: '║', 12: '═', 10: '╔', 6: '╗', 9: '╚', 5: '╝' }
const U = 1, D = 2, L = 4, R = 8

// ------------------------------------------------------------------------------------------------------------
// Une planche : la grille d'un système, construite une fois
// ------------------------------------------------------------------------------------------------------------
type Ev = { k: 'go' | 'lit' | 'txt'; ref: number; t0: number; t1: number; rev?: boolean; c?: number; s?: string; x?: number; y?: number; blink?: boolean }
class Sheet {
  ch: string[] = new Array<string>(N).fill('')
  col = new Uint8Array(N)
  m = new Uint8Array(N)
  dm = new Uint8Array(N)
  lc = new Uint8Array(N)
  links: Int16Array[] = []
  boxes: { x: number; y: number; w: number; h: number; c: number; cells: Int16Array }[] = []
  ev: Ev[] = []
  T = 8
  // cellules non vides, rangées par couleur (un seul fillStyle par couleur et par image)
  byCol: Int16Array[] = []
  thr = new Float32Array(N)
  minX = GW; minY = GH; maxX = 0; maxY = 0
  tick?: (t: number, a: number, pen: Pen) => void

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
    this.boxes.push({ x, y, w, h, c, cells: Int16Array.from(cells) })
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
  go(ref: number, t0: number, t1: number, rev = false) { this.ev.push({ k: 'go', ref, t0, t1, rev }) }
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
      lists[this.col[i]].push(i)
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

type Pen = {
  put: (x: number, y: number, s: string, c: number, al?: number) => void
  w: (a: number) => number
  pulse: (ref: number, f: number) => void
  lit: (ref: number, c: number, al: number) => void
}

// ------------------------------------------------------------------------------------------------------------
// Les cinq systèmes (coordonnées dans la grille de 44 × 24)
// ------------------------------------------------------------------------------------------------------------
function valider() {
  const S = new Sheet()
  S.T = 9
  S.box(1, 0, 15, 4); S.text(3, 1, 'Comptes'); S.text(3, 2, 'clients', DIM)
  const B = S.box(1, 6, 15, 5, AI); S.text(3, 7, 'Agent Écho'); S.text(3, 8, '9 outils', DIM)
  const t1 = S.box(25, 1, 19, 3, TOOL); S.text(27, 2, 'score de risque')
  const t2 = S.box(25, 5, 19, 3, TOOL); S.text(27, 6, 'temps forts')
  const t3 = S.box(25, 9, 19, 3, TOOL); S.text(27, 10, 'HubSpot')
  const C = S.box(1, 15, 15, 4); S.text(3, 16, 'Brouillon'); S.text(3, 17, 'de relance', DIM)
  const G = S.box(19, 14, 14, 6, HUMAN, true); S.text(21, 15, 'Commercial')
  const E = S.box(36, 15, 8, 4); S.text(38, 16, 'Envoi')
  const l0 = S.path([8, 3, 8, 6])
  const l1 = S.path([15, 8, 20, 8, 20, 2, 25, 2])
  const l2 = S.path([15, 8, 20, 8, 20, 6, 25, 6])
  const l3 = S.path([15, 8, 20, 8, 20, 10, 25, 10])
  const l4 = S.path([8, 10, 8, 15])
  const l5 = S.path([15, 16, 19, 16])
  const l6 = S.path([32, 16, 36, 16])
  S.go(l0, 0, 0.8)
  S.lit(B, 0.8, 4.2, AI)
  S.go(l1, 0.9, 1.5); S.lit(t1, 1.5, 1.9, TOOL); S.go(l1, 1.9, 2.4, true)
  S.go(l2, 1.7, 2.3); S.lit(t2, 2.3, 2.7, TOOL); S.go(l2, 2.7, 3.2, true)
  S.go(l3, 2.5, 3.1); S.lit(t3, 3.1, 3.5, TOOL); S.go(l3, 3.5, 4.0, true)
  S.go(l4, 4.1, 4.8); S.lit(C, 4.8, 5.4, INK)
  S.go(l5, 5.0, 5.6)
  S.say(21, 17, 'à valider', 5.6, 7.3, WAIT, true)
  S.lit(G, 7.3, 8.2, HUMAN)
  S.say(21, 17, 'validé', 7.3, 9, HUMAN)
  S.say(21, 17, 'en attente', 0, 5.6, DIM)
  S.go(l6, 7.5, 8.2); S.lit(E, 8.2, 8.9, HUMAN)
  return S.done(11)
}

const PASSES = [93, 93, 90, 77, 90, 97, 93, 93, 93, 93, 93]
const VERS = ['3.1', '4', '11', '12', '13', '14', '15', '16', '17', '18', '19']
function mesurer() {
  const S = new Sheet()
  S.T = 6.6
  S.text(0, 0, 'Écho, jeu de test séparé', DIM)
  const row = (v: number) => 2 + ((100 - v) / 40) * 12
  S.text(0, 2, '100 %', DIM); S.text(1, 5, '90 %', DIM); S.text(1, 8, '80 %', DIM); S.text(1, 11, '70 %', DIM)
  S.path([6, 2, 6, 14, 43, 14])
  for (let x = 8; x < 40; x += 2) S.text(x, Math.round(row(93)), '┄', LINK)
  S.text(40, Math.round(row(93)), '93 %', HUMAN)
  // trois repères seulement : la première version, la régression, la dernière
  ;[0, 3, 10].forEach((i) => S.text(8 + i * 3 - 1, 15, 'v' + VERS[i], i === 3 ? HOT : DIM))
  S.text(0, 17, 'Post-it campus', DIM)
  const bars = [['tri, mots-clés', 73, DIM], ['tri, IA', 97, HUMAN], ['modération', 94, HUMAN]] as const
  bars.forEach(([k], j) => S.text(0, 19 + j * 2, k, INK))
  S.done(23)
  // barres : elles poussent avec l'assemblage ; l'examen passe d'une version à l'autre
  const BW = 20
  S.tick = (t, a, pen) => {
    const cur = Math.floor((t / S.T) * 11) % 11
    PASSES.forEach((v, i) => {
      const x = 8 + i * 3
      const h = ((v - 60) / 40) * 12 * pen.w(a)
      const full = Math.floor(h), half = h - full >= 0.5
      // les versions en gris clair ; celle qui passe l'examen, en lime ; la régression, en magenta
      const c = v < 85 ? HOT : i === cur ? HUMAN : BOX
      const al = i === cur || c === HOT ? 1 : 0.6
      for (let r = 0; r < full; r++) pen.put(x, 13 - r, r === full - 1 && !half ? '██' : '▓▓', c, al)
      if (half) pen.put(x, 13 - full, '▄▄', c, al)
      if (i === cur && a > 0.9) pen.put(v < 85 ? x - 1 : x, 12 - full, v < 85 ? '77 %' : String(v), c)
    })
    bars.forEach(([, v, c], j) => {
      const n = (v / 100) * BW * pen.w(a)
      for (let k = 0; k < BW; k++) pen.put(16 + k, 19 + j * 2, k < n ? '▓' : '░', k < n ? (c === HUMAN ? BOX : c) : LINK, k < n ? (c === HUMAN ? 0.66 : 0.85) : 0.5)
      if (a > 0.6) pen.put(38, 19 + j * 2, `${v} %`, c === DIM ? INK : c)
    })
  }
  return S
}

function automatiser() {
  const S = new Sheet()
  S.T = 7.5
  S.box(0, 0, 14, 4); S.text(2, 1, 'Cockpit'); S.text(2, 2, 'un clic', DIM)
  const F = S.box(15, 0, 14, 4, TOOL); S.text(17, 1, 'Fonction'); S.text(17, 2, 'Vercel', DIM)
  const Rt = S.box(30, 0, 14, 4, AI); S.text(32, 1, 'Routine'); S.text(32, 2, 'Claude', DIM)
  const Sk = S.box(30, 7, 14, 4, AI); S.text(32, 8, 'Skill'); S.text(32, 9, 'versionné', DIM)
  const Fi = S.box(15, 7, 14, 4); S.text(17, 8, 'Fichier'); S.text(17, 9, 'enregistré', DIM)
  const DG = S.box(0, 7, 14, 4, HUMAN, true); S.text(2, 8, 'Le DG'); S.text(2, 9, 'lundi', DIM)
  const l0 = S.path([13, 2, 15, 2]), l1 = S.path([28, 2, 30, 2]), l2 = S.path([37, 3, 37, 7])
  const l3 = S.path([30, 9, 28, 9]), l4 = S.path([15, 9, 13, 9])
  S.text(0, 14, '12 Skills, rangés par métier', INK)
  S.text(0, 16, 'data', DIM); S.text(0, 18, 'SEO', DIM); S.text(0, 20, 'B2B', DIM)
  S.go(l0, 0, 0.6); S.lit(F, 0.6, 1.2, TOOL)
  S.go(l1, 1.1, 1.7); S.lit(Rt, 1.7, 3.0, AI)
  S.go(l2, 2.0, 2.7); S.lit(Sk, 2.7, 3.9, AI)
  S.go(l3, 3.8, 4.5); S.lit(Fi, 4.5, 5.2, INK)
  S.go(l4, 5.1, 5.8); S.lit(DG, 5.8, 7.2, HUMAN)
  S.say(2, 9, 'le lit', 5.8, 7.4, HUMAN)
  S.done(37)
  const SHELF: [number, number][] = []
  for (let j = 0; j < 6; j++) SHELF.push([10 + j * 3, 16])
  for (let j = 0; j < 3; j++) SHELF.push([10 + j * 3, 18])
  for (let j = 0; j < 3; j++) SHELF.push([10 + j * 3, 20])
  S.tick = (t, a, pen) => {
    const cyc = Math.floor(t / S.T), ph = t % S.T
    const on = (cyc * 5 + 3) % 12
    const shown = Math.floor(pen.w(a) * 12.99)
    SHELF.forEach(([x, y], k) => {
      if (k >= shown) return
      const lit = k === on && ph > 2.4 && ph < 4.2
      pen.put(x, y, lit ? '[■]' : '[ ]', lit ? HOT : AI, lit ? 1 : 0.75)
    })
  }
  return S
}

function plafonner() {
  const S = new Sheet()
  S.T = 3.4
  S.box(0, 0, 16, 3); S.text(2, 1, 'Villageois')
  S.box(0, 6, 18, 3, WAIT); S.text(2, 7, '◊ IA activée ?', INK)
  const Ha = S.box(24, 0, 20, 4, AI); S.text(26, 1, 'Claude Haiku'); S.text(26, 2, 'lettres du jour', DIM)
  const So = S.box(24, 5, 20, 4, AI); S.text(26, 6, 'Claude Sonnet'); S.text(26, 7, 'parle au joueur', DIM)
  const Re = S.box(0, 13, 20, 3); S.text(2, 14, 'Répliques écrites')
  const l0 = S.path([8, 2, 8, 6])
  const l1 = S.path([17, 7, 21, 7, 21, 2, 24, 2])
  const l2 = S.path([17, 7, 24, 7])
  const l3 = S.path([8, 8, 8, 13])
  S.text(18, 6, 'oui', DIM); S.text(9, 10, 'non', DIM)
  S.text(24, 11, 'dépense de l’heure', DIM)
  S.text(24, 15, 'plafond 0,50 $', INK); S.text(24, 16, 'et 3 $ par jour', DIM)
  S.text(0, 19, 'personne en ligne : aucun appel', DIM)
  S.done(53)
  // un appel par cycle : Haiku, Sonnet, ou les répliques écrites ; la dépense monte jusqu'au plafond puis repart
  const PLAN = [1, 2, 1, 0, 2, 1, 2, 0, 1, 2]
  const COST = [0, 0.09, 0.2]
  const links = [l3, l1, l2], boxes = [Re, Ha, So], cols = [INK, AI, AI]
  S.tick = (t, a, pen) => {
    const cyc = Math.floor(t / S.T), ph = (t % S.T) / S.T
    const k = cyc % PLAN.length, who = PLAN[k]
    let spent = 0
    for (let j = 0; j <= k; j++) spent += COST[PLAN[j]] * (j < k || ph > 0.75 ? 1 : 0)
    spent = Math.min(1, spent)
    if (a > 0.95) {
      if (ph < 0.3) pen.pulse(0, ph / 0.3)
      else if (ph < 0.7) pen.pulse(links[who], (ph - 0.3) / 0.4)
      else pen.lit(boxes[who], cols[who], 1 - (ph - 0.7) / 0.3)
    }
    const n = spent * 20 * pen.w(a)
    for (let j = 0; j < 20; j++) pen.put(24 + j, 13, j < n ? '█' : '░', j < n ? (spent >= 0.99 ? WAIT : HUMAN) : LINK, j < n ? 0.9 : 0.5)
    if (spent >= 0.99 && a > 0.9) pen.put(24, 12, 'plafond atteint', WAIT, 0.5 + 0.5 * Math.round((t * 3) % 1))
  }
  return S
}

// le graphe de commits : un motif qui se répète et descend, le plus récent en haut
const GRAPH = [
  '■        ', '│        ', '├──╮     ', '│  ■     ', '■  │     ', '│  ■     ', '├──╯     ', '■        ',
  '│        ', '├──╮     ', '│  ├──╮  ', '│  │  ■  ', '■  ■  │  ', '│  ├──╯  ', '│  ■     ', '├──╯     ',
]
const DIG: Record<string, string[]> = {
  '2': ['███', '  █', '███', '█  ', '███'],
  '9': ['███', '█ █', '███', '  █', '███'],
}
function construire() {
  const S = new Sheet()
  S.T = 10
  S.text(16, 6, 'commits sur Padel Snipe', DIM)
  S.text(16, 9, '≈ 10 100', INK); S.text(16, 10, 'cas de test', DIM)
  S.text(16, 12, '1 417', INK); S.text(16, 13, 'pull requests fermées', DIM)
  S.box(16, 17, 28, 4); S.text(18, 18, 'Ce site'); S.text(18, 19, 'règles et vérificateur', DIM)
  // cadre utile : le graphe occupe la colonne de gauche sur toute la hauteur
  S.text(1, 0, ' ', DIM); S.text(1, 23, ' ', DIM)
  S.done(71)
  S.minX = 1; S.minY = 0; S.maxY = 22
  S.tick = (t, a, pen) => {
    const shift = Math.floor(t * 2.2)
    const rows = Math.round(23 * pen.w(a))
    for (let r = 0; r < rows; r++) {
      const line = GRAPH[(((r - shift) % GRAPH.length) + GRAPH.length) % GRAPH.length]
      for (let k = 0; k < line.length; k++) {
        const g = line[k]
        if (g === ' ') continue
        pen.put(2 + k, r, g, g === '■' ? (r === 0 ? HUMAN : AI) : LINK, r === 0 ? 1 : 0.95 - r * 0.025)
      }
    }
    const digits = ['2', '9', '9', '2'], xs = [15, 24, 31, 38]
    const lit = pen.w(a)
    digits.forEach((d, j) => DIG[d].forEach((line, y) => { for (let k = 0; k < 3; k++) if (line[k] !== ' ' && (y + j * 2) / 13 < lit) pen.put(xs[j] + k * 2, 0 + y, '██', INK, 0.92) }))
  }
  return S
}

// ------------------------------------------------------------------------------------------------------------
// Le rendu
// ------------------------------------------------------------------------------------------------------------
function makeView(canvas: HTMLCanvasElement, sheets: Sheet[], reduced: boolean) {
  const g = canvas.getContext('2d')!
  const glow = document.createElement('canvas'), gg = glow.getContext('2d')!
  const bg = document.createElement('canvas'), bgg = bg.getContext('2d')!
  let W = 0, H = 0, dpr = 1, fs = 11, cw = 7, chh = 14, cols = 0, rows = 0, ox = 0, oy = 0
  let font = ''

  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight
    if (!W || !H) return
    dpr = Math.min(2, devicePixelRatio || 1)
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    // Departure Mono est dessinée sur une grille : un corps multiple de 5,5 px garde des cases entières
    const k = Math.max(2, Math.min(4, Math.floor(Math.min((W - 16) / (GW * 3.5), (H - 16) / (GH * 7)))))
    fs = 5.5 * k; cw = 3.5 * k; chh = 7 * k
    font = `400 ${fs}px "Departure Mono", ui-monospace, monospace`
    cols = Math.floor(W / cw); rows = Math.floor(H / chh)
    ox = Math.round((W - cols * cw) / 2); oy = Math.round((H - rows * chh) / 2)
    glow.width = Math.max(1, Math.round(W / 4)); glow.height = Math.max(1, Math.round(H / 4))
    // le sol : une trame de points, plus dense au centre
    bg.width = canvas.width; bg.height = canvas.height
    bgg.setTransform(dpr, 0, 0, dpr, 0, 0)
    bgg.fillStyle = '#07060b'; bgg.fillRect(0, 0, W, H)
    bgg.font = font; bgg.textBaseline = 'alphabetic'
    let s = 5
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const dx = (x - cols / 2) / (cols / 2), dy = (y - rows / 2) / (rows / 2)
      const f = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) * 0.8)
      const r = rnd()
      if (r > 0.55 + f * 0.25) continue
      bgg.globalAlpha = 0.07 + f * 0.13
      bgg.fillStyle = r < 0.04 ? '#9fb4ff' : '#8d8a99'
      bgg.fillText(r < 0.1 ? ':' : '·', ox + x * cw, oy + y * chh + fs)
    }
    bgg.globalAlpha = 1
  }

  // décalage de la planche dans la grille de l'écran : son cadre utile au centre
  let sx = 0, sy = 0
  const place = (S: Sheet) => {
    sx = Math.floor((cols - (S.maxX - S.minX + 1)) / 2) - S.minX
    sy = Math.floor((rows - (S.maxY - S.minY + 1)) / 2) - S.minY
  }
  const X = (x: number) => ox + (x + sx) * cw
  const Y = (y: number) => oy + (y + sy) * chh

  // la planche dessinée en ce moment (pen y écrit) et l'opacité de sa couche
  let curS = sheets[0], aCur = 0, lay = 1, frameN = 0
  // la trace : la planche d'avant redessinée d'une seule encre, grise et basse, sous la suivante
  let mono = false
  const GHOST = '#8d8a99'
  const ink = (c: number) => (mono ? GHOST : PAL[c])
  // le temps de vie de chaque planche : il avance quand elle est entière et seule, il s'arrête quand elle s'efface
  const times = new Float32Array(sheets.length)
  const shown = new Uint8Array(sheets.length)
  const pen: Pen = {
    put(x, y, s, c, al = 1) {
      g.globalAlpha = al * Math.min(1, aCur * 1.2) * lay
      g.fillStyle = ink(c)
      g.fillText(s, X(x), Y(y) + fs)
    },
    w: (a) => (reduced ? 1 : a * a * (3 - 2 * a)),
    pulse(ref, f) { pulse(curS, ref, f, false) },
    lit(ref, c, al) { lit(curS, ref, c, al) },
  }
  function pulse(S: Sheet, ref: number, f: number, rev: boolean) {
    const seq = S.links[ref]
    if (!seq) return
    const n = seq.length
    const head = Math.floor((rev ? 1 - f : f) * (n - 1) + 0.5)
    g.fillStyle = ink(HOT)
    for (let k = 0; k < 5; k++) {
      const j = rev ? head + k : head - k
      if (j < 0 || j >= n) continue
      const i = seq[j]
      g.globalAlpha = (1 - k / 5) * Math.min(1, aCur) * lay
      g.fillText(k === 0 ? '■' : S.ch[i], X(i % GW), Y((i / GW) | 0) + fs)
    }
  }
  function lit(S: Sheet, ref: number, c: number, al: number) {
    const b = S.boxes[ref]
    g.globalAlpha = Math.max(0, Math.min(1, al)) * Math.min(1, aCur) * lay
    g.fillStyle = mono ? GHOST : c === INK ? '#ffffff' : PAL[c]
    for (let k = 0; k < b.cells.length; k++) { const i = b.cells[k]; g.fillText(S.ch[i], X(i % GW), Y((i / GW) | 0) + fs) }
  }

  /** Une couche : la planche S assemblée à a, d'opacité al. live : sa vie (impulsions, états) tourne. gh : trace. */
  function layer(S: Sheet, a: number, al: number, live: boolean, time: number, gh = false) {
    curS = S; aCur = a; lay = al; mono = gh
    place(S)
    // le fond des boîtes : on ne voit pas la trame (ni la planche d'avant) à travers une boîte assemblée
    if (!gh) {
      g.fillStyle = '#0d0b14'
      g.globalAlpha = Math.min(1, a * 1.4) * Math.min(1, al * 2)
      for (const b of S.boxes) g.fillRect(X(b.x) + cw / 2, Y(b.y) + chh / 2, (b.w - 1) * cw, (b.h - 1) * chh)
    }
    const tick = (frameN >> 2) // le brouillage change de glyphe toutes les 4 images
    for (let c = 0; c < PAL.length; c++) {
      const list = S.byCol[c]
      if (!list.length) continue
      g.fillStyle = ink(c)
      for (let k = 0; k < list.length; k++) {
        const i = list[k]
        const u = Math.min(1, Math.max(0, (a * 1.35 - S.thr[i]) / 0.35))
        if (u <= 0) continue
        const x = X(i % GW), y = Y((i / GW) | 0) + fs
        if (u < 1) {
          g.globalAlpha = u * 0.7 * al
          g.fillText(NOISE[(i * 7 + tick * 13 + (i >> 3)) % NOISE.length], x, y)
        } else {
          g.globalAlpha = al
          g.fillText(S.ch[i], x, y)
        }
      }
    }
    // la vie du système : impulsions, boîtes qui s'allument, états qui changent
    const tt = reduced ? S.T * 0.62 : time % S.T
    if (a > 0.98) {
      for (const e of S.ev) {
        if (tt < e.t0 || tt >= e.t1) continue
        const f = (tt - e.t0) / (e.t1 - e.t0)
        if (e.k === 'go') { if (!reduced && live) pulse(S, e.ref, f, !!e.rev) }
        else if (e.k === 'lit') { if (live) lit(S, e.ref, e.c!, reduced ? 0.6 : 1 - f * 0.7) }
        else {
          // un texte d'état remplace le précédent : on efface sa place
          if (!gh) { g.globalAlpha = Math.min(1, al * 2); g.fillStyle = '#0d0b14'; g.fillRect(X(e.x!), Y(e.y!), 11 * cw, chh) }
          g.fillStyle = ink(e.c!)
          g.globalAlpha = (e.blink && !reduced && live ? 0.55 + 0.45 * Math.round((tt * 2.5) % 1) : 1) * al
          g.fillText(e.s!, X(e.x!), Y(e.y!) + fs)
        }
      }
    }
    if (S.tick) S.tick(reduced ? S.T * 0.62 : time, a, pen)
    mono = false
  }

  /** ga : la planche d'avant en couleur (elle s'éteint vite) ; gm : sa trace grise (elle reste jusqu'à la fin) */
  function draw(main: number, a: number, ghost: number, ga: number, gm: number) {
    if (!W) return
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.drawImage(bg, 0, 0, W, H)
    g.font = font
    g.textBaseline = 'alphabetic'
    // la planche d'avant, figée et assombrie : la fenêtre n'est jamais vide entre deux systèmes
    if (ghost >= 0 && gm > 0.01) layer(sheets[ghost], 1, gm, false, times[ghost], true)
    if (ghost >= 0 && ga > 0.01) layer(sheets[ghost], 1, ga, false, times[ghost])
    layer(sheets[main], a, 1, ghost < 0, times[main])
    // lueur : la scène réduite au quart puis rajoutée par-dessus, en lumière
    g.globalAlpha = 1
    gg.globalCompositeOperation = 'copy'
    gg.drawImage(canvas, 0, 0, glow.width, glow.height)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'lighter'
    g.globalAlpha = 0.55
    g.drawImage(glow, 0, 0, canvas.width, canvas.height)
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
  }

  return {
    resize,
    frame(main: number, a: number, ghost: number, ga: number, gm: number, dt: number) {
      a = reduced ? 1 : a
      // une planche qui sort du noir reprend son histoire au début
      for (let k = 0; k < sheets.length; k++) {
        const on = k === main ? a > 0 : k === ghost
        if (on && !shown[k]) times[k] = 0
        shown[k] = on ? 1 : 0
      }
      if (ghost < 0 && a > 0.98) times[main] += dt
      frameN++
      draw(main, a, ghost, ga, gm)
    },
  }
}

// ------------------------------------------------------------------------------------------------------------
export function initIA(sec: HTMLElement, { reduced, typo }: Opts) {
  const run = sec.querySelector<HTMLElement>('#ia-run')!
  const steps = sec.querySelector<HTMLOListElement>('#ia-steps')!
  const tabs = sec.querySelector<HTMLElement>('#ia-tabs')!
  const now = sec.querySelector<HTMLElement>('#ia-now')!
  const canvas = sec.querySelector<HTMLCanvasElement>('.ia-cv')!
  const view = sec.querySelector<HTMLElement>('.ia-view')!

  steps.innerHTML = AI_SYSTEMS.map((s, i) => `<li class="ia-step" style="--k:${i}">
    <span class="ia-anchor" id="ia-${s.id}" aria-hidden="true"></span>
    <article class="ia-card" aria-labelledby="ia-h-${s.id}">
      <p class="ia-proj"><span>${esc(s.proj)}</span><i aria-hidden="true">${esc(s.k)}</i></p>
      <h3 id="ia-h-${s.id}">${esc(s.h)}</h3>
      <p class="ia-txt">${esc(s.p)}</p>
      <dl class="ia-facts">${s.facts.map((f) => `<div><dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd></div>`).join('')}</dl>
      <p class="ia-src">Source : ${esc(s.src)}</p>
    </article>
  </li>`).join('')
  tabs.innerHTML = AI_SYSTEMS.map((s, i) => `<a href="#ia-${s.id}"${i === 0 ? ' aria-current="step"' : ''}>${esc(s.k)}</a>`).join('')
  sec.querySelector('#ai-stack')!.innerHTML = AI_STACK.map((s) => `<li>${esc(s)}</li>`).join('')
  typo(steps)
  const cards = [...steps.querySelectorAll<HTMLElement>('.ia-card')]
  const tabEls = [...tabs.querySelectorAll<HTMLAnchorElement>('a')]

  const sheets = [valider(), mesurer(), automatiser(), plafonner(), construire()]
  const vw = makeView(canvas, sheets, reduced)
  document.fonts.load('22px "Departure Mono"').catch(() => null).then(() => { vw.resize(); kick() })
  new ResizeObserver(() => { vw.resize(); kick() }).observe(canvas)

  // ---------- défilement : quelle fiche, à quel point assemblée ----------
  let active = -1, visible = false, raf = 0, last = 0
  const M = { k: 0, main: 0, a: 0, ghost: -1, ga: 0, gm: 0 } // réutilisé à chaque image
  // le point de lecture d'une fiche : son centre (bureau) ; mobile : un peu sous son haut, là où on lit le titre
  const point = (r: DOMRect, stacked: boolean) => r.top + (stacked ? Math.min(r.height / 2, 140) : r.height / 2)
  const pts = new Float32Array(cards.length)
  const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
  const measure = () => {
    const vr = view.getBoundingClientRect()
    // bureau : le centre de l'écran ; mobile (fenêtre en haut) : le haut de ce qui reste sous la fenêtre
    const stacked = vr.width > innerWidth * 0.8
    const focus = stacked ? vr.bottom + (innerHeight - vr.bottom) * 0.4 : innerHeight / 2
    let i = -1
    for (let j = 0; j < cards.length; j++) { pts[j] = point(cards[j].getBoundingClientRect(), stacked); if (pts[j] <= focus) i = j }
    const n = cards.length
    M.ghost = -1; M.ga = 0; M.gm = 0
    if (i < 0) {
      // avant la première fiche : elle s'assemble déjà pendant qu'elle monte vers le centre
      const gap = Math.max(200, pts[1] - pts[0])
      M.k = 0; M.main = 0
      M.a = Math.max(0, Math.min(1, (0.5 - (pts[0] - focus) / (gap * 2.2)) / 0.24))
    } else if (i === n - 1) {
      // la dernière fiche passée, le système reste entier jusqu'à la sortie
      M.k = M.main = n - 1; M.a = 1
    } else {
      // entre deux fiches : la suivante se forme par-dessus la précédente, qui s'assombrit puis s'efface
      const f = (focus - pts[i]) / Math.max(1, pts[i + 1] - pts[i])
      const an = Math.max(0, Math.min(1, (f - 0.3) / 0.42))
      M.k = f < 0.5 ? i : i + 1
      if (an <= 0) { M.main = i; M.a = 1 }
      else {
        M.main = i + 1; M.a = an
        M.ghost = i
        // la couleur part dès que la suivante commence, la trace grise reste jusqu'à ce qu'elle soit presque entière
        M.ga = 1 - ease((f - 0.3) / 0.12)
        M.gm = 0.3 * ease((f - 0.3) / 0.08) * (1 - ease((an - 0.7) / 0.3))
      }
    }
    if (M.ga < 0.01 && M.gm < 0.01) M.ghost = -1
    if (reduced) { M.main = M.k; M.a = 1; M.ghost = -1 }
    return M
  }
  const setActive = (k: number) => {
    if (k === active) return
    active = k
    now.textContent = AI_SYSTEMS[k].proj
    tabEls.forEach((t, i) => { if (i === k) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current') })
    cards.forEach((c, i) => c.classList.toggle('on', i === k))
    const t = tabEls[k]
    const tr = tabs.getBoundingClientRect(), r = t.getBoundingClientRect()
    if (r.left < tr.left || r.right > tr.right) tabs.scrollTo({ left: t.offsetLeft - 16, behavior: reduced ? 'auto' : 'smooth' })
  }
  // budget : au défilement, chaque image ; quand seule la vie du système bouge, 30 images par seconde suffisent
  const P = { main: -1, a: -1, ghost: -2, ga: -1, gm: -1 }
  const loop = (t: number) => {
    raf = 0
    const m = measure()
    setActive(m.k)
    const still = m.main === P.main && m.ghost === P.ghost && Math.abs(m.a - P.a) < 1e-3 && Math.abs(m.ga - P.ga) < 1e-3 && Math.abs(m.gm - P.gm) < 1e-3
    if (!still || !last || t - last > 31) {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0
      last = t
      P.main = m.main; P.a = m.a; P.ghost = m.ghost; P.ga = m.ga; P.gm = m.gm
      vw.frame(m.main, m.a, m.ghost, m.ga, m.gm, dt)
    }
    if (visible && !reduced) raf = requestAnimationFrame(loop)
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop) }
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting
    if (visible) { last = 0; kick() } else if (raf) { cancelAnimationFrame(raf); raf = 0 }
  }, { rootMargin: '100px 0px' }).observe(run)
  if (reduced) addEventListener('scroll', () => { if (visible) kick() }, { passive: true })
  document.addEventListener('visibilitychange', () => { if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0 } else if (visible) { last = 0; kick() } })
  measure()
  setActive(0)

  // le titre entre en se resserrant (.tt, main.ts) : on le déclenche sur l'en-tête, car un observateur posé sur le
  // titre lui-même ne le voit jamais (son clip-path le rend invisible pour IntersectionObserver)
  const head = sec.querySelector<HTMLElement>('.sec-head')
  if (head) new IntersectionObserver(([en], obs) => { if (en.isIntersecting) { head.querySelector('h2')?.classList.add('in'); obs.disconnect() } }, { threshold: 0.3 }).observe(head)
}
