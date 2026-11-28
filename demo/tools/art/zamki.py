# Zamki 8 frakcji (zaakceptowane szkice 1, 5, 8, 11, 14 w nowym kształcie, 16, 17 w nowym kształcie i 19).

def walls(col_unused, half=1.35, k=0.85, gate=True, pal=None, back=True, y0=0.0, front=True):
    """Czworokąt murów o połowie boku `half`."""
    if front:
        M('hex', 'wall_straight_gate' if gate else 'wall_straight', 0, y0 - half, 0, 0, s=k, pal=pal)
    if back:
        M('hex', 'wall_straight', 0, y0 + half, 0, 180, s=k, pal=pal)
    M('hex', 'wall_straight', -half, y0, 0, -90, s=k, pal=pal)
    M('hex', 'wall_straight', half, y0, 0, 90, s=k, pal=pal)


def corners(model, col, half, h, pal=None, y0=0.0, which=((-1, -1), (1, -1), (-1, 1), (1, 1))):
    for a, b in which:
        B(model, col, a * half, y0 + b * half, 0, 0, h=h, pal=pal)


def pine(x, y, z=0.0, h=1.4, col='2f8f55'):
    M('hex', 'tree_single_A', x, y, z, (x * 71 + y * 33) % 90, h=h)


def k1():
    walls(None, 1.35, 0.9)
    corners('tower_A', 'blue', 1.38, 1.75)
    B('castle', 'blue', 0, 0.28, 0, -8, h=3.9)
    for x in (-1.38, 1.38):
        flag(x, -1.38, 1.68, '4b8fe2', 0.55, 0.8)


