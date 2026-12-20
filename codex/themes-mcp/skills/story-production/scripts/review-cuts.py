"""Make outgoing/incoming frame pairs for a CFR delivery. Requires ffmpeg and Pillow."""
import argparse
from fractions import Fraction
from io import BytesIO
from pathlib import Path
from statistics import correlation, StatisticsError
import json
import subprocess

from PIL import Image, ImageChops, ImageDraw, ImageStat

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("movie", type=Path)
parser.add_argument("--fps", type=Fraction, required=True)
parser.add_argument("--cuts", required=True, help="Comma-separated incoming frame numbers, zero-based")
parser.add_argument("--out", type=Path, required=True)
args = parser.parse_args()
cuts = [int(x) for x in args.cuts.split(",")]
if cuts != sorted(set(cuts)) or cuts[0] < 1 or args.fps <= 0:
    parser.error("Supply positive, strictly increasing cut frames and a positive fps.")
probe = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0",
    "-show_entries", "stream=avg_frame_rate", "-of", "csv=p=0", str(args.movie)], text=True)
if Fraction(probe.strip()) != args.fps:
    parser.error("Frame rate differs from the supplied CFR timeline.")
args.out.mkdir(parents=True, exist_ok=True)
rows = []
reports = []
for cut in cuts:
    pair = []
    for frame in [cut - 1, cut]:
        png = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(args.movie),
            "-vf", f"select=eq(n\\,{frame}),scale=240:-2", "-frames:v", "1",
            "-f", "image2pipe", "-vcodec", "png", "-"])
        if not png:
            parser.error(f"Frame {frame} is outside the render.")
        pair.append(Image.open(BytesIO(png)).convert("RGB"))
    width, height = pair[0].size
    # The central picture reduces the influence of subtitles and platform chrome.
    crop = (0, height // 8, width, height * 3 // 4)
    diff = ImageChops.difference(pair[0].crop(crop), pair[1].crop(crop))
    delta = sum(ImageStat.Stat(diff).mean) / (3 * 255)
    layout = [list(im.crop(crop).convert("L").resize((12, 16)).getdata()) for im in pair]
    try:
        similarity = correlation(*layout)
    except StatisticsError:
        similarity = None
    flag = delta < .10 or (similarity is not None and similarity >= .85)
    row = Image.new("RGB", (width * 2, height + 24))
    for i, image in enumerate(pair):
        row.paste(image, (width * i, 24))
    ImageDraw.Draw(row).text((4, 4), f"Frames {cut-1} / {cut}    {float(cut/args.fps):.2f}s    RGB delta {delta:.3f}    {'REVIEW' if flag else ''}", fill="white")
    rows.append(row)
    reports.append(dict(incomingFrame=cut, meanRgbDifference=delta, layoutCorrelation=similarity, reviewSimilarFrames=flag))
sheet = Image.new("RGB", (rows[0].width, sum(row.height for row in rows)))
for i, row in enumerate(rows):
    sheet.paste(row, (0, i * row.height))
sheet.save(args.out / "cut-pairs.jpg", quality=92)
(args.out / "cut-pairs.json").write_text(json.dumps(reports, indent=2))
