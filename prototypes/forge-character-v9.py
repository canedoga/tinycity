# forge-character-v9.py — pipeline de REFERÊNCIA do personagem jogável (identidade travada).
#
# Esta é a forja do avatar: render 3D cel-shaded assado em sprite, traço SLYNYRD, proporção
# humana real. Identidade visual travada em docs/AESTHETIC.md §0 (reprovados: sprite pixel
# "Jensen", pixel-art codado à mão, makePerson low-poly). Preservada aqui em 2026-12-24 pra
# não se perder de novo no scratchpad.
#
# Uso:  blender --background --python prototypes/forge-character-v9.py -- <dir_saida>
#
# DEPENDÊNCIA (não commitada, ~49 MB, CC0): Blender Studio Human Base Meshes bundle v1.4.1.
#   Baixar de https://www.blender.org/download/demo-files/#assets e deixar o .blend no caminho
#   de BUNDLE abaixo (prototypes/basemesh/...), ou ajustar BUNDLE. Por isso NÃO está no CI.
#
# Saída: 8 direções, frame 148×240 px, cel-shader de 8 tons (skin/hair), cabelo por offset do
# crânio, face e óculos pintados. A-pose (braços ~30°) — braços ao lado exigem armature.
# Próximo: camadas de roupa (dress-up), 6 body types, tiers de face — ver docs/DIRECTION.md.

import sys, os, bpy, bmesh, numpy as np
from mathutils import Vector
import math

OUT = sys.argv[sys.argv.index('--') + 1]
os.makedirs(OUT, exist_ok=True)

BUNDLE = os.path.join(os.path.dirname(os.path.abspath(__file__)),
    'basemesh/human-base-meshes-bundle-v1.4.1/human_base_meshes_bundle.blend')

W, H = 148, 240
LIGHT = Vector((-0.55, -0.65, 0.52)).normalized()
LIGHT2 = Vector((0.4, -0.3, 0.1)).normalized()

PAL = {
    'skin': ['6a3820','8a5030','a06838','b87848','c88858','d8a070','e8b880','f0c898'],
    'hair': ['28242e','3e3a45','585460','6e6c78','8a8894','9e9ca8','b8b6c0','cccad5'],
}

def lin(c):
    return ((c+0.055)/1.055)**2.4 if c > 0.04045 else c/12.92
def rgb(h):
    return [int(h[i:i+2],16)/255 for i in (0,2,4)]

def make_mat(name, palette):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    dot1 = nt.nodes.new('ShaderNodeVectorMath'); dot1.operation='DOT_PRODUCT'
    dot1.inputs[1].default_value = LIGHT
    dot2 = nt.nodes.new('ShaderNodeVectorMath'); dot2.operation='DOT_PRODUCT'
    dot2.inputs[1].default_value = LIGHT2
    s1 = nt.nodes.new('ShaderNodeMath'); s1.operation='MULTIPLY'; s1.inputs[1].default_value=0.82
    s2 = nt.nodes.new('ShaderNodeMath'); s2.operation='MULTIPLY'; s2.inputs[1].default_value=0.18
    mx = nt.nodes.new('ShaderNodeMath'); mx.operation='ADD'
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    els = ramp.color_ramp.elements
    while len(els) < len(palette): els.new(0.5)
    for el, pos, hexc in zip(els, [0.0,0.08,0.18,0.32,0.48,0.62,0.78,0.92], palette):
        el.position = pos; el.color = [lin(c) for c in rgb(hexc)] + [1]
    em = nt.nodes.new('ShaderNodeEmission')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(geo.outputs['Normal'], dot1.inputs[0])
    nt.links.new(geo.outputs['Normal'], dot2.inputs[0])
    nt.links.new(dot1.outputs['Value'], s1.inputs[0])
    nt.links.new(dot2.outputs['Value'], s2.inputs[0])
    nt.links.new(s1.outputs[0], mx.inputs[0])
    nt.links.new(s2.outputs[0], mx.inputs[1])
    nt.links.new(mx.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], em.inputs[0])
    nt.links.new(em.outputs[0], out.inputs[0])
    return m

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
MATS = {n: make_mat(n, p) for n, p in PAL.items()}

# --- Import body ---
bpy.ops.wm.append(filepath=f'{BUNDLE}/Object/GEO-body_male_stylized',
    directory=f'{BUNDLE}/Object/', filename='GEO-body_male_stylized', link=False)

