// Cartes de la matrice et entrée dans un projet.
//
// Une carte est un objet : une face (l'affiche en glyphes du projet, en retrait derrière le texte), une tranche
// faite de fines couches empilées en profondeur (on la voit quand la carte tourne), une ombre au sol et un reflet.
// La lumière reste neutre : aucun halo de couleur.
//
// Entrer : la carte vient vers la caméra et remplit l'écran, l'affiche grandit jusqu'à ce qu'on passe entre deux
// caractères, puis la page du projet apparaît, à sa couleur (moins d'une seconde et demie). Sortir fait le
// chemin inverse quand la carte est au centre de la matrice, un fondu sinon. Mouvement réduit : un fondu court.
// Le tout est dessiné sur un seul canvas posé au-dessus de la page, le temps de la transition.
// ?slow=N dans l'adresse ralentit les transitions N fois (pour les vérifier image par image).
import { DOSSIERS } from './dossiers'
import { proj, posterCanvas } from './project'
import { mountPosters, zoomSource, drawZoom, type ZoomSrc } from './posters'
import { esc } from './charts'
import './matrix.css'

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const SLOW = Math.max(1, Number(new URLSearchParams(location.search).get('slow')) || 1)
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ss = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t) }
const SLAB = 9 // couches de la tranche

// ---------- les cartes ----------
export function buildCards(root: HTMLElement, order: string[]) {
  root.innerHTML = order.map((id, i) => {
    const p = proj(id), d = DOSSIERS[id]
    return `<div class="slot" data-i="${i}" style="--bg:${p.bg};--ink:${p.ink};--acc:${p.accent}">
    <div class="c3d">
      <span class="slab" aria-hidden="true">${'<i></i>'.repeat(SLAB)}</span>
      <button class="card" type="button" data-id="${id}" aria-label="${esc(p.title)}, ${esc(p.kind)}">
        <span class="win" aria-hidden="true"><span class="art">${posterCanvas(id, 'card')}</span></span>
        ${i === 0 ? '<span class="flag">Projet phare</span>' : ''}
        <span class="meta"><span class="cell" aria-hidden="true">projets.${id}</span><span class="ttl">${esc(p.title)}</span><span class="kind">${esc(p.kind)}</span>
          <span class="tags">${d.skills.map((s) => `<i>${esc(s)}</i>`).join('')}</span></span>
        <span class="go" aria-hidden="true">Entrer <i>→</i></span>
        <span class="shine" aria-hidden="true"></span><span class="veil" aria-hidden="true"></span>
      </button>
    </div>
    <span class="shadow" aria-hidden="true"></span>
  </div>`
  }).join('')
  root.querySelectorAll<HTMLElement>('.slab i').forEach((el, j) => el.style.setProperty('--z', String((j % SLAB) + 1)))
  mountPosters(root)
  const slots = [...root.querySelectorAll<HTMLElement>('.slot')]
  const cards = [...root.querySelectorAll<HTMLButtonElement>('.card')]
  // au survol de la carte du centre (souris seulement) : elle s'incline, l'affiche glisse derrière la face
  slots.forEach((s, i) => {
    const c = cards[i], box = s.querySelector<HTMLElement>('.c3d')!
    c.addEventListener('pointermove', (e) => {
      if (!c.classList.contains('center') || e.pointerType !== 'mouse' || reduced) return
      const r = c.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
      box.style.setProperty('--rx', ((0.5 - y) * 9).toFixed(2) + 'deg')
      box.style.setProperty('--ry', ((x - 0.5) * 13).toFixed(2) + 'deg')
      s.style.setProperty('--px', (x - 0.5).toFixed(3))
      s.style.setProperty('--py', (y - 0.5).toFixed(3))
      c.style.setProperty('--mx', (x * 100).toFixed(1) + '%')
      c.style.setProperty('--my', (y * 100).toFixed(1) + '%')
    })
    c.addEventListener('pointerleave', () => { box.style.setProperty('--rx', '0deg'); box.style.setProperty('--ry', '0deg'); s.style.setProperty('--px', '0'); s.style.setProperty('--py', '0') })
  })
  return { slots, cards }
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

type Geo = { z: ZoomSrc; card: DOMRect; win: DOMRect; rad: number; wrad: number; K: number }
function geoOf(slot: HTMLElement): Geo | null {
  const cv = slot.querySelector<HTMLCanvasElement>('canvas.pst')
  const z = zoomSource(cv)
  if (!z) return null
  const card = slot.querySelector('.card')!.getBoundingClientRect()
  const winEl = slot.querySelector('.win')!, win = winEl.getBoundingClientRect()
  const rad = parseFloat(getComputedStyle(slot.querySelector('.card')!).borderTopLeftRadius) || 20
  const wrad = parseFloat(getComputedStyle(winEl).borderTopLeftRadius) || 12
  // grossissement final : une cellule fait alors une fois et demie l'écran, on est passé entre les caractères
  const K = (1.5 * Math.max(innerWidth, innerHeight)) / z.c
  return { z, card, win, rad, wrad, K }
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
  g.fillStyle = z.bg
  if (covered) g.fillRect(0, 0, W, H)
  else { g.beginPath(); g.roundRect(cx0, cy0, cw, ch, G.rad * k); g.fill() }
  // la fenêtre de l'affiche : on ne dessine les glyphes que dedans
  const wx = X(G.win.left), wy = Y(G.win.top), ww = G.win.width * k, wh = G.win.height * k
  g.save()
  g.beginPath(); g.roundRect(wx, wy, ww, wh, G.wrad * k); g.clip()
  drawZoom(g, z, k, tx, ty, W, H)
  g.restore()
  // un filet de lumière sur le bord de la carte, qui s'efface en approchant
  if (!covered && e < 0.5) { g.strokeStyle = `rgba(255,255,255,${(0.22 * (1 - e * 2)).toFixed(3)})`; g.lineWidth = 1; g.beginPath(); g.roundRect(cx0 + 0.5, cy0 + 0.5, cw - 1, ch - 1, G.rad * k); g.stroke() }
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

type Hooks = { onCovered: () => void; onDone?: () => void }

/** Fondu par la couleur du projet : pour le projet suivant, une arrivée directe, ou en mouvement réduit. */
export async function fadeThrough(bg: string, h: Hooks) {
  if (busy) return
  busy = true
  show()
  const half = reduced ? 140 : 300
  ov.style.opacity = '1'
  await run(half, (t) => { g.clearRect(0, 0, W, H); g.globalAlpha = ss(t); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.globalAlpha = 1 })
  h.onCovered()
  await new Promise((r) => requestAnimationFrame(r))
  await run(half, (t) => { ov.style.opacity = String(1 - ss(t)) })
  hide()
  busy = false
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
  // 0 à 1050 ms : la carte vient à nous, l'affiche grandit, on passe entre les caractères
  ov.style.opacity = '0'
  await run(1050, (t) => {
    ov.style.opacity = String(ss(t / 0.08)) // le texte de la carte s'efface, l'affiche prend le relais
    const full = paint(G, curve(t))
    if (full && !done) { done = true; h.onCovered() }
  })
  if (!done) { g.fillStyle = bg; g.fillRect(0, 0, W, H); h.onCovered() }
  slot.classList.remove('diving')
  // 1050 à 1350 ms : la page, déjà dessous, apparaît
  await run(300, (t) => { ov.style.opacity = String(1 - ss(t)) })
  hide()
  busy = false
  h.onDone?.()
}

/** Sortir : la page s'efface dans sa couleur, puis on recule hors de l'affiche jusqu'à retrouver la carte. */
export async function diveOut(getSlot: () => HTMLElement | null, bg: string, h: Hooks) {
  if (busy) return
  if (reduced) return fadeThrough(bg, h)
  busy = true
  show()
  await run(200, (t) => { g.clearRect(0, 0, W, H); g.globalAlpha = ss(t); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.globalAlpha = 1 })
  h.onCovered()
  // deux images : la matrice se recale sur la carte avant de la mesurer
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  const slot = getSlot()
  const G = slot ? geoOf(slot) : null
  if (!slot || !G) {
    await run(300, (t) => { ov.style.opacity = String(1 - ss(t)) })
  } else {
    slot.classList.add('diving')
    await run(950, (t) => paint(G, curve(1 - t)))
    slot.classList.remove('diving')
    await run(160, (t) => { ov.style.opacity = String(1 - t) })
  }
  hide()
  busy = false
  h.onDone?.()
}

export const diveBusy = () => busy
