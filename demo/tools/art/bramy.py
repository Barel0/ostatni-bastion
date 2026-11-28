# Bramy 8 frakcji (zaakceptowane szkice B1–B8). Wymiary pól jak w grze.

CELLBU = 1.875
PX = CELLBU                                  # filar: jedna kratka w bok od środka drogi
PY = CELLBU / math.sin(EL)                   # w głąb: na ekranie też jedna kratka


def ground_start():
    return set(bpy.context.scene.objects)


def ground_end(before):
    """oznacza wszystko dodane od ground_start() jako warstwę na drodze"""
    for ob in bpy.context.scene.objects:
        if ob not in before and ob.type == 'MESH':
            ob['ground'] = 1


class Orient:
    """vert: droga pionowa (przęsło wzdłuż x); inaczej droga pozioma (przęsło wzdłuż y)."""
    def __init__(self, vert):
        self.v = vert
        self.D = PX if vert else PY
        self.span = 2 * self.D - 1.0
        self.pillars = [(-self.D, 0.0), (self.D, 0.0)] if vert else [(0.0, self.D), (0.0, -self.D)]
        self.inner = self.D - 0.55           # wewnętrzna krawędź filara

    def p(self, u, v=0.0, z=0.0):            # u wzdłuż przęsła, v w poprzek
        return (u, v, z) if self.v else (v, u, z)

    def box(self, u, v, z, lu, lv, lz, col, **k):
        x, y, _ = self.p(u, v)
        return box(x, y, z, lu if self.v else lv, lv if self.v else lu, lz, col, **k)

    def rod(self, a, b, r, col, **k):
        return rod(self.p(*a), self.p(*b), r, col, **k)


def glass(col, alpha=0.45, emit=0.9):
    key = ('glass', col, alpha, emit)
    if key not in MATS:
        m = glowmat(col, emit).copy()
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        b.inputs['Alpha'].default_value = alpha
        if hasattr(m, 'surface_render_method'):
            m.surface_render_method = 'BLENDED'
        else:
            m.blend_method = 'BLEND'
        MATS[key] = m
    return MATS[key]


def disc(x, y, z, r, col, mat=None, emit=0.0, h=0.012, seg=24):
    return cyl(x, y, z, r, h, col, seg=seg, mat=mat, emit=emit)


def zigzag(pts, r=0.045, col='fff06a'):
    for a, b in zip(pts, pts[1:]):
        rod(a, b, r, col, seg=5, emit=1.9)
    for p in pts:
        ball(p[0], p[1], p[2], r * 1.15, col, emit=1.9, sub=1)


def arc(o, half, z0, rise, n=10, v=0.0):
    """punkty łuku nad drogą (w układzie przęsła)"""
    return [(-half + 2 * half * i / n, v, z0 + rise * math.sin(math.pi * i / n)) for i in range(n + 1)]


def chain(a, b, col='8d9099', r=0.045):
    a, b = V3(a), V3(b)
    n = max(2, int((b - a).length / (r * 1.8)))
    for i in range(n + 1):
        q = a.lerp(b, i / n)
        torus(q.x, q.y, q.z, r, r * 0.3, col, rx=math.pi / 2 if i % 2 else 0.0, ry=0.0 if i % 2 else math.pi / 2, n=10, m=4)


