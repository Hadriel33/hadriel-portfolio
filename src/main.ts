// Orchestration du site. Règles de DA : .claude/skills/da-monde-en-glyphes/SKILL.md
// La scène collante (#stage) est pilotée par la position du scroll (p de 0 à 1) : rien n'y dépend du temps,
// sauf la vie ambiante. Les sections suivantes apparaissent une fois, à l'entrée dans l'écran.
import Lenis from 'lenis'
import '@fontsource-variable/mona-sans/wdth.css'
import '@fontsource/departure-mono/400.css'
import { PROJECTS, MORE, CV, PERSON, LAYERS, AI_STEPS, AI_STACK, AGENT_RUN, DATA_STORIES } from './content'
import { initWorld, travelU, passage, seg, T } from './world'
import { initMascot } from './mascot'
import { initCursor } from './cursor'

const $ = <E extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<E>(s)!
const $$ = <E extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<E>(s)]
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ss = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t) }
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const pad = (n: number) => String(n).padStart(2, '0')
const GLYPHS = '.:-=+*01x#%@'

// ---------- boot : on compte en binaire jusqu'à 100 ----------
{
  const boot = $('#boot'), bits = $('#boot-bits'), n = $('#boot-n')
  const rows = Math.ceil(innerHeight / 14), cols = Math.ceil(innerWidth / 6.6)
  const line = () => Array.from({ length: cols }, () => (Math.random() < 0.5 ? '0' : '1')).join('')
  const start = performance.now(), dur = reduced ? 0 : 1300
  const tick = (t: number) => {
    const k = Math.min(1, (t - start) / Math.max(1, dur))
    n.textContent = String(Math.round(k * 100)).padStart(3, '0')
    bits.textContent = Array.from({ length: rows }, line).join('\n')
    if (k < 1) requestAnimationFrame(tick)
    else setTimeout(() => boot.classList.add('off'), 120)
  }
  requestAnimationFrame(tick)
}

// ---------- utilitaires de texte ----------
/** Brouille un texte en glyphes de la rampe. q = 0 : texte net ; q = 1 : tout brouillé.
 *  Le décodage va de gauche à droite, comme une ligne qui s'imprime dans un jeu. */
function scramble(el: HTMLElement, text: string, q: number) {
  const key = q <= 0.001 ? 'net' : `${q.toFixed(2)}|${(performance.now() / 70) | 0}`
  if (el.dataset.k === key) return
  el.dataset.k = key
  if (key === 'net') { el.textContent = text; return }
  const n = text.length, cut = (1 - q) * n
  let out = ''
  for (let j = 0; j < n; j++) {
    const ch = text[j]
    out += ch === ' ' || j < cut ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]
  }
  el.textContent = out
}
/** Fait compter le premier nombre d'un libellé (« 64 388 », « 7,06 % », « ~190 ») de 0 à sa valeur. */
function countText(v: string, c: number) {
  if (c >= 1 || !/^[~×\d]/.test(v)) return v
  const m = v.match(/\d[\d\s]*(?:[.,]\d+)?/)
  if (!m) return v
  const raw = m[0].trim(), dec = (raw.split(/[.,]/)[1] || '').length
  const num = parseFloat(raw.replace(/\s/g, '').replace(',', '.'))
  const s = (num * c).toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec }).replace(/[  ]/g, ' ')
  return v.replace(raw, s)
}

// ---------- acte 1 : titre lettre par lettre ----------
const words = $$('.title .w')
let ci = 0
words.forEach((w) => { w.innerHTML = [...(w.textContent || '')].map((c) => `<span class="c" style="--i:${ci++}">${esc(c)}</span>`).join('') })

// étiquettes des couches de l'objet (HUD reliée à chaque plaque)
const hud = $('#hud')
// Comme les plaques du cerveau de Biped : les étiquettes se rangent en colonne, hors de l'objet, et un trait
// relie chacune à sa couche. Elles ne suivent pas l'objet (illisible quand il tourne) : seul le trait le suit.
hud.innerHTML = `<svg class="leads" aria-hidden="true">${LAYERS.map(() => '<path d=""/>').join('')}</svg>` + LAYERS.map((L, i) => `<div class="tag" data-i="${i}">
  <div class="tag-box"><b style="background:${L.color}"></b><span>${esc(L.label)}</span><small>${esc(L.stat)}</small></div></div>`).join('')
