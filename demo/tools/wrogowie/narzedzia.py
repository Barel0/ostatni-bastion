# Narzędzia do budowania postaci wrogów: modele KayKit, broń w dłoniach, dorabiane części. Ładuje je render_enemies.py.
import struct
from mathutils import Quaternion
WALK_T = [None]        # ułamek cyklu chodu (0..1) przy renderze klatek; None = nieruchoma poza
CONV = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
SLOTS = {}


def gltf_nodes(path):
    """Macierze węzłów z pliku .glb w układzie Blendera (do przypinania broni do dłoni)."""
    if path not in SLOTS:
        data = open(full(path), 'rb').read()
        n = struct.unpack_from('<I', data, 12)[0]
        js = json.loads(data[20:20 + n])
        nodes = js['nodes']
        parent = {c: i for i, nd in enumerate(nodes) for c in nd.get('children', [])}

        def local(nd):
            if 'matrix' in nd:
                m = nd['matrix']
                return Matrix((m[0::4], m[1::4], m[2::4], m[3::4]))
            t = nd.get('translation', (0, 0, 0))
            r = nd.get('rotation', (0, 0, 0, 1))
            s = nd.get('scale', (1, 1, 1))
            return Matrix.Translation(t) @ Quaternion((r[3], r[0], r[1], r[2])).to_matrix().to_4x4() @ Matrix.Diagonal((*s, 1))

        def world(i):
            m = local(nodes[i])
            return world(parent[i]) @ m if i in parent else m
        SLOTS[path] = {nd.get('name', ''): CONV @ world(i) @ CONV.inverted() for i, nd in enumerate(nodes)}
    return SLOTS[path]


def put(me, mw, tint=None):
    m = me
    if tint:
        m = me.copy()
        for i, mat in enumerate(m.materials):
            m.materials[i] = tinted(mat, tint)
    o = link(bpy.data.objects.new('i', m))
    o.matrix_world = mw
    return o


def char(name, pose='Walking_A', frame=8, tint=None, hide=(), r=None, l=None, itemtint=None):
    """Postać w pozie. Zwraca dict: head = punkt kości głowy, hr/hl = dłonie."""
    path = CHARS[name]
    if WALK_T[0] is not None and pose == 'Walking_A':
        walking = True
    else:
        walking = False
    before, acts = set(bpy.data.objects), set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=full(path))
    new = [o for o in bpy.data.objects if o not in before]
    arm = next(o for o in new if o.type == 'ARMATURE')
    large = any(k in name for k in ('Golem', 'CombatMech', 'Large', 'Brute', 'Monstrosity'))
    rig = 'Rig_Large' if large else 'Rig_Medium'
    anim = rig + ('_MovementBasic.glb' if pose.startswith(('Walk', 'Run')) else '_General.glb')
    b2, a2 = set(bpy.data.objects), set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=full(ANIM.replace('Rig_Medium', rig) + anim))
    extra = [o for o in bpy.data.objects if o not in b2]
    act = next((a for a in bpy.data.actions if a not in a2 and a.name.split('.')[0] == pose), None)
    for o in extra:
        bpy.data.objects.remove(o)
    if act:
        arm.animation_data_create()
        arm.animation_data.action = act
        if getattr(act, 'slots', None) and len(act.slots):
            arm.animation_data.action_slot = act.slots[0]
        if walking:
            first, last = act.frame_range
            frame = int(round(first + (last - first) * WALK_T[0]))
        bpy.context.scene.frame_set(frame)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    orc = None
    if name == 'OrcRaider':
        img = bpy.data.images.load(full(path.rsplit('/', 2)[0] + '/textures/orc_texture_A.png'))
        orc = bpy.data.materials.new('orc'); orc.use_nodes = True
        tx = orc.node_tree.nodes.new('ShaderNodeTexImage'); tx.image = img
        bs = next(nd for nd in orc.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
        orc.node_tree.links.new(tx.outputs[0], bs.inputs['Base Color'])
    parts, names = [], []
    for o in new:
        if o.type != 'MESH' or o.name.startswith('Icosphere'):
            continue
        names.append(o.name)
        if any(h.lower() in o.name.lower() for h in hide):
            continue
        ev = o.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(ev, depsgraph=dg)
        me.transform(ev.matrix_world)
        if orc:
            me.materials.clear(); me.materials.append(orc)
        parts.append(me)
    if hide:
        print('SIATKI', name, names, flush=True)
    bones = {}
    for key, bn in (('hr', 'handslot.r'), ('hl', 'handslot.l'), ('head', 'head')):
        pb = arm.pose.bones.get(bn)
        if pb:
            delta = arm.matrix_world @ pb.matrix @ pb.bone.matrix_local.inverted() @ arm.matrix_world.inverted()
            bones[key] = (arm.matrix_world @ pb.head, delta, bn)
    held = []
    for key, item in (('hr', r), ('hl', l)):
        if item and key in bones:
            ip = load(path_of(*item))[0]
            slot = gltf_nodes(path).get(bones[key][2])
            if slot is None:
                print('BRAK SLOTU', name, key, flush=True)
                continue
            for me in ip:
                held.append((me, bones[key][1] @ slot))
    out = {k: v[0].copy() for k, v in bones.items()}
    for o in new:
        bpy.data.objects.remove(o)
    for a in [a for a in bpy.data.actions if a not in acts]:
        bpy.data.actions.remove(a)
    zmin = min(v.co.z for m in parts for v in m.vertices)
    low = Matrix.Translation((0, 0, -zmin))
    for me in parts:
        put(me, low, tint)
    for me, mw in held:
        put(me, low @ mw, itemtint)
    return {k: low @ v for k, v in out.items()}


# ---------- dorabiane części ----------
def front(x, z, default=0.0):
    """Gdzie zaczyna się powierzchnia modelu patrząc od przodu."""
    bpy.context.view_layer.update()
    hit = bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((x, -20, z)), Vector((0, 1, 0)))
    return hit[1].y if hit[0] else default


