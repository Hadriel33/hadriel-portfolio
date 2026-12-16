// Tout le contenu du site est ici : modifier ce fichier suffit.
// Chiffres tirés des livrables (decks, dossiers, artifacts) : voir docs/SOURCES.md

export const PERSON = {
  name: 'Hadriel Dié',
  first: 'Hadriel',
  last: 'Dié',
  role: 'Data · UX/UI · Tech · Marketing · IA',
  city: 'Bordeaux',
  pitch: 'Du produit au code, de la donnée à l’IA : je fais toute la chaîne, sans sous-traiter.',
  github: 'https://github.com/Hadriel33',
}

// Les couches de l'omamori (hero). La première est la face avant.
export const LAYERS = [
  { id: 'face', label: 'Hadriel Dié', stat: 'un profil, six couches', color: '#efe6d2', accent: '#efe6d2' },
  { id: 'data', label: 'Data', stat: 'score de risque Écho · AUC 0,84', color: '#2a2f8f', accent: '#6edaff' },
  { id: 'ux', label: 'UX / UI', stat: 'titre Concepteur Designer UI', color: '#f3d6dc', accent: '#d7141a' },
  { id: 'tech', label: 'Tech', stat: 'Next.js · Supabase · Three.js', color: '#1f6b4a', accent: '#d9ef3a' },
  { id: 'marketing', label: 'Marketing', stat: 'M2 Data Marketing · ESD Bordeaux', color: '#f0c24a', accent: '#471ec6' },
  { id: 'sport', label: 'Sport', stat: 'padel · padelsnipe.com', color: '#013bda', accent: '#ffffff' },
  { id: 'gaming', label: 'Gaming', stat: 'Padel Snipe Smash · WebGL', color: '#e43b44', accent: '#fff200' },
]

export type Project = {
  id: string
  title: string
  kind: string
  pitch: string
  role: string
  did: string[]
  stack: string[]
  figures: { v: string; l: string }[]
  // la ligne de la carte de la matrice (src/matrix.ts), sous le titre : le fait le plus fort du projet, repris
  // de figures, de pitch ou de dossiers.ts (moins de 60 signes). Les chiffres détaillés vont dans la page.
  line: string
  link?: { href: string; label: string }
  bg: string
  ink: string
  accent: string
  visual: 'echo' | 'campus' | 'snipe' | 'smash' | 'rhinov' | 'audit' | 'village' | 'nexta' | 'oae'
  shot?: string
  wide?: boolean
}

