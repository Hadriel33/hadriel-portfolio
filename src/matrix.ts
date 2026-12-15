// Cartes de la matrice et entrée dans un projet.
//
// Une carte est un objet : une face (le diorama du projet en glyphes, src/dioramas.ts, puis un titre et une ligne),
// une tranche faite de fines couches empilées en profondeur (on la voit quand la carte tourne), une ombre au sol et
// un reflet. La lumière reste neutre : aucun halo de couleur autour de la carte.
//
// Entrer : la carte vient vers la caméra et remplit l'écran, la scène grandit jusqu'à ce que ses caractères soient
// grands comme la main (on reste toujours au milieu des glyphes, jamais dans le vide entre deux), puis la page du projet
// apparaît par-dessus eux, en fondu, pendant qu'ils continuent d'approcher (1,35 s en tout). Aucune image vide.
// Sortir fait le chemin inverse quand la carte est au centre de la matrice : les glyphes reviennent sur la page, puis
// on recule jusqu'à la carte ; un fondu sinon. Mouvement réduit : un fondu court.
// Le tout est dessiné sur un seul canvas posé au-dessus de la page, le temps de la transition.
// ?slow=N dans l'adresse ralentit les transitions N fois (pour les vérifier image par image).
import { proj } from './project'
import { mountScenes, sceneLight, zoomSource, drawZoom } from './scenes'
import { mountDioramas, type Hall, type Zoom } from './dioramas'
import { esc } from './charts'
import './matrix.css'

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const SLOW = Math.max(1, Number(new URLSearchParams(location.search).get('slow')) || 1)
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ss = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t) }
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
    return `<div class="slot" data-i="${i}">
    <div class="c3d">
      <span class="slab" aria-hidden="true">${'<i></i>'.repeat(SLAB)}</span>
      <button class="card" type="button" data-id="${id}" aria-label="Ouvrir le projet ${esc(p.title)}">
        <span class="pc-win" aria-hidden="true"><span class="pc-art" data-scene="${id}"></span></span>
        <span class="pc-body">
          <span class="pc-ttl">${esc(p.title)}</span>
          <span class="pc-line">${esc(p.line)}</span>
        </span>
        <span class="pc-cm" aria-hidden="true"></span><span class="veil" aria-hidden="true"></span>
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
const ov = document.createElement('canvas')
ov.className = 'dive-ov'
ov.setAttribute('aria-hidden', 'true')
document.body.appendChild(ov)
const g = ov.getContext('2d')!
let busy = false
let W = 0, H = 0, dpr = 1
function fit() {
  dpr = Math.min(2, devicePixelRatio || 1)
  W = innerWidth; H = innerHeight
  ov.width = Math.round(W * dpr); ov.height = Math.round(H * dpr)
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
}
const show = () => { fit(); ov.classList.add('on'); ov.style.opacity = '1' }
const hide = () => { ov.classList.remove('on'); g.clearRect(0, 0, W, H) }

type Geo = { z: Zoom; card: DOMRect; win: DOMRect; rad: number; wrad: number; K: number; body: string; dark: string }
// la scène à grossir : le diorama figé, ou la scène 2D
function zoomOf(art: HTMLElement | null): Zoom | null {
  const d = art && hall ? hall.zoom(art) : null
  if (d) return d
  const z = zoomSource(art)
  return z && { c: z.c, fx: z.fx, fy: z.fy, draw: (g, k, tx, ty, vw, vh) => drawZoom(g, z, k, tx, ty, vw, vh) }
}
function geoOf(slot: HTMLElement): Geo | null {
  const z = zoomOf(slot.querySelector<HTMLElement>('.pc-art'))
  if (!z) return null
  const cardEl = slot.querySelector('.card')!, card = cardEl.getBoundingClientRect()
  const winEl = slot.querySelector('.pc-win')!, win = winEl.getBoundingClientRect()
  const cs = getComputedStyle(cardEl), ws = getComputedStyle(winEl)
  const rad = parseFloat(cs.borderTopLeftRadius) || 0
  const wrad = parseFloat(ws.borderTopLeftRadius) || 0
  // grossissement final : une case fait alors un dixième du petit côté de l'écran (on lit encore les glyphes, une
  // dizaine par écran), et la fenêtre de la scène couvre tout l'écran, point visé au centre (sinon la page
  // apparaîtrait autour d'elle d'un coup)
  const vw = innerWidth, vh = innerHeight
  const cover = Math.max(vw / 2 / Math.max(1, z.fx - win.left), vw / 2 / Math.max(1, win.right - z.fx), vh / 2 / Math.max(1, z.fy - win.top), vh / 2 / Math.max(1, win.bottom - z.fy))
  const K = Math.max(cover * 1.12, Math.min(vw, vh) / 10 / z.c)
  return { z, card, win, rad, wrad, K, body: cs.backgroundColor, dark: ws.backgroundColor }
}

/** Une image du zoom : e de 0 (la carte telle qu'elle est) à 1 (on a traversé l'affiche). */
function paint(G: Geo, e: number) {
  const { z, K } = G
  const k = Math.pow(K, e)
  // le point visé glisse vers le centre de l'écran pendant qu'on avance
  const m = ss(e * 1.6)
  const tx = z.fx + (W / 2 - z.fx) * m, ty = z.fy + (H / 2 - z.fy) * m
  const X = (x: number) => tx + (x - z.fx) * k, Y = (y: number) => ty + (y - z.fy) * k
  g.clearRect(0, 0, W, H)
  const cx0 = X(G.card.left), cy0 = Y(G.card.top), cw = G.card.width * k, ch = G.card.height * k
  const covered = cx0 <= 0 && cy0 <= 0 && cx0 + cw >= W && cy0 + ch >= H
  g.fillStyle = G.body
  if (covered) g.fillRect(0, 0, W, H)
  else { g.beginPath(); g.roundRect(cx0, cy0, cw, ch, G.rad * k); g.fill() }
  // la fenêtre de la scène : on ne dessine les glyphes que dedans
  const wx = X(G.win.left), wy = Y(G.win.top), ww = G.win.width * k, wh = G.win.height * k
  g.save()
  g.beginPath(); g.roundRect(wx, wy, ww, wh, G.wrad * k); g.clip()
  g.fillStyle = G.dark; g.fillRect(wx, wy, ww, wh)
  z.draw(g, k, tx, ty, W, H)
  g.restore()
  // le filet du panneau, qui s'efface en approchant
  if (!covered && e < 0.5) { g.strokeStyle = `rgba(160,156,172,${(0.6 * (1 - e * 2)).toFixed(3)})`; g.lineWidth = 1; g.beginPath(); g.roundRect(cx0 + 0.5, cy0 + 0.5, cw - 1, ch - 1, G.rad * k); g.stroke() }
  return wx <= 0 && wy <= 0 && wx + ww >= W && wy + wh >= H
}
// courbe du zoom (en logarithme du grossissement) : un départ doux, puis on file
const curve = (t: number) => 0.2 * t + 0.8 * t * t * (3 - 2 * t) * (0.6 + 0.4 * t)

function run(ms: number, step: (t: number) => void) {
  return new Promise<void>((res) => {
    const t0 = performance.now(), D = ms * SLOW
    const f = (now: number) => { const t = clamp((now - t0) / D); step(t); if (t < 1) requestAnimationFrame(f); else res() }
    requestAnimationFrame(f)
  })
}

type Hooks = { onCovered: () => void; onDone?: () => void; release?: () => void }

/** Fondu par la couleur du projet : pour le projet suivant, une arrivée directe, ou en mouvement réduit. */
/** Une erreur dans la page qui s'ouvre ne doit jamais laisser le voile de transition posé. */
const safe = (f: () => void) => { try { f() } catch (e) { console.error(e) } }

export async function fadeThrough(bg: string, h: Hooks) {
  if (busy) return
  busy = true
  show()
  const half = reduced ? 140 : 300
  ov.style.opacity = '1'
  try {
    await run(half, (t) => { g.clearRect(0, 0, W, H); g.globalAlpha = ss(t); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.globalAlpha = 1 })
    safe(h.onCovered) // une erreur dans la page ne doit jamais laisser le voile posé
    await new Promise((r) => requestAnimationFrame(r))
    await run(half, (t) => { ov.style.opacity = String(1 - ss(t)) })
  } finally {
    hide()
    busy = false
  }
  h.onDone?.()
}

/** Entrer dans la carte du centre. */
export async function diveIn(slot: HTMLElement, bg: string, h: Hooks) {
  const G = reduced ? null : geoOf(slot)
  if (!G) return fadeThrough(bg, h)
  if (busy) return
  busy = true
  show()
  slot.classList.add('diving')
  let done = false
  // 0 à 820 ms : la carte vient à nous, l'affiche grandit, ses glyphes remplissent l'écran
  ov.style.opacity = '0'
  try {
    await run(820, (t) => {
      ov.style.opacity = String(ss(t / 0.08)) // le texte de la carte s'efface, l'affiche prend le relais
      const full = paint(G, curve(t))
      if (full && !done) { done = true; safe(h.onCovered) }
    })
    // la fenêtre couvre l'écran à la fin du zoom (voir geoOf) : la page est posée dessous, cachée par les glyphes
    if (!done) { done = true; safe(h.onCovered) }
    slot.classList.remove('diving')
    // 820 à 1350 ms : les glyphes continuent d'approcher pendant que la page apparaît par-dessus eux
    await run(530, (t) => { paint(G, 1 + 0.14 * ss(t)); ov.style.opacity = String(1 - ss(t)) })
  } finally {
    slot.classList.remove('diving')
    hide()
    busy = false
  }
  h.onDone?.()
}

/** Sortir : les glyphes de l'affiche reviennent par-dessus la page, puis on recule hors de l'affiche jusqu'à
 *  retrouver la carte. Si la carte n'est pas au centre de la matrice : un fondu par la nuit. */
export async function diveOut(getSlot: () => HTMLElement | null, bg: string, h: Hooks) {
  if (busy) return
  if (reduced) return fadeThrough(bg, h)
  busy = true
  show()
  ov.style.opacity = '0'
  let slot: HTMLElement | null = null
  try {
    slot = getSlot()
    if (slot) safe(() => h.release?.())
    const G = slot ? geoOf(slot) : null
    if (!slot || !G) {
      ov.style.opacity = '1'
      await run(200, (t) => { g.clearRect(0, 0, W, H); g.globalAlpha = ss(t); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.globalAlpha = 1 })
      safe(h.onCovered)
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      await run(300, (t) => { ov.style.opacity = String(1 - ss(t)) })
    } else {
      slot.classList.add('diving')
      // 0 à 260 ms : les glyphes, tout près, reviennent sur la page
      await run(260, (t) => { paint(G, 1 + 0.14 * (1 - ss(t))); ov.style.opacity = String(ss(t)) })
      safe(h.onCovered)
      // 260 à 1160 ms : on recule hors de l'affiche jusqu'à la carte
      await run(900, (t) => paint(G, curve(1 - t)))
      slot.classList.remove('diving')
      await run(160, (t) => { ov.style.opacity = String(1 - t) })
    }
  } finally {
    slot?.classList.remove('diving')
    hide()
    busy = false
  }
  h.onDone?.()
}

export const diveBusy = () => busy
