import { CV, PERSON, PROJECTS } from './content'
import '@fontsource-variable/mona-sans/wdth.css'
import '@fontsource/departure-mono/400.css'
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const pick = ['echo', 'campus', 'snipe', 'smash']
document.getElementById('page')!.innerHTML = `
  <div class="top"></div>
  <header class="head">
    <div><h1>${esc(PERSON.first)}<br>${esc(PERSON.last)}</h1><p class="title">${esc(CV.title)}</p></div>
    <div class="contact">${esc(PERSON.city)}<br><a href="mailto:${CV.email}">${esc(CV.email)}</a><br><a href="https://www.linkedin.com/in/hadrieldie">linkedin.com/in/hadrieldie</a><br><a href="${PERSON.github}">github.com/Hadriel33</a></div>
  </header>
  <p class="about">${esc(CV.about)}</p>
  <div class="cols">
    <div>
      <section><h2>Expérience</h2>${CV.work.map((w) => `<div class="item"><div class="when">${esc(w.when)}</div><div><div class="what">${esc(w.what)}</div><div class="where">${esc(w.where)}</div>${w.text ? `<p class="text">${esc(w.text)}</p>` : ''}</div></div>`).join('')}</section>
      <section><h2>Formation</h2>${CV.education.map((w) => `<div class="item"><div class="when">${esc(w.when)}</div><div><div class="what">${esc(w.what)}</div><div class="where">${esc(w.where)}</div></div></div>`).join('')}</section>
    </div>
    <div>
      <section><h2>Compétences</h2>${CV.skills.map((s) => `<div class="skill"><b>${esc(s.k)}</b>${esc(s.v)}</div>`).join('')}</section>
      <section><h2>Projets</h2>${PROJECTS.filter((p) => pick.includes(p.id)).map((p) => `<div class="proj"><b>${esc(p.title)}</b> <span>· ${esc(p.kind)}</span><br>${esc(p.figures[0].v)} ${esc(p.figures[0].l)}${p.link ? ` · ${esc(p.link.label)}` : ''}</div>`).join('')}</section>
      <section><h2>Certifications</h2><div class="figs">${CV.certs.map((c) => `<div><b>${esc(c.v)}</b><span>${esc(c.l)}</span></div>`).join('')}</div></section>
    </div>
  </div>
  <div class="foot"><span>Intérêts : ${CV.interests.map(esc).join(', ')}</span><span>Portfolio et projets en ligne</span></div>`
document.getElementById('print')!.addEventListener('click', () => { try { window.print() } catch { /* bloqué dans certains cadres */ } })
