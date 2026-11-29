# Przepisy na postacie: każda frakcja to 4 wpisy (funkcja, wysokość, obrót); ostatni to boss.
H, B = 1.85, 3.25      # wysokość zwykłej postaci i bossa
HEAD_PARTS = ('head', 'eye', 'jaw', 'hat', 'helmet', 'hair', 'hood', 'mask', 'goggles', 'cap', 'beard', 'crown', 'glasses', 'ears', 'horn')


def F(fn, h=H, turn=-14):
    return (fn, h, turn)


def swap_head(name, pack, model, w, dz=-0.05, face=None, **kw):
    kw.setdefault('rot', 0)
    """Postać z inną głową."""
    def f():
        a = char(name, hide=HEAD_PARTS, **{k: v for k, v in kw.items() if k in ('tint', 'r', 'l', 'pose', 'frame')})
        z = a['head'].z + dz
        top = M(pack, model, a['head'].x, a['head'].y, z, w=w, r=kw.get('rot', 0))
        if face:
            face(z, top)
    return f


def alive(pack, model, hip=0.5, w=1.2, ey=0.62, es=0.12, eg=0.36, arm=True, col='4a3426', mouth_at=None, rot=0, extra=None, tint=None, angry=True, glow=None, legw=0.45):
    """Ożywiony przedmiot: model na nogach, z oczami i rękami. ey i mouth_at to ułamki wysokości modelu."""
    def f():
        legs(hip + 0.06, gap=w * legw, col=col)
        h = mdl(pack, model, z=hip, w=w, r=rot, tint=tint)
        if arm:
            arms(hip + h * 0.42, w * 0.42, col=col)
        if mouth_at is not None:
            mouth(hip + h * mouth_at, w=w * 0.46, h=min(0.2, h * 0.16))
        eyes(hip + h * ey, size=es, gap=eg, angry=angry, glow=glow)
        if extra:
            extra(hip, h, w)
    return f


def plain(name, **kw):
    return lambda: char(name, **kw)


def pumpkin_face(z, top):
    pass


def jack(z, top):
    y = front(0.0, z + top * 0.45, -0.55)
    for sx_ in (-1, 1):
        ball(sx_ * 0.2, front(sx_ * 0.2, z + top * 0.6, y) - 0.03, z + top * 0.6, 0.12, 'ffd23c', emit=1.7, squash=0.62)
        rod((sx_ * 0.37, y - 0.12, z + top * 0.82), (sx_ * 0.07, y - 0.14, z + top * 0.68), 0.032, '3a1c08')
    for i, dx in enumerate((-0.27, -0.135, 0.0, 0.135, 0.27)):
        zz = z + top * (0.31 if i % 2 else 0.4)
        ball(dx, front(dx, zz, y) - 0.03, zz, 0.085, 'ffd23c', emit=1.7, squash=0.7)


def screen(z, top):
    # świecący ekran z oczami na przodzie monitora
    y = front(0.0, z + top * 0.55, -0.4)
    box(0, y - 0.015, z + top * 0.3, 0.78, 0.04, top * 0.5, '10202a')
    eyes(z + top * 0.6, size=0.1, gap=0.34, glow='5dfce0', y=y - 0.05, brow='5dfce0')


def snow_arms(hip, h, w):
    for s in (-1, 1):
        rod((s * 0.3, 0, h * 0.55), (s * 0.85, -0.15, h * 0.7), 0.035, '5a3a22')
        rod((s * 0.65, -0.1, h * 0.64), (s * 0.78, -0.15, h * 0.87), 0.022, '5a3a22')


def spikes_front(hip, h, w):
    for s in (-1, -0.34, 0.34, 1):
        rod((s * w * 0.28, -w * 0.4, hip + h * 0.22), (s * w * 0.3, -w * 0.72, hip + h * 0.2), 0.07, 'c9ced6', r2=0.004)


