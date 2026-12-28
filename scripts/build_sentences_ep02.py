#!/usr/bin/env python3
"""whisper_ep02.json + biên RMS 5 ms -> src/ep02_trafigura/sentences_ep02.json, audio_manifest.json"""
import json
import math
import re
import subprocess
import wave
import numpy as np

FPS = 30
D = "src/ep02_trafigura/"
WAV = "public/ep02_trafigura/voice_ep02_en.wav"

HEADS = [
    ("part1", "A Gold Mine Built on Paper", "paper"),
    ("part2", "The Carousel of Ghost Containers", "containers"),
    ("part3", "The Courtroom Counterattack", "counterattack"),
    ("part4", "The Verdict and the Paper Illusion", "illusion"),
]
NUM = {"one": 0, "1": 0, "two": 1, "2": 1, "three": 2, "3": 2, "four": 3, "4": 3}

with wave.open(WAV) as w:
    sr, nf = w.getframerate(), w.getnframes()
    a = np.frombuffer(w.readframes(nf), np.int16).astype(np.float64) / 32768.0
dur = nf / sr
H = sr // 200  # 5 ms hop
n = len(a) // H
db = 20.0 * np.log10(np.sqrt((a[: n * H].reshape(n, H) ** 2).mean(1)) + 1e-9)
floor = float(np.percentile(db, 5))
THR = max(floor + 8.0, -52.0)

raw_words = [
    dict(w)
    for s in json.load(open(D + "whisper_ep02.json", encoding="utf-8"))
    for w in s["words"]
]

# Pre-clean Whisper boundary artifacts verified directly on 5 ms RMS waveform:
# 1. Duplicate syllable ' roof.' right after ' bulletproof.' at 218.46s
# 2. Merged ' 2.' spanning 'Part two.' (244.70..245.15s) right before ' The Carousel of Ghost Containers'
words = []
i = 0
while i < len(raw_words):
    w = raw_words[i]
    wt = w["w"].strip()
    if wt == "roof." and words and words[-1]["w"].strip().lower() == "bulletproof.":
        words[-1]["e"] = max(words[-1]["e"], w["e"])
        i += 1
        continue
    if wt == "2." and i + 1 < len(raw_words) and raw_words[i + 1]["w"].strip() == "The":
        words.append({"w": " Part", "s": 244.70, "e": 244.92, "p": w["p"]})
        words.append({"w": " two.", "s": 244.94, "e": 245.20, "p": w["p"]})
        i += 1
        continue
    words.append(w)
    i += 1

bare = lambda t: re.sub(r"[^a-z0-9]", "", t.lower())

# Group into headings + sentences
groups, i = [], 0
while i < len(words):
    k = NUM.get(bare(words[i + 1]["w"])) if bare(words[i]["w"]) == "part" and i + 1 < len(words) else None
    if k is not None:
        j = i + 2
        while j < len(words) - 1 and bare(words[j]["w"]) != HEADS[k][2]:
            j += 1
        groups.append((words[i:j + 1], k))
        i = j + 1
        continue
    j = i
    while j < len(words) - 1 and not re.search(r"[.?!][\"']?$", words[j]["w"].strip()):
        # Also stop right before an upcoming Part heading even if previous sentence lacked punctuation
        if j + 2 < len(words) and bare(words[j + 1]["w"]) == "part" and bare(words[j + 2]["w"]) in NUM:
            break
        # Split clean standalone sentence breaks where Whisper put comma before a new sentence pause (>350ms)
        cur_w = words[j]["w"].strip()
        nxt_w = words[j + 1]["w"].strip()
        if (
            cur_w in ("inside,", "-port,", "port-to-port,", "existed,", "margins,")
            and (words[j + 1]["s"] - words[j]["e"]) >= 0.32
        ):
            break
        j += 1
    groups.append((words[i:j + 1], None))
    i = j + 1


def silences(t0, t1):
    i0, i1 = max(0, int(t0 * 200)), min(n, int(math.ceil(t1 * 200)))
    best, idx = (0, i0, i0), i0
    while idx < i1:
        if db[idx] < THR:
            j = idx
            while j < i1 and db[j] < THR:
                j += 1
            best = max(best, (j - idx, idx, j))
            idx = j
        else:
            idx += 1
    return best


starts, ends, gaps = [0.0] * len(groups), [0.0] * len(groups), []
first = int(np.argmax(db > THR))
last = n - int(np.argmax(db[::-1] > THR))
starts[0], ends[-1] = first / 200.0, last / 200.0

