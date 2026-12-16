// « Zéro » : la mascotte, un serpent du marais en glyphes (demande d'Hadriel, 09/12 : « j'aime pas du tout la mascotte
// elle est flat, j'aimerais bien un serpent bien dynamique et vivant »). Méthode d'Ansenjeo : un vrai volume rendu en
// caractères. Le corps est une chaîne de 44 anneaux (un tube, chaque anneau suit le précédent) posée sur le sol, vue
// d'un peu au-dessus. À chaque image on rastérise le tube dans une grille de cases : chaque case prend la normale de la
// surface devant elle, la lampe choisit son caractère (du creux au plein) et sa couleur, le dos porte des losanges, le
// ventre des plaques claires. Une lueur douce (le rendu réduit puis agrandi) le fait briller comme les personnages
// d'Ansenjeo. Il vit sur des perchoirs que main.ts lui donne : jamais sur un texte.
// L'API reste celle de Zéro (setDock, setTint, say, h) : main.ts n'a pas à changer.

// Répliques : courtes, sans consigne de touche (Hadriel n'aime pas les indications de clavier).
const LINES: Record<string, string[]> = {
  rise: ['Attrape-moi, pour voir.', 'Mes écailles sont des caractères.', 'Lance-moi !'],
  dive: ['Suis le chemin, il mène à la porte.', 'Au bout du chemin, la salle des projets.'],
  matrix: ['Je descends de son épaule : je te fais visiter.', 'Celle du milieu, on entre dedans.', 'Chaque carte est un vrai projet.'],
  projet: ['Ici, chaque chiffre a sa source.', 'Le tableau de bord, c’est en dessous.'],
  ia: ['Tu vois les influx ? C’est Écho qui travaille.', 'L’IA propose, un humain valide.'],
  cv: ['Chaque chiffre a sa source.'],
  contact: ['Un e-mail suffit.', 'Écris-lui !'],
  thrown: ['Hop !', 'Encore !', 'Doucement…', 'Je vole !'],
  dodge: ['Raté.', 'Trop lent.', 'Presque !'],
}

export type Dock = { id: string; x1: number; x2: number; y: number; top: number; bubble: 'above' | 'side' | 'none'; bx1?: number; bx2?: number }

// ---------- le corps ----------
const N = 52
/** vue : on regarde le sol d'un peu au-dessus (40°), les boucles du corps se lisent en ellipses */
const CT = Math.cos(0.7), ST = Math.sin(0.7)
/** rayon de chaque anneau (en part du rayon du corps) : museau, tête large, cou fin, ventre, queue effilée */
const PROF = new Float32Array(N)
for (let i = 0; i < N; i++) {
  const f = i / (N - 1)
  // la tête, plus large que le cou (une tête de vipère se lit de loin)
  PROF[i] = i === 0 ? 0.58 : i === 1 ? 1.14 : i === 2 ? 1.02 : i === 3 ? 0.66
    : f < 0.28 ? 0.7 + 0.3 * smooth((i - 3) / (0.28 * (N - 1) - 3))
    : 0.08 + 0.92 * Math.pow(1 - (f - 0.28) / 0.72, 0.8)
}
/** distance entre deux anneaux (en part du pas) : la tête est plus longue que large */
const LENK = new Float32Array(N)
for (let i = 0; i < N; i++) LENK[i] = i === 0 ? 2.1 : i === 1 ? 1.25 : 1
/** le cou se lève, le reste du corps reste au sol */
const LIFT = new Float32Array(N)
for (let i = 0; i < N; i++) LIFT[i] = i < 9 ? Math.pow(1 - i / 9, 1.6) : 0

// caractères : du plus creux au plus plein, deux par niveau (les écailles alternent en quinconce)
// le centre de chaque écaille (un losange) et le joint entre deux écailles (un point) : une vraie trame d'écailles
const SCALE_A = ['+', '+', 'x', 'x', '◊', '◊', '◊', '◊', '◊', '◊']
const SCALE_B = [':', ':', '+', '+', 'x', 'x', '+', '+', '+', '+']
// le ventre : de larges plaques en travers
const BELLY = ['-', '-', '=', '=', '=', '═', '═', '═', '═', '═']

// couleurs : nuit du marais (vert profond, sarcelle), reflets citron, ventre crème, langue magenta
const BACK_STOPS = ['#03110c', '#07291e', '#0d4434', '#17704f', '#2c9c62', '#86c94a', '#d9ef3a', '#f1ffb8']
const PAT_STOPS = ['#020a0a', '#05201e', '#0a3d3a', '#136460', '#228f86', '#4dbcae', '#a6ecd6', '#efffe8']
const BELLY_STOPS = ['#030a06', '#0f2014', '#2a4426', '#5b7a43', '#9db66f', '#d3e09e', '#f1f3cf', '#fffbea']
const TONGUE = '#ff2bd6'
const UNDER = '#010302'
const EYE = '#e9ff6a'
const RAMP_N = 48

function smooth(t: number) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }
function hexToRgb(h: string) { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255] }
function mix(a: string, b: string, k: number) {
  const pa = hexToRgb(a), pb = hexToRgb(b)
  const c = (i: number) => Math.round(pa[i] + (pb[i] - pa[i]) * k)
  return '#' + ((c(0) << 16) | (c(1) << 8) | c(2)).toString(16).padStart(6, '0')
}
/** une rampe de RAMP_N couleurs ; la teinte du projet colore le haut (les reflets), jamais l'ombre */
function ramp(stops: string[], tint: string | null) {
  const out: string[] = []
  for (let i = 0; i < RAMP_N; i++) {
    const t = (i / (RAMP_N - 1)) * (stops.length - 1)
    const j = Math.min(stops.length - 2, Math.floor(t))
    let c = mix(stops[j], stops[j + 1], t - j)
    const hi = i / (RAMP_N - 1)
    if (tint && hi > 0.55) c = mix(c, tint, Math.min(0.55, (hi - 0.55) * 1.6))
    out.push(c)
  }
  return out
}

/** taille du serpent selon l'écran (plus petit dans la barre d'une page projet, et sur le haut d'une carte de la
 *  salle : il s'y allonge de tout son long, à l'échelle de la carte) */
function scaleFor(pj: boolean, card = false) {
  const W = innerWidth, H = innerHeight
  if (pj) return W <= 600 ? 0.62 : 0.74
  if (card) return W <= 600 ? 0.92 : H <= 800 ? 1.05 : 1.15
  if (W <= 600) return 1.05
  if (H <= 800) return 1.25
  return 1.45
}

type Mode = 'rest' | 'roam' | 'drag' | 'fly' | 'transit'

