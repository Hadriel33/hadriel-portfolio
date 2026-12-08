# Où on en est, et la suite

## État (8 déc. 2026)
- `main` = portfolio v2 (Vite + TypeScript + three.js + Lenis). Refonte « monde en glyphes » le 8 déc. : voyage monter, droite, plonger ; Mona Sans + Departure Mono ; transitions en 4 temps ; contours en glyphes ; Zéro en pixels ; curseur aimanté ; critique 8/10 (`docs/CRITIQUES.md`). L'ancien portfolio RPG Phaser a été retiré (il reste dans l'historique git).
- Aperçu privé : https://claude.ai/artifact/PGNtyYJtmwTADkyDNbC6nJ (se republie depuis `dist/` après `npm run build`).
- Hadriel n'a **pas de terminal** : il regarde le site via l'aperçu, ou via un déploiement Vercel de preview.
- Tout le contenu est dans `src/content.ts` (site + CV A4 `cv.html`). Sources des chiffres : `docs/SOURCES.md`. DA : `docs/DIRECTION.md` et le skill `.claude/skills/da-monde-en-glyphes`. Veille : `docs/VEILLE.md`.

## Infos confirmées par Hadriel
- M2 Data Marketing à l'ESD Bordeaux, diplômé en 2027. Alternance product owner chez Rhinov depuis sept. 2024 (stage Rhinov mai 2024).
- CV source : son CV A4 (Bachelor Chef de projet digital ECV 2022–, L1 Maths-Info 2021, Bac S 2019, CM Espace Santé Étudiant 2023, saisonnier Proxi 2022, B2 anglais, PIX 304, permis B).
- DA : pas trop « Japon ». Références qu'il aime : vidéo three.js MiniDisc Omamori (vue éclatée), effets ASCII (@Skirook, @gruffwashere), Ansenjeo (MMORPG en ASCII), mascotte Claude Code qu'on attrape et qu'on lance.

## Encore à confirmer
- Fin du Bachelor ECV (2025 ? titre Concepteur Designer UI).
- Téléphone sur le CV : non pour l'instant (page publique).

## Prochaines étapes, dans l'ordre
1. Pages de cas, une par projet (contexte, problème, ce qu'il a fait, résultats, captures), même mécanique « objet démonté ».
2. Déploiement Vercel (preview puis prod) pour qu'il voie le site sans terminal ; domaine plus tard.
3. Finitions listées dans `docs/CRITIQUES.md` (texture portrait pour le zoom mobile, première ligne de la console, pluie masquée par les objets).
4. Captures Rhinov (Figma : accès via le connecteur Figma) ; cartes Rhinov et MaCoque encore illustrées.
5. MaCoque : rien n'est fait côté projet ; on partira sur un **configurateur de coque en 3D** (plus tard).
6. Glyphe choisi selon la forme de la cellule (Codrops), son discret, version anglaise.

## Captures
`public/shots/` : prises sur les sites en ligne (Écho, Post-it campus, Padel Snipe) et, pour Smash, en lançant `apps/web/public/jeu/padel-pixel` du repo padel-snipe en local (padelsnipe.com/jeu est derrière la protection Vercel).
