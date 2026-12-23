# /// script
# requires-python = ">=3.10"
# dependencies = ["opencv-python-headless>=4.10", "numpy>=1.26"]
# ///
"""Generate picture evidence from a constant-frame-rate preview, optionally joined to evaluated poses."""
import argparse
import hashlib
import json
import math
import engine_motion
import cv2
import numpy as np

parser = argparse.ArgumentParser()
parser.add_argument("video")
parser.add_argument("output")
parser.add_argument("--poses")
parser.add_argument("--bounds", help="JSON map of engine target to local [minXYZ,maxXYZ] corners")
parser.add_argument("--source", choices=["themes","hyperframes"], default="themes")
args = parser.parse_args()
cv2.setNumThreads(1)
video = cv2.VideoCapture(args.video)
fps = video.get(cv2.CAP_PROP_FPS)
if not fps:
    raise ValueError("Cannot decode video")
data = dict(source="video", fps=fps, frames=[])
if args.poses:
    with open(args.poses) as f:
        data = json.load(f)
    if abs(data["fps"]-fps) > 0.001:
        raise ValueError("Pose and preview rates differ")
if data.get("format") == "engine-motion/v1":
    engine_motion.validate(data)
    engine_motion.check_video(args.video, data)
    with open(args.bounds) as file:
        bounds = json.load(file)
    frames = []
    for row in data["frames"]:
        view = np.array(row["view"]).reshape(4, 4)
        camera = np.linalg.inv(view)
        axis = cv2.Rodrigues(camera[:3, :3])[0].ravel()
        angle = np.linalg.norm(axis)
        rotation = [math.cos(angle/2), *(axis * (.5 if angle == 0 else math.sin(angle/2)/angle))]
        projection = np.array(row["projection"]).reshape(4, 4) @ view
        tracks = []
        for key, (lo, hi) in bounds.items():
            world = np.array(row["world"][key]).reshape(4, 4)
            points = np.array([[x,y,z,1] for x in (lo[0],hi[0]) for y in (lo[1],hi[1])
                               for z in (lo[2],hi[2])])
            clip = points @ (projection @ world).T
            t = dict(id=key, position=world[:3,3].tolist())
            if (clip[:,3] > 0).all():
                screen = (clip[:,:2]/clip[:,3:] * [.5,-.5]) + .5
                size = np.ptp(screen, axis=0)
                if min(size) > 0:
                    t["box"] = [*screen.min(axis=0), *size]
            tracks.append(t)
        frames.append(dict(position=camera[:3,3].tolist(), rotation=rotation, tracks=tracks))
    data = dict(source="blender" if data["engine"]=="blender" else args.source, fps=fps, frames=frames)
prev = None
expected = int(round(video.get(cv2.CAP_PROP_FRAME_COUNT)))
i = 0
while True:
    ok, image = video.read()
    if not ok:
        break
    small = cv2.resize(image, (144, 144), interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    p = dict(digest=hashlib.sha256(image).hexdigest())
    if prev is not None:
        delta = cv2.absdiff(small, prev)
        p["change"] = round(float(delta.mean()/255), 5)
        p["area"] = round(float(np.mean(delta.max(axis=2) > 20)), 5)
        corners = cv2.goodFeaturesToTrack(last, 120, .015, 5)
        if corners is not None and len(corners) >= 6:
            to, good, err = cv2.calcOpticalFlowPyrLK(last, gray, corners, None, winSize=(15,15), maxLevel=2)
            keep = (good[:,0] == 1) & (err[:,0] < 18)
            if keep.sum() >= 6:
                matrix, inliers = cv2.estimateAffinePartial2D(corners[keep], to[keep], ransacReprojThreshold=2)
                if matrix is not None and inliers.sum() >= max(6, len(inliers)*.55):
                    x, y = matrix @ [0.5, 0.5, 1/144] - .5
                    scale = np.linalg.norm(matrix[:,0])
                    if scale > .01:
                        p["flow"] = [round(float(v), 6) for v in (x, y, np.log(scale))]
    if not args.poses:
        data["frames"].append({})
    data["frames"][i]["picture"] = p
    prev, last = small, gray
    i += 1
video.release()
if i != len(data["frames"]) or i < 2 or i != expected:
    raise ValueError("Incomplete or mismatched frame sequence")
with open(args.output, "w") as out:
    json.dump(data, out, separators=(",", ":"), allow_nan=False)
