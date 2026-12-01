# Czesci terenu w stylu nowych Bastionow (kamera i swiatlo ze scena.py).
# blender -b --factory-startup -Y --python teren.py -- <wyj> <motyw laka|poligon|zoo> <co: tlo,droga,kamienie,kepki,ozdoby>
# Jednostka swiata = 1 pole (80 jednostek gry).
import bpy, bmesh, sys, os, math, random, glob
from mathutils import Vector, Matrix, noise

KAT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, KAT)
import scena

WYJ, MOTYW, CO = sys.argv[sys.argv.index('--') + 1:][:3]
WYJ = os.path.abspath(WYJ)
os.makedirs(WYJ, exist_ok=True)
CO = CO.split(',')
SIN = math.sin(math.radians(54))
TX = 6.0
TY = TX / SIN                       # okres kafla w swiecie; na ekranie kwadrat 6 x 6 pol

POBRANE = os.environ.get('POBRANE', os.path.join(os.path.expanduser('~'), 'Downloads'))       # katalog z modelami (poza repozytorium)
BAZA = [d for d in glob.glob(POBRANE + '/*') if os.path.isdir(os.path.join(d, 'Meshy AI'))][0]
PLIKI = {f.lower(): os.path.join(POBRANE, f) for f in os.listdir(POBRANE) if f.lower().endswith('.glb')}
PLIKI.update({f.lower(): os.path.join(d, f) for d, _, fs in os.walk(os.path.join(BAZA, 'Meshy AI')) for f in fs})


def plik(nazwa):
    return PLIKI[nazwa.lower()]


def lin(h):
    def f(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16)) for i in (0, 2, 4))


MOTYWY = {
    'laka': dict(trawa=['4f7d2c', '65953a', '79a842', '93b54c'], zdzbla=['5d8c33', '74a53e', '8cbc4a', 'a3c456'], kwiaty=['fff6d8', 'ffd23a', 'ff9ac0'],
                 ziemia=['946a42', 'ab7f4e', 'c09560', 'd0a972'], zwir=['8f7a62', 'b7a188', '6f5a45'], kamien=['8f897d', 'a39c8e', 'b3a894', '7f7a72'], mech='55801f'),
    'poligon': dict(trawa=['5f7236', '74853f', '8a9549', 'a29a55'], zdzbla=['66793a', '809045', '9ea452', 'b8aa5e'], kwiaty=['e8dfaa', 'cabb70'],
                    ziemia=['a58a62', 'bca077', 'cfb48a', 'dcc59c'], zwir=['8e7c60', 'c0ae8c', '6e5e46'], kamien=['8f8872', 'a49c84', '7a745f', 'b2a88c'], mech='55691f'),
    'zoo': dict(trawa=['5a9234', '70a93c', '8bbd45', 'b0c452'], zdzbla=['63a038', '82b842', 'a4cc4e', 'c6d45c'], kwiaty=['ff6a8a', 'ffd23a', 'fff2e0', 'c88aff'],
                ziemia=['87603c', '9a704a', 'ab8056', 'b68c60'], zwir=['8c7054', 'c2aa86', '6e543a'], kamien=['c2ad8e', 'd4c0a0', 'ab967c', 'dccaa8'], mech='5f8f24'),
}
M = MOTYWY[MOTYW]
MAT = {}


def mat(col, rough=0.85, spec=0.25, emit=0.0, metal=0.0):
    k = (col, rough, spec, emit, metal)
    if k not in MAT:
        m = bpy.data.materials.new('m' + col)
        m.use_nodes = True
        b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (*lin(col), 1)
        b.inputs['Roughness'].default_value = rough
        b.inputs['Metallic'].default_value = metal
        b.inputs['Specular IOR Level'].default_value = spec
        if emit:
            b.inputs['Emission Color'].default_value = (*lin(col), 1)
            b.inputs['Emission Strength'].default_value = emit
        MAT[k] = m
    return MAT[k]