for g in range(len(groups) - 1):
    A, B = groups[g][0][-1], groups[g + 1][0][0]
    ln, si, sj = silences((A["s"] + A["e"]) / 2.0, max(B["e"], B["s"] + 0.3))
    if ln < 8:
        print("WARN gap ngắn", ln * 5, "ms sau câu", g, A["w"], "|", B["w"])
    ends[g], starts[g + 1] = si / 200.0, sj / 200.0
    gaps.append(ln * 5)


def clean_text(text: str) -> str:
    text = re.sub(r"\s+", " ", text).strip()
    if text:
        text = text[0].upper() + text[1:]
    # Clean proper nouns & minor Whisper formatting
    replacements = [
        ("Pratik Gupta", "Prateek Gupta"),
        ("London's High court,", "London's High Court"),
        ("4-6%", "4 to 6%"),
        ("through small bank", "through a small bank"),
        ("but corporate giant", "but a corporate giant"),
        ("port-to-port,", "port to port."),
        ("port-to-port", "port to port"),
        ("Forged inspection certificates, and", "Forged inspection certificates and"),
        ("inside,", "inside."),
        ("existed,", "existed."),
        ("margins,", "margins."),
    ]
    for a_, b_ in replacements:
        text = text.replace(a_, b_)
    if text and text[-1] not in ".?!":
        text += "."
    return text


sents, part = [], "hook"
for g, (ws, k) in enumerate(groups):
    raw_txt = "".join(w["w"] for w in ws).strip()
    if k is not None:
        part = HEADS[k][0]
        text = f"Part {['one', 'two', 'three', 'four'][k]}. {HEADS[k][1]}."
    else:
        text = clean_text(raw_txt)
    s, e = starts[g], ends[g]
    sents.append({
        "id": g,
        "part": part,
        "heading": k is not None,
        "text": text,
        "start": round(s, 3),
        "end": round(e, 3),
        "from": math.floor(s * FPS),
        "to": math.ceil(e * FPS),
        "words": [
            {"w": w["w"].strip().replace("Pratik", "Prateek"), "f": round(max(s, w["s"]) * FPS)}
            for w in ws
        ],
    })

json.dump(sents, open(D + "sentences_ep02.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

# Kiểm biên RMS 5 ms: cửa sổ sát ngoài biên câu phải im
clip = (
    sum(db[max(0, int(s["start"] * 200) - 2)] > THR + 6 for s in sents[1:])
    + sum(db[min(n - 1, int(round(s["end"] * 200)) + 1)] > THR + 6 for s in sents[:-1])
)
total = math.ceil(dur * FPS)
marks = [("hook", "Hook", 0)] + [
    (h[0], h[1], next(s["from"] for s in sents if s["heading"] and s["part"] == h[0]))
    for h in HEADS
]

r = subprocess.run(
    ["ffmpeg", "-hide_banner", "-nostats", "-i", WAV, "-af", "ebur128=peak=true", "-f", "null", "-"],
    capture_output=True, text=True,
).stderr
tail = r[r.rfind("Summary"):]
num = lambda p: float(re.search(p, tail).group(1))

man = {
    "voice": "ep02_trafigura/voice_ep02_en.wav",
    "bgm": "ep02_trafigura/bgm_ep02.mp3",
    "fps": FPS,
    "sampleRate": sr,
    "durationSec": round(dur, 6),
    "totalFrames": total,
    "voiceLufs": num(r"I:\s+(-?[\d.]+)"),
    "voiceTruePeakDb": num(r"Peak:\s+(-?[\d.]+)"),
    "rmsHopMs": 5,
    "rmsThresholdDb": round(THR, 1),
    "sentences": len(sents),
    "clippedEdges": int(clip),
    "minGapMs": int(min(gaps)),
    "parts": [
        {
            "id": p,
            "title": t,
            "from": f,
            "to": (marks[i + 1][2] if i < 4 else total),
            "startSec": round(f / FPS, 3),
            "sentences": [s["id"] for s in sents if s["part"] == p][:1] + [s["id"] for s in sents if s["part"] == p][-1:],
        }
        for i, (p, t, f) in enumerate(marks)
    ],
}
json.dump(man, open(D + "audio_manifest.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in man.items() if k != "parts"}))
for p in man["parts"]:
    print(" ", p)
print("\n--- ALL SENTENCES ---")
for s in sents:
    gap_prev = round((s["start"] - sents[s["id"] - 1]["end"]) * 1000) if s["id"] > 0 else 0
    w0 = s["words"][0]["f"] / FPS
    print(f"{s['id']:2d} [{s['part']:5s}] {s['start']:6.2f}-{s['end']:6.2f} (gap={gap_prev:4d}ms, w0={w0:6.2f}s): {s['text']}")
