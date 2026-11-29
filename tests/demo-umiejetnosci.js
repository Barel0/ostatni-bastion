// Sprawdza nowe umiejętności zamków: karty awansu, odświeżanie i działanie każdej umiejętności zgodnie z opisem.
// Użycie: node tests/demo-umiejetnosci.js   (musi dać "błędów: 0")
const path = require('path');
const DATA = require(path.join('..', 'demo', 'data.js'));
const GAME = require(path.join('..', 'demo', 'game.js'));
let errors = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { errors++; console.log('BŁĄD:', m); } };
const S = () => GAME.S;
const near = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-6);
const start = (faction, diff) => GAME.newGame({ faction, diff: diff || 'normal', seed: 5, enemy: 'aliens', theme: 'meadow' });
const run = sec => { for (let i = 0; i < Math.round(sec * 30); i++) GAME.update(1 / 30); };
/* fala bez losowych wrogów; zamek nie strzela, żeby nie psuł pomiarów */
function quiet(wave) { S().wave = (wave || 3) - 1; GAME.startWave(); S().spawnQ = [{ ui: 0, gap: 1e9 }]; S().spawnT = 1e9; S().castle.atk = 1e9; }
let eid = 5e6;
function walker(d, extra) {
  const p = GAME.pathPos(d);
  const e = Object.assign({ eid: eid++, si: 0, cls: 'grunt', boss: null, d, x: p.x, y: p.y, r: 0.28, hp: 1e7, max: 1e7, spd: 0, gold: 0, pts: 0, xp: 0, dmg: 1, res: null, splashRes: 0, sh: 0, shMax: 0,
    burn: [], poisonT: 0, pdps: 0, shred: 0, slow: 0, slowT: 0, stunT: 0, crackT: 0, rotT: 0, weakT: 0, boomT: 0, moltenT: 0, inv: 0, flash: 0, acc: 0, numT: 0, walk: 0, dead: false, mark: 0, tolled: false, warped: false, pulls: 0,
    chainT: 0, starT: 0, tossT: 0, fever: null, hitBy: null, crushed: false, dir: 'r', flip: false }, extra || {});
  S().enemies.push(e);
  return e;
}
const give = (...ids) => ids.forEach(id => S().abil.push(id));
const lost = e => e.max - e.hp;
/* kratka drogi w środku planszy */
const midD = () => { for (let d = 6; d < S().road.len; d++) { const p = GAME.pathPos(d); if (p.x > 2 && p.x < 12) return d; } return 8; };

// ---------- dane ----------
for (const id of ['crown', 'forge']) {
  const list = DATA.ABILITIES[id];
  ok(list.length === 5 && new Set(list.map(a => a.id)).size === 5, id + ': 5 różnych umiejętności');
  ok(list.map(a => a.type).join() === 'tw,ew,kl,at,ob', id + ': po jednej z każdego rodzaju');
  ok(list.every(a => (a.type === 'tw' || a.type === 'ew') ? !a.cd : a.cd > 0), id + ': aury bez odnowienia, reszta z odnowieniem');
  ok(list.filter(a => a.aim).length === 1 && list.find(a => a.aim).type === 'at', id + ': jedna celowana, i to atak');
}
ok(DATA.CASTLE_CARDS.length === 12 && new Set(DATA.CASTLE_CARDS.map(c => c.n)).size === 12, '12 różnych kart zamku');

