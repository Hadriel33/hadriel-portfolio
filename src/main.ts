// Orchestration du site. Règles de DA : .claude/skills/da-monde-en-glyphes/SKILL.md, brief : docs/BRIEF_V3.md
// La scène collante (#stage) est pilotée par le scroll (p de 0 à 1), en trois temps :
//   accueil (l'objet HD se démonte) → voyage de nuit sur le sentier jusqu'à la porte → salle des projets (les
//   cartes arrivent de la droite et partent à gauche). Rien n'y dépend du temps, sauf la vie ambiante.
// Au clic sur la carte du centre : on entre dans la carte, entre les glyphes de son affiche, et la page projet
// apparaît dans la nuit, son diorama en grand dans l'en-tête (src/matrix.ts, src/dioramas.ts). Entre les parties, la précédente se défait en caractères (src/curtain.ts).
import Lenis from 'lenis'
import '@fontsource-variable/anybody/wdth.css'
import '@fontsource-variable/anybody/wdth-italic.css'
import '@fontsource/departure-mono/400.css'
import { initCurtains } from './curtain'
import { initSon } from './son'
import { DOSSIERS } from './dossiers'
import { initWorld, JOURNEY } from './journey'
import { initMascot, type Dock } from './mascot'
import { initCursor } from './cursor'
import { ORDER, proj, projectHTML, accOf } from './project'
import { wireDashboard } from './charts'
import { buildCards, openFrom, closeTo, fromCard, diveBusy, type From } from './matrix'
import { mountScenes } from './scenes'
import { esc } from './charts'

const $ = <E extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<E>(s)!
const $$ = <E extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<E>(s)]
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ss = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t) }
const sss = (t: number) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10) }
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------- découpage du scroll de la scène ----------
// le voyage (dive) prend l'essentiel de la scène : on marche du marais jusqu'à la porte ; la salle des projets
// n'occupe ensuite qu'un temps de scroll (on ne fait pas défiler les neuf cartes au scroll, on les parcourt au clic,
// au glissé ou avec les flèches)
const T = { open: [0.018, 0.1], leave: [0.1, 0.17], dive: [0.135, 0.84], matrix: [0.86, 1] } as const
const seg = (p: number, k: keyof typeof T) => clamp((p - T[k][0]) / (T[k][1] - T[k][0]))
const N = ORDER.length
/** la salle tourne en boucle : après Audit MaCoque revient Padel Snipe. u est continu et sans borne ; la carte i
 *  est à wrap(i - u) places du centre, entre -N/2 et N/2 (on arrive sur Padel Snipe, des cartes des deux côtés) */
const wrap = (d: number) => d - N * Math.round(d / N)
const idx = (u: number) => ((Math.round(u) % N) + N) % N
/** la position de u la plus proche de uRef où la carte i est au centre */
const near = (i: number, uRef: number) => uRef + wrap(i - uRef)
/** carte au centre (continu) : elle glisse vers la carte choisie (clic, glissé, flèches), le scroll n'y touche plus */
let uTarget = 0, uCur = 0
function matrixU() {
  uCur += (uTarget - uCur) * (reduced ? 1 : 0.14)
  if (Math.abs(uTarget - uCur) < 0.0005) uCur = uTarget
  return uCur
}
const pOfCard = (_i?: number) => T.matrix[0] + 0.04 // la salle : un seul point du scroll, quelle que soit la carte

// ---------- typographie française : espace insécable avant « : ; ? ! % » ----------
function frTypo(root: Node) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const skip = new Set(['SCRIPT', 'STYLE', 'PRE', 'CODE'])
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (skip.has(n.parentElement?.tagName || '')) continue
    const t = n.nodeValue!
    const f = t.replace(/ ([:;?!%»])/g, ' $1').replace(/« /g, '« ').replace(/ (→)/g, ' $1')
      // les grands nombres ne se coupent pas en fin de ligne (« 2 109 ») : espace fine insécable entre les groupes
      .replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u202f')
      // « e-mail » ne se coupe pas au trait d'union
      .replace(/\b([Ee])-(?=mail)/g, '$1\u2060-\u2060')
    if (f !== t) n.nodeValue = f
  }
}

