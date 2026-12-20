"""Engine-native frame capture. Row-major matrices multiply column vectors."""
import hashlib
import json
import math
import subprocess
from pathlib import Path


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def validate(data):
    frames = data['frames']
    if (data['format'] != 'engine-motion/v1' or data['engine'] not in ('three','blender')
            or not isinstance(data['shot'], str) or not data['shot'].strip()
            or any(type(data[k]) != int or data[k] < 1 for k in ('width','height','fps'))
            or not frames or data['fps'] > 240):
        raise ValueError('Invalid engine capture')
    names = set(frames[0]['world'])
    if not names or any(not name.strip() for name in names):
        raise ValueError('Name at least one target')
    for i, row in enumerate(frames):
        if row['frame'] != i or set(row['world']) != names:
            raise ValueError('Missing frame or changed target set')
        for matrix in [row['view'],row['projection'],*row['world'].values()]:
            if len(matrix)!=16 or not all(type(n) in (int,float) and math.isfinite(n) for n in matrix):
                raise ValueError('Expected finite 4x4 matrices')
    return sorted(names)


def check_video(path,data):
    if data.get('plateSha256') and digest(path)!=data['plateSha256']:
        raise ValueError('Plate changed. Re-render the source or verify a new registration.')
    result=subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_frames',
        '-show_entries','stream=width,height,sample_aspect_ratio:stream_side_data=rotation:frame=best_effort_timestamp_time','-of','json',path])
    meta=json.loads(result)
    frames=meta['frames']
    stream=meta['streams'][0]
    if (stream.get('sample_aspect_ratio','1:1') not in ('1:1','N/A') or
        any(item.get('rotation') for item in stream.get('side_data_list',[]))):
        raise ValueError('Require square pixels and no display rotation')
    if (stream['width'],stream['height'],len(frames))!=(data['width'],data['height'],len(data['frames'])):
        raise ValueError('Plate dimensions or frame count changed')
    for i,f in enumerate(frames):
        if abs(float(f['best_effort_timestamp_time'])*data['fps']-i)>.01:
            raise ValueError('Require zero-based constant-rate source frames')


def seal(data, clip, path):
    names = validate(data)
    data['plateSha256'] = digest(clip)
    path.write_text(json.dumps(data, separators=(',',':'), allow_nan=False))
    return dict(shot=data['shot'],engine=data['engine'],fps=data['fps'],frames=len(data['frames']),
                width=data['width'],height=data['height'],plateSha256=data['plateSha256'],
                motionSha256=digest(path),targets=names)


def capture(scene, shot, output):
    import bpy
    if scene.render.use_border:
        raise ValueError('Render the entire gate for an exact projection')
    render=scene.render
    w=render.resolution_x*render.resolution_percentage//100
    h=render.resolution_y*render.resolution_percentage//100
    fps=render.fps/render.fps_base
    if not fps.is_integer():
        raise ValueError('Use the integer film timebase')
    saved=scene.frame_current
    frames=[]
    def flat(matrix):
        return [float(x) for row in matrix for x in row]
    try:
        for frame in range(scene.frame_start,scene.frame_end+1):
            scene.frame_set(frame)
            graph=bpy.context.evaluated_depsgraph_get()
            camera=scene.camera.evaluated_get(graph)
            if camera.data.type not in ('PERSP','ORTHO'):
                raise ValueError('Unsupported camera projection')
            world={}
            for original in scene.objects:
                if original.type not in ('MESH','EMPTY','ARMATURE','CURVE','FONT','LIGHT'):
                    continue
                obj=original.evaluated_get(graph)
                def put(name,matrix):
                    if name in world:
                        raise ValueError('Duplicate target '+name)
                    world[name]=flat(matrix)
                put(original.name,obj.matrix_world)
                if obj.type=='ARMATURE':
                    for bone in obj.pose.bones:
                        put(original.name+'::'+bone.name,obj.matrix_world @ bone.matrix)
            projection=camera.calc_matrix_camera(graph,x=w,y=h,scale_x=render.pixel_aspect_x,scale_y=render.pixel_aspect_y)
            frames.append(dict(frame=frame-scene.frame_start,view=flat(camera.matrix_world.normalized().inverted()),
                               projection=flat(projection),world=world))
    finally:
        scene.frame_set(saved)
    data=dict(format='engine-motion/v1',engine='blender',shot=shot,width=w,height=h,fps=int(fps),frames=frames)
    validate(data)
    Path(output).write_text(json.dumps(data,separators=(',',':'),allow_nan=False))


if __name__=='__main__':
    import bpy,sys
    shot,path=sys.argv[sys.argv.index('--')+1:]
    capture(bpy.context.scene,shot,path)
