# Ruch postaci, które nie chodzą na zwykłych nogach: pająki, drzewa, skrzydła, bestie. Ładuje go render_enemies.py po ruch.py.


def _krok(ph, ile, wys):
    """Przesunięcie stopy w przód-tył i jej uniesienie w fazie ph."""
    return -ile * math.sin(ph), max(0.0, math.cos(ph)) * wys


def _noga(o):
    o['noga'] = True
    return o


def spider(body, legcol, k=1.0, z=0.75, eyecol='ff3a2a'):
    for s in (-1, 1):
        for i, (yy, reach, back) in enumerate([(-0.35, 1.25, -0.55), (-0.1, 1.5, -0.15), (0.18, 1.5, 0.3), (0.42, 1.25, 0.75)]):
            dy, up = _krok(PHI[0] + ((i + (s > 0)) % 2) * math.pi, 0.26, 0.28)
            knee = (s * reach * 0.68, yy + back * 0.55 + dy * 0.5, z + 0.55 + up * 0.5)
            foot = (s * reach, yy + back + dy, 0.03 + up)
            _noga(rod((s * 0.35, yy, z), knee, 0.085, legcol, r2=0.065))
            _noga(rod(knee, foot, 0.065, legcol, r2=0.012))
            _noga(ball(knee[0], knee[1], knee[2], 0.095, legcol))


def roots(r, z, col='6b4128', n=2, k=1.0):
    for s in (-1, 1):
        dy, up = _krok(PHI[0] + (0.0 if s < 0 else math.pi), 0.24 * k, 0.17 * k)
        _noga(rod((s * r * 0.6, 0, z), (s * (r + 0.28 * k), -s * 0.15 + dy, 0.04 + up), 0.16 * k, col, r2=0.08 * k))
        _noga(rod((s * (r + 0.18 * k), -s * 0.12 + dy, 0.12 + up), (s * (r + 0.62 * k), -0.28 + dy, 0.02 + up), 0.08 * k, col, r2=0.015))
        _noga(rod((s * r * 0.4, 0.2, z), (s * (r + 0.2 * k), 0.55 - dy, 0.03), 0.11 * k, col, r2=0.02))


def tree_creature(model, w, leg=0.55, eye_k=0.35, crown=False):
    def f():
        for s in (-1, 1):
            ph = PHI[0] + (0.0 if s < 0 else math.pi)
            dy, up = _krok(ph, 0.34, 0.24)
            _noga(rod((s * 0.2, 0, leg + 0.15), (s * 0.5, -s * 0.06 + dy, 0.05 + up), 0.2, '6b4128', r2=0.1))
            _noga(rod((s * 0.42, dy, 0.12 + up), (s * 0.82, dy - 0.18, 0.03 + up), 0.1, '5a3620', r2=0.02))
            sw = 0.22 * math.sin(ph + math.pi)
            rod((s * 0.36, 0, leg + 0.78), (s * 0.95, -0.15 + sw * 0.5, leg + 0.55), 0.14, '75492c', r2=0.08)
            rod((s * 0.95, -0.15 + sw * 0.5, leg + 0.55), (s * 1.12, -0.25 + sw, leg + 0.12), 0.08, '6b4128', r2=0.03)
            rod((s * 0.95, -0.15 + sw * 0.5, leg + 0.55), (s * 1.32, -0.2 + sw, leg + 0.42), 0.05, '6b4128', r2=0.015)
        cyl(0, 0, leg, 0.5, 1.3, '7d5030', r2=0.36, seg=9)
        eyes(leg + 0.88, size=0.12, gap=0.32, glow='ffcf3d', brow='2a1a0e')
        mouth(leg + 0.52, w=0.4, h=0.17, teeth=4)
        if crown:
            for i, (x, y, z, r) in enumerate([(-0.55, 0.1, 1.55, .48), (0.55, 0.1, 1.58, .5), (0.0, 0.2, 1.95, .62), (-0.2, -0.05, 1.45, .36), (0.24, 0.0, 1.46, .34)]):
                leaves(x, y, leg + z, r, seed=i, cols=('2f6b2c', '3c7d33', '2a5a28', '4a8a3a'))
        else:
            mdl('hal', model, z=leg + 1.2, w=w)
    return f


