// Le monde : un voyage de nuit, de l'accueil jusqu'à la salle des projets.
// Tout ce qui est dessiné est un glyphe (un point qui pioche sa case dans l'atlas de glyphs.ts) :
//   1. l'objet HD de l'accueil, sept couches de glyphes (la face porte le logo) qui se démontent au scroll ;
//   2. le marais : roseaux, eau, lucioles, sur tout le chemin jusqu'à la porte ;
//   3. le décor (decor.ts) : ciel, lune, lointains, saules, pins, rochers, torches, ruines, porte, salle ;
//   4. le sol de la salle, sous les cartes : des dalles qui glissent avec la carte au centre.
// En descendant la page, la caméra marche : elle traverse l'objet, longe le sentier entre les torches,
// passe la porte de pierre et s'arrête devant les cartes. La lumière vient d'un bloom : seuls la lune, les
// flammes et l'objet passent le seuil.
// Règle de perf : aucune allocation par image, tout l'état passe par des uniformes.
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { LAYERS } from './content'
import { buildDecor, DECOR_V, SKY_F, FLOOR, GATE_Z, LAKE, MOON } from './decor'
import { glyphAtlas, gi, rampIndex, FONT_D, FONT_M, RAMP } from './glyphs'

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const sss = (t: number) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10) }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
// hasard reproductible : la base est la même à chaque visite (captures comparables d'une passe à l'autre)
let seed = 7
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }

// ---------- plan de la scène (unités du monde) ----------
export const CAM_Z0 = 9 // caméra du hero
export const MAT_Z = -120 // plan des cartes de la matrice
export const CAM_MAT = MAT_Z + 14 // caméra devant la matrice
const K = 14 // période du treillis, en cellules (il glisse sans fin avec la matrice)

// Familles de glyphes (attribut aKind), lues par le shader
const KIND = { table: 0, header: 1, link: 2, lattice: 3, object: 4, particle: 5 } as const

const VERT = /* glsl */ `
attribute float aGlyph; attribute vec3 aCol; attribute float aSize; attribute float aRow; attribute float aT; attribute float aKind;
uniform float uTime, uPx, uU, uCellW, uCellH, uFloorY, uPulseK, uTintK, uMotion, uAlpha, uFogNear, uFogFar, uRise;
uniform vec3 uTint;
uniform vec2 uMouse; uniform float uMouseK, uAspect; uniform vec3 uClick;
varying vec3 vCol; varying float vGlyph; varying float vSize;
float h(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
const vec3 CYAN = vec3(.16, .72, 1.);
const vec3 LIME = vec3(.69, .86, .04);
const vec3 HOT = vec3(1., .03, .67);
void main(){
  vec3 p = position;
  float life = 1.;
  // Treillis de la matrice : x en cellules, glisse avec la carte au centre (uU) et boucle sur K cellules.
  // y en niveaux : 0 = le sol sous les cartes, 1 = le plafond de la rangée. Les deux suivent la mise en page du DOM.
  if (aKind > 2.5 && aKind < 3.5) {
    p.x = (mod(p.x - uU + ${K.toFixed(1)} * .5, ${K.toFixed(1)}) - ${K.toFixed(1)} * .5) * uCellW;
    p.y = uFloorY + p.y * uCellH;
  }
  // Particules qui montent (hero : autour de l'objet ; matrice : poussière dans la lumière du sol).
  if (aKind > 4.5) {
    float sp = .55 + h(aRow) * .9;
    float k = fract(uTime * sp * .07 * uMotion + aT);
    p.y += k * uRise;
    p.x += sin(uTime * .7 + aRow * 6.2831) * .12 * uMotion;
    life = sin(k * 3.14159);
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  float z = -mv.z;
  float px = aSize * uPx / max(z, .05);
  // Profondeur : les plans lointains s'éteignent (brouillard additif vers le noir), les glyphes trop proches aussi
  // (sinon un caractère géant traverse l'écran pendant la plongée).
  float fog = 1. - smoothstep(uFogNear, uFogFar, z);
  float near = smoothstep(.35, 1.6, z) * (1. - smoothstep(42., 70., px));
  if (aKind > 3.5 && aKind < 4.5) fog = 1.;
  // Impulsions : une tête brillante qui court le long d'une ligne de la table, suivie d'une traîne.
  float cyc = uTime * (.05 + h(aRow * 3.1) * .09) + h(aRow);
  float kc = floor(cyc);
  float ph = fract(cyc) * 1.5 - .25;
  float on = step(h(kc * 7.13 + aRow * 1.7), aKind > 1.5 && aKind < 2.5 ? .55 : .2);
  float d = aT - ph;
  float pulse = (d > 0. ? exp(-d * d * 2200.) : exp(d * 16.)) * on * uPulseK;
  if (aKind > 3.5) pulse = 0.;
  vec3 pc = h(aRow * 5.7) < .55 ? CYAN : LIME;
  if (aKind > 1.5 && aKind < 2.5) pc = HOT;
  pc = mix(pc, uTint, uTintK);
  vec3 base = aCol;
  if (aKind > 2.5 && aKind < 3.5) base = mix(base, base * uTint * 2.2, uTintK);
  gl_Position = projectionMatrix * mv;
  // Le curseur (réf. Minnow) : les glyphes du fond s'écartent doucement autour de lui et s'allument un peu.
  // Un clic lance une impulsion de données : un front qui court le long des lignes, de part et d'autre du clic,
  // et un anneau très léger. Tout se calcule ici, en espace écran, sans rien parcourir côté CPU.
  float extra = 0., ck = 0.;
  vec3 ec = LIME;
  if (aKind < 3.5 || aKind > 4.5) {
    vec2 ndc = gl_Position.xy / gl_Position.w;
    vec2 dv = (ndc - uMouse) * vec2(uAspect, 1.);
    float dm = length(dv);
    float push = uMouseK * exp(-dm * dm * 26.) * .055;
    ndc += (dv / max(dm, 1e-4)) * push / vec2(uAspect, 1.);
    extra += uMouseK * exp(-dm * dm * 60.) * .26;
    float age = uTime - uClick.z;
    if (age > 0. && age < 2.6) {
      vec2 dc = (ndc - uClick.xy) * vec2(uAspect, 1.);
      float band = exp(-dc.y * dc.y * 36.);
      float front = exp(-pow((abs(dc.x) - age * .8) * 9., 2.));
      float ring = exp(-pow((length(dc) - age * .6) * 11., 2.)) * .8;
      float fade = 1. - age / 2.6;
      ck = (front * band * 2.4 + ring) * fade * fade;
      extra += ck;
      ec = h(aRow * 5.7) < .5 ? CYAN : LIME;
    }
    gl_Position.xy = ndc * gl_Position.w;
  }
  // l'impulsion et le curseur restent lisibles même sur les glyphes lointains, que le brouillard éteint
  vCol = ((base + pc * pulse * 3.2) * fog + ec * extra * max(fog, .7)) * near * life * uAlpha;
  vGlyph = aGlyph;
  float grow = px * (1. + min(ck, 2.) * .25);
  vSize = grow;
  gl_PointSize = clamp(grow, 1., 64.);
}`

