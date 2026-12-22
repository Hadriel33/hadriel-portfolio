// Cartes de la matrice et entrée dans un projet.
//
// Une carte est une affiche : la couleur du projet, sa scène en glyphes (src/dioramas.ts), son titre et une ligne, dans
// la même mise en page que la page qu'elle ouvre. Une tranche fine, une ombre au sol.
//
// Entrer dans un projet : la carte s'ouvre et devient la page (morph, plus bas).
// ?slow=N dans l'adresse ralentit les transitions N fois (pour les vérifier image par image).
import { proj, bgOf } from './project'
import { mountScenes, sceneLight } from './scenes'
import { mountDioramas, type Hall } from './dioramas'
import { esc } from './charts'
import './matrix.css'

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const SLOW = Math.max(1, Number(new URLSearchParams(location.search).get('slow')) || 1)
const SLAB = 9 // couches de la tranche

// ---------- les cartes ----------
// Une carte sobre, comme les cartes tramées de seanaiux et d'Eliza Ognyanova : la scène du projet occupe presque toute
// la face, puis le titre et une ligne (le fait le plus fort, `line` dans content.ts). Rien d'autre : ce que c'est,
// les chiffres et les compétences sont dans la page du projet. Toute la carte est un bouton.
// La scène est un diorama en volume rendu par le moteur de glyphes (src/dioramas.ts) ; sans WebGL 2, ou si un
// diorama ne se construit pas, la carte garde sa scène en glyphes 2D (src/scenes.ts).
let hall: Hall | null = null
export function buildCards(root: HTMLElement, order: string[]) {
  root.innerHTML = order.map((id, i) => {
    const p = proj(id)
    return `<div class="slot" data-i="${i}" style="--pb:${bgOf(id)}">
    <div class="c3d">
      <span class="slab" aria-hidden="true">${'<i></i>'.repeat(SLAB)}</span>
      <button class="card" type="button" data-id="${id}" aria-label="Ouvrir le projet ${esc(p.title)}">
        <span class="pc-win" aria-hidden="true"><span class="pc-art" data-scene="${id}"></span></span>
        <span class="pc-body">
          <span class="pc-ttl">${esc(p.title)}</span>
          <span class="pc-line">${esc(p.line)}</span>
        </span>
        <span class="veil" aria-hidden="true"></span>
      </button>
    </div>
    <span class="shadow" aria-hidden="true"></span>
  </div>`
  }).join('')
  root.querySelectorAll<HTMLElement>('.slab i').forEach((el, j) => el.style.setProperty('--z', String((j % SLAB) + 1)))
  hall = mountDioramas(root, (win) => mountScenes(win))
  if (!hall) mountScenes(root)
  const slots = [...root.querySelectorAll<HTMLElement>('.slot')]
  const cards = [...root.querySelectorAll<HTMLButtonElement>('.card')]
  // sur la carte du centre : au pointeur (souris), elle s'incline, les plans de la scène glissent, et une lumière
  // suit le pointeur dans la scène ; au focus clavier, la même lumière se pose au milieu de la scène
  slots.forEach((s, i) => {
    const c = cards[i], box = s.querySelector<HTMLElement>('.c3d')!, art = s.querySelector<HTMLElement>('.pc-art')!
    const rest = () => { box.style.setProperty('--rx', '0deg'); box.style.setProperty('--ry', '0deg'); s.style.setProperty('--px', '0'); s.style.setProperty('--py', '0') }
    c.addEventListener('pointermove', (e) => {
      if (!c.classList.contains('center') || e.pointerType !== 'mouse' || reduced) return
      const r = c.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
      box.style.setProperty('--rx', ((0.5 - y) * 7).toFixed(2) + 'deg')
      box.style.setProperty('--ry', ((x - 0.5) * 10).toFixed(2) + 'deg')
      s.style.setProperty('--px', (x - 0.5).toFixed(3))
      s.style.setProperty('--py', (y - 0.5).toFixed(3))
      const a = art.getBoundingClientRect()
      sceneLight(art, (e.clientX - a.left) / a.width, (e.clientY - a.top) / a.height)
      hall?.pointer(art, (e.clientX - a.left) / a.width, (e.clientY - a.top) / a.height)
    })
    c.addEventListener('pointerleave', () => { rest(); hall?.pointer(art, null); if (!c.matches(':focus-visible')) sceneLight(art, null) })
    c.addEventListener('focus', () => { if (c.matches(':focus-visible')) sceneLight(art, 0.5, 0.5) })
    c.addEventListener('blur', () => sceneLight(art, null))
  })
  return { slots, cards, hall }
}

// ---------- la transition ----------
// La carte ne disparaît pas derrière un effet : c'est elle qui devient la page. Son cadre s'ouvre jusqu'aux bords de
// l'écran, sa scène et son titre glissent de leur place dans la carte à leur place dans la page. La carte a déjà la couleur de la page.
// Sortir fait le chemin inverse. Tout est du vrai contenu, à tout instant : ni image figée, ni voile, ni fondu au noir.
let busy = false
export const diveBusy = () => busy
export type From = { box: DOMRect; art: DOMRect; title: DOMRect; size: number; rad: number }