# ================================================================ 1. KRÓLEWSKA KORONA: włócznie i krata
def b_crown(o, down=False):
    for x, y in o.pillars:
        box(x, y, 0, 1.24, 1.14, 0.16, KT)
        box(x, y, 0.16, 1.08, 0.98, 1.72, KS)
        box(x, y, 1.88, 1.26, 1.16, 0.14, KT)
        for a in (-0.48, 0.0, 0.48):
            box(x + a, y - 0.5, 2.02, 0.24, 0.18, 0.2, KS)
            box(x + a, y + 0.5, 2.02, 0.24, 0.18, 0.2, KS)
        cyl(x, y, 2.02, 0.5, 0.66, KB, r2=0.0, seg=4, rz=math.pi / 4)
        torus(x, y, 2.07, 0.4, 0.028, KG)
        flag(x, y, 2.62, '4b8fe2', 0.36, 0.75)
        cloth(x, y - 0.52, 1.52, 0.42, 0.92, '3f77c9', cross=KG)
    half = o.inner
    o.box(0, 0, 1.78, 2 * half + 0.1, 0.62, 0.34, KS)
    o.box(0, 0, 2.12, 2 * half + 0.1, 0.7, 0.07, KT)
    n = max(4, int(2 * half / 0.42))
    for i in range(n + 1):
        u = -half + 2 * half * i / n
        for v in (-0.3, 0.3):
            o.box(u, v, 2.19, 0.18, 0.12, 0.18, KS)
    # włócznie wychylone z mostu w obie strony drogi
    for i, u in enumerate((-half * 0.62, 0.0, half * 0.62)):
        for s in (-1, 1):
            a, b = (u, 0.14 * s, 2.42), (u, 0.76 * s, 1.74)
            o.rod(a, b, 0.032, '8a5a32')
            d = (V3(o.p(*b)) - V3(o.p(*a))).normalized()
            tip = V3(o.p(*b))
            rod(tip, tip + d * 0.22, 0.07, 'e6ebf0', r2=0.0, seg=4)
    # krata: w górze widać same zęby, opuszczona sięga ziemi
    bot = 0.04 if down else 1.5
    k = int(2 * half / 0.34)
    for i in range(k + 1):
        u = -half + 0.08 + (2 * half - 0.16) * i / k
        o.box(u, 0, bot + 0.16, 0.085, 0.085, 1.78 - bot - 0.16, '41444d')
        a = V3(o.p(u, 0, bot + 0.18))
        rod(a, a + V3((0, 0, -0.2)), 0.07, 'aab2bc', r2=0.0, seg=4)
    for z in ([0.5, 1.0, 1.5] if down else [1.62]):
        o.box(0, 0, z, 2 * half, 0.1, 0.08, '41444d')
    # korona na środku mostu
    x, y, _ = o.p(0, 0)
    cyl(x, y, 2.36, 0.34, 0.16, KG, r2=0.38, seg=8, mat=shiny(KG))
    for i in range(6):
        a = 2 * math.pi * i / 6 + 0.3
        spike(x + 0.31 * math.cos(a), y + 0.31 * math.sin(a), 2.5, 0.09, 0.3, KG, seg=4)
        ball(x + 0.31 * math.cos(a), y + 0.31 * math.sin(a), 2.82, 0.045, 'f4f7fa', sub=1)
    ball(x, y - 0.36, 2.45, 0.065, '3f77c9', emit=0.6, sub=1)


# ================================================================ 2. LEŚNE BRACTWO: łucznicy i znacznik
def b_forest(o):
    for i, (x, y) in enumerate(o.pillars):
        trunk(x, y, 0, 0.44, 1.9, roots=6, rr=0.95)
        cyl(x, y, 1.86, 0.5, 0.12, LW2, r2=0.64, seg=9)
        side = -1 if (x < 0 or y < 0) else 1
        for k, (dx, dy, z, r) in enumerate([(side * 0.18, 0.36, 2.72, 0.46), (side * 0.46, 0.12, 2.42, 0.3), (side * -0.14, 0.42, 2.44, 0.3)]):
            leaves(x + dx, y + dy, z, r, k + i)
        rod((x, y + 0.2, 1.9), (x + side * 0.2, y + 0.36, 2.55), 0.1, LW, r2=0.06)
        torus(x, y, 0.9, 0.43, 0.05, 'c99a58', mat=flat('c99a58'))
        cloth(x, y - 0.5, 1.5, 0.34, 0.72, '3f8a37', stripe=LC)
        ball(x - side * 0.34, y - 0.42, 1.68, 0.09, 'ffd85a', emit=1.3, sub=1)
        light(x - side * 0.34, y - 0.7, 1.6, 'ffc04a', 3)
    half = o.inner + 0.15
    # pomost z desek z poręczą
    n = int(2 * half / 0.24)
    for i in range(n):
        u = -half + 2 * half * (i + 0.5) / n
        o.box(u, 0, 1.9, 2 * half / n * 0.9, 0.8, 0.09, '9a663c' if i % 2 else '86552f')
    for v in (-0.38, 0.38):
        for i in range(7):
            u = -half + 2 * half * i / 6
            o.rod((u, v, 1.98), (u, v, 2.34), 0.035, '6b4128')
        o.rod((-half, v, 2.34), (half, v, 2.34), 0.04, 'c99a58')
        o.rod((-half, v, 2.16), (half, v, 2.16), 0.022, 'c99a58')
    # łuki napięte w obie strony drogi
    for u in (-half * 0.52, half * 0.52):
        for s in (-1, 1):
            grip = V3(o.p(u, 0.34 * s, 2.42))
            out = V3(o.p(u, 1.0 * s, 2.26)) - V3(o.p(u, 0.34 * s, 2.42))
            along_ = V3(o.p(1, 0, 0)) - V3(o.p(0, 0, 0))
            tips = [grip - along_ * 0.34 - out.normalized() * 0.12, grip + out.normalized() * 0.1, grip + along_ * 0.34 - out.normalized() * 0.12]
            rod(tips[0], tips[1], 0.036, 'e0b46a', seg=6)
            rod(tips[1], tips[2], 0.036, 'e0b46a', seg=6)
            rod(tips[0], tips[2], 0.008, 'eee6d0', seg=4)
            arrow(grip - out.normalized() * 0.12, grip + out * 0.8, feather='7bd35a', head='f4f7fa', r=0.022)
    # tarcza-znacznik zawieszona pod pomostem
    x, y, _ = o.p(0, 0)
    for s in (-1, 1):
        o.rod((s * 0.2, 0, 1.9), (s * 0.15, 0, 1.78), 0.015, 'e8d9a8', seg=4)
    for k, (r, col) in enumerate([(0.24, 'f4efe4'), (0.18, 'c62f2f'), (0.12, 'f4efe4'), (0.06, 'c62f2f')]):
        rod((x, y - 0.0 - 0.02 * k, 1.64), (x, y - 0.06 - 0.02 * k, 1.64), r, col, seg=20)
    arrow((x + 0.26, y - 0.32, 1.8), (x + 0.04, y - 0.14, 1.66), feather='7bd35a', r=0.016)


