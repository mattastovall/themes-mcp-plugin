# /// script
# requires-python = ">=3.10"
# dependencies = ["opencv-python-headless==4.10.0.84", "numpy>=1.26,<3"]
# ///
"""Local full-cadence reader for observe-video.mjs. Input is a local movie and candidate cuts in ms."""
import base64
import json
import math
import re
import subprocess
import sys
import tempfile
from functools import lru_cache

import cv2 as cv
import numpy as np


def pictures(path):
    # Match the existing inspection clock, including nonzero video stream offsets.
    # PPM carries the dimensions after autorotation. Read the actual filter timestamps.
    cmd = [
        "ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-xerror",
        "-protocol_whitelist", "file", "-format_whitelist", "mov,matroska,webm",
        "-threads", "2", "-copyts", "-start_at_zero", "-i", path, "-map", "0:V:0",
        "-vf", "scale=w='min(iw,384)':h='min(ih,384)':force_original_aspect_ratio=decrease,showinfo",
        "-fps_mode", "passthrough", "-frames:v", "12001", "-f", "image2pipe", "-vcodec", "ppm", "-",
    ]
    # Spool just the decoder log. Each frame is processed before reading the next.
    with tempfile.TemporaryFile() as log, subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=log) as proc:
        stream = proc.stdout
        i = 0
        while magic := stream.readline():
            w, h = map(int, stream.readline().split())
            if magic != b"P6\n" or stream.readline() != b"255\n" or min(w, h) < 16:
                raise ValueError("Unsupported decoded picture")
            if i == 12000:
                raise ValueError("Use a clip of at most 12000 frames")
            frame = np.frombuffer(stream.read(w*h*3), np.uint8).reshape(h, w, 3)
            yield frame
            i += 1
        if proc.wait() or i < 2:
            raise ValueError("Failed to decode at least two video frames")
        log.seek(0)
        trace = log.read()
        timebase = re.search(rb"config in time_base: (\d+)/(\d+)", trace)
        ticks = re.findall(rb"Parsed_showinfo_.*?\bn:\s*(\d+)\s+pts:\s*(-?\d+)", trace)
        if not timebase or [int(n) for n, _ in ticks] != list(range(i)):
            raise ValueError("Incomplete video clock")
        ms = int(timebase[1])*1000 / int(timebase[2])
        times = [round(int(t)*ms, 4) for _, t in ticks]
        if any(b <= a for a, b in zip(times, times[1:])):
            raise ValueError("Non-monotonic presentation timestamps")
        yield times


def fit(a, b):
    """Robust dominant similarity, in display pixels. Do not extrapolate a tiny patch."""
    pts = cv.goodFeaturesToTrack(a, 180, .012, 5)
    if pts is None or len(pts) < 8:
        return None
    opts = dict(winSize=(17, 17), maxLevel=3)
    dst, good, error = cv.calcOpticalFlowPyrLK(a, b, pts, None, **opts)
    back, ok, _ = cv.calcOpticalFlowPyrLK(b, a, dst, None, **opts)
    mask = ((good & ok)[:, 0] > 0) & (error[:, 0] < 23) & (np.linalg.norm((back-pts)[:, 0], axis=1) < 1.5)
    if mask.sum() < 8:
        return None
    matrix, inside = cv.estimateAffinePartial2D(pts[mask], dst[mask], ransacReprojThreshold=1.6)
    if matrix is None or inside.sum() < max(8, .55*mask.sum()):
        return None
    h, w = a.shape
    area = cv.contourArea(cv.convexHull(pts[mask][inside[:, 0] > 0])) / (w*h)
    if area < .045 or not .6 < np.linalg.norm(matrix[:, 0]) < 1.6:
        return None
    # Support is a diagnostic, not a calibrated probability.
    return matrix, [round(float(inside.sum()/len(pts)), 3), round(area, 3)]


@lru_cache(maxsize=1)
def zones(h, w):
    # Elliptical bands follow the frame aspect, directions remain in square pixels.
    y, x = np.ogrid[:h, :w]
    x, y = x.astype(np.float32)-(w-1)/2, y.astype(np.float32)-(h-1)/2
    distance = np.maximum(1, np.hypot(x, y))
    bands = np.digitize(np.hypot(x*2/w, y*2/h), [.38, .78]).ravel()
    return x/distance, y/distance, bands, np.bincount(bands)


