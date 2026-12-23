"""Short-lived, device-only handoff for a single checkpointed review export."""
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import time
from urllib.parse import urlsplit

from projects import HOME, ID, read, write
from replica import digest, valid

MOVIES = {".mp4": "mov", ".mov": "mov", ".webm": "matroska"}
STILLS = {".png": "png_pipe", ".jpg": "jpeg_pipe", ".jpeg": "jpeg_pipe", ".webp": "webp_pipe"}
OUTPUT = re.compile(r"(?:^|[_. -])(review|deliverable|final|export)(?:[_. -]|$)", re.I)
LIMIT = 64 * 1024 * 1024


def select(root, project, explicit=None):
    versions = project["versions"][:100]
    if explicit:
        versions = [v for v in versions if v.get("preview") == explicit]
        if len(versions) != 1:
            raise ValueError("Choose a single indexed preview relative to this project.")
    if not versions:
        return
    row = versions[0]
    rel = row.get("preview")
    if not rel:
        return
    file = root / rel
    # Discovery indexes working media too. It is never sufficient to publish.
    if not explicit and re.search(r"(?:^|[./_ -])(inputs?|refs?|references?|assets?|working[-_]files|tests?\d*|sources?|raw|archive)(?:[./_ -]|$)",rel,re.I):
        return
    if not explicit and not (OUTPUT.search(file.stem) or file.parent.name.lower() in
                             {"deliverables", "exports", "final", "finals", "reviews"}):
        return
    if (not valid(rel) or len(rel) > 600 or file.suffix.lower() not in {**MOVIES, **STILLS}
            or file.resolve(strict=True) != file or not file.is_file() or file.stat().st_nlink != 1
            or sum(v["label"] == row["label"] for v in project["versions"][:100]) != 1):
        raise ValueError("Expected one unlinked review export for this version.")
    return row, file


def encode(file, folder):
    ext = file.suffix.lower()
    movie = ext in MOVIES
    base = ["ffmpeg", "-nostdin", "-loglevel", "error", "-protocol_whitelist", "file",
            "-f", (MOVIES if movie else STILLS)[ext], "-i", str(file),
            "-map", "0:v:0", "-map_metadata", "-1", "-map_chapters", "-1"]
    def run(options, dest, limit):
        subprocess.run(base + options + ["-fs", str(limit + 1), str(dest)],
                       check=True, timeout=180, stderr=subprocess.DEVNULL)
        if not 0 < dest.stat().st_size <= limit:
            raise ValueError("Export exceeds the private review size limit.")
    jpg = folder / "review.jpg"
    if not movie:
        run(["-frames:v", "1", "-q:v", "2"], jpg, 5*1024*1024)
        return jpg, None
    video = folder / "review.mp4"
    # Copy a browser-ready deliverable exactly. Normalize other movie formats.
    meta = json.loads(subprocess.check_output(["ffprobe","-v","error","-protocol_whitelist","file",
        "-f",MOVIES[ext],"-show_entries","stream=codec_name,codec_type,pix_fmt","-of","json",str(file)],
        timeout=20,stderr=subprocess.DEVNULL))["streams"]
    if (ext == ".mp4" and [s["codec_name"] for s in meta if s["codec_type"] == "video"] == ["h264"]
            and all(s["codec_name"] in ("h264","aac") for s in meta)
            and any(s.get("pix_fmt") == "yuv420p" for s in meta)):
        if file.stat().st_size > LIMIT:
            raise ValueError("Choose a review MP4 up to 64 MiB.")
        shutil.copyfile(file, video)
    else:
        run(["-map","0:a:0?","-c:v","libx264","-pix_fmt","yuv420p","-threads","2","-crf","20",
             "-vf","pad=ceil(iw/2)*2:ceil(ih/2)*2","-c:a","aac","-movflags","+faststart"],video,LIMIT)
    run(["-frames:v","1","-vf","scale=480:480:force_original_aspect_ratio=decrease","-q:v","3"],jpg,1024*1024)
    return video, jpg


def status_path(pid):
    if not ID.fullmatch(pid):
        raise ValueError("Invalid project identity.")
    return HOME / "deliveries" / (pid + ".json")