// ---------- karty awansu ----------
start('crown');
ok(S().abil.length === 0, 'start bez umiejętności');
ok(S().cardFree === 3, '3 darmowe odświeżenia');
let always = true, sizes = true, unique = true;
for (let i = 0; i < 400; i++) {
  start('crown'); S().castle.pending = 1;
  const o = GAME.castleOffer();
  if (!o.some(x => x.kind === 'abil')) always = false;
  if (o.length !== 3) sizes = false;
  if (new Set(o.map(x => x.id)).size !== 3) unique = false;
}
ok(always, 'bez umiejętności każde losowanie ma co najmniej jedną');
ok(sizes && unique, '3 różne karty');
start('crown'); S().castle.pending = 1; always = true;
S().gold = 1e6;
for (let i = 0; i < 200; i++) { GAME.castleReroll(); if (!GAME.castleOffer().some(x => x.kind === 'abil')) always = false; }
ok(always, 'także po odświeżeniu jest umiejętność, dopóki żadnej nie wybrano');
/* po wybraniu pierwszej gwarancja znika */
let some = false;
for (let i = 0; i < 300 && !some; i++) { start('crown'); give('chorazy'); S().castle.pending = 1; if (!GAME.castleOffer().some(x => x.kind === 'abil')) some = true; }
ok(some, 'z umiejętnością losowanie bywa bez umiejętności');
/* trzy zajęte miejsca: koniec kart umiejętności */
let none = true;
for (let i = 0; i < 200; i++) { start('crown'); give('chorazy', 'kajdany', 'bastion'); S().castle.pending = 1; if (GAME.castleOffer().some(x => x.kind === 'abil')) none = false; }
ok(none, 'po 3 umiejętnościach karty umiejętności się nie pojawiają');
/* zdobyta nie wraca */
none = true;
for (let i = 0; i < 200; i++) { start('crown'); give('chorazy'); S().castle.pending = 1; if (GAME.castleOffer().some(x => x.id === 'chorazy')) none = false; }
ok(none, 'zdobyta umiejętność nie pojawia się drugi raz');

start('crown'); S().castle.pending = 1; S().gold = 500;
let o1 = GAME.castleOffer();
ok(GAME.castleOffer() === o1, 'oferta zostaje po zamknięciu okna');
for (let i = 0; i < 3; i++) ok(GAME.castleReroll(), 'darmowe odświeżenie ' + (i + 1));
ok(S().gold === 500 && S().cardFree === 0, 'darmowe nic nie kosztują');
GAME.castleReroll(); ok(S().gold === 440 && S().cardCost === 100, 'czwarte kosztuje 60 zł, jest ' + S().gold);
GAME.castleReroll(); ok(S().gold === 340 && S().cardCost === 140, 'piąte kosztuje 100 zł, jest ' + S().gold);
S().gold = 139; ok(!GAME.canCastleReroll() && !GAME.castleReroll() && S().gold === 139, 'bez złota nie da się odświeżyć');
start('forge', 'hardcore'); ok(S().cardFree === 1, 'Hardcore: 1 darmowe odświeżenie');
start('crown'); ok(!GAME.castleReroll() && S().cardFree === 3, 'bez awansu nie ma odświeżania');

/* wybór */
start('crown'); S().castle.pending = 2;
let o = GAME.castleOffer(), i = o.findIndex(x => x.kind === 'abil'), picked = o[i].id;
GAME.castleChoose(i);
ok(S().abil.length === 1 && S().abil[0] === picked && S().castle.pending === 1 && !S().castle.offer, 'wybór umiejętności zajmuje miejsce');

/* karty zamku */
const card = id => { S().castle.pending = 1; S().castle.offer = [{ id, kind: 'card' }]; GAME.castleChoose(0); };
start('crown');
card('haste'); card('tdmg'); card('range'); card('kgold'); card('xp'); card('cheap'); card('cdr');
const b = S().bonus;
ok(near(b.haste, 0.04) && near(b.tdmg, 0.05) && near(b.range, 0.04) && near(b.kgold, 0.08) && near(b.xp, 0.15) && near(b.cheap, 0.06) && near(b.cdr, 0.9), 'premie z kart');
ok(near(GAME.skillCd('katapulty'), 18), 'Zegarmistrz: odnowienie 10% szybciej');
ok(GAME.cost('archer') === Math.round(100 * 0.94), 'Zniżka u cieśli');
card('pt'); card('pt'); start('crown'); card('pt'); ok(S().points === 1, 'Mistrz rzemiosła daje punkt');
none = true; for (let k = 0; k < 150; k++) { S().castle.pending = 1; S().castle.offer = null; if (GAME.castleOffer().some(x => x.id === 'pt')) none = false; }
ok(none, 'Mistrz rzemiosła tylko raz');
none = true; for (let k = 0; k < 150; k++) { start('crown'); give('chorazy', 'przytloczenie'); S().castle.pending = 1; if (GAME.castleOffer().some(x => x.id === 'cdr' || x.id === 'heal')) none = false; }
ok(none, 'Zegarmistrz bez umiejętności na przycisk i Murarze przy pełnym HP się nie pojawiają');

