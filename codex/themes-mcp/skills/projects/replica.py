"""Private immutable file snapshots. Never restore on top of a working tree."""
import hashlib
import json
import os
import re
import shutil
import tempfile
import time
from pathlib import Path
from contextlib import contextmanager
from projects import HOME, read, write

EXT = set("blend aep c4d psd prproj fcpxml fig usd usdz glb gltf fbx obj mtl hdr exr mov mp4 webm m4v mp3 wav ogg flac aac m4a jpg jpeg png webp avif gif tif tiff svg html css js cjs mjs ts tsx jsx py sh json txt md srt vtt otf ttf woff woff2".split())
EXCLUDE = {"__pycache__", "node_modules", "vendor", "cache", "venv", "tmp", "temp", "dist", "build", "coverage"}
PRIVATE = re.compile(r"(^|[._-])(credentials?|secrets?|tokens?|passwords?|cookies?|sessions?|auth|private|service.account|transcript|context-project|motion\.json)([._-]|$)",re.I)
HEX = re.compile("[a-f0-9]{64}")


def valid(path):
    return (isinstance(path,str) and 0 < len(path) <= 768 and not re.search(r"[\\:\x00-\x1f]",path)
            and all(part and not part.startswith(".") and part.lower() not in EXCLUDE and not PRIVATE.search(part) for part in path.split("/"))
            and path.rsplit(".",1)[-1].lower() in EXT)


def digest(file):
    h=hashlib.sha256()
    with file.open("rb") as src:
        for chunk in iter(lambda:src.read(1024*1024),b""):
            h.update(chunk)
    return h.hexdigest()


def sources(root):
    for directory,dirs,files in os.walk(root):
        folder=Path(directory)
        dirs[:]=[s for s in dirs if not s.startswith(".") and s.lower() not in EXCLUDE and not (folder/s).is_symlink()]
        for name in files:
            file=folder/name
            path=file.relative_to(root).as_posix()
            if valid(path) and not file.is_symlink() and file.is_file() and file.resolve().is_relative_to(root):
                yield path,file


class Replica:
    def __init__(self,base=HOME/"replica"):
        self.base=base
        self.objects=base/"objects"
        self.objects.mkdir(parents=True,exist_ok=True,mode=0o700)

    @contextmanager
    def lock(self):
        import fcntl
        with (self.base/"lock").open("a") as lock:
            fcntl.flock(lock,fcntl.LOCK_EX)
            yield

    def blob(self,key):
        if not HEX.fullmatch(key):
            raise ValueError("Invalid content reference")
        return self.objects/key

    def store(self,src,size,expected=None):
        h=hashlib.sha256()
        with tempfile.NamedTemporaryFile(dir=self.objects,delete=False) as out:
            temp=Path(out.name)
            try:
                while size:
                    buf=src.read(min(size,1024*1024))
                    if not buf:
                        raise ValueError("Incomplete source")
                    h.update(buf)
                    out.write(buf)
                    size-=len(buf)
                out.flush()
                key=h.hexdigest()
                if expected and key!=expected:
                    raise ValueError("Content changed during transfer")
                target=self.blob(key)
                if not target.exists():
                    os.replace(temp,target)
                return key
            finally:
                temp.unlink(missing_ok=True)

    def head(self,pid,rev=None):
        directory=self.base/pid
        if rev is None:
            rev=read(directory/"head.json",0)
        if not isinstance(rev,int) or rev<0:
            raise ValueError("Invalid revision")
        if not rev:
            return {"revision":0,"files":{},"memory":""}
        item=read(directory/f"{rev}.json")
        if not item or rev>read(directory/"head.json",0):
            raise ValueError("Unknown revision")
        return item

    def commit(self,pid,expected,files,memory="",message="Sync"):
        if not isinstance(memory,str) or len(memory)>16000 or not isinstance(message,str) or len(message)>300:
            raise ValueError("Invalid notes")
        if not isinstance(files,dict) or not files or len(files)>30000:
            raise ValueError("Invalid file list")
        with self.lock():
            before=self.head(pid)
            if expected!=before["revision"]:
                raise ValueError("Snapshot conflict. Reload and compare changes.")
            if files==before["files"] and before["memory"]==memory:
                return before
            for path,key in files.items():
                if not valid(path) or not self.blob(key).is_file():
                    raise ValueError("Missing or excluded file")
            rev=expected+1
            current=dict(revision=rev,files=files,memory=memory,message=message,created=int(time.time()))
            write(self.base/pid/f"{rev}.json",current)
            write(self.base/pid/"head.json",rev)
            return current

    def sync(self,pid,root,expected):
        existing=self.head(pid)
        files={}
        for path,file in sources(root):
            stat=file.stat()
            key=digest(file)
            if not self.blob(key).exists():
                with file.open("rb") as src:
                    self.store(src,stat.st_size,key)
            files[path]=key
        return self.commit(pid,expected,files,existing["memory"])

    def clone(self,pid,dest,revision=None):
        snapshot=self.head(pid,revision)
        if not snapshot["revision"] or dest.exists() or dest.is_symlink():
            raise ValueError("Select a snapshot and an unused destination")
        dest.parent.mkdir(parents=True,exist_ok=True)
        with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
            root=Path(tmp)/"copy"
            for path,key in snapshot["files"].items():
                if not valid(path):
                    raise ValueError("Unsafe file path")
                out=root/path
                out.parent.mkdir(parents=True,exist_ok=True)
                shutil.copyfile(self.blob(key),out)
                if digest(out)!=key:
                    raise ValueError("Failed verification")
            if dest.exists():
                raise ValueError("Destination in use")
            root.rename(dest)
        return len(snapshot["files"])
