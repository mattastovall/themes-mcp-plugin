# /// script
# requires-python = ">=3.10"
# dependencies = ["faster-whisper>=1.1,<2", "av>=16,<17"]
# ///
"""Write an editor word transcript using an installed CTranslate2 Whisper model."""
import argparse
import hashlib
import json
from pathlib import Path

from faster_whisper import WhisperModel


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("audio", type=Path)
    parser.add_argument("--asset-id", required=True)
    parser.add_argument("--model", required=True, type=Path)
    parser.add_argument("--language", help="Optional language code, such as en")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.output.exists():
        parser.error("Output already exists. Reuse its transcript or choose a new path.")
    model = WhisperModel(str(args.model.resolve(strict=True)), device="cpu",
                         compute_type="int8", local_files_only=True)
    words = []
    with args.audio.open("rb") as source:
        digest = hashlib.sha256()
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
        source.seek(0)
        segments, _ = model.transcribe(source, language=args.language, word_timestamps=True)
        for segment in segments:
            for word in segment.words or []:
                if word.word.strip():
                    start = round(word.start * 240000)
                    words.append(dict(text=word.word.strip(), start=start,
                                      end=max(start + 1, round(word.end * 240000))))
    if not words:
        parser.error("No timed speech found in this asset.")
    analysis = "local-whisper-" + hashlib.sha256(json.dumps(words).encode()).hexdigest()[:24]
    for i, word in enumerate(words):
        word["id"] = f"{analysis}-{i}"
    transcript = dict(assetId=args.asset_id, assetSha256=digest.hexdigest(),
                      analysisId=analysis, alignment="word", words=words)
    with args.output.open("x") as output:
        json.dump(transcript, output, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
