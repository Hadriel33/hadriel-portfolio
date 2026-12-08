import Lenis from 'lenis'
import { PROJECTS, MORE, DATA_STORIES, CV, PERSON, type Project } from './content'
import { initHero } from './hero'
import { initMascot } from './mascot'
import { initArcade } from './arcade'

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------- boot : on compte en binaire jusqu'à 100 ----------
{
  const boot = $('#boot'), bits = $('#boot-bits'), n = $('#boot-n')
  const rows = Math.ceil(innerHeight / 15), cols = Math.ceil(innerWidth / 7.3)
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

// ---------- projets ----------
function visual(p: Project) {
  switch (p.visual) {
    case 'echo':
      return `<div class="v-title">Lundi 7 h · récap</div>
        <div class="dial" style="--p:72"><b>72</b></div>
        <div class="v-row"><span>E-018 · risque</span><span>élevé</span></div>
        <div class="v-row"><span>Temps fort</span><span>Octobre Rose</span></div>
        <div class="v-row"><span>Brouillon</span><span>à valider</span></div>`
    case 'campus':
      return `<div class="postit" style="left:18px;top:24px;background:#fcf08f;transform:rotate(-4deg)">Je cherche : aide en SQL avant jeudi</div>
        <div class="postit" style="right:16px;top:120px;background:#b9a4de;transform:rotate(3deg)">Je propose : relecture de CV</div>
        <div class="postit" style="left:30px;bottom:40px;background:#9fc2e8;transform:rotate(-2deg)">Bien reçu ✓ +20 pts</div>`
    case 'snipe':
      return `<div class="board"><div>Ouverture dans</div><div class="clock" data-clock>00:00:00</div>
        <div class="row"><span>07:00</span><span>Londres · court 3</span><span>armé</span></div>
        <div class="row"><span>08:00</span><span>Milan · court 1</span><span>réservé</span></div>
        <div class="row"><span>09:30</span><span>Doha · court 5</span><span>armé</span></div>
        <div class="row"><span>21:00</span><span>Bordeaux · court 2</span><span>réservé</span></div></div>`
    case 'smash':
      return `<div class="court"><i style="left:46%;top:14%"></i><i style="left:30%;top:78%;background:#e43b44"></i><i style="left:62%;top:40%;width:10px;height:10px;border-radius:50%;background:#fff"></i></div>`
    case 'rhinov':
      return `<div class="v-title">Compagnon IA</div>
        <div class="bubble me">Je cherche un buffet pour mon salon</div>
        <div class="bubble">Voici 9 produits Maisons du Monde dans ton style.</div>
        <div class="v-row"><span>conversations</span><span>64 388</span></div>
        <div class="v-row"><span>note</span><span>4,17 / 5</span></div>`
    case 'audit':
      return `<div class="v-title">Recommandation</div>
        <div class="dial" style="--p:100"><b style="font-size:20px;text-align:center;line-height:1.1">Promesse<br>tenue</b></div>
        <div class="v-row"><span>Post-achat</span><span>augmenté par l’IA</span></div>
        <div class="v-row"><span>SAV</span><span>augmenté par l’IA</span></div>
        <div class="v-row"><span>Suivi</span><span>KPI par action</span></div>`
  }
}

// petite pièce qui flotte devant la capture (4e couche de la vue éclatée)
const CHIPS: Record<string, string> = {
  echo: `<b>72</b><span>risque · E-018<br>brouillon à valider</span>`,
  campus: `<b>+20</b><span>points · Bien reçu ✓<br>tri « Pour moi » 97 %</span>`,
  snipe: `<b data-clock>00:00:00</b><span>ouverture du créneau<br>Bordeaux · court 2</span>`,
  smash: `<b>P250</b><span>rang Glicko-2<br>saison de 4 semaines</span>`,
}
$('#projects').innerHTML = PROJECTS.map((p) => `
  <section class="proj" id="p-${p.id}" style="--bg:${p.bg};--ink2:${p.ink};--acc:${p.accent};--bg2:${p.ink === '#111111' || p.ink === '#1b1a17' || p.ink === '#14161c' ? '#ffffff' : p.bg}">
    <pre class="kj" aria-hidden="true" data-letter="${esc(p.title[0])}"></pre>
    <div class="txt">
      <p class="kind">${esc(p.kind)}</p>
      <h3>${esc(p.title)}</h3>
      <p class="pitch2">${esc(p.pitch)}</p>
      <p class="rolep">${esc(p.role)}</p>
      <ul>${p.did.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
      <div class="chips">${p.stack.map((s) => `<span>${esc(s)}</span>`).join('')}</div>
      <div class="figs">${p.figures.map((f) => `<div><b>${esc(f.v)}</b><span>${esc(f.l)}</span></div>`).join('')}</div>
      ${p.link ? `<a class="plink" href="${p.link.href}" rel="noopener">${esc(p.link.label)}</a>` : ''}
    </div>
    <div class="obj"><div class="card${p.wide ? ' wide' : ''}">
      <div class="cord"></div>
      <div class="ly back" style="--z:-1"><span class="wm">${esc(p.title[0])}</span></div>
      <div class="ly mid${p.shot ? ' shot' : ''}" style="--z:0">${p.shot ? `<img src="${p.shot}" alt="Capture de ${esc(p.title)}" loading="lazy" decoding="async">` : visual(p)}</div>
      ${p.shot && CHIPS[p.id] ? `<div class="ly chip" style="--z:2">${CHIPS[p.id]}</div>` : ''}
      <div class="ly front" style="--z:1"><div class="hudl"><span>${esc(p.title)}</span><span>${String(PROJECTS.indexOf(p) + 1).padStart(2, '0')} / ${PROJECTS.length}</span></div><div class="hudl"><span>${esc(p.stack.slice(0, 2).join(' · '))}</span></div></div>
    </div></div>
  </section>`).join('')

// initiales en art ASCII (échantillonnage d'une lettre dessinée sur un canvas)
function asciiLetter(ch: string, cols = 22, rows = 20) {
  const c = document.createElement('canvas')
  c.width = cols; c.height = rows
  const g = c.getContext('2d')!
  g.fillStyle = '#000'; g.fillRect(0, 0, cols, rows)
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `900 ${rows * 1.05}px Archivo, sans-serif`
  g.fillText(ch, cols / 2, rows * 0.56)
  const d = g.getImageData(0, 0, cols, rows).data
  const ramp = ' .:-=+*01#%@'
  let out = ''
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) out += ramp[Math.round((d[(y * cols + x) * 4] / 255) * (ramp.length - 1))]
    out += '\n'
  }
  return out
}
const paintLetters = () => document.querySelectorAll<HTMLElement>('.kj').forEach((el) => (el.textContent = asciiLetter(el.dataset.letter || 'H')))
paintLetters()
document.fonts.load('900 40px Archivo').then(paintLetters).catch(() => {})