def car(model, tint=None):
    def f():
        h = mdl('cit', model, z=0.0, w=1.9, r=0, tint=tint)
        y = front(0.0, h * 0.62, -0.5)
        eyes(h * 0.66, size=0.15, gap=0.5, y=y)
        mouth(h * 0.34, w=0.62, h=0.17, y=front(0.0, h * 0.34, y), teeth=6)
        for s in (-1, 1):
            rod((s * 0.45, front(s * 0.45, h * 0.3, y), h * 0.3), (s * 0.52, front(s * 0.45, h * 0.3, y) - 0.34, h * 0.28), 0.075, 'cfd4dc', r2=0.004)
    return f


def golem_blocks(core, shoulder, head, fist, glow_col):
    def f():
        for s in (-1, 1):
            M('blk', core, s * 0.34, 0, 0.0, w=0.5)
            M('blk', shoulder, s * 0.78, 0, 1.25, w=0.55)
            M('blk', core, s * 0.92, -0.1, 0.72, w=0.4)
            M('blk', fist, s * 0.98, -0.2, 0.2, w=0.56)
        M('blk', core, 0, 0, 0.5, w=1.1, sz=1.0)
        M('blk', head, 0, -0.05, 1.62, w=0.78)
        eyes(2.02, size=0.12, gap=0.36, glow=glow_col, y=-0.45, brow='201810')
        box(0, front(0.0, 1.0, -0.6) - 0.03, 0.85, 0.34, 0.05, 0.34, glow_col, emit=1.3)
    return f


def rock_golem(big=False):
    def f():
        for s in (-1, 1):
            ball(s * 0.34, 0, 0.3, 0.34, '77808c', jitter=0.18, seed=3 + s, sub=1)
            ball(s * 0.82, -0.05, 1.18, 0.34, '858f9c', jitter=0.2, seed=7 + s, sub=1)
            ball(s * 1.0, -0.18, 0.62, 0.38, '6c7480', jitter=0.2, seed=11 + s, sub=1)
        ball(0, 0, 1.02, 0.66, '8d97a6', jitter=0.16, seed=2, sub=1)
        ball(0, -0.1, 1.72, 0.4, '9aa3b1', jitter=0.12, seed=9, sub=1)
        eyes(1.76, size=0.1, gap=0.3, glow='b6ff5a')
        for i, (x, z, r) in enumerate([(-0.7, 1.52, .24), (0.72, 1.55, .27), (0.05, 2.1, .2)]):
            leaves(x, 0.05, z, r, seed=i)
    return f


def tree_creature(model, w, leg=0.55, eye_k=0.35, crown=False):
    """Pień z twarzą; korona z suchego drzewa albo liści."""
    def f():
        for s in (-1, 1):
            rod((s * 0.2, 0, leg + 0.15), (s * 0.5, -s * 0.2, 0.05), 0.2, '6b4128', r2=0.1)
            rod((s * 0.42, -s * 0.17, 0.12), (s * 0.82, -s * 0.2 - 0.2, 0.03), 0.1, '5a3620', r2=0.02)
            rod((s * 0.36, 0, leg + 0.78), (s * 0.95, -0.15, leg + 0.55), 0.14, '75492c', r2=0.08)
            rod((s * 0.95, -0.15, leg + 0.55), (s * 1.12, -0.25, leg + 0.12), 0.08, '6b4128', r2=0.03)
            rod((s * 0.95, -0.15, leg + 0.55), (s * 1.32, -0.2, leg + 0.42), 0.05, '6b4128', r2=0.015)
        cyl(0, 0, leg, 0.5, 1.3, '7d5030', r2=0.36, seg=9)
        eyes(leg + 0.88, size=0.12, gap=0.32, glow='ffcf3d', brow='2a1a0e')
        mouth(leg + 0.52, w=0.4, h=0.17, teeth=4)
        if crown:
            for i, (x, y, z, r) in enumerate([(-0.55, 0.1, 1.55, .48), (0.55, 0.1, 1.58, .5), (0.0, 0.2, 1.95, .62), (-0.2, -0.05, 1.45, .36), (0.24, 0.0, 1.46, .34)]):
                leaves(x, y, leg + z, r, seed=i, cols=('2f6b2c', '3c7d33', '2a5a28', '4a8a3a'))
        else:
            mdl('hal', model, z=leg + 1.2, w=w)
    return f


