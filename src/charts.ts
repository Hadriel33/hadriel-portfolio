// Graphiques des tableaux de bord, dessinés à la main en SVG et HTML (aucune bibliothèque).
// Règles : les couleurs viennent du projet (variables CSS --ink, --acc), chaque panneau affiche sa source,
// aucune valeur n'est calculée ni extrapolée : on dessine exactement ce que dit dossiers.ts.
import type { Chart, Kpi } from './dossiers'

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
/** Une source lisible : le jour reste collé à son mois (« 4 juin 2026 » ne se coupe pas après le 4). */
export const srcHTML = (s: string) => esc(s).replace(/(\d) (?=(?:janv\.|févr\.|mars|avr\.|mai|juin|juil\.|août|sept\.|oct\.|nov\.|déc\.))/g, '$1\u00a0')
const fr = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 }).replace(/[  ]/g, ' ')
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s)
const dLabel = (s: string) => { const [, m, d] = s.split('-').map(Number); return `${d} ${MOIS[m - 1]}` }

/** Largeur d'un panneau dans la grille de 6 colonnes : les graphiques larges prennent la rangée. */
export function baseSpan(c: Chart): number {
  if (c.type === 'line' || c.type === 'flow' || (c.type === 'rule' && c.compact)) return 6
  if (c.type === 'pair') return 2
  return 3
}