# ================================================================ 3. ZŁOTA GILDIA: rogatka z mytem
def b_guild(o):
    for i, (x, y) in enumerate(o.pillars):
        box(x, y, 0, 1.28, 1.16, 0.14, GT)
        box(x, y, 0.14, 1.04, 0.94, 1.22, 'e8d9b4')
        for a in (-0.54, 0.54):
            for b in (-0.46, 0.46):
                cyl(x + a, y + b, 0.14, 0.085, 1.22, 'efe9dc', seg=8)
        box(x, y, 1.36, 1.3, 1.18, 0.14, GS)
        torus(x, y, 1.54, 0.52, 0.045, GG, mat=shiny(GG))
        ball(x, y, 1.5, 0.52, GG, squash=0.92, mat=shiny(GG), sub=3, half=True)
        cyl(x, y, 1.95, 0.07, 0.3, GG, r2=0.0, seg=6, mat=shiny(GG))
        # okienko celnika z markizą
        box(x, y - 0.48, 0.62, 0.46, 0.05, 0.42, '3a2616')
        box(x, y - 0.47, 0.64, 0.34, 0.05, 0.3, 'ffd76a', emit=0.9)
        box(x, y - 0.56, 0.58, 0.6, 0.22, 0.07, '7a4a28')
        for k in range(5):
            box(x - 0.24 + 0.12 * k, y - 0.58, 1.08, 0.12, 0.24, 0.09, 'c62f2f' if k % 2 else 'f4efe4')
        coins(x - 0.46, y - 0.66, 0.0, 6 - 2 * i)
        coins(x - 0.26, y - 0.72, 0.0, 3)
        ball(x + 0.42, y - 0.64, 0.2, 0.22, 'a9844e', squash=0.9, sub=2)
        cyl(x + 0.42, y - 0.64, 0.36, 0.07, 0.1, '7a5a30', r2=0.1, seg=8)
    half = o.inner + 0.05
    # szlaban w pasy z przeciwwagą
    n = 9
    for i in range(n):
        u = -half + 2 * half * (i + 0.5) / n
        o.rod((u - half / n, -0.12, 1.5), (u + half / n, -0.12, 1.5), 0.095, 'ffc61a' if i % 2 else '241c14', seg=10)
    o.rod((-half - 0.06, -0.12, 1.5), (-half + 0.08, -0.12, 1.5), 0.18, '5a3a22', seg=10)
    # górny gzyms ze złotym brzegiem
    o.box(0, 0.12, 1.94, 2 * half + 0.1, 0.26, 0.2, '6a3f22')
    for z in (1.9, 2.14):
        o.box(0, 0.12, z, 2 * half + 0.14, 0.32, 0.045, GG, mat=shiny(GG))
    for k in range(5):
        u = -half * 0.8 + 0.4 * half * k
        x_, y_, _ = o.p(u, -0.03)
        rod((x_, y_ - 0.0, 2.04), (x_, y_ - 0.03, 2.04), 0.07, GG, seg=12, mat=shiny(GG))
    for s in (-1, 1):
        o.rod((s * half, 0.12, 1.42), (s * half, 0.12, 1.92), 0.07, '7a4a28')
    # wielka moneta na szczycie i wiszące szalki
    x, y, _ = o.p(0, 0.12)
    box(x, y, 2.2, 0.2, 0.2, 0.14, '7a4a28')
    rod((x, y + 0.08, 2.74), (x, y - 0.08, 2.74), 0.46, GG, seg=22, mat=shiny(GG))
    rod((x, y - 0.08, 2.74), (x, y - 0.1, 2.74), 0.34, 'ffe27a', seg=22, mat=shiny('ffe27a'))
    box(x, y - 0.11, 2.56, 0.07, 0.02, 0.36, 'b8782a')
    for dz in (0.1, -0.04):
        box(x, y - 0.115, 2.74 + dz, 0.26, 0.02, 0.055, 'b8782a')
    o.rod((-0.62, -0.18, 1.86), (0.62, -0.18, 1.86), 0.035, 'b8782a')
    for s in (-1, 1):
        a = o.p(s * 0.62, -0.18, 1.86)
        for d in (-0.14, 0.14):
            rod(a, o.p(s * 0.62 + d, -0.18, 1.55), 0.01, 'e8d9a8', seg=4)
        q = o.p(s * 0.62, -0.18, 1.52)
        cyl(q[0], q[1], q[2], 0.19, 0.045, GG, r2=0.21, seg=12, mat=shiny(GG))
        coins(q[0], q[1], q[2] + 0.04, 3, 0.07)


