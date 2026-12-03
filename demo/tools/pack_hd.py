# Pakuje paczkę HD dla trybu PC do demo/hd/<id>.js (gra doczytuje te pliki tylko na komputerze: sekcja „paczka HD” w ui.js).
# Sprite'y są 2 razy gęstsze od zwykłych (render z PPU=128 zamiast 64); gra rysuje je w skali 1/2 w tym samym miejscu.
#   t-<Bastion>.js   wieże i brama frakcji gracza            (render_art.py z PPU=128)
#   e-<frakcja>.js   klatki chodu frakcji wrogów             (render_sprites.py i render_enemies.py z PPU=128; Moro i zoo z klatek Meshy)
#   m-<mapa>.js      kafle podłoża i drogi 960 px, kamyki, kępy i płot przy drodze, przeszkoda
# Użycie: python pack_hd.py <katalog HD> <demo>
#   <katalog HD>/art128/        wynik render_art.py                    (index.json + PNG)
#   <katalog HD>/base128/       wynik render_sprites.py                (5 starych frakcji wrogów)
#   <katalog HD>/en128/<id>/    wynik render_enemies.py                (8 frakcji)
#   <katalog HD>/klatki/<id>/   klatki Moro i zoo z info.json          (jak dla pack_moro_zoo.py)
#   <katalog HD>/klatki/<id>-nowe/  klatki jednostek wymienionych później (zoo: tygrys i surykatka), bez info.json
#   <katalog HD>/klatki-nowe/<id>/  klatki 640x640 frakcji z nową grafiką (jak dla pack_frakcje.py: info.json, czasem spis.json);
#                               frakcja stąd nie jest brana z en128
#   <katalog HD>/czesci/<kat>/  tlo.png, droga.png, kamien_*.png, kepka_*.png, oz_*.png (jak dla pack_maps2.py)
#   <katalog HD>/przeszkody/    rendery przeszkód 13 map: przeszkody-wszystkie/{kand,wlasne}/*.png i popr/*.png
#                               (te same pliki i przepis co przeszkody_paczka.py z wątku nowej grafiki; Moro i zoo biorą oz_przeszkoda.png z części)
# Każdy brakujący katalog jest pomijany. Skrypt porównuje też wymiary z demo/assets*.js i wypisuje odchyłki punktu zaczepienia.
import sys, os, json, io, base64, re, glob, math
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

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
        if os.path.isdir(os.path.join(SRC, 'klatki-nowe', fid)):
            continue                              # frakcja ma nową grafikę: bierze ją sekcja „nowe klatki” niżej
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
            nowe = os.path.join(kl, fid + '-nowe')            # jednostka wymieniona później: inne klatki, wspólny kadr z ich treści
            wym = os.path.exists(os.path.join(nowe, 'e_%s_%d_d_0.png' % (fid, si)))
            klatki = {}
            for dr in 'dru':
                for k in range(6):
                    name = 'e_%s_%d_%s_%d' % (fid, si, dr, k)
                    im = Image.open(os.path.join(nowe if wym else d, name + '.png')).convert('RGBA')
                    im.putalpha(im.getchannel('A').point(lambda v: 0 if v < 6 else v))
                    klatki[name] = im
            if wym:
                bbs = [im.getbbox() for im in klatki.values()]
                x0, y0 = min(b[0] for b in bbs) - 1, min(b[1] for b in bbs) - 1
                x1, y1 = max(b[2] for b in bbs) + 1, max(b[3] for b in bbs) + 1
            for dr in 'dru':
                for k in range(6):
                    name = 'e_%s_%d_%s_%d' % (fid, si, dr, k)
                    im = klatki[name]
                    c = im.crop((x0, y0, x1, y1))
                    if name in SD:                # dokładnie 2 razy zwykły sprite, żeby punkt zaczepienia i rozmiar zgadzały się co do piksela
                        size = (SD[name][0] * 2, SD[name][1] * 2)
                        anch = (SD[name][2] * 2, SD[name][3] * 2)
                    else:
                        size = (max(1, round(c.width * f)), max(1, round(c.height * f)))
                        anch = ((ax - x0) * f, (ay - y0) * f)
                    items.append((name, c.resize(size, Image.LANCZOS), anch))
        zapisz('e-' + fid, items, uwaga='Modele: Meshy (społeczność, CC0) i Quaternius (CC0).')