/* statystyki wież */
start('crown'); S().wave = 6; S().gold = 9999;
const free = []; for (let c = 1; c < 15; c++) for (let r = 0; r < 9; r++) if (!GAME.cellState(c, r) && !S().fields[c + ',' + r]) free.push([c, r]);
const lone = GAME.build('archer', free[0][0], free[0][1]);
const base = GAME.stats(lone);
card('haste'); card('tdmg'); card('range');
let st = GAME.stats(lone);
ok(near(st.rate / base.rate, 1.04) && near(st.dmg / base.dmg, 1.05) && near(st.range / base.range, 1.04), 'Musztra, Dobre groty i Lornety działają na wieżę');

// ---------- Chorąży ----------
start('crown'); S().wave = 6; S().gold = 9999;
const a = GAME.build('archer', free[0][0], free[0][1]);
let alone = GAME.stats(a).dmg;
give('chorazy');
ok(near(GAME.stats(a).dmg / alone, 1.05), 'Chorąży: samotna +5%');
const nb = free.find(p => Math.abs(p[0] - a.c) <= 1 && Math.abs(p[1] - a.r) <= 1 && !(p[0] === a.c && p[1] === a.r));
ok(!!nb, 'jest wolne pole obok');
const a2 = GAME.build('bombard', nb[0], nb[1]);
ok(near(GAME.stats(a).dmg / alone, 1.14), 'Chorąży: obok innej +14%');
ok(!!a2, 'druga wieża stoi');

// ---------- Przytłoczenie ----------
start('crown'); give('przytloczenie'); quiet(3);
/* kratka drogi, w zasięgu której mieszczą się trzy wieże */
let roadD = 0, spots = [];
for (let d = 3; d < S().road.len - 3 && spots.length < 3; d++) {
  const q = GAME.pathPos(d), l = free.filter(p => Math.hypot(p[0] - q.x, p[1] - q.y) <= 1.8);
  if (q.x > 1 && q.x < 13 && l.length >= 3) { roadD = d; spots = l.slice(0, 3); }
}
S().gold = 9999; S().wave = 6; S().phase = 'build';
const three = spots.map((p, k) => GAME.build(['archer', 'archer', 'bombard'][k], p[0], p[1]));
quiet(7);
ok(three.length === 3 && three.every(Boolean), 'trzy wieże przy drodze: ' + spots.length);
let e = walker(roadD);
run(6);
ok(e.crushed, 'Przytłoczenie: 3 różne wieże zatrzymują');
e.stunT = 0; e.starT = 0; run(3);
ok(!(e.starT > 0) && e.crushed, 'Przytłoczenie: tylko raz');
S().enemies = [walker(roadD)]; S().towers = three.slice(0, 2); e = S().enemies[0]; run(6);
ok(!e.crushed && e.hitBy && e.hitBy.length === 2, 'Przytłoczenie: 2 wieże to za mało');

// ---------- Kajdany ----------
start('crown'); give('kajdany'); quiet(3);
ok(!GAME.skill('kajdany') && !(S().castle.cd.kajdany > 0), 'Kajdany bez wrogów nie zużywają odnowienia');
const group = [1, 2, 3, 4, 5, 6].map(k => walker(midD() + k * 0.2, { hp: k * 100, max: k * 100, spd: 1 }));
const bossy = walker(midD(), { boss: 'slow', cls: 'boss', hp: 9999, max: 9999 });
ok(GAME.skill('kajdany'), 'Kajdany działają');
ok(group.filter(q => q.chainT > 0).length === 4 && !(group[0].chainT > 0) && !(group[1].chainT > 0) && !(bossy.chainT > 0), 'Kajdany: 4 najsilniejszych zwykłych, bez bossa');
const held = group[5], d0 = held.d, hp0 = held.hp;
S().castle.atk = 0; held.d = S().road.len - 1; const p1 = GAME.pathPos(held.d); held.x = p1.x; held.y = p1.y; run(1);
ok(held.hp === hp0 && held.d === S().road.len - 1, 'skuty stoi i nie można go zranić');
run(2.5); held.d = d0; run(0.5);
ok(!(held.chainT > 0) && held.d > d0, 'po 3 s idzie dalej');
ok(GAME.skillCd('kajdany') === 24 && S().castle.cd.kajdany > 0, 'odnowienie 24 s');

