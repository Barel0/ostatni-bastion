# Po 5 nowych postaci dla wybranych frakcji: Rój, Tarczownik i bossowie z fal 5, 10 i 15.


# ---------- klocki wspólne ----------
def standing(pack, name, x, y, z, size, turn=0.0, lean=0.0, tint=None):
    """Model, który w paczce leży płasko, postawiony pionowo (przodem do kamery)."""
    parts, lo, hi = load(path_of(pack, name))
    d = hi - lo
    k = size / max(d.x, d.y, d.z)
    c = (lo + hi) / 2
    mw = (Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Rotation(math.radians(90 - lean), 4, 'X')
          @ Matrix.Diagonal((k, k, k, 1)) @ Matrix.Translation(-c))
    for me in parts:
        put(me, mw, tint)


def wings(x, y, z, k, col, spread=0.12, thick=0.05):
    pts = [(0, 0), (0.45, 0.48), (1.15, 0.62), (0.98, 0.3), (1.1, 0.12), (0.8, 0.04), (0.84, -0.18), (0.48, -0.16), (0.42, -0.34), (0, -0.2)]
    for s in (-1, 1):
        p = [(s * a * k, b * k) for a, b in pts]
        if s < 0:
            p.reverse()
        plate(x + s * spread, y, z, p, thick, col)


def halo(x, y, z, r=0.32):
    torus(x, y, z, r, 0.045, 'ffd23c', mat=glowmat('ffd23c', 1.3), rx=math.radians(14))


def float_hands(z, half, col, r=0.14):
    for s in (-1, 1):
        ball(s * half, -0.25, z, r, col)


def spider(body, legcol, k=1.0, z=0.75, eyecol='ff3a2a'):
    for s in (-1, 1):
        for i, (yy, reach, back) in enumerate([(-0.35, 1.25, -0.55), (-0.1, 1.5, -0.15), (0.18, 1.5, 0.3), (0.42, 1.25, 0.75)]):
            knee = (s * reach * 0.68, yy + back * 0.55, z + 0.55)
            foot = (s * reach, yy + back, 0.03)
            rod((s * 0.35, yy, z), knee, 0.085, legcol, r2=0.065)
            rod(knee, foot, 0.065, legcol, r2=0.012)
            ball(knee[0], knee[1], knee[2], 0.095, legcol)


def frog(col, belly, k=1.0, warts=False):
    ball(0, 0.05, 0.62, 0.66, col, squash=0.78, sub=3)
    ball(0, -0.36, 0.48, 0.42, belly, squash=0.78, sub=3)
    for s in (-1, 1):
        ball(s * 0.3, -0.22, 1.12, 0.24, col, sub=3)
        ball(s * 0.31, -0.39, 1.15, 0.165, 'fbf7ee', sub=3)
        ball(s * 0.29, -0.54, 1.14, 0.075, '15100c')
        rod((s * 0.5, 0.2, 0.55), (s * 1.0, -0.05, 0.62), 0.17, col, r2=0.12)
        rod((s * 1.0, -0.05, 0.62), (s * 0.86, -0.3, 0.08), 0.12, col, r2=0.08)
        box(s * 0.9, -0.48, 0.0, 0.34, 0.42, 0.09, col)
        rod((s * 0.3, -0.45, 0.5), (s * 0.45, -0.7, 0.07), 0.09, col, r2=0.07)
        box(s * 0.46, -0.78, 0.0, 0.26, 0.3, 0.08, col)
    rod((-0.34, -0.74, 0.74), (0.0, -0.79, 0.66), 0.032, '33200f')
    rod((0.0, -0.79, 0.66), (0.34, -0.74, 0.74), 0.032, '33200f')
    if warts:
        for i, (a, e, r) in enumerate([(200, .6, .09), (240, 1.0, .07), (315, .75, .1), (350, .35, .08), (170, .3, .08), (290, 1.2, .06)]):
            ar = math.radians(a)
            ball(0.66 * math.cos(e) * math.cos(ar), 0.05 + 0.66 * math.cos(e) * math.sin(ar), 0.62 + 0.66 * 0.78 * math.sin(e), r, '8aa83a')


def witch_hat(x, y, z, k=1.0, col='5a2a86'):
    cyl(x, y, z, 0.62 * k, 0.08 * k, col, seg=16)
    cyl(x, y, z + 0.07 * k, 0.38 * k, 0.16 * k, 'c9962a', r2=0.34 * k, seg=14)
    cyl(x, y, z + 0.22 * k, 0.34 * k, 0.6 * k, col, r2=0.1 * k, seg=12)
    rod((x, y, z + 0.8 * k), (x + 0.3 * k, y, z + 1.05 * k), 0.1 * k, col, r2=0.01)


def jack_at(y, z, k=1.0):
    """Świecąca dyniowa twarz na dowolnej powierzchni."""
    for s in (-1, 1):
        ball(s * 0.24 * k, y - 0.02, z + 0.12 * k, 0.15 * k, 'ffd23c', emit=1.7, squash=0.62)
        rod((s * 0.45 * k, y - 0.14, z + 0.38 * k), (s * 0.08 * k, y - 0.16, z + 0.22 * k), 0.04 * k, '3a1c08')
    for i, dx in enumerate((-0.32, -0.16, 0.0, 0.16, 0.32)):
        ball(dx * k, y - 0.03, z - (0.25 if i % 2 else 0.15) * k, 0.095 * k, 'ffd23c', emit=1.7, squash=0.7)


# ---------- 1 Dyniogłowi ----------
def n1_swarm():
    legs(0.32, gap=0.4, col='4f7a2c', rad=0.07, shoe='355a1e')
    h = M('hal', 'pumpkin_orange', 0, 0, 0.25, w=1.0)
    jack_at(front(0.0, 0.25 + h * 0.45, -0.5), 0.25 + h * 0.46, 0.8)
    arms(0.25 + h * 0.4, 0.4, col='4f7a2c', rad=0.05)


def n1_shield():
    swap_head('Hiker', 'hal', 'pumpkin_orange', 1.05, face=jack, tint='9a8a9a')()
    M('hal', 'gravestone', -0.42, -0.82, 0.04, w=0.95, r=14)


def n1_spider():
    spider('d9661c', '3f5a24', z=0.8)
    M('hal', 'pumpkin_orange', 0, 0.55, 0.62, w=1.25)
    M('hal', 'pumpkin_orange', 0, -0.2, 0.55, w=1.15)
    y = front(0.0, 1.0, -0.75)
    jack_at(y, 1.02, 1.0)
    for s in (-1, 1):
        rod((s * 0.18, y + 0.05, 0.7), (s * 0.1, y - 0.28, 0.42), 0.07, 'f2e6c8', r2=0.006)


def n1_wraith():
    cyl(0, 0, 0.35, 0.82, 1.35, '3a2456', r2=0.28, seg=11)
    for i in range(11):
        a = 2 * math.pi * i / 11
        cyl(math.cos(a) * 0.7, math.sin(a) * 0.7, 0.02, 0.01, 0.4, '2c1a44', r2=0.2, seg=5)
    cyl(0, 0, 1.55, 0.55, 0.2, '24143a', r2=0.34, seg=11)
    h = M('hal', 'pumpkin_orange', 0, 0, 1.62, w=1.05)
    jack_at(front(0.0, 1.62 + h * 0.45, -0.52), 1.62 + h * 0.45, 0.9)
    float_hands(1.2, 0.92, '6a4a8a', 0.15)
    rod((1.0, -0.3, 0.25), (0.88, -0.3, 2.5), 0.05, '6b4128')
    plate(0.88, -0.3, 2.46, [(0, -0.08), (0.4, -0.06), (0.8, -0.14), (1.18, -0.38), (0.95, -0.02), (0.45, 0.16), (0, 0.08)], 0.05, 'cfd6de')


