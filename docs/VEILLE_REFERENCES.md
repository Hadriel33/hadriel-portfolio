# Veille références (16 déc. 2026)

Audit des 28 posts envoyés par Hadriel comme barre de qualité, comparés au site actuel (branche v6-voyageur), puis techniques open source pour combler les écarts. Rien n'a été codé.

## Méthode

- Posts lus via le miroir `api.fxtwitter.com` (texte, médias). Vidéos téléchargées, 5 à 8 images extraites par vidéo et regardées une à une. Photos regardées en entier. Médias gardés hors du dépôt (dossier de travail).
- Post illisible : `thebuggeddev/status/2129807127321722907`, supprimé par son auteur (fxtwitter 404, l'API de syndication de X renvoie « This post was deleted by the post author »). Rien n'est dit sur son contenu.
- Site capturé avec Playwright (chromium, rendu logiciel SwiftShader, environ 4 i/s) sur `npx vite --port 4210`, bureau 1440 × 900 à 0,05 ; 0,2 ; 0,35 ; 0,5 ; 0,65 ; 0,8 ; 0,9 ; 0,97 de la hauteur, plus six plans dans la scène de 900vh (trois stèles, deux plans de porte) et un arrêt long à la stèle Data. Mobile iPhone 13 aux mêmes fractions.
- Limite : à 4 i/s, le voyageur rattrape le scroll lentement (il marche, il ne se téléporte pas). Ce qui dépend de la fluidité est signalé « à vérifier sur vraie carte graphique ».
- Étoiles relevées le 16 déc. via `gh search repos` et `ungh.cc` ; licences lues dans le fichier LICENSE brut de chaque dépôt.

## 1. Les références, une ligne chacune

| # | Post | Ce qu'on y voit | Trait de qualité |
|---|---|---|---|
| 1 | Ansenjeo 2111616729147204067 | Écran d'artisanat : une lame en glyphes change de matière (glace, braise, sang) avec runes et lueur | Finition : chaque matière a ses glyphes, sa couleur et son halo |
| 2 | Ansenjeo 2129317114183827756 | Monture en vue de dessus dans une prairie verte, puis panneau « Look » | Densité : herbe verte, fleurs blanches, aucune zone vide ; panneau à filets gris |
| 3 | Ansenjeo 2130778489447907717 | Personnages en armure, cheveux blancs en boucles, cape rouge, lame émissive turquoise | Finition du personnage : 60 à 90 cases de haut, un motif par matière, liserés, contre-jour |
| 4 | Ansenjeo 2131866921205112889 | Robe verte brodée, mage au halo de feu | Finition : broderie en glyphes, accents émissifs qui passent le bloom |
| 5 | noireservoir 2132063386230026442 | Île japonaise en voxels (three.js), brume, lucioles, cascade ; fin sur un sceau rouge | Lumière : brume claire, profondeur atmosphérique, lumière chaude localisée |
| 6 | Palakonweb 2131306647515730258 | Pied de page : paysage peint en trame, grand mot évidé dans le ciel | Composition : typographie géante intégrée à l'image |
| 7 | seanaiux 2130699996110672028 | Trois cartes, un objet 3D tramé par carte, fond clair, lime, noir | Densité maîtrisée : un sujet par carte, trame fine, marges larges |
| 8 | 0xrinx 2130774970662006792 | Lac en pixels, quatre saisons, rayons de soleil, feuilles qui tombent | Lumière : rayons volumétriques et reflets d'eau. Le code montré porte une mention interdisant l'usage par des outils d'IA : idée seulement |
| 9 | aiiii498 2130876183000883370 | Présente `living-ascii` : herbe en 160 000 brins, chaque glyphe tourne avec le brin | Mouvement : glyphes orientés selon la matière, couleur fidèle |
| 10 | Skirook 2128125289935020120 | Méduse annotée, papillon rose, anneaux en trame, une photo d'aile irisée | Typographie technique : légendes mono reliées au sujet par un trait de 1 px |
| 11 | Skirook 2130705709079876025 | Comparateur glissant : anneaux en glyphes d'un côté, verre rose de l'autre | Mouvement : transition par volet, même objet dans deux rendus |
| 12 | Skirook 2132855753224380909 | Cascade en lignes de glyphes, de jour, couleurs franches | Lumière : une scène de glyphes peut être claire et lisible |
| 13 | elizaognyanova1 2130399951889088623 | Trois cartes noires, faisceaux lumineux en glyphes, avions | Lumière : traînées blanches très lumineuses sur noir, un geste par carte |
| 14 | sucodeee 2130291816276910197 | Minnow : aquarium en pixels sous le titre | Densité : décor vivant sous une typographie sobre |
| 15 | sucodeee 2130452238267265099 | Dossiers qui s'ouvrent au survol | Mouvement : micro-interaction douce, ombres justes |
| 16 | athrix_codes 2130300085296865469 | Grille de tuiles de marques, un guépard qui court à travers toutes | Composition : une technique par tuile, un fil qui les relie |
| 17 | athrix_codes 2130511719793631567 | Sept affiches de marques fictives, visuel en points ou lignes, logo net | Typographie : étiquette mono en coin, logo propre, un seul sujet |
| 18 | kitesmotion 2130274883955486882 | Carte holographique, matières au choix | Finition : reflets irisés, inclinaison au pointeur |
| 19 | simonschubert 2130428803029574082 | Omalauncher : ouverture en caractères brouillés qui se fixent | Mouvement : apparition par brouillage puis fixation |
| 20 | SyntheVisuals 2130386928134709313 | Affiches : capitales imbriquées, ligatures inventées, texte devant et derrière l'image | Typographie : composition prise de risque |
| 21 | MarceloDesignX 2130412287903043704 | Galerie de composants (React Bits, Aceternity...) | Rien de visuel à reprendre : look devenu standard |
| 22 | brunosolenne 2130381591000014930 | Six sites de ressources, vidéo de sites (statues en nuage de points) | Liste de ressources ; confirme la mode du nuage de points |
| 23 | Ethanm876 2130377114579038442 | Recordmee, CTA Gallery, Fontshare | Liste de ressources, pas de trait propre |
| 24 | Ben_escrito 2130316246251974672 | Dix « skills » de design pour IA | Liste ; utile seulement comme liste noire des tics d'IA |
| 25 | thebuggeddev 2129807127321722907 | Illisible (post supprimé) | Non évalué |
| 26 | gruffwashere 2128492058541449358 | Rose en glyphes rouge et vert, angles et index annotés | Typographie technique : relevé à traits fins, sujet seul sur noir |
| 27 | luusssso 2128121518249152572 | Affiches japonaises des années 80 (JAGDA, MoMA, jazz) | Composition : dégradés spectraux, échelle typographique extrême |
| 28 | lawery_rolin 2125151406592270595 | Fil sur Ansenjeo, extraits de ses vidéos | Méthode : décor peint à la main puis converti, quatre mois de réglage à l'œil |

## 2. Ce que montrent nos captures

- Accueil bureau : titre fort, feu de camp réussi (seule zone vraiment vivante), voyageur net en contre-jour. C'est le meilleur plan.
- Voyage (0,2 à 0,5) : moitié basse de l'écran en trame régulière de `'` et `.`, saules en masses grises, voyageur de dos sur 25 à 30 cases.
- Arrêt Data après 10 s : le plan se resserre, le voyageur passe à environ 45 cases, l'étiquette arrive, mais le panneau se pose sur sa tête.
- Porte : logo HD en `0` jaunes, lisible au premier plan (vh 6,2), coupé par le haut du cadre au plan suivant (vh 6,45).
- Salle, Outils, IA : DOM propre ; les tuiles d'outils et les panneaux IA sont dans une autre matière que le monde.
- Mobile : anneaux de dégradé visibles autour du voyageur sur l'accueil ; pendant le voyage, voyageur petit et sombre.

## 3. Les 10 écarts, du plus visible au moins visible pour un recruteur

1. **Le voyageur se lit comme un mannequin.** Rampe uniforme (`&@0%`), ni visage, ni cheveux, ni liseré, aucun accent émissif hors lanterne. Ansenjeo (3, 4) : un motif par matière, liserés or, cheveux en glyphes propres, runes lumineuses.
2. **Le sol est une trame de papier peint.** 40 à 50 % de chaque image du voyage : même glyphe, même couleur, même pas. Lu comme un filtre posé sur l'écran. Ansenjeo (2) et living-ascii (9) : glyphes orientés, verts saturés, fleurs, variation.
3. **L'image est trop sombre.** Noir pur entre les glyphes (`fill: 0` dans `renderer.ts`), brouillard vers le noir (`uFogCol` de `lit.ts`), aucune lumière dans l'air. Seuls feux et torches vivent. Références 5, 8, 12, 13 : brume claire, rayons, sujets lumineux.
4. **La cape magenta traîne au sol** sur plusieurs mètres derrière le voyageur (captures 0,5 et vh 6,2). Lu comme un bug. À confirmer à 60 i/s : peut venir du pas de temps énorme en rendu logiciel.
5. **Les saules ressemblent à des serpillières.** Traits gris-vert sans volume ni lumière propre ; aucune forme lisible à distance. Ansenjeo peint son décor avant conversion (28).
6. **L'arrêt à la stèle est fragile.** Le panneau couvre la tête du voyageur ; l'étiquette attend que le voyageur arrive (10 s ici, quelques dixièmes à 60 i/s) ; aucun trait ne relie le texte à la stèle. Skirook (10) et gruffwashere (26) relient chaque légende à son objet par un trait de 1 px.
7. **La porte ne fait pas climax.** Logo HD sans halo ni rayon, recadré par le haut au plan suivant ; piliers en `-` plats. Rien ne marque la fin du voyage.
8. **Rupture de matière à la section Outils.** Passage brutal de la nuit aux aplats ; noms en pixels bruités peu lisibles (Claude Code, Vercel, HubSpot). Athrix (17) : un sujet, un logo net, une étiquette mono en coin.
9. **Salle des projets générique.** Cartes latérales coupées (« o pour Biped »), ligne de fait grise et petite, fond de grille plat. seanaiux (7), elizaognyanova1 (13) : un sujet lumineux par carte, cadrage plein.
10. **Mobile.** Anneaux de dégradé autour du voyageur (bandes de bloom, à vérifier sur un vrai téléphone), voyageur minuscule pendant le voyage.

## 4. Techniques open source

### 4.1 Glyphes orientés et couleur « lueur derrière » (écarts 2, 3, 5)
- **yusen-dev/living-ascii** : https://github.com/yusen-dev/living-ascii. MIT. 865 étoiles.
- Fichiers : `src/ascii.js` : `strokeGlyph(theta, halfLen, halfThick)` et `buildAtlas()` dessinent 32 glyphes de trait (8 angles × 4 poids), chaque poids allume le même nombre de pixels à tout angle ; passe de réduction : moyenne des vecteurs à angle doublé, cohérence = longueur / poids ; couleur résolue par case pour que case + lueur de fond retrouvent la couleur moyenne. `src/maps.js` : `deriveMaps()` (tenseur de structure).
- Chez nous : `atlas.ts` génère un jeu de traits orientés en plus de Departure Mono ; `renderer.ts` (bloc contours de `GLYPH_F`) passe de 4 orientations (`- | / \`) à 8 ; le terme `base` de `GLYPH_F` reçoit une lueur de fond calculée par case au lieu de `uFill = 0` ; matière `sol` et herbe de `props.ts` lisent l'orientation de la pente.
- Effort : 1,5 à 2 jours.

### 4.2 Tramage en bruit bleu (écart 2)
- **Calinou/free-blue-noise-textures** : https://github.com/Calinou/free-blue-noise-textures. CC0 (textures de Christoph Peters). 240 étoiles. Fichier : `64_64/LDR_LLL1_0.png`. Générateur : **MomentsInGraphics/BlueNoise**, CC0, 271 étoiles.
- Chez nous : `renderer.ts`, remplacer les deux hachages `fract(sin(dot(...)))` (`dn`, `dn2`) par un `texelFetch` d'une texture 64 × 64 en `RepeatWrapping`, indexée par la case. La trame régulière du sol devient organique.
- Effort : une demi-journée.

### 4.3 Rayons de lumière en espace écran (écarts 3, 7)
- **three.js** `examples/jsm/shaders/GodRaysShader.js` : `GodRaysGenerateShader` (flou radial depuis la position écran de la source, méthode GPU Gems 3). MIT, 121 265 étoiles. Déjà dans `node_modules`.
- Alternative plus lourde : **Ameobea/three-good-godrays**, zlib, 240 étoiles, `src/godrays.frag` ; exige cartes d'ombre et la librairie pmndrs `postprocessing` (zlib, 3 095 étoiles). Non recommandé pour notre chaîne.
- Chez nous : passe à la taille de la grille dans `renderer.ts`, entre le G-buffer et `GlyphPass` : masque = cases émissives (lune, flamme, blason) lues dans `tC` ; le résultat s'ajoute au niveau de lumière de `tI.w` : les rayons deviennent des glyphes, pas un voile. À la porte, rayons depuis le logo HD à travers l'arche. Dans `lit.ts`, brouillard qui ajoute de la lumière (couleur de lune) au lieu de tirer vers le noir.
- Effort : 1 à 1,5 jour.

### 4.4 Contours par normales et matière, vote par tuile (écarts 1, 4)
- **GarrettGunnell/AcerolaFX** : https://github.com/GarrettGunnell/AcerolaFX. MIT, 1 290 étoiles. Fichier `Shaders/AcerolaFX_ASCII.fx` : `PS_EdgeDetect` (profondeur + normales + différence de gaussiennes), `CS_RenderASCII` (chaque tuile vote la direction de contour majoritaire, seuil `_EdgeThreshold`).
- **three.js** `examples/jsm/postprocessing/RenderPixelatedPass.js` : `depthEdgeIndicator` et `normalEdgeIndicator`, faits pour la basse résolution. MIT.
- Chez nous : bloc contours de `GLYPH_F` dans `renderer.ts`. Aujourd'hui seul le saut de profondeur trace un contour ; le voyageur dans l'herbe a des sauts faibles. Ajouter le saut de normale (`tI.xy` existe déjà) et le changement de matière (`tC.a`), puis un vote 3 × 3 pour supprimer les traits isolés. Silhouette du voyageur et de la cape nette à 25 cases.
- Effort : 1 jour.

### 4.5 Décor « peint » par filtre de Kuwahara (écart 5)
- **GarrettGunnell/AcerolaFX** `Shaders/AcerolaFX_KuwaharaFilter.fx` (MIT) ; version Unity dans **GarrettGunnell/Post-Processing** (MIT, 834 étoiles).
- Chez nous : passe sur la couleur du G-buffer avant `GlyphPass`, à la taille de la grille (coût faible). Les saules et le sol prennent des aplats peints, comme le décor d'Ansenjeo, avant le choix des glyphes.
- Effort : 1 jour.

### 4.6 Légendes reliées à l'objet (écart 6)
- **three.js** `examples/jsm/renderers/CSS2DRenderer.js`. MIT. Ou la projection déjà faite dans `journey.ts`.
- Chez nous : `journey.ts`, étiquettes `st-label` : ancrer un trait SVG de 1 px du symbole de la stèle vers le panneau, placer le panneau du côté opposé au voyageur (le code calcule `heroLeft` mais l'ignore). Même principe pour les chiffres des dioramas (`dioramas.ts`).
- Effort : une demi-journée.

### 4.7 Profondeur de champ bon marché (écarts 2, 10)
- **three.js** `examples/jsm/shaders/BokehShader.js` : seulement la formule du cercle de confusion. Un flou pixel détruirait les glyphes.
- Chez nous : dans `GLYPH_F`, lire `tI.z` et faire descendre la rampe (glyphes plus légers, couleur désaturée) hors du plan net ; même règle pour les brins de `props.ts` au premier plan. Le regard va au voyageur.
- Effort : une demi-journée.

### 4.8 Texte qui se brouille puis se fixe (écarts 6, 7)
- **camwiegert/baffle** : https://github.com/camwiegert/baffle. MIT, 1 747 étoiles, non maintenu depuis 2017. Fonctions `baffle(el).start().reveal(ms)`.
- Chez nous : apparition des étiquettes de stèle et du titre de la salle. Vingt lignes maison suffisent ; la librairie sert de modèle.
- Effort : quelques heures.

### 4.9 Chorégraphie du scroll
- **darkroomengineering/lenis** : MIT, 17 811 étoiles. `lenis/snap` (déjà dans `node_modules/lenis/dist/lenis-snap.mjs`, classe `Snap`, `snap.add(px)`) pourrait remplacer l'aimant maison de `main.ts`. Gain faible : l'aimant actuel marche.
- GSAP 3.12.7 (déjà installé) : licence « Standard no charge », pas une licence OSI. Usage gratuit permis, à ne pas redistribuer comme code libre.

## 5. Licences à signaler

- `cullenwebber/three-volumetric-light` (46 étoiles) : aucune licence. Ne rien reprendre.
- Code du lac en pixels (post 8) : mention explicite interdisant l'usage par des outils d'IA. Ne rien reprendre.
- GSAP : licence propriétaire gratuite.
- zlib (three-good-godrays, pmndrs/postprocessing) : permissive, compatible.

## 6. Les cinq à faire d'abord

1. Glyphes orientés et lueur de fond, d'après living-ascii (4.1) : `atlas.ts`, `renderer.ts`.
2. Bruit bleu CC0 à la place du hachage (4.2) : `renderer.ts`.
3. Rayons en espace écran injectés dans la lumière de la grille, brouillard lumineux (4.3) : `renderer.ts`, `lit.ts`.
4. Contours par normales et matière, vote par tuile (4.4) : `renderer.ts`.
5. Filtre de Kuwahara sur le G-buffer pour un décor peint (4.5) : `renderer.ts` (nouvelle passe).

Hors moteur, à corriger tout de suite : la cape qui traîne (`hero.ts`, à confirmer à 60 i/s) et le panneau d'étiquette posé sur la tête du voyageur (`journey.ts`).
