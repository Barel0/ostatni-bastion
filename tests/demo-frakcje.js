// Sprawdza, czy cechy frakcji i działanie nowych bram zgadzają się z opisami.
// Użycie: node tests/demo-frakcje.js   (musi dać "błędów: 0")
const path = require('path');
const DATA = require(path.join('..', 'demo', 'data.js'));
const GAME = require(path.join('..', 'demo', 'game.js'));
let errors = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { errors++; console.log('BŁĄD:', m); } };
const F = id => DATA.FACTIONS.find(f => f.id === id);
const S = () => GAME.S;
const start = (faction, diff) => GAME.newGame({ faction, diff: diff || 'normal', seed: 5, enemy: 'aliens', theme: 'mars' });
const run = sec => { for (let i = 0; i < sec * 30; i++) GAME.update(1 / 30); };

// ---------- dane ----------
ok(DATA.FACTIONS.length === 8, '8 frakcji');
const uses = {};
for (const f of DATA.FACTIONS) {
  ok(f.tw.length === 4 && new Set(f.tw).size === 4, f.id + ': 4 różne wieże');
  ok(f.tw.every(t => DATA.TOWERS[t] && f.tn[t]), f.id + ': każda wieża ma rodzaj i nazwę');
  ok(!!f.short && f.leg.m.length === 2, f.id + ': skrót i 2 mistrzostwa');
  f.tw.forEach(t => uses[t] = (uses[t] || 0) + 1);
}
ok(Object.keys(DATA.TOWERS).every(t => uses[t] === 4), 'każdy rodzaj wieży ma dokładnie 4 frakcje: ' + JSON.stringify(uses));
ok(new Set(DATA.FACTIONS.map(f => f.tw.slice().sort().join())).size === 8, 'każdy zestaw wież inny');
const names = DATA.FACTIONS.flatMap(f => f.tw.map(t => f.tn[t]));
ok(new Set(names).size === 32, '32 różne nazwy wież');

// ---------- Hardcore: odporność bossa nigdy nie trafia w jego słabość ----------
{
  const weakOf = i => Object.keys(DATA.BOSSES[i].res || {}).filter(k => DATA.BOSSES[i].res[k] > 1);
  ok(weakOf(0).join() === 'poison', 'pierwszy boss jest słaby na truciznę: ' + weakOf(0));
  const seen = [{}, {}, {}, {}]; let clash = 0;
  for (let seed = 1; seed <= 400; seed++) {
    GAME.newGame({ faction: 'crown', diff: 'hardcore', seed, enemy: 'aliens', theme: 'mars' });
    for (let i = 0; i < 4; i++) {
      S().wave = i * 5;                                    // następny boss to fala (i + 1) * 5
      const b = GAME.nextBoss(), kind = Object.keys(DATA.HARDCORE.kindName).find(k => DATA.HARDCORE.kindName[k] === b.resist);
      ok(b.wave === (i + 1) * 5 && !!kind, 'boss fali ' + (i + 1) * 5 + ' ma odporność: ' + b.wave + ' ' + b.resist);
      seen[i][kind] = 1;
      if (weakOf(i).includes(kind)) clash++;
    }
  }
  ok(clash === 0, 'odporność nigdy na żywioł słabości: kolizji ' + clash);
  ok(Object.keys(seen[0]).length === 4 && !seen[0].poison, 'pierwszy boss losuje z 4 pozostałych: ' + Object.keys(seen[0]));
  ok(Object.keys(seen[1]).length === 5, 'boss bez słabości losuje z 5: ' + Object.keys(seen[1]));
  GAME.newGame({ faction: 'crown', diff: 'normal', seed: 5, enemy: 'aliens', theme: 'mars' });
  ok(GAME.nextBoss().resist === null, 'poza Hardcore boss nie ma odporności');
}

