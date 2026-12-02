// Sprawdza nowe frakcje wrogów: dane, komplet grafik i działanie każdej cechy.
// Użycie: node tests/demo-wrogowie.js   (musi dać "błędów: 0"); FRAKCJE="kitchen,coven" sprawdza tylko wybrane
const fs = require('fs');
const path = require('path');
const DATA = require(path.join('..', 'demo', 'data.js'));
const GAME = require(path.join('..', 'demo', 'game.js'));
let errors = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { errors++; console.log('BŁĄD:', m); } };
const S = () => GAME.S;
const OLD = ['aliens', 'night', 'horde', 'machines', 'circus'];
const ONLY = process.env.FRAKCJE ? process.env.FRAKCJE.split(',') : null;
const NEW = DATA.ENEMY_FACTIONS.filter(f => !OLD.includes(f.id) && (!ONLY || ONLY.includes(f.id)));
const has = id => NEW.some(f => f.id === id);

// ---------- dane ----------
ok(new Set(DATA.ENEMY_FACTIONS.map(f => f.id)).size === DATA.ENEMY_FACTIONS.length, 'różne id frakcji wrogów');
for (const f of DATA.ENEMY_FACTIONS) {
  ok(f.names.length === 9 && new Set(f.names).size === 9, f.id + ': 9 różnych nazw');
  ok(!!f.n && !!f.d && f.hp > 0.3 && f.hp <= 1.5, f.id + ': nazwa, opis i mnożnik HP');
}
ok(NEW.every(f => f.mech && f.t), 'każda nowa frakcja ma cechę z liczbami');
ok(new Set(NEW.map(f => f.mech)).size === NEW.length, 'każda nowa frakcja ma inną cechę');
ok(new Set(DATA.ENEMY_FACTIONS.flatMap(f => f.names)).size >= DATA.ENEMY_FACTIONS.length * 9 - 6, 'nazwy między frakcjami prawie się nie powtarzają');

// ---------- grafiki ----------
const load = (...files) => new Function(files.map(f => fs.readFileSync(path.join(__dirname, '..', 'demo', f), 'utf8')).join('\n') + '\nreturn ASSETS')();
const A = load('assets.js', 'assets-enemies.js');
for (const f of DATA.ENEMY_FACTIONS.filter(f => OLD.includes(f.id)).concat(NEW)) {
  let missing = 0, outside = 0;
  for (let si = 0; si < 9; si++) for (const d of ['d', 'r', 'u']) for (let k = 0; k < 6; k++) {
    const s = A.s['e_' + f.id + '_' + si + '_' + d + '_' + k];
    if (!s) missing++;
    else if (!(s[0] >= 0 && s[0] < A.pages.length && s[3] > 4 && s[4] > 4 && s[1] + s[3] <= 2048 && s[2] + s[4] <= 2048)) outside++;
  }
  ok(!missing && !outside, f.id + ': komplet 162 klatek (brak ' + missing + ', złe ' + outside + ')');
}
for (const f of NEW) {
  const pages = (A.lazy || {})[f.id] || [];
  ok(pages.length > 0, f.id + ': własne arkusze wczytywane na żądanie');
  const own = Object.keys(A.s).filter(n => n.startsWith('e_' + f.id + '_'));
  ok(own.every(n => pages.includes(A.s[n][0])), f.id + ': wszystkie klatki na własnych arkuszach');
}

