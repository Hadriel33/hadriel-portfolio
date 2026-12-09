// Orchestration du site. Règles de DA : .claude/skills/da-monde-en-glyphes/SKILL.md, brief : docs/BRIEF_V3.md
// La scène collante (#stage) est pilotée par le scroll (p de 0 à 1), en trois temps :
//   hero (l'objet HD monte puis se démonte) → plongée dans la base → matrice de projets (les cartes arrivent
//   de la droite et partent à gauche). Rien n'y dépend du temps, sauf la vie ambiante.
// Au clic sur la carte du centre : on entre dans la carte, entre les glyphes de son affiche, et la page projet
// apparaît à sa couleur (src/matrix.ts).
import Lenis from 'lenis'
import '@fontsource-variable/mona-sans/wdth.css'
import '@fontsource/departure-mono/400.css'
import { CV, PERSON, LAYERS, AI_STEPS, AI_STACK, AGENT_RUN } from './content'
import { DOSSIERS } from './dossiers'
import { initWorld } from './world'
import { initMascot, type Dock } from './mascot'
import { initCursor } from './cursor'
import { initToolbox } from './toolbox'
import { initPlayerCard } from './player'
import { ORDER, proj, projectHTML } from './project'
import { buildCards, diveIn, diveOut, fadeThrough, diveBusy } from './matrix'
import { mountPosters } from './posters'
import { esc } from './charts'

const $ = <E extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<E>(s)!
const $$ = <E extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<E>(s)]
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ss = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t) }
const sss = (t: number) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10) }
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------- découpage du scroll de la scène ----------
const T = { open: [0.015, 0.1], leave: [0.1, 0.17], dive: [0.12, 0.3], matrix: [0.31, 0.985] } as const
const seg = (p: number, k: keyof typeof T) => clamp((p - T[k][0]) / (T[k][1] - T[k][0]))
const N = ORDER.length
/** carte au centre (continu). Chaque carte a un temps de repos : 20 % du trajet de part et d'autre, rien ne bouge. */
function matrixU(p: number) {
  const v = seg(p, 'matrix') * (N - 1)
  const i = Math.min(N - 2, Math.floor(v))
  return i + sss((v - i - 0.2) / 0.6)
}
const pOfCard = (i: number) => T.matrix[0] + (i / (N - 1)) * (T.matrix[1] - T.matrix[0])

// ---------- boot : on compte en binaire jusqu'à 100 ----------
{
  const boot = $('#boot'), bits = $('#boot-bits'), n = $('#boot-n')
  const rows = Math.ceil(innerHeight / 14), cols = Math.ceil(innerWidth / 6.6)
  const line = () => Array.from({ length: cols }, () => (Math.random() < 0.5 ? '0' : '1')).join('')
  const start = performance.now(), dur = reduced ? 0 : 1000
  const tick = (t: number) => {
    const k = Math.min(1, (t - start) / Math.max(1, dur))
    n.textContent = String(Math.round(k * 100)).padStart(3, '0')
    bits.textContent = Array.from({ length: rows }, line).join('\n')
    if (k < 1) requestAnimationFrame(tick)
    else setTimeout(() => boot.classList.add('off'), 100)
  }
  requestAnimationFrame(tick)
}

// ---------- typographie française : espace insécable avant « : ; ? ! % » ----------
function frTypo(root: Node) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const skip = new Set(['SCRIPT', 'STYLE', 'PRE', 'CODE'])
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (skip.has(n.parentElement?.tagName || '')) continue
    const t = n.nodeValue!
    const f = t.replace(/ ([:;?!%»])/g, ' $1').replace(/« /g, '« ').replace(/ (→)/g, ' $1')
    if (f !== t) n.nodeValue = f
  }
}