const tags = $$('.tag', hud)
const leads = [...hud.querySelectorAll('path')]

// ---------- acte 2 : fiches, épingles, minimap ----------
const N = PROJECTS.length
$('#panels').innerHTML = PROJECTS.map((p, i) => `
  <article class="panel" style="--bg:${p.bg};--ink2:${p.ink};--acc:${p.accent}" aria-label="${esc(p.title)}">
    <div class="sheet">
      <p class="kind"><span class="no">${pad(i + 1)} / ${pad(N)}</span> ${esc(p.kind)}</p>
      <h3 class="ttl">${esc(p.title)}</h3>
      <div class="row">
        <div><p class="pitch2">${esc(p.pitch)}</p>
        <ul>${p.did.slice(0, 3).map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div>
        ${p.shot ? `<div class="shot${p.wide ? ' wide' : ''}"><img src="${p.shot}" alt="Capture de ${esc(p.title)}" loading="lazy" decoding="async"></div>` : ''}
      </div>
      <div class="figs">${p.figures.map((f) => `<div><b data-v="${esc(f.v)}">${esc(f.v)}</b><span>${esc(f.l)}</span></div>`).join('')}</div>
      <div class="chips">${p.stack.map((s) => `<span>${esc(s)}</span>`).join('')}</div>
      ${p.link ? `<a class="plink" href="${p.link.href}" rel="noopener" target="_blank">${esc(p.link.label)}</a>` : ''}
    </div>
  </article>`).join('')
const panels = $$('.panel').map((el, i) => ({
  el, sheet: $('.sheet', el), ttl: $('.ttl', el), shot: el.querySelector<HTMLElement>('.shot'),
  figs: $$('.figs b', el), title: PROJECTS[i].title,
}))

$('#pins').innerHTML = PROJECTS.map((p) => `<div class="pin" style="--acc:${p.accent};--bg:${p.bg}"><span>${esc(p.title)}</span></div>`).join('')
const pins = $$('.pin')

const big = document.createElement('div')
big.className = 'bignum'
big.setAttribute('aria-hidden', 'true')
$('#a-travel').prepend(big)

const SHORT = ['Écho', 'Post-it', 'Snipe', 'Smash', 'Rhinov', 'MaCoque']
$('#minimap').innerHTML = PROJECTS.map((_, i) => `<span class="n"><i>${SHORT[i] ?? ''}</i></span>${i < N - 1 ? '<span class="seg"><b></b></span>' : ''}`).join('')
const mmNodes = $$('#minimap .n'), mmSegs = $$('#minimap .seg')

// ---------- monde ----------
let cellTxt = ''
const readout = $('#readout')
const world = initWorld($('#gl'), (s) => {
  if (readout.textContent !== s) readout.textContent = s
  cellTxt = s.split('cellule ')[1] || ''
})

// ---------- pilotage au scroll ----------
const stage = $('#stage')
const aRise = $('#a-rise'), aTravel = $('#a-travel'), aZoom = $('#a-zoom'), zoomCell = $('#zoom-cell')
const rail = $$('#rail li')
let act = ''
const setAct = (a: string) => { if (a === act) return; act = a; dispatchEvent(new CustomEvent('act', { detail: a })); rail.forEach((li) => li.classList.toggle('on', li.dataset.a === a)) }

function stageP() {
  const r = stage.getBoundingClientRect()
  return clamp(-r.top / (r.height - innerHeight))
}

