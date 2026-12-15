# Brief v6 : le voyageur

Demande d'Hadriel (15 déc.) : atteindre la qualité et la DA d'Ansenjeo, raconter une histoire où ses compétences deviennent un personnage qu'on suit, sans en faire trop, avec une DA uniforme du début à la fin. Prendre le temps, construire les outils qu'il faut.

## Ce qui fait la qualité des références (étude du 15 déc.)

Vidéos étudiées image par image : Ansenjeo (4 vidéos : armes et runes, monture, armures x2), noireservoir (diorama), Palakonweb (pied de page peint), seanaiux et elizaognyanova1 (cartes), 0xrinx (lac des 4 saisons), living-ascii (herbe), Skirook (rideau ASCII / rendu).

1. **Une matière = une signature de glyphes.** Ansenjeo affiche ses matières avec leur rampe : fer `#%:`, acier `@%.`, bronze `&o,`, argent `$s.`, or `0o.`, pierre de lune `O*.`, verre de nuit `N/`, sang de fer `B8:`, os `=-.`, pierre de braise `*~.`, écailles `VA>`. Le même modèle change de nature en changeant de rampe et de couleur. Le glyphe dense va dans les zones éclairées, le léger dans les ombres, le vide dans le noir.
2. **Les glyphes collent à la surface du modèle**, ils ne sont pas posés sur l'écran : ils suivent les plis de la cape, raccourcissent sur les côtés, glissent avec la jambe du cheval. C'est ce qui donne le volume.
3. **Les runes sont des particules de glyphes** : `z` qui crépite pour l'éclair, `^` qui monte pour le feu, `~` qui coule pour le sang. Elles passent au-dessus du seuil de lueur.
4. **Les cheveux et le crin sont des milliers de petits points blancs**, pas des glyphes de grille. C'est la partie « dingue » : un volume doux au milieu des caractères durs.
5. **Le sol est entièrement rempli** : une texture de glyphes sombres (`Q 8 O 0`) en perspective, avec par-dessus des brins d'herbe en vrais traits fins qui bougent, des lucioles, des fleurs en `o`. Aucun trou noir.
6. **La caméra de jeu** : vue de 3/4 haute, le personnage au centre, le décor qui défile. Son nom flotte au-dessus de lui en petite mono.
7. **L'interface est fine et sobre** : traits de 1 px, mono serrée, aucune couleur sauf le code des matières.
8. Ailleurs : les cartes de seanaiux et Eliza ont une seule image animée, un titre, une ligne ; le lac de 0xrinx et l'herbe de living-ascii remplissent chaque case ; Skirook passe du rendu aux caractères par un rideau.

## L'histoire

**Un voyageur traverse la nuit. À chaque étape du chemin, une compétence devient une pièce de son équipement.** On le suit en descendant la page, en vue de jeu, de 3/4 haut.

Il part léger (tunique, capuche) au bord du marais. Cinq étapes, les cinq compétences du titre, dans l'ordre du titre :

| Étape | Pièce | Matière (rampe, couleur) | Pourquoi |
|---|---|---|---|
| Data | la lanterne | braise `*~.`, ambre | La donnée éclaire les décisions. La lanterne est une vraie lumière : elle éclaire l'herbe autour de lui pour tout le reste du voyage. |
| UX/UI | les bottes | cuir `=-:`, brun clair | Le parcours, chaque pas de l'utilisateur. Ses traces restent dans l'herbe. |
| Tech | la lame | acier `@%.`, blanc, éclats lime | Il construit lui-même, du produit au code. |
| Marketing | la cape à l'emblème HD | tissu `((%`, magenta `--hot` | Se faire voir : l'emblème du logo brodé dans le dos. |
| IA | le serpent | écailles `VA>`, vert | Le familier qui l'accompagne : la mascotte du site devient son compagnon, enroulé sur son épaule. |

À chaque étape : une stèle, la pièce qui se forme en glyphes, une ligne de texte sourcée (un fait réel, pas un slogan). Puis il arrive, équipé, à la porte de la salle des projets.

Garde-fous « pas trop en faire » : pas de dialogues, pas de points de vie, pas de quête, pas de faux chiffres de jeu. Une ligne par étape. Le personnage ne parle pas ; seul le serpent a ses bulles.

## Direction unique

- **Un seul moteur de rendu pour tout le site** : personnage, décor, cartes, fiche de personnage. Mêmes matières, même lumière, même lueur.
- Couleurs : la nuit (`--night`), l'encre, et uniquement les couleurs des matières (ambre de la lanterne, magenta de la cape, lime de la lame, vert du serpent). Rien d'autre.
- Les cartes de projet : une scène, un titre, une ligne. Les chiffres vont dans la page du projet.
- Le CV : la fiche de personnage avec le voyageur équipé qui tourne au centre, ses pièces = ses compétences, ses vraies dates.
- Pas « trop Japon » : pas de torii, pas de temple. Un marais, des saules, de la pierre, des torches.

## Le moteur (src/engine/)

- **GlyphMaterial** : matériau three.js qui pose les glyphes sur la surface (coordonnées objet, projection triplanaire), éclaire (lune, torches, lanterne, contre-jour), choisit le glyphe dans la rampe de la matière selon la lumière, colore. Les glyphes collent au modèle.
- **Matières** : table partagée (rampe, couleur, brillance, émission), comme le code des matières d'Ansenjeo.
- **Particules de runes** : glyphes qui montent, crépitent, coulent ; au-dessus du seuil de lueur.
- **Poils** : milliers de points fins (crin, plumes de capuche, herbe lointaine).
- **Herbe** : brins en traits fins instanciés, couchés par le vent et par le passage du voyageur.
- **Atelier (`studio.html`, hors publication)** : régler matières, lumières, taille des glyphes et caméra en direct, poser une référence à côté, exporter une capture. Toutes les décisions visuelles se prennent là, à l'œil.
