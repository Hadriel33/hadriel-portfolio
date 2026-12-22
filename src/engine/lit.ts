// Le matériau de scène du moteur v6. Il ne dessine pas de glyphes : il écrit, pour chaque case de la grille,
// ce dont la passe de glyphes a besoin (deux sorties, rendues à la taille de la grille) :
//   gColor = couleur éclairée (albédo × lumière + émission), et la matière dans l'alpha ;
//   gInfo  = normale vue (xy), profondeur normalisée, niveau de lumière (qui choisit le glyphe dans la rampe).
// Tous les matériaux partagent le même objet `LIGHTS` : on règle la lumière une fois pour toute la scène.
import * as THREE from 'three'
import { MATS } from './materials'

export const MAX_PTS = 8

export const LIGHTS = {
  uMoonDir: { value: new THREE.Vector3(-0.4, 0.8, -0.45).normalize() },
  uMoonCol: { value: new THREE.Color(0.32, 0.38, 0.55) },
  uAmb: { value: new THREE.Color(0.05, 0.06, 0.09) },
  uRim: { value: 0.55 },
  // appoint froid (le ciel de l'autre côté du soleil couché) ; noir = éteint
  uFillDir: { value: new THREE.Vector3(0, 1, 0) },
  uFillCol: { value: new THREE.Color(0, 0, 0) },
  // 0 : contre-jour égal tout autour ; 1 : il ne brille que face à la lumière principale (le couchant)
  uRimSun: { value: 0 },
  // brume orientée : vers la lumière principale elle prend cette couleur (0 = brume unie)
  uFogSun: { value: new THREE.Color(0, 0, 0) },
  uFogSunK: { value: 0 },
  uBlob: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 1, 0)) },
  uPt: { value: Array.from({ length: MAX_PTS }, () => new THREE.Vector4(0, -999, 0, 1)) }, // xyz, rayon
  uPtC: { value: Array.from({ length: MAX_PTS }, () => new THREE.Vector4(1, 0.7, 0.4, 0)) }, // rgb, intensité
  uFogCol: { value: new THREE.Color(0.02, 0.025, 0.04) },
  uFog: { value: new THREE.Vector2(14, 60) }, // début, fin
  uFar: { value: 120 },
  uWaveZ: { value: -1e6 }, // jusqu'où la route est éclairée
  uMat: { value: null as THREE.Texture | null },
}

/** Place la lumière ponctuelle i (torche, lanterne). intensité 0 = éteinte. */
const _pc = new THREE.Color()
export function setPoint(i: number, pos: THREE.Vector3, radius: number, color: THREE.ColorRepresentation, intensity: number) {
  const c = _pc.set(color) // couleur de travail : rien n'est alloué à chaque image
  LIGHTS.uPt.value[i].set(pos.x, pos.y, pos.z, radius)
  LIGHTS.uPtC.value[i].set(c.r, c.g, c.b, intensity)
}

const VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
attribute vec3 color;
uniform float uUseVCol;
varying vec3 vW; varying vec3 vN; varying vec3 vNV; varying vec3 vCol; varying float vVD; varying vec3 vO;
vec3 nz(vec3 v) { return v / max(length(v), 1e-5); }
void main() {
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vO = transformed;
  vec4 w = modelMatrix * vec4(transformed, 1.0);
  vW = w.xyz;
  vN = nz(mat3(modelMatrix) * objectNormal);
  vNV = nz(normalMatrix * objectNormal);
  vCol = uUseVCol > 0.5 ? color : vec3(1.0);
  vec4 mv = viewMatrix * w;
  vVD = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`

const FRAG = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 gColor;
layout(location = 1) out vec4 gInfo;
uniform sampler2D uMat;
uniform float uMatId, uEmitBoost, uFar, uRim;
uniform vec3 uMoonDir, uMoonCol, uAmb, uFogCol, uFillDir, uFillCol, uFogSun;
uniform float uRimSun, uFogSunK, uFogK;
uniform vec2 uFog;
uniform vec4 uPt[${MAX_PTS}]; uniform vec4 uPtC[${MAX_PTS}];
uniform float uGrain, uGrainScale, uPatch, uTone, uWave, uWaveZ, uShow;
uniform vec4 uBlob[4]; // ombres au sol : xz, rayon, force
varying vec3 vW; varying vec3 vN; varying vec3 vNV; varying vec3 vCol; varying float vVD; varying vec3 vO;
// Un pixel au calcul invalide (racine ou puissance d'un nombre négatif, vecteur nul normalisé) contamine toute la
// passe de lueur : un grand rectangle noir à l'écran (bug vu par Hadriel le 17 déc.). dot() de deux vecteurs unitaires
// dépasse parfois 1 d'un cheveu sur une vraie carte graphique : on borne avant toute puissance.
vec3 nz(vec3 v) { return v / max(length(v), 1e-5); }
vec2 nz(vec2 v) { return v / max(length(v), 1e-5); }
float p01(float x, float e) { return pow(clamp(x, 0.0, 1.0), e); }
float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
void main() {
  // une silhouette qui se compose grain par grain, des pieds à la tête (les gens de l'arrêt Marketing)
  if (uShow < 1.0 && vnoise(vO * 11.0) * 0.5 + clamp(vO.y / 1.9, 0.0, 1.0) * 0.5 > uShow) discard;
  int row = int(uMatId + 0.5);
  vec4 A = texelFetch(uMat, ivec2(12, row), 0);
  float emit = texelFetch(uMat, ivec2(13, row), 0).r * uEmitBoost;
  // les bornes de la route ne brillent que jusqu'où la lumière est arrivée (voir l'arrêt Data, histoire.ts)
  if (uWave > 0.5) emit *= smoothstep(uWaveZ - 1.5, uWaveZ + 0.5, vW.z);
  float shine = A.a;
  vec3 N = nz(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  // grain : la surface n'est jamais lisse (plis, coups de burin) ; c'est ce qui varie les glyphes
  vec3 q = vO * uGrainScale;
  float n1 = vnoise(q), n2 = vnoise(q * 2.7 + 11.0);
  vec3 bump = vec3(vnoise(q + 3.1), vnoise(q + 7.7), vnoise(q + 1.3)) - 0.5;
  N = nz(N + bump * uGrain * 1.6);
  float grainA = 1.0 + (n1 * 0.65 + n2 * 0.35 - 0.5) * uGrain;
  grainA *= 1.0 + (vnoise(vW * 0.35) - 0.5) * 2.0 * uPatch; // grandes taches (sol, pierre)
  vec3 alb = A.rgb * vCol * grainA;
  vec3 V = nz(cameraPosition - vW);
  // lune : demi-Lambert (les ombres gardent un peu de matière), reflet si la matière brille
  float nl = dot(N, uMoonDir);
  vec3 light = uAmb + uMoonCol * p01(clamp(nl * 0.5 + 0.5, 0.0, 1.0), 2.0);
  vec3 spec = uMoonCol * shine * p01(max(dot(N, nz(uMoonDir + V)), 0.0), 8.0 + 56.0 * shine);
  light += uFillCol * p01(clamp(dot(N, uFillDir) * 0.5 + 0.5, 0.0, 1.0), 2.0);
  for (int i = 0; i < ${MAX_PTS}; i++) {
    vec4 P = uPt[i]; vec4 C = uPtC[i];
    if (C.a <= 0.0) continue;
    vec3 d = P.xyz - vW; float dist = length(d); vec3 L = d / max(dist, 1e-4);
    float att = p01(clamp(1.0 - dist / P.w, 0.0, 1.0), 2.0);
    float nd = max(dot(N, L), 0.0) * 0.8 + 0.2;
    light += C.rgb * C.a * att * nd;
    spec += C.rgb * C.a * att * shine * p01(max(dot(N, nz(L + V)), 0.0), 8.0 + 56.0 * shine);
  }
  // contre-jour : détache la silhouette du fond
  float rim = p01(1.0 - max(dot(N, V), 0.0), 3.0) * uRim;
  rim *= mix(1.0, 0.25 + 1.6 * p01(clamp(dot(-V, uMoonDir) * 0.5 + 0.5, 0.0, 1.0), 3.0), uRimSun);
  light += uMoonCol * rim;
  float occ = 1.0;
  for (int i = 0; i < 4; i++) {
    vec4 B = uBlob[i];
    if (B.w <= 0.0) continue;
    float d = length(vW.xz - B.xy) / B.z;
    occ *= 1.0 - B.w * (1.0 - smoothstep(0.35, 1.0, d)) * smoothstep(0.9, 0.0, vW.y - 0.0 - 0.0 * d) * step(vW.y, 0.6 + B.z);
  }
  light *= occ; spec *= occ;
  vec3 c = alb * light + spec + alb * emit;
  float lvl = dot(light, vec3(0.3, 0.5, 0.2)) + dot(spec, vec3(0.33)) + emit;
  // la passe de glyphes tire l'éclat de la lumière, jamais de la teinte : sans ceci, un pli peint ne se verrait pas
  lvl *= mix(1.0, clamp(max(vCol.r, max(vCol.g, vCol.b)), 0.0, 1.4), uTone);
  float f = smoothstep(uFog.x, uFog.y, vVD) * uFogK;
  vec2 vd = nz((vW - cameraPosition).xz + 1e-5), sd = nz(uMoonDir.xz + 1e-5);
  vec3 fogC = mix(uFogCol, uFogSun, uFogSunK * p01(clamp(dot(vd, sd) * 0.5 + 0.5, 0.0, 1.0), 2.0));
  c = mix(c, fogC, f);
  lvl *= 1.0 - f;
  c = min(max(c, vec3(0.0)), vec3(60.0)); lvl = min(max(lvl, 0.0), 60.0);
  gColor = vec4(c, (uMatId + 0.5) / 255.0);
  gInfo = vec4(nz(vNV).xy * 0.5 + 0.5, clamp(vVD / uFar, 0.0, 1.0), lvl);
}
`

export type LitOpts = { vertexColors?: boolean; emitBoost?: number; side?: THREE.Side; grain?: number; grainScale?: number; patch?: number; fog?: number; tone?: number; wave?: boolean }

/** Matériau de scène pour la matière `mat` (index dans MATS ou nom). */
export function lit(mat: number | string, o: LitOpts = {}): THREE.ShaderMaterial {
  const id = typeof mat === 'string' ? MATS.findIndex((m) => m.name === mat) : mat
  if (id < 0) throw new Error(`matière inconnue : ${mat}`)
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      ...LIGHTS,
      uMatId: { value: id },
      uEmitBoost: { value: o.emitBoost ?? 1 },
      uUseVCol: { value: o.vertexColors ? 1 : 0 },
      uGrain: { value: o.grain ?? MATS[id].grain ?? 0.35 },
      uGrainScale: { value: o.grainScale ?? MATS[id].grainScale ?? 9 },
      uWave: { value: o.wave ? 1 : 0 },
      uShow: { value: 1 },
      uTone: { value: o.tone ?? 0 }, // 1 : le ton des sommets règle aussi l'éclat (plis d'un tissu, dalles)
      uPatch: { value: o.patch ?? MATS[id].patch ?? 0 },
      uFogK: { value: o.fog ?? 1 }, // 1 : la brume complète ; moins : l'objet reste dessiné au loin (les crêtes)
    },
    side: o.side ?? THREE.FrontSide,
  })
  m.userData.matId = id
  return m
}