function frame() {
  const p = stageP()
  world.setProgress(p)
  const H = innerHeight, W = innerWidth
  const rise = seg(p, 'rise'), open = seg(p, 'open'), go = ss(seg(p, 'go')), z = ss(seg(p, 'zoom'))

  // acte 1 : tout monte, puis sort par le haut (chaque mot un peu plus vite : parallaxe verticale)
  aRise.style.setProperty('--rise', rise.toFixed(3))
  aRise.style.setProperty('--go', go.toFixed(3))
  aRise.style.visibility = go >= 1 ? 'hidden' : ''
  words.forEach((w, i) => (w.style.transform = `translateY(${(-go * H * 0.35 * i).toFixed(1)}px)`))
  aRise.style.setProperty('--open', open.toFixed(3))
  const tagK = ss((open - 0.2) / 0.45) * clamp(1 - go * 3)
  const narrow = W < 760
  const colX = narrow ? 16 : W - Math.max(16, W * 0.05) - 260
  const y0 = narrow ? H * 0.56 : H * 0.2, y1 = narrow ? H * 0.9 : H * 0.8
  tags.forEach((t, i) => {
    const k = clamp(tagK * 1.6 - i * 0.08)
    t.style.opacity = k.toFixed(3)
    const ty = y0 + ((y1 - y0) * i) / (tags.length - 1)
    t.style.transform = `translate(${(colX + (1 - k) * 24).toFixed(1)}px, ${ty.toFixed(1)}px)`
    const s = k > 0 ? world.layerScreen(i) : null
    // trait : de la couche à l'étiquette, avec un coude horizontal juste avant la plaque
    if (s && !narrow) {
      const ex = colX - 6, mx = ex - 28
      leads[i].setAttribute('d', `M${s.x.toFixed(1)} ${s.y.toFixed(1)} L${mx.toFixed(1)} ${ty.toFixed(1)} L${ex.toFixed(1)} ${ty.toFixed(1)}`)
      leads[i].style.opacity = k.toFixed(3)
    } else leads[i].style.opacity = '0'
  })

  // acte 2 : travelling, une fiche par monument
  const u = travelU(p)
  const travelOn = go * (1 - ss(z * 5))
  aTravel.style.opacity = travelOn.toFixed(3)
  aTravel.style.visibility = travelOn <= 0.001 ? 'hidden' : ''
  if (travelOn > 0.001) {
    panels.forEach((P, i) => {
      const d = u - i
      // arrivée (d de -0,45 à -0,1) puis départ (d de 0,12 à 0,45)
      const e = i === 0 ? 1 : ss((d + 0.45) / 0.35)
      const x = i === N - 1 ? 0 : ss((d - 0.12) / 0.33)
      const vis = e * (1 - x)
      P.el.style.opacity = Math.min(1, vis * 1.5).toFixed(3)
      P.el.classList.toggle('on', vis > 0.6)
      if (vis <= 0.001) { P.el.style.visibility = 'hidden'; return }
      P.el.style.visibility = ''
      P.el.style.transform = `translate(${(-x * 140).toFixed(1)}px, ${((1 - e) * 70).toFixed(1)}px)`
      P.sheet.style.setProperty('--hide', (1 - e).toFixed(3))
      P.sheet.style.setProperty('--out', x.toFixed(3))
      if (P.shot) P.shot.style.transform = `translate(${((1 - e) * 60 - x * 40).toFixed(1)}px, 0) rotate(${((P.shot.classList.contains('wide') ? -2 : 3) + (1 - e) * 10).toFixed(2)}deg)`
      // titre : décodé à l'arrivée, rebrouillé au départ
      const q = reduced ? 0 : Math.max(1 - (i === 0 ? ss((go - 0.5) / 0.5) : ss((d + 0.3) / 0.25)), x)
      scramble(P.ttl, P.title, q)
      // repos : les chiffres comptent
      const c = reduced ? 1 : (i === 0 ? ss((go - 0.6) / 0.4) : ss((d + 0.2) / 0.22))
      P.figs.forEach((b) => { const t = countText(b.dataset.v!, c); if (b.textContent !== t) b.textContent = t })
    })
    // épingles au-dessus des monuments
    pins.forEach((pin, i) => {
      const k = clamp(1 - Math.abs(u - i) * 2.6) * go
      pin.style.opacity = k.toFixed(3)
      if (k > 0) { const s = world.project(i); pin.style.transform = `translate(${s.x.toFixed(1)}px, ${(s.y - (1 - k) * 36).toFixed(1)}px)` }
    })
    // grand numéro du projet suivant qui traverse l'écran pendant le passage
    const i0 = Math.floor(u), k = u - i0, pa = passage(u) * go
    if (!reduced && pa > 0.02 && i0 < N - 1) {
      big.textContent = pad(i0 + 2)
      big.style.color = PROJECTS[i0 + 1].accent
      big.style.opacity = Math.min(1, pa * 1.6).toFixed(3)
      big.style.transform = `translate(${(W * (1.05 - k * 1.7)).toFixed(1)}px, -50%)`
    } else big.style.opacity = '0'
    // minimap
    mmNodes.forEach((n, i) => n.classList.toggle('on', u >= i - 0.15))
    mmSegs.forEach((s, i) => s.style.setProperty('--f', clamp(u - i).toFixed(3)))
  }

  // acte 3 : la plongée
  const zk = ss((z - 0.12) / 0.2) * (1 - ss((z - 0.72) / 0.2))
  aZoom.style.opacity = zk.toFixed(3)
  aZoom.style.transform = `scale(${(0.92 + z * 0.16).toFixed(3)})`
  readout.style.opacity = String(1 - ss(z * 3))
  if (zk > 0) zoomCell.textContent = `cellule ${cellTxt} · la grille s’affine`

  setAct(p < T.go[0] ? 'rise' : p < T.zoom[0] ? 'travel' : 'zoom')
}