// ---------- mapy frakcji: każda frakcja ma swoją, z własną przeszkodą i ozdobami ----------
{
  const maps = DATA.ENEMY_FACTIONS.map(f => f.map), M = load('assets.js', 'assets-enemies.js', 'assets-maps.js', 'assets-maps2.js', 'assets-castles.js', 'assets-przeszkody.js', 'assets-pola.js');
  ok(DATA.THEMES.length === DATA.ENEMY_FACTIONS.length && new Set(maps).size === maps.length && maps.every(id => DATA.THEMES.some(t => t.id === id)), 'mapy: po jednej dla każdej frakcji, żadna się nie powtarza');
  ok(new Set(DATA.THEMES.map(t => t.n)).size === DATA.THEMES.length, 'mapy: różne nazwy');
  for (const t of DATA.THEMES) {
    ok(t.obst && t.obst.n && !!M.s[t.obst.spr], t.id + ': przeszkoda ma nazwę i grafikę');
    const bad = [0, 1, 2, 3, 4].filter(i => { const s = M.s['d_' + t.id + '_' + i]; return !s || !(s[0] < M.pages.length && s[3] > 4 && s[4] > 4); });
    ok(!bad.length && t.dk > 0 && t.dk <= 1, t.id + ': 5 ozdób (brak ' + bad.join() + ')');
  }
  ok(Object.keys(M.lazy || {}).length === Object.keys(A.lazy || {}).length, 'mapy: nie gubią arkuszy wrogów wczytywanych na żądanie');
  let wrong = 0, stuck = 0;
  for (let seed = 1; seed <= 300; seed++) {
    GAME.newGame({ faction: 'crown', diff: 'normal', seed });
    if (S().theme.id !== S().ef.map) wrong++;
    for (const key of Object.keys(S().fields)) if (S().fields[key] === 'rock') {
      const [c, r] = key.split(',').map(Number);
      if (GAME.cellState(c, r) !== S().theme.obst.n + ': tu nie można budować') stuck++;
    }
  }
  ok(!wrong, 'mapy: w nowej grze mapa zawsze należy do wylosowanej frakcji (' + wrong + ')');
  ok(!stuck, 'mapy: przeszkoda blokuje budowę i komunikat podaje jej nazwę (' + stuck + ')');
  GAME.newGame({ faction: 'crown', diff: 'normal', seed: 11, enemy: 'coven' });
  const old = JSON.parse(GAME.save());
  old.theme = 'meadow';                                    // zapis sprzed przypisania map
  GAME.load(JSON.stringify(old));
  ok(S().theme.id === 'coven' && S().ef.id === 'coven', 'mapy: starszy zapis z inną mapą dostaje mapę swojej frakcji');
}