def n1_cart():
    h = M('hal', 'wagon', 0, 0, 0.0, w=2.3)
    top = h * 0.5
    for x, y, z, w in [(-0.45, 0.35, 0.0, .85), (0.45, 0.45, 0.0, .8), (0.0, 0.95, 0.0, .9), (0.05, 0.5, 0.5, .75)]:
        M('hal', 'pumpkin_orange', x, y, top + z, w=w)
    hh = M('hal', 'pumpkin_orange', 0.0, -0.45, top, w=1.35)
    jack_at(front(0.0, top + hh * 0.45, -1.1), top + hh * 0.46, 1.1)
    for x, y, w in [(1.35, -0.8, .45), (-1.3, -1.0, .38), (0.7, -1.35, .3)]:
        M('hal', 'pumpkin_orange_small', x, y, 0.0, w=w)

# ---------- 2 Ekranogłowi ----------
def face_screen(z, wd=1.0, ht=0.55, gap=0.42, size=0.12, col='5dfce0', mood=True):
    y = front(0.0, z, -0.4)
    box(0, y - 0.02, z - ht / 2, wd, 0.04, ht, '10202a')
    eyes(z + ht * 0.1, size=size, gap=gap, glow=col, y=y - 0.06, brow=col, angry=mood)
    return y


def n2_swarm():
    legs(0.28, gap=0.34, col='2c2f45', rad=0.055)
    ball(0, 0, 0.55, 0.5, 'c9ced8', squash=0.68, sub=3)
    box(0, -0.2, 0.72, 0.05, 0.55, 0.16, '8a909c')
    box(0, -0.2, 0.83, 0.13, 0.22, 0.09, '5dfce0', emit=1.2)
    eyes(0.76, size=0.14, gap=0.42, y=-0.52, brow='20303a')
    p = [(0, 0.45, 0.55), (0.15, 0.85, 0.75), (-0.2, 1.1, 0.55), (0.1, 1.35, 0.9)]
    for i in range(3):
        rod(p[i], p[i + 1], 0.035, '2c2f45')
    box(0.1, 1.4, 0.82, 0.18, 0.22, 0.14, '3b3f55')


def n2_shield():
    swap_head('Protagonist_A', 'fur', 'monitor', 1.15, face=screen, tint='b8a8d8')()
    standing('fur', 'keyboard', -0.1, -0.72, 0.72, 1.5, lean=8)


def n2_frozen():
    legs(0.7, gap=0.9, col='3b3f55', rad=0.12)
    M('fur', 'monitor', 0, 0, 0.65, w=2.3)
    lo, hi = extent([o for o in bpy.context.scene.objects if o.type == 'MESH'])
    z = (0.65 + hi[2]) / 2 + 0.1
    y = front(0.0, z, -0.3)
    box(0, y - 0.02, z - 0.58, 1.9, 0.04, 1.12, '1a3a8a')
    for i in range(9):
        a = math.pi / 2 - i * math.pi / 5
        ball(math.cos(a) * 0.2, y - 0.07, z - 0.28 + math.sin(a) * 0.2, 0.06 - i * 0.005, 'ffffff', emit=1.2)
    eyes(z + 0.24, size=0.17, gap=0.66, y=y - 0.1, brow='ffffff', angry=False)
    arms(1.2, 1.0, col='3b3f55', rad=0.09)
    for s in (-1, 1):
        rod((s * 0.9, 0.15, 0.75), (s * 1.45, 0.1, 0.05), 0.04, '15171f')


def n2_drone():
    M('fur', 'monitor', 0, 0, 0.5, w=1.6)
    face_screen(1.12, wd=1.15, ht=0.6, gap=0.46)
    for s in (-1, 1):
        rod((s * 0.65, 0, 1.2), (s * 1.3, 0, 1.55), 0.06, '3b3f55')
        cyl(s * 1.3, 0, 1.55, 0.09, 0.2, '15171f', seg=8)
        torus(s * 1.3, 0, 1.78, 0.52, 0.035, '8a909c')
        for dx, dy in [(0.48, 0.12), (-0.12, 0.48)]:
            rod((s * 1.3 - dx, -dy, 1.78), (s * 1.3 + dx, dy, 1.78), 0.05, 'bfe8ff')
        ball(s * 1.3, 0, 1.8, 0.1, 'ff7a1c')
        flame(s * 0.35, 0, 0.2, k=0.8, outer='2aa8ff', inner='c8f4ff', glow=False)


def n2_tower():
    legs(0.65, gap=0.75, col='3b3f55', rad=0.12)
    z = 0.58
    for i, (w, r, x) in enumerate([(1.9, 0, 0.0), (1.5, -12, 0.08), (1.15, 14, -0.1)]):
        h = M('fur', 'monitor', x, 0, z, w=w, r=r)
        y = front(x, z + h * 0.58, -0.3)
        box(x, y - 0.02, z + h * 0.34, w * 0.72, 0.04, h * 0.48, ['10202a', '2a1020', '102a14'][i])
        eyes(z + h * 0.62, size=0.09 + 0.01 * (2 - i), gap=w * 0.26, x=x, glow=['5dfce0', 'ff5a7a', '7aff6a'][i], y=y - 0.06, brow='e8f4ff')
        z += h * 0.86
    rod((-0.1, 0, z), (0.05, 0, z + 0.55), 0.035, '8a909c')
    ball(0.05, 0, z + 0.6, 0.11, 'ff3a2a', emit=1.4)
    arms(1.15, 0.82, col='3b3f55', rad=0.09)


# ---------- 3 Meblowy bunt ----------
def n3_swarm():
    alive('fur', 'mug_A', hip=0.3, w=0.9, ey=0.58, es=0.12, eg=0.3, mouth_at=0.28, col='7a4a2a')()


def n3_shield():
    alive('fur', 'chair_stool', hip=0.42, w=0.8, ey=0.8, es=0.12, eg=0.3, arm=False, col='5a3a22')()
    x, y = -0.5, -0.72
    pts = [(-0.46, 0.18), (-0.5, 0.26), (-0.5, 0.96), (-0.42, 1.04), (0.42, 1.04), (0.5, 0.96), (0.5, 0.26), (0.42, 0.18)]
    plate(x, y, 0.0, pts, 0.12, '8a5a32')
    for i in range(4):
        box(x - 0.345 + i * 0.23, y - 0.08, 0.25, 0.2, 0.03, 0.72, 'c9965c' if i % 2 else 'b98550')
    for zz in (0.36, 0.82):
        box(x, y - 0.11, zz, 0.98, 0.03, 0.09, '58606c')
        for dx in (-0.4, 0.4):
            ball(x + dx, y - 0.14, zz + 0.045, 0.04, 'c9ced6')
    for dx in (-0.36, 0.36):
        rod((x + dx, y + 0.05, 1.0), (x + dx * 1.15, y + 0.2, 1.34), 0.07, '75492c', r2=0.055)
    rod((x + 0.45, y + 0.1, 0.65), (-0.1, -0.2, 0.8), 0.07, '5a3a22')

