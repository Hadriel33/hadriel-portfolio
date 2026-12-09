// Zéro en caractères : la seule source du dessin de la mascotte (demande d'Hadriel, 09/12 : « fais-le en DA code,
// comme le jeu de l'autre », c'est-à-dire en ASCII, à la manière d'Ansenjeo). mascot.ts, toolbox.ts et player.ts
// dessinent tous Zéro avec ce module, pour qu'il soit le même partout.
//
// Méthode (celle du sabre d'Ansenjeo) : le corps est un volume. Pour chaque case de la grille on calcule si elle est
// dedans, sa normale et sa lumière (lampe en haut à gauche, un reflet net). La lumière choisit le caractère (du plus
// creux au plus dense) et sa couleur (du magenta profond au blanc rosé) : chaque glyphe a sa couleur. Le bord prend un
// caractère qui suit la pente (/ \ ( ) _), éclairé côté lampe. Par-dessus : les yeux « 0 » dans leurs orbites, la
// bouche, l'antenne citron, les pieds. Au rendu : une plaque sombre derrière (Zéro reste lisible sur le papier), un
// halo doux et une petite lueur par glyphe.

export type ZeroAcc = 'none' | 'glasses' | 'racket' | 'pad' | 'pen'
export type ZeroPose = {
  blink?: boolean
  mouth?: 'flat' | 'open' | 'o' | 'smile'
  /** marche : deux images */
  step?: 0 | 1
  /** course : quatre images (0 à 3), Zéro penché vers la droite ; remplace `step` */
  run?: number
  /** regard : de -1 à 1 sur chaque axe (continu ; y vers le bas) */
  look?: [number, number]
  acc?: ZeroAcc
}
/** part : rôle de la case (les techniques de toolbox.ts s'en servent), lum : lumière de 0 à 1 */
export type ZeroPart = 'body' | 'edge' | 'eye' | 'mouth' | 'antenna' | 'foot' | 'acc'
export type Cell = { ch: string; col: string; part?: ZeroPart; lum?: number } | null

export const ZERO_COLORS = {
  deep: '#7a0d69',
  shade: '#c0189f',
  body: '#ff2bd6',
  light: '#ff8fe9',
  shine: '#fff0fb',
  eye: '#ffffff',
  mouth: '#ffd2f5',
  antenna: '#d9ef3a',
  stalk: '#a9bd22',
  acc: '#6edaff',
  plate: '#1c0619',
  plate2: '#09030a',
}

/** Colonnes et lignes de la grille. Une case fait `cell` de large et `ZERO_LH × cell` de haut. */
export const ZERO_W = 21
export const ZERO_H = 12
export const ZERO_LH = 1.6
/** Departure Mono avance de 0,636 em : la taille de police qui remplit une colonne */
const FONT_K = 1 / 0.636
/** Taille en px de Zéro pour une largeur de colonne donnée (sans le halo). */
export const zeroSize = (cell: number) => ({ w: ZERO_W * cell, h: ZERO_H * cell * ZERO_LH })

// ---------- le volume ----------
// Corps : un « bonbon » (superellipse, plus ronde en haut, plus plate en bas), colonnes 2 à 18, lignes 2 à 10.
// Unités : x en colonnes, y en lignes (une ligne est ZERO_LH fois plus haute qu'une colonne n'est large).
const CX = 10.5, CY = 6.6, A = 8.9, B_TOP = 4.75, B_BOT = 4.4, N_TOP = 2.6, N_BOT = 3.2
const ROW0 = 2, ROW1 = 10
const shapeF = (x: number, y: number) => {
  const top = y < CY
  const dx = Math.abs(x - CX) / A, dy = Math.abs(y - CY) / (top ? B_TOP : B_BOT)
  const n = top ? N_TOP : N_BOT
  return Math.pow(dx, n) + Math.pow(dy, n)
}
// lampe en haut à gauche, un peu devant (repère : x à droite, y en haut, z vers nous)
const L = (() => { const v = [-0.42, 0.58, 0.7]; const l = Math.hypot(v[0], v[1], v[2]); return v.map((k) => k / l) })()
const H = (() => { const v = [L[0], L[1], L[2] + 1]; const l = Math.hypot(v[0], v[1], v[2]); return v.map((k) => k / l) })()
const hash = (x: number, y: number) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v) }

