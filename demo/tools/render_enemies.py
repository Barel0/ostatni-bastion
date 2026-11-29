# Klatki chodu nowych frakcji wrogów: 6 klatek x kierunki d/r/u, ta sama kamera i skala co render_sprites.py.
# Modele postaci: wrogowie/postacie.py i wrogowie/nowe.py (zaakceptowane szkice), narzędzia w wrogowie/narzedzia.py,
# sposób poruszania w wrogowie/ruch.py, kształty wspólne z budowlami w art/ksztalty.py.
# Użycie: blender --background --factory-startup --python render_enemies.py -- <modele KayKit> <katalog klatek> <skrypty makiet>
#   Klatki frakcji trafiają do <katalog klatek>/<id>/. Zmienne: FRAKCJE="kitchen,winter" (domyślnie wszystkie),
#   ROLE="0,5" (tylko wybrane postacie, do poprawek). Potem: python pack_enemies.py <katalog klatek> ../assets-enemies.js
import os, sys, math, json
import bpy
from mathutils import Vector, Matrix

_here = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('--python') + 1]))
_head = open(os.path.join(_here, 'render_sprites.py'), encoding='utf-8').read().split('# ---------- wieże i zamki')[0]
exec(_head)
for _part in (('art', 'ksztalty'), ('wrogowie', 'narzedzia'), ('wrogowie', 'postacie'), ('wrogowie', 'nowe'), ('wrogowie', 'ruch'), ('wrogowie', 'ruch_inne')):
    _p = os.path.join(_here, _part[0], _part[1] + '.py')
    exec(compile(open(_p, encoding='utf-8').read(), _part[1] + '.py', 'exec'))

# numer frakcji w szkicach -> id w grze
IDS = {1: 'pumpkin', 2: 'screens', 3: 'furniture', 4: 'kitchen', 5: 'winter', 6: 'wildwood', 12: 'haunted', 17: 'coven', 19: 'shadow', 20: 'crusade'}
FRAMES = 6
DIRS = {'d': 0.0, 'r': math.pi / 2 * .68, 'u': math.pi}      # bokiem lekko do kamery, żeby było widać twarz
OUT_ROOT = OUT_DIR


def zmin(o):
    return min((o.matrix_world @ v.co).z for v in o.data.vertices)


def build_frame(build, k, motion):
    clear_meshes()
    for o in [o for o in bpy.context.scene.objects if o.type == 'LIGHT' and o.data.type != 'SUN']:
        bpy.data.objects.remove(o)
    PHI[0] = 2 * math.pi * k / FRAMES
    WALK_T[0] = k / FRAMES
    G[0] = 0.0
    before = set(bpy.context.scene.objects)
    build()
    objs = newobjs(before)
    extra = CUR[0][0]
    if extra and motion == 'legs':
        for o in objs:
            if o.type == 'MESH' and not o.get('noga') and not o.get('ramie') and zmin(o) >= 0.02:
                o.matrix_world = Matrix.Translation((0, 0, extra)) @ o.matrix_world
            elif o.type == 'LIGHT':
                o.location.z += extra
        bpy.context.view_layer.update()
    return objs, [o for o in objs if o.type == 'MESH']


def sway_of(motion, phi, lift):
    """Ruch całego tułowia: (przesunięcie w górę, obrót na boki, pochylenie, spłaszczenie)."""
    if motion == 'legs':
        return 0.075 * abs(math.cos(phi)), 3.5 * math.sin(phi), 0.0, 1.0
    if motion == 'float':
        return 0.11 * math.sin(phi), 4.5 * math.cos(phi), 0.0, 1.0
    if motion == 'hop':
        up = abs(math.sin(phi))
        return 0.3 * up, 5.0 * math.sin(phi), 0.0, 0.9 + 0.14 * up
    if motion == 'waddle':
        return 0.09 * abs(math.cos(phi)), 8.0 * math.sin(phi), 0.0, 1.0
    if motion == 'roll':
        return 0.045 * abs(math.sin(phi * 2)), 1.2 * math.sin(phi), 2.2 * math.sin(phi * 2), 1.0
    if motion == 'gallop':
        return 0.2 * abs(math.sin(phi)), 0.0, 7.0 * math.sin(phi * 2), 1.0
    return 0.0, 0.0, 0.0, 1.0      # 'char': postać ma własną animację