def n3_sofa():
    alive('fur', 'couch_pillows', hip=0.42, w=2.5, ey=0.76, es=0.17, eg=0.62, mouth_at=0.36, col='5a3a22', angry=False)()
    lo, hi = extent([o for o in bpy.context.scene.objects if o.type == 'MESH'])
    for i, (x, dz, k) in enumerate([(0.75, 0.05, 0.16), (1.12, 0.38, 0.22), (1.55, 0.78, 0.29)]):
        z = hi[2] + dz
        for a, b in [((-k, k), (k, k)), ((k, k), (-k, -k)), ((-k, -k), (k, -k))]:
            rod((x + a[0], 0.0, z + a[1]), (x + b[0], 0.0, z + b[1]), 0.04 + 0.008 * i, 'fff4a0', emit=0.9)

def n3_office():
    h = M('fur', 'chair_desk_A', 0, 0, 0.1, w=1.5)
    eyes(0.1 + h * 0.74, size=0.15, gap=0.4)
    mouth(0.1 + h * 0.55, w=0.55, h=0.17, teeth=5)
    arms(0.1 + h * 0.5, 0.55, col='3b3b45', up=True)
    for i, z in enumerate((0.35, 0.75, 1.15, 1.5)):
        rod((0.75, 0.35 + i * 0.05, z), (1.7 - (i % 2) * 0.3, 0.45, z), 0.035, 'eef4ff', r2=0.003)


def n3_dresser():
    alive('fur', 'cabinet_medium_decorated', hip=0.55, w=2.1, ey=0.52, es=0.17, eg=0.6, col='5a3a22', glow='ffb020',
          extra=lambda hip, h, w: mouth(hip + h * 0.24, w=1.0, h=0.28, teeth=8))()
    for x, y, z, r in [(1.35, -0.55, 0.0, 20), (-1.4, -0.4, 0.0, -30), (1.05, -0.8, 0.75, 50)]:
        M('fur', 'mug_B', x, y, z, w=0.42, r=r)


# ---------- 4 Wściekła kuchnia ----------
def n4_swarm():
    alive('rst', 'food_ingredient_tomato', hip=0.3, w=0.9, ey=0.62, es=0.13, eg=0.34, mouth_at=0.3, col='2f6b2c')()


def n4_shield():
    alive('rst', 'ketchup', hip=0.45, w=0.62, ey=0.7, es=0.11, eg=0.26, arm=False, col='8a1c14', mouth_at=0.54)()
    standing('rst', 'food_pizza_pepperoni_plated', -0.42, -0.66, 0.72, 1.25, turn=14, lean=10)


def n4_icemachine():
    alive('rst', 'icecream_machine', hip=0.62, w=1.7, ey=0.64, es=0.15, eg=0.48, mouth_at=0.38, col='5c6470')()
    for i, (x, y, z, hh) in enumerate([(-1.35, -0.3, 0.0, .6), (1.35, -0.45, 0.0, .5), (-1.1, -0.7, 0.0, .34), (1.1, 0.1, 0.0, .72), (-1.55, 0.2, 0.0, .45)]):
        crystal(x, y, z, 0.13, hh, 'a8e8ff', emit=0.9)


def n4_flypizza():
    parts, lo, hi = load(path_of('rst', 'food_pizza_pepperoni_plated'))
    d = hi - lo
    k = 2.2 / max(d.x, d.y)
    c = (lo + hi) / 2
    mw = Matrix.Translation((0, 0, 1.05)) @ Matrix.Rotation(math.radians(20), 4, 'X') @ Matrix.Diagonal((k, k, k, 1)) @ Matrix.Translation(-c)
    for me in parts:
        put(me, mw)
    eyes(1.28, size=0.19, gap=0.55, y=-0.72)
    mouth(0.86, w=0.75, h=0.2, y=-0.98, teeth=7)
    for x in (-0.6, 0.0, 0.6):
        flame(x, 0.25, 0.22, k=1.15)
    for z in (0.75, 1.1, 1.4):
        rod((1.2, 0.2, z), (2.0, 0.3, z), 0.04, 'ffe0a0', r2=0.003)
        rod((-1.2, 0.2, z), (-1.75, 0.3, z), 0.03, 'ffe0a0', r2=0.003)


def n4_stove():
    alive('rst', 'stove_multi_decorated', hip=0.58, w=2.3, ey=0.36, es=0.17, eg=0.7, col='3b3b45', glow='ff8a1c')()
    lo, hi = extent([o for o in bpy.context.scene.objects if o.type == 'MESH'])
    mouth(0.58 + 0.22, w=1.1, h=0.24, teeth=9)
    for x, y in [(-0.75, -0.2), (0.75, -0.15), (0.0, 0.35)]:
        flame(x, y, hi[2] - 0.12, k=1.5)


# ---------- 5 Zimowa zemsta ----------
def n5_swarm():
    legs(0.3, gap=0.36, col='7ab0d8', rad=0.065, shoe='3a6a9a')
    ball(0, 0, 0.68, 0.5, 'f4f9ff', jitter=0.04, seed=4, sub=3)
    eyes(0.78, size=0.11, gap=0.32, glow='3ab8ff', brow='1c3a5a')
    mouth(0.52, w=0.3, h=0.11, teeth=4)
    for x, z, r in [(0.48, 0.95, .11), (-0.45, 1.05, .08), (0.2, 1.2, .1)]:
        ball(x, 0.05, z, r, 'e4f2ff')


def n5_shield():
    char('Helper_A')
    standing('hol', 'cookie', -0.18, -0.74, 0.78, 1.35, turn=10, lean=8)


def n5_snowking():
    h = M('hol', 'snowman_B', 0, 0, 0.0, h=2.5)
    y = front(0.0, h * 0.78, -0.4)
    eyes(h * 0.8, size=0.1, gap=0.3, glow='3ab8ff', brow='1c3a5a', y=front(0.15, h * 0.8, y))
    lo, hi = extent([o for o in bpy.context.scene.objects if o.type == 'MESH'])
    for i in range(7):
        a = 2 * math.pi * i / 7
        crystal(math.cos(a) * 0.42, math.sin(a) * 0.42, hi[2] - 0.5, 0.11, 0.62 if i % 2 else 0.46, '8ad8ff', emit=1.0)
    snow_arms(0, h * 0.95, 1.4)
    for x, yy, hh in [(-1.15, -0.5, .75), (1.15, -0.35, .9), (-0.9, -0.85, .45), (0.95, -0.85, .5), (1.45, 0.1, .55), (-1.45, 0.0, .65)]:
        crystal(x, yy, 0.0, 0.15, hh, 'a8e8ff', emit=0.8)


def n5_sled():
    h = M('mx2', 'sled', 0, 0, 0.18, w=2.4)
    M('hol', 'present_B_blue', 0.0, 0.1, 0.18 + h * 0.75, w=1.0)
    eyes(0.18 + h * 0.75 + 0.55, size=0.15, gap=0.4, glow='ffe27a')
    mouth(0.18 + h * 0.75 + 0.25, w=0.5, h=0.17, teeth=5)
    arms(0.18 + h * 0.75 + 0.5, 0.5, col='2a6aa8', up=True)
    for i, (x, y, z, r) in enumerate([(1.2, 0.7, .2, .22), (1.55, 0.9, .45, .17), (1.9, 1.05, .25, .13), (-1.1, 0.8, .15, .16), (1.35, 0.95, .75, .1)]):
        ball(x, y, z, r, 'eef6ff', jitter=0.15, seed=i)