// ---------- hero : titre lettre par lettre, étiquettes des couches ----------
const words = $$('.title .w')
let ci = 0
words.forEach((w) => { w.innerHTML = [...(w.textContent || '')].map((c) => `<span class="c" style="--i:${ci++}">${esc(c)}</span>`).join('') })
const hud = $('#hud')
hud.innerHTML = `<svg class="leads" aria-hidden="true">${LAYERS.map(() => '<path d=""/>').join('')}</svg>` + LAYERS.map((L, i) => `<div class="tag" data-i="${i}">
  <div class="tag-box"><b style="background:${L.color};box-shadow:0 0 12px ${L.accent}"></b><span>${esc(L.label)}</span><small>${esc(L.stat)}</small></div></div>`).join('')
const tags = $$('.tag', hud)
const leads = [...hud.querySelectorAll('path')]

// ---------- monde ----------
const world = initWorld($('#gl'))

// un clic dans la scène, hors carte, bouton ou lien : une impulsion de données part le long des lignes
$('#stage').addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || (e.target as HTMLElement).closest('button, a, .card')) return
  world.pulse(e.clientX, e.clientY)
})

// ---------- matrice de projets ----------
const mxStage = $('#mx-stage')
// les cartes (src/matrix.ts) : une face avec l'affiche en glyphes du projet, une tranche, une ombre, un reflet
const { slots, cards } = buildCards(mxStage, ORDER)
const mxQ = $('#mx-q'), diveQ = $('#dive-q')
let cardW = 400, cardH = 480, spacing = 440
function measure() {
  const c = cards[0]
  cardW = c.offsetWidth; cardH = c.offsetHeight
  spacing = innerWidth < 700 ? cardW * 0.9 : cardW * 1.1
  world.layout(spacing, innerHeight * 0.53 + cardH / 2 + 8, cardH + 40)
  mxStage.style.setProperty('--sh', `${(cardH / 2 - 14).toFixed(0)}px`)
}
addEventListener('resize', measure)
document.fonts.ready.then(measure)
measure()

// clic : la carte du centre s'ouvre, une carte de côté vient au centre
cards.forEach((c, i) => c.addEventListener('click', () => {
  if (Math.abs(i - curU) < 0.35) openProject(ORDER[i], true)
  else goCard(i)
}))

// ---------- pilotage au scroll ----------
const stage = $('#stage')
const aHero = $('#a-hero'), aDive = $('#a-dive'), aMatrix = $('#a-matrix')
let curU = 0, centerI = 0, typedFor = '', typeT0 = 0, matrixOn = false
const DIVE_Q = 'USE portfolio;  SELECT * FROM projets  ORDER BY impact DESC;'
// la requête est toujours écrite en entier : la partie déjà « exécutée » s'allume, le reste attend, estompé
diveQ.innerHTML = '<b class="on"></b><span class="off"></span>'
const diveOn = $('.on', diveQ), diveOff = $('.off', diveQ)
let diveN = -1
const stageP = () => { const r = stage.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)) }

