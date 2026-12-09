// Section #ia : le cerveau d'Écho, en glyphes.
// Un nuage de glyphes en forme de cerveau (écorce plissée, poussière intérieure, brouillard de profondeur), six
// grappes plus denses pour les six étapes de la boucle (AI_STEPS), reliées par des fibres. Pendant que la console
// rejoue un run d'Écho (AGENT_RUN), chaque ligne envoie une impulsion vers la grappe de son étape.
// Sobriété : le contexte WebGL n'est créé qu'à l'approche de la section, la boucle de rendu s'arrête hors écran,
// rien n'est alloué par image (tableaux et uniformes réservés une fois), pas de post-traitement (la lueur vient de
// halos additifs). Mouvement réduit : une seule image fixe, la console affichée en entier.
import * as THREE from 'three'
import { AI_STEPS, AI_STACK, AGENT_RUN } from './content'
import { glyphAtlas, gi, FONT_M } from './glyphs'
import { esc } from './charts'
import './ia.css'

type Opts = { reduced: boolean; typo: (n: Node) => void }

export function initIA(sec: HTMLElement, { reduced, typo }: Opts) {
  const loop = sec.querySelector<HTMLOListElement>('#loop')!
  const host = sec.querySelector<HTMLElement>('.brain')!
  const cons = sec.querySelector<HTMLElement>('#console')!
  loop.innerHTML = AI_STEPS.map((s, i) => `<li style="--k:${i}"><b>${esc(s.k)}</b><p>${esc(s.v)}</p></li>`).join('')
  sec.querySelector('#ai-stack')!.innerHTML = AI_STACK.map((s) => `<span>${esc(s)}</span>`).join('')
  const items = [...loop.children] as HTMLElement[]

  // la console : toutes les lignes existent dès le départ (hauteur stable, texte complet pour les lecteurs d'écran) ;
  // le rejeu les allume une à une, la réponse de l'agent se tape par-dessus son double invisible
  // un code client ou un score ne se coupe jamais en fin de ligne
  const nw = (t: string) => esc(t).replace(/E-\d+|\d+ \/ \d+/g, (m) => `<span class="nw">${m}</span>`)
  cons.innerHTML = AGENT_RUN.map((L) => L.t === 'ai'
    ? `<div class="l ai"><span class="ghost">${nw(L.s)}</span><span class="typed" aria-hidden="true"></span></div>`
    : `<div class="l ${L.t}">${nw(L.s)}</div>`).join('') + '<span class="cur" aria-hidden="true"></span>'
  typo(cons)
  const lines = [...cons.querySelectorAll<HTMLElement>('.l')]

  let brain: Brain | null = null
  const light = (k: number) => items.forEach((li, i) => li.classList.toggle('on', i === k))

  if (reduced) {
    lines.forEach((l) => l.classList.add('on'))
    cons.classList.add('done')
    items.forEach((li) => li.classList.add('in'))
  }

  // ---------- le cerveau : créé à l'approche, rendu seulement à l'écran ----------
  let visible = false
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !brain) {
      brain = makeBrain(host, reduced)
      if (!brain) host.classList.add('off')
      else brain.run(visible)
    }
  }, { rootMargin: '800px 0px' }).observe(host)
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting
    brain?.run(visible)
    if (visible && !reduced && !playing) play()
  }, { rootMargin: '0px 0px -10% 0px' }).observe(sec.querySelector('.ia-stage')!)
  new IntersectionObserver(([en], io) => {
    if (!en.isIntersecting) return
    loop.classList.add('in'); io.disconnect()
  }, { threshold: 0.3 }).observe(loop)

  // ---------- le rejeu : il se met en pause hors écran et recommence après un temps ----------
  let playing = false
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
  const whenVisible = async () => { while (!visible) await wait(250) }
  async function play() {
    playing = true
    for (;;) {
      lines.forEach((l) => l.classList.remove('on'))
      cons.classList.remove('done')
      for (let i = 0; i < AGENT_RUN.length; i++) {
        await whenVisible()
        const L = AGENT_RUN[i], el = lines[i]
        el.classList.add('on')
        light(L.k)
        brain?.go(L.k)
        if (L.t === 'ai') {
          const ty = el.querySelector<HTMLElement>('.typed')!, txt = el.querySelector<HTMLElement>('.ghost')!.textContent!
          el.classList.add('typing')
          for (let j = 1; j <= txt.length; j += 2) { ty.textContent = txt.slice(0, j); await wait(16) }
          ty.textContent = txt
          el.classList.remove('typing')
        }
        await wait(L.t === 'tool' ? 1000 : L.t === 'wait' ? 1600 : 1300)
      }
      cons.classList.add('done')
      // la boucle se referme : de « Livrer » on repart vers « Cadrer »
      await wait(1400)
      light(0)
      brain?.close()
      await wait(7000)
      await whenVisible()
    }
  }
}