// ---------- hero : le titre est dans la page et se dévoile en CSS, sans attendre le script ----------
const words = $$('.title .w')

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
const { slots, cards, hall } = buildCards(mxStage, ORDER)
const mxQ = $('#mx-q')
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
  if (Math.abs(wrap(i - curU)) < 0.35) openProject(ORDER[i], true)
  else goCard(near(i, uTarget))
}))

// ---------- pilotage au scroll ----------
const stage = $('#stage')
const cvSec = $('#cv')
const aHero = $('#a-hero'), aMatrix = $('#a-matrix')
let curU = 0, centerI = 0, matrixOn = false
const stageP = () => { const r = stage.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)) }

const sonBtn = $<HTMLButtonElement>('#son'), contactSec = $('#contact')
const auFeu = () => contactSec.getBoundingClientRect().top < innerHeight * 0.5
const son = 'AudioContext' in window ? initSon(sonBtn, () => auFeu() ? { marche: 0, feu: 1, pieces: 5, salle: 0 } : world.etat()) : null
let sonIci = true
function frame() {
  const p = stageP()
  const H = innerHeight, W = innerWidth
  const open = seg(p, 'open'), leave = seg(p, 'leave'), dive = seg(p, 'dive')
  const u = matrixU()
  curU = u
  const nearest = idx(u)
  const P = proj(ORDER[nearest])
  const mk = ss((dive - 0.95) / 0.05) // les cartes arrivent une fois la porte passée (voir journey.ts)
  // lumière neutre sur la matrice : la flaque au sol est un projecteur blanc, pas un halo à la couleur du projet
  world.set({ open, leave, dive, u, tint: '#6f6c66', tintK: 0.3 * mk })

  // hero : tout monte et sort par le haut (les deux mots ensemble)
  aHero.style.setProperty('--open', open.toFixed(3))
  aHero.style.setProperty('--leave', leave.toFixed(3))
  aHero.style.visibility = leave >= 1 ? 'hidden' : ''
  heroSpec.style.visibility = open >= 0.5 ? 'hidden' : '' // le cadre est éteint : son lien vers le CV ne se clique plus
  // les deux mots montent ensemble (à deux vitesses, « Dié » passait sur « Hadriel ») et s'éteignent avant le menu
  words.forEach((w) => { w.style.transform = `translateY(${(-sss(leave) * H * 0.5).toFixed(1)}px)`; w.style.opacity = (1 - ss((leave - 0.15) / 0.4)).toFixed(3) })
  const narrow = W < 760

  // matrice : position de chaque carte (arrive de la droite, part à gauche), profondeur, inclinaison
  aMatrix.style.opacity = mk.toFixed(3)
  aMatrix.style.visibility = mk <= 0.001 ? 'hidden' : ''
  matrixOn = mk > 0.5 && !openId
  if (mk > 0.001) {
    const enter = 1 - mk
    slots.forEach((s, i) => {
      const d = wrap(i - u), ad = Math.abs(d)
      const x = d * spacing
      const z = -Math.min(ad, 3) * (narrow ? 160 : 240) - enter * 900
      const ry = clamp(-d * 22, -42, 42)
      const op = 1 - ss((ad - 1.7) / 0.9)
      s.style.transform = `translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg)`
      s.style.opacity = op.toFixed(3)
      s.style.visibility = op <= 0.01 ? 'hidden' : ''
      s.style.setProperty('--dim', clamp(ad * 0.3, 0, 0.42).toFixed(3))
      s.style.setProperty('--ty', (ry / 42).toFixed(3))
      s.style.zIndex = String(10 - Math.round(ad * 2))
      const isC = ad < 0.35
      cards[i].classList.toggle('center', isC)
      s.classList.toggle('center', isC)
    })
    centerI = nearest
  }
  // les dioramas des cartes (src/dioramas.ts) : seule la carte du centre tourne, tant que la salle est montrée
  hall?.update(mk > 0.001 && !openId && !diveBusy(), Math.abs(wrap(u - nearest)) < 0.35 ? nearest : -1)
  // Zéro : un perchoir sans texte autour (voir mascot.ts)
  mascot.setDock(dockFor(W, H, narrow, leave, mk, nearest))
  navTone()
  const cr = cvSec.getBoundingClientRect(); nav.classList.toggle('solid', cr.top < 60 && cr.bottom > 60)
  // le son suit le monde : pendant la marche, dans la salle, et au feu de la fin ; ailleurs il se tait (src/son.ts)
  if (son) { const ici = !openId && (stage.getBoundingClientRect().bottom > H * 0.6 || auFeu()); if (ici !== sonIci) { sonIci = ici; sonBtn.hidden = !ici; son.taire(!ici) } }
  setAct(openId ? 'projet:' + openId : p < T.leave[1] ? 'rise' : p < T.matrix[0] ? 'dive' : p < 0.995 ? 'matrix' : '')
}
// ---------- les perchoirs de Zéro ----------
const nav = $('#nav')
// (une section absente est ignorée : la liste survit aux sections qu'on retire)
const SECS = ['contact'].flatMap((id) => {
  const sec = document.getElementById(id)
  const wrap = sec?.querySelector<HTMLElement>('.wrap')
  return sec && wrap ? [{ id, idTop: id + '-haut', idBot: id + '-bas', sec, wrap, head: sec.querySelector<HTMLElement>('h2') }] : []
})
const heroFoot = $('.foot', aHero), heroSpec = $('.spec', aHero), heroRole = $('.role', aHero), mxHead = $('.mx-head')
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
  const zh = mascot.h()
  // dans une page projet, il n'y est pas : la page appartient au projet
  if (openId) return null
  // pendant l'entrée dans une carte ou la sortie, les glyphes de la carte couvrent tout : il attend dessous
  if (diveBusy()) return null
  const st = stage.getBoundingClientRect()
  if (st.bottom > H * 0.5) {
    // matrice : couché sur le haut de la carte du centre ; la bulle reste sous le titre de la salle
    if (mk > 0.5) {
      const r = cards[ci].getBoundingClientRect()
      // la requête SQL n'occupe que la gauche : si Zéro et sa bulle restent à sa droite, la limite haute est le menu
      rng.selectNodeContents(mxQ); const hr = rng.getBoundingClientRect().right + 16
      // tout le haut de la carte : il s'y allonge de tout son long (enroulé sur une demi-carte, il faisait buisson)
      const x1 = r.left + 6
      const top = x1 > hr ? nav.getBoundingClientRect().bottom + 4 : mxHead.getBoundingClientRect().bottom + 8
      return set('mx' + ci, x1, r.right - 6, r.top + 3, top, 'above', hr, W - 8)
    }
    // accueil et voyage : le serpent est le compagnon du voyageur (dans le monde), le serpent du site se cache
    return null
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
  // sur la feuille du CV, rien ne passe : elle se lit comme un document
  const cvR = cvSec.getBoundingClientRect()
  if (cvR.top < H * 0.8 && cvR.bottom > H * 0.2) return null
  // au contact, le serpent est enroulé près du feu de camp (src/campfire.ts) : même règle
  const fire = document.querySelector<HTMLElement>('#contact .cf[data-snake]')
  const fR = fire?.getBoundingClientRect()
  const fireOn = !!(fR && fR.top < H && fR.bottom > 0)
  // la ligne « Attrape le serpent » du pied de page s'efface tant que c'est le serpent du feu qu'on voit
  document.documentElement.classList.toggle('fire-snake', fireOn)
  if (fireOn) return null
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
const TONES: [HTMLElement, string][] = [[stage, 'dark'], [$('#ia'), 'dark'], [$('#outils'), 'dark'], [$('#cv'), 'dark'], [$('#contact'), 'dark']]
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
  uTarget = Math.round(i)
  // hors de la salle (lien du menu, retour d'une page projet), on y descend d'abord
  const y = stage.offsetTop + pOfCard() * (stage.offsetHeight - innerHeight)
  if (!matrixOn && Math.abs(scrollY - y) > innerHeight * 0.5) {
    travel(y, 1.1)
  }
}