function frame() {
  const p = stageP()
  const H = innerHeight, W = innerWidth
  const open = seg(p, 'open'), leave = seg(p, 'leave'), dive = seg(p, 'dive')
  const u = matrixU(p)
  curU = u
  const nearest = Math.round(u)
  const P = proj(ORDER[nearest])
  const mk = ss((dive - 0.72) / 0.28) // la matrice arrive en fin de plongée
  // lumière neutre sur la matrice : la flaque au sol est un projecteur blanc, pas un halo à la couleur du projet
  world.set({ open, leave, dive, u, tint: '#6f6c66', tintK: 0.3 * mk })

  // hero : tout monte et sort par le haut (chaque mot un peu plus vite : parallaxe verticale)
  aHero.style.setProperty('--open', open.toFixed(3))
  aHero.style.setProperty('--leave', leave.toFixed(3))
  aHero.style.visibility = leave >= 1 ? 'hidden' : ''
  words.forEach((w, i) => (w.style.transform = `translateY(${(-sss(leave) * H * (0.5 + 0.3 * i)).toFixed(1)}px)`))
  const tagK = ss((open - 0.25) / 0.5) * clamp(1 - leave * 3)
  const narrow = W < 760
  const colX = narrow ? 16 : W - Math.max(16, W * 0.05) - 250
  const y0 = narrow ? H * 0.6 : H * 0.22, y1 = narrow ? H * 0.9 : H * 0.78
  tags.forEach((t, i) => {
    const k = clamp(tagK * 1.6 - i * 0.08)
    t.style.opacity = k.toFixed(3)
    const ty = y0 + ((y1 - y0) * i) / (tags.length - 1)
    t.style.transform = `translate(${(colX + (1 - k) * 24).toFixed(1)}px, ${ty.toFixed(1)}px)`
    if (k > 0 && !narrow) {
      const s = world.layerScreen(i)
      const ex = colX - 6, mx = ex - 28
      leads[i].setAttribute('d', `M${s.x.toFixed(1)} ${s.y.toFixed(1)} L${mx.toFixed(1)} ${ty.toFixed(1)} L${ex.toFixed(1)} ${ty.toFixed(1)}`)
      leads[i].style.opacity = k.toFixed(3)
    } else leads[i].style.opacity = '0'
  })

  // plongée : la requête s'écrit au rythme du scroll
  const dq = ss(dive * 1.4) * (1 - ss((dive - 0.75) / 0.2))
  aDive.style.opacity = dq.toFixed(3)
  if (dq > 0) {
    const n = Math.round(clamp(dive * 1.6) * DIVE_Q.length)
    if (n !== diveN) { diveN = n; diveOn.textContent = DIVE_Q.slice(0, n); diveOff.textContent = DIVE_Q.slice(n) }
  }

  // matrice : position de chaque carte (arrive de la droite, part à gauche), profondeur, inclinaison
  aMatrix.style.opacity = mk.toFixed(3)
  aMatrix.style.visibility = mk <= 0.001 ? 'hidden' : ''
  matrixOn = mk > 0.5 && !openId
  if (mk > 0.001) {
    const enter = 1 - mk
    slots.forEach((s, i) => {
      const d = i - u, ad = Math.abs(d)
      const x = d * spacing
      const z = -Math.min(ad, 3) * (narrow ? 160 : 240) - enter * 900
      const ry = clamp(-d * 22, -42, 42)
      const op = 1 - ss((ad - 1.7) / 0.9)
      s.style.transform = `translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg)`
      s.style.opacity = op.toFixed(3)
      s.style.visibility = op <= 0.01 ? 'hidden' : ''
      s.style.setProperty('--dim', clamp(ad * 0.55, 0, 0.62).toFixed(3))
      s.style.setProperty('--ty', (ry / 42).toFixed(3))
      s.style.zIndex = String(10 - Math.round(ad * 2))
      const isC = ad < 0.35
      cards[i].classList.toggle('center', isC)
      s.classList.toggle('center', isC)
    })
    if (nearest !== centerI || typedFor === '') { centerI = nearest; typedFor = ORDER[nearest]; typeT0 = performance.now() }
    const q = `SELECT * FROM projets WHERE id = '${typedFor}';`
    const k = reduced ? q.length : Math.floor((performance.now() - typeT0) / 22)
    const t = q.slice(0, k)
    if (mxQ.textContent !== t) mxQ.textContent = t
    mxQ.classList.toggle('done', k >= q.length)
  }
  // Zéro : un perchoir sans texte autour (voir mascot.ts)
  mascot.setDock(dockFor(W, H, narrow, leave, mk, nearest))
  mascot.setTint(openId ? proj(openId).accent : matrixOn ? P.accent : null)
  navTone()
  setAct(openId ? 'projet:' + openId : p < T.leave[1] ? 'rise' : p < T.matrix[0] ? 'dive' : p < 0.995 ? 'matrix' : '')
}
// ---------- les perchoirs de Zéro ----------
const nav = $('#nav')
const SECS = ['ia', 'cv', 'contact'].map((id) => {
  const sec = $('#' + id)
  return { id, idTop: id + '-haut', idBot: id + '-bas', sec, wrap: $('.wrap', sec), head: sec.querySelector<HTMLElement>('h2') }
})
const heroFoot = $('.foot', aHero), heroSpec = $('.spec', aHero), heroRole = $('.role', aHero), mxHead = $('.mx-head')
let pjBar: { bar: HTMLElement; close: HTMLElement; path: HTMLElement | null; link: HTMLElement | null } | null = null
let secDock = ''
const rng = document.createRange()
const B = { id: '', x1: 0, x2: 0, y: 0, top: 0 }
const D: Dock = { id: '', x1: 0, x2: 0, y: 0, top: 0, bubble: 'above' }
const set = (id: string, x1: number, x2: number, y: number, top: number, bubble: Dock['bubble'], bx1?: number, bx2?: number) => {
  D.id = id; D.x1 = x1; D.x2 = x2; D.y = y; D.top = top; D.bubble = bubble; D.bx1 = bx1; D.bx2 = bx2
  return D
}
const shown = (e: HTMLElement | null) => !!e && e.getClientRects().length > 0
function dockFor(W: number, H: number, narrow: boolean, leave: number, mk: number, ci: number): Dock | null {
  const gut = Math.max(W * 0.05, 16)
  const zh = W <= 600 ? 54 : 72
  // page projet : dans la barre du haut, entre « Retour » et le chemin (ou le lien), bulle à côté de lui
  if (openId && pjBar) {
    const b = pjBar.bar.getBoundingClientRect(), c = pjBar.close.getBoundingClientRect()
    const lim = shown(pjBar.path) ? pjBar.path!.getBoundingClientRect().left : shown(pjBar.link) ? pjBar.link!.getBoundingClientRect().left : W - gut
    return set('pj', c.right + 16, lim - 16, b.bottom - 7, b.top + 2, 'side')
  }
  if (openId) return null
  const st = stage.getBoundingClientRect()
  if (st.bottom > H * 0.5) {
    // matrice : debout sur le haut de la carte du centre, côté droit ; la bulle reste sous la requête SQL
    if (mk > 0.5) {
      const r = cards[ci].getBoundingClientRect()
      // la requête SQL n'occupe que la gauche : si Zéro et sa bulle restent à sa droite, la limite haute est le menu
      rng.selectNodeContents(mxQ); const hr = rng.getBoundingClientRect().right + 16
      const x1 = r.left + r.width * 0.5
      const top = x1 > hr ? nav.getBoundingClientRect().bottom + 4 : mxHead.getBoundingClientRect().bottom + 8
      return set('mx' + ci, x1, r.right - 8, r.top + 3, top, 'above', hr, W - 8)
    }
    // plongée : en bas de l'écran, la requête est au centre
    if (leave > 0.3) {
      return set('dive', gut, W - gut, H - 10, shown(diveQ) && +aDive.style.opacity > 0 ? diveQ.getBoundingClientRect().bottom + 8 : 64, 'above')
    }
    // accueil : à droite du texte d'accroche (bureau) ; au-dessus de lui, à droite des couches (mobile)
    const f = heroFoot.getBoundingClientRect()
    const tagOn = +(tags[0].style.opacity || 0) > 0.02
    const lastTag = tags[tags.length - 1].getBoundingClientRect()
    if (narrow) {
      let tr = 8
      if (tagOn) for (const t of tags) tr = Math.max(tr, t.getBoundingClientRect().right + 8)
      return set('hero', Math.max(W * 0.48, tr), W - 12, f.top - 10, heroRole.getBoundingClientRect().bottom + 8, 'above', tr, W - 8)
    }
    const top = Math.max(heroSpec.getBoundingClientRect().bottom, tagOn ? lastTag.bottom : 0) + 8
    return set('hero', Math.max(f.right + 32, W * 0.45), W - gut, H - 10, top, 'above', Math.max(f.right + 16, W * 0.4), W - 8)
  }
  // sections : la marge haute (avant le surtitre) ou la marge basse (après le dernier bloc) de chaque section
  const navB = nav.getBoundingClientRect().bottom
  let bestD = 1e9
  B.id = ''
  const consider = (id: string, x1: number, x2: number, y: number, top: number) => {
    if (y > H || y - zh < top) return
    const dd = id === secDock ? -1 : Math.abs(y - H * 0.6)
    if (dd < bestD) { bestD = dd; B.id = id; B.x1 = x1; B.x2 = x2; B.y = y; B.top = top }
  }
  for (const s of SECS) {
    const r = s.sec.getBoundingClientRect()
    if (r.bottom < 0 || r.top > H) continue
    const wr = s.wrap.getBoundingClientRect() // le haut du premier bloc de texte de la section, toutes colonnes
    // un titre serré (interligne < 1) dessine ses lettres au-dessus de sa boîte : on prend le haut des glyphes
    let headTop = wr.top
    if (s.head) { rng.selectNodeContents(s.head); headTop = Math.min(headTop, rng.getBoundingClientRect().top) }
    consider(s.idTop, W * 0.5, W - gut, headTop - 12, Math.max(r.top + 4, navB))
    consider(s.idBot, gut, W - gut, r.bottom - 10, Math.max(wr.bottom + 8, navB))
  }
  secDock = B.id
  if (!B.id) return null
  return set(B.id, B.x1, B.x2, B.y, B.top, 'above')
}