// ---------- nowy wygląd map (mapy2.js): opis, sprite'y i malowanie na każdej trasie ----------
{
  const M2 = load('assets.js', 'assets-enemies.js', 'assets-maps.js', 'assets-maps2.js', 'assets-castles.js', 'assets-przeszkody.js', 'assets-pola.js');
  global.window = global; global.ASSETS = M2;
  const canvasStub = () => ({ width: 0, height: 0, getContext: () => ({ putImageData(im) { this.last = im; }, drawImage() { }, getImageData: () => ({ data: new Uint8ClampedArray(4) }), save() { }, restore() { } }) });
  global.document = { createElement: canvasStub };
  global.ImageData = class { constructor(d, w, h) { this.data = d; this.width = w; this.height = h; } };
  const MAPY2 = new Function(fs.readFileSync(path.join(__dirname, '..', 'demo', 'mapy2.js'), 'utf8') + '\nreturn MAPY2')();
  const specIds = Object.keys(M2.m2.spec);
  ok(specIds.length === 13, 'mapy2: opis 13 map (' + specIds.length + ')');
  ok(DATA.THEMES.filter(t => !specIds.includes(t.id)).map(t => t.id).sort().join() === 'furniture,haunted', 'mapy2: poza opisem tylko wycofane mapy');
  const synth = n => { const d = new Uint8ClampedArray(n * n * 4); for (let i = 0; i < d.length; i++) d[i] = i % 4 === 3 ? 255 : 60 + ((i * 2654435761) >>> 24) % 120; return { n, d, lv: {} }; };
  for (const id of specIds) {
    const sp = M2.m2.spec[id], th = DATA.THEMES.find(t => t.id === id);
    ok(M2.m2.tile[id] && M2.m2.tile[id].length === 2 && M2.m2.tile[id].every(u => /^data:image\/webp;base64,/.test(u)), id + ': kafel podłoża i drogi');
    const names = ['d_' + id + '_0', 'd_' + id + '_1', 'd_' + id + '_2', 'd_' + id + '_3', 'd_' + id + '_4', th && th.obst.spr];
    for (let i = 0; i < sp.nk; i++) names.push('m2_' + id + '_k' + i);
    for (let i = 0; i < sp.np; i++) names.push('m2_' + id + '_p' + i);
    for (let i = 0; i < sp.ng; i++) names.push('m2_' + id + '_g' + i);
    if (sp.pl) names.push('m2_' + id + '_pl');
    const bad = names.filter(n => { const s = M2.s[n]; return !s || !(s[0] < M2.pages.length && s[3] > 2 && s[4] > 2 && s[5] >= 0 && s[6] >= 0 && s[5] <= s[3] + 40); });
    ok(sp.nk >= 8 && sp.np >= 5 && !bad.length, id + ': kamyki, kępy, ozdoby i przeszkoda w arkuszach (brak ' + bad.slice(0, 3).join() + ')');
    MAPY2.inject(id, synth(64), synth(64));
    let drawn = 0, wrongName = 0, fail = '', flat = 0;
    for (let seed = 1; seed <= 3; seed++) {
      GAME.newGame({ faction: 'crown', diff: 'normal', seed: 40 + seed, theme: id, enemy: DATA.ENEMY_FACTIONS.find(f => f.map === id).id });
      const res = seed === 1 ? 1 : 0.4, cv = canvasStub(), g = cv.getContext('2d');
      g.getTransform = () => ({ a: res, b: 0 });
      let img = null;
      global.document.createElement = () => { const c = canvasStub(), gc = c.getContext; c.getContext = () => { const x = gc(); const pi = x.putImageData; x.putImageData = im => { img = im; }; return x; }; return c; };
      try {
        ok(MAPY2.paint(g, id, S().road.cells, S().seed, { x0: -350, y0: 0, x1: 1630, y1: 790 }, { res, spr: (gg, name) => { drawn++; if (!M2.s[name]) wrongName++; } }) === true, id + ': malowanie kończy się powodzeniem');
      } catch (e) { fail = e.message; }
      global.document.createElement = canvasStub;
      if (img) { let lo = 255, hi = 0; for (let i = 0; i < img.data.length; i += 4 * 97) { lo = Math.min(lo, img.data[i]); hi = Math.max(hi, img.data[i]); } if (hi - lo < 20) flat++; }
    }
    ok(!fail, id + ': malowanie bez błędu ' + fail);
    ok(drawn > 150 && !wrongName, id + ': kamyki, kępy i płoty rysowane z istniejących arkuszy (' + drawn + ', złe ' + wrongName + ')');
    ok(!flat, id + ': podłoże nie jest jednolite');
  }
  delete global.window; delete global.ASSETS; delete global.document; delete global.ImageData;
}

// ---------- wspólne narzędzia ----------
const start = (enemy, o) => GAME.newGame(Object.assign({ faction: 'crown', diff: 'normal', seed: 5, theme: DATA.ENEMY_FACTIONS.find(f => f.id === enemy).map, enemy }, o || {}));
const run = sec => { for (let i = 0; i < Math.round(sec * 30); i++) GAME.update(1 / 30); };
/* fala bez wrogów z kolejki: test sam ustawia postacie */
function arena(enemy, o) {
  start(enemy, o);
  S().wave = 11;
  GAME.startWave();
  S().spawnQ = [{ ui: 0, gap: 999 }]; S().spawnT = 999;
  S().castle.atk = 1e9;
}
function unit(ui, d, extra) {
  const u = DATA.UNITS[ui], p = GAME.pathPos(d);
  const e = Object.assign({ eid: 5e6 + Math.floor(Math.random() * 1e9), si: ui, cls: u.cls, boss: null, name: S().ef.names[ui], d, x: p.x, y: p.y, dir: 'r', flip: false, hp: 1000, max: 1000, spd: 0.5, r: u.r,
    gold: 10, pts: 10, xp: 1, dmg: u.dmg, res: null, splashRes: 0, sh: 0, shMax: 0, heal: false, rage: false, split: false, burn: [], poisonT: 0, pdps: 0, shred: 0, slow: 0, slowT: 0, stunT: 0, crackT: 0, rotT: 0, weakT: 0, boomT: 0, inv: 0,
    flash: 0, acc: 0, numT: 0, walk: 0, dead: false, mark: 0, tolled: false, moltenT: 0, warped: false, pulls: 0, combo: 0, near: 0, shortT: 0, hasteT: 0, rootT: 0, blessT: 0, ghosts: 0, smoked: false, castT: 0 }, extra || {});
  S().enemies.push(e);
  return e;
}
const alive = () => S().enemies.filter(e => !e.dead);

