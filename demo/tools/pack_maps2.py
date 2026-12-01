# Pakuje części map w nowym wyglądzie do demo/assets-maps2.js: kafle podłoża i drogi (WebP), kamyki, kępy, płot, ozdoby i przeszkodę
# (arkusze WebP w ASSETS.pages) oraz opis map (ASSETS.m2.spec) dla demo/mapy2.js.
# Części renderuje demo/tools/mapy2/ (Blender, teren2.py); modele to KayKit, Quaternius i Meshy (społeczność), do sprawdzenia licencji.
# Użycie: python pack_maps2.py <katalog z częściami: <mapa>/tlo.png, droga.png, kamien_*.png, kepka_*.png, oz_*.png> <katalog ze spec.py> <demo/assets-maps2.js>
import sys, os, json, io, base64, glob, math
import numpy as np
from PIL import Image, ImageChops

CZ, SPECDIR, OUT = sys.argv[1:4]
sys.path.insert(0, SPECDIR)
from spec import SPEC

TILE = 576                      # kafel obejmuje 6 pól (480 jedn.), czyli 1,2 px na jednostkę
OBST_K = 0.7067                 # jednostek gry na piksel przeszkody (OBST_K * SPR w ui.js)
SIZE = 1024
items, index, tiles, specs = [], {}, {}, {}


def czesc(path, cien):
    a = np.asarray(Image.open(path).convert('RGBA'), dtype=np.float32)
    ciemne = (a[..., :3].max(axis=2) < 42) & (a[..., 3] < 235)
    a[..., 3] = np.where(ciemne, a[..., 3] * cien, a[..., 3])
    a[..., 3] = np.where(a[..., 3] < 7, 0, a[..., 3])
    return Image.fromarray(a.astype(np.uint8))


def box(im, prog=8):
    return im.getchannel('A').point(lambda v: 255 if v > prog else 0).getbbox()


def add(name, im, ax, ay):
    items.append((name, im))
    index[name] = (round(ax, 1), round(ay, 1))


def punktowy(name, path, cien, skala, ref, ax0, ay0):
    """Sprite z punktem zerowym (ax0, ay0) w pikselach pliku; zapisany w skali `skala`."""
    im = czesc(path, cien)
    x0, y0, x1, y1 = box(im, 6)
    w, h = max(1, round((x1 - x0) * skala)), max(1, round((y1 - y0) * skala))
    add(name, im.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS), (ax0 - x0) * skala, (ay0 - y0) * skala)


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


def bryla(im):
    a = np.asarray(im)
    m = (a[..., 3] > 200) & (a[..., :3].max(axis=2) > 28)
    ys, xs = np.nonzero(m)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def ozdoba(name, path):
    """Ozdoba: do 192 px, punkt zerowy w środku bryły przy dolnej krawędzi (gra stawia ją dołem na dole miejsca)."""
    im = czesc(path, 0.55)
    bx0, by0, bx1, by1 = bryla(im)
    x0, y0, x1, y1 = box(im)
    k = min(1.0, 192.0 / max(x1 - x0, y1 - y0))
    c = im.crop((x0, y0, x1, y1)).resize((max(1, round((x1 - x0) * k)), max(1, round((y1 - y0) * k))), Image.LANCZOS)
    add(name, c, ((bx0 + bx1) / 2 - x0) * k, c.height)


def przeszkoda(name, path, maxw, maxh):
    """Przeszkoda w skali gry (jednostki = piksele * OBST_K), z ciemnym obrysem 0,8 jedn.; dół bryły 15,4 jedn. pod punktem zerowym."""
    im = czesc(path, 0.55)
    bx0, by0, bx1, by1 = bryla(im)
    k = min(maxw / OBST_K / (bx1 - bx0), maxh / OBST_K / (by1 - by0))
    a = np.asarray(im).copy()
    sol = (a[..., 3] > 200) & (a[..., :3].max(axis=2) > 28)
    cienie, cialo = a.copy(), a.copy()
    cienie[..., 3] = np.where(sol, 0, a[..., 3])
    cialo[..., 3] = np.where(sol, a[..., 3], 0)
    x0, y0, x1, y1 = box(im)
    def skal(arr):
        t = Image.fromarray(arr).crop((x0, y0, x1, y1))
        return t.resize((max(1, round(t.width * k)), max(1, round(t.height * k))), Image.LANCZOS)
    s, c = skal(cienie), skal(cialo)
    r = 0.8 / OBST_K
    co, pad = z_obrysem(c, r)
    out = Image.new('RGBA', (c.width + 2 * pad, c.height + 2 * pad), (0, 0, 0, 0))
    out.alpha_composite(s, (pad, pad))
    out.alpha_composite(co)
    bb = box(out)
    out = out.crop(bb)
    cx = ((bx0 + bx1) / 2 - x0) * k + pad - bb[0]
    dol = (by1 - y0) * k + pad - bb[1]
    add(name, out, cx, dol - 15.4 / OBST_K)