// ---------- le menu reste lisible sur chaque fond ----------
const TONES: [HTMLElement, string][] = [[stage, 'dark'], [$('#outils'), 'dark'], [$('#ia'), 'light'], [$('#cv'), 'light'], [$('#contact'), 'hot']]
let tone = ''
function navTone() {
  let t = 'dark', sec: HTMLElement | null = null
  for (const [el, k] of TONES) { const r = el.getBoundingClientRect(); if (r.top <= 36 && r.bottom > 36) { t = k; sec = el; break } }
  if (t !== tone) {
    tone = t; nav.dataset.tone = t
    // sur les sections claires, la barre prend le fond plein de la section : rien ne passe visiblement sous le menu
    const bg = sec && t !== 'dark' ? getComputedStyle(sec).backgroundColor : ''
    if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') nav.style.setProperty('--nav-bg', bg); else nav.style.removeProperty('--nav-bg')
  }
}

let act = ''
const setAct = (a: string) => { if (a && a !== act) { act = a; dispatchEvent(new CustomEvent('act', { detail: a })) } }

function goCard(i: number) {
  i = clamp(i, 0, N - 1)
  const y = stage.offsetTop + pOfCard(i) * (stage.offsetHeight - innerHeight)
  if (lenis) lenis.scrollTo(y, { duration: 1.1 })
  else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' })
}

