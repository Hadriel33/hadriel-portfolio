// Page projet. La carte s'ouvre et devient la page (src/matrix.ts, morph) : sa scène en grand, son titre, ce que c'est, mon
// rôle, où ça en est. Puis la route de l'accueil, refaite pour ce projet : comprendre, concevoir, construire, lancer,
// améliorer (src/recits.ts). Chaque étape montre une chose : un clip du produit, une décision (src/decisions.ts), une chose à
// essayer (src/essais.ts) ou des images. Les chiffres et leurs sources sont repliés en bas : ils servent à vérifier.
import { PROJECTS, type Project } from './content'
import { DOSSIERS, type Dossier } from './dossiers'
import { chartHTML, packSpans, esc, srcHTML } from './charts'
import { DECISIONS } from './decisions'
import { RECITS, ETAPES, FILMS, type Bloc, type Chapitre } from './recits'
import { HIDDEN } from './iadata'
import './projet.css'
import './essais.css'

export const ORDER = ['snipe', 'rhinov', 'echo', 'smash', 'nexta', 'campus', 'village', 'oae', 'audit']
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

/** des images de la galerie : les écrans larges assez grands pour être lus, les téléphones debout sur une rangée */
function images(p: Project, d: Dossier, ids: number[]) {
  const L = ids.map((i) => d.gallery[i]).filter(Boolean), wide = L.filter((g) => !g.mobile), tall = L.filter((g) => g.mobile)
  const im = (g: Dossier['gallery'][number]) => `<figure class="${g.mobile ? 'm' : g.col ? 'col' : ''}"${g.tel ? ` style="--rt:${g.tel.split(' @ ')[0]};--pt:${g.tel.split(' @ ')[1]}"` : ''}><button class="im${g.mobile ? ' m' : ''}" type="button" data-i="${d.gallery.indexOf(g)}" aria-label="Agrandir : ${esc(g.alt)}"><img src="${g.src}" alt="${esc(g.alt)}" loading="lazy" decoding="async"></button>${g.cap ? `<figcaption>${esc(g.cap)}</figcaption>` : ''}</figure>`
  return `<div class="pj-im" role="group" aria-label="${esc(p.title)} en images">${wide.length ? `<div class="im-w">${wide.map(im).join('')}</div>` : ''}${tall.length ? `<div class="im-t n${tall.length}">${tall.map(im).join('')}</div>` : ''}</div>`
}
/** des clips : le produit qui tourne. Muets, en boucle, à l'écran seulement ; un clic les arrête (main.ts). */
function films(noms: string[]) {
  return `<div class="pj-f n${noms.length}">${noms.map((n) => { const f = FILMS[n]; return `<figure class="${f.w / f.h < 1.15 && noms.length < 2 ? 'col' : ''}" style="--r:${f.w}/${f.h}${f.tel ? `;--rt:${f.tel.split(' @ ')[0]};--pt:${f.tel.split(' @ ')[1]}` : ''}"><button class="fi" type="button" aria-label="Mettre en pause : ${esc(f.alt)}"><video src="./films/${n}.mp4" poster="./films/${n}.webp" width="${f.w}" height="${f.h}" muted loop playsinline preload="none" aria-label="${esc(f.alt)}"></video></button>${f.cap ? `<figcaption>${esc(f.cap)}</figcaption>` : ''}</figure>` }).join('')}</div>`
}

function decision(id: string, r: Refs) {
  const d = DECISIONS[id]
  if (!d) return ''
  const cut = d.options.find((o) => !o.kept)!, kept = d.options.find((o) => o.kept)!
  // chaque raison est sous sa piste : la rayée à gauche, la gardée à droite, en plus grand
  return `<section class="pj-dec" aria-labelledby="h-dec">
    <h3 class="dec-h" id="h-dec">${esc(d.title)}</h3>
    <p class="dec-s">${esc(d.situation)}</p>
    <div class="dec-o cut"><h4><s>${esc(cut.t)}</s></h4><p>${esc(cut.why)}</p></div>
    <div class="dec-o kept"><h4>${esc(kept.t)}</h4><p>${esc(kept.why)}</p><p class="dec-a">${esc(d.after)}${r.add(d.src)}</p></div>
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
  const bloc = (b: Bloc) => b === 'dec' ? decision(id, r) : b.startsWith('im:') ? images(p, d, b.slice(3).split(',').map(Number)) : b.startsWith('film:') ? films(b.slice(5).split('+')) : `<section class="es es-${b}" data-essai="${b}"></section>`
  // une étape : la pièce ramassée sur la route, le mot, la phrase ; puis ce qu'elle montre
  const chapitre = (c: Chapitre) => { const E = ETAPES[c.e]; return `<section class="ch-p" aria-labelledby="e-${c.e}"><header class="ch-t"><img class="ch-i" src="./pieces/${E.piece}.webp" width="${E.pw}" height="${E.ph}" alt="" loading="lazy"><h2 id="e-${c.e}">${E.h}</h2><p>${rich(c.t, r)}</p></header>${(c.b ?? []).map(bloc).join('')}</section>` }
  const corps = R.ch.map(chapitre).join('')
  return `<div class="pj-in" style="--bg:${R.bg};--acc:${R.hi}">
    <div class="pj-bar">
      <button class="pj-close" type="button"><span aria-hidden="true">←</span> Projets</button>
    </div>
    <header class="pj-hero">
      <div class="pj-media"><div class="pj-win" aria-hidden="true"><span class="pj-art" data-scene="${p.id}"></span></div></div>
      <h1 class="pj-title">${esc(p.title)}</h1>
      <div class="pj-intro"><p class="pj-pitch">${esc(p.pitch)}</p>
        <dl class="pj-dl"><div><dt>Mon rôle</dt><dd>${esc(R.role)}</dd></div><div><dt>Aujourd’hui</dt><dd>${esc(R.etat)}</dd></div></dl>
        ${p.link ? `<a class="pj-link" href="${p.link.href}" target="_blank" rel="noopener">${esc(p.link.label)}</a>` : ''}</div>
    </header>
    ${corps}
    ${annexe(id, d, r)}
    <a class="pj-next" href="#projet/${next.id}" data-next="${next.id}" style="--nbg:${N.bg};--nacc:${N.hi}">
      <span class="pj-next-art" aria-hidden="true"><canvas></canvas></span>
      <b>${esc(next.title)}</b>
      <span class="pj-next-l">${esc(next.line)}</span>
    </a>
  </div>
  <div class="lb" hidden role="dialog" aria-modal="true" aria-label="Image agrandie"><img alt=""><p></p><button type="button" class="lb-x">Fermer</button></div>`
}