// ---------- salle de contrôle ----------
const pct = (v: number, c = 'var(--lime)') => `<div class="g100" role="img" aria-label="${v} sur 100" style="--c:${c}" data-v="${v}">${'<span>0</span>'.repeat(100)}</div>`
const hub = DATA_STORIES.find((d) => d.id === 'hubspot')!, paid = DATA_STORIES.find((d) => d.id === 'paid')!
$('#tiles').innerHTML = `
  <article class="tile t-agent">
    <h3>Écho au travail : un lundi, 7 h</h3>
    <p class="src">rejeu illustratif · codes clients pseudonymisés</p>
    <div class="console" id="console" aria-live="off"></div>
    <div class="agent-meta"><span><b>302</b> tests</span><span><b>47</b> cas évalués</span><span>validation <b>humaine</b> avant tout envoi</span></div>
  </article>
  <article class="tile">
    <h3>Fiabilité de l’agent</h3>
    <p class="src">Écho · 47 cas d’évaluation</p>
    <p class="big"><span data-count="98">98</span> %</p>
    <div class="step"><svg viewBox="0 0 200 100" preserveAspectRatio="none"><path d="M0 70 H70 V40 H130 V6 H200"/></svg></div>
    <p class="src">64 % au départ, 93 % sur un jeu de test séparé</p>
  </article>
  <article class="tile">
    <h3>Le paid amène du trafic, pas des achats</h3>
    <p class="src">Rhinov · insights ads</p>
    <p class="big">${paid.series[0].v} <small>→</small> ${paid.series[1].v} <small>%</small></p>
    <div class="bars">
      <div class="b"><span>${esc(paid.series[0].label)}</span><span class="tr"><i style="--w:${paid.series[0].v}%;--c:#ff2bd6"></i></span><span class="v">${paid.series[0].v} %</span></div>
      <div class="b"><span>${esc(paid.series[1].label)}</span><span class="tr"><i style="--w:${paid.series[1].v}%"></i></span><span class="v">${paid.series[1].v} %</span></div>
    </div>
  </article>
  <article class="tile t-wide">
    <h3>Compagnon IA de Rhinov</h3>
    <p class="src">inventaire des conversations · Rhinov</p>
    <div class="counters">
      <div><b><span data-count="64388">64 388</span></b><span>conversations analysées</span></div>
      <div><b><span data-count="7.06" data-dec="2">7,06</span> %</b><span>conversion</span></div>
      <div><b><span data-count="4.17" data-dec="2">4,17</span> / 5</b><span>note moyenne</span></div>
    </div>
  </article>
  <article class="tile t-wide">
    <h3>${esc(hub.title)}</h3>
    <p class="src">${esc(hub.note)} 1 glyphe = 1 %.</p>
    <div class="pair">
      <div><b class="lbl">${hub.series[0].v} % · ${esc(hub.series[0].label)}</b>${pct(hub.series[0].v)}</div>
      <div><b class="lbl">${hub.series[1].v} % · ${esc(hub.series[1].label)}</b>${pct(hub.series[1].v, '#ff2bd6')}</div>
    </div>
  </article>
  <article class="tile">
    <h3>Post-it campus : le tri « Pour moi »</h3>
    <p class="src">banc d’évaluation · deck Post-it campus</p>
    <p class="big">97 <small>%</small></p>
    <div class="bars">
      <div class="b"><span>Avec l’IA</span><span class="tr"><i style="--w:97%"></i></span><span class="v">97 %</span></div>
      <div class="b"><span>Mots-clés</span><span class="tr"><i style="--w:73%;--c:#6edaff"></i></span><span class="v">73 %</span></div>
      <div class="b"><span>Modération</span><span class="tr"><i style="--w:94%;--c:#ff2bd6"></i></span><span class="v">94 %</span></div>
    </div>
  </article>
  <article class="tile">
    <h3>Smash : le moteur</h3>
    <p class="src">rythme du serveur, 60 images par seconde (visualisation)</p>
    <div class="tickm" id="tickm" aria-hidden="true">${'<i></i>'.repeat(60)}</div>
    <p class="big">60 <small>i/s</small></p>
  </article>
  <article class="tile t-wide">
    <h3>Padel Snipe en ligne</h3>
    <p class="src">padelsnipe.com · décembre 2026</p>
    <div class="counters">
      <div><b>~<span data-count="190">190</span></b><span>comptes</span></div>
      <div><b><span data-count="60">60</span></b><span>clubs connectés</span></div>
      <div><b><span data-count="5">5</span></b><span>langues</span></div>
    </div>
  </article>
  <article class="tile t-wide">
    <h3>Construire avec l’IA, et le prouver</h3>
    <p class="src">historique Git et suites de tests</p>
    <div class="counters">
      <div><b>~<span data-count="2990">2 990</span></b><span>commits sur Padel Snipe</span></div>
      <div><b><span data-count="302">302</span></b><span>tests sur Écho</span></div>
      <div><b><span data-count="112">112</span></b><span>tests sur Post-it campus</span></div>
    </div>
  </article>`

