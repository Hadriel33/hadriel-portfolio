// Page projet. La carte s'ouvre et devient la page (src/matrix.ts, morph) : sa scène en grand, son titre, puis, dans
// l'ordre : le produit en grand, l'histoire écrite (src/recits.ts), d'autres images, ce qu'on peut essayer (src/essais.ts),
// une décision (src/decisions.ts), et le projet suivant. On comprend d'abord, on joue ensuite. Les tableaux de chiffres et leurs sources sont repliés en bas : ils servent
// à vérifier. Aucune carte de chiffre, aucune pastille, aucun onglet.
import { PROJECTS, type Project } from './content'
import { DOSSIERS, type Dossier } from './dossiers'
import { chartHTML, packSpans, esc, srcHTML } from './charts'
import { DECISIONS } from './decisions'
import { RECITS } from './recits'
import { HIDDEN } from './iadata'
import './projet.css'
import './essais.css'

export const ORDER = ['snipe', 'smash', 'echo', 'campus', 'village', 'nexta', 'oae', 'rhinov', 'audit']
export const proj = (id: string) => PROJECTS.find((p) => p.id === id)!
export const accOf = (id: string) => RECITS[id].hi
export const bgOf = (id: string) => RECITS[id].bg
export const NIGHT = '#0b0a1a'

/** Les sources de la page, dans l'ordre où elles sont citées. */
class Refs {
  list: string[] = []
  add(s: string) { let i = this.list.indexOf(s); if (i < 0) i = this.list.push(s) - 1; return `<button class="ref" type="button" data-ref="${i + 1}" aria-label="Source ${i + 1}">${i + 1}</button>` }
}
/** « [59 %|source] » : le chiffre ressort, le renvoi le suit. */
const rich = (s: string, r: Refs) => s.split(/(\[[^\]]+\])/).map((x) => { const m = x.match(/^\[([^|]+)\|(.+)\]$/); if (!m) return esc(x)
  // le renvoi ne se sépare jamais du dernier mot
  const w = m[1].replace(/ (?=[%€$])/g, '\u00a0').split(' '), end = w.pop()!
  return `<span class="nb"><b>${esc(w.length ? w.join(' ') + ' ' : '')}</b><span class="nw"><b>${esc(end)}</b>${r.add(m[2])}</span></span>` }).join('')

/** `part` : 'une', la première image, pleine largeur, juste après l'ouverture ; 'reste', les autres, après l'histoire. */
function images(p: Project, d: Dossier, part: 'une' | 'reste') {
  const all = d.gallery.filter((g) => !g.mobile), wide = part === 'une' ? all.slice(0, 1) : all.slice(1), tall = part === 'une' ? [] : d.gallery.filter((g) => g.mobile)
  if (!wide.length && !tall.length) return ''
  const im = (g: Dossier['gallery'][number]) => `<button class="im${g.mobile ? ' m' : ''}" type="button" data-i="${d.gallery.indexOf(g)}" aria-label="Agrandir : ${esc(g.alt)}"><img src="${g.src}" alt="${esc(g.alt)}" loading="lazy" decoding="async"></button>`
  // les écrans larges en quinconce, les téléphones debout sur une rangée
  return `<section class="pj-im" aria-label="${esc(p.title)} en images">
    ${wide.length ? `<div class="im-w n${Math.min(wide.length, 4)}">${wide.map(im).join('')}</div>` : ''}
    ${tall.length ? `<div class="im-t n${tall.length}">${tall.map(im).join('')}</div>` : ''}
  </section>`
}

function decision(id: string, r: Refs) {
  const d = DECISIONS[id]
  if (!d) return ''
  const cut = d.options.find((o) => !o.kept)!, kept = d.options.find((o) => o.kept)!
  return `<section class="pj-dec" aria-labelledby="h-dec">
    <h2 id="h-dec">${esc(d.title)}</h2>
    <p class="dec-s">${esc(d.situation)}</p>
    <div class="dec-o cut"><h3><s>${esc(cut.t)}</s></h3><p>${esc(cut.why)}</p></div>
    <div class="dec-o kept"><h3>${esc(kept.t)}</h3><p>${esc(kept.why)}</p></div>
    <p class="dec-a">${esc(d.after)}${r.add(d.src)}</p>
  </section>`
}

function annexe(id: string, d: Dossier, r: Refs) {
  const used = RECITS[id].graphe ? HIDDEN : []
  const charts = d.tabs.flatMap((t) => t.charts).filter((c) => !used.includes(c.title)), spans = packSpans(charts)
  if (!charts.length && !r.list.length) return ''
  return `<details class="pj-x"><summary>Tous les chiffres et leurs sources</summary>
    <p class="x-st">Fait avec ${(d.stack ?? proj(id).stack).map(esc).join(', ')}.</p>
    ${charts.length ? `<div class="db-grid">${charts.map((c, j) => chartHTML(c, spans[j])).join('')}</div>` : ''}
    <ol class="x-src">${r.list.map((s, i) => `<li id="src-${i + 1}">${srcHTML(s)}</li>`).join('')}</ol>
  </details>`
}

export function projectHTML(id: string) {
  const p = proj(id), d = DOSSIERS[id], R = RECITS[id], r = new Refs()
  const next = proj(ORDER[(ORDER.indexOf(id) + 1) % ORDER.length]), N = RECITS[next.id]
  const recit = `<section class="pj-re" aria-label="L’histoire du projet">${R.p.map((x) => `<p>${rich(x, r)}</p>`).join('')}</section>`
  const dec = decision(id, r)
  return `<div class="pj-in" style="--bg:${R.bg};--acc:${R.hi}">
    <div class="pj-bar">
      <button class="pj-close" type="button"><span aria-hidden="true">←</span> Projets</button>
    </div>
    <header class="pj-hero">
      <div class="pj-media"><div class="pj-win" aria-hidden="true"><span class="pj-art" data-scene="${p.id}"></span></div></div>
      <h1 class="pj-title">${esc(p.title)}</h1>
      <div class="pj-intro"><p class="pj-pitch">${esc(p.pitch)}</p><p class="pj-credit">${esc(R.credit)}${p.link ? `<a class="pj-link" href="${p.link.href}" target="_blank" rel="noopener">${esc(p.link.label)}</a>` : ''}</p></div>
    </header>
    ${images(p, d, 'une')}
    ${recit}
    ${images(p, d, 'reste')}
    ${R.essai ? `<section class="es es-${R.essai}" data-essai="${R.essai}"></section>` : ''}
    ${R.graphe && R.essai !== 'graphe' ? '<section class="es es-graphe" data-essai="graphe"></section>' : ''}
    ${dec}
    ${annexe(id, d, r)}
    <a class="pj-next" href="#projet/${next.id}" data-next="${next.id}" style="--nbg:${N.bg};--nacc:${N.hi}">
      <span class="pj-next-art" aria-hidden="true"><canvas></canvas></span>
      <b>${esc(next.title)}</b>
      <span class="pj-next-l">${esc(next.line)}</span>
    </a>
  </div>
  <div class="lb" hidden role="dialog" aria-modal="true" aria-label="Image agrandie"><img alt=""><p></p><button type="button" class="lb-x">Fermer</button></div>`
}