// rampes : l'ombre en caractères ouverts, la lumière en caractères pleins
// Chaque niveau a plusieurs caractères de même densité, tirés au hasard (fixe) : une matière, pas un motif.
// Quelques 1 et quelques Z s'y glissent (pas de 0 : c'est le dessin des yeux).
const LEVELS = [
  ['=', '-', ':', '=', '+'],
  ['+', '=', '*', '+', '1'],
  ['*', '+', 'x', '*', '='],
  ['x', '*', '#', 'z', 'x'],
  ['#', 'x', '%', '#', 'Z'],
  ['%', '#', '&', '%', '8'],
  ['8', '&', '%', '@', '8'],
  ['@', '8', '@', '&', '@'],
]
const STOPS: [number, string][] = [[0, ZERO_COLORS.deep], [0.3, ZERO_COLORS.shade], [0.56, ZERO_COLORS.body], [0.8, ZERO_COLORS.light], [1, ZERO_COLORS.shine]]
function ramp(t: number) {
  t = Math.min(1, Math.max(0, t))
  for (let i = 1; i < STOPS.length; i++) {
    if (t <= STOPS[i][0]) {
      const [t0, a] = STOPS[i - 1], [t1, b] = STOPS[i]
      return mixHex(a, b, (t - t0) / (t1 - t0))
    }
  }
  return STOPS[STOPS.length - 1][1]
}
export function mixHex(a: string, b: string, k: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16)
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k)
  return '#' + ((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')
}

const EYES = [6, 12] // colonne gauche de chaque orbite
const EYE_R = 4 // ligne du haut des orbites
const MOUTH_R = 7
const MOUTH_C = 9

type Base = { ch: string; col: string; part: ZeroPart; lum: number } | null
/** La matière du corps, calculée une fois (elle ne dépend pas de la pose). */
const BODY: Base[][] = (() => {
  const g: Base[][] = []
  const inside = (c: number, r: number) => r >= ROW0 && r <= ROW1 && shapeF(c + 0.5, r + 0.5) <= 1
  for (let r = 0; r < ZERO_H; r++) {
    const row: Base[] = []
    for (let c = 0; c < ZERO_W; c++) {
      if (!inside(c, r)) { row.push(null); continue }
      const x = c + 0.5, y = r + 0.5
      const top = y < CY
      // normale du volume, comme une sphère aplatie
      const nx = (x - CX) / A, ny = -(y - CY) / (top ? B_TOP : B_BOT)
      const nz = Math.sqrt(Math.max(0.05, 1 - nx * nx * 0.8 - ny * ny * 0.8))
      const nl = Math.hypot(nx, ny, nz)
      const d = (nx * L[0] + ny * L[1] + nz * L[2]) / nl
      const spec = Math.pow(Math.max(0, (nx * H[0] + ny * H[1] + nz * H[2]) / nl), 22)
      const lum = Math.min(1, Math.max(0, d) * 0.7 + 0.22 + spec * 0.55)
      const edgeL = !inside(c - 1, r), edgeR = !inside(c + 1, r), edgeT = !inside(c, r - 1), edgeB = !inside(c, r + 1)
      if (edgeL || edgeR || edgeT || edgeB) {
        // le bord suit la pente réelle de la silhouette (gradient, en espace réel) ; plus clair côté lampe
        const n = top ? N_TOP : N_BOT, bb = top ? B_TOP : B_BOT
        const ax = Math.abs(x - CX) / A, ay = Math.abs(y - CY) / bb
        const gx = Math.sign(x - CX) * Math.pow(ax, n - 1) / A
        const gy = -Math.sign(y - CY) * Math.pow(ay, n - 1) / bb / ZERO_LH
        const ang = Math.atan2(gy, gx) * 180 / Math.PI
        let ch: string
        if (ang > 62 && ang < 118) ch = r === ROW0 ? '_' : '-'
        else if (ang >= 22 && ang <= 62) ch = '\\'
        else if (ang >= 118 && ang <= 158) ch = '/'
        else if (ang > -28 && ang < 22) ch = ')'
        else if (ang > 158 || ang < -152) ch = '('
        else if (ang <= -28 && ang >= -70) ch = '/'
        else if (ang <= -110 && ang >= -152) ch = '\\'
        else ch = '_'
        // le dessus : une ligne posée au-dessus du dôme se lit mieux en « _ » sur la ligne du haut
        if (edgeT && !edgeL && !edgeR && r > ROW0) ch = ch === '-' ? '-' : ch
        const rim = Math.max(0, -gx * A * 0.5 + gy * bb * ZERO_LH * 0.85)
        const t = Math.min(1, 0.32 + rim * 0.62)
        row.push({ ch, col: ramp(t), part: 'edge', lum: t })
        continue
      }
      // un léger grain : le caractère et sa couleur bougent un peu d'une case à l'autre, comme une vraie matière
      const j = hash(c, r), j2 = hash(c + 31, r + 7)
      // le visage reste calme : autour des yeux et de la bouche, la matière est moins dense et un peu plus sombre
      const band = (v: number, a: number, b: number, soft: number) => Math.min(1, Math.max(0, Math.min(v - a, b - v) / soft + 1))
      const face = Math.max(band(y, EYE_R, EYE_R + 2, 0.9) * band(x, EYES[0] - 0.5, EYES[1] + 3.5, 1.2), band(y, MOUTH_R, MOUTH_R + 1, 0.8) * band(x, MOUTH_C - 0.5, MOUTH_C + 3.5, 1.2))
      const lv = Math.min(LEVELS.length - 1, Math.max(0, Math.round(lum * (LEVELS.length - 0.6) - 1.2 + (j - 0.5) * 1.1 - face * 3.4)))
      const set = LEVELS[lv]
      row.push({ ch: set[Math.floor(j2 * set.length)], col: ramp(lum * (1 - face * 0.34) + (j - 0.5) * 0.07), part: 'body', lum: lum * (1 - face * 0.3) })
    }
    g.push(row)
  }
  return g
})()

// ---------- le visage ----------
// Orbites de 3 × 2 cases ; la pupille « 0 » s'y promène selon le regard. Au rendu, elle glisse en continu.
const LEAN_ROWS = [2, 3, 4, 5]
/** taille du grand « 0 » des yeux, par rapport aux autres glyphes */
const EYE_K = 1.75

/** La pupille dans l'orbite : position en cases (fractionnaire), de 0 à 2 en x et de 0 à 1 en y. */
function pupil(look: [number, number] = [0, 0]): [number, number] {
  const lx = Math.max(-1, Math.min(1, look[0])), ly = Math.max(-1, Math.min(1, look[1]))
  return [1 + lx, 0.5 + ly * 0.5]
}

/** La grille de cellules de Zéro pour une pose donnée. */
export function zeroGrid(p: ZeroPose = {}): Cell[][] {
  const C = ZERO_COLORS
  const running = p.run != null
  const look: [number, number] = running ? [1, 0] : p.look ?? [0, 0]
  const g: Cell[][] = BODY.map((row) => row.map((k) => (k ? { ...k } : null)))
  // course : le haut du corps penche vers l'avant (une colonne), comme un coureur
  if (running) for (const r of LEAN_ROWS) { g[r].pop(); g[r].unshift(null) }
  const lean = running ? 1 : 0
  const put = (r: number, c: number, cell: Cell) => { if (r >= 0 && r < ZERO_H && c >= 0 && c < ZERO_W) g[r][c] = cell }

  // antenne citron : une boule et sa tige (elle traîne en arrière quand il court)
  if (running) {
    put(0, 8, { ch: '@', col: C.antenna, part: 'antenna', lum: 1 })
    put(1, 9, { ch: '\\', col: C.stalk, part: 'antenna', lum: 0.6 })
  } else {
    put(0, 10, { ch: '@', col: C.antenna, part: 'antenna', lum: 1 })
    put(1, 10, { ch: '|', col: C.stalk, part: 'antenna', lum: 0.6 })
  }

  // orbites vides (la plaque sombre derrière les rend noires) et pupilles
  const [px, py] = pupil(look)
  for (const ex of EYES) {
    const x0 = ex + lean
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) put(EYE_R + j, x0 + i, null)
    if (p.blink) {
      for (let i = 0; i < 3; i++) put(EYE_R + 1, x0 + i, { ch: '-', col: C.eye, part: 'eye', lum: 1 })
    } else {
      put(EYE_R + Math.round(py), x0 + Math.round(px), { ch: '0', col: C.eye, part: 'eye', lum: 1 })
    }
  }

  // bouche
  const m = p.mouth ?? (running ? 'open' : 'flat')
  const mc = (ch: string): Cell => ({ ch, col: C.mouth, part: 'mouth', lum: 0.95 })
  for (let i = 0; i < 3; i++) put(MOUTH_R, MOUTH_C + i, null)
  if (m === 'flat') { put(MOUTH_R, MOUTH_C, mc('_')); put(MOUTH_R, MOUTH_C + 1, mc('_')); put(MOUTH_R, MOUTH_C + 2, mc('_')) }
  else if (m === 'smile') { put(MOUTH_R, MOUTH_C, mc('\\')); put(MOUTH_R, MOUTH_C + 1, mc('_')); put(MOUTH_R, MOUTH_C + 2, mc('/')) }
  else if (m === 'open') { put(MOUTH_R, MOUTH_C, mc('(')); put(MOUTH_R, MOUTH_C + 1, mc('o')); put(MOUTH_R, MOUTH_C + 2, mc(')')) }
  else put(MOUTH_R, MOUTH_C + 1, mc('O'))

  // pieds
  const FR = ZERO_H - 1
  const foot = (c: number, ch: string) => put(FR, c, { ch, col: C.shade, part: 'foot', lum: 0.45 })
  if (running) {
    const f = ((p.run! % 4) + 4) % 4
    // quatre images : grande foulée, jambes groupées, foulée inverse, groupées (le corps monte quand elles se groupent)
    if (f === 0) { foot(4, '_'); foot(5, '/'); foot(15, '\\'); foot(16, '_') }
    else if (f === 1) { foot(8, '/'); foot(9, '_'); foot(11, '|'); foot(12, '_') }
    else if (f === 2) { foot(5, '_'); foot(6, '\\'); foot(14, '/'); foot(15, '_') }
    else { foot(8, '_'); foot(9, '|'); foot(11, '_'); foot(12, '\\') }
  } else if (p.step === 1) {
    foot(6, '('); foot(7, '_'); foot(13, '_'); foot(14, ')')
  } else {
    foot(5, '('); foot(6, '_'); foot(7, '_'); foot(13, '_'); foot(14, '_'); foot(15, ')')
  }

  // accessoires
  const a = (r: number, c: number, ch: string, col = C.acc) => put(r, c, { ch, col, part: 'acc', lum: 0.9 })
  const paper = '#efe6d2'
  switch (p.acc) {
    case 'glasses': {
      const l = EYES[0] + lean, rr = EYES[1] + lean
      for (const j of [0, 1]) { a(EYE_R + j, l - 1, '['); a(EYE_R + j, l + 3, ']'); a(EYE_R + j, rr - 1, '['); a(EYE_R + j, rr + 3, ']') }
      a(EYE_R, l + 4, '-')
      break
    }
    case 'racket':
      // une raquette de padel tenue à droite : le tamis percé, le manche jaune
      a(2, 18, '.', paper); a(2, 19, '-', paper); a(2, 20, '.', paper)
      a(3, 18, '(', paper); a(3, 19, ':', C.acc); a(3, 20, ')', paper)
      a(4, 18, '(', paper); a(4, 19, ':', C.acc); a(4, 20, ')', paper)
      a(5, 18, "'", paper); a(5, 19, '-', paper); a(5, 20, "'", paper)
      a(6, 19, '|', '#ffb800'); a(7, 19, '|', '#ffb800')
      break
    case 'pen':
      a(3, 19, '^', paper); a(4, 19, '|', '#ff5a36'); a(5, 19, '|', '#ff5a36'); a(6, 19, '|', '#ff5a36'); a(7, 19, 'v', '#6edaff')
      break
    case 'pad':
      // une manette tenue devant le ventre
      a(8, 7, '['); a(8, 8, '+', '#fff200'); a(8, 9, '='); a(8, 10, '='); a(8, 11, 'o', '#ff5a36'); a(8, 12, 'o', '#d9ef3a'); a(8, 13, ']')
      break
  }
  return g
}