// ============================================================================================================
// Le cerveau
// ============================================================================================================
type Brain = { run: (on: boolean) => void; go: (k: number) => void; close: () => void }

const N_STEP = 6
const RX = 3.3, RY = 2.15, RZ = 2.45 // demi-axes de l'écorce (x : avant-arrière, y : haut, z : gauche-droite)
const N_IMP = 6 // impulsions simultanées au plus

const PTS_V = /* glsl */ `
attribute float aGlyph, aSize, aClu, aEdge, aT, aSeed;
attribute vec3 aCol;
uniform float uTime, uPx, uFogN, uFogF, uAct[${N_STEP}];
uniform vec4 uImp[${N_IMP}];
uniform vec3 uLime, uHot;
varying vec3 vCol; varying float vGlyph;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  float depth = -mv.z;
  vec3 col = aCol;
  float size = aSize;
  // grappe : elle s'allume (et vire au citron) quand son étape est active
  if (aClu > -.5) {
    float a = 0.;
    for (int i = 0; i < ${N_STEP}; i++) if (abs(float(i) - aClu) < .5) a = uAct[i];
    float tw = .75 + .25 * sin(uTime * 2.3 + aSeed * 40.);
    col = mix(col * tw, uLime * (1.1 + .5 * tw), a * .85);
    size *= 1. + a * .35;
  }
  // fibre : chaque impulsion est une tête brillante suivie d'une traîne
  if (aEdge > -.5) {
    float g = 0.;
    for (int i = 0; i < ${N_IMP}; i++) {
      vec4 im = uImp[i];
      if (im.z > 0. && abs(im.x - aEdge) < .5) {
        float d = (aT - im.y) * im.w;
        g += im.z * (exp(-d * d * 600.) + (d < 0. ? .6 * exp(d * 7.) : 0.));
      }
    }
    col = col + uHot * g * 1.6 + vec3(g * g * .5);
    size *= 1. + min(g, 1.) * .9;
  }
  float fog = smoothstep(uFogN, uFogF, depth);
  col *= 1. - fog * .86;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(1.5, size * uPx / depth);
  vCol = col; vGlyph = aGlyph;
}`
const PTS_F = /* glsl */ `
uniform sampler2D uAtlas;
varying vec3 vCol; varying float vGlyph;
void main(){
  vec2 cell = vec2(mod(vGlyph, 16.), floor(vGlyph / 16.));
  float g = texture2D(uAtlas, (cell + gl_PointCoord) / vec2(16., 8.)).r;
  if (g < .05) discard;
  gl_FragColor = vec4(vCol * g, 1.);
}`
// halos : un disque doux par grappe et par tête d'impulsion (la lueur, sans bloom)
const HALO_V = /* glsl */ `
attribute vec3 aCol; attribute float aSize;
uniform float uPx;
varying vec3 vCol;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uPx / -mv.z;
  vCol = aCol;
}`
const HALO_F = /* glsl */ `
varying vec3 vCol;
void main(){
  float r = length(gl_PointCoord - .5) * 2.;
  if (r > 1.) discard;
  gl_FragColor = vec4(vCol * exp(-r * r * 4.5) * (1. - r), 1.);
}`
function makeBrain(host: HTMLElement, reduced: boolean): Brain | null {
  const canvas = host.querySelector('canvas')!
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'low-power' })
  } catch { return null }
  // fond opaque (la nuit de la section) : les halos additifs s'y ajoutent sans trouer le canvas
  renderer.setClearColor(0x07060b, 1)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60)
  const D = 13
  camera.position.set(0, 0, D)
  const brain = new THREE.Group()
  scene.add(brain)

  let seed = 7
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
  const gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += rnd(); return (s - 2) / 0.58 }

  // ---------- les grappes : sur une boucle inclinée, dans le sens de lecture ----------
  const CL: THREE.Vector3[] = []
  for (let i = 0; i < N_STEP; i++) {
    const a = Math.PI * (5 / 6) - i * (Math.PI / 3) // haut gauche, haut, haut droite, bas droite, bas, bas gauche
    CL.push(new THREE.Vector3(Math.cos(a) * 2.05, Math.sin(a) * 1.05 + 0.2, Math.sin(a * 2 + 0.6) * 0.75))
  }
  // fibres : une par paire de grappes (15), courbées vers le centre ; la boucle (voisines) est plus marquée
  const EDGES: [number, number][] = []
  for (let i = 0; i < N_STEP; i++) for (let j = i + 1; j < N_STEP; j++) EDGES.push([i, j])
  const edgeOf = (a: number, b: number) => EDGES.findIndex(([i, j]) => (i === a && j === b) || (i === b && j === a))
  const CTRL = EDGES.map(([i, j]) => {
    const near = (j - i === 1) || (i === 0 && j === N_STEP - 1)
    const m = CL[i].clone().add(CL[j]).multiplyScalar(near ? 0.42 : 0.18)
    return m.add(new THREE.Vector3(gauss() * 0.25, gauss() * 0.25 + (near ? 0 : 0.15), gauss() * 0.5))
  })
  const bez = (e: number, t: number, out: THREE.Vector3) => {
    const [i, j] = EDGES[e], a = CL[i], b = CL[j], c = CTRL[e], u = 1 - t
    return out.set(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y, u * u * a.z + 2 * u * t * c.z + t * t * b.z)
  }

  // ---------- les points ----------
  const P: number[] = [], G: number[] = [], C: number[] = [], S: number[] = [], K: number[] = [], E: number[] = [], T: number[] = [], R: number[] = []
  const add = (x: number, y: number, z: number, ch: string, c: THREE.Color, k: number, size: number, clu = -1, edge = -1, t = 0) => {
    P.push(x, y, z); G.push(gi(ch)); C.push(c.r * k, c.g * k, c.b * k); S.push(size); K.push(clu); E.push(edge); T.push(t); R.push(rnd())
  }
  const cShell = new THREE.Color('#9a8fd0'), cDust = new THREE.Color('#5f7fbf'), cNode = new THREE.Color('#f3e9d6'), cFib = new THREE.Color('#8f86c8')
  const lamp = new THREE.Vector3(-0.5, 0.75, 0.45).normalize()
  const v = new THREE.Vector3(), n = new THREE.Vector3()
  // écorce, vue de profil : lobe frontal à droite, lobe temporal qui descend, scissure latérale, fente entre les
  // deux hémisphères sur le dessus ; les sillons sont des lignes laissées vides dans un motif de plis
  const fold = (x: number, y: number, z: number) => Math.sin(3.3 * x + 1.7 * y) * Math.sin(2.6 * y - 2.9 * z + 0.7) * Math.sin(2.9 * z + 1.3 * x)
  const SH = '·:-=+*#'
  for (let i = 0; i < 5200; i++) {
    v.set(gauss(), gauss(), gauss()).normalize()
    if (Math.abs(v.z) < 0.06 && v.y > -0.05) continue // la fente entre les hémisphères
    const f = fold(v.x * 1.5, v.y * 1.5, v.z * 1.5)
    if (Math.abs(f) < 0.07) continue // les sillons
    // scissure latérale : une ligne en biais sur les flancs, du bas de l'avant vers le milieu
    if (Math.abs(v.z) > 0.35 && v.x > -0.25 && Math.abs(v.y - (-0.32 + 0.42 * v.x)) < 0.045) continue
    const r = 1 + f * 0.05 - (rnd() < 0.3 ? rnd() * 0.05 : 0)
    let y = v.y * RY * r
    // dessous : le lobe temporal descend à l'avant, l'arrière remonte pour laisser la place au cervelet
    const temporal = v.x > -0.35 && v.x < 0.75 ? Math.max(0, 1 - Math.abs(v.x - 0.2) / 0.55) : 0
    if (y < 0) y *= 0.62 + temporal * 0.3 - Math.max(0, -v.x - 0.3) * 0.25
    const x = v.x * RX * r * (v.x > 0 ? 0.96 : 1.04), z = v.z * RZ * r
    n.set(v.x / RX, v.y / RY, v.z / RZ).normalize()
    const lum = Math.max(0, Math.min(1, 0.35 + 0.35 * n.dot(lamp) + 0.35 * f))
    add(x, y, z, SH[Math.min(SH.length - 1, Math.floor(lum * SH.length))], cShell, 0.3 + lum * 0.62, 0.1 + lum * 0.045)
  }
  // cervelet : sous l'arrière, strié à l'horizontale
  for (let i = 0; i < 900; i++) {
    v.set(gauss(), gauss(), gauss()).normalize()
    const y = -1.32 + v.y * 0.62
    if (Math.abs(Math.sin(y * 26)) < 0.35) continue
    add(-1.95 + v.x * 1.05, y, v.z * 1.45, v.y > 0 ? '-' : '=', cShell, 0.5 + Math.max(0, -v.x) * 0.3 + Math.max(0, v.y) * 0.2, 0.095)
  }
  // tronc cérébral
  for (let i = 0; i < 260; i++) {
    const t = rnd(), a = rnd() * Math.PI * 2, rr = 0.3 + (1 - t) * 0.12
    add(-0.55 - t * 0.5 + Math.cos(a) * rr, -1.15 - t * 1.45, Math.sin(a) * rr, rnd() < 0.5 ? '|' : ':', cShell, 0.4 + 0.22 * Math.cos(a), 0.09)
  }
  // poussière intérieure
  for (let i = 0; i < 1100; i++) {
    v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1)
    if (v.lengthSq() > 1) { i--; continue }
    add(v.x * RX * 0.86, v.y * RY * 0.8, v.z * RZ * 0.86, rnd() < 0.7 ? '·' : '.', cDust, 0.2 + rnd() * 0.25, 0.07)
  }
  // grappes : denses au centre, des 0 et des 1 autour
  const NG = '@#%*+=10'
  CL.forEach((c, k) => {
    for (let i = 0; i < 260; i++) {
      const d = Math.abs(gauss()) * 0.36
      v.set(gauss(), gauss(), gauss()).normalize().multiplyScalar(d)
      const core = 1 - Math.min(1, d / 0.75)
      add(c.x + v.x, c.y + v.y, c.z + v.z, NG[Math.min(NG.length - 1, Math.floor((1 - core) * NG.length + rnd() * 1.5))], cNode, 0.3 + core * 0.55, 0.09 + core * 0.05, k)
    }
  })
  // fibres
  EDGES.forEach(([i, j], e) => {
    const near = (j - i === 1) || (i === 0 && j === N_STEP - 1)
    const N = near ? 120 : 90
    for (let s = 1; s < N; s++) {
      const t = s / N
      bez(e, t, v)
      add(v.x + gauss() * 0.02, v.y + gauss() * 0.02, v.z + gauss() * 0.02, s % 4 === 0 ? ':' : '·', cFib, near ? 0.95 : 0.45, near ? 0.095 : 0.08, -1, e, t)
    }
  })
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  geo.setAttribute('aGlyph', new THREE.Float32BufferAttribute(G, 1))
  geo.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3))
  geo.setAttribute('aSize', new THREE.Float32BufferAttribute(S, 1))
  geo.setAttribute('aClu', new THREE.Float32BufferAttribute(K, 1))
  geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(E, 1))
  geo.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1))
  geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(R, 1))

  const atlas = { value: glyphAtlas() }
  document.fonts.load(`400 44px ${FONT_M}`, 'Aa@#é').then(() => { const old = atlas.value; atlas.value = glyphAtlas(); old.dispose(); if (!running) draw(0) }).catch(() => {})
  const act = new Array<number>(N_STEP).fill(0)
  const imp = Array.from({ length: N_IMP }, () => new THREE.Vector4(0, 0, 0, 1))
  const px = { value: 1 }
  const lime = new THREE.Color('#d9ef3a'), hot = new THREE.Color('#ff2bd6')
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({
    vertexShader: PTS_V, fragmentShader: PTS_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    uniforms: { uAtlas: atlas, uTime: { value: 0 }, uPx: px, uFogN: { value: D - 2.2 }, uFogF: { value: D + 3.4 }, uAct: { value: act }, uImp: { value: imp }, uLime: { value: lime }, uHot: { value: hot } },
  }))
  pts.frustumCulled = false
  brain.add(pts)

  // halos : 6 grappes + 6 têtes d'impulsion ; positions et couleurs mises à jour en place
  const hPos = new Float32Array((N_STEP + N_IMP) * 3), hCol = new Float32Array((N_STEP + N_IMP) * 3), hSize = new Float32Array(N_STEP + N_IMP)
  CL.forEach((c, k) => { hPos.set([c.x, c.y, c.z], k * 3) })
  const hGeo = new THREE.BufferGeometry()
  const hPosA = new THREE.BufferAttribute(hPos, 3), hColA = new THREE.BufferAttribute(hCol, 3), hSizeA = new THREE.BufferAttribute(hSize, 1)
  hGeo.setAttribute('position', hPosA); hGeo.setAttribute('aCol', hColA); hGeo.setAttribute('aSize', hSizeA)
  const halos = new THREE.Points(hGeo, new THREE.ShaderMaterial({ vertexShader: HALO_V, fragmentShader: HALO_F, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uPx: px } }))
  halos.frustumCulled = false
  brain.add(halos)

  // étiquettes : du vrai texte (net et lisible), posé chaque image sur la projection de sa grappe
  const tags = document.createElement('div')
  tags.className = 'b-tags'
  tags.innerHTML = AI_STEPS.map((st, k) => `<span class="b-tag${CL[k].x < -0.4 ? ' l' : ''}${CL[k].y > 0.2 ? ' u' : ' d'}">${esc(st.k)}</span>`).join('')
  host.appendChild(tags)
  const tagEls = [...tags.children] as HTMLElement[]
  const tagOn = new Array<boolean>(N_STEP).fill(false)
  const pv = new THREE.Vector3()

  // ---------- impulsions ----------
  const speed = new Float32Array(N_IMP)
  let cur = -1, target = -1 // grappe active (la dernière atteinte), grappe visée
  const fire = (from: number, to: number, strength: number, dur: number) => {
    const e = edgeOf(from, to)
    if (e < 0) return
    let slot = 0
    for (let i = 1; i < N_IMP; i++) if (imp[i].z < imp[slot].z) slot = i
    const fwd = EDGES[e][0] === from
    imp[slot].set(e, fwd ? 0 : 1, strength, fwd ? 1 : -1)
    speed[slot] = 1 / dur
  }
  let idleIn = 1.2
  const tmp = new THREE.Vector3()

  // ---------- cadrage ----------
  let W = 1, H = 1, side = true
  const resize = () => {
    W = Math.max(1, host.clientWidth); H = Math.max(1, host.clientHeight)
    const dpr = Math.min(devicePixelRatio || 1, 1.75)
    renderer.setPixelRatio(dpr)
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    camera.updateProjectionMatrix()
    // bureau : la console occupe la droite du cadre, le cerveau se centre dans la partie gauche
    side = W > 860
    const halfH = D * Math.tan((camera.fov * Math.PI) / 360), halfW = halfH * camera.aspect
    const zone = side ? 0.6 : 1
    const s = Math.min((halfW * zone * 0.76) / RX, (halfH * 0.84) / 2.45)
    brain.scale.setScalar(s)
    // tailles des points en unités du cerveau : elles suivent son échelle
    px.value = ((H * dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360))) * s
    brain.position.x = side ? -halfW + halfW * zone : 0
    brain.position.y = (side ? 0.3 : 0.02) * s
    if (!running) draw(0)
  }
  new ResizeObserver(resize).observe(host)

  // ---------- parallaxe ----------
  let mx = 0, my = 0, smx = 0, smy = 0
  host.parentElement!.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect()
    mx = ((e.clientX - r.left) / r.width) * 2 - 1; my = ((e.clientY - r.top) / r.height) * 2 - 1
  }, { passive: true })

  // ---------- boucle ----------
  let running = false, raf = 0, last = 0, time = 0, inK = 0
  function draw(dt: number) {
    time += dt
    inK = Math.min(1, inK + dt * 0.6)
    smx += (mx - smx) * Math.min(1, dt * 2.5); smy += (my - smy) * Math.min(1, dt * 2.5)
    brain.rotation.y = 0.32 + Math.sin(time * 0.11) * 0.16 + smx * 0.16
    brain.rotation.x = 0.16 + Math.sin(time * 0.07) * 0.05 + smy * 0.08
    // activité : la grappe active reste allumée, les autres s'éteignent doucement
    for (let k = 0; k < N_STEP; k++) {
      const goal = k === cur ? 1 : 0
      act[k] += (goal - act[k]) * Math.min(1, dt * (goal ? 3 : 1.2))
    }
    // impulsions
    for (let i = 0; i < N_IMP; i++) {
      const m = imp[i]
      if (m.z <= 0) { hSize[N_STEP + i] = 0; continue }
      m.y += m.w * speed[i] * dt
      const done = m.w > 0 ? m.y >= 1 : m.y <= 0
      if (done) {
        const [a, b] = EDGES[m.x]
        const to = m.w > 0 ? b : a
        if (to === target && m.z >= 0.9) { cur = to; target = -1; act[to] = Math.max(act[to], 0.6) }
        m.z = 0; hSize[N_STEP + i] = 0
        continue
      }
      bez(m.x, Math.max(0, Math.min(1, m.y)), tmp)
      hPos[(N_STEP + i) * 3] = tmp.x; hPos[(N_STEP + i) * 3 + 1] = tmp.y; hPos[(N_STEP + i) * 3 + 2] = tmp.z
      hCol[(N_STEP + i) * 3] = hot.r * 0.8 * m.z; hCol[(N_STEP + i) * 3 + 1] = hot.g * 0.8 * m.z; hCol[(N_STEP + i) * 3 + 2] = hot.b * 0.8 * m.z
      hSize[N_STEP + i] = 0.8 * m.z
    }
    // impulsions de fond : le cerveau ne s'arrête jamais tout à fait
    if (!reduced && (idleIn -= dt) < 0) {
      idleIn = 0.9 + rnd() * 1.4
      const a = Math.floor(rnd() * N_STEP), b = (a + 1 + Math.floor(rnd() * (N_STEP - 1))) % N_STEP
      fire(a, b, 0.32, 1.3 + rnd())
    }
    for (let k = 0; k < N_STEP; k++) {
      const a = act[k]
      hCol[k * 3] = 0.1 + (lime.r * 0.32 - 0.1) * a; hCol[k * 3 + 1] = 0.08 + (lime.g * 0.32 - 0.08) * a; hCol[k * 3 + 2] = 0.14 + (lime.b * 0.32 - 0.14) * a
      hSize[k] = 1.1 + a * 0.8
    }
    hPosA.needsUpdate = true; hColA.needsUpdate = true; hSizeA.needsUpdate = true
    ;(pts.material as THREE.ShaderMaterial).uniforms.uTime.value = time
    renderer.render(scene, camera)
    // étiquettes
    brain.updateMatrixWorld()
    for (let k = 0; k < N_STEP; k++) {
      pv.copy(CL[k]).applyMatrix4(brain.matrixWorld).project(camera)
      tagEls[k].style.transform = `translate3d(${((pv.x + 1) / 2) * W}px, ${((1 - pv.y) / 2) * H}px, 0)`
      const on = act[k] > 0.5
      if (on !== tagOn[k]) { tagOn[k] = on; tagEls[k].classList.toggle('on', on) }
    }
    if (inK > 0.3 && !tags.classList.contains('in')) tags.classList.add('in')
  }
  const loopFn = (t: number) => {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0
    last = t
    draw(dt)
    raf = requestAnimationFrame(loopFn)
  }

  resize()
  if (reduced) {
    // image fixe : l'étape « Évaluer » allumée, deux impulsions en chemin
    inK = 1; cur = 3; act[3] = 1; act[1] = 0.3
    fire(1, 3, 1, 1); imp[0].y = 0.55
    fire(3, 4, 0.7, 1); imp[1].y = 0.35
    draw(0)
  }

  return {
    run(on) {
      if (reduced) { if (on) draw(0); return }
      if (on === running) return
      running = on
      if (on) { last = 0; raf = requestAnimationFrame(loopFn) } else cancelAnimationFrame(raf)
    },
    go(k) {
      if (cur < 0 || cur === k) {
        // même étape (ou premier pas) : la grappe réfléchit, une impulsion part vers une voisine et revient
        cur = k; act[k] = Math.max(act[k], 0.7)
        fire(k, (k + 1 + Math.floor(rnd() * (N_STEP - 1))) % N_STEP, 0.6, 0.9)
        return
      }
      target = k
      fire(cur, k, 1, 0.85)
    },
    close() {
      if (cur >= 0) { target = 0; fire(cur, 0, 1, 1.1) }
    },
  }
}
