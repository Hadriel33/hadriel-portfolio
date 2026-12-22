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
  refl: boolean // l'eau renvoie le décor (une petite passe à la taille de la grille), pas seulement le ciel
  sky: SkyParams | null // ciel en dégradé et en glyphes derrière le décor (null = fond uni `bg`)
}

/** Le ciel du crépuscule : un dégradé calculé selon la direction regardée (il reste accroché au monde quand la
 *  caméra tourne), semé de glyphes (nuages en traits, étoiles, pleine lune). Le décor lointain s'y fond. */
export type SkyParams = {
  zenith: THREE.Color // haut du ciel
  upper: THREE.Color // mi-hauteur
  low: THREE.Color // au-dessus de l'horizon
  ember: THREE.Color // l'horizon du côté du soleil couché
  glow: THREE.Color // la lueur autour du soleil (ajoutée)
  shadow: THREE.Color // l'horizon à l'opposé (l'ombre de la Terre)
  belt: THREE.Color // la bande rose au-dessus de l'ombre de la Terre
  ground: THREE.Color // sous l'horizon, là où il n'y a pas de sol
  sunDir: THREE.Vector3 // vers le soleil (sous l'horizon)
  moonDir: THREE.Vector3 // la pleine lune qui se lève (à l'opposé du couchant)
  silhouette: THREE.Color // fond des cases couvertes par un objet proche (contre-jour)
  backdrop: number // éclat du dégradé entre les glyphes (0..1)
  glyphs: number // éclat des glyphes du ciel
  clouds: number // quantité de nuages
  stars: number // quantité d'étoiles
  fogNear: number; fogFar: number; far: number // le décor lointain se fond dans le ciel (mêmes valeurs que LIGHTS)
  time: number
  stretch?: number // étire le ciel en hauteur (1 = naturel) autour de `pivot` : par une baie, on voit en peu de place la braise puis le violet
  pivot?: number
}

export const DEFAULT_PARAMS: GlyphParams = {
  cell: 12, aspect: 0.62, gain: 1.7, gamma: 0.95, boost: 2.1, fill: 0.0, edge: 0.04, edgeK: 1.25,
  bg: new THREE.Color('#030306'), bloom: 0.7, bloomRadius: 0.5, bloomThreshold: 0.8, ss: 2, dither: 0.9, sat: 0.75, jitter: 0.35,
  refl: false, sky: null,
}

const QUAD_V = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

const GLYPH_F = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 outC;
uniform sampler2D tC, tI, tR, uAtlas, uMat;
uniform float uRefl;
uniform vec2 uGrid;      // nombre de cases (colonnes, lignes)
uniform vec2 uCellPx;    // taille d'une case en px de tampon
uniform float uSS, uGain, uGamma, uBoost, uFill, uEdge, uEdgeK, uDither, uSat, uJitter;
uniform vec3 uBg;
uniform vec2 uAtlasGrid;
varying vec2 vUv;
// le ciel
uniform float uSkyOn, uSkyBack, uSkyGlyph, uClouds, uStars, uTime, uSkyRow, uStarRow, uWaterRow, uFarS, uSkyStr, uSkyPiv;
uniform vec2 uFogS;
uniform mat4 uInvProj, uCamWorld;
uniform vec3 uZen, uUp, uLow, uEmber, uGlow, uShadow, uBelt, uGnd, uSunD, uMoonD, uSil;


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

// la case voisine est-elle de l'eau ? (1 ou 0 ; hors de l'écran : oui, le reflet ne s'arrête pas au bord)
float waterAt(ivec2 cell) {
  ivec2 g = ivec2(uGrid);
  if (cell.x < 0 || cell.y < 0 || cell.x >= g.x || cell.y >= g.y) return 1.0;
  vec4 c = texelFetch(tC, cell * int(uSS), 0);
  return (c.a > 0.0 && abs(floor(c.a * 255.0) - uWaterRow) < 0.5) ? 1.0 : 0.0;
}

