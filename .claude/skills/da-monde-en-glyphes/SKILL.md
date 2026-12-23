---
name: da-monde-en-glyphes
description: Règles de direction artistique du portfolio d'Hadriel Dié (v6, « le voyage de nuit », DA de MMORPG en ASCII) - concept, typographie Anybody + Ronzino + Departure Mono, couleurs, espacements, décor en glyphes, salle des projets et entrée dans une carte, pages projet et dashboards, transitions, textes anti-IA, critères de qualité. À utiliser avant de créer, modifier ou relire toute page, section, animation, shader ou texte du site, et avant chaque publication.
---

# Le voyage de nuit

## L'idée en une phrase
Un MMORPG en ASCII, de nuit : un voyageur traverse le marais, chaque compétence devient une pièce de son équipement, il passe la porte de pierre et entre dans la salle où les projets sont exposés ; au clic, on entre dans une carte jusqu'à la page du projet..  Le CV est une vraie feuille.

Référence principale : le jeu ASCII d'Ansenjeo (décor peint puis converti en caractères, personnages en glyphes éclairés, interface en panneaux sombres à filets gris). Secondaire : les ouvertures ASCII d'Omalauncher (caractères brouillés qui se fixent). On reprend la méthode, jamais l'image.

Deux matières, chacune à sa place :
- **Le glyphe** : le monde. Décor en profondeur, coloré caractère par caractère, ombré (lune derrière, appoint froid de face, torches chaudes), sur un noir profond. Seuls la lune, les flammes et l'objet HD passent le seuil du bloom.
- **Le panneau** : l'information (carte de projet, chiffre, dashboard, CV). Panneau d'interface de MMO : sombre, net, filet de 1 px, petites étiquettes en Departure Mono, titres en Anybody italique.

## Ce qui est retiré, et pourquoi (demandes d'Hadriel)
08/12 : la loupe, le fil d'Ariane et la minimap, les numéros « 01 / 06 », la salle de contrôle globale, la trame de points plate, les kanji (« pas trop Japon »).
09/12 matin : le gluant, les halos de couleur, la section « Et aussi ».
09/12 après-midi (retour v5) :
- **Tout le vocabulaire « base de données / requête »** : tables flottantes, liens, `SELECT`, `sql>`, `projets.snipe`, curseur de terminal. « Trop geek. »
- **Les indications de touches** : aucun `<kbd>`, aucun « Échap », « Entrée », flèches. Le clavier marche, l'écran ne le dit pas.
- L'aiguille (le bec) sur l'accent de « Dié » : elle restait à l'écran pendant la sortie du titre.
- Zéro, la mascotte robot plate : remplacée par un serpent en glyphes, en volume, vivant.

## Typographie
Trois voix, auto-hébergées.

| Rôle | Police | Réglages |
|---|---|---|
| Titres, gros chiffres | Anybody Variable (`--title`) | italique 900, `font-stretch: var(--tw)` (62 %), chiffres `var(--tw2)` (78 %), `word-spacing: .12em`, interligne 0,86 à 0,9 |
| Texte courant | Ronzino (`--text`, Collletttivo, OFL) | 400 / 500 / 700, 17 px / 1,55 |
| Glyphes, ligne des rôles, sources des graphiques | Departure Mono (`--mono`) | **11 ou 22 px uniquement**, jamais de faux gras. Jamais pour une information utile en 11 px : ces textes sont en Ronzino, 14 px au moins |

Échelle : `--t1` à `--t7` dans `:root` (de clamp(64px, 12vw, 200px) à 15 px). Rien en dehors.
Dans une page projet : h2 pour les étapes, h3 pour ce qu'elles montrent. Les titres de section entrent larges et se resserrent sur l'axe de largeur (classe `.tt`).
Interdits : Inter, Space Grotesk, Instrument Serif, Geist, serif italique d'accent, MAJUSCULES espacées, surtitre au-dessus de chaque titre, un seul mot coloré dans un titre.

## Couleurs
| Jeton | Valeur | Usage |
|---|---|---|
| `--night` | `#0b0a1a` | fond du monde (la nuit qui suit le crépuscule ; panneaux `#12112a`, filets `rgba(178, 170, 220, .18)`, des Outils au Contact la page descend de `#120f2a` à la nuit) |
| `--paper` | `#efe6d2` | papier, lumière de l'objet HD, logo |
| `--ink` | `#f2efe8` | texte sur la nuit |
| `--dim` | `#9592ab` | texte secondaire (AA : 6,5 sur la nuit, 6,1 sur un panneau) |
| `--hot` | `#ff2bd6` | le signal : interaction, focus |
| `--lime` | `#d9ef3a` | l'état ; les lucioles |

