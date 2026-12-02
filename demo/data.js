/* Dane demo: wieże, frakcje, ścieżki ulepszeń, wrogowie, mapy, trudność.
   Źródło zasad: PROJEKT-DO-AKCEPTACJI.md (wersja 2, zaakceptowana). Liczby balansu dostrojone botem tests/demo-sim.js. */
var DATA = (function () {
  'use strict';
  var TOWERS = {
    archer: { n: 'Wieża łucznicza', d: 'szybkie pojedyncze strzały', cost: 100, dmg: 20, rate: 2.0, range: 1.9, atk: 'arrow', dodge: true, info: 'Strzela szybko do jednego wroga. Drugi boss potrafi uniknąć jej strzał, chyba że wieża ma ścieżkę Pioruna.' },
    bombard: { n: 'Bombarda', d: 'wybuch obszarowy', cost: 160, dmg: 48, rate: 0.5, range: 2.0, splash: 0.9, atk: 'ball', info: 'Pocisk wybucha i rani wszystkich w pobliżu celu.' },
    trebuchet: { n: 'Trebusz', d: 'daleki wybuch, nie trafia z bliska', cost: 190, dmg: 80, rate: 0.25, range: 4.5, min: 1.5, splash: 1.1, atk: 'lob', info: 'Rzuca daleko ciężki pocisk, który wybucha. Nie atakuje wrogów bliżej niż 1,5 pola.' },
    lookout: { n: 'Czatownia', d: 'mocny strzał w najsilniejszego', cost: 170, dmg: 112, rate: 0.3, range: 3.8, atk: 'snipe', dodge: true, strong: true, info: 'Strzela rzadko, ale bardzo mocno, domyślnie w najsilniejszego wroga w zasięgu. Drugi boss potrafi uniknąć strzału, chyba że wieża ma ścieżkę Pioruna.' },
    sawmill: { n: 'Tartak', d: 'piła toczy się drogą, tnie do 4 wrogów', cost: 160, dmg: 36, rate: 0.5, range: 2.0, atk: 'saw', info: 'Wypuszcza piłę, która toczy się drogą naprzeciw wrogom przez 3 pola i tnie najwyżej 4 z nich.' },
    forge: { n: 'Kuźnia', d: 'ciężki młot z bliska, ogłusza', cost: 140, dmg: 72, rate: 0.7, range: 1.4, atk: 'hammer', stun: 0.3, info: 'Ciężki młot uderza jednego wroga z bliska i ogłusza go na 0,3 s.' },
    windmill: { n: 'Wiatrak', d: 'skrzydła biją wszystkich wokół', cost: 150, dmg: 13, rate: 1.0, range: 1.6, atk: 'pulse', info: 'Skrzydła ranią naraz wszystkich wrogów w zasięgu.' },
    tavern: { n: 'Karczma', d: 'toczy beczki z prochem na drogę', cost: 150, dmg: 70, rate: 0.4, range: 2.0, splash: 0.9, atk: 'keg', info: 'Rzuca na drogę beczki z prochem (najwyżej 3 naraz). Beczka wybucha, gdy dojdzie do niej wróg.' }
  };

  /* tn: nazwy wież frakcji (działanie wynika z rodzaju w TOWERS). short: nazwa na przycisku „Kontynuuj”.
     Cechy poza mods/hp: skcd (mnożnik czasu odnowienia umiejętności na przycisk), hcHeal (dodatkowe HP za bossa w Hardcore),
     soul (co n pokonanych +1 HP), extraPts (fale, po których dochodzi 1 punkt), loot (procent od niewydanego złota po fali), startGold. */
  var FACTIONS = [
    { id: 'crown', n: 'Królewska Korona', short: 'Korona', col: '#4b8fe2', tw: ['archer', 'bombard', 'lookout', 'windmill'], trait: '+20% obrażeń wież, +4 HP Bastionu (w Hardcore boss leczy 3 HP)',
      tn: { archer: 'Baszta łuczników', bombard: 'Baszta z armatą', lookout: 'Królewska balista', windmill: 'Młyn królewski' },
      mods: { tdmg: 1.2 }, hp: 4, hcHeal: 1,
      leg: { n: 'Brama Królewska', kind: 'phys', atk: 'portcullis', gate: true, range: 2.5, d: 'włócznie i opadająca krata',
        info: '3 włócznie co 0,5 s w wrogów w strefie. Co 6,5 s opada krata: zatrzymuje wrogów przed łukiem na 2 s (bossa na 0,7 s) i mocno ich rani.',
        tick: 0.5, dmg: 110, shots: 3, grate: 260, every: 6.5, hold: 2,
        m: [['teeth', 'Żelazne zęby', 'Krata rani 2 razy mocniej i przebija pancerz.'], ['winch', 'Szybki kołowrót', 'Krata opada co 4,5 s i trzyma o 0,5 s dłużej.']] } },
    { id: 'forest', n: 'Leśne Bractwo', short: 'Bractwo', col: '#3fa35a', tw: ['archer', 'sawmill', 'tavern', 'trebuchet'], trait: '+10% szansy na krytyk i +10% obrażeń Bastionu',
      tn: { archer: 'Gniazdo łuczników', sawmill: 'Tartak drwali', tavern: 'Muchomorowa bimbrownia', trebuchet: 'Żywa katapulta' },
      mods: { crit: 0.1, hdmg: 1.1 }, hp: 0,
      leg: { n: 'Brama Strzelców', kind: 'phys', atk: 'volley', gate: true, range: 2.5, d: 'łucznicy na pomoście strzelają i znaczą wrogów',
        info: 'Co 0,8 s salwa 6 strzał w wrogów w strefie. Trafiony zostaje oznaczony: do końca drogi dostaje +20% obrażeń od wież.',
        tick: 0.8, dmg: 190, shots: 6, mark: 0.2,
        m: [['brand', 'Głęboki znacznik', 'Oznaczeni dostają +35% zamiast +20%.'], ['venom', 'Zatrute strzały', 'Salwy dodatkowo trują.']] } },
    { id: 'guild', n: 'Złota Gildia', short: 'Gildia', col: '#e0a526', tw: ['bombard', 'tavern', 'sawmill', 'forge'], trait: '+30% złota, wieże 15% tańsze i +8% obrażeń, umiejętności Bastionu wracają 25% wolniej',
      tn: { bombard: 'Moździerz skarbnika', tavern: 'Winiarnia gildii', sawmill: 'Złota piła', forge: 'Mennica' },
      mods: { gold: 1.3, cost: 0.85, tdmg: 1.08 }, hp: 0, skcd: 1.25,
      leg: { n: 'Rogatka', kind: 'phys', atk: 'toll', gate: true, range: 2.5, d: 'pobiera myto i pogania załogę wież',
        info: 'Pod szlabanem każdy płaci myto: traci 14% maks. życia (boss 5%) i daje 3 zł. Strażnicy rzucają w strefie ciężkimi sakwami. Wieże przy filarach strzelają o 25% szybciej.',
        tick: 0.7, dmg: 135, shots: 4, toll: 0.14, bossToll: 0.05, coin: 3, aura: 0.25,
        m: [['greed', 'Wysokie myto', 'Myto zabiera o połowę więcej życia i daje 2 razy więcej złota.'], ['crew', 'Zgrana załoga', 'Wieże przy filarach strzelają o 40% szybciej zamiast 25%.']] } },
    { id: 'order', n: 'Czerwony Zakon', short: 'Zakon', col: '#d4473f', tw: ['forge', 'windmill', 'trebuchet', 'lookout'], trait: '+20% obrażeń Bastionu, +10% XP',
      tn: { forge: 'Młot sprawiedliwości', windmill: 'Krzyż ostrzy', trebuchet: 'Machina świętego ognia', lookout: 'Dzwonnica strażnika' },
      mods: { hdmg: 1.2, xp: 1.1 }, hp: 0,
      leg: { n: 'Brama Burzy', kind: 'bolt', atk: 'storm', gate: true, range: 2.5, d: 'kurtyna piorunów',
        info: 'Co 0,5 s pioruny ranią wszystkich w strefie (co najmniej 3 uderzenia). Spowolnieni dostają 2 razy więcej; ogień zdejmuje spowolnienie.',
        tick: 0.5, dmg: 88, shots: 3, all: true,
        m: [['judge', 'Sąd', 'Dobija wrogów poniżej 12% HP.'], ['thunder', 'Grom', 'Co 4. puls ogłusza na 0,4 s (bossów na 0,15 s).']] } },
    { id: 'citadel', n: 'Czarna Cytadela', short: 'Cytadela', col: '#43c98f', tw: ['forge', 'lookout', 'windmill', 'tavern'], trait: 'co 80 pokonanych +1 HP Bastionu (w Hardcore co 200), 10% mniej złota',
      tn: { forge: 'Kowadło kości', lookout: 'Oko nekromanty', windmill: 'Wir kos', tavern: 'Kocioł zarazy' },
      mods: { gold: 0.9 }, hp: 0, soul: { n: 80, hc: 200 },
      leg: { n: 'Brama Umarłych', kind: 'poison', atk: 'necro', gate: true, range: 2.5, d: 'klątwa; polegli wstają jako kościani słudzy',
        info: 'Co 0,5 s klątwa rani wszystkich w strefie (co najmniej 3 uderzenia). Co 8. pokonany w strefie wstaje jako kościany sługa: idzie drogą pod prąd i uderza do 3 wrogów.',
        tick: 0.5, dmg: 140, shots: 3, all: true, every: 8, legion: 4, minion: 760, hits: 3, march: 5,
        m: [['legion', 'Legion', 'Sługa wstaje z co 4. pokonanego w strefie.'], ['knight', 'Kościany rycerz', 'Sługa bije 2 razy mocniej i uderza do 6 wrogów.']] } },
    { id: 'academy', n: 'Bastion Akademii', short: 'Akademia', col: '#a56bea', tw: ['archer', 'windmill', 'lookout', 'trebuchet'], trait: '3 punkty ulepszeń więcej, wieże 10% droższe',
      tn: { archer: 'Wieża kryształowych strzał', windmill: 'Astrolabium', lookout: 'Luneta astronoma', trebuchet: 'Katapulta meteorów' },
      mods: { cost: 1.1 }, hp: 0, extraPts: [3, 8, 13],
      leg: { n: 'Brama Portali', kind: 'bolt', atk: 'portal', gate: true, range: 2.5, d: 'portal cofa wroga, który zaszedł najdalej',
        info: 'Co 0,6 s magiczne pociski w strefie. Co 6 s portal cofa o 4 kratki wroga, który zaszedł najdalej (każdego tylko raz). Bossa nie przenosi, tylko mocno go rani.',
        tick: 0.6, dmg: 225, shots: 3, every: 6, back: 4, bossHit: 1000,
        m: [['twin', 'Podwójny portal', 'Portal cofa dwóch wrogów naraz.'], ['rift', 'Rozdarcie', 'Przeniesiony traci 20% maksymalnego życia (boss 5%).']] } },
    { id: 'pirates', n: 'Piracka Zatoka', short: 'Zatoka', col: '#2bb3c9', tw: ['bombard', 'archer', 'tavern', 'sawmill'], trait: 'po fali +10% niewydanego złota (do 60 zł), na start 50 zł mniej',
      tn: { bombard: 'Armata z rufy', archer: 'Bocianie gniazdo', tavern: 'Magazyn rumu', sawmill: 'Piła szkutnika' },
      mods: {}, hp: 0, loot: { part: 0.1, max: 60 }, startGold: -50,
      leg: { n: 'Brama Kotwiczna', kind: 'phys', atk: 'anchor', gate: true, range: 2.5, d: 'kotwica ściąga wrogów w grupę, potem salwa',
        info: 'Co 0,8 s strzały z armat w strefie. Co 5 s kotwica ściąga wrogów ze strefy pod łuk (każdego najwyżej 2 razy, bossów nie rusza) i trafia całą grupę salwa z wybuchem.',
        tick: 0.8, dmg: 450, shots: 3, every: 5, hold: 0.6, salvo: 1300,
        m: [['heavy', 'Ciężka kotwica', 'Przytrzymuje ściągniętych na 1,5 s (bossa na 0,5 s).'], ['broadside', 'Druga burta', 'Po salwie od razu leci druga.']] } },
    { id: 'forge', n: 'Twierdza-Kuźnia', short: 'Kuźnia', col: '#e8762c', tw: ['forge', 'bombard', 'sawmill', 'trebuchet'], trait: '+6 HP Bastionu i +10% obrażeń wież, wieże 15% droższe, na start +20 zł (w Hardcore boss leczy 3 HP)',
      tn: { forge: 'Parowy młot', bombard: 'Miedziany moździerz', sawmill: 'Zębata tarcza', trebuchet: 'Katapulta z kowadłem' },
      mods: { tdmg: 1.1, cost: 1.15 }, hp: 6, hcHeal: 1, startGold: 20,
      leg: { n: 'Brama Pieca', kind: 'fire', atk: 'furnace', gate: true, range: 2.5, d: 'roztopiony metal pali i topi pancerz',
        info: 'Pod łukiem leje się roztopiony metal: wrogowie płoną jeszcze przez 3 s, tracą odporność na obrażenia fizyczne, a ich tarcze topią się 2 razy szybciej. Z kotła lecą też bryły żużlu w całą strefę.',
        tick: 0.5, dmg: 25, shots: 2, lava: 60, burn: 0.35,
        m: [['river', 'Rzeka lawy', 'Lawa zalewa całą strefę bramy.'], ['hammer', 'Kowalski młot', 'Co 5 s ogłusza wrogów pod łukiem na 1 s (bossów na 0,4 s).']] } }
  ];
  /* Umiejętności zamków. Rodzaje: tw (aura na wieże), ew (aura na wrogów), kl (klątwa), at (atak), ob (obrona).
     Aury (tw, ew) działają stale; pozostałe włącza się przyciskiem i odnawiają się cd sekund. Zamek ma pulę 5, gracz najwyżej 3.
     aim: celowana (r = promień kręgu w kratkach, pick: jak celuje sama). Obrażenia umiejętności (dmg) rosną z falą (hpScale) i z obrażeniami
     zamku, omijają odporności, a bossowi na jedno trafienie zabierają najwyżej bossCap maks. HP.
     Frakcja bez wpisu nie ma jeszcze nowych umiejętności (w wersji testowej nie da się nią zagrać). */
  var SKILL_TYPES = {
    tw: { n: 'Aura na wieże', col: '#ffd23f' }, ew: { n: 'Aura na wrogów', col: '#4fb4ff' }, kl: { n: 'Klątwa', col: '#c479ff' },
    at: { n: 'Atak', col: '#ff7040' }, ob: { n: 'Obrona', col: '#3fe08c' }
  };
  var ABILITY_SLOTS = 3;
  var ABILITIES = {
    crown: [
      { id: 'chorazy', type: 'tw', n: 'Chorąży', ico: 'choragiew', d: 'Wieże obok innej wieży zadają +14% obrażeń, a samotne +5%.', near: 0.14, alone: 0.05 },
      { id: 'przytloczenie', type: 'ew', n: 'Przytłoczenie', ico: 'gwiazdy', d: 'Wróg trafiony przez 3 różne wieże staje na 0,5 s. Każdy tylko raz, boss na 0,2 s.', towers: 3, stun: 0.5, bossStun: 0.2 },
      { id: 'kajdany', type: 'kl', n: 'Kajdany zdrajców', ico: 'lancuch', cd: 24, d: '4 najsilniejszych zwykłych wrogów stoi 3 s w kajdanach. Dzielisz falę na dwie części, a wieże dalej mogą ich bić.', count: 4, time: 3 },
      { id: 'katapulty', type: 'at', n: 'Katapulty królewskie', ico: 'glaz', cd: 20, d: 'Wskazujesz miejsce: po 1 s spadają tam 3 głazy, każdy z osobnym wybuchem.',
        aim: { r: 1.2, pick: 'group' }, delay: 1.0, gap: 0.25, hit: 0.9, dmg: 55, bossCap: 0.025 },
      { id: 'bastion', type: 'ob', n: 'Niezłomne mury', ico: 'tarcza', cd: 40, d: 'Przez 8 s Bastion może stracić najwyżej 1 HP i nie może paść.', time: 8 }
    ],
    forge: [
      { id: 'przegrzanie', type: 'tw', n: 'Przegrzanie', ico: 'plomien', d: 'Wieże i brama zadają +35% obrażeń, ale co 12 s stygną przez 2 s i nie strzelają.', bonus: 0.35, every: 12, cool: 2 },
      { id: 'para', type: 'ew', n: 'Wybuchy pary', ico: 'para', d: 'Co 9 s spod drogi w 2 miejscach wystrzela para: rani i podrzuca wrogów.', every: 9, spots: 2, hit: 0.85, dmg: 22, bossCap: 0.015, stun: 0.6, bossStun: 0.2 },
      { id: 'goraczka', type: 'kl', n: 'Gorączka metalu', ico: 'iskry', cd: 26, d: 'Przez 8 s wrogowie trafieni wybuchem co sekundę sami iskrzą i ranią sąsiadów.', time: 8, lasts: 4, share: 0.25, hit: 1.1 },
      { id: 'kowadlo', type: 'at', n: 'Kowadło z nieba', ico: 'kowadlo', cd: 20, d: 'Wskazujesz miejsce: gigantyczne kowadło zadaje ogromne obrażenia na jednym polu. Dobre na bossa.',
        aim: { r: 0.6, pick: 'strong' }, delay: 0.7, hit: 0.6, dmg: 240, bossCap: 0.09, stun: 0.5 },
      { id: 'zawor', type: 'ob', n: 'Zawór pary', ico: 'zawor', cd: 30, d: '3 podmuchy co 2 s odrzucają wrogów przy Bastionie o 1,5 pola (bossa o 0,4).', puffs: 3, every: 2, reach: 4.5, push: 1.5, bossPush: 0.4 }
    ],
    forest: [
      { id: 'sploty', type: 'tw', n: 'Splecione korzenie', ico: 'sploty', d: 'Sąsiednie wieże dzielą zasięg. Strzał w pożyczonym zasięgu zadaje 60% obrażeń.', borrow: 0.6 },
      { id: 'mgla', type: 'ew', n: 'Mgła z bagien', ico: 'mgla', d: 'Im dłużej wróg idzie we mgle, tym jest wolniejszy, do 18% (boss o połowę mniej).', max: 0.18, ramp: 12 },
      { id: 'zarodniki', type: 'kl', n: 'Zarodniki', ico: 'zarodniki', cd: 22, d: '6 wrogów najbliżej Bastionu dostaje zarodniki. Po śmierci wyrasta z nich krzak, który rani przechodzących.',
        count: 6, time: 7, tick: 0.5, hit: 0.6, dmg: 9, bossCap: 0.004 },
      { id: 'pszczoly', type: 'at', n: 'Rój pszczół', ico: 'pszczola', cd: 20, d: 'Wskazujesz miejsce: rój krąży tam 5 s i leci za wrogiem, który próbuje uciec.',
        aim: { r: 1.1, pick: 'group' }, time: 5, tick: 0.5, hit: 1.1, speed: 2.4, dmg: 10, bossCap: 0.006 },
      { id: 'korzenie', type: 'ob', n: 'Korzenie', ico: 'korzenie', cd: 30, d: 'Wszyscy wrogowie w promieniu 4 pól od Bastionu stoją 2,5 s (boss 1,2 s).', reach: 4, time: 2.5, bossTime: 1.2 }
    ],
    guild: [
      { id: 'premia', type: 'tw', n: 'Premia dla załogi', ico: 'premia', d: 'Wieże i brama strzelają o 1% szybciej za każde 25 zł w skarbcu (do 50%).', per: 25, step: 0.01, max: 0.5 },
      { id: 'strajk', type: 'ew', n: 'Strajk', ico: 'strajk', d: 'Co 8 s najsilniejszy zwykły wróg staje na 2,5 s i nikt za nim nie może go wyminąć.', every: 8, time: 2.5 },
      { id: 'przekupstwo', type: 'kl', n: 'Przekupstwo', ico: 'przekupstwo', cd: 18, price: 40, d: 'Za 40 zł do 5 najsilniejszych zwykłych wrogów schodzi z drogi i znika, bez złota i punktów za nich.', count: 5 },
      { id: 'proch', type: 'at', n: 'Skrzynia z prochem', ico: 'proch', cd: 14, price: 30, d: 'Za 30 zł: wskazujesz miejsce, po 1,5 s następuje wielki wybuch (promień 1,6 pola).',
        aim: { r: 1.6, pick: 'group' }, delay: 1.5, hit: 1.6, dmg: 320, bossCap: 0.05 },
      { id: 'okup', type: 'ob', n: 'Okup', ico: 'okup', cd: 34, d: 'Przez 10 s Bastion zamiast HP płaci złotem: 20 zł za każde HP.', time: 10, rate: 20 }
    ],
    order: [
      { id: 'swiatlo', type: 'tw', n: 'Światło sprawiedliwości', ico: 'slonce', d: 'Wieże i brama zadają +15% obrażeń wrogom, którzy mają więcej niż 75% HP.', bonus: 0.15, over: 0.75 },
      { id: 'dzwon', type: 'ew', n: 'Dzwon', ico: 'dzwon', d: 'Co 18 s dzwon ogłusza wszystkich wrogów na 0,6 s.', every: 18, time: 0.6 },
      { id: 'pietno', type: 'kl', n: 'Piętno', ico: 'pietno', cd: 26, d: '6 wrogów najbliżej Bastionu dostaje piętno. Gdy któryś ginie, wybucha światłem raniącym pozostałych napiętnowanych.',
        count: 6, dmg: 40, bossCap: 0.02 },
      { id: 'slup', type: 'at', n: 'Słup światła', ico: 'slup', cd: 20, d: 'Wskazujesz miejsce: przez 3 s promień podąża za najsilniejszym wrogiem stamtąd.',
        aim: { r: 1.0, pick: 'strong' }, time: 3, tick: 0.25, hit: 0.55, dmg: 20, bossCap: 0.008 },
      { id: 'tarczawiary', type: 'ob', n: 'Tarcza wiary', ico: 'tarczawiary', cd: 40, d: 'Bastion dostaje osłonę, która do końca fali pochłania 4 obrażenia (w Hardcore 2).', absorb: 4, hcAbsorb: 2 }
    ],
    citadel: [
      { id: 'krew', type: 'tw', n: 'Czarna krew', ico: 'krew', d: 'Wieże i brama zadają +15% obrażeń, ale po każdej fali Bastion traci 1 HP (nigdy ostatniego). W Hardcore zamiast tego masz 15% mniej złota za pokonanych.', bonus: 0.15, hp: 1, hcGold: 0.15 },
      { id: 'rece', type: 'ew', n: 'Cmentarne ręce', ico: 'reka', d: 'Co 10 s z drogi wyrasta ręka i trzyma pierwszego wroga, który na nią trafi, przez 1,5 s.', every: 10, hold: 1.5, bossHold: 0.5 },
      { id: 'opetanie', type: 'kl', n: 'Opętanie', ico: 'oko', cd: 28, d: 'Najsilniejszy zwykły wróg przez 6 s walczy po Twojej stronie, a potem pada.', time: 6, tick: 0.6, hit: 0.9, share: 0.08, bossCap: 0.012 },
      { id: 'czaszka', type: 'at', n: 'Czaszka zagłady', ico: 'czaszka', cd: 24, d: 'Wskazujesz miejsce: czaszka wybucha. Jeśli kogoś zabije, spada jeszcze raz w następną grupę (do 3 razy).',
        aim: { r: 1.2, pick: 'group' }, delay: 1.0, again: 0.8, falls: 3, hit: 1.2, dmg: 60, bossCap: 0.035 },
      { id: 'krypta', type: 'ob', n: 'Krypta', ico: 'krypta', cd: 32, d: 'Przez 10 s pierwszych 3 zwykłych wrogów, którzy dojdą do Bastionu, pochłania krypta i nie tracisz HP.', time: 10, count: 3 }
    ],
    academy: [
      { id: 'echo', type: 'tw', n: 'Echo zaklęcia', ico: 'echo', d: 'Co szósty atak każdej wieży (i bramy) powtarza się po 1 s w tym samym miejscu.', every: 6, delay: 1 },
      { id: 'rezonans', type: 'ew', n: 'Magiczny rezonans', ico: 'rezonans', d: 'Trafienie wroga zadaje też 4% tych obrażeń maksymalnie 5 innym wrogom tego samego rodzaju.', share: 0.04, count: 5 },
      { id: 'niewazkosc', type: 'kl', n: 'Nieważkość', ico: 'piorko', cd: 24, d: '4 najsilniejszych zwykłych wrogów unosi się nad drogą na 3 s: nie idą, a wieże zadają im +30%.', count: 4, time: 3, bonus: 0.3 },
      { id: 'meteor', type: 'at', n: 'Meteor', ico: 'meteor', cd: 22, d: 'Wskazujesz miejsce: po 2 s spada meteor, potem krater przez 4 s spowalnia.',
        aim: { r: 1.4, pick: 'group' }, delay: 2.0, hit: 1.4, dmg: 105, bossCap: 0.05, crater: 4, slow: 0.35 },
      { id: 'portal', type: 'ob', n: 'Portal ratunkowy', ico: 'portal', cd: 36, d: 'Przez 6 s wrogowie dochodzący do Bastionu trafiają portalem na początek drogi (do 3; każdego tylko raz, bossów nie cofa).', time: 6, count: 3 }
    ],
    pirates: [
      { id: 'rum', type: 'tw', n: 'Beczka rumu', ico: 'rum', d: 'Wieże i brama strzelają o 20% szybciej, ale co dziesiąty strzał pudłuje.', haste: 0.2, miss: 10 },
      { id: 'skrzynie', type: 'ew', n: 'Zaminowane skrzynie', ico: 'skrzynia', d: 'Co 10 s na drodze pojawia się skrzynia. Zwykły wróg staje, żeby ją otworzyć, a po 1 s wybucha ona i rani wszystkich obok.',
        every: 10, open: 1, hit: 1.1, dmg: 45, bossCap: 0.02 },
      { id: 'siec', type: 'kl', n: 'Sieć', ico: 'siec', cd: 24, d: 'Sieć spada na największą grupę: przez 4 s stoją i dostają +25% obrażeń (boss 1,5 s).', hit: 1.2, time: 4, bossTime: 1.5, bonus: 0.25 },
      { id: 'salwa', type: 'at', n: 'Salwa z burty', ico: 'armata', cd: 20, d: 'Wskazujesz odcinek: 8 kul uderza po kolei, wybuch za wybuchem.',
        aim: { r: 1.8, pick: 'group' }, delay: 0.5, gap: 0.18, balls: 8, span: 3.5, hit: 0.75, dmg: 30, bossCap: 0.012 },
      { id: 'zaloga', type: 'ob', n: 'Załoga na murach', ico: 'butelka', cd: 28, d: 'Przez 8 s załoga rzuca butelki we wrogów w promieniu 2,5 pola od Bastionu. Co trzecia ogłusza.',
        time: 8, every: 0.5, reach: 2.5, hit: 0.6, dmg: 22, bossCap: 0.008, stun: 0.8, bossStun: 0.2 }
    ]
  };
  /* Pozostałe karty awansu zamku. once: raz w grze. need: karta pojawia się tylko, gdy ma sens. */
  var CASTLE_CARDS = [
    { id: 'dmg', ico: 'grot', n: 'Ostrzejsze strzały', d: 'Bastion zadaje +30% obrażeń.' },
    { id: 'heal', ico: 'serce', n: 'Murarze', d: 'Bastion odzyskuje 4 HP.', need: 'hurt' },
    { id: 'wall', ico: 'mur', n: 'Grubsze mury', d: '+3 do maksymalnego HP Bastionu.' },
    { id: 'gold', ico: 'zloto', n: 'Danina z wiosek', d: '+90 złota.' },
    { id: 'pt', ico: 'mlot', n: 'Mistrz rzemiosła', d: '+1 punkt ulepszeń.', once: true },
    { id: 'haste', ico: 'tempo', n: 'Musztra', d: 'Wieże i brama strzelają o 4% szybciej.', add: 0.04 },
    { id: 'tdmg', ico: 'miecze', n: 'Dobre groty', d: 'Wieże i brama zadają +5% obrażeń.', add: 0.05 },
    { id: 'range', ico: 'luneta', n: 'Lornety', d: 'Wieże mają +4% zasięgu.', add: 0.04 },
    { id: 'cdr', ico: 'zegar', n: 'Zegarmistrz', d: 'Umiejętności na przycisk odnawiają się o 10% szybciej.', add: 0.1, need: 'active' },
    { id: 'kgold', ico: 'sakiewka', n: 'Poborca', d: '+8% złota za pokonanych.', add: 0.08 },
    { id: 'xp', ico: 'ksiega', n: 'Doświadczony dowódca', d: '+15% doświadczenia Bastionu.', add: 0.15 },
    { id: 'cheap', ico: 'pila', n: 'Zniżka u cieśli', d: 'Zwykłe wieże kosztują o 6% mniej.', add: 0.06 }
  ];
  /* Odświeżanie kart awansu: darmowe na całą grę, potem za złoto (każde następne drożej). */
  var CARD_REROLL = { free: 3, hcFree: 1, cost: 60, step: 40 };
  /* Wersja testowa nowych umiejętności: nie wysyła wyników do publicznego rankingu (nowe zasady = nowy ranking później). */
  var TEST_BUILD = false;
  /* numer wersji: dołączany do zgłoszeń błędów; build.py wymaga, żeby --version był taki sam */
  var VERSION = '0.20';
  var LEGEND_COST = 600;

  /* Ścieżki: id, nazwa, kolor obramówki, rodzaj obrażeń, opis poziomu I, 6 kart (poziomy II i III), 2 mistrzostwa. */
  var PATHS = {
    steel: { n: 'Stal', col: '#ffffff', kind: 'phys', one: '+60% obrażeń fizycznych.',
      cards: [['pierce', 'Przebicie', 'Ignoruje pancerz Opancerzonych.'], ['crit', 'Celne oko', '25% szansy na cios ×2.'], ['speed', 'Sprawna załoga', '+35% tempa.'],
        ['range', 'Dalekie oko', '+25% zasięgu.'], ['heavy', 'Ciężka amunicja', '+45% obrażeń, ale -15% tempa.'], ['breaker', 'Łamacz tarcz', '+100% obrażeń w tarcze.']],
      m: [['execute', 'Kat', 'Dobija wrogów poniżej 15% HP (bossów poniżej 5%).'], ['ram', 'Taran', 'Co 4. atak zadaje ×2 i ogłusza na 0,6 s.']] },
    fire: { n: 'Ogień', col: '#ff6a2a', kind: 'fire', one: 'Obrażenia od ognia. Trafienie podpala: +60% przez 3 s.',
      cards: [['long', 'Długi żar', 'Palenie 5 s i 90% obrażeń trafienia.'], ['ground', 'Płonąca ziemia', 'Zostawia ogień na drodze na 2 s.'], ['sparks', 'Iskry', 'Płonący przy śmierci podpala 2 sąsiadów.'],
        ['heart', 'Gorące serce', '+25% obrażeń ognia.'], ['fast', 'Szybki zapłon', 'Palenie działa 2 razy szybciej.'], ['melt', 'Topienie pancerza', 'Płonący tracą odporność na obrażenia fizyczne.']],
      m: [['stack', 'Pożoga', 'Podpalenia sumują się do 3 razy.'], ['ash', 'Wybuch popiołu', 'Płonący wybucha przy śmierci za 100% ataku wieży.']] },
    frost: { n: 'Mróz', col: '#5ec8ff', kind: 'frost', one: 'Obrażenia od mrozu +20%. Spowolnienie 25% na 1,5 s.',
      cards: [['deep', 'Głęboki chłód', 'Spowolnienie 35% na 2,5 s.'], ['patch', 'Szron', 'Zostawia lodową plamę na drodze na 1,5 s.'], ['brittle', 'Kruchy cel', '+25% obrażeń tej wieży w spowolnionych.'],
        ['hunter', 'Zimna precyzja', '+30% obrażeń w Szybkich.'], ['aura', 'Mroźna aura', 'Wrogowie w zasięgu są stale o 10% wolniejsi.'], ['shards', 'Odłamki', 'Zabity spowolniony rani sąsiadów za 60% ataku.']],
      m: [['freeze', 'Zamrożenie', 'Co 5 s zatrzymuje trafionych na 1 s (bossów na 0,4 s).'], ['crack', 'Pękający lód', 'Spowolnieni dostają +25% obrażeń od wszystkich wież.']] },
    bolt: { n: 'Piorun', col: '#ffe23f', kind: 'bolt', one: 'Obrażenia od piorunów +20%. Przeskok na 1 wroga (60%).',
      cards: [['chain', 'Dłuższy łańcuch', '+1 przeskok.'], ['overload', 'Przeciążenie', '+100% obrażeń w tarcze.'], ['shock', 'Porażenie', '10% szansy na ogłuszenie 0,4 s.'],
        ['volt', 'Wysokie napięcie', 'Przeskoki zadają 85%.'], ['giant', 'Łowca olbrzymów', '+30% obrażeń w bossów.'], ['charge', 'Ładunek', 'Co 5. atak zadaje ×2 i ma 2 dodatkowe przeskoki.']],
      m: [['storm', 'Burza', 'Co 8 s uderza wszystkich w zasięgu za 200%.'], ['conduct', 'Przewodnik', 'Sąsiednie wieże dostają przeskok za 30%.']] },
    poison: { n: 'Trucizna', col: '#7be03a', kind: 'poison', one: 'Obrażenia od trucizny, +40% przez 4 s. Cel traci połowę odporności.',
      cards: [['acid', 'Żrący kwas', 'Cel traci wszystkie odporności.'], ['cloud', 'Toksyczna chmura', 'Zostawia zatrutą plamę na drodze na 2 s.'], ['giant', 'Jad na olbrzymy', '+1% maks. HP na sekundę (bossowie 0,3%).'],
        ['long', 'Długi jad', 'Trucizna trwa 7 s.'], ['weaken', 'Osłabienie', 'Zatruci są o 10% wolniejsi.'], ['strong', 'Stężony jad', '+50% obrażeń trucizny w czasie.']],
      m: [['plague', 'Zaraza', 'Zatruty przy śmierci zatruwa 3 wrogów.'], ['rot', 'Rozkład', 'Zatruci dostają +20% obrażeń od wszystkich wież.']] }
  };
  var PATH_IDS = ['steel', 'fire', 'frost', 'bolt', 'poison'];
  /* mnożnik obrażeń za sam poziom ulepszenia (oprócz kart) */
  var LEVEL_DMG = [1, 1, 1.15, 1.3, 1.55];

  /* Klasy wrogów (wspólne dla frakcji). res: procent otrzymywanych obrażeń. */
  var UNITS = [
    { cls: 'grunt', pts: 10, hp: 100, spd: 0.85, gold: 7, xp: 5, dmg: 1, r: 0.28 },
    { cls: 'runner', pts: 12, hp: 62, spd: 1.45, gold: 6, xp: 5, dmg: 1, r: 0.26, res: { frost: 1.3 }, splashRes: 0.7 },
    { cls: 'brute', pts: 30, hp: 330, spd: 0.6, gold: 18, xp: 12, dmg: 2, r: 0.34, res: { phys: 0.6, poison: 1.3 } },
    { cls: 'swarm', pts: 4, hp: 34, spd: 1.15, gold: 3, xp: 2, dmg: 1, r: 0.2, res: { fire: 1.3, poison: 0.7 } },
    { cls: 'shield', pts: 18, hp: 190, spd: 0.72, gold: 12, xp: 8, dmg: 1, r: 0.3, res: { fire: 0.7, bolt: 1.3 }, shield: 0.35 }
  ];
  /* Bossowie w kolejności fal 5, 10, 15, 20. si = numer obrazka. */
  var BOSSES = [
    { si: 5, pts: 500, mech: 'slow', hp: 1500, spd: 0.46, gold: 70, xp: 60, dmg: 6, r: 0.5, res: { poison: 1.3 }, d: 'Spowalnia wieże w pobliżu. Słaby na truciznę.' },
    { si: 6, pts: 500, mech: 'dodge', hp: 2500, spd: 0.8, gold: 70, xp: 70, dmg: 6, r: 0.42, d: 'Unika strzał (45%). Spowolniony unika rzadziej, piorunów nie unika.' },
    { si: 7, pts: 500, mech: 'summon', hp: 6500, spd: 0.46, gold: 80, xp: 90, dmg: 8, r: 0.5, d: 'Co 4 s przywołuje rój.' },
    { si: 8, pts: 1000, mech: 'revive', hp: 11000, spd: 0.42, gold: 100, xp: 120, dmg: 12, r: 0.55, d: 'Raz wstaje z połową HP. Jeśli płonie, tylko z 25%.' }
  ];
  var ENEMY_FACTIONS = [
    { id: 'aliens', map: 'mars', n: 'Kosmici', mech: '', hp: 1.0, d: 'Bez dodatkowej mechaniki.',
      names: ['Zielonek', 'Spodek', 'Pancernik', 'Rój', 'Tarczownik', 'Al Husain Wisimulaha', 'Skurvvinox', 'Matka Roju', 'Bóg Kosmitów'] },
    { id: 'night', map: 'night', n: 'Dzieci Nocy', mech: 'heal', hp: 0.73, d: 'Opancerzony leczy wrogów wokół siebie.',
      names: ['Opętany', 'Wilkołak', 'Nekromanta', 'Kościany sługa', 'Czarny rycerz', 'Zszyty Kolos', 'Hrabia', 'Pani Cieni', 'Pan Nekropolii'] },
    { id: 'horde', map: 'meadow', n: 'Dzika Horda', mech: 'rage', hp: 0.87, d: 'Poniżej połowy HP biegną 40% szybciej.',
      names: ['Jaskiniowiec', 'Ork łupieżca', 'Ork osiłek', 'Ptasi zbój', 'Dziki tarczownik', 'Lodowy Kolos', 'Zbieracz Łupów', 'Szaman Hordy', 'Wódz Hordy'] },
    { id: 'machines', map: 'city', n: 'Bunt Maszyn', mech: 'shield', hp: 0.86, d: 'Każdy ma dodatkową tarczę równą 20% HP.',
      names: ['Robot roboczy', 'Robot kurier', 'Kloc', 'Śrubka', 'Strażnik z rdzy', 'Mech Zagłady', 'Prototyp X', 'Kuźnik', 'Pierwsza Maszyna'] },
    { id: 'circus', map: 'circus', n: 'Cyrk Potworów', mech: 'split', hp: 0.9, d: 'Opancerzony rozpada się na 3 małe.',
      names: ['Klaun', 'Dinuś', 'Przebieraniec', 'Mały klaun', 'Zepsuta maskotka', 'Wielki Klaun', 'Dino-Gwiazda', 'Dyrektor Cyrku', 'Zepsuty Miś'] },
    /* Nowe frakcje (2026-11-29): każda ma własną cechę; liczby cechy w t, logika w game.js (sekcja „cechy nowych frakcji”). */
    { id: 'pumpkin', map: 'pumpkin', n: 'Dyniogłowi', mech: 'bomb', hp: 0.965, t: { fuse: 1.2, roll: 1.3, range: 1.7, stun: 1.4, immune: 3 },
      d: 'Pokonana dynia toczy się dalej, wybucha i ogłusza wieżę. Płonący wrogowie nie zostawiają dyni.',
      names: ['Dyniak', 'Strach na wróble', 'Dyniowy parobek', 'Dynik', 'Grabarz', 'Dyniowy pająk', 'Dyniowy upiór', 'Furmanka dyń', 'Król Dyń'] },
    { id: 'screens', map: 'screens', n: 'Ekranogłowi', mech: 'jam', hp: 0.975, t: { r: 1.5, cut: 0.2, short: 4 },
      d: 'Opancerzeni i Tarczownicy skracają zasięg wież obok. Trafienie piorunem robi zwarcie.',
      names: ['Widz', 'Kurier sygnału', 'Blaszany odbiornik', 'Myszka', 'Klawiaturnik', 'Zawieszony komputer', 'Latający ekran', 'Wieża monitorów', 'Pan Automat'] },
    { id: 'moro', map: 'moro', n: 'Kompania Moro', mech: 'wall', hp: 0.995, t: { time: 3, reach: 1.7, cut: 0.4, max: 5 },
      d: 'Poległy ciężki piechur lub tarczownik zostaje jako osłona i zasłania idących za nim przed strzałami. Obrażenia obszarowe ją omijają.',
      names: ['Szeregowy', 'Owczarek', 'Ciężki piechur', 'Jamnik', 'Tarczownik', 'BAMBO', 'RUDY 102', 'SEBEK', 'mefeDRON'] },
    { id: 'kitchen', map: 'kitchen', n: 'Wściekła kuchnia', mech: 'combo', hp: 0.74, hcHp: 1.05, t: { span: 1.8, hold: 1.2, every: 4, keep: 1 },
      d: 'Trzej wrogowie idący razem łączą się w duży Zestaw. Spowolnieni się nie łączą.',
      names: ['Burger rozbójnik', 'Lodowy sprinter', 'Gar gulaszu', 'Pomidorek', 'Keczup z pizzą', 'Lodomat', 'Latająca pizza', 'Piekielna kuchenka', 'Lodówka pożeraczka'] },
    { id: 'winter', map: 'winter', n: 'Zimowa zemsta', mech: 'cold', hp: 1.035, t: { haste: 0.15, fire: 1.3 },
      d: 'Mróz ich przyspiesza, zamiast spowalniać. Ogień zadaje im więcej.',
      names: ['Zły bałwan', 'Pierniczek', 'Paczka niespodzianka', 'Śnieżka', 'Elf z ciastkiem', 'Król śniegu', 'Rozpędzone sanie', 'Ekspres prezentów', 'Wściekła choinka'] },
    { id: 'wildwood', map: 'wildwood', n: 'Gniew lasu', mech: 'root', hp: 1.045, t: { first: 3, every: 8, time: 2, armor: 0.5 },
      d: 'Opancerzeni i Tarczownicy wrastają w drogę, twardnieją i ściągają strzały. Płonący nie mogą.',
      names: ['Krzakor', 'Suchodrzew', 'Kamienny strażnik', 'Kiełek', 'Pniak tarczownik', 'Bagienna wierzba', 'Leśny rogacz', 'Stara karpa', 'Pradawny dąb'] },
    { id: 'zoo', map: 'zoo', n: 'Ucieczka z zoo', mech: 'ghost', hp: 0.855, t: { range: 2.2, share: 0.25, max: 2 },
      d: 'Pokonane zwierzę przekazuje swoją siłę sąsiadowi i dodaje mu HP. Warto trafiać wielu naraz.',
      names: ['Szympans', 'Tygrys', 'Żyrafa', 'Surykatka', 'Żółw', 'Hipcio Błotniak', 'Kangur Bokser', 'Panda Strażniczka', 'Król Krab'] },
    { id: 'coven', map: 'coven', n: 'Sabat czarownic', mech: 'frog', hp: 0.825, t: { first: 3, every: 7, range: 2.6, time: 2.5, immune: 4 },
      d: 'Żywy kocioł zamienia pobliską wieżę w żabę. Ogłuszony nie czaruje.',
      names: ['Czarownica', 'Kronikarka', 'Żywy kocioł', 'Żabka', 'Strażnik runy', 'Ropucha w kapeluszu', 'Wiedźma na miotle', 'Chata na kurzej łapce', 'Arcywiedźma'] },
    { id: 'shadow', map: 'dungeon', n: 'Klan cienia', mech: 'smoke', hp: 0.99, t: { at: 0.65, r: 1.2, time: 2.8 },
      d: 'Ranni osiłkowie i strażnicy rzucają dym, w który wieże nie celują. Obszarówki i brama trafiają.',
      names: ['Zakapturzony', 'Ninja', 'Dymny zbój', 'Nietoperz', 'Kolczasty strażnik', 'Pająk cienia', 'Czarny kruk', 'Maska demona', 'Mistrz klanu'] },
    { id: 'crusade', map: 'crusade', n: 'Święta krucjata', mech: 'bless', hp: 0.985, t: { first: 2, every: 6, range: 1.6, time: 1.3 },
      d: 'Kapłan daje sąsiadowi chwilę nietykalności. Ogłuszony nie błogosławi.',
      names: ['Rycerz', 'Kapłan', 'Paladyn', 'Skrzydlata iskra', 'Pawężnik', 'Wielki dzwon', 'Skrzydlaty rycerz', 'Wóz chorążych', 'Złoty Kolos'] }
  ];

  /* Mapy: każda frakcja wrogów ma swoją (pole map w ENEMY_FACTIONS, wybór użytkownika 2026-11-29). Na polach planszy są tylko
     budowle i pola specjalne; ozdoby d_<id>_0..4 stoją poza planszą. obst: grafika i nazwa przeszkody na tej mapie.
     dk: największa skala ozdób (stare ozdoby w skali gry, nowe mogą być trochę większe). */
  var THEMES = [
    { id: 'meadow', n: 'Królewska łąka', ground: ['#79a843', '#81b04a'], road: '#c39b66', edge: '#8a6a3c', dk: 0.66, obst: { spr: 'o2_meadow', n: 'Kupa głazów' } },
    { id: 'dungeon', n: 'Lochy', ground: ['#4a5166', '#515870'], road: '#8a7358', edge: '#d9a45a', dk: 0.66, obst: { spr: 'o2_dungeon', n: 'Obsydianowe jajo' } },
    { id: 'mars', n: 'Obca planeta', ground: ['#9c5f4a', '#a46651'], road: '#59606e', edge: '#39d5e8', dk: 0.66, obst: { spr: 'o2_mars', n: 'Obca roślina' } },
    { id: 'night', n: 'Noc grozy', ground: ['#2f3a44', '#35414b'], road: '#8a735a', edge: '#c9a06a', dark: true, dk: 0.66, obst: { spr: 'o2_night', n: 'Krzywy nagrobek' } },
    { id: 'winter', n: 'Zimowa kraina', ground: ['#bccde0', '#c7d7e7'], road: '#8398ae', edge: '#eef6ff', dk: 0.66, obst: { spr: 'o2_winter', n: 'Lodowy łuk' } },
    { id: 'city', n: 'Metropolia', ground: ['#959ca4', '#9da4ac'], road: '#454b56', edge: '#d9dde2', dashes: true, dk: 0.66, obst: { spr: 'o2_city', n: 'Zardzewiałe zębatki' } },
    { id: 'pumpkin', n: 'Dyniowe pola', ground: ['#6e4f2c', '#775634'], road: '#cfa868', edge: '#4a3017', dk: 1, obst: { spr: 'o2_pumpkin', n: 'Strach w dyniach' } },
    { id: 'kitchen', n: 'Wielka kuchnia', ground: ['#e8dcc4', '#dfd2b8'], road: '#a87844', edge: '#7a5530', dk: 1, obst: { spr: 'o2_kitchen', n: 'Beczki' } },
    { id: 'wildwood', n: 'Stary bór', ground: ['#3f6b2e', '#466f33'], road: '#7a5f3e', edge: '#2f2718', dk: 1, obst: { spr: 'o2_wildwood', n: 'Stary pień' } },
    { id: 'screens', n: 'Serwerownia', ground: ['#232b3d', '#283144'], road: '#4d5a73', edge: '#6fe8ff', dk: 1, obst: { spr: 'o2_screens', n: 'Stos monitorów' } },
    { id: 'moro', n: 'Poligon', ground: ['#ceb581', '#d6bf8a'], road: '#d9c394', edge: '#6a5434', dk: 0.66, obst: { spr: 'o2_moro', n: 'Jeże przeciwczołgowe' } },
    { id: 'zoo', n: 'Park zoo', ground: ['#8cc951', '#94d058'], road: '#b68b64', edge: '#4e3820', dk: 0.66, obst: { spr: 'o2_zoo', n: 'Skrzynie z sianem' } },
    { id: 'coven', n: 'Mokradła', ground: ['#33354d', '#393b55'], road: '#6f5e77', edge: '#8dff6a', dk: 1, obst: { spr: 'o2_coven', n: 'Kocioł sabatu' } },
    { id: 'crusade', n: 'Katedralne wzgórze', ground: ['#8aa055', '#92a85c'], road: '#ddd3b8', edge: '#8a7a56', dk: 1, obst: { spr: 'o2_crusade', n: 'Stary dąb' } },
    { id: 'circus', n: 'Wesołe miasteczko', ground: ['#2e2a4a', '#343052'], road: '#a8497a', edge: '#ffd23f', dk: 1, obst: { spr: 'o2_circus', n: 'Działo cyrkowe' } }
  ];

  var FIELDS = {
    hill: { n: 'Wzgórze', d: '+20% zasięgu', mult: 1.2, col: '#4fa8ff', ico: '▲', long: 'Wieża postawiona na wzgórzu ma o 20% większy zasięg.' },
    power: { n: 'Pole mocy', d: '+15% tempa', mult: 1.15, col: '#ff4a3d', ico: '✦', long: 'Wieża na polu mocy strzela o 15% szybciej.' },
    gold: { n: 'Złoże', d: '+8 zł po każdej fali', col: '#ffc21a', ico: '◆', long: 'Wieża na złożu daje +8 zł po każdej fali.' },
    /* obstacle: pole przeszkody (nie można na nim budować). Nazwa i grafika zależą od mapy (obst w THEMES); id „rock” zostaje,
       bo jest w zapisach gry. Inny rodzaj przeszkody dodaje się tutaj z tym samym znacznikiem, potem trzeba go narysować
       (ui.js: buildGround i draw) i dopisać do losowania (genFields w game.js). */
    rock: { n: 'Przeszkoda', d: 'nie można tu budować', obstacle: true, col: '#8c9ba7', ico: '', long: 'Na przeszkodzie nie można budować.' }
  };

  /* Premie za połączenie ścieżki wieży z polem specjalnym (zatwierdzone 2026-12-01, liczby = pełna siła przy poziomie 4;
     każdy poziom wieży = jeden kryształ = 1/4 siły). Klucze pól: r = wzgórze (zasięg), t = pole mocy (tempo), g = złoże (złoto).
     Dochodzą do zwykłej premii pola. Brama ich nie ma. Opis w grze: n + txt, gdzie {a} i {b} to a i b pomnożone przez siłę. */
  var COMBO = {
    steel: {
      r: { n: 'Snajper', max: 0.30, txt: 'do +{a}% obrażeń im dalej cel', a: 30 },
      t: { n: 'Rozpęd', step: 0.04, max: 0.20, txt: '+{a}% za kolejny cios w ten sam cel, najwyżej +{b}%', a: 4, b: 20 },
      g: { n: 'Łupy', gold: 1, cap: 12, txt: '+{a} zł za dobitego wroga, najwyżej {b} zł na falę', a: 1, b: 12 }
    },
    fire: {
      r: { n: 'Ogień z góry', first: 0.6, txt: 'pierwsze podpalenie wroga pali o {a}% mocniej', a: 60 },
      t: { n: 'Miech', step: 0.10, max: 0.40, txt: '+{a}% palenia za kolejne trafienie, najwyżej +{b}%', a: 10, b: 40 },
      g: { n: 'Wytop', gold: 3, cap: 18, txt: '+{a} zł za płonącego opancerzonego lub tarczownika, najwyżej {b} zł na falę', a: 3, b: 18 }
    },
    frost: {
      r: { n: 'Długa zima', dur: 0.5, txt: 'spowolnienie trwa o {a}% dłużej', a: 50 },
      t: { n: 'Zamieć', step: 0.05, max: 0.20, cap: 0.55, txt: '+{a} pkt spowolnienia za kolejne trafienie, najwyżej +{b} pkt (łącznie do 55%)', a: 5, b: 20 },
      g: { n: 'Lodowy skarbiec', gold: 10, txt: '+{a} zł po fali bez utraty HP', a: 10 }
    },
    bolt: {
      r: { n: 'Długi łuk', jump: 0.5, txt: 'przeskok sięga o {a}% dalej', a: 50 },
      t: { n: 'Podwójny błysk', chance: 0.20, part: 0.6, txt: '{a}% szans na drugi błysk za 60% obrażeń', a: 20 },
      g: { n: 'Złota iskra', gold: 30, txt: '+{a} zł za bossa trafionego tą wieżą, gdy zginie', a: 30 }
    },
    poison: {
      r: { n: 'Opary', share: 0.4, range: 1, txt: 'zatruwa też najbliższego wroga na {a}% siły', a: 40 },
      t: { n: 'Dawka', step: 0.05, max: 0.25, txt: '+{a}% trucizny za kolejne trafienie, najwyżej +{b}%', a: 5, b: 25 },
      g: { n: 'Alchemia', every: 10, gold: 4, cap: 12, txt: 'co 10. pokonany zatruty wróg +{a} zł, najwyżej {b} zł na falę', a: 4, b: 12 }
    }
  };

  var DIFF = {
    easy: { n: 'Łatwy', hp: 1.25, gold: 360 },
    normal: { n: 'Normalny', hp: 1.75, gold: 330 },
    hard: { n: 'Trudny', hp: 2.32, gold: 320 },
    hardcore: { n: 'Hardcore', hp: 1.85, gold: 330, hc: true }
  };
  /* Wzmocnienia wrogów w Hardcore (zamek zaczyna z 1 HP; +2 HP po pokonaniu bossa). */
  var HARDCORE = {
    units: { grunt: { hp: 1.15 }, runner: { spd: 1.15 }, brute: { res: { phys: 0.5 } }, swarm: { res: { poison: 0.5 } }, shield: { shield: 0.5 } },
    bossHp: 1.15, bossResist: 0.65, bossHeal: 2,
    kinds: ['phys', 'fire', 'frost', 'bolt', 'poison'], kindName: { phys: 'Stal', fire: 'Ogień', frost: 'Mróz', bolt: 'Piorun', poison: 'Trucizna' }
  };
  /* Punkty poza zabójstwami, po każdej odpartej fali: hp za każde HP zamku, time za każdą sekundę przed limitem fali.
     Limit = czas wypuszczania wrogów + przejście całej drogi w tempie pace (kratki na sekundę), więc zależy od fali i mapy.
     gold / goldHc: część złota posiadanego po nagrodzie za falę (rate) i najwięcej punktów za jedną falę (max, 0 = bez limitu). */
  var SCORE = { hp: 10, time: 5, pace: 0.6, gold: { rate: 0.05, max: 100 }, goldHc: { rate: 0.5, max: 0 } };
  /* Odblokowywanie zamków za punkty rankingowe (decyzje użytkownika 2026-11-29). Mnożnik działa tylko na licznik nagród,
     ranking się nie zmienia. total: po kolei, za sumę ze wszystkich skończonych gier (także przegranych; przerwane się nie liczą).
     single: osobno od tamtych, za wynik z jednej gry po mnożniku i tylko na podanych poziomach. Start: te cztery są zamknięte. */
  var UNLOCK = {
    mult: { easy: 0.5, normal: 1, hard: 2, hardcore: 3 },
    total: [{ castle: 'academy', at: 50000 }, { castle: 'citadel', at: 200000 }, { castle: 'forge', at: 500000 }],
    single: { castle: 'order', at: 28000, diffs: ['hard', 'hardcore'] }
  };
  var WAVES = 20;
  /* Liczebność fal (prośba użytkownika 2026-12-02: fale 2 razy liczniejsze). n = ile razy więcej zwykłych wrogów niż w podstawowym
     przepisie fali (bossów nie dotyczy), gap = mnożnik odstępów między nimi, hp = mnożnik HP jednego wroga. Złoto, punkty i doświadczenie
     za sztukę dzielą się przez n, więc suma za falę zostaje taka sama. Liczniki „co n pokonanych” (dusze Cytadeli 80/200, Brama Umarłych
     co 8. i co 4. z Legionem, premie Łupy 1 zł, Wytop 3 zł, Alchemia co 10.) są już przeliczone w danych na fale 2 razy liczniejsze. */
  var CROWD = { n: 2, gap: 0.6, hp: 0.67 };
  /* odblokowania: numer fali, przed którą budujesz */
  function typesAt(w) { return w >= 15 ? 5 : w >= 6 ? 4 : w >= 3 ? 3 : 2; }
  function slotsAt(w) { return w >= 15 ? 7 : w >= 10 ? 6 : w >= 6 ? 5 : w >= 3 ? 4 : 3; } /* zwykłe wieże; od fali 15 dochodzi osobne miejsce legendy */

  return { TOWERS: TOWERS, FACTIONS: FACTIONS, SKILL_TYPES: SKILL_TYPES, ABILITIES: ABILITIES, ABILITY_SLOTS: ABILITY_SLOTS, CASTLE_CARDS: CASTLE_CARDS, CARD_REROLL: CARD_REROLL, TEST_BUILD: TEST_BUILD, VERSION: VERSION, LEGEND_COST: LEGEND_COST, PATHS: PATHS, PATH_IDS: PATH_IDS, LEVEL_DMG: LEVEL_DMG, UNITS: UNITS, BOSSES: BOSSES,
    ENEMY_FACTIONS: ENEMY_FACTIONS, HARDCORE: HARDCORE, SCORE: SCORE, THEMES: THEMES, UNLOCK: UNLOCK, FIELDS: FIELDS, COMBO: COMBO, DIFF: DIFF, WAVES: WAVES, CROWD: CROWD, typesAt: typesAt, slotsAt: slotsAt };
})();
if (typeof module !== 'undefined') module.exports = DATA;