# ================================================================ 4. CZERWONY ZAKON: kurtyna piorunów
def b_order(o):
    tips = []
    for x, y in o.pillars:
        cyl(x, y, 0, 0.7, 0.16, ZT, seg=8)
        cyl(x, y, 0.16, 0.54, 1.46, ZW, r2=0.46, seg=8)
        cyl(x, y, 1.62, 0.6, 0.12, ZT, seg=8)
        merlons(x, y, 1.74, 0.52, ZW, 8, 0.15)
        cyl(x, y, 1.74, 0.42, 0.62, ZR, r2=0.1, seg=8)
        torus(x, y, 1.8, 0.4, 0.03, ZG, mat=shiny(ZG))
        # złoty piorunochron z kulą
        rod((x, y, 2.3), (x, y, 2.86), 0.035, ZG, mat=shiny(ZG))
        for z in (2.5, 2.64):
            torus(x, y, z, 0.12, 0.022, ZG, mat=shiny(ZG))
        ball(x, y, 2.96, 0.17, 'fff58a', emit=1.7, sub=2)
        light(x, y - 0.3, 2.96, 'ffe14a', 6)
        cloth(x, y - 0.58, 1.34, 0.36, 0.86, ZR, stripe=ZG, cross='f4efe4')
        brazier(x + (0.5 if x >= 0 else -0.5), y - 0.58, 0.0, 0.55, glow=False)
        tips.append((x, y, 2.96))
    half = o.inner + 0.1
    pts = arc(o, half, 1.5, 0.5, 9)
    for a, b in zip(pts, pts[1:]):
        o.rod(a, b, 0.14, ZW, seg=4)
    for i in (1, 3, 6, 8):
        a = pts[i]
        o.rod(a, (a[0], a[1], a[2] + 0.2), 0.045, ZG, mat=shiny(ZG))
    x, y, _ = o.p(0, 0)
    box(x, y, 1.98, 0.24, 0.24, 0.2, ZT)
    holy_cross(x, y, 2.14, 0.56, t=0.11)
    # kurtyna: błyskawica między kulami i trzy w dół, na drogę
    a0, a1 = o.p(-o.D, 0, 2.96), o.p(o.D, 0, 2.96)
    zig = [a0]
    for i, (f, dz, dv) in enumerate([(0.14, -0.2, -0.1), (0.28, 0.12, 0.08), (0.4, -0.26, -0.06), (0.5, 0.06, 0.0), (0.6, -0.24, 0.08), (0.72, 0.14, -0.08), (0.86, -0.18, 0.1)]):
        zig.append(o.p(-o.D + 2 * o.D * f, dv, 2.8 + dz))
    zig.append(a1)
    zigzag(zig, 0.036)
    light(x, y - 0.6, 1.2, 'ffe14a', 10)


