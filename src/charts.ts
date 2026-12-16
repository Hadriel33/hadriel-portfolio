// Graphiques des tableaux de bord, dessinés à la main en SVG et HTML (aucune bibliothèque).
// Règles : les couleurs viennent du projet (variables CSS --ink, --acc), chaque panneau affiche sa source,
// aucune valeur n'est calculée ni extrapolée : on dessine exactement ce que dit dossiers.ts.
// Lecture : le chiffre clé d'abord (en tête du panneau), puis la forme, puis une annotation fine reliée à la donnée
// par un trait de 1 px (src/annotations.ts). Survol, toucher et clavier donnent la valeur exacte et sa période ;
// un tableau caché donne toutes les valeurs aux lecteurs d'écran. Chaque graphique se dessine une seule fois, quand il
// entre à l'écran ; la courbe est dessinée à la largeur réelle de son panneau (textes à 11 px vrais, filets de 1 px).
import type { Chart, Kpi } from './dossiers'
import { NOTES, type Note } from './annotations'

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
/** Une source lisible : le jour reste collé à son mois (« 4 juin 2026 » ne se coupe pas après le 4). */
export const srcHTML = (s: string) => esc(s).replace(/(\d) (?=(?:janv\.|févr\.|mars|avr\.|mai|juin|juil\.|août|sept\.|oct\.|nov\.|déc\.))/g, '$1 ')
const fr = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 }).replace(/[  ]/g, ' ')
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s)
const dLabel = (s: string) => { const [, m, d] = s.split('-').map(Number); return `${d === 1 ? '1er' : d} ${MOIS[m - 1]}` }
const dFull = (s: string) => `${dLabel(s)} ${s.slice(0, 4)}`
const notesOf = (title: string): Note[] => NOTES[title] ?? []
const sfx = (unit: string) => (unit === '%' ? ' %' : unit && unit.length <= 2 ? ` ${unit}` : '')

/** Largeur d'un panneau dans la grille de 6 colonnes : les graphiques larges prennent la rangée. */
export function baseSpan(c: Chart): number {
  if (c.type === 'line' || c.type === 'flow' || (c.type === 'rule' && c.compact)) return 6
  if (c.type === 'pair') return 2
  return 3
}

// les courbes sont dessinées au montage, à la largeur réelle : on garde leurs données ici
const LINES = new Map<string, Extract<Chart, { type: 'line' }>>()
let uid = 0

// ---------------------------------------------------------------- courbe
function line(c: Extract<Chart, { type: 'line' }>, id: string) {
  LINES.set(id, c)
  const n = c.points.length, lp = c.points[n - 1], first = c.points[0]
  const val = (p: typeof lp) => p.label ?? fr(p.y) + sfx(c.unit)
  const per = (p: typeof lp) => (isDate(p.x) ? `relevé du ${dFull(p.x)}` : `passage ${p.x}`)
  const rows = c.points.map((p) => `<tr><th scope="row">${esc(isDate(p.x) ? dFull(p.x) : p.x)}</th><td>${esc(p.label ? `${p.label}, ${fr(p.y)}${sfx(c.unit)}` : fr(p.y) + sfx(c.unit))}</td></tr>`).join('')
  return {
    read: `<p class="ch-read"><b>${esc(val(lp))}</b><span>${esc(per(lp))}</span></p>`,
    body: `<div class="ln" data-ln="${id}" tabindex="0" role="img" aria-label="${esc(`${c.title} : de ${val(first)} (${per(first)}) à ${val(lp)} (${per(lp)}). Détail dans le tableau qui suit.`)}"></div>
      <table class="sr-only"><caption>${esc(c.title)}</caption><thead><tr><th scope="col">${isDate(first.x) ? 'Relevé' : 'Passage'}</th><th scope="col">Valeur</th></tr></thead><tbody>${rows}</tbody></table>`,
  }
}

/** Largeur d'un caractère de Departure Mono à 11 px (mesurée une fois la police chargée). */
let MONO_W = 0
function monoW() {
  if (MONO_W) return MONO_W
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return 7
  ctx.font = "11px 'Departure Mono', ui-monospace, monospace"
  const w = ctx.measureText('0123456789').width / 10
  if (document.fonts?.check("11px 'Departure Mono'")) MONO_W = w
  return w || 7
}

type LineState = { X: (i: number) => number; Y: (v: number) => number; c: Extract<Chart, { type: 'line' }>; W: number; H: number; cur: number }
const LSTATE = new WeakMap<HTMLElement, LineState>()

