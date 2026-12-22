// Page projet plein écran : on est « entré » dans la carte. La page est dans la nuit, comme tout le site : fond
// --night, encre, filets de 1 px, titres Anybody italique, texte Ronzino, étiquettes Departure Mono 11 / 22 px.
// Chaque projet garde un accent, pris dans les couleurs des matières du voyage (NIGHT_ACC) : il marque le chiffre
// clé, l'onglet actif, les tracés des graphiques, et rien d'autre.
// Ordre de lecture : le diorama du projet en grand (le même que sur sa carte, src/dioramas.ts), les vraies
// captures (on veut voir le produit d'abord), une décision et sa raison (src/decisions.ts), ce que j'ai fait,
// les chiffres clés, le tableau de bord (un volet par thème), la galerie de captures, le projet suivant.
// Tout chiffre vient de dossiers.ts et affiche sa source.
import { PROJECTS, type Project } from './content'
import { DOSSIERS, type Dossier } from './dossiers'
import { chartHTML, packSpans, kpiHTML, esc } from './charts'
import { decisionHTML } from './decisions'
import { REPORT, HIDDEN } from './iadata'
import './projet.css'

export const ORDER = ['snipe', 'smash', 'echo', 'campus', 'village', 'nexta', 'oae', 'rhinov', 'audit']
export const proj = (id: string) => PROJECTS.find((p) => p.id === id)!
// l'accent de nuit de chaque projet : sa couleur ramenée à la matière la plus proche (bleu de lune, ambre de la
// lanterne, lime de la lame, magenta de la cape, vert du serpent, cuir des bottes)
const NIGHT_ACC: Record<string, string> = { snipe: '#9fb4ff', smash: '#ffb347', echo: '#d9ef3a', campus: '#ff2bd6', village: '#59c96b', nexta: '#ff2bd6', oae: '#ffb347', rhinov: '#d9a36e', audit: '#9fb4ff' }
export const accOf = (id: string) => NIGHT_ACC[id] ?? '#f2efe8'
export const NIGHT = '#07060b'

function hero(p: Project, d: Dossier) {
  // les chiffres de content.ts qui ne sont pas déjà dans les chiffres clés de la page : ils restent dans l'en-tête
  const kv = new Set(d.kpis.map((k) => k.v))
  // ni ceux que le graphique à manipuler montre déjà
  const shown = REPORT.some((s) => s.id === p.id) ? ['93 %', '97 %', '27', '28'] : []
  const facts = p.figures.filter((f) => !kv.has(f.v) && !shown.includes(f.v))
  // le diorama de la carte, en grand : rendu par le moteur de la salle (main.ts), la scène 2D sinon
  const media = `<div class="pj-media"><div class="pj-win" aria-hidden="true"><span class="pj-art" data-scene="${p.id}"></span></div></div>`
  return `<header class="pj-hero">
    ${media}
    <div class="pj-hero-txt">
      <p class="pj-kind">${esc(p.kind)}</p>
      <h1 class="pj-title">${esc(p.title)}</h1>
      <p class="pj-pitch">${esc(p.pitch)}</p>
      <dl class="pj-meta">
        <div><dt>Rôle</dt><dd>${esc(d.role)}</dd></div>
        <div><dt>Quand</dt><dd>${esc(d.year)}</dd></div>
        ${facts.length ? `<div class="pj-facts"><dt>En chiffres</dt><dd>${facts.map((f) => `<span><b>${esc(f.v)}</b> ${esc(f.l)}</span>`).join('')}</dd></div>` : ''}
      </dl>
      <ul class="pj-skills" aria-label="Compétences montrées">${d.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
    </div>
  </header>`
}

function dashboard(p: Project, d: Dossier) {
  if (!d.tabs.length) return ''
  // une série montrée dans le graphique à manipuler ne se répète pas dans les volets
  const T = d.tabs.map((t) => ({ ...t, charts: t.charts.filter((c) => !HIDDEN.includes(c.title)) }))
  const live = REPORT.some((s) => s.id === p.id) ? `<div class="bi" data-bi="${p.id}"></div>` : ''
  const tabs = T.map((t, i) => `<button role="tab" id="tab-${t.id}" aria-controls="panel-${t.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-tab="${t.id}">${esc(t.label)}</button>`).join('')
  const panels = T.map((t, i) => {
    const spans = packSpans(t.charts)
    return `<div role="tabpanel" id="panel-${t.id}" aria-labelledby="tab-${t.id}" ${i ? 'hidden' : ''} class="db-panel">
      <p class="db-intro">${esc(t.intro)}</p>
      <div class="db-grid">${t.charts.map((c, j) => chartHTML(c, spans[j])).join('')}</div>
    </div>`
  }).join('')
  return `<section class="pj-sec pj-dash" aria-labelledby="h-dash">
    <header class="pj-sec-h"><h2 id="h-dash">Tableau de bord</h2></header>
    ${live}
    <div class="db">
      <aside class="db-side"><div role="tablist" aria-label="Onglets du tableau de bord" class="db-tabs">${tabs}</div></aside>
      <div class="db-main">${panels}</div>
    </div>
  </section>`
}