// parcourir les cartes : glisser (souris, doigt), molette horizontale, deux flèches
{
  let down = false, x0 = 0, u0 = 0, moved = false
  mxStage.addEventListener('pointerdown', (e) => { if (!matrixOn) return; down = true; moved = false; x0 = e.clientX; u0 = uTarget })
  addEventListener('pointermove', (e) => {
    if (!down) return
    const dx = e.clientX - x0
    if (Math.abs(dx) > 6) moved = true
    if (moved) { uTarget = u0 - dx / spacing; uCur = uTarget }
  })
  addEventListener('pointerup', () => { if (!down) return; down = false; if (moved) uTarget = Math.round(uTarget) })
  // un glissé ne doit pas ouvrir la carte sous le doigt
  mxStage.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false } }, true)
  let wheelAcc = 0, wheelT = 0
  mxStage.addEventListener('wheel', (e) => {
    if (!matrixOn || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
    e.preventDefault()
    wheelAcc += e.deltaX
    const now = performance.now()
    if (Math.abs(wheelAcc) > 60 && now - wheelT > 280) { goCard(uTarget + Math.sign(wheelAcc)); wheelAcc = 0; wheelT = now }
  }, { passive: false })
  const nav = document.createElement('div')
  nav.className = 'mx-nav'
  nav.innerHTML = '<button type="button" class="mx-prev" aria-label="Projet précédent"><span aria-hidden="true">←</span></button><button type="button" class="mx-next" aria-label="Projet suivant"><span aria-hidden="true">→</span></button>'
  aMatrix.appendChild(nav)
  nav.querySelector('.mx-prev')!.addEventListener('click', () => goCard(uTarget - 1))
  nav.querySelector('.mx-next')!.addEventListener('click', () => goCard(uTarget + 1))
  // la salle tourne en boucle : les deux flèches restent toujours actives
}

