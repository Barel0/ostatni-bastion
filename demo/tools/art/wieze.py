# 32 wieże: po 4 na frakcję (zaakceptowane szkice W1–W32).

# ================================================================ KRÓLEWSKA KORONA
KS, KT, KB, KG = '9aa3ad', '6f7883', '3f77c9', 'f2c64a'


def kor_archer():
    top = body(0, 0, 0, 0.5, 0.42, 0.95, KS, KT)
    windows(0, 0, 0.55, 0.47)
    door(0, 0, 0.1, 0.52)
    cyl(0, 0, top, 0.6, 0.12, KT, seg=8)
    z = top + 0.12
    merlons(0, 0, z, 0.53, KS, 8, 0.14)
    # smukła wieżyczka z tyłu, a z przodu otwarte stanowisko dwóch łuczników
    cyl(0.08, 0.28, z, 0.17, 0.5, KS, r2=0.15, seg=8)
    windows(0.08, 0.28, z + 0.18, 0.15, angles=(262,), wd=0.07, ht=0.18)
    roof(0.08, 0.28, z + 0.5, 0.27, 0.44, KB, seg=8, eave=KG)
    flag(0.08, 0.28, z + 0.94, '4b8fe2', 0.3, 0.65)
    for x, yw, tip in [(-0.3, 0.25, (-0.8, -0.62)), (0.34, 1.05, (0.12, -0.92))]:
        bow(x, -0.34, z + 0.46, 0.38, col='b97c3c', yaw=yw)
        arrow((x + 0.12, -0.2, z + 0.46), (tip[0], tip[1], z + 0.52), head='f4f7fa', feather=KB, r=0.026)
    rod((-0.4, 0.14, z), (-0.42, 0.14, z + 0.34), 0.1, '6b4128', seg=8)
    for dx in (-0.05, 0.02, 0.07):
        arrow((-0.41 + dx, 0.14, z + 0.2), (-0.43 + dx * 1.9, 0.12, z + 0.5), feather=KB, r=0.014)
    for x in (-0.24, 0.24):
        cloth(x, -0.52, 0.98, 0.18, 0.44, '3f77c9', cross=KG)


def kor_bombard():
    cyl(0, 0, 0, 0.84, 0.16, KT, r2=0.8, seg=8)
    cyl(0, 0, 0.16, 0.76, 0.56, KS, r2=0.68, seg=8)
    cyl(0, 0, 0.72, 0.76, 0.1, KT, seg=8)
    for a in (45, 90, 135, 180, 0):
        x, y = 0.66 * math.cos(math.radians(a)), 0.66 * math.sin(math.radians(a))
        box(x, y, 0.82, 0.17, 0.34, 0.24, KS, rz=math.radians(a))
        box(x, y, 1.06, 0.2, 0.37, 0.05, KB, rz=math.radians(a))
    door(0, 0, 0.14, 0.73)
    cyl(0, 0.08, 0.82, 0.3, 0.12, '6b4128', seg=10)
    box(0, 0.02, 0.9, 0.5, 0.42, 0.2, '8a5a32')
    cannon((0, 0.3, 1.18), (0, -0.62, 1.34), 0.23, ring=KG)
    for x in (-0.32, 0.32):
        wheel(x, 0.04, 1.06, 0.2, yaw=math.pi / 2, spokes=6)
    balls(0.52, -0.2, 0.82, 0.08)
    for x in (-0.36, 0.36):
        cloth(x, -0.74, 0.66, 0.2, 0.42, '3f77c9', cross=KG)
    flag(-0.52, 0.42, 1.08, '4b8fe2', 0.62, 0.8)


def kor_lookout():
    top = body(0, 0, 0, 0.36, 0.25, 1.22, KS, KT, seg=8)
    windows(0, 0, 0.5, 0.32, angles=(262,))
    windows(0, 0, 0.98, 0.28, angles=(262,))
    door(0, 0, 0.1, 0.37, wd=0.18, ht=0.28)
    cyl(0, 0, top - 0.02, 0.28, 0.14, KT, r2=0.52, seg=8)
    cyl(0, 0, top + 0.12, 0.5, 0.08, KT, seg=8)
    torus(0, 0, top + 0.2, 0.49, 0.03, KG)
    z = top + 0.2
    cyl(0, 0, z, 0.1, 0.16, '6b4128', seg=8)
    rod((0.28, 0.3, z + 0.18), (-0.34, -0.5, z + 0.26), 0.07, '8a5a32')
    for s in (-1, 1):
        rod((-0.2, -0.32, z + 0.25), (-0.2 + s * 0.48, -0.32 - s * 0.36 + 0.14, z + 0.27), 0.045, KB, r2=0.02)
        rod((-0.2 + s * 0.48, -0.18 - s * 0.36, z + 0.27), (0.12, 0.09, z + 0.23), 0.008, 'eee6d0', seg=4)
    arrow((0.18, 0.18, z + 0.31), (-0.46, -0.66, z + 0.38), head=KG, feather=KB, r=0.024)
    for x in (-0.3, 0.3):
        flag(x * 1.1, 0.34, top + 0.18, '4b8fe2', 0.42, 0.65)
    cloth(0, -0.34, 1.2, 0.2, 0.56, '3f77c9', cross=KG)


def kor_windmill():
    top = body(0, 0.1, 0, 0.55, 0.38, 1.12, KS, KT, seg=10)
    windows(0, 0.1, 0.5, 0.5, angles=(214, 318))
    door(0, 0.1, 0.12, 0.55, angle=262)
    roof(0, 0.1, top, 0.52, 0.55, KB, seg=10, eave=KG)
    hz = 1.22
    rod((0, -0.2, hz), (0, -0.56, hz), 0.09, '5a3a22', seg=10)
    for i in range(4):
        a = math.radians(45 + 90 * i + 8)
        ux, uz = math.cos(a), math.sin(a)
        vx, vz = -uz, ux
        rod((0, -0.56, hz), (ux * 0.9, -0.56, hz + uz * 0.9), 0.035, '6b4128')
        pts = [(ux * d + vx * w, uz * d + vz * w) for d, w in [(0.22, 0.03), (0.88, 0.03), (0.88, 0.29), (0.22, 0.2)]]
        plate(0, -0.575, hz, pts, 0.03, 'f1ead8')
        q = [(ux * d + vx * w, uz * d + vz * w) for d, w in [(0.66, 0.05), (0.8, 0.05), (0.8, 0.26), (0.66, 0.24)]]
        plate(0, -0.595, hz, q, 0.012, KB)
    ball(0, -0.62, hz, 0.1, KG, mat=shiny(KG), sub=2)
    flag(0, 0.1, top + 0.55, '4b8fe2', 0.32, 0.65)


# ================================================================ LEŚNE BRACTWO
LW, LW2, LG, LC = '7d4f30', '9a663c', '3f8a37', 'e9d9a6'


def trunk(x, y, z, r, h, col=LW, roots=5, rr=1.0):
    cyl(x, y, z, r * 1.2, h * 0.25, '6f452a', r2=r, seg=9)
    cyl(x, y, z + h * 0.25, r, h * 0.75, col, r2=r * 0.78, seg=9)
    for i in range(roots):
        a = math.radians(200 + 360 / roots * i)
        rod((x + r * 0.75 * math.cos(a), y + r * 0.75 * math.sin(a), z + 0.22), (x + r * 1.75 * rr * math.cos(a), y + r * 1.75 * rr * math.sin(a), z + 0.02), r * 0.3, '6f452a', r2=0.03)


def las_archer():
    trunk(0, 0.12, 0, 0.3, 1.2)
    cyl(0, 0.12, 1.16, 0.36, 0.1, LW2, r2=0.62, seg=9)
    for i in range(16):
        a = 2 * math.pi * i / 16
        rod((0.57 * math.cos(a), 0.12 + 0.57 * math.sin(a), 1.24), (0.66 * math.cos(a), 0.12 + 0.66 * math.sin(a), 1.5), 0.045, 'a9763f', r2=0.02, seg=5)
    torus(0, 0.12, 1.4, 0.62, 0.035, 'c99a58', mat=flat('c99a58'))
    for a in (40, 140):
        rod((0.34 * math.cos(math.radians(a)), 0.12 + 0.34 * math.sin(math.radians(a)), 1.3), (0.3 * math.cos(math.radians(a)), 0.12 + 0.3 * math.sin(math.radians(a)), 1.85), 0.04, LW)
    for i, (x, y, z, r) in enumerate([(0, 0.4, 2.02, 0.42), (-0.36, 0.3, 1.88, 0.27), (0.38, 0.28, 1.9, 0.28)]):
        leaves(x, y, z, r, i)
    bow(-0.2, -0.46, 1.62, 0.32, col='c99a58', yaw=-0.15)
    arrow((-0.12, -0.44, 1.6), (-0.58, -0.66, 1.7), feather='7bd35a')
    rod((0.34, -0.3, 1.34), (0.4, -0.32, 1.68), 0.09, '6b4128', seg=8)
    for dx in (-0.04, 0.03, 0.08):
        arrow((0.36 + dx, -0.31, 1.55), (0.4 + dx * 1.7, -0.33, 1.8), feather='7bd35a', head='c9a066', r=0.012)
    M('hex', 'ladder', -0.06, -0.34, 0.02, 0, h=1.15)
    leaves(0.56, -0.28, 0.14, 0.2, 2)