// ---------- Wściekła kuchnia: Zestaw obiadowy ----------
if (NEW.some(f => f.id === 'kitchen')) {
  const T = DATA.ENEMY_FACTIONS.find(f => f.id === 'kitchen').t;
  arena('kitchen');
  unit(0, 6, { gold: 7, dmg: 1 }); unit(0, 5.5); unit(2, 5, { max: 3000, hp: 2500, dmg: 2, gold: 18 });
  run(T.hold - 0.3);
  ok(alive().length === 3, 'Zestaw: nie od razu');
  run(0.7);
  let a = alive();
  ok(a.length === 1 && a[0].combo === 3, 'Zestaw: trzech łączy się w jednego, jest ' + a.length);
  ok(a.length === 1 && Math.abs(a[0].max - 5000 * T.keep) < 1 && Math.abs(a[0].hp - 4500 * T.keep) < 40, 'Zestaw: suma HP ' + (a[0] && [a[0].hp, a[0].max]));
  ok(a.length === 1 && a[0].dmg === 4 && a[0].gold === 35 && a[0].pts === 30 && a[0].si === 2, 'Zestaw: suma obrażeń, złota i punktów, obrazek największego');
  const kills = S().kills; a[0].hp = 0.001; a[0].burn = [{ dps: 999, t: 1, total: 1 }]; run(0.1);
  ok(S().kills === kills + 3, 'Zestaw liczy się jak trzech pokonanych');
  // spowolnieni i rój się nie łączą
  arena('kitchen');
  unit(0, 6); unit(0, 5.5, { slowT: 99, slow: 0.25 }); unit(0, 5);
  run(T.hold + 1);
  ok(alive().length === 3, 'Zestaw: spowolniony przerywa łączenie');
  arena('kitchen');
  unit(3, 6); unit(3, 5.7); unit(3, 5.4);
  run(T.hold + 1);
  ok(alive().length === 3, 'Zestaw: Rój się nie łączy');
  // zbyt rozciągnięta kolumna
  arena('kitchen');
  unit(0, 8); unit(0, 6.5); unit(0, 5);
  run(T.hold + 1);
  ok(alive().length === 3, 'Zestaw: zbyt daleko od siebie');
  // przerwa między zestawami
  arena('kitchen');
  for (let i = 0; i < 6; i++) unit(0, 8 - i * 0.45);
  run(T.hold + 0.4);
  ok(alive().length === 4, 'Zestaw: naraz powstaje jeden, jest ' + alive().length);
  run(T.every + 0.2);
  ok(alive().length === 2, 'Zestaw: drugi po przerwie, jest ' + alive().length);
  // inne frakcje się nie łączą
  arena('aliens');
  unit(0, 6); unit(0, 5.6); unit(0, 5.2);
  run(T.hold + 1);
  ok(alive().length === 3, 'Kosmici się nie łączą');
}

// ---------- pomocnicze dla wież ----------
function freeCellNear(d, wanted) {
  const p = GAME.pathPos(d);
  const cells = [];
  for (let c = 0; c < 16; c++) for (let r = 0; r < 9; r++) if (!GAME.cellState(c, r)) cells.push([c, r, Math.hypot(c - p.x, r - p.y)]);
  cells.sort((a, b) => Math.abs(a[2] - wanted) - Math.abs(b[2] - wanted));
  return cells[0];
}
function tower(type, d, wanted) {
  S().gold = 9999;
  const c = freeCellNear(d, wanted);
  const t = GAME.build(type, c[0], c[1]);
  ok(!!t, 'wieża ' + type + ' postawiona');
  return t;
}
const dist = (t, e) => Math.hypot(t.c - e.x, t.r - e.y);
const info = id => DATA.ENEMY_FACTIONS.find(f => f.id === id).t;
const doomed = { hp: 0.0001, poisonT: 1, pdps: 99 };

