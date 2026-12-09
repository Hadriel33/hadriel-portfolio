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

## Carte de joueur (section CV, `src/player.ts`), calculée au chargement

Aucune note n'est inventée. Chaque statistique compte les **travaux du site qui citent la compétence** dans leurs étiquettes, sur 12 travaux : les 6 projets de la matrice (champ `skills` de `src/dossiers.ts`) et les 6 « autres travaux » (champ `tag` de `src/content.ts`, découpé sur « · »). Le calcul est refait par le code à chaque chargement : si une étiquette change, la carte change.

| Statistique | Étiquettes comptées | Résultat au 09/12/2026 |
|---|---|---|
| Data | Data | 5 : Écho, Rhinov, Nexta, BricoMax, M1 Data |
| UX/UI | UX/UI, UX / UI, UX, DA | 4 : Smash (DA), Post-it campus, Audit MaCoque (UX), Orchestre à l'École |
| Tech | Tech | 6 : Padel Snipe, Écho, Smash, Post-it campus, Village Vivant, padel-bot |
| Marketing | Marketing, SEO, GEO, Ads, CRM | 5 : Padel Snipe, Rhinov, Audit MaCoque, Nexta, BricoMax |
| IA | IA | 3 : Écho, Post-it campus, Audit MaCoque |
| Sport et gaming | Sport, Gaming, Game design | 3 : Smash, Village Vivant, padel-bot |

Limite assumée : c'est un comptage d'étiquettes, pas une mesure de niveau. Village Vivant fait parler ses villageois avec Claude Haiku mais n'a pas l'étiquette IA : il n'est pas compté en IA. La liste exacte s'affiche sous la carte.

## Boîte à outils (`TOOLS` dans `src/content.ts`)

Chaque outil et son usage reprennent une mention déjà présente dans `src/content.ts` ou `src/dossiers.ts` (piles des projets, `AI_STEPS`, `AI_STACK`, `MORE`, CV). Aucun chiffre n'y figure.