def las_sawmill():
    pad('7c9150', 0.82)
    box(-0.12, 0.3, 0.07, 0.86, 0.52, 0.62, '8a5a38')
    for i in range(4):
        rod((-0.6, 0.03, 0.14 + i * 0.16), (0.36, 0.03, 0.14 + i * 0.16), 0.075, '9a663c' if i % 2 else '86552f')
    door(-0.12, 0.3, 0.07, 0.29, angle=270, wd=0.22, ht=0.36)
    gable(-0.12, 0.3, 0.69, 1.08, 0.72, 0.46, '86552f', LG)
    for y in (-0.14, -0.42):
        rod((0.16, y, 0.07), (0.16, y, 0.52), 0.055, LW)
        rod((0.74, y, 0.07), (0.74, y, 0.52), 0.055, LW)
        rod((0.12, y, 0.34), (0.78, y, 0.34), 0.05, LW2)
    sawdisc(0.45, -0.28, 0.7, 0.46, 'cdd5dc', teeth=16)
    rod((0.45, -0.46, 0.7), (0.45, -0.1, 0.7), 0.05, '5a3a22')
    for i, (x, y, z) in enumerate([(-0.58, -0.46, 0.17), (-0.34, -0.5, 0.17), (-0.46, -0.48, 0.36)]):
        rod((x - 0.04, y - 0.18, z), (x + 0.04, y + 0.2, z), 0.12, '8a5a38', seg=9)
        rod((x - 0.045, y - 0.19, z), (x - 0.04, y - 0.18, z), 0.085, 'e0b877', seg=9)
    leaves(-0.66, 0.35, 0.28, 0.24, 1)
    pine(0.58, 0.45, 0.05, 1.2)


def las_tavern():
    trunk(0, 0.14, 0, 0.52, 0.98, roots=6, rr=0.9)
    cyl(0, 0.14, 0.98, 0.44, 0.04, 'c99a58', seg=9)
    cyl(0, 0.14, 0.99, 0.78, 0.18, 'f0e3c8', r2=0.74, seg=12)
    ball(0, 0.14, 1.16, 0.77, 'c8452f', squash=0.62, sub=2, half=True)
    for x, y, z, r in [(-0.38, -0.34, 1.42, 0.12), (0.2, -0.36, 1.52, 0.14), (0.5, 0.0, 1.38, 0.1), (-0.05, 0.1, 1.63, 0.12), (-0.52, 0.2, 1.34, 0.09)]:
        ball(x, y, z, r, 'f6efdc', squash=0.45, sub=1)
    door(0, 0.14, 0.12, 0.5, col='2e1c10', angle=266, wd=0.34, ht=0.5)
    torus(0.0, -0.4, 0.38, 0.2, 0.03, 'c99a58', mat=flat('c99a58'), rx=math.pi / 2)
    ball(-0.36, -0.28, 0.72, 0.07, 'ffd85a', emit=1.2, sub=1)
    light(-0.36, -0.5, 0.7, 'ffc04a', 3)
    lbarrel((0.5, -0.46, 0.17), (1, -0.25, 0), 0.17, 0.4)
    lbarrel((0.54, -0.42, 0.47), (1, -0.25, 0), 0.15, 0.36)
    barrel(-0.58, -0.4, 0.02, 0.17, 0.36)
    for x, y, s in [(-0.72, -0.05, 1.0), (0.2, -0.74, 0.7)]:
        cyl(x, y, 0, 0.05 * s, 0.16 * s, 'f0e3c8', seg=7)
        ball(x, y, 0.15 * s, 0.13 * s, 'c8452f', squash=0.65, sub=1, half=True)


def las_trebuchet():
    pad('7c9150', 0.8)
    for s in (-1, 1):
        rod((s * 0.52, -0.3, 0.05), (s * 0.3, 0.1, 0.82), 0.065, '5f3c22')
        rod((s * 0.52, 0.46, 0.05), (s * 0.3, 0.1, 0.82), 0.065, '5f3c22')
        rod((s * 0.5, -0.24, 0.3), (s * 0.5, 0.4, 0.3), 0.045, LW2)
    rod((-0.42, 0.1, 0.8), (0.42, 0.1, 0.8), 0.07, '6f452a')
    rod((0, 0.56, 0.34), (0, 0.1, 0.84), 0.15, 'c0844c', r2=0.13)
    rod((0, 0.1, 0.84), (-0.02, -0.46, 1.9), 0.13, 'c0844c', r2=0.07)
    rod((-0.01, -0.22, 1.45), (-0.38, -0.26, 1.78), 0.05, 'c0844c', r2=0.02)
    for i, (x, y, z, r) in enumerate([(-0.4, -0.27, 1.86, 0.17), (0.0, 0.56, 0.24, 0.2), (0.2, 0.58, 0.4, 0.15)]):
        leaves(x, y, z, r, i)
    for dx in (-0.14, 0.14):
        rod((-0.02, -0.46, 1.9), (dx, -0.66, 1.74), 0.018, 'e8d9a8', seg=4)
    ball(0.0, -0.68, 1.76, 0.27, 'a9aca2', jitter=0.13, seed=4, sub=1)
    for x, y, r in [(0.62, 0.3, 0.12), (0.7, 0.08, 0.09)]:
        ball(x, y, r * 0.9, r, '8d8f86', jitter=0.14, seed=int(r * 100), sub=1)


# ================================================================ ZŁOTA GILDIA
GG, GS, GT = 'f4b82c', 'b4ab9c', '8f877a'


def coins(x, y, z, n=5, r=0.085):
    for i in range(n):
        cyl(x + 0.008 * (i % 2), y, z + i * 0.036, r, 0.03, GG, seg=10, mat=shiny(GG))


def gil_bombard():
    cyl(0, 0, 0, 0.8, 0.14, GT, seg=12)
    cyl(0, 0, 0.14, 0.64, 0.62, 'cbc3b4', seg=12)
    for a in range(0, 360, 45):
        x, y = 0.69 * math.cos(math.radians(a + 22)), 0.69 * math.sin(math.radians(a + 22))
        cyl(x, y, 0.14, 0.065, 0.62, 'efe9dc', seg=8)
    cyl(0, 0, 0.76, 0.76, 0.12, GS, seg=12)
    torus(0, 0, 0.9, 0.66, 0.055, GG, mat=shiny(GG))
    ball(0, 0.04, 0.88, 0.42, GG, squash=0.55, mat=shiny(GG), sub=3, half=True)
    cannon((0.24, 0.16, 1.04), (-0.46, -0.18, 1.9), 0.31, col='7a4a1c', ring=GG, mat=flat('8a5420'))
    for x in (-0.3, 0.34):
        box(x * 0.9, 0.12 + x * 0.2, 0.9, 0.14, 0.34, 0.34, '5a3a22', rz=0.45)
    door(0, 0, 0.14, 0.63)
    coins(0.58, -0.5, 0.14, 7)
    coins(0.74, -0.32, 0.14, 4)
    M('dun', 'chest_large_gold', -0.58, -0.52, 0.12, -20, w=0.4)


def gil_tavern():
    pad('b9b0a0', 0.82)
    box(0, 0.12, 0.07, 0.98, 0.74, 0.68, 'e8d9b4')
    for x in (-0.49, -0.17, 0.17, 0.49):
        box(x, -0.27, 0.07, 0.07, 0.05, 0.68, '7a4a28')
    box(0, -0.27, 0.68, 1.04, 0.06, 0.07, '7a4a28')
    door(0, 0.12, 0.07, 0.39, angle=270, wd=0.24, ht=0.44)
    for x in (-0.33, 0.33):
        box(x, -0.28, 0.32, 0.18, 0.04, 0.22, 'ffd76a', emit=0.9)
    box(0, 0.12, 0.75, 1.08, 0.84, 0.09, 'c9892a')
    for x in (-0.3, 0.3):
        box(x, 0.12, 0.84, 0.14, 0.62, 0.16, '7a4a28')
    lbarrel((0, 0.12, 1.34), (1, 0, 0), 0.44, 1.08, col='9c5c30', band=GG, lid='c98f52')
    torus(-0.555, 0.12, 1.34, 0.28, 0.025, GG, mat=shiny(GG), ry=math.pi / 2)
    rod((-0.56, 0.12, 1.2), (-0.74, 0.12, 1.2), 0.035, GG, mat=shiny(GG))
    rod((-0.72, 0.12, 1.2), (-0.72, 0.12, 1.05), 0.025, GG, mat=shiny(GG))
    cyl(-0.72, 0.12, 0.86, 0.09, 0.14, GG, r2=0.11, seg=10, mat=shiny(GG))
    barrel(0.58, -0.42, 0.07, 0.17, 0.4, band=GG)
    barrel(0.36, -0.58, 0.07, 0.14, 0.32, band=GG)
    barrel(-0.52, -0.5, 0.07, 0.16, 0.36, band=GG)
    flag(0.42, 0.12, 1.74, 'e0a526', 0.45, 0.75)


