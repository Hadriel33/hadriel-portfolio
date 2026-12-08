---
name: da-monde-en-glyphes
description: Règles de direction artistique du portfolio d'Hadriel Dié (« le monde en glyphes ») - concept, typographie Mona Sans + Departure Mono, couleurs, grille, rendu ASCII, motion au scroll et transitions entre projets, critères de qualité. À utiliser avant de créer, modifier ou relire toute page, section, animation, shader ou texte du site, et avant chaque publication.
---

# Le monde en glyphes

## L'idée en une phrase
Un monde dessiné en caractères, comme un jeu en ASCII, que la caméra traverse au scroll : l'objet HD monte, on part vers la droite devant un monument par projet, puis on plonge dans la salle de contrôle où le monde devient net.

Deux matières, jamais mélangées :
- **Le glyphe** : la scène three.js rendue en caractères, la nuit, le HUD, les données. C'est le monde.
- **La fiche** : l'information (projet, chiffre, CV). Opaque, nette, aux couleurs du projet. C'est le papier posé sur le monde.

Si un élément n'est ni l'un ni l'autre, il n'a rien à faire là.

## Typographie
Deux familles, auto-hébergées (`@fontsource-variable/mona-sans`, `@fontsource/departure-mono`), aucune police Google chargée à distance.

| Rôle | Police | Réglages |
|---|---|---|
| Titres (h1, h2, titre de fiche) | Mona Sans Variable | `font-stretch: 125%`, graisse 820 à 900, interlettrage -0,03em, interligne 0,86 à 1 |
| Texte courant | Mona Sans Variable | largeur 100 %, graisse 400, 17 px / 1,55, 64 caractères par ligne au plus |
| Accroches, chiffres de fiche | Mona Sans Variable | largeur 112 %, graisse 750 à 850, chiffres tabulaires (`font-variant-numeric: tabular-nums`) |
| HUD, étiquettes, puces, console, minimap | Departure Mono | **11, 22, 33 ou 44 px uniquement** (grille de 11 px : sinon les pixels bavent), graisse 400, jamais de faux gras |

Pourquoi ce duo : Mona Sans a un axe de largeur de 75 à 125 %. Élargie et noire, elle donne des titres de studio, sans tomber dans les polices génériques. Departure Mono est une mono pixel : elle parle la langue du monde en glyphes et du jeu vidéo, ce que JetBrains Mono ne fait pas.

Interdits : Inter, Space Grotesk, Instrument Serif, Geist (signaux « fait par IA »), serif italique sur un mot d'accent, libellés en MAJUSCULES espacées, Departure Mono au-delà de deux lignes de texte.

## Couleurs
| Jeton | Valeur | Usage |
|---|---|---|
| `--night` | `#07060b` | fond du monde, 80 % de la surface |
| `--paper` | `#efe6d2` | papier, second mot du titre, section IA |
| `--ink` | `#f2efe8` | texte sur la nuit (contraste 17:1) |
| `--dim` | `#8d8a99` | texte secondaire sur la nuit (5,9:1, AA) |
| `--hot` | `#ff2bd6` | **le signal** : interaction, focus, curseur, puces « 1 », contact |
| `--lime` | `#d9ef3a` | **l'état** : en direct, validé, progression |

- Un projet garde ses couleurs (`bg`, `ink`, `accent` dans `content.ts`) uniquement dans sa fiche, son monument et la teinte du monde pendant son arrêt.
- Un seul dégradé autorisé : la bande spectre de 8 px (signature) et le filet en haut des tuiles au moment où elles apparaissent.
- Pas de halo coloré, pas de fond dégradé, pas de violet décoratif.
- Contraste mesuré (AA), jamais estimé à l'œil.

## Le rendu en glyphes
- Rampe : `' .·:-=+*01x#%@'`, dessinée en Departure Mono dans l'atlas.
- Cellule : 12 px sur grand écran, 9 px sous 700 px, rapport 1 : 1,25. Jamais moins de 9 px (illisible et scintillant).
- Le monde n'est jamais montré net, sauf sous la loupe du curseur et à la fin de la plongée : la netteté est la récompense.
- Le fond n'est jamais un aplat : trame de points discrète, étoiles, pluie de glyphes.
- Une scène, un rendu : aucune allocation par image, état dans des uniformes.

