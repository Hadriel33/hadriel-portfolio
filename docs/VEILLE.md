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
