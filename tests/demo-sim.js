// Bot grający w demo bez przeglądarki: sprawdza błędy i trudność.
// Użycie: node tests/demo-sim.js [gier] [easy,normal,hard,hardcore]
const path = require('path');
const DATA = require(path.join('..', 'demo', 'data.js'));
const GAME = require(path.join('..', 'demo', 'game.js'));
const N = +process.argv[2] || 40;
const diffs = (process.argv[3] || 'easy,normal,hard,hardcore').split(',');
// strojenie: GATE="crown=1.5,forest=2" mnoży siłę bram, HCHP=mnożnik HP w Hardcore
if (process.env.GATE) for (const part of process.env.GATE.split(',')) { const [id, k] = part.split('='); const L = DATA.FACTIONS.find(f => f.id === id).leg; for (const key of ['dmg', 'grate', 'salvo', 'minion', 'bossHit', 'lava']) if (L[key]) L[key] *= +k; }
if (process.env.HCHP) DATA.DIFF.hardcore.hp *= +process.env.HCHP;
// strojenie: TDMG="citadel=1.1" nadpisuje mnożnik obrażeń wież frakcji
if (process.env.TDMG) for (const part of process.env.TDMG.split(',')) { const [id, k] = part.split('='); DATA.FACTIONS.find(f => f.id === id).mods.tdmg = +k; }
// strojenie: SET="forge.hp=3,forge.mods.cost=1.3,pirates.leg.salvo=700" podmienia dowolną liczbę frakcji
if (process.env.SET) for (const part of process.env.SET.split(',')) { const [key, v] = part.split('='); const [id, ...path] = key.split('.'); let o = DATA.FACTIONS.find(f => f.id === id); while (path.length > 1) o = o[path.shift()]; o[path[0]] = +v; }
// strojenie: ASET="crown.katapulty.dmg=90" podmienia liczbę umiejętności
if (process.env.ASET) for (const part of process.env.ASET.split(',')) { const [key, v] = part.split('='); const [id, ab, field] = key.split('.'); DATA.ABILITIES[id].find(a => a.id === ab)[field] = +v; }
// strojenie: HPK=mnożnik HP wrogów
if (process.env.HPK) for (const k in DATA.DIFF) DATA.DIFF[k].hp *= +process.env.HPK;
// wrogowie: ENEMY=kitchen gra tylko przeciw tej frakcji (te same mapy co dla innych), NOTRAIT=1 wyłącza jej cechę,
// EHP=mnożnik HP tej frakcji, TSET="every=6,span=1.5" podmienia liczby cechy, JSON=1 wypisuje jedną linię na poziom trudności
const ENEMY = process.env.ENEMY && DATA.ENEMY_FACTIONS.find(f => f.id === process.env.ENEMY);
if (process.env.ENEMY && !ENEMY) throw new Error('nie ma wrogów ' + process.env.ENEMY);
if (ENEMY && process.env.EHP) ENEMY.hp = +process.env.EHP;
if (ENEMY && process.env.EHC) ENEMY.hcHp = +process.env.EHC;
if (ENEMY && process.env.NOTRAIT) ENEMY.mech = '';
if (ENEMY && process.env.TSET) for (const part of process.env.TSET.split(',')) { const [key, v] = part.split('='); ENEMY.t[key] = +v; }
// premie ścieżka × pole: NOCOMBO=1 zeruje ich liczby (punkt odniesienia), SMART=1 to bot, który zna premie:
// stawia wieże na polach specjalnych (także na złożu) i ulepsza je najpierw. CSET="steel.r.max=0.2" podmienia liczbę premii.
if (process.env.NOCOMBO) for (const p in DATA.COMBO) for (const k in DATA.COMBO[p]) for (const f of ['max', 'step', 'gold', 'cap', 'first', 'dur', 'jump', 'chance', 'share', 'add']) if (f in DATA.COMBO[p][k]) DATA.COMBO[p][k][f] = 0;
if (process.env.CSET) for (const part of process.env.CSET.split(',')) { const [key, v] = part.split('='); const [p, k, f] = key.split('.'); if (!(f in DATA.COMBO[p][k])) throw new Error('nie ma premii ' + key); DATA.COMBO[p][k][f] = +v; }
// liczebność fal: CHP=0.65 mnożnik HP wroga, CN=2 ile razy więcej wrogów, CGAP=0.6 odstępy; DHP="hard=2.3,hardcore=1.9" mnożniki HP poziomów
if (process.env.CHP) DATA.CROWD.hp = +process.env.CHP;
if (process.env.CN) DATA.CROWD.n = +process.env.CN;
if (process.env.CGAP) DATA.CROWD.gap = +process.env.CGAP;
if (process.env.DHP) for (const part of process.env.DHP.split(',')) { const [id, v] = part.split('='); DATA.DIFF[id].hp = +v; }
const SMART = !!process.env.SMART;
const onField = t => t.type !== 'legend' && ['hill', 'power', 'gold'].includes(GAME.S.fields[t.c + ',' + t.r]);
let seed = 1;
Math.random = function () { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function value(type, c, r) {
  const S = GAME.S, d = DATA.TOWERS[type];
  const cov = GAME.coveredCells(c, r, d.range).filter(p => Math.hypot(p[0] - c, p[1] - r) >= (d.min || 0)).length;
  const near = S.towers.filter(t => GAME.footprint(t).some(q => Math.abs(q[0] - c) <= 1 && Math.abs(q[1] - r) <= 1)).length;
  let v = cov + near * 0.4;
  const f = S.fields[c + ',' + r];
  if (SMART && (f === 'hill' || f === 'power' || f === 'gold')) v += 3;
  else if (f === 'hill' || f === 'power') v += 1;
  return v;
}
function bestCell(type) {
  let best = null, bv = -1e9;
  for (let c = 0; c < 16; c++) for (let r = 0; r < 9; r++) {
    if (GAME.cellState(c, r)) continue;
    const v = value(type, c, r) + Math.random() * 0.5;
    if (v > bv) { bv = v; best = [c, r]; }
  }
  return best;
}
/* Jak dobre jest miejsce na bramę: ile wież sięga w jej strefę (Las: ile sięga dalej), Rogatka liczy wieże przy filarach. */
function gateValue(sp) {
  const S = GAME.S, atk = S.f.leg.atk, zone = GAME.zoneCells(sp.k), after = S.road.cells.slice(sp.k + 1);
  const towers = S.towers.filter(t => t.type !== 'legend');
  const reach = (t, cells) => cells.filter(p => Math.hypot(p[0] - t.c, p[1] - t.r) <= GAME.stats(t).range + 0.3).length;
  let v = 0;
  for (const t of towers) {
    if (atk === 'volley') v += Math.min(6, reach(t, after)) * 0.5;
    else v += reach(t, zone) * (atk === 'storm' && t.path === 'frost' ? 2 : 1);
  }
  if (atk === 'toll') {
    const ft = GAME.footprint({ type: 'legend', c: sp.c, r: sp.r, o: sp.o });
    v += 4 * towers.filter(t => ft.some(q => Math.abs(q[0] - t.c) <= 1 && Math.abs(q[1] - t.r) <= 1)).length;
  }
  return v + Math.random() * 0.5;
}
function placeGate(stat) {
  const S = GAME.S;
  let spots = GAME.gateSpots();
  if (!spots.length) {
    // bez miejsca: przestaw (za darmo) wieże, które blokują któreś prawidłowe miejsce
    stat.blocked = (stat.blocked || 0) + 1;
    const mine = S.towers.slice();
    S.towers = [];
    spots = GAME.gateSpots();
    S.towers = mine;
    if (!spots.length) return false;
    const sp = spots[Math.random() * spots.length | 0];
    const ft = GAME.footprint({ type: 'legend', c: sp.c, r: sp.r, o: sp.o });
    for (const t of mine) if (ft.some(q => q[0] === t.c && q[1] === t.r)) {
      let to = null;
      for (let c = 0; c < 16 && !to; c++) for (let r = 0; r < 9 && !to; r++) if (!GAME.cellState(c, r, t) && !ft.some(q => q[0] === c && q[1] === r)) to = [c, r];
      if (to) GAME.move(t, to[0], to[1]);
    }
    spots = GAME.gateSpots();
    if (!spots.length) return false;
  }
  spots.forEach(s => s.v = gateValue(s));
  spots.sort((a, b) => b.v - a.v);
  return !!GAME.build('legend', spots[0].c, spots[0].r);
}
const CARD_RANK = { pt: 70, haste: 55, tdmg: 55, range: 40, kgold: 40, wall: 35, xp: 30, cdr: 30, cheap: 25, gold: 25, dmg: 10 };
/* jak blisko zamku (kratki drogi) musi być wróg, żeby bot użył obrony; domyślnie 2,5 */
const BOT_REACH = { zawor: 3.5, korzenie: 4, portal: 1.5, tarczawiary: 3 };
/* umiejętności na przycisk: bot używa ich jak niezły gracz, bez celowania ręcznego */
function cast() {
  const S = GAME.S, left = e => S.road.len - e.d, many = n => S.enemies.length >= n || S.enemies.some(e => e.boss);
  for (const id of S.abil) {
    if (!GAME.skillReady(id)) continue;
    const a = GAME.ability(id);
    if (a.price && S.gold < a.price + 120) continue;                 // płatnych nie używa, gdy brakuje na budowę
    if (a.type === 'at') { if (many(3)) GAME.skill(id); }
    else if (a.type === 'kl') { if (many(5)) GAME.skill(id); }
    else if (S.enemies.some(e => left(e) < (BOT_REACH[id] || 2.5))) GAME.skill(id);
  }
}
const PREF = { path: { steel: 3, fire: 3.4, frost: 3, bolt: 3, poison: 3.2 } };
function think(stat) {
  const S = GAME.S;
  while (S.castle.pending) {
    let o = GAME.castleOffer();
    // darmowe odświeżenia: szuka umiejętności, dopóki ma wolne miejsce
    while (S.abil.length < 3 && S.cardFree > 0 && !o.some(x => x.kind === 'abil')) { GAME.castleReroll(); o = GAME.castleOffer(); }
    const rank = x => x.kind === 'abil' ? 100 : x.id === 'heal' ? (S.hp < S.hpMax * 0.5 ? 90 : 20) : CARD_RANK[x.id] || 0;
    let bi = 0, bv = -1;
    o.forEach((x, k) => { const v = rank(x) + Math.random() * 15; if (v > bv) { bv = v; bi = k; } });
    if (o[bi].kind === 'abil') stat.abil[o[bi].id] = (stat.abil[o[bi].id] || 0) + 1;
    GAME.castleChoose(bi);
  }
  // budowa: legenda, potem rodzaje, których ma najmniej
  let guard = 0;
  while (guard++ < 20) {
    let types = S.f.tw.concat(['legend']).filter(t => !GAME.buildState(t));
    if (!types.length) break;
    if (GAME.nextWave() >= 15 && GAME.count('legend') === 0) { if (types.includes('legend')) types = ['legend']; else break; }
    types.sort((a, b) => GAME.count(a) - GAME.count(b) || S.f.tw.indexOf(b) - S.f.tw.indexOf(a));
    if (types[0] === 'legend') { if (!placeGate(stat)) break; continue; }
    const cell = bestCell(types[0]);
    if (!cell || !GAME.build(types[0], cell[0], cell[1])) break;
  }
  // punkty: legenda, potem wieża najbliżej pełnego ulepszenia
  guard = 0;
  while (S.points > 0 && guard++ < 40) {
    const list = S.towers.filter(t => GAME.canUpgrade(t));
    if (!list.length) break;
    list.sort((a, b) => (b.type === 'legend') - (a.type === 'legend') || (SMART ? onField(b) - onField(a) : 0) || b.level - a.level);
    const half = S.towers.filter(t => t.level > 0).length;
    let t = list[0];
    if (half < Math.min(4, S.towers.length)) t = (SMART && list.find(x => x.level === 0 && onField(x))) || list.find(x => x.level === 0) || t;
    const o = GAME.offer(t);
    let bi = 0, bs = -1;
    o.forEach((c, i) => { const s = (c.kind === 'path' ? PREF.path[c.id] : 3) + Math.random(); if (s > bs) { bs = s; bi = i; } });
    GAME.choose(t, bi);
    if (t.path) stat.paths[t.path] = (stat.paths[t.path] || 0) + 1;
  }
}
function run(fid, diff, k) {
  GAME.newGame({ faction: fid, diff, seed: 1000 + k * 17, enemy: ENEMY ? ENEMY.id : DATA.ENEMY_FACTIONS[(k >> 2) % DATA.ENEMY_FACTIONS.length].id });          // mapa należy do frakcji wrogów (newGame bierze ją sam)
  const S = () => GAME.S, stat = { paths: {}, abil: {}, dur: [], lost: [] };
  let steps = 0;
  while (!S().result) {
    think(stat);
    (stat.gold = stat.gold || [])[S().wave] = Math.round(S().gold);
    (stat.built = stat.built || [])[S().wave] = S().towers.length;
    const hp0 = S().hp, t0 = S().time;
    GAME.startWave();
    while (S().phase === 'wave' && !S().result) {
      GAME.update(1 / 30);
      cast();
      if (++steps > 2e6) throw new Error('gra się nie kończy, fala ' + S().wave);
    }
    stat.dur[S().wave - 1] = S().time - t0;
    stat.lost[S().wave - 1] = hp0 - S().hp;
    const saved = GAME.save();
    if (saved && S().wave === 7) { GAME.load(saved); if (GAME.save() !== saved) throw new Error('zapis i odczyt dają różne stany'); }
  }
  stat.combo = S().towers.filter(t => t.path && t.level && onField(t)).length;
  return { score: S().score, scoreHp: S().scoreHp, scoreTime: S().scoreTime, scoreGold: S().scoreGold, gate: S().towers.some(t => t.type === 'legend'), res: S().result, wave: S().wave, towers: S().towers.length, enemy: S().ef.id, fid, proc: S().proc || 0, ...stat };
}
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
for (const d of diffs) {
  const all = [];
  // ONLY="citadel,forge" gra tylko wybranymi frakcjami; numer gry wyznacza mapę i wrogów, więc każda frakcja ma te same
  const facs = process.env.ONLY ? DATA.FACTIONS.filter(f => process.env.ONLY.split(',').includes(f.id)) : DATA.FACTIONS.filter(f => (DATA.ABILITIES[f.id] || []).length);
  // FROM=1600 zaczyna od dalszej gry (inne mapy): kilka procesów naraz gra wtedy różne gry, a wyniki JSON=1 można zsumować
  const FROM = +process.env.FROM || 0;
  for (let i = FROM; i < FROM + N; i++) all.push(run(facs[i % facs.length].id, d, Math.floor(i / facs.length)));
  const wins = all.filter(r => r.res === 'win');
  if (process.env.JSON) {
    console.log(JSON.stringify({ d, n: N, enemy: ENEMY ? ENEMY.id : null, wins: wins.length, byFac: facs.map(f => [f.id, all.filter(r => r.fid === f.id).length, all.filter(r => r.fid === f.id && r.res === 'win').length]), byEnemy: [...new Set(all.map(r => r.enemy))].map(e => [e, all.filter(r => r.enemy === e).length, all.filter(r => r.enemy === e && r.res === 'win').length]), win: wins.length / N, wave: avg(all.map(r => r.wave)), early: all.filter(r => r.res === 'lose' && r.wave <= 3).length / N, proc: avg(all.map(r => r.proc)) }));
    continue;
  }
  const grp = key => [...new Set(all.map(r => r[key]))].sort().map(v => { const g = all.filter(r => r[key] === v); return v + ' ' + Math.round(100 * g.filter(r => r.res === 'win').length / g.length) + '%'; }).join(' | ');
  console.log(d.padEnd(8), 'wygrane', wins.length + '/' + N, '(' + Math.round(100 * wins.length / N) + '%)', 'śr. fala', avg(all.map(r => r.wave)).toFixed(1));
  console.log('   frakcje:', grp('fid'));
  const took = {};
  all.forEach(r => Object.keys(r.abil).forEach(id => { const q = took[id] || (took[id] = { n: 0, w: 0 }); q.n++; if (r.res === 'win') q.w++; }));
  console.log('   umiejętności (gry z nią, % wygranych):', Object.keys(took).sort().map(id => id + ' ' + took[id].n + '/' + Math.round(100 * took[id].w / took[id].n) + '%').join(' | '));
  if (wins.length) console.log('   punkty w wygranych (średnio): za pokonanych', Math.round(avg(wins.map(r => r.score - r.scoreHp - r.scoreTime - r.scoreGold))), '| za złoto', Math.round(avg(wins.map(r => r.scoreGold))), '| za HP', Math.round(avg(wins.map(r => r.scoreHp))), '| za czas', Math.round(avg(wins.map(r => r.scoreTime))), '| razem', Math.round(avg(wins.map(r => r.score))));
  console.log('   wrogowie:', grp('enemy'));
  console.log('   wieże z premią ścieżka × pole na końcu gry (średnio):', avg(all.map(r => r.combo)).toFixed(1));
  console.log('   bramy postawione:', all.filter(r => r.gate).length, '| bez wolnego miejsca (przestawianie):', all.filter(r => r.blocked).length, '| porażki w falach 1-3:', all.filter(r => r.res === 'lose' && r.wave <= 3).length);
  console.log('   strata HP na falę:', Array.from({ length: 20 }, (_, w) => avg(all.map(r => r.lost[w]).filter(x => x !== undefined)).toFixed(1)).join(' '));
  const col = key => Array.from({ length: 20 }, (_, w) => Math.round(avg(all.map(r => r[key][w]).filter(x => x !== undefined)))).join(' ');
  console.log('   wolne złoto przed falą:', col('gold'));
  console.log('   wieże przed falą:', col('built'));
  console.log('   czas fali s:', Array.from({ length: 20 }, (_, w) => Math.round(avg(all.map(r => r.dur[w]).filter(x => x !== undefined)))).join(' '), '| walka w wygranych min:', (avg(wins.map(r => r.dur.reduce((a, b) => a + b, 0))) / 60).toFixed(1));
}
