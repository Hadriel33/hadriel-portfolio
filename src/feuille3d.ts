// Le CV sort du sac : la feuille tombe dans le décor, en caractères, courbée, éclairée par le feu ; en se posant elle se
// redresse et ses caractères deviennent le vrai texte. Elle se pose au pixel près sur la feuille HTML (cvsection.ts), qui
// prend alors sa place : lisible, sélectionnable, imprimable. Idée d'Hadriel, 22 déc. : « le CV en 3D … transition notre
// DA du début into quali simple ».
// L'image de la feuille n'est pas un fichier : on relit la page HTML, ligne par ligne, et on la dessine sur un canvas. Le
// CV peut changer, la feuille suit. Sans WebGL 2, en mouvement réduit, ou au moindre échec : la feuille HTML, tout de suite.
import * as THREE from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { canRender3D } from './journey'
import { engineAtlas, ai, ACOLS, AROWS } from './engine/atlas'

/** Redessine une page HTML simple : textes ligne à ligne, bordures, puces, images SVG. */
async function photo(page: HTMLElement, W: number) {
  const R = page.getBoundingClientRect()
  W = Math.round(Math.min(W, (4096 / R.height) * R.width)) // une carte graphique modeste s'arrête à 4096 pixels
  const k = W / R.width, c = document.createElement('canvas'), g = c.getContext('2d')!
  c.width = W; c.height = Math.round(R.height * k); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(k, k)
  const css = getComputedStyle, zoom = R.width / page.offsetWidth
  for (const e of page.querySelectorAll<HTMLElement>('*')) {
    if (e.closest('svg') && e.tagName !== 'svg') continue
    const r = e.getBoundingClientRect(), s = css(e), x = r.left - R.left, y = r.top - R.top
    if (e.tagName === 'svg') {
      const im = new Image(), o = e.cloneNode(true) as HTMLElement; o.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); o.setAttribute('width', String(r.width * 2)); o.setAttribute('height', String(r.height * 2)); o.style.color = s.color
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(o.outerHTML); await im.decode().catch(() => null); if (im.naturalWidth) g.drawImage(im, x, y, r.width, r.height)
      continue
    }
    const bw = parseFloat(s.borderTopWidth) * zoom, bb = parseFloat(s.borderBottomWidth) * zoom
    if (bw && s.borderTopStyle !== 'none' && bb) { g.strokeStyle = s.borderTopColor; g.lineWidth = bw; g.strokeRect(x + bw / 2, y + bw / 2, r.width - bw, r.height - bw) }
    const b = css(e, '::before')
    if (e.tagName === 'LI' && b.content !== 'none' && b.backgroundColor !== 'rgba(0, 0, 0, 0)') { g.fillStyle = b.backgroundColor; g.fillRect(x + (parseFloat(b.left) || 0) * zoom, y + (parseFloat(b.top) || 0) * zoom, parseFloat(b.width) * zoom, parseFloat(b.height) * zoom) }
  }
  const tw = document.createTreeWalker(page, NodeFilter.SHOW_TEXT), rg = document.createRange()
  for (let n = tw.nextNode() as Text | null; n; n = tw.nextNode() as Text | null) {
    const p = n.parentElement!, t = n.data; if (!t.trim() || p.closest('svg, style')) continue
    const s = css(p), px = parseFloat(s.fontSize) * zoom; g.font = `${s.fontStyle} ${s.fontWeight} ${px}px ${s.fontFamily}`; g.fillStyle = s.color; g.textBaseline = 'alphabetic'
    // les lignes : on avance mot par mot tant que le haut du mot ne change pas
    const put = (a: number, b: number) => { const w = t.slice(a, b).trim(); if (!w) return; rg.setStart(n!, a + (t.slice(a, b).length - t.slice(a, b).trimStart().length)); rg.setEnd(n!, a + t.slice(a, b).trimEnd().length); const r = rg.getBoundingClientRect(), m = g.measureText(w).width; if (!m) return; g.save(); g.translate(r.left - R.left, r.top - R.top + r.height * 0.5 + px * 0.34); g.scale(r.width / m, 1); g.fillText(w, 0, 0); g.restore() }
    let a = 0, top = NaN
    for (const m of t.matchAll(/\S+\s*/g)) { rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].trimEnd().length); const y = rg.getBoundingClientRect().top; if (!Number.isNaN(top) && Math.abs(y - top) > px * 0.5) { put(a, m.index); a = m.index } top = y }
    put(a, t.length)
  }
  return c
}

