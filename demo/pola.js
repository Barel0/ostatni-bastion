/* Pola specjalne: podstawka z runą, kryształy poziomu wieży (dwubarwne) i meteory na starcie gry.
   Rysowanie jest niezależne od ui.js: ui.js woła POLA.init(host) i funkcje poniżej. Obrazki: ASSETS (assets-pola.js).
   Zasady wyglądu (wybory użytkownika 2026-11-30 i 2026-12-01): rodzaje pól mają stałe barwy (zasięg niebieski, tempo czerwone,
   złoto żółte); na polu specjalnym kryształy pokazują poziom wieży (dół w barwie pola, góra w barwie ścieżki), a wieża ma
   wtedy tylko czarny obrys; meteory spadają na starcie nowej gry, zanim gracz cokolwiek postawi. Znaki run są własne (nie są to prawdziwe runy). */
var POLA = (function () {
  var SIN = 0.809, KDEN = 3;                                      // KDEN: pikseli sprite'a na jednostkę gry
  var KIND = { hill: 'zasieg', power: 'tempo', gold: 'zloze' };
  var RUNY = {
    zasieg: { a: '#2a3cb0', b: '#4fa8ff', c: '#c9f1ff' },
    tempo: { a: '#a80a2c', b: '#ff4a3d', c: '#ffd7a8' },
    zloze: { a: '#a35e00', b: '#ffc21a', c: '#fff6b4' }
  };
  var KR_POLE = { zasieg: 'zasieg', tempo: 'tempo', zloze: 'zloto' };
  var KR_SW = { zasieg: '#4fa8ff', tempo: '#ff4a3d', zloto: '#ffc21a', steel: '#e8f2ff', fire: '#ff6a2a', frost: '#5ec8ff', bolt: '#ffe23f', poison: '#7be03a' };
  var UK = [[-33, 29], [-13, 42], [13, 42], [33, 29]];            // podstawy czterech kryształów względem środka pola (łuk z przodu)
  var KOLEJNOSC = [0, 3, 1, 2];                                   // od tyłu do przodu
  var host = null, F = null;

  function init(h) { host = h; }
  function kind(k) { return KIND[k] || null; }
  function lim(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function faza(t, od, dl) { return lim((t - od) / dl); }
  function wyskok(u) { var c = 1.9; u = u - 1; return 1 + (c + 1) * u * u * u + c * u * u; }
  function los(i) { var v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function puls(t, s) { return 0.5 + 0.5 * Math.sin(t * s); }
  function hexA(h, a) { var n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + Math.max(0, Math.min(1, a)) + ')'; }
  function K() { return host && host.K ? host.K() : 1; }

  /* ---------- sprite'y ---------- */
  function spr(g, name, x, y, sk) {
    var s = ASSETS.s[name];
    if (!s || !host) return false;
    sk = sk === undefined ? 1 : sk;
    if (sk <= 0) return true;
    var k = sk / KDEN;
    g.drawImage(host.page(s[0]), s[1], s[2], s[3], s[4], x - s[5] * k, y - s[6] * k, s[3] * k, s[4] * k);
    return true;
  }
  var obrazy = {};                                                // wycięte kryształy jako płótna (do łączenia barw)
  function plotno(name) {
    if (obrazy[name]) return obrazy[name];
    var s = ASSETS.s[name], img = s && host ? host.page(s[0]) : null;
    if (!img || !img.complete || !img.naturalWidth) return null;
    var c = document.createElement('canvas'); c.width = s[3]; c.height = s[4];
    c.getContext('2d').drawImage(img, s[1], s[2], s[3], s[4], 0, 0, s[3], s[4]);
    return (obrazy[name] = c);
  }
  var mieszane = {};
  /* kryształ dwubarwny M1: dół w barwie pola, góra w barwie ścieżki (albo szara, gdy poziom jeszcze nie zapalony) */
  function mieszany(dol, gora) {
    var key = dol + '|' + gora;
    if (mieszane[key]) return mieszane[key];
    var a = plotno('fk_' + gora), b = plotno('fk_' + dol);
    if (!a || !b) return null;
    var w = a.width, h = a.height, c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'); g.drawImage(a, 0, 0);
    var m = document.createElement('canvas'); m.width = w; m.height = h;
    var q = m.getContext('2d'); q.drawImage(b, 0, 0, w, h);
    q.globalCompositeOperation = 'destination-in';
    var gr = q.createLinearGradient(0, h * 0.40, 0, h * 0.66); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
    q.fillStyle = gr; q.fillRect(0, 0, w, h);
    g.drawImage(m, 0, 0);
    return (mieszane[key] = c);
  }
  function plotnoSpr(g, c, name, x, y, sk) {
    var s = ASSETS.s[name], k = sk / KDEN;
    g.drawImage(c, x - s[5] * k, y - s[6] * k, c.width * k, c.height * k);
  }

  /* ---------- światło, znaki, pierścienie ---------- */
  function swiatlo(g, typ, x, y, r, a, pion) {
    if (a <= 0) return;
    g.save(); g.translate(x, y); g.scale(1, pion === undefined ? SIN : pion); g.globalCompositeOperation = 'lighter';
    var gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, hexA(RUNY[typ].b, a)); gr.addColorStop(1, hexA(RUNY[typ].b, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore();
  }
  function plama(g, col, x, y, r, a, pion) {
    if (a <= 0) return;
    g.save(); g.translate(x, y); g.scale(1, pion === undefined ? SIN : pion); g.globalCompositeOperation = 'lighter';
    var gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, hexA(col, a)); gr.addColorStop(1, hexA(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore();
  }
  /* własne znaki: zasięg = romb i cztery groty, tempo = podwójny grot, złoto = oszlifowany klejnot */
  var ZNAK = {
    zasieg: { l: [[[-0.30, -0.58], [0, -0.90], [0.30, -0.58]], [[0.58, -0.30], [0.90, 0], [0.58, 0.30]], [[0.30, 0.58], [0, 0.90], [-0.30, 0.58]], [[-0.58, 0.30], [-0.90, 0], [-0.58, -0.30]]], f: [[[0, -0.28], [0.28, 0], [0, 0.28], [-0.28, 0]]] },
    tempo: { l: [[[-0.56, -0.66], [0.06, 0], [-0.56, 0.66]], [[0.18, -0.66], [0.80, 0], [0.18, 0.66]], [[-0.92, 0], [-0.40, 0]]], f: [] },
    zloze: { l: [[[-0.46, -0.66], [0.46, -0.66], [0.88, -0.18], [0, 0.80], [-0.88, -0.18], [-0.46, -0.66]], [[-0.88, -0.18], [0.88, -0.18]], [[-0.30, -0.18], [0, 0.80], [0.30, -0.18]]], f: [] }
  };
  var znaki = {};
  function znakObraz(typ) {
    if (znaki[typ]) return znaki[typ];
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var g = c.getContext('2d'), r = RUNY[typ], z = ZNAK[typ], R = 78, grub = 20;
    function sciezki(rysuj) {
      z.l.forEach(function (p) { g.beginPath(); p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](128 + q[0] * R, 128 + q[1] * R); }); rysuj(false); });
      z.f.forEach(function (p) { g.beginPath(); p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](128 + q[0] * R, 128 + q[1] * R); }); g.closePath(); rysuj(true); });
    }
    var grad = g.createLinearGradient(40, 220, 216, 36);
    grad.addColorStop(0, r.a); grad.addColorStop(0.55, r.b); grad.addColorStop(1, r.c);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(8,6,22,.85)'; sciezki(function () { g.lineWidth = grub + 12; g.stroke(); });
    g.shadowColor = r.b; g.shadowBlur = 26; g.strokeStyle = grad; g.fillStyle = grad;
    sciezki(function (f) { g.lineWidth = grub; g.stroke(); if (f) g.fill(); });
    sciezki(function () { g.lineWidth = grub; g.stroke(); });
    g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.8)';
    sciezki(function () { g.lineWidth = grub * 0.24; g.stroke(); });
    return (znaki[typ] = c);
  }
  function znak(g, typ, x, y, r, o) {
    o = o || {};
    var k = r / 78 * 128;
    g.save(); g.translate(x, y); g.scale(1, SIN);
    g.globalAlpha = o.a === undefined ? 1 : o.a;
    g.drawImage(znakObraz(typ), -k, -k, 2 * k, 2 * k);
    if (o.blask) { g.globalCompositeOperation = 'lighter'; g.globalAlpha *= o.blask; g.drawImage(znakObraz(typ), -k, -k, 2 * k, 2 * k); }
    g.restore();
  }
  function krag(g, typ, x, y, r, a, grub, od, dokad) {
    var rr = RUNY[typ];
    g.save(); g.translate(x, y); g.scale(1, SIN); g.globalAlpha = a;
    var gr = g.createLinearGradient(-r, r, r, -r); gr.addColorStop(0, rr.a); gr.addColorStop(0.55, rr.b); gr.addColorStop(1, rr.c);
    g.strokeStyle = gr; g.lineWidth = grub; g.lineCap = 'round'; g.shadowColor = rr.b; g.shadowBlur = 8 * K();
    g.beginPath(); g.arc(0, 0, r, od === undefined ? 0 : od, dokad === undefined ? 6.2832 : dokad); g.stroke(); g.stroke(); g.restore();
  }
  /* pierścień drobnych kresek i kropek (to nie litery) */
  function drobne(g, typ, x, y, r, kat, a, n) {
    var rr = RUNY[typ];
    g.save(); g.translate(x, y); g.scale(1, SIN); g.globalAlpha = a; g.strokeStyle = rr.c; g.fillStyle = rr.c; g.lineCap = 'round'; g.shadowColor = rr.b; g.shadowBlur = 6 * K();
    for (var i = 0; i < n; i++) {
      var q = kat + i / n * 6.2832;
      g.save(); g.rotate(q); g.translate(r, 0); g.lineWidth = 1.7;
      if (i % 4 === 0) { g.beginPath(); g.moveTo(-3.4, 0); g.lineTo(3.4, 0); g.stroke(); }
      else if (i % 4 === 1) { g.beginPath(); g.arc(0, 0, 1.4, 0, 7); g.fill(); }
      else if (i % 4 === 2) { g.beginPath(); g.moveTo(0, -3); g.lineTo(0, 3); g.stroke(); }
      else { g.beginPath(); g.moveTo(-2, -2.6); g.lineTo(2, 0); g.lineTo(-2, 2.6); g.stroke(); }
      g.restore();
    }
    g.restore();
  }

  /* ---------- podstawka i jej oświetlenie ---------- */
  function nazwaPodstawki(mid, runa) {
    var tries = ['fp_' + mid + '_' + runa, 'fp_' + mid + '_zasieg', 'fp_meadow_zasieg'];
    for (var i = 0; i < tries.length; i++) if (ASSETS.s[tries[i]]) return tries[i];
    return null;
  }
  /* sk: skala przy lądowaniu (1 = normalna) */
  function podstawka(g, mid, k, cx, cy, sk) {
    var runa = KIND[k], n = runa && nazwaPodstawki(mid, runa);
    if (n) spr(g, n, cx, cy + 17, sk);
  }
  /* pod wieżą: pierścień w barwie pola; na pustym polu: światło i znak w gnieździe */
  function pod(g, k, cx, cy, t, o) {
    var runa = KIND[k]; o = o || {};
    if (!runa) return;
    if (o.wieza) {
      if (o.bezPierscienia) return;
      swiatlo(g, runa, cx, cy + 18, 50, 0.34 + 0.1 * puls(t, 2.2));
      krag(g, runa, cx, cy + 19, 40, 0.95, 2.6);
    } else {
      var z = o.z === undefined ? 1 : o.z;
      swiatlo(g, runa, cx, cy + 12, 28, 0.38 * z + 0.12 * puls(t, 2.2) * z);
      if (z > 0) znak(g, runa, cx, cy + 12, 17, { a: z, blask: 0.35 * puls(t, 2.4) + (o.blysk || 0) });
    }
  }
  /* zapowiedź przed lądowaniem: blady pierścień i znak */
  function zapowiedz(g, k, cx, cy, t, a) {
    var runa = KIND[k];
    if (!runa || a <= 0) return;
    drobne(g, runa, cx, cy + 12, 33, t * 0.6, a, 20);
    znak(g, runa, cx, cy + 12, 17, { a: a * 0.9 });
  }

  /* ---------- kryształy: pokazują poziom wieży ---------- */
  /* st: { puste, poziom 0..4, sciezka (steel|fire|frost|bolt|poison), pop (numer właśnie zapalonego), popU (0..1) } */
  function krysztalek(g, x, y, kolor, obraz, t, o) {
    var sk = (o.skala || 1) * (o.pop === undefined ? 1 : 0.7 + 0.3 * wyskok(o.pop));
    var lit = kolor !== 'zgaszony';
    if (lit) plama(g, KR_SW[kolor], x, y - 6, o.max ? 20 : 15, (o.max ? 0.55 : 0.34) + 0.16 * puls(t - (o.i || 0) * 0.4, o.max ? 6 : 3), 0.9);
    if (obraz.c) plotnoSpr(g, obraz.c, obraz.n, x, y, sk); else spr(g, obraz.n, x, y, sk);
    if (lit) plama(g, KR_SW[kolor], x, y - 9, 10, 0.2 + (o.pop !== undefined && o.pop < 1 ? 0.8 * (1 - o.pop) : 0), 1);
  }
  function krysztaly(g, k, cx, cy, st, t) {
    var runa = KIND[k];
    if (!runa) return;
    var pole = KR_POLE[runa];
    KOLEJNOSC.forEach(function (i) {
      var on = st.puste ? true : i < st.poziom;
      var kolor = !on ? 'zgaszony' : st.puste ? pole : st.sciezka;
      var obraz = { n: 'fk_' + kolor };
      if (!st.puste) { var m = mieszany(pole, kolor); if (m) obraz = { n: 'fk_' + kolor, c: m }; }
      krysztalek(g, cx + UK[i][0], cy + UK[i][1], kolor, obraz, t, { i: i, max: !st.puste && st.poziom === 4, pop: st.pop === i ? st.popU : undefined });
    });
    if (!st.puste && st.poziom === 4) for (var j = 0; j < 9; j++) {
      var q = UK[j % 4], w = (t * 0.7 + los(j + 3)) % 1;
      g.fillStyle = hexA(KR_SW[j % 2 ? pole : st.sciezka], 1 - w);
      g.beginPath(); g.arc(cx + q[0] + (los(j) - 0.5) * 14, cy + q[1] - 8 - w * 26, 1.7 * (1 - w) + 0.4, 0, 7); g.fill();
    }
  }

  /* ---------- meteory i uderzenie ---------- */
  function meteor(g, k, cx, cy, u, hc, skad) {
    var runa = KIND[k];
    if (!runa || u <= 0 || u >= 1) return;
    var px = cx, py = cy + 12, e = Math.pow(u, 1.3), sx = px + (skad || 120) * 0.82, sy = py - 205;
    var x = sx + (px - sx) * e, y = sy + (py - sy) * e, r = RUNY[runa];
    g.save(); g.translate(px, py + 4); g.scale(1, SIN); g.fillStyle = 'rgba(0,0,0,' + (0.12 + 0.3 * e) + ')'; g.beginPath(); g.arc(0, 0, 8 + 26 * e, 0, 7); g.fill(); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter';
    for (var i = 26; i >= 0; i--) {
      var uu = u - i * 0.014; if (uu <= 0) continue;
      var ee = Math.pow(uu, 1.3), tx = sx + (px - sx) * ee, ty = sy + (py - sy) * ee, f = 1 - i / 27;
      var col = hc ? (i < 7 ? '#ffe08a' : i < 16 ? '#ff7a1a' : '#a51c05') : (i < 7 ? r.c : i < 16 ? r.b : r.a);
      var gr = g.createRadialGradient(tx, ty, 0, tx, ty, 6 + 13 * f);
      gr.addColorStop(0, hexA(col, 0.55 * f)); gr.addColorStop(1, hexA(col, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(tx + (los(i + 3) - 0.5) * 7, ty + (los(i + 9) - 0.5) * 7, 6 + 13 * f, 0, 7); g.fill();
    }
    g.restore();
    var s = ASSETS.s['fm_' + (hc ? 'hc' : runa)];
    if (s) {
      var d = 30, hh = d * s[4] / s[3];
      g.save(); g.translate(x, y); g.rotate(u * 9); g.shadowColor = hc ? '#ff7a1a' : r.b; g.shadowBlur = 14 * K();
      g.drawImage(host.page(s[0]), s[1], s[2], s[3], s[4], -d / 2, -hh / 2, d, hh); g.restore();
    }
  }
  function uderzenie(g, k, cx, cy, dt, hc) {
    var runa = KIND[k];
    if (!runa || dt < 0 || dt > 2.4) return;
    var px = cx, py = cy + 12, r = RUNY[runa];
    if (dt < 0.28) swiatlo(g, runa, px, py, 95 * (0.4 + dt * 3), 0.95 * (1 - dt / 0.28), 0.9);
    if (dt < 0.6) { var u = dt / 0.6; krag(g, runa, px, py + 6, 14 + 74 * (1 - Math.pow(1 - u, 3)), 1 - u, 5 * (1 - u) + 0.6); }
    if (dt < 1.1) for (var i = 0; i < 18; i++) {
      var q = i / 18 * 6.2832 + los(i), v = dt / 1.1, d = (22 + 52 * los(i + 5)) * (1 - Math.pow(1 - v, 2));
      g.fillStyle = 'rgba(150,138,122,' + 0.42 * (1 - v) + ')'; g.beginPath(); g.arc(px + Math.cos(q) * d, py + 8 + Math.sin(q) * d * 0.55 - v * 9 * los(i + 2), 3 + 8 * v * los(i + 7), 0, 7); g.fill();
    }
    if (dt < 0.9) for (var j = 0; j < 14; j++) {
      var a = j / 14 * 6.2832 + los(j + 20), sp = 60 + 80 * los(j + 30), xx = px + Math.cos(a) * sp * dt, yy = py + Math.sin(a) * sp * dt * 0.5 - (95 * dt - 150 * dt * dt) * (0.5 + los(j));
      g.fillStyle = j % 3 ? '#7d6f62' : (hc ? '#ffb02a' : r.b); g.save(); g.translate(xx, yy); g.rotate(dt * 9 + j); g.globalAlpha = 1 - dt / 0.9; g.fillRect(-2, -2, 4 + 2 * los(j + 4), 4); g.restore();
    }
    if (hc) {
      g.save(); g.translate(px, py + 8); g.scale(1, SIN); g.globalCompositeOperation = 'lighter';
      var og = g.createRadialGradient(0, 0, 16, 0, 0, 58), oa = Math.max(0, 1 - dt / 2.4) * (0.75 + 0.25 * Math.sin(dt * 22));
      og.addColorStop(0, 'rgba(255,150,30,0)'); og.addColorStop(0.62, 'rgba(255,110,10,' + 0.75 * oa + ')'); og.addColorStop(1, 'rgba(170,20,0,0)');
      g.fillStyle = og; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill(); g.restore();
      for (var m = 0; m < 34; m++) {
        var w = (dt * (0.5 + los(m + 50)) + los(m + 60)) % 1;
        g.fillStyle = 'rgba(255,' + (120 + 110 * los(m) | 0) + ',40,' + (1 - w) * (1 - dt / 2.4) + ')'; g.beginPath(); g.arc(px + (los(m + 70) - 0.5) * 90 + Math.sin(dt * 5 + m) * 4, py + 16 - w * 84, 1.1 + 2.1 * los(m + 80), 0, 7); g.fill();
      }
    }
  }

  /* ---------- sekwencja startu gry: zapowiedź, spadanie, lądowanie ---------- */
  var PIERWSZY = 1.0, ODSTEP = 0.26, SPADA = 0.85, KONIEC = 1.45;
  /* lista: [{c, r, cx, cy, kind}]; hc: Hardcore (ogniste meteory) */
  function start(lista, hc) {
    var l = lista.slice().sort(function (a, b) { return a.c - b.c || a.r - b.r; });
    F = { l: l, t: 0, hc: !!hc, total: PIERWSZY + SPADA + (l.length - 1) * ODSTEP + KONIEC, cue: [] };
  }
  function aktywna() { return !!F; }
  function pomin() { F = null; }
  function krok(dt) {
    if (!F) return;
    var przed = F.t; F.t += dt;
    F.l.forEach(function (p, i) { var hit = PIERWSZY + SPADA + i * ODSTEP; if (przed < hit && F.t >= hit && host && host.onImpact) host.onImpact(p, i); });
    if (F.t >= F.total) F = null;
  }
  /* stan jednego pola w trakcie sekwencji albo null, gdy sekwencji nie ma */
  function stan(c, r) {
    if (!F) return null;
    for (var i = 0; i < F.l.length; i++) if (F.l[i].c === c && F.l[i].r === r) {
      var hit = PIERWSZY + SPADA + i * ODSTEP, po = F.t - hit;
      return { i: i, po: po, hit: hit, ladowal: po >= 0, sk: wyskok(faza(po, 0.04, 0.45)), z: faza(po, 0.4, 0.4), blysk: 1 - faza(po, 0.8, 0.5), a: (0.5 + 0.25 * puls(F.t, 4)) * faza(F.t, 0.1, 0.4) };
    }
    return null;
  }
  /* meteory i uderzenia nad wszystkim */
  function nadWszystkim(g) {
    if (!F) return;
    F.l.forEach(function (p, i) {
      var hit = PIERWSZY + SPADA + i * ODSTEP;
      meteor(g, p.kind, p.cx, p.cy, faza(F.t, hit - SPADA, SPADA), F.hc, p.cx > 640 ? 90 : 110);
      uderzenie(g, p.kind, p.cx, p.cy, F.t - hit, F.hc);
    });
  }
  /* wstrząs obrazu od najświeższego uderzenia */
  function wstrzas() {
    if (!F) return null;
    var best = 0;
    F.l.forEach(function (p, i) { var dt = F.t - (PIERWSZY + SPADA + i * ODSTEP); if (dt >= 0 && dt < 0.3) best = Math.max(best, 4.5 * (1 - dt / 0.3) * Math.sin(dt * 95 + 1)); });
    return best ? { x: best, y: best * 0.7 } : null;
  }

  return { init: init, kind: kind, podstawka: podstawka, pod: pod, zapowiedz: zapowiedz, krysztaly: krysztaly, start: start, aktywna: aktywna, pomin: pomin, krok: krok, stan: stan, nadWszystkim: nadWszystkim, wstrzas: wstrzas, RUNY: RUNY };
})();
