// Le rendu du moteur v6, en quatre temps à chaque image :
//   1. la scène est rendue à la taille de la grille (deux échantillons par case et par axe) dans le G-buffer ;
//   2. la profondeur de la scène est écrite à pleine résolution (pour cacher l'herbe et les particules derrière les objets) ;
//   3. la passe de glyphes remplit chaque case : glyphe de la rampe selon la lumière, ou glyphe de contour orienté ;
//   4. la couche fine (herbe en traits, runes, poils) est dessinée par-dessus, puis la lueur et la sortie.
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { engineAtlas, ACOLS, AROWS } from './atlas'
import { matTexture, RAMP_W, MAT } from './materials'
import { LIGHTS } from './lit'

export type GlyphParams = {
  cell: number // hauteur d'une case en px CSS
  aspect: number // largeur / hauteur d'une case
  gain: number // lumière -> rampe
  gamma: number
  boost: number // éclat des glyphes
  fill: number // fond de case (0 = noir entre les glyphes)
  edge: number // seuil des contours (écart de profondeur relatif)
  edgeK: number // éclat des contours
  bg: THREE.Color
  bloom: number
  bloomRadius: number
  bloomThreshold: number
  ss: number // échantillons par case et par axe dans le G-buffer
  dither: number // tramage entre deux niveaux de rampe
  sat: number // saturation des glyphes
  jitter: number // éclat propre à chaque case
  // le ciel (cases vides) : 0 = fond uni `bg` (comportement d'origine) ; 1 = dégradé de ciel, nuages et étoiles en glyphes
  sky: number
  skyTop: THREE.Color // zénith
  skyMid: THREE.Color
  skyLow: THREE.Color // horizon
  clouds: number // densité des traînées de nuages (glyphes - ~ =)
  cloudCol: THREE.Color
  stars: number // 0 à 1
  sun: THREE.Vector4 // disque en glyphes : x, y à l'écran (0..1), rayon (fraction de la hauteur), intensité
  sunCol: THREE.Color
  moon: THREE.Vector4
  moonCol: THREE.Color
  skyDrift: number // vitesse des nuages (0 en mouvement réduit)
  // la brume : les cases lointaines prennent la couleur du ciel derrière elles (0 = rien)
  mist: number
  mistNear: number // en unités du monde (divisées par LIGHTS.uFar)
  mistFar: number
}

export const DEFAULT_PARAMS: GlyphParams = {
  cell: 12, aspect: 0.62, gain: 1.7, gamma: 0.95, boost: 2.1, fill: 0.0, edge: 0.04, edgeK: 1.25,
  bg: new THREE.Color('#030306'), bloom: 0.7, bloomRadius: 0.5, bloomThreshold: 0.8, ss: 2, dither: 0.9, sat: 0.75, jitter: 0.35,
  sky: 0, skyTop: new THREE.Color('#030306'), skyMid: new THREE.Color('#030306'), skyLow: new THREE.Color('#030306'),
  clouds: 0, cloudCol: new THREE.Color('#ffffff'), stars: 0,
  sun: new THREE.Vector4(0.5, 0.5, 0.05, 0), sunCol: new THREE.Color('#ffd27a'),
  moon: new THREE.Vector4(0.5, 0.5, 0.04, 0), moonCol: new THREE.Color('#f2efe8'),
  skyDrift: 1, mist: 0, mistNear: 30, mistFar: 120,
}
/** Copie des paramètres : les couleurs et vecteurs ne sont jamais partagés d'un moteur à l'autre. */
function cloneParams(p: GlyphParams): GlyphParams {
  const o = { ...p } as Record<string, unknown>
  for (const k in o) { const v = o[k] as { clone?: () => unknown }; if (v && typeof v === 'object' && typeof v.clone === 'function') o[k] = v.clone() }
  return o as GlyphParams
}

const QUAD_V = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

const GLYPH_F = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 outC;
uniform sampler2D tC, tI, uAtlas, uMat;
uniform vec2 uGrid;      // nombre de cases (colonnes, lignes)
uniform vec2 uCellPx;    // taille d'une case en px de tampon
uniform float uSS, uGain, uGamma, uBoost, uFill, uEdge, uEdgeK, uDither, uSat, uJitter;
uniform vec3 uBg;
uniform vec2 uAtlasGrid;
// le ciel et la brume
uniform float uSky, uClouds, uStars, uMist, uTime, uPitch, uYaw, uHalfV, uHalfH, uRowSky, uRowDisc;
uniform vec3 uSkyTop, uSkyMid, uSkyLow, uCloudCol, uSunCol, uMoonCol2;
uniform vec4 uSun, uMoonS;
uniform vec2 uMistR;
varying vec2 vUv;

