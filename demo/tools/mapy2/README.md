# Mapy w nowym wyglądzie: skąd się biorą części

Zatwierdzone przez użytkownika 2026-12-01 (szkice w `Downloads/ostatni-bastion-makiety-kaykit/mapy-nowy-styl/`).

- `spec.py` opisuje 13 map (12 frakcji i Dziką Hordę z łąką): wzory, kolory, boczne pasy, rzeki, mosty, listę ozdób. Czyta go Blender (części) i `../pack_maps2.py` (opis dla gry).
- `teren2.py` + `teren2_oz.py` (z `teren.py`, `scena.py`) renderują w Blenderze 4.5 kafle podłoża i drogi (960×960, 6 pól), kamyki, kępy, płoty, ozdoby i przeszkodę:
  `blender -b --factory-startup -Y --python teren2.py -- <katalog wyjściowy>/<mapa> <mapa> tlo,droga,kamienie,kepki,przeszkoda,plot` oraz osobno `ozdoby`.
  `uruchom.sh` i `wszystkie.sh` to opakowania (zmienne MAPY_ROOT i BLENDER; modele z Meshy w katalogu POBRANE, domyślnie ~/Downloads).
- Modele ozdób: Quaternius (CC0) i modele z Meshy (licencja społeczności, wymaga sprawdzenia przed wydaniem); same modele nie są w repozytorium.
- `../pack_maps2.py <katalog z częściami> <ten katalog> ../assets-maps2.js` pakuje wszystko do gry.
- Samo podłoże dla losowej drogi liczy gra: `demo/mapy2.js`. `skladaj_szkice.py` to wersja w numpy, z której zrobiono szkice (referencja do strojenia: te same wzory).
- `zad_f.py` to zadania zrzutów szkiców (kopia gry z podstawionym tłem).
