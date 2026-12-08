// Hero : un omamori (talisman) en 3D, rendu en glyphes ASCII.
// Au scroll il se démonte en couches : chaque couche = une compétence.
// Sous le curseur, une loupe révèle le rendu "réel" de la scène.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { LAYERS } from './content'

const RAMP = ' .·:-=+*01x#%@'

function glyphAtlas(cell = 48) {
  const c = document.createElement('canvas')
  c.width = cell * RAMP.length
  c.height = cell
  const g = c.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#fff'
  g.font = `700 ${cell * 0.8}px "JetBrains Mono", ui-monospace, monospace`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (let i = 0; i < RAMP.length; i++) g.fillText(RAMP[i], i * cell + cell / 2, cell * 0.54)
  const t = new THREE.CanvasTexture(c)
  t.minFilter = THREE.LinearFilter
  t.magFilter = THREE.LinearFilter
  return t
}

function faceTexture(bg: string, ink: string) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 384
  const g = c.getContext('2d')!
  g.fillStyle = bg
  g.fillRect(0, 0, 256, 384)
  g.strokeStyle = ink
  g.lineWidth = 6
  g.strokeRect(22, 22, 212, 340)
  g.fillStyle = ink
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '900 150px Archivo, sans-serif'
  g.fillText('H', 128, 128)
  g.fillText('D', 128, 262)
  g.fillRect(60, 196, 136, 6)
  g.font = '600 18px "JetBrains Mono", monospace'
  g.fillText('HD-26 · 0/1', 128, 336)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`
const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tLow;   // scène basse résolution (1 texel = 1 cellule)
uniform sampler2D tFull;  // scène pleine résolution (loupe)
uniform sampler2D tAtlas;
uniform vec2 uGrid;       // colonnes, lignes
uniform vec2 uRes;
uniform vec2 uMouse;      // px, origine en bas à gauche
uniform float uLens;      // rayon px
uniform float uCount;
uniform vec3 uBg;
uniform float uTime;
void main(){
  vec2 cell = floor(vUv * uGrid);
  vec2 local = fract(vUv * uGrid);
  vec4 s = texture2D(tLow, (cell + .5) / uGrid);
  float l = dot(s.rgb, vec3(.299,.587,.114));
  float a = s.a;
  // scintillement léger des 0/1
  float n = fract(sin(dot(cell, vec2(12.9898,78.233)) + floor(uTime*3.)) * 43758.5453);
  float idx = floor(clamp(pow(l, .8) * (uCount - 1.) + (n - .5) * .9, 0., uCount - 1.));
  idx = a < .02 ? 0. : max(idx, 1.);
  float m = texture2D(tAtlas, vec2((idx + local.x) / uCount, local.y)).r;
  vec3 tint = mix(s.rgb, vec3(1.), .22) * 1.7;
  vec3 col = mix(uBg, tint, m);
  // loupe
  vec2 p = gl_FragCoord.xy;
  float d = length(p - uMouse);
  float k = smoothstep(uLens, uLens - 2., d);
  vec3 real = mix(uBg, texture2D(tFull, vUv).rgb, texture2D(tFull, vUv).a);
  col = mix(col, real, k);
  float ring = smoothstep(1.5, 0., abs(d - uLens)) * step(1., uLens);
  col = mix(col, vec3(1.), ring * .8);
  gl_FragColor = vec4(col, 1.);
}`

