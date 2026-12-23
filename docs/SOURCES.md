# Sources des chiffres

| Chiffre | Source |
|---|---|
| Écho : AUC 0,84, fiabilité 64 % → 98 % (47 cas), 93 % (28/30), 59 % vs 18 % de retour | Deck et dossier « Écho pour Biped » (AI Week, déc. 2026), repo ia-week-biped |
| Post-it campus : 97 % vs 73 %, 94 % de modération, 10/10 arnaques bloquées, 4 000+ étudiants | Deck « Post-it campus », repo entraide-campus |
| Padel Snipe : 166 comptes au 23/12/2026 (l'ancien « ~190 » comptait 38 comptes de test et les siens), 5 langues, 81 articles, 60 clubs | repo padel-snipe |
| Smash : ~55 000 lignes, moteur 60 i/s, Glicko-2, saisons de 4 semaines | repo padel-snipe (apps/web/public/jeu) |
| Rhinov : 64 388 conversations, 7,06 % de conversion, 4,17/5 ; paid 35 % du trafic / 12 % des achats ; ×4,8 | Inventaire Compagnon IA, Insights ads |
| MaCoque : 15 000 commandes/mois, 6 constats, 8 axes | Audit MaCoque (nov. 2026) |
| CV | CV A4 fourni par Hadriel + Dossier professionnel (mai 2025) ; fiche et CV A4 : voir « Fiche CV » plus bas |

## Pages projet (dashboards, `src/dossiers.ts`), relevés du 8 déc. 2026

| Chiffre | Source et méthode |
|---|---|
| Padel Snipe : impressions Google 604 → 6 898, position 36,9 → 24,9, pages indexées 32/108 → 110/295 | Search Console, 28 jours glissants, relevés du 03/06 et du 02/11/2026 (repo padel-snipe, `docs/seo/SEO_STRATEGY.md`, section 14) |
| Padel Snipe : domaines référents 17 → 33, lien Corriere della Sera | SEObserver, 01/07 et 03/11/2026 (même fichier) |
| Padel Snipe : « padel snipe » position 1,2 (86 % de clics), « playtomic bot » 1,6, article bot 875 impressions et 60 clics | `GSC_SNAPSHOT.md` du 03/11/2026 |
| Padel Snipe : 81 articles (30 en, 26 fr, 17 es, 8 it), site en 5 langues | Comptage des fichiers MDX de `apps/web/src/content/blog/*` et de `apps/web/messages/*.json` |
| Padel Snipe : présence Brave Search 0/12 (07/05) → 16/18 (07/12) | Relevé hebdomadaire `AI_MENTIONS_LOG.md` ; panel passé de 12 à 18 requêtes le 03/08 |
| Padel Snipe : 21 robots d'IA autorisés, llms.txt, JSON-LD (FAQPage 19 questions…), 7 400+ clubs ouverts en CC-BY | `padelsnipe.com/robots.txt`, `/llms.txt` et code de la page d'accueil, lus le 08/12/2026 |
| Padel Snipe : Lighthouse bureau SEO 100, accessibilité 96, bonnes pratiques 96, performance 91 ; mobile SEO 100, accessibilité 100, performance 54 | Lighthouse 12 sur `padelsnipe.com/fr`, lancé le 08/12/2026 depuis le conteneur de travail |
| Padel Snipe : 2 992 commits, 1 417 PR fermées | API GitHub (`Link: rel="last"` avec `per_page=1`), 08/12/2026 |
| Padel Snipe : ≈ 10 100 cas de test dans 904 fichiers, 41 workers, 219 migrations | Comptage `it(` / `test(` dans les `*.test.ts(x)` d'apps et packages ; `apps/worker/src/workers/*.worker.ts` ; `supabase/migrations` |
| Padel Snipe : 0,43 s de verrouillage médian | Publié dans `llms.txt` (relevé du 22/10/2026) |
| Padel Snipe : pubs Meta | Dispositif seulement (plan de marquage, règle de CAC), `docs/growth/ADS_LAUNCH_2026-09.md` : aucun résultat publié |
| Écho : 93 % (28/30) sur jeu de test séparé, série des 11 passages, 0,50 centime par tâche réussie, 48 % vs 83 %, 25 % vs 6 % | `ia-week-biped/docs/CHIFFRES.md` (03/12/2026). Le « 98 % » des versions précédentes du site venait du jeu de développement, flatteur par construction : remplacé par 93 % |
| Smash : 55 453 lignes de JS, 169 cas de test du serveur de jeu | Comptage dans `apps/web/public/jeu` et `apps/game-server`, 08/12/2026 |
| Captures padelsnipe.com | Playwright sur le site en ligne, 08/12/2026, bandeau promotionnel masqué ; la section témoignages (prénoms de clients) n'est pas reprise |
| Padel Snipe : clubs actifs par plateforme, Playtomic 6 814 (26 pays), Anybuddy 766 (2 pays), Playbypoint 347 (39 pays), total 7 927 | padelsnipe.com, section des plateformes, capture du 08/12/2026 (`public/shots/snipe/mobile-09.webp`) |

## Nouveaux projets de la matrice (v5, relevés du 9 déc. 2026)

Règle de confidentialité : aucun nom de personne réelle, aucune donnée client brute, aucun e-mail, aucune clé. Seulement des chiffres agrégés déjà présents dans les livrables. Le dirigeant de Nexta n'est désigné que comme « le DG ».

| Chiffre | Source et méthode |
|---|---|
| Village Vivant : 117 820 lignes de Java dans 471 fichiers | Comptage des fichiers `.java` du dépôt simscraft (`src/`), 09/12/2026 |
| Village Vivant : 15 applis dans le téléphone INoiz | Dépôt simscraft, `NARRATIF_INOIZ.md` |
| Village Vivant : 10 caractères, affinité de -100 à +100, élections tous les 28 jours | Dépôt simscraft, `PLAN.md`, partie 1 |
| Village Vivant : 282 plans de bâtiments importés | Dépôt simscraft, `ETAT_NUIT.md` (commit ec5c80e) |
| Village Vivant : plafond Claude 0,50 $ par heure et 3 $ par jour ; coût estimé 0,6 $ (Haiku) et 12 $ (Sonnet) par mois pour 2 joueurs et 3 h par jour | Dépôt simscraft, `LISEZMOI.txt` (« Combien ça coûte ? ») ; estimation sur tarifs publics, pas une facture |
| Village Vivant : captures | Captures du jeu dans le dépôt simscraft, recadrées ; écartées : celles qui montrent le pseudo du joueur ou des villageois aux noms de personnes possiblement réelles, et la légende de débogage |
| Nexta : 27 sources (Shopify 9, GA4 et Looker Studio 8, Meta Ads 6, brief et pitch 2, Google Ads 1, enquête client 1) | Dépôt Nexta, `data/sources.json`, regroupé par plateforme (livré le 21/05/2026) |
| Nexta : 12 Skills (Data Analyst 6, SEO 3, B2B 3) dans 3 routines | Dépôt Nexta, `data/skills.json` et `CLAUDE.md` (routines) |
| Nexta : 28 actions sur 90 jours (12, 7, 9 par phase) | Dépôt Nexta, `data/roadmap.json`. Une page du cockpit dit 26 : on garde le décompte du fichier de données |
| Nexta : 20 € par mois (Claude Pro), aucune clé d'API payante, 13 pages | Dépôt Nexta, README (stack technique) et dossier `dashboard/` |
| Nexta : captures | Cockpit et pitch du dépôt Nexta, recadrés pour écarter le nom du DG, les budgets et tout chiffre de ventes. Pas de lien vers le cockpit en ligne : il affiche ces données |
| Orchestre à l'École : 6 paliers de 30 € à 1 500 €, coût après réduction de 66 % (10,20 € à 510 €), 6 couches d'instruments | Prototype de jauge, dépôt lp-oae, `jaugedons.html` (tableau des paliers, `LAYER_LABELS`) |
| Orchestre à l'École : parcours en 5 étapes du CE2 au CM2, 6 activations | Landing de campagne, dépôt lp-oae, `index.html` |
| Orchestre à l'École : menu en 5 rubriques | Dépôt menu-oae, `index.html` (`NAV_ITEMS`) |
| Orchestre à l'École : captures | Playwright sur les pages des dépôts lp-oae et menu-oae, 09/12/2026. Les chiffres de l'association (nombre d'enfants, d'orchestres) ne sont pas présentés comme des résultats d'Hadriel ; témoignages et mur de donateurs écartés |

## Rhinov et Smash enrichis (relevés du 9 déc. 2026)

Sources lues en lecture seule : Drive et Gmail professionnels d'Hadriel, dépôt padel-snipe. Aucun document n'est copié dans le dépôt. Aucun nom de collègue, de client ni d'adresse e-mail, aucune URL interne. Seuls les chiffres produits ou écrits par Hadriel sont repris ; les chiffres d'autres membres de l'équipe cités dans les réponses aux mêmes e-mails sont écartés.

| Chiffre ou fait | Source (titre, date) et ce qu'elle appuie |
|---|---|
| Rhinov : rôle « Product owner en alternance », depuis 2024 (stage puis alternance) | CV A4 (déjà dans `CV`, `src/content.ts`) |
| Rhinov : 127 tickets de recette de la refonte, 115 validés, 12 à faire ; par page : accueil 25, page réalisation 16, Notre offre 13, Nos tarifs 12, Book light 12, Pièce 10, Menu 10 (9 + 1), Transverse 9, autres 20 (10 rubriques de 1 à 5 tickets) | Feuille Drive « Recap_recette_rebranding », tenue par Hadriel, modifiée le 04/06/2026. Total recompté : 127 |
| Rhinov : grille de KPI, « chaque KPI = une décision » ; seuils : clic « Démarrer mon projet » < 5 %, accueil vers Nos tarifs < 25 % (KPI ultime), ajout au panier sur Nos tarifs < 8 %, « Continuer sans option » > 60 %, paiement lancé après les options < 70 %, rebond des pages SEO > 70 %, Nos réalisations vers Nos tarifs < 15 % | Fichier Drive « KPIs_rebranding_Rhinov.xlsx », d'Hadriel, 04/06/2026. Le nombre total de KPI de la grille n'est pas affiché (décompte incertain) |
| Rhinov : cahiers des charges desktop et mobile de l'accueil, de « Notre offre » et de « Nos réalisations » | E-mails hebdomadaires d'Hadriel au Product Owner, « Résumé des sujets », 10/10/2025 et 24/12/2025 |
| Rhinov : refonte en ligne en juin 2026 | Fichiers de recette et de KPI du 04/06/2026 et échanges sur les redirections après la refonte (juin 2026) |
| Rhinov, blog : 2 109 anciennes adresses testées une à une (sitemap, WordPress, pages vues dans GA sur 90 jours), destination de chacune, catégories et RSS repris ; serveur de l'accueil du blog 0,4 s contre 4,7 s avant correction ; 87 articles « Pour les pros » ; point de départ GA4 du 24/08 au 23/11/2026 : 72 807 visites organiques B2C et 1 048 pros, 215 visites du canal « AI Assistant », 79 s B2C (90 s depuis Google) et 60 s pros, 1,36 et 1,30 pages vues, 8 695 et 51 événements clés | E-mail d'Hadriel à l'équipe « Nouveau blog : 2 décisions à prendre (blog pro, barre du bas) + les KPIs », 25/11/2026 |
| Rhinov, blog : 98 articles recettés | Déjà sur le site (`did` de Rhinov dans `src/content.ts`), livrables Rhinov |
| Rhinov, Mon Salon de Noël : piloté par Hadriel, en production en novembre 2026 | E-mail d'annonce de mise en production du Product Owner, 05/11/2026 (« qui a piloté l'expérience ») |
| Rhinov, plan de marquage V2 : 25 actions décrites, 12 paramètres GA4 à déclarer, 3 langues (FR, ES, IT), 6 collections, un événement `diagnostic_deco` filtré par `diag_type`, e-commerce `select_item` / `add_to_cart` aligné sur le Coach Cadeaux, adresse e-mail jamais envoyée ; validé par le partenaire le 23/11/2026 | Deck Drive « Plan marquage - Diagnostic Déco NOEL - V2 », d'Hadriel, modifié le 24/11/2026 ; fil Gmail de validation avec l'équipe tracking du partenaire (10/11 au 23/11/2026). Actions recomptées sur la liste du deck |
| Rhinov, Coach Cadeaux : 32 retours triés, MVP 26, À vérifier 5, Lot 2 1, avec la légende des trois catégories | Feuille Drive « Coach Cadeaux - Retours MDM recette (MVP / Lot 2) », triée par Hadriel, 03/11/2026 |
| Rhinov, Coach Cadeaux en production | E-mail du Product Owner, 09/11/2026 |
| Rhinov, IA Déco : 12 évolutions, P1 4, P2 5, P3 3 ; pop-in de l'offre à la limite d'usage en P1 (gain élevé, complexité faible) | Deck Drive « Évolutions IA rhinov » (« Évolutions IA 05/26, cahier des charges »), d'Hadriel, 17/06/2026 |
| Rhinov : outils (GA4, GTM, Clarity, Search Console, Strapi, WordPress, Figma, Redmine, Power BI) | Cités dans les documents ci-dessus (plan de marquage, e-mail du blog, compte rendu du POC Strapi du 01/07) et dans la pile déjà en ligne |
| Smash : contacts dans le tamis 59 % → 99 % (v11), PARFAIT 39 % → 73 % pour le robot précis, arrêt 0,97 s → 0,19 s ; 20 coups, 10 terrains (5 + 5 ajoutés le 28/09), 20 ensembles de 6 pièces, 13 pistes CC0, modes carrière, tournoi, défi du jour, exhibition, langues fr, en, es ; lancé le 26/09/2026 | Repo padel-snipe, `docs/padel-pixel/README.md`, section « Où on en est » (26/09 au 19/10/2026) |
| Smash : cibles du calibrage 8 à 11 frappes par point, 13,5 à 15 s, 62 % pour la paire au service, niveaux P25 à PRO | Même fichier, section « Plan », et `docs/NIVEAUX_STATS.md`. Ce sont des cibles tirées des chiffres pros, pas des résultats mesurés du jeu |

