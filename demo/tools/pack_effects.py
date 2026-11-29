# Pakuje obrazki wybuchów i dymu do demo/efekty.js.
# Źródło: "Smoke particle pack", Kenney (www.kenney.nl), licencja CC0. Potrzebna paczka kenney_smoke-particles.zip.
# Użycie: python demo/tools/pack_effects.py <ścieżka do kenney_smoke-particles.zip>
import base64, io, json, os, sys, zipfile
from PIL import Image

WANT = {
    'boom': ['PNG/Explosion/explosion%02d.png' % i for i in range(9)],
    'flash': ['PNG/Flash/flash%02d.png' % i for i in range(9)],
    'smoke': ['PNG/Black smoke/blackSmoke%02d.png' % i for i in range(0, 24, 4)],
    'puff': ['PNG/White puff/whitePuff%02d.png' % i for i in range(0, 24, 4)],
}
SIZE = 112

out = {}
with zipfile.ZipFile(sys.argv[1]) as z:
    for kind, names in WANT.items():
        out[kind] = []
        for name in names:
            im = Image.open(io.BytesIO(z.read(name))).convert('RGBA').resize((SIZE, SIZE), Image.LANCZOS)
            b = io.BytesIO()
            im.save(b, 'WEBP', quality=72, method=6)
            out[kind].append('data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode())

path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'efekty.js')
with open(path, 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* Wygenerowane przez demo/tools/pack_effects.py, nie edytować ręcznie. Obrazki: Kenney (www.kenney.nl), licencja CC0. */\n')
    f.write('var EFEKTY = ' + json.dumps(out) + ';\n')
print(path, os.path.getsize(path) // 1024, 'KB')
