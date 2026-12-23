// Tout le contenu du site est ici : modifier ce fichier suffit.
// Chiffres tirés des livrables (decks, dossiers, artifacts) : voir docs/SOURCES.md

export const PERSON = {
  name: 'Hadriel Dié',
  first: 'Hadriel',
  last: 'Dié',
  role: 'Data · UX/UI · Tech · Marketing · IA',
  city: 'Bordeaux',
  pitch: 'Comprendre, concevoir, construire, lancer, améliorer : je fais toute la route d’un produit.',
  github: 'https://github.com/Hadriel33',
}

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
    kind: 'Agent IA pour garder ses clients · AI Week ESD',
    pitch: 'Biped organise des défis sportifs en entreprise. Écho repère les clients qui risquent de ne pas revenir et prépare la relance. Un commercial la valide.',
    role: 'Seul, de la stratégie au déploiement, pour Biped (challenges sportifs en entreprise).',
    did: [
      'Un score de risque de 0 à 100, calculé sur 5 signaux',
      'Chaque lundi à 7 h, un récapitulatif sur Slack ou par e-mail, avec les brouillons à valider',
      '10 temps forts de l’année (Octobre Rose, Movember…) qui donnent une bonne raison d’écrire',
      'Un connecteur pour utiliser Écho depuis Claude, relié à Gmail, Google Agenda et HubSpot',
    ],
    stack: ['Next.js', 'TypeScript', 'Supabase', 'Claude Haiku', 'Vercel', 'HubSpot'],
    figures: [
      { v: '0,84', l: 'qualité du score de risque (0,5 = hasard)' },
      { v: '93 %', l: 'cas réussis sur un jeu de test séparé (28 sur 30)' },
      { v: '59 vs 18 %', l: 'de clients qui reviennent, suivis ou non' },
    ],
    line: 'Repère les clients sur le départ',
    link: { href: 'https://snipe-biped.vercel.app', label: 'snipe-biped.vercel.app' },
    bg: '#471ec6', ink: '#f7f5fc', accent: '#d9ef3a', visual: 'echo', shot: './shots/echo.webp',
  },
  {
    id: 'campus',
   
    title: 'Post-it campus',
    kind: 'Appel d’offres ESD et ESP Bordeaux · 4 000 étudiants et plus',
    pitch: 'Un mur de post-its où les étudiants se demandent et se rendent service.',
    role: 'Produit, direction artistique, mascotte, code et IA.',
    did: [
      'Des post-its « je propose » ou « je cherche », dans 13 catégories, avec messages et salons',
      'L’entraide suivie jusqu’au « Bien reçu », puis des points, 9 badges et un classement des classes',
      '4 IA : elles lisent le CV, modèrent, trient l’onglet « Pour moi » et aident à rédiger',
      'Une mascotte, Colette, un espace d’administration et un plafond sur le coût des IA',
    ],
    stack: ['Next.js', 'Supabase', 'Claude', 'Vercel'],
    figures: [
      { v: '97 %', l: 'tri « Pour moi » juste (73 % par mots-clés)' },
      { v: '94 %', l: 'de bonnes décisions de modération' },
      { v: '10 / 10', l: 'arnaques bloquées en test' },
    ],
    line: 'L’entraide entre étudiants, sur un mur de post-its',
    link: { href: 'https://entraide-campus.vercel.app', label: 'entraide-campus.vercel.app' },
    bg: '#f3e54a', ink: '#111111', accent: '#d7141a', visual: 'campus', shot: './shots/campus.webp',
  },
  {
    id: 'snipe',
   
    title: 'Padel Snipe',
    kind: 'SaaS perso · en production',
    pitch: 'Les bons créneaux de padel partent en quelques secondes. Padel Snipe surveille leur ouverture et réserve à ta place.',
    role: 'Fondateur : produit, code, acquisition et marque.',
    did: [
      'Trois plateformes reliées (Playtomic, Anybuddy, Playbypoint) et les règles d’ouverture de 60 clubs',
      'Un programme qui guette l’ouverture des créneaux et réserve seul ; trois offres, dont deux payantes',
      'Des e-mails qui suivent le joueur, dont une relance au bout de 7 jours s’il n’a choisi aucun créneau',
      'Un site en 5 langues, 81 articles pour se faire trouver sur Google, une ligne Instagram, « L’heure H »',
    ],
    stack: ['Next.js', 'Supabase', 'BullMQ', 'Railway', 'Stripe', 'Capacitor'],
    figures: [
      { v: '206', l: 'terrains réservés' },
      { v: '5', l: 'langues' },
      { v: '81', l: 'articles SEO' },
    ],
    line: 'Réserve ton terrain de padel à ta place',
    link: { href: 'https://padelsnipe.com', label: 'padelsnipe.com' },
    bg: '#0e1130', ink: '#f5f0e8', accent: '#6edaff', visual: 'snipe', shot: './shots/snipe.webp',
  },
  {
    id: 'smash',
   
    title: 'Padel Snipe Smash',
    kind: 'Jeu vidéo · pixel art 3D',
    pitch: 'Un jeu de padel en pixel art, filmé comme à la télé. On y joue seul ou en ligne, à deux ou à quatre.',
    role: 'Conception du jeu, moteur, direction artistique, animation, son et boutique.',
    did: [
      'Une balle qui rebondit sur les vitres, et les règles officielles du padel',
      'Un serveur qui arbitre chaque point, 60 fois par seconde, pour bloquer la triche',
      'Des saisons classées de 4 semaines, des clans, des tournois et une boutique',
      'Jeu de jambes, plongeons, célébrations, tenues et bande-son',
      'Sorties prévues sur Google Play, iOS et Steam',
    ],
    stack: ['WebGL', 'Canvas', 'WebSocket', 'PWA', 'Stripe'],
    figures: [
      { v: '55 000', l: 'lignes de code du jeu' },
      { v: '60 i/s', l: 'moteur serveur' },
      { v: 'Glicko-2', l: 'classement' },
    ],
    line: 'Un jeu de padel en pixel art',
    bg: '#0b1430', ink: '#fdfcf6', accent: '#fff200', visual: 'smash', shot: './shots/smash.webp', wide: true,
  },
  {
    id: 'rhinov',
   
    title: 'Rhinov',
    kind: 'Alternance · product owner, data et tracking',
    pitch: 'La déco d’intérieur en ligne, partenaire de Maisons du Monde. J’y écris les cahiers des charges, je rédige les tickets et je teste jusqu’à la mise en ligne.',
    role: 'Product owner en alternance : cahiers des charges, recette, tracking et data.',
    did: [
      'Analyse des 64 388 conversations du Compagnon IA',
      'Benchmark face à 9 IA sur 6 parcours, insights pour les campagnes',
      'Migration du blog de WordPress vers Strapi, en ligne le 17 décembre 2026 (768 articles)',
      'Parrainage, parcours B2B, fiche produit, formulaires co-brandés',
    ],
    stack: ['Figma', 'Power BI', 'GA4', 'GTM', 'Strapi', 'WordPress'],
    figures: [
      { v: '64 388', l: 'conversations analysées' },
      { v: '7,06 %', l: 'conversion du Compagnon IA' },
      { v: '4,8 fois', l: 'plus d’achats chez un visiteur récurrent' },
    ],
    line: 'Un site et un blog refaits, du cahier des charges à la mise en ligne',
    bg: '#e9e3d6', ink: '#1b1a17', accent: '#c4472d', visual: 'rhinov',
  },
  {
    id: 'audit',
   
    title: 'Audit MaCoque',
    kind: 'Projet de fin d’études · ESD',
    pitch: 'Un site où l’on crée sa coque de téléphone. Comment rendre la création plus simple, et l’achat plus fluide ?',
    role: 'En groupe : audit du site, essais de configurateurs, priorités.',
    did: [
      'Audit du site, de la création au service client',
      '83 configurateurs essayés, des coques aux voitures',
      'Une première liste de 102 améliorations, à trier par délai, budget et ressources',
    ],
    stack: ['Audit', 'UX', 'Veille', 'Priorités'],
    figures: [
      { v: '83', l: 'configurateurs essayés' },
      { v: '102', l: 'améliorations listées' },
    ],
    line: 'Créer sa coque de téléphone sans se perdre',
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
    line: 'Des villageois Minecraft qui ont une vie à eux',
    bg: '#1e3519', ink: '#f4efdf', accent: '#ff8fb8', visual: 'village',
  },
  {
    id: 'nexta',
    title: 'Nexta',
    kind: 'Pilotage marketing pour un dirigeant · ESD',
    pitch: 'Une jeune marque de santé vendait en ligne, avec des chiffres éparpillés partout. Je les ai croisés, j’ai écrit le plan des 90 jours et livré un tableau de bord qui se lit en quatre minutes.',
    role: 'Seul : audit, plan d’acquisition, CRM, dashboards, IA et pitch, livrés au DG.',
    did: [
      'Audit sur 27 sources croisées : commandes, GA4, Google Ads, Meta, enquête client, CRM',
      'Plan d’acquisition sur 90 jours : 28 actions en 3 phases, chacune liée à un indicateur',
      'Le CRM, 3 séries d’e-mails automatiques et une piste de vente vers les kinés',
      'Un cockpit de 13 pages : la vue du DG, la vue croissance, et les actions à lancer',
      '3 routines d’IA qui tournent seules, avec 12 consignes réutilisables, pour 20 € par mois',
    ],
    stack: ['Claude Code', 'GA4', 'Shopify', 'Google Ads', 'Meta Ads', 'Vercel', 'HTML et JS'],
    figures: [
      { v: '27', l: 'sources croisées dans l’audit' },
      { v: '12', l: 'Skills Claude' },
      { v: '28', l: 'actions sur 90 jours' },
    ],
    line: 'Tout le marketing, lu en 4 minutes',
    bg: '#123f3a', ink: '#f5f1ec', accent: '#ff6b4a', visual: 'nexta',
  },
  {
    id: 'oae',
    title: 'Orchestre à l’École',
    kind: 'Campagne de dons « Apprendre à s’accorder » · ESD × ESP',
    pitch: 'Une campagne de dons pour une association qui met un instrument dans les mains des enfants. Ma jauge de don fait entendre l’orchestre grandir à chaque palier.',
    role: 'UX/UI et prototypes codés : jauge de don, menu, page de campagne.',
    did: [
      'Jauge de don à 6 paliers, de 30 € à 1 500 €, avec le coût réel après réduction d’impôt',
      'Chaque palier ajoute un instrument à la musique, jouée dans le navigateur',
      'Menu refait : la campagne et le bouton de don restent en tête',
      'Une page de campagne : le parcours d’un élève en 5 étapes, 6 événements et le formulaire de don',
    ],
    stack: ['React', 'Web Audio', 'HTML', 'CSS'],
    figures: [
      { v: '6', l: 'paliers de don, de 30 € à 1 500 €' },
      { v: '34 €', l: 'coût réel d’un don de 100 €' },
      { v: '6', l: 'instruments qui entrent un à un' },
    ],
    line: 'Chaque don ajoute un instrument',
    bg: '#363532', ink: '#fffde6', accent: '#ffc108', visual: 'oae',
  },
]

