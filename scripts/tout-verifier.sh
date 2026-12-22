#!/bin/bash
# Tous les contrôles, en parallèle (trois à la fois) : bash scripts/tout-verifier.sh http://localhost:4180/
U=${1:-http://localhost:4180/}
printf '%s\n' "bureau parcours" "bureau section" "bureau projet" "bureau essai" "bureau boucle" "mobile parcours" "mobile section" "mobile projet" "mobile essai" "mobile boucle" \
  | xargs -P 3 -I{} bash -c 'set -- {}; o=$(node scripts/verifier.mjs '"$U"' $1 $2 2>&1); c=$?; echo "[$1 $2] $o"; exit $c'
r=$?
node scripts/test-pixel-invalide.mjs "$U" || r=1
exit $r
