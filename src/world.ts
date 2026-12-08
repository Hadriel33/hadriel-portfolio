// Le monde : une seule scène three.js, rendue en glyphes (ASCII), que la caméra traverse au scroll.
// Acte 1 : l'objet HD monte et se démonte. Acte 2 : travelling vers la droite, un monument par projet.
// Acte 3 : zoom dans le monolithe ; la grille de glyphes s'affine jusqu'au rendu net.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { LAYERS, PROJECTS } from './content'

// Rampe de luminance : du vide au bloc plein. Les deux derniers (▒ ▓) sont des trames pixel de Departure Mono :
// les zones très claires deviennent des aplats tramés, comme dans un jeu en glyphes.
const RAMP = ' .·:-=+*01x#▒▓'
// Contours (méthode d'Acerola : on oriente le glyphe selon le bord détecté). Dessinés au trait, d'un bord
// de cellule à l'autre, pour que les contours se raccordent en lignes continues.
const EDGES = 4 // │ ─ ╱ ╲
const ATLAS = RAMP.length + EDGES
export const X0 = 16 // premier monument
export const DX = 13 // écart entre monuments
export const XM = X0 + DX * PROJECTS.length + 2 // monolithe

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ss = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t) }
const sss = (t: number) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10) }
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// ---------- découpage du scroll (0..1 sur la scène collante) ----------
export const T = { rise: [0, 0.08], open: [0.05, 0.17], go: [0.17, 0.23], travel: [0.23, 0.8], zoom: [0.8, 0.985] } as const
export const seg = (p: number, k: keyof typeof T) => clamp((p - T[k][0]) / (T[k][1] - T[k][0]))
/** position du travelling en « monuments » (0..n-1). Chaque monument a un vrai temps de repos :
 *  22 % du trajet de part et d'autre de l'arrêt, la caméra ne bouge pas (temps « repos » de la DA). */
export function travelU(p: number) {
  const n = PROJECTS.length - 1
  const u = seg(p, 'travel') * n
  const i = Math.min(n - 1, Math.floor(u))
  return i + sss((u - i - 0.22) / 0.56)
}
/** 0 à l'arrêt, 1 au milieu du passage entre deux monuments */
export const passage = (u: number) => { const k = u - Math.floor(u); return 4 * k * (1 - k) }
export const FONT_D = '"Mona Sans Variable", "Arial Narrow", sans-serif'
export const FONT_M = '"Departure Mono", ui-monospace, monospace'