// ---------- page projet ----------
const pj = $('#projet')
let openId: string | null = null
let pushed = false
let dashAnim = 0
function animateDash(to: number, ms: number) {
  const from = dashAnim, t0 = performance.now()
  const step = (t: number) => { const k = clamp((t - t0) / ms); dashAnim = from + (to - from) * sss(k); world.set({ dash: dashAnim }); if (k < 1) requestAnimationFrame(step) }
  requestAnimationFrame(step)
}

function render(id: string) {
  pj.innerHTML = projectHTML(id)
  pj.setAttribute('aria-label', proj(id).title)
  pj.scrollTop = 0
  frTypo(pj)
  wirePage(id)
  mountPosters(pj)
  pjBar = { bar: $('.pj-bar', pj), close: $('.pj-close', pj), path: pj.querySelector<HTMLElement>('.pj-path'), link: pj.querySelector<HTMLElement>('.pj-link') }
}

// la matrice se cale sur un projet : en fermant sa page, on retrouve sa carte au centre
function syncMatrix(id: string) {
  const y = stage.offsetTop + pOfCard(ORDER.indexOf(id)) * (stage.offsetHeight - innerHeight)
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y)
}

function showPage(id: string) {
  render(id)
  pj.hidden = false
  pj.scrollTop = 0 // un élément masqué ignore scrollTop : on le remet à zéro une fois visible
  document.documentElement.classList.add('pj-open')
  lenis?.stop()
  openId = id
  world.pause(true)
  dashAnim = 0; world.set({ dash: 0 })
  pj.classList.add('enter')
  requestAnimationFrame(() => requestAnimationFrame(() => pj.classList.remove('enter')))
  dispatchEvent(new CustomEvent('act', { detail: 'projet:' + id }))
}

