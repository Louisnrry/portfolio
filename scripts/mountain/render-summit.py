# Rendu Statique de la descente en parapente : la vue depuis le sommet, avec la mer de
# nuages et « Welcome to my world » en lettres 3D au bout de la vallée, pour
# public/mountain/summit.webp. N'enregistre pas le .blend.
# Usage :
#   node --no-warnings scripts/welcome/letters-obj.mjs /chemin/letters.obj
#   Blender -b assets/mountain/mountain.blend --python scripts/mountain/render-summit.py -- /chemin/summit.png /chemin/letters.obj
# puis conversion en WebP (qualité 80), par exemple avec Pillow.
import bpy, math, sys
from mathutils import Vector
args=sys.argv[sys.argv.index("--")+1:]
sc=bpy.context.scene
# Repère Blender = (x, -z, y) du GLB. Lettres : src/lib/flight.ts (WELCOME, welcomeFrame)
eye=Vector((-0.1, 1.45, 10.15))
letters=Vector((-44.721, -4.379, 3.32))
right=Vector((-0.1295, 0.9916, 0))
normal=Vector((0.9916, 0.1295, 0))
# Vue depuis le sommet (src/lib/flight.ts, SUMMIT) : vers les lettres, plongée de ~20°
d=Vector((letters.x-eye.x, letters.y-eye.y, 0)).normalized()
pitch=0.36
look=eye + Vector((d.x*math.cos(pitch), d.y*math.cos(pitch), -math.sin(pitch)))
cam=sc.camera
cam.location=eye
cam.rotation_mode='QUATERNION'
cam.rotation_quaternion=(look-eye).to_track_quat('-Z','Y')
cam.data.sensor_fit='VERTICAL'
cam.data.angle=math.radians(58)
cam.data.clip_start=0.05
cam.data.clip_end=150
# Mer de nuages (CLOUD_TOP = 2,6) : plan émissif couleur papier, percé par du bruit
bpy.ops.mesh.primitive_plane_add(size=80, location=(0,0,2.6))
plane=bpy.context.active_object
m=bpy.data.materials.new("Nuages")
m.use_nodes=True
nt=m.node_tree; nt.nodes.clear()
out=nt.nodes.new("ShaderNodeOutputMaterial")
mix=nt.nodes.new("ShaderNodeMixShader")
tr=nt.nodes.new("ShaderNodeBsdfTransparent")
em=nt.nodes.new("ShaderNodeEmission")
noise=nt.nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value=0.12; noise.inputs["Detail"].default_value=6; noise.inputs["Roughness"].default_value=0.55
ramp=nt.nodes.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].position=0.36; ramp.color_ramp.elements[1].position=0.5
grad=nt.nodes.new("ShaderNodeTexGradient"); grad.gradient_type='SPHERICAL'
mapn=nt.nodes.new("ShaderNodeMapping"); mapn.inputs["Scale"].default_value=(1/36,1/36,1/36)
tc=nt.nodes.new("ShaderNodeTexCoord")
geo=nt.nodes.new("ShaderNodeNewGeometry")
mul=nt.nodes.new("ShaderNodeMath"); mul.operation='MULTIPLY'
shade=nt.nodes.new("ShaderNodeTexNoise"); shade.inputs["Scale"].default_value=0.5; shade.inputs["Detail"].default_value=4
sramp=nt.nodes.new("ShaderNodeValToRGB"); sramp.color_ramp.elements[0].color=(0.42,0.41,0.39,1); sramp.color_ramp.elements[1].color=(0.9,0.88,0.82,1)
# Bruit dans le monde (mêmes nuages sur tous les plans), fondu propre à chaque plan
nt.links.new(geo.outputs["Position"], noise.inputs["Vector"])
nt.links.new(geo.outputs["Position"], shade.inputs["Vector"])
nt.links.new(tc.outputs["Object"], mapn.inputs["Vector"])
nt.links.new(mapn.outputs["Vector"], grad.inputs["Vector"])
nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], mul.inputs[0])
nt.links.new(grad.outputs["Fac"], mul.inputs[1])
nt.links.new(shade.outputs["Fac"], sramp.inputs["Fac"])
nt.links.new(sramp.outputs["Color"], em.inputs["Color"])
nt.links.new(mul.outputs["Value"], mix.inputs["Fac"])
nt.links.new(tr.outputs[0], mix.inputs[1])
nt.links.new(em.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], out.inputs["Surface"])
plane.data.materials.append(m)
# La mer de nuages s'étend jusqu'aux lettres : un plan étiré le long de la vallée, un
# autre le long de la ligne des lettres
def cloud_plane(center, along, length, width):
    p=plane.copy(); p.data=plane.data
    sc.collection.objects.link(p)
    p.location=(center.x, center.y, 2.6)
    p.rotation_euler=(0, 0, math.atan2(along.y, along.x))
    p.scale=(length/36, width/36, 1)