# ------------------------------------------------------------ wrogowie: frakcje z nową grafiką (klatki jak dla pack_frakcje.py)
# Kadr taki sam jak w pack_frakcje.py (wspólny dla jednostki albo cała klatka, gdy jest spis.json), a rozmiar to dokładnie
# dwa razy zwykły sprite z gry, więc punkt zaczepienia i wielkość zgadzają się co do piksela.
kn = os.path.join(SRC, 'klatki-nowe')
if os.path.isdir(kn):
    for fid in sorted(os.listdir(kn)):
        d = os.path.join(kn, fid)
        if not os.path.isdir(d) or fid not in W_GRZE:
            continue
        spis = os.path.exists(os.path.join(d, 'spis.json'))
        items = []
        for si in range(9):
            klatki = {}
            for dr in 'dru':
                for k in range(6):
                    name = 'e_%s_%d_%s_%d' % (fid, si, dr, k)
                    im = Image.open(os.path.join(d, name + '.png')).convert('RGBA')
                    im.putalpha(im.getchannel('A').point(lambda v: 0 if v < 6 else v))
                    klatki[name] = im
            caly = spis and si < 5                 # klatki przycięte osobno: kadrem jest cała klatka
            if not caly:
                bbs = [im.getbbox() for im in klatki.values()]
                x0, y0 = min(b[0] for b in bbs) - 1, min(b[1] for b in bbs) - 1
                x1, y1 = max(b[2] for b in bbs) + 1, max(b[3] for b in bbs) + 1
            for name, im in klatki.items():
                c = im if caly else im.crop((x0, y0, x1, y1))
                w, h, ax, ay = SD[name]
                ksztalt = abs(c.width / c.height - w / h) / (w / h)
                if ksztalt > 0.03:
                    print('UWAGA: inny kształt kadru niż w grze: %s %dx%d wobec %dx%d' % (name, c.width, c.height, w, h))
                im2 = c.resize((w * 2, h * 2), Image.LANCZOS)
                odchylki.append((ksztalt * max(w, h), name))
                items.append((name, im2, (ax * 2, ay * 2)))
        zapisz('e-' + fid, items, uwaga='Modele: Meshy (społeczność, licencja do sprawdzenia) i własne bryły.')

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
    out = {}
    for plik in ('assets-maps2.js', 'assets-przeszkody.js'):          # drugi plik nadpisuje przeszkody z pierwszego, jak w grze
        t = open(os.path.join(DEMO, plik), encoding='utf-8').read()
        s = json.JSONDecoder().raw_decode(t, t.index(',S=') + 3)[0]
        out.update((k, v[3:7]) for k, v in s.items())
    return out


SD_M = stare_mapy()


# --- przeszkody: przepisy z pack_maps2.py i przeszkody_paczka.py, wynik 2 razy gęstszy
# (ozdoby poza planszą d_* nie wchodzą do paczki: zwykłe mają do 192 px, a gra rysuje je mniejsze nawet na ekranie o gęstości 2)
def box(im, prog=8):
    return im.getchannel('A').point(lambda v: 255 if v > prog else 0).getbbox()


def bryla(im):
    a = np.asarray(im)
    m = (a[..., 3] > 200) & (a[..., :3].max(axis=2) > 28)
    ys, xs = np.nonzero(m)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def rozszerz(maska, r, n):
    out = maska.copy()
    for i in range(n):
        an = i / n * math.tau
        out = ImageChops.lighter(out, maska.transform(maska.size, Image.AFFINE, (1, 0, -math.cos(an) * r, 0, 1, -math.sin(an) * r), resample=Image.BILINEAR))
    return out


OBST_K = 0.7067 / 2             # jednostek gry na piksel gęstej przeszkody z części mapy (pack_maps2.py ma 0,7067)


def przeszkoda_czesc(name, path, maxw, maxh):
    """Przeszkoda z części mapy (Moro, zoo): ciemny obrys 0,8 jedn., dół bryły 15,4 jedn. pod punktem zerowym."""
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
    pad = int(r) + 3
    w = Image.new('RGBA', (c.width + 2 * pad, c.height + 2 * pad), (0, 0, 0, 0))
    w.paste(c, (pad, pad))
    maska = w.getchannel('A').point(lambda v: 255 if v > 150 else 0)
    pas = Image.new('RGBA', w.size, (10, 10, 14, 0))
    pas.putalpha(rozszerz(maska, r, max(20, int(r * 8))))
    pas.alpha_composite(w)
    out = Image.new('RGBA', w.size, (0, 0, 0, 0))
    out.alpha_composite(s, (pad, pad))
    out.alpha_composite(pas)
    bb = box(out)
    out = out.crop(bb)
    return (name, out, (((bx0 + bx1) / 2 - x0) * k + pad - bb[0], (by1 - y0) * k + pad - bb[1] - 15.4 / OBST_K))


