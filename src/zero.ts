// Zéro en caractères : la seule source du dessin de la mascotte (demande d'Hadriel, 09/12 : « fais-le en DA code,
// comme le jeu de l'autre », c'est-à-dire en ASCII, à la manière d'Ansenjeo). Chaque cellule est un glyphe
// Departure Mono avec sa couleur ; le rendu ajoute un halo. mascot.ts, toolbox.ts et player.ts dessinent tous
// Zéro avec ce module, pour qu'il soit le même partout.

export type ZeroAcc = 'none' | 'glasses' | 'racket' | 'pad' | 'pen'
export type ZeroPose = {
  blink?: boolean
  mouth?: 'flat' | 'open' | 'o'
  step?: 0 | 1
  /** regard : -1, 0 ou 1 sur chaque axe */
  look?: [number, number]
  acc?: ZeroAcc
}
export type Cell = { ch: string; col: string } | null

export const ZERO_COLORS = {
  body: '#ff2bd6',
  light: '#ffb3f1',
  shade: '#b5139c',
  edge: '#ff7ae6',
  eye: '#ffffff',
  pupil: '#07060b',
  antenna: '#d9ef3a',
  mouth: '#ffffff',
  acc: '#6edaff',
}

// Silhouette sur 12 colonnes × 9 lignes de caractères (un caractère Departure Mono fait environ 1 × 2 en
// proportion, d'où une grille plus large que haute). Lettres : A antenne, a tige, e bord, M corps, L lumière,
// S ombre, f pied. Les yeux et la bouche sont posés par-dessus.
const SHAPE = [
  '     A      ',
  '     a      ',
  '  eeeeeeee  ',
  ' eLLMMMMMMe ',
  'eLMMMMMMMMMe',
  'eMMMMMMMMMMe',
  'eSMMMMMMMMSe',
  ' eSSSSSSSSe ',
  '  ff    ff  ',
]

// glyphes de remplissage : du plus dense au plus clair, choisis par une trame fixe pour un grain régulier
const FILL = { M: ['@', '#', '@', '%'], L: ['%', '*', '+', '*'], S: ['=', '#', '=', '+'] }
const hash = (x: number, y: number) => ((x * 73856093) ^ (y * 19349663)) >>> 0

export const ZERO_W = 12
export const ZERO_H = 9

/** La grille de cellules de Zéro pour une pose donnée. */
export function zeroGrid(p: ZeroPose = {}): Cell[][] {
  const C = ZERO_COLORS
  const g: Cell[][] = SHAPE.map((row, y) => [...row].map((c, x) => {
    switch (c) {
      case 'A': return { ch: '*', col: C.antenna }
      case 'a': return { ch: '|', col: C.antenna }
      case 'e': {
        const left = x < ZERO_W / 2
        if (y === 2) return { ch: x === 2 ? '.' : x === 9 ? '.' : '-', col: C.edge }
        if (y === 7) return { ch: left ? '\\' : '/', col: C.edge }
        if (y === 3) return { ch: left ? '/' : '\\', col: C.edge }
        return { ch: left ? '(' : ')', col: C.edge }
      }
      case 'M': case 'L': case 'S': {
        const set = FILL[c]
        return { ch: set[hash(x, y) % set.length], col: c === 'M' ? C.body : c === 'L' ? C.light : C.shade }
      }
      case 'f': return { ch: '"', col: C.edge }
      default: return null
    }
  }))
  // pieds : deux images de marche
  if (p.step === 1) { g[8][2] = { ch: '.', col: C.edge }; g[8][3] = { ch: '"', col: C.edge }; g[8][9] = { ch: '"', col: C.edge } }
  // yeux : deux « 0 », la pupille est le glyphe lui-même ; le regard décale d'une colonne
  const [lx, ly] = p.look ?? [0, 0]
  const ey = 4 + (ly > 0 ? 1 : 0)
  for (const ex of [3, 7]) {
    const x = ex + (lx > 0 ? 1 : lx < 0 ? 0 : 0) + (lx < 0 && ex === 7 ? -1 : 0)
    g[ey][x] = p.blink ? { ch: '-', col: C.eye } : { ch: '0', col: C.eye }
    g[ey][x + 1] = p.blink ? { ch: '-', col: C.eye } : { ch: '0', col: C.eye }
  }
  // bouche
  const m = p.mouth ?? 'flat'
  if (m === 'flat') { g[6][5] = { ch: '_', col: C.mouth }; g[6][6] = { ch: '_', col: C.mouth } }
  else if (m === 'open') { g[6][5] = { ch: '\\', col: C.mouth }; g[6][6] = { ch: '/', col: C.mouth } }
  else g[6][5] = { ch: 'o', col: C.mouth }
  return g
}

/**
 * Dessine Zéro dans un canvas 2D : (x, y) coin haut gauche, `cell` largeur d'une colonne en px
 * (hauteur de ligne = 1,9 × cell ; Departure Mono avance d'environ 0,62 em). La police Departure Mono doit être chargée (document.fonts).
 */
export function drawZero(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, pose: ZeroPose = {}, glow = true) {
  const g = zeroGrid(pose)
  const lh = cell * 1.9
  ctx.save()
  ctx.font = `${Math.round(cell * 1.6)}px "Departure Mono", monospace`
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  if (glow) { ctx.shadowColor = ZERO_COLORS.body; ctx.shadowBlur = cell * 1.6 }
  for (let r = 0; r < g.length; r++) {
    for (let c = 0; c < g[r].length; c++) {
      const k = g[r][c]
      if (!k) continue
      ctx.fillStyle = k.col
      ctx.fillText(k.ch, x + c * cell, y + r * lh)
    }
  }
  ctx.restore()
}

/** Version texte (pour un <pre> ou un export) : une ligne par rangée. */
export function zeroText(pose: ZeroPose = {}) {
  return zeroGrid(pose).map((r) => r.map((k) => k?.ch ?? ' ').join('')).join('\n')
}
