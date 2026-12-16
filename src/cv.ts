// Le CV A4 (cv.html) : la fiche de personnage du site, mise à plat pour l'impression.
// Même contenu (objet CV de content.ts), même DA (Mona Sans, Departure Mono, traits de 1 px, glyphes des domaines),
// et un seul détail en glyphes : la raquette de la fiche, dessinée une fois en encre (racket.ts, drawRacketStill).
import { CV, PERSON, PROJECTS } from './content'
import { domain } from './player'
import { drawRacketStill } from './racket'
import '@fontsource-variable/anybody/wdth.css'
import '@fontsource-variable/anybody/wdth-italic.css'
import '@fontsource/departure-mono/400.css'

// échappement HTML, et une espace insécable dans les nombres (« 4 000+ » ne se coupe pas)
const esc = (s: string) => s.replace(/(\d) (\d)/g, '$1\u00a0$2').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
// mise en page : à gauche l'expérience puis les projets, à droite les compétences puis la formation (une page A4)
// les projets cités sur le CV, Padel Snipe en premier (le projet phare) ; Rhinov est dans l'expérience. Chacun avec
// sa ligne de carte (le fait le plus fort, sourcé) et son lien quand il est en ligne.
const PICK = ['snipe', 'echo', 'nexta', 'smash', 'village', 'oae']
const picked = PICK.map((id) => PROJECTS.find((p) => p.id === id)).filter((p) => !!p)

document.getElementById('page')!.innerHTML = `
  <header class="t-bar"><span>Profil <i>·</i> ${esc(PERSON.name)}</span><span>CV · ${esc(PERSON.city)}</span></header>
  <section class="head">
    <div class="id">
      <h1>${esc(PERSON.first)} ${esc(PERSON.last)}</h1>
      <p class="domains">${esc(CV.headline)}</p>
      <p class="title">${esc(CV.pitch)}</p>
      <p class="contact"><a href="mailto:${esc(CV.email)}">${esc(CV.email)}</a><span>·</span><a href="${esc(CV.linkedin.href)}">${esc(CV.linkedin.label)}</a><span>·</span><a href="${esc(PERSON.github)}">${esc(PERSON.github.replace('https://', ''))}</a></p>
    </div>
    <figure class="obj"><canvas id="racket" aria-hidden="true"></canvas><figcaption>Padel Snipe · projet phare</figcaption></figure>
  </section>
  <dl class="status">${CV.status.map((s) => `<div><dt>${esc(s.k)}</dt><dd>${esc(s.v)}</dd></div>`).join('')}</dl>
  <div class="cols">
    <div>
      <section><h2>Expérience</h2>${CV.work.map((w) => `<div class="item"><div class="when">${esc(w.when)}${w.now ? '<b>en cours</b>' : ''}</div><div><div class="what">${esc(w.what)}</div><div class="where">${esc(w.where)}</div>${w.text ? `<p class="text">${esc(w.text)}</p>` : ''}</div></div>`).join('')}</section>
      <section><h2>Projets</h2>${picked.map((p) => `<div class="proj"><b>${esc(p!.title)}</b> <span>· ${esc(p!.kind.split(' · ')[0])}</span><br>${esc(p!.line)}${p!.link ? ` · <a href="${esc(p!.link.href)}">${esc(p!.link.label)}</a>` : ''}</div>`).join('')}</section>
    </div>
    <div>
      <section><h2>Compétences</h2>${CV.skills.map((s) => { const d = domain(s.d); return `<div class="skill" style="--c:${d.col}"><b><i aria-hidden="true">${esc(d.glyph)}</i>${esc(s.k)}</b>${esc(s.v)}</div>` }).join('')}</section>
      <section><h2>Formation</h2>${CV.education.map((w) => `<div class="item"><div class="when">${esc(w.when)}</div><div><div class="what">${esc(w.what)}</div><div class="where">${esc(w.where)}</div></div></div>`).join('')}</section>
      <section class="bottom"><h2>Certifications et intérêts</h2><div class="figs">${CV.certs.map((c) => `<div><b>${esc(c.v)}</b><span>${esc(c.l)}</span></div>`).join('')}</div><p class="int"><span>Intérêts</span> ${CV.interests.map(esc).join(', ')}</p></section>
    </div>
  </div>`

const cv = document.getElementById('racket') as HTMLCanvasElement
const paint = () => { const r = cv.getBoundingClientRect(); if (r.width > 10) drawRacketStill(cv, r.width, r.height, 3, 7, 0.45, 0.16) }
document.fonts.load('11px "Departure Mono"').catch(() => null).then(paint)
document.getElementById('print')!.addEventListener('click', () => { try { window.print() } catch { /* bloqué dans certains cadres */ } })
