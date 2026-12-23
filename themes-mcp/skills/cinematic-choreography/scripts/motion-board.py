"""Build a local synchronized review board from takes and themes_review_motion reports."""
import argparse
import base64
import json
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("manifest", type=Path, help="JSON array of title, video, take and report paths")
parser.add_argument("output", type=Path)
parser.add_argument("--font", type=Path)
args = parser.parse_args()
rows = []
for entry in json.loads(args.manifest.read_text()):
    def path(key):
        return (args.manifest.parent / entry[key]).resolve(strict=True)
    report = json.loads(path("report").read_text())
    take = json.loads(path("take").read_text())
    frames = take["frames"]
    if len(report["graph"]["speeds"]) != len(frames):
        raise ValueError("Mismatched graph length")
    names = sorted({t["id"] for f in frames for t in f.get("tracks", [])})
    tracks = []
    for f in frames:
        boxes = {t["id"]: t.get("box") for t in f.get("tracks", []) if not t.get("hidden")}
        tracks.append([boxes.get(n) for n in names])
    rows.append(dict(title=entry["title"], video=path("video").as_uri(), fps=take["fps"],
                     tracks=tracks, names=names, **{k: report[k] for k in ("graph","findings","total","gaps")}))
if not rows:
    raise ValueError("Supply at least one take")
template = Path(__file__).with_name("motion-board.html").read_text()
font = ""
if args.font:
    encoded = base64.b64encode(args.font.read_bytes()).decode()
    font = "@font-face{font-family:Inter;src:url(data:font/woff2;base64," + encoded + ")}"
args.output.write_text(template.replace("/*FONT*/",font).replace("/*DATA*/",json.dumps(rows,allow_nan=False).replace("<",r"\u003c")))