def l2():
    trunk = ['7d4f30', '8b5a37', '6f452a']
    cyl(0, 0.55, 0, 0.82, 0.5, trunk[2], r2=0.55, seg=9)
    cyl(0, 0.55, 0.4, 0.55, 2.4, trunk[0], r2=0.4, seg=9)
    for a in range(0, 360, 60):
        x, y = 0.68 * math.cos(math.radians(a)), 0.55 + 0.68 * math.sin(math.radians(a))
        cyl(x, y, 0, 0.26, 0.55, trunk[a // 60 % 3], r2=0.04, seg=6)
    for i, (x, y, z, r) in enumerate([(0, 0.9, 3.22, 1.02), (-0.98, 0.93, 2.86, 0.64), (1.02, 0.87, 2.9, 0.68),
                                      (-0.46, 1.3, 3.45, 0.6), (0.6, 1.18, 3.52, 0.56), (0.0, 0.9, 3.86, 0.55)]):
        ball(x, y, z, r, ['4e9a3c', '5cab44', '438a37', '68b84a'][i % 4], squash=0.78, jitter=0.07, seed=i, sub=2)
    # pomost wokół pnia z domkiem i poręczą
    cyl(0, 0.55, 1.5, 1.18, 0.1, 'a86f45', seg=10)
    for a in range(0, 360, 36):
        x, y = 1.1 * math.cos(math.radians(a)), 0.55 + 1.1 * math.sin(math.radians(a))
        cyl(x, y, 1.6, 0.035, 0.3, '6b4128', seg=5)
        cyl(x * 0.55, 0.55 + (y - 0.55) * 0.55, 0.9, 0.04, 0.65, '6b4128', seg=5)
    B('home_A', 'green', -0.55, -0.12, 1.6, -25, w=0.78)
    B('tower_A', 'green', 0.72, 0.02, 1.6, 0, h=1.15)
    M('hex', 'ladder', 0.02, -0.66, 0.0, 0, h=1.6)
    B('home_B', 'green', -1.3, -0.62, 0, -22, w=1.05)
    B('watchtower', 'green', 1.45, -0.45, 0, 0, h=1.5)
    B('tent', 'green', 0.72, -1.15, 0, 20, w=0.85)
    for x, y, z in [(-0.95, -0.5, 1.52), (0.3, -0.66, 1.52), (1.05, 0.0, 1.52)]:
        ball(x, y, z - 0.18, 0.075, 'ffd85a', emit=1.2, sub=1)
        light(x, y - 0.2, z - 0.2, 'ffc04a', 3)
    pine(-1.85, 0.8, 0, 1.5)
    pine(1.9, 0.9, 0, 1.35)
    flag(0.0, 0.9, 4.18, 'f2e6c0', 0.5)


def goldpile(x, y, k=1.0, z=0.0):
    M('res', 'Gold_Bars_Stack_Medium', x, y, z, 20, w=0.5 * k)
    M('res', 'Money_Coins_Stack_Large', x + 0.34 * k, y - 0.08, z, -15, w=0.34 * k)
    M('res', 'Money_Coins_Stack_Small', x - 0.3 * k, y - 0.16, z, 40, w=0.26 * k)


def g2():
    stone, stone2 = 'b4ab9c', 'cbc3b4'
    gold = shiny('f4b82c')
    cyl(0, 0.35, 0, 1.55, 0.22, '8f877a', seg=10)
    cyl(0, 0.35, 0.22, 1.38, 0.2, stone, seg=10)
    cyl(0, 0.35, 0.42, 1.02, 1.35, stone2, seg=12, rz=0)
    for a in range(0, 360, 30):
        x, y = 1.18 * math.cos(math.radians(a + 15)), 0.35 + 1.18 * math.sin(math.radians(a + 15))
        cyl(x, y, 0.42, 0.085, 1.25, 'efe9dc', seg=8)
        box(x, y, 0.42, 0.24, 0.24, 0.08, stone, rz=math.radians(a + 15))
    cyl(0, 0.35, 1.67, 1.34, 0.18, stone, seg=12, rz=0)
    cyl(0, 0.35, 1.85, 1.22, 0.09, 'e0a526', seg=12, rz=0, mat=gold)
    cyl(0, 0.35, 1.94, 0.82, 0.42, stone2, seg=12, rz=0)
    for a in range(200, 341, 28):
        x, y = 0.83 * math.cos(math.radians(a)), 0.35 + 0.83 * math.sin(math.radians(a))
        box(x, y, 2.03, 0.05, 0.16, 0.22, '5a3d1a', rz=math.radians(a), emit=0.0)
    ball(0, 0.35, 2.36, 0.92, 'f4b82c', squash=0.95, mat=gold, sub=3, half=True)
    cyl(0, 0.35, 3.18, 0.2, 0.28, stone2, seg=8)
    cyl(0, 0.35, 3.46, 0.26, 0.45, 'f4b82c', r2=0.0, seg=8, mat=gold)
    ball(0, 0.35, 3.98, 0.1, 'f4b82c', mat=gold, sub=2)
    # wejście z kolumnami i złotymi wrotami
    box(0, -0.72, 0.22, 0.86, 0.34, 0.98, stone)
    box(0, -0.9, 0.22, 0.5, 0.05, 0.72, 'e0a526', mat=gold)
    box(0, -0.76, 1.2, 1.02, 0.46, 0.1, 'efe9dc')
    gable(0, -0.76, 1.3, 0.98, 0.42, 0.34, stone2, 'e0a526')
    box(0, -1.15, 0, 0.9, 0.42, 0.22, stone)
    for x in (-1.42, 1.42):
        B('tower_A', 'yellow', x, -0.28, 0, 0, h=2.0)
        flag(x, -0.28, 1.92, 'e0a526', 0.55, 0.85)
    goldpile(-0.95, -1.38, 1.0)
    M('res', 'Gold_Bars_Stack_Large', 1.02, -1.32, 0, -25, w=0.55)
    M('dun', 'chest_large_gold', 0.52, -1.58, 0, 12, w=0.48)


def z2():
    cyl(0, 0.2, 0, 1.9, 0.14, 'a9a295', r2=1.82, seg=8)
    B('church', 'red', 0, 0.68, 0.14, 0, w=2.25, sz=1.75, pal='swiety')
    for x in (-1.05, 1.05):
        B('tower_B', 'red', x * 1.12, -0.2, 0.14, 0, h=2.65, sx=0.64, sz=1.38, pal='swiety')
        cloth(x * 1.12, -0.66, 1.9, 0.36, 1.2, 'c62f2f', stripe='f2c64a', cross='f4efe4')
        flag(x * 1.12, -0.2, 3.72, 'd4473f', 0.5, 0.85)
    B('tower_A', 'red', -1.55, 0.95, 0, 0, h=1.9, pal='swiety')
    B('tower_A', 'red', 1.55, 0.95, 0, 0, h=1.9, pal='swiety')
    M('hex', 'wall_straight_gate', 0, -0.62, 0.14, 0, s=0.58, pal='swiety')
    M('dun', 'stairs_wide', 0, -1.15, 0, 0, w=0.95, sz=0.22, tint='e8e0d0')
    for x in (-0.78, 0.78):
        brazier(x, -1.38, 0.14, 1.0)


def rock(x, y, r, h, i=0, z=0.0, cols=('6d6a6e', '7b777a', '5e5b60')):
    cyl(x, y, z, r, h * 0.72, cols[i % 3], r2=r * 0.74, seg=7, rz=i * 0.9)
    cyl(x, y, z + h * 0.72, r * 0.74, h * 0.28, cols[(i + 1) % 3], r2=r * 0.3, seg=6, rz=i * 1.7)


def chimney(x, y, z, h=0.9, r=0.19):
    cyl(x, y, z, r, h, '6a5148', r2=r * 0.82, seg=7)
    cyl(x, y, z + h, r * 1.12, 0.11, '45342e', seg=7)
    flame(x, y, z + h + 0.1, 0.8)


def d2():
    pal = 'miedz'
    cyl(0, 0.25, 0, 1.75, 0.45, '67615e', r2=1.55, seg=8)
    B('barracks', 'blue', 0, 0.55, 0.45, -8, w=2.25, sz=1.22, pal=pal)
    for x in (-1.35, 1.35):
        B('tower_cannon', 'blue', x, -0.2, 0.2, 0, h=2.05, pal=pal, sx=1.18, sz=0.9)
    B('blacksmith', 'blue', -0.62, -0.85, 0.0, -18, w=1.35, pal=pal)
    B('mine', 'blue', 0.82, -0.88, 0.0, 20, w=1.2, pal=pal)
    chimney(-0.55, 1.15, 1.4, 1.7, 0.24)
    chimney(0.62, 1.22, 1.4, 1.35, 0.2)
    M('rpg', 'anvil', -0.05, -1.62, 0, 10, w=0.46)
    M('res', 'Copper_Bars_Stack_Medium', -1.55, -1.05, 0, 30, w=0.45)
    M('res', 'Parts_Cog', 1.55, -1.1, 0, 0, w=0.5)
    flag(-1.35, -0.2, 2.2, 'e06a20', 0.6)
    flag(1.35, -0.2, 2.2, 'e06a20', 0.6)


def gemring(cx, cy, z, rad, n, k=1.0, col=('7ee8ff', 'c58bff')):
    for i in range(n):
        a = math.radians(360 * i / n + 18)
        x, y = cx + rad * math.cos(a), cy + rad * math.sin(a)
        crystal(x, y, z + 0.14 * math.sin(i * 2.1), 0.11 * k, 0.42 * k, col[i % 2], 0.95)


def p1():
    water = '3f9fc4'
    cyl(0.1, 0.15, 0, 1.98, 0.035, 'd9c188', r2=1.95, seg=14)
    cyl(1.0, -0.72, 0.035, 0.98, 0.02, water, seg=14)
    cyl(0.72, -0.55, 0.036, 0.76, 0.021, water, seg=14)
    for i, (x, y, r, h) in enumerate([(-0.85, 1.05, 0.82, 1.15), (0.05, 1.4, 0.7, 0.8), (-1.5, 0.45, 0.55, 0.65)]):
        rock(x, y, r, h, i, cols=('8b7f72', '9a8d7e', '7a6f64'))
    M('mx2', 'lighthouse', -0.85, 1.05, 1.0, 0, h=2.75)
    B('tavern', 'blue', -0.9, -0.25, 0.03, -18, w=1.5, pal='korsarz')
    B('shipyard', 'blue', 0.5, 0.65, 0.03, 8, w=1.55, pal='korsarz')
    M('hex', 'ship_red_full', 1.05, -0.72, 0.05, 55, w=1.5, tint='6a5a52')
    B('watchtower', 'blue', -1.45, -0.95, 0.03, 0, h=1.45, pal='korsarz')
    M('hex', 'cannon', -0.62, -1.38, 0.04, -20, w=0.62)
    M('dun', 'chest_large_gold', -0.02, -1.5, 0.04, 20, w=0.42)
    M('hex', 'barrel', 0.02, -0.82, 0.04, 0, h=0.38)
    M('hex', 'crate_A_big', -0.3, -0.98, 0.04, 20, h=0.32)
    flag(-1.45, -0.95, 1.38, '14161d', 0.8, 1.35)
    ball(-1.45 + 0.24, -0.97, 1.38 + 0.62, 0.065, 'f2eee2', sub=2)


def dark_spire(x, y, rad, h, crown=True, k=1.0):
    """Obsydianowa wieża z upiornymi oknami i koroną z kolców."""
    cyl(x, y, 0, rad * 1.3, 0.34, '2a2733', r2=rad * 1.05, seg=6)
    cyl(x, y, 0.34, rad, h, '45405a', r2=rad * 0.72, seg=6)
    cyl(x, y, 0.34 + h * 0.62, rad * 0.94, 0.1, '2a2733', seg=6)
    top = 0.34 + h
    cyl(x, y, top, rad * 0.72, 0.16, '2a2733', r2=rad * 1.15, seg=6)
    for a in (240, 300):
        ax, ay = math.cos(math.radians(a)), math.sin(math.radians(a))
        box(x + ax * rad * 0.8, y + ay * rad * 0.8, 0.34 + h * 0.74, 0.07, 0.11 * k, 0.3 * k, '6dffc0', rz=math.radians(a), emit=1.1)
    if crown:
        for i in range(6):
            a = math.radians(60 * i + 15)
            ax, ay = math.cos(a), math.sin(a)
            spike(x + ax * rad * 0.95, y + ay * rad * 0.95, top + 0.1, 0.12 * k, 0.78 * k, '1d1b26', tx=-ay * 0.34, ty=ax * 0.34)
        flame(x, y, top + 0.2, 1.35 * k, **GHOST)
    else:
        cyl(x, y, top + 0.16, rad * 0.95, 0.95 * k, '1f6e55', r2=0.0, seg=6)
        spike(x, y, top + 1.0 * k, 0.04, 0.32, '1d1b26')


def n3():
    cyl(0, 0.2, 0, 1.82, 0.08, '4a4552', r2=1.74, seg=9)
    # postrzępione skały z tyłu
    for x, y, r, h, ty in [(-1.35, 0.85, 0.42, 2.0, -0.22), (1.38, 0.8, 0.4, 1.75, 0.24), (-0.75, 1.35, 0.38, 2.5, -0.12), (0.8, 1.32, 0.36, 2.25, 0.14), (-1.62, 0.1, 0.28, 1.1, -0.3), (1.64, 0.1, 0.28, 1.0, 0.3)]:
        spike(x, y, 0, r, h, '332f40', ty=ty, seg=5)
    dark_spire(0.0, 0.72, 0.58, 2.65, True, 1.0)
    dark_spire(-1.08, 0.22, 0.33, 1.65, False, 0.85)
    dark_spire(1.08, 0.22, 0.33, 1.4, False, 0.85)
    # brama: wielka czaszka z rogami nad wejściem
    box(0, -0.42, 0, 1.42, 0.62, 0.62, '35313f')
    box(0, -0.76, 0, 0.5, 0.08, 0.46, '0c0b10')
    box(0, -0.76, 0.56, 1.56, 0.1, 0.1, '24222c')
    for x in (-0.14, 0.0, 0.14):
        spike(x, -0.82, 0.46, 0.05, 0.2, 'e8e0c8', tx=math.pi, seg=4)
    M('hal', 'skull', 0, -0.5, 0.64, 0, w=1.3)
    for x in (-0.235, 0.235):
        ball(x, -1.05, 1.1, 0.085, '43f0a8', emit=1.3, sub=1)
    light(0, -1.55, 1.1, '30e6a0', 9)
    for side in (-1, 1):
        spike(side * 0.5, -0.4, 1.45, 0.17, 0.5, 'd8cfb4', ty=side * 1.05, seg=6, r2=0.11)
        spike(side * 0.93, -0.4, 1.68, 0.11, 0.62, 'cfc5a8', ty=side * 0.32, seg=6)
    # żebra i ogniska przy drodze
    for side in (-1, 1):
        for i, (px, py) in enumerate([(1.3, -0.55), (1.0, -1.05), (0.62, -1.45)]):
            spike(side * px, py, 0, 0.075, 0.5, 'd8cfb4', ty=side * 0.18, seg=6, r2=0.055)
            spike(side * px + side * 0.09, py, 0.47, 0.055, 0.42, 'e8e0c8', ty=-side * 0.62, seg=6)
        brazier(side * 1.55, -1.0, 0, 0.9, **GHOST)
    M('hal', 'tree_dead_medium', -1.8, 0.75, 0, 10, h=1.7)
    light(0, -1.6, 0.5, '30e6a0', 12)


def observatory(x, y, z, r=0.62):
    """Obserwatorium: bęben, fioletowa kopuła ze szczeliną i lunetą."""
    gold = shiny('f2c64a')
    cyl(x, y, z, r, 0.5, 'd2cee4', seg=10)
    for a in (234, 270, 306):
        ax, ay = math.cos(math.radians(a)), math.sin(math.radians(a))
        box(x + ax * r * 0.97, y + ay * r * 0.97, z + 0.12, 0.07, 0.13, 0.25, 'ffe27a', rz=math.radians(a), emit=1.0)
    cyl(x, y, z + 0.5, r * 1.12, 0.09, 'f2c64a', seg=14, mat=gold)
    ball(x, y, z + 0.59, r, '7a42c8', squash=0.95, sub=3, half=True)
    box(x + 0.17, y - r * 0.5, z + 0.62, 0.2, 0.46, 0.4, '1d1030', rz=0.35)
    spike(x + 0.18, y - r * 0.45, z + 0.86, 0.095, 0.8, 'f2c64a', tx=0.8, ty=0.45, seg=10, r2=0.13)
    ball(x, y, z + 0.59 + r * 0.95, 0.075, 'f2c64a', mat=gold, sub=2)


def m3():
    # krąg run i kryształy, które unoszą wyspę
    cyl(0, -0.1, 0, 1.55, 0.05, '8f8aab', r2=1.51, seg=24)
    cyl(0, -0.1, 0.05, 1.22, 0.012, 'c9a6ff', seg=24, emit=0.7)
    cyl(0, -0.1, 0.062, 1.08, 0.012, '454064', seg=24)
    for x, y, k in [(0, -0.05, 1.35), (-0.36, -0.2, 0.9), (0.38, -0.15, 1.0)]:
        crystal(x, y, 0.06, 0.14 * k, 0.46 * k, '9a6cff', 1.1)
    light(0, -0.75, 0.55, 'a070ff', 24)
    # latająca wyspa: gruba pionowa skarpa i zwisające skały (płaskiego spodu kamera z góry nie widzi)
    cx, cy = 0.0, 0.55
    rock_c = ('8a6450', '75533f', '9c7862', '634534')
    cyl(cx, cy, 1.62, 0.62, 0.42, rock_c[3], r2=1.02, seg=9, rz=0.9)
    cyl(cx, cy, 2.04, 1.04, 0.5, rock_c[1], r2=1.2, seg=9, rz=0.5)
    cyl(cx, cy, 2.54, 1.24, 0.1, '86b34c', r2=1.2, seg=9, rz=0.5)
    for i in range(9):
        a = math.radians(40 * i + 28)
        rr = 0.93 if i % 2 else 1.02
        x, y = cx + rr * math.cos(a), cy + rr * math.sin(a)
        ln = 0.85 + 0.45 * ((i * 5) % 4) / 3
        spike(x, y, 2.22, 0.31, ln, rock_c[i % 4], tx=math.pi, seg=5)
    spike(cx, cy, 1.66, 0.56, 1.25, rock_c[3], tx=math.pi, seg=7)
    for x, y, z, k in [(-0.62, -0.5, 1.72, 0.8), (0.5, -0.52, 1.82, 0.7)]:
        crystal(x, y, z, 0.12 * k, 0.48 * k, 'c58bff', 1.15)
    light(0, -0.9, 1.4, 'a070ff', 12)
    top = 2.64
    B('church', 'blue', -0.34, 0.82, top, -12, w=1.0, sz=1.1, pal='magia_noc')
    observatory(0.46, 0.4, top, 0.54)
    B('tower_A', 'blue', -0.86, 0.28, top, 0, h=1.15, pal='magia_noc', sx=0.82, sz=1.12)
    B('home_A', 'blue', -0.34, -0.22, top, -25, w=0.52, pal='magia_noc')
    crystal(-0.28, 0.84, top + 1.78, 0.13, 0.42, '7ee8ff', 1.0)
    # latające stopnie od ziemi na wyspę, łukiem z prawej
    for i, (x, y, z) in enumerate([(0.1, -1.78, 0.18), (0.66, -1.62, 0.55), (1.12, -1.3, 0.98), (1.36, -0.86, 1.45), (1.34, -0.4, 1.96), (1.12, -0.02, 2.4)]):
        cyl(x, y, z, 0.17, 0.09, 'cbc7e2', r2=0.23, seg=6, rz=i * 0.6)
        cyl(x, y, z - 0.09, 0.03, 0.09, '9a6cff', r2=0.14, seg=5, emit=0.8)
    # mniejsze unoszące się skały z kryształami
    for x, y, z, k in [(-1.62, -0.05, 1.7, 1.0), (1.72, 0.75, 2.35, 0.8)]:
        cyl(x, y, z - 0.55 * k, 0.03, 0.55 * k, '655f86', r2=0.28 * k, seg=6)
        cyl(x, y, z, 0.28 * k, 0.07, '86b34c', r2=0.26 * k, seg=6)
        crystal(x, y, z + 0.07, 0.11 * k, 0.45 * k, 'c58bff', 0.95)
    for x, y, k in [(-1.2, -0.95, 1.35), (-0.95, -1.2, 0.9), (1.1, 0.5, 1.0), (-0.55, -1.42, 0.75)]:
        crystal(x, y, 0.04, 0.13 * k, 0.5 * k, '9a6cff', 0.75, 0.05)


CASTLES = {'crown': k1, 'forest': l2, 'guild': g2, 'order': z2, 'citadel': n3, 'academy': m3, 'pirates': p1, 'forge': d2}