for obj in list(bpy.data.objects):
    if obj.name != 'GEO-body_male_stylized' and obj.type == 'MESH':
        bpy.data.objects.remove(obj, do_unlink=True)

body = bpy.data.objects['GEO-body_male_stylized']
bpy.context.view_layer.objects.active = body
body.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# --- CENTER the mesh ---
coords = np.array([v.co[:] for v in body.data.vertices])
cx = float(coords[:,0].mean())
cy = float(coords[:,1].mean())
print(f'Centering: shifting X by {-cx:.4f}, Y by {-cy:.4f}')

bm = bmesh.new()
bm.from_mesh(body.data)
for v in bm.verts:
    v.co.x -= cx
    v.co.y -= cy
bm.to_mesh(body.data); bm.free()
body.data.update()
body.select_set(False)

# Recalc coords after centering
coords = np.array([v.co[:] for v in body.data.vertices])
zmin, zmax = float(coords[:,2].min()), float(coords[:,2].max())
body_h = zmax - zmin
body_cz = (zmin + zmax) / 2
print(f'Body centered: height={body_h:.4f}m')
print(f'X: [{coords[:,0].min():.4f}..{coords[:,0].max():.4f}]')

body.data.materials.clear()
body.data.materials.append(MATS['skin'])
for poly in body.data.polygons: poly.use_smooth = True

# --- Head metrics ---
head_z_start = zmax - body_h * 0.13
head_verts = coords[coords[:,2] > head_z_start]
head_cx = float(head_verts[:,0].mean())
head_cy = float(head_verts[:,1].mean())

# Head radii at widest point (cheek level)
cheek_z = zmax - body_h * 0.07
cheek_band = coords[(coords[:,2] > cheek_z - 0.015) & (coords[:,2] < cheek_z + 0.015)]
HEAD_RX = float((cheek_band[:,0].max() - cheek_band[:,0].min()) / 2) if len(cheek_band) > 0 else 0.09
HEAD_RY = float((cheek_band[:,1].max() - cheek_band[:,1].min()) / 2) if len(cheek_band) > 0 else 0.09
print(f'Head: cx={head_cx:.4f} cy={head_cy:.4f} rx={HEAD_RX:.4f} ry={HEAD_RY:.4f}')

# --- HAIR: duplicate skull verts and push outward ---
HAIR_CUT_Z = zmax - 0.16  # hair goes down to ear level
FOREHEAD_Z = zmax - 0.095  # hair front edge

# Duplicate body, keep only head verts for hair shell
bpy.ops.object.select_all(action='DESELECT')
body.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.duplicate()
hair = bpy.context.active_object
hair.name = 'Hair'
body.select_set(False)

bm = bmesh.new()
bm.from_mesh(hair.data)
bm.verts.ensure_lookup_table()

# Remove all verts below hair cut line
to_remove = [v for v in bm.verts if v.co.z < HAIR_CUT_Z]
bmesh.ops.delete(bm, geom=to_remove, context='VERTS')
bm.verts.ensure_lookup_table()

# Remove face verts (front-facing below forehead)
to_remove = []
for v in bm.verts:
    if v.co.z < FOREHEAD_Z and v.co.y < head_cy - 0.02:
        to_remove.append(v)
if to_remove:
    bmesh.ops.delete(bm, geom=to_remove, context='VERTS')
    bm.verts.ensure_lookup_table()

# Push remaining verts outward along normals (hair volume)
bm.normal_update()
for v in bm.verts:
    n = v.normal
    # More volume on top, less on sides
    height_factor = max(0, (v.co.z - HAIR_CUT_Z) / (zmax - HAIR_CUT_Z))
    offset = 0.020 + 0.015 * height_factor  # 2-3.5cm of hair volume
    # Jensen: extra volume on back/top
    if v.co.y > head_cy:
        offset += 0.010
    # Extra on crown
    if v.co.z > zmax - 0.04:
        offset += 0.008
    v.co += n * offset

bm.to_mesh(hair.data); bm.free()
hair.data.update()
hair.data.materials.append(MATS['hair'])
for poly in hair.data.polygons: poly.use_smooth = True

# --- Root ---
root = bpy.data.objects.new('root', None)
scene.collection.objects.link(root)
for obj in [body, hair]: obj.parent = root