const FRAG = /* glsl */ `
uniform sampler2D uAtlas;
varying vec3 vCol; varying float vGlyph; varying float vSize;
void main(){
  vec2 pc = gl_PointCoord;
  vec2 cell = vec2(mod(vGlyph, 16.), floor(vGlyph / 16.));
  float g = texture2D(uAtlas, (cell + pc) / vec2(16., 8.)).r;
  // Sous 3 px un glyphe n'est plus lisible et scintille : on dessine un grain doux à la place (la profondeur).
  float dotm = (1. - smoothstep(.12, .5, length(pc - .5))) * .55;
  float m = mix(dotm, g, smoothstep(2.6, 5.5, vSize));
  if (m < .02) discard;
  gl_FragColor = vec4(vCol * m, 1.);
}`

// Étiquettes des couches : de vrais caractères posés sur un coin de la plaque (position 3D), mais écrits à plat face à
// l'écran (décalage en pixels après la projection). Sur une plaque tournée, des glyphes posés dans son plan se
// chevaucheraient ; ici le texte reste droit et net, à la manière de l'interface d'Ansenjeo.
const LABEL_V = /* glsl */ `
attribute float aGlyph; attribute vec3 aCol; attribute vec2 aOff; attribute float aSize;
uniform float uEm, uAlpha; uniform vec2 uRes;
varying vec3 vCol; varying float vGlyph;
void main(){
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  float em = uEm * aSize;
  clip.xy += aOff * em * 2. / uRes * clip.w;
  gl_Position = clip;
  gl_PointSize = em / .78;
  vCol = aCol * uAlpha;
  vGlyph = aGlyph;
}`
const LABEL_F = /* glsl */ `
uniform sampler2D uAtlas;
varying vec3 vCol; varying float vGlyph;
void main(){
  vec2 cell = vec2(mod(vGlyph, 16.), floor(vGlyph / 16.));
  float g = texture2D(uAtlas, (cell + gl_PointCoord) / vec2(16., 8.)).r;
  if (g < .04) discard;
  gl_FragColor = vec4(vCol * g, 1.);
}`

// Le décor de l'accueil : le marais de la bécassine (l'oiseau du logo vit dans les roseaux).
// Méthode du décor d'Ansenjeo : un paysage converti en caractères. Chaque roseau est une colonne de 2 à 5 glyphes
// dont le caractère suit la pente locale (| / \), le vent passe en vagues, le curseur couche les roseaux autour de lui.
// Entre les touffes, l'eau ondule en ~ - _ ; quelques lucioles lime clignotent. L'objet HD éclaire le marais autour
// de lui. À l'ouverture, le décor apparaît de l'avant vers le fond en caractères brouillés qui se fixent
// (les ouvertures en ASCII d'Omalauncher).
const MARSH_V = /* glsl */ `
attribute float aSeg, aN, aSize, aSeed, aType; attribute vec3 aCol;
uniform float uTime, uPx, uMotion, uAlpha, uIntro; uniform vec2 uMouse; uniform float uMouseK, uAspect; uniform vec3 uGlow;
uniform vec4 uL[8];
varying vec3 vCol; varying float vGlyph; varying float vSize;
float h(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
void main(){
  vec3 p = position;
  float t = uTime * uMotion;
  // le curseur, mesuré au pied du roseau
  vec4 b0 = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  vec2 dv = (b0.xy / b0.w - uMouse) * vec2(uAspect, 1.);
  float near = uMouseK * exp(-dot(dv, dv) * 18.);
  float g = ${gi('·').toFixed(1)}, k = 1.;
  if (aType < .5) {
    float f = aSeg / max(aN - 1., 1.);
    float wind = sin(t * .8 - p.x * .32 + p.z * .17) * .62 + sin(t * 2.1 + p.x * 1.4 + aSeed * 6.) * .16 + (h(aSeed * 1.9) - .5) * .5 + .22;
    float lean = wind * (.55 + .45 * h(aSeed)) + sign(dv.x + 1e-4) * near * 1.6;
    p.x += lean * f * f * aN * aSize * .9;
    p.y += aSeg * aSize * .92;
    float s = lean * (.25 + 1.5 * f);
    g = s > .4 ? ${gi('/').toFixed(1)} : s < -.4 ? ${gi('\\').toFixed(1)} : ${gi('|').toFixed(1)};
    if (aSeg > aN - 1.5) g = h(aSeed * 3.3) < .5 ? ${gi("'").toFixed(1)} : (abs(s) > .4 ? g : ${gi(',').toFixed(1)});
    k = .55 + .45 * f + near * .8;
  } else if (aType < 1.5) {
    float r = sin(t * 1.1 + p.x * 1.7 - p.z * 1.2 + aSeed * 4.) + sin(t * .6 + p.z * 2.3) * .5;
    g = r > .8 ? ${gi('~').toFixed(1)} : r > -.3 ? ${gi('-').toFixed(1)} : ${gi('_').toFixed(1)};
    k = .5 + .5 * smoothstep(-.3, 1.2, r) + near * .6;
  } else {
    p += vec3(sin(t * .45 + aSeed * 9.) * .5, .5 + sin(t * .7 + aSeed * 5.) * .35, cos(t * .38 + aSeed * 7.) * .5);
    g = ${gi('·').toFixed(1)};
    k = .15 + pow(max(sin(t * 1.3 + aSeed * 20.), 0.), 6.) * 2.4;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  float z = -mv.z;
  float px = aSize * uPx / max(z, .05);
  float fog = 1. - smoothstep(8., 30., z);
  float nearCam = smoothstep(.6, 2.4, z) * (1. - smoothstep(38., 60., px));
  // la lumière de l'objet HD sur le marais
  vec2 dg = p.xz - uGlow.xz;
  float gk = exp(-dot(dg, dg) * .06) * uGlow.y;
  // et celle des torches du sentier, chaude
  float tl = 0.;
  for (int i = 0; i < 8; i++) { vec3 d = p - uL[i].xyz; tl += uL[i].w * exp(-dot(d, d) * .3); }
  float lit = .5 + 1.3 * gk + tl * 1.4;
  // apparition : de l'avant vers le fond, des caractères brouillés qui se fixent
  float rv = clamp((uIntro * 1.6 - min(6. - position.z, 46.) / 46. - h(aSeed * 7.7) * .25) / .3, 0., 1.);
  if (rv < 1.) { g = floor(h(aSeed + floor(uTime * 14.)) * 11.); k *= 1.6; }
  gl_Position = projectionMatrix * mv;
  // sous le texte de l'accueil (en bas à gauche), le marais s'efface pour laisser lire
  vec2 nd = gl_Position.xy / gl_Position.w;
  float txt = smoothstep(.15, -.45, nd.x) * smoothstep(-.25, -.65, nd.y);
  // près de l'objet, les roseaux prennent sa lumière crème
  vec3 base = mix(aCol, vec3(.95, .86, .66) * dot(aCol, vec3(.4, .5, .1)) * 1.6, clamp(gk * .55, 0., .6));
  base = mix(base, vec3(1., .6, .28) * dot(aCol, vec3(.4, .5, .1)) * 2.2, clamp(tl * .7, 0., .75));
  vCol = base * k * lit * fog * nearCam * (1. - .65 * txt) * step(.001, rv) * uAlpha;
  vGlyph = g;
  vSize = px;
  gl_PointSize = clamp(px, 1., 48.);
}`

