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
import { engineAtlas, ACOLS, AROWS, ai } from './atlas'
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
  // le ciel (facultatif) : il remplit les cases vides et passe derrière les glyphes ; sans `skyTop`, le fond reste `bg`
  skyTop: THREE.Color | null // au zénith
  skyHorizon: THREE.Color | null // la bande claire de l'horizon (la brume)
  moonDir: THREE.Vector3 | null // direction de la lune dans le monde : un disque en glyphes, dans les cases vides
  moonSize: number // rayon apparent de la lune (radians)
  moonHalo: number // halo autour de la lune
  stars: number // densité des étoiles (0 = aucune)
  twinkle: number // scintillement des étoiles (0 = fixe, pour le mouvement réduit)
}

export const DEFAULT_PARAMS: GlyphParams = {
  cell: 12, aspect: 0.62, gain: 1.7, gamma: 0.95, boost: 2.1, fill: 0.0, edge: 0.04, edgeK: 1.25,
  bg: new THREE.Color('#030306'), bloom: 0.7, bloomRadius: 0.5, bloomThreshold: 0.8, ss: 2, dither: 0.9, sat: 0.75, jitter: 0.35,
  skyTop: null, skyHorizon: null, moonDir: null, moonSize: 0.07, moonHalo: 1, stars: 0, twinkle: 1,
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
// le ciel : dégradé selon la hauteur du regard, lune en glyphes, étoiles accrochées au ciel (pas à l'écran)
uniform float uSkyOn, uMoonOn, uMoonR, uMoonHalo, uStars, uTwinkle, uTime, uMoonRow;
uniform vec3 uSkyTop, uSkyHor, uMoonDirS;
uniform mat4 uProjInv; uniform mat3 uCamRot;
uniform vec4 uStarG; // index des glyphes d'étoile
varying vec2 vUv;

vec3 rayAt(vec2 px) {
  vec2 ndc = px / (uGrid * uCellPx) * 2.0 - 1.0;
  vec4 v = uProjInv * vec4(ndc, 1.0, 1.0);
  return normalize(uCamRot * (v.xyz / v.w));
}
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
// la couleur de l'air derrière les glyphes : zénith bleu profond, horizon clair, sol plus sombre, halo de lune
vec3 skyAt(vec3 d) {
  if (uSkyOn < 0.5) return uBg;
  float e = d.y;
  vec3 c = e > 0.0 ? mix(uSkyHor, uSkyTop, pow(smoothstep(0.0, 0.6, e), 0.65)) : mix(uSkyHor, uBg, smoothstep(0.0, 0.22, -e));
  if (uMoonOn > 0.5) {
    float a = acos(clamp(dot(d, uMoonDirS), -1.0, 1.0));
    float halo = 0.55 * exp(-max(a - uMoonR, 0.0) * 7.0) + 0.22 * exp(-a * 1.6);
    c += uSkyHor * halo * uMoonHalo;
  }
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
  vec3 bg = skyAt(rayAt(px));
  if (C.a <= 0.0) {
    if (uSkyOn < 0.5) { outC = vec4(bg, 1.0); return; }
    // une case de ciel : le regard au centre de la case décide du glyphe (lune ou étoile), le pixel de l'air
    vec3 d = rayAt((vec2(cell) + 0.5) * uCellPx);
    vec3 col = vec3(0.0); float gi = -1.0;
    if (uMoonOn > 0.5) {
      float a = acos(clamp(dot(d, uMoonDirS), -1.0, 1.0));
      if (a < uMoonR) {
        // repère du disque : les mers de la lune restent à leur place quand la caméra bouge
        vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDirS)); vec3 u = cross(uMoonDirS, r);
        vec2 q = vec2(dot(d, r), dot(d, u)) / sin(uMoonR);
        float rr = clamp(dot(q, q), 0.0, 1.0);
        // les mers : deux octaves de bruit, posées sur le disque (taches sombres, cratères clairs)
        float mare = smoothstep(0.46, 0.62, vn2(q * 2.1 + 4.0) * 0.65 + vn2(q * 5.3 + 1.0) * 0.35);
        float L = (0.42 + 0.58 * sqrt(1.0 - rr)) * (1.0 - 0.5 * mare);
        float lvl = clamp(floor(L * ${RAMP_W}.0 - 0.3), 1.0, ${RAMP_W - 1}.0);
        gi = texelFetch(uMat, ivec2(lvl, uMoonRow), 0).r;
        col = vec3(1.0, 0.96, 0.88) * (0.45 + 1.15 * L); // le centre passe juste le seuil de la lueur, les glyphes restent lisibles
      }
    }
    if (gi < 0.0 && uStars > 0.0 && d.y > 0.0) {
      // les étoiles vivent sur une grille d'angles (3 cases sur 3), une au plus par carré, à un endroit tiré au sort
      float ang = uProjInv[1][1] * 2.0 / uGrid.y; // angle d'une case (approché)
      vec2 g = vec2(atan(d.x, -d.z) / (ang * uCellPx.x / uCellPx.y), asin(d.y) / ang);
      vec2 b = floor(g / 3.0);
      float hh = h21(b);
      if (hh > 1.0 - uStars) {
        vec2 sp = (b + 0.2 + 0.6 * vec2(h21(b + 7.1), h21(b + 3.7))) * 3.0;
        if (length(g - sp) < 0.62) {
          float k = fract(hh * 91.7);
          gi = k < 0.62 ? uStarG.x : k < 0.88 ? uStarG.y : k < 0.97 ? uStarG.z : uStarG.w;
          float tw = 1.0 - uTwinkle * 0.45 * (0.5 + 0.5 * sin(uTime * (1.3 + k * 2.4) + hh * 60.0));
          float fade = smoothstep(0.02, 0.2, d.y);
          if (uMoonOn > 0.5) fade *= smoothstep(uMoonR * 1.6, uMoonR * 4.0, acos(clamp(dot(d, uMoonDirS), -1.0, 1.0)));
          col = vec3(0.78, 0.85, 1.0) * (0.45 + 0.9 * fract(hh * 13.3)) * tw * fade;
        }
      }
    }
    outC = vec4(bg + (gi >= 0.0 ? col * glyph(gi, f) : vec3(0.0)), 1.0);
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
  C.rgb = max(C.rgb, 0.0);
  float m = max(C.r, max(C.g, C.b));
  vec3 hue = C.rgb / max(m, 1e-4);
  hue = mix(vec3(dot(hue, vec3(0.3, 0.55, 0.15))), hue, uSat);
  hue = mix(hue, vec3(1.0), L * L * M.a * 0.8); // les reflets des matières brillantes tirent vers le blanc
  // chaque glyphe a son éclat propre (scintillement fixe d'une case à l'autre)
  vec3 col = hue * uBoost * M2.b * (0.06 + 0.94 * L) * (1.0 + dn2 * uJitter) * (k >= 0.0 ? uEdgeK : 1.0);
  vec3 c = C.rgb;
  vec3 base = mix(bg, C.rgb * uFill + bg, cover);
  outC = vec4(base + col * gm * cover, 1.0);
}
`

class GlyphPass extends Pass {
  gbuf: THREE.WebGLRenderTarget
  quad: FullScreenQuad
  mat: THREE.ShaderMaterial
  depthMat = new THREE.MeshDepthMaterial({ colorWrite: false })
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
        uSkyOn: { value: 0 }, uMoonOn: { value: 0 }, uMoonR: { value: p.moonSize }, uMoonHalo: { value: p.moonHalo },
        uStars: { value: p.stars }, uTwinkle: { value: p.twinkle }, uTime: { value: 0 }, uMoonRow: { value: MAT['lune'] },
        uSkyTop: { value: new THREE.Color() }, uSkyHor: { value: new THREE.Color() }, uMoonDirS: { value: new THREE.Vector3(0, 1, 0) },
        uProjInv: { value: new THREE.Matrix4() }, uCamRot: { value: new THREE.Matrix3() },
        uStarG: { value: new THREE.Vector4(ai('.'), ai('+'), ai('*'), ai('°')) },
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
    u.uSkyOn.value = p.skyTop ? 1 : 0
    if (p.skyTop) {
      u.uSkyTop.value.copy(p.skyTop); u.uSkyHor.value.copy(p.skyHorizon ?? p.skyTop)
      u.uMoonOn.value = p.moonDir ? 1 : 0
      if (p.moonDir) u.uMoonDirS.value.copy(p.moonDir).normalize()
      u.uMoonR.value = p.moonSize; u.uMoonHalo.value = p.moonHalo; u.uStars.value = p.stars; u.uTwinkle.value = p.twinkle
      u.uTime.value = performance.now() / 1000
      const cam = this.camera as THREE.PerspectiveCamera
      cam.updateMatrixWorld()
      u.uProjInv.value.copy(cam.projectionMatrixInverse)
      u.uCamRot.value.setFromMatrix4(cam.matrixWorld)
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
    this.p = { ...DEFAULT_PARAMS, ...p, bg: (p.bg ?? DEFAULT_PARAMS.bg).clone() }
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