export function initHero(host: HTMLElement, hud: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  host.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
  camera.position.set(0, 0, 9)

  scene.add(new THREE.AmbientLight(0xffffff, 0.7))
  const key = new THREE.DirectionalLight(0xffffff, 3.2)
  key.position.set(3, 4, 5)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0xff4fd8, 1.4)
  rim.position.set(-4, -2, -3)
  scene.add(rim)

  // ---------- l'objet ----------
  const charm = new THREE.Group()
  scene.add(charm)
  const W = 1.7, H = 2.5, T = 0.09
  const plate = new RoundedBoxGeometry(W, H, T, 4, 0.12)
  const layers: THREE.Group[] = []

  LAYERS.forEach((L, i) => {
    const g = new THREE.Group()
    const mat = new THREE.MeshStandardMaterial({ color: L.color, roughness: 0.55, metalness: 0.1, emissive: L.color, emissiveIntensity: i === 0 ? 0.05 : 0.35 })
    if (i === 0) {
      const tex = faceTexture(L.color, '#1a1220')
      const mats = [mat, mat, mat, mat, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }), mat]
      g.add(new THREE.Mesh(plate, mats))
    } else {
      const frame = new THREE.Mesh(plate, mat)
      frame.scale.set(1, 1, 0.6)
      g.add(frame)
      g.add(detail(L.id, L.accent))
    }
    g.userData.z0 = (LAYERS.length / 2 - i) * (T + 0.012)
    g.position.z = g.userData.z0
    charm.add(g)
    layers.push(g)
  })

  // cordon + nœud
  const cordMat = new THREE.MeshStandardMaterial({ color: '#ff2bd6', roughness: 0.4 })
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, H / 2 - 0.05, 0),
    new THREE.Vector3(-0.35, H / 2 + 0.55, 0.05),
    new THREE.Vector3(0, H / 2 + 1.1, 0),
    new THREE.Vector3(0.35, H / 2 + 0.55, -0.05),
    new THREE.Vector3(0, H / 2 - 0.05, 0),
  ], true)
  const cord = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.045, 10, true), cordMat)
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.16, 0.05, 80, 10, 2, 3), cordMat)
  knot.position.set(0, H / 2 + 0.05, 0.1)
  charm.add(cord, knot)

  // ---------- post-process ASCII ----------
  const low = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  const full = new THREE.WebGLRenderTarget(1, 1)
  low.texture.colorSpace = full.texture.colorSpace = THREE.SRGBColorSpace
  const uni = {
    tLow: { value: low.texture }, tFull: { value: full.texture }, tAtlas: { value: glyphAtlas() },
    uGrid: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2() },
    uMouse: { value: new THREE.Vector2(-999, -999) }, uLens: { value: 0 },
    uCount: { value: RAMP.length }, uBg: { value: new THREE.Color('#0b0a0f') }, uTime: { value: 0 },
  }
  // les polices arrivent après le premier rendu : on redessine les textures
  const faceMat = (layers[0].children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial[]
  Promise.all([
    document.fonts.load('900 150px Archivo', 'HD'),
    document.fonts.load('700 38px "JetBrains Mono"', RAMP),
  ]).then(() => {
    faceMat[4].map = faceTexture(LAYERS[0].color, '#1a1220')
    faceMat[4].needsUpdate = true
    uni.tAtlas.value = glyphAtlas()
  }).catch(() => {})

  const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uni }))
  const postScene = new THREE.Scene()
  postScene.add(post)
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  scene.background = null

  // ---------- HUD (étiquettes à filets) ----------
  hud.innerHTML = LAYERS.map((L, i) => `
    <div class="tag" data-i="${i}">
      <svg class="lead"><line x1="0" y1="0" x2="0" y2="0"/></svg>
      <div class="tag-box"><b style="background:${L.color}"></b><span>${L.label}</span><small>${L.stat}</small></div>
    </div>`).join('')
  const tags = [...hud.querySelectorAll<HTMLElement>('.tag')]
  const readout = document.getElementById('readout')

  let w = 0, h = 0, cellPx = 11
  function resize() {
    w = host.clientWidth
    h = host.clientHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.position.z = w < 700 ? 12 : 8.4
    camera.updateProjectionMatrix()
    cellPx = w < 700 ? 9 : 12
    const cols = Math.floor(w / cellPx), rows = Math.floor(h / (cellPx * 1.25))
    low.setSize(cols, rows)
    const pr = renderer.getPixelRatio()
    full.setSize(w * pr, h * pr)
    uni.uGrid.value.set(cols, rows)
    uni.uRes.value.set(w * pr, h * pr)
  }
  const ro = new ResizeObserver(resize)
  ro.observe(host)
  resize()

  // ---------- interactions ----------
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, inside: false }
  let lensTarget = 0
  host.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect()
    mouse.tx = ((e.clientX - r.left) / r.width) * 2 - 1
    mouse.ty = ((e.clientY - r.top) / r.height) * 2 - 1
    const pr = renderer.getPixelRatio()
    uni.uMouse.value.set((e.clientX - r.left) * pr, (r.height - (e.clientY - r.top)) * pr)
    lensTarget = (e.pointerType === 'mouse' ? 110 : 80) * pr
  })
  host.addEventListener('pointerleave', () => (lensTarget = 0))

  let progress = 0 // 0..1 fourni par le scroll
  let visible = true
  const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting))
  io.observe(host)

  const v = new THREE.Vector3()
  const clock = new THREE.Clock()
  const ease = (t: number) => t * t * (3 - 2 * t)
  const seg = (a: number, b: number) => Math.min(1, Math.max(0, (progress - a) / (b - a)))

  function frame() {
    requestAnimationFrame(frame)
    if (!visible) return
    const t = clock.getElapsedTime()
    uni.uTime.value = reduced ? 0 : t
    mouse.x += (mouse.tx - mouse.x) * 0.06
    mouse.y += (mouse.ty - mouse.y) * 0.06
    uni.uLens.value += (lensTarget - uni.uLens.value) * 0.15

    const turn = ease(seg(0, 0.25))
    const open = ease(seg(0.12, 0.7))
    const spin = reduced ? 0 : Math.sin(t * 0.4) * 0.12
    charm.rotation.y = -0.35 + turn * -0.75 + mouse.x * 0.3 + spin
    charm.rotation.x = 0.08 + turn * 0.18 + mouse.y * 0.2
    charm.rotation.z = turn * 0.08
    charm.position.y = (reduced ? 0 : Math.sin(t * 0.9) * 0.05) - turn * 0.25 - (w < 700 ? 0.3 : 0)
    charm.position.x = w > 900 ? 1.15 - open * 0.55 : 0
    const gap = w < 700 ? 0.34 : 0.5
    layers.forEach((g, i) => {
      const c = i - (layers.length - 1) / 2
      g.position.z = g.userData.z0 - c * open * gap * 2
      g.position.x = c * open * 0.1
      g.position.y = -c * open * 0.12
      const d = g.children[1]
      if (d && !reduced) d.rotation.z = d.userData.spin ? t * d.userData.spin : d.rotation.z
    })
    cord.visible = knot.visible = open < 0.98

    renderer.setRenderTarget(low)
    renderer.render(scene, camera)
    renderer.setRenderTarget(full)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(postScene, postCam)

    // étiquettes
    tags.forEach((el, i) => {
      const reveal = seg(0.2 + i * 0.06, 0.32 + i * 0.06)
      el.style.opacity = String(reveal)
      if (reveal <= 0) return
      layers[i].getWorldPosition(v)
      v.x += W * 0.48
      v.y += H * 0.38 - i * 0.04
      v.project(camera)
      const px = (v.x * 0.5 + 0.5) * w, py = (-v.y * 0.5 + 0.5) * h
      const side = w < 700 ? Math.min(w - 150, px + 30) : w * 0.66 + (i % 2) * 34
      const ty = w < 700 ? h * 0.3 + i * (h * 0.5 / LAYERS.length) : h * 0.13 + i * (h * 0.74 / LAYERS.length)
      el.style.transform = `translate(${side}px, ${ty}px)`
      const line = el.querySelector('line')!
      line.setAttribute('x1', String(px - side))
      line.setAttribute('y1', String(py - ty))
      line.setAttribute('x2', '0')
      line.setAttribute('y2', '10')
    })
    if (readout) readout.textContent = `θ ${(charm.rotation.y * 57.3).toFixed(1)}°  ·  écart ${(open * 100).toFixed(0)} %  ·  couches ${LAYERS.length}`
  }
  frame()

  return { setProgress: (p: number) => (progress = p) }
}