function line(c: Extract<Chart, { type: 'line' }>) {
  const W = 720, H = 270, L = 44, Rr = 16, T = 40, B = 38
  const ys = c.points.map((p) => p.y)
  const max = c.max ?? Math.ceil(Math.max(...ys) / 10) * 10
  const n = c.points.length
  const X = (i: number) => L + (i / (n - 1)) * (W - L - Rr)
  const Y = (v: number) => T + (1 - v / max) * (H - T - B)
  const d = c.points.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p.y).toFixed(1)}`).join(' ')
  const area = `${d} L${X(n - 1).toFixed(1)} ${Y(0)} L${X(0).toFixed(1)} ${Y(0)} Z`
  const grid = [0, 0.25, 0.5, 0.75, 1].map((k) => { const v = Math.round(max * k); return `<line x1="${L}" x2="${W - Rr}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 10}" y="${Y(v) + 4}" text-anchor="end">${v}${c.unit === '%' ? ' %' : ''}</text>` }).join('')
  // étiquettes de l'axe x : toutes si peu de points, sinon une par changement de mois
  let lastM = -1
  const xl = c.points.map((p, i) => {
    if (n <= 12) return `<text x="${X(i)}" y="${H - 12}" text-anchor="middle">${esc(isDate(p.x) ? dLabel(p.x) : p.x)}</text>`
    if (!isDate(p.x)) return ''
    const m = +p.x.split('-')[1]
    if (m === lastM) return ''
    lastM = m
    return `<text x="${X(i)}" y="${H - 12}" text-anchor="${i === 0 ? 'start' : 'middle'}">${MOIS[m - 1]}</text>`
  }).join('')
  const dots = c.points.map((p, i) => (n <= 12 || i === n - 1 ? `<circle cx="${X(i)}" cy="${Y(p.y)}" r="${i === n - 1 ? 5 : 3.5}" class="${i === n - 1 ? 'last' : ''}"><title>${esc(p.x)} : ${esc(p.label ?? fr(p.y))}</title></circle>` : '')).join('')
  const lp = c.points[n - 1]
  const first = c.points[0]
  return `<svg class="svg-line" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.title)} : de ${esc(first.label ?? fr(first.y))} à ${esc(lp.label ?? fr(lp.y))}">
    <defs><linearGradient id="lg-${esc(c.title.length + '' + n)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--acc)" stop-opacity=".28"/><stop offset="1" stop-color="var(--acc)" stop-opacity="0"/></linearGradient></defs>
    <g class="grid">${grid}</g><g class="xl">${xl}</g>
    <path class="area" d="${area}" fill="url(#lg-${esc(c.title.length + '' + n)})"/>
    <path class="stroke" d="${d}" pathLength="1"/>
    <g class="dots">${dots}</g>
    <text class="end" x="${X(n - 1)}" y="${Y(lp.y) - 16}" text-anchor="end">${esc(lp.label ?? fr(lp.y) + (c.unit === '%' ? ' %' : ''))}</text>
  </svg>`
}

function bars(c: Extract<Chart, { type: 'bars' }>) {
  const max = Math.max(...c.items.map((i) => i.v))
  return `<div class="hbars">${c.items.map((i) => `<div class="hb"><span class="hb-l">${esc(i.label)}</span><span class="hb-t"><i style="--w:${((i.v / max) * 100).toFixed(1)}%"></i></span><span class="hb-v">${fr(i.v)}</span></div>`).join('')}<p class="hb-u">${esc(c.unit)}</p></div>`
}

function pair(c: Extract<Chart, { type: 'pair' }>) {
  const max = Math.max(c.a.v, c.b.v)
  const u = c.unit === '%' ? ' %' : c.unit ? ` ${c.unit}` : ''
  const row = (x: typeof c.a, k: string) => `<div class="pr ${k}"><span class="pr-l">${esc(x.label)}</span><b class="pr-v">${esc(x.shown ?? fr(x.v))}<small>${esc(u)}</small></b><span class="pr-t"><i style="--w:${((x.v / max) * 100).toFixed(1)}%"></i></span></div>`
  return `<div class="pair">${row(c.a, 'a')}${row(c.b, 'b')}${c.lowerIsBetter ? '<p class="pr-hint">plus bas, c’est mieux</p>' : ''}</div>`
}

function gauges(c: Extract<Chart, { type: 'gauges' }>) {
  const r = 38, C = 2 * Math.PI * r
  return `<div class="gauges">${c.items.map((i) => `<div class="gg"><svg viewBox="0 0 96 96" role="img" aria-label="${esc(i.label)} : ${i.v} sur 100"><circle class="gg-bg" cx="48" cy="48" r="${r}"/><circle class="gg-fg" cx="48" cy="48" r="${r}" style="--c:${C.toFixed(1)};--o:${(C * (1 - i.v / 100)).toFixed(1)}" transform="rotate(-90 48 48)"/><text x="48" y="55" text-anchor="middle">${i.v}</text></svg><span>${esc(i.label)}</span></div>`).join('')}</div>`
}

function list(items: { k: string; v: string }[]) {
  return `<table class="rs"><tbody>${items.map((i) => `<tr><td>${esc(i.k)}</td><td>${esc(i.v)}</td></tr>`).join('')}</tbody></table>`
}

function funnel(c: Extract<Chart, { type: 'funnel' }>) {
  return `<ol class="fn">${c.steps.map((s) => `<li><code>${esc(s.k)}</code><span>${esc(s.v)}</span></li>`).join('')}</ol>`
}

function flow(c: Extract<Chart, { type: 'flow' }>) {
  const cols = Math.max(...c.nodes.map((n) => n.col)) + 1, rows = Math.max(...c.nodes.map((n) => n.row)) + 1
  const NW = 272, NH = 70, GX = 44, GY = 46
  const W = cols * NW + (cols - 1) * GX + 20, H = rows * NH + (rows - 1) * GY + 20
  const pos = (id: string) => { const n = c.nodes.find((x) => x.id === id)!; return { x: 10 + n.col * (NW + GX), y: 10 + n.row * (NH + GY) } }
  const paths = c.links.map(([a, b], i) => {
    const A = pos(a), B = pos(b)
    let d: string
    if (A.y === B.y) d = `M${A.x + NW} ${A.y + NH / 2} H${B.x}`
    else if (A.x === B.x) d = `M${A.x + NW / 2} ${A.y + NH} V${B.y}`
    else d = `M${A.x + NW / 2} ${A.y + NH} V${A.y + NH + GY / 2} H${B.x + NW / 2} V${B.y}`
    return `<path id="fl-${i}" d="${d}"/><circle r="4" class="pulse"><animateMotion dur="${(2.2 + i * 0.35).toFixed(2)}s" repeatCount="indefinite" begin="${(i * 0.4).toFixed(1)}s"><mpath href="#fl-${i}"/></animateMotion></circle>`
  }).join('')
  const nodes = c.nodes.map((n) => { const p = pos(n.id); return `<g transform="translate(${p.x} ${p.y})"><rect width="${NW}" height="${NH}" rx="10"/><text class="n-l" x="16" y="30">${esc(n.label)}</text><text class="n-s" x="16" y="52">${esc(n.sub)}</text></g>` }).join('')
  const listv = `<ul class="flow-list">${c.nodes.map((n) => `<li><b>${esc(n.label)}</b><span>${esc(n.sub)}</span></li>`).join('')}</ul>`
  return `<svg class="flow-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.title)}"><g class="links">${paths}</g><g class="nodes">${nodes}</g></svg>${listv}`
}

function rule(c: Extract<Chart, { type: 'rule' }>) {
  const max = c.zones[c.zones.length - 1].upTo
  let from = 0
  const segs = c.zones.map((z) => { const w = ((z.upTo - from) / max) * 100; from = z.upTo; return `<span class="rz t-${z.tone}" style="--w:${w.toFixed(2)}%"></span>` }).join('')
  // la borne de droite n'est écrite que si elle est réelle (100 %) ; une échelle en euros s'arrête au dernier seuil
  const marks = [0, ...c.zones.slice(0, -1).map((z) => z.upTo), ...(c.unit === '%' && max === 100 ? [100] : [])]
  const ticks = marks.map((v) => `<span style="left:${((v / max) * 100).toFixed(2)}%"${v === max ? ' class="end"' : ''}>${v} ${esc(c.unit)}</span>`).join('')
  const legend = c.zones.map((z) => `<li class="t-${z.tone}"><i aria-hidden="true"></i>${esc(z.label)}</li>`).join('')
  return `<div class="rule"><div class="rz-ticks">${ticks}</div><div class="rz-row">${segs}</div><ul class="rz-leg">${legend}</ul></div>`
}

export function chartHTML(c: Chart, span: number): string {
  let body = ''
  if (c.type === 'line') body = line(c)
  else if (c.type === 'bars') body = bars(c)
  else if (c.type === 'pair') body = pair(c)
  else if (c.type === 'gauges') body = gauges(c)
  else if (c.type === 'list') body = list(c.items)
  else if (c.type === 'funnel') body = funnel(c)
  else if (c.type === 'flow') body = flow(c)
  else if (c.type === 'rule') body = rule(c)
  return `<figure class="ch ch-${c.type}${c.type === 'rule' && c.compact ? ' ch-compact' : ''}" style="--span:${span}">
    <figcaption class="ch-h"><h4>${esc(c.title)}</h4></figcaption>
    <div class="ch-b">${body}</div>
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
