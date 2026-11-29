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
ok(DATA.FACTIONS.every(f => (DATA.ABILITIES[f.id] || []).length === 5), 'wszystkie 8 zamków ma 5 umiejętności');
ok(new Set([].concat(...Object.values(DATA.ABILITIES)).map(a => a.id)).size === 40, '40 różnych identyfikatorów');
for (const id of DATA.FACTIONS.map(f => f.id)) {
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
ok(held.d === S().road.len - 1 && held.chainT > 0, 'skuty stoi');
run(2.5); held.d = d0; run(0.5);
ok(!(held.chainT > 0) && held.d > d0, 'po 3 s idzie dalej');
ok(GAME.skillCd('kajdany') === 24 && S().castle.cd.kajdany > 0, 'odnowienie 24 s');

/* zgłoszenie 2026-11-29: wieże obok skutych przestawały strzelać */
start('crown'); S().wave = 6; S().gold = 9999; S().phase = 'build';
const nearRoad = freeAt => freeAt.map(p => ({ p, n: GAME.coveredCells(p[0], p[1], 1.9).length })).sort((x, y) => y.n - x.n)[0].p;
const kcells = []; for (let c = 1; c < 15; c++) for (let r = 0; r < 9; r++) if (!GAME.cellState(c, r)) kcells.push([c, r]);
const kt = GAME.build('archer', ...nearRoad(kcells)); give('kajdany'); quiet(7);
let kd = 1, kbest = 1e9; for (let d = 1; d < S().road.len - 1; d += 0.2) { const q = GAME.pathPos(d), x = Math.hypot(q.x - kt.c, q.y - kt.r); if (x < kbest) { kbest = x; kd = d; } }
const onlyOne = walker(kd, { hp: 1e6, max: 1e6, spd: 0.5 });
ok(!!kt && GAME.skill('kajdany') && onlyOne.chainT > 0, 'jedyny wróg przy wieży zostaje skuty');
run(2.5);
ok(onlyOne.d === kd && lost(onlyOne) > 0, 'skuty stoi, a wieża obok dalej strzela (stracił ' + Math.round(lost(onlyOne)) + ')');
start('crown'); give('kajdany', 'katapulty'); quiet(3);
const tied = walker(midD(), { hp: 1e6, max: 1e6 }); GAME.skill('kajdany'); GAME.skill('katapulty', { x: tied.x, y: tied.y }); run(2);
ok(lost(tied) > 0, 'inne umiejętności też trafiają skutego');

/* zamiana miejsc umiejętności */
start('crown'); give('chorazy', 'kajdany', 'bastion'); quiet(3); walker(midD());
GAME.skill('kajdany'); const cdBefore = S().castle.cd.kajdany;
ok(GAME.swapSkills(0, 1) && S().abil.join() === 'kajdany,chorazy,bastion', 'zamiana dwóch miejsc: ' + S().abil.join());
ok(S().castle.cd.kajdany === cdBefore && !GAME.skillReady('kajdany') && GAME.skillReady('bastion'), 'odnowienie idzie razem z umiejętnością');
ok(!GAME.swapSkills(1, 1) && !GAME.swapSkills(0, 3) && !GAME.swapSkills(-1, 0) && S().abil.join() === 'kajdany,chorazy,bastion', 'bez drugiej umiejętności nic się nie zmienia');
S().enemies = []; S().spawnQ = []; run(0.2); const keptOrder = GAME.save(); GAME.load(keptOrder);
ok(S().abil.join() === 'kajdany,chorazy,bastion', 'kolejność zostaje w zapisie');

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

// ---------- wspólne dla zamków dodanych 2026-11-29 ----------
const AB = id => GAME.ability(id);
const dmgOf = (id, w) => GAME.abilityDamage(AB(id), w);
/* kratka drogi w pobliżu zamku, d liczone od końca */
const nearCastle = back => S().road.len - back;
/* dwie sąsiednie wolne kratki przy drodze */
function pairOfSpots() {
  for (const p of free) for (const q of free) {
    if (p === q || Math.abs(p[0] - q[0]) > 1 || Math.abs(p[1] - q[1]) > 1) continue;
    return [p, q];
  }
  return null;
}
/* wolne pola widoczne w tej grze (start() z tym samym ziarnem daje tę samą mapę) */
function freeCells() { const out = []; for (let c = 1; c < 15; c++) for (let r = 0; r < 9; r++) if (!GAME.cellState(c, r) && !S().fields[c + ',' + r]) out.push([c, r]); return out; }
function buildNearRoad(type) {
  const list = freeCells().map(p => ({ p, n: GAME.coveredCells(p[0], p[1], 1.5).length })).sort((x, y) => y.n - x.n);
  S().wave = 6; S().gold = 9999; S().phase = 'build';
  return GAME.build(type, list[0].p[0], list[0].p[1]);
}
/* punkt drogi w zasięgu wieży, jak najbliżej niej */
function roadNear(t) { let best = 1, bd = 1e9; for (let d = 1; d < S().road.len - 1; d += 0.2) { const q = GAME.pathPos(d), x = Math.hypot(q.x - t.c, q.y - t.r); if (x < bd) { bd = x; best = d; } } return best; }

// ---------- Leśne Bractwo ----------
start('forest');
const own1 = buildNearRoad('archer');
const side = freeCells().find(p => Math.abs(p[0] - own1.c) <= 1 && Math.abs(p[1] - own1.r) <= 1);
const mate1 = GAME.build('trebuchet', side[0], side[1]);
ok(!!own1 && !!mate1 && GAME.stats(own1).borrow === null, 'bez korzeni nic się nie pożycza');
give('sploty');
let bs = GAME.stats(own1);
ok(bs.borrow && bs.borrow.length === 1 && bs.borrow[0].range > bs.range, 'Splecione korzenie: łucznik dostaje zasięg trebusza');
quiet(7);
let farD = null;
for (let d = 1; d < S().road.len - 1 && farD === null; d += 0.2) { const q = GAME.pathPos(d), me = Math.hypot(q.x - own1.c, q.y - own1.r), them = Math.hypot(q.x - mate1.c, q.y - mate1.r); if (me > bs.range + 0.6 && them < bs.borrow[0].range - 0.3) farD = d; }
ok(farD !== null, 'jest cel tylko w pożyczonym zasięgu');
const lentFoe = walker(farD);
S().towers = [own1, mate1]; mate1.cd = 1e9; own1.cd = 0; run(1.2);
ok(lost(lentFoe) > 0, 'pożyczony zasięg: wieża strzela');
const full = GAME.stats(own1).dmg, per = lost(lentFoe) / Math.round(lost(lentFoe) / (full * 0.6));
ok(near(per, full * 0.6, 0.5), 'pożyczony strzał zadaje 60%: ' + (per / full).toFixed(2));

start('forest'); give('mgla'); quiet(3);
const walkerA = walker(2, { spd: 1 });
run(1); const early = walkerA.d - 2;
run(12); const mid2 = walkerA.d; run(1);
ok(early > 0.97 && near(walkerA.d - mid2, 0.82, 0.01), 'Mgła: po 12 s o 18% wolniej (' + (walkerA.d - mid2).toFixed(3) + ')');
start('forest'); give('mgla'); quiet(3);
const bossM = walker(2, { spd: 0.5, boss: 'slow', cls: 'boss' }); run(13); const bm = bossM.d; run(1);
ok(near(bossM.d - bm, 0.5 * 0.91, 0.01), 'Mgła: boss o połowę mniej');

start('forest'); give('zarodniki'); quiet(5);
const sp = [0, 1, 2, 3, 4, 5, 6, 7].map(k => walker(midD() + k * 0.25, { hp: 50, max: 50 }));
ok(GAME.skill('zarodniki') && sp.filter(q => q.spore).length === 6 && !sp[0].spore && !sp[1].spore, 'Zarodniki: 6 najbliżej zamku');
const passer = walker(sp[7].d, { hp: 1e6, max: 1e6 });
sp[7].hp = 0.001; run(0.05);
S().swarms = []; const fakeSrc = { id: 99, type: 'archer', cards: [], path: null };
S().enemies = [passer]; S().bushes = [{ x: passer.x, y: passer.y, t: 7, max: 7, tick: 0.1, r: 0.6 }]; run(1.2);
ok(lost(passer) >= dmgOf('zarodniki', 5) * 1.9, 'Krzak rani przechodzących');
run(6.5); ok(S().bushes.length === 0, 'krzak znika po 7 s');

start('forest'); give('pszczoly'); quiet(5);
const bee = walker(midD(), { spd: 0.9 });
ok(GAME.skill('pszczoly', { x: bee.x, y: bee.y }), 'Rój pszczół');
run(3); const sw = S().swarms[0];
ok(sw && Math.hypot(sw.x - bee.x, sw.y - bee.y) < 0.6 && lost(bee) > dmgOf('pszczoly', 5) * 4, 'rój leci za uciekającym i rani');
run(2.2); ok(S().swarms.length === 0, 'po 5 s rój znika');

start('forest'); give('korzenie'); quiet(3);
const close = walker(nearCastle(2), { spd: 1 }), remote = walker(2, { spd: 1 }), bossR = walker(nearCastle(1.5), { spd: 1, boss: 'slow', cls: 'boss' });
ok(Math.hypot(GAME.pathPos(2).x - S().castle.x, GAME.pathPos(2).y - S().castle.y) > 4, 'daleki jest poza 4 polami');
ok(GAME.skill('korzenie') && near(close.stunT, 2.5) && near(bossR.stunT, 1.2) && !(remote.stunT > 0), 'Korzenie: 2,5 s, boss 1,2 s, dalecy idą');

// ---------- Złota Gildia ----------
start('guild');
const gt = buildNearRoad('bombard'); S().gold = 0; const r0 = GAME.stats(gt).rate; give('premia');
S().gold = 24; ok(near(GAME.stats(gt).rate / r0, 1), 'Premia: poniżej 25 zł nic');
S().gold = 500; ok(near(GAME.stats(gt).rate / r0, 1.20), 'Premia: 500 zł to +20%');
S().gold = 5000; ok(near(GAME.stats(gt).rate / r0, 1.50), 'Premia: najwyżej 50%');

start('guild'); give('strajk'); quiet(5);
const lead1 = walker(6, { hp: 500, max: 500, spd: 0 }), strongest1 = walker(5, { hp: 5000, max: 5000, spd: 0.5 }), fast = walker(4, { spd: 0, hp: 100, max: 100 });
run(8.1);
ok(strongest1.stunT > 0 && strongest1.strikeT > 0, 'Strajk: po 8 s staje najsilniejszy zwykły');
fast.d = strongest1.d - 0.8; fast.spd = 2; const from = fast.d;
run(1.5); ok(fast.d <= strongest1.d - 0.29 && fast.d > from, 'nikt za nim nie może go wyminąć (' + fast.d.toFixed(2) + ' przy ' + strongest1.d.toFixed(2) + ')');
run(1.5); ok(fast.d > strongest1.d, 'po 2,5 s mogą iść dalej');

start('guild'); give('przekupstwo'); quiet(5);
const bribed = [1, 2, 3, 4, 5, 6, 7].map(k => walker(midD() + k * 0.2, { hp: k * 100, max: k * 100, gold: 9, pts: 10, xp: 5 }));
S().gold = 39; ok(!GAME.skillReady('przekupstwo') && !GAME.skill('przekupstwo'), 'Przekupstwo: za mało złota');
S().gold = 100; const sc = S().score, kl = S().kills;
ok(GAME.skill('przekupstwo') && S().gold === 60, 'Przekupstwo kosztuje 40 zł');
ok(bribed.filter(q => q.dead).length === 5 && !bribed[0].dead && !bribed[1].dead && S().score === sc && S().kills === kl, '5 najsilniejszych znika bez złota i punktów');
ok(near(GAME.skillCd('przekupstwo'), 18 * 1.25), 'Gildia: odnowienie 25% dłużej');

start('guild'); give('proch'); quiet(5);
const pow = walker(midD()), pow2 = walker(midD() + 1.2);
S().gold = 29; ok(!GAME.skill('proch', { x: pow.x, y: pow.y }), 'Proch: za mało złota');
S().gold = 30; ok(GAME.skill('proch', { x: pow.x, y: pow.y }) && S().gold === 0, 'Proch kosztuje 30 zł');
run(1.4); ok(lost(pow) === 0, 'przed 1,5 s nic'); run(0.3);
ok(lost(pow) > 0 && lost(pow2) > 0, 'wielki wybuch trafia w promieniu 1,6');

start('guild'); give('okup'); quiet(3);
S().hp = 10; S().gold = 130; GAME.skill('okup');
walker(nearCastle(0.12), { spd: 1, dmg: 2 }); run(0.3);
ok(S().hp === 10 && S().gold === 90, 'Okup: 2 obrażenia za 40 zł');
S().gold = 30;
walker(nearCastle(0.12), { spd: 1, dmg: 2 }); run(0.3);
ok(S().hp === 9 && S().gold === 10, 'Okup: płaci tyle, na ile starcza');
run(10); S().gold = 500; walker(nearCastle(0.12), { spd: 1, dmg: 1 }); run(0.3);
ok(S().hp === 8 && S().gold === 500, 'po 10 s okup nie działa');

// ---------- Czerwony Zakon ----------
start('order'); const ot = buildNearRoad('forge'); give('swiatlo'); quiet(7); const od = roadNear(ot);
const fresh = walker(od, { hp: 1e6, max: 1e6 }); ot.cd = 0; run(0.05); const first = lost(fresh);
ok(near(first, GAME.stats(ot).dmg * 1.15, 1), 'Światło: +15% w wrogów powyżej 75% HP (' + (first / GAME.stats(ot).dmg).toFixed(3) + ')');
fresh.hp = fresh.max * 0.5; const before2 = fresh.hp; ot.cd = 0; run(0.05);
ok(near(before2 - fresh.hp, GAME.stats(ot).dmg, 1), 'Światło: poniżej 75% bez premii');

start('order'); give('dzwon'); quiet(5);
const all3 = [2, 6, 10].map(d => walker(d, { spd: 0.5 }));
run(17.8); ok(all3.every(q => !(q.stunT > 0)), 'przed 18 s cisza');
run(0.3); ok(all3.every(q => q.stunT > 0 && q.stunT <= 0.6), 'Dzwon ogłusza wszystkich na 0,6 s');

start('order'); give('pietno'); quiet(5);
const br = [0, 1, 2, 3, 4, 5, 6].map(k => walker(midD() + k * 0.4, { hp: 1e5, max: 1e5 }));
ok(GAME.skill('pietno') && br.filter(q => q.brand).length === 6 && !br[0].brand, 'Piętno: 6 najbliżej zamku');
br[6].hp = 0.5; br[6].burn.push({ dps: 100, t: 1, total: 1 }); run(0.1);
ok(br[6].dead && br.slice(1, 6).every(q => lost(q) >= dmgOf('pietno', 5) * 0.99) && lost(br[0]) === 0, 'śmierć napiętnowanego rani pozostałych napiętnowanych');

start('order'); give('slup'); quiet(5);
const sm = walker(midD(), { hp: 300, max: 300 }), sg = walker(midD() + 0.8, { hp: 1e6, max: 1e6, spd: 0.8 });
ok(GAME.skill('slup', { x: sm.x, y: sm.y }), 'Słup światła');
run(3.2); ok(lost(sg) >= dmgOf('slup', 5) * 8 && S().beams.length === 0, 'promień idzie za najsilniejszym przez 3 s (' + (lost(sg) / dmgOf('slup', 5)).toFixed(1) + ' trafień)');

start('order'); give('tarczawiary'); quiet(3); S().hp = 10; GAME.skill('tarczawiary');
walker(nearCastle(0.12), { spd: 1, dmg: 3 }); run(0.3); ok(S().hp === 10 && S().faith === 1, 'Tarcza wiary pochłania');
run(60); walker(nearCastle(0.12), { spd: 1, dmg: 3 }); run(0.3); ok(S().hp === 8 && !S().faith, 'razem najwyżej 4, także po czasie w tej samej fali');
start('order', 'hardcore'); give('tarczawiary'); quiet(3); GAME.skill('tarczawiary'); ok(S().faith === 2, 'w Hardcore pochłania 2');

// ---------- Czarna Cytadela ----------
start('citadel'); const ct = buildNearRoad('forge'); const cd1 = GAME.stats(ct).dmg; give('krew'); ok(near(GAME.stats(ct).dmg / cd1, 1.15), 'Czarna krew: +15%');
quiet(3); S().hp = 5; S().enemies = []; S().spawnQ = []; const hpPts = S().scoreHp; run(0.2);
ok(S().phase === 'build' && S().hp === 4 && S().scoreHp - hpPts === 40, 'po fali −1 HP, punkty za HP już po stracie');
quiet(4); S().hp = 1; S().spawnQ = []; run(0.2); ok(S().hp === 1 && !S().result, 'ostatniego HP nie zabiera');
const goldFor = diff => { start('citadel', diff); if (diff === 'hardcore') give('krew'); quiet(3); const g = S().gold, w = walker(midD(), { hp: 1, max: 1, gold: 100 }); w.burn.push({ dps: 100, t: 1, total: 1 }); run(0.1); return S().gold - g; };
ok(goldFor('hardcore') === Math.round(100 * 0.9 * 0.85), 'Hardcore: 15% mniej złota za pokonanych');
start('citadel', 'hardcore'); give('krew'); quiet(3); S().hp = 3; S().spawnQ = []; run(0.2); ok(S().hp === 3, 'Hardcore: HP zostaje');

start('citadel'); give('rece'); quiet(5);
const victim = walker(3, { spd: 0.6 }); run(10.1);
ok(S().hands.length === 1 && S().hands[0].d > victim.d, 'Cmentarne ręce: ręka wyrasta przed wrogiem');
run(2); ok(victim.handT > 0 && S().hands.length === 0, 'ręka łapie pierwszego');
const stuck = victim.d; run(0.2); ok(victim.d === stuck, 'złapany stoi');

start('citadel'); give('opetanie'); quiet(5);
const king2 = walker(midD(), { hp: 4000, max: 4000, spd: 0.5, gold: 30, pts: 30 }), mob = walker(midD() - 0.6, { hp: 3500, max: 3500 });
const castleHp = S().hp, pts0 = S().score;
ok(GAME.skill('opetanie') && S().thralls.length === 1 && S().enemies.indexOf(king2) < 0, 'Opętanie: najsilniejszy zmienia stronę');
run(3); ok(lost(mob) > 0 && lost(king2) === 0 && S().hp === castleHp, 'opętany bije dawnych swoich');
run(3.2); ok(S().thralls.length === 0 && S().score === pts0 + 30, 'po 6 s pada i liczy się jak pokonany');
start('citadel'); give('opetanie'); quiet(5); walker(midD(), { hp: 100, max: 100 }); S().spawnQ = []; GAME.skill('opetanie'); run(1);
ok(S().phase === 'wave', 'fala czeka, aż opętany padnie');
run(5.5); ok(S().phase === 'build', 'potem się kończy');

start('citadel'); give('czaszka'); quiet(5);
const s1 = walker(midD(), { hp: 5, max: 5 }), s2 = walker(midD() + 4, { hp: 1e6, max: 1e6 });
GAME.skill('czaszka', { x: s1.x, y: s1.y }); run(1.1); ok(s1.dead && lost(s2) === 0, 'pierwsza czaszka zabija');
run(1.0); ok(lost(s2) > 0, 'po zabiciu spada jeszcze raz w następną grupę');
const once = lost(s2); run(3); ok(lost(s2) === once && S().pending.length === 0, 'bez zabicia nie spada dalej');
start('citadel'); give('czaszka'); quiet(5);
const chain5 = [0, 3, 6, 9, 11].map(d => walker(2 + d, { hp: 1, max: 1 }));
GAME.skill('czaszka', { x: chain5[4].x, y: chain5[4].y }); run(8);
ok(chain5.filter(q => q.dead).length >= 2 && chain5.filter(q => !q.dead).length >= 1, 'najwyżej 3 uderzenia');

start('citadel'); give('krypta'); quiet(3); S().hp = 20; GAME.skill('krypta');
for (let k = 0; k < 4; k++) walker(nearCastle(0.12), { spd: 1, dmg: 2 });
run(0.3); ok(S().hp === 18, 'Krypta pochłania 3 pierwszych (' + S().hp + ')');
run(30); GAME.ability('krypta'); S().castle.cd.krypta = 0; GAME.skill('krypta'); walker(nearCastle(0.12), { spd: 1, dmg: 5, boss: 'slow', cls: 'boss' }); run(0.3);
ok(S().hp === 13, 'bossa nie pochłania');

// ---------- Zamek Akademii ----------
start('academy'); const at1 = buildNearRoad('windmill'); give('echo'); quiet(7); const ed = roadNear(at1);
const dummy = walker(ed, { hp: 1e9, max: 1e9 });
for (let k = 0; k < 5; k++) { at1.cd = 0; run(0.05); at1.cd = 1e9; } run(1.2);
const per4 = lost(dummy);
at1.cd = 0; run(0.05); at1.cd = 1e9; const per5 = lost(dummy); run(1.2);
ok(near(per4, 5 * GAME.stats(at1).dmg, 1) && near(lost(dummy) - per5, GAME.stats(at1).dmg, 1), 'Echo: szósty atak powtarza się po 1 s');

start('academy'); const rt = buildNearRoad('windmill'); give('rezonans'); quiet(7); const rd = roadNear(rt);
const prime = walker(rd, { hp: 1e9, max: 1e9 }), outside = (() => { const l = []; for (let d = 1; d < S().road.len - 1; d += 0.3) { const q = GAME.pathPos(d); if (Math.hypot(q.x - rt.c, q.y - rt.r) > 3) l.push(d); } return l; })(),
  others = [0, 1, 2, 3, 4, 5, 6].map(k => walker(outside[k], { hp: 1e9, max: 1e9 })), alien = walker(outside[7], { cls: 'brute', hp: 1e9, max: 1e9 });
rt.cd = 0; run(0.05); rt.cd = 1e9;
ok(others.filter(q => lost(q) > 0).length === 5 && near(lost(others[0]), lost(prime) * 0.04, 0.5) && lost(alien) === 0, 'Rezonans: 4% na 5 innych tego samego rodzaju');

start('academy'); const nt = buildNearRoad('windmill'); give('niewazkosc'); quiet(7); const nd2 = roadNear(nt);
const lifted = walker(nd2, { hp: 1e9, max: 1e9, spd: 1 }), tail = [1, 2, 3, 4, 5].map(k => walker(nd2 - k * 0.05, { hp: k * 10, max: k * 10 }));
nt.cd = 1e9;
ok(GAME.skill('niewazkosc') && lifted.floatT > 0 && lifted.stunT > 0 && [lifted].concat(tail).filter(q => q.floatT > 0).length === 4, 'Nieważkość: 4 najsilniejszych w górę');
S().enemies = [lifted]; nt.cd = 0; run(0.05);
ok(near(lost(lifted), GAME.stats(nt).dmg * 1.3, 1), 'uniesiony dostaje +30%');

start('academy'); give('meteor'); quiet(5);
const hit1 = walker(midD(), { spd: 0 });
GAME.skill('meteor', { x: hit1.x, y: hit1.y }); run(1.9); ok(lost(hit1) === 0, 'Meteor spada po 2 s'); run(0.3);
ok(lost(hit1) > 0 && S().craters.length === 1, 'meteor i krater');
const slowMe = walker(midD(), { spd: 1, hp: 1e9, max: 1e9 }); run(0.2); const sd = slowMe.d; run(0.5);
ok(near(slowMe.d - sd, 0.5 * 0.65, 0.03), 'krater spowalnia (' + ((slowMe.d - sd) / 0.5).toFixed(2) + ')');
run(4); ok(S().craters.length === 0, 'krater znika po 4 s');

start('academy'); give('portal'); quiet(3); S().hp = 20; GAME.skill('portal');
const back = [0, 1, 2, 3].map(() => walker(nearCastle(0.12), { spd: 1, dmg: 2 }));
run(0.1); ok(back.filter(q => !q.dead && q.d < 1).length === 3 && S().hp === 18, 'Portal cofa 3, czwarty wchodzi');
run(40); S().castle.cd.portal = 0; S().enemies = []; walker(3); GAME.skill('portal'); const bb = walker(nearCastle(0.12), { spd: 1, dmg: 5, boss: 'slow', cls: 'boss' }); run(0.2);
ok(bb.dead && S().hp === 13, 'bossów nie cofa');
S().castle.cd.portal = 0; S().enemies = []; walker(3); GAME.skill('portal'); const again = walker(nearCastle(0.12), { spd: 1, dmg: 1 }); run(0.2); const wentBack = !again.dead && again.d < 1; again.d = nearCastle(0.12); run(0.2);
ok(wentBack && again.dead && S().hp === 12, 'tego samego wroga cofa tylko raz');

// ---------- Piracka Zatoka ----------
start('pirates'); const pt1 = buildNearRoad('archer'); const rr0 = GAME.stats(pt1).rate; give('rum');
ok(near(GAME.stats(pt1).rate / rr0, 1.2), 'Rum: +20% tempa');
quiet(7); const pd = roadNear(pt1), mark1 = walker(pd, { hp: 1e9, max: 1e9 });
for (let k = 0; k < 20; k++) { pt1.cd = 0; run(0.04); pt1.cd = 1e9; }
run(1);
ok(near(lost(mark1) / GAME.stats(pt1).dmg, 18, 0.05), 'co 10. strzał pudłuje (' + (lost(mark1) / GAME.stats(pt1).dmg).toFixed(2) + ' z 20)');

start('pirates'); give('skrzynie'); quiet(5);
const opener1 = walker(3, { spd: 0.6, hp: 1e6, max: 1e6 }); run(10.1);
ok(S().chests.length === 1 && S().chests[0].d > opener1.d, 'skrzynia pojawia się przed wrogiem');
run(2); ok(S().chests.length === 1 && S().chests[0].fuse > 0 && opener1.stunT > 0, 'zwykły wróg staje, żeby otworzyć');
run(1); ok(lost(opener1) >= dmgOf('skrzynie', 5) * 0.99 && S().chests.length === 0, 'po 1 s wybucha');

start('pirates'); give('siec'); quiet(5);
const net3 = [0, 0.2, 0.4].map(k => walker(midD() + k, { spd: 1 })), lonely = walker(midD() + 5, { spd: 1 });
ok(GAME.skill('siec') && net3.every(q => near(q.stunT, 4) && q.netT > 0) && !(lonely.netT > 0), 'Sieć: największa grupa stoi 4 s');
start('pirates'); const pt2 = buildNearRoad('archer'); give('siec'); quiet(7);
const caught = walker(roadNear(pt2), { hp: 1e9, max: 1e9 }); pt2.cd = 1e9; GAME.skill('siec'); pt2.cd = 0; run(0.04); pt2.cd = 1e9; run(1);
ok(near(lost(caught), GAME.stats(pt2).dmg * 1.25, 1), 'w sieci +25% obrażeń od wież (' + (lost(caught) / GAME.stats(pt2).dmg).toFixed(2) + ')');

start('pirates'); give('salwa'); quiet(5);
const row = [-1.6, -0.5, 0.5, 1.6].map(k => walker(midD() + 2 + k));
GAME.skill('salwa', { x: GAME.pathPos(midD() + 2).x, y: GAME.pathPos(midD() + 2).y });
ok(S().pending.filter(q => q.k === 'ball').length === 8, 'Salwa: 8 kul');
run(0.55); const hitEarly = row.filter(q => lost(q) > 0).length;
run(1.6); ok(row.every(q => lost(q) > 0) && hitEarly < 4 && S().pending.length === 0, 'kule uderzają po kolei wzdłuż odcinka');

start('pirates'); give('zaloga'); quiet(5);
const gate1 = walker(nearCastle(1), { hp: 1e9, max: 1e9 }), away = walker(2, { hp: 1e9, max: 1e9 });
GAME.skill('zaloga'); let stunned = 0, prev = 0;
for (let k = 0; k < 240; k++) { GAME.update(1 / 30); if (gate1.stunT > prev + 0.1) stunned++; prev = gate1.stunT; }
ok(lost(gate1) > dmgOf('zaloga', 5) * 14 && lost(away) === 0 && stunned >= 4 && stunned <= 6, 'Załoga: butelki przy zamku, co trzecia ogłusza (' + stunned + ')');

// ---------- koniec fali czyści wszystko ----------
start('forest'); give('pszczoly', 'zarodniki'); quiet(3); walker(midD()); GAME.skill('pszczoly'); GAME.skill('zarodniki'); S().enemies = []; S().spawnQ = []; run(0.2);
ok(S().phase === 'build' && !S().swarms.length && !S().bushes.length && !S().thralls.length, 'po fali nie zostają roje ani krzaki');

// ---------- punkty za każdą falę ----------
start('crown'); quiet(3);
const pw = walker(midD(), { hp: 1, max: 1, pts: 30 }); pw.burn.push({ dps: 100, t: 1, total: 1 }); run(0.1);
ok(S().byWave[2] && S().byWave[2][0] === 30, 'punkty za pokonanego trafiają do fali 3');
S().spawnQ = []; S().gold = 1000; run(0.3);
const waveRowNow = S().byWave[2];
ok(S().phase === 'build' && waveRowNow[1] > 0 && waveRowNow[2] > 0 && waveRowNow[3] > 0, 'po fali dochodzą HP, czas i złoto: ' + waveRowNow.join(' '));
const waveSum = S().byWave.reduce((a, r) => a + (r ? r.reduce((x, y) => x + y, 0) : 0), 0);
ok(waveSum === S().score, 'suma fal równa wynikowi: ' + waveSum + ' i ' + S().score);
const kept = GAME.save(); GAME.load(kept);
ok(JSON.stringify(S().byWave[2]) === JSON.stringify(waveRowNow), 'punkty fal zostają w zapisie');
const older = JSON.parse(kept); delete older.byWave; GAME.load(JSON.stringify(older));
ok(Array.isArray(S().byWave) && !S().byWave[2], 'starszy zapis wczytuje się bez punktów fal');

// ---------- odblokowywanie zamków ----------
const U = DATA.UNLOCK, rewards = U.total.map(q => q.castle).concat(U.single.castle), empty = { total: 0, open: {} };
ok(rewards.length === 4 && new Set(rewards).size === 4 && rewards.every(id => DATA.FACTIONS.some(f => f.id === id)), '4 różne zamki do odblokowania');
ok(DATA.FACTIONS.filter(f => GAME.castleLocked(empty, f.id)).length === 4, 'na start 4 zamknięte, 4 otwarte');
ok(U.total.map(q => q.at).join() === '50000,200000,500000' && U.single.at === 28000, 'progi');
let r1 = GAME.unlockApply(empty, 'hard', 4325);
ok(r1.gain === 8650 && r1.progress.total === 8650 && r1.fresh.length === 0, 'Trudny liczy się ×2');
ok(GAME.unlockApply(empty, 'easy', 4325).gain === 2163 && GAME.unlockApply(empty, 'normal', 4325).gain === 4325 && GAME.unlockApply(empty, 'hardcore', 4325).gain === 12975, 'mnożniki ×0,5 / ×1 / ×3');
ok(empty.total === 0 && !Object.keys(empty.open).length, 'liczenie nie zmienia podanego postępu');
r1 = GAME.unlockApply({ total: 49000, open: {} }, 'normal', 1000);
ok(r1.fresh.join() === U.total[0].castle && !GAME.castleLocked(r1.progress, U.total[0].castle), 'próg 50 000 otwiera pierwszy');
ok(GAME.unlockApply(r1.progress, 'normal', 1000).fresh.length === 0, 'otwarty nie pojawia się drugi raz');
ok(GAME.unlockApply({ total: 0, open: {} }, 'normal', 600000).fresh.join() === U.total.map(q => q.castle).join(), 'trzy za sumę po kolei, czwarty nie na Normalnym');
ok(GAME.unlockApply(empty, 'normal', 40000).fresh.indexOf(U.single.castle) < 0 && GAME.unlockApply(empty, 'easy', 90000).fresh.indexOf(U.single.castle) < 0, 'czwarty nigdy na Łatwym ani Normalnym');
r1 = GAME.unlockApply(empty, 'hard', 14000);
ok(r1.fresh.join() === U.single.castle && GAME.castleLocked(r1.progress, U.total[0].castle), 'czwarty osobno: 14 000 na Trudnym, bez trzech pierwszych');
ok(GAME.unlockApply(empty, 'hard', 13999).fresh.length === 0, 'o 2 punkty za mało');
ok(GAME.unlockApply(empty, 'hardcore', 9334).fresh.join() === U.single.castle, 'na Hardcore wystarczy 9 334');
ok(GAME.unlockApply(null, 'normal', 100).progress.total === 100, 'brak zapisu postępu');

console.log('sprawdzeń:', checks, '| błędów:', errors);
process.exit(errors ? 1 : 0);