// halo doux derrière l'objet et flaque de lumière au sol de la matrice
const HALO_V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const HALO_F = `uniform vec3 uCol; uniform float uK; varying vec2 vUv;
void main(){ float r = length(vUv - .5) * 2.; float a = exp(-r * r * 3.2) * (1. - smoothstep(.85, 1., r)); gl_FragColor = vec4(uCol * a * uK, 1.); }`

export type WorldState = {
  open: number // 0..1 l'objet se démonte
  leave: number // 0..1 l'objet monte et sort
  dive: number // 0..1 plongée dans la base
  u: number // carte au centre de la matrice (continu)
  dash: number // 0..1 la caméra traverse la carte (clic)
  tint: string // accent du projet au centre
  tintK: number
}
export type WorldAPI = {
  set: (s: Partial<WorldState>) => void
  layout: (spacingPx: number, floorPx: number, rowPx: number) => void
  pause: (b: boolean) => void
  /** impulsion de données depuis un point de l'écran (px) */
  pulse: (x: number, y: number) => void
}

// ---------- géométrie de glyphes ----------
class GlyphBuf {
  pos: number[] = []; glyph: number[] = []; col: number[] = []; size: number[] = []; row: number[] = []; t: number[] = []; kind: number[] = []
  add(x: number, y: number, z: number, g: number, c: THREE.Color, k: number, s: number, row: number, t: number, kind: number) {
    this.pos.push(x, y, z); this.glyph.push(g); this.col.push(c.r * k, c.g * k, c.b * k); this.size.push(s); this.row.push(row); this.t.push(t); this.kind.push(kind)
  }
  geometry() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('aGlyph', new THREE.Float32BufferAttribute(this.glyph, 1))
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.col, 3))
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(this.size, 1))
    g.setAttribute('aRow', new THREE.Float32BufferAttribute(this.row, 1))
    g.setAttribute('aT', new THREE.Float32BufferAttribute(this.t, 1))
    g.setAttribute('aKind', new THREE.Float32BufferAttribute(this.kind, 1))
    return g
  }
}

// Chaque couche de l'objet est d'abord dessinée sur un petit canevas (fond noir = plaque, motif en couleurs),
// puis échantillonnée en grille : la plaque devient une trame de glyphes discrets, le contour et le motif des
// glyphes denses et lumineux, colorés pixel par pixel. C'est la méthode du sabre d'Ansenjeo.
const CW = 120, CH = 176
function layerCanvas(i: number, logo?: CanvasImageSource): ImageData {
  const c = document.createElement('canvas')
  c.width = CW; c.height = CH
  const g = c.getContext('2d', { willReadFrequently: true })!
  const L = LAYERS[i]
  g.fillStyle = '#000'
  g.beginPath(); g.roundRect(3, 3, CW - 6, CH - 6, 14); g.fill()
  const acc = L.accent, white = '#f2efe8'
  g.lineCap = 'round'
  const ring = (r: number, col: string, lw: number, x = 60, y = 88) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke() }
  if (L.id === 'face') {
    // la face porte le logo du menu (la bécassine en D, avec le H) ; il arrive dès que son SVG est chargé
    if (logo) { const lw = 108, lh = (lw * 720) / 1740; g.drawImage(logo, (CW - lw) / 2, (CH - lh) / 2 - 4, lw, lh) }
  } else if (L.id === 'data') {
    ;[0.5, 0.9, 0.7, 1.4, 1.1, 1.8].forEach((h, k) => { g.fillStyle = k === 5 ? white : acc; g.fillRect(22 + k * 14, 138 - h * 52, 9, h * 52) })
    g.fillStyle = white; g.fillRect(16, 140, 88, 2)
  } else if (L.id === 'ux') {
    g.strokeStyle = acc; g.lineWidth = 4; g.beginPath(); g.roundRect(30, 26, 60, 116, 10); g.stroke()
    g.fillStyle = white; [56, 76, 96].forEach((y, k) => g.fillRect(40, y, k === 1 ? 26 : 40, 6))
    g.fillStyle = acc; g.beginPath(); g.arc(60, 124, 7, 0, 7); g.fill()
  } else if (L.id === 'tech') {
    ring(40, acc, 6); ring(16, white, 5)
    g.strokeStyle = acc; g.lineWidth = 4
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.beginPath(); g.moveTo(60 + Math.cos(a) * 22, 88 + Math.sin(a) * 22); g.lineTo(60 + Math.cos(a) * 34, 88 + Math.sin(a) * 34); g.stroke() }
  } else if (L.id === 'marketing') {
    ring(44, acc, 5); ring(31, white, 5); ring(18, acc, 5)
    g.fillStyle = white; g.beginPath(); g.arc(60, 88, 6, 0, 7); g.fill()
  } else if (L.id === 'sport') {
    g.strokeStyle = acc; g.lineWidth = 6; g.beginPath(); g.ellipse(58, 66, 30, 36, 0, 0, Math.PI * 2); g.stroke()
    g.fillStyle = acc; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) g.fillRect(48 + a * 9, 54 + b * 11, 3, 3)
    g.fillRect(53, 102, 10, 40)
    g.fillStyle = '#e8ff3a'; g.beginPath(); g.arc(92, 132, 9, 0, 7); g.fill()
  } else if (L.id === 'gaming') {
    g.fillStyle = acc; g.fillRect(22, 80, 40, 14); g.fillRect(35, 67, 14, 40)
    g.fillStyle = white; [[84, 72], [98, 87], [70, 87], [84, 102]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill() })
  }
  return g.getImageData(0, 0, CW, CH)
}