float glyph(float idx, vec2 f) {
  vec2 a = vec2(mod(idx, uAtlasGrid.x), floor(idx / uAtlasGrid.x));
  // marge dans la case de l'atlas : sinon le glyphe voisin déborde en fines lignes
  vec2 q = vec2(f.x, 1.0 - f.y) * 0.86 + 0.07;
  vec2 uv = (a + q) / uAtlasGrid;
  return textureLod(uAtlas, uv, max(0.0, log2(48.0 / uCellPx.y) - 0.6)).r;
}

// dernière barrière : jamais un pixel invalide ni démesuré vers la passe de lueur (voir lit.ts)
vec4 sain(vec3 c) { return vec4(any(isnan(c)) || any(isinf(c)) ? vec3(0.0) : min(max(c, vec3(0.0)), vec3(60.0)), 1.0); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}
float fbm2(vec2 p) { return vnoise2(p) * 0.55 + vnoise2(p * 2.1 + 5.3) * 0.3 + vnoise2(p * 4.3 + 1.7) * 0.15; }
vec3 rayAt(vec2 px) {
  vec2 ndc = px / (uGrid * uCellPx) * 2.0 - 1.0;
  vec4 v = uInvProj * vec4(ndc, 1.0, 1.0);
  return normalize(mat3(uCamWorld) * (v.xyz / v.w));
}
// la couleur du ciel dans la direction d (linéaire)
vec3 skyCol(vec3 d, out float sunSide) {
  float e = (d.y - uSkyPiv) * uSkyStr + uSkyPiv;
  vec2 hz = normalize(d.xz + 1e-5), sz = normalize(uSunD.xz);
  sunSide = dot(hz, sz) * 0.5 + 0.5;
  vec3 c = mix(uLow, uUp, smoothstep(0.03, 0.26, e));
  c = mix(c, uZen, smoothstep(0.22, 0.8, e));
  // côté soleil : une braise posée sur l'horizon ; à l'opposé : l'ombre de la Terre, une bande rose au-dessus
  float sun = pow(sunSide, 2.2);
  float band = exp(-max(e, 0.0) * 7.0) * smoothstep(-0.12, 0.0, e);
  c = mix(c, uEmber, band * sun);
  float anti = 1.0 - sunSide;
  c = mix(c, uShadow, anti * anti * exp(-abs(e - 0.015) * 30.0) * 0.85);
  c = mix(c, uBelt, anti * exp(-abs(e - 0.11) * 14.0) * 0.7);
  float g = max(dot(d, uSunD), 0.0);
  c += uGlow * (pow(g, 5.0) * 0.5 + pow(g, 28.0) * 0.9) * smoothstep(-0.1, 0.01, e);
  // sous l'horizon (rarement visible : le sol est là) on retombe dans le sombre
  return mix(c, uGnd, smoothstep(-0.03, -0.3, e));
}
// une case de ciel : le dégradé en fond, des glyphes (traits de nuages, poussière de lumière, étoiles, lune)
vec3 skyCell(ivec2 cell, vec2 f, vec3 backPx) {
  vec2 cpx = (vec2(cell) + 0.5) * uCellPx;
  vec3 d = rayAt(cpx);
  float ss; vec3 sc = skyCol(d, ss);
  float e = (d.y - uSkyPiv) * uSkyStr + uSkyPiv;
  float dn = fract(sin(dot(vec2(cell), vec2(12.9898, 78.233))) * 43758.5453);
  float lum = dot(sc, vec3(0.3, 0.55, 0.15));
  // nuages : longues bandes (stratus) accrochées au monde, éclairées par-dessous du côté du soleil
  float az = atan(d.x, -d.z);
  float n = fbm2(vec2(az * 3.2 + uTime * 0.004, e * 26.0));
  float n2 = vnoise2(vec2(az * 14.0, e * 70.0));
  float bandC = smoothstep(0.012, 0.05, e) * (1.0 - smoothstep(0.24, 0.42, e));
  float cloud = smoothstep(0.52, 0.78, n * 0.85 + n2 * 0.15) * bandC * uClouds;
  float L = sqrt(clamp(lum / 0.32, 0.0, 1.0)) * 0.62 + cloud * 0.55;
  float lvl = clamp(floor(L * ${RAMP_W}.0 + (dn - 0.5) * 1.6), 0.0, ${RAMP_W - 1}.0);
  float idx = texelFetch(uMat, ivec2(lvl, int(uSkyRow)), 0).r;
  vec3 cc = mix(uBelt * 1.4, uGlow * 0.9 + uEmber * 0.6, smoothstep(0.35, 0.95, ss)) * (0.5 + 0.8 * (1.0 - smoothstep(0.0, 0.3, e)));
  vec3 col = mix(sc, cc, cloud) * uSkyGlyph * (1.0 + cloud * 0.8);
  float gm = glyph(idx, f);
  // étoiles : rares, plus nombreuses vers le haut (le ciel s'assombrit), elles scintillent à peine
  float sk = smoothstep(0.16, 0.55, e) * (1.0 - cloud * 2.0);
  float h = hash2(vec2(cell) * 1.37 + 3.1);
  if (h > 1.0 - uStars * 0.016 * sk) {
    float tw = 0.75 + 0.25 * sin(uTime * (1.5 + h * 3.0) + h * 40.0);
    float si = floor(1.0 + fract(h * 91.7) * 2.6);
    idx = texelFetch(uMat, ivec2(si, int(uStarRow)), 0).r;
    gm = glyph(idx, f);
    col = vec3(0.95, 0.9, 1.0) * (0.55 + fract(h * 53.1) * 0.9) * tw * sk;
  }
  // la pleine lune se lève à l'opposé du couchant, dans la bande rose : un disque de glyphes, ses mers en creux
  float r = 0.046;
  vec3 tA = d - uMoonD;
  float da = length(tA) / r;
  if (da < 1.0 && dot(d, uMoonD) > 0.0) {
    vec3 mu = normalize(cross(uMoonD, vec3(0.0, 1.0, 0.0)));
    vec3 mv = cross(mu, uMoonD);
    vec2 mp = vec2(dot(tA, mu), dot(tA, mv)) / r;
    float mare = smoothstep(0.55, 0.75, vnoise2(mp * 2.6 + 4.0) * 0.7 + vnoise2(mp * 6.0) * 0.3);
    float limb = 1.0 - da * da * 0.45;
    float ml = limb * (1.0 - mare * 0.45);
    idx = texelFetch(uMat, ivec2(clamp(floor(ml * 8.0 + (dn - 0.5)), 2.0, 7.0), int(uStarRow)), 0).r;
    gm = glyph(idx, f);
    // basse sur l'horizon, elle est orangée par-dessous ; seul son bord haut passe le seuil de la lueur
    col = mix(vec3(1.0, 0.5, 0.3), vec3(1.0, 0.86, 0.68), smoothstep(-0.5, 0.7, mp.y)) * (0.42 + ml * 0.62);
    backPx = mix(backPx, vec3(0.3, 0.13, 0.11), 0.7 * limb);
  }
  // un halo doux autour d'elle, dans le fond
  float hd = length(tA) / r;
  backPx += vec3(0.32, 0.17, 0.16) * exp(-max(hd - 1.0, 0.0) * 1.3) * 0.35 * step(0.0, dot(d, uMoonD));
  return backPx + col * gm;
}