// ---------- Katapulty ----------
start('crown'); give('katapulty'); quiet(3);
ok(!GAME.skill('katapulty') && GAME.autoAim('katapulty') === null, 'Katapulty bez wrogów: nic i bez odnowienia');
const cluster = [0, 0.15, 0.3].map(k => walker(midD() + k));
const stray = walker(midD() + 6);
const aim = GAME.autoAim('katapulty');
ok(Math.hypot(aim.x - cluster[1].x, aim.y - cluster[1].y) < 1.2, 'auto celuje w grupę');
ok(GAME.skill('katapulty'), 'strzał');
run(0.9); ok(cluster.every(q => lost(q) === 0), 'przed 1 s nic nie spada');
run(0.8); ok(cluster.every(q => lost(q) > 0) && lost(stray) === 0, 'głazy trafiają grupę, nie samotnika');
const one = GAME.abilityDamage(GAME.ability('katapulty'), 3);
ok(lost(cluster[1]) >= one * 1.9, 'w środku trafiają co najmniej 2 głazy: ' + (lost(cluster[1]) / one).toFixed(1));
ok(S().fx.some(f => f.k === 'big'), 'duży wybuch');
/* ręczne celowanie, odporności i limit na bossa */
start('crown'); give('katapulty'); quiet(3);
const tank = walker(midD(), { res: { phys: 0.1 } }), big = walker(midD() + 0.05, { boss: 'slow', cls: 'boss', hp: 1000, max: 1000 });
GAME.skill('katapulty', { x: tank.x, y: tank.y }); run(2);
ok(lost(tank) >= GAME.abilityDamage(GAME.ability('katapulty'), 3) * 0.99, 'obrażenia omijają odporności');
ok(lost(big) > 0 && lost(big) <= 1000 * GAME.ability('katapulty').bossCap * 3 + 1e-6, 'boss: najwyżej bossCap na głaz, stracił ' + lost(big));

// ---------- Kowadło ----------
start('forge'); give('kowadlo'); quiet(5);
const weak = walker(midD() + 3, { hp: 1000, max: 1000 }), strong = walker(midD(), { hp: 1e6, max: 1e6 });
let p = GAME.autoAim('kowadlo');
ok(Math.hypot(p.x - strong.x, p.y - strong.y) < 0.1, 'Kowadło celuje w najsilniejszego');
GAME.skill('kowadlo'); run(1);
ok(near(lost(strong), GAME.abilityDamage(GAME.ability('kowadlo'), 5), 1) && lost(weak) === 0, 'Kowadło: duże obrażenia w jednym miejscu');
start('forge'); give('kowadlo'); quiet(5);
const king = walker(midD(), { boss: 'slow', cls: 'boss', hp: 2000, max: 2000 });
GAME.skill('kowadlo'); run(1);
ok(near(lost(king), 2000 * GAME.ability('kowadlo').bossCap, 1), 'Kowadło: bossowi najwyżej bossCap, stracił ' + lost(king));

// ---------- Ostatni bastion ----------
start('crown'); give('bastion'); quiet(3);
S().hp = 10; GAME.skill('bastion');
for (let k = 0; k < 4; k++) walker(S().road.len - 0.12, { spd: 1, dmg: 6 });
run(0.3);
ok(S().hp === 9, 'Bastion: razem najwyżej 1 HP, jest ' + S().hp);
run(8); walker(S().road.len - 0.12, { spd: 1, dmg: 6 }); run(0.3);
ok(S().hp === 3, 'po 8 s zamek znów traci normalnie, jest ' + S().hp);
start('crown', 'hardcore'); give('bastion'); quiet(3);
S().hp = 1; GAME.skill('bastion'); walker(S().road.len - 0.12, { spd: 1, dmg: 12, boss: 'slow', cls: 'boss' }); run(0.3);
ok(S().hp === 1 && !S().result, 'Bastion w Hardcore: zamek nie pada');

// ---------- Przegrzanie ----------
start('forge'); S().wave = 6; S().gold = 9999;
const hot = GAME.build('bombard', free[0][0], free[0][1]);
const cold = GAME.stats(hot).dmg;
give('przegrzanie');
ok(near(GAME.stats(hot).dmg / cold, 1.35), 'Przegrzanie: +35% obrażeń');
quiet(7); walker(midD());
run(9.9); ok(!GAME.overheated(), 'przed 10 s strzela');
run(0.3); ok(GAME.overheated(), 'od 10 s stygnie');
hot.cd = 0; const n0 = hot.n; run(1.5); ok(hot.n === n0 && hot.cd === 0, 'stygnąca wieża nie strzela');
run(0.5); ok(!GAME.overheated(), 'po 12 s znów strzela');