// ---------- page projet ----------
const pj = $('#projet')
let openId: string | null = null
let pushed = false
// ce que la page ouverte a branché (tableau de bord, apparitions) : défait quand elle se ferme ou qu'une autre la remplace
let unwire: (() => void) | null = null
function unwirePage() { unwire?.(); unwire = null }

function render(id: string) {
  unwirePage()
  pj.innerHTML = projectHTML(id)
  pj.setAttribute('aria-label', proj(id).title)
  pj.scrollTop = 0
  frTypo(pj)
  wirePage(id)
  mountHero(id)
}

// l'en-tête : le diorama du projet, rendu par le moteur de la salle (src/dioramas.ts) ; sans WebGL 2, ou si le
// diorama ne peut pas se construire, la scène 2D de la carte (src/scenes.ts). Le projet suivant montre l'image
// fixe de sa carte.
function mountHero(id: string) {
  const win = pj.querySelector<HTMLElement>('.pj-win'), art = pj.querySelector<HTMLElement>('.pj-art')
  if (!win || !art) return
  const nx = pj.querySelector<HTMLCanvasElement>('.pj-next-art canvas')
  const next = ORDER[(ORDER.indexOf(id) + 1) % ORDER.length]
  const flat = () => { if (art.isConnected) { win.classList.add('flat'); mountScenes(win) } }
  if (!hall) { flat(); return }
  hall.page(id, art, nx ? { id: next, canvas: nx } : undefined).then((ok) => { if (!ok) flat() }, flat)
}

