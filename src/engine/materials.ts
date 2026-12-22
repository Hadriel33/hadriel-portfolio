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
  haze?: number // part de la brume du ciel qu'elle prend au loin (1 = toute ; moins = la silhouette reste lisible)
}

export const MATS: Mat[] = [
  { name: 'vide', ramp: '        ', color: '#000000' },
  { name: 'sol', ramp: "   .,,:;", edge: '    ', color: '#3e6146', grain: 0.8, grainScale: 2.5, patch: 1.2, dither: 1.6, bright: 0.4 },
  { name: 'pierre', ramp: ' .:-=+#%', color: '#7d7f88', shine: 0.1, grain: 0.7, grainScale: 3, patch: 0.3, bright: 0.58 },
  { name: 'bois', ramp: ' .:;!|#8', color: '#7a5a3c', bright: 0.75 },
  // l'eau du marais : calme et sourde, ses glyphes en retrait (le reflet du ciel est posé par la passe de glyphes)
  { name: 'eau', ramp: '  ..-~-~', edge: '    ', color: '#2b6478', shine: 0.3, bright: 0.32, dither: 1.4 },
  { name: 'tissu', ramp: ' .:(x%&@', color: '#3d6a9e', shine: 0.12, dither: 1.3 },
  { name: 'cuir', ramp: ' .:-=x&8', color: '#a0612e', shine: 0.3, dither: 1.2 },
  { name: 'acier', ramp: ' .,:%@@@', color: '#d9dde3', shine: 0.9, bright: 1.25 },
  { name: 'braise', ramp: ' .*~^*#@', color: '#ffb347', emit: 1.4 },
  { name: 'cape', ramp: ' .,((%&8', color: '#d61fae', shine: 0.15, bright: 0.85 },
  { name: 'écailles', ramp: ' .vvVA>A', color: '#59c96b', shine: 0.5 },
  { name: 'peau', ramp: ' .:o0O00', color: '#c99a7c' },
  { name: 'feuillage', ramp: ' .\'":;!i', color: '#5e8f66', bright: 0.6 },
  { name: 'or', ramp: ' .o0O@@@', color: '#e2b649', shine: 0.7 },
  { name: 'flamme', ramp: ' *^^**##', color: '#ffcf6b', emit: 2.2 },
  { name: 'lune', ramp: ' .oO0@@@', color: '#f2efe8', emit: 1.6 },
  { name: 'terre', ramp: ' .,-:=+#', edge: '    ', color: '#7d6a55', grain: 0.7, patch: 0.4, dither: 1.6, bright: 0.55 },
  { name: 'blason', ramp: ' .:oO0@@', color: '#ffcf5c', emit: 0.9, bright: 1.15, dither: 0.6 },
  { name: 'toile', ramp: ' .:;=+x%', color: '#3a3848', grain: 0.45, dither: 1.3 },
  { name: 'ombre', ramp: '  ..::;;', color: '#0b0a10', grain: 0.2 },
  // matières des dioramas de la salle des projets (src/dioramas.ts) ; « peint » et « émail » sont blancs : la
  // couleur de l'objet vient de ses sommets (une coque, un post-it, une barre de graphique)
  { name: 'peint', ramp: ' .:-=+o0', color: '#ffffff', shine: 0.25, grain: 0.2, dither: 0.8 },
  { name: 'émail', ramp: ' .:oO0@@', color: '#ffffff', emit: 1.15, bright: 1.1, dither: 0.5, grain: 0.05 },
  { name: 'gazon', ramp: ' .,:;=+#', color: '#3b6fe0', grain: 0.7, grainScale: 14, dither: 1.5, bright: 0.62 },
  { name: 'craie', ramp: ' .:-=+#@', color: '#f2efe8', grain: 0.1, bright: 1.15, dither: 0.5 },
  { name: 'verre', ramp: ' .,-:/|#', color: '#9fdcf2', shine: 0.95, grain: 0.05, bright: 0.3, dither: 0.6 },
  { name: 'écran', ramp: ' .:-=+#@', color: '#ffffff', emit: 0.55, bright: 1.0, dither: 0.6, grain: 0.05 },
  { name: 'liège', ramp: ' .,,::;o', color: '#b9874f', grain: 0.9, grainScale: 22, dither: 1.7, bright: 0.42 },
  { name: 'laque', ramp: ' .:;=%&8', color: '#c2612a', shine: 0.45, grain: 0.15, bright: 1.0 },
  { name: 'velours', ramp: ' .:(x%&@', color: '#ffffff', shine: 0.1, grain: 0.35, grainScale: 12, dither: 1.2 },
  { name: 'plastique', ramp: ' .:-=o0@', color: '#ffffff', shine: 0.55, grain: 0.08, bright: 1.05 },
  { name: 'lampe', ramp: ' .:oO0@@', color: '#ffd28a', emit: 1.3, bright: 1.1, dither: 0.5 },
  { name: 'balle', ramp: ' .oO0@@@', color: '#d9ef3a', emit: 0.45, shine: 0.35, bright: 1.2, grain: 0.1 },
  // le décor autour de l'objet reste en retrait : socle et murs, blancs (teintés par les sommets) et sourds
  { name: 'socle', ramp: ' ..,:;=+', color: '#ffffff', grain: 0.6, grainScale: 7, patch: 0.3, dither: 1.5, bright: 0.3 },
  { name: 'mur', ramp: ' ..,::;=', color: '#ffffff', grain: 0.35, grainScale: 6, dither: 1.4, bright: 0.32 },
  // le sol de la salle des projets : discret, il ne doit pas concurrencer les cartes
  { name: 'dalle', ramp: '   ..::;', edge: '    ', color: '#6b6d7a', grain: 0.5, patch: 0.5, dither: 1.2, bright: 0.26 },
  // le ciel du crépuscule (renderer.ts, `sky`) : poussière de lumière, puis traits de nuages vers l'horizon ;
  // les astres : étoiles et croissant de lune
  { name: 'ciel', ramp: " .`'-~=~", color: '#ffffff' },
  { name: 'astre', ramp: ' .+*oO0@', color: '#ffffff' },
  // les crêtes lointaines : une silhouette en contre-jour sur le couchant, à peine dessinée
  { name: 'crête', ramp: ' ..,:;-=', color: '#6a5f8f', grain: 0.4, grainScale: 0.08, dither: 1.5, bright: 0.55, haze: 0.5 },
  // la roche du sanctuaire (salle des projets) : une pierre chaude et sourde, des glyphes légers ; elle prend la
  // lumière des braseros sans concurrencer les cartes
  { name: 'roche', ramp: ' ..,:;=+', color: '#8f8079', grain: 0.6, grainScale: 2.2, patch: 0.5, dither: 1.2, bright: 0.42, haze: 0.12 },
  // les matières du voyageur (src/engine/hero.ts) : chacune son motif, comme chez Ansenjeo, pour qu'on lise le
  // personnage d'un coup d'œil (tissu tramé, laine en mailles, cuir piqué, toile en plis, peau lisse, liseré qui luit).
  // Elles ne montent pas toutes au glyphe le plus dense : c'est la forme du glyphe qui dit la matière.
  { name: 'laine', ramp: ' .,:;+x#', color: '#7d4256', shine: 0.1, dither: 1.1, bright: 0.85, haze: 0.35 },
  { name: 'capuche', ramp: ' .,:;nmm', color: '#e2bf9f', shine: 0.05, dither: 0.9, bright: 0.86, haze: 0.3 },
  { name: 'visage', ramp: ' .,:;coO', color: '#e6a47c', shine: 0.2, dither: 0.6, bright: 0.95, haze: 0.3 },
  { name: 'chausses', ramp: ' .,:;!||', color: '#4b4560', dither: 1.0, bright: 0.72, haze: 0.4 },
  { name: 'sellier', ramp: ' .,-:===', color: '#b06a33', shine: 0.35, dither: 0.9, bright: 1.0, haze: 0.35 },
  { name: 'liseré', ramp: ' .-==###', edge: '=|/\\', color: '#ffd78a', shine: 0.6, emit: 0.75, bright: 1.25, dither: 0.4, haze: 0.2 },
  { name: 'fer', ramp: ' .,:/|||', color: '#e4e8ee', shine: 0.9, bright: 1.05, dither: 0.5, haze: 0.3 },
  // le manteau de voyage : il l'a depuis le départ ; à la stèle Marketing, il prend la matière « cape » et l'emblème
  { name: 'manteau', ramp: ' .,:;+x%', color: '#f6e2cf', shine: 0.1, dither: 0.9, bright: 1.22, haze: 0.3 },
  // le visage : l'ombre des yeux et le fond de la capuche, les sourcils et la bouche
  { name: 'œil', ramp: '        ', color: '#0a0608', dither: 0, bright: 0.1, haze: 0.2 },
  { name: 'barbe', ramp: ' ..,:;;i', color: '#3a2318', dither: 0.8, bright: 0.42, haze: 0.3 },
  // la chaussée du voyage : des dalles de pierre claire, un peu chaudes (elles prennent le couchant) ; les glyphes
  // restent légers, ce sont les joints et la bordure qui dessinent la fuite vers la porte
  { name: 'pavé', ramp: ' .,:-=+#', edge: '=|/\\', color: '#6f6888', shine: 0.1, grain: 0.45, grainScale: 3.2, patch: 0.35, dither: 1.2, bright: 0.46, haze: 0.8 },
  // les nénuphars : des disques sombres et mats, posés sur le reflet
  { name: 'nénuphar', ramp: '   ..,::', edge: '    ', color: '#4f7f78', grain: 0.3, dither: 1.3, bright: 0.34 },
  // les ronces qui barrent la route avant la lame : presque noires, un bord vert
  { name: 'ronce', ramp: ' .,;%&#8', edge: '~|/\\', color: '#6a8f4e', grain: 0.5, dither: 1.1, bright: 0.72, haze: 0.4 },
  // la lueur au fond d'une niche : la chaleur de sa flamme sur la pierre
  { name: 'lueur', ramp: ' ..,:;=+', color: '#e0702c', emit: 0.62, grain: 0.35, grainScale: 9, dither: 1.2, bright: 0.62, haze: 0.1 },
  // les habits des gens : la couleur vient des sommets (hero.ts, person)
  { name: 'étoffe', ramp: ' .,:;+x%', color: '#ffffff', shine: 0.08, dither: 1.0, bright: 0.9, haze: 0.3 },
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
    data[o + 7] = m.haze ?? 1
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
