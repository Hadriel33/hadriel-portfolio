---
name: da-monde-en-glyphes
description: Règles de direction artistique du portfolio d'Hadriel Dié (v3, « dans la base de données ») - concept, typographie Mona Sans + Departure Mono, couleurs, espacements, rendu en glyphes, matrice de projets et entrée dans une carte, pages projet et dashboards, critères de qualité. À utiliser avant de créer, modifier ou relire toute page, section, animation, shader ou texte du site, et avant chaque publication.
---

# Dans la base de données

## L'idée en une phrase
On vole à l'intérieur d'une base de données vivante, dessinée en glyphes : l'objet HD monte et se démonte, on plonge entre les tables, on arrive devant la matrice des projets, et au clic on entre dans une carte, entre les glyphes de son affiche, jusqu'à la page du projet, à sa couleur.

Deux matières, chacune à sa place :
- **Le glyphe** : le monde (le volume de tables en profondeur, l'objet HD, les particules). Fin, coloré caractère par caractère, lumineux, sur un noir profond. Niveau de détail visé : le jeu ASCII d'Ansenjeo.
- **La carte** : l'information (projet, chiffre, dashboard, CV). Nette, opaque, aux couleurs du projet, posée dans le monde avec une épaisseur, une ombre et un reflet. Lumière neutre.

## Ce qui est retiré, et pourquoi (demande d'Hadriel, 08/12/2026)
- La loupe qui révèle la 3D sous les glyphes : gadget, gêne la lecture.
- Le fil d'Ariane et la minimap en bas : « ça ne se fait plus ».
- Les numéros « 01 / 06 » et le grand numéro qui traverse l'écran.
- La « salle de contrôle » globale : pas claire. Remplacée par un dashboard par projet.
- La trame de points plate du fond : remplacée par le volume de tables en profondeur.
- Les kanji : « pas trop Japon ».

Retirés le 09/12/2026 (retour v4, `docs/BRIEF_V5.md`) :
- Le gluant (« l'effet bave ») : `goo.ts`, la flaque sous la matrice, l'entrée gluante. « Hors DA. »
- Les halos de couleur : lueur bleue au sol, lueur à la couleur du projet autour des cartes. La lumière reste neutre (blanc chaud).
- Les consignes clavier et la phrase sous la matrice. Le clavier marche toujours, sans le dire.
- La section « Et aussi » (BricoMax, M1 Data, padel-bot) : on ne la détaillait pas.

## Typographie
Deux familles, auto-hébergées (`@fontsource-variable/mona-sans`, `@fontsource/departure-mono`).

| Rôle | Police | Réglages |
|---|---|---|
| Titres | Mona Sans Variable | `font-stretch: 125%`, graisse 820 à 900, interlettrage -0,03em, interligne 0,86 à 1 |
| Texte courant | Mona Sans Variable | 17 px / 1,55, 64 caractères par ligne au plus |
| Chiffres de dashboard | Mona Sans Variable | graisse 700 à 850, `tabular-nums` sur les données seulement |
| Interface, étiquettes, console, sources | Departure Mono | **11 ou 22 px uniquement** (grille de 11 px), jamais de faux gras |

Interdits : Inter, Space Grotesk, Instrument Serif, Geist, serif italique d'accent, MAJUSCULES espacées, Departure Mono au-delà de deux lignes.

## Couleurs
| Jeton | Valeur | Usage |
|---|---|---|
| `--night` | `#07060b` | fond du monde |
| `--paper` | `#efe6d2` | papier, section IA |
| `--ink` | `#f2efe8` | texte sur la nuit |
| `--dim` | `#8d8a99` | texte secondaire (AA) |
| `--hot` | `#ff2bd6` | le signal : interaction, focus, impulsions de données |
| `--lime` | `#d9ef3a` | l'état : en direct, validé |

Chaque projet a sa DA (`bg`, `ink`, `accent` dans `content.ts`) : sa carte, son affiche en glyphes, sa page entière. Le monde, lui, reste neutre : pas de halo à la couleur du projet. La DA générale reste (typo, espacements, structure) ; seule la couleur change.

## Espacements
Échelle unique, en px : 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192. Rien en dehors.
- Marge de page : `max(5vw, 20px)`. Largeur de lecture : 1280 px au plus.
- Entre deux sections : 128 à 192 (bureau), 96 (mobile). Entre un titre et son contenu : 32 à 48.
- Carte de dashboard : 24 à 32 de marge intérieure, 16 à 24 entre cartes. Une seule idée par carte.
- On sépare par l'espace avant les bordures. Une bordure fait 1 px.

## Le monde en glyphes
- Fond : un volume three.js de glyphes (atlas Departure Mono) en plusieurs plans, brouillard, taille selon la distance, halo (bloom) retenu. Des impulsions voyagent le long des lignes, comme les influx du cerveau Biped.
- Objet HD : plaques de caractères colorés, halo, particules qui montent. Il monte puis se démonte en 7 couches étiquetées (traits de 1 px vers une colonne d'étiquettes).
- Aucune allocation par image ; rendu suspendu quand une page projet couvre l'écran.

## La matrice de projets
- Neuf projets, dans cet ordre : Padel Snipe, Padel Snipe Smash, Écho, Post-it campus, Village Vivant, Nexta, Orchestre à l'École, Rhinov, Audit MaCoque. Padel Snipe au centre en arrivant, avec la marque « Projet phare » (pas de numéro).
- Au scroll, les cartes arrivent par la droite et partent à gauche. La carte du centre est grande, sous un projecteur blanc, avec reflet au sol et ombre ; les autres reculent en profondeur et tournent.
- Une carte est un objet (`src/matrix.ts`, `src/matrix.css`) : une tranche en couches fines (visible quand elle tourne), une face avec l'affiche en glyphes en retrait derrière le texte (elle glisse au survol et quand la carte tourne), une ombre au sol, un reflet. Aucun halo de couleur.
- Chaque projet a son affiche en glyphes (`src/posters.ts`), une forme simple et reconnaissable, à sa couleur, animée sobrement : terrain vu de haut et horloge (Snipe), joueur en pixels et balle sur la vitre (Smash), orbe (Écho), post-it (Campus), maison et villageois (Village), jauges et courbe (Nexta), violon sur une portée (OAE), canapé (Rhinov), coques (MaCoque). Les vraies captures restent dans les pages projet.
- Clic sur la carte du centre : on entre. Clic sur une carte de côté : elle vient au centre. Clavier (flèches, Entrée, Échap) : il marche, l'écran ne le dit pas. Sous la requête SQL, rien.
- Chaque carte dit : ce que c'est, le titre, les compétences en puces (SEO, GEO, Ads, Tech…). Pas de numéro.

## Entrer dans une carte
- La carte vient vers la caméra et remplit l'écran, l'affiche grandit jusqu'à ce qu'on passe entre deux caractères, puis la page apparaît dans la couleur du projet. 1,35 s au total, dessiné sur un seul canvas.
- Sortir (Échap, retour) : le chemin inverse si la carte est au centre de la matrice, un fondu sinon. Projet suivant : un fondu par la couleur du projet.
- Mouvement réduit : un fondu court. `?slow=N` ralentit les transitions N fois pour les vérifier image par image.

## Page projet
Plein écran, adresse `#projet/<id>`, retour arrière et Échap ferment.
1. En-tête plein écran : ce que c'est, titre, accroche, rôle, période, puces de compétences, grande capture dans un cadre (ou couverture typographique assumée s'il n'y a pas de capture, jamais une fausse capture).
2. Ce qu'il a fait.
3. Chiffres clés (4 au plus), chacun avec sa source.
4. Dashboard : console de base de données, un onglet par table (`snipe.seo`, `snipe.geo`…). Graphiques SVG faits main (line, bars, pair, gauges, list, funnel, flow, rule), chacun avec sa source en Departure Mono 11 px.
5. Galerie plein écran (visionneuse au clic).
6. Projet suivant (fondu par sa couleur).

## Zéro, la mascotte
Personnage en pixels, ombre portée et lumière à la couleur du projet, accessoire selon le projet. Il a une zone réservée par section : **il ne passe jamais sur un texte ni sur un chiffre**, sa bulle non plus.

## Motion
- Dans la scène, tout est indexé sur le scroll ; le temps sert à la vie ambiante.
- Courbes : smootherstep pour la caméra, `cubic-bezier(.2,.7,.2,1)` pour le DOM ; 600 à 1 000 ms, rien au-delà de 1,5 s.
- `prefers-reduced-motion` : fondus, pas de distorsion, pas de zoom.

## Textes et preuves
- Skill `anti-ia` : zéro tiret cadratin, zéro emoji, pas de triade, pas de mot creux.
- Tout chiffre vient de `src/dossiers.ts` ou `src/content.ts`, documenté dans `docs/SOURCES.md`. Une mesure absente se dit (ex. pubs Padel Snipe : dispositif, pas de résultat).
- Jamais de numéro de téléphone, jamais de nom de client réel.

## Qualité
- **Le process complet est dans `docs/QUALITE.md`** (cadrer, lire les références image par image, proposer, veille technique, construire, contrôler, relire, livrer) avec le tableau des retours d'Hadriel devenus règles. Le lire avant tout chantier.
- Contrôles automatiques : `node scripts/verifier.mjs http://localhost:4180/` après `npx vite build` et `npx vite preview --port 4180`. Zéro faute avant de livrer.
- Skills d'appui : `ui-ux-pro-max` (revue d'interface), `dataviz` (dashboards).
- Captures bureau 1440 × 900 et mobile 390 × 844 à chaque étape du parcours, transition comprise (à mi-parcours).
- Critique notée sur 10 dans `docs/CRITIQUES.md` (grille `references/critique.md`). On ne publie pas sous 8.
- Plusieurs pistes possibles : les mettre en compétition (agents séparés), noter, garder la meilleure, y greffer le meilleur des autres.

## Avant de publier
- [ ] `npx tsc -p . --noEmit && npx vite build` passent.
- [ ] `node scripts/verifier.mjs <url de preview>` : zéro faute.
- [ ] Captures relues : aucun texte coupé, superposé ou couvert par Zéro.
- [ ] Zéro tiret cadratin, zéro emoji dans `index.html` et `src/`.
- [ ] Departure Mono en 11 ou 22 px seulement.
- [ ] Mouvement réduit vérifié, 0 débordement horizontal, 0 erreur console.
- [ ] Note de critique au moins 8 sur 10.