def gil_sawmill():
    cyl(0, 0, 0, 0.82, 0.12, GT, seg=8)
    box(0, 0.26, 0.12, 0.92, 0.5, 0.82, '3d3548')
    box(0, 0.26, 0.94, 1.02, 0.6, 0.1, 'cbc3b4')
    gable(0, 0.26, 1.04, 1.06, 0.64, 0.4, '3d3548', '7a4a1c')
    for x in (-0.4, 0.4):
        cyl(x, -0.03, 0.12, 0.075, 0.82, 'efe9dc', seg=8)
        box(x, -0.03, 0.9, 0.2, 0.2, 0.07, GG, mat=shiny(GG))
    box(0, -0.1, 0.12, 0.74, 0.34, 0.2, '7a4a28')
    rod((0, -0.04, 0.72), (0, -0.085, 0.72), 0.57, '241c33', seg=20)
    sawdisc(0, -0.14, 0.72, 0.5, 'ffd24a', teeth=14, mat=shiny('ffd24a', 0.45, 0.25), hub='5a3a22')
    for i in range(6):
        a = math.radians(60 * i)
        ball(0.2 * math.cos(a), -0.22, 0.7 + 0.2 * math.sin(a), 0.035, 'fff0b8', sub=1)
    for i in range(3):
        cyl(0.62, -0.42 + 0.02 * i, 0.12 + i * 0.05, 0.14, 0.045, GG, seg=12, mat=shiny(GG))
    cyl(0.52, -0.6, 0.12, 0.13, 0.03, GG, seg=12, mat=shiny(GG))
    coins(-0.6, -0.42, 0.12, 6)
    coins(-0.42, -0.6, 0.12, 3)
    ball(0, 0.26, 1.5, 0.1, GG, mat=shiny(GG), sub=2)


def gil_forge():
    pad('8f877a', 0.82, 0.1)
    for x in (-0.56, 0.56):
        box(x, 0.1, 0.1, 0.2, 0.28, 1.5, 'cbc3b4')
        box(x, 0.1, 0.1, 0.28, 0.36, 0.14, GS)
        cyl(x, 0.1, 1.6, 0.18, 0.24, GG, r2=0.0, seg=4, mat=shiny(GG), rz=math.pi / 4)
    box(0, 0.1, 1.46, 1.34, 0.3, 0.18, '7a4a28')
    gear(0, -0.1, 1.56, 0.24, GG, teeth=10, mat=shiny(GG))
    rod((0, 0.02, 1.46), (0, 0.02, 1.05), 0.06, '6b6f78')
    cyl(0, 0.02, 0.8, 0.27, 0.28, GG, seg=10, mat=shiny(GG))
    torus(0, 0.02, 0.84, 0.275, 0.03, 'b8782a', mat=shiny('b8782a'))
    cyl(0, 0.02, 0.1, 0.34, 0.26, '55575f', r2=0.27, seg=10)
    cyl(0, 0.02, 0.36, 0.3, 0.06, GG, seg=14, mat=shiny(GG))
    cyl(0, 0.02, 0.42, 0.13, 0.012, 'ffe9a0', seg=10, emit=0.9)
    for x, y, z in [(-0.34, -0.2, 0.66), (0.36, -0.16, 0.58), (0.24, -0.3, 0.78), (-0.22, -0.34, 0.5)]:
        ball(x, y, z, 0.035, 'fff0a0', emit=1.6, sub=1)
    light(0, -0.5, 0.55, 'ffcf4a', 7)
    coins(-0.48, -0.46, 0.1, 8)
    coins(-0.3, -0.58, 0.1, 4)
    M('res', 'Gold_Bars_Stack_Small', 0.5, -0.48, 0.1, 20, w=0.4)


# ================================================================ CZERWONY ZAKON
ZW, ZT, ZR, ZG = 'e6dfd2', 'a49c8e', 'c62f2f', 'f2c64a'


def holy_cross(x, y, z, h, col=ZG, t=0.07):
    box(x, y, z, t, t, h, col, mat=shiny(col))
    box(x, y, z + h * 0.58, h * 0.62, t, t, col, mat=shiny(col))


def zak_forge():
    pad(ZT, 0.82, 0.1)
    cyl(0, 0.1, 0.1, 0.62, 0.12, ZW, seg=8)
    for x in (-0.6, 0.6):
        cyl(x, 0.28, 0.1, 0.12, 0.86, ZW, seg=8)
        cyl(x, 0.28, 0.96, 0.17, 0.09, ZT, seg=8)
        roof(x, 0.28, 1.05, 0.18, 0.3, ZR, seg=8, tip=ZG)
        cloth(x, 0.13, 0.88, 0.2, 0.56, ZR, cross='f4efe4')
    # kowadło
    cyl(-0.12, -0.16, 0.22, 0.3, 0.24, '55575f', r2=0.2, seg=8)
    box(-0.12, -0.16, 0.46, 0.66, 0.34, 0.13, '3f424a')
    rod((0.2, -0.16, 0.54), (0.46, -0.16, 0.56), 0.09, '3f424a', r2=0.02, seg=6)
    box(-0.14, -0.16, 0.59, 0.3, 0.2, 0.025, 'ffd23c', emit=1.4)
    # święty młot: trzonek i poprzeczna głowica, przechylone jak w zamachu
    grip, top = V3((0.4, -0.12, 0.72)), V3((-0.1, -0.2, 1.74))
    up = (top - grip).normalized()
    side = V3((up.z, 0.0, -up.x)).normalized()
    rod(grip, top, 0.07, '8a5a32')
    ball(grip.x + up.x * -0.03, grip.y, grip.z - 0.05, 0.1, ZG, mat=shiny(ZG), sub=1)
    h0, h1 = top - side * 0.44, top + side * 0.44
    rod(h0, h1, 0.22, 'c3ccd8', seg=4, mat=shiny('c3ccd8', 0.5, 0.3))
    for k in (0.0, 0.88):
        rod(h0.lerp(h1, k), h0.lerp(h1, k + 0.12), 0.265, ZG, seg=4, mat=shiny(ZG))
    rod(h0.lerp(h1, 0.44), h0.lerp(h1, 0.56), 0.235, ZR, seg=4)
    holy_cross(top.x + up.x * 0.17, top.y, top.z + 0.14, 0.26)
    for x, y, z in [(-0.5, -0.4, 0.7), (0.24, -0.42, 0.66), (-0.3, -0.5, 0.82), (0.06, -0.46, 0.8)]:
        ball(x, y, z, 0.035, 'ffd23c', emit=1.7, sub=1)
    light(-0.1, -0.6, 0.75, 'ffcf4a', 6)
    brazier(0.6, -0.44, 0.1, 0.75)


def zak_windmill():
    top = body(0, 0.14, 0, 0.5, 0.34, 1.18, ZW, ZT, seg=8)
    windows(0, 0.14, 0.4, 0.46, angles=(214, 318))
    door(0, 0.14, 0.1, 0.51, angle=262, col='7a2a22')
    roof(0, 0.14, top, 0.46, 0.5, ZR, seg=8, tip=None, eave=ZG)
    holy_cross(0, 0.14, top + 0.48, 0.3)
    hz = 1.18
    rod((0, -0.16, hz), (0, -0.52, hz), 0.08, '6b4128', seg=10)
    for i in range(4):
        a = math.radians(90 * i + 12)
        ux, uz = math.cos(a), math.sin(a)
        vx, vz = -uz, ux
        # ramię w kształcie ostrza krzyża: rozszerza się ku końcowi
        pts = [(ux * d + vx * w, uz * d + vz * w) for d, w in [(0.12, 0.06), (0.66, 0.09), (0.9, 0.23), (0.8, 0.0), (0.9, -0.23), (0.66, -0.09), (0.12, -0.06)]]
        plate(0, -0.545, hz, pts, 0.05, ZR)
        q = [(ux * d + vx * w, uz * d + vz * w) for d, w in [(0.14, 0.017), (0.7, 0.017), (0.7, -0.017), (0.14, -0.017)]]
        plate(0, -0.575, hz, q, 0.014, 'e8edf2')
    torus(0, -0.59, hz, 0.19, 0.035, ZG, mat=shiny(ZG), rx=math.pi / 2)
    ball(0, -0.6, hz, 0.085, ZG, mat=shiny(ZG), sub=2)


