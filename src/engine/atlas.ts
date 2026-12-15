// Atlas du moteur v6 : tous les glyphes que le moteur peut poser, en une texture de 16 colonnes.
// Une case = un glyphe blanc sur noir. Le moteur lit l'atlas par index (voir materials.ts pour les rampes).
import * as THREE from 'three'

export const ENGINE_FONT = '"Departure Mono", ui-monospace, monospace'

// L'ordre n'a pas d'importance : les rampes et les contours désignent les glyphes par caractère.
export const ENGINE_CHARS =
  ' .,:;\'"`-_=+~^*!|/\\()[]{}<>ilrtvxzcos%&#@$0O8QBNAVMWXSZ69Eaeuwnmk§†°1374'
export const ACOLS = 16
export const AROWS = Math.ceil(ENGINE_CHARS.length / ACOLS)
const IDX = new Map([...ENGINE_CHARS].map((c, i) => [c, i]))
export const ai = (c: string) => IDX.get(c) ?? 0

/** Dessine l'atlas. `weight` épaissit le trait (1 = normal) : utile quand les cases sont petites. */
export function engineAtlas(cell = 48, weight = 1): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = cell * ACOLS
  c.height = cell * AROWS
  const g = c.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#fff'
  g.strokeStyle = '#fff'
  g.lineWidth = Math.max(0, (weight - 1) * cell * 0.04)
  g.font = `400 ${Math.round(cell * 0.86)}px ${ENGINE_FONT}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  ;[...ENGINE_CHARS].forEach((ch, i) => {
    const x = (i % ACOLS) * cell + cell / 2, y = Math.floor(i / ACOLS) * cell + cell * 0.55
    g.fillText(ch, x, y)
    if (g.lineWidth > 0) g.strokeText(ch, x, y)
  })
  const t = new THREE.CanvasTexture(c)
  t.flipY = false
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.anisotropy = 4
  return t
}