# ================================================================ 5. CZARNA CYTADELA: umarli wstają
def b_citadel(o):
    for x, y in o.pillars:
        cyl(x, y, 0, 0.7, 0.2, CD2, r2=0.6, seg=6)
        cyl(x, y, 0.2, 0.5, 1.5, CD, r2=0.34, seg=6)
        cyl(x, y, 1.7, 0.34, 0.14, CD2, r2=0.52, seg=6)
        for i in range(5):
            a = math.radians(72 * i + 20)
            spike(x + 0.44 * math.cos(a), y + 0.44 * math.sin(a), 1.82, 0.11, 0.66, '1d1b26', tx=-math.sin(a) * 0.4, ty=math.cos(a) * 0.4)
        flame(x, y, 1.94, 1.25, glow=False, **GHOST)
        light(x, y - 0.3, 2.2, '30e6a0', 5)
        windows(x, y, 0.8, 0.46, col=CGL, angles=(270,), wd=0.12, ht=0.34, emit=1.3)
        skull_at(x, y - 0.56, 0.12, 0.36)
        soul_eyes(x, y - 0.83, 0.37, 0.065)
        for dx in (-0.5, 0.52):
            spike(x + dx, y + 0.2, 0.0, 0.12, 0.9, '332f40', ty=dx * 0.5)
    half = o.inner + 0.12
    for v, rise, r in [(-0.16, 0.66, 0.085), (0.2, 0.52, 0.07)]:
        pts = arc(o, half, 1.52, rise, 8, v)
        for a, b in zip(pts, pts[1:]):
            bone(o.p(*a), o.p(*b), r)
        for a in pts[1:-1:2]:
            spike(o.p(*a)[0], o.p(*a)[1], a[2] + 0.04, 0.05, 0.26, CB, seg=5)
    # wielka czaszka w zworniku
    x, y, _ = o.p(0, -0.16)
    skull_at(x, y - 0.06, 1.92, 0.82)
    soul_eyes(x, y - 0.46, 2.28, 0.15, 0.072)
    for s in (-1, 1):
        spike(x + s * 0.34, y - 0.02, 2.5, 0.12, 0.34, CB, ty=s * 1.1, r2=0.075)
        spike(x + s * 0.62, y - 0.02, 2.66, 0.08, 0.44, 'cfc5a8', ty=s * 0.3)
    light(x, y - 0.8, 2.0, '30e6a0', 12)
    for u in (-half * 0.66, half * 0.66):
        chain(o.p(u, -0.16, 1.9), o.p(u, -0.16, 1.55))
        q = o.p(u, -0.16, 1.3)
        skull_at(q[0], q[1], q[2], 0.26)
    # klątwa na drodze i kościane dłonie
    mark = ground_start()
    disc(*o.p(0, 0, 0.012), 0.86, '0f3a2c', seg=20)
    torus(*o.p(0, 0, 0.04), 0.82, 0.025, CGL, mat=glowmat(CGL, 1.1))
    for u, v in [(-0.5, 0.36), (0.42, -0.4), (0.1, 0.5)]:
        px, py, _ = o.p(u, v)
        rod((px, py, 0.0), (px + 0.03, py, 0.22), 0.04, CB, seg=5)
        for k in (-2, -1, 0, 1, 2):
            rod((px + 0.03, py, 0.22), (px + 0.03 + k * 0.065, py - 0.02, 0.42 - abs(k) * 0.04), 0.022, CB, r2=0.01, seg=5)
    ground_end(mark)
    for i, (u, v, z) in enumerate([(-0.4, -0.2, 1.3), (0.34, 0.1, 1.45), (0.0, -0.3, 1.6), (0.55, -0.35, 1.2)]):
        q = o.p(u, v, z)
        ball(q[0], q[1], q[2], 0.07 - 0.008 * i, '8affd0', emit=1.3, sub=1)


