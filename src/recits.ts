// Les pages projet, écrites. Chaque projet a sa couleur, son crédit, son histoire en quelques phrases et une chose à
// manipuler (src/essais.ts), tirée du projet lui-même. Avant : le même gabarit pour les neuf (cartes de chiffres, puces,
// pastilles, onglets « Tableau de bord ») ; Hadriel, 22 déc. : « ne pas avoir des patterns IA ».
// [valeur|source] : un chiffre qui ressort dans la phrase, avec son renvoi vers la liste des sources en bas de page.
import { DOSSIERS } from './dossiers'

export type Essai = 'course' | 'mur' | 'graphe' | 'annonces' | 'humeur' | 'lundi' | 'don' | 'seuils'
export type Recit = { bg: string; hi: string; credit: string; essai?: Essai; p: string[]; graphe?: boolean }

const src = (id: string, v: string) => DOSSIERS[id].kpis.find((k) => k.v === v)!.src
const ECHO = src('echo', '471'), CAMPUS = 'Deck Post-it campus', JEU = DOSSIERS.smash.tabs[1].charts[2].src, NEXTA = 'Feuille de route de Nexta, mai 2026'

export const RECITS: Record<string, Recit> = {
  snipe: {
    bg: '#17237a', hi: '#d9ef3a', essai: 'course', graphe: true,
    credit: 'Je l’ai fondé seul, en mars 2026.',
    p: [
      'J’ai relié Playtomic, Anybuddy et Playbypoint, et relevé les règles d’ouverture de 60 clubs. Le joueur choisit son créneau une fois. Le programme guette l’ouverture et réserve.',
      `Environ 190 comptes ont été créés. Pour être trouvé, j’ai publié 81 articles en quatre langues, et les impressions Google ont été [multipliées par 11|${src('snipe', '×11')}] en cinq mois, de 604 à 6 898.`,
      'Un inscrit qui n’a choisi aucun créneau au bout de sept jours reçoit un e-mail. La ligne Instagram s’appelle « L’heure H ».',
    ],
  },
  smash: {
    bg: '#6b2a0c', hi: '#ffd23e', essai: 'mur',
    credit: 'Jeu, moteur, dessin, animation, son et boutique, depuis septembre 2026.',
    p: [
      `La balle suit les règles du padel, vitres comprises. Un serveur arbitre chaque point 60 fois par seconde, pour bloquer la triche.`,
      `Au début, la raquette ne touchait la balle là où on la voit que dans 59 % des cas. C’est maintenant [99 %|${JEU}]. Et un joueur s’arrête en [0,19 seconde|${JEU}], au lieu de 0,97.`,
      'Il y a 20 coups avec trois boutons, 10 terrains, des saisons de quatre semaines, des clans et des tournois. Il est prévu sur Google Play, iOS et Steam.',
    ],
  },
  echo: {
    bg: '#2f1a8c', hi: '#d9ef3a', essai: 'graphe', graphe: true,
    credit: 'Fait seul pendant l’AI Week de décembre 2026, de l’analyse au déploiement.',
    p: [
      `J’ai commencé par les données. Un client suivi dans HubSpot revient dans [59 %|${ECHO}] des cas. Sans suivi, c’est [18 %|${ECHO}].`,
      'Chaque lundi à 7 h, Écho envoie les comptes à risque sur Slack ou par e-mail, avec les brouillons à valider. Il cherche une bonne raison d’écrire parmi dix temps forts de l’année, comme Octobre Rose ou Movember.',
      `Il s’utilise aussi depuis Claude, relié à Gmail, Google Agenda et HubSpot. [471 tests|${ECHO}] automatiques le contrôlent, et une tâche réussie coûte [un demi-centime|${ECHO}] d’IA.`,
    ],
  },
  campus: {
    bg: '#5e3a17', hi: '#f3e54a', essai: 'annonces',
    credit: 'Réponse à l’appel d’offres de l’ESD et de l’ESP Bordeaux, 2026. Produit, dessin, mascotte, code et IA.',
    p: [
      'Un étudiant écrit « je propose » ou « je cherche ». L’échange est suivi jusqu’au « Bien reçu », puis il rapporte des points, des badges et une place au classement des classes.',
      `Une IA choisit les annonces de l’onglet « Pour moi ». Elle tombe juste dans [97 %|${CAMPUS}] des cas, contre [73 %|${CAMPUS}] avec de simples mots-clés. Trois autres lisent le CV, modèrent et aident à rédiger, avec un plafond de dépense.`,
      'La mascotte s’appelle Colette.',
    ],
  },
  village: {
    bg: '#14472c', hi: '#ff9cc2', essai: 'humeur',
    credit: 'Conception, code Java, économie, téléphone et IA, en octobre 2026.',
    p: [
      'Chaque villageois a un âge, un caractère parmi dix et une affinité de -100 à +100 avec chacun des autres. Ils se marient, et leurs enfants portent leur nom.',
      `Le village vit sans le joueur : un marché le mercredi et le samedi, des salaires, des loyers, des livreurs qui portent la marchandise à pied. Le joueur, lui, a un téléphone en pixel art avec [15 applis|${src('village', '15')}].`,
      `Avec une clé, Claude écrit leurs dialogues, dans la limite de 3 $ par jour. Sans clé, ils gardent des centaines de répliques écrites.`,
    ],
  },
  nexta: {
    bg: '#6a1142', hi: '#ff9d7a', essai: 'lundi',
    credit: 'Mené seul et livré au DG en mai 2026.',
    p: [
      'Les plateformes publicitaires s’attribuaient des ventes que la caisse ne voyait pas. J’ai pris la caisse comme référence et recoupé tout le reste avec elle.',
      `Il en est sorti [12 recommandations|${src('nexta', '12')}], puis un plan de 90 jours : [28 actions|${NEXTA}] pour couper ce qui ne rapporte pas, reconstruire sur ce qui marche, puis tester.`,
      `J’ai aussi monté le CRM, trois séries d’e-mails automatiques et trois routines d’IA. Le tout tourne pour [20 €|${src('nexta', '20 €')}] par mois.`,
    ],
  },
  oae: {
    bg: '#7a1620', hi: '#ffc46b', essai: 'don',
    credit: 'Maquettes et prototypes codés, 2026.',
    p: [
      'La campagne s’appelle « Apprendre à s’accorder » : accorder son instrument, et s’accorder avec les autres. La page suit un élève du CE2 au CM2, du premier instrument au grand concert.',
      'On l’a aussi imaginée dans la rue. Sur une place, un orchestre joue complètement désaccordé. À chaque don, par un QR code géant, un pupitre s’accorde, jusqu’à ce que le bruit devienne de la musique.',
      'Dans le menu, refait lui aussi, la campagne et le bouton de don restent toujours à portée.',
    ],
  },
  rhinov: {
    bg: '#5b2c1d', hi: '#ffb98a', essai: 'seuils',
    credit: 'En stage en 2024, puis en alternance comme product owner.',
    p: [
      `Le nouveau site est en ligne depuis juin 2026. J’ai écrit les cahiers des charges de l’accueil, de « Notre offre » et de « Nos réalisations », puis suivi [127 tickets|${src('rhinov', '127')}] de recette, page par page.`,
      `Le blog est passé de WordPress à Strapi. Avant la mise en ligne, j’ai testé [2 109 anciennes adresses|${src('rhinov', '2 109')}], une par une.`,
      `Pour Maisons du Monde, j’ai piloté l’opération de Noël et écrit son plan de marquage : [25 actions|${src('rhinov', '25')}], en trois langues. J’ai aussi analysé [64 388 conversations|${src('rhinov', '64 388')}] du Compagnon IA.`,
    ],
  },
  audit: {
    bg: '#223044', hi: '#a9c4ff',
    credit: 'Projet de fin d’études, novembre 2026.',
    p: ['La recommandation s’appelle « Promesse tenue » : mieux accompagner le client après l’achat, avec l’aide de l’IA. Chaque action du plan a son indicateur de suivi.'],
  },
}
