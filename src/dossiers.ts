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
  | { type: 'rule'; title: string; zones: { upTo: number; label: string; tone: 'go' | 'mid' | 'stop' }[]; unit: string; src: string; note?: string }

export type Tab = { id: string; label: string; intro: string; charts: Chart[] }

export type Dossier = {
  id: string
  skills: string[] // compétences montrées, affichées en puces
  year: string
  role: string
  hero?: string // grande capture plein écran
  gallery: { src: string; alt: string; mobile?: boolean }[]
  kpis: Kpi[]
  tabs: Tab[]
}

const GSC = 'Google Search Console, 28 jours glissants, relevés du 03/06 et du 02/11/2026 (repo padel-snipe, docs/seo/SEO_STRATEGY.md)'
const BRAVE = 'Relevé hebdomadaire automatique, Brave Search sur 12 puis 18 requêtes commerciales (repo padel-snipe, AI_MENTIONS_LOG.md)'
const LH = 'Lighthouse 12, padelsnipe.com/fr, mesuré le 08/12/2026'
const GH = 'API GitHub et comptage dans le code, 08/12/2026'
const ECHO = 'Table des chiffres d’Écho, repo ia-week-biped, docs/CHIFFRES.md (03/12/2026)'

const brave = [
  ['2026-05-07', 0, 12], ['2026-05-11', 0, 12], ['2026-05-18', 0, 12], ['2026-05-25', 1, 12], ['2026-06-01', 4, 12], ['2026-06-08', 4, 12],
  ['2026-06-15', 2, 12], ['2026-06-29', 7, 12], ['2026-07-20', 8, 12], ['2026-07-27', 10, 12], ['2026-08-03', 10, 18], ['2026-08-17', 9, 18],
  ['2026-08-24', 9, 18], ['2026-08-31', 10, 18], ['2026-09-07', 12, 18], ['2026-09-14', 12, 18], ['2026-09-21', 12, 18], ['2026-09-28', 13, 18],
  ['2026-10-05', 14, 18], ['2026-10-12', 14, 18], ['2026-10-19', 14, 18], ['2026-10-26', 14, 18], ['2026-11-02', 14, 18], ['2026-11-09', 14, 18],
  ['2026-11-16', 14, 18], ['2026-11-23', 16, 18], ['2026-11-30', 16, 18], ['2026-12-07', 16, 18],
] as const

