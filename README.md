# Hadriel Dié · portfolio v4 (dans la base de données)

Un portfolio en une page, dessiné en glyphes. On vole dans une base de données vivante : l'objet HD monte puis se démonte en 7 couches (une par compétence), on plonge entre les tables, et on arrive devant la matrice des projets, Padel Snipe au centre. Au clic, une matière gluante à la couleur du projet engloutit l'écran et ouvre sa page : en-tête plein écran, chiffres sourcés, dashboard en console de base de données (un onglet par table : SEO, GEO, Ads, Tech…), galerie plein écran. Zéro, une mascotte en pixels, accompagne la visite sans jamais passer sur un texte. Les cartes de projet ont une matière holographique propre à chaque projet. La section « Mes outils, en vrai » montre seize outils réellement utilisés, une technique de glyphes par tuile, avec Zéro qui court dans toutes à la fois. La section CV porte une carte de joueur holographique, aux statistiques calculées, téléchargeable en PNG. Process et contrôles : `docs/QUALITE.md`, `scripts/verifier.mjs`.

## Lancer

```bash
npm install
npm run dev
```

`npm run build` produit `dist/` (deux pages : `index.html` et `cv.html`). Déploiement Vercel : `vercel.json` est déjà là.

## Modifier le contenu

Le texte général est dans `src/content.ts` (projets, couches du hero, CV : le site et le CV A4 lisent le même fichier). Les pages projet et leurs dashboards sont dans `src/dossiers.ts`. Chaque chiffre est documenté dans `docs/SOURCES.md`.

## Affiches en glyphes : déposer une image source

Chaque projet a son affiche en glyphes (`src/posters.ts`). Rhinov et MaCoque, qui n'ont pas de capture, l'ont sur leur carte dans la matrice et en couverture de leur page. Les projets qui ont une capture la gardent sur leur carte (la preuve du travail réel d'abord) ; derrière un écran de téléphone (Écho, Post-it campus), l'affiche sert de fond discret, sans jamais couvrir la capture. Par défaut, l'affiche part d'une forme dessinée en canvas (Écho : orbe et courbes de données ; Post-it campus : post-it ; Rhinov : canapé dans une pièce ; MaCoque : coque de téléphone).

Pour la remplacer par une image (par exemple générée avec Gemini) :
1. déposer l'image dans `public/sources/<id>.png` (ou `.jpg`, `.webp`), où `<id>` est l'identifiant du projet : `snipe`, `echo`, `smash`, `campus`, `rhinov`, `audit` ;
2. relancer `npm run dev` (ou `npm run build`) : la liste des sources est lue au démarrage par le plugin de `vite.config.ts`, et le serveur de dev se recharge seul quand un fichier est ajouté ou retiré.

Conseils : une image carrée ou en 16:10, un sujet net et bien éclairé sur un fond uni et sombre (le sombre reste vide, le clair devient de l'encre ; sur un projet à fond clair, c'est l'inverse, le moteur s'en charge). Pas de texte dans l'image, et jamais une fausse capture d'écran. La technique (points, caractères, traits) et les couleurs restent celles du projet.

## Structure

| Fichier | Rôle |
|---|---|
| `src/world.ts` | scène three.js : volume de glyphes en profondeur (brouillard, halo, impulsions), objet HD et sa vue éclatée, plongée au scroll |
| `src/glyphs.ts` | atlas de glyphes Departure Mono partagé par la scène |
| `src/main.ts` | parcours au scroll, matrice de projets (projecteur, reflet, clavier), sections IA, CV, contact, Lenis |
| `src/project.ts` | page projet plein écran (`#projet/<id>`) : en-tête, chiffres, dashboard en console, galerie, projet suivant |
| `src/charts.ts` | graphiques SVG faits main (courbe, barres, avant/après, jauges, liste, entonnoir, schéma, règle) |
| `src/goo.ts` | matière gluante en WebGL (champ de distance, reflets, ombre, coulures) : transition d'entrée et flaque sous la matrice |
| `src/dossiers.ts` | données des pages projet, chacune avec sa source |
| `src/cursor.ts` | curseur en glyphes |
| `src/toolbox.ts` | boîte à outils : grille de tuiles plein cadre, un outil par tuile et une technique de glyphes par tuile, Zéro qui court dans toutes à la fois (un seul canvas) |
| `src/posters.ts` | affiches en glyphes animées (points, caractères, traits) à partir de `public/sources/<id>.png` ou d'une forme dessinée |
| `src/player.ts` | carte de joueur holographique de la section CV : statistiques calculées depuis `content.ts` et `dossiers.ts`, export PNG |
| `src/mascot.ts` | Zéro, la mascotte en pixels, posée sur des « perchoirs » sans texte |
| `src/cv.ts`, `cv.html` | CV A4 imprimable (bouton PDF) |
| `docs/DIRECTION.md` | la direction artistique |
| `.claude/skills/da-monde-en-glyphes/` | les règles de DA (typo, couleurs, mouvement, transitions, méthode de critique) |
| `docs/VEILLE.md`, `docs/CRITIQUES.md` | la veille et les critiques notées de chaque passe |
| `docs/SOURCES.md` | d'où vient chaque chiffre |

Accessibilité : `prefers-reduced-motion` coupe les animations (pas de gluant, fondu simple, graphiques remplis d'un coup) ; les cartes s'ouvrent au clavier (flèches, Entrée, Échap) ; le curseur personnalisé n'existe qu'avec une souris.