$('#more').innerHTML = MORE.map((m) => `<article><h3>${esc(m.title)}</h3><p class="k">${esc(m.kind)}</p><p>${esc(m.text)}</p><span class="t">${esc(m.tag)}</span></article>`).join('')

// cartes : ouverture au scroll + inclinaison à la souris
const projEls = [...document.querySelectorAll<HTMLElement>('.proj')]
projEls.forEach((s) => {
  const card = s.querySelector<HTMLElement>('.card')!
  s.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect()
    card.style.setProperty('--rx', `${((e.clientX - r.left) / r.width - 0.5) * 22}deg`)
    card.style.setProperty('--ry', `${-((e.clientY - r.top) / r.height - 0.5) * 14}deg`)
  })
  s.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg') })
})

// horloge de Padel Snipe : compte à rebours vers la prochaine heure pile
setInterval(() => {
  const d = new Date(), left = 3600 - (d.getMinutes() * 60 + d.getSeconds())
  const hh = '00', mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0')
  document.querySelectorAll('[data-clock]').forEach((c) => (c.textContent = `${hh}:${mm}:${ss}`))
}, 1000)

// ---------- données : graphiques en 0 et 1 ----------
{
  const tabs = $('#data-tabs'), viz = $('#data-viz'), title = $('#data-title'), note = $('#data-note')
  tabs.innerHTML = DATA_STORIES.map((d, i) => `<button role="tab" id="tab-${d.id}" aria-selected="${i === 0}">${esc(d.tab)}</button>`).join('')
  let timer = 0
  const show = (i: number) => {
    const d = DATA_STORIES[i]
    tabs.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-selected', String(i === j)))
    title.textContent = d.title
    note.textContent = d.note
    viz.innerHTML = d.series.map((s) => `<div class="ser"><h3>${s.v} %</h3><p>${esc(s.label)}</p><div class="grid100" role="img" aria-label="${s.v} sur 100">${Array.from({ length: 100 }, () => '<span>0</span>').join('')}</div></div>`).join('')
    clearInterval(timer)
    let k = 0
    const grids = [...viz.querySelectorAll('.grid100')]
    const fill = () => {
      grids.forEach((g, gi) => {
        const v = d.series[gi].v
        const cells = g.children
        for (let c = 0; c < 100; c++) {
          const on = c < Math.min(v, k)
          cells[c].textContent = on ? '1' : '0'
          cells[c].classList.toggle('on', on)
        }
      })
    }
    if (reduced) { k = 100; fill(); return }
    timer = window.setInterval(() => { k += 3; fill(); if (k >= 100) clearInterval(timer) }, 24)
  }
  tabs.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button')
    if (b) show([...tabs.children].indexOf(b))
  })
  tabs.addEventListener('keydown', (e) => {
    const cur = DATA_STORIES.findIndex((_, j) => tabs.children[j].getAttribute('aria-selected') === 'true')
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const n = (cur + (e.key === 'ArrowRight' ? 1 : -1) + DATA_STORIES.length) % DATA_STORIES.length
      show(n); (tabs.children[n] as HTMLElement).focus()
    }
  })
  let started = false
  new IntersectionObserver(([en]) => { if (en.isIntersecting && !started) { started = true; show(0) } }, { threshold: 0.3 }).observe(viz)
  show(0)
}

