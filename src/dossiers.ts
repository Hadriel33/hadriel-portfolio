// Données des pages projet (dashboards). Règle : chaque chiffre a une source (champ src), relevée à une date.
// Rien n'est inventé : quand une mesure n'existe pas (ex. résultats des pubs Padel Snipe), on montre le dispositif,
// jamais un résultat. Détail des méthodes : docs/SOURCES.md.

export type Kpi = { v: string; l: string; src: string; delta?: string }

export type Chart =
  | { type: 'line'; title: string; unit: string; points: { x: string; y: number; label?: string }[]; src: string; note?: string; max?: number }
  | { type: 'bars'; title: string; unit: string; items: { label: string; v: number; hint?: string }[]; src: string; note?: string }
  | { type: 'pair'; title: string; unit: string; a: { label: string; v: number; shown?: string }; b: { label: string; v: number; shown?: string }; src: string; note?: string; lowerIsBetter?: boolean }
  | { type: 'gauges'; title: string; items: { label: string; v: number }[]; src: string; note?: string }
  | { type: 'list'; title: string; items: { k: string; v: string }[]; src: string; note?: string }
  | { type: 'funnel'; title: string; steps: { k: string; v: string }[]; src: string; note?: string }
  | { type: 'flow'; title: string; nodes: { id: string; label: string; sub: string; col: number; row: number }[]; links: [string, string][]; src: string; note?: string }
  // compact : une seule ligne (un seuil sans valeur mesurée n'a pas besoin d'un grand panneau)
  | { type: 'rule'; title: string; zones: { upTo: number; label: string; tone: 'go' | 'mid' | 'stop' }[]; unit: string; src: string; note?: string; compact?: boolean }

export type Tab = { id: string; label: string; intro: string; charts: Chart[] }

export type Dossier = {
  id: string
  skills: string[] // compétences montrées, affichées en puces
  year: string
  role: string
  hero?: string // grande capture plein écran
  gallery: { src: string; alt: string; cap?: string; tel?: string; mobile?: boolean; col?: boolean }[]
  kpis: Kpi[]
  tabs: Tab[]
  did?: string[] // remplace « Ce que j'ai fait » de content.ts quand le dossier est plus complet
  stack?: string[] // idem pour les outils
}

const GSC = 'Google Search Console, relevés du 3 juin et du 22 déc. 2026, 28 jours chacun'
const BRAVE = 'Mon relevé hebdomadaire dans Brave Search, mai à déc. 2026'
const LH = 'Lighthouse 12 sur padelsnipe.com/fr, mesuré le 8 déc. 2026'
const GH = 'GitHub et code de Padel Snipe, 8 déc. 2026'
const ECHO = 'Bilan chiffré d’Écho, 3 déc. 2026'
const VV_CODE = 'Comptage du code Java de Village Vivant, 9 déc. 2026'
const NX = 'Livrables de Nexta, 21 mai 2026'
const OAE_J = 'Prototype de la jauge de dons, grille des paliers'
const OAE_L = 'Page de la campagne de dons d’Orchestre à l’École'
const SMASH_DOC = 'Journal de développement du jeu, « Où on en est », du 26 sept. au 19 oct. 2026'
const RH_RECETTE = 'Mon suivi de recette de la refonte, 4 juin 2026'
const RH_KPI = 'Ma grille « KPIs rebranding », 4 juin 2026'
const RH_BLOG = 'Mon e-mail à l’équipe sur le nouveau blog, 25 nov. 2026'
const RH_NOEL = 'Mon plan de marquage V2, nov. 2026'
const RH_COACH = 'Coach Cadeaux, retours de recette du partenaire que j’ai triés, 3 nov. 2026'
const RH_EVOL = 'Deck « Évolutions IA 05/26, cahier des charges », 17 juin 2026'

const brave = [
  ['2026-05-07', 0, 12], ['2026-05-11', 0, 12], ['2026-05-18', 0, 12], ['2026-05-25', 1, 12], ['2026-06-01', 4, 12], ['2026-06-08', 4, 12],
  ['2026-06-15', 2, 12], ['2026-06-29', 7, 12], ['2026-07-20', 8, 12], ['2026-07-27', 10, 12], ['2026-08-03', 10, 18], ['2026-08-17', 9, 18],
  ['2026-08-24', 9, 18], ['2026-08-31', 10, 18], ['2026-09-07', 12, 18], ['2026-09-14', 12, 18], ['2026-09-21', 12, 18], ['2026-09-28', 13, 18],
  ['2026-10-05', 14, 18], ['2026-10-12', 14, 18], ['2026-10-19', 14, 18], ['2026-10-26', 14, 18], ['2026-11-02', 14, 18], ['2026-11-09', 14, 18],
  ['2026-11-16', 14, 18], ['2026-11-23', 16, 18], ['2026-11-30', 16, 18], ['2026-12-07', 16, 18], ['2026-12-15', 15, 18], ['2026-12-21', 16, 18],
] as const