/** Décalage vertical de la course, en lignes (le corps monte quand les jambes se groupent). */
export const RUN_BOB = [0, -0.3, 0, -0.3]

/** Le contour du corps (superellipse) en px, pour la plaque et les ombres. */
export function zeroBodyPath(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, lean = 0, grow = 0) {
  const lh = cell * ZERO_LH
  ctx.beginPath()
  const steps = 56
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2
    const ct = Math.cos(t), st = Math.sin(t)
    const top = st < 0
    const n = top ? N_TOP : N_BOT
    const ex = Math.sign(ct) * Math.pow(Math.abs(ct), 2 / n), ey = Math.sign(st) * Math.pow(Math.abs(st), 2 / n)
    const px = x + (CX + ex * (A + grow)) * cell + (top ? lean * cell * Math.min(1, -ey * 1.4) : 0)
    const py = y + (CY + ey * ((top ? B_TOP : B_BOT) + grow / ZERO_LH)) * lh
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py)
  }
  ctx.closePath()
}

/**
 * Dessine Zéro dans un canvas 2D : (x, y) coin haut gauche de la grille, `cell` largeur d'une colonne en px
 * (hauteur de ligne : ZERO_LH × cell, taille totale : zeroSize(cell)). La police Departure Mono doit être chargée.
 * glow : plaque sombre, halo et lueur des glyphes. Les pupilles glissent en continu selon pose.look.
 */
