// Page projet plein écran : on est « entré » dans la carte. Elle prend les couleurs du projet (bg, ink, accent)
// et garde la grammaire générale : titres Mona Sans élargie, données en Departure Mono 11 / 22 px, traits de 1 px.
// Ordre de lecture : la grande capture, ce que j'ai fait, les chiffres clés, le tableau de bord (console de base
// de données), la galerie, le projet suivant. Tout chiffre vient de dossiers.ts et affiche sa source.
import { PROJECTS, type Project } from './content'
import { DOSSIERS, type Dossier } from './dossiers'
import { chartHTML, packSpans, kpiHTML, esc } from './charts'

export const ORDER = ['snipe', 'smash', 'echo', 'campus', 'village', 'nexta', 'oae', 'rhinov', 'audit']
// Affiche en glyphes de chaque projet (src/posters.ts) : sa technique propre.
export const POSTER_MODE: Record<string, 'dots' | 'chars' | 'lines' | 'pixels'> = { snipe: 'dots', smash: 'pixels', echo: 'dots', campus: 'chars', village: 'pixels', nexta: 'chars', oae: 'lines', rhinov: 'dots', audit: 'lines' }
export const posterCanvas = (id: string, area: 'top' | 'right' | 'full' | 'card') => `<canvas class="pst" data-poster="${id}" data-mode="${POSTER_MODE[id]}" data-area="${area}" aria-hidden="true"></canvas>`
export const proj = (id: string) => PROJECTS.find((p) => p.id === id)!

// Couverture typographique pour les projets sans capture : un vrai chiffre, en très grand, avec sa source.
export function typoCover(p: Project, d: Dossier, big = false) {
  const k = d.kpis[0]
  return `<div class="tcover${big ? ' big' : ''}" aria-hidden="${big ? 'false' : 'true'}"><b>${esc(k.v)}</b><span>${esc(k.l)}</span><small>Source : ${esc(k.src)}</small></div>`
}

function hero(p: Project, d: Dossier) {
  const img = d.hero
  const wide = img && !/echo|campus/.test(p.id) // captures de bureau ou de jeu : cadre de navigateur ; sinon téléphone
  const alt = esc(d.gallery.find((g) => g.src === img)?.alt ?? 'Capture de ' + p.title)
  const media = !img
    ? `<div class="pj-media typo poster"><div class="pst-box">${posterCanvas(p.id, 'top')}${typoCover(p, d, true)}</div></div>`
    : wide
      ? `<div class="pj-media wide"><div class="frame"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><img src="${img}" alt="${alt}" decoding="async"></div></div>`
      : `<div class="pj-media phone"><img class="amb" src="${img}" alt="" aria-hidden="true"><div class="frame"><img src="${img}" alt="${alt}" decoding="async"></div></div>`
  return `<header class="pj-hero">
    ${media}
    <div class="pj-hero-txt">
      <p class="pj-kind">${esc(p.kind)}</p>
      <h1 class="pj-title">${esc(p.title)}</h1>
      <p class="pj-pitch">${esc(p.pitch)}</p>
      <dl class="pj-meta">
        <div><dt>Rôle</dt><dd>${esc(d.role)}</dd></div>
        <div><dt>Quand</dt><dd>${esc(d.year)}</dd></div>
      </dl>
      <ul class="pj-skills" aria-label="Compétences montrées">${d.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
    </div>
  </header>`
}

