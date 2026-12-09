# Veille technique v4 (9 déc. 2026)

Recherche faite par un agent pour la passe v4 : meilleures sources par effet, puis méthodes de process des studios. Sources ouvertes une à une ; étoiles relevées via le miroir ungh.cc le 9 déc., licences lues dans les fichiers LICENSE. Règle : on reprend les idées, pas le code sous GPL.


Date : 9 décembre 2026. Stack visée : Vite, TypeScript, three.js, canvas 2D, sans framework.

## Méthode et fiabilité

- L'API `api.github.com` est bloquée dans cette session (refus du proxy). Les étoiles viennent donc de `ungh.cc`, un miroir public de l'API GitHub. Les chiffres datent du 9/12/2026 et peuvent avoir quelques heures de retard.
- Les licences ont été lues dans le fichier `LICENSE` brut du dépôt (raw.githubusercontent.com), ou dans le README quand il n'y a pas de fichier.
- Chaque URL web a été ouverte (code HTTP 200 ou lecture via WebFetch). Les exceptions sont signalées par **[non vérifié]**.
- « Licence Codrops » désigne le texte maison de Codrops : usage libre dans un projet, interdiction de revendre ou republier tel quel. Ce n'est pas une licence OSI.
- Rien n'a été codé dans le projet.

---

## 1. Carte holographique (inclinaison, reflets irisés, matières)

### Sources

**1. simeydotme/pokemon-cards-css** (la référence)
- URL : https://github.com/simeydotme/pokemon-cards-css (démo : https://poke-holo.simey.me/, article : https://css-tricks.com/holographic-trading-card-effect/)
- Étoiles : 8 567. Licence : **GPL-3.0**.
- Technique clé : le pointeur alimente des ressorts (Svelte `spring`, rigidité 0,066, amortissement 0,25), qui écrivent des variables CSS (`--pointer-x/y`, `--pointer-from-center`, `--background-x/y`, `--rotate-x/y`, `--card-opacity`). Trois couches empilées en `translateZ` : la carte, une couche `.card__shine` en `mix-blend-mode: color-dodge` avec `filter: brightness(.85) contrast(2.75) saturate(.65)`, et une couche `.card__glare` en `overlay` (dégradé radial centré sur le pointeur).
- Matières : chaque rareté est un fichier CSS. Le holo classique empile un `repeating-linear-gradient` arc-en-ciel à 110° et des scanlines, en `background-blend-mode: overlay`, avec un `background-position` amplifié (x 2,6 et x 3,5) pour que l'irisation défile plus vite que le pointeur. Les paillettes (secret rare) utilisent une texture `--glitter` répétée en `soft-light` / `hard-light`. Le « cosmos » superpose des PNG de galaxie. Un `mask-image` (`--mask`) limite la feuille métal à l'illustration.
- Pièges de performance : beaucoup de couches en blend mode = coût de composition élevé. L'auteur groupe les mises à jour dans un seul `requestAnimationFrame` et met `will-change: transform` sur la carte. À limiter à une ou deux cartes actives à la fois.
- Attention licence : GPL-3.0. Copier le code imposerait la GPL au portfolio. **Reprendre les idées, pas le CSS.**

**2. simeydotme/hover-tilt** (version légère du même auteur)
- URL : https://github.com/simeydotme/hover-tilt
- Étoiles : 172. Licence : MIT.
- Technique clé : le README de pokemon-cards-css le recommande pour obtenir l'effet « avec moins de travail ». Composant d'inclinaison plus reflet, réutilisable sans Svelte. Bon point de départ sous licence permissive.
- Piège : je n'ai pas lu son code en détail. Vérifier le poids et la gestion du `prefers-reduced-motion` avant usage.

