# Hadriel Dié · portfolio v2 (immersif)

Un portfolio en une page, rendu en caractères ASCII. Au scroll, tout monte : un objet 3D sort du sol et se démonte (une couche par compétence). Puis on part à droite, de projet en projet, avec une transition en 4 temps entre chaque fiche. Enfin on plonge dans l'écran d'une salle de contrôle : les dashboards des projets, l'agent IA, le CV. Une mascotte en pixels, Zéro, accompagne la visite.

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
| `src/world.ts` | scène three.js, voyage au scroll (monter, droite, plonger), post-process ASCII avec contours en glyphes (shader) |
| `src/main.ts` | fiches projets et leurs transitions, HUD à filets, salle de contrôle (dashboards), sections IA, CV, contact, scroll Lenis |
| `src/cursor.ts` | curseur en glyphes, aimanté à la grille des cellules ASCII |
| `src/mascot.ts` | Zéro, la mascotte en pixels : physique, lancer, yeux qui suivent, accessoire par section |
| `src/cv.ts`, `cv.html` | CV A4 imprimable (bouton PDF) |
| `docs/DIRECTION.md` | la direction artistique |
| `.claude/skills/da-monde-en-glyphes/` | les règles de DA (typo, couleurs, mouvement, transitions, méthode de critique) |
| `docs/VEILLE.md`, `docs/CRITIQUES.md` | la veille et les critiques notées de chaque passe |
| `docs/SOURCES.md` | d'où vient chaque chiffre |

Accessibilité : `prefers-reduced-motion` coupe les animations (pas d'intro animée, pas de transition, graphiques remplis d'un coup) ; le curseur personnalisé n'existe qu'avec une souris.
