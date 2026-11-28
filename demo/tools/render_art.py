# Renderuje grafiki frakcji (zamki, wieże, bramy) i podmienia je w katalogu ze sprite'ami z render_sprites.py.
# Modele: art/zamki.py, art/wieze.py, art/bramy.py (zaakceptowane szkice), kształty wspólne w art/ksztalty.py.
# Użycie: blender --background --factory-startup --python render_art.py -- <katalog z modelami> <katalog sprite'ów> <katalog ze skryptami makiet>
# Kolejność: render_sprites.py → render_art.py → python pack_atlas.py <katalog sprite'ów> ../assets.js
import os, sys, math, json

# wspólna scena, kamera i zapis sprite'ów z render_sprites.py
_here = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('--python') + 1]))
_head = open(os.path.join(_here, 'render_sprites.py'), encoding='utf-8').read().split('# ---------- wieże i zamki')[0]
exec(_head)
for _part in ('ksztalty', 'zamki', 'wieze', 'bramy'):
    exec(compile(open(os.path.join(_here, 'art', _part + '.py'), encoding='utf-8').read(), _part + '.py', 'exec'))

# Zamek: gra rysuje sprite w skali 80/120 (kratka = 80 jednostek), pole zamku to 160×160.
MAX_W = 240          # px = 160 jednostek: nie szerzej niż pole
MAX_H = 243          # px = 162 jednostki: czubek nie wychodzi nad pole (w górnym rzędzie nie chowa się pod napisem o bossie)
BELOW = 54           # px = 36 jednostek poniżej punktu (cx, cy + 46) z ui.js: podstawa przy dolnej krawędzi pola
# Wieża mieści się w jednym polu.
TOWER_W, TOWER_H = 1.72, 2.35      # jednostki Blendera


def reset(turn=0.0):
    clear_meshes()
    for o in [o for o in bpy.context.scene.objects if o.type == 'LIGHT' and o.data.type != 'SUN']:
        bpy.data.objects.remove(o)
    G[0] = math.radians(turn)


def meshes():
    return [o for o in bpy.context.scene.objects if o.type == 'MESH']


def shrink(f):
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            o.matrix_world = Matrix.Scale(f, 4) @ o.matrix_world
        elif o.type == 'LIGHT' and o.data.type != 'SUN':
            o.location *= f
            o.data.energy *= f * f
    bpy.context.view_layer.update()


def points():
    bpy.context.view_layer.update()
    return [o.matrix_world @ v.co for o in meshes() for v in o.data.vertices]


def castle(fac, build):
    reset(-20)
    build()
    pts = points()
    xs, ys = [p.dot(RIGHT) for p in pts], [p.dot(UP) for p in pts]
    f = min(1.0, (MAX_W - 8) / PPU / (max(xs) - min(xs)), (MAX_H - 8) / PPU / (max(ys) - min(ys)))
    shrink(f)
    name = 'castle_%s' % fac
    shoot(name)
    w, h = bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y
    INDEX[name] = [round(w / 2, 1), float(h - BELOW)]
    print('ZAMEK %s skala %.3f sprite %dx%d' % (fac, f, w, h), flush=True)


def tower(num, fac, typ, build):
    reset(-20 + TURN.get(num, 0))
    build()
    pts = points()
    xs, zs = [p.x for p in pts], [p.z for p in pts]
    f = min(1.0, TOWER_W / (max(xs) - min(xs)), TOWER_H / max(zs))
    shrink(f)
    shoot('t_%s_%s' % (fac, typ))


def layer(name, ground):
    """zapisuje tylko warstwę na drodze (ground=True) albo tylko resztę bramy; False, gdy warstwa jest pusta"""
    chosen = [o for o in meshes() if bool(o.get('ground')) == ground]
    if not chosen:
        return False
    others = [o for o in meshes() if o not in chosen]
    scene = bpy.context.scene.collection
    for o in others:
        scene.objects.unlink(o)
    shoot(name)
    for o in others:
        scene.objects.link(o)
    return True


def gate(fac, build):
    variants = [('v', True, {}), ('h', False, {})]
    if fac == 'crown':
        variants += [('v_down', True, {'down': True}), ('h_down', False, {'down': True})]
    for key, vert, kw in variants:
        reset(0)
        build(Orient(vert), **kw)
        layer('gate_%s_%s' % (fac, key), False)
        if not kw:
            layer('gateg_%s_%s' % (fac, key), True)
    print('BRAMA', fac, flush=True)


_idx = os.path.join(OUT_DIR, 'index.json')
_all = json.load(open(_idx)) if os.path.exists(_idx) else {}
fresh()
ONLY = os.environ.get('ART_ONLY', '')                   # np. ART_ONLY=gates przy poprawkach jednej grupy
if ONLY in ('', 'castles'):
    for fac, build in CASTLES.items():
        castle(fac, build)
if ONLY in ('', 'towers'):
    for num, (fac, typ, _name, build) in enumerate(TOWERS_SK, 1):
        tower(num, fac, typ, build)
    print('WIEZE', len(TOWERS_SK), flush=True)
if ONLY in ('', 'gates'):
    for fac, build in GATES.items():
        gate(fac, build)
_all.update(INDEX)
json.dump(_all, open(_idx, 'w'))
print('KONIEC', len(INDEX), flush=True)
