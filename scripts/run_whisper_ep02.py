#!/usr/bin/env python3
"""faster-whisper (en, word_timestamps) cho giọng master tập 2 -> src/ep02_trafigura/whisper_ep02.json"""
import json
import os
import time
from faster_whisper import WhisperModel

WAV = "public/ep02_trafigura/voice_ep02_en.wav"
OUT = "src/ep02_trafigura/whisper_ep02.json"
os.makedirs(os.path.dirname(OUT), exist_ok=True)

PROMPT = (
    "Trafigura, Prateek Gupta, UD Trading, TMT Metals, Rotterdam, Port of Rotterdam, "
    "London High Court, Geneva, Singapore, Dubai, Mumbai, nickel, carbon steel, scrap metal, "
    "shipping containers, bills of lading, certificates of analysis, London Metal Exchange, LME, "
    "commodity trading, 577 million dollars, 500 million dollars, Part one, Part two, Part three, Part four."
)

t = time.time()
try:
    m = WhisperModel("medium", device="cuda", compute_type="int8_float16")
    segs, info = m.transcribe(
        WAV, language="en", word_timestamps=True, beam_size=5,
        initial_prompt=PROMPT, condition_on_previous_text=False,
    )
    segs = list(segs)
except Exception as e:
    print("CUDA fail -> CPU:", e, flush=True)
    m = WhisperModel("medium", device="cpu", compute_type="int8")
    segs, info = m.transcribe(
        WAV, language="en", word_timestamps=True, beam_size=3,
        initial_prompt=PROMPT, condition_on_previous_text=False,
    )
    segs = list(segs)

out = [
    {
        "start": round(s.start, 3),
        "end": round(s.end, 3),
        "text": s.text.strip(),
        "words": [
            {"w": w.word, "s": round(w.start, 3), "e": round(w.end, 3), "p": round(w.probability, 3)}
            for w in s.words
        ],
    }
    for s in segs
]
json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print("segs", len(out), "words", sum(len(s["words"]) for s in out), "sec", round(time.time() - t, 1), flush=True)
