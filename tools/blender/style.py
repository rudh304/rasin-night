"""الأسلوب الفني (CHANGES-4 §12): عالم مرسوم أنيق بهوية كحلية، لا تصوير.

يستبدل خامات الصور بألوان صافية مطفية. العمق يأتي من AO (ظل الزوايا) وخط ضوء
على الحواف المشطوفة، وكلاهما يُخبز مع الإضاءة. نفس الأسماء في MAT فتأخذها الهندسة.
"""
import bpy

from common import MAT, _new


def lin(h):
    """لون sRGB سداسي → خطي."""
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


# لوحة الليل الكحلي
NAVY = ['#0F1416', '#16202B', '#1D2C3D', '#22395A', '#3A5577']
YELLOW = '#F2C94C'
ZONE = {'Z1': '#6CC296', 'Z2': '#7FA9DE', 'Z3': '#E1B04F', 'Z4': '#F08A72'}


def flat(name, hexc, rough=0.7, metal=0.0, spec=0.3, grid=None, grid_dark=0.78, edge=0.45, ao=0.55,
         emit=None, emit_s=0.0):
    """لون صافٍ مطفي. grid: مقاس بلاطات بالمتر (خطوط أغمق)؛ edge: لمعة الحافة؛ ao: عمق ظل الزوايا."""
    m, nt, bsdf = _new(name)
    N, L = nt.nodes, nt.links
    base = (*lin(hexc), 1)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Specular IOR Level'].default_value = spec
    col = N.new('ShaderNodeRGB')
    col.outputs[0].default_value = base
    cur = col.outputs[0]

    def mul(a, b_sock=None, b_val=None, kind='MULTIPLY', fac=1.0):
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = kind
        mx.inputs['Factor'].default_value = fac
        L.new(a, mx.inputs[6])
        if b_sock is not None:
            L.new(b_sock, mx.inputs[7])
        else:
            mx.inputs[7].default_value = b_val
        return mx.outputs[2]

    if grid:
        # خطوط بلاط رفيعة من UV بالمتر
        tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ')
        L.new(tc.outputs['UV'], sep.inputs[0])
        lines = []
        for ax in (0, 1):
            d = N.new('ShaderNodeMath'); d.operation = 'DIVIDE'; d.inputs[1].default_value = grid
            L.new(sep.outputs[ax], d.inputs[0])
            f = N.new('ShaderNodeMath'); f.operation = 'PINGPONG'; f.inputs[1].default_value = 0.5
            L.new(d.outputs[0], f.inputs[0])
            lt = N.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = 0.006 / grid
            L.new(f.outputs[0], lt.inputs[0])
            lines.append(lt.outputs[0])
        mx = N.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'
        L.new(lines[0], mx.inputs[0]); L.new(lines[1], mx.inputs[1])
        mxc = N.new('ShaderNodeMix'); mxc.data_type = 'RGBA'
        L.new(mx.outputs[0], mxc.inputs['Factor'])
        L.new(cur, mxc.inputs[6])
        mxc.inputs[7].default_value = tuple(v * grid_dark for v in base[:3]) + (1,)
        cur = mxc.outputs[2]
    if ao:
        a = N.new('ShaderNodeAmbientOcclusion')
        a.inputs['Distance'].default_value = 0.9
        a.samples = 8
        rmp = N.new('ShaderNodeMapRange')
        rmp.inputs['To Min'].default_value = 1 - ao
        L.new(a.outputs['AO'], rmp.inputs['Value'])
        cm = N.new('ShaderNodeCombineColor')
        for i in range(3):
            L.new(rmp.outputs[0], cm.inputs[i])
        cur = mul(cur, cm.outputs[0])
    if edge:
        # الحافة المشطوفة: الفرق بين العمودي الحقيقي وعمودي Bevel
        bv = N.new('ShaderNodeBevel'); bv.inputs['Radius'].default_value = 0.025; bv.samples = 6
        geo = N.new('ShaderNodeNewGeometry')
        dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
        L.new(bv.outputs[0], dot.inputs[0]); L.new(geo.outputs['Normal'], dot.inputs[1])
        r = N.new('ShaderNodeMapRange')
        r.inputs['From Min'].default_value = 0.985; r.inputs['From Max'].default_value = 0.75
        L.new(dot.outputs['Value'], r.inputs['Value'])
        lighter = tuple(min(1.0, v * 2.2 + 0.03) for v in base[:3]) + (1,)
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        mf = N.new('ShaderNodeMath'); mf.operation = 'MULTIPLY'; mf.inputs[1].default_value = edge
        L.new(r.outputs[0], mf.inputs[0]); L.new(mf.outputs[0], mx.inputs['Factor'])
        L.new(cur, mx.inputs[6]); mx.inputs[7].default_value = lighter
        cur = mx.outputs[2]
    L.new(cur, bsdf.inputs['Base Color'])
    if emit:
        bsdf.inputs['Emission Color'].default_value = (*lin(emit), 1)
        bsdf.inputs['Emission Strength'].default_value = emit_s
    return m