# ================================================================ 6. ZAMEK AKADEMII: portale
def b_academy(o):
    for x, y in o.pillars:
        cyl(x, y, 0, 0.7, 0.14, AT, seg=10)
        cyl(x, y, 0.14, 0.52, 0.66, AS, r2=0.4, seg=10)
        cyl(x, y, 0.8, 0.5, 0.1, 'f2c64a', seg=10, mat=shiny('f2c64a'))
        windows(x, y, 0.34, 0.48, col='ffe27a', angles=(270,), wd=0.13, ht=0.26, emit=1.0)
        cyl(x, y, 0.9, 0.28, 0.2, AS2, r2=0.14, seg=8)
        crystal(x, y, 1.28, 0.36, 1.42, '9a6cff', 0.85)
        torus(x, y, 1.9, 0.52, 0.036, 'f2c64a', rx=math.radians(16), ry=math.radians(10 if x >= 0 else -10))
        light(x, y - 0.5, 1.6, '9a6cff', 6)
        for dx, dz in [(-0.52, 0.4), (0.54, 0.62)]:
            crystal(x + dx, y - 0.2, dz, 0.09, 0.34, AC, 1.0)
    half = o.inner + 0.1
    pts = arc(o, half, 1.66, 0.84, 11)
    for i, a in enumerate(pts):
        if i in (0, len(pts) - 1):
            continue
        q = o.p(*a)
        box(q[0], q[1], q[2] - 0.13, 0.31, 0.31, 0.25, AS if i % 2 else AS2, rz=i * 0.2)
    for a, b in zip(pts, pts[1:]):
        o.rod(a, b, 0.04, 'c58bff', seg=5, emit=1.3)
    # portal: pierścień w poprzek drogi z wirującą taflą
    R = min(0.66, half - 0.2)
    x, y, _ = o.p(0, 0)
    cz = 1.66
    tilt = math.radians(54)                       # płaszczyzna prostopadła do patrzenia kamery
    torus(x, y, cz, R, 0.075, 'f2c64a', rx=tilt, n=36)
    torus(x, y, cz, R * 0.82, 0.03, AC, mat=glowmat(AC, 1.2), rx=tilt, n=36)
    C = V3((x, y, cz))
    axis = V3((0.0, -math.cos(EL), math.sin(EL)))         # w stronę kamery
    rod(C - axis * 0.012, C + axis * 0.012, R * 0.8, '7a42c8', seg=30, mat=glass('9a5cf0', 0.34, 0.9))
    for arm in range(3):
        sp = []
        for k in range(14):
            t = k / 13
            ang = 2 * math.pi * (arm / 3 + t * 0.75)
            sp.append(C + V3((1, 0, 0)) * (R * 0.74 * t * math.cos(ang)) + UP * (R * 0.74 * t * math.sin(ang)) + axis * 0.05)
        for a_, b_ in zip(sp, sp[1:]):
            rod(a_, b_, 0.03, 'e4c8ff', seg=4, emit=1.5)
    q = C + axis * 0.08
    ball(q.x, q.y, q.z, 0.11, 'f4e8ff', emit=1.8, sub=2)
    crystal(x, y, 2.56, 0.17, 0.56, AC, 1.1)
    light(x, y - 0.8, cz, 'a070ff', 14)
    # krąg run na drodze
    mark = ground_start()
    disc(x, y, 0.012, 0.9, '3d3562', seg=28)
    torus(x, y, 0.04, 0.86, 0.025, 'c9a6ff', mat=glowmat('c9a6ff', 1.0), n=36)
    torus(x, y, 0.04, 0.6, 0.016, AC, mat=glowmat(AC, 1.0), n=30)
    ground_end(mark)