// ---------- Dyniogłowi: wybuchowe głowy ----------
if (has('pumpkin')) {
  const T = info('pumpkin');
  arena('pumpkin');
  const t = tower('archer', 8, 1); t.cd = 1e9;
  unit(0, 8 - T.roll, Object.assign({}, doomed)); run(0.1);
  ok(S().bombs.length === 1, 'Dynia: po pokonanym zostaje głowa, jest ' + S().bombs.length);
  const d0 = S().bombs[0] && S().bombs[0].d; run(0.5);
  ok(S().bombs[0] && S().bombs[0].d > d0, 'Dynia toczy się dalej');
  run(T.fuse - 0.5);
  ok(!S().bombs.length && t.off > 0, 'Dynia wybucha i ogłusza wieżę, off=' + t.off);
  const prey = unit(0, 8, { hp: 1e6, max: 1e6, spd: 0 });
  t.cd = 0; S().shots = []; run(0.4);
  ok(!S().shots.length && prey.hp === 1e6, 'ogłuszona wieża nie strzela');
  run(T.stun);
  ok(!(t.off > 0) && prey.hp < 1e6, 'po chwili znów strzela');
  arena('pumpkin');
  unit(0, 6, { hp: 0.0001, burn: [{ dps: 999, t: 1, total: 1 }] }); run(0.1);
  ok(!S().bombs.length, 'płonący nie zostawia dyni');
  unit(3, 6, Object.assign({}, doomed)); run(0.1);
  ok(!S().bombs.length, 'Rój nie zostawia dyni');
}

// ---------- Ekranogłowi: zakłócenia ----------
if (has('screens')) {
  const T = info('screens');
  arena('screens');
  const t = tower('archer', 8, 1); t.cd = 1e9;
  const base = GAME.stats(t).range;
  const g = unit(0, 8, { spd: 0 }); run(0.1);
  ok(Math.abs(GAME.stats(t).range - base) < 1e-9, 'zwykły wróg nie zakłóca');
  g.dead = true;
  const e = unit(2, 8, { spd: 0, hp: 1e6, max: 1e6 }); run(0.1);
  ok(dist(t, e) <= T.r && Math.abs(GAME.stats(t).range - base * (1 - T.cut)) < 1e-9, 'Ekran skraca zasięg: ' + GAME.stats(t).range + ' z ' + base);
  ok(GAME.stats(t).notes.some(n => n.startsWith('Zakłócenia')), 'opis wieży mówi o zakłóceniach');
  t.path = 'bolt'; t.level = 1; t.cd = 0; run(0.6);
  ok(e.shortT > 0 && !GAME.jammed(t), 'piorun robi zwarcie i zakłócenie znika, shortT=' + e.shortT);
}

// ---------- Meblowy bunt: barykada ----------
if (has('furniture')) {
  const T = info('furniture');
  arena('furniture');
  const w = unit(2, 8, Object.assign({ spd: 0 }, doomed)); run(0.1);
  ok(S().wrecks.length === 1 && w.dead, 'Meble: opancerzony zostawia wrak');
  const behind = unit(0, 7.3, { hp: 1e6, max: 1e6, spd: 0 }), ahead = unit(0, 8.7, { hp: 1e6, max: 1e6, spd: 0 });
  const t = tower('archer', 8, 1);

  const hurt = target => {
    S().shots = []; S().enemies = [target]; target.hp = 1e6; S().wrecks.forEach(x => { x.t = 99; });
    t.cd = 0; run(0.05); t.cd = 1e9; run(0.8);
    return 1e6 - target.hp;
  };
  const a = hurt(behind), b = hurt(ahead);
  ok(a > 0 && b > 0 && Math.abs(a / b - (1 - T.cut)) < 0.08, 'wrak osłania idącego za nim: ' + a.toFixed(0) + ' wobec ' + b.toFixed(0));
  S().wrecks.forEach(x => { x.t = T.time; }); S().enemies = [unit(0, 3, { spd: 0, hp: 1e6, max: 1e6 })];
  run(T.time + 0.1);
  ok(!S().wrecks.length, 'wrak znika');
  arena('furniture');
  unit(0, 8, Object.assign({}, doomed)); run(0.1);
  ok(!S().wrecks.length, 'zwykły wróg nie zostawia wraku');
}

