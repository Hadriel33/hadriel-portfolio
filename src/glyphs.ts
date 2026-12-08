// Atlas de glyphes partagé par toute la scène : 16 × 8 cases de 64 px, dessinées en Departure Mono.
// Pourquoi une seule texture : chaque glyphe du monde (objet HD, tables de la base, treillis, particules) est un
// point qui pioche sa case dans cet atlas. Un seul matériau, un seul appel de dessin par famille, rien d'alloué par image.
import * as THREE from 'three'

export const FONT_M = '"Departure Mono", ui-monospace, monospace'
export const FONT_D = '"Mona Sans Variable", "Arial Narrow", sans-serif'

// Les 12 premiers forment la rampe de densité (du vide au bloc), le reste sert à écrire de vrais enregistrements.
export const RAMP = ' .·:-=+*#%@'
export const CHARS = RAMP + '01xo|/\\_<>[](){}ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz23456789,;\'"!?&$€~^→×'
export const COLS = 16
export const ROWS = 8
const INDEX = new Map<string, number>([...CHARS].map((c, i) => [c, i]))

/** Index d'un caractère dans l'atlas. Les accents sont retirés (les tables de la base sont en ASCII, comme un vieux terminal). */
export function gi(c: string): number {
  const hit = INDEX.get(c)
  if (hit != null) return hit
  const n = c.normalize('NFD').replace(/[̀-ͯ]/g, '')
  const h2 = INDEX.get(n)
  if (h2 != null) return h2
  if (c === '’' || c === '‘') return INDEX.get("'")!
  if (c === '«' || c === '»') return INDEX.get('"')!
  if (c === '·' || c === '•') return INDEX.get('·')!
  return INDEX.get('·')!
}
export const rampIndex = (l: number) => Math.max(0, Math.min(RAMP.length - 1, Math.floor(l * (RAMP.length - 0.001))))

export function glyphAtlas(cell = 64): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = cell * COLS
  c.height = cell * ROWS
  const g = c.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#fff'
  g.font = `400 ${Math.round(cell * 0.78)}px ${FONT_M}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  ;[...CHARS].forEach((ch, i) => {
    const x = (i % COLS) * cell + cell / 2, y = Math.floor(i / COLS) * cell + cell * 0.54
    g.fillText(ch, x, y)
  })
  const t = new THREE.CanvasTexture(c)
  // L'atlas est lu avec gl_PointCoord (origine en haut à gauche) : pas de retournement.
  t.flipY = false
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.anisotropy = 4
  return t
}