def glow(name, hexc, strength, base='#0F1416'):
    m, nt, bsdf = _new(name)
    bsdf.inputs['Base Color'].default_value = (*lin(base), 1)
    bsdf.inputs['Emission Color'].default_value = (*lin(hexc), 1)
    bsdf.inputs['Emission Strength'].default_value = strength
    bsdf.inputs['Roughness'].default_value = 0.6
    return m


def apply():
    from common import glass
    # الخارج
    flat('stone', '#3A5577', edge=0.6)                    # الدعامات والأشرطة: أفتح درجة في الليل
    flat('stone_dark', '#1D2C3D', edge=0.5)
    flat('paver', '#1D2C3D', grid=1.2, rough=0.55, spec=0.45)
    flat('sidewalk', '#22395A', grid=0.8)
    flat('asphalt', '#0F1416', edge=0, ao=0.3)
    flat('sand', '#16202B', edge=0, ao=0.4)
    flat('earth', '#0F1416', edge=0, ao=0.2)
    flat('fence_post', '#2B3F55')
    # الداخل
    flat('stone_int', '#2C4566', edge=0.5)                # الجدران بين #22395A و#3A5577
    flat('terrazzo', '#16202B', grid=1.0, rough=0.45, spec=0.5, grid_dark=0.7)
    flat('walnut', '#5B4334', edge=0.5)                   # خشب كتوم ليُقرأ وحده
    flat('plaster', '#1D2C3D', edge=0.3)
    flat('steel', '#8FA3B8', rough=0.4, metal=0.4, edge=0.4)
    flat('bronze', '#2A3442', edge=0.5)
    flat('black', '#0F1416', edge=0.4)
    flat('rubber', '#0B0F11', edge=0.2)
    flat('paint', '#B9C6D3', edge=0.4)
    flat('paint_dk', '#16202B', edge=0.4)
    flat('tray', '#22395A', edge=0.6)
    flat('line', '#8FA3B8', edge=0)
    flat('line_red', '#AE3F2A', edge=0)
    flat('leather', '#22395A', edge=0.4)
    flat('mat', '#0F1416', edge=0, ao=0.3)
    flat('smoke', '#B9C6D3')
    flat('phone_frame', '#C9D3DE', rough=0.3, metal=0.6, edge=0.6)
    glass('glass', tint=lin('#3A5577'), alpha=0.55)
    glass('glass_int', tint=lin('#9FB8D6'), alpha=0.2)
    glass('glass_film', tint=lin('#16202B'), alpha=0.92)
    # الإضاءات المرئية
    glow('led', '#FFF1C9', 10.0)
    glow('led_soft', YELLOW, 4.0)
    glow('led_cool', '#DCE8FF', 12.0)
    glow('led_ring', YELLOW, 6.0)
    glow('name_glow', YELLOW, 9.0)
    glow('red_led', '#F08A72', 8.0)
    glow('green_led', '#6CC296', 7.0)
    glow('blue_led', '#7FA9DE', 6.0)
    for z, h in ZONE.items():
        glow('zone_' + z, h, 5.0)
    # النوافذ: ثلثها أصفر دافئ، والبقية كحلي معتم
    glow('win_warm', YELLOW, 2.4)
    glow('win_soft', '#E1B04F', 1.1)
    glow('win_dark', '#22395A', 0.25)
    glow('win_soc', '#3A5577', 0.6)
    # الشخصيتان بألوان reference/characters.html
    flat('ch_beige', '#D8CDB4', rough=0.55, edge=0.5)
    flat('ch_beige_dk', '#BBAE90', rough=0.6)
    flat('ch_gold', YELLOW, rough=0.35, metal=0.5, edge=0.5)
    flat('ch_brass', '#C59A4A', rough=0.4, metal=0.4, edge=0.5)
    flat('ch_cheek', '#F08A72', edge=0)
    flat('ch_paper', '#FAFAF7', edge=0, ao=0.3)
    flat('ch_slot', '#1B2226', edge=0.2)
    flat('ch_cream', '#E8D9B0', edge=0.3, ao=0.35)
    flat('ch_black', '#14181A', edge=0.3)
    flat('ch_wood', '#7A4B2A', edge=0.5)
    flat('ch_wood_dk', '#54301A', edge=0.3)
    flat('ch_porcelain', '#FAFAF7')
    _pattern('ch_shayla', '#8A3040', '#E9B7A8', YELLOW, scale=24)
    _pattern('ch_shmagh', '#FAFAF7', '#AE3F2A', None, scale=16, diamonds=True)


