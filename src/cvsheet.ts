// Le CV en fiche de personnage (section #cv), à la manière de la fenêtre « CRAFT » d'Ansenjeo (refs/ansenjeo.jpg).
// Une fenêtre en traits de 1 px posée dans le monde en glyphes :
//   - barre de titre « Profil · Hadriel Dié » et la commande PDF (le CV A4, cv.html) ;
//   - une rangée d'emplacements, un glyphe coloré par domaine (comme les runes), puis les outils en puces (comme les
//     matériaux de la lame) ;
//   - à gauche, la raquette de padel en caractères 3D (src/racket.ts) ; à droite, le CV lisible, en onglets ;
//   - une ligne d'état en bas, et l'export de la carte de joueur.
// Choisir un domaine allume ses outils et sa ligne de compétences, et prête sa couleur au viseur de la raquette.
// Derrière la fenêtre, un volume de tables en glyphes (canvas 2D) suit le défilement en profondeur et s'éclaire
// un peu sous le curseur. Tout le texte vient de l'objet CV de content.ts.
import './cvsheet.css'
import { CV, PERSON, PROJECTS } from './content'
import { esc } from './charts'
import { DOMAINS, domain, playerStats, initPlayerCard } from './player'
import { initRacket, type RacketLabel } from './racket'

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const NB = ' '

const TABS = [
  { id: 'exp', k: 'Expérience' },
  { id: 'edu', k: 'Formation' },
  { id: 'skl', k: 'Compétences' },
  { id: 'crt', k: 'Certifications' },
  { id: 'card', k: 'Carte de joueur' },
] as const

function entries(list: { when: string; what: string; where: string; text?: string; now?: boolean }[]) {
  return `<ol class="cvs-list">${list.map((w) => `<li>
    <p class="cvs-when">${esc(w.when)}${w.now ? '<span class="cvs-now">en cours</span>' : ''}</p>
    <div><h3>${esc(w.what)}</h3><p class="cvs-where">${esc(w.where)}</p>${w.text ? `<p class="cvs-txt">${esc(w.text)}</p>` : ''}</div>
  </li>`).join('')}</ol>`
}

