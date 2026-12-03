/* Logika demo Ostatniego Bastionu. Bez DOM: ten sam kod działa w przeglądarce i w bocie testowym (node).
   Współrzędne w kratkach siatki 16 x 9; środek kratki (c, r) to punkt (c, r). */
var GAME = (function (DATA, Roads) {
  'use strict';
  var COLS = 16, ROWS = 9;
  var S = null;

  function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
  function mulberry(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return list[0]; }
  function shuffle(a) { for (var k = a.length - 1; k > 0; k--) { var s = Math.random() * (k + 1) | 0, t = a[k]; a[k] = a[s]; a[s] = t; } return a; }
  function has(t, card) { return t.cards.indexOf(card) >= 0; }
  function fx(o) { if (S.fx.length < 220) { o.t = 0; S.fx.push(o); } }
  /* zdarzenia dla dźwięków i wibracji; odbiera je ui.js (bot je ignoruje) */
  function cue(name) { if (S.ev.length < 40) S.ev.push(name); }
  function say(text, boss) { S.banner = { text: text, t: 0, life: boss ? 3.2 : 2.2, boss: !!boss }; }

  /* ---------- droga i mapa ---------- */
  function buildRoad(nodes) {
    var cells = Roads.cellsOf(nodes), segs = [], len = 0, set = {}, i;
    for (i = 0; i < cells.length; i++) set[cells[i][0] + ',' + cells[i][1]] = 1;
    for (i = 1; i < cells.length; i++) {
      segs.push({ a: cells[i - 1], b: cells[i], s: len });
      len += 1;
    }
    return { nodes: nodes, cells: cells, segs: segs, len: len, set: set, castle: Roads.castleOf(nodes) };
  }
  function pathPos(d) {
    var P = S.road, i = Math.max(0, Math.min(P.segs.length - 1, Math.floor(d))), s = P.segs[i], k = Math.max(0, Math.min(1, d - s.s));
    return { x: s.a[0] + (s.b[0] - s.a[0]) * k, y: s.a[1] + (s.b[1] - s.a[1]) * k, dx: s.b[0] - s.a[0], dy: s.b[1] - s.a[1] };
  }
  /* Tłum: wróg idzie swoim pasem drogi (e.lane = odsunięcie w polach, bossowie i słudzy środkiem). Na zakrętach kierunek odsunięcia
     przechodzi płynnie z odcinka na odcinek, więc nikt nie przeskakuje. O postępie i strefach bram nadal decyduje samo e.d. */
  function lanePos(e) {
    var p = pathPos(e.d);
    if (!e.lane) return p;
    var P = S.road, i = Math.max(0, Math.min(P.segs.length - 1, Math.floor(e.d))), s = P.segs[i], k = Math.max(0, Math.min(1, e.d - s.s));
    var o = P.segs[k < 0.5 ? Math.max(0, i - 1) : Math.min(P.segs.length - 1, i + 1)], m = Math.abs(k - 0.5);      // m: 0 w środku odcinka, 0,5 na styku
    var nx = -(s.b[1] - s.a[1]) * (1 - m) - (o.b[1] - o.a[1]) * m, ny = (s.b[0] - s.a[0]) * (1 - m) + (o.b[0] - o.a[0]) * m;
    p.x += nx * e.lane; p.y += ny * e.lane;
    return p;
  }
  function isCastle(c, r) { return S.road.castle.some(function (p) { return p[0] === c && p[1] === r; }); }
  function genFields(rnd) {
    var cand = [], c, r;
    for (c = 0; c < COLS; c++) for (r = 0; r < ROWS; r++) {
      if (S.road.set[c + ',' + r] || isCastle(c, r)) continue;
      var near = S.road.cells.some(function (p) { return Math.abs(p[0] - c) <= 1 && Math.abs(p[1] - r) <= 1; });
      if (near) cand.push([c, r]);
    }
    var kinds = ['hill', 'hill', 'hill', 'power', 'power', 'gold', 'rock', 'rock'], out = {};
    kinds.forEach(function (k) {
      if (!cand.length) return;
      var p = cand.splice(rnd() * cand.length | 0, 1)[0];
      out[p[0] + ',' + p[1]] = k;
    });
    return out;
  }
  function coveredCells(c, r, range) {
    var out = [];
    S.road.cells.forEach(function (p) { if (p[0] >= 0 && dist(c, r, p[0], p[1]) <= range + 0.3) out.push(p); });
    return out;
  }

  /* ---------- nowa gra ---------- */
  function pickOther(list, last, rnd) {
    var pool = list.filter(function (x) { return x.id !== last; });
    return pool[rnd() * pool.length | 0];
  }
  function newGame(opt) {
    var seed = opt.seed !== undefined ? opt.seed : (Math.random() * 1e9) | 0, rnd = mulberry(seed);
    var f = byId(DATA.FACTIONS, opt.faction), diff = DATA.DIFF[opt.diff] || DATA.DIFF.normal;
    if (!opt.theme) rnd();        // dawne losowanie mapy: liczba nadal jest zużywana, więc ten sam numer gry daje tę samą frakcję i drogę
    var enemy = opt.enemy ? byId(DATA.ENEMY_FACTIONS, opt.enemy) : pickOther(DATA.ENEMY_FACTIONS, opt.lastEnemy, rnd);
    var theme = byId(DATA.THEMES, opt.theme || enemy.map);        // mapa należy do frakcji wrogów (theme podają tylko testy)
    var nodes = opt.nodes || Roads.random(rnd).nodes;
    S = { seed: seed, f: f, did: opt.diff || 'normal', diff: diff, theme: theme, ef: enemy, road: buildRoad(nodes),
      wave: 0, phase: 'build', gold: diff.gold + (f.startGold || 0), points: 0, towers: [], enemies: [], shots: [], patches: [], kegs: [], saws: [], minions: [], fx: [], souls: 0,
      spawnQ: [], spawnT: 0, time: 0, byWave: [], kills: 0, score: 0, scoreHp: 0, scoreTime: 0, scoreGold: 0, sold: 0, fight: 0, real: 0, waveT: 0, par: 0, wn: 0, wt: 0, tid: 1, result: null, banner: null, rerollFree: 1, rerollCost: 60,
      mods: { tdmg: f.mods.tdmg || 1, cost: f.mods.cost || 1, gold: f.mods.gold || 1, hdmg: f.mods.hdmg || 1, crit: f.mods.crit || 0, xp: f.mods.xp || 1 },
      hpMax: 20 + (f.hp || 0), hp: 20 + (f.hp || 0), castle: null, hc: !!diff.hc, ev: [], proc: 0, traitCd: 0, bombs: [], wrecks: [], clouds: [],
      abil: [], bonus: { haste: 0, tdmg: 0, range: 0, cdr: 1, kgold: 0, xp: 0, cheap: 0 }, cardFree: diff.hc ? DATA.CARD_REROLL.hcFree : DATA.CARD_REROLL.free, cardCost: DATA.CARD_REROLL.cost,
      pending: [] };
    resetCasts();
    if (S.hc) S.hp = 1;
    S.fields = genFields(mulberry(seed + 7));
    var cc = S.road.castle;
    S.castle = { x: (cc[0][0] + cc[1][0]) / 2, y: (cc[0][1] + cc[2][1]) / 2, lvl: 1, xp: 0, need: 70, pending: 0, offer: null, got: {}, cd: {}, atk: 0, dmgBonus: 0 };
    return S;
  }

  /* ---------- wieże ---------- */
  function def(t) { return t.type === 'legend' ? S.f.leg : DATA.TOWERS[t.type]; }
  /* nazwa wieży w tej frakcji; działanie wynika z rodzaju */
  function towerName(type) { return type === 'legend' ? S.f.leg.n : (S.f.tn && S.f.tn[type]) || DATA.TOWERS[type].n; }
  /* Pola zajęte przez wieżę. Brama stoi na dwóch polach po bokach drogi ('v' = droga pionowa, filary z lewej i prawej). */
  function footprint(t) {
    if (t.type !== 'legend') return [[t.c, t.r]];
    return t.o === 'v' ? [[t.c - 1, t.r], [t.c + 1, t.r]] : [[t.c, t.r - 1], [t.c, t.r + 1]];
  }
  function towerAt(c, r) {
    for (var i = 0; i < S.towers.length; i++) {
      var t = S.towers[i];
      if (t.type === 'legend' && t.c === c && t.r === r) return t;          // pod łukiem
      if (footprint(t).some(function (p) { return p[0] === c && p[1] === r; })) return t;
    }
    return null;
  }
  function touching(a, b) {
    var B = footprint(b);
    return footprint(a).some(function (p) { return B.some(function (q) { return Math.abs(p[0] - q[0]) <= 1 && Math.abs(p[1] - q[1]) <= 1; }); });
  }
  function neighbors(t) { return S.towers.filter(function (o) { return o !== t && o.id !== t.id && touching(t, o); }); }
  function count(type) { return S.towers.filter(function (t) { return t.type === type; }).length; }
  function regularCount() { return S.towers.filter(function (t) { return t.type !== 'legend'; }).length; }
  function nextWave() { return S.phase === 'wave' ? S.wave : Math.min(DATA.WAVES, S.wave + 1); }
  function unlocked(type) {
    var w = nextWave(), idx = type === 'legend' ? 4 : S.f.tw.indexOf(type);
    return idx >= 0 && idx < DATA.typesAt(w);
  }
  function unlockWave(type) { return [1, 1, 3, 6, 15][type === 'legend' ? 4 : S.f.tw.indexOf(type)]; }
  function cost(type) {
    if (type === 'legend') return DATA.LEGEND_COST;
    return Math.round(DATA.TOWERS[type].cost * S.mods.cost * (1 + 0.15 * count(type)) * (1 - Math.min(0.4, S.bonus.cheap)));
  }
  function buildState(type) {
    if (!unlocked(type)) return 'Odblokuje się w fali ' + unlockWave(type);
    if (type === 'legend') { if (count('legend') >= 1) return 'Legendę można mieć tylko jedną'; }
    else {
      if (count(type) >= 3) return 'Najwyżej 3 wieże tego rodzaju';
      if (regularCount() >= DATA.slotsAt(nextWave())) return 'Brak miejsca: limit ' + DATA.slotsAt(nextWave()) + ' zwykłych wież';
    }
    if (S.gold < cost(type)) return 'Za mało złota';
    return '';
  }
  function cellState(c, r, self) {
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return 'Poza planszą';
    if (S.road.set[c + ',' + r]) return 'Tu biegnie droga';
    if (isCastle(c, r)) return 'Tu stoi Bastion';
    var field = DATA.FIELDS[S.fields[c + ',' + r]];
    if (field && field.obstacle) return S.theme.obst.n + ': tu nie można budować';
    var o = towerAt(c, r);
    if (o && o !== self) return 'Pole zajęte';
    return '';
  }
  function sideState(c, r, self) {
    var why = cellState(c, r, self);
    return why === 'Tu biegnie droga' ? 'Obok musi być wolne miejsce, nie droga' : why;
  }
  /* Brama: kratka prostej drogi (c, r) i dwa wolne pola po bokach. Zwraca opis miejsca albo powód odmowy. */
  function gateSpot(c, r, self) {
    var P = S.road.cells, why = 'Brama staje nad drogą';
    for (var k = 1; k < P.length - 1; k++) {
      if (P[k][0] !== c || P[k][1] !== r || c < 0 || c >= COLS) continue;
      var a = P[k - 1], b = P[k + 1], o = a[0] === c && b[0] === c ? 'v' : a[1] === r && b[1] === r ? 'h' : null;
      if (!o) { why = 'Brama potrzebuje prostego odcinka drogi'; continue; }
      var sides = footprint({ type: 'legend', c: c, r: r, o: o });
      var bad = sideState(sides[0][0], sides[0][1], self) || sideState(sides[1][0], sides[1][1], self);
      if (!bad) return { k: k, o: o, why: '' };
      why = bad;
    }
    return { k: -1, o: null, why: why };
  }
  function gateSpots(self) {
    var out = [], seen = {};
    S.road.cells.forEach(function (p) {
      var key = p[0] + ',' + p[1];
      if (seen[key]) return;
      seen[key] = 1;
      var s = gateSpot(p[0], p[1], self);
      if (!s.why) out.push({ c: p[0], r: p[1], k: s.k, o: s.o });
    });
    return out;
  }
  /* Czy wieżę danego rodzaju można postawić na polu. Pusty napis = można. */
  function placeState(type, c, r, self) { return type === 'legend' ? gateSpot(c, r, self).why : cellState(c, r, self); }
  /* Kratki drogi w strefie bramy: pod łukiem i po 2 przed i za nim, liczone wzdłuż drogi. */
  function zoneCells(k) { return S.road.cells.slice(Math.max(0, k - 2), k + 3).filter(function (p) { return p[0] >= 0 && p[0] < COLS; }); }
  function inZone(t, e) { return Math.abs(e.d - t.k) <= 2.5; }

  function build(type, c, r) {
    if (S.result || buildState(type) || placeState(type, c, r)) return null;
    var price = cost(type);
    spend(price);
    var t = { id: S.tid++, type: type, c: c, r: r, path: null, level: 0, cards: [], mastery: null, spentGold: price, spentPts: 0,
      cd: 0.3, mode: type !== 'legend' && DATA.TOWERS[type].strong ? 'strong' : 'first', offer: null, n: 0, freezeCd: 0, stormCd: 8, kegCd: 0.5, grateCd: 2, grateT: 0, anim: 0, off: 0, offImm: 0, frogT: 0, frogImm: 0 };
    if (type === 'legend') { var sp = gateSpot(c, r); t.k = sp.k; t.o = sp.o; }
    S.towers.push(t);
    fx({ k: 'ring', x: c, y: r, max: 0.9, life: 0.4, col: S.f.col });
    return t;
  }
  /* S.sold: złoto ze sprzedaży od końca poprzedniej fali, jeszcze niewydane; nie daje punktów. Wydatki zużywają je najpierw,
     więc przebudowa nie odbiera punktów za wcześniejsze oszczędności. */
  function spend(price) { S.gold -= price; S.sold = Math.max(0, S.sold - price); }
  function removeKegs(t) { S.kegs = S.kegs.filter(function (k) { return k.owner !== t.id; }); }
  function sellValue(t) { return { gold: Math.floor(t.spentGold * 0.7), pts: Math.max(0, t.spentPts - 1) }; }
  function sell(t) {
    var v = sellValue(t);
    S.gold += v.gold;
    S.sold += v.gold;
    S.points += v.pts;
    removeKegs(t);
    S.towers = S.towers.filter(function (o) { return o !== t; });
  }
  function move(t, c, r) {
    if (S.phase !== 'build' || placeState(t.type, c, r, t)) return false;
    if (t.c !== c || t.r !== r) removeKegs(t);
    if (t.type === 'legend') { var sp = gateSpot(c, r, t); t.k = sp.k; t.o = sp.o; }
    t.c = c; t.r = r;
    return true;
  }

  /* ---------- ulepszenia ---------- */
  function maxLevel(t) { return t.type === 'legend' ? 1 : 4; }
  function upCost(t) { return t.type === 'legend' ? 2 : 1; }
  function canUpgrade(t) { return t.level < maxLevel(t) && S.points >= upCost(t); }
  function makeOffer(t) {
    var P, out = [];
    if (t.type === 'legend') return S.f.leg.m.map(function (m) { return { kind: 'mastery', id: m[0], path: null, n: m[1], d: m[2] }; });
    if (t.level === 0) {
      return shuffle(DATA.PATH_IDS.slice()).slice(0, 3).map(function (id) {
        P = DATA.PATHS[id];
        return { kind: 'path', id: id, path: id, n: P.n, d: P.one };
      });
    }
    P = DATA.PATHS[t.path];
    if (t.level < 3) {
      out = shuffle(P.cards.filter(function (c) { return !has(t, c[0]); })).slice(0, 3);
      return out.map(function (c) { return { kind: 'card', id: c[0], path: t.path, n: c[1], d: c[2] }; });
    }
    return P.m.map(function (m) { return { kind: 'mastery', id: m[0], path: t.path, n: m[1], d: m[2] }; });
  }
  /* Oferta jest zapamiętana na wieży, więc zamknięcie okna nie losuje nowych kart. */
  function offer(t) {
    if (!canUpgrade(t)) return null;
    if (!t.offer) t.offer = makeOffer(t);
    return t.offer;
  }
  function canReroll(t) { return t.type !== 'legend' && t.level < 3 && (S.rerollFree > 0 || S.gold >= S.rerollCost); }
  function reroll(t) {
    if (!canReroll(t)) return false;
    if (S.rerollFree > 0) S.rerollFree--;
    else { spend(S.rerollCost); S.rerollCost += 40; }
    t.offer = makeOffer(t);
    return true;
  }
  function choose(t, i) {
    var o = offer(t);
    if (!o || !o[i]) return false;
    var card = o[i];
    S.points -= upCost(t);
    t.spentPts += upCost(t);
    t.level++;
    if (card.kind === 'path') t.path = card.id;
    else if (card.kind === 'card') t.cards.push(card.id);
    else t.mastery = card.id;
    t.offer = null;
    removeKegs(t);
    fx({ k: 'ring', x: t.c, y: t.r, max: 1.1, life: 0.6, col: t.path ? DATA.PATHS[t.path].col : '#ffc21f' });
    return true;
  }

  /* ---------- premie: ścieżka wieży × pole specjalne (liczby w DATA.COMBO; siła = poziom wieży / 4 = zapalone kryształy) ---------- */
  var FIELD_KEY = { hill: 'r', power: 't', gold: 'g' };
  function combo(t) {
    if (!t || t.type === 'legend' || !t.path || !t.level) return null;
    var k = FIELD_KEY[S.fields[t.c + ',' + t.r]];
    if (!k) return null;
    return { k: k, path: t.path, c: DATA.COMBO[t.path][k], q: Math.min(4, t.level) / 4 };
  }
  /* siła premii tej wieży, jeśli to właśnie ta ścieżka i to pole (inaczej 0) */
  function cq(t, path, k) { var b = combo(t); return b && b.path === path && b.k === k ? b.q : 0; }
  function comboTowers(path, k, fn) { S.towers.forEach(function (t) { var q = cq(t, path, k); if (q) fn(t, q); }); }
  function comboText(b) {
    var n = function (v) { return String(Math.round(v * b.q * 10) / 10).replace('.', ','); };
    return DATA.PATHS[b.path].n + ' na ' + { r: 'wzgórzu', t: 'polu mocy', g: 'złożu' }[b.k] + ': ' + b.c.n + ', ' + b.c.txt.replace('{a}', n(b.c.a)).replace('{b}', n(b.c.b || 0));
  }
  /* złoto z premii: ułamki się sumują, na falę jest limit (cap przy pełnej sile, przy mniejszej proporcjonalnie) */
  function comboGold(t, q, amount, cap) {
    t.cgF = (t.cgF || 0) + amount;
    var whole = Math.floor(t.cgF + 1e-9);
    if (whole < 1) return;
    t.cgF -= whole;
    var give = Math.min(whole, Math.floor(cap * q + 1e-9 - (t.cgW || 0)));
    if (give <= 0) return;
    t.cgW = (t.cgW || 0) + give;
    S.gold += give;
    fx({ k: 'text', x: t.c, y: t.r - 1.1, life: 0.7, text: '+' + give + ' zł', col: '#ffd23f' });
  }
  /* Snajper: im dalej cel, tym mocniejszy cios */
  function snipeMult(t, st, e) {
    var q = cq(t, 'steel', 'r');
    return q ? 1 + q * DATA.COMBO.steel.r.max * Math.min(1, dist(t.c, t.r, e.x, e.y) / Math.max(0.1, st.range)) : 1;
  }
  /* premie złota po zabiciu wroga */
  function comboKill(e) {
    var C = DATA.COMBO, last = e.lastHit && S.towers.filter(function (t) { return t.id === e.lastHit; })[0];
    if (last) { var ql = cq(last, 'steel', 'g'); if (ql) comboGold(last, ql, C.steel.g.gold * ql, C.steel.g.cap); }
    if (e.burn.length && (e.cls === 'brute' || e.cls === 'shield')) comboTowers('fire', 'g', function (t, q) { comboGold(t, q, C.fire.g.gold * q, C.fire.g.cap); });
    if (e.poisonT > 0) comboTowers('poison', 'g', function (t, q) { t.alN = (t.alN || 0) + 1; if (t.alN % C.poison.g.every === 0) comboGold(t, q, C.poison.g.gold * q, C.poison.g.cap); });
    if (e.boss && e.zi) comboTowers('bolt', 'g', function (t, q) { if (e.zi[t.id]) comboGold(t, q, C.bolt.g.gold * q, C.bolt.g.gold); });
  }

  /* ---------- statystyki wieży ---------- */
  function kindOf(t) { return t.type === 'legend' ? S.f.leg.kind : t.path ? DATA.PATHS[t.path].kind : 'phys'; }
  function mixBonus(t) {
    var seen = {}, n = 0;
    neighbors(t).forEach(function (o) { if (o.path && o.path !== t.path && !seen[o.path]) { seen[o.path] = 1; n++; } });
    return Math.min(0.24, n * 0.08);
  }
  /* zasięg wieży bez pożyczania (Splecione korzenie liczą z niego zasięg sąsiada) */
  function rangeOf(t) {
    var r = def(t).range;
    if (t.type === 'legend') return r;
    if (has(t, 'range')) r *= 1.25;
    r *= 1 + S.bonus.range;
    if (S.fields[t.c + ',' + t.r] === 'hill') r *= DATA.FIELDS.hill.mult;
    if (jammed(t)) r *= 1 - S.ef.t.cut;
    return r;
  }
  function stats(t) {
    var d = def(t), s = { dmg: 0, rate: 0, range: d.range, min: d.min || 0, kind: kindOf(t), notes: [], borrow: null };
    var dmg, rate, nb = neighbors(t), leg = t.type === 'legend';
    var mix = mixBonus(t);
    if (leg) { dmg = d.dmg; rate = 1 / d.tick; }
    else {
      dmg = d.dmg; rate = d.rate; s.splash = d.splash || 0;
      dmg *= DATA.LEVEL_DMG[t.level];
      if (t.path === 'steel') dmg *= 1.6;
      if (t.path === 'frost' || t.path === 'bolt') dmg *= 1.2;
      if (has(t, 'heart')) dmg *= 1.25;
      if (has(t, 'speed')) rate *= 1.35;
      if (has(t, 'heavy')) { dmg *= 1.45; rate *= 0.85; }
    }
    s.boost = S.mods.tdmg * (1 + mix) * (1 + S.bonus.tdmg);
    var banner = own('chorazy'), heat = own('przegrzanie');
    if (banner) {
      var extra = nb.length ? banner.near : banner.alone;
      s.boost *= 1 + extra;
      s.notes.push('Chorąży: +' + Math.round(extra * 100) + '% obrażeń');
    }
    if (heat) { s.boost *= 1 + heat.bonus; s.notes.push('Przegrzanie: +' + Math.round(heat.bonus * 100) + '% obrażeń'); }
    var blood = own('krew'), rum = own('rum'), pay = own('premia');
    if (blood) { s.boost *= 1 + blood.bonus; s.notes.push('Czarna krew: +' + Math.round(blood.bonus * 100) + '% obrażeń'); }
    rate *= 1 + S.bonus.haste;
    if (rum) { rate *= 1 + rum.haste; s.notes.push('Beczka rumu: +' + Math.round(rum.haste * 100) + '% tempa, co ' + rum.miss + '. strzał pudłuje'); }
    if (pay) {
      var wage = Math.min(pay.max, Math.floor(Math.max(0, S.gold) / pay.per) * pay.step);
      rate *= 1 + wage; s.notes.push('Premia dla załogi: +' + Math.round(wage * 100) + '% tempa');
    }
    s.range = rangeOf(t);
    dmg *= s.boost;
    if (!leg && own('sploty')) {
      var lent = neighbors(t).filter(function (o) { return o.type !== 'legend'; }).map(function (o) { return { c: o.c, r: o.r, range: rangeOf(o) }; });
      if (lent.length) { s.borrow = lent; s.notes.push('Splecione korzenie: sięga też tam, gdzie sąsiedzi (' + Math.round(own('sploty').borrow * 100) + '% obrażeń)'); }
    }
    if (mix) s.notes.push('Różne ścieżki obok: +' + Math.round(mix * 100) + '%');
    var field = leg ? null : S.fields[t.c + ',' + t.r];                       // brama nie korzysta z pól specjalnych
    if (field === 'hill') s.notes.push('Wzgórze: +20% zasięgu');
    if (field === 'power') { rate *= DATA.FIELDS.power.mult; s.notes.push('Pole mocy: +15% tempa'); }
    var cb = combo(t);
    if (cb) s.notes.push(comboText(cb));
    if (jammed(t)) { s.notes.push('Zakłócenia: −' + Math.round(S.ef.t.cut * 100) + '% zasięgu'); }
    if (t.frogT > 0) s.notes.push('Żaba: nie strzela');
    if (t.off > 0) s.notes.push('Ogłuszona wybuchem dyni');
    if (!leg && S.f.leg.atk === 'toll') {
      var toll = nb.filter(function (o) { return o.type === 'legend'; })[0];
      if (toll) { var aura = toll.mastery === 'crew' ? 0.4 : S.f.leg.aura; rate *= 1 + aura; s.notes.push('Załoga Rogatki: +' + Math.round(aura * 100) + '% tempa'); }
    }
    s.dmg = dmg; s.rate = rate;
    return s;
  }

  /* ---------- obrażenia i efekty ---------- */
  function alive(e) { return !e.dead; }
  function hit(e, amount, kind, src, o) {
    if (e.dead || e.ally || e.inv > 0 || amount <= 0) return 0;
    o = o || {};
    var res = o.pure ? 1 : (e.res && e.res[kind]) || 1;                       // obrażenia umiejętności omijają odporności
    if (res < 1) {
      if (kind === 'phys' && e.moltenT > 0) res = 1;                                    // Brama Pieca topi pancerz
      else if (kind === 'phys' && src && (has(src, 'pierce') || (o.pierce))) res = 1;
      else if (kind === 'phys' && e.burn.length && e.melt) res = 1;
      else if (e.poisonT > 0) res = 1 - (1 - res) * (1 - e.shred);
    }
    amount *= res;
    if (o.splash && e.splashRes) amount *= e.splashRes;
    if (mech('cold') && kind === 'fire') amount *= S.ef.t.fire;
    if (mech('wall') && src && src.type !== 'legend' && !o.splash && !o.dot && !o.area && covered(e)) { amount *= 1 - S.ef.t.cut; proc(); }
    if (e.rootT > 0 && !o.pure) amount *= 1 - S.ef.t.armor;
    if (mech('jam') && kind === 'bolt') e.shortT = S.ef.t.short;
    if (!o.pure) amount *= 1 + Math.min(0.35, (e.crackT > 0 ? 0.25 : 0) + (e.rotT > 0 ? 0.2 : 0));
    if (e.mark && src && src.type !== 'legend') amount *= 1 + e.mark;               // znacznik Bramy Strzelców
    if (!o.dot && src && src.type !== 'legend') {
      if (src.path === 'steel' && e.slowT > 0) amount *= 1.25;                       // Kruszenie
      if (has(src, 'brittle') && e.slowT > 0) amount *= 1.25;
      if (has(src, 'hunter') && e.cls === 'runner') amount *= 1.3;
      if (src.path === 'bolt' && has(src, 'giant') && e.boss) amount *= 1.3;
    }
    if (src && !o.pure) {
      var light = !o.dot && own('swiatlo');
      if (light && e.hp > e.max * light.over) amount *= 1 + light.bonus;                // Światło sprawiedliwości
      if (e.netT > 0) amount *= 1 + e.netB;                                             // Sieć
      if (e.floatT > 0) amount *= 1 + e.floatB;                                         // Nieważkość
    }
    var dealt = amount;
    if (e.sh > 0) {
      var mult = 1 + (src && has(src, 'breaker') ? 1 : 0) + (src && has(src, 'overload') ? 1 : 0) + (e.moltenT > 0 ? 1 : 0);
      var soak = Math.min(e.sh, amount * mult);
      e.sh -= soak;
      amount -= soak / mult;
    }
    e.hp -= amount;
    e.flash = 0.08;
    e.lastHit = src && src.id && !o.dot ? src.id : 0;                                 // premia Łupy: kto zadał ostatni cios
    if (src && src.id && e.boss) (e.zi || (e.zi = {}))[src.id] = 1;                   // premia Złota iskra: które wieże trafiły bossa
    if (src && src.id && !o.dot) crush(e, src);
    if (!o.dot) {
      e.acc += dealt;
      if (e.numT <= 0 && e.acc >= 1) { fx({ k: 'num', x: e.x, y: e.y - e.r - 0.3, life: 0.6, text: '' + Math.round(e.acc), col: DMG_COL[kind] }); e.acc = 0; e.numT = 0.22; }
    }
    if (src && e.hp > 0) {
      var lim = src.mastery === 'execute' ? (e.boss ? 0.05 : 0.15) : src.mastery === 'judge' ? 0.12 : 0;
      if (lim && e.hp < e.max * lim) e.hp = 0;
    }
    if (e.hp <= 0) die(e);
    if (src && !o.dot) resonate(e, dealt, kind);
    return dealt;
  }
  /* Magiczny rezonans: część trafienia przenosi się na innych wrogów tego samego rodzaju */
  function resonate(e, dealt, kind) {
    var a = own('rezonans');
    if (!a || e.boss || dealt <= 0) return;
    var left = a.count;
    for (var i = 0; i < S.enemies.length && left > 0; i++) {
      var o = S.enemies[i];
      if (o === e || o.dead || o.boss || o.cls !== e.cls) continue;
      left--;
      hit(o, dealt * a.share, kind, null, { pure: true, dot: true });
    }
  }
  var DMG_COL = { phys: '#f2f4f6', fire: '#ff9a4a', frost: '#9fdcff', bolt: '#ffe96a', poison: '#a8f070' };

  function die(e) {
    if (e.boss === 'revive' && !e.revived) {
      e.revived = true;
      e.hp = e.max * (e.burn.length ? 0.25 : 0.5);
      e.inv = 2; e.burn = []; e.poisonT = 0;
      fx({ k: 'text', x: e.x, y: e.y - 1, life: 1.6, text: 'WSKRZESZENIE!', col: '#ffe38a' });
      return;
    }
    e.dead = true;
    cue(e.boss ? 'bossdie' : 'die');
    traitDie(e);
    S.kills += e.combo || 1;
    S.score += e.pts;                   // punkty rankingowe
    waveRow()[0] += e.pts;
    if (S.hc && e.boss && S.hp < S.hpMax) {
      var heal = Math.min(DATA.HARDCORE.bossHeal + (S.f.hcHeal || 0), S.hpMax - S.hp);
      S.hp += heal;
      cue('heal');
      fx({ k: 'text', x: S.castle.x, y: S.castle.y - 1.4, life: 1.8, text: '+' + heal + ' HP za bossa', col: '#7dff9a' });
    }
    comboKill(e);
    var tithe = S.hc ? own('krew') : null;                        // Czarna krew w Hardcore płaci złotem zamiast HP
    S.gold += Math.round(e.gold * S.mods.gold * (1 + S.bonus.kgold) * (tithe ? 1 - tithe.hcGold : 1));
    if (e.spore) sprout(e);
    if (e.brand) flare(e);
    addXp(e.xp * S.mods.xp * (1 + S.bonus.xp));
    if (S.f.soul) for (var u = 0; u < (e.combo || 1); u++) soulTaken();
    if (S.f.leg.atk === 'necro') raiseMinion(e);
    for (var i = 0; i < 6; i++) fx({ k: 'bit', x: e.x, y: e.y - 0.2, vx: (Math.random() - 0.5) * 2.6, vy: -Math.random() * 2, life: 0.5, col: '#e9eef2' });
    var near = function (rad) { return S.enemies.filter(function (o) { return o !== e && !o.dead && dist(o.x, o.y, e.x, e.y) <= rad; }); };
    if (e.sparks && e.burn.length) near(1.2).slice(0, 2).forEach(function (o) { addBurn(o, e.burn[0].dps, e.burn[0].total, 1); });
    if (e.ash && e.burn.length) {
      fx({ k: 'boom', x: e.x, y: e.y, max: 1, life: 0.35, col: '#ff7a2a' });
      var ash = e.ash; e.ash = 0;
      near(1).forEach(function (o) { hit(o, ash, 'fire', null, { splash: true, dot: true }); });
    }
    if (e.shards && e.slowT > 0) {
      var sh = e.shards; e.shards = 0;
      fx({ k: 'boom', x: e.x, y: e.y, max: 0.9, life: 0.3, col: '#9fdcff' });
      near(0.9).forEach(function (o) { hit(o, sh, 'frost', null, { dot: true }); });
    }
    if (e.plague && e.poisonT > 0) near(1.6).slice(0, 3).forEach(function (o) { o.poisonT = Math.max(o.poisonT, 4); o.pdps = Math.max(o.pdps, e.pdps); o.shred = Math.max(o.shred, e.shred); });
    if (e.split) for (var q = 0; q < 3; q++) spawn(3, Math.max(0, e.d - q * 0.35), true);
  }

  /* Żniwa dusz (Czarna Cytadela): co n pokonanych zamek odzyskuje 1 HP */
  function soulTaken() {
    var need = S.hc ? S.f.soul.hc : S.f.soul.n;
    if (++S.souls < need) return;
    S.souls = 0;
    if (S.hp >= S.hpMax) return;
    S.hp++;
    cue('heal');
    fx({ k: 'text', x: S.castle.x, y: S.castle.y - 1.4, life: 1.6, text: '+1 HP z dusz', col: '#7dffc0' });
  }
  /* Brama Umarłych: co kilka śmierci w strefie wstaje sługa, który idzie drogą pod prąd */
  function raiseMinion(e) {
    var gate = S.towers.filter(function (t) { return t.type === 'legend'; })[0];
    if (!gate || !inZone(gate, e) || S.minions.length >= 6) return;
    var L = S.f.leg;
    gate.souls = (gate.souls || 0) + 1;
    if (gate.souls < (gate.mastery === 'legion' ? L.legion : L.every)) return;
    gate.souls = 0;
    var knight = gate.mastery === 'knight', p = pathPos(e.d);
    S.minions.push({ t: gate, d: e.d, x: p.x, y: p.y, left: L.march, hits: L.hits * (knight ? 2 : 1), dmg: L.minion * stats(gate).boost * (knight ? 2 : 1), hit: [], walk: 0, dir: 'r', flip: false, knight: knight });
    fx({ k: 'ring', x: p.x, y: p.y, max: 0.7, life: 0.4, col: '#43c98f' });
  }
  function moveMinions(dt) {
    for (var i = S.minions.length - 1; i >= 0; i--) {
      var m = S.minions[i], mv = 1.6 * dt;
      m.d -= mv; m.left -= mv; m.walk += mv * 7;
      var p = pathPos(m.d);
      m.x = p.x; m.y = p.y;
      if (p.dx > 0.1) { m.dir = 'r'; m.flip = true; } else if (p.dx < -0.1) { m.dir = 'r'; m.flip = false; } else { m.dir = p.dy > 0 ? 'u' : 'd'; m.flip = false; }
      for (var j = 0; j < S.enemies.length && m.hit.length < m.hits; j++) {
        var e = S.enemies[j];
        if (e.dead || m.hit.indexOf(e.eid) >= 0 || dist(e.x, e.y, p.x, p.y) > 0.45 + e.r) continue;
        m.hit.push(e.eid);
        cue('hammer');
        fx({ k: 'boom', x: e.x, y: e.y, max: 0.45, life: 0.22, col: '#6dffc0' });
        hit(e, m.dmg, 'poison', m.t, {});
      }
      if (m.left <= 0 || m.d <= 0.4 || m.hit.length >= m.hits) S.minions.splice(i, 1);
    }
  }

  function addBurn(e, dps, dur, stacks) {
    if (e.burn.length < stacks) e.burn.push({ dps: dps, t: dur, total: dur });
    else {
      var weak = 0;
      for (var i = 1; i < e.burn.length; i++) if (e.burn[i].dps * e.burn[i].t < e.burn[weak].dps * e.burn[weak].t) weak = i;
      if (dps * dur >= e.burn[weak].dps * e.burn[weak].t) e.burn[weak] = { dps: dps, t: dur, total: dur };
    }
  }
  function patch(kind, x, y, src, power) {
    if (S.patches.length > 40) S.patches.shift();
    var p = pathPos(nearestD(x, y));
    S.patches.push({ kind: kind, x: p.x, y: p.y, t: kind === 'ice' ? 1.5 : 2, src: src, power: power });
  }
  function nearestD(x, y) {
    var best = 0, bd = 1e9;
    for (var i = 1; i < S.road.cells.length; i++) { var c = S.road.cells[i], d = dist(x, y, c[0], c[1]); if (d < bd) { bd = d; best = i; } }
    return best;
  }

  /* Efekty ścieżki po bezpośrednim trafieniu. raw = obrażenia ataku przed odpornościami. */
  function applyPath(e, t, raw, dealt, ctx) {
    if (!t || t.type === 'legend' || !t.path) return;
    if (t.path === 'steel') return;
    if (e.dead) return;
    if (t.path === 'fire') {
      var share = has(t, 'long') ? 0.9 : 0.6, dur = has(t, 'long') ? 5 : 3;
      if (has(t, 'fast')) dur /= 2;
      var burnMul = 1, cF = DATA.COMBO.fire, qFr = cq(t, 'fire', 'r'), qFt = cq(t, 'fire', 't'), burning = e.burn.length > 0;
      if (qFr && !burning) burnMul *= 1 + cF.r.first * qFr;                                       // Ogień z góry
      if (qFt) { e.fh = burning ? (e.fh || 0) + 1 : 0; burnMul *= 1 + Math.min(cF.t.max, cF.t.step * e.fh) * qFt; }   // Miech
      addBurn(e, raw * share / dur * burnMul, dur, t.mastery === 'stack' ? 3 : 1);
      e.slowT = 0; e.slow = 0;                                                        // Para: ogień zdejmuje spowolnienie
      if (has(t, 'sparks')) e.sparks = true;
      if (has(t, 'melt')) e.melt = true;
      if (t.mastery === 'ash') e.ash = Math.max(e.ash || 0, raw);
      if (has(t, 'ground') && !ctx.patched) { ctx.patched = true; patch('fire', e.x, e.y, t, raw * 0.25); }
    } else if (t.path === 'frost') {
      var sl = has(t, 'deep') ? 0.35 : 0.25, st = has(t, 'deep') ? 2.5 : 1.5;
      var cI = DATA.COMBO.frost, qIr = cq(t, 'frost', 'r'), qIt = cq(t, 'frost', 't');
      if (qIr) st *= 1 + cI.r.dur * qIr;                                                          // Długa zima
      if (qIt) { e.fz = e.slowT > 0 ? (e.fz || 0) + 1 : 0; sl = Math.min(sl + Math.min(cI.t.max, cI.t.step * e.fz) * qIt, Math.max(sl, cI.t.cap)); }   // Zamieć
      if (mech('cold')) { if (!(e.hasteT > 0)) proc(); e.hasteT = Math.max(e.hasteT, st); }
      else { e.slow = Math.max(e.slowT > 0 ? e.slow : 0, sl); e.slowT = Math.max(e.slowT, st); }
      e.burn.forEach(function (b) { b.t *= 0.5; });                                    // Para: mróz skraca palenie
      if (has(t, 'shards')) e.shards = Math.max(e.shards || 0, raw * 0.6);
      if (t.mastery === 'crack') e.crackT = Math.max(e.crackT, st);
      if (t.mastery === 'freeze' && ctx.freeze) { e.stunT = Math.max(e.stunT, e.boss ? 0.4 : 1); }
      if (has(t, 'patch') && !ctx.patched) { ctx.patched = true; patch('ice', e.x, e.y, t, 0.25); }
    } else if (t.path === 'bolt') {
      if (has(t, 'shock') && Math.random() < 0.1) e.stunT = Math.max(e.stunT, e.boss ? 0.2 : 0.4);
    } else if (t.path === 'poison') {
      var pt = has(t, 'long') ? 7 : 4, pdps = raw * 0.1 * (has(t, 'strong') ? 1.5 : 1);
      var cP = DATA.COMBO.poison, qPr = cq(t, 'poison', 'r'), qPt = cq(t, 'poison', 't');
      if (qPt) { e.pn = e.poisonT > 0 ? (e.pn || 0) + 1 : 0; pdps *= 1 + Math.min(cP.t.max, cP.t.step * e.pn) * qPt; }      // Dawka
      if (qPr) {                                                                                  // Opary: najbliższy sąsiad dostaje część trucizny
        var nb = null, nbd = cP.r.range;
        S.enemies.forEach(function (o) { if (o.dead || o === e) return; var d = dist(e.x, e.y, o.x, o.y); if (d < nbd) { nbd = d; nb = o; } });
        if (nb) { nb.poisonT = Math.max(nb.poisonT, pt); nb.pdps = Math.max(nb.pdps, pdps * cP.r.share * qPr); }
      }
      e.pdps = Math.max(e.poisonT > 0 ? e.pdps : 0, pdps);
      e.shred = Math.max(e.poisonT > 0 ? e.shred : 0, has(t, 'acid') ? 1 : 0.5);
      e.poisonT = Math.max(e.poisonT, pt);
      if (has(t, 'weaken')) e.weakT = e.poisonT;
      if (has(t, 'giant')) e.pgiant = e.boss ? 0.003 : 0.01;
      if (t.mastery === 'plague') e.plague = true;
      if (t.mastery === 'rot') e.rotT = e.poisonT;
      if (has(t, 'cloud') && !ctx.patched) { ctx.patched = true; patch('poison', e.x, e.y, t, pdps); }
    }
    if (e.burn.length && e.poisonT > 0 && e.boomT <= 0 && !e.dead) {                  // Zapłon
      e.boomT = 3;
      fx({ k: 'boom', x: e.x, y: e.y, max: 0.7, life: 0.3, col: '#ffd23f' });
      hit(e, dealt, 'fire', null, { dot: true });
    }
  }

  /* Jedno trafienie wieży w jednego wroga (z krytykiem, efektami i ewentualnym przeskokiem). */
  function strike(t, st, e, dmg, ctx, o) {
    if (e.dead) return;
    o = o || {};
    if (o.dodge && e.boss === 'dodge' && st.kind !== 'bolt' && Math.random() < (e.slowT > 0 ? 0.2 : 0.45)) {
      fx({ k: 'text', x: e.x, y: e.y - 0.8, life: 0.6, text: 'UNIK', col: '#ff8aa0' });
      return;
    }
    var raw = dmg;
    if (has(t, 'crit') && Math.random() < 0.25) raw *= 2;
    var ex = e.x, ey = e.y, wasSlow = e.slowT > 0;
    var dealt = hit(e, raw, st.kind, t, { splash: o.splash, area: o.area });
    if (o.splash && S.feverT > 0 && !e.dead) ignite(e, raw);
    applyPath(e, t, raw, dealt, ctx);
    if (ctx.stun) e.stunT = Math.max(e.stunT, e.boss ? ctx.stun * 0.4 : ctx.stun);
    if (!o.noChain) {
      var jumps = 0, frac = 0;
      if (t.path === 'bolt') { jumps = 1 + (has(t, 'chain') ? 1 : 0) + (wasSlow ? 1 : 0) + ctx.extraJumps; frac = has(t, 'volt') ? 0.85 : 0.6; }
      else if (ctx.conduct) { jumps = 1; frac = 0.3; }
      if (jumps && (!ctx.chained || ctx.chained < 3)) {
        ctx.chained = (ctx.chained || 0) + 1;
        var from = { x: ex, y: ey }, used = [e], part = raw * frac, reach = 1.4 * (1 + DATA.COMBO.bolt.r.jump * cq(t, 'bolt', 'r'));       // Długi łuk
        for (var j = 0; j < jumps; j++) {
          var nx = null, nd = reach;
          for (var i = 0; i < S.enemies.length; i++) { var q = S.enemies[i]; if (!q.dead && used.indexOf(q) < 0) { var d = dist(from.x, from.y, q.x, q.y); if (d < nd) { nd = d; nx = q; } } }
          if (!nx) break;
          used.push(nx);
          fx({ k: 'bolt', x: from.x, y: from.y - 0.25, x2: nx.x, y2: nx.y - 0.25, life: 0.18, col: '#ffe96a' });
          var dd = hit(nx, part, st.kind, t, {});
          applyPath(nx, t, part, dd, ctx);
          from = { x: nx.x, y: nx.y };
        }
      }
    }
  }
  /* Parametry jednego ataku: liczniki kart i mistrzostw. */
  function attackCtx(t) {
    t.n++;
    var ctx = { mult: 1, extraJumps: 0, stun: 0, patched: false, freeze: false, conduct: false };
    if (t.mastery === 'ram' && t.n % 4 === 0) { ctx.mult *= 2; ctx.stun = 0.6; }
    if (has(t, 'charge') && t.n % 5 === 0) { ctx.mult *= 2; ctx.extraJumps = 2; }
    if (t.mastery === 'freeze' && t.freezeCd <= 0) { ctx.freeze = true; t.freezeCd = 5; }
    if (t.path !== 'bolt') ctx.conduct = neighbors(t).some(function (o) { return o.mastery === 'conduct'; });
    return ctx;
  }
  function area(t, st, x, y, rad, dmg, ctx, o) {
    fx({ k: 'boom', x: x, y: y, max: rad, life: 0.32, col: st.kind === 'phys' ? '#ffb066' : DMG_COL[st.kind] });
    cue('boom');
    S.enemies.filter(alive).forEach(function (e) { if (dist(e.x, e.y, x, y) <= rad + e.r) strike(t, st, e, dmg, ctx, o || { splash: true, noChain: false }); });
  }

  /* ---------- celowanie i ataki ---------- */
  function inRange(t, st, filter, area) {
    return S.enemies.filter(function (e) {
      if (e.dead) return false;
      if (!area && S.clouds.length && hidden(e)) return false;
      var d = dist(t.c, t.r, e.x, e.y);
      return d >= st.min && (d <= st.range + e.r || lentReach(st, e)) && (!filter || filter(e));
    });
  }
  function ownReach(t, st, e) { return dist(t.c, t.r, e.x, e.y) <= st.range + e.r; }
  function lentReach(st, e) { return !!st.borrow && st.borrow.some(function (o) { return dist(o.c, o.r, e.x, e.y) <= o.range + e.r; }); }
  /* Beczka rumu i Echo zaklęcia liczą kolejne ataki wieży. Zwraca true, gdy ten atak jest pudłem. */
  function volleyMissed(t) {
    t.shots = (t.shots || 0) + 1;
    var rum = own('rum');
    if (!rum || t.shots % rum.miss) return false;
    fx({ k: 'text', x: t.c, y: t.r - 1.1, life: 0.8, text: 'PUDŁO', col: '#ffb46a' });
    return true;
  }
  function echoLater(t, x, y, dmg) {
    var a = own('echo');
    if (a && t.shots % a.every === 0) S.pending.push({ k: 'echo', id: 'echo', t: a.delay, tid: t.id, x: x, y: y, dmg: dmg });
  }
  function echoHit(p) {
    var t = S.towers.filter(function (o) { return o.id === p.tid; })[0];
    if (!t || towerOff(t)) return;
    var st = stats(t);
    fx({ k: 'ring', x: p.x, y: p.y, max: 0.7, life: 0.35, col: '#c9a6ff' });
    if (t.type === 'legend') { S.echoing = true; fireGate(t, st); S.echoing = false; return; }
    var atk = DATA.TOWERS[t.type].atk, ctx = { mult: 1, extraJumps: 0, stun: atk === 'hammer' ? DATA.TOWERS[t.type].stun : 0, patched: false, freeze: false, conduct: false };
    if (atk === 'ball' || atk === 'lob' || atk === 'keg') area(t, st, p.x, p.y, st.splash, p.dmg, ctx);
    else if (atk === 'pulse') inRange(t, st, null, true).forEach(function (e) { strike(t, st, e, ownReach(t, st, e) ? p.dmg : p.dmg * own('sploty').borrow, ctx, { area: true }); });
    else if (atk === 'saw') S.saws.push({ t: t, st: st, ctx: ctx, dmg: p.dmg, d: Math.min(S.road.len - 0.1, roadD(p.x, p.y) + 0.6), left: 3, hit: [], spin: 0 });
    else {
      var best = null, bd = 0.8;
      S.enemies.forEach(function (e) { var d = dist(e.x, e.y, p.x, p.y); if (!e.dead && d <= bd) { bd = d; best = e; } });
      if (best) strike(t, st, best, p.dmg, ctx, {});
    }
  }
  /* odległość wzdłuż drogi dla punktu najbliżej (x, y) */
  function roadD(x, y) {
    var best = 0, bd = 1e9;
    for (var d = 0; d <= S.road.len - 0.1; d += 0.2) { var p = pathPos(d), q = dist(x, y, p.x, p.y); if (q < bd) { bd = q; best = d; } }
    return best;
  }
  function pickTarget(t, list) {
    var best = null, bv = -1;
    list.forEach(function (e) { var v = (t.mode === 'strong' ? e.hp + e.sh + e.d * 0.001 : e.d) + (e.rootT > 0 ? 1e9 : 0); if (v > bv) { bv = v; best = e; } });      // zakorzeniony ściąga strzały
    return best;
  }
  function sorted(t, list) { return list.sort(function (a, b) { return ((b.rootT > 0) - (a.rootT > 0)) || (t.mode === 'strong' ? (b.hp + b.sh) - (a.hp + a.sh) : b.d - a.d); }); }

  function shoot(t, st, target, kind, dmg, ctx, extra) {
    var s = { kind: kind, t: t, st: st, ctx: ctx, dmg: dmg, x: t.c, y: t.r - 0.6, sx: t.c, sy: t.r - 0.6, tg: target, tx: target.x, ty: target.y, el: 0 };
    var d = dist(s.x, s.y, s.tx, s.ty);
    s.dur = kind === 'lob' ? Math.max(0.55, d / 5) : kind === 'ball' ? Math.max(0.15, d / 7) : kind === 'snipe' ? 0.08 : Math.max(0.08, d / 11);
    if (extra) for (var k in extra) s[k] = extra[k];
    if (kind === 'lob') {
      var p = pathPos(target.d + target.spd * s.dur * 0.85);
      s.tx = p.x; s.ty = p.y; s.tg = null;
    }
    S.shots.push(s);
  }
  function landShot(s) {
    var t = s.t, st = s.st;
    if (s.tg && !s.tg.dead) { s.tx = s.tg.x; s.ty = s.tg.y; }
    if (s.kind === 'ball' || s.kind === 'lob') area(t, st, s.tx, s.ty, st.splash, s.dmg, s.ctx);
    else if (s.tg && !s.tg.dead) strike(t, st, s.tg, s.dmg, s.ctx, { dodge: true });
  }

  function dropKeg(t, st) {
    var mine = S.kegs.filter(function (k) { return k.owner === t.id; });
    if (mine.length >= 3) return false;
    var spots = [];
    var lent = [];
    for (var d = 1.2; d < S.road.len - 0.4; d += 0.25) {
      var p = pathPos(d);
      if (mine.some(function (k) { return dist(k.x, k.y, p.x, p.y) < 0.7; })) continue;
      if (dist(t.c, t.r, p.x, p.y) <= st.range) spots.push(p);
      else if (st.borrow && st.borrow.some(function (o) { return dist(o.c, o.r, p.x, p.y) <= o.range; })) lent.push(p);
    }
    var weak = !spots.length && lent.length > 0;                  // pożyczony zasięg dopiero, gdy we własnym nie ma miejsca
    if (weak) spots = lent;
    if (!spots.length) return false;
    if (volleyMissed(t)) return true;
    var sp = spots[Math.random() * spots.length | 0];
    S.kegs.push({ owner: t.id, x: sp.x, y: sp.y, arm: 0.3, weak: weak, echo: !!own('echo') && t.shots % own('echo').every === 0 });
    cue('keg');
    fx({ k: 'lob', x: t.c, y: t.r - 0.5, x2: sp.x, y2: sp.y, life: 0.3, col: '#8a5a2b' });
    return true;
  }

  /* Bramy atakują tylko wrogów w swojej strefie (pod łukiem i po 2 kratki drogi przed i za). */
  function fireGate(t, st) {
    var L = S.f.leg, list = S.enemies.filter(function (e) { return !e.dead && inZone(t, e); }).sort(function (a, b) { return b.d - a.d; });
    if (!list.length) return false;
    if (!S.echoing) {
      if (volleyMissed(t)) return true;
      echoLater(t, list[0].x, list[0].y, 0);
    }
    /* brama ma stałą liczbę pocisków; gdy wrogów jest mniej, skupia na nich wszystkie (ważne na bossów) */
    var shots = Math.max(L.shots, L.all ? list.length : 0), targets = [], top = t.o === 'v' ? 1.0 : 1.2;
    for (var n = 0; n < shots; n++) targets.push(list[n % list.length]);
    t.n++;
    cue({ portcullis: 'spear', volley: 'volley', toll: 'sack', storm: 'zap', necro: 'windmill', portal: 'zap', anchor: 'cannon', furnace: 'catapult' }[L.atk]);
    var COL = { toll: '#ffd23f', volley: '#d8ffc0', portal: '#c9a6ff', anchor: '#ffcf8a', furnace: '#ff9a3c' };
    targets.forEach(function (e) {
      if (e.dead) return;
      if (L.atk === 'storm') {
        fx({ k: 'bolt', x: t.c + (Math.random() - 0.5) * 0.7, y: t.r - top, x2: e.x, y2: e.y - 0.2, life: 0.16, col: '#ffe96a' });
        hit(e, st.dmg * (e.slowT > 0 ? 2 : 1), 'bolt', t, {});
        if (t.mastery === 'thunder' && t.n % 4 === 0) e.stunT = Math.max(e.stunT, e.boss ? 0.15 : 0.4);
      } else if (L.atk === 'necro') {
        fx({ k: 'bolt', x: t.c + (Math.random() - 0.5) * 0.7, y: t.r - top, x2: e.x, y2: e.y - 0.2, life: 0.14, col: '#6dffc0' });
        hit(e, st.dmg, st.kind, t, {});
      } else {
        fx({ k: 'bolt', x: t.c, y: t.r - top, x2: e.x, y2: e.y - 0.2, life: 0.09, col: COL[L.atk] || '#e8eef6' });
        hit(e, st.dmg, st.kind, t, {});
        if (L.atk === 'volley') {
          e.mark = Math.max(e.mark || 0, t.mastery === 'brand' ? 0.35 : L.mark);
          if (t.mastery === 'venom' && !e.dead) { e.poisonT = Math.max(e.poisonT, 3); e.pdps = Math.max(e.pdps, st.dmg * 0.5); e.shred = Math.max(e.shred, 0.5); }
        }
      }
    });
    return true;
  }
  /* Efekty niezależne od rytmu strzałów: opadająca krata i myto. */
  function gateTick(t, dt) {
    var L = S.f.leg;
    if (t.grateT > 0) t.grateT -= dt;
    if (L.atk === 'portal') portalTick(t, dt);
    else if (L.atk === 'anchor') anchorTick(t, dt);
    else if (L.atk === 'furnace') furnaceTick(t, dt);
    else if (L.atk === 'portcullis') {
      t.grateCd -= dt;
      if (t.grateCd > 0 || !S.enemies.some(function (e) { return !e.dead && e.d >= t.k - 1.2 && e.d <= t.k + 0.2; })) return;
      var st = stats(t), hold = L.hold + (t.mastery === 'winch' ? 0.5 : 0);
      t.grateCd = t.mastery === 'winch' ? 4.5 : L.every;
      t.grateT = hold;
      cue('grate');
      fx({ k: 'wave', x: t.c, y: t.r, max: 1.2, life: 0.35, col: '#e8eef6' });
      S.enemies.forEach(function (e) {
        if (e.dead || e.d < t.k - 2.5 || e.d > t.k + 0.4) return;
        e.stunT = Math.max(e.stunT, e.boss ? hold * 0.35 : hold);
        hit(e, L.grate * st.boost * (t.mastery === 'teeth' ? 2 : 1), 'phys', t, { pierce: t.mastery === 'teeth' });
      });
    } else if (L.atk === 'toll') {
      S.enemies.forEach(function (e) {
        if (e.dead || e.tolled || e.d < t.k - 0.4 || e.d > t.k + 0.6) return;
        e.tolled = true;
        var greed = t.mastery === 'greed', gold = (e.boss ? 20 : L.coin) * (greed ? 2 : 1);
        S.gold += gold;
        cue('coin');
        fx({ k: 'text', x: e.x, y: e.y - 0.9, life: 0.8, text: '+' + gold + ' zł', col: '#ffd23f' });
        hit(e, e.max * (e.boss ? L.bossToll : L.toll) * (greed ? 1.5 : 1), 'toll', t, { dot: true });
      });
    }
  }

  function place(e, d) { e.d = d; var p = lanePos(e); e.x = p.x; e.y = p.y; }
  /* Brama Portali: co kilka sekund cofa wroga, który zaszedł najdalej (każdego tylko raz) */
  function portalTick(t, dt) {
    var L = S.f.leg;
    t.grateCd -= dt;
    if (t.grateCd > 0) return;
    var list = S.enemies.filter(function (e) { return !e.dead && !e.warped && inZone(t, e) && e.d > 1; }).sort(function (a, b) { return b.d - a.d; });
    if (!list.length) return;
    t.grateCd = L.every;
    var st = stats(t), rift = t.mastery === 'rift';
    cue('zap');
    list.slice(0, t.mastery === 'twin' ? 2 : 1).forEach(function (e) {
      e.warped = true;
      fx({ k: 'ring', x: e.x, y: e.y - 0.2, max: 0.8, life: 0.4, col: '#c9a6ff' });
      if (e.boss) hit(e, L.bossHit * st.boost + (rift ? e.max * 0.05 : 0), 'bolt', t, {});
      else {
        var from = { x: e.x, y: e.y };
        place(e, Math.max(0.1, e.d - L.back));
        fx({ k: 'bolt', x: from.x, y: from.y - 0.3, x2: e.x, y2: e.y - 0.3, life: 0.3, col: '#c9a6ff' });
        fx({ k: 'ring', x: e.x, y: e.y - 0.2, max: 0.8, life: 0.5, col: '#7ee8ff' });
        if (rift) hit(e, e.max * 0.2, 'bolt', t, { dot: true });
      }
    });
  }
  /* Brama Kotwiczna: ściąga wrogów ze strefy pod łuk i trafia grupę salwą z wybuchem */
  function anchorTick(t, dt) {
    var L = S.f.leg;
    if (t.salvoT > 0) { t.salvoT -= dt; if (t.salvoT <= 0) salvo(t); }
    t.grateCd -= dt;
    if (t.grateCd > 0) return;
    var list = S.enemies.filter(function (e) { return !e.dead && inZone(t, e); });
    if (!list.length) return;
    t.grateCd = L.every;
    var heavy = t.mastery === 'heavy', hold = heavy ? 1.5 : L.hold, p = pathPos(t.k);
    cue('grate');
    list.forEach(function (e) {
      if (e.boss) { if (heavy) e.stunT = Math.max(e.stunT, 0.5); return; }
      if (e.pulls >= 2) return;                 // bez limitu wolny wróg mógłby wracać pod łuk bez końca
      e.pulls++;
      fx({ k: 'bolt', x: p.x, y: p.y - 0.9, x2: e.x, y2: e.y - 0.2, life: 0.22, col: '#aab2bc' });
      place(e, Math.max(0.1, t.k + (Math.random() - 0.5) * 0.5));
      e.stunT = Math.max(e.stunT, hold);
    });
    t.grateT = hold;
    salvo(t);
    if (t.mastery === 'broadside') t.salvoT = 0.35;
  }
  function salvo(t) {
    var L = S.f.leg, st = stats(t), p = pathPos(t.k);
    cue('boom');
    fx({ k: 'boom', x: p.x, y: p.y, max: 1.35, life: 0.35, col: '#ffb066' });
    S.enemies.filter(alive).forEach(function (e) { if (dist(e.x, e.y, p.x, p.y) <= 1.2 + e.r) hit(e, L.salvo * st.boost, 'phys', t, { splash: true }); });
  }
  /* Brama Pieca: roztopiony metal pod łukiem (z mistrzostwem „Rzeka lawy” w całej strefie) */
  function furnaceTick(t, dt) {
    var L = S.f.leg, reach = t.mastery === 'river' ? 2.5 : 0.8, wet = null, st;
    S.enemies.forEach(function (e) {
      if (e.dead || Math.abs(e.d - t.k) > reach) return;
      st = st || stats(t);
      var lava = L.lava * st.boost;
      e.moltenT = 4;
      var burning = e.burn.reduce(function (m, b) { return Math.max(m, b.dps); }, 0);
      if (burning < lava * L.burn) addBurn(e, lava * L.burn, 3, 1);
      else e.burn.forEach(function (b) { b.t = Math.max(b.t, 3); });
      hit(e, lava * dt, 'fire', t, { dot: true });
      wet = e;
    });
    if (wet && Math.random() < dt * 8) fx({ k: 'bit', x: wet.x, y: wet.y - 0.1, vx: (Math.random() - 0.5) * 1.6, vy: -Math.random() * 1.8, life: 0.4, col: '#ffb43c' });
    if (t.mastery === 'hammer') {
      t.grateCd -= dt;
      if (t.grateCd <= 0 && wet) {
        t.grateCd = 5;
        cue('hammer');
        var p = pathPos(t.k);
        fx({ k: 'wave', x: p.x, y: p.y, max: 1.1, life: 0.35, col: '#ffd23f' });
        S.enemies.forEach(function (e) { if (!e.dead && Math.abs(e.d - t.k) <= 0.9) e.stunT = Math.max(e.stunT, e.boss ? 0.4 : 1); });
      }
    }
  }

  function fire(t, st, dt) {
    if (t.type === 'legend') return fireGate(t, st);
    var d = DATA.TOWERS[t.type], list, target, ctx;
    if (d.atk === 'keg') return dropKeg(t, st);
    list = inRange(t, st, null, d.atk === 'pulse');
    if (!list.length) return false;
    if (st.borrow && d.atk !== 'pulse') {                          // najpierw cele we własnym zasięgu
      var mine = list.filter(function (e) { return ownReach(t, st, e); });
      if (mine.length) list = mine;
    }
    target = pickTarget(t, list);
    t.anim = 0.18;
    if (volleyMissed(t)) return true;
    ctx = attackCtx(t);
    var dmg = st.dmg * ctx.mult, borrow = st.borrow ? own('sploty').borrow : 1;
    if (d.atk !== 'pulse' && st.borrow && !ownReach(t, st, target)) dmg *= borrow;
    var qRo = cq(t, 'steel', 't');                                                     // Rozpęd: kolejne ciosy w ten sam cel
    if (qRo) {
      if (t.rpE === target.eid) t.rpN = Math.min(5, (t.rpN || 0) + 1); else { t.rpE = target.eid; t.rpN = 0; }
      dmg *= 1 + Math.min(DATA.COMBO.steel.t.max, DATA.COMBO.steel.t.step * t.rpN) * qRo;
    }
    if (d.atk !== 'pulse') dmg *= snipeMult(t, st, target);                           // Snajper
    echoLater(t, target.x, target.y, dmg);
    cue({ arrow: 'arrow', ball: 'cannon', lob: 'catapult', snipe: 'snipe', hammer: 'hammer', pulse: 'windmill', saw: 'saw' }[d.atk]);
    if (d.atk === 'arrow') shoot(t, st, target, 'arrow', dmg, ctx);
    else if (d.atk === 'ball') shoot(t, st, target, 'ball', dmg, ctx);
    else if (d.atk === 'lob') shoot(t, st, target, 'lob', dmg, ctx);
    else if (d.atk === 'snipe') shoot(t, st, target, 'snipe', dmg, ctx);
    else if (d.atk === 'hammer') {
      ctx.stun = Math.max(ctx.stun, d.stun);
      fx({ k: 'boom', x: target.x, y: target.y, max: 0.55, life: 0.22, col: '#ffd08a' });
      strike(t, st, target, dmg, ctx, {});
    } else if (d.atk === 'pulse') {
      fx({ k: 'wave', x: t.c, y: t.r, max: st.range, life: 0.35, col: t.path ? DATA.PATHS[t.path].col : '#e8e0c8' });
      list.forEach(function (e) { strike(t, st, e, (st.borrow && !ownReach(t, st, e) ? dmg * borrow : dmg) * snipeMult(t, st, e), ctx, { area: true }); });
    } else if (d.atk === 'saw') {
      S.saws.push({ t: t, st: st, ctx: ctx, dmg: dmg, d: Math.min(S.road.len - 0.1, target.d + 0.6), left: 3, hit: [], spin: 0 });
    }
    var qDb = cq(t, 'bolt', 't'), cDb = DATA.COMBO.bolt.t;                             // Podwójny błysk: drugi strzał za część obrażeń
    if (qDb && d.atk !== 'pulse' && d.atk !== 'saw' && Math.random() < cDb.chance * qDb) {
      var c2 = { mult: 1, extraJumps: 0, stun: 0, patched: false, freeze: false, conduct: false }, d2 = dmg * cDb.part;
      if (d.atk === 'hammer') strike(t, st, target, d2, c2, {});
      else shoot(t, st, target, d.atk, d2, c2);
    }
    if (t.mastery === 'storm' && t.stormCd <= 0) {
      t.stormCd = 8;
      var sctx = { mult: 1, extraJumps: 0, chained: 9 };
      fx({ k: 'wave', x: t.c, y: t.r, max: st.range, life: 0.6, col: '#ffe96a' });
      inRange(t, st).forEach(function (e) { fx({ k: 'bolt', x: t.c, y: t.r - 0.9, x2: e.x, y2: e.y - 0.25, life: 0.3, col: '#ffe96a' }); strike(t, st, e, st.dmg * 2, sctx, { noChain: true }); });
    }
    return true;
  }

  /* ---------- wrogowie i fale ---------- */
  var eidc = 1;
  var LANES = [-0.17, 0.17, 0];             // pasy tłumu na drodze (pola od środka); kolejni wrogowie fali idą na zmianę
  function hpScale(w) { return (1 + (w - 1) * 0.3 + Math.pow(w - 1, 2) * 0.027) * (1 + Math.max(0, w - 15) * 0.07); }
  function extend(base, over) { var o = {}, k; for (k in base) o[k] = base[k]; for (k in over) o[k] = over[k]; return o; }
  function spawn(ui, d0, child) {
    var u = DATA.UNITS[ui], w = Math.max(1, S.wave), F = S.ef;
    var b = S.hc ? DATA.HARDCORE.units[u.cls] : {};
    var CR = DATA.CROWD;
    var hp = u.hp * hpScale(w) * S.diff.hp * F.hp * (b.hp || 1) * (S.hc && F.hcHp || 1) * CR.hp;
    var p = pathPos(d0 || 0);
    var e = { eid: eidc++, si: ui, cls: u.cls, boss: null, name: F.names[ui], d: d0 || 0, x: p.x, y: p.y, dir: 'r', flip: false, hp: hp, max: hp, spd: u.spd * (b.spd || 1), r: u.r,
      gold: u.gold * Math.max(0.3, 1.1 - w * 0.075) / CR.n, pts: child ? 0 : u.pts / CR.n, xp: u.xp / CR.n, dmg: u.dmg, res: b.res ? extend(u.res || {}, b.res) : u.res || null, splashRes: u.splashRes || 0,
      sh: hp * ((b.shield || u.shield || 0) + (F.mech === 'shield' ? 0.2 : 0)), shMax: 0,
      heal: F.mech === 'heal' && u.cls === 'brute', rage: F.mech === 'rage', split: F.mech === 'split' && u.cls === 'brute' && !child };
    return finishEnemy(e);
  }
  /* W Hardcore każdy boss ma dodatkową losową odporność; wynika z ziarna gry, więc widać ją przed falą. */
  /* Losowa odporność bossa w Hardcore. Nigdy na żywioł, na który ten boss jest słaby (decyzja użytkownika 2026-12-03):
     wcześniej słabość i odporność mogły trafić na to samo i napisy sobie przeczyły („Słaby na truciznę. Odporny na: Trucizna”). */
  function bossResist(i) {
    if (!S.hc) return null;
    var weak = DATA.BOSSES[i].res || {}, K = DATA.HARDCORE.kinds.filter(function (k) { return !(weak[k] > 1); });
    return K[mulberry(S.seed + 977 + i * 131)() * K.length | 0];
  }
  function spawnBoss(i) {
    var b = DATA.BOSSES[i], F = S.ef, kind = bossResist(i), res = b.res || null;
    var hp = b.hp * S.diff.hp * F.hp * (S.hc ? DATA.HARDCORE.bossHp * (F.hcHp || 1) : 1);
    if (kind) { res = extend(res || {}, {}); res[kind] = (res[kind] || 1) * DATA.HARDCORE.bossResist; }
    var p = pathPos(0);
    cue('boss');
    var e = { eid: eidc++, si: b.si, cls: 'boss', boss: b.mech, name: F.names[b.si], d: 0, x: p.x, y: p.y, dir: 'r', flip: false, hp: hp, max: hp, spd: b.spd, r: b.r,
      gold: b.gold, pts: b.pts, xp: b.xp, dmg: b.dmg, res: res, splashRes: 0, sh: F.mech === 'shield' ? hp * 0.15 : 0, shMax: 0, heal: false, rage: F.mech === 'rage', split: false, sumT: 3 };
    return finishEnemy(e);
  }
  function finishEnemy(e) {
    e.shMax = e.sh;
    e.burn = []; e.poisonT = 0; e.pdps = 0; e.shred = 0; e.slow = 0; e.slowT = 0; e.stunT = 0; e.crackT = 0; e.rotT = 0; e.weakT = 0; e.boomT = 0; e.inv = 0;
    e.flash = 0; e.acc = 0; e.numT = 0; e.walk = Math.random() * 6; e.dead = false; e.mark = 0; e.tolled = false; e.moltenT = 0; e.warped = false; e.pulls = 0;
    e.chainT = 0; e.starT = 0; e.tossT = 0; e.fever = null; e.hitBy = null; e.crushed = false;
    e.netT = 0; e.netB = 0; e.floatT = 0; e.floatB = 0; e.spore = false; e.brand = false; e.strikeT = 0; e.mist = 0; e.craterT = 0; e.craterS = 0; e.handT = 0; e.rootsT = 0; e.ally = false; e.ported = false;
    e.lane = 0; e.combo = 0; e.near = 0; e.shortT = 0; e.hasteT = 0; e.rootT = 0; e.blessT = 0; e.ghosts = 0; e.smoked = false;
    e.castT = S.ef.t && S.ef.t.first ? S.ef.t.first + (e.eid % 4) * 0.35 : 0;      // rozrzut, żeby nie działali wszyscy naraz
    S.enemies.push(e);
    return e;
  }
  function genWave(w) {
    var q = [], n = Math.min(28, 6 + Math.floor(w * 1.3)), rnd = mulberry(S.seed + w * 101), i, k;
    for (i = 0; i < n; i++) {
      var x = rnd(), ui = 0;
      if (w >= 2 && x < 0.22) ui = 1;
      else if (w >= 4 && x < 0.36) ui = 2;
      else if (w >= 3 && x < 0.50) ui = 3;
      else if (w >= 6 && x < 0.66) ui = 4;
      if (ui === 3) { for (k = 0; k < 3; k++) q.push({ ui: 3, gap: 0.28 }); q.push({ ui: 0, gap: 0.8 }); }
      else q.push({ ui: ui, gap: ui === 1 ? 0.6 : ui === 2 ? 1.2 : 0.9 });
    }
    var CR = DATA.CROWD, crowd = [];                       // liczniejsze fale: każdy wróg z przepisu wychodzi n razy, w krótszych odstępach
    q.forEach(function (it) { for (k = 0; k < CR.n; k++) crowd.push({ ui: it.ui, gap: it.gap * CR.gap }); });
    q = crowd;
    if (w % 5 === 0) q.splice(Math.floor(q.length * 0.45), 0, { boss: w / 5 - 1, gap: 2 });
    return q;
  }
  function nextBoss() {
    var w = Math.ceil(nextWave() / 5) * 5;
    if (w > DATA.WAVES) return null;
    var b = DATA.BOSSES[w / 5 - 1];
    var kind = bossResist(w / 5 - 1);
    return { wave: w, name: S.ef.names[b.si], d: b.d, si: b.si, resist: kind ? DATA.HARDCORE.kindName[kind] : null };
  }
  function startWave() {
    if (S.result || S.phase !== 'build' || S.wave >= DATA.WAVES) return false;
    S.wave++;
    S.phase = 'wave';
    S.spawnQ = genWave(S.wave);
    S.spawnT = 0.8;
    S.waveT = 0;
    S.waveHurt = false;                                                   // premia Lodowy skarbiec: czy Bastion stracił HP w tej fali
    S.towers.forEach(function (t) { t.cgW = 0; });                        // limity złota z premii liczą się na falę
    resetCasts();
    S.par = S.spawnQ.reduce(function (sum, q) { return sum + q.gap; }, S.spawnT) + S.road.len / DATA.SCORE.pace;
    S.banner = null;                      // numer fali pokazuje napis na środku ekranu (ui.js)
    return true;
  }
  /* punkty zdobyte w bieżącej fali: [pokonani, HP zamku, czas, złoto] (ekran statystyk po grze) */
  function waveRow() {
    var i = Math.max(0, S.wave - 1);
    return S.byWave[i] || (S.byWave[i] = [0, 0, 0, 0]);
  }
  /* punkty za HP zamku i za czas fali; w Hardcore czasem fali jest prawdziwy zegar (S.wt, z pauzami), liczony w ui.js */
  function waveScore() {
    var took = S.hc && S.wn === S.wave && S.wt > 0 ? S.wt : S.waveT;
    var forHp = Math.max(0, S.hp) * DATA.SCORE.hp, forTime = Math.max(0, Math.round(S.par - took)) * DATA.SCORE.time;
    S.scoreHp += forHp; S.scoreTime += forTime; S.score += forHp + forTime;
    var row = waveRow();
    row[1] += forHp; row[2] += forTime;
    return forHp + forTime;
  }
  /* punkty za złoto po odpartej fali (po nagrodzie w złocie; ostatnia fala nagrody nie ma) */
  function goldScore() {
    var rule = S.hc ? DATA.SCORE.goldHc : DATA.SCORE.gold, pts = Math.floor(Math.max(0, Math.floor(S.gold) - S.sold) * rule.rate + 1e-9);
    if (rule.max) pts = Math.min(rule.max, pts);
    S.sold = 0;
    S.scoreGold += pts; S.score += pts;
    waveRow()[3] += pts;
    return pts;
  }
  function endWave() {
    S.phase = 'build';
    S.shots = []; S.saws = []; S.patches = []; S.minions = []; S.bombs = []; S.wrecks = []; S.clouds = [];
    S.towers.forEach(function (t) { t.off = t.offImm = t.frogT = t.frogImm = 0; });
    resetCasts();
    var blood = own('krew'), bled = blood && !S.hc ? Math.max(0, Math.min(blood.hp, S.hp - 1)) : 0;     // przed punktami za HP
    S.hp -= bled;
    var scored = waveScore();
    if (S.wave >= DATA.WAVES) { goldScore(); S.result = 'win'; return; }
    var pts = 1 + (S.wave % 5 === 0 ? 2 : 0) + (S.f.extraPts && S.f.extraPts.indexOf(S.wave) >= 0 ? 1 : 0);
    S.points += pts;
    var mine = S.towers.filter(function (t) { return t.type !== 'legend' && S.fields[t.c + ',' + t.r] === 'gold'; }).length * 8;
    var loot = S.f.loot ? Math.min(S.f.loot.max, Math.floor(S.gold * S.f.loot.part)) : 0;      // Łupy: od złota, którego nie wydano
    var vault = 0;                                                                              // premia Lodowy skarbiec: fala bez utraty HP
    if (!S.waveHurt) comboTowers('frost', 'g', function (t, q) { vault += DATA.COMBO.frost.g.gold * q; });
    vault = Math.round(vault);
    var bonus = Math.round((24 + S.wave) * S.mods.gold) + mine + loot + vault;
    S.gold += bonus;
    var forGold = goldScore();
    var msg = 'Fala odparta. +' + pts + (pts > 1 ? ' punkty' : ' punkt') + ' ulepszeń, +' + bonus + ' zł' + (loot ? ' (w tym łupy ' + loot + ')' : '') + (vault ? ' (w tym skarbiec ' + vault + ')' : '') + (bled ? ' · Czarna krew −' + bled + ' HP' : '') + ' · wynik +' + (scored + forGold) + (forGold ? ' (w tym za złoto ' + forGold + ')' : '');
    var w = nextWave();
    if (DATA.typesAt(w) > DATA.typesAt(w - 1)) {
      var nt = towerName(DATA.typesAt(w) === 5 ? 'legend' : S.f.tw[DATA.typesAt(w) - 1]);
      msg += ' · Nowa wieża: ' + nt;
    }
    say(msg);
  }

  /* ---------- zamek ---------- */
  function addXp(v) {
    var c = S.castle;
    c.xp += v;
    while (c.xp >= c.need) { c.xp -= c.need; c.lvl++; c.pending++; c.need = Math.round(c.need * 1.32 + 15); cue('star'); }
  }
  /* ---------- umiejętności zamku ---------- */
  function abilities(fid) { return DATA.ABILITIES[fid || S.f.id] || []; }
  function ability(id) { return abilities().filter(function (a) { return a.id === id; })[0] || null; }
  /* zdobyta umiejętność o tym id albo null */
  function own(id) { return S.abil.indexOf(id) >= 0 ? ability(id) : null; }
  function playable(fid) { return abilities(fid).length > 0; }
  function ownsActive() { return S.abil.some(function (id) { var a = ability(id); return !!(a && a.cd); }); }
  function skillCd(id) { var a = ability(id); return a && a.cd ? a.cd * (S.f.skcd || 1) * S.bonus.cdr : 0; }
  function skillReady(id) { var a = own(id); return !!(a && a.cd && !S.result && S.phase === 'wave' && !(S.castle.cd[id] > 0) && !(a.price > S.gold)); }
  /* obrażenia umiejętności na fali w (przed limitem na bossa); korzysta z nich też okienko z opisem */
  function abilityDamage(a, w) { return (a.dmg || 0) * S.mods.hdmg * hpScale(w); }
  function abilityHit(e, a) {
    var amount = abilityDamage(a, Math.max(1, S.wave));
    if (e.boss && a.bossCap) amount = Math.min(amount, e.max * a.bossCap);
    hit(e, amount, 'phys', null, { pure: true });
  }
  function around(x, y, rad) { return S.enemies.filter(function (e) { return !e.dead && dist(e.x, e.y, x, y) <= rad + e.r; }); }
  function stun(e, t, bossT) { e.stunT = Math.max(e.stunT, e.boss ? bossT : t); }
  /* Przytłoczenie: trafienia od 3 różnych wież (brama też) zatrzymują wroga, każdego tylko raz */
  function crush(e, src) {
    var a = own('przytloczenie');
    if (!a || e.crushed) return;
    if (!e.hitBy) e.hitBy = [];
    if (e.hitBy.indexOf(src.id) < 0) e.hitBy.push(src.id);
    if (e.hitBy.length < a.towers) return;
    e.crushed = true;
    stun(e, a.stun, a.bossStun);
    e.starT = e.boss ? a.bossStun : a.stun;
  }
  /* Gorączka metalu: trafiony wybuchem przez kilka sekund sypie iskrami w sąsiadów */
  function ignite(e, raw) {
    var a = own('goraczka');
    if (!a) return;
    var power = raw * a.share;
    if (!e.fever) e.fever = { t: a.lasts, tick: 1, dmg: power };
    else { e.fever.t = a.lasts; e.fever.dmg = Math.max(e.fever.dmg, power); }
  }
  function tickFever(e, dt) {
    var f = e.fever, a = own('goraczka');
    f.t -= dt; f.tick -= dt;
    if (f.tick <= 0 && a) {
      f.tick += 1;
      fx({ k: 'small', x: e.x, y: e.y, r: a.hit * 0.6, life: 0.4 });
      around(e.x, e.y, a.hit).forEach(function (o) { if (o !== e) hit(o, o.boss ? Math.min(f.dmg, o.max * 0.02) : f.dmg, 'fire', null, { pure: true }); });
    }
    if (f.t <= 0) e.fever = null;
  }
  /* Przegrzanie: w czasie fali co kilkanaście sekund wieże stygną */
  function overheated() {
    var a = own('przegrzanie');
    return !!(a && S.phase === 'wave' && S.heatT % a.every >= a.every - a.cool);
  }
  /* wszystko, co umiejętności trzymają w czasie jednej fali */
  function resetCasts() {
    S.pending = []; S.bastionT = 0; S.bastionLost = 0; S.feverT = 0; S.heatT = 0; S.steamT = 0;
    S.thralls = []; S.bushes = []; S.swarms = []; S.beams = []; S.craters = []; S.hands = []; S.chests = [];
    S.bellT = 0; S.strikeCd = 0; S.handT = 0; S.chestT = 0;
    S.ransomT = 0; S.faith = 0; S.cryptT = 0; S.cryptLeft = 0; S.portalT = 0; S.portalLeft = 0; S.crewT = 0; S.crewCd = 0; S.crewN = 0; S.lossMsg = '';
  }
  /* ile HP traci zamek, gdy dojdzie do niego wróg. Po kolei: krypta, tarcza wiary, okup, Niezłomne mury (razem najwyżej 1 i nigdy ostatnie). */
  function castleLoss(dmg, boss) {
    S.lossMsg = '';
    if (S.cryptT > 0 && S.cryptLeft > 0 && !boss) { S.cryptLeft--; S.lossMsg = 'Krypta pochłania!'; return 0; }
    if (S.faith > 0) {
      var used = Math.min(S.faith, dmg);
      S.faith -= used; dmg -= used;
      if (!dmg) { S.lossMsg = 'Tarcza wiary!'; return 0; }
    }
    var ransom = S.ransomT > 0 ? own('okup') : null;
    if (ransom) {
      var paid = Math.min(dmg, Math.floor(Math.max(0, S.gold) / ransom.rate));
      if (paid > 0) { spend(paid * ransom.rate); dmg -= paid; cue('coin'); fx({ k: 'text', x: S.castle.x, y: S.castle.y - 2, life: 1, text: '-' + paid * ransom.rate + ' zł', col: '#ffd23f' }); }
      if (!dmg) { S.lossMsg = 'Okup zapłacony'; return 0; }
    }
    if (!(S.bastionT > 0)) return dmg;
    var loss = Math.max(0, Math.min(dmg, 1 - S.bastionLost, S.hp - 1));
    S.bastionLost += loss;
    if (!loss) S.lossMsg = 'Mury trzymają!';
    return loss;
  }
  /* największe skupiska wrogów */
  function crowds(points, rad, count) {
    var left = points.slice(), out = [];
    while (left.length && out.length < count) {
      var best = null, bn = 0, bh = 0, inside = null;
      left.forEach(function (q) {
        var list = left.filter(function (o) { return dist(o.x, o.y, q.x, q.y) <= rad + o.e.r; });
        var hp = list.reduce(function (sum, o) { return sum + o.e.hp; }, 0);
        if (list.length > bn || (list.length === bn && hp > bh)) { best = q; bn = list.length; bh = hp; inside = list; }
      });
      var cx = 0, cy = 0;
      inside.forEach(function (o) { cx += o.x; cy += o.y; });
      cx /= inside.length; cy /= inside.length;
      /* środek przesuwa się w stronę grupy tylko wtedy, gdy nikt przez to nie wypada z kręgu */
      var keep = inside.every(function (o) { return dist(o.x, o.y, cx, cy) <= rad + o.e.r; });
      out.push(keep ? { x: cx, y: cy } : { x: best.x, y: best.y });
      left = left.filter(function (o) { return inside.indexOf(o) < 0; });
    }
    return out;
  }
  function onBoard(e) { return !e.dead && e.x > -0.45 && e.x < COLS - 0.55; }
  /* gdzie wróg będzie za dt sekund (głazy i kowadło spadają z opóźnieniem) */
  function lead(e, dt) {
    var speed = e.spd * (1 - Math.min(0.5, e.slowT > 0 ? e.slow : 0)) * (e.rage && e.hp < e.max * 0.5 ? 1.4 : 1) * (e.hasteT > 0 ? 1 + S.ef.t.haste : 1);
    return pathPos(Math.min(S.road.len - 0.1, e.d + speed * Math.max(0, dt - Math.max(0, e.stunT, e.rootT || 0))));
  }
  /* cel po zwykłym stuknięciu: największa grupa albo najsilniejszy wróg; null, gdy nie ma w kogo */
  function autoAim(id) {
    var a = ability(id);
    if (!a || !a.aim) return null;
    var pts = S.enemies.filter(onBoard).map(function (e) { var p = lead(e, (a.delay || 0) + (a.gap || 0)); return { e: e, x: p.x, y: p.y }; });
    if (!pts.length) return null;
    if (a.aim.pick === 'strong') {
      pts.sort(function (p, q) { return (q.e.hp + q.e.sh) - (p.e.hp + p.e.sh); });
      return { x: pts[0].x, y: pts[0].y };
    }
    return crowds(pts, a.aim.r, 1)[0];
  }
  var BOULDERS = [[-0.45, -0.25], [0.45, 0.05], [-0.05, 0.45]];
  var CAST = {
    kajdany: function (a) {
      var list = S.enemies.filter(function (e) { return onBoard(e) && !e.boss; }).sort(function (p, q) { return (q.hp + q.sh) - (p.hp + p.sh); }).slice(0, a.count);
      if (!list.length) return false;
      list.forEach(function (e) {
        e.chainT = a.time; stun(e, a.time, a.time);          // stoi, ale da się go zranić, więc wieże obok nie czekają bezczynnie
        fx({ k: 'ring', x: e.x, y: e.y, max: 0.8, life: 0.5, col: '#c479ff' });
      });
    },
    katapulty: function (a, at) {
      BOULDERS.forEach(function (o, i) {
        var t = a.delay + i * a.gap, x = at.x + o[0], y = at.y + o[1];
        S.pending.push({ k: 'boulder', id: a.id, t: t, x: x, y: y });
        fx({ k: 'fall', what: 'boulder', x: x, y: y, life: t });
      });
    },
    kowadlo: function (a, at) {
      S.pending.push({ k: 'anvil', id: a.id, t: a.delay, x: at.x, y: at.y });
      fx({ k: 'fall', what: 'anvil', x: at.x, y: at.y, life: a.delay });
    },
    bastion: function (a) {
      S.bastionT = a.time; S.bastionLost = 0;
      fx({ k: 'wave', x: S.castle.x, y: S.castle.y, max: 2.2, life: 0.6, col: '#ffe38a' });
    },
    goraczka: function (a) {
      S.feverT = a.time;
      S.towers.forEach(function (t) { fx({ k: 'ring', x: t.c, y: t.r, max: 0.8, life: 0.5, col: '#ff8a1e' }); });
    },
    zawor: function (a) {
      for (var i = 0; i < a.puffs; i++) S.pending.push({ k: 'puff', id: a.id, t: 0.05 + i * a.every });
    },
    /* Leśne Bractwo */
    zarodniki: function (a) {
      var list = leaders(a.count, function (e) { return !e.boss && !e.spore; });
      if (!list.length) return false;
      list.forEach(function (e) { e.spore = true; fx({ k: 'ring', x: e.x, y: e.y, max: 0.7, life: 0.45, col: '#8ee05a' }); });
    },
    pszczoly: function (a, at) {
      S.swarms.push({ x: at.x, y: at.y, t: a.time, max: a.time, tick: 0.1, r: a.hit, tg: null });
    },
    korzenie: function (a) {
      var list = S.enemies.filter(function (e) { return onBoard(e) && dist(S.castle.x, S.castle.y, e.x, e.y) <= a.reach; });
      if (!list.length) return false;
      list.forEach(function (e) { stun(e, a.time, a.bossTime); e.rootsT = e.boss ? a.bossTime : a.time; });
      fx({ k: 'wave', x: S.castle.x, y: S.castle.y, max: a.reach, life: 0.55, col: '#7aa83a' });
    },
    /* Złota Gildia */
    przekupstwo: function (a) {
      var list = toughest(a.count);
      if (!list.length) return false;
      list.forEach(function (e) {
        e.dead = true; e.merged = true;                       // schodzi z drogi: bez złota, punktów i śladów po sobie
        fx({ k: 'lob', x: S.castle.x, y: S.castle.y - 1, x2: e.x, y2: e.y - 0.3, life: 0.35, col: '#ffd23f' });
        fx({ k: 'leave', x: e.x, y: e.y, life: 0.9, si: e.si, dir: e.dir, flip: e.flip });
      });
      cue('coin');
    },
    proch: function (a, at) {
      S.pending.push({ k: 'keg', id: a.id, t: a.delay, x: at.x, y: at.y });
      fx({ k: 'fall', what: 'keg', x: at.x, y: at.y, life: a.delay });
    },
    okup: function (a) {
      S.ransomT = a.time;
      fx({ k: 'wave', x: S.castle.x, y: S.castle.y, max: 2, life: 0.6, col: '#ffd23f' });
    },
    /* Czerwony Zakon */
    pietno: function (a) {
      var list = leaders(a.count, function (e) { return !e.brand; });
      if (!list.length) return false;
      list.forEach(function (e) { e.brand = true; fx({ k: 'ring', x: e.x, y: e.y, max: 0.7, life: 0.45, col: '#ffb43c' }); });
    },
    slup: function (a, at) {
      var tg = strongestNear(at.x, at.y, a.aim.r) || strongestNear(at.x, at.y, 2.5);
      if (!tg) return false;
      S.beams.push({ x: tg.x, y: tg.y, t: a.time, max: a.time, tick: 0.05, tg: tg });
    },
    tarczawiary: function (a) {
      S.faith = S.hc ? a.hcAbsorb : a.absorb;
      fx({ k: 'wave', x: S.castle.x, y: S.castle.y, max: 2.2, life: 0.6, col: '#ff8a7a' });
    },
    /* Czarna Cytadela */
    opetanie: function (a) {
      var e = toughest(1)[0];
      if (!e) return false;
      S.enemies.splice(S.enemies.indexOf(e), 1);            // nie jest już wrogiem: wieże i zamek go nie widzą
      e.ally = true; e.stunT = 0; e.rootT = 0; e.burn = []; e.poisonT = 0; e.chainT = 0; e.inv = 0; e.slowT = 0;
      S.thralls.push({ e: e, t: a.time, tick: 0.2 });
      fx({ k: 'ring', x: e.x, y: e.y, max: 0.9, life: 0.5, col: '#43c98f' });
      fx({ k: 'text', x: e.x, y: e.y - 1.1, life: 1.2, text: 'OPĘTANY!', col: '#7dffc0' });
    },
    czaszka: function (a, at) {
      S.pending.push({ k: 'skull', id: a.id, t: a.delay, x: at.x, y: at.y, n: 1 });
      fx({ k: 'fall', what: 'skull', x: at.x, y: at.y, life: a.delay });
    },
    krypta: function (a) {
      S.cryptT = a.time; S.cryptLeft = a.count;
      fx({ k: 'wave', x: S.castle.x, y: S.castle.y, max: 2, life: 0.6, col: '#43c98f' });
    },
    /* Zamek Akademii */
    niewazkosc: function (a) {
      var list = toughest(a.count);
      if (!list.length) return false;
      list.forEach(function (e) {
        stun(e, a.time, a.time); e.floatT = a.time; e.floatB = a.bonus;
        fx({ k: 'ring', x: e.x, y: e.y, max: 0.8, life: 0.5, col: '#c9a6ff' });
      });
    },
    meteor: function (a, at) {
      S.pending.push({ k: 'meteor', id: a.id, t: a.delay, x: at.x, y: at.y });
      fx({ k: 'fall', what: 'meteor', x: at.x, y: at.y, life: a.delay });
    },
    portal: function (a) {
      S.portalT = a.time; S.portalLeft = a.count;
      var from = pathPos(0.6);
      fx({ k: 'ring', x: S.castle.x, y: S.castle.y, max: 1.6, life: 0.6, col: '#c9a6ff' });
      fx({ k: 'ring', x: from.x, y: from.y, max: 1.2, life: 0.6, col: '#7ee8ff' });
    },
    /* Piracka Zatoka */
    siec: function (a) {
      var pts = S.enemies.filter(onBoard).map(function (e) { return { e: e, x: e.x, y: e.y }; });
      if (!pts.length) return false;
      var p = crowds(pts, a.hit, 1)[0];
      around(p.x, p.y, a.hit).filter(onBoard).forEach(function (e) {
        stun(e, a.time, a.bossTime); e.netT = e.boss ? a.bossTime : a.time; e.netB = a.bonus;
      });
      fx({ k: 'net', x: p.x, y: p.y, r: a.hit, life: 0.5 });
    },
    salwa: function (a, at) {
      var mid = roadD(at.x, at.y);
      for (var i = 0; i < a.balls; i++) {
        var d = Math.max(0.2, Math.min(S.road.len - 0.2, mid - a.span / 2 + a.span * i / (a.balls - 1))), p = pathPos(d), t = a.delay + i * a.gap;
        S.pending.push({ k: 'ball', id: a.id, t: t, x: p.x, y: p.y });
        fx({ k: 'fall', what: 'ball', x: p.x, y: p.y, life: t });
      }
    },
    zaloga: function (a) {
      S.crewT = a.time; S.crewCd = 0.15; S.crewN = 0;
      fx({ k: 'wave', x: S.castle.x, y: S.castle.y, max: a.reach, life: 0.5, col: '#2bb3c9' });
    }
  };
  /* wrogowie najbliżej zamku */
  function leaders(n, ok) { return S.enemies.filter(function (e) { return onBoard(e) && ok(e); }).sort(function (p, q) { return q.d - p.d; }).slice(0, n); }
  /* najsilniejsi zwykli wrogowie */
  function toughest(n) { return S.enemies.filter(function (e) { return onBoard(e) && !e.boss; }).sort(function (p, q) { return (q.hp + q.sh) - (p.hp + p.sh); }).slice(0, n); }
  function strongestNear(x, y, rad) {
    return around(x, y, rad).filter(onBoard).sort(function (p, q) { return (q.hp + q.sh) - (p.hp + p.sh); })[0] || null;
  }
  /* zamiana dwóch zdobytych umiejętności miejscami na pasku (czasy odnowienia idą razem z umiejętnością) */
  function swapSkills(i, j) {
    if (i === j || !S.abil[i] || !S.abil[j]) return false;
    var keep = S.abil[i];
    S.abil[i] = S.abil[j]; S.abil[j] = keep;
    return true;
  }
  function skill(id, at) {
    if (!skillReady(id)) return false;
    var a = ability(id);
    if (a.aim) { at = at || autoAim(id); if (!at) return false; }
    if (CAST[id](a, at) === false) return false;
    if (a.price) spend(a.price);
    S.castle.cd[id] = skillCd(id);
    cue('skill');
    return true;
  }
  function land(p) {
    if (p.k === 'echo') { echoHit(p); return; }
    var a = ability(p.id);
    if (p.k === 'puff') {
      cue('boom');
      var from = S.road.len - a.reach;
      for (var d = S.road.len - 0.8; d >= from; d -= 1.1) { var q = pathPos(d); fx({ k: 'steam', x: q.x, y: q.y, life: 0.9 }); }
      S.enemies.forEach(function (e) {
        if (e.dead || e.chainT > 0 || e.d < from) return;
        place(e, Math.max(0.1, e.d - (e.boss ? a.bossPush : a.push)));
        e.tossT = 0.35;
      });
      return;
    }
    cue('boom');
    if (p.k === 'ball') fx({ k: 'small', x: p.x, y: p.y, r: a.hit + 0.15, life: 0.45 });                  // salwa: wiele mniejszych wybuchów
    else fx({ k: 'big', x: p.x, y: p.y, r: a.hit, life: 1.7, what: p.k });
    var before = S.kills;
    around(p.x, p.y, a.hit).forEach(function (e) { abilityHit(e, a); if (a.stun && !e.dead) stun(e, a.stun, a.stun * 0.4); });
    if (p.k === 'meteor') S.craters.push({ x: p.x, y: p.y, r: a.hit, t: a.crater, max: a.crater, slow: a.slow });
    if (p.k === 'skull' && S.kills > before && p.n < a.falls) {
      var rest = S.enemies.filter(onBoard).map(function (e) { var q = lead(e, a.again); return { e: e, x: q.x, y: q.y }; });
      if (rest.length) {
        var next = crowds(rest, a.aim.r, 1)[0];
        S.pending.push({ k: 'skull', id: a.id, t: a.again, x: next.x, y: next.y, n: p.n + 1 });
        fx({ k: 'fall', what: 'skull', x: next.x, y: next.y, life: a.again });
      }
    }
  }
  /* Zarodniki: w miejscu śmierci wyrasta krzak */
  function sprout(e) {
    var a = own('zarodniki');
    e.spore = false;
    if (!a) return;
    if (S.bushes.length >= 10) S.bushes.shift();
    S.bushes.push({ x: e.x, y: e.y, t: a.time, max: a.time, tick: 0.2, r: a.hit });
    fx({ k: 'ring', x: e.x, y: e.y, max: 0.7, life: 0.4, col: '#8ee05a' });
  }
  /* Piętno: śmierć napiętnowanego rani pozostałych */
  function flare(e) {
    var a = own('pietno');
    e.brand = false;
    if (!a) return;
    var others = S.enemies.filter(function (o) { return o !== e && !o.dead && o.brand; });
    if (!others.length) return;
    fx({ k: 'ring', x: e.x, y: e.y, max: 1, life: 0.4, col: '#fff2a8' });
    others.forEach(function (o) {
      fx({ k: 'bolt', x: e.x, y: e.y - 0.3, x2: o.x, y2: o.y - 0.3, life: 0.22, col: '#ffe9a0' });
      abilityHit(o, a);
    });
  }
  /* Wybuchy pary: co kilka sekund w dwóch największych skupiskach */
  function steam(a) {
    var pts = S.enemies.filter(onBoard).map(function (e) { return { e: e, x: e.x, y: e.y }; });
    if (!pts.length) return false;
    cue('boom');
    crowds(pts, a.hit, a.spots).forEach(function (p) {
      fx({ k: 'steam', x: p.x, y: p.y, life: 1, big: true });
      around(p.x, p.y, a.hit).forEach(function (e) { abilityHit(e, a); if (!e.dead) { stun(e, a.stun, a.bossStun); e.tossT = 0.55; } });
    });
    return true;
  }
  /* aury na wrogów, które działają co kilka sekund */
  function tickAuras(dt) {
    var a, pool;
    if ((a = own('para'))) { S.steamT += dt; if (S.steamT >= a.every && steam(a)) S.steamT = 0; }
    if ((a = own('dzwon'))) {
      S.bellT += dt;
      pool = S.enemies.filter(onBoard);
      if (S.bellT >= a.every && pool.length) {
        S.bellT = 0; cue('grate');
        pool.forEach(function (e) { stun(e, a.time, a.time); });
        fx({ k: 'bell', x: S.castle.x, y: S.castle.y - 1.2, life: 0.9 });
      }
    }
    if ((a = own('strajk'))) {
      S.strikeCd += dt;
      if (S.strikeCd >= a.every) {
        var who = toughest(99).filter(function (e) { return !(e.stunT > 0); })[0];
        if (who) {
          S.strikeCd = 0; stun(who, a.time, a.time); who.strikeT = a.time;
          fx({ k: 'text', x: who.x, y: who.y - 1.2, life: 1.2, text: 'STRAJK!', col: '#ffd23f' });
        }
      }
    }
    if ((a = own('rece'))) {
      S.handT += dt;
      pool = S.enemies.filter(function (e) { return onBoard(e) && e.d < S.road.len - 1.5; });
      if (S.handT >= a.every && pool.length) {
        S.handT = 0;
        var d = Math.min(S.road.len - 0.8, pool[Math.random() * pool.length | 0].d + 0.8), q = pathPos(d);
        if (S.hands.length >= 2) S.hands.shift();
        S.hands.push({ d: d, x: q.x, y: q.y, t: 9 });
      }
    }
    for (var i = S.hands.length - 1; i >= 0; i--) {
      var h = S.hands[i], rule = own('rece');
      h.t -= dt;
      var caught = rule && S.enemies.filter(function (e) { return !e.dead && !(e.chainT > 0) && Math.abs(e.d - h.d) <= 0.2 + e.r * 0.3; })[0];
      if (caught) {
        stun(caught, rule.hold, rule.bossHold); caught.handT = caught.boss ? rule.bossHold : rule.hold;
        cue('hammer'); S.hands.splice(i, 1);
      } else if (h.t <= 0) S.hands.splice(i, 1);
    }
    if ((a = own('skrzynie'))) {
      S.chestT += dt;
      pool = S.enemies.filter(function (e) { return onBoard(e) && !e.boss && e.d < S.road.len - 2; });
      if (S.chestT >= a.every && pool.length && S.chests.length < 2) {
        S.chestT = 0;
        var cd = Math.min(S.road.len - 0.8, pool[Math.random() * pool.length | 0].d + 1), cp = pathPos(cd);
        S.chests.push({ d: cd, x: cp.x, y: cp.y, t: 20, fuse: 0 });
      }
    }
    for (var j = S.chests.length - 1; j >= 0; j--) {
      var box = S.chests[j], boxRule = own('skrzynie');
      if (!boxRule) { S.chests.splice(j, 1); continue; }
      if (box.fuse > 0) {
        box.fuse -= dt;
        if (box.fuse <= 0) {
          S.chests.splice(j, 1);
          cue('boom'); fx({ k: 'small', x: box.x, y: box.y, r: boxRule.hit, life: 0.5 });
          around(box.x, box.y, boxRule.hit).forEach(function (e) { abilityHit(e, boxRule); });
        }
        continue;
      }
      var opener = S.enemies.filter(function (e) { return !e.dead && !e.boss && !(e.chainT > 0) && Math.abs(e.d - box.d) <= 0.2; })[0];
      if (opener) { stun(opener, boxRule.open, boxRule.open); box.fuse = boxRule.open; }
      else if ((box.t -= dt) <= 0) S.chests.splice(j, 1);
    }
  }
  /* to, co po użyciu umiejętności działa przez jakiś czas */
  function tickEffects(dt) {
    var i, a;
    ['ransomT', 'cryptT', 'portalT'].forEach(function (k) { if (S[k] > 0) S[k] -= dt; });
    a = own('zarodniki');
    for (i = S.bushes.length - 1; i >= 0; i--) {
      var b = S.bushes[i];
      b.t -= dt; b.tick -= dt;
      if (a && b.tick <= 0) { b.tick += a.tick; around(b.x, b.y, a.hit).forEach(function (e) { abilityHit(e, a); }); }
      if (b.t <= 0) S.bushes.splice(i, 1);
    }
    a = own('pszczoly');
    for (i = S.swarms.length - 1; i >= 0; i--) {
      var w = S.swarms[i];
      w.t -= dt; w.tick -= dt;
      if (a) {
        if (!w.tg || w.tg.dead || w.tg.ally || dist(w.tg.x, w.tg.y, w.x, w.y) > 2.6) {
          w.tg = around(w.x, w.y, a.hit).filter(onBoard).sort(function (p, q) { return q.d - p.d; })[0] || null;
        }
        if (w.tg) {
          var gap = dist(w.x, w.y, w.tg.x, w.tg.y), step = Math.min(gap, a.speed * dt);
          if (gap > 0.01) { w.x += (w.tg.x - w.x) / gap * step; w.y += (w.tg.y - w.y) / gap * step; }
        }
        if (w.tick <= 0) { w.tick += a.tick; around(w.x, w.y, a.hit).forEach(function (e) { abilityHit(e, a); }); }
      }
      if (w.t <= 0) S.swarms.splice(i, 1);
    }
    a = own('slup');
    for (i = S.beams.length - 1; i >= 0; i--) {
      var m = S.beams[i];
      m.t -= dt; m.tick -= dt;
      if (a) {
        if (!m.tg || m.tg.dead || m.tg.ally) m.tg = strongestNear(m.x, m.y, 2.2);
        if (m.tg) {
          var far = dist(m.x, m.y, m.tg.x, m.tg.y), move = Math.min(far, 7 * dt);
          if (far > 0.01) { m.x += (m.tg.x - m.x) / far * move; m.y += (m.tg.y - m.y) / far * move; }
        }
        if (m.tick <= 0) { m.tick += a.tick; around(m.x, m.y, a.hit).forEach(function (e) { abilityHit(e, a); }); }
      }
      if (m.t <= 0) S.beams.splice(i, 1);
    }
    for (i = S.craters.length - 1; i >= 0; i--) {
      var c = S.craters[i];
      c.t -= dt;
      around(c.x, c.y, c.r).forEach(function (e) { e.craterT = 0.15; e.craterS = c.slow; });
      if (c.t <= 0) S.craters.splice(i, 1);
    }
    a = own('zaloga');
    if (S.crewT > 0 && a) {
      S.crewT -= dt; S.crewCd -= dt;
      if (S.crewCd <= 0) {
        S.crewCd += a.every;
        var near = S.enemies.filter(function (e) { return onBoard(e) && dist(S.castle.x, S.castle.y, e.x, e.y) <= a.reach + e.r; });
        if (near.length) {
          var aim = near[Math.random() * near.length | 0], stuns = ++S.crewN % 3 === 0;
          fx({ k: 'lob', x: S.castle.x, y: S.castle.y - 1.2, x2: aim.x, y2: aim.y - 0.2, life: 0.25, col: stuns ? '#7ee8ff' : '#3a8a4a' });
          fx({ k: 'small', x: aim.x, y: aim.y, r: 0.45, life: 0.35 });
          cue('keg');
          around(aim.x, aim.y, a.hit).forEach(function (e) { abilityHit(e, a); if (stuns && !e.dead) stun(e, a.stun, a.bossStun); });
        }
      }
    }
    moveThralls(dt);
  }
  /* Opętanie: opętany idzie pod prąd i bije swoich, po czasie pada (nagrody i punkty jak za pokonanego) */
  function moveThralls(dt) {
    var a = own('opetanie');
    for (var i = S.thralls.length - 1; i >= 0; i--) {
      var h = S.thralls[i], e = h.e;
      h.t -= dt; h.tick -= dt;
      var foe = null, bd = a ? a.hit + e.r : 0;
      S.enemies.forEach(function (o) { var d = dist(o.x, o.y, e.x, e.y); if (!o.dead && !(o.chainT > 0) && d <= bd) { bd = d; foe = o; } });
      if (!foe) {
        e.d = Math.max(0.2, e.d - Math.max(0.4, e.spd) * dt); e.walk += dt * 6;
        var p = lanePos(e);
        e.x = p.x; e.y = p.y;
        if (p.dx > 0.1) { e.dir = 'r'; e.flip = true; } else if (p.dx < -0.1) { e.dir = 'r'; e.flip = false; } else { e.dir = p.dy > 0 ? 'u' : 'd'; e.flip = false; }
      } else if (a && h.tick <= 0) {
        h.tick = a.tick;
        var blow = e.max * a.share;
        if (foe.boss) blow = Math.min(blow, foe.max * a.bossCap);
        cue('hammer');
        fx({ k: 'boom', x: foe.x, y: foe.y, max: 0.45, life: 0.22, col: '#6dffc0' });
        hit(foe, blow, 'phys', null, { pure: true });
      }
      if (h.t <= 0) { S.thralls.splice(i, 1); e.ally = false; die(e); }
    }
  }
  function tickCasts(dt) {
    if (S.bastionT > 0) S.bastionT -= dt;
    if (S.feverT > 0) S.feverT -= dt;
    S.heatT += dt;
    tickAuras(dt);
    tickEffects(dt);
    for (var i = S.pending.length - 1; i >= 0; i--) {
      var p = S.pending[i];
      p.t -= dt;
      if (p.t <= 0) { S.pending.splice(i, 1); land(p); }
    }
  }

  /* ---------- karty awansu ---------- */
  function cardPool() {
    var out = [];
    if (S.abil.length < DATA.ABILITY_SLOTS) abilities().forEach(function (a) {
      if (S.abil.indexOf(a.id) < 0) out.push({ id: a.id, kind: 'abil', n: a.n, d: a.d });
    });
    DATA.CASTLE_CARDS.forEach(function (c) {
      if (c.once && S.castle.got[c.id]) return;
      if (c.need === 'hurt' && S.hp >= S.hpMax) return;
      if (c.need === 'active' && !ownsActive()) return;
      out.push({ id: c.id, kind: 'card', n: c.n, d: c.d });
    });
    return out;
  }
  /* 3 karty; dopóki gracz nie ma żadnej umiejętności, w każdym losowaniu jest co najmniej jedna */
  function drawCards() {
    var pool = shuffle(cardPool()), out = pool.slice(0, 3);
    var isAbility = function (x) { return x.kind === 'abil'; };
    if (!S.abil.length && !out.some(isAbility)) {
      var spare = pool.slice(3).filter(isAbility)[0];
      if (spare) out[Math.random() * out.length | 0] = spare;
    }
    return out;
  }
  /* Oferta jest zapamiętana, więc zamknięcie okna nie losuje nowych kart. */
  function castleOffer() {
    var c = S.castle;
    if (!c.pending) return null;
    if (!c.offer) c.offer = drawCards();
    return c.offer;
  }
  function canCastleReroll() { return !!S.castle.pending && (S.cardFree > 0 || S.gold >= S.cardCost); }
  function castleReroll() {
    if (!canCastleReroll()) return false;
    if (S.cardFree > 0) S.cardFree--;
    else { spend(S.cardCost); S.cardCost += DATA.CARD_REROLL.step; }
    S.castle.offer = drawCards();
    return true;
  }
  function applyCard(id) {
    var card = DATA.CASTLE_CARDS.filter(function (c) { return c.id === id; })[0], b = S.bonus, c = S.castle;
    if (!card) return;
    if (card.once) c.got[id] = true;
    if (id === 'dmg') c.dmgBonus += 0.3;
    else if (id === 'heal') S.hp = Math.min(S.hpMax, S.hp + 4);
    else if (id === 'wall') { S.hpMax += 3; S.hp += 3; }
    else if (id === 'gold') S.gold += 90;
    else if (id === 'pt') S.points++;
    else if (id === 'cdr') b.cdr *= 1 - card.add;
    else b[id] += card.add;
  }
  function castleChoose(i) {
    var o = castleOffer(), c = S.castle;
    if (!o || !o[i]) return false;
    if (o[i].kind === 'abil') { if (S.abil.length < DATA.ABILITY_SLOTS && S.abil.indexOf(o[i].id) < 0) { S.abil.push(o[i].id); c.cd[o[i].id] = 0; } }
    else applyCard(o[i].id);
    c.pending--; c.offer = null;
    return true;
  }

  /* pierwszy boss spowalnia wieże w pobliżu (z tej reguły korzystają też oznaczenia na planszy) */
  var BOSS_SLOW = { range: 2.8, rate: 0.55 };
  function slowed(t) { return S.enemies.some(function (o) { return o.boss === 'slow' && !o.dead && dist(t.c, t.r, o.x, o.y) <= BOSS_SLOW.range; }); }

  /* ---------- cechy nowych frakcji wrogów (liczby w DATA.ENEMY_FACTIONS[...].t) ---------- */
  /* S.proc liczy zadziałania cechy w tej grze (dla testów i strojenia balansu) */
  function proc() { S.proc++; }
  /* Wściekła kuchnia: trzech zwykłych wrogów idących razem łączy się w jeden Zestaw o sumie ich HP, nagród i obrażeń */
  function comboReady(e) { return !e.dead && !e.boss && !e.combo && e.cls !== 'swarm' && e.slowT <= 0 && e.stunT <= 0; }
  function comboTick(dt) {
    var T = S.ef.t, list = S.enemies.filter(comboReady).sort(function (a, b) { return b.d - a.d; }), near = {}, i, j;
    if (S.traitCd > 0) S.traitCd -= dt;
    for (i = 0; i + 2 < list.length; i++) if (list[i].d - list[i + 2].d <= T.span) for (j = 0; j < 3; j++) near[list[i + j].eid] = 1;
    S.enemies.forEach(function (e) { e.near = near[e.eid] ? (e.near || 0) + dt : 0; });
    if (S.traitCd > 0) return;
    for (i = 0; i + 2 < list.length; i++) {
      var g = [list[i], list[i + 1], list[i + 2]];
      if (g[0].d - g[2].d > T.span || g.some(function (e) { return e.near < T.hold; })) continue;
      S.traitCd = T.every;
      merge(g);
      return;
    }
  }
  function merge(g) {
    var lead = g.slice().sort(function (a, b) { return b.max - a.max; })[0], mid = g[1].d;
    var sum = function (k) { return g.reduce(function (s, e) { return s + e[k]; }, 0); };
    var keep = S.ef.t.keep, hp = sum('hp') * keep, max = sum('max') * keep, sh = sum('sh') * keep, shMax = sum('shMax') * keep, gold = sum('gold'), pts = sum('pts'), xp = sum('xp'), dmg = sum('dmg');
    var spd = Math.min(g[0].spd, g[1].spd, g[2].spd);
    g.forEach(function (e) { if (e !== lead) { e.dead = true; e.merged = true; fx({ k: 'bolt', x: e.x, y: e.y - 0.3, x2: lead.x, y2: lead.y - 0.3, life: 0.25, col: '#ffd23f' }); } });
    lead.hp = hp; lead.max = max; lead.sh = sh; lead.shMax = shMax; lead.gold = gold; lead.pts = pts; lead.xp = xp; lead.dmg = dmg; lead.spd = spd;
    lead.r = Math.min(0.46, lead.r * 1.35); lead.combo = 3; lead.name = 'Zestaw: ' + lead.name;
    place(lead, mid);
    cue('hammer');
    proc();
    fx({ k: 'ring', x: lead.x, y: lead.y - 0.2, max: 1, life: 0.45, col: '#ffd23f' });
    fx({ k: 'text', x: lead.x, y: lead.y - 1.1, life: 1.2, text: 'ZESTAW!', col: '#ffd23f' });
  }
  function mech(m) { return S.ef.mech === m; }
  /* czy ten wróg „nosi” cechę swojej frakcji (które klasy, mówi lista) */
  function carrier(e, list) { return !e.dead && !e.boss && list.indexOf(e.cls) >= 0; }
  var JAMMERS = ['brute', 'shield'], WRECKS = ['brute', 'shield'], ROOTERS = ['brute', 'shield'], CASTERS = ['brute'], SMOKERS = ['brute', 'shield'], PRIESTS = ['runner'];
  /* Wieża wyłączona z walki: ogłuszona wybuchem dyni albo zamieniona w żabę. Brama jest za wielka na jedno i drugie. */
  function towerOff(t) { return t.off > 0 || t.frogT > 0; }
  /* Ekranogłowi: ekran w pobliżu skraca zasięg wieży; piorun robi zwarcie */
  function jammed(t) {
    return mech('jam') && t.type !== 'legend' && S.enemies.some(function (e) { return carrier(e, JAMMERS) && !(e.shortT > 0) && dist(t.c, t.r, e.x, e.y) <= S.ef.t.r; });
  }
  /* Kompania Moro (dawniej Meblowy bunt): wrak osłania idących tuż za nim */
  function covered(e) {
    var T = S.ef.t;
    return S.wrecks.some(function (w) { return w.d > e.d && w.d - e.d <= T.reach; });
  }
  /* Klan cienia: w dym nie da się celować (obszarówki, brama, przeskoki i umiejętności trafiają normalnie) */
  function hidden(e) { return S.clouds.some(function (c) { return dist(c.x, c.y, e.x, e.y) <= c.r; }); }
  function nearestTower(e, range, ok) {
    var best = null, bd = range;
    S.towers.forEach(function (t) { if (t.type !== 'legend' && ok(t)) { var d = dist(t.c, t.r, e.x, e.y); if (d <= bd) { bd = d; best = t; } } });
    return best;
  }
  function bombTick(dt) {
    var T = S.ef.t;
    for (var i = S.bombs.length - 1; i >= 0; i--) {
      var b = S.bombs[i];
      b.t -= dt; b.d = Math.min(S.road.len - 0.1, b.d + T.roll / T.fuse * dt);
      var p = pathPos(b.d); b.x = p.x; b.y = p.y;
      if (b.t > 0) continue;
      S.bombs.splice(i, 1);
      cue('boom');
      fx({ k: 'boom', x: b.x, y: b.y, max: 0.9, life: 0.35, col: '#ff8a1c' });
      var tw = nearestTower(b, T.range, function (t) { return !towerOff(t) && !(t.offImm > 0); });
      if (!tw) continue;
      tw.off = T.stun; tw.offImm = T.stun + T.immune;
      proc();
      fx({ k: 'bolt', x: b.x, y: b.y - 0.2, x2: tw.c, y2: tw.r - 0.4, life: 0.25, col: '#ffb43c' });
    }
  }
  function rootTick(e, dt) {
    var T = S.ef.t;
    if (!carrier(e, ROOTERS)) return;
    if (e.rootT > 0) { e.rootT -= dt; if (e.burn.length) e.rootT = 0; return; }
    if (e.castT > 0) { e.castT -= dt; return; }
    if (e.burn.length || e.stunT > 0 || e.d < 1.5) return;
    e.rootT = T.time; e.castT = T.every;
    proc();
    fx({ k: 'ring', x: e.x, y: e.y, max: 0.7, life: 0.4, col: '#8a5a32' });
  }
  function frogTick(e, dt) {
    var T = S.ef.t;
    if (!carrier(e, CASTERS) || e.stunT > 0) return;
    e.castT -= dt;
    if (e.castT > 0) return;
    var tw = nearestTower(e, T.range, function (t) { return !towerOff(t) && !(t.frogImm > 0); });
    if (!tw) { e.castT = 0.5; return; }
    e.castT = T.every; tw.frogT = T.time; tw.frogImm = T.time + T.immune;
    proc();
    cue('zap');
    fx({ k: 'bolt', x: e.x, y: e.y - 0.5, x2: tw.c, y2: tw.r - 0.5, life: 0.35, col: '#7dff5a' });
    fx({ k: 'text', x: tw.c, y: tw.r - 1.1, life: 1.2, text: 'ŻABA!', col: '#9dff6a' });
  }
  function smokeTick(e) {
    var T = S.ef.t;
    if (!carrier(e, SMOKERS) || e.smoked || e.hp >= e.max * T.at) return;
    e.smoked = true;
    S.clouds.push({ x: e.x, y: e.y, r: T.r, t: T.time, max: T.time });
    proc();
    cue('keg');
    fx({ k: 'ring', x: e.x, y: e.y, max: T.r, life: 0.35, col: '#9a8ab8' });
  }
  function blessTick(e, dt) {
    var T = S.ef.t;
    if (!carrier(e, PRIESTS) || e.stunT > 0) return;
    e.castT -= dt;
    if (e.castT > 0) return;
    var who = null;
    S.enemies.forEach(function (o) { if (o !== e && !o.dead && !o.boss && !(o.blessT > 0) && !(o.inv > 0) && dist(o.x, o.y, e.x, e.y) <= T.range && (!who || o.d > who.d)) who = o; });
    if (!who) { e.castT = 0.5; return; }
    e.castT = T.every; who.inv = T.time; who.blessT = T.time;
    proc();
    cue('heal');
    fx({ k: 'bolt', x: e.x, y: e.y - 0.5, x2: who.x, y2: who.y - 0.4, life: 0.3, col: '#ffe27a' });
  }
  /* co zostawia po sobie pokonany wróg nowej frakcji */
  function traitDie(e) {
    var T = S.ef.t;
    if (mech('bomb') && !e.boss && e.cls !== 'swarm' && !e.burn.length) S.bombs.push({ d: e.d, x: e.x, y: e.y, t: T.fuse });
    else if (mech('wall') && !e.boss && WRECKS.indexOf(e.cls) >= 0) {
      if (S.wrecks.length >= T.max) S.wrecks.shift();
      S.wrecks.push({ d: e.d, x: e.x, y: e.y, t: T.time, si: e.si, dir: e.dir, flip: e.flip });
    } else if (mech('ghost') && !e.boss) {
      var who = null, bd = T.range;
      S.enemies.forEach(function (o) { if (o !== e && !o.dead && !o.boss && o.ghosts < T.max) { var d = dist(o.x, o.y, e.x, e.y); if (d <= bd) { bd = d; who = o; } } });
      if (!who) return;
      var bonus = e.max * T.share;
      who.hp += bonus; who.max += bonus; who.ghosts++;
      proc();
      fx({ k: 'bolt', x: e.x, y: e.y - 0.4, x2: who.x, y2: who.y - 0.4, life: 0.4, col: '#ffd66e' });
      fx({ k: 'ring', x: who.x, y: who.y - 0.2, max: 0.6, life: 0.4, col: '#ffd66e' });
    }
  }
  /* działanie cechy w czasie fali (przed ruchem wrogów) */
  function traitTick(dt) {
    var m = S.ef.mech, i;
    if (!m) return;
    S.towers.forEach(function (t) { ['off', 'offImm', 'frogT', 'frogImm'].forEach(function (k) { if (t[k] > 0) t[k] -= dt; }); });
    if (m === 'combo') comboTick(dt);
    else if (m === 'bomb') bombTick(dt);
    else if (m === 'root' || m === 'frog' || m === 'smoke' || m === 'bless') {
      for (i = 0; i < S.enemies.length; i++) {
        var e = S.enemies[i];
        if (m === 'root') rootTick(e, dt); else if (m === 'frog') frogTick(e, dt); else if (m === 'smoke') smokeTick(e); else blessTick(e, dt);
      }
    }
    for (i = S.wrecks.length - 1; i >= 0; i--) { S.wrecks[i].t -= dt; if (S.wrecks[i].t <= 0) S.wrecks.splice(i, 1); }
    for (i = S.clouds.length - 1; i >= 0; i--) { S.clouds[i].t -= dt; if (S.clouds[i].t <= 0) S.clouds.splice(i, 1); }
  }

  /* ---------- aktualizacja ---------- */
  function update(dt) {
    if (S.result) return;
    var i, e, t;
    S.time += dt;
    if (S.banner) { S.banner.t += dt; if (S.banner.t > S.banner.life) S.banner = null; }
    for (i = S.fx.length - 1; i >= 0; i--) {
      var f = S.fx[i];
      f.t += dt;
      if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 6 * dt; }
      if (f.k === 'num' || f.k === 'text') f.y -= 0.7 * dt;
      if (f.t >= f.life) S.fx.splice(i, 1);
    }
    for (i = 0; i < S.towers.length; i++) { t = S.towers[i]; if (t.anim > 0) t.anim -= dt; }
    if (S.phase !== 'wave') return;
    S.fight += dt;                      // czas samej walki (do rankingu)
    S.waveT += dt;
    var c = S.castle;
    for (var id in c.cd) if (c.cd[id] > 0) c.cd[id] = Math.max(0, c.cd[id] - dt);
    tickCasts(dt);

    traitTick(dt);
    if (S.spawnQ.length) {
      S.spawnT -= dt;
      if (S.spawnT <= 0) {
        var q = S.spawnQ.shift();
        if (q.boss !== undefined) spawnBoss(q.boss); else spawn(q.ui, 0, false).lane = LANES[(S.laneN = (S.laneN || 0) + 1) % LANES.length];
        S.spawnT = q.gap;
      }
    }
    var auraTowers = S.towers.filter(function (o) { return has(o, 'aura'); });
    var fog = own('mgla');
    var pickets = S.enemies.filter(function (o) { return o.strikeT > 0 && !o.dead; });                                   // Strajk: nikt ich nie wyminie
    var healers = S.enemies.filter(function (o) { return o.heal && !o.dead; });
    for (i = 0; i < S.enemies.length; i++) {
      e = S.enemies[i];
      if (e.dead) continue;
      if (e.flash > 0) e.flash -= dt;
      if (e.numT > 0) e.numT -= dt;
      if (e.inv > 0) e.inv -= dt;
      ['slowT', 'crackT', 'rotT', 'weakT', 'boomT', 'moltenT', 'chainT', 'starT', 'tossT', 'shortT', 'hasteT', 'blessT', 'netT', 'floatT', 'strikeT', 'craterT', 'handT', 'rootsT'].forEach(function (k) { if (e[k] > 0) e[k] -= dt; });
      if (e.fever) { tickFever(e, dt); if (e.dead) continue; }
      for (var b = e.burn.length - 1; b >= 0; b--) {
        var br = e.burn[b], step = Math.min(dt, br.t);
        br.t -= dt;
        hit(e, br.dps * step, 'fire', null, { dot: true });
        if (e.dead || !e.burn[b]) break;
        if (br.t <= 0) e.burn.splice(b, 1);
      }
      if (e.dead) continue;
      if (e.poisonT > 0) {
        e.poisonT -= dt;
        hit(e, (e.pdps + (e.pgiant ? e.max * e.pgiant : 0)) * dt, 'poison', null, { dot: true });
        if (e.dead) continue;
      } else { e.plague = false; e.pgiant = 0; }
      if (e.boss === 'summon') {
        e.sumT -= dt;
        if (e.sumT <= 0) { e.sumT = 4; for (var sm = 0; sm < 2 * DATA.CROWD.n; sm++) spawn(3, Math.max(0, e.d - 0.3 - sm * 0.4 / DATA.CROWD.n), true); }
      }
      for (var h = 0; h < healers.length; h++) {
        var hl = healers[h];
        if (hl !== e && !hl.dead && dist(hl.x, hl.y, e.x, e.y) < 1.35) { e.hp = Math.min(e.max, e.hp + e.max * 0.03 * dt); break; }
      }
      var slow = e.slowT > 0 ? e.slow : 0;
      if (e.weakT > 0) slow += 0.1;
      if (fog) { e.mist = (e.mist || 0) + dt; slow += Math.min(1, e.mist / fog.ramp) * fog.max * (e.boss ? 0.5 : 1); }      // Mgła z bagien
      if (e.craterT > 0) slow += e.craterS;
      if (auraTowers.some(function (a) { return dist(a.c, a.r, e.x, e.y) <= DATA.TOWERS[a.type].range + 0.3; })) slow += 0.1;
      var speed = e.spd * (1 - Math.min(0.5, slow));
      if (e.rage && e.hp < e.max * 0.5) speed *= 1.4;
      if (e.hasteT > 0) speed *= 1 + S.ef.t.haste;
      if (e.rootT > 0) speed = 0;
      if (e.stunT > 0) { e.stunT -= dt; speed = 0; }
      var stride = speed * dt;
      for (var k = 0; k < pickets.length; k++) {
        var line = pickets[k].d - 0.3;
        if (pickets[k] !== e && e.d <= pickets[k].d && e.d + stride > line) stride = Math.max(0, line - e.d);
      }
      e.d += stride;
      e.walk += stride * 7;
      if (e.d >= S.road.len - 0.1) {
        if (S.portalT > 0 && S.portalLeft > 0 && !e.boss && !e.ported) {                     // Portal ratunkowy: każdego tylko raz
          S.portalLeft--; e.ported = true;
          fx({ k: 'ring', x: e.x, y: e.y - 0.2, max: 0.9, life: 0.45, col: '#c9a6ff' });
          place(e, 0.2);
          fx({ k: 'ring', x: e.x, y: e.y - 0.2, max: 0.9, life: 0.45, col: '#7ee8ff' });
          continue;
        }
        e.dead = true;
        var loss = castleLoss(e.dmg, e.boss);
        S.hp -= loss;
        if (loss > 0) S.waveHurt = true;
        cue('hurt');
        fx({ k: 'text', x: c.x, y: c.y - 1.4, life: 0.9, text: loss ? '-' + loss + ' HP' : S.lossMsg, col: loss ? '#ff6a5a' : '#ffe38a' });
        if (S.hp <= 0) { S.hp = 0; S.result = 'lose'; return; }
        continue;
      }
      var p = lanePos(e);
      e.x = p.x; e.y = p.y;
      if (p.dx > 0.1) { e.dir = 'r'; e.flip = false; } else if (p.dx < -0.1) { e.dir = 'r'; e.flip = true; } else { e.dir = p.dy > 0 ? 'd' : 'u'; e.flip = false; }
    }

    var cooling = overheated();                       // Przegrzanie: stygnące wieże i brama nie robią nic
    for (i = 0; !cooling && i < S.towers.length; i++) {
      t = S.towers[i];
      if (S.ef.mech === 'jam') { var jam = jammed(t); if (jam && !t.wasJam) proc(); t.wasJam = jam; }
      if (towerOff(t)) continue;
      if (t.type === 'legend') gateTick(t, dt);
      if (t.freezeCd > 0) t.freezeCd -= dt;
      if (t.stormCd > 0) t.stormCd -= dt;
      t.cd -= dt;
      if (t.cd > 0) continue;
      var st = stats(t);
      var rate = st.rate * (slowed(t) ? BOSS_SLOW.rate : 1);
      if (fire(t, st, dt)) t.cd = (t.type !== 'legend' && DATA.TOWERS[t.type].atk === 'keg' ? 2.5 * DATA.TOWERS.tavern.rate / rate : 1 / rate);
      else t.cd = 0.05;
    }

    for (i = S.shots.length - 1; i >= 0; i--) {
      var s = S.shots[i];
      s.el += dt;
      var k = Math.min(1, s.el / s.dur);
      if (s.tg && !s.tg.dead) { s.tx = s.tg.x; s.ty = s.tg.y - 0.25; }
      s.x = s.sx + (s.tx - s.sx) * k;
      s.y = s.sy + (s.ty - s.sy) * k - (s.kind === 'lob' ? Math.sin(Math.PI * k) * 1.6 : s.kind === 'ball' ? Math.sin(Math.PI * k) * 0.35 : 0);
      if (k >= 1) { S.shots.splice(i, 1); if (s.tg) s.ty = s.tg.y; landShot(s); }
    }
    for (i = S.saws.length - 1; i >= 0; i--) {
      var w = S.saws[i], mv = 5 * dt;
      w.d -= mv; w.left -= mv; w.spin += dt * 20;
      var wp = pathPos(w.d);
      w.x = wp.x; w.y = wp.y;
      for (var m = 0; m < S.enemies.length && w.hit.length < 4; m++) {
        e = S.enemies[m];
        if (!e.dead && w.hit.indexOf(e.eid) < 0 && dist(e.x, e.y, wp.x, wp.y) <= 0.45 + e.r) { w.hit.push(e.eid); strike(w.t, w.st, e, w.dmg, w.ctx, {}); }
      }
      if (w.left <= 0 || w.d <= 0.5 || w.hit.length >= 4) S.saws.splice(i, 1);
    }
    moveMinions(dt);
    for (i = S.kegs.length - 1; i >= 0; i--) {
      var keg = S.kegs[i];
      if (keg.arm > 0) { keg.arm -= dt; continue; }
      var trig = S.enemies.some(function (o) { return !o.dead && dist(o.x, o.y, keg.x, keg.y) <= 0.3 + o.r; });
      if (!trig) continue;
      S.kegs.splice(i, 1);
      var owner = S.towers.filter(function (o) { return o.id === keg.owner; })[0];
      if (!owner) continue;
      var kst = stats(owner), kctx = attackCtx(owner);
      var kdmg = kst.dmg * kctx.mult * (keg.weak && own('sploty') ? own('sploty').borrow : 1);
      area(owner, kst, keg.x, keg.y, kst.splash, kdmg, kctx);
      if (keg.echo && own('echo')) S.pending.push({ k: 'echo', id: 'echo', t: own('echo').delay, tid: owner.id, x: keg.x, y: keg.y, dmg: kdmg });
    }
    for (i = S.patches.length - 1; i >= 0; i--) {
      var pa = S.patches[i];
      pa.t -= dt;
      S.enemies.forEach(function (o) {
        if (o.dead || dist(o.x, o.y, pa.x, pa.y) > 0.55 + o.r) return;
        if (pa.kind === 'fire') hit(o, pa.power * dt * (1), 'fire', null, { dot: true });
        else if (pa.kind === 'poison') { o.poisonT = Math.max(o.poisonT, 0.3); o.pdps = Math.max(o.pdps, pa.power); o.shred = Math.max(o.shred, 0.5); }
        else if (mech('cold')) o.hasteT = Math.max(o.hasteT, 0.2);
        else { o.slow = Math.max(o.slowT > 0 ? o.slow : 0, pa.power); o.slowT = Math.max(o.slowT, 0.2); }
      });
      if (pa.t <= 0) S.patches.splice(i, 1);
    }
    c.atk -= dt;
    if (c.atk <= 0) {
      var near = null, nd = 2.9;
      S.enemies.forEach(function (o) { if (!o.dead && !(S.clouds.length && hidden(o))) { var d = dist(c.x, c.y, o.x, o.y); if (d < nd) { nd = d; near = o; } } });
      if (near) {
        var cd = 30 * S.mods.hdmg * (1 + c.dmgBonus) * (1 + 0.12 * (c.lvl - 1));
        if (Math.random() < S.mods.crit) cd *= 2;
        fx({ k: 'bolt', x: c.x, y: c.y - 1.5, x2: near.x, y2: near.y - 0.25, life: 0.12, col: S.f.col });
        hit(near, cd, 'phys', null, {});
        c.atk = 0.7;
      } else c.atk = 0.1;
    }
    for (i = S.enemies.length - 1; i >= 0; i--) if (S.enemies[i].dead) S.enemies.splice(i, 1);
    if (!S.spawnQ.length && !S.enemies.length && !S.thralls.length && !S.result) endWave();
  }

  /* ---------- odblokowywanie zamków ---------- */
  /* czy zamek jest nagrodą, której gracz jeszcze nie ma. progress: { total: suma punktów po mnożniku, open: { zamek: true } } */
  function castleLocked(progress, castle) {
    var U = DATA.UNLOCK;
    var reward = U.single.castle === castle || U.total.some(function (q) { return q.castle === castle; });
    return reward && !(progress && progress.open && progress.open[castle]);
  }
  /* dolicza skończoną grę. Zwraca nowy postęp, punkty doliczone do licznika i zamki odblokowane tą grą (po kolei). */
  function unlockApply(progress, diff, score) {
    var U = DATA.UNLOCK, open = {}, k, fresh = [];
    var before = Math.max(0, progress && +progress.total || 0);
    for (k in progress && progress.open || {}) if (progress.open[k]) open[k] = true;
    var gain = Math.round(Math.max(0, score) * (U.mult[diff] || 0));
    var next = { total: before + gain, open: open };
    function give(castle) { if (!open[castle]) { open[castle] = true; fresh.push(castle); } }
    U.total.forEach(function (q) { if (next.total >= q.at) give(q.castle); });
    if (U.single.diffs.indexOf(diff) >= 0 && gain >= U.single.at) give(U.single.castle);
    return { progress: next, before: before, gain: gain, fresh: fresh };
  }

  /* ---------- zapis ---------- */
  var KEEP = ['id', 'type', 'c', 'r', 'o', 'k', 'path', 'level', 'cards', 'mastery', 'spentGold', 'spentPts', 'mode', 'offer', 'n'];
  function save() {
    if (!S || S.result || S.phase !== 'build') return null;
    var c = S.castle;
    return JSON.stringify({ v: 3, seed: S.seed, faction: S.f.id, diff: S.did, theme: S.theme.id, enemy: S.ef.id, nodes: S.road.nodes, fields: S.fields,
      wave: S.wave, gold: S.gold, points: S.points, hp: S.hp, hpMax: S.hpMax, kills: S.kills, byWave: S.byWave, score: S.score, scoreHp: S.scoreHp, scoreTime: S.scoreTime, scoreGold: S.scoreGold, sold: S.sold, fight: S.fight, real: S.real, time: S.time, tid: S.tid, rerollFree: S.rerollFree, rerollCost: S.rerollCost,
      kegs: S.kegs, souls: S.souls, abil: S.abil, bonus: S.bonus, cardFree: S.cardFree, cardCost: S.cardCost,
      castle: { lvl: c.lvl, xp: c.xp, need: c.need, pending: c.pending, offer: c.offer, got: c.got, cd: c.cd, dmgBonus: c.dmgBonus },
      towers: S.towers.map(function (t) { var o = {}; KEEP.forEach(function (k) { o[k] = t[k]; }); return o; }) });
  }
  function load(text) {
    var d = JSON.parse(text);
    if (!d || d.v !== 3) return null;
    newGame({ faction: d.faction, diff: d.diff, enemy: ({ furniture: 'moro', haunted: 'zoo' })[d.enemy] || d.enemy, nodes: d.nodes, seed: d.seed });        // starsze zapisy miały losową mapę; teraz idzie za frakcją
    ['wave', 'gold', 'points', 'hp', 'hpMax', 'kills', 'time', 'tid', 'rerollFree', 'rerollCost', 'fields', 'kegs', 'abil', 'bonus', 'cardFree', 'cardCost'].forEach(function (k) { S[k] = d[k]; });
    S.souls = d.souls || 0;
    S.byWave = d.byWave || [];            // zapis ze starszej wersji nie ma punktów z wcześniejszych fal
    S.score = d.score || 0; S.scoreHp = d.scoreHp || 0; S.scoreTime = d.scoreTime || 0; S.scoreGold = d.scoreGold || 0; S.sold = d.sold || 0; S.fight = d.fight || 0; S.real = d.real || 0;
    for (var k in d.castle) S.castle[k] = d.castle[k];
    S.towers = d.towers.map(function (o) { o.cd = 0.3; o.freezeCd = 0; o.stormCd = 8; o.grateCd = 2; o.grateT = 0; o.salvoT = 0; o.souls = 0; o.anim = 0; o.off = o.offImm = o.frogT = o.frogImm = 0; return o; });
    return S;
  }

  return {
    COLS: COLS, ROWS: ROWS, get S() { return S; }, newGame: newGame, load: load, save: save, update: update, startWave: startWave,
    build: build, buildState: buildState, cellState: cellState, cost: cost, count: count, regularCount: regularCount, unlocked: unlocked, unlockWave: unlockWave, nextWave: nextWave, nextBoss: nextBoss,
    towerAt: towerAt, def: def, stats: stats, sell: sell, sellValue: sellValue, move: move, coveredCells: coveredCells, pathPos: pathPos,
    footprint: footprint, gateSpot: gateSpot, gateSpots: gateSpots, placeState: placeState, zoneCells: zoneCells,
    offer: offer, choose: choose, canUpgrade: canUpgrade, canReroll: canReroll, reroll: reroll, upCost: upCost, maxLevel: maxLevel,
    castleOffer: castleOffer, castleChoose: castleChoose, castleReroll: castleReroll, canCastleReroll: canCastleReroll,
    abilities: abilities, ability: ability, playable: playable, skill: skill, swapSkills: swapSkills, skillReady: skillReady, skillCd: skillCd, autoAim: autoAim, abilityDamage: abilityDamage, overheated: overheated,
    castleLocked: castleLocked, unlockApply: unlockApply, slowed: slowed, jammed: jammed, towerOff: towerOff, BOSS_SLOW: BOSS_SLOW, towerName: towerName, hpScale: hpScale
  };
})(typeof DATA !== 'undefined' ? DATA : require('./data.js'), typeof Roads !== 'undefined' ? Roads : require('./roads.js'));
if (typeof module !== 'undefined') module.exports = GAME;