export function drawZero(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, pose: ZeroPose = {}, glow = true) {
  const g = zeroGrid(pose)
  const lh = cell * ZERO_LH
  const fs = cell * FONT_K
  const C = ZERO_COLORS
  const running = pose.run != null
  y += running ? RUN_BOB[((pose.run! % 4) + 4) % 4] * lh : 0
  ctx.save()
  if (glow) {
    // halo : une lueur large et douce, plus claire côté lampe
    const hx = x + CX * cell, hy = y + CY * lh, R = A * cell * 1.85
    const grd = ctx.createRadialGradient(hx - cell * 2, hy - lh, cell, hx, hy, R)
    grd.addColorStop(0, 'rgba(255, 120, 228, .26)')
    grd.addColorStop(0.5, 'rgba(255, 43, 214, .09)')
    grd.addColorStop(1, 'rgba(255, 43, 214, 0)')
    ctx.fillStyle = grd
    ctx.fillRect(hx - R, hy - R, R * 2, R * 2)
    // plaque sombre sous le corps, modelée par la lampe : le volume se lit même entre les glyphes,
    // et les orbites et la bouche restent noires, même sur le papier
    zeroBodyPath(ctx, x, y, cell, running ? 1 : 0, 0.15)
    const pg = ctx.createRadialGradient(hx - A * cell * 0.4, hy - lh * 2.2, cell, hx, hy, A * cell * 1.2)
    pg.addColorStop(0, C.plate)
    pg.addColorStop(1, C.plate2)
    ctx.fillStyle = pg
    ctx.fill()
  }
  const font = `${fs.toFixed(2)}px "Departure Mono", ui-monospace, monospace`
  ctx.font = font
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  // la ligne de base qui centre un caractère (hauteur d'œil 0,73 em) dans sa case
  const base = (lh + fs * 0.73) / 2
  const [ppx, ppy] = pupil(running ? [1, 0] : pose.look)
  const lean = running ? 1 : 0
  for (let r = 0; r < g.length; r++) {
    for (let c = 0; c < g[r].length; c++) {
      const k = g[r][c]
      if (!k) continue
      const gx = x + c * cell
      // le trait du dessus descend contre le dôme (sinon il flotte comme un couvercle)
      const gy = y + r * lh + (r === ROW0 && k.part === 'edge' && k.ch === '_' ? lh * 0.3 : 0)
      // l'œil : un grand « 0 » (deux lignes de haut) qui glisse en continu dans son orbite ; la grille, elle, le
      // place à la case près. C'est le seul glyphe agrandi : on lit le regard à toutes les tailles.
      if (k.part === 'eye' && !pose.blink) {
        const ex = c < 10 + lean ? EYES[0] : EYES[1]
        const ox = x + (ex + lean + 0.5 + ppx * 0.5 + 0.5) * cell, oy = y + (EYE_R + 1) * lh + (ppy - 0.5) * lh * 0.42
        ctx.font = `${(fs * EYE_K).toFixed(2)}px "Departure Mono", ui-monospace, monospace`
        ctx.textAlign = 'center'
        ctx.fillStyle = k.col
        if (glow) { ctx.shadowColor = '#ffc4f3'; ctx.shadowBlur = cell * 1.8 }
        ctx.fillText('0', ox, oy + fs * EYE_K * 0.365)
        ctx.font = font
        ctx.textAlign = 'left'
        continue
      }
      ctx.fillStyle = k.col
      if (glow) {
        const bright = k.part === 'eye' || k.part === 'antenna' || (k.lum ?? 0) > 0.78
        ctx.shadowColor = k.part === 'antenna' ? C.antenna : k.part === 'eye' ? '#ffc4f3' : k.col
        ctx.shadowBlur = bright ? cell * 1.5 : cell * 0.6
      }
      ctx.fillText(k.ch, gx, gy + base)
    }
  }
  ctx.restore()
}

/** Version texte (pour un <pre> ou un export) : une ligne par rangée. */
export function zeroText(pose: ZeroPose = {}) {
  return zeroGrid(pose).map((r) => r.map((k) => k?.ch ?? ' ').join('')).join('\n')
}
