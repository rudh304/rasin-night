"""بناء رَصين في Blender من reference/rasin/building.json وsecurity.json.

أمر واحد يعيد البناء ويُخرج الصور:
  blender -b --factory-startup -P tools/blender/build.py -- --shots all
خيارات: --shots a_p,b_l,...  --samples 96  --scale 0.5 (نصف الدقة للمراجعة)
        --out preview  --save (يحفظ tools/blender/out/rasin.blend)

الإحداثيات (common.S/B): X شرقًا، Y شمالًا، الأصل مركز الموقع 80×60.
المبنى: X ‎-20..20، Y ‎-14 (الواجهة الجنوبية) .. 16. الساحة: Y ‎-14..-30. السور الجنوبي Y=-30.
"""
import json
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import characters  # noqa: E402
from common import (CACHE, CEIL, FLOOR, GEN, MAT, ROOT, B, Geo, S, aim, coll, emit, glass,  # noqa: E402
                    image_mat, img_plane, kelvin, light, mesh_fence, pbr)

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default=None):
    if name in argv:
        i = argv.index(name)
        return argv[i + 1] if i + 1 < len(argv) and not argv[i + 1].startswith('--') else True
    return default


BUILDING = json.load(open(os.path.join(ROOT, 'reference/rasin/building.json'), encoding='utf-8'))
SECURITY = json.load(open(os.path.join(ROOT, 'reference/rasin/security.json'), encoding='utf-8'))
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ───────────────────────── الخامات ─────────────────────────
WARM = kelvin(3400)
NEUTRAL = kelvin(4000)


def materials():
    pbr('stone', 'marble_01', tile=2.6, tint=(1.0, 0.95, 0.88), value=1.12, sat=0.8, rough_mul=0.9, normal=0.5)
    pbr('stone_int', 'marble_01', tile=1.8, tint=(0.94, 0.94, 0.93), value=1.2, sat=0.2, rough_mul=0.6, normal=0.4)
    pbr('stone_dark', 'marble_01', tile=2.0, tint=(0.40, 0.38, 0.36), value=0.75, sat=0.4, rough_mul=0.7)
    pbr('paver', 'large_floor_tiles_02', tile=2.4, tint=(0.95, 0.91, 0.85), value=1.1, sat=0.6,
        rough_mul=0.45, rough_add=0.05, normal=0.5)
    pbr('sidewalk', 'large_floor_tiles_02', tile=1.6, tint=(0.8, 0.78, 0.75), rough_mul=0.8, normal=0.4)
    pbr('asphalt', 'asphalt_02', tile=5, value=0.8, rough_mul=0.9)
    pbr('sand', 'gravelly_sand', tile=3, tint=(1.0, 0.88, 0.72), value=0.9)
    pbr('earth', 'gravelly_sand', tile=4, tint=(0.7, 0.6, 0.5), value=0.6)
    pbr('terrazzo', 'terrazzo_tiles', tile=1.6, tint=(0.95, 0.95, 0.94), value=2.3, sat=0.12,
        rough_mul=0.25, rough_add=0.03, normal=0.25, coat=0.4)
    pbr('walnut', 'walnut_veneer', tile=1.6, value=0.62, sat=0.85, rough_mul=0.7, rot=math.pi / 2)
    pbr('plaster', 'white_plaster_02', tile=2.0, tint=(0.95, 0.95, 0.94), value=1.1, sat=0.3, normal=0.3)
    pbr('steel', None, base=(0.62, 0.62, 0.63), metal=1.0, rough=0.25)
    pbr('bronze', None, base=(0.13, 0.10, 0.075), metal=1.0, rough=0.35)
    pbr('black', None, base=(0.018, 0.018, 0.02), rough=0.45)
    pbr('rubber', None, base=(0.012, 0.012, 0.012), rough=0.85)
    pbr('paint', None, base=(0.55, 0.57, 0.58), rough=0.4)
    pbr('paint_dk', None, base=(0.08, 0.085, 0.09), rough=0.5)
    pbr('tray', None, base=(0.10, 0.11, 0.12), rough=0.55)
    pbr('line', None, base=(0.75, 0.74, 0.7), rough=0.7)
    pbr('line_red', None, base=(0.55, 0.06, 0.05), rough=0.7)
    pbr('leather', None, base=(0.11, 0.075, 0.05), rough=0.45)
    pbr('mat', None, base=(0.03, 0.03, 0.032), rough=0.95)
    glass('glass', tint=(0.42, 0.48, 0.5), alpha=0.62)
    glass('glass_film', tint=(0.06, 0.08, 0.10), alpha=0.97, rough=0.02)
    glass('glass_int', tint=(0.82, 0.88, 0.88), alpha=0.25)
    glass('phone_glass', tint=(1, 1, 1), alpha=0.0, rough=0.015)
    pbr('phone_frame', None, base=(0.78, 0.76, 0.74), metal=1.0, rough=0.1)
    pbr('smoke', None, base=(0.85, 0.85, 0.84), rough=0.5)
    mesh_fence('fence', color=(0.22, 0.24, 0.24))
    emit('led', WARM, 14.0)
    emit('led_soft', WARM, 4.0)
    emit('led_ring', kelvin(3000), 8.0)
    emit('led_cool', NEUTRAL, 16.0)
    emit('name_glow', kelvin(2600), 16.0, base=(0.6, 0.5, 0.35))
    emit('red_led', (1, 0.05, 0.03), 6.0)
    emit('green_led', (0.1, 1, 0.3), 5.0)
    emit('blue_led', (0.2, 0.5, 1.0), 4.0)
    emit('booth_screen', (0.4, 0.6, 0.8), 1.5)
    for k, (col, s) in {'win_warm': (WARM, 2.2), 'win_soft': (kelvin(3300), 0.9),
                        'win_dark': ((0.35, 0.42, 0.55), 0.3), 'win_soc': ((0.25, 0.45, 0.9), 0.5)}.items():
        _window_card(k, col, s)
    image_mat('phone_screen', os.path.join(GEN, 'phone_lock.png'), strength=4.0, rough=0.08)
    image_mat('reception_screen', os.path.join(GEN, 'reception_screen.png'), strength=1.4, rough=0.1)
    image_mat('xray_screen', os.path.join(GEN, 'xray_screen.png'), strength=1.2, rough=0.1)
    image_mat('control_wall', os.path.join(GEN, 'control_wall.png'), strength=1.6, rough=0.1)
    image_mat('sign_lobby', os.path.join(GEN, 'sign_lobby.png'), strength=0.5, rough=0.5)
    image_mat('sign_door', os.path.join(GEN, 'sign_door.png'), strength=0.5, rough=0.4)
    image_mat('art_moon', os.path.join(GEN, 'art_moon.png'), strength=0.0, rough=0.6, emissive=False)
    image_mat('art_thread', os.path.join(GEN, 'art_thread.png'), strength=0.0, rough=0.6, emissive=False)
    image_mat('sign_reception', os.path.join(GEN, 'sign_reception.png'), strength=0.6, rough=0.4)
    characters.materials()


def _window_card(name, color, strength):
    """داخل نافذة بعيدة: ضوء سقف أقوى من الأسفل (تدرج على ارتفاع الطابق)."""
    from common import _new
    m, nt, bsdf = _new(name)
    N, L = nt.nodes, nt.links
    bsdf.inputs['Base Color'].default_value = (0.02, 0.02, 0.02, 1)
    geo = N.new('ShaderNodeNewGeometry')
    sep = N.new('ShaderNodeSeparateXYZ')
    L.new(geo.outputs['Position'], sep.inputs[0])
    md = N.new('ShaderNodeMath'); md.operation = 'MODULO'; md.inputs[1].default_value = 4.0
    L.new(sep.outputs[2], md.inputs[0])
    ramp = N.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.elements[0].position = 0.15; cr.elements[0].color = (0.25, 0.25, 0.25, 1)
    cr.elements[1].position = 0.9; cr.elements[1].color = (1, 1, 1, 1)
    dv = N.new('ShaderNodeMath'); dv.operation = 'DIVIDE'; dv.inputs[1].default_value = 4.0
    L.new(md.outputs[0], dv.inputs[0]); L.new(dv.outputs[0], ramp.inputs[0])
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1
    L.new(ramp.outputs[0], mix.inputs[6]); mix.inputs[7].default_value = (*color, 1)
    L.new(mix.outputs[2], bsdf.inputs['Emission Color'])
    bsdf.inputs['Emission Strength'].default_value = strength