def status(pid, wait=False):
    deadline = time.monotonic() + (280 if wait else 0)
    while True:
        state = read(status_path(pid), {"status":"local"})
        if state["status"] not in ("waiting","uploading") or time.monotonic() >= deadline:
            return state
        time.sleep(1)


def start(root, project, explicit=None):
    selected = select(root, project, explicit)
    if not selected:
        write(status_path(project["projectId"]),dict(status="local"))
        return None
    row, file = selected
    pid = project["projectId"]
    path = status_path(pid)
    path.parent.mkdir(parents=True, mode=0o700, exist_ok=True)
    folder = Path(tempfile.mkdtemp(dir=path.parent))
    try:
        before = file.stat()
        media, poster = encode(file, folder)
        after = file.stat()
        if (before.st_ino, before.st_mtime_ns, before.st_size) != (after.st_ino, after.st_mtime_ns, after.st_size):
            raise ValueError("Export changed during encoding. Checkpoint again.")
        verifier = secrets.token_hex(32)
        item = dict(challenge=hashlib.sha256(verifier.encode()).hexdigest(),
                    label=row["label"], modified=row["modified"], path=row["preview"],
                    digest=digest(media),size=media.stat().st_size)
        if poster:
            item.update(posterDigest=digest(poster),posterSize=poster.stat().st_size)
        write(folder/"job.json",dict(projectId=pid,verifier=verifier,item=item))
        write(path,dict(status="waiting",label=item["label"],challenge=item["challenge"]))
        subprocess.Popen([sys.executable,"-B",str(Path(__file__).resolve()),str(folder)],
                         stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
                         start_new_session=True,close_fds=True)
        return item
    except BaseException:
        shutil.rmtree(folder)
        raise


def request(job, action):
    conn = http.client.HTTPSConnection("www.themegen.ai",timeout=100 if action=="finish" else 12)
    try:
        body = json.dumps(dict(projectId=job["projectId"],verifier=job["verifier"],action=action))
        conn.request("POST","/api/creative-projects/delivery",body,{"Content-Type":"application/json"})
        response = conn.getresponse()
        if response.status == 404 and action=="prepare":
            return None
        if response.status != 200:
            raise ValueError("Checkpoint authorization expired or changed.")
        return json.loads(response.read(32768))
    finally:
        conn.close()


def upload(url, file):
    target = urlsplit(url)
    if (target.scheme != "https" or not re.fullmatch(r"[a-z0-9.-]+\.r2\.cloudflarestorage\.com",target.netloc)
            or "/project-reviews/" not in target.path):
        raise ValueError("Unexpected upload destination.")
    conn = http.client.HTTPSConnection(target.hostname,timeout=90)
    try:
        with file.open("rb") as body:
            conn.request("PUT",target.path+"?"+target.query,body,{
                "Content-Type":"video/mp4" if file.suffix==".mp4" else "image/jpeg",
                "If-None-Match":"*","Content-Length":str(file.stat().st_size)})
            # A retry can encounter an existing object. The server verifies its bytes.
            if conn.getresponse().status not in (200,201,204,412):
                raise ValueError("Private upload failed.")
    finally:
        conn.close()


def worker(folder):
    job = read(folder/"job.json")
    item = job["item"]
    path = status_path(job["projectId"])
    def current():
        return read(path,{}).get("challenge") == item["challenge"]
    def report(value):
        if current():
            write(path,dict(status=value,label=item["label"],challenge=item["challenge"]))
    try:
        deadline = time.monotonic()+120
        while current() and time.monotonic()<deadline:
            reply = request(job,"prepare")
            if reply:
                break
            time.sleep(4)
        else:
            return report("expired")
        if reply["status"] == "ready":
            report("uploading")
            files = {digest(f):f for f in folder.glob("review.*")}
            for entry in reply["uploads"]:
                if not current():
                    return
                upload(entry["url"],files[entry["hash"]])
            reply = request(job,"finish")
        report("published" if reply["status"]=="published" and reply["label"]==item["label"] else "failed")
    except Exception:
        report("failed")
    finally:
        shutil.rmtree(folder)


if __name__ == "__main__":
    directory=Path(sys.argv[1]).resolve(strict=True)
    if directory.parent == (HOME/"deliveries").resolve() and directory.name.startswith("tmp"):
        worker(directory)