Trouvé mais écarté : la situation de l'entreprise évoquée en réunion (confidentiel) ; les chiffres GA4 et Clarity d'un collègue en réponse à l'e-mail du blog ; les comptages de clics Clarity d'une analyse de page (correspondance incertaine entre zones et chiffres) ; une synthèse des conversations IA aux cellules en erreur ; les volumes et coûts hebdomadaires du Compagnon IA (semaine de référence incertaine) ; les prix de l'offre B2B du partenaire ; le nombre d'actions suivies en V1 (relevé sur des diapositives archivées, pas sûr) ; toute URL de partenaire ou de recette.

## Carte de joueur et domaines de la fiche CV (`src/player.ts`), calculés à l'exécution

Aucune note n'est inventée. Chaque statistique compte les **projets du site qui citent le domaine** dans leurs étiquettes (champ `skills` de `src/dossiers.ts`). La liste des projets est lue dans `PROJECTS` (`src/content.ts`) à chaque chargement, dans l'ordre de la matrice (`ORDER`) : un projet ajouté, retiré ou réétiqueté change la carte sans autre retouche. Les « autres travaux » (`MORE`) ne comptent plus : ils quittent le site (brief v5, point 9) et le calcul ne les lit pas.

Méthode : les étiquettes sont comparées sans casse, sans accents et sans espaces autour de « / » (« UX / UI » = « UX/UI »). Un projet compte une fois par domaine, même s'il a plusieurs étiquettes du domaine. Une étiquette absente de la table n'est comptée nulle part.