**3. selop/pokebox** (portage WebGL / GLSL des effets de Simey)
- URL : https://github.com/selop/pokebox (démo : https://pokebox.lopatkin.net)
- Étoiles : 71. Licence : MIT.
- Technique clé : les effets holo de pokemon-cards-css réécrits en shaders GLSL (arc-en-ciel, paillettes, gravure). La vue suit la souris, le gyroscope sur mobile, ou la tête via webcam (MediaPipe, optionnel). C'est l'exemple le plus direct d'une traduction CSS vers WebGL.
- Pièges : le README admet un code largement écrit avec une IA. À lire comme une référence d'idées, pas comme une base de qualité garantie. La webcam et MediaPipe sont lourds : à ne pas reprendre.

**4. « Building Ziggy Card »** (WebGL physique, sans dépôt)
- URL : https://zackon-blog.pages.dev/posts/building-ziggy-card/
- Code : aucun dépôt du projet (seul un kit de démarrage est lié). Pas de licence.
- Technique clé : `HoloCardMaterial` étend `MeshPhysicalMaterial` via `onBeforeCompile` (remplacement de chunks `map_fragment`, rugosité, métal, normales). Un masque « éligible holo » combiné à un masque « encre blanche » donne `exposedFoil`, qui pilote ensemble métal, rugosité et couleur. La teinte vient du vecteur vue réfléchi, projeté dans le repère tangent, puis passé dans une palette cosinus. Trois couches : reflet spectral doux, lignes anisotropes « métal brossé », paillettes discrètes. Un `uMotion` tiré de la vitesse angulaire renforce l'éclat quand la carte bouge.
- Pièges : les textures de masque doivent être en `NoColorSpace` (sinon les seuils glissent). Préférer KTX2/Basis en production. Prévoir un repli si WebGL 2 manque. Respecter `prefers-reduced-motion`.

**5. three.js `MeshPhysicalMaterial.iridescence`** (couche mince native)
- URL : https://threejs.org/docs/pages/MeshPhysicalMaterial.html (exemple : https://threejs.org/examples/webgl_loader_gltf_iridescence.html)
- Licence : MIT (three.js, 120 731 étoiles).
- Technique clé : propriétés `iridescence`, `iridescenceIOR`, `iridescenceThicknessRange` (en nanomètres) et `iridescenceThicknessMap`. Une carte d'épaisseur donne un effet « aurore » ou « soie » physiquement plausible sans shader maison.
- Piège : la doc précise que ce matériau coûte plus cher par pixel que les autres. Sur une carte plein écran mobile, limiter le DPR.

### Export PNG d'une carte