float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y);
}
float aspectRatio() { return (uGrid.x * uCellPx.x) / (uGrid.y * uCellPx.y); }
// angles de vue : linéaires sur l'écran (l'écart avec l'arc tangente reste sous 0,3° aux focales du site)
float elevAt(float y) { return uPitch + (y * 2.0 - 1.0) * uHalfV; }
float azAt(float x) { return uYaw + (x * 2.0 - 1.0) * uHalfH; }
// couleur du ciel en un point de l'écran : dégradé horizon -> zénith, halo autour du soleil
vec3 skyAt(vec2 uv) {
  float e = elevAt(uv.y);
  vec3 c = mix(uSkyLow, uSkyMid, smoothstep(-0.04, 0.2, e));
  c = mix(c, uSkyTop, smoothstep(0.12, 0.6, e));
  if (uSun.w <= 0.001) return c;
  vec2 d = (uv - uSun.xy) * vec2(aspectRatio(), 1.0);
  float r = length(d);
  float halo = 0.3 * exp(-r * r / max(uSun.z * uSun.z * 4.0, 1e-5)) + 0.14 * exp(-r * 3.0);
  // la lumière rasante : une bande plus chaude le long de l'horizon, du côté du soleil
  float band = exp(-abs(e) * 9.0) * exp(-abs(d.x) * 0.9) * 0.2;
  c += uSunCol * uSun.w * (halo + band);
  return c;
}

// échantillon le plus proche de la caméra parmi les sous-échantillons de la case
void cellSample(ivec2 cell, out vec4 C, out vec4 I, out float cover) {
  int ss = int(uSS);
  float best = 2.0; C = vec4(0.0); I = vec4(0.0, 0.0, 1.0, 0.0);
  for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) {
    if (x >= ss || y >= ss) continue;
    ivec2 p = cell * ss + ivec2(x, y);
    vec4 c = texelFetch(tC, p, 0); vec4 i = texelFetch(tI, p, 0);
    if (c.a > 0.0 && i.z < best) { best = i.z; C = c; I = i; }
  }
  // moyenne des sous-échantillons de la même matière (adoucit la couleur, mesure la couverture)
  vec3 acc = vec3(0.0); float lv = 0.0; float n = 0.0;
  for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) {
    if (x >= ss || y >= ss) continue;
    ivec2 p = cell * ss + ivec2(x, y);
    vec4 c = texelFetch(tC, p, 0); vec4 i = texelFetch(tI, p, 0);
    if (abs(c.a - C.a) < 0.001 && C.a > 0.0) { acc += c.rgb; lv += i.w; n += 1.0; }
  }
  cover = n / (uSS * uSS);
  if (n > 0.0) { C.rgb = acc / n; I.w = lv / n; }
}

float depthAt(ivec2 cell) {
  ivec2 g = ivec2(uGrid);
  cell = clamp(cell, ivec2(0), g - 1);
  vec4 C; vec4 I; float cv; cellSample(cell, C, I, cv);
  return C.a > 0.0 ? I.z : 1.0;
}

float glyph(float idx, vec2 f) {
  vec2 a = vec2(mod(idx, uAtlasGrid.x), floor(idx / uAtlasGrid.x));
  // marge dans la case de l'atlas : sinon le glyphe voisin déborde en fines lignes
  vec2 q = vec2(f.x, 1.0 - f.y) * 0.86 + 0.07;
  vec2 uv = (a + q) / uAtlasGrid;
  return textureLod(uAtlas, uv, max(0.0, log2(48.0 / uCellPx.y) - 0.6)).r;
}

