// Les pages projet, écrites. Chaque projet a sa couleur, son crédit, son histoire en quelques phrases et une chose à
// manipuler (src/essais.ts), tirée du projet lui-même. Avant : le même gabarit pour les neuf (cartes de chiffres, puces,
// pastilles, onglets « Tableau de bord ») ; Hadriel, 22 déc. : « ne pas avoir des patterns IA ».
// [valeur|source] : un chiffre qui ressort dans la phrase, avec son renvoi vers la liste des sources en bas de page.
import { DOSSIERS } from './dossiers'

export type Essai = 'course' | 'mur' | 'graphe' | 'annonces' | 'humeur' | 'lundi' | 'don' | 'adresses' | 'panier' | 'photo'
/** Les blocs de la page, dans l'ordre. Trois grandes pages ont leur propre déroulé, les autres prennent COURT. */
export type Bloc = 'une' | 'recit' | 'dec' | 'reste' | 'graphe' | Essai
export type Recit = { bg: string; hi: string; credit: string; essai?: Essai; p: string[]; graphe?: boolean; plan?: Bloc[] }

const src = (id: string, v: string) => DOSSIERS[id].kpis.find((k) => k.v === v)!.src
const ECHO = src('echo', '471'), CAMPUS = 'Deck Post-it campus', JEU = DOSSIERS.smash.tabs[1].charts[2].src, NEXTA = 'Feuille de route de Nexta, mai 2026'
const BLOG = 'Mise en ligne du nouveau blog de Rhinov, échanges des 21 et 22 déc. 2026', MACOQUE = 'Carnet de bord du groupe et liste des améliorations, 17 déc. 2026'

export const RECITS: Record<string, Recit> = {
  snipe: {
    bg: '#17237a', hi: '#d9ef3a', essai: 'course', graphe: true, plan: ['une', 'recit', 'course', 'dec', 'graphe', 'reste'],
    credit: 'Fondé seul en mars 2026 : produit, code, marque et référencement.',
    p: [
      'Le joueur choisit son créneau une fois. Le programme guette l’ouverture sur Playtomic, Anybuddy ou Playbypoint, et réserve.',
      `Environ 190 comptes ont été créés. En six mois, les affichages dans Google ont été [multipliés par\u00a011|${src('snipe', '×11')}], de 604 à 6 990 en 28 jours.`,
    ],
  },
  rhinov: {
    bg: '#5b2c1d', hi: '#ffb98a', plan: ['une', 'recit', 'adresses', 'dec', 'panier', 'reste'],
    credit: 'Product owner en alternance depuis septembre 2024, après un stage. En binôme avec le Product Owner de l’équipe.',
    p: [
      `Le site a été refait en juin 2026. J’ai écrit les cahiers des charges de l’accueil, de « Notre offre », de « Nos réalisations » et de la fiche produit, puis suivi [127 retours|${src('rhinov', '127')}] de recette.`,
      `Le 17 décembre, on a mis en ligne le nouveau blog. [768 articles|${BLOG}] ont quitté WordPress, et l’accueil du blog répond en [0,4 seconde|${BLOG}] au lieu de 4,7.`,
    ],
  },
  echo: {
    bg: '#2f1a8c', hi: '#d9ef3a', essai: 'graphe', graphe: true, plan: ['une', 'dec', 'recit', 'graphe', 'reste'],
    credit: 'Fait seul pendant l’AI Week de décembre 2026, de l’analyse au déploiement.',
    p: [
      `Un client suivi dans HubSpot revient dans [59 %|${ECHO}] des cas. Sans suivi, c’est [18 %|${ECHO}].`,
      `Chaque lundi à 7 h, Écho envoie les comptes à risque, avec un brouillon pour chacun. Un commercial relit, corrige ou jette. Une tâche réussie coûte [un demi-centime|${ECHO}] d’IA.`,
    ],
  },
  smash: {
    bg: '#6b2a0c', hi: '#ffd23e', essai: 'mur',
    credit: 'Jeu, moteur, dessin, animation, son et boutique, depuis septembre 2026.',
    p: [
      `Au début, la raquette ne touchait la balle là où on la voit que dans 59 % des cas. C’est maintenant [99 %|${JEU}]. Et un joueur s’arrête en [0,19 seconde|${JEU}], au lieu de 0,97.`,
      'Il y a 20 coups avec trois boutons, des saisons de quatre semaines et des clans. Un serveur arbitre chaque point pour bloquer la triche.',
    ],
  },
  campus: {
    bg: '#5e3a17', hi: '#f3e54a', essai: 'annonces',
    credit: 'Réponse à l’appel d’offres de l’ESD et de l’ESP Bordeaux, 2026. Produit, dessin, mascotte, code et IA.',
    p: [
      'Un étudiant écrit « je propose » ou « je cherche ». L’échange est suivi jusqu’au « Bien reçu », puis il rapporte des points à sa classe.',
      `Une IA choisit les annonces de l’onglet « Pour moi ». Elle tombe juste dans [97 %|${CAMPUS}] des cas, contre [73 %|${CAMPUS}] avec de simples mots-clés.`,
    ],
  },
  village: {
    bg: '#14472c', hi: '#ff9cc2', essai: 'humeur',
    credit: 'Conception, code Java, économie, téléphone et IA, en octobre 2026.',
    p: [
      'Chaque villageois a un âge, un caractère et un avis sur chacun des autres. Ils se marient, et leurs enfants portent leur nom.',
      `Le village vit sans le joueur : un marché le mercredi et le samedi, des salaires, des loyers, des livreurs à pied. Le joueur, lui, a un téléphone avec [15 applis|${src('village', '15')}].`,
    ],
  },
  nexta: {
    bg: '#6a1142', hi: '#ff9d7a', essai: 'lundi',
    credit: 'Mené seul dans un atelier de l’ESD, et livré au DG en mai 2026.',
    p: [
      'Les plateformes publicitaires s’attribuaient des ventes que la caisse ne voyait pas. J’ai pris la caisse comme référence et recoupé tout le reste avec elle.',
      `Il en est sorti [12 recommandations|${src('nexta', '12')}], puis un plan de 90 jours en [28 actions|${NEXTA}] : couper ce qui ne rapporte pas, reconstruire sur ce qui marche, tester.`,
    ],
  },
  oae: {
    bg: '#7a1620', hi: '#ffc46b', essai: 'don',
    credit: 'Maquettes et prototypes codés, 2026.',
    p: [
      'La campagne s’appelle « Apprendre à s’accorder ». La page suit un élève du CE2 au CM2, du premier instrument au grand concert.',
      'On l’a aussi imaginée dans la rue. Sur une place, un orchestre joue complètement désaccordé. À chaque don, un pupitre s’accorde, jusqu’à ce que le bruit devienne de la musique.',
    ],
  },
  audit: {
    bg: '#223044', hi: '#a9c4ff', essai: 'photo',
    credit: 'Projet de fin d’études, en groupe, en cours depuis novembre 2026.',
    p: [
      `On a commencé par auditer tout le site. La première piste, la livraison et le service client, a été écartée pour la création de la coque. On a alors essayé [83 configurateurs|${MACOQUE}], de Casetify à Porsche.`,
      `Il en sort une première liste de [102 améliorations|${MACOQUE}], que le groupe trie par délai, budget et ressources.`,
    ],
  },
}
export const COURT: Bloc[] = ['une', 'recit', 'dec']
export const planDe = (id: string): Bloc[] => { const R = RECITS[id]; return R.plan ?? [...COURT, ...(R.essai ? [R.essai] : []), 'reste'] }