def rock_golem(big=False):
    def f():
        for s in (-1, 1):
            ph = PHI[0] + (0.0 if s < 0 else math.pi)
            dy, up = _krok(ph, 0.32, 0.26)
            _noga(ball(s * 0.36, dy, 0.32 + up, 0.34, '77808c', jitter=0.18, seed=3 + s, sub=1))
            sw = 0.3 * math.sin(ph + math.pi)
            ball(s * 0.82, -0.05 + sw * 0.3, 1.18, 0.34, '858f9c', jitter=0.2, seed=7 + s, sub=1)
            ball(s * 1.0, -0.18 + sw, 0.66, 0.38, '6c7480', jitter=0.2, seed=11 + s, sub=1)
        ball(0, 0, 1.02, 0.66, '8d97a6', jitter=0.16, seed=2, sub=1)
        ball(0, -0.1, 1.72, 0.4, '9aa3b1', jitter=0.12, seed=9, sub=1)
        eyes(1.76, size=0.1, gap=0.3, glow='b6ff5a')
        for i, (x, z, r) in enumerate([(-0.7, 1.52, .24), (0.72, 1.55, .27), (0.05, 2.1, .2)]):
            leaves(x, 0.05, z, r, seed=i)
    return f


def n6_stag():
    fur, dark = '8a5a32', '5a3a22'
    ball(0, 0.35, 1.15, 0.55, fur, squash=0.85, sub=3)
    ball(0, -0.15, 1.18, 0.5, fur, squash=0.9, sub=3)
    for s in (-1, 1):
        for front_leg, (y0, y1) in enumerate([(-0.35, -0.75), (0.6, 0.95)]):
            dy, up = _krok(PHI[0] + (0.0 if (s < 0) == bool(front_leg) else math.pi), 0.34, 0.3)
            knee = (s * 0.45, (y0 + y1) / 2 + 0.12 + dy * 0.5, 0.55 + up * 0.5)
            _noga(rod((s * 0.28, y0, 1.0), knee, 0.13, fur, r2=0.075))
            _noga(rod(knee, (s * 0.5, y1 + dy, 0.08 + up), 0.07, dark, r2=0.05))
            _noga(box(s * 0.5, y1 + dy - 0.05, up, 0.17, 0.22, 0.12, '2b1c14'))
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


def manor_boss():
    def f():
        for s in (-1, 1):
            for i, yy in enumerate((-0.45, 0.45)):
                dy, up = _krok(PHI[0] + ((i + (s > 0)) % 2) * math.pi, 0.3, 0.3)
                _noga(rod((s * 0.65, yy, 0.85), (s * 1.25, yy * 1.3 + dy * 0.5, 0.5 + up * 0.7), 0.1, '3b3846'))
                _noga(rod((s * 1.25, yy * 1.3 + dy * 0.5, 0.5 + up * 0.7), (s * 1.45, yy * 1.6 + dy, 0.02 + up), 0.085, '2e2b38', r2=0.02))
        h = mdl('mx2', 'haunted_manor', z=0.6, w=2.1)
        eyes(0.6 + h * 0.4, size=0.18, gap=0.62, glow='8dff5a', brow='1f1d27')
        mouth(0.6 + h * 0.17, w=0.75, h=0.26, teeth=6)
    return f


def n17_hut():
    for s in (-1, 1):
        dy, up = _krok(PHI[0] + (0.0 if s < 0 else math.pi), 0.42, 0.34)
        knee = (s * 0.72, 0.3 + dy * 0.5, 0.72 + up * 0.5)
        foot = (s * 0.66, -0.05 + dy, 0.14 + up)
        _noga(rod((s * 0.45, 0.05, 1.25), knee, 0.19, 'e8a82c', r2=0.12))
        _noga(rod(knee, foot, 0.12, 'e8a82c', r2=0.11))
        _noga(ball(knee[0], knee[1], knee[2], 0.14, 'd9941c'))
        for ex, ey in [(-0.38, -0.5), (0.0, -0.62), (0.38, -0.48), (0.05, 0.4)]:
            tip = (foot[0] + ex, foot[1] + ey, 0.04 + up)
            _noga(rod(foot, tip, 0.1, 'e8a82c', r2=0.05))
            _noga(rod(tip, (tip[0] + ex * 0.25, tip[1] + ey * 0.25, up), 0.045, '33241a', r2=0.004))
    h = M('hex', 'building_home_A_red', 0, 0, 1.15, w=2.1, pal='fiolet')
    eyes(1.15 + h * 0.34, size=0.16, gap=0.5, glow='b8ff4a', brow='2a1440')
    mouth(1.15 + h * 0.14, w=0.62, h=0.2, teeth=6)


# ---------- skrzydła machają ----------
def wings(x, y, z, k, col, spread=0.12, thick=0.05):
    flap = 0.42 * math.sin(PHI[0])
    pts = [(0, 0), (0.45, 0.48), (1.15, 0.62), (0.98, 0.3), (1.1, 0.12), (0.8, 0.04), (0.84, -0.18), (0.48, -0.16), (0.42, -0.34), (0, -0.2)]
    for s in (-1, 1):
        p = [(s * a * k, (b + a * flap) * k) for a, b in pts]
        if s < 0:
            p.reverse()
        plate(x + s * spread, y, z, p, thick, col)


