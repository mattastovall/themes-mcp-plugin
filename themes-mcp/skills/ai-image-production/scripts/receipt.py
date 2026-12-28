#!/usr/bin/env python3
"""Bind a local image to its Themes source. No uploads or prompt storage."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile


def digest(path):
    value = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            value.update(block)
    return value.hexdigest()


def receipt(checksum, thread, generation, model, parent=None, composite=False):
    def ref(value):
        if not isinstance(value, str) or not re.fullmatch(r"gref_[0-9a-f]{32}", value):
            raise ValueError("Expected the full generation handle")
        return {"kind": "generation", "handle": value}

    for key in (thread, model):
        if not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}", key) or "://" in key:
            raise ValueError("Expected a thread ID and model ID")
    if parent == generation:
        raise ValueError("An edit needs a distinct parent")
    item = dict(workflow="themes", sha256=checksum, threadId=thread,
                generationRef=ref(generation), modelId=model,
                rendition="composite" if composite else "direct")
    if parent:
        item["parent"] = ref(parent)
    return item


def run(action, file, **values):
    if file.is_symlink() or not file.is_file():
        raise ValueError("Expected a regular local image")
    checksum = digest(file)
    folder = file.parent.resolve()
    for name in (".themes", "images"):
        folder /= name
        if folder.is_symlink():
            raise ValueError("Refusing a linked receipt directory")
        if action == "record":
            folder.mkdir(mode=0o700, exist_ok=True)
    path = folder / (checksum + ".json")
    if path.is_symlink():
        raise ValueError("Refusing a linked receipt")
    if action == "record":
        data = receipt(checksum, **values)
        with tempfile.NamedTemporaryFile(mode="w", dir=folder, delete=False) as tmp:
            json.dump(data, tmp, sort_keys=True)
        try:
            try:
                os.link(tmp.name, path)
            except FileExistsError:
                if path.read_bytes() != Path(tmp.name).read_bytes():
                    raise ValueError("Conflicting source for identical bytes. Verify the generation.")
        finally:
            Path(tmp.name).unlink()
        return data
    if not path.is_file() or path.stat().st_size > 2048:
        raise ValueError("No matching receipt. Verify the actual source.")
    data = json.loads(path.read_bytes())
    expected = receipt(checksum, data["threadId"], data["generationRef"]["handle"],
                       data["modelId"], data.get("parent", {}).get("handle"),
                       data["rendition"] == "composite")
    if data != expected:
        raise ValueError("Invalid image receipt")
    return expected


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    commands = cli.add_subparsers(dest="action", required=True)
    commands.add_parser("read").add_argument("file", type=Path)
    record = commands.add_parser("record")
    record.add_argument("file", type=Path)
    for flag in ("--thread", "--generation", "--model"):
        record.add_argument(flag, required=True)
    record.add_argument("--parent")
    record.add_argument("--composite", action="store_true")
    try:
        print(json.dumps(run(**vars(cli.parse_args()))))
    except (ValueError, TypeError, KeyError, OSError) as error:
        cli.error(str(error))