def forest_bush():
    def f():
        legs(0.55, gap=0.5, col='6b4128', rad=0.1, shoe='4a2c18')
        h = mdl('for', 'Bush_1_A_Color1', z=0.42, w=1.35)
        arms(0.42 + h * 0.4, 0.55, col='6b4128', rad=0.07)
        eyes(0.42 + h * 0.5, size=0.13, gap=0.4)
    return f


def mushroom(w, legh, cap='d9442f', spots=True):
    def f():
        legs(legh + 0.05, gap=0.36, col='e8d9b8', rad=0.11, shoe='b89a6a')
        cyl(0, 0, legh, 0.4, 0.85, 'f0e2c2', r2=0.3, seg=9)
        ball(0, 0, legh + 0.8, 0.82 * w, cap, squash=0.62, half=True, sub=3)
        cyl(0, 0, legh + 0.74, 0.8 * w, 0.09, 'caa878', seg=18)
        if spots:
            for a, el, r in [(222, .35, .13), (325, .4, .12), (205, .9, .11), (335, .95, .1), (265, 1.2, .15), (180, .35, .12), (0, .4, .11)]:
                ar = math.radians(a)
                R = 0.82 * w
                ball(R * math.cos(el) * math.cos(ar), R * math.cos(el) * math.sin(ar), legh + 0.8 + R * 0.62 * math.sin(el), r * w, 'fdf3d8', squash=0.5)
        arms(legh + 0.45, 0.34, col='e8d9b8', rad=0.08)
        eyes(legh + 1.08, size=0.14 * w, gap=0.42 * w)
        mouth(legh + 0.82, w=0.5 * w, h=0.16 * w, teeth=5)
    return f


def piece(model, tint=None, w=1.0, hip=0.42, ey=0.62, extra=None, glow='ff5a3d'):
    return alive('bgb', model, hip=hip, w=w, ey=ey, es=0.1, eg=0.3, col='33343c', tint=tint, extra=extra, glow=glow, legw=0.4)


def playing_card(model):
    def f():
        legs(0.55, gap=0.45, col='26262e')
        parts, lo, hi = load(path_of('bgb', model))
        d = hi - lo
        s = 1.7 / max(d.x, d.y)
        flat_card = d.z < min(d.x, d.y)
        long_y = d.y >= d.x
        c = (lo + hi) / 2
        mw = Matrix.Translation((0, 0, 1.35))
        if flat_card:
            mw = mw @ Matrix.Rotation(math.radians(90), 4, 'X')
            if not long_y:
                mw = mw @ Matrix.Rotation(math.radians(90), 4, 'Z')
        mw = mw @ Matrix.Diagonal((s, s, s, 1)) @ Matrix.Translation(-c)
        for me in parts:
            put(me, mw)
        arms(1.2, 0.55, col='26262e', hand='f4f1ea')
        eyes(1.72, size=0.12, gap=0.34)
        rod((0.88, -0.2, 0.9), (1.05, -0.3, 2.2), 0.035, '8a5a32')
        rod((1.05, -0.3, 2.2), (1.07, -0.3, 2.6), 0.09, 'cfd4dc', r2=0.004)
    return f


def chess(model, crown=False, w=0.95):
    def f():
        legs(0.46, gap=0.4, col='1c1d23', rad=0.08)
        h = mdl('bgb', model, z=0.4, w=w)
        arms(0.4 + h * 0.4, w * 0.34, col='1c1d23', hand='c9962a')
        eyes(0.4 + h * (0.7 if 'knight' not in model else 0.66), size=0.09, gap=0.24, glow='ff4030', brow='e8c25a')
    return f


