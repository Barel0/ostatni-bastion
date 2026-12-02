# Pakuje paczkę HD dla trybu PC do demo/hd/<id>.js (gra doczytuje te pliki tylko na komputerze: sekcja „paczka HD” w ui.js).
# Sprite'y są 2 razy gęstsze od zwykłych (render z PPU=128 zamiast 64); gra rysuje je w skali 1/2 w tym samym miejscu.
#   t-<Bastion>.js   wieże i brama frakcji gracza            (render_art.py z PPU=128)
#   e-<frakcja>.js   klatki chodu frakcji wrogów             (render_sprites.py i render_enemies.py z PPU=128; Moro i zoo z klatek Meshy)
#   m-<mapa>.js      kafle podłoża i drogi 960 px, kamyki, kępy i płot przy drodze (części map jak dla pack_maps2.py)
# Użycie: python pack_hd.py <katalog HD> <demo>
#   <katalog HD>/art128/        wynik render_art.py                    (index.json + PNG)
#   <katalog HD>/base128/       wynik render_sprites.py                (5 starych frakcji wrogów)
#   <katalog HD>/en128/<id>/    wynik render_enemies.py                (8 frakcji)
#   <katalog HD>/klatki/<id>/   klatki Moro i zoo z info.json          (jak dla pack_moro_zoo.py)
#   <katalog HD>/czesci/<kat>/  tlo.png, droga.png, kamien_*.png, kepka_*.png, oz_plot.png (jak dla pack_maps2.py)
# Każdy brakujący katalog jest pomijany. Skrypt porównuje też wymiary z demo/assets*.js i wypisuje odchyłki punktu zaczepienia.
import sys, os, json, io, base64, re, glob
import numpy as np
from PIL import Image

SRC, DEMO = sys.argv[1:3]
OUT = os.path.join(DEMO, 'hd')
os.makedirs(OUT, exist_ok=True)
SIZE = 2048
TILE = 960
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mapy2'))


def stare():
    """zwykłe sprite'y z gry: nazwa -> [w, h, ax, ay] (do kontroli zgodności)"""
    out = {}
    dec = json.JSONDecoder()
    for plik, klucz in (('assets.js', None), ('assets-enemies.js', ',S=')):
        t = open(os.path.join(DEMO, plik), encoding='utf-8').read()
        if klucz:
            s = dec.raw_decode(t, t.index(klucz) + len(klucz))[0]
        else:
            m = re.search(r'[,{]\s*"?s"?\s*:\s*\{', t)
            s = dec.raw_decode(t, m.end() - 1)[0]
        for k, v in s.items():
            out[k] = v[3:7]
    return out


SD = stare()
odchylki = []


def kontrola(name, im, ax, ay):
    if name not in SD:
        return
    w, h, sx, sy = SD[name]
    # zwykły sprite ma margines 3 px, gęsty też 3 px (czyli 1,5 zwykłego): punkt zaczepienia liczony od treści
    d = max(abs(ax / 2 - sx + 1.5), abs(ay / 2 - sy + 1.5), abs(im.width / 2 - w + 3) / 2, abs(im.height / 2 - h + 3) / 2)
    odchylki.append((d, name))


def arkusze(items):
    """items: [(nazwa, obraz, (ax, ay))] -> (strony WebP, tabela sprite'ów)"""
    items = sorted(items, key=lambda t: (-t[1].height, t[0]))
    pages, sprites = [], {}
    x = y = shelf = used = 0
    page = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    for name, im, (ax, ay) in items:
        w, h = im.size
        if x + w + 2 > SIZE:
            x, y, shelf = 0, y + shelf + 2, 0
        if y + h + 2 > SIZE:
            pages.append(page.crop((0, 0, SIZE, used + 2)))
            page = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
            x = y = shelf = used = 0
        page.paste(im, (x, y))
        sprites[name] = [len(pages), x, y, w, h, round(ax, 1), round(ay, 1)]
        x += w + 2
        shelf = max(shelf, h)
        used = max(used, y + h)
    pages.append(page.crop((0, 0, SIZE, used + 2)))
    return pages, sprites


def uri(im, q):
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=q, method=5)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()


razem = [0, 0]


