// Le CV en fenêtre d'inspection de personnage (section #cv), à la manière des fenêtres d'Ansenjeo : traits de 1 px,
// étiquettes en Departure Mono, onglets, emplacements, info-bulles.
//   - barre de titre : le nom, et le CV imprimable (cv.html) ;
//   - à gauche, le personnage : l'emblème HD en glyphes, en relief, qui tourne doucement sous une lumière (on la
//     déplace au pointeur), entouré des sept emplacements de domaines comme un équipement ; puis le statut, les
//     certifications et les intérêts ;
//   - à droite, le CV lisible en onglets ; l'expérience et la formation ont leur frise de dates, à l'échelle ;
//   - en bas, l'inventaire des outils et une ligne d'état.
// Les progressions sont des dates, jamais des niveaux : aucune jauge inventée. Les domaines comptent les projets du
// site qui les citent (player.ts, méthode dans docs/SOURCES.md). Tout le texte vient de l'objet CV de content.ts.
// Ouverture : un trait de 1 px s'étire, la fenêtre s'ouvre depuis lui, le contenu entre, l'emblème se forme.
import { initHeroPortrait } from './cvhero'
import './cvsheet.css'
import { CV, PERSON } from './content'
import { esc } from './charts'
import { DOMAINS, domain, playerStats, initPlayerCard } from './player'

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const NB = ' '
const FONT = '"Departure Mono", ui-monospace, monospace'

const TABS = [
  { id: 'exp', k: 'Expérience' },
  { id: 'edu', k: 'Formation' },
  { id: 'skl', k: 'Compétences' },
  { id: 'card', k: 'Carte de joueur' },
] as const

// ---------- les dates : « sept. 2024 – auj. », « mai 2024 · 4 mois », « 2025 – 2027 », « 2019 » ----------
const NOW = 2026 + 11 / 12 // la fiche est à jour en décembre 2026
const MOIS: Record<string, number> = { janv: 0, févr: 1, mars: 2, avr: 3, mai: 4, juin: 5, juil: 6, août: 7, sept: 8, oct: 9, nov: 10, déc: 11 }
type Span = { a: number; b: number; point: boolean }
function span(when: string): Span {
  const m = when.match(/^(?:([a-zéû]+)\.? )?(\d{4})(?:\s*–\s*(auj\.|\d{4})|\s*·\s*(\d+) mois)?/)
  if (!m) return { a: NOW, b: NOW, point: true }
  const a = +m[2] + (m[1] ? (MOIS[m[1]] ?? 0) / 12 : 0)
  if (m[3]) return { a, b: m[3] === 'auj.' ? NOW : +m[3], point: false }
  if (m[4]) return { a, b: a + +m[4] / 12, point: false }
  // une année seule (un diplôme, une année d'études) : un repère dans l'année, pas une durée inventée
  return { a: a + 0.5, b: a + 0.5, point: true }
}
type Entry = { when: string; what: string; where: string; text?: string; now?: boolean }
const place = (w: Entry) => {
  const p = w.where.split(' · ')[0], k = w.what.split(', ')[1]
  return k ? `${p}, ${k}` : p
}
function frise(list: Entry[], id: string) {
  const sp = list.map((w) => span(w.when))
  const y0 = Math.floor(Math.min(...sp.map((s) => s.a))), y1 = Math.ceil(Math.max(...sp.map((s) => s.b)) + 0.01)
  const pc = (v: number) => (((v - y0) / (y1 - y0)) * 100).toFixed(2) + '%'
  const years: number[] = []
  for (let y = y0; y <= y1; y++) years.push(y)
  return `<div class="g" aria-hidden="true" data-g="${id}">
    <div class="g-row g-axis"><span class="g-lbl"></span><span class="g-years">${years.map((y, i) => `<span style="left:${pc(y)}" class="${i % 2 ? 'odd' : ''}${i === years.length - 1 ? ' end' : ''}">${y}</span>`).join('')}</span></div>
    ${list.map((w, i) => `<div class="g-row" data-i="${i}"><span class="g-lbl">${esc(place(w))}</span><span class="g-track">${years.map((y) => `<b style="left:${pc(y)}"></b>`).join('')}<i class="${sp[i].point ? 'pt' : ''}${w.now ? ' now' : ''}" style="left:${pc(sp[i].a)};width:${sp[i].point ? '0' : pc(y0 + (sp[i].b - sp[i].a))}"></i></span></div>`).join('')}
  </div>`
}
function entries(list: Entry[], id: string) {
  return frise(list, id) + `<ol class="cvs-list" data-l="${id}">${list.map((w, i) => `<li data-i="${i}" tabindex="0">
    <p class="cvs-when">${esc(w.when)}${w.now ? '<span class="cvs-now">en cours</span>' : ''}</p>
    <div><h3>${esc(w.what)}</h3><p class="cvs-where">${esc(w.where)}</p>${w.text ? `<p class="cvs-txt">${esc(w.text)}</p>` : ''}</div>
  </li>`).join('')}</ol>`
}

