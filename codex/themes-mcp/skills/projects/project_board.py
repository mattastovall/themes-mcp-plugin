import json
from datetime import datetime, timezone
import os
import tempfile
from pathlib import Path
from projects import HOME, location, resolve


def launch(args, rows, quiet=False):
    for row in rows:
        root, _ = resolve(row["projectId"])
        created = getattr(root.stat(), "st_birthtime", None)
        if created:
            row["createdAt"] = datetime.fromtimestamp(created, timezone.utc).isoformat()
        row["folderUrl"] = root.as_uri() + "/"
        for version in row["versions"]:
            for key in ("source", "preview"):
                if version[key]:
                    try:
                        version[key+"Url"] = location(root, version[key]).as_uri()
                    except (OSError, ValueError):
                        continue
    script = Path(__file__).with_name("gallery.js").read_text().replace("export function", "function")
    data = json.dumps(rows).replace("<", r"\u003c")
    page = """<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Themes Projects</title><body style="margin:0;background:#1b1b1b"><div id="projects"></div><script>"""
    output = args.output or HOME/"index.html"
    output.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=output.parent,delete=False) as f:
        f.write(page+script+"\nmountProjects(document.querySelector('#projects'),"+data+",true)</script>")
    os.replace(f.name, output)
    if not quiet:
        print(output)
