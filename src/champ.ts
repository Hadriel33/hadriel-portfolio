// Un champ de glyphes derrière un bloc : un canvas WebGL, un motif calculé par case, au grain fin du site. Le motif est
// fourni en GLSL ; il rend (intensité, point fort). Rien ne se dessine hors de l'écran ; sans WebGL 2, le bloc reste en aplat.
import * as THREE from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { canRender3D } from './journey'
import { engineAtlas, ai, ACOLS, AROWS } from './engine/atlas'

const RAMP = ' .:-=+*#%@'
const HEAD = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 outC;
uniform sampler2D uAtlas; uniform vec2 uRes, uCell; uniform float uT, uIdx[10]; uniform vec3 uBg, uInk, uHi;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
vec3 gTint = vec3(0.0); float gT = 0.0; // le motif peut donner sa propre couleur à une case
float ring(float d, float w) { return 1.0 - smoothstep(0.0, w, abs(d)); }
`
const TAIL = /* glsl */ `
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), cells = max(vec2(1.0), floor(uRes / uCell)), cs = uRes / cells, q = px / cs, c = floor(q), f = fract(q);
  vec2 uv = (c + 0.5) / cells; float a = uRes.x / uRes.y;
  vec2 m = clamp(motif(vec2((uv.x - 0.5) * a, 0.5 - uv.y), a), 0.0, 1.0);
  float lum = max(m.x * 0.9, m.y); int lv = int(clamp(floor(lum * 10.0 + (h2(c) - 0.5) * 1.1), 0.0, 9.0));
  float gi = uIdx[lv]; vec2 ac = vec2(mod(gi, ${ACOLS}.0), floor(gi / ${ACOLS}.0));
  float g = textureLod(uAtlas, (ac + f * 0.86 + 0.07) / vec2(${ACOLS}.0, ${AROWS}.0), max(0.0, log2(48.0 / cs.y) - 0.6)).r;
  vec3 col = mix(uInk, uHi, smoothstep(0.25, 0.7, m.y)); col = mix(col, gTint, gT); vec3 base = mix(uBg, col, lum * 0.26);
  outC = vec4(mix(base, col, min(1.0, g * 1.2) * smoothstep(0.02, 0.2, lum)), 1.0);
}`

const lin = (h: string) => { const v = parseInt(h.slice(1), 16); return new THREE.Vector3((v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255) }

export function champ(host: HTMLElement, motif: string, names: string[], o: { bg: string; ink: string; hi: string }) {
  const goal: Record<string, number> = {}, gi = lin(o.ink), gh = lin(o.hi)
  const u: Record<string, { value: any }> = {
    uAtlas: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uCell: { value: new THREE.Vector2(4, 7) }, uT: { value: 0 },
    uIdx: { value: [...RAMP].map(ai) }, uBg: { value: lin(o.bg) }, uInk: { value: lin(o.ink) }, uHi: { value: lin(o.hi) },
  }
  for (const n of names) { u[n] = { value: 0 }; goal[n] = 0 }
  const api = {
    to(v: Record<string, number>, ink?: string, hi?: string) { Object.assign(goal, v); if (ink) gi.copy(lin(ink)); if (hi) gh.copy(lin(hi)); if (reduced) snap() },
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.className = 'champ'
  if (!canRender3D()) return api
  host.prepend(cv)
  let r: THREE.WebGLRenderer | null = null, quad: FullScreenQuad | null = null, vis = false, raf = 0, last = 0, fonts = false
  const draw = () => { if (r && quad) { r.setRenderTarget(null); quad.render(r) } }
  const snap = () => { for (const n of names) u[n].value = goal[n]; u.uInk.value.copy(gi); u.uHi.value.copy(gh); draw() }
  const size = () => {
    if (!r) return
    const W = host.clientWidth, H = host.clientHeight, pr = r.getPixelRatio(), cell = (W < 600 ? 6 : 7) * pr
    if (!W || !H) return
    r.setSize(W, H, false); u.uRes.value.set(Math.floor(W * pr), Math.floor(H * pr)); u.uCell.value.set(cell * 0.62, cell); draw()
  }
  const wake = () => {
    if (!r && fonts) {
      try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'low-power' }) } catch { cv.remove(); return }
      r.outputColorSpace = THREE.LinearSRGBColorSpace; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); u.uAtlas.value = engineAtlas(48)
      quad = new FullScreenQuad(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: HEAD + names.map((n) => `uniform float ${n};`).join('\n') + motif + TAIL, depthTest: false, depthWrite: false }))
      size()
    }
    if (reduced) snap(); else if (!raf && vis) { last = performance.now(); raf = requestAnimationFrame(loop) }
  }
  const loop = (now: number) => {
    raf = 0
    if (!vis || document.hidden || !r) return
    raf = requestAnimationFrame(loop)
    if (now - last < 1000 / 41) return
    const dt = Math.min(0.5, (now - last) / 1000), k = 1 - Math.exp(-dt * 4.5); last = now
    u.uT.value += Math.min(dt, 0.1)
    for (const n of names) u[n].value += (goal[n] - u[n].value) * k
    u.uInk.value.lerp(gi, k); u.uHi.value.lerp(gh, k); draw()
  }
  new IntersectionObserver(([en]) => { vis = en.isIntersecting; if (vis) wake() }, { rootMargin: '80px 0px' }).observe(host)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && vis) wake() })
  new ResizeObserver(size).observe(host)
  document.fonts.load('48px "Departure Mono"').catch(() => null).then(() => { fonts = true; if (vis) wake() })
  return api
}
