# Critiques notées

Méthode reprise du « cerveau » de Biped : chaque passe est capturée à des positions de scroll fixes (p = 0 ; 0,1 ; 0,2 ; 0,235 ; 0,5 ; 0,8 ; 0,9 ; 0,985, plus les sections salle, IA, autres, CV, contact), sur bureau (1440 × 900) et mobile (390 × 844). On note avec la grille du skill `da-monde-en-glyphes` (`references/critique.md`). On ne publie pas sous 8.

## Passe 0 · 7 déc. 2026 · note 5/10 (avant refonte)
Idée 1 · Typo 1 · Transitions 0 · Preuve 2 · Finition 1

Ce qu'on garde : le rendu ASCII, les vrais chiffres, le CV A4.

Ce qui n'allait pas :
- Archivo et JetBrains Mono, deux polices sans lien avec le monde en glyphes.
- Les fiches projets apparaissaient sans transition.
- Mascotte en forme de masque, jugée peu sympathique par Hadriel.
- Pluie et étoiles entourées de losanges, monuments illisibles.
- Mini-jeu en bas de page hors sujet.

## Passe 1 · 8 déc. 2026 · note 8/10
Idée 2 · Typo 2 · Transitions 2 · Preuve 1 · Finition 1

Ce qu'on garde :
- Le voyage se lit seul : l'objet monte, s'ouvre, part à droite, puis on plonge dans l'écran de la salle de contrôle.
- Le duo Mona Sans (titres, texte) et Departure Mono (données, HUD) aux tailles 11 et 22 px : net, propre au monde.
- Les 4 temps entre deux projets (départ, passage avec le grand numéro, arrivée, repos) et le monde qui réagit (balayage, teinte).
- Les contours en glyphes (│ ─ ╱ ╲) qui dessinent les monuments.
- Zéro, la mascotte en pixels, et le curseur qui s'aimante à la grille.

Corrections, de la plus visible à la moins visible :
1. Rhinov et MaCoque n'ont pas encore de vraies captures (fiches illustrées). Passe la preuve à 2 quand elles seront là.
2. Mobile : le zoom final montre un petit écran paysage. Prévoir une texture portrait.
3. La console de l'agent reste vide tant que le rejeu n'a pas démarré : afficher une première ligne fixe.
4. La pluie n'est pas masquée par les objets (passe des particules sans profondeur).
5. Vérifier les performances sur un téléphone d'entrée de gamme (rendu en trois passes).

