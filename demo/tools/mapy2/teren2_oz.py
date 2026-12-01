# Ozdoby, przeszkody i plot dla map z spec.py (wczytywane przez teren2.py).
ZD = {'winter': ['e8f0f8', 'd0dcec', 'b8c8dc'], 'kitchen': ['58a83a', '3f8a2c', '6ab848'], 'circus': ['ff5a7a', '4ab8ff', 'ffd23a'], 'screens': ['1c6a7a', '2a8a9a', '3aa8b8'],
      'night': ['5a6050', '6a705a', '4a5040'], 'aliens': ['a86a48', 'c0805a', '8a5238'], 'pumpkin': ['b8a040', 'c8b050', '9a8a34'], 'shadow': ['4a4e5a', '5a5e6a']}
M = dict(zdzbla=ZD.get(MOTYW, hexadd_lista(SP['tlo']['kolory'], 1.3)), kwiaty=['fff6d8', 'ffd23a', 'ff9ac0'], kamien=['8f897d', 'a39c8e', 'b3a894', '7f7a72'], mech='55801f',
         ziemia=SP['droga']['kolory'], zwir=['8f7a62', 'b7a188'])


def tokarka(profil, m, c=(0, 0, 0), seg=28, rz=0.0):
    """Bryla obrotowa wokol osi Z: profil = [(promien, wysokosc)]."""
    v, f = [], []
    n = len(profil)
    for i in range(seg):
        a = math.tau * i / seg
        for r, z in profil:
            v.append((c[0] + math.cos(a) * r, c[1] + math.sin(a) * r, c[2] + z))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1):
            f.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    o = obiekt('tok', v, f, m, smooth=True)
    return o


def pasy(c, r, h, kol1, kol2, n=10, z0=0.0):
    """Walec z pionowymi pasami (cyrk)."""
    for i in range(n):
        a0, a1 = math.tau * i / n, math.tau * (i + 1) / n
        v = [(c[0] + math.cos(a0) * r, c[1] + math.sin(a0) * r, c[2] + z0), (c[0] + math.cos(a1) * r, c[1] + math.sin(a1) * r, c[2] + z0),
             (c[0] + math.cos(a1) * r, c[1] + math.sin(a1) * r, c[2] + z0 + h), (c[0] + math.cos(a0) * r, c[1] + math.sin(a0) * r, c[2] + z0 + h)]
        obiekt('p', v, [(0, 1, 2, 3)], mat(kol1 if i % 2 == 0 else kol2, 0.7))


def stozek_pasy(c, r, z0, z1, kol1, kol2, n=12):
    for i in range(n):
        a0, a1 = math.tau * i / n, math.tau * (i + 1) / n
        v = [(c[0] + math.cos(a0) * r, c[1] + math.sin(a0) * r, z0), (c[0] + math.cos(a1) * r, c[1] + math.sin(a1) * r, z0), (c[0], c[1], z1)]
        obiekt('s', v, [(0, 1, 2)], mat(kol1 if i % 2 == 0 else kol2, 0.7))


def kub_swiecacy(c, wym, kol, sila=2.5):
    return pud(c, wym, mat(kol, 0.4, 0.5, sila), 0.004)


def gwiazda5(c, r, kol, sila=0.0, plan='xz', grub=0.02):
    pts = []
    for i in range(10):
        rr = r if i % 2 == 0 else r * 0.42
        a = math.pi / 2 + math.tau * i / 10
        pts.append((math.cos(a) * rr, math.sin(a) * rr))
    if plan == 'xz':
        v = [(c[0] + x, c[1], c[2] + y) for x, y in pts]
    else:
        v = [(c[0] + x, c[1] + y, c[2]) for x, y in pts]
    o = obiekt('gw', v, [tuple(range(10))], mat(kol, 0.4, 0.5, sila))
    return o


# ====================================================================== Kosmici
def oz_krysztaly():
    for x, y, s, a in ((-0.2, 0.05, 0.9, 20), (0.42, -0.2, 0.55, 140)):
        o = model2('translucent_vibrant_teal_20250515_texture (1)', s, x, y, a)
        swieci(o, '7af4ff', 0.25)
    model2('Rock_Formation_Illustration', 0.6, -0.5, -0.4, 30)
    kepki_wokol(10, 0.8, 0.55, 41)


def oz_jajo():
    o = model2('large_fantasy_style_egg', 0.75, 0.0, 0.0, 20, wys=1.0)
    for x, y, s in ((0.38, -0.3, 0.2), (-0.4, -0.35, 0.16)):
        ico(s, 2, mat('7a3a28', 0.9), (x, y, s * 0.35), (1.3, 1, 0.6), szum_=0.3, ziarno=int(s * 100))
    kepki_wokol(8, 0.7, 0.5, 42)


def oz_roslina():
    o = model2('Blue_Alien_Plant_04', 1.1, -0.1, 0.0, 30)
    swieci(o, '39d5e8', 0.3)
    model2('Rock_Formation_Illustration', 0.4, 0.5, -0.35, 200)


def lazik_dane(x=0.0, y=0.0, rz=0.0, przechyl=0.0, zagl=0.0):
    bial, metal = mat('d8dce4', 0.35, 0.5, 0.0, 0.4), mat('6a727e', 0.4, 0.6, 0.0, 0.8)
    obj = []
    obj.append(ico(0.42, 3, bial, (0, 0, 0.45 - zagl), (1, 1, 0.78)))
    obj.append(tokarka([(0.001, 0.0), (0.3, 0.0), (0.34, 0.06), (0.3, 0.12), (0.001, 0.12)], metal, (0, 0, 0.08 - zagl), 24))
    obj.append(ico(0.11, 2, mat('1a2432', 0.1, 0.9), (0.24, -0.25, 0.55 - zagl), (1, 0.5, 1)))
    obj.append(ico(0.04, 1, mat('ff6a3a', 0.3, 0.5, 3.0), (0.0, 0.36, 0.68 - zagl)))
    obj.append(pret((-0.1, 0, 0.75 - zagl), (-0.16, 0.05, 1.05 - zagl), 0.012, metal, 6))
    obj.append(ico(0.03, 1, mat('ff3a3a', 0.3, 0.5, 4.0), (-0.16, 0.05, 1.07 - zagl)))
    for k in range(3):
        a = math.radians(30 + 120 * k)
        obj.append(pret((math.cos(a) * 0.25, math.sin(a) * 0.25, 0.4 - zagl), (math.cos(a) * 0.5, math.sin(a) * 0.5, 0.02), 0.025, metal, 6))
        obj.append(ico(0.06, 1, metal, (math.cos(a) * 0.5, math.sin(a) * 0.5, 0.02), (1.3, 1.3, 0.4)))
    for o in obj:
        o.rotation_euler = (math.radians(przechyl), 0, math.radians(rz))
        o.location = (x, y, 0)
    return obj


def oz_ladownik():
    lazik_dane(-0.1, 0.0, 20)
    for i in range(4):
        a = i * 1.7
        ico(0.2, 2, mat('4a2a20', 0.9), (0.6 * math.cos(a), 0.45 * math.sin(a) - 0.1, 0.02), (1.2, 0.6, 0.12), szum_=0.2, ziarno=i)
    kepki_wokol(8, 0.75, 0.55, 43)


def oz_skala():
    for x, y, s, a in ((0.0, 0.0, 0.95, 20), (-0.45, -0.35, 0.4, 100), (0.5, -0.3, 0.35, 60)):
        o = model2('Rocky_Ascent', s, x, y, a)
    kepki_wokol(8, 0.75, 0.5, 44)


def oz_przeszkoda_ladownik_rozbity():
    objs = lazik_dane(0.0, 0.05, 35, przechyl=26, zagl=0.12)
    for x, y, s, r in ((0.45, -0.28, 0.14, 10), (-0.4, -0.3, 0.1, 80), (0.52, 0.18, 0.09, 30)):
        pud((x, y, s * 0.3), (s * 1.6, s * 1.0, s * 0.12), mat('b8bcc4', 0.4, 0.5, 0.0, 0.5), 0.006, r, 0, 12)
    ico(0.22, 2, mat('3a1e16', 0.95), (-0.05, -0.25, 0.01), (1.3, 0.8, 0.12))
    for i in range(8):
        a = i * 0.8
        ico(0.05, 1, mat('2a1c18', 0.95), (-0.1 + 0.07 * math.cos(a), 0.05 + 0.07 * math.sin(a), 0.82 + i * 0.1), (1, 1, 0.9))