// ---------- Zimowa zemsta: zimna krew ----------
if (has('winter')) {
  const T = info('winter');
  const measure = enemy => {
    arena(enemy);
    const t = tower('archer', 8, 1.5); t.path = 'frost'; t.level = 1; t.cd = 0;
    const e = unit(0, 7.4, { hp: 1e6, max: 1e6, spd: 0.3 }); run(1);
    t.cd = 1e9; run(0.3);
    const d0 = e.d; run(0.5);
    return { v: (e.d - d0) / 0.5, e };
  };
  const cold = measure('winter');
  ok(cold.e.hasteT > 0 && !(cold.e.slowT > 0) && Math.abs(cold.v - 0.3 * (1 + T.haste)) < 0.01, 'Mróz przyspiesza: ' + cold.v.toFixed(3));
  const plain = measure('aliens');
  ok(plain.e.slowT > 0 && plain.v < 0.29, 'Kosmitów mróz spowalnia: ' + plain.v.toFixed(3));
  const burn = enemy => { arena(enemy); const e = unit(0, 6, { hp: 1000, max: 1000, spd: 0, burn: [{ dps: 100, t: 2, total: 2 }] }); run(1); return 1000 - e.hp; };
  ok(Math.abs(burn('winter') / burn('aliens') - T.fire) < 0.02, 'Ogień rani ich mocniej');
}

// ---------- Gniew lasu: zakorzenienie ----------
if (has('wildwood')) {
  const T = info('wildwood');
  arena('wildwood');
  const e = unit(2, 6, { hp: 1e6, max: 1e6, castT: 0.3 }), g = unit(0, 6.6, { hp: 1e6, max: 1e6, spd: 0, castT: 0 });
  run(0.6);
  ok(e.rootT > 0 && !(g.rootT > 0), 'zakorzenia się tylko opancerzony lub tarczownik');
  const d0 = e.d; run(0.5);
  ok(Math.abs(e.d - d0) < 1e-6, 'zakorzeniony stoi');
  const t = tower('archer', 6.3, 1.2); S().shots = []; t.cd = 0; run(0.05);
  ok(S().shots.length > 0 && S().shots[0].tg === e, 'zakorzeniony ściąga strzały, choć drugi jest dalej na drodze');
  S().towers = []; S().shots = [];
  run(T.time);
  ok(!(e.rootT > 0), 'po chwili rusza dalej');
  e.rootT = 0; e.castT = 0; e.d = 6; run(0.1); ok(e.rootT > 0, 'po przerwie wrasta znowu');
  e.burn = [{ dps: 1, t: 3, total: 3 }]; run(0.1);
  ok(!(e.rootT > 0), 'ogień przerywa zakorzenienie');
  e.castT = 0; run(0.2);
  ok(!(e.rootT > 0), 'płonący nie może się zakorzenić');
  /* zwykły strzał (tu: zamku) słabnie, a umiejętność omija ten pancerz jak każdą odporność */
  const shot = root => { arena('wildwood'); S().mods.crit = 0; const x = unit(2, S().road.len - 0.6, { hp: 1e6, max: 1e6, spd: 0, castT: 1e9, rootT: root }); S().castle.atk = 0; run(1 / 30); return 1e6 - x.hp; };
  ok(shot(0) > 0 && Math.abs(shot(5) / shot(0) - (1 - T.armor)) < 0.01, 'zakorzeniony dostaje mniej obrażeń');
  const anvil = root => { arena('wildwood', { faction: 'forge' }); const x = unit(2, 6, { hp: 1e6, max: 1e6, spd: 0, castT: 1e9, rootT: root }); S().abil = ['kowadlo']; GAME.skill('kowadlo', { x: x.x, y: x.y }); run(1); return 1e6 - x.hp; };
  ok(anvil(0) > 0 && Math.abs(anvil(5) - anvil(0)) < 0.01, 'umiejętność omija pancerz zakorzenionego');
}