/** Ce qu'il faut savoir de la carte pour en partir ou y revenir. */
export function fromCard(slot: HTMLElement): From {
  const card = slot.querySelector<HTMLElement>('.card')!, t = slot.querySelector<HTMLElement>('.pc-ttl')!, cs = getComputedStyle(card)
  return { box: card.getBoundingClientRect(), art: slot.querySelector('.pc-win')!.getBoundingClientRect(), title: textRect(t), size: parseFloat(getComputedStyle(t).fontSize), rad: parseFloat(cs.borderTopLeftRadius) || 0 }
}
const textRect = (e: HTMLElement) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect() }

const EASE = 'cubic-bezier(.72,0,.12,1)'
const run = (el: Element | null, k: Keyframe[], o: KeyframeAnimationOptions) => (el ? el.animate(k, { fill: 'both', easing: EASE, ...o, duration: (o.duration as number) * SLOW, delay: ((o.delay as number) ?? 0) * SLOW }) : null)

/** Joue l'ouverture (dir 1) ou la fermeture (dir -1) entre `f` et la page `pj`, déjà affichée et en haut. */
async function morph(pj: HTMLElement, f: From, dir: 1 | -1, whole: boolean) {
  const W = innerWidth, H = innerHeight, D = dir > 0 ? 1050 : 820, all: (Animation | null)[] = []
  const inset = `inset(${f.box.top}px ${W - f.box.right}px ${H - f.box.bottom}px ${f.box.left}px round ${f.rad}px)`, open = 'inset(0px 0px 0px 0px round 0px)'
  const seq = (a: Keyframe, b: Keyframe) => (dir > 0 ? [a, b] : [b, a])
  all.push(run(pj, seq({ clipPath: inset }, { clipPath: open }), { duration: D }))
  if (whole) {
    const media = pj.querySelector<HTMLElement>('.pj-media'), title = pj.querySelector<HTMLElement>('.pj-title')
    if (media) {
      const m = media.getBoundingClientRect(), s = Math.min(f.art.width / m.width, f.art.height / m.height)
      const x = f.art.left + f.art.width / 2 - (m.left + m.width / 2), y = f.art.top + f.art.height / 2 - (m.top + m.height / 2)
      all.push(run(media, seq({ transform: `translate(${x}px, ${y}px) scale(${s * 1.22})` }, { transform: 'none' }), { duration: D }))
    }
    if (title) {
      const t = textRect(title), k = f.size / parseFloat(getComputedStyle(title).fontSize)
      title.style.transformOrigin = '0 0'
      const o = title.getBoundingClientRect()
      all.push(run(title, seq({ transform: `translate(${f.title.left - o.left - (t.left - o.left) * k}px, ${f.title.top - o.top - (t.top - o.top) * k}px) scale(${k})` }, { transform: 'none' }), { duration: D }))
    }
    // le reste de l'en-tête arrive quand il a la place
    pj.querySelectorAll('.pj-intro > *, .pj-bar > *').forEach((e, i) => all.push(run(e, seq({ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }), dir > 0 ? { duration: 520, delay: D * 0.52 + i * 55, easing: 'cubic-bezier(.2,.7,.2,1)' } : { duration: 200, easing: 'ease-in' })))
  }
  // refermée depuis le milieu de la page : le contenu s'efface, il reste la couleur, celle de l'affiche
  else all.push(run(pj.querySelector('.pj-in'), [{ opacity: 1 }, { opacity: 0 }], { duration: D * 0.5, easing: 'ease-in' }))
  await Promise.all(all.map((a) => a?.finished.catch(() => {})))
  return () => all.forEach((a) => a?.cancel())
}

type Hooks = { page: () => void; onDone?: () => void }
const safe = (f: () => void) => { try { f() } catch (e) { console.error(e) } }
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

/** Ouvrir : `page` affiche la page, `f` dit d'où elle part (une carte, l'annonce du projet suivant). */
export async function openFrom(pj: HTMLElement, f: From | null, h: Hooks) {
  if (busy) return
  busy = true
  try {
    if (!f || reduced) { pj.style.opacity = '0'; safe(h.page); await frame(); await run(pj, [{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 160 : 420, easing: 'ease' })!.finished; pj.getAnimations().forEach((a) => a.cancel()); pj.style.opacity = '' }
    else { safe(h.page); (await morph(pj, f, 1, true))() }
  } finally { pj.style.opacity = ''; busy = false }
  h.onDone?.()
}
/** Fermer : la page se referme sur sa carte ; plus bas dans la page, seul le cadre se referme. */
export async function closeTo(pj: HTMLElement, get: () => HTMLElement | null, h: Hooks & { release: () => void }) {
  if (busy) return
  busy = true
  let undo = () => {}
  try {
    safe(h.release)
    await frame()
    const slot = reduced ? null : get()
    if (slot) {
      pj.style.background = getComputedStyle(pj.querySelector('.pj-in')!).backgroundColor
      undo = await morph(pj, fromCard(slot), -1, pj.scrollTop < 4)
      await run(pj, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease' })!.finished
    }
    else await run(pj, [{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 140 : 320, easing: 'ease' })!.finished
    safe(h.page)
  } finally { undo(); pj.style.background = ''; pj.getAnimations().forEach((a) => a.cancel()); busy = false }
  h.onDone?.()
}
