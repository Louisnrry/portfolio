# Rendu Statique de la descente en parapente : la vue depuis le sommet, avec la mer de
# nuages, pour public/mountain/summit-view.webp. N'enregistre pas le .blend.
# Usage :
#   Blender -b assets/mountain/mountain.blend --python scripts/mountain/render-summit.py -- /chemin/summit.png
# puis conversion en WebP (qualité 80), par exemple avec Pillow.
import bpy, math, sys
from mathutils import Vector
sc=bpy.context.scene
# Vue depuis le sommet (src/lib/flight.ts, SUMMIT), repère Blender = (x, -z, y) du GLB
eye=Vector((-0.09, 1.56, 10.15))
# Regard droit devant, dans la direction du trajet (vue d'ensemble → sommet), légèrement
# plongé vers « Welcome to my world » (voir src/lib/flight.ts)
d=Vector((0.871, 0.491, 0)).normalized()
pitch=math.radians(6.3)
look=eye + Vector((d.x*math.cos(pitch), d.y*math.cos(pitch), -math.sin(pitch)))
cam=sc.camera
cam.location=eye
cam.rotation_mode='QUATERNION'
cam.rotation_quaternion=(look-eye).to_track_quat('-Z','Y')
cam.data.sensor_fit='VERTICAL'
cam.data.angle=math.radians(58)
cam.data.clip_start=0.05
# Mer de nuages (CLOUD_TOP = 2,6) : plan émissif couleur papier, percé par du bruit
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,2.6))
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
mapn=nt.nodes.new("ShaderNodeMapping"); mapn.inputs["Scale"].default_value=(1/80,1/80,1/80)
tc=nt.nodes.new("ShaderNodeTexCoord")
mul=nt.nodes.new("ShaderNodeMath"); mul.operation='MULTIPLY'
shade=nt.nodes.new("ShaderNodeTexNoise"); shade.inputs["Scale"].default_value=0.5; shade.inputs["Detail"].default_value=4
sramp=nt.nodes.new("ShaderNodeValToRGB"); sramp.color_ramp.elements[0].color=(0.42,0.41,0.39,1); sramp.color_ramp.elements[1].color=(0.9,0.88,0.82,1)
nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
nt.links.new(tc.outputs["Object"], shade.inputs["Vector"])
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
sc.eevee.taa_render_samples=256
sc.render.filepath=sys.argv[sys.argv.index("--")+1]
sc.render.image_settings.file_format='PNG'
bpy.ops.render.render(write_still=True)
