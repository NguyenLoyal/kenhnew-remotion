#!/usr/bin/env python3
"""faster-whisper (en, word_timestamps) cho giọng master tập 1 -> src/ep01_dontlookup/whisper_ep01.json"""
import json, time
from faster_whisper import WhisperModel

WAV = "public/ep01_dontlookup/voice_ep01_en.wav"
OUT = "src/ep01_dontlookup/whisper_ep01.json"
PROMPT = ("Don't Look Up. UC San Diego and the University of Maryland. Geostationary satellites, plaintext, "
          "unencrypted, Ku-band, dish, LTE backhaul, T-Mobile, AT&T Mexico, Telmex, IPsec, VSAT.")
t = time.time()
try:
    m = WhisperModel("medium", device="cuda", compute_type="int8_float16")
    segs, info = m.transcribe(WAV, language="en", word_timestamps=True, beam_size=5, initial_prompt=PROMPT, condition_on_previous_text=False)
    segs = list(segs)
except Exception as e:
    print("CUDA fail -> CPU:", e, flush=True)
    m = WhisperModel("medium", device="cpu", compute_type="int8")
    segs, info = m.transcribe(WAV, language="en", word_timestamps=True, beam_size=3, initial_prompt=PROMPT, condition_on_previous_text=False)
    segs = list(segs)
out = [{"start": round(s.start, 3), "end": round(s.end, 3), "text": s.text.strip(),
        "words": [{"w": w.word, "s": round(w.start, 3), "e": round(w.end, 3), "p": round(w.probability, 3)} for w in s.words]} for s in segs]
json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print("segs", len(out), "words", sum(len(s["words"]) for s in out), "sec", round(time.time() - t, 1))