| Domaine | Étiquettes comptées (table `DOMAINS`) |
|---|---|
| Produit | Produit, Product, Roadmap |
| Data | Data, Analytics, BI, SQL, Dashboard(s), Scoring |
| UX/UI | UX/UI, UX, UI, DA, Design, Figma |
| Tech | Tech, Code, Dev |
| Marketing | Marketing, SEO, GEO, Ads, CRM, Growth, Acquisition |
| IA | IA, AI, LLM, Agent |
| Sport et gaming | Sport, Gaming, Game design, Jeu, Jeu vidéo, Padel |

Résultat au 09/12/2026, sur les 6 projets alors en ligne (les 3 projets qui arrivent, Village Vivant, Nexta et Orchestre à l'École, s'ajouteront d'eux-mêmes avec leurs étiquettes) :

| Domaine | Projets |
|---|---|
| Produit | 4 : Padel Snipe, Écho, Post-it campus, Rhinov |
| Data | 2 : Écho, Rhinov |
| UX/UI | 3 : Padel Snipe Smash (DA), Post-it campus, Audit MaCoque (UX) |
| Tech | 4 : Padel Snipe, Écho, Padel Snipe Smash, Post-it campus |
| Marketing | 3 : Padel Snipe (SEO, GEO, Ads), Rhinov (CRM, Ads), Audit MaCoque (CRM) |
| IA | 3 : Écho, Post-it campus, Audit MaCoque |
| Sport et gaming | 1 : Padel Snipe Smash (Game design) |

Depuis le 09/12/2026 (enrichissement de la page), Rhinov porte aussi les étiquettes IA et SEO : il compte en IA, et en Marketing comme avant.

Limites assumées : c'est un comptage d'étiquettes, pas une mesure de niveau. Padel Snipe est un produit de padel mais ne porte pas l'étiquette Sport : il n'est pas compté en Sport et gaming. « Stratégie » (Audit MaCoque) n'entre dans aucun domaine. La liste exacte des projets s'affiche à côté de la carte et dans la ligne d'état de la fiche quand on choisit un domaine.

## Fiche CV (`CV` dans `src/content.ts`)

Le statut, les expériences, la formation, les certifications et les intérêts viennent du CV A4 fourni par Hadriel. Deux lignes de compétences ont été ajoutées en v5 pour couvrir les domaines de la fiche, sans rien inventer : « IA » reprend `AI_SYSTEMS` et l'ancienne liste `AI_STACK` (Claude Code, API Claude, Vercel AI SDK, MCP, n8n, bancs d'évaluation) ; « Sport et gaming » reprend les projets (Padel Snipe, Padel Snipe Smash en WebGL, Village Vivant en Java). Les outils de la ligne « Outils » sont tous déjà cités dans ces lignes. Les légendes de la raquette reprennent les chiffres de `PROJECTS` (Padel Snipe : ~190 comptes ; Smash : 55 000 lignes) ; la raquette ne reste que dans `cv.html`.