void main() {
  vec2 px = gl_FragCoord.xy;
  ivec2 cell = ivec2(floor(px / uCellPx));
  vec2 f = fract(px / uCellPx);
  vec4 C; vec4 I; float cover;
  cellSample(cell, C, I, cover);
  vec3 bg = uBg;
  vec3 skyPx = vec3(0.0), dPx = vec3(0.0, 1.0, 0.0);
  if (uSkyOn > 0.5) { float ssd; dPx = rayAt(px); skyPx = skyCol(dPx, ssd) * uSkyBack; bg = skyPx; }
  if (C.a <= 0.0) { outC = sain(uSkyOn > 0.5 ? skyCell(cell, f, skyPx) : bg); return; }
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
  // l'eau, au bord : la case voit ses voisines, reflet et glyphes s'éteignent en dégradé vers la berge
  float shore = 1.0;
  if (row == int(uWaterRow + 0.5)) {
    float wl = waterAt(cell + ivec2(-1, 0)), wr = waterAt(cell + ivec2(1, 0));
    float wd = waterAt(cell + ivec2(0, -1)), wu = waterAt(cell + ivec2(0, 1));
    shore = mix(wl, 1.0, smoothstep(0.0, 0.95, f.x)) * mix(wr, 1.0, smoothstep(0.0, 0.95, 1.0 - f.x))
          * mix(wd, 1.0, smoothstep(0.0, 0.95, f.y)) * mix(wu, 1.0, smoothstep(0.0, 0.95, 1.0 - f.y));
    col *= mix(0.3, 1.0, shore);
  }
  vec3 base = mix(bg, C.rgb * uFill + bg, cover);
  if (uSkyOn > 0.5) {
    // devant le ciel, un objet proche se découpe en sombre (contre-jour) ; au loin, il se fond dans le ciel
    float ff = smoothstep(uFogS.x, uFogS.y, I.z * uFarS) * M2.a;
    vec3 obj = mix(uSil + C.rgb * uFill, skyPx, ff);
    // l'eau renvoie le ciel, calmement : un reflet fin et sourd (le couchant pâli), presque rien sous la caméra, un
    // liseré à fleur d'eau au loin ; près d'une berge il s'éteint en dégradé dans la case (pas de marches en escalier)
    if (uRefl > 0.5 && row == int(uWaterRow + 0.5)) {
      // un vrai miroir, à peine ridé : le couchant, et le décor retourné (tR, voir REFL_F). Net et clair au loin,
      // plus profond sous nos pieds. Les glyphes de l'eau prennent la couleur de ce qu'elle reflète.
      vec4 R = texelFetch(tR, cell, 0);
      float down = clamp(-dPx.y, 0.0, 1.0);
      float sr; vec3 sk = skyCol(normalize(vec3(dPx.x, max(down * 1.15, 0.004), dPx.z)), sr);
      float rip = R.a < 0.0 ? R.r : 0.0; // rides du ciel : un léger va-et-vient de lumière
      vec3 refl = sk * uSkyBack * (0.92 + rip * 0.5);
      vec3 gcol = sk * uSkyGlyph * (0.55 + rip * 0.9);
      float rl = sqrt(clamp(dot(sk, vec3(0.3, 0.55, 0.15)) / 0.32, 0.0, 1.0)) * (0.55 + rip * 0.8);
      if (R.a >= 0.0) {
        float rm = max(R.r, max(R.g, R.b)); vec3 rh = R.rgb / max(rm, 1e-4);
        float rL = 1.0 - exp(-R.a * uGain);
        refl = uSil * 0.8 + min(R.rgb, vec3(2.5)) * 0.22; gcol = rh * uBoost * 0.62 * (0.05 + rL); rl = rL * 0.85;
      }
      float fres = mix(0.42, 1.0, pow(1.0 - clamp(down * 1.5, 0.0, 1.0), 1.6));
      vec3 deep = vec3(0.012, 0.012, 0.034);
      obj = mix(mix(deep, refl, fres), skyPx, ff * 0.55);
      float rv = clamp(floor(rl * fres * 8.0 + dn * 1.3), 0.0, 7.0);
      gm = glyph(texelFetch(uMat, ivec2(rv, row), 0).r, f);
      col = gcol * fres * mix(0.35, 1.0, shore);
    } else if (row == int(uWaterRow + 0.5)) {
      float sr; vec3 refl = skyCol(vec3(dPx.x, abs(dPx.y) * 0.7 + 0.01, dPx.z), sr) * uSkyBack;
      refl = mix(vec3(dot(refl, vec3(0.3, 0.55, 0.15))), refl, 0.42);
      float fres = pow(1.0 - clamp(-dPx.y * 2.4, 0.0, 1.0), 2.5);
      obj = mix(obj, refl * 0.5, (0.1 + 0.26 * fres) * shore * (1.0 - ff));
    }
    base = mix(skyPx, obj, cover);
  }
  outC = sain(base + col * gm * cover);
}
`

// Le reflet du décor dans l'eau : pour chaque case d'eau, on suit le rayon réfléchi dans le tampon de profondeur de la
// grille. Une texture à la taille de la grille : presque rien à calculer (une case, pas un pixel).
// Sortie : la couleur et le niveau de lumière de l'objet touché, ou (ride, 0, 0, -1) si le rayon part au ciel.
const REFL_F = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 outR;
uniform sampler2D tC, tI;
uniform vec2 uGrid; uniform float uSS, uFarS, uWaterRow, uTime;
uniform mat4 uInvProj, uCamWorld, uVP;
void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy); int ss = int(uSS);
  vec4 C = texelFetch(tC, cell * ss, 0);
  if (C.a <= 0.0 || abs(floor(C.a * 255.0) - uWaterRow) > 0.5) { outR = vec4(0.0, 0.0, 0.0, -1.0); return; }
  float vd = texelFetch(tI, cell * ss, 0).z * uFarS;
  vec4 q = uInvProj * vec4((vec2(cell) + 0.5) / uGrid * 2.0 - 1.0, 1.0, 1.0);
  vec3 vdir = q.xyz / q.w;
  vec3 W = (uCamWorld * vec4(vdir * (vd / max(-vdir.z, 1e-4)), 1.0)).xyz;
  vec3 cam = uCamWorld[3].xyz, D = normalize(W - cam);
  // des rides longues et lentes, en travers du regard ; elles s'effacent au loin
  float k = exp(-vd * 0.045);
  float w1 = sin(W.z * 5.1 + W.x * 0.9 + uTime * 0.9), w2 = sin(W.z * 8.7 - W.x * 1.7 - uTime * 1.3), w3 = sin(W.x * 0.5 + W.z * 0.31 + uTime * 0.2);
  float rip = (w1 * 0.6 + w2 * 0.4) * (0.55 + 0.45 * w3);
  vec3 N = normalize(vec3(rip * 0.012 * k, 1.0, rip * 0.03 * k));
  vec3 R = reflect(D, N); R.y = max(R.y, 0.01); R = normalize(R);
  float t = 0.18; outR = vec4(max(rip, 0.0) * k, 0.0, 0.0, -1.0);
  for (int i = 0; i < 30; i++) {
    vec3 p = W + R * t; vec4 h = uVP * vec4(p, 1.0);
    if (h.w <= 0.05) break;
    vec2 uv = h.xy / h.w * 0.5 + 0.5;
    if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0 || uv.y <= 0.0) break;
    ivec2 c2 = ivec2(uv * uGrid) * ss;
    vec4 c = texelFetch(tC, c2, 0);
    if (c.a > 0.0 && abs(floor(c.a * 255.0) - uWaterRow) > 0.5) {
      vec4 inf = texelFetch(tI, c2, 0); float sd = inf.z * uFarS, rd = h.w;
      if (rd > sd - 0.03 && rd < sd + 0.45 + t * 0.32) { outR = vec4(min(c.rgb, vec3(20.0)), clamp(inf.w, 0.0, 20.0)); return; }
    }
    t *= 1.235;
  }
}
`