// Le CV : la feuille (src/cvfeuille.ts), dans la section #cv et dans cv.html. Rien n'y figure qui ne soit dans le CV
// fourni par Hadriel ou ailleurs dans ce fichier (piles des projets, section IA).
export const CV = {
  title: 'Product owner / manager',
    // CV A4 : le poste visé, les domaines, et le paragraphe « À propos »
  target: 'Product owner / Product manager',
  headline: 'Data · UX/UI · Marketing · IA',
  aboutA4: 'Product owner en alternance chez Rhinov, en M2 Data Marketing à l’ESD Bordeaux. Je cadre un produit, je le maquette, je le fais construire, puis je mesure ce qu’il change. À côté, j’ai créé et lancé Padel Snipe, seul. Je cherche un CDI de product owner ou product manager, à partir de septembre 2027.',
  // le statut en quatre lignes courtes (fiche et CV A4)
  status: [
    { k: 'Poste', v: 'Product owner en alternance chez Rhinov' },
    { k: 'Études', v: 'M2 Data Marketing, ESD Bordeaux, diplôme en 2027' },
    { k: 'Cherche', v: 'CDI, product owner / manager' },
    { k: 'Disponible', v: 'Septembre 2027' },
    { k: 'Ville', v: 'Bordeaux' },
  ],
  email: 'hadrieldie@yahoo.fr',
  linkedin: { href: 'https://www.linkedin.com/in/hadrieldie', label: 'linkedin.com/in/hadrieldie' },
  // `a4` et `pts` : la version du CV A4 (dates en toutes lettres, faits en puces)
  work: [
    { when: 'sept. 2024 – auj.', what: 'Product owner / manager, alternance', where: 'Rhinov · Bordeaux', text: 'Cahiers des charges et recette de la refonte du site, en ligne en juin 2026 (127 tickets suivis), puis une grille de KPI où chaque seuil déclenche une décision. Plan de marquage GA4 d’une opération de Noël pour un partenaire (25 actions, 3 langues). Nouveau blog en ligne en décembre 2026, 768 articles repris, 2 109 anciennes adresses testées. Analyse des 64 388 conversations du Compagnon IA.', now: true,
      a4: 'Septembre 2024 – aujourd’hui', pts: [
        'Refonte du site, en ligne en juin 2026 : maquettes Figma, cahiers des charges, tickets Redmine, recette (127 retours suivis).',
        'Mesure : une grille de KPI où chaque seuil déclenche une décision, un plan de marquage GA4 de 25 actions en 3 langues.',
        'Nouveau blog en ligne en décembre 2026 : 768 articles repris, 2 109 anciennes adresses testées. Assistant IA : 64 388 conversations analysées.',
      ] },
    { when: 'mai 2024 · 4 mois', what: 'Product owner / manager, stage', where: 'Rhinov', text: 'Parrainage, parcours B2B, fiche produit, formulaires co-brandés partenaires.', a4: 'Mai 2024, 4 mois', pts: ['Parrainage, parcours B2B, fiche produit, formulaires co-brandés.'] },
    { when: '2026 – auj.', what: 'Fondateur', where: 'Padel Snipe', text: 'SaaS en production qui réserve les terrains de padel à la seconde où ils s’ouvrent : produit, code, SEO et marque, seul (2 992 commits, ×11 impressions Google en 6 mois, 166 comptes, 206 terrains réservés). Et le jeu vidéo Padel Snipe Smash.', now: true,
      a4: 'Mars 2026 – aujourd’hui', pts: [
        'Un service en ligne qui réserve les terrains de padel dès qu’ils s’ouvrent. 166 comptes, 206 terrains réservés.',
        'Produit, code, SEO et marque, seul : 2 992 commits, impressions Google multipliées par 11 en 6 mois (604 à 6 990).',
      ] },
    { when: 'avr. 2023 · 2 mois', what: 'Community manager, stage', where: 'Espace Santé Étudiant', text: 'Supports visuels, cahier des charges, campagne promotionnelle estivale.', a4: 'Avril 2023, 2 mois', pts: ['Supports visuels, cahier des charges, campagne promotionnelle.'] },
    { when: 'juil. 2022 · 2 mois', what: 'Employé polyvalent, saisonnier', where: 'Proxi Le Marina · Landes', text: '' },
  ],
  education: [
    { when: '2025 – 2027', what: 'Mastère Data Marketing', where: 'ESD Bordeaux · en alternance' },
    { when: '2022 – 2025', what: 'Bachelor Chef de projet digital', where: 'ECV Digital · titre Concepteur Designer UI' },
    { when: '2021', what: 'L1 Mathématiques-Informatique', where: 'Université de Bordeaux' },
    { when: '2019', what: 'Baccalauréat S', where: 'Lycée Gustave Eiffel' },
  ],
  skills: [
    { d: 'produit', k: 'Produit', v: 'Specs, cahier des charges, recette, roadmap · Agile (Scrum, Kanban) · Redmine, Trello', a4: 'Cahier des charges, specs, recette, roadmap, Agile (Scrum, Kanban), Redmine, Trello' },
    { d: 'ux', k: 'UX / UI', v: 'Figma, wireframes, design system, prototypes codés, Suite Adobe, Canva, DA et mascottes · motion : animations et monde 3D de ce site en three.js', a4: 'Figma, design system, prototypes codés, motion, Suite Adobe, Canva' },
    { d: 'data', k: 'Data', v: 'SQL, Python, Power BI, Tableau, GA4, GTM, Excel · scoring, analyse de conversion, plans de marquage · dashboards et cockpit de pilotage', a4: 'GA4, GTM, SQL, Python, Power BI, Tableau, plans de marquage, dashboards' },
    { d: 'marketing', k: 'Marketing', v: 'CRM, HubSpot, e-mails de cycle de vie, paid, SEO, réseaux sociaux, PAO', a4: 'SEO, publicité en ligne, CRM (HubSpot, Dialog Insight), scénarios d’e-mails, réseaux sociaux, PAO' },
    { d: 'ia', k: 'IA', v: 'Claude Code au quotidien, API Claude (Haiku), Vercel AI SDK, MCP, n8n · bancs d’évaluation, humain dans la boucle', a4: 'Claude Code, API Claude, MCP, n8n, tests de fiabilité, validation humaine' },
    { d: 'jeu', k: 'Sport et gaming', v: 'Padel (Padel Snipe), jeu vidéo en WebGL (Padel Snipe Smash), mod Minecraft en Java (Village Vivant)' },
  ],
  certs: [
    { v: 'B2', l: 'Anglais' },
    { v: '304', l: 'PIX' },
    { v: 'ANSSI', l: 'Cybersécurité' },
    { v: 'B', l: 'Permis' },
  ],
  interests: ['Padel', 'Jeu vidéo'],
}