MOTYW_GRY = {'aliens': 'mars', 'shadow': 'dungeon', 'machines': 'city'}      # id motywu w DATA.THEMES, gdy inny niż frakcja
MAPY = [(id_, MOTYW_GRY.get(id_, s['motyw_gry']), s.get('katalog', id_)) for id_, s in SPEC.items()]
for fid, theme, kat in MAPY:
    s, d = SPEC[fid], os.path.join(CZ, kat)
    for n in ('tlo', 'droga'):
        im = Image.open(os.path.join(d, n + '.png')).convert('RGB').resize((TILE, TILE), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, 'WEBP', quality=82, method=5)
        tiles.setdefault(theme, []).append('data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode())
    ks = sorted(glob.glob(os.path.join(d, 'kamien_*.png')))
    ps = sorted(glob.glob(os.path.join(d, 'kepka_*.png')))
    for i, p in enumerate(ks):
        punktowy('m2_%s_k%d' % (theme, i), p, 0.42, 0.375, 1, 96, 126.7)
    for i, p in enumerate(ps):
        punktowy('m2_%s_p%d' % (theme, i), p, 0.35, 0.375, 1, 96, 126.7)
    ng = 0
    if s['prawy'].get('zloto'):
        for i, p in enumerate(ps[:6]):
            a = np.asarray(czesc(p, 0.35)).astype(np.float32).copy()
            jas = a[..., :3].max(axis=2, keepdims=True) / 255.0
            zielone = (a[..., 1] > a[..., 2] + 8)[..., None]
            a[..., :3] = np.where(zielone, np.clip(np.array((250, 204, 84), np.float32) * (jas * 1.25), 0, 255), a[..., :3])
            im = Image.fromarray(a.astype(np.uint8))
            x0, y0, x1, y1 = box(im, 6)
            w, h = max(1, round((x1 - x0) * 0.375)), max(1, round((y1 - y0) * 0.375))
            add('m2_%s_g%d' % (theme, i), im.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS), (96 - x0) * 0.375, (126.7 - y0) * 0.375)
            ng += 1
    pl = os.path.join(d, 'oz_plot.png')
    has_plot = os.path.exists(pl) and bool(s['prawy'].get('plot') or s['lewy'].get('plot'))
    if has_plot:
        punktowy('m2_%s_pl' % theme, pl, 0.5, 0.5, 1, 320, 0.66 * 640)
    for i, nm in enumerate(s['ozdoby']):
        ozdoba('d_%s_%d' % (theme, i), os.path.join(d, 'oz_%s.png' % nm))
    if theme == 'meadow':
        przeszkoda('o2_meadow', os.path.join(d, 'oz_glaz.png'), 86, 74)
    else:
        przeszkoda('o2_%s' % theme, os.path.join(d, 'oz_przeszkoda.png'), 76, 72)
    sp = dict(sz=list(s['szachownica']), tp=s['tlo'].get('powt', 1), dr=dict(
        (k, s['droga'].get(k)) for k in ('tint', 'desat', 'powt', 'rant', 'rant_a', 'linie', 'linia_kol', 'linia_kraw', 'krawedz_swiecenie', 'krawedz_kreski')),
        ks=s.get('kamien_skala', 1.0), od=s['odstep'], kp=s['kepki_p'], kf=s.get('kepki_pierwsze', 0),
        L=json.loads(json.dumps(s['lewy'])), R=json.loads(json.dumps(s['prawy'])), nk=len(ks), np=len(ps), ng=ng, pl=has_plot, fid=fid)
    specs[theme] = sp

items.sort(key=lambda t: (-t[1].height, t[0]))
pages, sprites = [], {}
x = y = shelf = used = 0
page = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
for name, im in items:
    w, h = im.size
    if x + w + 2 > SIZE:
        x, y, shelf = 0, y + shelf + 2, 0
    if y + h + 2 > SIZE:
        pages.append(page.crop((0, 0, SIZE, used + 2)))
        page = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
        x = y = shelf = used = 0
    page.paste(im, (x, y))
    sprites[name] = [len(pages), x, y, w, h, index[name][0], index[name][1]]
    x += w + 2
    shelf = max(shelf, h)
    used = max(used, y + h)
pages.append(page.crop((0, 0, SIZE, used + 2)))
uris = []
for p in pages:
    b = io.BytesIO()
    p.save(b, 'WEBP', quality=88, method=5)
    uris.append('data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode())
    print('arkusz', p.size, round(len(b.getvalue()) / 1024), 'KB')
with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* Wygenerowane przez demo/tools/pack_maps2.py. Kafle i sprite\'y map w nowym wyglądzie (Blender; KayKit, Quaternius CC0, Meshy z licencją społeczności, do sprawdzenia). */\n')
    f.write('(function(){var P=' + json.dumps(uris, separators=(',', ':')) + ',S=' + json.dumps(sprites, separators=(',', ':')) +
            ',n=ASSETS.pages.length,k;[].push.apply(ASSETS.pages,P);for(k in S){S[k][0]+=n;ASSETS.s[k]=S[k]}'
            'ASSETS.m2={tile:' + json.dumps(tiles, separators=(',', ':')) + ',spec:' + json.dumps(specs, separators=(',', ':'), ensure_ascii=False) + '}})();\n')
print('sprite', len(sprites), 'plik', round(os.path.getsize(OUT) / 1024), 'KB')
