#!/usr/bin/env python3
"""Đo âm lượng thật của tập 1 mà không cần render: trộn giọng + nhạc + SFX đúng mốc và âm lượng trong mã rồi đo EBU R128.
Chạy ở thư mục KenhNew: python -X utf8 scripts/check_ep01_mix.py [tệp wav muốn lưu] [--fit] [--short: đo bản dọc]
--fit: đo lại và ghi src/ep01_dontlookup/sfx_trim.json (chạy sau mỗi lần đổi CUES hay guide_cues.json).
Chuẩn: giọng -16 ±0.5 LUFS, SFX thấp hơn giọng ít nhất 5 dB ở MỌI cửa sổ 0.1 s đang có giọng, đỉnh tổng <= -1 dBTP."""
import json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.io import wavfile
SR, D, A = 48000, "src/ep01_dontlookup/", "public/ep01_dontlookup/"
T = tempfile.mkdtemp()
FIT = "--fit" in sys.argv; sys.argv = [a for a in sys.argv if a != "--fit"]
SHORT = "--short" in sys.argv; sys.argv = [a for a in sys.argv if a != "--short"]; TP = D + ("sfx_trim_short.json" if SHORT else "sfx_trim.json")
if FIT or not os.path.exists(TP): open(TP, "w").write("{}\n")
js = os.path.join(T, "c.cjs")
SRC = "import {SEGS,FROM,BGM,BGM_V,bgmGain,SHORT_TOTAL,SHORT_CUES} from './src/ep01_dontlookup/Ep01ShortData'; console.log(JSON.stringify({cues:SHORT_CUES,SEGS,FROM,total:SHORT_TOTAL,bgm:BGM.map((b,i)=>({...b,g:Array.from({length:b.len},(_,f)=>bgmGain(i,f))}))}))" if SHORT else "import {CUES} from './src/ep01_dontlookup/Ep01Sfx'; console.log(JSON.stringify(CUES))"
subprocess.run(["node", "-e", "require('esbuild').buildSync({stdin:{contents:process.argv[2],resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',outfile:process.argv[1],logLevel:'error'})", js, SRC], check=True)
cues = json.loads(subprocess.run(["node", js], capture_output=True, text=True, check=True).stdout)
if SHORT: S9 = cues; cues = S9["cues"]
main = open(D + "Ep01DontLookUp.tsx", encoding="utf-8").read()
vb = float(re.search(r"bgm_ep01\.mp3'\)\} volume=\{([\d.]+)\}", main).group(1))
def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, 2)
N = int(json.load(open(D + "audio_manifest.json", encoding="utf-8"))["durationSec"] * SR)
fit = lambda x: np.pad(x[:N], ((0, max(0, N - len(x))), (0, 0)))
if SHORT: N = S9["total"] * SR // 30
names = sorted({q["n"] for q in cues})
with ThreadPoolExecutor(6) as ex:
    v, b, *w = ex.map(load, [A + "voice_ep01_en.wav", A + "bgm_ep01.mp3"] + [f"public/audio_lib/{n}.wav" for n in names])
F = dict(zip(names, w)); 
if SHORT:  # ghép giọng và nhạc đúng như Ep01Short
    fr = SR // 30; V = np.zeros((N, 2), np.float32); B = V.copy()
    for g, at in zip(S9["SEGS"], S9["FROM"]): x = v[g["src"] * fr:(g["src"] + g["len"]) * fr]; V[at * fr:at * fr + len(x)] = x
    for g in S9["bgm"]: x = b[g["src"] * fr:(g["src"] + g["len"]) * fr]; B[g["at"] * fr:g["at"] * fr + len(x)] = x * np.repeat(np.array(g["g"], np.float32), fr)[:len(x), None]
    v, b = V, B
else: v, b = fit(v), fit(b) * vb
s = np.zeros((N, 2), np.float32)
C = []
for q in cues:
    x = F[q["n"]][int(q.get("s", 0) * SR / 30):]; L = int(q["len"] * SR / 30)
    if q.get("fade") and L > len(x): print("  tệp ngắn hơn đoạn cần:", q)
    if not 0 < q["v"] <= 1 or q["at"] < 0: print("  mốc sai:", q)
    x = x[:L]; t = np.arange(len(x)) * 30 / SR; g = np.full(len(x), q["v"])
    if q.get("fade"): g = g * np.clip(np.minimum(t, q["len"] - t) / q["fade"], 0, 1)
    i = int(q["at"] * SR / 30); x = x[:max(0, N - i)]; C.append([i, x * g[:len(x), None], 1.0])