def _pattern(name, ground, dot, center, scale, diamonds=False):
    """قماش بنقش صافٍ: ورود (شيلة) أو معينات (شماغ)، مع AO لطيف."""
    import math
    m, nt, bsdf = _new(name)
    N, L = nt.nodes, nt.links
    bsdf.inputs['Roughness'].default_value = 0.85
    bsdf.inputs['Sheen Weight'].default_value = 0.4
    tc = N.new('ShaderNodeTexCoord')
    if diamonds:
        mp = N.new('ShaderNodeMapping')
        mp.inputs['Rotation'].default_value = (0, 0, math.radians(45))
        mp.inputs['Scale'].default_value = (scale, scale, scale)
        L.new(tc.outputs['UV'], mp.inputs[0])
        sep = N.new('ShaderNodeSeparateXYZ'); L.new(mp.outputs[0], sep.inputs[0])
        outs = []
        for i in (0, 1):
            f = N.new('ShaderNodeMath'); f.operation = 'PINGPONG'; f.inputs[1].default_value = 0.5
            L.new(sep.outputs[i], f.inputs[0]); outs.append(f.outputs[0])
        mx = N.new('ShaderNodeMath'); mx.operation = 'MINIMUM'
        L.new(outs[0], mx.inputs[0]); L.new(outs[1], mx.inputs[1])
        lt = N.new('ShaderNodeMath'); lt.operation = 'GREATER_THAN'; lt.inputs[1].default_value = 0.3
        L.new(mx.outputs[0], lt.inputs[0])
        mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
        L.new(lt.outputs[0], mix.inputs['Factor'])
        mix.inputs[6].default_value = (*lin(ground), 1); mix.inputs[7].default_value = (*lin(dot), 1)
        col = mix.outputs[2]
    else:
        vor = N.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = scale
        vor.inputs['Randomness'].default_value = 0.55
        L.new(tc.outputs['UV'], vor.inputs['Vector'])
        ramp = N.new('ShaderNodeValToRGB'); cr = ramp.color_ramp; cr.interpolation = 'CONSTANT'
        cr.elements[0].position = 0.0; cr.elements[0].color = (*lin(center), 1)
        cr.elements[1].position = 0.08; cr.elements[1].color = (*lin(dot), 1)
        e = cr.elements.new(0.2); e.color = (*lin(ground), 1)
        L.new(vor.outputs['Distance'], ramp.inputs[0])
        col = ramp.outputs[0]
    a = N.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = 0.15
    mm = N.new('ShaderNodeMix'); mm.data_type = 'RGBA'; mm.blend_type = 'MULTIPLY'
    mm.inputs['Factor'].default_value = 0.5
    L.new(col, mm.inputs[6]); L.new(a.outputs['AO'], mm.inputs[7])
    L.new(mm.outputs[2], bsdf.inputs['Base Color'])
