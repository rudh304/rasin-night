"""أم ورق ومِزلاج: مجسمان حقيقيان بملامح reference/characters.html.

يُبنى كل منهما في إحداثياته المحلية (الوجه نحو ‎-Y‎، القاعدة على z=0)،
ثم يوضع بمصفوفة واحدة في مكانه.
"""
import math
import os

import bpy
from mathutils import Matrix, Vector

from common import GEN, MAT, Geo, _new, coll, image_mat, img_plane, pbr


def materials():
    pbr('ch_beige', None, base=(0.62, 0.55, 0.43), rough=0.42)
    pbr('ch_beige_dk', None, base=(0.40, 0.35, 0.27), rough=0.5)
    pbr('ch_gold', None, base=(0.93, 0.68, 0.25), metal=1.0, rough=0.25)
    pbr('ch_brass', None, base=(0.78, 0.55, 0.22), metal=1.0, rough=0.3)
    pbr('ch_cheek', None, base=(0.85, 0.35, 0.30), rough=0.6)
    pbr('ch_paper', None, base=(0.86, 0.85, 0.80), rough=0.8)
    pbr('ch_slot', None, base=(0.02, 0.02, 0.02), rough=0.7)
    pbr('ch_cream', None, base=(0.80, 0.70, 0.50), rough=0.6)
    pbr('ch_black', None, base=(0.012, 0.012, 0.012), rough=0.55)
    pbr('ch_wood', 'walnut_veneer', tile=1.2, tint=(1.0, 0.82, 0.66), value=0.85, sat=0.8, rough_mul=1.0, rot=math.pi / 2)
    pbr('ch_wood_dk', 'walnut_veneer', tile=1.2, tint=(0.55, 0.38, 0.26), value=0.8, rot=math.pi / 2)
    pbr('ch_porcelain', None, base=(0.85, 0.83, 0.78), rough=0.15)
    image_mat('ch_eyes', os.path.join(GEN, 'printer_eyes.png'), strength=1.6, rough=0.12)
    _shayla()
    _shmagh()


def _shayla():
    """شيلة عنابية مشجّرة (#8A3040) بورود وردية صغيرة."""
    m, nt, bsdf = _new('ch_shayla')
    N, L = nt.nodes, nt.links
    bsdf.inputs['Roughness'].default_value = 0.85
    bsdf.inputs['Sheen Weight'].default_value = 0.6
    tc = N.new('ShaderNodeTexCoord')
    vor = N.new('ShaderNodeTexVoronoi')
    vor.inputs['Scale'].default_value = 26.0
    vor.inputs['Randomness'].default_value = 0.6
    L.new(tc.outputs['UV'], vor.inputs['Vector'])
    ramp = N.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.interpolation = 'CONSTANT'
    cr.elements[0].position = 0.0
    cr.elements[0].color = (0.85, 0.62, 0.22, 1)     # قلب الوردة
    cr.elements[1].position = 0.10
    cr.elements[1].color = (0.80, 0.45, 0.50, 1)     # بتلات
    e = cr.elements.new(0.24)
    e.color = (0.255, 0.030, 0.050, 1)               # العنابي
    L.new(vor.outputs['Distance'], ramp.inputs[0])
    L.new(ramp.outputs[0], bsdf.inputs['Base Color'])