valley=letters - Vector((0,0,letters.z))
cloud_plane(valley*0.5, valley.normalized(), valley.length*0.5 + 6, 14)
cloud_plane(letters, right, 50, 13)
# Lettres (scripts/welcome/letters-obj.mjs) : neige sur la face avant et les dessus,
# roche sombre sur les côtés ; éclairage propre aux lettres, comme dans src/shaders/welcome.ts
bpy.ops.wm.obj_import(filepath=args[1], forward_axis='NEGATIVE_Z', up_axis='Y')
key=Vector((0.729, -0.409, 0.55)).normalized()
fill=Vector((0.289, 0.912, 0.289)).normalized()
lm=bpy.data.materials.new("Lettres")
lm.use_nodes=True
nt=lm.node_tree; nt.nodes.clear()
out=nt.nodes.new("ShaderNodeOutputMaterial")
em=nt.nodes.new("ShaderNodeEmission")
geo=nt.nodes.new("ShaderNodeNewGeometry")
def dot(v):
    n=nt.nodes.new("ShaderNodeVectorMath"); n.operation='DOT_PRODUCT'
    n.inputs[1].default_value=v
    nt.links.new(geo.outputs["Normal"], n.inputs[0])
    return n.outputs["Value"]
def math_node(op, a, b=None, clamp=False):
    n=nt.nodes.new("ShaderNodeMath"); n.operation=op; n.use_clamp=clamp
    for i, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value=v
        else: nt.links.new(v, n.inputs[i])
    return n.outputs[0]
def smooth(x, e0, e1):
    n=nt.nodes.new("ShaderNodeMapRange"); n.interpolation_type='SMOOTHSTEP'
    n.inputs["From Min"].default_value=e0; n.inputs["From Max"].default_value=e1
    nt.links.new(x, n.inputs["Value"])
    return n.outputs["Result"]
front=smooth(dot(normal), 0.35, 0.9)
top=smooth(dot(Vector((0,0,1))), 0.35, 0.85)
snow=math_node('ADD', front, top, clamp=True)
albedo=math_node('ADD', math_node('MULTIPLY', snow, 0.88-0.03), 0.03)
light=math_node('ADD',
    math_node('MULTIPLY', math_node('MAXIMUM', dot(key), 0.0), 2.6),
    math_node('MULTIPLY', math_node('MAXIMUM', dot(fill), 0.0), 0.7))
lit=math_node('MULTIPLY', math_node('MULTIPLY', albedo, light), 1.3/math.pi)
nt.links.new(lit, em.inputs["Strength"])
em.inputs["Color"].default_value=(1,1,1,1)
nt.links.new(em.outputs[0], out.inputs["Surface"])
for o in bpy.context.selected_objects:
    o.data.materials.clear(); o.data.materials.append(lm)
sc.eevee.taa_render_samples=256
sc.render.filepath=args[0]
sc.render.image_settings.file_format='PNG'
bpy.ops.render.render(write_still=True)