def mat_malowany(nazwa, kolory, skala=1.0, rough=0.95, okresowy=False, plamki=None, mech=None, prog_mchu=0.55):
    """Miekkie, 'malowane' plamy kilku odcieni. okresowy: szum 4D na torusie, wiec kafel nie ma szwow."""
    m = bpy.data.materials.new(nazwa)
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = 0.15

    def n(typ, **kw):
        w = t.nodes.new(typ)
        for k, v in kw.items():
            setattr(w, k, v)
        return w

    def mat_op(op, a, c=None):
        w = n('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, c)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                w.inputs[i].default_value = v
            else:
                t.links.new(v, w.inputs[i])
        return w.outputs[0]
    pos = n('ShaderNodeNewGeometry').outputs['Position']
    if okresowy:
        sep = n('ShaderNodeSeparateXYZ')
        t.links.new(pos, sep.inputs[0])
        r1, r2 = TX / math.tau, TY / math.tau
        u = mat_op('MULTIPLY', sep.outputs['X'], math.tau / TX)
        v = mat_op('MULTIPLY', sep.outputs['Y'], math.tau / TY)
        com = n('ShaderNodeCombineXYZ')
        t.links.new(mat_op('MULTIPLY', mat_op('COSINE', u), r1), com.inputs['X'])
        t.links.new(mat_op('MULTIPLY', mat_op('SINE', u), r1), com.inputs['Y'])
        t.links.new(mat_op('MULTIPLY', mat_op('COSINE', v), r2), com.inputs['Z'])
        wek, w_ = com.outputs[0], mat_op('MULTIPLY', mat_op('SINE', v), r2)
    else:
        wek, w_ = pos, None

    def szum(sk, det=3.0, przes=0.0):
        s = n('ShaderNodeTexNoise', noise_dimensions='4D' if okresowy else '3D')
        s.inputs['Scale'].default_value = sk
        s.inputs['Detail'].default_value = det
        s.inputs['Roughness'].default_value = 0.55
        t.links.new(wek, s.inputs['Vector'])
        if w_ is not None:
            t.links.new(mat_op('ADD', w_, przes), s.inputs['W'])
        return s.outputs['Fac']

    def rampa(src, progi, cols):
        r = n('ShaderNodeValToRGB')
        els = r.color_ramp.elements
        while len(els) < len(cols):
            els.new(0.5)
        for el, p, c in zip(els, progi, cols):
            el.position = p
            el.color = (*lin(c), 1)
        t.links.new(src, r.inputs[0])
        return r.outputs[0]

    def mieszaj(fac, a, c):
        w = n('ShaderNodeMix', data_type='RGBA')
        if isinstance(fac, float):
            w.inputs[0].default_value = fac
        else:
            t.links.new(fac, w.inputs[0])
        for idx, v in ((6, a), (7, c)):
            if isinstance(v, str):
                w.inputs[idx].default_value = (*lin(v), 1)
            else:
                t.links.new(v, w.inputs[idx])
        return w.outputs[2]
    duze = rampa(szum(0.75 * skala, 2.0), (0.36, 0.47, 0.55, 0.66), kolory)
    male = rampa(szum(3.2 * skala, 2.0, 7.3), (0.38, 0.5, 0.58, 0.68), kolory)
    kol = mieszaj(0.38, duze, male)
    if plamki:
        maska = rampa(szum(14.0 * skala, 1.0, 3.1), (0.60, 0.66), ['000000', 'ffffff'])
        kol = mieszaj(maska, kol, plamki)
    if mech:
        sepn = n('ShaderNodeSeparateXYZ')
        t.links.new(n('ShaderNodeNewGeometry').outputs['Normal'], sepn.inputs[0])
        gora = rampa(sepn.outputs['Z'], (prog_mchu, prog_mchu + 0.25), ['000000', 'ffffff'])
        lata = rampa(szum(7.0, 2.0, 11.0), (0.44, 0.54), ['000000', 'ffffff'])
        kol = mieszaj(mat_op('MULTIPLY', gora, lata), kol, mech)
    t.links.new(kol, b.inputs['Base Color'])
    bump = n('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.35
    bump.inputs['Distance'].default_value = 0.02
    t.links.new(szum(9.0 * skala, 3.0, 5.0), bump.inputs['Height'])
    t.links.new(bump.outputs[0], b.inputs['Normal'])
    return m


def obiekt(nazwa, verts, faces, m, smooth=False):
    me = bpy.data.meshes.new(nazwa)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    me.materials.append(m)
    o = bpy.data.objects.new(nazwa, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def ico(r, sub, m, loc=(0, 0, 0), skala=(1, 1, 1), szum_=0.0, ziarno=0, bevel=0.0, rz=0.0):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in bm.verts:
        if szum_:
            d = noise.noise(v.co * (1.7 / r) + Vector((ziarno * 3.7, ziarno * 1.3, 0)))
            v.co *= 1 + d * szum_
    me = bpy.data.meshes.new('k')
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    o = bpy.data.objects.new('k', me)
    bpy.context.scene.collection.objects.link(o)
    me.transform(Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((*skala, 1)))
    if bevel:
        md = o.modifiers.new('b', 'BEVEL')
        md.width = bevel
        md.segments = 2
    return o


def zdzblo_kepa(rnd, h, szer, kolory, ile, rozrzut, nazwa='kepa'):
    """Kepka waskich, wygietych zdziebel; zwraca siatke (do powielania)."""
    verts, faces, mats = [], [], []
    for _ in range(ile):
        a, r = rnd.uniform(0, math.tau), rnd.uniform(0, rozrzut)
        p = Vector((math.cos(a) * r, math.sin(a) * r, 0))
        wys = h * rnd.uniform(0.6, 1.2)
        poch = Vector((math.cos(a), math.sin(a), 0)) * wys * rnd.uniform(0.2, 0.65)
        bok = Vector((-math.sin(a), math.cos(a), 0)) * szer * rnd.uniform(0.7, 1.2)
        i = len(verts)
        mid = p + poch * 0.35 + Vector((0, 0, wys * 0.65))
        verts += [p - bok, p + bok, mid + bok * 0.55, mid - bok * 0.55, p + poch + Vector((0, 0, wys))]
        k = rnd.randrange(len(kolory))
        faces += [(i, i + 1, i + 2, i + 3), (i + 3, i + 2, i + 4)]
        mats += [k, k]
    me = bpy.data.meshes.new(nazwa)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    for c in kolory:
        me.materials.append(mat(c, 0.9, 0.1))
    me.polygons.foreach_set('material_index', mats)
    me.update()
    return me


def postaw(me, x, y, s=1.0, rz=0.0, z=0.0):
    o = bpy.data.objects.new('i', me)
    bpy.context.scene.collection.objects.link(o)
    o.location = (x, y, z)
    o.rotation_euler = (0, 0, rz)
    o.scale = (s, s, s)
    return o


def okresowo(x, y, margines=0.45):
    """Pozycje powtorek elementu przy brzegu kafla."""
    for dx in (-TX, 0, TX):
        for dy in (-TY, 0, TY):
            px, py = x + dx, y + dy
            if -TX / 2 - margines <= px <= TX / 2 + margines and -TY / 2 - margines <= py <= TY / 2 + margines:
                yield px, py


def kamera_kafla(path):
    sc = bpy.context.scene
    sc.render.resolution_x = sc.render.resolution_y = 960
    sc.camera.data.ortho_scale = TX
    sc.camera.location = scena.VIEW * 60
    sc.camera.rotation_euler = (math.radians(36), 0, 0)
    sc.camera.data.clip_end = 500
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def plaszczyzna(m, bok=3.0, z=0.0):
    return obiekt('p', [(-TX * bok / 2, -TY * bok / 2, z), (TX * bok / 2, -TY * bok / 2, z), (TX * bok / 2, TY * bok / 2, z), (-TX * bok / 2, TY * bok / 2, z)], [(0, 1, 2, 3)], m)


def rozrzuc(rnd, ile):
    """Rowno rozlozone punkty (siatka z losowym przesunieciem) w kaflu."""
    nx = max(1, int(round(math.sqrt(ile * TX / TY))))
    ny = max(1, int(math.ceil(ile / nx)))
    for i in range(nx):
        for j in range(ny):
            yield (-TX / 2 + (i + rnd.uniform(0.05, 0.95)) * TX / nx, -TY / 2 + (j + rnd.uniform(0.05, 0.95)) * TY / ny)


if 'tlo' in CO:
    scena.nowa(64)
    MAT.clear()
    rnd = random.Random(7)
    plaszczyzna(mat_malowany('trawa', M['trawa'], 1.0, okresowy=True))
    kepy = [zdzblo_kepa(rnd, 0.075, 0.013, M['zdzbla'][i % 2:i % 2 + 3], 9, 0.055) for i in range(8)]
    for x, y in rozrzuc(rnd, 760):
        me, s, rz = rnd.choice(kepy), rnd.uniform(0.55, 1.15), rnd.uniform(0, math.tau)
        for px, py in okresowo(x, y):
            postaw(me, px, py, s, rz)
    for x, y in rozrzuc(rnd, 34):
        kol = rnd.choice(M['kwiaty'])
        for _ in range(rnd.randint(1, 4)):
            ox, oy = x + rnd.uniform(-0.09, 0.09), y + rnd.uniform(-0.09, 0.09)
            for px, py in okresowo(ox, oy):
                ico(0.017, 1, mat(kol, 0.7), (px, py, 0.055), (1, 1, 0.6))
    for x, y in rozrzuc(rnd, 18):
        s, rz, c = rnd.uniform(0.02, 0.045), rnd.uniform(0, 3), rnd.choice(M['kamien'])
        for px, py in okresowo(x, y):
            ico(s, 1, mat(c, 0.9), (px, py, s * 0.3), (1.3, 1, 0.6), rz=rz)
    kamera_kafla(os.path.join(WYJ, 'tlo.png'))
    print('GOTOWE tlo', flush=True)

if 'droga' in CO:
    scena.nowa(64)
    MAT.clear()
    rnd = random.Random(11)
    plaszczyzna(mat_malowany('ziemia', M['ziemia'], 1.25, okresowy=True, plamki=M['ziemia'][0]))
    kam = [mat(c, 0.9, 0.2) for c in M['zwir']]
    bryly = []
    for i in range(6):
        o = ico(0.05, 1, kam[i % 3], szum_=0.35, ziarno=i)
        bryly.append(o.data)
        bpy.data.objects.remove(o)
    for x, y in rozrzuc(rnd, 300):
        me, s, rz = rnd.choice(bryly), rnd.uniform(0.25, 1.0) ** 1.6 + 0.15, rnd.uniform(0, math.tau)
        for px, py in okresowo(x, y, 0.2):
            o = postaw(me, px, py, s, rz, 0.004)
            o.scale = (s * 1.25, s, s * 0.42)
    for x, y in rozrzuc(rnd, 22):                       # wieksze, wdeptane plaskie kamienie
        s, rz, c = rnd.uniform(0.07, 0.14), rnd.uniform(0, 3), rnd.choice(M['zwir'][:2])
        for px, py in okresowo(x, y, 0.3):
            ico(s, 2, mat(c, 0.92, 0.15), (px, py, 0.0), (1.2, 0.95, 0.16), szum_=0.3, ziarno=int(s * 997), rz=rz)
    kamera_kafla(os.path.join(WYJ, 'droga.png'))
    print('GOTOWE droga', flush=True)


def lapacz():
    o = obiekt('cien', [(-4, -4, 0), (4, -4, 0), (4, 4, 0), (-4, 4, 0)], [(0, 1, 2, 3)], mat('808080'))
    o.is_shadow_catcher = True
    return o


if 'kamienie' in CO:
    for i in range(14):
        scena.nowa(40)
        MAT.clear()
        rnd = random.Random(100 + i)
        mm = mat_malowany('kam%d' % i, [M['kamien'][3], M['kamien'][i % 3], M['kamien'][(i + 1) % 3], M['kamien'][2]], 4.0, 0.9, mech=M['mech'] if i % 3 == 0 else None)
        s = rnd.uniform(0.115, 0.145)
        o = ico(s, 2, mm, (0, 0, s * 0.42), (rnd.uniform(1.0, 1.3), rnd.uniform(0.85, 1.1), rnd.uniform(0.62, 0.85)), szum_=0.34, ziarno=i * 5 + 1, bevel=s * 0.13, rz=rnd.uniform(0, 3.1))
        lapacz()
        scena.kadr(os.path.join(WYJ, 'kamien_%02d.png' % i), 192, 192, 320)
    print('GOTOWE kamienie', flush=True)

if 'kepki' in CO:
    for i in range(10):
        scena.nowa(32)
        MAT.clear()
        rnd = random.Random(300 + i)
        postaw(zdzblo_kepa(rnd, 0.17, 0.017, M['zdzbla'], 26, 0.075), 0, 0)
        if i >= 6:                                     # z kwiatami
            kol = M['kwiaty'][i % len(M['kwiaty'])]
            for _ in range(5):
                p = (rnd.uniform(-0.09, 0.09), rnd.uniform(-0.07, 0.07), rnd.uniform(0.11, 0.18))
                for k in range(5):
                    a = math.tau * k / 5
                    ico(0.018, 1, mat(kol, 0.6), (p[0] + math.cos(a) * 0.022, p[1] + math.sin(a) * 0.022, p[2]), (1, 1, 0.45))
                ico(0.012, 1, mat('ffb21a', 0.6), (p[0], p[1], p[2] + 0.008))
        lapacz()
        scena.kadr(os.path.join(WYJ, 'kepka_%02d.png' % i), 192, 192, 320)
    print('GOTOWE kepki', flush=True)


# ---------------------------------------------------------------- ozdoby i przeszkody z modeli Meshy
def model(nazwa, szer, x=0.0, y=0.0, obrot=0.0, z=0.0):
    objs = scena.wczytaj(plik(nazwa))
    scena.ustaw(objs, szer, x, y, z, obrot)
    return objs


def stonuj(objs, sat=1.0, val=1.0, rough=None):
    for o in objs:
        for m in o.data.materials:
            if not m or not m.use_nodes:
                continue
            t = m.node_tree
            b = next((n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if not b or not b.inputs['Base Color'].is_linked:
                continue
            zr = b.inputs['Base Color'].links[0].from_socket
            h = t.nodes.new('ShaderNodeHueSaturation')
            h.inputs['Saturation'].default_value = sat
            h.inputs['Value'].default_value = val
            t.links.new(zr, h.inputs['Color'])
            t.links.new(h.outputs[0], b.inputs['Base Color'])
            for naz, w in (('Metallic', 0.0), ('Roughness', rough)):
                if w is not None:
                    for l in list(b.inputs[naz].links):
                        t.links.remove(l)
                    b.inputs[naz].default_value = w


def render_ozdoby(nazwa, buduj, w=640, h=640, ppu=240):
    scena.nowa(48)
    MAT.clear()
    buduj()
    lapacz()
    scena.kadr(os.path.join(WYJ, 'oz_%s.png' % nazwa), w, h, ppu)
    print('GOTOWE ozdoba', nazwa, flush=True)


JODLA = 'Meshy_AI_low_poly_fir_tree_3d_20260831_image-to-3d-texture.glb'
DRZEWO = 'Meshy_AI_Low_Poly_Tree_20261123_texture.glb'
BECZKA = 'Meshy_AI_Ironbound_Oak_Barrel_20261115_texture.glb'
GLAZ = 'Meshy_AI_mossybigrock_20260419_texture.glb'


def kepki_wokol(n, rx, ry, ziarno=1):
    rnd = random.Random(ziarno)
    me = [zdzblo_kepa(rnd, 0.14, 0.015, M['zdzbla'], 16, 0.06) for _ in range(4)]
    for _ in range(n):
        a = rnd.uniform(0, math.tau)
        postaw(rnd.choice(me), math.cos(a) * rx * rnd.uniform(0.75, 1.1), math.sin(a) * ry * rnd.uniform(0.75, 1.1), rnd.uniform(0.7, 1.3), rnd.uniform(0, 6))


def oz_wiatrak():
    o = model('Meshy_AI_Medieval_Windmill_Game_Asset_20261111_image-to-3d-texture.glb', 1.35, obrot=-12)
    stonuj(o, 1.05, 1.15, 0.8)
    model(BECZKA, 0.26, 0.62, -0.42, 20)
    kepki_wokol(16, 0.75, 0.55, 2)


def oz_las():
    rnd = random.Random(5)
    for x, y, s in ((-0.34, 0.2, 0.72), (0.3, 0.34, 0.8), (0.02, -0.18, 0.62), (0.52, -0.2, 0.46), (-0.55, -0.3, 0.44)):
        stonuj(model(JODLA, s, x, y, rnd.uniform(0, 360)), 1.05, 1.1, 0.85)
    model(GLAZ, 0.4, -0.15, -0.5, 30)
    kepki_wokol(14, 0.75, 0.55, 3)


def oz_chata():
    stonuj(model('Meshy_AI_Stone_and_Timber_Cottage_20260424_texture.glb', 1.5, obrot=-24), 1.2, 2.1, 0.85)
    model(BECZKA, 0.25, 0.72, -0.45, 0)
    model(BECZKA, 0.23, 0.52, -0.62, 40)
    kepki_wokol(16, 0.85, 0.65, 4)


def oz_drzewa():
    for x, y, s, a in ((-0.28, 0.12, 0.95, 0), (0.46, -0.12, 0.66, 70)):
        stonuj(model(DRZEWO, s, x, y, a), 1.0, 1.0, 0.85)
    model(GLAZ, 0.42, 0.1, -0.5, -40)
    kepki_wokol(14, 0.75, 0.55, 6)


def oz_woz():
    stonuj(model('Meshy_AI_Rustic_Wooden_Cart_20260904_texture_remesh_tri.glb', 1.05, -0.15, 0.1, 25), 1.05, 1.2, 0.85)
    stonuj(model('Meshy_AI_Low_Poly_Log_Stack_20261120_texture.glb', 0.72, 0.5, -0.28, -20), 1.0, 1.2, 0.85)
    model(BECZKA, 0.28, -0.62, -0.38, 10)
    kepki_wokol(14, 0.85, 0.55, 8)


def oz_glaz():
    stonuj(model(GLAZ, 0.9, 0.0, 0.0, 15), 1.0, 1.1, 0.9)
    kepki_wokol(11, 0.46, 0.33, 9)


# ---------------------------------------------------------------- ozdoby wlasne: poligon i zoo
def pud(c, wym, m, bev=0.012, rz=0.0, rx=0.0, ry=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    me = bpy.data.meshes.new('b')
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    o = bpy.data.objects.new('b', me)
    bpy.context.scene.collection.objects.link(o)
    me.transform(Matrix.Translation(c) @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Rotation(math.radians(rx), 4, 'X') @ Matrix.Diagonal((*wym, 1)))
    if bev:
        md = o.modifiers.new('b', 'BEVEL')
        md.width = bev
        md.segments = 2
    return o


def pret(a, b, r, m, seg=10):
    a, b = Vector(a), Vector(b)
    d = b - a
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=d.length)
    me = bpy.data.meshes.new('p')
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    o = bpy.data.objects.new('p', me)
    bpy.context.scene.collection.objects.link(o)
    me.transform(Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    return o


def moro_mat(nazwa='moro', kol=('56672f', '2f3b1b', '8a8250', '45381f'), sk=2.2):
    return mat_malowany(nazwa, list(kol), sk, 0.9)


def obroc_nowe(fn, kat):
    przed = set(bpy.context.scene.objects)
    fn()
    bpy.context.view_layer.update()
    for o in set(bpy.context.scene.objects) - przed:
        o.matrix_world = Matrix.Rotation(math.radians(kat), 4, 'Z') @ o.matrix_world
    bpy.context.view_layer.update()


def worek(x, y, z, rz, m, s=1.0):
    ico(0.1 * s, 2, m, (x, y, z), (1.45, 0.82, 0.52), szum_=0.12, ziarno=int((x * 31 + y * 17 + z * 7) * 100) % 97, rz=math.radians(rz))


def mur_workow(x, y, rz, n=4, pietra=3, s=1.0):
    m = mat_malowany('worek', ['a8905e', 'b9a270', 'c6b07e', '96804f'], 5.0, 0.95)
    c, sn = math.cos(math.radians(rz)), math.sin(math.radians(rz))
    for p_ in range(pietra):
        ile = n - (p_ % 2) - (p_ // 2)
        for i in range(ile):
            u = (i - (ile - 1) / 2) * 0.255 * s
            worek(x + c * u, y + sn * u, (0.05 + p_ * 0.088) * s, rz, m, s)


def skrzynia_woj(x, y, z, s, rz):
    pud((x, y, z + 0.5 * s * 0.62), (s, s * 0.68, s * 0.62), mat('596134', 0.8), 0.015, rz)
    for dz in (0.1, 0.52):
        pud((x, y, z + dz * s), (s * 1.03, s * 0.71, s * 0.07), mat('343a20', 0.7), 0.006, rz)
    gw = []
    for i in range(10):
        r = s * (0.19 if i % 2 == 0 else 0.08)
        a = math.pi / 2 + math.tau * i / 10
        gw.append((x + math.cos(a) * r, y + math.sin(a) * r, z + s * 0.622 + 0.004))
    obiekt('g', gw, [tuple(range(10))], mat('e4dcbc', 0.6))


def beczka_paliwa(x, y, kol='5a6a2e'):
    pret((x, y, 0.0), (x, y, 0.36), 0.12, mat(kol, 0.55, 0.4), 20)
    for z in (0.09, 0.27, 0.36):
        pret((x, y, z - 0.012), (x, y, z + 0.012), 0.128, mat('2e3320', 0.5, 0.4), 20)


def oz_namiot():
    obroc_nowe(sam_namiot, -52)
    mur_workow(-0.34, -0.74, 8, 4, 2)
    skrzynia_woj(0.62, -0.62, 0, 0.3, -18)
    beczka_paliwa(-0.76, -0.42)
    kepki_wokol(12, 0.95, 0.75, 21)


def sam_namiot():
    plotno = moro_mat('namiot', sk=2.6)
    dl, sz, wy = 0.62, 0.52, 0.5
    for dx in (0,):
        v = [(-dl, -sz, 0.0), (dl, -sz, 0.0), (dl, 0, wy), (-dl, 0, wy), (-dl, sz, 0.0), (dl, sz, 0.0)]
        obiekt('dach', v, [(0, 1, 2, 3), (3, 2, 5, 4)], plotno)
        obiekt('boki', v, [(0, 3, 4), (1, 5, 2)], mat('46532a', 0.9))
    obiekt('wejscie', [(dl + 0.004, -0.2, 0.0), (dl + 0.004, 0.2, 0.0), (dl + 0.004, 0.0, 0.34)], [(0, 1, 2)], mat('1c2012', 0.9))
    for a, b in (((-dl - 0.02, 0, wy + 0.01), (dl + 0.02, 0, wy + 0.01)),):
        pret(a, b, 0.016, mat('6a5432', 0.7))
    for sx in (-1, 1):
        for sy in (-1, 1):
            pret((sx * dl, 0, wy), (sx * (dl + 0.22), sy * (sz + 0.16), 0.02), 0.006, mat('cfc4a0', 0.8), 5)
            pret((sx * (dl + 0.22), sy * (sz + 0.16), 0.0), (sx * (dl + 0.22), sy * (sz + 0.16), 0.08), 0.014, mat('6a5432', 0.7), 6)


def oz_wartownia():
    drewno = mat_malowany('drewno', ['7a5a34', '8c6a40', '6a4c2c', '9a774a'], 5.0, 0.85)
    for sx in (-1, 1):
        for sy in (-1, 1):
            pret((sx * 0.34, sy * 0.3, 0), (sx * 0.24, sy * 0.21, 0.86), 0.04, drewno, 8)
    for z in (0.22, 0.55):
        k = 0.34 - z * 0.115
        for sy in (-1, 1):
            pret((-k, sy * k * 0.88, z), (k, sy * k * 0.88, z + 0.22), 0.018, drewno, 6)
        for sx in (-1, 1):
            pret((sx * k, -k * 0.88, z + 0.22), (sx * k, k * 0.88, z), 0.018, drewno, 6)
    pud((0, 0, 0.88), (0.68, 0.6, 0.06), drewno)
    for sy in (-0.28, 0.28):
        pud((0, sy, 1.02), (0.68, 0.045, 0.2), moro_mat('burta', sk=3.4))
    for sx in (-0.32, 0.32):
        pud((sx, 0, 1.02), (0.045, 0.6, 0.2), moro_mat('burta', sk=3.4))
    for sx in (-1, 1):
        for sy in (-1, 1):
            pret((sx * 0.3, sy * 0.26, 1.1), (sx * 0.28, sy * 0.24, 1.53), 0.022, drewno, 6)
    v = [(-0.33, -0.28, 1.52), (0.33, -0.28, 1.52), (0.33, 0.28, 1.52), (-0.33, 0.28, 1.52), (0, 0, 1.74)]
    obiekt('daszek', v, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], mat('48522a', 0.85))
    ico(0.045, 2, mat('ffe27a', 0.4, 0.5, 0.9), (-0.22, -0.31, 1.12))
    ico(0.075, 2, mat('2c3320', 0.5, 0.4), (-0.22, -0.28, 1.12), (1, 0.6, 1))
    for i in range(9):
        pret((0.18, -0.34, i * 0.1), (0.4, -0.34, i * 0.1 + 0.0), 0.012, drewno, 5)
    for sx in (0.18, 0.4):
        pret((sx, -0.34, 0.0), (sx, -0.34, 0.9), 0.016, drewno, 6)
    mur_workow(-0.35, -0.56, -6, 3, 2)
    kepki_wokol(14, 0.75, 0.6, 22)


def oz_skladzik():
    skrzynia_woj(-0.28, 0.05, 0, 0.42, 12)
    skrzynia_woj(0.2, 0.14, 0, 0.38, -8)
    skrzynia_woj(-0.08, 0.1, 0.26, 0.34, 24)
    beczka_paliwa(0.52, -0.12)
    beczka_paliwa(0.38, -0.36, '7a3a22')
    mur_workow(-0.3, -0.42, 8, 4, 2)
    kepki_wokol(12, 0.8, 0.55, 23)


def oz_maszt():
    pret((0, 0, 0), (0, 0, 1.5), 0.026, mat('c9ced8', 0.3, 0.6, 0.0, 0.8))
    ico(0.045, 2, mat('d9a52c', 0.3, 0.5, 0.0, 0.8), (0, 0, 1.54))
    n = 14
    v, f = [], []
    for i in range(n + 1):
        u = i / n
        dy = math.sin(u * 7.0) * 0.05 * u
        v += [(0.02 + u * 0.62, dy, 1.46 - u * 0.04), (0.02 + u * 0.62, dy, 1.10 - u * 0.02)]
    for i in range(n):
        f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    obiekt('flaga', v, f, mat('4a6a24', 0.85))
    gw = []
    for i in range(10):
        r = 0.11 if i % 2 == 0 else 0.047
        a = math.pi / 2 + math.tau * i / 10
        gw.append((0.31 + math.cos(a) * r, -0.062, 1.275 + math.sin(a) * r))
    obiekt('gwiazda', gw, [tuple(range(10))], mat('f2e9c0', 0.6))
    for i in range(10):
        a = math.tau * i / 10
        worek(math.cos(a) * 0.3, math.sin(a) * 0.26, 0.05, math.degrees(a) + 90, mat_malowany('worek2', ['a8905e', 'b9a270', 'c6b07e', '96804f'], 5.0, 0.95), 0.9)
    kepki_wokol(12, 0.6, 0.45, 24)


def oz_ognisko():
    stonuj(model('Meshy_AI_Low_Poly_Campfire_20260804_texture.glb', 0.55, -0.2, -0.1), 1.1, 1.25, 0.85)
    skrzynia_woj(0.45, 0.15, 0, 0.3, 30)
    skrzynia_woj(0.35, -0.4, 0, 0.24, -20)
    kloda = mat_malowany('kloda', ['6a4a2a', '7c5a36', '5a3c22', '8a6840'], 6.0, 0.9)
    pret((-0.75, -0.2, 0.09), (-0.5, 0.35, 0.09), 0.09, kloda, 12)
    kepki_wokol(14, 0.85, 0.6, 25)


def jez(x, y, s=1.0, rz=20):
    stal = mat_malowany('stal', ['4a4640', '5c564c', '38352f', '6a5a40'], 7.0, 0.6)
    obr = Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Rotation(math.radians(35.26), 4, 'X') @ Matrix.Rotation(math.radians(45), 4, 'Y')
    sr = Vector((x, y, 0.3 * s))
    for osi in ((1, 0, 0), (0, 1, 0), (0, 0, 1)):
        k = (obr @ Vector(osi)).normalized()
        o1 = k.orthogonal().normalized()
        o2 = k.cross(o1)
        for kier in (o1, o2):
            o = pud((0, 0, 0), (0.085 * s, 0.03 * s, 0.98 * s), stal, 0.006)
            o.data.transform(Matrix.Translation(sr + kier * 0.036 * s) @ k.to_track_quat('Z', 'Y').to_matrix().to_4x4())


def oz_przeszkoda_woj():
    jez(-0.04, 0.1, 1.08, 74)
    mur_workow(0.03, -0.24, 3, 3, 2, 0.95)


def oz_plot_drut():
    """Odcinek ogrodzenia wzdluz osi Y (1.25 pola): slupki, trzy druty i zwoje."""
    drewno = mat_malowany('slup', ['6a4e30', '7a5c3a', '5a4026', '876a46'], 6.0, 0.9)
    drut = mat('5a5e66', 0.4, 0.5, 0.0, 0.8)
    for y in (-0.62, 0.0, 0.62):
        pret((0, y, 0), (0, y, 0.42), 0.035, drewno, 8)
    for z in (0.17, 0.29, 0.39):
        pret((0, -0.64, z), (0, 0.64, z), 0.007, drut, 5)
    pp = None
    for i in range(260):
        u = i / 259
        a = u * math.tau * 11
        q = (0.075 * math.cos(a) + 0.085, -0.62 + u * 1.24, 0.095 + 0.075 * math.sin(a))
        if pp:
            pret(pp, q, 0.006, drut, 4)
        pp = q


def oz_plot_drewno():
    drewno = mat_malowany('plotz', ['a8743e', 'bc864c', '945f30', 'c89658'], 6.0, 0.85)
    for y in (-0.62, 0.0, 0.62):
        pud((0, y, 0.21), (0.08, 0.08, 0.42), drewno)
        ico(0.055, 2, drewno, (0, y, 0.44), (1, 1, 0.7))
    for z in (0.16, 0.32):
        pud((0, 0, z), (0.045, 1.3, 0.065), drewno)


def oz_brama_zoo():
    drewno = mat_malowany('bz', ['9a6a38', 'ae7c46', '84582c', 'bc8a52'], 5.0, 0.85)
    for sx in (-0.62, 0.62):
        pud((sx, 0, 0.5), (0.2, 0.2, 1.0), drewno, 0.03)
        ico(0.15, 2, mat('f2b41e', 0.5, 0.5), (sx, 0, 1.1))
    pud((0, 0, 1.03), (1.56, 0.14, 0.34), mat('2f8a3e', 0.7), 0.05)
    pud((0, -0.005, 1.03), (1.46, 0.145, 0.27), mat('3aa24a', 0.7), 0.04)
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body = 'ZOO'
    cu.font = bpy.data.fonts.load('C:/Windows/Fonts/ariblk.ttf')
    cu.size = 0.28
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.extrude = 0.02
    o = bpy.data.objects.new('t', cu)
    bpy.context.scene.collection.objects.link(o)
    o.location = (0, -0.095, 1.03)
    o.rotation_euler = (math.radians(90), 0, 0)
    cu.materials.append(mat('fff2c4', 0.5, 0.3, 0.35))
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
    me.transform(o.matrix_world if o.matrix_world.translation.length else Matrix.Translation(o.location) @ Matrix.Rotation(math.radians(90), 4, 'X'))
    bpy.data.objects.remove(o)
    n = bpy.data.objects.new('tm', me)
    bpy.context.scene.collection.objects.link(n)
    # skrzydla bramy: jedno otwarte, wylamane
    for i in range(6):
        pret((-0.5 + i * 0.1, 0, 0.05), (-0.5 + i * 0.1, 0, 0.72), 0.016, mat('4a505c', 0.4, 0.5, 0.0, 0.7))
    for z in (0.14, 0.66):
        pret((-0.52, 0, z), (0.02, 0, z), 0.02, mat('4a505c', 0.4, 0.5, 0.0, 0.7))
    for i in range(6):
        a = 0.52 - i * 0.075
        pret((a, -0.05 - i * 0.085, 0.04), (a, -0.05 - i * 0.085, 0.68), 0.016, mat('4a505c', 0.4, 0.5, 0.0, 0.7))
    for z in (0.14, 0.62):
        pret((0.54, -0.03, z), (0.13, -0.5, z), 0.02, mat('4a505c', 0.4, 0.5, 0.0, 0.7))
    kepki_wokol(16, 0.95, 0.6, 31)


def oz_kiosk():
    pud((0, 0, 0.26), (0.74, 0.58, 0.52), mat('e8d8b0', 0.8), 0.03)
    pud((0, -0.31, 0.34), (0.66, 0.08, 0.05), mat('9a6a38', 0.7), 0.01)
    pud((0, -0.295, 0.46), (0.52, 0.02, 0.2), mat('2a3040', 0.4, 0.5), 0.008)
    for i in range(8):
        a0, a1 = math.tau * i / 8, math.tau * (i + 1) / 8
        v = [(0.62 * math.cos(a0), 0.52 * math.sin(a0), 0.62), (0.62 * math.cos(a1), 0.52 * math.sin(a1), 0.62), (0, 0, 0.98)]
        obiekt('s', v, [(0, 1, 2)], mat('e0442e' if i % 2 == 0 else 'fff2d8', 0.75))
    ico(0.07, 2, mat('f2b41e', 0.4, 0.5), (0, 0, 1.02))
    for i, kol in enumerate(('ff5a7a', '4ab8ff', 'ffd23a')):
        c = (0.52 + 0.12 * math.cos(i * 2.1), -0.2 + 0.1 * math.sin(i * 2.1), 0.82 + 0.1 * i)
        ico(0.1, 3, mat(kol, 0.3, 0.6), c, (1, 1, 1.2))
        pret((0.5, -0.2, 0.2), c, 0.004, mat('f4f4f4', 0.6), 4)
    kepki_wokol(14, 0.75, 0.55, 32)


def oz_klatka():
    obroc_nowe(sama_klatka, 28)
    siano = zdzblo_kepa(random.Random(5), 0.09, 0.01, ['e0b840', 'c89a2c', 'f0d060'], 30, 0.12)
    for i in range(7):
        postaw(siano, -0.45 + i * 0.11, -0.55 + 0.06 * (i % 2), 1.0, i)
    kepki_wokol(14, 0.8, 0.6, 33)


def sama_klatka():
    zel = mat('555d6c', 0.4, 0.5, 0.0, 0.75)
    drewno = mat_malowany('pod', ['8a5e32', '9c6e3e', '74502a', 'aa7c4a'], 5.0, 0.85)
    pud((0, 0, 0.06), (0.96, 0.7, 0.12), drewno, 0.02)
    czerw = mat('c0442a', 0.55, 0.4)
    for y in (-0.32, 0.32):
        pud((0, y, 0.76), (0.98, 0.09, 0.07), czerw, 0.02)
    for x in (-0.45, 0.45):
        pud((x, 0, 0.76), (0.09, 0.7, 0.07), czerw, 0.02)
    for i in range(7):
        pret((-0.33 + i * 0.11, -0.3, 0.76), (-0.33 + i * 0.11, 0.3, 0.76), 0.014, zel)
    for i in range(9):
        x = -0.43 + i * 0.1075
        if 3 <= i <= 5:
            pret((x, -0.31, 0.12), (x - 0.08, -0.42, 0.34), 0.014, zel)
        else:
            pret((x, -0.31, 0.12), (x, -0.31, 0.73), 0.016, zel)
        pret((x, 0.31, 0.12), (x, 0.31, 0.73), 0.016, zel)
    for y in (-0.155, 0.0, 0.155):
        pret((-0.45, y, 0.12), (-0.45, y, 0.73), 0.016, zel)
        pret((0.45, y, 0.12), (0.45, y, 0.73), 0.016, zel)
    for sx in (-0.36, 0.36):
        pret((sx, -0.38, 0.09), (sx, -0.34, 0.09), 0.1, mat('26282f', 0.8), 18)


def oz_palmy():
    o = model('Meshy_AI_Solitary_Palm_20261112_texture.glb', 0.85, -0.28, 0.1, 20)
    stonuj(o, 1.1, 1.45, 0.85)
    o = model('Meshy_AI_Solitary_Palm_20261112_texture.glb', 0.62, 0.36, -0.1, 140)
    stonuj(o, 1.1, 1.45, 0.85)
    stonuj(model(GLAZ, 0.42, 0.05, -0.46, 60), 0.35, 1.5, 0.9)
    kepki_wokol(16, 0.75, 0.55, 34)


def oz_tablica():
    stonuj(model('Meshy_AI_Woodland_Signpost_20251117_texture.glb', 0.72, -0.18, 0.05, -12), 1.1, 1.5, 0.85)
    for x, y, s, rz in ((0.42, -0.22, 0.3, 14), (0.3, 0.14, 0.26, -20), (0.4, -0.19, 0.24, 40)):
        skrzynia_zoo(x, y, 0.19 if rz == 40 else 0.0, s, rz)
    kepki_wokol(14, 0.75, 0.55, 35)


def skrzynia_zoo(x, y, z, s, rz):
    jas = mat_malowany('sk', ['c8995a', 'd8ac6c', 'b4854a', 'e0b87a'], 7.0, 0.85)
    ciem = mat('7a542c', 0.8)
    pud((x, y, z + s * 0.4), (s, s * 0.8, s * 0.8), jas, 0.014, rz)
    obr = Matrix.Rotation(math.radians(rz), 4, 'Z')
    for dz in (0.05, 0.75):
        pud((x, y, z + s * dz), (s * 1.04, s * 0.84, s * 0.09), ciem, 0.006, rz)
    for k in (-1, 1):
        q = obr @ Vector((k * s * 0.47, -s * 0.41, 0))
        pud((x + q.x, y + q.y, z + s * 0.4), (s * 0.1, s * 0.03, s * 0.78), ciem, 0.004, rz)


def oz_przeszkoda_zoo():
    skrzynia_zoo(-0.18, 0.04, 0.0, 0.42, 14)
    skrzynia_zoo(0.24, -0.1, 0.0, 0.34, -20)
    skrzynia_zoo(-0.06, 0.02, 0.33, 0.28, 34)
    siano = zdzblo_kepa(random.Random(9), 0.11, 0.012, ['e0b840', 'c89a2c', 'f0d060'], 34, 0.11)
    for x, y in ((-0.38, -0.2), (0.4, 0.1), (0.05, -0.32), (-0.02, 0.0)):
        postaw(siano, x, y, 1.0, x * 9, 0.57 if x == -0.02 else 0.0)


if 'ozdoby' in CO:
    ZESTAWY = {
        'laka': (('wiatrak', oz_wiatrak), ('las', oz_las), ('chata', oz_chata), ('drzewa', oz_drzewa), ('woz', oz_woz), ('glaz', oz_glaz)),
        'poligon': (('wartownia', oz_wartownia), ('ognisko', oz_ognisko), ('namiot', oz_namiot), ('maszt', oz_maszt), ('skladzik', oz_skladzik), ('przeszkoda', oz_przeszkoda_woj), ('plot', oz_plot_drut)),
        'zoo': (('brama', oz_brama_zoo), ('palmy', oz_palmy), ('kiosk', oz_kiosk), ('klatka', oz_klatka), ('tablica', oz_tablica), ('przeszkoda', oz_przeszkoda_zoo), ('plot', oz_plot_drewno)),
    }
    for nazwa, fn in ZESTAWY[MOTYW]:
        if len(sys.argv[sys.argv.index('--') + 1:]) < 4 or nazwa in sys.argv[-1].split(','):
            render_ozdoby(nazwa, fn)
print('KONIEC')
