# Veille (déc. 2026)

Ce qu'on a cherché, ce qu'on en a retenu, et où c'est appliqué sur le site.

## Rendu ASCII
| Source | Ce qu'on retient | Appliqué |
|---|---|---|
| Vidéo d'Acerola sur le shader ASCII (contours détectés, glyphe orienté selon le bord), reprise par [p5js-edge-detection-ascii-renderer](https://github.com/humanbydefinition/p5js-edge-detection-ascii-renderer) | un filtre de Sobel sur l'image basse résolution donne l'angle du bord ; on choisit │ ─ ╱ ╲ selon cet angle | `src/world.ts`, shader : contours en glyphes |
| [Shader ASCII-like pour Minecraft](https://www.curseforge.com/minecraft/shaders/ascii-like-shader-for-minecraft) | Différence de gaussiennes + Sobel avec seuil : les bords restent nets | seuil `uEdge`, filtre de couverture (pas de contour sur les petites particules) |
| [Codrops : renderer ASCII sensible aux formes](https://tympanus.net/codrops/2026/09/04/beyond-the-luminance-ramp-a-shape-aware-ascii-renderer-in-three-js/) | dépasser la simple rampe de luminance | piste suivante (choix du glyphe selon la forme de la cellule) |
| [Godot Shaders](https://godotshaders.com/shader/ascii-shader/), [forum Babylon.js](https://forum.babylonjs.com/t/ascii-shader-using-glsl-postprocessing/56666), [forum three.js](https://discourse.threejs.org/t/asci-threejs-post-processing/89064) | atlas de glyphes et rendu basse résolution, 1 texel = 1 cellule | cible `low` et atlas généré au chargement |
| [PC Gamer : jeux en ASCII temps réel](https://www.pcgamer.com/how-to-turn-your-games-into-real-time-ascii-art/), [galerie Cogmind](https://www.moddb.com/news/cogmind-ascii-art-gallery/) | le contraste fort rend l'ASCII lisible | monuments éclaircis, fond en trame de points sombre |

## Jeux en glyphes
- [Asciicker](https://thenextweb.com/shareables/2019/09/19/asciicker-ascii-3d-game-text/) : un jeu 3D en texte coloré dans le navigateur. Preuve qu'un monde entier tient en caractères.
- Glyphscape : sprites construits en couches de texte sur une police 8 × 8. Inspiration pour Zéro, la mascotte en pixels.
- Ansenjeo (MMORPG en ASCII, vu par Hadriel) : le monde comme terrain de jeu.

## Typographie
- [Departure Mono](https://departuremono.com/) : police pixel monospace, dessinée sur une grille de 11 px. Elle n'est nette qu'à 11, 22, 33 ou 44 px : règle reprise dans le skill DA.
- [Mona Sans](https://github.com/github/mona-sans) (GitHub) : grotesque variable en largeur (75 à 125) et en graisse (200 à 900). Titres serrés et larges, texte lisible.
- Les deux sont auto-hébergées (fontsource) : plus d'appel à Google Fonts.

## Sites three.js primés
- [Utsubo : meilleurs sites three.js 2026](https://www.utsubo.com/blog/best-threejs-websites-2026), [Awwwards three.js](https://www.awwwards.com/websites/three-js/), [Awwwards : typo au scroll](https://www.awwwards.com/inspiration/scroll-typography-effect).
- Constat : le curseur personnalisé est devenu la norme ; les meilleurs sites ont une seule idée de mouvement, tenue partout ; les transitions entre sections comptent plus que les sections elles-mêmes.
- Appliqué : curseur en glyphes (`src/cursor.ts`), voyage unique monter, droite, plonger, transitions en 4 temps.

## Références envoyées par Hadriel le 9 déc. 2026
Vidéos téléchargées et lues image par image (pas seulement la vignette).

| Référence | Ce qu'on y voit | Ce qu'on garde |
|---|---|---|
| Athrix (X, « race gonna not stop »), celle qu'Hadriel veut reprendre | Une grille de tuiles d'outils IA, une couleur franche par tuile, chacune rendue avec une technique de glyphes différente (texte ASCII, points, trames, contour, aplat pixelisé). Un guépard en pixels court à travers toutes les tuiles en même temps. | La section « Boîte à outils » : un outil réel par tuile, une technique par tuile, **Zéro** qui court en synchronie (le guépard est la création d'un autre). Pas de logos de marque (le nom en typographie), pas de compteur « 02 / 18 ». |
| Athrix (X, « This december no ai ») | Des affiches de marques fictives, chaque visuel en points, caractères ou lignes, sur une couleur de marque. | Les affiches en glyphes (`src/posters.ts`) pour les projets sans capture : Rhinov, MaCoque. |
| sucodee, Minnow (metalforge.xyz) | Un aquarium en points sous le titre, des poissons qu'on nourrit au clic, un petit compteur en bas. | Les glyphes de l'accueil qui réagissent au curseur, avec retenue. |
| Kites Motion, carte holographique de sucodee | Une carte qui s'incline au pointeur, avec une feuille irisée et des matières au choix (argent, soie, aurore, diamant, paillettes). | Une matière par projet sur les cartes de la matrice, jamais sur le texte. Le prompt de Kites Motion est réservé aux membres : non lu, on construit le nôtre. |
| Bruno (X, 6 sites pour designer avec l'IA) | recordmee.com, motionsites.ai, studio.motionsites.ai, godly.website, land-book.com, fontinlogo.com. Vidéo : statues en nuages de points, typo géante, maquettes produits en 3D. | Sources de veille à consulter. Confirme la tendance « objet en nuage de points » déjà présente avec l'objet HD. |

Génération d'images : la clé API Gemini d'Hadriel est enregistrée sur l'environnement, mais l'offre gratuite de l'API n'autorise aucune image (quota 0, testé le 9 déc.). Les affiches sont donc dessinées en code ; une image déposée dans `public/sources/` les remplacera.

## Veille d'Hadriel, 9 déc. midi (X)

| Source | Ce qu'on y voit | Ce qu'on en garde |
|---|---|---|
| SyntheVisuals (« Fuck AI ») | Affiches de film et de pochette composées à la main : capitales à fort contraste, lettres imbriquées, ligatures inventées, écarts de taille énormes, texte qui passe devant et derrière l'image. | La prise de risque doit être dans la composition des titres, pas seulement dans le choix de police. Piste : un titre d'accueil composé, avec une ligature tirée de la bécassine. |
| Ben_escrito (10 skills de design) | Hallmark, UI/UX Pro Max, Taste Skill, Scroll World, etc. | Hallmark liste les signes « fait par une IA » : sur-titre au-dessus de chaque titre, étiquettes en capitales espacées, un seul mot coloré dans un titre, hero qui rate son écran. Ajoutés à QUALITE.md. |
| MarceloDesignX (5 bibliothèques « anti slop ») | HorizonX, React Bits, Aceternity, Magic UI, Fancy Components. | Rien à reprendre : ces composants sont devenus le look standard qu'on veut éviter. |
| sucodeee (metalforge.xyz, Folder Animation) | Dossiers qui s'ouvrent au survol et laissent voir leurs aperçus. | Micro-interaction possible sur les cartes projet, à garder sobre. |
| Ethanm876 | design.recordmee.com, cta.gallery, fontshare.com. | Fontshare déjà fouillé pendant la veille typo. |


## Veille d'Hadriel, 9 déc. après-midi (X)

| Source | Ce qu'on y voit | Ce qu'on en garde |
|---|---|---|
| simonschubert (Omalauncher 1.19) | Ouvertures de terminal en ASCII : un champ de caractères brouillés qui se fixe en image, des dissolutions par lignes. | L'apparition du décor de l'accueil : de l'avant vers le fond, des caractères brouillés qui se fixent. |
| Ansenjeo (monture, personnalisation) | Le décor : un paysage peint puis converti en caractères. L'herbe est faite de traits penchés qui suivent le vent, l'eau et les fleurs ont leurs propres glyphes, le feu et les halos passent au-dessus du seuil de lueur. Les glyphes du personnage sont liés au modèle 3D, pas posés sur l'écran. | Le marais de l'accueil (src/world.ts, MARSH_V) : roseaux en colonnes de glyphes dont le caractère suit la pente (\| / \\), vent en vagues, curseur qui couche les roseaux, chenaux d'eau en ~ - _, lucioles lime. La bécassine du logo vit dans ce marais. |
| lawery_rolin (fil sur Ansenjeo) | Rappel : le code se génère, le décor non. Quatre mois de travail visuel, scènes peintes à la main, herbe et eau réglées à l'œil. | Régler le décor à la capture, à l'œil, pas au paramètre par défaut. Ne pas copier son rendu 1:1 : on reprend la méthode, pas l'image. |

## 16 déc. 2026 : Skirook, « ASCII arts we made this month »

Source : https://x.com/Skirook/status/2132855753224380909 (quatre vidéos, lues image par image).

| Pièce | Ce qu'on y voit | Ce qu'on en garde |
|---|---|---|
| Cascade | Toute l'image remplie, de jour, couleurs franches (vert, turquoise, blanc d'écume) ; l'eau bouge en glyphes verticaux | La lumière : une scène de glyphes n'a pas besoin d'être sombre. Le site passe à une nuit plus claire (lune plus forte, sujets éclairés) |
| Papillon | Sujet unique très contrasté (rose sur noir), points denses, fleurs blanches en éclats | Le sujet d'un plan doit ressortir en clair ; le fond reste calme |
| Méduse | Fines annotations techniques (« PULSE 0.50 Hz », « BELL Ø 37.8 cm ») reliées au sujet par des traits de 1 px, en mono minuscule | Pour les chiffres : des légendes reliées à l'objet par un trait fin, à la manière d'un relevé. Utile pour les dioramas et les tableaux de bord |
| Anneaux | Volumes en trame (dither) gris-bleu, ombres franches | La trame donne du volume sans couleur ; à essayer sur la pierre et le métal |

## 22 déc. 2026 : relecture complète et sites primés de 2026

| Source | Ce qu'on en retient | Où c'est appliqué |
|---|---|---|
| [Codrops, « More Than a Portfolio »](https://tympanus.net/codrops/2026/04/28/more-than-a-portfolio-building-a-scroll-driven-3d-world-with-something-to-say/) | un monde 3D au scroll n'a d'intérêt que s'il a quelque chose à dire ; des points d'arrêt nets | l'histoire des cinq obstacles |
| [Utsubo, sites three.js 2026](https://www.utsubo.com/blog/best-threejs-websites-2026) | la 3D sert le récit, avec retenue | une seule scène suivie, le reste en texte net |
| [Awwwards, Ribbit](https://www.awwwards.com/ribbit-case-study.html) | l'équipe a renoncé à un effet qui n'était pas fluide partout | 502 objets dessinés à l'accueil ramenés à 199 |
| [Guide portfolio produit, Masai](https://www.masaischool.com/resources/projects/product-management-portfolio-projects/index.md) (blog commercial) | options envisagées, arbitrage, mesure, et ce qu'on ne sait pas | `src/decisions.ts` |