/** Ouvre un projet. fromCard : on entre par sa carte, au centre de la matrice ; sinon un fondu à sa couleur. */
function openProject(id: string, fromCard = false, push = true) {
  if (diveBusy() || openId === id) return
  const p = proj(id)
  mascot.say('On entre !', 1200)
  const hooks = { onCovered: () => { if (!fromCard) syncMatrix(id); showPage(id) }, onDone: () => pj.focus({ preventScroll: true }) }
  if (fromCard) { animateDash(1, 1050); diveIn(slots[ORDER.indexOf(id)], p.bg, hooks) }
  else fadeThrough(p.bg, hooks)
  if (push) { history.pushState({ pj: id }, '', `#projet/${id}`); pushed = true }
}

function closeProject(fromPop = false) {
  if (!openId || diveBusy()) return
  if (!fromPop && pushed) { history.back(); return } // le popstate refermera la page
  if (!fromPop) history.replaceState(null, '', location.pathname + location.search)
  const id = openId, i = ORDER.indexOf(id)
  openId = null
  pushed = false
  diveOut(() => {
    // le chemin inverse seulement si la carte du projet est bien au centre de la matrice
    const r = stage.getBoundingClientRect()
    return r.top <= 1 && r.bottom >= innerHeight - 1 && Math.abs(curU - i) < 0.05 ? slots[i] : null
  }, proj(id).bg, {
    onCovered: () => {
      world.pause(false)
      pj.hidden = true
      pj.innerHTML = ''
      document.documentElement.classList.remove('pj-open')
      lenis?.start()
    },
    onDone: () => cards[i]?.focus({ preventScroll: true }),
  })
}

function nextProject(id: string) {
  if (diveBusy()) return
  fadeThrough(proj(id).bg, {
    onCovered: () => {
      render(id)
      openId = id
      history.replaceState({ pj: id }, '', `#projet/${id}`)
      syncMatrix(id)
      dispatchEvent(new CustomEvent('act', { detail: 'projet:' + id }))
    },
    onDone: () => pj.focus({ preventScroll: true }),
  })
}

