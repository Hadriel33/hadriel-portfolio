# Brief v3 du portfolio (8 déc. 2026)

Brief commun aux agents mis en compétition. Chaque agent construit une version complète du site dans sa propre copie du repo. Hadriel choisit sur captures ; on garde la meilleure, on y reprend les bonnes idées des autres.

## Ce qu'Hadriel a demandé (ses mots, résumés)
1. **Effet wow, qualité partout** : décor, ombres, lumière, espaces. « Il faut vraiment qu'on puisse comprendre. »
2. **Comme si on était dans la base de données** : un effet 3D en profondeur, comme le « cerveau » de l'agent Biped (des milliers de points en plusieurs plans, brouillard, lueur, impulsions qui voyagent). Voir `ia-week-biped/src/components/cerveau/` si le dossier existe (`/home/user/ia-week-biped`).
3. **Niveau de détail du jeu ASCII d'Ansenjeo** (référence : `refs/ansenjeo.jpg`) : des glyphes fins et denses, colorés caractère par caractère, avec un halo lumineux autour de l'objet, des particules qui montent, sur un noir profond. Une interface fine (traits de 1 px, mono serrée).
4. **Le fond est à améliorer** : plus de trame de points plate.
5. **Plus de loupe** qui révèle le rendu 3D sous les glyphes : à retirer.
6. **Plus de fil d'Ariane** en bas (rail, minimap de carrés) : à retirer. « Ça ne se fait plus trop. »
7. **Plus de numéros** (« 01 / 06 », le grand numéro qui traverse l'écran) : à retirer.
8. **Une matrice de projets centrale**, pas une fiche à droite : la carte Padel Snipe au centre ; au scroll, les cartes arrivent de la droite et partent à gauche ; **au clic, on zoome dans la carte** et on entre dans le projet.
9. **Entrer dans le projet** : une page plein écran par projet, avec la DA du projet (ses couleurs, son ambiance) déclinée de la DA générale. Voir en grand ce qu'il a fait : captures plein écran, galerie.
10. **Un dashboard par projet** à la place de la « salle de contrôle » (jugée pas claire) : un vrai dashboard data moderne, bien espacé, lisible, pertinent pour le projet. Montrer ses compétences : **SEO, Ads, GEO, tech, chiffres**.
11. **Le gluant** : il adore l'effet gluant (« le gluant de monster joker »). Référence non retrouvée : on l'interprète comme une matière liquide, des formes qui fusionnent (metaballs, filtre « goo »), utilisée pour les transitions et les interactions.
12. **Zéro, la mascotte en pixels**, intégrée au décor : ombre portée, lumière, il vit dans la scène.
13. C'est un **portfolio** : il doit révéler ses compétences (data, UX/UI, tech, marketing, SEO, GEO, ads, IA, sport, gaming).

## Contraintes non négociables
- **Rien inventer.** Tous les chiffres viennent de `src/dossiers.ts` (pages projet) et `src/content.ts`. Chaque chiffre affiché garde sa source visible (petite ligne « Source : … »). Pas de chiffre décoratif ou illustratif présenté comme réel.
- **Textes en français clair**, sans tiret cadratin, sans emoji, sans mots creux (règles du skill `anti-ia` du repo Biped, et du skill DA `.claude/skills/da-monde-en-glyphes/SKILL.md`). Espaces insécables avant `: ; ? ! %` (le TreeWalker de `main.ts` le fait déjà).
- **Typo** : Mona Sans Variable (titres, texte) et Departure Mono (données, HUD) seulement à 11 ou 22 px. Déjà installées via fontsource.
- **Stack** : Vite + TypeScript + three.js + Lenis, pas de framework. `npx tsc -p . --noEmit` et `npx vite build` doivent passer. Le site est servi depuis un sous-dossier : chemins relatifs (`./shots/...`).
- Pas de numéro de téléphone. Pas de nom de personne réelle autre qu'Hadriel. Pas de clé d'API.
- `prefers-reduced-motion` respecté ; mobile (390 × 844) aussi soigné que le bureau ; pas de débordement horizontal ; 60 i/s visé (pixel ratio plafonné à 2, rien d'alloué à chaque image).
- Accessibilité : les cartes sont des boutons ou des liens au clavier (Entrée ouvre, Échap ferme), contrastes lisibles.
- Le CV A4 (`cv.html`) et la section CV restent.

## Matériel disponible
- Captures HD de padelsnipe.com : `public/shots/snipe/bureau-*.webp` (1920 × 1200) et `mobile-*.webp`.
- Captures existantes : `public/shots/echo.webp`, `campus.webp`, `snipe.webp` (600 × 900, mobile), `smash.webp`, `smash-title.webp` (1200 × 554).
- Rhinov et MaCoque n'ont pas de captures : couverture typographique ou graphique assumée, jamais une fausse capture.
- Le code actuel : `src/world.ts` (scène three.js + shader ASCII + contours Sobel), `src/main.ts`, `src/mascot.ts` (Zéro), `src/cursor.ts`, `src/styles.css`.

## Livrables de chaque agent
1. Le site complet dans sa copie, qui compile.
2. Des captures dans `shots-v3/` de sa copie : bureau 1440 × 900 et mobile 390 × 844, à au moins ces moments : accueil, matrice (carte centrale), entrée dans un projet (pendant la transition), page Padel Snipe (haut, dashboard SEO, dashboard GEO, galerie), une autre page projet.
3. Une autocritique notée sur 10 avec la grille `.claude/skills/da-monde-en-glyphes/references/critique.md`.
4. Un court compte rendu : choix faits, ce qui marche, limites connues.