// la matrice se cale sur un projet : en fermant sa page, on retrouve sa carte au centre
function syncMatrix(id: string) {
  uTarget = uCur = near(ORDER.indexOf(id), uCur)
  const y = stage.offsetTop + pOfCard() * (stage.offsetHeight - innerHeight)
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y)
}

function showPage(id: string) {
  render(id)
  pj.hidden = false
  pj.scrollTop = 0 // un élément masqué ignore scrollTop : on le remet à zéro une fois visible
  lenis?.stop()
  openId = id
  dispatchEvent(new CustomEvent('act', { detail: 'projet:' + id }))
}

/** La page remplit l'écran : ce qu'il y a dessous peut s'arrêter. (Avant, la salle s'éteignait dès le clic.) */
function settled() {
  if (!openId) return
  document.documentElement.classList.add('pj-open'); world.pause(true)
  pj.focus({ preventScroll: true })
}

/** Ouvre un projet. card : on part de sa carte, au centre de la salle ; sinon la page apparaît. */
function openProject(id: string, card = false, push = true) {
  if (diveBusy() || openId === id) return
  const f = card ? fromCard(slots[ORDER.indexOf(id)]) : null
  openFrom(pj, f, { page: () => { if (!card) syncMatrix(id); showPage(id) }, onDone: settled })
  if (push) { history.pushState({ pj: id }, '', `#projet/${id}`); pushed = true }
}

function closeProject(fromPop = false) {
  if (!openId || diveBusy()) return
  if (!fromPop && pushed) { history.back(); return } // le popstate refermera la page
  if (!fromPop) history.replaceState(null, '', location.pathname + location.search)
  const i = ORDER.indexOf(openId)
  openId = null
  pushed = false
  unwirePage()
  closeTo(pj, () => {
    // on revient dans la carte seulement si elle est bien au centre de la salle
    const r = stage.getBoundingClientRect()
    return r.top <= 1 && r.bottom >= innerHeight - 1 && Math.abs(wrap(curU - i)) < 0.05 ? slots[i] : null
  }, {
    // la salle reprend sa place sous la page (la scène collante se recale), pendant que la page est encore là
    release: () => { document.documentElement.classList.remove('pj-open'); world.pause(false) },
    page: () => { hall?.unpage(); pj.hidden = true; pj.innerHTML = ''; lenis?.start() },
    onDone: () => cards[i]?.focus({ preventScroll: true }),
  })
}