def chest(model, w, hip, gold=False):
    def f():
        legs(hip + 0.1, gap=w * 0.5, col='5a3a22', rad=0.11)
        h = mdl('dun', model, z=hip, w=w)
        mouth(hip + h * 0.52, w=w * 0.72, h=h * 0.26, teeth=7)
        eyes(hip + h * 0.8, size=0.13 if not gold else 0.17, gap=w * 0.36, glow='ffd23c' if gold else None)
        y = front(0.0, hip + h * 0.42, -w * 0.35)
        rod((0.05, y, hip + h * 0.46), (0.18, y - 0.3, hip + h * 0.16), 0.09, 'd9486a', r2=0.055)
        if gold:
            for s in (-1, 1):
                M('res', 'Gold_Nugget_Large', s * w * 0.6, -0.3, 0.0, w=0.4)
        arms(hip + h * 0.35, w * 0.45, col='5a3a22', hand='c9962a')
    return f


def spaceman(name, r=None, l=None, fly=False, tint=None):
    def f():
        char(name, r=r, l=l, tint=tint)
        if fly:
            for o in bpy.context.scene.objects:
                pass
            for s in (-1, 1):
                flame(s * 0.22, 0.32, -0.35, k=0.7, outer='3ab8ff', inner='c8f4ff', glow=False)
    return f


def walker_big(pack, model, w, hip, ey, es=0.16, eg=0.55, col='4a4f57', glow='ff5a3d', rot=0, extra=None):
    return alive(pack, model, hip=hip, w=w, ey=ey, es=es, eg=eg, col=col, glow=glow, rot=rot, extra=extra, legw=0.55)


def drill_boss():
    def f():
        for s in (-1, 1):
            box(s * 0.78, 0, 0.0, 0.46, 1.9, 0.46, '2c2f36')
            for yy in (-0.65, 0, 0.65):
                cyl(s * 1.02, yy, 0.12, 0.18, 0.24, '8a8f99', seg=10)
        box(0, 0, 0.38, 1.35, 1.45, 0.75, 'e0a028')
        box(0, 0.2, 1.13, 1.0, 0.9, 0.72, 'c78a1c')
        box(0, -0.27, 1.32, 0.72, 0.06, 0.42, '14222c')
        eyes(1.55, size=0.11, gap=0.34, glow='ff5a3d', y=-0.34, brow='2c2f36')
        rod((0, -0.7, 0.72), (0, -1.95, 0.5), 0.55, 'b8bec8', r2=0.01, seg=10)
        for i, rr in enumerate((0.47, 0.35, 0.23)):
            torus(0, -0.95 - i * 0.26, 0.68 - i * 0.045, rr, 0.045, '6b717c', rx=math.pi / 2)
        cyl(0.36, 0.4, 1.85, 0.1, 0.5, '3b3b45', seg=8)
        light(0, -0.9, 1.4, 'ffd27a', 10)
    return f


def cauldron_walker():
    def f():
        legs(0.5, gap=0.55, col='2c2f36', rad=0.1)
        h = mdl('m5', 'Cauldron', z=0.42, w=1.35)
        cyl(0, 0, 0.42 + h * 0.86, 0.5, 0.06, '6dff6a', seg=20, emit=1.2)
        for x, z, r in [(-0.2, 0.18, .13), (0.18, 0.36, .09), (0.02, 0.6, .07)]:
            ball(x, 0, 0.42 + h + z, r, '8dff7a', emit=0.9)
        arms(0.42 + h * 0.45, 0.6, col='2c2f36')
        eyes(0.42 + h * 0.68, size=0.17, gap=0.48, glow='b8ff4a', brow='e8e2d0')
        mouth(0.42 + h * 0.36, w=0.62, h=0.2, teeth=6)
    return f


