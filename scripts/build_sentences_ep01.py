#!/usr/bin/env python3
"""whisper_ep01.json + biên RMS 5 ms -> sentences_ep01.json, audio_manifest.json"""
import json, math, re, subprocess, wave
import numpy as np

FPS = 30
D = "src/ep01_dontlookup/"
WAV = "public/ep01_dontlookup/voice_ep01_en.wav"
HEADS = [("part1", "The Invisible Umbrella", "umbrella"), ("part2", "Three Years on a Rooftop", "rooftop"),
         ("part3", "What Fell Out of the Sky", "sky"), ("part4", "Hiding in Plain Sight", "sight")]
NUM = {"one": 0, "1": 0, "two": 1, "2": 1, "three": 2, "3": 2, "four": 3, "4": 3}
with wave.open(WAV) as w:
    sr, nf = w.getframerate(), w.getnframes()
    a = np.frombuffer(w.readframes(nf), np.int16).astype(np.float64) / 32768
dur = nf / sr
H = sr // 200  # 5 ms
n = len(a) // H
db = 20 * np.log10(np.sqrt((a[: n * H].reshape(n, H) ** 2).mean(1)) + 1e-9)
floor = np.percentile(db, 5)
THR = max(floor + 8, -52.0)

words = [w for s in json.load(open(D + "whisper_ep01.json", encoding="utf-8")) for w in s["words"]]
bare = lambda t: re.sub(r"[^a-z0-9]", "", t.lower())
groups, i = [], 0
while i < len(words):
    k = NUM.get(bare(words[i + 1]["w"])) if bare(words[i]["w"]) == "part" and i + 1 < len(words) else None
    if k is not None:
        j = i + 2
        while bare(words[j]["w"]) != HEADS[k][2]: j += 1
        groups.append((words[i:j + 1], k)); i = j + 1; continue
    j = i
    while j < len(words) - 1 and not re.search(r"[.?!][\"']?$", words[j]["w"].strip()): j += 1
    groups.append((words[i:j + 1], None)); i = j + 1

def silences(t0, t1):
    i0, i1 = max(0, int(t0 * 200)), min(n, int(math.ceil(t1 * 200)))
    best, i = (0, i0, i0), i0
    while i < i1:
        if db[i] < THR:
            j = i
            while j < i1 and db[j] < THR: j += 1
            best = max(best, (j - i, i, j)); i = j
        else: i += 1
    return best

starts, ends, gaps = [0.0] * len(groups), [0.0] * len(groups), []
first = np.argmax(db > THR); last = n - np.argmax(db[::-1] > THR)
starts[0], ends[-1] = first / 200, last / 200
for g in range(len(groups) - 1):
    A, B = groups[g][0][-1], groups[g + 1][0][0]
    ln, i, j = silences((A["s"] + A["e"]) / 2, max(B["e"], B["s"] + .3))
    if ln < 8: print("WARN gap ngắn", ln * 5, "ms sau câu", g, A["w"], "|", B["w"])
    ends[g], starts[g + 1] = i / 200, j / 200
    gaps.append(ln * 5)

sents, part = [], "hook"
for g, (ws, k) in enumerate(groups):
    text = "".join(w["w"] for w in ws).strip()
    text = text[0].upper() + text[1:]
    if k is not None:
        part = HEADS[k][0]; text = f"Part {['one','two','three','four'][k]}. {HEADS[k][1]}."
    text = re.sub(r"\s+", " ", text).replace("high altitude", "high-altitude").replace(", An engineer", ", an engineer").replace("readable plain text", "readable plaintext")
    s, e = starts[g], ends[g]
    sents.append({"id": g, "part": part, "heading": k is not None, "text": text, "start": round(s, 3), "end": round(e, 3),
                  "from": math.floor(s * FPS), "to": math.ceil(e * FPS),
                  "words": [{"w": w["w"].strip(), "f": round(max(s, w["s"]) * FPS)} for w in ws]})
json.dump(sents, open(D + "sentences_ep01.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
# kiểm biên: không câu nào cắt vào tiếng (cửa sổ 5 ms sát ngoài biên phải im)
clip = sum(db[max(0, int(s["start"] * 200) - 2)] > THR + 6 for s in sents[1:]) + sum(db[min(n - 1, int(round(s["end"] * 200)) + 1)] > THR + 6 for s in sents[:-1])
total = math.ceil(dur * FPS)
marks = [("hook", "Hook", 0)] + [(h[0], h[1], next(s["from"] for s in sents if s["heading"] and s["part"] == h[0])) for h in HEADS]
r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", WAV, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
tail = r[r.rfind("Summary"):]
num = lambda p: float(re.search(p, tail).group(1))
man = {"voice": "ep01_dontlookup/voice_ep01_en.wav", "bgm": "ep01_dontlookup/bgm_ep01.mp3", "fps": FPS, "sampleRate": sr,
       "durationSec": round(dur, 6), "totalFrames": total,
       "voiceLufs": num(r"I:\s+(-?[\d.]+)"), "voiceTruePeakDb": num(r"Peak:\s+(-?[\d.]+)"),
       "rmsHopMs": 5, "rmsThresholdDb": round(THR, 1), "sentences": len(sents), "clippedEdges": int(clip), "minGapMs": min(gaps),
       "parts": [{"id": p, "title": t, "from": f, "to": (marks[i + 1][2] if i < 4 else total), "startSec": round(f / FPS, 3),
                  "sentences": [s["id"] for s in sents if s["part"] == p][:1] + [s["id"] for s in sents if s["part"] == p][-1:]} for i, (p, t, f) in enumerate(marks)]}
json.dump(man, open(D + "audio_manifest.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in man.items() if k != "parts"})); [print(p) for p in man["parts"]]