# ================================================================ 7. PIRACKA ZATOKA: kotwica i salwa
def b_pirates(o):
    for x, y in o.pillars:
        cyl(x, y, 0, 0.74, 0.04, '3f9fc4', seg=16)
        for a, b in [(-0.4, -0.34), (0.4, -0.34), (-0.4, 0.34), (0.4, 0.34)]:
            rod((x + a, y + b, 0.0), (x + a * 0.82, y + b * 0.82, 1.36), 0.11, PW2, seg=8)
        planks(x, y, 0.62, 0.9, 0.76, n=5)
        planks(x, y, 1.36, 1.14, 0.98, n=6)
        rail(x, y, 1.43, 1.06, 0.9, col=PD, h=0.24)
        for s in (-1, 1):
            rod((x + s * 0.4, y - 0.35, 0.16), (x - s * 0.33, y - 0.3, 1.22), 0.035, PD)
        for z in (0.34, 1.12):
            torus(x, y - 0.36, z, 0.1, 0.025, 'd9c188', rx=math.pi / 2)
        barrel(x + (0.2 if x >= 0 else -0.2), y - 0.04, 0.69, 0.17, 0.42)
        # armata na pomoście wycelowana w drogę
        tx, ty = (-1.0 if x > 0 else 1.0 if x < 0 else 0.0), (0.0 if x else (-1.0 if y > 0 else 1.0))
        base = V3((x - tx * 0.2, y - ty * 0.2, 1.68))
        mouth = V3((x + tx * 0.62, y + ty * 0.62, 1.66))
        cannon(base, mouth, 0.18, ring='c9962a')
        box(x - tx * 0.08, y - ty * 0.08, 1.43, 0.34, 0.34, 0.14, PD)
        skull_flag(x - (0.42 if x >= 0 else -0.42), y + 0.34, 1.43, 1.22, 1.05)
    half = o.inner + 0.1
    for s in (-1, 1):
        o.rod((s * o.D, 0.28, 1.4), (s * (half - 0.28), 0.28, 2.34), 0.1, PW)
    o.rod((-half, 0.28, 2.3), (half, 0.28, 2.3), 0.13, PW2, seg=9)
    for u in (-half * 0.72, -half * 0.36, half * 0.36, half * 0.72):
        o.rod((u, 0.28, 2.18), (u, 0.28, 2.44), 0.05, 'd9c188', seg=6)
    # postrzępiony czarny żagiel zwinięty na belce
    o.rod((-half * 0.8, 0.28, 2.46), (half * 0.8, 0.28, 2.46), 0.12, '252833', seg=8)
    # wielka kotwica na łańcuchach; zawsze przodem do kamery
    x, y, _ = o.p(0, 0.06)
    for s in (-1, 1):
        chain(o.p(s * 0.42, 0.24, 2.2), (x + s * 0.04, y, 1.96), r=0.055)
    # kotwica: zmniejszona (K) i podciągnięta tak, żeby wisiała nad głowami wrogów
    K = 0.68
    before = set(bpy.context.scene.objects)
    iron = shiny('5a606b', 0.6, 0.35)
    torus(x, y, 1.94, 0.14, 0.04, '5a606b', mat=iron, rx=math.pi / 2)
    rod((x, y, 1.82), (x, y, 0.74), 0.085, '5a606b', mat=iron)
    rod((x - 0.36, y, 1.66), (x + 0.36, y, 1.66), 0.065, '5a606b', mat=iron)
    for s in (-1, 1):
        ball(x + s * 0.38, y, 1.66, 0.085, 'c9962a', mat=shiny('c9962a'), sub=1)
        prev = (x, y, 0.72)
        for i in range(1, 6):
            a = math.radians(-90 + s * i * 19)
            cur = (x + 0.56 * math.cos(a), y, 1.28 + 0.56 * math.sin(a))
            rod(prev, cur, 0.08 - i * 0.006, '5a606b', mat=iron)
            prev = cur
        plate(prev[0], y, prev[2] - 0.04, [(-0.17, -0.02), (0.0, 0.05), (0.17, -0.02), (0.02, 0.34), (-0.02, 0.34)], 0.09, '8b939e', mat=shiny('8b939e', 0.6, 0.35))
    bpy.context.view_layer.update()
    pivot = V3((x, y, 2.16))
    for o_ in [o_ for o_ in bpy.context.scene.objects if o_ not in before]:
        o_.matrix_world = Matrix.Translation(pivot) @ Matrix.Scale(K, 4) @ Matrix.Translation(-pivot) @ o_.matrix_world
    mark = ground_start()
    for u, v in [(-0.62, -0.5), (0.56, 0.46)]:
        balls(*o.p(u, v, 0.0)[:2], 0.0, 0.09)
    ground_end(mark)


