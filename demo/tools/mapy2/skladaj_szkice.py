# Sklada podloze mapy z czesci 3D wg spec.py.  python -I skladaj2.py <geometria.json> <motyw> <czesci> <pola> <wyj.png> <bastion.png>
import sys, os, json, math, random, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

GEO, MOTYW, CZ, POLA, WYJ = sys.argv[1:6]
BASTION = sys.argv[6] if len(sys.argv) > 6 else None
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from spec import SPEC
SP = SPEC[MOTYW]
G = json.load(open(GEO, encoding='utf-8'))
CW, TOP, S = 80, 62, 2.0
L = G['L']
X0, Y0 = -L['ox'], -L['oy']
W, H = int(round(L['ew'] * S)), int(round(L['eh'] * S))
rnd = random.Random(G['seed'] + 5)
nrnd = np.random.default_rng(G['seed'] + 5)


def sx(c):
    return c * CW + 40


def sy(r):
    return TOP + r * CW + 40


def px(x, y):
    return ((x - X0) * S, (y - Y0) * S)


def szum(skala, ziarno=0):
    g = np.random.default_rng(ziarno + 17)
    nw, nh = int(L['ew'] / skala) + 3, int(L['eh'] / skala) + 3
    m = Image.fromarray((g.random((nh, nw)) * 255).astype(np.uint8))
    m = m.resize((int(nw * skala * S), int(nh * skala * S)), Image.BICUBIC)
    return np.asarray(m, dtype=np.float32)[:H, :W] / 255.0


