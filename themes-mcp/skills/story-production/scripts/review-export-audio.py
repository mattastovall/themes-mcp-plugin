#!/usr/bin/env python3
"""Extract the soundtrack of an existing export; optionally recognize speech with a local model."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path)
    parser.add_argument("--sha256", required=True, help="SHA-256 returned by the boundary review")
    parser.add_argument("--output", type=Path, required=True, help="New or empty evidence directory")
    parser.add_argument("--model-file", type=Path, help="Existing Whisper .pt or whisper.cpp .bin; runs offline")
    args = parser.parse_args()
    with args.export.open("rb") as stream:
        digest = hashlib.sha256()
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    if digest.hexdigest() != args.sha256.lower():
        parser.error("The file does not match the reviewed export.")
    if not shutil.which("ffmpeg"):
        parser.error("ffmpeg is required to decode the soundtrack.")
    if args.output.exists() and any(args.output.iterdir()):
        parser.error("Choose an empty evidence directory.")
    model = args.model_file
    if model and (not model.is_file() or model.suffix not in {".pt", ".bin"}):
        parser.error("Supply an installed model file with a .pt or .bin extension.")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=args.output.parent) as temporary:
        work = Path(temporary)
        wav = work / "soundtrack.wav"
        subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-copyts", "-start_at_zero", "-i", str(args.export),
                        "-map", "0:a:0", "-af", "aresample=async=1:first_pts=0", "-ac", "1", "-ar", "16000", str(wav)], check=True)
        evidence = {"exportSha256": digest.hexdigest(), "audio": wav.name, "source": "rendered export"}
        if model and model.suffix == ".bin":
            prefix = work / "recognition"
            subprocess.run(["whisper-cli", "-m", str(model), "-f", str(wav), "-oj", "-of", str(prefix)], check=True)
            segments = json.loads(prefix.with_suffix(".json").read_text())["transcription"]
            evidence["speech"] = [{"start": s["offsets"]["from"]/1000, "end": s["offsets"]["to"]/1000,
                                   "words": s["text"].strip()} for s in segments]
        elif model:
            import whisper
            result = whisper.load_model(str(model), device="cpu").transcribe(str(wav), fp16=False, word_timestamps=True)
            evidence["speech"] = [{"start": w["start"], "end": w["end"], "words": w["word"].strip()}
                                  for s in result["segments"] for w in s["words"]]
        if model:
            evidence["method"] = "Local automatic speech recognition"
            evidence["modelFile"] = model.name
        (work / "evidence.json").write_text(json.dumps(evidence, indent=2) + "\n")
        args.output.mkdir(exist_ok=True)
        for item in work.iterdir():
            item.replace(args.output/item.name)
    print(args.output/"evidence.json")

if __name__ == "__main__":
    main()