class GlyphPass extends Pass {
  gbuf: THREE.WebGLRenderTarget
  rbuf: THREE.WebGLRenderTarget // le reflet, une case par texel
  rquad: FullScreenQuad
  quad: FullScreenQuad
  mat: THREE.ShaderMaterial
  depthMat = new THREE.MeshDepthMaterial({ colorWrite: false })
  constructor(public scene: THREE.Scene, public overlay: THREE.Scene, public camera: THREE.Camera, public p: GlyphParams) {
    super()
    this.gbuf = new THREE.WebGLRenderTarget(4, 4, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
    this.rbuf = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false })
    const atlas = engineAtlas(48)
    const mt = matTexture()
    LIGHTS.uMat.value = mt
    this.mat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: QUAD_V,
      fragmentShader: GLYPH_F,
      depthTest: false, depthWrite: false,
      uniforms: {
        tC: { value: this.gbuf.textures[0] }, tI: { value: this.gbuf.textures[1] }, tR: { value: this.rbuf.texture }, uRefl: { value: 0 }, uVP: { value: new THREE.Matrix4() },
        uAtlas: { value: atlas }, uMat: { value: mt },
        uGrid: { value: new THREE.Vector2() }, uCellPx: { value: new THREE.Vector2() },
        uSS: { value: p.ss }, uGain: { value: p.gain }, uGamma: { value: p.gamma }, uBoost: { value: p.boost },
        uFill: { value: p.fill }, uEdge: { value: p.edge }, uEdgeK: { value: p.edgeK }, uBg: { value: p.bg },
        uDither: { value: p.dither }, uSat: { value: p.sat }, uJitter: { value: p.jitter },
        uAtlasGrid: { value: new THREE.Vector2(ACOLS, AROWS) },
        uSkyOn: { value: 0 }, uSkyStr: { value: 1 }, uSkyPiv: { value: 0 }, uSkyBack: { value: 0.4 }, uSkyGlyph: { value: 1 }, uClouds: { value: 1 }, uStars: { value: 1 }, uTime: { value: 0 },
        uSkyRow: { value: MAT['ciel'] }, uStarRow: { value: MAT['astre'] }, uWaterRow: { value: MAT['eau'] }, uFarS: { value: 200 }, uFogS: { value: new THREE.Vector2(16, 62) },
        uInvProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() },
        uZen: { value: new THREE.Color() }, uUp: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uEmber: { value: new THREE.Color() },
        uGlow: { value: new THREE.Color() }, uShadow: { value: new THREE.Color() }, uBelt: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() },
        uSunD: { value: new THREE.Vector3(0, -0.1, -1) }, uMoonD: { value: new THREE.Vector3(0, 0.3, -1) }, uSil: { value: new THREE.Color() },
      },
    })
    this.quad = new FullScreenQuad(this.mat)
    const mu = this.mat.uniforms
    this.rquad = new FullScreenQuad(new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: QUAD_V, fragmentShader: REFL_F, depthTest: false, depthWrite: false,
      uniforms: { tC: mu.tC, tI: mu.tI, uGrid: mu.uGrid, uSS: mu.uSS, uFarS: mu.uFarS, uWaterRow: mu.uWaterRow, uTime: mu.uTime, uInvProj: mu.uInvProj, uCamWorld: mu.uCamWorld, uVP: mu.uVP },
    }))
  }
  get matTex() { return this.mat.uniforms.uMat.value as THREE.DataTexture }
  setSize(w: number, h: number) {
    // w, h en px de tampon ; la grille se cale sur des cases entières
    const dpr = (this as any).dpr ?? 1
    const ch = this.p.cell * dpr, cw = ch * this.p.aspect
    const cols = Math.max(1, Math.round(w / cw)), rows = Math.max(1, Math.round(h / ch))
    this.gbuf.setSize(cols * this.p.ss, rows * this.p.ss)
    this.rbuf.setSize(this.p.refl ? cols : 4, this.p.refl ? rows : 4)
    this.mat.uniforms.uGrid.value.set(cols, rows)
    this.mat.uniforms.uCellPx.value.set(w / cols, h / rows)
  }
  render(r: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget) {
    const u = this.mat.uniforms, p = this.p
    u.uSS.value = p.ss; u.uGain.value = p.gain; u.uGamma.value = p.gamma; u.uBoost.value = p.boost
    u.uFill.value = p.fill; u.uEdge.value = p.edge; u.uEdgeK.value = p.edgeK; u.uDither.value = p.dither; u.uSat.value = p.sat; u.uJitter.value = p.jitter
    const k = p.sky
    u.uSkyOn.value = k ? 1 : 0
    if (k) {
      const cam = this.camera as THREE.PerspectiveCamera
      cam.updateMatrixWorld()
      u.uInvProj.value.copy(cam.projectionMatrixInverse); u.uCamWorld.value.copy(cam.matrixWorld)
      u.uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      u.uZen.value.copy(k.zenith); u.uUp.value.copy(k.upper); u.uLow.value.copy(k.low); u.uEmber.value.copy(k.ember)
      u.uGlow.value.copy(k.glow); u.uShadow.value.copy(k.shadow); u.uBelt.value.copy(k.belt); u.uGnd.value.copy(k.ground)
      u.uSunD.value.copy(k.sunDir).normalize(); u.uMoonD.value.copy(k.moonDir).normalize(); u.uSil.value.copy(k.silhouette)
      u.uSkyStr.value = k.stretch ?? 1; u.uSkyPiv.value = k.pivot ?? 0
      u.uSkyBack.value = k.backdrop; u.uSkyGlyph.value = k.glyphs; u.uClouds.value = k.clouds; u.uStars.value = k.stars; u.uTime.value = k.time
      u.uFogS.value.set(k.fogNear, k.fogFar); u.uFarS.value = k.far
    }
    const bgPrev = this.scene.background
    this.scene.background = null
    // 1. G-buffer
    r.setRenderTarget(this.gbuf)
    r.setClearColor(0x000000, 0)
    r.clear()
    r.render(this.scene, this.camera)
    // 1 bis. ce que l'eau reflète
    u.uRefl.value = p.refl && k ? 1 : 0
    if (u.uRefl.value) { r.setRenderTarget(this.rbuf); this.rquad.render(r) }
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
  dispose() { this.gbuf.dispose(); this.rbuf.dispose(); (this.rquad.material as THREE.Material).dispose(); this.rquad.dispose(); this.quad.dispose(); this.mat.dispose() }
}