def unit(fac, role, spec, fid):
    build, sketch_h = spec[0], spec[1]
    lift = min(0.55, spec[3] * 1.2) if len(spec) > 3 else 0.0
    motion = MOTION.get((fac, role), 'float' if lift else 'legs')
    build = WALK_BUILD.get((fac, role), build)
    CUR[0] = WALK.get((fac, role), (0.34, 1.5, 1.7, 1.2) if role >= 5 else (0.14, 1.15, 1.25, 1.12))
    if (fac, role) in SIZE:
        th, tw = SIZE[(fac, role)]
    else:
        th, tw = sketch_h * (0.82 if role >= 5 else 0.84), [1.6, 1.45, 1.85, 1.15, 1.75, 2.8, 2.6, 2.8, 2.75][role]
    fresh()
    TINTS.clear()
    PMATS.clear()
    base = None
    for k in range(FRAMES):
        objs, meshes = build_frame(build, k, motion)
        if base is None:
            lo, hi = extent(meshes)
            sc = min(th / (hi[2] - lo[2]), tw / max(hi[0] - lo[0], hi[1] - lo[1]))
            base = Matrix.Diagonal((sc, sc, sc, 1)) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
        bob, roll, pitch, squash = sway_of(motion, 2 * math.pi * k / FRAMES, lift)
        pivot = Vector((0, 0, 0.9 if lift else 0.45))
        sway = (Matrix.Translation((0, 0, bob)) @ Matrix.Translation(pivot) @ Matrix.Rotation(math.radians(roll), 4, 'Y')
                @ Matrix.Rotation(math.radians(pitch), 4, 'X') @ Matrix.Translation(-pivot) @ Matrix.Diagonal((2 - squash, 2 - squash, squash, 1)))
        fixed = {}
        for o in meshes:
            # nogi, korzenie i ozdoby leżące na ziemi nie kołyszą się razem z tułowiem
            still = bool(o.get('noga')) or (motion == 'legs' and zmin(o) < 0.02)
            fixed[o] = base @ (o.matrix_world if still else sway @ o.matrix_world)
        lights = [(o, o.location.copy()) for o in objs if o.type == 'LIGHT']
        for dn, rot in dict(DIRS, r=math.pi / 2 * R_TURN.get((fac, role), 0.68)).items():
            turn = Matrix.Translation((0, 0, lift)) @ Matrix.Rotation(rot, 4, 'Z')
            for o, mw in fixed.items():
                o.matrix_world = turn @ mw
            for o, loc in lights:
                o.location = turn @ base @ loc
            name = 'e_%s_%d_%s_%d' % (fid, role, dn, k)
            INDEX[name] = shoot_frame(name)
    print('ROLA', fid, role, motion, flush=True)


_shoot_sprite = shoot


def shoot_frame(name):
    _shoot_sprite(name)
    return INDEX[name]


want = [v for v in os.environ.get('FRAKCJE', '').split(',') if v]
roles = [int(v) for v in os.environ.get('ROLE', '').split(',') if v] or range(9)
for fac, fid in IDS.items():
    if want and fid not in want:
        continue
    OUT_DIR = os.path.join(OUT_ROOT, fid)
    os.makedirs(OUT_DIR, exist_ok=True)
    INDEX.clear()
    _idx = os.path.join(OUT_DIR, 'index.json')
    if os.path.exists(_idx):
        INDEX.update(json.load(open(_idx)))
    for role in roles:
        try:
            unit(fac, role, PELNE[fac][role][1], fid)
        except Exception:
            import traceback
            print('BLAD', fid, role, flush=True)
            traceback.print_exc()
    json.dump(INDEX, open(_idx, 'w'))
    print('FRAKCJA', fid, len(INDEX), flush=True)
print('KONIEC', flush=True)