W1 = SR // 10; M1 = N // W1 * W1; e1 = lambda x: (x[:M1].reshape(-1, W1, 2) ** 2).mean((1, 2)) + 1e-12
pv = 10 * np.log10(np.convolve(e1(v), np.ones(6) / 6, "same"))
def gaps():
    s[:] = 0
    for i, x, k in C: s[i:i + len(x)] += x * k
    ps = 10 * np.log10(e1(s)); ok = (pv > -28) & (ps > -60); return ok, np.where(ok, pv - ps, 99.0)
if FIT:  # hạ dần từng tiếng góp phần chính trong cửa sổ vượt trần
    for _ in range(25):
        _, gp = gaps(); bad = np.where(gp < 5.5)[0]
        if not len(bad): break
        cut = {}
        for w in bad:
            a, z = w * W1, (w + 1) * W1; E = [(float((x[max(0, a - i):max(0, z - i)] ** 2).sum()) * k * k, j) for j, (i, x, k) in enumerate(C) if i < z and i + len(x) > a]
            t = sum(e for e, _ in E); m = 10 ** ((gp[w] - 5.7) / 20)
            for e, j in E:
                if e > 0.2 * t: cut[j] = min(cut.get(j, 1), m)
        for j, m in cut.items(): C[j][2] *= m
    json.dump({f'{q["n"]}:{q["at"]}': round(c[2] - 0.0005, 3) for q, c in zip(cues, C) if c[2] < 0.999}, open(TP, "w"), indent=0)
    print("đã hạ", sum(c[2] < 0.999 for c in C), "tiếng, hệ số nhỏ nhất", round(min(c[2] for c in C), 2))
ok, gap = gaps()
def lu(n, x):
    p = os.path.join(T, n + ".wav"); wavfile.write(p, SR, x.astype(np.float32))
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True, errors="replace").stderr.split("Summary")[-1]
    return n, float(re.search(r"I:\s+(-?[\d.]+)", e).group(1)), float(re.search(r"Peak:\s+(-?[\d.]+)", e).group(1))
with ThreadPoolExecutor(4) as ex:
    R = {n: (i, p) for n, i, p in ex.map(lambda a: lu(*a), [("voice", v), ("bgm", b), ("sfx", s), ("mix", v + b + s)])}
for n, (i, p) in R.items(): print(f"{n:6s} {i:6.1f} LUFS  đỉnh {p:5.1f} dBTP")
W = SR // 2; M = N // W * W
r = lambda x: 10 * np.log10((x[:M].reshape(-1, W, 2) ** 2).mean((1, 2)) + 1e-12)
rv, rs = r(v), r(b + s); k = (rv > -30) & (r(s) > -60); d = (rv - rs)[k]; w = np.where(k)[0] / 2
print(f"giọng trội hơn nhạc+SFX (cửa sổ 0.5 s): giữa {np.median(d):.1f} dB, p5 {np.percentile(d, 5):.1f}, thấp nhất {d.min():.1f} tại {w[d.argsort()[:6]].tolist()} s")
pk = np.abs(v + b + s).max(1)[:M].reshape(-1, W).max(1); z = pk.argsort()[::-1][:8]
print("đỉnh tổng cao nhất:", [(round(float(i) / 2, 1), round(float(20 * np.log10(pk[i])), 1)) for i in z])
# SFX so với giọng tại chỗ: từng cửa sổ 0.1 s, giọng lấy trung bình 0.6 s quanh đó (nhịp nói có khe hở giữa các âm tiết)
print(f"giọng trội hơn RIÊNG SFX (cửa sổ 0.1 s): p5 {np.percentile(gap[ok], 5):.1f} dB, thấp nhất {gap.min():.1f} dB tại", [(round(int(i) / 10, 1), round(float(gap[i]), 1)) for i in gap.argsort()[:12]])
if len(sys.argv) > 1: wavfile.write(sys.argv[1], SR, (np.clip(v + b + s, -1, 1) * 32767).astype(np.int16))
print(len(cues), "tiếng;", "ĐẠT" if abs(R["voice"][0] + 16) <= .5 and gap.min() >= 5 and R["mix"][1] <= -1 else "CHƯA ĐẠT")
