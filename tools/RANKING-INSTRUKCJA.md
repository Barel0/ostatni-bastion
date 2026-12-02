# Publiczny ranking i zgłoszenia błędów: wdrożenie (około 5 minut, na komputerze)

## Zasady rankingu 4 (fale 2 razy liczniejsze, osobna lista dla komputerów): wymiana skryptu i nowa lista (około 3 minut)
Zmienił się balans (więcej wrogów, Trudny i Hardcore trudniejsze), a wyniki z komputera mają osobną listę. Kroki są te same co niżej przy zasadach 3: wklej nowy `tools/ranking-apps-script.js` (ma `RULES = 4`), wdróż **Nową wersję**, zmień nazwę zakładki **wyniki** na **stare-zasady-3**. Skrypt sam dopisze kolumnę **platforma** (`tel` albo `pc`).
Sprawdzenie: adres `/exec` pokazuje `"rules":4,"pc":false`, a adres `/exec?pc=1` pokazuje `"pc":true`. Obie listy są puste.

## Zasady rankingu 3 (wydanie z premiami za łączenie ścieżki z polem): wymiana skryptu i nowa lista (około 3 minut)
Gra ma nowe zasady (`rules: 3`), więc stare wyniki nie są porównywalne. Telefony same kasują swój ranking, kopię listy publicznej i niewysłane wyniki przy pierwszym uruchomieniu nowej wersji. Zostaje numer gracza, nick, zgoda na wysyłanie i odblokowane Bastiony. Po stronie arkusza zrób to **przed** rozdaniem nowego APK:
1. **Rozszerzenia → Apps Script**, zaznacz cały kod (Ctrl+A), wklej zawartość `tools/ranking-apps-script.js` (ma `RULES = 3`), Zapisz.
2. **Wdróż → Zarządzaj wdrożeniami → ołówek → Wersja: Nowa wersja → Wdróż** (adres `/exec` zostaje ten sam).
3. Kliknij prawym przyciskiem zakładkę **wyniki**, **Zmień nazwę** na **stare-zasady-2**. Skrypt sam utworzy pustą zakładkę **wyniki**.
4. Sprawdzenie: adres `/exec` otwarty w przeglądarce pokazuje `"rules":3` i puste listy.
Skrypt odrzuca wyniki z gry w zasadach 2, więc stare wersje aplikacji nie wpiszą się już na nową listę.

## Masz już wdrożony ranking? Dodanie zgłoszeń błędów (około 2 minut)
Adres `/exec` się nie zmieni, a ranking zostanie taki sam.

1. Otwórz swój arkusz z rankingiem i wybierz **Rozszerzenia → Apps Script**.
2. Zaznacz cały kod w oknie (Ctrl+A), usuń go, wklej całą zawartość pliku `tools/ranking-apps-script.js` i kliknij ikonę dyskietki (Zapisz).
3. Kliknij **Wdróż → Zarządzaj wdrożeniami → ołówek → Wersja: Nowa wersja → Wdróż**. Nie wybieraj „Nowe wdrożenie”, bo dostaniesz inny adres.
4. Sprawdzenie: w grze naciśnij **Zgłoś błąd**, wpisz co najmniej 3 słowa i wyślij. W arkuszu pojawi się zakładka **Błędy** z wierszem. Zgłoszenia, które czekały w telefonach, dotrą przy następnym uruchomieniu gry z internetem.

## Zakładka „Błędy”
Kolumny: data, numer zgłoszenia, opis, wersja gry, APK czy przeglądarka, rozmiar ekranu, telefon i przeglądarka, a dla zgłoszeń z gry: bastion, trudność, fala, stan, wieże (`rodzaj @kolumna,wiersz poziom ścieżka`), umiejętności, numer mapy, motyw i wrogowie. Bez nicku, numeru gracza i zrzutu ekranu. Kolumna **zalatwione** jest dla Ciebie. Skrypt przyjmuje najwyżej 2000 wierszy; po usunięciu starych przyjmuje dalej. Zgłoszeń nie widać na liście rankingu.

**Uwaga:** adres skryptu jest w kodzie gry, więc ktoś może wysłać zgłoszenie spoza gry. Linków wpisanych w opisie nie otwieraj bez zastanowienia.

# Nowe wdrożenie od zera

Potrzebujesz tylko konta Google. Lista wyników będzie w Twoim arkuszu.

1. Wejdź na https://sheets.new i nazwij arkusz, np. **Ranking Ostatni Bastion**.
2. W arkuszu wybierz **Rozszerzenia → Apps Script**.
3. Usuń to, co jest w oknie kodu, wklej całą zawartość pliku `tools/ranking-apps-script.js` i kliknij ikonę dyskietki (Zapisz).
4. Kliknij **Wdróż → Nowe wdrożenie**. Przy „Wybierz typ” kliknij koło zębate i zaznacz **Aplikacja internetowa**.
5. Ustaw:
   - **Wykonaj jako:** Ja
   - **Kto ma dostęp:** Wszyscy
6. Kliknij **Wdróż** i zezwól na dostęp. Google może ostrzec, że aplikacja jest niezweryfikowana. To Twój własny skrypt: **Zaawansowane → Otwórz projekt (niebezpieczne)**. Zrób tak tylko dla kodu wklejonego w punkcie 3.
7. Skopiuj **adres aplikacji internetowej** (kończy się na `/exec`).
8. Sprawdzenie: otwórz ten adres w przeglądarce w trybie prywatnym. Powinien pojawić się tekst zaczynający się od `{"ok":true`.
9. Wyślij adres autorowi kodu. Po podłączeniu w grze pojawi się lista publiczna.

## Co trafia do arkusza
Data, losowy numer wpisu, nick, trudność, zamek, fala, HP zamku, czas, punkty, losowy numer gracza (kolumna **gracz**) i platforma (`tel` albo `pc`; komputer ma osobną listę w grze). Bez adresu e-mail i danych o telefonie.

## Zasady listy
O miejscu decydują punkty, przy remisie fala, HP Bastionu i czas. Gracz (numer z telefonu i nick) ma na liście jeden, najlepszy wynik; w arkuszu zostają wszystkie jego gry. Skrypt przyjmuje tylko wyniki z gry z punktami za złoto, więc starsze wersje gry (np. APK 0.6) nie dopisują się do listy.

## Nowa lista (usunięcie starych wyników)
Kliknij prawym przyciskiem zakładkę **wyniki** na dole arkusza, wybierz **Zmień nazwę** i wpisz **stare**. Skrypt sam utworzy pustą zakładkę **wyniki** przy następnym otwarciu rankingu. Gdy nowa się pojawi, zakładkę **stare** możesz usunąć.

## Usuwanie wpisów
Wpisz cokolwiek w kolumnie **ukryj** (wynik zniknie z listy w grze) albo usuń cały wiersz. Jeśli gracz ma w arkuszu starszy wynik, wróci on na listę; żeby usunąć gracza, ukryj wszystkie jego wiersze.

## Zmiana skryptu później
**Wdróż → Zarządzaj wdrożeniami → ołówek → Wersja: Nowa wersja → Wdróż.** Adres zostaje ten sam. „Nowe wdrożenie” utworzyłoby nowy adres.

## Ograniczenie
Wynik liczy telefon gracza. Skrypt odrzuca liczby niemożliwe w grze, ale ktoś, kto zna adres, może wysłać wymyślony, wiarygodny wynik. Takie wpisy usuwasz ręcznie.