def n5_train():
    M('hol', 'train_locomotive', 0, 0, 0.0, w=2.4)
    y = front(0.0, 0.75, -1.1)
    eyes(1.0, size=0.19, gap=0.55, glow='ffd23c', y=front(0.0, 1.0, y))
    mouth(0.55, w=0.75, h=0.22, y=front(0.0, 0.55, y), teeth=7)
    M('hol', 'train_tender_presents_A', 0, 1.95, 0.0, w=1.7)


# ---------- 6 Gniew lasu ----------
def sprout(x, y, z, k=1.0):
    rod((x, y, z), (x, y, z + 0.28 * k), 0.035 * k, '4f7a2c')
    for s in (-1, 1):
        ball(x + s * 0.2 * k, y, z + 0.34 * k, 0.2 * k, '6fbf3c' if s > 0 else '58a832', squash=0.32, sub=2)


def stump(x, y, z, r, h):
    cyl(x, y, z, r, h, '7d5030', r2=r * 0.86, seg=10)
    cyl(x, y, z + h, r * 0.86, 0.045, 'd9ac6c', seg=10)
    torus(x, y, z + h + 0.05, r * 0.52, 0.022, 'a8743c', mat=flat('a8743c'))
    torus(x, y, z + h + 0.05, r * 0.22, 0.02, 'a8743c', mat=flat('a8743c'))


def roots(r, z, col='6b4128', n=2, k=1.0):
    for s in (-1, 1):
        rod((s * r * 0.6, 0, z), (s * (r + 0.28 * k), -s * 0.15, 0.04), 0.16 * k, col, r2=0.08 * k)
        rod((s * (r + 0.18 * k), -s * 0.12, 0.12), (s * (r + 0.62 * k), -0.28, 0.02), 0.08 * k, col, r2=0.015)
        rod((s * r * 0.4, 0.2, z), (s * (r + 0.2 * k), 0.55, 0.03), 0.11 * k, col, r2=0.02)


def n6_swarm():
    legs(0.26, gap=0.3, col='6b4128', rad=0.065, shoe='4a2c18')
    stump(0, 0, 0.22, 0.38, 0.56)
    eyes(0.56, size=0.11, gap=0.28, glow='b6ff5a', brow='2a1a0e')
    sprout(0, 0, 0.82, 1.35)


def n6_shield():
    roots(0.4, 0.35)
    stump(0, 0, 0.25, 0.52, 1.25)
    eyes(1.2, size=0.12, gap=0.34, glow='ffcf3d', brow='2a1a0e')
    sprout(0.15, 0.05, 1.54, 0.9)
    for s in (-1, 1):
        rod((s * 0.45, 0, 1.0), (s * 0.82, -0.4, 0.78), 0.1, '75492c', r2=0.07)
    rod((-0.5, -0.66, 0.74), (-0.5, -0.84, 0.74), 0.66, '9a663c', seg=14)
    rod((-0.5, -0.84, 0.74), (-0.5, -0.88, 0.74), 0.55, 'c9965c', seg=14)
    torus(-0.5, -0.89, 0.74, 0.36, 0.028, '8a5a32', mat=flat('8a5a32'), rx=math.pi / 2)
    torus(-0.5, -0.89, 0.74, 0.17, 0.028, '8a5a32', mat=flat('8a5a32'), rx=math.pi / 2)
    ball(-0.5, -0.92, 0.74, 0.09, '58606c')


def n6_willow():
    roots(0.48, 0.5, col='5a4a30', k=1.3)
    cyl(0, 0, 0.3, 0.55, 1.6, '66603c', r2=0.38, seg=9)
    eyes(1.45, size=0.14, gap=0.36, glow='9aff6a', brow='2c2a14')
    mouth(0.98, w=0.46, h=0.2, teeth=4)
    for i, (x, y, z, r) in enumerate([(-0.6, 0.15, 2.15, .55), (0.6, 0.15, 2.15, .55), (0.0, 0.25, 2.55, .65), (0.0, -0.1, 2.15, .45)]):
        leaves(x, y, z, r, seed=i + 20, cols=('5a7a34', '6c8a3c', '4c682c', '7a9a48'))
    rnd = random.Random(8)
    for i in range(30):
        a = math.radians(i * 12 + rnd.uniform(-4, 4))
        if 250 < math.degrees(a) % 360 < 290:
            continue
        R = rnd.uniform(0.85, 1.2)
        top = (math.cos(a) * R * 0.85, math.sin(a) * R * 0.6 + 0.12, rnd.uniform(1.95, 2.35))
        end = (math.cos(a) * R * 1.12, math.sin(a) * R * 0.75 + 0.1, rnd.uniform(0.55, 1.15))
        rod(top, end, 0.045, '7a9a48', r2=0.012)
        ball(end[0], end[1], end[2], 0.065, '8aa850')


def n6_stag():
    fur, dark = '8a5a32', '5a3a22'
    ball(0, 0.35, 1.15, 0.55, fur, squash=0.85, sub=3)
    ball(0, -0.15, 1.18, 0.5, fur, squash=0.9, sub=3)
    for s in (-1, 1):
        for y0, y1 in [(-0.35, -0.75), (0.6, 0.95)]:
            rod((s * 0.28, y0, 1.0), (s * 0.45, (y0 + y1) / 2 + 0.12, 0.55), 0.13, fur, r2=0.075)
            rod((s * 0.45, (y0 + y1) / 2 + 0.12, 0.55), (s * 0.5, y1, 0.08), 0.07, dark, r2=0.05)
            box(s * 0.5, y1 - 0.05, 0.0, 0.17, 0.22, 0.12, '2b1c14')
    rod((0, -0.4, 1.3), (0, -0.78, 1.82), 0.25, fur, r2=0.18)
    ball(0, -0.84, 1.95, 0.3, fur, squash=0.92, sub=3)
    rod((0, -0.95, 1.9), (0, -1.28, 1.78), 0.19, 'c99a6a', r2=0.11)
    ball(0, -1.31, 1.78, 0.09, '2b1c14')
    eyes(2.03, size=0.085, gap=0.28, glow='b6ff5a', y=-1.1, brow='2a1a0e')
    for s in (-1, 1):
        a, b, c = (s * 0.16, -0.78, 2.15), (s * 0.55, -0.62, 2.68), (s * 0.95, -0.55, 2.98)
        rod(a, b, 0.075, 'e8d9b8', r2=0.055)
        rod(b, c, 0.055, 'e8d9b8', r2=0.012)
        rod(b, (s * 0.52, -0.82, 3.12), 0.045, 'e8d9b8', r2=0.008)
        rod(((a[0] + b[0]) / 2, -0.7, 2.42), (s * 0.78, -0.95, 2.52), 0.045, 'e8d9b8', r2=0.008)
    leaves(0, 0.45, 1.6, 0.36, seed=31)
    sprout(0.28, 0.15, 1.55, 0.8)
    rod((0, 0.85, 1.3), (0, 1.15, 1.55), 0.1, fur, r2=0.02)