function wirePage(id: string) {
  $('.pj-close', pj).addEventListener('click', () => closeProject())
  const nx = $<HTMLAnchorElement>('.pj-next', pj)
  nx.addEventListener('click', (e) => { e.preventDefault(); nextProject(nx.dataset.next!) })
  // onglets du tableau de bord (flèches gauche / droite entre onglets)
  const tabs = $$<HTMLButtonElement>('[role=tab]', pj)
  const select = (t: HTMLButtonElement) => {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; $(`#panel-${x.dataset.tab}`, pj).hidden = !on })
    const panel = $(`#panel-${t.dataset.tab}`, pj)
    panel.classList.remove('in'); requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('in')))
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t))
    t.addEventListener('keydown', (e) => {
      const k = e.key
      if (k !== 'ArrowRight' && k !== 'ArrowLeft' && k !== 'ArrowDown' && k !== 'ArrowUp') return
      e.preventDefault(); e.stopPropagation()
      const n = tabs[(i + (k === 'ArrowRight' || k === 'ArrowDown' ? 1 : tabs.length - 1)) % tabs.length]
      n.focus(); select(n)
    })
  })
  // apparitions et graphiques qui se dessinent à l'entrée dans l'écran
  const io = new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target) } }), { root: pj, threshold: 0.2 })
  $$('.pj-sec, .db-panel, .pj-next', pj).forEach((s) => io.observe(s))
  // galerie : plein écran au clic
  const lb = $('.lb', pj), lbImg = $<HTMLImageElement>('img', lb), lbP = $('p', lb)
  const gal = DOSSIERS[id].gallery
  $$<HTMLButtonElement>('.gi', pj).forEach((b) => b.addEventListener('click', () => {
    const g = gal[+b.dataset.i!]
    lbImg.src = g.src; lbImg.alt = g.alt; lbP.textContent = g.alt
    lb.classList.toggle('m', !!g.mobile)
    lb.hidden = false
    $<HTMLButtonElement>('.lb-x', lb).focus()
    lb.dataset.from = b.dataset.i
  }))
  const closeLb = () => { lb.hidden = true; $<HTMLButtonElement>(`.gi[data-i="${lb.dataset.from}"]`, pj)?.focus() }
  $('.lb-x', lb).addEventListener('click', closeLb)
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb() })
  pj.dataset.lb = '1'
}

// ---------- routage : #projet/<id> ----------
function route(fromPop: boolean) {
  if (diveBusy()) { setTimeout(() => route(fromPop), 120); return } // une transition en cours : on attend sa fin
  const m = location.hash.match(/^#projet\/([a-z]+)/)
  if (m && ORDER.includes(m[1])) { if (openId !== m[1]) { if (openId) render(m[1]); else openProject(m[1], false, false) } }
  else if (openId) closeProject(fromPop)
}
addEventListener('popstate', () => route(true))
addEventListener('hashchange', () => route(true))

// ---------- clavier ----------
addEventListener('keydown', (e) => {
  const tgt = e.target as HTMLElement
  if (tgt.closest('input, textarea')) return
  if (e.key === 'Escape') {
    const lb = pj.querySelector<HTMLElement>('.lb')
    if (lb && !lb.hidden) { lb.hidden = true; return }
    if (openId) { closeProject(); return }
  }
  if (openId || !matrixOn) return
  if (e.key === 'ArrowRight') { e.preventDefault(); goCard(Math.round(curU) + 1) }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); goCard(Math.round(curU) - 1) }
  else if (e.key === 'Enter' && !tgt.closest('button, a')) { e.preventDefault(); openProject(ORDER[Math.round(curU)], true) }
})

// ---------- section IA : la boucle et l'agent qui la suit ----------
$('#loop').innerHTML = AI_STEPS.map((s, i) => `<li class="up" style="--k:${i}"><b><i aria-hidden="true">${['?', '+', '✓', '%', '#', '→'][i] ?? '·'}</i>${esc(s.k)}</b><p>${esc(s.v)}</p></li>`).join('')
$('#ai-stack').innerHTML = AI_STACK.map((s) => `<span>${esc(s)}</span>`).join('')
const cons = $('#console')
// première ligne fixe : la console n'est jamais vide, même avant le rejeu
cons.innerHTML = `<div class="l user on">${esc(AGENT_RUN[0].s)}</div>`
async function playRun() {
  cons.innerHTML = ''
  const wait = (ms: number) => new Promise((r) => setTimeout(r, reduced ? 0 : ms))
  for (const L of AGENT_RUN) {
    const el = document.createElement('div')
    el.className = `l ${L.t}`
    cons.appendChild(el)
    requestAnimationFrame(() => el.classList.add('on'))
    if (L.t === 'ai' && !reduced) for (let j = 1; j <= L.s.length; j += 2) { el.textContent = L.s.slice(0, j); await wait(14) }
    el.textContent = L.s
    frTypo(el)
    await wait(L.t === 'tool' ? 480 : L.t === 'wait' ? 1000 : 760)
  }
  const cur = document.createElement('span'); cur.className = 'cur'; cons.appendChild(cur)
}
let ran = false
new IntersectionObserver(([en]) => { if (en.isIntersecting && !ran) { ran = true; playRun() } }, { threshold: 0.4 }).observe(cons)