/** Le projet suivant : son annonce, en bas de page, monte jusqu'à remplir l'écran, puis devient sa page. */
async function nextProject(id: string) {
  if (diveBusy()) return
  const nx = $('.pj-next', pj), max = pj.scrollHeight - pj.clientHeight
  if (!reduced && Math.abs(max - pj.scrollTop) > 2) {
    const y0 = pj.scrollTop, t0 = performance.now()
    await new Promise<void>((res) => { const f = (t: number) => { const k = clamp((t - t0) / 480); pj.scrollTop = y0 + (max - y0) * sss(k); if (k < 1) requestAnimationFrame(f); else res() }; requestAnimationFrame(f) })
  }
  const t = $('b', nx), rg = document.createRange(); rg.selectNodeContents(t)
  const f: From = { box: new DOMRect(0, 0, innerWidth, innerHeight), art: $('.pj-next-art', nx).getBoundingClientRect(), title: rg.getBoundingClientRect(), size: parseFloat(getComputedStyle(t).fontSize), rad: 0 }
  openFrom(pj, f, {
    page: () => {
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
  // les graphiques repliés en bas de page : dessinés quand on les ouvre (src/charts.ts)
  const undash = wireDashboard(pj)
  // ce qui entre à l'écran : les titres et les images
  const io = new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target) } }), { root: pj, threshold: 0.25 })
  $$('.ch-t, .dec-o, .im', pj).forEach((e) => io.observe(e))
  // les clips : ils jouent quand on les voit, un clic les arrête ; en mouvement réduit, ils attendent le clic
  const vio = new IntersectionObserver((ens) => ens.forEach((en) => { const v = en.target as HTMLVideoElement; if (en.isIntersecting && v.dataset.stop !== '1') v.play().catch(() => {}); else v.pause() }), { root: pj, threshold: 0.35 })
  $$<HTMLButtonElement>('.fi', pj).forEach((b) => {
    const v = $<HTMLVideoElement>('video', b), nom = v.getAttribute('aria-label')!
    const etat = () => { b.classList.toggle('stop', v.dataset.stop === '1'); b.setAttribute('aria-label', `${v.dataset.stop === '1' ? 'Lire' : 'Mettre en pause'} : ${nom}`) }
    if (reduced) v.dataset.stop = '1'
    b.addEventListener('click', () => { if (v.dataset.stop === '1') { delete v.dataset.stop; v.play().catch(() => {}) } else { v.dataset.stop = '1'; v.pause() } etat() })
    etat(); vio.observe(v)
  })
  // la chose à manipuler, et le graphique des projets qui en ont un : chargés avec la page
  const undo: (() => void)[] = []
  let gone = false
  const keep = (f: () => void) => { if (gone) f(); else undo.push(f) }
  $$('[data-essai]', pj).forEach((el) => {
    if (el.dataset.essai === 'graphe') import('./ia').then((x) => { if (!gone && el.isConnected) keep(x.mountReport(el, { id, accent: accOf(id), scroller: pj, reduced, typo: frTypo })) })
    else import('./essais').then((x) => { if (!gone && el.isConnected) keep(x.mountEssai(el, { scroller: pj, reduced, typo: frTypo })) })
  })
  // « Projets » s'efface quand on descend, revient dès qu'on remonte
  let y0 = 0
  const hide = () => { const y = pj.scrollTop, d = y - y0; if (Math.abs(d) < 6) return; pj.classList.toggle('lit', d > 0 && y > 120); y0 = y }
  pj.classList.remove('lit'); pj.addEventListener('scroll', hide, { passive: true }); undo.push(() => pj.removeEventListener('scroll', hide))
  // un renvoi ouvre la liste des sources et y descend
  $$<HTMLButtonElement>('.ref', pj).forEach((b) => b.addEventListener('click', () => {
    const d = $<HTMLDetailsElement>('.pj-x', pj), li = $(`#src-${b.dataset.ref}`, pj); d.open = true
    li.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }); li.classList.remove('seen'); void li.offsetWidth; li.classList.add('seen')
  }))
  unwire = () => { gone = true; undash(); io.disconnect(); vio.disconnect(); undo.forEach((f) => f()) }
  // galerie : plein écran au clic
  const lb = $('.lb', pj), lbImg = $<HTMLImageElement>('img', lb), lbP = $('p', lb)
  const gal = DOSSIERS[id].gallery
  $$<HTMLButtonElement>('.im', pj).forEach((b) => b.addEventListener('click', () => {
    const g = gal[+b.dataset.i!]
    lbImg.src = g.src; lbImg.alt = g.alt; lbP.textContent = g.alt
    lb.classList.toggle('m', !!g.mobile)
    lb.hidden = false
    $<HTMLButtonElement>('.lb-x', lb).focus()
    lb.dataset.from = b.dataset.i
  }))
  const closeLb = () => { lb.hidden = true; $<HTMLButtonElement>(`.im[data-i="${lb.dataset.from}"]`, pj)?.focus() }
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
  if (e.key === 'ArrowRight') { e.preventDefault(); goCard(Math.round(uTarget) + 1) }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); goCard(Math.round(uTarget) - 1) }
  else if (e.key === 'Enter' && !tgt.closest('button, a')) { e.preventDefault(); openProject(ORDER[idx(curU)], true) }
})