Décor : verts de marais, bleus de nuit, ocre des roseaux secs, orange des torches, crème de la lune. Les couleurs du décor sont données en hexa sRGB et converties en linéaire par three.js : une teinte sombre disparaît, il faut l'éclaircir et la vérifier à la capture.
Chaque projet a un accent de nuit (le plus proche de la palette des matières) pour sa page ; sa carte porte son diorama.

## Espacements
Échelle unique, en px : 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160. Une bordure fait 1 px.
**Le rythme (23 déc., passe UI)** : trois écarts, pas un de plus, dans `src/styles.css`. `--r1` entre deux idées (au-dessus d'une étape, dans une bande sombre), `--r2` entre un texte et ce qu'il montre, `--r3` à l'intérieur d'un groupe.
**La grille** : deux colonnes partout les mêmes (`--cols`, 5 et 7 douzièmes, gouttière `--cg`). Tout part de l'un des deux bords ; rien n'est centré. Une image prend les deux colonnes ; un écran étroit prend la droite, sa légende à gauche. La marge `--gut` grandit au-delà de 1 680 px de contenu.
**Les tailles** : quatre titres (`--h-xl`, `--h-l`, `--h-m`, `--h-s`), deux propos (`--p-l`, `--p-m`), puis le texte courant. Ne pas écrire un nouveau `clamp()` dans un composant.
**La netteté** : une image a au moins 1,5 fois les pixels affichés à 1 440, 2 fois si possible. Les pièces (`public/pieces`) s'affichent à la moitié exacte de leurs pixels. Le contrôleur vérifie les écarts, les bords et la netteté.

## Le monde et le voyageur (src/journey.ts, src/engine/)
- Un seul moteur de rendu pour tout le site (`src/engine/`) : la scène est rendue en vrais volumes, puis chaque case de la grille reçoit le glyphe de sa **matière** selon la lumière (rampe par matière dans `materials.ts` : sol, pierre, bois, eau, tissu, cuir, acier, braise, cape, écailles...). Contours orientés, tramage, éclat propre à chaque matière : le décor reste en retrait, le personnage ressort. Herbe, rameaux, braises et lucioles en couche fine par-dessus. Réglages à l'œil dans `studio.html` (hors publication), jamais à la valeur par défaut.
- **La boucle** (idée d'Hadriel, 22 déc.) : au départ, la nuit ; il est assis au feu, seul, sans rien, et seul le feu éclaire. Au scroll il se lève (`hero.ts`, `sit`) et part dans le noir. La lanterne de l'arrêt Data fait venir l'aube : la route se découvre. À la fin, au Contact, la même nuit, le même feu, la même place : il a tout son équipement, le serpent, et les gens de la route sont assis avec lui. « Reprendre la route » ramène au départ, sur la même image. Insister au scroll en bas de page fait pareil (demande du 23 déc.) : la nuit se referme en caractères autour du feu et se rouvre sur celui du départ (`src/boucle.ts`). Un petit geste se relâche, l'élan ne compte pas. Ne jamais éclairer le départ autrement que par le feu.
- **La chaussée** (`src/chaussee.ts`, 22 déc.) : une route de dalles posée sur l'eau, bordures et petites bornes lumineuses, qui file vers la porte HD. C'est elle qui fait la perspective : la courbe reste ample (`pathX`), le cadre s'ouvre en marche (47°) et se resserre à l'arrêt (36°). Elle s'élargit en place ronde à chaque stèle. Des piles en ruine, loin de la route, répètent la fuite.
- **L'eau** est un miroir (`REFL_F` dans `renderer.ts`, option `refl`) : le couchant et le décor s'y reflètent, à la taille de la grille. Ne pas la recouvrir.
- **Pas d'herbe en brins semés au hasard** (« pas fan de l'herbe ») : des touffes de joncs serrées, des nénuphars à plat, de l'eau nue entre elles.
- **Le grain** : cases de 7 px (6 sur téléphone, 5 à 6 dans les cartes, le CV et le feu de camp), un échantillon par case. Jamais au-dessus : à 12 px, le personnage et les arbres redeviennent des blocs, et l'image fait bon marché.
- **Le manteau** : sable clair, à plis et galon terre cuite, avec une tunique prune ; jamais bleu (« pas fan du voyageur couleur bleu »). Il le porte depuis le départ (matière « manteau »), les bras passent dessous ; à la stèle Marketing, il prend la couleur « cape » et l'emblème HD. Le tissu est attaché au corps (`Cloth.carry`) : il ne traîne jamais, même sur un appareil lent. Cinq stèles, dans l'ordre du titre : Data = la lanterne (vraie lumière), UX/UI = les bottes, Tech = la lame, Marketing = la cape à l'emblème, IA = le serpent (son compagnon). Une ligne sourcée par stèle, rien d'autre. Pas de dialogue, pas de points de vie, pas de quête.
- La fin, au Contact (`src/campfire.ts`) : il est revenu au feu de camp, assis sur une pierre, les mains sur le pommeau de la lame plantée devant lui, la lanterne posée à côté, la cape sur le dos, le serpent enroulé au bord du feu, les étincelles qui montent. Il est parti du feu, il y revient. La scène est à côté des liens (au-dessus sur téléphone), jamais sous un texte.
- **L'histoire (`src/histoire.ts`, 22 déc.)** : la route est la vie d'un produit. On part dans le flou ; à chaque arrêt quelque chose bloque, et la pièce débloque la suite sous nos yeux. Data : la route est dans le noir, la lanterne allume les bornes une à une. UX/UI : la route s'arrête dans l'eau, des pierres montent sous ses pas. Tech : des ronces, la lame les coupe. Marketing : la route est vide, des gens arrivent, une lanterne à la main. IA : la grille est fermée, le serpent marche à côté du voyageur, se glisse entre les barreaux, la grille se lève. Un arrêt sans obstacle n'a pas de raison d'être.
- L'arrêt : le voyageur s'arrête, se tourne, ramasse la pièce ; l'étiquette dit d'abord ce qui bloque, puis (pièce ramassée) la compétence et comment il s'y prend. Un aimant doux cale la page sur l'arrêt.
- **Pas de redite** : un fait se dit à un seul endroit. Accueil : la promesse, sans chiffre. Arrêts : la façon de travailler, sans chiffre. Cartes : un fait. Page projet : les captures, une décision, les chiffres. CV : le parcours.
- Une décision par projet (`src/decisions.ts`) : ce qui bloquait, les pistes, celle gardée et pourquoi, ce que ça a donné. On ne prétend jamais un résultat ; on ne répète pas non plus « pas de résultat » d'une page à l'autre.
- Aucun contenu ne dépend d'une animation pour être lisible (la fiche du CV restait vide sur un appareil lent).
- Graphique à manipuler (`src/ia.ts`, données `src/iadata.ts`) : Écho (le seuil de mise en ligne) et Padel Snipe (la visibilité dans les moteurs d'IA), dans leur page, sans cadre.
- Le sac (`src/toolbox.ts`) : 22 outils, une couleur chacun (choix d'Hadriel), le nom en vrai texte net, un motif au grain fin qui montre l'usage. Quatre tuiles larges pour le poste visé (Figma, Redmine, GA4, Claude Code), les autres rangées par métier, puis une ligne « Aussi dans le sac ». N'oublier aucun outil. Aucun logo copié.
- Le visage : la capuche couvre le crâne et le front, son fond est dans l'ombre ; deux yeux, des sourcils, un nez, une bouche, posés sur la peau.
- Le CV : une seule feuille (`src/cvfeuille.ts`), pour l'imprimable (`cv.html`) et pour la section du site (`src/cvsection.ts`, shadow DOM). Hadriel aime l'imprimable : c'est elle qu'on montre, blanche, posée sur la nuit, l'essentiel à gauche. Plus de portrait ni d'onglets. Une seule page A4, cinq corps de texte, une échelle d'espaces.
- La section IA (`src/partage.ts`, `src/bassin.ts`) : « Ce que je confie à l'IA ». Une scène du moteur, pleine largeur : le serpent du voyage nage dans l'eau libre, puis à côté d'une lanterne, puis bute sur la grille ; trois colonnes lisibles sans rien cliquer. **Le serpent est partout le même modèle 3D, le même vert** (`Companion`, matière « écailles ») : jamais un serpent dessiné à plat. Un seul à l'écran à la fois.
- La porte et la salle sont le même lieu (`src/sanctuaire.ts`) : même roche, même arche de claveaux, mêmes niches allumées dehors et dedans ; la baie se voit à travers la grille. La route finit droit dans l'axe.
- Le pont est froid et sombre (violet), le voyageur clair : ils ne sont jamais de la même famille.
- Le corps du voyageur : mannequin animé CC0 de Quaternius (voir `docs/SOURCES.md`), habillé d'enveloppes moulées sur le corps.
- Perf : le monde ne se dessine pas hors de l'écran, densité de pixels plafonnée à 1,5, qualité qui baisse d'elle-même si les images ralentissent. Aucune allocation lourde par image.

## Le son
Fabriqué sur place (`src/son.ts`) : feu, eau, pas, une note par pièce. Coupé au départ, un seul bouton « Son » en bas à droite, dans le monde et au feu de la fin. Il se tait dans les projets.

## Les transitions
- Entre deux parties, la suivante grignote le bas de celle qui part, à sa couleur exacte (`src/curtain.ts`) : jamais de ligne ni de bande entre deux sections. Au rythme du scroll, rien ne joue tout seul.
- Entrer dans un projet (`src/matrix.ts`, morph) : la carte EST déjà la page en petit (sa couleur, sa scène, son titre, même mise en page). Son cadre s'ouvre jusqu'aux bords, la scène et le titre glissent à leur place, la salle reste visible autour. Fermer fait l'inverse. Le projet suivant est annoncé en plein écran, à sa couleur : au clic il devient sa page. Jamais de voile, d'image figée ni de fondu au noir.
- Les fonds changent de terre en descendant : nuit bleue (IA), prune, cuir (Outils), brun sombre (CV), nuit du feu de camp. Hadriel tient au marron ; le passage du bleu au marron se travaille, on ne retire pas la couleur.
- Le CV sort du sac (`src/feuille3d.ts`) : une feuille en caractères, courbée, éclairée par le feu, qui se pose et devient la page nette. C'est le résumé de la DA : le monde en glyphes mène à quelque chose de simple et lisible.
- Mouvement réduit : pas de rideau, des fondus courts.

## La salle des projets
- On n'impose pas de faire défiler les neuf cartes au scroll : la salle est un temps de scroll, on parcourt les cartes au clic, au glissé, aux deux flèches ou au clavier.
- Neuf projets, dans cet ordre : Padel Snipe, Rhinov (son poste de product owner), Écho, Padel Snipe Smash, Nexta, Post-it campus, Village Vivant, Orchestre à l'École, Audit MaCoque. L'accueil a un accès direct : « Voir les projets ».
- Les cartes sont des affiches : la couleur du projet (`src/recits.ts`), sa scène en glyphes (src/dioramas.ts ; seule celle du centre tourne), son titre, une ligne. Ni équerres, ni filets, ni étiquettes.

## Page projet
Chaque projet est un lieu, pas une fiche. Hadriel, 22 déc. : « ne pas avoir des patterns IA ».
- **La même route partout** (Hadriel, 23 déc. : « les étapes classiques pour monter un produit », « clair pour la personne qui va le recevoir »). Cinq mots, toujours les mêmes et dans cet ordre : Comprendre (la lanterne, data), Concevoir (les bottes, UX/UI), Construire (la lame, tech), Lancer (la cape, marketing), Améliorer (le serpent, IA). Les arrêts de l'accueil les annoncent, chaque page projet les refait (`ETAPES` et `RECITS`, `src/recits.ts`). Un projet ne garde que les étapes où il a quelque chose de vrai à montrer.
- L'ouverture répond à trois questions : ce que c'est, mon rôle, où ça en est aujourd'hui.
- Une étape = la pièce, le mot, une phrase, puis UNE chose à voir ou à essayer qui prouve cette phrase. Le texte et ce qu'il y a dessous parlent du même sujet.
- Le produit se montre en mouvement (`public/films`) : clips muets, en boucle, seulement à l'écran, arrêtés au clic, immobiles en mouvement réduit. Données de démonstration, dites sous l'image.
- Une image est assez grande pour être lue (82 % de la page, à gauche puis à droite), avec une légende quand elle ne se comprend pas seule. Des données de démonstration se disent sous l'image.
- Aucun texte ne passe sur la scène de l'ouverture : le crédit est sous la phrase, dans la même colonne.
- Les images montrent le produit, jamais une page de connexion. Pas de chiffre de développeur dans l'histoire (lignes de code, commits) : des preuves produit.
- Des choses à manipuler, faites avec de vraies règles : la course à l'ouverture (Padel Snipe), les 2 109 anciennes adresses du blog et les trois règles du tiroir d'options écrites dans son cahier des charges (Rhinov), le seuil (Écho), la balle contre la vitre (Smash), huit annonces (Post-it campus), l'humeur (Village Vivant), les 27 sources (Nexta), la jauge (Orchestre à l'École), la netteté d'une photo imprimée (Audit MaCoque).
- **Interdits, parce qu'ils sentent le gabarit d'IA** : cartes de chiffres alignées, étiquette à petit carré au-dessus d'un titre, pastilles de compétences, onglets « Tableau de bord », listes à puces, « Source : » sous chaque bloc, équerres d'interface, titres passe-partout (« Ce que j'ai fait », « À quoi ça ressemble »). Un chiffre se met dans une phrase, son renvoi mène à la liste des sources en bas.

## Le serpent
Un seul serpent, un seul personnage. Pendant le voyage, c'est la pièce IA : il marche à côté du voyageur, à son pas (`Companion`, histoire.ts). À la porte, il se glisse entre les barreaux et devient le guide du reste du site (`src/mascot.ts`, en glyphes, en volume, qui ondule, suit le pointeur, sort la langue). Il ne se montre jamais deux fois : caché pendant le voyage, caché sur la feuille du CV, caché au Contact quand le feu de camp (où il est enroulé près du feu) est à l'écran. Il a ses perchoirs : **il ne passe jamais sur un texte ni sur un chiffre**, sa bulle non plus.

## Textes
- Accueil : pas d'encadré d'informations (« un peu too much », 23 déc.). Une phrase dit le poste et ce qu'il cherche ; le reste est dans le CV.
- Aucune phrase qui explique ce qu'on voit déjà (« Tout tient sur une page. Les noms fléchés ouvrent le projet. » : retirée par Hadriel). Pas de slogan en deux temps, pas d'aphorisme.
- Les gens de l'arrêt Marketing sont de vraies personnes (`hero.ts`, person) : corps du voyageur, tenues, coiffures et postures différentes. Jamais de formes tournées au tour (« trop moche »).
- Écrire pour un recruteur produit, pas pour un développeur : « un serveur qui arbitre chaque point », jamais « serveur autoritaire ». Une carte dit ce que c'est, la page donne les chiffres.
- Une justification se vérifie à la source ; sinon on écrit le fait, sans la raison.
- Anti-IA strict : zéro tiret cadratin, zéro emoji, pas de triade de rythme, pas de « pas X, mais Y », pas de mot creux (véritable, au cœur de, levier, booster, sublimer). Relire `docs/VEILLE.md` et `docs/QUALITE.md` avant d'écrire.
- Tout chiffre vient de `src/dossiers.ts` ou `src/content.ts`, documenté dans `docs/SOURCES.md`. Écho : 93 % (28/30). Nexta : « le DG », pas de chiffres financiers.
- Jamais de numéro de téléphone, jamais de nom de client réel.

## Qualité
- Process : `docs/QUALITE.md`. Contrôles : `node scripts/verifier.mjs http://localhost:4180/` après `npx vite build` et `npx vite preview --port 4180` ; tout d'un coup, en parallèle : `bash scripts/tout-verifier.sh`.
- Captures bureau 1440 × 900 et mobile 390 × 844 à chaque étape du voyage (accueil, sentier, porte, salle, chaque section, chaque rideau à mi-course).
- Plusieurs pistes : agents séparés en compétition, on garde la meilleure.

## Avant de publier
- [ ] `npx tsc -p . --noEmit && npx vite build` passent ; le contrôleur ne relève aucune faute.
- [ ] Aucun texte coupé, superposé ou couvert par le serpent.
- [ ] Aucun mot de base de données, aucune touche affichée.
- [ ] Departure Mono en 11 ou 22 px seulement ; zéro tiret cadratin, zéro emoji.
- [ ] Mouvement réduit vérifié, 0 débordement horizontal, 0 erreur console.
- [ ] Note de critique au moins 8 sur 10.