// ---------- cechy ----------
start('pirates'); ok(S().gold === DATA.DIFF.normal.gold - 50, 'Zatoka: 50 zł mniej na start, jest ' + S().gold);
start('forge'); ok(S().gold === DATA.DIFF.normal.gold + 20 && S().hpMax === 26, 'Kuźnia: +20 zł i +6 HP');
start('guild'); ok(S().hpMax === 20, 'Gildia: bez kary HP'); ok(F('guild').skcd === 1.25, 'Gildia: umiejętności o 25% wolniej');
start('crown'); ok(GAME.skillCd('katapulty') === 20, 'Korona: zwykły czas umiejętności');
start('academy'); ok(GAME.cost('archer') === Math.round(DATA.TOWERS.archer.cost * 1.1), 'Akademia: wieże 10% droższe');
ok(GAME.towerName('archer') === 'Wieża kryształowych strzał' && GAME.towerName('legend') === 'Brama Portali', 'nazwy wież frakcji');

// punkty ulepszeń i łupy po fali: fala bez wrogów kończy się od razu
function emptyWave(id, waveBefore, gold) {
  start(id); S().wave = waveBefore; GAME.startWave(); S().spawnQ = []; S().enemies = []; S().gold = gold; S().points = 0;
  GAME.update(1 / 30);
  return { pts: S().points, gold: S().gold - gold };
}
ok(emptyWave('academy', 2, 0).pts === 2 && emptyWave('crown', 2, 0).pts === 1, 'Akademia: dodatkowy punkt po fali 3');
let total = { academy: 0, crown: 0 };
for (const id in total) for (let w = 0; w < 19; w++) total[id] += emptyWave(id, w, 0).pts;
ok(total.academy === total.crown + 3, 'Akademia: o 3 punkty więcej w grze: ' + JSON.stringify(total));
const base = emptyWave('crown', 4, 400).gold;
ok(emptyWave('pirates', 4, 400).gold === base + 40, 'Łupy: +10% z 400 zł');
ok(emptyWave('pirates', 4, 5000).gold === base + 60, 'Łupy: najwyżej 60 zł');

// dusze i leczenie za bossa
function kill(extra) {
  const e = Object.assign({ eid: 1e6 + Math.random(), cls: 'grunt', boss: null, d: 5, x: 5, y: 5, r: 0.2, hp: 0.001, max: 1, spd: 0, gold: 0, pts: 0, xp: 0, dmg: 0, res: null, sh: 0, burn: [], poisonT: 0, slowT: 0, stunT: 0, crackT: 0, rotT: 0, weakT: 0, boomT: 0, moltenT: 0, pulls: 0, warped: false, inv: 0, flash: 0, acc: 0, numT: 0, walk: 0, dead: false, mark: 0, dir: 'r' }, extra || {});
  S().enemies.push(e);
  return e;
}
function killByCastle(n, extra) {
  S().phase = 'wave'; S().spawnQ = [{ ui: 0, gap: 999 }]; S().spawnT = 999;
  for (let i = 0; i < n; i++) {
    const c = S().castle, e = kill(Object.assign({ x: c.x, y: c.y, d: S().road.len - 1 }, extra));
    c.atk = 0; GAME.update(1e-6);                       // zamek strzela do najbliższego
    ok(e.dead, 'wróg ginie od strzału zamku');
  }
}
start('citadel'); S().wave = 1; S().hp = 10; killByCastle(79); ok(S().hp === 10, 'dusze: po 79 jeszcze nic'); killByCastle(1); ok(S().hp === 11, 'dusze: 80. pokonany daje +1 HP, jest ' + S().hp);
start('citadel', 'hardcore'); S().wave = 1; S().hp = 1; killByCastle(199); ok(S().hp === 1, 'Hardcore: po 199 nic'); killByCastle(1); ok(S().hp === 2, 'Hardcore: 200. daje +1 HP');
for (const [id, want] of [['crown', 4], ['forge', 4], ['order', 3]]) {
  start(id, 'hardcore'); S().wave = 1; S().hp = 1; killByCastle(1, { boss: 'slow', cls: 'boss' });
  ok(S().hp === want, id + ': HP po bossie w Hardcore ma być ' + want + ', jest ' + S().hp);
}

