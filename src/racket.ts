// La raquette de padel en caractères (fiche de personnage du CV), à la manière de la lame d'Ansenjeo.
// Un vrai rendu 3D vers une grille de caractères, en canvas 2D (pas de contexte WebGL en plus) :
//   1. le modèle est échantillonné une fois en points de surface (tamis percé de trous, cadre, cœur, manche
//      gainé, embout), chacun avec sa normale et sa matière ;
//   2. à chaque image, les points sont tournés, projetés en perspective sur la grille, et un tampon de profondeur
//      garde le plus proche par case ;
//   3. la case est éclairée (diffus, spéculaire, liseré) : la luminance choisit le glyphe sur une rampe, la matière
//      choisit la couleur ; les cases de silhouette prennent un trait orienté (| / \ - _), comme un dessin ASCII ;
//   4. un halo chaud (les cases lumineuses, floutées) et deux légendes reliées par un trait de 1 px.
// On la tourne en la glissant (souris ou doigt), la molette zoome une fois l'objet saisi, le pincement aussi.
// Pause hors écran ; mouvement réduit : pas de rotation automatique ni de poussière.
// Règle de perf : tout est alloué une fois (tableaux typés, palettes de couleurs en chaînes), rien par image.

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const FONT = '"Departure Mono", ui-monospace, monospace'

// ---------- matières ----------
const MAT = { face: 0, band: 1, rim: 2, hole: 3, grip: 4, seam: 5, cap: 6, mark: 7 } as const
const NMAT = 8
const LEVELS = 16
// couleur de base de chaque matière (la marque et l'embout prennent la couleur du domaine choisi)
const BASE: [number, number, number][] = [
  [239, 230, 210], // tamis : papier chaud
  [255, 250, 240], // cadre sur la face
  [222, 214, 198], // tranche du cadre
  [168, 28, 142], // intérieur des trous : un magenta sourd, les trous se lisent en creux
  [255, 43, 214], // gaine du manche
  [74, 70, 88], // joint de la gaine
  [217, 239, 58], // embout et collier
  [217, 239, 58], // viseur sur le tamis
]
const GAIN = [1, 1.08, 0.95, 0.62, 0.95, 0.55, 1, 1.1]

// Rampe de densité : un groupe de glyphes par niveau, choisi par une trame fixe liée à la surface (le grain colle à
// l'objet quand il tourne, comme sur la lame d'Ansenjeo).
const SETS = ['.', '.:', ':-', '-=', '=+', '+*o', '*xz', 'z#Z', '#%8', '%8&', '@&@', '@@']

// ---------- le modèle (centimètres ; y vers le haut, z vers nous au repos) ----------
const HY = 8, HA = 13, HB = 14.5, PEXP = 2.3
function fHead(x: number, y: number) {
  const v = (y - HY) / HB
  const u = x / (HA * (1 + 0.07 * v))
  return (Math.pow(Math.pow(Math.abs(u), PEXP) + Math.pow(Math.abs(v), PEXP), 1 / PEXP) - 1) * HB * 0.92
}
function fThroat(x: number, y: number) {
  const s = clamp((y + 18) / 15, 0, 1)
  const hw = 1.85 + 7.4 * Math.pow(s, 1.7)
  return Math.max(Math.abs(x) - hw, -18 - y, y + 2)
}
function fHeart(x: number, y: number) {
  const s = clamp((y + 13.5) / 8.5, 0, 1)
  const hi = 4.9 * Math.pow(s, 1.25)
  return Math.max(Math.abs(x) - hi, -13.5 - y, y + 5)
}
/** champ de la plaque (tamis + cœur) : négatif dedans, environ une distance en cm */
const fPlate = (x: number, y: number) => Math.min(fHead(x, y), Math.max(fThroat(x, y), -fHeart(x, y)))
const thick = (y: number) => (y > -6 ? 1.9 : 1.9 - 0.35 * clamp((-6 - y) / 12, 0, 1))

