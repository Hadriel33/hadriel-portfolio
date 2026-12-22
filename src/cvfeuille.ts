// La feuille du CV : une seule source pour le CV A4 (cv.html) et la section CV du site (cvsection.ts). La structure reprend le CV d'origine d'Hadriel (en-tête aéré, « À propos » encadré, grande colonne
// Expériences, colonne étroite à côté), le contenu vient de content.ts. Échelles : espaces 2, 4, 6, 8, 12 mm ; cinq corps.
import { CV, PERSON, PROJECTS } from './content'
import { HD_LOGO } from './hdLogo'
import { PS_BODY, PS_HANDLE, PS_HOLES } from './padelLogo'

// échappement HTML, et des espaces insécables : dans les nombres (« 2 992 ») et devant la ponctuation double
const esc = (s: string) => s.replace(/(\d) (?=\d)/g, '$1\u202f').replace(/ ([:;?!%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
type Work = { when: string; what: string; where: string; text: string; now?: boolean; a4?: string; pts?: string[] }
const work = CV.work as Work[]
const rank = (w: Work) => (w.now ? (w.where === 'Padel Snipe' ? 1 : 0) : 2)
const main = work.filter((w) => w.pts).sort((a, b) => rank(a) - rank(b)), minor = work.filter((w) => !w.pts)
// quatre projets, un par facette du poste : l'IA et la data, le pilotage, l'UX, le jeu. Padel Snipe est dans l'expérience.
const PICK: [string, string][] = [['echo', 'IA et data'], ['nexta', 'Pilotage'], ['oae', 'UX/UI'], ['smash', 'Jeu vidéo']]
const picked = PICK.map(([id, tag]) => ({ p: PROJECTS.find((x) => x.id === id)!, tag })).filter((x) => x.p)
const SNIPE = `<svg class="ps" viewBox="250 130 524 770" aria-hidden="true"><mask id="ps"><path fill="#fff" d="${PS_BODY}"/>${PS_HOLES.map((d) => `<path d="${d}"/>`).join('')}<path fill="#fff" d="${PS_HANDLE}"/></mask><rect width="1024" height="1024" fill="#013bda" mask="url(#ps)"/></svg>`
const skills = CV.skills.filter((s) => (s as { a4?: string }).a4) as { k: string; a4: string }[]

/** `live` : dans le site, les noms ouvrent la page du projet. */
export const feuille = (live = false) => `
  <header class="head">
    <div>
      <h1>${esc(PERSON.name)}</h1>
      <p class="target">${esc(CV.target)}</p>
      <p class="domains">${esc(CV.headline)}</p>
    </div>
    <div class="reach">
      ${HD_LOGO}
      <ul>
        <li>${esc(PERSON.city)}</li>
        <li><a href="mailto:${esc(CV.email)}">${esc(CV.email)}</a></li>
        <li><a href="${esc(CV.linkedin.href)}">${esc(CV.linkedin.label)}</a></li>
        <li><a href="${esc(PERSON.github)}">${esc(PERSON.github.replace('https://', ''))}</a></li>
      </ul>
    </div>
  </header>
  <section class="about"><h2>À propos</h2><p>${esc(CV.aboutA4)}</p></section>
  <div class="cols">
    <section class="xp"><h2>Expériences</h2>
      ${main.map((w) => `<article class="job"><h3>${esc(w.what)}</h3><p class="meta"><b>${w.where === 'Padel Snipe' ? SNIPE : ''}${live && w.now ? `<a class="go" href="#projet/${w.where === 'Padel Snipe' ? 'snipe' : 'rhinov'}">${esc(w.where)}</a>` : esc(w.where)}</b><span>${esc(w.a4!)}</span></p><ul>${w.pts!.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></article>`).join('')}
      ${minor.map((w) => `<p class="minor"><b>${esc(w.what.split(', ').pop()!.replace(/^s/, 'S'))}, ${esc(w.where.split(' · ')[0])}</b><span>${esc(w.when.replace('juil.', 'Juillet').replace(' ·', ','))}</span></p>`).join('')}
      <section class="work"><h2>Projets</h2><div class="projs">${picked.map(({ p, tag }) => `<article><p class="d">${esc(tag)}</p><h3>${live ? `<a class="go" href="#projet/${p.id}">${esc(p.title)}</a>` : p.link ? `<a href="${esc(p.link.href)}">${esc(p.title)}</a>` : esc(p.title)}</h3><p>${esc(p.line)}</p></article>`).join('')}</div></section>
    </section>
    <div class="side">
      <section><h2>Compétences</h2><dl class="skills">${skills.map((s) => `<div><dt>${esc(s.k)}</dt><dd>${esc(s.a4)}</dd></div>`).join('')}</dl></section>
      <section><h2>Formation</h2>${CV.education.slice(0, 3).map((w) => `<div class="edu"><h3>${esc(w.what)}</h3><p>${esc(w.where).replace('Concepteur Designer UI', 'Concepteur\u00a0Designer\u00a0UI')}</p><p class="d">${esc(w.when)}</p></div>`).join('')}</section>
      <section><h2>Certifications</h2><ul class="certs">${CV.certs.map((c) => `<li><b>${esc(c.v)}</b><span>${esc(c.l)}</span></li>`).join('')}</ul></section>
    </div>
  </div>`
