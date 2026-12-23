// Section #cv : la feuille imprimable, posée dans le site (Hadriel : « j'aime bien l'imprimable, l'autre moins »). Même
// source que cv.html (cvfeuille.ts), même feuille de style, isolée dans un shadow DOM. Elle se met à la largeur de sa
// colonne ; ses noms de projet ouvrent les pages du site. À gauche, ce qu'un recruteur veut en trois secondes.
import css from './cv.css?inline'
import { CV } from './content'
import { feuille } from './cvfeuille'
import { esc } from './charts'
import './cvsection.css'

export function initCv(sec: HTMLElement, { typo, reduced }: { typo: (n: Node) => void; reduced: boolean }) {
  const dl = sec.querySelector<HTMLElement>('.cvp-dl')!, box = sec.querySelector<HTMLElement>('.cvp-sheet')!
  dl.innerHTML = CV.status.map((s) => `<div><dt>${esc(s.k)}</dt><dd>${esc(s.v)}</dd></div>`).join(''); typo(dl)
  const host = document.createElement('div'); box.append(host)
  const root = host.attachShadow({ mode: 'open' })
  root.innerHTML = `<style>${css}</style><article class="page" aria-label="CV d’Hadriel Dié">${feuille(true)}</article>`
  // un A4 fait 210 mm : on l'agrandit ou on le réduit à la largeur de sa colonne (sur téléphone, sa mise en page mobile)
  const fit = () => { host.style.zoom = innerWidth > 820 ? String(box.clientWidth / ((210 / 25.4) * 96)) : '1' }
  fit(); new ResizeObserver(fit).observe(box)
  const more = sec.querySelector<HTMLButtonElement>('.cvp-more')!
  more.addEventListener('click', () => { box.classList.add('tout'); more.setAttribute('aria-expanded', 'true') })
  // elle sort du sac et se pose ici (feuille3d.ts)
  if (!reduced) import('./feuille3d').then((m) => m.voler(sec, box, root.querySelector<HTMLElement>('.page')!)).catch(() => {})
}
