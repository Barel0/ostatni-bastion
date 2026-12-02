// Sprawdza 15 premii za połączenie ścieżki wieży z polem specjalnym (DATA.COMBO, game.js sekcja „premie”).
// Każda premia jest porównywana z tą samą sceną bez niej (liczba z DATA.COMBO zerowana), więc test nie zależy od reszty balansu.
// Użycie: node tests/demo-premie.js   (musi dać "błędów: 0")
const path = require('path');
const DATA = require(path.join('..', 'demo', 'data.js'));
const GAME = require(path.join('..', 'demo', 'game.js'));
let errors = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { errors++; console.log('BŁĄD:', m); } };
const near = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-6);
const S = () => GAME.S;
const run = sec => { for (let i = 0; i < Math.round(sec * 30); i++) GAME.update(1 / 30); };
const FIELD = { r: 'hill', t: 'power', g: 'gold' };
let eid = 9e6;
function walker(d, extra) {
  const q = GAME.pathPos(d);
  const e = Object.assign({ eid: eid++, si: 0, cls: 'grunt', boss: null, d, x: q.x, y: q.y, r: 0.28, hp: 1e7, max: 1e7, spd: 0, gold: 0, pts: 0, xp: 0, dmg: 1, res: null, splashRes: 0, sh: 0, shMax: 0,
    burn: [], poisonT: 0, pdps: 0, shred: 0, slow: 0, slowT: 0, stunT: 0, crackT: 0, rotT: 0, weakT: 0, boomT: 0, moltenT: 0, inv: 0, flash: 0, acc: 0, numT: 0, walk: 0, dead: false, mark: 0, tolled: false, warped: false, pulls: 0,
    chainT: 0, starT: 0, tossT: 0, fever: null, hitBy: null, crushed: false, dir: 'r', flip: false }, extra || {});
  S().enemies.push(e);
  return e;
}
/* scena: wieża łuczników na polu rodzaju k, ze ścieżką p i poziomem lvl; fala bez własnych wrogów */
function rig(p, k, lvl, field) {
  GAME.newGame({ faction: 'crown', diff: 'normal', seed: 5, enemy: 'aliens', theme: 'mars' });
  S().wave = 7; GAME.startWave(); S().spawnQ = [{ ui: 0, gap: 1e9 }]; S().spawnT = 1e9; S().castle.atk = 1e9; S().gold = 1e6;
  S().fields = {};
  let spot = null;
  for (let c = 1; c < GAME.COLS - 1 && !spot; c++) for (let r = 1; r < GAME.ROWS - 1 && !spot; r++) {
    if (GAME.placeState('archer', c, r)) continue;
    const q = GAME.pathPos(8);
    if (Math.hypot(c - q.x, r - q.y) < 2.2) spot = [c, r];
  }
  if (field !== false) S().fields[spot[0] + ',' + spot[1]] = field || FIELD[k];
  const t = GAME.build('archer', spot[0], spot[1]);
  t.path = p; t.level = lvl; t.cd = 0;
  return t;
}
/* wróg na zadanym ułamku zasięgu wieży (kierunek: w stronę drogi) */
function atFrac(t, frac, extra) {
  const range = GAME.stats(t).range;
  let best = 0, bd = 9;
  for (let d = 0.3; d < S().road.len; d += 0.05) {
    const q = GAME.pathPos(d), diff = Math.abs(Math.hypot(q.x - t.c, q.y - t.r) / range - frac);
    if (diff < bd) { bd = diff; best = d; }
  }
  return walker(best, extra);
}
/* wróg w danej odległości od wroga a, stojący na drodze za nim (wieża celuje w a, bo ten zaszedł dalej) */
function beside(a, dist, extra) {
  let best = 0.3, bd = 9;
  for (let d = 0.3; d < a.d - 0.2; d += 0.02) {
    const q = GAME.pathPos(d), diff = Math.abs(Math.hypot(q.x - a.x, q.y - a.y) - dist);
    if (diff < bd) { bd = diff; best = d; }
  }
  const e = walker(best, extra);
  ok(bd < 0.08, 'scena: wróg w odległości ' + dist + ' od celu (błąd ' + bd.toFixed(2) + ')');
  return e;
}
/* uruchom scenę z zerowaną liczbą premii (base) albo z pełną; fn(t) tworzy wrogów i zwraca wynik */
function both(p, k, key, fn, lvl) {
  const C = DATA.COMBO[p][k], old = C[key];
  C[key] = 0; const base = fn(rig(p, k, lvl || 4));
  C[key] = old; const full = fn(rig(p, k, lvl || 4));
  return { base, full };
}
const lost = e => e.max - e.hp;