def _shmagh():
    """شماغ أبيض بمعينات حمراء."""
    m, nt, bsdf = _new('ch_shmagh')
    N, L = nt.nodes, nt.links
    bsdf.inputs['Roughness'].default_value = 0.8
    bsdf.inputs['Sheen Weight'].default_value = 0.5
    tc = N.new('ShaderNodeTexCoord')
    mp = N.new('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value = (0, 0, math.radians(45))
    mp.inputs['Scale'].default_value = (16, 16, 16)
    L.new(tc.outputs['UV'], mp.inputs[0])
    sep = N.new('ShaderNodeSeparateXYZ')
    L.new(mp.outputs[0], sep.inputs[0])

    def tri(inp):
        f = N.new('ShaderNodeMath'); f.operation = 'FRACT'; L.new(inp, f.inputs[0])
        s = N.new('ShaderNodeMath'); s.operation = 'SUBTRACT'; s.inputs[1].default_value = 0.5; L.new(f.outputs[0], s.inputs[0])
        a = N.new('ShaderNodeMath'); a.operation = 'ABSOLUTE'; L.new(s.outputs[0], a.inputs[0])
        return a.outputs[0]
    # بعد التدوير 45° تصبح المربعات معينات؛ الحمراء في مربع من كل أربعة
    ax, ay = tri(sep.outputs[0]), tri(sep.outputs[1])
    mx = N.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'
    L.new(ax, mx.inputs[0]); L.new(ay, mx.inputs[1])
    lt = N.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = 0.2
    L.new(mx.outputs[0], lt.inputs[0])
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    L.new(lt.outputs[0], mix.inputs['Factor'])
    mix.inputs[6].default_value = (0.82, 0.80, 0.76, 1)
    mix.inputs[7].default_value = (0.55, 0.06, 0.05, 1)
    L.new(mix.outputs[2], bsdf.inputs['Base Color'])


def _place(objs, M, name):
    for ob in objs:
        ob.matrix_world = M @ ob.matrix_world
        ob.name = f'{name}.{ob.name.split(".", 1)[-1]}'


def _tube(g, c, m, pts, r, seg=10):
    """أنبوب رفيع على مسار نقاط (للحواف الذهبية والعقال والسلسال)."""
    n = len(pts)

    def fn(u, v):
        i = min(int(u * (n - 1)), n - 2)
        t = u * (n - 1) - i
        p = pts[i].lerp(pts[i + 1], t)
        d = (pts[i + 1] - pts[i]).normalized()
        a = d.orthogonal().normalized()
        b = d.cross(a)
        ang = v * 2 * math.pi
        return p + (a * math.cos(ang) + b * math.sin(ang)) * r
    g.grid(c, m, fn, max(n * 3, 12), seg)


# ───────────────────── أم ورق ─────────────────────
def um_waraq(M, c='chars'):
    """طابعة بيج من التسعينات، عرضها 50 سم، بشيلة ونظارة بسلسال وعينين على شاشتها."""
    g = Geo()
    W, D = 0.50, 0.40
    # الجسم والغطاء
    g.box(c, 'ch_beige', -W / 2, -D / 2, 0.0, W / 2, D / 2, 0.165, bev=0.03, seg=3)
    g.box(c, 'ch_beige', -0.23, -0.15, 0.16, 0.23, D / 2 - 0.02, 0.235, bev=0.03, seg=3)
    g.box(c, 'ch_beige_dk', -W / 2 - 0.002, -D / 2 + 0.03, 0.0, W / 2 + 0.002, D / 2 - 0.03, 0.012, bev=0.004)
    # الشاشة (العينان) بإطار غامق
    g.box(c, 'ch_slot', -0.165, -D / 2 - 0.006, 0.083, 0.165, -D / 2 + 0.01, 0.152, bev=0.008)
    # الفم: فتحة الورق، وورقة قصيرة تخرج منها
    g.box(c, 'ch_slot', -0.18, -D / 2 - 0.004, 0.038, 0.18, -D / 2 + 0.02, 0.052, bev=0.004)
    g.box(c, 'ch_paper', -0.1, -D / 2 - 0.045, 0.043, 0.1, -D / 2 + 0.01, 0.0455, bev=0.0)
    # ورق الإدخال واقف خلفها
    g.obox(c, 'ch_paper', (0, D / 2 - 0.05, 0.31), (0.30, 0.004, 0.17), rot_x=math.radians(-14), bev=0.0)
    g.obox(c, 'ch_beige', (0, D / 2 - 0.035, 0.27), (0.34, 0.02, 0.11), rot_x=math.radians(-14), bev=0.008)
    # الخدان
    for sx in (-1, 1):
        g.cyl(c, 'ch_cheek', sx * 0.205, 0.10, -D / 2 - 0.004, -D / 2 + 0.002, 0.018, seg=20, axis='Y')
    # النظارة: حلقتان ذهبيتان أمام الشاشة وجسر، وسلسال يتدلى
    rx = Matrix.Rotation(math.pi / 2, 3, 'X')
    for sx in (-1, 1):
        g.torus(c, 'ch_gold', (sx * 0.075, -D / 2 - 0.018, 0.118), 0.050, 0.0055, rot=rx, seg=40, rseg=10)
    _tube(g, c, 'ch_gold', [Vector((-0.026, -D / 2 - 0.018, 0.128)), Vector((0, -D / 2 - 0.022, 0.134)),
                            Vector((0.026, -D / 2 - 0.018, 0.128))], 0.004)
    chain = []
    for i in range(25):
        t = i / 24
        x = -0.125 + 0.25 * t
        z = 0.118 - 0.085 * math.sin(math.pi * t) ** 0.9
        y = -D / 2 - 0.02 - 0.012 * math.sin(math.pi * t)
        chain.append(Vector((x, y, z)))
    _tube(g, c, 'ch_gold', chain, 0.0022, seg=6)
    # الشيلة: غطاء رأس ملتصق بالجسم يلف أعلاه وجانبيه وظهره بلا فراغ، يؤطر الوجه،
    # ويلتقي طرفاه في عقدة صغيرة أسفل الوجه
    gap = 0.008                          # القماش فوق الجسم مباشرة
    hw, top = W / 2 + gap, 0.235 + gap   # عرض الجسم، وأعلى الغطاء العلوي
    yf, yb = -D / 2 + 0.004, D / 2 + gap

    def profile(u):
        """مقطع عرضي مربع مستدير (superellipse) يتبع الجسم: من أسفل اليسار فوق الرأس إلى أسفل اليمين."""
        a = math.pi * (1 - u)
        ca, sa = math.cos(a), math.sin(a)
        x = hw * math.copysign(abs(ca) ** 0.3, ca)
        z = 0.004 + (top - 0.004) * sa ** 0.3
        return x, z, sa

    def shayla(u, v):
        x, z, sa = profile(u)
        # ثنيات ناعمة صغيرة: قماش لا صندوق
        fold = 0.004 * math.sin(u * 23 + v * 3.0) + 0.002 * math.sin(u * 57)
        x += math.copysign(fold, x)
        z += fold * sa
        if v <= 0.82:
            return (x, yf + (yb - yf) * v / 0.82, z)
        # الظهر: ينغلق نحو منتصف الخلف فيلف الجسم كاملًا
        k = (v - 0.82) / 0.18
        return (x * (1 - 0.92 * k), yb + 0.004 * math.sin(math.pi * k), z + (0.06 - z) * 0.92 * k)
    g.grid(c, 'ch_shayla', shayla, 72, 22)
    # حافة أمامية ملفوفة بخط ذهبي (#E1B04F)
    edge = [Vector(shayla(i / 48, 0.0)) + Vector((0, -0.004, 0)) for i in range(49)]
    _tube(g, c, 'ch_gold', edge, 0.009, seg=12)
    # الطرفان يلتفان تحت الوجه ويُعقدان في المنتصف، مع ذيلين قصيرين
    for sx in (-1, 1):
        end = [Vector((sx * (hw - 0.01), yf - 0.004, 0.02)), Vector((sx * 0.16, -D / 2 - 0.02, 0.018)),
               Vector((sx * 0.05, -D / 2 - 0.032, 0.02)), Vector((sx * 0.012, -D / 2 - 0.036, 0.022))]
        _tube(g, c, 'ch_shayla', end, 0.014, seg=12)
        tail = [Vector((sx * 0.01, -D / 2 - 0.04, 0.02)), Vector((sx * 0.035, -D / 2 - 0.052, 0.012)),
                Vector((sx * 0.055, -D / 2 - 0.06, 0.004))]
        _tube(g, c, 'ch_shayla', tail, 0.011, seg=10)
    g.sphere(c, 'ch_shayla', (0, -D / 2 - 0.038, 0.022), 0.022, scale=(1.2, 0.9, 1.0), seg=20, rings=12)
    objs = g.build(sharp_deg=60)
    objs.append(img_plane('عينا_أم_ورق', c, 'ch_eyes', (-0.15, -D / 2 - 0.0075, 0.090), (0.15, -D / 2 - 0.0075, 0.090),
                          (0.15, -D / 2 - 0.0075, 0.145), (-0.15, -D / 2 - 0.0075, 0.145)))
    for ob in objs:
        if ob.name.endswith('ch_shayla'):
            s = ob.modifiers.new('سماكة', 'SOLIDIFY')
            s.thickness = 0.012
            s.offset = 1.0
    # فنجال قهوة بجانبها
    g2 = Geo()
    g2.cyl(c, 'ch_porcelain', 0.36, -0.08, 0.0, 0.05, 0.026, r2=0.034, seg=28)
    g2.cyl(c, 'ch_gold', 0.36, -0.08, 0.044, 0.05, 0.0345, seg=28, cap=False)
    objs += g2.build()
    _place(objs, M, 'أم_ورق')
    return objs


# ───────────────────── مِزلاج ─────────────────────
def mizlaj(M, c='chars'):
    """باب خشبي منقوش مقوّس 2.2 م بشماغ وعقال، حواجب وشارب ولحية بيضاء، وحلقته أنفه.

    محليًا: عرض الباب على X، ارتفاعه على Z، سماكته على Y، والوجه نحو ‎-Y‎.
    """
    g = Geo()
    Wd, T = 0.96, 0.09
    R = Wd / 2
    Zs = 2.2 - R  # بداية القوس

    def outline(n_arc=28):
        pts = [(-R, 0.0), (R, 0.0), (R, Zs)]
        for i in range(1, n_arc):
            a = math.pi * i / n_arc
            pts.append((R * math.cos(a), Zs + R * math.sin(a)))
        pts.append((-R, Zs))
        return pts

    # اللوح: مضلع في XZ مبثوق على Y — نبنيه في XY ثم ندوّره
    def door_prism(m, pts, y0, y1, bev):
        sub = Geo()
        sub.prism(c, m, pts, y0, y1, bev=bev, seg=2)
        objs = sub.build(sharp_deg=50)
        rot = Matrix.Rotation(math.pi / 2, 4, 'X')  # (x,y,z) → (x,-z,y)
        for ob in objs:
            ob.data.transform(rot)
        return objs

    objs = []
    objs += door_prism('ch_wood', outline(), -T / 2, T / 2, 0.012)
    # إطار بارز على الوجه الأمامي يتبع الحافة
    o = outline(36)
    fr = []
    for i in range(len(o)):
        fr.append(Vector((o[i][0] * 0.93, -T / 2 - 0.006, 0.06 + o[i][1] * 0.965)))
    fr.append(fr[0])
    _tube(g, c, 'ch_wood_dk', fr, 0.014, seg=8)
    # خطوط الألواح الرأسية
    for x in (-0.24, 0.0, 0.24):
        top = Zs + math.sqrt(max(R * R - x * x, 0)) - 0.12
        g.box(c, 'ch_wood_dk', x - 0.006, -T / 2 - 0.004, 0.10, x + 0.006, -T / 2 + 0.002, top, bev=0.002)
    # شريطان نحاسيان ومعينان بينهما
    for z in (0.34, 0.66):
        g.box(c, 'ch_brass', -R + 0.02, -T / 2 - 0.012, z - 0.035, R - 0.02, T / 2 + 0.012, z + 0.035, bev=0.008)
        for x in (-R + 0.06, R - 0.06):
            g.cyl(c, 'ch_brass', x, z, -T / 2 - 0.03, -T / 2 - 0.01, 0.014, seg=14, axis='Y')
    for cx in (-0.13, 0.13):
        dx, dz = 0.075, 0.10
        V = [(dx, 0), (0, dz), (-dx, 0), (0, -dz)]
        for k in range(4):
            (x1, z1), (x2, z2) = V[k], V[(k + 1) % 4]
            ux, uz = x2 - x1, z2 - z1
            ln = math.hypot(ux, uz)
            g.obox(c, 'ch_brass', (cx + (x1 + x2) / 2, -T / 2 - 0.012, 0.5 + (z1 + z2) / 2),
                   (ln + 0.012, 0.012, 0.014), rot_y=math.atan2(-uz, ux), bev=0.003)
    # الوجه
    fz = 1.66
    # عينان مغمضتان: قوسان غامقان
    for sx in (-1, 1):
        arc = [Vector((sx * 0.17 + 0.075 * math.cos(math.pi * (1 - i / 12)), -T / 2 - 0.008,
                       fz - 0.025 * math.sin(math.pi * (1 - i / 12)))) for i in range(13)]
        _tube(g, c, 'ch_black', arc, 0.011, seg=8)
        # حاجب كريمي سميك
        brow = [Vector((sx * 0.17 + 0.10 * math.cos(math.pi * (1 - i / 12)), -T / 2 - 0.012,
                        fz + 0.11 + 0.035 * math.sin(math.pi * (1 - i / 12)))) for i in range(13)]
        _tube(g, c, 'ch_cream', brow, 0.024, seg=10)
    # الأنف: زر نحاسي وحلقة
    g.cyl(c, 'ch_brass', 0.0, fz - 0.14, -T / 2 - 0.035, -T / 2, 0.03, seg=24, axis='Y')
    g.torus(c, 'ch_brass', (0.0, -T / 2 - 0.05, fz - 0.235), 0.085, 0.016,
            rot=Matrix.Rotation(math.pi / 2, 3, 'X'), seg=40, rseg=12)
    # الشارب: فصّان كريميان ينحنيان للأعلى عند الطرفين
    mz = fz - 0.37
    for sx in (-1, 1):
        pts = []
        for i in range(17):
            t = i / 16
            x = sx * (0.02 + 0.30 * t)
            z = mz + 0.06 * math.sin(math.pi * t) * (1 - 0.3 * t) + 0.07 * t ** 3
            pts.append(Vector((x, -T / 2 - 0.02, z)))
        for i, p in enumerate(pts):
            rr = 0.045 * math.sin(math.pi * (0.15 + 0.85 * i / 16)) + 0.008
            g.sphere(c, 'ch_cream', p, rr, scale=(1.4, 0.55, 1.0), seg=14, rings=8)
    # اللحية: كتلة كريمية مدببة تحت الشارب
    # اللحية: كتلة منحوتة مستديرة تحت الشارب (لا مثلث)، وخصلتان تكملان استدارتها
    g.sphere(c, 'ch_cream', (0, -T / 2 - 0.01, mz - 0.14), 0.1, scale=(1.45, 0.45, 1.4), seg=32, rings=18)
    for sx in (-1, 1):
        g.sphere(c, 'ch_cream', (sx * 0.09, -T / 2 - 0.006, mz - 0.075), 0.072, scale=(1.0, 0.42, 1.0), seg=24, rings=14)
    g.sphere(c, 'ch_cream', (0, -T / 2 - 0.008, mz - 0.25), 0.06, scale=(1.0, 0.45, 1.2), seg=24, rings=14)

    # الشماغ: ينسدل على القوس من الأمام والخلف، ويترك الوجه
    path = []
    for i in range(16):  # الجانب الأيسر صاعدًا
        path.append((-R, 0.98 + (Zs - 0.98) * i / 15))
    for i in range(1, 40):
        a = math.pi * (1 - i / 40)
        path.append((R * math.cos(a), Zs + R * math.sin(a)))
    for i in range(16):
        path.append((R, Zs - (Zs - 0.98) * i / 15))
    n = len(path)

    def normal_at(i):
        a = Vector((*path[max(i - 1, 0)], 0)); b = Vector((*path[min(i + 1, n - 1)], 0))
        d = (b - a).normalized()
        return Vector((-d.y, d.x, 0))  # للخارج (المسار مع عقارب الساعة من اليسار)

    def inset(i):
        x, z = path[i]
        top = max(0.0, (z - Zs) / R)
        return 0.15 + 0.24 * top ** 1.5  # جبهة عريضة في الأعلى، شريط عريض على الجانبين

    E = T / 2 + 0.012

    def shmagh(u, v):
        i = min(int(u * (n - 1)), n - 1)
        x, z = path[i]
        nx = normal_at(i)
        hang = max(0.0, (Zs - z) / (Zs - 1.12))  # ينسدل وينفرج عن حافة الباب كلما نزل
        out = 0.04 + 0.22 * hang ** 1.2 + 0.015 * math.sin(u * 47) * (0.3 + hang)
        w = inset(i)
        # v: 0 داخل الوجه الأمامي → الحافة → حول السماكة → الوجه الخلفي
        if v < 0.3:
            k = v / 0.3
            px = x - nx.x * w * (1 - k); pz = z - nx.y * w * (1 - k)
            return (px + nx.x * out * k, -E - 0.004 * (1 - k), pz + nx.y * out * k)
        if v < 0.7:
            k = (v - 0.3) / 0.4
            a = math.pi * k
            return (x + nx.x * (out + 0.02 * math.sin(a)), -E * math.cos(a), z + nx.y * (out + 0.02 * math.sin(a)))
        k = (v - 0.7) / 0.3
        px = x - nx.x * w * k * 0.8; pz = z - nx.y * w * k * 0.8
        return (px + nx.x * out * (1 - k), E, pz + nx.y * out * (1 - k))
    g.grid(c, 'ch_shmagh', shmagh, n, 22)
    # العقال: حبلان أسودان على القوس، أمامًا وخلفًا
    for off in (0.10, 0.16):
        for y in (-E - 0.012, E + 0.012):
            cord = []
            for i in range(0, 33):
                a = math.radians(160) - math.radians(140) * i / 32
                rr = R - off + 0.02
                cord.append(Vector((rr * math.cos(a), y, Zs + rr * math.sin(a) + 0.02)))
            _tube(g, c, 'ch_black', cord, 0.022, seg=10)
    objs += g.build(sharp_deg=55)
    for ob in objs:
        if ob.name.endswith('ch_shmagh'):
            s = ob.modifiers.new('سماكة', 'SOLIDIFY')
            s.thickness = 0.008
    _place(objs, M, 'مزلاج')
    return objs