def n6_oldstump():
    roots(0.85, 0.55, k=1.7)
    stump(0, 0, 0.3, 1.05, 1.35)
    eyes(1.3, size=0.18, gap=0.56, glow='ffcf3d', brow='2a1a0e')
    y = front(0.0, 0.75, -1.0)
    ball(0, y + 0.1, 0.74, 0.4, '2a140a', squash=0.82)
    ball(0, y - 0.04, 0.66, 0.22, '9aff6a', squash=0.55, emit=1.2)
    for x, yy, k in [(-0.4, -0.2, 1.5), (0.35, 0.25, 1.9), (0.05, -0.45, 1.0), (-0.25, 0.45, 1.2)]:
        sprout(x, yy, 1.68, k)
    for x, yy, z, r in [(0.98, -0.5, 0.95, .2), (1.12, -0.35, 0.65, .15), (-1.05, -0.4, 1.2, .17)]:
        cyl(x, yy, z - r, 0.06, r, 'f0e2c2', seg=6)
        ball(x, yy, z, r, 'd9442f', squash=0.6, half=True)


# ---------- 12 Nawiedzone rzeczy ----------
def n12_swarm():
    legs(0.26, gap=0.28, col='d9cfae', rad=0.06, shoe='8a7a5a')
    cyl(0, 0, 0.22, 0.3, 0.8, 'efe6c8', r2=0.27, seg=10)
    for a, hh in [(210, .3), (250, .46), (300, .22), (335, .38), (180, .2)]:
        ar = math.radians(a)
        rod((math.cos(ar) * 0.29, math.sin(ar) * 0.29, 1.0), (math.cos(ar) * 0.31, math.sin(ar) * 0.31, 1.0 - hh), 0.05, 'fff6da', r2=0.03)
    eyes(0.7, size=0.14, gap=0.3, brow='4a4030')
    mouth(0.46, w=0.24, h=0.1, teeth=3)
    cyl(0, 0, 1.02, 0.015, 0.1, '2a2018', seg=5)
    flame(0, 0, 1.12, k=1.2, outer='25c98a', inner='b8ffd8', glow=False)
    arms(0.66, 0.28, col='d9cfae', rad=0.045)


def n12_coffin():
    legs(0.4, gap=0.5, col='3b2a2a', rad=0.1)
    standing('hal', 'coffin', 0, 0, 1.42, 2.2)
    y = front(0.0, 1.9, -0.25)
    box(0, y - 0.03, 1.78, 0.62, 0.05, 0.24, '120a10')
    eyes(1.9, size=0.075, gap=0.26, glow='8dffd0', y=y - 0.07, brow='8dffd0')
    arms(1.25, 0.46, col='3b2a2a', hand='bfe8d8')


def n12_clock():
    legs(0.5, gap=0.7, col='3a2418', rad=0.11)
    box(0, 0, 0.42, 1.0, 0.62, 1.1, '6b4128')
    box(0, 0, 1.52, 1.25, 0.72, 1.15, '7a4c2e')
    gable(0, 0, 2.67, 1.4, 0.8, 0.5, '6b4128', '3b2a1c')
    for s in (-1, 1):
        ball(s * 0.62, -0.3, 2.74, 0.1, 'c9962a')
    ball(0, -0.3, 3.2, 0.1, 'c9962a')
    rod((0, -0.36, 2.02), (0, -0.4, 2.02), 0.47, 'c9962a', seg=24)
    rod((0, -0.4, 2.02), (0, -0.43, 2.02), 0.4, 'f4ecd6', seg=24)
    for i in range(12):
        a = i * math.pi / 6
        box(math.sin(a) * 0.32, -0.45, 2.02 + math.cos(a) * 0.32 - 0.025, 0.04, 0.02, 0.05, '33241a')
    rod((0, -0.47, 2.02), (-0.18, -0.47, 2.18), 0.028, '1c120c', r2=0.012)
    rod((0, -0.47, 2.02), (0.1, -0.47, 1.72), 0.022, '1c120c', r2=0.008)
    box(0, -0.32, 0.6, 0.46, 0.04, 0.8, '241610')
    rod((0, -0.37, 1.36), (0.12, -0.37, 0.88), 0.022, 'c9962a')
    ball(0.13, -0.38, 0.82, 0.13, 'ffd23c', squash=0.95, emit=0.5)
    eyes(2.48, size=0.1, gap=0.4, glow='8dffd0', y=-0.4, brow='1c120c')
    arms(1.7, 0.62, col='3a2418', hand='c9962a')


def n12_wraith():
    cyl(0, 0, 0.45, 0.85, 1.25, 'cfe8e0', r2=0.55, seg=13)
    ball(0, 0, 1.72, 0.58, 'dcf2ea', sub=3)
    for i in range(13):
        a = 2 * math.pi * i / 13
        cyl(math.cos(a) * 0.7, math.sin(a) * 0.7, 0.05 + (i % 2) * 0.14, 0.008, 0.45, 'bfe0d6', r2=0.19, seg=5)
    for s in (-1, 1):
        ball(s * 0.22, -0.5, 1.82, 0.15, '102a24', squash=1.15)
        ball(s * 0.22, -0.62, 1.82, 0.065, '8dffd0', emit=1.8)
        rod((s * 0.5, -0.1, 1.35), (s * 1.15, -0.4, 1.55), 0.15, 'cfe8e0', r2=0.09)
        for j in range(6):
            torus(s * (1.15 + 0.05 * (j % 2)), -0.42, 1.43 - j * 0.15, 0.085, 0.026, '6b717c', rx=math.pi / 2, ry=(j % 2) * 1.2)
        ball(s * 1.18, -0.42, 0.44, 0.17, '4a4f57')
    ball(0, -0.52, 1.5, 0.17, '102a24', squash=1.3)


def n12_necro():
    standing('mx2', 'necronomicon_A', 0, 0.1, 1.45, 2.1, lean=12)
    y = front(0.0, 1.8, -0.3)
    eyes(2.0, size=0.19, gap=0.6, glow='8dff5a', y=front(0.3, 2.0, y) - 0.05, brow='f2e6c8')
    mouth(1.5, w=0.85, h=0.28, y=front(0.0, 1.5, y) - 0.06, teeth=7)
    float_hands(1.2, 1.05, 'bfe8d8', 0.15)
    for i, (x, yy, z, r) in enumerate([(-1.25, 0.0, 2.2, .2), (1.3, -0.2, 2.45, .16), (1.2, 0.1, 0.65, .18), (-1.1, -0.3, 0.5, .13), (0.1, 0.0, 2.9, .15)]):
        ball(x, yy, z, r, '8dffb0', emit=1.2)
        rod((x, yy, z), (x * 1.18, yy + 0.1, z - 0.4), r * 0.7, '25c98a', r2=0.004, emit=0.9)
        for s in (-1, 1):
            ball(x + s * r * 0.4, yy - r * 0.9, z + r * 0.1, r * 0.2, '08201a')


# ---------- 17 Sabat czarownic ----------
def n17_swarm():
    frog('5cae34', 'cfe08a')