function panel(id: string) {
  switch (id) {
    case 'exp': return entries(CV.work, 'exp')
    case 'edu': return entries(CV.education, 'edu')
    case 'skl': return `<ul class="cvs-skills">${CV.skills.map((s) => {
      const d = domain(s.d)
      return `<li data-d="${d.id}" style="--c:${d.col}"><p class="cvs-sk"><i aria-hidden="true">${esc(d.glyph)}</i>${esc(s.k)}</p><p class="cvs-txt">${esc(s.v)}</p></li>`
    }).join('')}</ul>`
    default: return `<div class="pc" id="pcard"></div>`
  }
}

export function initCvSheet(sec: HTMLElement) {
  const root = sec.querySelector<HTMLElement>('#cv-sheet')!
  const lead = sec.querySelector<HTMLElement>('#cv-lead')
  // le statut en tête, en gras ce qu'un recruteur cherche d'abord (l'école et le poste)
  if (lead) lead.innerHTML = esc(CV.about).replace(/(M2 Data Marketing à l’ESD Bordeaux|product owner chez Rhinov)/g, '<b>$1</b>')
  const st = playerStats()
  const statOf = (id: string) => st.stats.find((s) => s.id === id)!
  const skillOf = (id: string) => CV.skills.find((s) => s.d === id)
  // l'équipement : quatre emplacements à gauche du portrait, trois à droite
  const slot = (d: (typeof DOMAINS)[number]) => `<button type="button" class="cvs-slot" data-d="${d.id}" style="--c:${d.col}" aria-pressed="false" aria-describedby="cvs-tip"><span aria-hidden="true">${esc(d.glyph)}</span><em>${esc(d.k)}</em></button>`
  const status = CV.status

  root.innerHTML = `
  <div class="cvs-win">
    <div class="cvs-bar">
      <p class="cvs-title">${esc(PERSON.name)}<span aria-hidden="true">·</span><small>fiche de personnage</small></p>
      <a class="cvs-cmd" href="./cv.html">CV imprimable</a>
    </div>
    <div class="cvs-body">
      <section class="cvs-char" aria-label="Le personnage">
        <div class="cvs-doll">
          <div class="cvs-slots l" role="group" aria-label="Domaines">${DOMAINS.slice(0, 4).map(slot).join('')}</div>
          <div class="cvs-por">
            <canvas class="cvs-emb" aria-label="Le voyageur, équipé de ses cinq pièces : lanterne, bottes, lame, cape et serpent" role="img"></canvas>
            <p class="cvs-name">${esc(PERSON.name)}</p>
            <p class="cvs-cls">${esc(PERSON.role)} · IA</p>
          </div>
          <div class="cvs-slots r" role="group" aria-label="Domaines, suite">${DOMAINS.slice(4).map(slot).join('')}</div>
          <div class="cvs-tip" id="cvs-tip" role="tooltip" hidden></div>
        </div>
        <dl class="cvs-stat">${status.map((s) => `<div><dt>${esc(s.k)}</dt><dd>${esc(s.v)}</dd></div>`).join('')}</dl>
        <div class="cvs-crt"><p class="cvs-lbl">Certifications</p><ul class="cvs-certs">${CV.certs.map((c) => `<li><b>${esc(c.v)}</b><span>${esc(c.l)}</span></li>`).join('')}</ul></div>
        <div class="cvs-ints"><p class="cvs-lbl">Intérêts</p><ul>${CV.interests.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
      </section>
      <div class="cvs-info">
        <div class="cvs-tabs" role="tablist" aria-label="Le CV">${TABS.map((t, i) => `<button type="button" role="tab" class="cvs-tab" id="cvs-t-${t.id}" aria-controls="cvs-p-${t.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${esc(t.k)}</button>`).join('')}</div>
        ${TABS.map((t, i) => `<div class="cvs-panel cvs-p-${t.id}" role="tabpanel" id="cvs-p-${t.id}" aria-labelledby="cvs-t-${t.id}" tabindex="0"${i ? ' hidden' : ''}>${panel(t.id)}</div>`).join('')}
      </div>
    </div>
    <div class="cvs-inv">
      <p class="cvs-lbl">Outils</p>
      <ul class="cvs-mats">${CV.tools.map((t) => { const d = domain(t.d); return `<li data-d="${d.id}" style="--c:${d.col}"><i aria-hidden="true">${esc(d.glyph)}</i>${esc(t.n)}</li>` }).join('')}</ul>
    </div>
    <div class="cvs-status">
      <p class="cvs-st" aria-live="polite"></p>
      <button type="button" class="cvs-cmd" id="dl-card">Carte PNG</button>
    </div>
  </div>`

  const win = root.querySelector<HTMLElement>('.cvs-win')!
  const stLine = root.querySelector<HTMLElement>('.cvs-st')!
  const tip = root.querySelector<HTMLElement>('#cvs-tip')!
  const doll = root.querySelector<HTMLElement>('.cvs-doll')!
  const slots = [...root.querySelectorAll<HTMLButtonElement>('.cvs-slot')]
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.cvs-tab')]
  const panels = [...root.querySelectorAll<HTMLElement>('.cvs-panel')]

  // ---------- ligne d'état ----------
  const IDLE = 'Fiche à jour en décembre 2026'
  let sel = '', hover = ''
  const statLine = (id: string) => {
    const s = statOf(id)
    return `${s.k}${NB}: cité dans ${s.n} projet${s.n > 1 ? 's' : ''} sur ${st.total}`
  }
  const refresh = () => { const id = hover || sel; stLine.textContent = id ? statLine(id) : IDLE }

  // ---------- info-bulle d'un emplacement ----------
  const showTip = (b: HTMLButtonElement | null) => {
    if (!b) { tip.hidden = true; return }
    const d = domain(b.dataset.d!), s = statOf(d.id), sk = skillOf(d.id)
    tip.style.setProperty('--c', d.col)
    tip.innerHTML = `<p class="t-h"><i aria-hidden="true">${esc(d.glyph)}</i>${esc(d.k)}</p>
      ${sk ? `<p class="t-v">${esc(sk.v)}</p>` : ''}
      <p class="t-n">Cité dans ${s.n} projet${s.n > 1 ? 's' : ''} sur ${st.total}${s.n ? `${NB}: ${esc(s.hits.join(', '))}` : ''}</p>`
    tip.hidden = false
    // à côté de l'emplacement sur bureau ; sous le portrait quand la place manque
    const dr = doll.getBoundingClientRect(), br = b.getBoundingClientRect()
    const wide = dr.width > 520
    tip.classList.toggle('below', !wide)
    if (wide) {
      const left = b.closest('.l') != null
      const x = left ? br.right - dr.left + 12 : br.left - dr.left - 12
      tip.style.left = x + 'px'
      tip.style.top = Math.max(0, br.top - dr.top) + 'px'
      tip.classList.toggle('to-l', !left)
    } else { tip.style.left = ''; tip.style.top = ''; tip.classList.remove('to-l') }
  }

  // ---------- domaines ----------
  const apply = () => {
    const id = hover || sel
    win.dataset.d = id
    root.querySelectorAll<HTMLElement>('.cvs-mats li, .cvs-skills li').forEach((el) => el.classList.toggle('on', !!id && el.dataset.d === id))
    slots.forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.d === sel)); b.classList.toggle('on', b.dataset.d === id) })
    emblem.tint(id ? domain(id).col : '')
    emblem.focus(id)
    refresh()
  }
  slots.forEach((b) => {
    b.addEventListener('click', () => { sel = sel === b.dataset.d ? '' : b.dataset.d!; apply() })
    b.addEventListener('pointerenter', () => { hover = b.dataset.d!; apply(); showTip(b) })
    b.addEventListener('pointerleave', () => { hover = ''; apply(); showTip(null) })
    b.addEventListener('focus', () => { hover = b.dataset.d!; apply(); showTip(b) })
    b.addEventListener('blur', () => { hover = ''; apply(); showTip(null) })
  })

  // ---------- onglets ----------
  const show = (i: number, focus = false) => {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1 })
    panels.forEach((p, k) => { p.hidden = k !== i })
    if (focus) tabs[i].focus()
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(i))
    t.addEventListener('keydown', (e) => {
      const n = tabs.length
      const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1
      if (to >= 0) { e.preventDefault(); show(to, true) }
    })
  })
  initPlayerCard(root.querySelector<HTMLElement>('#pcard')!, root.querySelector<HTMLButtonElement>('#dl-card')!)

  // ---------- frises : une ligne du CV et sa barre s'allument ensemble ----------
  root.querySelectorAll<HTMLElement>('.cvs-list').forEach((ol) => {
    const g = root.querySelector<HTMLElement>(`.g[data-g="${ol.dataset.l}"]`)
    if (!g) return
    const rows = [...g.querySelectorAll<HTMLElement>('.g-row')]
    const lit = (i: number) => { rows.forEach((r, k) => r.classList.toggle('on', k === i)); g.classList.toggle('hl', i >= 0) }
    ol.querySelectorAll<HTMLElement>('li').forEach((li) => {
      const i = +li.dataset.i!
      li.addEventListener('pointerenter', () => lit(i)); li.addEventListener('focus', () => lit(i))
      li.addEventListener('pointerleave', () => lit(-1)); li.addEventListener('blur', () => lit(-1))
    })
  })

  // ---------- l'emblème ----------
  // le portrait : le voyageur du voyage de l'accueil, équipé de toutes ses pièces (src/cvhero.ts)
  const emblem = initHeroPortrait(root.querySelector<HTMLCanvasElement>('.cvs-emb')!, root.querySelector<HTMLElement>('.cvs-por')!)

  // ---------- ouverture de la fenêtre ----------
  new IntersectionObserver(([en], obs) => {
    if (!en.isIntersecting) return
    root.classList.add('in'); obs.disconnect()
    setTimeout(() => emblem.open(), reduced ? 0 : 650)
  }, { threshold: 0.12 }).observe(root)
  // le titre de section entre en se resserrant (.tt, main.ts) : déclenché sur l'en-tête, voir ia.ts
  const head = sec.querySelector<HTMLElement>('.cv-head')
  if (head) new IntersectionObserver(([en], obs) => { if (en.isIntersecting) { head.querySelector('h2')?.classList.add('in'); obs.disconnect() } }, { threshold: 0.3 }).observe(head)

  refresh()
  initEnv(sec, sec.querySelector<HTMLCanvasElement>('.cv-world')!)
}

// ============================================================================================================
// L'environnement : des glyphes en suspension, sur trois profondeurs, qui montent lentement. Le défilement fait
// glisser les plans à des vitesses différentes, le curseur éclaire les glyphes proches (lumière neutre).
// ============================================================================================================
function initEnv(sec: HTMLElement, cv: HTMLCanvasElement) {
  const g = cv.getContext('2d')!
  const NM = 220
  const mx = new Float32Array(NM), my = new Float32Array(NM), mz = new Float32Array(NM), mg = new Uint8Array(NM), sp = new Float32Array(NM)
  let s = 31
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
  const GL = ['·', '.', ':', '+', '*', "'", '`', '·']
  for (let i = 0; i < NM; i++) { mx[i] = rnd(); my[i] = rnd(); mz[i] = 1 + Math.floor(rnd() * 3); mg[i] = Math.floor(rnd() * GL.length); sp[i] = 0.004 + rnd() * 0.01 }
  let W = 0, H = 0, dpr = 1, visible = false, raf = 0, px = -1e4, py = -1e4, last = 0
  const fonts = ['', '', '', '']
  const resize = () => {
    W = cv.clientWidth; H = cv.clientHeight
    if (!W || !H) return
    dpr = Math.min(1.5, devicePixelRatio || 1)
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
    for (let z = 1; z <= 3; z++) fonts[z] = `${(22 / z).toFixed(1)}px ${FONT}`
  }
  const prog = () => { const r = sec.getBoundingClientRect(); return (innerHeight - r.top) / (innerHeight + r.height) }
  const COLS = ['', '#efe6d2', '#a99cf0', '#8d8a99']
  function draw(t: number) {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0
    last = t
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, W, H)
    g.textBaseline = 'middle'
    const p = prog()
    for (let z = 3; z >= 1; z--) {
      g.font = fonts[z]
      g.fillStyle = COLS[z]
      for (let i = 0; i < NM; i++) {
        if (mz[i] !== z) continue
        if (!reduced) { my[i] -= sp[i] * dt * (4 - z) * 0.6; if (my[i] < -0.05) { my[i] += 1.1; mx[i] = rnd() } }
        const x = mx[i] * W
        const y = ((my[i] - p * (0.9 / z) + 3) % 1.1 - 0.05) * H
        const d = Math.hypot(x - px, y - py)
        const lit = Math.max(0, 1 - d / 240)
        const al = (0.07 + 0.2 / z) + lit * 0.6
        g.globalAlpha = al
        g.fillText(GL[mg[i]], x, y)
      }
    }
  }
  const loop = (t: number) => { raf = 0; draw(t); if (visible && !reduced) raf = requestAnimationFrame(loop) }
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(loop) }
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) { last = 0; kick() } else if (raf) { cancelAnimationFrame(raf); raf = 0 } }).observe(sec)
  new ResizeObserver(() => { resize(); kick() }).observe(cv)
  document.addEventListener('visibilitychange', () => { if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0 } else kick() })
  if (reduced) addEventListener('scroll', kick, { passive: true })
  sec.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect()
    px = e.clientX - r.left; py = e.clientY - r.top
    if (reduced) kick()
  })
  sec.addEventListener('pointerleave', () => { px = -1e4; if (reduced) kick() })
}
