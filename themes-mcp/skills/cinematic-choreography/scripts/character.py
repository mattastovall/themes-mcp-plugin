# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["numpy>=1.26,<3", "scipy", "mediapipe>=0.10.30", "pocketsphinx>=5.0,<6"]
# ///
"""Local fitting, speech animation and baked rig verification. No media upload."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import numpy as np
from gnm_face import model,cached,unpack,performance_weights


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()


def fit(images):
    import mediapipe as mp
    from scipy.optimize import least_squares
    from scipy.spatial.transform import Rotation
    if not 1<=len(images)<=12:raise ValueError('Supply one to twelve frontal references')
    asset=cached('https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
                 '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff','.task')
    api=mp.tasks.vision
    opts=api.FaceLandmarkerOptions(base_options=mp.tasks.BaseOptions(model_asset_path=str(asset)),
                                  num_faces=2,min_face_detection_confidence=.55)
    # 68 sparse GNM landmarks in iBUG order, mapped to MediaPipe.
    ids=[234,93,132,58,172,136,150,149,152,378,379,365,397,288,361,323,454,
         70,63,105,66,107,336,296,334,293,300,168,6,197,1,98,97,2,326,327,
         33,160,158,133,153,144,362,385,387,263,373,380,61,40,37,0,267,270,
         291,321,314,17,84,91,78,81,13,311,308,402,14,178]
    observations=[]
    with api.FaceLandmarker.create_from_options(opts) as detector:
        for image in images:
            im=mp.Image.create_from_file(str(image))
            faces=detector.detect(im).face_landmarks
            if len(faces)!=1:raise ValueError('Require one visible face per authorized portrait')
            pts=np.array([[faces[0][i].x*im.width,-faces[0][i].y*im.height] for i in ids])
            span=np.linalg.norm(pts[45]-pts[36])
            if span<35:raise ValueError('Use a larger face crop')
            observations.append((pts-pts[30])/span)
    d=model()
    marks=np.loadtxt(Path(__file__).parent.parent/'assets/gnm-landmarks.txt').reshape(68,3,2)
    def sparse(v):return (v[...,marks[:,:,0].astype(int),:]*marks[:,:,1:]).sum(-2)
    template=sparse(d['template_vertex_positions'])
    basis=sparse(d['vertex_identity_basis'][:32])
    initial=np.r_[np.zeros(len(basis)),np.tile([0,0,0,11,0,0],len(images))]
    def residual(params):
        v=template+np.einsum('i,ijk->jk',params[:32],basis)
        errors=[]
        for obs,pose in zip(observations,params[32:].reshape(-1,6)):
            proj=Rotation.from_rotvec(pose[:3]).apply(v-v[30])[:,:2]*pose[3]+pose[4:]
            errors.extend((proj-obs).flatten())
        return np.r_[errors,params[:32]*.055]
    bounds=np.r_[np.full(32,3),np.tile([.65,.65,.6,22,1,1],len(images))]
    result=least_squares(residual,initial,bounds=(-bounds,bounds),loss='soft_l1',f_scale=.06,max_nfev=70)
    rms=float(np.sqrt(np.mean(result.fun[:-32]**2)))
    if not result.success or rms>.12:raise ValueError('Poor fit. Use neutral front views in even light')
    return dict(identity=np.pad(result.x[:32],(0,94)).round(7).tolist(),references=[digest(p) for p in images],rms=rms)


def lipsync(path,film,shot,start):
    from pocketsphinx import Decoder,get_model_path
    rate=16000
    fps=film['fps']
    count=film['shots'][shot]['frames']
    if shot<0 or not 0<=start<count:raise ValueError('Invalid voice placement')
    pcm=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-map','0:a:0','-ac','1','-ar',str(rate),'-f','s16le','-'])
    samples=np.frombuffer(pcm,'<i2').astype(float)/32768
    if not len(samples) or np.max(np.abs(samples))<.001:raise ValueError('Empty voice source')
    phone=Path(get_model_path())/'en-us/en-us-phone.lm.bin'
    decoder=Decoder(lm=None,allphone=str(phone),samprate=rate,loglevel='ERROR')
    decoder.start_utt()
    decoder.process_raw(pcm,False,True)
    decoder.end_utt()
    phones=list(decoder.seg() or [])
    if not phones:raise ValueError('No phonetic alignment for this take')
    def frame_rms(i):
        window=samples[round(rate*i/fps):round(rate*(i+1)/fps)]
        return np.sqrt(np.mean(window**2)) if window.size else 0
    energy=np.array([frame_rms(i) for i in range(count-start)])
    if energy.max()<.001:raise ValueError('No speech inside shot')
    energy=np.clip(energy/max(.001,np.percentile(energy[energy>0],95)),0,1)
    keys=[]
    for i in range(count):
        j=i-start
        at=(j+.5)*100/fps
        sound=next((p.word for p in phones if p.start_frame<=at<p.end_frame+1),'SIL')
        level=energy[j] if j>=0 else 0
        press=sound in ('P','B','M')
        rounded=sound in ('W','OW','UW','OY','UH','AO','SH','CH')
        vowel=sound in ('AA','AH','AE','EH','ER','AY','AW','IY','IH','EY')
        jaw=0 if press else (.89 if vowel else .48)*level
        keys.append(dict(frame=i,jaw=round(float(jaw),4),press=float(press),pucker=round(float(level*.85 if rounded else 0),4)))
    return dict(audioSha256=digest(path),voiceStartFrame=start,performance=keys)


def verify(root):
    # --shot preserves the full film but writes one entry in its original folder.
    manifest=root/'proof.json' if (root/'proof.json').exists() else root/'review.json'
    review=json.loads(manifest.read_text())
    film=review['film']
    shots={shot['id']:(i,shot) for i,shot in enumerate(film['shots'])}
    entries=review['entries']
    if len(shots)!=len(film['shots']) or len(entries)!=(1 if manifest.name=='proof.json' else len(shots)):
        raise ValueError('Incomplete or ambiguous rig manifest')
    identities={}
    checked=[]
    for entry in entries:
        index,shot=shots.pop(entry['shot']['id'])
        if shot!=entry['shot'] or entry['clip']!=f'{index:03}/clip.mp4':
            raise ValueError('Stale shot or clip binding')
        folder=root/f'{index:03}'
        clip_hash=digest(folder/'clip.mp4')
        if clip_hash!=entry['sha256']:raise ValueError('Changed shot')
        if shot['route']=='staged' and any(actor.get('face') for actor in shot['actors']):
            receipt=json.loads((folder/'receipt.json').read_text())
            motion=entry.get('motion',{})
            if (clip_hash!=shot.get('renderedSha256') or clip_hash!=receipt['sha256']
                    or receipt.get('rigs')!=entry.get('rigs') or motion!=receipt.get('motion')
                    or motion.get('plateSha256')!=clip_hash or motion.get('shot')!=shot['id']
                    or motion.get('frames')!=shot['frames'] or motion.get('fps')!=film['fps']
                    or motion.get('motionSha256')!=digest(folder/'motion.json')):
                raise ValueError('Stale blocking, motion or rig receipt')
        for slot,actor in enumerate(entry['shot']['actors']):
            if not actor.get('face') or entry['shot']['route']!='staged':continue
            path=folder/f'rig-{slot}.glb'
            if digest(path)!=entry['rigs'][str(slot)]:raise ValueError('Changed rig')
            doc,buf=unpack(path.read_bytes())
            node_id,node=next((i,n) for i,n in enumerate(doc['nodes']) if n.get('name')=='GNMFace')
            if node['extras']['character']!=actor['face']:raise ValueError('Face binding changed')
            pin=[actor['rig'],actor['color'],actor['face']]
            if identities.setdefault(actor['id'],pin)!=pin:raise ValueError('Unapproved identity change')
            anim=doc['animations'][0]
            track=next(c for c in anim['channels'] if c['target']['path']=='weights' and c['target']['node']==node_id)
            sampler=anim['samplers'][track['sampler']]
            def samples(field):
                a=doc['accessors'][sampler[field]]
                view=doc['bufferViews'][a['bufferView']]
                if a['componentType']!=5126 or a['type']!='SCALAR':
                    raise ValueError('Invalid performance track')
                return np.frombuffer(buf,'<f4',count=a['count'],offset=view.get('byteOffset',0)+a.get('byteOffset',0))
            names=doc['meshes'][node['mesh']]['extras']['targetNames']
            values=samples('output')
            expected=performance_weights(actor,shot['frames'],names)
            times=(np.arange(shot['frames'])/film['fps']).astype('<f4')
            if not np.array_equal(samples('input'),times) or not np.array_equal(values,expected.astype('<f4').ravel()):
                raise ValueError('Baked timing or performance differs from the staged shot')
            checked.append(dict(actor=actor['id'],shot=shot['id'],blockingSha256=clip_hash,active=[n for n,v in zip(names,values.reshape(-1,len(names)).max(0)) if v>0]))
    if not checked:raise ValueError('No GNM performances found')
    return dict(checked=checked,visualApproval=False)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    commands=parser.add_subparsers(required=True,dest='action')
    fit_cmd=commands.add_parser('fit')
    fit_cmd.add_argument('output',type=Path)
    fit_cmd.add_argument('images',nargs='+',type=Path)
    speech=commands.add_parser('lipsync')
    speech.add_argument('audio',type=Path)
    speech.add_argument('film',type=Path)
    speech.add_argument('shot',type=int)
    speech.add_argument('output',type=Path)
    speech.add_argument('start',type=int,default=0,nargs='?')
    commands.add_parser('verify').add_argument('root',type=Path)
    a=parser.parse_args()
    if a.action=='verify':print(json.dumps(verify(a.root),indent=2))
    else:
        result=fit(a.images) if a.action=='fit' else lipsync(a.audio,json.loads(a.film.read_text()),a.shot,a.start)
        with a.output.open('x') as target:json.dump(result,target,allow_nan=False)
