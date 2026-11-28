# Kształty wspólne dla zamków, wież i bram (z zaakceptowanych szkiców). Ładuje je render_art.py.
import bmesh, random, tempfile
import numpy as np

G = [0.0]                      # obrót całej kompozycji wokół pionu
PMATS, FOUND, PAL = {}, {}, {}



ROOF = [(0, 3), (1, 1)]            # pola niebieskie: dachy i dodatki "niebieskiej" drużyny


LIGHT = [(0, 1)]                   # jasnoniebieskie dodatki


STONE = [(2, 0), (2, 2)]           # szary kamień


STONE_D = [(3, 0)]                 # ciemny kamień


WOOD = [(5, 0), (6, 0), (2, 1)]    # drewno


CREAM = [(5, 1), (3, 2), (4, 2), (5, 2)]  # tynk


PAL_OPS = {
    'fiolet': [(ROOF, 'a56bea', '3a1670'), (LIGHT, 'd6a8ff', '7a46c4')],
    'nekro': [(ROOF, '4fd6a0', '0f4a3c'), (LIGHT, '9dffd0', '2e8f6c'), (STONE, '6e6a7c', '2e2b38'), (STONE_D, '3b3846', '1f1d27'),
              (WOOD, '5a4650', '2c2028'), (CREAM, '8d8798', '4d4759')],
    'miedz': [(ROOF, 'f08a3c', '7c2c0c'), (LIGHT, 'ffc07a', 'b85a20'), (STONE, '98918c', '45403f')],
    'korsarz': [(ROOF, '3d4552', '0c0f16'), (LIGHT, 'e8e2d0', '9a907a')],
    'magia_noc': [(ROOF, '8a4fd8', '28104f'), (LIGHT, 'c79bff', '6a3cb4'), (STONE, 'cfd0e6', '74749a'), (CREAM, 'e8e0f4', 'a394c0')],
    'swiety': [(STONE, 'ece6da', '9d9486'), (STONE_D, '8d8578', '5c554b')],
}


def pal_image(name):
    """Przemalowana kopia palety KayKit (zmieniane są tylko wybrane pola)."""
    if name not in PAL:
        base = os.path.join(K_DIR, 'hex', 'Assets', 'gltf', 'buildings', 'blue', 'hexagons_medieval.png')
        img = bpy.data.images.load(base)
        w, h = img.size
        px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
        for cells, top, bot in PAL_OPS[name]:
            a = np.array([int(top[i:i + 2], 16) / 255 for i in (0, 2, 4)], dtype=np.float32)
            b = np.array([int(bot[i:i + 2], 16) / 255 for i in (0, 2, 4)], dtype=np.float32)
            cw, ch = w // 8, h // 4
            for cx, cy in cells:
                for j in range(ch):          # wiersze w Blenderze liczą się od dołu
                    px[h - 1 - (cy * ch + j), cx * cw:(cx + 1) * cw, :3] = a + (b - a) * (j / (ch - 1))
        img.pixels = px.ravel()
        out = os.path.join(tempfile.gettempdir(), 'bib_paleta_%s.png' % name)
        img.filepath_raw, img.file_format = out, 'PNG'
        img.save()
        bpy.data.images.remove(img)
        PAL[name] = bpy.data.images.load(out)
    return PAL[name]


def palmat(mat, pal):
    key = (mat.name, pal)
    if key not in PMATS:
        m = mat.copy()
        for n in m.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image and 'hexagons_medieval' in n.image.name:
                n.image = pal_image(pal)
        PMATS[key] = m
    return PMATS[key]


def path_of(pack, name):
    if (pack, name) not in FOUND:
        FOUND[(pack, name)] = find(pack, name)
    return FOUND[(pack, name)]


def gpos(x, y):
    c, s = math.cos(G[0]), math.sin(G[0])
    return x * c - y * s, x * s + y * c