# --- Camera ---
cam = bpy.data.cameras.new('cam')
cam.type = 'ORTHO'
cam.ortho_scale = body_h * 1.12
co = bpy.data.objects.new('cam', cam)
scene.collection.objects.link(co)
co.location = (0, -10, body_cz)
co.rotation_euler = (math.pi/2, 0, 0)
scene.camera = co

scene.render.engine = 'CYCLES'
scene.cycles.samples = 1
scene.cycles.use_denoising = False
scene.cycles.use_adaptive_sampling = False
scene.cycles.filter_width = 0.01
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.film_transparent = True
scene.render.dither_intensity = 0
scene.view_settings.view_transform = 'Standard'

def render_img():
    scene.render.filepath = OUT + '/tmp.png'
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(scene.render.filepath)
    a = np.array(im.pixels[:], dtype=np.float32).reshape(H, W, 4)[::-1].copy()
    bpy.data.images.remove(im)
    return a

def save(a, path):
    h, w = a.shape[:2]
    im = bpy.data.images.new('o', w, h, alpha=True)
    im.pixels = a[::-1].ravel().tolist()
    im.filepath_raw = path; im.file_format = 'PNG'; im.save()
    bpy.data.images.remove(im)

def add_outline(img):
    solid = img[..., 3] > 0.5
    grow = np.zeros_like(solid)
    for axis in (0, 1):
        for step in (1, -1): grow |= np.roll(solid, step, axis)
    img[grow & ~solid] = rgb('12080e') + [1]
    return img

# Face coordinate system (all relative to centered head)
EYE_Z = zmax - 0.105
NOSE_Z = zmax - 0.135
MOUTH_Z = zmax - 0.155
BROW_Z = zmax - 0.088
px_per_m = H / (body_h * 1.12)
offset_y = (H - body_h * px_per_m) / 2

def world_to_screen(wx, wz, theta, wy=None):
    c, s = math.cos(theta), math.sin(theta)
    if wy is None:
        ratio = min(1.0, abs(wx - head_cx) / HEAD_RX) if HEAD_RX > 0 else 0
        wy = head_cy - HEAD_RY * math.sqrt(max(0, 1 - ratio*ratio))
    # Visibility check
    nx = (wx - head_cx) / HEAD_RX if HEAD_RX > 0 else 0
    ny = (wy - head_cy) / HEAD_RY if HEAD_RY > 0 else 0
    mag = math.hypot(nx, ny) or 1
    if (nx*s + ny*c) / mag > -0.10:
        return None, None
    # Screen projection (rotate around center)
    rx = (wx - head_cx)
    ry = (wy - head_cy)
    sx = head_cx + rx*c - ry*s
    sy = head_cy + rx*s + ry*c
    col = int(W/2 + sx * px_per_m)
    row = int((zmax - wz) * px_per_m + offset_y)
    return row, col

def paint_face(img, theta):
    def px(wx, wz, hexc, wy=None, alpha=1.0):
        r, c = world_to_screen(wx, wz, theta, wy)
        if r is None: return
        if 0 <= r < H and 0 <= c < W and img[r, c, 3] > 0.4:
            color = rgb(hexc)
            if alpha >= 1.0:
                img[r, c] = color + [1]
            else:
                for i in range(3):
                    img[r, c, i] = img[r, c, i]*(1-alpha) + color[i]*alpha
    
    step = 1.0 / px_per_m
    def hline(x0, x1, z, hexc, alpha=1.0):
        for x in np.arange(min(x0,x1), max(x0,x1)+0.0001, step):
            px(x, z, hexc, alpha=alpha)

    hcx = head_cx  # head center X
    
    # Eyebrows
    for d in (-1, 1):
        hline(hcx+d*0.012, hcx+d*0.042, BROW_Z, '4a3020')
        hline(hcx+d*0.015, hcx+d*0.038, BROW_Z+0.003, '5a3828')
    
    # Eyes
    for d in (-1, 1):
        # Sclera
        for z in np.arange(EYE_Z-0.005, EYE_Z+0.008, step):
            hline(hcx+d*0.012, hcx+d*0.038, z, 'e8e4e0')
        # Iris
        for dz in (-0.002, 0, 0.002):
            px(hcx+d*0.025, EYE_Z+dz, '3a2818')
        px(hcx+d*0.022, EYE_Z, '3a2818')
        px(hcx+d*0.028, EYE_Z, '3a2818')
        # Pupil
        px(hcx+d*0.025, EYE_Z, '0a0608')
        # Highlight
        px(hcx+d*0.020, EYE_Z+0.004, 'f8f4f0')
        # Eyelid
        hline(hcx+d*0.010, hcx+d*0.040, EYE_Z+0.009, '5a3828')
        hline(hcx+d*0.014, hcx+d*0.036, EYE_Z-0.007, '6a4838')
    
    # Nose
    px(hcx+0.004, NOSE_Z+0.003, '9a6038')
    px(hcx, NOSE_Z, 'c8a070')
    px(hcx+0.004, NOSE_Z, 'a06840')
    px(hcx-0.008, NOSE_Z-0.003, '7a4830')
    px(hcx+0.012, NOSE_Z-0.003, '7a4830')
    hline(hcx-0.006, hcx+0.010, NOSE_Z-0.006, '9a6838', alpha=0.6)
    
    # Mouth
    hline(hcx-0.016, hcx+0.016, MOUTH_Z, '6a3028')
    hline(hcx-0.012, hcx+0.012, MOUTH_Z-0.003, '8a4a3c')
    hline(hcx-0.010, hcx+0.010, MOUTH_Z+0.003, 'c88858', alpha=0.5)
    
    # Chin
    hline(hcx-0.014, hcx+0.014, MOUTH_Z-0.014, '9a6838', alpha=0.4)
    
    # Cheek highlights
    for d in (-1, 1):
        px(hcx+d*0.030, EYE_Z-0.015, 'f0c898', alpha=0.5)