function glyphAtlas(cell = 48) {
  const c = document.createElement('canvas')
  c.width = cell * ATLAS
  c.height = cell
  const g = c.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#fff'
  // Departure Mono : une mono pixel, le monde a l'air d'un jeu en glyphes (règle DA « le rendu en glyphes »)
  g.font = `400 ${cell * 0.92}px ${FONT_M}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (let i = 0; i < RAMP.length; i++) g.fillText(RAMP[i], i * cell + cell / 2, cell * 0.54)
  g.strokeStyle = '#fff'
  g.lineWidth = Math.round(cell * 0.13)
  g.lineCap = 'square'
  const o = RAMP.length * cell, m = cell / 2
  const line = (k: number, x1: number, y1: number, x2: number, y2: number) => { g.beginPath(); g.moveTo(o + k * cell + x1, y1); g.lineTo(o + k * cell + x2, y2); g.stroke() }
  line(0, m, 0, m, cell) // │
  line(1, 0, m, cell, m) // ─
  line(2, 0, cell, cell, 0) // ╱
  line(3, 0, 0, cell, cell) // ╲
  const t = new THREE.CanvasTexture(c)
  t.minFilter = THREE.LinearFilter
  return t
}

function canvasTex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const faceTexture = () => canvasTex(256, 384, (g) => {
  g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 256, 384)
  g.strokeStyle = '#1a1220'; g.lineWidth = 6; g.strokeRect(22, 22, 212, 340)
  g.fillStyle = '#1a1220'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `900 150px ${FONT_D}`
  g.fillText('H', 128, 128); g.fillText('D', 128, 262); g.fillRect(60, 196, 136, 6)
  g.font = `400 22px ${FONT_M}`; g.fillText('HD-26 · 0/1', 128, 336)
})
// L'écran du monolithe est un aperçu de la salle de contrôle (même grille que la section #room) :
// à la fin de la plongée, il remplit l'écran net, puis la vraie salle monte à sa place.
const screenTexture = () => canvasTex(1600, 1000, (g) => {
  const R = (x: number, y: number, w: number, h: number, r = 18) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
  g.fillStyle = '#000'; g.fillRect(0, 0, 1600, 1000)
  g.fillStyle = '#f2efe8'; g.font = `850 64px ${FONT_D}`; g.textBaseline = 'alphabetic'
  ;(g as CanvasRenderingContext2D & { fontStretch: string }).fontStretch = 'expanded'
  g.fillText('Salle de contrôle', 60, 110)
  const tile = (x: number, y: number, w: number, h: number, title: string, draw: () => void) => {
    R(x, y, w, h); g.fillStyle = '#0f0d17'; g.fill(); g.strokeStyle = '#2a2735'; g.lineWidth = 2; g.stroke()
    const grad = g.createLinearGradient(x, 0, x + w, 0)
    ;['#ff2bd6', '#ffb800', '#2bff88', '#22d3ff', '#9d3bff'].forEach((c, i) => grad.addColorStop(i / 4, c))
    g.fillStyle = grad; g.fillRect(x + 1, y + 1, w - 2, 3)
    g.fillStyle = '#f2efe8'; g.font = `750 26px ${FONT_D}`; g.fillText(title, x + 24, y + 48)
    draw()
  }
  const c0 = 60, cw = 357, gap = 14, row = 160, rh = 260
  tile(c0, row, cw * 2 + gap, rh * 2 + gap, 'Écho au travail', () => {
    g.font = `400 22px ${FONT_M}`
    const L: [string, string][] = [['#ff2bd6', '› prépare les relances de la semaine'], ['#6edaff', '» score_risque() → E-018 : 72 / 100'], ['#6edaff', '» temps_forts(octobre) → Octobre Rose'], ['#e8e4f0', '│ Je propose un challenge Octobre Rose.'], ['#ffb800', '░ brouillon : à valider'], ['#d9ef3a', '■ validé par un humain']]
    L.forEach(([c, t], i) => { g.fillStyle = c; g.fillText(t, c0 + 30, row + 110 + i * 52) })
  })
  const bars = (x: number, y: number, vals: [number, string][]) => vals.forEach(([v, c], i) => { g.fillStyle = '#1c1a26'; g.fillRect(x, y + i * 44, 300, 20); g.fillStyle = c; g.fillRect(x, y + i * 44, 3 * v, 20) })
  const x2 = c0 + (cw + gap) * 2
  tile(x2, row, cw, rh, 'Fiabilité de l’agent', () => { g.fillStyle = '#f2efe8'; g.font = `850 84px ${FONT_D}`; g.fillText('98 %', x2 + 24, row + 150); g.strokeStyle = '#d9ef3a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x2 + 24, row + 230); g.lineTo(x2 + 140, row + 230); g.lineTo(x2 + 140, row + 200); g.lineTo(x2 + 240, row + 200); g.lineTo(x2 + 240, row + 175); g.lineTo(x2 + 330, row + 175); g.stroke() })
  const x3 = x2 + cw + gap
  tile(x3, row, cw, rh, 'Paid : trafic et achats', () => bars(x3 + 24, row + 110, [[35, '#ff2bd6'], [12, '#d9ef3a']]))
  tile(x2, row + rh + gap, cw * 2 + gap, rh, 'Compagnon IA de Rhinov', () => { g.fillStyle = '#f2efe8'; g.font = `850 60px ${FONT_D}`; ['64 388', '7,06 %', '4,17 / 5'].forEach((t, i) => g.fillText(t, x2 + 24 + i * 240, row + rh + gap + 150)) })
  const row3 = row + (rh + gap) * 2
  tile(c0, row3, cw * 2 + gap, 230, 'Un client suivi revient trois fois plus', () => {
    g.font = `400 22px ${FONT_M}`
    for (let k = 0; k < 2; k++) for (let j = 0; j < 100; j++) { g.fillStyle = j < (k ? 18 : 59) ? (k ? '#ff2bd6' : '#d9ef3a') : '#2c2938'; g.fillText(j < (k ? 18 : 59) ? '1' : '0', c0 + 24 + k * 365 + (j % 20) * 16, row3 + 90 + Math.floor(j / 20) * 24) }
  })
  tile(x2, row3, cw, 230, 'Tri « Pour moi »', () => bars(x2 + 24, row3 + 100, [[97, '#d9ef3a'], [73, '#6edaff']]))
  tile(x3, row3, cw, 230, 'Smash : 60 i/s', () => { for (let j = 0; j < 30; j++) { g.fillStyle = j % 7 === 3 ? '#d9ef3a' : '#1f1c2a'; g.fillRect(x3 + 24 + j * 10, row3 + 100, 7, 60) } })
})

const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`
const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tLow, tFx, tFull, tAtlas;
uniform vec2 uGrid, uMouse;
uniform float uLens, uCount, uRamp, uEdge, uTime, uReal, uWarp, uSweep, uTintK;
uniform vec3 uBg, uTint;
float h1(float x){ return fract(sin(x * 91.713) * 43758.5453); }
// luminance d'une cellule voisine ; la couverture (alpha) compte aussi : la silhouette sur le fond est un bord
float L(vec2 c){ vec4 t = texture2D(tLow, (c + .5) / uGrid); return dot(t.rgb, vec3(.299,.587,.114)) + t.a * .35; }
// couverture « solide » : les particules (étoiles, pluie) sont semi-transparentes (alpha < 0,95) et ne comptent pas
float A(vec2 c){ return step(.95, texture2D(tLow, (c + .5) / uGrid).a); }
void main(){
  // Passage entre deux projets (uWarp 0..1) : des rangées entières glissent vers la gauche, comme un
  // défilement de jeu qui décroche. On décale la rangée avant de choisir la cellule : les glyphes
  // restent entiers (jamais coupés en deux), seule leur rangée bouge.
  vec2 uv = vUv;
  float row = floor(uv.y * uGrid.y);
  float rn = h1(row + floor(uTime * 14.) * 7.31);
  uv.x += step(.62, rn) * (rn - .3) * .09 * uWarp;
  vec2 cell = floor(uv * uGrid);
  vec2 local = fract(uv * uGrid);
  vec4 s = texture2D(tLow, (cell + .5) / uGrid);
  float l = dot(s.rgb, vec3(.299,.587,.114));
  float n = fract(sin(dot(cell, vec2(12.9898,78.233)) + floor(uTime*3.)) * 43758.5453);
  // Balayage : une colonne de lumière traverse l'écran de droite à gauche pendant le passage.
  float band = exp(-pow((vUv.x - uSweep) * 9., 2.)) * uWarp;
  float idx = floor(clamp(pow(l, .75) * (uRamp - 1.) + (n - .5) * (.9 + uWarp * 5.) + band * 5., 0., uRamp - 1.));
  // Fond : une trame de points régulière (papier millimétré du monde), un peu plus dense dans le balayage.
  idx = s.a < .02 ? (band * n > .55 ? 2. : 1.) : max(idx, 1.);
  // Contours : filtre de Sobel sur les 8 cellules voisines. Là où le bord est net, on remplace le glyphe
  // de luminance par un trait orienté perpendiculairement au gradient. Seuil haut : seuls les vrais bords.
  float a00 = L(cell + vec2(-1., -1.)), a10 = L(cell + vec2(0., -1.)), a20 = L(cell + vec2(1., -1.));
  float a01 = L(cell + vec2(-1., 0.)), a21 = L(cell + vec2(1., 0.));
  float a02 = L(cell + vec2(-1., 1.)), a12 = L(cell + vec2(0., 1.)), a22 = L(cell + vec2(1., 1.));
  float gx = (a20 + 2. * a21 + a22) - (a00 + 2. * a01 + a02);
  float gy = (a02 + 2. * a12 + a22) - (a00 + 2. * a10 + a20);
  float mag = length(vec2(gx, gy));
  // Les petits objets (étoiles, gouttes de la pluie) ne reçoivent pas de contour : sans ce filtre, chaque goutte
  // s'entourait d'un losange. On compte les cellules couvertes autour : il en faut au moins 4 sur 9.
  float cov = A(cell) + A(cell + vec2(-1., -1.)) + A(cell + vec2(0., -1.)) + A(cell + vec2(1., -1.)) + A(cell + vec2(-1., 0.))
            + A(cell + vec2(1., 0.)) + A(cell + vec2(-1., 1.)) + A(cell + vec2(0., 1.)) + A(cell + vec2(1., 1.));
  bool edge = mag > uEdge && uWarp < .4 && cov > 3.5;
  if (edge) {
    float ang = mod(atan(gy, gx) + 3.14159265, 3.14159265); // 0..pi
    float q = floor(ang / .785398 + .5); // 0 : gradient horizontal ... 4 : idem
    idx = uRamp + (q == 0. || q == 4. ? 0. : q == 2. ? 1. : q == 1. ? 3. : 2.);
  }
  // Particules (pluie, étoiles) : rendues à part, posées après la détection des contours, pour qu'elles
  // ne dessinent jamais de bord parasite autour d'elles.
  vec4 fx = texture2D(tFx, (cell + .5) / uGrid);
  bool part = fx.a > .05;
  if (part) idx = floor(clamp(dot(fx.rgb, vec3(.299,.587,.114)) / max(fx.a, .01) * (uRamp - 1.) * .7, 2., uRamp - 3.));
  float m = texture2D(tAtlas, vec2((idx + local.x) / uCount, local.y)).r;
  vec3 tint = s.a < .02 ? vec3(.2, .19, .27) : mix(s.rgb, vec3(1.), .2) * 1.75;
  if (edge && s.a < .02) tint = vec3(.52, .5, .66) * clamp(mag, .5, 1.1); // bord vu depuis le fond : trait clair neutre
  if (part) tint = fx.rgb / max(fx.a, .01) * 1.4;
  // Teinte du projet : légère à l'arrêt (l'ambiance du monument), forte pendant le passage.
  tint = mix(tint, uTint * (.45 + l * 1.5), uTintK);
  tint += uTint * band * .9;
  // lueur douce autour des glyphes clairs
  vec3 col = mix(uBg, tint, m) + s.rgb * .10 * s.a;
  // fond : trame de points très discrète
  float dotf = step(.9, n) * step(length(local - .5), .08) * (1. - s.a);
  col += vec3(.16,.15,.22) * dotf;
  vec4 f = texture2D(tFull, vUv);
  vec3 real = mix(uBg, f.rgb, f.a);
  col = mix(col, real, uReal);
  float d = length(gl_FragCoord.xy - uMouse);
  float k = smoothstep(uLens, uLens - 2., d);
  col = mix(col, real, k);
  col = mix(col, vec3(1.), smoothstep(1.5, 0., abs(d - uLens)) * step(1., uLens) * .8);
  gl_FragColor = vec4(col, 1.);
}`

export type WorldAPI = {
  setProgress: (p: number) => void
  project: (i: number) => { x: number; y: number }
  layerScreen: (i: number) => { x: number; y: number } | null
  /** taille réelle d'une cellule ASCII à l'écran, en px CSS */
  cell: () => { w: number; h: number }
}

export function initWorld(host: HTMLElement, onReadout?: (s: string) => void): WorldAPI {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  // Fond transparent dans les cibles de rendu : l'alpha dit au shader ce qui est un objet et ce qui est le vide
  // (couverture, silhouettes, particules). Avec un fond opaque, chaque cellule passait pour « pleine ».
  renderer.setClearColor(0x000000, 0)
  host.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(0x07060b, 18, 60)
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200)
  scene.add(new THREE.AmbientLight(0xffffff, 0.45))
  const key = new THREE.DirectionalLight(0xffffff, 3.6)
  key.position.set(4, 6, 6)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0xff4fd8, 1.6)
  rim.position.set(-5, -1, -4)
  scene.add(rim)
  const std = (color: string, e = 0.3) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.1, emissive: color, emissiveIntensity: e })
  const white = std('#ffffff', 0.15)

  // ---------- l'objet HD ----------
  const charm = new THREE.Group()
  scene.add(charm)
  const W = 1.7, H = 2.5, TH = 0.09
  const plate = new RoundedBoxGeometry(W, H, TH, 4, 0.12)
  const layers: THREE.Group[] = []
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTexture(), roughness: 0.5 })
  LAYERS.forEach((L, i) => {
    const g = new THREE.Group()
    const mat = std(L.color, i === 0 ? 0.05 : 0.35)
    if (i === 0) g.add(new THREE.Mesh(plate, [mat, mat, mat, mat, faceMat, mat]))
    else {
      const fr = new THREE.Mesh(plate, mat)
      fr.scale.set(1, 1, 0.6)
      g.add(fr, layerDetail(L.id, L.accent))
    }
    g.userData.z0 = (LAYERS.length / 2 - i) * (TH + 0.012)
    charm.add(g)
    layers.push(g)
  })
  const cordMat = std('#ff2bd6', 0.3)
  const curve = new THREE.CatmullRomCurve3([[0, H / 2 - 0.05, 0], [-0.35, H / 2 + 0.55, 0.05], [0, H / 2 + 1.1, 0], [0.35, H / 2 + 0.55, -0.05], [0, H / 2 - 0.05, 0]].map((v) => new THREE.Vector3(...v)), true)
  const cord = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.045, 10, true), cordMat)
  charm.add(cord)

  // ---------- le terrain (montagnes de glyphes) ----------
  const terr = new THREE.PlaneGeometry(XM + 60, 70, 260, 70)
  terr.rotateX(-Math.PI / 2)
  const pos = terr.attributes.position as THREE.BufferAttribute
  const colors: number[] = []
  const cLow = new THREE.Color('#1d1a52'), cMid = new THREE.Color('#5a43c9'), cHigh = new THREE.Color('#ff2bd6')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i)
    const back = clamp((-z - 4) / 30)
    const h = (Math.sin(x * 0.21) * 1.4 + Math.sin(x * 0.07 + z * 0.3) * 2.2 + Math.sin(x * 0.53 + z * 0.9) * 0.5 + 2.4) * back * back * 2.2
    pos.setY(i, h)
    const c = cLow.clone().lerp(cMid, clamp(h / 6)).lerp(cHigh, clamp((h - 7) / 6))
    colors.push(c.r, c.g, c.b)
  }
  terr.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  terr.computeVertexNormals()
  const ground = new THREE.Mesh(terr, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: '#2a2070', emissiveIntensity: 0.55 }))
  ground.position.set((XM + 60) / 2 - 20, -3, -6)
  scene.add(ground)

  // étoiles et pluie de glyphes
  const starG = new THREE.BufferGeometry()
  const sp: number[] = []
  for (let i = 0; i < 900; i++) sp.push(-20 + Math.random() * (XM + 50), 2 + Math.random() * 22, -45 + Math.random() * 15)
  starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3))
  const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: '#cfd6ff', size: 1.6, sizeAttenuation: false }))
  stars.layers.set(1) // calque des particules (voir le shader)
  scene.add(stars)
  const rainG = new THREE.BufferGeometry()
  const rp: number[] = []
  for (let i = 0; i < 500; i++) { const x = -10 + Math.random() * (XM + 30), y = Math.random() * 14 - 3, z = -2 - Math.random() * 14; rp.push(x, y, z, x, y - 0.5, z) }
  rainG.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3))
  const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: '#6edaff', transparent: true, opacity: 0.55 }))
  rain.layers.set(1)
  scene.add(rain)

  // ---------- les monuments ----------
  const monuments = PROJECTS.map((p, i) => {
    const g = monument(p.id, p.bg, p.accent)
    g.position.set(X0 + i * DX, -1.2, -1)
    scene.add(g)
    g.userData.top = new THREE.Box3().setFromObject(g).max.y - g.position.y
    return g
  })

  // ---------- le monolithe (salle de contrôle) ----------
  // Un écran large (16:10), posé sur un socle : c'est la porte de la salle de contrôle.
  const mono = new THREE.Group()
  const SW = 8.4, SH = 5.25
  const slab = new THREE.Mesh(new RoundedBoxGeometry(SW + 0.6, SH + 0.6, 0.5, 4, 0.12), std('#1b1828', 0.2))
  const scrMat = new THREE.MeshBasicMaterial({ map: screenTexture() })
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), scrMat)
  scr.position.z = 0.26
  const foot = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.4, 0.4), std('#2a2440', 0.25))
  foot.position.set(0, -SH / 2 - 1.2, -0.1)
  mono.add(slab, scr, foot)
  mono.position.set(XM, 1.6, -2)
  scene.add(mono)
  const SCRZ = -2 + 0.26

  // ---------- post-process ----------
  const low = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  const lowFx = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  const full = new THREE.WebGLRenderTarget(1, 1)
  low.texture.colorSpace = lowFx.texture.colorSpace = full.texture.colorSpace = THREE.SRGBColorSpace
  const uni = {
    tLow: { value: low.texture }, tFx: { value: lowFx.texture }, tFull: { value: full.texture }, tAtlas: { value: glyphAtlas() },
    uGrid: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2(-999, -999) }, uLens: { value: 0 },
    uCount: { value: ATLAS }, uRamp: { value: RAMP.length }, uEdge: { value: 0.55 }, uBg: { value: new THREE.Color('#07060b') }, uTime: { value: 0 }, uReal: { value: 0 },
    uWarp: { value: 0 }, uSweep: { value: 0.5 }, uTintK: { value: 0 }, uTint: { value: new THREE.Color('#ffffff') },
  }
  // couleurs de chaque arrêt, préparées une fois (aucune allocation par image)
  const night = new THREE.Color('#07060b')
  const accents = PROJECTS.map((p) => new THREE.Color(p.accent))
  const bgs = PROJECTS.map((p) => night.clone().lerp(new THREE.Color(p.bg), 0.09))
  const cA = new THREE.Color(), cB = new THREE.Color()
  const postScene = new THREE.Scene()
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uni })))
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  Promise.all([document.fonts.load(`900 150px ${FONT_D}`, 'HD'), document.fonts.load(`400 44px ${FONT_M}`, RAMP + 'é')]).then(() => {
    faceMat.map = faceTexture(); faceMat.needsUpdate = true; uni.tAtlas.value = glyphAtlas()
    scrMat.map = screenTexture(); scrMat.needsUpdate = true
  }).catch(() => {})

  let w = 1, h = 1, baseCell = 12, cellNow = 0, gridC = 1, gridR = 1
  const pr = renderer.getPixelRatio()
  function setCell(c: number) {
    c = Math.max(2, Math.round(c))
    if (c === cellNow) return
    cellNow = c
    const cols = Math.floor(w / c), rows = Math.floor(h / (c * 1.25))
    gridC = Math.max(1, cols); gridR = Math.max(1, rows)
    low.setSize(Math.max(1, cols), Math.max(1, rows))
    lowFx.setSize(Math.max(1, cols), Math.max(1, rows))
    uni.uGrid.value.set(cols, rows)
  }
  function resize() {
    w = host.clientWidth; h = host.clientHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    baseCell = w < 700 ? 9 : 12
    full.setSize(w * pr, h * pr)
    cellNow = 0
    setCell(baseCell)
  }
  const ro = new ResizeObserver(resize)
  ro.observe(host)
  resize()

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 }
  let lensT = 0
  host.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect()
    mouse.tx = ((e.clientX - r.left) / r.width) * 2 - 1
    mouse.ty = ((e.clientY - r.top) / r.height) * 2 - 1
    uni.uMouse.value.set((e.clientX - r.left) * pr, (r.height - (e.clientY - r.top)) * pr)
    lensT = (e.pointerType === 'mouse' ? 110 : 0) * pr
  })
  host.addEventListener('pointerleave', () => (lensT = 0))

  let progress = 0, visible = true, intro = reduced ? 1 : 0, lastX = 0, speed = 0
  new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(host)
  const clock = new THREE.Clock()
  const v = new THREE.Vector3()
  const look = new THREE.Vector3()
  const narrow = () => w < 700

  function frame() {
    requestAnimationFrame(frame)
    if (!visible) return
    const t = clock.getElapsedTime()
    const p = progress
    uni.uTime.value = reduced ? 0 : t
    mouse.x += (mouse.tx - mouse.x) * 0.06
    mouse.y += (mouse.ty - mouse.y) * 0.06

    // acte 1 : l'objet monte puis se démonte
    const rise = sss(seg(p, 'rise')), open = sss(seg(p, 'open'))
    const lay = w > 900 ? 1.2 : 0
    intro = reduced ? 1 : sss((t - 1.1) / 2.2) // l'objet monte après le compteur, en 2,2 s, quelle que soit la fréquence d'image
    charm.position.set(lay + open * (narrow() ? 0 : 0.1), mix(-0.75, narrow() ? -0.3 : 0.15, rise) - (1 - intro) * 5 + (reduced ? 0 : Math.sin(t * 0.9) * 0.05), 0)
    charm.rotation.y = -0.35 - open * 0.5 + mouse.x * 0.3 + (reduced ? 0 : Math.sin(t * 0.4) * 0.1)
    charm.rotation.x = 0.08 + open * 0.18 + mouse.y * 0.15
    const gap = narrow() ? 0.22 : 0.3
    layers.forEach((g, i) => {
      const c = i - (layers.length - 1) / 2
      g.position.set(c * open * 0.1, -c * open * 0.12, g.userData.z0 - c * open * gap * 2)
      const d = g.children[1]
      if (d?.userData.spin && !reduced) d.rotation.z = t * d.userData.spin
    })
    cord.visible = open < 0.95
    charm.scale.setScalar(1 - open * 0.12)

    // acte 2 : vers la droite, arrêt sur chaque monument
    const go = sss(seg(p, 'go'))
    const u = travelU(p)
    const travelX = X0 + u * DX
    let cx = mix(0, travelX, go)
    let cy = mix(0, 1.5, go), cz = mix(narrow() ? 12 : 8.6, narrow() ? 19 : 13.5, go)
    // acte 3 : d'abord on se place face à l'écran (40 % de la plage), puis on avance jusqu'à ce qu'il
    // remplisse exactement la fenêtre (distance calculée avec le champ de vision et le format de l'écran).
    const zr = seg(p, 'zoom')
    const z = sss(zr), zf = sss(zr / 0.4), zd = sss((zr - 0.4) / 0.6)
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const fit = Math.max(SH / 2 / tanH, SW / 2 / (tanH * camera.aspect)) * 1.005
    const lookX0 = cx + go * (narrow() ? 0 : 2.6)
    cx = mix(cx, XM, zf)
    cy = mix(cy, 1.6, zf)
    cz = mix(cz, Math.max(cz, SCRZ + fit * 1.35), zf)
    cz = mix(cz, SCRZ + fit, zd)
    camera.position.set(cx + mouse.x * 0.25 * (1 - z), cy - mouse.y * 0.15 * (1 - z), cz)
    look.set(mix(lookX0, XM, zf), mix(go * (narrow() ? -0.6 : 0.7), 1.6, zf), mix(0, SCRZ, zf))
    camera.lookAt(look)

    monuments.forEach((m, i) => {
      const near = 1 - clamp(Math.abs(u - i) * 1.4)
      m.rotation.y = (reduced ? 0 : t * 0.25) + i
      m.scale.setScalar(0.85 + near * go * 0.25)
      m.userData.tick?.(t, reduced)
    })
    // vitesse de la caméra : la pluie de glyphes s'étire en traits horizontaux quand on file vers la droite
    const vel = cx - lastX
    lastX = cx
    speed += (Math.min(1.6, Math.abs(vel) * 6) - speed) * 0.2
    if (!reduced) {
      const a = rainG.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < a.count; i += 2) {
        let y = a.getY(i) - 0.12 * (1 - speed * 0.5)
        if (y < -3) y += 17
        a.setY(i, y); a.setY(i + 1, y - 0.5 * (1 - speed * 0.6))
        a.setX(i + 1, a.getX(i) + speed * 2.4)
      }
      a.needsUpdate = true
    }

    // passage entre deux projets : distorsion, balayage, teinte (voir la règle DA « 4 temps »)
    const k = u - Math.floor(u)
    const pass = reduced ? 0 : passage(u) * go * (1 - z)
    const goWarp = reduced ? 0 : 4 * go * (1 - go) * 0.8
    const i0 = Math.min(PROJECTS.length - 1, Math.floor(u)), i1 = Math.min(PROJECTS.length - 1, i0 + 1)
    cA.copy(accents[i0]).lerp(accents[i1], ss((k - 0.3) / 0.4))
    uni.uTint.value.copy(cA)
    uni.uWarp.value = Math.max(pass, goWarp)
    uni.uSweep.value = 1.15 - k * 1.3
    uni.uTintK.value = (0.12 + pass * 0.45) * go * (1 - z)
    cB.copy(bgs[i0]).lerp(bgs[i1], ss((k - 0.3) / 0.4))
    uni.uBg.value.copy(night).lerp(cB, go * (1 - z))

    // la grille s'affine pendant le zoom : ASCII → rendu net
    setCell(mix(baseCell, 2, ss((zr - 0.45) / 0.45)))
    uni.uReal.value = ss((zr - 0.72) / 0.24)
    uni.uLens.value += ((z > 0.2 || uni.uWarp.value > 0.3 ? 0 : lensT) - uni.uLens.value) * 0.15

    camera.layers.set(0)
    renderer.setRenderTarget(low); renderer.render(scene, camera)
    camera.layers.set(1)
    renderer.setRenderTarget(lowFx); renderer.render(scene, camera)
    camera.layers.enableAll()
    renderer.setRenderTarget(full); renderer.render(scene, camera)
    renderer.setRenderTarget(null); renderer.render(postScene, postCam)
    onReadout?.(`x ${camera.position.x.toFixed(1)}  y ${camera.position.y.toFixed(1)}  z ${camera.position.z.toFixed(1)}  ·  cellule ${cellNow}px`)
  }
  frame()

  const toScreen = (o: THREE.Object3D, dy = 0) => {
    o.getWorldPosition(v)
    v.y += dy
    v.project(camera)
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h }
  }
  return {
    setProgress: (p) => (progress = p),
    cell: () => ({ w: w / gridC, h: h / gridR }),
    project: (i) => toScreen(monuments[i], (monuments[i].userData.top as number) * monuments[i].scale.y + 0.5),
    layerScreen: (i) => {
      const g = layers[i]
      g.getWorldPosition(v)
      v.x += W * 0.48; v.y += H * 0.38
      v.project(camera)
      return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h }
    },
  }

  // ---------- fabrique ----------
  function layerDetail(id: string, accent: string) {
    const m = std(accent, 0.3)
    const g = new THREE.Group()
    g.position.z = 0.06
    if (id === 'data') [0.5, 0.9, 0.7, 1.4, 1.1, 1.8].forEach((hh, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, hh, 0.08), m); b.position.set(-0.55 + i * 0.22, -0.9 + hh / 2, 0); g.add(b) })
    else if (id === 'ux') { g.add(new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.8, 0.06, 3, 0.1), m)); [0.5, 0.15, -0.2].forEach((y) => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.06), white); r.position.set(0, y, 0.05); g.add(r) }) }
    else if (id === 'tech') { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.05, 48), m); d.rotation.x = Math.PI / 2; g.add(d, new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 12, 32), white)); g.userData.spin = 0.8 }
    else if (id === 'marketing') { [0.8, 0.55, 0.3].forEach((r, i) => g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 10, 48), i % 2 ? white : m))); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), m)) }
    else if (id === 'sport') { const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 40), m); hd.rotation.x = Math.PI / 2; hd.scale.set(1, 1, 1.2); hd.position.y = 0.35; const hn = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.8, 0.08), m); hn.position.y = -0.55; const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 20), std('#e8ff3a', 0.4)); b.position.set(0.5, -0.5, 0.1); g.add(hd, hn, b) }
    else if (id === 'gaming') { const a = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.24, 0.08), m), b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.75, 0.08), m); a.position.x = b.position.x = -0.3; g.add(a, b); [[0.45, 0.18], [0.65, -0.02], [0.25, -0.02], [0.45, -0.22]].forEach(([x, y]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 20), white); c.rotation.x = Math.PI / 2; c.position.set(x, y, 0); g.add(c) }) }
    return g
  }

  function monument(id: string, bg: string, acc: string) {
    const g = new THREE.Group()
    // un fond très sombre disparaît en glyphes (luminance trop basse) : on l'éclaircit vers l'accent
    // et un fond moyen (le violet d'Écho) reste trop sombre une fois éclairé : on l'éclaircit vers le blanc
    const cb = new THREE.Color(bg)
    if (cb.getHSL({ h: 0, s: 0, l: 0 }).l < 0.25) cb.lerp(new THREE.Color(acc), 0.45)
    if (cb.getHSL({ h: 0, s: 0, l: 0 }).l < 0.55) cb.lerp(new THREE.Color('#ffffff'), 0.3)
    const A = std(acc, 0.3), B = std('#' + cb.getHexString(), 0.12)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.5, 8), std('#2a2440', 0.25))
    base.position.y = -0.4
    g.add(base)
    if (id === 'echo') { // tour radar
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 3.4, 12), B); tw.position.y = 1.5
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 16), A); top.position.y = 3.5
      const rings = [0.9, 1.4, 1.9].map((r) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 8, 64), A); m.position.y = 3.5; m.rotation.x = Math.PI / 2; g.add(m); return m })
      g.add(tw, top)
      g.userData.tick = (t: number, rd: boolean) => rings.forEach((m, i) => { if (rd) return; const k = (t * 0.6 + i / 3) % 1; m.scale.setScalar(0.4 + k * 1.2); (m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.8 * (1 - k) })
    } else if (id === 'campus') { // mur de post-its
      const wall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 0.2), std('#fafaf8', 0.1)); wall.position.y = 1.4; g.add(wall)
      const cols = ['#f3e54a', '#b9a4de', '#9fc2e8', '#fcf08f', '#d7141a']
      for (let i = 0; i < 12; i++) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.05), std(cols[i % cols.length], 0.35)); n.position.set(-1.25 + (i % 4) * 0.83, 2.25 - Math.floor(i / 4) * 0.8, 0.14); n.rotation.z = Math.sin(i * 7.1) * 0.18; g.add(n) }
    } else if (id === 'snipe') { // tour horloge
      const tw = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4, 1.2), B); tw.position.y = 1.8
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 40), std('#f5f0e8', 0.2)); face.rotation.x = Math.PI / 2; face.position.set(0, 3, 0.62)
      const hh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.05), A), mh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 0.05), A)
      ;[hh, mh].forEach((m) => { m.geometry.translate(0, 0.25, 0); m.position.set(0, 3, 0.7); g.add(m) })
      g.add(tw, face)
      g.userData.tick = () => { const d = new Date(); mh.rotation.z = -(d.getMinutes() + d.getSeconds() / 60) / 60 * Math.PI * 2; hh.rotation.z = -((d.getHours() % 12) + d.getMinutes() / 60) / 12 * Math.PI * 2 }
    } else if (id === 'smash') { // court de padel avec vitres
      const floor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 4.2), std('#013bda', 0.4)); floor.position.y = 0
      const glass = std('#9fdcff', 0.2); (glass as THREE.MeshStandardMaterial).transparent = true; (glass as THREE.MeshStandardMaterial).opacity = 0.35
      ;[[0, 0.7, 2.1, 2.4, 1.4, 0.05], [0, 0.7, -2.1, 2.4, 1.4, 0.05], [1.2, 0.5, 0, 0.05, 1, 4.2], [-1.2, 0.5, 0, 0.05, 1, 4.2]].forEach(([x, y, zz, a, b, c]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), glass); m.position.set(x, y, zz); g.add(m) })
      const net = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 0.04), std('#ffffff', 0.3)); net.position.y = 0.22
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), std('#fff200', 0.8))
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 0.3), std('#e43b44', 0.4)); p1.position.set(0.3, 0.4, 1.5)
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 0.3), std('#fdfcf6', 0.3)); p2.position.set(-0.3, 0.4, -1.5)
      g.add(floor, net, ball, p1, p2)
      g.userData.tick = (t: number, rd: boolean) => { const k = rd ? 0.3 : (t * 0.5) % 1, dir = Math.floor(t * 0.5) % 2 ? 1 : -1; ball.position.set(Math.sin(t) * 0.6, 0.3 + Math.sin(k * Math.PI) * 1.4, dir * mix(1.4, -1.4, k)) }
    } else if (id === 'rhinov') { // pièce meublée
      const room = new THREE.Mesh(new THREE.BoxGeometry(3, 0.12, 2.4), std('#e9e3d6', 0.15)); room.position.y = 0
      const wall = new THREE.Mesh(new THREE.BoxGeometry(3, 2.4, 0.12), std('#d9d2c2', 0.12)); wall.position.set(0, 1.2, -1.2)
      const sofa = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.55, 0.8, 3, 0.15), A); sofa.position.set(-0.3, 0.35, -0.6)
      const back = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.7, 0.25, 3, 0.1), A); back.position.set(-0.3, 0.75, -0.95)
      const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.4, 20, 1, true), std('#ffd27a', 0.9)); lamp.position.set(1.1, 1.6, -0.6)
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4), std('#1b1a17', 0.1)); pole.position.set(1.1, 0.75, -0.6)
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.04), std('#c4472d', 0.4)); frame.position.set(-0.3, 1.8, -1.12)
      g.add(room, wall, sofa, back, lamp, pole, frame)
    } else { // coque de téléphone (configurateur à venir)
      const shell = new THREE.Mesh(new RoundedBoxGeometry(1.6, 3.2, 0.3, 6, 0.28), B); shell.position.y = 1.9
      const cam = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.7, 0.12, 4, 0.14), A); cam.position.set(-0.32, 3, 0.18)
      ;[[-0.47, 3.15], [-0.17, 3.15], [-0.47, 2.85]].forEach(([x, y]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 20), std('#14161c', 0.1)); l.rotation.x = Math.PI / 2; l.position.set(x, y, 0.26); g.add(l) })
      g.add(shell, cam)
      g.userData.tick = (t: number, rd: boolean) => { if (!rd) shell.rotation.z = Math.sin(t * 0.8) * 0.06 }
    }
    return g
  }
}