def n17_shield():
    char('Mage', tint='8ad8a0', r=('adv', 'wand'))
    x, y, z = -0.42, -0.8, 0.82
    for R, t in [(0.62, 0.05), (0.44, 0.032)]:
        torus(x, y, z, R, t, 'c47aff', mat=glowmat('c47aff', 1.4), rx=math.pi / 2)
    pts = [(math.sin(i * 4 * math.pi / 5) * 0.44, math.cos(i * 4 * math.pi / 5) * 0.44) for i in range(6)]
    for i in range(5):
        rod((x + pts[i][0], y, z + pts[i][1]), (x + pts[i + 1][0], y, z + pts[i + 1][1]), 0.025, 'e0b8ff', emit=1.5)
    for i in range(6):
        a = i * math.pi / 3 + 0.3
        ball(x + math.sin(a) * 0.53, y - 0.02, z + math.cos(a) * 0.53, 0.04, 'ffffff', emit=1.6)


def n17_toad():
    frog('5a6a2c', 'a8a058', warts=True)
    witch_hat(0.05, 0.08, 1.2, k=1.05)
    rod((0.05, -0.76, 0.66), (0.5, -1.15, 0.36), 0.085, 'd9486a')
    rod((0.5, -1.15, 0.36), (0.98, -1.12, 0.5), 0.085, 'd9486a', r2=0.07)
    ball(1.02, -1.11, 0.52, 0.13, 'e85a7a')
    for s in (-1, 1):
        rod((s * 0.52, -0.56, 1.34), (s * 0.12, -0.6, 1.24), 0.04, '2a2008')


def n17_flying():
    before = set(bpy.context.scene.objects)
    char('Witch', pose='Idle_A', tint='b8a0ff')
    for o in newobjs(before):
        o.matrix_world = Matrix.Translation((-0.15, 0, 0.62)) @ o.matrix_world
    rod((-1.5, -0.2, 0.9), (1.2, -0.2, 0.95), 0.085, '6b4128')
    rod((1.1, -0.2, 0.95), (2.25, -0.2, 0.9), 0.14, 'd9a83c', r2=0.55, seg=11)
    for i, (yy, zz) in enumerate([(-0.5, 1.15), (0.05, 1.25), (-0.45, 0.6), (0.1, 0.65), (-0.2, 1.35), (-0.2, 0.45)]):
        rod((1.9, -0.2, 0.92), (2.55, yy, zz), 0.07, 'c9962a', r2=0.008)
    torus(1.22, -0.2, 0.95, 0.17, 0.045, '7a3fb8', ry=math.pi / 2)
    for x, z, r in [(2.75, 1.0, .13), (3.05, 0.75, .09), (2.9, 1.35, .07)]:
        ball(x, -0.2, z, r, 'd6a8ff', emit=1.2)


def n17_hut():
    for s in (-1, 1):
        knee = (s * 0.72, 0.3, 0.72)
        foot = (s * 0.66, -0.05, 0.14)
        rod((s * 0.45, 0.05, 1.25), knee, 0.19, 'e8a82c', r2=0.12)
        rod(knee, foot, 0.12, 'e8a82c', r2=0.11)
        ball(knee[0], knee[1], knee[2], 0.14, 'd9941c')
        for dx, dy in [(-0.38, -0.5), (0.0, -0.62), (0.38, -0.48), (0.05, 0.4)]:
            tip = (foot[0] + dx, foot[1] + dy, 0.04)
            rod(foot, tip, 0.1, 'e8a82c', r2=0.05)
            rod(tip, (tip[0] + dx * 0.25, tip[1] + dy * 0.25, 0.0), 0.045, '33241a', r2=0.004)
    h = M('hex', 'building_home_A_red', 0, 0, 1.15, w=2.1, pal='fiolet')
    eyes(1.15 + h * 0.34, size=0.16, gap=0.5, glow='b8ff4a', brow='2a1440')
    mouth(1.15 + h * 0.14, w=0.62, h=0.2, teeth=6)


# ---------- 19 Klan cienia ----------
def bat(x, y, z, k=1.0):
    ball(x, y, z, 0.36 * k, '33283f', sub=3)
    for s in (-1, 1):
        cyl(x + s * 0.18 * k, y, z + 0.27 * k, 0.12 * k, 0.32 * k, '33283f', r2=0.005, seg=5)
        pts = [(0, 0.1), (0.4, 0.5), (0.95, 0.42), (0.82, 0.16), (0.98, -0.12), (0.66, -0.04), (0.6, -0.3), (0.38, -0.08), (0.2, -0.28), (0, -0.14)]
        p = [(s * a * k, b * k) for a, b in pts]
        if s < 0:
            p.reverse()
        plate(x + s * 0.24 * k, y + 0.05, z, p, 0.05 * k, '5a3f7a')
        ball(x + s * 0.13 * k, y - 0.32 * k, z + 0.07 * k, 0.075 * k, 'ff3a2a', emit=1.7)
        cyl(x + s * 0.07 * k, y - 0.34 * k, z - 0.24 * k, 0.004, 0.13 * k, 'fdf6e0', r2=0.035 * k, seg=4)


def n19_swarm():
    bat(0, 0, 0.6, 1.0)


def n19_shield():
    char('Barbarian', tint='6a5a8a', r=('adv', 'dagger'))
    standing('adv', 'shield_spikes', -0.38, -0.76, 0.78, 1.25, turn=12) if False else M('adv', 'shield_spikes', -0.38, -0.76, 0.18, w=1.2, r=12)


def n19_spider():
    spider('2c2038', '1f1730', z=0.8)
    ball(0, 0.62, 1.12, 0.72, '2c2038', squash=0.85, sub=3)
    ball(0, -0.2, 0.86, 0.52, '3c2c4e', squash=0.86, sub=3)
    for x, z, r in [(-0.2, 1.04, .11), (0.2, 1.04, .11), (-0.39, 0.92, .07), (0.39, 0.92, .07), (-0.1, 1.2, .055), (0.1, 1.2, .055)]:
        ball(x, -0.66, z, r, 'ff3a2a', emit=1.7)
    for s in (-1, 1):
        rod((s * 0.17, -0.62, 0.72), (s * 0.08, -0.9, 0.38), 0.085, 'e8e0f0', r2=0.006)
    for a, b in [((-0.42, 0.5, 1.68), (0.42, 0.75, 1.7)), ((-0.35, 0.85, 1.68), (0.35, 0.4, 1.7)), ((0, 0.3, 1.74), (0, 1.0, 1.62))]:
        rod(a, b, 0.035, 'a87ae0', emit=0.9)


def n19_raven():
    ball(0, 0.15, 1.1, 0.6, '23202e', squash=0.95, sub=3)
    ball(0, -0.28, 1.68, 0.42, '2c2838', sub=3)
    rod((0, -0.62, 1.66), (0, -1.15, 1.46), 0.2, 'e8a82c', r2=0.012, seg=6)
    eyes(1.8, size=0.1, gap=0.36, glow='ff3a2a', y=-0.66, brow='0c0a12')
    wings(0, 0.3, 1.35, 1.45, '2c2442', spread=0.32, thick=0.08)
    wings(0, 0.42, 1.15, 1.15, '3d3160', spread=0.3, thick=0.07)
    for dx in (-0.3, 0.0, 0.3):
        rod((dx * 0.5, 0.55, 0.9), (dx * 1.5, 1.25, 0.45), 0.13, '23202e', r2=0.02)
    for s in (-1, 1):
        rod((s * 0.22, 0.0, 0.62), (s * 0.28, -0.15, 0.22), 0.07, 'e8a82c')
        for d in (-0.14, 0.0, 0.14):
            rod((s * 0.28, -0.15, 0.22), (s * 0.28 + d, -0.38, 0.1), 0.035, 'e8a82c', r2=0.006)
    for i in range(3):
        cyl((i - 1) * 0.14, -0.2, 2.02, 0.08, 0.34 - abs(i - 1) * 0.1, '3d3160', r2=0.004, seg=5)