def paint_glasses(img, theta):
    def px(wx, wz, hexc, wy=None):
        r, c = world_to_screen(wx, wz, theta, wy)
        if r is None: return
        if 0 <= r < H and 0 <= c < W:
            img[r, c] = rgb(hexc) + [1]
    
    step = 1.0 / px_per_m
    def hline(x0, x1, z, hexc):
        for x in np.arange(min(x0,x1), max(x0,x1)+0.0001, step):
            px(x, z, hexc)
    
    hcx = head_cx
    
    for d in (-1, 1):
        # Frame
        hline(hcx+d*0.008, hcx+d*0.045, EYE_Z+0.010, '0e0810')
        hline(hcx+d*0.008, hcx+d*0.045, EYE_Z-0.008, '0e0810')
        for z in np.arange(EYE_Z-0.008, EYE_Z+0.013, step):
            px(hcx+d*0.008, z, '0e0810')
            px(hcx+d*0.045, z, '0e0810')
        # Lens
        for z in np.arange(EYE_Z-0.005, EYE_Z+0.008, step):
            for x in np.arange(hcx+d*0.012, hcx+d*0.042, d*step):
                px(x, z, '988870')
        # Eye through lens
        px(hcx+d*0.025, EYE_Z+0.002, 'e0dcd8')
        px(hcx+d*0.025, EYE_Z-0.001, 'e0dcd8')
        px(hcx+d*0.022, EYE_Z, 'e0dcd8')
        px(hcx+d*0.028, EYE_Z, 'e0dcd8')
        px(hcx+d*0.025, EYE_Z, '0e0810')
        px(hcx+d*0.018, EYE_Z+0.005, 'c8c0b8')
        # Temple
        for wy in np.arange(head_cy-0.04, head_cy+0.02, 0.008):
            px(hcx+d*0.048, EYE_Z+0.001, '0e0810', wy=wy)
    
    hline(hcx-0.006, hcx+0.006, EYE_Z+0.005, '0e0810')
    hline(hcx-0.006, hcx+0.006, EYE_Z+0.002, '0e0810')

# --- Render ---
for d in range(8):
    ddir = f'{OUT}/d{d}'
    os.makedirs(ddir, exist_ok=True)
    theta = d * math.pi / 4
    root.rotation_euler = (0, 0, theta)
    bpy.context.view_layer.update()
    
    img = render_img()
    solid = img[..., 3] > 0.5
    img[~solid] = 0; img[solid, 3] = 1
    
    paint_face(img, theta)
    save(img, f'{ddir}/skin.png')
    
    comp = img.copy()
    paint_glasses(comp, theta)
    comp = add_outline(comp)
    save(comp, f'{ddir}/composite.png')
    
    print(f'  dir {d} done')

import pathlib
pathlib.Path(OUT + '/tmp.png').unlink(missing_ok=True)
print('ALL DONE')
