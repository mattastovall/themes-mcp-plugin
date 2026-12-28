"""Preview or explicitly apply a bounded Themes block in one project."""
import argparse
import difflib
import os
from pathlib import Path
import stat
import tempfile

TARGET = {"codex": "AGENTS.md", "opencode": "AGENTS.md",
          "claude": "CLAUDE.md", "cursor": ".cursor/rules/themes-production.mdc"}
START = "<!-- BEGIN THEMES PRODUCTION -->"
END = "<!-- END THEMES PRODUCTION -->"
BLOCK = f"""{START}
### Themes creative production

Use Themes for image generation, video, animation and mixed-media work in this project unless explicitly directed otherwise. Keep generated assets and revisions on the same Themes connection. If blocked, report it and stop dependent work. Never switch generators without approval. Review alone grants no permission to produce, upload or spend.

For stills, photos, covers, keyframes and revisions start with ai-image-production. Look up the exact tool themes_list_models for text-to-image or image-edit. Save a local receipt with the asset. On follow-ups verify the selected generationRef and thread with themes_get_generation_details, retain the original and use the same workflow unless explicitly changed. For localized revisions on a saved still use themes_edit_regions to plan, edit, composite and verify protected pixels. Inspect the finished image.

Restore the latest selected source, protected details and unresolved concerns. Read image-video-production or themes_production_guide topic route. Use themes_list_models with the actual input mode before generation. Distinguish reference-only art from an opening frame. Choose techniques per layer. Prefer footage or rigs for acting, editable graphics for exact typography, themes_sdk for procedural or interactive work and the existing editor for saved cuts.

Prove the hardest passage against the approved artwork before scaling. Check the actual result at speed. Keep caller notes separate from detector findings. Count corrections per issue across revisions, reblock on the second, and test a different approach on the third. Save the decision and proof with the project.
{END}"""
FRONT = "---\ndescription: Themes creative production\nalwaysApply: true\n---\n"


def update(root, client, remove=False, apply=False):
    root = Path(root).expanduser().resolve(strict=True)
    if not root.is_dir() or root in (Path.home(), Path(root.anchor)):
        raise ValueError("Choose a specific project directory")
    path = root
    for part in Path(TARGET[client]).parts:
        path /= part
        if path.is_symlink():
            raise ValueError("Refusing a symlink in the target path")
    if client == "codex" and (root / "AGENTS.override.md").exists():
        raise ValueError("AGENTS.override.md would mask this file. Review the override manually.")
    exists = path.exists()
    if exists and (not path.is_file() or path.stat().st_nlink != 1):
        raise ValueError("Expected an ordinary project file")
    before = path.read_bytes() if exists else b""
    old = before.decode("utf-8")
    nl = "\r\n" if "\r\n" in old else "\n"
    block = BLOCK.replace("\n", nl)
    if START in old or END in old:
        if old.count(START) != 1 or old.count(END) != 1 or old.index(END) < old.index(START):
            raise ValueError("Ambiguous Themes boundaries")
        left, tail = old.split(START)
        _, right = tail.split(END)
        new = left + ("" if remove else block) + right
        if remove and right.startswith(nl):
            new = left + right[len(nl):]
        if remove and client == "cursor" and new == FRONT:
            new = ""
    elif remove:
        return ""
    else:
        if client == "cursor" and exists:
            raise ValueError("Existing Cursor rule has no managed block")
        prefix = FRONT if client == "cursor" else old
        new = prefix + (nl if prefix and not prefix.endswith("\n") else "") + block + nl
    if new == old:
        return ""
    diff = "".join(difflib.unified_diff(old.splitlines(True), new.splitlines(True),
                                        TARGET[client], TARGET[client], n=0))
    if apply:
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.exists() != exists or (exists and (path.is_symlink() or path.read_bytes() != before)):
            raise ValueError("Project instructions changed. Preview again.")
        if remove and not new and client == "cursor":
            path.unlink()
        else:
            with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
                tmp.write(new.encode("utf-8"))
            try:
                if exists:
                    os.chmod(tmp.name, stat.S_IMODE(path.stat().st_mode))
                os.replace(tmp.name, path)
            finally:
                Path(tmp.name).unlink(missing_ok=True)
    return diff


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("root")
    cli.add_argument("--client", choices=TARGET, required=True)
    cli.add_argument("--apply", action="store_true")
    cli.add_argument("--remove", action="store_true")
    print(update(**vars(cli.parse_args())) or "No change")