Passage recruteur (16 déc. 2026, `docs/AUDIT_RECRUTEUR.md`) : les textes des expériences Rhinov et Padel Snipe reprennent des chiffres de `dossiers.ts` (127 tickets de recette, refonte en ligne en juin 2026, grille de KPI, plan de marquage de 25 actions en 3 langues, 2 109 anciennes adresses, 64 388 conversations ; 2 992 commits, ×11 impressions Google, ~190 comptes). La ligne « Développement » (CV A4 seulement, `print: true`) liste des outils déjà cités dans les piles des projets et dans `TOOLS`. Le mot « motion » renvoie à ce site (three.js, `TOOLS`) ; « dashboards et cockpit » au cockpit de Nexta (13 pages, `dossiers.ts`). Les projets du CV A4 affichent leur ligne de carte (`line`).

Fiche de personnage de la section `#cv` (`src/cvsheet.ts`, 9 déc. 2026) : les frises de l'onglet Expérience et de l'onglet Formation sont tracées depuis les dates du CV, sans rien ajouter. « auj. » est placé à décembre 2026 ; « · N mois » donne la durée ; une année seule (L1 2021, bac 2019) est un point, pas une durée. Aucun niveau ni jauge : les cases de domaines renvoient au comptage de `src/player.ts` ci-dessus.

## Graphique à manipuler des projets (`src/iadata.ts`, 22 déc. 2026)

