# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=1.26,<3", "opencv-python-headless>=4.10,<6"]
# ///
"""Project a local planar RGBA insert with saved engine transforms, without fitting pixels."""
import argparse
import json
from pathlib import Path
import subprocess
import cv2
import numpy as np
from engine_motion import check_video, digest, seal, validate


def project(data,row,target,corners):
    def mat(m):return np.asarray(m,dtype=np.float64).reshape(4,4)
    transform=mat(row['projection']) @ mat(row['view']) @ mat(row['world'][target])
    clip=(transform @ np.column_stack((corners,np.ones(4))).T).T
    if np.any(clip[:,3]<=0) or np.any(np.abs(clip[:,2])>clip[:,3]):
        raise ValueError(f"Plane crosses camera or clipping range at frame {row['frame']}")
    xy=clip[:,:2]/clip[:,3:]
    return ((xy*[.5,-.5]+.5)*[data['width'],data['height']]-.5).astype(np.float32)


def composite(args):
    plan=json.loads(args.plan.read_text())
    data=json.loads(args.motion.read_text())
    targets=validate(data)
    if (digest(args.motion)!=plan['motionSha256'] or data['plateSha256']!=plan['plateSha256']
        or plan['engine']!=data['engine'] or plan['shot']!=data['shot'] or plan['target'] not in targets
        or (data['width'],data['height'],data['fps'],len(data['frames']))!=tuple(plan[k] for k in ('width','height','fps','frames'))):
        raise ValueError('Motion, target or plan changed')
    check_video(args.clip,data)
    if digest(args.art)!=plan['artSha256']:raise ValueError('Artwork changed')
    art=cv2.imread(str(args.art),cv2.IMREAD_UNCHANGED)
    if art is None or art.ndim!=3 or art.shape[2]!=4 or art.dtype!=np.uint8:
        raise ValueError('Expected an 8-bit RGBA image')
    h,w=art.shape[:2]
    src=np.float32([[-.5,-.5],[w-.5,-.5],[w-.5,h-.5],[-.5,h-.5]])
    rgba=art.astype(np.float32)/255
    rgba[:,:,:3]*=rgba[:,:,3:]
    corners=np.array(plan['corners'],dtype=np.float64)
    if corners.shape!=(4,3) or not np.isfinite(corners).all() or np.linalg.matrix_rank(corners[1:]-corners[0],tol=1e-6)!=2:
        raise ValueError('Use four coplanar corners in TL, TR, BR, BL order')
    if bool(args.matte)!=bool(plan.get('matteSha256')):raise ValueError('Supply the planned visibility matte')
    matte=None
    if args.matte:
        if digest(args.matte)!=plan['matteSha256']:raise ValueError('Visibility matte changed')
        check_video(args.matte,{**data,'plateSha256':None})
        matte=cv2.VideoCapture(str(args.matte))
    video=cv2.VideoCapture(str(args.clip))
    args.out.mkdir(parents=True,exist_ok=False)
    tracks=[]
    for i,row in enumerate(data['frames']):
        ok,base=video.read()
        if not ok or base.shape[:2]!=(data['height'],data['width']):raise ValueError('Frame decode failed or rotated')
        dst=project(data,row,plan['target'],corners)
        if not np.isfinite(dst).all() or not cv2.isContourConvex(dst) or cv2.contourArea(dst)<.01:
            raise ValueError(f'Invalid plane at frame {i}')
        tracks.append(dict(frame=i,corners=dst.tolist()))
        warp=cv2.warpPerspective(rgba,cv2.getPerspectiveTransform(src,dst),(data['width'],data['height']))
        if matte is not None:
            ok,mask=matte.read()
            if not ok or mask.shape!=base.shape:raise ValueError('Matte decode failed')
            warp*=cv2.cvtColor(mask,cv2.COLOR_BGR2GRAY)[:,:,None]/255
        result=warp[:,:,:3]*255+base*(1-warp[:,:,3:])
        if not cv2.imwrite(str(args.out/f'{i:06}.png'),np.clip(np.rint(result),0,255).astype(np.uint8)):
            raise OSError('Could not save composite')
    video.release()
    if matte is not None:matte.release()
    subprocess.run(['ffmpeg','-v','error','-framerate',str(data['fps']),'-i',args.out/'%06d.png',
        '-i',args.clip,'-map','0:v','-map','1:a?','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-c:a','copy',
        args.out/'composite.mp4'],check=True)
    (args.out/'plan.json').write_text(json.dumps(plan,indent=2))
    (args.out/'projection.json').write_text(json.dumps(dict(frames=tracks,outputSha256=digest(args.out/'composite.mp4'))))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    commands=parser.add_subparsers(dest='action',required=True)
    bind=commands.add_parser('bind')
    comp=commands.add_parser('apply')
    for sub in (bind,comp):
        sub.add_argument('clip',type=Path)
        sub.add_argument('motion',type=Path)
    comp.add_argument('plan',type=Path)
    comp.add_argument('art',type=Path)
    comp.add_argument('--matte',type=Path)
    for sub in (bind,comp):sub.add_argument('out',type=Path)
    args=parser.parse_args()
    if args.action=='bind':
        data=json.loads(args.motion.read_text())
        check_video(args.clip,data)
        args.out.mkdir(parents=True,exist_ok=False)
        receipt=seal(data,args.clip,args.out/'motion.json')
        (args.out/'receipt.json').write_text(json.dumps(dict(motion=receipt),indent=2))
    else:composite(args)