/** Dessine (ou redessine) une courbe à la largeur de son panneau. */
function drawLine(el: HTMLElement, W: number) {
  const c = LINES.get(el.dataset.ln!)
  if (!c) return
  const narrow = W < 480
  const H = narrow ? 228 : 268, L = 46, R = 14, T = 20, B = 30
  const n = c.points.length
  const max = c.max ?? Math.ceil(Math.max(...c.points.map((p) => p.y)) / 10) * 10
  // des relevés datés se placent sur une vraie échelle de temps (les semaines sautées restent des trous) ;
  // des passages sans date sont espacés régulièrement
  const dated = isDate(c.points[0].x)
  const tOf = (x: string) => Date.parse(x + 'T12:00:00Z')
  const t0 = dated ? tOf(c.points[0].x) : 0, t1 = dated ? tOf(c.points[n - 1].x) : 1
  const XT = (t: number) => L + ((t - t0) / (t1 - t0)) * (W - L - R)
  const X = (i: number) => (dated ? XT(tOf(c.points[i].x)) : L + (i / (n - 1)) * (W - L - R))
  const Y = (v: number) => T + (1 - v / max) * (H - T - B)
  const r1 = (v: number) => Math.round(v) + 0.5 // filets de 1 px nets
  const pts = c.points.map((p, i) => `${X(i).toFixed(1)} ${Y(p.y).toFixed(1)}`)
  const d = 'M' + pts.join(' L')
  const area = `${d} L${X(n - 1).toFixed(1)} ${Y(0)} L${X(0).toFixed(1)} ${Y(0)} Z`
  const steps = narrow ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]
  const grid = steps.map((k) => { const v = Math.round(max * k), y = r1(Y(v)); return `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}"/><text class="tk" x="${L - 10}" y="${y + 4}" text-anchor="end">${v}${c.unit === '%' ? ' %' : ''}</text>` }).join('')
  // axe x : une étiquette par mois (une sur deux si l'écran est étroit), sinon chaque passage s'il y a la place
  const xs: string[] = []
  if (dated) {
    // un repère au 1er de chaque mois ; le premier mois s'écrit au premier relevé
    const [y0, m0] = c.points[0].x.split('-').map(Number)
    let k = 0
    for (let y = y0, m = m0; ; m++) {
      if (m > 12) { m = 1; y++ }
      const first = y === y0 && m === m0
      const t = first ? t0 : Date.UTC(y, m - 1, 1, 12)
      if (t > t1) break
      const x = XT(t)
      if (!narrow || k % 2 === 0) xs.push(`${first ? '' : `<line class="mtk" x1="${Math.round(x) + 0.5}" x2="${Math.round(x) + 0.5}" y1="${H - B}" y2="${H - B + 4}"/>`}<text class="tk" x="${x.toFixed(1)}" y="${H - 8}" text-anchor="${first ? 'start' : x > W - R - 16 ? 'end' : 'middle'}">${MOIS[m - 1]}</text>`)
      k++
    }
  } else {
    // chaque passage s'écrit s'il a la place ; le dernier est toujours écrit
    const cw = monoW(), box = (i: number) => { const w = c.points[i].x.length * cw, x = X(i); return i === 0 ? [x, x + w] : i === n - 1 ? [x - w, x] : [x - w / 2, x + w / 2] }
    const keep: number[] = []
    const lastBox = box(n - 1)
    c.points.forEach((_, i) => {
      if (i === n - 1) { keep.push(i); return }
      const [a, b] = box(i)
      const prev = keep.length ? box(keep[keep.length - 1])[1] : -Infinity
      if (a > prev + 10 && b < lastBox[0] - 10) keep.push(i)
    })
    keep.forEach((i) => xs.push(`<text class="tk" x="${X(i).toFixed(1)}" y="${H - 8}" text-anchor="${i === n - 1 ? 'end' : i === 0 ? 'start' : 'middle'}">${esc(c.points[i].x)}</text>`))
  }
  const dots = c.points.map((p, i) => (n <= 12 && i < n - 1 ? `<circle class="pt" cx="${X(i).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="3"/>` : '')).join('')
  // annotations : un point cerclé, un trait de 1 px, une légende en mono 11
  // la légende cherche une place libre : ni sur la courbe, ni sur une autre légende, dans le cadre du graphique
  const cw = monoW(), lh = 15
  const segs = c.points.map((p, i) => [X(i), Y(p.y)] as const)
  const hitsLine = (x0: number, x1: number, y0: number, y1: number) => segs.some(([xa, ya], i) => {
    if (i === n - 1) return false
    const [xb, yb] = segs[i + 1]
    const lo = Math.max(x0, Math.min(xa, xb)), hi = Math.min(x1, Math.max(xa, xb))
    if (lo > hi) return false
    const yAt = (x: number) => (xb === xa ? ya : ya + ((x - xa) / (xb - xa)) * (yb - ya))
    const ya2 = yAt(lo), yb2 = yAt(hi)
    return Math.max(ya2, yb2) > y0 && Math.min(ya2, yb2) < y1
  })
  const boxes: [number, number, number, number][] = []
  const anns = notesOf(c.title).map((a) => {
    const i = c.points.findIndex((p) => p.x === a.at)
    if (i < 0) return ''
    const px = Math.round(X(i)) + 0.5, py = Y(c.points[i].y)
    const txt = narrow && a.short ? a.short : a.t
    const tw = Math.max(...txt.map((s) => s.length)) * cw, th = txt.length * lh
    let best: { up: boolean; right: boolean; edge: number } | null = null
    const dirs = a.dir === 'down' ? [false, true] : [true, false]
    search: for (const up of dirs) for (const off of [40, 56, 72, 92, 112, 132]) for (const right of px > W * 0.58 ? [true, false] : [false, true]) {
      const edge = up ? py - off : py + off
      const top = up ? edge - th + 6 : edge - 6, bot = top + th
      const x0 = right ? px - 8 - tw : px + 8, x1 = x0 + tw
      if (top < T - 4 || bot > H - B - 2 || x0 < L + 2 || x1 > W - 2) continue
      if (hitsLine(x0 - 4, x1 + 4, top - 3, bot + 3)) continue
      if (boxes.some(([a0, b0, a1, b1]) => x0 < a1 + 6 && x1 > a0 - 6 && top < b1 + 4 && bot > b0 - 4)) continue
      best = { up, right, edge }; boxes.push([x0, top, x1, bot]); break search
    }
    if (!best) return '' // pas de place à cette largeur : la valeur reste dans l'info-bulle et le tableau
    const { up, right, edge } = best
    const tx = right ? px - 8 : px + 8
    const lines = txt.map((s, k) => `<text x="${tx}" y="${(up ? edge - (txt.length - 1 - k) * lh : edge + k * lh) + 4}" text-anchor="${right ? 'end' : 'start'}">${esc(s)}</text>`).join('')
    return `<g class="ann"><circle cx="${px}" cy="${py.toFixed(1)}" r="5"/><path d="M${px} ${(py + (up ? -5 : 5)).toFixed(1)} V${edge} H${right ? px - 5 : px + 5}"/>${lines}</g>`
  }).join('')
  const gid = `gf-${el.dataset.ln}`
  const lx = X(n - 1).toFixed(1), ly = Y(c.points[n - 1].y).toFixed(1)
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
    <defs><pattern id="${gid}" width="24" height="24" patternUnits="userSpaceOnUse" x="${L}" y="${T}"><path d="M0 -2.5V2.5M-2.5 0H2.5M24 -2.5V2.5M21.5 0H26.5M0 21.5V26.5M-2.5 24H2.5M24 21.5V26.5M21.5 24H26.5"/><circle cx="12" cy="12" r=".75"/></pattern></defs>
    <rect class="gf" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="url(#${gid})"/>
    <g class="grid">${grid}</g><g class="xl">${xs.join('')}</g>
    <path class="area" d="${area}"/>
    <path class="stroke" d="${d}" pathLength="1"/>
    <g class="dots">${dots}</g>
    ${anns}
    <circle class="end" cx="${lx}" cy="${ly}" r="4.5"/>
    <g class="xh" visibility="hidden"><line y1="${T}" y2="${H - B}"/><circle r="4.5"/></g>
  </svg>`
  const prev = LSTATE.get(el)
  el.innerHTML = svg
  el.style.height = `${H}px`
  LSTATE.set(el, { X, Y, c, W, H, cur: prev?.cur ?? -1 })
  if (prev && prev.cur >= 0) showPoint(el, prev.cur)
}

function lineTip(el: HTMLElement) {
  const fig = el.closest<HTMLElement>('.ch')!
  let tip = fig.querySelector<HTMLElement>('.tip')
  if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'status'); fig.appendChild(tip) }
  return tip
}

function showPoint(el: HTMLElement, i: number) {
  const s = LSTATE.get(el)
  if (!s) return
  s.cur = i
  const p = s.c.points[i]
  const x = s.X(i), y = s.Y(p.y)
  const xh = el.querySelector('.xh')!
  xh.setAttribute('visibility', 'visible')
  xh.querySelector('line')!.setAttribute('x1', String(Math.round(x) + 0.5)); xh.querySelector('line')!.setAttribute('x2', String(Math.round(x) + 0.5))
  xh.querySelector('circle')!.setAttribute('cx', x.toFixed(1)); xh.querySelector('circle')!.setAttribute('cy', y.toFixed(1))
  const v = p.label ? `${p.label} · ${fr(p.y)}${sfx(s.c.unit)}` : fr(p.y) + sfx(s.c.unit)
  const per = isDate(p.x) ? `relevé du ${dFull(p.x)}` : `passage ${p.x}`
  placeTip(lineTip(el), el, v, '', per, x, y)
}

function hidePoint(el: HTMLElement) {
  const s = LSTATE.get(el)
  if (s) s.cur = -1
  el.querySelector('.xh')?.setAttribute('visibility', 'hidden')
  el.closest('.ch')?.querySelector('.tip')?.classList.remove('on')
}

// ---------------------------------------------------------------- info-bulle commune
/** Place l'info-bulle du panneau au-dessus d'un point (x, y en px dans l'élément ref). */
function placeTip(tip: HTMLElement, ref: HTMLElement, value: string, sub: string, per: string, x: number, y: number) {
  tip.replaceChildren()
  const b = document.createElement('b'); b.textContent = value; tip.appendChild(b)
  if (sub) { const s = document.createElement('span'); s.textContent = sub; tip.appendChild(s) }
  if (per) { const s = document.createElement('small'); s.textContent = per; tip.appendChild(s) }
  const fig = tip.parentElement!
  const fr0 = fig.getBoundingClientRect(), rr = ref.getBoundingClientRect()
  tip.classList.add('on')
  const tw = tip.offsetWidth, th = tip.offsetHeight
  let left = rr.left - fr0.left + x + 14
  if (left + tw > fr0.width - 8) left = rr.left - fr0.left + x - 14 - tw
  left = Math.max(8, left)
  // au-dessus du point ; sous le point si la bulle couvrirait le chiffre clé (courbe) ou sortirait du panneau
  const floor = ref.classList.contains('ln') ? rr.top - fr0.top : 8
  let top = rr.top - fr0.top + y - th - 12
  if (top < floor) top = rr.top - fr0.top + y + 16
  tip.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
}

// ---------------------------------------------------------------- annotation HTML (barres, paires, jauges)
/** Une légende sous la barre : trait de 1 px qui part du bout de la barre, texte du côté où il y a la place. */
function annHTML(a: Note | undefined, w: number, cls = '') {
  if (!a) return ''
  return `<span class="ann${w > 52 ? ' end' : ''}${cls}" style="--w:${w.toFixed(1)}%" aria-hidden="true"><span>${a.t.map(esc).join('<br>')}</span></span>`
}

// ---------------------------------------------------------------- barres
function bars(c: Extract<Chart, { type: 'bars' }>) {
  const max = Math.max(...c.items.map((i) => i.v))
  const ns = notesOf(c.title)
  const noted = ns.find((a) => c.items.some((i) => i.label === a.at))
  const hiLabel = noted?.at ?? c.items.reduce((a, b) => (b.v > a.v ? b : a)).label
  const rows = c.items.map((i, k) => {
    const w = (i.v / max) * 100
    const a = ns.find((x) => x.at === i.label)
    return `<div class="hb${i.label === hiLabel ? ' hi' : ''}${a ? ' has-ann' : ''}" role="listitem" tabindex="${k === 0 ? 0 : -1}" data-tip="${esc(fr(i.v))}" data-sub="${esc(i.label)}" data-per="${esc(c.unit)}">
      <span class="hb-l">${esc(i.label)}</span><span class="hb-v">${fr(i.v)}</span>
      <span class="hb-t" aria-hidden="true"><i style="--w:${w.toFixed(1)}%"></i></span>${annHTML(a, w)}</div>`
  }).join('')
  return { read: '', body: `<div class="hbars" role="list" data-rove>${rows}</div><p class="hb-u">${esc(c.unit)}</p>` }
}

// ---------------------------------------------------------------- avant / après
function pair(c: Extract<Chart, { type: 'pair' }>) {
  // une part (%) se lit sur 0 à 100 ; sinon l'échelle va jusqu'à la plus grande des deux valeurs
  const max = c.unit === '%' ? 100 : Math.max(c.a.v, c.b.v)
  const u = sfx(c.unit)
  const sh = (x: typeof c.a) => x.shown ?? fr(x.v)
  const ns = notesOf(c.title)
  const wa = (c.a.v / max) * 100, wb = (c.b.v / max) * 100
  const extra = ns.find((a) => a.at === 'b')
  const row = (x: typeof c.a, k: 'a' | 'b', w: number) => `<div class="pr ${k}" role="listitem" tabindex="${k === 'a' ? 0 : -1}" data-tip="${esc(sh(x) + u)}" data-sub="${esc(x.label)}" data-per="${esc(c.title)}">
      <span class="pr-t" aria-hidden="true"><i style="--w:${w.toFixed(1)}%"></i></span>
      <span class="sr-only">${esc(`${x.label} : ${sh(x)}${u}`)}</span>
      ${k === 'a' ? annHTML({ at: 'a', t: [`${x.label}\u00a0: ${(sh(x) + u).replace(/ /g, '\u00a0')}`] }, w, ' lead') : ''}</div>`
  return {
    read: `<p class="ch-read"><b>${esc(sh(c.b))}${u ? `<small>${esc(u)}</small>` : ''}</b><span>${esc(c.b.label)}${c.lowerIsBetter ? ' · plus bas, c’est mieux' : ''}</span></p>`,
    body: `<div class="pair${c.lowerIsBetter ? ' lower' : ''}">
      ${extra ? `<p class="pr-x${wb > 52 ? ' end' : ''}" style="--w:${wb.toFixed(1)}%" aria-hidden="true"><span>${extra.t.map(esc).join('<br>')}</span></p>` : ''}
      <div class="pr-rows" role="list" data-rove>${row(c.b, 'b', wb)}${row(c.a, 'a', wa)}</div></div>`,
  }
}

// ---------------------------------------------------------------- jauges : des barres de caractéristiques, en cases
function gauges(c: Extract<Chart, { type: 'gauges' }>) {
  const ns = notesOf(c.title)
  const rows = c.items.map((i, k) => {
    const a = ns.find((x) => x.at === i.label)
    return `<div class="mt${a?.ref ? ' ref' : ''}${a ? ' has-ann' : ''}" role="listitem" tabindex="${k === 0 ? 0 : -1}" data-tip="${i.v} sur 100" data-sub="${esc(i.label)}" data-per="${esc(c.title)}">
      <span class="mt-l">${esc(i.label)}</span><b class="mt-v">${i.v}<span class="sr-only"> sur 100</span></b>
      <span class="mt-t" aria-hidden="true"><i style="--w:${i.v}%"></i></span>${annHTML(a, i.v)}</div>`
  }).join('')
  return { read: '', body: `<div class="meters" role="list" data-rove>${rows}</div><p class="hb-u">sur 100</p>` }
}

// ---------------------------------------------------------------- relevé (clé, valeur) : le nombre de tête ressort
function list(items: { k: string; v: string }[]) {
  const num = (v: string) => {
    if (/^\d+\/\d+\/\d+/.test(v)) return esc(v) // une date reste en texte
    const m = v.match(/^(≈ )?\d[\d ]*(,\d+)?( \/ \d+)?/)
    return m ? `<b class="num">${esc(m[0])}</b>${esc(v.slice(m[0].length))}` : esc(v)
  }
  return { read: '', body: `<table class="rs"><tbody>${items.map((i) => `<tr><th scope="row">${esc(i.k)}</th><td>${num(i.v)}</td></tr>`).join('')}</tbody></table>` }
}

function funnel(c: Extract<Chart, { type: 'funnel' }>) {
  return { read: '', body: `<ol class="fn">${c.steps.map((s) => `<li><code>${esc(s.k)}</code><span>${esc(s.v)}</span></li>`).join('')}</ol>` }
}

function flow(c: Extract<Chart, { type: 'flow' }>) {
  const cols = Math.max(...c.nodes.map((n) => n.col)) + 1, rows = Math.max(...c.nodes.map((n) => n.row)) + 1
  const NW = 272, NH = 70, GX = 44, GY = 46
  const W = cols * NW + (cols - 1) * GX + 20, H = rows * NH + (rows - 1) * GY + 20
  const pos = (id: string) => { const n = c.nodes.find((x) => x.id === id)!; return { x: 10 + n.col * (NW + GX), y: 10 + n.row * (NH + GY) } }
  const fid = `fl${++uid}`
  const paths = c.links.map(([a, b], i) => {
    const A = pos(a), B = pos(b)
    let d: string
    if (A.y === B.y) d = `M${A.x + NW} ${A.y + NH / 2} H${B.x}`
    else if (A.x === B.x) d = `M${A.x + NW / 2} ${A.y + NH} V${B.y}`
    else d = `M${A.x + NW / 2} ${A.y + NH} V${A.y + NH + GY / 2} H${B.x + NW / 2} V${B.y}`
    return `<path id="${fid}-${i}" d="${d}"/><circle r="4" class="pulse"><animateMotion dur="${(2.2 + i * 0.35).toFixed(2)}s" repeatCount="indefinite" begin="${(i * 0.4).toFixed(1)}s"><mpath href="#${fid}-${i}"/></animateMotion></circle>`
  }).join('')
  const nodes = c.nodes.map((n) => { const p = pos(n.id); return `<g transform="translate(${p.x} ${p.y})"><rect width="${NW}" height="${NH}" rx="2"/><path class="crn" d="M0 10V0H10M${NW - 10} 0H${NW}V10M${NW} ${NH - 10}V${NH}H${NW - 10}M10 ${NH}H0V${NH - 10}"/><text class="n-l" x="16" y="30">${esc(n.label)}</text><text class="n-s" x="16" y="52">${esc(n.sub)}</text></g>` }).join('')
  const listv = `<ul class="flow-list">${c.nodes.map((n) => `<li><b>${esc(n.label)}</b><span>${esc(n.sub)}</span></li>`).join('')}</ul>`
  return { read: '', body: `<svg class="flow-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.title + ' : ' + c.nodes.map((n) => `${n.label} (${n.sub})`).join(', '))}"><g class="links">${paths}</g><g class="nodes">${nodes}</g></svg>${listv}` }
}

// ---------------------------------------------------------------- règle à seuils
function rule(c: Extract<Chart, { type: 'rule' }>) {
  const max = c.zones[c.zones.length - 1].upTo
  let from = 0
  const segs = c.zones.map((z, k) => {
    const w = ((z.upTo - from) / max) * 100
    const range = k === c.zones.length - 1 && !(c.unit === '%' && max === 100) ? `au-dessus de ${from} ${c.unit}` : `de ${from} à ${z.upTo} ${c.unit}`
    from = z.upTo
    return `<span class="rz t-${z.tone}" role="listitem" tabindex="${k === 0 ? 0 : -1}" style="--w:${w.toFixed(2)}%" data-tip="${esc(range)}" data-sub="${esc(z.label)}" data-per="${esc(c.title)}"><span class="sr-only">${esc(z.label)}</span></span>`
  }).join('')
  // la borne de droite n'est écrite que si elle est réelle (100 %) ; une échelle en euros s'arrête au dernier seuil
  const marks = [0, ...c.zones.slice(0, -1).map((z) => z.upTo), ...(c.unit === '%' && max === 100 ? [100] : [])]
  const ticks = marks.map((v) => `<span style="left:${((v / max) * 100).toFixed(2)}%"${v === max ? ' class="end"' : v === 0 ? ' class="start"' : ''}>${v} ${esc(c.unit)}</span>`).join('')
  const legend = c.zones.map((z) => `<li class="t-${z.tone}"><i aria-hidden="true"></i>${esc(z.label)}</li>`).join('')
  return { read: '', body: `<div class="rule"><div class="rz-ticks" aria-hidden="true">${ticks}</div><div class="rz-row" role="list" data-rove>${segs}</div><ul class="rz-leg">${legend}</ul></div>` }
}

export function chartHTML(c: Chart, span: number): string {
  const id = `ln${++uid}`
  const r = c.type === 'line' ? line(c, id) : c.type === 'bars' ? bars(c) : c.type === 'pair' ? pair(c) : c.type === 'gauges' ? gauges(c)
    : c.type === 'list' ? list(c.items) : c.type === 'funnel' ? funnel(c) : c.type === 'flow' ? flow(c) : rule(c)
  return `<figure class="ch ch-${c.type}${c.type === 'rule' && c.compact ? ' ch-compact' : ''}" style="--span:${span}">
    <figcaption class="ch-h"><h4>${esc(c.title)}</h4>${r.read}</figcaption>
    <div class="ch-b">${r.body}</div>
    ${c.note ? `<p class="ch-note">${esc(c.note)}</p>` : ''}
    <p class="ch-src"><span>Source</span>${srcHTML(c.src)}</p>
  </figure>`
}

/** Répartit les panneaux d'un onglet en rangées de 6 colonnes sans trou : le dernier panneau d'une rangée s'élargit. */
export function packSpans(charts: Chart[]): number[] {
  const spans = charts.map(baseSpan)
  let left = 6, lastIdx = -1
  spans.forEach((s, i) => {
    if (s > left) { if (lastIdx >= 0) spans[lastIdx] += left; left = 6 }
    left -= s
    lastIdx = i
    if (left === 0) { left = 6; lastIdx = -1 }
  })
  if (lastIdx >= 0 && left > 0 && left < 6) spans[lastIdx] += left
  return spans
}

export function kpiHTML(k: Kpi) {
  return `<div class="kpi"><b>${esc(k.v)}</b><p>${esc(k.l)}</p><p class="ch-src"><span>Source</span>${srcHTML(k.src)}</p></div>`
}

// ---------------------------------------------------------------- montage : onglets, entrées, survol, clavier
/**
 * Branche le tableau de bord d'une page projet : onglets (flèches, début, fin), indicateur d'onglet qui glisse,
 * graphiques qui se dessinent une fois à l'entrée à l'écran, courbes à la largeur réelle, info-bulles au survol,
 * au toucher et au clavier, schémas animés suspendus hors écran.
 */
export function wireDashboard(root: HTMLElement): () => void {
  for (const k of [...LINES.keys()]) if (!root.querySelector(`[data-ln="${k}"]`)) LINES.delete(k) // courbes d'une page refermée
  // tout ce que la page branche ici est défait à sa fermeture (voir le retour) : observateurs, écouteur sur la racine
  // (elle reste d'une page à l'autre), données des courbes
  const obs: { disconnect(): void }[] = []
  const ac = new AbortController()
  const lnIds = [...root.querySelectorAll<HTMLElement>('[data-ln]')].map((el) => el.dataset.ln!)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.db-tabs [role=tab]')]
  const list = root.querySelector<HTMLElement>('.db-tabs')
  const ind = list ? document.createElement('span') : null
  if (list && ind) { ind.className = 'db-ind'; ind.setAttribute('aria-hidden', 'true'); list.appendChild(ind) }
  const moveInd = (t: HTMLElement, instant = false) => {
    if (!ind || !list) return
    const across = tabs.length > 1 && tabs[0].offsetTop === tabs[1].offsetTop
    ind.classList.toggle('x', across)
    if (instant) ind.style.transition = 'none'
    ind.style.transform = `translate(${t.offsetLeft}px, ${t.offsetTop}px)`
    ind.style.width = `${t.offsetWidth}px`
    ind.style.height = `${t.offsetHeight}px`
    if (instant) { void ind.offsetWidth; ind.style.transition = '' }
  }
  const panelOf = (t: HTMLElement) => root.querySelector<HTMLElement>(`#panel-${t.dataset.tab}`)!
  const select = (t: HTMLButtonElement) => {
    if (t.getAttribute('aria-selected') === 'true') return
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; panelOf(x).hidden = !on })
    const p = panelOf(t)
    p.classList.remove('show'); void p.offsetWidth; p.classList.add('show')
    moveInd(t)
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t))
    t.addEventListener('keydown', (e) => {
      const k = e.key
      let j = -1
      if (k === 'ArrowRight' || k === 'ArrowDown') j = (i + 1) % tabs.length
      else if (k === 'ArrowLeft' || k === 'ArrowUp') j = (i + tabs.length - 1) % tabs.length
      else if (k === 'Home') j = 0
      else if (k === 'End') j = tabs.length - 1
      if (j < 0) return
      e.preventDefault(); e.stopPropagation()
      tabs[j].focus(); select(tabs[j])
    })
  })
  const active = tabs.find((t) => t.getAttribute('aria-selected') === 'true')
  if (active && list) {
    requestAnimationFrame(() => moveInd(active, true))
    const tro = new ResizeObserver(() => { const a = tabs.find((t) => t.getAttribute('aria-selected') === 'true'); if (a) moveInd(a, true) })
    tro.observe(list)
    obs.push(tro)
  }

  // chaque graphique entre (et se dessine) une seule fois, quand il arrive à l'écran
  const figs = [...root.querySelectorAll<HTMLElement>('.db .ch')]
  if (reduced) figs.forEach((f) => f.classList.add('in'))
  else {
    const io = new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target) } }), { root, threshold: 0.25 })
    figs.forEach((f) => io.observe(f))
    obs.push(io)
  }

  // courbes : dessinées à la largeur réelle, redessinées si le panneau change de largeur
  const lines = [...root.querySelectorAll<HTMLElement>('.ln')]
  const ro = new ResizeObserver((ens) => ens.forEach((en) => {
    const w = Math.round(en.contentRect.width)
    const el = en.target as HTMLElement
    if (w > 40 && String(w) !== el.dataset.w) { el.dataset.w = String(w); drawLine(el, w) }
  }))
  obs.push(ro)
  lines.forEach((el) => {
    ro.observe(el)
    const nearest = (cx: number) => {
      const s = LSTATE.get(el)!, r = el.getBoundingClientRect(), x = cx - r.left
      let best = 0
      s.c.points.forEach((_, i) => { if (Math.abs(s.X(i) - x) < Math.abs(s.X(best) - x)) best = i })
      return best
    }
    let down = false
    el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { down = true; showPoint(el, nearest(e.clientX)) } })
    el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || down) showPoint(el, nearest(e.clientX)) })
    el.addEventListener('pointerup', () => { down = false })
    el.addEventListener('pointercancel', () => { down = false })
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && document.activeElement !== el) hidePoint(el) })
    el.addEventListener('focus', () => { const s = LSTATE.get(el); if (s) showPoint(el, s.cur >= 0 ? s.cur : s.c.points.length - 1) })
    el.addEventListener('blur', () => hidePoint(el))
    el.addEventListener('keydown', (e) => {
      const s = LSTATE.get(el)
      if (!s) return
      const n = s.c.points.length, i = s.cur >= 0 ? s.cur : n - 1
      const j = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? Math.min(n - 1, i + 1) : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? Math.max(0, i - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1
      if (j < 0) return
      e.preventDefault(); e.stopPropagation()
      showPoint(el, j)
    })
  })

  // barres, paires, jauges, seuils : une info-bulle par marque, au survol, au toucher, au clavier (flèches)
  const tipFor = (fig: HTMLElement) => {
    let tip = fig.querySelector<HTMLElement>('.tip')
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('aria-hidden', 'true'); fig.appendChild(tip) }
    return tip
  }
  const showMark = (m: HTMLElement, cx?: number, cy?: number) => {
    const fig = m.closest<HTMLElement>('.ch')!
    const r = m.getBoundingClientRect()
    const bar = m.querySelector<HTMLElement>('.hb-t i, .pr-t i, .mt-t i') ?? m
    const br = bar.getBoundingClientRect()
    const x = cx !== undefined ? cx - r.left : br.right - r.left
    const y = cy !== undefined ? cy - r.top : br.top - r.top
    root.querySelectorAll('.mk-on').forEach((o) => o !== m && o.classList.remove('mk-on'))
    m.classList.add('mk-on')
    placeTip(tipFor(fig), m, m.dataset.tip!, m.dataset.sub ?? '', m.dataset.per ?? '', x, y)
  }
  const hideMark = (m: HTMLElement) => { m.classList.remove('mk-on'); m.closest('.ch')?.querySelector('.tip')?.classList.remove('on') }
  root.querySelectorAll<HTMLElement>('[data-rove]').forEach((g) => {
    const marks = [...g.querySelectorAll<HTMLElement>('[data-tip]')]
    marks.forEach((m, i) => {
      m.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') showMark(m, e.clientX, e.clientY) })
      m.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && document.activeElement !== m) hideMark(m) })
      m.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') showMark(m) })
      m.addEventListener('focus', () => showMark(m))
      m.addEventListener('blur', () => hideMark(m))
      m.addEventListener('keydown', (e) => {
        const k = e.key
        const j = k === 'ArrowDown' || k === 'ArrowRight' ? i + 1 : k === 'ArrowUp' || k === 'ArrowLeft' ? i - 1 : k === 'Home' ? 0 : k === 'End' ? marks.length - 1 : -2
        if (j === -2) return
        e.preventDefault(); e.stopPropagation()
        const t = marks[Math.max(0, Math.min(marks.length - 1, j))]
        marks.forEach((x) => (x.tabIndex = x === t ? 0 : -1))
        t.focus()
      })
    })
  })
  // un toucher ailleurs referme l'info-bulle
  root.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return
    const t = e.target as HTMLElement
    if (t.closest('[data-tip], .ln')) return
    root.querySelectorAll<HTMLElement>('.mk-on').forEach(hideMark)
    lines.forEach(hidePoint)
  }, { signal: ac.signal })

  // schémas : les impulsions ne tournent qu'à l'écran, jamais en mouvement réduit
  root.querySelectorAll<SVGSVGElement>('.flow-svg').forEach((svg) => {
    svg.pauseAnimations()
    if (reduced) return
    const sio = new IntersectionObserver(([en]) => { if (en.isIntersecting) svg.unpauseAnimations(); else svg.pauseAnimations() }, { root })
    sio.observe(svg)
    obs.push(sio)
  })

  return () => {
    obs.forEach((o) => o.disconnect())
    ac.abort()
    for (const k of lnIds) LINES.delete(k)
  }
}