# ====================================================================== Dzieci Nocy
def oz_brama():
    o = model2('Mist_over_the_Old_Gate', 1.3, 0.0, 0.0, -18)
    hsv_zmiana(o, 0.0, 0.7, 0.85)
    kepki_wokol(10, 0.85, 0.5, 45)


def oz_krypta():
    kam = mat_malowany('krypta', ['5a6068', '6a7078', '4a5058', '727880'], 5.0, 0.9)
    pud((0, 0, 0.3), (0.8, 0.62, 0.6), kam, 0.015)
    for i in range(2):
        pud((0, -0.31, 0.6 + 0.0), (0.88, 0.04, 0.06), kam, 0.008)
    v = [(-0.46, -0.36, 0.6), (0.46, -0.36, 0.6), (0.46, 0.36, 0.6), (-0.46, 0.36, 0.6), (-0.46, 0, 0.92), (0.46, 0, 0.92)]
    obiekt('dach', v, [(0, 1, 5, 4), (4, 5, 2, 3)], mat('3a3e48', 0.85))
    obiekt('front', v, [(0, 4, 3)] if False else [(1, 0, 4, 5)] if False else [(0, 3, 4)], mat('5a6068', 0.9))
    pud((0, -0.314, 0.24), (0.28, 0.03, 0.48), mat('1a1c22', 0.7), 0.01)
    pud((0, -0.33, 0.52), (0.34, 0.03, 0.06), kam, 0.006)
    kolor = mat('7a8088', 0.8)
    pud((0.0, -0.4, 0.82), (0.05, 0.03, 0.2), kolor, 0.004)
    pud((0.0, -0.4, 0.88), (0.15, 0.03, 0.05), kolor, 0.004)
    for sx in (-0.34, 0.34):
        ico(0.06, 2, mat('ffd88a', 0.3, 0.5, 3.0), (sx, -0.36, 0.5))
    mat_kep = None
    kepki_wokol(12, 0.75, 0.6, 46)


def oz_martwe():
    model2('DeadTree_2', 0.9, -0.28, 0.05, 20, wys=1.35)
    model2('DeadTree_4', 0.7, 0.4, -0.12, 100, wys=1.0)
    ico(0.12, 2, mat('4a5258', 0.9), (-0.55, -0.42, 0.04), (1.3, 1, 0.6))
    kepki_wokol(10, 0.8, 0.55, 47)


def oz_latarnia():
    o = model2('lamp_post_3d_v3', 0.5, 0.0, 0.0, 20, wys=1.5)
    swieci(o, 'ffd88a', 1.4)
    ico(0.1, 2, mat('ffd88a', 0.3, 0.5, 6.0), (0.0, 0.0, 1.32))
    for i, (x, y) in enumerate(((0.45, -0.2), (-0.4, -0.3))):
        pud((x, y, 0.12), (0.2, 0.07, 0.24), mat('4a5258', 0.9), 0.012, 12 * i - 8)
    kepki_wokol(10, 0.7, 0.55, 48)


def nagrobek_obj(x, y, s, rz, krzyz=False):
    kam = mat('566066', 0.9)
    pud((x, y, s * 0.5), (s * 0.55, s * 0.14, s), kam, 0.01, rz)
    ico(s * 0.3, 2, kam, (x, y, s), (1.0, 0.28, 0.55))
    ico(s * 0.55, 2, mat('2a3a30', 0.95), (x, y + s * 0.22, s * 0.04), (1.2, 1.0, 0.22))
    if krzyz:
        pud((x, y - s * 0.1, s * 1.3), (s * 0.08, s * 0.06, s * 0.5), kam, 0.004, rz)
        pud((x, y - s * 0.1, s * 1.42), (s * 0.34, s * 0.06, s * 0.08), kam, 0.004, rz)


def oz_groby():
    for x, y, s, r, k in ((-0.35, 0.08, 0.3, 8, False), (0.05, -0.1, 0.36, -12, True), (0.42, 0.12, 0.26, 20, False), (-0.1, 0.42, 0.24, -5, False)):
        nagrobek_obj(x, y, s, r, k)
    kepki_wokol(10, 0.8, 0.6, 49)


def oz_przeszkoda_nagrobek():
    nagrobek_obj(-0.05, 0.05, 0.62, 14, True)
    nagrobek_obj(0.32, -0.2, 0.32, -22, False)
    ico(0.3, 2, mat('2a3a30', 0.95), (0.0, -0.1, 0.02), (1.5, 1.0, 0.18))
    kepki_wokol(7, 0.5, 0.4, 50)


def oz_plot_zelazny():
    zel = mat('1c2026', 0.45, 0.5, 0.0, 0.8)
    for y in (-0.62, 0.0, 0.62):
        pret((0, y, 0), (0, y, 0.5), 0.022, zel, 8)
        ico(0.035, 2, zel, (0, y, 0.52), (1, 1, 1.4))
    for z in (0.12, 0.38):
        pret((0, -0.64, z), (0, 0.64, z), 0.012, zel, 6)
    for i in range(13):
        y = -0.6 + i * 0.1
        pret((0, y, 0.04), (0, y, 0.44), 0.008, zel, 5)
        cone_(0, y, 0.44, zel)


def cone_(x, y, z, m):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=0.014, radius2=0.0, depth=0.05)
    me = bpy.data.meshes.new('c')
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    o = bpy.data.objects.new('c', me)
    bpy.context.scene.collection.objects.link(o)
    o.location = (x, y, z + 0.02)


# ====================================================================== Bunt Maszyn
def oz_warsztat():
    o = model2('Brick_Alley_Workshop', 1.25, 0.0, 0.0, -20)
    kepki_wokol(8, 0.9, 0.5, 51)


def oz_maszt():
    stal = mat('8a929e', 0.4, 0.5, 0.0, 0.7)
    for a in (0.0, 90.0, 180.0, 270.0):
        x, y = 0.17 * math.cos(math.radians(a + 45)), 0.17 * math.sin(math.radians(a + 45))
        pret((x, y, 0), (x * 0.3, y * 0.3, 1.6), 0.02, stal, 6)
    for z, s in ((0.2, 0.17), (0.5, 0.13), (0.8, 0.1), (1.1, 0.07), (1.35, 0.045)):
        for k in range(4):
            a1, a2 = math.radians(45 + 90 * k), math.radians(45 + 90 * (k + 1))
            pret((s * math.cos(a1), s * math.sin(a1), z), (s * math.cos(a2), s * math.sin(a2), z), 0.01, stal, 5)
    for z, s, z2, s2 in ((0.2, 0.17, 0.5, 0.13), (0.5, 0.13, 0.8, 0.1), (0.8, 0.1, 1.1, 0.07)):
        pret((s * math.cos(0.8), s * math.sin(0.8), z), (s2 * math.cos(2.4), s2 * math.sin(2.4), z2), 0.008, stal, 5)
    ico(0.04, 2, mat('ff3a3a', 0.3, 0.5, 6.0), (0, 0, 1.62))
    pud((0.0, 0, 0.1), (0.5, 0.5, 0.2), mat('b8bcc0', 0.9), 0.01)
    for dx in (-0.55, 0.55):
        pud((dx, 0.1, 0.08), (0.2, 0.12, 0.16), mat('d8a020', 0.6), 0.01)
    kepki_wokol(8, 0.7, 0.5, 52)


def kontener(x, y, z, kol, rz=0.0, s=1.0):
    pud((x, y, z + 0.13 * s), (0.55 * s, 0.24 * s, 0.26 * s), mat(kol, 0.55, 0.4, 0.0, 0.4), 0.008, rz)
    obr = Matrix.Rotation(math.radians(rz), 4, 'Z')
    for i in range(-5, 6):
        q = obr @ Vector((i * 0.045 * s, -0.121 * s, 0))
        pud((x + q.x, y + q.y, z + 0.13 * s), (0.014 * s, 0.004, 0.24 * s), mat(hexadd(kol, 0.8), 0.6), 0.0, rz)


def oz_kontenery():
    kontener(-0.1, 0.0, 0.0, 'c0452a', 8)
    kontener(0.18, -0.05, 0.0, '2a6aa8', -12)
    kontener(0.0, 0.0, 0.26, 'd8b020', 3)
    kontener(-0.55, -0.3, 0.0, '3a8a4a', 30, 0.8)
    kepki_wokol(8, 0.85, 0.5, 53)


