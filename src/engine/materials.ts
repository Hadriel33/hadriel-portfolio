// Le code des matières : chaque matière a sa rampe de glyphes (du plus clair au plus dense) et sa couleur.
// Le moteur pose le glyphe dense là où la surface est éclairée, le léger dans l'ombre, rien dans le noir.
// Comme dans les jeux en ASCII de référence : un même modèle change de nature en changeant de rampe.
import * as THREE from 'three'
import { ai } from './atlas'

export type Mat = {
  name: string
  ramp: string // 8 glyphes, du plus clair au plus dense
  color: string // couleur d'albédo (sRGB)
  shine?: number // reflet spéculaire, 0 à 1
  emit?: number // émission propre (les flammes, la lanterne)
  edge?: string // glyphes de contour : horizontal, vertical, montant, descendant
  grain?: number // relief de surface (varie les glyphes)
  grainScale?: number // taille du grain (plus grand = plus fin)
  patch?: number // grandes taches de lumière (sol, pierre)
  dither?: number // tramage propre à la matière (1 = normal ; plus = glyphes plus variés)
  bright?: number // éclat propre : le décor reste en retrait, le personnage ressort
}

export const MATS: Mat[] = [
  { name: 'vide', ramp: '        ', color: '#000000' },
  { name: 'sol', ramp: '  .,:;oO', color: '#3e6146', grain: 0.8, grainScale: 2.5, patch: 1.1, dither: 1.4, bright: 0.45 },
  { name: 'pierre', ramp: ' .:-=+#%', color: '#8a8c93', shine: 0.15, grain: 0.7, grainScale: 3, patch: 0.3, bright: 0.7 },
  { name: 'bois', ramp: ' .:;!|#8', color: '#7a5a3c', bright: 0.75 },
  { name: 'eau', ramp: '  .-~~=~', color: '#2f6d7c', shine: 0.8, bright: 0.45, dither: 1.4 },
  { name: 'tissu', ramp: ' .:(x%&@', color: '#6f7486', shine: 0.12, dither: 1.3 },
  { name: 'cuir', ramp: ' .:-=x&8', color: '#8a5d3b', shine: 0.3, dither: 1.2 },
  { name: 'acier', ramp: ' .,:%@@@', color: '#d9dde3', shine: 0.9, bright: 1.25 },
  { name: 'braise', ramp: ' .*~^*#@', color: '#ffb347', emit: 1.4 },
  { name: 'cape', ramp: ' .,((%&8', color: '#d61fae', shine: 0.15, bright: 0.85 },
  { name: 'écailles', ramp: ' .vvVA>A', color: '#59c96b', shine: 0.5 },
  { name: 'peau', ramp: ' .:o0O00', color: '#c99a7c' },
  { name: 'feuillage', ramp: ' .\'":;!i', color: '#5e8f66', bright: 0.6 },
  { name: 'or', ramp: ' .o0O@@@', color: '#e2b649', shine: 0.7 },
  { name: 'flamme', ramp: ' *^^**##', color: '#ffcf6b', emit: 2.2 },
  { name: 'lune', ramp: ' .oO0@@@', color: '#f2efe8', emit: 1.6 },
  { name: 'terre', ramp: ' .,-:=+#', color: '#7d6a55', grain: 0.7, patch: 0.4, dither: 1.6, bright: 0.55 },
  { name: 'blason', ramp: ' .:oO0@@', color: '#ffcf5c', emit: 0.9, bright: 1.15, dither: 0.6 },
  { name: 'toile', ramp: ' .:;=+x%', color: '#4b4a58', grain: 0.45, dither: 1.3 },
  { name: 'ombre', ramp: '  ..::;;', color: '#0b0a10', grain: 0.2 },
]
export const MAT = Object.fromEntries(MATS.map((m, i) => [m.name, i])) as Record<string, number>

const DEFAULT_EDGE = '-|/\\'
export const RAMP_W = 8 // glyphes par rampe
export const ROW_W = RAMP_W + 4 + 2 // 8 glyphes de rampe, 4 de contour, puis (albédo, brillance) et (émission)

/** Texture de données : une ligne par matière. Texels 0 à 11 : index de glyphe dans .r ; 12 : albédo linéaire + brillance ; 13 : émission. */
export function matTexture(): THREE.DataTexture {
  const n = MATS.length
  const data = new Float32Array(ROW_W * n * 4)
  MATS.forEach((m, r) => {
    const ramp = [...m.ramp.padEnd(RAMP_W, m.ramp.slice(-1))].slice(0, RAMP_W)
    const edge = [...(m.edge ?? DEFAULT_EDGE)]
    ;[...ramp, ...edge].forEach((ch, k) => { data[(r * ROW_W + k) * 4] = ai(ch) })
    const col = new THREE.Color(m.color) // converti en linéaire par three
    const o = (r * ROW_W + 12) * 4
    data[o] = col.r; data[o + 1] = col.g; data[o + 2] = col.b; data[o + 3] = m.shine ?? 0
    data[o + 4] = m.emit ?? 0
    data[o + 5] = m.dither ?? 1
    data[o + 6] = m.bright ?? 1
  })
  const t = new THREE.DataTexture(data, ROW_W, n, THREE.RGBAFormat, THREE.FloatType)
  t.minFilter = t.magFilter = THREE.NearestFilter
  t.needsUpdate = true
  return t
}

/** Réécrit la texture après un réglage dans l'atelier. */
export function refreshMatTexture(t: THREE.DataTexture) {
  const fresh = matTexture()
  ;(t.image.data as unknown as Float32Array).set(fresh.image.data as unknown as Float32Array)
  t.needsUpdate = true
  fresh.dispose()
}