export const PROJECTS: Project[] = [
  {
    id: 'echo',
   
    title: 'Écho pour Biped',
    kind: 'Agent IA de fidélisation · AI Week ESD',
    pitch: 'Le prochain challenge de chaque client, prêt avant que son budget parte ailleurs. L’agent prépare, le commercial valide.',
    role: 'Seul, de la stratégie au déploiement, pour Biped (challenges sportifs en entreprise).',
    did: [
      'Score de risque de 0 à 100 sur 5 signaux, plus un indice d’opportunité',
      'Récap chaque lundi à 7 h sur Slack ou par e-mail, brouillons validés par un humain',
      '10 temps forts de l’année (QVCT, Octobre Rose, Movember…) pour caler la relance',
      'Connecteur Claude avec 31 outils : Gmail, Google Agenda, HubSpot',
    ],
    stack: ['Next.js', 'TypeScript', 'Supabase', 'Claude Haiku', 'Vercel', 'HubSpot'],
    figures: [
      { v: '0,84', l: 'AUC du score de risque' },
      { v: '93 %', l: 'réponses justes sur un jeu de test séparé (28 sur 30)' },
      { v: '59 vs 18 %', l: 'retour client, suivi ou non' },
    ],
    line: '93 % de cas réussis sur un jeu de test séparé',
    link: { href: 'https://snipe-biped.vercel.app', label: 'snipe-biped.vercel.app' },
    bg: '#471ec6', ink: '#f7f5fc', accent: '#d9ef3a', visual: 'echo', shot: './shots/echo.webp',
  },
  {
    id: 'campus',
   
    title: 'Post-it campus',
    kind: 'Appel d’offres ESD & ESP Bordeaux · 4 000+ étudiants',
    pitch: 'Trouver de l’aide sur le campus, et avoir envie d’y revenir.',
    role: 'Produit, DA, mascotte, code et IA : toute la chaîne.',
    did: [
      'Post-its « je propose / je cherche » sur 13 catégories, messages et salons',
      'Suivi de l’entraide jusqu’au « Bien reçu », points, 9 badges, classement des classes',
      '4 IA : lecture du CV, modération, tri « Pour moi », aide à la rédaction',
      'Mascotte Colette, espace admin, plafond de coût des IA',
    ],
    stack: ['Next.js', 'Supabase', 'Claude', 'Vercel'],
    figures: [
      { v: '97 %', l: 'tri « Pour moi » juste (73 % par mots-clés)' },
      { v: '94 %', l: 'de bonnes décisions de modération' },
      { v: '10 / 10', l: 'arnaques bloquées en test' },
    ],
    line: 'Tri « Pour moi » juste à 97 % (73 % par mots-clés)',
    link: { href: 'https://entraide-campus.vercel.app', label: 'entraide-campus.vercel.app' },
    bg: '#f3e54a', ink: '#111111', accent: '#d7141a', visual: 'campus', shot: './shots/campus.webp',
  },
  {
    id: 'snipe',
   
    title: 'Padel Snipe',
    kind: 'SaaS perso · en production',
    pitch: 'Le premier sur le créneau, à la seconde où il s’ouvre. Un bot qui réserve les terrains de padel à ta place.',
    role: 'Fondateur : produit, code, growth et marque.',
    did: [
      'Connecteurs Playtomic, Anybuddy et Playbypoint, règles d’ouverture de 60 clubs',
      'Worker temps réel (BullMQ, Redis), offres Free / Pro / Elite avec Stripe',
      'E-mails de cycle de vie, dont une relance J+7 pour les inscrits qui n’arment aucun créneau',
      'Site en 5 langues, 81 articles SEO, stratégie Instagram « L’heure H »',
    ],
    stack: ['Next.js', 'Supabase', 'BullMQ', 'Railway', 'Stripe', 'Capacitor'],
    figures: [
      { v: '~190', l: 'comptes créés' },
      { v: '5', l: 'langues' },
      { v: '81', l: 'articles SEO' },
    ],
    line: '×11 impressions Google en 5 mois',
    link: { href: 'https://padelsnipe.com', label: 'padelsnipe.com' },
    bg: '#0e1130', ink: '#f5f0e8', accent: '#6edaff', visual: 'snipe', shot: './shots/snipe.webp',
  },
  {
    id: 'smash',
   
    title: 'Padel Snipe Smash',
    kind: 'Jeu vidéo · pixel art 3D',
    pitch: 'Un jeu de padel en pixel art, filmé comme à la télé. Aucun jeu de padel en pixel art n’existait.',
    role: 'Game design, moteur, DA, animation, son et monétisation.',
    did: [
      'Physique de balle, rebonds sur les vitres, règles officielles du padel',
      'Serveur temps réel autoritaire : moteur à 60 i/s, classement Glicko-2, 1v1 et 2v2',
      'Saisons classées de 4 semaines, clans, tournois, boutique, anti-triche',
      'Jeu de jambes, plongeon, célébrations, skins, mix sonore',
      'Sorties prévues : Google Play, iOS, Steam',
    ],
    stack: ['WebGL', 'Canvas', 'WebSocket', 'PWA', 'Stripe'],
    figures: [
      { v: '55 000', l: 'lignes de code du jeu' },
      { v: '60 i/s', l: 'moteur serveur' },
      { v: 'Glicko-2', l: 'classement' },
    ],
    line: '55 000 lignes de code, moteur serveur à 60 i/s',
    bg: '#0b1430', ink: '#fdfcf6', accent: '#fff200', visual: 'smash', shot: './shots/smash.webp', wide: true,
  },
  {
    id: 'rhinov',
   
    title: 'Rhinov',
    kind: 'Alternance · product owner, data et tracking',
    pitch: 'Déco d’intérieur en ligne, partenaire de Maisons du Monde. En alternance aux côtés du Product Owner, j’écris les cahiers des charges et je tiens la recette jusqu’à la mise en ligne.',
    role: 'Product owner en alternance : cahiers des charges, recette, tracking et data.',
    did: [
      'Analyse des 64 388 conversations du Compagnon IA',
      'Benchmark face à 9 IA sur 6 parcours, insights pour les campagnes',
      'Recette de la migration du blog WordPress vers Strapi (98 articles)',
      'Parrainage, parcours B2B, fiche produit, formulaires co-brandés',
    ],
    stack: ['Figma', 'Power BI', 'GA4', 'GTM', 'Strapi', 'WordPress'],
    figures: [
      { v: '64 388', l: 'conversations analysées' },
      { v: '7,06 %', l: 'conversion du Compagnon IA' },
      { v: '×4,8', l: 'un visiteur récurrent achète plus' },
    ],
    line: 'Refonte du site : 127 tickets de recette suivis',
    bg: '#e9e3d6', ink: '#1b1a17', accent: '#c4472d', visual: 'rhinov',
  },
  {
    id: 'audit',
   
    title: 'Audit MaCoque',
    kind: 'Transformation digitale · ESD',
    pitch: 'Un e-commerçant de coques à 15 000 commandes par mois : 6 constats, 8 axes notés, une recommandation.',
    role: 'Audit, notation, feuille de route et KPI.',
    did: [
      'Audit sur 8 axes, du tunnel d’achat au SAV',
      'Recommandation « Promesse tenue » : post-achat et SAV augmentés par l’IA',
      'KPI de suivi pour chaque action',
    ],
    stack: ['Audit', 'UX', 'CRM', 'IA'],
    figures: [
      { v: '15 000', l: 'commandes par mois' },
      { v: '8', l: 'axes notés' },
      { v: '6', l: 'constats' },
    ],
    line: '8 axes notés, du tunnel d’achat au SAV',
    bg: '#d9dde6', ink: '#14161c', accent: '#2a2f8f', visual: 'audit',
  },
  {
    id: 'village',
    title: 'Village Vivant',
    kind: 'Mod Minecraft · NeoForge, en Java',
    pitch: 'Des villageois qui ont un nom, une humeur, des amis et un métier. Ils se marient, commercent et parlent grâce à Claude. Au départ, un cadeau d’anniversaire.',
    role: 'Conception, code Java, économie, téléphone en jeu et IA.',
    did: [
      'Une fiche par villageois : âge, caractère parmi 10, humeur, besoins, relations de -100 à +100',
      'Une économie qui tourne seule : marché, banque, loyers, ateliers, livreurs qui portent la marchandise',
      'INoiz, un téléphone en pixel art avec 15 applis : messages, gazette, plan, banque',
      'Dialogues par Claude, en option, avec un plafond de dépense et des répliques écrites quand l’IA est coupée',
      'Le mod ne remplace rien : on le retire, on retrouve des villageois normaux, et un test le vérifie',
    ],
    stack: ['Java', 'NeoForge', 'Minecraft 26.2', 'API Claude', 'GameTest'],
    figures: [
      { v: '117 820', l: 'lignes de Java' },
      { v: '15', l: 'applis dans le téléphone du jeu' },
      { v: '10', l: 'caractères de villageois' },
    ],
    line: '117 820 lignes de Java, dans 471 fichiers',
    bg: '#1e3519', ink: '#f4efdf', accent: '#ff8fb8', visual: 'village',
  },
  {
    id: 'nexta',
    title: 'Nexta',
    kind: 'Cockpit marketing pour un DG · Marketing Process Automation',
    pitch: 'Une jeune marque de santé vendait en ligne sans savoir quoi couper. J’ai croisé ses données, écrit le plan des 90 jours et livré un cockpit que le DG lit en quatre minutes le lundi.',
    role: 'Seul : audit, plan d’acquisition, CRM, dashboards, IA et pitch, livrés au DG.',
    did: [
      'Audit sur 27 sources croisées : commandes, GA4, Google Ads, Meta, enquête client, CRM',
      'Plan d’acquisition sur 90 jours : 28 actions en 3 phases, chacune liée à un indicateur',
      'CRM et 3 workflows d’e-mails, une piste B2B vers les praticiens',
      'Un cockpit de 13 pages, dont les dashboards du DG et de la croissance',
      '12 Skills Claude, 3 Projects et 3 routines qui tournent seules, pour 20 € par mois',
    ],
    stack: ['Claude Code', 'GA4', 'Shopify', 'Google Ads', 'Meta Ads', 'Vercel', 'HTML et JS'],
    figures: [
      { v: '27', l: 'sources croisées dans l’audit' },
      { v: '12', l: 'Skills Claude' },
      { v: '28', l: 'actions sur 90 jours' },
    ],
    line: 'Un cockpit que le DG lit en quatre minutes le lundi',
    bg: '#123f3a', ink: '#f5f1ec', accent: '#ff6b4a', visual: 'nexta',
  },
  {
    id: 'oae',
    title: 'Orchestre à l’École',
    kind: 'Campagne de dons « Apprendre à s’accorder » · ESD × ESP',
    pitch: 'Une campagne de dons pour une association qui met un instrument dans les mains des enfants. Ma jauge de don fait entendre l’orchestre grandir à chaque palier.',
    role: 'UX/UI et prototypes codés : jauge de don, menu, landing de campagne.',
    did: [
      'Jauge de don à 6 paliers, de 30 € à 1 500 €, avec le coût réel après réduction d’impôt',
      'Chaque palier ajoute un instrument à la musique, jouée dans le navigateur',
      'Menu refait : la campagne et le bouton de don restent en tête',
      'Landing de campagne : parcours d’un élève en 5 étapes, 6 activations, formulaire de don',
    ],
    stack: ['React', 'Web Audio', 'HTML', 'CSS'],
    figures: [
      { v: '6', l: 'paliers de don, de 30 € à 1 500 €' },
      { v: '34 €', l: 'coût réel d’un don de 100 €' },
      { v: '6', l: 'instruments qui entrent un à un' },
    ],
    line: '6 paliers de don, chaque palier ajoute un instrument',
    bg: '#363532', ink: '#fffde6', accent: '#ffc108', visual: 'oae',
  },
]

