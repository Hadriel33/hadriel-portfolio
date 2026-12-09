// Tout le contenu du site est ici : modifier ce fichier suffit.
// Chiffres tirés des livrables (decks, dossiers, artifacts) : voir docs/SOURCES.md

export const PERSON = {
  name: 'Hadriel Dié',
  first: 'Hadriel',
  last: 'Dié',
  role: 'Data · UX/UI · Tech · Marketing',
  city: 'Bordeaux',
  pitch: 'Du produit au code, de la base de données à l’IA : je fais toute la chaîne, sans sous-traiter.',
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
  // les trois lignes de la carte de la matrice (src/matrix.ts) : des chiffres déjà dans figures ou dans
  // dossiers.ts, avec un libellé court
  card: { v: string; l: string }[]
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
      'Connecteur Claude avec 30 outils : Gmail, Google Agenda, HubSpot',
    ],
    stack: ['Next.js', 'TypeScript', 'Supabase', 'Claude Haiku', 'Vercel', 'HubSpot'],
    figures: [
      { v: '0,84', l: 'AUC du score de risque' },
      { v: '93 %', l: 'réponses justes sur un jeu de test séparé (28 sur 30)' },
      { v: '59 vs 18 %', l: 'retour client, suivi ou non' },
    ],
    card: [{ v: '0,84', l: 'AUC du score de risque' }, { v: '93 %', l: 'cas réussis, test séparé' }, { v: '59 vs 18 %', l: 'retour client, suivi ou non' }],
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
    card: [{ v: '97 %', l: 'tri « Pour moi » juste' }, { v: '94 %', l: 'modération juste' }, { v: '10 / 10', l: 'arnaques bloquées en test' }],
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
    card: [{ v: '~190', l: 'comptes créés' }, { v: '81', l: 'articles SEO, 5 langues' }, { v: '2 992', l: 'commits depuis mars, seul' }],
    link: { href: 'https://padelsnipe.com', label: 'padelsnipe.com' },
    bg: '#0e1130', ink: '#f5f0e8', accent: '#6edaff', visual: 'snipe', shot: './shots/snipe.webp',
  },
  {
    id: 'smash',
   
    title: 'Padel Snipe Smash',
    kind: 'Jeu vidéo · pixel art 3D',
    pitch: 'Un jeu de padel en pixel art, filmé comme à la télé. Aucun jeu de padel en pixel art n’existait.',
    role: 'Game design, moteur, DA, son et monétisation.',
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
    card: [{ v: '55 000', l: 'lignes de code' }, { v: '60 i/s', l: 'moteur serveur' }, { v: 'Glicko-2', l: 'classement' }],
    bg: '#0b1430', ink: '#fdfcf6', accent: '#fff200', visual: 'smash', shot: './shots/smash.webp', wide: true,
  },
  {
    id: 'rhinov',
   
    title: 'Rhinov',
    kind: 'Alternance · produit, marketing & data',
    pitch: 'Déco d’intérieur en ligne, partenaire de Maisons du Monde. J’y travaille le produit, le CRM et la data, aux côtés du Product Owner.',
    role: 'Alternant produit / marketing / CRM.',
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
    card: [{ v: '64 388', l: 'conversations analysées' }, { v: '7,06 %', l: 'conversion du Compagnon IA' }, { v: '×4,8', l: 'achats, visiteur récurrent' }],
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
    card: [{ v: '15 000', l: 'commandes par mois' }, { v: '8', l: 'axes notés' }, { v: '6', l: 'constats, 1 recommandation' }],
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
    card: [{ v: '117 820', l: 'lignes de Java' }, { v: '15', l: 'applis du téléphone en jeu' }, { v: '10', l: 'caractères de villageois' }],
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
      '12 Skills Claude, 3 Projects et 3 routines qui tournent seules, pour 20 € par mois',
    ],
    stack: ['Claude Code', 'GA4', 'Shopify', 'Google Ads', 'Meta Ads', 'Vercel', 'HTML et JS'],
    figures: [
      { v: '27', l: 'sources croisées dans l’audit' },
      { v: '12', l: 'Skills Claude' },
      { v: '28', l: 'actions sur 90 jours' },
    ],
    card: [{ v: '27', l: 'sources croisées' }, { v: '28', l: 'actions sur 90 jours' }, { v: '12', l: 'Skills Claude' }],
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
    card: [{ v: '6', l: 'paliers, de 30 € à 1 500 €' }, { v: '34 €', l: 'don de 100 €, coût réel' }, { v: '6', l: 'instruments, un par palier' }],
    bg: '#363532', ink: '#fffde6', accent: '#ffc108', visual: 'oae',
  },
]

