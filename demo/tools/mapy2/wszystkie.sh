#!/bin/sh
S="${MAPY_ROOT:?ustaw MAPY_ROOT: katalog roboczy z podkatalogami skrypty, czesci, robocze}"
for m in $@; do
  sh "$S/skrypty/uruchom.sh" $m tlo,droga,kamienie,kepki,przeszkoda,plot > "$S/robocze/w-$m-1.txt" 2>&1
  sh "$S/skrypty/uruchom.sh" $m ozdoby "" 20 > "$S/robocze/w-$m-2.txt" 2>&1
  echo "$m gotowe" >> "$S/robocze/wszystkie.log"
done
echo KONIEC >> "$S/robocze/wszystkie.log"