// ---------- CV ----------
$('#cv-sheet').innerHTML = `
  <div class="cv-id">
    <h2>${esc(PERSON.first)}<br>${esc(PERSON.last)}</h2>
    <p class="role2">${esc(CV.title)}</p>
    <p>${esc(CV.about)}</p>
    <div class="actions"><a class="btn" href="./cv.html">CV A4 à télécharger</a><a class="btn ghost" href="#contact">Me contacter</a></div>
  </div>
  <div>
    <table class="spec"><caption>Expérience</caption>${CV.work.map((w) => `<tr><th>${esc(w.when)}</th><td>${esc(w.what)}<small>${esc(w.where)}${w.text ? ` · ${esc(w.text)}` : ''}</small></td></tr>`).join('')}</table>
    <table class="spec"><caption>Formation</caption>${CV.education.map((w) => `<tr><th>${esc(w.when)}</th><td>${esc(w.what)}${w.where ? `<small>${esc(w.where)}</small>` : ''}</td></tr>`).join('')}</table>
    <table class="spec"><caption>Compétences</caption>${CV.skills.map((s) => `<tr><th>${esc(s.k)}</th><td>${esc(s.v)}</td></tr>`).join('')}</table>
    <table class="spec"><caption>Et encore</caption><tr><th>Certifications</th><td>${CV.certs.map((c) => `${esc(c.l)} ${esc(c.v)}`).join(', ')}</td></tr><tr><th>Intérêts</th><td>${CV.interests.map(esc).join(', ')}</td></tr></table>
  </div>`

// ---------- scroll fluide + hero ----------
const hero = initHero($('#gl'), $('#hud'))
const heroEl = $('#hero')
const lenis = reduced ? null : new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 })
document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const t = document.querySelector(a.getAttribute('href')!)
  if (!t || !lenis) return
  e.preventDefault()
  lenis.scrollTo(t as HTMLElement, { offset: -60 })
}))

function onScroll() {
  const r = heroEl.getBoundingClientRect()
  const hp = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)))
  hero.setProgress(hp)
  heroEl.style.setProperty('--hp', hp.toFixed(3))
  for (const s of projEls) {
    const b = s.getBoundingClientRect()
    const k = 1 - Math.abs((b.top + b.height / 2 - innerHeight / 2) / (innerHeight * 0.9))
    s.style.setProperty('--open', String(Math.max(0, Math.min(1, k * 1.4))))
  }
}
function raf(t: number) { lenis?.raf(t); onScroll(); requestAnimationFrame(raf) }
requestAnimationFrame(raf)

// ---------- arcade + mascotte ----------
initArcade($<HTMLCanvasElement>('#game'), $('#score'), $('#game-msg'), $<HTMLButtonElement>('#game-btn'))
initMascot($('#mascot-layer'))
