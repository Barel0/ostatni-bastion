# Wymienia w demo/assets-enemies.js (i portrety w assets-maps.js) grafiki podanych frakcji wrogów na nowe klatki z Blendera.
# Wejście: katalog z podkatalogami <frakcja>/ (po 162 klatki e_<frakcja>_<0-8>_<d|r|u>_<0-5>.png 640x640 i info.json z polem
# kotwica = [x, y] punktu na ziemi w klatce, dla każdego numeru jednostki). Rozmiar w grze zostaje taki jak dotychczasowy:
# zwykłe jednostki (0-4) mają mieć tę samą wysokość nad ziemią co poprzednie, bossowie (5-8) to samo pole powierzchni sylwetki;
# współczynniki ręczne: plik skala.json w katalogu frakcji {"<si>": mnożnik}.
# Użycie: python pack_frakcje.py <katalog klatek> <katalog demo> <frakcja> [frakcja ...]
import sys, os, io, json, base64, math
from PIL import Image

SRC, DEMO = sys.argv[1:3]
STARE = ()
NOWE = tuple(sys.argv[3:])
SIZE = 2048
dec = json.JSONDecoder()


def wczytaj(sciezka, klucze):
    t = open(sciezka, encoding='utf-8').read()
    return t, [dec.raw_decode(t, t.index(k) + len(k))[0] for k in klucze]


def uri(im, q):
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=q, method=5)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()


# ------------------------------------------------------------ assets-enemies.js
sciezka = os.path.join(DEMO, 'assets-enemies.js')
tekst, (P, S, L) = wczytaj(sciezka, ('P=', ',S=', ',L='))
STARE_WYM = {}
for f in NOWE:
    for si in range(9):
        STARE_WYM[(f, si)] = S['e_%s_%d_d_0' % (f, si)][3:7]
usun = set()
for f in STARE + NOWE:                      # nowe też, żeby ponowne uruchomienie nie zostawiało osieroconych arkuszy
    usun.update(L.pop(f, []))
    for k in [k for k in S if k.startswith('e_%s_' % f)]:
        del S[k]
nowy_nr = {}
pages = []
for i, p in enumerate(P):
    if i not in usun:
        nowy_nr[i] = len(pages)
        pages.append(p)
for k, v in S.items():
    v[0] = nowy_nr[v[0]]
L = dict((f, [nowy_nr[i] for i in idx]) for f, idx in L.items())

portrety = []
for fid in NOWE:
    d = os.path.join(SRC, fid)
    spis = json.load(open(os.path.join(d, 'spis.json'))) if os.path.exists(os.path.join(d, 'spis.json')) else None
    info = json.load(open(os.path.join(d, 'info.json'), encoding='utf-8')) if os.path.exists(os.path.join(d, 'info.json')) else {}
    reczne = json.load(open(os.path.join(d, 'skala.json'))) if os.path.exists(os.path.join(d, 'skala.json')) else {}
    items = []
    for si in range(9):
        ob = {}
        for dr in 'dru':
            for k in range(6):
                im = Image.open(os.path.join(d, 'e_%s_%d_%s_%d.png' % (fid, si, dr, k))).convert('RGBA')
                im.putalpha(im.getchannel('A').point(lambda v: 0 if v < 6 else v))
                ob[(dr, k)] = im
        b0 = ob[('d', 0)].getbbox()
        usp = bool(spis) and si < 5
        if usp:                        # klatki przycięte osobno, z własną kotwicą każda (spis.json: "N<si+1>_<kier>_<k>": [ax, ay])
            ay = spis['N%d_d_0' % (si + 1)][1]
        else:
            bbs = [im.getbbox() for im in ob.values()]
            x0, y0 = min(b[0] for b in bbs) - 1, min(b[1] for b in bbs) - 1
            x1, y1 = max(b[2] for b in bbs) + 1, max(b[3] for b in bbs) + 1
            ax, ay = info[str(si)]['kotwica']
        ow, oh, oax, oay = STARE_WYM[(fid, si)]
        if si < 5:
            f = oay / max(1.0, ay - b0[1])                     # ta sama wysokość nad ziemią co dotąd
        else:
            f = math.sqrt(ow * oh / max(1.0, (b0[2] - b0[0]) * (b0[3] - b0[1])))      # to samo pole sylwetki
        f *= float(reczne.get(str(si), 1.0))
        print('%s %d: skala %.3f' % (fid, si, f))
        for (dr, k), im in ob.items():
            if usp:
                x0, y0, x1, y1 = 0, 0, im.width, im.height
                ax, ay = spis['N%d_%s_%d' % (si + 1, dr, k)]
            c = im.crop((x0, y0, x1, y1))
            c = c.resize((max(1, round(c.width * f)), max(1, round(c.height * f))), Image.LANCZOS)
            name = 'e_%s_%d_%s_%d' % (fid, si, dr, k)
            items.append((name, c, ((ax - x0) * f, (ay - y0) * f)))
            if dr == 'd' and k == 0 and si in (0, 8):
                por = c.crop(c.getbbox())
                q = min(1.0, 177 / por.height, 190 / por.width)        # taśma losowania: karta ma 178 wysokości, nie wolno ucinać
                portrety.append(('p_%s_%d' % (fid, si), por.resize((max(1, round(por.width * q)), max(1, round(por.height * q))), Image.LANCZOS) if q < 1 else por))
    items.sort(key=lambda t: (-t[1].height, t[0]))
    own, x, y, shelf, used = [], 0, 0, 0, 0
    page = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    for name, im, (ax, ay) in items:
        w, h = im.size
        if x + w + 2 > SIZE:
            x, y, shelf = 0, y + shelf + 2, 0
        if y + h + 2 > SIZE:
            own.append(page.crop((0, 0, SIZE, used + 2)))
            page = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
            x = y = shelf = used = 0
        page.paste(im, (x, y))
        S[name] = [len(pages) + len(own), x, y, w, h, round(ax, 1), round(ay, 1)]
        x += w + 2
        shelf = max(shelf, h)
        used = max(used, y + h)
    own.append(page.crop((0, 0, SIZE, used + 2)))
    L[fid] = list(range(len(pages), len(pages) + len(own)))
    kb = 0
    for p in own:
        u = uri(p, 84)
        kb += len(u) * 3 / 4 / 1024
        pages.append(u)
    print('%-5s arkusze %s, %d KB' % (fid, [p.size[1] for p in own], kb))