// ---------- Nawiedzone rzeczy: przeskok ducha ----------
if (has('haunted')) {
  const T = info('haunted');
  arena('haunted');
  const a = unit(0, 6, Object.assign({ max: 800, spd: 0 }, doomed)), b = unit(0, 6.8, { max: 1000, hp: 700, spd: 0 }), far = unit(0, 12, { spd: 0 });
  run(0.1);
  ok(a.dead && Math.abs(b.max - (1000 + 800 * T.share)) < 1 && Math.abs(b.hp - (700 + 800 * T.share)) < 1 && b.ghosts === 1, 'duch wchodzi w sąsiada: ' + b.max + ' ' + b.hp);
  ok(far.max === 1000 && !far.ghosts, 'za daleki nie dostaje ducha');
  for (let i = 0; i < 3; i++) { unit(0, 6.9, Object.assign({ spd: 0 }, doomed)); run(0.1); }
  ok(b.ghosts === T.max, 'najwyżej ' + T.max + ' duchy na jednego, jest ' + b.ghosts);
  arena('haunted');
  const boss = unit(0, 6.5, { boss: 'slow', cls: 'boss', spd: 0 });
  unit(0, 6, Object.assign({}, doomed)); run(0.1);
  ok(!boss.ghosts, 'boss nie przyjmuje duchów');
}

// ---------- Sabat czarownic: klątwa żaby ----------
if (has('coven')) {
  const T = info('coven');
  arena('coven');
  const t = tower('archer', 8, 1); t.cd = 1e9;
  const w = unit(2, 8, { spd: 0, hp: 1e6, max: 1e6, castT: 0.4 });
  run(0.2); ok(!(t.frogT > 0), 'jeszcze nie czaruje');
  run(0.4); ok(t.frogT > 0, 'Kocioł zamienia wieżę w żabę');
  ok(GAME.stats(t).notes.some(n => n.startsWith('Żaba')), 'opis wieży mówi o żabie');
  t.cd = 0; S().shots = []; run(0.4); ok(!S().shots.length && w.hp === 1e6, 'żaba nie strzela');
  run(T.time); ok(!(t.frogT > 0) && w.hp < 1e6, 'wieża wraca i strzela');
  w.castT = 0; run(0.2); ok(!(t.frogT > 0), 'przez chwilę nie można jej zakląć ponownie');
  t.frogImm = 0; w.castT = 0; w.stunT = 2; run(0.3); ok(!(t.frogT > 0), 'ogłuszony nie czaruje');
  arena('coven');
  const t2 = tower('archer', 8, 1); t2.cd = 1e9; unit(0, 8, { spd: 0, castT: 0 }); run(0.5);
  ok(!(t2.frogT > 0), 'zwykła czarownica nie rzuca klątwy');
}

