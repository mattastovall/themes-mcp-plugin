#!/usr/bin/env python3
"""Local project manifests and device index. The Stop hook stays local. Personal checkpoints can publish review media."""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import uuid
from urllib.parse import unquote
from pathlib import Path
from contextlib import contextmanager

HOME = Path(os.environ.get("THEMES_PROJECTS_HOME", Path.home()/".local/share/themes-projects"))
SOURCE = {".blend", ".aep", ".c4d", ".psd", ".prproj", ".html", ".fig", ".fcpxml", ".svg", ".tsx", ".py", ".ts", ".js"}
PREVIEW = {".mp4", ".webm", ".mov", ".png", ".jpg", ".jpeg", ".webp"}
ID = re.compile(r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}")
VERSION = re.compile(r"(?:^|[_ .-])(?:v|viewport)(\d+)(?:$|[_ .-])", re.I)
LINK = re.compile(r"\]\((/[^\n)]+)\)")
SKIP = {".git", ".themes", "node_modules", "venv", "__pycache__", "vendor"}


def read(path, default=None):
    return json.loads(path.read_text()) if path.is_file() else default


def write(path, obj):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(f.name, path)


@contextmanager
def locked():
    import fcntl
    HOME.mkdir(mode=0o700, parents=True, exist_ok=True)
    with (HOME/"lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        yield


def session(client, key):
    if not key:
        return None
    if client not in ("codex", "claude", "cursor") or not ID.fullmatch(key):
        raise ValueError("Expected a native client and session UUID")
    return {"client": client, "id": key}


def location(root, relative):
    file = (root/relative).resolve(strict=True)
    if not file.is_relative_to(root) or not file.is_file():
        raise ValueError("File outside project")
    return file


def scan(root, deliverable=None):
    groups = {}
    for directory, dirs, files in os.walk(root):
        base = Path(directory)
        dirs[:] = [d for d in dirs if d not in SKIP and not d.startswith(".") and not (base/d).is_symlink()]
        for name in sorted(files):
            file = base/name
            ext = file.suffix.lower()
            if ext not in SOURCE | PREVIEW or file.is_symlink() or not file.is_file() or name.startswith("."):
                continue
            rel = str(file.relative_to(root))
            m = VERSION.search(file.stem) or VERSION.search(base.name)
            if not m and "working/viewport" in rel:
                continue
            if not m and (re.match(r"working/(archive|test\d+|generated)/", rel)):
                continue
            if not m and ext in PREVIEW and base!=root and base.name.lower() not in ("working","artifacts","final","finals","exports","deliverables","reviews") and not re.search(r"preview|review|final|render",rel,re.I):
                continue
            key = (str(base.relative_to(root)),int(m[1]) if m else 0)
            info = file.stat()
            if not info.st_size:
                continue
            bucket = groups.setdefault(key,[])
            bucket.append((rel,ext,info.st_mtime_ns,info.st_size))
    rows=[]
    for (folder,n),files in groups.items():
        def best(kinds):
            choices = [f for f in files if f[1] in kinds]
            if not choices:
                return None
            if kinds == PREVIEW and deliverable:
                for candidate in choices:
                    if candidate[0] == deliverable:
                        return candidate
            return max(choices,key=lambda f:(f[1] in {".blend",".aep",".c4d",".mp4",".webm"}, f[2]))
        src, preview = best(SOURCE),best(PREVIEW)
        selected=[x for x in (src,preview) if x]
        if not selected:
            continue
        rows.append(dict(label=f"V{n:03d}" if n else Path(selected[0][0]).stem[:80],
                         source=src and src[0],preview=preview and preview[0],
                         modified=max(f[2] for f in selected)//1000000,
                         size=sum(f[3] for f in selected)))
    # A project handoff may link versioned renders alongside unrelated source studies.
    handoff=root/"working/README.md"
    if handoff.is_file() and not handoff.is_symlink() and not handoff.parent.is_symlink():
        text=handoff.read_text(errors="replace")[:250000]
        for section in re.split(r"(?m)^# ",text):
            links=re.findall(r"\]\(([^)]+)\)",section)
            for row in rows:
                if row["preview"] and row["preview"].removeprefix("working/") in links:
                    paragraphs=section.split("\n\n")
                    row["description"]=next((v.strip()[:600] for v in paragraphs[1:] if v.strip() and not v.lstrip().startswith(("[","!","#"))),"")
        if any(r.get("description") and r["source"] and r["preview"] for r in rows):
            rows=[r for r in rows if r["source"] and r["preview"] and not r["source"].startswith("working/test")]
    return sorted(rows,key=lambda r:(r["modified"],r["label"]),reverse=True)


def index():
    return read(HOME/"index.json",{})


def manifest(root):
    if (root/".themes").is_symlink() or (root/".themes/project.json").is_symlink():
        raise ValueError("Refusing linked manifest")
    return root/".themes/project.json"


def resolve(pid):
    root=Path(index()[pid])
    record=read(manifest(root))
    if not record or record["projectId"]!=pid:
        raise ValueError("Project moved. Register its new folder to reconnect.")
    return root,record


def checkpoint(root, who=None, title=None, note=None, tags=None, parent=None, evidence=None, deliverable=None, direction=None, expected=None):
    root = root.expanduser().resolve(strict=True)
    if not root.is_dir() or root in (Path.home(),Path("/")):
        raise ValueError("Choose a specific project folder")
    with locked():
        path=manifest(root)
        working=root/"working"
        def metadata(filename):
            file=working/filename
            return read(file,{}) if file.is_file() and not file.is_symlink() and not working.is_symlink() else {}
        info=metadata("context-project.json")
        thread=metadata("motion.json").get("threadId")
        old=read(path,{})
        pid=old.get("projectId") or str(uuid.uuid4())
        if not ID.fullmatch(pid):
            raise ValueError("Invalid project identity")
        registry=index()
        if pid in registry and Path(registry[pid])!=root and Path(registry[pid]).exists():
            raise ValueError("Duplicate project identity. Use branch to create a variation.")
        revisions=scan(root,deliverable)
        if not revisions:
            raise ValueError("No creative source or preview in folder")
        if evidence and not any(r["preview"] in evidence or r["source"] in evidence for r in revisions):
            raise ValueError("No delivered project files in this conversation")
        sessions=list(old.get("sessions",[]))
        if who and who not in sessions:
            sessions.append(who)
        binding=HOME/"bindings"/(pid+".json")
        if who and sessions[0]==who and (evidence or not binding.exists()):
            write(binding,dict(root=str(root),id=who["id"],client=who["client"]))
        notes=list(old.get("notes",[]))
        if note and (not notes or notes[-1]["text"]!=note):
            notes.append(dict(text=note,version=revisions[0]["label"],session=who))
        data=dict(projectId=pid,title=title or old.get("title") or info.get("title") or root.name,
                  brand=old.get("brand",info.get("brand","")),tags=tags if tags is not None else old.get("tags",[]),
                  threadId=old.get("threadId") or (thread if isinstance(thread,str) and ID.fullmatch(thread) else None),
                  parent=old.get("parent",parent),sessions=sessions,notes=notes,versions=revisions)
        if old.get("directions"):
            data["directions"] = old["directions"]
        if direction is not None:
            if not old or expected != old.get("revision"):
                raise ValueError("Reopen this project and check its revision before updating direction")
            if not isinstance(direction, dict) or not isinstance(direction.get("shot"), str) or not direction["shot"].strip():
                raise ValueError("Expected one shot checkpoint")
            if set(direction) - {"shot", "revision", "source", "role", "selection", "preserve", "issues", "changed", "technique", "evidence", "nextProof", "receipt"} or len(json.dumps(direction)) > 32000:
                raise ValueError("Use only the compact route checkpoint")
            data["directions"] = {**old.get("directions", {}), direction["shot"]: direction}
        data["revision"]=old.get("revision",0)
        if old!=data:
            data["revision"]+=1
            write(path,data)
        if registry.get(pid)!=str(root):
            registry[pid]=str(root)
            write(HOME/"index.json",registry)
        return data


def summary(p):
    # Only this projection is eligible for the authenticated MCP registry.
    return {key:p[key] for key in ("projectId","title","brand","tags","threadId","parent","revision")} | {
        "versions":[dict(label=v["label"],modified=v["modified"],format=Path(v["source"] or v["preview"]).suffix[1:].lower()) for v in p["versions"][:100]]
    }


def catalog(query=""):
    rows=[]
    for pid in index():
        try:
            root,p=resolve(pid)
        except (OSError,ValueError,KeyError):
            continue
        text=" ".join([p["projectId"],p["title"],p["brand"],*p["tags"],
                       *(v["label"] for v in p["versions"]),
                       *(Path(v["source"] or v["preview"]).suffix for v in p["versions"])]).casefold()
        if all(word in text for word in query.casefold().split()):
            rows.append(p)
    return sorted(rows,key=lambda p:p["versions"][0]["modified"],reverse=True)


def delivered(path,root):
    # Explicit, scoped historical import. Inspect only assistant delivery links.
    who=None
    matches=set()
    with path.open() as source:
        for line in source:
            if '"session_meta"' not in line and '"assistant"' not in line:
                continue
            row=json.loads(line)
            p=row.get("payload",{})
            if row.get("type")=="session_meta":
                who=session("codex",p["id"])
            if p.get("role")=="assistant" and p.get("phase")=="final_answer":
                for part in p.get("content",[]):
                    for s in LINK.findall(part.get("text","")):
                        if Path(s).is_relative_to(root):
                            matches.add(str(Path(s).relative_to(root)))
    if not who or not matches:
        raise ValueError("No attributable deliveries for this folder")
    return who,matches


def hook(event):
    if event.get("hook_event_name")!="Stop":
        return
    client="claude" if os.environ.get("CLAUDE_PLUGIN_ROOT") else "codex"
    who=session(client,event.get("session_id") or event.get("thread_id") or os.environ.get("CODEX_THREAD_ID"))
    if not who or not event.get("cwd"):
        return
    cwd=Path(event["cwd"]).resolve()
    if cwd in (Path.home(),Path("/")):
        return
    roots=set()
    for link in LINK.findall(event.get("last_assistant_message","")):
        file=Path(unquote(link)).resolve()
        if not file.is_relative_to(cwd) or not file.is_file() or file.suffix.lower() not in SOURCE|PREVIEW:
            continue
        parents=[p for p in file.parents if p.is_relative_to(cwd)]
        root=next((p for p in parents if (p/".themes/project.json").is_file() or (p/"working/context-project.json").is_file()),None)
        if not root:
            if (file.suffix.lower() in (".tsx",".html",".svg",".js",".ts",".py") or (cwd/".git").exists()) and not any(p.name in ("working","final","artifacts","review") for p in parents):
                continue
            root=next((p.parent for p in parents if p.name in ("working","final","artifacts") and p!=cwd),file.parent)
        if root==cwd and (cwd/".git").exists() and not (root/".themes").exists():
            continue
        roots.add(root)
    changed=False
    for root in roots:
        try:
            checkpoint(root,who)
            changed=True
        except (ValueError, KeyError, OSError):
            continue
    if changed:
        refresh()


def refresh():
    from project_board import launch
    with locked():
        launch(argparse.Namespace(output=None),catalog(),quiet=True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("action",choices=["register","checkpoint","list","open","resume","sync","branch","hook","board","inventory","connect","snapshot","clone","delivery-status"])
    parser.add_argument("target",nargs="?")
    parser.add_argument("--title")
    parser.add_argument("--tags",nargs="*")
    parser.add_argument("--note")
    parser.add_argument("--direction",type=Path)
    parser.add_argument("--conversation",type=Path)
    parser.add_argument("--client",default="codex")
    parser.add_argument("--session")
    parser.add_argument("--output",type=Path)
    parser.add_argument("--query",default="")
    parser.add_argument("--edit",action="store_true")
    parser.add_argument("--revision",type=int)
    parser.add_argument("--deliverable",help="Exact relative review media path for this version")
    parser.add_argument("--local-only",action="store_true",help="Skip private review publishing")
    parser.add_argument("--wait",action="store_true")
    args=parser.parse_args()
    if args.direction and (args.action != "checkpoint" or args.revision is None or not args.local_only):
        parser.error("--direction requires checkpoint with --revision and --local-only")
    if args.action=="delivery-status":
        from delivery import status
        print(json.dumps(status(args.target,args.wait)))
        return
    if args.action in ("inventory","connect","snapshot","clone"):
        from companion import serve,inventory
        from replica import Replica
        root,p=resolve(args.target)
        if args.action=="connect":return serve(args.target,args.edit)
        if args.action=="inventory":
            print(json.dumps(inventory(root)))
            return
        store=Replica()
        if args.action=="snapshot":
            data=store.sync(args.target,root,store.head(args.target)["revision"])
            print(json.dumps(dict(revision=data["revision"],count=len(data["files"]))))
        else:
            if not args.output or args.output.resolve().is_relative_to(root):raise ValueError("Choose a new directory outside the original.")
            print(store.clone(args.target,args.output,args.revision))
        return
    if args.action=="hook":
        try:
            hook(json.load(sys.stdin))
        except Exception:
            pass  # Never block chat completion.
        return
    if args.action == "board":
        from project_board import launch
        return launch(args,catalog())
    if args.action=="list":
        result=[summary(p) for p in catalog(args.query)]
    elif args.action in ("register","checkpoint"):
        root=Path(args.target).resolve() if args.action=="register" else resolve(args.target)[0]
        who=session(args.client,args.session or (os.environ.get("CODEX_THREAD_ID") if args.client=="codex" else None))
        evidence=None
        if args.conversation:
            who,evidence=delivered(args.conversation,root)
        saved=checkpoint(root,who,args.title,args.note,args.tags,evidence=evidence,deliverable=args.deliverable,
                         direction=json.loads(args.direction.read_text()) if args.direction else None,expected=args.revision)
        result=summary(saved)
    else:
        root,p=resolve(args.target)
        if args.action=="sync":
            saved=checkpoint(root,deliverable=args.deliverable)
            result=summary(saved)
        elif args.action=="branch":
            if not args.output or args.output.exists() or args.output.resolve().is_relative_to(root):
                raise ValueError("Specify a new sibling directory")
            row=p["versions"][0]
            src=location(root,row["source"] or row["preview"]).parent
            if src==root:
                raise ValueError("Branch requires a self-contained version directory")
            shutil.copytree(src,args.output,ignore=lambda d,n:[x for x in n if x in SKIP or (Path(d)/x).is_symlink()])
            result=summary(checkpoint(args.output,session(args.client,args.session or (os.environ.get("CODEX_THREAD_ID") if args.client=="codex" else None)),args.title or p["title"]+" variation",parent=p["projectId"]))
        else:
            result={**p,"folder":str(root),"original":next(iter(p["sessions"]),None)}
            if args.action=="resume":
                who=result["original"]
                if not who or who["client"]!="codex" or not ID.fullmatch(who["id"]):
                    raise ValueError("Original does not have a known native link. Use open for its session ID.")
                subprocess.run([Path.home()/".local/bin/agent-open","codex://threads/"+who["id"]],check=True)
    if args.action in ("checkpoint","register","branch","sync"):
        refresh()
    if not args.direction and args.action in ("register","checkpoint","sync") and (args.local_only or os.environ.get("THEMES_PROJECTS_LOCAL_ONLY")=="1"):
        from delivery import status_path
        write(status_path(saved["projectId"]),dict(status="local"))
    if (args.action in ("register","checkpoint","sync") and not args.local_only
            and not args.conversation and os.environ.get("THEMES_PROJECTS_LOCAL_ONLY")!="1"):
        from delivery import start
        try:
            item=start(root,saved,args.deliverable)
            if item:
                result["delivery"]=item
        except (ValueError, OSError, subprocess.SubprocessError) as error:
            from delivery import status_path
            write(status_path(saved["projectId"]),dict(status="failed"))
            message=str(error) if isinstance(error,ValueError) else "Check FFmpeg, ffprobe and the review export."
            print("Review pending. "+message+" Retry with sync.",file=sys.stderr)
    print(json.dumps(result,ensure_ascii=False))


if __name__=="__main__":
    main()
