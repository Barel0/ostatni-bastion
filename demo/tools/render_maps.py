# Grafiki map frakcji wrogów: przeszkody (o_*) i ozdoby nowych map (d_<mapa>_<nr>). Modele KayKit (CC0) i proste bryły,
# w tej samej scenie i kamerze co sprite'y gry. Zaakceptowane szkice z 2026-11-29.
# Użycie: blender --background --factory-startup --python render_maps.py -- <katalog z modelami> <katalog wyjściowy> <katalog ze skryptami makiet>
# potem:  python pack_maps.py <katalog wyjściowy> ../assets-maps.js
import os, sys, math, json
_here = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('--python') + 1]))
_head = open(os.path.join(_here, 'render_sprites.py'), encoding='utf-8').read().split('# ---------- wieże i zamki')[0]
exec(_head)
exec(compile(open(os.path.join(_here, 'art', 'ksztalty.py'), encoding='utf-8').read(), 'ksztalty.py', 'exec'))

OBST_W, OBST_H = 1.84, 1.95      # jednostki Blendera: przeszkoda mieści się w jednym polu i jest niższa niż wieże


def reset(turn=0.0):
    clear_meshes()
    for o in [o for o in bpy.context.scene.objects if o.type == 'LIGHT' and o.data.type != 'SUN']:
        bpy.data.objects.remove(o)
    G[0] = math.radians(turn)


def points():
    bpy.context.view_layer.update()
    return [o.matrix_world @ v.co for o in bpy.context.scene.objects if o.type == 'MESH' for v in o.data.vertices]


def shrink(f):
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            o.matrix_world = Matrix.Scale(f, 4) @ o.matrix_world
        elif o.type == 'LIGHT' and o.data.type != 'SUN':
            o.location *= f
            o.data.energy *= f * f
    bpy.context.view_layer.update()


def balloon(col, x, y, z, k=0.5):
    rod((x * 0.35, y * 0.35, 0.02), (x, y, z), 0.012, 'e8e2d0')
    M('m4', 'balloon_' + col, x, y, z - 0.05, 0, h=k)


def pool(x, y, r, col, rim):
    cyl(x, y, 0.012, r * 1.12, 0.012, rim, seg=18)
    cyl(x, y, 0.024, r, 0.012, col, seg=18, emit=0.35)


def server(x=0.0, y=0.0, h=1.35, led='39d5e8'):
    box(x, y, h / 2, 0.62, 0.5, h, '262d3a')
    box(x, y - 0.255, h / 2, 0.50, 0.02, h - 0.14, '141a24')
    for i in range(6):
        z = 0.2 + i * (h - 0.36) / 5
        box(x - 0.05, y - 0.272, z, 0.34, 0.012, 0.05, '39445a')
        ball(x + 0.17, y - 0.28, z, 0.03, led if i % 3 else '7dff6a', emit=1.8)
    box(x, y, h + 0.03, 0.68, 0.56, 0.06, '3a4456')


# ---------------------------------------------------------------- przeszkody
def o_runes():          # Klan cienia
    M('for', 'Rock_5_A_Color1', -0.12, 0.08, 0, 10, w=1.25)
    M('for', 'Rock_1_C_Color1', 0.70, -0.34, 0, -24, w=0.52)
    M('for', 'Rock_1_A_Color2', -0.80, -0.36, 0, 40, w=0.38)
    crystal(0.26, -0.47, 0.02, 0.10, 0.34, '7be0ff', emit=1.4, lean=0.18)
    crystal(-0.46, -0.50, 0.02, 0.07, 0.22, '7be0ff', emit=1.2, lean=-0.24)


def o_grave():          # Dzieci Nocy i Nawiedzone rzeczy
    M('hal', 'floor_dirt_grave', 0.08, -0.10, 0.0, 6, w=1.30)
    M('hal', 'grave_B', -0.12, 0.26, 0, -12, h=1.15, tilt=0.10)
    M('hal', 'gravemarker_A', 0.62, -0.18, 0, 26, h=0.62, tilt=-0.08)
    M('hal', 'candle', -0.62, -0.34, 0, 0, h=0.17)
    flame(-0.62, -0.34, 0.17, 0.28)


def o_pumpkins():       # Dyniogłowi
    M('hal', 'haybale', 0.30, 0.36, 0, 24, w=0.78)
    M('hal', 'scarecrow', -0.26, 0.18, 0, -8, h=1.78)
    M('hal', 'pumpkin_orange', 0.44, -0.34, 0, 12, w=0.62)
    M('hal', 'pumpkin_orange_small', -0.42, -0.46, 0, 40, w=0.36)
    M('hal', 'pumpkin_yellow_small', 0.02, -0.56, 0, -24, w=0.30)


