"""أدوات مشتركة لبناء رَصين في Blender: الإحداثيات، الهندسة المشطوفة، الخامات.

كل الهندسة تُبنى بإحداثيات العالم مباشرة (الكائن عند الأصل)، فتُحسب UV بالمتر
بإسقاط صندوقي، وتتكرر الخامات بمقاسها الحقيقي. هذه UV0 للخامات؛ ويضاف UV1
للخبز لاحقًا عند التصدير.
"""
import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
CACHE = os.path.join(HERE, 'cache')
GEN = os.path.join(HERE, 'textures')  # صور مولّدة (شاشة الجوال، اللوحات)


# ───────── الإحداثيات ─────────
# building.json: x من الغرب للشرق، y من الشمال للجنوب، بالمتر.
# Blender: X شرقًا، Y شمالًا، مركز الموقع (80×60) عند الأصل.
def S(sx, sy):
    """نقطة على مخطط الموقع A-100 → Blender (X, Y)."""
    return (sx - 40.0, 30.0 - sy)


def B(bx, by):
    """نقطة على مخطط المبنى A-101 (أصله على الموقع 20،14) → Blender (X, Y)."""
    return (bx - 20.0, 16.0 - by)


FLOOR = 0.15     # منسوب أرضية الدور الأرضي فوق الساحة
FH = 4.0         # ارتفاع الطابق
CEIL = 3.6       # ارتفاع السقف المعلق داخل الدور الأرضي


# ───────── المجموعات ─────────
def coll(name):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    return c