// ---------- dane ----------
const P = DATA.PATH_IDS;
ok(P.length === 5 && P.every(p => ['r', 't', 'g'].every(k => DATA.COMBO[p] && DATA.COMBO[p][k] && DATA.COMBO[p][k].n && DATA.COMBO[p][k].txt)), '15 premii: pięć ścieżek po trzy pola, każda z nazwą i opisem');
ok(new Set(P.map(p => ['r', 't', 'g'].map(k => DATA.COMBO[p][k].n)).reduce((a, b) => a.concat(b))).size === 15, '15 różnych nazw');

// ---------- opisy i siła 1/4 na kryształ ----------
let t = rig('steel', 'r', 4);
ok(GAME.stats(t).notes.some(n => n.indexOf('Snajper') >= 0 && n.indexOf('do +30%') >= 0), 'poziom 4: pełna siła w opisie');
t.level = 2;
ok(GAME.stats(t).notes.some(n => n.indexOf('do +15%') >= 0), 'poziom 2: połowa siły w opisie');
t.level = 1;
ok(GAME.stats(t).notes.some(n => n.indexOf('do +7,5%') >= 0), 'poziom 1: jedna czwarta siły w opisie');
t = rig('steel', 'r', 4, false);
ok(!GAME.stats(t).notes.some(n => n.indexOf('Snajper') >= 0), 'bez pola specjalnego nie ma premii');
t = rig(null, 'r', 0);
ok(!GAME.stats(t).notes.some(n => n.indexOf(' na ') >= 0 && n.indexOf(':') >= 0 && /wzgórzu|polu mocy|złożu/.test(n)), 'wieża bez ścieżki nie ma premii');
t = rig('steel', 'r', 4, 'power');
ok(!GAME.stats(t).notes.some(n => n.indexOf('Snajper') >= 0), 'Stal na polu mocy nie ma premii zasięgu');

// ---------- zasięg ----------
{ // Snajper: premia rośnie z odległością
  const r = both('steel', 'r', 'max', t => { const e = atFrac(t, 0.9); run(2); return lost(e); });
  ok(r.base > 0 && near(r.full / r.base, 1 + 0.3 * 0.9, 0.03), 'Snajper: +30% na 0,9 zasięgu (jest ' + (r.full / r.base).toFixed(3) + ')');
  let fr = 0;
  const n = both('steel', 'r', 'max', t => { const e = atFrac(t, 0.2); fr = Math.hypot(e.x - t.c, e.y - t.r) / GAME.stats(t).range; run(2); return lost(e); });
  ok(fr < 0.6 && near(n.full / n.base, 1 + 0.3 * fr, 0.03), 'Snajper: bliżej wieży słabsza premia (' + fr.toFixed(2) + ' zasięgu: jest ' + (n.full / n.base).toFixed(3) + ')');
  const l1 = both('steel', 'r', 'max', t => { const e = atFrac(t, 0.9); run(2); return lost(e); }, 1);
  ok(near(l1.full / l1.base, 1 + 0.075 * 0.9, 0.02), 'Snajper: poziom 1 daje jedną czwartą (jest ' + (l1.full / l1.base).toFixed(3) + ')');
}
{ // Ogień z góry: pierwsze podpalenie mocniejsze
  const r = both('fire', 'r', 'first', t => { const e = atFrac(t, 0.5); for (let i = 0; i < 90 && !e.burn.length; i++) GAME.update(1 / 30); return e.burn.length ? e.burn[0].dps : 0; });
  ok(r.base > 0 && near(r.full / r.base, 1.6, 0.01), 'Ogień z góry: +60% pierwszego podpalenia (jest ' + (r.full / r.base).toFixed(3) + ')');
}
{ // Długa zima: spowolnienie dłuższe
  const r = both('frost', 'r', 'dur', t => { const e = atFrac(t, 0.5); for (let i = 0; i < 90 && !(e.slowT > 0); i++) GAME.update(1 / 30); return e.slowT; });
  ok(r.base > 1.3 && near(r.full / r.base, 1.5, 0.05), 'Długa zima: spowolnienie o 50% dłuższe (jest ' + (r.full / r.base).toFixed(3) + ')');
}
{ // Długi łuk: przeskok sięga dalej (cel poza 1,4 kratki, ale w 2,1)
  const r = both('bolt', 'r', 'jump', t => {
    const a = atFrac(t, 0.5), b = beside(a, 1.8);
    run(2); return lost(b);
  });
  ok(r.base === 0 && r.full > 0, 'Długi łuk: przeskok dosięga wroga 1,8 kratki dalej (bez premii ' + r.base + ', z premią ' + r.full + ')');
  const near14 = both('bolt', 'r', 'jump', t => { const a = atFrac(t, 0.5), b = beside(a, 1.2); run(2); return lost(b); });
  ok(near14.base > 0, 'Długi łuk: bliski cel dostaje przeskok także bez premii');
}
{ // Opary: sąsiad dostaje 40% trucizny
  const r = both('poison', 'r', 'share', t => {
    const a = atFrac(t, 0.5), b = beside(a, 0.7);
    for (let i = 0; i < 90 && !(a.poisonT > 0); i++) GAME.update(1 / 30);
    return { a: a.pdps, b: b.pdps, bt: b.poisonT };
  });
  ok(r.base.b === 0, 'Opary: bez premii sąsiad nie dostaje siły trucizny');
  ok(r.full.bt > 0 && near(r.full.b / r.full.a, 0.4, 0.01), 'Opary: sąsiad dostaje 40% trucizny (jest ' + (r.full.b / r.full.a).toFixed(3) + ')');
}

