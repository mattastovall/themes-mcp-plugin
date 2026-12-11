#!/usr/bin/env python3
"""Extract the soundtrack of an existing export; optionally recognize speech with a local model."""
import argparse
import hashlib
import json
import os
import sys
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
    # Prefer an installed small speech model. Never download model weights implicitly.
    cache = Path(os.environ.get("HF_HUB_CACHE", Path(os.environ.get("HF_HOME", Path.home()/".cache/huggingface"))/"hub"))
    local_models = [file.parent for family in ("base", "base.en", "small", "small.en", "tiny", "tiny.en")
                    for file in sorted(cache.glob(f"models--Systran--faster-whisper-{family}/snapshots/*/model.bin"))
                    if (file.parent/"tokenizer.json").exists()]
    if model is None and local_models:
        model = local_models[0]
    if model and not ((model.is_dir() and (model/"model.bin").exists()) or (model.is_file() and model.suffix in {".pt", ".bin"})):
        parser.error("Supply a faster-whisper model directory, Whisper .pt file, or whisper.cpp .bin file.")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=args.output.parent) as temporary:
        work = Path(temporary)
        wav = work / "soundtrack.wav"
        subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-copyts", "-start_at_zero", "-i", str(args.export),
                        "-map", "0:a:0", "-af", "aresample=async=1:first_pts=0", "-ac", "1", "-ar", "16000", str(wav)], check=True)
        evidence = {"exportSha256": digest.hexdigest(), "audio": wav.name, "source": "rendered export"}
        if model and model.is_dir():
            code = """import json, sys
from faster_whisper import WhisperModel
model = WhisperModel(sys.argv[1], device='cpu', compute_type='int8', local_files_only=True)
import wave, numpy as np
with wave.open(sys.argv[2], 'rb') as stream:
    audio = np.frombuffer(stream.readframes(stream.getnframes()), dtype='<i2').astype(np.float32)/32768.0
segments, _ = model.transcribe(audio, word_timestamps=True)
print(json.dumps([dict(start=w.start, end=w.end, words=w.word.strip()) for s in segments for w in (s.words or [])]))
"""
            import importlib.util
            if importlib.util.find_spec("faster_whisper"):
                engine = [sys.executable]
            elif shutil.which("uv"):
                engine = ["uv", "run", "--offline", "--python", "3.12", "--with", "faster-whisper", "python"]
            else:
                engine = None
            if engine:
                result = subprocess.run([*engine,"-c",code,str(model),str(wav)], capture_output=True,text=True)
                if result.returncode == 0:
                    evidence["speech"] = json.loads(result.stdout)
                else:
                    evidence["recognitionUnavailable"] = "Local recognition failed. Run with uv run --python 3.12 --with faster-whisper, or listen to the WAV."
            else:
                evidence["recognitionUnavailable"] = "Install a local faster-whisper environment or listen to the WAV."
        elif model and model.suffix == ".bin":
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
        if model and "speech" in evidence:
            evidence["method"] = "Local automatic speech recognition"
            evidence["modelFile"] = model.name
        (work / "evidence.json").write_text(json.dumps(evidence, indent=2) + "\n")
        args.output.mkdir(exist_ok=True)
        for item in work.iterdir():
            item.replace(args.output/item.name)
    print(json.dumps(evidence, indent=2))

if __name__ == "__main__":
    main()