// ---------- bramy ----------
function gateGame(id, mastery) {
  start(id, 'easy'); S().wave = 15; S().gold = 9999;
  const spot = GAME.gateSpots().filter(p => p.k > 7 && p.k < S().road.len - 5)[0];
  const t = GAME.build('legend', spot.c, spot.r);
  ok(!!t, id + ': bramę da się postawić');
  if (mastery) t.mastery = mastery;
  GAME.startWave(); S().spawnQ = [{ ui: 0, gap: 999 }]; S().spawnT = 999;
  return t;
}
function walker(d, extra) {
  const p = GAME.pathPos(d);
  return kill(Object.assign({ d, x: p.x, y: p.y, hp: 1e7, max: 1e7 }, extra));
}

let t = gateGame('citadel');
for (let i = 0; i < 8; i++) walker(t.k, { hp: 1, max: 1 });
run(2);
ok(S().minions.length >= 1 || t.souls > 0, 'Brama Umarłych: słudzy wstają (słudzy ' + S().minions.length + ')');
t = gateGame('citadel');
let victim = walker(t.k - 2.2, { spd: 0 });
for (let i = 0; i < 4; i++) walker(t.k + 2, { hp: 1, max: 1 });
let before = victim.hp; run(6);
ok(victim.hp < before, 'Brama Umarłych: klątwa i słudzy ranią');

t = gateGame('academy');
let e = walker(t.k + 2), eb = walker(t.k + 1, { boss: 'slow', cls: 'boss' });
GAME.S.towers[0].grateCd = 0; run(0.2);
ok(e.d < t.k + 2 - 3.5, 'Portal cofa o 4 kratki: z ' + (t.k + 2) + ' na ' + e.d.toFixed(2));
const back = e.d; t.grateCd = 0; e.d = t.k + 2; run(0.2);
ok(e.d >= t.k + 1.9, 'Portal cofa każdego tylko raz (było ' + back.toFixed(2) + ')');
ok(eb.d === t.k + 1, 'Portal nie przenosi bossa');
ok(eb.hp < eb.max - 500, 'Portal mocno rani bossa');
t = gateGame('academy', 'twin'); const a1 = walker(t.k + 2), a2 = walker(t.k + 1.5); t.grateCd = 0; run(0.1);
ok(a1.d < t.k && a2.d < t.k, 'Podwójny portal cofa dwóch');

t = gateGame('pirates');
e = walker(t.k + 2.3); const e2 = walker(t.k - 2.3); eb = walker(t.k + 2, { boss: 'slow', cls: 'boss' });
before = e.hp; t.grateCd = 0; run(0.1);
ok(Math.abs(e.d - t.k) < 0.4 && Math.abs(e2.d - t.k) < 0.4, 'Kotwica ściąga pod łuk: ' + e.d.toFixed(2) + ' i ' + e2.d.toFixed(2) + ' przy ' + t.k);
ok(Math.abs(eb.d - (t.k + 2)) < 0.01, 'Kotwica nie rusza bossa');
ok(e.hp < before - 1000, 'Salwa rani grupę');
for (let i = 0; i < 4; i++) { t.grateCd = 0; e.d = t.k + 2; run(0.1); }
ok(e.pulls === 2 && e.d > t.k + 1.5, 'Kotwica ściąga najwyżej 2 razy (pociągnięć ' + e.pulls + ')');

t = gateGame('forge');
e = walker(t.k, { res: { phys: 0.5 }, sh: 1e6 });
const far = walker(t.k + 2.2);
run(1);
ok(e.moltenT > 0 && e.burn.length > 0, 'Brama Pieca: podpala i topi pancerz pod łukiem');
ok(!(far.moltenT > 0), 'Bez mistrzostwa lawa jest tylko pod łukiem');
t = gateGame('forge', 'river'); const far2 = walker(t.k + 2.2, { spd: 0 }); run(0.3);
ok(far2.moltenT > 0, 'Rzeka lawy obejmuje całą strefę');
t = gateGame('forge', 'hammer'); const h = walker(t.k, { spd: 0 }); t.grateCd = 0; run(0.1);
ok(h.stunT > 0.5, 'Kowalski młot ogłusza');

// zapis i odczyt z duszami
start('citadel'); S().souls = 17; const saved = GAME.save(); GAME.load(saved);
ok(S().souls === 17 && GAME.save() === saved, 'zapis pamięta licznik dusz');

console.log('sprawdzeń:', checks, '| błędów:', errors);
process.exit(errors ? 1 : 0);