function countUp(el: HTMLElement) {
  const to = parseFloat(el.dataset.count!), dec = +(el.dataset.dec || 0)
  if (reduced) return
  const t0 = performance.now(), dur = 1400
  const step = (t: number) => {
    const k = ss((t - t0) / dur)
    el.textContent = (to * k).toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec }).replace(/[  ]/g, ' ')
    if (k < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
function fillGrid(g: HTMLElement) {
  const v = +g.dataset.v!, cells = [...g.children] as HTMLElement[]
  let k = reduced ? 100 : 0
  const paint = () => cells.forEach((c, j) => { const on = j < Math.min(v, k); c.textContent = on ? '1' : '0'; c.classList.toggle('on', on) })
  if (reduced) return paint()
  const t = setInterval(() => { k += 4; paint(); if (k >= 100) clearInterval(t) }, 28)
}

// console de l'agent : les lignes arrivent une à une, la réponse de l'IA s'écrit
const cons = $('#console')
async function playRun() {
  cons.innerHTML = ''
  const wait = (ms: number) => new Promise((r) => setTimeout(r, reduced ? 0 : ms))
  for (const L of AGENT_RUN) {
    const el = document.createElement('div')
    el.className = `l ${L.t}`
    cons.appendChild(el)
    requestAnimationFrame(() => el.classList.add('on'))
    if (L.t === 'ai' && !reduced) {
      for (let j = 1; j <= L.s.length; j += 2) { el.textContent = L.s.slice(0, j); await wait(14) }
    }
    el.textContent = L.s
    await wait(L.t === 'tool' ? 520 : L.t === 'wait' ? 1100 : 800)
  }
  const cur = document.createElement('span')
  cur.className = 'cur'
  cons.appendChild(cur)
}

// tic du moteur : une barre de plus par image affichée, 60 barres par tour
const tickBars = $$('#tickm i')
let tickOn = false, tickI = 0
function tickLoop() { if (!tickOn) return; tickBars[tickI % 60].classList.remove('on'); tickI++; tickBars[tickI % 60].classList.add('on'); requestAnimationFrame(tickLoop) }

const io = new IntersectionObserver((ens) => ens.forEach((en) => {
  const el = en.target as HTMLElement
  if (el.id === 'tickm') { const was = tickOn; tickOn = en.isIntersecting && !reduced; if (tickOn && !was) tickLoop(); return }
  if (el.id === 'console') { if (en.isIntersecting && !cons.childElementCount) playRun(); return }
  if (!en.isIntersecting || el.classList.contains('in')) return
  el.classList.add('in')
  $$('[data-count]', el).forEach(countUp)
  $$('.g100', el).forEach(fillGrid)
}), { threshold: 0.25 })
$$('.tile').forEach((t, i) => { t.classList.add('up'); t.style.setProperty('--k', String(i % 4)); io.observe(t) })
io.observe($('#tickm'))
io.observe(cons)

// ---------- méthode IA ----------
$('#loop').innerHTML = AI_STEPS.map((s, i) => `<li class="up" style="--k:${i}"><b>${esc(s.k)}</b><p>${esc(s.v)}</p></li>`).join('')
$('#ai-stack').innerHTML = AI_STACK.map((s) => `<span>${esc(s)}</span>`).join('')

// ---------- autres travaux ----------
$('#more').innerHTML = MORE.map((m, i) => `<article class="up" style="--k:${i % 3}"><h3>${esc(m.title)}</h3><p class="k">${esc(m.kind)}</p><p>${esc(m.text)}</p><span class="t">${esc(m.tag)}</span></article>`).join('')

// ---------- CV ----------
$('#cv-sheet').innerHTML = `
  <div class="cv-id">
    <h2>${esc(PERSON.first)}<br>${esc(PERSON.last)}</h2>
    <p class="role2">${esc(CV.title)}</p>
    <p>${esc(CV.about)}</p>
    <div class="actions"><a class="btn" href="./cv.html">CV A4 à télécharger</a><a class="btn ghost" href="#contact">Me contacter</a></div>
  </div>
  <div>
    <table class="specs"><caption>Expérience</caption>${CV.work.map((w) => `<tr><th>${esc(w.when)}</th><td>${esc(w.what)}<small>${esc(w.where)}${w.text ? ` · ${esc(w.text)}` : ''}</small></td></tr>`).join('')}</table>
    <table class="specs"><caption>Formation</caption>${CV.education.map((w) => `<tr><th>${esc(w.when)}</th><td>${esc(w.what)}${w.where ? `<small>${esc(w.where)}</small>` : ''}</td></tr>`).join('')}</table>
    <table class="specs"><caption>Compétences</caption>${CV.skills.map((s) => `<tr><th>${esc(s.k)}</th><td>${esc(s.v)}</td></tr>`).join('')}</table>
    <table class="specs"><caption>Et encore</caption><tr><th>Certifications</th><td>${CV.certs.map((c) => `${esc(c.l)} ${esc(c.v)}`).join(', ')}</td></tr><tr><th>Intérêts</th><td>${CV.interests.map(esc).join(', ')}</td></tr></table>
  </div>`

// apparitions simples hors scène
const upIO = new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); upIO.unobserve(en.target) } }), { threshold: 0.15 })
$$('.up:not(.tile)').forEach((el) => upIO.observe(el))
new IntersectionObserver(([en]) => { if (en.isIntersecting) $('#loop').classList.add('in') }, { threshold: 0.3 }).observe($('#loop'))

