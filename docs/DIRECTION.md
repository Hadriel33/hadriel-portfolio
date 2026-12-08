# Direction artistique : « l'objet démonté » (v2, historique)

> Depuis le 8 déc. 2026, la DA en vigueur est la v3 « dans la base de données » : voir le skill `.claude/skills/da-monde-en-glyphes/SKILL.md`. La loupe, le fil d'Ariane, les numéros et la salle de contrôle décrits ici ont été retirés à la demande d'Hadriel. Ce fichier garde la veille d'origine.

## La piste en une phrase
Hadriel n'est pas un profil, c'est un **objet en plusieurs couches** : data, UX/UI, tech, marketing, sport, gaming. Le site le montre littéralement : un objet 3D, rendu dans un monde de caractères, qui se démonte au scroll.

## D'où ça vient (veille)
| Référence | Ce qu'on garde | Où sur le site |
|---|---|---|
| Vidéo three.js « MiniDisc Omamori » (X, @thebuggeddev) | la **vue éclatée** d'un objet en couches, les coloris par objet, le petit cartouche technique | le hero ; les cartes projets qui s'ouvrent au scroll ; le cartouche « Objet HD-26 » |
| Effets ASCII (X, @Skirook) et champ de glyphes (X, @gruffwashere) | le rendu en **glyphes** et les **annotations à filets** (θ, valeurs) | shader ASCII du hero, étiquettes des couches, relevé « θ · écart · couches » |
| Ansenjeo (TikTok, MMORPG entièrement en ASCII) | un **monde** dessiné en caractères, jouable | le monde parcouru au scroll, les monuments des projets en glyphes |
| Affiches de design japonaises des années 80 (X, @luusssso) | le **filet spectre** et la densité typographique, utilisés avec retenue | filets spectre en tête de section, pied de page, CV |
| Mascotte Claude Code | une mascotte **qu'on attrape et qu'on lance** | Zéro (création originale : un petit personnage en pixels, yeux qui suivent le curseur) |
| Codrops 2026 : renderer ASCII sensible aux formes | piste d'amélioration du shader (choix du glyphe selon la forme, pas seulement la luminance) | v3 |

## Système
- **Couleurs** : nuit `#0b0a0f`, papier `#efe6d2`, magenta `#ff2bd6`, citron `#d9ef3a`, spectre en filet. Chaque projet garde **ses propres couleurs** (Écho violet/citron, Post-it campus jaune/rouge, Padel Snipe nuit/cyan, Smash nuit/jaune balle…) : le portfolio montre aussi qu'il sait faire des marques.
- **Typo** : Mona Sans variable (titres serrés et larges, texte) et Departure Mono, police pixel, uniquement à 11 ou 22 px (données, HUD, dates). Règles complètes : skill `.claude/skills/da-monde-en-glyphes`. Veille : `docs/VEILLE.md`.
- **Mouvement** : un seul geste par section. Hero : l'objet se démonte. Projets : la carte s'ouvre en 3 couches quand elle passe au centre. Données : les 0 deviennent des 1. Loupe au curseur : le vrai rendu 3D sous les glyphes.
- **Ton** : précis et chiffré (chaque chiffre a une source), avec de l'humour via la mascotte.

## Ce qui démontre chaque compétence
- **Data** : graphiques « 1 glyphe = 1 % » sur de vraies analyses (Biped, Rhinov), chiffres sourcés partout.
- **UX/UI** : la DA elle-même, les objets projets, le CV.
- **Tech** : shader GLSL maison (contours en glyphes), three.js, physique de la mascotte, curseur aimanté à la grille, build Vite.
- **Marketing** : le storytelling projet par projet, les marques de chaque projet.
- **Sport et gaming** : Padel Snipe et Smash, le monde en glyphes façon jeu.

## Prochaines étapes proposées
1. Captures et vidéos réelles de chaque projet dans les cartes (la couche du milieu).
2. Pages de cas détaillées (une par projet) avec la même mécanique de démontage.
3. Shader ASCII « sensible aux formes » et transition ASCII → rendu réel au scroll.
4. Son discret (clics, rebonds de la mascotte), coupé par défaut.
5. Version anglaise.