void main() {
  vec2 px = gl_FragCoord.xy;
  ivec2 cell = ivec2(floor(px / uCellPx));
  vec2 f = fract(px / uCellPx);
  vec4 C; vec4 I; float cover;
  cellSample(cell, C, I, cover);
  vec3 bg = uBg;
  if (C.a <= 0.0) {
    if (uSky <= 0.0) { outC = vec4(bg, 1.0); return; }
    // le ciel : un dégradé, et des glyphes (traînées de nuages, étoiles, disques du soleil et de la lune)
    vec3 sk = mix(bg, skyAt(vUv), uSky);
    vec2 cu = (vec2(cell) + 0.5) / uGrid;
    float e = elevAt(cu.y), az = azAt(cu.x);
    float hc = h2(vec2(cell) * 0.731 + 3.1);
    float ar = aspectRatio();
    float rs = length((cu - uSun.xy) * vec2(ar, 1.0)) / max(uSun.z, 1e-4);
    float rm = length((cu - uMoonS.xy) * vec2(ar, 1.0)) / max(uMoonS.z, 1e-4);
    float gidx = -1.0; vec3 gc = vec3(0.0);
    if (uSun.w > 0.001 && rs < 1.0) {
      float lv = clamp(floor((1.0 - rs * rs * 0.7) * 8.0 + (hc - 0.5) * 0.8), 2.0, 7.0);
      gidx = texelFetch(uMat, ivec2(int(lv), int(uRowDisc)), 0).r;
      gc = uSunCol * (1.6 + 1.2 * (1.0 - rs)) * uSun.w;
    } else if (uMoonS.w > 0.001 && rm < 1.0) {
      float lv = clamp(floor((1.0 - rm * rm * 0.8) * 7.0 + (hc - 0.5) * 0.8), 1.0, 7.0);
      gidx = texelFetch(uMat, ivec2(int(lv), int(uRowDisc)), 0).r;
      gc = uMoonCol2 * uMoonS.w;
    } else if (uClouds > 0.0 || uStars > 0.0) {
      // les nuages : de longues traînées couchées sur l'horizon, éclairées par dessous
      float n = n2(vec2(az * 4.0 + uTime * 0.012, e * 24.0)) * 0.62 + n2(vec2(az * 11.0 - uTime * 0.02, e * 55.0)) * 0.38;
      float band = smoothstep(-0.01, 0.06, e) * (1.0 - smoothstep(0.3, 0.75, e));
      float cl = smoothstep(0.52, 0.86, n) * band * uClouds;
      float st = step(0.982, hc) * smoothstep(0.12, 0.45, e) * uStars;
      if (cl > 0.03) {
        float lv = clamp(floor(cl * 9.0 + (hc - 0.5) * 1.2), 1.0, 7.0);
        gidx = texelFetch(uMat, ivec2(int(lv), int(uRowSky)), 0).r;
        // dessous des nuages pris par la lumière du soleil, plus près de l'horizon
        gc = mix(sk * 1.25, uCloudCol, 0.45 + 0.4 * cl) * (0.75 + 0.5 * (1.0 - smoothstep(0.0, 0.4, e)));
      } else if (st > 0.0) {
        float lv = hc > 0.996 ? 3.0 : (hc > 0.99 ? 2.0 : 1.0);
        gidx = texelFetch(uMat, ivec2(int(lv), int(uRowDisc)), 0).r;
        gc = vec3(0.75, 0.8, 1.0) * st * (0.6 + 0.9 * fract(hc * 91.7));
      }
    }
    float gm = gidx >= 0.0 ? glyph(gidx, f) : 0.0;
    outC = vec4(sk + gc * gm, 1.0);
    return;
  }
  int row = int(C.a * 255.0);

  // contours : saut de profondeur avec les voisines, la case la plus proche porte le trait
  float d = I.z;
  float dl = depthAt(cell + ivec2(-1, 0)), dr = depthAt(cell + ivec2(1, 0));
  float dd = depthAt(cell + ivec2(0, -1)), du = depthAt(cell + ivec2(0, 1));
  vec2 g = vec2(dr - dl, du - dd);
  float jump = max(max(dl, dr), max(dd, du)) - d;
  float k = -1.0;
  if (jump > uEdge * max(d, 0.02) * 6.0) {
    // le contour suit la tangente : perpendiculaire au gradient de profondeur
    float ang = atan(g.y, g.x);
    float a = mod(ang + 3.14159265, 3.14159265); // 0..pi
    // gradient horizontal -> trait vertical, gradient vertical -> trait horizontal
    if (a < 0.3927 || a >= 2.7489) k = 1.0;        // |
    else if (a < 1.1781) k = 3.0;                   // \\
    else if (a < 1.9635) k = 0.0;                   // -
    else k = 2.0;                                   // /
  }

  // courbe douce : la lumière ne sature jamais la rampe d'un coup
  float L = pow(1.0 - exp(-max(I.w, 0.0) * uGain), uGamma);
  vec4 M = texelFetch(uMat, ivec2(12, row), 0); // albédo, brillance
  vec4 M2 = texelFetch(uMat, ivec2(13, row), 0); // émission, tramage, éclat
  float mDither = M2.g;
  float dn = fract(sin(dot(vec2(cell), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  float dn2 = fract(sin(dot(vec2(cell), vec2(39.3468, 11.135))) * 24634.6345) - 0.5;
  float lvl = clamp(floor(L * ${RAMP_W}.0 + dn * uDither * mDither), 0.0, ${RAMP_W - 1}.0);
  float idx = texelFetch(uMat, ivec2(k >= 0.0 ? ${RAMP_W}.0 + k : lvl, float(row)), 0).r;
  float gm = glyph(idx, f);
  // couleur : la matière donne la teinte, la lumière donne l'éclat (une matière sombre éclairée reste lisible)
  float m = max(C.r, max(C.g, C.b));
  vec3 hue = C.rgb / max(m, 1e-4);
  hue = mix(vec3(dot(hue, vec3(0.3, 0.55, 0.15))), hue, uSat);
  hue = mix(hue, vec3(1.0), L * L * M.a * 0.8); // les reflets des matières brillantes tirent vers le blanc
  // chaque glyphe a son éclat propre (scintillement fixe d'une case à l'autre)
  vec3 col = hue * uBoost * M2.b * (0.06 + 0.94 * L) * (1.0 + dn2 * uJitter) * (k >= 0.0 ? uEdgeK : 1.0);
  // la brume : au loin, le fond de la case prend la couleur du ciel derrière elle, le glyphe s'y fond
  float mf = uMist * smoothstep(uMistR.x, uMistR.y, I.z);
  vec3 bgc = mf > 0.0 ? mix(bg, skyAt(vUv), mf) : bg;
  vec3 base = mix(bgc, C.rgb * uFill + bgc, cover);
  outC = vec4(base + col * gm * cover * (1.0 - mf * 0.4), 1.0);
}
`

class GlyphPass extends Pass {
  gbuf: THREE.WebGLRenderTarget
  quad: FullScreenQuad
  mat: THREE.ShaderMaterial
  depthMat = new THREE.MeshDepthMaterial({ colorWrite: false })
  dir = new THREE.Vector3()
  constructor(public scene: THREE.Scene, public overlay: THREE.Scene, public camera: THREE.Camera, public p: GlyphParams) {
    super()
    this.gbuf = new THREE.WebGLRenderTarget(4, 4, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
    const atlas = engineAtlas(48)
    const mt = matTexture()
    LIGHTS.uMat.value = mt
    this.mat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: QUAD_V,
      fragmentShader: GLYPH_F,
      depthTest: false, depthWrite: false,
      uniforms: {
        tC: { value: this.gbuf.textures[0] }, tI: { value: this.gbuf.textures[1] },
        uAtlas: { value: atlas }, uMat: { value: mt },
        uGrid: { value: new THREE.Vector2() }, uCellPx: { value: new THREE.Vector2() },
        uSS: { value: p.ss }, uGain: { value: p.gain }, uGamma: { value: p.gamma }, uBoost: { value: p.boost },
        uFill: { value: p.fill }, uEdge: { value: p.edge }, uEdgeK: { value: p.edgeK }, uBg: { value: p.bg },
        uDither: { value: p.dither }, uSat: { value: p.sat }, uJitter: { value: p.jitter },
        uAtlasGrid: { value: new THREE.Vector2(ACOLS, AROWS) },
        uSky: { value: 0 }, uClouds: { value: 0 }, uStars: { value: 0 }, uMist: { value: 0 }, uTime: { value: 0 },
        uPitch: { value: 0 }, uYaw: { value: 0 }, uHalfV: { value: 0.3 }, uHalfH: { value: 0.5 },
        uRowSky: { value: MAT['ciel'] }, uRowDisc: { value: MAT['lune'] },
        uSkyTop: { value: p.skyTop }, uSkyMid: { value: p.skyMid }, uSkyLow: { value: p.skyLow }, uCloudCol: { value: p.cloudCol },
        uSunCol: { value: p.sunCol }, uMoonCol2: { value: p.moonCol }, uSun: { value: p.sun }, uMoonS: { value: p.moon },
        uMistR: { value: new THREE.Vector2() },
      },
    })
    this.quad = new FullScreenQuad(this.mat)
  }
  get matTex() { return this.mat.uniforms.uMat.value as THREE.DataTexture }
  setSize(w: number, h: number) {
    // w, h en px de tampon ; la grille se cale sur des cases entières
    const dpr = (this as any).dpr ?? 1
    const ch = this.p.cell * dpr, cw = ch * this.p.aspect
    const cols = Math.max(1, Math.round(w / cw)), rows = Math.max(1, Math.round(h / ch))
    this.gbuf.setSize(cols * this.p.ss, rows * this.p.ss)
    this.mat.uniforms.uGrid.value.set(cols, rows)
    this.mat.uniforms.uCellPx.value.set(w / cols, h / rows)
  }
  render(r: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget) {
    const u = this.mat.uniforms, p = this.p
    u.uSS.value = p.ss; u.uGain.value = p.gain; u.uGamma.value = p.gamma; u.uBoost.value = p.boost
    u.uFill.value = p.fill; u.uEdge.value = p.edge; u.uEdgeK.value = p.edgeK; u.uDither.value = p.dither; u.uSat.value = p.sat; u.uJitter.value = p.jitter
    u.uBg.value = p.bg
    u.uSky.value = p.sky; u.uClouds.value = p.clouds; u.uStars.value = p.stars; u.uMist.value = p.mist
    u.uSkyTop.value = p.skyTop; u.uSkyMid.value = p.skyMid; u.uSkyLow.value = p.skyLow; u.uCloudCol.value = p.cloudCol
    u.uSunCol.value = p.sunCol; u.uMoonCol2.value = p.moonCol; u.uSun.value = p.sun; u.uMoonS.value = p.moon
    if (p.sky > 0 || p.mist > 0) {
      // l'orientation de la caméra place l'horizon et les nuages
      const cam = this.camera as THREE.PerspectiveCamera
      cam.getWorldDirection(this.dir)
      u.uPitch.value = Math.asin(THREE.MathUtils.clamp(this.dir.y, -1, 1))
      u.uYaw.value = Math.atan2(this.dir.x, -this.dir.z)
      const tanH = Math.tan(THREE.MathUtils.degToRad((cam.fov ?? 40) / 2)) / ((cam as any).zoom ?? 1)
      u.uHalfV.value = Math.atan(tanH)
      u.uHalfH.value = Math.atan(tanH * (cam.aspect ?? 1))
      u.uTime.value = (performance.now() / 1000) * p.skyDrift
      const far = LIGHTS.uFar.value || 1
      u.uMistR.value.set(p.mistNear / far, p.mistFar / far)
    }
    const bgPrev = this.scene.background
    this.scene.background = null
    // 1. G-buffer
    r.setRenderTarget(this.gbuf)
    r.setClearColor(0x000000, 0)
    r.clear()
    r.render(this.scene, this.camera)
    // 2. profondeur pleine résolution, 3. glyphes, 4. couche fine (sans effacer entre les trois)
    r.setRenderTarget(write)
    r.setClearColor(0x000000, 1)
    r.clear()
    const ac = r.autoClear
    r.autoClear = false
    this.scene.overrideMaterial = this.depthMat
    r.render(this.scene, this.camera)
    this.scene.overrideMaterial = null
    this.quad.render(r)
    r.render(this.overlay, this.camera)
    r.autoClear = ac
    this.scene.background = bgPrev
  }
  dispose() { this.gbuf.dispose(); this.quad.dispose(); this.mat.dispose() }
}

export class GlyphRenderer {
  renderer: THREE.WebGLRenderer
  composer: EffectComposer
  glyphs: GlyphPass
  bloom: UnrealBloomPass
  overlay = new THREE.Scene()
  p: GlyphParams
  constructor(canvas: HTMLCanvasElement, public scene: THREE.Scene, public camera: THREE.PerspectiveCamera, p: Partial<GlyphParams> = {}) {
    this.p = cloneParams({ ...DEFAULT_PARAMS, ...p })
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true })
    this.composer = new EffectComposer(this.renderer, rt)
    this.glyphs = new GlyphPass(scene, this.overlay, camera, this.p)
    ;(this.glyphs as any).dpr = this.renderer.getPixelRatio()
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), this.p.bloom, this.p.bloomRadius, this.p.bloomThreshold)
    this.composer.addPass(this.glyphs)
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())
  }
  get matTex() { return this.glyphs.matTex }
  setSize(w: number, h: number) {
    this.renderer.setSize(w, h, false)
    ;(this.glyphs as any).dpr = this.renderer.getPixelRatio() // la densité peut changer (qualité adaptative)
    this.composer.setPixelRatio(this.renderer.getPixelRatio())
    this.composer.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }
  /** Recalcule la grille après un changement de taille de case. */
  regrid() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2())
    this.glyphs.setSize(s.x, s.y)
  }
  render() {
    this.bloom.strength = this.p.bloom
    this.bloom.radius = this.p.bloomRadius
    this.bloom.threshold = this.p.bloomThreshold
    this.composer.render()
  }
}
