// Le sanctuaire : la salle des projets, derrière la porte de pierre. Une salle taillée dans la roche, où le voyageur
// garde ce qu'il a construit. Des murs courbes (une abside au fond), une rangée de niches creusées, chacune avec son
// petit brasero (pied de pierre, coupe, flamme), et au fond une grande baie en plein cintre ouverte sur le couchant.
// Les niches montent doucement vers la baie, comme un retable : la carte du centre se tient devant elle.
// Tout est fait de quelques maillages fusionnés (la roche d'un seul tenant, l'encadrement de la baie, les pieds,
// les coupes) ; seules les flammes restent à part (elles vacillent une à une).
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { lit } from './engine/lit'
import { fbm } from './engine/props'

/** Les pièces de l'encadrement se fusionnent sans index : une extrusion n'en a déjà pas (toNonIndexed l'aurait
 *  signalé dans la console), une boîte en a un. */
const flat = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g)

/** Les mesures du sanctuaire, relatives à l'axe de la porte (gx) et au centre de la salle (hallZ). */
export const SANCT = {
  R: 8.5, // rayon de l'abside (et demi-largeur de la salle)
  apseBack: 4.5, // le centre de l'abside est à hallZ - 4,5 ; le fond à hallZ - 13
  // la baie : demi-largeur, appui, naissance du cintre (sommet = naissance + demi-largeur)
  win: { hw: 3.5, sill: 0.6, spring: 3.6 },
  // les niches : position le long de l'abside (u, depuis l'axe), appui, naissance ; elles montent vers la baie
  niches: [
    { u: 4.6, sill: 4.0, spring: 5.7 },
    { u: 7.1, sill: 3.4, spring: 4.9 },
    { u: 9.6, sill: 2.9, spring: 4.4 },
    { u: 12.1, sill: 2.6, spring: 4.0 },
  ],
  nicheHw: 0.72, // demi-largeur d'une niche
  nicheDepth: 0.9,
}

export type Brazier = { flame: THREE.Mesh; p: THREE.Vector3 }

// la brume du marais n'entre presque pas : vue de la porte, la salle reste sombre et la baie s'y détache
const FOG = 0.35
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** Distance signée à une forme en plein cintre (négative dedans) : appui, piédroits, cintre. */
function archSD(du: number, y: number, hw: number, sill: number, spring: number) {
  const side = y < spring ? Math.abs(du) - hw : Math.hypot(du, y - spring) - hw
  return Math.max(side, sill - y)
}