// Le CV : section #cv (fiche de personnage, src/cvsheet.ts), cv.html (CV A4) et tables du monde (world.ts).
// `d` relie une ligne à un domaine de la fiche (src/player.ts, DOMAINS). Rien n'y figure qui ne soit dans le CV
// fourni par Hadriel ou ailleurs dans ce fichier (piles des projets, AI_SYSTEMS).
export const CV = {
  title: 'Product owner en alternance chez Rhinov · M2 Data Marketing',
  about: 'Étudiant en M2 Data Marketing à l’ESD Bordeaux (diplômé en 2027), en alternance product owner chez Rhinov depuis 2024. Je conçois, je code et je mesure : maquettes Figma, specs, produits en ligne avec l’IA, et la data pour savoir si ça marche.',
  // la phrase d'accroche du CV A4 (la fin de `about`, sans redire le statut)
  pitch: 'Je conçois, je code et je mesure : maquettes Figma, specs, produits en ligne avec l’IA, et la data pour savoir si ça marche.',
  // la ligne des domaines du CV A4, sous le nom : ce qu'un recruteur cherche d'abord
  headline: 'Produit · UX/UI, motion · Développement · Data, dashboards · Marketing · IA',
  // le statut en quatre lignes courtes (fiche et CV A4)
  status: [
    { k: 'Poste', v: 'Product owner en alternance chez Rhinov' },
    { k: 'École', v: 'M2 Data Marketing, ESD Bordeaux' },
    { k: 'Diplôme', v: '2027' },
    { k: 'Ville', v: 'Bordeaux' },
  ],
  email: 'hadrieldie@yahoo.fr',
  linkedin: { href: 'https://www.linkedin.com/in/hadrieldie', label: 'linkedin.com/in/hadrieldie' },
  work: [
    { when: 'sept. 2024 – auj.', what: 'Product owner / manager, alternance', where: 'Rhinov · Bordeaux', text: 'Cahiers des charges et recette de la refonte du site, en ligne en juin 2026 (127 tickets suivis), puis une grille de KPI où chaque seuil déclenche une décision. Plan de marquage GA4 de Mon Salon de Noël pour Maisons du Monde (25 actions, 3 langues). Migration du blog vers Strapi, 2 109 anciennes adresses testées. Analyse des 64 388 conversations du Compagnon IA.', now: true },
    { when: 'mai 2024 · 4 mois', what: 'Product owner / manager, stage', where: 'Rhinov', text: 'Parrainage, parcours B2B, fiche produit, formulaires co-brandés partenaires.' },
    { when: '2026 – auj.', what: 'Fondateur', where: 'Padel Snipe', text: 'SaaS en production qui réserve les terrains de padel à la seconde où ils s’ouvrent : produit, code, SEO et marque, seul (2 992 commits, ×11 impressions Google en 5 mois, ~190 comptes). Et le jeu vidéo Padel Snipe Smash.', now: true },
    { when: 'avr. 2023 · 2 mois', what: 'Community manager, stage', where: 'Espace Santé Étudiant', text: 'Supports visuels, cahier des charges, campagne promotionnelle estivale.' },
    { when: 'juil. 2022 · 2 mois', what: 'Employé polyvalent, saisonnier', where: 'Proxi Le Marina · Landes', text: '' },
  ],
  education: [
    { when: '2025 – 2027', what: 'Mastère Data Marketing', where: 'ESD Bordeaux · en alternance' },
    { when: '2022 – 2025', what: 'Bachelor Chef de projet digital', where: 'ECV Digital · titre Concepteur Designer UI' },
    { when: '2021', what: 'L1 Mathématiques-Informatique', where: 'Université de Bordeaux' },
    { when: '2019', what: 'Baccalauréat S', where: 'Lycée Gustave Eiffel' },
  ],
  skills: [
    { d: 'produit', k: 'Produit', v: 'Specs, cahier des charges, recette, roadmap · Agile (Scrum, Kanban) · Redmine, Trello' },
    { d: 'ux', k: 'UX / UI', v: 'Figma, wireframes, design system, prototypes codés, Suite Adobe, Canva, DA et mascottes · motion : animations et monde 3D de ce site en three.js' },
    // le développement : sur le CV A4 seulement (la fiche du site n'a pas de ligne Tech, choix d'Hadriel du 15 déc.)
    { d: 'tech', k: 'Développement', v: 'TypeScript, Next.js, React, Supabase, Stripe, BullMQ et Redis, WebSocket, WebGL et three.js, Java · tests automatiques, Playwright · Vercel, Railway', print: true },
    { d: 'data', k: 'Data', v: 'SQL, Python, Power BI, Tableau, GA4, GTM, Excel · scoring, analyse de conversion, plans de marquage · dashboards et cockpit de pilotage' },
    { d: 'marketing', k: 'Marketing', v: 'CRM, HubSpot, e-mails de cycle de vie, paid, SEO, réseaux sociaux, PAO' },
    { d: 'ia', k: 'IA', v: 'Claude Code au quotidien, API Claude (Haiku), Vercel AI SDK, MCP, n8n · bancs d’évaluation, humain dans la boucle' },
    { d: 'jeu', k: 'Sport et gaming', v: 'Padel (Padel Snipe), jeu vidéo en WebGL (Padel Snipe Smash), mod Minecraft en Java (Village Vivant)' },
  ],
  certs: [
    { v: 'B2', l: 'Anglais' },
    { v: '304', l: 'PIX' },
    { v: 'ANSSI', l: 'MOOC cybersécurité' },
    { v: 'B', l: 'Permis' },
  ],
  interests: ['Padel', 'Jeu vidéo'],
}