def zak_trebuchet():
    cyl(0, 0, 0, 0.84, 0.14, ZT, seg=8)
    cyl(0, 0, 0.14, 0.72, 0.28, ZW, r2=0.68, seg=8)
    merlons(0, 0.0, 0.42, 0.62, ZW, 8, 0.13)
    for s in (-1, 1):
        for y in (-0.26, 0.4):
            rod((s * 0.38, y, 0.42), (s * 0.24, 0.07, 1.24), 0.07, '7a2a22')
        box(s * 0.31, 0.07, 0.42, 0.1, 0.78, 0.1, '5a3a22')
    rod((-0.34, 0.07, 1.22), (0.34, 0.07, 1.22), 0.06, ZG, mat=shiny(ZG))
    rod((0, 0.56, 0.74), (0, -0.4, 1.78), 0.075, '8a5a32', r2=0.045)
    box(0, 0.54, 0.42, 0.38, 0.28, 0.36, '8d8578')
    for z in (0.46, 0.7):
        box(0, 0.54, z, 0.42, 0.32, 0.05, ZG, mat=shiny(ZG))
    cyl(0, -0.44, 1.74, 0.08, 0.1, '4a4a52', r2=0.2, seg=8)
    ball(0, -0.44, 1.92, 0.14, 'ff8a1c', emit=1.1, sub=1)
    flame(0, -0.44, 1.96, 1.15)
    cloth(0, -0.76, 0.42, 0.3, 0.34, ZR, cross='f4efe4')
    for x in (-0.66, 0.66):
        brazier(x, -0.36, 0.14, 0.62, glow=False)
    flag(-0.55, 0.45, 0.42, 'd4473f', 0.7, 0.75)


def zak_lookout():
    cyl(0, 0, 0, 0.5, 0.14, ZT, seg=4, rz=math.pi / 4)
    box(0, 0, 0.14, 0.52, 0.52, 0.98, ZW)
    box(0, 0, 1.12, 0.64, 0.64, 0.1, ZT)
    for x in (-0.23, 0.23):
        for y in (-0.23, 0.23):
            box(x, y, 1.22, 0.1, 0.1, 0.52, ZW)
    box(0, 0, 1.74, 0.64, 0.64, 0.1, ZT)
    cyl(0, 0, 1.4, 0.2, 0.24, ZG, r2=0.1, seg=10, mat=shiny(ZG, 0.55, 0.3))
    ball(0, 0, 1.38, 0.055, ZG, mat=shiny(ZG), sub=1)
    rod((0, 0, 1.62), (0, 0, 1.76), 0.02, '5a3a22')
    cyl(0, 0, 1.84, 0.46, 0.5, ZR, r2=0.0, seg=4, rz=math.pi / 4)
    holy_cross(0, 0, 2.3, 0.3)
    door(0, 0, 0.14, 0.27, angle=270, col='7a2a22', wd=0.2, ht=0.34)
    cloth(0, -0.29, 1.06, 0.26, 0.48, ZR, cross='f4efe4')
    # kusza strażnika wysunięta w stronę wroga
    rod((-0.2, -0.2, 1.28), (-0.62, -0.62, 1.33), 0.04, '5a3a22')
    rod((-0.74, -0.38, 1.33), (-0.36, -0.76, 1.33), 0.03, 'c9962a', mat=shiny('c9962a'))
    arrow((-0.26, -0.26, 1.37), (-0.76, -0.76, 1.4), head=ZG, feather=ZR, r=0.02)
    for x in (-0.55, 0.55):
        brazier(x, -0.34 if x < 0 else -0.42, 0.0, 0.62, glow=False)


# ================================================================ CZARNA CYTADELA
CD, CD2, CB, CGL = '45405a', '2a2733', 'e3dac0', '43f0a8'


def skull_at(x, y, z, w, r=0.0):
    M('hal', 'skull', x, y, z, r, w=w)


def soul_eyes(x, y, z, dx, rr=0.035):
    for s in (-1, 1):
        ball(x + s * dx, y, z, rr, CGL, emit=1.5, sub=1)


def cyt_windmill():
    pad(CD2, 0.8, 0.1, 7)
    cyl(0, 0.14, 0.1, 0.34, 0.5, CD, r2=0.2, seg=6)
    cyl(0, 0.14, 0.6, 0.18, 0.72, '332f40', r2=0.13, seg=6)
    windows(0, 0.14, 0.28, 0.3, col=CGL, angles=(262,), emit=1.2, wd=0.1, ht=0.2)
    hz = 1.36
    rod((0, 0.14, hz - 0.1), (0, -0.28, hz), 0.07, CD2)
    for i in range(4):
        a = math.radians(90 * i + 24)
        ux, uz = math.cos(a), math.sin(a)
        vx, vz = -uz, ux
        rod((0, -0.3, hz), (ux * 0.72, -0.3, hz + uz * 0.72), 0.045, '5a4650')
        pts = [(ux * d + vx * w, uz * d + vz * w) for d, w in [(0.62, 0.0), (0.8, 0.04), (0.84, -0.2), (0.7, -0.42), (0.44, -0.55), (0.62, -0.3), (0.66, -0.1)]]
        plate(0, -0.33, hz, pts, 0.035, 'c9d2da', mat=shiny('c9d2da', 0.6, 0.25))
    skull_at(0, -0.36, hz - 0.17, 0.36)
    soul_eyes(0, -0.52, hz - 0.01, 0.065)
    flame(0, 0.16, hz + 0.16, 0.8, glow=False, **GHOST)
    for x, y in [(-0.52, -0.3), (0.55, -0.22), (0.45, 0.45), (-0.5, 0.42)]:
        spike(x, y, 0.1, 0.09, 0.5, CD2, ty=x * 0.5)
    skull_at(-0.34, -0.55, 0.1, 0.19, 20)
    light(0, -0.7, 0.5, '30e6a0', 6)


def cyt_tavern():
    pad(CD2, 0.82, 0.1, 8)
    for s, y in [(-1, -0.14), (1, -0.14), (0, 0.55)]:
        rod((s * 0.56, y, 0.08), (s * 0.34, 0.06 if s else 0.42, 0.52), 0.07, '23202b')
    for x in (-0.18, 0.18):
        flame(x, -0.28, 0.12, 0.75, glow=False, **GHOST)
    ball(0, 0.08, 0.74, 0.52, '34323f', squash=0.84, mat=shiny('34323f', 0.55, 0.4), sub=2)
    torus(0, 0.08, 1.07, 0.4, 0.07, '1f1d27', mat=shiny('1f1d27', 0.5, 0.4))
    cyl(0, 0.08, 1.04, 0.39, 0.05, CGL, seg=16, emit=1.1)
    for x, y, z, r in [(-0.14, -0.02, 1.13, 0.11), (0.16, 0.14, 1.14, 0.09), (0.04, -0.12, 1.12, 0.07)]:
        ball(x, y, z, r, '8affd0', emit=1.0, sub=2)
    for x, y, z, r in [(0.02, 0.1, 1.42, 0.09), (-0.16, 0.14, 1.66, 0.065), (0.12, 0.16, 1.86, 0.05)]:
        ball(x, y, z, r, CGL, emit=1.2, sub=1)
    light(0, -0.2, 1.35, '30e6a0', 11)
    rod((0.18, 0.0, 1.06), (0.62, -0.1, 1.74), 0.04, '5a4650')
    ball(0.64, -0.105, 1.77, 0.075, '5a4650', sub=1)
    skull_at(0, -0.46, 0.66, 0.26)
    for x, y in [(0.6, -0.4), (-0.62, -0.36)]:
        barrel(x, y, 0.1, 0.17, 0.4, col='4a3a46', band='8d8798', lid=CGL)
        skull_at(x, y - 0.18, 0.2, 0.15)
    lbarrel((0.14, -0.66, 0.22), (1, 0.2, 0), 0.13, 0.3, col='4a3a46', band='8d8798', lid=CGL)


