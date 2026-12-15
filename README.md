# Hadriel Dié · portfolio v6 (le voyageur)

Un portfolio en une page, rendu en glyphes comme un jeu de rôle en ASCII. De nuit, un voyageur part d'un feu de camp au bord d'un marais et suit un sentier éclairé de torches. À chaque stèle, une compétence devient une pièce de son équipement : la lanterne (Data), les bottes (UX/UI), la lame (Tech), la cape à l'emblème HD (Marketing), le serpent (IA). Il marche au rythme du scroll et s'arrête à chaque stèle pour ramasser la pièce, avec une ligne sourcée. Au bout, la porte de pierre et son logo HD doré, puis la salle des projets : neuf cartes, chacune avec un diorama 3D du projet, qu'on parcourt au clic, au glissé ou aux flèches. On entre dans une carte jusqu'à la page du projet (de nuit, diorama en tête, chiffres sourcés, tableau de bord, galerie). Le serpent quitte l'épaule du voyageur à la porte et guide la suite. Puis la boîte à outils, la section IA (cinq systèmes), le CV (le voyageur équipé) et le contact.

Direction artistique : `.claude/skills/da-monde-en-glyphes/SKILL.md` et `docs/BRIEF_V6.md`. Process et contrôles : `docs/QUALITE.md`, `scripts/verifier.mjs`.

## Lancer

```bash
npm install
npm run dev
```

`npm run build` produit `dist/` (deux pages : `index.html` et `cv.html`). `studio.html` (atelier du moteur, réglages à l'œil) ne sert qu'en développement : `npm run dev` puis `/studio.html`.

## Modifier le contenu

Le texte général est dans `src/content.ts` (projets, ligne de chaque carte, systèmes IA, CV : le site et le CV A4 lisent le même fichier). Les pages projet et leurs tableaux de bord sont dans `src/dossiers.ts`. Les lignes des cinq stèles sont dans `src/journey.ts` (`STATIONS`). Chaque chiffre est documenté dans `docs/SOURCES.md`.

## Le moteur de glyphes (`src/engine/`)

La scène est rendue en vrais volumes, puis chaque case de la grille reçoit le glyphe de sa matière selon la lumière.

| Fichier | Rôle |
|---|---|
| `renderer.ts` | rendu en quatre temps : G-buffer à la taille de la grille, profondeur, passe de glyphes (rampe par matière, contours orientés, tramage, éclat), couche fine, lueur |
| `materials.ts` | le code des matières : rampe de glyphes, couleur, brillance, émission, tramage, éclat |
| `lit.ts` | le matériau de scène (lune, contre-jour, huit lumières ponctuelles, grain de surface, ombres au sol) |
| `props.ts` | sol, rochers, torches, herbe en traits, particules de glyphes, logo HD en relief |
| `hero.ts` | le voyageur : mannequin animé CC0 (Quaternius), vêtements moulés sur le corps, cape en tissu simulé, pièces d'équipement |

Le modèle (`public/models/voyageur.json`, 342 Ko) est reconstruit par `scripts/build-voyageur.mjs` à partir de la bibliothèque d'animations de Quaternius (voir `docs/SOURCES.md`).

## Structure

| Fichier | Rôle |
|---|---|
| `src/journey.ts`, `src/journey.css` | le voyage : marais, sentier, stèles, porte, salle ; caméra, arrêts, étiquettes ; version texte sans WebGL 2 |
| `src/main.ts` | parcours au scroll, salle des projets (navigation), pages projet, sections, Lenis, chargement des sections en approche |
| `src/dioramas.ts` | les neuf dioramas des cartes et des pages projet (un seul moteur, seule la carte du centre tourne) |
| `src/matrix.ts`, `src/matrix.css` | cartes de la salle et entrée dans un projet |
| `src/scenes.ts` | scènes 2D en glyphes, version de secours des dioramas |
| `src/project.ts`, `src/projet.css`, `src/charts.ts` | page projet de nuit, tableaux de bord en SVG faits main |
| `src/toolbox.ts` | boîte à outils : seize tuiles colorées par thème |
| `src/ia.ts`, `src/ia.css` | section IA : cinq systèmes en cases, schémas animés au survol |
| `src/cvsheet.ts`, `src/cvhero.ts` | le CV : le voyageur équipé en 3D, domaines, frises, onglets |
| `src/mascot.ts` | le serpent guide, posé sur des perchoirs sans texte |
| `src/curtain.ts`, `src/cursor.ts` | transitions entre sections, curseur |
| `src/cv.ts`, `cv.html` | CV A4 imprimable |
| `docs/VEILLE.md`, `docs/CRITIQUES.md` | la veille et les critiques notées de chaque passe |

Accessibilité : `prefers-reduced-motion` coupe les animations ; les cartes se parcourent au clavier (flèches, Entrée) ; un lecteur d'écran trouve la description du voyage et ses cinq étapes ; sans WebGL 2, le site reste complet (voyage en texte, scènes 2D).