L'ancienne section IA de l'accueil répétait les projets : elle est retirée. Son graphique interactif vit maintenant dans cinq pages projet (Écho, Nexta, Village Vivant, Post-it campus, Padel Snipe), en tête du tableau de bord. Les séries sont lues directement dans `src/dossiers.ts` ; celles qu'il montre sont retirées des volets (`HIDDEN`), pour ne rien dire deux fois.

- Écho : les « cas sur 30 » sont le pourcentage rapporté aux 30 cas du jeu séparé. Le seuil est un outil d'exploration : aucun texte ne dit que 90 % est le seuil réel.
- Village Vivant : **calcul**, dit comme tel à l'écran (0,50 $ par heure, bornés par le plafond du jour, 3 $ dans le mod).
- L'axe part toujours de zéro.

## Décisions (`src/decisions.ts`, 22 déc. 2026)

Une décision par projet, tirée d'un document daté. Quand aucun résultat n'est mesuré, le texte le dit. Orchestre à l'École et Audit MaCoque n'ont pas de bloc : aucune raison n'est écrite dans leurs dépôts.

| Projet | Document d'origine | À savoir |
|---|---|---|
| Padel Snipe | dépôt padel-snipe, `docs/product/SNIPE_OFFERT.md` (15 et 16/10/2026) ; lancement du 17/10 : `docs/design/PARCOURS_ACTIVATION.md` | le nombre de comptes n'est pas affiché ; effectif trop petit pour conclure |
| Padel Snipe Smash | `docs/padel-pixel/docs/TOURNOIS.md` (19/10/2026) | « Un écran de plus à maintenir » est ma formulation |
| Écho | dépôt ia-week-biped, `docs/donnees/09_base_clients_biped.md` (01/12/2026) : AUC 0,51 puis 0,84 sur 92 clients | les taux de retour qui se sont inversés ne sont pas affichés (données de Biped) ; signaux choisis sur les mêmes clients, c'est dit |
| Post-it campus | dépôt entraide-campus, `docs/IA-DEFENSE.md`, `docs/ia/evaluation-moderation.md` (01/10/2026) | 0 annonce normale freinée sur 16 traitées ; 4 autres sont restées en attente (panne du service) |
| Village Vivant | dépôt simscraft, `PLAN.md` (« Règle d'or », test de retrait 307 sur 307) | |
| Nexta | dépôt Nexta, `docs/L5-b2b-praticiens.md` (cycles de vente ; 33 testeurs sur 50 passés par un kiné ou un ostéo) | aucun chiffre financier |
| Rhinov | échange d'e-mails des 25/11 et 03/12/2026 | aucun nom de collègue |

## Arrêts de la marche (`STATIONS`, `src/journey.ts`)

Data : décision d'Écho ci-dessus. UX/UI : `PARCOURS_ACTIVATION.md` (relier son compte dans le parcours, 15/10/2026). Tech : `TOURNOIS.md`. Marketing : `L5-b2b-praticiens.md`. IA : pas de fait chiffré, une position. Textes revus le 22 déc. (deuxième passe).

## Ce que je confie à l'IA (`src/partage.ts`, 22 déc. 2026)

Huit situations, chacune tirée d'une règle écrite dans un dépôt. Les raisons sont des règles, pas des résultats.

| Situation | Règle d'origine |
|---|---|
| Relance à un client ; remise | ia-week-biped, `CLAUDE.md` (« Un envoi sans validation humaine », jamais) et `docs/METHODE.md` (5 interdits vérifiés en code avant l'appel au modèle, dont prix et remise) |
| Annonces « Pour moi » ; annonce suspecte | entraide-campus, `docs/ia/evaluation-matching.md` (repli sur le classement par règles) et `docs/IA-DEFENSE.md` (masquée, jamais supprimée par l'IA) |
| Bug en production ; cause d'un échec | padel-snipe, `CLAUDE.md`, « Avant de livrer un correctif », règles 2 et 6, et « jamais merger une PR dont la CI est rouge » |
| Villageois | simscraft, guide d'installation (plafond de dépense) |
| Synthèse du lundi | Nexta, `CLAUDE.md` (routines, digest du lundi) |

## Le sac (`TOOLS` et `TOOLS_MORE`, `src/content.ts`)

22 outils avec leur projet, 13 autres cités sans usage précis. Ajouts demandés par Hadriel le 22 déc. : Redmine (tickets et sprints ; il est l'auteur de tickets du blog, e-mails de nov. 2026), Trello (cité dans ses points hebdomadaires de 2025), Dialog Insight (« les e-mails CRM de Rhinov » : usage confirmé par lui le 22 déc. : scénarios automatisés selon des paramètres et des conditions, modifications d'e-mails, « rien de spé »). Power BI, Tag Manager, Clarity, Strapi, Shopify, Google Ads, Meta Ads : pile des projets Rhinov et Nexta (`dossiers.ts`, `content.ts`). « Aussi dans le sac » : son CV d'origine et les piles des projets.

## Le voyageur (v6)

- Corps et animations : « Universal Animation Library » (version gratuite) de Quaternius, licence CC0 1.0, copie au format glTF publiée sur GitHub (J-Ponzo/gltf-universal-animation-library). Quatre animations gardées : repos, marche, repos avec une torche, ramasser. Converti en glTF JSON (`public/models/voyageur.json`). Les vêtements, la capuche, la lanterne, la lame, la cape et le serpent sont faits pour ce site.
- Les lignes des cinq stèles reprennent des chiffres déjà sourcés : 64 388 conversations du Compagnon IA (`dossiers.ts`, Rhinov) ; jauge de don et parcours d'un élève en 5 étapes, rôle « UX/UI et prototypes codés » (`dossiers.ts`, Orchestre à l'École) ; 117 820 lignes de Java dans 471 fichiers (`dossiers.ts`, Village Vivant) ; ×11 impressions Google en 5 mois (`dossiers.ts`, Padel Snipe, Search Console) ; Écho 93 % (28 sur 30) (`dossiers.ts`, Écho).

## Sources affichées et fichiers d'origine (15 déc. 2026)

Sur le site, une source se lit en français courant, avec sa date : aucun chemin de fichier, aucun nom de dépôt. La référence précise reste ici. Clé : constante de `src/dossiers.ts` quand il y en a une, sinon le projet.

| Libellé affiché | Fichier ou document d'origine |
|---|---|
| Google Search Console, relevés du 3 juin et du 2 nov. 2026 (`GSC`) | dépôt padel-snipe, `docs/seo/SEO_STRATEGY.md`, section 14 |
| Google Search Console, 28 jours au 2 nov. 2026, relevé du 3 nov. | dépôt padel-snipe, `GSC_SNAPSHOT.md` du 03/11/2026 |
| Mon relevé hebdomadaire dans Brave Search, mai à déc. 2026 (`BRAVE`) | dépôt padel-snipe, `AI_MENTIONS_LOG.md` |
| SEObserver, relevés du 1er juil. et du 3 nov. 2026 | dépôt padel-snipe, `docs/seo/SEO_STRATEGY.md` |
| Comptage des articles du blog de Padel Snipe, 8 déc. 2026 | fichiers MDX de `apps/web/src/content/blog/*` |
| padelsnipe.com, consignes aux robots, pages pour les IA et code de l'accueil, lus le 8 déc. 2026 | `padelsnipe.com/robots.txt`, `/llms.txt`, `/llms-full.txt` et code de la page d'accueil |
| Lighthouse 12 sur padelsnipe.com/fr, mesuré le 8 déc. 2026 (`LH`) | rapport Lighthouse lancé depuis le conteneur de travail |
| GitHub et code de Padel Snipe, 8 déc. 2026 (`GH`) ; « … médiane publiée sur padelsnipe.com (relevé du 22 oct. 2026) » | API GitHub (`Link: rel="last"`, `per_page=1`) ; comptage des `*.test.ts(x)` ; `llms.txt` pour les 0,43 s |
| Comptage dans le code de Padel Snipe, 8 déc. 2026 (schéma de l'architecture) | dépôt padel-snipe : `apps/`, `packages/`, `supabase/migrations` |
| Guide de lancement des pubs Meta de Padel Snipe, 20 sept. 2026 (et « section 6 ») | dépôt padel-snipe, `docs/growth/ADS_LAUNCH_2026-09.md` |
| Comptage du code JavaScript du jeu, 8 déc. 2026 | dépôt padel-snipe, `apps/web/public/jeu` |
| Code du serveur de jeu ; Code du jeu et du serveur de jeu (8 déc. 2026) | dépôt padel-snipe, `apps/game-server` et `apps/web/public/jeu` |
| Journal de développement du jeu, « Où on en est », du 26 sept. au 19 oct. 2026 (`SMASH_DOC`) | dépôt padel-snipe, `docs/padel-pixel/README.md` |
| Journal de développement du jeu, section « Plan », et grille des niveaux tirée des chiffres pros | même fichier, section « Plan », et `docs/NIVEAUX_STATS.md` |
| Bilan chiffré d'Écho (tests, score, coûts), 3 déc. 2026 (`ECHO`) ; Bilan chiffré d'Écho, 3 déc. 2026 (section IA, « Valider ») | dépôt ia-week-biped, `docs/CHIFFRES.md` |
| Rapport de tests d'Écho, 3 déc. 2026 (section IA, « Mesurer ») | dépôt ia-week-biped, `docs/CHIFFRES.md`, jeu de test séparé et série des versions |
| Deck de présentation de Post-it campus ; Deck Post-it campus | deck « Post-it campus », dépôt entraide-campus |
| Comptage du code Java de Village Vivant, 9 déc. 2026 (`VV_CODE`) | fichiers `.java` du dépôt simscraft (`src/`) |
| Notes de conception de Village Vivant, le téléphone INoiz | dépôt simscraft, `NARRATIF_INOIZ.md` |
| Plan de conception de Village Vivant, partie 1 (et « Règle d'or ») | dépôt simscraft, `PLAN.md` |
| Journal de chantier de Village Vivant (et « étape 1 ») | dépôt simscraft, `ETAT_NUIT.md` (commit ec5c80e) |
| Notes sur les filières de Village Vivant et capture d'une chaîne à trois maillons | dépôt simscraft, `FILIERES.md` et `captures-filieres/chaine_trois_maillons.png` |
| Guide d'installation de Village Vivant, partie IA ; « Combien ça coûte ? » (pages projet et section IA, « Plafonner ») | dépôt simscraft, `LISEZMOI.txt` |
| Livrables de Nexta, 21 mai 2026 (`NX`) | dépôt Nexta, `data/sources.json`, `data/skills.json`, `data/roadmap.json` |
| Inventaire des sources de Nexta, regroupé par plateforme | dépôt Nexta, `data/sources.json` |
| Présentation de Nexta (conformité) et description de la chaîne de traitement | dépôt Nexta, `README` (conformité) et `data/pipeline.json` |
| Présentation technique de Nexta | dépôt Nexta, `README` (stack technique) |
| Présentation de Nexta et pages du cockpit | dépôt Nexta, `README` et dossier `dashboard/` |
| Feuille de route de Nexta | dépôt Nexta, `data/roadmap.json` |
| Cockpit Nexta, page Roadmap | dépôt Nexta, `dashboard/roadmap.html` |
| Consignes de travail de Claude pour Nexta, la chaîne de bout en bout | dépôt Nexta, `CLAUDE.md`, « Pipeline E2E » |
| Consignes des routines et liste des Skills de Nexta ; Liste des Skills de Nexta et consignes des routines (section IA, « Automatiser ») | dépôt Nexta, `CLAUDE.md` (routines) et `data/skills.json` |
| Prototype de la jauge de dons, grille des paliers (`OAE_J`) | dépôt lp-oae, `jaugedons.html` (tableau des paliers, `LAYER_LABELS`) |
| Page de la campagne de dons d'Orchestre à l'École (`OAE_L`) | dépôt lp-oae, `index.html` |
| Prototype du menu d'Orchestre à l'École | dépôt menu-oae, `index.html` (`NAV_ITEMS`) |
| Récap de recette de la refonte, suivi tenu par Hadriel, 4 juin 2026 (`RH_RECETTE`) | feuille Drive « Recap_recette_rebranding » |
| Grille « KPIs rebranding » écrite par Hadriel, 4 juin 2026 (`RH_KPI`) | fichier Drive « KPIs_rebranding_Rhinov.xlsx » |
| E-mail d'Hadriel à l'équipe, « Nouveau blog : 2 décisions à prendre », 25 nov. 2026 (`RH_BLOG`) | Gmail professionnel, e-mail du 25/11/2026 |
| Plan de marquage V2 du diagnostic déco de Noël… validé le 23 nov. 2026 (`RH_NOEL`) | deck Drive « Plan marquage - Diagnostic Déco NOEL - V2 » et fil Gmail de validation |
| Coach Cadeaux, retours de recette du partenaire triés par Hadriel, 3 nov. 2026 (`RH_COACH`) | feuille Drive « Coach Cadeaux - Retours MDM recette (MVP / Lot 2) » |
| Deck « Évolutions IA 05/26, cahier des charges », 17 juin 2026 (`RH_EVOL`) | deck Drive « Évolutions IA rhinov » |
| Étude « Insights ads » de Rhinov | document « Insights ads » (livrables Rhinov) |

Règle d'écriture : le jour reste collé à son mois à l'affichage (`srcHTML` dans `src/charts.ts`).


Libellés raccourcis le 22 déc. 2026 (le détail reste ici) : « Mon e-mail à l'équipe sur le nouveau blog » = « Nouveau blog : 2 décisions à prendre », 25/11/2026 ; « Mon plan de marquage V2 » = diagnostic déco de Noël, validé par le partenaire le 23/11/2026 ; « Bilan chiffré d'Écho » = `docs/CHIFFRES.md` ; « Mon relevé hebdomadaire dans Brave Search » = `AI_MENTIONS_LOG.md`, 12 puis 18 recherches commerciales.

## Pages projet : récits et choses à manipuler (22 déc. 2026)
Récits (`src/recits.ts`) : mêmes faits que `dossiers.ts` et `content.ts`, remis en phrases ; chaque chiffre mis en avant porte son renvoi. Choses à manipuler (`src/essais.ts`) :
| Projet | D'où ça vient |
|---|---|
| Padel Snipe | 0,43 s : médiane publiée sur padelsnipe.com (22 oct. 2026). Les terrains, l'heure et la vitesse des autres joueurs sont une mise en scène |
| Post-it campus | huit annonces de `ia-eval/annonces.json` (entraide-campus) ; « 20 à problème sur 40, toutes repérées » : `docs/ia/evaluation-moderation.md` |
| Village Vivant | formule et libellés de `VillagerLife.java` (computeMood, moodLabel), bonus de `Personality.java`, répliques de `Lines.java` (simscraft) |
| Nexta | les 27 sources par origine : inventaire des sources |
| Orchestre à l'École | paliers, réduction de 66 % et code sonore de `lp-oae/jaugedons.html` |
| Rhinov | seuils de la grille « KPIs rebranding » ; les valeurs de départ sont des exemples, et c'est écrit |

## Images des pages projet (22 déc. 2026)
- Rhinov : pages publiques de rhinov.fr (accueil, Notre offre, Nos réalisations), photographiées le 22 déc. 2026, fenêtre de newsletter et bulle de rendez-vous fermées. Opération de Noël avec Maisons du Monde : noel-chez-moi.rhinov.fr, même jour. **Hadriel confirme avoir l'accord et tous les droits (22 déc. 2026).**
- Écho : captures du dépôt ia-week-biped (`docs/etapes/finales`), noms fictifs (règle de `docs/DEMO.md`). Le nombre de clients de Biped est coupé ; les écrans de prix et de réglages ne sont pas montrés (données internes).
- Post-it campus : pages publiques de entraide-campus.vercel.app, 22 déc. 2026.

Orchestre à l'École : récit tiré de la page de campagne (`lp-oae/index.html`, sections « Deux mots, un double accord », parcours, activations). Brief introuvable le 22 déc. dans le Drive et les mails reliés (compte Rhinov) : pas de décision racontée tant qu'il n'est pas retrouvé.

## Passe du 23 déc. 2026 (rôle, résultats, disponibilité)
| Fait affiché | Source |
|---|---|
| Disponible en septembre 2027 | Hadriel, 23 déc. 2026 |
| Rhinov : nouveau blog en ligne le 17 déc. 2026, 768 articles repris, 0,4 s au lieu de 4,7 s | échange d'e-mails de l'équipe, 21 déc. 2026 (il y est cité comme ayant mené la migration avec le Product Owner) |
| Rhinov : 2 109 adresses retestées en production, 889 à la même adresse, 1 141 par une redirection, 78 par deux, 1 sans page | son e-mail du 22 déc. 2026. La place des cases à l'écran est tirée au sort |
| Rhinov : trois règles du tiroir d'options | son cahier des charges « Fiche produit évols », déc. 2025 ; noms et prix relevés sur rhinov.fr (salon) le 23 déc. 2026 |
| Padel Snipe : 6 990 affichages et position 23,5 sur 28 jours | relevé Search Console du dépôt, 22 déc. 2026 ; départ 604 en juin |
| Padel Snipe : 16 recherches sur 18 le 21 déc. | relevé hebdomadaire Brave du dépôt |
| Nexta : atelier de l'ESD, livré au DG | textes du cockpit Nexta |
| Audit MaCoque : en groupe, première piste écartée, 83 configurateurs, 102 améliorations | carnet de bord et liste du groupe, 17 déc. 2026. L'ancienne page (« Promesse tenue ») décrivait la piste abandonnée |

Les chiffres internes de Rhinov, les noms de collègues et les comptes rendus de réunion ne sont jamais repris.

## Clips des produits (23 déc. 2026, `public/films`)
| Clip | D'où il vient |
|---|---|
| snipe | la séquence « Comment ça marche » du site, lancé en local depuis le code (le site en ligne bloque les robots : protection respectée) |
| echo, echo-suite | les pages de démonstration d'Écho (`/demo-nuage`, `/demo-fiche`), en local : clients et comptes rendus inventés. Les nombres de clients et le prix n'apparaissent pas |
| campus | la page d'accueil publique de Post-it campus |
| rhinov | noel-chez-moi.rhinov.fr, page publique, jusqu'au choix de l'ambiance |
| oae | le prototype de la jauge (`lp-oae/jaugedons.html`) |
| smash-1 à 3 | clips marketing du jeu (`docs/padel-pixel/marketing/videos`), sans le son |
Le cockpit de Nexta n'est pas filmé : il affiche des chiffres financiers.

## Passe du 23 déc. 2026 (soir) : des résultats
Totaux lus dans la base de Padel Snipe, jamais une ligne nominative ; comptes de test et comptes d'Hadriel exclus.
| Fait | Source |
| --- | --- |
| 166 comptes ; 206 terrains réservés (hors annulés et libérés) pour 28 joueurs dans 26 clubs ; 13 en septembre, 50 en octobre, 54 en novembre, 70 du 1er au 23 décembre | tables `users` et `bookings`, 23/12/2026 |
| Essai offert : 11 premières réservations offertes et réussies depuis le 21/10, 5 abonnements ensuite | table `free_snipe_grants` (source `first`) |
| Coach cadeaux : 32 retours triés (26, 5, 1), outil public depuis le 09/11/2026 | feuille de tri ; `coachcadeaux.maisonsdumonde.com` |
| MaCoque : Hadriel tient la liste des améliorations et le carnet de bord | toutes les révisions du tableau sont de lui |
| Nexta : 169 cabinets trouvés et classés (109 à Paris le 21/05, 60 à Bordeaux le 22/05) | dépôt Nexta, `data/outputs/b2b-2026-05-2*` |

Nexta : on écrit « un tableau de bord qui se lit en quatre minutes », rien sur son usage après la livraison (non vérifié).
Aucun mot d'un partenaire n'est cité sans son accord écrit.
