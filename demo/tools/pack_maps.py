# Pakuje sprite'y z render_maps.py w arkusze WebP i zapisuje demo/assets-maps.js, który dokłada je do ASSETS z assets.js.
# Dokłada też portrety do okna losowania (p_<frakcja>_0 zwykły, p_<frakcja>_8 ostatni boss), wycięte z assets.js
# i assets-enemies.js: arkusze nowych frakcji wczytują się dopiero przed grą z nimi, a taśma pokazuje wszystkie naraz.
# Użycie: python pack_maps.py <katalog ze sprite'ami> <demo/assets-maps.js>
import sys, os, json, io, base64
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
index = json.load(open(os.path.join(SRC, 'index.json')))
SIZE = 1024
items = [(n, Image.open(os.path.join(SRC, n + '.png')).convert('RGBA')) for n in index]


def portraits(demo):
    dec = json.JSONDecoder()
    base = open(os.path.join(demo, 'assets.js'), encoding='utf-8').read()
    a = dec.raw_decode(base, base.index('{'))[0]
    extra = open(os.path.join(demo, 'assets-enemies.js'), encoding='utf-8').read()
    more = dec.raw_decode(extra, extra.index('P=[') + 2)[0]
    spr = dec.raw_decode(extra, extra.index(',S={') + 3)[0]
    pages, cache = a['pages'] + more, {}
    for k, v in spr.items():
        a['s'][k] = [v[0] + len(a['pages'])] + v[1:]
    ids = sorted({k[2:-len('_0_d_0')] for k in a['s'] if k.startswith('e_') and k.endswith('_0_d_0')})
    out = []
    for fid in ids:
        for si in (0, 8):
            p, x, y, w, h = a['s']['e_%s_%d_d_0' % (fid, si)][:5]
            if p not in cache:
                cache[p] = Image.open(io.BytesIO(base64.b64decode(pages[p].split(',', 1)[1]))).convert('RGBA')
            im = cache[p].crop((x, y, x + w, y + h))
            out.append(('p_%s_%d' % (fid, si), im.crop(im.getbbox())))
    return out


for name, im in portraits(os.path.dirname(os.path.abspath(OUT))):
    index[name] = [0, 0]
    items.append((name, im))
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
    p.save(b, 'WEBP', quality=86, method=5)
    uris.append('data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode())
    print('arkusz', p.size, round(len(b.getvalue()) / 1024), 'KB')
with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* Wygenerowane przez demo/tools/pack_maps.py. Modele: KayKit (Kay Lousberg, www.kaylousberg.com), licencja CC0. */\n')
    f.write('(function(){var P=' + json.dumps(uris, separators=(',', ':')) + ',S=' + json.dumps(sprites, separators=(',', ':')) +
            ',n=ASSETS.pages.length,k;[].push.apply(ASSETS.pages,P);for(k in S){S[k][0]+=n;ASSETS.s[k]=S[k]}})();\n')
print('sprite', len(sprites), 'plik', round(os.path.getsize(OUT) / 1024), 'KB')
