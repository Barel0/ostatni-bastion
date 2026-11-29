# Ostatni Bastion

Tower defence z elementami roguelike na telefon w poziomie i do przeglądarki. Gra jest w folderze `demo/` (Canvas, czysty JS, bez bibliotek i bez budowania).

## Granie online
Po wypchnięciu na GitHuba strona wdraża się sama przez GitHub Pages:
- gra: https://barel0.github.io/ostatni-bastion/ (główny adres przekierowuje do `demo/`)
- pierwsza wersja gry, punkt odniesienia: https://barel0.github.io/ostatni-zamek-xD/ (osobne repozytorium [ostatni-zamek-xD](https://github.com/Barel0/ostatni-zamek-xD), nie jest zmieniane)

## Granie lokalnie
Otwórz `demo/index.html` w przeglądarce.

## Aplikacja na Androida i dodatki
- Instalacja na telefonie: [android/INSTALACJA.md](android/INSTALACJA.md)
- Publiczny ranking (`demo/online.js`): wyniki trafiają do Arkusza Google autora tylko za zgodą gracza; gra działa też bez internetu. Serwer: [tools/RANKING-INSTRUKCJA.md](tools/RANKING-INSTRUKCJA.md).
- Budowanie pliku APK: `python android/build.py --version X.Y --code N` (wymaga JDK i Android SDK; opis na początku `android/build.py`). Klucz podpisu nie jest częścią repozytorium.
- Grafiki: KayKit (Kay Lousberg, www.kaylousberg.com), licencja CC0.

## Testy
```
node tests/demo-frakcje.js        # cechy zamków i bramy
node tests/demo-umiejetnosci.js   # umiejętności, punkty, odblokowywanie
node tests/demo-wrogowie.js       # cechy i grafiki frakcji wrogów
node tests/demo-zgloszenia.js     # zgłoszenia błędów: skrypt arkusza
node tests/demo-sim.js 800        # balans: boty grają całe gry
```