export class GlyphRenderer {
  renderer: THREE.WebGLRenderer
  composer: EffectComposer
  glyphs: GlyphPass
  bloom: UnrealBloomPass
  overlay = new THREE.Scene()
  p: GlyphParams
  constructor(canvas: HTMLCanvasElement, public scene: THREE.Scene, public camera: THREE.PerspectiveCamera, p: Partial<GlyphParams> = {}) {
    this.p = { ...DEFAULT_PARAMS, ...p, bg: (p.bg ?? DEFAULT_PARAMS.bg).clone(), sky: p.sky ?? null }
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true })
    this.composer = new EffectComposer(this.renderer, rt)
    this.glyphs = new GlyphPass(scene, this.overlay, camera, this.p)
    ;(this.glyphs as any).dpr = this.renderer.getPixelRatio()
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), this.p.bloom, this.p.bloomRadius, this.p.bloomThreshold)
    // la couche fine (herbe, étincelles) s'écrit après les glyphes : on filtre aussi à l'entrée de la lueur
    const hp = this.bloom.materialHighPassFilter
    hp.fragmentShader = hp.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', (m) => m + `
      if (any(isnan(texel)) || any(isinf(texel))) texel = vec4(0.0);
      texel = min(max(texel, vec4(0.0)), vec4(60.0));`)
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
