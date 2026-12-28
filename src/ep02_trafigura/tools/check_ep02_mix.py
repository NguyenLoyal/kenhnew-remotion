#!/usr/bin/env python3
"""Đo âm lượng thật của tập 2 mà không cần render: trộn giọng + nhạc + SFX đúng mốc và âm lượng trong mã rồi đo EBU R128.
Chạy ở thư mục gốc dự án: python -X utf8 src/ep02_trafigura/tools/check_ep02_mix.py [tệp wav muốn lưu] [--fit]
--fit: đo lại và ghi src/ep02_trafigura/sfx_trim_ep02.json (chạy sau mỗi lần đổi CUES hay guide_cues_ep02.json).
Chuẩn: giọng -16 ±0.5 LUFS, SFX thấp hơn giọng ít nhất 5.5 dB ở MỌI cửa sổ 0.1 s đang có giọng, đỉnh tổng <= -1 dBTP.
Chỉ cần numpy + ffmpeg (không cần scipy)."""
import json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
SR, D, A = 48000, "src/ep02_trafigura/", "public/ep02_trafigura/"
GAP = 5.5
T = tempfile.mkdtemp()
FIT = "--fit" in sys.argv; sys.argv = [a for a in sys.argv if a != "--fit"]
TP = D + "sfx_trim_ep02.json"
if FIT or not os.path.exists(TP): open(TP, "w").write("{}\n")
js = os.path.join(T, "c.mjs")
SRC = "import {CUES} from './src/ep02_trafigura/Ep02Sfx'; console.log(JSON.stringify(CUES))"
subprocess.run(["node", "-e", "require('esbuild').buildSync({stdin:{contents:process.argv[2],resolveDir:process.cwd(),loader:'tsx'},bundle:true,format:'esm',platform:'node',outfile:process.argv[1],logLevel:'error',banner:{js:\"import {createRequire} from 'node:module'; const require = createRequire(import.meta.url);\"}})", js, SRC], check=True)
cues = json.loads(subprocess.run(["node", js], capture_output=True, text=True, check=True, cwd=os.getcwd(), env={**os.environ, "NODE_PATH": os.path.join(os.getcwd(), "node_modules")}).stdout)
main = open(D + "Ep02Trafigura.tsx", encoding="utf-8").read()
vb = float(re.search(r"BGM_V = ([\d.]+)", main).group(1))
def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, 2)
N = int(json.load(open(D + "audio_manifest.json", encoding="utf-8"))["durationSec"] * SR)
fit = lambda x: np.pad(x[:N], ((0, max(0, N - len(x))), (0, 0)))
names = sorted({q["n"] for q in cues})
with ThreadPoolExecutor(6) as ex:
    v, b, *w = ex.map(load, [A + "voice_ep02_en.mp3", A + "bgm_ep02.mp3"] + [f"public/audio_lib/{n}.wav" for n in names])
F = dict(zip(names, w))
v, b = fit(v), fit(b) * vb
s = np.zeros((N, 2), np.float32)
C = []
for q in cues:
    x = F[q["n"]][int(q.get("s", 0) * SR / 30):]; L = int(q["len"] * SR / 30)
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
    for _ in range(30):
        _, gp = gaps(); bad = np.where(gp < GAP)[0]
        if not len(bad): break
        cut = {}
        for wnd in bad:
            a, z = wnd * W1, (wnd + 1) * W1; E = [(float((x[max(0, a - i):max(0, z - i)] ** 2).sum()) * k * k, j) for j, (i, x, k) in enumerate(C) if i < z and i + len(x) > a]
            t = sum(e for e, _ in E); m = 10 ** ((gp[wnd] - GAP - 0.2) / 20)
            for e, j in E:
                if e > 0.2 * t: cut[j] = min(cut.get(j, 1), m)
        for j, m in cut.items(): C[j][2] *= m
    json.dump({f'{q["n"]}:{q["at"]}': round(c[2] - 0.0005, 3) for q, c in zip(cues, C) if c[2] < 0.999}, open(TP, "w"), indent=0)
    print("đã hạ", sum(c[2] < 0.999 for c in C), "tiếng, hệ số nhỏ nhất", round(min(c[2] for c in C), 2))
ok, gap = gaps()
def wav(p, x):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", p], input=x.astype(np.float32).tobytes(), check=True)
def lu(n, x):
    p = os.path.join(T, n + ".wav"); wav(p, x)
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True, errors="replace").stderr.split("Summary")[-1]
    return n, float(re.search(r"I:\s+(-?[\d.]+)", e).group(1)), float(re.search(r"Peak:\s+(-?[\d.]+)", e).group(1))
with ThreadPoolExecutor(4) as ex:
    R = {n: (i, p) for n, i, p in ex.map(lambda a: lu(*a), [("voice", v), ("bgm", b), ("sfx", s), ("mix", v + b + s)])}
for n, (i, p) in R.items(): print(f"{n:6s} {i:6.1f} LUFS  đỉnh {p:5.1f} dBTP")
W = SR // 2; M = N // W * W
r = lambda x: 10 * np.log10((x[:M].reshape(-1, W, 2) ** 2).mean((1, 2)) + 1e-12)
rv, rs = r(v), r(b + s); k = (rv > -30) & (r(s) > -60); d = (rv - rs)[k]
print(f"giọng trội hơn nhạc+SFX (cửa sổ 0.5 s): giữa {np.median(d):.1f} dB, p5 {np.percentile(d, 5):.1f}, thấp nhất {d.min():.1f}")
print(f"giọng trội hơn RIÊNG SFX (cửa sổ 0.1 s): p5 {np.percentile(gap[ok], 5):.1f} dB, thấp nhất {gap.min():.1f} dB tại", [(round(int(i) / 10, 1), round(float(gap[i]), 1)) for i in gap.argsort()[:8]])
if len(sys.argv) > 1: wav(sys.argv[1], np.clip(v + b + s, -1, 1))
ok_sfx, ok_pk, ok_v = gap.min() >= GAP, R["mix"][1] <= -1, abs(R["voice"][0] + 16) <= .5
print(len(cues), "tiếng;", f"SFX dưới giọng ≥ {GAP} dB: {'ĐẠT' if ok_sfx else 'CHƯA ĐẠT'} · đỉnh tổng ≤ -1 dBTP: {'ĐẠT' if ok_pk else 'CHƯA ĐẠT'} · giọng -16 ±0.5 LUFS: {'ĐẠT' if ok_v else 'LỆCH (tệp giọng có sẵn, không do SFX)'}")
