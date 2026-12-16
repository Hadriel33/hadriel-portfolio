# Où on en est, et la suite

## État (15 déc. 2026)
- Branche `v6-voyageur` : le voyage du voyageur (moteur de glyphes par matière, `src/engine/`), cinq stèles, porte au logo HD, salle des projets avec dioramas 3D, pages projet de nuit, section IA en cases, CV sobre avec le voyageur équipé, outils colorés. Brief : `docs/BRIEF_V6.md`. Règles : le skill `.claude/skills/da-monde-en-glyphes`.
- Aperçu privé : https://claude.ai/artifact/PGNtyYJtmwTADkyDNbC6nJ (se republie depuis `dist/` après `npm run build`). Il interdit `fetch` sur une adresse `data:` : le modèle du voyageur est décodé en blob avant le chargement.
- Hadriel n'a **pas de terminal** : il regarde le site via l'aperçu.
- Contenu : `src/content.ts` (site + CV A4 `cv.html`), `src/dossiers.ts` (pages projet), `src/journey.ts` (`STATIONS`, lignes des stèles). Sources : `docs/SOURCES.md`.

## Infos confirmées par Hadriel
- M2 Data Marketing à l'ESD Bordeaux, diplômé en 2027. Alternance product owner chez Rhinov depuis sept. 2024 (stage Rhinov mai 2024).
- Intérêts : padel, jeu vidéo (pas de « pixel art », pas de « graphisme rétro »).
- DA : nuit, MMORPG en ASCII (Ansenjeo), pas trop « Japon », pas trop « geek », pas de vocabulaire de base de données, aucune touche affichée.

## Encore à confirmer avec Hadriel
- « Maisons du Monde » nommé dans les textes Rhinov : accord à confirmer.
- Captures d'écran Rhinov publiables (la page Rhinov n'a aucune image réelle).
- Fin du Bachelor ECV (2025 ? titre Concepteur Designer UI).

## Prochaines étapes
1. Essai d'Hadriel sur son téléphone : fluidité, glissé entre les cartes, arrêts aux stèles au doigt.
2. Mesure sur une vraie carte graphique (les captures tournent en rendu logiciel).
3. Déploiement Vercel (preview puis prod), domaine plus tard.
4. Version anglaise.
5. Audit MaCoque : c'est le projet de fin d'études du M2 (décision d'Hadriel, 16 déc.). La page reste telle quelle pour l'instant ; elle sera enrichie (onglets, visuels, notes des 8 axes) quand les livrables seront prêts. Ne rien inventer d'ici là.