with open(sciezka, 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* Wygenerowane przez demo/tools/pack_enemies.py i pack_moro_zoo.py. Modele: KayKit (Kay Lousberg, www.kaylousberg.com), CC0; Kompania Moro i Ucieczka z zoo: Quaternius (CC0) i Meshy (licencja społeczności, do sprawdzenia). */\n')
    f.write('(function(){var P=%s,S=%s,L=%s,n=ASSETS.pages.length,k;[].push.apply(ASSETS.pages,P);for(k in S){S[k][0]+=n;ASSETS.s[k]=S[k]}'
            'ASSETS.lazy={};for(k in L)ASSETS.lazy[k]=L[k].map(function(i){return i+n})})();\n'
            % (json.dumps(pages, separators=(',', ':')), json.dumps(S, separators=(',', ':')), json.dumps(L, separators=(',', ':'))))
print('assets-enemies.js: frakcji %d, sprite %d, %.2f MB' % (len(L), len(S), os.path.getsize(sciezka) / 1048576))

# ------------------------------------------------------------ portrety w assets-maps.js
sciezka = os.path.join(DEMO, 'assets-maps.js')
tekst, (P, S) = wczytaj(sciezka, ('P=', ',S='))
for k in [k for k in S if any(k in ('p_%s_0' % f, 'p_%s_8' % f) for f in STARE + NOWE)]:
    del S[k]
w = sum(im.width + 2 for _, im in portrety)
page = Image.new('RGBA', (SIZE, max(im.height for _, im in portrety) + 2), (0, 0, 0, 0))
x = 0
for name, im in portrety:
    page.paste(im, (x, 0))
    S[name] = [len(P), x, 0, im.width, im.height, 0, 0]
    x += im.width + 2
P.append(uri(page.crop((0, 0, x, page.height)), 86))
with open(sciezka, 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* Wygenerowane przez demo/tools/pack_maps.py i pack_moro_zoo.py. Modele: KayKit (Kay Lousberg, www.kaylousberg.com), licencja CC0. */\n')
    f.write('(function(){var P=' + json.dumps(P, separators=(',', ':')) + ',S=' + json.dumps(S, separators=(',', ':')) +
            ',n=ASSETS.pages.length,k;[].push.apply(ASSETS.pages,P);for(k in S){S[k][0]+=n;ASSETS.s[k]=S[k]}})();\n')
print('assets-maps.js: sprite %d, %d KB' % (len(S), os.path.getsize(sciezka) / 1024))
