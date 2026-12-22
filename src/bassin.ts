// L'image de la section IA : le serpent du voyage (le même corps, les mêmes écailles que sur la route et au feu), dans
// l'eau du marais, la nuit. À gauche l'eau est libre ; au milieu une lanterne est posée sur une pierre ; à droite, la
// grille de la porte. Il nage de l'un à l'autre, et bute sur la grille. Avant : un serpent dessiné à plat, d'un autre vert
// (« soit cohérent partout », Hadriel, 22 déc.).
// Une petite scène à part, rendue par le moteur de glyphes. Elle ne se dessine qu'à l'écran, et se libère au loin.
import * as THREE from 'three'
import { GlyphRenderer, type SkyParams } from './engine/renderer'
import { LIGHTS, setPoint, lit, MAX_PTS } from './engine/lit'
import { makeRock } from './engine/props'
import { lantern } from './engine/hero'
import { Companion, buildGate } from './histoire'
import { canRender3D } from './journey'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const C = (h: string) => new THREE.Color(h)
const BG = '#100e26' // le fond de la section (styles.css, #ia)
const SIZE = 2.3 // le serpent est vu de près
const GATE = -4.3, LAMP = V(0.55, 0, -0.1) // il nage vers les z négatifs, de gauche à droite pour nous
/** où va la tête : l'eau libre, la lanterne, la grille */
const LIEUX = [2.9, -0.75, GATE + 0.5]

