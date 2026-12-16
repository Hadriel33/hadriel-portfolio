// Le portrait de la fiche de personnage (CV) : le voyageur, entièrement équipé, rendu par le même moteur de glyphes
// que le voyage de l'accueil. Il se tient de trois quarts face à nous, tourné vers la fiche, et bouge à peine ; on le
// fait pivoter au pointeur ou au doigt, il revient à sa pose. Survoler un domaine de la fiche allume la pièce qui lui
// correspond (la lanterne pour Data, la lame pour Tech...) et il se tourne pour nous la montrer.
// Même interface que l'ancien emblème : open(), tint(couleur), plus focus(domaine).
import * as THREE from 'three'
import { GlyphRenderer } from './engine/renderer'
import { LIGHTS, setPoint, lit, MAX_PTS } from './engine/lit'
import { makeRock, Sparks, logoGeometry } from './engine/props'
import { Hero, PIECES, type Piece } from './engine/hero'
import { canRender3D } from './journey'

const PIECE_OF: Record<string, Piece | undefined> = { data: 'lanterne', ux: 'bottes', tech: 'lame', marketing: 'cape', ia: 'serpent' }
const GLYPHS: Record<Piece, string> = { lanterne: '*~^', bottes: '=-:', lame: '@%/', cape: '(%&', serpent: 'vVA' }
// son orientation (0 = face à nous, positif = tourné vers la fiche, à droite) : trois quarts au repos ; pour une
// pièce, l'angle qui la montre (la lanterne à sa main gauche, la lame et la cape dans le dos, le serpent sur l'épaule)
const REST_YAW = 0.5
const YAW_OF: Record<Piece, number> = { lanterne: -0.55, bottes: 0.5, lame: 2.45, cape: 2.75, serpent: 1.05 }