// Section #ia : comment Hadriel construit et encadre l'IA, projet par projet (src/ia.ts dessine chaque système en
// glyphes). `k` : le verbe ; `proj` : le projet ; `p` : une phrase ; `fig` et `figL` : un seul chiffre et son libellé,
// repris de dossiers.ts ; méthode dans docs/SOURCES.md (section « Section IA »).
export const AI_SYSTEMS: { id: string; k: string; proj: string; p: string; fig: string; figL: string; src: string }[] = [
  {
    id: 'valider', k: 'Valider', proj: 'Écho, pour Biped',
    p: 'Écho repère les clients de Biped qui risquent de ne pas revenir et rédige la relance ; un commercial la valide avant l’envoi.',
    fig: '0', figL: 'envoi sans validation humaine',
    src: 'Bilan chiffré d’Écho, 3 déc. 2026',
  },
  {
    id: 'mesurer', k: 'Mesurer', proj: 'Écho',
    p: 'Chaque version d’Écho repasse le même jeu de test, gardé à part ; la v12, tombée à 77 %, a été signalée avant la mise en ligne.',
    fig: '93 %', figL: 'cas réussis sur le jeu de test séparé (28 sur 30)',
    src: 'Rapport de tests d’Écho, 3 déc. 2026',
  },
  {
    id: 'automatiser', k: 'Automatiser', proj: 'Nexta',
    p: 'Chaque Skill garde son prompt et la mémoire de la marque ; les routines rendent un fichier que le DG lit le lundi.',
    fig: '12', figL: 'Skills Claude, répartis dans 3 routines',
    src: 'Liste des Skills de Nexta et consignes des routines',
  },
  {
    id: 'plafonner', k: 'Plafonner', proj: 'Village Vivant',
    p: 'Dans ce mod Minecraft, Claude écrit les lettres des villageois ; sans clé d’API, ils puisent dans des centaines de répliques écrites.',
    fig: '3 $', figL: 'de dépense par jour au plus, et 0,50 $ par heure',
    src: 'Guide d’installation de Village Vivant, « Combien ça coûte ? »',
  },
  {
    id: 'construire', k: 'Construire', proj: 'Padel Snipe',
    p: 'Je code Padel Snipe avec Claude Code, et environ 10 100 cas de test vérifient le résultat.',
    fig: '2 992', figL: 'commits depuis mars 2026, seul',
    src: 'Historique GitHub de Padel Snipe, 8 déc. 2026',
  },
]