def M(pack, name, x=0.0, y=0.0, z=0.0, r=0.0, w=None, h=None, s=1.0, sx=1.0, sz=1.0, pal=None, tint=None, tilt=0.0):
    """Model: środek podstawy w (x, y, z). w = szerokość, h = wysokość (jednostki gry), sz = dodatkowe rozciągnięcie w pionie."""
    parts, lo, hi = load(path_of(pack, name))
    d = hi - lo
    if w:
        s = w / max(d.x, d.y)
    elif h:
        s = h / d.z
    c = (lo + hi) / 2
    px, py = gpos(x, y)
    mw = (Matrix.Translation((px, py, z)) @ Matrix.Rotation(math.radians(r) + G[0], 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X')
          @ Matrix.Diagonal((s * sx, s * sx, s * sz, 1)) @ Matrix.Translation((-c.x, -c.y, -lo.z)))
    for me in parts:
        m = me
        if pal or tint:
            m = me.copy()
            for i, mat in enumerate(m.materials):
                if pal:
                    m.materials[i] = palmat(mat, pal)
                if tint:
                    m.materials[i] = tinted(m.materials[i], tint)
        o = link(bpy.data.objects.new('i', m))
        o.matrix_world = mw
    return d.z * s * sz


def B(name, col, *a, **k):
    return M('hex', 'building_%s_%s' % (name, col), *a, **k)


def shiny(col, metal=0.35, rough=0.38):
    m = flat(col).copy()
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    b.inputs['Emission Color'].default_value = (*lin(col), 1)
    b.inputs['Emission Strength'].default_value = 0.12
    return m


def mesh_obj(bm, mat, x, y, z, rz=0.0, smooth=False):
    me = bpy.data.meshes.new('p')
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    o = link(bpy.data.objects.new('p', me))
    px, py = gpos(x, y)
    o.matrix_world = Matrix.Translation((px, py, z)) @ Matrix.Rotation(rz + G[0], 4, 'Z')
    return o


def cyl(x, y, z, r, h, col, r2=None, seg=8, emit=0.0, mat=None, rz=math.pi / 8):
    """Graniastosłup / stożek ścięty stojący na wysokości z."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, h / 2))
    return mesh_obj(bm, mat or flat(col, emit), x, y, z, rz)


def box(x, y, z, sx, sy, sz, col, rz=0.0, emit=0.0, mat=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, verts=bm.verts, vec=(sx, sy, sz))
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, sz / 2))
    return mesh_obj(bm, mat or flat(col, emit), x, y, z, rz)


def ball(x, y, z, r, col, squash=1.0, emit=0.0, mat=None, sub=2, jitter=0.0, seed=0, half=False):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    rnd = random.Random(seed)
    for v in bm.verts:
        if jitter:
            v.co *= 1 + rnd.uniform(-jitter, jitter)
        v.co.z *= squash
    if half:
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.02], context='VERTS')
    return mesh_obj(bm, mat or flat(col, emit), x, y, z)


def glowmat(col, k):
    key = ('glow', col, k)
    if key not in MATS:
        m = flat(col).copy()
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        b.inputs['Roughness'].default_value = 0.25
        b.inputs['Specular IOR Level'].default_value = 0.8
        b.inputs['Emission Color'].default_value = (*lin(col), 1)
        b.inputs['Emission Strength'].default_value = k
        MATS[key] = m
    return MATS[key]


def crystal(x, y, z, r, h, col, emit=0.9, lean=0.0):
    bm = bmesh.new()
    ring = [bm.verts.new((r * math.cos(i * math.pi / 3), r * math.sin(i * math.pi / 3), h * 0.4)) for i in range(6)]
    top, bot = bm.verts.new((lean, 0, h)), bm.verts.new((0, 0, 0))
    for i in range(6):
        bm.faces.new((ring[i], ring[(i + 1) % 6], top))
        bm.faces.new((ring[(i + 1) % 6], ring[i], bot))
    return mesh_obj(bm, glowmat(col, emit * 0.38), x, y, z)


def light(x, y, z, col, power=14.0):
    l = bpy.data.lights.new('pl', 'POINT')
    l.color = lin(col)
    l.energy = power
    l.shadow_soft_size = 0.2
    o = bpy.data.objects.new('pl', l)
    bpy.context.scene.collection.objects.link(o)
    px, py = gpos(x, y)
    o.location = (px, py, z)


def flame(x, y, z, k=1.0, outer='ff6a1c', inner='ffd23c', glow=True):
    cyl(x, y, z, 0.13 * k, 0.34 * k, outer, r2=0.0, seg=7, emit=1.0)
    ball(x, y, z + 0.04 * k, 0.13 * k, outer, squash=0.8, emit=1.0, sub=1)
    cyl(x, y - 0.1 * k, z + 0.02 * k, 0.07 * k, 0.23 * k, inner, r2=0.0, seg=6, emit=1.1)
    if glow:
        light(x, y - 0.3 * k, z + 0.25 * k, outer, 9 * k)


def brazier(x, y, z=0.0, k=1.0, **kw):
    cyl(x, y, z, 0.07 * k, 0.3 * k, '4a4a52', seg=6)
    cyl(x, y, z + 0.3 * k, 0.1 * k, 0.13 * k, '5c5c66', r2=0.19 * k, seg=7)
    flame(x, y, z + 0.4 * k, k, **kw)


def flag(x, y, z, col, h=0.75, k=1.0):
    """Maszt z proporcem."""
    cyl(x, y, z, 0.025 * k, h, '6b4630', seg=5)
    bm = bmesh.new()
    pts = [(0, 0, h), (0.46 * k, 0, h - 0.1 * k), (0.28 * k, 0, h - 0.16 * k), (0.46 * k, 0, h - 0.27 * k), (0, 0, h - 0.3 * k)]
    bm.faces.new([bm.verts.new(p) for p in pts])
    mesh_obj(bm, flat(col), x, y, z, -G[0])
    ball(x, y, z + h + 0.03, 0.045 * k, 'f2c64a', sub=1)


def cloth(x, y, z, wd, ht, col, rz=0.0, stripe=None, cross=None):
    """Wisząca chorągiew (płaska) o górnej krawędzi na wysokości z."""
    def poly(pts, c, dy):
        bm = bmesh.new()
        bm.faces.new([bm.verts.new((a, dy, b)) for a, b in pts])
        mesh_obj(bm, flat(c), x, y, z, rz)
    h2 = wd / 2
    poly([(-h2, 0), (h2, 0), (h2, -ht), (0, -ht * 0.82), (-h2, -ht)], col, 0)
    if stripe:
        poly([(-h2, -0.02), (h2, -0.02), (h2, -0.1), (-h2, -0.1)], stripe, -0.012)
    if cross:
        t = wd * 0.13
        poly([(-t, -ht * 0.18), (t, -ht * 0.18), (t, -ht * 0.68), (-t, -ht * 0.68)], cross, -0.014)
        poly([(-h2 * 0.72, -ht * 0.3), (h2 * 0.72, -ht * 0.3), (h2 * 0.72, -ht * 0.42), (-h2 * 0.72, -ht * 0.42)], cross, -0.016)
    box(x, y, z, wd + 0.08, 0.05, 0.045, '6b4630', rz=rz)


def gable(x, y, z, wd, dp, ht, wall, roof):
    """Trójkątny szczyt z dwuspadowym daszkiem."""
    w2, d2 = wd / 2, dp / 2
    for pts, col in [([(-w2, -d2, 0), (w2, -d2, 0), (0, -d2, ht)], wall),
                     ([(-w2, -d2, 0), (0, -d2, ht), (0, d2, ht), (-w2, d2, 0)], roof),
                     ([(w2, -d2, 0), (w2, d2, 0), (0, d2, ht), (0, -d2, ht)], roof)]:
        bm = bmesh.new()
        bm.faces.new([bm.verts.new(p) for p in pts])
        mesh_obj(bm, flat(col), x, y, z)


GHOST = dict(outer='25c98a', inner='b8ffd8')


def spike(x, y, z, r, h, col, tx=0.0, ty=0.0, seg=5, r2=0.0, emit=0.0):
    """Kolec / róg: stożek przechylony o tx (w przód-tył) i ty (na boki)."""
    o = cyl(x, y, z, r, h, col, r2=r2, seg=seg, emit=emit)
    px, py = gpos(x, y)
    o.matrix_world = Matrix.Translation((px, py, z)) @ Matrix.Rotation(G[0], 4, 'Z') @ Matrix.Rotation(ty, 4, 'Y') @ Matrix.Rotation(tx, 4, 'X')
    return o


V3 = Vector


def _place(o, p, extra=None):
    px, py = gpos(p[0], p[1])
    o.matrix_world = Matrix.Translation((px, py, p[2])) @ Matrix.Rotation(G[0], 4, 'Z') @ (extra or Matrix.Identity(4))
    return o


def rod(p1, p2, r, col, r2=None, seg=7, mat=None, emit=0.0):
    """Wałek / stożek między dwoma punktami."""
    d = V3(p2) - V3(p1)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, d.length / 2))
    o = mesh_obj(bm, mat or flat(col, emit), 0, 0, 0)
    return _place(o, p1, d.to_track_quat('Z', 'Y').to_matrix().to_4x4())


def plate(x, y, z, pts, thick, col, mat=None, yaw=0.0, emit=0.0):
    """Płaski kształt w pionowej płaszczyźnie (pts = [(w bok, w górę)]), o grubości thick."""
    bm = bmesh.new()
    front = [bm.verts.new((a, -thick / 2, b)) for a, b in pts]
    back = [bm.verts.new((a, thick / 2, b)) for a, b in pts]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    n = len(pts)
    for i in range(n):
        bm.faces.new((front[(i + 1) % n], front[i], back[i], back[(i + 1) % n]))
    o = mesh_obj(bm, mat or flat(col, emit), 0, 0, 0)
    return _place(o, (x, y, z), Matrix.Rotation(yaw, 4, 'Z'))


def sawdisc(x, y, z, r, col, teeth=14, thick=0.07, yaw=0.0, hub='4a4f57', mat=None, spin=0.0):
    pts = []
    for i in range(teeth):
        a = 2 * math.pi * i / teeth + spin
        b = a + 2 * math.pi / teeth * 0.72
        pts += [(r * math.cos(a), r * math.sin(a)), (r * 0.76 * math.cos(b), r * 0.76 * math.sin(b))]
    plate(x, y, z, pts, thick, col, mat=mat or shiny(col, 0.55, 0.3), yaw=yaw)
    nx, ny = math.sin(yaw), -math.cos(yaw)
    rod((x, y, z), (x + nx * (thick / 2 + 0.05), y + ny * (thick / 2 + 0.05), z), r * 0.22, hub, seg=10)


def gear(x, y, z, r, col, teeth=9, thick=0.09, yaw=0.0, mat=None):
    pts = []
    step = 2 * math.pi / teeth
    for i in range(teeth):
        a = i * step
        for k, rr in [(0.0, 0.78), (0.15, 1.0), (0.5, 1.0), (0.65, 0.78)]:
            pts.append((r * rr * math.cos(a + k * step), r * rr * math.sin(a + k * step)))
    plate(x, y, z, pts, thick, col, mat=mat or shiny(col, 0.5, 0.35), yaw=yaw)
    nx, ny = math.sin(yaw), -math.cos(yaw)
    rod((x, y, z), (x + nx * (thick / 2 + 0.04), y + ny * (thick / 2 + 0.04), z), r * 0.25, '3a3a42', seg=10)


def torus(x, y, z, R, r, col, mat=None, rx=0.0, ry=0.0, n=28, m=6):
    bm = bmesh.new()
    rings = [[bm.verts.new(((R + r * math.cos(2 * math.pi * j / m)) * math.cos(2 * math.pi * i / n),
                            (R + r * math.cos(2 * math.pi * j / m)) * math.sin(2 * math.pi * i / n),
                            r * math.sin(2 * math.pi * j / m))) for j in range(m)] for i in range(n)]
    for i in range(n):
        for j in range(m):
            bm.faces.new((rings[i][j], rings[(i + 1) % n][j], rings[(i + 1) % n][(j + 1) % m], rings[i][(j + 1) % m]))
    o = mesh_obj(bm, mat or shiny(col, 0.45, 0.35), 0, 0, 0)
    return _place(o, (x, y, z), Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X'))


def barrel(x, y, z, r=0.2, h=0.42, col='93592f', band='3b3b45', lid='b98552'):
    cyl(x, y, z, r * 0.84, h * 0.3, col, r2=r, seg=10)
    cyl(x, y, z + h * 0.3, r, h * 0.4, col, seg=10)
    cyl(x, y, z + h * 0.7, r, h * 0.3, col, r2=r * 0.84, seg=10)
    for k in (0.17, 0.73):
        cyl(x, y, z + h * k, r * 1.03, h * 0.09, band, seg=10)
    cyl(x, y, z + h, r * 0.66, 0.015, lid, seg=10)


def lbarrel(c, axis, r, ln, col='93592f', band='3b3b45', lid='b98552'):
    """Beczka leżąca: środek c, kierunek osi axis."""
    c, a = V3(c), V3(axis).normalized()
    rod(c - a * ln / 2, c - a * ln * 0.18, r * 0.82, col, r2=r, seg=10)
    rod(c - a * ln * 0.18, c + a * ln * 0.18, r, col, seg=10)
    rod(c + a * ln * 0.18, c + a * ln / 2, r, col, r2=r * 0.82, seg=10)
    for k in (-0.3, 0.3):
        rod(c + a * ln * (k - 0.045), c + a * ln * (k + 0.045), r * 1.03, band, seg=10)
    for s in (-1, 1):
        rod(c + a * s * ln / 2, c + a * s * (ln / 2 + 0.012), r * 0.62, lid, seg=10)


def cannon(p1, p2, r, col='2c2f36', ring=None, glow=None, mat=None):
    """Lufa od zamka p1 do wylotu p2."""
    a, b = V3(p1), V3(p2)
    d = (b - a).normalized()
    m = mat or shiny(col, 0.55, 0.35)
    rod(a, b, r, col, r2=r * 0.8, seg=12, mat=m)
    rc = ring or col
    rod(b - d * 0.1, b + d * 0.015, r * 1.05, rc, seg=12, mat=shiny(rc, 0.55, 0.35))
    for k in (0.12, 0.5):
        q = a.lerp(b, k)
        rod(q, q + d * 0.07, r * 1.06, rc, seg=12, mat=shiny(rc, 0.55, 0.35))
    rod(b + d * 0.016, b + d * 0.03, r * 0.55, glow or '0b0b0e', seg=12, emit=1.2 if glow else 0.0)
    ball(a.x, a.y, a.z, r * 0.9, col, mat=m, sub=2)


def balls(x, y, z, r=0.085, col='2c2f36'):
    for dx, dy in [(-1, -0.6), (1, -0.6), (0, 1.0)]:
        ball(x + dx * r, y + dy * r, z + r, r, col, mat=shiny(col, 0.5, 0.4), sub=1)
    ball(x, y, z + r * 2.5, r, col, mat=shiny(col, 0.5, 0.4), sub=1)


def bow(x, y, z, s, col='8a5a32', yaw=0.0, string='eee6d0'):
    """Łuk stojący: wygięty w lewo od cięciwy."""
    cy, sy = math.cos(yaw), math.sin(yaw)
    pts = []
    for i in range(9):
        t = -1 + i / 4
        u = -s * 0.42 * (1 - t * t) + s * 0.1 * abs(t) ** 4
        pts.append((x + u * cy, y + u * sy, z + t * s))
    for a, b in zip(pts, pts[1:]):
        rod(a, b, 0.032 * (s / 0.4), col, seg=6)
    rod(pts[0], pts[-1], 0.008, string, seg=4)


def arrow(p1, p2, col='c9a066', head='dfe4ea', feather='f4efe4', r=0.018):
    a, b = V3(p1), V3(p2)
    d = (b - a).normalized()
    rod(a, b, r, col, seg=5)
    rod(b, b + d * 0.14, r * 3.2, head, r2=0.0, seg=4)
    rod(a - d * 0.02, a + d * 0.11, r * 3.0, feather, r2=r, seg=3)


def wheel(x, y, z, r, col='6b4128', yaw=0.0, spokes=8, handles=False, hub='c9962a'):
    """Koło / koło sterowe w pionowej płaszczyźnie."""
    torus(x, y, z, r, r * 0.085, col, mat=flat(col), rx=math.pi / 2, n=24) if yaw == 0 else None
    cy, sy = math.cos(yaw), math.sin(yaw)
    if yaw != 0:
        pts = [(x + r * math.cos(2 * math.pi * i / 20) * cy, y + r * math.cos(2 * math.pi * i / 20) * sy, z + r * math.sin(2 * math.pi * i / 20)) for i in range(21)]
        for a, b in zip(pts, pts[1:]):
            rod(a, b, r * 0.085, col, seg=6)
    for i in range(spokes):
        a = 2 * math.pi * i / spokes
        k = 1.28 if handles else 1.0
        rod((x, y, z), (x + r * k * math.cos(a) * cy, y + r * k * math.cos(a) * sy, z + r * k * math.sin(a)), r * 0.055, col, seg=6)
    rod((x + sy * 0.05, y - cy * 0.05, z), (x - sy * 0.05, y + cy * 0.05, z), r * 0.2, hub, seg=10)


def body(x, y, z, r0, r1, h, col, trim, seg=8, base=True):
    """Korpus wieży z cokołem i gzymsem. Zwraca wysokość górnej krawędzi."""
    if base:
        cyl(x, y, z, r0 * 1.15, 0.14, trim, r2=r0 * 1.08, seg=seg)
    cyl(x, y, z + 0.14, r0, h, col, r2=r1, seg=seg)
    cyl(x, y, z + 0.14 + h, r1 * 1.14, 0.09, trim, seg=seg)
    return z + 0.23 + h


def merlons(x, y, z, r, col, n=8, sz=0.17):
    for i in range(n):
        a = 2 * math.pi * i / n + math.pi / n
        box(x + r * math.cos(a), y + r * math.sin(a), z, sz * 0.75, sz, sz, col, rz=a)


def roof(x, y, z, r, h, col, tip='f2c64a', seg=8, eave=None):
    if eave:
        cyl(x, y, z - 0.04, r * 1.06, 0.07, eave, seg=seg)
    cyl(x, y, z, r, h, col, r2=0.0, seg=seg)
    if tip:
        ball(x, y, z + h + 0.03, 0.055, tip, sub=1)


def windows(x, y, z, r, col='2b2a33', angles=(236, 290), wd=0.1, ht=0.22, emit=0.0):
    for a in angles:
        ax, ay = math.cos(math.radians(a)), math.sin(math.radians(a))
        box(x + ax * r, y + ay * r, z, 0.05, wd, ht, col, rz=math.radians(a), emit=emit)


def door(x, y, z, r, col='5a3a22', wd=0.22, ht=0.34, angle=256):
    ax, ay = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    box(x + ax * r, y + ay * r, z, 0.07, wd, ht, col, rz=math.radians(angle))


def planks(x, y, z, sx, sy, col='9a663c', col2='86552f', n=5):
    for i in range(n):
        box(x - sx / 2 + sx / n * (i + 0.5), y, z, sx / n * 0.94, sy, 0.07, col if i % 2 else col2)


def rail(x, y, z, sx, sy, col='6b4128', h=0.2):
    for a in (-1, 0, 1):
        for b in (-1, 1):
            rod((x + a * sx / 2, y + b * sy / 2, z), (x + a * sx / 2, y + b * sy / 2, z + h), 0.025, col, seg=5)
    for b in (-1, 1):
        rod((x - sx / 2, y + b * sy / 2, z + h), (x + sx / 2, y + b * sy / 2, z + h), 0.025, col, seg=5)
    for a in (-1, 1):
        rod((x + a * sx / 2, y - sy / 2, z + h), (x + a * sx / 2, y + sy / 2, z + h), 0.025, col, seg=5)


def pad(col, r=0.82, h=0.07, seg=10):
    cyl(0, 0, 0, r, h, col, r2=r * 0.95, seg=seg)
    return h


def leaves(x, y, z, r, seed=0, cols=('4e9a3c', '5cab44', '438a37', '68b84a'), squash=0.72):
    ball(x, y, z, r, cols[seed % 4], squash=squash, jitter=0.09, seed=seed, sub=2)


def bone(p1, p2, r=0.045, col='e3dac0'):
    rod(p1, p2, r * 0.75, col, seg=6)
    for p in (p1, p2):
        ball(p[0], p[1], p[2], r * 1.15, col, sub=1)