export function initWorld(host: HTMLElement): WorldAPI {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  // La couleur de fond est écrite telle quelle dans la cible linéaire du compositeur : on la donne donc déjà en
  // linéaire (#07060b converti), sinon la nuit sort gris violacé après la conversion sRGB finale.
  renderer.setClearColor(new THREE.Color().setRGB(0.002125, 0.001821, 0.00335, THREE.SRGBColorSpace), 1)
  host.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 1200)
  const atlas = { value: glyphAtlas() }
  document.fonts.load(`400 44px ${FONT_M}`, RAMP + 'Aa').then(() => { atlas.value = glyphAtlas() }).catch(() => {})

  const shared = {
    uAtlas: atlas, uTime: { value: 0 }, uPx: { value: 600 }, uU: { value: 0 }, uCellW: { value: 6 }, uCellH: { value: 6 }, uFloorY: { value: -3 },
    uPulseK: { value: reduced ? 0.6 : 1 }, uTintK: { value: 0 }, uTint: { value: new THREE.Color('#6edaff') }, uMotion: { value: reduced ? 0 : 1 },
    uMouse: { value: new THREE.Vector2(0, 0) }, uMouseK: { value: 0 }, uAspect: { value: 1 }, uClick: { value: new THREE.Vector3(0, 0, -99) },
  }
  const mat = (fogNear: number, fogFar: number, rise = 5) => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, uAlpha: { value: 1 }, uFogNear: { value: fogNear }, uFogFar: { value: fogFar }, uRise: { value: rise } },
  })

  const narrowAtBoot = innerWidth < 700
  // ---------- 1. l'objet HD ----------
  const charm = new THREE.Group()
  scene.add(charm)
  const OW = 2.1, OH = 3.1, RB = 46, C = 50
  const layerGroups: THREE.Group[] = []
  const objMats: THREE.ShaderMaterial[] = []
  const cPaper = new THREE.Color('#efe6d2'), cWhite = new THREE.Color('#ffffff'), tmp = new THREE.Color(), tmp2 = new THREE.Color()
  // la face est échantillonnée deux fois plus finement en hauteur : le bec du logo est un trait fin
  const layerGeo = (li: number, img: ImageData) => {
    const L = LAYERS[li]
    const R = li === 0 ? 92 : RB, gs = li === 0 ? 0.6 : 1
    const buf = new GlyphBuf()
    const alphaAt = (cx: number, cy: number) => {
      const x = Math.floor(((cx + 0.5) / C) * CW), y = Math.floor(((cy + 0.5) / R) * CH)
      if (x < 0 || y < 0 || x >= CW || y >= CH) return 0
      return img.data[(y * CW + x) * 4 + 3]
    }
    const plate = new THREE.Color(li === 0 ? '#efe6d2' : L.color).lerp(cWhite, 0.35)
    const edge = new THREE.Color(li === 0 ? '#efe6d2' : L.accent).lerp(cWhite, 0.2)
    for (let cy = 0; cy < R; cy++) for (let cx = 0; cx < C; cx++) {
      if (alphaAt(cx, cy) < 128) continue
      const x = Math.floor(((cx + 0.5) / C) * CW), y = Math.floor(((cy + 0.5) / R) * CH)
      const o = (y * CW + x) * 4
      const r = img.data[o] / 255, g = img.data[o + 1] / 255, b = img.data[o + 2] / 255
      const px = (cx / (C - 1) - 0.5) * OW, py = (0.5 - cy / (R - 1)) * OH
      const border = alphaAt(cx - 1, cy) < 128 || alphaAt(cx + 1, cy) < 128 || alphaAt(cx, cy - 1) < 128 || alphaAt(cx, cy + 1) < 128
      const lum = 0.299 * r + 0.587 * g + 0.114 * b
      const seedRow = li * 100 + cy
      if (lum > 0.08) { // motif : glyphe dense, couleur du pixel, au-dessus du seuil du bloom
        tmp.setRGB(r, g, b, THREE.SRGBColorSpace)
        buf.add(px, py, 0, gi(RAMP[Math.max(6, rampIndex(lum * 0.6 + 0.45))]), tmp, li === 0 ? 1.1 : 0.95, 0.082 * (li === 0 ? 0.8 : 1), seedRow, cx / C, KIND.object)
      } else if (border) {
        if (li === 0 && cy % 2) continue
        buf.add(px, py, 0, gi((cx + cy) % 3 ? '#' : '%'), edge, 0.5, 0.08, seedRow, cx / C, KIND.object)
      } else { // plaque : trame discrète (on voit à travers, les couches se lisent en profondeur)
        const hsh = Math.sin(cx * 12.9898 + cy * 78.233 + li * 3.1) * 43758.5453 % 1
        const hh = Math.abs(hsh)
        if (hh > 0.62 * gs) continue
        buf.add(px, py, 0, gi(hh < 0.38 ? '·' : hh < 0.52 ? '.' : ':'), plate, li === 0 ? 0.11 : 0.085, 0.07, seedRow, cx / C, KIND.object)
      }
    }
    return buf.geometry()
  }
  const facePts: THREE.Points[] = []
  LAYERS.forEach((_, li) => {
    const grp = new THREE.Group()
    const m = mat(100, 200)
    objMats.push(m)
    const pts = new THREE.Points(layerGeo(li, layerCanvas(li)), m)
    if (li === 0) facePts.push(pts)
    pts.frustumCulled = false
    grp.add(pts)
    grp.userData.z0 = (LAYERS.length / 2 - li) * 0.075
    charm.add(grp)
    layerGroups.push(grp)
  })
  // le logo : on reprend le SVG du menu, en couleur papier, et on redessine la face avec
  const markSvg = document.querySelector('.mark svg')
  if (markSvg) {
    const src = new XMLSerializer().serializeToString(markSvg).replace(/currentColor/g, '#efe6d2')
    const im = new Image()
    im.onload = () => { const old = facePts[0].geometry; facePts[0].geometry = layerGeo(0, layerCanvas(0, im)); old.dispose() }
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src.includes('xmlns=') ? src : src.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'))
  }
  // étiquettes : une par couche de compétence (la face porte déjà « HD »). Une sur deux en haut, une sur deux en bas :
  // les coins voisins sont proches à l'écran, l'alternance laisse à chaque étiquette la place de son détail.
  const SHORT: Record<string, string> = { data: 'Écho · AUC 0,84', ux: 'Concepteur Designer UI', tech: 'Next.js · Supabase', marketing: 'M2 Data Marketing', sport: 'padelsnipe.com', gaming: 'Padel Snipe Smash' }
  const lum = (c: THREE.Color) => 0.3 * c.r + 0.59 * c.g + 0.11 * c.b
  const labelMats: THREE.ShaderMaterial[] = []
  const labelRes = { value: new THREE.Vector2(1, 1) }, labelEm = { value: 11 }
  LAYERS.forEach((L, li) => {
    if (li === 0) return
    const buf = { pos: [] as number[], glyph: [] as number[], col: [] as number[], off: [] as number[], size: [] as number[] }
    // téléphone : pas de place au-dessus (le titre) ni à droite ; toutes en bas, sur deux rangs, le texte à gauche du coin
    const top = !narrowAtBoot && li % 2 === 1
    const deep = narrowAtBoot && li % 2 === 0
    // le coin droit de la plaque, en haut ou en bas
    const ax = OW / 2 - 0.04, ay = top ? OH / 2 - 0.04 : -OH / 2 + 0.04
    // la couleur du motif de la plaque, éclaircie jusqu'à être lisible sur la nuit
    const c = new THREE.Color(L.accent)
    while (lum(c) < 0.5) c.lerp(cWhite, 0.12)
    const dim = new THREE.Color('#9b97ab')
    const add = (ch: string, x: number, y: number, col: THREE.Color, k: number, size: number) => {
      if (ch === ' ') return
      buf.pos.push(ax, ay, 0); buf.glyph.push(gi(ch)); buf.col.push(col.r * k, col.g * k, col.b * k); buf.off.push(x / size, y / size); buf.size.push(size)
    }
    const dir = top ? 1 : -1
    // repère de coin, puis un trait fin qui monte (ou descend) jusqu'au texte
    add('+', 0, 0, c, 0.9, 1)
    for (let k = 1; k <= (deep ? 6 : 3); k++) add('|', 0, dir * k * 0.62, c, 0.42, 1)
    const name = L.label.replace(' / ', '/')
    // le nom d'abord, le détail dessous, en haut comme en bas
    const yName = top ? 3.95 : deep ? -4.6 : -2.7, yStat = top ? 2.85 : -3.85
    const x0 = narrowAtBoot ? -0.6 - name.length * 0.636 : 0.9
    ;[...name].forEach((ch, i) => add(ch, x0 + i * 0.636, yName, c, 0.95, 1))
    const st = SHORT[L.id]
    if (st && !narrowAtBoot) [...st].forEach((ch, i) => add(ch, 0.9 + i * 0.636 * 0.82, yStat, dim, 0.85, 0.82))
    const g2 = new THREE.BufferGeometry()
    g2.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3))
    g2.setAttribute('aGlyph', new THREE.Float32BufferAttribute(buf.glyph, 1))
    g2.setAttribute('aCol', new THREE.Float32BufferAttribute(buf.col, 3))
    g2.setAttribute('aOff', new THREE.Float32BufferAttribute(buf.off, 2))
    g2.setAttribute('aSize', new THREE.Float32BufferAttribute(buf.size, 1))
    const m = new THREE.ShaderMaterial({ vertexShader: LABEL_V, fragmentShader: LABEL_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { uAtlas: atlas, uEm: labelEm, uRes: labelRes, uAlpha: { value: 0 } } })
    labelMats[li] = m
    const pts = new THREE.Points(g2, m)
    pts.frustumCulled = false
    pts.renderOrder = 5
    layerGroups[li].add(pts)
  })
  // particules qui montent autour de l'objet
  const partHero = (() => {
    const buf = new GlyphBuf()
    const cols = LAYERS.slice(1).map((L) => new THREE.Color(L.accent))
    const glyphs = ['·', '.', '+', '*', '0', '1', ':']
    for (let i = 0; i < 520; i++) {
      const a = rnd() * Math.PI * 2, rr = 0.4 + Math.pow(rnd(), 0.6) * 2.6
      const c = cols[i % cols.length]
      buf.add(Math.cos(a) * rr, -2.6 + rnd() * 1.2, Math.sin(a) * rr * 0.7, gi(glyphs[i % glyphs.length]), c, 0.5 + rnd() * 0.9, 0.06 + rnd() * 0.05, rnd() * 100, rnd(), KIND.particle)
    }
    const m = mat(100, 200, 6.5)
    const p = new THREE.Points(buf.geometry(), m)
    p.frustumCulled = false
    scene.add(p)
    return { p, m }
  })()
  const haloMat = new THREE.ShaderMaterial({ vertexShader: HALO_V, fragmentShader: HALO_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uCol: { value: new THREE.Color('#f5e6c8') }, uK: { value: 0.05 } } })
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5), haloMat)
  halo.position.z = -1.2
  halo.renderOrder = -1
  scene.add(halo)

  // lumières des torches, partagées par le marais et le décor (xyz, intensité qui vacille)
  const lightsU = { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -99, 0, 0)) }

  // ---------- le marais (voir MARSH_V) ----------
  const marsh = (() => {
    const pos: number[] = [], seg: number[] = [], nn: number[] = [], size: number[] = [], sd: number[] = [], type: number[] = [], col: number[] = []
    // bruit de valeur lissé : il décide des touffes et des chenaux d'eau
    const hs = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
    const vn = (x: number, z: number) => {
      const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi
      const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf)
      return mix(mix(hs(xi, zi), hs(xi + 1, zi), u), mix(hs(xi, zi + 1), hs(xi + 1, zi + 1), u), v)
    }
    const cReed = [new THREE.Color('#1f5a4e'), new THREE.Color('#5d9160'), new THREE.Color('#a39a62')]
    const cWater = new THREE.Color('#3f8fb3'), cGlint = new THREE.Color('#e8e2cf'), cMoonW = new THREE.Color(), cFly = new THREE.Color('#b0dc0a'), c = new THREE.Color()
    const push = (x: number, y: number, z: number, s: number, n: number, sz: number, seed: number, ty: number, cc: THREE.Color, k: number) => {
      pos.push(x, y, z); seg.push(s); nn.push(n); size.push(sz); sd.push(seed); type.push(ty); col.push(cc.r * k, cc.g * k, cc.b * k)
    }
    // tout le chemin jusqu'à la porte ; le sentier reste dégagé, le lac (côté lune) n'a que de l'eau
    const N = narrowAtBoot ? 8000 : 17000
    for (let i = 0; i < N; i++) {
      const z = 6 - Math.pow(rnd(), 0.9) * (6 - GATE_Z - 2)
      const half = Math.min(5 + (9 - z) * 0.48, 20)
      const x = (rnd() * 2 - 1) * half
      if (Math.abs(x) < 1.3 && rnd() > 0.06) continue
      const inLake = x > LAKE.x0 && x < LAKE.x1 && z > LAKE.z0 && z < LAKE.z1
      const clump = inLake ? 0 : vn(x * 0.28, z * 0.32) * 0.75 + vn(x * 0.9, z * 0.9) * 0.25
      const seed = rnd() * 100
      const sz = 0.15 + rnd() * 0.08
      if (clump < 0.42) { // chenal d'eau
        // le lac reflète la lune : son eau est plus claire du côté de la lumière
        if (rnd() < (inLake ? 0.95 : 0.55)) push(x, FLOOR - 0.02, z, 0, 1, sz * 0.9, seed, 1, inLake ? cMoonW.copy(cWater).lerp(cGlint, clamp(1 - Math.abs(x - 15) / 9) * 0.5) : cWater, (0.55 + rnd() * 0.25) * (inLake ? 1.15 : 1))
        continue
      }
      const n = 2 + Math.round((clump - 0.42) * 7 + rnd() * 1.4)
      c.copy(cReed[0]).lerp(cReed[1], clamp((clump - 0.42) * 2.2)).lerp(cReed[2], rnd() < 0.18 ? 0.7 : 0)
      const k = 0.6 + rnd() * 0.4
      for (let s = 0; s < n; s++) push(x, FLOOR, z, s, n, sz, seed, 0, c, k)
    }
    for (let i = 0; i < (narrowAtBoot ? 110 : 240); i++) push((rnd() * 2 - 1) * 12, FLOOR, 4 - rnd() * (4 - GATE_Z), 0, 1, 0.09, rnd() * 100, 2, cFly, 0.9)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('aSeg', new THREE.Float32BufferAttribute(seg, 1))
    geo.setAttribute('aN', new THREE.Float32BufferAttribute(nn, 1))
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1))
    geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1))
    geo.setAttribute('aType', new THREE.Float32BufferAttribute(type, 1))
    geo.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3))
    const m = new THREE.ShaderMaterial({ vertexShader: MARSH_V, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { uAtlas: atlas, uTime: shared.uTime, uPx: shared.uPx, uMotion: shared.uMotion, uMouse: shared.uMouse, uMouseK: shared.uMouseK, uAspect: shared.uAspect,
        uAlpha: { value: 0 }, uIntro: { value: reduced ? 1 : 0 }, uGlow: { value: new THREE.Vector3(1.35, 1, 0) }, uL: lightsU } })
    const p = new THREE.Points(geo, m)
    p.frustumCulled = false
    p.renderOrder = -2
    scene.add(p)
    return m
  })()

  // ---------- le décor du voyage (decor.ts) ----------
  const decor = buildDecor(narrowAtBoot)
  const decorMat = (near: number, far: number) => new THREE.ShaderMaterial({ vertexShader: DECOR_V, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    uniforms: { uAtlas: atlas, uTime: shared.uTime, uPx: shared.uPx, uMotion: shared.uMotion, uAlpha: { value: 1 }, uFogNear: { value: near }, uFogFar: { value: far }, uL: lightsU } })
  const nearMat = decorMat(14, 62), farMat = decorMat(900, 1000)
  const decorNear = new THREE.Points(decor.near, nearMat), decorFar = new THREE.Points(decor.far, farMat)
  decorNear.frustumCulled = decorFar.frustumCulled = false
  decorFar.renderOrder = -4; decorNear.renderOrder = -3
  scene.add(decorFar, decorNear)
  const skyMat = new THREE.ShaderMaterial({ vertexShader: HALO_V, fragmentShader: SKY_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    uniforms: { uMoon: { value: new THREE.Vector2(0.564, 0.5) }, uK: { value: 1 } } })
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1500, 750), skyMat)
  sky.position.set(0, 120, -440)
  sky.renderOrder = -6
  scene.add(sky)
  const moonHalo = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShaderMaterial({ vertexShader: HALO_V, fragmentShader: HALO_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uCol: { value: new THREE.Color('#d9dcec') }, uK: { value: 0.05 } } }))
  moonHalo.position.copy(MOON).add(new THREE.Vector3(0, 0, -2))
  moonHalo.renderOrder = -5
  scene.add(moonHalo)
  // chaque torche jette un peu de lumière autour d'elle (un halo doux, en plus de l'éclairage du marais)
  const torchHalos = decor.torches.map((t) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.ShaderMaterial({ vertexShader: HALO_V, fragmentShader: HALO_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uCol: { value: new THREE.Color('#ff9a3c') }, uK: { value: 0.3 } } }))
    m.position.copy(t)
    scene.add(m)
    return m
  })

  // ---------- 4. le sol de la salle : des dalles de pierre sous les cartes ----------
  // x en cellules (une dalle par carte), il glisse avec la carte au centre ; les joints sont les anciennes lignes
  const latBuf = new GlyphBuf()
  const cLat = new THREE.Color('#a39886')
  const zLv = [MAT_Z + 1.4, MAT_Z - 3, MAT_Z - 8, MAT_Z - 14, MAT_Z - 21]
  let lid = 5000
  for (const zz of zLv) {
    const rid = lid++
    const steps = K * 26
    for (let k = 0; k < steps; k++) latBuf.add((k / steps) * K - K / 2, 0, zz, gi(k % 13 === 0 ? '|' : '_'), cLat, 0.3, 0.14, rid, k / steps, KIND.lattice)
  }
  for (let xi = 0; xi < K; xi++) {
    const rid = lid++
    const xc = xi - K / 2 + 0.5
    for (let zz = MAT_Z + 1.4; zz > MAT_Z - 30; zz -= 0.34) latBuf.add(xc, 0, zz, gi('|'), cLat, 0.16, 0.13, rid, (MAT_Z + 1.4 - zz) / 31, KIND.lattice)
  }
  // le grain de la pierre
  for (let xs = 0; xs < K * 5; xs++) for (let zz = MAT_Z + 1.2; zz > MAT_Z - 30; zz -= 0.9) {
    if ((xs * 7 + Math.round(zz * 3)) % 3 === 0) continue
    latBuf.add(xs / 5 - K / 2 + 0.1, 0, zz + (xs % 2) * 0.4, gi(xs % 4 ? '.' : ':'), cLat, 0.09, 0.12, lid, 0, KIND.lattice)
  }
  const latMat = mat(10, 44)
  const lattice = new THREE.Points(latBuf.geometry(), latMat)
  lattice.frustumCulled = false
  scene.add(lattice)
  const partMat = (() => {
    const buf = new GlyphBuf()
    for (let i = 0; i < 260; i++) buf.add((rnd() * 2 - 1) * 9, 0, MAT_Z + 1 - rnd() * 10, gi(['·', '.', '+', '*'][i % 4]), cWhite, 0.25 + rnd() * 0.5, 0.07 + rnd() * 0.05, rnd() * 100, rnd(), KIND.particle)
    const m = mat(10, 40, 6)
    const p = new THREE.Points(buf.geometry(), m)
    p.frustumCulled = false
    scene.add(p)
    return { p, m }
  })()
  const poolMat = new THREE.ShaderMaterial({ vertexShader: HALO_V, fragmentShader: HALO_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uCol: { value: new THREE.Color('#6edaff') }, uK: { value: 0 } } })
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), poolMat)
  pool.rotation.x = -Math.PI / 2
  pool.position.set(0, -3, MAT_Z - 1)
  scene.add(pool)

  // ---------- rendu : scène + bloom + sortie sRGB ----------
  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.75, 0.45, 0.72)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())

  let w = 1, h = 1
  function resize() {
    w = host.clientWidth; h = host.clientHeight
    renderer.setSize(w, h, false)
    composer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const pr = renderer.getPixelRatio()
    labelRes.value.set(w * pr, h * pr)
    labelEm.value = (w < 700 ? 10 : 12) * pr
  }
  new ResizeObserver(resize).observe(host)
  resize()

  const S: WorldState = { open: 0, leave: 0, dive: 0, u: 0, dash: 0, tint: '#6edaff', tintK: 0 }
  const tintTarget = new THREE.Color('#6edaff')
  let floorPx = 0, spacingPx = 1, rowPx = 1
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 }
  // pointeur pour les glyphes : seulement avec une souris, hors mouvement réduit
  const fine = !reduced && matchMedia('(hover: hover) and (pointer: fine)').matches
  const ptr = { x: 0, y: 0, k: 0, tk: 0 }
  addEventListener('pointermove', (e) => {
    mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1
    if (fine && e.pointerType === 'mouse') { ptr.x = mouse.tx; ptr.y = -mouse.ty; ptr.tk = 1 }
  }, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => { ptr.tk = 0 })
  let paused = false, visible = true
  new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(host)
  const clock = new THREE.Clock()
  const look = new THREE.Vector3(), up = new THREE.Vector3()
  const t0 = performance.now()

  function frame() {
    requestAnimationFrame(frame)
    if (paused || !visible) return
    const t = clock.getElapsedTime()
    shared.uTime.value = reduced ? 3 : t
    mouse.x += (mouse.tx - mouse.x) * 0.05
    mouse.y += (mouse.ty - mouse.y) * 0.05
    // un ressort léger : le creux suit le curseur avec un peu de retard
    ptr.k += (ptr.tk - ptr.k) * 0.06
    shared.uMouse.value.x += (ptr.x - shared.uMouse.value.x) * 0.18
    shared.uMouse.value.y += (ptr.y - shared.uMouse.value.y) * 0.18
    shared.uMouseK.value = ptr.k
    shared.uAspect.value = w / h
    const narrow = w < 700

    // --- objet : monte à l'ouverture (couche par couche), se démonte au scroll, sort par le haut ---
    const since = (performance.now() - t0) / 1000
    const open = sss(S.open), leave = sss(S.leave)
    // À la sortie, l'objet ne s'en va plus par le haut : il pivote face à nous, se centre et ses couches s'écartent
    // en profondeur. La caméra plonge à travers, plaque après plaque : on passe entre les caractères.
    const lay = (narrow ? 0 : 1.35) * (1 - leave)
    charm.position.set(lay, (narrow ? 0.35 : 0) * (1 - leave) + (reduced ? 0 : Math.sin(t * 0.8) * 0.05 * (1 - leave)), 0)
    const rest = 1 - leave
    charm.rotation.y = (-0.32 - open * 0.62 + mouse.x * 0.28 + (reduced ? 0 : Math.sin(t * 0.35) * 0.08)) * rest
    charm.rotation.x = (0.06 + open * 0.2 + mouse.y * 0.12) * rest
    const scale = (narrow ? 0.78 : 1) * (1 - open * 0.08) * (1 + leave * 0.25)
    charm.scale.setScalar(scale)
    const gap = (narrow ? 0.26 : 0.34) + leave * 0.9
    layerGroups.forEach((g, i) => {
      const c = i - (layerGroups.length - 1) / 2
      // montée d'intro : chaque couche arrive du bas, décalée de 120 ms (l'objet « s'assemble »)
      const k = reduced ? 1 : sss((since - 1.0 - (layerGroups.length - 1 - i) * 0.12) / 1.1)
      g.position.set(c * open * 0.12 * rest, -c * open * 0.13 * rest - (1 - k) * 4.5, g.userData.z0 - c * open * gap * 2)
    })
    // Fermé, on ne voit que la face : les couches du dessous restent voilées (sinon sept plaques empilées
    // s'additionnent en une tache blanche). Elles s'allument une à une quand l'objet se démonte. Une fois la caméra
    // passée au travers, on les éteint (elles sont derrière nous).
    const passed = 1 - sss((S.dive - 0.3) / 0.2)
    const show = passed * (reduced ? 1 : sss((since - 0.9) / 0.8))
    objMats.forEach((m, i) => { m.uniforms.uAlpha.value = show * (i === 0 ? 1 : 0.12 + 0.88 * sss(open * 1.4 - i * 0.05)) })
    // étiquettes : elles arrivent une à une quand l'objet est démonté, et partent dès qu'on plonge
    const lk = clamp(1 - leave * 3)
    labelMats.forEach((m, i) => { if (m) m.uniforms.uAlpha.value = (reduced ? 1 : sss((since - 1.6) / 0.6)) * sss((open - 0.45 - i * 0.05) / 0.3) * lk })
    partHero.p.position.copy(charm.position)
    partHero.m.uniforms.uAlpha.value = passed * (1 - leave * 0.6) * (0.35 + open * 0.65)
    halo.position.set(charm.position.x, charm.position.y, -1.4)
    haloMat.uniforms.uK.value = 0.07 * (1 - leave) * (0.6 + 0.4 * open)
    // le marais : apparaît après l'objet, reste sous nous pendant la plongée, s'éteint avant la matrice
    if (!reduced) marsh.uniforms.uIntro.value = clamp((since - 0.6) / 1.6)
    marsh.uniforms.uAlpha.value = 1
    marsh.uniforms.uGlow.value.set(charm.position.x, (1 - leave) * (0.7 + 0.3 * open), charm.position.z)

    // --- caméra : hero → plongée → matrice → traversée de la carte ---
    const e = sss(S.dive)
    const dash = sss(S.dash)
    let cz = mix(narrow ? 11.5 : CAM_Z0, CAM_MAT, e) - dash * 12.5
    // on marche : la caméra descend à hauteur d'homme sur le sentier, avec un pas à peine sensible
    const walk = Math.sin(Math.PI * e)
    const cy = -1.25 * walk + (reduced ? 0 : Math.sin(cz * 1.25) * 0.035 * walk)
    const par = 1 - dash
    camera.fov = 40 + walk * 8 + dash * 28
    camera.updateProjectionMatrix()
    camera.position.set(mouse.x * 0.35 * par, cy - mouse.y * 0.22 * par, cz)
    look.set(mouse.x * 0.1 * (1 - e), cy * 0.55 + walk * 0.35, cz - 14)
    const roll = reduced ? 0 : Math.sin(cz * 0.625) * 0.006 * walk
    up.set(Math.sin(roll), Math.cos(roll), 0)
    camera.up.copy(up)
    camera.lookAt(look)
    shared.uPx.value = (h * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))

    // --- matrice : le treillis suit la carte au centre et la mise en page du DOM ---
    const visH = 2 * 14 * Math.tan(THREE.MathUtils.degToRad(40 / 2))
    const ppu = h / visH
    shared.uCellW.value = spacingPx / ppu
    shared.uCellH.value = rowPx / ppu
    shared.uFloorY.value = (0.5 - floorPx / h) * visH
    shared.uU.value = S.u
    tintTarget.set(S.tint)
    shared.uTint.value.lerp(tintTarget, 0.08)
    shared.uTintK.value = S.tintK
    latMat.uniforms.uAlpha.value = sss((S.dive - 0.75) / 0.25)
    partMat.m.uniforms.uAlpha.value = latMat.uniforms.uAlpha.value
    partMat.p.position.y = shared.uFloorY.value
    pool.position.y = shared.uFloorY.value - 0.02
    poolMat.uniforms.uCol.value.copy(shared.uTint.value)
    poolMat.uniforms.uK.value = 0.32 * latMat.uniforms.uAlpha.value
    // torches : les huit plus proches devant la caméra éclairent ; leur flamme vacille
    let li = 0
    for (let k = 0; k < decor.torches.length && li < 8; k++) {
      const tp = decor.torches[k]
      if (tp.z > cz + 6 || tp.z < cz - 60) continue
      const fl = reduced ? 0.9 : 0.8 + 0.12 * Math.sin(t * 13 + k * 3.1) + 0.08 * Math.sin(t * 7.3 + k)
      lightsU.value[li++].set(tp.x, tp.y, tp.z, fl)
      torchHalos[k].material.uniforms.uK.value = 0.13 * fl
    }
    for (; li < 8; li++) lightsU.value[li].set(0, -99, 0, 0)

    composer.render()
  }
  frame()

  return {
    set: (s) => Object.assign(S, s),
    layout: (sp, fl, rw) => { spacingPx = sp; floorPx = fl; rowPx = rw },
    pause: (b) => { paused = b },
    pulse: (x, y) => { if (!reduced) shared.uClick.value.set((x / w) * 2 - 1, 1 - (y / h) * 2, shared.uTime.value) },
  }
}