def o_cauldron():       # Sabat czarownic
    h = M('m5', 'Cauldron', 0, 0, 0.16, 0, w=1.15)
    for a in range(7):
        an = a / 7.0 * 2 * math.pi
        lbarrel((math.cos(an) * 0.52, math.sin(an) * 0.52, 0.07), (math.cos(an + 2), math.sin(an + 2), 0), 0.055, 0.5, col='5a4330', band='5a4330', lid='6b5038')
    flame(0.0, 0.0, 0.05, 0.6, outer='8dff5a', inner='d9ff9a')
    cyl(0, 0, 0.16 + h * 0.84, 0.44, 0.05, '8dff6a', seg=20, emit=1.3)
    ball(-0.15, 0.02, 0.16 + h * 0.92, 0.09, 'baff7a', emit=0.9)
    M('hal', 'skull', 0.66, -0.40, 0, -28, w=0.26)


def o_snowman():        # Zimowa zemsta
    M('hol', 'snowman_A', -0.28, 0.10, 0, 16, h=1.55)
    M('hol', 'snowball_pile', 0.56, -0.24, 0, 0, w=0.75)
    M('hol', 'snowball', -0.72, -0.44, 0, 0, w=0.30)
    ball(0.30, 0.42, 0.0, 0.52, 'eef6ff', squash=0.45)


def o_lander():         # Kosmici
    cyl(0.05, 0.0, 0.005, 0.92, 0.01, '3a332c', seg=22)
    M('spa', 'lander_A', 0.02, 0.05, 0.10, 24, w=1.45, tilt=0.30)
    M('spa', 'rocks_A', -0.72, -0.40, 0, 20, w=0.5)
    flame(0.52, 0.38, 0.12, 0.34)


def _cargo(model, tint, lamp):
    M('spa', model, -0.14, 0.12, 0, 16, w=1.25, tint=tint)
    M('spa', 'solarpanel', 0.58, -0.30, 0, -18, w=0.62)
    M('spa', 'lights', -0.68, -0.38, 0, 24, h=0.85)
    ball(-0.68, -0.38, 0.92, 0.045, lamp, emit=1.6)


def o_cargo():          # Ekranogłowi
    _cargo('cargo_A_stacked', None, 'ff5a4a')


def o_cargo_y():        # Bunt Maszyn
    _cargo('cargo_B_stacked', 'ffc933', 'ffd23f')


def o_barricade():      # Meblowy bunt
    M('fur', 'cabinet_medium_decorated', -0.22, 0.16, 0, 16, h=1.45, tilt=0.14)
    M('fur', 'chair_B_wood', 0.52, -0.22, 0, 118, w=0.58, tilt=0.5)
    M('fur', 'lamp_standing', 0.80, 0.30, 0, -20, h=1.1, tilt=-0.18)
    M('blk', 'books_A', -0.52, -0.48, 0, 30, w=0.38)


def o_sword():          # Święta krucjata
    hr = M('for', 'Rock_5_B_Color1', 0, 0, 0, 4, w=1.15)
    cyl(0.02, -0.04, hr * 0.96, 0.17, 0.035, 'ffd23f', seg=18, emit=1.3)
    M('wpn', 'sword_B', 0.02, -0.04, hr * 0.60, 22, h=1.45, tilt=0.07)
    M('for', 'Rock_1_B_Color1', 0.72, -0.34, 0, -20, w=0.4)
    M('for', 'Rock_1_A_Color1', -0.70, -0.40, 0, 32, w=0.34)


def o_stump():          # Gniew lasu (uwaga: „trunk” w paczce lochów to kufer, nie pień)
    M('m4', 'log_A', 0.0, 0.05, 0.0, 18, h=0.82, sx=1.75)
    for ang, ln in ((200, 0.74), (255, 0.66), (320, 0.78), (20, 0.62), (140, 0.66)):
        a = math.radians(ang)
        rod((math.cos(a) * 0.25, 0.05 + math.sin(a) * 0.25, 0.16), (math.cos(a) * ln, 0.05 + math.sin(a) * ln, 0.02), 0.13, '7a4632', r2=0.035)
    M('m5', 'Mushroom', -0.62, -0.42, 0, 10, h=0.50)
    M('m5', 'Mushroom', -0.80, -0.16, 0, -24, h=0.32)
    M('for', 'Grass_2_A_Color1', 0.70, -0.30, 0, 0, w=0.36)


def o_logs():           # Dzika Horda
    M('res', 'Wood_Log_Stack', 0.0, 0.02, 0.0, -24, w=1.62)
    M('m5', 'Mushroom', -0.66, -0.46, 0, 10, h=0.44)
    M('for', 'Bush_1_A_Color1', 0.74, 0.34, 0, 0, w=0.40)