def oz_billboard():
    stal = mat('5a6068', 0.5, 0.5, 0.0, 0.6)
    for x in (-0.3, 0.3):
        pret((x, 0, 0), (x, 0, 1.05), 0.035, stal, 8)
    pud((0, 0, 1.1), (0.9, 0.06, 0.55), mat('e8e4d8', 0.7), 0.01)
    pud((0, -0.035, 1.1), (0.78, 0.01, 0.43), mat('2a6aa8', 0.7), 0.006)
    v = [(-0.24, -0.045, 1.0), (0.12, -0.045, 1.0), (0.12, -0.045, 1.08), (0.26, -0.045, 1.14), (0.12, -0.045, 1.2), (0.12, -0.045, 1.28), (-0.24, -0.045, 1.28)]
    obiekt('strzalka', v, [tuple(range(7))], mat('f4d03a', 0.5, 0.4, 0.3))
    kepki_wokol(8, 0.7, 0.45, 54)


def oz_semafor():
    stal = mat('3a3f48', 0.5, 0.5, 0.0, 0.6)
    pret((0, 0, 0), (0, 0, 1.2), 0.035, stal, 8)
    pret((0, 0, 1.2), (0.2, 0.0, 1.24), 0.025, stal, 6)
    pud((0.2, 0, 1.12), (0.12, 0.1, 0.32), stal, 0.01)
    for z, k in ((1.2, 'ff3a2a'), (1.12, '505860'), (1.04, '505860')):
        ico(0.035, 2, mat(k, 0.3, 0.5, 4.0 if k == 'ff3a2a' else 0.0), (0.2, -0.055, z), (1, 0.5, 1))
    for x, y in ((0.4, -0.2), (-0.35, -0.3), (0.55, 0.1)):
        tokarka([(0.001, 0.2), (0.015, 0.2), (0.08, 0.0), (0.001, 0.0)], mat('f0701a', 0.6), (x, y, 0), 12)
        tokarka([(0.07, 0.07), (0.05, 0.1), (0.001, 0.1)], mat('f4f4f4', 0.6), (x, y, 0), 12)
    kepki_wokol(8, 0.7, 0.5, 55)


def oz_przeszkoda_kontenery_nadajnik():
    kontener(-0.1, 0.05, 0.0, 'c0452a', 12, 1.15)
    kontener(0.12, -0.08, 0.0, 'd8b020', -10, 1.0)
    kontener(-0.05, 0.02, 0.3, '2a6aa8', 5, 0.9)
    stal = mat('8a929e', 0.4, 0.5, 0.0, 0.7)
    pret((0.0, 0.0, 0.55), (0.0, 0.0, 0.95), 0.012, stal, 6)
    ico(0.03, 1, mat('ff3a3a', 0.3, 0.5, 6.0), (0, 0, 0.97))
    pud((0.1, 0.0, 0.62), (0.1, 0.1, 0.06), mat('2a2e36', 0.5, 0.5), 0.004)


def oz_plot_barierki():
    for y in (-0.45, 0.0, 0.45):
        pud((0, y, 0.09), (0.15, 0.36, 0.18), mat('b8bcc0', 0.9), 0.012)
        pud((0, y, 0.2), (0.1, 0.3, 0.06), mat('b8bcc0', 0.9), 0.01)
        for j in range(3):
            pud((-0.078, y - 0.1 + j * 0.1, 0.09), (0.006, 0.05, 0.12), mat('e8c020' if j % 2 == 0 else '202226', 0.7))


# ====================================================================== Cyrk
def oz_namiot_cyrk():
    pasy((0, 0, 0), 0.62, 0.34, 'c93a4a', 'f4eee0', 14)
    stozek_pasy((0, 0, 0.34), 0.7, 0.34, 0.92, 'c93a4a', 'f4eee0', 14)
    pret((0, 0, 0.92), (0, 0, 1.12), 0.012, mat('d8c020', 0.4, 0.5, 0.0, 0.7), 6)
    ico(0.04, 2, mat('ffd23a', 0.4, 0.5, 2.0), (0, 0, 1.14))
    v = [(0.0, 0.0, 1.1), (0.0, 0.0, 1.22), (0.18, 0.0, 1.17)]
    obiekt('flaga', v, [(0, 1, 2)], mat('ff3a5a', 0.7))
    pud((0.0, -0.62, 0.15), (0.26, 0.04, 0.3), mat('1a1020', 0.8), 0.01)
    for i in range(10):
        a = math.tau * i / 10
        ico(0.03, 1, mat('ffe27a', 0.3, 0.5, 6.0), (0.7 * math.cos(a) * 0.98, 0.7 * math.sin(a) * 0.98, 0.37))
    kepki_wokol(8, 0.9, 0.7, 56)


def oz_popcorn():
    pud((0, 0, 0.3), (0.6, 0.4, 0.34), mat('f4eee0', 0.7), 0.012)
    for i in range(7):
        pud((-0.27 + i * 0.09, -0.201, 0.3), (0.045, 0.006, 0.34), mat('d83a4a', 0.7), 0.0)
    pud((0, 0, 0.5), (0.62, 0.42, 0.03), mat('d83a4a', 0.7), 0.008)
    for i in range(6):
        ico(0.07, 2, mat('fff4c8', 0.8), (-0.2 + i * 0.08, 0.0 + 0.02 * (i % 2), 0.56 + 0.02 * (i % 3)), (1, 1, 0.9), szum_=0.3, ziarno=i)
    for sx in (-0.2, 0.2):
        tokarka([(0.001, 0.0), (0.13, 0.0), (0.13, 0.04), (0.001, 0.04)], mat('3a2a20', 0.5), (sx, -0.16, 0.12), 16)
    for sx in (-0.28, 0.28):
        pret((sx, 0.17, 0.5), (sx, 0.17, 0.82), 0.012, mat('c9a040', 0.4, 0.5, 0.0, 0.7), 6)
    stozek_pasy((0, 0.17, 0.78), 0.4, 0.78, 0.98, 'd83a4a', 'f4eee0', 10)
    kepki_wokol(8, 0.7, 0.5, 57)


def oz_balony():
    pret((0, 0, 0), (0, 0, 0.45), 0.02, mat('5a4a3a', 0.6), 8)
    for i, kol in enumerate(('ff5a7a', '4ab8ff', 'ffd23a', '7affb0', 'b46aff')):
        a = math.tau * i / 5
        x, y, z = 0.22 * math.cos(a), 0.2 * math.sin(a), 0.95 + 0.15 * (i % 3)
        pret((0, 0, 0.45), (x, y, z - 0.1), 0.004, mat('f4f4f4', 0.6), 4)
        ico(0.14, 3, mat(kol, 0.18, 0.7, 0.35), (x, y, z), (1, 1, 1.18))
        ico(0.03, 1, mat('ffffff', 0.3, 0.5, 1.0), (x - 0.04, y - 0.06, z + 0.07))
    tokarka([(0.001, 0.0), (0.26, 0.0), (0.24, 0.05), (0.001, 0.05)], mat('d83a4a', 0.6), (0, 0, 0), 20)
    kepki_wokol(8, 0.6, 0.5, 58)


def oz_gwiazda():
    pasy((0, 0, 0), 0.34, 0.22, 'c93a4a', 'f4eee0', 12)
    tokarka([(0.001, 0.22), (0.36, 0.22), (0.36, 0.25), (0.001, 0.25)], mat('d8c020', 0.4, 0.5, 0.0, 0.7), (0, 0, 0), 24)
    gwiazda5((0, 0, 0.5), 0.34, 'ffd23a', 1.8)
    pret((0, 0.0, 0.25), (0, 0.0, 0.4), 0.02, mat('c9a040', 0.4, 0.5, 0.0, 0.7), 6)
    for i in range(8):
        a = math.tau * i / 8
        ico(0.025, 1, mat('ffe27a', 0.3, 0.5, 6.0), (0.46 * math.cos(a), 0.46 * math.sin(a) * 0.5, 0.52 + 0.25 * math.sin(a * 2)))
    kepki_wokol(8, 0.6, 0.45, 59)


