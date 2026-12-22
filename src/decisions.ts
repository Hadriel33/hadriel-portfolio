// Une décision par projet : ce qui bloquait, les pistes, celle que j'ai gardée et pourquoi, ce que ça a donné. C'est ce
// qu'un recruteur cherche chez un product owner. Tout vient de documents datés (docs/SOURCES.md, « Décisions ») ;
// quand aucun résultat n'est mesuré, on le dit. Un projet sans décision écrite n'a pas de bloc.
import { esc, srcHTML } from './charts'

export type Decision = { title: string; situation: string; options: { t: string; why: string; kept?: boolean }[]; after: string; src: string }

export const DECISIONS: Record<string, Decision> = {
  snipe: {
    title: 'Offrir un essai sans ouvrir la porte aux tricheurs',
    situation: 'Certains inscrits choisissaient un créneau sans relier leur compte de réservation. D’autres reliaient leur compte sans choisir de créneau. En octobre 2026, aucun compte gratuit n’avait fait les deux : personne ne voyait donc le produit marcher.',
    options: [
      { t: 'Une réservation offerte à chaque nouvel inscrit', why: 'Déjà écartée en juin : il suffisait de recréer un compte pour recommencer.' },
      { t: 'Une réservation offerte par compte Playtomic, Anybuddy ou Playbypoint relié', why: 'Elle ne compte que si elle réussit, et elle donne une raison de faire les deux étapes.', kept: true },
    ],
    after: 'Lancée le 17 octobre 2026. Trop peu de joueurs l’ont vue pour que je conclue.',
    src: 'Document produit « Snipe offert », 15 et 16 oct. 2026',
  },
  smash: {
    title: 'Retirer une fonction que personne n’utilisait',
    situation: 'La ligue entre amis était en ligne. Aucune ligue créée, aucun membre. Et des tournois classiques n’auraient rien changé : un tournoi qui attend huit joueurs ne démarre jamais quand le jeu n’a pas encore de public.',
    options: [
      { t: 'Garder la ligue et attendre les joueurs', why: 'Un écran de plus à maintenir, pour personne.' },
      { t: 'La retirer, et faire des tournois jouables seul', why: 'Peu de créneaux pour que les gens s’y croisent, et des IA, affichées comme telles, sur les places libres.', kept: true },
    ],
    after: 'Les tournois sont en ligne. Le jeu n’a pas encore été promu, je n’ai donc pas de résultat à montrer.',
    src: 'Document « Tournois » du jeu, 19 oct. 2026',
  },
  echo: {
    title: 'Jeter ma première conclusion',
    situation: 'Ma première analyse disait : propose la suite avant la fin du challenge, le client reviendra plus souvent. Mon score de risque reposait en partie là-dessus. Puis Biped m’a donné sa propre liste de clients revenus. L’effet s’inversait, et mon score ne faisait pas mieux que le hasard : 0,51, quand 0,5 revient à tirer à pile ou face.',
    options: [
      { t: 'Garder mon score', why: 'Il collait à mes données. Celles du client disaient l’inverse.' },
      { t: 'Repartir de zéro, avec cinq signaux simples', why: 'Chacun est vérifié sur la liste du client.', kept: true },
    ],
    after: 'Le nouveau score atteint 0,84 sur 92 clients (1 serait parfait). Ses signaux ont été choisis sur ces mêmes clients : il reste à le confirmer sur les prochains.',
    src: 'Analyse de la base clients de Biped, 1er déc. 2026',
  },
  campus: {
    title: 'L’IA signale, elle ne supprime jamais',
    situation: 'Un mur d’annonces public attire des arnaques, des numéros de téléphone et des propos agressifs. Un étudiant ne peut pas tout relire. Une IA le peut, mais elle se trompe parfois, et un refus sans explication fait fuir ceux qui n’ont rien fait de mal.',
    options: [
      { t: 'Laisser l’IA refuser les annonces', why: 'Rapide, mais personne pour rattraper ses erreurs.' },
      { t: 'L’IA masque et propose une correction, un humain tranche', why: 'L’auteur applique la correction ou réécrit. Pour une arnaque, un administrateur décide.', kept: true },
    ],
    after: 'Sur mon jeu de test de 40 annonces, aucune annonce normale traitée par l’IA n’a été freinée à tort.',
    src: 'Évaluation de la modération et notes sur les IA de Post-it campus, 1er oct. 2026',
  },
  village: {
    title: 'Ajouter une vie aux villageois sans toucher à leur monde',
    situation: 'Le mod était un cadeau d’anniversaire, pour un monde qui existait déjà, avec seize villageois qui avaient leur nom et leur histoire. Une erreur, et ce monde était perdu.',
    options: [
      { t: 'Remplacer les villageois par les miens', why: 'Plus simple à coder, impossible à défaire.' },
      { t: 'Attacher leur nouvelle vie à côté d’eux', why: 'On retire le mod, et chacun redevient ce qu’il était.', kept: true },
    ],
    after: 'Test de retrait du 19 octobre 2026 : 307 villageois sur 307 retrouvés, aucune différence.',
    src: 'Plan de travail de Village Vivant, « Règle d’or : on ne perd rien »',
  },
  nexta: {
    title: 'Les kinés d’abord, les grandes entreprises ensuite',
    situation: 'Il fallait ouvrir la vente aux professionnels, avec un plan de 90 jours et une toute petite équipe.',
    options: [
      { t: 'Viser les grandes entreprises', why: 'De grosses commandes, mais 9 à 12 mois pour signer : le plan serait fini avant.' },
      { t: 'Commencer par les kinés et les ostéos', why: '4 à 8 semaines pour démarrer. Et parmi 50 testeurs qui avaient cherché une autre solution, 33 étaient passés par eux : ils peuvent recommander le produit.', kept: true },
    ],
    after: 'Les grandes entreprises sont gardées pour la fin du plan, sur cinq contacts. La recherche de cabinets se lance depuis le cockpit ; je n’ai pas de résultat commercial à montrer.',
    src: 'Livrable « Praticiens prescripteurs » de Nexta, mai 2026',
  },
  rhinov: {
    title: 'Un blog pour les particuliers, un autre pour les pros',
    situation: 'En préparant le nouveau blog, j’ai vu que 87 articles s’adressaient aux professionnels, au milieu de ceux qui parlent aux particuliers. Deux publics, deux façons de lire, et des chiffres mélangés.',
    options: [
      { t: 'Tout migrer au même endroit', why: 'Plus rapide, mais on ne saurait plus ce qui marche, ni pour qui.' },
      { t: 'Sortir les articles pros sur leur propre site', why: 'Chaque public a sa porte d’entrée, et je suis ses chiffres à part.', kept: true },
    ],
    after: 'Proposition envoyée le 25 novembre 2026, validée par l’équipe le 3 décembre.',
    src: 'Mes échanges avec l’équipe sur le nouveau blog, 25 nov. et 3 déc. 2026',
  },
}

export function decisionHTML(id: string) {
  const d = DECISIONS[id]
  if (!d) return ''
  return `<section class="pj-sec pj-dec" aria-labelledby="h-dec">
    <header class="pj-sec-h"><h2 id="h-dec">${esc(d.title)}</h2><p>${esc(d.situation)}</p></header>
    <ul class="dec" aria-label="Les pistes">${d.options.map((o) => `<li class="${o.kept ? 'kept' : 'cut'}"><p class="dec-k">${o.kept ? 'gardée' : 'écartée'}</p><h3>${esc(o.t)}</h3><p>${esc(o.why)}</p></li>`).join('')}</ul>
    <div class="dec-after"><p class="dec-k">ce que ça a donné</p><p>${esc(d.after)}</p><p class="dec-src">Source : ${srcHTML(d.src)}</p></div>
  </section>`
}
