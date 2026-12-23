// Section #ia : ce que je confie à l'IA. Une seule image et trois colonnes, qui se lisent sans rien cliquer : le serpent
// nage librement, puis à côté d'une lanterne, puis il bute sur la grille (celle de la porte). Sous chaque lieu, ce que l'IA
// y fait dans mes projets, avec la raison. Avant : un quiz en huit étapes (« pas sûr du jeu interactif », Hadriel, 22 déc.),
// et le serpent du site par-dessus celui de l'image. Ici, il n'y a qu'un serpent, celui du voyage (src/bassin.ts).
// Règles et sources : docs/SOURCES.md, « Ce que je confie à l'IA ».
import { esc } from './charts'
import { initBassin } from './bassin'
import './partage.css'

type Lieu = { k: string; h: string; l: { t: string; why: string; p: string; id: string }[] }
export const LIEUX: Lieu[] = [
  { k: 'seule', h: 'Elle le fait seule', l: [
    { t: 'Trier les annonces', why: 'Si elle tombe en panne, un tri simple prend le relais.', p: 'Post-it campus', id: 'campus' },
    { t: 'Faire parler un villageois', why: 'C’est un jeu. Elle improvise, avec un budget par jour.', p: 'Village Vivant', id: 'village' },
    { t: 'Écrire la synthèse du lundi', why: 'Elle met les chiffres en mots. Le dirigeant décide.', p: 'Nexta', id: 'nexta' },
  ] },
  { k: 'avec', h: 'Elle prépare, quelqu’un valide', l: [
    { t: 'Relancer un client', why: 'Un commercial relit l’e-mail, le corrige ou le jette.', p: 'Écho', id: 'echo' },
    { t: 'Corriger un bug en ligne', why: 'Un test doit échouer, puis passer. Sinon rien ne sort.', p: 'Padel Snipe', id: 'snipe' },
  ] },
  { k: 'jamais', h: 'Elle n’y touche pas', l: [
    { t: 'Accorder une remise', why: 'Le refus est écrit dans le code, la demande s’arrête là.', p: 'Écho', id: 'echo' },
    { t: 'Supprimer une annonce', why: 'Elle la masque et dit pourquoi. Une personne tranche.', p: 'Post-it campus', id: 'campus' },
    { t: 'Expliquer un échec de réservation', why: 'Elle inventerait une raison. On n’affiche que ce qui est prouvé.', p: 'Padel Snipe', id: 'snipe' },
  ] },
]

export function initPartage(sec: HTMLElement, { typo, reduced }: { typo: (n: Node) => void; reduced: boolean }) {
  const root = sec.querySelector<HTMLElement>('#partage')!
  root.innerHTML = `<div class="pt-im"></div>
    <div class="pt-c">${LIEUX.map((c) => `<section class="pt-l l-${c.k}"><h3>${esc(c.h)}</h3><dl>${c.l.map((x) => `<div><dt>${esc(x.t)}</dt><dd>${esc(x.why)} <a href="#projet/${x.id}">${esc(x.p)}</a></dd></div>`).join('')}</dl></section>`).join('')}</div>`
  typo(root)
  const eau = initBassin(root.querySelector<HTMLElement>('.pt-im')!, reduced)
  // on lit une colonne : il va à cet endroit
  root.querySelectorAll<HTMLElement>('.pt-l').forEach((el, i) => {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') eau.to(i) }); el.addEventListener('focusin', () => eau.to(i))
  })
  root.querySelector('.pt-c')!.addEventListener('pointerleave', () => eau.to(null)); root.addEventListener('focusout', () => eau.to(null))
}
