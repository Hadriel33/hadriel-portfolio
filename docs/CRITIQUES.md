# Critiques notées

Méthode reprise du « cerveau » de Biped : chaque passe est capturée à des positions de scroll fixes (p = 0 ; 0,1 ; 0,2 ; 0,235 ; 0,5 ; 0,8 ; 0,9 ; 0,985, plus les sections salle, IA, autres, CV, contact), sur bureau (1440 × 900) et mobile (390 × 844). On note avec la grille du skill `da-monde-en-glyphes` (`references/critique.md`). On ne publie pas sous 8.

## Passe 0 · 7 déc. 2026 · note 5/10 (avant refonte)
Idée 1 · Typo 1 · Transitions 0 · Preuve 2 · Finition 1

Ce qu'on garde : le rendu ASCII, les vrais chiffres, le CV A4.

Ce qui n'allait pas :
- Archivo et JetBrains Mono, deux polices sans lien avec le monde en glyphes.
- Les fiches projets apparaissaient sans transition.
- Mascotte en forme de masque, jugée peu sympathique par Hadriel.
- Pluie et étoiles entourées de losanges, monuments illisibles.
- Mini-jeu en bas de page hors sujet.

## Passe 1 · 8 déc. 2026 · note 8/10
Idée 2 · Typo 2 · Transitions 2 · Preuve 1 · Finition 1

Ce qu'on garde :
- Le voyage se lit seul : l'objet monte, s'ouvre, part à droite, puis on plonge dans l'écran de la salle de contrôle.
- Le duo Mona Sans (titres, texte) et Departure Mono (données, HUD) aux tailles 11 et 22 px : net, propre au monde.
- Les 4 temps entre deux projets (départ, passage avec le grand numéro, arrivée, repos) et le monde qui réagit (balayage, teinte).
- Les contours en glyphes (│ ─ ╱ ╲) qui dessinent les monuments.
- Zéro, la mascotte en pixels, et le curseur qui s'aimante à la grille.

Corrections, de la plus visible à la moins visible :
1. Rhinov et MaCoque n'ont pas encore de vraies captures (fiches illustrées). Passe la preuve à 2 quand elles seront là.
2. Mobile : le zoom final montre un petit écran paysage. Prévoir une texture portrait.
3. La console de l'agent reste vide tant que le rejeu n'a pas démarré : afficher une première ligne fixe.
4. La pluie n'est pas masquée par les objets (passe des particules sans profondeur).
5. Vérifier les performances sur un téléphone d'entrée de gamme (rendu en trois passes).

## Passe 2 · 8 déc. 2026 · compétition de trois agents
Hadriel a demandé une refonte (base de données en 3D, matrice centrale, pages projet avec dashboard, gluant, plus de loupe, de fil d'Ariane ni de numéros) et de mettre plusieurs agents en compétition. Trois agents ont construit chacun un site complet à partir du même brief (`docs/BRIEF_V3.md`) et des mêmes données (`src/dossiers.ts`). Notes données par moi sur leurs captures, avec la même grille.

| Piste | Idée | Typo | Transitions | Preuve | Finition | Total |
|---|---|---|---|---|---|---|
| A · Dans la base de données | 2 | 2 | 1 | 2 | 1 | **8** |
| B · Matière vivante | 1 | 2 | 2 | 2 | 1 | 8 |
| C · Le jeu en glyphes | 2 | 2 | 1 | 2 | 1 | 8 |

Décision : **A gagne** au départage sur la compréhension. Le concept tient du début à la fin (objet HD, plongée entre les tables, matrice, dashboards en console SQL), les dashboards sont les plus lisibles. On y greffe **le gluant de B**, de loin le plus beau (SDF en WebGL, reflets, ombre, coulures, ponts entre cartes).

Ce qu'on ne garde pas :
- B : l'objet HD remplacé par une goutte, et des kanji sur la couverture Rhinov (« pas trop Japon »).
- C : le gluant en bulles mates, une matrice moins distinctive.

Corrections demandées pour la passe 3 : Zéro jamais sur un texte, menu lisible sur le magenta du contact, outils de débogage retirés, 471 tests sur Écho partout, requête de la plongée jamais tronquée.