def oz_bramka():
    for sx in (-0.55, 0.55):
        pasy((sx, 0, 0), 0.07, 0.95, 'c93a4a', 'f4eee0', 8)
    n = 22
    for i in range(n + 1):
        t = i / n
        a = math.pi * t
        x, z = -0.55 * math.cos(a), 0.95 + 0.3 * math.sin(a)
        ico(0.034, 1, mat('ffe27a', 0.3, 0.5, 6.0), (x, 0, z))
    pud((0, 0, 1.18), (0.6, 0.05, 0.1), mat('c93a4a', 0.7), 0.01)
    kepki_wokol(8, 0.9, 0.5, 60)


def oz_przeszkoda_podest():
    pasy((0, 0, 0), 0.38, 0.3, 'c93a4a', 'f4eee0', 14)
    tokarka([(0.001, 0.3), (0.4, 0.3), (0.4, 0.34), (0.001, 0.34)], mat('d8c020', 0.4, 0.5, 0.0, 0.7), (0, 0, 0), 24)
    gwiazda5((0, 0, 0.345), 0.26, 'ffd23a', 1.2, 'xy')
    for i in range(8):
        a = math.tau * i / 8
        ico(0.03, 1, mat('ffe27a', 0.3, 0.5, 5.0), (0.41 * math.cos(a), 0.41 * math.sin(a), 0.32))


# ====================================================================== Dyniogłowi
def dynia(x, y, s, kol='e8761a', z=0.0):
    for j in range(7):
        a = math.tau * j / 7
        ico(s * 0.55, 2, mat(kol, 0.5, 0.3), (x + math.cos(a) * s * 0.42, y + math.sin(a) * s * 0.42, z + s * 0.5), (0.9, 0.9, 1.0))
    ico(s * 0.75, 2, mat(kol, 0.5, 0.3), (x, y, z + s * 0.5), (1, 1, 0.85))
    pret((x, y, z + s * 0.95), (x + 0.01, y, z + s * 1.3), s * 0.12, mat('4a6a24', 0.7), 6)


def oz_dom_farma():
    o = model2('Thatched_Stone_Cottage', 1.25, 0.0, 0.0, -25)
    stonuj(o, 1.1, 1.3, 0.85)
    for x, y, s in ((0.55, -0.35, 0.22), (0.3, -0.5, 0.18), (-0.5, -0.4, 0.2)):
        dynia(x, y, s)
    kepki_wokol(10, 0.9, 0.6, 61)


def strach(x, y):
    drewno = mat('6a4a2a', 0.85)
    pret((x, y, 0), (x, y, 1.0), 0.035, drewno, 8)
    pret((x - 0.38, y, 0.75), (x + 0.38, y, 0.75), 0.03, drewno, 8)
    pud((x, y, 0.68), (0.3, 0.14, 0.38), mat('7a5a8a', 0.9), 0.02)
    for sx in (-0.34, 0.34):
        for j in range(3):
            pret((x + sx, y, 0.75), (x + sx + (j - 1) * 0.03, y, 0.62), 0.008, mat('d9b868', 0.8), 4)
    dynia(x, y - 0.0, 0.2, 'e8761a', 0.82)
    ico(0.14, 2, mat('2a2418', 0.9), (x, y, 1.08), (1.5, 1.5, 0.12))
    tokarka([(0.001, 0.0), (0.1, 0.0), (0.09, 0.2), (0.001, 0.22)], mat('2a2418', 0.9), (x, y, 1.07), 14)
    for sx in (-0.045, 0.045):
        ico(0.022, 1, mat('1a1208', 0.8), (x + sx, y - 0.16, 0.95))


def oz_strach():
    strach(0.0, 0.0)
    dynia(0.35, -0.3, 0.22)
    dynia(-0.4, -0.3, 0.16)
    kepki_wokol(10, 0.7, 0.55, 62)


def balot(x, y, rz=0.0):
    sl = mat('d9b45a', 0.9)
    tokarka([(0.001, 0.0), (0.2, 0.0), (0.22, 0.05), (0.22, 0.25), (0.2, 0.3), (0.001, 0.3)], sl, (x, y, 0), 20)
    for z in (0.08, 0.2):
        tokarka([(0.222, z - 0.01), (0.226, z - 0.01), (0.226, z + 0.01), (0.222, z + 0.01)], mat('7a5a30', 0.8), (x, y, 0), 20)


def oz_stog():
    for x, y in ((-0.3, 0.1), (0.1, 0.12), (-0.1, -0.2), (0.4, -0.15)):
        o = ico(0.26, 2, mat('d9b45a', 0.9), (x, y, 0.2), (1, 1.35, 0.9), szum_=0.08, ziarno=int(x * 10 + 30))
        o.rotation_euler = (0, math.radians(90), 0) if False else (0, 0, 0)
    pud((0.0, 0.05, 0.68), (0.4, 0.3, 0.3), mat('d9b45a', 0.9), 0.06)
    for i in range(30):
        a = i * 1.9
        pret((0.2 * math.cos(a), 0.2 * math.sin(a), 0.5), (0.3 * math.cos(a), 0.3 * math.sin(a), 0.2), 0.006, mat('e8c46a', 0.8), 4)
    kepki_wokol(10, 0.8, 0.55, 63)


def oz_woz_dynie():
    o = model2('Rustic_Wooden_Cart_20260904', 1.05, 0.0, 0.0, 25)
    stonuj(o, 1.0, 1.2, 0.85)
    for x, y, z, s in ((-0.12, 0.05, 0.3, 0.2), (0.05, 0.12, 0.3, 0.18), (0.0, -0.08, 0.3, 0.21), (-0.28, 0.18, 0.3, 0.16)):
        dynia(x, y, s, 'e8761a', z)
    dynia(0.5, -0.35, 0.2)
    dynia(-0.55, -0.3, 0.17, 'd8620e')
    kepki_wokol(10, 0.9, 0.6, 64)


def oz_drzewo_dynie():
    model2('DeadTree_3', 1.0, 0.0, 0.1, 30, wys=1.4)
    for x, y, s in ((0.35, -0.3, 0.2), (-0.3, -0.35, 0.22), (0.5, 0.05, 0.16), (-0.05, -0.45, 0.17)):
        dynia(x, y, s)
    for x, y in ((0.2, -0.2), (-0.15, -0.15)):
        dynia(x, y, 0.12, 'f0a030')
    kepki_wokol(10, 0.8, 0.6, 65)


def oz_przeszkoda_dynie():
    for x, y, s, k in ((0.0, 0.0, 0.34, 'e8761a'), (0.32, -0.1, 0.26, 'd8620e'), (-0.3, -0.12, 0.28, 'f08a26'), (0.1, -0.32, 0.2, 'e8761a'), (-0.1, 0.22, 0.24, 'd8620e'), (0.22, 0.2, 0.18, 'f08a26')):
        dynia(x, y, s, k)
    pret((0.0, 0.05, 0.3), (0.0, 0.05, 0.9), 0.03, mat('6a4a2a', 0.85), 8)
    pret((-0.28, 0.05, 0.75), (0.28, 0.05, 0.75), 0.025, mat('6a4a2a', 0.85), 8)
    ico(0.1, 2, mat('d9b45a', 0.9), (0, 0.05, 0.95), (1, 1, 1.1))


def oz_plot_drewniany():
    oz_plot_drewno()


# ====================================================================== Serwerownia
def oz_serwer():
    for x in (-0.36, 0.0, 0.36):
        pud((x, 0, 0.45), (0.32, 0.4, 0.9), mat('1c2232', 0.4, 0.5, 0.0, 0.5), 0.012)
        for j in range(9):
            kub_swiecacy((x, -0.202, 0.1 + j * 0.092), (0.26, 0.006, 0.026), '6fe8ff' if (j + int(x * 5)) % 3 else '2a3a5a', 2.2)
            ico(0.011, 1, mat('5affa0' if j % 2 else 'ffc23a', 0.3, 0.5, 6.0), (0.1, -0.208, 0.1 + j * 0.092))
    pud((0.0, 0.0, 0.92), (1.1, 0.42, 0.04), mat('2a3248', 0.4, 0.5, 0.0, 0.5), 0.006)
    kepki_wokol(8, 0.9, 0.5, 66)


