"""Render synchronized orchard comparison after verifying matching camera and cue tracks."""
from pathlib import Path
import argparse
import json
import hashlib
import subprocess

def digest(path):
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()

def inspect(root):
    review=json.loads((root/'review.json').read_text())
    if digest(root/'film.mp4')!=review['exportSha256']:raise ValueError('Export changed')
    film=review['film']
    tracks=[]
    for i,entry in enumerate(review['entries']):
        path=root/f'{i:03}'/'motion.json'
        if digest(path)!=entry['motion']['motionSha256']:raise ValueError('Motion changed')
        data=json.loads(path.read_text())
        shot=entry['shot']
        if len(data['frames'])!=shot['frames']:raise ValueError('Frame count differs')
        actors=[]
        for actor in shot['actors']:
            actor=dict(actor)
            if actor['kind']=='performer':
                for name in ['face','performance','rig']:actor.pop(name,None)
                actor['poses']=[{k:v for k,v in pose.items() if k not in ('age','blink','smile')} for pose in actor['poses']]
            actors.append(actor)
        tracks.append([shot['id'],shot['frames'],entry['startFrame'],shot['camera'],shot['cues'],actors,
                       [(f['view'],f['projection']) for f in data['frames']]])
    return [film['fps'],film['aspect'],film.get('environment'),review['treatment'],review.get('audioSha256'),tracks]

def compare(roots,out,font):
    first=inspect(roots[0])
    for root in roots[1:]:
        if inspect(root)!=first:raise ValueError('Camera, timing, staging or audio mismatch')
    out.mkdir(parents=True,exist_ok=False)
    fps=first[0]
    total=sum(s[1] for s in first[-1])
    labels=['01   Puppet','02   Skinned body','03   Body + GNM']
    args=['ffmpeg','-v','error']
    graph=[]
    for i,(root,label) in enumerate(zip(roots,labels)):
        args+=['-i',str(root/'film.mp4')]
        graph.append(f"[{i}:v]scale=360:640,pad=368:698:4:54:color=0x11171c,drawtext=fontfile='{font}':text='{label}':x=18:y=16:fontsize=21:fontcolor=white[s{i}]")
    graph.append('[s0][s1][s2]hstack=inputs=3[v]')
    movie=out/'orchard.mp4'
    subprocess.run(args+['-filter_complex',';'.join(graph),'-map','[v]','-map','0:a?','-c:a','copy','-c:v','libx264',
                         '-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',movie],check=True)
    frames=int(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-count_frames','-show_entries',
      'stream=nb_read_frames','-of','csv=p=0',movie]))
    if frames!=total:raise ValueError('Comparison length changed')
    reaction=next(s for s in first[-1] if s[0]=='realization')
    start=reaction[2]
    for offset,name in [(10,'blink'),(14,'surprise'),(34,'smile')]:
        subprocess.run(['ffmpeg','-v','error','-i',movie,'-vf',f"select=eq(n\\,{start+offset})",'-frames:v','1',out/(name+'.png')],check=True)
    subprocess.run(['ffmpeg','-v','error','-i',movie,'-vf',f'trim=start_frame={start}:end_frame={start+reaction[1]},setpts=PTS-STARTPTS,crop=1104:320:0:134',
        '-an','-c:v','libx264','-crf','14','-pix_fmt','yuv420p',out/'reaction.mp4'],check=True)
    (out/'comparison.json').write_text(json.dumps(dict(fps=fps,frames=frames,sha256=digest(movie),
        inputs=[dict(label=label,sha256=digest(root/'film.mp4')) for label,root in zip(labels,roots)],
        shots=[dict(shot=s[0],firstFrame=s[2],frames=s[1]) for s in first[-1]]),indent=2))

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('roots',type=Path,nargs=3)
    p.add_argument('output',type=Path)
    p.add_argument('--font',required=True,type=Path)
    a=p.parse_args()
    compare(a.roots,a.output,a.font)