// Le CV : section #cv (fiche de personnage, src/cvsheet.ts), cv.html (CV A4) et tables du monde (world.ts).
// `d` relie une ligne à un domaine de la fiche (src/player.ts, DOMAINS). Rien n'y figure qui ne soit dans le CV
// fourni par Hadriel ou ailleurs dans ce fichier (piles des projets, AI_SYSTEMS, AI_STACK).
export const CV = {
  title: 'Product owner en alternance chez Rhinov · M2 Data Marketing',
  about: 'Étudiant en M2 Data Marketing à l’ESD Bordeaux (diplômé en 2027), en alternance product owner chez Rhinov depuis 2024. Je conçois, je code et je mesure : maquettes Figma, specs, produits en ligne avec l’IA, et la data pour savoir si ça marche.',
  // la phrase d'accroche du CV A4 (la fin de `about`, sans redire le statut)
  pitch: 'Je conçois, je code et je mesure : maquettes Figma, specs, produits en ligne avec l’IA, et la data pour savoir si ça marche.',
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
    { when: 'sept. 2024 – auj.', what: 'Product owner / manager, alternance', where: 'Rhinov · Bordeaux', text: 'Maquettes Figma, cahiers des charges, recette, suivi des projets marketing, analyse des comportements utilisateurs. Data du Compagnon IA (64 388 conversations), benchmark IA, migration du blog vers Strapi.', now: true },
    { when: 'mai 2024 · 4 mois', what: 'Product owner / manager, stage', where: 'Rhinov', text: 'Parrainage, parcours B2B, fiche produit, formulaires co-brandés partenaires.' },
    { when: '2026 – auj.', what: 'Fondateur', where: 'Padel Snipe', text: 'SaaS de réservation automatique de terrains de padel (~190 comptes) et jeu vidéo Padel Snipe Smash.', now: true },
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
    { d: 'ux', k: 'UX / UI', v: 'Figma, wireframes, design system, Suite Adobe, Canva, DA et mascottes' },
    { d: 'data', k: 'Data', v: 'SQL, Python, Power BI, Tableau, GA4, GTM, Excel · scoring, analyse de conversion' },
    { d: 'tech', k: 'Tech', v: 'HTML, CSS, JS, TypeScript, Next.js, Supabase, Vercel, Three.js, API Claude, Stripe' },
    { d: 'marketing', k: 'Marketing', v: 'CRM, HubSpot, e-mails de cycle de vie, paid, SEO, réseaux sociaux, PAO' },
    { d: 'ia', k: 'IA', v: 'Claude Code au quotidien, API Claude (Haiku), Vercel AI SDK, MCP, n8n · bancs d’évaluation, humain dans la boucle' },
    { d: 'jeu', k: 'Sport et gaming', v: 'Padel (Padel Snipe), jeu vidéo en WebGL (Padel Snipe Smash), mod Minecraft en Java (Village Vivant)' },
  ],
  // la ligne de « matériaux » de la fiche : des outils déjà cités dans `skills`, chacun relié à son domaine
  tools: [
    { n: 'Figma', d: 'ux' }, { n: 'Trello', d: 'produit' }, { n: 'SQL', d: 'data' }, { n: 'Python', d: 'data' },
    { n: 'Power BI', d: 'data' }, { n: 'GA4', d: 'data' }, { n: 'TypeScript', d: 'tech' }, { n: 'Next.js', d: 'tech' },
    { n: 'Supabase', d: 'tech' }, { n: 'Three.js', d: 'tech' }, { n: 'HubSpot', d: 'marketing' }, { n: 'SEO', d: 'marketing' },
    { n: 'Claude Code', d: 'ia' }, { n: 'MCP', d: 'ia' }, { n: 'WebGL', d: 'jeu' },
  ],
  certs: [
    { v: 'B2', l: 'Anglais' },
    { v: '304', l: 'PIX' },
    { v: 'ANSSI', l: 'MOOC cybersécurité' },
    { v: 'B', l: 'Permis' },
  ],
  interests: ['Padel', 'Jeu vidéo', 'Pixel art', 'Graphisme rétro'],
}