// ---------- scroll fluide, liens vers une position de la scène ----------
const lenis = reduced ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.85 })
$$<HTMLAnchorElement>('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const pAttr = a.dataset.p
  const el = document.querySelector<HTMLElement>(a.getAttribute('href')!)
  const target: number | HTMLElement | null = pAttr != null ? stage.offsetTop + parseFloat(pAttr) * (stage.offsetHeight - innerHeight) : el
  if (target == null) return
  e.preventDefault()
  if (lenis) lenis.scrollTo(target, { duration: 1.6 })
  else if (typeof target === 'number') scrollTo(0, target)
  else target.scrollIntoView()
}))
function raf(t: number) { lenis?.raf(t); frame(); requestAnimationFrame(raf) }
requestAnimationFrame(raf)

// Typographie française : espace insécable avant « : ; ? ! % » et à l'intérieur des guillemets,
// pour qu'un signe ne se retrouve jamais seul en début de ligne.
{
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const skip = new Set(['SCRIPT', 'STYLE', 'PRE'])
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (skip.has(n.parentElement?.tagName || '')) continue
    const t = n.nodeValue!
    const f = t.replace(/ ([:;?!%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/ (→)/g, '\u00a0$1')
    if (f !== t) n.nodeValue = f
  }
}

initMascot($('#mascot-layer'))
initCursor(() => world.cell())
