# Où on en est, et la suite

## État (8 déc. 2026)
- `main` = portfolio v4 (9 déc. : boîte à outils, cartes holographiques, affiches en glyphes, carte de joueur, accueil vivant ; process `docs/QUALITE.md` et contrôleur `scripts/verifier.mjs`), sur la base de la v3 « dans la base de données » (Vite + TypeScript + three.js + Lenis), choisi le 8 déc. après une compétition de trois agents (`docs/CRITIQUES.md`, passes 2 et 3) : volume de glyphes, objet HD démonté, matrice de projets centrale, entrée gluante en WebGL, une page plein écran par projet avec dashboard en console (SEO, GEO, Ads, Tech pour Padel Snipe). L'ancien portfolio RPG Phaser et la v2 restent dans l'historique git.
- Aperçu privé : https://claude.ai/artifact/PGNtyYJtmwTADkyDNbC6nJ (se republie depuis `dist/` après `npm run build`).
- Hadriel n'a **pas de terminal** : il regarde le site via l'aperçu, ou via un déploiement Vercel de preview.
- Contenu : `src/content.ts` (site + CV A4 `cv.html`) et `src/dossiers.ts` (pages projet). Sources des chiffres : `docs/SOURCES.md`. DA : `docs/DIRECTION.md` et le skill `.claude/skills/da-monde-en-glyphes`. Veille : `docs/VEILLE.md`.

## Infos confirmées par Hadriel
- M2 Data Marketing à l'ESD Bordeaux, diplômé en 2027. Alternance product owner chez Rhinov depuis sept. 2024 (stage Rhinov mai 2024).
- CV source : son CV A4 (Bachelor Chef de projet digital ECV 2022–, L1 Maths-Info 2021, Bac S 2019, CM Espace Santé Étudiant 2023, saisonnier Proxi 2022, B2 anglais, PIX 304, permis B).
- DA : pas trop « Japon ». Références qu'il aime : vidéo three.js MiniDisc Omamori (vue éclatée), effets ASCII (@Skirook, @gruffwashere), Ansenjeo (MMORPG en ASCII), mascotte Claude Code qu'on attrape et qu'on lance.

## Encore à confirmer
- Fin du Bachelor ECV (2025 ? titre Concepteur Designer UI).
- Téléphone sur le CV : non pour l'instant (page publique).

## Prochaines étapes, dans l'ordre
1. Mesurer la fluidité sur une vraie carte graphique et un téléphone d'entrée de gamme (les captures tournent en rendu logiciel, environ 6 images par seconde) ; baisser la résolution du gluant si besoin.
2. Déploiement Vercel (preview puis prod) pour qu'il voie le site sans terminal ; domaine plus tard.
3. Galerie mobile : montrer les captures mobiles de padelsnipe.com au lieu des captures bureau recadrées.
4. Captures Rhinov (Figma : accès via le connecteur Figma) ; Rhinov et MaCoque ont une couverture typographique, jamais une fausse capture.
5. MaCoque : **configurateur de coque en 3D** (plus tard).
6. Reflet des cartes sous Firefox (pas de `-webkit-box-reflect`) ; version anglaise.

## Captures
`public/shots/` : prises sur les sites en ligne (Écho, Post-it campus, Padel Snipe) et, pour Smash, en lançant `apps/web/public/jeu/padel-pixel` du repo padel-snipe en local (padelsnipe.com/jeu est derrière la protection Vercel).
