// La fin du voyage, dans la section Contact : le voyageur est revenu au feu de camp. Il est assis sur une pierre, le
// buste droit, l'avant-bras gauche posé sur le genou, la main droite sur le pommeau de sa lame plantée à côté de lui,
// et regarde le feu ; il porte bottes, baudrier et cape à
// l'emblème, la lanterne est posée à côté de lui, le serpent est enroulé près des pierres, les étincelles montent dans
// la nuit. Il est parti du feu, il y revient.
// Une petite scène à part, rendue par le même moteur de glyphes que le voyage et la fiche du CV (cvhero.ts), avec sa
// propre lumière (celle du feu). Elle ne se dessine que lorsqu'elle est à l'écran, se libère quand on s'en éloigne.
// Le modèle n'a pas d'animation assise : la pose est posée os par os sur le repos du modèle, avec une respiration lente.
import * as THREE from 'three'
import { GlyphRenderer, type SkyParams } from './engine/renderer'
import { LIGHTS, setPoint, lit, MAX_PTS } from './engine/lit'
import { makeRock, makeGround, Sparks, Grass, rng, logoGeometry } from './engine/props'
import { Hero, Cloth, PIECES } from './engine/hero'
import { canRender3D } from './journey'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const C = (h: string) => new THREE.Color(h)

// la disposition du camp (mètres) : le feu au centre, le voyageur à droite (il regarde vers la gauche, vers les liens
// du contact sur grand écran), le serpent enroulé entre le feu et lui
const FIRE = V(0, 0, 0)
const SEAT = V(0.74, 0, -0.16)
const FACE = new THREE.Vector3().subVectors(FIRE, SEAT).setY(0).add(V(0, 0, 0.24)).normalize() // de trois quarts vers nous : la pose assise se lit, le feu éclaire sa face
const SNAKE = V(0.34, 0, 0.54)

/** Le serpent couché au sol, en S, la tête levée. */
function groundSnake() {
  const pts: THREE.Vector3[] = []
  // il ondule à plat sur le sol (un S se lit « serpent » du premier coup, un tas enroulé se lisait comme un fruit),
  // puis le cou se dresse et la tête regarde le feu
  const N = 44
  for (let i = 0; i <= N; i++) {
    const t = i / N
    pts.push(V(-0.42 + t * 0.56, 0.028, Math.sin(t * Math.PI * 3.2 + 0.4) * (0.12 - t * 0.045)))
  }
  const e = pts[pts.length - 1]
  pts.push(V(e.x + 0.035, 0.05, 0), V(e.x + 0.03, 0.12, 0), V(e.x + 0.02, 0.185, 0), V(e.x + 0.06, 0.225, 0), V(e.x + 0.115, 0.225, 0))
  const curve = new THREE.CatmullRomCurve3(pts)
  const SEG = 260, RAD = 8
  const g = new THREE.TubeGeometry(curve, SEG, 0.03, RAD, false)
  const p = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG, c = curve.getPoint(t)
    const k = t < 0.16 ? 0.2 + t * 5 : t > 0.86 ? 0.78 : 1 // queue fine, cou un peu plus mince
    for (let j = 0; j <= RAD; j++) {
      const idx = i * (RAD + 1) + j
      if (idx >= p.count) continue
      const v = V(p.getX(idx), p.getY(idx), p.getZ(idx)).sub(c).multiplyScalar(k)
      p.setXYZ(idx, c.x + v.x, c.y + v.y, c.z + v.z)
    }
  }
  g.computeVertexNormals()
  const grp = new THREE.Group()
  grp.add(new THREE.Mesh(g, lit('écailles', { grain: 0.5, grainScale: 40 })))
  const neck = new THREE.Group()
  const h0 = curve.getPoint(1), h1 = curve.getPoint(0.97)
  neck.position.copy(h0)
  const dir = h0.clone().sub(h1).normalize()
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), lit('écailles', { grain: 0.3, grainScale: 40 }))
  head.scale.set(0.9, 0.6, 1.5)
  head.position.copy(dir.clone().multiplyScalar(0.035))
  head.lookAt(h0.clone().add(V(1, 0, 0))) // la tête à l'horizontale
  neck.add(head)
  grp.add(neck)
  grp.userData.neck = neck
  return grp
}

