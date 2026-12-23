// Les pages projet, écrites. Chacune refait la route de l'accueil : comprendre, concevoir, construire, lancer, améliorer.
// Mêmes mots, mêmes pièces d'équipement ; un projet ne garde que les étapes où il a quelque chose de vrai à montrer.
// (Hadriel, 23 déc. : « les étapes classiques pour monter un produit », « clair dans l'expérience de la personne ».)
// [valeur|source] : un chiffre qui ressort dans la phrase, avec son renvoi vers la liste des sources en bas de page.
import { DOSSIERS } from './dossiers'

export const ETAPES = {
  comprendre: { h: 'Comprendre', piece: 'lanterne', pw: 100, ph: 200 }, concevoir: { h: 'Concevoir', piece: 'bottes', pw: 177, ph: 180 }, construire: { h: 'Construire', piece: 'lame', pw: 93, ph: 176 },
  lancer: { h: 'Lancer', piece: 'cape', pw: 157, ph: 200 }, ameliorer: { h: 'Améliorer', piece: 'serpent', pw: 202, ph: 48 },
} as const
export type Etape = keyof typeof ETAPES
export type Essai = 'course' | 'mur' | 'graphe' | 'annonces' | 'humeur' | 'lundi' | 'don' | 'adresses' | 'panier' | 'photo'
/** Ce qu'une étape montre : `dec` la décision ; `film:nom` un ou plusieurs clips (public/films) ; `im:0,2` des images de la
 *  galerie ; sinon une chose à manipuler. */
export type Bloc = 'dec' | `film:${string}` | `im:${string}` | Essai
export type Chapitre = { e: Etape; t: string; b?: Bloc[] }
export type Recit = { bg: string; hi: string; role: string; etat: string; ch: Chapitre[]; graphe?: boolean }
/** Les clips : ce qu'on y voit, dit sous l'image quand il le faut. `tel` : sur téléphone, la proportion et le point qu'on
 *  garde (un écran d'ordinateur réduit à 350 px ne se lit pas). */
export const FILMS: Record<string, { w: number; h: number; alt: string; cap?: string; tel?: string }> = {
  snipe: { w: 2000, h: 960, tel: '0.98 @ 50% 50%', alt: 'Le joueur choisit son club, son jour et son heure ; à 9 h 00 le terrain est réservé ; la confirmation arrive sur son téléphone' },
  rhinov: { w: 1600, h: 960, tel: '1.1 @ 2% 50%', alt: 'On choisit une ambiance de Noël : Québec, Chamonix, Paris, London', cap: 'Mon Salon de Noël, pour Maisons du Monde. Je l’ai piloté : trois langues, en ligne le 5 novembre 2026.' },
  echo: { w: 1880, h: 996, tel: '1 @ 50% 50%', alt: 'Des points de lumière, un par client, se rangent autour de l’année, puis quelques-uns rejoignent le centre', cap: 'Chaque grappe de lumière est un client. Écho les range au mois où ils décident, puis ramène ceux qu’il faut recontacter. Données inventées.' },
  'echo-suite': { w: 1720, h: 1680, tel: '0.77 @ 2% 50%', alt: 'La suite d’une relance : la relance à sept jours, puis l’appel à quatorze', cap: 'Et si le client ne répond pas ? La suite est déjà prête. Client inventé.' },
  campus: { w: 2000, h: 1250, tel: '0.91 @ 6% 0%', alt: 'La page d’accueil de Post-it campus défile, avec Colette la mascotte' },
  nexta: { w: 1792, h: 972, tel: '1.2 @ 0% 50%', alt: 'On choisit une ville, les kinés et les ostéopathes, un rayon, puis on lance la recherche' },
  oae: { w: 1360, h: 1480, alt: 'On choisit un montant de don ; à chaque palier, un instrument de plus' },
  'smash-1': { w: 540, h: 960, alt: 'Un smash sorti du terrain sur balle de set' }, 'smash-2': { w: 540, h: 960, alt: 'Une balle sauvée en plongeant' }, 'smash-3': { w: 540, h: 960, alt: 'Un point joué avec la vitre' },
}