def monitor(x, y, z, rz=0.0, kol='6fe8ff'):
    pud((x, y, z + 0.14), (0.32, 0.05, 0.24), mat('1a2030', 0.4, 0.5, 0.0, 0.5), 0.008, rz)
    obr = Matrix.Rotation(math.radians(rz), 4, 'Z')
    q = obr @ Vector((0, -0.028, 0))
    pud((x + q.x, y + q.y, z + 0.14), (0.28, 0.006, 0.2), mat('0a2a3a', 0.2, 0.5, 0.6), 0.004, rz)
    for j in range(4):
        r = obr @ Vector((-0.09, -0.034, 0))
        kub_swiecacy((x + r.x + 0.0, y + r.y, z + 0.08 + j * 0.05), (0.1 + 0.05 * (j % 2), 0.004, 0.012), kol, 3.0)
    pud((x, y + 0.02, z + 0.015), (0.1, 0.1, 0.03), mat('1a2030', 0.4, 0.5), 0.004)


def oz_monitory():
    monitor(-0.25, 0.0, 0.0, 10)
    monitor(0.1, -0.05, 0.0, -14)
    monitor(-0.08, 0.0, 0.3, 4, 'ffc23a')
    monitor(0.42, 0.18, 0.0, -30, '5affa0')
    kepki_wokol(8, 0.7, 0.5, 67)


def oz_antena():
    stal = mat('c8d0dc', 0.35, 0.5, 0.0, 0.6)
    pret((0, 0, 0), (0, 0, 0.7), 0.03, stal, 8)
    tokarka([(0.001, 0.0), (0.4, 0.14), (0.42, 0.16), (0.36, 0.12), (0.001, 0.02)], stal, (0, 0, 0.7), 28)
    pret((0, 0.0, 0.72), (0.0, -0.35, 1.0), 0.012, stal, 6)
    ico(0.04, 2, mat('6fe8ff', 0.3, 0.5, 5.0), (0.0, -0.35, 1.02))
    pud((0, 0.0, 0.08), (0.46, 0.46, 0.16), mat('2a3248', 0.4, 0.5, 0.0, 0.5), 0.01)
    kepki_wokol(8, 0.7, 0.5, 68)


def oz_slup_danych():
    pret((0, 0, 0), (0, 0, 1.2), 0.07, mat('1c2232', 0.35, 0.5, 0.0, 0.5), 12)
    for z in (0.3, 0.6, 0.9):
        o = tokarka([(0.1, z - 0.02), (0.14, z - 0.02), (0.14, z + 0.02), (0.1, z + 0.02)], mat('6fe8ff', 0.2, 0.6, 4.0), (0, 0, 0), 24)
    ico(0.1, 2, mat('6fe8ff', 0.2, 0.6, 5.0), (0, 0, 1.28))
    pud((0, 0, 0.05), (0.5, 0.5, 0.1), mat('2a3248', 0.4, 0.5), 0.01)
    kepki_wokol(8, 0.6, 0.5, 69)


def oz_szpula():
    tokarka([(0.001, 0.0), (0.4, 0.0), (0.4, 0.04), (0.1, 0.06), (0.1, 0.3), (0.4, 0.32), (0.4, 0.36), (0.001, 0.36)], mat('4a3a2a', 0.6), (0, 0, 0.0), 28)
    for z, r in ((0.12, 0.24), (0.2, 0.26), (0.28, 0.25)):
        tokarka([(0.1, z - 0.04), (r, z - 0.04), (r, z + 0.04), (0.1, z + 0.04)], mat('141a28', 0.4, 0.5), (0, 0, 0), 24)
    tube_pts = [(0.24, 0, 0.2), (0.45, 0.2, 0.03), (0.7, 0.1, 0.03), (0.8, -0.2, 0.03)]
    for a, b in zip(tube_pts, tube_pts[1:]):
        pret(a, b, 0.025, mat('141a28', 0.4, 0.5), 8)
    ico(0.02, 1, mat('6fe8ff', 0.3, 0.5, 5.0), (0.8, -0.2, 0.05))
    kepki_wokol(8, 0.8, 0.5, 70)


def oz_przeszkoda_kontenery_cyan():
    kontener(-0.1, 0.05, 0.0, '2a3a6a', 12, 1.15)
    kontener(0.12, -0.08, 0.0, '1e5a6a', -10, 1.0)
    kontener(-0.05, 0.02, 0.3, '3a2a6a', 5, 0.9)
    for z in (0.03, 0.33):
        kub_swiecacy((0.0, -0.17, z + 0.1), (0.9, 0.006, 0.015), '6fe8ff', 3.0)
    pret((0.0, 0.0, 0.55), (0.0, 0.0, 0.95), 0.012, mat('8a929e', 0.4, 0.5, 0.0, 0.7), 6)
    ico(0.035, 1, mat('6fe8ff', 0.3, 0.5, 6.0), (0, 0, 0.97))


# ====================================================================== Kuchnia
def oz_stoisko():
    o = model2('Harvest_Market_Bakery_Stall', 1.2, 0.0, 0.0, -18)
    kepki_wokol(8, 0.9, 0.5, 71)


def oz_garnek():
    st = mat('c8ced8', 0.3, 0.5, 0.0, 0.8)
    tokarka([(0.001, 0.0), (0.34, 0.0), (0.38, 0.06), (0.38, 0.5), (0.4, 0.54), (0.36, 0.54), (0.34, 0.5), (0.001, 0.46)], st, (0, 0, 0), 30)
    tokarka([(0.001, 0.46), (0.34, 0.46), (0.34, 0.5), (0.001, 0.5)], mat('b83a1c', 0.4, 0.4, 0.6), (0, 0, 0), 30)
    for s in (-1, 1):
        pud((s * 0.45, 0, 0.36), (0.14, 0.07, 0.06), mat('2a2a2a', 0.5), 0.015)
    for i in range(7):
        t = i / 6
        ico(0.1 * (1 - 0.3 * t), 2, mat('f4f4f4', 0.9, 0.1, 0.0), (0.04 * math.sin(t * 6), 0.03 * math.cos(t * 5), 0.65 + t * 0.55), (1, 1, 0.9))
    kepki_wokol(8, 0.7, 0.55, 72)


def oz_noz_deska():
    pud((0, 0, 0.04), (1.0, 0.62, 0.08), mat('c0864a', 0.7), 0.02)
    for j in range(4):
        pud((0, -0.24 + j * 0.16, 0.085), (0.98, 0.006, 0.004), mat('8a5a2a', 0.8), 0.0)
    st = mat('d8dee8', 0.2, 0.6, 0.0, 0.9)
    v = [(-0.1, 0, 0.1), (0.5, 0, 0.1), (0.52, 0, 0.35), (-0.1, 0, 0.5)]
    pud((0.25, 0, 0.28), (0.6, 0.02, 0.36), st, 0.01, 0, 0, -22)
    pud((-0.38, 0, 0.3), (0.22, 0.05, 0.05), mat('4a2a1a', 0.7), 0.01, 0, 0, -22)
    for x, y, s in ((-0.25, -0.2, 0.1), (-0.12, -0.22, 0.08)):
        ico(s, 2, mat('d8321c', 0.4, 0.4), (x, y, 0.08 + s * 0.8))
    kepki_wokol(8, 0.9, 0.5, 73)


def oz_solniczka():
    for x, kol in ((-0.2, 'f4f4f4'), (0.25, '2a2a2a')):
        tokarka([(0.001, 0.0), (0.13, 0.0), (0.16, 0.12), (0.12, 0.38), (0.001, 0.38)], mat(kol, 0.3, 0.5, 0.0), (x, 0, 0), 20)
        tokarka([(0.001, 0.38), (0.12, 0.38), (0.1, 0.46), (0.001, 0.48)], mat('c8ced8', 0.3, 0.5, 0.0, 0.8), (x, 0, 0), 20)
    ico(0.12, 2, mat('f4f4f4', 0.8), (0.0, -0.3, 0.02), (1.5, 1, 0.2), szum_=0.2, ziarno=3)
    kepki_wokol(8, 0.7, 0.5, 74)