// ---------- tempo ----------
{ // Rozpęd: kolejne ciosy w ten sam cel
  const r = both('steel', 't', 'step', t => { const e = atFrac(t, 0.5); run(8); return lost(e); });
  const x = r.full / r.base;
  ok(x > 1.08 && x <= 1.2001, 'Rozpęd: ciosy w ten sam cel rosną, najwyżej +20% (jest ' + x.toFixed(3) + ')');
}
{ // Miech: kolejne trafienia wzmacniają palenie, najwyżej +40%
  const r = both('fire', 't', 'step', t => { const e = atFrac(t, 0.5); let m = 0; for (let i = 0; i < 240; i++) { GAME.update(1 / 30); e.burn.forEach(b => { m = Math.max(m, b.dps); }); } return m; });
  ok(r.base > 0 && near(r.full / r.base, 1.4, 0.01), 'Miech: palenie rośnie do +40% (jest ' + (r.full / r.base).toFixed(3) + ')');
}
{ // Zamieć: spowolnienie rośnie z 25% do 45%, nigdy ponad 55%
  const r = both('frost', 't', 'step', t => { const e = atFrac(t, 0.5); let m = 0; for (let i = 0; i < 300; i++) { GAME.update(1 / 30); m = Math.max(m, e.slow); } return m; });
  ok(near(r.base, 0.25, 0.001) && near(r.full, 0.45, 0.01), 'Zamieć: spowolnienie 25% → 45% (jest ' + r.base.toFixed(2) + ' → ' + r.full.toFixed(2) + ')');
  const c = rig('frost', 't', 4); c.cards.push('deep'); const e = atFrac(c, 0.5); let m = 0; for (let i = 0; i < 300; i++) { GAME.update(1 / 30); m = Math.max(m, e.slow); }
  ok(m <= 0.55 + 1e-9 && m > 0.35, 'Zamieć z Głębokim chłodem: limit 55% (jest ' + m.toFixed(2) + ')');
}
{ // Podwójny błysk: przy wymuszonym trafieniu drugi strzał daje +60%
  const old = DATA.COMBO.bolt.t.chance;
  DATA.COMBO.bolt.t.chance = 0; let a = rig('bolt', 't', 4); let e = atFrac(a, 0.5); run(3); const base = lost(e);
  DATA.COMBO.bolt.t.chance = 1e6; a = rig('bolt', 't', 4); e = atFrac(a, 0.5); run(3); const full = lost(e);
  DATA.COMBO.bolt.t.chance = old;
  ok(base > 0 && near(full / base, 1.6, 0.05), 'Podwójny błysk: drugi błysk za 60% (jest ' + (full / base).toFixed(3) + ')');
}
{ // Dawka: truciznę wzmacniają kolejne trafienia, najwyżej +25%
  const r = both('poison', 't', 'step', t => { const e = atFrac(t, 0.5); run(10); return e.pdps; });
  ok(r.base > 0 && near(r.full / r.base, 1.25, 0.01), 'Dawka: trucizna rośnie do +25% (jest ' + (r.full / r.base).toFixed(3) + ')');
}