const src = (id: string, v: string) => DOSSIERS[id].kpis.find((k) => k.v === v)!.src
const ECHO = src('echo', '471'), CAMPUS = 'Deck Post-it campus', JEU = DOSSIERS.smash.tabs[1].charts[2].src, NEXTA = 'Feuille de route de Nexta, mai 2026'
const BASE = 'Base de Padel Snipe, 23 déc. 2026 : 206 réservations pour 28 joueurs dans 26 clubs, hors comptes de test et hors les miens', COACH = 'Coach cadeaux, retours de recette du partenaire que j’ai triés, 3 nov. 2026'
const CABINETS = 'Dépôt de Nexta, recherches des 21 et 22 mai 2026 : 109 cabinets à Paris, 60 à Bordeaux'
const BLOG = 'Mise en ligne du nouveau blog de Rhinov, échanges des 21 et 22 déc. 2026', MACOQUE = 'Carnet de bord du groupe et liste des améliorations, 17 déc. 2026'

export const RECITS: Record<string, Recit> = {
  snipe: {
    bg: '#17237a', hi: '#d9ef3a', graphe: true,
    role: 'Fondateur, seul : produit, code, marque et référencement.',
    etat: 'En ligne depuis 2026 : 166 comptes, 206 terrains réservés.',
    ch: [
      { e: 'comprendre', t: 'Les clubs ouvrent leurs réservations à heure fixe. Quelques secondes plus tard, les bons créneaux sont partis. Essaie.', b: ['course'] },
      { e: 'concevoir', t: 'J’ai gardé un seul geste : le joueur choisit son créneau une fois, et n’y pense plus.', b: ['film:snipe'] },
      { e: 'construire', t: `Le programme est relié à Playtomic, Anybuddy et Playbypoint. Quand un terrain s’ouvre, il le verrouille en [0,43 seconde|${src('snipe', '0,43 s')}].`, b: ['im:3,4,5'] },
      { e: 'lancer', t: 'Des gens s’inscrivaient sans jamais voir le produit marcher. Il fallait leur offrir un premier essai.', b: ['dec'] },
      { e: 'ameliorer', t: `Le service réserve de plus en plus : 13 terrains en septembre, [déjà 70 en décembre|${BASE}]. Et on le trouve mieux : en six mois, ses affichages dans Google ont été [multipliés par\u00a011|${src('snipe', '×11')}]. Je suis aussi sa place dans les réponses des IA.`, b: ['graphe'] },
    ],
  },
  rhinov: {
    bg: '#5b2c1d', hi: '#ffb98a',
    role: 'Product owner en alternance depuis septembre 2024, en binôme avec le Product Owner.',
    etat: 'Nouveau site en ligne depuis juin 2026, nouveau blog depuis le 17 décembre 2026.',
    ch: [
      { e: 'comprendre', t: `Avant de proposer quoi que ce soit, je regarde ce que les gens font : j’ai analysé [64 388 conversations|${src('rhinov', '64 388')}] avec l’assistant déco du site. Et en préparant le nouveau blog, j’ai vu que deux publics s’y croisaient.`, b: ['dec'] },
      { e: 'concevoir', t: 'J’écris les cahiers des charges : ce que chaque écran doit faire, et dans quel cas. Voici trois règles de la fiche produit, à essayer.', b: ['panier', 'im:1'] },
      { e: 'construire', t: `Pendant le développement, je teste chaque écran et je rédige les tickets : [127 retours|${src('rhinov', '127')}] pour la refonte du site. Avec Maisons du Monde, j’ai piloté l’opération de Noël, puis trié leurs [32 retours|${COACH}] sur un second outil : 26 à régler avant la sortie, 5 à vérifier, 1 pour plus tard.`, b: ['film:rhinov', 'im:7'] },
      { e: 'lancer', t: `Le 17 décembre, [768 articles|${BLOG}] sont passés sur le nouveau blog. Pour ne pas perdre de lecteurs, j’ai testé toutes les anciennes adresses.`, b: ['adresses', 'im:2'] },
      { e: 'ameliorer', t: `L’accueil du blog répond en [0,4 seconde|${BLOG}], au lieu de 4,7. Et pour chaque chiffre suivi, j’ai écrit d’avance ce qu’on change s’il baisse : si moins de [25 %|${src('rhinov', '25 %')}] des visiteurs de l’accueil vont voir les tarifs, on retravaille l’accueil.` },
    ],
  },
  echo: {
    bg: '#2f1a8c', hi: '#d9ef3a', graphe: true,
    role: 'Seul, de l’analyse des données au déploiement.',
    etat: 'Prototype en ligne, fait pour Biped pendant l’AI Week de décembre 2026.',
    ch: [
      { e: 'comprendre', t: `Un client suivi revient dans [59 %|${ECHO}] des cas. Sans suivi, c’est [18 %|${ECHO}]. Restait à savoir lesquels appeler, et je me suis d’abord trompé.`, b: ['dec'] },
      { e: 'concevoir', t: 'Écho prépare, le commercial décide. Il relit chaque e-mail, le corrige ou le jette. Rien ne part tout seul.', b: ['film:echo-suite'] },
      { e: 'construire', t: 'L’agent lit les comptes, repère ceux qui risquent de ne pas revenir et trouve une bonne raison de leur écrire.', b: ['film:echo'] },
      { e: 'lancer', t: `Tout est prêt pour partir chaque lundi à 7 h, sur Slack ou par e-mail. C’est encore un prototype : ses e-mails arrivent dans une boîte de test. Une tâche réussie coûte [un demi-centime|${ECHO}] d’IA.` },
      { e: 'ameliorer', t: 'À chaque changement, Écho repasse le même examen de 30 cas. Le but : ajouter sans rien casser. La v12 avait fait moins bien, elle n’est pas sortie.', b: ['graphe'] },
    ],
  },
  smash: {
    bg: '#6b2a0c', hi: '#ffd23e',
    role: 'Jeu, moteur, dessin, animation, son et boutique.',
    etat: 'Jouable en ligne. Sorties prévues sur Google Play, iOS et Steam.',
    ch: [
      { e: 'comprendre', t: 'Au padel, la balle rebondit sur les vitres et le point continue. Tout le jeu repose là-dessus.', b: ['mur'] },
      { e: 'concevoir', t: 'Trois boutons, vingt coups, des saisons de quatre semaines. Et une fonction que j’ai fini par retirer.', b: ['dec'] },
      { e: 'construire', t: 'Le moteur, les dessins et les sons sont faits pour ce jeu. Un serveur arbitre chaque point, 60 fois par seconde.', b: ['film:smash-1+smash-2+smash-3'] },
      { e: 'ameliorer', t: `La raquette ne touchait la balle là où on la voit que dans 59 % des cas. C’est maintenant [99 %|${JEU}]. Un joueur s’arrête en [0,19 seconde|${JEU}], au lieu de 0,97.` },
    ],
  },
  nexta: {
    bg: '#6a1142', hi: '#ff9d7a',
    role: 'Seul, dans un atelier de l’ESD.',
    etat: 'Livré au DG en mai 2026 : un audit, un plan, un outil de pilotage.',
    ch: [
      { e: 'comprendre', t: 'Les plateformes publicitaires s’attribuaient des ventes que la caisse ne voyait pas. J’ai pris la caisse comme référence et recoupé tout le reste avec elle.', b: ['lundi'] },
      { e: 'concevoir', t: `Il en est sorti [12 recommandations|${src('nexta', '12')}] et un plan de 90 jours en [28 actions|${NEXTA}]. Première question : à qui vendre d’abord ?`, b: ['dec'] },
      { e: 'construire', t: `J’ai monté un tableau de bord qui se lit en quatre minutes, le CRM et trois routines d’IA, pour [20 €|${src('nexta', '20 €')}] par mois. L’une d’elles cherche les cabinets autour d’une ville : à ses deux premiers essais, à Paris et à Bordeaux, elle en a trouvé et classé [169|${CABINETS}].`, b: ['film:nexta'] },
    ],
  },
  campus: {
    bg: '#5e3a17', hi: '#f3e54a',
    role: 'Produit, dessin, mascotte, code et IA.',
    etat: 'Site en ligne, réponse à l’appel d’offres de l’ESD et de l’ESP Bordeaux.',
    ch: [
      { e: 'comprendre', t: 'L’ESD et l’ESP Bordeaux cherchaient un outil pour que leurs étudiants s’entraident. Ils sont plus de 4 000. Avant d’ouvrir un mur public, il faut savoir qui le surveille.', b: ['dec', 'annonces'] },
      { e: 'concevoir', t: 'Un étudiant écrit « je propose » ou « je cherche ». L’échange est suivi jusqu’au « Bien reçu », puis il rapporte des points à sa classe.', b: ['film:campus'] },
      { e: 'construire', t: `Une IA choisit les annonces de l’onglet « Pour moi ». Elle tombe juste dans [97 %|${CAMPUS}] des cas, contre [73 %|${CAMPUS}] avec de simples mots-clés.` },
    ],
  },
  village: {
    bg: '#14472c', hi: '#ff9cc2',
    role: 'Conception, code Java, économie, téléphone et IA.',
    etat: 'Installé dans un monde Minecraft déjà habité.',
    ch: [
      { e: 'comprendre', t: 'Au départ, un cadeau d’anniversaire : donner une vie aux villageois d’un monde Minecraft qui existait déjà. Je n’avais pas le droit de le casser.', b: ['dec'] },
      { e: 'concevoir', t: 'Chaque villageois a un âge, un caractère et un avis sur chacun des autres. Ils se marient, et leurs enfants portent leur nom.', b: ['humeur'] },
      { e: 'construire', t: `Le village vit sans le joueur : un marché, des salaires, des loyers, des livreurs à pied. Le joueur, lui, a un téléphone avec [15 applis|${src('village', '15')}].`, b: ['im:1,3,4,5,6'] },
    ],
  },
  oae: {
    bg: '#7a1620', hi: '#ffc46b',
    role: 'Maquettes et prototypes codés.',
    etat: 'Prototypes terminés en 2026.',
    ch: [
      { e: 'concevoir', t: 'La campagne s’appelle « Apprendre à s’accorder » : plus on donne, plus l’orchestre se remplit. On l’a aussi imaginée dans la rue, avec un orchestre désaccordé qui s’accorde à chaque don. Écoute.', b: ['don'] },
      { e: 'construire', t: 'J’ai codé la page de la campagne, le formulaire de don et le menu du site, pour qu’on puisse les essayer au lieu de les imaginer.', b: ['film:oae', 'im:0'] },
    ],
  },
  audit: {
    bg: '#223044', hi: '#a9c4ff',
    role: 'Projet de fin d’études, en groupe. Je tiens la liste des améliorations et le carnet de bord.',
    etat: 'En cours depuis novembre 2026.',
    ch: [
      { e: 'comprendre', t: `On a audité tout le site, puis écarté notre première piste, la livraison et le service client. On a ensuite essayé [83 configurateurs|${MACOQUE}], de Casetify à Porsche.` },
      { e: 'concevoir', t: `Il en sort une première liste de [102 améliorations|${MACOQUE}], que le groupe trie. En voici une, à essayer.`, b: ['photo'] },
    ],
  },
}
