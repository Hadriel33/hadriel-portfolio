// Le sanctuaire : la salle des projets, derrière la porte de pierre. Une salle taillée dans la roche, où le voyageur
// garde ce qu'il a construit. Des murs courbes (une abside au fond), une rangée de niches creusées, chacune avec son
// petit brasero (pied de pierre, coupe, flamme), et au fond une grande baie en plein cintre ouverte sur le couchant.
// Les niches montent doucement vers la baie, comme un retable : la carte du centre se tient devant elle.
// Dehors et dedans sont le même lieu (22 déc.) : la façade est taillée dans la même roche, avec la même arche de
// claveaux et les mêmes niches éclairées que la salle. À travers la porte, on voit déjà la baie et ses premières niches.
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
  // la façade : la porte en plein cintre (demi-largeur, naissance), ses niches de part et d'autre, elles descendent vers
  // les bords comme celles de la salle ; W : demi-largeur du rocher
  door: { hw: 2.6, spring: 3.5 },
  face: [{ u: 4.35, sill: 2.35, spring: 3.75 }, { u: 6.75, sill: 1.85, spring: 3.1 }, { u: 9.1, sill: 1.45, spring: 2.6 }],
  W: 11.6,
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
  seg(Math.ceil(sideLen / 0.32), (t) => push(gx - R, z0 - t * sideLen, -1, 0, null), false)
  const arc = (Math.PI * R) / 2
  seg(Math.ceil((2 * arc) / 0.2), (t) => { const u = -arc + t * 2 * arc, a = u / R; push(gx + R * Math.sin(a), zc - R * Math.cos(a), Math.sin(a), -Math.cos(a), u) }, true)
  seg(Math.ceil(sideLen / 0.32), (t) => push(gx + R, zc + t * sideLen, 1, 0, null), true)
  // la crête : la salle reste plus basse que la façade (de dehors, on ne voit qu'un seul rocher, la porte devant)
  cols.forEach((c, i) => {
    const s = i * 0.25
    const base = c.u !== null ? 10.2 : 8.4 + 1.8 * sst(z0, zc, c.z)
    c.top = base + fbm(s * 0.09 + 3, 1, 0, 3) * 1.0 + Math.abs(fbm(s * 0.5, 7, 0, 2)) * 0.5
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

  // ---------- les encadrements : claveaux, clé, piédroits en pierres alternées ----------
  // la même arche deux fois : la baie du fond (pliée sur la courbe de l'abside) et la porte (à plat sur la façade)
  const archFrame = (hw: number, sill: number, spring: number, w0: number, w1: number, wide: number, N: number, place: (u: number, w: number, o: THREE.Vector3, y: number) => THREE.Vector3, step: boolean) => {
    const parts: THREE.BufferGeometry[] = [], rout = hw + wide
    for (let k = 0; k < N; k++) {
      const g0 = 0.012, a0 = (Math.PI * k) / N + g0, a1 = (Math.PI * (k + 1)) / N - g0, key = k === (N - 1) / 2, ro = rout + (key ? 0.22 : 0)
      const sh = new THREE.Shape()
      sh.absarc(0, 0, hw, a0, a1, false); sh.lineTo(Math.cos(a1) * ro, Math.sin(a1) * ro); sh.absarc(0, 0, ro, a1, a0, true); sh.closePath()
      const g = new THREE.ExtrudeGeometry(sh, { depth: w1 - w0 + (key ? 0.12 : 0), bevelEnabled: false, curveSegments: 4 })
      g.translate(0, spring, w0 - (key ? 0.12 : 0)); parts.push(flat(g))
    }
    for (const s of [-1, 1]) for (let y = sill, k = 0; y < spring - 0.05; k++) {
      const hgt = Math.min(0.7, spring - y), wd = k % 2 ? wide : wide + 0.2, g = new THREE.BoxGeometry(wd, hgt - 0.03, w1 - w0)
      g.translate(s * (hw + wd / 2), y + hgt / 2, (w0 + w1) / 2); parts.push(flat(g)); y += hgt
    }
    if (step) { const g = new THREE.BoxGeometry(2 * rout + 0.5, 0.32, w1 - w0 + 0.3, 18, 1, 1); g.translate(0, sill - 0.16, (w0 + w1) / 2 - 0.15); parts.push(flat(g)) }
    const fg = mergeGeometries(parts.map((g) => { g.deleteAttribute('uv'); return g }))!, fp = fg.attributes.position as THREE.BufferAttribute, tv = new THREE.Vector3()
    for (let i = 0; i < fp.count; i++) { place(fp.getX(i), fp.getZ(i), tv, fp.getY(i)); fp.setXYZ(i, tv.x, tv.y, tv.z) }
    // le pliage retourne l'espace (la profondeur w part vers -z) : on remet les triangles dans le bon sens
    const fa = fp.array as Float32Array
    for (let i = 0; i < fp.count; i += 3) for (let c = 0; c < 3; c++) { const a = (i + 1) * 3 + c, b = (i + 2) * 3 + c, t = fa[a]; fa[a] = fa[b]; fa[b] = t }
    fg.computeVertexNormals()
    // la même roche que les murs, mais dressée et plus claire : l'arche se lit sans se fondre dans le ciel
    fg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(fp.count * 3).fill(1.55), 3))
    scene.add(new THREE.Mesh(fg, lit('roche', { vertexColors: true, tone: 1, grain: 0.3, grainScale: 6, patch: 0.15, fog: FOG })))
  }
  archFrame(win.hw, win.sill, win.spring, -0.32, 0.95, 0.55, 13, apse, true)

  // ---------- la façade : le rocher, sa porte, ses niches ----------
  const { door, W, face } = SANCT, zf = gateZ + 0.35
  const front = (u: number, w: number, o: THREE.Vector3, y = 0) => o.set(gx + u, y, zf - w)
  archFrame(door.hw, 0, door.spring, -0.3, 1.5, 0.62, 13, front, false)
  const faces = face.flatMap((n) => [{ ...n, u: -n.u }, n])
  {
    // une nappe : la face, puis les deux flancs arrondis qui filent vers le fond
    const NX = 190, NY = 66, SIDE = 15, fpos: number[] = [], fcol: number[] = [], fidx: number[] = []
    const uv: { u: number; back: number; nx: number; nz: number; top: number }[] = []
    const len = W + SIDE
    for (let i = 0; i <= NX; i++) {
      const l = -len + (2 * len * i) / NX, a = Math.abs(l), sg = Math.sign(l) || 1, turn = sst(W - 2.2, W + 1.4, a)
      const u = sg * (Math.min(a, W - 2.2) + (a > W - 2.2 ? 2.2 * Math.sin((turn * Math.PI) / 2) : 0)), back = a > W - 2.2 ? 1.8 * (1 - Math.cos((turn * Math.PI) / 2)) + Math.max(0, a - W - 1.0) : 0
      const au = Math.min(a, W)
      // la ligne de crête : haute au-dessus de la porte, elle retombe de chaque côté
      const top = 10.7 - 3.6 * sst(3.2, W, au) - 0.12 * Math.max(0, a - W) + fbm(l * 0.32 + 9, 2, 0, 3) * 1.1 * sst(2.5, 5, a) + fbm(l * 1.3, 5, 0, 2) * 0.35
      uv.push({ u, back, nx: sg * Math.sin((turn * Math.PI) / 2), nz: Math.cos((turn * Math.PI) / 2), top })
    }
    for (const c of uv) for (let j = 0; j <= NY; j++) {
      const y = c.top * (j / NY) - 0.6 * (1 - j / NY)
      let w = fbm(c.u * 0.3 + 20, y * 0.3, c.back * 0.3, 4) * 0.75 + fbm(c.u * 1.3, y * 1.3, c.back * 1.3, 2) * 0.16
      let tint = 0.95 + fbm(c.u * 0.22, y * 0.6, 3, 2) * 0.3
      const dd = archSD(c.u, y, door.hw + 0.7, -1, door.spring)
      if (c.back < 0.05) {
        w *= 0.15 + 0.85 * sst(0, 1.3, dd) // la roche est dressée autour de l'arche et du blason
        w *= 0.25 + 0.75 * sst(0, 0.8, Math.max(Math.abs(c.u) - 2.6, Math.abs(y - 8.1) - 1.1))
        for (const nk of faces) {
          const d = archSD(c.u - nk.u, y, SANCT.nicheHw, nk.sill, nk.spring)
          if (d < 0.2) { const k = sst(0.1, -0.08, d); w = w * (1 - 0.85 * k) + SANCT.nicheDepth * k; tint = tint * (1 - k) + 1.5 * k }
        }
      }
      fpos.push(gx + c.u - c.nx * w, y, zf - c.back - c.nz * w); fcol.push(tint, tint * 0.97, tint * 1.02)
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
      const a = i * (NY + 1) + j, b = a + NY + 1, um = (uv[i].u + uv[i + 1].u) / 2, ym = fpos[a * 3 + 1] + 0.08
      if (uv[i].back < 0.05 && archSD(um, ym, door.hw + 0.25, -2, door.spring) < 0) continue
      fidx.push(a, b, a + 1, a + 1, b, b + 1)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(fcol, 3)); g.setIndex(fidx); g.computeVertexNormals()
    scene.add(new THREE.Mesh(g, lit('roche', { vertexColors: true, side: THREE.DoubleSide, fog: 0.75 })))
  }

  // ---------- la lueur des niches : le fond de chaque niche garde la chaleur de sa flamme ----------
  // (le moteur n'a que huit lumières : de dehors, les niches de la salle resteraient noires sans elle)
  const glow = (nk: { u: number; sill: number; spring: number }, place: (u: number, w: number, o: THREE.Vector3, y: number) => THREE.Vector3) => {
    const hw = SANCT.nicheHw * 0.93, n = 14, m = 16, P: number[] = [], K: number[] = [], I: number[] = [], v = new THREE.Vector3(), top = nk.spring + hw
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const y = nk.sill + ((top - nk.sill) * j) / m, half = y < nk.spring ? hw : Math.sqrt(Math.max(0, hw * hw - (y - nk.spring) ** 2)), du = half * ((2 * i) / n - 1)
      place(nk.u + du, SANCT.nicheDepth * 0.82, v, y); P.push(v.x, v.y, v.z)
      const d = Math.hypot(du * 1.1, (y - nk.sill - 0.75) * 0.72), k = Math.exp(-d * d * 1.9); K.push(k, k * 0.82, k * 0.62)
      if (i < n && j < m) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1) }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals()
    return g
  }
  const glows = [...nicheList.map((n) => glow(n, apse)), ...faces.map((n) => glow(n, front))]
  scene.add(new THREE.Mesh(mergeGeometries(glows)!, lit('lueur', { vertexColors: true, tone: 1, side: THREE.DoubleSide, fog: FOG })))

  // ---------- les braseros des niches : pied de pierre, coupe, flamme ; une lumière chacun (la plus proche) ----------
  const feet: THREE.BufferGeometry[] = [], cups: THREE.BufferGeometry[] = []
  const braziers: Brazier[] = []
  for (const [list, place] of [[faces, front], [nicheList, apse]] as const) for (const nk of list) {
    const base = place(nk.u, SANCT.nicheDepth * 0.42, new THREE.Vector3(), nk.sill)
    const foot = new THREE.CylinderGeometry(0.08, 0.13, 0.4, 8)
    foot.translate(base.x, nk.sill + 0.2, base.z)
    const cup = new THREE.CylinderGeometry(0.23, 0.1, 0.14, 12)
    cup.translate(base.x, nk.sill + 0.47, base.z)
    feet.push(foot); cups.push(cup)
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.17, 8), lit('flamme', { emitBoost: 1.2, fog: FOG }))
    fl.position.set(base.x, nk.sill + 0.62, base.z)
    scene.add(fl)
    // la lumière sort un peu de la niche : elle en éclaire le fond et déborde sur la roche autour
    braziers.push({ flame: fl, p: place(nk.u, 0.05, new THREE.Vector3(), nk.sill + 0.85) })
  }
  scene.add(new THREE.Mesh(mergeGeometries(feet)!, lit('pierre', { grain: 0.6, grainScale: 5, fog: FOG })))
  scene.add(new THREE.Mesh(mergeGeometries(cups)!, lit('acier', { fog: FOG })))

  // la lumière froide du ciel entre par la baie : un point juste devant elle, côté salle
  const winLight = apse(0, -0.9, new THREE.Vector3(), win.spring + 0.6)
  return { braziers, winLight }
}