export function initMascot(layer: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  // la boîte de Zéro : invisible, elle colle au corps (prise du curseur, contrôle « jamais sur un texte »)
  const el = document.createElement('div')
  el.className = 'zero'
  el.setAttribute('role', 'img')
  el.setAttribute('aria-label', 'Zéro, le serpent du marais')
  const cv = document.createElement('canvas')
  cv.className = 'zero-cv'
  const g = cv.getContext('2d')!
  // la lueur : le rendu réduit au quart puis agrandi par-dessus, en mode additif (un halo pour presque rien)
  const glow = document.createElement('canvas')
  const gg = glow.getContext('2d')!
  // l'ombre au sol : une tache douce, dessinée une fois
  const shadowImg = document.createElement('canvas')
  shadowImg.width = shadowImg.height = 32
  {
    const s = shadowImg.getContext('2d')!
    const gr = s.createRadialGradient(16, 16, 0, 16, 16, 16)
    gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
    s.fillStyle = gr; s.fillRect(0, 0, 32, 32)
  }
  const bub = document.createElement('div')
  bub.className = 'bubble-z'
  layer.append(cv, el, bub)

  // ---------- état du corps (monde : x vers la droite en px écran, y vers le haut, z vers nous) ----------
  const X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N)
  const OX = new Float32Array(N), OY = new Float32Array(N), OZ = new Float32Array(N) // positions précédentes (vol)
  const SX = new Float32Array(N), SY = new Float32Array(N), SD = new Float32Array(N), RR = new Float32Array(N)
  // repère de chaque anneau, en vue : dos (D) et flanc (F), pour placer écailles, motif et ventre
  const DX = new Float32Array(N), DY = new Float32Array(N), DZ = new Float32Array(N)
  const FX = new Float32Array(N), FY = new Float32Array(N), FZ = new Float32Array(N)
  const TXc = new Float32Array(N), TYc = new Float32Array(N), TZc = new Float32Array(N) // cibles de l'enroulement
  // le chemin de la tête (au sol) : en reptation, chaque anneau se pose sur ce chemin, à sa distance de la tête
  const PM = 1024
  const PHX = new Float32Array(PM), PHZ = new Float32Array(PM)
  let ph = 0, pn = 0

  const S = { font: '', k: 1, sp: 5, R: 10, Zm: 34, yM: 36, cw: 4.4, ch: 5.6, fs: 7, w: 100, h: 87, cvW: 300, cvH: 300, cols: 1, rows: 1, dpr: 1 }
  let zbuf = new Float32Array(1), nxb = new Float32Array(1), nyb = new Float32Array(1), nzb = new Float32Array(1), sgb = new Float32Array(1)
  let ramps = { back: ramp(BACK_STOPS, null), pat: ramp(PAT_STOPS, null), belly: ramp(BELLY_STOPS, null) }
  let tint: string | null = null

  let dock: Dock | null = null // le perchoir (main.ts) ; null : caché
  const measure = () => {
    const k = scaleFor(document.documentElement.classList.contains('pj-open'), !!dock && dock.id.startsWith('mx'))
    const dpr = Math.min(2, devicePixelRatio || 1)
    if (k === S.k && dpr === S.dpr && zbuf.length > 1) return false
    S.k = k; S.dpr = dpr
    // corps fin et long : un serpent se lit à sa longueur (un corps épais se lit comme une tache)
    S.sp = 7 * k; S.R = 10.5 * k; // un corps plus épais : à la taille des cartes, il se lisait comme un trait S.Zm = 27.6 * k; S.yM = 40.8 * k
    // la case : assez grande pour qu'on lise les caractères, même quand le serpent rapetisse
    S.cw = Math.max(3.4, 4.6 * k); S.ch = S.cw * 1.27; S.fs = S.cw / 0.636
    S.font = `${S.fs.toFixed(2)}px "Departure Mono", ui-monospace, monospace`
    S.w = Math.round(127 * k)
    S.h = Math.round(2 * S.Zm * ST + 2 * S.R + S.yM * CT)
    const L = N * S.sp * 1.05
    S.cols = Math.ceil((L + 6 * S.R) / S.cw); S.rows = Math.ceil((L + 6 * S.R) / S.ch)
    S.cvW = S.cols * S.cw; S.cvH = S.rows * S.ch
    cv.width = Math.round(S.cvW * dpr); cv.height = Math.round(S.cvH * dpr)
    cv.style.width = S.cvW + 'px'; cv.style.height = S.cvH + 'px'
    glow.width = Math.ceil(S.cvW / 4); glow.height = Math.ceil(S.cvH / 4)
    const n = S.cols * S.rows
    zbuf = new Float32Array(n); nxb = new Float32Array(n); nyb = new Float32Array(n); nzb = new Float32Array(n); sgb = new Float32Array(n)
    return true
  }
  measure()

  let W = innerWidth, H = innerHeight
  addEventListener('resize', () => { W = innerWidth; H = innerHeight; if (measure()) relayout = true })
  let fontReady = false
  document.fonts.load('11px "Departure Mono"').catch(() => null).then(() => { fontReady = true; dirty = true; if (reduced) update() })

  // ---------- comportement ----------
  let mode: Mode = 'rest'
  let pauseUntil = 0
  let dir = 1, tx = 0, speed = 1, phase = 0, amp = 1, roamUntil = 0, restUntil = 0, head = 0
  let coilX = 0, coilDir = 1, rise = 0, spin = 0
  // allongé : le corps couché en S le long du perchoir, la tête levée au bout (on lit mieux un serpent étiré
  // qu'enroulé : enroulé, vu d'au-dessus, il ressemblait à un buisson). lieX : là où le cou quitte le sol.
  let lie = false, lieDir = 1, lieX = 0, lieA = 0, lieL = 1, lieF = 0
  // le regard au repos : la tête change de point de mire toutes les quelques secondes
  let lookAt = 0, lkx = 0, lky = 0.86, lkz = 0
  let lift = 1 // levée du cou (en part de yM)
  let dashUntil = 0, recoilUntil = 0, dodgeCd = 0
  let tongueAt = performance.now() + 1800, tongueT = -1, blinkAt = performance.now() + 3000
  let breath = 0
  let transT0 = 0, transDur = 1, tsx = 0, tsy = 0, tsz = 0, ttx = 0
  let grab = -1, gx = 0, gy = 0
  const hist = { x: new Float32Array(6), y: new Float32Array(6), t: new Float32Array(6), n: 0 }
  let settle = 0
  const mouse = { x: -9999, y: -9999, on: false, vx: 0, vy: 0, t: 0 }
  let talkUntil = 0

  function say(t: string, ms = 2200) {
    if (!dock) return // caché (pendant le voyage, il est le compagnon du voyageur) : il ne parle pas
    bub.textContent = t
    bub.classList.add('show')
    talkUntil = performance.now() + ms
  }

  // ---------- perchoir ----------
  let dockId = '', lastX = NaN, lastY = NaN, baseY = 0
  let shown = 0, lastT = 0, running = false, dirty = true, relayout = false, sizedFor = ''
  const xMin = () => dock!.x1 + S.R * 1.15
  const xMax = () => dock!.x2 - S.R * 1.15
  const baseFor = (d: Dock) => d.y - S.Zm * ST - S.R
  const toScreenY = (y: number, z: number) => baseY - (y * CT - z * ST)

  /** cibles de l'enroulement : le corps tourne en spirale autour de coilX, les spires du dedans un peu plus haut */
  function coilTargets() {
    const R = S.R, K = 9
    let phi = 0
    for (let i = K; i < N; i++) {
      const r = 1.3 * R + (2.5 * R * phi) / (Math.PI * 2)
      const a = -coilDir * phi + (coilDir > 0 ? Math.PI : 0) + spin
      TXc[i] = coilX + Math.cos(a) * r
      TZc[i] = Math.sin(a) * r * 0.62
      TYc[i] = Math.max(0, R * 0.5 * (1 - phi / (Math.PI * 2)))
      phi += (S.sp * LENK[i]) / r
    }
  }
  /** longueur du corps couché (de l'anneau 9 à la queue) et avancée de la tête devant lui (le cou levé, presque droit) */
  const bodyLen = () => (N - 10) * S.sp
  const neckReach = () => Math.sqrt(Math.max(0, (7.2 * S.sp) ** 2 - (S.yM * 0.9) ** 2))
  /** z(x) du corps couché, x compté depuis le cou vers la queue : une onde qui part du cou à plat */
  const lieZ = (x: number, ph: number) => lieA * smooth(x / (lieL * 0.45)) * Math.sin((x / lieL) * Math.PI * 2 + ph)
  /** peut-il s'allonger sur ce perchoir ? */
  const canLie = () => xMax() - xMin() - neckReach() - S.R >= bodyLen() * 0.62
  /** prépare la pose allongée : côté de la tête, onde (amplitude et longueur) pour que le corps tienne dans la place */
  function setupLie(dirWanted?: number) {
    const room = xMax() - xMin(), reach = neckReach() + S.R * 1.2
    lieDir = dirWanted ?? (Math.random() < 0.5 ? -1 : 1)
    lieX = lieDir > 0 ? xMax() - reach : xMin() + reach
    const E = Math.max(S.R * 4, room - reach - S.R * 0.6), Lb = bodyLen()
    // un S couché, plat : au moins un léger serpentin ; s'il manque de place, l'onde se creuse (dans la profondeur,
    // jamais plus que le perchoir ne le permet), puis se resserre
    const arc = (A: number, L: number) => {
      let acc = 0, pz = 0
      for (let x = 1; x <= E; x += 2) { const z = A * smooth(x / (L * 0.45)) * Math.sin((x / L) * Math.PI * 2); acc += Math.hypot(2, z - pz); pz = z }
      return acc
    }
    let L = Math.max(S.R * 6, E / 1.35), A = S.Zm * 0.32
    const need = Math.max(Lb, E * 1.0)
    for (let k = 0; k < 4; k++) {
      let lo = S.Zm * 0.32, hi = S.Zm * 0.95
      if (arc(hi, L) < need) { L *= 0.78; continue }
      for (let it = 0; it < 14; it++) { const m = (lo + hi) / 2; if (arc(m, L) < need) lo = m; else hi = m }
      A = hi
      break
    }
    if (arc(A, L) < need) A = S.Zm * 0.95
    lieA = A; lieL = L
    lieF = Math.random() * 0.6
  }
  /** cibles de la pose allongée (anneaux 9 à la fin) : chaque anneau à sa distance le long de l'onde */
  function lieTargets(t: number) {
    const ph = lieF + 0.35 * Math.sin(t * 0.31)
    TXc[9] = lieX; TYc[9] = 0; TZc[9] = 0
    let x = 0, px = 0, pz = 0, acc = 0, i = 10, need = S.sp * LENK[9]
    while (i < N && x < 4000) {
      x += 1
      const z = lieZ(x, ph)
      const sl = Math.hypot(x - px, z - pz)
      if (acc + sl >= need) {
        const f = (need - acc) / sl
        TXc[i] = lieX - lieDir * (px + (x - px) * f); TZc[i] = pz + (z - pz) * f
        TYc[i] = 0
        i++; need += S.sp * LENK[Math.min(N - 1, i - 1)]
      }
      acc += sl; px = x; pz = z
    }
    for (; i < N; i++) { TXc[i] = TXc[i - 1] - lieDir * S.sp; TYc[i] = 0; TZc[i] = TZc[i - 1] }
  }
  /** pose de départ : allongée si la place le permet, sinon enroulée ; la tête basse (elle se lève ensuite) */
  function placeLying(d: Dock) {
    measure()
    baseY = baseFor(d)
    lie = true
    setupLie()
    lieTargets(performance.now() / 1000)
    for (let i = 9; i < N; i++) { X[i] = TXc[i]; Y[i] = TYc[i]; Z[i] = TZc[i] }
    for (let i = 8; i >= 0; i--) { X[i] = X[i + 1] + lieDir * S.sp * 0.8; Y[i] = Y[i + 1] + S.sp * 0.3; Z[i] = 0 }
    mode = 'rest'; rise = reduced ? 1 : 0; lift = 1
    restUntil = performance.now() + 6000 + Math.random() * 5000
    for (let i = 0; i < N; i++) { OX[i] = X[i]; OY[i] = Y[i]; OZ[i] = Z[i] }
    ground(d, 1)
  }
  /** pose de départ : enroulé, la tête basse (elle se lève ensuite) */
  function placeCoiled(d: Dock) {
    measure()
    if (canLie()) { placeLying(d); return }
    lie = false
    baseY = baseFor(d)
    const room = d.x2 - d.x1
    coilDir = Math.random() < 0.5 ? -1 : 1
    coilX = d.x1 + room * (0.62 + Math.random() * 0.12)
    coilX = Math.max(d.x1 + 6.2 * S.R, Math.min(d.x2 - 6.2 * S.R, coilX))
    coilTargets()
    for (let i = 9; i < N; i++) { X[i] = TXc[i]; Y[i] = TYc[i]; Z[i] = TZc[i] }
    for (let i = 8; i >= 0; i--) { X[i] = X[i + 1] + coilDir * S.sp * 0.6; Y[i] = Y[i + 1] + S.sp * 0.5; Z[i] = Z[i + 1] * 0.6 }
    mode = 'rest'; rise = reduced ? 1 : 0; lift = 1
    restUntil = performance.now() + 900 + Math.random() * 1200
    for (let i = 0; i < N; i++) { OX[i] = X[i]; OY[i] = Y[i]; OZ[i] = Z[i] }
    ground(d, 1)
  }

  function pathPush(x: number, z: number) {
    ph = (ph + 1) % PM; PHX[ph] = x; PHZ[ph] = z
    if (pn < PM) pn++
  }
  /** pose chaque anneau sur le chemin de la tête, à sa distance (le cou levé prend moins de longueur au sol) */
  function pathFollow() {
    if (Math.hypot(X[0] - PHX[ph], Z[0] - PHZ[ph]) > 1) pathPush(X[0], Z[0])
    let j = ph, k = 1, acc = 0, need = 0, px = X[0], pz = Z[0]
    for (let i = 1; i < N; i++) {
      const L = S.sp * LENK[i - 1], dy = Y[i] - Y[i - 1]
      need += Math.sqrt(Math.max(L * L * 0.2, L * L - dy * dy))
      for (;;) {
        const nx = PHX[j], nz = PHZ[j]
        const sl = Math.hypot(nx - px, nz - pz)
        if (acc + sl >= need) { const f = (need - acc) / (sl || 1); X[i] = px + (nx - px) * f; Z[i] = pz + (nz - pz) * f; break }
        acc += sl; px = nx; pz = nz
        if (k >= pn) { X[i] = px; Z[i] = pz; break }
        j = (j - 1 + PM) % PM; k++
      }
    }
  }

  /** le sol : le point le plus bas du corps se pose sur la ligne du perchoir (vu d'en haut, un corps posé plus loin
   *  paraîtrait flotter au-dessus du bord) ; k lisse le mouvement quand la forme change */
  function ground(d: Dock, k: number) {
    let low = -1e9
    for (let i = 0; i < N; i++) { const v = -(Y[i] * CT - Z[i] * ST) + S.R * PROF[i]; if (v > low) low = v }
    baseY += (d.y - 1 - low - baseY) * k
  }

  function startRoam(now: number, fast = false, away = 0) {
    const room = xMax() - xMin()
    // un perchoir trop court pour s'étirer : il reste enroulé et se contente de bouger la tête
    if (room < N * S.sp * 0.4) { if (mode !== 'rest') startRest(now); restUntil = now + 3000; return }
    if (mode !== 'roam') {
      // le chemin repart du corps tel qu'il est (enroulé, il se déroule en suivant ses propres spires)
      pn = 0; ph = PM - 1
      for (let i = N - 1; i >= 0; i--) pathPush(X[i], Z[i])
      head = Math.atan2(Z[0] - Z[2], X[0] - X[2])
    }
    mode = 'roam'
    const hx = X[0]
    if (away) dir = away
    else dir = hx - xMin() < room * 0.35 ? 1 : xMax() - hx < room * 0.35 ? -1 : Math.random() < 0.5 ? -1 : 1
    const span = fast ? room : room * (0.35 + Math.random() * 0.45)
    tx = Math.max(xMin() + S.R, Math.min(xMax() - S.R, hx + dir * span))
    speed = fast ? 4.2 * S.k : (0.9 + Math.random() * 0.4) * S.k
    amp = fast ? 1.25 : 1
    roamUntil = now + 9000
  }

  function startRest(now: number) {
    mode = 'rest'
    // il se couche de tout son long, la tête du côté où il allait ; enroulé seulement si la place manque
    if (canLie()) {
      lie = true
      setupLie(dir)
      restUntil = now + 6000 + Math.random() * 5000
      return
    }
    lie = false
    coilDir = -dir
    // il s'enroule derrière sa tête, sans sortir du perchoir
    coilX = Math.max(xMin() + 6.2 * S.R, Math.min(xMax() - 6.2 * S.R, X[0] - dir * 1.2 * S.R))
    coilTargets()
    restUntil = now + 1800 + Math.random() * 2400
  }

  // ---------- pointeur ----------
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return // au doigt, pas de survol : il ne suit pas
    const now = performance.now(), dt = Math.max(8, now - mouse.t)
    mouse.vx = (e.clientX - mouse.x) / dt; mouse.vy = (e.clientY - mouse.y) / dt
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = now; mouse.on = true
    wake()
  }, { passive: true })
  document.addEventListener('pointerleave', () => { mouse.on = false })

  const nearestSeg = (x: number, y: number) => {
    let best = 0, bd = 1e9
    for (let i = 0; i < N; i++) { const d = (SX[i] - x) ** 2 + (SY[i] - y) ** 2; if (d < bd) { bd = d; best = i } }
    return best
  }
  el.addEventListener('pointerdown', (e) => {
    say('Hé !', 900)
    if (reduced) return
    grab = nearestSeg(e.clientX, e.clientY)
    el.setPointerCapture(e.pointerId)
    gx = e.clientX - SX[grab]; gy = e.clientY - SY[grab]
    for (let i = 0; i < N; i++) { OX[i] = X[i]; OY[i] = Y[i]; OZ[i] = Z[i] }
    mode = 'drag'; hist.n = 0
    wake()
  })
  el.addEventListener('pointermove', (e) => {
    if (mode !== 'drag') return
    const i = hist.n % 6
    hist.x[i] = e.clientX; hist.y[i] = e.clientY; hist.t[i] = performance.now(); hist.n++
    mouse.x = e.clientX; mouse.y = e.clientY
  })
  const release = () => {
    if (mode !== 'drag') return
    mode = 'fly'; settle = 0
    if (hist.n > 1) {
      const a = (hist.n - Math.min(hist.n, 6)) % 6, b = (hist.n - 1) % 6
      const dt = Math.max(16, hist.t[b] - hist.t[a])
      const vx = ((hist.x[b] - hist.x[a]) / dt) * 16, vy = ((hist.y[b] - hist.y[a]) / dt) * 16
      OX[grab] = X[grab] - vx; OY[grab] = Y[grab] + vy / CT
      if (Math.hypot(vx, vy) > 12) say(LINES.thrown[Math.floor(Math.random() * LINES.thrown.length)], 1400)
    }
    grab = -1
  }
  el.addEventListener('pointerup', release)
  el.addEventListener('pointercancel', release)
  // double clic : il se dresse et darde la langue
  el.addEventListener('dblclick', () => { if (mode === 'rest' || mode === 'roam') { recoilUntil = performance.now() + 380; tongueAt = performance.now() } })

  // réplique selon la section visible
  let current = 'rise'
  const setAct = (id: string) => {
    if (id === current) return
    current = id
    if (id.startsWith('projet:')) id = 'projet'
    const l = LINES[id]
    if (l) say(l[Math.floor(Math.random() * l.length)])
  }
  addEventListener('act', (e) => setAct((e as CustomEvent<string>).detail))
  const io = new IntersectionObserver((ents) => {
    for (const en of ents) if (en.isIntersecting) setAct((en.target as HTMLElement).id)
  }, { threshold: 0.35 })
  document.querySelectorAll('#ia, #cv, #contact').forEach((s) => io.observe(s))
  setTimeout(() => say(LINES.rise[0], 2600), 2400)

  // ---------- simulation ----------
  /** suivi en chaîne : chaque anneau se place à la bonne distance du précédent (le corps suit le chemin de la tête) */
  function follow(from: number, yRelax: number, ground: boolean) {
    for (let i = from; i < N; i++) {
      if (ground) Y[i] += (S.yM * lift * LIFT[i] - Y[i]) * yRelax
      const dx = X[i] - X[i - 1], dy = Y[i] - Y[i - 1], dz = Z[i] - Z[i - 1]
      const l = Math.hypot(dx, dy, dz) || 1, L = S.sp * LENK[i - 1]
      X[i] = X[i - 1] + (dx / l) * L; Y[i] = Y[i - 1] + (dy / l) * L; Z[i] = Z[i - 1] + (dz / l) * L
    }
  }
  /** orienter la tête : le deuxième anneau se place derrière le museau, dans l'axe voulu */
  function aim(ax: number, ay: number, az: number) {
    const l = Math.hypot(ax, ay, az) || 1, L = S.sp * LENK[0]
    X[1] += (X[0] - (ax / l) * L - X[1]) * 0.35; Y[1] += (Y[0] - (ay / l) * L - Y[1]) * 0.35; Z[1] += (Z[0] - (az / l) * L - Z[1]) * 0.35
  }
  /** la direction du pointeur depuis la tête, en monde */
  const pointerNear = (r: number) => mouse.on && Math.hypot(mouse.x - SX[0], mouse.y - SY[0]) < r

  function step(now: number, dt: number) {
    const t = now / 1000
    breath = Math.sin(t * 1.7)
    const kx = 1 - Math.pow(1 - 0.12, dt)
    const near = pointerNear(240 * S.k + 60)
    const close = pointerNear(64 * S.k + 18)
    // le jeu : une approche rapide et il esquive (une approche lente et douce peut l'attraper)
    if (close && mode !== 'drag' && mode !== 'fly' && mode !== 'transit' && now > dodgeCd && now - mouse.t < 90 && Math.hypot(mouse.vx, mouse.vy) > 0.55) {
      dodgeCd = now + 1400
      recoilUntil = now + 170
      dashUntil = now + 900
      tongueAt = now + 120
      if (Math.random() < 0.45) say(LINES.dodge[Math.floor(Math.random() * LINES.dodge.length)], 1100)
    }
    if (recoilUntil && now >= recoilUntil && now < dashUntil && mode !== 'drag' && mode !== 'fly') {
      const away = mouse.x < SX[0] ? 1 : -1
      startRoam(now, true, away)
      recoilUntil = 0
    }
    const recoiling = now < recoilUntil

    if (mode === 'rest') {
      rise += (1 - rise) * (1 - Math.pow(1 - 0.03, dt))
      // au repos, les spires tournent lentement d'un côté puis de l'autre : il se réinstalle dans son nœud ;
      // allongé, l'onde du corps glisse à peine (il respire, il se réinstalle)
      if (lie) lieTargets(t)
      else { spin = Math.sin(t * 0.23) * 0.45; coilTargets() }
      // les spires rejoignent leur place (la queue d'abord, la tête en dernier : il s'enroule)
      for (let i = 9; i < N; i++) {
        const kk = kx * (0.45 + 0.55 * (i / N))
        X[i] += (TXc[i] - X[i]) * kk; Y[i] += (TYc[i] - Y[i]) * kk; Z[i] += (TZc[i] - Z[i]) * kk
      }
      // la tête : au-dessus des spires, elle se balance et respire ; elle regarde le pointeur s'il est proche
      if (now > lookAt) {
        lookAt = now + 1800 + Math.random() * 2600
        lkx = (Math.random() * 2 - 1) * 1.3; lky = 0.7 + Math.random() * 0.3; lkz = (Math.random() * 2 - 1) * 0.7
      }
      let hx = coilX + (coilDir * -0.4 + lkx) * S.R + Math.sin(t * 0.7) * 0.3 * S.R
      let hy = (S.yM * (lky + 0.04 * breath)) * rise
      let hz = (lkz - 0.3) * S.R + Math.cos(t * 0.53) * 0.3 * S.R
      let ax = lkx >= 0 ? 1 : -1, ay = 0.05, az = 0.3 + lkz * 0.4
      if (lie) {
        // allongé : la tête au bout du cou, levée à mi-hauteur, de profil (on voit l'œil et la langue) ; elle
        // tourne un peu de temps en temps
        const th = lkx * 0.4
        hx = lieX + lieDir * neckReach() * (0.9 + 0.04 * breath) + lkx * 0.3 * S.R
        hy = S.yM * (0.8 + 0.12 * lky + 0.03 * breath) * rise
        hz = lkz * 0.45 * S.R
        ax = lieDir * Math.cos(th); ay = -0.06 + 0.04 * Math.sin(t * 0.8); az = Math.sin(th) * 0.7 + 0.12
      }
      if (near && !recoiling) {
        const wx = mouse.x - SX[0], wy = (baseY - mouse.y) / CT - Y[0]
        hx += Math.max(-1.2, Math.min(1.2, wx / 160)) * S.R
        hy = Math.min(S.yM, hy + 0.12 * S.R)
        ax = wx; ay = wy * 0.6; az = 60
      }
      if (recoiling) { hx -= Math.sign(mouse.x - SX[0]) * 1.3 * S.R; hy = S.yM; ax = mouse.x - SX[0]; ay = 0; az = 20 }
      X[0] += (hx - X[0]) * kx * 1.4; Y[0] += (hy - Y[0]) * kx * 1.4; Z[0] += (hz - Z[0]) * kx * 1.4
      aim(ax, ay, az)
      // le cou relie la tête aux spires : deux passes de FABRIK (de la tête vers le corps, puis l'inverse)
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 2; i <= 8; i++) {
          const dx = X[i] - X[i - 1], dy = Y[i] - Y[i - 1], dz = Z[i] - Z[i - 1]
          const l = Math.hypot(dx, dy, dz) || 1, L = S.sp * LENK[i - 1]
          X[i] = X[i - 1] + (dx / l) * L; Y[i] = Y[i - 1] + (dy / l) * L; Z[i] = Z[i - 1] + (dz / l) * L
        }
        for (let i = 8; i >= 2; i--) {
          const dx = X[i] - X[i + 1], dy = Y[i] - Y[i + 1], dz = Z[i] - Z[i + 1]
          const l = Math.hypot(dx, dy, dz) || 1, L = S.sp * LENK[i]
          X[i] = X[i + 1] + (dx / l) * L; Y[i] = Y[i + 1] + (dy / l) * L; Z[i] = Z[i + 1] + (dz / l) * L
        }
      }
      if (!reduced && now > restUntil && !near) startRoam(now)
    } else if (mode === 'roam') {
      // la reptation : le cap de la tête oscille autour de la direction voulue, la tête trace un chemin sinueux
      // et chaque anneau s'y pose (l'onde reste en place sur le sol, le corps y glisse, comme un vrai serpent)
      const fast = now < dashUntil
      if (!fast && speed > 1.5 * S.k) speed += (1.25 * S.k - speed) * 0.04 * dt
      const watching = near && !fast
      const paused = now < pauseUntil
      const v = paused ? 0 : speed * (watching ? 0.3 : 1) * dt
      phase += (v / (S.sp * 17)) * Math.PI * 2
      // cap voulu : vers la cible, une ondulation, et un rappel quand il s'écarte trop vers l'avant ou le fond
      const want = (dir > 0 ? 0 : Math.PI) + Math.sin(phase) * 1.05 * amp * dir - (Z[0] / S.Zm) * 0.9 * dir
      let dh = want - head
      dh = Math.atan2(Math.sin(dh), Math.cos(dh))
      head += Math.max(-0.11 * dt, Math.min(0.11 * dt, dh))
      X[0] += Math.cos(head) * v; Z[0] += Math.sin(head) * v
      lift += ((watching || paused ? 0.85 : fast ? 0.3 : 0.45) - lift) * 0.06 * dt
      Y[0] += (S.yM * lift * (0.9 + 0.07 * breath) - Y[0]) * kx
      for (let i = 1; i < 9; i++) Y[i] += (S.yM * lift * LIFT[i] - Y[i]) * kx
      for (let i = 9; i < N; i++) Y[i] *= 1 - kx
      pathFollow()
      if (watching) aim(mouse.x - SX[0], ((baseY - mouse.y) / CT - Y[0]) * 0.6, 50)
      // en pause : étiré sur le sol, la tête levée, il regarde autour de lui (on lit mieux un serpent étiré qu'enroulé)
      if (paused && !watching) aim(Math.sin(t * 0.6) * 60 + dir * 40, 6 + Math.sin(t * 0.9) * 8, 30)
      if (!paused && ((tx - X[0]) * dir < 2 || now > roamUntil)) {
        const r = Math.random()
        if (r < 0.4) startRest(now)
        else if (r < 0.6) { pauseUntil = now + 1400 + Math.random() * 2200; tongueAt = now + 300; startRoam(now) }
        else startRoam(now)
      }
    } else if (mode === 'drag' || mode === 'fly') {
      // une corde : intégration de Verlet, gravité, sol du perchoir ; l'anneau attrapé suit le doigt
      const gr = 0.55 * dt * dt
      for (let i = 0; i < N; i++) {
        if (i === grab) continue
        const vx = (X[i] - OX[i]) * 0.985, vy = (Y[i] - OY[i]) * 0.985, vz = (Z[i] - OZ[i]) * 0.9
        OX[i] = X[i]; OY[i] = Y[i]; OZ[i] = Z[i]
        X[i] += vx; Y[i] += vy - gr; Z[i] += vz - Z[i] * 0.02
      }
      if (grab >= 0) {
        OX[grab] = X[grab]; OY[grab] = Y[grab]
        X[grab] = mouse.x - gx
        Y[grab] = (baseY - (mouse.y - gy) + Z[grab] * ST) / CT
        Z[grab] *= 0.9
      }
      for (let it = 0; it < 4; it++) {
        for (let i = 1; i < N; i++) {
          const dx = X[i] - X[i - 1], dy = Y[i] - Y[i - 1], dz = Z[i] - Z[i - 1]
          const l = Math.hypot(dx, dy, dz) || 1, L = S.sp * LENK[i - 1]
          const e = (l - L) / l * 0.5
          const wa = i - 1 === grab ? 0 : i === grab ? 2 : 1, wb = i === grab ? 0 : i - 1 === grab ? 2 : 1
          X[i - 1] += dx * e * wa; Y[i - 1] += dy * e * wa; Z[i - 1] += dz * e * wa
          X[i] -= dx * e * wb; Y[i] -= dy * e * wb; Z[i] -= dz * e * wb
        }
        for (let i = 0; i < N; i++) {
          if (Y[i] < 0) { Y[i] = 0; OX[i] += (X[i] - OX[i]) * 0.25; OZ[i] += (Z[i] - OZ[i]) * 0.25 }
          if (mode === 'fly') {
            if (X[i] < xMin()) { X[i] = xMin(); OX[i] = X[i] + (X[i] - OX[i]) * 0.5 }
            if (X[i] > xMax()) { X[i] = xMax(); OX[i] = X[i] + (X[i] - OX[i]) * 0.5 }
          }
          const top = (baseY - 4) / CT
          if (Y[i] > top) Y[i] = top
          if (Z[i] > S.Zm) Z[i] = S.Zm; else if (Z[i] < -S.Zm) Z[i] = -S.Zm
        }
      }
      if (mode === 'fly') {
        let mv = 0
        for (let i = 0; i < N; i++) mv = Math.max(mv, Math.abs(X[i] - OX[i]) + Math.abs(Y[i] - OY[i]) + (Y[i] > 2 ? 2 : 0))
        settle = mv < 0.6 ? settle + dt : 0
        if (settle > 12) { dir = X[0] > X[3] ? 1 : -1; lift = 0.2; startRoam(now) }
      }
    } else if (mode === 'transit') {
      // d'un perchoir à l'autre : il glisse en ondulant, le corps suit le chemin de la tête
      const e = smooth(Math.min(1, (now - transT0) / transDur))
      X[0] = tsx + (ttx - tsx) * e
      Y[0] = tsy + (S.yM * 0.5 - tsy) * e + Math.sin(e * Math.PI) * S.R * 1.6
      Z[0] = tsz * (1 - e) + Math.sin(e * Math.PI * 5) * S.R * 1.1
      aim(ttx - tsx, -tsy * 0.3, Math.cos(e * Math.PI * 5) * 0.8)
      follow(2, 0.05, false)
      if (e >= 1) { lift = 0.5; dir = ttx >= tsx ? 1 : -1; startRoam(now) }
    }

    // sur le perchoir, le corps reste dans sa zone (jamais sur un texte)
    if (mode === 'rest' || mode === 'roam') {
      const a = xMin(), b = xMax()
      for (let i = 0; i < N; i++) {
        if (X[i] < a) X[i] += (a - X[i]) * 0.5; else if (X[i] > b) X[i] += (b - X[i]) * 0.5
        if (Y[i] > S.yM) Y[i] = S.yM
        if (Y[i] < 0) Y[i] = 0
        if (Z[i] > S.Zm) Z[i] = S.Zm; else if (Z[i] < -S.Zm) Z[i] = -S.Zm
      }
    } else if (mode === 'transit') {
      for (let i = 0; i < N; i++) if (Y[i] < -400) Y[i] = -400
    }

    // la langue : un coup toutes les quelques secondes, plus souvent quand on s'approche
    if (tongueT < 0 && now > tongueAt) tongueT = now
    if (tongueT >= 0 && now - tongueT > 520) { tongueT = -1; tongueAt = now + (near ? 900 : lie && mode === 'rest' ? 1400 : 2600) + Math.random() * 2200 }
    if (now > blinkAt + 130) blinkAt = now + 2800 + Math.random() * 4200
  }

  // ---------- rendu ----------
  /** projette les anneaux à l'écran et calcule le repère de chacun */
  function project() {
    for (let i = 0; i < N; i++) {
      SX[i] = X[i]; SY[i] = toScreenY(Y[i], Z[i]); SD[i] = Z[i] * CT + Y[i] * ST
      RR[i] = S.R * PROF[i] * (i > 3 && i < 20 ? 1 + 0.035 * breath : 1)
    }
    for (let i = 0; i < N; i++) {
      // tangente (de la queue vers la tête) en vue : x, y vers le haut, z vers nous
      const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1)
      const ty = Y[a] - Y[b], tz = Z[a] - Z[b]
      let vx = X[a] - X[b], vy = ty * CT - tz * ST, vz = tz * CT + ty * ST
      let l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l
      // le dos : le haut du monde, rendu perpendiculaire à la tangente
      const ux = 0, uy = CT, uz = ST
      const dt = ux * vx + uy * vy + uz * vz
      let dx = ux - dt * vx, dy = uy - dt * vy, dz = uz - dt * vz
      l = Math.hypot(dx, dy, dz)
      if (l < 0.05) { dx = 0; dy = 0; dz = 1; l = 1 }
      dx /= l; dy /= l; dz /= l
      DX[i] = dx; DY[i] = dy; DZ[i] = dz
      // le flanc : tangente × dos
      FX[i] = vy * dz - vz * dy; FY[i] = vz * dx - vx * dz; FZ[i] = vx * dy - vy * dx
    }
  }

  let ox = 0, oy = 0 // coin haut gauche du canvas (écran)
  function raster() {
    const cols = S.cols, rows = S.rows, cw = S.cw, ch = S.ch
    zbuf.fill(-1e9)
    for (let i = 0; i < N - 1; i++) {
      const ax = SX[i] - ox, ay = SY[i] - oy, bx = SX[i + 1] - ox, by = SY[i + 1] - oy
      const ra = RR[i], rb = RR[i + 1], rm = Math.max(ra, rb)
      const c0 = Math.max(0, Math.floor((Math.min(ax, bx) - rm) / cw)), c1 = Math.min(cols - 1, Math.ceil((Math.max(ax, bx) + rm) / cw))
      const r0 = Math.max(0, Math.floor((Math.min(ay, by) - rm) / ch)), r1 = Math.min(rows - 1, Math.ceil((Math.max(ay, by) + rm) / ch))
      const ex = bx - ax, ey = by - ay, ee = ex * ex + ey * ey || 1
      const da = SD[i], db = SD[i + 1]
      for (let r = r0; r <= r1; r++) {
        const py = (r + 0.5) * ch
        for (let c = c0; c <= c1; c++) {
          const px = (c + 0.5) * cw
          let t = ((px - ax) * ex + (py - ay) * ey) / ee
          t = t < 0 ? 0 : t > 1 ? 1 : t
          const qx = ax + ex * t, qy = ay + ey * t
          const rr = ra + (rb - ra) * t
          const ddx = px - qx, ddy = py - qy, d2 = ddx * ddx + ddy * ddy
          if (d2 >= rr * rr) continue
          const h = Math.sqrt(rr * rr - d2)
          const depth = da + (db - da) * t + h
          const idx = r * cols + c
          if (depth <= zbuf[idx]) continue
          zbuf[idx] = depth
          nxb[idx] = ddx / rr; nyb[idx] = -ddy / rr; nzb[idx] = h / rr
          sgb[idx] = i + t
        }
      }
    }
  }

  function draw(now: number) {
    const cols = S.cols, rows = S.rows, cw = S.cw, ch = S.ch, dpr = S.dpr
    const t = now / 1000
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.clearRect(0, 0, cv.width, cv.height)
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.font = S.font
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    // la lampe : en haut à gauche, devant ; elle tourne un peu (le reflet glisse sur les écailles)
    let lx = -0.5 + 0.22 * Math.sin(t * 0.37), ly = 0.72, lz = 0.55
    let l = Math.hypot(lx, ly, lz); lx /= l; ly /= l; lz /= l
    let hx = lx, hy = ly, hz = lz + 1
    l = Math.hypot(hx, hy, hz); hx /= l; hy /= l; hz /= l

    // l'œil : un seul glyphe citron, du côté qui nous fait face (pas d'yeux ronds de dessin animé)
    let eyeIdx = -1
    {
      const side = FZ[1] >= 0 ? 1 : -1
      const r = RR[1]
      const ex = SX[1] + (FX[1] * side * 0.62 + DX[1] * 0.42) * r + (SX[0] - SX[1]) * 0.15
      const ey = SY[1] - (FY[1] * side * 0.62 + DY[1] * 0.42) * r + (SY[0] - SY[1]) * 0.15
      const c = Math.floor((ex - ox) / cw), rr = Math.floor((ey - oy) / ch)
      if (c >= 0 && c < cols && rr >= 0 && rr < rows && zbuf[rr * cols + c] > -1e8 && Math.abs(FZ[1]) > 0.18) eyeIdx = rr * cols + c
    }

    // la masse du corps : une silhouette lisse et sombre sous les glyphes (la nuit ne passe pas entre eux)
    g.beginPath()
    for (let i = 0; i < N; i++) {
      // un disque par anneau et un entre deux anneaux : la queue fine reste un trait continu, pas un chapelet
      for (let h = 0; h < 2; h++) {
        if (h && i === N - 1) break
        const j = h ? i + 1 : i
        const x = (h ? (SX[i] + SX[j]) / 2 : SX[i]) - ox, y = (h ? (SY[i] + SY[j]) / 2 : SY[i]) - oy
        const r = (h ? (RR[i] + RR[j]) / 2 : RR[i]) * 1.04
        g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2)
      }
    }
    g.fillStyle = UNDER
    g.fill()
    const back = ramps.back, pat = ramps.pat, belly = ramps.belly
    const top = RAMP_N - 1
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c
        const z0 = zbuf[idx]
        if (z0 < -1e8) continue
        const nx = nxb[idx], ny = nyb[idx], nz = nzb[idx]
        const s = sgb[idx], si = Math.min(N - 1, Math.round(s))
        // éclairage : diffus enveloppant, reflet net, liseré de contre-jour sur le bord
        const dif = Math.max(0, nx * lx + ny * ly + nz * lz)
        const spec = Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), 26)
        // le reflet du marais remonte un peu sous le ventre (sinon le dessous disparaît dans la nuit)
        const rim = Math.pow(1 - nz, 3) * 0.16 + Math.pow(Math.max(0, -ny), 2) * 0.3
        // occlusion : une case juste derrière une partie plus proche du corps s'assombrit (le volume se détache)
        let ao = 1
        const zl = c > 0 ? zbuf[idx - 1] : -1e9, zr = c < cols - 1 ? zbuf[idx + 1] : -1e9
        const zu = r > 0 ? zbuf[idx - cols] : -1e9, zd = r < rows - 1 ? zbuf[idx + cols] : -1e9
        const gap = S.R * 0.7
        if (zl - z0 > gap || zr - z0 > gap || zu - z0 > gap || zd - z0 > gap) continue // un vrai liseré sombre : les boucles se détachent
        else {
          // deux spires qui se touchent : celle de derrière prend l'ombre de celle de devant
          const s0 = sgb[idx], g2 = S.R * 0.2
          if ((zu - z0 > g2 && Math.abs(sgb[idx - cols] - s0) > 5) || (zd - z0 > g2 && Math.abs(sgb[idx + cols] - s0) > 5)
            || (zl - z0 > g2 && Math.abs(sgb[idx - 1] - s0) > 5) || (zr - z0 > g2 && Math.abs(sgb[idx + 1] - s0) > 5)) continue
        }
        // repère de l'anneau : dos, flanc, ventre
        const dd = nx * DX[si] + ny * DY[si] + nz * DZ[si]
        const ff = nx * FX[si] + ny * FY[si] + nz * FZ[si]
        const v = Math.atan2(ff, dd) / Math.PI // 0 sur l'arête du dos, ±1 sous le ventre
        const u = s * 0.62 // les écailles avancent avec le corps
        const isBelly = Math.abs(v) > 0.62 && si > 1
        // motif du dos : une chaîne de losanges sombres, bordés de clair
        const tri = Math.abs((u * 0.42) % 1 - 0.5) * 2
        const dia = Math.abs(v) - 0.5 * (1 - tri)
        const inPat = dia < 0 && si > 3 && si < N - 3
        const border = Math.abs(dia) < 0.07 && si > 3 && si < N - 3
        let lum = 0.07 + Math.pow(dif, 1.5) * 0.85 + spec * 0.7 + rim + (border ? 0.08 : 0)
        lum *= ao
        if (si <= 2) lum *= 1.04
        // trame d'écailles en quinconce : le joint entre deux écailles est plus sombre que l'écaille
        const sv = Math.floor((v + 1) * 2.5), su = Math.floor(u + (sv & 1) * 0.5)
        const joint = !isBelly && ((su + sv) & 1) === 0
        if (joint) lum *= 0.82
        lum = lum < 0 ? 0 : lum > 1 ? 1 : lum
        const ri = (lum * top) | 0
        const col = isBelly ? belly[ri] : inPat ? pat[ri] : back[ri]
        // le caractère : le bord suit la pente, sinon le niveau de lumière et l'écaille (en quinconce)
        let glyph: string
        const edge = zl < -1e8 || zr < -1e8 || zu < -1e8 || zd < -1e8
        if (idx === eyeIdx) continue
        // sur le bord gauche ou droit d'un tronçon, une parenthèse suit la courbe du tube
        const eg = edge && nz < 0.4 && Math.abs(nx) > 0.8 ? (nx > 0 ? ')' : '(') : ''
        if (eg) glyph = eg
        else if (s < 1.25 && dd < 0.02 && dd > -0.5 && Math.abs(ff) > 0.5) {
          // la commissure : un trait sombre le long de la mâchoire, du museau vers l'arrière de la tête
          g.fillStyle = back[(ri * 0.35) | 0]
          g.fillText('-', (c + 0.5) * cw, (r + 0.5) * ch)
          continue
        } else {
          const lv = Math.min(9, Math.max(0, Math.round(lum * 9.4 - 0.3)))
          if (isBelly) glyph = BELLY[lv]
          else glyph = (joint ? SCALE_B : SCALE_A)[lv]
        }
        g.fillStyle = col
        g.fillText(glyph, (c + 0.5) * cw, (r + 0.5) * ch)
      }
    }
    // l'œil, puis la langue (magenta, fourchue), avec leur propre lueur
    const blink = now > blinkAt && now < blinkAt + 130
    if (eyeIdx >= 0) {
      const c = eyeIdx % cols, r = (eyeIdx / cols) | 0
      g.fillStyle = blink ? ramps.back[20] : tint ?? EYE
      g.shadowColor = tint ?? EYE; g.shadowBlur = blink ? 0 : 6
      g.fillText(blink ? '-' : '•', (c + 0.5) * cw, (r + 0.5) * ch)
      g.shadowBlur = 0
    }
    if (tongueT >= 0) {
      const k = (now - tongueT) / 520
      const ext = Math.sin(Math.min(1, k) * Math.PI) * (0.75 + 0.25 * Math.sin(k * 40))
      const n = Math.round(ext * 3.4)
      if (n > 0) {
        let ax = SX[0] - SX[1], ay = SY[0] - SY[1]
        const al = Math.hypot(ax, ay) || 1; ax /= al; ay /= al
        const ang = Math.atan2(ay, ax)
        g.fillStyle = TONGUE; g.shadowColor = TONGUE; g.shadowBlur = 5
        const sx0 = SX[0] - ox + ax * RR[0] * 0.9, sy0 = SY[0] - oy + ay * RR[0] * 0.9
        for (let j = 1; j <= n; j++) {
          const px = sx0 + ax * cw * (j - 0.4), py = sy0 + ay * cw * (j - 0.4)
          g.setTransform(dpr * Math.cos(ang), dpr * Math.sin(ang), -dpr * Math.sin(ang), dpr * Math.cos(ang), px * dpr, py * dpr)
          g.fillText(j === n ? '<' : '-', 0, 0)
        }
        g.shadowBlur = 0
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
    }
    // la lueur : le rendu réduit au quart, rajouté par-dessus
    gg.globalCompositeOperation = 'copy'
    gg.imageSmoothingEnabled = true
    gg.drawImage(cv, 0, 0, glow.width, glow.height)
    // l'ombre au sol, derrière le corps (plus pâle quand il est en l'air)
    g.globalCompositeOperation = 'destination-over'
    for (let i = 2; i < N; i += 3) {
      const a = Math.max(0, 1 - Y[i] / (S.yM * 1.6))
      if (a <= 0.02) continue
      const sx = X[i] - ox, sy = toScreenY(0, Z[i]) - oy + RR[i] * 0.55
      const w = RR[i] * 3.2 * (1 + Y[i] / S.yM), h = RR[i] * 1.5
      g.globalAlpha = a * 0.75
      g.drawImage(shadowImg, sx - w / 2, sy - h / 2, w, h)
    }
    g.globalAlpha = 0.38
    g.globalCompositeOperation = 'lighter'
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.drawImage(glow, 0, 0, cv.width, cv.height)
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
  }

  // ---------- placement dans la page ----------
  let elX = NaN, elY = NaN, elW = 0, elH = 0, cvX = NaN, cvY = NaN, bubX = NaN, bubY = NaN, op = -1
  let bbL = 0, bbT = 0, bbR = 0, bbB = 0
  function bbox() {
    bbL = 1e9; bbT = 1e9; bbR = -1e9; bbB = -1e9
    for (let i = 0; i < N; i++) {
      const r = RR[i]
      if (SX[i] - r < bbL) bbL = SX[i] - r
      if (SX[i] + r > bbR) bbR = SX[i] + r
      if (SY[i] - r < bbT) bbT = SY[i] - r
      if (SY[i] + r > bbB) bbB = SY[i] + r
    }
  }
  function place(d: Dock, vis: boolean, now: number) {
    // le canvas suit le corps, calé sur la grille de cases du perchoir (les caractères ne frétillent pas)
    const cx = (bbL + bbR) / 2, cy = (bbT + bbB) / 2
    const nx = d.x1 + Math.round((cx - S.cvW / 2 - d.x1) / S.cw) * S.cw
    const ny = d.y + Math.round((cy - S.cvH / 2 - d.y) / S.ch) * S.ch
    ox = nx; oy = ny
    if (nx !== cvX || ny !== cvY) { cvX = nx; cvY = ny; cv.style.transform = `translate(${nx.toFixed(1)}px, ${ny.toFixed(1)}px)` }
    // la boîte (prise, contrôle des textes) colle au corps
    const x = Math.floor(bbL), y = Math.floor(bbT), w = Math.ceil(bbR) - x, h = Math.ceil(bbB) - y
    if (x !== elX || y !== elY) { elX = x; elY = y; el.style.transform = `translate(${x}px, ${y}px)` }
    if (w !== elW || h !== elH) { elW = w; elH = h; el.style.width = w + 'px'; el.style.height = h + 'px' }
    if (!vis) return
    // bulle : seulement si elle tient dans la zone libre
    const bw = bub.offsetWidth, bh = bub.offsetHeight || 34
    const hx = SX[0]
    let bx = 0, by = 0, fits = false
    if (d.bubble === 'above') {
      bx = Math.min(Math.min(W, d.bx2 ?? W) - bw - 8, Math.max(Math.max(8, d.bx1 ?? 8), hx - bw / 2))
      by = bbT - bh - 6
      fits = by >= d.top && bx >= (d.bx1 ?? 0) - 0.5 && bx + bw <= (d.bx2 ?? W) + 0.5
    } else if (d.bubble === 'side') {
      bx = bbR + 8; by = (bbT + bbB) / 2 - bh / 2
      fits = bx + bw <= (d.bx2 ?? d.x2)
    }
    const bxi = Math.round(bx), byi = Math.round(by)
    if (bxi !== bubX || byi !== bubY) { bubX = bxi; bubY = byi; bub.style.transform = `translate(${bxi}px, ${byi}px)` }
    bub.style.visibility = fits && mode !== 'transit' ? '' : 'hidden'
    if (now > talkUntil) bub.classList.remove('show')
  }

  /** une image : perchoir, simulation, rendu, placement */
  function update(now = performance.now()) {
    const d = dock
    if (d && d.id !== sizedFor) { sizedFor = d.id; if (measure()) relayout = true }
    const vis = !!d && d.x2 - d.x1 >= S.w && d.y - S.h >= d.top && d.y <= H
    const dtf = lastT ? Math.min(3, (now - lastT) / 16.7) : 1
    lastT = now
    if (vis && (d!.id !== dockId || relayout)) {
      const prevVisible = dockId !== '' && shown > 0.5 && !relayout
      const newBase = baseFor(d!)
      const dist = Math.hypot(X[0] - (d!.x1 + d!.x2) / 2, toScreenY(Y[0], Z[0]) - newBase)
      if (prevVisible && !reduced && dist < 560 && mode !== 'drag') {
        // il glisse vers le nouveau perchoir : on garde sa place à l'écran, puis la tête mène le corps
        const dy = (newBase - baseY) / CT
        for (let i = 0; i < N; i++) Y[i] += dy
        baseY = newBase
        const room = d!.x2 - d!.x1
        mode = 'transit'; transT0 = now
        tsx = X[0]; tsy = Y[0]; tsz = Z[0]
        ttx = Math.max(d!.x1 + 6.2 * S.R, Math.min(d!.x2 - 6.2 * S.R, d!.x1 + room * 0.7))
        transDur = Math.min(950, Math.max(420, dist * 1.6))
      } else placeCoiled(d!)
      dockId = d!.id; relayout = false; lastX = NaN; dirty = true
    }
    if (!vis) dockId = ''
    shown += ((vis ? 1 : 0) - shown) * (reduced ? 1 : 1 - Math.pow(0.75, dtf))
    const oq = shown < 0.004 ? 0 : shown > 0.996 ? 1 : Math.round(shown * 100) / 100
    if (oq !== op) { op = oq; const o = String(oq); cv.style.opacity = o; el.style.opacity = o }
    const pe = vis ? 'auto' : 'none'
    if (el.style.pointerEvents !== pe) el.style.pointerEvents = pe
    if (!vis) { bub.classList.remove('show'); bub.style.visibility = 'hidden'; lastX = NaN; return shown > 0.004 }
    // porté par son perchoir quand la page défile ou que la carte glisse
    if (lastX === lastX && mode !== 'drag') {
      const ddx = d!.x1 - lastX, ddy = d!.y - lastY
      if (ddx || ddy) { for (let i = 0; i < N; i++) { X[i] += ddx; OX[i] += ddx }; if (ddx) for (let i = 0; i < PM; i++) PHX[i] += ddx; baseY += ddy; if (mode === 'rest') { coilX += ddx; lieX += ddx }; tx += ddx; tsx += ddx; ttx += ddx }
    }
    lastX = d!.x1; lastY = d!.y
    if (mode === 'rest' || mode === 'roam') ground(d!, reduced ? 1 : 1 - Math.pow(0.85, dtf))
    if (!reduced) step(now, dtf)
    else if (dirty && lie) { lieTargets(0); for (let i = 9; i < N; i++) { X[i] = TXc[i]; Y[i] = TYc[i]; Z[i] = TZc[i] }; X[0] = lieX + lieDir * neckReach() * 0.9; Y[0] = S.yM * 0.6; Z[0] = S.R * 0.1; X[1] = X[0] - lieDir * S.sp * LENK[0]; Y[1] = Y[0] - 1; Z[1] = Z[0]; for (let p = 0; p < 3; p++) { for (let i = 2; i <= 8; i++) { const dx = X[i] - X[i - 1], dy = Y[i] - Y[i - 1], dz = Z[i] - Z[i - 1]; const l = Math.hypot(dx, dy, dz) || 1; X[i] = X[i - 1] + dx / l * S.sp; Y[i] = Y[i - 1] + dy / l * S.sp; Z[i] = Z[i - 1] + dz / l * S.sp } for (let i = 8; i >= 2; i--) { const dx = X[i] - X[i + 1], dy = Y[i] - Y[i + 1], dz = Z[i] - Z[i + 1]; const l = Math.hypot(dx, dy, dz) || 1; X[i] = X[i + 1] + dx / l * S.sp; Y[i] = Y[i + 1] + dy / l * S.sp; Z[i] = Z[i + 1] + dz / l * S.sp } } }
    else if (dirty) { coilTargets(); for (let i = 9; i < N; i++) { X[i] = TXc[i]; Y[i] = TYc[i]; Z[i] = TZc[i] }; X[0] = coilX + coilDir * -0.4 * S.R; Y[0] = S.yM * 0.8; Z[0] = S.R * 0.6; X[1] = X[0] + coilDir * S.sp * LENK[0]; Y[1] = Y[0] - 1; Z[1] = Z[0]; for (let p = 0; p < 3; p++) { for (let i = 2; i <= 8; i++) { const dx = X[i] - X[i - 1], dy = Y[i] - Y[i - 1], dz = Z[i] - Z[i - 1]; const l = Math.hypot(dx, dy, dz) || 1; X[i] = X[i - 1] + dx / l * S.sp; Y[i] = Y[i - 1] + dy / l * S.sp; Z[i] = Z[i - 1] + dz / l * S.sp } for (let i = 8; i >= 2; i--) { const dx = X[i] - X[i + 1], dy = Y[i] - Y[i + 1], dz = Z[i] - Z[i + 1]; const l = Math.hypot(dx, dy, dz) || 1; X[i] = X[i + 1] + dx / l * S.sp; Y[i] = Y[i + 1] + dy / l * S.sp; Z[i] = Z[i + 1] + dz / l * S.sp } } }
    project()
    bbox()
    place(d!, vis, now)
    // mouvement réduit : on ne redessine que si la pose change (taille, teinte, perchoir), le reste est un déplacement
    if (!reduced || dirty) { if (fontReady || !reduced) { raster(); draw(now) }; dirty = false }
    return true
  }

  function tick(now: number) {
    if (!update(now)) { running = false; lastT = 0; return }
    requestAnimationFrame(tick)
  }
  function wake() {
    if (reduced || running) return
    running = true
    requestAnimationFrame(tick)
  }

  return {
    /** perchoir : x1-x2 la zone où il vit, y le sol, top la limite haute de la zone libre (lui et sa bulle),
     *  bx1-bx2 la largeur libre pour la bulle (par défaut x1-x2 si 'side', l'écran si 'above'). */
    setDock: (d: Dock | null) => {
      dock = d
      if (!d) bub.classList.remove('show')
      if (reduced) update()
      else if (d) wake()
    },
    setTint: (c: string | null) => {
      if (c === tint) return
      tint = c
      ramps = { back: ramp(BACK_STOPS, c), pat: ramp(PAT_STOPS, c), belly: ramp(BELLY_STOPS, c) }
      dirty = true
    },
    say,
    /** hauteur de la zone qu'il occupe (px), pour les perchoirs */
    h: () => S.h,
  }
}