// Boîte à outils (section #outils) : seulement des outils cités ailleurs dans ce fichier ou dans dossiers.ts,
// avec le projet où chacun a servi. `use` sur bureau, `short` (24 caractères au plus) quand la tuile est étroite.
export const TOOLS: { name: string; use: string; short: string }[] = [
  { name: 'Claude Code', use: 'j’y code Padel Snipe, Écho et ce site', short: 'Snipe, Écho, ce site' },
  { name: 'Supabase', use: 'les comptes et réservations de Padel Snipe, les clients d’Écho', short: 'comptes de Snipe et d’Écho' },
  { name: 'Next.js', use: 'Padel Snipe, Écho et Post-it campus', short: 'Snipe, Écho, Post-it' },
  { name: 'Vercel', use: 'Écho et Post-it campus, en ligne', short: 'Écho et Post-it en ligne' },
  { name: 'three.js', use: 'le monde en glyphes de ce site, et ses animations', short: 'ce site, en glyphes' },
  { name: 'Figma', use: 'maquettes et specs chez Rhinov', short: 'maquettes chez Rhinov' },
  { name: 'HubSpot', use: 'les tâches que prépare Écho', short: 'les tâches d’Écho' },
  { name: 'Stripe', use: 'les offres Pro et Elite de Padel Snipe', short: 'offres Pro et Elite' },
  { name: 'Railway', use: 'le worker temps réel de Padel Snipe', short: 'le worker de Snipe' },
  { name: 'BullMQ', use: 'les 41 tâches de fond de Padel Snipe', short: '41 workers de Snipe' },
  { name: 'Search Console', use: 'le suivi SEO de Padel Snipe', short: 'SEO de Padel Snipe' },
  { name: 'GA4', use: 'la mesure chez Rhinov et sur Padel Snipe', short: 'mesure Rhinov et Snipe' },
  { name: 'Meta', use: 'le plan de pub de Padel Snipe, prêt', short: 'plan de pub de Snipe' },
  { name: 'Playwright', use: 'les tests, et le padel-bot avant Snipe', short: 'tests et padel-bot' },
  { name: 'Python', use: 'le padel-bot et les cours de data', short: 'padel-bot, cours data' },
  { name: 'MCP', use: 'le connecteur Claude d’Écho, 31 outils', short: 'connecteur d’Écho' },
]