def oz_talerze():
    for i in range(7):
        tokarka([(0.001, 0.0), (0.26, 0.0), (0.34, 0.04), (0.32, 0.05), (0.001, 0.02)], mat('f4f0e8', 0.25, 0.5), (0, 0, i * 0.045), 24)
    tokarka([(0.2, 0.3), (0.26, 0.3), (0.26, 0.31), (0.2, 0.31)], mat('3a7ac8', 0.4, 0.5), (0, 0, 0), 24)
    pud((0.45, -0.1, 0.02), (0.04, 0.34, 0.02), mat('c8ced8', 0.3, 0.5, 0.0, 0.8), 0.004, 20)
    pud((0.45, 0.14, 0.02), (0.06, 0.1, 0.02), mat('c8ced8', 0.3, 0.5, 0.0, 0.8), 0.004, 20)
    kepki_wokol(8, 0.7, 0.55, 75)


def oz_przeszkoda_skrzynki_jedzenie():
    jas = mat_malowany('skrz', ['c8995a', 'd8ac6c', 'b4854a', 'e0b87a'], 7.0, 0.85)
    for x, y, z, s, r in ((-0.18, 0.04, 0.0, 0.42, 14), (0.24, -0.1, 0.0, 0.34, -20), (-0.06, 0.02, 0.33, 0.28, 34)):
        pud((x, y, z + s * 0.4), (s, s * 0.8, s * 0.8), jas, 0.014, r)
        pud((x, y, z + s * 0.05), (s * 1.04, s * 0.84, s * 0.09), mat('7a542c', 0.8), 0.006, r)
    for x, y, z in ((-0.12, 0.0, 0.58), (0.0, 0.08, 0.6), (-0.2, 0.1, 0.56), (0.26, -0.1, 0.5), (0.18, -0.06, 0.5)):
        ico(0.07, 2, mat('d8321c', 0.35, 0.5), (x, y, z))
        pret((x, y, z + 0.06), (x, y, z + 0.09), 0.01, mat('3f8a2c', 0.6), 5)
    ico(0.12, 2, mat('d9a050', 0.7), (-0.4, -0.2, 0.1), (1.6, 0.8, 0.7), szum_=0.1, ziarno=2)
    ico(0.1, 2, mat('7ac040', 0.6), (0.45, 0.1, 0.1), (1.0, 1.0, 1.0))


# ====================================================================== Zima
def drzewko_snieg(x, y, s, a=0):
    o = model2('Pine_%d' % (2 + int(abs(x * 7)) % 3), 0.7 * s, x, y, a, wys=1.2 * s)
    hsv_zmiana(o, 0.0, 0.8, 1.15, 0.9)
    for z, r in ((0.5, 0.2), (0.78, 0.14), (1.0, 0.09)):
        ico(r * s, 2, mat('f4f8ff', 0.95, 0.1), (x, y, z * s * 1.2), (1.0, 1.0, 0.35), szum_=0.15, ziarno=int(z * 10))
    ico(0.18 * s, 2, mat('f4f8ff', 0.95, 0.1), (x, y, 0.03), (1.6, 1.4, 0.3))


def oz_jodly():
    drzewko_snieg(-0.28, 0.12, 1.0, 20)
    drzewko_snieg(0.3, 0.2, 0.85, 90)
    drzewko_snieg(0.0, -0.22, 0.65, 50)
    kepki_wokol(10, 0.8, 0.55, 76)


def balwan(x, y, s=1.0):
    bial = mat('f6f9ff', 0.9, 0.1)
    ico(0.2 * s, 3, bial, (x, y, 0.2 * s), (1, 1, 0.95))
    ico(0.15 * s, 3, bial, (x, y, 0.5 * s))
    ico(0.11 * s, 3, bial, (x, y, 0.75 * s))
    for k in (-1, 1):
        ico(0.018 * s, 1, mat('14100c', 0.5), (x + k * 0.04 * s, y - 0.095 * s, 0.78 * s))
    o = pret((x, y - 0.1 * s, 0.745 * s), (x, y - 0.26 * s, 0.73 * s), 0.02 * s, mat('f08a1c', 0.6), 8)
    for z in (0.42, 0.52, 0.62):
        ico(0.016 * s, 1, mat('14100c', 0.5), (x, y - 0.145 * s, z * s))
    tokarka([(0.001, 0.0), (0.12 * s, 0.0), (0.12 * s, 0.02 * s), (0.001, 0.02 * s)], mat('2a2a30', 0.5), (x, y, 0.84 * s), 18)
    tokarka([(0.07 * s, 0.0), (0.07 * s, 0.14 * s), (0.001, 0.14 * s)], mat('2a2a30', 0.5), (x, y, 0.85 * s), 18)
    pret((x - 0.14 * s, y, 0.56 * s), (x + 0.12 * s, y, 0.55 * s), 0.018 * s, mat('d8321c', 0.7), 6)
    pret((x - 0.15 * s, y, 0.5 * s), (x - 0.38 * s, y, 0.72 * s), 0.012 * s, mat('5a3a22', 0.8), 5)
    pret((x + 0.15 * s, y, 0.5 * s), (x + 0.36 * s, y, 0.68 * s), 0.012 * s, mat('5a3a22', 0.8), 5)


def oz_balwan():
    balwan(0.0, 0.0, 1.1)
    ico(0.3, 2, mat('f4f8ff', 0.95, 0.1), (0.45, -0.2, 0.05), (1.6, 1.0, 0.35), szum_=0.15, ziarno=4)
    drzewko_snieg(-0.5, 0.2, 0.5, 70)
    kepki_wokol(8, 0.75, 0.55, 77)


def oz_lod():
    o = model2('ice_block_prop', 0.8, 0.0, 0.0, 20)
    swieci(o, 'a8d8ff', 0.15)
    for x, y, s, a in ((0.45, -0.25, 0.4, 70), (-0.5, -0.2, 0.32, 160)):
        o = model2('ice_block_prop', s, x, y, a)
    kepki_wokol(8, 0.75, 0.5, 78)


def oz_prezenty():
    kols = (('d8321c', 'f2d65a'), ('2a6ac8', 'f4f4f4'), ('2a9a4a', 'd8321c'), ('c84ab8', 'f2d65a'))
    for (x, y, z, s, r), (k, w) in zip(((-0.22, 0.05, 0.0, 0.34, 10), (0.18, -0.02, 0.0, 0.28, -20), (-0.02, 0.0, 0.34, 0.24, 30), (0.4, 0.28, 0.0, 0.22, 5)), kols):
        pud((x, y, z + s * 0.5), (s, s, s), mat(k, 0.5, 0.4), 0.012, r)
        pud((x, y, z + s * 0.5), (s * 1.02, s * 0.14, s * 1.02), mat(w, 0.5, 0.4), 0.004, r)
        pud((x, y, z + s * 0.5), (s * 0.14, s * 1.02, s * 1.02), mat(w, 0.5, 0.4), 0.004, r)
        ico(s * 0.16, 2, mat(w, 0.5, 0.4), (x, y, z + s * 1.04), (1.3, 1, 0.7))
    ico(0.3, 2, mat('f4f8ff', 0.95, 0.1), (0.0, -0.3, 0.04), (1.8, 1.0, 0.3), szum_=0.15, ziarno=6)
    kepki_wokol(8, 0.8, 0.55, 79)


def oz_sanki():
    drewno = mat('8a5a2a', 0.7)
    for y in (-0.16, 0.16):
        pud((0.0, y, 0.06), (0.9, 0.04, 0.04), mat('c8ced8', 0.3, 0.5, 0.0, 0.8), 0.006)
        pret((-0.44, y, 0.06), (-0.52, y, 0.17), 0.02, mat('c8ced8', 0.3, 0.5, 0.0, 0.8), 6)
        for x in (-0.25, 0.25):
            pret((x, y, 0.06), (x, y, 0.16), 0.015, drewno, 6)
    for x in (-0.28, -0.05, 0.18):
        pud((x, 0, 0.18), (0.18, 0.42, 0.03), drewno, 0.01)
    pud((-0.0, 0, 0.21), (0.6, 0.28, 0.03), mat('c0302a', 0.6), 0.01)
    drzewko_snieg(0.55, -0.1, 0.55, 30)
    ico(0.25, 2, mat('f4f8ff', 0.95, 0.1), (-0.3, -0.28, 0.04), (1.6, 1.0, 0.3), szum_=0.15, ziarno=8)
    kepki_wokol(8, 0.8, 0.55, 80)


def oz_przeszkoda_balwan_zaspa():
    ico(0.4, 3, mat('f4f8ff', 0.95, 0.1), (0.0, 0.1, 0.1), (1.5, 1.0, 0.45), szum_=0.1, ziarno=3)
    ico(0.28, 3, mat('f4f8ff', 0.95, 0.1), (0.38, -0.12, 0.08), (1.3, 1.0, 0.4), szum_=0.1, ziarno=5)
    balwan(-0.1, -0.05, 1.0)


