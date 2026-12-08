# Hadriel Dié · portfolio v2 (immersif)

Un portfolio en une page : un objet 3D rendu en caractères ASCII qui se démonte au scroll (une couche par compétence), six projets présentés comme des objets démontables, un graphique en 0 et 1, un mini-jeu de padel jouable, un CV A4 et une mascotte qu'on attrape et qu'on lance.

## Lancer

```bash
npm install
npm run dev
```

`npm run build` produit `dist/` (deux pages : `index.html` et `cv.html`). Déploiement Vercel : `vercel.json` est déjà là.

## Modifier le contenu

Tout le texte est dans `src/content.ts` : projets, chiffres, couches du hero, CV. Le site et le CV A4 lisent le même fichier.

## Structure

| Fichier | Rôle |
|---|---|
| `src/hero.ts` | scène three.js + post-process ASCII (shader) + loupe au curseur + étiquettes à filets |
| `src/main.ts` | rendu des sections, scroll fluide (Lenis), objets démontables, graphiques 0/1 |
| `src/mascot.ts` | Zéro, la mascotte : physique, lancer, yeux qui suivent, accessoire par section |
| `src/arcade.ts` | mini-jeu de padel en ASCII, avec la règle de la vitre |
| `src/cv.ts`, `cv.html` | CV A4 imprimable (bouton PDF) |
| `docs/DIRECTION.md` | la direction artistique et la veille |
| `docs/SOURCES.md` | d'où vient chaque chiffre |

Accessibilité : `prefers-reduced-motion` coupe les animations (pas de boot, pas d'oscillation, graphiques remplis d'un coup).