// Section #ia : comment Hadriel construit et encadre l'IA, projet par projet (src/ia.ts dessine chaque système en
// glyphes). `k` : le verbe de l'onglet ; `proj` : le projet ; `facts` : chiffres repris de dossiers.ts ou content.ts,
// méthode dans docs/SOURCES.md (section « Section IA »).
export const AI_SYSTEMS: { id: string; k: string; proj: string; h: string; p: string; facts: { k: string; v: string }[]; src: string }[] = [
  {
    id: 'valider', k: 'Valider', proj: 'Écho, pour Biped',
    h: 'L’agent prépare, un humain envoie',
    p: 'Écho lit les comptes clients de Biped, repère ceux qui risquent de ne pas revenir et rédige la relance. Le brouillon attend qu’un commercial le valide. Les données clients sont pseudonymisées.',
    facts: [{ k: 'Outils de l’agent', v: '9' }, { k: 'Outils du connecteur Claude', v: '31' }, { k: 'Envois sans validation humaine', v: 'aucun' }],
    src: 'Repo ia-week-biped, docs/CHIFFRES.md (03/12/2026)',
  },
  {
    id: 'mesurer', k: 'Mesurer', proj: 'Écho et Post-it campus',
    h: 'Chaque version repasse le même examen',
    p: 'Le jeu de test reste à part : l’agent ne le voit jamais pendant la mise au point. Écho a passé onze versions dessus. La v12 est tombée à 77 %, et le banc l’a signalé avant la mise en ligne. Sur Post-it campus, chaque IA est comparée à une méthode simple.',
    facts: [{ k: 'Écho, dernière version', v: '93 % (28 cas sur 30)' }, { k: 'Tri « Pour moi »', v: '97 %, contre 73 % par mots-clés' }, { k: 'Modération', v: '94 % de bonnes décisions' }],
    src: 'ia-week-biped, docs/CHIFFRES.md ; deck Post-it campus',
  },
  {
    id: 'automatiser', k: 'Automatiser', proj: 'Nexta',
    h: 'Des Skills rangés, des routines qui tournent seules',
    p: 'Pour Nexta, j’ai écrit douze Skills Claude. Chacun garde son prompt, au même format que les autres, et la mémoire de la marque. Un clic dans le cockpit lance une routine, qui rend un fichier que le DG lit le lundi.',
    facts: [{ k: 'Skills', v: '12 (data 6, SEO 3, B2B 3)' }, { k: 'Routines automatiques', v: '3' }, { k: 'Coût', v: '20 € par mois, sans clé d’API payante' }],
    src: 'Dépôt Nexta : data/skills.json, CLAUDE.md, README',
  },
  {
    id: 'plafonner', k: 'Plafonner', proj: 'Village Vivant',
    h: 'Un plafond de dépense, et le jeu tourne sans IA',
    p: 'Dans ce mod Minecraft, Claude écrit les lettres des villageois et leur répond quand le joueur leur parle. L’IA reste une option : sans clé, ils puisent dans des centaines de répliques écrites. Quand personne n’est connecté, aucun appel ne part.',
    facts: [{ k: 'Lettres et intentions du jour', v: 'Claude Haiku' }, { k: 'Conversation avec le joueur', v: 'Claude Sonnet, avec mémoire' }, { k: 'Plafond', v: '0,50 $ par heure, 3 $ par jour' }],
    src: 'Dépôt simscraft, LISEZMOI.txt',
  },
  {
    id: 'construire', k: 'Construire', proj: 'Padel Snipe, et ce site',
    h: 'Écrit avec Claude Code, vérifié par les tests',
    p: 'Je code Padel Snipe avec Claude Code, et environ 10 100 cas de test vérifient le résultat. Sur ce site, chaque retour devient une règle écrite que Claude relit avant de toucher au code, puis un contrôle automatique quand on peut le mesurer.',
    facts: [{ k: 'Commits sur Padel Snipe', v: '2 992' }, { k: 'Pull requests fermées', v: '1 417' }, { k: 'Cas de test', v: '≈ 10 100, dans 904 fichiers' }],
    src: 'API GitHub et repo padel-snipe (08/12/2026) ; docs/QUALITE.md de ce site',
  },
]
export const AI_STACK = ['Claude Code', 'API Claude (Haiku)', 'Vercel AI SDK', 'AI Gateway', 'Gemini 2.5 Flash', 'Skills Claude', 'MCP (connecteur à 31 outils)', 'n8n']

// Boîte à outils (section #outils) : seulement des outils cités ailleurs dans ce fichier ou dans dossiers.ts,
// avec le projet où chacun a servi. `use` sur bureau, `short` (24 caractères au plus) quand la tuile est étroite.
export const TOOLS: { name: string; use: string; short: string }[] = [
  { name: 'Claude Code', use: 'j’y code Padel Snipe, Écho et ce site', short: 'Snipe, Écho, ce site' },
  { name: 'Supabase', use: 'la base de Padel Snipe et d’Écho', short: 'base de Snipe et d’Écho' },
  { name: 'Next.js', use: 'Padel Snipe, Écho et Post-it campus', short: 'Snipe, Écho, Post-it' },
  { name: 'Vercel', use: 'Écho et Post-it campus, en ligne', short: 'Écho et Post-it en ligne' },
  { name: 'three.js', use: 'le monde en glyphes de ce site', short: 'ce site, en glyphes' },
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
