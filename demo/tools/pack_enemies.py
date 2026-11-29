# Pakuje klatki nowych frakcji wrogów (render_enemies.py) do demo/assets-enemies.js.
# Każda frakcja ma własne arkusze, więc gra wczytuje do pamięci tylko tę, z którą akurat walczy.
# Użycie: python pack_enemies.py <katalog klatek> <demo/assets-enemies.js>
import sys, os, json, io, base64
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
SIZE = 2048
ORDER = ['pumpkin', 'screens', 'furniture', 'kitchen', 'winter', 'wildwood', 'haunted', 'coven', 'shadow', 'crusade']
pages, sprites, lazy = [], {}, {}
total = 0.0

for fid in ORDER:
    d = os.path.join(SRC, fid)
    if not os.path.exists(os.path.join(d, 'index.json')):
        continue
    index = json.load(open(os.path.join(d, 'index.json')))
    if len(index) != 162:
        sys.exit('%s: oczekiwano 162 klatek, jest %d' % (fid, len(index)))
    items = sorted(((n, Image.open(os.path.join(d, n + '.png')).convert('RGBA')) for n in index), key=lambda t: (-t[1].height, t[0]))
    own, x, y, shelf, used = [], 0, 0, 0, 0
    page = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    for name, im in items:
        w, h = im.size
        if x + w + 2 > SIZE:
            x, y, shelf = 0, y + shelf + 2, 0
        if y + h + 2 > SIZE:
            own.append(page.crop((0, 0, SIZE, used + 2)))
            page = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
            x = y = shelf = used = 0
        page.paste(im, (x, y))
        sprites[name] = [len(pages) + len(own), x, y, w, h, index[name][0], index[name][1]]
        x += w + 2
        shelf = max(shelf, h)
        used = max(used, y + h)
    own.append(page.crop((0, 0, SIZE, used + 2)))
    lazy[fid] = list(range(len(pages), len(pages) + len(own)))
    kb = 0
    for p in own:
        b = io.BytesIO()
        p.save(b, 'WEBP', quality=84, method=5)
        kb += len(b.getvalue()) / 1024
        pages.append('data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode())
    total += kb
    print('%-10s arkusze %s, %d KB' % (fid, [p.size[1] for p in own], kb))

with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* Wygenerowane przez demo/tools/pack_enemies.py. Modele: KayKit (Kay Lousberg, www.kaylousberg.com), licencja CC0. */\n')
    f.write('(function(){var P=%s,S=%s,L=%s,n=ASSETS.pages.length,k;[].push.apply(ASSETS.pages,P);for(k in S){S[k][0]+=n;ASSETS.s[k]=S[k]}'
            'ASSETS.lazy={};for(k in L)ASSETS.lazy[k]=L[k].map(function(i){return i+n})})();\n'
            % (json.dumps(pages, separators=(',', ':')), json.dumps(sprites, separators=(',', ':')), json.dumps(lazy, separators=(',', ':'))))
print('frakcji %d, sprite %d, plik %.2f MB' % (len(lazy), len(sprites), os.path.getsize(OUT) / 1048576))