def zapisz(ident, items, kafle=None, uwaga=''):
    pages, sprites = arkusze(items) if items else ([], {})
    uris = [uri(p, 84) for p in pages]
    extra = ''
    if kafle:
        extra = ',' + json.dumps({'id': kafle[0], 'uris': kafle[1]}, separators=(',', ':'))
    path = os.path.join(OUT, ident + '.js')
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write('/* Wygenerowane przez demo/tools/pack_hd.py: paczka HD dla trybu PC. %s */\n' % uwaga)
        f.write('ASSETS.hdAdd(%s,%s,%s%s);\n' % (json.dumps(ident), json.dumps(uris, separators=(',', ':')), json.dumps(sprites, separators=(',', ':')), extra))
    kb = os.path.getsize(path) / 1024
    razem[0] += 1
    razem[1] += kb
    print('%-14s sprite %4d, arkuszy %d, %5.0f KB' % (ident, len(sprites), len(pages), kb))


def z_indeksu(katalog, pasuje):
    idx = json.load(open(os.path.join(katalog, 'index.json')))
    out = []
    for name, (ax, ay) in idx.items():
        if not pasuje(name):
            continue
        im = Image.open(os.path.join(katalog, name + '.png')).convert('RGBA')
        kontrola(name, im, ax, ay)
        out.append((name, im, (ax, ay)))
    return out


KAYKIT = 'Modele: KayKit (Kay Lousberg, www.kaylousberg.com), licencja CC0.'

# ------------------------------------------------------------ wieże i bramy
art = os.path.join(SRC, 'art128')
if os.path.isdir(art):
    idx = json.load(open(os.path.join(art, 'index.json')))
    frakcje = sorted(set(n.split('_')[1] for n in idx if n.startswith('t_')))
    for fac in frakcje:
        zapisz('t-' + fac, z_indeksu(art, lambda n: re.match(r'^(t|gate|gateg)_%s_' % fac, n)), uwaga=KAYKIT)

# ------------------------------------------------------------ wrogowie: 5 starych frakcji
base = os.path.join(SRC, 'base128')
if os.path.isdir(base):
    idx = json.load(open(os.path.join(base, 'index.json')))
    for fid in sorted(set(n.split('_')[1] for n in idx if re.match(r'^e_[a-z]+_\d_[dru]_\d$', n))):
        zapisz('e-' + fid, z_indeksu(base, lambda n: n.startswith('e_%s_' % fid)), uwaga=KAYKIT)

# ------------------------------------------------------------ wrogowie: frakcje z render_enemies.py
en = os.path.join(SRC, 'en128')
W_GRZE = set(n.split('_')[1] for n in SD if n.startswith('e_'))
if os.path.isdir(en):
    for fid in sorted(os.listdir(en)):
        d = os.path.join(en, fid)
        if fid not in W_GRZE or not os.path.exists(os.path.join(d, 'index.json')):
            continue                              # frakcje wycofane z gry (Meblowy bunt, Nawiedzone rzeczy) nie trafiają do paczki
        zapisz('e-' + fid, z_indeksu(d, lambda n: n.startswith('e_%s_' % fid)), uwaga=KAYKIT)

# ------------------------------------------------------------ wrogowie: Moro i zoo (klatki z modeli Meshy i Quaternius)
kl = os.path.join(SRC, 'klatki')
K = 0.96 / 0.667 * 2
if os.path.isdir(kl):
    for fid in sorted(os.listdir(kl)):
        d = os.path.join(kl, fid)
        if not os.path.exists(os.path.join(d, 'info.json')):
            continue
        info = json.load(open(os.path.join(d, 'info.json'), encoding='utf-8'))
        items = []
        for si in range(9):
            inf = info[str(si)]
            x0, y0, x1, y1 = inf['kadr_wspolny']
            f = inf['skala_do_px_mapy'] * K
            ax, ay = inf['kotwica_w_klatce']
            for dr in 'dru':
                for k in range(6):
                    name = 'e_%s_%d_%s_%d' % (fid, si, dr, k)
                    im = Image.open(os.path.join(d, name + '.png')).convert('RGBA')
                    im.putalpha(im.getchannel('A').point(lambda v: 0 if v < 6 else v))
                    c = im.crop((x0, y0, x1, y1))
                    if name in SD:                # dokładnie 2 razy zwykły sprite, żeby punkt zaczepienia i rozmiar zgadzały się co do piksela
                        size = (SD[name][0] * 2, SD[name][1] * 2)
                        anch = (SD[name][2] * 2, SD[name][3] * 2)
                    else:
                        size = (max(1, round(c.width * f)), max(1, round(c.height * f)))
                        anch = ((ax - x0) * f, (ay - y0) * f)
                    items.append((name, c.resize(size, Image.LANCZOS), anch))
        zapisz('e-' + fid, items, uwaga='Modele: Meshy (społeczność, CC0) i Quaternius (CC0).')