// ---------- złoto ----------
function goldAfter(t, make, sec) { make(t); const g0 = S().gold; run(sec); return S().gold - g0; }
{ // Łupy: 2 zł za dobitego, limit 12 na falę (poziom 1: 0,5 zł i limit 3)
  const kills = n => t => { for (let i = 0; i < n; i++) atFrac(t, 0.5, { hp: 1, max: 1 }); };
  ok(goldAfter(rig('steel', 'g', 4), kills(1), 3) === 1, 'Łupy: +1 zł za dobitego wroga');
  ok(goldAfter(rig('steel', 'g', 4), kills(20), 22) === 12, 'Łupy: limit 12 zł na falę');
  ok(goldAfter(rig('steel', 'g', 1), kills(20), 22) === 3, 'Łupy: poziom 1: limit 3 zł');
  ok(goldAfter(rig('steel', 'g', 4, false), kills(3), 5) === 0, 'Łupy: bez złoża nic');
}
{ // Wytop: 6 zł za płonącego opancerzonego lub tarczownika, nie za zwykłego
  const burn = (cls, n) => t => { for (let i = 0; i < n; i++) atFrac(t, 0.5, { hp: 1, max: 1, cls, burn: [{ dps: 1, t: 5, total: 5 }] }); };
  ok(goldAfter(rig('fire', 'g', 4), burn('brute', 1), 3) === 3, 'Wytop: +3 zł za płonącego opancerzonego');
  ok(goldAfter(rig('fire', 'g', 4), burn('shield', 1), 3) === 3, 'Wytop: +3 zł za płonącego tarczownika');
  ok(goldAfter(rig('fire', 'g', 4), burn('grunt', 1), 3) === 0, 'Wytop: zwykły wróg nic nie daje');
  ok(goldAfter(rig('fire', 'g', 4), burn('brute', 10), 22) === 18, 'Wytop: limit 18 zł na falę');
}
{ // Alchemia: co 5. zatruty +4 zł, limit 12 na falę
  const poi = n => t => { for (let i = 0; i < n; i++) atFrac(t, 0.5, { hp: 1, max: 1, poisonT: 5, pdps: 1 }); };
  ok(goldAfter(rig('poison', 'g', 4), poi(9), 12) === 0, 'Alchemia: po 9 zatrutych jeszcze nic');
  ok(goldAfter(rig('poison', 'g', 4), poi(10), 12) === 4, 'Alchemia: 10. zatruty daje +4 zł');
  ok(goldAfter(rig('poison', 'g', 4), poi(40), 44) === 12, 'Alchemia: limit 12 zł na falę');
}
{ // Złota iskra: 30 zł za bossa trafionego tą wieżą
  const boss = t => { atFrac(t, 0.5, { hp: 1, max: 1, boss: 'slow' }); };
  ok(goldAfter(rig('bolt', 'g', 4), boss, 3) === 30, 'Złota iskra: +30 zł za bossa');
  ok(goldAfter(rig('bolt', 'g', 2), boss, 3) === 15, 'Złota iskra: poziom 2 daje połowę');
  ok(goldAfter(rig('bolt', 'g', 4), t => { atFrac(t, 0.5, { hp: 1, max: 1 }); }, 3) === 0, 'Złota iskra: zwykły wróg nic nie daje');
}
{ // Lodowy skarbiec: +10 zł po fali bez utraty HP
  const wave = hurt => { const t = rig('frost', 'g', 4); S().spawnQ = []; S().enemies = []; S().waveHurt = hurt; const g = S().gold; run(1); return { g: S().gold - g, phase: S().phase }; };
  const clean = wave(false), bruised = wave(true);
  ok(clean.phase === 'build' && bruised.phase === 'build', 'Lodowy skarbiec: fala się kończy');
  ok(clean.g - bruised.g === 10, 'Lodowy skarbiec: +10 zł po fali bez utraty HP (różnica ' + (clean.g - bruised.g) + ')');
}

console.log('sprawdzeń: ' + checks + ' | błędów: ' + errors);
process.exit(errors ? 1 : 0);