def cyt_forge():
    pad(CD2, 0.82, 0.1, 8)
    # łuk z żeber
    for s in (-1, 1):
        pts = [(s * 0.62, 0.22, 0.1), (s * 0.68, 0.2, 0.7), (s * 0.55, 0.18, 1.24), (s * 0.3, 0.16, 1.6), (0.0, 0.15, 1.72)]
        for k, (a, b) in enumerate(zip(pts, pts[1:])):
            rod(a, b, 0.1 - 0.014 * k, CB, r2=0.086 - 0.014 * k)
        for p in pts[1:4]:
            spike(p[0] * 1.03, p[1], p[2] - 0.03, 0.045, 0.2, CB, ty=s * 1.15)
    for z in (1.5, 1.36, 1.22):
        torus(0, 0.12, z, 0.055, 0.016, '55575f', rx=math.pi / 2 if int(z * 100) % 2 else 0, ry=0.0 if int(z * 100) % 2 else math.pi / 2, n=10, m=5)
    # młot z wielkiej czaszki
    rod((0, 0.1, 1.66), (0, -0.1, 1.16), 0.05, '5a4650')
    skull_at(0, -0.14, 0.68, 0.58)
    soul_eyes(0, -0.42, 0.94, 0.105, 0.052)
    torus(0, -0.14, 1.2, 0.2, 0.04, '55575f')
    cyl(0, -0.14, 0.1, 0.3, 0.24, '1f1d27', r2=0.2, seg=6)
    box(0, -0.14, 0.34, 0.66, 0.36, 0.14, '23202b')
    box(0, -0.14, 0.48, 0.5, 0.24, 0.025, CGL, emit=1.0)
    for x, y, z in [(-0.42, -0.34, 0.66), (0.4, -0.36, 0.58), (-0.26, -0.44, 0.52)]:
        ball(x, y, z, 0.032, CGL, emit=1.7, sub=1)
    light(0, -0.6, 0.6, '30e6a0', 8)
    for x, y in [(-0.6, -0.42), (0.6, -0.4)]:
        bone((x - 0.12, y - 0.04, 0.13), (x + 0.12, y + 0.06, 0.13))
        bone((x - 0.1, y + 0.08, 0.15), (x + 0.08, y - 0.08, 0.17), 0.035)
        skull_at(x, y - 0.14, 0.1, 0.17)


def cyt_lookout():
    pad(CD2, 0.7, 0.1, 6)
    cyl(0, 0.08, 0.1, 0.4, 0.34, CD2, r2=0.27, seg=5)
    cyl(0, 0.08, 0.44, 0.22, 0.96, CD, r2=0.11, seg=5)
    windows(0, 0.08, 0.66, 0.18, col=CGL, angles=(260,), emit=1.2, wd=0.08, ht=0.24)
    # szpony obejmujące oko
    for s in (-1, 1):
        for a, b, r in [((s * 0.1, 0.08, 1.36), (s * 0.44, 0.06, 1.58), 0.075), ((s * 0.44, 0.06, 1.58), (s * 0.4, 0.0, 2.02), 0.06), ((s * 0.4, 0.0, 2.02), (s * 0.15, -0.04, 2.3), 0.04)]:
            rod(a, b, r, '1f1d27', r2=r * 0.7)
    rod((0, 0.3, 1.36), (0, 0.42, 1.9), 0.06, '1f1d27', r2=0.045)
    rod((0, 0.42, 1.9), (0, 0.14, 2.22), 0.045, '1f1d27', r2=0.02)
    ball(0, 0.04, 1.82, 0.3, 'd8fff0', mat=glowmat('8affd0', 0.55), sub=3)
    ball(-0.07, -0.22, 1.8, 0.14, '1fbf86', emit=1.1, sub=2)
    ball(-0.1, -0.345, 1.79, 0.055, '0a0f0d', sub=2)
    light(-0.2, -0.6, 1.8, '30e6a0', 12)
    for x, y in [(-0.45, -0.22), (0.46, -0.2), (-0.36, 0.42), (0.4, 0.4)]:
        spike(x, y, 0.08, 0.1, 0.62, '332f40', ty=x * 0.55)
    skull_at(0, -0.38, 0.2, 0.28)
    soul_eyes(0, -0.52, 0.33, 0.05, 0.028)


# ================================================================ ZAMEK AKADEMII
AS, AS2, AT, AP, AC = 'cdc9e2', 'a9a4c8', '8c87a6', '7a42c8', '7ee8ff'


def aka_archer():
    top = body(0, 0, 0, 0.4, 0.3, 0.92, AS, AT, seg=10)
    windows(0, 0, 0.5, 0.36, col='ffe27a', angles=(236, 292), emit=1.0)
    door(0, 0, 0.1, 0.41, col='4a2a70')
    cyl(0, 0, top - 0.02, 0.32, 0.12, AT, r2=0.54, seg=10)
    cyl(0, 0, top + 0.1, 0.54, 0.06, 'f2c64a', seg=10, mat=shiny('f2c64a'))
    z = top + 0.16
    # kołczan z kryształowych strzał ułożonych w koło
    for i in range(10):
        a = 2 * math.pi * i / 10 + 0.2
        ux, uy = math.cos(a), math.sin(a)
        rod((ux * 0.26, uy * 0.26, z + 0.2), (ux * 0.56, uy * 0.56, z + 0.3), 0.016, 'e8e4ff', seg=5)
        rod((ux * 0.56, uy * 0.56, z + 0.3), (ux * 0.76, uy * 0.76, z + 0.365), 0.06, AC, r2=0.0, seg=4, mat=glowmat(AC, 0.5))
    cyl(0, 0, z, 0.2, 0.16, AS2, r2=0.14, seg=8)
    bow(0.02, -0.06, z + 0.58, 0.36, col='f2c64a', yaw=-0.35, string=AC)
    crystal(0.03, 0.02, z + 0.92, 0.12, 0.42, 'c58bff', 1.0)
    light(0, -0.5, z + 0.5, '9a6cff', 7)
    for x, y, k in [(-0.55, -0.4, 0.9), (0.58, -0.36, 0.7)]:
        crystal(x, y, 0.02, 0.1 * k, 0.4 * k, '9a6cff', 0.75, 0.04)


def aka_windmill():
    cyl(0, 0, 0, 0.74, 0.14, AT, seg=12)
    cyl(0, 0, 0.14, 0.46, 0.2, AS, r2=0.38, seg=12)
    cyl(0, 0, 0.34, 0.16, 0.62, AS2, r2=0.1, seg=8)
    cyl(0, 0, 0.9, 0.14, 0.12, 'f2c64a', r2=0.26, seg=10, mat=shiny('f2c64a'))
    cz = 1.55
    ball(0, 0, cz, 0.26, AP, mat=glowmat('9a5cf0', 0.75), sub=3)
    torus(0, 0, cz, 0.72, 0.04, 'f2c64a', rx=math.radians(14), ry=math.radians(8))
    torus(0, 0, cz, 0.6, 0.036, 'c9962a', rx=math.radians(72), ry=math.radians(-28))
    torus(0, 0, cz, 0.5, 0.032, 'f2c64a', rx=math.radians(80), ry=math.radians(52))
    # cztery kryształowe ostrza wirujące na zewnętrznym pierścieniu
    for i in range(4):
        a = math.radians(90 * i + 30)
        ux, uy = math.cos(a), math.sin(a)
        px, py = 0.78 * ux, 0.78 * uy
        pz = cz + 0.16 * math.sin(a)
        tx, ty = -uy, ux
        rod((px, py, pz), (px + tx * 0.38, py + ty * 0.38, pz), 0.1, AC, r2=0.0, seg=4, mat=glowmat(AC, 0.45))
        rod((px, py, pz), (px - tx * 0.12, py - ty * 0.12, pz), 0.1, AC, r2=0.0, seg=4, mat=glowmat(AC, 0.45))
    light(0, -0.5, cz, '9a6cff', 10)
    for x, y in [(-0.52, -0.42), (0.54, -0.4), (0.02, 0.62)]:
        crystal(x, y, 0.1, 0.08, 0.32, 'c58bff', 0.8)


def aka_lookout():
    top = body(0, 0.06, 0, 0.38, 0.27, 1.05, AS, AT, seg=8)
    windows(0, 0.06, 0.4, 0.34, col='ffe27a', angles=(262,), emit=1.0)
    windows(0, 0.06, 0.86, 0.3, col='ffe27a', angles=(232, 296), emit=1.0)
    door(0, 0.06, 0.1, 0.39, col='4a2a70', angle=262, wd=0.18, ht=0.24)
    cyl(0, 0.06, top - 0.02, 0.3, 0.1, AT, r2=0.5, seg=12)
    cyl(0, 0.06, top + 0.08, 0.5, 0.07, 'f2c64a', seg=12, mat=shiny('f2c64a'))
    ball(0.1, 0.16, top + 0.15, 0.36, AP, squash=0.85, sub=3, half=True)
    ball(0.1, 0.16, top + 0.46, 0.045, 'f2c64a', mat=shiny('f2c64a'), sub=1)
    # wielka mosiężna luneta
    a, b = V3((0.22, 0.2, top + 0.34)), V3((-0.62, -0.6, top + 0.72))
    rod(a, a.lerp(b, 0.42), 0.095, 'c9962a', seg=12, mat=shiny('c9962a', 0.6, 0.3))
    rod(a.lerp(b, 0.42), a.lerp(b, 0.74), 0.125, 'f2c64a', seg=12, mat=shiny('f2c64a', 0.6, 0.3))
    rod(a.lerp(b, 0.74), b, 0.158, 'c9962a', seg=12, mat=shiny('c9962a', 0.6, 0.3))
    d = (b - a).normalized()
    rod(b, b + d * 0.02, 0.12, AC, seg=12, emit=1.2)
    rod((-0.2, -0.2, top + 0.14), tuple(a.lerp(b, 0.5)), 0.035, '5a4a6a')
    for x, y, z in [(0.55, -0.1, top + 0.7), (-0.15, 0.1, top + 0.9)]:
        crystal(x, y, z, 0.06, 0.2, AC, 1.0)
    light(-0.7, -0.8, top + 0.7, '7ee8ff', 5)
    M('rpg', 'map', 0.5, -0.45, 0.02, 25, w=0.38)
    crystal(-0.5, -0.38, 0.02, 0.09, 0.34, '9a6cff', 0.75, 0.04)