export const DOSSIERS: Record<string, Dossier> = {
  snipe: {
    id: 'snipe',
    skills: ['SEO', 'GEO', 'Ads', 'Tech', 'Produit'],
    year: 'depuis mars 2026',
    role: 'Fondateur, seul : produit, code, SEO, growth et marque',
    hero: './shots/snipe/bureau-00.webp',
    gallery: [
      { src: './shots/snipe/bureau-00.webp', alt: 'Accueil de padelsnipe.com : réserve tes terrains automatiquement' },
      { src: './shots/snipe/bureau-03.webp', alt: 'Comment ça marche : tu choisis, on réserve à l’ouverture, tu joues' },
      { src: './shots/snipe/bureau-05.webp', alt: 'Les offres Gratuit, Pro et Elite' },
      { src: './shots/snipe/bureau-04.webp', alt: 'Compatible Playtomic, Playbypoint et Anybuddy' },
      { src: './shots/snipe/bureau-06.webp', alt: 'Guides du blog pour réserver plus vite' },
      { src: './shots/snipe/mobile-00.webp', alt: 'Accueil sur mobile', mobile: true },
      { src: './shots/snipe/mobile-06.webp', alt: 'L’horloge d’ouverture sur mobile', mobile: true },
      { src: './shots/snipe/mobile-10.webp', alt: 'Offres sur mobile', mobile: true },
    ],
    kpis: [
      { v: '×11', l: 'impressions Google en 5 mois (604 → 6 898 sur 28 jours)', src: GSC },
      { v: '16 / 18', l: 'requêtes commerciales où le site sort dans Brave Search (0 / 12 en mai)', src: BRAVE },
      { v: '100', l: 'score SEO Lighthouse, bureau et mobile', src: LH },
      { v: '2 992', l: 'commits depuis mars 2026, seul', src: GH },
    ],
    tabs: [
      {
        id: 'seo', label: 'SEO', intro: 'Un blog en 4 langues et des pages ville, pilotés avec la Search Console. Le frein mesuré est l’autorité du domaine, pas l’architecture : la stratégie suit cette mesure.',
        charts: [
          { type: 'pair', title: 'Impressions Google, 28 jours', unit: '', a: { label: 'juin 2026', v: 604, shown: '604' }, b: { label: 'nov. 2026', v: 6898, shown: '6 898' }, src: GSC },
          { type: 'pair', title: 'Position moyenne', unit: '', a: { label: 'juin', v: 36.9, shown: '36,9' }, b: { label: 'nov.', v: 24.9, shown: '24,9' }, src: GSC, lowerIsBetter: true },
          { type: 'pair', title: 'Domaines qui font un lien', unit: '', a: { label: 'juil.', v: 17, shown: '17' }, b: { label: 'nov.', v: 33, shown: '33' }, src: 'SEObserver, 01/07 et 03/11/2026', note: 'dont un lien du Corriere della Sera (27/10)' },
          { type: 'bars', title: 'Articles publiés par langue', unit: 'articles', items: [{ label: 'Anglais', v: 30 }, { label: 'Français', v: 26 }, { label: 'Espagnol', v: 17 }, { label: 'Italien', v: 8 }], src: 'Comptage des fichiers MDX du blog, repo padel-snipe, 08/12/2026', note: '81 articles ; site en 5 langues (allemand compris)' },
          { type: 'list', title: 'Requêtes où le site est en tête', items: [{ k: '« padel snipe »', v: 'position 1,2 · 86 % de clics' }, { k: '« playtomic bot »', v: 'position 1,6' }, { k: '« padelsnipe »', v: 'position 1,9' }, { k: 'article « padel court booking bot »', v: '875 impressions · 60 clics' }], src: 'Search Console, 28 jours au 02/11/2026 (GSC_SNAPSHOT.md)' },
          { type: 'gauges', title: 'Lighthouse sur bureau', items: [{ label: 'SEO', v: 100 }, { label: 'Accessibilité', v: 96 }, { label: 'Bonnes pratiques', v: 96 }, { label: 'Performance', v: 91 }], src: LH, note: 'Sur mobile : SEO 100, accessibilité 100, performance 54 (réseau 4G simulé)' },
        ],
      },
      {
        id: 'geo', label: 'GEO', intro: 'Être cité par les moteurs IA (ChatGPT, Perplexity, Claude) autant que par Google : fichiers lisibles par les IA, données structurées, jeu de données ouvert, et un relevé chaque semaine.',
        charts: [
          { type: 'line', title: 'Présence dans Brave Search, en % des requêtes suivies', unit: '%', max: 100, points: brave.map(([x, n, of]) => ({ x, y: Math.round((n / of) * 100), label: `${n} / ${of}` })), src: BRAVE, note: 'Brave sert de témoin pour les moteurs IA qui s’appuient sur lui. Le panel passe de 12 à 18 requêtes le 03/08.' },
          { type: 'list', title: 'Ce que lisent les IA', items: [{ k: 'llms.txt et llms-full.txt', v: 'tout le contenu éditorial en markdown' }, { k: 'robots.txt', v: '21 robots d’IA autorisés nommément (GPTBot, ClaudeBot, PerplexityBot…)' }, { k: 'Données structurées', v: 'SoftwareApplication, FAQPage (19 questions), Offer, Organization' }, { k: 'Jeu de données ouvert', v: '7 400+ clubs, 44 pays, licence CC-BY' }], src: 'padelsnipe.com, robots.txt, llms.txt et code de la page d’accueil, relevés le 08/12/2026' },
        ],
      },
      {
        id: 'ads', label: 'Ads', intro: 'Les pubs Meta sont prêtes à partir. Ce qui est montré ici est le dispositif (mesure et règle de décision), pas un résultat : aucune campagne n’a encore assez tourné pour en publier un.',
        charts: [
          { type: 'funnel', title: 'Plan de marquage branché', steps: [{ k: 'PageView', v: 'chaque page, après consentement' }, { k: 'Lead', v: 'inscription à la newsletter' }, { k: 'CompleteRegistration', v: 'création de compte' }, { k: 'InitiateCheckout', v: 'clic sur Passer Pro ou Elite' }, { k: 'Purchase', v: 'retour de Stripe, valeur réelle' }], src: 'Guide de lancement Meta du 20/09/2026 (docs/growth/ADS_LAUNCH_2026-09.md)', note: 'Pixel chargé seulement après accord cookies ; UTM lus par GA4' },
          { type: 'rule', title: 'Règle de décision sur le coût d’acquisition', unit: '€', zones: [{ upTo: 25, label: 'sous 25 € : on double et on ouvre une ville', tone: 'go' }, { upTo: 35, label: '25 à 35 € : on change un seul élément', tone: 'mid' }, { upTo: 50, label: 'au-dessus de 35 € : on coupe', tone: 'stop' }], src: 'Même guide, section 6', note: 'Valeur d’un abonné Fondateur : 7 € par mois' },
        ],
      },
      {
        id: 'tech', label: 'Tech', intro: 'Un monorepo Turborepo : le site Next.js, un worker temps réel qui tire à la seconde d’ouverture, trois connecteurs de plateformes et un serveur de jeu.',
        charts: [
          { type: 'flow', title: 'Architecture', nodes: [
            { id: 'web', label: 'Site et app', sub: 'Next.js · Vercel · Capacitor', col: 0, row: 0 },
            { id: 'db', label: 'Base', sub: 'Supabase · 219 migrations', col: 1, row: 0 },
            { id: 'pay', label: 'Paiement', sub: 'Stripe', col: 0, row: 1 },
            { id: 'worker', label: 'Worker', sub: 'BullMQ · Redis · Railway · 41 tâches', col: 1, row: 1 },
            { id: 'plat', label: 'Plateformes', sub: 'Playtomic · Anybuddy · Playbypoint', col: 2, row: 1 },
          ], links: [['web', 'db'], ['web', 'pay'], ['db', 'worker'], ['worker', 'plat']], src: 'Repo padel-snipe (apps/, packages/, supabase/migrations), 08/12/2026' },
          { type: 'list', title: 'Le code en chiffres', items: [{ k: 'Commits', v: '2 992' }, { k: 'Pull requests fermées', v: '1 417' }, { k: 'Cas de test automatiques', v: '≈ 10 100, dans 904 fichiers' }, { k: 'Tâches de fond', v: '41 workers' }, { k: 'Verrouillage du créneau', v: '0,43 s après détection (médiane)' }], src: `${GH} ; médiane publiée dans llms.txt (relevé du 22/10/2026)` },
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
    gallery: [{ src: './shots/echo.webp', alt: 'Écho, l’agent de fidélisation de Biped', mobile: true }],
    kpis: [
      { v: '0,84', l: 'AUC du score de risque, sur 92 clients jugés (0,5 = hasard)', src: ECHO },
      { v: '93 %', l: 'cas réussis sur un jeu de test séparé (28 sur 30)', src: ECHO },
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
          { type: 'gauges', title: 'Qualité du score de risque (AUC × 100)', items: [{ label: 'Score à 5 signaux', v: 84 }, { label: 'Hasard', v: 50 }], src: ECHO },
        ],
      },
      {
        id: 'ia', label: 'IA', intro: 'Un agent, pas un chatbot : il lit les comptes, choisit, prépare un e-mail ou une tâche HubSpot, et un humain valide avant tout envoi. Sa fiabilité est notée par des contrôles écrits en code.',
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
    year: '2026',
    role: 'Game design, moteur, DA, son et monétisation',
    hero: './shots/smash.webp',
    gallery: [{ src: './shots/smash-title.webp', alt: 'Écran titre de Padel Snipe Smash' }, { src: './shots/smash.webp', alt: 'Un échange en pixel art, filmé comme à la télé' }],
    kpis: [
      { v: '55 000', l: 'lignes de code du jeu', src: 'Comptage des fichiers JS du jeu, repo padel-snipe, 08/12/2026' },
      { v: '60 i/s', l: 'moteur serveur autoritaire', src: 'Repo padel-snipe, apps/game-server' },
      { v: 'Glicko-2', l: 'classement, saisons de 4 semaines', src: 'Repo padel-snipe' },
    ],
    tabs: [
      {
        id: 'tech', label: 'Tech', intro: 'Un vrai jeu en ligne : la balle et les vitres suivent les règles du padel, le serveur fait foi pour éviter la triche.',
        charts: [
          { type: 'list', title: 'Sous le capot', items: [{ k: 'Rendu', v: 'WebGL et Canvas, pixel art 3D' }, { k: 'Réseau', v: 'WebSocket, serveur autoritaire à 60 i/s' }, { k: 'Modes', v: '1 contre 1 et 2 contre 2, clans, tournois' }, { k: 'Tests du serveur de jeu', v: '169 cas' }, { k: 'Sorties prévues', v: 'Google Play, iOS, Steam' }], src: 'Repo padel-snipe (apps/web/public/jeu, apps/game-server), 08/12/2026' },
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
    gallery: [{ src: './shots/campus.webp', alt: 'Post-it campus sur mobile', mobile: true }],
    kpis: [
      { v: '97 %', l: 'tri « Pour moi » juste (73 % par mots-clés)', src: 'Deck Post-it campus, repo entraide-campus' },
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
    skills: ['Data', 'CRM', 'Ads', 'Produit'],
    year: 'depuis 2024, en alternance',
    role: 'Alternant produit, marketing et CRM',
    gallery: [],
    kpis: [
      { v: '64 388', l: 'conversations du Compagnon IA analysées', src: 'Inventaire Compagnon IA (Rhinov)' },
      { v: '7,06 %', l: 'conversion après une conversation', src: 'Inventaire Compagnon IA' },
      { v: '×4,8', l: 'un visiteur récurrent achète plus', src: 'Insights ads (Rhinov)' },
    ],
    tabs: [
      {
        id: 'ads', label: 'Ads', intro: 'Lire l’acquisition avec les achats, pas seulement avec le trafic.',
        charts: [
          { type: 'pair', title: 'Part du paid', unit: '%', a: { label: 'dans les achats', v: 12 }, b: { label: 'dans le trafic', v: 35 }, src: 'Insights ads (Rhinov)', note: 'Le paid amène du trafic, beaucoup moins d’achats.' },
          { type: 'list', title: 'Missions', items: [{ k: 'Benchmark', v: '9 IA sur 6 parcours' }, { k: 'Migration du blog', v: 'WordPress vers Strapi, 98 articles recettés' }, { k: 'Note du Compagnon IA', v: '4,17 / 5' }], src: 'Livrables Rhinov' },
        ],
      },
    ],
  },

  audit: {
    id: 'audit',
    skills: ['Stratégie', 'UX', 'CRM', 'IA'],
    year: 'novembre 2026',
    role: 'Audit, notation, feuille de route et KPI',
    gallery: [],
    kpis: [
      { v: '15 000', l: 'commandes par mois', src: 'Audit MaCoque (nov. 2026)' },
      { v: '8', l: 'axes notés, du tunnel d’achat au SAV', src: 'Audit MaCoque' },
      { v: '6', l: 'constats, 1 recommandation', src: 'Audit MaCoque' },
    ],
    tabs: [],
  },
}