export function initHeroPortrait(canvas: HTMLCanvasElement, host: HTMLElement) {
  // sans WebGL 2, pas de portrait : la fiche garde le nom, le titre et les domaines, sans cadre vide
  if (!canRender3D()) {
    canvas.remove()
    return { open() {}, tint(_c: string) {}, focus(_id: string) {} }
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60)
  let gr: GlyphRenderer | null = null
  let hero: Hero | null = null
  let visible = false, opened = reduced ? 1 : 0, openT = -1, raf = 0
  let tintCol = new THREE.Color('#9fb4ff'), tintK = 0, tintTarget = 0
  let focusPiece: Piece | null = null
  let yaw = REST_YAW, yawV = 0, drag = false, dragX = 0, dragOff = 0
  const sparks = new Sparks(400)
  const rimCol = new THREE.Color()

  // dalle de pierre sous ses pieds
  const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 0.18, 40, 2), lit('sol', { grain: 0.8, grainScale: 3, patch: 0.4 }))
  slab.position.y = -0.11
  scene.add(slab)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4
    const r = makeRock(0.12 + (i % 3) * 0.05, 60 + i)
    r.position.set(Math.cos(a) * 1.1, 0.0, Math.sin(a) * 1.1)
    scene.add(r)
  }

  async function ensure() {
    if (gr) return
    try { gr = new GlyphRenderer(canvas, scene, camera, { cell: 9, ss: 2, bloom: 0.32, bloomThreshold: 0.95, bg: new THREE.Color('#12112a') }) // le fond du panneau de la fiche
    gr.overlay.add(sparks.points)
    resize()
    hero = await Hero.load(new URL('./models/voyageur.json', document.baseURI).href, 0)
    if (!gr) { hero = null; return } // libéré pendant le chargement : on recommencera au retour
    hero.addTo(scene, gr.overlay)
    for (const p of PIECES) hero.equip(p, 1)
    logoGeometry(0.26, 0.02, 56).then((g) => { if (g && hero) hero.emblem.geometry = g })
    hero.walk = 0
    if (!raf && visible) loop()
    } catch (e) {
      // le portrait est un plus : s'il échoue, la fiche reste complète sans lui
      console.error(e)
      gr = null
      canvas.remove()
    }
  }
  function resize() {
    if (!gr) return
    const r = canvas.getBoundingClientRect()
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height))
    gr.p.cell = w < 320 ? 8 : 9
    gr.setSize(w, h)
    gr.regrid()
    sparks.px = h * gr.renderer.getPixelRatio() * 0.9
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)

  // la lumière de la fiche, celle du voyage à l'heure bleue : le couchant rasant et chaud d'un côté, le ciel froid
  // de l'autre, un contre-jour de la couleur du domaine, la lanterne
  function lights(t: number) {
    LIGHTS.uMoonDir.value.set(0.7, 0.42, 0.55).normalize()
    LIGHTS.uMoonCol.value.setRGB(0.62, 0.4, 0.26)
    LIGHTS.uAmb.value.setRGB(0.03, 0.03, 0.05)
    LIGHTS.uFillDir.value.set(-0.7, 0.5, 0.5).normalize()
    LIGHTS.uFillCol.value.setRGB(0.16, 0.2, 0.42)
    LIGHTS.uRim.value = 0.55
    LIGHTS.uRimSun.value = 0
    LIGHTS.uFogSunK.value = 0
    LIGHTS.uFog.value.set(30, 60)
    LIGHTS.uFar.value = 60
    for (let i = 1; i < MAX_PTS; i++) LIGHTS.uPtC.value[i].w = 0
    // contre-jour coloré (derrière, en haut)
    const c = rimCol.set('#b3a6ff').lerp(tintCol, tintK)
    setPoint(1, new THREE.Vector3(-1.4, 2.6, -1.6), 5, c, 1.1 + tintK * 0.8)
    // et le liseré de lumière sur tout son contour, de la même couleur : il se découpe sur le panneau sombre
    if (hero) {
      hero.rim.uHRim.value = 1.25 + tintK * 0.4
      hero.rim.uHRimCol.value.copy(c).multiplyScalar(0.95)
      hero.rim.uHRimDir.value.set(-0.45, 0.6, -0.65).normalize()
    }
    // la pièce mise en avant reçoit sa propre lumière
    if (focusPiece && hero) {
      const o = hero.pieces[focusPiece][0]
      const p = o.getWorldPosition(new THREE.Vector3())
      if (focusPiece === 'cape') p.copy(hero.cloth.pos[Math.floor(hero.cloth.pos.length / 2)])
      setPoint(2, p.add(new THREE.Vector3(0.3, 0.3, 0.6)), 1.6, tintCol, 1.6 + Math.sin(t * 4) * 0.2)
    }
  }

  const clock = new THREE.Clock()
  let t = 0, acc = 0
  function loop() {
    raf = requestAnimationFrame(loop)
    if (!gr || !visible) { cancelAnimationFrame(raf); raf = 0; return }
    const dt = Math.min(clock.getDelta(), 1 / 20)
    t += dt
    if (openT >= 0) opened = Math.min(1, (performance.now() - openT) / 1400)
    const o = opened * opened * (3 - 2 * opened)
    tintK += (tintTarget - tintK) * Math.min(1, dt * 5)
    // la pose : trois quarts, un balancement très lent ; tiré au doigt, il revient en douceur (un ressort amorti)
    const goal = (focusPiece ? YAW_OF[focusPiece] : REST_YAW) + (reduced ? 0 : Math.sin(t * 0.4) * 0.08) + dragOff
    if (!drag) dragOff *= Math.max(0, 1 - dt * 0.8)
    if (reduced) { yaw = goal; yawV = 0 } else {
      yawV += ((goal - yaw) * 9 - yawV * 5.2) * dt
      yaw += yawV * dt
    }
    if (hero) {
      hero.root.rotation.y = yaw
      hero.root.position.y = -0.6 * (1 - o)
      hero.update(reduced ? 0 : dt)
      // éclats de la pièce mise en avant
      acc += dt
      if (focusPiece && !reduced) while (acc > 1 / 30) {
        acc -= 1 / 30
        const p = focusPiece === 'cape' ? hero.cloth.pos[Math.floor(Math.random() * hero.cloth.pos.length)].clone() : hero.pieces[focusPiece][0].getWorldPosition(new THREE.Vector3())
        const g = GLYPHS[focusPiece]
        sparks.emit(p.x + (Math.random() - 0.5) * 0.2, p.y + (Math.random() - 0.5) * 0.2, p.z + (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2, 0.35 + Math.random() * 0.3, (Math.random() - 0.5) * 0.2, 0.9, g[Math.floor(Math.random() * g.length)], tintCol.clone().multiplyScalar(1.4), 0.09)
      } else acc = 0
    }
    sparks.tick(dt)
    camera.position.set(0, 1.2, 4.5)
    camera.lookAt(0, 0.92, 0)
    camera.updateProjectionMatrix()
    lights(t)
    // sur un petit cadre, la lanterne éblouirait : on la baisse (la lumière 0 vient d'être posée par hero.update)
    LIGHTS.uPtC.value[0].w *= 0.45
    gr.render()
  }

  // pivoter au pointeur / au doigt
  const bind = (cv: HTMLCanvasElement) => {
    cv.addEventListener('pointerdown', (e) => { drag = true; dragX = e.clientX; cv.setPointerCapture(e.pointerId) })
    cv.addEventListener('pointermove', (e) => {
      if (!drag) return
      const dx = e.clientX - dragX
      dragX = e.clientX
      dragOff += dx * 0.012
    })
    const end = () => { drag = false }
    cv.addEventListener('pointerup', end)
    cv.addEventListener('pointercancel', end)
  }
  bind(canvas)

  // loin de la fiche depuis 20 s, on rend le contexte WebGL (comme le feu de camp) ; au retour, un canvas neuf (un
  // contexte perdu ne se recrée pas sur le même) et le moteur se reconstruit. Le décor de la scène est gardé.
  let near = false, dropT = 0
  function release() {
    if (!gr) return
    cancelAnimationFrame(raf); raf = 0
    const g = gr
    gr = null
    if (hero) { scene.remove(hero.root, hero.cloth.mesh); hero.mixer.stopAllAction(); hero = null }
    g.glyphs.dispose(); g.bloom.dispose(); g.composer.dispose()
    ;(g.glyphs.mat.uniforms.uAtlas.value as THREE.Texture | undefined)?.dispose()
    g.renderer.dispose()
    g.renderer.forceContextLoss()
    const fresh = canvas.cloneNode(false) as HTMLCanvasElement
    ro.unobserve(canvas)
    canvas.replaceWith(fresh)
    canvas = fresh
    ro.observe(canvas)
    bind(canvas)
  }
  new IntersectionObserver(([en]) => {
    near = en.isIntersecting
    clearTimeout(dropT)
    if (!near && gr) dropT = window.setTimeout(() => { if (!near) release() }, 20000)
  }, { rootMargin: '100% 0px' }).observe(host)

  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting
    if (visible) { ensure(); if (gr && !raf) { clock.getDelta(); loop() } }
  }, { rootMargin: '120px' }).observe(host)

  return {
    open() { if (reduced) opened = 1; else openT = performance.now() },
    tint(col: string) {
      if (col) { tintCol = new THREE.Color(col); tintTarget = 1 } else tintTarget = 0
    },
    /** domaine survolé : sa pièce brille (rien pour les domaines sans pièce) */
    focus(id: string) { focusPiece = (id && PIECE_OF[id]) || null },
  }
}
