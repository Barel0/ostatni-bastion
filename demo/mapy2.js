/* Mapy w nowym wyglądzie (szkice zatwierdzone 2026-12-01). Podłoże liczone punkt po punkcie z kafli (assets-maps2.js) i linii drogi,
   więc pasuje do każdej losowej trasy: trawa/płyty/paski, droga z krawędzią i poświatą, rzeki i lawa z mostem, boczne pasy,
   a na wierzchu kamyki, kępy i płoty (sprite'y m2_<mapa>_*). Opis map: ASSETS.m2.spec (z demo/tools/pack_maps2.py, wzory z tools/mapy2/spec.py).
   MAPY2.paint(g, mapa, komórki, ziarno, ext, opcje) maluje obszar ext (jednostki planszy) na płótnie g; zwraca false, gdy kafle
   jeszcze się nie wczytały (wtedy gra rysuje starą mapę, a MAPY2.want(mapa, funkcja) woła funkcję po wczytaniu). */
var MAPY2 = (function () {
  'use strict';
  var CW = 80, TOP = 62;
  var imul = Math.imul, floor = Math.floor, ceil = Math.ceil, sqrt = Math.sqrt, exp = Math.exp, sin = Math.sin, abs = Math.abs, min = Math.min, max = Math.max;
  var PI = Math.PI, TAU = PI * 2;

  /* ---------- szum wartościowy ---------- */
  function h2(ix, iy, seed) {
    var n = (imul(ix | 0, 374761393) + imul(iy | 0, 668265263) + imul(seed | 0, 2246822519 | 0)) >>> 0;
    n = imul(n ^ (n >>> 13), 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) & 0xffff) / 65535;
  }
  function vn(x, y, sc, seed) {
    x /= sc; y /= sc;
    var ix = floor(x), iy = floor(y), fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var a = h2(ix, iy, seed), b = h2(ix + 1, iy, seed), c = h2(ix, iy + 1, seed), d = h2(ix + 1, iy + 1, seed);
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  }
  /* szum o skali sc (jedn.): duże skale z siatki zapisanej co sc/3, małe liczone wprost */
  function noise(sc, seed, x0, y0, x1, y1) {
    if (sc < 7) return function (x, y) { return vn(x, y, sc, seed); };
    var st = sc / 3, nx = ceil((x1 - x0) / st) + 4, ny = ceil((y1 - y0) / st) + 4, a = new Float32Array(nx * ny), i, j;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) a[j * nx + i] = vn(x0 + (i - 1) * st, y0 + (j - 1) * st, sc, seed);
    return function (x, y) {
      var u = (x - x0) / st + 1, v = (y - y0) / st + 1, iu = floor(u), iv = floor(v), fu = u - iu, fv = v - iv;
      if (iu < 0) { iu = 0; fu = 0; } else if (iu > nx - 2) { iu = nx - 2; fu = 1; }
      if (iv < 0) { iv = 0; fv = 0; } else if (iv > ny - 2) { iv = ny - 2; fv = 1; }
      var p = iv * nx + iu;
      return (a[p] * (1 - fu) + a[p + 1] * fu) * (1 - fv) + (a[p + nx] * (1 - fu) + a[p + nx + 1] * fu) * fv;
    };
  }
  function sm(a, b, v) { var t = (v - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function lcg(seed) { var v = (Math.abs(seed | 0) % 2147483646) + 1; return function () { v = (v * 16807) % 2147483647; return (v - 1) / 2147483646; }; }
  var colCache = {};
  function kol(h) {
    if (!colCache[h]) colCache[h] = [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255];
    return colCache[h];
  }

  /* ---------- kafle ---------- */
  var tiles = {}, order = [], waiting = {}, pinned = '';
  function spec(id) { return window.ASSETS && ASSETS.m2 && ASSETS.m2.spec[id]; }
  function has(id) { return !!spec(id); }
  function ready(id) { return !!tiles[id]; }
  function dataOf(im) {
    var c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    var x = c.getContext('2d'); x.drawImage(im, 0, 0);
    return { n: im.width, d: x.getImageData(0, 0, im.width, im.height).data, lv: {} };
  }
  /* kafel zmniejszony o 2^k (do miniatur), żeby nie mrugał szumem */
  function level(t, k) {
    if (!k) return t;
    if (t.lv[k]) return t.lv[k];
    var n = max(8, t.n >> k), c = document.createElement('canvas'), x;
    c.width = c.height = t.n;
    x = c.getContext('2d'); x.putImageData(new ImageData(t.d, t.n, t.n), 0, 0);
    var c2 = document.createElement('canvas'); c2.width = c2.height = n;
    x = c2.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(c, 0, 0, n, n);
    t.lv[k] = { n: n, d: x.getImageData(0, 0, n, n).data, lv: {} };
    return t.lv[k];
  }
  /* kafle HD (tryb PC): gęstsze kafle tej samej mapy; zastępują zwykłe dopiero po wczytaniu, potem woła cb (odświeżenie tła) */
  var hdSrc = {};
  function hdTiles(id, uris, cb) {
    hdSrc[id] = uris;
    var got = [], left = 2;
    uris.forEach(function (u, i) {
      var im = new Image();
      im.onload = im.onerror = function () {
        if (im.width) got[i] = dataOf(im);
        if (--left || !got[0] || !got[1]) return;
        if (order.indexOf(id) < 0) order.push(id);
        tiles[id] = { tlo: got[0], droga: got[1] };
        if (cb) cb();
      };
      im.src = u;
    });
  }
  function want(id, cb) {
    if (tiles[id]) { if (cb) cb(); return; }
    var w = waiting[id];
    if (w) { if (cb) w.push(cb); return; }
    w = waiting[id] = cb ? [cb] : [];
    var src = hdSrc[id] || ASSETS.m2.tile[id], got = [], left = 2;
    src.forEach(function (u, i) {
      var im = new Image();
      im.onload = im.onerror = function () {
        if (im.width) got[i] = dataOf(im);
        if (--left) return;
        delete waiting[id];
        if (got[0] && got[1]) {
          tiles[id] = { tlo: got[0], droga: got[1] }; order.push(id);
          for (var k = 0; order.length > 4 && k < order.length;) { if (order[k] === pinned || order[k] === id) k++; else delete tiles[order.splice(k, 1)[0]]; }
          w.forEach(function (f) { f(); });
        }
      };
      im.src = u;
    });
  }

  /* ---------- malowanie ---------- */
  function paint(g, id, cells, seed, ext, o) {
    var sp = spec(id), T = tiles[id];
    if (!sp || !T) return false;
    o = o || {};
    var tr = g.getTransform ? g.getTransform() : null;
    var S = o.res || (tr ? sqrt(tr.a * tr.a + tr.b * tr.b) : 1);
    S = max(0.2, min(o.max || 1.0, S));           // o.max: największa gęstość malowania (px na jednostkę); telefon 1, tryb PC więcej
    var x0 = ext.x0, y0 = ext.y0, x1 = ext.x1, y1 = ext.y1, W = ceil((x1 - x0) * S), H = ceil((y1 - y0) * S), N = W * H;
    var L = sp.L, R = sp.R, DR = sp.dr, sprites = o.sprites !== false && !!o.spr;
    var hasRiver = L.typ === 'rzeka' && x0 < -170, lava2 = R.typ === 'rzeka_prawa';

    /* --- linia drogi: odcinki z zaokrąglonymi rogami --- */
    function sx(c) { return c * CW + CW / 2; }
    function sy(r) { return TOP + r * CW + CW / 2; }
    var pts = cells.map(function (p) { return [sx(p[0]), sy(p[1])]; });
    pts[0] = [x0 - 120, pts[0][1]];
    pts.push([pts[pts.length - 1][0] + 0.75 * CW, pts[pts.length - 1][1]]);
    var st = [pts[0]], i, j;
    for (i = 1; i < pts.length - 1; i++) {
      var a = st[st.length - 1], b = pts[i], c = pts[i + 1];
      if (abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-6) st.push(b);
    }
    st.push(pts[pts.length - 1]);
    var line = [st[0]], PR = 38;
    for (i = 1; i < st.length - 1; i++) {
      var A = st[i - 1], B = st[i], C = st[i + 1];
      var l1 = sqrt((A[0] - B[0]) * (A[0] - B[0]) + (A[1] - B[1]) * (A[1] - B[1])), l2 = sqrt((C[0] - B[0]) * (C[0] - B[0]) + (C[1] - B[1]) * (C[1] - B[1]));
      var r = min(PR, l1 / 2, l2 / 2), u1 = [(A[0] - B[0]) / l1, (A[1] - B[1]) / l1], u2 = [(C[0] - B[0]) / l2, (C[1] - B[1]) / l2];
      var p1 = [B[0] + u1[0] * r, B[1] + u1[1] * r], p2 = [B[0] + u2[0] * r, B[1] + u2[1] * r];
      for (var k = 0; k <= 10; k++) {
        var t = k / 10;
        line.push([(1 - t) * (1 - t) * p1[0] + 2 * (1 - t) * t * B[0] + t * t * p2[0], (1 - t) * (1 - t) * p1[1] + 2 * (1 - t) * t * B[1] + t * t * p2[1]]);
      }
    }
    line.push(st[st.length - 1]);

    var D = new Float32Array(N), SA = new Float32Array(N), cum = 0, ZAS = 110;
    for (i = 0; i < N; i++) D[i] = 1e4;
    for (i = 0; i + 1 < line.length; i++) {
      var ax = line[i][0], ay = line[i][1], bx = line[i + 1][0], by = line[i + 1][1], vx = bx - ax, vy = by - ay, ln2 = vx * vx + vy * vy;
      if (ln2 < 1e-6) continue;
      var ln = sqrt(ln2);
      var ia = max(0, floor((min(ax, bx) - ZAS - x0) * S)), ib = min(W, ceil((max(ax, bx) + ZAS - x0) * S)), ja = max(0, floor((min(ay, by) - ZAS - y0) * S)), jb = min(H, ceil((max(ay, by) + ZAS - y0) * S));
      for (j = ja; j < jb; j++) {
        var py = y0 + (j + 0.5) / S - ay;
        for (var ii = ia; ii < ib; ii++) {
          var px = x0 + (ii + 0.5) / S - ax, tt = (px * vx + py * vy) / ln2;
          tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
          var ex = px - vx * tt, ey = py - vy * tt, dd = sqrt(ex * ex + ey * ey), q = j * W + ii;
          if (dd < D[q]) { D[q] = dd; SA[q] = cum + tt * ln; }
        }
      }
      cum += ln;
    }

    /* --- szumy --- */
    var X0 = x0 - 20, Y0 = y0 - 20, X1 = x1 + 20, Y1 = y1 + 20;
    function nz(sc, sd) { return noise(sc, sd, X0, Y0, X1, Y1); }
    var n15 = nz(15, 3), n260 = nz(260, 9), n230 = nz(230, 21), n70 = nz(70, 31), n55 = nz(55, 71), n120 = nz(120, 61), n30 = nz(30, 63);
    var n60l = nz(60, 33), n60r = nz(60, 41), n45 = nz(45, 43), n28 = nz(28, 47), n17 = nz(17, 49), n22 = nz(22, 47), n11 = nz(11, 49), n40 = nz(40, 73), n34 = nz(34, 33);
    function n6(x, y) { return vn(x, y, 6, 4); }

    var tlo0 = level(T.tlo, 0), dro0 = level(T.droga, 0), sh = 0;
    var tpg = tlo0.n / 480;                        // teksele na jednostkę
    while (tpg / S > 1.6 && sh < 4) { sh++; tpg /= 2; }
    var TL = level(T.tlo, sh), DRL = level(T.droga, sh), NT = TL.n, TD = TL.d, ND = DRL.n, DD = DRL.d;
    var tpt = (sp.tp || 1) * tpg, tpd = (DR.powt || 1) * tpg;
    var shadeA = sp.sz[0], shadeB = sp.sz[1];
    var tint = DR.tint && DR.tint !== 'ffffff' ? kol(DR.tint) : null, desat = DR.desat === undefined || DR.desat === null ? 1 : DR.desat;
    var rantC = kol(DR.rant), rantA = DR.rant_a;
    var glowC = DR.krawedz_swiecenie ? kol(DR.krawedz_swiecenie) : null, brC = sp.dr.linia_kol ? kol(sp.dr.linia_kol) : null, brK = sp.dr.linia_kraw ? kol(sp.dr.linia_kraw) : null;
    var bridge = hasRiver ? L.most : null;
    var out = new Uint8ClampedArray(N * 4), RZ = hasRiver ? new Float32Array(N) : null, RZ2 = lava2 ? new Float32Array(N) : null;
    var r_, g_, b_;                                // bieżący kolor piksela
    function mix(c, m) { r_ += (c[0] - r_) * m; g_ += (c[1] - g_) * m; b_ += (c[2] - b_) * m; }
    function mul(m) { r_ *= m; g_ *= m; b_ *= m; }
    var lakes = [];
    if (L.typ === 'rzeka' && id === 'coven') {                // zielone kępy rzęsy w mokradle
      var rl = lcg(seed + 17);
      for (i = 0; i < 40; i++) lakes.push([-172 + (rl() - 0.5) * 52, y0 + rl() * (y1 - y0), 4.5 + rl() * 4, 0.85 + 0.3 * rl()]);
    }
    /* rzeka / lawa: zwraca odległość od brzegu (ujemna = woda), koloruje piksel */
    function liquid(x, y, cx, hw, c) {
      var sr = cx + sin(y / 97 + 1.3) * 13 + (n60r(x, y) - 0.5) * 18;
      var d = abs(x - sr) - (hw + (n45(x, y) - 0.5) * 12);
      if (d > 60) return d;
      var bc = kol(c.brzeg), bm = 1 + 0.25 * (vn(x, y, 3, 45) - 0.5);
      var m = 1 - sm(7, 11, d);
      if (m > 0) { r_ += (bc[0] * bm - r_) * m; g_ += (bc[1] * bm - g_) * m; b_ += (bc[2] * bm - b_) * m; }
      var bd = (d - 10) / 3; mul(1 - 0.28 * exp(-bd * bd));
      var gl = sm(-hw, 0, d), w0 = kol(c.woda[0]), w1 = kol(c.woda[1]), gp = Math.pow(gl, 1.4);
      var wr = w0[0] + (w1[0] - w0[0]) * gp, wg = w0[1] + (w1[1] - w0[1]) * gp, wb = w0[2] + (w1[2] - w0[2]) * gp, fc = kol(c.fala), pc = kol(c.piana), mm;
      if (c.lod) {
        mm = sm(0.55, 0.8, n22(x, y)) * 0.5; wr += (fc[0] - wr) * mm; wg += (fc[1] - wg) * mm; wb += (fc[2] - wb) * mm;
        mm = (1 - sm(0, 0.035, abs(n11(x, y) - 0.5))) * 0.7; wr += (0.353 - wr) * mm; wg += (0.478 - wg) * mm; wb += (0.627 - wb) * mm;
      } else {
        var fa = sin((y + sin(x / 9) * 5 + n28(x, y) * 38) / 12 * TAU / 1.7);
        mm = sm(0.80, 0.99, fa) * sm(0.48, 0.66, n17(x, y)) * (c.swiecenie ? 0.9 : 0.75);
        wr += (fc[0] - wr) * mm; wg += (fc[1] - wg) * mm; wb += (fc[2] - wb) * mm;
        var pd = (d + 2.6) / 1.9;
        mm = exp(-pd * pd) * sm(0.32, 0.6, vn(x, y, 6, 51)) * 0.9;
        wr += (pc[0] - wr) * mm; wg += (pc[1] - wg) * mm; wb += (pc[2] - wb) * mm;
      }
      if (c.swiecenie) { var gg = 1 + 0.55 * Math.pow(gl, 0.8); wr = wr * gg + fc[0] * 0.05; wg = wg * gg + fc[1] * 0.05; wb = wb * gg + fc[2] * 0.05; }
      for (var q = 0; q < lakes.length; q++) {
        var lk = lakes[q], dx = x - lk[0], dy = (y - lk[1]) * 1.25;
        if (dx * dx + dy * dy < lk[2] * lk[2]) { wr = 0.165 * lk[3]; wg = 0.416 * lk[3]; wb = 0.212 * lk[3]; }
      }
      m = 1 - sm(-1, 0.8, d);
      r_ += (wr - r_) * m; g_ += (wg - g_) * m; b_ += (wb - b_) * m;
      if (c.swiecenie && d > 0) { var hh = d / 16; hh = exp(-hh * hh) * 0.16; r_ += fc[0] * hh; g_ += fc[1] * hh; b_ += fc[2] * hh; }
      return d;
    }
    var tx, ty, uu, vv, ia2;
    function samp(data, n, tp, x, y, shx, shy) {
      uu = floor((x + shx) * tp); vv = floor((y + shy) * tp);
      uu = ((uu % n) + n) % n; vv = ((vv % n) + n) % n;
      ia2 = (vv * n + uu) * 4;
    }
    var edgeCenter = sx(cells[0][0]);
    /* --- główna pętla --- */
    for (j = 0; j < H; j++) {
      var y = y0 + (j + 0.5) / S;
      var cy = floor((y - TOP) / CW), by_ = (((y - TOP) % CW) + CW) % CW; by_ = min(by_, CW - by_);
      for (i = 0; i < W; i++) {
        var x = x0 + (i + 0.5) / S, q = j * W + i, d = D[q];
        /* trawa / podłoga */
        samp(TD, NT, tpt, x, y, 86.5, 20);
        r_ = TD[ia2] / 255; g_ = TD[ia2 + 1] / 255; b_ = TD[ia2 + 2] / 255;
        var mm0 = sm(0.42, 0.62, n260(x, y));
        if (mm0 > 0.002) { samp(TD, NT, tpt, x, y, 305.5, 251.5); r_ += (TD[ia2] / 255 - r_) * mm0; g_ += (TD[ia2 + 1] / 255 - g_) * mm0; b_ += (TD[ia2 + 2] / 255 - b_) * mm0; }
        var ck = ((floor(x / CW) + cy) & 1) ? shadeA : shadeB;
        var bx_ = (((x % CW) + CW) % CW); bx_ = min(bx_, CW - bx_);
        mul((1 + 0.13 * (n230(x, y) - 0.5)) * ck * (1 - 0.04 * (1 - sm(0.6, 2.2, min(bx_, by_)))));
        /* pasy po bokach */
        if (R.typ === 'kafel' || R.typ === 'bruzdy') {
          var kr = 1332 + (n70(x, y) - 0.5) * 36, mr = sm(-1.5, 1.5, x - kr);
          if (mr > 0.002) {
            var cr, cg, cb;
            if (R.typ === 'kafel') {
              var tdat = R.kafel === 'droga' ? DD : TD, tn = R.kafel === 'droga' ? ND : NT;
              samp(tdat, tn, R.kafel === 'droga' ? tpd / (DR.powt || 1) : tpt / (sp.tp || 1), x, y, 216.5, 35.5);
              cr = tdat[ia2] / 255; cg = tdat[ia2 + 1] / 255; cb = tdat[ia2 + 2] / 255;
              var sz_ = (cr + cg + cb) / 3, tc = kol(R.tint), jm = 1.3 * R.jas * (1 + 0.16 * (n55(x, y) - 0.5));
              cr = (sz_ + (cr - sz_) * 0.75) * tc[0] * jm; cg = (sz_ + (cg - sz_) * 0.75) * tc[1] * jm; cb = (sz_ + (cb - sz_) * 0.75) * tc[2] * jm;
              if (R.linia && abs(x - (kr + 40)) < 2.2 && ((y % 46) + 46) % 46 < 30) { var lc = kol(R.linia); cr = lc[0]; cg = lc[1]; cb = lc[2]; }
            } else {                                          // pole zboża: bruzdy
              var bru = 0.5 + 0.5 * sin((x * 0.93 + y * 0.38) / 15 * TAU), mk = sm(0.55, 0.95, 1 - bru) * 0.8, pj = (1 + 0.2 * (n34(x, y) - 0.5)) * (1 + 0.5 * (vn(x, y, 2.4, 35) - 0.5));
              cr = (0.788 + (0.561 - 0.788) * mk) * pj; cg = (0.635 + (0.424 - 0.635) * mk) * pj; cb = (0.235 + (0.149 - 0.235) * mk) * pj;
            }
            r_ += (cr - r_) * mr; g_ += (cg - g_) * mr; b_ += (cb - b_) * mr;
            var kd = (x - kr + 3) / 4; mul(1 - (R.typ === 'bruzdy' ? 0.24 : 0.2) * exp(-kd * kd));
          }
        } else if (R.typ === 'paski') {
          var kp = 1306 + (n70(x, y) - 0.5) * 10, mp = sm(-1.5, 1.5, x - kp);
          if (mp > 0.002) {
            var sk = (x + y) / R.szer_pas * PI, pk = sm(-0.05, 0.05, sin(sk)), k1 = kol(R.kol[0]), k2 = kol(R.kol[1]), f = (1 + 0.1 * sin(sk * 0.5)) * (1 + 0.1 * (n40(x, y) - 0.5));
            r_ += ((k2[0] + (k1[0] - k2[0]) * pk) * f - r_) * mp; g_ += ((k2[1] + (k1[1] - k2[1]) * pk) * f - g_) * mp; b_ += ((k2[2] + (k1[2] - k2[2]) * pk) * f - b_) * mp;
            var pd2 = (x - kp + 4) / 5; mul(1 - 0.35 * exp(-pd2 * pd2));
          }
        }
        if (x0 > -120 ? false : (L.typ === 'paski' || L.typ === 'kafel')) {
          if (L.typ === 'paski') {
            var kl = -26 + (n60l(x, y) - 0.5) * 10, ml = 1 - sm(-1.5, 1.5, x - kl);
            if (ml > 0.002) {
              var sl = (x + y) / L.szer_pas * PI, pl = sm(-0.05, 0.05, sin(sl)), l1 = kol(L.kol[0]), l2 = kol(L.kol[1]), fl = (1 + 0.1 * sin(sl * 0.5)) * (1 + 0.1 * (n40(x, y) - 0.5));
              r_ += ((l2[0] + (l1[0] - l2[0]) * pl) * fl - r_) * ml; g_ += ((l2[1] + (l1[1] - l2[1]) * pl) * fl - g_) * ml; b_ += ((l2[2] + (l1[2] - l2[2]) * pl) * fl - b_) * ml;
              var pd3 = (x - kl - 4) / 5; mul(1 - 0.35 * exp(-pd3 * pd3));
            }
          } else {
            var ml2 = 1 - sm(-1.5, 1.5, x + 150);
            if (ml2 > 0.002) {
              var tdl = L.kafel === 'droga' ? DD : TD, tnl = L.kafel === 'droga' ? ND : NT;
              samp(tdl, tnl, L.kafel === 'droga' ? tpd / (DR.powt || 1) : tpt / (sp.tp || 1), x, y, 216.5, 35.5);
              var s2 = (tdl[ia2] + tdl[ia2 + 1] + tdl[ia2 + 2]) / 765, tl = kol(L.tint), jl = 1.3 * L.jas * (1 + 0.16 * (n55(x, y) - 0.5));
              r_ += ((s2 + (tdl[ia2] / 255 - s2) * 0.75) * tl[0] * jl - r_) * ml2; g_ += ((s2 + (tdl[ia2 + 1] / 255 - s2) * 0.75) * tl[1] * jl - g_) * ml2; b_ += ((s2 + (tdl[ia2 + 2] / 255 - s2) * 0.75) * tl[2] * jl - b_) * ml2;
            }
          }
        }
        /* rzeka z lewej, lawa z prawej */
        var rzd = 1e4;
        if (hasRiver && abs(x + 172) < L.szer + 95) { rzd = liquid(x, y, -172, L.szer, L); }
        if (RZ) RZ[q] = rzd;
        if (lava2) { var rz2 = 1e4; if (abs(x - 1472) < 24 + 95) rz2 = liquid(x, y, 1472, 24, R); RZ2[q] = rz2; }
        /* droga */
        if (d < 75) {
          var Dw = d + (n15(x, y) - 0.5) * 3.4 + (n6(x, y) - 0.5) * 1.4;
          samp(DD, ND, tpd, x, y, 48.5, 155.5);
          var zr = DD[ia2] / 255, zg = DD[ia2 + 1] / 255, zb = DD[ia2 + 2] / 255, zs = (zr + zg + zb) / 3;
          zr = zs + (zr - zs) * desat; zg = zs + (zg - zs) * desat; zb = zs + (zb - zs) * desat;
          if (tint) { zr *= tint[0]; zg *= tint[1]; zb *= tint[2]; }
          var kd2 = (Dw - 12.5) / 3.2, zm = (1 + 0.10 * (n120(x, y) - 0.5)) * (1 - 0.28 * sm(19, 34, Dw)) * (1 - 0.07 * exp(-kd2 * kd2) * sm(0.25, 0.65, n30(x, y))) * (1 + 0.05 * exp(-(Dw / 6) * (Dw / 6)));
          zr *= zm; zg *= zm; zb *= zm;
          mul(1 - 0.27 * (1 - sm(34, 52, Dw)) * sm(31, 34, Dw));
          var rd = (Dw - 35.2) / 2.2; mix(rantC, exp(-rd * rd) * rantA);
          var md = 1 - sm(32.6, 34.4, Dw);
          if (md > 0) { r_ += (zr - r_) * md; g_ += (zg - g_) * md; b_ += (zb - b_) * md; }
          /* linie na drodze */
          if (DR.linie === 'przerywana' && md > 0) {
            if (d < 1.6 && SA[q] % 30 < 17) mix(brC, md * 0.92);
            if (abs(d - 24.5) < 0.9) mix(brK, md * 0.85);
          }
          if (glowC) {
            var gd = (d - 29) / 3.5;
            var hl = exp(-gd * gd) * 0.2 * md; r_ += glowC[0] * hl; g_ += glowC[1] * hl; b_ += glowC[2] * hl;
            if (abs(d - 29) < 1 && (!DR.krawedz_kreski || SA[q] % 22 < 13)) mix(glowC, md * 0.95);
            var gw = (Dw - 36.5) / 3, gh = exp(-gw * gw) * 0.13 * (1 - md); r_ += glowC[0] * gh; g_ += glowC[1] * gh; b_ += glowC[2] * gh;
          }
          /* most */
          if (bridge && rzd < 40) {
            var nm = 1 - sm(-1, 1, rzd - 12), mb = md * nm;
            if (mb > 0.002) {
              var br, bg, bb, base;
              if (bridge === 'deski' || bridge === 'deski_ciemne') {
                var nr = floor(x / 13), sz2 = ((x % 13) + 13) % 13; sz2 = min(sz2, 13 - sz2);
                var los = sin(nr * 12.9898) * 43758.5453; los -= floor(los);
                base = bridge === 'deski' ? [0.604, 0.424, 0.235] : [0.353, 0.267, 0.188];
                var fm = (0.84 + 0.3 * los) * (0.5 + 0.5 * sm(0.3, 1.8, sz2));
                br = base[0] * fm; bg = base[1] * fm; bb = base[2] * fm;
              } else if (bridge === 'metal') {
                var gx = ((x % 16) + 16) % 16, gy = ((y % 16) + 16) % 16, fg = min(min(gx, 16 - gx), min(gy, 16 - gy));
                var lm = sin(floor(x / 16) * 12.9898 + floor(y / 16) * 78.233) * 43758.5453; lm -= floor(lm);
                var fm2 = (0.9 + 0.2 * lm) * (0.55 + 0.45 * sm(0.3, 1.8, fg));
                br = 0.408 * fm2; bg = 0.439 * fm2; bb = 0.494 * fm2;
              } else {
                var rz_ = floor(y / 12), kx = x + ((rz_ & 1) ? 7.5 : 0), gx2 = ((kx % 15) + 15) % 15, gy2 = ((y % 12) + 12) % 12, fg2 = min(min(gx2, 15 - gx2), min(gy2, 12 - gy2));
                var lk2 = sin(floor(kx / 15) * 12.9898 + rz_ * 78.233) * 43758.5453; lk2 -= floor(lk2);
                base = bridge === 'kamien' ? [0.639, 0.604, 0.541] : [0.353, 0.353, 0.408];
                var fm3 = (0.86 + 0.27 * lk2) * (0.62 + 0.38 * sm(0.4, 2.2, fg2));
                br = base[0] * fm3; bg = base[1] * fm3; bb = base[2] * fm3;
              }
              var bf = (1 + 0.2 * (vn(x, y, 2.2, 57) - 0.5)) * (1 - 0.26 * sm(20, 34, Dw));
              br *= bf; bg *= bf; bb *= bf;
              r_ += (br - r_) * mb; g_ += (bg - g_) * mb; b_ += (bb - b_) * mb;
              var ld = (d - 35) / 2.4, lw_ = exp(-ld * ld) * (1 - sm(-1, 1, rzd - 12));
              if (lw_ > 0.002) {
                var lc2 = bridge.indexOf('deski') === 0 ? [0.361, 0.243, 0.133] : bridge === 'metal' ? [0.235, 0.267, 0.306] : [0.353, 0.353, 0.392];
                mix(lc2, lw_);
              }
              if (bridge === 'metal' && glowC && abs(d - 29) < 1) mix(glowC, mb * 0.9);
            }
            if (y > 0) mul(1 - 0.38 * (1 - sm(34, 58, d)) * sm(33, 36, d) * (1 - sm(-2, 2, rzd)));
          }
        }
        var o4 = q * 4;
        out[o4] = r_ * 255 + 0.5; out[o4 + 1] = g_ * 255 + 0.5; out[o4 + 2] = b_ * 255 + 0.5; out[o4 + 3] = 255;
      }
    }
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    cv.getContext('2d').putImageData(new ImageData(out, W, H), 0, 0);
    g.save(); g.imageSmoothingEnabled = true;
    g.drawImage(cv, x0, y0, W / S, H / S);
    g.restore();
    if (!sprites) return true;

    /* --- kamyki, kępy, płoty --- */
    var rnd = lcg(seed * 7 + 5), els = [], nk = sp.nk, np = sp.np, nid = 'm2_' + id + '_';
    function cand(test) {
      var res = [];
      for (j = 0; j < H; j++) for (i = 0; i < W; i++) {
        var q2 = j * W + i;
        if (test(q2, x0 + (i + 0.5) / S, y0 + (j + 0.5) / S)) res.push([x0 + (i + 0.5) / S, y0 + (j + 0.5) / S]);
      }
      return res;
    }
    function poisson(c, gap) {
      for (var a2 = c.length - 1; a2 > 0; a2--) { var b2 = floor(rnd() * (a2 + 1)), tmp = c[a2]; c[a2] = c[b2]; c[b2] = tmp; }
      var grid = {}, wyn = [];
      c.forEach(function (p) {
        var gx = floor(p[0] / gap), gy = floor(p[1] / gap), bad = false;
        for (var dx = -1; dx <= 1 && !bad; dx++) for (var dy = -1; dy <= 1 && !bad; dy++) {
          var cell = grid[(gx + dx) + ',' + (gy + dy)];
          if (cell) for (var z = 0; z < cell.length; z++) { var ex = cell[z][0] - p[0], ey = cell[z][1] - p[1]; if (ex * ex + ey * ey < gap * gap) { bad = true; break; } }
        }
        if (!bad) { (grid[gx + ',' + gy] || (grid[gx + ',' + gy] = [])).push(p); wyn.push(p); }
      });
      return wyn;
    }
    function add(y, name, x, yy, k, flip) { els.push([y, name, x, yy, k, flip]); }
    function rr(a, b) { return a + (b - a) * rnd(); }
    var pozaRz = function (q2) { return (!RZ || RZ[q2] > 10) && (!RZ2 || RZ2[q2] > 10); };
    var kraj = function (x, y) { return 1332 + (n70(x, y) - 0.5) * 36; };
    poisson(cand(function (q2) { return abs(D[q2] - 36.2) < 0.55 && pozaRz(q2); }), sp.od).forEach(function (p) {
      add(p[1], nid + 'k' + floor(rnd() * nk), p[0], p[1] + 2, rr(0.44, 0.62) * sp.ks, rnd() < 0.5);
    });
    var rightKafel = R.typ === 'kafel' || R.typ === 'bruzdy';
    poisson(cand(function (q2, x, y) { return abs(D[q2] - 44.5) < 0.6 && pozaRz(q2) && (rightKafel ? x < kraj(x, y) - 8 : x < 1290); }), 25).forEach(function (p) {
      if (rnd() < sp.kp) {
        var ix = sp.kf ? (rnd() < 0.86 ? floor(rnd() * sp.kf) : sp.kf + floor(rnd() * (np - sp.kf))) : floor(rnd() * np);
        add(p[1], nid + 'p' + ix, p[0], p[1] + 3, rr(0.34, 0.52), false);
      }
    });
    if (hasRiver) {
      poisson(cand(function (q2) { return abs(RZ[q2] - 3) < 0.7 && D[q2] > 52; }), 21).forEach(function (p) {
        if (rnd() < 0.62) add(p[1], nid + 'k' + floor(rnd() * nk), p[0], p[1] + 3, rr(0.38, 0.8), false);
      });
      poisson(cand(function (q2) { return abs(RZ[q2] - 15) < 0.7 && D[q2] > 52; }), 24).forEach(function (p) {
        if (rnd() < 0.7) add(p[1], nid + 'p' + floor(rnd() * np), p[0], p[1] + 3, rr(0.42, 0.7), false);
      });
      if (L.poreczy) {
        poisson(cand(function (q2, x, y) { return abs(D[q2] - 40.5) < 0.6 && abs(x - (-172 + sin(y / 97 + 1.3) * 13)) < 62; }), 12.5).forEach(function (p) {
          add(p[1] + 0.5, nid + 'k' + floor(rnd() * nk), p[0], p[1] + 3, rr(0.66, 0.76), false);
        });
      }
    }
    if (R.typ === 'kafel') {
      poisson(cand(function (q2, x, y) { return x > kraj(x, y) + 14 && D[q2] > 50 && (!RZ2 || RZ2[q2] > 10); }), 34).forEach(function (p) {
        if (rnd() < 0.6) add(p[1], nid + 'k' + floor(rnd() * nk), p[0], p[1] + 3, rr(0.3, 0.6), false);
        else add(p[1], nid + 'p' + floor(rnd() * np), p[0], p[1] + 3, rr(0.35, 0.55), false);
      });
    }
    if (R.zloto && sp.ng) {
      poisson(cand(function (q2, x, y) { return x > kraj(x, y) + 9 && D[q2] > 50; }), 15.5).forEach(function (p) {
        add(p[1], nid + 'g' + floor(rnd() * sp.ng), p[0], p[1] + 3, rr(0.4, 0.58), false);
      });
    }
    if (sp.pl) {
      var cols = [];
      if (R.plot) cols.push(1322);
      if (L.plot && x0 < -170) cols.push(-150);
      cols.forEach(function (kc) {
        for (var yy = y0 + 40; yy < y1 + 60; yy += 80) {
          if (kc > 0 || abs(yy - sy(cells[0][1])) > 66) add(yy, nid + 'pl', kc, yy, 1, false);
        }
      });
    }
    els.sort(function (a2, b2) { return a2[0] - b2[0]; });
    els.forEach(function (e) { o.spr(g, e[1], e[2], e[3], e[4], e[5]); });
    return true;
  }
  /* tylko do testów w Node: wstawia kafle bez wczytywania obrazków */
  /* kafle mapy bieżącej gry nie są zwalniane, gdy taśma losowania wczytuje inne */
  function pin(id) { pinned = id; }
  function inject(id, tlo, droga) { tiles[id] = { tlo: tlo, droga: droga }; }
  return { paint: paint, has: has, ready: ready, want: want, pin: pin, inject: inject, hdTiles: hdTiles };
}());
