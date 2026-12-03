/* Rysowanie i sterowanie demo. Cała logika gry jest w game.js. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var stageEl = $('stage'), world = $('world'), cv = $('cv'), ctx = cv.getContext('2d'), topCv = $('top'), tctx = topCv.getContext('2d');
  var CW = 80, TOP = 62, W = 16 * CW, H = TOP + 9 * CW + 8, SPR = CW / 120, FOOT = 17;
  var LIFT = 52, HOLD = 0.8, TAP = 0.4;
  var K = 1;                       // piksele urządzenia na piksel logiczny planszy
  /* układ w jednostkach sceny; k = ile jednostek sceny ma 1 jednostka planszy; ox, oy, ew, eh = płótno poza planszą (jednostki planszy) */
  var L = { s: 1, w: 915, h: 412, x: 0, y: 0, bx: 123, by: 0, bw: 668, bh: 412, k: 0.52, ox: 236, oy: 0, ew: 1753, eh: 790 };
  var pages = [], outlineCache = {}, ground = null, decor = [], blocks = [];
  var sel = null, buildType = null, hover = null, drag = null, finger = null, wasPlacing = false;
  var aim = null, aimFlash = null;            // celowanie umiejętności (przeciąganie) i błysk po celowaniu samym
  var speed = 1, clock = 0, modal = null, ghostUntil = 0, drawerOpen = false;
  var w2 = { state: 'idle', since: 0 };                 // idle | hold | open
  var u5 = { view: 'orbs', info: false, sure: false }, baseDirty = true;
  var pick = { faction: null, diff: 'normal' };
  var SAVE = 'bib-demo2-save', LAST = 'bib-demo2-last', PICK = 'bib-demo2-pick', SET = 'bib-demo2-set';
  var cfg = { sound: true, vib: true, fx: true, draw: true, nick: '', share: null, shareV: 0 };     // share: null = jeszcze nie pytaliśmy o publiczny ranking
  /* wersja testowa nowych zasad nie wysyła wyników i nie pyta o zgodę: publiczny ranking ma jeszcze stare zasady */
  function net() { return !DATA.TEST_BUILD; }
  var APP = !!window.BibApp;      // w aplikacji na Androida działa mostek do systemu
  /* tryb PC: komputer z myszą (nie aplikacja); window.__pc wymusza albo wyłącza (testy) */
  var PC = window.__pc !== undefined ? !!window.__pc : (!APP && !!window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  /* gęstość obrazu na komputerze (px na jednostkę planszy): płótno do PC_RES (telefon 1,5), podłoże liczone do PC_GROUND (telefon 1).
     Malowanie podłoża trwa ok. 0,4 s przy 1, 0,6 s przy 1,27 (monitor 1080p) i 0,85 s przy 1,5; przy 2 byłoby 1,5 s. */
  var PC_BUILD = '03.12.2026';        // znacznik wydania pokazywany w menu głównym (komputer i telefon): zmieniać przy każdej publikacji i przed budową APK (po nim widać, czy gra jest świeża)
  var PCQ = 1920 / 915, pcShown = false, PC_RES = 2, PC_GROUND = 1.5;
  ONLINE.setPc(PC);               // komputer ma osobną listę publiczną
  var DEV = PC ? 'komputer' : 'telefon', DEV_IN = PC ? 'w komputerze' : 'w telefonie';
  var DOOR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 3H4v18h7 M10 12h11 M17 8l4 4-4 4"/></svg>';
  function say(id, buzz) { SFX.play(id); if (buzz) SFX.buzz(buzz === true ? id : buzz); }
  var awake = null;
  /* ekran nie gaśnie w trakcie gry; w menu wraca zwykłe wygaszanie */
  function keepAwake(on) {
    if (on === awake) return;
    awake = on;
    try {
      if (APP) window.BibApp.keepAwake(on);
      else if (navigator.wakeLock) {
        if (on) navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; }).catch(function () { awake = null; });
        else if (wakeLock) { wakeLock.release(); wakeLock = null; }
      }
    } catch (e) { }
  }
  var wakeLock = null;
  var S = function () { return GAME.S; };

  function store(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } }
  function fetchStore(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function sx(c) { return c * CW + CW / 2; }
  function sy(r) { return TOP + r * CW + CW / 2; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function now() { return (window.performance ? performance.now() : Date.now()) / 1000; }

  /* ---------- obrazki ---------- */
  /* Arkusze nowych frakcji wrogów (ASSETS.lazy) wczytują się dopiero przed grą z nimi, a przy innej frakcji są zwalniane,
     żeby telefon nie trzymał w pamięci wszystkich naraz. */
  var lazyPage = {};
  function loadAssets(done) {
    Object.keys(ASSETS.lazy || {}).forEach(function (id) { ASSETS.lazy[id].forEach(function (i) { lazyPage[i] = id; }); });
    var eager = ASSETS.pages.map(function (u, i) { return i; }).filter(function (i) { return !lazyPage[i]; }), left = eager.length;
    eager.forEach(function (i) {
      var im = new Image();
      im.onload = im.onerror = function () { if (--left === 0) done(); };
      im.src = ASSETS.pages[i];
      pages[i] = im;
    });
  }
  function pageImg(i) {
    if (!pages[i]) { var im = new Image(); im.src = ASSETS.pages[i]; pages[i] = im; }
    return pages[i];                    // niewczytany jeszcze obrazek po prostu się nie narysuje
  }
  /* pola specjalne (pola.js): rysowanie podstawek, kryształów poziomu wieży i meteorów na starcie gry */
  POLA.init({ page: pageImg, K: function () { return K; }, onImpact: function () { say('boom'); } });
  function enemyPages(id) { for (var i in lazyPage) { if (lazyPage[i] === id) pageImg(+i); else pages[+i] = null; } }
  /* ---------- paczka HD (tylko tryb PC) ----------
     Pliki demo/hd/<id>.js (generuje tools/pack_hd.py) mają te same sprite'y 2 razy gęstsze: t-<Bastion> (wieże i brama),
     e-<frakcja wrogów> (klatki chodu), m-<mapa> (kafle podłoża 960 px). Gra doczytuje tylko trzy pliki bieżącej rozgrywki;
     dopóki się nie wczytają (albo gdy pliku nie ma), rysuje zwykłe grafiki. Układ i rozmiary liczy się zawsze ze zwykłych
     (ASSETS.s); HD podmienia tylko źródło obrazu (src). Telefon i aplikacja nie pobierają niczego z tego katalogu. */
  var HD = PC && window.__hd !== false, hdState = {}, hdOwn = {};
  ASSETS.hd = {};
  ASSETS.hdAdd = function (id, uris, sprites, tiles) {
    var base = ASSETS.pages.length, left = uris.length, k;
    hdOwn[id] = [];
    uris.forEach(function (u, i) {
      ASSETS.pages.push(u);
      hdOwn[id].push(base + i);
      var im = new Image();
      im.onload = im.onerror = function () { if (--left === 0) done(); };
      im.src = u;
      pages[base + i] = im;
    });
    for (k in sprites) { sprites[k][0] += base; sprites[k][7] = 2; ASSETS.hd[k] = sprites[k]; }
    hdState[id] = 'ok';
    /* mapa: kafle wczytują się po arkuszu z kamykami, żeby tło malowało się od nowa tylko raz */
    function done() { hdReady(); if (tiles && window.MAPY2 && MAPY2.hdTiles) MAPY2.hdTiles(tiles.id, tiles.uris, mapReady); }
    if (!uris.length) done();
  };
  function hdReady() { outlineCache = {}; baseDirty = true; if (S()) initThumbs(); }
  /* miniatury wież na pasku i na przyciskach trybu PC (po doczytaniu HD rysują się od nowa) */
  function initThumbs() {
    types().forEach(function (type) {
      var name = type === 'legend' ? 'gate_' + S().f.id + '_v' : 't_' + S().f.id + '_' + type;
      ['tb-', 'pct-'].forEach(function (p) { var b = $(p + type); if (b) thumb(b.getElementsByTagName('canvas')[0], name); });
    });
  }
  function hdWant(id) {
    if (!HD) return;
    if (hdState[id] === 'ok') { (hdOwn[id] || []).forEach(function (i) { if (!pages[i]) { var im = new Image(); im.onload = hdReady; im.src = ASSETS.pages[i]; pages[i] = im; } }); return; }
    if (hdState[id]) return;
    hdState[id] = 'load';
    var s = document.createElement('script');
    s.src = 'hd/' + id + '.js';
    s.onerror = function () { hdState[id] = 'fail'; };
    document.head.appendChild(s);
  }
  /* trzy pliki bieżącej gry; arkusze wrogów innych frakcji są zwalniane jak przy zwykłych grafikach */
  function hdSync() {
    if (!HD || !S()) return;
    var want = { }; want['t-' + S().f.id] = 1; want['e-' + S().ef.id] = 1; want['m-' + S().theme.id] = 1;
    Object.keys(hdOwn).forEach(function (id) { if (id.charAt(0) === 'e' && !want[id]) hdOwn[id].forEach(function (i) { pages[i] = null; }); });
    Object.keys(want).forEach(hdWant);
  }
  /* skąd rysować sprite: z paczki HD, gdy jest wczytana, inaczej zwykły; s[7] = gęstość (2 dla HD) */
  function src(name) {
    var h = ASSETS.hd[name];
    if (h) { var im = pages[h[0]]; if (im && im.complete && im.naturalWidth) return h; }
    return ASSETS.s[name];
  }
  /* rysuje sprite tak, żeby punkt podstawy modelu znalazł się w (x, y) */
  function sprite(g, name, x, y, scale, flip) {
    var s = src(name);
    if (!s) return;
    var k = SPR * (scale || 1) / (s[7] || 1);
    if (flip) {
      g.save(); g.translate(x, y); g.scale(-1, 1);
      g.drawImage(pageImg(s[0]), s[1], s[2], s[3], s[4], -s[5] * k, -s[6] * k, s[3] * k, s[4] * k);
      g.restore();
    } else g.drawImage(pageImg(s[0]), s[1], s[2], s[3], s[4], x - s[5] * k, y - s[6] * k, s[3] * k, s[4] * k);
  }
  /* Bastiony: sprite'y 2x gęstsze (rysowane w skali CASTLE_K), pierścień pod spodem na ciemnych mapach, osobne miniatury i portrety. */
  var CASTLE_K = 0.5;
  function castleSprite(g, id, x, y, dark) {
    if (dark) sprite(g, 'castle_' + id + '_r', x, y, CASTLE_K);
    sprite(g, 'castle_' + id, x, y, CASTLE_K);
  }
  function thumb(canvas, name) {
    var m = /^castle_([a-z]+)$/.exec(name);
    if (m) { var cw = canvas.width, alt = (cw <= 120 ? 'cs_' : cw <= 300 ? 'ct_' : 'cp_') + m[1]; if (ASSETS.s[alt]) name = alt; }
    var s = src(name), g = canvas.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (!s) return;
    var k = Math.min(canvas.width / s[3], canvas.height / s[4]);
    g.drawImage(pages[s[0]], s[1], s[2], s[3], s[4], (canvas.width - s[3] * k) / 2, (canvas.height - s[4] * k) / 2, s[3] * k, s[4] * k);
  }
  /* Obramówka: czarna bez ulepszeń; potem kolor ścieżki (I cienka, II-III gruba, IV gruba z poświatą). */
  function outlined(name, col, wCol, wBlack, glow) {
    var key = name + '|' + col + '|' + wCol + '|' + wBlack + '|' + glow;
    if (outlineCache[key]) return outlineCache[key];
    var s = src(name), k = SPR * K / (s[7] || 1), pad = Math.ceil((wCol + wBlack + (glow ? 14 : 2)) * K);
    var w = Math.ceil(s[3] * k) + pad * 2, h = Math.ceil(s[4] * k) + pad * 2;
    function grown(radius, color) {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var g = c.getContext('2d');
      for (var a = 0; a < 20; a++) {
        var an = a / 20 * Math.PI * 2;
        g.drawImage(pages[s[0]], s[1], s[2], s[3], s[4], pad + Math.cos(an) * radius * K, pad + Math.sin(an) * radius * K, s[3] * k, s[4] * k);
      }
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = color;
      g.fillRect(0, 0, w, h);
      return c;
    }
    var out = document.createElement('canvas'); out.width = w; out.height = h;
    var o = out.getContext('2d');
    if (glow) {
      var halo = grown(wCol + 1, col);
      o.shadowColor = col; o.shadowBlur = 16 * K;
      o.drawImage(halo, 0, 0); o.drawImage(halo, 0, 0);
      o.shadowBlur = 0;
    }
    o.drawImage(grown(wCol + wBlack, '#0a0a0c'), 0, 0);
    if (wCol) o.drawImage(grown(wCol, col), 0, 0);
    o.drawImage(pages[s[0]], s[1], s[2], s[3], s[4], pad, pad, s[3] * k, s[4] * k);
    return (outlineCache[key] = { c: out, ax: s[5] * k + pad, ay: s[6] * k + pad });
  }
  function drawOutlined(g, o, x, y, bump) {
    bump = bump || 1;
    g.drawImage(o.c, x - o.ax / K * bump, y - o.ay / K * bump, o.c.width / K * bump, o.c.height / K * bump);
  }
  function towerSprite(t) { return 't_' + S().f.id + '_' + t.type; }
  function gateSprite(t) { return 'gate_' + S().f.id + '_' + t.o + (S().f.id === 'crown' && t.grateT > 0 ? '_down' : ''); }
  /* złote koła pod filarami bramy */
  function gateRings(g, t) {
    GAME.footprint(t).forEach(function (p) {
      g.fillStyle = 'rgba(255,196,40,.92)'; ellipse(g, sx(p[0]), sy(p[1]) + 20, 40, 24); g.fill();
      g.fillStyle = '#3a3222'; ellipse(g, sx(p[0]), sy(p[1]) + 20, 31, 18); g.fill();
    });
  }
  function stormCurtain(g, t) {
    var x = sx(t.c), y = sy(t.r) + 22, busy = S().enemies.some(function (e) { return Math.abs(e.d - t.k) <= 2.5; });
    g.lineJoin = 'round';
    for (var i = 0; i < 5; i++) {
      if (!busy && (Math.floor(clock * 6) + i) % 3) continue;
      var u = -36 + i * 18, x0 = t.o === 'v' ? x + u : x + Math.sin(clock * 9 + i) * 6, y0 = t.o === 'v' ? y - 78 : y - 82 + u * 0.8;
      g.beginPath(); g.moveTo(x0, y0);
      for (var s = 1; s < 6; s++) g.lineTo(x0 + Math.sin(clock * 23 + i * 7 + s * 5) * 11, y0 + s * 15);
      g.globalAlpha = busy ? 0.95 : 0.5;
      g.strokeStyle = '#ffe23f'; g.lineWidth = 4.5; g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.stroke();
      g.globalAlpha = 1;
    }
  }
  /* to, co brama zostawia na drodze (kręgi, runy, lawa): osobny obrazek, rysowany pod wrogami */
  function drawGateGround(g, t, alpha) {
    if (alpha !== undefined) g.globalAlpha = alpha;
    sprite(g, 'gateg_' + S().f.id + '_' + t.o, sx(t.c), sy(t.r) + 22, 1);
    g.globalAlpha = 1;
  }
  /* kościany sługa: idzie pod prąd; zielona poświata odróżnia go od wrogów */
  function drawMinion(g, m) {
    var x = sx(m.x), y = sy(m.y) + FOOT, k = m.knight ? 1.3 : 1;
    g.fillStyle = 'rgba(70,255,170,.38)'; ellipse(g, x, y, 26 * k, 12 * k); g.fill();
    g.strokeStyle = '#6dffc0'; g.lineWidth = 2.5; ellipse(g, x, y, 26 * k, 12 * k); g.stroke();
    sprite(g, 'e_night_3_' + m.dir + '_' + (Math.floor(m.walk) % 6), x, y, k, m.flip);
  }
  function drawGate(g, t, alpha) {
    if (alpha !== undefined) g.globalAlpha = alpha;
    drawOutlined(g, outlined(gateSprite(t), '#000000', 0, 3.2, false), sx(t.c), sy(t.r) + 22);
    g.globalAlpha = 1;
    if (S().f.leg.atk === 'storm' && alpha === undefined) stormCurtain(g, t);
  }
  /* rodzaj pola specjalnego, na którym stoi wieża (albo null) */
  function fieldOfTower(t) {
    var s = S(), k = s && t.c !== undefined ? s.fields[t.c + ',' + t.r] : null;
    return k && POLA.kind(k) ? k : null;
  }
  function drawTower(g, t, x, y, alpha) {
    var o, name = towerSprite(t);
    if (!t.level || fieldOfTower(t)) o = outlined(name, '#000000', 0, 2.8, false);       // na polu specjalnym poziom pokazują kryształy
    else o = outlined(name, DATA.PATHS[t.path].col, t.level === 1 ? 2.4 : 4.6, 1.3, t.level === 4);
    if (alpha !== undefined) g.globalAlpha = alpha;
    drawOutlined(g, o, x, y, t.anim > 0 ? 1.04 : 1);
    g.globalAlpha = 1;
  }

  /* ---------- tło ---------- */
  var OBST_DROP = 17.6, OBST_K = 1.06;        // przeszkoda: o ile pod środkiem pola stoi i w jakiej skali
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function ellipse(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
  /* ext = obszar do zamalowania w jednostkach planszy (domyślnie sama plansza); poza planszą ciągnie się ta sama łąka i droga */
  function paintGround(g, th, cells, seed, ext, full, simple) {
    ext = ext || { x0: 0, y0: 0, x1: W, y1: H };
    /* nowy wygląd map (mapy2.js): kafle i drogę liczy gra, a kamyki i kępy tylko w grze (full); gdy kafle się jeszcze wczytują, jest stara mapa */
    if (!simple && window.MAPY2 && MAPY2.has(th.id)) {      // simple: miniatury cudzych frakcji na taśmie losowania, tania mapa bez ładowania kafli
      if (MAPY2.paint(g, th.id, cells, seed, ext, full ? { spr: sprite, max: PC ? PC_GROUND : 1 } : { sprites: false })) return;       // na komputerze podłoże liczone w pełnej gęstości płótna
      MAPY2.want(th.id, mapReady);
    }
    function rnd() { seed = (seed * 16807 + 7) % 2147483647; return (seed & 0xffff) / 0x10000; }
    g.fillStyle = th.ground[0]; g.fillRect(ext.x0, ext.y0, ext.x1 - ext.x0, ext.y1 - ext.y0);
    for (var c = Math.floor(ext.x0 / CW); c < Math.ceil(ext.x1 / CW); c++) for (var r = Math.floor((ext.y0 - TOP) / CW); r < Math.ceil((ext.y1 - TOP) / CW); r++) {
      g.fillStyle = th.ground[((c + r) % 2 + 2) % 2]; g.fillRect(c * CW, TOP + r * CW, CW, CW);
      g.fillStyle = 'rgba(255,255,255,' + (rnd() * 0.035) + ')'; g.fillRect(c * CW, TOP + r * CW, CW, CW);
    }
    function stroke(width, color, dash) {
      g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'butt'; g.setLineDash(dash || []);
      g.beginPath();
      cells.forEach(function (p, i) { var x = sx(p[0]), y = sy(p[1]); if (!i) g.moveTo(Math.min(x - CW, ext.x0 - CW), y); g.lineTo(x, y); });
      var end = cells[cells.length - 1];
      g.lineTo(sx(end[0] + 0.75), sy(end[1]));          // dojście do bramy zamku
      g.stroke(); g.setLineDash([]);
    }
    stroke(CW * 0.94, th.edge);
    stroke(CW * 0.8, th.road);
    if (th.dashes) stroke(4, '#ffd23f', [18, 18]);
    else for (var i = 0; i < 260; i++) {
      var p = cells[1 + (rnd() * (cells.length - 1) | 0)];
      g.fillStyle = 'rgba(0,0,0,.12)'; ellipse(g, sx(p[0]) + (rnd() - 0.5) * 54, sy(p[1]) + (rnd() - 0.5) * 54, 2 + rnd() * 3, 1.5 + rnd() * 2); g.fill();
    }
    return rnd;
  }
  /* ---------- pola specjalne: podstawka, runa, kryształy poziomu wieży, sekwencja meteorów na starcie ---------- */
  var lvRec = {};
  function popOf(t) {
    var r = lvRec[t.id], lv = t.level || 0;
    if (!r || lv < r.lv) { lvRec[t.id] = { lv: lv, t0: -99 }; return {}; }
    if (lv > r.lv) { r.lv = lv; r.t0 = clock; }
    var u = (clock - r.t0) / 0.35;
    return u < 1 ? { pop: lv - 1, popU: u } : {};
  }
  function ownerOf(c, r) {
    var t = GAME.towerAt(c, r);
    return t && t.type !== 'legend' && !(drag && drag.moved && drag.tower === t) ? t : null;
  }
  function crystalState(c, r) {
    var t = ownerOf(c, r);
    if (!t) return { puste: true, poziom: 0 };
    var p = popOf(t);
    return { puste: false, poziom: t.level || 0, sciezka: t.path || 'steel', pop: p.pop, popU: p.popU };
  }
  function fieldKeys(s, fn) {
    Object.keys(s.fields).forEach(function (key) {
      var k = s.fields[key];
      if (!POLA.kind(k)) return;
      var q = key.split(',');
      fn(k, +q[0], +q[1]);
    });
  }
  /* pod wieżami: podstawka, światło i znak (puste pole) albo pierścień w barwie pola (pole z wieżą) */
  function fieldsUnder(g, s, mk) {
    var marked = {};
    mk.list.forEach(function (m) { marked[m.t.id] = 1; });         // znaki Z10 (Chorąży, Przegrzanie, spowolnienie) mają pierwszeństwo przed pierścieniem pola
    fieldKeys(s, function (k, c, r) {
      var cx = sx(c), cy = sy(r), fs = POLA.stan(c, r), own = ownerOf(c, r);
      if (fs && !fs.ladowal) { POLA.zapowiedz(g, k, cx, cy, clock, fs.a); return; }
      POLA.podstawka(g, s.theme.id, k, cx, cy, fs ? fs.sk : 1);
      if (fs && fs.sk < 0.98) return;
      if (own) POLA.pod(g, k, cx, cy, clock, { wieza: true, bezPierscienia: !!marked[own.id] });
      else POLA.pod(g, k, cx, cy, clock, { wieza: false, z: fs ? fs.z : 1, blysk: fs ? fs.blysk : 0 });
    });
  }
  /* przed wieżami: kryształy w łuku, razem z resztą sceny według wysokości */
  function fieldTops(list, s) {
    fieldKeys(s, function (k, c, r) {
      var fs = POLA.stan(c, r);
      if (fs && fs.sk < 0.98) return;
      list.push({ y: sy(r) + 40, f: function () { POLA.krysztaly(ctx, k, sx(c), sy(r), crystalState(c, r), clock); } });
    });
  }
  var fallEl = null;
  function fallBegin() {
    var s = S(), list = [];
    if (!s || cfg.draw === false || POLA.aktywna()) return;
    fieldKeys(s, function (k, c, r) { list.push({ c: c, r: r, cx: sx(c), cy: sy(r), kind: k }); });
    if (!list.length) return;
    if (!fallEl) {
      fallEl = document.createElement('div'); fallEl.id = 'fall';
      fallEl.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;z-index:8;touch-action:none;cursor:pointer';
      fallEl.addEventListener('pointerdown', function (ev) { ev.preventDefault(); say('tap'); POLA.pomin(); fallEnd(); });
      stageEl.appendChild(fallEl);
    }
    fallEl.style.display = 'block';
    POLA.start(list, s.hc);
  }
  function fallEnd() { if (fallEl) fallEl.style.display = 'none'; baseDirty = true; }
  /* klawisz albo klik w panel PC w trakcie meteorów działa jak stuknięcie w ekran: tylko je pomija; true = było co pominąć */
  function fallSkip() {
    if (!POLA.aktywna()) return false;
    say('tap'); POLA.pomin(); fallEnd();
    return true;
  }

  /* ---------- ozdoby mapy: zawsze w całości poza planszą, najwyżej 5 ---------- */
  /* Miejsca ze szkiców na ekranie 915×412: bok, odstęp środka od krawędzi planszy, dół, największa szerokość i wysokość
     (jednostki sceny; na innych ekranach rosną razem z planszą). Miejsce, które nie mieści się obok planszy albo wchodzi
     pod HUD lub na drogę wchodzącą z lewej, zostaje puste. */
  var DECOR_SPOTS = [[-1, 31.5, 140, 52, 62], [-1, 31.5, 232, 52, 62], [-1, 31.5, 330, 52, 62], [-1, 31.5, 398, 52, 56],
    [1, 70.5, 108, 58, 66], [1, 42.5, 176, 52, 56], [1, 92.5, 204, 48, 52]];
  var DECOR_REF = { k: 668 / 1280, top: 32.4, h: 375.75 }, DECOR_MIN = 34;        // top i h: siatka pól na ekranie ze szkiców
  function hudRects() {
    var out = [[0, 0, L.w, 33],                                                                 // pasek u góry: statystyki, fale, boss
      [L.w - 89, L.h - 198, L.w - 11, L.h - 120], [L.w - 111, L.h - 104, L.w - 15, L.h - 8]];     // „Wieże” i przycisk fali
    var y = skillTop();
    out.push([9, y, 57, y + SKILL_COL]);
    return out;
  }
  /* Ozdoby, które są tym samym modelem co przeszkoda na swojej mapie (zgłoszenie użytkownika 2026-12-03: „przeszkoda wygląda
     jak ozdoba mapy”): lodowy łuk, kula na skale, kocioł, pień, lawowy głaz. Nie rysujemy ich, więc taki model na ekranie to
     zawsze przeszkoda. Najpierw tylko na komputerze, tego samego dnia na prośbę użytkownika także w telefonie. */
  var DECOR_TWIN = { winter: 2, mars: 2, coven: 1, wildwood: 2, dungeon: 3 };
  function placeDecor(s) {
    var th = s.theme, zoom = L.k / DECOR_REF.k, hud = hudRects();
    var roadY = L.by + sy(s.road.cells[1][1]) * L.k, road = 30 * zoom;        // pas drogi wchodzącej
    var gridTop = L.by + TOP * L.k, gridH = 9 * CW * L.k;
    var spots = [];
    DECOR_SPOTS.forEach(function (p) {
      var left = p[0] < 0, edge = left ? L.bx : L.bx + L.bw, room = (left ? L.bx : L.w - edge) - 8;
      var w = Math.min(p[3] * zoom, room), h = p[4] * zoom;
      if (w < DECOR_MIN) return;
      var x = edge + p[0] * p[1] * zoom, bottom = Math.min(L.h - 2, gridTop + (p[2] - DECOR_REF.top) * gridH / DECOR_REF.h);
      x = left ? clamp(x, 4 + w / 2, edge - 4 - w / 2) : clamp(x, edge + 4 + w / 2, L.w - 4 - w / 2);
      var box = [x - w / 2, bottom - h, x + w / 2, bottom];
      if (left && box[3] > roadY - road && box[1] < roadY + road) return;
      function hits(q) { return box[0] < q[2] - 0.5 && box[2] > q[0] + 0.5 && box[1] < q[3] - 0.5 && box[3] > q[1] + 0.5; }
      if (hud.some(hits) || spots.some(function (o) { return hits([o.x - o.w / 2, o.bottom - o.h, o.x + o.w / 2, o.bottom]); })) return;     // na wąskim marginesie dwa miejsca mogłyby się nałożyć
      spots.push({ side: p[0], x: x, bottom: bottom, w: w, h: h });
    });
    var onLeft = spots.filter(function (p) { return p.side < 0; });
    if (onLeft.length > 2) spots = spots.filter(function (p) { return p.side > 0 || p === onLeft[0] || p === onLeft[onLeft.length - 1]; });
    var out = [];
    var pool = [0, 1, 2, 3, 4].filter(function (i) { return DECOR_TWIN[th.id] !== i; });
    spots.slice(0, pool.length).forEach(function (p, k) {
      var i = pool[k], name = 'd_' + th.id + '_' + i, a = ASSETS.s[name];
      if (!a) return;
      /* skala sprite'a w jednostkach planszy; th.dk to największe powiększenie ze szkiców */
      var k = Math.min(p.w / L.k / (a[3] * SPR), p.h / L.k / (a[4] * SPR), th.dk * 0.5 / DECOR_REF.k / SPR);
      var cx = (p.x - L.bx) / L.k, by = (p.bottom - L.by) / L.k;
      out.push({ name: name, k: k, x: cx + (a[5] - a[3] / 2) * SPR * k, y: by + (a[6] - a[4]) * SPR * k,
        box: [p.x - a[3] * SPR * k * L.k / 2, p.bottom - a[4] * SPR * k * L.k, p.x + a[3] * SPR * k * L.k / 2, p.bottom] });
    });
    return out;
  }
  /* kafle nowej mapy właśnie się wczytały: odświeża tło gry, taśmy losowania i menu (stara mapa była tylko na chwilę) */
  function mapReady() {
    if (S() && S().theme && MAPY2.ready(S().theme.id) && ground) { buildGround(); baseDirty = true; }
    if (roll) DATA.ENEMY_FACTIONS.forEach(function (f, i) { if (roll.cards[i] && f.id === S().ef.id && MAPY2.ready(f.map)) { roll.cards[i] = null; reelCard(i); } });
    if ($('menubg') && menuMap && MAPY2.ready('meadow')) drawBattle($('menubg'));
  }
  function buildGround() {
    var s = S(), th = s.theme;
    ground = document.createElement('canvas'); ground.width = cv.width; ground.height = cv.height;
    var g = ground.getContext('2d'); g.setTransform(K, 0, 0, K, L.ox * K, L.oy * K);
    if (PC) g.imageSmoothingQuality = 'high';
    var ext = { x0: -L.ox, y0: -L.oy, x1: L.ew - L.ox, y1: L.eh - L.oy };
    paintGround(g, th, s.road.cells, s.seed, ext, true);
    decor = placeDecor(s);
    decor.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { sprite(g, o.name, o.x, o.y, o.k); });
    /* pola specjalne rysuje draw() razem z kryształami, a przeszkody razem z budowlami, żeby dobrze się zasłaniały */
    blocks = [];
    Object.keys(s.fields).forEach(function (key) {
      var q = key.split(','), cx = sx(+q[0]), cy = sy(+q[1]), kind = s.fields[key];
      if (isObstacle(kind)) blocks.push({ c: +q[0], r: +q[1], name: th.obst.spr, x: cx, y: cy + OBST_DROP });       // pola specjalne rysuje draw() (POLA)
    });
  }

  /* ---------- układ sceny ---------- */
  function layout() {
    var p = getComputedStyle($('probe'));
    var il = parseFloat(p.paddingLeft) || 0, ir = parseFloat(p.paddingRight) || 0, it = parseFloat(p.paddingTop) || 0, ib = parseFloat(p.paddingBottom) || 0;
    var vw = window.innerWidth - il - ir, vh = window.innerHeight - it - ib;
    if (!(vw > 0 && vh > 0)) return;
    if (PC) { pcShown = pcWanted(); document.body.classList.toggle('pc', pcShown); }
    if (bug && document.activeElement && document.activeElement.id === 'bugtext' && Math.abs(vw - L.vw) < 2 && vh < L.vh * 0.85) return;
    L.vw = vw; L.vh = vh;
    var s = Math.min(vw / 915, vh / 412);
    L.s = s; L.w = vw / s; L.h = vh / s; L.x = il; L.y = it;
    stageEl.style.width = L.w + 'px'; stageEl.style.height = L.h + 'px';
    stageEl.style.transform = 'translate(' + il + 'px,' + it + 'px) scale(' + s + ')';
    L.bw = Math.min(L.w - 120, L.h * W / H); L.bh = L.bw * H / W;
    L.bx = (L.w - L.bw) / 2; L.by = (L.h - L.bh) / 2;
    L.k = L.bw / W; L.ox = L.bx / L.k; L.oy = L.by / L.k; L.ew = L.w / L.k; L.eh = L.h / L.k;
    world.style.width = L.w + 'px'; world.style.height = L.h + 'px';
    /* rozdzielczość płótna dobrana do ekranu */
    var nk = clamp(L.k * s * (window.devicePixelRatio || 1), 0.5, PC ? PC_RES : 1.5);
    var cw = Math.round(L.ew * nk), ch = Math.round(L.eh * nk);
    if (Math.abs(nk - K) > 0.01 || cv.width !== cw || cv.height !== ch) {
      K = nk;
      cv.width = topCv.width = cw; cv.height = topCv.height = ch;
      if (PC) ctx.imageSmoothingQuality = tctx.imageSmoothingQuality = 'high';        // sprite'y są zmniejszane: lepszy filtr daje ostrzejszy obraz
      outlineCache = {};
      baseDirty = true;
      if (S()) { if (PC && inMenu()) ground = null; else buildGround(); }      // w menu mapy gry nie widać: na komputerze maluje się dopiero po powrocie (pętla gry)
    }
    paintGlow();
    drawCorners();
    placeSkills();
    if (PC) pcPlace();
    if (wasPlacing && finger) { var fp = toStage(finger.cx, finger.cy); finger.x = fp.x; finger.y = fp.y; updatePlacing(); }   // po zmianie rozmiaru palec liczy się od nowa
    if (sel) renderU5();
    if (tip) renderTip();
    if (tour) { updatePanel(); renderTour(); }
  }
  function toStage(clientX, clientY) {
    var b = stageEl.getBoundingClientRect();
    return { x: (clientX - b.left) / b.width * L.w, y: (clientY - b.top) / b.height * L.h };
  }
  /* Podgląd wieży jest nad palcem; przy dolnej krawędzi przesunięcie maleje, żeby dało się trafić w dolny rząd. */
  function liftAt(y) { return LIFT * clamp((L.h - y) / 120, 0, 1); }
  function cellAt(clientX, clientY, lift) {
    var p = toStage(clientX, clientY);
    if (lift) clientY -= liftAt(p.y) * L.s;
    var b = cv.getBoundingClientRect();
    var x = (clientX - b.left) / b.width * L.ew - L.ox, y = (clientY - b.top) / b.height * L.eh - L.oy;
    if (x < 0 || x >= W || y < 0 || y >= H + 20) return null;
    return { c: Math.floor(x / CW), r: clamp(Math.floor((y - TOP) / CW), 0, 8) };
  }

  /* ---------- tryb stawiania: HUD znika, plansza zostaje w tym samym rozmiarze ---------- */
  function isPlacing() { return !!(S() && (buildType || (drag && drag.moved))); }
  /* Anulowanie: ćwiartki kopuł w czterech rogach ekranu, poza polami do budowy. Promień dobiera się do ekranu: przy każdym
     rogu najwyżej tyle, żeby kopuła nie weszła na planszę (z boku zostaje zawsze co najmniej 60 jednostek). */
  var CORNER = 120;
  function corners() { return [{ x: 0, y: 0 }, { x: L.w, y: 0 }, { x: L.w, y: L.h }, { x: 0, y: L.h }]; }
  function cornerR(c) {
    var gap = c.y ? L.h - (L.by + (TOP + 9 * CW) * L.k) : L.by + TOP * L.k;     // wolne miejsce nad albo pod planszą
    return Math.min(CORNER, Math.floor(Math.hypot(L.bx, Math.max(0, gap))) - 3);
  }
  function cornerAt(p) {
    if (!p || pcShown) return -1;
    var list = corners();
    for (var i = 0; i < 4; i++) if (Math.hypot(p.x - list[i].x, p.y - list[i].y) <= cornerR(list[i])) return i;
    return -1;
  }
  function overCancel(p) { return pcShown ? !!p && (p.x < L.bx || p.x > L.bx + L.bw) : cornerAt(p) >= 0; }      // tryb PC: rogów nie ma, anuluje puszczenie obok planszy (tam, gdzie leżą przyciski)
  function drawCorners() {
    var svg = $('corners');
    svg.setAttribute('width', L.w); svg.setAttribute('height', L.h); svg.setAttribute('viewBox', '0 0 ' + L.w + ' ' + L.h);
    svg.innerHTML = '<defs><linearGradient id="cfire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset=".55" stop-color="#ff9a1f"/><stop offset="1" stop-color="#ff5a1a"/></linearGradient></defs>' +
      corners().map(function (c, i) {
        var R = cornerR(c), dx = c.x ? -1 : 1, dy = c.y ? -1 : 1, turn = dx * dy > 0 ? 1 : 0, k = Math.max(0.8, R / CORNER);
        var arc = 'M' + (c.x + dx * R) + ' ' + c.y + 'A' + R + ' ' + R + ' 0 0 ' + turn + ' ' + c.x + ' ' + (c.y + dy * R);
        var q = R * 0.31, mx = c.x + dx * q, my = c.y + dy * q, a = 9 * k;
        var cross = 'M' + (mx - a) + ' ' + (my - a) + 'L' + (mx + a) + ' ' + (my + a) + 'M' + (mx + a) + ' ' + (my - a) + 'L' + (mx - a) + ' ' + (my + a);
        var tx = c.x + dx * Math.max(36, q + 5 * k), ty = dy > 0 ? my + 27 * k : my - 31 * k;
        var sparks = '';
        for (var n = 0; n < 5; n++) sparks += '<circle class="cspark" cx="' + (c.x + dx * R * (0.12 + n * 0.17)) + '" cy="' + (c.y + dy * R * (0.62 - n * 0.09)) + '" r="' + (1.6 + n % 3 * 0.6) + '" style="animation-delay:-' + (n * 0.31 + i * 0.17).toFixed(2) + 's"/>';
        return '<g class="cnr" id="cnr' + i + '"><path class="cfill" d="M' + c.x + ' ' + c.y + 'L' + arc.slice(1) + 'Z"/><path class="carc" d="' + arc + '"/>' +
          '<path class="cx0" d="' + cross + '"/><path class="cx1" d="' + cross + '"/>' +
          '<text style="font-size:' + (12.5 * k).toFixed(1) + 'px"><tspan x="' + tx + '" y="' + ty + '">Puść, żeby</tspan><tspan x="' + tx + '" y="' + (ty + 15 * k) + '">anulować</tspan></text>' + sparks + '</g>';
      }).join('');
  }
  function updatePlacing() {
    var placing = isPlacing();
    if (placing !== wasPlacing) {
      wasPlacing = placing;
      stageEl.classList.toggle('placing', placing);
    }
    stageEl.classList.toggle('tapmode', !!buildType && !(drag && drag.moved && !drag.place));
    if (!placing) return;
    var type = drag && drag.moved ? (drag.tower ? drag.tower.type : drag.type) : buildType;
    if (!type) return;
    var txt = tName(type);
    if (!(drag && drag.tower)) txt += ' · ' + GAME.cost(type) + ' zł · ' + GAME.count(type) + '/' + (type === 'legend' ? 1 : 3);
    if (type === 'legend') txt += ' · nad prostą drogą';
    setText('chip', txt);
    var active = drag && (drag.moved || drag.place) ? cornerAt(finger) : -1;       // mocniej świeci róg pod palcem
    for (var i = 0; i < 4; i++) { var el = $('cnr' + i); if (el) el.classList.toggle('on', i === active); }
  }

  /* ---------- rysowanie ---------- */
  function drawCover(g, c, r, range, min, color) {
    GAME.coveredCells(c, r, range).forEach(function (p) {
      if (Math.hypot(p[0] - c, p[1] - r) < (min || 0)) return;
      g.fillStyle = color; rr(g, sx(p[0]) - 34, sy(p[1]) - 34, 68, 68, 10); g.fill();
    });
  }
  function drawZone(g, t) {
    GAME.zoneCells(t.k).forEach(function (p) {
      var under = p[0] === t.c && p[1] === t.r;
      g.fillStyle = under ? 'rgba(255,225,90,.5)' : 'rgba(255,225,90,.32)'; g.strokeStyle = 'rgba(255,236,130,.95)'; g.lineWidth = 3;
      rr(g, sx(p[0]) - 34, sy(p[1]) - 34, 68, 68, 10); g.fill(); g.stroke();
    });
  }
  /* budowla trzymana nad polem: taka, jaka by tam stanęła (do podglądu i liczb w dymku pola) */
  function ghostTower(type, moved, cell) {
    var t = moved ? { id: moved.id, type: type, path: moved.path, level: moved.level, cards: moved.cards, mastery: moved.mastery } : { type: type, path: null, level: 0, cards: [], mastery: null };
    t.c = cell.c; t.r = cell.r;
    if (type === 'legend') { var spot = GAME.gateSpot(cell.c, cell.r, moved); t.o = spot.o; t.k = spot.k; }
    return t;
  }
  /* żar wokół okręgu w Hardcore: iskry unoszą się i gasną */
  function emberRing(g, x, y, R) {
    for (var i = 0; i < 26; i++) {
      var up = (clock * 0.8 + noise(i + 11)) % 1, a = noise(i) * 6.283 + clock * 0.15, d = R + noise(i + 5) * 12 - 3, z = 1.8 + noise(i + 9) * 2.6;
      g.globalAlpha = 1 - up; g.fillStyle = ['#ffd23f', '#ff8a1e', '#ff5a1e'][i % 3];
      ellipse(g, x + Math.cos(a) * d, y + Math.sin(a) * d - up * 18, z, z); g.fill();
    }
    g.globalAlpha = 1;
  }
  function isObstacle(kind) { return !!(DATA.FIELDS[kind] && DATA.FIELDS[kind].obstacle); }
  function drawRange(g, t) {
    var s = S(), st = GAME.stats(t), x = sx(t.c), y = sy(t.r), R = (st.range + 0.05) * CW;
    if (t.type === 'legend') drawZone(g, t);
    else {
      var field = s.fields[t.c + ',' + t.r];
      drawCover(g, t.c, t.r, st.range, st.min, 'rgba(255,225,90,.34)');
      if (field === 'hill') {
        /* dwa okręgi (szkic 10): przerywany to zasięg bez wzgórza, pełny to zasięg na wzgórzu */
        var plain0 = (st.range / DATA.FIELDS.hill.mult + 0.05) * CW;
        g.save();
        g.fillStyle = s.hc ? 'rgba(255,122,0,.09)' : 'rgba(142,240,124,.09)'; g.strokeStyle = s.hc ? '#ff9a1f' : '#8ef07c'; g.lineWidth = 5;
        if (s.hc) { g.shadowColor = '#ff5a00'; g.shadowBlur = 16 * K; }
        ellipse(g, x, y, R, R); g.fill(); g.stroke();
        g.restore();
        g.setLineDash([11, 10]); g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 3; ellipse(g, x, y, plain0, plain0); g.stroke(); g.setLineDash([]);
      } else {
        g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.fillStyle = 'rgba(255,255,255,.07)';
        ellipse(g, x, y, R, R); g.fill(); g.stroke();
      }
      if (s.hc && field && !isObstacle(field)) emberRing(g, x, y, R);
      if (st.min) { g.setLineDash([10, 8]); g.strokeStyle = '#ff8a7a'; ellipse(g, x, y, st.min * CW, st.min * CW); g.stroke(); g.setLineDash([]); }
    }
    /* premie z sąsiedztwa: różne ścieżki obok i załoga Rogatki */
    var mine = GAME.footprint(t);
    s.towers.forEach(function (o) {
      if (o === t || o.id === t.id) return;
      var other = GAME.footprint(o), pair = null;
      mine.forEach(function (a) { other.forEach(function (b) { if (!pair && Math.abs(a[0] - b[0]) <= 1 && Math.abs(a[1] - b[1]) <= 1) pair = [a, b]; }); });
      if (!pair) return;
      var toll = s.f.leg.atk === 'toll' && (t.type === 'legend' || o.type === 'legend');
      if (!toll && !(o.path && o.path !== t.path)) return;
      g.strokeStyle = '#ffd23f'; g.lineWidth = 5; g.beginPath(); g.moveTo(sx(pair[0][0]), sy(pair[0][1]) + 12); g.lineTo(sx(pair[1][0]), sy(pair[1][1]) + 12); g.stroke();
    });
  }

  function bar(g, x, y, w, frac, col) {
    g.fillStyle = '#12100e'; g.fillRect(x - w / 2 - 2, y - 2, w + 4, 9);
    g.fillStyle = col; g.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, frac)), 5);
  }
  function badge(g, x, y, text, col, ink) {
    g.fillStyle = col; g.strokeStyle = '#12100e'; g.lineWidth = 2.5; ellipse(g, x, y, 14, 14); g.fill(); g.stroke();
    g.fillStyle = ink; g.font = '900 15px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 1); g.textBaseline = 'alphabetic';
  }
  /* ---------- znaki cech nowych frakcji ---------- */
  function drawWreck(g, w) {
    var x = sx(w.x), y = sy(w.y) + FOOT, name = 'e_' + S().ef.id + '_' + w.si + '_' + w.dir + '_0';
    g.fillStyle = 'rgba(40,22,10,.45)'; ellipse(g, x, y, 34, 15); g.fill();
    g.save(); g.translate(x, y); g.rotate(w.flip ? 0.5 : -0.5); g.scale(1, 0.55); g.globalAlpha = Math.min(1, w.t / 0.6) * 0.92;
    sprite(g, name, 0, 0, 1, w.flip);
    g.restore();
    g.fillStyle = '#8a5a32'; g.strokeStyle = '#241408'; g.lineWidth = 2;
    for (var i = 0; i < 4; i++) { var px = x - 30 + i * 20, py = y + 4 - (i % 2) * 7; g.save(); g.translate(px, py); g.rotate(i * 1.1); g.fillRect(-9, -3, 18, 6); g.strokeRect(-9, -3, 18, 6); g.restore(); }
  }
  function drawBomb(g, b) {
    var x = sx(b.x), y = sy(b.y) + FOOT, blink = Math.floor(clock * 9) % 2;
    g.strokeStyle = blink ? '#ff3a1c' : '#ffd23f'; g.lineWidth = 3; ellipse(g, x, y, 22, 11); g.stroke();
    g.save(); g.translate(x, y - 16); g.rotate(clock * 7);
    g.fillStyle = '#e8761c'; g.strokeStyle = '#2a1204'; g.lineWidth = 2.5; ellipse(g, 0, 0, 15, 13); g.fill(); g.stroke();
    g.fillStyle = '#ffe23f'; g.fillRect(-8, -4, 5, 4); g.fillRect(3, -4, 5, 4); g.fillRect(-6, 4, 12, 3);
    g.fillStyle = '#4f7a2c'; g.fillRect(-2, -18, 4, 7);
    g.restore();
  }
  function drawCloud(g, c) {
    var x = sx(c.x), y = sy(c.y) + FOOT - 14, a = Math.min(1, c.t / 0.5, (c.max - c.t) / 0.25 + 0.2);
    for (var i = 0; i < 11; i++) {
      var an = i * 2.4 + clock * 0.5, rr0 = (i % 4) / 4 * c.r * CW * 0.78, px = x + Math.cos(an) * rr0, py = y + Math.sin(an) * rr0 * 0.6;
      g.fillStyle = 'rgba(' + (i % 2 ? '88,70,120' : '62,52,86') + ',' + (0.4 * a) + ')'; ellipse(g, px, py, 34 + (i % 3) * 9, 27 + (i % 3) * 7); g.fill();
    }
  }
  /* pod wrogiem: zasięg zakłóceń, korzenie, pęd, błogosławieństwo */
  function drawTraitUnder(g, e, x, y, sh) {
    var m = S().ef.mech, T = S().ef.t, i;
    if (m === 'jam' && !e.boss && (e.cls === 'brute' || e.cls === 'shield')) {
      if (e.shortT > 0) { g.strokeStyle = '#ffe96a'; g.lineWidth = 2.5; g.beginPath(); for (i = 0; i < 8; i++) { var qx = x - 28 + i * 8, qy = y - 4 + (i % 2) * 9; if (i) g.lineTo(qx, qy); else g.moveTo(qx, qy); } g.stroke(); }
      else { g.strokeStyle = 'rgba(93,252,224,.55)'; g.lineWidth = 2.5; g.setLineDash([7, 9]); g.lineDashOffset = -clock * 26; ellipse(g, x, y, T.r * CW, T.r * CW * 0.7); g.stroke(); g.setLineDash([]); }
    }
    if (e.rootT > 0) {
      g.strokeStyle = '#6b4128'; g.lineWidth = 5; g.lineCap = 'round';
      for (i = 0; i < 7; i++) { var a = i * 0.9 + 0.3; g.beginPath(); g.moveTo(x + Math.cos(a) * sh * 0.3, y + Math.sin(a) * sh * 0.15); g.quadraticCurveTo(x + Math.cos(a + 0.4) * sh, y + Math.sin(a + 0.4) * sh * 0.5, x + Math.cos(a) * sh * 1.45, y + Math.sin(a) * sh * 0.72); g.stroke(); }
      g.lineCap = 'butt';
    }
    if (e.blessT > 0) { g.fillStyle = 'rgba(255,226,122,.42)'; ellipse(g, x, y, sh + 12, sh * 0.55 + 7); g.fill(); }
  }
  /* nad wrogiem: aureola, pancerz z korzeni, pęd z mrozu, duchy */
  function drawTraitOver(g, e, x, y, hgt) {
    var i;
    if (e.blessT > 0) { g.strokeStyle = '#ffe27a'; g.lineWidth = 4; ellipse(g, x, y - hgt - 2, 17, 6); g.stroke(); }
    if (e.hasteT > 0) {
      var back = e.dir === 'r' ? (e.flip ? 1 : -1) : 0, up = e.dir === 'd' ? -1 : e.dir === 'u' ? 1 : 0;
      g.strokeStyle = 'rgba(160,224,255,.9)'; g.lineWidth = 3;
      for (i = 0; i < 3; i++) { var ph = (clock * 3 + i / 3) % 1, ox = x + (back ? back * (22 + ph * 22) : -14 + i * 14), oy = y - hgt * 0.5 + (back ? -14 + i * 14 : up * (hgt * 0.45 + ph * 18)); g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + back * 14, oy + up * 14); g.stroke(); }
    }
    if (e.rootT > 0) { g.fillStyle = '#b98a4a'; g.strokeStyle = '#241408'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 9, y - hgt - 26); g.lineTo(x + 9, y - hgt - 26); g.lineTo(x + 8, y - hgt - 17); g.lineTo(x, y - hgt - 10); g.lineTo(x - 8, y - hgt - 17); g.closePath(); g.fill(); g.stroke(); }
    for (i = 0; i < e.ghosts; i++) {
      var an = clock * 2.6 + i * Math.PI + e.eid, gx = x + Math.cos(an) * 24, gy = y - hgt * 0.55 + Math.sin(an) * 10;
      g.fillStyle = 'rgba(255,214,110,.88)'; ellipse(g, gx, gy, 6, 7); g.fill(); g.fillStyle = '#3a2400'; g.fillRect(gx - 3, gy - 2, 2, 3); g.fillRect(gx + 1, gy - 2, 2, 3);
    }
  }
  /* wieża w kłopocie: żaba, ogłuszenie, zakłócenia */
  function drawTowerTrouble(g, t) {
    var x = sx(t.c), y = sy(t.r) + 22, i;
    if (t.frogT > 0) {
      var hop = Math.abs(Math.sin(clock * 7)) * 7;
      g.fillStyle = 'rgba(60,150,50,.38)'; ellipse(g, x, y - 4, 42, 22); g.fill();
      sprite(g, 'e_coven_3_d_' + (Math.floor(clock * 8) % 6), x, y - 40 - hop, 1.5);
      g.fillStyle = '#fff'; g.strokeStyle = '#12100e'; g.lineWidth = 4; g.font = '900 15px system-ui'; g.textAlign = 'center'; g.strokeText(Math.ceil(t.frogT) + ' s', x, y + 14); g.fillText(Math.ceil(t.frogT) + ' s', x, y + 14);
    } else if (t.off > 0) {
      g.fillStyle = '#ffe96a'; g.strokeStyle = '#3a2400'; g.lineWidth = 3; g.font = '800 22px system-ui'; g.textAlign = 'center';
      for (i = 0; i < 3; i++) { var a = clock * 5 + i * 2.09, tx = x + Math.cos(a) * 24, ty = y - 74 + Math.sin(a) * 8; g.strokeText('✶', tx, ty); g.fillText('✶', tx, ty); }
    } else if (S().ef.mech === 'jam' && S().phase === 'wave' && GAME.jammed(t)) {
      g.strokeStyle = '#5dfce0'; g.lineWidth = 3;
      for (i = 0; i < 3; i++) { var yy = y - 66 + i * 12, off = Math.sin(clock * 23 + i * 2) * 7; g.beginPath(); g.moveTo(x - 26 + off, yy); g.lineTo(x - 8 + off, yy - 5); g.lineTo(x + 8 + off, yy + 5); g.lineTo(x + 26 + off, yy); g.stroke(); }
    }
  }
  function drawEnemy(g, e) {
    var x = sx(e.x), y = sy(e.y) + FOOT, big = e.boss ? 1 : 0;
    var sh = (e.r + 0.08) * CW;
    g.fillStyle = 'rgba(0,0,0,.17)'; ellipse(g, x, y, sh * 0.8, sh * 0.34); g.fill();
    if (e.fever) { g.fillStyle = 'rgba(255,122,24,' + (0.35 + 0.2 * Math.sin(clock * 14 + e.eid)) + ')'; ellipse(g, x, y, sh + 6, sh * 0.6 + 3); g.fill(); }
    if (e.tossT > 0) y -= Math.sin(clamp(e.tossT / 0.55, 0, 1) * Math.PI) * 30;      // para i zawór podrzucają
    if (e.floatT > 0) y -= 30 + Math.sin(clock * 5 + e.eid) * 5;                       // Nieważkość
    if (e.rootsT > 0) drawRoots(g, x, y, sh);                                           // Korzenie
    if (e.handT > 0) drawHand(g, x - sh * 0.5, y + 4, 0.8);                             // Cmentarne ręce
    if (e.slowT > 0) { g.strokeStyle = '#8fd8ff'; g.lineWidth = 4; ellipse(g, x, y, sh + 3, sh * 0.55 + 2); g.stroke(); }
    if (e.poisonT > 0) { g.fillStyle = 'rgba(120,230,70,.45)'; ellipse(g, x, y, sh * 0.8, sh * 0.4); g.fill(); }
    drawTraitUnder(g, e, x, y, sh);
    if (e.heal) { g.strokeStyle = 'rgba(120,255,150,.45)'; g.lineWidth = 2; ellipse(g, x, y, 1.35 * CW, 1.35 * CW * 0.7); g.stroke(); }
    var name = 'e_' + S().ef.id + '_' + e.si + '_' + e.dir + '_' + (Math.floor(e.walk) % 6);
    if (e.inv > 0 && !(e.blessT > 0)) g.globalAlpha = 0.55;
    var grow = e.combo ? 1.38 : 1;
    sprite(g, name, x, y, grow, e.flip);
    g.globalAlpha = 1;
    var s = ASSETS.s[name], hgt = s ? s[6] * SPR * grow : 60;
    if (e.burn.length) for (var i = 0; i < 3; i++) {
      var ph = (clock * 2.4 + i / 3 + e.eid * 0.13) % 1;
      g.fillStyle = 'rgba(255,' + (120 + i * 40) + ',30,' + (1 - ph) + ')'; ellipse(g, x - 12 + i * 12, y - hgt * 0.35 - ph * 28, 5 - ph * 3, 8 - ph * 4); g.fill();
    }
    if (e.chainT > 0) drawChain(g, x, y - hgt * 0.38, sh);
    drawSkillOver(g, e, x, y, hgt, sh);
    if (e.starT > 0) markText(g, '★ ★ ★', x, y - hgt - 14, '#7cc8ff');
    else if (e.stunT > 0 && !(e.chainT > 0)) { g.fillStyle = '#ffe96a'; g.font = '700 18px system-ui'; g.textAlign = 'center'; g.fillText('✶ ✶', x, y - hgt - 14); }
    if (e.fever) for (var f = 0; f < 3; f++) { var fp = (clock * 3 + f / 3 + e.eid * 0.17) % 1; g.fillStyle = f % 2 ? '#ffd23f' : '#ff8a1e'; g.fillRect(x + Math.sin(f * 2.1 + e.eid) * sh * fp * 1.5 - 3, y - hgt * 0.5 - fp * 30, 6 - fp * 4, 6 - fp * 4); }
    var bw = big ? 90 : Math.max(30, e.r * CW * 1.7), by = y - hgt - (big ? 12 : 6);
    bar(g, x, by, bw, e.hp / e.max, '#ff4a3d');
    if (e.sh > 0) bar(g, x, by - 8, bw, e.sh / e.shMax, '#6ec8ff');
    if (e.combo) badge(g, x - bw / 2 - 16, by + 2, '×' + e.combo, '#ffd23f', '#3a2400');
    drawTraitOver(g, e, x, y, hgt);
    if (e.mark) { g.fillStyle = '#b6f08a'; g.strokeStyle = '#123008'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + bw / 2 + 9, by - 6); g.lineTo(x + bw / 2 + 15, by + 3); g.lineTo(x + bw / 2 + 3, by + 3); g.closePath(); g.fill(); g.stroke(); }
    if (big) { g.font = '800 15px system-ui'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#000'; g.strokeText(e.name, x, by - 14); g.fillStyle = '#ffd0c8'; g.fillText(e.name, x, by - 14); }
  }
  /* ---------- umiejętności zamków: znaki na wrogach i rzeczy na planszy ---------- */
  function line(g, pts, col, w) {
    g.beginPath(); pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); });
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = w + 2.5; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  }
  function disc(g, x, y, r, fill, edge) { g.fillStyle = fill; ellipse(g, x, y, r, r); g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = 2; g.stroke(); } }
  function drawRoots(g, x, y, r) {
    for (var i = 0; i < 5; i++) {
      var an = i * 1.26 + 0.4, ex = Math.cos(an) * (r + 13), ey = Math.sin(an) * (r + 13) * 0.45;
      line(g, [[x + ex, y + ey], [x + ex * 0.55 + Math.sin(clock * 3 + i) * 3, y + ey * 0.5 - 13], [x + ex * 0.2, y - 20 - (i % 2) * 8]], '#7a5a2a', 3.5);
    }
  }
  function drawHand(g, x, y, k) {
    g.save(); g.translate(x, y); g.scale(k, k);
    [-13, -4, 5, 14].forEach(function (dx, i) { line(g, [[dx * 0.45, 6], [dx * 0.9, -14 - (i === 1 || i === 2 ? 7 : 0)], [dx * 1.15, -23 - (i === 1 || i === 2 ? 9 : 0) + Math.sin(clock * 6 + i) * 2]], '#cfd8c0', 4); });
    line(g, [[-9, 4], [-21, -5]], '#cfd8c0', 4);
    g.fillStyle = '#9aa68a'; ellipse(g, 0, 7, 12, 6); g.fill();
    g.restore();
  }
  function drawSkillOver(g, e, x, y, hgt, sh) {
    var i;
    if (e.netT > 0) {
      var w = sh + 8, top = y - hgt * 0.78;
      for (i = -2; i <= 2; i++) { line(g, [[x + i * w * 0.18, top], [x + i * w * 0.5, y + 4]], '#e8dcc0', 1.4); }
      for (i = 1; i <= 3; i++) { var yy = top + (y - top) * i / 3.4, ww = w * (0.35 + 0.65 * i / 3); line(g, [[x - ww, yy + 3], [x, yy - 3], [x + ww, yy + 3]], '#e8dcc0', 1.4); }
    }
    if (e.floatT > 0) for (i = 0; i < 4; i++) { var ph = (clock * 1.4 + i / 4 + e.eid * 0.11) % 1; disc(g, x - 18 + i * 12, y + 24 - ph * 34, 3 * (1 - ph) + 1, 'rgba(201,166,255,' + (1 - ph).toFixed(2) + ')'); }
    if (e.spore) for (i = 0; i < 3; i++) disc(g, x - 14 + i * 14, y - hgt * 0.72 + Math.sin(clock * 5 + i * 2) * 3, i === 1 ? 6 : 4.5, '#8ee05a', '#1c3a0c');
    if (e.brand) {
      var by = y - hgt - 24, glow = 0.6 + 0.4 * Math.sin(clock * 7 + e.eid);
      g.globalAlpha = 0.35 * glow; disc(g, x, by, 13, '#ffb43c'); g.globalAlpha = 1;
      line(g, [[x, by - 8], [x, by + 8]], '#ffe9a0', 3); line(g, [[x - 7, by - 2], [x + 7, by - 2]], '#ffe9a0', 3); line(g, [[x - 5, by + 6], [x + 5, by - 6]], '#ff9a2a', 2);
    }
    if (e.strikeT > 0) {
      var sx0 = x + sh + 6, sy0 = y - hgt * 0.75;
      line(g, [[sx0 + 8, sy0 + 34], [sx0 + 8, sy0]], '#8a5a2b', 3);
      g.fillStyle = '#fff4cf'; g.strokeStyle = '#7a1a10'; g.lineWidth = 2.5; rr(g, sx0 - 22, sy0 - 18, 60, 20, 3); g.fill(); g.stroke();
      g.fillStyle = '#7a1a10'; g.font = '900 12px system-ui'; g.textAlign = 'center'; g.fillText('STRAJK', sx0 + 8, sy0 - 4);
    }
  }
  /* opętany: zwykła sylwetka z zieloną poświatą i licznikiem */
  function drawThrall(g, h) {
    var e = h.e, x = sx(e.x), y = sy(e.y) + FOOT, name = 'e_' + S().ef.id + '_' + e.si + '_' + e.dir + '_' + (Math.floor(e.walk) % 6);
    var s = ASSETS.s[name], hgt = s ? s[6] * SPR : 60;
    g.fillStyle = 'rgba(70,255,170,' + (0.3 + 0.15 * Math.sin(clock * 8)).toFixed(2) + ')'; ellipse(g, x, y, 34, 18); g.fill();
    sprite(g, name, x, y, 1, e.flip);
    markRing(g, x, y - 2, 30, 15, '#43ffa8', 3, 'rgba(60,255,160,.25)');
    markText(g, '☠ ' + Math.ceil(h.t) + ' s', x, y - hgt - 8, '#7dffc0');
  }
  function drawBush(g, b) {
    var x = sx(b.x), y = sy(b.y) + 14, k = Math.min(1, (b.max - b.t) * 3, b.t * 2);
    g.save(); g.globalAlpha = Math.max(0, k);
    [[-17, 2, 14], [15, 3, 13], [-3, -9, 17], [8, -2, 12], [-10, 5, 11]].forEach(function (q, i) { disc(g, x + q[0] + Math.sin(clock * 4 + i) * 1.5, y + q[1], q[2], i % 2 ? '#4f8a2a' : '#6aae38', '#1f3d10'); });
    [[-12, -10], [6, -16], [18, -2]].forEach(function (q) { disc(g, x + q[0], y + q[1], 3.5, '#e8508a', '#4a0f28'); });
    g.restore();
  }
  function drawChest(g, c) {
    var x = sx(c.x), y = sy(c.y) + 14, lit = c.fuse > 0, shake = lit ? Math.sin(clock * 55) * 3 : 0;
    g.fillStyle = 'rgba(0,0,0,.25)'; ellipse(g, x, y + 10, 22, 8); g.fill();
    g.fillStyle = '#8a5a2b'; g.strokeStyle = '#1c120a'; g.lineWidth = 3; rr(g, x - 17 + shake, y - 10, 34, 20, 3); g.fill(); g.stroke();
    g.fillStyle = '#a8703a'; rr(g, x - 17 + shake, y - (lit ? 26 : 19), 34, 11, 5); g.fill(); g.stroke();
    g.fillStyle = '#ffd23f'; g.fillRect(x - 4 + shake, y - 11, 8, 9);
    if (lit) { disc(g, x, y - 16, 6 + Math.sin(clock * 30) * 2, '#ff8a1e'); markText(g, '!', x, y - 32, '#ffd23f'); }
  }
  function drawSwarm(g, w) {
    var x = sx(w.x), y = sy(w.y) - 8, fade = Math.min(1, w.t * 2, (w.max - w.t) * 4);
    g.save(); g.globalAlpha = Math.max(0, fade);
    g.fillStyle = 'rgba(255,210,60,.13)'; ellipse(g, x, y + 14, w.r * CW, w.r * CW * 0.7); g.fill();
    for (var i = 0; i < 22; i++) {
      var an = clock * (3 + noise(i) * 4) * (i % 2 ? 1 : -1) + i * 2.4, rad = (0.25 + 0.75 * noise(i + 9)) * w.r * CW * 0.85;
      var bx = x + Math.cos(an) * rad, by = y + Math.sin(an * 1.3) * rad * 0.55;
      g.fillStyle = 'rgba(235,245,255,.75)'; ellipse(g, bx, by - 4, 4, 2.5); g.fill();
      disc(g, bx, by, 3.6, '#ffd23f', '#241a00');
      g.fillStyle = '#241a00'; g.fillRect(bx - 1, by - 3, 2, 6);
    }
    g.restore();
  }
  function drawBeam(g, b) {
    var x = sx(b.x), y = sy(b.y) + 14, hc = S().hc, fade = Math.min(1, b.t * 4, (b.max - b.t) * 6), pulse = 1 + 0.12 * Math.sin(clock * 30);
    g.save(); g.globalAlpha = Math.max(0, fade);
    var grad = g.createLinearGradient(x, y - 420, x, y);
    grad.addColorStop(0, 'rgba(255,240,170,0)'); grad.addColorStop(1, hc ? 'rgba(255,150,40,.85)' : 'rgba(255,236,140,.85)');
    g.fillStyle = grad; g.beginPath(); g.moveTo(x - 18 * pulse, y - 420); g.lineTo(x + 18 * pulse, y - 420); g.lineTo(x + 30 * pulse, y); g.lineTo(x - 30 * pulse, y); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x - 5 * pulse, y - 330, 10 * pulse, 330);
    disc(g, x, y, 12 * pulse, '#fff'); g.strokeStyle = hc ? '#ff8a1e' : '#ffd23f'; g.lineWidth = 4; ellipse(g, x, y, 34 * pulse, 18 * pulse); g.stroke();
    g.restore();
  }
  function drawCraterZone(g, c) {
    var x = sx(c.x), y = sy(c.y) + 12, k = Math.min(1, c.t / 0.6);
    g.save(); g.globalAlpha = 0.5 * k; g.fillStyle = '#2a140a'; ellipse(g, x, y, c.r * CW * 0.85, c.r * CW * 0.55); g.fill();
    g.globalAlpha = k * (0.55 + 0.25 * Math.sin(clock * 5)); g.strokeStyle = '#ff7a1e'; g.lineWidth = 4; ellipse(g, x, y, c.r * CW * 0.7, c.r * CW * 0.45); g.stroke();
    for (var i = 0; i < 5; i++) { var ph = (clock * 0.8 + i / 5) % 1; g.globalAlpha = k * (1 - ph); disc(g, x + (noise(i + 3) - 0.5) * c.r * CW, y - ph * 46, 3, '#ffb43c'); }
    g.restore();
  }
  /* Mgła z bagien: kłęby nad całą drogą */
  function drawMist(g, s) {
    if (s.phase !== 'wave' || !hasAbility('mgla')) return;
    for (var d = 0.6, i = 0; d < s.road.len - 0.4; d += 0.85, i++) {
      var p = GAME.pathPos(d), drift = Math.sin(clock * 0.7 + i * 1.7);
      g.fillStyle = 'rgba(190,230,170,' + (0.13 + 0.05 * Math.sin(clock + i)).toFixed(3) + ')';
      ellipse(g, sx(p.x) + drift * 14, sy(p.y) + 14 + Math.cos(clock * 0.5 + i) * 6, 44, 20); g.fill();
    }
  }
  function drawSwirl(g, x, y, col) {
    g.save(); g.lineCap = 'round';
    for (var i = 0; i < 3; i++) {
      g.strokeStyle = col; g.globalAlpha = 0.9 - i * 0.22; g.lineWidth = 6 - i * 1.4;
      g.beginPath(); g.ellipse(x, y, 34 - i * 8, (34 - i * 8) * 0.55, 0, clock * (5 + i) + i * 2, clock * (5 + i) + i * 2 + 4.2); g.stroke();
    }
    g.restore();
  }
  /* kopuła nad zamkiem: Tarcza wiary i Okup */
  function drawDome(g, cx, cy, fill, edge, label, scale) {
    var pulse = 0.5 + 0.5 * Math.sin(clock * 6);
    g.save(); g.beginPath(); g.ellipse(cx, cy + 40, 112 * scale, 150 * scale, 0, Math.PI, Math.PI * 2); g.ellipse(cx, cy + 40, 112 * scale, 36 * scale, 0, 0, Math.PI); g.closePath();
    g.fillStyle = fill; g.fill(); g.strokeStyle = edge; g.lineWidth = 2.5 + 2 * pulse; g.stroke();
    markText(g, label, cx - 134 * scale, cy + 26, edge);
    g.restore();
  }
  function drawCastleSkills(g, s, cx, cy) {
    var hc = s.hc;
    if (s.faith > 0) drawDome(g, cx, cy, hc ? 'rgba(255,100,20,.2)' : 'rgba(255,120,100,.18)', hc ? '#ff9a2a' : '#ff9a8a', '✚ ' + s.faith, 0.94);
    if (s.ransomT > 0) {
      drawDome(g, cx, cy, hc ? 'rgba(255,140,10,.18)' : 'rgba(255,214,40,.15)', '#ffd23f', Math.ceil(s.ransomT) + ' s', 0.86);
      for (var i = 0; i < 6; i++) { var ph = (clock * 0.9 + i / 6) % 1; disc(g, cx - 70 + i * 28, cy + 30 - ph * 90, 6, 'rgba(255,210,63,' + (1 - ph).toFixed(2) + ')', 'rgba(90,60,0,' + (1 - ph).toFixed(2) + ')'); }
    }
    if (s.cryptT > 0 && s.cryptLeft > 0) {
      var tx = cx - 112, ty = cy + 52;
      g.fillStyle = '#5a6672'; g.strokeStyle = '#12181f'; g.lineWidth = 3; g.beginPath(); g.moveTo(tx - 18, ty); g.lineTo(tx - 18, ty - 30); g.quadraticCurveTo(tx, ty - 52, tx + 18, ty - 30); g.lineTo(tx + 18, ty); g.closePath(); g.fill(); g.stroke();
      line(g, [[tx, ty - 34], [tx, ty - 12]], '#7dffc0', 3); line(g, [[tx - 8, ty - 27], [tx + 8, ty - 27]], '#7dffc0', 3);
      markText(g, '×' + s.cryptLeft + ' · ' + Math.ceil(s.cryptT) + ' s', tx, ty + 18, '#7dffc0');
    }
    if (s.portalT > 0 && s.portalLeft > 0) {
      var from = GAME.pathPos(0.9);
      drawSwirl(g, cx, cy + 44, '#c9a6ff'); drawSwirl(g, sx(from.x), sy(from.y) + 10, '#7ee8ff');
      markText(g, '×' + s.portalLeft + ' · ' + Math.ceil(s.portalT) + ' s', cx - 116, cy + 66, '#d8c0ff');
    }
    if (s.crewT > 0) {
      g.save(); g.setLineDash([10, 10]); g.lineDashOffset = -clock * 26; g.strokeStyle = 'rgba(120,235,255,.75)'; g.lineWidth = 3;
      ellipse(g, sx(s.castle.x), sy(s.castle.y), 2.5 * CW, 2.5 * CW * 0.82); g.stroke(); g.restore();
      markText(g, '🏴 ' + Math.ceil(s.crewT) + ' s', cx + 112, cy + 60, '#7ee8ff');
    }
  }

  /* kajdany: fioletowy łańcuch wokół wroga */
  function drawChain(g, x, y, r) {
    g.save();
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * Math.PI * 2 + clock * 0.8, px = x + Math.cos(a) * (r + 6), py = y + Math.sin(a) * (r + 6) * 0.42;
      g.beginPath(); g.ellipse(px, py, i % 2 ? 6.5 : 4, i % 2 ? 3.5 : 5, a + Math.PI / 2, 0, Math.PI * 2);
      g.strokeStyle = '#170a26'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#c99aff'; g.lineWidth = 2.4; g.stroke();
    }
    g.restore();
  }
  function drawKeg(g, k) {
    var x = sx(k.x), y = sy(k.y) + 8;
    g.fillStyle = 'rgba(0,0,0,.25)'; ellipse(g, x, y + 10, 14, 6); g.fill();
    g.fillStyle = '#8a5a2b'; g.strokeStyle = '#1c120a'; g.lineWidth = 3; rr(g, x - 11, y - 12, 22, 24, 7); g.fill(); g.stroke();
    g.strokeStyle = '#c9ced4'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 10, y - 5); g.lineTo(x + 10, y - 5); g.moveTo(x - 10, y + 5); g.lineTo(x + 10, y + 5); g.stroke();
  }
  function drawSaw(g, w) {
    var x = sx(w.x), y = sy(w.y);
    g.save(); g.translate(x, y); g.rotate(w.spin);
    g.fillStyle = w.t.path ? DATA.PATHS[w.t.path].col : '#dfe5ea'; g.strokeStyle = '#111'; g.lineWidth = 3;
    g.beginPath();
    for (var i = 0; i < 20; i++) { var a = i / 20 * Math.PI * 2, r = i % 2 ? 17 : 26; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#59606a'; ellipse(g, 0, 0, 7, 7); g.fill();
    g.restore();
  }
  function drawShot(g, s) {
    var x = sx(s.x), y = sy(s.y), col = s.t.path ? DATA.PATHS[s.t.path].col : '#fff1c8';
    if (s.kind === 'ball' || s.kind === 'lob') {
      g.fillStyle = '#26282c'; g.strokeStyle = col; g.lineWidth = 3; ellipse(g, x, y, s.kind === 'lob' ? 10 : 7, s.kind === 'lob' ? 10 : 7); g.fill(); g.stroke();
    } else if (s.kind === 'snipe') {
      g.strokeStyle = col; g.lineWidth = 4; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(sx(s.sx), sy(s.sy)); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1;
    } else {
      var a = Math.atan2(s.ty - s.sy, s.tx - s.sx);
      g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - Math.cos(a) * 15, y - Math.sin(a) * 15); g.lineTo(x, y); g.stroke();
      g.strokeStyle = col; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - Math.cos(a) * 14, y - Math.sin(a) * 14); g.lineTo(x, y); g.stroke();
    }
  }
  function drawFx(g, f) {
    if (f.k === 'big') { drawBig(g, f); return; }
    if (f.k === 'fall') { drawFall(g, f); return; }
    if (f.k === 'small') { drawSmall(g, f); return; }
    if (f.k === 'steam') { drawSteam(g, f); return; }
    if (f.k === 'bell') { drawBellFx(g, f); return; }
    if (f.k === 'net') { drawNetFx(g, f); return; }
    if (f.k === 'leave') { drawLeave(g, f); return; }
    var k = f.t / f.life, x = sx(f.x), y = sy(f.y);
    g.globalAlpha = Math.max(0, 1 - k);
    if (f.k === 'boom') { g.fillStyle = f.col; ellipse(g, x, y, f.max * CW * (0.4 + 0.6 * k), f.max * CW * (0.4 + 0.6 * k) * 0.75); g.globalAlpha *= 0.55; g.fill(); }
    else if (f.k === 'ring' || f.k === 'wave') { g.strokeStyle = f.col; g.lineWidth = 6 * (1 - k) + 2; ellipse(g, x, y, f.max * CW * k, f.max * CW * k * 0.8); g.stroke(); }
    else if (f.k === 'bolt') {
      var x2 = sx(f.x2), y2 = sy(f.y2);
      g.strokeStyle = f.col; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x, y);
      for (var i = 1; i < 5; i++) g.lineTo(x + (x2 - x) * i / 5 + (Math.random() - 0.5) * 16, y + (y2 - y) * i / 5 + (Math.random() - 0.5) * 16);
      g.lineTo(x2, y2); g.stroke();
    } else if (f.k === 'lob') { g.fillStyle = f.col; ellipse(g, x + (sx(f.x2) - x) * k, y + (sy(f.y2) - y) * k - Math.sin(Math.PI * k) * 60, 9, 9); g.globalAlpha = 1; g.fill(); }
    else if (f.k === 'bit') { g.fillStyle = f.col; g.fillRect(x - 3, y - 3, 6, 6); }
    else if (f.k === 'num' || f.k === 'text') {
      g.font = (f.k === 'num' ? '800 17px' : '900 22px') + ' system-ui'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.85)';
      g.strokeText(f.text, x, y); g.fillStyle = f.col; g.fillText(f.text, x, y);
    }
    g.globalAlpha = 1;
  }

  /* ---------- płonący zamek (Hardcore, dopóki HP nie przekroczy 30%) ---------- */
  function burning() { var s = S(); return !!(s && s.hc && s.hp <= s.hpMax * 0.3); }
  function flame(g, x, y, w, h, phase) {
    var f = Math.sin(clock * 11 + phase), f2 = Math.sin(clock * 7 + phase * 2);
    var hh = h * (1 + 0.16 * f), ww = w * (1 - 0.1 * f), lean = f2 * w * 0.22;
    function shape(k, col) {
      var wk = ww * k, hk = hh * k;
      g.fillStyle = col; g.beginPath(); g.moveTo(x, y);
      g.bezierCurveTo(x - wk * 0.75, y - hk * 0.04, x - wk * 0.55, y - hk * 0.45, x - wk * 0.2 + lean * k, y - hk * 0.62);
      g.bezierCurveTo(x - wk * 0.1, y - hk * 0.8, x + lean * k, y - hk * 0.88, x + lean * 1.4 * k, y - hk);
      g.bezierCurveTo(x + wk * 0.2 + lean * k, y - hk * 0.72, x + wk * 0.75, y - hk * 0.45, x + wk * 0.52, y - hk * 0.2);
      g.bezierCurveTo(x + wk * 0.45, y - hk * 0.02, x + wk * 0.25, y, x, y);
      g.fill();
    }
    shape(1, '#ff5a0a'); shape(0.55, '#ffd23f');
  }
  /* punkty płomieni Hardcore na każdym Bastionie: [x, y podstawy, szerokość, wysokość] względem środka pola */
  var FIRES = {
    crown: [[-47, 4, 24, 34], [42, 0, 24, 34], [16, 28, 24, 34], [0, -34, 22, 36], [52, 26, 18, 28], [-44, 54, 20, 30], [-8, 14, 16, 26]],
    forest: [[0, -60, 28, 44], [-36, -38, 26, 40], [40, -34, 26, 40], [-30, 4, 20, 30], [28, 12, 20, 30], [0, 44, 18, 28], [-48, 40, 16, 24]],
    guild: [[0, -50, 22, 34], [-52, -28, 20, 30], [50, -4, 20, 30], [-30, -16, 22, 32], [34, -22, 22, 32], [-54, 46, 16, 22], [0, 50, 18, 24]],
    order: [[-43, -30, 22, 34], [4, -52, 24, 38], [50, -14, 22, 32], [-44, 16, 18, 28], [52, 22, 18, 28], [6, 6, 18, 28], [-6, 46, 18, 26]],
    citadel: [[0, -52, 22, 34], [-38, -18, 20, 30], [46, 10, 20, 30], [-19, -6, 16, 26], [27, 4, 16, 26], [-58, 6, 16, 24], [32, 36, 16, 24]],
    academy: [[-18, -34, 24, 36], [2, -52, 16, 28], [-28, -36, 22, 32], [36, -34, 20, 32], [-6, 6, 20, 30], [40, 12, 18, 28], [-56, -20, 14, 22]],
    pirates: [[-10, -6, 28, 40], [-31, 12, 22, 30], [9, 12, 22, 30], [-58, 22, 20, 30], [46, 2, 20, 30], [51, 16, 16, 26], [-8, -50, 16, 26]],
    forge: [[4, -48, 26, 40], [-28, -30, 16, 24], [42, -12, 16, 24], [-18, 14, 22, 30], [22, 10, 22, 30], [-14, 50, 16, 22], [30, 34, 16, 24]]
  };
  function drawCastleFire(g, id, cx, cy) {
    var glow = g.createRadialGradient(cx, cy + 6, 5, cx, cy + 6, 96);
    glow.addColorStop(0, 'rgba(255,122,24,.45)'); glow.addColorStop(1, 'rgba(255,122,24,0)');
    g.fillStyle = glow; g.fillRect(cx - 100, cy - 90, 200, 196);
    for (var i = 0; i < 6; i++) {
      var ph = (clock * 0.38 + i / 6) % 1;
      g.fillStyle = 'rgba(45,38,36,' + 0.55 * (1 - ph) + ')';
      ellipse(g, cx - 20 + (i * 23 % 44) + ph * 26, cy - 36 - ph * 88, 12 + ph * 26, 11 + ph * 22); g.fill();
    }
    (FIRES[id] || FIRES.crown).forEach(function (q, j) { flame(g, cx + q[0], cy + q[1], q[2], q[3], j * 1.9); });
  }

  /* panel U5: ostra zostaje tylko zaznaczona wieża (rozmyte płótno leży pod spodem) */
  function drawSelected() {
    if (!sel) return;
    tctx.setTransform(K, 0, 0, K, L.ox * K, L.oy * K);
    if (sel.type === 'legend') {
      GAME.zoneCells(sel.k).forEach(function (p) { tctx.strokeStyle = 'rgba(255,236,130,.9)'; tctx.lineWidth = 2.5; rr(tctx, sx(p[0]) - 34, sy(p[1]) - 34, 68, 68, 10); tctx.stroke(); });
      gateRings(tctx, sel); drawGateGround(tctx, sel); drawGate(tctx, sel);
    } else {
      var st = GAME.stats(sel);
      tctx.strokeStyle = 'rgba(255,255,255,.9)'; tctx.lineWidth = 2.5; ellipse(tctx, sx(sel.c), sy(sel.r), (st.range + 0.05) * CW, (st.range + 0.05) * CW); tctx.stroke();
      (st.borrow || []).forEach(function (o) { tctx.setLineDash([9, 8]); tctx.strokeStyle = 'rgba(142,224,90,.9)'; ellipse(tctx, sx(o.c), sy(o.r), o.range * CW, o.range * CW); tctx.stroke(); tctx.setLineDash([]); });
      drawTower(tctx, sel, sx(sel.c), sy(sel.r) + 22);
      var fk = fieldOfTower(sel);
      if (fk) POLA.krysztaly(tctx, fk, sx(sel.c), sy(sel.r), crystalState(sel.c, sel.r), clock);
    }
  }

  /* ---------- oznaczenia na planszy ---------- */
  /* Spowolnienie od bossa: fioletowy krąg i procent pod wieżą. Chorąży: złoty krąg pod wieżą stojącą obok innej.
     Przegrzanie: gdy wieże stygną, czerwony krąg i para. Poświata to szersza półprzezroczysta kreska, bo rozmycie cienia
     na płótnie bardzo obciąża telefon. */
  function slowCut() { return Math.round((1 - GAME.BOSS_SLOW.rate) * 100); }
  function hasAbility(id) { var s = S(); return !!(s && s.abil.indexOf(id) >= 0); }
  function neighborOf(t) {
    var mine = GAME.footprint(t);
    return S().towers.some(function (o) {
      if (o === t) return false;
      return GAME.footprint(o).some(function (q) { return mine.some(function (p) { return Math.abs(p[0] - q[0]) <= 1 && Math.abs(p[1] - q[1]) <= 1; }); });
    });
  }
  function marks() {
    var s = S(), wave = !!(s && s.phase === 'wave'), cooling = wave && GAME.overheated(), banner = wave && hasAbility('chorazy');
    var list = !wave ? [] : s.towers.map(function (t) { return { t: t, slow: GAME.slowed(t), banner: banner && neighborOf(t) }; }).filter(function (m) { return cooling || m.slow || m.banner; });
    return { cooling: cooling, list: list };
  }
  function markRing(g, x, y, rx, ry, col, width, halo) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = width + 3.5; g.stroke();
    if (halo) { g.strokeStyle = halo; g.lineWidth = width + 8; g.stroke(); }
    g.strokeStyle = col; g.lineWidth = width; g.stroke();
  }
  function markText(g, text, x, y, col) {
    g.font = '800 21px system-ui'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#0a0a0c';
    g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y);
  }
  function markEmbers(g, x, y, seed) {
    for (var i = 0; i < 5; i++) {
      var ph = (clock * 0.9 + i / 5 + seed * 0.13) % 1, ex = x + Math.sin(i * 2.4 + seed) * 30 + Math.sin(clock * 3 + i) * 4, ey = y - 6 - ph * 70, r = 3.4 - ph * 2;
      g.globalAlpha = (1 - ph) * 0.35; g.fillStyle = '#ff6a00'; ellipse(g, ex, ey, r * 2.2, r * 2.2); g.fill();
      g.globalAlpha = 1 - ph; g.fillStyle = ['#ffd23f', '#ff8a1e', '#ff5a1e'][i % 3]; ellipse(g, ex, ey, r, r); g.fill();
    }
    g.globalAlpha = 1;
  }
  function feet(t) {
    var leg = t.type === 'legend', x = sx(t.c), y = sy(t.r) + 22, dx = leg && t.o === 'v' ? CW : 0, dy = leg && t.o !== 'v' ? CW : 0;
    return leg ? [[x - dx, y - dy], [x + dx, y + dy]] : [[x, y]];
  }
  /* pod wieżami; przy bramie krąg pod każdym filarem */
  function drawMarkRings(g, m) {
    var hc = S().hc;
    m.list.forEach(function (q) {
      feet(q.t).forEach(function (p) {
        if (q.slow) markRing(g, p[0], p[1] - 4, 49, 25, hc ? '#b85cff' : '#a86bff', 5.5);
        if (m.cooling) markRing(g, p[0], p[1] - 2, 44, 22, '#ff4a2a', 5, 'rgba(255,70,0,.35)');
        else if (q.banner) markRing(g, p[0], p[1] - 2, 55, 29, hc ? '#ff8a1e' : '#ffd23f', 3.5, hc ? 'rgba(255,90,0,.3)' : '');
        if (hc && q.banner) markEmbers(g, p[0], p[1], q.t.id * 1.7);
      });
    });
  }
  /* nad wieżami, żeby sąsiednie wieże nie zasłaniały napisów */
  function drawMarkLabels(g, m) {
    var s = S();
    m.list.forEach(function (q) {
      var t = q.t, a = ASSETS.s[t.type === 'legend' ? gateSprite(t) : towerSprite(t)], x = sx(t.c), y = sy(t.r) + 22, top = Math.min(112, a ? a[6] * SPR : 60);
      if (q.slow) markText(g, '−' + slowCut() + '%', x, y + 27, s.hc ? '#f0c8ff' : '#e6d4ff');
      if (m.cooling) for (var i = 0; i < 3; i++) {
        var ph = (clock * 1.3 + i / 3 + t.id * 0.21) % 1;
        puffImage(g, 'puff', i + t.id, x - 16 + i * 16, y - top * 0.65 - ph * 44, 22 + ph * 30, 0.75 * (1 - ph), ph * 2 + i);
      }
    });
  }

  /* ---------- wybuchy E5 „Wszystko naraz” (obrazki: Kenney, CC0; ruch liczy gra) ---------- */
  var fxImg = {};
  if (typeof EFEKTY !== 'undefined') Object.keys(EFEKTY).forEach(function (k) {
    fxImg[k] = EFEKTY[k].map(function (src) { var im = new Image(); im.src = src; return im; });
  });
  function puffImage(g, set, i, x, y, size, alpha, rot) {
    var list = fxImg[set];
    if (!list || alpha <= 0) return;
    var im = list[Math.abs(i | 0) % list.length];
    if (!im.complete || !im.width) return;
    g.save(); g.globalAlpha = Math.min(1, alpha); g.translate(x, y); if (rot) g.rotate(rot);
    g.drawImage(im, -size / 2, -size / 2, size, size);
    g.restore();
  }
  function noise(i) { var v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function seedOf(f) { if (f.seed === undefined) f.seed = Math.round(f.x * 31 + f.y * 77) % 97 + 1; return f.seed; }
  function ringFx(g, x, y, u, dur, r, col, w) {
    if (u < 0 || u > dur) return;
    var k = u / dur, rr0 = r * (0.2 + 0.8 * Math.sqrt(k));
    g.save(); g.globalAlpha = 1 - k; g.strokeStyle = col; g.lineWidth = w * (1 - k) + 2; ellipse(g, x, y + 8, rr0, rr0 * 0.62); g.stroke(); g.restore();
  }
  function debrisFx(g, x, y, u, n, col, seed, size) {
    if (u < 0 || u > 0.9) return;
    for (var i = 0; i < n; i++) {
      var an = noise(seed + i) * 6.2832, sp = 95 + 170 * noise(seed + i + 40);
      var px = x + Math.cos(an) * sp * u, py = y + Math.sin(an) * sp * u * 0.6 - 250 * u * (0.5 + noise(seed + i + 7)) + 440 * u * u, z = size * (0.6 + noise(seed + i + 3));
      g.save(); g.globalAlpha = 1 - u / 0.9; g.translate(px, py); g.rotate(u * 14 + i); g.fillStyle = col; g.fillRect(-z / 2, -z / 2, z, z); g.restore();
    }
  }
  function fireball(g, x, y, u, seed, k, soft) {
    if (u < 0 || u > 0.65) return;
    var p = u / 0.65;
    if (!soft) puffImage(g, 'flash', Math.floor(u * 22), x, y - 8, (95 + 285 * u) * k, 1 - u / 0.16);
    puffImage(g, 'boom', Math.floor(u * 14) + seed, x, y - 12 - 27 * p, (76 + 137 * Math.sqrt(p)) * k, 1.15 - p, seed * 2 + u);
    puffImage(g, 'boom', Math.floor(u * 18) + seed + 4, x + 19, y - 23 - 34 * p, (50 + 99 * Math.sqrt(p)) * k, 0.9 - p, -u * 2);
  }
  function smokeFx(g, x, y, u, seed, dur, k) {
    for (var j = 0; j < 4; j++) {
      var s = u - j * 0.09;
      if (s < 0 || u > dur) continue;
      var p = s / (dur - j * 0.09);
      puffImage(g, 'smoke', seed + j, x + (noise(seed * 9 + j) - 0.5) * 57 * k + 17 * p, y - 8 - 99 * p - j * 6, (49 + 91 * p) * k, 0.8 * (1 - p) * Math.min(1, s * 7), j + s * 0.7);
    }
  }
  /* ślad na drodze leży pod wrogami */
  function drawCrater(g, f) {
    var x = sx(f.x), y = sy(f.y) + 12, k = f.what === 'anvil' ? 1.15 : 1;
    g.save(); g.globalAlpha = 0.55 * Math.min(1, (f.life - f.t) / 0.8); g.fillStyle = '#1c120a'; g.strokeStyle = '#1c120a'; g.lineWidth = 4;
    ellipse(g, x, y, 42 * k, 25 * k); g.fill();
    for (var i = 0; i < 7; i++) {
      var an = i * 0.9 + noise(i + seedOf(f)) * 0.4;
      g.beginPath(); g.moveTo(x + Math.cos(an) * 27 * k, y + Math.sin(an) * 15 * k); g.lineTo(x + Math.cos(an) * (57 + 19 * noise(i + 5)) * k, y + Math.sin(an) * (34 + 11 * noise(i + 2)) * k); g.stroke();
    }
    g.restore();
  }
  function drawBig(g, f) {
    var x = sx(f.x), y = sy(f.y), u = f.t, seed = seedOf(f), anvil = f.what === 'anvil', k = anvil ? 1.15 : 1, hc = S().hc;
    ringFx(g, x, y, u, 0.45, 156 * k, hc ? '#ffae3a' : '#fff2c0', 19);
    if (anvil) ringFx(g, x, y, u - 0.1, 0.5, 110, '#e8dcc4', 11);
    smokeFx(g, x, y, u - 0.15, seed, 1.7, k);
    fireball(g, x, y, u, seed, 1.1 * k, !cfg.fx);
    debrisFx(g, x, y, u, 12, '#4a3a2a', seed * 17, 11);
    debrisFx(g, x, y, u * 1.25, 8, '#ffb040', seed * 29 + 5, 8);
    if (anvil && u < 1) drawAnvil(g, x, y + 6 + Math.max(0, 0.12 - u) * 60, 1, Math.min(1, (1 - u) * 3));
    if (f.what === 'meteor') { fireball(g, x - 34, y + 6, u - 0.08, seed + 2, 1.05, true); fireball(g, x + 38, y, u - 0.15, seed + 5, 0.95, true); }
    if (f.what === 'skull' && u < 1) { g.save(); g.globalAlpha = (1 - u) * 0.9; drawThrown(g, 'skull', x, y - 26 - u * 90, 0); g.restore(); ringFx(g, x, y, u - 0.05, 0.55, 140, '#43ffa8', 10); }
  }
  function drawAnvil(g, x, y, k, alpha) {
    g.save(); g.globalAlpha = alpha; g.translate(x - 46 * k, y - 72 * k); g.scale(3.9 * k, 3.9 * k);
    var p = new Path2D(SYM.kowadlo[0]);
    g.lineJoin = 'round'; g.lineWidth = 1.6; g.strokeStyle = '#0d0f12'; g.stroke(p); g.fillStyle = '#5d6872'; g.fill(p);
    g.fillStyle = '#aab6c0'; g.fillRect(3, 6, 12, 1.3);
    g.restore();
  }
  function drawBellFx(g, f) {
    var x = sx(f.x), y = sy(f.y) - 20, u = f.t / f.life, swing = Math.sin(f.t * 22) * 0.45 * (1 - u), col = S().hc ? '#ff9a2a' : '#ffd23f';
    g.save(); g.globalAlpha = Math.min(1, (1 - u) * 2); g.translate(x, y - 24); g.rotate(swing); g.scale(2.4, 2.4);
    var p = new Path2D(SYM.dzwon[0]); g.translate(-12, 0); g.lineWidth = 1.8; g.strokeStyle = '#3a2400'; g.stroke(p); g.fillStyle = col; g.fill(p); g.restore();
    for (var i = 0; i < 3; i++) ringFx(g, x, y + 10, f.t - i * 0.17, 0.5, 330, col, 9);
  }
  function drawNetFx(g, f) {
    var u = Math.min(1, f.t / 0.3), x = sx(f.x), y = sy(f.y) + 12 - 150 * (1 - u), R = f.r * CW * (0.5 + 0.5 * u);
    g.save(); g.globalAlpha = f.t > 0.35 ? Math.max(0, (f.life - f.t) / 0.15) : 1; g.strokeStyle = '#e8dcc0'; g.lineWidth = 2;
    ellipse(g, x, y, R, R * 0.6); g.stroke();
    for (var i = -3; i <= 3; i++) { var k = Math.sqrt(1 - i * i / 14); line(g, [[x + i * R / 3.6, y - R * 0.6 * k], [x + i * R / 3.6, y + R * 0.6 * k]], '#e8dcc0', 1.4); line(g, [[x - R * k, y + i * R / 6], [x + R * k, y + i * R / 6]], '#e8dcc0', 1.4); }
    g.restore();
  }
  /* przekupiony schodzi z drogi i znika */
  function drawLeave(g, f) {
    var u = f.t / f.life, name = 'e_' + S().ef.id + '_' + f.si + '_' + f.dir + '_' + (Math.floor(f.t * 14) % 6);
    g.save(); g.globalAlpha = 1 - u; sprite(g, name, sx(f.x) + u * 26, sy(f.y) + FOOT + u * 34, 1 - u * 0.35, f.flip); g.restore();
    markText(g, '💰', sx(f.x), sy(f.y) - 34 - u * 30, '#ffd23f');
  }
  /* beczka, czaszka, meteor i kula z burty w locie */
  function drawThrown(g, what, px, py, k) {
    g.save(); g.translate(px, py);
    if (what === 'ball') { disc(g, 0, 0, 11, '#26282c', '#aab2bc'); g.restore(); return; }
    if (what === 'meteor') {
      for (var i = 6; i > 0; i--) disc(g, -i * 11, -i * 17, 25 - i * 3, 'rgba(255,' + (200 - i * 22) + ',40,' + (0.75 - i * 0.09).toFixed(2) + ')');
      g.rotate(k * 7); disc(g, 0, 0, 25, '#6a3a22', '#ffb43c'); disc(g, -7, -5, 6, '#a85a2a'); disc(g, 9, 7, 5, '#3a1c10');
    } else if (what === 'keg') {
      g.rotate(k * 6); g.fillStyle = '#8a5a2b'; g.strokeStyle = '#1c120a'; g.lineWidth = 3.5; rr(g, -18, -22, 36, 44, 10); g.fill(); g.stroke();
      line(g, [[-17, -9], [17, -9]], '#c9ced4', 3.5); line(g, [[-17, 9], [17, 9]], '#c9ced4', 3.5); disc(g, 5, -27, 5 + Math.sin(clock * 40) * 2, '#ffd23f', '#ff5a1e');
    } else if (what === 'skull') {
      g.rotate(Math.sin(k * 9) * 0.2); g.scale(2.6, 2.6); g.translate(-12, -12);
      var p = new Path2D(SYM.czaszka[0]); g.shadowColor = '#43ffa8'; g.shadowBlur = 16; g.lineWidth = 1.5; g.strokeStyle = '#0c241a'; g.stroke(p); g.fillStyle = '#d8ffe8'; g.fill(p, 'evenodd');
    }
    g.restore();
  }

  /* głaz albo kowadło spada: cień rośnie, rzecz widać w ostatnich 0,6 s */
  function drawFall(g, f) {
    var k = (f.t - (f.life - 0.6)) / 0.6, x = sx(f.x), y = sy(f.y);
    var grow = clamp(f.t / f.life, 0, 1), anvil = f.what === 'anvil';
    g.save(); g.globalAlpha = 0.18 + 0.3 * grow; g.fillStyle = '#000'; ellipse(g, x, y + 12, (anvil ? 22 : 12) + 30 * grow, (anvil ? 12 : 7) + 15 * grow); g.fill(); g.restore();
    if (k < 0 || k > 1) return;
    if (anvil) { drawAnvil(g, x, y + 6 - 330 * (1 - k * k), 1, Math.min(1, k * 4)); return; }
    if (f.what === 'meteor' || f.what === 'skull') { drawThrown(g, f.what, x - (f.what === 'meteor' ? 190 * (1 - k) : 0), y - 360 * (1 - k * k), k); return; }
    if (f.what === 'keg' || f.what === 'ball') { drawThrown(g, f.what, x + 180 * (1 - k), y - 320 * (1 - k * k) - 70 * Math.sin(k * Math.PI), k); return; }
    var px = x - 210 * (1 - k), py = y - 400 * (1 - k * k) - 57 * Math.sin(k * Math.PI);
    g.save(); g.translate(px, py); g.rotate(k * 9); g.beginPath();
    [[21, 0], [11, 17], [-11, 15], [-21, -2], [-8, -19], [13, -15]].forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); });
    g.closePath(); g.fillStyle = '#8a8074'; g.fill(); g.strokeStyle = '#332c24'; g.lineWidth = 4.5; g.stroke(); g.restore();
  }
  /* mały wybuch (częsty): ogień i trochę dymu, bez wstrząsu i błysku */
  function drawSmall(g, f) {
    var x = sx(f.x), y = sy(f.y), k = clamp((f.r || 0.6) * 0.9, 0.35, 0.8), seed = seedOf(f);
    fireball(g, x, y, f.t, seed, k, true);
    smokeFx(g, x, y, f.t - 0.08, seed, 0.4, k * 0.7);
    debrisFx(g, x, y, f.t * 1.6, 5, '#ffb040', seed * 7, 6);
  }
  function drawSteam(g, f) {
    var x = sx(f.x), y = sy(f.y), u = f.t / f.life, big = f.big ? 1.25 : 1, seed = seedOf(f);
    ringFx(g, x, y, f.t, 0.45, 75 * big, S().hc ? '#ffb340' : '#fff', 9);
    for (var j = 0; j < 6; j++) {
      var p = clamp(u * 1.25 - j * 0.05, 0, 1);
      puffImage(g, 'puff', seed + j, x + (noise(seed + j * 3) - 0.5) * 60 * big, y + 14 - p * (70 + 60 * noise(j + seed)) * big, (34 + 60 * p) * big, 0.9 * (1 - p), j + p);
    }
  }
  /* wstrząs i błysk przy dużym wybuchu; wyłącznik „Wstrząsy i błyski” w Ustawieniach */
  function shakeNow(s) {
    var amp = 0, flash = 0;
    if (cfg.fx) s.fx.forEach(function (f) {
      if (f.k !== 'big') return;
      if (f.t < 0.28) amp = Math.max(amp, 11 * (1 - f.t / 0.28));
      if (f.t < 0.14) flash = Math.max(flash, 0.26 * (1 - f.t / 0.14));
    });
    return { x: amp ? Math.sin(clock * 93) * amp : 0, y: amp ? Math.cos(clock * 121) * amp * 0.7 : 0, flash: flash };
  }
  /* złota kopuła nad Bastionem (Niezłomne mury) */
  function drawBastion(g, cx, cy, left) {
    var pulse = 0.5 + 0.5 * Math.sin(clock * 6), hc = S().hc;
    g.save();
    g.beginPath(); g.ellipse(cx, cy + 40, 112, 150, 0, Math.PI, Math.PI * 2); g.ellipse(cx, cy + 40, 112, 36, 0, 0, Math.PI); g.closePath();
    g.fillStyle = hc ? 'rgba(255,120,20,.20)' : 'rgba(255,214,70,.18)'; g.fill();
    g.strokeStyle = hc ? '#ff9a2a' : '#ffe27a'; g.lineWidth = 3 + 2 * pulse; g.stroke();
    markText(g, Math.ceil(left) + ' s', cx - 134, cy + 26, '#ffe38a');
    g.restore();
  }
  /* krąg celowania (D5): pod palcem przy przeciąganiu, zielony błysk po zwykłym stuknięciu */
  function drawAim(g) {
    var s = S();
    if (aimFlash && now() - aimFlash.at > 0.55) aimFlash = null;
    var show = aim && aim.moved && aim.cell ? { x: aim.cell.x, y: aim.cell.y, r: aim.r, auto: false } : aimFlash ? { x: aimFlash.x, y: aimFlash.y, r: aimFlash.r, auto: true } : null;
    if (!show) return;
    var x = sx(show.x), y = sy(show.y), R = show.r * CW, col = show.auto ? '#8dff8d' : s.hc ? '#ffae3a' : '#ffe27a';
    g.save();
    g.fillStyle = show.auto ? 'rgba(120,255,120,.16)' : s.hc ? 'rgba(255,106,0,.22)' : 'rgba(255,226,122,.2)';
    ellipse(g, x, y, R, R); g.fill();
    g.setLineDash([16, 12]); g.lineDashOffset = -clock * 48; g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke();
    g.lineWidth = 5; g.strokeStyle = col; g.stroke(); g.setLineDash([]);
    g.fillStyle = col; ellipse(g, x, y, 6, 6); g.fill();
    s.enemies.forEach(function (e) {
      if (!e.dead && Math.hypot(e.x - show.x, e.y - show.y) <= show.r + e.r) { g.strokeStyle = show.auto ? '#8dff8d' : '#fff'; g.lineWidth = 4; ellipse(g, sx(e.x), sy(e.y) + FOOT, 25, 13); g.stroke(); }
    });
    g.restore();
  }

  function draw() {
    var s = S();
    tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.clearRect(0, 0, topCv.width, topCv.height);
    /* przy otwartym panelu gra stoi, więc rozmytego płótna nie rysujemy co klatkę (oszczędza telefon) */
    if (sel && !baseDirty) { drawSelected(); return; }
    baseDirty = !sel;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!s || !ground) { ctx.fillStyle = '#1b2430'; ctx.fillRect(0, 0, cv.width, cv.height); return; }
    var shake = shakeNow(s), fsh = cfg.fx ? POLA.wstrzas() : null;
    if (fsh) shake = { x: shake.x + fsh.x, y: shake.y + fsh.y, flash: shake.flash };
    if (shake.x || shake.y) { ctx.fillStyle = s.theme.ground[0]; ctx.fillRect(0, 0, cv.width, cv.height); }
    ctx.drawImage(ground, shake.x * K, shake.y * K);
    ctx.setTransform(K, 0, 0, K, (L.ox + shake.x) * K, (L.oy + shake.y) * K);
    ctx.textBaseline = 'alphabetic';
    var mk = marks();
    fieldsUnder(ctx, s, mk);
    s.patches.forEach(function (p) {
      ctx.fillStyle = p.kind === 'fire' ? 'rgba(255,110,30,.45)' : p.kind === 'ice' ? 'rgba(150,220,255,.5)' : 'rgba(130,230,70,.45)';
      ellipse(ctx, sx(p.x), sy(p.y) + 12, 38, 24); ctx.fill();
    });
    s.fx.forEach(function (f) { if (f.k === 'big') drawCrater(ctx, f); });
    s.craters.forEach(function (c) { drawCraterZone(ctx, c); });
    s.hands.forEach(function (h) { drawHand(ctx, sx(h.x), sy(h.y) + FOOT - 4, 1.15); });
    /* podpowiedzi miejsc podczas stawiania */
    var placing = drag && drag.moved ? drag : buildType ? { type: buildType } : null;
    var type = placing ? (placing.tower ? placing.tower.type : placing.type) : null;
    if (placing) {
      if (type === 'legend') {
        GAME.gateSpots(placing.tower).forEach(function (p) {
          ctx.fillStyle = 'rgba(255,205,50,.32)'; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; rr(ctx, sx(p.c) - 30, sy(p.r) - 30, 60, 60, 10); ctx.fill(); ctx.stroke();
        });
      } else for (var c = 0; c < 16; c++) for (var r = 0; r < 9; r++) if (!GAME.cellState(c, r, placing.tower)) { ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 2; rr(ctx, sx(c) - 36, sy(r) - 36, 72, 72, 9); ctx.stroke(); }
    }
    var ghost = null;
    if (placing && hover) {
      var why = GAME.placeState(type, hover.c, hover.r, placing.tower);
      var gt = ghostTower(type, placing.tower, hover);
      ctx.fillStyle = why ? 'rgba(255,80,70,.5)' : 'rgba(110,255,130,.45)'; rr(ctx, sx(hover.c) - 38, sy(hover.r) - 38, 76, 76, 10); ctx.fill();
      if (!why) { drawRange(ctx, gt); ghost = gt; }
    }

    s.towers.forEach(function (t) { if (t.type === 'legend' && !(drag && drag.moved && drag.tower === t)) drawGateGround(ctx, t); });
    if (ghost && ghost.type === 'legend') drawGateGround(ctx, ghost, 0.66);
    drawMarkRings(ctx, mk);
    var list = [];
    var cc = s.road.castle, cx = (sx(cc[0][0]) + sx(cc[1][0])) / 2, cy = (sy(cc[0][1]) + sy(cc[2][1])) / 2;
    list.push({ y: cy + 52, f: function () { castleSprite(ctx, s.f.id, cx, cy + 46, s.theme.dark); if (burning()) drawCastleFire(ctx, s.f.id, cx, cy); } });
    blocks.forEach(function (b) { list.push({ y: b.y, f: function () { sprite(ctx, b.name, b.x, b.y, OBST_K); } }); });
    fieldTops(list, s);
    s.towers.forEach(function (t) {
      var dim = drag && drag.moved && drag.tower === t ? 0.35 : undefined;
      if (t.type === 'legend') {
        gateRings(ctx, t);
        list.push({ y: sy(t.r) + 22, f: function () { drawGate(ctx, t, dim); } });
      } else list.push({ y: sy(t.r) + 22, f: function () { drawTower(ctx, t, sx(t.c), sy(t.r) + 22, dim); } });
    });
    s.enemies.forEach(function (e) { list.push({ y: sy(e.y) + FOOT, f: function () { drawEnemy(ctx, e); } }); });
    s.wrecks.forEach(function (w) { list.push({ y: sy(w.y) + FOOT - 2, f: function () { drawWreck(ctx, w); } }); });
    s.bombs.forEach(function (b) { list.push({ y: sy(b.y) + FOOT + 2, f: function () { drawBomb(ctx, b); } }); });
    s.kegs.forEach(function (k) { list.push({ y: sy(k.y) + 12, f: function () { drawKeg(ctx, k); } }); });
    s.minions.forEach(function (m) { if (m.x !== undefined) list.push({ y: sy(m.y) + FOOT + 1, f: function () { drawMinion(ctx, m); } }); });
    s.thralls.forEach(function (h) { list.push({ y: sy(h.e.y) + FOOT + 1, f: function () { drawThrall(ctx, h); } }); });
    s.bushes.forEach(function (b) { list.push({ y: sy(b.y) + FOOT - 6, f: function () { drawBush(ctx, b); } }); });
    s.chests.forEach(function (c) { list.push({ y: sy(c.y) + FOOT - 4, f: function () { drawChest(ctx, c); } }); });
    list.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { o.f(); });
    POLA.nadWszystkim(ctx);
    s.clouds.forEach(function (c) { drawCloud(ctx, c); });
    s.towers.forEach(function (t) { drawTowerTrouble(ctx, t); });
    drawMarkLabels(ctx, mk);
    if (ghost) { if (ghost.type === 'legend') drawGate(ctx, ghost, 0.66); else drawTower(ctx, ghost, sx(ghost.c), sy(ghost.r) + 22, 0.62); }
    drawMist(ctx, s);
    if (s.bastionT > 0) drawBastion(ctx, cx, cy, s.bastionT);
    drawCastleSkills(ctx, s, cx, cy);
    s.swarms.forEach(function (w) { drawSwarm(ctx, w); });
    s.beams.forEach(function (b) { drawBeam(ctx, b); });
    s.saws.forEach(function (w) { if (w.x !== undefined) drawSaw(ctx, w); });
    s.shots.forEach(function (sh) { drawShot(ctx, sh); });
    s.fx.forEach(function (f) { drawFx(ctx, f); });
    drawAim(ctx);
    if (s.theme.dark) { ctx.fillStyle = 'rgba(10,18,52,.16)'; ctx.fillRect(-L.ox, -L.oy, L.ew, L.eh); }
    if (shake.flash) { ctx.fillStyle = 'rgba(255,' + (s.hc ? '150,60,' : '236,190,') + shake.flash.toFixed(3) + ')'; ctx.fillRect(-L.ox - 20, -L.oy - 20, L.ew + 40, L.eh + 40); }
    /* HP zamku */
    /* gdy zamek stoi wysoko, pasek HP schodzi pod niego, żeby nie schował się pod napisem o bossie */
    var low = L.by + (cy - 134) * L.k < 40, hy = low ? cy + 82 : cy - 112;
    bar(ctx, cx, hy, 130, s.hp / s.hpMax, burning() ? '#ff5a3d' : '#5ae06a');
    ctx.font = '800 15px system-ui'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.strokeText(s.hp + ' / ' + s.hpMax, cx, hy - 6); ctx.fillStyle = '#fff'; ctx.fillText(s.hp + ' / ' + s.hpMax, cx, hy - 6);
    drawSelected();
  }

  /* ---------- ikony umiejętności i kart: styl C5 „Neon”, kolor oznacza rodzaj ---------- */
  var SYM = {   /* 24x24: [wypełnienie, kreska] */
    sploty: ['', 'M5 22c0-6 14-7 14-13S12 4 12 2M19 22c0-6-14-7-14-13S12 4 12 2M12 15v7'],
    mgla: ['', 'M3 7h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M4 17h9a2.500 2.500 0 1 1-2.500 2.500'],
    zarodniki: ['M7 8m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0M16.5 6m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M15 15.5m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0M6.5 17.5m-2.2 0a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0', ''],
    pszczola: ['M8.500 9.500h7c2 2.500 2 7.500 0 10l-3.500 2.500-3.500-2.500c-2-2.500-2-7.500 0-10z', 'M9 8C4 9 2 4 5 3s6 2 5 5M15 8c5 1 7-4 4-5s-6 2-5 5M8 13.500h8M8 17h8'],
    korzenie: ['', 'M12 2v9M12 11c-1 4-6 4-8 11M12 11c1 4 6 4 8 11M12 11v11M8 16l-1 6M16 16l1 6'],
    premia: ['M9 15m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', 'M17 11V2M13.500 5.500L17 2l3.500 3.500'],
    strajk: ['M4 3h16v10H4z', 'M12 13v9M8 8h8'],
    przekupstwo: ['M8 8m-5.5 0a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0', 'M10 17h11M17 13l4 4-4 4'],
    proch: ['M6 7h12c2 3 2 10 0 14H6C4 17 4 10 6 7z', 'M12 7V4l4-2M17.500 1v1M20 3h1M19 5l1 1'],
    okup: ['M9 8h6l-1 3c4 1.500 6 5 6 7.500 0 2.500-3 3.500-8 3.500s-8-1-8-3.500C4 16 6 12.500 10 11z', 'M8 5l1.500 3M16 5l-1.500 3M12 2v5'],
    slonce: ['M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0', 'M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2.500 2.500M17.500 17.500L20 20M20 4l-2.500 2.500M6.500 17.500L4 20'],
    dzwon: ['M12 3c4 0 6 3 6 7 0 5 1.500 6 3 7.500H3C4.500 16 6 15 6 10c0-4 2-7 6-7zM9.500 19h5a2.500 2.500 0 0 1-5 0z', ''],
    pietno: ['', 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M12 6v12M7 10h10M8.500 16l7-8'],
    slup: ['M9 2h6l2 17H7z', 'M3 21.500h18M5 4l2 3M19 4l-2 3'],
    tarczawiary: ['M12 2l9 3.200V11c0 5.800-3.900 9.400-9 11-5.100-1.600-9-5.200-9-11V5.200zM10.500 6.500v4h-4v3h4v4h3v-4h4v-3h-4v-4z', ''],
    krew: ['M12 2c4 6 7 9.500 7 13a7 7 0 0 1-14 0c0-3.500 3-7 7-13z', ''],
    reka: ['M8 22v-5L4.500 12c-1-1.500 1-3 2.200-1.600L9 13V4.500c0-1.800 2.400-1.800 2.400 0V11h.6V3c0-1.800 2.400-1.800 2.400 0v8h.6V4.500c0-1.800 2.400-1.800 2.400 0V13l.6-3c.4-1.8 2.8-1.3 2.4.5L19 17v5z', ''],
    oko: ['M1.500 12C5 6 8.500 4 12 4s7 2 10.500 8C19 18 15.500 20 12 20S5 18 1.500 12zM12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 1 0 0-9zM12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', ''],
    czaszka: ['M12 2c5.500 0 9 3.500 9 8.500 0 3-1.500 5-3.500 6V21h-11v-4.500C4.500 15.500 3 13.500 3 10.500 3 5.500 6.500 2 12 2zM8.5 11m-2.4 0a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0M15.5 11m-2.4 0a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0', 'M10 18v3M14 18v3'],
    krypta: ['M5 22V10c0-5 3-8 7-8s7 3 7 8v12zM11 7v3H8v2.500h3V18h2v-5.500h3V10h-3V7z', 'M2 22h20'],
    echo: ['M6 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0', 'M10.500 7.500a6.500 6.500 0 0 1 0 9M14 4.500a11 11 0 0 1 0 15M17.500 2a15 15 0 0 1 0 20'],
    rezonans: ['M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M4 5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M20 5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M4 19m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M20 19m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', 'M5.500 6.500l4 3.500M18.500 6.500l-4 3.500M5.500 17.500l4-3.500M18.500 17.500l-4-3.500'],
    piorko: ['M20 3c-8 0-13 5-13 12l-1 3 3-1c7 0 11-5 11-14z', 'M3 22L14 9'],
    meteor: ['M15.5 15.5m-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0', 'M3 3l7.500 7.500M3 10l5 4M10 3l4 5'],
    portal: ['', 'M12 12m-9.5 0a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0 -19 0M12 6.500c4 0 6 3 5 6s-4.500 4-6.500 2-1.500-5 1.500-4.500'],
    rum: ['M6 3h12c2.500 4 2.500 14 0 18H6C3.500 17 3.500 7 6 3z', 'M5 8.500h14M5 15.500h14'],
    skrzynia: ['M3 10c0-4 3-6 9-6s9 2 9 6zM3 11.500h18V21H3zM10.500 10v4.500h3V10z', ''],
    siec: ['', 'M3 3l18 18M9 3l12 12M15 3l6 6M3 9l12 12M3 15l6 6M21 3L3 21M15 3L3 15M9 3L3 9M21 9L9 21M21 15l-6 6'],
    armata: ['M3 9l13-4 3 7-13 5zM8 18m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0', 'M20 5.500l2.500-1M21 9h2M19 2.500V1'],
    butelka: ['M10 2h4v5l3 4v11H7V11l3-4z', 'M9 15h6'],
    choragiew: ['M4.500 2H7v20H4.500zM8 3.500h13L17.500 8l3.500 4.500H8z', ''],
    gwiazdy: ['M8 3l1.700 4.300L14 9l-4.300 1.700L8 15l-1.700-4.300L2 9l4.300-1.700zM17.500 11l1.200 3.300L22 15.500l-3.300 1.200-1.200 3.300-1.200-3.300L13 15.500l3.300-1.200zM17 2.500l.8 2.200 2.200.8-2.200.8L17 8.500l-.8-2.200L14 5.500l2.200-.8z', ''],
    lancuch: ['', 'M9 15l6-6M10.800 6.600l2-2a4.200 4.200 0 0 1 6 6l-2 2M13.200 17.400l-2 2a4.200 4.200 0 0 1-6-6l2-2'],
    glaz: ['M15.500 9.500l5 3 .5 5.500-4.500 4-6-1.500-2-5.500 2.500-4.500z', 'M2.500 3.500l6 6M2.500 10L6 13.500M9 3l3.500 3.500'],
    tarcza: ['M12 2l9 3.200V11c0 5.800-3.900 9.400-9 11-5.100-1.600-9-5.200-9-11V5.200z', ''],
    plomien: ['M12 2c1 3.500 6.500 6.500 6.500 12.500a6.500 6.500 0 0 1-13 0c0-2.500 1.200-4.500 2.700-5.800-.1 1.8.6 3 1.800 3.600C9 8.500 10.500 5 12 2zm.2 11.500c-1.700 2-2.700 3.200-2.700 4.700a2.700 2.700 0 0 0 5.400 0c0-1.500-1-2.700-2.700-4.700z', ''],
    para: ['', 'M7 21c-2-2.5 2-4 0-7s2-4.500 0-7.500M12.500 21c-2-3 2-5 0-8.500s2-5.500 0-9M18 21c-2-2.500 2-4 0-7s2-4.500 0-7.500'],
    iskry: ['M12 1.500l2 7 7-2.500-4.500 6 6 4-7.500.5 1 6.500-4-5.500-4 5.500 1-6.500L1.500 16l6-4L3 6l7 2.500z', ''],
    kowadlo: ['M2 5.500h14v1.800c2 0 4-.6 6-1.800-.8 4.200-3.600 6.500-7 6.500v3l3 5.500H6l3-5.500v-3C5.600 12 2.800 9.700 2 5.500z', ''],
    zawor: ['', 'M12 12m-7.500 0a7.500 7.500 0 1 0 15 0a7.500 7.500 0 1 0-15 0M12 4.500v15M4.500 12h15M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0'],
    serce: ['M12 21C5 15.600 2 12.200 2 8.200 2 5.300 4.300 3 7.200 3c2 0 3.800 1.100 4.800 2.800C13 4.100 14.800 3 16.800 3 19.700 3 22 5.300 22 8.200c0 4-3 7.400-10 12.800z', ''],
    grot: ['M21 3l-3 9-2.500-3.500L5.500 18.500 7 20H3v-4l1.500 1.500L14.500 7.500 11 5z', ''],
    mur: ['M2 5h9v4H2zM13 5h9v4h-9zM2 10.500h4v4H2zM8 10.500h9v4H8zM19 10.500h3v4h-3zM2 16h9v4H2zM13 16h9v4h-9z', ''],
    zloto: ['M12 2.500a9.500 9.500 0 1 1 0 19a9.500 9.500 0 1 1 0-19zM10.800 7v1.600c-1.500.4-2.300 1.400-2.300 2.700 0 2.900 4.800 2 4.800 3.600 0 .5-.5.900-1.400.9-1 0-2-.3-2.800-.9l-.7 1.800c.7.5 1.500.8 2.400.9V19h2.100v-1.500c1.600-.4 2.500-1.500 2.500-2.900 0-3-4.800-2.100-4.800-3.600 0-.5.5-.8 1.200-.8.8 0 1.700.3 2.4.7l.7-1.800c-.6-.4-1.3-.6-2-.7V7z', ''],
    mlot: ['M3 8l5-5 6 2 4 4-3 3-3-3-1 1 11 11-2.500 2.500-11-11-1 1z', ''],
    tempo: ['M14 2L4 13.500h6.500L9 22l11-13h-7z', ''],
    miecze: ['', 'M4 4l11 11M20 4L9 15M6.500 13.500l4 4M17.500 13.500l-4 4M8.500 15.500l-4 4M15.500 15.500l4 4'],
    luneta: ['', 'M10 10m-6.500 0a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0-13 0M15 15l6 6M10 7v6M7 10h6'],
    zegar: ['', 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5.500l4 2'],
    sakiewka: ['M9 3h6l-1.500 4C18 9 20.500 13 20.500 16.500c0 3-2.500 4.500-8.500 4.500s-8.500-1.500-8.500-4.500C3.500 13 6 9 10.500 7z', ''],
    ksiega: ['', 'M12 6c-2-1.800-5-2-9-1.500v14c4-.5 7-.3 9 1.5 2-1.800 5-2 9-1.500v-14c-4-.5-7-.3-9 1.500zM12 6v14'],
    pila: ['M12 3l2 3 3.500-1v3.500L21 10l-2.500 2.500L21 15l-3.500 1.500V20L14 19l-2 3-2-3-3.500 1v-3.500L3 15l2.500-2.500L3 10l3.500-1.500V5L10 6zM12 9.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', '']
  };
  var CARD_COL = '#b9cbdb';
  function symSVG(name) {
    var s = SYM[name] || SYM.gwiazdy;
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (s[0] ? '<path d="' + s[0] + '" fill="currentColor" fill-rule="evenodd"/>' : '') +
      (s[1] ? '<path d="' + s[1] + '" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' : '') + '</svg>';
  }
  function typeCol(a) { return a ? DATA.SKILL_TYPES[a.type].col : CARD_COL; }
  function neon(col, ico) { return '<span class="neon" style="--k:' + col + '">' + symSVG(ico) + '</span>'; }
  function isAura(a) { return a.type === 'tw' || a.type === 'ew'; }
  function badgeOf(a) { return isAura(a) ? '<u>∞</u>' : a.aim ? '<u class="aimb">🎯</u>' : ''; }
  /* i-ta zdobyta umiejętność (miejsce na pasku) */
  function slotAbility(i) { var s = S(); return s && s.abil[i] ? GAME.ability(s.abil[i]) : null; }

  /* ---------- HUD ---------- */
  var cache = {};
  function setHTML(id, html) { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; return true; } return false; }
  function setText(id, t) { if (cache['t' + id] !== t) { cache['t' + id] = t; $(id).textContent = t; } }
  function types() { return S().f.tw.concat(['legend']); }
  function tName(type) { return GAME.towerName(type); }
  function initPanel() {
    cache = {};
    var box = $('towers');
    box.innerHTML = '';
    types().forEach(function (type) {
      var b = document.createElement('button');
      b.className = 'tb' + (type === 'legend' ? ' leg' : '');
      b.id = 'tb-' + type;
      b.setAttribute('data-type', type);
      b.setAttribute('aria-label', tName(type));
      b.innerHTML = '<u id="tn-' + type + '"></u><canvas width="' + (type === 'legend' ? 184 : 124) + '" height="124"></canvas><small id="tc-' + type + '"></small>';
      box.appendChild(b);
      thumb(b.getElementsByTagName('canvas')[0], type === 'legend' ? 'gate_' + S().f.id + '_v' : 't_' + S().f.id + '_' + type);
      b.addEventListener('pointerdown', buttonDown);
    });
    thumb($('twbtn').getElementsByTagName('canvas')[0], 't_' + S().f.id + '_' + S().f.tw[0]);
    var sk = $('skills');
    sk.innerHTML = '';
    [0, 1, 2].forEach(function (i) {
      var b = document.createElement('button');
      b.className = 'sk empty'; b.id = 'sk-' + i;
      b.addEventListener('pointerdown', function (ev) { slotDown(ev, i, b); });
      b.addEventListener('click', function () { slotClick(i); });
      sk.appendChild(b);
    });
    if (PC) pcBuild();
  }
  /* Umiejętności w kolumnie przy lewej krawędzi (wybór użytkownika: szkic U1, na każdej mapie). Lewy margines ma zawsze co
     najmniej 60 jednostek, więc kolumna nie wchodzi na pola; przecina go tylko droga wchodząca na mapę. Stoi na dole, a gdy
     tam jest ta droga: tuż nad nią (jeśli to niewiele wyżej) albo u góry pod paskiem fal. W czasie gry się nie przesuwa
     (zmienia ją tylko zmiana rozmiaru ekranu). */
  var SKILL_COL = 156, SKILL_BOTTOM = 12, SKILL_TOP = 66, SKILL_RAISE = 80;
  function skillTop() {
    var s = S(), from = L.by + (TOP + s.road.cells[1][1] * CW) * L.k, to = from + CW * L.k;          // pas drogi wchodzącej z lewej
    var bottom = L.h - SKILL_BOTTOM - SKILL_COL, above = from - SKILL_COL - 2;
    return bottom >= to - 2 || bottom + SKILL_COL <= from + 2 ? bottom : above >= bottom - SKILL_RAISE ? above : SKILL_TOP;
  }
  function placeSkills() {
    if (S()) $('skills').style.top = skillTop().toFixed(1) + 'px';
  }
  function updateSkills(s) {
    for (var i = 0; i < DATA.ABILITY_SLOTS; i++) {
      var b = $('sk-' + i), a = slotAbility(i);
      var html = a ? '<s></s>' + neon(typeCol(a), a.ico) + '<i></i>' + badgeOf(a) + (a.price ? '<em class="price">' + a.price + ' zł</em>' : '') : '<s></s>';
      if (cache['sk' + i] !== html) { cache['sk' + i] = html; b.innerHTML = html; b.setAttribute('aria-label', a ? a.n : 'Puste miejsce na umiejętność'); }
      var cd = a && a.cd ? s.castle.cd[a.id] || 0 : 0;
      var cls = 'sk' + (a ? isAura(a) ? ' aura' : ' act' + (s.phase !== 'wave' || cd > 0 || a.price > s.gold ? ' off' : '') : ' empty') +
        (sort && sort.armed && sort.from === i ? ' lift' : '') + (sort && sort.target === i ? ' swapto' : '');
      if (b.className.replace(' over', '') !== cls) b.className = cls + (b.classList.contains('over') ? ' over' : '');
      if (a && a.cd) {
        var c = b.querySelector('i'), part = Math.round(100 * Math.min(1, cd / GAME.skillCd(a.id))), key = part + '|' + Math.ceil(cd);
        if (c.getAttribute('data-k') !== key) { c.setAttribute('data-k', key); c.style.background = cd > 0 ? 'conic-gradient(#000a ' + part + '%, #0000 0)' : ''; c.textContent = cd > 0 ? Math.ceil(cd) : ''; }
      }
    }
  }
  /* drabinka fal w poziomie: bossowie wyżsi, bieżąca fala z numerem */
  /* Pasek P5 (wybór użytkownika 2026-11-29): statystyki, drabinka fal i napis o bossie w jednym rzędzie nad pierwszym rzędem
     pól, więc nie zasłaniają drogi ani pól i nie zmieniają miejsca między mapami. Statystykom i napisowi zostawiamy stałe
     miejsce (BAR_STATS, BAR_BOSS), żeby drabinka nie skakała, gdy rosną liczby; ona dostaje to, co zostaje w środku. */
  var BAR_STATS = 386, BAR_BOSS = 232, ladSeg = 16.5;
  function placeBar() {
    var left = 6 + Math.max(BAR_STATS, $('stats').offsetWidth) + 8;
    ladSeg = clamp((L.w - 6 - BAR_BOSS - 8 - left) / DATA.WAVES, 10.5, 16.5);
    var width = ladSeg * DATA.WAVES, ladder = $('ladder'), boss = $('boss');
    ladder.style.left = left.toFixed(1) + 'px'; ladder.style.width = width.toFixed(1) + 'px';
    boss.style.maxWidth = (L.w - 6 - left - width - 6).toFixed(0) + 'px';
  }
  /* Napis o bossie: nazwa w jednej linijce, a odporność (Hardcore) w drugiej. Gdy pierwsza się nie mieści, nazwa dostaje
     osobną linijkę, więc żadne słowo nie ginie. Mierzymy tylko po zmianie napisu albo miejsca. */
  function bossText(bs) {
    var el = $('boss'), now_ = bs.wave === GAME.nextWave(), key = [now_, bs.wave, bs.name, bs.resist, el.style.maxWidth].join('|');
    if (cache.boss === key) return;
    cache.boss = key;
    el.innerHTML = '<span>☠ ' + (now_ ? 'Boss w tej fali' : 'Fala ' + bs.wave) + ': ' + bs.name + '</span>' + (bs.resist ? '<span>odporny: ' + bs.resist + '</span>' : '');
    var first = el.firstChild;
    if (first.scrollWidth <= first.clientWidth) return;
    el.innerHTML = '<span>☠ ' + (bs.resist ? (now_ ? 'Teraz' : 'Fala ' + bs.wave) + ' · odporny: ' + bs.resist : now_ ? 'Boss w tej fali' : 'Fala ' + bs.wave) + '</span><span>' + bs.name + '</span>';
  }
  function ladderHTML() {
    var cur = GAME.nextWave(), out = '';
    for (var w = 1; w <= DATA.WAVES; w++) {
      var boss = w % 5 === 0, tall = boss || w === cur;
      var col = w < cur ? '#2a7a40' : w === cur ? '#f0be46' : boss ? '#7a2b31' : '#1d2836e0';
      out += '<i style="left:' + ((w - 1) * ladSeg).toFixed(2) + 'px;top:' + (tall ? 6 : 9) + 'px;width:' + (ladSeg - 2.4).toFixed(2) + 'px;height:' + (tall ? 16 : 10) + 'px;background:' + col + (w === cur ? ';color:#1a1204;box-shadow:0 0 8px #f0be46' : '') + '">' + (w === cur ? w : boss ? '☠' : '') + '</i>';
    }
    return out;
  }
  function fmt(n) { return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+$)/g, ' '); }
  /* HUD 1B: zdobywane właśnie punkty, zielona liczba z ciemną i białą obwódką, po prawej od paska, w tej samej linii.
     Kolejne zdobycze w ciągu chwili sumują się w jedną liczbę. */
  var gainGame = null, gainSeen = 0, gainSum = 0, gainAt = -9, GAIN_HOLD = 1.3;
  function showGain(s) {
    var el = $('gain');
    if (s !== gainGame) { gainGame = s; gainSeen = s.score; gainSum = 0; el.className = ''; }
    var more = s.score - gainSeen;
    gainSeen = s.score;
    if (more > 0) {
      gainSum = (now() - gainAt < GAIN_HOLD ? gainSum : 0) + more;
      gainAt = now();
      var text = '+' + fmt(gainSum), ring = function (col, w) { return '<text x="5" y="21" font-size="21" font-weight="900" fill="' + col + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linejoin="round">' + text + '</text>'; };
      el.innerHTML = '<svg width="96" height="28">' + ring('#ffffff', 7) + ring('#06210b', 4) + '<text x="5" y="21" font-size="21" font-weight="900" fill="#4dee57">' + text + '</text></svg>';
      el.className = 'on';
    } else if (el.className && now() - gainAt > GAIN_HOLD) el.className = '';
    var bar = $('stats');
    el.style.left = (bar.offsetLeft + bar.querySelector('.srank').offsetLeft - 8) + 'px';        // tuż pod punktami rankingowymi
  }
  function updatePanel() {
    var s = S();
    if (!s) return;
    setText('hwave', Math.max(1, GAME.nextWave()) + '/' + DATA.WAVES);
    setText('hhp', s.hp + '/' + s.hpMax);
    $('sthp').className = 'st' + (burning() ? ' low' : '');
    setText('hgold', '' + Math.floor(s.gold));
    setText('hpts', '' + s.points);
    setText('hscore', fmt(s.score));
    setText('hclock', clockText(s.hc ? s.real : s.fight));
    showGain(s);
    var bs = GAME.nextBoss();
    $('boss').style.display = bs ? '' : 'none';
    placeBar();
    if (bs) bossText(bs);
    setHTML('ladder', ladderHTML());
    types().forEach(function (type) {
      var b = $('tb-' + type), why = GAME.buildState(type), locked = !GAME.unlocked(type);
      setText('tc-' + type, locked ? '🔒 fala ' + GAME.unlockWave(type) : GAME.cost(type) + ' zł');
      setText('tn-' + type, locked ? '' : GAME.count(type) + '/' + (type === 'legend' ? 1 : 3));
      var cls = 'tb' + (type === 'legend' ? ' leg' : '') + (locked ? ' lock off' : why ? ' off' : '');
      if (b.className !== cls) b.className = cls;
    });
    updateSkills(s);
    $('star').style.display = s.castle.pending && !modal ? 'block' : 'none';
    setText('starn', '' + s.castle.pending);
    updateGo();
    revealTowers();
    updateGlow();
    if (pcShown) pcUpdate(s);
  }

  var COVERS = ['stats', 'ladder', 'boss', 'sk-0', 'sk-1', 'sk-2', 'twbtn', 'go'];
  /* miejsca dla ★ (od prawej i od dołu): pierwsze obok przycisku fali, pozostałe, gdy tam stoi wieża */
  var STAR_SPOTS = [[117, 26], [22, 208], [120, 108], [200, 26]];
  function revealTowers() {
    var s = S(), k = L.k;
    var boxes = [];
    s.towers.forEach(function (t) {
      GAME.footprint(t).forEach(function (p) {
        var x = L.bx + sx(p[0]) * k, y = L.by + sy(p[1]) * k;
        boxes.push([x - 36 * k, y - 62 * k, x + 36 * k, y + 34 * k]);
      });
    });
    function covers(x0, y0, x1, y1) { return boxes.some(function (q) { return q[0] < x1 - 3 && q[2] > x0 + 3 && q[1] < y1 - 3 && q[3] > y0 + 3; }); }
    var spot = STAR_SPOTS.filter(function (p) { return !covers(L.w - p[0] - 52, L.h - p[1] - 52, L.w - p[0], L.h - p[1]); })[0] || STAR_SPOTS[0];
    $('star').style.right = spot[0] + 'px'; $('star').style.bottom = spot[1] + 'px';
    COVERS.forEach(function (id) {
      var el = $(id);
      if (!el) return;
      var r = el.getBoundingClientRect(), a = toStage(r.left, r.top), b = toStage(r.right, r.bottom);
      el.classList.toggle('over', r.width > 0 && covers(a.x, a.y, b.x, b.y));
    });
  }
  function setDrawer(open) {
    drawerOpen = open;
    $('hud').classList.toggle('drawer', open);
    $('twbtn').classList.toggle('on', open);
  }

  var hintT = null;
  function hint(msg, ms) {
    var h = $('hint');
    h.textContent = msg; h.className = modal ? 'on top' : 'on';
    clearTimeout(hintT);
    hintT = setTimeout(function () { h.className = ''; }, ms || 2600);
  }

  /* ---------- żar Hardcore (Z8) ---------- */
  var glowKey = '';
  function paintGlow() {
    var w = Math.round(L.w), h = Math.round(L.h), key = w + 'x' + h;
    if (key === glowKey) return;
    glowKey = key;
    var seed = 33;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var pts = [[8, 8], [w - 8, 8], [w - 8, h - 8], [8, h - 8], [8, 8]], out = [];
    for (var i = 0; i < 4; i++) {
      var a = pts[i], b = pts[i + 1], n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 22) + 1;
      for (var k = 0; k < n; k++) {
        var gx = a[0] + (b[0] - a[0]) * k / n + (rnd() * 8 - 4), gy = a[1] + (b[1] - a[1]) * k / n + (rnd() * 8 - 4);
        if (i === 0) gy = 1.5 + (gy - 8) * 0.3;          // u góry leży pasek (3..31), więc tam brzeg trzyma się krawędzi
        out.push(Math.round(gx) + ' ' + Math.round(gy * 10) / 10);
      }
    }
    var d = 'M' + out.join('L') + 'Z';
    var html = '<svg width="' + w + '" height="' + h + '"><path d="M-20 -20H' + (w + 20) + 'V' + (h + 20) + 'H-20Z ' + d + '" fill="#140904" fill-rule="evenodd" opacity=".94"/>' +
      '<g class="line" fill="none" stroke-linejoin="round"><path d="' + d + '" stroke="#ff4a00" stroke-width="5" style="filter:drop-shadow(0 0 8px #ff5a00)"/><path d="' + d + '" stroke="#ffcf4a" stroke-width="1.6"/></g></svg>';
    for (var e = 0; e < 18; e++) {
      var z = 3 + (rnd() * 4 | 0), du = 2.2 + rnd() * 2.6;
      html += '<i style="left:' + (rnd() * w | 0) + 'px;top:' + (h - 100 + rnd() * 100 | 0) + 'px;width:' + z + 'px;height:' + z + 'px;--dx:' + ((rnd() - 0.5) * 100 | 0) + 'px;--dy:-' + (190 + rnd() * 200 | 0) + 'px;animation-duration:' + du.toFixed(2) + 's;animation-delay:-' + (rnd() * du).toFixed(2) + 's;background:' + ['#ffd23f', '#ff8a1e', '#ff5a1e'][e % 3] + '"></i>';
    }
    $('glow').innerHTML = html;
  }
  /* W grze: mocny żar, gdy zamek płonie, słabszy po wyleczeniu. W menu: gdy wybrany jest Hardcore. */
  function updateGlow() {
    var cls = '';
    if (modal === 'menu') cls = pick.diff === 'hardcore' ? 'on' : '';
    else if (inMenu()) cls = '';                     // menu główne ma własny żar (S10)
    else if (modal !== 'intro-logo' && modal !== 'intro-title' && S() && S().hc) cls = burning() ? 'on' : 'low';
    if ($('glow').className !== cls) $('glow').className = cls;
    stageEl.classList.toggle('hc', !!(S() && S().hc));
  }

  /* ---------- napis fali (F7 Żar) i ptaszek po fali (P7 Rozbłysk) ---------- */
  function showEffect(html, ms) {
    var d = document.createElement('div');
    d.innerHTML = html;
    $('fx').appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, ms);
  }
  function waveText(n) {
    var html = '<svg class="wtxt" viewBox="0 0 600 140"><defs><linearGradient id="fireg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset=".5" stop-color="#ff9a1f"/><stop offset="1" stop-color="#d8330f"/></linearGradient></defs>' +
      '<text x="300" y="102" text-anchor="middle" font-family="Georgia,\'Noto Serif\',serif" font-size="92" font-weight="700" letter-spacing="2" fill="url(#fireg)" stroke="#3a0c02" stroke-width="11" stroke-linejoin="round" paint-order="stroke">FALA ' + n + '</text></svg>';
    for (var i = 0; i < 46; i++) {
      var z = 4 + (Math.random() * 7 | 0);
      html += '<i class="ember2" style="left:' + (Math.random() * 330 - 165 | 0) + 'px;top:' + (Math.random() * 60 - 26 | 0) + 'px;width:' + z + 'px;height:' + z + 'px;background:' + ['#ffd23f', '#ff8a1e', '#ff5a1e'][i % 3] + ';--dx:' + (Math.random() * 120 - 60 | 0) + 'px;--dy:-' + (50 + Math.random() * 100 | 0) + 'px"></i>';
    }
    $('fx').innerHTML = '';
    showEffect(html, 2050);
  }
  function waveDone() {
    var rays = '';
    for (var i = 0; i < 14; i++) {
      var a = i * Math.PI / 7;
      rays += 'M230 230L' + Math.round(230 + 230 * Math.cos(a)) + ' ' + Math.round(230 + 230 * Math.sin(a)) + 'L' + Math.round(230 + 230 * Math.cos(a + 0.2)) + ' ' + Math.round(230 + 230 * Math.sin(a + 0.2)) + 'Z';
    }
    var path = 'M-52 2L-17 38L55 -40';
    $('fx').innerHTML = '';
    showEffect('<div class="rays"><svg width="460" height="460"><path d="' + rays + '" fill="#fff3a0"/></svg></div>' +
      '<svg class="check" viewBox="-110 -90 220 180"><g transform="scale(1.55)" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="' + path + '" stroke="#0d2415" stroke-width="46"/><path d="' + path + '" stroke="#fff" stroke-width="34"/><path d="' + path + '" stroke="#2fc653" stroke-width="24"/></g></svg>', 1050);
  }

  /* ---------- przycisk fali W2 / W10 ---------- */
  function isOpen() { return w2.state === 'open'; }
  function updateGo() {
    var s = S();
    if (!s) return;
    var go = $('go'), build = s.phase === 'build';
    var face = isOpen() ? (build ? '<b>✕</b><span>Zamknij</span>' : '<b>▶</b><span>Wznów</span>') : '<b>' + (build ? '▶' : '⚔') + '</b><span>Fala ' + (build ? GAME.nextWave() : s.wave) + '</span>';
    setHTML('go', face);
    var cls = isOpen() ? 'open' : build ? 'build' : '';
    if (go.className !== cls) go.className = cls;
    setText('spd', '×' + speed);
  }
  function setW2(state) {
    w2.state = state;
    $('w2').classList.toggle('open', state === 'open');
    if (state !== 'hold') $('w2').classList.remove('hold');
    stageEl.classList.toggle('paused', state === 'open');
    updateGo();
  }
  function openMenu() {
    if (!S() || modal || S().result) return;
    sel = null; closeU5(); buildType = null; drag = null; hover = null; setDrawer(false);
    setW2('open'); say('pause');
  }
  $('go').addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    if (modal || !S() || isPlacing() || sel || tour) return;
    if (isOpen()) { setW2('idle'); say('resume'); w2.skipUp = true; return; }
    burst = null;
    w2.since = now(); setW2('hold');
  });
  $('go').addEventListener('pointerup', function () {
    if (w2.skipUp) { w2.skipUp = false; return; }
    if (w2.state !== 'hold') return;
    var d = now() - w2.since;
    setW2('idle');
    if (d < TAP && S().phase === 'build') startWave();       // krótkie stuknięcie: fala rusza po puszczeniu
  });
  ['pointercancel', 'pointerleave'].forEach(function (n) {
    $('go').addEventListener(n, function () { if (w2.state === 'hold') setW2('idle'); });
  });
  (function () {
    var html = '';
    for (var i = 0; i < 18; i++) {
      var z = 4 + (i * 7 % 5);
      html += '<i style="left:' + ((i * 37) % 100) + 'px;top:' + (20 + (i * 23) % 60) + 'px;width:' + z + 'px;height:' + z + 'px;--dx:' + ((i * 29) % 48 - 24) + 'px;animation-delay:-' + (i * 0.067).toFixed(2) + 's;background:' + ['#ffd23f', '#ff8a1e', '#ff5a1e'][i % 3] + '"></i>';
    }
    $('sparks').innerHTML = html;
  })();
  function tickW2() {
    if (w2.state !== 'hold') return;
    var d = now() - w2.since;
    $('w2').classList.toggle('hold', d > 0.25);
    if (d >= HOLD) {
      w2.skipUp = true;
      burst = { where: goPoint, t: now(), swap: null };
      setW2('open');
      say('pause', true);
    }
  }
  function speedKeep() { cfg.speed = speed; store(SET, JSON.stringify(cfg)); }        // następna gra zaczyna z tą prędkością
  $('orb-speed').addEventListener('click', function () { speed = speed >= 3 ? 1 : speed + 1; speedKeep(); say('tap'); updateGo(); });
  $('orb-menu').addEventListener('click', function () {
    if (S().phase === 'wave') plain('<h1>Na pewno?</h1><p>Wyjście przerwie falę ' + S().wave + '. Po wznowieniu zacznie się od początku.</p><div class="btns"><button data-a="tomenu">Wyjdź do menu</button><button class="main" data-a="close">Zostań</button></div>', 'confirm');
    else { persist(); mainMenu(); }
  });

  $('orb-exit').addEventListener('click', function () { say('tap'); exitAsk('game'); });

  /* ---------- wyjście z aplikacji (przeglądarka nie pozwala stronie zamknąć karty, więc tylko w aplikacji) ---------- */
  var exitFrom = 'menu';
  function exitAsk(from) {
    exitFrom = from;
    var s = S(), text;
    if (from === 'menu') text = savedInfo(fetchStore(SAVE)) ? 'Zapisana gra zostanie na później.' : 'Gra się zamknie.';
    else if (s.phase === 'wave') text = 'Fala ' + s.wave + ' zacznie się od początku. Gra zapisała się przed jej startem.';
    else text = 'Gra zostanie zapisana.';
    plain('<h1>Wyjść z gry?</h1><p>' + text + '</p><div class="btns"><button data-a="stay">Zostań</button><button class="danger" data-a="quit">Wyjdź</button></div>', 'exitask');
  }
  function exitStay() { if (exitFrom === 'menu') mainMenu(); else hide(); }         // z gry wraca do pauzy
  function exitGame() {
    tickClock(); saveClock();
    if (exitFrom === 'game' && S() && !S().result) persist();                       // w trakcie fali zostaje zapis sprzed niej
    SFX.suspend();
    window.BibApp.exit();
  }

  /* ---------- panel wieży U5 ---------- */
  function select(t) {
    if (w2.state !== 'idle') setW2('idle');
    setDrawer(false);
    sel = t; u5.view = 'orbs'; u5.info = false; u5.sure = false;
    say('tap', 'pick');
    stageEl.classList.add('u5');
    renderU5();
  }
  function closeU5() {
    sel = null;
    stageEl.classList.remove('u5');
    $('u5').innerHTML = '';
  }
  function towerPoint(t) {
    var k = L.bw / W;
    return { x: L.bx + sx(t.c) * k, y: L.by + (sy(t.r) - 6) * k };
  }
  function statLine(t) {
    var st = GAME.stats(t), d = GAME.def(t);
    if (t.type === 'legend') return Math.round(st.dmg) + ' obr. co ' + d.tick.toString().replace('.', ',') + ' s · strefa 5 kratek';
    if (d.atk === 'keg') return 'beczka ' + Math.round(st.dmg) + ' obr. · zasięg ' + st.range.toFixed(1).replace('.', ',');
    return Math.round(st.dmg) + ' obr. · ' + st.rate.toFixed(1).replace('.', ',') + '/s · zasięg ' + st.range.toFixed(1).replace('.', ',');
  }
  function pathLabel(t) {
    if (t.type === 'legend') { var m = S().f.leg.m.filter(function (q) { return q[0] === t.mastery; })[0]; return m ? m[1] : 'legenda'; }
    return t.path ? DATA.PATHS[t.path].n + ' ' + ['', 'I', 'II', 'III', 'IV'][t.level] : 'bez ulepszeń';
  }
  function infoHTML(t) {
    var s = S(), st = GAME.stats(t), d = GAME.def(t), P = t.path ? DATA.PATHS[t.path] : null;
    var html = '<p><b>' + tName(t.type) + '</b><br>' + (t.type === 'legend' ? d.info : d.d) + '</p>';
    if (P) {
      html += '<p style="color:' + P.col + '"><b>I · ' + P.n + '</b><br>' + P.one + '</p>';
      t.cards.forEach(function (id, i) { var c = P.cards.filter(function (x) { return x[0] === id; })[0]; html += '<p><b>' + ['II', 'III'][i] + ' · ' + c[1] + '</b><br>' + c[2] + '</p>'; });
      var pm = t.mastery && P.m.filter(function (x) { return x[0] === t.mastery; })[0];
      if (pm) html += '<p><b>IV · ' + pm[1] + '</b><br>' + pm[2] + '</p>';
    }
    if (t.type === 'legend' && t.mastery) { var gm = s.f.leg.m.filter(function (x) { return x[0] === t.mastery; })[0]; html += '<p><b>Mistrzostwo · ' + gm[1] + '</b><br>' + gm[2] + '</p>'; }
    if (st.notes.length) html += '<p class="flaw">' + st.notes.join('<br>') + '</p>';
    if (s.phase === 'build') html += '<p style="color:#9fb2c4">Między falami przeciągnij wieżę, żeby ją przestawić.</p>';
    return html;
  }
  function renderU5() {
    var t = sel, s = S();
    if (!t || !s) return;
    baseDirty = true;
    if (u5.view === 'cards') { renderCards(); return; }
    var p = towerPoint(t), R = t.type === 'legend' ? 112 : 94, items = [];
    var max = GAME.maxLevel(t);
    items.push({ act: 'up', d: 74, ang: -90, cls: 'o up', off: !GAME.canUpgrade(t), html: '⬆<span>' + (t.level >= max ? 'Pełna' : GAME.upCost(t) + ' pkt') + '</span>', aria: 'Ulepsz' });
    var def = GAME.def(t);
    if (t.type !== 'legend' && def.atk !== 'pulse' && def.atk !== 'keg') items.push({ act: 'mode', d: 62, ang: 180, cls: 'o', html: '🎯<span>' + (t.mode === 'strong' ? 'Silny' : 'Pierwszy') + '</span>', aria: 'Wybór celu' });
    var v = GAME.sellValue(t);
    items.push({ act: 'sell', d: 62, ang: 0, cls: 'o sell' + (u5.sure ? ' sure' : ''), html: '🪙<span>' + (u5.sure ? 'Na pewno?' : v.gold + ' zł' + (v.pts ? ' +' + v.pts : '')) + '</span>', aria: 'Sprzedaj' });
    items.push({ act: 'close', d: 56, ang: 90, cls: 'o', html: '✕', aria: 'Zamknij' });
    items.push({ act: 'info', d: 52, ang: 45, cls: 'o', html: '<b style="font:italic 700 22px Georgia,serif">i</b>', aria: 'Opisy' });
    /* każdy przycisk trafia jak najbliżej swojego kąta, ale w całości na ekranie i bez nakładania */
    var placed = [];
    function free(x, y, d) {
      if (x - d / 2 < 4 || y - d / 2 < 4 || x + d / 2 > L.w - 4 || y + d / 2 > L.h - 4) return false;
      return !placed.some(function (q) { return Math.hypot(q.x - x, q.y - y) < (q.d + d) / 2 + 4; });
    }
    items.forEach(function (it) {
      var rad = [R, R + 34, R + 68];
      for (var j = 0; j < rad.length && it.x === undefined; j++) for (var off = 0; off <= 180; off += 15) {
        var tries = off ? [it.ang + off, it.ang - off] : [it.ang];
        for (var q = 0; q < tries.length && it.x === undefined; q++) {
          var a = tries[q] * Math.PI / 180, x = p.x + Math.cos(a) * rad[j], y = p.y + Math.sin(a) * rad[j];
          if (free(x, y, it.d)) { it.x = x; it.y = y; }
        }
        if (it.x !== undefined) break;
      }
      if (it.x === undefined) { it.x = clamp(p.x, it.d, L.w - it.d); it.y = clamp(p.y + R, it.d, L.h - it.d); }
      placed.push(it);
    });
    var html = items.map(function (it) {
      return '<button class="' + it.cls + '" data-u="' + it.act + '" aria-label="' + it.aria + '"' + (it.off ? ' disabled' : '') + ' style="left:' + Math.round(it.x - it.d / 2) + 'px;top:' + Math.round(it.y - it.d / 2) + 'px;width:' + it.d + 'px;height:' + it.d + 'px">' + it.html + '</button>';
    }).join('');
    var col = t.path ? DATA.PATHS[t.path].col : t.type === 'legend' ? '#ffd23f' : '#fff';
    html += '<div class="pill" id="upill"><b style="color:' + col + '">' + tName(t.type) + ' · ' + pathLabel(t) + '</b>' + statLine(t) + '</div>';
    if (u5.info) html += '<div class="panel" id="upanel">' + infoHTML(t) + '</div>';
    $('u5').innerHTML = html;
    /* pigułka z nazwą: w wolnym miejscu nad albo pod przyciskami */
    var pill = $('upill'), pw = pill.offsetWidth, ph = pill.offsetHeight;
    var spots = [[p.x, p.y - R - 62], [p.x, p.y + R + 36], [p.x + R + 40 + pw / 2, p.y - 66], [p.x - R - 40 - pw / 2, p.y - 66], [p.x + R + 40 + pw / 2, p.y + 66], [p.x - R - 40 - pw / 2, p.y + 66], [L.w / 2, 24], [L.w / 2, L.h - 26]];
    for (var i = 0; i < spots.length; i++) {
      var px = clamp(spots[i][0] - pw / 2, 4, L.w - pw - 4), py = clamp(spots[i][1] - ph / 2, 4, L.h - ph - 4);
      var hit = placed.some(function (q) { var nx = clamp(q.x, px, px + pw), ny = clamp(q.y, py, py + ph); return Math.hypot(q.x - nx, q.y - ny) < q.d / 2 + 2; }) || (Math.abs(p.x - (px + pw / 2)) < pw / 2 + 30 && Math.abs(p.y - (py + ph / 2)) < ph / 2 + 30);
      if (!hit || i === spots.length - 1) { pill.style.left = px + 'px'; pill.style.top = py + 'px'; break; }
    }
    var panel = $('upanel');
    if (panel) { panel.style.top = '8px'; panel.style[p.x < L.w / 2 ? 'right' : 'left'] = '8px'; }
  }
  function renderCards() {
    baseDirty = true;
    var t = sel, offer = GAME.offer(t);
    if (!offer) { u5.view = 'orbs'; renderU5(); return; }
    var p = towerPoint(t), below = p.y < L.h / 2;
    var title = t.type === 'legend' ? 'Mistrzostwo bramy: wybierz' : t.level === 0 ? 'Wybierz ścieżkę' : t.level === 3 ? 'Mistrzostwo: wybierz' : 'Poziom ' + ['I', 'II', 'III', 'IV'][t.level] + ': wybierz kartę';
    /* karty pod wieżą albo nad nią; gdy wieża stoi pośrodku, w kolumnie po drugiej stronie ekranu, żeby jej nie zasłonić */
    var side = !(p.y + 36 < L.h - 218 || p.y - 36 > 220);
    var cardTop = side ? (L.h - (offer.length * 106 + 62)) / 2 + 26 : below ? L.h - 190 : 40;
    var at = side ? ';left:' + Math.round(p.x < L.w / 2 ? L.w - 260 : 12) + 'px' : '', sideCls = side ? ' side' : '';
    var html = '<div class="ctitle' + sideCls + '" style="top:' + Math.round(cardTop - 26) + 'px' + at + '">' + title + '</div><div class="cards' + sideCls + '" style="top:' + Math.round(cardTop) + 'px' + at + '">';
    offer.forEach(function (c, i) {
      var col = c.path ? DATA.PATHS[c.path].col : '#ffc21f';
      html += '<button class="card" data-pick="' + i + '" style="border-color:' + col + (offer.length === 2 && !side ? ';width:230px' : '') + '"><em>' + (c.kind === 'path' ? 'ścieżka' : c.kind === 'card' ? 'karta' : 'mistrzostwo') + '</em><b style="color:' + col + '">' + c.n + '</b><span>' + c.d + '</span></button>';
    });
    html += '</div><div class="cbtns' + sideCls + '" style="top:' + Math.round(cardTop + (side ? offer.length * 106 : 144)) + 'px' + at + '">';
    if (t.type !== 'legend' && t.level < 3) html += '<button data-u="reroll"' + (GAME.canReroll(t) ? '' : ' disabled') + '>⟳ Przelosuj ' + (S().rerollFree ? '(darmowe)' : '(' + S().rerollCost + ' zł)') + '</button>';
    html += '<button data-u="later">Później</button></div>';
    $('u5').innerHTML = html;
  }
  $('u5').addEventListener('click', function (ev) {
    if (!sel) return;
    var b = ev.target.closest('button');
    if (!b) {
      if (ev.target === $('u5')) { closeU5(); updatePanel(); }          // stuknięcie w rozmyte tło zamyka
      return;
    }
    if (b.disabled) return;
    if (b.hasAttribute('data-pick')) {
      GAME.choose(sel, +b.getAttribute('data-pick'));
      say('upgrade', true);
      persist(); u5.view = 'orbs'; u5.sure = false;
      hint('✓ Ulepszono', 1400); renderU5(); updatePanel();
      return;
    }
    var a = b.getAttribute('data-u');
    if (a !== 'sell') { u5.sure = false; say('tap'); }
    if (a === 'close') closeU5();
    else if (a === 'up') { u5.view = 'cards'; u5.info = false; renderU5(); }
    else if (a === 'later') { u5.view = 'orbs'; renderU5(); }
    else if (a === 'reroll') { if (GAME.reroll(sel)) { persist(); renderU5(); } }
    else if (a === 'mode') { sel.mode = sel.mode === 'strong' ? 'first' : 'strong'; persist(); renderU5(); }
    else if (a === 'info') { u5.info = !u5.info; renderU5(); }
    else if (a === 'sell') {
      if (u5.sure) { GAME.sell(sel); closeU5(); persist(); say('sell', true); }
      else {
        u5.sure = true; renderU5();
        var asked = sel;
        setTimeout(function () { if (sel === asked && u5.sure) { u5.sure = false; renderU5(); } }, 2500);
      }
    }
    updatePanel();
  });

  /* ---------- celowanie D5: stuknięcie = gra celuje sama, przeciągnięcie = ręcznie, przytrzymanie 1 s = opis ---------- */
  function slotDown(ev, i, button) {
    var a = slotAbility(i);
    if (!a) return;
    holdStart(ev, function () { aim = null; sortEnd(); return skillTip(i, button); }, TIP_HOLD, elementAt(button, 31));
    sortStart(ev, i, button);
    if (press && sort) press.swap = true;             // dwie kropki przy łukach: po 0,5 s można zamienić miejscami
    if (!a.aim || !canControl() || !GAME.skillReady(a.id)) return;
    aim = { id: a.id, r: a.aim.r, pointer: ev.pointerId, x: ev.clientX, y: ev.clientY, moved: false, cell: null, inCorner: false, name: a.n };
    try { button.releasePointerCapture(ev.pointerId); } catch (e) { }
    ev.preventDefault();
  }
  /* ---------- zamiana miejsc: przytrzymanie 0,5 s „podnosi” umiejętność, przeciągnięcie na inną zamienia je ----------
     Przeciągnięcie przed upływem 0,5 s to nadal celowanie. Palec trzymany w miejscu 1 s otwiera opis, jak dotąd. */
  var SORT_HOLD = 500, sort = null;
  function sortStart(ev, i, button) {
    sortEnd();
    if (!canControl() || buildType || S().abil.length < 2) return;
    var one = sort = { from: i, pointer: ev.pointerId, x: ev.clientX, y: ev.clientY, armed: false, moved: false, target: -1, button: button };
    one.timer = setTimeout(function () {
      if (sort !== one) return;
      if (!canControl()) { sortEnd(); return; }
      one.armed = true;
      aim = null;                                     // od tej chwili to przestawianie, nie celowanie ani użycie
      ghostUntil = now() + 0.45;
      button.classList.add('lift');
      SFX.buzz('pick');
      hint('Przeciągnij na inną umiejętność, żeby zamienić je miejscami');
    }, SORT_HOLD);
  }
  function sortEnd() {
    if (!sort) return;
    clearTimeout(sort.timer);
    sort.button.classList.remove('lift');
    sort.button.style.transform = '';
    for (var i = 0; i < DATA.ABILITY_SLOTS; i++) { var b = skEl(i); if (b) b.classList.remove('swapto'); }
    sort = null;
  }
  /* inna zajęta kratka paska pod palcem (z zapasem na gruby palec) albo -1 */
  function slotUnder(clientX, clientY) {
    var best = -1, bd = 1e9;
    for (var i = 0; i < DATA.ABILITY_SLOTS; i++) {
      if (i === sort.from || !S().abil[i]) continue;
      var r = skEl(i).getBoundingClientRect(), d = Math.hypot(clientX - (r.left + r.width / 2), clientY - (r.top + r.height / 2));
      if (d < r.width * 0.75 && d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function sortMove(ev) {
    if (!sort || ev.pointerId !== sort.pointer) return;
    var far = Math.hypot(ev.clientX - sort.x, ev.clientY - sort.y) > 10;
    if (!sort.armed) { if (far) sortEnd(); return; }
    if (far && !sort.moved) { sort.moved = true; holdCancel(); $('hint').className = ''; }
    if (!sort.moved) return;
    var a = toStage(sort.x, sort.y), b = toStage(ev.clientX, ev.clientY), z = pcShown ? PCQ : 1;       // przyciski trybu PC mają własne jednostki
    sort.button.style.transform = 'translate(' + ((b.x - a.x) * z).toFixed(1) + 'px,' + ((b.y - a.y - 10) * z).toFixed(1) + 'px) scale(1.15)';     // przycisk idzie za palcem, trochę nad nim
    var under = slotUnder(ev.clientX, ev.clientY);
    if (under !== sort.target) {
      if (sort.target >= 0) skEl(sort.target).classList.remove('swapto');
      sort.target = under;
      if (under >= 0) { skEl(under).classList.add('swapto'); SFX.buzz('corner'); }
    }
  }
  function sortUp(ev) {
    if (!sort || ev.pointerId !== sort.pointer) return;
    if (!sort.armed) { sortEnd(); return; }
    ghostUntil = now() + 0.45;                        // puszczenie po przytrzymaniu nie używa umiejętności
    var from = sort.from, to = sort.moved ? slotUnder(ev.clientX, ev.clientY) : -1;
    sortEnd();
    if (to >= 0 && canControl() && GAME.swapSkills(from, to)) { persist(); say('build', true); $('hint').className = ''; }
    updatePanel();
  }
  function slotClick(i) {
    if (!canControl()) return;
    var a = slotAbility(i);
    if (!a) { hint('Umiejętność dostaniesz za awans Bastionu (★).'); return; }
    if (isAura(a)) { hint(a.n + ': aura, działa cały czas. ' + (PC ? 'Najedź kursorem' : 'Przytrzymaj') + ', żeby zobaczyć opis.'); return; }
    if (a.aim && GAME.skillReady(a.id)) return;                  // celowaną obsługuje puszczenie palca
    if (!GAME.skill(a.id)) hint(a.n + ': ' + whyNot(a));
    updatePanel();
  }
  function whyNot(a) { return S().phase !== 'wave' ? 'działa w czasie fali' : S().castle.cd[a.id] > 0 ? 'odnawia się' : a.price > S().gold ? 'brakuje złota (' + a.price + ' zł)' : 'teraz nie ma na kogo jej użyć'; }
  /* punkt planszy (w kratkach) pod kręgiem: krąg jest nad palcem jak podgląd wieży */
  function aimPoint(clientX, clientY) {
    var p = toStage(clientX, clientY), y = p.y - liftAt(p.y);
    var bx = (p.x - L.bx) / L.k, by = (y - L.by) / L.k;
    return { x: clamp((bx - CW / 2) / CW, -0.4, 15.4), y: clamp((by - TOP - CW / 2) / CW, -0.4, 8.4) };
  }
  function aimMove(ev) {
    if (!aim || ev.pointerId !== aim.pointer) return;
    setFinger(ev);
    if (!aim.moved && Math.hypot(ev.clientX - aim.x, ev.clientY - aim.y) > 10) { aim.moved = true; holdCancel(); setDrawer(false); SFX.buzz('pick'); }
    if (!aim.moved) return;
    var inCorner = overCancel(finger);
    if (inCorner && !aim.inCorner) SFX.buzz('corner');
    aim.inCorner = inCorner;
    aim.cell = inCorner ? null : aimPoint(ev.clientX, ev.clientY);
  }
  function aimUp(ev) {
    if (!aim || ev.pointerId !== aim.pointer) return;
    var d = aim;
    setFinger(ev);
    ghostUntil = now() + 0.45;                                    // po puszczeniu nie ma „kliknięcia” w to, co jest pod palcem
    aim = null;
    if (!canControl()) return;
    if (d.moved) {
      if (overCancel(finger)) { SFX.buzz('cancel'); return; }
      if (!GAME.skill(d.id, aimPoint(ev.clientX, ev.clientY))) hint(d.name + ': ' + whyNot(GAME.ability(d.id)));
    } else {
      var at = GAME.autoAim(d.id);
      if (at && GAME.skill(d.id, at)) aimFlash = { x: at.x, y: at.y, r: d.r, at: now() };
      else hint(d.name + ': ' + whyNot(GAME.ability(d.id)));
    }
    updatePanel();
  }
  function updateAim() {
    if (sort && (modal || !S() || S().result || sel || isOpen())) sortEnd();
    if (aim && (modal || !S() || S().result || S().phase !== 'wave' || sel || isOpen())) aim = null;
    var on = !!(aim && aim.moved);
    stageEl.classList.toggle('aiming', on);
    if (!on) return;
    setText('chip', aim.name + (aim.inCorner ? ' · puść, żeby anulować' : ' · puść, żeby strzelić'));
    var active = cornerAt(finger);
    for (var i = 0; i < 4; i++) { var el = $('cnr' + i); if (el) el.classList.toggle('on', i === active); }
  }

  /* ---------- zapis ---------- */
  function persist() { var s = GAME.save(); if (s) store(SAVE, s); }
  function startWave() {
    if (!S() || S().phase !== 'build' || S().result) return;
    persist();                      // wznowienie w trakcie fali wraca tuż przed nią
    setDrawer(false);
    if (GAME.startWave()) { buildType = null; waveText(S().wave); say('wave', true); updatePanel(); }
  }

  /* ---------- okna ---------- */
  var introT = null;
  function show(html, kind, full) { modal = kind; roll = null; clearPop(); stageEl.classList.toggle('lvopen', kind === 'castle'); stageEl.classList.toggle('ending', /^(end|endstats|unlock)$/.test(kind)); $('box').innerHTML = html; $('ov').className = 'on' + (full ? ' full' : ''); $('ov').scrollTop = 0; updateGlow(); }
  function hide() { modal = null; roll = null; stageEl.classList.remove('lvopen'); stageEl.classList.remove('ending'); $('ov').className = ''; updatePanel(); }
  function pathKey() { return '<span class="legend-key">' + DATA.PATH_IDS.map(function (id) { return '<span style="border-color:' + DATA.PATHS[id].col + '">' + DATA.PATHS[id].n + '</span>'; }).join('') + '</span>'; }

  /* logo studia „mAInIAc dev” (M10): z lewej złącza, z prawej mózg. Złącza i litery AI IA zapalają się jak żarówka
     (klasa .lamp); pod nimi leżą zgaszone „rurki”, widoczne, gdy neon przygasa. */
  function studioLogo() {
    var green = '#8cff3a', off = '#222f17';
    function line(d, col, w) { return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
    function traces(col) {
      return line('M-5-54V50M-5-40H-24L-35-51M-5-19H-40L-52-31H-62M-5 3H-68M-37 3L-49 15H-60M-5 24H-28L-42 38H-55M-5 43H-19L-27 52', col, 3.8) +
        [[-35, -51], [-62, -31], [-68, 3], [-60, 15], [-55, 38], [-27, 52]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="#050508" stroke="' + col + '" stroke-width="3"/>'; }).join('');
    }
    function glow(id, s) {
      return '<filter id="' + id + '" filterUnits="userSpaceOnUse" x="-200" y="-120" width="800" height="440"><feGaussianBlur in="SourceGraphic" stdDeviation="' + s + '" result="b"/><feGaussianBlur in="SourceGraphic" stdDeviation="' + (s * 2.6) + '" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
    }
    function word(rest, ai) {
      return '<text x="200" y="158" font-size="38" text-anchor="middle">' + ['m', 'AI', 'n', 'IA', 'c'].map(function (t, i) { return '<tspan fill="' + (i % 2 ? ai : rest) + '">' + t + '</tspan>'; }).join('') + '</text>';
    }
    var at = ' transform="translate(200 66) scale(.97)"';
    return '<svg viewBox="0 0 400 180" role="img" aria-label="mAInIAc dev"><defs>' + glow('lgm', 3.5) + glow('lgt', 3.1) + '</defs>' +
      '<g' + at + '>' + traces(off) + '</g><g' + at + '><g class="lamp" filter="url(#lgm)">' + traces(green) + '</g></g>' +
      '<g' + at + ' filter="url(#lgm)">' + line('M5-54C20-67 43-59 45-44C63-47 74-28 63-15C79-5 75 18 60 23C67 41 49 55 35 48C31 63 13 62 5 50Z', green, 3.8) +
      line('M45-44C37-33 24-36 23-47M63-15C49-22 36-12 43 0C30-3 20 5 24 17M60 23C50 15 39 19 39 30M35 48C35 36 23 32 13 38M5-19C15-21 21-13 18-5', green, 2.8) + '</g>' +
      word('#ffffff', '#253219') + '<g class="lamp" filter="url(#lgt)">' + word('transparent', green) + '</g>' +
      '<text x="204.5" y="175" font-size="13" letter-spacing="9.1" fill="#8a9a80" text-anchor="middle">dev</text></svg>';
  }
  /* intro: logo → nazwa gry → menu główne; twarde cięcia, stuknięcie przeskakuje */
  var titleImg = new Image();
  titleImg.src = 'logo-a5.webp';       // logo A5 „Płonący bastion”; wczytane zawczasu, żeby było od pierwszej klatki
  var menuImgs = ['logo-nazwa.webp', 'logo-ogien.webp'].map(function (src) { var i = new Image(); i.src = src; return i; });
  function intro(step) {
    clearTimeout(introT);
    if (step === 0) show('<div class="scr logo" data-a="skip">' + studioLogo() + '</div>', 'intro-logo', true);
    else if (step === 1) {
      show('<div class="scr titlescr" data-a="skip"><img src="logo-a5.webp" alt="Ostatni Bastion"></div>', 'intro-title', true);
    } else { mainMenu(); return; }
    introT = setTimeout(function () { intro(step + 1); }, 2000);
  }
  var menuMap = null;
  function drawMenuMap(c) {
    if (!menuMap) menuMap = { road: Roads.cellsOf(Roads.random(function () { return Math.random(); }).nodes), seed: 7 + (Math.random() * 1000 | 0) };
    c.width = 640; c.height = 395;
    var g = c.getContext('2d'); g.scale(0.5, 0.5);
    paintGround(g, DATA.THEMES[0], menuMap.road, menuMap.seed);
  }
  /* tło menu głównego (G17): ta sama łąka z wieżami przy drodze i wrogami na drodze */
  function drawBattle(c) {
    drawMenuMap(c);
    var g = c.getContext('2d'), road = menuMap.road, set = {}, list = [], seed = menuMap.seed;
    function rnd() { seed = (seed * 16807 + 11) % 2147483647; return (seed & 0xffff) / 0x10000; }
    road.forEach(function (p) { set[p[0] + ',' + p[1]] = 1; });
    var kinds = ['archer', 'bombard', 'lookout', 'windmill'], placed = [];
    for (var i = 2; i < road.length - 2 && placed.length < 8; i += 3) {
      var side = [[0, -1], [0, 1], [1, 0], [-1, 0]].filter(function (d) {
        var x = road[i][0] + d[0], y = road[i][1] + d[1];
        return x >= 0 && x < 16 && y >= 0 && y < 9 && !set[x + ',' + y] && !placed.some(function (q) { return Math.abs(q[0] - x) + Math.abs(q[1] - y) < 2; });
      })[0];
      if (!side) continue;
      var tx = road[i][0] + side[0], ty = road[i][1] + side[1];
      placed.push([tx, ty]);
      list.push({ name: 't_crown_' + kinds[placed.length % 4], x: sx(tx), y: sy(ty) + 22 });
    }
    for (var j = 1; j < road.length - 3; j += 2) if (rnd() < 0.6) list.push({ name: 'e_aliens_' + (rnd() * 3 | 0) + '_r_' + (rnd() * 6 | 0), x: sx(road[j][0]) + (rnd() - 0.5) * 30, y: sy(road[j][1]) + FOOT });
    var end = road[road.length - 1];
    for (var c2 = 0; c2 < 16; c2++) for (var r2 = 0; r2 < 9; r2++) {      // drzewa z dala od drogi i zamku
      var far = !road.some(function (z) { return Math.abs(z[0] - c2) <= 1 && Math.abs(z[1] - r2) <= 1; }) && (Math.abs(c2 - end[0] - 2) > 2 || Math.abs(r2 - end[1]) > 2);
      if (far && rnd() < 0.3) list.push({ name: 'd_meadow_' + (rnd() * 6 | 0), x: sx(c2), y: sy(r2) + 22 });
    }
    list.push({ name: 'castle_crown', x: sx(end[0]) + CW * 1.4, y: sy(end[1]) + 52 });
    list.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { sprite(g, o.name, o.x, o.y, o.name === 'castle_crown' ? CASTLE_K : 1); });
  }

  /* ---------- menu główne (G17): S5, a przy zapisanej grze Hardcore S10 „Żar” ---------- */
  var MENU_ICO = {
    play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
    fresh: '<path d="M4 4l10 10M20 4 10 14M6.5 13.5l4 4M17.5 13.5l-4 4M8.5 15.5 4.5 19.5M15.5 15.5l4 4"/>',
    rank: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3.5 4M17 6h3a3 3 0 0 1-3.5 4M12 14v4M8 20h8"/>',
    set: '<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
    who: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 5a3 3 0 0 1 0 6M18 14c2.3.8 3.5 2.8 3.5 6"/>'
  };
  function mico(name) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + MENU_ICO[name] + '</svg>'; }
  function savedData() {
    var text = fetchStore(SAVE), info = savedInfo(text);
    return info ? { info: info, hc: !!(DATA.DIFF[JSON.parse(text).diff] || {}).hc } : null;
  }
  /* żar unoszący się od dołu ekranu albo od dołu pytania */
  function emberHTML(n, x0, w, y0, h, rise) {
    var seed = 5, out = '';
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < n; i++) {
      var z = 3 + (rnd() * 4 | 0), du = 2.4 + rnd() * 2.4;
      out += '<i class="mem" style="left:' + (x0 + rnd() * w | 0) + 'px;top:' + (y0 + rnd() * h | 0) + 'px;width:' + z + 'px;height:' + z + 'px;--dx:' + (rnd() * 100 - 50 | 0) + 'px;--dy:-' + rise + 'px;animation-duration:' + du.toFixed(2) + 's;animation-delay:-' + (rnd() * du).toFixed(2) + 's;background:' + ['#ffd23f', '#ff8a1e', '#ff5a1e'][i % 3] + '"></i>';
    }
    return out;
  }
  function screenBase(kind, inner, hot, corner) {
    tickClock(); saveClock();
    closeU5(); setW2('idle'); buildType = null; drag = null; hover = null; setDrawer(false);
    $('fx').innerHTML = ''; $('hint').className = '';
    show('<canvas id="menubg" class="soft"></canvas><div class="shade mshade"></div><div class="sel915 main">' + inner + '</div>' + (corner || ''), kind, true);
    $('box').className = hot ? 'hot' : '';
    drawBattle($('menubg'));
  }
  /* przełącznik samouczka (szkic P5) obok „Nowa gra”: domyślnie sam przełącznik, po najechaniu ramka z napisem.
     Dotyk nie zna najeżdżania, więc pierwsze stuknięcie tylko pokazuje ramkę (na 3 s), a drugie przełącza.
     Mysz: ramka po najechaniu, kliknięcie od razu przełącza. */
  var PEEK = 3000, peekTimer = null, tutPointer = 'touch';
  function tutButton() { return $('box').querySelector('.tutsw'); }
  function paintTutSwitch(open) {
    var b = tutButton();
    if (!b) return;
    var on = tutNext();
    b.className = 'tutsw' + (on ? ' on' : '') + (open ? ' open' : '');
    b.querySelector('small').textContent = on ? 'w następnej grze' : 'wyłączony';
    b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', 'Samouczek w następnej grze: ' + (on ? 'włączony' : 'wyłączony'));
  }
  function peekTutSwitch() {
    clearTimeout(peekTimer);
    paintTutSwitch(true);
    peekTimer = setTimeout(function () { paintTutSwitch(false); }, PEEK);
  }
  function tutSwitchClick() {
    var b = tutButton();
    if (tutPointer === 'mouse') { toggleTut(); paintTutSwitch(true); return; }
    if (b.classList.contains('open')) toggleTut();
    peekTutSwitch();
  }
  function wireTutSwitch() {
    var b = tutButton();
    clearTimeout(peekTimer);
    paintTutSwitch(false);
    b.addEventListener('pointerdown', function (ev) { tutPointer = ev.pointerType || 'touch'; });
    b.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') { clearTimeout(peekTimer); paintTutSwitch(true); } });
    b.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') { clearTimeout(peekTimer); paintTutSwitch(false); } });
  }
  function mainMenu() {
    var sv = savedData(), hot = !!(sv && sv.hc);
    var html = (hot ? emberHTML(26, 0, 910, 300, 116, 280) : '');
    /* nazwa w stylu logo A5 (szkic N1); przy zapisie Hardcore za nią płomienie */
    if (hot) html += '<img class="mfire" src="logo-ogien.webp" alt="">';
    html += '<img class="mname" src="logo-nazwa.webp" alt="Ostatni Bastion">';
    html += '<button class="mbig mcont" data-a="resume"' + (sv ? '' : ' disabled') + '>' + mico('play') + '<span><b>Kontynuuj</b><small>' + (sv ? sv.info : 'brak zapisu') + '</small></span></button>';
    html += '<button class="mbig mnew" data-a="newgame">' + mico('fresh') + '<span><b>Nowa gra</b></span></button>';
    html += '<button class="tutsw" data-a="tut"><i class="sw"><u>?</u></i><i class="tx"><b>Samouczek</b><small></small></i></button>';
    [['rank', 'Ranking'], ['set', 'Ustawienia'], ['who', 'Autorzy']].forEach(function (m, i) {
      html += '<button class="mrow" data-a="' + m[0] + '" style="top:' + (306 + i * 35) + 'px">' + mico(m[0]) + m[1] + '</button>';
    });
    /* pytanie Q9 „W miejscu”: rozwija się pod „Nowa gra”, gdy jest zapisana gra */
    if (sv) html += '<div class="ask">' + (hot ? emberHTML(16, 0, 430, 80, 34, 120) : '') + '<b>Zastąpić zapisaną grę?</b><small>' + sv.info + '</small><button class="red" data-a="replace">Zastąp</button><button data-a="askno">Anuluj</button></div>';
    /* wyjście tylko w aplikacji: X1, a w menu z żarem X10 */
    screenBase('main', html, hot, bugPill() + '<div class="mbuild">ver. ' + DATA.VERSION + ' - ' + (PC ? 'PC' : 'telefon') + ' - ' + PC_BUILD + '</div>' + (APP ? '<button class="mexit" data-a="exit" aria-label="Wyjście z gry">' + DOOR + '<span>Wyjście</span></button>' : ''));
    wireTutSwitch();
  }
  function askNew(open) {
    var m = $('box').querySelector('.main');
    if (m) m.classList.toggle('asking', open);
  }
  function askOpen() { var m = $('box').querySelector('.main'); return !!(m && m.classList.contains('asking')); }
  function subScreen(kind, title, inner) {
    screenBase(kind, '<div class="stitle">' + title + '</div><i class="mline sline"></i>' + inner + '<button class="mrow back" data-a="tomenu">‹ Wstecz</button>', false);
  }
  function setRow(key, ico, label, top) {
    var on = cfg[key] === true;
    return '<button class="setrow' + (on ? ' on' : '') + '" data-a="' + key + '" style="top:' + top + 'px" aria-pressed="' + on + '"><i>' + ico + '</i>' + label + '<em>' + (on ? 'włączone' : 'wyłączone') + '</em></button>';
  }
  function settingsScreen() {
    /* im więcej wierszy (przeglądarka i wersja testowa mają dodatkowe), tym ciaśniej, żeby zmieściło się „Wstecz” */
    var count = 7 + (APP ? 0 : 1) + (DATA.TEST_BUILD ? 1 : 0), step = count <= 7 ? 37 : count === 8 ? 32.5 : 31.5, next = 96;
    function y() { var v = next; next += step; return v; }
    var nickTop = y();
    var rows = '<label class="setrow nickrow" style="top:' + nickTop + 'px"><i>👤</i>Nick<input id="nick" maxlength="' + NICK_MAX + '" placeholder="Anonim" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + cfg.nick + '"></label>';
    rows += setRow('sound', '🔊', 'Dźwięk', y());
    rows += setRow('vib', '📳', 'Wibracje', y());
    rows += setRow('fx', '💥', 'Wstrząsy i błyski', y());
    rows += setRow('draw', '🎰', 'Losowanie przed grą', y());
    var at = y();
    rows += net() ? setRow('share', '🌍', 'Wysyłaj wyniki do rankingu', at) : '<div class="setrow setnote" style="top:' + at + 'px"><i>🧪</i>Wersja testowa: wyniki zostają ' + DEV_IN + '</div>';
    rows += '<button class="setrow" data-a="help" style="top:' + y() + 'px"><i>❓</i>Jak grać<em>›</em></button>';
    if (!APP) rows += '<button class="setrow" data-a="full" style="top:' + y() + 'px"><i>⛶</i>Pełny ekran<em>›</em></button>';
    if (DATA.TEST_BUILD) rows += setRow('all', '🧪', 'Test: wszystkie Bastiony otwarte', y());
    subScreen('settings', 'Ustawienia', rows);
    $('box').querySelector('.sel915').classList.add('rows' + count);
  }
  /* nick trafia do HTML, więc znaki specjalne odpadają */
  var NICK_MAX = ONLINE.NICK_MAX, cleanNick = ONLINE.cleanNick;
  $('ov').addEventListener('input', function (ev) {
    if (ev.target.id !== 'nick' && ev.target.id !== 'gamenick') return;
    var v = cleanNick(ev.target.value);
    if (v !== ev.target.value) ev.target.value = v;
    if (ev.target.id === 'nick') { cfg.nick = v; store(SET, JSON.stringify(cfg)); }       // Ustawienia i pytanie o zgodę
  });
  $('ov').addEventListener('keydown', function (ev) { if ((ev.target.id === 'nick' || ev.target.id === 'gamenick') && ev.key === 'Enter') ev.target.blur(); });
  function keepGameNick() {
    var inp = $('gamenick');
    if (!inp) return;                   // „Jeszcze raz” po grze: zostaje ostatnio użyty
    cfg.nick = cleanNick(inp.value).trim();
    store(SET, JSON.stringify(cfg));
  }
  function shownNick() { return cfg.nick.trim() || 'Anonim'; }
  function authorsScreen() {
    subScreen('authors', 'Autorzy', '<div class="credits"><b class="studio">m<i>AI</i>n<i>IA</i>c dev</b><b>Claudiusz Sonnet V Wielki</b><span>Grafiki: KayKit, Kay Lousberg (licencja CC0)<br>Wybuchy i dym: Kenney, kenney.nl (licencja CC0)<br>Modele: Quaternius (CC0) i społeczność Meshy (CC0)</span></div>');
  }
  /* Ranking: szkic R6 „Złoto, srebro, brąz” z kapsułą H5 (fala, serce z HP, czas). Lista publiczna z online.js. */
  var HEART = 'M12 21.4C12 21.4 1.8 15.2 1.8 8.4 1.8 5.3 4.2 3 7.2 3 9.2 3 11 4.1 12 5.9 13 4.1 14.8 3 16.8 3 19.8 3 22.2 5.3 22.2 8.4 22.2 15.2 12 21.4 12 21.4Z';
  var HEART_FIRE = '<svg width="0" height="0" style="left:0;top:0"><defs><linearGradient id="hfire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe46a"/><stop offset=".55" stop-color="#ff8a1e"/><stop offset="1" stop-color="#d8330f"/></linearGradient></defs></svg>';
  var rankTab = null, rankSrc = 'all';            // 'all' = wszyscy gracze, 'mine' = ten telefon
  var netState = 'idle', netAt = 0, NET_FRESH = 30000;
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function when(at, day) { var d = new Date(at); return (day ? two(d.getDate()) + '.' + two(d.getMonth() + 1) + ' ' : '') + two(d.getHours()) + ':' + two(d.getMinutes()); }
  /* e.nick pochodzi z sieci albo z Ustawień; oba przeszły przez cleanNick */
  /* strzałki zmiany miejsca (S4 „Podwójne szewrony”): porównanie z listą, którą gracz widział przy poprzednim otwarciu rankingu */
  var SEEN = 'bib-demo2-seen', visitBase = {};
  function readSeen() { try { var v = JSON.parse(fetchStore(SEEN) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function rowKey(e) { return e.key || e.id; }
  /* o ile miejsc awansował (+) albo spadł (−) każdy wiersz; nowy liczy się, jakby wchodził spod ostatniego miejsca */
  function rankMoves(base, list) {
    var out = {};
    if (!Array.isArray(base) || !base.length) return out;       // pierwsze oglądanie: nie ma z czym porównać
    list.forEach(function (e, i) {
      var was = base.indexOf(rowKey(e)), move = (was >= 0 ? was + 1 : base.length < 10 ? base.length + 1 : 11) - (i + 1);
      if (was < 0) move = Math.max(1, move);
      if (move) out[rowKey(e)] = move;
    });
    return out;
  }
  function moveHTML(move, medal, hot) {
    var up = move > 0, size = medal ? 22 : 16, n = Math.abs(move);
    var d = up ? 'M10 1L18 8.5V13L10 6L2 13V8.5ZM10 9L18 16.5V20L10 14L2 20V16.5Z' : 'M10 19L18 11.5V7L10 14L2 7V11.5ZM10 11L18 3.5V0L10 6L2 0V3.5Z';
    /* w Hardcore czerwień ma jeszcze jasny brzeg, żeby nie zlała się z pomarańczowym tłem */
    var edge = hot && !up ? '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="5.2" stroke-linejoin="round"/>' : '';
    return '<span class="rmv ' + (up ? 'up' : 'down') + '" role="img" aria-label="' + (up ? 'awans o ' : 'spadek o ') + n + '"><svg width="' + size + '" height="' + size + '" viewBox="0 0 20 20">' + edge +
      '<path d="' + d + '" fill="' + (up ? '#39ff6a' : '#ff2d46') + '" stroke="#000" stroke-width="' + (edge ? 3 : 3.6) + '" stroke-linejoin="round" paint-order="stroke"/></svg><b>' + n + '</b>' + (hot ? '<i></i><i></i><i></i>' : '') + '</span>';
  }
  function rankRow(e, i, y, nick, me, move) {
    var f = DATA.FACTIONS.filter(function (x) { return x.id === e.castle; })[0], size = i < 3 ? 38 : 22;
    if (!f) return '';
    return '<div class="rrow' + (i < 3 ? ' medal m' + (i + 1) : '') + (me ? ' me' : '') + '" style="top:' + y + 'px">' +
      '<b class="rpl">' + (i + 1) + '</b><canvas width="' + size * 2 + '" height="' + size * 2 + '" data-th="castle_' + f.id + '" role="img" aria-label="' + f.n + '"></canvas>' +
      '<b class="rnick' + (move ? ' moved' : '') + '">' + nick + (me ? '<em class="rty">TY</em>' : '') + '</b>' + (move ? moveHTML(move, i < 3, !!DATA.DIFF[rankTab].hc) : '') + '<b class="rdiff">' + DATA.DIFF[rankTab].n + '</b>' +
      '<span class="rcap"><span>fala ' + (+e.wave) + '</span><span class="rhp' + (e.hp > 0 ? '' : ' zero') + '" aria-label="HP Bastionu ' + (+e.hp) + '"><svg viewBox="0 0 24 24"><path d="' + HEART + '"/></svg><b>' + (+e.hp) + '</b></span><span class="rtime">' + clockText(+e.time) + '</span></span>' +
      '<b class="rpts">' + String(+e.score).replace(/\B(?=(\d{3})+$)/g, ' ') + '</b></div>';
  }
  function paintRank() {
    if (modal !== 'rank') return;
    var all = rankSrc === 'all', pub = all ? ONLINE.cached() : null, mine = ranking(), own = {};
    Object.keys(mine).forEach(function (k) { mine[k].forEach(function (e) { if (e.id) own[e.id] = true; }); });
    var list = (all ? (pub ? pub.lists[rankTab] : []) : mine[rankTab] || []).slice().sort(rankOrder).slice(0, 10), y = 60, html = '';
    var moves = all ? rankMoves(visitBase[rankTab], list) : {};           // strzałki tylko na liście wszystkich graczy
    if (all && list.length) { var seen = readSeen(); seen[rankTab] = list.map(rowKey); store(SEEN, JSON.stringify(seen)); }
    list.forEach(function (e, i) {
      html += rankRow(e, i, y, all ? e.nick : cleanNick(e.nick) || shownNick(), all && !!own[e.id], moves[rowKey(e)]);      // starsze wpisy nie mają nicku
      y += i < 3 ? 49 : 28;
    });
    if (!list.length) {
      var text = !all ? 'Brak wyników na tym poziomie.<br>Dokończ grę, a wynik pojawi się tutaj.'
        : !pub && netState === 'loading' ? 'Pobieram listę…'
          : !pub ? 'Nie udało się pobrać listy.<br>Sprawdź internet albo przełącz na „Mój ' + DEV + '”.'
            : 'Nikt jeszcze nie ma wyniku na tym poziomie.' + (cfg.share === true ? '' : '<br>Wysyłanie swoich wyników włączysz w Ustawieniach.');
      html = '<div class="rempty">' + text + '</div>';
    }
    var waiting = all && netState !== 'loading' ? ONLINE.queue().length : 0;
    $('rstat').textContent = !all ? (net() ? 'zapisane ' + DEV_IN : 'test: tylko ten ' + DEV) : waiting ? 'czeka na wysłanie: ' + waiting : netState === 'loading' ? 'pobieram…'
      : netState === 'fail' ? (pub ? 'brak sieci, z ' + when(pub.at, true) : 'brak połączenia') : pub ? 'stan z ' + when(pub.at, false) : '';
    $('rlist').innerHTML = html;
    Array.prototype.forEach.call($('rlist').querySelectorAll('canvas[data-th]'), function (c) { thumb(c, c.getAttribute('data-th')); });
  }
  /* najpierw wysyła to, co czeka, potem pobiera listę; świeżej nie pobiera drugi raz */
  function refreshRank() {
    if (rankSrc !== 'all' || netState === 'loading' || (netState === 'ok' && Date.now() - netAt < NET_FRESH)) return;
    netState = 'loading';
    paintRank();
    var sent = cfg.share === true ? ONLINE.flush() : Promise.resolve();
    sent.then(ONLINE.load).then(function () { netState = 'ok'; netAt = Date.now(); paintRank(); }, function () { netState = 'fail'; paintRank(); });
  }
  function rankScreen(tab) {
    var ids = Object.keys(DATA.DIFF);
    if (modal !== 'rank') visitBase = readSeen();                          // nowe otwarcie rankingu; zmiana zakładki to to samo otwarcie
    rankTab = DATA.DIFF[tab] ? tab : DATA.DIFF[pick.diff] ? pick.diff : 'normal';
    if (!net()) rankSrc = 'mine';
    var hot = !!DATA.DIFF[rankTab].hc;
    var html = HEART_FIRE + '<button class="rback" data-a="tomenu">‹ Wstecz</button><div class="rtitle">Ranking</div>' +
      (net() ? '<button class="rsrc" data-a="rsrc" aria-label="Zmień listę: wszyscy gracze albo ten ' + DEV + '">' + (rankSrc === 'all' ? (PC ? '🌍 Wszyscy (PC)' : '🌍 Wszyscy') : PC ? '🖥 Mój komputer' : '📱 Mój telefon') + ' ⇄</button>' : '') + '<div class="rsub" id="rstat"></div>';
    ids.forEach(function (k, i) {
      html += '<button class="rtab' + (k === rankTab ? ' on' : '') + (DATA.DIFF[k].hc ? ' rhc' : '') + '" data-rt="' + k + '" aria-pressed="' + (k === rankTab) + '" style="left:' + (430 + i * 119) + 'px">' + (DATA.DIFF[k].hc ? '☠ <b class="fire">' + DATA.DIFF[k].n + '</b>' : DATA.DIFF[k].n) + '</button>';
    });
    screenBase('rank', html + '<div class="rlist" id="rlist"></div>' + (hot ? emberHTML(22, 0, 910, 300, 116, 280) : ''), hot);
    paintRank();
    refreshRank();
  }
  function inMenu() { return /^(main|menu|settings|authors|rank|help)$/.test(modal) || (modal === 'exitask' && exitFrom === 'menu'); }

  /* ---------- zegar Hardcore ---------- */
  /* Do rankingu liczy się prawdziwy czas gry. Nie zatrzymuje go pauza, panel wieży, okno w grze ani zejście aplikacji w tło;
     stoi tylko, gdy gra jest zamknięta (menu główne, wyjście). Leży też obok zapisu, bo zapis powstaje przed falą,
     a czas przerwanej fali nie może przepaść. */
  var CLOCK = 'bib-demo2-clock', wall = Date.now(), clockSaved = 0;
  function tickClock() {
    var t = Date.now(), d = Math.max(0, (t - wall) / 1000), s = S();
    wall = t;
    /* przed pierwszym „Rozumiem” w ostrzeżeniu Hardcore zegar jeszcze nie rusza (decyzja użytkownika) */
    /* i nie liczy kręcenia taśmy przed grą (decyzja użytkownika): po zatrzymaniu liczy jak w każdym oknie */
    if (!s || !s.hc || s.result || inMenu() || /^intro/.test(modal) || !tut.hc || rolling() || POLA.aktywna()) return;
    s.real += d;
    if (s.phase === 'wave') {           // czas bieżącej fali; przy powtórce tej samej fali rośnie dalej
      if (s.wn !== s.wave) { s.wn = s.wave; s.wt = 0; }
      s.wt += d;
    }
    if (t - clockSaved > 1000) saveClock();
  }
  function saveClock() {
    var s = S();
    if (!s || !s.hc || s.result) return;
    clockSaved = Date.now();
    store(CLOCK, JSON.stringify({ seed: s.seed, real: s.real, wn: s.wn, wt: s.wt }));
  }
  function loadClock() {
    var s = S(), c = null;
    try { c = JSON.parse(fetchStore(CLOCK) || 'null'); } catch (e) { }
    if (s.hc && c && c.seed === s.seed && c.real > s.real) { s.real = c.real; s.wn = c.wn || 0; s.wt = c.wt || 0; }
  }

  /* ---------- wyniki w telefonie: osobne top 10 dla każdej trudności ---------- */
  var RANK = 'bib-demo2-rank';
  /* zasady rankingu: od wersji z premiami za łączenie ścieżki z polem (balans się zmienił) wyniki ze starszych zasad nie mają sensu.
     Przy zmianie numeru telefon kasuje swój ranking, kopię listy publicznej i wyniki czekające na wysłanie (numer gracza, nick, zgoda i odblokowania zostają).
     Ten sam numer musi mieć RULES w tools/ranking-apps-script.js. */
  var RULES = 4, RULES_KEY = 'bib-demo2-rules';
  function migrateRules() {
    if (fetchStore(RULES_KEY) === String(RULES)) return;
    store(RANK, null); store(SEEN, null); store('bib-demo2-public', null); ONLINE.clear();
    store(RULES_KEY, String(RULES));
  }
  function ranking() {
    try { var r = JSON.parse(fetchStore(RANK) || '{}'); return r && typeof r === 'object' ? r : {}; } catch (e) { return {}; }
  }
  /* kolejność: najwięcej punktów (decyzja użytkownika), przy remisie dalsza fala, więcej HP zamku i krótszy czas
     (w Hardcore cały czas gry, poza nim sama walka). Tak samo sortuje serwer. */
  function rankOrder(a, b) { return b.score - a.score || b.wave - a.wave || b.hp - a.hp || a.time - b.time; }
  function recordResult(s) {
    var all = ranking(), list = all[s.did] || [];
    var entry = { id: ONLINE.newId(), nick: shownNick(), castle: s.f.id, wave: s.wave, hp: s.hp, time: Math.round(s.hc ? s.real : s.fight), score: s.score, win: s.result === 'win', at: Date.now() };
    list.push(entry);
    all[s.did] = list.sort(rankOrder).slice(0, 10);
    store(RANK, JSON.stringify(all));
    return entry;
  }

  function renameEntry(w, nick) {
    w.entry.nick = nick;
    var all = ranking();
    (all[w.diff] || []).forEach(function (e) { if (e.id === w.entry.id) e.nick = nick; });
    store(RANK, JSON.stringify(all));
  }

  /* ---------- publiczny ranking: zgoda i wysyłka ---------- */
  var consentWait = null;
  function sendResult(w) {
    var e = w.entry;
    var rec = { game: 'ostatni-bastion-demo', rules: RULES, player: ONLINE.playerId(), id: e.id, nick: e.nick, diff: w.diff, castle: e.castle, wave: e.wave, hp: e.hp, time: e.time, score: e.score };
    if (PC) rec.pc = true;                     // wynik z komputera trafia na osobną listę
    ONLINE.add(rec);
    netAt = 0;                          // przy następnym otwarciu rankingu pobierz listę od nowa
    ONLINE.flush();
  }
  /* pytanie przed pierwszym wysłaniem; potem decyduje przełącznik w Ustawieniach */
  function consentScreen() {
    plain('<h1>Publiczny ranking</h1><p style="font-size:14px;color:#fff">Czy Twoje wyniki mają być widoczne dla wszystkich graczy?<br>Po każdej skończonej grze wyślemy: <b>nick, trudność, Bastion, falę, HP Bastionu, czas i punkty</b> (z losowym numerem wpisu i losowym numerem gracza, dzięki któremu na liście zostaje tylko Twój najlepszy wynik).</p>' +
      '<p>Lista działa na serwerach Google. Decyzję zmienisz w Ustawieniach.</p>' +
      '<label class="asknick">Nick <input id="nick" maxlength="' + NICK_MAX + '" placeholder="Anonim" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + cfg.nick + '"></label>' +
      '<div class="btns"><button data-a="share-no">Nie wysyłaj</button><button class="main" data-a="share-yes">Wysyłaj</button></div>', 'consent');
  }
  function consentAnswer(yes) {
    var w = consentWait;
    consentWait = null;
    cfg.share = yes; cfg.shareV = 2;
    store(SET, JSON.stringify(cfg));
    if (!w) { mainMenu(); return; }
    renameEntry(w, shownNick());        // w pytaniu można było jeszcze poprawić nick
    if (yes) sendResult(w); else ONLINE.clear();
    w.list = (ranking()[w.diff] || []).slice();
    openResult(w);
  }

  /* wybór zamku (szkic E3): 8 kafelków po lewej, po prawej szczegóły wybranego; w Hardcore dochodzi żar */
  var UNLOCK = 'bib-demo2-unlock';
  function unlockState() {
    try { var u = JSON.parse(fetchStore(UNLOCK) || 'null'); if (u && typeof u === 'object') return { total: +u.total || 0, open: u.open || {} }; } catch (e) { }
    return { total: 0, open: {} };
  }
  /* w wersji testowej można w Ustawieniach otworzyć wszystko, żeby sprawdzać zamki, które są nagrodami */
  function locked(fid) { return !(DATA.TEST_BUILD && cfg.all) && GAME.castleLocked(unlockState(), fid); }
  function ready(fid) { return !!(DATA.ABILITIES[fid] || []).length && !locked(fid); }
  function castleById(id) { return DATA.FACTIONS.filter(function (x) { return x.id === id; })[0]; }
  function hardNames() { return DATA.UNLOCK.single.diffs.map(function (d) { return d === 'hard' ? 'Trudnym' : DATA.DIFF[d].n; }).join(' lub '); }
  function lockNote(fid) {
    var U = DATA.UNLOCK, p = unlockState(), step = U.total.filter(function (q) { return q.castle === fid; })[0];
    if (step) return '🔒 Za <b>' + fmt(step.at) + '</b> pkt łącznie · masz ' + fmt(p.total);
    return '🔒 Za <b>' + fmt(U.single.at) + '</b> pkt w jednej grze: Trudny lub Hardcore';
  }
  function chips(cls, list) { return '<div class="' + cls + '">' + list.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>'; }
  function detailHTML() {
    var f = DATA.FACTIONS.filter(function (x) { return x.id === pick.faction; })[0];
    if (!f) return '<p class="fdempty">Wybierz Bastion po lewej,<br>żeby zobaczyć jego wieże, bramę i umiejętności.</p>';
    return '<canvas class="fdpic" width="540" height="500" data-th="castle_' + f.id + '" role="img" aria-label="' + f.n + '"></canvas><div class="fdtxt">' +
      '<h2 style="color:' + f.col + '">' + f.n + '</h2><p class="fdtrait">' + f.trait + '</p>' +
      '<em>Wieże</em>' + chips('fdtw', f.tw.map(function (t) { return f.tn[t]; })) +
      '<em>Brama (od fali 15)</em>' + chips('fdgate', ['★ ' + f.leg.n]) +
      '<em>Umiejętności Bastionu: zdobywasz ' + DATA.ABILITY_SLOTS + ' z 5</em>' + (DATA.ABILITIES[f.id] ? '<div class="fdsk">' + DATA.ABILITIES[f.id].map(function (a) { return '<span>' + neon(typeCol(a), a.ico) + '<b' + (/[^ ]{13}/.test(a.n) ? ' class="long"' : '') + '>' + a.n + '</b></span>'; }).join('') + '</div>'
        : '') + (locked(f.id) ? '<p class="fdlock">' + lockNote(f.id) + '</p>' : '') +
      '<p class="hpl">🔥 start: 1 / ' + (20 + (f.hp || 0)) + ' HP</p></div>';
  }
  function paintDetail() {
    var d = $('fdetail');
    if (!d) return;
    d.innerHTML = detailHTML();
    d.classList.toggle('haslock', !!(pick.faction && locked(pick.faction)));
    Array.prototype.forEach.call(d.querySelectorAll('canvas[data-th]'), function (c) { thumb(c, c.getAttribute('data-th')); });
  }
  function menuScreen() {
    closeU5(); setW2('idle'); buildType = null; drag = null; hover = null; setDrawer(false);
    $('fx').innerHTML = ''; $('hint').className = '';
    var hc = pick.diff === 'hardcore';
    var html = '<canvas id="menubg"></canvas><div class="shade"></div><div class="sel915"><h1>Wybierz Bastion</h1>';
    DATA.FACTIONS.forEach(function (f, i) {
      html += '<button class="fc' + (pick.faction === f.id ? ' on' : '') + (locked(f.id) ? ' soon locked' : '') + '" data-f="' + f.id + '" aria-label="' + f.n + (locked(f.id) ? ' (zablokowany)' : '') + '" style="left:' + (14 + (i % 2) * 122) + 'px;top:' + (52 + (i >> 1) * 74) + 'px"><canvas width="196" height="120" data-th="castle_' + f.id + '"></canvas><i style="background:' + f.col + '"></i>' + (locked(f.id) ? '<small>🔒</small>' : '') + '</button>';
    });
    html += '<div id="fdetail"></div>';
    var xs = [[14, 78], [98, 94], [198, 74], [278, 112]];
    Object.keys(DATA.DIFF).forEach(function (k, i) { html += '<button class="df' + (pick.diff === k ? ' on' : '') + '" data-d="' + k + '" style="left:' + xs[i][0] + 'px;width:' + xs[i][1] + 'px">' + (k === 'hardcore' ? '☠ <b class="fire">' + DATA.DIFF[k].n + '</b>' : DATA.DIFF[k].n) + '</button>'; });
    /* nick na tę grę; zapamiętuje się dopiero po „Graj”, więc „Wstecz” nie zmienia ostatnio użytego */
    html += '<label class="selnick">Nick <input id="gamenick" maxlength="' + NICK_MAX + '" placeholder="Anonim" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" value="' + cfg.nick + '"></label>';
    html += '<button class="play" data-a="new" style="left:400px;width:300px"' + (pick.faction && ready(pick.faction) ? '' : ' disabled') + '>▶ Graj</button>';
    html += '<button class="df" data-a="tomenu" style="left:712px;width:189px">‹ Wstecz</button></div>';
    show(html, 'menu', true);
    $('box').className = (pick.faction ? 'picked ' : '') + (hc ? 'ishc' : '');
    drawMenuMap($('menubg'));
    Array.prototype.forEach.call($('box').querySelectorAll('.fc canvas[data-th]'), function (c) { thumb(c, c.getAttribute('data-th')); });
    paintDetail();
  }
  /* krótki opis zapisu na przycisku „Kontynuuj”; null, gdy zapisu nie da się odczytać */
  function savedInfo(text) {
    try {
      var d = JSON.parse(text);
      if (!d || d.v !== 3) return null;
      var f = DATA.FACTIONS.filter(function (x) { return x.id === d.faction; })[0];
      return 'przed falą ' + (d.wave + 1) + ' · ' + DATA.DIFF[d.diff].n + (f ? ' · ' + f.short : '');
    } catch (e) { return null; }
  }
  function pickMenu() {
    var box = $('box');
    box.className = (pick.faction ? 'picked ' : '') + (pick.diff === 'hardcore' ? 'ishc' : '');
    Array.prototype.forEach.call(box.querySelectorAll('[data-f]'), function (b) { b.classList.toggle('on', b.getAttribute('data-f') === pick.faction); });
    Array.prototype.forEach.call(box.querySelectorAll('[data-d]'), function (b) { b.classList.toggle('on', b.getAttribute('data-d') === pick.diff); });
    box.querySelector('[data-a="new"]').disabled = !(pick.faction && ready(pick.faction));
    paintDetail();
    updateGlow();
  }
  /* Okna nad grą; wszystko związane z Hardcore ma ogniste nagłówki (klasa hot). */
  function plain(html, kind) {
    var sv = savedData(), hot = kind === 'exitask' && exitFrom === 'menu' ? !!(sv && sv.hc) : kind !== 'help' && !!(S() && S().hc);
    $('box').className = hot ? 'hot' : '';
    show(html, kind);
  }
  function helpScreen() {
    var pc = PC;
    plain('<h1>Jak grać</h1><p style="text-align:left">' + (pc
      ? '• <b>Budowa:</b> przeciągnij wieżę z okrągłych przycisków po prawej na planszę. Możesz też ją kliknąć albo wcisnąć klawisz 1–5, a potem kliknąć pole. Anulujesz prawym przyciskiem myszy, klawiszem Esc albo puszczając wieżę obok planszy.<br>' +
      '• <b>Przestawianie:</b> między falami przeciągnij wieżę na inne pole. Za darmo.<br>• <b>Fala:</b> duży okrągły przycisk w prawym dolnym rogu albo Spacja uruchamia falę. W czasie fali ten sam przycisk i Spacja zatrzymują grę i ją wznawiają. Prędkość ×1, ×2, ×3 zmienisz przyciskami nad nim albo klawiszem Tab. Gra pamięta wybraną prędkość na następne gry. Przycisk ☰ w lewym dolnym rogu prowadzi do menu głównego.<br>' +
      '• <b>Klawisze:</b> 1–5 wieże, Q, W, E umiejętności, Spacja fala i pauza, Tab prędkość, U ulepszenia i S sprzedaż wieży pod kursorem, F pełny ekran. Esc anuluje, a gdy nie ma czego anulować, zatrzymuje grę.<br>' +
      '• <b>Awans Bastionu:</b> gdy czeka nagroda, nad Bastionem pojawia się gwiazdka (★). Kliknij ją, żeby wybrać kartę.<br>'
      : '• <b>Budowa:</b> stuknij „Wieże”, potem przeciągnij wieżę z paska na planszę (można też stuknąć wieżę, a potem pole). Na czas stawiania przyciski znikają, żeby nie zasłaniały pól; żeby anulować, puść palec w którymkolwiek rogu ekranu (w trybie „stuknij wieżę, potem pole” wystarczy stuknąć w róg).<br>' +
      '• <b>Przestawianie:</b> między falami przeciągnij wieżę na inne pole. Za darmo.<br>• <b>Przycisk fali:</b> krótkie stuknięcie uruchamia falę. Przytrzymanie przez 0,8 s zatrzymuje grę i pokazuje prędkość i menu. Gra pamięta wybraną prędkość na następne gry.<br>' +
      (APP ? '• <b>„Wstecz” w telefonie:</b> tylko zatrzymuje grę. Wznawiasz przyciskiem fali, do menu wchodzisz kółkiem „Menu”.<br>• <b>Wyjście:</b> grę zamyka czerwony przycisk w menu głównym albo w menu przycisku fali.<br>' : '')) +
      '• <b>Punkty:</b> za pokonanych wrogów z fali i bossów (przywołani przez bossa i powstali z rozpadu nie liczą się). Po każdej odpartej fali dostajesz ' + DATA.SCORE.hp + ' pkt za każde HP Bastionu i ' + DATA.SCORE.time + ' pkt za każdą sekundę przed limitem fali. Limit to czas, w którym wyjdą wszyscy wrogowie i można by przejść całą drogę wolnym marszem. W Hardcore do czasu fali liczą się też pauzy.<br>' +
      '• <b>Punkty za złoto:</b> po każdej odpartej fali dostajesz ' + Math.round(100 * DATA.SCORE.gold.rate) + '% złota, które masz po nagrodzie za falę (najwyżej ' + DATA.SCORE.gold.max + ' pkt za falę), a w Hardcore ' + Math.round(100 * DATA.SCORE.goldHc.rate) + '% bez limitu. Złoto zostaje u Ciebie. Nie liczy się złoto ze sprzedaży wież od końca poprzedniej fali.<br>' +
      '• <b>Limit:</b> miejsc przybywa z falami (3, 4, 5, 6, 7), od fali 15 dochodzi miejsce na bramę. Najwyżej 3 wieże jednego rodzaju.<br>' +
      '• <b>Brama:</b> staje na prostej drodze i zajmuje po jednym polu z obu stron. Atakuje pod łukiem i po 2 kratki drogi przed i za nim.<br>' +
      '• <b>Umiejętności:</b> Bastion zaczyna bez nich. Za awans (★) wybierasz jedną z 3 kart; możesz mieć najwyżej ' + DATA.ABILITY_SLOTS + ' umiejętności. Aura (∞) działa cały czas, pozostałe włączasz w czasie fali' + (pc ? ' kliknięciem albo klawiszem Q, W, E. Przy umiejętności 🎯 kliknięcie każe grze celować samej, klawisz celuje tam, gdzie stoi kursor, a przeciągnięcie na planszę tam, gdzie ją puścisz; puszczenie obok planszy anuluje.' : '. Przy umiejętności 🎯 stuknij, żeby gra celowała sama, albo od razu przeciągnij ją na planszę; puszczenie w rogu ekranu anuluje.') + ' Miejsca umiejętności zamienisz także w trakcie fali: przytrzymaj jedną przez 0,5 s i przeciągnij na drugą. Karty możesz odświeżyć: ' + DATA.CARD_REROLL.free + ' razy za darmo w grze (w Hardcore ' + DATA.CARD_REROLL.hcFree + '), potem za ' + DATA.CARD_REROLL.cost + ' zł i każde następne o ' + DATA.CARD_REROLL.step + ' zł drożej.<br>' +
      (pc ? '• <b>Opisy:</b> zatrzymaj kursor na wieży, bramie, Bastionie albo umiejętności (na planszy lub na przycisku). Po chwili pokaże się opis; gra idzie wtedy dalej, a opis znika, gdy zjedziesz kursorem.<br>' +
      '• <b>Pola specjalne:</b> najedź kursorem na pole, żeby zobaczyć, co daje. Gdy trzymasz budowlę nad polem, widać, jak zmienią się jej liczby.<br>'
        : '• <b>Opisy:</b> przytrzymaj wieżę, bramę (na pasku albo na planszy) lub Bastion przez 0,7 s, a umiejętność przez 1 s; wokół palca ładują się wtedy zielone łuki. Opis zamykasz stuknięciem; gra wtedy stoi, a w Hardcore toczy się dalej.<br>' +
      '• <b>Pola specjalne:</b> stuknij pole, żeby zobaczyć, co daje. Gdy trzymasz budowlę nad polem, widać, jak zmienią się jej liczby.<br>') +
      '• <b>Samouczek:</b> przełącznik obok „Nowa gra” w menu głównym włącza go na następną grę. W Hardcore go nie ma.<br>' +
      '• <b>Zgłoś błąd:</b> przycisk po prawej u góry w menu głównym, ' + (pc ? 'w czasie pauzy' : 'w menu przycisku fali') + ' i po grze. Wyślemy opis (co najmniej ' + BUG_WORDS + ' słowa), wersję gry, rozmiar ekranu i dane o ' + (pc ? 'przeglądarce' : 'telefonie') + ', a z gry także Bastion, trudność, falę, wieże, umiejętności i numer mapy. Bez nicku i zrzutu ekranu. Bez internetu zgłoszenie poczeka ' + DEV_IN + '.<br>' +
      '• <b>Ulepszenia:</b> ' + (pc ? 'kliknij wieżę albo najedź na nią i wciśnij U' : 'stuknij wieżę') + '. Pierwszy wybór wyznacza ścieżkę. Kolor obramówki to ścieżka: cienka to poziom I, gruba II–III, z poświatą IV.<br>' +
      pathKey() + '• <b>Reakcje:</b> Mróz + Stal (+25% Stali w spowolnionych), Ogień + Trucizna (wybuch), Mróz + Piorun (dodatkowy przeskok). Ogień zdejmuje spowolnienie.<br>' +
      '• <b>Ranking:</b> o miejscu decydują punkty, przy remisie fala, HP Bastionu i czas. ' + (pc ? 'Lista „Wszyscy (PC)” zbiera tylko gry z komputerów; każdy gracz (ta przeglądarka i ten sam nick) ma na niej jeden, najlepszy wynik.' : 'Na liście „Wszyscy” każdy gracz (ten telefon i ten sam nick) ma jeden, najlepszy wynik.') + ' Strzałki przy nicku pokazują zmiany od Twojego ostatniego otwarcia rankingu. Lista wymaga internetu, a swoje wyniki wysyłasz tylko za zgodą; zmienisz to w Ustawieniach. „Mój ' + DEV + '” pokazuje Twoje gry i działa bez internetu.<br>' +
      '• <b>Nowe Bastiony:</b> cztery trzeba odblokować punktami. Licznik zbiera punkty ze wszystkich skończonych gier (także przegranych) pomnożone za poziom: Łatwy ×0,5, Normalny ×1, Trudny ×2, Hardcore ×3. Trzy Bastiony wpadają po kolei za sumę, a czwarty za ' + fmt(DATA.UNLOCK.single.at) + ' punktów w jednej grze na Trudnym lub Hardcore. Ranking liczy punkty bez mnożnika.<br>' +
      '• <b>Sąsiedztwo:</b> każda inna ścieżka obok to +8% obrażeń (do +24%).<br>' +
      '• <b>Hardcore:</b> Bastion zaczyna z 1 HP i płonie, dopóki ma 30% HP lub mniej. Wrogowie są mocniejsi, bossowie mają losową odporność, a pokonany boss daje +2 HP (Królewskiej Koronie i Twierdzy-Kuźni +3). Do rankingu liczy się cały czas gry, także pauza; zegar stoi tylko w menu głównym, po wyjściu z gry i gdy przed grą kręci się taśma losowania.</p>' + pathKey() +
      '<div class="btns"><button class="main" data-a="set">Wróć</button></div>', 'help');
  }
  /* ---------- okno losowania przed grą (wybór użytkownika 2026-11-29: szkic 1 „Przygaszony neon”) ----------
     Po lewej nieruchome okno z Bastionem gracza, po prawej pionowa taśma: frakcja wrogów ze swoją mapą, między nimi „VS”.
     Przeciwnik jest już wylosowany (S.ef); taśma tylko się na nim zatrzymuje. Na jego miniaturze jest prawdziwa mapa tej
     gry, na pozostałych przykładowe drogi. Taśmę przesuwa pętla gry (rollStep), a stuknięcie kończy ją od razu.
     Przełącznik „Losowanie przed grą” (cfg.draw): wyłączony = od razu wynik. */
  var REEL_W = 385, REEL_H = 238, CARD_H = 178, CARD_STEP = 184, CARD_MID = (REEL_H - CARD_H) / 2, ROLL_TIME = 3.6, COUNT_STEP = 0.4, COUNT_FROM = 3;
  var roll = null;
  function lcg(seed) { var v = (Math.abs(seed | 0) % 2147483646) + 1; return function () { v = (v * 16807) % 2147483647; return (v - 1) / 2147483646; }; }
  function sampleMap(seed) {
    var rnd = lcg(seed), nodes = Roads.random(rnd).nodes, cells = Roads.cellsOf(nodes), castle = Roads.castleOf(nodes), taken = {}, near = [], fields = {};
    cells.concat(castle).forEach(function (p) { taken[p[0] + ',' + p[1]] = 1; });
    for (var c = 0; c < 16; c++) for (var r = 1; r < 8; r++) if (!taken[c + ',' + r] && cells.some(function (p) { return Math.abs(p[0] - c) <= 1 && Math.abs(p[1] - r) <= 1; })) near.push(c + ',' + r);
    ['hill', 'hill', 'hill', 'power', 'power', 'gold', 'rock', 'rock'].forEach(function (k) { if (near.length) fields[near.splice(rnd() * near.length | 0, 1)[0]] = k; });
    return { cells: cells, castle: castle, fields: fields };
  }
  /* miniatura: mapa frakcji, postacie (zwykły i ostatni boss), nazwy */
  function reelCard(i) {
    if (roll.cards[i]) return roll.cards[i];
    var s = S(), f = DATA.ENEMY_FACTIONS[i], th = DATA.THEMES.filter(function (t) { return t.id === f.map; })[0], q = roll.res;
    var map = f.id === s.ef.id ? { cells: s.road.cells, castle: s.road.castle, fields: s.fields } : sampleMap(s.seed + 31 * (i + 1));
    if (f.id === s.ef.id && window.MAPY2) MAPY2.pin(th.id);
    var el = document.createElement('canvas'); el.width = Math.round(REEL_W * q); el.height = Math.round(CARD_H * q);
    var g = el.getContext('2d'), k = REEL_W / W, dy = (CARD_H - 9 * CW * k) / 2;
    g.setTransform(q * k, 0, 0, q * k, 0, q * (dy - TOP * k));
    paintGround(g, th, map.cells, s.seed + i, { x0: 0, y0: TOP, x1: W, y1: TOP + 9 * CW }, false, f.id !== s.ef.id);
    Object.keys(map.fields).forEach(function (key) {
      var a = key.split(','), cx = sx(+a[0]), cy = sy(+a[1]), kind = map.fields[key];
      if (isObstacle(kind)) sprite(g, th.obst.spr, cx, cy + OBST_DROP, OBST_K); else POLA.podstawka(g, th.id, kind, cx, cy, 1);
    });
    var cc = map.castle;
    castleSprite(g, s.f.id, (sx(cc[0][0]) + sx(cc[1][0])) / 2, (sy(cc[0][1]) + sy(cc[2][1])) / 2 + 46, th.dark);
    g.setTransform(q, 0, 0, q, 0, 0);
    if (th.dark) { g.fillStyle = 'rgba(10,18,52,.16)'; g.fillRect(0, 0, REEL_W, CARD_H); }
    var side = g.createLinearGradient(0, 0, REEL_W, 0); side.addColorStop(0.45, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,.6)');
    g.fillStyle = side; g.fillRect(0, 0, REEL_W, CARD_H);
    var low = g.createLinearGradient(0, 0, 0, CARD_H); low.addColorStop(0.52, 'rgba(0,0,0,0)'); low.addColorStop(1, 'rgba(0,0,0,.85)');
    g.fillStyle = low; g.fillRect(0, 0, REEL_W, CARD_H);
    g.shadowColor = '#000'; g.shadowBlur = 5 * q; g.shadowOffsetY = 3 * q;
    [[0, 0.9, 236, null, 36], [8, 0.82, null, 10, 34]].forEach(function (p) {
      var a = ASSETS.s['p_' + f.id + '_' + p[0]];
      if (!a) return;
      var w = a[3] * p[1], h = a[4] * p[1], x = p[2] !== null ? p[2] : REEL_W - p[3] - w;
      g.drawImage(pageImg(a[0]), a[1], a[2], a[3], a[4], x, CARD_H - p[4] - h, w, h);
    });
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.shadowBlur = 4 * q; g.shadowOffsetY = 2 * q;
    g.font = '900 20px system-ui'; g.fillStyle = '#fff'; g.fillText(f.n, 12, CARD_H - 25);
    g.font = '700 12px system-ui'; g.fillStyle = '#ffe9a8'; g.fillText(th.n, 12, CARD_H - 9);
    roll.cards[i] = el;
    return el;
  }
  function drawReel(speed) {
    var el = $('reel');
    if (!el) return;
    var g = el.getContext('2d'), q = roll.res, n = roll.order.length, hc = S().hc;
    g.setTransform(q, 0, 0, q, 0, 0);
    g.fillStyle = '#05070a'; g.fillRect(0, 0, REEL_W, REEL_H);
    for (var k = Math.floor(roll.pos) - 1; k <= Math.floor(roll.pos) + 2; k++) {
      var card = reelCard(roll.order[((k % n) + n) % n]), y = CARD_MID + (k - roll.pos) * CARD_STEP, smear = Math.min(26, speed * 1.1);
      g.drawImage(card, 0, y, REEL_W, CARD_H);
      if (smear > 4) { g.globalAlpha = 0.34; g.drawImage(card, 0, y - smear, REEL_W, CARD_H); g.drawImage(card, 0, y + smear, REEL_W, CARD_H); g.globalAlpha = 1; }
    }
    var shade = g.createLinearGradient(0, 0, 0, REEL_H);
    [[0, 0.87], [CARD_MID / REEL_H, 0.42], [(CARD_MID + 2) / REEL_H, 0], [1 - (CARD_MID + 2) / REEL_H, 0], [1 - CARD_MID / REEL_H, 0.42], [1, 0.87]].forEach(function (p) { shade.addColorStop(p[0], 'rgba(0,0,0,' + p[1] + ')'); });
    g.fillStyle = shade; g.fillRect(0, 0, REEL_W, REEL_H);
    g.save();
    g.shadowColor = hc ? '#ff6a00' : '#e8d25a'; g.shadowBlur = 8 * q; g.fillStyle = hc ? '#ffb02e' : '#fff3b8';
    g.fillRect(0, CARD_MID - 3, REEL_W, 3); g.fillRect(0, CARD_MID + CARD_H, REEL_W, 3);
    g.restore();
  }
  function rolling() { return !!(roll && !roll.done); }
  function rollEnd() {
    if (!roll) return;
    var s = S(), el = $('box').querySelector('.rscr');
    roll.pos = roll.to; roll.done = true;
    var cn = $('box').querySelector('.rcount');
    if (cn) cn.parentNode.removeChild(cn);
    drawReel(0);
    if (!el) return;
    el.querySelector('.rinfo b').textContent = s.ef.n + ' · ' + s.theme.n;
    el.querySelector('.rinfo span').textContent = s.ef.d;
    $('reel').setAttribute('aria-label', 'Przeciwnik: ' + s.ef.n + ', mapa: ' + s.theme.n);
    el.classList.remove('spin'); el.classList.add('done');
  }
  function rollStep(dt) {
    if (!rolling() || modal !== 'start') return;
    if (roll.prep < roll.order.length) {          // karty budują się małymi porcjami przed startem taśmy (na telefonie jedna karta to kilkadziesiąt ms)
      var t0 = performance.now();
      do { reelCard(roll.prep++); } while (roll.prep < roll.order.length && performance.now() - t0 < 8);
      return;
    }
    dt = Math.min(dt, 0.05);
    if (roll.wait > 0) {                           // odliczanie 3, 2, 1 przed ruszeniem taśmy (0,4 s na cyfrę): zamiast pustej chwili, w której nic się nie dzieje
      roll.wait -= dt;
      var num = Math.max(1, Math.ceil(roll.wait / COUNT_STEP)), cn = $('box').querySelector('.rcount');
      if (cn && cn.getAttribute('data-n') !== '' + num) { cn.setAttribute('data-n', '' + num); cn.innerHTML = '<b>' + num + '</b>'; }
      if (roll.wait > 0) return;
      if (cn) cn.innerHTML = '';
    }
    var before = roll.pos;
    roll.t += dt;
    var u = Math.min(1, roll.t / ROLL_TIME);
    roll.pos = roll.from + (roll.to - roll.from) * (1 - Math.pow(1 - u, 3.4));
    if (u >= 1) rollEnd(); else drawReel(dt > 0 ? (roll.pos - before) / dt : 0);
  }
  function startInfo() {
    POLA.pomin(); fallEnd();                    // meteory poprzedniej gry nie mogą przejść do nowej (blokowałyby zegar Hardcore)
    var s = S(), n = DATA.ENEMY_FACTIONS.length, mine = 0, i;
    DATA.ENEMY_FACTIONS.forEach(function (f, j) { if (f.id === s.ef.id) mine = j; });
    var order = [];
    for (i = 0; i < n; i++) order.push((i * 7 + s.seed % n) % n);          // 7 i liczba frakcji nie mają wspólnego dzielnika, więc każda jest raz
    var at = order.indexOf(mine), from = at + 1 + (s.seed % (n - 1)), to = from + 2 * n + (((at - from) % n) + n) % n;
    var spin = cfg.draw !== false;
    show('<div class="rbg"></div><div class="rscr' + (s.hc ? ' hc' : '') + (spin ? ' spin' : '') + '">' + (s.hc ? emberHTML(30, 0, 905, 300, 110, 330) : '') +
      '<div class="rttl' + (s.hc ? ' fire' : '') + '">Kto zaatakuje?</div>' +
      '<div class="rwin rme"><canvas id="rcastle" width="368" height="368"></canvas><div class="rplate"><small>Twój Bastion</small><b>' + s.f.n + '</b></div></div>' +
      '<div class="rvs"><span>VS</span></div><div class="rwin rfoe"><canvas id="reel" role="img" aria-label="Trwa losowanie przeciwnika"></canvas>' + (spin ? '<div class="rcount" aria-hidden="true"></div>' : '') + '</div>' +
      '<div class="rinfo"><b></b><span></span></div>' + (s.hc ? '<div class="rhc">Hardcore: Bastion zaczyna z 1 HP i płonie.</div>' : '') +
      '<button class="rgo" data-a="close">Do boju</button></div>', 'start', true);
    $('box').className = s.hc ? 'hot' : '';
    var res = clamp(L.s * (window.devicePixelRatio || 1), 1, 2), reel = $('reel');
    reel.width = Math.round(REEL_W * res); reel.height = Math.round(REEL_H * res);
    roll = { order: order, from: from, to: to, pos: from, t: 0, done: false, res: res, cards: {}, prep: spin ? 0 : n, wait: spin ? COUNT_FROM * COUNT_STEP : 0 };
    if (window.MAPY2 && MAPY2.has(s.theme.id)) MAPY2.want(s.theme.id, mapReady);          // kafle mapy przeciwnika wczytują się od razu
    thumb($('rcastle'), 'castle_' + s.f.id);
    if (spin) drawReel(0); else rollEnd();
  }
  /* ---------- awans zamku: układ A6, ramki R1 „Neon” ---------- */
  function cardInfo(c) {
    if (c.kind === 'abil') {
      var a = GAME.ability(c.id);
      return { col: typeCol(a), ico: a.ico, lab: DATA.SKILL_TYPES[a.type].n, foot: isAura(a) ? '∞ działa cały czas' : (a.aim ? '🎯 celowana' : 'przycisk') + (a.price ? ' · ' + a.price + ' zł' : '') + ' · odnowienie ' + secs(Math.round(GAME.skillCd(a.id) * 10) / 10) };
    }
    var q = DATA.CASTLE_CARDS.filter(function (x) { return x.id === c.id; })[0];
    return { col: CARD_COL, ico: q.ico, lab: 'Bastion', foot: { heal: 'od razu', wall: 'od razu', gold: 'od razu', pt: 'od razu' }[c.id] || 'na stałe' };
  }
  function ownedHTML() {
    var out = '';
    for (var i = 0; i < DATA.ABILITY_SLOTS; i++) {
      var a = slotAbility(i);
      out += a ? '<i class="lvslot full">' + neon(typeCol(a), a.ico) + badgeOf(a) + '</i>' : '<i class="lvslot"></i>';
    }
    return out;
  }
  function castleScreen() {
    var o = GAME.castleOffer(), s = S();
    if (!o) return;
    var can = GAME.canCastleReroll(), free = s.cardFree;
    var label = free > 0 ? '⟳ Odśwież · ' + free + ' darmowe' : '⟳ Odśwież · ' + s.cardCost + ' zł' + (can ? '' : ' (masz ' + Math.floor(s.gold) + ')');
    var html = '<h1>Awans Bastionu</h1><p>Wybierz jedną nagrodę.</p><div class="lvcards">';
    o.forEach(function (c, i) {
      var q = cardInfo(c);
      html += '<button class="lvc" data-castle="' + i + '" style="--k:' + q.col + '"><em>' + q.lab + '</em>' + neon(q.col, q.ico) + '<b>' + c.n + '</b><span>' + c.d + '</span><small>' + q.foot + '</small></button>';
    });
    html += '</div><div class="lvbar"><span class="lvown">Twoje umiejętności (' + s.abil.length + ' z ' + DATA.ABILITY_SLOTS + ')' + ownedHTML() + '</span>' +
      '<button class="lvref" data-a="reroll"' + (can ? '' : ' disabled') + '>' + label + '</button><button class="lvlater" data-a="close">Później</button></div>';
    if (s.hc) html += '<div class="lvembers">' + emberHTML(24, 0, 860, 250, 90, 230) + '</div>';
    plain(html, 'castle');
    $('box').className += ' lvup';
  }
  function clockText(sec) { var t = Math.round(sec); return Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60); }
  function endScreen() {
    var s = S(), win = s.result === 'win';
    store(SAVE, null); store(CLOCK, null);
    var prev = (ranking()[s.did] || [])[0], before = prev ? prev.score : null;     // rekord sprzed tej gry
    var entry = recordResult(s);
    closeU5(); setW2('idle'); buildType = null; drag = null;
    say(win ? 'win' : 'lose', true);
    var w = result(s, entry, before);
    if (net() && cfg.share === null) { consentWait = w; consentScreen(); return; }
    if (net() && cfg.share) sendResult(w);
    openResult(w);
  }
  /* wszystko, czego potrzebują ekrany po grze, zebrane raz (nagroda dolicza się tylko tutaj, raz na grę) */
  function result(s, entry, before) {
    var paths = {};
    s.towers.forEach(function (t) { if (t.path) paths[DATA.PATHS[t.path].n] = (paths[DATA.PATHS[t.path].n] || 0) + 1; });
    var reward = GAME.unlockApply(unlockState(), s.did, s.score);
    store(UNLOCK, JSON.stringify(reward.progress));
    var rows = [];
    for (var i = 0; i < DATA.WAVES; i++) rows.push(s.byWave[i] ? s.byWave[i].slice() : null);
    return {
      entry: entry, diff: s.did, win: s.result === 'win', hc: s.hc, castle: s.f.n, diffName: s.diff.n, theme: s.theme.n, enemy: s.ef.n,
      score: s.score, parts: [s.score - s.scoreHp - s.scoreTime - s.scoreGold, s.scoreHp, s.scoreTime, s.scoreGold], rows: rows, wave: s.wave, kills: s.kills,
      hp: s.hp, hpMax: s.hpMax, time: s.hc ? s.real : s.fight, towers: s.towers.length,
      paths: Object.keys(paths).map(function (k) { return k + ' ×' + paths[k]; }).join(', '),
      list: (ranking()[s.did] || []).slice(), best: before, reward: reward, news: reward.fresh.slice(), shownAt: 0, publicLine: ''
    };
  }
  var done = null;                      // wynik pokazywanej gry
  var TAP_GUARD = 1;                    // przez tyle sekund stuknięcia z walki nie przeskakują ekranu
  function openResult(w) { done = w; if (w.news.length) unlockScreen(); else resultScreen(); }
  function endShow(kind, inner) {
    var confetti = '';
    if (done.win && kind !== 'endstats') for (var i = 0; i < 70; i++) confetti += '<i class="conf" style="left:' + ((i * 137) % 905) + 'px;top:0;background:' + ['#ffd53d', '#5aa9ff', '#ff5f6d', '#6fe08a'][i % 4] + ';animation-duration:' + (3 + (i % 7) * 0.45).toFixed(2) + 's;animation-delay:-' + ((i * 53) % 60 / 10).toFixed(1) + 's"></i>';
    show('<div class="sel915 endw">' + (done.hc ? emberHTML(34, 0, 910, 300, 110, 300) : '') + inner + confetti + '</div>', kind, true);
    $('ov').className += ' endfull';
    $('box').className = done.hc ? 'hot' : '';
    Array.prototype.forEach.call($('box').querySelectorAll('canvas[data-th]'), function (c) { thumb(c, c.getAttribute('data-th')); });
  }
  function at(x, y, w, h, inner, cls, style) {
    return '<div class="' + (cls || '') + '" style="left:' + x + 'px;top:' + y + 'px;' + (w ? 'width:' + w + 'px;' : '') + (h ? 'height:' + h + 'px;' : '') + (style || '') + '">' + inner + '</div>';
  }
  function endButtons(first) { return '<div class="ebtns">' + first + '<button class="main" data-a="again">Jeszcze raz</button><button data-a="tomenu">Menu główne</button></div>'; }
  function endTitle() { return done.win ? 'Bastion obroniony!' : 'Bastion padł'; }
  function endPlace() { return done.castle + ' · ' + done.diffName + ' · ' + done.theme + ' · ' + done.enemy; }
  function timeWord() { return done.hc ? 'czas gry' : 'czas walki'; }
  var UPS = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M12 1.8 22.2 12.6H16.4V22H7.6V12.6H1.8Z" fill="#ffd21f" stroke="#6b4600" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  function endRow(e, place) {
    var mine = e.id === done.entry.id, f = castleById(e.castle);
    return '<div class="row rr' + (mine ? ' me' : '') + (place && place <= 3 ? ' m' + place : '') + '"><i>' + (place || '–') + '</i><canvas width="76" height="64" data-th="castle_' + (f ? f.id : 'crown') + '"></canvas>' +
      '<b>' + cleanNick(e.nick) + (mine ? ' · ta gra' : '') + '</b><span>fala ' + (+e.wave) + ' · ' + clockText(+e.time) + '</span><em>' + fmt(e.score) + '</em></div>';
  }
  /* ranking z telefonu: cztery wiersze wokół tej gry i napis, ile brakuje do wyższego miejsca (albo o ile prowadzi) */
  function endRanking(rows) {
    var list = done.list, mine = -1, html = '';
    list.forEach(function (e, i) { if (e.id === done.entry.id) mine = i; });
    var from = mine < 0 ? Math.max(0, list.length - (rows - 1)) : Math.max(0, Math.min(mine - 2, list.length - rows));
    list.slice(from, from + (mine < 0 ? rows - 1 : rows)).forEach(function (e, k) {
      var i = from + k;
      if (i === mine && i > 0) html += '<div class="rgap">▲ brakuje ' + fmt(list[i - 1].score - e.score) + ' ▲</div>';
      html += endRow(e, i + 1);
      if (i === mine && i === 0 && list.length > 1) html += '<div class="rgap">▲ prowadzisz o ' + fmt(e.score - list[1].score) + ' ▲</div>';
    });
    if (mine < 0) html += '<div class="rgap">▲ do 10. miejsca brakuje ' + fmt(list[list.length - 1].score - done.score) + ' ▲</div>' + endRow(done.entry, 0);
    return { html: html, mine: mine };
  }
  /* pasek nagrody (szkic D). Trzy zamki idą po kolei za sumę, czwarty liczy się osobno za jedną grę. */
  function rewardStrip() {
    var U = DATA.UNLOCK, p = done.reward.progress, gain = done.reward.gain, mult = U.mult[done.diff];
    var step = U.total.filter(function (q) { return !p.open[q.castle]; })[0], single = p.open[U.single.castle] ? null : U.single;
    var goal = step || single;
    if (!goal) return '';
    var f = castleById(goal.castle), from = step ? done.reward.before : 0, to = step ? p.total : gain;
    var how = '<b style="color:#8ef07c">+' + fmt(gain) + '</b> <span style="color:#93a6b8">(' + fmt(done.score) + ' × ' + String(mult).replace('.', ',') + ' za ' + done.diffName + ')</span>';
    var eligible = U.single.diffs.indexOf(done.diff) >= 0;
    var second = !step ? 'Jedna gra na ' + hardNames() + '. ' + (eligible ? 'Ta gra: ' + fmt(gain) + '.' : 'Ta gra się nie liczy: poziom za niski.')
      : single ? 'Osobno: ' + castleById(single.castle).n + ' za ' + fmt(single.at) + ' w jednej grze na ' + hardNames() + (eligible ? '. Ta gra: ' + fmt(gain) + '.' : '.') : '';
    return at(30, 270, 855, 64, '<div class="lockpic"><canvas width="124" height="108" data-th="castle_' + f.id + '"></canvas><span>🔒</span></div><div style="flex:1;text-align:left">' +
      '<div class="row" style="justify-content:space-between;font-size:12.5px;white-space:nowrap"><b>' + (step ? 'Następny: ' : 'Jeszcze do zdobycia: ') + f.n + '</b><span>' + how + ' · <b>' + (step ? fmt(to) : fmt(gain)) + '</b> / ' + fmt(goal.at) + '</span></div>' +
      '<div class="ebar" style="margin:5px 0 4px"><s style="width:' + Math.min(100, 100 * to / goal.at) + '%;background:#8ef07c"></s><s style="width:' + Math.min(100, 100 * from / goal.at) + '%;background:#d9a520"></s></div>' +
      '<div style="font-size:10.5px;color:#c9b377;white-space:nowrap">' + second + '</div></div>', 'ecard row', 'padding:0 14px;gap:14px;border-color:#c99a2e');
  }
  function resultScreen() {
    var strip = rewardStrip(), rank = endRanking(4), card, best = done.best;
    var info = 'fala ' + done.wave + ' z ' + DATA.WAVES + ' · pokonani ' + done.kills + '<br>' + timeWord() + ' ' + clockText(done.time);
    var big = function (size) { return '<div class="ebig" style="font-size:' + size + 'px;margin:7px 0 6px">' + fmt(done.score) + '</div>'; };
    var record = rank.mine === 0 && best !== null && done.score > best;
    if (record) card = '<div class="erec">★ NOWY REKORD ★</div>' + big(46) + '<div class="epill">' + UPS + ' <b>+' + fmt(done.score - best) + '</b> ponad poprzedni</div>';
    else {
      var gap = rank.mine > 0 ? 'do ' + rank.mine + '. miejsca: <b>' + fmt(done.list[rank.mine - 1].score - done.score) + ' pkt</b>'
        : rank.mine < 0 ? 'do pierwszej dziesiątki: <b>' + fmt(done.list[done.list.length - 1].score - done.score) + ' pkt</b>'
          : best === null ? 'pierwszy wynik na tym poziomie' : '<b>1. miejsce</b> ' + DEV_IN;
      card = '<div class="etag">twój wynik</div>' + big(48) + '<div class="epill">' + UPS + ' ' + gap + '</div>';
    }
    card += '<div style="font-size:11.5px;color:#93a6b8;margin-top:10px;line-height:1.45">' + info + '</div><div id="epublic" style="font-size:11.5px;font-weight:800;margin-top:5px">' + done.publicLine + '</div>';
    var tall = strip ? 196 : 258;
    endShow('end', at(0, 8, 915, 0, '<h1>' + endTitle() + '</h1><div class="esub" style="margin-top:3px">' + endPlace() + '</div>') +
      at(30, 64, 300, tall + 4, card, 'ecard', 'padding-top:12px' + (record ? ';border-color:#c99a2e' : '')) +
      at(350, 64, 535, 0, '<div class="etag" style="text-align:left;margin-bottom:4px">ranking ' + DEV_IN + ' · ' + done.diffName + '</div>' + rank.html) +
      strip + endButtons('<button class="stat" data-a="stats">📊 Statystyki</button>'));
    $('box').insertAdjacentHTML('beforeend', bugPill());        // w rogu ekranu, jak w menu głównym
    if (!done.shownAt) done.shownAt = now();
    askPublicPlace();
  }
  /* miejsce na liście wszystkich graczy: tylko za zgodą i tylko w zwykłym wydaniu (serwer oddaje pierwszą dziesiątkę) */
  function askPublicPlace() {
    var w = done;
    if (!net() || !cfg.share || w.asked) return;
    w.asked = true;
    ONLINE.flush().then(function () { return ONLINE.load(); }).then(function (c) {
      var mine = {}, all = ranking(), place = 0;
      Object.keys(all).forEach(function (d) { all[d].forEach(function (e) { mine[e.id] = 1; }); });
      (c.lists[w.diff] || []).forEach(function (e, i) { if (!place && mine[e.id]) place = i + 1; });
      w.publicLine = '🌍 wśród wszystkich: ' + (place ? 'Twój najlepszy jest ' + place + '.' : 'poza pierwszą dziesiątką');
      var el = $('epublic');
      if (el && done === w) el.textContent = w.publicLine;
    }).catch(function () { });
  }
  var PARTS = [['pokonani', '#5aa9ff'], ['HP Bastionu', '#ff5f6d'], ['czas fal', '#6fe08a'], ['złoto', '#ffcf3a']];
  function statsScreen() {
    var totals = done.rows.map(function (r) { return r ? r[0] + r[1] + r[2] + r[3] : null; });
    var top = Math.max.apply(null, totals.map(function (t) { return t || 0; }).concat([1])), bestWave = totals.indexOf(top) + 1;
    var chart = '', i, j;
    for (i = 0; i < DATA.WAVES; i++) {
      var x = 40 + i * 42, y = 296, row = i < done.wave ? done.rows[i] : null, boss = (i + 1) % 5 === 0;
      if (row) {
        for (j = 0; j < 4; j++) { var h = row[j] * 172 / top; if (h > 0) { y -= h; chart += at(x + 6, y, 28, Math.max(1, h - 1), '', 'col', 'background:' + PARTS[j][1]); } }
        chart += at(x, y - 15, 40, 0, '<b style="font-size:10.5px">' + totals[i] + '</b>');
      } else chart += at(x + 6, 286, 28, 10, '', 'col', 'border:1px dashed #4a5d72');
      chart += at(x, 301, 40, 0, (boss ? '☠' : '') + (i + 1), '', 'font-size:10.5px;font-weight:800;color:' + (i + 1 === done.wave && !done.win ? '#ff6a5a' : '#93a6b8'));
    }
    var known = done.rows.slice(0, done.wave).every(function (r) { return !!r; });
    var notes = (top > 1 ? '<span class="epill" style="background:#ffffff14;border-color:#ffffff33">najlepsza fala: ' + bestWave + ' · +' + fmt(top) + '</span>' : '') +
      (!known ? ' <span class="epill" style="background:#ffffff14;border-color:#ffffff33">wcześniejsze fale: gra zapisana w starszej wersji</span>' : '') +
      (done.wave < DATA.WAVES ? ' <span class="epill" style="background:#ffffff14;border-color:#ffffff33">od fali ' + (done.wave + 1) + ': niegrane</span>' : '');
    endShow('endstats', at(24, 10, 560, 0, '<h1 style="font-size:23px">' + endTitle() + '</h1><div class="esub" style="font-size:11px;margin-top:2px">' + endPlace() + '</div>', '', 'text-align:left') +
      at(600, 8, 291, 0, '<div class="ebig" style="font-size:38px;text-align:right">' + fmt(done.score) + '</div>') +
      at(24, 60, 867, 262, '', 'ecard') +
      at(40, 68, 835, 0, '<b>Punkty fala po fali</b><span class="row" style="gap:14px">' + PARTS.map(function (p, k) { return '<span class="row" style="gap:4px;font-size:11.5px"><i class="sw" style="background:' + p[1] + '"></i>' + p[0] + ' <b>' + fmt(done.parts[k]) + '</b></span>'; }).join('') + '</span>', 'row', 'justify-content:space-between') +
      at(40, 90, 835, 0, notes, '', 'text-align:right') + chart +
      at(0, 332, 915, 0, 'Fala ' + done.wave + ' z ' + DATA.WAVES + ' · pokonani ' + done.kills + ' · HP Bastionu ' + done.hp + '/' + done.hpMax + ' · ' + timeWord() + ' ' + clockText(done.time) + ' · wieże ' + done.towers + (done.paths ? ': ' + done.paths : ''), 'esub') +
      endButtons('<button data-a="statsback">‹ Wróć</button>'));
  }
  function unlockScreen() {
    var f = castleById(done.news[0]), rays = '';
    for (var i = 0; i < 18; i++) rays += '<path d="M0 0 L-26 -440 L26 -440Z" fill="#ffd53d" opacity=".09" transform="rotate(' + i * 20 + ')"/>';
    endShow('unlock', '<svg class="rays" width="915" height="412" viewBox="-457 -206 915 412" aria-hidden="true"><g>' + rays + '</g></svg>' +
      at(0, 24, 915, 0, '<div style="font-size:13px;font-weight:900;letter-spacing:3px;color:#ffd53d">NOWY BASTION</div><h1 style="font-size:36px;margin-top:4px">Odblokowano!</h1>') +
      at(342, 100, 230, 190, '<canvas width="460" height="380" data-th="castle_' + f.id + '" style="width:230px;height:190px;filter:drop-shadow(0 0 22px #ffd53daa)"></canvas>') +
      at(60, 296, 795, 0, '<div style="font:700 24px Georgia,serif">' + f.n + '</div><div style="font-size:12px;color:#b9c9d8;margin-top:3px">' + f.trait + '</div>') +
      '<div class="ebtns"><button class="main" data-a="unlocked">Dalej</button></div>');
    say('star');
    if (!done.unlockAt) done.unlockAt = now();
  }
  function begin() {
    closeTip(); closeU5(); setW2('idle'); buildType = null; drag = null; hover = null; speed = cfg.speed || 1; setDrawer(false);         // gra pamięta wybraną prędkość, na komputerze i w telefonie (prośby użytkownika 2026-12-03)
    aim = null; aimFlash = null; closeTour(); tourDue = null; fieldPop = null; burst = null;
    $('fx').innerHTML = '';
    enemyPages(S().ef.id);
    hdSync();
    if (window.MAPY2) MAPY2.pin(S().theme.id);
    buildGround(); initPanel(); placeSkills(); updatePanel();
    lastPhase = S().phase;
    wall = Date.now();
  }
  function newGame() {
    var last = {};
    try { last = JSON.parse(fetchStore(LAST) || '{}'); } catch (e) { }
    store(CLOCK, null);
    GAME.newGame({ faction: pick.faction, diff: pick.diff, lastEnemy: last.e });
    store(LAST, JSON.stringify({ t: S().theme.id, e: S().ef.id }));
    store(PICK, JSON.stringify(pick));
    tourGame = !S().hc;                       // podstawowy samouczek pokazuje się tylko w nowej grze, nie po „Kontynuuj”
    begin(); persist(); startInfo();
  }
  function fullscreen() {
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req || document.fullscreenElement) return;
    try {
      var p = req.call(el);
      if (p && p.then) p.then(function () { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () { }); }).catch(function () { });
    } catch (e) { }
  }
  function coarse() { return !APP && window.matchMedia && matchMedia('(pointer:coarse)').matches; }
  $('ov').addEventListener('click', function (ev) {
    var b = ev.target.closest('button,[data-a]');
    if (done && (modal === 'end' || modal === 'unlock') && now() - (modal === 'end' ? done.shownAt : done.unlockAt) < TAP_GUARD) return;
    if (!b && modal === 'end') { say('tap'); statsScreen(); return; }       // stuknięcie w ekran otwiera statystyki
    if (modal === 'start' && rolling()) { say('tap'); rollEnd(); return; }       // stuknięcie w trakcie losowania pokazuje wynik
    if (!b || b.disabled) return;
    if (b.getAttribute('data-a') === 'skip') { intro(modal === 'intro-logo' ? 1 : 2); return; }
    say('tap');
    if (b.hasAttribute('data-f')) { pick.faction = b.getAttribute('data-f'); pickMenu(); return; }
    if (b.hasAttribute('data-d')) { pick.diff = b.getAttribute('data-d'); pickMenu(); return; }
    if (b.hasAttribute('data-rt')) { rankScreen(b.getAttribute('data-rt')); return; }
    if (b.hasAttribute('data-castle')) { GAME.castleChoose(+b.getAttribute('data-castle')); persist(); if (S().castle.pending) castleScreen(); else hide(); return; }
    if (b.getAttribute('data-a') === 'reroll') { if (GAME.castleReroll()) { persist(); castleScreen(); } return; }
    var a = b.getAttribute('data-a');
    if (a === 'stats') { statsScreen(); return; }
    if (a === 'statsback') { resultScreen(); return; }
    if (a === 'unlocked') { done.news.shift(); done.unlockAt = 0; if (done.news.length) unlockScreen(); else { done.shownAt = 0; resultScreen(); } return; }
    if (a === 'again' && !ready(pick.faction)) { menuScreen(); return; }
    if (a === 'new' || a === 'again') { if (!ready(pick.faction)) return; keepGameNick(); if (coarse()) fullscreen(); newGame(); }
    else if (a === 'resume') {
      var ok = null;
      try { ok = GAME.load(fetchStore(SAVE)); } catch (e) { ok = null; }
      if (!ok) { store(SAVE, null); mainMenu(); return; }
      if (coarse()) fullscreen();
      loadClock();
      tourGame = false;
      pick.faction = S().f.id; pick.diff = S().did; begin(); hide();
    } else if (a === 'tut') tutSwitchClick();
    else if (a === 'bug') openBug();
    else if (a === 'newgame') {       // zapis znika dopiero po „Graj” na wyborze zamku
      if (savedData()) askNew(!askOpen()); else menuScreen();
    } else if (a === 'replace') menuScreen();
    else if (a === 'askno') askNew(false);
    else if (a === 'rank') rankScreen();
    else if (a === 'rsrc') { rankSrc = rankSrc === 'all' ? 'mine' : 'all'; rankScreen(rankTab); }
    else if (a === 'share-yes' || a === 'share-no') consentAnswer(a === 'share-yes');
    else if (a === 'set') settingsScreen();
    else if (a === 'who') authorsScreen();
    else if (a === 'help') helpScreen();
    else if (a === 'tomenu') mainMenu();
    else if (a === 'exit') exitAsk('menu');
    else if (a === 'stay') exitStay();
    else if (a === 'quit') exitGame();
    else if (a === 'close') { var wasStart = modal === 'start'; hide(); if (wasStart) fallBegin(); }
    else if (a === 'full') fullscreen();
    else if (a === 'sound' || a === 'vib' || a === 'fx' || a === 'draw' || a === 'share' || a === 'all') {
      var key = a;
      cfg[key] = cfg[key] !== true;
      if (key === 'share') cfg.shareV = 2;
      if (key === 'share' && !cfg.share) ONLINE.clear();       // wyłączenie kasuje też to, co jeszcze czeka na wysłanie
      store(SET, JSON.stringify(cfg));
      SFX.set(cfg.sound, cfg.vib);
      b.classList.toggle('on', cfg[key]);
      b.setAttribute('aria-pressed', cfg[key]);
      b.querySelector('em').textContent = cfg[key] ? 'włączone' : 'wyłączone';
      if (cfg[key]) { if (key === 'sound') SFX.play('done'); else if (key === 'vib') SFX.buzz('done'); }
    }
  });

  /* ---------- opisy po przytrzymaniu przez 1 s (okienko O9) ---------- */
  /* Okienko zostaje do następnego stuknięcia. Gra stoi, a w Hardcore toczy się dalej (decyzja użytkownika 2026-11-28).
     Przytrzymanie tylko pokazuje opis: nie używa umiejętności, nie wybiera wieży i nie zaczyna budowy. */
  var TIP_HOLD = 1000, TOWER_HOLD = 700, tip = null, press = null;   // wieże, brama i zamek otwierają opis szybciej (prośba użytkownika)
  function holdCancel() { if (press) { clearTimeout(press.timer); press = null; } }
  /* where: gdzie leży przytrzymywana rzecz (do wskaźnika ładowania) */
  function holdStart(ev, make, wait, where) {
    holdCancel();
    burst = null;
    if (!canControl() || buildType) return;
    var p = press = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, since: now(), dur: (wait || TIP_HOLD) / 1000, where: where || null, swap: false };
    p.timer = setTimeout(function () {
      if (press !== p) return;
      press = null;
      if (!canControl() || buildType || (drag && drag.moved)) return;
      var data = make();
      if (!data) return;
      if (p.where) burst = { where: p.where, t: now(), swap: p.swap ? true : null };
      drag = null; hover = null;
      openTip(data, p.id);
    }, wait || TIP_HOLD);
  }
  function openTip(o, heldId, hovering) {
    tip = { held: heldId, down: null, kind: o.kind, data: o, hover: !!hovering };       // hover: opis po najechaniu kursorem (tryb PC), gra idzie dalej
    $('hint').className = '';
    renderTip();
    if (hovering) return;
    SFX.buzz('pick');
    say('tap');
  }
  /* rysowane od nowa także po zmianie rozmiaru ekranu, żeby obwódka została na przytrzymanej rzeczy */
  function renderTip() {
    var s = S(), el = $('tip'), o = tip.data, at = o.at();
    var html = '<i class="tring" style="left:' + (at.x - at.r) + 'px;top:' + (at.y - at.r) + 'px;width:' + 2 * at.r + 'px;height:' + 2 * at.r + 'px"></i>' +
      '<div class="tcard ' + (at.x > L.w / 2 ? 'l' : 'r') + '"><div class="thead"><div class="tpic"' + (o.col ? ' style="color:' + o.col + '"' : '') + '>' +
      (o.sprite ? '<canvas width="144" height="162"></canvas>' : o.icon) + '</div><div><b' + (s.hc ? ' class="fire"' : '') + '>' + o.title + '</b><small style="color:' + (o.col || '#c9d4df') + '">' + o.sub + '</small></div></div>';
    if (o.stats && o.stats.length) {
      var long = o.stats.some(function (q) { return q[1].length > 7; });
      html += '<div class="tstats' + (long ? ' long' : '') + '">' + o.stats.map(function (q) { return '<div><small>' + q[0] + '</small><b>' + q[1] + '</b></div>'; }).join('') + '</div>';
    }
    if (o.desc) html += '<div class="tdesc">' + o.desc + '</div>';
    if (o.ups && o.ups.length) html += '<div class="tups' + (o.ups.length < 2 ? ' one' : '') + '">' + o.ups.map(function (u) { return '<div class="tup" style="--c:' + (u[3] || o.col || '#7a95b0') + '"><u>' + u[0] + '</u><span><b>' + u[1] + '.</b> ' + u[2] + '</span></div>'; }).join('') + '</div>';
    if (o.notes && o.notes.length) html += '<div class="tnotes">' + o.notes.join(' · ') + '</div>';
    html += '</div><div class="tstate">' + (s.hc ? '☠ Gra trwa dalej' : '⏸ Gra wstrzymana') + ' · ' + (PC ? 'kliknij' : 'stuknij') + ', aby zamknąć</div>';
    if (s.hc) for (var i = 0; i < 16; i++) {
      var z = 3 + (i * 7 % 4);
      html += '<i class="tspark" style="left:' + ((i * 167) % Math.round(L.w - 10)) + 'px;top:' + (L.h - 112 + (i * 53) % 105) + 'px;width:' + z + 'px;height:' + z + 'px;--dx:' + ((i * 29) % 40 - 20) + 'px;animation-delay:-' + (i * 0.13).toFixed(2) + 's"></i>';
    }
    el.innerHTML = html;
    el.className = 'on' + (s.hc ? ' hc' : '') + (tip.hover ? ' hover' : '');
    if (o.sprite) thumb(el.getElementsByTagName('canvas')[0], o.sprite);
    /* okienko na środku wysokości; gdyby się nie zmieściło, zmniejsza się; pod nim podpis o stanie gry */
    var card = el.querySelector('.tcard'), tag = el.querySelector('.tstate'), room = L.h - 34, h = card.offsetHeight, k = Math.min(1, room / h);
    var top = Math.max(4, (L.h - 24 - h * k) / 2);
    card.style.top = top + 'px';
    if (k < 1) card.style.transform = 'scale(' + k + ')';
    var cx = card.offsetLeft + card.offsetWidth / 2;
    tag.style.left = clamp(cx - tag.offsetWidth / 2, 6, L.w - tag.offsetWidth - 6) + 'px';
    tag.style.top = Math.min(L.h - 22, top + h * k + 5) + 'px';
  }
  function closeTip() {
    holdCancel();
    if (!tip) return;
    tip = null;
    $('tip').className = '';
    $('tip').innerHTML = '';
  }
  /* gdzie na ekranie leży przytrzymana rzecz (jednostki sceny) */
  function worldAt(c, r, up, radius) { return function () { return { x: L.bx + sx(c) * L.k, y: L.by + sy(r) * L.k - up, r: radius }; }; }
  function elementAt(el, radius) { return function () { var b = el.getBoundingClientRect(), p = toStage(b.left + b.width / 2, b.top + b.height / 2); return { x: p.x, y: p.y, r: radius }; }; }
  function num(v, n) { return v.toFixed(n === undefined ? 1 : n).replace('.', ','); }
  function secs(v) { return num(v, v % 1 ? 1 : 0) + ' s'; }
  function upper(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  var ROMAN = ['I', 'II', 'III', 'IV'];
  function skillTip(i, el) {
    var a = slotAbility(i);
    if (!a) return null;
    var stats = [], notes = [];
    if (a.dmg) stats.push(['Obrażenia', '' + Math.round(GAME.abilityDamage(a, GAME.nextWave()))]);
    if (a.price) stats.push(['Koszt', a.price + ' zł']);
    if (a.cd) stats.push(['Odnawia się', secs(Math.round(GAME.skillCd(a.id) * 10) / 10)]);
    if (isAura(a)) notes.push('Działa cały czas, nie trzeba jej włączać');
    else notes.push('Działa tylko w czasie fali');
    if (a.aim && pcShown) notes.push('Kliknij: gra celuje sama', 'Przeciągnij albo klawisz ' + PC_KEYS[i] + ': celujesz kursorem', 'Prawy przycisk myszy albo Esc: anuluj');
    else if (a.aim) notes.push('Stuknij: gra celuje sama', 'Przeciągnij: celujesz', 'Róg ekranu: anuluj');
    else if (pcShown && !isAura(a)) notes.push('Klawisz ' + PC_KEYS[i]);
    if (S().abil.length > 1) notes.push('Przytrzymaj 0,5 s i przeciągnij: zamiana miejsc');
    return { kind: 'skill', at: elementAt(el, pcShown ? 23 : 30), icon: neon(typeCol(a), a.ico), col: typeCol(a), title: a.n,
      sub: DATA.SKILL_TYPES[a.type].n + (isAura(a) ? ' · działa stale' : ' · na przycisk'), stats: stats, desc: a.d, ups: [], notes: notes };
  }
  function statTiles(t) {
    var st = GAME.stats(t), d = GAME.def(t);
    if (t.type === 'legend') return [['Obrażenia', '' + Math.round(st.dmg)], ['Co ile', secs(d.tick)], ['Strefa', '5 pól']];
    return [['Obrażenia', '' + Math.round(st.dmg)], ['Tempo', num(st.rate) + '/s'], ['Zasięg', num(st.range)]];
  }
  function towerTip(t) {
    var s = S(), leg = t.type === 'legend', d = GAME.def(t), P = t.path ? DATA.PATHS[t.path] : null, ups = [], notes = GAME.stats(t).notes.slice();
    if (P) {
      ups.push(['I', P.n, P.one]);
      t.cards.forEach(function (id, i) { var c = P.cards.filter(function (x) { return x[0] === id; })[0]; ups.push([ROMAN[i + 1], c[1], c[2]]); });
      var pm = t.mastery && P.m.filter(function (x) { return x[0] === t.mastery; })[0];
      if (pm) ups.push(['IV', pm[1], pm[2]]);
    }
    var gm = leg && t.mastery && s.f.leg.m.filter(function (x) { return x[0] === t.mastery; })[0];
    if (gm) ups.push(['★', gm[1], gm[2]]);
    if (!leg && d.atk !== 'pulse' && d.atk !== 'keg') notes.push('Cel: ' + (t.mode === 'strong' ? 'najsilniejszy wróg' : 'pierwszy na drodze'));
    if (leg) notes.push('Brama nie korzysta z pól specjalnych');
    if (s.phase === 'wave' && GAME.slowed(t)) notes.unshift('Boss w pobliżu: strzela o ' + slowCut() + '% rzadziej');
    return { kind: 'tower', at: worldAt(t.c, t.r, leg ? 6 : 12, leg ? 66 : 34), sprite: leg ? 'gate_' + s.f.id + '_v' : towerSprite(t),
      col: leg ? '#f0be46' : P ? P.col : '#c9d4df', title: tName(t.type),
      sub: leg ? 'Brama · ' + (gm ? 'mistrzostwo: ' + gm[1] : 'bez mistrzostwa') : P ? 'Ścieżka: ' + P.n + ' · poziom ' + ROMAN[t.level - 1] : 'Bez ulepszeń',
      stats: statTiles(t), desc: d.info, ups: ups, notes: notes };
  }
  /* wieża z paska budowy: liczby nowej, nieulepszonej wieży */
  function shopTip(type, el) {
    var s = S(), leg = type === 'legend', d = leg ? s.f.leg : DATA.TOWERS[type], max = leg ? 1 : 3, locked = !GAME.unlocked(type);
    var dmg = Math.round(d.dmg * s.mods.tdmg);
    return { kind: 'shop', at: elementAt(el, pcShown ? 23 : 52), sprite: leg ? 'gate_' + s.f.id + '_v' : 't_' + s.f.id + '_' + type, col: leg ? '#f0be46' : '#c9d4df', title: tName(type),
      sub: locked ? 'Odblokuje się w fali ' + GAME.unlockWave(type) : leg ? 'Brama do postawienia nad prostą drogą' : 'Wieża do postawienia',
      stats: leg ? [['Obrażenia', '' + dmg], ['Co ile', secs(d.tick)], ['Strefa', '5 pól']] : [['Obrażenia', '' + dmg], ['Tempo', num(d.rate) + '/s'], ['Zasięg', num(d.range)]],
      desc: d.info, ups: leg ? d.m.map(function (m) { return ['★', m[1], m[2]]; }) : [],
      notes: ['Cena: ' + GAME.cost(type) + ' zł', 'Masz ' + GAME.count(type) + ' z ' + max].concat(leg ? ['Mistrzostwo za 2 punkty ulepszeń'] : []) };
  }
  /* środek zamku (2×2 pola) we współrzędnych planszy i na ekranie */
  function castleMid() { var cc = S().road.castle; return { x: (sx(cc[0][0]) + sx(cc[1][0])) / 2, y: (sy(cc[0][1]) + sy(cc[2][1])) / 2 }; }
  function castlePoint() { var m = castleMid(); return { x: L.bx + m.x * L.k, y: L.by + m.y * L.k - 4, r: 62 }; }
  function castleTip() {
    var s = S(), c = s.castle, notes = [];
    if (s.hc) notes.push('Hardcore: po pokonaniu bossa Bastion odzyskuje ' + (DATA.HARDCORE.bossHeal + (s.f.hcHeal || 0)) + ' HP');
    return { kind: 'castle', sprite: 'castle_' + s.f.id, col: s.f.col, title: s.f.n, sub: 'Twój Bastion · poziom ' + c.lvl,
      at: castlePoint,
      stats: [['HP Bastionu', s.hp + '/' + s.hpMax], ['Poziom', '' + c.lvl], ['Do awansu', Math.max(0, Math.ceil(c.need - c.xp)) + ' XP']],
      desc: upper(s.f.trait) + '.',
      ups: s.abil.map(function (id) { var a = GAME.ability(id); return [symSVG(a.ico), a.n, DATA.SKILL_TYPES[a.type].n + '.', typeCol(a)]; }),
      notes: (s.abil.length < DATA.ABILITY_SLOTS ? ['Umiejętności: ' + s.abil.length + ' z ' + DATA.ABILITY_SLOTS + ' (za awans Bastionu)'] : []).concat(notes) };
  }
  function isCastleCell(c, r) { return S().road.castle.some(function (p) { return p[0] === c && p[1] === r; }); }
  /* co leży pod palcem na planszy: wieża albo zamek (także jego czubek nad polami). Pola specjalne mają dymek po stuknięciu. */
  function boardTip(cell, tower) {
    if (tower) return function () { return S().towers.indexOf(tower) >= 0 ? towerTip(tower) : null; };
    if (isCastleCell(cell.c, cell.r) || isCastleCell(cell.c, cell.r + 1)) return castleTip;
    return null;
  }
  function boardPoint(tower) {
    if (!tower) return castlePoint;
    var leg = tower.type === 'legend';
    return worldAt(tower.c, tower.r, leg ? 6 : 12, leg ? 66 : 38);
  }
  /* zamyka je dopiero nowe stuknięcie (puszczenie przytrzymanego palca nie liczy się) */
  $('tip').addEventListener('pointerdown', function (ev) { ev.preventDefault(); ev.stopPropagation(); if (tip) tip.down = ev.pointerId; });
  $('tip').addEventListener('pointerup', function (ev) {
    ev.stopPropagation();
    if (!tip || tip.down !== ev.pointerId) return;
    ghostUntil = now() + 0.45;
    closeTip();
  });
  document.addEventListener('pointermove', function (ev) { if (press && ev.pointerId === press.id && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 10) holdCancel(); });
  ['pointerup', 'pointercancel'].forEach(function (n) {
    document.addEventListener(n, function (ev) {
      if (press && ev.pointerId === press.id) holdCancel();
      if (tip && tip.held === ev.pointerId) { tip.held = null; ghostUntil = now() + 0.45; }   // po puszczeniu nie ma „kliknięcia” w to, co było pod palcem
    }, true);
  });

  /* ---------- wskaźnik przytrzymania (szkic 7 „Rozbłysk po załadowaniu”) ---------- */
  /* Dwa łuki rosną od dołu wokół przytrzymywanej rzeczy: ciemnoszary dół przechodzi w jasną zieleń, a po załadowaniu krótki
     rozbłysk. Pojawia się dopiero po chwili, żeby zwykłe stuknięcie nie migało. Przy umiejętnościach dwie kropki po bokach
     bieleją po 0,5 s: od tej chwili można ją przeciągnąć i zamienić miejscami. */
  var RING_WAIT = 0.15, RING_GREY = '#3b4047', RING_GREEN = '#a4ff7c', BURST = 0.35, burst = null, ringDrawn = null;
  function goPoint() { return elementAt($('go'), 55)(); }
  /* kąt liczony od góry w prawo; dół okręgu to PI */
  function ringPath(cx, cy, r, a0, a1, attrs) {
    function P(a) { return (cx + r * Math.sin(a)).toFixed(2) + ' ' + (cy - r * Math.cos(a)).toFixed(2); }
    return '<path d="M' + P(a0) + 'A' + r + ' ' + r + ' 0 ' + (a1 - a0 > Math.PI ? 1 : 0) + ' 1 ' + P(a1) + '" fill="none" stroke-linecap="round" ' + attrs + '/>';
  }
  function holdSVG(at, p, done, swap) {
    var cx = +at.x.toFixed(1), cy = +at.y.toFixed(1), r = at.r, a = Math.PI * p;
    var out = '<defs><linearGradient id="hgrad" gradientUnits="userSpaceOnUse" x1="' + cx + '" y1="' + (cy + r) + '" x2="' + cx + '" y2="' + (cy - r) + '">' +
      '<stop offset="0" stop-color="' + RING_GREY + '"/><stop offset=".5" stop-color="' + RING_GREEN + '"/><stop offset="1" stop-color="' + RING_GREEN + '"/></linearGradient></defs>';
    if (done === null) {
      if (a > 0.002) out += ringPath(cx, cy, r, Math.PI, Math.PI + a, 'stroke="url(#hgrad)" stroke-width="3.4"') + ringPath(cx, cy, r, Math.PI - a, Math.PI, 'stroke="url(#hgrad)" stroke-width="3.4"');
    } else {
      var k = Math.min(1, done / 0.3), fade = done < 0.3 ? 1 : Math.max(0, 1 - (done - 0.3) / (BURST - 0.3));
      out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 11 * k).toFixed(1) + '" fill="none" stroke="' + RING_GREEN + '" stroke-width="' + (7 * (1 - k) + 0.5).toFixed(2) + '" opacity="' + (1 - k).toFixed(2) + '"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + RING_GREEN + '" stroke-width="3.6" opacity="' + fade.toFixed(2) + '"/>';
    }
    if (swap !== null) {
      /* kropki po bokach; przy krawędzi ekranu obie schodzą po okręgu w dół, żeby lewa nie wypadła poza ekran */
      var far = r + 7, dx = Math.min(far, cx - 4), dy = Math.sqrt(far * far - dx * dx);
      [-1, 1].forEach(function (side) { out += '<circle class="hdot' + (swap ? ' on' : '') + '" cx="' + (cx + side * dx).toFixed(1) + '" cy="' + (cy + dy).toFixed(1) + '" r="' + (swap ? 3 : 2.2) + '" fill="' + (swap ? '#fff' : RING_GREY) + '"/>'; });
    }
    return out;
  }
  function drawHold() {
    var el = $('hring'), at = null, p = 0, done = null, swap = null, t = now(), d;
    if (press && press.where) {
      d = t - press.since; p = (d - RING_WAIT) / (press.dur - RING_WAIT);
      if (p > 0) { at = press.where(); if (press.swap) swap = d >= SORT_HOLD / 1000; }
    } else if (w2.state === 'hold') {
      p = (t - w2.since - RING_WAIT) / (HOLD - RING_WAIT);
      if (p > 0) at = goPoint();
    } else if (burst) {
      if (t - burst.t < BURST) { at = burst.where(); p = 1; done = t - burst.t; swap = burst.swap; } else burst = null;
    }
    if (!at) { if (ringDrawn !== null) { el.innerHTML = ''; ringDrawn = null; } return; }
    el.setAttribute('width', L.w); el.setAttribute('height', L.h); el.setAttribute('viewBox', '0 0 ' + L.w + ' ' + L.h);
    ringDrawn = Math.min(1, p);
    el.innerHTML = holdSVG(at, ringDrawn, done, swap);
  }

  /* ---------- dymek pola specjalnego (szkic 20, w Hardcore H1) ---------- */
  /* Po stuknięciu w pole: nazwa i premia, pasek pokazuje, kiedy dymek zniknie sam; gra się nie zatrzymuje.
     Przy budowli trzymanej nad polem: konkretna zmiana liczb dla tej budowli (brama nie korzysta z pól). */
  var FIELD_TIME = 3, fieldPop = null, fieldKey = '';
  function showField(c, r) { fieldPop = { c: c, r: r, at: now() }; fieldKey = ''; say('tap'); }
  /* jedna cyfra po przecinku; dwie, gdy przy jednej „przed” i „po” wyglądałyby tak samo (np. Trebusz 0,25 → 0,29) */
  function changeText(from, to) {
    var n = from.toFixed(1) === to.toFixed(1) ? 2 : 1;
    return num(from, n) + ' → <em>' + num(to, n) + '</em>';
  }
  function heldBuilding() {
    if (!isPlacing() || !hover || (drag && drag.inCorner)) return null;
    var held = drag && drag.moved ? drag : { type: buildType };
    var type = held.tower ? held.tower.type : held.type, kind = S().fields[hover.c + ',' + hover.r];
    if (!kind || !type || type === 'legend') return null;
    if (!isObstacle(kind) && GAME.placeState(type, hover.c, hover.r, held.tower)) return null;       // tu i tak nie stanie
    var line = DATA.FIELDS[kind].d;
    if (kind === 'hill' || kind === 'power') {
      var st = GAME.stats(ghostTower(type, held.tower, hover)), mult = DATA.FIELDS[kind].mult;
      line = kind === 'hill' ? 'Zasięg ' + changeText(st.range / mult, st.range) : 'Tempo ' + changeText(st.rate / mult, st.rate) + '/s';
    } else if (kind === 'gold') line = '<em>+8 zł</em> po każdej fali';
    return { c: hover.c, r: hover.r, kind: kind, line: line, tap: false };
  }
  function updateField() {
    var s = S();
    if (fieldPop && (!s || modal || s.result || sel || isOpen() || tip || tour || isPlacing() || (!fieldPop.hover && now() - fieldPop.at > FIELD_TIME))) fieldPop = null;
    var f = s && !modal && !s.result && !tour ? heldBuilding() : null;
    if (!f && fieldPop) { var kind = s.fields[fieldPop.c + ',' + fieldPop.r]; if (kind) f = { c: fieldPop.c, r: fieldPop.r, kind: kind, line: DATA.FIELDS[kind].d, tap: !fieldPop.hover, at: fieldPop.at }; }
    var key = f ? [f.tap ? f.at : 'drag', f.c, f.r, f.line, s.hc ? 1 : 0, Math.round(L.w), Math.round(L.h)].join('|') : '';
    if (key === fieldKey) return;
    fieldKey = key;
    var el = $('fbub');
    if (!f) { el.innerHTML = ''; return; }
    renderField(el, f);
  }
  function sparkHTML(n, x, y, w, h, rise) {
    var out = '';
    for (var i = 0; i < n; i++) {
      var z = 2 + noise(i + 2) * 2.5, du = 1.1 + noise(i + 4) * 1.2;
      out += '<i class="mem" style="left:' + (x + noise(i + 6) * w).toFixed(1) + 'px;top:' + (y + noise(i + 8) * h).toFixed(1) + 'px;width:' + z.toFixed(1) + 'px;height:' + z.toFixed(1) + 'px;--dx:' + Math.round(noise(i + 10) * 24 - 12) + 'px;--dy:-' + rise + 'px;animation-duration:' + du.toFixed(2) + 's;animation-delay:-' + (noise(i + 12) * du).toFixed(2) + 's;background:' + ['#ffd23f', '#ff8a1e', '#ff5a1e'][i % 3] + '"></i>';
    }
    return out;
  }
  /* Znak stop (wybór użytkownika 2026-11-29: szkic Z4 „Sam znak nad polem”) zamiast dymka i napisów o przeszkodzie:
     po stuknięciu z obwódką odliczającą czas, przy budowli trzymanej nad polem bez niej, a po puszczeniu budowli na
     przeszkodzie większy znak wyskakuje na samym polu. W Hardcore żar. */
  var stopIds = 0;
  function octagon(r) {
    var out = [];
    for (var i = 0; i < 8; i++) { var a = (22.5 + i * 45) * Math.PI / 180; out.push((20 + r * Math.cos(a)).toFixed(2) + ',' + (20 + r * Math.sin(a)).toFixed(2)); }
    return out.join(' ');
  }
  function stopSVG(size, hc) {
    var id = 'stopg' + (++stopIds);
    return '<svg class="ssign" width="' + size + '" height="' + size + '" viewBox="-1 -1 42 42" style="left:' + (-size / 2) + 'px;top:' + (-size / 2) + 'px">' +
      (hc ? '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb02e"/><stop offset=".5" stop-color="#f2561c"/><stop offset="1" stop-color="#b3150c"/></linearGradient></defs>' : '') +
      '<polygon points="' + octagon(21) + '" fill="#2a0503"/><polygon points="' + octagon(19.8) + '" fill="' + (hc ? 'url(#' + id + ')' : '#df3126') + '"/>' +
      '<polygon points="' + octagon(16.9) + '" fill="none" stroke="' + (hc ? '#ffe9a8' : '#fff') + '" stroke-width="1.7"/><rect x="8.5" y="16.4" width="23" height="7.2" rx="2" fill="#fff"/></svg>';
  }
  function renderStop(el, f, cx, cy) {
    var s = S(), x = cx, y = cy - 46 - (f.tap ? 0 : 12), side = 'under';
    if (y - 28 < 33) {                                  // nad polem nie ma miejsca (pasek u góry): znak obok
      side = cx + 90 > L.w ? 'left' : 'right';
      x = cx + (side === 'right' ? 50 : -50); y = Math.max(cy, 62);
    }
    var ring = '';
    if (f.tap) {
      var len = (2 * Math.PI * 25).toFixed(1);
      ring = '<svg class="sring" width="56" height="56"><circle cx="28" cy="28" r="25"/><circle class="go" cx="28" cy="28" r="25" stroke-dasharray="' + len + '" style="--len:' + len + 'px;animation-delay:-' + (now() - f.at).toFixed(2) + 's"/></svg>';
    }
    el.innerHTML = '<div class="stopsign ' + side + (s.hc ? ' hc' : '') + '" data-kind="' + f.kind + '" data-mode="' + (f.tap ? 'tap' : 'drag') + '" role="img" aria-label="Przeszkoda: ' + s.theme.obst.n + '. Nie można tu budować." style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px">' +
      ring + '<i class="sarrow"></i>' + stopSVG(38, s.hc) + '</div>' + (s.hc ? sparkHTML(14, x - 30, y - 26, 60, 48, 30) : '');
  }
  var popTimer = null;
  function clearPop() { clearTimeout(popTimer); $('spop').innerHTML = ''; }
  function stopPop(c, r) {
    var s = S(), cx = L.bx + sx(c) * L.k, cy = L.by + sy(r) * L.k, cell = CW * L.k - 2;
    clearPop();
    var waves = [-1, 1].map(function (d) { return [0, 7].map(function (o) { return '<path d="M' + (d * (31 + o)) + ' -9q' + (d * 7) + ' 9 0 18"/>'; }).join(''); }).join('');
    $('spop').innerHTML = '<div class="spop' + (s.hc ? ' hc' : '') + '" data-c="' + c + '" data-r="' + r + '" role="img" aria-label="Przeszkoda: ' + s.theme.obst.n + '. Nie można tu budować." style="left:' + cx.toFixed(1) + 'px;top:' + cy.toFixed(1) + 'px">' +
      '<i style="left:' + (-cell / 2).toFixed(1) + 'px;top:' + (-cell / 2).toFixed(1) + 'px;width:' + cell.toFixed(1) + 'px;height:' + cell.toFixed(1) + 'px"></i><svg class="swaves" width="1" height="1">' + waves + '</svg>' +
      '<b>' + stopSVG(50, s.hc) + '</b></div>' + (s.hc ? sparkHTML(16, cx - 32, cy - 30, 64, 52, 34) : '');
    popTimer = setTimeout(clearPop, 1100);
  }
  /* pole przeszkody, przez które nie da się tu postawić budowli (przy bramie to jedno z pól po bokach drogi); inaczej null */
  function blockedBy(type, cell, self) {
    var F = S().fields;
    if (type !== 'legend') return isObstacle(F[cell.c + ',' + cell.r]) ? cell : null;
    var why = GAME.placeState(type, cell.c, cell.r, self), sides = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (var i = 0; i < 4; i++) {
      var c = cell.c + sides[i][0], r = cell.r + sides[i][1];
      if (why && isObstacle(F[c + ',' + r]) && GAME.cellState(c, r, self) === why) return { c: c, r: r };
    }
    return null;
  }
  function renderField(el, f) {
    var s = S(), F = DATA.FIELDS[f.kind], cx = L.bx + sx(f.c) * L.k, cy = L.by + sy(f.r) * L.k;
    if (F.obstacle) { renderStop(el, f, cx, cy); return; }
    el.innerHTML = '<div class="fbox' + (s.hc ? ' hc' : '') + '" style="--c:' + F.col + '" data-kind="' + f.kind + '" data-mode="' + (f.tap ? 'tap' : 'drag') + '"><i class="ftail"></i><b>' + F.ico + ' ' + F.n + '</b><span>' + f.line + '</span>' +
      (f.tap ? '<s><i style="animation-delay:-' + (now() - f.at).toFixed(2) + 's"></i></s>' : '') + '</div>' + (s.hc && f.tap ? sparkHTML(10, cx - 24, cy - 14, 48, 34, 28) : '');
    var box = el.firstChild, tail = box.firstChild, w = box.offsetWidth, h = box.offsetHeight;
    /* dymek nad polem (przy stawianiu wyżej, nad budowlą); gdy nad polem brak miejsca, obok niego */
    var minTop = f.tap ? 35 : 36, top = cy - 28 - (f.tap ? 0 : 14) - h, left, where = 'under';              // nie wyżej niż pasek u góry
    if (top >= minTop) {
      left = clamp(cx - w / 2, 6, L.w - w - 6);
      tail.style.left = clamp(cx - left, 12, w - 12) + 'px';
    } else {
      left = cx + 28; where = 'right';
      if (left + w > L.w - 6) { left = cx - 28 - w; where = 'left'; }
      top = clamp(cy - h / 2, minTop, L.h - h - 6);
      tail.style.top = clamp(cy - top, 11, h - 11) + 'px';
    }
    box.classList.add(where);
    box.style.left = left + 'px'; box.style.top = top + 'px';
    if (s.hc) box.insertAdjacentHTML('beforeend', sparkHTML(11, 0, -9, w - 4, 8, 26));
  }
  /* każde nowe stuknięcie zamyka poprzedni dymek (stuknięcie w pole pokaże następny) */
  document.addEventListener('pointerdown', function () { fieldPop = null; }, true);

  /* Android: przytrzymanie dolnej krawędzi ekranu 0,3 s pokazuje pasek nawigacji (potem jedno przesunięcie w górę minimalizuje grę);
     gra jest na pełnym ekranie, więc pierwsze przesunięcie od dołu inaczej tylko odsłaniałoby paski */
  var NAV_ZONE = 36, NAV_HOLD = 300, navTimer = null, navAt = null;
  function navStop() { clearTimeout(navTimer); navTimer = null; navAt = null; }
  document.addEventListener('pointerdown', function (ev) {
    navStop();
    if (!APP || !window.BibApp.nav || ev.clientY < window.innerHeight - NAV_ZONE) return;
    navAt = { x: ev.clientX, y: ev.clientY, id: ev.pointerId };
    navTimer = setTimeout(function () { navTimer = null; try { window.BibApp.nav(); } catch (e) { } }, NAV_HOLD);
  }, true);
  document.addEventListener('pointermove', function (ev) {
    if (navAt && ev.pointerId === navAt.id && Math.abs(ev.clientX - navAt.x) + Math.abs(ev.clientY - navAt.y) > 14) navStop();
  }, true);
  ['pointerup', 'pointercancel'].forEach(function (t) { document.addEventListener(t, function (ev) { if (navAt && ev.pointerId === navAt.id) navStop(); }, true); });

  /* ---------- samouczek (szkic 14) i ostrzeżenie Hardcore o zegarze (szkic O2) ---------- */
  /* Samouczek tylko poza Hardcore. Na starcie nowej gry: przycisk fali, pola specjalne, zamek i kółko „Wieże”. Budowle
     i umiejętności dopiero po pierwszej budowli i pierwszej umiejętności. Każda część raz; niepokazana czeka na następną grę.
     W Hardcore samouczka nie ma, jest jedno ostrzeżenie, a zegar rusza po „Rozumiem”. Gra w tym czasie stoi. */
  var TUT = 'bib-demo2-tutorial', tut = { on: true, basic: false, tower: false, skill: false, hc: false };
  var tour = null, tourGame = false, tourDue = null, TOUR_GUARD = 0.4;
  function loadTut() {
    try { var v = JSON.parse(fetchStore(TUT) || 'null'); if (v) Object.keys(tut).forEach(function (k) { if (typeof v[k] === 'boolean') tut[k] = v[k]; }); } catch (e) { }
  }
  function saveTut() { store(TUT, JSON.stringify(tut)); }
  /* przełącznik w menu: czy następna gra zacznie się samouczkiem */
  function tutNext() { return tut.on && !tut.basic; }
  function toggleTut() {
    if (tutNext()) tut.on = false;
    else { tut.on = true; tut.basic = tut.tower = tut.skill = false; }   // ponowne włączenie powtarza cały samouczek
    saveTut();
  }
  function pendingTour(s) {
    if (s.hc) return tut.hc ? null : 'hcwarn';
    if (!tut.on) return null;
    if (!tut.basic) return tourGame ? 'basic' : null;
    if (!tut.tower && s.towers.length) return 'tower';
    if (!tut.skill && s.abil.length) return 'skill';
    return null;
  }
  /* okienko czeka, aż nic się nie dzieje: żadnego okna, panelu, pauzy, przeciągania ani trzymanego palca */
  function checkTour() {
    var s = S();
    if (tour) { if (!s || modal || s.result) closeTour(); return; }
    var free = s && !modal && !s.result && !sel && !isOpen() && w2.state === 'idle' && !isPlacing() && !(tip && !tip.hover) && !drag && !aim && !press && !POLA.aktywna();
    var kind = free ? pendingTour(s) : null;
    if (!kind) { tourDue = null; return; }
    if (!tourDue || tourDue.kind !== kind) { tourDue = { kind: kind, at: now() + (kind === 'tower' ? 0.6 : 0.25) }; return; }
    if (now() >= tourDue.at) openTour(kind);
  }
  function openTour(kind) {
    tourDue = null; holdCancel(); sortEnd(); setDrawer(false); fieldPop = null; burst = null;
    hoverSet(null); if (tip) closeTip();          // opis po najechaniu (tryb PC) nie zostaje pod samouczkiem
    $('hint').className = '';
    updatePanel();
    tour = { kind: kind, since: now() };
    renderTour();
    say('tap', 'pick');
  }
  /* done: gracz potwierdził, więc ta część nie wróci */
  function closeTour(done) {
    if (!tour) return;
    if (done) { tut[tour.kind === 'hcwarn' ? 'hc' : tour.kind] = true; saveTut(); wall = Date.now(); }
    tour = null;
    $('tour').className = '';
    $('tour').innerHTML = '';
  }
  function stageBox(el) {
    var r = el.getBoundingClientRect(), a = toStage(r.left, r.top), b = toStage(r.right, r.bottom);
    return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
  }
  /* jedno podświetlenie obejmujące kilka przycisków (tryb PC: kolumna wież, umiejętności, fala z prędkością) */
  function groupHole(ids, pad, below) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    ids.forEach(function (id) { var q = stageBox($(id)); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x + q.w); y1 = Math.max(y1, q.y + q.h); });
    x0 = Math.max(2, x0 - pad); y0 = Math.max(2, y0 - pad);
    return { x: x0, y: y0, w: Math.min(L.w - 2, x1 + pad) - x0, h: Math.min(L.h - 2, y1 + pad + (below || 0)) - y0 };
  }
  function circleHole(x, y, r) { return { x: x - r, y: y - r, w: 2 * r, h: 2 * r, round: true }; }
  /* prostokąt podany w jednostkach planszy, przycięty do ekranu */
  function boardHole(x0, y0, x1, y1) {
    var a = clamp(L.bx + x0 * L.k, 2, L.w - 2), b = clamp(L.by + y0 * L.k, 2, L.h - 2);
    return { x: a, y: b, w: clamp(L.bx + x1 * L.k, 2, L.w - 2) - a, h: clamp(L.by + y1 * L.k, 2, L.h - 2) - b };
  }
  function tourItems(kind) {
    var s = S();
    if (kind === 'tower') {
      var t = s.towers[s.towers.length - 1], box = null;
      GAME.footprint(t).forEach(function (p) {
        var q = [sx(p[0]) - 42, sy(p[1]) - 68, sx(p[0]) + 42, sy(p[1]) + 38];
        box = box ? [Math.min(box[0], q[0]), Math.min(box[1], q[1]), Math.max(box[2], q[2]), Math.max(box[3], q[3])] : q;
      });
      return [{ id: 'tower', title: 'Wieże i brama', text: pcShown ? 'kliknij: ulepszenia<br>U ulepsz · S sprzedaj' : 'liczby i ulepszenia', holes: [boardHole(box[0], box[1], box[2], box[3])] }];
    }
    if (kind === 'skill' && pcShown) return [{ id: 'skill', title: 'Umiejętności', text: 'kliknij albo Q, W, E<br>przeciągnij na inną: zamiana', holes: [groupHole([0, 1, 2].map(function (i) { return 'pcs-' + i; }), 5)] }];
    if (kind === 'skill') {
      var first = stageBox($('sk-0')), last = stageBox($('sk-' + (DATA.ABILITY_SLOTS - 1))), x = Math.max(2, first.x - 6);
      return [{ id: 'skill', title: 'Umiejętności', text: 'co robią<br>0,5 s i przeciągnij: zamiana', holes: [{ x: x, y: first.y - 6, w: first.x + first.w + 6 - x, h: last.y + last.h - first.y + 12 }] }];
    }
    var m = castleMid(), items;
    var fields = fieldPair().map(function (a) { return circleHole(L.bx + sx(a[0]) * L.k, L.by + sy(a[1]) * L.k, 50 * L.k); });
    if (pcShown) items = [
      { id: 'towers', title: 'Wieże', text: 'przeciągnij na planszę<br>albo klawisze 1–5 i klik w pole', holes: [groupHole(types().map(function (t) { return 'pct-' + t; }), 5, 9)] },
      { id: 'go', title: 'Fala i prędkość', text: 'Spacja: start i pauza<br>Tab: prędkość', holes: [groupHole(['pcspd', 'pcgo'], 4, 5)] }
    ];
    else {
      var go = stageBox($('go')), tw = stageBox($('twbtn'));
      items = [
        { id: 'go', title: 'Przycisk fali', text: 'pauza i menu', holes: [circleHole(go.x + go.w / 2, go.y + go.h / 2, go.w / 2 + 3)] },
        { id: 'towers', title: 'Pasek wież', text: 'po otwarciu: cena i liczby', holes: [circleHole(tw.x + tw.w / 2, tw.y + tw.h / 2, tw.w / 2 + 3)] }
      ];
    }
    items.push({ id: 'castle', title: 'Bastion', text: 'HP, poziom, cechy', holes: [boardHole(m.x - 86, m.y - 92, m.x + 86, m.y + 84)] });
    if (fields.length) items.push({ id: 'field', title: 'Pole specjalne i przeszkoda', text: 'wystarczy stuknąć', holes: fields, fork: fields.length === 2 });
    return items;
  }
  /* para do samouczka: pole z premią i przeszkoda (głaz) leżące najbliżej siebie; przy remisie ta bliżej lewej części mapy */
  function fieldPair() {
    var all = S().fields, keys = Object.keys(all), best = null;
    function cell(k) { return k.split(',').map(Number); }
    var special = keys.filter(function (k) { var a = cell(k); return !isObstacle(all[k]) && !GAME.towerAt(a[0], a[1]); });
    var rocks = keys.filter(function (k) { return isObstacle(all[k]); });
    special.forEach(function (a) {
      rocks.forEach(function (b) {
        var p = cell(a), q = cell(b), d = Math.hypot(p[0] - q[0], p[1] - q[1]) + Math.abs(p[0] - 6) * 0.001;
        if (!best || d < best.d) best = { d: d, cells: [p, q] };
      });
    });
    return best ? best.cells : special.concat(rocks).slice(0, 1).map(cell);
  }
  function overlap(a, b, gap) {
    return Math.max(0, Math.min(a.x + a.w + gap, b.x + b.w) - Math.max(a.x - gap, b.x)) * Math.max(0, Math.min(a.y + a.h + gap, b.y + b.h) - Math.max(a.y - gap, b.y));
  }
  function covered(rect, taken) { return taken.reduce(function (sum, q) { return sum + overlap(rect, q, 5); }, 0); }
  /* miejsce na etykietę: przeszukuje cały ekran. Etykieta nie może niczego zasłaniać, a z wolnych miejsc wygrywa to
     z krótką, prostą strzałką, która nie przecina innych podświetleń ani etykiet. */
  function placeTag(holes, w, h, taken, others) {
    var best = null;
    holes.forEach(function (hole) {
      var cx = hole.x + hole.w / 2, cy = hole.y + hole.h / 2, blockers = others.filter(function (q) { return q !== hole; });
      for (var y = 6; y <= L.h - h - 6; y += 6) for (var x = 6; x <= L.w - w - 6; x += 8) {
        var q = { x: x, y: y, w: w, h: h }, e = arrowEnds(q, hole), length = Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
        if (length > 200 || (best && length >= best.score)) continue;
        if (overlap(q, hole, 16)) continue;                                  // między etykietą a celem musi zmieścić się strzałka
        var bad = covered(q, taken);
        var score = (bad ? 100000 + bad : 0) + length + 0.6 * Math.min(Math.abs(e.x2 - e.x1), Math.abs(e.y2 - e.y1));
        if (best && score >= best.score) continue;
        for (var i = 1; i < 8; i++) {
          var px = e.x1 + (e.x2 - e.x1) * i / 8, py = e.y1 + (e.y2 - e.y1) * i / 8;
          if (blockers.some(function (b) { return px > b.x - 3 && px < b.x + b.w + 3 && py > b.y - 3 && py < b.y + b.h + 3; })) score += 25;
        }
        if (!best || score < best.score) best = { rect: q, hole: hole, score: score };
      }
    });
    return best || { rect: { x: 6, y: 6, w: w, h: h }, hole: holes[0] };
  }
  /* skąd i dokąd biegnie strzałka: od brzegu etykiety do brzegu podświetlonej rzeczy */
  function arrowEnds(tag, hole) {
    var cx = hole.x + hole.w / 2, cy = hole.y + hole.h / 2;
    var x1 = clamp(cx, tag.x + 8, tag.x + tag.w - 8), y1 = clamp(cy, tag.y, tag.y + tag.h), x2, y2;
    if (y1 > tag.y && y1 < tag.y + tag.h) x1 = cx < tag.x ? tag.x : cx > tag.x + tag.w ? tag.x + tag.w : x1;
    if (hole.round) {
      var d = Math.hypot(x1 - cx, y1 - cy) || 1, r = hole.w / 2 + 4;
      x2 = cx + (x1 - cx) / d * r; y2 = cy + (y1 - cy) / d * r;
    } else if (Math.abs(cy - y1) / hole.h >= Math.abs(cx - x1) / hole.w) {      // prostokąt: strzałka trafia w bok, nie w narożnik
      x2 = clamp(x1, hole.x + 14, hole.x + hole.w - 14); y2 = y1 < cy ? hole.y - 4 : hole.y + hole.h + 4;
    } else {
      y2 = clamp(y1, hole.y + 14, hole.y + hole.h - 14); x2 = x1 < cx ? hole.x - 4 : hole.x + hole.w + 4;
    }
    return { x1: x1, y1: y1, x2: x2, y2: y2 };
  }
  /* rozwidlona linia (szkic S2): krótki pień od etykiety i dwie wygięte strzałki, po jednej do każdej z dwóch rzeczy.
     side mówi, po której stronie pary stoi etykieta. */
  function forkShape(tag, side, holes) {
    var from = { x: side === 'left' ? tag.x + tag.w : side === 'right' ? tag.x : tag.x + tag.w / 2, y: side === 'above' ? tag.y + tag.h : side === 'below' ? tag.y : tag.y + tag.h / 2 };
    var ends = holes.map(function (h) { return { x: h.x + h.w / 2, y: h.y + h.h / 2, r: h.w / 2 }; });
    var mid = { x: (ends[0].x + ends[1].x) / 2, y: (ends[0].y + ends[1].y) / 2 };
    function toward(a, b, d) { var n = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: a.x + (b.x - a.x) / n * d, y: a.y + (b.y - a.y) / n * d }; }
    var node = toward(from, mid, Math.min(22, Math.hypot(mid.x - from.x, mid.y - from.y) * 0.4));
    return { from: from, mid: mid, node: node, branches: ends.map(function (t) {
      return { c1: { x: node.x + (node.x - from.x) * 1.2, y: node.y + (node.y - from.y) * 1.2 }, c2: toward(t, node, t.r + 30), end: toward(t, node, t.r + 4) };
    }) };
  }
  function placeFork(holes, w, h, taken) {
    var best = null, r = holes[0].w / 2;
    var xs = holes.map(function (q) { return q.x + r; }), ys = holes.map(function (q) { return q.y + r; });
    var minX = Math.min(xs[0], xs[1]) - r - 30, maxX = Math.max(xs[0], xs[1]) + r + 30, minY = Math.min(ys[0], ys[1]) - r - 30, maxY = Math.max(ys[0], ys[1]) + r + 30;
    for (var y = 6; y <= L.h - h - 6; y += 6) for (var x = 6; x <= L.w - w - 6; x += 8) {
      var side = x + w <= minX ? 'left' : x >= maxX ? 'right' : y + h <= minY ? 'above' : y >= maxY ? 'below' : null;
      if (!side) continue;
      var q = { x: x, y: y, w: w, h: h }, f = forkShape(q, side, holes), flat = side === 'left' || side === 'right';
      var reach = Math.hypot(f.mid.x - f.from.x, f.mid.y - f.from.y), skew = Math.abs(flat ? f.from.y - f.mid.y : f.from.x - f.mid.x);
      if (reach > 260 || skew > (flat ? 50 : 80)) continue;
      var bad = covered(q, taken);
      var score = (bad ? 100000 + bad : 0) + reach + 1.2 * skew + { left: 0, right: 4, above: 10, below: 10 }[side];
      if (best && score >= best.score) continue;
      f.branches.forEach(function (br, i) {                             // gałąź nie może przecinać innych podświetleń ani etykiet
        for (var k = 1; k <= 9; k++) {
          var t = k / 10, u = 1 - t;
          var px = u * u * u * f.node.x + 3 * u * u * t * br.c1.x + 3 * u * t * t * br.c2.x + t * t * t * br.end.x;
          var py = u * u * u * f.node.y + 3 * u * u * t * br.c1.y + 3 * u * t * t * br.c2.y + t * t * t * br.end.y;
          if (taken.some(function (b) { return b !== holes[i] && px > b.x - 3 && px < b.x + b.w + 3 && py > b.y - 3 && py < b.y + b.h + 3; })) score += 25;
        }
      });
      if (!best || score < best.score) best = { rect: q, side: side, score: score };
    }
    return best;
  }
  function forkArrows(tag, side, holes) {
    var f = forkShape(tag, side, holes);
    function at(p) { return p.x.toFixed(1) + ' ' + p.y.toFixed(1); }
    var path = 'M' + at(f.from) + 'L' + at(f.node);
    f.branches.forEach(function (br) {
      var a = Math.atan2(br.end.y - br.c2.y, br.end.x - br.c2.x);
      function barb(turn) { return at({ x: br.end.x - 10 * Math.cos(a + turn), y: br.end.y - 10 * Math.sin(a + turn) }); }
      path += 'M' + at(f.node) + 'C' + at(br.c1) + ' ' + at(br.c2) + ' ' + at(br.end) + 'M' + barb(0.5) + 'L' + at(br.end) + 'L' + barb(-0.5);
    });
    return arrowSVG(path, 'tarrow tfork');
  }
  function arrowSVG(path, cls) { return '<path class="' + cls + '" d="' + path + '" fill="none" stroke="#000b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="' + path + '" fill="none" stroke="#ffd23f" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function tagArrow(tag, hole) {
    var e = arrowEnds(tag, hole), x1 = e.x1, y1 = e.y1, x2 = e.x2, y2 = e.y2;
    var a = Math.atan2(y2 - y1, x2 - x1), tipX = function (turn) { return (x2 - 10 * Math.cos(a + turn)).toFixed(1) + ' ' + (y2 - 10 * Math.sin(a + turn)).toFixed(1); };
    return arrowSVG('M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + 'M' + tipX(0.5) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + 'L' + tipX(-0.5), 'tarrow');
  }
  function holeShape(h, attrs) { return '<rect x="' + h.x.toFixed(1) + '" y="' + h.y.toFixed(1) + '" width="' + h.w.toFixed(1) + '" height="' + h.h.toFixed(1) + '" rx="' + (h.round ? (h.w / 2).toFixed(1) : 14) + '" ' + attrs + '/>'; }
  function dimSVG(holes, color, opacity, edges, extra) {
    return '<svg width="' + L.w + '" height="' + L.h + '" viewBox="0 0 ' + L.w + ' ' + L.h + '"><mask id="tmask"><rect width="' + L.w + '" height="' + L.h + '" fill="#fff"/>' + holes.map(function (h) { return holeShape(h, 'fill="#000"'); }).join('') + '</mask>' +
      '<rect width="' + L.w + '" height="' + L.h + '" fill="' + color + '" opacity="' + opacity + '" mask="url(#tmask)"/>' + (edges ? holes.map(function (h) { return holeShape(h, 'class="thole" fill="none" stroke="#ffd23f" stroke-width="2.5"'); }).join('') : '') + (extra || '') + '</svg>';
  }
  function renderTour() {
    var el = $('tour');
    el.className = 'on' + (tour.kind === 'hcwarn' ? ' warn' : '');
    if (tour.kind === 'hcwarn') renderWarn(el); else renderMap(el, tour.kind);
  }
  function renderMap(el, kind) {
    var items = tourItems(kind), holes = [];
    items.forEach(function (it) { holes = holes.concat(it.holes); });
    el.innerHTML = '<div class="ttitle">' + (pcShown ? 'Najedź kursorem, żeby zobaczyć opis' : 'Przytrzymaj, żeby zobaczyć') + '</div>' + items.map(function (it) { return '<div class="ttag" data-for="' + it.id + '"><b>' + it.title + '</b>' + it.text + '</div>'; }).join('') +
      '<button class="tok" data-t="ok">' + (kind === 'basic' ? 'Zaczynam' : 'Rozumiem') + '</button>';
    var title = el.querySelector('.ttitle'), button = el.querySelector('.tok'), taken = holes.slice();
    /* tytuł u góry, przycisk u dołu; odsuwają się w bok, gdy trafiłyby w podświetloną rzecz */
    [[title, [10, 44, 78]], [button, [L.h - button.offsetHeight - 12, L.h - button.offsetHeight - 52, L.h - button.offsetHeight - 92]]].forEach(function (pair) {
      var node = pair[0], w = node.offsetWidth, h = node.offsetHeight, best = null;
      pair[1].some(function (y) {
        return [0, -80, 80, -150, 150, -220, 220, -290, 290, -360, 360].some(function (off) {
          var q = { x: clamp(L.w / 2 - w / 2 + off, 6, L.w - w - 6), y: y, w: w, h: h }, bad = covered(q, taken);
          if (!best || bad < best.bad) best = { rect: q, bad: bad };
          return bad === 0;
        });
      });
      node.style.left = best.rect.x + 'px'; node.style.top = best.rect.y + 'px';
      taken.push(best.rect);
    });
    var arrows = '';
    items.forEach(function (it) {
      var tag = el.querySelector('.ttag[data-for="' + it.id + '"]'), w = tag.offsetWidth, h = tag.offsetHeight;
      var fork = it.fork ? placeFork(it.holes, w, h, taken) : null, spot = fork || placeTag(it.holes, w, h, taken, taken);
      tag.style.left = spot.rect.x + 'px'; tag.style.top = spot.rect.y + 'px';
      taken.push(spot.rect);
      if (fork) arrows += forkArrows(spot.rect, fork.side, it.holes);
      else (it.fork ? it.holes : [spot.hole]).forEach(function (hole) { arrows += tagArrow(spot.rect, hole); });   // gdyby na rozwidlenie nie było miejsca: dwie proste strzałki
    });
    el.insertAdjacentHTML('afterbegin', dimSVG(holes, '#05080d', 0.72, true, arrows));
  }
  function renderWarn(el) {
    var stats = stageBox($('stats')), time = stageBox($('hclock').parentNode);
    var ring = { x: time.x - 5, y: time.y - 2, w: time.w + 10, h: time.h + 4 }, endX = ring.x + ring.w / 2, endY = ring.y + ring.h + 6;
    var left = clamp(endX - 78, 8, L.w - 400), top = Math.max(110, endY + 60), fromX = left + 126, fromY = top - 3;
    var path = 'M' + fromX + ' ' + fromY + 'C' + (fromX - 26) + ' ' + (fromY - 8) + ' ' + (endX + 4) + ' ' + (endY + 50) + ' ' + endX + ' ' + endY + 'M' + (endX - 9) + ' ' + (endY + 15) + 'L' + endX + ' ' + endY + 'L' + (endX + 11) + ' ' + (endY + 13);
    el.innerHTML = dimSVG([{ x: stats.x, y: stats.y, w: stats.w, h: stats.h }], '#0a0300', 0.72, false, '<path d="' + path + '" fill="none" stroke="#ffb02e" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 5px #ff6a00)"/>') +
      '<i class="wring" style="left:' + ring.x + 'px;top:' + ring.y + 'px;width:' + ring.w + 'px;height:' + ring.h + 'px"></i>' +
      sparkHTML(22, endX - 58, endY + 12, 128, 66, 34) +
      '<div class="wcard" style="left:' + left + 'px;top:' + top + 'px"><span class="fire">Hardcore: zegar nie czeka</span><p>Czas do rankingu nie staje przy pauzie, opisach ani oknach.</p><small>Staje tylko w menu głównym i po zamknięciu gry.</small><button class="wok" data-t="ok">Rozumiem</button></div>';
  }
  $('tour').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-t]');
    if (!b || !tour || now() - tour.since < TOUR_GUARD) return;     // stuknięcie z gry nie zamyka okienka, które właśnie się pojawiło
    say('tap');
    closeTour(true);
    updatePanel();
  });

  /* ---------- zgłaszanie błędów (przycisk B2, formularz F2b) ---------- */
  /* Przycisk po prawej u góry: menu główne, menu przycisku fali i pierwszy ekran po grze. Formularz leży nad wszystkim
     i nie zmienia ekranu pod spodem, więc „wstecz” wraca dokładnie tam, skąd go otwarto. Gra w Hardcore nie zatrzymuje
     wtedy zegara. Wysyłamy opis, wersję, ekran i telefon, a z gry także jej dane; bez nicku i zrzutu ekranu. Wpisany
     tekst zostaje do wysłania albo do zamknięcia gry. Wysyła też wersja testowa i bez zgody na ranking: to osobna,
     świadoma wysyłka przyciskiem. */
  var BUG_WORDS = 3, BUG_MAX = 1000, BUG_GAP = 30;
  var bug = null, bugDraft = '', bugSentAt = -1e9, bugTimer = null, toastTimer = null;
  var BUG_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7.5a4 4 0 0 1 8 0z"/><rect x="7" y="8" width="10" height="12" rx="5"/><path d="M12 11v9M7 12H3.5M17 12h3.5M7.5 16.5 4.5 19M16.5 16.5 19.5 19M8 9 5 6.5M16 9l3-2.5M10 4.5 8.5 2.5M14 4.5l1.5-2"/></svg>';
  var BACK_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5M11.5 5.5 5 12l6.5 6.5"/></svg>';
  function bugPill() { return '<button class="bugpill" data-a="bug">' + BUG_ICO + 'Zgłoś błąd</button>'; }
  /* słowo to kawałek tekstu z literą albo cyfrą: same kropki się nie liczą */
  function wordCount(text) { return String(text).split(/\s+/).filter(function (w) { return /[0-9a-ząćęłńóśźż]/i.test(w); }).length; }
  function bugData(withGame) {
    var d = { version: DATA.VERSION, app: APP, screen: window.innerWidth + '×' + window.innerHeight + ' @' + (Math.round((window.devicePixelRatio || 1) * 100) / 100), device: String(navigator.userAgent).slice(0, 300) };
    var s = S();
    if (withGame && s) {
      d.play = { castle: s.f.id, diff: s.did, wave: Math.max(1, s.result ? s.wave : GAME.nextWave()), state: s.result || (s.phase === 'wave' ? 'fala w trakcie' : 'między falami'),
        towers: s.towers.map(function (t) { return [t.type, t.c, t.r, t.level || 0, t.path || '', t.mastery || '']; }), abil: s.abil.slice(), seed: s.seed, theme: s.theme.id, enemy: s.ef.id };
    }
    return d;
  }
  function bugChips(d) {
    var list = ['wersja gry', 'rozmiar ekranu', DEV + ' i przeglądarka'], g = d.play, s = S();
    if (g) list.push(s.f.n + ' · ' + DATA.DIFF[g.diff].n, 'fala ' + g.wave, 'wieże (' + g.towers.length + ')', 'umiejętności (' + g.abil.length + ')', 'numer mapy ' + g.seed + ' (motyw i wrogowie)');
    return list;
  }
  function openBug() {
    if (bug) return;
    var from = modal === 'main' ? 'menu' : modal === 'end' ? 'end' : S() && !modal && isOpen() ? 'game' : null;
    if (!from) return;
    holdCancel(); closeTip(); sortEnd(); aim = null; fieldPop = null; burst = null;
    var data = bugData(from !== 'menu'), sv = savedData();
    bug = { from: from, data: data, hc: from === 'menu' ? !!(sv && sv.hc) : !!(S() && S().hc) };
    var el = $('bugform'), running = from === 'game' && S().hc;
    el.innerHTML = (bug.hc ? emberHTML(34, 10, Math.round(L.w) - 20, 40, 372, 200) : '') +
      '<div class="bugcard"><div class="bughead"><button class="bugback" data-b="back" aria-label="Wstecz">' + BACK_ICO + '</button><span class="bugtitle">' + BUG_ICO + '<i>Zgłoś błąd</i></span>' +
      (running ? '<span class="bugclock">⏱ Zegar Hardcore idzie dalej, gdy piszesz</span>' : '') + '</div>' +
      '<div class="bugrow"><div class="bugfield"><textarea id="bugtext" maxlength="' + BUG_MAX + '" placeholder="Co się stało? Co było tuż przed tym?" aria-label="Opis błędu"></textarea><span class="bugcount"></span></div>' +
      '<button class="bugsend" data-b="send">Wyślij ➤</button></div>' +
      '<div class="bugwhat"><b>Wyślemy też:</b>' + bugChips(data).map(function (c) { return '<span>' + c + '</span>'; }).join('') + '</div>' +
      '<div class="bugnote">Zgłoszenie trafia do autora gry. Bez nicku i zrzutu ekranu.</div></div>';
    el.className = 'on' + (bug.hc ? ' hc' : '');
    var field = $('bugtext');
    field.value = bugDraft;
    field.addEventListener('input', function () { bugDraft = field.value; paintBug(); });
    paintBug();
    clearInterval(bugTimer);
    bugTimer = setInterval(paintBug, 500);           // odlicza przerwę między zgłoszeniami
    say('tap');
    ONLINE.flushBugs();                              // przy okazji wysyła to, co czekało
  }
  function paintBug() {
    if (!bug) return;
    var field = $('bugtext'), words = wordCount(field.value), wait = Math.ceil(BUG_GAP - (now() - bugSentAt)), left = BUG_WORDS - words, note = '';
    if (wait > 0) note = 'następne zgłoszenie za ' + wait + ' s';
    else if (field.value.trim() && left > 0) note = 'jeszcze ' + left + (left === 1 ? ' słowo' : ' słowa') + ' (min. ' + BUG_WORDS + ')';
    else if (field.value.length > BUG_MAX - 100) note = field.value.length + ' / ' + BUG_MAX;
    $('bugform').querySelector('.bugcount').textContent = note;
    $('bugform').querySelector('.bugsend').disabled = words < BUG_WORDS || wait > 0;
    field.classList.toggle('has', !!field.value);
  }
  function closeBug() {
    if (!bug) return;
    clearInterval(bugTimer);
    var field = $('bugtext');
    if (field) { bugDraft = field.value; field.blur(); }
    bug = null;
    $('bugform').className = '';
    $('bugform').innerHTML = '';
    ghostUntil = now() + 0.3;
    setTimeout(layout, 80);                          // klawiatura mogła w tym czasie zmienić rozmiar okna
  }
  function bugToast(ico, title, text, waiting, ms) {
    var el = $('bugtoast');
    el.innerHTML = '<i>' + ico + '</i><span><b>' + title + '</b><small>' + text + '</small></span>';
    el.className = 'on' + (waiting ? ' wait' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = ''; }, ms || 3500);
  }
  function sendBug() {
    var text = $('bugtext').value.replace(/[\x00-\x09\x0b-\x1f]/g, ' ').trim().slice(0, BUG_MAX);
    if (wordCount(text) < BUG_WORDS || now() - bugSentAt < BUG_GAP) return;
    var record = { kind: 'bug', game: 'ostatni-bastion-demo', id: ONLINE.newId(), text: text }, data = bug.data;
    Object.keys(data).forEach(function (k) { record[k] = data[k]; });
    ONLINE.addBug(record);
    bugSentAt = now();
    $('bugtext').value = ''; bugDraft = '';
    closeBug();
    say('done', true);
    bugToast('📨', 'Wysyłam…', 'Chwila.', true, 20000);
    ONLINE.flushBugs().then(function (r) {
      if (r.sent.indexOf(record.id) >= 0) bugToast('✅', 'Wysłane. Dziękujemy!', 'Zgłoszenie dotarło do autora gry.', false);
      else if (r.error === 'offline') bugToast('📶', 'Brak internetu', 'Zgłoszenie czeka ' + DEV_IN + ' i wyśle się samo.', true, 4500);
      else bugToast('⏳', 'Zgłoszenie czeka ' + DEV_IN, 'Wyśle się samo, gdy serwer będzie gotowy.', true, 4500);
    });
  }
  $('bugform').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-b]');
    if (!b || !bug || b.disabled) return;
    say('tap');
    if (b.getAttribute('data-b') === 'back') closeBug(); else sendBug();
  });
  $('bugbtn').innerHTML = BUG_ICO + 'Zgłoś błąd';
  $('bugbtn').addEventListener('click', openBug);

  /* ---------- sterowanie planszą ---------- */
  function setFinger(ev) { var p = toStage(ev.clientX, ev.clientY); finger = { x: p.x, y: p.y, cx: ev.clientX, cy: ev.clientY }; }
  function canControl() { return !modal && S() && w2.state !== 'open' && !sel && !(tip && !tip.hover) && !tour && !bug; }
  function tryBuild(type, cell) {
    var lack = GAME.buildState(type), why = lack || GAME.placeState(type, cell.c, cell.r);
    if (why) {
      var block = lack ? null : blockedBy(type, cell);
      if (block) stopPop(block.c, block.r); else hint(why);
      say('bad', true); return false;
    }
    var t = GAME.build(type, cell.c, cell.r);
    if (t) { persist(); say('build', true); }
    updatePanel();
    return !!t;
  }
  function typeInfo(type) { var d = type === 'legend' ? S().f.leg : DATA.TOWERS[type]; return tName(type) + ': ' + d.d; }
  /* Mysz: grą steruje tylko lewy przycisk. Prawy anuluje (zdarzenie contextmenu niżej), środkowy nic nie robi. Bez tego
     prawy przycisk nad planszą stawiał wybraną wieżę zamiast anulować budowanie, a na wieży otwierał jej panel. */
  window.addEventListener('pointerdown', function (ev) { if (ev.pointerType === 'mouse' && ev.button > 0) ev.stopPropagation(); }, true);
  var CLICK_FAST = 0.25;
  function buttonDown(ev) {
    if (!canControl()) return;
    var type = ev.currentTarget.getAttribute('data-type');
    drag = { type: type, x: ev.clientX, y: ev.clientY, moved: false, touch: ev.pointerType !== 'mouse', id: ev.pointerId, at: now() };
    var button = ev.currentTarget;
    holdStart(ev, function () { return shopTip(type, button); }, TOWER_HOLD, elementAt(button, 50));
    try { button.releasePointerCapture(ev.pointerId); } catch (e) { }
    ev.preventDefault();
  }
  /* Przyciski leżą na mapie, więc na części ekranów któryś zasłania wieżę. Między falami stuknięcie dokładnie w pole
     z wieżą wybiera wieżę (i nie uruchamia np. fali); reszta przycisku działa jak zwykle. */
  document.addEventListener('pointerdown', function (ev) {
    if (!canControl() || S().phase !== 'build' || buildType || !ev.target.closest) return;
    if (!ev.target.closest('#go,#twbtn,#boss,.sk')) return;
    aim = null;
    var cell = cellAt(ev.clientX, ev.clientY), t = cell && GAME.towerAt(cell.c, cell.r);
    if (!t) return;
    ev.stopPropagation(); ev.preventDefault();
    setFinger(ev);
    drag = { tower: t, routed: true, x: ev.clientX, y: ev.clientY, moved: false, touch: ev.pointerType !== 'mouse', id: ev.pointerId };
    holdStart(ev, boardTip(cell, t), TOWER_HOLD, boardPoint(t));
  }, true);
  $('twbtn').addEventListener('click', function () { if (canControl()) { say('tap'); setDrawer(!drawerOpen); } });
  cv.addEventListener('pointerdown', function (ev) {
    if (!canControl()) return;
    if (drawerOpen) setDrawer(false);
    var cell = cellAt(ev.clientX, ev.clientY);
    if (buildType && overCancel(toStage(ev.clientX, ev.clientY))) {     // tryb stukania: puszczenie w rogu anuluje
      ev.preventDefault(); setFinger(ev); hover = null;
      drag = { place: true, type: buildType, x: ev.clientX, y: ev.clientY, moved: false, touch: ev.pointerType !== 'mouse', id: ev.pointerId };
      return;
    }
    if (!cell) return;
    ev.preventDefault();
    setFinger(ev);
    if (buildType) { hover = cell; drag = { place: true, type: buildType, x: ev.clientX, y: ev.clientY, moved: false, touch: ev.pointerType !== 'mouse', id: ev.pointerId }; return; }
    var t = GAME.towerAt(cell.c, cell.r);
    if (!t) {                         // wysoka wieża z pola poniżej zasłania to pole: stuknięcie w jej górę też ją wybiera
      var under = GAME.towerAt(cell.c, cell.r + 1);
      if (under) t = under;
    }
    /* stuknięcie w puste pole specjalne od razu pokazuje dymek, nawet gdy wieża z pola poniżej sięga na nie swoim
       czubkiem (tę wieżę wciąż można stąd przeciągnąć, a panel otwiera stuknięcie w jej pole) */
    var own = GAME.towerAt(cell.c, cell.r), field = !own && S().fields[cell.c + ',' + cell.r];
    var held = own || (field ? null : t), make = boardTip(cell, held);
    if (make) holdStart(ev, make, TOWER_HOLD, boardPoint(held));
    if (t) drag = { tower: t, field: !!field, x: ev.clientX, y: ev.clientY, moved: false, touch: ev.pointerType !== 'mouse', id: ev.pointerId };
    if (field) showField(cell.c, cell.r);
  });
  document.addEventListener('pointermove', sortMove);
  document.addEventListener('pointerup', sortUp);
  document.addEventListener('pointercancel', sortEnd);
  document.addEventListener('pointermove', aimMove);
  document.addEventListener('pointerup', aimUp);
  document.addEventListener('pointercancel', function () { aim = null; });
  document.addEventListener('pointermove', function (ev) {
    if (!canControl()) return;
    if (drag && ev.pointerId === drag.id) {
      setFinger(ev);
      if (!drag.moved && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) > 10) {
        if (drag.tower && S().phase !== 'build') { hint('Wieże można przestawiać tylko między falami'); drag = null; return; }
        if (drag.type && !drag.place) { var why = GAME.buildState(drag.type); if (why) { hint(why); drag = null; return; } buildType = null; }
        drag.moved = true;
        updatePlacing();
        SFX.buzz('pick');
      }
      if (drag.moved) {
        var inCorner = overCancel(finger);
        hover = inCorner ? null : cellAt(ev.clientX, ev.clientY, drag.touch);
        if (inCorner && !drag.inCorner) SFX.buzz('corner');                 // znak, że puszczenie teraz anuluje
        drag.inCorner = inCorner;
      }
    } else if (buildType && ev.pointerType === 'mouse') hover = cellAt(ev.clientX, ev.clientY);
  });
  document.addEventListener('pointerup', function (ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    var d = drag;
    setFinger(ev);
    /* Telefon wysyła po puszczeniu palca jeszcze "kliknięcie" w to, co właśnie się pojawiło (panel, HUD): ignorujemy je. */
    if (d.touch || d.routed) ghostUntil = now() + 0.45;
    /* Mysz: wciśnięcie przycisku wieży i puszczenie w ciągu chwili to kliknięcie (wybór wieży), nawet gdy ręka drgnęła albo
       kursor zdążył zjechać na planszę. Dopiero dłuższe przeciągnięcie stawia wieżę tam, gdzie się ją puści. */
    if (d.moved && d.type && !d.place && !d.touch && now() - d.at < CLICK_FAST) d.moved = false;
    var cell = d.moved ? (overCancel(finger) ? null : cellAt(ev.clientX, ev.clientY, d.touch)) : cellAt(ev.clientX, ev.clientY);
    drag = null;
    if (modal || !S()) return;
    var cancelled = (d.moved || d.place) && overCancel(finger);
    if (cancelled) SFX.buzz('cancel');
    if (d.place) {                    // tryb „stuknij wieżę, potem pole”
      if (cancelled) buildType = null;
      else if (cell && tryBuild(d.type, cell)) buildType = null;
      hover = null;
    } else if (d.type) {
      if (d.moved) {
        if (cell) tryBuild(d.type, cell);
        hover = null; buildType = null;
        setDrawer(false);
      } else {
        var why = GAME.buildState(d.type);
        if (why) { hint(why + ' · ' + typeInfo(d.type), 3200); buildType = null; }
        else { setDrawer(false); buildType = d.type; hover = null; hint(typeInfo(d.type) + '. ' + (PC ? 'Kliknij' : 'Stuknij') + ' pole albo przeciągnij.', 3000); }
      }
    } else if (d.tower) {
      if (d.moved) {
        if (cell) {
          var bad = GAME.placeState(d.tower.type, cell.c, cell.r, d.tower);
          if (bad) { var stop = blockedBy(d.tower.type, cell, d.tower); if (stop) stopPop(stop.c, stop.r); else hint(bad); say('bad', true); } else if (GAME.move(d.tower, cell.c, cell.r)) { persist(); say('build', true); }
        }
        hover = null;
      } else if (!d.field) select(d.tower);
    }
    updatePlacing();
    updatePanel();
  });
  document.addEventListener('pointercancel', function () { drag = null; hover = null; });
  document.addEventListener('click', function (ev) { if (now() < ghostUntil) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  $('star').addEventListener('click', function () { if (canControl()) castleScreen(); });
  $('boss').addEventListener('click', function () { var b = GAME.nextBoss(); if (b) hint('Fala ' + b.wave + ': ' + b.name + '. ' + b.d + (b.resist ? ' Odporny na: ' + b.resist + ' (35% mniej obrażeń).' : ''), 4500); });
  $('rotok').addEventListener('click', function () { $('rot').className = ''; setTimeout(layout, 50); });
  document.addEventListener('keydown', function (ev) {
    if (bug) { if (ev.key === 'Escape') closeBug(); return; }
    if (modal) {
      if (ev.key === 'Escape') {
        if (modal === 'exitask') exitStay();
        else if (modal === 'castle' || modal === 'confirm' || modal === 'start') hide();
        else if (modal === 'main') askNew(false);
        else if (modal === 'help') settingsScreen();
        else if (modal === 'menu' || modal === 'settings' || modal === 'authors' || modal === 'rank') mainMenu();
      } else if (PC && modal === 'start' && (ev.key === 'Enter' || ev.key === ' ')) {       // okno przed grą: jak klik w „Do boju”
        ev.preventDefault();
        var fight = $('box').querySelector('[data-a="close"]');
        if (fight) fight.click();
      }
      return;
    }
    if (!S()) return;
    if (POLA.aktywna()) {              // meteory: zwykły klawisz tylko je pomija; skróty przeglądarki (F5, F11, Ctrl+…) działają dalej
      if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && (ev.key.length === 1 || ev.key === 'Enter' || ev.key === 'Escape')) { ev.preventDefault(); fallSkip(); }
      return;
    }
    if (tour) { if ((ev.key === 'Escape' || ev.key === 'Enter' || (PC && ev.key === ' ')) && now() - tour.since >= TOUR_GUARD) { ev.preventDefault(); closeTour(true); updatePanel(); } return; }
    if (tip && tip.hover) closeTip();
    if (tip) { if (ev.key === 'Escape') closeTip(); return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === 'Escape' && pcCancel()) return;
    if (pcShown && ev.key !== 'Escape' && pcKey(ev)) { updatePanel(); return; }
    if (ev.key === 'Escape') {
      if (sel) closeU5(); else if (drawerOpen) setDrawer(false); else if (buildType) { buildType = null; hover = null; } else if (isOpen()) setW2('idle'); else openMenu();
    } else if (!canControl()) return;
    else if (ev.key === ' ') { ev.preventDefault(); startWave(); }
    else if (ev.key === 'q' || ev.key === 'e' || ev.key === 'r') { var kid = S().abil['qer'.indexOf(ev.key)]; if (kid) GAME.skill(kid); }
    else { var n = parseInt(ev.key, 10); if (n >= 1 && n <= 5) { var type = types()[n - 1], why = GAME.buildState(type); if (why) hint(why); else buildType = type; } }
    updatePanel();
  });
  document.addEventListener('contextmenu', function (ev) { if (ev.target && ev.target.id === 'bugtext') return; ev.preventDefault(); if (!pcCancel()) { if (buildType) SFX.buzz('cancel'); buildType = null; hover = null; if (S()) { updatePlacing(); updatePanel(); } } });   // w polu opisu działa „wklej”
  window.addEventListener('resize', layout);
  /* Aplikacja schodzi w tło: zapisz, wstrzymaj grę i dźwięk. */
  function appPause() {
    closeTip();
    holdCancel(); burst = null;
    aim = null;
    tickClock(); saveClock();
    if (S() && !S().result && !inMenu()) persist();
    if (S() && !modal && !S().result && !sel && !isOpen() && !tour) openMenu();      // samouczek i tak zatrzymuje grę
    SFX.suspend();
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) appPause(); else awake = null; });
  window.addEventListener('pagehide', appPause);
  window.addEventListener('online', function () { if (net() && cfg.share === true) ONLINE.flush(); ONLINE.flushBugs(); netAt = 0; });
  ['pointerdown', 'pointerup', 'keydown'].forEach(function (n) { document.addEventListener(n, function () { SFX.unlock(); }, true); });
  /* Przycisk „Wstecz” w Androidzie (wariant K5): w grze tylko pauzuje i nic więcej. Nie wznawia, nie wychodzi do menu
     i nie zamyka aplikacji; wznawia przycisk fali, a do menu prowadzi kółko „Menu”. */
  function back() {
    if (bug) { closeBug(); return 'ok'; }          // jak żółta strzałka
    if (tip) { closeTip(); return 'ok'; }
    if (tour) return 'ok';
    if (S() && !modal && !S().result && !isOpen()) { openMenu(); updatePlacing(); updatePanel(); }
    return 'ok';
  }

  /* ---------- pętla ---------- */
  var last = 0, panelT = 0, lastPhase = null, lastBanner = null;
  function frame(ts) {
    var dt = Math.min(0.1, (ts - last) / 1000 || 0);
    last = ts; clock += dt;
    tickClock();
    tickW2();
    var s = S();
    /* gra stoi, gdy otwarte jest okno, menu przycisku fali albo panel wieży */
    if (tip && (modal || !s || s.result || sel)) closeTip();
    if (PC && pcWanted() !== pcShown) layout();          // przyciski trybu PC pojawiają się z grą i znikają w menu oraz po grze
    if (PC) document.body.classList.toggle('pcm', inMenu() || !!(s && s.result));     // w menu i po grze na komputerze nie prześwitują przyciski z telefonu
    if (PC && s && !ground && !inMenu()) { buildGround(); baseDirty = true; }
    if (s && !modal && !s.result && !isOpen() && !sel && !tour && !(tip && !tip.hover && !s.hc)) {      // opis wieży zatrzymuje grę, ale nie w Hardcore
      var left = dt * speed;
      while (left > 1e-6) { var step = Math.min(1 / 30, left); GAME.update(step); left -= step; if (s.result) break; }
    }
    if (s) {
      if (lastPhase === 'wave' && s.phase === 'build' && !s.result) { persist(); waveDone(); say('done', true); }
      lastPhase = s.phase;
      if (s.banner && s.banner !== lastBanner && !modal) { lastBanner = s.banner; var msg = s.banner.text; setTimeout(function () { if (!modal) hint(msg, 3200); }, 1100); }
      if (sel && s.towers.indexOf(sel) < 0) closeU5();
      while (s.ev.length) { var cueName = s.ev.shift(); say(cueName); if (cueName === 'hurt' || cueName === 'boss') SFX.buzz(cueName); }
      if (s.result && !s.ended) { s.ended = true; endScreen(); }     // raz na grę: wynik zapisuje się tylko raz
    }
    keepAwake(!!(s && !modal && !s.result));
    updatePlacing();
    updateAim();
    draw();
    panelT -= dt;
    if (panelT <= 0) { panelT = 0.15; if (s) updatePanel(); }
    checkTour();
    updateField();
    drawHold();
    rollStep(dt);
    if (POLA.aktywna()) { POLA.krok(dt); if (!POLA.aktywna()) fallEnd(); }
    requestAnimationFrame(frame);
  }

  if (document.fonts && document.fonts.load) document.fonts.load('700 38px BibMono');
  loadAssets(function () {
    try { var c0 = JSON.parse(fetchStore(SET) || 'null'); if (c0) { cfg.sound = c0.sound !== false; cfg.vib = c0.vib !== false; cfg.fx = c0.fx !== false; cfg.draw = c0.draw !== false; cfg.all = c0.all === true; cfg.speed = c0.speed === 2 || c0.speed === 3 ? c0.speed : 1; cfg.nick = cleanNick(c0.nick); cfg.shareV = c0.shareV === 2 ? 2 : 0; cfg.share = c0.share === false ? false : c0.share === true && cfg.shareV === 2 ? true : null; if (c0.share === true && cfg.share === null) ONLINE.clear(); } } catch (e) { }
    SFX.set(cfg.sound, cfg.vib);
    migrateRules();
    loadTut();
    if (APP) document.body.classList.add('app');
    try { var p = JSON.parse(fetchStore(PICK) || 'null'); if (p && p.diff && DATA.DIFF[p.diff]) { pick.diff = p.diff; pick.faction = p.faction; } } catch (e) { }
    layout();
    intro(0);
    if (net() && cfg.share === true) ONLINE.flush();
    ONLINE.flushBugs();
    requestAnimationFrame(frame);
  });
  /* ---------- tryb PC: HUD 9 „Minimalny” (wybór użytkownika 2026-12-03; zastąpił prawy panel z 2026-12-02) ----------
     Ten sam kod co na telefonie. Na komputerze (mysz) plansza ma cały ekran, a kolumnę umiejętności, kółko „Wieże”, pasek
     wież, ★ i okrągły przycisk fali z telefonu zastępują okrągłe przyciski w marginesach planszy (warstwa #pch): wieże
     po prawej, pod nimi prędkość i przycisk fali, umiejętności po lewej, menu w lewym dolnym rogu. Awans Bastionu to
     gwiazdka nad Bastionem (#pcstar). Przyciski widać tylko w czasie gry. Opisy pokazują się po najechaniu kursorem (gra
     idzie dalej), prawy przycisk i Esc anulują, skróty: Spacja, 1–5, Q/W/E, Tab, U, S, F. */
  function pcWanted() { return PC && !!S() && !S().result && !inMenu() && modal !== 'start'; }
  function skEl(i) { return $((pcShown ? 'pcs-' : 'sk-') + i); }
  var PC_KEYS = ['Q', 'W', 'E'];
  function starPath(R, r) {
    var d = '';
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + (q * Math.cos(a)).toFixed(1) + ' ' + (q * Math.sin(a)).toFixed(1); }
    return d + 'Z';
  }
  function pcBuild() {
    var h = '';
    types().forEach(function (type, i) {
      var leg = type === 'legend';
      h += '<button class="pcc' + (leg ? ' leg' : '') + '" id="pct-' + type + '" data-type="' + type + '" aria-label="' + tName(type) + '"><canvas width="' + (leg ? 184 : 124) + '" height="124"></canvas>' +
        '<span id="pcz-' + type + '"></span><small id="pcn-' + type + '"></small><kbd>' + (i + 1) + '</kbd></button>';
    });
    for (var i = 0; i < DATA.ABILITY_SLOTS; i++) h += '<button class="pcr empty" id="pcs-' + i + '"></button>';
    h += '<div id="pcspd"><button data-v="1">×1</button><button data-v="2">×2</button><button data-v="3">×3</button></div>' +
      '<button id="pcgo"></button>' +
      '<button id="pcmenu" aria-label="Menu" title="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>';
    $('pch').innerHTML = h;
    types().forEach(function (type) {
      var b = $('pct-' + type);
      thumb(b.getElementsByTagName('canvas')[0], type === 'legend' ? 'gate_' + S().f.id + '_v' : 't_' + S().f.id + '_' + type);
      b.addEventListener('pointerdown', buttonDown);
      b.addEventListener('mouseenter', function () { hoverSet('shop-' + type, function () { return shopTip(type, b); }); });
      b.addEventListener('mouseleave', function () { hoverSet(null); });
    });
    [0, 1, 2].forEach(function (i) {
      var b = $('pcs-' + i);
      b.addEventListener('pointerdown', function (ev) { slotDown(ev, i, b); });
      b.addEventListener('click', function () { slotClick(i); });
      b.addEventListener('mouseenter', function () { hoverSet('skill-' + i, function () { return slotAbility(i) ? skillTip(i, b) : null; }); });
      b.addEventListener('mouseleave', function () { hoverSet(null); });
    });
    $('pcspd').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (b) { speed = +b.getAttribute('data-v'); speedKeep(); say('tap'); updateGo(); updatePanel(); } });
    $('pcgo').addEventListener('click', pcGo);
    $('pcmenu').addEventListener('click', function () { if (S() && !modal && !tour) { say('tap'); $('orb-menu').click(); } });
    var d = starPath(44, 20);
    $('pcstar').innerHTML = '<svg viewBox="-50 -46 100 100" aria-hidden="true"><defs><linearGradient id="pcsg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7b8"/><stop offset=".5" stop-color="#ffcf2e"/><stop offset="1" stop-color="#e88a00"/></linearGradient></defs>' +
      '<path d="' + d + '" fill="#2a1700" stroke="#2a1700" stroke-width="13" stroke-linejoin="round"/><path d="' + d + '" fill="url(#pcsg)" stroke="#fff3b0" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="' + starPath(26, 12) + '" transform="translate(-3 -5)" fill="#fff" opacity=".28"/></svg><em id="pcstarn"></em>';
    pcCache = {};
    starSeen = 0; starBig = 0;
    pcPlace();
  }
  /* Miejsca przycisków (jednostki warstwy: 1920 na szerokość sceny 915). Przy 1920×1080 plansza ma z każdego boku 126 px
     wolnego marginesu i tam stoją kolumny; w szerszym oknie trzymają się planszy, nie krawędzi ekranu. Po prawej nigdy
     nie ma drogi. Po lewej wchodzi droga: kolumna umiejętności i przycisk menu ją omijają. */
  function pcPlace() {
    if (!pcShown || !$('pcgo') || !S()) return;
    var q = PCQ, el = $('pch'), H = L.h * q;
    el.style.width = (L.w * q).toFixed(1) + 'px'; el.style.height = H.toFixed(1) + 'px'; el.style.transform = 'scale(' + (1 / q) + ')';
    function put(id, x, y) { var n = $(id); n.style.left = x.toFixed(1) + 'px'; n.style.top = y.toFixed(1) + 'px'; }
    var bl = L.bx * q, br = (L.bx + L.bw) * q, bt = L.by * q, bb = (L.by + L.bh) * q;
    var hc = !!S().hc, edge = hc ? 22 : 6, goS = hc ? 96 : 112;          // w Hardcore brzeg ekranu zajmuje żar: przyciski odsuwają się od krawędzi, a przycisk fali jest mniejszy
    var cxR = Math.min(br + 63, L.w * q - edge - 56), cxL = Math.max(bl - 63, edge + 50);
    var top = Math.max(76, bt + 20), goBottom = Math.min(H - 34, bb - 50), goTop = goBottom - goS, spdTop = goTop - 38;
    put('pcgo', cxR - goS / 2, goTop); put('pcspd', cxR - (hc ? 48 : 53), spdTop);
    var list = types(), free = spdTop - 26 - top, pitch = Math.min(128, (free - 110) / (list.length - 1)), y0 = top + (free - ((list.length - 1) * pitch + 110)) / 2;
    list.forEach(function (type, i) { put('pct-' + type, cxR - 44, y0 + i * pitch); });
    var row = S().road.cells[1][1], r0 = (L.by + (TOP + row * CW) * L.k) * q - 8, r1 = r0 + CW * L.k * q + 16;      // pas drogi wchodzącej z lewej, z zapasem
    var my = Math.min(H - (hc ? 30 : 16), bb + 9) - 40;
    if (my < r1 && my + 40 > r0) my = r0 - 40;
    put('pcmenu', cxL - 26, my);
    var lo = top, n = DATA.ABILITY_SLOTS, best = null;
    [124, 108, 96].some(function (step) {
      var h = (n - 1) * step + 88, hi = my - 16 - h, want = clamp((bt + bb) / 2 - h / 2, lo, Math.max(lo, hi)), opts = [];
      if (hi >= lo && (want + h <= r0 || want >= r1)) opts.push(want);
      else if (hi >= lo) { if (r0 - h >= lo) opts.push(Math.min(hi, r0 - h)); if (r1 <= hi) opts.push(r1); }
      opts.forEach(function (y) { if (!best || Math.abs(y - want) < best.far) best = { y: y, step: step, far: Math.abs(y - want) }; });
      if (!best && step === 96) best = { y: want, step: step, far: 0 };            // nie ma wolnego miejsca: zostaje na środku
      return !!best;
    });
    for (var i = 0; i < n; i++) put('pcs-' + i, cxL - 44, best.y + i * best.step);
  }
  var pcCache = {};
  function pcSet(id, html) { if (pcCache[id] !== html) { pcCache[id] = html; $(id).innerHTML = html; } }
  function pcClass(el, cls) { if (el.className !== cls) el.className = cls; }
  /* przycisk fali: start fali, w czasie fali pauza, w pauzie wznowienie (to samo robi Spacja) */
  function pcGo() {
    if (modal || !S() || tour || S().result) return;
    if (isOpen()) { setW2('idle'); say('resume'); }
    else if (S().phase === 'build') { if (!sel) { buildType = null; hover = null; startWave(); } }
    else openMenu();
    updatePlacing(); updatePanel();
  }
  function pcFull() {
    try {
      if (document.fullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else { var el = document.documentElement; (el.requestFullscreen || el.webkitRequestFullscreen).call(el); }
    } catch (e) { }
  }
  function pcUpdate(s) {
    types().forEach(function (type) {
      var b = $('pct-' + type);
      if (!b) return;
      var why = GAME.buildState(type), locked = !GAME.unlocked(type), max = type === 'legend' ? 1 : 3, dots = '';
      for (var k = 0; k < max && !locked; k++) dots += '<u' + (k < GAME.count(type) ? ' class="o"' : '') + '></u>';
      pcSet('pcz-' + type, locked ? 'fala ' + GAME.unlockWave(type) : GAME.cost(type) + ' zł');
      pcSet('pcn-' + type, dots);
      pcClass(b, 'pcc' + (type === 'legend' ? ' leg' : '') + (locked ? ' lock off' : why ? ' off' : '') + (buildType === type ? ' on' : ''));
    });
    for (var i = 0; i < DATA.ABILITY_SLOTS; i++) {
      var r = $('pcs-' + i), a = slotAbility(i);
      if (!r) continue;
      var cd = a && a.cd ? s.castle.cd[a.id] || 0 : 0;
      if (pcCache['pcl' + i] !== (a ? a.n : '')) { pcCache['pcl' + i] = a ? a.n : ''; r.setAttribute('aria-label', a ? a.n : 'Puste miejsce na umiejętność'); }
      pcSet('pcs-' + i, a ? '<s></s>' + neon(typeCol(a), a.ico) + '<i></i>' + badgeOf(a) + (a.price ? '<em class="price">' + a.price + ' zł</em>' : '') + '<kbd>' + PC_KEYS[i] + '</kbd>' : '<s></s>');
      pcClass(r, 'pcr' + (a ? isAura(a) ? ' aura' : ' act' + (s.phase !== 'wave' || cd > 0 || a.price > s.gold ? ' off' : '') : ' empty') +
        (sort && sort.armed && sort.from === i ? ' lift' : '') + (sort && sort.target === i ? ' swapto' : ''));
      if (a && a.cd) {
        var c = r.querySelector('i'), part = Math.round(100 * Math.min(1, cd / GAME.skillCd(a.id))), key = part + '|' + Math.ceil(cd);
        if (c && c.getAttribute('data-k') !== key) { c.setAttribute('data-k', key); c.style.background = cd > 0 ? 'conic-gradient(#000a ' + part + '%, #0000 0)' : ''; c.textContent = cd > 0 ? Math.ceil(cd) : ''; }
      }
    }
    [].forEach.call($('pcspd').getElementsByTagName('button'), function (b) { pcClass(b, +b.getAttribute('data-v') === speed ? 'on' : ''); });
    var build = s.phase === 'build', go = $('pcgo'), label = isOpen() ? 'Wznów grę' : build ? 'Fala ' + GAME.nextWave() + ': start' : 'Fala ' + s.wave + ': pauza';
    pcSet('pcgo', '<b>' + (isOpen() || build ? '▶' : '⏸') + '</b><kbd>Spacja</kbd>');
    if (pcCache.golabel !== label) { pcCache.golabel = label; go.setAttribute('aria-label', label); go.title = label; }
    pcClass(go, isOpen() ? 'open' : build ? 'build' : 'wave');
    pcStar(s);
  }
  /* Gwiazdka awansu nad Bastionem (wybór użytkownika 2026-12-03): gdy przybywa nagroda, przez 2 s jest duża, z promieniami,
     nad paskiem HP; potem zmniejsza się i staje po lewej od liczby HP, gdzie zasłania najmniej. Kliknięcie otwiera karty. */
  var STAR_BIG = 2, starSeen = 0, starBig = 0;
  function pcStar(s) {
    var el = $('pcstar'), n = s.castle.pending;
    if (n > starSeen) starBig = now() + STAR_BIG;
    starSeen = n;
    var big = now() < starBig, cls = n && !modal ? 'on' + (big ? ' big' : '') : '';
    if (cls) {
      var m = castleMid(), low = L.by + (m.y - 134) * L.k < 40, hy = low ? m.y + 82 : m.y - 112;                // pasek HP: jak w draw()
      var text = (s.hp + ' / ' + s.hpMax).length, x = big ? m.x : m.x - (text * 3.7 + 22), y = big ? (low ? m.y - 14 : hy - 54) : hy - 11;
      var key = [x.toFixed(1), y.toFixed(1), big, L.bx.toFixed(1), L.by.toFixed(1), L.k.toFixed(4)].join('|');
      if (pcCache.star !== key) {
        pcCache.star = key;
        el.style.left = (L.bx + x * L.k).toFixed(1) + 'px'; el.style.top = (L.by + y * L.k).toFixed(1) + 'px';
        el.style.transform = 'scale(' + ((big ? 51 : 31) * L.k / 40).toFixed(3) + ')';
      }
      pcSet('pcstarn', '' + n);
    }
    pcClass(el, cls);
  }
  /* opisy po najechaniu kursorem: po 0,4 s, bez zatrzymywania gry; znikają po zjechaniu albo kliknięciu */
  var mouse = null, hov = { key: null, timer: null }, HOVER_WAIT = 400;
  function hoverSet(key, make) {
    if (hov.key === key) return;
    clearTimeout(hov.timer); hov.timer = null;
    if (tip && tip.hover) closeTip();
    hov.key = key;
    if (!key || !pcShown) return;
    hov.timer = setTimeout(function () {
      hov.timer = null;
      if (hov.key !== key || !pcShown || !canControl() || buildType || drag || aim || press || sort) return;
      var data = make();
      if (data) openTip(data, null, true);
    }, HOVER_WAIT);
  }
  function hoverField(cell) {
    if (cell) { if (!fieldPop || !fieldPop.hover || fieldPop.c !== cell.c || fieldPop.r !== cell.r) { fieldPop = { c: cell.c, r: cell.r, at: now(), hover: true }; fieldKey = ''; } }
    else if (fieldPop && fieldPop.hover) fieldPop = null;
  }
  function towerUnder(cell) {
    if (!cell) return null;
    var own = GAME.towerAt(cell.c, cell.r);
    return own || (S().fields[cell.c + ',' + cell.r] ? null : GAME.towerAt(cell.c, cell.r + 1));
  }
  function pcBoardHover(ev) {
    if (!pcShown || ev.pointerType !== 'mouse') return;
    if (ev.buttons || !canControl() || buildType || drag || aim) { hoverSet(null); hoverField(null); return; }
    var cell = cellAt(ev.clientX, ev.clientY);
    if (!cell) { hoverSet(null); hoverField(null); return; }
    var t = towerUnder(cell);
    if (t) { hoverField(null); hoverSet('t-' + t.id, boardTip(cell, t)); }
    else if (isCastleCell(cell.c, cell.r) || isCastleCell(cell.c, cell.r + 1)) { hoverField(null); hoverSet('castle', castleTip); }
    else { hoverSet(null); hoverField(S().fields[cell.c + ',' + cell.r] ? cell : null); }
  }
  $('pch').addEventListener('pointerdown', function (ev) { if (fallSkip()) { ev.stopPropagation(); ev.preventDefault(); ghostUntil = now() + 0.45; } }, true);
  $('pcstar').addEventListener('click', function () { if (canControl()) castleScreen(); });
  cv.addEventListener('pointermove', pcBoardHover);
  cv.addEventListener('pointerleave', function () { hoverSet(null); hoverField(null); });
  document.addEventListener('pointermove', function (ev) { if (ev.pointerType === 'mouse') mouse = { x: ev.clientX, y: ev.clientY }; });
  document.addEventListener('pointerdown', function () { if (tip && tip.hover) closeTip(); }, true);
  /* prawy przycisk myszy i Esc w trakcie przeciągania: wieża wraca, umiejętność nie strzela; true = było co anulować */
  function pcCancel() {
    if (!PC || (!(aim && aim.moved) && !(drag && drag.moved) && !sort)) return false;
    aim = null; drag = null; hover = null; buildType = null; sortEnd();
    ghostUntil = now() + 0.3;
    SFX.buzz('cancel');
    updatePlacing(); updatePanel();
    return true;
  }
  /* umiejętność z klawiatury: celowana trafia tam, gdzie stoi kursor (poza planszą gra celuje sama) */
  function pcCast(i) {
    var a = slotAbility(i);
    if (!a) { hint('Umiejętność dostaniesz za awans Bastionu (★).'); return; }
    if (isAura(a)) { hint(a.n + ': aura, działa cały czas.'); return; }
    if (!a.aim) { if (!GAME.skill(a.id)) hint(a.n + ': ' + whyNot(a)); return; }
    if (!GAME.skillReady(a.id)) { hint(a.n + ': ' + whyNot(a)); return; }
    var at = null, cell = mouse && cellAt(mouse.x, mouse.y);
    if (cell) { var p = toStage(mouse.x, mouse.y); at = { x: clamp(((p.x - L.bx) / L.k - CW / 2) / CW, -0.4, 15.4), y: clamp(((p.y - L.by) / L.k - TOP - CW / 2) / CW, -0.4, 8.4) }; }
    else at = GAME.autoAim(a.id);
    if (at && GAME.skill(a.id, at)) aimFlash = { x: at.x, y: at.y, r: a.aim.r, at: now() };
    else hint(a.n + ': ' + whyNot(a));
  }
  /* klawisze trybu PC, których nie ma w zwykłej obsłudze; true = klawisz obsłużony */
  function pcKey(ev) {
    var k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if (k === 'f') { pcFull(); return true; }
    if (k === 'Tab') { ev.preventDefault(); speed = speed >= 3 ? 1 : speed + 1; speedKeep(); say('tap'); updateGo(); return true; }
    if (k === ' ') { ev.preventDefault(); pcGo(); return true; }
    if (!canControl()) return false;
    var qi = 'qwe'.indexOf(k);
    if (qi >= 0) { pcCast(qi); return true; }
    if (k === 'u' || k === 's') {
      var t = towerUnder(mouse && cellAt(mouse.x, mouse.y));
      if (!t) { hint(k === 'u' ? 'Najedź kursorem na wieżę, żeby ją ulepszyć.' : 'Najedź kursorem na wieżę, żeby ją sprzedać.'); return true; }
      select(t);
      if (sel === t) {
        if (k === 'u' && GAME.canUpgrade(t)) { u5.view = 'cards'; u5.info = false; renderU5(); }
        if (k === 's') { u5.sure = true; renderU5(); setTimeout(function () { if (sel === t && u5.sure) { u5.sure = false; renderU5(); } }, 2500); }
      }
      return true;
    }
    return false;
  }
  window.__back = back;
  window.__appPause = appPause;
  window.__demo = {
    newGame: function (o) { clearTimeout(introT); pick.faction = o.faction; pick.diff = o.diff; GAME.newGame(o); tourGame = false; begin(); hide(); },
    tutorial: function () { return JSON.parse(JSON.stringify(tut)); },
    select: select, upgrade: function (t) { select(t); u5.view = 'cards'; renderU5(); }, refresh: function () { updatePanel(); updatePlacing(); draw(); },
    menu: menuScreen, main: mainMenu, ranking: ranking, placing: function (type, cell) { buildType = type; hover = cell; }, resize: layout, openMenu: openMenu, waveText: waveText, waveDone: waveDone,
    state: function () { return { pc: pcShown, tipHover: !!(tip && tip.hover), speed: speed, bug: bug ? bug.from : null, aim: aim ? { id: aim.id, moved: aim.moved, cell: aim.cell, inCorner: aim.inCorner } : null, tip: tip ? tip.kind : null, tour: tour ? tour.kind : null, ring: ringDrawn,modal: modal, sel: sel, w2: w2.state, speed: speed, buildType: buildType, placing: isPlacing(), drawer: drawerOpen, layout: L }; },
    drawer: setDrawer, marks: marks, castle: castleScreen,
    tick: function (ts) { frame(ts); }, fall: fallBegin, star: function (sec) { starBig = now() + sec; updatePanel(); },
    drawInfo: function () { return roll ? { done: roll.done, pos: roll.pos, to: roll.to, shown: DATA.ENEMY_FACTIONS[roll.order[((Math.round(roll.pos) % roll.order.length) + roll.order.length) % roll.order.length]].id } : null; },
    mapInfo: function () { return { theme: S().theme.id, blocks: blocks.length, decor: decor.map(function (o) { return { name: o.name, box: o.box }; }) }; }
  };
})();