# ───────── الهندسة المتراكمة ─────────
class Geo:
    """يجمع الأشكال في bmesh واحد لكل (مجموعة، خامة)، فيقل عدد الكائنات."""

    def __init__(self):
        self.bms = {}

    def bm(self, c, m):
        key = (c, m)
        if key not in self.bms:
            self.bms[key] = bmesh.new()
        return self.bms[key]

    def _bevel(self, bm, verts, w, seg=2):
        if w <= 0:
            return
        es = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=es, offset=w, segments=seg, profile=0.5,
                        affect='EDGES', clamp_overlap=True)

    def box(self, c, m, x0, y0, z0, x1, y1, z1, bev=0.012, seg=2, mat=None):
        """صندوق محوري مشطوف الحواف. mat: مصفوفة تحويل اختيارية حول مركزه."""
        bm = self.bm(c, m)
        sx, sy, sz = abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)
        if min(sx, sy, sz) <= 1e-5:
            return
        ctr = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
        vs = bmesh.ops.create_cube(bm, size=1.0)['verts']
        for v in vs:
            p = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
            if mat is not None:
                p = mat @ p
            v.co = ctr + p
        self._bevel(bm, vs, min(bev, min(sx, sy, sz) * 0.45), seg)

    def obox(self, c, m, ctr, size, rot_z=0.0, rot_x=0.0, rot_y=0.0, bev=0.012, seg=2):
        """صندوق مدار حول مركزه (بالراديان)."""
        R = (Matrix.Rotation(rot_z, 3, 'Z') @ Matrix.Rotation(rot_y, 3, 'Y')
             @ Matrix.Rotation(rot_x, 3, 'X'))
        h = [s / 2 for s in size]
        self.box(c, m, ctr[0] - h[0], ctr[1] - h[1], ctr[2] - h[2],
                 ctr[0] + h[0], ctr[1] + h[1], ctr[2] + h[2], bev=bev, seg=seg, mat=R)

    def cyl(self, c, m, x, y, z0, z1, r, seg=24, r2=None, bev=0.0, axis='Z', cap=True):
        bm = self.bm(c, m)
        h = z1 - z0
        res = bmesh.ops.create_cone(bm, cap_ends=cap, cap_tris=False, segments=seg,
                                    radius1=r, radius2=r if r2 is None else r2, depth=h)
        vs = res['verts']
        if axis == 'Z':
            M = Matrix.Translation((x, y, z0 + h / 2))
        elif axis == 'X':   # x,y هنا = (y, z) للمركز، z0..z1 على محور X
            M = Matrix.Translation((z0 + h / 2, x, y)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
        else:               # 'Y': x,y = (x, z)
            M = Matrix.Translation((x, z0 + h / 2, y)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
        bmesh.ops.transform(bm, matrix=M, verts=vs)
        if bev > 0:
            caps = [e for e in {e for v in vs for e in v.link_edges}
                    if len(e.link_faces) == 2 and abs(e.link_faces[0].normal.dot(e.link_faces[1].normal)) < 0.5]
            bmesh.ops.bevel(bm, geom=caps, offset=bev, segments=2, profile=0.5,
                            affect='EDGES', clamp_overlap=True)

    def torus(self, c, m, ctr, R, r, rot=None, seg=32, rseg=12):
        bm = self.bm(c, m)
        vs = []
        rings = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            ring = []
            for j in range(rseg):
                b = 2 * math.pi * j / rseg
                p = Vector(((R + r * math.cos(b)) * math.cos(a),
                            (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
                if rot is not None:
                    p = rot @ p
                v = bm.verts.new(Vector(ctr) + p)
                ring.append(v)
            rings.append(ring)
        for i in range(seg):
            for j in range(rseg):
                a, b = rings[i], rings[(i + 1) % seg]
                bm.faces.new((a[j], b[j], b[(j + 1) % rseg], a[(j + 1) % rseg]))

    def sphere(self, c, m, ctr, r, scale=(1, 1, 1), seg=24, rings=12):
        bm = self.bm(c, m)
        res = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
        for v in res['verts']:
            v.co = Vector((v.co.x * scale[0] + ctr[0], v.co.y * scale[1] + ctr[1], v.co.z * scale[2] + ctr[2]))

    def prism(self, c, m, pts, z0, z1, bev=0.01, seg=2):
        """مضلع أفقي (قائمة (x,y) عكس عقارب الساعة) مبثوق من z0 إلى z1."""
        bm = self.bm(c, m)
        bot = [bm.verts.new((x, y, z0)) for x, y in pts]
        top = [bm.verts.new((x, y, z1)) for x, y in pts]
        bm.faces.new(list(reversed(bot)))
        bm.faces.new(top)
        n = len(pts)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((bot[i], bot[j], top[j], top[i]))
        self._bevel(bm, bot + top, bev, seg)

    def quad(self, c, m, p0, p1, p2, p3):
        bm = self.bm(c, m)
        bm.faces.new([bm.verts.new(p) for p in (p0, p1, p2, p3)])

    def grid(self, c, m, fn, nu, nv, closed_u=False):
        """سطح وسيطي fn(u,v)→(x,y,z) بـ nu×nv نقطة."""
        bm = self.bm(c, m)
        rows = [[bm.verts.new(fn(i / (nu - 1), j / (nv - 1))) for j in range(nv)] for i in range(nu)]
        for i in range(nu - 1 + (1 if closed_u else 0)):
            a, b = rows[i], rows[(i + 1) % nu]
            for j in range(nv - 1):
                bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))

    def build(self, sharp_deg=40, uv_scale=1.0):
        objs = []
        for (c, m), bm in self.bms.items():
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
            bm.normal_update()
            uv = bm.loops.layers.uv.verify()
            for f in bm.faces:
                n = f.normal
                ax = max(range(3), key=lambda i: abs(n[i]))
                for l in f.loops:
                    co = l.vert.co
                    if ax == 0:
                        l[uv].uv = (co.y * (1 if n.x > 0 else -1) * uv_scale, co.z * uv_scale)
                    elif ax == 1:
                        l[uv].uv = (co.x * (-1 if n.y > 0 else 1) * uv_scale, co.z * uv_scale)
                    else:
                        l[uv].uv = (co.x * uv_scale, co.y * uv_scale)
            name = f'{c}.{m}'
            me = bpy.data.meshes.new(name)
            bm.to_mesh(me)
            bm.free()
            me.shade_smooth()
            me.set_sharp_from_angle(angle=math.radians(sharp_deg))
            ob = bpy.data.objects.new(name, me)
            coll(c).objects.link(ob)
            me.materials.append(MAT[m] if isinstance(m, str) else m)
            objs.append(ob)
        self.bms = {}
        return objs


def img_plane(name, c, mat, p0, p1, p2, p3):
    """مستطيل بصورة كاملة (UV من 0 إلى 1): p0 أسفل يسار، p1 أسفل يمين، p2 أعلى يمين."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([p0, p1, p2, p3], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(name='UVMap')
    for i, l in enumerate(me.loops):
        uv.data[i].uv = [(0, 0), (1, 0), (1, 1), (0, 1)][l.vertex_index]
    ob = bpy.data.objects.new(name, me)
    coll(c).objects.link(ob)
    me.materials.append(MAT[mat] if isinstance(mat, str) else mat)
    return ob


# ───────── الخامات ─────────
MAT = {}


def _img(path, colorspace='sRGB'):
    im = bpy.data.images.load(path, check_existing=True)
    im.colorspace_settings.name = colorspace
    return im


def _use_nodes(m):
    try:
        m.use_nodes = True   # في Blender 5 العقد مفعلة دائمًا
    except AttributeError:
        pass


def _new(name):
    m = bpy.data.materials.new(name)
    _use_nodes(m)
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != 'OUTPUT_MATERIAL':
            nt.nodes.remove(n)
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs[0], nt.nodes['Material Output'].inputs[0])
    MAT[name] = m
    return m, nt, bsdf


def pbr(name, tex=None, tile=1.0, tint=(1, 1, 1), value=1.0, sat=1.0, rough=None, rough_mul=1.0,
        rough_add=0.0, metal=0.0, normal=1.0, base=(0.8, 0.8, 0.8), spec=0.5, coat=0.0, rot=0.0):
    """خامة PBR. tex: معرّف Poly Haven في cache/tex؛ tile: مقاس تكرار الصورة بالمتر."""
    m, nt, bsdf = _new(name)
    N, L = nt.nodes, nt.links
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Specular IOR Level'].default_value = spec
    if coat:
        bsdf.inputs['Coat Weight'].default_value = coat
        bsdf.inputs['Coat Roughness'].default_value = 0.08
    if tex:
        d = os.path.join(CACHE, 'tex', tex)
        tc = N.new('ShaderNodeTexCoord')
        mp = N.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (1 / tile, 1 / tile, 1 / tile)
        mp.inputs['Rotation'].default_value = (0, 0, rot)
        L.new(tc.outputs['UV'], mp.inputs[0])

        def t(mapname, cs):
            p = os.path.join(d, mapname + '.jpg')
            if not os.path.exists(p):
                return None
            n = N.new('ShaderNodeTexImage')
            n.image = _img(p, cs)
            L.new(mp.outputs[0], n.inputs[0])
            return n
        dif = t('Diffuse', 'sRGB')
        hsv = N.new('ShaderNodeHueSaturation')
        hsv.inputs['Saturation'].default_value = sat
        hsv.inputs['Value'].default_value = value
        L.new(dif.outputs[0], hsv.inputs['Color'])
        mix = N.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1.0
        L.new(hsv.outputs[0], mix.inputs[6])
        mix.inputs[7].default_value = (*tint, 1)
        L.new(mix.outputs[2], bsdf.inputs['Base Color'])
        r = t('Rough', 'Non-Color')
        if r and rough is None:
            mr = N.new('ShaderNodeMath')
            mr.operation = 'MULTIPLY_ADD'
            mr.use_clamp = True
            mr.inputs[1].default_value = rough_mul
            mr.inputs[2].default_value = rough_add
            L.new(r.outputs[0], mr.inputs[0])
            L.new(mr.outputs[0], bsdf.inputs['Roughness'])
        else:
            bsdf.inputs['Roughness'].default_value = 0.5 if rough is None else rough
        nm = t('nor_gl', 'Non-Color')
        if nm and normal > 0:
            nn = N.new('ShaderNodeNormalMap')
            nn.inputs['Strength'].default_value = normal
            L.new(nm.outputs[0], nn.inputs['Color'])
            L.new(nn.outputs[0], bsdf.inputs['Normal'])
    else:
        bsdf.inputs['Base Color'].default_value = (*base, 1)
        bsdf.inputs['Roughness'].default_value = 0.5 if rough is None else rough
    return m


def emit(name, color, strength, base=(0.02, 0.02, 0.02)):
    m, nt, bsdf = _new(name)
    bsdf.inputs['Base Color'].default_value = (*base, 1)
    bsdf.inputs['Emission Color'].default_value = (*color, 1)
    bsdf.inputs['Emission Strength'].default_value = strength
    bsdf.inputs['Roughness'].default_value = 0.4
    return m


def image_mat(name, path, strength=0.0, rough=0.4, emissive=True):
    """صورة مولّدة (لوحة، شاشة). إن كانت مضيئة تُستخدم الصورة لونًا وانبعاثًا."""
    m, nt, bsdf = _new(name)
    N, L = nt.nodes, nt.links
    n = N.new('ShaderNodeTexImage')
    n.image = _img(path)
    n.extension = 'CLIP'
    L.new(n.outputs[0], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = rough
    if emissive:
        L.new(n.outputs[0], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = strength
    return m


def glass(name, tint=(0.30, 0.36, 0.38), alpha=0.82, rough=0.03):
    """زجاج رقيق: شفافية ملونة + انعكاس فرينل. يُعرض في الويب بشفافية وانعكاس بيئة."""
    m = bpy.data.materials.new(name)
    _use_nodes(m)
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    for n in list(N):
        if n.type != 'OUTPUT_MATERIAL':
            N.remove(n)
    tr = N.new('ShaderNodeBsdfTransparent')
    tr.inputs[0].default_value = (*tint, 1)
    gl = N.new('ShaderNodeBsdfGlossy')
    gl.inputs['Roughness'].default_value = rough
    gl.inputs['Color'].default_value = (1, 1, 1, 1)
    fr = N.new('ShaderNodeFresnel')
    fr.inputs['IOR'].default_value = 1.52
    dk = N.new('ShaderNodeBsdfDiffuse')
    dk.inputs[0].default_value = (0.006, 0.008, 0.009, 1)
    a = N.new('ShaderNodeMixShader')
    a.inputs[0].default_value = 1.0 - alpha   # alpha = العتامة
    L.new(dk.outputs[0], a.inputs[1])
    L.new(tr.outputs[0], a.inputs[2])
    b = N.new('ShaderNodeMixShader')
    L.new(fr.outputs[0], b.inputs[0])
    L.new(a.outputs[0], b.inputs[1])
    L.new(gl.outputs[0], b.inputs[2])
    L.new(b.outputs[0], N['Material Output'].inputs[0])
    MAT[name] = m
    return m


def mesh_fence(name, color=(0.05, 0.055, 0.06), pitch=(0.0762, 0.0127), wire=0.0040):
    """شبك مضاد للتسلق (358): أسلاك رأسية كل 76 مم وأفقية كل 12.7 مم، بقناع شفافية."""
    m, nt, bsdf = _new(name)
    N, L = nt.nodes, nt.links
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Metallic'].default_value = 0.6
    bsdf.inputs['Roughness'].default_value = 0.45
    tc = N.new('ShaderNodeTexCoord')
    sep = N.new('ShaderNodeSeparateXYZ')
    L.new(tc.outputs['UV'], sep.inputs[0])

    def stripe(inp, p, w):
        d = N.new('ShaderNodeMath'); d.operation = 'DIVIDE'; d.inputs[1].default_value = p
        L.new(inp, d.inputs[0])
        f = N.new('ShaderNodeMath'); f.operation = 'FRACT'; L.new(d.outputs[0], f.inputs[0])
        lt = N.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = w / p
        L.new(f.outputs[0], lt.inputs[0])
        return lt.outputs[0]
    a = stripe(sep.outputs[0], pitch[0], wire)
    b = stripe(sep.outputs[1], pitch[1], wire * 0.8)
    mx = N.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'
    L.new(a, mx.inputs[0]); L.new(b, mx.inputs[1])
    # بعيدًا تتداخل الأسلاك: نرفع التغطية قليلًا حتى لا يتلألأ الشبك
    cov = N.new('ShaderNodeMath'); cov.operation = 'MAXIMUM'; cov.inputs[1].default_value = 0.07
    L.new(mx.outputs[0], cov.inputs[0])
    L.new(cov.outputs[0], bsdf.inputs['Alpha'])
    MAT[name] = m
    return m


def kelvin(k):
    """لون تقريبي لدرجة حرارة لون (K) بـ RGB خطي."""
    t = k / 100.0
    if t <= 66:
        r = 255; g = 99.4708025861 * math.log(t) - 161.1195681661
        b = 0 if t <= 19 else 138.5177312231 * math.log(t - 10) - 305.0447927307
    else:
        r = 329.698727446 * ((t - 60) ** -0.1332047592); g = 288.1221695283 * ((t - 60) ** -0.0755148492); b = 255
    c = [max(0, min(255, v)) / 255 for v in (r, g, b)]
    return tuple(v ** 2.2 for v in c)


# ───────── الأضواء ─────────
def light(name, kind, loc, power, color=(1, 1, 1), rot=(0, 0, 0), size=0.1, size_y=None,
          spot=math.radians(60), blend=0.4, c='lights', shadow_soft=None):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = power
    ld.color = color
    if kind == 'AREA':
        if size_y:
            ld.shape = 'RECTANGLE'; ld.size = size; ld.size_y = size_y
        else:
            ld.shape = 'DISK'; ld.size = size
    elif kind in ('POINT', 'SPOT'):
        ld.shadow_soft_size = size if shadow_soft is None else shadow_soft
        if kind == 'SPOT':
            ld.spot_size = spot
            ld.spot_blend = blend
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    ob.rotation_euler = rot
    coll(c).objects.link(ob)
    return ob


def aim(ob, target):
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
