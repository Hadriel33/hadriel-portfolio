# Process qualité du portfolio

Demande d'Hadriel (9 déc. 2026) : « organise-toi, va chercher des skills, des GitHub, de la veille, des méthodologies dans ce qu'on a déjà fait, entraîne-toi au bon process ». Ce fichier est ce process. Il se lit avant tout chantier sur le site et s'enrichit à chaque retour.

Il reprend ce qui a marché ailleurs :
- le pipeline qualité du jeu Padel Snipe Smash (`padel-snipe/docs/padel-pixel/docs/QUALITE.md`) : chaque retour devient une règle et, si possible, un contrôle automatique ; on se valide soi-même avant de montrer ;
- la méthode d'étape de l'IA Week Biped (`ia-week-biped/.claude/skills/nouvelle-etape`) : une phrase vérifiable, un plan court, une vérification par étape, tout documenter ;
- la veille DA de Padel Snipe (`padel-snipe/docs/design/VEILLE_DA_V2.md`) : on décortique le vrai code et les vraies images, jamais de supposition.

## 1. Le principe
1. **Un retour d'Hadriel ne revient jamais.** Il devient une ligne du tableau de la section 4, et un contrôle de `scripts/verifier.mjs` quand c'est mesurable.
2. **Hadriel tranche la direction, pas les détails.** Pour une idée nouvelle : 2 à 4 propositions avec une recommandation, puis on exécute jusqu'au bout. On ne lui demande jamais « est-ce que c'est bien fait ».
3. **On se valide avant de montrer** : contrôles automatiques, captures relues, note de critique d'au moins 8 sur 10.
4. **Rien inventer** : un chiffre vient de `src/dossiers.ts` ou `src/content.ts`, avec sa méthode dans `docs/SOURCES.md`.

## 2. Les étapes d'un chantier
1. **Cadrer.** Reformuler la demande en une phrase vérifiable. Relire `docs/BRIEF_V3.md`, le skill DA, ce fichier.
2. **Lire les références pour de vrai.** Une vidéo se télécharge et se lit image par image (planche de 8 images, plus une image en grand), pas seulement sa vignette. Un site se lit dans son code. Noter dans `docs/VEILLE.md` ce qu'on y voit et ce qu'on garde.
3. **Proposer** (si la direction est ouverte) : 2 à 4 pistes, chacune avec son idée, pourquoi, son piège. Une recommandation.
4. **Veille technique.** Pour chaque effet, les meilleures sources (dépôts GitHub, articles, démos) : technique clé, pièges de performance, licence. Fichier de travail : `docs/VEILLE_TECHNIQUE.md`.
5. **Construire.** Direction ouverte : plusieurs agents en compétition sur des copies séparées, même brief, même grille ; on garde la meilleure et on y greffe le meilleur des autres. Direction claire : un agent, ou soi-même. Jamais sur `main` en cours de route : sauvegarde sur une branche `wip/*`.
6. **Contrôler.** `npx tsc -p . --noEmit && npx vite build`, puis `npx vite preview --port 4180` et `node scripts/verifier.mjs http://localhost:4180/`. Zéro faute.
7. **Relire en images.** Captures bureau 1440 × 900 et mobile 390 × 844 de tout le parcours, transitions comprises (à mi-parcours, avec `?slow=25`), plus mouvement réduit. Grille de critique (`.claude/skills/da-monde-en-glyphes/references/critique.md`) et grille de la section 3. Skills d'appui : `ui-ux-pro-max` pour la revue d'interface, `dataviz` pour les dashboards.
8. **Livrer.** Critique notée dans `docs/CRITIQUES.md`, README et `docs/SUITE.md` à jour, commit en français, push sur `main`, aperçu republié depuis `dist/`. Message à Hadriel : ce qui a changé, ce qui est réel, les limites.

## 3. Grille de revue (toute capture)
- **On comprend** en 5 secondes où on est et ce qu'on peut faire.
- **Wow** : une seule idée forte par écran, finie jusqu'au détail (ombres, lumière, reflets, espaces de l'échelle 4 à 192).
- **Lisible** : aucun texte coupé, superposé ou couvert ; contraste suffisant ; mobile aussi soigné que le bureau.
- **Vrai** : chaque chiffre affiché garde sa source ; une mesure absente se dit.
- **Vivant** : la scène réagit au scroll et au curseur, sans gêner la lecture ; mouvement réduit respecté.
- **Léger** : une seule boucle par effet, suspendue hors écran, rien d'alloué à chaque image.