// trous en quinconce, hors du bord et hors du viseur
const HSX = 3.25, HSY = 2.85, HR = 0.98
const holeKey = (i: number, j: number) => (i + 64) * 256 + (j + 64)
function holeSet() {
  const s = new Set<number>()
  for (let j = -7; j <= 7; j++) for (let i = -6; i <= 6; i++) {
    const x = i * HSX + (j & 1 ? HSX / 2 : 0), y = HY + j * HSY
    if (fHead(x, y) < -2.5 && Math.hypot(x, y - HY) > 5.8) s.add(holeKey(i, j))
  }
  return s
}
function inHole(x: number, y: number, holes: Set<number>) {
  const j0 = Math.round((y - HY) / HSY)
  for (let j = j0 - 1; j <= j0 + 1; j++) {
    const off = j & 1 ? HSX / 2 : 0
    const i = Math.round((x - off) / HSX)
    if (!holes.has(holeKey(i, j))) continue
    const dx = x - (i * HSX + off), dy = y - (HY + j * HSY)
    if (dx * dx + dy * dy < HR * HR) return true
  }
  return false
}
function isMark(x: number, y: number) {
  const dy = y - HY, d = Math.hypot(x, dy)
  if (Math.abs(d - 4.3) < 0.34 || d < 0.55) return true
  if (Math.abs(x) < 0.3 && Math.abs(dy) > 1.4 && Math.abs(dy) < 5.4) return true
  return Math.abs(dy) < 0.3 && Math.abs(x) > 1.4 && Math.abs(x) < 5.4
}

type Model = { n: number; p: Float32Array; nr: Float32Array; m: Uint8Array; h: Uint8Array }
function buildModel(ds: number): Model {
  const P: number[] = [], N: number[] = [], Mt: number[] = [], Hs: number[] = []
  const grain = (x: number, y: number, z: number) => (((Math.floor(x / 1.15) * 73856093) ^ (Math.floor(y / 1.15) * 19349663) ^ (Math.floor(z / 1.15 + 9) * 83492791)) >>> 0) & 255
  const add = (x: number, y: number, z: number, nx: number, ny: number, nz: number, m: number) => {
    const l = Math.hypot(nx, ny, nz) || 1
    P.push(x, y, z); N.push(nx / l, ny / l, nz / l); Mt.push(m); Hs.push(grain(x, y, z))
  }
  const holes = holeSet()
  // faces de la plaque, et sa tranche (les cases de bord)
  const e = 0.05
  for (let y = -18.6; y <= HY + HB + 0.6; y += ds) {
    for (let x = -HA - 1.4; x <= HA + 1.4; x += ds) {
      const f = fPlate(x, y)
      if (f > 0) continue
      const t = thick(y)
      if (!inHole(x, y, holes)) {
        const inHeadZone = fHead(x, y) <= 0
        const m = isMark(x, y) ? MAT.mark : f > -1.35 || !inHeadZone ? MAT.band : MAT.face
        add(x, y, t, 0, 0, 1, m)
        add(x, y, -t, 0, 0, -1, m)
      }
      if (fPlate(x + ds, y) > 0 || fPlate(x - ds, y) > 0 || fPlate(x, y + ds) > 0 || fPlate(x, y - ds) > 0) {
        let gx = fPlate(x + e, y) - fPlate(x - e, y), gy = fPlate(x, y + e) - fPlate(x, y - e)
        const gl = Math.hypot(gx, gy) || 1
        gx /= gl; gy /= gl
        const qx = x - f * gx, qy = y - f * gy
        for (let z = -t; z <= t + 1e-6; z += ds) {
          const r = z / t
          add(qx, qy, z, gx, gy, r * r * r * 0.7, MAT.rim)
        }
      }
    }
  }
  // parois des trous
  for (const k of holes) {
    const i = Math.floor(k / 256) - 64, j = (k % 256) - 64
    const cx = i * HSX + (j & 1 ? HSX / 2 : 0), cy = HY + j * HSY
    const t = thick(cy), na = Math.max(10, Math.ceil((2 * Math.PI * HR) / ds))
    for (let a = 0; a < na; a++) {
      const th = (a / na) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th)
      for (let z = -t; z <= t + 1e-6; z += ds) add(cx + HR * c, cy + HR * s, z, -c, -s, 0, MAT.hole)
    }
  }
  // manche gainé (section elliptique), collier et embout
  const RX = 1.7, RZ = 1.45
  const ring = (y0: number, y1: number, rx: number, rz: number, mat: (th: number, y: number) => number) => {
    const na = Math.ceil((2 * Math.PI * Math.max(rx, rz)) / ds)
    for (let y = y0; y <= y1; y += ds) for (let a = 0; a < na; a++) {
      const th = (a / na) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th)
      add(rx * c, y, rz * s, c / rx, 0, s / rz, mat(th, y))
    }
  }
  ring(-32, -18.7, RX, RZ, (th, y) => ((th / (Math.PI * 2) + y / 2.6) % 1 + 1) % 1 < 0.17 ? MAT.seam : MAT.grip)
  ring(-18.7, -18.0, RX + 0.25, RZ + 0.25, () => MAT.cap)
  ring(-33, -32, RX + 0.35, RZ + 0.35, () => MAT.cap)
  for (let r = 0; r <= RX + 0.35; r += ds) {
    const na = Math.max(6, Math.ceil((2 * Math.PI * r) / ds))
    for (let a = 0; a < na; a++) { const th = (a / na) * Math.PI * 2; add(r * Math.cos(th), -33, (r * Math.sin(th) * (RZ + 0.35)) / (RX + 0.35), 0, -1, 0, MAT.cap) }
  }
  // l'objet est recentré : son milieu visuel (un peu vers le tamis) à l'origine
  for (let i = 1; i < P.length; i += 3) P[i] += 4.5
  return { n: Mt.length, p: new Float32Array(P), nr: new Float32Array(N), m: new Uint8Array(Mt), h: new Uint8Array(Hs) }
}