# ------------------------------------------------------------ kafle map
def czesc(path, cien):
    a = np.asarray(Image.open(path).convert('RGBA'), dtype=np.float32)
    ciemne = (a[..., :3].max(axis=2) < 42) & (a[..., 3] < 235)
    a[..., 3] = np.where(ciemne, a[..., 3] * cien, a[..., 3])
    a[..., 3] = np.where(a[..., 3] < 7, 0, a[..., 3])
    return Image.fromarray(a.astype(np.uint8))


def punktowy(name, im, skala, ax0, ay0):
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()
    w, h = max(1, round((x1 - x0) * skala)), max(1, round((y1 - y0) * skala))
    return (name, im.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS), ((ax0 - x0) * skala, (ay0 - y0) * skala))


def kontrola_m(name, im, ax, ay):
    if name in SD_M:
        w, h, sx, sy = SD_M[name]
        odchylki.append((max(abs(ax / 2 - sx), abs(ay / 2 - sy), abs(im.width / 2 - w) / 2, abs(im.height / 2 - h) / 2), name))


def stare_mapy():
    t = open(os.path.join(DEMO, 'assets-maps2.js'), encoding='utf-8').read()
    s = json.JSONDecoder().raw_decode(t, t.index(',S=') + 3)[0]
    return dict((k, v[3:7]) for k, v in s.items())


SD_M = stare_mapy()
cz = os.path.join(SRC, 'czesci')
if os.path.isdir(cz):
    from spec import SPEC
    MOTYW_GRY = {'aliens': 'mars', 'shadow': 'dungeon', 'machines': 'city'}
    for fid, s in SPEC.items():
        theme, kat = MOTYW_GRY.get(fid, s['motyw_gry']), s.get('katalog', fid)
        d = os.path.join(cz, kat)
        if not os.path.exists(os.path.join(d, 'tlo.png')):
            print('brak części mapy', kat)
            continue
        uris = []
        for n in ('tlo', 'droga'):
            im = Image.open(os.path.join(d, n + '.png')).convert('RGB')
            if im.size != (TILE, TILE):
                im = im.resize((TILE, TILE), Image.LANCZOS)
            uris.append(uri(im, 82))
        # kamyki, kępy i płot: te same przepisy co w pack_maps2.py, w skali 2 razy większej
        items = []
        ks = sorted(glob.glob(os.path.join(d, 'kamien_*.png')))
        ps = sorted(glob.glob(os.path.join(d, 'kepka_*.png')))
        for i, p in enumerate(ks):
            items.append(punktowy('m2_%s_k%d' % (theme, i), czesc(p, 0.42), 0.75, 96, 126.7))
        for i, p in enumerate(ps):
            items.append(punktowy('m2_%s_p%d' % (theme, i), czesc(p, 0.35), 0.75, 96, 126.7))
        if s['prawy'].get('zloto'):
            for i, p in enumerate(ps[:6]):
                a = np.asarray(czesc(p, 0.35)).astype(np.float32).copy()
                jas = a[..., :3].max(axis=2, keepdims=True) / 255.0
                zielone = (a[..., 1] > a[..., 2] + 8)[..., None]
                a[..., :3] = np.where(zielone, np.clip(np.array((250, 204, 84), np.float32) * (jas * 1.25), 0, 255), a[..., :3])
                items.append(punktowy('m2_%s_g%d' % (theme, i), Image.fromarray(a.astype(np.uint8)), 0.75, 96, 126.7))
        pl = os.path.join(d, 'oz_plot.png')
        if os.path.exists(pl) and bool(s['prawy'].get('plot') or s['lewy'].get('plot')):
            items.append(punktowy('m2_%s_pl' % theme, czesc(pl, 0.5), 1.0, 320, 0.66 * 640))
        for name, im, (ax, ay) in items:
            kontrola_m(name, im, ax, ay)
        zapisz('m-' + theme, items, kafle=(theme, uris), uwaga='Kafle podłoża i drogi 960 px, kamyki, kępy i płot (Blender; Quaternius CC0, Meshy społeczność).')

odchylki.sort(reverse=True)
print('plików %d, razem %.1f MB' % (razem[0], razem[1] / 1024))
if odchylki:
    print('zgodność ze zwykłymi sprite\'ami: sprawdzonych %d, największa odchyłka %.2f px (%s), powyżej 1 px: %d'
          % (len(odchylki), odchylki[0][0], odchylki[0][1], sum(1 for d, _ in odchylki if d > 1)))