- **Ne pas compter sur html2canvas** (https://github.com/niklasvh/html2canvas, 31 924 étoiles, MIT). Sa page https://html2canvas.hertzen.com/features liste `mix-blend-mode`, `background-blend-mode` et `filter` comme non pris en charge, et `transform` comme partiel. Or ce sont les briques de l'effet CSS.
- **html-to-image** (https://github.com/bubkoo/html-to-image, 7 280 étoiles, MIT) et **modern-screenshot** (https://github.com/qq15725/modern-screenshot, 2 101 étoiles, MIT) passent par SVG `<foreignObject>` : le navigateur rend lui-même le CSS, blend modes compris. Pièges : polices et images à intégrer (`fontEmbedCSS`, CORS), image vide au premier tirage sur Safari (le README le signale), et `pixelRatio` à régler. modern-screenshot propose un web worker et un contexte réutilisable.
- **Option la plus robuste** (synthèse) : recomposer la carte dans un canvas 2D au moment de l'export. `globalCompositeOperation` accepte `color-dodge`, `overlay`, `soft-light`, `hard-light`, `multiply` (https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/globalCompositeOperation). On fige l'angle choisi, on dessine les couches, puis `canvas.toBlob('image/png')` (https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob).
- En WebGL : appeler `renderer.render()` puis `toBlob()` dans la même tâche, ou créer le renderer avec `preserveDrawingBuffer: true` (coûteux, à éviter en continu). Pour une haute définition, rendre dans un render target plus grand que l'écran.

### À retenir
Ressorts sur le pointeur, puis variables CSS ou uniforms. Une couche « shine » en color-dodge et une couche « glare » en overlay. Chaque matière = un motif plus un masque plus un mode de fusion. Pour le PNG, recomposer soi-même.

---

## 2. Rendu en glyphes, ASCII, halftone, dithering, scanlines

### Sources

**1. Codrops, « Beyond the Luminance Ramp: A Shape-Aware ASCII Renderer in Three.js »** (Edoardo Lunardi, 4 sept. 2026)
- URL : https://tympanus.net/codrops/2026/09/04/beyond-the-luminance-ramp-a-shape-aware-ascii-renderer-in-three-js/
- Dépôt : https://github.com/edoardolunardi/ascii-logo. Étoiles : 25. Licence : MIT (copyright Codrops).
- Technique clé : les 95 glyphes imprimables sont pixellisés dans un atlas. Chaque glyphe devient un vecteur de 6 valeurs (couverture dans 6 disques asymétriques), normalisé **par point** et non globalement. Ces vecteurs tiennent dans une texture flottante 6 x 95 lue par `texelFetch`. Trois passes : scène hors écran (environ 12 px par ligne de cellule), passe « cellule » (une fragment par caractère, recherche brute sur 95 glyphes, index écrit dans l'alpha d'un RGBA8), passe finale à la résolution du canvas qui tamponne le glyphe.
- Pièges : utiliser `textureGrad` avec des dérivées continues, sinon des lignes de grille apparaissent (mauvais niveau de mip). Viser environ 4 600 cellules et grossir les cellules au-delà. Le coût dépend du nombre de cellules, pas du DPR. Couper la boucle hors écran (IntersectionObserver). Charger la police avec `document.fonts.load` avant de cuire l'atlas. Les faces plates donnent une tache : il faut du relief.

**2. Alex Harri, « ASCII characters are not pixels: a deep dive into ASCII rendering »**
- URL : https://alexharri.com/blog/ascii-rendering
- Code : pas de dépôt lié dans l'article.
- Technique clé : l'origine de la méthode ci-dessus. Vecteurs de forme sur 6 cercles d'échantillonnage, glyphe le plus proche en distance euclidienne. Deux rehaussements de contraste : global (normaliser par le max, puissance, remise à l'échelle) et directionnel (cercles externes qui lisent les cellules voisines et assombrissent la composante concernée, ce qui supprime l'effet escalier).
- Pièges : en CPU, la recherche brute est trop lente. Il passe à un k-d tree, puis à un cache quantifié (5 bits par composante, clé entière). L'échantillonnage était le vrai goulot : le premier prototype tournait à un chiffre d'images par seconde sur iPhone. La version GPU est bien plus rapide.

**3. Maxime Heckel, « The Art of Dithering and Retro Shading for the Web »** (6 août 2024)
- URL : https://blog.maximeheckel.com/posts/the-art-of-dithering-and-retro-shading-web/
- Technique clé : dithering ordonné Bayer (2x2, 4x4, 8x8) et bruit bleu en post-traitement, quantification des couleurs (arrondi plus seuil), palette via une texture indexée par la luminance, pixellisation par `floor` des UV, effets CRT (masque RVB décalé, courbure d'écran, scanlines). Le tout en classe `Effect` de la librairie `postprocessing`.
- Pièges : la texture de bruit bleu doit être en `RepeatWrapping`. Le nombre de couleurs de la palette doit correspondre à la quantification. Des pixels trop gros masquent le motif de dithering. Les effets `postprocessing` fusionnent en une seule passe, ce qui économise du coût.

**4. Maxime Heckel, « Shades of Halftone »** (10 février 2026)
- URL : https://blog.maximeheckel.com/posts/shades-of-halftone/
- Technique clé : grille tournée par couche (CMJN : 15°, 75°, 0°, 45° contre le moiré), rayon de point = `maxRadius * sqrt(couverture)`, échantillon pris au centre de la cellule, bords anticrénelés par `smoothstep` plus `fwidth`. Lecture des cellules voisines (3x3) pour que les points débordent de leur case. Avec un noyau 5x5, les points fusionnent en « gooey dots ».
- Pièges : plus le noyau est grand, plus c'est cher. Un point qui dépasse son noyau est coupé.

**5. Surma, « Ditherpunk: The article I wish I had about monochrome image dithering »** (4 janvier 2021)
- URL : https://surma.dev/things/ditherpunk/
- Technique clé : la référence théorique. Bayer (construit par récursion) et bruit bleu sont parallélisables, donc faits pour un shader. Floyd-Steinberg (7, 3, 5, 1 sur 16) et Atkinson (ne diffuse que 6/8 de l'erreur, donc plus contrasté) sont séquentiels, donc à faire sur CPU, une fois, sur une image fixe.
- Piège majeur : quantifier en espace **linéaire**, pas en sRGB, sinon les dégradés s'éclaircissent trop vite.

**Complément code prêt à lire : niccolofanton/dithering-shader** (article Codrops « Building a Real-Time Dithering Shader », 4 juin 2025)
- URL : https://github.com/niccolofanton/dithering-shader (article : https://tympanus.net/codrops/2025/06/04/building-a-real-time-dithering-shader/)
- Étoiles : 294. Licence : MIT.
- Bayer 4x4 en espace écran, sans texture, en sous-classe `Effect` de `postprocessing`, avec pixellisation optionnelle. Pas de quantification de palette.

**Contre-exemple à éviter : three.js `AsciiEffect`**
- URL : https://threejs.org/examples/webgl_effects_ascii.html
- Il lit le canvas par `getImageData` à chaque image et réécrit un `innerHTML` de tableau. Simple, mais lent et basé sur la seule luminance.

**Pour un rendu texte en canvas 2D : ertdfgcvb/play.core**
- URL : https://github.com/ertdfgcvb/play.core (terrain de jeu : https://play.ertdfgcvb.xyz/)
- Étoiles : 552. Licence : Apache-2.0.
- Idée : une fonction appelée par cellule, comme un fragment shader. Une fenêtre de portable contient 5 000 à 8 000 caractères : en JS, c'est assez peu pour tenir 30 i/s. Rendu DOM ou canvas.

### À retenir
Le coût suit le nombre de cellules, pas les pixels. Bayer et bruit bleu en shader. Atkinson ou Floyd-Steinberg seulement en précalcul. Glyphes choisis par forme (6 échantillons) plutôt que par luminance.

---

## 3. Sprite pixel animé dessiné en code, rendu en plusieurs styles

### Sources

**1. zfedoran/pixel-sprite-generator** (masques et contour)
- URL : https://github.com/zfedoran/pixel-sprite-generator
- Étoiles : 630. Licence : MIT.
- Technique clé : un masque 2D d'entiers (-1 = toujours bordure, 0 = vide, 1 = aléatoire corps/vide, 2 = aléatoire corps/bordure), mis en miroir. Puis `generateEdges()` : toute case vide voisine (4-connexité) d'une case pleine devient bordure. C'est exactement le calcul du style « contour » à partir d'une seule source de vérité. Algorithme d'origine : Dave Bollinger (pixel spaceships).
- Piège : le contour élargit le sprite d'une case de chaque côté. Prévoir une marge vide dans chaque image.

**2. yurkth/sprator** (variante par automate cellulaire)
- URL : https://github.com/yurkth/sprator
- Étoiles : 179. Licence : MIT.
- Idée : même principe de grille binaire plus miroir, avec un lissage par automate cellulaire. Utile pour voir comment garder des grappes lisibles.

**3. Slynyrd, « Pixelblog 8: Intro to Animation »** (Raymond Schlitter)
- URL : https://slynyrd.com/blog/2018/8/19/pixelblog-8-intro-to-animation
- Technique clé : 6 images est un bon défaut pour une course. Trois peuvent suffire. Trop d'intervalles rendent le mouvement mou. Quand on retire des images, allonger leur durée (exemple : 80 ms à 8 images, 160 ms à 4). Ajouter un rebond vertical. Vérifier chaque image : un pixel orphelin saute aux yeux en boucle.
- Pas de code.

**4. MDN, « Crisp pixel art look with image-rendering »**
- URL : https://developer.mozilla.org/en-US/docs/Games/Techniques/Crisp_pixel_art_look
- Technique clé : `image-rendering: pixelated` côté CSS, `imageSmoothingEnabled = false` côté canvas, et mise à l'échelle par facteur entier.
- Piège : un facteur non entier ou une position en sous-pixel brouille les pixels. Arrondir les positions.

**5. MDN, « Optimizing canvas »**
- URL : https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas
- Technique clé : prérendre les éléments répétés dans un canvas hors écran, regrouper les appels de dessin, limiter les changements d'état, éviter les coordonnées flottantes.

### Synthèse multi-styles (idée à copier)
- Une seule donnée : pour chaque image du cycle (6 à 8), une grille binaire, ou une grille d'indices de palette.
- Trois styles dérivés de la même grille :
  - **Aplat** : `fillRect` par case pleine, ou mieux, une `ImageData` à l'échelle 1 puis `drawImage` agrandi sans lissage.
  - **Contour** : cases vides voisines d'une case pleine (méthode `generateEdges`), ou seulement les arêtes entre case pleine et case vide si l'on veut un trait fin.
  - **Points** : un `arc` par case pleine, tous dans un seul `beginPath()` puis un seul `fill()`.
- Prérendre chaque couple (image, style) une fois dans un atlas `OffscreenCanvas`, puis seulement `drawImage` à chaque frame.
- En WebGL : envoyer la grille en texture `R8` filtrée en `NEAREST`. Le fragment shader choisit le style par case : point = `length(fract(uv) - 0.5) < r`, contour = case vide avec un voisin plein, aplat = case pleine. Un seul shader, un uniform pour le style.

---

## 4. Champ de particules ou de glyphes réactif au curseur

### Sources

**1. Codrops, « Interactive Particles with Three.js »** (Bruno Imbrizi, 17 janv. 2019)
- URL : https://tympanus.net/codrops/2019/01/17/interactive-particles-with-three-js/
- Dépôt : https://github.com/brunoimbrizi/interactive-particles. Étoiles : 1 185. Licence : Codrops (texte dans le README).
- Technique clé : un quad instancié par pixel d'une image (`InstancedBufferGeometry`, attributs `offset`, `pindex`, `angle`). Les pixels sombres sont écartés avant création. Le curseur dessine une traînée dans un **canvas hors écran** (« touch texture ») envoyé en uniform. Le vertex shader déplace chaque particule selon la valeur de cette texture à son UV. La mémoire de la traînée donne la répulsion douce et le retour élastique sans aucune boucle CPU par particule.
- Pièges : index en `Uint16Array`, donc 65 535 particules au maximum. Éviter toute boucle JS par particule et par frame.

**2. Codrops, « Crafting a Dreamy Particle Effect with Three.js and GPGPU »** (Dominik Fojcik, 19 déc. 2024)
- URL : https://tympanus.net/codrops/2024/12/19/crafting-a-dreamy-particle-effect-with-three-js-and-gpgpu/
- Dépôt : https://github.com/DGFX/codrops-dreamy-particles. Étoiles : 35. **Licence : aucune trouvée** (ni fichier, ni README, ni package.json). Donc tous droits réservés : idée seulement.
- Technique clé : `GPUComputationRenderer` avec deux textures flottantes (position, vitesse). Le shader de vitesse amortit, rappelle vers la position d'origine et applique une répulsion autour de `uMouse`, pondérée par `uMouseSpeed` qui décroît. C'est le modèle exact « répulsion douce plus impulsion ». Raycast sur le maillage accéléré par `three-mesh-bvh`.
- Pièges : les dimensions de la simulation et des textures doivent correspondre (l'article mélange deux variables). Le bloom ajoute un coût. Pas de discussion du support des textures flottantes sur mobile : à tester.

**3. three.js, exemple `webgl_gpgpu_birds`** (référence officielle du GPGPU)
- URL : https://threejs.org/examples/webgl_gpgpu_birds.html
- Licence : MIT.
- Idée : l'usage canonique de `GPUComputationRenderer` (ping-pong de textures position et vitesse). À lire avant le tutoriel précédent.

**4. Codrops, « Creating an Interactive Mouse Effect with Instancing in Three.js »** (Daniel Velasquez, 13 déc. 2023)
- URL : https://tympanus.net/codrops/2023/12/13/creating-an-interactive-mouse-effect-with-instancing-in-three-js/
- Dépôt : https://github.com/Anemolo/ThreeJs-Instancing-mouse-effect. Étoiles : 32. Licence : MIT (copyright Codrops).
- Technique clé : `InstancedMesh` de 3 025 instances, un seul appel de dessin. Le curseur n'est pas un attribut par instance : deux uniforms (`uPos0`, `uPos1`) suivent la souris avec un retard (lerp). Le shader calcule la distance de chaque instance au **segment** entre les deux (`sdSegment`). Cela évite les trous quand la souris va vite.
- Pièges : regrouper les réglages dans un `vec4` pour limiter les appels. Penser `computeBoundingSphere()` après déplacement, sinon le culling coupe des instances. Ombres : il faut un matériau de profondeur modifié de la même façon.

**5. Gorilla Sun, « Optimizing Particle Systems with a Grid Lookup and Spatial Hashing »** (Ahmad Moussa, 2023)
- URL : https://gorillasun.de/blog/particle-system-optimization-grid-lookup-spatial-hashing
- Technique clé : la piste canvas 2D. Grille uniforme, chaque cellule connaît ses particules. On ne réinsère une particule que si elle change de cellule. Taille de cellule un peu plus grande que le plus gros diamètre. Distances au carré, troncature binaire au lieu de `Math.floor`. Mesure de l'auteur : 5 000 particules, environ 203 ms par frame en naïf contre environ 4 ms avec la grille.
- Pièges : sur peu de particules, la grille coûte plus qu'elle ne rapporte. Garder les particules dans les bornes. Pour une répulsion par le seul curseur (pas entre particules), la grille sert surtout à ne parcourir que les cellules proches du curseur. Pour aller plus loin en JS : tableaux typés (`Float32Array`) au lieu d'objets.

**Complément glyphes : web.dev, « Animating a million letters using three.js »** (Ilmari Heikkinen)
- URL : https://web.dev/articles/webgl-million-letters
- Idée : atlas de 16 x 16 caractères généré dans un canvas, un quad par lettre, tout dans une seule géométrie, animation dans le vertex shader à partir de l'index de la lettre. C'est le patron pour un champ de glyphes. Limite : 256 caractères par atlas.

### À retenir
Jusqu'à quelques milliers de points : canvas 2D plus grille et tableaux typés. Au-delà : instancing, déplacement dans le vertex shader. Pour une vraie physique (inertie, impulsion au clic qui se propage) : GPGPU position et vitesse. L'impulsion au clic = un uniform de force qui décroît dans le temps, ou un cercle peint dans la « touch texture ».

---

## 5. Gooey et metaballs SDF en WebGL

### Sources

**1. Inigo Quilez, « smooth minimum »**
- URL : https://iquilezles.org/articles/smin/
- Technique clé : catalogue des `smin` (quadratique, cubique, quartique, circulaire, exponentielle, sigmoïde, racine). Seules l'exponentielle et la « circular geometrical » sont associatives (résultat indépendant de l'ordre des balles). Quadratique et cubique renvoient aussi un facteur de mélange pour fondre les **couleurs**. Défaut recommandé : la quadratique (« rapide, proche du circulaire, ne surestime jamais »).
- Point de contrôle pour notre SDF : si l'ordre des balles change d'une frame à l'autre, une `smin` non associative peut faire « sauter » la forme. Vérifier aussi qu'on mélange la couleur avec le facteur renvoyé.

**2. Jamie Wong, « Metaballs and WebGL »** (2016) et « Metaballs and Marching Squares » (2014)
- URL : https://jamie-wong.com/2016/07/06/metaballs-and-webgl/ et https://jamie-wong.com/2014/08/19/metaballs-and-marching-squares/
- Technique clé : passer du marching squares CPU à un fragment shader qui évalue le champ par pixel. Trois façons d'envoyer les balles : tableau d'uniforms (le plus simple), texture de données (beaucoup plus de balles, filtrage `NEAREST`), ou GLSL généré.
- Pièges : plafond d'uniforms par shader (512 vecteurs sur sa machine, erreur au-delà). Taille de tableau fixée à la compilation. Coût en O(pixels x balles).

**3. Codrops, « Drawing 2D Metaballs with WebGL2 »** (Georgi Nikolov, 19 janv. 2021)
- URL : https://tympanus.net/codrops/2021/01/19/drawing-2d-metaballs-with-webgl2/
- Dépôt : https://github.com/gnikoloff/webgl2-2d-metaballs. Étoiles : 13. Licence : MIT (copyright Codrops).
- Technique clé : l'alternative qui passe à l'échelle. Chaque balle est un quad à dégradé radial, instancié (1 000 quads, environ 3 appels de dessin). On les accumule par blending dans un framebuffer, puis une passe plein écran seuille l'alpha (0,5 pour le bord, 0,55 pour un noyau). Coût en O(pixels couverts), pas en O(pixels x balles).
- Pièges : un framebuffer 8 bits crée du crénelage. Passer en `RGBA16F` ou `RGBA32F` exige `EXT_color_buffer_float` avec repli 8 bits. Plafonner le DPR à 2. SpectorJS pour inspecter les frames.

**4. Codrops, « How to Create Interactive, Droplet-like Metaballs with Three.js and GLSL »** (Yuki Kojima, 9 juin 2025)
- URL : https://tympanus.net/codrops/2025/06/09/how-to-create-interactive-droplet-like-metaballs-with-three-js-and-glsl/
- Dépôt : https://github.com/koji014/interactive-droplets. Étoiles : 45. Licence : Codrops (texte dans le README).
- Technique clé : raymarching 3D sur un plan plein écran, 16 itérations au maximum, `smin` exponentielle (k = 7). La traînée du pointeur = 15 positions décalées à chaque frame, envoyées en uniform, avec un rayon qui décroît le long de la traînée. Normales par différences centrales, reflet échantillonné dans un bruit 3D, `pow(color, 7.0)` pour l'aspect verre.
- Pièges : chaque appel de `map` boucle sur toutes les sphères, et la normale coûte 6 appels de plus. Le coût grimpe vite avec la longueur de la traînée. Rien sur la résolution réduite : à ajouter soi-même (rendre à 0,5x puis agrandir).

**5. Codrops, « Creative Gooey Effects »** (Lucas Bebber, 10 mars 2015)
- URL : https://tympanus.net/codrops/2015/03/10/creative-gooey-effects/
- Technique clé : la version DOM. Filtre SVG `feGaussianBlur` (stdDeviation 10), puis `feColorMatrix` qui durcit l'alpha (ligne alpha `0 0 0 19 -9`), puis `feComposite atop` pour remettre le contenu net. C'est le même principe « flou puis seuil » que la méthode 3.
- Piège : l'auteur prévient que le filtre est gourmand et ne doit pas couvrir de grandes zones.

### Grille d'auto-évaluation de notre SDF maison
- `smin` adaptée (quadratique par défaut, exponentielle si l'ordre des balles varie) et couleur mélangée par le facteur `h`.
- Anticrénelage du bord par `fwidth` plus `smoothstep`, pas par un seuil dur.
- Nombre de balles borné, ou passage à la méthode « quads plus seuil » si l'on dépasse quelques dizaines.
- Rendu à résolution réduite, DPR plafonné, boucle coupée hors écran.
- Si c'est du raymarching 3D : nombre d'itérations minimal qui ne troue pas la forme, et normale calculée seulement au point touché.

---

## Méthodologies de process qualité (studios primés)

1. **Moodboard, maquettes grises, puis « previs ».** Abeto (cas Igloo Inc., Awwwards) part des moodboards et assets de l'agence, dessine le parcours en maquettes grises, et fait de courtes animations de prévisualisation pour les passages difficiles à esquisser. Source : https://awwwards.com/igloo-inc-case-study.html (lu via WebFetch, le curl direct a échoué).
2. **Prototyper tout de suite dans le navigateur.** Toujours chez Abeto : code et 3D avancent ensemble, « itérer directement dans le navigateur facilite l'exploration ». Même constat dans plusieurs études de cas Codrops.
3. **Un laboratoire interne.** Lusion mène des expériences mensuelles (Lusion Labs) pour tester des idées hors contrainte client, et refuse les gabarits : un système par projet. Source : https://tympanus.net/codrops/2026/04/13/lusion-where-digital-craft-meets-ambitious-experimentation/
4. **Outils maison et données compressées.** Lusion (site de 2019) précalcule le tissu dans Houdini, stocke les valeurs en entiers 16 bits au lieu de flottants 32 bits, et livre deux versions : 4 096 sommets sur ordinateur, 1 024 sur mobile. Abeto écrit un exporteur VDB vers navigateur. Source : https://www.awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html (lu via WebFetch).
5. **Budget par image, pas seulement par page.** 16,6 ms à 60 Hz. Mémoire préallouée et recyclée pour éviter les pauses du ramasse-miettes, travail lourd étalé sur plusieurs frames (Slow Roads : https://web.dev/case-studies/slow-roads). Côté chargement, fixer un budget écrit (https://web.dev/articles/performance-budgets-101).
6. **Paliers d'appareils et réglages adaptatifs.** `pmndrs/detect-gpu` (https://github.com/pmndrs/detect-gpu, 1 227 étoiles, MIT) classe le GPU en paliers. Slow Roads expose les réglages des goulots trouvés au profileur et met en avant le menu de qualité quand les i/s restent bas.
7. **Repli assumé sur mobile.** Exemples Codrops : garder les interactions mais retirer la couche WebGL sur mobile au profit de vidéo native. Le cas « Hobbit » de web.dev remplace la séquence d'images par une image fixe sur mobile et tablette.
8. **Tests sur vrais appareils et instrumentation.** Tester d'un ordinateur haut de gamme à un vieux mobile (Slow Roads). Collecter les i/s réels en analytics. Outils : Spector.js (https://github.com/BabylonJS/Spector.js, 1 640 étoiles, MIT) pour inspecter chaque appel WebGL, stats-gl (https://github.com/RenaudRohlinger/stats-gl, 288 étoiles, MIT selon package.json) pour le temps GPU.
9. **Sobriété et accessibilité.** Respecter `prefers-reduced-motion` (cas Ziggy Card). Couper la boucle quand l'élément sort de l'écran (IntersectionObserver) et quand l'animation est au repos (cas ASCII Codrops). Plafonner le DPR à 2.
10. **Bibliothèque d'études de cas.** `luruke/awesome-casestudy` (https://github.com/luruke/awesome-casestudy, 2 625 étoiles, pas de fichier de licence trouvé) recense des études de cas de sites créatifs. Le blog Medium d'Active Theory (https://medium.com/active-theory/the-story-of-technology-built-at-active-theory-5d17ae0e3fb4) décrit leur outillage interne, **[non vérifié]** : Medium renvoie 403, seul le résumé de recherche a été lu.

---

## Sources non vérifiées ou écartées

- Active Theory sur Medium : 403, contenu non lu.
- `codrops/MouseEffectThreejs`, cité dans l'article Codrops 2023 : le dépôt est introuvable (404). Utiliser `Anemolo/ThreeJs-Instancing-mouse-effect`.
- Articles Codrops et Awwwards : le curl direct renvoie 403 ou échoue (protection anti-robot). Chaque article cité a quand même été lu via WebFetch, donc ils sont vérifiés.
- Le dépôt `edoardolunardi/ascii-logo` pointe encore vers `?p=TODO` pour l'article : le lien correct est celui donné plus haut.
- Pages GitHub : vérifiées via `ungh.cc` et les fichiers bruts, pas via `api.github.com` (bloqué dans cette session).
