#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Run faster-whisper medium (CUDA) on public/Rostik/KetQua_Institute19_Rostik_V15_FIXED_slow.wav,
transcribe the 5 English clips and 7 cues, and inspect all audio files + hero sheets + silence pauses.
Saves raw Vietnamese segments/words to src/rostik/whisper_rostik.json,
EN clip segments to src/rostik/whisper_en_rostik.json,
and cue transcripts to src/rostik/whisper_cues_rostik.json."""
import glob
import json
import os
import tempfile
import wave
import numpy as np
from PIL import Image
from faster_whisper import WhisperModel

WAV = "public/Rostik/KetQua_Institute19_Rostik_V15_FIXED_slow.wav"
EN_DIR = "public/Rostik/Institute19_Rostik_EN_clip"
CUES_DIR = "public/Rostik/cues"
REFS_DIR = "refs/rostik"
OUT_RAW = "src/rostik/whisper_rostik.json"
OUT_EN_RAW = "src/rostik/whisper_en_rostik.json"
OUT_CUES_RAW = "src/rostik/whisper_cues_rostik.json"
os.makedirs(os.path.dirname(OUT_RAW), exist_ok=True)


def inspect_wav(path):
    with wave.open(path, "rb") as wf:
        sr = wf.getframerate()
        ch = wf.getnchannels()
        sw = wf.getsampwidth()
        nf = wf.getnframes()
        raw = wf.readframes(nf)
    dur = nf / sr
    if sw == 2:
        a = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    else:
        a = np.zeros(nf * ch, dtype=np.float32)
    pk = float(np.max(np.abs(a))) if len(a) else 0.0
    rms = float(np.sqrt(np.mean(a ** 2))) if len(a) else 0.0
    pk_db = 20.0 * np.log10(pk + 1e-12)
    rms_db = 20.0 * np.log10(rms + 1e-12)
    return {"sr": sr, "ch": ch, "sw": sw, "nf": nf, "dur": dur, "pk_db": pk_db, "rms_db": rms_db, "audio": a}


print("=== 1. AUDIO & REF INVENTORY AUDIT ===", flush=True)
main_info = inspect_wav(WAV)
sr = main_info["sr"]
audio = main_info["audio"]
if main_info["ch"] > 1:
    audio = audio.reshape(-1, main_info["ch"]).mean(axis=1)
total_sec = main_info["dur"]
print(
    f"MAIN: {WAV} | dur={total_sec:.6f}s ({total_sec*30:.2f}f) | "
    f"{sr}Hz {main_info['ch']}ch {main_info['sw']*8}bit | pk={main_info['pk_db']:.2f}dB rms={main_info['rms_db']:.2f}dB",
    flush=True,
)

# Detect silence windows >= 1.8s at multiple thresholds for inspection
hop = sr // 100
n_fr = len(audio) // hop
db = 20.0 * np.log10(np.sqrt(np.mean(audio[:n_fr * hop].reshape(n_fr, hop) ** 2, axis=1) + 1e-12))
for thr in (-42.0, -45.0, -50.0):
    sil = db < thr
    pauses = []
    i = 0
    while i < n_fr:
        if sil[i]:
            j = i
            while j < n_fr and sil[j]:
                j += 1
            if (j - i) / 100.0 >= 1.8:
                pauses.append((round(i / 100.0, 2), round(j / 100.0, 2), round((j - i) / 100.0, 2)))
            i = j
        else:
            i += 1
    print(f"SILENCE (<{thr} dB, >=1.8s): count={len(pauses)} -> {pauses}", flush=True)

for p in sorted(glob.glob(os.path.join(EN_DIR, "*.wav"))):
    inf = inspect_wav(p)
    print(f"EN  : {os.path.basename(p):38s} | dur={inf['dur']:.6f}s | {inf['sr']}Hz {inf['ch']}ch | pk={inf['pk_db']:.2f}dB", flush=True)

for p in sorted(glob.glob(os.path.join(CUES_DIR, "*.wav"))):
    inf = inspect_wav(p)
    print(f"CUE : {os.path.basename(p):38s} | dur={inf['dur']:.6f}s | {inf['sr']}Hz {inf['ch']}ch | pk={inf['pk_db']:.2f}dB", flush=True)

for p in sorted(glob.glob(os.path.join(REFS_DIR, "*.jpg"))):
    im = Image.open(p)
    print(f"REF : {os.path.basename(p):38s} | {im.size[0]}x{im.size[1]} {im.mode}", flush=True)

print("\n=== 2. WHISPER TRANSCRIPTION ===", flush=True)
model = WhisperModel("medium", device="cuda", compute_type="float16")
segments, info = model.transcribe(
    WAV,
    language="vi",
    word_timestamps=True,
    vad_filter=False,
    condition_on_previous_text=False,
)
out = []
for s in segments:
    out.append({
        "start": round(s.start, 3),
        "end": round(s.end, 3),
        "text": s.text.strip(),
        "words": [
            {"start": round(w.start, 3), "end": round(w.end, 3), "word": w.word}
            for w in (s.words or [])
        ],
    })

# Rescue check: verify no active-speech gap > 1.5s was skipped
rescued = []
spans = (
    [(0.0, out[0]["start"])]
    + [(out[i]["end"], out[i + 1]["start"]) for i in range(len(out) - 1)]
    + [(out[-1]["end"], total_sec)]
)
for g0, g1 in spans:
    if g1 - g0 < 1.5:
        continue
    seg_a = audio[int(g0 * sr):int(g1 * sr)]
    if len(seg_a) == 0:
        continue
    rms_db = 20.0 * np.log10(float(np.sqrt(np.mean(seg_a ** 2)) + 1e-12))
    if rms_db > -32.0:
        print(f"Rescuing active gap {g0:.2f}-{g1:.2f}s (RMS={rms_db:.1f} dB)...", flush=True)
        pad0 = max(0.0, g0 - 0.15)
        pad1 = min(total_sec, g1 + 0.15)
        fd, tmp = tempfile.mkstemp(suffix=".wav")
        os.close(fd)
        try:
            pcm = np.clip(audio[int(pad0 * sr):int(pad1 * sr)] * 32767.0, -32768, 32767).astype(np.int16)
            with wave.open(tmp, "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(sr)
                wf.writeframes(pcm.tobytes())
            rsegs, _ = model.transcribe(tmp, language="vi", word_timestamps=True, vad_filter=False)
            for rs in rsegs:
                d = {
                    "start": round(pad0 + rs.start, 3),
                    "end": round(pad0 + rs.end, 3),
                    "text": rs.text.strip(),
                    "words": [
                        {"start": round(pad0 + w.start, 3), "end": round(pad0 + w.end, 3), "word": w.word}
                        for w in (rs.words or [])
                    ],
                }
                if d["text"]:
                    rescued.append(d)
                    print(f"  Rescued [{d['start']:.2f}-{d['end']:.2f}] {d['text']}", flush=True)
        finally:
            if os.path.exists(tmp):
                os.remove(tmp)

if rescued:
    out.extend(rescued)
    out.sort(key=lambda x: x["start"])

with open(OUT_RAW, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
print(f"OK {OUT_RAW} | {len(out)} segments (rescued={len(rescued)}) | end={out[-1]['end']:.2f}s", flush=True)

# Transcribe the 5 EN clean clips
en_out = {}
for p in sorted(glob.glob(os.path.join(EN_DIR, "*_clean.wav"))):
    key = os.path.basename(p).replace("Institute19_Rostik_", "").replace("_clean.wav", "")
    esegs, _ = model.transcribe(p, language="en", word_timestamps=True, vad_filter=False)
    segs_list = []
    for es in esegs:
        segs_list.append({"s": round(es.start, 2), "e": round(es.end, 2), "text": es.text.strip()})
    en_out[key] = segs_list
    print(f"  EN {key}: {' '.join(x['text'] for x in segs_list)}", flush=True)

with open(OUT_EN_RAW, "w", encoding="utf-8") as f:
    json.dump(en_out, f, ensure_ascii=False, indent=1)
print(f"OK {OUT_EN_RAW}", flush=True)

# Transcribe cues (auto-detect language for manifest annotations)
cues_out = {}
for p in sorted(glob.glob(os.path.join(CUES_DIR, "*.wav"))):
    name = os.path.basename(p)
    csegs, cinfo = model.transcribe(p, language=None, word_timestamps=False, vad_filter=False)
    txt = " ".join(cs.text.strip() for cs in csegs).strip()
    cues_out[name] = {"language": cinfo.language, "prob": round(float(cinfo.language_probability), 3), "text": txt}
    print(f"  CUE {name} [{cinfo.language} {cinfo.language_probability:.2f}]: {txt}", flush=True)

with open(OUT_CUES_RAW, "w", encoding="utf-8") as f:
    json.dump(cues_out, f, ensure_ascii=False, indent=1)
print(f"OK {OUT_CUES_RAW}", flush=True)