## Passe 2 · 8 déc. 2026 · compétition de trois agents
Hadriel a demandé une refonte (base de données en 3D, matrice centrale, pages projet avec dashboard, gluant, plus de loupe, de fil d'Ariane ni de numéros) et de mettre plusieurs agents en compétition. Trois agents ont construit chacun un site complet à partir du même brief (`docs/BRIEF_V3.md`) et des mêmes données (`src/dossiers.ts`). Notes données par moi sur leurs captures, avec la même grille.

| Piste | Idée | Typo | Transitions | Preuve | Finition | Total |
|---|---|---|---|---|---|---|
| A · Dans la base de données | 2 | 2 | 1 | 2 | 1 | **8** |
| B · Matière vivante | 1 | 2 | 2 | 2 | 1 | 8 |
| C · Le jeu en glyphes | 2 | 2 | 1 | 2 | 1 | 8 |

Décision : **A gagne** au départage sur la compréhension. Le concept tient du début à la fin (objet HD, plongée entre les tables, matrice, dashboards en console SQL), les dashboards sont les plus lisibles. On y greffe **le gluant de B**, de loin le plus beau (SDF en WebGL, reflets, ombre, coulures, ponts entre cartes).

Ce qu'on ne garde pas :
- B : l'objet HD remplacé par une goutte, et des kanji sur la couverture Rhinov (« pas trop Japon »).
- C : le gluant en bulles mates, une matrice moins distinctive.

Corrections demandées pour la passe 3 : Zéro jamais sur un texte, menu lisible sur le magenta du contact, outils de débogage retirés, 471 tests sur Écho partout, requête de la plongée jamais tronquée.

## Passe 3 · 8 déc. 2026 · A avec le gluant de B
Relu sur 73 captures (bureau 1440 × 900, mobile 390 × 844, mouvement réduit, écran 1280 × 720), dont quatre images prises pendant la transition.

| Idée | Typo | Transitions | Preuve | Finition | Total |
|---|---|---|---|---|---|
| 2 | 2 | 2 | 2 | 1 | **9** |

Ce qui marche :
- Le gluant de B est en place : la carte gonfle, la matière jaillit à la couleur du projet, engloutit l'écran puis se retire en coulures sur la page. Sous la matrice : une flaque, des coulures et un fil tendu vers la carte voisine pendant le défilement.
- Zéro vit sur des perchoirs sans texte (haut de la carte du centre, barre de la page projet, marges des sections) : il ne passe plus sur un texte.
- Le menu prend la teinte du fond : lisible sur le magenta du contact.
- Écho dit 471 tests partout, les outils de débogage sont retirés, la requête de la plongée est écrite en entier.
- Vérifié : `tsc` et `vite build` passent, zéro tiret cadratin, zéro emoji, Departure Mono à 11 ou 22 px seulement, 0 débordement horizontal, 0 erreur console.

Ce qui reste (le point de finition manquant) :
1. Fluidité non mesurée sur un vrai GPU (le shader du gluant est plein écran, il ne tourne que pendant la transition et quand la matrice est visible).
2. Mobile : la requête de la plongée sort un peu à droite de l'écran ; la galerie montre des captures bureau recadrées.
3. Zéro est souvent caché pendant la lecture d'une section (prix du « jamais sur un texte »).
4. Un petit carré sombre au tout début de la transition (moteur de B).
5. Pas de reflet au sol sous Firefox.

## Passe 4 · 9 déc. 2026 · boîte à outils, cartes à collectionner, carte de joueur, accueil vivant
Propositions faites à Hadriel à partir de ses références du 9 déc. (course d'Athrix, affiches « no AI », Minnow, carte holographique), toutes validées. Construit par un agent, deux passes, relu par moi sur tout le parcours (bureau 1440 × 900, mobile 390 × 844), avec le nouveau contrôleur `scripts/verifier.mjs` à zéro faute.

| Idée | Typo | Transitions | Preuve | Finition | Total |
|---|---|---|---|---|---|
| 2 | 2 | 2 | 2 | 1,5 | **9,5** |

Ce qui marche :
- Boîte à outils : seize tuiles franches, une technique par tuile (lettres, points, lignes, contour, aplat, tramage), noms lisibles, Zéro à sa vraie silhouette qui court en six images dans toutes les tuiles ; chaque tuile dit à quoi l'outil a servi.
- Matrice : vraies captures pour Padel Snipe, Écho, Smash et Post-it campus ; affiches en glyphes pour Rhinov (canapé) et MaCoque (coques), sans fausse capture ; matière holo par projet, jamais sur le texte.
- Carte de joueur : 380 px, statistiques calculées (travaux du site qui citent la compétence, sur 12) avec la liste dessous, export PNG recomposé en canvas.
- Accueil : les glyphes s'écartent au curseur, un clic envoie une impulsion.

Corrigé à la revue :
1. Première version : affiches sur les six cartes ; on a remis les vraies captures (preuve du travail réel).
2. Zéro trop gros et en forme de cœur dans les tuiles, noms illisibles : réduit, silhouette exacte, noms nets.
3. Carte de joueur à 150 px : agrandie et remontée en haut du CV.
4. Menu qui chevauchait la colonne du CV : barre pleine sur les sections claires.
5. « Écho de 64 % à 98 % » dans la section IA (jeu de mise au point) : remplacé par 93 % sur le jeu de test séparé ; données mortes de l'ancienne salle de contrôle retirées ; contrôle ajouté.

Reste (le demi-point de finition) :
1. Fluidité à mesurer sur un vrai GPU et un téléphone (rendu logiciel ici).
2. Les tuiles en lettres ASCII (Claude Code, Search Console) se lisent un peu moins que les autres à taille réelle.
3. Sur mobile, les étiquettes du décor en glyphes passent derrière la consigne « Fais défiler » de l'accueil.

## Passe v6 (15 déc. 2026) : deux relectures indépendantes

Deux agents ont relu le site comme un visiteur, sans connaître les choix faits, à 1440 × 900 et 390 × 844, avec la grille de 10 critères.

| Critère | 1re relecture | 2e relecture (après corrections) |
|---|---|---|
| Première impression | 6 | 6 |
| Cohérence de la DA | 5 | 6 |
| Lisibilité | 6 | 7 |
| Clarté de l'histoire | 5 | 4,5 |
| Salle et cartes | 6,5 | 6,5 |
| Pages projet | 7 | 6,5 |
| CV | 6 | 6,5 |
| Mobile | 4,5 | 5,5 |
| Effet « fait par une IA » | 6 | 5,5 |
| Finitions | 5,5 | 5,5 |
| **Global** | **5,8** | **6,0** |

Corrigé entre et après les deux : poids (modèle 2,6 Mo à 342 Ko), version sans 3D, un seul serpent, matières du voyageur, symboles gravés, un plan par arrêt, porte entière, lignes des stèles variées, titres qui se touchaient, galeries sombres, sources en clair et à la première personne, graphique sans valeur, axe coupé, vides, ordre du CV mobile, curseur, entrée dans une carte sans image vide, accueil mobile, contact, reflet, salle en boucle, menhirs, roseaux proches, frise du CV, puces.

Encore sous 8, à reprendre : la lisibilité du voyageur de près (silhouette, visage sous la capuche), la salle des projets qui manque de lieu, la fin de l'histoire au contact, le serpent guide encore fin, l'accroche de l'accueil jugée générique, « Maisons du Monde » cité trois fois sur la page Rhinov (accord d'Hadriel à confirmer), et le rendu en conditions réelles (vraie carte graphique, vrai téléphone), que les relectures ne peuvent pas mesurer.

## Revue 3, 16 déc. 2026 : 6,5 / 10
Avis indépendant, œil de recruteur. Excellents : les tableaux de bord, la salle des projets, la porte, la section IA, la rigueur des sources, cv.html, la typographie.
Défauts relevés et suite donnée :
- Voyageur illisible (mannequin de face) : capuche, matières distinctes, trois quarts à l'accueil et au CV, pose du feu de camp (branche voyageur-lisible).
- Stèles confuses (eau saumon, cadrage, branches sous le menu) : cadrages bureau et mobile séparés, eau plus fine (branche steles-perf).
- Torche derrière l'étiquette : fond opaque. Trou noir du CV mobile : seuil d'observation corrigé.
- Pas d'aperçu de partage : favicon et balises og ajoutés ; image og à ajouter avec l'adresse définitive.
- Snipe s'ouvrait sur Produit : SEO en premier. Nombres coupés en fin de ligne : espace fine insécable.
- Textes « X, pas Y », « requêtes », répliques du serpent : réécrits.
- Robustesse : allocations par image, fuite des graphiques, contexte du feu de camp et du CV, chargement découpé (plus longue tâche mobile 3,4–4,8 s → 1,1–1,4 s en rendu logiciel).
- Restent : Audit MaCoque mince (projet de fin d'études, à enrichir plus tard), le visage du voyageur reste une tache à l'accueil, diagrammes IA à 16,5 px (choix de grille, gardé).

## Passe du 21 déc. 2026 : reprise d'ensemble
Constat, références d'Hadriel à côté de nos écrans : ce qui faisait kitsch n'était pas le crépuscule, mais le grain (12 px, deux à trois fois plus gros que chez Ansenjeo ou Skirook), le corps du voyageur (troué à la taille, aux coudes et aux genoux : le maillage des articulations avait été retiré pour alléger) et le premier écran (un mannequin de profil).
Fait : grain de 7 px au même coût de rendu (cases plus fines, un échantillon au lieu de quatre) ; articulations remises ; manteau de voyage ; accueil face au couchant ; titre affiché sans attendre le script ; voyage de 900 à 760 vh ; écran noir corrigé à la source ; liens du menu ; serpent du feu en S ; panneau des étiquettes jamais vide ; image d'aperçu 1200 × 630 ; robots.txt. Lighthouse : accessibilité 100, bonnes pratiques 100.
Pas mesuré : la fluidité sur une vraie carte graphique et un vrai téléphone.
Poids : le modèle passe de 120 à 205 Ko compressés (les articulations).

## Passe du 22 déc. 2026 : l'histoire, les décisions, zéro redite
Constat (Hadriel, puis relecture section par section) : la section IA répétait les projets ; les arrêts n'avaient pas de raison ; les pages projet montraient les captures en dernier ; la fiche du CV restait vide sur un appareil lent ; 502 objets dessinés dès l'accueil.
Fait : cinq obstacles et cinq réponses visibles dans le décor ; serpent à côté du voyageur ; une décision par projet, sourcée ; graphique à manipuler rangé dans les projets ; captures d'abord ; chiffres clés sans doublon ; sources courtes ; CV lisible tout de suite ; 199 objets dessinés.
Reste : fluidité jamais vue sur une vraie carte graphique ni un vrai téléphone ; Rhinov sans image ; Écho n'a qu'un écran de connexion ; Audit MaCoque mince.

## Troisième passe du 22 déc. 2026 : cohérence, passages, textes
Constat d'Hadriel : décor étrange derrière la porte, voyageur confondu avec le pont, coupure nette entre Projets et la suite, rien à la place de la partie IA, fiche CV moins aimée que l'imprimable, outils oubliés, textes à revoir.
Fait : façade et salle dans la même roche (arche, niches, baie dans l'axe) ; pont froid, voyageur clair ; passages sans ligne ; section IA où le visiteur tranche ; CV du site = la feuille imprimable ; 22 outils et 13 autres cités ; tous les textes réécrits pour un recruteur produit.
Reste : fluidité jamais vue sur ses appareils ; usage de Dialog Insight à confirmer ; Rhinov sans image.

## Quatrième passe du 22 déc. 2026 : sortir du gabarit
Constat d'Hadriel : gens « trop moches », transition au clic et contenu des projets à refaire, « pas de patterns IA », fond marron regretté, CV voulu en 3D, phrases qui expliquent.
Constat de relecture : neuf pages identiques, faites de cartes de chiffres, de puces, de pastilles et d'onglets.
Fait : voir docs/SUITE.md. Reste : fluidité jamais vue sur ses appareils ; Rhinov toujours sans image ; pas de décision écrite pour Orchestre à l'École.

## Cinquième passe du 22 déc. 2026 : contenu propre
Retours : CV « un poil tôt », deux serpents dans la section IA, quiz pas convaincant, transition projet « très bien », « produire le contenu clean ».
Fait : section IA en trois colonnes, un seul serpent ; CV qui s'envole plus tard ; vraies images pour Rhinov, Écho et Post-it campus ; ordre des pages (comprendre, puis jouer) ; chiffres de développeur retirés des récits.

## Sixième passe du 22 déc. 2026 : la boucle
Demandes : départ de nuit assis au feu, lever au scroll, fin en écho ; un seul serpent partout ; Rhinov en deuxième ; accès direct aux projets.
Fait : voir SKILL.md (« La boucle »), `src/bassin.ts`, contrôle `boucle`. Corrigé aussi : feuille du CV collée à l'écran en remontant vite, menu arrêté en route sur un appareil lent.

## Septième passe, 23 déc. 2026 : viser Site of the Day
Auto-évaluation donnée à Hadriel : univers 8,5, projets 6, vente 6. Refait : pages projet, décisions, deux pièces pour Rhinov, une pour MaCoque, textes raccourcis, 11 px retirés des informations utiles, CV et outils raccourcis sur téléphone, disponibilité partout, son.

## Huitième passe, 23 déc. 2026 : un seul fil, clair pour celui qui reçoit
Demandes : vendre par l'histoire, suivre les étapes classiques d'un produit, tout orchestrer. Fait : cinq étapes nommées sur la route et dans les neuf projets, clips des vrais produits, rôle et état dès l'ouverture, relecture à froid par un lecteur extérieur.

## Neuvième passe, 23 déc. 2026 : espacements, sections, netteté
Demande : espacements et sections au niveau d'un designer senior, qualité des éléments et des captures.
Mesuré avant : 52 à 229 px entre deux blocs de même rôle, quatre bords gauches différents, treize tailles de texte, clips à 0,85 pixel par pixel affiché. Après : un seul écart par rôle, deux bords, quatre titres, images à 1,5 au moins, clips entre 1,2 et 1,9 (Rhinov 1,2, jeu 1,3, Écho 1,45).
Reste : fluidité jamais vue sur ses appareils.