def witch_boss():
    def f():
        h = mdl('m5', 'Cauldron', z=0.0, w=2.0)
        cyl(0, 0, h * 0.84, 0.74, 0.06, '6dff6a', seg=20, emit=1.1)
        before = set(bpy.context.scene.objects)
        a = char('Witch', pose='Idle_A', tint='d9a8ff', r=('m5', 'Broom'))
        for o in newobjs(before):
            o.matrix_world = Matrix.Translation((0, 0, h * 0.62)) @ o.matrix_world
        for i in range(7):
            an = math.radians(200 + i * 23)
            ball(math.cos(an) * 1.12, math.sin(an) * 1.12, 0.3 + (i % 3) * 0.55, 0.09 + (i % 2) * 0.05, '8dff7a', emit=1.0)
    return f


def mirror():
    def f():
        legs(0.5, gap=0.4, col='5a4650')
        h = mdl('mx2', 'ornate_mirror', z=0.44, w=1.15)
        arms(0.44 + h * 0.45, 0.45, col='5a4650', hand='bfe8d8')
        eyes(0.44 + h * 0.62, size=0.1, gap=0.28, glow='8dffd0', brow='2c2028')
        mouth(0.44 + h * 0.38, w=0.34, h=0.13, teeth=4)
    return f


def manor_boss():
    def f():
        for s in (-1, 1):
            for yy in (-0.45, 0.45):
                rod((s * 0.65, yy, 0.85), (s * 1.25, yy * 1.3, 0.5), 0.1, '3b3846')
                rod((s * 1.25, yy * 1.3, 0.5), (s * 1.45, yy * 1.6, 0.02), 0.085, '2e2b38', r2=0.02)
        h = mdl('mx2', 'haunted_manor', z=0.6, w=2.1)
        eyes(0.6 + h * 0.4, size=0.18, gap=0.62, glow='8dff5a', brow='1f1d27')
        mouth(0.6 + h * 0.17, w=0.75, h=0.26, teeth=6)
    return f


def barrel_mimic():
    def f():
        legs(0.42, gap=0.42, col='5a3a22', rad=0.09)
        h = mdl('dun', 'barrel_large', z=0.35, w=0.95)
        mouth(0.35 + h * 0.42, w=0.55, h=0.24, teeth=5)
        eyes(0.35 + h * 0.72, size=0.12, gap=0.32)
        arms(0.35 + h * 0.4, 0.44, col='5a3a22')
    return f


def coin_creature():
    def f():
        legs(0.3, gap=0.4, col='8a6a1c', rad=0.08, shoe='6b4a10')
        h = mdl('dun', 'coin_stack_large', z=0.22, w=1.15)
        eyes(0.22 + h * 0.55, size=0.12, gap=0.3)
        arms(0.22 + h * 0.35, 0.45, col='8a6a1c', hand='ffd23c')
    return f


def snow_present():
    return alive('hol', 'present_A_red', hip=0.42, w=1.1, ey=0.52, es=0.12, eg=0.38, mouth_at=0.2, col='2f6b3a')


def gingerbread():
    def f():
        before = set(bpy.context.scene.objects)
        parts, lo, hi = load(path_of('hol', 'gingerbread_man'))
        d = hi - lo
        k = 1.7 / max(d.x, d.y)
        c = (lo + hi) / 2
        mw = Matrix.Translation((0, 0, 0.98)) @ Matrix.Rotation(math.radians(90), 4, 'X') @ Matrix.Diagonal((k, k, k, 1)) @ Matrix.Translation(-c)
        for me in parts:
            put(me, mw)
        lo2, hi2 = extent(newobjs(before))
        h = hi2[2] - lo2[2]
        eyes(lo2[2] + h * 0.78, size=0.095, gap=0.3)
        rod((0.78, -0.25, 0.4), (1.02, -0.3, 1.75), 0.075, 'e8352c')
        torus(0.9, -0.3, 1.8, 0.15, 0.07, 'fdf3e8', rx=math.pi / 2)
    return f