def aka_trebuchet():
    cyl(0, 0, 0, 0.82, 0.1, AT, seg=16)
    cyl(0, 0, 0.1, 0.62, 0.012, 'c9a6ff', seg=24, emit=0.8)
    cyl(0, 0, 0.112, 0.52, 0.012, '4c4766', seg=24)
    for i in range(3):
        a = math.radians(120 * i + 90)
        plate_pts = [(math.cos(a) * 0.5, math.sin(a) * 0.5), (math.cos(a + 2.09) * 0.5, math.sin(a + 2.09) * 0.5)]
        rod((plate_pts[0][0], plate_pts[0][1], 0.135), (plate_pts[1][0], plate_pts[1][1], 0.135), 0.018, 'c9a6ff', seg=4, emit=0.9)
    # dwa niskie kryształy dają energię; ramię z kamieni unosi się bez żadnej podpory
    for x in (-0.58, 0.58):
        cyl(x, 0.12, 0.1, 0.15, 0.16, AS2, r2=0.11, seg=6)
        crystal(x, 0.12, 0.26, 0.12, 0.52, '9a6cff', 0.75)
    pts = [(0.0, 0.58, 0.3), (0.0, 0.36, 0.72), (0.0, 0.13, 1.1), (0.0, -0.12, 1.46), (0.0, -0.38, 1.76)]
    for i, (x, y, z) in enumerate(pts):
        box(x, y, z, 0.36 - i * 0.028, 0.3 - i * 0.022, 0.27 - i * 0.018, 'e8e4fa' if i % 2 else 'b7b0da', rz=i * 0.13)
    for a_, b_ in zip(pts, pts[1:]):
        rod((a_[0], a_[1], a_[2] + 0.16), (b_[0], b_[1], b_[2] + 0.12), 0.045, 'c58bff', seg=6, emit=1.2)
    torus(0, -0.5, 1.98, 0.29, 0.032, 'f2c64a', rx=math.radians(50))
    ball(0, -0.56, 2.1, 0.27, '5a4a6a', jitter=0.14, seed=7, sub=1)
    for dx, dy, dz in [(-0.2, -0.1, -0.03), (0.17, -0.2, 0.06), (0.02, -0.25, -0.12), (0.06, -0.14, 0.2)]:
        ball(dx, -0.56 + dy, 2.1 + dz, 0.075, 'ff9ae0', emit=1.5, sub=1)
    for i, (y, z, r) in enumerate([(-0.28, 2.3, 0.1), (-0.12, 2.42, 0.07), (0.0, 2.5, 0.05)]):
        ball(0.0, y, z, r, 'c58bff', emit=1.3, sub=1)
    light(0, -0.8, 1.9, '9a6cff', 11)
    for x, y, r in [(-0.5, -0.5, 0.13), (0.46, -0.56, 0.11)]:
        ball(x, y, 0.1 + r, r, '5a4a6a', jitter=0.15, seed=int(r * 90), sub=1)
        crystal(x + 0.02, y - 0.02, 0.1 + r * 1.5, 0.05, 0.18, 'c58bff', 0.9)


# ================================================================ PIRACKA ZATOKA
PW, PW2, PD, PK, PT = '9a663c', '7d4f30', '4a2e1c', '14161d', '2bb3c9'


def skull_flag(x, y, z, h=0.6, k=1.0):
    rod((x, y, z), (x, y, z + h), 0.025, PD)
    plate(x, y, z + h - 0.18 * k, [(0, -0.16 * k), (0.46 * k, -0.12 * k), (0.34 * k, 0.0), (0.46 * k, 0.14 * k), (0, 0.17 * k)], 0.025, PK, yaw=-G[0])
    ball(x + 0.19 * k, y - 0.05, z + h - 0.15 * k, 0.07 * k, 'f2eee2', sub=2)
    for s in (-1, 1):
        rod((x + 0.1 * k, y - 0.055, z + h - 0.26 * k + (0.04 if s > 0 else -0.0)), (x + 0.3 * k, y - 0.055, z + h - 0.22 * k - (0.04 if s > 0 else -0.0)), 0.016 * k, 'f2eee2', seg=5)


def water(x, y, r, z=0.005):
    cyl(x, y, z, r, 0.02, '3f9fc4', seg=16)


def pir_bombard():
    water(0, 0, 0.84)
    # rufa okrętu wyciągnięta na brzeg
    outline = [(-0.62, 0.5), (-0.7, 0.05), (-0.45, -0.4), (0.0, -0.62), (0.45, -0.4), (0.7, 0.05), (0.62, 0.5)]
    for lvl, (k, z, hh, col) in enumerate([(0.72, 0.05, 0.22, PD), (0.9, 0.27, 0.24, PW2), (1.0, 0.51, 0.24, PW)]):
        bm = bmesh.new()
        lo = [bm.verts.new((a * k, b * k, 0)) for a, b in outline]
        hi = [bm.verts.new((a * (k + 0.1), b * (k + 0.1), hh)) for a, b in outline]
        n = len(outline)
        bm.faces.new(list(reversed(lo)))
        bm.faces.new(hi)
        for i in range(n):
            bm.faces.new((lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]))
        mesh_obj(bm, flat(col), 0, 0, z)
    pts = [(a * 1.1, b * 1.1) for a, b in outline]
    for a, b in zip(pts, pts[1:] + pts[:1]):
        rod((a[0], a[1], 0.92), (b[0], b[1], 0.92), 0.045, 'c99a58')
        rod((a[0], a[1], 0.74), (a[0], a[1], 0.92), 0.035, PD)
    cyl(0, 0.06, 0.75, 0.3, 0.06, PD, seg=10)
    box(0, 0.02, 0.8, 0.46, 0.42, 0.18, PD)
    cannon((0, 0.3, 1.08), (-0.06, -0.76, 1.18), 0.22, ring='c9962a')
    for x in (-0.28, 0.28):
        wheel(x, 0.04, 0.94, 0.17, col='5a3a22', yaw=math.pi / 2, spokes=6)
    for x in (-0.42, 0.42):
        ball(x, -0.55 * 0.93, 0.52, 0.085, '0b0b0e', sub=2)
        torus(x, -0.53, 0.52, 0.095, 0.022, 'c9962a', rx=math.pi / 2)
    skull_flag(0.36, 0.42, 0.75, 1.15, 1.15)
    balls(-0.4, 0.2, 0.75, 0.08)
    barrel(0.46, 0.02, 0.75, 0.13, 0.3)


def pir_archer():
    pad('d9c188', 0.78)
    for a in (210, 330, 90):
        rod((0.5 * math.cos(math.radians(a)), 0.5 * math.sin(math.radians(a)), 0.05), (0, 0.04, 0.8), 0.05, PW2)
    rod((0, 0.04, 0.05), (0, 0.04, 2.06), 0.085, PW, r2=0.06)
    cyl(0, 0.04, 1.28, 0.22, 0.1, PD, r2=0.46, seg=10)
    for i in range(12):
        a = 2 * math.pi * i / 12
        rod((0.44 * math.cos(a), 0.04 + 0.44 * math.sin(a), 1.36), (0.5 * math.cos(a), 0.04 + 0.5 * math.sin(a), 1.64), 0.04, PW if i % 2 else PW2, seg=5)
    for z, r in [(1.42, 0.47), (1.62, 0.52)]:
        torus(0, 0.04, z, r, 0.028, '3b3b45', mat=flat('3b3b45'))
    rod((-0.62, 0.1, 2.02), (0.62, 0.1, 2.02), 0.035, PD)
    plate(0.0, 0.14, 1.99, [(-0.56, 0), (0.56, 0), (0.46, -0.24), (0.24, -0.16), (0.0, -0.28), (-0.28, -0.14), (-0.48, -0.26)], 0.02, '252833')
    skull_flag(0, 0.04, 2.02, 0.42, 0.7)
    # harpun z liną
    rod((0.14, -0.14, 1.66), (-0.14, -0.4, 1.7), 0.07, '3b3b45')
    for s in (-1, 1):
        bow(-0.14 + s * 0.12, -0.4 - s * 0.1, 1.7, 0.2, col='5a3a22', yaw=math.pi / 4 + (0 if s < 0 else math.pi))
    arrow((0.04, -0.22, 1.74), (-0.56, -0.8, 1.8), col='c9a066', head='aeb6bf', feather=PT, r=0.026)
    for a in (205, 335):
        rod((0.72 * math.cos(math.radians(a)), 0.72 * math.sin(math.radians(a)), 0.07), (0, 0.0, 1.3), 0.012, 'd9c188', seg=4)
    M('hex', 'ladder', 0.02, -0.26, 0.05, 0, h=1.22)
    barrel(0.52, -0.26, 0.07, 0.14, 0.32)
    M('hex', 'crate_A_big', -0.5, -0.34, 0.07, 25, h=0.28)