// ---------- boîte à outils ----------
initToolbox($('#outils'))

// ---------- CV ----------
$('#cv-sheet').innerHTML = `
  <div class="cv-top">
  <div class="cv-id">
    <p class="eyebrow">CV</p>
    <h2>${esc(PERSON.first)}<br>${esc(PERSON.last)}</h2>
    <p class="role2">${esc(CV.title)}</p>
    <p>${esc(CV.about)}</p>
    <div class="actions"><a class="btn" href="./cv.html">CV A4 à télécharger</a><button class="btn ghost" type="button" id="dl-card">Télécharger la carte</button><a class="btn ghost" href="#contact">Me contacter</a></div>
  </div>
  <div class="pc" id="pcard"></div>
  </div>
  <div class="cv-tables">
    <table class="specs"><caption>Expérience</caption>${CV.work.map((w) => `<tr><th>${esc(w.when)}</th><td>${esc(w.what)}<small>${esc(w.where)}${w.text ? ` · ${esc(w.text)}` : ''}</small></td></tr>`).join('')}</table>
    <table class="specs"><caption>Formation</caption>${CV.education.map((w) => `<tr><th>${esc(w.when)}</th><td>${esc(w.what)}${w.where ? `<small>${esc(w.where)}</small>` : ''}</td></tr>`).join('')}</table>
    <table class="specs"><caption>Compétences</caption>${CV.skills.map((s) => `<tr><th>${esc(s.k)}</th><td>${esc(s.v)}</td></tr>`).join('')}</table>
    <table class="specs"><caption>Et encore</caption><tr><th>Certifications</th><td>${CV.certs.map((c) => `${esc(c.l)} ${esc(c.v)}`).join(', ')}</td></tr><tr><th>Intérêts</th><td>${CV.interests.map(esc).join(', ')}</td></tr></table>
  </div>`

initPlayerCard($('#pcard'), $<HTMLButtonElement>('#dl-card'))

const upIO = new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); upIO.unobserve(en.target) } }), { threshold: 0.15 })
$$('.up').forEach((el) => upIO.observe(el))
new IntersectionObserver(([en]) => { if (en.isIntersecting) $('#loop').classList.add('in') }, { threshold: 0.3 }).observe($('#loop'))

// ---------- scroll fluide, liens vers une position de la scène ----------
const lenis = reduced ? null : new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 })
$$<HTMLAnchorElement>('a[href^="#"]:not(.pj-next)').forEach((a) => a.addEventListener('click', (e) => {
  const pAttr = a.dataset.p
  const el = document.querySelector<HTMLElement>(a.getAttribute('href')!)
  const pv = pAttr === 'matrix' ? pOfCard(0) : pAttr != null ? parseFloat(pAttr) : null
  const target: number | HTMLElement | null = pv != null ? stage.offsetTop + pv * (stage.offsetHeight - innerHeight) : el
  if (target == null) return
  e.preventDefault()
  if (lenis) lenis.scrollTo(target, { duration: 1.6 })
  else if (typeof target === 'number') scrollTo(0, target)
  else target.scrollIntoView()
}))
function raf(t: number) { lenis?.raf(t); frame(); requestAnimationFrame(raf) }

frTypo(document.body)
const mascot = initMascot($('#mascot-layer'))
initCursor()
requestAnimationFrame(raf)
// arrivée directe sur une page projet (lien partagé)
if (/^#projet\//.test(location.hash)) setTimeout(() => route(false), reduced ? 0 : 1300)
