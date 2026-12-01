# Wspolna scena: kamera gry (ortho, 54 st. z gory), swiatlo "na wypasie" w Cycles, wczytywanie modeli Meshy.
import bpy, bmesh, os, math
from mathutils import Vector, Matrix

EL = math.radians(54)
UP = Vector((0, math.sin(EL), math.cos(EL)))
RIGHT = Vector((1, 0, 0))
VIEW = Vector((0, -math.cos(EL), math.sin(EL)))


def nowa(samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            used = False
            for dev in prefs.devices:
                dev.use = dev.type == kind
                used = used or dev.use
            if used:
                sc.cycles.device = 'GPU'
                break
        except Exception:
            pass
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.50, 0.62, 0.85, 1)
    bg.inputs['Strength'].default_value = 0.62
    sun('klucz', (1.0, 0.92, 0.80), 3.4, (42, 0, -38), 12)
    sun('kontra', (0.60, 0.75, 1.0), 2.4, (-62, 0, 34), 4)
    sun('wypelnienie', (0.85, 0.88, 1.0), 0.6, (62, 0, 55), 40)
    cam = bpy.data.cameras.new('kamera')
    cam.type = 'ORTHO'
    co = bpy.data.objects.new('kamera', cam)
    sc.collection.objects.link(co)
    sc.camera = co
    return sc


def sun(name, color, power, rot, angle):
    l = bpy.data.lights.new(name, 'SUN')
    l.color, l.energy, l.angle = color, power, math.radians(angle)
    o = bpy.data.objects.new(name, l)
    o.rotation_euler = tuple(math.radians(a) for a in rot)
    bpy.context.scene.collection.objects.link(o)
    return o


def verts(objs, step_max=20000):
    pts = []
    bpy.context.view_layer.update()
    for o in objs:
        mw, vs = o.matrix_world, o.data.vertices
        k = max(1, len(vs) // step_max)
        pts += [mw @ vs[i].co for i in range(0, len(vs), k)]
    return pts


def wczytaj(path):
    """Wczytuje model i zwraca jego siatki, przeksztalcenia zapisane w wierzcholkach."""
    before = set(bpy.data.objects)
    ext = os.path.splitext(path)[1].lower()
    if ext in ('.glb', '.gltf'):
        bpy.ops.import_scene.gltf(filepath=path)
    elif ext == '.fbx':
        bpy.ops.import_scene.fbx(filepath=path)
    else:
        raise ValueError(path)
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    meshes = [o for o in new if o.type == 'MESH' and not o.name.startswith('Icosphere')]
    for o in meshes:
        mw = o.matrix_world.copy()
        if o.data.users > 1:
            o.data = o.data.copy()
        o.parent = None
        for m in list(o.modifiers):
            o.modifiers.remove(m)
        o.data.transform(mw)
        o.matrix_world = Matrix.Identity(4)
    for o in new:
        if o not in meshes:
            bpy.data.objects.remove(o)
    return meshes


def bbox(objs):
    pts = verts(objs)
    lo = Vector([min(p[i] for p in pts) for i in range(3)])
    hi = Vector([max(p[i] for p in pts) for i in range(3)])
    return lo, hi


def przesun(objs, m):
    for o in objs:
        o.data.transform(m)
    bpy.context.view_layer.update()


def ustaw(objs, szer, x=0.0, y=0.0, z=0.0, obrot=0.0, wys=None):
    """Skaluje tak, by wiekszy wymiar w poziomie = szer, stawia spodem na z i obraca wokol pionu."""
    przesun(objs, Matrix.Rotation(math.radians(obrot), 4, 'Z'))
    lo, hi = bbox(objs)
    s = szer / max(hi.x - lo.x, hi.y - lo.y)
    sz = s if wys is None else wys / (hi.z - lo.z)
    c = (lo + hi) / 2
    przesun(objs, Matrix.Translation((x, y, z)) @ Matrix.Diagonal((s, s, sz, 1)) @ Matrix.Translation((-c.x, -c.y, -lo.z)))
    return objs


def utnij(objs, z_min=None, z_max=None):
    """Odcina czesc modelu ponizej z_min / powyzej z_max (bez zaslepki)."""
    for o in objs:
        for val, sign in ((z_min, 1), (z_max, -1)):
            if val is None:
                continue
            bm = bmesh.new()
            bm.from_mesh(o.data)
            geo = bm.verts[:] + bm.edges[:] + bm.faces[:]
            bmesh.ops.bisect_plane(bm, geom=geo, plane_co=(0, 0, val), plane_no=(0, 0, sign), clear_inner=True)
            bm.to_mesh(o.data)
            bm.free()
    bpy.context.view_layer.update()


def kadr(path, w, h, ppu, srodek_z=None):
    """Render: 1 jednostka = ppu pikseli. Punkt (0,0,0) laduje w (w/2, h*0.66)."""
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = w, h
    cam = sc.camera
    cam.data.ortho_scale = max(w, h) / ppu
    target = UP * ((h * 0.66 - h / 2) / ppu)
    cam.location = target + VIEW * 60
    cam.rotation_euler = (math.radians(90 - 54), 0, 0)
    cam.data.clip_end = 500
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def kadr_ciasny(path, rozmiar=520, zapas=1.06):
    """Render kwadratowy dopasowany do wszystkiego, co jest w scenie."""
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    pts = verts(objs)
    xs, ys = [p.dot(RIGHT) for p in pts], [p.dot(UP) for p in pts]
    span = max(max(xs) - min(xs), max(ys) - min(ys)) * zapas
    sc = bpy.context.scene
    sc.render.resolution_x = sc.render.resolution_y = rozmiar
    sc.camera.data.ortho_scale = span
    target = RIGHT * ((max(xs) + min(xs)) / 2) + UP * ((max(ys) + min(ys)) / 2)
    sc.camera.location = target + VIEW * 60
    sc.camera.rotation_euler = (math.radians(90 - 54), 0, 0)
    sc.camera.data.clip_end = 500
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