// ---------- Wybuchy pary ----------
start('forge'); give('para'); quiet(5);
const g1 = [0, 0.2].map(k => walker(midD() + k)), g2 = [0, 0.2].map(k => walker(midD() + 5 + k));
run(8.8); ok(g1.concat(g2).every(q => lost(q) === 0), 'przed 9 s nic');
run(0.4);
ok(g1.concat(g2).every(q => lost(q) > 0), 'po 9 s para w 2 skupiskach');
ok(g1[0].stunT > 0 && g1[0].tossT > 0, 'para podrzuca');
start('forge'); give('para'); quiet(5); S().spawnQ = [{ ui: 0, gap: 1e9 }]; run(12);
const late = walker(midD()); run(0.1);
ok(lost(late) > 0, 'para czeka, aż będzie w kogo');

// ---------- Gorączka metalu ----------
start('forge'); S().wave = 6; S().gold = 9999;
const mortar = GAME.build('bombard', spots[0][0], spots[0][1]);
give('goraczka'); quiet(7);
const v = walker(roadD), mate = walker(roadD + 1.0, { inv: 0 });
ok(!!mortar, 'moździerz stoi');
ok(GAME.skill('goraczka'), 'Gorączka włączona');
run(3);
ok(v.fever || mate.fever, 'trafieni wybuchem iskrzą');
S().towers = []; S().shots = [];
const witness = walker(v.d + 0.9); const h1 = witness.hp; run(1.2);
ok(witness.hp < h1, 'iskry ranią sąsiadów');
run(6); ok(!v.fever, 'iskrzenie się kończy');
start('forge'); S().wave = 6; S().gold = 9999;
GAME.build('forge', spots[0][0], spots[0][1]); give('goraczka'); quiet(7);
const w2 = walker(roadD); GAME.skill('goraczka'); run(4);
ok(!w2.fever, 'zwykłe trafienie (bez wybuchu) nie daje gorączki');

// ---------- Zawór pary ----------
start('forge'); give('zawor'); quiet(3);
const deep = walker(S().road.len - 1.2), far = walker(S().road.len - 9), boss2 = walker(S().road.len - 2, { boss: 'slow', cls: 'boss' });
const dd = deep.d, df = far.d, db = boss2.d;
GAME.skill('zawor'); run(0.2);
ok(near(deep.d, dd - 1.5, 0.01) && near(boss2.d, db - 0.4, 0.01) && far.d === df, 'podmuch: zwykły 1,5 pola, boss 0,4, dalecy bez zmian');
deep.d = dd; run(2); ok(near(deep.d, dd - 1.5, 0.01), 'drugi podmuch po 2 s');
deep.d = dd; run(2); ok(near(deep.d, dd - 1.5, 0.01), 'trzeci po 4 s');
deep.d = dd; run(3); ok(deep.d === dd, 'nie ma czwartego');

// ---------- zapis ----------
start('crown'); give('chorazy', 'katapulty'); S().cardFree = 1; S().cardCost = 100; S().bonus.haste = 0.08; S().castle.pending = 1; GAME.castleOffer();
const saved = GAME.save();
ok(!!GAME.load(saved) && GAME.save() === saved, 'zapis i odczyt: umiejętności, premie, odświeżenia i oferta');
ok(S().abil.join() === 'chorazy,katapulty' && S().cardFree === 1 && S().cardCost === 100 && S().castle.offer.length === 3, 'stan po odczycie');
ok(GAME.load(JSON.stringify({ v: 2 })) === null, 'stary zapis jest pomijany');

// ---------- koniec fali czyści działające efekty ----------
start('crown'); give('bastion', 'katapulty'); quiet(3);
walker(midD()); GAME.skill('bastion'); GAME.skill('katapulty'); S().enemies = []; S().spawnQ = []; run(0.2);
ok(S().phase === 'build' && S().pending.length === 0 && !(S().bastionT > 0), 'po fali nic nie czeka');

console.log('sprawdzeń:', checks, '| błędów:', errors);
process.exit(errors ? 1 : 0);