## 4. Retours d'Hadriel devenus règles

| Date | Retour | Règle | Contrôle automatique |
|---|---|---|---|
| 11/2026 | Pas fan de la mascotte masque | Zéro, personnage en pixels original | relu à la revue |
| 08/12 | « Pas trop Japon » | Aucun kanji, ni affiché ni en donnée morte | `verifier.mjs` (kanji) |
| 08/12 | Pas fan de la loupe qui révèle la 3D | Pas de loupe | relu à la revue |
| 08/12 | Fil d'Ariane en bas « ça ne se fait plus » | Pas de rail ni de minimap | relu à la revue |
| 08/12 | Pas fan des numéros | Pas de « 01 / 06 » ni de grand numéro | `verifier.mjs` (motif « 01 / 0x ») |
| 08/12 | Salle de contrôle pas claire | Un dashboard par projet, une idée par carte, chaque graphique sourcé | relu à la revue (skill `dataviz`) |
| 08/12 | « Il faut qu'on puisse comprendre » | Requête SQL lisible en entier, étiquettes ; le clavier marche sans consigne à l'écran (retour du 09/12) | relu à la revue (5 secondes) |
| 08/12 | Le fond plat | Volume de glyphes en profondeur, brouillard, impulsions | relu à la revue |
| 08/12 | Voir en grand ce qu'il a fait | Page projet plein écran, galerie plein écran | relu à la revue |
| 08/12 | Zéro intégré au décor | Ombre, lumière du projet, perchoirs ; **jamais sur un texte** | `verifier.mjs` (Zéro et sa bulle contre chaque texte visible, toutes étapes) |
| 08/12 | Qualité des espaces | Échelle 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192 | relu à la revue |
| 08/12 | « Le gluant de Monster Joker » | Remplacé le 09/12 : Hadriel trouve « l'effet bave » hors DA (ligne plus bas) | |
| 08/12 | (règle apprise) Le 98 % d'Écho venait du jeu de mise au point | Toujours le chiffre du jeu de test séparé (93 %, 28 cas sur 30) ; un chiffre se recoupe avec `ia-week-biped/docs/CHIFFRES.md` | `verifier.mjs` (98 % à côté d'Écho ou de « fiabilité ») ; ajouté le 9 déc. après l'avoir retrouvé dans la section IA |
| 09/12 | Reprendre la course d'Athrix, « t'as tous les outils » | Une tuile par outil réellement utilisé, avec à quoi il a servi ; pas de logos copiés | relu à la revue |
| 09/12 | « C'est des idées, je veux des propositions » | Une référence n'est pas une commande : proposer, recommander, puis exécuter | process, étape 3 |
| 09/12 | « Prends bien le temps, on doit être quali, n'oublie rien » | Ce fichier ; toutes les références gardées dans `docs/VEILLE.md` | `verifier.mjs` avant chaque livraison |
| 09/12 | « L'effet bave, j'aime pas du tout, c'est hors DA » | Plus de gluant nulle part : ni transition, ni flaque sous la matrice | `verifier.mjs` (`src/goo.ts` et canvas `#goo-*` absents) |
| 09/12 | Cartes « un peu en 3D », « comme si on rentrait dedans » | Tranche en couches, affiche en retrait avec parallaxe, ombre au sol ; au clic on entre dans l'affiche jusqu'à passer entre les caractères (1,35 s, fondu en mouvement réduit) | relu à la revue (captures à mi-transition avec `?slow=25`) |
| 09/12 | « J'aime pas l'indication des touches en bas, ni la phrase » | Rien sous la matrice à part la requête SQL ; le clavier marche sans le dire | `verifier.mjs` (`mx-keys`, `mx-sub` absents) |
| 09/12 | « Le halo bleu, je ne suis pas fan, ni les autres couleurs » | Lumière neutre sur la matrice ; aucune ombre colorée autour d'une carte | `verifier.mjs` (couleur des ombres portées des cartes) |
| 09/12 | « L'effet du projet Rhinov, on devrait tous l'avoir » | Une affiche en glyphes par projet, forme simple et reconnaissable, sur sa carte | relu à la revue |
| 09/12 | « Autres travaux » pas détaillés ; Padel Snipe est le plus intéressant | Neuf projets dans l'ordre du brief v5, Padel Snipe en premier avec « Projet phare » ; plus de section « Et aussi » | `verifier.mjs` (ordre, neuf cartes, Snipe en premier, `#autres` absent) |
| 14/12 | « Pas de délire de requête, trop geek » | Aucun vocabulaire de base de données visible (requête, table, SQL dans l'interface) | relu à la revue |
| 14/12 | « N'indique pas les touches » | Aucune touche affichée (ni « Échap », ni flèches écrites) | relu à la revue |
| 15/12 | Qualité et DA d'Ansenjeo, une histoire, un personnage qu'on suit | Un seul moteur de glyphes par matière pour tout le site ; le voyageur et ses cinq pièces | relu à la revue (atelier `studio.html`) |
| 15/12 | « Je ne vois pas le voyageur » | Tester dans le vrai lecteur de l'aperçu (skill artifact-emulator) : il interdit `fetch` sur une adresse `data:` | relu à la publication |
| 15/12 | Jambes coupées | Enveloppes du corps : chaque triangle va à la zone de la majorité de ses sommets | relu dans l'atelier |
| 15/12 | L'arrêt à chaque stèle | Il s'arrête, se tourne, ramasse ; caméra cadrée ; étiquette à une place fixe, loin de la stèle | relu à la revue |
| 15/12 | Ne pas forcer à parcourir tous les projets au scroll | La salle est un temps de scroll ; cartes au clic, au glissé, aux flèches | relu à la revue |
| 15/12 | Outils : préférait la DA colorée | Tuiles colorées par thème | relu à la revue |
| 15/12 | CV : « pixel art et graphisme rétro, c'est faux », pas de tech, pas d'outils, pas de carte, « pas trop geek » | CV sobre, intérêts vrais | relu à la revue |
| 15/12 | Le défilé IA au scroll | Section IA en cases, sans scroll piloté | relu à la revue |
| 15/12 | Les cartes ne ressortent pas du fond | Sol de la salle discret, voile derrière les cartes, fenêtre plus claire, halo sur la carte du centre | relu à la revue |
| 15/12 | « Faut vraiment être carré » | Poids : modèle sous 400 Ko, sections du bas chargées en approche ; site complet sans WebGL 2 ; un seul serpent | relu à la revue (test sans WebGL) |
| 17/12 | « Petit bug » : écran noir à droite | Un pixel invalide (NaN) étalé par la lueur : puissances bornées, filtre avant la lueur | `scripts/test-pixel-invalide.mjs` |
| 21/12 | « Pas quétiche mais pro, archi quali, moderne » | Grain fin (7 px), silhouette en manteau sans trou, accueil face au couchant, titre visible tout de suite (plus de faux compteur de chargement) | relu à la revue |
| 21/12 | (trouvé en relisant) « Contact » arrivait 3 300 px à côté | Les sections se construisent avant qu'un lien du menu ne vise | `verifier.mjs` (lien du menu) |
| toujours | Textes | Zéro tiret cadratin, zéro emoji, pas de numéro de téléphone, pas de nom de client réel | `verifier.mjs` |
| toujours | Typo | Departure Mono à 11 ou 22 px seulement | `verifier.mjs` (taille calculée dans le navigateur) |
| toujours | Mise en page | 0 débordement horizontal, aucun texte coupé, 0 erreur console ni ressource en 404 | `verifier.mjs` |
| toujours | Typo | Deux voix seulement : Anybody (titres, chiffres) et Ronzino (texte), plus Departure Mono pour la couche code | relecture des captures |
| toujours | Anti-IA | Pas de sur-titre au-dessus de chaque titre, pas d'étiquettes en capitales espacées, pas de mot unique coloré dans un titre, pas de fil d'Ariane | relecture des captures |
| toujours | Logo | Le logo HD (piste 02, tiré de la bécassine) est le seul signe ; version sans entailles sous 48 px | relecture des captures |

## 5. Premier passage du contrôleur sur la version en ligne (9 déc. 2026)
`verifier.mjs` a trouvé sur la v3 publiée :
- des kanji restés en données dans `src/content.ts` (non affichés, mais fichier mort) ;
- le libellé « CV » en Departure Mono à 16 px ;
- Zéro posé sur le titre « On en parle ? » du contact (bureau) ;
- dans la boîte, les autres fautes signalées venaient du contrôleur lui-même (texte caché sous la page projet, galeries qui défilent) et ont été corrigées dans le script.

Ces trois défauts sont corrigés dans la v4 (contrôleur à zéro faute le 9 déc.). À la relecture finale, le « 98 % » d'Écho a été retrouvé dans la section IA et dans des données mortes : corrigé, et devenu un contrôle.