def o_podium():         # Cyrk Potworów
    h = M('m4', 'circus_podium', 0.0, 0.05, 0, 0, w=1.35)
    M('m4', 'clown_ball', 0.0, 0.05, h - 0.02, 0, w=0.78)
    M('m4', 'juggling_pin_red', -0.72, -0.40, 0, 20, h=0.62)
    M('m4', 'juggling_pin_blue', 0.70, -0.36, 0, -24, h=0.62)


def o_crates():         # Wściekła kuchnia (bez zmniejszania, jak na szkicu)
    M('rst', 'crate_ham', -0.25, 0.15, 0, 12, w=0.95)
    M('rst', 'crate_buns', 0.55, -0.2, 0, -18, w=0.8)
    M('rst', 'crate_dough', -0.18, 0.1, 0.62, 28, w=0.8)
    M('rst', 'pan_006', 0.5, 0.45, 0, 120, w=0.5)


OBSTACLES = (o_runes, o_grave, o_pumpkins, o_cauldron, o_snowman, o_lander, o_cargo, o_cargo_y, o_barricade, o_sword, o_stump, o_logs, o_podium)

# ---------------------------------------------------------------- ozdoby nowych map: po 5, kolejność = kolejność miejsc w grze
D = {
    'pum_tree': lambda: M('hal', 'tree_dead_large', 0, 0, 0, 10, h=1.9),
    'pum_tree2': lambda: M('hal', 'tree_pine_orange_large', 0, 0, 0, -16, h=1.8),
    'pum_hay': lambda: (M('hal', 'haybale', 0, 0.05, 0, 18, w=0.8), M('hal', 'pumpkin_orange_small', 0.5, -0.3, 0, 30, w=0.3)),
    'pum_pump': lambda: (M('hal', 'pumpkin_orange', -0.15, 0, 0, 0, w=0.5), M('hal', 'pumpkin_yellow_small', 0.35, -0.2, 0, 40, w=0.28)),
    'kit_oven': lambda: M('rst', 'oven', 0, 0, 0, 14, h=1.15),
    'kit_fridge': lambda: M('rst', 'fridge_A', 0, 0, 0, -12, h=1.5),
    'kit_crates': lambda: (M('rst', 'crate_tomatoes', -0.1, 0.05, 0, 10, w=0.78), M('rst', 'crate_cheese', 0.05, -0.02, 0.5, -14, w=0.7)),
    'kit_pile': lambda: M('res', 'Containers_Pile_Medium', 0, 0, 0, 12, w=1.1),
    'kit_fish': lambda: M('res', 'Food_Barrel_Fish', 0, 0, 0, -20, w=0.75),
    'wld_tree1': lambda: M('for', 'Tree_1_C_Color1', 0, 0, 0, 8, h=2.1),
    'wld_tree2': lambda: M('for', 'Tree_2_B_Color1', 0, 0, 0, -20, h=1.9),
    'wld_tree4': lambda: M('for', 'Tree_1_B_Color1', 0, 0, 0, 16, h=1.95),
    'wld_mush': lambda: (M('m5', 'Mushroom', -0.1, 0, 0, 6, h=0.75), M('for', 'Bush_1_A_Color1', 0.5, -0.25, 0, 30, w=0.5)),
    'wld_bush': lambda: M('for', 'Bush_1_A_Color1', 0, 0, 0, 0, w=0.9),
    'scr_server': lambda: (server(-0.3, 0.05, 1.4), server(0.42, 0.12, 1.1, 'ff5ad8')),
    'scr_arcade': lambda: M('mx1', 'arcademachine_A', 0, 0, 0, 12, h=1.45),
    'scr_monitor': lambda: (box(0, 0.05, 0.2, 0.8, 0.55, 0.4, '3a4456'), M('fur', 'monitor', 0, 0.0, 0.4, 196, w=0.78)),
    'scr_antenna': lambda: (M('spa', 'lights', 0, 0, 0, 20, h=1.5), ball(0, 0, 1.58, 0.07, 'ff5a4a', emit=1.8)),
    'fur_armchair': lambda: M('fur', 'armchair_pillows', 0, 0, 0, 18, w=1.05),
    'fur_couch': lambda: M('fur', 'couch_pillows', 0, 0, 0, -14, w=1.5),
    'fur_lamp': lambda: M('fur', 'lamp_standing', 0, 0, 0, 0, h=1.6),
    'fur_cabinet': lambda: M('fur', 'cabinet_medium_decorated', 0, 0, 0, 16, h=1.25),
    'fur_bed': lambda: M('fur', 'bed_single_A', 0, 0, 0, 26, w=1.35),
    'hau_coffin': lambda: M('hal', 'coffin_decorated', 0, 0, 0, 24, w=1.15),
    'hau_crypt': lambda: M('hal', 'crypt', 0, 0, 0, 10, h=1.55),
    'hau_tree': lambda: M('hal', 'tree_dead_medium', 0, 0, 0, -14, h=1.8),
    'hau_post': lambda: (M('hal', 'post_lantern', 0, 0, 0, 12, h=1.4), light(0, -0.2, 1.0, 'ffb347', 12)),
    'hau_bench': lambda: M('hal', 'bench_decorated', 0, 0, 0, -22, w=1.1),
    'cov_tree': lambda: M('hal', 'tree_dead_large_decorated', 0, 0, 0, 8, h=1.9),
    'cov_pool': lambda: (pool(0, 0, 0.6, '6dff8a', '24402c'), M('for', 'Grass_2_A_Color1', -0.55, 0.2, 0, 0, w=0.42), M('for', 'Grass_2_A_Color1', 0.5, -0.3, 0, 60, w=0.36)),
    'cov_shrine': lambda: M('hal', 'shrine_candles', 0, 0, 0, 14, h=1.15),
    'cov_mush': lambda: (M('m5', 'Mushroom', -0.15, 0.05, 0, 6, h=0.75), M('m5', 'Mushroom', 0.35, -0.25, 0, -30, h=0.42)),
    'cov_skull': lambda: M('hal', 'post_skull', 0, 0, 0, -10, h=1.35),
    'cru_church': lambda: M('hex', 'building_church_yellow', 0, 0, 0, 16, h=1.7),
    'cru_flag': lambda: M('hex', 'flag_yellow', 0, 0, 0, -10, h=1.4),
    'cru_pillar': lambda: M('dun', 'pillar_decorated', 0, 0, 0, 0, h=1.45),
    'cru_font': lambda: M('m6', 'Cleric_Font', 0, 0, 0, 0, h=0.95),
    'cru_tree': lambda: M('hex', 'tree_single_A', 0, 0, 0, 20, h=1.35),
    'cir_tent': lambda: M('hex', 'building_tent_red', 0, 0, 0, 14, w=1.3),
    'cir_tent2': lambda: M('hex', 'building_tent_yellow', 0, 0, 0, -18, w=1.15),
    'cir_balloons': lambda: (balloon('red', -0.35, 0.05, 1.1), balloon('yellow', 0.32, -0.05, 1.25), balloon('blue', 0.02, 0.2, 1.55)),
    'cir_hoop': lambda: M('m4', 'circus_hoop', 0, 0, 0, 12, h=1.3),
    'cir_ball': lambda: (M('m4', 'clown_ball', -0.2, 0, 0, 0, w=0.6), M('m4', 'juggling_pin_red', 0.35, -0.15, 0, 20, h=0.65), M('m4', 'juggling_pin_blue', 0.52, 0.12, 0, -30, h=0.6)),
}
MAPS = {
    'pumpkin': ['pum_tree2', 'pum_hay', 'pum_tree', 'pum_pump', 'pum_tree2'],
    'kitchen': ['kit_fridge', 'kit_fish', 'kit_oven', 'kit_crates', 'kit_pile'],
    'wildwood': ['wld_tree1', 'wld_bush', 'wld_tree4', 'wld_mush', 'wld_tree2'],
    'screens': ['scr_server', 'scr_arcade', 'scr_antenna', 'scr_monitor', 'scr_server'],
    'furniture': ['fur_couch', 'fur_lamp', 'fur_cabinet', 'fur_armchair', 'fur_bed'],
    'haunted': ['hau_crypt', 'hau_post', 'hau_coffin', 'hau_tree', 'hau_bench'],
    'coven': ['cov_tree', 'cov_pool', 'cov_mush', 'cov_shrine', 'cov_skull'],
    'crusade': ['cru_church', 'cru_flag', 'cru_pillar', 'cru_tree', 'cru_font'],
    'circus': ['cir_tent', 'cir_balloons', 'cir_tent2', 'cir_hoop', 'cir_ball'],
}

fresh()
for build in OBSTACLES:
    reset(-20)
    build()
    pts = points()
    xs, zs = [p.x for p in pts], [p.z for p in pts]
    shrink(min(1.0, OBST_W / (max(xs) - min(xs)), OBST_H / max(zs)))
    shoot(build.__name__)
    print('PRZESZKODA', build.__name__, flush=True)
reset(-20)
o_crates()
shoot('o_crates')
for theme, names in MAPS.items():
    for i, name in enumerate(names):
        reset(-20)
        D[name]()
        shoot('d_%s_%d' % (theme, i))
    print('MAPA', theme, flush=True)
json.dump(INDEX, open(os.path.join(OUT_DIR, 'index.json'), 'w'))
print('GOTOWE', len(INDEX), flush=True)