// ---------- sections du bas : leur code se charge quand on s'en approche (un écran et demi avant) ----------
// L'accueil ne télécharge que le voyage ; la suite arrive pendant qu'on marche.
const once = (f: () => Promise<unknown>) => { let p: Promise<unknown> | null = null; return () => (p ??= f().catch((e) => console.error(e))) }
const lazy = (el: HTMLElement, load: () => Promise<unknown>) =>
  new IntersectionObserver(([en], o) => { if (en.isIntersecting) { o.disconnect(); load() } }, { rootMargin: '150% 0px' }).observe(el)
// les sections du bas changent de hauteur en se construisant : un lien du menu doit donc les attendre avant de viser
// (sinon « Contact » s'arrêtait trois mille pixels trop haut). Elles se construisent aussi d'elles-mêmes au repos.
const SECTIONS: [HTMLElement, () => Promise<unknown>][] = [
  [$('#outils'), once(() => import('./toolbox').then((m) => m.initToolbox($('#outils'))))],
  [$('#ia'), once(() => import('./partage').then((m) => m.initPartage($('#ia'), { typo: frTypo, reduced })))],
  [$('#cv'), once(() => import('./cvsection').then((m) => m.initCv($('#cv'), { typo: frTypo, reduced })))],
]
for (const [el, load] of SECTIONS) lazy(el, load)
const buildAll = () => Promise.all(SECTIONS.map(([, load]) => load()))
addEventListener('load', () => setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(() => buildAll(), { timeout: 4000 }) : buildAll()), 2500), { once: true })
// la fin du voyage : le voyageur revenu au feu de camp, à côté des liens du contact (src/campfire.ts)
lazy($('#contact'), once(() => import('./campfire').then((m) => m.initCampfire($('#contact')))))

const upIO = new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); upIO.unobserve(en.target) } }), { threshold: 0.15 })
$$('.up').forEach((el) => upIO.observe(el))
// transitions d'immersion : chaque partie se défait en caractères dans la suivante
const sid = (id: string) => document.getElementById(id)
// (pas de rideau entre le CV et le contact : deux nuits voisines, la bande ne se lisait que comme des glyphes coupés)
initCurtains([['stage', 'ia'], ['ia', 'outils'], ['outils', 'cv']].flatMap(([a, b]) => { const x = sid(a), y = sid(b); return x && y ? [[x, y] as [HTMLElement, HTMLElement]] : [] }), reduced)
// titres de section : ils entrent en se resserrant (voir .tt dans styles.css)
// le clip-path du titre le rend invisible à l'IntersectionObserver : on observe son parent
const ttIO = new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) { en.target.querySelector('.tt')?.classList.add('in'); ttIO.unobserve(en.target) } }), { threshold: 0.15 })
$$('#ia h2, #outils h2, #cv h2, #contact h2').forEach((h) => { h.classList.add('tt'); if (h.parentElement) ttIO.observe(h.parentElement) })

// ---------- scroll fluide, liens vers une position de la scène ----------
const lenis = reduced ? null : new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 })
/** Va à une section ou à un point de la page, et y arrive vraiment : les sections se construisent d'abord, puis on
 *  revérifie à l'arrivée (une image ou une police peut encore avoir déplacé la page). */
let goStop: (() => void) | null = null
/** Un trajet demandé (menu, flèches de la salle) va jusqu'au bout : l'aimant des arrêts se tait tant qu'il dure. Sur un
 *  appareil lent, deux images espacées de plus de 220 ms passaient pour un arrêt, et le trajet s'échouait en route. */
