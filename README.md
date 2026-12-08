# Hadriel Dié · portfolio v3 (dans la base de données)

Un portfolio en une page, dessiné en glyphes. On vole dans une base de données vivante : l'objet HD monte puis se démonte en 7 couches (une par compétence), on plonge entre les tables, et on arrive devant la matrice des projets, Padel Snipe au centre. Au clic, une matière gluante à la couleur du projet engloutit l'écran et ouvre sa page : en-tête plein écran, chiffres sourcés, dashboard en console de base de données (un onglet par table : SEO, GEO, Ads, Tech…), galerie plein écran. Zéro, une mascotte en pixels, accompagne la visite sans jamais passer sur un texte.

## Lancer

```bash
npm install
npm run dev
```

`npm run build` produit `dist/` (deux pages : `index.html` et `cv.html`). Déploiement Vercel : `vercel.json` est déjà là.

## Modifier le contenu

Le texte général est dans `src/content.ts` (projets, couches du hero, CV : le site et le CV A4 lisent le même fichier). Les pages projet et leurs dashboards sont dans `src/dossiers.ts`. Chaque chiffre est documenté dans `docs/SOURCES.md`.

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
| `src/mascot.ts` | Zéro, la mascotte en pixels, posée sur des « perchoirs » sans texte |
| `src/cv.ts`, `cv.html` | CV A4 imprimable (bouton PDF) |
| `docs/DIRECTION.md` | la direction artistique |
| `.claude/skills/da-monde-en-glyphes/` | les règles de DA (typo, couleurs, mouvement, transitions, méthode de critique) |
| `docs/VEILLE.md`, `docs/CRITIQUES.md` | la veille et les critiques notées de chaque passe |
| `docs/SOURCES.md` | d'où vient chaque chiffre |

Accessibilité : `prefers-reduced-motion` coupe les animations (pas de gluant, fondu simple, graphiques remplis d'un coup) ; les cartes s'ouvrent au clavier (flèches, Entrée, Échap) ; le curseur personnalisé n'existe qu'avec une souris.