# ====================================================================== Bor
def oz_drzewa_bor():
    model2('CommonTree_3', 1.0, -0.25, 0.1, 20, wys=1.5)
    model2('CommonTree_5', 0.8, 0.36, -0.05, 120, wys=1.2)
    model2('Mushroom_Common', 0.22, 0.05, -0.42, 0)
    kepki_wokol(12, 0.85, 0.6, 81)


def oz_grzyb_duzy():
    o = model2('Mushroom_Lantern_Fantasy', 0.9, 0.0, 0.0, 20, wys=1.4)
    model2('Mushroom_Laetiporus', 0.3, 0.45, -0.3, 50)
    kepki_wokol(10, 0.7, 0.55, 82)


def oz_pien():
    o = model2('Timeworn_Stump', 0.85, 0.0, 0.0, 10)
    model2('Mushroom_Common', 0.2, 0.42, -0.25, 0)
    model2('Fern_1', 0.45, -0.45, -0.3, 30)
    kepki_wokol(10, 0.7, 0.55, 83)


def oz_glaz_paprocie():
    model2('Rock_Medium_2', 0.7, 0.0, 0.0, 20)
    for x, y, s, a in ((-0.4, -0.2, 0.5, 20), (0.4, -0.25, 0.45, 100), (0.1, -0.42, 0.4, 200)):
        model2('Fern_1', s, x, y, a)
    kepki_wokol(8, 0.7, 0.5, 84)


def oz_powalone():
    kora = mat_malowany('kora', ['5a4028', '6a4c30', '4a3220', '725436'], 6.0, 0.9)
    pret((-0.55, 0, 0.13), (0.45, 0.1, 0.16), 0.15, kora, 14)
    ico(0.15, 2, mat('b09060', 0.8), (0.46, 0.1, 0.16), (0.4, 1.0, 1.0))
    for x, y in ((-0.1, -0.1), (0.15, 0.05)):
        model2('Mushroom_Laetiporus', 0.22, x, y, 0, z=0.25)
    model2('Fern_1', 0.45, -0.5, -0.3, 20)
    model2('Fern_1', 0.4, 0.4, -0.3, 120)
    kepki_wokol(8, 0.8, 0.5, 85)


def oz_przeszkoda_pien_przeszkoda():
    o = model2('Timeworn_Stump', 1.05, 0.0, 0.0, 30)
    model2('Mushroom_Laetiporus', 0.28, 0.45, -0.25, 40)
    model2('Fern_1', 0.4, -0.5, -0.3, 30)


# ====================================================================== Sabat
def oz_chata():
    o = model2('Whispering_Gables', 1.25, 0.0, 0.0, -20)
    hsv_zmiana(o, 0.0, 0.9, 0.95)
    swieci_okna = ico(0.05, 1, mat('b0ff80', 0.4, 0.5, 4.0), (0.0, -0.3, 0.25))
    kepki_wokol(10, 0.85, 0.6, 86)


def kociol(x, y, s, glow=True):
    zel = mat('2a2a34', 0.35, 0.5, 0.0, 0.7)
    tokarka([(0.001, 0.0), (0.18 * s, 0.0), (0.3 * s, 0.14 * s), (0.34 * s, 0.34 * s), (0.28 * s, 0.46 * s), (0.31 * s, 0.5 * s), (0.25 * s, 0.5 * s), (0.001, 0.46 * s)], zel, (x, y, 0.1 * s), 28)
    ico(0.3 * s, 3, mat('6aff4a', 0.2, 0.5, 2.4), (x, y, 0.55 * s), (1, 1, 0.1))
    for i in range(5):
        a = i * 1.3
        ico(0.045 * s, 1, mat('a8ff90', 0.2, 0.5, 3.0), (x + 0.15 * s * math.cos(a), y + 0.12 * s * math.sin(a), 0.62 * s + 0.05 * i), (1, 1, 1))
    for k in range(3):
        a = math.radians(90 + 120 * k)
        pret((x + math.cos(a) * 0.22 * s, y + math.sin(a) * 0.22 * s, 0.14 * s), (x + math.cos(a) * 0.28 * s, y + math.sin(a) * 0.28 * s, 0.0), 0.03 * s, zel, 6)
    for i in range(3):
        ico(0.05 * s, 1, mat('6a3a1a', 0.8), (x + (i - 1) * 0.12 * s, y + 0.34 * s, 0.03), (1.6, 1.0, 0.5))
        ico(0.03 * s, 1, mat('ff8a1a', 0.3, 0.5, 4.0), (x + (i - 1) * 0.12 * s, y + 0.34 * s, 0.07))


def oz_kociol():
    kociol(0.0, 0.0, 1.45)
    for x, y, s in ((0.5, -0.3, 0.7), (-0.5, -0.25, 0.5)):
        model2('Mushroom_Common', s * 0.4, x, y, 0)
    kepki_wokol(10, 0.75, 0.55, 87)


def oz_grzyby_neon():
    o = model2('Neon_Mushroom_Grove', 1.0, 0.0, 0.0, 20)
    swieci(o, '8dff6a', 0.4)
    kepki_wokol(10, 0.75, 0.55, 88)


def oz_drzewo_skrecone():
    o = model2('TwistedTree_2', 1.0, 0.0, 0.0, 20, wys=1.5)
    hsv_zmiana(o, 0.06, 0.8, 0.8)
    kepki_wokol(10, 0.7, 0.55, 89)


def oz_latarnia_zielona():
    o = model2('lamp_post_3d_v3', 0.5, 0.0, 0.0, 20, wys=1.5)
    hsv_zmiana(o, 0.0, 0.8, 0.9)
    ico(0.11, 2, mat('8dff6a', 0.3, 0.5, 7.0), (0.0, 0.0, 1.3))
    for x, y, s in ((0.4, -0.25, 0.8), (-0.4, -0.2, 0.6)):
        ico(0.15 * s, 2, mat('1a2a24', 0.1, 0.9), (x, y, 0.004), (1.6, 1.0, 0.03))
    kepki_wokol(10, 0.7, 0.55, 90)


def oz_przeszkoda_kociol_maly():
    kociol(0.0, 0.0, 1.1)
    ico(0.1, 2, mat('e0d8c4', 0.5), (0.4, -0.15, 0.1), (1.0, 0.8, 0.9))
    ico(0.07, 2, mat('e0d8c4', 0.5), (0.5, -0.05, 0.07))


# ====================================================================== Lochy
def oz_brama_mgla():
    o = model2('Mist_over_the_Old_Gate', 1.25, 0.0, 0.0, -18)
    hsv_zmiana(o, 0.0, 0.8, 0.8)
    kepki_wokol(8, 0.85, 0.5, 91)


def oz_ruiny():
    o = model2('medieval_ruined_keep', 1.25, 0.0, 0.0, 20)
    hsv_zmiana(o, 0.0, 0.5, 0.75)
    kepki_wokol(8, 0.9, 0.5, 92)


def oz_brazier():
    zel = mat('2a2a30', 0.4, 0.5, 0.0, 0.7)
    for a in (90, 210, 330):
        pret((math.cos(math.radians(a)) * 0.2, math.sin(math.radians(a)) * 0.2, 0.0), (math.cos(math.radians(a)) * 0.06, math.sin(math.radians(a)) * 0.06, 0.55), 0.025, zel, 6)
    tokarka([(0.001, 0.0), (0.12, 0.0), (0.26, 0.1), (0.28, 0.14), (0.24, 0.14), (0.001, 0.06)], zel, (0, 0, 0.55), 20)
    ico(0.2, 2, mat('ff6a1a', 0.3, 0.5, 3.0), (0, 0, 0.78), (1, 1, 1.5))
    ico(0.12, 2, mat('ffd060', 0.3, 0.5, 5.0), (0, 0, 0.78), (1, 1, 1.2))
    for i in range(3):
        ico(0.07 - i * 0.015, 2, mat('ffa030', 0.3, 0.5, 4.0), (0.05 * (i - 1), 0.02, 0.98 + i * 0.1), (0.8, 0.8, 1.6))
    for x, y in ((0.55, -0.3), (-0.55, -0.2)):
        for a in (90, 210, 330):
            pret((x + math.cos(math.radians(a)) * 0.12, y + math.sin(math.radians(a)) * 0.12, 0.0), (x + math.cos(math.radians(a)) * 0.04, y + math.sin(math.radians(a)) * 0.04, 0.34), 0.016, zel, 6)
        tokarka([(0.001, 0.0), (0.08, 0.0), (0.16, 0.06), (0.15, 0.08), (0.001, 0.04)], zel, (x, y, 0.34), 16)
        ico(0.1, 2, mat('ff6a1a', 0.3, 0.5, 3.0), (x, y, 0.5), (1, 1, 1.4))
    kepki_wokol(8, 0.9, 0.5, 93)


