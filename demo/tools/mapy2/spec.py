# Specyfikacje map: wspolne dla Blendera (teren2.py) i skladacza (skladaj2.py).
# Kolory jako hex; wzory: 'plamy', 'gingham', 'plytki', 'deski', 'cegla', 'blacha', 'pcb', 'paski'.

SPEC = {
    # ---------------------------------------------------------------- Kosmici: Obca planeta
    'aliens': dict(
        frakcja='aliens', motyw_gry='aliens', nazwa='Obca planeta',
        tlo=dict(wzor='plamy', kolory=['8a4a38', '9c5a42', 'b06a4a', 'c07a54'], skala=1.0, detal=['kamyk_ciemny', 'kamyk_ciemny', 'krater', 'krysztalek'], plamki='6a3426'),
        droga=dict(wzor='blacha', kolory=['3e4654', '4a5362', '58627a', '4a5568'], nu=6, nv=6, szpara=0.035, szpara_kol='1c222c', detal=['nit'], tint='ffffff', powt=2, desat=1.0,
                   rant='3a2218', rant_a=0.55, linie=None, krawedz_swiecenie='39d5e8', krawedz_kreski=True),
        kamien='kontrolka', kepka='krysztalki', odstep=15.0, kepki_p=0.5,
        lewy=dict(typ='rzeka', brzeg='5a3a2a', woda=('06161e', '0c3a48'), fala='39d5e8', piana='9ff4ff', swiecenie=True, most='metal', szer=34),
        prawy=dict(typ='kafel', kafel='tlo', tint='9a7a70', jas=0.72, linia=None, plot=None),
        ozdoby=['krysztaly', 'jajo', 'roslina', 'ladownik', 'skala'], przeszkoda='ladownik_rozbity', podstawki='aliens', szachownica=(0.96, 1.01),
        swiat=dict(klucz=(1.0, 0.86, 0.72), tlo=(0.80, 0.58, 0.55)),
    ),
    # ---------------------------------------------------------------- Dzieci Nocy: Noc grozy
    'night': dict(
        frakcja='night', motyw_gry='night', nazwa='Noc grozy',
        tlo=dict(wzor='plamy', kolory=['2b3a3e', '34464a', '3f5256', '4c5f5c'], skala=1.0, detal=['sucha_trawa', 'sucha_trawa', 'kamyk', 'kosc'], plamki='222e32'),
        droga=dict(wzor='cegla', kolory=['6a5240', '7a6048', '5c4634', '86694c'], nu=8, nv=12, szpara=0.07, szpara_kol='2a1e16', detal=[], tint='ffffff', powt=2, desat=1.0,
                   rant='241a14', rant_a=0.5, linie=None, krawedz_swiecenie=None),
        kamien='nagrobek_maly', kepka='sucha_trawa', odstep=14.0, kepki_p=0.5,
        lewy=dict(typ='rzeka', brzeg='3a3a40', woda=('070c14', '1a2c3c'), fala='5a7a92', piana='90a8b8', swiecenie=False, most='kamien', szer=40),
        prawy=dict(typ='kafel', kafel='tlo', tint='2a3638', jas=0.8, linia=None, plot='plot'),
        ozdoby=['brama', 'krypta', 'martwe', 'latarnia', 'groby'], przeszkoda='nagrobek', podstawki='night', szachownica=(0.94, 1.0),
        swiat=dict(klucz=(0.62, 0.72, 1.0), tlo=(0.34, 0.42, 0.7)),
    ),
    # ---------------------------------------------------------------- Bunt Maszyn: Metropolia
    'machines': dict(
        frakcja='machines', motyw_gry='machines', nazwa='Metropolia',
        tlo=dict(wzor='plytki', kolory=['8c939b', '979ea6', '858c94', '9ea5ac'], nu=6, nv=6, szpara=0.02, szpara_kol='5e656d', detal=['pekniecie', 'chwast'], plamki=None),
        droga=dict(wzor='plamy', kolory=['3c4048', '444952', '363a42', '4c515a'], skala=2.0, detal=['kamyk_ciemny'], tint='ffffff', desat=1.0,
                   rant='20242a', rant_a=0.5, linie='przerywana', linia_kol='e6e8ea', linia_kraw='dfe3e6', krawedz_swiecenie=None),
        kamien='zapora', kamien_skala=0.62, kepka='chwast', odstep=19.0, kepki_p=0.35,
        lewy=dict(typ='rzeka', brzeg='707880', woda=('1c3a52', '3a6c8c'), fala='9fc8de', piana='d8ecf4', swiecenie=False, most='metal', szer=32),
        prawy=dict(typ='kafel', kafel='droga', tint='7a8088', jas=0.95, linia='d8c24a', plot='plot'),
        ozdoby=['warsztat', 'maszt', 'kontenery', 'billboard', 'semafor'], przeszkoda='kontenery_nadajnik', podstawki='machines', szachownica=(0.96, 1.01),
        swiat=dict(klucz=(1.0, 0.95, 0.88), tlo=(0.55, 0.65, 0.85)),
    ),
    # ---------------------------------------------------------------- Cyrk Potworow: Wesole miasteczko
    'circus': dict(
        frakcja='circus', motyw_gry='circus', nazwa='Wesołe miasteczko',
        tlo=dict(wzor='plamy', kolory=['2a2650', '332e60', '3d3870', '2e2a56'], skala=1.4, detal=['gwiazdka', 'konfetti', 'konfetti'], plamki='252048'),
        droga=dict(wzor='paski', kolory=['a8396c', 'b8467a', 'c05484', 'a02f62'], nu=1, nv=24, szpara=0.0, szpara_kol='7a2048', detal=[], tint='ffffff', desat=1.0,
                   rant='3a1230', rant_a=0.4, linie=None, krawedz_swiecenie='ffd23f', krawedz_zarowki=True),
        kamien='zarowka', kepka='konfetti_kepka', odstep=13.0, kepki_p=0.45,
        lewy=dict(typ='paski', kol=('c93a4a', 'f4eee0'), szer=60, szer_pas=26),
        prawy=dict(typ='paski', kol=('c93a4a', 'f4eee0'), szer=60, szer_pas=26),
        ozdoby=['namiot_cyrk', 'popcorn', 'balony', 'gwiazda', 'bramka'], przeszkoda='podest', podstawki='circus', szachownica=(0.93, 1.02),
        swiat=dict(klucz=(1.0, 0.85, 0.95), tlo=(0.55, 0.45, 0.85)),
    ),
    # ---------------------------------------------------------------- Dyniogłowi: Dyniowe pola
    'pumpkin': dict(
        frakcja='pumpkin', motyw_gry='pumpkin', nazwa='Dyniowe pola',
        tlo=dict(wzor='paski', kolory=['5a4024', '694a2a', '785634', '4c361e'], nu=1, nv=14, szpara=0.0, szpara_kol='3a2814', detal=['slomka', 'bryla_ziemi', 'listek_pom'], plamki=None),
        droga=dict(wzor='plamy', kolory=['c8a462', 'd6b472', 'bc9854', 'dcc080'], skala=1.6, detal=['slomka', 'kamyk'], tint='ffffff', desat=0.95,
                   rant='4a3017', rant_a=0.6, linie=None, krawedz_swiecenie=None),
        kamien='dynia_mala', kepka='kukurydza', odstep=15.0, kepki_p=0.5,
        lewy=dict(typ='kafel', kafel='tlo', tint='6a5030', jas=0.85, linia=None, plot='plot'),
        prawy=dict(typ='kafel', kafel='tlo', tint='6a5030', jas=0.85, linia=None, plot='plot'),
        ozdoby=['dom_farma', 'strach', 'stog', 'woz_dynie', 'drzewo_dynie'], przeszkoda='dynie', podstawki='pumpkin', szachownica=(0.95, 1.01),
        swiat=dict(klucz=(1.0, 0.82, 0.6), tlo=(0.75, 0.55, 0.45)),
    ),
    # ---------------------------------------------------------------- Ekranogłowi: Serwerownia
    'screens': dict(
        frakcja='screens', motyw_gry='screens', nazwa='Serwerownia',
        tlo=dict(wzor='pcb', kolory=['141a2b', '182036', '1c253c', '121828'], nu=12, nv=12, szpara=0.022, szpara_kol='0f3f52', detal=['chip'], plamki=None),
        droga=dict(wzor='blacha', kolory=['3a4660', '424f6a', '4a5876', '36425c'], nu=8, nv=8, szpara=0.03, szpara_kol='1a2234', detal=['nit_cyan'], tint='ffffff', desat=1.0,
                   rant='0c1220', rant_a=0.5, linie=None, krawedz_swiecenie='6fe8ff', krawedz_kreski=True),
        kamien='kontrolka_cyan', kepka='chipy', odstep=19.0, kepki_p=0.4,
        lewy=dict(typ='rzeka', brzeg='1a2a3c', woda=('04121e', '0a5a72'), fala='6fe8ff', piana='c8faff', swiecenie=True, most='metal', szer=30),
        prawy=dict(typ='kafel', kafel='tlo', tint='9aa8c8', jas=0.8, linia=None, plot=None),
        ozdoby=['serwer', 'monitory', 'antena', 'slup_danych', 'szpula'], przeszkoda='kontenery_cyan', podstawki='screens', szachownica=(0.96, 1.015),
        swiat=dict(klucz=(0.8, 0.95, 1.0), tlo=(0.4, 0.6, 0.95)),
    ),
    # ---------------------------------------------------------------- Wscieka kuchnia: Wielka kuchnia
    'kitchen': dict(
        frakcja='kitchen', motyw_gry='kitchen', nazwa='Wielka kuchnia',
        tlo=dict(wzor='gingham', kolory=['f0e6d0', 'e8d8c0', 'e8523c', 'd0402c'], nu=12, nv=12, szpara=0.0, szpara_kol='f0e6d0', detal=['okruch', 'ziolo'], plamki=None),
        droga=dict(wzor='deski', kolory=['b07a44', 'c08a50', 'a06c3a', 'cc9858'], nu=6, nv=1, szpara=0.03, szpara_kol='5a3a1a', detal=['okruch'], tint='ffffff', desat=1.0,
                   rant='5a3a1a', rant_a=0.55, linie=None, krawedz_swiecenie=None),
        kamien='groszek', kepka='ziola', odstep=14.0, kepki_p=0.55,
        lewy=dict(typ='kafel', kafel='tlo', tint='ffffff', jas=1.0, linia=None, plot=None),
        prawy=dict(typ='kafel', kafel='droga', tint='b89868', jas=0.9, linia=None, plot=None),
        ozdoby=['stoisko', 'garnek', 'noz_deska', 'solniczka', 'talerze'], przeszkoda='skrzynki_jedzenie', podstawki='kitchen', szachownica=(0.97, 1.01),
        swiat=dict(klucz=(1.0, 0.94, 0.84), tlo=(0.9, 0.85, 0.75)),
    ),
    # ---------------------------------------------------------------- Zimowa zemsta: Zimowa kraina
    'winter': dict(
        frakcja='winter', motyw_gry='winter', nazwa='Zimowa kraina',
        tlo=dict(wzor='plamy', kolory=['a4b8d2', 'b4c8e0', 'c8d8ec', '98aec8'], skala=1.2, detal=['sniezka', 'lodek', 'galazka'], plamki='dce8f4'),
        droga=dict(wzor='plamy', kolory=['7a90ae', '88a0be', '6c82a2', '94aac6'], skala=1.8, detal=['kamyk_jasny'], tint='ffffff', desat=1.0,
                   rant='6a809c', rant_a=0.5, linie=None, krawedz_swiecenie=None),
        kamien='kamien_snieg', kepka='lod_kepka', odstep=13.0, kepki_p=0.5,
        lewy=dict(typ='rzeka', brzeg='dce8f4', woda=('7ab0d8', 'c8e4f8'), fala='f4fbff', piana='ffffff', swiecenie=False, most='deski', szer=36, lod=True),
        prawy=dict(typ='kafel', kafel='tlo', tint='e8f0f8', jas=1.0, linia=None, plot=None),
        ozdoby=['jodly', 'balwan', 'lod', 'prezenty', 'sanki'], przeszkoda='balwan_zaspa', podstawki='winter', szachownica=(0.975, 1.01),
        swiat=dict(klucz=(0.95, 0.97, 1.0), tlo=(0.65, 0.78, 1.0)),
    ),
    # ---------------------------------------------------------------- Gniew lasu: Stary bor
    'wildwood': dict(
        frakcja='wildwood', motyw_gry='wildwood', nazwa='Stary bór',
        tlo=dict(wzor='plamy', kolory=['2c5226', '366230', '3f6e36', '2a4a24'], skala=1.0, detal=['trawa_las', 'paproc', 'listek_las', 'grzybek'], plamki='224a1e', mech='4a7a2a'),
        droga=dict(wzor='plamy', kolory=['6a5030', '7a5e3a', '5a4228', '866a44'], skala=2.0, detal=['kamyk', 'listek_las', 'korzen'], tint='ffffff', desat=1.0,
                   rant='2a2014', rant_a=0.6, linie=None, krawedz_swiecenie=None),
        kamien='kamien_mech', kepka='paprocie', odstep=14.0, kepki_p=0.6,
        lewy=dict(typ='rzeka', brzeg='5a4a30', woda=('1e4a48', '3a8a7a'), fala='a8e0d0', piana='e0fff6', swiecenie=False, most='deski_ciemne', szer=28),
        prawy=dict(typ='kafel', kafel='tlo', tint='1e3a1c', jas=0.75, linia=None, plot=None),
        ozdoby=['drzewa_bor', 'grzyb_duzy', 'pien', 'glaz_paprocie', 'powalone'], przeszkoda='pien_przeszkoda', podstawki='wildwood', szachownica=(0.94, 1.01),
        swiat=dict(klucz=(1.0, 0.95, 0.75), tlo=(0.55, 0.75, 0.55)),
    ),
    # ---------------------------------------------------------------- Sabat czarownic: Mokradla
    'coven': dict(
        frakcja='coven', motyw_gry='coven', nazwa='Mokradła',
        tlo=dict(wzor='plamy', kolory=['2c2e48', '353856', '3e4264', '2a2c44'], skala=1.0, detal=['trzcina', 'kaluza', 'grzybek_swiec', 'swietlik'], plamki='1c3438'),
        droga=dict(wzor='deski', kolory=['5e4a58', '6a5464', '503e4a', '745e6c'], nu=1, nv=10, szpara=0.035, szpara_kol='221a24', detal=[], tint='ffffff', desat=1.0,
                   rant='141020', rant_a=0.55, linie=None, krawedz_swiecenie='8dff6a', krawedz_zarowki=False),
        kamien='grzyb_swiecacy', kepka='trzciny', odstep=13.0, kepki_p=0.6,
        lewy=dict(typ='rzeka', brzeg='2a2a3a', woda=('0a1c1a', '2a5a3c'), fala='8dff6a', piana='c8ffb0', swiecenie=True, most='deski_ciemne', szer=42),
        prawy=dict(typ='kafel', kafel='tlo', tint='22243a', jas=0.8, linia=None, plot=None),
        ozdoby=['chata', 'kociol', 'grzyby_neon', 'drzewo_skrecone', 'latarnia_zielona'], przeszkoda='kociol_maly', podstawki='coven', szachownica=(0.95, 1.01),
        swiat=dict(klucz=(0.8, 0.9, 1.0), tlo=(0.45, 0.45, 0.8)),
    ),
    # ---------------------------------------------------------------- Klan cienia: Lochy
    'shadow': dict(
        frakcja='shadow', motyw_gry='shadow', nazwa='Lochy',
        tlo=dict(wzor='plytki', kolory=['464d62', '4e566c', '3e4558', '565e74'], nu=8, nv=8, szpara=0.03, szpara_kol='1e2230', detal=['okruch_ciemny', 'pekniecie_lawa'], plamki=None),
        droga=dict(wzor='cegla', kolory=['7a644c', '8a7258', '6a563f', '967c60'], nu=8, nv=12, szpara=0.07, szpara_kol='2a1e14', detal=[], tint='ffffff', desat=1.0,
                   rant='1c1410', rant_a=0.55, linie=None, krawedz_swiecenie='d9a45a', krawedz_kreski=False),
        kamien='kamien_ciemny', kepka='krysztalki_fiolet', odstep=15.0, kepki_p=0.4,
        lewy=dict(typ='rzeka', brzeg='2a2030', woda=('4a0a04', 'ff7a1a'), fala='ffd060', piana='fff0a0', swiecenie=True, most='kamien_ciemny', szer=30),
        prawy=dict(typ='rzeka_prawa', brzeg='2a2030', woda=('4a0a04', 'ff7a1a'), fala='ffd060', piana='fff0a0', swiecenie=True),
        ozdoby=['brama_mgla', 'ruiny', 'brazier', 'bloodstone', 'kolumny_czaszki'], przeszkoda='runy_glazy', podstawki='shadow', szachownica=(0.95, 1.01),
        swiat=dict(klucz=(1.0, 0.86, 0.7), tlo=(0.5, 0.45, 0.65)),
    ),
    # ---------------------------------------------------------------- Swieta krucjata: Katedralne wzgorze
    'crusade': dict(
        frakcja='crusade', motyw_gry='crusade', nazwa='Katedralne wzgórze',
        tlo=dict(wzor='plamy', kolory=['6a9a3a', '7aaa46', '8cba54', '5e8e34'], skala=1.0, detal=['trawa', 'kwiat_lawenda', 'kwiat'], plamki='5a8a32'),
        droga=dict(wzor='cegla', kolory=['e0d6b8', 'ece2c6', 'd4c9aa', 'f2ead0'], nu=6, nv=8, szpara=0.05, szpara_kol='9a8a62', detal=[], tint='ffffff', desat=1.0,
                   rant='6a5a3a', rant_a=0.45, linie=None, krawedz_swiecenie=None),
        kamien='kamien_bialy', kamien_skala=0.6, kepka='kwiaty_kepka', odstep=12.5, kepki_p=0.55,
        lewy=dict(typ='rzeka', brzeg='b8a878', woda=('2a6f9e', '58c0cd'), fala='d4f4f4', piana='f2ffff', swiecenie=False, most='kamien', szer=34),
        prawy=dict(typ='kafel', kafel='droga', tint='d8cca8', jas=0.88, linia=None, plot=None),
        ozdoby=['brama_krucjata', 'chorazy', 'namiot_turniej', 'fontanna', 'drzewa_kwiaty'], przeszkoda='miecz_kamien', podstawki='crusade', szachownica=(0.96, 1.015),
        swiat=dict(klucz=(1.0, 0.95, 0.82), tlo=(0.6, 0.75, 1.0)),
    ),
}

