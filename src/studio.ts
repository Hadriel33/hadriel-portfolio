// Atelier du moteur v6 (dev uniquement, hors publication) : une scène de test avec le voyageur, du sol, de
// l'herbe, des rochers, un saule et deux torches. Tous les réglages du moteur se font ici, à l'œil, avec une
// référence affichable à côté. `window.studio` permet aux scripts de capture de piloter la scène.
import '@fontsource/departure-mono'
import * as THREE from 'three'
import GUI from 'lil-gui'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GlyphRenderer } from './engine/renderer'
import { LIGHTS, setPoint } from './engine/lit'
import { MATS, refreshMatTexture } from './engine/materials'
import { makeGround, makeRock, makeTree, makeTorch, Grass, Sparks, rng } from './engine/props'
import { Hero, PIECES, type Piece } from './engine/hero'

async function main() {
  await document.fonts.load('48px "Departure Mono"')
  const canvas = document.getElementById('c') as HTMLCanvasElement
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 200)
  const gr = new GlyphRenderer(canvas, scene, camera)
  const controls = new OrbitControls(camera, canvas)
  controls.target.set(0, 1, 0)
  controls.enableDamping = true

  // ---------- décor ----------
  const ground = makeGround(90, 90, 160, 0.45)
  scene.add(ground.mesh)
  const R = rng(11)
  for (let i = 0; i < 14; i++) {
    const a = R() * Math.PI * 2, d = 4 + R() * 14
    const rock = makeRock(0.4 + R() * 1.1, i + 1)
    const x = Math.cos(a) * d, z = Math.sin(a) * d
    rock.position.set(x, ground.height(x, z) - 0.1, z)
    rock.rotation.y = R() * 6
    scene.add(rock)
  }
  const trees: THREE.Group[] = []
  for (const [x, z, s] of [[-5, -6, 3], [6.5, -9, 4], [-9, 3, 5]] as const) {
    const t = makeTree(s, 5 + s * 0.3)
    t.position.set(x, ground.height(x, z) - 0.2, z)
    scene.add(t)
    trees.push(t)
  }
  const torches = [[-2.2, 1.6], [2.4, -1.2]].map(([x, z]) => {
    const t = makeTorch()
    t.group.position.set(x, ground.height(x, z), z)
    scene.add(t.group)
    return t
  })

  // couche fine : herbe, braises, lucioles
  const grass = new Grass(45000, (r) => {
    const x = (r() - 0.5) * 50, z = (r() - 0.5) * 50
    const k = 0.5 + r() * 0.5
    return { x, y: ground.height(x, z), z, h: 0.14 + r() * 0.3, tint: new THREE.Color().setRGB(0.24 * k, 0.42 * k, 0.28 * k) }
  })
  gr.overlay.add(grass.mesh)
  const sparks = new Sparks(900)
  gr.overlay.add(sparks.points)

  // ---------- le voyageur ----------
  const hero = await Hero.load('/models/voyageur.json', 0)
  hero.addTo(scene, gr.overlay)

  // ---------- réglages ----------
  const S = {
    walk: 0, turn: true, freeze: false, time: 0,
    preset: 'jeu',
    ref: 'aucune',
    moon: 0.55, amb: 0.02, torch: 2.0, fogNear: 14, fogFar: 55,
  }
  const lv = { lanterne: 1, bottes: 1, lame: 1, cape: 1, serpent: 1 } as Record<Piece, number>
  const presets: Record<string, () => void> = {
    jeu: () => { camera.position.set(0, 5.4, 6.6); controls.target.set(0, 0.9, 0); camera.fov = 32 },
    fiche: () => { camera.position.set(0.6, 1.5, 4.2); controls.target.set(0, 1.05, 0); camera.fov = 30 },
    dos: () => { camera.position.set(-1.2, 1.9, -3.8); controls.target.set(0, 1.1, 0); camera.fov = 32 },
    large: () => { camera.position.set(0, 14, 20); controls.target.set(0, 0, -2); camera.fov = 34 },
  }
  presets.jeu()
  camera.updateProjectionMatrix()

  const gui = new GUI({ title: 'Atelier' })
  const g1 = gui.addFolder('Grille de glyphes')
  g1.add(gr.p, 'cell', 6, 24, 1).name('case (px)').onChange(() => gr.regrid())
  g1.add(gr.p, 'aspect', 0.45, 1, 0.01).name('largeur/hauteur').onChange(() => gr.regrid())
  g1.add(gr.p, 'ss', 1, 3, 1).name('échantillons').onChange(() => gr.regrid())
  g1.add(gr.p, 'gain', 0.5, 6, 0.05)
  g1.add(gr.p, 'gamma', 0.3, 2, 0.05)
  g1.add(gr.p, 'boost', 0.5, 4, 0.05).name('éclat')
  g1.add(gr.p, 'fill', 0, 0.5, 0.01).name('fond de case')
  g1.add(gr.p, 'dither', 0, 2, 0.05).name('tramage')
  g1.add(gr.p, 'sat', 0, 1.5, 0.05).name('saturation')
  g1.add(gr.p, 'edge', 0, 0.2, 0.005).name('seuil contour')
  g1.add(gr.p, 'edgeK', 0, 3, 0.05).name('éclat contour')
  g1.add(gr.p, 'bloom', 0, 2, 0.05).name('lueur')
  g1.add(gr.p, 'bloomThreshold', 0, 2, 0.05).name('seuil lueur')
  const g2 = gui.addFolder('Lumière')
  g2.add(S, 'moon', 0, 1.5, 0.01).name('lune')
  g2.add(S, 'amb', 0, 0.4, 0.005).name('ambiance')
  g2.add(S, 'torch', 0, 4, 0.05).name('torches')
  g2.add(S, 'fogNear', 0, 60, 1).name('brume début')
  g2.add(S, 'fogFar', 5, 120, 1).name('brume fin')
  const g3 = gui.addFolder('Voyageur')
  g3.add(S, 'walk', 0, 1, 0.01).name('marche')
  g3.add(S, 'turn').name('tourne sur lui-même')
  for (const p of PIECES) g3.add(lv, p, 0, 1, 0.01)
  const g4 = gui.addFolder('Matières')
  MATS.forEach((m, i) => {
    if (i === 0) return
    const f = g4.addFolder(m.name).close()
    f.add(m, 'ramp').onFinishChange(() => refreshMatTexture(gr.matTex))
    f.addColor(m, 'color').onChange(() => refreshMatTexture(gr.matTex))
  })
  g4.close()
  const g5 = gui.addFolder('Vue')
  g5.add(S, 'preset', Object.keys(presets)).name('caméra').onChange((v: string) => { presets[v](); camera.updateProjectionMatrix() })
  g5.add(S, 'ref', ['aucune', 'ansenjeo-matieres.png', 'ansenjeo-sol.png', 'ansenjeo.jpg']).name('référence').onChange((v: string) => {
    const img = document.getElementById('ref') as HTMLImageElement
    img.classList.toggle('on', v !== 'aucune')
    if (v !== 'aucune') img.src = `/refs/${v}`
  })
  g5.add(S, 'freeze').name('figer le temps')

  const resize = () => { gr.setSize(innerWidth, innerHeight); gr.regrid(); sparks.px = innerHeight * gr.renderer.getPixelRatio() * 0.9 }
  addEventListener('resize', resize)
  resize()

  // ---------- boucle ----------
  const clock = new THREE.Clock()
  const fireC = [new THREE.Color(2.2, 0.9, 0.25), new THREE.Color(2.4, 1.5, 0.5), new THREE.Color(1.6, 0.45, 0.12)]
  const FIRE = '^*\'.`'
  const R2 = rng(3)
  let acc = 0
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 1 / 20)
    if (!S.freeze) S.time += dt
    const t = S.time
    LIGHTS.uMoonCol.value.setRGB(0.32, 0.38, 0.55).multiplyScalar(S.moon / 0.55)
    LIGHTS.uAmb.value.setRGB(0.8, 0.9, 1.3).multiplyScalar(S.amb)
    LIGHTS.uFog.value.set(S.fogNear, S.fogFar)
    torches.forEach((tc, i) => {
      const p = tc.flame.getWorldPosition(new THREE.Vector3())
      const fl = 0.85 + Math.sin(t * 11 + i * 3) * 0.08 + Math.sin(t * 23 + i) * 0.06
      setPoint(1 + i, p.add(new THREE.Vector3(0, 0.15, 0)), 5.5, '#ff9a3c', S.torch * fl)
      tc.flame.scale.set(1, fl * 1.1, 1)
    })
    // braises des torches et de la lanterne
    acc += dt
    while (acc > 1 / 90) {
      acc -= 1 / 90
      for (const tc of torches) {
        const p = tc.flame.getWorldPosition(new THREE.Vector3())
        sparks.emit(p.x + (R2() - 0.5) * 0.15, p.y + 0.1, p.z + (R2() - 0.5) * 0.15, (R2() - 0.5) * 0.25, 0.7 + R2() * 0.9, (R2() - 0.5) * 0.25, 0.6 + R2() * 0.9, FIRE[Math.floor(R2() * FIRE.length)], fireC[Math.floor(R2() * 3)], 0.16 + R2() * 0.12)
      }
      if (R2() < 0.25) {
        const x = (R2() - 0.5) * 24, z = (R2() - 0.5) * 24
        sparks.emit(x, ground.height(x, z) + 0.3 + R2() * 1.2, z, (R2() - 0.5) * 0.2, 0.05, (R2() - 0.5) * 0.2, 3 + R2() * 3, R2() < 0.5 ? '.' : '*', new THREE.Color(0.9, 1.4, 0.45), 0.14)
      }
    }
    sparks.tick(dt)
    // voyageur
    hero.walk = S.walk
    for (const p of PIECES) if (hero.level[p] !== lv[p]) hero.equip(p, lv[p])
    if (S.turn) hero.root.rotation.y = t * 0.35
    hero.update(S.freeze ? 0 : dt)
    grass.mat.uniforms.uPush.value.copy(hero.root.position)
    grass.update(t)
    controls.update()
    gr.render()
    requestAnimationFrame(frame)
  }
  frame()

  ;(window as any).studio = { S, lv, presets, hero, gr, camera, controls, gui, refresh: () => refreshMatTexture(gr.matTex) }
}
main()