function panel(id: string) {
  switch (id) {
    case 'exp': return entries(CV.work)
    case 'edu': return entries(CV.education)
    case 'skl': return `<ul class="cvs-skills">${CV.skills.map((s) => {
      const d = domain(s.d)
      return `<li data-d="${d.id}" style="--c:${d.col}"><p class="cvs-sk"><i aria-hidden="true">${esc(d.glyph)}</i>${esc(s.k)}</p><p class="cvs-txt">${esc(s.v)}</p></li>`
    }).join('')}</ul>`
    case 'crt': return `<ul class="cvs-certs">${CV.certs.map((c) => `<li><b>${esc(c.v)}</b><span>${esc(c.l)}</span></li>`).join('')}</ul>
      <p class="cvs-int"><span>Intérêts</span>${CV.interests.map(esc).join(', ')}</p>`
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
  const snipe = PROJECTS.find((p) => p.id === 'snipe'), smash = PROJECTS.find((p) => p.id === 'smash')

  root.innerHTML = `
  <div class="cvs-win">
    <div class="cvs-bar">
      <p class="cvs-title">Profil <span aria-hidden="true">·</span> ${esc(PERSON.name)}</p>
      <a class="cvs-cmd" href="./cv.html" aria-keyshortcuts="P">PDF (P)</a>
    </div>
    <div class="cvs-top">
      <div class="cvs-grp">
      <p class="cvs-lbl" id="cvs-dl">Domaines<span class="cvs-pick" aria-hidden="true"></span></p>
      <div class="cvs-slots" role="group" aria-labelledby="cvs-dl">${DOMAINS.map((d) => `<button type="button" class="cvs-slot" data-d="${d.id}" style="--c:${d.col}" aria-pressed="false" aria-label="${esc(d.k)} : ${statOf(d.id).n} projets sur ${st.total}"><span aria-hidden="true">${esc(d.glyph)}</span></button>`).join('')}</div>
      </div>
      <div class="cvs-grp">
      <p class="cvs-lbl">Outils</p>
      <ul class="cvs-mats">${CV.tools.map((t) => { const d = domain(t.d); return `<li data-d="${d.id}" style="--c:${d.col}"><i aria-hidden="true">${esc(d.glyph)}.</i>${esc(t.n)}</li>` }).join('')}</ul>
      </div>
    </div>
    <div class="cvs-panes">
      <div class="cvs-obj">
        <div class="cvs-objin">
        <canvas class="cvs-ascii" aria-hidden="true"></canvas>
        <button type="button" class="cvs-cmd cvs-open">Ouvrir Padel Snipe</button>
        </div>
        <p class="sr">Une raquette de padel dessinée en caractères, en 3D, qui tourne lentement : le sport d’Hadriel et son projet phare, Padel Snipe${snipe ? ` (${esc(snipe.figures[0].v)} ${esc(snipe.figures[0].l)})` : ''}.</p>
      </div>
      <div class="cvs-info">
        <div class="cvs-tabs" role="tablist" aria-label="Le CV">${TABS.map((t, i) => `<button type="button" role="tab" class="cvs-tab" id="cvs-t-${t.id}" aria-controls="cvs-p-${t.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${esc(t.k)}</button>`).join('')}</div>
        ${TABS.map((t, i) => `<div class="cvs-panel cvs-p-${t.id}" role="tabpanel" id="cvs-p-${t.id}" aria-labelledby="cvs-t-${t.id}" tabindex="0"${i ? ' hidden' : ''}>${panel(t.id)}</div>`).join('')}
      </div>
    </div>
    <div class="cvs-status">
      <p class="cvs-st" aria-live="polite"></p>
      <button type="button" class="cvs-cmd" id="dl-card">Carte PNG</button>
    </div>
  </div>`

  const win = root.querySelector<HTMLElement>('.cvs-win')!
  const status = root.querySelector<HTMLElement>('.cvs-st')!
  const pick = root.querySelector<HTMLElement>('.cvs-pick')!
  const slots = [...root.querySelectorAll<HTMLButtonElement>('.cvs-slot')]
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.cvs-tab')]
  const panels = [...root.querySelectorAll<HTMLElement>('.cvs-panel')]

  // ---------- ligne d'état ----------
  const IDLE = `Fiche à jour en décembre 2026 · glisse la raquette pour la tourner`
  let grabbed = false, sel = '', hover = ''
  const statLine = (id: string) => {
    const s = statOf(id)
    return `${s.k} · ${s.n} projet${s.n > 1 ? 's' : ''} sur ${st.total}${s.n ? `${NB}: ${s.hits.join(', ')}` : ''}`
  }
  const refresh = () => {
    const id = hover || sel
    status.textContent = id ? statLine(id) : grabbed ? `Molette ou pincement${NB}: zoom · double clic${NB}: recentrer` : IDLE
    pick.textContent = id ? ` · ${domain(id).k}` : ''
  }

  // ---------- la raquette ----------
  const labels: RacketLabel[] = []
  if (snipe) labels.push({ anchor: [-10.5, 14, 1.9], side: 'tl', lines: [`${snipe.title} · projet phare`, `${snipe.figures[0].v} ${snipe.figures[0].l}${snipe.link ? ` · ${snipe.link.label}` : ''}`] })
  if (smash) labels.push({ anchor: [1.7, -27, 0], side: 'br', lines: [smash.title, `${smash.figures[0].v} ${smash.figures[0].l}`] })
  const racket = initRacket(root.querySelector<HTMLCanvasElement>('.cvs-ascii')!, { labels, onGrab: () => { grabbed = true; refresh() } })
  root.querySelector<HTMLButtonElement>('.cvs-open')!.addEventListener('click', () => { location.hash = '#projet/snipe' })

  // ---------- domaines ----------
  const apply = () => {
    const id = hover || sel
    win.dataset.d = id
    root.querySelectorAll<HTMLElement>('[data-d]').forEach((el) => {
      if (el === win) return
      el.classList.toggle('on', !!id && el.dataset.d === id)
    })
    slots.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.d === sel)))
    racket.setAccent(id ? domain(id).col : '#d9ef3a')
    refresh()
  }
  slots.forEach((b) => {
    b.addEventListener('click', () => { sel = sel === b.dataset.d ? '' : b.dataset.d!; apply() })
    b.addEventListener('pointerenter', () => { hover = b.dataset.d!; apply() })
    b.addEventListener('pointerleave', () => { hover = ''; apply() })
    b.addEventListener('focus', () => { hover = b.dataset.d!; apply() })
    b.addEventListener('blur', () => { hover = ''; apply() })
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

  // ---------- la commande PDF au clavier (P), quand la fiche est à l'écran ----------
  let inView = false
  new IntersectionObserver(([en]) => { inView = en.isIntersecting }, { threshold: 0.25 }).observe(win)
  addEventListener('keydown', (e) => {
    if (!inView || e.metaKey || e.ctrlKey || e.altKey || (e.key !== 'p' && e.key !== 'P')) return
    if ((e.target as HTMLElement).closest('input, textarea, [contenteditable]') || document.documentElement.classList.contains('pj-open')) return
    location.href = './cv.html'
  })

  // ---------- entrée et inclinaison ----------
  const stage = root
  new IntersectionObserver(([en], io) => { if (en.isIntersecting) { stage.classList.add('in'); io.disconnect() } }, { threshold: 0.12 }).observe(stage)
  if (!reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    win.addEventListener('pointermove', (e) => {
      const r = win.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
      win.style.setProperty('--tx', (x * 2.4).toFixed(2) + 'deg')
      win.style.setProperty('--ty', (-y * 1.6).toFixed(2) + 'deg')
    })
    win.addEventListener('pointerleave', () => { win.style.setProperty('--tx', '0deg'); win.style.setProperty('--ty', '0deg') })
  }

  refresh()
  initEnv(sec, sec.querySelector<HTMLCanvasElement>('.cv-world')!)
}

// ---------- l'environnement : des tables en glyphes, en profondeur ----------
// Cinq plans de tables (de vrais enregistrements du CV, en ASCII comme un vieux terminal), projetés en perspective.
// Le défilement fait avancer la caméra dans le volume : les plans proches glissent plus vite que les lointains.
// Le curseur déplace un peu la caméra et éclaire les glyphes autour de lui (lumière neutre, sans couleur).
// Quelques impulsions parcourent les lignes, comme dans le monde de l'accueil.
const ascii = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').toLowerCase()
const slug = (s: string) => ascii(s).replace(/[^a-z0-9.+]+/g, '_').replace(/^_|_$/g, '')

function tables() {
  const T: string[][] = []
  const pad = (s: string, n: number) => (s.length > n ? s.slice(0, n) : s + ' '.repeat(n - s.length))
  T.push(['cv.experience', ...CV.work.map((w) => `| ${pad(slug(w.where), 22)} | ${pad(slug(w.what), 26)} | ${ascii(w.when)}`)])
  T.push(['cv.formation', ...CV.education.map((w) => `| ${pad(slug(w.where), 26)} | ${pad(slug(w.what), 30)} | ${ascii(w.when)}`)])
  for (const s of CV.skills) T.push([`cv.competences.${slug(s.k)}`, ...ascii(s.v).split(/[,·()]/).map((x) => x.trim()).filter(Boolean).map((x) => `| ${pad(slug(x), 22)} | ok`)])
  T.push(['cv.outils', ...CV.tools.map((t) => `| ${pad(slug(t.n), 14)} | ${t.d}`)])
  T.push(['cv.certifications', ...CV.certs.map((c) => `| ${pad(slug(c.l), 20)} | ${ascii(c.v)}`)])
  return T
}

type Row = { x: number; y: number; s: string; head: boolean }
type Plane = { z: number; rows: Row[]; cw: number; drift: number }

function initEnv(sec: HTMLElement, cv: HTMLCanvasElement) {
  const g = cv.getContext('2d')!
  let seed = 23
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
  const T = tables()
  const ZS = [1.7, 2.35, 3.2, 4.4, 6]
  const FW = 0.031 // taille du glyphe dans le monde
  const planes: Plane[] = ZS.map((z, pi) => {
    const rows: Row[] = []
    const nT = 5 + pi * 2
    for (let t = 0; t < nT; t++) {
      const tb = T[Math.floor(rnd() * T.length)]
      const x0 = (rnd() * 2 - 1) * z * 1.15, y0 = (rnd() * 2 - 1) * z * 1.2
      tb.forEach((s, r) => rows.push({ x: x0, y: y0 + r * FW * 1.5, s, head: r === 0 }))
      // une ligne de bits sous chaque table : la matière de la base
      let b = ''
      for (let i = 0; i < 26; i++) b += rnd() < 0.5 ? '0' : '1'
      rows.push({ x: x0, y: y0 + tb.length * FW * 1.5, s: b, head: false })
    }
    return { z, rows, cw: 0.62, drift: (pi % 2 ? -1 : 1) * (0.004 + pi * 0.0015) }
  })
  // impulsions : un glyphe vif qui court le long d'une ligne des trois plans proches
  const NP = 9
  const pp = Array.from({ length: NP }, () => ({ pl: Math.floor(rnd() * 3), r: 0, t0: rnd() * 8, sp: 7 + rnd() * 10 }))
  pp.forEach((q) => { q.r = Math.floor(rnd() * planes[q.pl].rows.length) })

  let W = 0, H = 0, dpr = 1, visible = false, raf = 0
  let mx = 0, my = 0, tmx = 0, tmy = 0, px = -1e4, py = -1e4
  const resize = () => {
    W = cv.clientWidth; H = cv.clientHeight
    if (!W || !H) return
    dpr = Math.min(1.5, devicePixelRatio || 1)
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
    g.font = `100px "Departure Mono", monospace`
    const k = g.measureText('M').width / 100
    planes.forEach((p) => { p.cw = k })
  }
  const prog = () => { const r = sec.getBoundingClientRect(); return (innerHeight - r.top) / (innerHeight + r.height) }

  function draw(t: number) {
    mx += (tmx - mx) * 0.06; my += (tmy - my) * 0.06
    const U = Math.max(W, 1000) / 2
    const camX = mx * 0.09, camY = (prog() - 0.5) * 1.5 + my * 0.06
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.clearRect(0, 0, W, H)
    g.textBaseline = 'top'
    for (let pi = planes.length - 1; pi >= 0; pi--) {
      const p = planes[pi]
      const fpx = (FW / p.z) * U
      if (fpx < 3.6) continue
      const fog = 1 - (p.z - ZS[0]) / (ZS[ZS.length - 1] - ZS[0] + 1.2)
      g.font = `${fpx.toFixed(1)}px "Departure Mono", monospace`
      const dx = reduced ? 0 : t * 0.001 * p.drift
      for (const r of p.rows) {
        const sx = W / 2 + ((r.x + dx - camX) / p.z) * U
        const sy = H / 2 + ((r.y - camY) / p.z) * U
        if (sy < -20 || sy > H + 20 || sx > W + 10 || sx + r.s.length * fpx * p.cw < -10) continue
        g.fillStyle = r.head ? `rgba(239,230,210,${(0.1 + 0.32 * fog).toFixed(3)})` : `rgba(141,138,153,${(0.06 + 0.26 * fog).toFixed(3)})`
        g.fillText(r.s, sx, sy)
      }
    }
    // impulsions
    if (!reduced) {
      for (const q of pp) {
        const p = planes[q.pl], r = p.rows[q.r]
        const fpx = (FW / p.z) * U
        const n = r.s.length
        const k = Math.floor(((t / 1000 + q.t0) * q.sp) % (n + 30))
        if (k >= n) { if (k === n) q.r = Math.floor(rnd() * p.rows.length); continue }
        const ch = r.s[k]
        if (ch === ' ') continue
        const sx = W / 2 + ((r.x + t * 0.001 * p.drift - camX) / p.z) * U + k * fpx * p.cw
        const sy = H / 2 + ((r.y - camY) / p.z) * U
        g.font = `${fpx.toFixed(1)}px "Departure Mono", monospace`
        g.fillStyle = 'rgba(217,239,58,.9)'
        g.fillText(ch, sx, sy)
        g.fillStyle = 'rgba(217,239,58,.35)'
        if (k > 0) g.fillText(r.s[k - 1], sx - fpx * p.cw, sy)
      }
    }
    // la lumière du curseur : seuls les glyphes déjà dessinés s'éclairent
    if (px > -1e3) {
      g.globalCompositeOperation = 'source-atop'
      g.translate(px, py)
      g.fillStyle = light
      g.fillRect(-280, -280, 560, 560)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.globalCompositeOperation = 'source-over'
    }
  }
  const light = g.createRadialGradient(0, 0, 0, 0, 0, 280)
  light.addColorStop(0, 'rgba(255,248,232,.9)'); light.addColorStop(0.45, 'rgba(255,248,232,.25)'); light.addColorStop(1, 'rgba(255,248,232,0)')

  const loop = (t: number) => {
    raf = 0
    draw(t)
    if (visible && !reduced) raf = requestAnimationFrame(loop)
  }
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(loop) }
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); else { cancelAnimationFrame(raf); raf = 0 } }).observe(sec)
  new ResizeObserver(() => { resize(); kick() }).observe(cv)
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0 } else kick() })
  if (reduced) addEventListener('scroll', kick, { passive: true })
  sec.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect()
    px = e.clientX - r.left; py = e.clientY - r.top
    tmx = (e.clientX / innerWidth) * 2 - 1; tmy = (e.clientY / innerHeight) * 2 - 1
    if (reduced) kick()
  })
  sec.addEventListener('pointerleave', () => { px = -1e4; tmx = 0; tmy = 0; if (reduced) kick() })
  document.fonts.load('11px "Departure Mono"').catch(() => null).then(() => { resize(); kick() })
}