def pir_tavern():
    water(0, 0, 0.86)
    for x in (-0.55, 0.0, 0.55):
        for y in (-0.42, 0.42):
            cyl(x, y, 0.0, 0.07, 0.36, PD, seg=7)
    planks(0, 0.0, 0.34, 1.34, 1.04, n=7)
    box(-0.1, 0.24, 0.41, 0.82, 0.46, 0.56, PW2)
    for z in (0.52, 0.72, 0.9):
        box(-0.1, 0.0, z, 0.84, 0.025, 0.03, PD)
    door(-0.1, 0.24, 0.41, 0.25, angle=270, wd=0.24, ht=0.36, col='1a1008')
    box(-0.36, -0.005, 0.64, 0.16, 0.03, 0.18, 'ffd76a', emit=1.0)
    gable(-0.1, 0.24, 0.97, 1.04, 0.66, 0.4, PW2, '252833')
    # wielka beczka rumu z dyszlem i lontem
    lbarrel((0.5, 0.06, 0.68), (0.15, -1, 0), 0.28, 0.64, col='8a4f28', band='c9962a')
    for y, x in [(-0.18, 0.54), (0.22, 0.47)]:
        box(x, y, 0.41, 0.4, 0.09, 0.09, PD)
    barrel(-0.5, -0.32, 0.41, 0.16, 0.36)
    barrel(-0.2, -0.4, 0.41, 0.14, 0.32)
    lbarrel((0.12, -0.4, 0.53), (1, 0.1, 0), 0.12, 0.28, col='2c2f36', band='c62f2f', lid='3b3b45')
    rod((0.26, -0.39, 0.57), (0.34, -0.46, 0.78), 0.012, 'd9c188', seg=4)
    flame(0.34, -0.47, 0.76, 0.35, glow=False)
    ball(-0.52, -0.02, 1.08, 0.065, 'ffd85a', emit=1.2, sub=1)
    rod((-0.52, -0.02, 0.97), (-0.52, -0.02, 1.2), 0.012, PD, seg=4)
    light(-0.5, -0.3, 1.0, 'ffc04a', 4)
    skull_flag(0.2, 0.34, 1.2, 0.68, 0.9)


def pir_sawmill():
    pad('d9c188', 0.82)
    # żebra budowanego kadłuba
    for i, y in enumerate([0.12, 0.34, 0.56]):
        for s in (-1, 1):
            pts = [(0.0, y, 0.14), (s * 0.34, y, 0.24), (s * 0.55, y, 0.56 + i * 0.04), (s * 0.58, y, 0.94 + i * 0.1)]
            for a, b in zip(pts, pts[1:]):
                rod(a, b, 0.05, 'b98552', seg=6)
    rod((0, -0.02, 0.14), (0, 0.66, 0.16), 0.075, PW2)
    rod((0, 0.62, 0.16), (0, 0.68, 1.5), 0.055, PW)
    skull_flag(0, 0.68, 1.34, 0.42, 0.8)
    for x in (-0.36, 0.36):
        rod((x, -0.24, 0.05), (x, -0.24, 0.56), 0.065, PD)
        rod((x * 1.5, -0.24, 0.05), (x, -0.24, 0.4), 0.04, PD)
    sawdisc(0, -0.28, 0.66, 0.46, 'b8c2cb', teeth=14, hub='c9962a')
    wheel(0.62, -0.3, 0.56, 0.24, col='8a5a32', handles=True)
    rod((0.0, -0.22, 0.66), (0.62, -0.22, 0.56), 0.035, '3b3b45')
    for i, (x, y, z) in enumerate([(-0.62, -0.34, 0.14), (-0.62, -0.34, 0.24), (-0.56, -0.32, 0.34)]):
        box(x, y - 0.05 * i, z - 0.07, 0.16, 0.66, 0.08, 'c99a58' if i % 2 else 'b98552', rz=0.12 * (i - 1))
    M('rpg', 'saw', 0.3, -0.66, 0.08, 40, w=0.4)
    barrel(-0.62, 0.22, 0.07, 0.13, 0.3)


# ================================================================ TWIERDZA-KUŹNIA
FS, FS2, FC, FI, FL = '67615e', '45403f', 'd9792f', '33343c', 'ff8a1c'


def copper(col=FC):
    return shiny(col, 0.55, 0.32)


def pipe(pts, r=0.065):
    for a, b in zip(pts, pts[1:]):
        rod(a, b, r, FC, seg=8, mat=copper())
    for p in pts[1:-1]:
        ball(p[0], p[1], p[2], r * 1.18, 'b4601e', mat=copper('b4601e'), sub=1)


def smoke(x, y, z, k=1.0):
    for i, (dx, dz, r) in enumerate([(0.0, 0.08, 0.09), (0.08, 0.24, 0.12), (0.02, 0.42, 0.1)]):
        ball(x + dx * k, y, z + dz * k, r * k, 'c9c6c4', jitter=0.15, seed=i, sub=2)


def kuz_forge():
    cyl(0, 0, 0, 0.84, 0.14, FS2, seg=8)
    for x in (-0.58, 0.58):
        box(x, 0.18, 0.14, 0.2, 0.34, 1.52, FI)
        for z in (0.34, 0.9, 1.46):
            box(x, 0.0, z, 0.24, 0.03, 0.09, FC, mat=copper())
    box(0, 0.18, 1.58, 1.44, 0.4, 0.22, FI)
    box(0, 0.18, 1.8, 1.0, 0.34, 0.07, FC, mat=copper())
    # parowy tłok z młotem
    cyl(0, 0.02, 1.38, 0.2, 0.26, FC, seg=10, mat=copper())
    rod((0, 0.02, 1.38), (0, 0.02, 1.06), 0.085, 'b8c2cb', mat=shiny('b8c2cb', 0.6, 0.3))
    box(0, 0.0, 0.7, 0.62, 0.46, 0.38, '4c4e57')
    for z in (0.74, 0.98):
        box(0, 0.0, z, 0.66, 0.5, 0.055, FC, mat=copper())
    cyl(0, 0.0, 0.14, 0.34, 0.2, FS, r2=0.26, seg=8)
    box(0, 0.0, 0.34, 0.66, 0.38, 0.13, FI)
    box(0, 0.0, 0.47, 0.34, 0.2, 0.03, 'ffb43c', emit=1.5)
    for x, y, z in [(-0.4, -0.26, 0.66), (0.42, -0.24, 0.6), (0.3, -0.34, 0.76), (-0.3, -0.34, 0.54)]:
        ball(x, y, z, 0.032, 'ffd23c', emit=1.8, sub=1)
    light(0, -0.5, 0.55, 'ff7a1c', 11)
    gear(-0.58, -0.04, 1.22, 0.22, FC)
    pipe([(0.24, 0.02, 1.52), (0.58, -0.06, 1.52), (0.6, -0.12, 1.1)])
    smoke(0.24, 0.3, 1.86, 0.8)
    M('rpg', 'anvil', -0.54, -0.52, 0.14, 25, w=0.38)
    barrel(0.58, -0.46, 0.14, 0.15, 0.32, col='5a4038', band=FC, lid='3f9fc4')