def gladko(a, b, v):
    t = np.clip((v - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def kafel(nazwa, przes=(0, 0), powt=1):
    t = np.asarray(Image.open(os.path.join(CZ, nazwa)).convert('RGB'), dtype=np.float32) / 255.0
    n = t.shape[0]
    yy = (np.arange(H) * powt + przes[1]) % n
    xx = (np.arange(W) * powt + przes[0]) % n
    return t[yy][:, xx]


def mieszaj(a, b, m):
    return a + (b - a) * m[..., None]


def kolor(h):
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32) / 255.0


def jednolity(h):
    return np.broadcast_to(kolor(h), (H, W, 3)).astype(np.float32)


# ---------------------------------------------------------------- linia drogi
cells = G['cells']
pts = [(sx(c), sy(r)) for c, r in cells]
pts[0] = (X0 - 120, pts[0][1])
pts.append((pts[-1][0] + 0.75 * CW, pts[-1][1]))
prosto = [pts[0]]
for i in range(1, len(pts) - 1):
    a, b, c = prosto[-1], pts[i], pts[i + 1]
    if abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-6:
        prosto.append(b)
prosto.append(pts[-1])
linia = [prosto[0]]
PR = 38.0
for i in range(1, len(prosto) - 1):
    a, b, c = np.array(prosto[i - 1]), np.array(prosto[i]), np.array(prosto[i + 1])
    u1, u2 = (a - b) / np.linalg.norm(a - b), (c - b) / np.linalg.norm(c - b)
    r = min(PR, np.linalg.norm(a - b) / 2, np.linalg.norm(c - b) / 2)
    p1, p2 = b + u1 * r, b + u2 * r
    for k in range(11):
        t = k / 10
        q = (1 - t) ** 2 * p1 + 2 * (1 - t) * t * b + t * t * p2
        linia.append((float(q[0]), float(q[1])))
linia.append(prosto[-1])

D = np.full((H, W), 1e4, dtype=np.float32)
SARC = np.zeros((H, W), dtype=np.float32)
cum = 0.0
for (ax, ay), (bx, by) in zip(linia, linia[1:]):
    vx, vy = bx - ax, by - ay
    ln2 = vx * vx + vy * vy
    if ln2 < 1e-6:
        continue
    ln = math.sqrt(ln2)
    zas = 110
    i0, i1 = max(0, int((min(ax, bx) - zas - X0) * S)), min(W, int((max(ax, bx) + zas - X0) * S) + 1)
    j0, j1 = max(0, int((min(ay, by) - zas - Y0) * S)), min(H, int((max(ay, by) + zas - Y0) * S) + 1)
    if i0 < i1 and j0 < j1:
        gx = X0 + (np.arange(i0, i1) + 0.5) / S - ax
        gy = Y0 + (np.arange(j0, j1) + 0.5) / S - ay
        gx, gy = np.meshgrid(gx.astype(np.float32), gy.astype(np.float32))
        t = np.clip((gx * vx + gy * vy) / ln2, 0, 1)
        d = np.hypot(gx - vx * t, gy - vy * t)
        akt = d < D[j0:j1, i0:i1]
        D[j0:j1, i0:i1] = np.where(akt, d, D[j0:j1, i0:i1])
        SARC[j0:j1, i0:i1] = np.where(akt, cum + t * ln, SARC[j0:j1, i0:i1])
    cum += ln
Dw = D + (szum(15, 3) - 0.5) * 3.4 + (szum(6, 4) - 0.5) * 1.4

XU = X0 + (np.arange(W, dtype=np.float32) + 0.5) / S
YU = Y0 + (np.arange(H, dtype=np.float32) + 0.5) / S
XX, YY = np.meshgrid(XU, YU)
KRAJ_P = 1332 + (szum(70, 31) - 0.5) * 36
KRAJ_L = -150

# ---------------------------------------------------------------- tlo
tlo = kafel('tlo.png', (173, 40), SP['tlo'].get('powt', 1))
tlo = mieszaj(tlo, kafel('tlo.png', (611, 503), SP['tlo'].get('powt', 1)), gladko(0.42, 0.62, szum(260, 9)))
tlo *= (1.0 + 0.13 * (szum(230, 21) - 0.5))[..., None]
a, b = SP['szachownica']
komorka = (np.floor(XX / CW) + np.floor((YY - TOP) / CW)).astype(np.int32) % 2
tlo *= np.where(komorka == 1, a, b)[..., None]
brzeg_u = np.minimum(np.mod(XX, CW), CW - np.mod(XX, CW))
brzeg_v = np.minimum(np.mod(YY - TOP, CW), CW - np.mod(YY - TOP, CW))
tlo *= (1.0 - 0.04 * (1 - gladko(0.6, 2.2, np.minimum(brzeg_u, brzeg_v))))[..., None]
obraz = tlo


def pas_boczny(maska_w, s):
    """Wypelnia obszar (waga 0..1) wg opisu strony: kafel | paski."""
    global obraz
    if s['typ'] == 'kafel':
        g = kafel('droga.png' if s['kafel'] == 'droga' else 'tlo.png', (433, 71))
        sz_ = g.mean(axis=2, keepdims=True)
        g = (sz_ + (g - sz_) * 0.75) * kolor(s['tint']) * 1.3 * s['jas']
        g = g * (1.0 + 0.16 * (szum(55, 71) - 0.5))[..., None]
        if s.get('linia'):
            kr = (np.abs(XX - (KRAJ_P + 40)) < 2.2) & (np.mod(YY, 46) < 30)
            g = np.where(kr[..., None], kolor(s['linia']), g)
        obraz = mieszaj(obraz, np.clip(g, 0, 1).astype(np.float32), maska_w)
    elif s['typ'] == 'paski':
        sk = (XX + YY) / s['szer_pas'] * math.pi
        pasek = gladko(-0.05, 0.05, np.sin(sk))
        k1, k2 = jednolity(s['kol'][0]), jednolity(s['kol'][1])
        g = mieszaj(k2, k1, pasek)
        g = g * (1.0 + 0.1 * np.sin(sk * 0.5))[..., None] * (1.0 + 0.1 * (szum(40, 73) - 0.5))[..., None]
        obraz = mieszaj(obraz, np.clip(g, 0, 1).astype(np.float32), maska_w)


pr = SP['prawy']
if pr['typ'] == 'paski':
    kraj = 1280 + 26 + (szum(60, 31) - 0.5) * 10
    m = gladko(-1.5, 1.5, XX - kraj)
    pas_boczny(m, pr)
    obraz *= (1 - 0.35 * np.exp(-((XX - kraj + 4) / 5.0) ** 2))[..., None]
elif pr['typ'] == 'kafel':
    m = gladko(-1.5, 1.5, XX - KRAJ_P)
    pas_boczny(m, pr)
    obraz *= (1 - 0.2 * np.exp(-((XX - KRAJ_P + 3) / 4.0) ** 2))[..., None]
elif pr['typ'] == 'rzeka_prawa':
    pass

lw = SP['lewy']
if lw['typ'] == 'paski' and L['ox'] > 120:
    kraj = -26 + (szum(60, 33) - 0.5) * 10
    m = 1 - gladko(-1.5, 1.5, XX - kraj)
    pas_boczny(m, lw)
    obraz *= (1 - 0.35 * np.exp(-((XX - kraj - 4) / 5.0) ** 2))[..., None]
elif lw['typ'] == 'kafel' and L['ox'] > 120:
    pas_boczny(1 - gladko(-1.5, 1.5, XX - KRAJ_L), lw)


# ---------------------------------------------------------------- rzeki / lawa / szczeliny
def pas_cieczy(srodek_x, polszer, cfg, kierunek=1):
    """Zwraca (d, gotowe) dla pasa cieczy; rysuje brzeg i ciecz na obrazie."""
    global obraz
    sr = srodek_x + np.sin(YY / 97.0 + 1.3) * 13 + (szum(60, 41) - 0.5) * 18
    d = np.abs(XX - sr) - (polszer + (szum(45, 43) - 0.5) * 12)
    brzeg = jednolity(cfg['brzeg']) * (1 + 0.25 * (szum(3, 45) - 0.5))[..., None]
    obraz = mieszaj(obraz, brzeg.astype(np.float32), 1 - gladko(7, 11, d))
    obraz *= (1 - 0.28 * np.exp(-((d - 10) / 3.0) ** 2))[..., None]
    gleb = gladko(-polszer, 0, d)
    woda = mieszaj(jednolity(cfg['woda'][0]), jednolity(cfg['woda'][1]), gleb ** 1.4)
    if cfg.get('lod'):
        pas = gladko(0.55, 0.8, szum(22, 47)) * 0.5
        woda = mieszaj(woda, jednolity(cfg['fala']), pas)
        rys = 1 - gladko(0.0, 0.035, np.abs(szum(11, 49) - 0.5))
        woda = mieszaj(woda, jednolity('5a7aa0'), rys * 0.7)
    else:
        fala = np.sin((YY + np.sin(XX / 9.0) * 5 + szum(28, 47) * 38) / 12.0 * math.tau / 1.7)
        pasma = gladko(0.80, 0.99, fala) * gladko(0.48, 0.66, szum(17, 49))
        woda = mieszaj(woda, jednolity(cfg['fala']), pasma * (0.9 if cfg.get('swiecenie') else 0.75))
        piana = np.exp(-((d + 2.6) / 1.9) ** 2) * gladko(0.32, 0.6, szum(6, 51))
        woda = mieszaj(woda, jednolity(cfg['piana']), piana * 0.9)
    if cfg.get('swiecenie'):
        woda = woda * (1.0 + 0.55 * gleb[..., None] ** 0.8) + jednolity(cfg['fala']) * 0.05
    if MOTYW == 'coven':
        for k_ in range(40):
            lx, ly = srodek_x + rnd.uniform(-26, 26), Y0 + rnd.uniform(0, L['eh'])
            rr_ = rnd.uniform(4.5, 8.5)
            dd = np.hypot(XX - lx, (YY - ly) * 1.25)
            woda = np.where((dd < rr_)[..., None], kolor('2a6a36') * (0.85 + 0.3 * rnd.random()), woda)
    obraz = mieszaj(obraz, np.clip(woda, 0, 1).astype(np.float32), 1 - gladko(-1.0, 0.8, d))
    if cfg.get('swiecenie'):
        halo = np.exp(-(np.maximum(d, 0) / 16.0) ** 2) * (d > 0)
        obraz += jednolity(cfg['fala']) * (0.16 * halo)[..., None]
    return d, sr


RZEKA = lw['typ'] == 'rzeka' and L['ox'] > 170
rz_d = np.full((H, W), 1e4, dtype=np.float32)
rz_sr = np.zeros((H, W), dtype=np.float32)
if RZEKA:
    rz_d, rz_sr = pas_cieczy(-172, lw['szer'], lw)
rz_d2 = None
if pr['typ'] == 'rzeka_prawa':
    rz_d2, _ = pas_cieczy(1472, 24, pr)

# ---------------------------------------------------------------- droga
dr = SP['droga']
ziemia = kafel('droga.png', (97, 311), dr.get('powt', 1))
szara = ziemia.mean(axis=2, keepdims=True)
ziemia = szara + (ziemia - szara) * dr.get('desat', 1.0)
ziemia *= kolor(dr['tint'])[None, None, :] if dr['tint'] != 'ffffff' else 1.0
ziemia *= (1.0 + 0.10 * (szum(120, 61) - 0.5))[..., None]
cien_brzegu = 1.0 - 0.28 * gladko(19, 34, Dw)
koleiny = 1.0 - 0.07 * np.exp(-((Dw - 12.5) / 3.2) ** 2) * gladko(0.25, 0.65, szum(30, 63))
srodek_j = 1.0 + 0.05 * np.exp(-(Dw / 6.0) ** 2)
ziemia = ziemia * (cien_brzegu * koleiny * srodek_j)[..., None]
kontakt = 1.0 - 0.27 * (1 - gladko(34, 52, Dw)) * gladko(31, 34, Dw)
obraz *= kontakt[..., None]
rant = np.exp(-((Dw - 35.2) / 2.2) ** 2)
obraz = mieszaj(obraz, jednolity(dr['rant']), rant * dr['rant_a'])
maska_drogi = 1 - gladko(32.6, 34.4, Dw)
obraz = mieszaj(obraz, np.clip(ziemia, 0, 1).astype(np.float32), maska_drogi)

# linie na drodze
if dr.get('linie') == 'przerywana':
    kr = (D < 1.6) & (np.mod(SARC, 30.0) < 17.0)
    obraz = mieszaj(obraz, jednolity(dr['linia_kol']), kr.astype(np.float32) * maska_drogi * 0.92)
    for r_ in (24.5,):
        obraz = mieszaj(obraz, jednolity(dr['linia_kraw']), (np.abs(D - r_) < 0.9).astype(np.float32) * maska_drogi * 0.85)
if dr.get('krawedz_swiecenie'):
    kol_s = dr['krawedz_swiecenie']
    linia_s = (np.abs(D - 29.0) < 1.0).astype(np.float32)
    if dr.get('krawedz_kreski'):
        linia_s *= (np.mod(SARC, 22.0) < 13.0).astype(np.float32)
    halo = np.exp(-((D - 29.0) / 3.5) ** 2) * 0.2
    obraz = obraz + jednolity(kol_s) * halo[..., None] * maska_drogi[..., None]
    obraz = mieszaj(obraz, jednolity(kol_s), linia_s * maska_drogi * 0.95)
    obraz += jednolity(kol_s) * (np.exp(-((Dw - 36.5) / 3.0) ** 2) * 0.13 * (1 - maska_drogi))[..., None]

# mosty
bridge = lw.get('most') if RZEKA else None
if bridge:
    na_moscie = (1 - gladko(-1, 1, rz_d - 12))
    m = maska_drogi * na_moscie
    if bridge in ('deski', 'deski_ciemne'):
        ox = 13.0
        nr = np.floor(XX / ox)
        szpara = np.minimum(np.mod(XX, ox), ox - np.mod(XX, ox))
        los = np.mod(np.sin(nr * 12.9898) * 43758.5453, 1.0)
        baza = '9a6c3c' if bridge == 'deski' else '5a4430'
        most = jednolity(baza) * (0.84 + 0.3 * los)[..., None]
        most *= (0.5 + 0.5 * gladko(0.3, 1.8, szpara))[..., None]
    elif bridge == 'metal':
        ox, oy = 16.0, 16.0
        fuga = np.minimum(np.minimum(np.mod(XX, ox), ox - np.mod(XX, ox)), np.minimum(np.mod(YY, oy), oy - np.mod(YY, oy)))
        most = jednolity('68707e') * (0.9 + 0.2 * np.mod(np.sin(np.floor(XX / ox) * 12.9898 + np.floor(YY / oy) * 78.233) * 43758.5453, 1.0))[..., None]
        most *= (0.55 + 0.45 * gladko(0.3, 1.8, fuga))[..., None]
    else:
        ox, oy = 15.0, 12.0
        rzad = np.floor(YY / oy)
        kx = XX + np.where(rzad.astype(np.int32) % 2 == 0, 0, ox / 2)
        fuga = np.minimum(np.minimum(np.mod(kx, ox), ox - np.mod(kx, ox)), np.minimum(np.mod(YY, oy), oy - np.mod(YY, oy)))
        los = np.mod(np.sin(np.floor(kx / ox) * 12.9898 + rzad * 78.233) * 43758.5453, 1.0)
        most = jednolity('a39a8a' if bridge == 'kamien' else '5a5a68') * (0.86 + 0.27 * los)[..., None]
        most *= (0.62 + 0.38 * gladko(0.4, 2.2, fuga))[..., None]
    most *= (1.0 + 0.2 * (szum(2.2, 57) - 0.5))[..., None] * (1.0 - 0.26 * gladko(20, 34, Dw))[..., None]
    obraz = mieszaj(obraz, np.clip(most, 0, 1).astype(np.float32), m)
    listwa = np.exp(-((D - 35.0) / 2.4) ** 2) * (1 - gladko(-1, 1, rz_d - 12))
    obraz = mieszaj(obraz, jednolity('5c3e22' if bridge.startswith('deski') else ('3c444e' if bridge == 'metal' else '5a5a64')), listwa)
    if bridge == 'metal' and dr.get('krawedz_swiecenie'):
        obraz = mieszaj(obraz, jednolity(dr['krawedz_swiecenie']), (np.abs(D - 29.0) < 1.0).astype(np.float32) * m * 0.9)
    cien_mostu = (1 - gladko(34, 58, D)) * gladko(33, 36, D) * (1 - gladko(-2, 2, rz_d)) * (YY > 0)
    obraz *= (1 - 0.38 * cien_mostu)[..., None]

plotno = Image.fromarray((np.clip(obraz, 0, 1) * 255 + 0.5).astype(np.uint8)).convert('RGBA')


# ---------------------------------------------------------------- czesci 3D
def czesc(sciezka, cien=0.45):
    a = np.asarray(Image.open(sciezka).convert('RGBA'), dtype=np.float32)
    ciemne = (a[..., :3].max(axis=2) < 42) & (a[..., 3] < 235)
    a[..., 3] = np.where(ciemne, a[..., 3] * cien, a[..., 3])
    a[..., 3] = np.where(a[..., 3] < 7, 0, a[..., 3])
    return Image.fromarray(a.astype(np.uint8))


def wklej(im, x, y):
    x, y = int(round(x)), int(round(y))
    wx0, wy0 = max(0, -x), max(0, -y)
    wx1, wy1 = min(im.width, W - x), min(im.height, H - y)
    if wx0 >= wx1 or wy0 >= wy1:
        return
    plotno.alpha_composite(im.crop((wx0, wy0, wx1, wy1)), (x + wx0, y + wy0))


def punktowy(im, x, y, sk, lustro=False):
    w = max(1, int(round(im.width * sk * S / 4)))
    h = max(1, int(round(im.height * sk * S / 4)))
    m = im.resize((w, h), Image.LANCZOS)
    if lustro:
        m = m.transpose(Image.FLIP_LEFT_RIGHT)
    cx, cy = px(x, y)
    wklej(m, cx - w * 0.5, cy - h * 0.66)


def poisson(maska, odstep):
    ys, xs = np.nonzero(maska)
    idx = nrnd.permutation(len(xs))
    siatka, wyn = {}, []
    for i in idx:
        x, y = X0 + (xs[i] + 0.5) / S, Y0 + (ys[i] + 0.5) / S
        k = (int(x // odstep), int(y // odstep))
        zle = False
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for qx, qy in siatka.get((k[0] + dx, k[1] + dy), ()):
                    if (qx - x) ** 2 + (qy - y) ** 2 < odstep * odstep:
                        zle = True
        if not zle:
            siatka.setdefault(k, []).append((x, y))
            wyn.append((float(x), float(y)))
    return wyn


kamienie = [czesc(p, 0.42) for p in sorted(glob.glob(os.path.join(CZ, 'kamien_*.png')))]
kepki = [czesc(p, 0.35) for p in sorted(glob.glob(os.path.join(CZ, 'kepka_*.png')))]
elementy = []
if RZEKA:
    poza_rzeka = rz_d > 10
elif rz_d2 is not None:
    poza_rzeka = rz_d2 > 10
else:
    poza_rzeka = np.ones((H, W), bool)
poza_rzeka = poza_rzeka & ((rz_d2 > 10) if rz_d2 is not None else True)
KON_P = (XX < KRAJ_P - 8) if pr['typ'] == 'kafel' else (XX < 1280 + 10)
BRZEG = (np.abs(D - 36.2) < 0.55) & poza_rzeka
for x, y in poisson(BRZEG, SP['odstep']):
    elementy.append((y, lambda x=x, y=y, i=rnd.randrange(len(kamienie)), s=rnd.uniform(0.44, 0.62) * SP.get('kamien_skala', 1.0), l=rnd.random() < 0.5: punktowy(kamienie[i], x, y + 2, s, l)))
for x, y in poisson((np.abs(D - 44.5) < 0.6) & poza_rzeka & KON_P, 25):
    if rnd.random() < SP['kepki_p']:
        elementy.append((y, lambda x=x, y=y, i=rnd.randrange(len(kepki)), s=rnd.uniform(0.34, 0.52): punktowy(kepki[i], x, y + 3, s)))
if RZEKA:
    for x, y in poisson((np.abs(rz_d - 3) < 0.7) & (D > 52), 21):
        if rnd.random() < 0.62:
            elementy.append((y, lambda x=x, y=y, i=rnd.randrange(len(kamienie)), s=rnd.uniform(0.38, 0.8): punktowy(kamienie[i], x, y + 3, s)))
    for x, y in poisson((np.abs(rz_d - 15) < 0.7) & (D > 52), 24):
        if rnd.random() < 0.7:
            elementy.append((y, lambda x=x, y=y, i=rnd.randrange(len(kepki)), s=rnd.uniform(0.42, 0.7): punktowy(kepki[i], x, y + 3, s)))
if pr['typ'] == 'kafel':
    for x, y in poisson((XX > KRAJ_P + 14) & (D > 50) & ((rz_d2 > 10) if rz_d2 is not None else True), 34):
        if rnd.random() < 0.6:
            elementy.append((y, lambda x=x, y=y, i=rnd.randrange(len(kamienie)), s=rnd.uniform(0.3, 0.6): punktowy(kamienie[i], x, y + 3, s)))
        else:
            elementy.append((y, lambda x=x, y=y, i=rnd.randrange(len(kepki)), s=rnd.uniform(0.35, 0.55): punktowy(kepki[i], x, y + 3, s)))
# plot wzdluz bocznych krawedzi
pl = os.path.join(CZ, 'oz_plot.png')
if os.path.exists(pl) and (pr.get('plot') or lw.get('plot')):
    plot = czesc(pl, 0.5)
    mp = plot.resize((int(plot.width * S / 3), int(plot.height * S / 3)), Image.LANCZOS)
    kolumny = ([1322] if pr.get('plot') else []) + ([KRAJ_L] if lw.get('plot') and L['ox'] > 170 else [])
    for kol_ in kolumny:
        y = Y0 + 40
        while y < Y0 + L['eh'] + 60:
            if kol_ > 0 or abs(y - sy(cells[0][1])) > 66:
                def wstaw_plot(k_=kol_, y_=y):
                    cx_, cy_ = px(k_, y_)
                    wklej(mp, cx_ - mp.width * 0.5, cy_ - mp.height * 0.66)
                elementy.append((y, wstaw_plot))
            y += 80
for _, f in sorted(elementy, key=lambda e: e[0]):
    f()


# ---------------------------------------------------------------- obrys, pola, przeszkody, ozdoby, Bastion
def z_obrysem(im, r, barwa=(10, 10, 14), prog=150):
    pad = int(r) + 3
    w = Image.new('RGBA', (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0))
    w.paste(im, (pad, pad))
    maska = w.getchannel('A').point(lambda a: 255 if a > prog else 0)
    gr = maska.copy()
    n = max(20, int(r * 8))
    for i in range(n):
        an = i / n * math.tau
        gr = ImageChops.lighter(gr, maska.transform(maska.size, Image.AFFINE, (1, 0, -math.cos(an) * r, 0, 1, -math.sin(an) * r), resample=Image.BILINEAR))
    pas = Image.new('RGBA', w.size, barwa + (0,))
    pas.putalpha(gr)
    pas.alpha_composite(w)
    return pas, pad


def czesc_pola(nazwa, cx, cy, ciemne=False):
    p = os.path.join(POLA, nazwa + '.png')
    im = Image.open(p).convert('RGBA')
    im.putalpha(im.getchannel('A').point(lambda v: max(0, v - 16) * 255 // 239))
    box = im.getchannel('A').point(lambda a: 255 if a > 4 else 0).getbbox()
    c = im.crop(box)
    c = c.resize((max(1, int(c.width * S / 6)), max(1, int(c.height * S / 6))), Image.LANCZOS)
    ox, oy = px(cx + (box[0] - 400) / 6, cy + (box[1] - 594) / 6)
    c, pad = z_obrysem(c, 0.8 * S, (10, 10, 14))
    wklej(c, ox - pad, oy - pad)


def pelny(sciezka, prog=200):
    im = czesc(sciezka, 0.55)
    a = np.asarray(im)
    bryla = (a[..., 3] > prog) & (a[..., :3].max(axis=2) > 28)
    ys, xs = np.nonzero(bryla)
    return im, (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)


def wstaw_w_ramke(sciezka, cx, dol, maks_w, maks_h, obrys=0.0):
    im, (x0, y0, x1, y1) = pelny(sciezka)
    k = min(maks_w * S / (x1 - x0), maks_h * S / (y1 - y0))
    m = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.LANCZOS)
    ox, oy = px(cx, dol)
    lewy, gorny = ox - (x0 + x1) / 2 * k, oy - y1 * k
    if obrys:
        a = np.asarray(m).copy()
        bryla = (a[..., 3] > 200) & (a[..., :3].max(axis=2) > 28)
        tylko = a.copy()
        tylko[..., 3] = np.where(bryla, a[..., 3], 0)
        cienie = a.copy()
        cienie[..., 3] = np.where(bryla, 0, a[..., 3])
        wklej(Image.fromarray(cienie), lewy, gorny)
        o, pad = z_obrysem(Image.fromarray(tylko), obrys * S)
        wklej(o, lewy - pad, gorny - pad)
    else:
        wklej(m, lewy, gorny)


RODZAJ = {'hill': ('zasieg', 'zasieg'), 'power': ('tempo', 'tempo'), 'gold': ('zloze', 'zloto')}
for klucz, rodzaj in sorted(G['fields'].items(), key=lambda kv: int(kv[0].split(',')[1])):
    c, r = (int(v) for v in klucz.split(','))
    cx, cy = sx(c), sy(r)
    if rodzaj == 'rock':
        wstaw_w_ramke(os.path.join(CZ, 'oz_przeszkoda.png'), cx, cy + 33, 76, 72, obrys=0.8)
    else:
        pod, kr = RODZAJ[rodzaj]
        plik = os.path.join(POLA, 'pd_%s.png' % pod)
        if not os.path.exists(plik):
            plik = os.path.join(POLA, 'pd_zasieg.png')
        shutil_name = os.path.basename(plik)[:-4]
        czesc_pola(shutil_name, cx, cy + 17)
        for dx, dy in ((-33, 29), (33, 29), (-13, 42), (13, 42)):
            czesc_pola('kr_' + kr, cx + dx, cy + dy)

for nazwa, d in zip(SP['ozdoby'], G['map']['decor']):
    x0, y0, x1, y1 = d['box']
    bx0, bx1 = (x0 - L['bx']) / L['k'], (x1 - L['bx']) / L['k']
    by1 = (y1 - L['by']) / L['k']
    bh = (y1 - y0) / L['k']
    szer = (bx1 - bx0) * 1.18
    cx = (bx0 + bx1) / 2
    if cx < 640:
        cx = min(cx, -8 - szer / 2)
    else:
        cx = max(cx, 1288 + szer / 2)
    plik = os.path.join(CZ, 'oz_%s.png' % nazwa)
    if os.path.exists(plik):
        wstaw_w_ramke(plik, cx, by1, szer, bh * 1.2)

if BASTION:
    end = cells[-1]
    kx = sx(end[0]) + 1.5 * CW
    ky = sy(end[1]) + 40 if end[1] < 8 else sy(end[1]) - 40
    im = Image.open(BASTION).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox())
    k = min(160 * S / im.width, 164 * S / im.height)
    m = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
    ox, oy = px(kx, ky + 81)
    cien = Image.new('RGBA', plotno.size, (0, 0, 0, 0))
    ImageDraw.Draw(cien).ellipse([ox - 78 * S, oy - 30 * S, ox + 90 * S, oy + 8 * S], fill=(0, 0, 0, 120))
    plotno.alpha_composite(cien.filter(ImageFilter.GaussianBlur(9 * S)))
    o, pad = z_obrysem(m, 1.6 * S)
    wklej(o, ox - m.width / 2 - pad, oy - m.height - pad)

plotno.convert('RGB').save(WYJ)
print('GOTOWE', WYJ, plotno.size)