export function initCampfire(sec: HTMLElement) {
  const found = sec.querySelector<HTMLElement>('.cf')
  // sans WebGL 2 : pas de scène, la section garde sa mise en page d'une colonne, rien de cassé
  if (!found || !canRender3D()) { found?.remove(); return }
  const host: HTMLElement = found
  sec.classList.add('has-fire')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const lite = innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4

  let gr: GlyphRenderer | null = null
  let canvas: HTMLCanvasElement | null = null
  let scene: THREE.Scene | null = null
  let hero: Hero | null = null
  let snake: THREE.Group | null = null
  let sparks: Sparks | null = null
  let grass: Grass | null = null
  let building: Promise<void> | null = null
  let pending: GlyphRenderer | null = null // le moteur d'une construction en cours (à libérer si elle échoue)
  let ro: ResizeObserver | null = null
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80)
  let near = false, onScreen = false, raf = 0, dropT = 0
  let t = 0, acc = 0, slow = 0, level = 0, lastDraw = 0
  const clock = new THREE.Clock()

  // le ciel de la fin : la nuit pleine, presque la couleur de la page en haut (le cadre se fond dans la section),
  // un peu de lumière sur l'horizon, des étoiles ; ni couchant ni lune
  const sky: SkyParams = {
    zenith: C('#0b0a1a'), upper: C('#0b0a1a'), low: C('#110f27'), ember: C('#120f28'), glow: C('#000000'),
    shadow: C('#0e0c22'), belt: C('#100e25'), ground: C('#0b0a1a'),
    sunDir: V(0.2, -0.3, -1).normalize(), moonDir: V(0, -1, 0), silhouette: C('#0b0a1a'),
    backdrop: 1, glyphs: 1.1, clouds: 0.25, stars: 3.2, fogNear: 7, fogFar: 17, far: 40, time: 0,
  }

  function lights(flick: number) {
    LIGHTS.uMoonDir.value.set(-0.45, 0.75, -0.5).normalize()
    LIGHTS.uMoonCol.value.setRGB(0.1, 0.13, 0.26)
    LIGHTS.uAmb.value.setRGB(0.018, 0.018, 0.04)
    LIGHTS.uFillDir.value.set(0.2, 0.45, 1).normalize()
    LIGHTS.uFillCol.value.setRGB(0.03, 0.04, 0.09)
    LIGHTS.uRim.value = 0.6
    LIGHTS.uRimSun.value = 0
    LIGHTS.uFogCol.value.setRGB(0.012, 0.01, 0.03)
    LIGHTS.uFogSunK.value = 0
    LIGHTS.uFog.value.set(sky.fogNear, sky.fogFar)
    LIGHTS.uFar.value = sky.far
    for (let i = 1; i < MAX_PTS; i++) LIGHTS.uPtC.value[i].w = 0
    for (let i = 1; i < 4; i++) LIGHTS.uBlob.value[i].w = 0
    // le feu : la lumière principale, chaude, qui vacille
    setPoint(1, V(FIRE.x, 0.4, FIRE.z), 3.4, '#ff9446', 2.7 * flick)
  }

  // ---------- la pose assise ----------
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), v1 = V(), v2 = V()
  /** tourne l'os pour que son axe (+y, vers l'os enfant) pointe dans la direction `local` (repère du voyageur) */
  function aim(name: string, local: THREE.Vector3) {
    const b = hero!.bones[name]
    if (!b) return
    b.getWorldQuaternion(q1)
    v1.set(0, 1, 0).applyQuaternion(q1)
    v2.copy(local).normalize().applyQuaternion(hero!.root.quaternion)
    q2.setFromUnitVectors(v1, v2).multiply(q1)
    b.parent!.getWorldQuaternion(q3)
    b.quaternion.copy(q3.invert().multiply(q2))
    b.updateMatrixWorld(true)
  }
  let breath = 0
  // Chaque membre a sa place et se détache du corps (lisible en glyphes) : les genoux écartés, l'avant-bras gauche
  // (de notre côté) posé sur le genou, la main pendante ; le bras droit tendu vers le pommeau de la lame, plantée à sa
  // droite. Le buste reste presque droit : la tête et la capuche se découpent sur la nuit, au-dessus du feu.
  function pose() {
    const h = hero!
    h.root.updateMatrixWorld(true)
    const b = Math.sin(breath) // la respiration : le buste se soulève et se penche à peine
    const lean = 0.26 + b * 0.025
    aim('hips', V(0, 1, -0.1))
    aim('spine001', V(0, 1, lean * 0.4))
    aim('spine002', V(0, 1, lean * 0.8))
    aim('spine003', V(0, 1, lean * 0.95 - b * 0.02))
    aim('neck', V(0, 1, 0.32))
    aim('head', V(-0.05, 1, 0.42 + b * 0.02)) // il regarde le feu, devant lui
    // jambe gauche (de notre côté) : le genou ouvert vers nous ; jambe droite : le pied plus en avant
    aim('thighL', V(0.38, 0.12, 1))
    aim('shinL', V(0.06, -1, 0.08))
    aim('footL', V(0.12, -0.45, 1))
    aim('thighR', V(-0.2, 0.06, 1))
    aim('shinR', V(-0.08, -1, 0.3))
    aim('footR', V(-0.08, -0.45, 1))
    // bras gauche : l'avant-bras sur la cuisse, la main pend au-delà du genou
    aim('upper_armL', V(0.32, -0.8, 0.5 + b * 0.02))
    aim('forearmL', V(0.08, -0.32, 1))
    aim('handL', V(0.02, -0.9, 0.45))
    // bras droit : tendu vers le pommeau, devant sa hanche droite
    aim('upper_armR', V(-0.3, -0.72, 0.62))
    aim('forearmR', V(-0.05, -0.15, 1))
    aim('handR', V(0, -0.45, 1))
  }

  async function build() {
    const cv = document.createElement('canvas')
    cv.className = 'cf-cv'
    const sc = new THREE.Scene()
    const g = new GlyphRenderer(cv, sc, camera, { cell: 6, ss: 1, bloom: 0.55, bloomRadius: 0.55, bloomThreshold: 0.82, fill: 0.08, bg: C('#0b0a1a'), sky })
    pending = g
    g.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    const sp = new Sparks(lite ? 360 : 640)
    g.overlay.add(sp.points)

    // le sol : une clairière presque plate, qui ondule un peu au loin et se perd dans la nuit
    const ground = makeGround(44, 44, lite ? 70 : 110, 0.35)
    {
      const p = ground.mesh.geometry.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < p.count; i++) {
        const d = Math.hypot(p.getX(i), p.getZ(i))
        p.setY(i, p.getY(i) * THREE.MathUtils.smoothstep(d, 2.5, 9) - 0.01)
      }
      ground.mesh.geometry.computeVertexNormals()
    }
    sc.add(ground.mesh)
    // l'herbe autour de la clairière, en traits fins
    const R = rng(11)
    const gs = new Grass(lite ? 300 : 520, (r) => {
      // des touffes de joncs, serrées, et du sol nu entre elles (comme au bord de la chaussée)
      const q = Math.floor(r() * 26), a = q * 2.399, d = 2.3 + ((q * 7) % 13) * 0.45, b = r() * 6.283, e = r() * 0.2
      const x = Math.cos(a) * d + Math.cos(b) * e, z = Math.sin(a) * d - 1.2 + Math.sin(b) * e
      if (z > 2.2) return null // rien entre nous et le feu
      return { x, y: 0, z, h: 0.3 + r() * 0.45, tint: new THREE.Color().setHSL(0.27 + r() * 0.08, 0.35, 0.22 + r() * 0.16) }
    }, 7)
    gs.mat.uniforms.uWind.value = 0.08
    g.overlay.add(gs.mesh) // couche fine, par-dessus les glyphes (comme au voyage)
    // le feu : un cercle de pierres, trois bûches croisées, un cœur de braise ; les flammes sont des glyphes qui montent
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + R() * 0.2
      const st = makeRock(0.13 + R() * 0.05, 40 + i)
      st.position.set(FIRE.x + Math.cos(a) * 0.4, 0.03, FIRE.z + Math.sin(a) * 0.4)
      sc.add(st)
    }
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.62, 7), lit('bois', { grain: 0.5, grainScale: 18 }))
      log.rotation.set(Math.PI / 2 - 0.38, (i / 3) * Math.PI * 2 + 0.3, 0, 'YXZ')
      log.position.set(FIRE.x, 0.11, FIRE.z)
      sc.add(log)
    }
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 9), lit('flamme', { emitBoost: 1.1 }))
    core.position.set(FIRE.x, 0.16, FIRE.z)
    sc.add(core)

    // le voyageur, toutes ses pièces : le serpent quitte son bras (il est enroulé près du feu, un seul serpent)
    const h = await Hero.load(new URL('./models/voyageur.json', document.baseURI).href, 0)
    // une cape plus courte : assis, la longue cape du voyage traînerait sous le sol
    const cloth = new Cloth(0.56, 0.74, 'manteau', 0.3)
    cloth.mesh.add(h.emblem)
    h.cloth = cloth
    h.pieces.cape = [cloth.mesh]
    h.rimify(cloth.mesh)
    h.addTo(sc, g.overlay)
    for (const p of PIECES) h.equip(p, p === 'serpent' ? 0 : 1)
    logoGeometry(0.22, 0.02, 56).then((lg) => { if (lg && hero === h) h.emblem.geometry = lg })
    h.walk = 0
    h.root.position.copy(SEAT)
    h.root.rotation.y = Math.atan2(FACE.x, FACE.z)
    // la pose : le repos figé (pas de marche, pas de torche), puis la pose assise par-dessus, à chaque image
    h.mixer.timeScale = 0
    const mu = h.mixer.update.bind(h.mixer)
    h.mixer.update = (d: number) => {
      h.actions.idle.setEffectiveWeight(1); h.actions.walk.setEffectiveWeight(0)
      h.actions.armIdle.setEffectiveWeight(1); h.actions.armWalk.setEffectiveWeight(0); h.actions.armTorch.setEffectiveWeight(0)
      mu(d)
      pose()
      return h.mixer
    }
    hero = h
    // assis : on descend le voyageur pour que ses pieds touchent le sol, puis on glisse la bûche sous lui
    h.root.position.y = 0
    h.mixer.update(0)
    const ankle = h.bones['footL'].getWorldPosition(V()).y
    h.root.position.y = 0.075 - ankle
    h.mixer.update(0)
    const hips = h.bones['hips'].getWorldPosition(V())
    const side = V(FACE.z, 0, -FACE.x) // sa gauche, de notre côté
    // il s'assoit sur une pierre plate (grise : elle ne se confond pas avec ses jambes)
    const seat = makeRock(0.3, 17)
    seat.scale.set(1.05, 1, 0.9)
    seat.position.set(hips.x - FACE.x * 0.04, hips.y - 0.12 - 0.3 * 0.72 * 1.1, hips.z - FACE.z * 0.04)
    seat.rotation.y = 0.7
    sc.add(seat)
    // la lame : assis, il l'a plantée dans le sol devant lui (le baudrier reste sur lui) ; sa garde se découpe sur les
    // flammes
    {
      const bl = h.pieces.lame[0]
      sc.attach(bl)
      // sa main droite repose sur le pommeau
      const hand = h.bones['handR'].getWorldPosition(V()).addScaledVector(FACE, 0.03)
      bl.quaternion.setFromAxisAngle(V(0, 0, 1), Math.PI).premultiply(new THREE.Quaternion().setFromAxisAngle(side, 0.1))
      bl.rotateY(0.6)
      bl.position.copy(hand).addScaledVector(FACE, 0.06).add(V(0, -0.27, 0))
    }
    // la cape se pose : quelques pas de simulation avant la première image
    for (let i = 0; i < 90; i++) h.update(1 / 60)

    // le serpent, enroulé au bord des pierres du feu, la tête levée vers son compagnon
    const sn = groundSnake()
    sn.position.copy(SNAKE)
    sn.rotation.y = 0.35 // il regarde le voyageur, de profil pour nous
    sc.add(sn)
    snake = sn

    canvas = cv; scene = sc; gr = g; sparks = sp; grass = gs
    pending = null
    host.appendChild(cv)
    ro = new ResizeObserver(resize)
    ro.observe(host)
    resize()
    // mouvement réduit : une image fixe, avec des flammes déjà nées
    if (reduced) { for (let i = 0; i < 80; i++) { emit(1 / 60); sp.tick(1 / 60) } draw(0) }
    requestAnimationFrame(() => cv.classList.add('on'))
  }

  function resize() {
    if (!gr || !canvas) return
    const r = host.getBoundingClientRect()
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height))
    gr.p.cell = w < 420 ? 5 : 6
    gr.setSize(w, h)
    gr.regrid()
    sparks!.px = h * gr.renderer.getPixelRatio() * 0.9
    // le cadrage : tout le camp tient dans l'image, le voyageur et le feu dans le bas, le ciel au-dessus
    const a = w / h
    const vf = THREE.MathUtils.degToRad(camera.fov) / 2
    const hf = Math.atan(Math.tan(vf) * a)
    const dist = Math.max(0.9 / Math.tan(hf), 0.92 / Math.tan(vf))
    const dir = V(0.1, 0.1, 1).normalize() // assez bas : la tête et la capuche se découpent sur la nuit
    const look = V(0.38, a > 1.15 ? 0.5 : 0.56, 0)
    camera.position.copy(look).addScaledVector(dir, dist)
    camera.lookAt(look)
    camera.updateProjectionMatrix()
    if (reduced) draw(0)
  }

  const fireC = [new THREE.Color(2.2, 0.9, 0.25), new THREE.Color(2.4, 1.5, 0.5), new THREE.Color(1.6, 0.45, 0.12)]
  function emit(dt: number, k = 1) {
    const sp = sparks!
    acc += dt
    while (acc > 1 / 60) {
      acc -= 1 / 60
      // les flammes : des langues de glyphes serrées à la base, qui montent en s'effilant
      for (let i = 0; i < 3 * k; i++) {
        const a = Math.random() * Math.PI * 2, r = Math.random() * 0.2
        sp.emit(FIRE.x + Math.cos(a) * r, 0.12, FIRE.z + Math.sin(a) * r, -Math.cos(a) * r * 0.7, 0.75 + Math.random() * 0.55, -Math.sin(a) * r * 0.7,
          0.3 + Math.random() * 0.3, '^*\'/|'[Math.floor(Math.random() * 5)], fireC[Math.floor(Math.random() * 3)], 0.17 + Math.random() * 0.09)
      }
      // les étincelles : elles montent haut, dérivent avec l'air chaud et s'éteignent dans la nuit
      if (Math.random() < 0.45 * k) {
        sp.emit(FIRE.x + (Math.random() - 0.5) * 0.2, 0.4, FIRE.z + (Math.random() - 0.5) * 0.2, (Math.random() - 0.35) * 0.3, 0.55 + Math.random() * 0.75, (Math.random() - 0.5) * 0.2,
          1.1 + Math.random() * 1.6, "*'.`"[Math.floor(Math.random() * 4)], fireC[Math.floor(Math.random() * 3)], 0.1 + Math.random() * 0.07)
      }
    }
  }

  function draw(dt: number) {
    if (!gr || !hero) return
    t += dt
    const flick = reduced ? 1 : 0.86 + Math.sin(t * 11.3) * 0.06 + Math.sin(t * 6.7 + 1) * 0.06 + Math.sin(t * 23.1) * 0.03
    lights(flick)
    sky.time = reduced ? 0 : t
    breath = reduced ? 0 : t * ((Math.PI * 2) / 4.6) // une respiration toutes les 4,6 s
    // le contre-jour : la nuit froide derrière lui dessine son contour (capuche, épaules, genoux), le feu chauffe sa face
    hero.rim.uHRim.value = 1.5
    hero.rim.uHRimCol.value.setRGB(0.42, 0.52, 1.0)
    hero.rim.uHRimDir.value.set(-0.15, 0.65, -0.75).normalize()
    hero.update(reduced ? 0 : dt, V(0.08, 0.04, -0.12))
    // la lanterne est posée à côté de lui, d'aplomb, encore allumée (hero.update la remet dans sa main à chaque image)
    const L = hero.pieces.lanterne[0], par = L.parent!
    const left = V(FACE.z, 0, -FACE.x) // sa gauche : de notre côté
    const spot = SEAT.clone().addScaledVector(left, 0.44).addScaledVector(FACE, 0.14).setY(0.1)
    L.position.copy(par.worldToLocal(spot))
    L.quaternion.copy(par.getWorldQuaternion(q3).invert())
    L.updateMatrixWorld(true)
    ;(L.userData.glow as THREE.Object3D).getWorldPosition(hero.lanternLight)
    setPoint(0, hero.lanternLight, 2.6, '#ffb35c', 1.35 * (reduced ? 1 : 0.94 + Math.sin(t * 9.1) * 0.06)) // elle éclaire ses jambes par en bas, de notre côté
    // un seul serpent à l'écran : si le portrait du CV (le serpent sur son épaule) est encore visible, il attend
    const emb = document.querySelector('.cvs-emb')
    const er = emb?.getBoundingClientRect()
    const twin = !!er && er.bottom > 0 && er.top < innerHeight && er.height > 0
    snake!.visible = !twin
    host.toggleAttribute('data-snake', !twin)
    if (!reduced) {
      const neck = snake!.userData.neck as THREE.Object3D
      neck.rotation.set(Math.sin(t * 0.9) * 0.08, Math.sin(t * 0.6) * 0.22, 0)
      emit(dt)
      sparks!.tick(dt)
      grass!.update(t)
    }
    camera.updateMatrixWorld()
    gr.render()
  }

  function loop() {
    raf = requestAnimationFrame(loop)
    if (!gr || !onScreen || document.hidden || reduced) { cancelAnimationFrame(raf); raf = 0; return }
    // un feu de camp n'a pas besoin de 60 images par seconde : 30 suffisent, la moitié du travail pour la carte graphique
    const now = performance.now()
    if (now - lastDraw < 1000 / 31) return
    lastDraw = now
    const raw = clock.getDelta()
    const dt = Math.min(raw, 1 / 12)
    // qualité adaptative : si les images traînent, on allège (échantillons, puis densité de pixels)
    if (t > 2 && level < 2) {
      slow = raw > 1 / 22 ? slow + 1 : Math.max(0, slow - 1)
      if (slow > 40) { slow = 0; level++; if (level === 1) { gr.p.ss = 1; gr.regrid() } else { gr.renderer.setPixelRatio(1); resize() } }
    }
    draw(dt)
  }
  const start = () => {
    if (!gr || !onScreen || document.hidden || raf || reduced) return
    clock.getDelta()
    loop()
  }

  function dispose() {
    cancelAnimationFrame(raf); raf = 0
    // une construction qui a échoué après la création du moteur : son contexte WebGL est rendu aussi
    if (pending) { pending.renderer.dispose(); pending.renderer.forceContextLoss(); pending = null }
    ro?.disconnect(); ro = null
    scene?.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      const mat = m.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose()
    })
    gr?.overlay.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose() })
    gr?.glyphs.dispose()
    gr?.bloom.dispose()
    ;(gr?.glyphs.mat.uniforms.uAtlas.value as THREE.Texture | undefined)?.dispose()
    gr?.composer.dispose()
    gr?.renderer.dispose()
    gr?.renderer.forceContextLoss()
    canvas?.remove()
    hero?.mixer.stopAllAction()
    gr = null; scene = null; hero = null; snake = null; sparks = null; grass = null; canvas = null; building = null
    host.removeAttribute('data-snake')
  }

  // on prépare la scène un peu avant qu'elle n'arrive, on la dessine seulement à l'écran, et on la libère (contexte
  // WebGL compris) quand on est loin d'elle depuis un moment
  new IntersectionObserver(([en]) => {
    near = en.isIntersecting
    clearTimeout(dropT)
    if (near && !gr && !building) building = build().then(start).catch((e) => { console.error(e); dispose(); host.remove(); sec.classList.remove('has-fire') })
    if (!near && gr) dropT = window.setTimeout(() => { if (!near) dispose() }, 20000)
  }, { rootMargin: '80% 0px' }).observe(host)
  new IntersectionObserver(([en]) => {
    onScreen = en.isIntersecting
    start()
  }).observe(host)
  document.addEventListener('visibilitychange', start)
  addEventListener('pagehide', dispose)
}
