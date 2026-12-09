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
// les projets cités sur le CV, Padel Snipe en premier (le projet phare)
const PICK = ['snipe', 'smash', 'echo', 'campus']
const picked = PICK.map((id) => PROJECTS.find((p) => p.id === id)).filter((p) => !!p)

document.getElementById('page')!.innerHTML = `
  <header class="t-bar"><span>Profil <i>·</i> ${esc(PERSON.name)}</span><span>CV · ${esc(PERSON.city)}</span></header>
  <section class="head">
    <div class="id">
      <h1>${esc(PERSON.first)}<br>${esc(PERSON.last)}</h1>
      <p class="title">${esc(CV.pitch)}</p>
      <p class="contact"><a href="mailto:${esc(CV.email)}">${esc(CV.email)}</a><span>·</span><a href="${esc(CV.linkedin.href)}">${esc(CV.linkedin.label)}</a><span>·</span><a href="${esc(PERSON.github)}">${esc(PERSON.github.replace('https://', ''))}</a></p>
    </div>
    <figure class="obj"><canvas id="racket" aria-hidden="true"></canvas><figcaption>Padel Snipe · projet phare</figcaption></figure>
  </section>
  <dl class="status">${CV.status.map((s) => `<div><dt>${esc(s.k)}</dt><dd>${esc(s.v)}</dd></div>`).join('')}</dl>
  <div class="cols">
    <div>
      <section><h2>Expérience</h2>${CV.work.map((w) => `<div class="item"><div class="when">${esc(w.when)}${w.now ? '<b>en cours</b>' : ''}</div><div><div class="what">${esc(w.what)}</div><div class="where">${esc(w.where)}</div>${w.text ? `<p class="text">${esc(w.text)}</p>` : ''}</div></div>`).join('')}</section>
      <section><h2>Formation</h2>${CV.education.map((w) => `<div class="item"><div class="when">${esc(w.when)}</div><div><div class="what">${esc(w.what)}</div><div class="where">${esc(w.where)}</div></div></div>`).join('')}</section>
    </div>
    <div>
      <section><h2>Compétences</h2>${CV.skills.map((s) => { const d = domain(s.d); return `<div class="skill" style="--c:${d.col}"><b><i aria-hidden="true">${esc(d.glyph)}</i>${esc(s.k)}</b>${esc(s.v)}</div>` }).join('')}</section>
      <section><h2>Projets</h2>${picked.map((p) => `<div class="proj"><b>${esc(p!.title)}</b> <span>· ${esc(p!.kind)}</span><br>${esc(p!.figures[0].v)} ${esc(p!.figures[0].l)}${p!.link ? ` · ${esc(p!.link.label)}` : ''}</div>`).join('')}</section>
    </div>
  </div>
  <section class="bottom"><h2>Certifications et intérêts</h2><div class="figs">${CV.certs.map((c) => `<div><b>${esc(c.v)}</b><span>${esc(c.l)}</span></div>`).join('')}<div class="int"><span>Intérêts</span>${CV.interests.map(esc).join(', ')}</div></div></section>`

const cv = document.getElementById('racket') as HTMLCanvasElement
const paint = () => { const r = cv.getBoundingClientRect(); if (r.width > 10) drawRacketStill(cv, r.width, r.height, 3, 7, 0.45, 0.16) }
document.fonts.load('11px "Departure Mono"').catch(() => null).then(paint)
document.getElementById('print')!.addEventListener('click', () => { try { window.print() } catch { /* bloqué dans certains cadres */ } })