const VERT = /* glsl */ `
uniform vec2 uSize; uniform vec3 uPos, uRot; uniform float uBend, uScale, uT;
varying vec2 vUv; varying vec3 vN, vP;
mat3 rot(vec3 r) { vec3 c = cos(r), s = sin(r); return mat3(c.z, s.z, 0., -s.z, c.z, 0., 0., 0., 1.) * mat3(c.y, 0., -s.y, 0., 1., 0., s.y, 0., c.y) * mat3(1., 0., 0., 0., c.x, s.x, 0., -s.x, c.x); }
// le papier : un rouleau en biais, un coin qui se relève, une onde qui le traverse
vec3 paper(vec2 q) {
  vec2 d = normalize(vec2(.86, .5)); float s = dot(q, d), a = uBend * 1.5; vec3 p = vec3(q, 0.);
  if (a > .001) { float th = s * a * 2.; vec2 o = d * (sin(th) / (a * 2.) - s); p.xy += o; p.z += (1. - cos(th)) / (a * 2.); }
  p.z += uBend * (.07 * sin(q.y * 5. + uT * 2.1) + .13 * smoothstep(.1, .8, q.x - q.y)); return p; }
void main() {
  vUv = uv; vec2 q = position.xy * vec2(1., uSize.y / uSize.x); mat3 M = rot(uRot); float e = .01;
  vec3 p = paper(q), n = normalize(cross(paper(q + vec2(e, 0.)) - p, paper(q + vec2(0., e)) - p));
  vN = M * n; vP = M * p * uSize.x * uScale + uPos; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`