export function initBassin(host: HTMLElement, reduced: boolean) {
  const api = { /** le lieu regardé (0, 1, 2), ou null : il fait sa traversée */ to: (_: number | null) => {} }
  if (!canRender3D()) { host.classList.add('vide'); return api }
  let want: number | null = null
  api.to = (i) => { want = i }
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 80)
  const sky: SkyParams = {
    zenith: C(BG), upper: C(BG), low: C('#16122f'), ember: C('#1a1434'), glow: C('#000000'), shadow: C('#12102a'), belt: C('#15112e'), ground: C(BG),
    sunDir: V(0.2, -0.3, -1).normalize(), moonDir: V(0, -1, 0), silhouette: C(BG), backdrop: 1, glyphs: 1, clouds: 0.2, stars: 2.4, fogNear: 9, fogFar: 24, far: 50, time: 0,
  }
  let gr: GlyphRenderer | null = null, scene: THREE.Scene | null = null, snake: Companion | null = null, gate: ReturnType<typeof buildGate> | null = null, lamp: THREE.Group | null = null
  let near = false, on = false, raf = 0, last = 0, t = 0, z = 4.6, stage = 0, hold = 0, drop = 0, cell = 0.05
  const glow = V()

  const build = () => {
    const cv = document.createElement('canvas'); cv.className = 'bassin'; cv.setAttribute('aria-hidden', 'true')
    const sc = new THREE.Scene()
    const g = new GlyphRenderer(cv, sc, camera, { cell: 6, ss: 1, bloom: 0.6, bloomRadius: 0.5, bloomThreshold: 0.8, fill: 0.09, bg: C(BG), refl: true, sky })
    g.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    sc.add(new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), lit('eau', { grain: 0.1, grainScale: 1.5 })))
    snake = new Companion(() => 0); snake.root.visible = true; snake.amp = 1.55
    const big = new THREE.Group(); big.scale.setScalar(SIZE); big.add(snake.root); sc.add(big)
    // la lanterne, posée sur une pierre plate
    const st = makeRock(0.42, 23); st.scale.set(1.2, 0.5, 1.1); st.position.set(LAMP.x, 0.02, LAMP.z); sc.add(st)
    lamp = lantern(); lamp.scale.setScalar(2.5); lamp.position.set(LAMP.x, 0.46, LAMP.z); sc.add(lamp)
    // la grille, entre deux montants et leur arc
    // (tournée vers nous : de profil, ses barreaux ne feraient qu'un trait)
    const porte = new THREE.Group(); porte.position.set(0, 0, GATE); porte.rotation.y = 1.02; sc.add(porte)
    gate = buildGate(0, 0, 1.5, 1.35, porte)
    const roc = lit('roche', { grainScale: 3 })
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.6), roc); b.position.set(s * 1.76, -0.08 + i * 0.45, 0); b.rotation.y = (i % 2 ? 1 : -1) * 0.05; porte.add(b) }
    for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * Math.PI, b = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.6), roc); b.position.set(Math.cos(a) * 1.76, 1.35 + Math.sin(a) * 1.76, 0); b.rotation.z = a; porte.add(b) }
    for (const [x, zz, s] of [[-2.6, 1.6, 0.5], [-3.4, -1.8, 0.7], [1.9, 2.9, 0.3], [2.3, -3.1, 0.38]]) { const r = makeRock(s, Math.round(x * 7 + 40)); r.scale.y = 0.5; r.position.set(x, 0, zz); sc.add(r) }
    gr = g; scene = sc; host.append(cv); size(); requestAnimationFrame(() => cv.classList.add('on'))
  }
  const size = () => {
    if (!gr) return
    const w = host.clientWidth, h = host.clientHeight
    if (!w || !h) return
    const a = w / h
    gr.p.cell = w < 500 ? 5 : 6
    // en largeur, on voit toujours de l'eau libre jusqu'à la grille
    const lz = a > 2.6 ? -0.85 : -1.2, look = V(0, a > 2.6 ? 0.62 : 0.75, lz), eye = V(9.4, 3.5, lz), d = eye.distanceTo(look)
    camera.position.copy(eye); camera.lookAt(look)
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(3.3, 9.8 / a) / 2 / d)); camera.aspect = a; camera.updateProjectionMatrix()
    cell = (2 * d * Math.tan((camera.fov * Math.PI) / 360) * gr.p.cell) / h
    gr.setSize(w, h); gr.regrid()
    if (reduced) draw(0)
  }
  const draw = (dt: number) => {
    if (!gr || !snake) return
    t += dt
    // la traversée : l'eau libre, la lanterne, la grille, puis il fait demi-tour
    const goal = LIEUX[want ?? [0, 1, 2, 1][stage]]
    if (reduced) z = LIEUX[1]
    const gap = goal - z, v = Math.min(1.25, Math.abs(gap) * 1.3), step = Math.sign(gap) * Math.min(Math.abs(gap), v * dt)
    z += step
    if (want === null && Math.abs(gap) < 0.12) { hold += dt; if (hold > (stage === 2 ? 2.6 : 3.4)) { hold = 0; stage = (stage + 1) % 4 } } else hold = 0
    // contre la grille, il pousse, par petits coups
    drop += ((goal === LIEUX[2] && Math.abs(gap) < 0.4 ? 1 : 0) - drop) * Math.min(1, dt * 4)
    const push = reduced ? 0 : drop * Math.max(0, Math.sin(t * 3.1)) * 0.16
    snake.update((z - push) / SIZE, 0, step > 0.0005 ? 1 : -1, Math.max(0.35, Math.abs(step) / Math.max(dt, 1e-3)), t, Math.max(dt, 0.001), -0.045)
    gate!(0, cell)
    // la lumière : une nuit bleue, la lanterne
    const f = reduced ? 1 : 0.95 + Math.sin(t * 9.7) * 0.05
    LIGHTS.uMoonDir.value.set(0.5, 0.75, 0.45).normalize(); LIGHTS.uMoonCol.value.setRGB(0.4, 0.46, 0.72); LIGHTS.uAmb.value.setRGB(0.05, 0.05, 0.1)
    LIGHTS.uFillDir.value.set(0.9, 0.3, 0.5).normalize(); LIGHTS.uFillCol.value.setRGB(0.12, 0.15, 0.24)
    LIGHTS.uRim.value = 0.8; LIGHTS.uRimSun.value = 0; LIGHTS.uFogCol.value.setRGB(0.02, 0.017, 0.05); LIGHTS.uFogSunK.value = 0
    LIGHTS.uFog.value.set(sky.fogNear, sky.fogFar); LIGHTS.uFar.value = sky.far
    for (let i = 0; i < MAX_PTS; i++) LIGHTS.uPtC.value[i].w = 0
    for (let i = 0; i < 4; i++) LIGHTS.uBlob.value[i].w = 0
    ;(lamp!.userData.glow as THREE.Object3D).getWorldPosition(glow)
    setPoint(1, glow, 4.6, '#ffab55', 2.5 * f)
    sky.time = reduced ? 0 : t
    camera.updateMatrixWorld(); gr.render()
  }
  const loop = () => {
    raf = 0
    if (!gr || !on || document.hidden || reduced) return
    raf = requestAnimationFrame(loop)
    const n = performance.now(); if (n - last < 1000 / 31) return
    const dt = Math.min(1 / 12, (n - last) / 1000); last = n; draw(dt)
  }
  const wake = () => { if (gr && on && !raf && !reduced) { last = performance.now(); raf = requestAnimationFrame(loop) } }
  const free = () => {
    cancelAnimationFrame(raf); raf = 0
    scene?.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.() })
    if (gr) { gr.glyphs.dispose(); gr.bloom.dispose(); (gr.glyphs.mat.uniforms.uAtlas.value as THREE.Texture | undefined)?.dispose(); gr.composer.dispose(); gr.renderer.domElement.remove(); gr.renderer.dispose(); gr.renderer.forceContextLoss() }
    gr = null; scene = null; snake = null
  }
  let away = 0
  new IntersectionObserver(([e]) => {
    near = e.isIntersecting; clearTimeout(away)
    if (near && !gr) { try { build(); wake() } catch (x) { console.error(x); free(); host.classList.add('vide') } }
    if (!near && gr) away = window.setTimeout(() => { if (!near) free() }, 20000)
  }, { rootMargin: '70% 0px' }).observe(host)
  new IntersectionObserver(([e]) => { on = e.isIntersecting; wake() }).observe(host)
  document.addEventListener('visibilitychange', wake)
  new ResizeObserver(size).observe(host)
  addEventListener('pagehide', free)
  return api
}