// ---------- Klan cienia: zasłona dymna ----------
if (has('shadow')) {
  const T = info('shadow');
  arena('shadow');
  const e = unit(2, 8, { spd: 0, hp: 1000, max: 1000 });
  run(0.2); ok(!S().clouds.length, 'zdrowy nie rzuca dymu');
  e.hp = 1000 * T.at - 1; run(0.1);
  ok(S().clouds.length === 1, 'ranny rzuca dym');
  const t = tower('archer', 8, 1); t.cd = 0; S().shots = []; const hp = e.hp; run(0.8);
  ok(!S().shots.length && e.hp === hp, 'wieża nie celuje w dym');
  S().towers = [];
  const mill = tower('windmill', 8, 1); mill.cd = 0; run(0.2);
  ok(e.hp < hp, 'Wiatrak (obszarówka) trafia mimo dymu');
  S().towers = []; run(T.time);
  ok(!S().clouds.length, 'dym się rozwiewa');
  e.hp = 100; run(0.2); ok(!S().clouds.length, 'każdy rzuca dym tylko raz');
  arena('shadow', { faction: 'forge' });
  const z = unit(2, 6, { spd: 0, hp: 500, max: 1000 }); run(0.1);
  S().abil = ['kowadlo'];
  const h0 = z.hp;
  ok(S().clouds.length === 1 && GAME.skill('kowadlo', { x: z.x, y: z.y }), 'Kowadło można rzucić w dym');
  run(1);
  ok(z.hp < h0, 'umiejętność trafia w dym');
}

// ---------- Święta krucjata: błogosławieństwo ----------
if (has('crusade')) {
  const T = info('crusade');
  arena('crusade');
  const priest = unit(1, 6, { spd: 0, castT: 0.3 }), a = unit(0, 6.9, { spd: 0, hp: 500 }), b = unit(0, 5.4, { spd: 0, hp: 500 });
  run(0.5);
  ok(a.inv > 0 && a.blessT > 0 && !(b.inv > 0) && !(priest.inv > 0), 'Kapłan błogosławi sąsiada z przodu, nie siebie');
  a.burn = [{ dps: 300, t: 0.8, total: 0.8 }]; const hp = a.hp; run(0.5);
  ok(a.hp === hp, 'błogosławiony jest nietykalny');
  run(T.time);
  ok(!(a.inv > 0), 'nietykalność mija');
  arena('crusade');
  unit(1, 6, { spd: 0, castT: 0, stunT: 2 }); const c = unit(0, 6.5, { spd: 0 }); run(0.3);
  ok(!(c.inv > 0), 'ogłuszony nie błogosławi');
  arena('crusade');
  unit(1, 6, { spd: 0, castT: 0 }); const boss = unit(0, 6.5, { boss: 'slow', cls: 'boss', spd: 0 }); run(0.3);
  ok(!(boss.inv > 0), 'boss nie dostaje błogosławieństwa');
}

// ---------- pełne gry przeciw każdej frakcji: bez błędów, kończą się, zapis działa ----------
for (const f of NEW) for (const castle of Object.keys(DATA.ABILITIES)) {
  start(f.id, { diff: 'easy', seed: 77, faction: castle });
  S().abil = DATA.ABILITIES[castle].map(a => a.id);       // wszystkie naraz: sprawdza styk umiejętności z cechami wrogów
  let steps = 0, bad = 0;
  while (!S().result && steps < 200000) {
    if (S().phase === 'build') {
      const saved = GAME.save();
      if (S().wave === 5) { GAME.load(saved); if (GAME.save() !== saved) bad++; }
      GAME.startWave();
      S().hp = S().hpMax;
    }
    GAME.update(1 / 30); steps++;
    S().hp = Math.max(S().hp, S().hpMax);                  // także boss i zbita grupa naraz nie mogą zburzyć zamku
    if (steps % 30 === 0) for (const e of S().enemies) if (!Number.isFinite(e.hp) || !Number.isFinite(e.d) || !Number.isFinite(e.x) || !Number.isFinite(e.max)) bad++;
    if (steps % 600 === 0) for (const e of S().enemies) e.hp -= e.max * 0.4;      // żeby gra bez wież szła do przodu
    if (steps % 90 === 0) { const e = S().enemies[0]; if (e) { e.hp = 0; e.sh = 0; } for (const id of S().abil) GAME.skill(id); }
  }
  ok(S().result === 'win', f.id + '/' + castle + ': 20 fal kończy się wygraną przy nieśmiertelnym zamku, jest ' + S().result + ', fala ' + S().wave);
  ok(!bad, f.id + '/' + castle + ': bez błędnych liczb i z poprawnym zapisem (' + bad + ')');
}

console.log('sprawdzeń:', checks, '| błędów:', errors);
process.exit(errors ? 1 : 0);