function gallery(p: Project, d: Dossier) {
  if (!d.gallery.length) return ''
  return `<section class="pj-sec pj-gal${d.gallery.length < 2 ? ' solo' : ''}" aria-labelledby="h-gal">
    <header class="pj-sec-h"><h2 id="h-gal">À quoi ça ressemble</h2>
      ${d.gallery.length < 2 ? '' : `<div class="gal-nav"><button type="button" class="gal-prev" aria-label="Captures précédentes" disabled><span aria-hidden="true">←</span></button><button type="button" class="gal-next" aria-label="Captures suivantes"><span aria-hidden="true">→</span></button></div>`}</header>
    <div class="gal" tabindex="0" aria-label="Galerie de ${esc(p.title)}">${d.gallery.map((g, i) => `<button class="gi${g.mobile ? ' m' : ''}" type="button" data-i="${i}"><img src="${g.src}" alt="${esc(g.alt)}" loading="lazy" decoding="async"><span>${esc(g.alt)}</span></button>`).join('')}</div>
  </section>`
}

export function projectHTML(id: string) {
  const p = proj(id), d = DOSSIERS[id]
  const next = proj(ORDER[(ORDER.indexOf(id) + 1) % ORDER.length])
  return `<div class="pj-in" style="--acc:${accOf(id)}">
    <div class="pj-bar">
      <button class="pj-close" type="button" aria-label="Retour aux projets"><span aria-hidden="true">←</span> <span>Retour<span class="lg"> aux projets</span></span></button>
      ${p.link ? `<a class="pj-link" href="${p.link.href}" target="_blank" rel="noopener"><span class="lg">${esc(p.link.label)}</span><span class="sm">Voir le site</span> <span aria-hidden="true">↗</span></a>` : '<span></span>'}
    </div>
    ${hero(p, d)}
    ${d.gallery.length > 1 ? gallery(p, d) : ''}
    ${decisionHTML(id)}
    <section class="pj-sec pj-did" aria-labelledby="h-did">
      <header class="pj-sec-h"><h2 id="h-did">Ce que j’ai fait</h2></header>
      <ul class="did">${(d.did ?? p.did).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <ul class="stack" aria-label="Outils">${(d.stack ?? p.stack).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
    </section>
    <section class="pj-sec pj-kpis" aria-label="Chiffres clés">
      <div class="kpis">${d.kpis.map(kpiHTML).join('')}</div>
    </section>
    ${dashboard(p, d)}
    ${d.gallery.length === 1 ? gallery(p, d) : ''}
    <a class="pj-next" href="#projet/${next.id}" data-next="${next.id}" style="--nacc:${accOf(next.id)}">
      <span class="eyebrow">Projet suivant</span>
      <b>${esc(next.title)}</b>
      <span class="pj-next-k">${esc(next.kind)}</span>
      <span class="pj-next-go" aria-hidden="true">→</span>
      <span class="pj-next-art" aria-hidden="true"><canvas></canvas></span>
    </a>
  </div>
  <div class="lb" hidden role="dialog" aria-modal="true" aria-label="Capture en plein écran"><img alt=""><p></p><button type="button" class="lb-x">Fermer</button></div>`
}

/** La galerie défile de côté : deux flèches avancent d'une capture, et s'éteignent aux deux bouts. */
export function wireGallery(root: HTMLElement) {
  const gal = root.querySelector<HTMLElement>('.gal')
  const prev = root.querySelector<HTMLButtonElement>('.gal-prev'), next = root.querySelector<HTMLButtonElement>('.gal-next')
  if (!gal || !prev || !next) return
  const items = () => [...gal.querySelectorAll<HTMLElement>('.gi')]
  // une capture nettement plus large que le cadre se montre entière (classe .w)
  for (const it of items()) {
    const im = it.querySelector('img')
    const wide = () => { if (im && im.naturalWidth / im.naturalHeight > 1.75) it.classList.add('w') }
    if (im?.complete && im.naturalWidth) wide(); else im?.addEventListener('load', wide, { once: true })
  }
  const sync = () => {
    const max = gal.scrollWidth - gal.clientWidth
    prev.disabled = gal.scrollLeft <= 4
    next.disabled = gal.scrollLeft >= max - 4
  }
  const go = (dir: 1 | -1) => {
    // la capture suivante (ou précédente) vient se caler au bord gauche de la rangée
    const x0 = gal.getBoundingClientRect().left + parseFloat(getComputedStyle(gal).paddingLeft || '0')
    const list = items().map((el) => el.getBoundingClientRect().left - x0)
    const to = dir > 0 ? list.find((x) => x > 8) : [...list].reverse().find((x) => x < -8)
    if (to === undefined) return
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
    gal.scrollBy({ left: to, behavior: smooth ? 'smooth' : 'auto' })
  }
  prev.addEventListener('click', () => go(-1))
  next.addEventListener('click', () => go(1))
  gal.addEventListener('scroll', sync, { passive: true })
  new ResizeObserver(sync).observe(gal)
  sync()
}