# ───────────────────────── السماء ─────────────────────────
def world():
    w = bpy.data.worlds.new('ليل رصين')
    scene.world = w
    try:
        w.use_nodes = True
    except AttributeError:
        pass
    nt = w.node_tree
    N, L = nt.nodes, nt.links
    for n in list(N):
        if n.type != 'OUTPUT_WORLD':
            N.remove(n)
    env = N.new('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(os.path.join(CACHE, 'hdri', 'kloppenheim_02_puresky.hdr'))
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value = (0, 0, math.radians(140))
    L.new(tc.outputs['Generated'], mp.inputs[0]); L.new(mp.outputs[0], env.inputs[0])
    # تلوين أزرق عميق: السماء الظاهرة أفتح من إضاءتها (ليل جميل لا دامس)
    tint = N.new('ShaderNodeMix'); tint.data_type = 'RGBA'; tint.blend_type = 'MULTIPLY'
    tint.inputs['Factor'].default_value = 1.0
    L.new(env.outputs[0], tint.inputs[6]); tint.inputs[7].default_value = (0.55, 0.75, 1.6, 1)
    # تدرج أفقي خفيف: أفق أفتح (ضوء المدينة البعيد)
    grad_tc = N.new('ShaderNodeTexCoord'); grad_sep = N.new('ShaderNodeSeparateXYZ')
    L.new(grad_tc.outputs['Generated'], grad_sep.inputs[0])
    ramp = N.new('ShaderNodeValToRGB'); cr = ramp.color_ramp
    cr.elements[0].position = 0.5; cr.elements[0].color = (0.035, 0.05, 0.11, 1)
    cr.elements[1].position = 0.62; cr.elements[1].color = (0.006, 0.012, 0.04, 1)
    L.new(grad_sep.outputs[2], ramp.inputs[0])
    add = N.new('ShaderNodeMix'); add.data_type = 'RGBA'; add.blend_type = 'ADD'
    add.inputs['Factor'].default_value = 1.0
    L.new(tint.outputs[2], add.inputs[6]); L.new(ramp.outputs[0], add.inputs[7])
    bg_cam = N.new('ShaderNodeBackground'); bg_cam.inputs[1].default_value = float(arg('--sky', 1.0))
    bg_lit = N.new('ShaderNodeBackground'); bg_lit.inputs[1].default_value = float(arg('--skylight', 0.6))
    L.new(add.outputs[2], bg_cam.inputs[0]); L.new(add.outputs[2], bg_lit.inputs[0])
    lp = N.new('ShaderNodeLightPath')
    mx = N.new('ShaderNodeMixShader')
    L.new(lp.outputs['Is Camera Ray'], mx.inputs[0])
    L.new(bg_lit.outputs[0], mx.inputs[1]); L.new(bg_cam.outputs[0], mx.inputs[2])
    L.new(mx.outputs[0], N['World Output'].inputs[0])
    # قمر خافت بارد يعطي ظلالًا ناعمة جدًا
    moon = light('القمر', 'SUN', (0, 0, 50), 0.06, color=(0.62, 0.72, 1.0),
                 rot=(math.radians(50), 0, math.radians(200)))
    moon.data.angle = math.radians(1.5)


# ───────────────────────── الموقع ─────────────────────────
def site(g):
    c = 'site'
    g.box(c, 'earth', -90, -75, -0.4, 90, 70, -0.06, bev=0)
    # داخل السور: رمل وحصى، ممرات الدورية والساحة بلاط
    g.box(c, 'sand', -40, -30, -0.06, 40, 30, -0.02, bev=0)
    g.box(c, 'paver', -20, -30, -0.03, 20, -14, 0.0, bev=0)       # ساحة المدخل S-04
    # ممر الدورية حول المبنى (patrol في security.json) بعرض 2 م
    px = [S(17, 11), S(63, 11), S(63, 47), S(17, 47)]
    (x0, y1), (x1, _), (_, y0), _ = px
    for a, b_ in ((x0 - 1, x0 + 1), (x1 - 1, x1 + 1)):
        g.box(c, 'paver', a, -14, -0.025, b_, y1 + 1, -0.005, bev=0)
    g.box(c, 'paver', x0 - 1, y1 - 1, -0.025, x1 + 1, y1 + 1, -0.005, bev=0)
    # الرصيف والشارع ومواقف الزوار خارج السور
    g.box(c, 'sidewalk', -90, -32, -0.03, 90, -30, 0.12, bev=0.01)
    g.box(c, 'stone_dark', -90, -32.2, -0.03, 90, -32.0, 0.12, bev=0.02)   # حافة الرصيف
    g.box(c, 'asphalt', -90, -46, -0.06, 90, -39.0, -0.02, bev=0)
    g.box(c, 'sidewalk', -90, -39.0, -0.05, 90, -32.2, 0.0, bev=0)
    g.box(c, 'stone_dark', -90, -39.2, -0.05, 90, -39.0, 0.12, bev=0.02)
    for i in range(-8, 9):  # خط الوسط المتقطع
        g.box(c, 'line', i * 10 - 2, -42.6, -0.021, i * 10 + 2, -42.45, -0.015, bev=0)
    px0, py0 = S(6, 62); px1, py1 = S(36, 69)
    g.box(c, 'asphalt', px0, py1, -0.02, px1, py0 - 0.2, 0.005, bev=0)
    for k in range(13):
        x = px0 + k * 2.5
        g.box(c, 'line', x - 0.06, py1 + 0.5, 0.004, x + 0.06, py0 - 0.6, 0.008, bev=0)
    g.box(c, 'sidewalk', -90, -48, -0.03, 90, -46, 0.12, bev=0.01)
    # مواقف الموظفين شمالًا وطريق المركبات وساحة الخدمة
    for e in BUILDING['site']['elements']:
        x, y, w, h = e.get('r', (0, 0, 0, 0))
        (ax, ay), (bx, by) = S(x, y), S(x + w, y + h)
        if e['k'] in ('parkin', 'drive', 'yard'):
            g.box(c, 'asphalt', ax, by, -0.03, bx, ay, -0.008, bev=0)
        if e['k'] == 'parkin':
            for k in range(int(w / 2.5) + 1):
                g.box(c, 'line', ax + k * 2.5 - 0.06, by + 0.3, -0.008, ax + k * 2.5 + 0.06, by + 5.0, -0.004, bev=0)
        if e['k'] == 'gen':
            g.box(c, 'paint', ax + 1, by + 1.5, 0, bx - 1, ay - 1.5, 2.2, bev=0.04)
            g.box(c, 'paint_dk', ax + 0.6, by + 1, -0.01, bx - 0.6, ay - 1, 0.25, bev=0.02)
        if e['k'] == 'assembly':  # إطار مرسوم متقطع بالأحمر
            for t in range(0, int(w), 1):
                g.box(c, 'line_red', ax + t, by, -0.018, ax + t + 0.55, by + 0.12, -0.012, bev=0)
                g.box(c, 'line_red', ax + t, ay - 0.12, -0.018, ax + t + 0.55, ay, -0.012, bev=0)
            for t in range(0, int(h), 1):
                g.box(c, 'line_red', ax, by + t, -0.018, ax + 0.12, by + t + 0.55, -0.012, bev=0)
                g.box(c, 'line_red', bx - 0.12, by + t, -0.018, bx, by + t + 0.55, -0.012, bev=0)
            g.cyl(c, 'paint_dk', ax + 0.6, ay - 0.6, 0, 2.4, 0.04, seg=12)
            g.box(c, 'line_red', ax + 0.3, ay - 0.65, 1.9, ax + 0.9, ay - 0.6, 2.4, bev=0.01)
        if e['k'] == 'green':  # أحواض منخفضة بحافة حجرية
            g.box(c, 'stone_dark', ax, by, -0.02, bx, by + 0.25, 0.25, bev=0.02)
            g.box(c, 'stone_dark', ax, ay - 0.25, -0.02, bx, ay, 0.25, bev=0.02)
            g.box(c, 'stone_dark', bx - 0.25, by, -0.02, bx, ay, 0.25, bev=0.02)
    # صف الحواجز الثابتة (Bollards) بفاصل 1.5 م عبر الساحة، Y = 52 على الموقع
    (bx0, by_), (bx1, _) = S(*BUILDING['site']['bollards'][0]), S(*BUILDING['site']['bollards'][1])
    n = int(round((bx1 - bx0) / 1.5))
    for k in range(n + 1):
        x = bx0 + k * (bx1 - bx0) / n
        g.cyl(c, 'steel', x, by_, 0, 0.95, 0.105, seg=32, bev=0.02)
        g.cyl(c, 'bronze', x, by_, 0.95, 1.0, 0.105, r2=0.09, seg=32)
        g.cyl(c, 'led', x, by_, 0.86, 0.885, 0.107, seg=32, cap=False)
    # أعمدة الإنارة كل 14 م داخل السور
    poles = []
    for side in ('S', 'N', 'W', 'E'):
        L_ = 80 if side in 'SN' else 60
        for k in range(int(L_ // 14) + 1):
            t = 3 + k * 14
            if t > L_ - 2:
                continue
            if side == 'S':
                p = (t - 40, -29.0)
            elif side == 'N':
                p = (t - 40, 29.0)
            elif side == 'W':
                p = (-39.0, t - 30)
            else:
                p = (39.0, t - 30)
            if side == 'S' and abs(p[0] - 3) < 3:
                continue
            if side == 'E' and 20 < p[1] < 28:
                continue
            poles.append((p, side))
    for (x, y), side in poles:
        g.cyl(c, 'stone_dark', x, y, 0, 0.35, 0.22, seg=20, bev=0.02)
        g.cyl(c, 'paint_dk', x, y, 0.35, 6.0, 0.075, r2=0.06, seg=20)
        dx, dy = {'S': (0, 1), 'N': (0, -1), 'W': (1, 0), 'E': (-1, 0)}[side]
        hx, hy = x + dx * 0.55, y + dy * 0.55
        g.obox(c, 'paint_dk', (x + dx * 0.3, y + dy * 0.3, 5.95), (0.6 if dx else 0.06, 0.6 if dy else 0.06, 0.05))
        g.obox(c, 'paint_dk', (hx, hy, 5.95), (0.62, 0.62, 0.07), bev=0.02)
        g.box(c, 'led_cool', hx - 0.24, hy - 0.24, 5.905, hx + 0.24, hy + 0.24, 5.915, bev=0)
        L = light(f'عمود_{x:.0f}_{y:.0f}', 'SPOT', (hx, hy, 5.88), float(arg('--pole', 900)),
                  color=kelvin(3800), size=0.4, spot=math.radians(140), blend=0.6)
        L.rotation_euler = (0, 0, 0)
    fence(g)
    gate_and_booths(g)
    return poles


def fence(g):
    """سور شبكي مضاد للتسلق 2.4 م، أعمدة كل 2.5 م، بفتحتي البوابتين."""
    c = 'site'
    H = 2.4
    gate1 = (1.0, 5.0)        # البوابة (1): (43,60) عرض 4
    gate2 = (21.0, 27.0)      # البوابة (2): (80,6) عرض 6

    def run(a, b, fixed, horiz, gap):
        segs = [(a, b)] if not gap else [(a, gap[0]), (gap[1], b)]
        for s0, s1 in segs:
            n = max(1, int(round((s1 - s0) / 2.5)))
            for k in range(n + 1):
                t = s0 + (s1 - s0) * k / n
                x, y = (t, fixed) if horiz else (fixed, t)
                g.box(c, 'paint_dk', x - 0.04, y - 0.04, 0, x + 0.04, y + 0.04, H + 0.05, bev=0.008)
            if horiz:
                g.box(c, 'fence', s0, fixed - 0.004, 0.05, s1, fixed + 0.004, H, bev=0)
                for z in (0.08, H - 0.02):
                    g.box(c, 'paint_dk', s0, fixed - 0.02, z - 0.02, s1, fixed + 0.02, z + 0.02, bev=0.005)
            else:
                g.box(c, 'fence', fixed - 0.004, s0, 0.05, fixed + 0.004, s1, H, bev=0)
                for z in (0.08, H - 0.02):
                    g.box(c, 'paint_dk', fixed - 0.02, s0, z - 0.02, fixed + 0.02, s1, z + 0.02, bev=0.005)
    run(-40, 40, -30, True, gate1)
    run(-40, 40, 30, True, None)
    run(-30, 30, -40, False, None)
    run(-30, 30, 40, False, gate2)


def gate_and_booths(g):
    c = 'site'
    # البوابة (1): قائمان فولاذيان وعارضة علوية فيها إنارة، وضلفة منزلقة مفتوحة خارج السور
    # قائمان بلا عارضة علوية (لا يقطعان منظر المبنى)، بتاج مضيء صغير
    for x in (0.85, 5.15):
        g.box(c, 'paint_dk', x - 0.15, -30.15, 0, x + 0.15, -29.85, 2.6, bev=0.02)
        g.box(c, 'stone', x - 0.2, -30.2, 2.6, x + 0.2, -29.8, 2.72, bev=0.02)
        g.box(c, 'led_soft', x - 0.14, -30.16, 2.45, x + 0.14, -30.15, 2.55, bev=0)
    g.box(c, 'fence', -3.2, -30.32, 0.05, 0.8, -30.26, 2.3, bev=0)
    g.box(c, 'paint_dk', -3.2, -30.34, 2.25, 0.8, -30.24, 2.35, bev=0.01)
    g.box(c, 'paint_dk', -3.2, -30.34, 0.05, 0.8, -30.24, 0.15, bev=0.01)
    # كشك البوابة (1): (47,56,3,3)
    (x0, y1), (x1, y0) = S(47, 56), S(50, 59)
    booth(g, x0, y0, x1, y1, door_side='W', name='كشك1')
    # كشك البوابة (2): (74,11,4,3) وذراع وحاجز طريق
    (x0, y1), (x1, y0) = S(74, 11), S(78, 14)
    booth(g, x0, y0, x1, y1, door_side='S', name='كشك2')
    g.box(c, 'paint', 38.0, 22.2, 0, 38.4, 22.6, 1.1, bev=0.03)
    g.box(c, 'line_red', 38.2, 22.4, 0.95, 38.3, 27.5, 1.05, bev=0.01)
    g.box(c, 'paint_dk', 36.5, 21.5, -0.01, 37.2, 27, 0.12, bev=0.02)


def booth(g, x0, y0, x1, y1, door_side, name):
    c = 'site'
    H = 2.7
    g.box(c, 'stone', x0, y0, 0, x1, y1, 0.9, bev=0.03)
    g.box(c, 'stone', x0 - 0.25, y0 - 0.25, H, x1 + 0.25, y1 + 0.25, H + 0.35, bev=0.04)
    for (a, b_) in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
        g.box(c, 'bronze', a - 0.06, b_ - 0.06, 0.9, a + 0.06, b_ + 0.06, H, bev=0.01)
    g.box(c, 'glass', x0 + 0.02, y0 + 0.02, 0.9, x1 - 0.02, y1 - 0.02, H, bev=0)
    g.box(c, 'terrazzo', x0 + 0.1, y0 + 0.1, 0.0, x1 - 0.1, y1 - 0.1, 0.12, bev=0)
    g.box(c, 'plaster', x0 + 0.05, y0 + 0.05, H - 0.05, x1 - 0.05, y1 - 0.05, H, bev=0)
    g.box(c, 'walnut', x0 + 0.15, y1 - 0.75, 0.12, x1 - 0.15, y1 - 0.15, 0.85, bev=0.02)
    g.box(c, 'black', (x0 + x1) / 2 - 0.3, y1 - 0.45, 0.85, (x0 + x1) / 2 + 0.3, y1 - 0.4, 1.25, bev=0.01)
    g.box(c, 'booth_screen', (x0 + x1) / 2 - 0.27, y1 - 0.455, 0.88, (x0 + x1) / 2 + 0.27, y1 - 0.45, 1.22, bev=0)
    g.box(c, 'led', x0 + 0.5, y0 + 0.5, H - 0.07, x1 - 0.5, y1 - 0.5, H - 0.05, bev=0)
    light(name, 'AREA', ((x0 + x1) / 2, (y0 + y1) / 2, H - 0.1), 70, color=WARM, size=1.2)


# ───────────────────────── الواجهات ─────────────────────────
GLASS_Z = [(0.45, 3.45), (4.55, 7.45), (8.55, 11.45)]   # زجاج كل طابق بين الأشرطة الحجرية
BANDS = [(3.45, 4.55), (7.45, 8.55), (11.45, 13.4)]     # الأشرطة الحجرية (الأخير جدار التتويج)
REC = 0.45   # عمق ارتداد الزجاج عن وجه الحجر
PIER = 0.7


def facade_side(side):
    """طرف الواجهة: (محور ثابت، قيمته، اتجاه الخارج)."""
    return {'S': ('y', -14.0, -1), 'N': ('y', 16.0, 1), 'W': ('x', -20.0, -1), 'E': ('x', 20.0, 1)}[side]


def side_of(seg):
    x0, y0, x1, y1, _ = seg
    if y0 == y1:
        return 'S' if y0 == 30 else 'N'
    return 'W' if x0 == 0 else 'E'


def _wbox(g, c, m, side, t0, t1, d0, d1, z0, z1, bev=0.02):
    """صندوق على واجهة: t على امتداد الواجهة، d عمق للداخل من وجهها (0 = الوجه)."""
    ax, val, out = facade_side(side)
    a, b_ = val - out * d1, val - out * d0
    lo, hi = min(a, b_), max(a, b_)
    if ax == 'y':
        g.box(c, m, t0, lo, z0, t1, hi, z1, bev=bev)
    else:
        g.box(c, m, lo, t0, z0, hi, t1, z1, bev=bev)


def _wcard(c, m, side, t0, t1, d, z0, z1):
    ax, val, out = facade_side(side)
    p = val - out * d
    from common import Geo as _G
    g = _G()
    if ax == 'y':
        g.box(c, m, t0, p - 0.01, z0, t1, p, z1, bev=0)
    else:
        g.box(c, m, p - 0.01, t0, z0, p, t1, z1, bev=0)
    g.build()


def facades(g):
    c = 'ext'
    fl = SECURITY['floors']
    # الأشرطة الحجرية الأفقية تلف المبنى كاملًا
    for side, (t0, t1) in (('S', (-20, 20)), ('N', (-20, 20)), ('W', (-14, 16)), ('E', (-14, 16))):
        for z0, z1 in BANDS:
            _wbox(g, c, 'stone', side, t0 - (0 if side in 'SN' else 0), t1, 0, 0.6, z0, z1, bev=0.03)
        for a, b_ in (((t0, -0.8), (6.8, t1)) if side == 'S' else ((t0, t1),)):
            _wbox(g, c, 'stone_dark', side, a, b_, -0.05, 0.6, 0.0, 0.45, bev=0.02)   # قاعدة داكنة
        _wbox(g, c, 'stone', side, t0, t1, -0.12, 0.6, 13.25, 13.5, bev=0.03)      # غطاء التتويج
    # الأركان: كتل حجرية مصمتة عريضة (حصن)
    for (x, y) in ((-20, -14), (20, -14), (-20, 16), (20, 16)):
        sx, sy = (1 if x < 0 else -1), (1 if y < 0 else -1)
        g.box(c, 'stone', min(x, x + sx * 1.6), min(y, y + sy * 1.6), 0.0, max(x, x + sx * 1.6), max(y, y + sy * 1.6),
              13.4, bev=0.03)
    rnd = random.Random(3)
    for fi, fid in enumerate(('G', '1', '2')):
        z0, z1 = GLASS_Z[fi]
        for seg in fl[fid]['facade']:
            side = side_of(seg)
            kind = seg[4]
            x0, y0, x1, y1, _ = seg
            if side in 'SN':
                (t0, _), (t1, _) = B(x0, 0), B(x1, 0)
            else:
                (_, t1), (_, t0) = B(0, y0), B(0, y1)
            t0, t1 = min(t0, t1), max(t0, t1)
            # الأركان الحجرية تأخذ 1.6 م من كل طرف
            t0, t1 = max(t0, -20 + 1.6 if side in 'SN' else -14 + 1.6), min(t1, 20 - 1.6 if side in 'SN' else 16 - 1.6)
            if t1 - t0 < 0.5:
                continue
            spans = [(t0, t1)]
            if fid == 'G' and side == 'S':  # البوابة الحجرية للمدخل تأخذ X -0.8..6.8
                spans = [(a, b_) for a, b_ in ((t0, min(t1, -0.8)), (max(t0, 6.8), t1)) if b_ - a > 0.3]
            for a, b_ in spans:
                if kind == 'solid':
                    _wbox(g, c, 'stone', side, a, b_, 0, 0.6, z0 - (0.45 if fi == 0 else 0), z1, bev=0.03)
                    continue
                n = max(1, int(round((b_ - a) / 2.6)))
                bay = (b_ - a) / n
                for k in range(n + 1):
                    p = a + k * bay
                    _wbox(g, c, 'stone', side, max(a, p - PIER / 2), min(b_, p + PIER / 2), 0, 0.6, z0, z1, bev=0.03)
                for k in range(n):
                    q0, q1 = a + k * bay + PIER / 2, a + (k + 1) * bay - PIER / 2
                    if kind == 'grille':
                        _wbox(g, c, 'stone', side, q0, q1, 0.1, 0.6, z0, z0 + 1.0, bev=0.02)
                        _wbox(g, c, 'stone', side, q0, q1, 0.1, 0.6, z1 - 0.5, z1, bev=0.02)
                        _wbox(g, c, 'glass', side, q0, q1, REC, REC + 0.02, z0 + 1.0, z1 - 0.5, bev=0)
                        for j in range(1, 6):
                            tt = q0 + (q1 - q0) * j / 6
                            _wbox(g, c, 'paint_dk', side, tt - 0.015, tt + 0.015, REC + 0.05, REC + 0.08, z0 + 1.0, z1 - 0.5, bev=0)
                        continue
                    m = 'glass_film' if kind == 'film' else 'glass'
                    _wbox(g, c, m, side, q0, q1, REC, REC + 0.02, z0, z1, bev=0)
                    # إطار برونزي رفيع ومقسم أفقي
                    _wbox(g, c, 'bronze', side, q0, q1, REC - 0.06, REC + 0.03, z0, z0 + 0.06, bev=0.005)
                    _wbox(g, c, 'bronze', side, q0, q1, REC - 0.06, REC + 0.03, z1 - 0.06, z1, bev=0.005)
                    _wbox(g, c, 'bronze', side, q0, q0 + 0.05, REC - 0.06, REC + 0.03, z0, z1, bev=0.005)
                    _wbox(g, c, 'bronze', side, q1 - 0.05, q1, REC - 0.06, REC + 0.03, z0, z1, bev=0.005)
                    # عتبة النافذة: حجر مائل قليلًا (عتبات عميقة)
                    _wbox(g, c, 'stone', side, q0, q1, 0.0, REC, z0 - 0.02, z0 + 0.04, bev=0.01)
                    if fi > 0 or side != 'S':
                        if kind == 'film':
                            mm = 'win_soc'
                        else:
                            r = rnd.random()
                            mm = 'win_warm' if r < 0.3 else ('win_soft' if r < 0.62 else 'win_dark')
                        _wcard('ext', mm, side, q0, q1, REC + 0.9, z0 - 0.1, z1 + 0.1)
    # جدار التتويج من الداخل وسقف المبنى
    g.box(c, 'stone_dark', -18.4, -12.4, 12.0, 18.4, 14.4, 12.2, bev=0)
    # البلاطات بين الطوابق خلف الأشرطة (تمنع رؤية الفراغ)
    for z in (3.67, 7.6, 11.6):
        g.box(c, 'plaster', -19.4, -13.4, z, 19.4, 15.4, z + 0.78, bev=0)


def entrance_portal(g):
    """المدخل الرئيسي G-09: بوابة حجرية عميقة تبرز 2.2 م، وسقف بإنارة، واسم رَصين."""
    c = 'ext'
    yo, yi = -16.2, -14.0
    for xa, xb in ((-0.8, 0.0), (6.0, 6.8)):
        g.box(c, 'stone', xa, yo, 0.0, xb, yi + 0.6, 5.3, bev=0.04)
    g.box(c, 'stone', -0.8, yo, 4.35, 6.8, yi + 0.6, 5.3, bev=0.04)
    g.box(c, 'stone', -1.0, yo - 0.12, 5.15, 7.0, yi + 0.6, 5.45, bev=0.04)
    g.box(c, 'plaster', 0.0, yo + 0.05, 4.3, 6.0, yi, 4.36, bev=0)
    g.box(c, 'stone_dark', -0.8, yo - 0.6, 0.0, 6.8, yi, 0.15, bev=0.02)      # منصة الدخول
    g.box(c, 'mat', 1.6, -15.6, 0.15, 4.4, yi - 0.05, 0.16, bev=0)
    for x in (1.0, 3.0, 5.0):
        g.cyl(c, 'led', x, -15.1, 4.29, 4.30, 0.09, seg=24)
        L = light(f'مدخل_{x}', 'SPOT', (x, -15.1, 4.27), 70, color=WARM, size=0.06,
                  spot=math.radians(75), blend=0.5)
    # خطوط ضوء على جانبي البوابة من الداخل (غسل الحجر)
    for x in (0.02, 5.98):
        g.box(c, 'led', x - 0.01, yo + 0.2, 0.18, x + 0.01, yo + 0.25, 4.25, bev=0)
    # الكاميرا CF-G01 فوق الباب تواجه الساحة
    camera_fixed(g, c, (3.0, -14.25, 3.95), math.radians(-90))
    # اسم رَصين على الجدار المصمت (X 9..20 من الواجهة الجنوبية للدور الأرضي)
    name_sign()


def name_sign():
    """«رَصين»: حروف برونزية بارزة عن الحجر، وخلفها ضوء يرسم هالة دافئة على الحجر."""
    font = bpy.data.fonts.load('C:/Windows/Fonts/tahomabd.ttf')

    def letters(name, body, x, z, y, depth, mat):
        # الحروف بأشكالها الموصولة (Presentation Forms) بالترتيب البصري من اليسار
        cu = bpy.data.curves.new(name, 'FONT')
        cu.body = body
        cu.font = font
        cu.size = 2.0
        cu.align_x = 'CENTER'
        cu.extrude = depth
        cu.bevel_depth = 0.004
        ob = bpy.data.objects.new(name, cu)
        coll('ext').objects.link(ob)
        ob.rotation_euler = (math.radians(90), 0, 0)
        ob.location = (x, y, z)
        cu.materials.append(MAT[mat])
        return ob
    word, fatha = '\uFEE6\uFEF4\uFEBB\uFEAD', '\uFE76'
    # الحروف: وجهها على بعد 7 سم من الحجر
    letters('اسم_رصين', word, 13.6, 1.2, -14.07, 0.02, 'bronze')
    letters('فتحة_رصين', fatha, 15.0, 1.62, -14.07, 0.02, 'bronze')
    # المضيء خلفها مباشرة: لا يُرى، ويغسل الحجر حول الحروف
    letters('هالة_رصين', word, 13.6, 1.2, -14.03, 0.004, 'name_glow')
    letters('هالة_فتحة', fatha, 15.0, 1.62, -14.03, 0.004, 'name_glow')


def camera_fixed(g, c, p, yaw):
    x, y, z = p
    g.box(c, 'paint', x - 0.05, y - 0.05, z, x + 0.05, y + 0.05, z + 0.2, bev=0.01)
    g.obox(c, 'paint', (x + 0.12 * math.cos(yaw), y + 0.12 * math.sin(yaw), z - 0.05), (0.32, 0.12, 0.12),
           rot_z=yaw, rot_y=math.radians(12), bev=0.03)
    g.cyl(c, 'black', x + 0.29 * math.cos(yaw), y + 0.29 * math.sin(yaw), z - 0.06, z - 0.06 + 0.0001, 0.04)


def uplights():
    """غسل الواجهة: مصابيح أرضية دافئة تحت كل دعامة حجرية."""
    xs = [-19.2, 19.2]
    fl = SECURITY['floors']['2']['facade']
    for seg in fl:
        if side_of(seg) != 'S':
            continue
        (t0, _), (t1, _) = B(seg[0], 0), B(seg[2], 0)
        t0, t1 = max(t0, -18.4), min(t1, 18.4)
        n = max(1, int(round((t1 - t0) / 2.6)))
        for k in range(n + 1):
            xs.append(t0 + k * (t1 - t0) / n)
    g = Geo()
    for x in xs:
        if -1.0 < x < 7.0:
            continue
        g.box('ext', 'paint_dk', x - 0.12, -14.5, -0.01, x + 0.12, -14.25, 0.08, bev=0.01)
        g.box('ext', 'led', x - 0.09, -14.47, 0.08, x + 0.09, -14.28, 0.083, bev=0)
        L = light(f'غسل_{x:.1f}', 'SPOT', (x, -14.38, 0.12), float(arg('--wash', 1100)), color=kelvin(2900),
                  size=0.03, spot=math.radians(19), blend=0.5)
        aim(L, (x, -14.05, 14.0))
        for zb in (4.55, 8.55):
            L2 = light(f'غسل_{x:.1f}_{zb}', 'SPOT', (x, -14.25, zb + 0.05), float(arg('--wash2', 350)),
                       color=kelvin(2900), size=0.03, spot=math.radians(14), blend=0.5)
            aim(L2, (x, -14.02, zb + 6.0))
    g.build()
    # الجانبان الغربي والشرقي يظهران قليلًا من الساحة
    for x, y, tx in ((-20.45, -12.6, -20.0), (20.45, -12.6, 20.0)):
        L = light('غسل_ركن', 'SPOT', (x, y, 0.12), 260, color=kelvin(2900), size=0.05, spot=math.radians(25), blend=0.7)
        aim(L, (tx, y, 14))


# ───────────────────────── الداخل ─────────────────────────
F = FLOOR


def wall(g, m, x0, y0, x1, y1, z0=F, z1=CEIL, t=0.2, holes=()):
    """جدار بين نقطتين (أفقي أو رأسي)، بفتحات [(من، إلى، ارتفاع الفتحة)]."""
    horiz = abs(y1 - y0) < 1e-6
    a, b_ = (min(x0, x1), max(x0, x1)) if horiz else (min(y0, y1), max(y0, y1))
    cuts = sorted(holes)
    cur = a
    pieces = []
    for h in cuts:
        h0, h1, hz = h[:3]
        sill = h[3] if len(h) > 3 else 0.0   # نافذة: جدار تحتها حتى العتبة
        pieces.append((cur, h0, z0, z1))
        pieces.append((h0, h1, z0 + hz, z1))
        if sill:
            pieces.append((h0, h1, z0, z0 + sill))
        cur = h1
    pieces.append((cur, b_, z0, z1))
    for p0, p1, za, zb in pieces:
        if p1 - p0 < 1e-4 or zb - za < 1e-4:
            continue
        if horiz:
            g.box('int', m, p0, y0 - t / 2, za, p1, y0 + t / 2, zb, bev=0.006)
        else:
            g.box('int', m, x0 - t / 2, p0, za, x0 + t / 2, p1, zb, bev=0.006)


def ceiling_lines(g, x0, y0, x1, y1, n, along='x', power=110, name='سقف', z=CEIL, color=None):
    color = color or kelvin(4000)
    """سقف جبس بخطوط إضاءة مدفونة."""
    g.box('int', 'plaster', x0, y0, z, x1, y1, z + 0.06, bev=0)
    for k in range(n):
        if along == 'x':
            y = y0 + (y1 - y0) * (k + 0.5) / n
            g.box('int', 'black', x0 + 0.5, y - 0.06, z - 0.01, x1 - 0.5, y + 0.06, z + 0.001, bev=0)
            g.box('int', 'led', x0 + 0.55, y - 0.035, z - 0.012, x1 - 0.55, y + 0.035, z - 0.011, bev=0)
            light(f'{name}_{k}', 'AREA', ((x0 + x1) / 2, y, z - 0.03), power, color=color, size=x1 - x0 - 1.1, size_y=0.07)
        else:
            x = x0 + (x1 - x0) * (k + 0.5) / n
            g.box('int', 'black', x - 0.06, y0 + 0.5, z - 0.01, x + 0.06, y1 - 0.5, z + 0.001, bev=0)
            g.box('int', 'led', x - 0.035, y0 + 0.55, z - 0.012, x + 0.035, y1 - 0.55, z - 0.011, bev=0)
            light(f'{name}_{k}', 'AREA', (x, (y0 + y1) / 2, z - 0.03), power, color=color, size=0.07, size_y=y1 - y0 - 1.1)


def cove(g, x0, y0, x1, y1, name, power=40, drop=0.32):
    """سقف معلق أصغر بحافة مضيئة: شريط يغسل السقف حول الغرفة."""
    z = CEIL - drop
    for (a, b_, c_, d_) in ((x0 + 0.1, y0 + 0.1, x1 - 0.1, y0 + 0.5), (x0 + 0.1, y1 - 0.5, x1 - 0.1, y1 - 0.1),
                           (x0 + 0.1, y0 + 0.5, x0 + 0.5, y1 - 0.5), (x1 - 0.5, y0 + 0.5, x1 - 0.1, y1 - 0.5)):
        g.box('int', 'plaster', a, b_, z, c_, d_, CEIL, bev=0.01)
    for (cx, cy, sx, sy) in (((x0 + x1) / 2, y0 + 0.55, x1 - x0 - 1.2, 0.05), ((x0 + x1) / 2, y1 - 0.55, x1 - x0 - 1.2, 0.05),
                             (x0 + 0.55, (y0 + y1) / 2, 0.05, y1 - y0 - 1.2), (x1 - 0.55, (y0 + y1) / 2, 0.05, y1 - y0 - 1.2)):
        light(f'{name}_غسل', 'AREA', (cx, cy, z + 0.02), power, color=WARM, size=sx, size_y=sy, rot=(math.pi, 0, 0))


def floor_(g, x0, y0, x1, y1, m='terrazzo'):
    g.box('int', m, x0, y0, 0.0, x1, y1, F, bev=0)


def interiors(g):
    # الأرضية: ممر داخلي + ردهة + فحص + بهو + خزائن + حراسة + انتظار + تحكم
    floor_(g, -19.4, -13.55, 19.4, 4.0)
    floor_(g, 0.0, -14.0, 6.0, -13.55)
    # جدار المبنى الداخلي (خلف الأشرطة) للدور الأرضي حيث لا زجاج: يحجب الفراغ
    vest_lockers_guard(g)
    screening(g)
    lobby(g)
    corridor(g)
    side_rooms(g)
    iot(g)


def iot(g):
    """أضواء صغيرة لأجهزة متصلة (إنترنت الأشياء): كواشف دخان، كاشف حركة، كاميرات (مواضعها من security.json)."""
    for (x, y) in ((-4.0, -2.5), (3.0, -2.5), (0.5, -8.0), (6.5, -8.0), (3.0, -12.0), (-1.5, -12.0), (7.5, -12.0), (2.0, 2.5)):
        g.cyl('int', 'smoke', x, y, CEIL - 0.04, CEIL, 0.06, seg=24, bev=0.01)
        g.cyl('int', 'green_led', x + 0.03, y, CEIL - 0.042, CEIL - 0.04, 0.006, seg=8)
    x, y = B(20, 16.6)   # PIR-G01 الردهة
    g.box('int', 'smoke', x - 0.05, y - 0.04, CEIL - 0.09, x + 0.05, y + 0.04, CEIL, bev=0.015)
    g.cyl('int', 'red_led', x, y - 0.041, CEIL - 0.03, CEIL - 0.025, 0.004, seg=8, axis='Y')
    for (bx, by, d) in ((12.4, 21.6, 325), (28.6, 22.4, 185), (28.6, 15.4, 160)):   # CF-G03 / G02 / G04
        x, y = B(bx, by)
        yaw = math.radians(-d)   # اتجاه security.json: 0 شرقًا ويزداد نحو الجنوب (y المخطط للأسفل)
        camera_fixed(g, 'ev_cam' if bx == 12.4 else 'int', (x, y, CEIL - 0.25), yaw)
        g.cyl('int', 'red_led', x, y, CEIL - 0.06, CEIL - 0.055, 0.008, seg=8)


def vest_lockers_guard(g):
    # ── البهو العازل G-09: X 0..6، Y -14..-10 ──
    # الواجهة الزجاجية الخارجية بين جداري البوابة، وبابان منزلقان (2 م) في المنتصف
    for (xa, xb) in ((0.0, 2.0), (4.0, 6.0)):
        g.box('int', 'glass_int', xa, -14.02, F, xb, -13.98, CEIL, bev=0)
        g.box('int', 'bronze', xa, -14.06, F, xa + 0.06, -13.94, CEIL, bev=0.005)
    g.box('int', 'bronze', 0, -14.08, CEIL - 0.25, 6.0, -13.92, CEIL, bev=0.01)   # صندوق محرك الباب
    # ضلفتا الباب المنزلق: كل ضلفة كائن مستقل باسمه (door_main_0/1) لتنفتح في الموقع
    for i, xa in enumerate((2.0, 3.0)):
        c = f'door_main_{i}'
        g.box(c, 'glass_int', xa + 0.03, -14.1, F, xa + 0.97, -14.06, CEIL - 0.25, bev=0)
        g.box(c, 'bronze', xa + 0.0, -14.11, F, xa + 0.04, -14.05, CEIL - 0.25, bev=0.004)
        g.box(c, 'bronze', xa + 0.96, -14.11, F, xa + 1.0, -14.05, CEIL - 0.25, bev=0.004)
    # الجدار الزجاجي الداخلي (Y=-10) وبابه
    for (xa, xb) in ((0.0, 2.0), (4.0, 6.0)):
        g.box('int', 'glass_int', xa, -10.02, F, xb, -9.98, CEIL, bev=0)
        g.box('int', 'bronze', xa, -10.05, F, xa + 0.05, -9.95, CEIL, bev=0.004)
    g.box('int', 'bronze', 0, -10.06, CEIL - 0.22, 6.0, -9.94, CEIL, bev=0.01)
    for i, xa in enumerate((2.0, 3.0)):  # مغلق، وينفتح في الموقع (door_inner_0/1)
        c = f'door_inner_{i}'
        g.box(c, 'glass_int', xa + 0.03, -9.94, F, xa + 0.97, -9.9, CEIL - 0.22, bev=0)
        g.box(c, 'bronze', xa, -9.95, F, xa + 0.04, -9.89, CEIL - 0.22, bev=0.004)
        g.box(c, 'bronze', xa + 0.96, -9.95, F, xa + 1.0, -9.89, CEIL - 0.22, bev=0.004)
    wall(g, 'stone_int', 0.0, -14.0, 0.0, -10.0)
    wall(g, 'stone_int', 6.0, -14.0, 6.0, -10.0, holes=[(-12.9, -11.1, 2.3, 0.9)])
    g.box('int', 'glass', 5.97, -12.9, F + 0.9, 6.03, -11.1, F + 2.3, bev=0)       # نافذة الحارس على البهو
    g.box('int', 'mat', 1.0, -13.7, F, 5.0, -10.3, F + 0.008, bev=0)
    ceiling_lines(g, 0.0, -14.0, 6.0, -10.0, 2, along='y', power=70, name='بهو')
    camera_fixed(g, 'int', (0.35, -10.35, CEIL - 0.25), math.radians(-60))
    # ── خزائن الأمانات G-10: X -3..0 ──
    wall(g, 'stone_int', -3.0, -10.0, 0.0, -10.0, holes=[(-2.0, -1.0, 2.2)])
    for k in range(5):
        y = -13.6 + k * 0.72
        for j in range(4):
            z = F + 0.15 + j * 0.62
            g.box('int', 'walnut', -2.95, y, z, -2.45, y + 0.7, z + 0.6, bev=0.01)
            g.box('int', 'green_led' if (k + j) % 3 else 'red_led', -2.44, y + 0.6, z + 0.45, -2.435, y + 0.64, z + 0.49, bev=0)
    ceiling_lines(g, -3.0, -14.0, 0.0, -10.0, 1, along='y', power=45, name='خزائن')
    # ── نقطة الحراسة G-11: X 6..9 ──
    wall(g, 'stone_int', 6.0, -10.0, 9.0, -10.0, holes=[(7.0, 8.0, 2.2)])
    g.box('int', 'walnut', 6.2, -12.8, F, 6.9, -11.0, F + 0.76, bev=0.02)
    g.box('int', 'black', 6.75, -12.3, F + 0.76, 6.8, -11.5, F + 1.2, bev=0.01)
    g.box('int', 'booth_screen', 6.745, -12.25, F + 0.79, 6.75, -11.55, F + 1.17, bev=0)
    ceiling_lines(g, 6.0, -14.0, 9.0, -10.0, 1, along='y', power=45, name='حراسة')
    wall(g, 'stone_int', 9.0, -14.0, 9.0, -10.0)


def screening(g):
    """الفحص الأمني G-08: X -3..9، Y -10..-6. بوابة معادن، جهاز أشعة، حارس، وصينية الأمانات."""
    wall(g, 'stone_int', -3.0, -10.0, -3.0, -6.0)
    # الجدار الشرقي: نافذة مقاومة لغرفة التحكم
    wall(g, 'stone_int', 9.0, -10.0, 9.0, -6.0, holes=[(-9.6, -6.4, 2.35, 0.95)])
    g.box('ev_ctrl_s', 'glass_int', 8.97, -9.6, F + 0.95, 9.03, -6.4, F + 2.35, bev=0)
    ceiling_lines(g, -3.0, -10.0, 9.0, -6.0, 2, along='x', power=95, name='فحص')
    cove(g, -3.0, -10.0, 9.0, -6.0, 'فحص', power=25)
    # بوابة كشف المعادن MD-G01: قوس عند X≈1.4
    mx, my = 2.2, -8.0   # على مسار الزائر من باب البهو (X=3) إلى فتحة الردهة
    for sx in (-1, 1):
        g.box('ev_md', 'paint', mx + sx * 0.45 - 0.08, my - 0.32, F, mx + sx * 0.45 + 0.08, my + 0.32, F + 2.2, bev=0.03)
        g.box('ev_md', 'black', mx + sx * 0.45 - 0.085, my - 0.2, F + 0.3, mx + sx * 0.45 + 0.085, my - 0.18, F + 2.0, bev=0)
    g.box('ev_md', 'paint', mx - 0.55, my - 0.32, F + 2.2, mx + 0.55, my + 0.32, F + 2.42, bev=0.03)
    g.box('ev_md', 'green_led', mx - 0.25, my - 0.325, F + 2.27, mx + 0.25, my - 0.32, F + 2.33, bev=0)
    # أعمدة وأشرطة توجيه من باب البهو إلى بوابة المعادن
    for (x, y) in ((3.9, -9.6), (3.9, -8.7), (1.3, -9.4)):
        g.cyl('int', 'steel', x, y, F, F + 0.95, 0.028, seg=16)
        g.cyl('int', 'steel', x, y, F, F + 0.03, 0.16, seg=24, bev=0.01)
        g.cyl('int', 'black', x, y, F + 0.92, F + 0.97, 0.035, seg=16)
    g.box('int', 'black', 3.89, -9.6, F + 0.86, 3.91, -8.7, F + 0.91, bev=0)
    # جهاز الأشعة XR-G01 عند X≈5.8 باتجاه الحركة شمالًا، وبكرات من الطرفين
    xx = 5.8
    g.box('ev_xray', 'paint', xx - 0.62, -8.9, F, xx + 0.62, -7.1, F + 1.35, bev=0.05)
    g.box('ev_xray', 'black', xx - 0.42, -8.92, F + 0.72, xx + 0.42, -7.08, F + 1.18, bev=0.02)  # فتحة النفق
    g.box('ev_xray', 'rubber', xx - 0.42, -8.95, F + 0.72, xx + 0.42, -8.9, F + 1.15, bev=0)
    g.box('ev_xray', 'rubber', xx - 0.42, -7.1, F + 0.72, xx + 0.42, -7.05, F + 1.15, bev=0)
    for (ya, yb) in ((-9.85, -8.9), (-7.1, -6.2)):
        g.box('int', 'steel', xx - 0.42, ya, F + 0.66, xx + 0.42, yb, F + 0.72, bev=0.01)
        k = ya + 0.06
        while k < yb - 0.04:
            g.cyl('int', 'steel', k, F + 0.735, xx - 0.4, xx + 0.4, 0.022, seg=12, axis='X')
            k += 0.11
        for x in (xx - 0.38, xx + 0.38):
            for y in (ya + 0.06, yb - 0.06):
                g.box('int', 'paint_dk', x - 0.03, y - 0.03, F, x + 0.03, y + 0.03, F + 0.66, bev=0.005)
    # محطة الحارس GP-04 بشاشة الأشعة
    gx = 7.2
    g.box('int', 'walnut', gx, -8.6, F, gx + 0.7, -7.4, F + 0.95, bev=0.03)
    g.box('int', 'stone_int', gx - 0.03, -8.65, F + 0.95, gx + 0.73, -7.35, F + 1.0, bev=0.01)
    g.obox('int', 'black', (gx + 0.15, -8.0, F + 1.22), (0.05, 0.62, 0.42), rot_y=math.radians(8), bev=0.01)
    img_plane('شاشة_الأشعة', 'int', 'xray_screen', (gx + 0.12, -8.28, F + 1.04), (gx + 0.12, -7.72, F + 1.04),
              (gx + 0.095, -7.72, F + 1.39), (gx + 0.095, -8.28, F + 1.39))
    g.box('int', 'leather', gx + 0.9, -8.25, F + 0.5, gx + 1.3, -7.75, F + 0.58, bev=0.03)
    g.cyl('int', 'black', gx + 1.1, -8.0, F, F + 0.5, 0.25, seg=5, r2=0.03)
    # صينية الأمانات على بكرات الإدخال، وفيها الجوال مضيئًا
    tz = F + 0.757
    ty = -9.42
    # صينية مجوفة: قاع وأربع حواف
    tw, th = 0.20, 0.14   # صينية أمانات صغيرة 40×28 سم
    g.box('int', 'tray', xx - tw, ty - th, tz, xx + tw, ty + th, tz + 0.012, bev=0.006)
    for (a, b_, c_, d_) in ((xx - tw, ty - th, xx - tw + 0.018, ty + th), (xx + tw - 0.018, ty - th, xx + tw, ty + th),
                           (xx - tw, ty - th, xx + tw, ty - th + 0.018), (xx - tw, ty + th - 0.018, xx + tw, ty + th)):
        g.box('int', 'tray', a, b_, tz, c_, d_, tz + 0.05, bev=0.006)
    # صينيتان فارغتان مكدستان عند الطرف
    g.box('int', 'steel', -0.6, -9.85, F, 0.1, -9.35, F + 0.75, bev=0.01)
    for i in range(4):
        g.box('int', 'tray', -0.58, -9.83, F + 0.75 + i * 0.035, 0.08, -9.37, F + 0.75 + i * 0.035 + 0.07, bev=0.015)
    phone(tz + 0.012, xx - 0.01, ty + 0.005)
    # ضوء الشاشة على ما حولها (ضوء صغير حي واحد في الويب أيضًا)
    light('ضوء_الجوال', 'AREA', (xx - 0.01, ty, tz + 0.05), 6.0, color=(0.55, 0.68, 1.0), size=0.08, size_y=0.16,
          rot=(math.pi, 0, math.radians(18)))


def rrect(w, h, r, n=8):
    """مستطيل بزوايا مستديرة حول الأصل (عكس عقارب الساعة)."""
    pts = []
    for cx, cy, a0 in ((w / 2 - r, -h / 2 + r, -90), (w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90),
                       (-w / 2 + r, -h / 2 + r, 180)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def phone(z, x, y):
    """جوالها: إطار معدني مصقول، ظهر داكن، وزجاج أمامي لامع فوق شاشة القفل."""
    rot = math.radians(-18)
    w, h, d = 0.074, 0.156, 0.0082
    g = Geo()
    g.prism('int', 'phone_frame', rrect(w, h, 0.011), 0.0, d, bev=0.0022, seg=3)
    g.prism('int', 'black', rrect(w - 0.0016, h - 0.0016, 0.0102), d - 0.0004, d + 0.0002, bev=0.0)
    objs = g.build(sharp_deg=50)
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z')
    for ob in objs:
        ob.matrix_world = M
    R = Matrix.Rotation(rot, 3, 'Z')
    sw, sh = w - 0.0055, h - 0.0055
    pts = [Vector((-sw / 2, -sh / 2, 0)), Vector((sw / 2, -sh / 2, 0)), Vector((sw / 2, sh / 2, 0)), Vector((-sw / 2, sh / 2, 0))]
    pts = [tuple(Vector((x, y, z + d + 0.0005)) + R @ p) for p in pts]
    img_plane('شاشة_الجوال', 'int', 'phone_screen', *pts)
    glass_pts = [tuple(Vector((x, y, z + d + 0.0009)) + R @ Vector((*p, 0))) for p in rrect(w - 0.0016, h - 0.0016, 0.0102)]
    me = bpy.data.meshes.new('زجاج_الجوال')
    me.from_pydata(glass_pts, [], [list(range(len(glass_pts)))])
    ob = bpy.data.objects.new('زجاج_الجوال', me)
    coll('int').objects.link(ob)
    me.materials.append(MAT['phone_glass'])


def lobby(g):
    """الردهة والاستقبال G-06: X -8..9، Y -6..1."""
    # الجدار الجنوبي: باب غرفة الانتظار (14.5,22)، وفتحة الفحص 3 م (23,22)
    wall(g, 'stone_int', -8.0, -6.0, 9.0, -6.0, holes=[(-6.0, -5.0, 2.3), (1.5, 4.5, 3.0)])
    g.box('int', 'walnut', -6.0, -6.05, F, -5.0, -5.95, F + 2.3, bev=0.01)          # باب الانتظار مغلق
    g.box('int', 'bronze', -5.2, -5.92, F + 1.0, -5.12, -5.9, F + 1.3, bev=0.005)
    # الجدار الغربي وبابه (12,20) بعرض 1.8: باب فولاذي مقفل بقارئ
    wall(g, 'stone_int', -8.0, -6.0, -8.0, 1.0, holes=[(-4.9, -3.1, 2.5)])
    g.box('int', 'bronze', -8.06, -5.05, F, -7.88, -4.9, F + 2.65, bev=0.01)
    g.box('int', 'bronze', -8.06, -3.1, F, -7.88, -2.95, F + 2.65, bev=0.01)
    g.box('int', 'bronze', -8.06, -5.05, F + 2.5, -7.88, -2.95, F + 2.65, bev=0.01)
    for (ya, yb) in ((-4.9, -4.0), (-4.0, -3.1)):
        g.box('ev_door', 'bronze', -8.04, ya + 0.01, F, -7.96, yb - 0.01, F + 2.5, bev=0.008)
        for zz in (0.6, 1.25, 1.9):
            g.box('ev_door', 'black', -7.962, ya + 0.08, F + zz, -7.958, yb - 0.08, F + zz + 0.012, bev=0)
        hy = (yb - 0.1) if ya < -4 else (ya + 0.1)
        g.box('ev_door', 'steel', -7.93, hy - 0.02, F + 0.5, -7.89, hy + 0.02, F + 1.8, bev=0.01)
    img_plane('لافتة_الباب', 'int', 'sign_door', (-7.88, -5.05, F + 2.75), (-7.88, -2.95, F + 2.75),
              (-7.88, -2.95, F + 3.1), (-7.88, -5.05, F + 3.1))
    # قارئ البطاقة بجانب الباب
    g.box('ev_reader', 'black', -7.9, -2.78, F + 1.15, -7.86, -2.62, F + 1.42, bev=0.008)
    g.box('ev_reader', 'red_led', -7.859, -2.73, F + 1.36, -7.857, -2.67, F + 1.38, bev=0)
    g.box('ev_reader', 'blue_led', -7.859, -2.75, F + 1.2, -7.857, -2.65, F + 1.25, bev=0)
    # الجدار الشرقي: نافذة مقاومة طويلة على غرفة التحكم
    wall(g, 'stone_int', 9.0, -6.0, 9.0, 1.0, holes=[(-5.4, 0.4, 2.35, 0.95)])
    g.box('ev_ctrl_l', 'glass_int', 8.97, -5.4, F + 0.95, 9.03, 0.4, F + 2.35, bev=0)
    g.box('int', 'bronze', 8.9, -5.45, F + 0.9, 9.1, 0.45, F + 0.95, bev=0.005)
    g.box('int', 'bronze', 8.9, -5.45, F + 2.35, 9.1, 0.45, F + 2.4, bev=0.005)
    # الجدار الشمالي: خشب بأضلاع رأسية، والبوابات الدوارة (19,15)×6 → X -1..5
    wall(g, 'stone_int', -8.0, 1.0, 9.0, 1.0, holes=[(-1.0, 5.0, CEIL - F - 0.6)])
    for (xa, xb) in ((-8.0, -1.0), (5.0, 9.0)):
        g.box('int', 'walnut', xa + 0.1, 0.84, F, xb - 0.1, 0.9, CEIL, bev=0.005)
        x = xa + 0.25
        while x < xb - 0.2:
            g.box('int', 'walnut', x - 0.03, 0.76, F + 0.1, x + 0.03, 0.84, CEIL - 0.05, bev=0.008)
            x += 0.16
        g.box('int', 'stone_int', xa + 0.1, 0.74, F, xb - 0.1, 0.9, F + 0.1, bev=0.01)
        g.box('int', 'led_soft', xa + 0.2, 0.72, CEIL - 0.06, xb - 0.2, 0.75, CEIL - 0.05, bev=0)
        light('غسل_الخشب', 'AREA', ((xa + xb) / 2, 0.55, CEIL - 0.08), 60, color=WARM, size=xb - xa - 0.4, size_y=0.1)
    g.box('int', 'stone_int', -1.0, 0.85, CEIL - 0.6, 5.0, 1.1, CEIL, bev=0.01)
    turnstiles(g)
    ceiling_lines(g, -8.0, -6.0, 9.0, 1.0, 4, along='x', power=150, name='ردهة')
    cove(g, -8.0, -6.0, 9.0, 1.0, 'ردهة')
    reception(g)
    # مقعد خشبي وطاولة ونبات في الركن الشمالي الغربي، بعيدًا عن المركز
    g.box('int', 'walnut', -7.5, 0.05, F, -4.2, 0.55, F + 0.42, bev=0.03)
    g.box('int', 'leather', -7.45, 0.1, F + 0.42, -4.25, 0.5, F + 0.48, bev=0.03)
    # لوحتان فنيتان على الأطراف (المركز يبقى فارغًا): يمين البوابات الدوارة، وعلى الجدار الجنوبي شرق الفتحة
    g.box('int', 'bronze', 5.88, 0.68, F + 1.43, 8.12, 0.74, F + 2.97, bev=0.01)
    img_plane('لوحة_القمر', 'int', 'art_moon', (5.95, 0.675, F + 1.5), (8.05, 0.675, F + 1.5), (8.05, 0.675, F + 2.9), (5.95, 0.675, F + 2.9))
    g.box('int', 'bronze', 6.16, -5.94, F + 1.33, 7.34, -5.88, F + 2.87, bev=0.01)
    img_plane('لوحة_الخيط', 'int', 'art_thread', (7.275, -5.875, F + 1.4), (6.225, -5.875, F + 1.4), (6.225, -5.875, F + 2.8), (7.275, -5.875, F + 2.8))
    # لوحة الإرشاد على الجدار الجنوبي
    g.box('int', 'bronze', -2.65, -5.92, F + 1.5, 0.35, -5.88, F + 2.82, bev=0.01)
    img_plane('لوحة_الإرشاد', 'int', 'sign_lobby', (0.3, -5.875, F + 1.53), (-2.6, -5.875, F + 1.53),
              (-2.6, -5.875, F + 2.79), (0.3, -5.875, F + 2.79))


def turnstiles(g):
    """ست بوابات دوارة زجاجية بين الردهة والممر الداخلي (TS-G01)."""
    y = 1.0
    xs = [-1.0 + k * 1.0 for k in range(7)]
    for x in xs:
        g.box('ev_turn', 'steel', x - 0.1, y - 0.7, F, x + 0.1, y + 0.7, F + 1.0, bev=0.04)
        g.box('ev_turn', 'black', x - 0.101, y - 0.5, F + 0.95, x + 0.101, y + 0.5, F + 1.0, bev=0)
        g.box('ev_turn', 'green_led', x - 0.102, y - 0.62, F + 0.75, x + 0.102, y - 0.58, F + 0.85, bev=0)
    for k in range(6):
        cx = -0.5 + k
        for sx in (-1, 1):
            g.obox('ev_turn', 'glass_int', (cx + sx * 0.22, y + 0.05, F + 1.0), (0.4, 0.012, 0.9), bev=0.01)
        g.box('ev_turn', 'black', cx - 0.06, y - 0.7, F + 0.98, cx + 0.06, y - 0.62, F + 1.06, bev=0.01)  # قارئ البطاقة


def reception(g):
    """مكتب الاستقبال (زر الاستغاثة PB-G01 عند 28,16.4 → X 8، Y -0.4): حجر وخشب وإضاءة سفلية."""
    x0, x1 = 5.9, 7.1
    ya, yb = -4.4, -0.8
    # الواجهة الحجرية نحو الزائر، وفوقها رف التعامل
    g.box('int', 'stone_int', x0, ya, F + 0.08, x0 + 0.35, yb, F + 1.04, bev=0.03)
    g.box('int', 'walnut', x0 - 0.06, ya - 0.05, F + 1.04, x0 + 0.52, yb + 0.05, F + 1.1, bev=0.02)
    g.box('int', 'led', x0 + 0.02, ya + 0.05, F + 0.06, x0 + 0.3, yb - 0.05, F + 0.075, bev=0)
    g.box('int', 'black', x0 + 0.02, ya, F, x0 + 0.33, yb, F + 0.06, bev=0)
    light('ضوء_المكتب_السفلي', 'AREA', (x0 - 0.05, (ya + yb) / 2, F + 0.07), 12, color=WARM, size=0.05,
          size_y=yb - ya - 0.2)
    # طرفان مستديران
    for y in (ya, yb):
        g.cyl('int', 'stone_int', x0 + 0.35, y, F + 0.08, F + 1.04, 0.35, seg=40, bev=0.02)
        g.cyl('int', 'walnut', x0 + 0.35, y, F + 1.04, F + 1.1, 0.41, seg=40, bev=0.01)
    L = light('على_أم_ورق', 'SPOT', (5.6, -2.0, CEIL - 0.35), 40, color=kelvin(3000), size=0.05,
              spot=math.radians(24), blend=0.6)
    aim(L, (6.17, -2.0, F + 1.1))
    # سطح العمل خلفه، والكرسي، والشاشة
    g.box('int', 'walnut', x0 + 0.35, ya, F + 0.72, x1, yb, F + 0.76, bev=0.01)
    g.box('int', 'walnut', x1 - 0.05, ya, F, x1, yb, F + 0.72, bev=0.01)
    g.obox('int', 'black', (x0 + 0.55, -1.6, F + 1.0), (0.04, 0.58, 0.36), rot_y=math.radians(10), bev=0.01)
    g.box('int', 'black', x0 + 0.58, -1.65, F + 0.76, x0 + 0.66, -1.55, F + 0.82, bev=0.005)
    img_plane('شاشة_الاستقبال', 'int', 'reception_screen', (x0 + 0.565, -1.87, F + 0.84), (x0 + 0.565, -1.33, F + 0.84),
              (x0 + 0.53, -1.33, F + 1.17), (x0 + 0.53, -1.87, F + 1.17))
    g.cyl('int', 'black', 7.75, -2.5, F, F + 0.45, 0.3, seg=5, r2=0.03)
    g.box('int', 'leather', 7.5, -2.75, F + 0.45, 8.0, -2.25, F + 0.55, bev=0.04)
    g.box('int', 'leather', 7.95, -2.75, F + 0.55, 8.03, -2.25, F + 1.05, bev=0.03)
    # ملف على المكتب (دليل) ولافتة الاستقبال
    g.obox('ev_file', 'line_red', (x0 + 0.9, -3.2, F + 0.765), (0.24, 0.32, 0.01), rot_z=math.radians(12), bev=0.003)
    g.box('int', 'bronze', x0 - 0.07, -3.35, F + 0.55, x0 - 0.06, -2.15, F + 0.75, bev=0)
    img_plane('لافتة_الاستقبال', 'int', 'sign_reception', (x0 - 0.072, -2.17, F + 0.57), (x0 - 0.072, -3.33, F + 0.57),
              (x0 - 0.072, -3.33, F + 0.73), (x0 - 0.072, -2.17, F + 0.73))


def corridor(g):
    """الممر الداخلي G-14 خلف البوابات: Y 1..4، والمصاعد (25,12) عرض 3 → X 3.5..6.5."""
    wall(g, 'stone_int', -8.0, 4.0, 12.0, 4.0, holes=[(3.6, 6.4, 2.4)])
    for (xa, xb) in ((3.6, 4.98), (5.02, 6.4)):
        g.box('int', 'steel', xa, 3.88, F, xb, 3.95, F + 2.4, bev=0.003)
    g.box('int', 'bronze', 3.5, 3.86, F, 6.5, 3.9, F + 2.5, bev=0.005)
    g.box('int', 'black', 6.7, 3.88, F + 1.1, 6.8, 3.9, F + 1.3, bev=0.005)
    ceiling_lines(g, -8.0, 1.0, 12.0, 4.0, 1, along='x', power=90, name='ممر')
    wall(g, 'stone_int', -8.0, 1.0, -8.0, 4.0)


def side_rooms(g):
    # غرفة الانتظار G-07 (X -8..-3، Y -14..-6) خلف الزجاج: مقاعد وضوء خافت
    wall(g, 'stone_int', -8.0, -14.0, -8.0, -6.0)
    ceiling_lines(g, -8.0, -14.0, -3.0, -6.0, 1, along='y', power=40, name='انتظار', color=kelvin(2800))
    # غرفة التحكم G-12 خلف النافذة المقاومة: شاشات وطاولة تحكم
    g.box('int', 'paint_dk', 9.1, -13.9, F, 16.0, 1.0, F + 0.001, bev=0)
    g.box('int', 'plaster', 9.1, -14.0, CEIL, 16.0, 1.0, CEIL + 0.05, bev=0)
    img_plane('شاشات_التحكم', 'int', 'control_wall', (12.3, 0.2, F + 1.0), (12.3, -5.8, F + 1.0),
              (12.3, -5.8, F + 3.0), (12.3, 0.2, F + 1.0 + 2.0))
    img_plane('شاشات_التحكم2', 'int', 'control_wall', (12.3, -6.4, F + 1.0), (12.3, -12.4, F + 1.0),
              (12.3, -12.4, F + 3.0), (12.3, -6.4, F + 3.0))
    g.box('int', 'black', 12.31, -12.6, F + 0.9, 12.5, 0.4, F + 3.1, bev=0.01)
    g.box('int', 'paint_dk', 10.6, -5.0, F, 11.4, -0.4, F + 0.75, bev=0.03)
    light('ضوء_التحكم', 'AREA', (11.0, -2.6, CEIL - 0.1), 25, color=(0.5, 0.65, 1.0), size=2.0, size_y=5.0)
    # الجدار الداخلي لقاعة التدريب ودورات المياه (خلف زجاج الواجهة الغربية من الجنوب)
    wall(g, 'plaster', -19.4, -6.0, -8.0, -6.0)
    g.box('int', 'plaster', -19.4, -14.0, CEIL, -8.0, -6.0, CEIL + 0.05, bev=0)
    light('قاعة_التدريب', 'AREA', (-13, -10, CEIL - 0.1), 30, color=kelvin(3200), size=8.0, size_y=6.0)


# ───────────────────────── النماذج ─────────────────────────
def import_model(id_, c):
    p = os.path.join(CACHE, 'models', id_, f'{id_}.gltf')
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=p)
    objs = [o for o in bpy.data.objects if o not in before]
    for o in objs:
        for uc in o.users_collection:
            uc.objects.unlink(o)
        coll(c).objects.link(o)
    roots = [o for o in objs if o.parent is None]
    return roots


def place(roots, loc, rot_z=0.0, scale=1.0):
    for r in roots:
        r.location = loc
        r.rotation_euler = (r.rotation_euler.x, r.rotation_euler.y, rot_z)
        r.scale = (scale, scale, scale)


def instance(roots, c, loc, rot_z=0.0, scale=1.0):
    """نسخة مرتبطة (تشارك البيانات) من نموذج مستورد."""
    out = []
    for r in roots:
        n = r.copy()
        if r.data:
            n.data = r.data
        coll(c).objects.link(n)
        for ch in r.children:
            cc = ch.copy(); coll(c).objects.link(cc); cc.parent = n
        n.location = loc
        n.rotation_euler = (r.rotation_euler.x, r.rotation_euler.y, rot_z)
        n.scale = (scale, scale, scale)
        out.append(n)
    return out


def props():
    # الأشجار في التشجير الغربي S-10 (مواضعها من المخطط A-100)
    tree = import_model('tree_small_02', 'site')
    pts = [(5.7, 18), (13.8, 18), (5.7, 28), (13.8, 28), (5.7, 38), (13.8, 38)]
    place(tree, (*S(*pts[0]), 0), rot_z=0.3, scale=1.0)
    for i, p in enumerate(pts[1:]):
        instance(tree, 'site', (*S(*p), 0), rot_z=1.1 * (i + 1), scale=0.85 + 0.1 * (i % 3))
    for p in pts:
        x, y = S(*p)
        for dx in (-0.9, 0.9):
            L = light('شجرة', 'SPOT', (x + dx, y - 0.6, 0.1), 180, color=kelvin(3000), size=0.05,
                      spot=math.radians(50), blend=0.8)
            aim(L, (x, y, 3.5))
    shrub = import_model('shrub_02', 'site')
    place(shrub, (*S(3.5, 43), 0), scale=1.0)
    rnd = random.Random(11)
    for i in range(26):
        sx, sy = rnd.uniform(3, 17), rnd.uniform(15.5, 43.5)
        instance(shrub, 'site', (*S(sx, sy), 0), rot_z=rnd.uniform(0, 6.3), scale=rnd.uniform(0.6, 1.1))
    # نباتات الردهة
    plant = import_model('potted_plant_02', 'int')
    place(plant, (-7.35, 0.35, F), scale=1.5)
    instance(plant, 'int', (8.35, -5.4, F), rot_z=2.0, scale=1.5)
    instance(plant, 'int', (-2.6, -9.5, F), rot_z=1.0, scale=1.3)
    # نباتات على أطراف الردهة
    instance(plant, 'int', (-7.35, -5.4, F), rot_z=0.4, scale=1.5)
    instance(plant, 'int', (-1.6, 0.4, F), rot_z=2.4, scale=1.3)
    # كاميرات المراقبة
    cam = import_model('security_camera_02', 'site')
    place(cam, (-19.55, -14.4, 3.4), rot_z=math.radians(-60))
    instance(cam, 'site', (19.55, -14.4, 3.4), rot_z=math.radians(-120))
    instance(cam, 'site', (*S(46.6, 57.6), 2.9), rot_z=math.radians(-90))
    for (sx, sy) in ((0.8, 59.2), (79.2, 59.2)):
        x, y = S(sx, sy)
        instance(cam, 'site', (x, y, 4.2), rot_z=math.radians(90 if sx < 40 else 90))
    # مقاعد غرفة الانتظار
    ch = import_model('modern_arm_chair_01', 'int')
    place(ch, (-7.2, -12.6, F), rot_z=math.radians(-90))
    for k in range(1, 3):
        instance(ch, 'int', (-7.2, -12.6 + k * 1.6, F), rot_z=math.radians(-90))
    tb = import_model('modern_coffee_table_01', 'int')
    place(tb, (-5.8, -11.0, F))
    # جلسة في الردهة تحت لوحة الإرشاد، على الطرف الجنوبي
    instance(ch, 'int', (-2.4, -5.25, F))
    instance(ch, 'int', (-0.2, -5.25, F))
    instance(tb, 'int', (-1.3, -5.2, F))


def chars():
    # أم ورق في منتصف رف التعامل بمكتب الاستقبال، وجهها نحو الردهة (‎-X‎)
    M = Matrix.Translation((6.17, -2.75, F + 1.1)) @ Matrix.Rotation(math.radians(-90), 4, 'Z')
    characters.um_waraq(M)
    # مِزلاج مسنود على الجدار الغربي شمال الباب، وجهه نحو الردهة (+X)، مائل 7°
    lean = math.radians(7)
    base_x = -7.9 + 0.045 + 2.2 * math.sin(lean) + 0.03
    M = (Matrix.Translation((base_x, -1.9, F)) @ Matrix.Rotation(math.radians(90), 4, 'Z')
         @ Matrix.Rotation(-lean, 4, 'X'))
    characters.mizlaj(M)


# ───────────────────────── الكاميرات واللقطات ─────────────────────────
EYE_OUT = 1.65
EYE_IN = F + 1.65
SHOTS = {
    # الاسم: (الموضع، الهدف، الاتجاه، مجال الرؤية الرأسي)
    'a_gate_p': ((3.0, -35.0, EYE_OUT), (3.0, -14.0, 9.6), 'p', 82),
    'a_gate_l': ((3.0, -35.0, EYE_OUT), (3.0, -14.0, 5.0), 'l', 56),
    'b_plaza_p': ((1.0, -24.6, EYE_OUT), (3.0, -14.0, 7.6), 'p', 82),
    'b_plaza_l': ((-6.0, -26.0, EYE_OUT), (4.0, -14.0, 5.0), 'l', 58),
    'c_screen_p': ((4.05, -9.55, EYE_IN), (6.4, -9.05, 0.62), 'p', 82),
    'd_lobby_p': ((3.9, -3.8, EYE_IN), (6.3, -1.8, 1.42), 'p', 82),
    'e_door_p': ((-4.5, -2.9, EYE_IN), (-8.0, -2.9, 1.75), 'p', 82),
    # لقطات قريبة للتحقق من التفاصيل فقط (ليست من الصور الخمس)
    'zz_um': ((5.2, -2.0, F + 1.45), (6.17, -2.0, F + 1.25), 's', 40),
    'zz_miz': ((-6.2, -1.9, F + 1.7), (-7.7, -1.9, F + 1.65), 's', 50),
    'zz_phone': ((5.2, -9.0, F + 1.4), (5.77, -9.41, F + 0.78), 's', 40),
    'zz_name': ((13.6, -20.0, 1.65), (13.6, -14.0, 2.0), 's', 30),
}


def camera(name, loc, target, orient, vfov):
    cd = bpy.data.cameras.new(name)
    cd.sensor_fit = 'VERTICAL'
    cd.angle_y = math.radians(vfov)
    cd.clip_start = 0.05
    cd.clip_end = 400
    ob = bpy.data.objects.new(name, cd)
    coll('cams').objects.link(ob)
    ob.location = loc
    aim(ob, target)
    return ob


def render_setup(samples):
    scene.render.engine = 'CYCLES'
    cy = scene.cycles
    cy.device = 'CPU'
    cy.samples = samples
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.02
    cy.use_denoising = True
    try:
        cy.denoiser = 'OPENIMAGEDENOISE'
    except TypeError:
        pass
    cy.max_bounces = 6
    cy.diffuse_bounces = 3
    cy.glossy_bounces = 3
    cy.transparent_max_bounces = 24
    cy.transmission_bounces = 4
    cy.sample_clamp_indirect = 4.0
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.blur_glossy = 1.0
    cy.use_light_tree = True
    scene.render.film_transparent = False
    vt = [e.identifier for e in scene.view_settings.bl_rna.properties['view_transform'].enum_items]
    want = arg('--view', 'AgX')
    scene.view_settings.view_transform = want if want in vt else 'AgX'
    try:
        scene.view_settings.look = arg('--look', 'AgX - Medium High Contrast')
    except TypeError:
        pass
    scene.view_settings.exposure = float(arg('--exposure', 0.0))
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_depth = '8'
    print('view transforms:', vt)


def export_glb(path):
    """الهندسة كما هي إلى GLB: بلا أضواء ولا صور (الأسلوب والألوان في three.js بأسماء الخامات)."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for ob in list(bpy.data.objects):
        if ob.type == 'LIGHT' or ob.name.startswith('هالة'):
            bpy.data.objects.remove(ob)
    # النماذج المستوردة الثقيلة (نبات بمليوني مثلث) تُخفف لتدخل ميزانية الجوال
    for ob in bpy.data.objects:
        if ob.type == 'MESH':
            tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
            if tris > 200_000:
                d = ob.modifiers.new('تخفيف', 'DECIMATE')
                d.ratio = 30_000 / tris
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_lights=False,
                              export_cameras=False, export_image_format='NONE', export_yup=True,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6)
    print('✓ exported', path, os.path.getsize(path) // 1024, 'KB')


def main():
    materials()
    world()
    g = Geo()
    site(g)
    facades(g)
    entrance_portal(g)
    interiors(g)
    g.build()
    uplights()
    props()
    chars()
    if arg('--export'):
        export_glb(os.path.join(ROOT, arg('--export')))
        return
    out = os.path.join(ROOT, arg('--out', 'preview'))
    os.makedirs(out, exist_ok=True)
    if arg('--save'):
        d = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
        os.makedirs(d, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d, 'rasin.blend'))
    shots = arg('--shots', '')
    if not shots:
        return
    render_setup(int(arg('--samples', 96)))
    scale = float(arg('--scale', 1.0))
    names = list(SHOTS) if shots == 'all' else shots.split(',')
    suffix = arg('--tag', '')
    for nm in names:
        loc, tgt, orient, fov = SHOTS[nm]
        cam = camera(nm, loc, tgt, orient, fov)
        scene.camera = cam
        w, h = {'p': (1080, 1920), 'l': (1920, 1080), 's': (1000, 1000)}[orient]
        scene.render.resolution_x, scene.render.resolution_y = int(w * scale), int(h * scale)
        scene.render.filepath = os.path.join(out, f'{nm}{suffix}.png')
        bpy.ops.render.render(write_still=True)
        print('✓ rendered', nm)


main()
