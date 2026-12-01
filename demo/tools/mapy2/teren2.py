# Czesci terenu dla map w nowym stylu, sterowane specyfikacja z spec.py.
# blender -b --factory-startup -Y --python teren2.py -- <wyj> <motyw> <co: tlo,droga,kamienie,kepki,ozdoby,przeszkoda,plot> [nazwy ozdob]
import bpy, bmesh, sys, os, math, random, glob
from mathutils import Vector, Matrix, noise

KAT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, KAT)
_ARG = sys.argv[sys.argv.index('--') + 1:]
_WYJ, _MOTYW, _CO = _ARG[:3]
_ONLY = _ARG[3].split(',') if len(_ARG) > 3 else None
# helpery z pierwszej wersji (bez renderowania): teren.py liczy CO z argumentow
sys.argv = ['x', '--', _WYJ, 'laka', '-']
exec(compile(open(os.path.join(KAT, 'teren.py'), encoding='utf-8').read(), 'teren', 'exec'), globals())
import importlib
import spec as SPECMOD
SP = SPECMOD.SPEC[_MOTYW]
MOTYW = _MOTYW
WYJ = os.path.abspath(_WYJ)
os.makedirs(WYJ, exist_ok=True)
CO = _CO.split(',')
for f in glob.glob(os.path.join(KAT, '..', 'quat', '*.fbx')):
    PLIKI[os.path.basename(f).lower()] = os.path.abspath(f)
FOTO = None


def szukaj(fragment):
    f = fragment.lower()
    for k in PLIKI:
        if f in k:
            return PLIKI[k]
    raise KeyError(fragment)


def model2(fragment, szer, x=0.0, y=0.0, obrot=0.0, z=0.0, wys=None):
    objs = scena.wczytaj(szukaj(fragment))
    scena.ustaw(objs, szer, x, y, z, obrot, wys)
    return objs


def hexadd(h, k):
    return ''.join('%02x' % max(0, min(255, int(int(h[i:i + 2], 16) * k))) for i in (0, 2, 4))


# swiatlo i niebo motywu
_nowa0 = scena.nowa


def _nowa(samples=48):
    sc = _nowa0(samples)
    sw = SP.get('swiat')
    if sw:
        bg = sc.world.node_tree.nodes['Background']
        bg.inputs['Color'].default_value = (*sw['tlo'], 1)
        for o in bpy.data.objects:
            if o.type == 'LIGHT' and o.name.startswith('klucz'):
                o.data.color = sw['klucz']
    return sc


scena.nowa = _nowa


def hsv_zmiana(objs, hue=0.0, sat=1.0, val=1.0, rough=None):
    """Przesuniecie barw tekstur modelu (hue 0..1 wokol 0.5 = bez zmian)."""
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
            h.inputs['Hue'].default_value = 0.5 + hue
            h.inputs['Saturation'].default_value = sat
            h.inputs['Value'].default_value = val
            t.links.new(zr, h.inputs['Color'])
            t.links.new(h.outputs[0], b.inputs['Base Color'])
            for naz, w in (('Metallic', 0.0), ('Roughness', rough)):
                if w is not None:
                    for l in list(b.inputs[naz].links):
                        t.links.remove(l)
                    b.inputs[naz].default_value = w


