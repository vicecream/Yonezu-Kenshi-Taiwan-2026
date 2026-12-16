"""Retry failed known-text ranges with dynamic Whisper attention heads.

Produces raw candidates only. No review files or line boundaries are changed.
Use the Node batch runner's jobs/source receipts; all model weights stay local.
"""
import argparse
import hashlib
import importlib.metadata
import json
import os
from pathlib import Path
from datetime import datetime, timezone

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"

import soundfile as sf
import stable_whisper
import torch
from lib.phonetic_word_groups import pronunciation_job, original_groups

parser = argparse.ArgumentParser()
parser.add_argument("--jobs", type=Path, required=True)
parser.add_argument("--tools", type=Path, required=True)
parser.add_argument("--audio-work", type=Path, required=True)
parser.add_argument("--output", type=Path, required=True)
parser.add_argument("--reading-text", action="store_true")
args = parser.parse_args()
torch.set_num_threads(min(8, torch.get_num_threads()))
weights = args.tools / "models" / "whisper" / "medium.pt"
with weights.open("rb") as stream:
    digest = hashlib.file_digest(stream, "sha256").hexdigest()
if digest != "345ae4da62f9b3d59415adc60127b97c714f32e89e936602e85993674d08dcb1":
    raise ValueError("Local Whisper weights must be complete; no download permitted")
model = stable_whisper.load_model("medium", device="cpu", download_root=str(weights.parent))
args.output.mkdir(parents=True, exist_ok=True)
for job in json.loads(args.jobs.read_text(encoding="utf-8"))["songs"]:
    song_id = job["songId"]
    directory = args.audio_work / song_id
    audio = directory / "mix.wav"
    if hashlib.sha256(Path(job["lrcFile"]).read_bytes()).hexdigest() != job["lrcSha256"]:
        raise ValueError(f"{song_id}: lyric source changed")
    receipt = json.loads((directory / "separation.json").read_text(encoding="utf-8"))
    audio_hash = hashlib.sha256(audio.read_bytes()).hexdigest()
    if receipt["alignmentAudioSha256"] != audio_hash or receipt["start"] != 0:
        raise ValueError(f"{song_id}: audio identity or clock changed")
    waveform, rate = sf.read(audio, dtype="float32")
    if rate != 16000 or waveform.ndim != 1:
        raise ValueError("Use the verified untrimmed mono 16 kHz analysis audio")
    raw = {key: job[key] for key in ("songId", "youtubeId", "sourceFingerprint", "lrcSha256")}
    raw.update(audioSha256=receipt["audioSha256"], alignmentAudioSha256=audio_hash,
               models={"whisper": {"id": "openai/whisper-medium", "sha256": digest}},
               processing={"method": "dynamic attention heads; no silence adjustment or timestamp interpolation",
                           "scriptSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest()},
               versions={name: importlib.metadata.version(name) for name in ("stable-ts", "torch")},
               status="unreviewed", lines=[])
    if args.reading_text:
        raw["processing"]["textBasis"] = "Existing pronunciation units mapped back only at shared measured token boundaries"
    for row in job["lines"]:
        entry = {**row, "flags": ["dynamic-heads-retry", "silence-adjustment-disabled"], "words": []}
        try:
            alignment_text = row["text"]
            if args.reading_text:
                alignment_text, reading_units = pronunciation_job(row["text"], row["ctcUnits"])
                entry["pronunciationText"] = alignment_text
                entry["flags"].append("pronunciation-text-retry")
            result = model.align_words(
                waveform, [{"start": row["windowStart"], "end": row["windowEnd"], "text": alignment_text}],
                language=row["language"], regroup=False, normalize_text=False, suppress_silence=False,
                dynamic_heads=True, presplit=False, gap_padding=None, verbose=None,
            )
            if len(result.segments) != 1:
                raise ValueError("Alignment changed line count")
            entry["words"] = [{"text": word.word.strip(), "start": round(word.start, 3),
                              "end": round(word.end, 3), "score": round(float(word.probability), 4)}
                             for word in result.segments[0].words if word.word.strip()]
            if args.reading_text:
                entry["phoneticWords"] = entry["words"]
                entry["words"] = original_groups(row["text"], alignment_text, reading_units, entry["phoneticWords"])
            if any(word["end"] <= word["start"] for word in entry["words"]):
                entry["flags"].append("zero-duration")
            if any(word["score"] < .1 for word in entry["words"]):
                entry["flags"].append("low-model-score")
        except Exception as error:
            entry["error"] = str(error)
        raw["lines"].append(entry)
        raw["updatedAt"] = datetime.now(timezone.utc).isoformat()
        (args.output / f"{song_id}.json").write_text(json.dumps(raw, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(json.dumps({"songId": song_id, "line": row["index"], "units": len(entry["words"]), "flags": entry["flags"]}), flush=True)
