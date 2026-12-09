# Sources des chiffres

| Chiffre | Source |
|---|---|
| Écho : AUC 0,84, fiabilité 64 % → 98 % (47 cas), 93 % (28/30), 59 % vs 18 % de retour | Deck et dossier « Écho pour Biped » (AI Week, déc. 2026), repo ia-week-biped |
| Post-it campus : 97 % vs 73 %, 94 % de modération, 10/10 arnaques bloquées, 4 000+ étudiants | Deck « Post-it campus », repo entraide-campus |
| Padel Snipe : ~190 comptes (01/12/2026), 5 langues, 81 articles, 60 clubs | repo padel-snipe |
| Smash : ~55 000 lignes, moteur 60 i/s, Glicko-2, saisons de 4 semaines | repo padel-snipe (apps/web/public/jeu) |
| Rhinov : 64 388 conversations, 7,06 % de conversion, 4,17/5 ; paid 35 % du trafic / 12 % des achats ; ×4,8 | Inventaire Compagnon IA, Insights ads |
| MaCoque : 15 000 commandes/mois, 6 constats, 8 axes | Audit MaCoque (nov. 2026) |
| CV | CV A4 fourni par Hadriel + Dossier professionnel (mai 2025) |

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

## Carte de joueur (section CV, `src/player.ts`), calculée au chargement

Aucune note n'est inventée. Chaque statistique compte les **projets de la matrice qui citent la compétence** dans leurs étiquettes (champ `skills` de `src/dossiers.ts`), sur 9 projets. Les « autres travaux » ont été retirés du site le 09/12/2026 (brief v5) et ne comptent plus. Le calcul est refait par le code à chaque chargement : si une étiquette change, la carte change.

| Statistique | Étiquettes comptées | Résultat au 09/12/2026 |
|---|---|---|
| Data | Data | 3 : Écho, Nexta, Rhinov |
| UX/UI | UX/UI, UX / UI, UX, DA | 4 : Smash (DA), Post-it campus, Orchestre à l'École, Audit MaCoque (UX) |
| Tech | Tech | 6 : Padel Snipe, Smash, Écho, Post-it campus, Village Vivant, Orchestre à l'École |
| Marketing | Marketing, SEO, GEO, Ads, CRM | 5 : Padel Snipe, Nexta, Orchestre à l'École, Rhinov, Audit MaCoque |
| IA | IA | 5 : Écho, Post-it campus, Village Vivant, Nexta, Audit MaCoque |
| Sport et gaming | Sport, Gaming, Game design | 2 : Smash, Village Vivant |

Limite assumée : c'est un comptage d'étiquettes, pas une mesure de niveau. La liste exacte s'affiche sous la carte.

## Boîte à outils (`TOOLS` dans `src/content.ts`)

Chaque outil et son usage reprennent une mention déjà présente dans `src/content.ts` ou `src/dossiers.ts` (piles des projets, `AI_STEPS`, `AI_STACK`, CV). Aucun chiffre n'y figure.