def swieci(objs, kol, sila=1.0):
    """Model swieci wlasnymi kolorami tekstury (jasne miejsca) w barwie kol."""
    for o in objs:
        for m in o.data.materials:
            if not m or not m.use_nodes:
                continue
            t = m.node_tree
            b = next((n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if b and b.inputs['Base Color'].is_linked:
                t.links.new(b.inputs['Base Color'].links[0].from_socket, b.inputs['Emission Color'])
                b.inputs['Emission Strength'].default_value = sila


# ====================================================================== materialy wzorow
def mat_wzor(nazwa, s, kolory=None, rough=0.9):
    wz = s['wzor']
    kolory = kolory or s['kolory']
    if wz == 'plamy':
        return mat_malowany(nazwa, kolory, s.get('skala', 1.0), rough, okresowy=True, plamki=s.get('plamki'), mech=s.get('mech'))
    m = bpy.data.materials.new(nazwa)
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = 0.2

    def n(typ, **kw):
        w = t.nodes.new(typ)
        for k_, v_ in kw.items():
            setattr(w, k_, v_)
        return w

    def op(rodz, a, c=None):
        w = n('ShaderNodeMath', operation=rodz)
        for i, v in enumerate((a, c)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                w.inputs[i].default_value = v
            else:
                t.links.new(v, w.inputs[i])
        return w.outputs[0]

    def zakres(wej, a, c):
        r = n('ShaderNodeMapRange')
        r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = a, c
        t.links.new(wej, r.inputs['Value'])
        return r.outputs[0]

    def mix(f, a, c):
        w = n('ShaderNodeMix', data_type='RGBA')
        if isinstance(f, (int, float)):
            w.inputs[0].default_value = f
        else:
            t.links.new(f, w.inputs[0])
        for idx, v in ((6, a), (7, c)):
            if isinstance(v, str):
                w.inputs[idx].default_value = (*lin(v), 1)
            else:
                t.links.new(v, w.inputs[idx])
        return w.outputs[2]

    pos = n('ShaderNodeNewGeometry').outputs['Position']
    sep = n('ShaderNodeSeparateXYZ')
    t.links.new(pos, sep.inputs[0])
    nu, nv = s.get('nu', 6), s.get('nv', 6)
    u = op('MULTIPLY', sep.outputs['X'], nu / TX)
    v = op('MULTIPLY', sep.outputs['Y'], nv / TY)
    rzad = op('FLOOR', v)
    if wz == 'cegla':
        u = op('ADD', u, op('MULTIPLY', op('WRAP', rzad, 0.0) if False else op('SUBTRACT', rzad, op('MULTIPLY', op('FLOOR', op('MULTIPLY', rzad, 0.5)), 2.0)), 0.5))
    kol = op('FLOOR', u)
    fu = op('FRACT', u)
    fv = op('FRACT', v)
    kol_w = n('ShaderNodeMath', operation='WRAP')
    t.links.new(kol, kol_w.inputs[0])
    kol_w.inputs[1].default_value = 0.0
    kol_w.inputs[2].default_value = float(nu)
    rz_w = n('ShaderNodeMath', operation='WRAP')
    t.links.new(rzad, rz_w.inputs[0])
    rz_w.inputs[1].default_value = 0.0
    rz_w.inputs[2].default_value = float(nv)
    idc = op('ADD', kol_w.outputs[0], op('MULTIPLY', rz_w.outputs[0], float(nu)))
    los = op('FRACT', op('MULTIPLY', op('SINE', op('ADD', op('MULTIPLY', idc, 12.9898), 7.3)), 43758.5453))
    d = op('MINIMUM', op('MINIMUM', fu, op('SUBTRACT', 1.0, fu)), op('MINIMUM', fv, op('SUBTRACT', 1.0, fv)))
    szp = s.get('szpara', 0.03)
    if wz == 'gingham':
        su = zakres(fu, 0.5, 0.52)
        sv = zakres(fv, 0.5, 0.52)
        su = op('SUBTRACT', 1.0, su)
        sv = op('SUBTRACT', 1.0, sv)
        kol_c = mix(op('MULTIPLY', op('ADD', su, sv), 0.5), kolory[0], kolory[2])
        kol_c = mix(op('MULTIPLY', op('MULTIPLY', su, sv), 1.0), kol_c, kolory[3])
    elif wz == 'paski':
        par = op('SUBTRACT', rz_w.outputs[0], op('MULTIPLY', op('FLOOR', op('MULTIPLY', rz_w.outputs[0], 0.5)), 2.0))
        kol_c = mix(par, kolory[0], kolory[1])
        kol_c = mix(op('MULTIPLY', los, 0.35), kol_c, kolory[2])
    else:
        r = n('ShaderNodeValToRGB')
        r.color_ramp.interpolation = 'CONSTANT'
        els = r.color_ramp.elements
        while len(els) < len(kolory):
            els.new(0.5)
        for i, (el, c) in enumerate(zip(els, kolory)):
            el.position = i / len(kolory)
            el.color = (*lin(c), 1)
        t.links.new(los, r.inputs[0])
        kol_c = r.outputs[0]
    # miekka zmiennosc jasnosci (okresowy szum 4D)
    r1, r2 = TX / math.tau, TY / math.tau
    uu = op('MULTIPLY', sep.outputs['X'], math.tau / TX)
    vv = op('MULTIPLY', sep.outputs['Y'], math.tau / TY)
    com = n('ShaderNodeCombineXYZ')
    t.links.new(op('MULTIPLY', op('COSINE', uu), r1), com.inputs['X'])
    t.links.new(op('MULTIPLY', op('SINE', uu), r1), com.inputs['Y'])
    t.links.new(op('MULTIPLY', op('COSINE', vv), r2), com.inputs['Z'])
    sz = n('ShaderNodeTexNoise', noise_dimensions='4D')
    sz.inputs['Scale'].default_value = 1.3
    sz.inputs['Detail'].default_value = 3.0
    t.links.new(com.outputs[0], sz.inputs['Vector'])
    t.links.new(op('MULTIPLY', op('SINE', vv), r2), sz.inputs['W'])
    ciemn = mix(op('MULTIPLY', zakres(sz.outputs['Fac'], 0.35, 0.65), 0.35), kol_c, '000000')
    fuga = op('SUBTRACT', 1.0, zakres(d, szp, szp * 1.7 + 0.005)) if szp > 0 else op('MULTIPLY', d, 0.0)
    if wz == 'pcb':
        # tory: cienkie linie wzdluz podzialu, tylko w czesci komorek, swieca
        kol_f = mix(fuga, ciemn, s['szpara_kol'])
        t.links.new(kol_f, b.inputs['Base Color'])
        aktywne = op('MULTIPLY', fuga, zakres(los, 0.42, 0.5))
        b.inputs['Emission Color'].default_value = (*lin(s['szpara_kol']), 1)
        t.links.new(op('MULTIPLY', aktywne, 1.6), b.inputs['Emission Strength'])
    else:
        kol_f = mix(fuga, ciemn, s['szpara_kol'])
        t.links.new(kol_f, b.inputs['Base Color'])
    bump = n('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.4
    bump.inputs['Distance'].default_value = 0.02
    t.links.new(op('MULTIPLY', op('SUBTRACT', 1.0, fuga), 1.0), bump.inputs['Height'])
    t.links.new(bump.outputs[0], b.inputs['Normal'])
    return m


# ====================================================================== budowniczowie posypek (zwracaja siatke)
def dane_siatki(o):
    me = o.data
    bpy.data.objects.remove(o)
    return me


def b_kamyk(kol=('8f897d', 'a39c8e', '7f7a72'), r=0.045):
    return lambda rnd: dane_siatki(ico(r * rnd.uniform(0.6, 1.2), 1, mat(rnd.choice(kol), 0.9), (0, 0, r * 0.3), (1.3, 1, 0.55), szum_=0.25, ziarno=rnd.randrange(50)))


def b_lump(kol='f4f8ff', r=0.06):
    return lambda rnd: dane_siatki(ico(r * rnd.uniform(0.6, 1.3), 2, mat(kol, 0.95, 0.1), (0, 0, r * 0.25), (1.35, 1.0, 0.5), szum_=0.15, ziarno=rnd.randrange(50)))


def zlep(listaobj, mats):
    """Laczy kilka obiektow w jedna siatke."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in listaobj:
        o.select_set(True)
    bpy.context.view_layer.objects.active = listaobj[0]
    bpy.ops.object.join()
    return dane_siatki(bpy.context.view_layer.objects.active)


def b_slomka(rnd):
    obj = []
    for _ in range(7):
        a = rnd.uniform(0, math.tau)
        obj.append(pud((rnd.uniform(-0.04, 0.04), rnd.uniform(-0.04, 0.04), 0.012), (0.12 * rnd.uniform(0.6, 1.2), 0.012, 0.008), mat('d9b868', 0.8), 0.0, math.degrees(a)))
    return zlep(obj, None)


def b_okruch(kol='e8d6b0'):
    return lambda rnd: dane_siatki(ico(0.016 * rnd.uniform(0.6, 1.4), 1, mat(kol, 0.9), (0, 0, 0.008), (1.2, 1, 0.6), szum_=0.2, ziarno=rnd.randrange(30)))


def b_listek(kols, w=0.05):
    def f(rnd):
        k = rnd.choice(kols)
        o = obiekt('l', [(0, -w, 0.01), (w * 0.45, -w * 0.35, 0.012), (w * 0.4, w * 0.35, 0.012), (0, w, 0.01), (-w * 0.4, w * 0.35, 0.012), (-w * 0.45, -w * 0.35, 0.012)], [(0, 1, 2, 3, 4, 5)], mat(k, 0.8))
        o.rotation_euler = (rnd.uniform(-0.2, 0.2), rnd.uniform(-0.2, 0.2), 0)
        return dane_siatki(o)
    return f


def b_konfetti(rnd):
    obj = []
    for _ in range(9):
        obj.append(pud((rnd.uniform(-0.07, 0.07), rnd.uniform(-0.07, 0.07), 0.004 + rnd.uniform(0, 0.01)), (0.022, 0.012, 0.004), mat(rnd.choice(['ff5a7a', '4ab8ff', 'ffd23a', '7affb0', 'ffffff']), 0.5, 0.4, 0.5), 0.0, rnd.uniform(0, 180)))
    return zlep(obj, None)


def b_gwiazdka(rnd):
    return dane_siatki(ico(0.012 * rnd.uniform(0.7, 1.4), 1, mat('fff2a0', 0.4, 0.5, 4.0), (0, 0, 0.03)))


def b_krater(rnd):
    obj = [ico(0.2 * rnd.uniform(0.7, 1.2), 2, mat('52281c', 0.95), (0, 0, 0.004), (1.0, 1.0, 0.04))]
    for i in range(14):
        a = math.tau * i / 14
        obj.append(ico(0.03 * rnd.uniform(0.7, 1.3), 1, mat('b07a58', 0.9), (math.cos(a) * 0.2, math.sin(a) * 0.2, 0.012), (1.2, 1, 0.55), szum_=0.2, ziarno=i))
    return zlep(obj, None)


def b_krysztalek(kol='7af4ff', emit=1.2):
    def f(rnd):
        obj = []
        for i in range(3):
            a = rnd.uniform(0, math.tau)
            p0 = (math.cos(a) * 0.015 * i, math.sin(a) * 0.015 * i, 0)
            h = 0.09 * rnd.uniform(0.6, 1.3)
            o = ico(0.025, 1, mat(kol, 0.2, 0.6, emit), (p0[0], p0[1], h * 0.5), (0.6, 0.6, 2.2 * h / 0.05))
            o.rotation_euler = (rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), 0)
            obj.append(o)
        return zlep(obj, None)
    return f


def b_nit(emit=None):
    def f(rnd):
        return dane_siatki(ico(0.012, 1, mat('c0c8d4' if not emit else emit, 0.4, 0.6, 3.0 if emit else 0.0, 0.0 if emit else 0.7), (0, 0, 0.006), (1, 1, 0.5)))
    return f


def b_pekniecie(kol='24282e', emit=0.0):
    def f(rnd):
        obj = []
        x, y = -0.13, 0.0
        for i in range(6):
            nx, ny = x + 0.05, y + rnd.uniform(-0.03, 0.03)
            a = math.degrees(math.atan2(ny - y, nx - x))
            obj.append(pud(((x + nx) / 2, (y + ny) / 2, 0.003), (0.06, 0.007, 0.004), mat(kol, 0.9, 0.1, emit), 0.0, a))
            x, y = nx, ny
        return zlep(obj, None)
    return f


def b_chip(rnd):
    obj = [pud((0, 0, 0.018), (0.07 * rnd.uniform(0.8, 1.4), 0.07 * rnd.uniform(0.8, 1.2), 0.03), mat('0c1018', 0.4, 0.5), 0.004)]
    for i in range(4):
        obj.append(pud((-0.03 + i * 0.02, 0.043, 0.01), (0.008, 0.014, 0.006), mat('b8c0cc', 0.3, 0.6, 0.0, 0.8), 0.0))
        obj.append(pud((-0.03 + i * 0.02, -0.043, 0.01), (0.008, 0.014, 0.006), mat('b8c0cc', 0.3, 0.6, 0.0, 0.8), 0.0))
    obj.append(ico(0.007, 1, mat('6fe8ff', 0.3, 0.5, 4.0), (0.02, 0.0, 0.036)))
    return zlep(obj, None)


def b_ziolo(rnd):
    obj = []
    for i in range(5):
        a = rnd.uniform(0, math.tau)
        w = 0.035
        v = [(0, -w, 0.01), (w * 0.5, 0, 0.03), (0, w, 0.01), (-w * 0.5, 0, 0.03)]
        o = obiekt('l', v, [(0, 1, 2, 3)], mat(rnd.choice(['3f8a2c', '58a83a', '2f7020']), 0.7))
        o.location = (math.cos(a) * 0.03, math.sin(a) * 0.03, 0)
        o.rotation_euler = (0, 0, a)
        obj.append(o)
    return zlep(obj, None)


def b_galazka(rnd):
    return dane_siatki(pud((0, 0, 0.01), (0.12 * rnd.uniform(0.6, 1.2), 0.008, 0.008), mat('5a4030', 0.9), 0.002, rnd.uniform(0, 180)))


def b_lodek(rnd):
    obj = []
    for i in range(3):
        h = 0.08 * rnd.uniform(0.6, 1.2)
        o = ico(0.02, 1, mat('c8ecff', 0.12, 0.7, 0.25), (0.02 * i - 0.02, 0.01 * i, h * 0.5), (0.7, 0.7, 2.4 * h / 0.04))
        o.rotation_euler = (rnd.uniform(-0.25, 0.25), rnd.uniform(-0.25, 0.25), 0)
        obj.append(o)
    return zlep(obj, None)


def b_grzybek(emit=None, kol='d8321c'):
    def f(rnd):
        obj = [pret((0, 0, 0), (0, 0, 0.045), 0.011, mat('f0e6c8', 0.7), 8)]
        obj.append(ico(0.03, 2, mat(kol if not emit else emit, 0.45, 0.4, 2.2 if emit else 0.0), (0, 0, 0.05), (1.1, 1.1, 0.7)))
        if not emit:
            for i in range(3):
                a = rnd.uniform(0, math.tau)
                obj.append(ico(0.006, 1, mat('fff4d8', 0.6), (math.cos(a) * 0.017, math.sin(a) * 0.017, 0.063), (1, 1, 0.5)))
        return zlep(obj, None)
    return f


def b_trzcina(rnd):
    obj = []
    for i in range(5):
        a, r = rnd.uniform(0, math.tau), rnd.uniform(0, 0.05)
        h = 0.2 * rnd.uniform(0.7, 1.3)
        x, y = math.cos(a) * r, math.sin(a) * r
        obj.append(pret((x, y, 0), (x + 0.02 * rnd.uniform(-1, 1), y, h), 0.004, mat('6a7a3a', 0.8), 5))
        if i % 2 == 0:
            obj.append(ico(0.012, 1, mat('5a3a22', 0.8), (x, y, h), (1, 1, 3.0)))
    return zlep(obj, None)


def b_kaluza(rnd):
    return dane_siatki(ico(0.16 * rnd.uniform(0.6, 1.2), 2, mat('0a1a20', 0.06, 0.9), (0, 0, 0.003), (1.5, 1.0, 0.02), szum_=0.1, ziarno=rnd.randrange(40)))


def b_swietlik(rnd):
    return dane_siatki(ico(0.008, 1, mat('b0ff80', 0.4, 0.5, 6.0), (0, 0, 0.05 + rnd.random() * 0.1)))


def b_korzen(rnd):
    pts = [(-0.15, 0, 0.0), (-0.07, 0.03, 0.045), (0.0, 0.0, 0.05), (0.08, -0.03, 0.03), (0.15, 0, 0.0)]
    return dane_siatki(tube_z_pkt(pts, 0.022, mat('4a3622', 0.9)))


def tube_z_pkt(pts, r, m):
    obj = [pret(a, b, r, m, 6) for a, b in zip(pts, pts[1:])]
    return zlep(obj, None) if False else _merge(obj)


def _merge(obj):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obj:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obj[0]
    bpy.ops.object.join()
    return bpy.context.view_layer.objects.active


def b_trawa(kol, h=0.075, ile=9):
    return lambda rnd: zdzblo_kepa(rnd, h * rnd.uniform(0.9, 1.1), 0.013, kol, ile, 0.055)


def b_paproc(rnd):
    return zdzblo_kepa(rnd, 0.12, 0.022, ['2e6a28', '3a8030', '48963a'], 7, 0.04)


def b_kwiat(kols, lawenda=False):
    def f(rnd):
        obj = []
        for _ in range(3):
            x, y = rnd.uniform(-0.05, 0.05), rnd.uniform(-0.05, 0.05)
            h = 0.09 + rnd.random() * 0.05
            obj.append(pret((x, y, 0), (x, y, h), 0.004, mat('3f8a2c', 0.8), 5))
            k = rnd.choice(kols)
            if lawenda:
                for j in range(5):
                    obj.append(ico(0.011, 1, mat(k, 0.6), (x, y, h - j * 0.012), (1, 1, 1.2)))
            else:
                for j in range(5):
                    a = math.tau * j / 5
                    obj.append(ico(0.014, 1, mat(k, 0.6), (x + math.cos(a) * 0.018, y + math.sin(a) * 0.018, h), (1, 1, 0.5)))
                obj.append(ico(0.009, 1, mat('ffc21a', 0.5), (x, y, h + 0.004)))
        return zlep(obj, None)
    return f


def b_kosc(rnd):
    obj = [pret((-0.05, 0, 0.012), (0.05, 0, 0.012), 0.008, mat('e0d8c4', 0.7), 6), ico(0.014, 1, mat('e0d8c4', 0.7), (-0.055, 0.006, 0.012)), ico(0.014, 1, mat('e0d8c4', 0.7), (-0.055, -0.006, 0.012)),
           ico(0.014, 1, mat('e0d8c4', 0.7), (0.055, 0.006, 0.012)), ico(0.014, 1, mat('e0d8c4', 0.7), (0.055, -0.006, 0.012))]
    o = _merge(obj)
    o.rotation_euler = (0, 0, rnd.uniform(0, 3))
    return dane_siatki(o)


def b_bryla(rnd):
    return dane_siatki(ico(0.04 * rnd.uniform(0.6, 1.2), 1, mat('3a2814', 0.95), (0, 0, 0.012), (1.3, 1, 0.5), szum_=0.3, ziarno=rnd.randrange(40)))


DETAL = {   # nazwa: (budowniczy, ile na kafel, skala min, max, z)
    'trawa': lambda: (b_trawa(hexadd_lista(SP['tlo']['kolory'], 1.35)), 760, 0.55, 1.15),
    'sucha_trawa': lambda: (b_trawa(['6a6a50', '7a7a5c', '5a5a44'], 0.07, 7), 520, 0.55, 1.15),
    'trawa_las': lambda: (b_trawa(['2c5a28', '38702e', '244c22'], 0.08, 9), 700, 0.55, 1.15),
    'paproc': lambda: (b_paproc, 70, 0.7, 1.3),
    'kwiat': lambda: (b_kwiat(['fff6d8', 'ffd23a', 'ff9ac0']), 34, 0.9, 1.2),
    'kwiat_lawenda': lambda: (b_kwiat(['9a7af0', 'b08cff'], True), 26, 0.9, 1.2),
    'kamyk': lambda: (b_kamyk(), 28, 0.8, 1.3),
    'kamyk_ciemny': lambda: (b_kamyk(('3a2218', '4a2c20', '2c1a12')), 70, 0.7, 1.3),
    'kamyk_jasny': lambda: (b_kamyk(('c8d2e0', 'd8e2ee', 'b8c4d4')), 40, 0.7, 1.3),
    'kosc': lambda: (b_kosc, 10, 0.9, 1.2),
    'krater': lambda: (b_krater, 9, 0.9, 1.6),
    'krysztalek': lambda: (b_krysztalek('7af4ff', 0.9), 10, 0.8, 1.4),
    'nit': lambda: (b_nit(), 60, 1, 1.4),
    'nit_cyan': lambda: (b_nit('6fe8ff'), 50, 1, 1.4),
    'pekniecie': lambda: (b_pekniecie(), 14, 0.8, 1.4),
    'pekniecie_lawa': lambda: (b_pekniecie('ff7a1a', 4.0), 14, 0.8, 1.4),
    'chwast': lambda: (b_trawa(['4a7a2c', '5a8a34', '3a6a24'], 0.07, 6), 90, 0.6, 1.1),
    'okruch_ciemny': lambda: (b_kamyk(('2a2e3a', '343a48', '1e222c'), 0.03), 90, 0.7, 1.2),
    'chip': lambda: (b_chip, 22, 0.9, 1.5),
    'gwiazdka': lambda: (b_gwiazdka, 140, 1, 1.5),
    'konfetti': lambda: (b_konfetti, 90, 0.8, 1.2),
    'slomka': lambda: (b_slomka, 120, 0.8, 1.2),
    'bryla_ziemi': lambda: (b_bryla, 50, 0.8, 1.3),
    'listek_pom': lambda: (b_listek(['d8761a', 'c05a14', 'e89a28']), 40, 0.8, 1.2),
    'okruch': lambda: (b_okruch(), 160, 0.8, 1.2),
    'ziolo': lambda: (b_ziolo, 36, 0.8, 1.2),
    'sniezka': lambda: (b_lump(), 160, 0.6, 1.4),
    'lodek': lambda: (b_lodek, 16, 0.8, 1.3),
    'galazka': lambda: (b_galazka, 26, 0.8, 1.2),
    'listek_las': lambda: (b_listek(['6a4a20', '8a5a1c', '4a6a24', '5a3a18']), 90, 0.7, 1.3),
    'grzybek': lambda: (b_grzybek(), 12, 0.8, 1.3),
    'trzcina': lambda: (b_trzcina, 50, 0.8, 1.3),
    'kaluza': lambda: (b_kaluza, 13, 0.8, 1.5),
    'grzybek_swiec': lambda: (b_grzybek('8dff6a'), 22, 0.8, 1.3),
    'swietlik': lambda: (b_swietlik, 36, 1, 1),
    'korzen': lambda: (b_korzen, 14, 0.8, 1.4),
}


def hexadd_lista(lst, k):
    return [hexadd(c, k) for c in lst]


def posyp(nazwy, rnd, wielokr=1.0):
    for nazwa in nazwy:
        bud, ile, smin, smax = DETAL[nazwa]()
        warianty = [bud(rnd) if callable(bud) else bud for _ in range(8)]
        warianty = [v if not callable(v) else v for v in warianty]
        for x, y in rozrzuc(rnd, int(ile * wielokr)):
            me, s, rz = rnd.choice(warianty), rnd.uniform(smin, smax), rnd.uniform(0, math.tau)
            for px, py in okresowo(x, y):
                postaw(me, px, py, s, rz)


# ====================================================================== tlo, droga
if 'tlo' in CO:
    scena.nowa(64)
    MAT.clear()
    rnd = random.Random(7)
    plaszczyzna(mat_wzor('tlo', SP['tlo']))
    posyp(SP['tlo'].get('detal', []), rnd)
    kamera_kafla(os.path.join(WYJ, 'tlo.png'))
    print('GOTOWE tlo', flush=True)

if 'droga' in CO:
    scena.nowa(64)
    MAT.clear()
    rnd = random.Random(11)
    plaszczyzna(mat_wzor('droga', SP['droga']))
    posyp(SP['droga'].get('detal', []), rnd, 0.9)
    kamera_kafla(os.path.join(WYJ, 'droga.png'))
    print('GOTOWE droga', flush=True)


# ====================================================================== krawezniki i kepki (sprite 192x192)
def sprite_kamien(i, rnd):
    k = SP['kamien']
    if k in ('kamien_ciemny', 'kamien_mech', 'kamien_bialy', 'kamien_snieg'):
        kol = {'kamien_ciemny': ['3e4252', '4a4e60', '343848'], 'kamien_mech': ['7a8070', '8a9078', '6a7260'], 'kamien_bialy': ['e8e2d0', 'f2ecda', 'dcd4be'], 'kamien_snieg': ['9aa6b8', '8a96a8', 'aab6c8']}[k]
        s = rnd.uniform(0.115, 0.145)
        mm = mat_malowany('kam%d' % i, [kol[2], kol[i % 3], kol[(i + 1) % 3], kol[0]], 4.0, 0.9, mech=('4a7a2a' if k == 'kamien_mech' else None))
        ico(s, 2, mm, (0, 0, s * 0.42), (rnd.uniform(1.0, 1.3), rnd.uniform(0.85, 1.1), rnd.uniform(0.62, 0.85)), szum_=0.34, ziarno=i * 5 + 1, bevel=s * 0.13, rz=rnd.uniform(0, 3.1))
        if k == 'kamien_snieg':
            ico(s * 0.9, 2, mat('f4f8ff', 0.95, 0.1), (0, 0, s * 0.62), (1.2, 0.95, 0.5), szum_=0.15, ziarno=i)
    elif k in ('kontrolka', 'kontrolka_cyan'):
        kol = '39d5e8' if k == 'kontrolka' else '6fe8ff'
        pret((0, 0, 0), (0, 0, 0.05), 0.085, mat('424a5a', 0.4, 0.5, 0.0, 0.7), 14)
        ico(0.065, 2, mat(kol, 0.2, 0.6, 5.0), (0, 0, 0.06), (1, 1, 0.8))
    elif k == 'nagrobek_maly':
        s = rnd.uniform(0.1, 0.13)
        pud((0, 0, s * 0.6), (s * 0.9, s * 0.35, s * 1.2), mat('4a5258', 0.9), 0.012, rnd.uniform(-15, 15), rnd.uniform(-8, 8))
        ico(s * 0.55, 2, mat('4a5258', 0.9), (0, 0, s * 1.2), (0.85, 0.35, 0.6))
        ico(s * 0.9, 2, mat('2a3a30', 0.95), (0, s * 0.3, s * 0.1), (1.4, 1.0, 0.3))
    elif k == 'zapora':
        pud((0, 0, 0.07), (0.22, 0.09, 0.14), mat('b8bcc0', 0.9), 0.012)
        pud((0, 0, 0.17), (0.17, 0.06, 0.06), mat('b8bcc0', 0.9), 0.01)
        for j in range(3):
            pud((-0.08 + j * 0.08, -0.046, 0.07), (0.034, 0.004, 0.1), mat('e8c020' if j % 2 == 0 else '202226', 0.7), 0.0, 0, 0, 0)
    elif k == 'zarowka':
        pret((0, 0, 0), (0, 0, 0.035), 0.035, mat('4a3a2a', 0.5, 0.5, 0.0, 0.6), 10)
        ico(0.06, 2, mat('ffe27a', 0.3, 0.5, 8.0), (0, 0, 0.09))
    elif k == 'dynia_mala':
        s = rnd.uniform(0.08, 0.11)
        kol = rnd.choice(['e8761a', 'd8620e', 'f08a26'])
        for j in range(7):
            a = math.tau * j / 7
            ico(s * 0.55, 2, mat(kol, 0.5, 0.3), (math.cos(a) * s * 0.42, math.sin(a) * s * 0.42, s * 0.5), (0.9, 0.9, 1.0))
        ico(s * 0.75, 2, mat(kol, 0.5, 0.3), (0, 0, s * 0.5), (1, 1, 0.85))
        pret((0, 0, s * 0.95), (0.01, 0, s * 1.3), 0.012, mat('4a6a24', 0.7), 6)
    elif k == 'groszek':
        for j in range(5):
            a = rnd.uniform(0, math.tau)
            ico(0.032, 2, mat('5aa83a', 0.4, 0.4), (math.cos(a) * rnd.uniform(0, 0.06), math.sin(a) * rnd.uniform(0, 0.06), 0.03))
    elif k == 'grzyb_swiecacy':
        h = rnd.uniform(0.05, 0.085)
        pret((0, 0, 0), (0.01, 0, h), 0.02, mat('d8d0c0', 0.7), 8)
        ico(0.07, 2, mat('8dff6a', 0.3, 0.4, 3.0), (0.01, 0, h + 0.02), (1.2, 1.2, 0.65))
        ico(0.02, 1, mat('c8ffb0', 0.4, 0.4, 4.0), (0.03, 0.02, h + 0.05))
    else:
        raise KeyError(k)


def sprite_kepka(i, rnd):
    k = SP['kepka']
    if k == 'krysztalki' or k == 'krysztalki_fiolet':
        kol = '7af4ff' if k == 'krysztalki' else 'b46aff'
        for j in range(4):
            a = rnd.uniform(0, math.tau)
            h = 0.12 * rnd.uniform(0.6, 1.4)
            o = ico(0.03, 1, mat(kol, 0.2, 0.6, 1.2), (math.cos(a) * 0.04, math.sin(a) * 0.04, h * 0.5), (0.6, 0.6, 2.6 * h / 0.06))
            o.rotation_euler = (rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), 0)
    elif k == 'sucha_trawa':
        postaw(zdzblo_kepa(rnd, 0.15, 0.015, ['6a6a50', '7a7a5c', '5a5a44', '8a8a6a'], 22, 0.07), 0, 0)
    elif k == 'chwast':
        postaw(zdzblo_kepa(rnd, 0.15, 0.016, ['4a7a2c', '5a8a34', '3a6a24'], 20, 0.06), 0, 0)
    elif k == 'konfetti_kepka':
        for j in range(30):
            pud((rnd.uniform(-0.1, 0.1), rnd.uniform(-0.1, 0.1), 0.006 + rnd.uniform(0, 0.02)), (0.03, 0.016, 0.005), mat(rnd.choice(['ff5a7a', '4ab8ff', 'ffd23a', '7affb0']), 0.5, 0.4, 0.4), 0.0, rnd.uniform(0, 180))
        if i % 3 == 0:
            for j, kol in enumerate(('ff5a7a', '4ab8ff', 'ffd23a')):
                pret((0.07, 0.02 * j, 0), (0.07, 0.02 * j, 0.22 + 0.04 * j), 0.003, mat('f4f4f4', 0.6), 4)
                ico(0.06, 2, mat(kol, 0.2, 0.6, 0.3), (0.07 + 0.03 * j - 0.03, 0.02 * j, 0.27 + 0.04 * j), (1, 1, 1.2))
    elif k == 'kukurydza':
        for j in range(4):
            x, y = rnd.uniform(-0.05, 0.05), rnd.uniform(-0.04, 0.04)
            h = 0.22 * rnd.uniform(0.8, 1.2)
            pret((x, y, 0), (x, y, h), 0.008, mat('b8a040', 0.8), 6)
            for q in range(4):
                a = rnd.uniform(0, math.tau)
                pret((x, y, h * (0.3 + q * 0.18)), (x + math.cos(a) * 0.08, y + math.sin(a) * 0.08, h * (0.4 + q * 0.18)), 0.007, mat('7a9a30', 0.8), 5)
            ico(0.014, 1, mat('f0c030', 0.5), (x + 0.012, y, h * 0.62), (0.7, 0.7, 1.8))
    elif k == 'chipy':
        for j in range(3):
            pud((rnd.uniform(-0.08, 0.08), rnd.uniform(-0.06, 0.06), 0.02), (0.07, 0.07, 0.04), mat('0c1018', 0.4, 0.5), 0.006, rnd.uniform(0, 90))
            ico(0.01, 1, mat('6fe8ff', 0.3, 0.5, 4.0), (rnd.uniform(-0.08, 0.08), rnd.uniform(-0.06, 0.06), 0.05))
    elif k == 'ziola':
        postaw(zdzblo_kepa(rnd, 0.14, 0.03, ['2f7a28', '3f9a34', '58b040'], 16, 0.06), 0, 0)
        for j in range(3):
            ico(0.02, 1, mat('e0452a', 0.5, 0.4), (rnd.uniform(-0.1, 0.1), rnd.uniform(-0.1, 0.1), 0.02))
    elif k == 'lod_kepka':
        for j in range(5):
            a = rnd.uniform(0, math.tau)
            h = 0.13 * rnd.uniform(0.5, 1.4)
            o = ico(0.03, 1, mat('c8ecff', 0.1, 0.7, 0.25), (math.cos(a) * 0.05, math.sin(a) * 0.05, h * 0.5), (0.6, 0.6, 2.7 * h / 0.06))
            o.rotation_euler = (rnd.uniform(-0.25, 0.25), rnd.uniform(-0.25, 0.25), 0)
        ico(0.1, 2, mat('f4f8ff', 0.95, 0.1), (0, 0, 0.02), (1.3, 1.0, 0.3))
    elif k == 'paprocie':
        postaw(zdzblo_kepa(rnd, 0.2, 0.034, ['2e6a28', '3a8030', '48963a'], 9, 0.05), 0, 0)
        if i % 3 == 0:
            for j in range(3):
                x, y = rnd.uniform(-0.09, 0.09), rnd.uniform(-0.07, 0.07)
                pret((x, y, 0), (x, y, 0.05), 0.009, mat('f0e6c8', 0.7), 8)
                ico(0.03, 2, mat('d8321c', 0.45, 0.4), (x, y, 0.055), (1.1, 1.1, 0.7))
    elif k == 'trzciny':
        for j in range(3):
            postaw(b_trzcina(rnd), rnd.uniform(-0.06, 0.06), rnd.uniform(-0.05, 0.05))
        if i % 2 == 0:
            ico(0.012, 1, mat('b0ff80', 0.4, 0.5, 6.0), (0.07, 0.02, 0.18))
    elif k == 'kwiaty_kepka':
        postaw(zdzblo_kepa(rnd, 0.15, 0.016, ['5a8a32', '6aa83e', '7ab848'], 18, 0.07), 0, 0)
        kols = ['fff6d8', 'ffd23a', 'ff9ac0', 'b08cff'] if i < 5 else ['9a7af0']
        for j in range(5):
            x, y = rnd.uniform(-0.08, 0.08), rnd.uniform(-0.06, 0.06)
            h = 0.1 + rnd.random() * 0.06
            pret((x, y, 0), (x, y, h), 0.004, mat('3f8a2c', 0.8), 5)
            for q in range(5):
                a = math.tau * q / 5
                ico(0.017, 1, mat(rnd.choice(kols), 0.6), (x + math.cos(a) * 0.02, y + math.sin(a) * 0.02, h), (1, 1, 0.5))
            ico(0.01, 1, mat('ffc21a', 0.5), (x, y, h + 0.004))
    else:
        raise KeyError(k)


def lapacz2():
    o = obiekt('cien', [(-4, -4, 0), (4, -4, 0), (4, 4, 0), (-4, 4, 0)], [(0, 1, 2, 3)], mat('808080'))
    o.is_shadow_catcher = True


if 'kamienie' in CO:
    for i in range(14):
        scena.nowa(40)
        MAT.clear()
        sprite_kamien(i, random.Random(100 + i))
        lapacz2()
        scena.kadr(os.path.join(WYJ, 'kamien_%02d.png' % i), 192, 192, 320)
    print('GOTOWE kamienie', flush=True)

if 'kepki' in CO:
    for i in range(10):
        scena.nowa(32)
        MAT.clear()
        sprite_kepka(i, random.Random(300 + i))
        lapacz2()
        scena.kadr(os.path.join(WYJ, 'kepka_%02d.png' % i), 192, 192, 320)
    print('GOTOWE kepki', flush=True)

exec(compile(open(os.path.join(KAT, 'teren2_oz.py'), encoding='utf-8').read(), 'teren2_oz', 'exec'), globals())
print('KONIEC')