const FRAG = /* glsl */ `
uniform sampler2D uTex; uniform float uK; varying vec2 vUv; varying vec3 vN, vP;
void main() {
  float f = gl_FrontFacing ? 1. : -1.; vec3 n = normalize(vN) * f, L = normalize(vec3(-.5, .35, .8));
  vec3 t = f > 0. ? texture2D(uTex, vUv).rgb : vec3(.93, .84, .72);
  float d = clamp(dot(n, L), 0., 1.), rim = pow(1. - clamp(n.z, 0., 1.), 2.);
  vec3 lit = vec3(1., .82, .6) * (.22 + d * .92) + vec3(1., .42, .16) * rim * .6;
  gl_FragColor = vec4(t * mix(lit, vec3(1.), smoothstep(.8, 1., uK)), 1.);
}`
const POST = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 o; uniform sampler2D uSrc, uAtlas; uniform vec2 uRes; uniform float uCell, uK, uTop, uH, uIdx[10];
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), cs = vec2(uCell * .62, uCell), c = floor(px / cs), f = fract(px / cs), uv = (c + .5) * cs / uRes; uv.y = 1. - uv.y;
  vec4 s = textureLod(uSrc, uv, max(0., log2(uCell) - 1.6)), k = texture(uSrc, gl_FragCoord.xy / uRes);
  // le vrai texte gagne la feuille du haut vers le bas, par plaques
  float y = (px.y - uTop) / uH, w = uK * 1.5 - y * .42 - vn(c * vec2(.09, .12)) * .4 - .52;
  float l = dot(s.rgb, vec3(.3, .55, .15)); int i = int(clamp(floor(l * 10.2 + (h2(c) - .5) * .8), 1., 9.)); float gi = uIdx[i]; vec2 ac = vec2(mod(gi, ${ACOLS}.), floor(gi / ${ACOLS}.));
  float g = textureLod(uAtlas, (ac + f * .86 + .07) / vec2(${ACOLS}., ${AROWS}.), max(0., log2(48. / cs.y) - .6)).r;
  vec4 a = vec4(s.rgb * (.3 + 1.05 * g), 1.) * step(.5, s.a);
  // au bord du front, une ligne de braise
  a.rgb += vec3(1., .5, .16) * smoothstep(.12, 0., abs(w)) * .5 * a.a;
  o = mix(a, k, smoothstep(-.02, .05, w));
}`

export function voler(sec: HTMLElement, box: HTMLElement, page: HTMLElement) {
  if (!canRender3D()) return
  const cv = document.createElement('canvas'); cv.className = 'cvp-vol'; cv.setAttribute('aria-hidden', 'true')
  let r: THREE.WebGLRenderer | null = null, dead = false, ready = false, raf = 0, near = false, last = 0, k = 0, t = 0, tex: THREE.CanvasTexture | null = null, busy = false, stale = false
  const cam = new THREE.PerspectiveCamera(30, 1, 10, 8000), scene = new THREE.Scene(), v2 = () => new THREE.Vector2()
  const u = { uTex: { value: null as THREE.Texture | null }, uSize: { value: v2() }, uPos: { value: new THREE.Vector3() }, uRot: { value: new THREE.Vector3() }, uBend: { value: 1 }, uScale: { value: 1 }, uK: { value: 0 }, uT: { value: 0 } }
  const pu = { uSrc: { value: null as THREE.Texture | null }, uAtlas: { value: null as THREE.Texture | null }, uRes: { value: v2() }, uCell: { value: 8 }, uK: u.uK, uTop: { value: 0 }, uH: { value: 1 }, uIdx: { value: [...' .:-=+*#%@'].map(ai) } }
  let rt: THREE.WebGLRenderTarget | null = null, quad: FullScreenQuad | null = null
  const show = (on: boolean) => { cv.style.visibility = on ? 'visible' : 'hidden'; box.classList.toggle('vole', on) }
  const quit = (e?: unknown) => { dead = true; show(false); cv.remove(); r?.dispose(); if (e) console.warn('feuille du CV en 3D indisponible', e) }
  const size = () => {
    if (!r) return
    const W = innerWidth, H = innerHeight, pr = Math.min(devicePixelRatio || 1, W < 760 ? 2 : 1.75); r.setPixelRatio(pr); r.setSize(W, H, false)
    rt?.dispose(); rt = new THREE.WebGLRenderTarget(Math.round(W * pr), Math.round(H * pr), { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter })
    pu.uSrc.value = rt.texture; pu.uRes.value.set(Math.round(W * pr), Math.round(H * pr)); cam.aspect = W / H; cam.position.z = H / 2 / Math.tan((15 * Math.PI) / 180); cam.updateProjectionMatrix()
  }
  const shoot = async () => {
    if (busy || !r) { stale = true; return }
    busy = true; stale = false
    try { await document.fonts.ready; const c = await photo(page, innerWidth < 760 ? 1000 : 1500); tex?.dispose(); tex = new THREE.CanvasTexture(c); tex.anisotropy = 8; u.uTex.value = tex; ready = true } catch (e) { quit(e) }
    busy = false; if (stale) shoot()
  }
  const init = () => {
    try {
      r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, premultipliedAlpha: true }); r.setClearColor(0, 0); r.outputColorSpace = THREE.LinearSRGBColorSpace
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 48, 64), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m)
      pu.uAtlas.value = engineAtlas(48)
      quad = new FullScreenQuad(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: pu, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: POST, depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending }))
      sec.append(cv); size(); shoot()
    } catch (e) { quit(e) }
  }
  const S = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10) }, mix = (a: number, b: number, m: number) => a + (b - a) * m
  const frame = (now: number) => {
    raf = near && !dead ? requestAnimationFrame(frame) : 0
    if (!r || !ready || !rt || document.hidden) return
    // La section n'est plus à l'écran (ou pas encore) : la feuille non plus, tout de suite. La toile est fixe : une dernière
    // image dessinée après être sorti restait sinon collée par-dessus l'accueil (capture d'Hadriel, 22 déc.).
    const sr = sec.getBoundingClientRect()
    if (!near || sr.top > innerHeight * 0.96 || sr.bottom < 0) { k = sr.bottom < 0 ? 1 : 0; show(false); return }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt
    const W = innerWidth, H = innerHeight, b = box.getBoundingClientRect(), goal = Math.min(1, Math.max(0, (H * 0.84 - b.top) / (H * 0.64)))
    k += (goal - k) * (1 - Math.exp(-dt * 5)); if (Math.abs(goal - k) < 0.002) k = goal
    // posée, ou pas encore sortie du sac : la feuille HTML suffit
    if (k >= 1 || (k <= 0.01 && goal <= 0.01) || b.bottom < 0) { show(k < 1 && b.bottom > 0); r.setRenderTarget(null); r.clear(); return }
    show(true)
    const e = S((k - 0.12) / 0.8), q = 1 - e, up = S(k / 0.5), pr = r.getPixelRatio()
    // de l'air du sac jusqu'à sa place ; le centre visible de la feuille sert de cible
    const cx = b.left + b.width / 2 - W / 2, cy = H / 2 - (b.top + b.height / 2)
    u.uSize.value.set(b.width, b.height); u.uScale.value = mix(W < 760 ? 0.62 : 0.52, 1, e)
    // (sur téléphone la feuille est sous les lignes d'identité : elle vole plus bas, en dehors du texte)
    const lo = W < 1100 ? -H * 0.3 : H * 0.02
    u.uPos.value.set(mix(mix(-W * 0.3, W * 0.12, up), cx, e), mix(mix(W < 1100 ? -H * 0.8 : H * 0.75, lo, up), cy, e), mix(140, 0, e))
    u.uRot.value.set(q * (-0.5 + 0.2 * Math.sin(t * 1.1)), q * (0.55 + 0.25 * Math.sin(t * 0.8 + k * 5)), q * (0.5 - k * 0.6)); u.uBend.value = q * (0.75 + 0.1 * Math.sin(t * 1.6)); u.uT.value = t; u.uK.value = e
    pu.uCell.value = Math.max(3, Math.round(mix(W < 760 ? 7 : 9, 4, S(e)))) * pr; pu.uTop.value = b.top * pr; pu.uH.value = Math.min(b.height, H * 1.1) * pr
    r.setRenderTarget(rt); r.clear(); r.render(scene, cam); r.setRenderTarget(null); quad!.render(r)
  }
  new IntersectionObserver(([en]) => { near = en.isIntersecting; if (dead) return; if (near) { if (!r) init(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } } else show(false) }, { rootMargin: '60% 0px' }).observe(sec)
  let rz = 0; addEventListener('resize', () => { if (dead || !r) return; clearTimeout(rz); rz = window.setTimeout(() => { size(); shoot() }, 180) })
}