def eyes(z, size=0.11, gap=0.34, x=0.0, angry=True, glow=None, y=None, brow='1d1410'):
    if y is None:
        ys = [front(x + s * gap / 2, z, 9.0) for s in (-1, 1)] + [front(x, z, 9.0)]
        y = min(ys) if min(ys) < 8 else -0.2
    for s in (-1, 1):
        ex = x + s * gap / 2
        if glow:
            ball(ex, y - 0.03, z, size * 0.8, glow, emit=1.6, squash=0.7)
        else:
            ball(ex, y - 0.02, z, size, 'fbf7ee')
            ball(ex - s * size * 0.18, y - 0.02 - size * 0.82, z - size * 0.1, size * 0.48, '15100c')
        if angry:
            rod((ex + s * size * 1.15, y - size * 1.0, z + size * 1.45), (ex - s * size * 0.95, y - size * 1.05, z + size * 0.62), size * 0.27, brow)


def mouth(z, w=0.5, h=0.16, y=None, x=0.0, teeth=5):
    if y is None:
        y = front(x, z, -0.2)
    box(x, y - 0.02, z - h / 2, w, 0.05, h, '2a0d10')
    for i in range(teeth):
        tx = x - w / 2 + w / teeth * (i + 0.5)
        spike(tx, y - 0.06, z + h / 2 - 0.005, w / teeth * 0.42, -h * 0.55, 'fdf6e0') if False else cyl(tx, y - 0.06, z + h / 2 - h * 0.5, 0.004, h * 0.5, 'fdf6e0', r2=w / teeth * 0.4, seg=4)
        cyl(tx + w / teeth * 0.5, y - 0.06, z - h / 2, w / teeth * 0.36, h * 0.42, 'fdf6e0', r2=0.004, seg=4) if i < teeth - 1 else None


def legs(hip, gap=0.4, col='4a3426', rad=0.075, shoe='2b1c14', step=0.18):
    for s in (-1, 1):
        foot = (s * gap / 2 * 1.15, -s * step, 0.07)
        rod((s * gap / 2, 0, hip), foot, rad, col)
        box(foot[0], foot[1] - rad * 0.9, 0, rad * 2.6, rad * 4.2, rad * 1.7, shoe)


def arms(z, half, col='4a3426', rad=0.065, reach=0.34, drop=0.32, hand=None, up=False):
    ends = []
    for s in (-1, 1):
        end = (s * (half + reach), -0.18, z + (drop if up and s > 0 else -drop))
        rod((s * half * 0.9, 0, z), end, rad, col)
        ball(end[0], end[1], end[2], rad * 1.8, hand or col)
        ends.append(end)
    return ends


def mdl(pack, name, z=0.0, **k):
    return M(pack, name, 0.0, 0.0, z, **k)


# ---------- figura i szereg ----------
def newobjs(before):
    bpy.context.view_layer.update()
    return [o for o in bpy.context.scene.objects if o not in before]


def extent(objs):
    pts = [o.matrix_world @ v.co for o in objs if o.type == 'MESH' for v in o.data.vertices]
    return [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]