def dynamite():
    return alive('blk', 'dynamite', hip=0.42, w=0.95, ey=0.5, es=0.11, eg=0.32, mouth_at=0.2, col='33262a',
                 extra=lambda hip, h, w: (rod((0, 0, hip + h), (0.22, 0, hip + h + 0.35), 0.035, '3b3b45'), flame(0.22, 0, hip + h + 0.33, k=0.55, glow=False)))


def crate_walker():
    def f():
        legs(0.45, gap=0.5, col='6b4128', rad=0.1)
        M('blk', 'crate', 0, 0, 0.38, w=1.0)
        M('blk', 'crate', 0.08, 0, 1.33, w=0.68, r=18)
        arms(0.85, 0.5, col='6b4128')
        eyes(1.7, size=0.11, gap=0.3)
        mouth(0.72, w=0.5, h=0.18, teeth=5)
    return f


def torch_head(col):
    def f(z, top):
        pass
    return f


FRAKCJE = [
    # 1 Dyniogłowi
    [F(swap_head('Skeleton_Minion', 'hal', 'pumpkin_orange', 1.05, face=jack)),
     F(swap_head('Farmer_A', 'hal', 'pumpkin_yellow', 1.05, face=jack, r=('m6', 'pitchfork'))),
     F(alive('hal', 'scarecrow', hip=0.5, w=1.35, ey=0.8, es=0.09, eg=0.24, arm=False, glow='ffb020', col='6b4128'), 2.05),
     F(swap_head('Skeleton_Golem', 'hal', 'pumpkin_orange', 1.65, dz=-0.2, face=jack, r=('ske', 'Skeleton_Golem_Axe'), tint='c9a878'), B)],
    # 2 Ekranogłowi
    [F(swap_head('Protagonist_B', 'fur', 'monitor', 1.15, face=screen, tint='9aa8c8')),
     F(swap_head('Driver', 'fur', 'monitor', 1.15, face=screen)),
     F(swap_head('Robot_Two', 'fur', 'monitor', 1.15, face=screen, tint='b0b8c0')),
     F(walker_big('mx1', 'arcademachine_A', 1.35, 0.62, 0.66, es=0.15, eg=0.46, col='2c2f45', glow='5dfce0'), B)],
    # 3 Meblowy bunt
    [F(alive('fur', 'chair_A_wood', hip=0.4, w=0.95, ey=0.76, es=0.12, eg=0.3, mouth_at=None), H),
     F(alive('fur', 'lamp_standing', hip=0.45, w=0.9, ey=0.84, es=0.1, eg=0.26, col='3b3b45', glow='ffe27a'), 2.25),
     F(alive('fur', 'armchair_pillows', hip=0.38, w=1.45, ey=0.74, es=0.13, eg=0.42, mouth_at=0.34, col='5a3a22'), 1.7),
     F(walker_big('dun', 'bookcase_double_decoratedA', 1.8, 0.6, 0.72, es=0.17, eg=0.6, col='5a3a22', glow='ffb020',
                  extra=lambda hip, h, w: mouth(hip + h * 0.3, w=0.9, h=0.28, teeth=7)), B)],
    # 4 Wściekła kuchnia
    [F(alive('rst', 'food_burger', hip=0.45, w=1.3, ey=0.76, es=0.13, eg=0.36, mouth_at=0.34, col='7a4a1e'), 1.7),
     F(alive('rst', 'food_icecream_cone_strawberry', hip=0.42, w=0.75, ey=0.74, es=0.12, eg=0.28, col='a8702e', mouth_at=0.52), 2.15),
     F(alive('rst', 'pot_A_stew', hip=0.44, w=1.3, ey=0.55, es=0.13, eg=0.4, mouth_at=0.2, col='3b3b45'), 1.65),
     F(walker_big('rst', 'fridge_A_decorated', 1.35, 0.6, 0.76, es=0.15, eg=0.46, col='5c6470', glow='7ad8ff',
                  extra=lambda hip, h, w: mouth(hip + h * 0.5, w=0.82, h=0.3, teeth=7)), B)],
    # 5 Zimowa zemsta
    [F(alive('hol', 'snowman_A', hip=0.0, w=1.1, ey=0.74, es=0.075, eg=0.22, arm=False, col='dfe8f4', extra=snow_arms) if False else
       (lambda: (mdl('hol', 'snowman_A', h=2.0), snow_arms(0, 2.0, 1.1), eyes(1.55, size=0.085, gap=0.24))), H),
     F(snow_present(), 1.55),
     F(gingerbread(), 1.75),
     F(tree_creature('tree_pine_orange_medium', 1.9) if False else alive('hol', 'christmas_tree_decorated', hip=0.5, w=2.0, ey=0.42, es=0.15, eg=0.46, mouth_at=0.22, col='5a3a22', glow='ff4030'), B)],
    # 6 Gniew lasu
    [F(forest_bush(), 1.7), F(tree_creature('tree_dead_small', 1.1), 2.15), F(rock_golem(), 1.95), F(tree_creature('tree_dead_large', 2.2, leg=0.7, crown=True), 3.45)],
    # 7 Grzybnia
    [F(mushroom(1.0, 0.32), 1.65),
     F(plain('PlantWarrior', r=('m6', 'PlantWarrior_Spear'), l=('m6', 'PlantWarrior_Shield'))),
     F(alive('fur', 'cactus_medium_A', hip=0.4, w=0.95, ey=0.66, es=0.11, eg=0.28, col='2f6b3a', mouth_at=0.48), 1.95),
     F(mushroom(1.35, 0.55, cap='7a3fb8'), 3.2)],
    # 8 Klockowe giganty
    [F(golem_blocks('dirt', 'dirt_with_grass', 'grass', 'dirt', '9dff5a'), 1.8),
     F(dynamite(), 1.65), F(crate_walker(), 1.9),
     F(golem_blocks('stone_dark', 'stone_with_gold', 'stone', 'stone_with_copper', 'ff7a1c'), B)],
    # 9 Szachowa armia
    [F(chess('chess_black_pawn', w=0.9), 1.6), F(chess('chess_black_knight', w=0.95), 2.05), F(chess('chess_black_rook', w=1.0), 1.9), F(chess('chess_black_king', w=1.1), 3.35)],
    # 10 Gracze planszowi
    [F(piece('D6_A_red', w=1.0, ey=0.6, glow=None), 1.6),
     F(piece('meeple_blue', w=1.15, hip=0.3, ey=0.72, glow=None), 1.75),
     F(playing_card('card_joker_A'), 2.05),
     F(piece('D20_green', w=1.8, hip=0.6, ey=0.56, glow='fff04a'), 3.0)],
    # 11 Mimiki
    [F(chest('chest', 1.25, 0.42), 1.65), F(barrel_mimic(), 1.8), F(coin_creature(), 1.6), F(chest('chest_large_gold', 2.1, 0.6, gold=True), 2.9)],
    # 12 Nawiedzone rzeczy
    [F(alive('mx2', 'book_mimic', hip=0.45, w=1.25, ey=0.72, es=0.11, eg=0.34, col='3b2a4a', angry=True), 1.65),
     F(alive('mx2', 'ghost_tote', hip=0.4, w=1.15, ey=0.55, es=0.11, eg=0.32, col='6e6a7c', glow='8dffd0'), 1.75),
     F(mirror(), 2.1),
     F(manor_boss(), 3.35)],
    # 13 Drogowy gang
    [F(car('car_hatchback'), 1.35, -28), F(car('car_taxi'), 1.35, -28), F(car('car_police', tint='b8b8c8'), 1.45, -28),
     F(walker_big('hal', 'tractor', 2.2, 0.0, 0.52, es=0.17, eg=0.5, extra=spikes_front) if False else
       (lambda: (mdl('hal', 'tractor', w=2.6, r=0), eyes(1.25, size=0.19, gap=0.55), spikes_front(0.0, 1.6, 1.9))), 2.5, -28)],
    # 14 Koloniści z orbity
    [F(spaceman('SpaceRanger', r=('m4', 'SpaceRanger_Rifle'))),
     F(spaceman('SpaceRanger_FlightMode', r=('m4', 'SpaceRanger_Blade'), tint='ffb870'), 2.1),
     F(alive('spa', 'spacetruck', hip=0.3, w=1.7, ey=0.66, es=0.12, eg=0.4, arm=False, col='4a4f57', glow='5dfce0'), 1.55, -24),
     F(walker_big('spa', 'lander_A', 2.2, 0.75, 0.55, es=0.17, eg=0.55, col='8a8f99', glow='ff5a3d'), B)],
    # 15 Brygada kopaczy
    [F(plain('Engineer', r=('rpg', 'pickaxe'))),
     F(plain('Survivalist', r=('rpg', 'shovel')), 2.0),
     F(alive('mx1', 'toolcart', hip=0.4, w=1.2, ey=0.55, es=0.12, eg=0.36, col='3b3b45', glow='ffd23c'), 1.7),
     F(drill_boss(), 2.8, -30)],
    # 16 Chłopskie powstanie
    [F(plain('Farmer_A', r=('m6', 'pitchfork'))),
     F(plain('Farmer_B', r=('m6', 'carrot'))),
     F(plain('Hiker', r=('m4', 'axe'))),
     F(alive('hal', 'wagon_hay', hip=0.55, w=2.3, ey=0.42, es=0.19, eg=0.6, arm=False, col='6b4128', glow='ffb020'), 2.9, -26)],
    # 17 Sabat czarownic
    [F(plain('Witch', r=('m5', 'Broom'))),
     F(plain('Lorekeeper', r=('m6', 'Lorekeeper_Staff'), l=('m6', 'Lorekeeper_Tome'), tint='b89ad8'), 2.0),
     F(cauldron_walker(), 1.8),
     F(witch_boss(), 3.35)],
    # 18 Nakręcane zabawki
    [F(alive('m4', 'balloon_dog_blue', hip=0.28, w=1.25, ey=0.74, es=0.1, eg=0.26, arm=False, col='2f6fb0'), 1.65, -30),
     F(alive('mx1', 'chicken_plushie_A', hip=0.4, w=1.0, ey=0.72, es=0.1, eg=0.28, col='e8a01c'), 1.8),
     F(alive('mx1', 'puzzlecube_incomplete', hip=0.45, w=1.05, ey=0.66, es=0.12, eg=0.34, mouth_at=0.28, col='33343c'), 1.7),
     F(alive('mx2', 'pinata', hip=0.65, w=2.0, ey=0.68, es=0.14, eg=0.4, arm=False, col='7a3fb8', glow='fff04a', legw=0.34), 3.15, -34)],
    # 19 Klan cienia
    [F(plain('Ninja', r=('m4', 'Ninja_Katana'), l=('m4', 'Ninja_Shuriken'))),
     F(plain('Rogue_Hooded', r=('adv', 'dagger'), l=('adv', 'dagger'), tint='6a5c9a')),
     F(plain('Rogue', r=('adv', 'smokebomb'), l=('adv', 'dagger'), tint='7a7a96')),
     F(plain('Ninja', r=('m4', 'Ninja_Katana'), l=('m4', 'Ninja_Katana'), tint='b45ad0'), B)],
    # 20 Święta krucjata
    [F(plain('Knight', r=('adv', 'sword_1handed'), l=('adv', 'shield_badge_color'), tint='ffe9b0')),
     F(plain('Cleric', r=('m6', 'Cleric_Mace'), l=('m6', 'Cleric_Shield'))),
     F(plain('Paladin_with_Helmet', r=('m4', 'paladin_hammer'), l=('m4', 'paladin_shield')), 2.0),
     F(lambda: (mdl('m4', 'paladin_statue', h=3.0), eyes(2.35, size=0.085, gap=0.24, glow='ffe27a')), 3.5)],
]
