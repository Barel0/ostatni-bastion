# Sposób poruszania postaci przy renderze klatek chodu. Ładuje go render_enemies.py po przepisach na postacie.
# PHI to faza kroku (0..2pi). Funkcje z narzędzi i przepisów są tu podmieniane na wersje zależne od fazy.

PHI = [0.0]
# poprawki tylko do chodu z nogami: (o ile podnieść tułów, grubość kończyn, długość kroku, rozstaw nóg)
CUR = [(0.0, 1.0, 1.0, 1.0)]


def legs(hip, gap=0.4, col='4a3426', rad=0.075, shoe='2b1c14', step=0.18):
    """Zastępuje nieruchome nogi z szkiców: krok zależy od PHI."""
    extra, thick, stride, wide = CUR[0]
    hip, gap, rad, step = hip + extra, gap * wide, rad * thick, step * stride
    for s in (-1, 1):
        ph = PHI[0] + (0.0 if s < 0 else math.pi)
        fy = -step * 1.35 * math.sin(ph)
        up = max(0.0, math.cos(ph)) * max(0.12, step * 0.95)
        foot = (s * gap / 2 * 1.15, fy, 0.07 + up)
        a = rod((s * gap / 2, 0, hip), foot, rad, col)
        b = box(foot[0], foot[1] - rad * 0.9, up, rad * 2.6, rad * 4.2, rad * 1.7, shoe)
        a['noga'] = True
        b['noga'] = True


def arms(z, half, col='4a3426', rad=0.065, reach=0.34, drop=0.32, hand=None, up=False):
    ends = []
    rad = rad * CUR[0][1]
    z = z + CUR[0][0]
    for s in (-1, 1):
        swing = math.sin(PHI[0] + (math.pi if s < 0 else 0.0))
        end = (s * (half + reach), -0.14 - 0.3 * swing, z + (drop if up and s > 0 else -drop) + 0.07 * abs(swing))
        a = rod((s * half * 0.9, 0, z), end, rad, col)
        b = ball(end[0], end[1], end[2], rad * 1.8, hand or col)
        a['ramie'] = True
        b['ramie'] = True
        ends.append(end)
    return ends


_flame = flame


def flame(x, y, z, k=1.0, **kw):
    _flame(x, y, z, k * (1 + 0.24 * math.sin(PHI[0] * 2 + x * 5 + y * 3)), **kw)


# ---------- kuchnia ----------
def walk_pot():
    # wyżej niż na szkicu: z kamery gry twarz chowała się pod brzegiem garnka
    alive('rst', 'pot_A_stew', hip=0.44, w=1.3, ey=0.74, es=0.16, eg=0.46, mouth_at=0.4, col='3b3b45')()


def walk_pizza():
    # linie pędu ciągną się za pizzą (na szkicu po bokach, co w locie bokiem wyglądało jak pionowe kreski)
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
    for i, (x, z) in enumerate([(-0.75, 0.9), (0.0, 0.75), (0.75, 0.95), (-0.35, 1.2), (0.4, 1.25)]):
        ln = 0.75 + 0.3 * math.sin(PHI[0] * 2 + i * 1.7)
        rod((x, 1.05, z), (x, 1.05 + ln, z), 0.045, 'ffe0a0', r2=0.003)


# (frakcja ze szkiców, rola 0-8) -> inny przepis do chodu
WALK_BUILD = {(4, 2): walk_pot, (4, 6): walk_pizza}
# -> rodzaj ruchu: legs (domyślnie), float (domyślnie dla latających), char, hop, waddle, roll, gallop
MOTION = {}
# -> poprawki nóg
WALK = {(4, 0): (0.16, 1.15, 1.25, 1.12), (4, 1): (0.1, 1.1, 1.2, 1.1), (4, 2): (0.22, 1.2, 1.25, 1.15), (4, 3): (0.1, 1.15, 1.2, 1.15),
        (4, 4): (0.12, 1.1, 1.2, 1.15), (4, 5): (0.5, 1.6, 1.9, 1.3), (4, 7): (0.52, 1.7, 1.9, 1.28), (4, 8): (0.3, 1.5, 1.7, 1.2)}
# -> kąt widoku bokiem (ułamek ćwierć obrotu), gdy inny niż 0,68
R_TURN = {}
# -> (wysokość, największa szerokość) w jednostkach Blendera; brak = z wysokości szkicu; kratka gry = 1,875
SIZE = {(4, 0): (1.55, 1.6), (4, 1): (1.6, 1.3), (4, 2): (1.8, 1.85), (4, 3): (1.05, 1.1), (4, 4): (1.7, 1.75),
        (4, 5): (2.55, 2.7), (4, 6): (1.75, 2.35), (4, 7): (2.6, 2.75), (4, 8): (2.8, 2.7)}