/**
 * La raquette fixe, pour le CV A4 (cv.html) : même modèle, même lumière, dessinée une fois en encre sur papier.
 * (W, H) taille en px CSS, `k` échelle du canvas (3 pour une impression nette), `fs` taille du glyphe.
 */
export function drawRacketStill(cv: HTMLCanvasElement, W: number, H: number, k = 3, fs = 8, yaw = 0.5, pitch = 0.2) {
  const g = cv.getContext('2d')!
  cv.width = Math.round(W * k); cv.height = Math.round(H * k)
  g.setTransform(k, 0, 0, k, 0, 0)
  g.clearRect(0, 0, W, H)
  g.font = `${fs}px ${FONT}`
  g.textBaseline = 'top'
  const cw = g.measureText('M').width || fs * 0.62, ch = Math.round(fs * 1.16)
  const cols = Math.floor(W / cw), rows = Math.floor(H / ch)
  const { n, p, nr, m, h } = buildModel(0.3)
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), roll = -0.5, cz = Math.cos(roll), sz = Math.sin(roll)
  const A = [cy, 0, sy, sx * sy, cx, -sx * cy, -cx * sy, sx, cx * cy]
  const R = [cz * A[0] - sz * A[3], cz * A[1] - sz * A[4], cz * A[2] - sz * A[5], sz * A[0] + cz * A[3], sz * A[1] + cz * A[4], sz * A[2] + cz * A[5], A[6], A[7], A[8]]
  const scale = Math.min(H * 0.92 / 50, W * 0.92 / 36)
  const zb = new Float32Array(cols * rows).fill(-1e9), win = new Int32Array(cols * rows).fill(-1)
  for (let i = 0; i < n; i++) {
    const i3 = i * 3
    if (R[6] * nr[i3] + R[7] * nr[i3 + 1] + R[8] * nr[i3 + 2] < -0.08) continue
    const x = p[i3], y = p[i3 + 1], z = p[i3 + 2]
    const Z = R[6] * x + R[7] * y + R[8] * z, kk = (125 / (125 - Z)) * scale
    const c = ((W / 2 + (R[0] * x + R[1] * y + R[2] * z) * kk) / cw) | 0, r = ((H / 2 - (R[3] * x + R[4] * y + R[5] * z) * kk) / ch) | 0
    if (c < 0 || r < 0 || c >= cols || r >= rows) continue
    if (Z > zb[r * cols + c]) { zb[r * cols + c] = Z; win[r * cols + c] = i }
  }
  // sur papier, l'encre remplace la lumière : une face éclairée prend un glyphe dense, la couleur reste sourde
  const INK: Record<number, [number, number, number]> = { [MAT.hole]: [200, 20, 150], [MAT.grip]: [224, 17, 157], [MAT.seam]: [120, 116, 130], [MAT.cap]: [120, 140, 0], [MAT.mark]: [120, 140, 0] }
  for (let ci = 0; ci < cols * rows; ci++) {
    const i = win[ci]
    if (i < 0) continue
    const i3 = i * 3
    const nx = R[0] * nr[i3] + R[1] * nr[i3 + 1] + R[2] * nr[i3 + 2], ny = R[3] * nr[i3] + R[4] * nr[i3 + 1] + R[5] * nr[i3 + 2], nz = R[6] * nr[i3] + R[7] * nr[i3 + 1] + R[8] * nr[i3 + 2]
    const L = clamp(0.12 + 0.55 * Math.max(0, -0.4 * nx + 0.55 * ny + 0.73 * nz) + 0.22 * Math.max(0, nz) + 0.28 * Math.pow(1 - Math.max(0, nz), 2.4), 0.05, 1)
    const set = SETS[Math.min(SETS.length - 1, Math.floor(L * (SETS.length - 0.01)))]
    let chx = set[h[i] % set.length]
    // silhouette : le même trait orienté qu'à l'écran
    const r = Math.floor(ci / cols), cc = ci % cols
    const o = (rr: number, k: number) => (rr < 0 || k < 0 || rr >= rows || k >= cols ? 0 : win[rr * cols + k] >= 0 ? 1 : 0)
    if (!(o(r, cc - 1) && o(r, cc + 1) && o(r - 1, cc) && o(r + 1, cc))) {
      const gx = o(r - 1, cc + 1) + 2 * o(r, cc + 1) + o(r + 1, cc + 1) - o(r - 1, cc - 1) - 2 * o(r, cc - 1) - o(r + 1, cc - 1)
      const gy = o(r + 1, cc - 1) + 2 * o(r + 1, cc) + o(r + 1, cc + 1) - o(r - 1, cc - 1) - 2 * o(r - 1, cc) - o(r - 1, cc + 1)
      const ox = -gx / cw, oy = -gy / ch, ax = Math.abs(ox), ay = Math.abs(oy)
      if (ax + ay > 1e-6) chx = ax > ay * 2.2 ? '|' : ay > ax * 2.2 ? (oy < 0 ? '-' : '_') : ox * oy < 0 ? '\\' : '/'
    }
    const c = INK[m[i]] ?? [21, 19, 26]
    const a = 0.5 + 0.5 * L
    g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(2)})`
    g.fillText(chx, cc * cw, r * ch)
  }
}

export type RacketLabel = { anchor: [number, number, number]; side: 'tl' | 'br'; lines: [string, string] }
export type Racket = { setAccent(hex: string): void; reset(): void }

export function initRacket(cv: HTMLCanvasElement, opts: { labels: RacketLabel[]; onGrab?: () => void }): Racket {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const g = cv.getContext('2d')!
  const model = buildModel(0.24)
  const { n, p, nr, m, h } = model

  // palettes : NMAT × LEVELS chaînes de couleur, refaites seulement quand la couleur du domaine change
  const pal: string[] = new Array(NMAT * LEVELS)
  const glowRGB = new Float32Array(NMAT * 3)
  const rgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
  function buildPal() {
    for (let k = 0; k < NMAT; k++) {
      const b = BASE[k]
      for (let l = 0; l < LEVELS; l++) {
        const t = l / (LEVELS - 1)
        const w = clamp((t - 0.72) / 0.28, 0, 1) * 0.55
        const c = b.map((v) => Math.round(clamp(v * (0.26 + 0.86 * t) * (1 - w) + 255 * w, 0, 255)))
        pal[k * LEVELS + l] = `rgb(${c[0]},${c[1]},${c[2]})`
      }
      // le halo reste chaud et neutre : la couleur de la matière n'y entre que pour un quart
      glowRGB[k * 3] = b[0] * 0.25 + 255 * 0.75; glowRGB[k * 3 + 1] = b[1] * 0.25 + 232 * 0.75; glowRGB[k * 3 + 2] = b[2] * 0.25 + 196 * 0.75
    }
  }
  buildPal()

  // ---------- grille ----------
  let W = 0, H = 0, dpr = 1, fs = 11, cw = 6.6, ch = 13, cols = 0, rows = 0
  let zb = new Float32Array(0), win = new Int32Array(0), lev = new Uint8Array(0), chr = new Uint16Array(0), occ = new Uint8Array(0)
  let order = new Int32Array(0)
  const count = new Int32Array(NMAT * LEVELS + 1)
  const glow = document.createElement('canvas'), gg = glow.getContext('2d')!
  const mid = document.createElement('canvas'), mg = mid.getContext('2d')!
  const far = document.createElement('canvas'), fg = far.getContext('2d')!
  let img: ImageData | null = null
  const hasFilter = 'filter' in g
  // glyphes de trait et de remplissage, indexés (rien n'est recréé par image)
  const GLYPHS: string[] = []
  const gid = new Map<string, number>()
  const G = (c: string) => { let i = gid.get(c); if (i == null) { i = GLYPHS.length; GLYPHS.push(c); gid.set(c, i) } return i }
  const SETI = SETS.map((s) => [...s].map(G))
  const E_V = G('|'), E_H = G('-'), E_B = G('_'), E_S = G('/'), E_A = G('\\')

  function resize() {
    const r = cv.getBoundingClientRect()
    if (r.width < 10 || r.height < 10) return
    W = r.width; H = r.height
    dpr = Math.min(2, devicePixelRatio || 1)
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
    fs = W < 420 ? 10 : 11
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.font = `${fs}px ${FONT}`
    cw = g.measureText('M').width || fs * 0.62
    ch = Math.round(fs * 1.16)
    cols = Math.floor(W / cw); rows = Math.floor(H / ch)
    const nc = cols * rows
    zb = new Float32Array(nc); win = new Int32Array(nc); lev = new Uint8Array(nc); chr = new Uint16Array(nc); occ = new Uint8Array(nc); order = new Int32Array(nc)
    glow.width = cols; glow.height = rows
    img = gg.createImageData(cols, rows)
    mid.width = Math.max(1, Math.round(W / 4)); mid.height = Math.max(1, Math.round(H / 4))
    far.width = Math.max(1, Math.round(W / 10)); far.height = Math.max(1, Math.round(H / 10))
    dirty = true
  }

  // ---------- caméra ----------
  const ROLL = -0.5 // la raquette est posée en diagonale, le tamis en haut à droite, comme la lame de la référence
  let yaw = 0.42, pitch = 0.18, zoom = 1, vYaw = 0, vPitch = 0
  let dragging = false, lastX = 0, lastY = 0, lastT = 0, idleT = -1e9, dirty = true
  const ptrs = new Map<number, { x: number; y: number }>()
  let pinch0 = 0, zoom0 = 1
  // la lampe, fixe dans l'espace de la vue (cm) : en haut à gauche, devant
  const LPX = -26, LPY = 34, LPZ = 90
  const FX = 0.82, FY = -0.18, FZ = 0.54
  const R = new Float32Array(9)

  function rot() {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(ROLL), sz = Math.sin(ROLL)
    // R = Rz · Rx · Ry
    const a00 = cy, a01 = 0, a02 = sy
    const a10 = sx * sy, a11 = cx, a12 = -sx * cy
    const a20 = -cx * sy, a21 = sx, a22 = cx * cy
    R[0] = cz * a00 - sz * a10; R[1] = cz * a01 - sz * a11; R[2] = cz * a02 - sz * a12
    R[3] = sz * a00 + cz * a10; R[4] = sz * a01 + cz * a11; R[5] = sz * a02 + cz * a12
    R[6] = a20; R[7] = a21; R[8] = a22
  }
  const D = 125
  let scale = 1
  const proj = { x: 0, y: 0 }
  function project(x: number, y: number, z: number) {
    const X = R[0] * x + R[1] * y + R[2] * z, Y = R[3] * x + R[4] * y + R[5] * z, Z = R[6] * x + R[7] * y + R[8] * z
    const k = (D / (D - Z)) * scale
    proj.x = W / 2 + X * k; proj.y = H / 2 - Y * k
  }

  // poussière : quelques points qui montent dans la lumière
  const ND = 38
  const dx = new Float32Array(ND), dy = new Float32Array(ND), dv = new Float32Array(ND)
  for (let i = 0; i < ND; i++) { dx[i] = Math.random(); dy[i] = Math.random(); dv[i] = 0.012 + Math.random() * 0.03 }

  function render(time: number) {
    if (!cols || !rows) return
    rot()
    scale = zoom * Math.min(H * 0.74 / 50, W * 0.74 / 36)
    zb.fill(-1e9); win.fill(-1)
    // 1. projection et profondeur
    for (let i = 0; i < n; i++) {
      const i3 = i * 3
      const nz = R[6] * nr[i3] + R[7] * nr[i3 + 1] + R[8] * nr[i3 + 2]
      if (nz < -0.08) continue // face cachée
      const x = p[i3], y = p[i3 + 1], z = p[i3 + 2]
      const Z = R[6] * x + R[7] * y + R[8] * z
      const k = (D / (D - Z)) * scale
      const sx = W / 2 + (R[0] * x + R[1] * y + R[2] * z) * k
      const sy = H / 2 - (R[3] * x + R[4] * y + R[5] * z) * k
      const c = (sx / cw) | 0, r = (sy / ch) | 0
      if (c < 0 || r < 0 || c >= cols || r >= rows) continue
      const ci = r * cols + c
      if (Z > zb[ci]) { zb[ci] = Z; win[ci] = i }
    }
    // 2. éclairage et choix du glyphe
    const nc = cols * rows
    for (let ci = 0; ci < nc; ci++) occ[ci] = win[ci] >= 0 ? 1 : 0
    let minC = cols, maxC = 0, minR = rows, maxR = 0
    const data = img!.data
    data.fill(0)
    for (let ci = 0; ci < nc; ci++) {
      const i = win[ci]
      if (i < 0) continue
      const i3 = i * 3
      const nx = R[0] * nr[i3] + R[1] * nr[i3 + 1] + R[2] * nr[i3 + 2]
      const ny = R[3] * nr[i3] + R[4] * nr[i3 + 1] + R[5] * nr[i3 + 2]
      const nz = R[6] * nr[i3] + R[7] * nr[i3 + 1] + R[8] * nr[i3 + 2]
      // lampe ponctuelle (en haut à gauche, devant) : le reflet glisse sur le tamis quand l'objet tourne
      const x = p[i3], y = p[i3 + 1], z = p[i3 + 2]
      let lx = LPX - (R[0] * x + R[1] * y + R[2] * z), ly = LPY - (R[3] * x + R[4] * y + R[5] * z), lz = LPZ - (R[6] * x + R[7] * y + R[8] * z)
      const il = 1 / Math.hypot(lx, ly, lz)
      lx *= il; ly *= il; lz *= il
      const hl = 1 / Math.hypot(lx, ly, lz + 1)
      const diff = Math.max(0, nx * lx + ny * ly + nz * lz)
      const sp = Math.pow(Math.max(0, (nx * lx + ny * ly + nz * (lz + 1)) * hl), 34)
      const fr = Math.pow(1 - Math.max(0, nz), 2.4) * 0.38
      const mt = m[i]
      // contre-jour neutre venu de la droite : une face tournée vers l'arrière garde du relief
      const fill = Math.max(0, nx * FX + ny * FY + nz * FZ)
      const L = clamp((0.1 + 0.45 * diff + 0.16 * Math.max(0, nz) + 0.3 * fill * (1 - Math.max(0, nz)) + 0.55 * sp + fr) * GAIN[mt], 0.04, 1)
      lev[ci] = Math.min(LEVELS - 1, Math.round(L * (LEVELS - 1)))
      const set = SETI[Math.min(SETI.length - 1, Math.floor(L * (SETI.length - 0.01)))]
      chr[ci] = set[h[i] % set.length]
      // silhouette : trait orienté selon la normale de bord (Sobel sur l'occupation), hors des reflets
      const r = (ci / cols) | 0, c = ci - r * cols
      if (L < 0.8 && r > 0 && c > 0 && r < rows - 1 && c < cols - 1 && !(occ[ci - 1] && occ[ci + 1] && occ[ci - cols] && occ[ci + cols])) {
        const gxs = (occ[ci - cols + 1] + 2 * occ[ci + 1] + occ[ci + cols + 1]) - (occ[ci - cols - 1] + 2 * occ[ci - 1] + occ[ci + cols - 1])
        const gys = (occ[ci + cols - 1] + 2 * occ[ci + cols] + occ[ci + cols + 1]) - (occ[ci - cols - 1] + 2 * occ[ci - cols] + occ[ci - cols + 1])
        const ox = -gxs / cw, oy = -gys / ch // normale sortante, en pixels
        const ax = Math.abs(ox), ay = Math.abs(oy)
        if (ax + ay > 1e-6) chr[ci] = ax > ay * 2.2 ? E_V : ay > ax * 2.2 ? (oy < 0 ? E_H : E_B) : ox * oy < 0 ? E_A : E_S
      }
      // halo : une case lumineuse = un pixel de l'image du halo
      const gl = L * L * (mt === MAT.seam ? 0.3 : 1)
      const o = ci * 4
      data[o] = glowRGB[mt * 3] * gl; data[o + 1] = glowRGB[mt * 3 + 1] * gl; data[o + 2] = glowRGB[mt * 3 + 2] * gl; data[o + 3] = 255
      if (c < minC) minC = c
      if (c > maxC) maxC = c
      if (r < minR) minR = r
      if (r > maxR) maxR = r
    }
    // 3. dessin
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.clearRect(0, 0, W, H)
    // halo : le grand voile chaud, puis les cases floutées (l'objet éclaire l'air autour de lui)
    if (maxC >= minC) {
      gg.putImageData(img!, 0, 0)
      mg.globalCompositeOperation = 'copy'
      mg.imageSmoothingEnabled = true
      if (hasFilter) mg.filter = 'blur(7px)'
      mg.drawImage(glow, 0, 0, mid.width, mid.height)
      if (hasFilter) mg.filter = 'none'
      g.imageSmoothingEnabled = true
      g.globalCompositeOperation = 'lighter'
      // le grand voile : la même image, beaucoup plus floue (la lumière diffuse autour de l'objet)
      fg.globalCompositeOperation = 'copy'
      fg.imageSmoothingEnabled = true
      if (hasFilter) fg.filter = 'blur(5px)'
      fg.drawImage(mid, 0, 0, far.width, far.height)
      if (hasFilter) fg.filter = 'none'
      g.globalAlpha = 0.55
      g.drawImage(far, 0, 0, W, H)
      g.globalAlpha = 0.62
      g.drawImage(mid, 0, 0, W, H)
      g.globalAlpha = 0.22
      g.drawImage(glow, 0, 0, W, H)
      g.globalAlpha = 1
      g.globalCompositeOperation = 'source-over'
    }
    // dans l'ordre des couleurs (tri par comptage) : un changement de couleur par groupe, pas par case
    count.fill(0)
    for (let ci = 0; ci < nc; ci++) if (win[ci] >= 0) count[m[win[ci]] * LEVELS + lev[ci] + 1]++
    for (let k = 1; k <= NMAT * LEVELS; k++) count[k] += count[k - 1]
    let tot = 0
    for (let ci = 0; ci < nc; ci++) if (win[ci] >= 0) { order[count[m[win[ci]] * LEVELS + lev[ci]]++] = ci; tot++ }
    g.font = `${fs}px ${FONT}`
    g.textBaseline = 'top'
    g.textAlign = 'left'
    let cur = -1
    for (let k = 0; k < tot; k++) {
      const ci = order[k]
      const pk = m[win[ci]] * LEVELS + lev[ci]
      if (pk !== cur) { cur = pk; g.fillStyle = pal[pk] }
      const r = (ci / cols) | 0, c = ci - r * cols
      g.fillText(GLYPHS[chr[ci]], c * cw, r * ch + 1)
    }
    // poussière
    if (!reduced) {
      g.fillStyle = 'rgba(255,236,206,.35)'
      for (let i = 0; i < ND; i++) {
        const y = ((dy[i] - time * dv[i] * 0.001) % 1 + 1) % 1
        g.fillText(i % 3 ? '.' : '·', dx[i] * W, y * H)
      }
    }
    // légendes : un trait de 1 px de l'objet au texte, comme une cote
    drawLabels()
  }

  function drawLabels() {
    if (W < 460) return // sur mobile, la place manque : pas de légendes
    g.font = `11px ${FONT}`
    g.textBaseline = 'top'
    for (const lb of opts.labels) {
      project(lb.anchor[0], lb.anchor[1] + 4.5, lb.anchor[2]) // mêmes coordonnées que le modèle, avant recentrage
      const ax = Math.round(proj.x) + 0.5, ay = Math.round(proj.y) + 0.5
      const tw = Math.max(g.measureText(lb.lines[0]).width, g.measureText(lb.lines[1]).width)
      const pad = 16
      const tx = lb.side === 'tl' ? pad : W - pad - tw
      const ty = lb.side === 'tl' ? pad + 8 : H - pad - 30
      const ly = Math.round(lb.side === 'tl' ? ty + 30 : ty - 6) + 0.5
      const lx0 = lb.side === 'tl' ? tx : tx + tw
      const ex = lb.side === 'tl' ? Math.max(lx0 + 24, Math.min(ax - 24, tx + tw + 48)) : Math.min(lx0 - 24, Math.max(ax + 24, tx - 48))
      g.strokeStyle = 'rgba(242,239,232,.42)'
      g.lineWidth = 1
      g.beginPath()
      g.moveTo(lb.side === 'tl' ? tx : tx + tw, ly)
      g.lineTo(Math.round(ex) + 0.5, ly)
      g.lineTo(ax, ay)
      g.stroke()
      g.fillStyle = '#f2efe8'
      g.fillRect(ax - 1.5, ay - 1.5, 3, 3)
      g.textAlign = 'left'
      g.fillStyle = '#f2efe8'
      g.fillText(lb.lines[0], tx, ty)
      g.fillStyle = '#8d8a99'
      g.fillText(lb.lines[1], tx, ty + 15)
    }
  }

  // ---------- boucle ----------
  let visible = false, raf = 0, prev = 0
  function loop(t: number) {
    raf = 0
    const dt = Math.min(0.05, (t - (prev || t)) / 1000)
    prev = t
    let moving = false
    if (!dragging) {
      if (Math.abs(vYaw) > 1e-4 || Math.abs(vPitch) > 1e-4) {
        yaw += vYaw; pitch = clamp(pitch + vPitch, -0.9, 0.9)
        vYaw *= Math.pow(0.04, dt); vPitch *= Math.pow(0.04, dt)
        moving = true
      }
      if (!reduced && t - idleT > 1600) {
        yaw += 0.32 * dt
        pitch += (0.18 - pitch) * Math.min(1, dt * 0.8)
        moving = true
      }
    }
    if (moving || dirty || !reduced) { render(t); dirty = false }
    if (visible && (!reduced || moving || dragging)) raf = requestAnimationFrame(loop)
  }
  const kick = () => { if (!raf && visible) { prev = 0; raf = requestAnimationFrame(loop) } }

  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick() }, { rootMargin: '80px' }).observe(cv)
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0 } else kick() })
  new ResizeObserver(() => { resize(); kick() }).observe(cv)

  // ---------- gestes ----------
  const armOn = () => cv.setAttribute('data-lenis-prevent-wheel', '')
  const armOff = () => cv.removeAttribute('data-lenis-prevent-wheel')
  let armed = false
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId)
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()]
      pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = zoom
    }
    dragging = true; lastX = e.clientX; lastY = e.clientY; lastT = performance.now(); vYaw = 0; vPitch = 0
    idleT = performance.now()
    if (!armed) { armed = true; armOn(); opts.onGrab?.() }
    cv.classList.add('grab')
    kick()
  })
  cv.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (pinch0 > 0) zoom = clamp(zoom0 * (d / pinch0), 0.6, 2.2)
      dirty = true; kick()
      return
    }
    const now = performance.now(), ddx = e.clientX - lastX, ddy = e.clientY - lastY
    yaw += ddx * 0.011; pitch = clamp(pitch + ddy * 0.008, -0.9, 0.9)
    const k = Math.max(1, now - lastT) / 16.7
    vYaw = (ddx * 0.011) / k; vPitch = (ddy * 0.008) / k
    lastX = e.clientX; lastY = e.clientY; lastT = now; idleT = now
    dirty = true; kick()
  })
  const up = (e: PointerEvent) => {
    ptrs.delete(e.pointerId)
    if (ptrs.size) return
    dragging = false; idleT = performance.now(); pinch0 = 0
    if (performance.now() - lastT > 80) { vYaw = 0; vPitch = 0 }
    cv.classList.remove('grab')
    kick()
  }
  cv.addEventListener('pointerup', up)
  cv.addEventListener('pointercancel', up)
  cv.addEventListener('pointerleave', () => { if (!dragging) { armed = false; armOff() } })
  cv.addEventListener('wheel', (e) => {
    if (!armed) return
    e.preventDefault()
    zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0012), 0.6, 2.2)
    idleT = performance.now(); dirty = true; kick()
  }, { passive: false })
  cv.addEventListener('dblclick', () => api.reset())

  const api: Racket = {
    setAccent(hex: string) {
      const c = rgb(hex)
      BASE[MAT.cap] = c; BASE[MAT.mark] = c
      buildPal(); dirty = true; kick()
    },
    reset() { zoom = 1; pitch = 0.18; vYaw = 0; vPitch = 0; dirty = true; kick() },
  }
  document.fonts.load(`11px ${FONT}`).catch(() => null).then(() => { resize(); kick() })
  return api
}