def bat(x, y, z, k=1.0):
    flap = 0.5 * math.sin(PHI[0] + x * 2.3)
    ball(x, y, z, 0.36 * k, '33283f', sub=3)
    for s in (-1, 1):
        cyl(x + s * 0.18 * k, y, z + 0.27 * k, 0.12 * k, 0.32 * k, '33283f', r2=0.005, seg=5)
        pts = [(0, 0.1), (0.4, 0.5), (0.95, 0.42), (0.82, 0.16), (0.98, -0.12), (0.66, -0.04), (0.6, -0.3), (0.38, -0.08), (0.2, -0.28), (0, -0.14)]
        p = [(s * a * k, (b + a * flap) * k) for a, b in pts]
        if s < 0:
            p.reverse()
        plate(x + s * 0.24 * k, y + 0.05, z, p, 0.05 * k, '5a3f7a')
        ball(x + s * 0.13 * k, y - 0.32 * k, z + 0.07 * k, 0.075 * k, 'ff3a2a', emit=1.7)
        cyl(x + s * 0.07 * k, y - 0.34 * k, z - 0.24 * k, 0.004, 0.13 * k, 'fdf6e0', r2=0.035 * k, seg=4)


# ---------- które przepisy do chodu ----------
# Listy frakcji trzymają gotowe funkcje sprzed podmiany, więc przebudowane postacie trzeba wskazać tutaj.
WALK_BUILD.update({
    (6, 1): tree_creature('tree_dead_small', 1.1),
    (6, 2): rock_golem(),
    (6, 6): n6_stag,
    (6, 8): tree_creature('tree_dead_large', 2.2, leg=0.7, crown=True),
    (12, 8): manor_boss(),
    (17, 7): n17_hut,
})

# ---------- sposób poruszania i poprawki nóg: (frakcja ze szkiców, rola) ----------
for _key in [(1, 0), (1, 2), (1, 4), (1, 8), (2, 0), (2, 1), (2, 2), (2, 4), (5, 4), (17, 0), (17, 1), (17, 4),
             (19, 0), (19, 1), (19, 2), (19, 4), (19, 8), (20, 0), (20, 1), (20, 2), (20, 4)]:
    MOTION[_key] = 'char'
for _key in [(1, 7), (3, 6), (5, 6), (5, 7), (20, 7)]:
    MOTION[_key] = 'roll'
for _key in [(5, 0), (17, 3), (17, 5)]:
    MOTION[_key] = 'hop'
for _key in [(5, 1), (5, 5), (17, 8), (20, 8)]:
    MOTION[_key] = 'waddle'
MOTION[(6, 6)] = 'gallop'
# własne nogi z tego pliku: bez podnoszenia tułowia, bo same sięgają do ziemi
for _key in [(1, 5), (6, 1), (6, 2), (6, 4), (6, 5), (6, 6), (6, 7), (6, 8), (12, 8), (17, 7), (19, 5)]:
    WALK[_key] = (0.0, 1.0, 1.0, 1.0)
    MOTION.setdefault(_key, 'legs')


# ---------- poprawki po obejrzeniu klatek ----------
def walk_sofa():
    # bez literek „Zzz”: w widoku z boku wyglądały jak piorun
    alive('fur', 'couch_pillows', hip=0.42, w=2.5, ey=0.76, es=0.17, eg=0.62, mouth_at=0.36, col='5a3a22', angry=False)()


def walk_office():
    # linie pędu ciągną się za fotelem
    h = M('fur', 'chair_desk_A', 0, 0, 0.1, w=1.5)
    eyes(0.1 + h * 0.74, size=0.15, gap=0.4)
    mouth(0.1 + h * 0.55, w=0.55, h=0.17, teeth=5)
    arms(0.1 + h * 0.5, 0.55, col='3b3b45', up=True)
    for i, (x, z) in enumerate([(-0.5, 0.4), (0.45, 0.7), (-0.2, 1.05), (0.3, 1.35)]):
        ln = 0.7 + 0.25 * math.sin(PHI[0] * 2 + i * 1.9)
        rod((x, 0.75, z), (x, 0.75 + ln, z), 0.04, 'eef4ff', r2=0.003)


WALK_BUILD.update({(3, 5): walk_sofa, (3, 6): walk_office})
WALK[(1, 1)] = (0.0, 1.15, 1.25, 0.34)       # nogi stracha wyrastają ze słupka
SIZE[(3, 5)] = (2.15, 3.1)
SIZE[(5, 1)] = (1.75, 1.5)
# w widoku bokiem płaskie postacie obracamy mniej, żeby nie wyglądały jak kartka: ułamek ćwierć obrotu
R_TURN.update({(5, 1): 0.34, (3, 8): 0.42, (19, 3): 0.34, (20, 3): 0.38})