def n19_oni():
    ball(0, 0.1, 1.45, 0.92, 'a8241c', squash=1.05, sub=3)
    ball(0, 0.38, 1.45, 0.9, '2c1c30', squash=1.08, sub=3)
    for s in (-1, 1):
        rod((s * 0.45, -0.35, 2.12), (s * 0.88, -0.4, 2.68), 0.2, 'f2e6c8', r2=0.09)
        rod((s * 0.88, -0.4, 2.68), (s * 0.78, -0.45, 3.0), 0.09, 'f2e6c8', r2=0.006)
        ball(s * 0.34, -0.74, 1.66, 0.19, 'ffd23c', squash=0.72, emit=1.4)
        ball(s * 0.33, -0.9, 1.65, 0.07, '1c0804')
        rod((s * 0.68, -0.72, 2.04), (s * 0.1, -0.86, 1.74), 0.085, '1c0c10')
        rod((s * 0.34, -0.8, 0.92), (s * 0.42, -0.98, 1.34), 0.1, 'fdf6e0', r2=0.006)
    ball(0, -0.88, 1.38, 0.16, '8a1c14')
    mouth(0.98, w=0.8, h=0.26, y=-0.72, teeth=6)
    for i, (x, z, r) in enumerate([(-0.7, 0.55, .3), (0.75, 0.6, .26), (0.0, 0.38, .34), (-1.15, 0.9, .18), (1.2, 1.0, .2)]):
        ball(x, 0.1, z, r, '6a3a9a', jitter=0.2, seed=i, emit=0.35)
    bat(-1.5, -0.2, 2.1, 0.55)
    bat(1.55, -0.1, 1.75, 0.48)


# ---------- 20 Święta krucjata ----------
def sun_mark(x, y, z, r, col='ffd23c'):
    rod((x, y, z), (x, y - 0.05, z), r, col, seg=18, emit=0.7)
    for i in range(8):
        a = i * math.pi / 4
        rod((x + math.sin(a) * r * 1.25, y - 0.03, z + math.cos(a) * r * 1.25), (x + math.sin(a) * r * 2.1, y - 0.03, z + math.cos(a) * r * 2.1), r * 0.24, col, r2=0.006, emit=0.7)


def n20_swarm():
    wings(0, 0.1, 0.75, 0.7, 'f8f6ee', spread=0.24)
    ball(0, 0, 0.62, 0.42, 'ffe27a', sub=3, emit=0.85)
    eyes(0.82, size=0.12, gap=0.32, y=-0.42, brow='8a5a10')
    halo(0, 0.25, 1.52, 0.3)
    flame(0, 0.05, 0.02, k=0.75, outer='ffb020', inner='fff2a0', glow=False)


def n20_shield():
    char('Paladin', r=('adv', 'sword_1handed'))
    x, y = -0.34, -0.82
    pts = [(-0.58, 1.55), (-0.3, 1.66), (0, 1.72), (0.3, 1.66), (0.58, 1.55), (0.56, 0.55), (0.36, 0.22), (0, 0.02), (-0.36, 0.22), (-0.56, 0.55)]
    plate(x, y, 0.0, pts, 0.12, 'c9962a')
    plate(x, y - 0.075, 0.0, [(a * 0.84, 0.87 + (b - 0.87) * 0.86) for a, b in pts], 0.04, 'efe8d8')
    sun_mark(x, y - 0.11, 0.98, 0.17)


def n20_bell():
    legs(0.55, gap=0.8, col='7a5a1c', rad=0.12, shoe='4a3610')
    gold = shiny('e0a828', 0.7, 0.32)
    cyl(0, 0, 0.5, 1.05, 0.22, 'e0a828', r2=0.94, seg=22, mat=gold)
    cyl(0, 0, 0.7, 0.9, 1.15, 'e0a828', r2=0.58, seg=22, mat=gold)
    ball(0, 0, 1.83, 0.585, 'e0a828', half=True, sub=3, mat=gold)
    torus(0, 0, 0.72, 0.93, 0.06, 'fff0a0')
    torus(0, 0, 1.5, 0.69, 0.045, 'fff0a0')
    torus(0, 0, 2.52, 0.2, 0.075, 'b8860c', rx=math.pi / 2)
    rod((0, -0.2, 0.7), (0.25, -0.7, 0.3), 0.07, '7a5a1c')
    ball(0.28, -0.74, 0.27, 0.2, 'b8860c', mat=gold)
    eyes(1.42, size=0.15, gap=0.46, y=-0.72)
    mouth(1.02, w=0.55, h=0.17, y=-0.82, teeth=5)
    arms(1.35, 0.76, col='7a5a1c', hand='ffd23c')
    for s in (-1, 1):
        for i, r in enumerate((0.28, 0.45, 0.62)):
            for j in range(6):
                a, b = math.radians(-35 + j * 14), math.radians(-35 + (j + 1) * 14)
                rod((s * (1.15 + r * math.cos(a)), -0.1, 1.75 + r * math.sin(a)), (s * (1.15 + r * math.cos(b)), -0.1, 1.75 + r * math.sin(b)), 0.028, 'fff2a0', emit=1.0)


def n20_angel():
    wings(0, 0.5, 1.75, 1.55, 'fbf8ee', spread=0.28, thick=0.09)
    wings(0, 0.55, 1.25, 1.05, 'efe6d0', spread=0.28, thick=0.07)
    a = char('Paladin_with_Helmet', pose='Idle_A', tint='fff2c8', r=('adv', 'sword_2handed'))
    halo(a['head'].x, a['head'].y + 0.45, a['head'].z + 1.9, 0.48)
    for i, (x, z, r) in enumerate([(-0.5, -0.12, .16), (0.45, -0.2, .13), (0.0, -0.28, .18)]):
        ball(x, 0.0, z, r, 'fff2a0', emit=1.1)


def n20_wagon():
    box(0, 0, 0.42, 1.9, 1.25, 0.3, '8a5a32')
    box(0, 0, 0.72, 2.0, 1.35, 0.1, 'c9962a')
    box(0, -0.64, 0.48, 1.7, 0.06, 0.2, 'efe8d8')
    for s in (-1, 1):
        for yy in (-0.4, 0.5):
            wheel(s * 1.08, yy, 0.38, 0.38, '6b4128', yaw=math.pi / 2)
    cyl(0, 0.2, 0.82, 0.07, 2.35, '7a5a1c', seg=8)
    cloth(0, 0.08, 2.95, 1.3, 1.35, 'f4eee0', stripe='c9962a')
    sun_mark(0, 0.02, 2.3, 0.2)
    ball(0, 0.2, 3.24, 0.15, 'ffd23c', emit=0.8)
    for x in (-0.78, -0.45, 0.45, 0.78):
        cyl(x, -0.42, 0.82, 0.09, 0.4 if abs(x) > 0.6 else 0.52, 'efe6c8', seg=8)
        flame(x, -0.42, 1.22 if abs(x) > 0.6 else 1.34, k=0.75, glow=False)
    eyes(0.62, size=0.13, gap=0.5, glow='ffd23c', y=-0.68, brow='4a3010')
    for s in (-1, 1):
        rod((s * 0.35, -0.68, 0.48), (s * 0.55, -1.15, 0.26), 0.07, 'c9962a', r2=0.01)


