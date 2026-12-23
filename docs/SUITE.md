# Reprendre le travail (à jour le 22 déc. 2026)

**Branche à utiliser : `v6-voyageur`** (la branche `main` contient encore l'ancien portfolio).
Aperçu privé : https://claude.ai/artifact/PGNtyYJtmwTADkyDNbC6nJ (visible d'Hadriel seulement).

## Pour repartir
1. Ouvrir une session Claude Code sur le dépôt `Hadriel33/hadriel-portfolio`, branche `v6-voyageur`.
2. Lire `.claude/skills/da-monde-en-glyphes/SKILL.md` (la DA), `docs/QUALITE.md` (section 4 : ses décisions), puis ce fichier.
3. `npm install`, `npx vite` pour travailler ; `npx vite build && npx vite preview --port 4180` puis `bash scripts/tout-verifier.sh` avant chaque publication.

## Objectif
Décrocher un **CDI de product owner / product manager**, profil 360 (data, UX/UI, marketing). Le site doit être « archi quali, moderne, pas kitsch », et lui ressembler.

## Infos confirmées par Hadriel
- M2 Data Marketing à l'ESD Bordeaux, diplômé en 2027. Alternance product owner chez Rhinov depuis sept. 2024 (stage Rhinov mai 2024). Fin du Bachelor ECV : 2025, à confirmer.
- Intérêts : padel, jeu vidéo (pas de « pixel art », pas de « graphisme rétro »).
- DA : nuit, MMORPG en ASCII (Ansenjeo), pas trop « Japon », pas trop « geek », pas de vocabulaire de base de données, aucune touche affichée.
- Il n'a pas de terminal : il regarde le site par l'aperçu, qui se met à jour depuis `dist/`.
- Contenu : `src/content.ts` (site et CV A4), `src/dossiers.ts` (pages projet), `src/journey.ts` (lignes des stèles). Sources : `docs/SOURCES.md`. Son numéro de téléphone ne va jamais sur le site.

## Fait le 21 déc.
Grain fin partout, voyageur en manteau avec un visage, accueil face au couchant, écran noir corrigé à la source, liens du menu, rideaux, galeries en vraies couleurs, section Outils refaite, CV A4 refait sur la structure de son CV d'origine, poste visé affiché.

## Fait le 22 déc. (retours d'Hadriel : section IA, perspective, herbe, voyageur bleu)
Chaussée de dalles sur l'eau avec reflets, herbe retirée, voyageur en manteau sable, section IA en tableau de bord interactif.

## Fait le 22 déc. (suite) : l'histoire, les décisions, zéro redite
Marche racontée en cinq obstacles (`src/histoire.ts`), serpent à côté du voyageur, section IA retirée de l'accueil et son graphique rangé dans les projets, une décision par projet (`src/decisions.ts`), captures en premier dans les pages projet, fiche CV lisible sans attendre.

## Fait le 22 déc. (troisième passe)
Porte refaite avec le vocabulaire de la salle, pont froid et voyageur clair, passages sans coupure, section IA nouvelle (`src/partage.ts`), CV du site = la feuille imprimable, sac de 22 outils, tous les textes relus.

## Fait le 22 déc. (quatrième passe : gens, projets, CV en 3D, marron)
Gens refaits (`hero.ts`, person), grille et logo lisibles de loin, cartes en affiches de couleur, ouverture carte vers page (`matrix.ts`), pages projet réécrites (`recits.ts`, `essais.ts`), CV qui sort du sac en 3D (`feuille3d.ts`), fond cuir et passage bleu, prune, cuir, phrases d'explication retirées.

## Fait le 22 déc. (sixième passe : la boucle)
Départ de nuit au feu, aube à la lanterne, fin au même feu avec les gens de la route, « Reprendre la route », serpent unique, Rhinov en deuxième, « Voir les projets » à l'accueil.

## Fait le 23 déc. (septième passe : les projets qui vendent)
Voir docs/SOURCES.md, « Passe du 23 déc. ». Disponible en septembre 2027.

## Fait le 23 déc. (huitième passe : un seul fil)
Étapes d'un produit de l'accueil aux projets, clips des produits. Voir SKILL.md, « Page projet ».

## Fait le 23 déc. (neuvième passe : la mise en page)
Un rythme (trois écarts), une grille (deux colonnes), quatre tailles de titres, partout. Bottes, cape et serpent redessinés en 3D (`hero.ts` : bootMesh, capeMesh, snakeRest). Captures et clips refaits en double définition. Voir SKILL.md, « Espacements ».

## Fait le 23 déc. (dixième passe : résultats et poids)
Résultats vérifiés (docs/SOURCES.md, « Passe du 23 déc. (soir) »), Nexta avec son clip, Coach cadeaux dans Rhinov. Première charge de 776 à 519 Ko : polices réduites (`scripts/polices.py`), modèle compressé (`scripts/modele.mjs`, original dans `modeles/`), préchargement. Les cartes de la salle ne se préparent plus pendant un scroll.

## Il manque, côté Hadriel
- Relire les neuf récits (`src/recits.ts`) : ils parlent à la première personne.
- Une phrase de son responsable chez Rhinov, avec son accord écrit.
- Une relecture des sept décisions (`src/decisions.ts`), et le brief d'Orchestre à l'École (sans doute dans son compte personnel ou celui de l'école), pour raconter une décision.
- Révoquer la clé Google présente dans deux fichiers du dépôt privé Nexta (`data/queue/b2b-2026-05-21-*` et `b2b-2026-05-22-*`).
- Un essai sur son ordinateur et son téléphone : la fluidité n'a jamais été vue sur une vraie carte graphique.

## Ensuite
1. Mise en ligne sur Vercel, quand il le dira (il a répondu « pas encore » le 17 déc.) : préversion d'abord. Puis mettre l'adresse complète dans `og:image` et sur le CV A4.
2. Audit MaCoque : projet de fin d'études du M2, à enrichir quand les livrables seront prêts. Ne rien inventer d'ici là.
3. Version anglaise.
4. Passer `v6-voyageur` sur `main`.