def kuz_bombard():
    cyl(0, 0, 0, 0.84, 0.16, FS2, seg=8)
    cyl(0, 0, 0.16, 0.74, 0.46, FS, r2=0.62, seg=8)
    cyl(0, 0, 0.62, 0.68, 0.1, FC, seg=8, mat=copper())
    windows(0, 0, 0.26, 0.68, col=FL, angles=(247, 292), wd=0.2, ht=0.16, emit=1.4)
    for x in (-0.36, 0.36):
        box(x, 0.06, 0.72, 0.16, 0.52, 0.5, FI)
        gear(x * 1.32, 0.06, 1.1, 0.19, FC, yaw=math.pi / 2)
    # gruby miedziany moździerz z obręczami
    a, b = V3((0.0, 0.34, 0.88)), V3((0.0, -0.4, 1.66))
    cannon(a, b, 0.36, col='b4601e', ring='33343c', glow=FL, mat=copper('b4601e'))
    for k in (0.3, 0.68):
        q = a.lerp(b, k)
        rod(q, q + (b - a).normalized() * 0.055, 0.372, FI, seg=12)
    rod((-0.46, 0.06, 1.1), (0.46, 0.06, 1.1), 0.07, FI)
    pipe([(-0.18, 0.4, 0.9), (-0.54, 0.42, 1.0), (-0.54, 0.42, 1.52)])
    cyl(-0.54, 0.42, 1.52, 0.1, 0.1, FI, seg=8)
    smoke(-0.54, 0.42, 1.66, 0.85)
    light(0, -0.9, 1.7, 'ff7a1c', 6)
    balls(0.54, -0.42, 0.16, 0.1, col='6a3a22')
    for i, (x, y) in enumerate([(-0.6, -0.4), (-0.44, -0.58)]):
        M('res', 'Copper_Bars_Stack_Small', x, y, 0.14, 30 - i * 50, w=0.3)


def kuz_sawmill():
    cyl(0, 0, 0, 0.84, 0.12, FS2, seg=8)
    box(0, 0.32, 0.12, 0.98, 0.42, 0.74, FS)
    box(0, 0.32, 0.86, 1.08, 0.5, 0.1, FS2)
    for x in (-0.36, 0.36):
        cyl(x, 0.34, 0.96, 0.15, 0.4, '6a5148', r2=0.12, seg=8)
        cyl(x, 0.34, 1.36, 0.17, 0.08, FI, seg=8)
    smoke(-0.36, 0.34, 1.48, 0.9)
    smoke(0.36, 0.34, 1.46, 0.65)
    windows(0, 0.32, 0.3, 0.22, col=FL, angles=(270,), wd=0.3, ht=0.22, emit=1.3)
    box(0, -0.12, 0.12, 0.86, 0.34, 0.22, FI)
    # miedziana tarcza-piła napędzana zębatkami
    sawdisc(-0.08, -0.16, 0.76, 0.5, FC, teeth=20, mat=copper(), hub='33343c')
    gear(0.48, -0.06, 1.04, 0.24, 'b8c2cb', teeth=9)
    gear(0.62, -0.1, 0.64, 0.19, FC, teeth=8)
    rod((-0.08, -0.04, 0.76), (0.48, -0.02, 1.04), 0.04, FI)
    pipe([(-0.52, 0.14, 0.2), (-0.66, -0.04, 0.2), (-0.66, -0.04, 0.8), (-0.46, 0.14, 0.9)], 0.06)
    for x, y, z in [(-0.46, -0.3, 0.36), (-0.56, -0.34, 0.5), (0.34, -0.32, 0.34)]:
        ball(x, y, z, 0.03, 'ffd23c', emit=1.8, sub=1)
    light(0, -0.55, 0.45, 'ff7a1c', 6)
    gear(0.34, -0.6, 0.28, 0.17, '8d8798', teeth=8, yaw=0.45)
    M('res', 'Iron_Bars_Stack_Small', -0.42, -0.58, 0.12, 15, w=0.34)


def kuz_trebuchet():
    cyl(0, 0, 0, 0.84, 0.14, FS2, seg=8)
    cyl(0, 0, 0.14, 0.7, 0.24, FS, r2=0.64, seg=8)
    for s in (-1, 1):
        for y in (-0.26, 0.4):
            rod((s * 0.4, y, 0.38), (s * 0.25, 0.07, 1.2), 0.065, FI, seg=4)
        box(s * 0.33, 0.07, 0.38, 0.12, 0.8, 0.1, FC, mat=copper())
        gear(s * 0.37, 0.07, 1.2, 0.2, FC, teeth=10, yaw=math.pi / 2)
    rod((-0.34, 0.07, 1.2), (0.34, 0.07, 1.2), 0.07, 'b8c2cb', mat=shiny('b8c2cb', 0.6, 0.3))
    rod((0, 0.56, 0.86), (0, -0.42, 1.74), 0.085, FI, r2=0.055, seg=4)
    for k in (0.25, 0.55, 0.8):
        a, b = V3((0, 0.56, 0.86)), V3((0, -0.42, 1.74))
        rod(a.lerp(b, k), a.lerp(b, k + 0.05), 0.095, FC, seg=4, mat=copper())
    # przeciwwaga: wielkie kowadło na łańcuchu
    for z in (0.84, 0.76):
        torus(0, 0.58, z, 0.05, 0.015, '8d8798', rx=math.pi / 2, n=10, m=5)
    M('rpg', 'anvil', 0, 0.62, 0.42, 90, w=0.66, tint='d8e2ee')
    cyl(0, -0.46, 1.68, 0.1, 0.13, FI, r2=0.22, seg=8)
    ball(0, -0.46, 1.9, 0.19, '5a2a14', jitter=0.1, seed=9, sub=1)
    for dx, dy, dz in [(-0.12, -0.1, 0.0), (0.1, -0.12, 0.08), (0.0, -0.13, -0.08), (0.04, -0.06, 0.15)]:
        ball(dx, -0.46 + dy, 1.9 + dz, 0.062, 'ffa21c', emit=1.7, sub=1)
    flame(0, -0.42, 2.0, 0.7, glow=False)
    light(0, -0.85, 1.85, 'ff7a1c', 9)
    cyl(-0.54, -0.42, 0.14, 0.19, 0.2, FI, r2=0.22, seg=8)
    cyl(-0.54, -0.42, 0.33, 0.17, 0.025, 'ffa21c', seg=10, emit=1.5)
    light(-0.54, -0.6, 0.55, 'ff7a1c', 4)
    for x, y, r in [(0.52, -0.48, 0.12), (0.66, -0.3, 0.09)]:
        ball(x, y, 0.14 + r, r, '5a2a14', jitter=0.12, seed=int(r * 70), sub=1)



TOWERS_SK = [
    ('crown', 'archer', 'Baszta łuczników', kor_archer), ('crown', 'bombard', 'Bastion z armatą', kor_bombard),
    ('crown', 'lookout', 'Królewska balista', kor_lookout), ('crown', 'windmill', 'Młyn królewski', kor_windmill),
    ('forest', 'archer', 'Gniazdo łuczników', las_archer), ('forest', 'sawmill', 'Tartak drwali', las_sawmill),
    ('forest', 'tavern', 'Muchomorowa bimbrownia', las_tavern), ('forest', 'trebuchet', 'Żywa katapulta', las_trebuchet),
    ('guild', 'bombard', 'Moździerz skarbnika', gil_bombard), ('guild', 'tavern', 'Winiarnia gildii', gil_tavern),
    ('guild', 'sawmill', 'Złota piła', gil_sawmill), ('guild', 'forge', 'Mennica', gil_forge),
    ('order', 'forge', 'Młot sprawiedliwości', zak_forge), ('order', 'windmill', 'Krzyż ostrzy', zak_windmill),
    ('order', 'trebuchet', 'Machina świętego ognia', zak_trebuchet), ('order', 'lookout', 'Dzwonnica strażnika', zak_lookout),
    ('citadel', 'windmill', 'Wir kos', cyt_windmill), ('citadel', 'tavern', 'Kocioł zarazy', cyt_tavern),
    ('citadel', 'forge', 'Kowadło kości', cyt_forge), ('citadel', 'lookout', 'Oko nekromanty', cyt_lookout),
    ('academy', 'archer', 'Wieża kryształowych strzał', aka_archer), ('academy', 'windmill', 'Astrolabium', aka_windmill),
    ('academy', 'lookout', 'Luneta astronoma', aka_lookout), ('academy', 'trebuchet', 'Katapulta meteorów', aka_trebuchet),
    ('pirates', 'bombard', 'Armata z rufy', pir_bombard), ('pirates', 'archer', 'Bocianie gniazdo', pir_archer),
    ('pirates', 'tavern', 'Magazyn rumu', pir_tavern), ('pirates', 'sawmill', 'Piła szkutnika', pir_sawmill),
    ('forge', 'forge', 'Parowy młot', kuz_forge), ('forge', 'bombard', 'Miedziany moździerz', kuz_bombard),
    ('forge', 'sawmill', 'Zębata tarcza', kuz_sawmill), ('forge', 'trebuchet', 'Katapulta z kowadłem', kuz_trebuchet),
]

TURN = {8: 68, 15: 62, 24: 66, 30: -42, 32: 64}   # obrót wież, które inaczej celują prosto w kamerę (numer szkicu: stopnie)
