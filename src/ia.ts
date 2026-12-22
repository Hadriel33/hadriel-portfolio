// Section #ia : comment Hadriel construit avec l'IA, en un rapport interactif (la façon de lire d'un Power BI, la
// matière du site). Choisir un projet recalcule tout : le graphique, la fiche de la barre choisie, les deux repères, la
// chaîne « qui fait quoi ». On clique une barre, on déplace un seuil, on change de vue ; les données se lisent aussi
// en tableau. Données : src/iadata.ts (tout vient de dossiers.ts).
//
// Le graphique est un paysage : les barres sont des tours de glyphes au couchant, posées sur l'eau qui les reflète.
// Le shader ne dessine que la matière ; les axes, les étiquettes, le seuil et l'infobulle sont du vrai texte, net.
// Rien ne se dessine hors de l'écran. Sans WebGL 2 : les barres sont tracées en CSS, tout le reste marche.
import * as THREE from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { REPORT, type System, type View, type Bar, type Who } from './iadata'
import { esc, srcHTML } from './charts'
import { canRender3D } from './journey'
import { engineAtlas, ai, ACOLS, AROWS } from './engine/atlas'
import './ia.css'

type Opts = { reduced: boolean; typo: (n: Node) => void }
const MAX = 32
const RAMP = ' .:-=+*#%@'
const WHO: Record<Who, string> = { ia: 'IA', outil: 'outil', humain: 'humain' }

