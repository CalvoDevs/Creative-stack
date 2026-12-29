"""Original Kinfield desk lamp. Blender: pass one output prefix after --.

The approval still is frame 1. Do not render the animation before the storyboard
and still are approved. Frames 1, 24 and 47 are the shot joints.
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 960
scene.render.resolution_y = 540
scene.render.resolution_percentage = 100
scene.render.fps = 24
scene.frame_start, scene.frame_end = 1, 47
prefix = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
scene.render.filepath = str(prefix)
scene.render.image_settings.file_format = 'PNG'
scene.world = bpy.data.worlds.new('Studio')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.23, .19, .145, 1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value = .35


def material(name, color, metal=0, emission=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = .32
    shader.inputs['Emission Color'].default_value = (*color, 1)
    shader.inputs['Emission Strength'].default_value = emission
    return mat


def cylinder(name, pos, r, depth, mat, upper=None):
    if upper is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=depth, location=pos)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=r, radius2=upper, depth=depth, location=pos)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    bevel = obj.modifiers.new('Soft edges', 'BEVEL')
    bevel.width, bevel.segments = .018, 3
    obj.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


cream = material('warm white ceramic', (.68, .47, .31), .1)
teal = material('deep mineral green', (.025, .22, .17), .46)
brass = material('brass', (.45, .24, .08), .6)
light = material('diffuser', (.83, .42, .14), emission=.7)
bpy.ops.mesh.primitive_plane_add(size=200)
bpy.context.object.data.materials.append(cream)
base = cylinder('Base', (0, 0, .09), .56, .18, teal)
stem = cylinder('Stem', (0, 0, 1.07), .08, 1.8, brass)
head = cylinder('Shade', (0, 0, 2.12), .69, .36, teal, .31)
cap = cylinder('Diffuser', (0, 0, 1.92), .62, .04, light)

for frame, lift in ((1, 0), (24, .62), (47, 0)):
    for obj, z, ratio in ((head, 2.12, 1), (cap, 1.92, .65), (stem, 1.07, .25)):
        obj.location.z = z + ratio * lift
        obj.keyframe_insert('location', frame=frame)

for name, position, power, size in (
    ('Key', (3, -4, 6), 840, 4), ('Fill', (-4, -1, 4), 390, 5), ('Rim', (3, 4, 5), 900, 3),
):
    bpy.ops.object.light_add(type='AREA', location=position)
    lamp = bpy.context.object
    lamp.name, lamp.data.energy, lamp.data.shape, lamp.data.size = name, power, 'DISK', size
    aim(lamp, (0, 0, 1))

bpy.ops.object.camera_add()
cam = bpy.context.object
scene.camera = cam
cam.data.lens = 40
for frame, angle, distance, height in ((1, -60, 5.5, 3.2), (24, -100, 6.6, 3.05), (47, -130, 5.7, 2.8)):
    az = math.radians(angle)
    cam.location = (distance * math.cos(az), distance * math.sin(az), height)
    aim(cam, (0, 0, 1.42 if frame == 24 else 1.2))
    cam.keyframe_insert('location', frame=frame)
    cam.keyframe_insert('rotation_euler', frame=frame)
scene.frame_set(1)
if '--animate' in sys.argv[sys.argv.index('--') + 2:]:
    bpy.ops.render.render(animation=True)
else:
    bpy.ops.render.render(write_still=True)
