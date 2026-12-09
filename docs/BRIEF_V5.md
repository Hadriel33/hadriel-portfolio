# Brief v5 : tout dans la DA, niveau Awwwards

Retour d'Hadriel sur la v4 (9 déc. 2026), cité presque mot pour mot puis traduit en décisions. Ce fichier complète `docs/QUALITE.md` (process) et le skill `.claude/skills/da-monde-en-glyphes/SKILL.md` (DA), qui sont à relire avant tout.

## Ce qu'il a dit
1. « L'effet bave, j'aime pas du tout, c'est hors DA. » Il veut qu'on l'enlève.
2. « Le petit monstre, fais-le en DA code, comme le jeu de l'autre. » Zéro en ASCII, à la manière d'Ansenjeo (`refs/ansenjeo.jpg`).
3. L'accueil : « pas beau avec les cartes à droite » (la colonne de 7 étiquettes reliées par des pointillés). « J'aime bien comment on zoome. On peut améliorer. »
4. Les cartes projet : « pas mal, intéressant ». Il les veut « un peu en 3D », et « quand on clique, c'est comme si on rentrait dedans ».
5. « J'aime pas l'indication des touches en bas, ni la phrase. » « Le halo bleu, je ne suis pas fan, ni les autres couleurs. »
6. « J'aime bien l'effet du projet Rhinov (l'affiche en glyphes). On devrait tous l'avoir, pour inciter à rentrer dedans. »
7. Outils : « j'aime bien », mais « Boîte à outils » ne sert à rien, « Mes outils, en vrai » est à revoir, et tout le texte aussi. L'écran est sympa.
8. IA : « je ne vois pas trop l'utilité, sauf si l'écran est mieux. Il faut faire des effets. »
9. Autres travaux : « pas fan, vu qu'on ne les détaille pas ». Village Vivant, Orchestre à l'École et Nexta montent dans les projets. Les autres sont supprimés.
10. CV : « pas fan ». Il le veut « full dans la DA, en mode full code, en 3D dans son environnement, avec l'effet du jeu d'Ansenjeo ou du cerveau de Biped ».
11. « Mon projet le plus intéressant, c'est Padel Snipe. »
12. « Tout homogénéisé. Revoir la DA, le wording, les phrases. Je ne veux pas que ça fasse nul : qualité partout, unique, niveau Awwwards. J'ai trop de compétences pour ne pas pouvoir les retranscrire. »

## Décisions
- **Le gluant disparaît** partout : `goo.ts`, `#goo-under`, `#goo-over`, les règles du skill. Il n'y a plus que deux matières : le glyphe (le monde) et la carte (l'information).
- **Entrer dans un projet = le zoom qu'il aime.** On reprend le langage de l'accueil (on fonce dans la matière) : au clic, la caméra avance dans la carte, l'affiche en glyphes grandit jusqu'à ce qu'on passe entre les caractères, puis la page projet apparaît dans la couleur du projet. Moins d'une seconde et demie. Mouvement réduit : un fondu.
- **Cartes en 3D** : une vraie épaisseur (tranche), l'affiche en profondeur derrière le texte (parallaxe au survol), ombre au sol. Pas de halo coloré, pas de lueur de couleur derrière les cartes. La lumière reste neutre.
- **Une affiche en glyphes pour chaque projet**, dessinée comme celle de Rhinov : une forme simple et reconnaissable, propre au projet. Les vraies captures restent dans les pages projet.
- **Plus de consignes clavier ni de phrase sous la matrice.** Le clavier marche toujours, sans le dire.
- **Neuf projets dans la matrice**, Padel Snipe au centre et en premier, traité comme le projet phare. Ordre : Padel Snipe, Padel Snipe Smash, Écho, Post-it campus, Village Vivant, Nexta, Orchestre à l'École, Rhinov, Audit MaCoque. La section « Et aussi » disparaît, BricoMax, M1 Data et padel-bot avec. Chaque nouveau projet a sa page complète, avec des chiffres sourcés.
- **Zéro en ASCII** : `src/zero.ts` est la seule source du dessin (glyphes colorés un par un, halo). mascot.ts, toolbox.ts et player.ts l'utilisent.
- **Accueil** : la colonne de cartes à droite et les pointillés disparaissent. Les couches s'étiquettent dans le monde lui-même, en glyphes, discrètement. Le zoom est gardé et poli.
- **IA** : l'écran devient le cerveau de Biped, en glyphes. Un nuage de points en profondeur, la boucle (cadrer, construire, tester, évaluer, encadrer, livrer) en grappes, des impulsions qui voyagent quand l'agent travaille. La console du rejeu reste lisible à côté.
- **CV** : une fiche de personnage à la manière d'Ansenjeo. Une fenêtre en traits de 1 px dans le monde en glyphes, un objet ASCII en 3D qui tourne (une raquette de padel), les compétences en emplacements, les onglets Expérience, Formation, Compétences. La carte de joueur s'y intègre. Le CV imprimable (`cv.html`) reste, et il est mis dans la DA.
- **Textes** : tout est réécrit à la fin, d'une seule voix (skill `anti-ia`, pas de mot creux, rien d'inventé).

## Ce qui ne change pas
Mona Sans et Departure Mono (11 ou 22 px), les couleurs du skill, l'échelle d'espacement, la règle « Zéro jamais sur un texte », chaque chiffre sourcé (`docs/SOURCES.md`), pas de numéro de téléphone ni de nom de client ou de personne réel, pas de kanji, pas de numérotation « 01 / 06 ».