// Le sac (section #outils) : tous les outils, chacun avec le projet où il a servi. `use` sur bureau, `short` (24 signes au
// plus) quand la tuile est étroite. Les quatre premiers (tuiles larges) sont ceux du poste visé : maquetter, mesurer,
// piloter les tickets, construire avec l'IA. Puis, dans l'ordre : piloter, parler aux clients, mesurer, publier, faire venir,
// construire. Redmine, Trello et Dialog Insight : demandés par Hadriel le 22 déc. (Redmine et Trello vérifiés dans ses mails).
export const TOOLS: { name: string; use: string; short: string }[] = [
  { name: 'Figma', use: 'les maquettes et les specs chez Rhinov', short: 'maquettes chez Rhinov' },
  { name: 'Redmine', use: 'les tickets et les sprints chez Rhinov', short: 'tickets et sprints' },
  { name: 'GA4', use: 'la mesure chez Rhinov et sur Padel Snipe', short: 'mesure Rhinov et Snipe' },
  { name: 'Claude Code', use: 'j’y code Padel Snipe, Écho et ce site', short: 'Snipe, Écho, ce site' },
  { name: 'Trello', use: 'le suivi de mes sujets chez Rhinov', short: 'mes sujets chez Rhinov' },
  { name: 'Dialog Insight', use: 'des scénarios automatiques et des e-mails chez Rhinov', short: 'scénarios et e-mails' },
  { name: 'HubSpot', use: 'les relances que prépare Écho', short: 'les relances d’Écho' },
  { name: 'Power BI', use: 'les analyses chez Rhinov', short: 'analyses chez Rhinov' },
  { name: 'Tag Manager', use: 'les plans de marquage de Rhinov', short: 'marquage chez Rhinov' },
  { name: 'Clarity', use: 'le parcours des visiteurs de Rhinov', short: 'visiteurs de Rhinov' },
  { name: 'Search Console', use: 'le référencement de Padel Snipe', short: 'SEO de Padel Snipe' },
  { name: 'Strapi', use: 'le nouveau blog de Rhinov', short: 'nouveau blog Rhinov' },
  { name: 'Shopify', use: 'les commandes de Nexta, pour l’audit', short: 'l’audit de Nexta' },
  { name: 'Meta Ads', use: 'l’audit de Nexta, les pubs de Padel Snipe', short: 'Nexta, Padel Snipe' },
  { name: 'Google Ads', use: 'les campagnes de Nexta, pour l’audit', short: 'l’audit de Nexta' },
  { name: 'Python', use: 'mon premier bot de padel, les cours de data', short: 'bot de padel, cours' },
  { name: 'MCP', use: 'Écho, branché dans Claude avec 31 outils', short: 'Écho, dans Claude' },
  { name: 'Supabase', use: 'les comptes de Padel Snipe et d’Écho', short: 'comptes Snipe et Écho' },
  { name: 'Next.js', use: 'Padel Snipe, Écho et Post-it campus', short: 'Snipe, Écho, Post-it' },
  { name: 'Stripe', use: 'les abonnements de Padel Snipe', short: 'abonnements de Snipe' },
  { name: 'Vercel', use: 'la mise en ligne d’Écho et de Post-it campus', short: 'Écho, Post-it en ligne' },
  { name: 'three.js', use: 'le monde de ce site', short: 'le monde de ce site' },
]
/** Sous la grille : le reste du sac, sans projet précis à citer. Tout est dans son CV ou dans la pile d'un projet. */
export const TOOLS_MORE = ['Canva', 'Suite Adobe', 'Excel', 'Tableau', 'Looker Studio', 'n8n', 'WordPress', 'SEObserver', 'GitHub', 'React', 'BullMQ', 'Railway', 'Playwright']