# ---------- skład frakcji ----------
def OLD(f, i, h=None, turn=None):
    fn, oh, ot = FRAKCJE[f - 1][i]
    return (fn, h or oh, ot if turn is None else turn)


def NEW(fn, h, turn=-16, lift=0.0):
    return (fn, h, turn, lift)


# kolejność ról: Zwykły, Szybki, Opancerzony, Rój, Tarczownik, boss fali 5, 10, 15, 20
PELNE = {
    1: [('Dyniak', OLD(1, 0)), ('Strach na wróble', OLD(1, 2, 1.95)), ('Dyniowy parobek', OLD(1, 1, 2.25)),
        ('Dynik', NEW(n1_swarm, 1.15)), ('Grabarz', NEW(n1_shield, 1.95, -10)),
        ('Dyniowy pająk', NEW(n1_spider, 2.1)), ('Dyniowy upiór', NEW(n1_wraith, 2.85, -14, 0.3)), ('Furmanka dyń', NEW(n1_cart, 2.55, -30)), ('Król Dyń', OLD(1, 3, 3.4))],
    2: [('Widz', OLD(2, 0)), ('Kurier sygnału', OLD(2, 1, 1.75)), ('Blaszany odbiornik', OLD(2, 2, 2.2)),
        ('Myszka', NEW(n2_swarm, 1.05, -34)), ('Klawiaturnik', NEW(n2_shield, 1.95, -10)),
        ('Zawieszony komputer', NEW(n2_frozen, 2.7)), ('Latający ekran', NEW(n2_drone, 1.9, -14, 0.65)), ('Wieża monitorów', NEW(n2_tower, 3.15)), ('Pan Automat', OLD(2, 3, 3.4))],
    3: [('Krzesło zbój', OLD(3, 0)), ('Lampa biegaczka', OLD(3, 1, 2.1)), ('Fotel osiłek', OLD(3, 2, 1.95)),
        ('Kubek', NEW(n3_swarm, 1.05)), ('Stołek z blatem', NEW(n3_shield, 1.85, -12)),
        ('Leniwa kanapa', NEW(n3_sofa, 2.05)), ('Fotel biurowy', NEW(n3_office, 2.5, -18)), ('Komoda matka', NEW(n3_dresser, 2.55)), ('Wielki regał', OLD(3, 3, 3.3))],
    4: [('Burger rozbójnik', OLD(4, 0)), ('Lodowy sprinter', OLD(4, 1, 1.95)), ('Gar gulaszu', OLD(4, 2, 2.0)),
        ('Pomidorek', NEW(n4_swarm, 1.1)), ('Keczup z pizzą', NEW(n4_shield, 1.95, -10)),
        ('Lodomat', NEW(n4_icemachine, 2.65)), ('Latająca pizza', NEW(n4_flypizza, 1.85, -12, 0.5)), ('Piekielna kuchenka', NEW(n4_stove, 2.7)), ('Lodówka pożeraczka', OLD(4, 3, 3.4))],
    5: [('Zły bałwan', OLD(5, 0)), ('Pierniczek', OLD(5, 2)), ('Paczka niespodzianka', OLD(5, 1, 2.1)),
        ('Śnieżka', NEW(n5_swarm, 1.1)), ('Elf z ciastkiem', NEW(n5_shield, 1.95, -10)),
        ('Król śniegu', NEW(n5_snowking, 2.8)), ('Rozpędzone sanie', NEW(n5_sled, 2.2, -38)), ('Ekspres prezentów', NEW(n5_train, 2.4, -48)), ('Wściekła choinka', OLD(5, 3, 3.4))],
    6: [('Krzakor', OLD(6, 0)), ('Suchodrzew', OLD(6, 1, 2.05)), ('Kamienny strażnik', OLD(6, 2, 2.25)),
        ('Kiełek', NEW(n6_swarm, 1.15)), ('Pniak tarczownik', NEW(n6_shield, 1.85, -10)),
        ('Bagienna wierzba', NEW(n6_willow, 2.9)), ('Leśny rogacz', NEW(n6_stag, 2.8, -42)), ('Stara karpa', NEW(n6_oldstump, 2.55)), ('Pradawny dąb', OLD(6, 3, 3.5))],
    12: [('Księga kłapacz', OLD(12, 0)), ('Widmowa torba', OLD(12, 1, 1.75)), ('Przeklęte lustro', OLD(12, 2, 2.25)),
         ('Zła świeczka', NEW(n12_swarm, 1.25)), ('Chodząca trumna', NEW(n12_coffin, 2.1, -12)),
         ('Stary zegar', NEW(n12_clock, 3.0)), ('Zjawa w łańcuchach', NEW(n12_wraith, 2.5, -12, 0.45)), ('Czarna księga', NEW(n12_necro, 2.7, -14, 0.3)), ('Nawiedzony dwór', OLD(12, 3, 3.4))],
    17: [('Czarownica', OLD(17, 0)), ('Kronikarka', OLD(17, 1, 1.9)), ('Żywy kocioł', OLD(17, 2, 2.1)),
         ('Żabka', NEW(n17_swarm, 1.05)), ('Strażnik runy', NEW(n17_shield, 1.95, -10)),
         ('Ropucha w kapeluszu', NEW(n17_toad, 2.6)), ('Wiedźma na miotle', NEW(n17_flying, 2.0, -24, 0.55)), ('Chata na kurzej łapce', NEW(n17_hut, 3.1)), ('Arcywiedźma', OLD(17, 3, 3.4))],
    19: [('Zakapturzony', OLD(19, 1)), ('Ninja', OLD(19, 0, 1.8)), ('Dymny zbój', OLD(19, 2, 2.2)),
         ('Nietoperz', NEW(n19_swarm, 0.85, -14, 0.35)), ('Kolczasty strażnik', NEW(n19_shield, 1.95, -10)),
         ('Pająk cienia', NEW(n19_spider, 2.1)), ('Czarny kruk', NEW(n19_raven, 2.35, -28, 0.4)), ('Maska demona', NEW(n19_oni, 2.7, -12, 0.3)), ('Mistrz klanu', OLD(19, 3, 3.3))],
    20: [('Rycerz', OLD(20, 0)), ('Kapłan', OLD(20, 1, 1.85)), ('Paladyn', OLD(20, 2, 2.2)),
         ('Skrzydlata iskra', NEW(n20_swarm, 1.2, -14, 0.3)), ('Pawężnik', NEW(n20_shield, 2.0, -10)),
         ('Wielki dzwon', NEW(n20_bell, 2.7)), ('Skrzydlaty rycerz', NEW(n20_angel, 2.7, -14, 0.5)), ('Wóz chorążych', NEW(n20_wagon, 2.8, -24)), ('Złoty Kolos', OLD(20, 3, 3.5))],
}