let going = false
function travel(y: number, duration: number) {
  if (!lenis) { scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' }); return }
  going = true
  lenis.scrollTo(y, { duration, onComplete: () => { going = false } })
}
for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) addEventListener(e, () => { going = false }, { passive: true, capture: true })
async function goTo(target: number | HTMLElement) {
  goStop?.()
  if (typeof target === 'number') { travel(target, 1.6); return }
  await Promise.race([buildAll(), new Promise((ok) => setTimeout(ok, 1500))])
  await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
  // tant que la page bouge encore (une section finit de se construire, une image arrive), on reste calé sur la cible ;
  // le premier geste du visiteur (molette, doigt, clavier, autre lien) reprend la main
  goStop?.()
  let moving = true
  const aim = () => {
    if (moving || Math.abs(target.getBoundingClientRect().top) <= 3) return
    if (!lenis) { target.scrollIntoView(); return }
    moving = true
    lenis.scrollTo(target, { duration: 0.35, onComplete: () => { moving = false } })
  }
  const ro = new ResizeObserver(() => { lenis?.resize(); aim() })
  const poll = setInterval(aim, 300)
  const evs = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
  const stop = () => { ro.disconnect(); clearInterval(poll); clearTimeout(end); evs.forEach((e) => removeEventListener(e, stop)); goStop = null }
  const end = setTimeout(stop, 12000)
  evs.forEach((e) => addEventListener(e, stop, { passive: true }))
  goStop = stop
  ro.observe(document.body)
  if (lenis) lenis.scrollTo(target, { duration: 1.6, onComplete: () => { moving = false; aim() } })
  else { target.scrollIntoView(); moving = false }
}
// La boucle : à la fin, il est assis au feu, équipé et entouré ; au début, au même feu, seul et sans rien. « Reprendre la
// route » passe par la nuit et retombe sur la même image. On ne remonte pas tout le site à l'envers.
$('.again').addEventListener('click', (e) => {
  e.preventDefault(); e.stopImmediatePropagation()
  goStop?.(); going = false
  const n = document.createElement('div'); n.className = 'nuit'; document.body.append(n); void n.offsetWidth; n.classList.add('on')
  setTimeout(() => {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); else scrollTo(0, 0)
    setTimeout(() => { n.classList.remove('on'); setTimeout(() => n.remove(), 700) }, 420)
  }, 520)
})
$$<HTMLAnchorElement>('a[href^="#"]:not(.pj-next, .again)').forEach((a) => a.addEventListener('click', (e) => {
  const pAttr = a.dataset.p
  const el = document.querySelector<HTMLElement>(a.getAttribute('href')!)
  const pv = pAttr === 'matrix' ? pOfCard() : pAttr != null ? parseFloat(pAttr) : null
  const target: number | HTMLElement | null = pv != null ? stage.offsetTop + pv * (stage.offsetHeight - innerHeight) : el
  if (target == null) return
  e.preventDefault()
  goTo(target)
}))
// un aimant doux : quand le scroll s'arrête près d'une stèle, la page se cale sur son arrêt (le voyageur s'y arrête,
// ramasse la pièce, l'étiquette apparaît). Il ne retient jamais un scroll en cours.
if (lenis) {
  let idle = 0
  lenis.on('scroll', () => {
    clearTimeout(idle)
    idle = window.setTimeout(() => {
      if (openId || going || goStop) return
      const p = stageP(), d = seg(p, 'dive')
      if (p <= T.dive[0] || p >= T.dive[1]) return
      const { WALK, HOLD, STATIONS } = JOURNEY
      for (let i = 0; i < STATIONS.length; i++) {
        const c = i * (WALK + HOLD) + WALK + HOLD / 2
        const off = Math.abs(d - c)
        if (off < HOLD / 2 + 0.03 && off > 0.006) {
          const pc = T.dive[0] + c * (T.dive[1] - T.dive[0])
          lenis.scrollTo(stage.offsetTop + pc * (stage.offsetHeight - innerHeight), { duration: 0.9 })
          return
        }
      }
    }, 220)
  })
}
function raf(t: number) { lenis?.raf(t); frame(); requestAnimationFrame(raf) }

frTypo(document.body)
const mascot = initMascot($('#mascot-layer'))
initCursor()
requestAnimationFrame(raf)
// arrivée directe sur une page projet (lien partagé)
if (/^#projet\//.test(location.hash)) setTimeout(() => route(false), reduced ? 0 : 500)