# Dzika Horda: Krolewska laka (zatwierdzony szkic; czesci w katalogu 'laka', patrz skladaj.py)
SPEC['horde'] = dict(
    frakcja='horde', motyw_gry='meadow', nazwa='Królewska łąka', katalog='laka',
    tlo=dict(),
    droga=dict(tint='ffffff', desat=0.9, rant='6b4c2a', rant_a=0.62, linie=None, krawedz_swiecenie=None),
    kamien='kamien', kamien_skala=1.0, kepka='kepka', odstep=11.6, kepki_p=0.55, kepki_pierwsze=6,
    lewy=dict(typ='rzeka', brzeg='c9a66a', woda=('2a6f9e', '58c0cd'), fala='d4f4f4', piana='f2ffff', swiecenie=False, most='kamien', szer=40, poreczy=True),
    prawy=dict(typ='bruzdy', plot=None, zloto=True),
    ozdoby=['wiatrak', 'las', 'chata', 'drzewa', 'woz'], przeszkoda='glaz', szachownica=(0.948, 1.012),
)

# Kompania Moro: Poligon (okop z drewnianym mostem zamiast rzeki, zwir z linia po prawej; czesci w katalogu 'poligon', zrodla: mapy-nowy-styl/zrodla/teren.py)
SPEC['moro'] = dict(
    frakcja='moro', motyw_gry='moro', nazwa='Poligon', katalog='poligon',
    tlo=dict(),
    droga=dict(tint='ffffff', desat=0.95, rant='6a5434', rant_a=0.55, linie=None, krawedz_swiecenie=None),
    kamien='kamien', kamien_skala=1.0, kepka='kepka', odstep=17.0, kepki_p=0.5, kepki_pierwsze=0,
    lewy=dict(typ='rzeka', brzeg='4a3a28', woda=('120c08', '3a2c1e'), fala='4a3a28', piana='5e4c36', swiecenie=False, most='deski', szer=36),
    prawy=dict(typ='kafel', kafel='droga', tint='c8b890', jas=0.92, linia='d8c24a', plot='plot'),
    ozdoby=['wartownia', 'ognisko', 'namiot', 'maszt', 'skladzik'], przeszkoda='przeszkoda', szachownica=(0.95, 1.01),
)

# Ucieczka z zoo: Park zoo (fosa z rzesa i drewnianym mostem, piaszczysty wybieg po prawej; czesci w katalogu 'zoo')
SPEC['zoo'] = dict(
    frakcja='zoo', motyw_gry='zoo', nazwa='Park zoo', katalog='zoo',
    tlo=dict(),
    droga=dict(tint='ffffff', desat=0.95, rant='4e3820', rant_a=0.58, linie=None, krawedz_swiecenie=None),
    kamien='kamien', kamien_skala=1.0, kepka='kepka', odstep=13.0, kepki_p=0.55, kepki_pierwsze=0,
    lewy=dict(typ='rzeka', brzeg='b49a62', woda=('1a6f86', '4ec0c4'), fala='d4f4f4', piana='f2ffff', swiecenie=False, most='deski', szer=40),
    prawy=dict(typ='kafel', kafel='droga', tint='ffffe6', jas=0.94, linia=None, plot='plot'),
    ozdoby=['brama', 'palmy', 'kiosk', 'klatka', 'tablica'], przeszkoda='przeszkoda', szachownica=(0.95, 1.01),
)