function dashboard(p: Project, d: Dossier) {
  if (!d.tabs.length) return ''
  const tabs = d.tabs.map((t, i) => `<button role="tab" id="tab-${t.id}" aria-controls="panel-${t.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-tab="${t.id}"><span class="db-ico" aria-hidden="true">▤</span>${esc(p.id)}.${esc(t.id)}<small>${t.charts.length}</small></button>`).join('')
  const panels = d.tabs.map((t, i) => {
    const spans = packSpans(t.charts)
    return `<div role="tabpanel" id="panel-${t.id}" aria-labelledby="tab-${t.id}" ${i ? 'hidden' : ''} class="db-panel">
      <div class="db-q"><span class="db-prompt">sql&gt;</span><code>SELECT * FROM ${esc(p.id)}.${esc(t.id)};</code><span class="db-count">${t.charts.length} ${t.charts.length > 1 ? 'panneaux' : 'panneau'}</span></div>
      <p class="db-intro">${esc(t.intro)}</p>
      <div class="db-grid">${t.charts.map((c, j) => chartHTML(c, spans[j])).join('')}</div>
    </div>`
  }).join('')
  return `<section class="pj-sec pj-dash" aria-labelledby="h-dash">
    <header class="pj-sec-h"><p class="eyebrow">Tableau de bord</p><h2 id="h-dash">${d.tabs.map((t) => esc(t.label)).join(', ').replace(/, ([^,]+)$/, ' et $1')}</h2><p>Une console en lecture seule sur les données du projet. Chaque panneau garde sa source.</p></header>
    <div class="db">
      <aside class="db-side"><p class="db-label">Tables</p><div role="tablist" aria-label="Onglets du tableau de bord" class="db-tabs">${tabs}</div><p class="db-status"><i aria-hidden="true"></i>lecture seule</p></aside>
      <div class="db-main">${panels}</div>
    </div>
  </section>`
}

function gallery(p: Project, d: Dossier) {
  if (!d.gallery.length) return ''
  return `<section class="pj-sec pj-gal" aria-labelledby="h-gal">
    <header class="pj-sec-h"><p class="eyebrow">Galerie</p><h2 id="h-gal">En grand</h2><p>Captures du produit en ligne. Clic pour voir en plein écran.</p></header>
    <div class="gal" tabindex="0" aria-label="Galerie de ${esc(p.title)}">${d.gallery.map((g, i) => `<button class="gi${g.mobile ? ' m' : ''}" type="button" data-i="${i}"><img src="${g.src}" alt="${esc(g.alt)}" loading="lazy" decoding="async"><span>${esc(g.alt)}</span></button>`).join('')}</div>
  </section>`
}

export function projectHTML(id: string) {
  const p = proj(id), d = DOSSIERS[id]
  const next = proj(ORDER[(ORDER.indexOf(id) + 1) % ORDER.length])
  return `<div class="pj-in" style="--bg:${p.bg};--ink:${p.ink};--acc:${p.accent}">
    <div class="pj-bar">
      <button class="pj-close" type="button" aria-label="Retour aux projets (Échap)"><span aria-hidden="true">←</span> <span>Retour<span class="lg"> aux projets</span></span> <kbd>Échap</kbd></button>
      <p class="pj-path" aria-hidden="true">base <i>/</i> projets <i>/</i> <b>${esc(p.id)}</b></p>
      ${p.link ? `<a class="pj-link" href="${p.link.href}" target="_blank" rel="noopener"><span class="lg">${esc(p.link.label)}</span><span class="sm">Voir le site</span> <span aria-hidden="true">↗</span></a>` : '<span></span>'}
    </div>
    ${hero(p, d)}
    <section class="pj-sec pj-did" aria-labelledby="h-did">
      <header class="pj-sec-h"><p class="eyebrow">Ce que j’ai fait</p><h2 id="h-did">${esc(p.role)}</h2></header>
      <ul class="did">${p.did.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <ul class="stack" aria-label="Outils">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
    </section>
    <section class="pj-sec pj-kpis" aria-label="Chiffres clés">
      <div class="kpis">${d.kpis.map(kpiHTML).join('')}</div>
    </section>
    ${dashboard(p, d)}
    ${gallery(p, d)}
    <a class="pj-next" href="#projet/${next.id}" data-next="${next.id}" style="--nbg:${next.bg};--nink:${next.ink};--nacc:${next.accent}">
      <span class="eyebrow">Projet suivant</span>
      <b>${esc(next.title)}</b>
      <span class="pj-next-k">${esc(next.kind)}</span>
      <span class="pj-next-go" aria-hidden="true">→</span>
    </a>
  </div>
  <div class="lb" hidden role="dialog" aria-modal="true" aria-label="Capture en plein écran"><img alt=""><p></p><button type="button" class="lb-x">Fermer <kbd>Échap</kbd></button></div>`
}
