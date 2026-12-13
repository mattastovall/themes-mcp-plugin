# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=1.26,<3", "opencv-python-headless>=4.10,<6"]
# ///
"""Build source-frame evidence for each claim, without assigning verdicts."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import cv2
import numpy as np

def build(source, verification, out, brief):
    proof = verification['proof']
    with source.open('rb') as f:
        sha = hashlib.file_digest(f, 'sha256').hexdigest()
    if sha != proof['candidateSha256']:
        raise ValueError('Candidate changed')
    video = cv2.VideoCapture(str(source))
    fps = video.get(cv2.CAP_PROP_FPS)
    count = int(video.get(cv2.CAP_PROP_FRAME_COUNT))
    if count < 3 or fps <= 0 or abs(proof['durationSeconds'] * fps - count) > .5:
        raise ValueError('Check source duration and constant frame rate')
    out.mkdir(parents=True, exist_ok=False)
    checks = []
    groups = {}
    for r in verification['reports']:
        for i, claim in enumerate(r['decision']['defects']):
            t = claim['seconds']
            if not 0 <= t <= proof['durationSeconds']:
                raise ValueError('Out of range claim')
            center = min(count-1, math.floor(t*fps))
            start = max(0,min(center-1,count-3))
            samples = list(range(start,start+3))
            checks.append(dict(providerRequestId=r['providerRequestId'],index=i,axis='',decision='',
                               subject='',reference='',evidence='',
                               samples=[dict(frame=n,subject='',reference='') for n in samples]))
            groups[center] = sorted(set(samples + [max(0,center-round(fps/2)), min(count-1,center+round(fps/2))]))
    needed = {n for frames in groups.values() for n in frames}
    tiles = {}
    for n in range(count):
        ok, image = video.read()
        if not ok:
            raise ValueError('Incomplete decode')
        if n not in needed:
            continue
        if not cv2.imwrite(str(out/f'{n}.png'),image):
            raise OSError('Frame write failed')
        scale = min(1,360/image.shape[1])
        tile = cv2.resize(image,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA)
        tile = cv2.copyMakeBorder(tile,32,0,0,0,cv2.BORDER_CONSTANT)
        cv2.putText(tile,f'{n}   {n/fps:.3f}s',(5,23),cv2.FONT_HERSHEY_SIMPLEX,.58,(255,255,255),1,cv2.LINE_AA)
        tiles[n] = tile
    video.release()
    for center, frames in groups.items():
        if not cv2.imwrite(str(out/f'claim-{center}.jpg'), np.hstack([tiles[n] for n in frames])):
            raise OSError('Sheet write failed')
    (out/'draft.json').write_text(json.dumps(dict(candidateSha256=sha,fps=fps,brief=brief,checks=checks),indent=2))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for arg in ['source','verification','out']:
        parser.add_argument(arg,type=Path)
    parser.add_argument('--brief',required=True)
    a=parser.parse_args()
    build(a.source,json.loads(a.verification.read_text()),a.out,a.brief)