export const DOSSIERS: Record<string, Dossier> = {
  snipe: {
    id: 'snipe',
    skills: ['SEO', 'GEO', 'Ads', 'Tech', 'Produit'],
    year: 'depuis mars 2026',
    role: 'Fondateur, seul : produit, code, acquisition et marque',
    hero: './shots/snipe/bureau-00.webp',
    gallery: [
      { src: './shots/snipe/bureau-00.webp', alt: 'L’accueil de padelsnipe.com' },
      { src: './shots/snipe/bureau-03.webp', alt: 'Le joueur choisit une fois, Padel Snipe réserve chaque semaine' },
      { src: './shots/snipe/bureau-05.webp', alt: 'Les trois offres : Gratuit, Pro et Elite' },
      { src: './shots/snipe/mobile-00.webp', alt: 'L’accueil sur téléphone', mobile: true },
      { src: './shots/snipe/mobile-06.webp', alt: 'L’horloge d’ouverture', mobile: true },
      { src: './shots/snipe/mobile-09.webp', alt: 'Les trois plateformes reliées et leurs clubs', mobile: true },
    ],
    kpis: [
      { v: '×11', l: 'impressions Google en 6 mois (604 → 6 990 sur 28 jours)', src: GSC },
      { v: '0,43 s', l: 'pour verrouiller un créneau, une fois détecté (médiane)', src: 'Médiane publiée sur padelsnipe.com, relevé du 22 oct. 2026' },
      { v: '100', l: 'score SEO Lighthouse, bureau et mobile', src: LH },
      { v: '2 992', l: 'commits depuis mars 2026, seul', src: GH },
    ],
    tabs: [
      {
        id: 'seo', label: 'SEO', intro: 'Un blog en 4 langues et des pages ville, pilotés avec la Search Console. Le frein mesuré est l’autorité du domaine : la stratégie suit cette mesure.',
        charts: [
          { type: 'pair', title: 'Impressions Google, 28 jours', unit: '', a: { label: 'juin 2026', v: 604, shown: '604' }, b: { label: 'déc. 2026', v: 6990, shown: '6 990' }, src: GSC },
          { type: 'pair', title: 'Position moyenne', unit: '', a: { label: 'juin', v: 36.9, shown: '36,9' }, b: { label: 'déc.', v: 23.5, shown: '23,5' }, src: GSC, lowerIsBetter: true },
          { type: 'pair', title: 'Domaines qui font un lien', unit: '', a: { label: 'juil.', v: 17, shown: '17' }, b: { label: 'nov.', v: 33, shown: '33' }, src: 'SEObserver, relevés du 1er juil. et du 3 nov. 2026', note: 'dont un lien du Corriere della Sera (27/10)' },
          { type: 'bars', title: 'Articles publiés par langue', unit: 'articles', items: [{ label: 'Anglais', v: 30 }, { label: 'Français', v: 26 }, { label: 'Espagnol', v: 17 }, { label: 'Italien', v: 8 }], src: 'Comptage des articles du blog de Padel Snipe, 8 déc. 2026', note: '81 articles ; site en 5 langues (allemand compris)' },
          { type: 'list', title: 'Recherches où le site est en tête', items: [{ k: '« padel snipe »', v: 'position 1,2 · 86 % de clics' }, { k: '« playtomic bot »', v: 'position 1,6' }, { k: '« padelsnipe »', v: 'position 1,9' }, { k: 'article « padel court booking bot »', v: '875 impressions · 60 clics' }], src: 'Google Search Console, 28 jours au 2 nov. 2026, relevé du 3 nov.' },
          { type: 'gauges', title: 'Lighthouse sur bureau', items: [{ label: 'SEO', v: 100 }, { label: 'Accessibilité', v: 96 }, { label: 'Bonnes pratiques', v: 96 }, { label: 'Performance', v: 91 }], src: LH, note: 'Sur mobile : SEO 100, accessibilité 100, performance 54 (réseau 4G simulé)' },
        ],
      },
      {
        id: 'geo', label: 'GEO', intro: 'Être cité par les moteurs IA (ChatGPT, Perplexity, Claude) autant que par Google : fichiers lisibles par les IA, données structurées, jeu de données ouvert, et un relevé chaque semaine.',
        charts: [
          { type: 'line', title: 'Présence dans Brave Search, en % des recherches suivies', unit: '%', max: 100, points: brave.map(([x, n, of]) => ({ x, y: Math.round((n / of) * 100), label: `${n} / ${of}` })), src: BRAVE, note: 'Brave sert de témoin pour les moteurs IA qui s’appuient sur lui. Le panel passe de 12 à 18 recherches le 03/08.' },
          { type: 'list', title: 'Ce que lisent les IA', items: [{ k: 'llms.txt et llms-full.txt', v: 'tout le contenu éditorial en markdown' }, { k: 'robots.txt', v: '21 robots d’IA autorisés nommément (GPTBot, ClaudeBot, PerplexityBot…)' }, { k: 'Données structurées', v: 'SoftwareApplication, FAQPage (19 questions), Offer, Organization' }, { k: 'Jeu de données ouvert', v: '7 400+ clubs, 44 pays, licence CC-BY' }], src: 'padelsnipe.com, consignes aux robots, pages pour les IA et code de l’accueil, lus le 8 déc. 2026' },
        ],
      },
      {
        id: 'produit', label: 'Produit', intro: 'Un seul geste pour le joueur : choisir son créneau une fois. Le bot surveille l’ouverture des réservations sur la plateforme du club et prend le terrain dès qu’il s’ouvre.',
        charts: [
          { type: 'funnel', title: 'Le parcours, côté joueur', steps: [{ k: 'Tu choisis', v: 'ton club, ton jour, ton heure, une seule fois' }, { k: 'On réserve', v: 'dès que le créneau s’ouvre' }, { k: 'Tu joues', v: 'la confirmation arrive sur ton téléphone' }], src: 'padelsnipe.com, section « Comment ça marche », capture du 8 déc. 2026' },
          { type: 'bars', title: 'Clubs actifs de l’atlas, par plateforme', unit: 'clubs', items: [{ label: 'Playtomic · 26 pays', v: 6814 }, { label: 'Anybuddy · 2 pays', v: 766 }, { label: 'Playbypoint · 39 pays', v: 347 }], src: 'padelsnipe.com, section des plateformes, capture du 8 déc. 2026', note: 'Soit 7 927 clubs cartographiés, le total affiché en tête du site.' },
        ],
      },
      {
        id: 'ads', label: 'Ads', intro: 'Les pubs Meta sont prêtes à partir. Ici, le dispositif : la mesure et la règle de décision. Aucune campagne n’a encore assez tourné pour publier un résultat.',
        charts: [
          { type: 'funnel', title: 'Plan de marquage branché', steps: [{ k: 'PageView', v: 'chaque page, après consentement' }, { k: 'Lead', v: 'inscription à la newsletter' }, { k: 'CompleteRegistration', v: 'création de compte' }, { k: 'InitiateCheckout', v: 'clic sur Passer Pro ou Elite' }, { k: 'Purchase', v: 'retour de Stripe, valeur réelle' }], src: 'Guide de lancement des pubs Meta de Padel Snipe, 20 sept. 2026', note: 'Pixel chargé seulement après accord cookies ; UTM lus par GA4' },
          { type: 'rule', title: 'Règle de décision sur le coût d’acquisition', unit: '€', zones: [{ upTo: 25, label: 'sous 25 € : on double et on ouvre une ville', tone: 'go' }, { upTo: 35, label: '25 à 35 € : on change un seul élément', tone: 'mid' }, { upTo: 50, label: 'au-dessus de 35 € : on coupe', tone: 'stop' }], src: 'Guide de lancement des pubs Meta de Padel Snipe, section 6', note: 'Valeur d’un abonné Fondateur : 7 € par mois' },
        ],
      },
      {
        id: 'tech', label: 'Tech', intro: 'Un seul dépôt pour tout : le site, le programme qui guette l’ouverture des créneaux et réserve, les trois plateformes reliées et le serveur du jeu.',
        charts: [
          { type: 'flow', title: 'Architecture', nodes: [
            { id: 'web', label: 'Site et app', sub: 'Next.js · Vercel · Capacitor', col: 0, row: 0 },
            { id: 'db', label: 'Base', sub: 'Supabase · 219 migrations', col: 1, row: 0 },
            { id: 'pay', label: 'Paiement', sub: 'Stripe', col: 0, row: 1 },
            { id: 'worker', label: 'Programme de réservation', sub: 'BullMQ · Redis · Railway · 41 tâches', col: 1, row: 1 },
            { id: 'plat', label: 'Plateformes', sub: 'Playtomic · Anybuddy · Playbypoint', col: 2, row: 1 },
          ], links: [['web', 'db'], ['web', 'pay'], ['db', 'worker'], ['worker', 'plat']], src: 'Comptage dans le code de Padel Snipe, 8 déc. 2026' },
          { type: 'list', title: 'Le code en chiffres', items: [{ k: 'Commits', v: '2 992' }, { k: 'Pull requests fermées', v: '1 417' }, { k: 'Cas de test automatiques', v: '≈ 10 100, dans 904 fichiers' }, { k: 'Tâches de fond', v: '41 workers' }, { k: 'Verrouillage du créneau', v: '0,43 s après détection (médiane)' }], src: `${GH} ; médiane publiée sur padelsnipe.com (relevé du 22 oct. 2026)` },
        ],
      },
    ],
  },

  echo: {
    id: 'echo',
    skills: ['Data', 'IA', 'Tech', 'Produit'],
    year: 'AI Week, décembre 2026',
    role: 'Seul, de l’analyse des données au déploiement',
    hero: './shots/echo.webp',
    gallery: [
      { src: './shots/echo/agent.webp', alt: 'L’écran de l’agent : chaque point est un client (noms fictifs)' },
      { src: './shots/echo/bilan.webp', alt: 'Ce que l’agent a proposé, et pourquoi l’équipe a refusé (données de démonstration)', cap: 'Pourquoi un commercial refuse une proposition. Données de démonstration.' },
      { src: './shots/echo/executions.webp', alt: 'Chaque passage de l’agent, avec la décision de l’équipe (données de démonstration)', cap: 'Chaque passage de l’agent, et la réponse de l’équipe. Les noms d’entreprises sont inventés.' },
    ],
    kpis: [
      { v: '0,84', l: 'qualité du score de risque sur 92 clients (0,5 = hasard, 1 = parfait)', src: ECHO },
      { v: '471', l: 'tests automatiques', src: ECHO },
      { v: '59 vs 18 %', l: 'clients qui reviennent, suivis dans HubSpot ou non', src: ECHO },
      { v: '0,5 ct', l: 'coût de l’IA par tâche réussie', src: ECHO },
    ],
    tabs: [
      {
        id: 'data', label: 'Data', intro: 'Avant l’agent, l’analyse : qu’est-ce qui sépare un client qui revient d’un client qui part ? Chaque constat est recalculé en code.',
        charts: [
          { type: 'pair', title: 'Clients qui reviennent selon le suivi HubSpot', unit: '%', a: { label: 'pas suivis', v: 18 }, b: { label: 'suivis', v: 59 }, src: ECHO },
          { type: 'pair', title: 'Selon le montant du premier challenge', unit: '%', a: { label: 'moins de 500 €', v: 48 }, b: { label: '500 € et plus', v: 83 }, src: ECHO },
          { type: 'pair', title: 'Rendez-vous dans les 60 jours après le challenge', unit: '%', a: { label: 'clients partis', v: 6 }, b: { label: 'clients revenus', v: 25 }, src: ECHO },
          { type: 'gauges', title: 'Qualité du score de risque, sur 100', items: [{ label: 'Score à 5 signaux', v: 84 }, { label: 'Hasard', v: 50 }], src: ECHO },
        ],
      },
      {
        id: 'ia', label: 'IA', intro: 'Écho est un agent : il lit les comptes, choisit, prépare un e-mail ou une tâche HubSpot, et un humain valide avant tout envoi. Sa fiabilité est notée par des contrôles écrits en code.',
        charts: [
          { type: 'line', title: 'Réussite sur le jeu de test séparé, passage par passage', unit: '%', max: 100, points: [93, 93, 90, 77, 90, 97, 93, 93, 93, 93, 93].map((y, i) => ({ x: ['v3.1', 'v4', 'v11', 'v12', 'v13', 'v14', 'v15', 'v16', 'v17', 'v18', 'v19'][i], y })), src: ECHO, note: 'La chute à 77 % (v12) est une régression attrapée par le banc avant la mise en ligne.' },
          { type: 'list', title: 'L’agent', items: [{ k: 'Outils de l’agent', v: '9' }, { k: 'Outils du connecteur Claude', v: '31 (Gmail, Agenda, HubSpot…)' }, { k: 'Moments de l’année proposés', v: '10 temps forts × 3 formats' }, { k: 'Tests automatiques', v: '471' }, { k: 'Garde-fou', v: 'aucun envoi sans validation humaine' }], src: ECHO },
        ],
      },
    ],
  },

  smash: {
    id: 'smash',
    skills: ['Game design', 'Tech', 'DA'],
    year: 'depuis septembre 2026',
    role: 'Game design, moteur, DA, animation, son et monétisation',
    hero: './shots/smash.webp',
    gallery: [{ src: './shots/smash-title.webp', alt: 'Écran titre de Padel Snipe Smash' }, { src: './shots/smash.webp', alt: 'Un échange en pixel art, filmé comme à la télé' }],
    kpis: [
      { v: '55 000', l: 'lignes de code du jeu', src: 'Comptage du code JavaScript du jeu, 8 déc. 2026' },
      { v: '60 i/s', l: 'le serveur arbitre chaque point', src: 'Code du serveur de jeu' },
      { v: 'Glicko-2', l: 'classement, saisons de 4 semaines', src: 'Code du jeu et du serveur de jeu' },
    ],
    tabs: [
      {
        id: 'tech', label: 'Tech', intro: 'Un vrai jeu en ligne : la balle et les vitres suivent les règles du padel, le serveur fait foi pour éviter la triche.',
        charts: [
          { type: 'list', title: 'Sous le capot', items: [{ k: 'Rendu', v: 'WebGL et Canvas, pixel art 3D' }, { k: 'Réseau', v: 'le serveur arbitre, 60 fois par seconde' }, { k: 'Modes', v: '1 contre 1 et 2 contre 2, clans, tournois' }, { k: 'Tests du serveur de jeu', v: '169 cas' }, { k: 'Sorties prévues', v: 'Google Play, iOS, Steam' }], src: 'Code du jeu et du serveur de jeu, 8 déc. 2026' },
        ],
      },
      {
        id: 'jeu', label: 'Jeu', intro: 'Le jeu est calé sur le vrai padel : un labo de simulation joue des centaines de points et compare le moteur aux chiffres des pros. Chaque réglage du ressenti est mesuré avant d’être gardé.',
        charts: [
          { type: 'pair', title: 'Contacts dans le tamis dessiné', unit: '%', a: { label: 'avant', v: 59 }, b: { label: 'après la v11', v: 99 }, src: SMASH_DOC, note: 'La pala touche la balle là où on la voit.' },
          { type: 'pair', title: 'Frappes jugées PARFAIT pour un robot précis', unit: '%', a: { label: 'avant', v: 39 }, b: { label: 'timing corrigé', v: 73 }, src: SMASH_DOC },
          { type: 'pair', title: 'Temps pour s’arrêter', unit: 's', a: { label: 'avant', v: 0.97, shown: '0,97' }, b: { label: 'contrôle arcade', v: 0.19, shown: '0,19' }, src: SMASH_DOC, lowerIsBetter: true },
          { type: 'list', title: 'Les cibles du calibrage', items: [{ k: 'Frappes par point', v: '8 à 11, comme chez les pros' }, { k: 'Durée d’un point', v: '13,5 à 15 s' }, { k: 'Points gagnés au service', v: '62 %' }, { k: 'Niveaux', v: 'P25 à PRO, sur les catégories FFT' }], src: 'Journal de développement du jeu, section « Plan », et grille des niveaux tirée des chiffres pros' },
          { type: 'list', title: 'Ce qu’il y a dans le jeu', items: [{ k: 'Coups jouables', v: '20, avec trois boutons' }, { k: 'Terrains', v: '10, de la plage au stade de finale' }, { k: 'Ensembles', v: '20, de 6 pièces chacun' }, { k: 'Musique', v: '13 pistes libres de droits' }, { k: 'Modes', v: 'carrière, tournoi, défi du jour, exhibition' }, { k: 'Langues', v: 'français, anglais, espagnol' }], src: SMASH_DOC },
        ],
      },
    ],
  },

  campus: {
    id: 'campus',
    skills: ['Produit', 'UX/UI', 'IA', 'Tech'],
    year: '2026',
    role: 'Produit, DA, mascotte, code et IA',
    hero: './shots/campus.webp',
    gallery: [
      { src: './shots/campus/accueil.webp', alt: 'L’accueil de Post-it campus' },
      { src: './shots/campus/suivi.webp', alt: 'Le suivi d’un échange, comme un colis, avec Colette' },
      { src: './shots/campus/championnat.webp', alt: 'Le championnat entre campus' },
    ],
    kpis: [
      { v: '40', l: 'annonces annotées à la main pour juger la modération', src: 'Évaluation de la modération de Post-it campus, 1er oct. 2026' },
      { v: '94 %', l: 'bonnes décisions de modération', src: 'Deck Post-it campus' },
      { v: '10 / 10', l: 'arnaques bloquées en test', src: 'Deck Post-it campus' },
    ],
    tabs: [
      {
        id: 'ia', label: 'IA', intro: 'Quatre IA, chacune mesurée contre une méthode simple, et un plafond de coût.',
        charts: [
          { type: 'pair', title: 'Tri « Pour moi » juste', unit: '%', a: { label: 'mots-clés', v: 73 }, b: { label: 'IA', v: 97 }, src: 'Deck Post-it campus' },
          { type: 'list', title: 'Le produit', items: [{ k: 'Catégories', v: '13' }, { k: 'Badges', v: '9' }, { k: 'IA', v: 'lecture du CV, modération, tri, aide à la rédaction' }, { k: 'Public', v: '4 000+ étudiants (ESD et ESP Bordeaux)' }], src: 'Deck Post-it campus' },
        ],
      },
    ],
  },

  rhinov: {
    id: 'rhinov',
    skills: ['Produit', 'Data', 'IA', 'SEO', 'Ads', 'CRM'],
    year: 'depuis 2024, stage puis alternance',
    role: 'Product owner en alternance : cahiers des charges, recette, tracking et data',
    gallery: [
      { src: './shots/rhinov/accueil.webp', alt: 'L’accueil de rhinov.fr, décembre 2026' },
      { src: './shots/rhinov/panier.webp', alt: 'Le tiroir d’options de la fiche produit, en ligne', cap: 'La fiche produit et son tiroir d’options, en ligne.', tel: '0.67 @ 100% 50%' },
      { src: './shots/rhinov/blog.webp', alt: 'Le nouveau blog de rhinov.fr', cap: 'Le nouveau blog, en ligne depuis le 17 décembre 2026.', tel: '1 @ 50% 0%' },
      { src: './shots/rhinov/noel.webp', alt: 'Mon Salon de Noël, avec Maisons du Monde', cap: 'Mon Salon de Noël, pour Maisons du Monde : l’opération que j’ai pilotée, en trois langues, en ligne depuis le 5 novembre 2026.' },
      { src: './shots/rhinov/m-accueil.webp', alt: 'L’accueil sur téléphone', mobile: true },
      { src: './shots/rhinov/m-noel.webp', alt: 'Mon Salon de Noël sur téléphone', mobile: true },
      { src: './shots/rhinov/m-realisations.webp', alt: '« Nos réalisations » sur téléphone', mobile: true },
      { src: './shots/rhinov/coach.webp', alt: 'Le Coach cadeaux de Maisons du Monde : on décrit la personne, l’IA propose des cadeaux', cap: 'Le Coach cadeaux de Maisons du Monde, en ligne depuis le 9 novembre 2026. J’en ai trié les retours avant la sortie.', tel: '1.15 @ 88% 50%' },
    ],
    kpis: [
      { v: '2 109', l: 'anciennes adresses du blog testées avant la mise en ligne, puis après', src: RH_BLOG },
      { v: '127', l: 'tickets de recette sur la refonte du site, 115 validés', src: RH_RECETTE },
      { v: '25 %', l: 'part des visites de l’accueil vers Nos tarifs sous laquelle on retravaille l’accueil', src: RH_KPI },
      { v: '25', l: 'actions décrites dans le plan de marquage GA4 du diagnostic de Noël, en 3 langues', src: RH_NOEL },
      { v: '64 388', l: 'conversations du Compagnon IA analysées', src: 'Inventaire Compagnon IA (Rhinov)' },
    ],
    did: [
      'Cahiers des charges desktop et mobile de l’accueil, de « Notre offre » et de « Nos réalisations » pour le nouveau site',
      'Recette de la refonte (juin 2026) : 127 tickets suivis page par page',
      'Une grille de KPI pour le nouveau site, chaque indicateur avec le seuil qui déclenche une décision',
      'Blog passé de WordPress à Strapi, en ligne le 17 décembre 2026 : 768 articles repris, 2 109 anciennes adresses testées avant et après',
      'Mon Salon de Noël pour Maisons du Monde : pilotage, puis un plan de marquage GA4 de 25 actions en 3 langues',
      'Coach Cadeaux : 32 retours de recette du partenaire triés entre correctifs, vérifications et demandes hors brief',
      'Backlog de l’IA Déco : 12 évolutions classées par gain et par complexité',
      'Analyse des 64 388 conversations du Compagnon IA, benchmark face à 9 IA sur 6 parcours',
    ],
    stack: ['GA4', 'GTM', 'Clarity', 'Search Console', 'Strapi', 'WordPress', 'Figma', 'Redmine', 'Power BI'],
    tabs: [
      {
        id: 'refonte', label: 'Refonte', intro: 'Le nouveau site de Rhinov est en ligne depuis juin 2026. J’en ai écrit les cahiers des charges de l’accueil, de « Notre offre » et de « Nos réalisations », puis tenu la recette jusqu’à la mise en ligne. Pour l’après, une grille de KPI : chaque chiffre suivi dit quoi changer s’il passe sous son seuil.',
        charts: [
          { type: 'rule', title: 'Le KPI clé : part des visites de l’accueil qui vont vers Nos tarifs', unit: '%', zones: [{ upTo: 25, label: 'sous 25 % : l’accueil ne pousse pas vers l’offre, on le retravaille', tone: 'stop' }, { upTo: 100, label: '25 % et plus : l’accueil joue son rôle', tone: 'go' }], src: RH_KPI, compact: true },
          { type: 'bars', title: 'Tickets de recette par page', unit: 'tickets, 127 au total', items: [{ label: 'Accueil', v: 25 }, { label: 'Autres (10 rubriques)', v: 20 }, { label: 'Page réalisation', v: 16 }, { label: 'Notre offre', v: 13 }, { label: 'Nos tarifs', v: 12 }, { label: 'Book light', v: 12 }, { label: 'Pièce', v: 10 }, { label: 'Menu', v: 10 }, { label: 'Transverse', v: 9 }], src: RH_RECETTE, note: '115 tickets validés, 12 encore à faire au dernier relevé.' },
          { type: 'list', title: 'Un KPI, une décision', items: [{ k: 'Clic sur « Démarrer mon projet » (accueil)', v: 'sous 5 % : revoir le texte, la place ou le visuel' }, { k: 'Ajout au panier sur Nos tarifs', v: 'sous 8 % : friction sur le choix ou sur le prix' }, { k: '« Continuer sans option »', v: 'au-dessus de 60 % : options peu attractives' }, { k: 'Paiement lancé après le choix des options', v: 'sous 70 % : on perd des gens à cette étape' }, { k: 'Rebond sur les pages SEO', v: 'au-dessus de 70 % : la page ne répond pas à la recherche' }, { k: 'Nos réalisations vers Nos tarifs', v: 'sous 15 % : la galerie n’amène pas à l’achat' }], src: RH_KPI },
        ],
      },
      {
        id: 'blog', label: 'Blog', intro: 'Le blog quitte WordPress pour Strapi. Avant la mise en ligne, j’ai recetté les articles, fait passer chaque ancienne adresse au test et posé les chiffres de départ qui serviront à juger le nouveau blog, avec le B2C et les pros suivis à part.',
        charts: [
          { type: 'pair', title: 'Réponse du serveur, accueil du blog', unit: 's', a: { label: 'avant correction', v: 4.7, shown: '4,7' }, b: { label: 'après', v: 0.4, shown: '0,4' }, src: RH_BLOG, lowerIsBetter: true },
          { type: 'list', title: 'La migration', items: [{ k: 'Anciennes adresses testées', v: '2 109 (sitemap, WordPress, pages vues dans GA4 sur 90 jours)' }, { k: 'Destination de chacune', v: 'même adresse, redirection 301 ou page gardée sur WordPress' }, { k: 'Articles recettés', v: '98' }, { k: 'Catégories et flux RSS', v: 'repris' }, { k: 'Articles « Pour les pros »', v: '87, proposés sur un blog pro à part' }], src: RH_BLOG + ' ; articles recettés : livrables Rhinov' },
          { type: 'list', title: 'Point de départ GA4, du 24/08 au 23/11/2026', items: [{ k: 'Visites depuis la recherche organique', v: '72 807 B2C, 1 048 pros' }, { k: 'Visites venues d’assistants IA', v: '215' }, { k: 'Temps moyen par visite', v: '79 s B2C (90 s depuis Google), 60 s pros' }, { k: 'Pages vues après une arrivée Google sur un article', v: '1,36 B2C, 1,30 pros' }, { k: 'Événements clés', v: '8 695 B2C, 51 pros' }], src: RH_BLOG },
        ],
      },
      {
        id: 'ia', label: 'IA', intro: 'Rhinov construit des outils d’IA, dont deux pour Maisons du Monde. Sur Mon Salon de Noël, j’ai piloté l’expérience et écrit le plan de marquage de la V2 ; sur le Coach Cadeaux, j’ai trié la recette du partenaire. Les deux sont en production depuis novembre 2026.',
        charts: [
          { type: 'funnel', title: 'Plan de marquage V2 : les étapes du parcours', steps: [{ k: 'affichage_etape', v: 'chaque étape : accueil, collection, photo, e-mail, résultat' }, { k: 'clic_collection', v: '6 collections au choix' }, { k: 'choix_import_photo', v: 'la photo de son salon' }, { k: 'embasement', v: 'l’e-mail laissé ; l’adresse n’est jamais envoyée à GA4' }, { k: 'select_item, add_to_cart', v: 'le tunnel e-commerce, aligné sur le Coach Cadeaux' }, { k: 'clic_partager_*', v: 'partage par lien, WhatsApp ou e-mail' }], src: RH_NOEL },
          { type: 'list', title: 'Le plan V2 en chiffres', items: [{ k: 'Actions décrites', v: '25' }, { k: 'Paramètres GA4 à déclarer', v: '12' }, { k: 'Langues', v: '3 (FR, ES, IT)' }, { k: 'Un seul événement', v: 'diagnostic_deco, filtré par type, réutilisable pour les prochains diagnostics' }, { k: 'Validation du partenaire', v: '23/11/2026' }], src: RH_NOEL },
          { type: 'bars', title: 'Coach Cadeaux : 32 retours de recette triés', unit: 'retours', items: [{ label: 'MVP', v: 26 }, { label: 'À vérifier', v: 5 }, { label: 'Lot 2', v: 1 }], src: RH_COACH, note: 'MVP : bugs, textes et petits réglages. À vérifier : peut venir de l’environnement de recette. Lot 2 : hors brief, à chiffrer.' },
          { type: 'bars', title: 'IA Déco : 12 évolutions classées', unit: 'évolutions par priorité', items: [{ label: 'P1', v: 4 }, { label: 'P2', v: 5 }, { label: 'P3', v: 3 }], src: RH_EVOL, note: 'En P1, la pop-in de l’offre quand on atteint la limite d’usage : gain élevé, complexité faible.' },
        ],
      },
      {
        id: 'data', label: 'Data', intro: 'Lire l’acquisition avec les achats, et les conversations du Compagnon IA avec les ventes.',
        charts: [
          { type: 'pair', title: 'Part du paid', unit: '%', a: { label: 'dans les achats', v: 12 }, b: { label: 'dans le trafic', v: 35 }, src: 'Étude « Insights ads » de Rhinov', note: 'Le paid amène du trafic, beaucoup moins d’achats. Un visiteur récurrent achète 4,8 fois plus.' },
          { type: 'list', title: 'Compagnon IA', items: [{ k: 'Conversations analysées', v: '64 388' }, { k: 'Conversion après une conversation', v: '7,06 %' }, { k: 'Note moyenne', v: '4,17 / 5' }, { k: 'Benchmark', v: '9 IA sur 6 parcours' }], src: 'Inventaire Compagnon IA ; benchmark : livrables Rhinov' },
        ],
      },
    ],
  },

  audit: {
    id: 'audit',
    skills: ['Stratégie', 'UX', 'CRM', 'IA'],
    year: 'depuis novembre 2026',
    role: 'En groupe : audit du site, essais de configurateurs, priorités',
    gallery: [],
    kpis: [
      { v: '83', l: 'configurateurs essayés, des coques aux voitures', src: 'Carnet de bord du groupe et liste des améliorations, 17 déc. 2026' },
      { v: '102', l: 'améliorations listées, à trier par le groupe', src: 'Carnet de bord du groupe et liste des améliorations, 17 déc. 2026' },
    ],
    tabs: [],
  },

  village: {
    id: 'village',
    skills: ['Tech', 'Game design', 'IA'],
    year: 'octobre 2026',
    role: 'Conception, code Java, économie, téléphone en jeu et IA',
    hero: './shots/village/jeu-telephone.webp',
    gallery: [
      { src: './shots/village/jeu-telephone.webp', alt: 'Le téléphone INoiz ouvert dans le jeu, sur le réseau social des villageois' },
      { src: './shots/village/parler.webp', alt: 'Un villageois demande conseil pour un cadeau' },
      { src: './shots/village/compagnons.webp', alt: 'Les compagnons : hérisson, pingouin, lézard, marcassin' },
      { src: './shots/village/telephone-accueil.webp', alt: 'L’écran d’accueil du téléphone INoiz', mobile: true },
      { src: './shots/village/telephone-plan.webp', alt: 'Le plan du village vu du ciel', mobile: true },
      { src: './shots/village/telephone-banque.webp', alt: 'La banque : émeraudes, loyers et patrimoine', mobile: true },
      { src: './shots/village/telephone-gazette.webp', alt: 'La gazette du jour', mobile: true },
    ],
    kpis: [
      { v: '117 820', l: 'lignes de Java, dans 471 fichiers', src: VV_CODE },
      { v: '15', l: 'applis dans le téléphone du jeu', src: 'Notes de conception de Village Vivant, le téléphone INoiz' },
      { v: '10', l: 'caractères qui changent l’humeur et les répliques', src: 'Plan de conception de Village Vivant, partie 1' },
      { v: '282', l: 'plans de bâtiments importés pour les chantiers', src: 'Journal de chantier de Village Vivant' },
    ],
    tabs: [
      {
        id: 'societe', label: 'Société', intro: 'Chaque villageois garde ses échanges et son métier d’origine. Le mod lui ajoute une vie à côté : une fiche, des besoins, une humeur, des liens avec les autres.',
        charts: [
          { type: 'flow', title: 'Ce qui fait l’humeur d’un villageois', nodes: [
            { id: 'evt', label: 'Événements', sub: 'mariage, naissance, cadeau', col: 0, row: 0 },
            { id: 'car', label: 'Caractère', sub: '10 : jovial, timide, farceur…', col: 1, row: 0 },
            { id: 'bes', label: 'Besoins, de 0 à 100', sub: 'faim, sommeil, envie de parler', col: 0, row: 1 },
            { id: 'hum', label: 'Humeur', sub: 'de « Radieux » à « Déprimé »', col: 1, row: 1 },
            { id: 'act', label: 'Ce qu’il fait et dit', sub: 'bulles, journée, dialogues', col: 2, row: 1 },
          ], links: [['bes', 'hum'], ['car', 'hum'], ['evt', 'hum'], ['hum', 'act']], src: 'Plan de conception de Village Vivant, partie 1' },
          { type: 'list', title: 'La fiche d’un villageois', items: [{ k: 'Identité', v: 'prénom et nom français, âge : enfant, adulte, ancien' }, { k: 'Relations', v: 'une affinité de -100 à +100 entre deux villageois' }, { k: 'Couples', v: 'mariage annoncé dans le journal, enfants qui portent le nom' }, { k: 'Calcul', v: 'un vingtième du village mis à jour à chaque tick' }, { k: 'Retrait du mod', v: 'on retrouve des villageois normaux, test automatique' }], src: 'Plan de conception de Village Vivant, « Règle d’or » et partie 1' },
        ],
      },
      {
        id: 'eco', label: 'Économie', intro: 'Une économie qui tourne sans le joueur : des foyers avec une bourse, un marché, des salaires et des loyers. Les marchandises sont de vrais objets, portés à pied d’un coffre à l’autre.',
        charts: [
          { type: 'flow', title: 'Une filière à trois maillons', nodes: [
            { id: 'coupe', label: 'Zone de coupe', sub: 'bûches, portées par un livreur', col: 0, row: 0 },
            { id: 'scie', label: 'Scierie', sub: 'bûches en planches', col: 1, row: 0 },
            { id: 'menu', label: 'Menuiserie', sub: 'planches, livrées à pied', col: 2, row: 0 },
          ], links: [['coupe', 'scie'], ['scie', 'menu']], src: 'Notes sur les filières de Village Vivant et capture d’une chaîne à trois maillons', note: 'Si le trajet échoue, la marchandise retourne au coffre de départ : rien ne se perd.' },
          { type: 'list', title: 'Le calendrier du village', items: [{ k: 'Marché', v: 'mercredi et samedi, de 7 h à 13 h' }, { k: 'Lundi', v: 'salaires publics et loyers' }, { k: 'Dimanche', v: 'repos, fête l’après-midi' }, { k: 'Élections', v: 'tous les 28 jours, réglable' }], src: 'Journal de chantier de Village Vivant, étape 1' },
        ],
      },
      {
        id: 'ia', label: 'IA', intro: 'L’IA est une option. Sans clé, les villageois gardent des centaines de répliques écrites. Avec une clé, Claude écrit leurs pensées, leurs lettres et leurs réponses, sous plafond de dépense.',
        charts: [
          { type: 'list', title: 'Qui parle, et à quel prix', items: [{ k: 'Intentions du jour et lettres', v: 'Claude Haiku' }, { k: 'Le joueur parle à un villageois', v: 'Claude Sonnet, avec sa mémoire' }, { k: 'Plafond', v: '0,50 $ par heure, 3 $ par jour' }, { k: 'Personne en ligne', v: 'aucun appel' }], src: 'Guide d’installation de Village Vivant, partie IA' },
          { type: 'bars', title: 'Coût estimé par mois', unit: '$ par mois, estimation pour 2 joueurs et 3 h de jeu par jour', items: [{ label: 'Petites conversations (Haiku)', v: 0.6 }, { label: 'Parler à un villageois (Sonnet)', v: 12 }], src: 'Guide d’installation de Village Vivant, « Combien ça coûte ? »', note: 'Estimation faite à partir des tarifs publics, pas une facture.' },
        ],
      },
    ],
  },

  nexta: {
    id: 'nexta',
    skills: ['Data', 'Marketing', 'CRM', 'IA'],
    year: 'mai 2026',
    role: 'Seul, livré au DG : audit, plan, CRM, dashboards, IA, pitch',
    hero: './shots/nexta/bureau-pitch.webp',
    gallery: [
      { src: './shots/nexta/bureau-pitch.webp', alt: 'Première page du pitch : ce que dit la donnée après 11 mois' },
      { src: './shots/nexta/fil-rouge.webp', alt: 'Le fil rouge du cockpit : de l’audit à la décision', cap: 'Le fil du cockpit : un indicateur qui passe au rouge déclenche une action.' },
    ],
    kpis: [
      { v: '4 min', l: 'de lecture, le lundi', src: 'Présentation de Nexta' },
      { v: '12', l: 'recommandations, chacune liée à un indicateur', src: NX },
      { v: '13', l: 'pages dans le cockpit', src: 'Pages du cockpit de Nexta' },
      { v: '20 €', l: 'par mois pour tout faire tourner', src: 'Présentation technique de Nexta' },
    ],
    tabs: [
      {
        id: 'audit', label: 'Audit', intro: 'Les plateformes publicitaires s’attribuent des ventes que la caisse ne voit pas. La caisse Shopify sert donc de source de vérité, et chaque autre chiffre se recoupe avec elle.',
        charts: [
          { type: 'bars', title: 'Les 27 sources, par origine', unit: 'sources', items: [{ label: 'Shopify : commandes, analytics, CRM', v: 9 }, { label: 'GA4 et Looker Studio', v: 8 }, { label: 'Meta Ads', v: 6 }, { label: 'Brief et pitch de la marque', v: 2 }, { label: 'Google Ads', v: 1 }, { label: 'Enquête client', v: 1 }], src: 'Inventaire des sources de Nexta, regroupé par plateforme' },
          { type: 'list', title: 'La méthode', items: [{ k: 'Source de vérité', v: 'la caisse Shopify' }, { k: 'Recoupement', v: 'chaque chiffre de plateforme face à GA4 et aux commandes' }, { k: 'Sortie', v: '12 recommandations, chacune liée à un indicateur' }, { k: 'Règle santé', v: 'aucune promesse de soin dans les textes' }], src: 'Présentation de Nexta (conformité) et description de la chaîne de traitement' },
        ],
      },
      {
        id: 'plan', label: 'Plan', intro: 'Un plan sur 90 jours en trois temps : couper ce qui ne rapporte pas, reconstruire sur ce qui marche, puis tester. Chaque action pointe vers un indicateur et une machine.',
        charts: [
          { type: 'bars', title: 'Actions du plan, par phase', unit: 'actions', items: [{ label: 'J0 à J30 : stopper les fuites', v: 12 }, { label: 'J31 à J60 : reconstruire', v: 7 }, { label: 'J61 à J90 : industrialiser, tester', v: 9 }], src: 'Feuille de route de Nexta' },
          { type: 'funnel', title: 'Le fil rouge du cockpit', steps: [{ k: 'Audit', v: '27 sources' }, { k: 'Constats', v: '3, chiffrés' }, { k: 'Recommandations', v: '12, classées par impact' }, { k: 'Indicateurs', v: 'réunis sur une page' }, { k: 'Machines IA', v: 'SEO, B2B, Data' }, { k: 'Décision', v: 'le digest du lundi relance la boucle' }], src: 'Cockpit Nexta, page Roadmap' },
        ],
      },
      {
        id: 'ia', label: 'IA', intro: 'Un clic dans le cockpit lance une routine Claude. Elle lit la tâche, charge le bon Skill et la mémoire de la marque, puis rend un fichier prêt à lire.',
        charts: [
          { type: 'flow', title: 'Du clic à la décision', nodes: [
            { id: 'ck', label: 'Cockpit', sub: 'un clic sur une action', col: 0, row: 0 },
            { id: 'fn', label: 'Fonction Vercel', sub: 'écrit la tâche dans GitHub', col: 1, row: 0 },
            { id: 'rt', label: 'Routine Claude', sub: 'lit la file d’attente', col: 2, row: 0 },
            { id: 'sk', label: 'Skill versionné', sub: 'prompt et mémoire de marque', col: 0, row: 1 },
            { id: 'out', label: 'Sortie', sub: 'un fichier commité', col: 1, row: 1 },
            { id: 'dg', label: 'Le DG', sub: 'reçoit une synthèse à lire', col: 2, row: 1 },
          ], links: [['ck', 'fn'], ['fn', 'rt'], ['rt', 'sk'], ['sk', 'out'], ['out', 'dg']], src: 'Consignes de travail de Claude pour Nexta, la chaîne de bout en bout' },
          { type: 'bars', title: 'Skills par machine', unit: 'Skills', items: [{ label: 'Data Analyst', v: 6 }, { label: 'SEO', v: 3 }, { label: 'B2B praticiens', v: 3 }], src: 'Consignes des routines et liste des Skills de Nexta' },
          { type: 'list', title: 'Ce que ça coûte', items: [{ k: 'Abonnement', v: 'Claude Pro, 20 € par mois' }, { k: 'Clé d’API payante', v: 'aucune' }, { k: 'Dépendances', v: 'aucune : HTML, CSS, JS' }, { k: 'Pages du cockpit', v: '13' }, { k: 'Lecture', v: '4 minutes le lundi' }], src: 'Présentation de Nexta et pages du cockpit' },
        ],
      },
    ],
  },

  oae: {
    id: 'oae',
    skills: ['UX/UI', 'Tech', 'Marketing'],
    year: '2026',
    role: 'UX/UI et prototypes codés',
    hero: './shots/oae/bureau-landing.webp',
    gallery: [
      { src: './shots/oae/bureau-landing.webp', alt: 'La page de la campagne « Apprendre à s’accorder »', tel: '0.91 @ 50% 0%' },
      { src: './shots/oae/bureau-jauge.webp', alt: 'La jauge de don : le palier de 600 € coûte 204 € après réduction' },
      { src: './shots/oae/bureau-menu.webp', alt: 'Le menu refait, rubrique « Nous soutenir » ouverte' },
      { src: './shots/oae/mobile-landing.webp', alt: 'La campagne sur téléphone', mobile: true },
      { src: './shots/oae/mobile-don.webp', alt: 'Le don sur téléphone', mobile: true },
    ],
    kpis: [
      { v: '6', l: 'paliers de don, de 30 € à 1 500 €', src: OAE_J },
      { v: '34 €', l: 'coût réel d’un don de 100 €, après 66 % de réduction', src: OAE_J },
      { v: '6', l: 'instruments qui entrent un à un dans la musique', src: OAE_J },
      { v: '5', l: 'étapes du parcours d’un élève, du CE2 au CM2', src: OAE_L },
    ],
    tabs: [
      {
        id: 'don', label: 'Don', intro: 'Le don se décide sur le coût réel et sur ce qu’il finance. La jauge affiche les deux, et fait entendre la différence : plus le palier monte, plus l’orchestre est complet.',
        charts: [
          { type: 'bars', title: 'Ce que coûte vraiment chaque palier', unit: '€ après réduction d’impôt de 66 %', items: [{ label: '30 € · un tambourin', v: 10.2 }, { label: '50 € · petites percussions', v: 17 }, { label: '100 € · un ukulélé', v: 34 }, { label: '500 € · une trompette', v: 170 }, { label: '600 € · un violon', v: 204 }, { label: '1 500 € · un violoncelle', v: 510 }], src: OAE_J },
          { type: 'list', title: 'La jauge qui joue', items: [{ k: 'Principe', v: 'chaque palier ajoute un instrument' }, { k: 'Les 6 couches', v: 'percussions, petites percussions, cordes, cuivres, violon ou flûte, violoncelle' }, { k: 'Le son', v: 'généré dans le navigateur, sans fichier audio' }, { k: 'Montant libre', v: 'coût après réduction calculé en direct' }], src: OAE_J },
        ],
      },
      {
        id: 'parcours', label: 'Parcours', intro: 'Donner pour quoi ? La landing raconte le parcours d’un enfant sur trois ans, puis montre ce que chaque don ouvre. Le menu met la campagne et le don toujours à portée.',
        charts: [
          { type: 'funnel', title: 'L’aventure d’un élève, sur trois ans', steps: [{ k: 'CE2', v: 'découverte de l’instrument' }, { k: 'CE2', v: 'premiers sons' }, { k: 'CM1', v: 'premier concert, devant les parents' }, { k: 'CM1', v: 'perfectionnement, en groupe' }, { k: 'CM2', v: 'grand concert final' }], src: OAE_L },
          { type: 'list', title: 'Le menu', items: [{ k: 'Rubriques', v: '5' }, { k: 'Nous soutenir', v: 'la campagne en premier' }, { k: 'Faire un don', v: 'bouton toujours visible' }], src: 'Prototype du menu d’Orchestre à l’École' },
        ],
      },
      {
        id: 'campagne', label: 'Campagne', intro: 'Au-delà du site, des moments pour voir et entendre l’effet d’un don. Six activations, de la place publique au concert réservé aux donateurs.',
        charts: [
          { type: 'list', title: 'Les six activations', items: [{ k: 'Orchestre participatif', v: 'à chaque don, un pupitre s’accorde' }, { k: 'Village des Accords', v: 'mini-concerts et stands' }, { k: 'Concert des Bienfaiteurs', v: 'pour les donateurs mensuels' }, { k: 'À vous de donner le tempo', v: 'bornes dans l’espace public' }, { k: 'Le Petit Concert', v: 'une borne d’écoute, un mot pour les élèves' }, { k: 'L’Instrument collectif', v: 'une affiche faite de photos d’enfants' }], src: OAE_L },
        ],
      },
    ],
  },
}
