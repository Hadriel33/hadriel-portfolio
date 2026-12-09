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
            <canvas class="cvs-emb" aria-hidden="true"></canvas>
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
  const emblem = initEmblem(root.querySelector<HTMLCanvasElement>('.cvs-emb')!, root.querySelector<HTMLElement>('.cvs-por')!)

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
// L'emblème : le logo HD (le même que dans le menu) en glyphes, en relief. Un vrai petit rendu 3D vers une grille :
// le logo est un disque plat épais, tourné autour de l'axe vertical et projeté en perspective ; chaque case retrouve
// le point du logo qu'elle voit (face avant, sinon tranche), la face est éclairée par sa pente (relief) et choisit
// son glyphe sur une rampe ; les bords prennent un trait orienté. Une lumière tourne, ou suit le pointeur.
// ============================================================================================================
const COLS = 46, LROWS = 11, PAD_T = 1, PED = 4
const ROWS = PAD_T + LROWS + PED
const SS = 4 // sur-échantillonnage du masque
const RAMP = ' .·:-=+*%#@'
function initEmblem(cv: HTMLCanvasElement, host: HTMLElement) {
  const g = cv.getContext('2d')!
  const glow = document.createElement('canvas'), gg = glow.getContext('2d')!
  // masque haute résolution (SW × SH) et relief (masque flouté)
  const SW = COLS * SS, SH = LROWS * SS * 2 // une case est deux fois plus haute que large
  const mask = new Float32Array(SW * SH), hgt = new Float32Array(SW * SH), fat = new Float32Array(SW * SH)
  let ready = false, opened = reduced ? 1 : 0, openT = -1, tint = '', visible = false, raf = 0, last = 0, time = 0
  let W = 0, H = 0, dpr = 1, fs = 11, cw = 7, ch = 14, ox = 0, oy = 0, font = ''
  let lx = -0.5, ly = -0.55, tlx = -0.5, tly = -0.55, pointer = false
  const thr = new Float32Array(COLS * ROWS)
  let s = 9
  for (let i = 0; i < thr.length; i++) { s = (s * 16807) % 2147483647; thr[i] = ((s - 1) / 2147483646) * 0.7 + ((i % COLS) / COLS) * 0.3 }

  // le logo vient du menu : même dessin, rendu en blanc dans un canvas, lu une fois
  const svg = document.querySelector('.mark svg')
  if (svg) {
    const src = new XMLSerializer().serializeToString(svg).replace(/currentColor/g, '#fff')
      .replace(/width="[^"]*"/, `width="${SW}"`).replace(/height="[^"]*"/, `height="${SH}"`)
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = SW; c.height = SH
      const cg = c.getContext('2d')!
      // le logo est plus large que haut : on le cadre au centre en gardant ses proportions (viewBox 1740 × 720)
      const k = Math.min(SW / 1740, (SH * 2) / 720 / 2)
      const w = 1740 * k, h = 720 * k * 2 / 2
      cg.drawImage(img, (SW - w) / 2, (SH - h) / 2, w, h)
      const px = cg.getImageData(0, 0, SW, SH).data
      for (let i = 0; i < SW * SH; i++) mask[i] = px[i * 4 + 3] / 255
      // relief : deux flous en boîte, le bord descend en pente douce
      const tmp = new Float32Array(SW * SH)
      blur(mask, tmp, SW, SH, 6); blur(tmp, hgt, SW, SH, 6)
      // un masque un peu épaissi : les traits fins du H restent visibles à la taille d'une case
      blur(mask, fat, SW, SH, 3)
      for (let i = 0; i < SW * SH; i++) fat[i] = Math.max(mask[i], Math.min(1, fat[i] * 2.6))
      ready = true
      draw()
    }
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src)
  }

  const resize = () => {
    W = cv.clientWidth; H = cv.clientHeight
    if (!W || !H) return
    dpr = Math.min(2, devicePixelRatio || 1)
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
    fs = Math.min(W / (COLS * 0.636), H / (ROWS * 1.2727))
    cw = fs * 0.636; ch = fs * 1.2727
    font = `400 ${fs.toFixed(2)}px ${FONT}`
    ox = (W - COLS * cw) / 2; oy = (H - ROWS * ch) / 2
    glow.width = Math.max(1, Math.round(W / 4)); glow.height = Math.max(1, Math.round(H / 4))
    draw()
  }

  // échantillonnage du masque (coordonnées normalisées -1..1)
  const at = (arr: Float32Array, u: number, v: number) => {
    const x = Math.round((u * 0.5 + 0.5) * (SW - 1)), y = Math.round((v * 0.5 + 0.5) * (SH - 1))
    if (x < 0 || y < 0 || x >= SW || y >= SH) return 0
    return arr[y * SW + x]
  }
  const COL_FACE = ['#5d5872', '#a8a2b8', '#efe6d2', '#fff8ea']
  const SIDE = '#3d3850'
  const dist = 3.2, depth = 0.11

  function draw() {
    if (!W) return
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.clearRect(0, 0, W, H)
    g.font = font
    g.textBaseline = 'alphabetic'
    const th = reduced ? -0.32 : Math.sin(time * 0.35) * 0.3 + (pointer ? (lx + 0.5) * 0.2 : 0)
    const c = Math.cos(th), sn = Math.sin(th)
    // lumière : elle tourne lentement, ou elle suit le pointeur
    lx += (tlx - lx) * 0.08; ly += (tly - ly) * 0.08
    const ln = Math.hypot(lx, ly, 0.9), Lx = lx / ln, Ly = ly / ln, Lz = 0.9 / ln
    const acc = tint || '#d9ef3a'
    for (let r = 0; r < LROWS; r++) {
      for (let q = 0; q < COLS; q++) {
        const cell = (r + PAD_T) * COLS + q
        const u = thr[cell]
        if (opened * 1.3 - u < 0.05) continue
        const X = ((q + 0.5) / COLS) * 2 - 1, Y = ((r + 0.5) / LROWS) * 2 - 1
        // face avant : x = X d / (c d - X s)
        const den = c * dist - X * sn
        const sx = (X * dist) / den
        const sy = (Y * (dist + sx * sn)) / dist
        const m = ready ? at(fat, sx, sy) : 0
        const x = ox + q * cw, y = oy + (r + PAD_T) * ch + fs
        if (m > 0.35) {
          // pente du relief → normale, tournée avec le disque
          const hx = at(hgt, sx + 2 / SW, sy) - at(hgt, sx - 2 / SW, sy)
          const hy = at(hgt, sx, sy + 2 / SH) - at(hgt, sx, sy - 2 / SH)
          let nx = -hx * 3.2, ny = -hy * 3.2, nz = 1
          const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl
          const wx = nx * c + nz * sn, wz = -nx * sn + nz * c
          const dif = Math.max(0, wx * Lx + ny * Ly + wz * Lz)
          const b = Math.min(1, 0.18 + 0.82 * dif)
          const edge = m < 0.8
          let gl = RAMP[Math.min(RAMP.length - 1, 1 + Math.floor(b * (RAMP.length - 1.01)))]
          if (edge) {
            const a = Math.atan2(hy, hx) // pente du bord → trait orienté
            const o = ((a + Math.PI) / Math.PI) * 4
            gl = '|/-\\|/-\\'[Math.floor(o + 0.5) % 8]
          }
          const spec = dif > 0.93 && !edge
          if (opened * 1.3 - u < 0.3 && !reduced) { g.globalAlpha = 0.6; g.fillStyle = COL_FACE[1]; g.fillText(RAMP[(cell * 7 + (time * 12 | 0)) % RAMP.length] || '·', x, y); continue }
          g.globalAlpha = 1
          g.fillStyle = spec ? acc : edge ? COL_FACE[1] : COL_FACE[Math.min(3, Math.floor(b * 3.99))]
          g.fillText(gl, x, y)
          continue
        }
        // sinon, la tranche : on cherche le logo sur deux plans derrière la face
        for (let k = 1; k <= 2; k++) {
          const t = (depth * k) / 2
          const sx2 = (X * (dist + t * c) + t * sn * dist) / den
          const sy2 = (Y * (dist + sx2 * sn + t * c)) / dist
          if (ready && at(fat, sx2, sy2) > 0.5) {
            g.globalAlpha = 1; g.fillStyle = SIDE
            g.fillText(sn * X > 0 ? '▒' : '░', x, y)
            break
          }
        }
      }
    }
    // le socle : une ellipse de traits sous l'emblème, une lueur en fait le tour
    if (opened > 0.6) {
      const cy = PAD_T + LROWS + 1.7, rx = 0.82, ry = 1.5
      const fade = Math.min(1, (opened - 0.6) * 2.5)
      const gx = Math.sin(time * 0.5) * rx
      for (let q = 0; q < COLS; q++) {
        const X = ((q + 0.5) / COLS) * 2 - 1
        if (Math.abs(X) > rx) continue
        const e = Math.sqrt(1 - (X / rx) ** 2)
        for (let side = -1; side <= 1; side += 2) {
          const yy = cy + side * e * ry
          const row = Math.floor(yy), fr = yy - row
          const glint = Math.max(0, 1 - Math.abs(X - gx * -side) * 4)
          g.fillStyle = glint > 0.25 ? acc : side > 0 ? '#5d5872' : '#3d3850'
          g.globalAlpha = fade * (0.55 + glint * 0.45)
          g.fillText(fr < 0.34 ? '\u00b7' : fr < 0.67 ? '-' : '_', ox + q * cw, oy + row * ch + fs)
        }
      }
    }
    // lucioles : quelques glyphes qui montent autour de l'emblème
    if (opened > 0.8) {
      for (let k = 0; k < 9; k++) {
        const ph = (time * 0.12 + k * 0.137) % 1
        const q = (k * 7.3 + 5) % COLS, r = ROWS - 2 - ph * (ROWS - 1)
        g.globalAlpha = Math.sin(ph * Math.PI) * 0.75
        g.fillStyle = k % 3 ? '#8d8a99' : acc
        g.fillText(k % 3 ? '·' : '+', ox + Math.round(q) * cw, oy + r * ch + fs)
      }
    }
    // lueur
    g.globalAlpha = 1
    gg.globalCompositeOperation = 'copy'
    gg.drawImage(cv, 0, 0, glow.width, glow.height)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'lighter'
    g.globalAlpha = 0.6
    g.drawImage(glow, 0, 0, cv.width, cv.height)
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
  }

  const loop = (t: number) => {
    raf = 0
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0
    last = t
    time += dt
    if (openT >= 0 && opened < 1) opened = Math.min(1, (t - openT) / 1400)
    draw()
    if (visible && !reduced) raf = requestAnimationFrame(loop)
  }
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(loop) }
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) { last = 0; kick() } else if (raf) { cancelAnimationFrame(raf); raf = 0 } }).observe(cv)
  new ResizeObserver(resize).observe(cv)
  document.fonts.load(`11px ${FONT}`).catch(() => null).then(resize)
  if (!reduced) {
    host.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect()
      tlx = ((e.clientX - r.left) / r.width) * 2 - 1; tly = ((e.clientY - r.top) / r.height) * 2 - 1
      pointer = true
    })
    host.addEventListener('pointerleave', () => { tlx = -0.5; tly = -0.55; pointer = false })
  }
  return {
    open() { if (reduced) { opened = 1; draw() } else { openT = performance.now(); kick() } },
    tint(col: string) { tint = col; if (reduced) draw() },
  }
}

function blur(src: Float32Array, dst: Float32Array, w: number, h: number, r: number) {
  const tmp = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    let acc = 0
    for (let x = -r; x <= r; x++) acc += src[y * w + Math.min(w - 1, Math.max(0, x))]
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = acc / (2 * r + 1)
      acc += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)]
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x]
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = acc / (2 * r + 1)
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]
    }
  }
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