// Détail propre à chaque couche (lisible même en glyphes)
function detail(id: string, accent: string) {
  const m = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.45, metalness: 0.15, emissive: accent, emissiveIntensity: 0.3 })
  const g = new THREE.Group()
  g.position.z = 0.06
  if (id === 'data') {
    ;[0.5, 0.9, 0.7, 1.4, 1.1, 1.8].forEach((hh, i) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, hh, 0.08), m)
      b.position.set(-0.55 + i * 0.22, -0.9 + hh / 2, 0)
      g.add(b)
    })
  } else if (id === 'ux') {
    const scr = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.8, 0.06, 3, 0.1), m)
    g.add(scr)
    ;[0.5, 0.15, -0.2].forEach((y) => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.06), new THREE.MeshStandardMaterial({ color: '#ffffff' }))
      r.position.set(0, y, 0.05)
      g.add(r)
    })
  } else if (id === 'tech') {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.05, 48), m)
    disc.rotation.x = Math.PI / 2
    const hub = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 12, 32), new THREE.MeshStandardMaterial({ color: '#ffffff' }))
    g.add(disc, hub)
    g.userData.spin = 0.8
  } else if (id === 'marketing') {
    ;[0.8, 0.55, 0.3].forEach((r, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 10, 48), i % 2 ? new THREE.MeshStandardMaterial({ color: '#ffffff' }) : m)
      g.add(ring)
    })
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), m))
  } else if (id === 'sport') {
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 40), m)
    head.rotation.x = Math.PI / 2
    head.scale.set(1, 1, 1.2)
    head.position.y = 0.35
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.8, 0.08), m)
    handle.position.y = -0.55
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 20), new THREE.MeshStandardMaterial({ color: '#e8ff3a' }))
    ball.position.set(0.5, -0.5, 0.1)
    g.add(head, handle, ball)
  } else if (id === 'gaming') {
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.24, 0.08), m)
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.75, 0.08), m)
    a.position.set(-0.3, 0, 0)
    b.position.set(-0.3, 0, 0)
    g.add(a, b)
    ;[[0.45, 0.18], [0.65, -0.02], [0.25, -0.02], [0.45, -0.22]].forEach(([x, y]) => {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 20), new THREE.MeshStandardMaterial({ color: '#ffffff' }))
      btn.rotation.x = Math.PI / 2
      btn.position.set(x, y, 0)
      g.add(btn)
    })
  }
  return g
}