def pair(a, b):
    h, w = a.shape
    diag = math.hypot(w, h)
    change = float(cv.absdiff(a, b).mean()/255)
    row = dict(change=round(change, 4), luma=round(float(b.mean()/255), 4))
    model = fit(a, b)
    if model:
        matrix, row["support"] = model
        dx, dy = matrix @ [w/2, h/2, 1] - [w/2, h/2]
        row["global"] = [dx/w, dy/h, math.log(np.linalg.norm(matrix[:, 0])),
                         math.degrees(math.atan2(matrix[1, 0], matrix[0, 0]))]
    if not model and change > .14:
        return row
    flow = cv.calcOpticalFlowFarneback(a, b, None, .5, 3, 15, 3, 5, 1.2, 0)
    mag = cv.magnitude(flow[..., 0], flow[..., 1])
    mag = np.where(mag < .05, 0, mag)
    # Use the whole image for the mean. Keep the fast tail and spatial extent separately.
    p75, p95, p99 = np.quantile(mag, [.75, .95, .99])
    fast = mag[mag >= max(p75, .05)]
    row.update(speed=float(np.minimum(mag, p99).mean())/diag,
               fast=float(np.median(fast))/diag if fast.size else 0, p95=p95/diag,
               area=round(float(np.mean(mag >= .35)), 4))
    if mag.any():
        ux, uy, bands, counts = zones(h, w)
        radial = np.where(mag > 0, flow[..., 0]*ux+flow[..., 1]*uy, 0)
        # Keep both polarities. An average can cancel simultaneous inward/outward flow.
        row["radial"] = np.stack([
            np.bincount(bands, weights=np.maximum(0, s*radial).ravel())/counts/diag
            for s in (-1, 1)
        ], axis=1)
        angle = cv.phase(flow[..., 0], flow[..., 1], angleInDegrees=True)
        bins = ((angle+22.5)//45).astype(int) % 8
        hist = np.bincount(bins.ravel(), weights=mag.ravel(), minlength=8)
        row["directions"] = np.round(hist/hist.sum(), 3).tolist()
    if model:
        # Unsupported, flat areas do not prove independent movement.
        y, x = np.ogrid[:h, :w]
        tx, ty = matrix - np.eye(2, 3)
        error = np.hypot(flow[..., 0] - (tx[0]*x+tx[1]*y+tx[2]),
                         flow[..., 1] - (ty[0]*x+ty[1]*y+ty[2]))
        valid = cv.cornerMinEigenVal(a, 5) > .0001
        if valid.any():
            row["residual"] = float(np.maximum(error[valid]-.15, 0).mean())/diag
    return row


def analyze(path, cuts):
    rows, thumbs = [], []
    prev = None
    for pic in pictures(path):
        if isinstance(pic, list):
            times = pic
            break
        gray = cv.cvtColor(pic, cv.COLOR_RGB2GRAY)
        if prev is not None and prev.shape != gray.shape:
            raise ValueError("Variable dimensions require conforming")
        rows.append(pair(prev, gray) if prev is not None else {"luma": round(float(gray.mean()/255), 4)})
        if (len(rows)-1) % 6 == 0:
            h, w = gray.shape
            size = (round(w*112/max(h,w)), round(h*112/max(h,w)))
            mini = cv.resize(pic, size, interpolation=cv.INTER_AREA)
            jpg = cv.imencode(".jpg", cv.cvtColor(mini, cv.COLOR_RGB2BGR), [cv.IMWRITE_JPEG_QUALITY, 72])[1]
            thumbs.append([len(rows)-1, base64.b64encode(jpg).decode("ascii")])
        prev = gray
    pts = np.asarray(times)
    boundaries = set()
    for t in cuts:
        k = int(np.searchsorted(pts, t))
        nearest = min((k-1, k), key=lambda i: abs(times[i]-t) if 0 <= i < len(times) else math.inf)
        if nearest <= 0 or abs(times[nearest]-t) > .51:
            raise ValueError("Expected the timestamp of the first incoming frame")
        boundaries.add(nearest)
    for i, (t, r) in enumerate(zip(times, rows)):
        r["ms"] = t
        if not i:
            continue
        if i in boundaries or "speed" not in r:
            rows[i] = dict(ms=t, change=r["change"], luma=r["luma"],
                           gap="scene" if i in boundaries else "untracked change")
            continue
        hz = 1000/(t-times[i-1])
        if "radial" in r:
            r["radial"] = np.round(r["radial"]*hz, 5).tolist()
        for key in ("speed", "fast", "p95", "residual"):
            if key in r:
                r[key] = round(float(r[key])*hz, 5)
        if "global" in r:
            r.update(zip(["x", "y", "scale", "roll"], [round(float(v)*hz, 5) for v in r.pop("global")]))
    return dict(frames=rows, thumbs=thumbs, analysisSize=[w, h], opencv=cv.__version__, numpy=np.__version__)


if __name__ == "__main__":
    cv.setNumThreads(1)
    cv.setRNGSeed(0)
    cv.ocl.setUseOpenCL(False)
    print(json.dumps(analyze(sys.argv[1], json.load(sys.stdin)), separators=(",", ":"), allow_nan=False))