## Grille et mise en page
- Marge `--gut = max(5vw, 16px)`. Rien ne colle au bord.
- Acte 1 : titre en haut à gauche, fiche technique à droite, accroche en bas à gauche. L'objet au centre droit.
- Acte 2 : le monde occupe la gauche (55 %), la fiche la droite (42 %, 500 px au plus). Mobile : fiche en bas, 56 % de la hauteur, le monument au-dessus.
- Les sections après la scène alternent nuit, noir, papier, nuit, blanc, magenta : un changement de matière à chaque section.
- Les cartes se séparent par l'espace avant les bordures.

## Motion : les trois directions
Le scroll ne fait jamais « descendre la page » dans la scène : il pilote une caméra.
1. **Monter** (acte 1) : tout vient du bas et sort par le haut.
2. **Aller à droite** (acte 2) : tout entre par la droite et sort par la gauche.
3. **Plonger** (acte 3) : tout grossit vers le centre, la grille s'affine.

Une transition n'utilise qu'une direction. Jamais de diagonale, jamais de rebond (sauf la mascotte, qui a sa physique).

Règles :
- Dans la scène, tout est indexé sur la position du scroll (scrub), rien sur le temps. Le temps ne sert qu'à la vie ambiante (amplitude faible) et aux apparitions hors scène.
- Courbes : smootherstep pour la caméra, `cubic-bezier(.2,.7,.2,1)` pour le DOM. Durées DOM de 600 à 1 000 ms, décalage de 45 à 70 ms entre éléments, rien au-delà de 1,2 s.
- `prefers-reduced-motion` : pas de brouillage, pas de distorsion, fondus simples, caméra sans balancement.

## La transition entre deux projets (4 temps)
`d = travelU(p) - i` pour la fiche i. Chaque temps a sa plage de scroll, rien n'est déclenché au hasard.
1. **Départ** (d de 0,12 à 0,45) : le texte de la fiche se brouille en glyphes de la rampe, la fiche glisse vers la gauche et se referme par la droite.
2. **Passage** (d de 0,3 à 0,7) : la caméra file vers la droite. Le monde se distord (lignes décalées, bruit de glyphes, pluie étirée en traits), sa teinte passe vers l'accent du projet suivant, le grand numéro du projet suivant traverse l'écran.
3. **Arrivée** (d de -0,45 à -0,1) : la fiche s'ouvre de bas en haut, le titre se décode lettre par lettre, la capture entre en tournant légèrement.
4. **Repos** (d de -0,1 à 0,12) : les chiffres comptent jusqu'à leur valeur, l'épingle tombe sur le monument, la minimap se remplit.

## Textes
- Skill `anti-ia` de Biped repris : zéro tiret cadratin, zéro emoji, pas de triade, pas de mot creux.
- Chaque chiffre vient d'un livrable (voir `docs/SOURCES.md`). Ce qui est illustratif est écrit « illustratif » ou « simulation ».
- Le numéro de téléphone n'est jamais publié sur le site.

## Qualité : la méthode du cerveau de Biped
- Chaque choix visuel est commenté dans le code avec son pourquoi (comme `src/components/cerveau/shaders.ts` dans ia-week-biped).
- Après chaque passe : captures bureau 1440 × 900 et mobile 390 × 844, à chaque acte (p = 0, 0,12, 0,3, 0,5, 0,79, 0,95) et sur chaque section.
- Critique notée sur 10 dans `docs/CRITIQUES.md` (grille dans `references/critique.md`), avec la liste des corrections. On ne publie pas sous 8.
- Performance : 60 images par seconde visées sur un portable, pas de texture recréée par image, rendu suspendu hors écran.

## Avant de publier
- [ ] `npx tsc -p . && npx vite build` passent.
- [ ] Captures bureau et mobile relues, aucun texte coupé ni superposé.
- [ ] Recherche de « — » et d'emojis dans `index.html` et `src/` : zéro.
- [ ] Departure Mono uniquement en 11, 22, 33 ou 44 px.
- [ ] `prefers-reduced-motion` vérifié.
- [ ] Note de critique au moins 8 sur 10.