def oz_bloodstone():
    o = model2('Bloodstone_Core', 0.95, 0.0, 0.0, 20)
    swieci(o, 'ff3a3a', 0.5)
    kepki_wokol(8, 0.7, 0.5, 94)


def oz_kolumny_czaszki():
    kam = mat_malowany('kol', ['5a5e70', '6a6e80', '4a4e5e', '727688'], 5.0, 0.9)
    for x in (-0.35, 0.35):
        pud((x, 0, 0.05), (0.2, 0.2, 0.1), kam, 0.01)
        tokarka([(0.07, 0.0), (0.075, 0.6), (0.07, 0.9)], kam, (x, 0, 0.1), 14)
        pud((x, 0, 1.02), (0.2, 0.2, 0.08), kam, 0.01)
        ico(0.09, 2, mat('e0d8c4', 0.5), (x, -0.02, 1.15), (1, 1.1, 0.95))
        for s in (-1, 1):
            ico(0.022, 1, mat('1a1208', 0.8), (x + s * 0.035, -0.09, 1.17))
            ico(0.012, 1, mat('ff7a1a', 0.3, 0.5, 4.0), (x + s * 0.035, -0.1, 1.17))
        pud((x, -0.02, 1.06), (0.06, 0.05, 0.05), mat('e0d8c4', 0.5), 0.005)
    kepki_wokol(8, 0.8, 0.5, 95)


def oz_przeszkoda_runy_glazy():
    kam = mat_malowany('runa', ['4a4e5e', '5a5e70', '3e4252', '666a7c'], 5.0, 0.9)
    for x, y, s, r in ((0.0, 0.0, 0.62, 12), (0.34, -0.12, 0.42, -18), (-0.32, -0.1, 0.46, 25)):
        pud((x, y, s * 0.5), (s * 0.55, s * 0.4, s), kam, 0.03, r, 0, 4)
        ico(s * 0.3, 2, kam, (x, y, s), (0.9, 0.7, 0.55))
        kub_swiecacy((x, y - s * 0.205, s * 0.55), (s * 0.04, 0.008, s * 0.3), 'ff9a2a' if x >= 0 else '6fe8ff', 3.5)
        kub_swiecacy((x, y - s * 0.205, s * 0.62), (s * 0.22, 0.008, s * 0.04), 'ff9a2a' if x >= 0 else '6fe8ff', 3.5)


# ====================================================================== Krucjata
def oz_brama_krucjata():
    o = model2('Azure_Spire_Gate', 1.3, 0.0, 0.0, -18)
    kepki_wokol(10, 0.9, 0.5, 96)


def choragiew(x, y, kol, wys=1.0):
    pret((x, y, 0), (x, y, wys), 0.016, mat('c9a040', 0.35, 0.5, 0.0, 0.8), 8)
    ico(0.03, 2, mat('ffd23a', 0.3, 0.6, 1.0), (x, y, wys + 0.02))
    v = [(x + 0.02, y, wys - 0.04), (x + 0.3, y, wys - 0.05), (x + 0.3, y, wys - 0.36), (x + 0.16, y, wys - 0.28), (x + 0.02, y, wys - 0.36)]
    obiekt('f', v, [tuple(range(5))], mat(kol, 0.7))
    pud((x + 0.16, y - 0.003, wys - 0.17), (0.05, 0.004, 0.2), mat('f4eee0', 0.6), 0.0)
    pud((x + 0.16, y - 0.003, wys - 0.17), (0.18, 0.004, 0.05), mat('f4eee0', 0.6), 0.0)


def oz_chorazy():
    choragiew(-0.4, 0.0, '2a5ac8', 1.15)
    choragiew(0.0, 0.1, 'c8302a', 1.3)
    choragiew(0.4, -0.05, '2a5ac8', 1.1)
    for x in (-0.4, 0.0, 0.4):
        tokarka([(0.001, 0.0), (0.09, 0.0), (0.08, 0.05), (0.001, 0.05)], mat('8a8478', 0.9), (x, 0.1 if x == 0 else (0 if x < 0 else -0.05), 0), 12)
    kepki_wokol(10, 0.8, 0.5, 97)


def oz_namiot_turniej():
    stozek_pasy((0, 0, 0.3), 0.62, 0.3, 0.95, '2a5ac8', 'f4eee0', 12)
    pasy((0, 0, 0), 0.5, 0.3, '2a5ac8', 'f4eee0', 12)
    pret((0, 0, 0.95), (0, 0, 1.18), 0.012, mat('c9a040', 0.4, 0.5, 0.0, 0.7), 6)
    v = [(0.0, 0.0, 1.14), (0.0, 0.0, 1.28), (0.2, 0.0, 1.21)]
    obiekt('flaga', v, [(0, 1, 2)], mat('c8302a', 0.7))
    pud((0.0, -0.5, 0.12), (0.22, 0.04, 0.24), mat('2a1a10', 0.8), 0.01)
    kepki_wokol(8, 0.8, 0.6, 98)


def oz_fontanna():
    o = model2('Stone_Sentinel_Fountain_X', 1.05, 0.0, 0.0, 10)
    kepki_wokol(8, 0.8, 0.5, 99)


def oz_drzewa_kwiaty():
    model2('CommonTree_1', 0.9, -0.2, 0.1, 30, wys=1.35)
    model2('CommonTree_2', 0.7, 0.4, -0.1, 80, wys=1.1)
    for x, y in ((-0.5, -0.35), (0.1, -0.4), (0.55, 0.3)):
        model2('Bush_Common_Flowers', 0.4, x, y, 20)
    kepki_wokol(10, 0.8, 0.5, 100)


def oz_przeszkoda_miecz_kamien():
    kam = mat_malowany('mk', ['7a7e88', '8a8e98', '6a6e78', '989ca6'], 5.0, 0.9)
    ico(0.34, 3, kam, (0, 0.05, 0.22), (1.2, 1.0, 0.8), szum_=0.28, ziarno=7, bevel=0.03)
    ico(0.2, 3, kam, (0.35, -0.12, 0.12), (1.2, 1.0, 0.8), szum_=0.28, ziarno=9)
    st = mat('d8dee8', 0.2, 0.6, 0.0, 0.9)
    pud((0.0, 0.0, 0.76), (0.07, 0.015, 0.7), st, 0.008)
    pud((0.0, 0.0, 0.42), (0.28, 0.04, 0.05), mat('c9a040', 0.3, 0.5, 0.0, 0.8), 0.006)
    pret((0.0, 0.0, 0.2), (0.0, 0.0, 0.42), 0.022, mat('4a2a1a', 0.7), 8)
    ico(0.035, 2, mat('c9a040', 0.3, 0.5, 0.0, 0.8), (0.0, 0.0, 0.18))
    for i in range(6):
        a = i * 1.1
        ico(0.045, 1, mat('fff0a0', 0.4, 0.5, 2.0), (0.1 * math.cos(a), 0.1 * math.sin(a), 0.5 + 0.06 * i))


# ====================================================================== dispatch
def plot_zestaw():
    return {'night': oz_plot_zelazny, 'machines': oz_plot_barierki, 'pumpkin': oz_plot_drewniany}.get(MOTYW)


if 'ozdoby' in CO:
    for nazwa in SP['ozdoby']:
        if _ONLY and nazwa not in _ONLY:
            continue
        render_ozdoby(nazwa, globals()['oz_' + nazwa])
if 'przeszkoda' in CO:
    render_ozdoby('przeszkoda', globals()['oz_przeszkoda_' + SP['przeszkoda']])
if 'plot' in CO:
    pz = plot_zestaw()
    if pz:
        render_ozdoby('plot', pz)