export function buildSanctuary(scene: THREE.Scene, gx: number, gateZ: number, hallZ: number): { braziers: Brazier[]; winLight: THREE.Vector3 } {
  const { R, win } = SANCT
  const zc = hallZ - SANCT.apseBack
  const z0 = gateZ - 0.9 // la façade de roche, juste derrière les piliers de la porte
  const gate = 3.3 // demi-largeur du passage dans la façade
  // un point de l'abside : u = longueur d'arc depuis l'axe (positif vers +x), w = profondeur dans la roche
  const apse = (u: number, w: number, out: THREE.Vector3, y = 0) => {
    const a = u / R
    return out.set(gx + (R + w) * Math.sin(a), y, zc - (R + w) * Math.cos(a))
  }
  const nicheList = SANCT.niches.flatMap((n) => [{ ...n, u: -n.u }, n])

  // ---------- la roche : un ruban continu (façade gauche, mur gauche, abside, mur droit, façade droite) ----------
  // chaque colonne : position au sol, normale vers l'extérieur (dans la roche), u si on est dans l'abside
  type Col = { x: number; z: number; ox: number; oz: number; u: number | null; top: number }
  const cols: Col[] = []
  const push = (x: number, z: number, ox: number, oz: number, u: number | null) => cols.push({ x, z, ox, oz, u, top: 0 })
  const seg = (n: number, f: (t: number) => void, skipFirst: boolean) => { for (let i = skipFirst ? 1 : 0; i <= n; i++) f(i / n) }
  const sideLen = z0 - zc
  seg(Math.ceil((R - gate) / 0.32), (t) => push(gx - gate - t * (R - gate), z0, 0, 1, null), false)
  seg(Math.ceil(sideLen / 0.32), (t) => push(gx - R, z0 - t * sideLen, -1, 0, null), true)
  const arc = (Math.PI * R) / 2
  seg(Math.ceil((2 * arc) / 0.2), (t) => { const u = -arc + t * 2 * arc, a = u / R; push(gx + R * Math.sin(a), zc - R * Math.cos(a), Math.sin(a), -Math.cos(a), u) }, true)
  seg(Math.ceil(sideLen / 0.32), (t) => push(gx + R, zc + t * sideLen, 1, 0, null), true)
  seg(Math.ceil((R - gate) / 0.32), (t) => push(gx + R - t * (R - gate), z0, 0, 1, null), true)
  // les coins de la façade : la normale prend la moyenne (la roche s'arrondit)
  for (const c of cols) if (Math.abs(Math.abs(c.x - gx) - R) < 0.01 && Math.abs(c.z - z0) < 0.01) { c.ox = Math.sign(c.x - gx) * 0.7; c.oz = 0.7 }
  // la crête : basse contre la porte, elle monte vers le fond ; découpée, comme une falaise
  cols.forEach((c, i) => {
    const s = i * 0.25
    // contre la porte, la roche reste sous le linteau : de dehors, la porte se découpe encore sur le ciel
    const front = Math.abs(c.z - z0) < 0.01
    const base = c.u !== null ? 13 : front ? 4.4 + 3.2 * sst(gate, R, Math.abs(c.x - gx)) : 7.6 + 5 * sst(z0, zc, c.z)
    c.top = base + fbm(s * 0.09 + 3, 1, 0, 3) * (front ? 1.2 : 2.2) + Math.abs(fbm(s * 0.5, 7, 0, 2)) * 0.7
  })
  const NR = 58
  const pos = new Float32Array(cols.length * (NR + 1) * 3)
  const col = new Float32Array(cols.length * (NR + 1) * 3)
  const hole = (u: number | null, y: number) => u !== null && archSD(u, y, win.hw + 0.22, win.sill - 0.1, win.spring) < 0
  cols.forEach((c, i) => {
    for (let j = 0; j <= NR; j++) {
      const t = j / NR
      // les rangs se serrent dans le bas (les niches) et s'espacent vers la crête
      const y = c.top * (t * 0.55 + t * t * 0.45)
      // la roche : grandes bosses et petit relief, poussés le long de la normale
      let n = fbm(c.x * 0.32, y * 0.32, c.z * 0.32, 4) * 0.6 + fbm(c.x * 1.4, y * 1.4, c.z * 1.4, 2) * 0.14
      let w = n
      let tint = 0.92 + fbm(c.x * 0.2 + 5, y * 0.5, c.z * 0.2, 2) * 0.25 // des veines plus claires, plus sombres
      tint *= 1 - 0.38 * sst(6.5, 12, y) // le haut s'efface : le fond reste calme derrière les cartes et le titre
      if (c.u !== null) {
        // autour de la baie, la roche est dressée (sinon elle passerait devant l'encadrement)
        const dw = archSD(c.u, y, win.hw + 0.9, win.sill - 0.6, win.spring)
        w *= 0.25 + 0.75 * sst(0, 1.2, dw)
        // les niches : un creux net en plein cintre, la pierre y est taillée (lisse et un peu plus claire)
        for (const nk of nicheList) {
          const d = archSD(c.u - nk.u, y, SANCT.nicheHw, nk.sill, nk.spring)
          if (d < 0.2) {
            const k = sst(0.1, -0.08, d)
            w = w * (1 - 0.8 * k) + SANCT.nicheDepth * k
            tint = tint * (1 - k) + 1.5 * k
          }
        }
      }
      const o = (i * (NR + 1) + j) * 3
      pos[o] = c.x + c.ox * w; pos[o + 1] = y; pos[o + 2] = c.z + c.oz * w
      col[o] = tint; col[o + 1] = tint * 0.97; col[o + 2] = tint * 1.02
    }
  })
  const idx: number[] = []
  for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < NR; j++) {
    const a = i * (NR + 1) + j, b = a + NR + 1
    const c = cols[i], d = cols[i + 1]
    const yc = (pos[a * 3 + 1] + pos[(a + 1) * 3 + 1] + pos[b * 3 + 1]) / 3
    if (c.u !== null && d.u !== null && hole((c.u + d.u) / 2, yc)) continue
    idx.push(a, b, a + 1, a + 1, b, b + 1)
  }
  const rg = new THREE.BufferGeometry()
  rg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  rg.setAttribute('color', new THREE.BufferAttribute(col, 3))
  rg.setIndex(idx)
  rg.computeVertexNormals()
  const rock = new THREE.Mesh(rg, lit('roche', { vertexColors: true, side: THREE.DoubleSide, fog: FOG }))
  scene.add(rock)

  // ---------- l'encadrement de la baie : claveaux, clé, piédroits en pierres alternées, appui ----------
  // construit à plat (u, y, w), puis plié sur la courbe de l'abside
  const parts: THREE.BufferGeometry[] = []
  const N = 13, rin = win.hw, rout = win.hw + 0.55, w0 = -0.32, w1 = 0.95
  for (let k = 0; k < N; k++) {
    const g0 = 0.012, a0 = (Math.PI * k) / N + g0, a1 = (Math.PI * (k + 1)) / N - g0
    const key = k === (N - 1) / 2
    const ro = rout + (key ? 0.22 : 0)
    const sh = new THREE.Shape()
    sh.absarc(0, 0, rin, a0, a1, false)
    sh.lineTo(Math.cos(a1) * ro, Math.sin(a1) * ro)
    sh.absarc(0, 0, ro, a1, a0, true)
    sh.closePath()
    const g = new THREE.ExtrudeGeometry(sh, { depth: w1 - w0 + (key ? 0.12 : 0), bevelEnabled: false, curveSegments: 3 })
    g.translate(0, win.spring, w0 - (key ? 0.12 : 0))
    parts.push(flat(g))
  }
  for (const s of [-1, 1]) {
    let y = win.sill, k = 0
    while (y < win.spring - 0.05) {
      const hgt = Math.min(0.7, win.spring - y), wd = k % 2 ? 0.55 : 0.75
      const g = new THREE.BoxGeometry(wd, hgt - 0.03, w1 - w0)
      g.translate(s * (rin + wd / 2), y + hgt / 2, (w0 + w1) / 2)
      parts.push(flat(g))
      y += hgt; k++
    }
  }
  {
    const g = new THREE.BoxGeometry(2 * rout + 0.5, 0.32, w1 - w0 + 0.3, 18, 1, 1)
    g.translate(0, win.sill - 0.16, (w0 + w1) / 2 - 0.15)
    parts.push(flat(g))
  }
  const fg = mergeGeometries(parts.map((g) => { g.deleteAttribute('uv'); return g }))!
  const fp = fg.attributes.position as THREE.BufferAttribute
  const tv = new THREE.Vector3()
  for (let i = 0; i < fp.count; i++) { apse(fp.getX(i), fp.getZ(i), tv, fp.getY(i)); fp.setXYZ(i, tv.x, tv.y, tv.z) }
  // le pliage retourne l'espace (la profondeur w part vers -z) : on remet les triangles dans le bon sens
  const fa = fp.array as Float32Array
  for (let i = 0; i < fp.count; i += 3) for (let c = 0; c < 3; c++) { const a = (i + 1) * 3 + c, b = (i + 2) * 3 + c, t = fa[a]; fa[a] = fa[b]; fa[b] = t }
  fg.computeVertexNormals()
  // la même roche que les murs, mais dressée et plus claire : l'encadrement se lit sans se fondre dans le ciel
  fg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(fp.count * 3).fill(1.55), 3))
  scene.add(new THREE.Mesh(fg, lit('roche', { vertexColors: true, grain: 0.3, grainScale: 6, patch: 0.15, fog: FOG })))

  // ---------- les braseros des niches : pied de pierre, coupe, flamme ; une lumière chacun (la plus proche) ----------
  const feet: THREE.BufferGeometry[] = [], cups: THREE.BufferGeometry[] = []
  const braziers: Brazier[] = []
  for (const nk of nicheList) {
    const base = apse(nk.u, SANCT.nicheDepth * 0.5, new THREE.Vector3(), nk.sill)
    const foot = new THREE.CylinderGeometry(0.08, 0.13, 0.4, 8)
    foot.translate(base.x, nk.sill + 0.2, base.z)
    const cup = new THREE.CylinderGeometry(0.23, 0.1, 0.14, 12)
    cup.translate(base.x, nk.sill + 0.47, base.z)
    feet.push(foot); cups.push(cup)
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.17, 8), lit('flamme', { emitBoost: 1.2, fog: FOG }))
    fl.position.set(base.x, nk.sill + 0.62, base.z)
    scene.add(fl)
    // la lumière sort un peu de la niche : elle en éclaire le fond et déborde sur la roche autour
    braziers.push({ flame: fl, p: apse(nk.u, 0.05, new THREE.Vector3(), nk.sill + 0.85) })
  }
  scene.add(new THREE.Mesh(mergeGeometries(feet)!, lit('pierre', { grain: 0.6, grainScale: 5, fog: FOG })))
  scene.add(new THREE.Mesh(mergeGeometries(cups)!, lit('acier', { fog: FOG })))

  // la lumière froide du ciel entre par la baie : un point juste devant elle, côté salle
  const winLight = apse(0, -0.9, new THREE.Vector3(), win.spring + 0.6)
  return { braziers, winLight }
}