# przeszkody 13 map: plik, szerokość i wysokość w jednostkach gry, ile sztuk, jasna nitka na ciemnej mapie (jak LISTA w przeszkody_paczka.py)
PRZESZKODY = {
    'meadow': ('kand/o_skala_kupa', 68, 62, 1, False), 'wildwood': ('kand/o_stary_pien', 68, 62, 1, False),
    'mars': ('kand/o_obca_roslina', 64, 66, 1, False), 'city': ('wlasne/o_zebatki', 70, 62, 1, False),
    'screens': ('wlasne/o_monitory', 66, 70, 1, True), 'circus': ('wlasne/o_dzialo', 70, 62, 1, True),
    'night': ('popr:p_nagrobek', 84, 78, 1, False), 'winter': ('kand/o_lod_luk', 62, 72, 1, False),
    'kitchen': ('kand/m311', 36, 54, 3, False), 'crusade': ('kand/m127', 68, 76, 1, False),
    'pumpkin': ('popr:p_dynie', 84, 94, 1, False), 'coven': ('popr:p_kociol', 78, 78, 1, True),
    'dungeon': ('kand/o_lawa_jajo', 62, 66, 1, True),
}
PR_R = 6                                      # piksele roboczego płótna na jednostkę gry
PR_GEST = 2 * (120 / 80) / 1.06               # piksele gęstego sprite'a na jednostkę gry (zwykły: połowa)


def przeszkoda_render(name, katalog, plik, sz, wy, ile, nitka):
    R = PR_R
    sciezka = os.path.join(katalog, 'popr', plik[5:] + '.png') if plik.startswith('popr:') else os.path.join(katalog, 'przeszkody-wszystkie', plik + '.png')
    im = Image.open(sciezka).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())
    PL = (240 * R, 200 * R)
    ox, dol = 120 * R, 130 * R
    warstwa, war, cienie = (Image.new('RGBA', PL, (0, 0, 0, 0)) for _ in range(3))
    ukl = [(0, 0, sz, wy)] if ile == 1 else [(-17, -14, sz, wy), (18, -12, sz * 0.94, wy * 0.94), (1, 2, sz * 0.9, wy * 0.9)]
    for dx, dy, s_, w_ in ukl:
        s = min(s_ * R / im.width, w_ * R / im.height)
        m = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
        cx, b = ox + dx * R, dol + dy * R
        ImageDraw.Draw(cienie).ellipse([cx - m.width * 0.46, b - 7 * R, cx + m.width * 0.56, b + 4 * R], fill=(0, 0, 0, 96))
        war.alpha_composite(m, (int(cx - m.width / 2), int(b - m.height)))
    warstwa.alpha_composite(cienie.filter(ImageFilter.GaussianBlur(3 * R)))
    maska = war.getchannel('A').point(lambda a: 255 if a > 150 else 0)
    for r, col in (([(3.0, (232, 238, 255, 165))] if nitka else []) + [(0.8, (8, 8, 12, 255))]):
        pas = Image.new('RGBA', PL, col[:3] + (0,))
        pas.putalpha(rozszerz(maska, r * R, max(24, int(r * R * 5))).point(lambda v, a=col[3]: v * a // 255))
        warstwa.alpha_composite(pas)
    warstwa.alpha_composite(war)
    bb = warstwa.getchannel('A').point(lambda a: 255 if a > 6 else 0).getbbox()
    pad = 6
    x0, y0, x1, y1 = max(0, bb[0] - pad), max(0, bb[1] - pad), min(PL[0], bb[2] + pad), min(PL[1], bb[3] + pad)
    c = warstwa.crop((x0, y0, x1, y1))
    f = PR_GEST / R
    c = c.resize((max(1, int(c.width * f)), max(1, int(c.height * f))), Image.LANCZOS)
    return (name, c, ((ox - x0) * f, (dol - y0) * f - 18.4 * PR_GEST))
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
        pr = os.path.join(SRC, 'przeszkody')
        if theme in PRZESZKODY and os.path.isdir(pr):
            items.append(przeszkoda_render('o2_' + theme, pr, *PRZESZKODY[theme]))
        elif theme not in PRZESZKODY and os.path.exists(os.path.join(d, 'oz_przeszkoda.png')):
            items.append(przeszkoda_czesc('o2_' + theme, os.path.join(d, 'oz_przeszkoda.png'), 76, 72))
        for name, im, (ax, ay) in items:
            kontrola_m(name, im, ax, ay)
        zapisz('m-' + theme, items, kafle=(theme, uris), uwaga='Kafle podłoża i drogi 960 px, kamyki, kępy, płot i przeszkoda (Blender; KayKit i Quaternius CC0, społeczność Meshy).')

odchylki.sort(reverse=True)
print('plików %d, razem %.1f MB' % (razem[0], razem[1] / 1024))
if odchylki:
    print('zgodność ze zwykłymi sprite\'ami: sprawdzonych %d, największa odchyłka %.2f px (%s), powyżej 1 px: %d'
          % (len(odchylki), odchylki[0][0], odchylki[0][1], sum(1 for d, _ in odchylki if d > 1)))