const FRAG = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 outC;
uniform sampler2D uAtlas;
uniform vec2 uRes, uCell;
uniform vec4 uPlot;              // x, y, largeur, hauteur de la zone des barres (px de tampon, y vers le bas)
uniform float uV[${MAX}], uOn[${MAX}]; // hauteur (0..1) et éclat (0 : hors seuil, 1 : dedans)
uniform float uN, uSel, uHov, uT, uWaffle, uIdx[10];
uniform vec3 uAcc;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
// une case de l'image : (éclat du glyphe, liseré, allumée, choisie) ; p en px, y vers le bas
vec4 tower(vec2 p, vec2 c) {
  float w = uPlot.z / uN, q = (p.x - uPlot.x) / w; int i = int(floor(q));
  if (q < 0.0 || q >= uN) return vec4(0.0);
  float f = fract(q), pad = uN > 14.0 ? 0.13 : 0.17;
  if (uN < 7.0) { float half1 = min(0.33, 62.0 * uRes.y / 420.0 / w); pad = 0.5 - half1; }
  float hpx = uV[i] * uPlot.w, y = uPlot.y + uPlot.w - p.y;
  if (f < pad || f > 1.0 - pad || y < 0.0 || y > hpx) return vec4(0.0);
  float u = (f - pad) / (1.0 - 2.0 * pad), t = y / max(hpx, 1.0);
  // la tour prend la lumière à droite (le couchant), s'assombrit à gauche ; plus dense vers le haut
  float v = 0.26 + 0.34 * t + 0.26 * smoothstep(0.55, 1.0, u) - 0.12 * smoothstep(0.35, 0.0, u) + (vn(c * vec2(0.35, 0.5) + float(i) * 9.0) - 0.5) * 0.16;
  float px1 = uRes.y / 420.0;
  float edge = max(1.0 - smoothstep(2.0 * px1, 3.2 * px1, hpx - y), (1.0 - smoothstep(1.0 * px1, 2.0 * px1, (1.0 - u) * w * (1.0 - 2.0 * pad))) * 0.55);
  float pick = max(step(abs(float(i) - uSel), 0.5), step(abs(float(i) - uHov), 0.5) * 0.7);
  return vec4(clamp(v + pick * 0.2, 0.0, 1.0), edge, uOn[i], max(pick, 0.001));
}
vec4 waffle(vec2 p, vec2 c) {
  // deux carrés de cent cases, côte à côte : on compare deux surfaces d'un coup d'œil
  float w = uPlot.z / uN; int j = int(floor((p.x - uPlot.x) / w)); if (p.x < uPlot.x || j >= int(uN)) return vec4(0.0);
  float s = min(w * 0.88, uPlot.w) / 10.0; vec2 o = vec2(uPlot.x + (float(j) + 0.5) * w - s * 5.0, uPlot.y + uPlot.w - s * 10.0);
  vec2 q = (p - o) / s, i = floor(q), f = fract(q);
  if (q.x < 0.0 || q.y < 0.0 || q.x >= 10.0 || q.y >= 10.0 || min(f.x, f.y) < 0.08 || max(f.x, f.y) > 0.92) return vec4(0.0);
  float k = (9.0 - i.y) * 10.0 + i.x, on = step(k + 0.5, uV[j] * 100.0), pick = max(step(abs(float(j) - uSel), 0.5), step(abs(float(j) - uHov), 0.5) * 0.7);
  float m = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) - 0.08;
  return vec4(on > 0.5 ? 0.4 + 0.3 * f.x + 0.14 * vn(c * 0.5) + pick * 0.12 : 0.13, (1.0 - smoothstep(0.02, 0.07, m)) * 0.5 * on, on * uOn[j], max(pick * on, 0.001));
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 cells = max(vec2(1.0), floor(uRes / uCell)), cs = uRes / cells, q = px / cs, c = floor(q), f = fract(q);
  float base = uPlot.y + uPlot.w, below = px.y - base, H = uRes.y;
  // le ciel : la nuit du site en haut, la braise au ras de l'eau
  float up = clamp((base - px.y) / max(base, 1.0), 0.0, 1.0), side = smoothstep(-0.1, 1.05, px.x / uRes.x);
  vec3 sky = mix(vec3(0.33, 0.145, 0.22), vec3(0.068, 0.062, 0.165), smoothstep(0.0, 0.75, up));
  sky = mix(sky, vec3(0.62, 0.25, 0.16), exp(-up * 6.5) * side * 0.75);
  vec3 col = sky; float lum = 0.0; vec3 ink = vec3(0.0);
  vec4 T; float att = 1.0;
  if (below < 0.0) {
    T = uWaffle > 0.5 ? waffle(px, c) : tower(px, c);
    float st = vn(vec2(c.x * 0.06 + uT * 0.05, c.y * 0.5)); // traits de nuages, très bas
    lum = smoothstep(0.6, 0.95, st) * 0.3 * smoothstep(0.05, 0.35, up) * (1.0 - smoothstep(0.55, 0.95, up)); ink = sky * 2.1 + 0.03;
  } else {
    // l'eau : les mêmes tours à l'envers, ridées, qui s'éteignent
    float k = below / max(H - base, 1.0), cy = (c.y + 0.5) * cs.y;
    float rip = sin(cy * 0.33 * 420.0 / H + uT * 1.4) * 0.6 + sin(cy * 0.71 * 420.0 / H - uT * 1.9) * 0.4;
    vec2 m = vec2(px.x + rip * (1.5 + 5.0 * k) * H / 420.0, base - below * 2.6);
    T = uWaffle > 0.5 ? waffle(m, c) : tower(m, c); T.y = 0.0; att = (1.0 - k) * 0.62 * (0.8 + 0.3 * rip);
    col = mix(vec3(0.40, 0.17, 0.17), vec3(0.055, 0.05, 0.13), smoothstep(0.0, 0.85, k)); col = mix(col, col * vec3(1.35, 1.1, 0.95), side * (1.0 - k));
    lum = clamp(0.2 + 0.25 * rip, 0.0, 1.0) * (1.0 - k) * 0.55; ink = vec3(0.78, 0.4, 0.34);
  }
  if (T.x > 0.0) {
    vec3 off = mix(vec3(0.42, 0.40, 0.55), vec3(0.72, 0.69, 0.86), uWaffle), a = mix(off, uAcc, T.z);
    vec3 body = mix(vec3(0.05, 0.045, 0.11), a, 0.16 + 0.1 * T.w + 0.12 * T.x);
    col = mix(col, body, att); ink = mix(a, vec3(1.0), T.y * 0.55 + T.w * 0.12) * mix(0.75, 1.0, T.z); lum = mix(lum, T.x * mix(0.62 + 0.3 * uWaffle, 1.0, T.z), att);
    if (T.y > 0.0) col = mix(col, mix(a, vec3(1.0), 0.35), T.y * mix(0.5, 1.0, T.z));
  }
  float dn = h2(c) - 0.5; int lv = int(clamp(floor(lum * 10.0 + dn * 1.2), 0.0, 9.0));
  float gi = uIdx[lv]; vec2 ac = vec2(mod(gi, ${ACOLS}.0), floor(gi / ${ACOLS}.0));
  float g = textureLod(uAtlas, (ac + f * 0.86 + 0.07) / vec2(${ACOLS}.0, ${AROWS}.0), max(0.0, log2(48.0 / cs.y) - 0.6)).r;
  outC = vec4(mix(col, ink, min(1.0, g * 1.2) * smoothstep(0.02, 0.2, lum)), 1.0);
}`

/** La matière du graphique : un canvas WebGL, ou rien (les barres CSS prennent le relais). */
function scape(host: HTMLElement, reduced: boolean) {
  const u = {
    uAtlas: { value: null as THREE.Texture | null }, uRes: { value: new THREE.Vector2(1, 1) }, uCell: { value: new THREE.Vector2(4, 7) },
    uPlot: { value: new THREE.Vector4() }, uV: { value: new Array<number>(MAX).fill(0) }, uOn: { value: new Array<number>(MAX).fill(1) },
    uN: { value: 1 }, uSel: { value: -1 }, uHov: { value: -1 }, uT: { value: 0 }, uWaffle: { value: 0 },
    uIdx: { value: [...RAMP].map(ai) }, uAcc: { value: new THREE.Vector3(1, 1, 1) },
  }
  const goal = { v: new Array<number>(MAX).fill(0), on: new Array<number>(MAX).fill(1), acc: new THREE.Vector3(1, 1, 1), t0: 0 }
  let cv = document.createElement('canvas'), r: THREE.WebGLRenderer | null = null, quad: FullScreenQuad | null = null
  cv.setAttribute('aria-hidden', 'true'); host.prepend(cv)
  let visible = false, seen = reduced, raf = 0, last = 0, dropT = 0, fonts = false, plot = { x: 0, y: 0, w: 1, h: 1 }
  const ensure = () => {
    if (r || !fonts) return
    try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'low-power' }) } catch { return }
    r.outputColorSpace = THREE.LinearSRGBColorSpace
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
    u.uAtlas.value = engineAtlas(48)
    quad = new FullScreenQuad(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG, depthTest: false, depthWrite: false }))
    size()
  }
  const draw = () => { if (r && quad) { r.setRenderTarget(null); quad.render(r) } }
  const size = () => {
    if (!r) return
    const W = host.clientWidth, H = host.clientHeight, pr = r.getPixelRatio(), cell = (W < 600 ? 6 : 7) * pr
    if (!W || !H) return
    r.setSize(W, H, false)
    u.uRes.value.set(Math.floor(W * pr), Math.floor(H * pr)); u.uCell.value.set(cell * 0.62, cell)
    u.uPlot.value.set(plot.x * pr, plot.y * pr, plot.w * pr, plot.h * pr)
    draw()
  }
  /** Les barres montent l'une après l'autre ; un réglage les fait glisser vers leur nouvelle hauteur. */
  const ease = (dt: number, now: number) => {
    const k = 1 - Math.exp(-dt * 9), n = u.uN.value
    for (let i = 0; i < MAX; i++) {
      const go = seen && now - goal.t0 > (i / n) * 420
      if (go) u.uV.value[i] += (goal.v[i] - u.uV.value[i]) * k
      u.uOn.value[i] += (goal.on[i] - u.uOn.value[i]) * k
    }
    u.uAcc.value.lerp(goal.acc, k)
  }
  const snap = () => { u.uV.value = [...goal.v]; u.uOn.value = [...goal.on]; u.uAcc.value.copy(goal.acc); draw() }
  const loop = (now: number) => {
    raf = 0
    if (!visible || document.hidden || !r) return
    raf = requestAnimationFrame(loop)
    if (now - last < 1000 / 41) return
    const dt = Math.min(0.6, (now - last) / 1000); last = now // un appareil lent saute des images, jamais des données
    u.uT.value += Math.min(dt, 0.1); ease(dt, now); draw()
  }
  const wake = () => { ensure(); if (reduced) snap(); else if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(loop) } }
  const release = () => {
    if (!r) return
    cancelAnimationFrame(raf); raf = 0
    u.uAtlas.value?.dispose(); u.uAtlas.value = null
    ;(quad!.material as THREE.Material).dispose(); quad!.dispose(); quad = null
    r.dispose(); r.forceContextLoss(); r = null
    const fresh = cv.cloneNode(false) as HTMLCanvasElement; cv.replaceWith(fresh); cv = fresh
  }
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) wake() }, { rootMargin: '80px 0px' }).observe(host)
  new IntersectionObserver(([en]) => { if (en.intersectionRatio > 0.35 && !seen) { seen = true; goal.t0 = performance.now() } }, { threshold: [0, 0.35] }).observe(host)
  new IntersectionObserver(([en]) => { clearTimeout(dropT); if (!en.isIntersecting) dropT = window.setTimeout(release, 20000) }, { rootMargin: '150% 0px' }).observe(host)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) wake() })
  document.fonts.load('48px "Departure Mono"').catch(() => null).then(() => { fonts = true; if (visible) wake() })
  return {
    /** `fresh` : un autre jeu de données (les barres repartent de l'eau) ; sinon elles glissent */
    set(v: number[], on: boolean[], accent: string, waf: boolean, fresh: boolean) {
      for (let i = 0; i < MAX; i++) { goal.v[i] = v[i] ?? 0; goal.on[i] = on[i] === false ? 0 : 1; if (fresh) u.uV.value[i] = 0 }
      const h = parseInt(accent.slice(1), 16)
      goal.acc.set((h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255)
      u.uN.value = Math.max(1, v.length); u.uWaffle.value = waf ? 1 : 0
      if (fresh) goal.t0 = performance.now()
      if (!raf && !reduced) wake()
      if (reduced) snap()
    },
    /** quelqu'un manipule le rapport : les barres se montrent tout de suite */
    show() { seen = true },
    pick(sel: number, hov: number) { u.uSel.value = sel; u.uHov.value = hov; if (reduced) draw() },
    layout(p: typeof plot) { plot = p; size() },
  }
}

export function initIA(sec: HTMLElement, { reduced, typo }: Opts) {
  const root = sec.querySelector<HTMLElement>('#bi')!
  root.innerHTML = `
    <div class="bi-slice" role="tablist" aria-label="Choisir un projet">${REPORT.map((s) => `<button type="button" role="tab" id="bi-t-${s.id}" aria-controls="bi-p" data-id="${s.id}" style="--acc:${s.accent}"><b>${esc(s.name)}</b><span>${esc(s.what)}</span></button>`).join('')}</div>
    <div class="bi-body" id="bi-p" role="tabpanel">
      <figure class="bi-main">
        <figcaption><h3 class="bi-h"></h3><p class="bi-sub"></p></figcaption>
        <div class="bi-ctl"><div class="bi-views" role="group" aria-label="Choisir une vue"></div><label class="bi-line"><span class="bi-ll"></span><input type="range"><output></output></label></div>
        <div class="bi-plot"><div class="bi-ax" aria-hidden="true"></div><div class="bi-bars"></div><div class="bi-th" aria-hidden="true"><i></i></div><div class="bi-xl" aria-hidden="true"></div><div class="bi-tip" aria-hidden="true"></div></div>
        <p class="bi-read" aria-live="polite"></p>
      </figure>
      <div class="bi-side">
        <div class="bi-card bi-pick" aria-live="polite"><p class="bi-k"></p><p class="bi-v"></p><p class="bi-d"></p></div>
        <div class="bi-card bi-f0"><p class="bi-v"></p><p class="bi-d"></p></div>
        <div class="bi-card bi-f1"><p class="bi-v"></p><p class="bi-d"></p></div>
      </div>
      <ol class="bi-flow" aria-label="Qui fait quoi"></ol>
      <footer class="bi-foot"><p class="bi-src"></p><p class="bi-act"><button type="button" class="bi-tb" aria-expanded="false" aria-controls="bi-table">Voir les données</button><a class="bi-go"></a></p></footer>
      <div class="bi-table" id="bi-table" hidden tabindex="0" role="region" aria-label="Les données du graphique"></div>
    </div>`
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!
  const plotEl = $('.bi-plot'), barsEl = $('.bi-bars'), tip = $('.bi-tip'), th = $('.bi-th'), range = $<HTMLInputElement>('.bi-line input'), out = $<HTMLOutputElement>('.bi-line output')
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.bi-slice button')]
  const gl = canRender3D() ? scape(plotEl, reduced) : null
  root.classList.toggle('flat', !gl)

  let sys: System = REPORT[0], view: View = sys.views[0], bars: Bar[] = view.bars, sel = view.sel, hov = -1, lv = 0
  const memo = new Map<string, { sel: number; lv: number }>() // un réglage survit quand on change de projet et qu'on revient
  const text = (el: Element, s: string) => { el.textContent = s; typo(el) }

  // ---------- la géométrie, partagée par le shader et le texte ----------
  const geo = () => {
    const W = plotEl.clientWidth, H = plotEl.clientHeight, nw = W < 600
    const x = nw ? 40 : 56, y = nw ? 28 : 34, h = H * (view.kind === 'waffle' ? 0.8 : 0.79) - y
    return { x, y, w: W - x - (nw ? 12 : 28), h, H, W, nw }
  }
  const place = () => {
    const g = geo()
    if (g.W < 10) return
    gl?.layout({ x: g.x, y: g.y, w: g.w, h: g.h })
    plotEl.style.setProperty('--x', g.x + 'px'); plotEl.style.setProperty('--y', g.y + 'px'); plotEl.style.setProperty('--w', g.w + 'px'); plotEl.style.setProperty('--h', g.h + 'px')
    // les étiquettes du bas : jamais deux qui se touchent (la dernière est gardée, on efface en remontant)
    const xl = [...$('.bi-xl').children] as HTMLElement[]
    xl.forEach((e) => { e.style.visibility = '' })
    let left = Infinity
    for (const e of xl.reverse()) { const b = e.getBoundingClientRect(); if (b.right > left - 8) e.style.visibility = 'hidden'; else left = b.left }
  }

  // ---------- ce qui dépend du réglage et de la sélection ----------
  const oks = () => bars.map((b, i) => (view.kind === 'waffle' ? i > 0 : !view.line || view.line.ok(b, i, lv))) // (la méthode simple reste grise)
  function paint(fresh = false) {
    const ok = oks()
    gl?.set(bars.map((b) => b.v / view.max), ok, sys.accent, view.kind === 'waffle', fresh)
    gl?.pick(sel, hov)
    ;[...barsEl.children].forEach((el, i) => {
      const b = el as HTMLElement
      b.style.setProperty('--v', String(bars[i].v / view.max))
      b.classList.toggle('off', !ok[i])
      b.setAttribute('aria-pressed', String(i === sel))
      b.setAttribute('aria-label', `${bars[i].full} : ${bars[i].shown}`)
    })
    const b = bars[sel]
    text($('.bi-pick .bi-k'), b.full); text($('.bi-pick .bi-v'), b.shown); text($('.bi-pick .bi-d'), b.d)
    if (view.line) {
      th.style.setProperty('--t', String(lv / view.max))
      th.querySelector('i')!.textContent = view.line.show(lv)
      out.textContent = view.line.show(lv); typo(out)
      range.setAttribute('aria-valuetext', view.line.show(lv))
      text($('.bi-read'), view.line.read(lv, bars))
    } else text($('.bi-read'), view.note ?? '')
    memo.set(sys.id + view.id, { sel, lv })
  }
  function showTip(i: number) {
    hov = i
    gl?.pick(sel, i)
    tip.classList.toggle('on', i >= 0 && view.kind === 'bars')
    if (i < 0 || view.kind !== 'bars') return
    const g = geo(), b = bars[i]
    tip.innerHTML = `<b>${esc(b.shown)}</b> ${esc(b.full)}`; typo(tip)
    const w = tip.offsetWidth, cx = g.x + (g.w * (i + 0.5)) / bars.length
    tip.style.transform = `translate(${Math.min(g.W - w - 8, Math.max(8, cx - w / 2)).toFixed(0)}px, ${Math.max(4, g.y + g.h * (1 - b.v / view.max) - tip.offsetHeight - 10).toFixed(0)}px)`
  }

  // ---------- une autre vue, un autre projet ----------
  function table() {
    $('.bi-table').innerHTML = `<table><caption>${esc(view.sub)}</caption><thead><tr><th scope="col">Repère</th><th scope="col">Valeur</th><th scope="col">Détail</th></tr></thead><tbody>${bars.map((b) => `<tr><th scope="row">${esc(b.full)}</th><td>${esc(b.shown)}</td><td>${esc(b.d)}</td></tr>`).join('')}</tbody></table>`
    typo($('.bi-table'))
  }
  function setView(v: View) {
    view = v
    const m = memo.get(sys.id + v.id)
    lv = m?.lv ?? v.line?.def ?? 0; sel = m?.sel ?? v.sel; hov = -1
    bars = v.at ? v.at(lv) : v.bars
    plotEl.classList.toggle('waf', v.kind === 'waffle')
    tip.classList.remove('on')
    text($('.bi-h'), v.title); text($('.bi-sub'), v.sub)
    $('.bi-ax').innerHTML = v.kind === 'waffle' ? '' : v.ticks.map((t) => `<span style="--t:${t / v.max}">${esc(v.tick(t))}</span>`).join('')
    typo($('.bi-ax'))
    barsEl.innerHTML = bars.map((_, i) => `<button type="button" data-i="${i}" tabindex="${i === sel ? 0 : -1}"></button>`).join('')
    barsEl.style.setProperty('--n', String(bars.length))
    $('.bi-xl').innerHTML = bars.map((b, i) => (b.l ? `<span style="--c:${(i + 0.5) / bars.length}">${esc(b.l)}</span>` : '')).join('')
    typo($('.bi-xl'))
    $('.bi-line').hidden = th.hidden = !v.line
    if (v.line) { text($('.bi-ll'), v.line.label); range.min = String(v.line.min); range.max = String(v.line.max); range.step = String(v.line.step); range.value = String(lv) }
    root.querySelectorAll('.bi-views button').forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.v === v.id)))
    $('.bi-src').innerHTML = `Source : ${srcHTML(v.src)}.${v.line && v.note ? ' ' + esc(v.note) : ''}`; typo($('.bi-src'))
    table(); place(); paint(true)
  }
  function setSys(id: string, focus = false, touched = true) {
    if (touched) gl?.show()
    sys = REPORT.find((s) => s.id === id)!
    root.style.setProperty('--acc', sys.accent)
    for (const t of tabs) { const on = t.dataset.id === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus() }
    $('.bi-body').setAttribute('aria-labelledby', 'bi-t-' + id)
    const vs = $('.bi-views')
    vs.hidden = sys.views.length < 2
    vs.innerHTML = sys.views.map((v) => `<button type="button" data-v="${v.id}">${esc(v.tab ?? '')}</button>`).join('')
    sys.facts.forEach(([v, l], i) => { text($(`.bi-f${i} .bi-v`), v); text($(`.bi-f${i} .bi-d`), l) })
    $('.bi-flow').innerHTML = sys.steps.map(([w, t, p]) => `<li class="w-${w}"><span class="bi-w">${WHO[w]}</span><b>${esc(t)}</b><p>${esc(p)}</p></li>`).join('')
    typo($('.bi-flow'))
    const go = $<HTMLAnchorElement>('.bi-go'); go.href = '#projet/' + sys.id; go.textContent = `Ouvrir ${sys.name}`
    setView(sys.views[0])
  }

  // ---------- les gestes ----------
  $('.bi-slice').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) setSys(b.dataset.id!) })
  $('.bi-slice').addEventListener('keydown', (e) => {
    const k = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!k) return
    e.preventDefault(); e.stopPropagation(); setSys(REPORT[(REPORT.indexOf(sys) + k + REPORT.length) % REPORT.length].id, true)
  })
  $('.bi-views').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) setView(sys.views.find((v) => v.id === b.dataset.v)!) })
  const choose = (i: number, focus = false) => {
    sel = i; paint()
    ;[...barsEl.children].forEach((el, k) => { (el as HTMLElement).tabIndex = k === i ? 0 : -1; if (k === i && focus) (el as HTMLElement).focus() })
  }
  barsEl.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) choose(+b.dataset.i!) })
  barsEl.addEventListener('keydown', (e) => {
    const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!k) return
    e.preventDefault(); e.stopPropagation(); choose(Math.min(bars.length - 1, Math.max(0, sel + k)), true)
  })
  barsEl.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') { const b = (e.target as HTMLElement).closest('button'); if (b) showTip(+b.dataset.i!) } })
  barsEl.addEventListener('pointerleave', () => showTip(-1))
  barsEl.addEventListener('focusin', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b?.matches(':focus-visible')) showTip(+b.dataset.i!) })
  barsEl.addEventListener('focusout', () => showTip(-1))
  const setLine = (v: number) => {
    const L = view.line!
    lv = Math.min(L.max, Math.max(L.min, Math.round(v / L.step) * L.step)); range.value = String(lv)
    if (view.at) { bars = view.at(lv); table() }
    paint()
  }
  range.addEventListener('input', () => setLine(+range.value))
  // le trait se saisit aussi directement dans le graphique
  th.addEventListener('pointerdown', (e) => {
    e.preventDefault(); th.setPointerCapture(e.pointerId); th.classList.add('drag')
    const mv = (m: PointerEvent) => { const g = geo(), y = m.clientY - plotEl.getBoundingClientRect().top; setLine((1 - (y - g.y) / g.h) * view.max) }
    const up = () => { th.classList.remove('drag'); th.removeEventListener('pointermove', mv); th.removeEventListener('pointerup', up); th.removeEventListener('pointercancel', up) }
    th.addEventListener('pointermove', mv); th.addEventListener('pointerup', up); th.addEventListener('pointercancel', up)
  })
  $('.bi-tb').addEventListener('click', () => { const t = $('.bi-table'), b = $('.bi-tb'); t.hidden = !t.hidden; b.setAttribute('aria-expanded', String(!t.hidden)); b.textContent = t.hidden ? 'Voir les données' : 'Masquer les données' })
  new ResizeObserver(place).observe(plotEl)
  setSys(REPORT[0].id, false, false)
}