# ================================================================ 8. TWIERDZA-KUŹNIA: roztopiony metal
def b_forge(o):
    for i, (x, y) in enumerate(o.pillars):
        cyl(x, y, 0, 0.74, 0.18, FS2, seg=8)
        cyl(x, y, 0.18, 0.62, 1.32, FS, r2=0.5, seg=8)
        for z in (0.5, 1.2):
            torus(x, y, z, 0.6 - z * 0.075, 0.045, FC, mat=copper())
        cyl(x, y, 1.5, 0.58, 0.14, FI, seg=8)
        # drzwiczki pieca
        box(x, y - 0.57, 0.2, 0.42, 0.06, 0.46, FI)
        box(x, y - 0.6, 0.25, 0.3, 0.04, 0.32, 'ff8a1c', emit=1.5)
        for dx in (-0.09, 0.0, 0.09):
            box(x + dx, y - 0.625, 0.25, 0.03, 0.02, 0.32, FI)
        light(x, y - 0.9, 0.42, 'ff7a1c', 5)
        cyl(x, y + 0.12, 1.64, 0.24, 0.62, '6a5148', r2=0.19, seg=8)
        cyl(x, y + 0.12, 2.26, 0.27, 0.12, FI, seg=8)
        flame(x, y + 0.12, 2.38, 0.85, glow=False)
        smoke(x + 0.1, y + 0.2, 2.76, 0.7)
        gear(x - 0.28 if x <= 0 else x + 0.28, y - 0.56, 1.06, 0.27, FC, teeth=9)
    half = o.inner + 0.1
    o.box(0, 0.22, 1.86, 2 * half + 0.2, 0.34, 0.24, FI)
    for u in (-half * 0.7, 0.0, half * 0.7):
        o.box(u, 0.22, 1.84, 0.12, 0.4, 0.29, FC, mat=copper())
    pipe([o.p(-o.D + 0.3, 0.42, 1.36), o.p(-half * 0.7, 0.44, 2.28), o.p(half * 0.7, 0.44, 2.28), o.p(o.D - 0.3, 0.42, 1.36)], 0.09)
    # przechylony kocioł leje metal na drogę
    x, y, _ = o.p(0, -0.14)
    for s in (-1, 1):
        o.rod((s * 0.5, 0.16, 1.98), (s * 0.46, -0.14, 1.9), 0.05, FI)
    rod((x, y + 0.14, 2.08), (x, y - 0.2, 1.62), 0.3, FI, r2=0.46, seg=12)
    for k in (0.16, 0.78):
        a, b = V3((x, y + 0.14, 2.08)), V3((x, y - 0.2, 1.62))
        q = a.lerp(b, k)
        rr = 0.3 + 0.16 * k
        rod(q, q + (b - a).normalized() * 0.07, rr + 0.025, FC, seg=12, mat=copper())
    rod((x, y - 0.2, 1.62), (x, y - 0.23, 1.58), 0.39, 'ffa21c', seg=16, emit=1.6)
    stream = [(x, y - 0.34, 1.46), (x, y - 0.46, 1.1), (x, y - 0.5, 0.6), (x, y - 0.5, 0.05)]
    for i, (a, b) in enumerate(zip(stream, stream[1:])):
        rod(a, b, 0.13 - i * 0.012, 'ff8a1c', seg=8, emit=1.7)
        rod((a[0], a[1] - 0.07, a[2]), (b[0], b[1] - 0.07, b[2]), 0.05, 'ffe27a', seg=6, emit=1.9)
    mark = ground_start()
    for u, v, r in [(0.0, -0.56, 0.54), (-0.46, -0.36, 0.3), (0.4, -0.2, 0.34), (-0.1, 0.1, 0.32), (0.2, 0.46, 0.24)]:
        px, py, _ = o.p(u, v + 0.02)
        disc(px, py if o.v else py, 0.018, r, 'e8541a', emit=1.1, seg=14)
        disc(px, py, 0.034, r * 0.55, 'ffc83c', emit=1.5, seg=10)
    ground_end(mark)
    for u, v, z in [(-0.34, -0.7, 0.36), (0.36, -0.66, 0.5), (0.2, -0.8, 0.22), (-0.2, -0.6, 0.78), (0.28, -0.5, 1.0)]:
        q = o.p(u, v, z)
        ball(q[0], q[1], q[2], 0.04, 'ffd23c', emit=1.9, sub=1)
    light(x, y - 0.9, 0.5, 'ff7a1c', 16)



GATES = {'crown': b_crown, 'forest': b_forest, 'guild': b_guild, 'order': b_order, 'citadel': b_citadel, 'academy': b_academy, 'pirates': b_pirates, 'forge': b_forge}
