#!/usr/bin/env python3
"""SFX gốc tập 1 (NumPy/SciPy), tiết chế kiểu phim tài liệu. WAV stereo 48 kHz 16 bit.
Mức mỗi tệp chuẩn hoá sẵn (nền: RMS -22 dBFS, tiếng đơn: đỉnh -4 dBFS); mức trong phim đặt ở Ep01Sfx.tsx."""
import os
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR, OUT = 48000, "public/ep01_dontlookup/sfx"
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(3900)
T = lambda d: np.arange(int(d * SR)) / SR
db = lambda v: 10 ** (v / 20)

def filt(x, kind, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, kind, fs=SR, output="sos"), x, axis=0)

def pink(n, ch=2):
    w = np.fft.rfft(rng.standard_normal((n, ch)), axis=0)
    k = np.arange(len(w)); k[0] = 1
    return np.fft.irfft(w / np.sqrt(k)[:, None], n, axis=0) * 12

def slow(n, hz, lo, hi):
    """bao biên độ trôi chậm, nội suy trơn từ điểm ngẫu nhiên"""
    m = max(4, int(n / SR * hz) + 3)
    y = np.interp(np.linspace(0, m - 1, n), np.arange(m), rng.uniform(lo, hi, m))
    return signal.sosfiltfilt(signal.butter(2, hz * 1.5, "low", fs=SR, output="sos"), y)

def reverb(x, d=0.5, wet=0.2):
    n = int(d * 2 * SR)
    ir = rng.standard_normal((n, 2)) * np.exp(-6.9 * np.arange(n) / SR / d)[:, None]
    ir = filt(ir, "bandpass", [250, 5200]); ir /= np.sqrt((ir ** 2).sum(0))
    x = np.concatenate([x, np.zeros((n, 2))])
    return x + wet * signal.fftconvolve(x, ir, axes=0)[: len(x)]

def st(x, pan=0.0):
    return np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1)

def ends(x, a, b):
    n = len(x); t = np.arange(n) / SR
    return x * (np.clip(t / a, 0, 1) * np.clip((n / SR - t) / b, 0, 1))[:, None] ** 1.0

DRIVE = {"orbital_pulse": 1.0, "radar_ping": 1.2, "callout_tick": 4.5, "wrench_click": 4.5, "lock_snap": 4.5, "lock_break": 4.5, "ui_pop": 3.2, "riser_hit": 2.6}
def save(name, x, rms=None, peak=None):
    x = filt(x, "highpass", 28)
    if peak is not None:  # nén mềm phần ngân để tiếng dày và giòn mà đỉnh không đổi
        x = np.tanh(x / np.abs(x).max() * DRIVE.get(name, 2.2))
    x = x * (db(rms) / np.sqrt((x ** 2).mean()) if rms is not None else db(peak) / np.abs(x).max())
    x = np.tanh(x / 0.9) * 0.9 if np.abs(x).max() > 0.7 else x
    x[-240:] *= np.linspace(1, 0, 240)[:, None]
    assert np.isfinite(x).all()
    wavfile.write(f"{OUT}/{name}.wav", SR, (x * 32767).astype(np.int16))
    print(f"{name:14s} {len(x)/SR:5.2f}s  peak {20*np.log10(np.abs(x).max()):6.1f}  rms {20*np.log10(np.sqrt((x**2).mean())):6.1f} dBFS")

# gió sân thượng: hai dải nhiễu hồng, cơn gió trôi chậm lệch pha hai tai
n = 20 * SR
g = np.stack([slow(n, 0.35, 0.45, 1.0), slow(n, 0.35, 0.45, 1.0)], 1)
wind = filt(pink(n), "bandpass", [90, 520]) * g + 0.35 * filt(pink(n), "bandpass", [600, 1900]) * g ** 2.5
save("rooftop_wind", ends(wind, 0.4, 0.4), rms=-22)

# cờ lê: tiếng ngàm ôm bu-lông, ma sát nhẹ 0.6 s (18 frame kéo), tiếng kim loại chốt lực
def metal(d, modes, dec):
    t = T(d)
    return sum(a * np.sin(2 * np.pi * f * t + i) * np.exp(-t * dec * (1 + i * 0.35)) for i, (f, a) in enumerate(modes)) * np.clip(t / 0.0006, 0, 1)
x = np.zeros((int(0.95 * SR), 2))
def add(at, s, g, pan=0.0):
    i = int(at * SR); s = st(s, pan)[: len(x) - i]; x[i:i + len(s)] += s * g
add(0.0, metal(0.2, [(1870, 1), (3120, .6), (4730, .35)], 38), 0.45, -0.1)
for i in range(7):
    add(0.09 + i * 0.072 + 0.006 * rng.random(), metal(0.06, [(2350 + 60 * i, 1), (3900, .4)], 120), 0.1 + 0.02 * i)
add(0.6, metal(0.32, [(1240, 1), (2010, .7), (3380, .45), (5150, .2)], 22), 0.9, 0.08)
add(0.6, np.sin(2 * np.pi * 165 * T(0.12)) * np.exp(-T(0.12) * 45), 0.8)
save("wrench_click", reverb(filt(x, "lowpass", 7500), 0.35, 0.16), peak=-4)

# nhịp quỹ đạo: hợp âm sin trầm phồng lên rồi tan, một tiếng ngân cao mảnh
t = T(3.6); env = np.clip(t / 0.5, 0, 1) ** 1.6 * np.exp(-np.clip(t - 0.5, 0, None) * 1.35)
low = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(55, .9), (82.5, .55), (110.3, .4), (165, .2)]) * env
tb = np.clip(t - 0.42, 0, None)
ping = (np.sin(2 * np.pi * 880 * tb) + .4 * np.sin(2 * np.pi * 1318.5 * tb)) * np.exp(-tb * 3.2) * np.clip(tb / 0.02, 0, 1)
save("orbital_pulse", ends(reverb(st(low) + 0.12 * st(ping, 0.25), 1.3, 0.3), 0.01, 0.6), peak=-4)

# luồng dữ liệu: hạt tíc rất nhỏ, dải cao mềm, mật độ thay đổi
n = 12 * SR; x = np.zeros((n, 2)); at = 0.05
while at < 11.8:
    d = 0.022; tt = T(d); f = rng.choice([1320, 1760, 1980, 2640, 3520])
    add(at, np.sin(2 * np.pi * f * tt) * np.sin(np.pi * tt / d) ** 2, rng.uniform(0.15, 0.7), rng.uniform(-0.6, 0.6))
    at += rng.choice([0.0625, 0.0625, 0.125, 0.1875])
save("data_stream", ends(reverb(x + 0.05 * filt(pink(n), "bandpass", [2200, 5200]), 0.3, 0.25)[:n], 0.3, 0.6), rms=-23)

# khoá sập: hai nấc cơ khí gần nhau và thân trầm ngắn
x = np.zeros((int(0.5 * SR), 2))
add(0.0, metal(0.12, [(2600, 1), (4150, .5)], 70), 0.35, -0.1)
add(0.045, metal(0.25, [(780, 1), (1460, .8), (2900, .4)], 34), 0.9, 0.05)
add(0.045, np.sin(2 * np.pi * (88 * T(0.22) + 1.2 * (1 - np.exp(-T(0.22) * 40)))) * np.exp(-T(0.22) * 24), 1.1)
save("lock_snap", reverb(filt(x, "lowpass", 6500), 0.45, 0.18), peak=-4)

# động cơ phản lực nghe từ xa: ầm trầm và tiếng rít tua-bin rất mỏng
n = 10 * SR; t = T(10); wob = slow(n, 0.6, 0.85, 1.0)[:, None]
jet = filt(pink(n), "bandpass", [55, 340]) * wob + 0.3 * filt(pink(n), "bandpass", [400, 1500])
wh = np.sin(2 * np.pi * 1150 * t + 1.5 * np.sin(2 * np.pi * 0.23 * t)) + .5 * np.sin(2 * np.pi * 1725 * t)
save("jet_hum", ends(jet + st(wh) * 0.006 * np.sqrt((jet ** 2).mean()) / 0.05, 0.6, 0.6), rms=-22)

# chuyển chương: luồng khí quét lên rồi hạ, đỉnh ở 0.9 s, chạm trầm êm
t = T(2.4); x = np.zeros((len(t), 2)); u = t / 0.9
env = np.where(u < 1, np.clip(u, 0, 1) ** 2.4, np.exp(-(t - 0.9) * 3.4))
for k, fc in enumerate(np.geomspace(260, 3400, 9)):
    c = np.log2(260) + (np.log2(3400) - np.log2(260)) * np.where(u < 1, u, 1 - 0.7 * np.clip((t - 0.9) / 1.2, 0, 1))
    w = np.exp(-((np.log2(fc) - c) / 0.75) ** 2)
    x += filt(pink(len(t)), "bandpass", [fc / 1.25, fc * 1.25]) * (w * env)[:, None]
x /= np.abs(x).max()
tb = np.clip(t - 0.9, 0, None)
x += 0.6 * st(np.sin(2 * np.pi * 52 * tb) * np.exp(-tb * 4.5) * np.clip(tb / 0.012, 0, 1))
save("chapter_whoosh", ends(reverb(x, 0.9, 0.18), 0.01, 0.6), peak=-4)

# ── bộ tiếng giao diện/chuyển động ──
# ui_pop: bong bóng nảy lên cao độ, có đầu tiếng gọn
x = np.zeros((int(0.3 * SR), 2)); t = T(0.15)
add(0, np.sin(2 * np.pi * (430 * t + 520 * (t + (np.exp(-t * 34) - 1) / 34))) * np.exp(-t * 26) * np.clip(t / 0.0012, 0, 1), 1.0)
add(0, np.sin(2 * np.pi * (1290 * t + 900 * t * t)) * np.exp(-t * 60) * np.clip(t / 0.0008, 0, 1), 0.35, 0.2)
add(0, filt(rng.standard_normal(200), "highpass", 2500) * np.linspace(1, 0, 200), 0.1)
save("ui_pop", reverb(x, 0.18, 0.12)[: int(0.4 * SR)], peak=-4)

# callout_tick: nét vẽ lướt 0.2 s rồi đầu mũi tên gõ (đỉnh gõ ở frame 7, đúng lúc đầu mũi bật ra)
x = np.zeros((int(0.5 * SR), 2)); t = T(7 / 30)
add(0, filt(rng.standard_normal(len(t)), "bandpass", [2600, 7800]) * (t / t[-1]) ** 1.6 * np.clip((t[-1] - t) / 0.02, 0, 1), 0.13, -0.3)
add(0, metal(0.05, [(2900, 1), (4300, .4)], 130), 0.42, -0.2)
add(7 / 30, metal(0.12, [(2093, 1), (3136, .7), (5230, .3)], 48), 0.9, 0.12)
add(7 / 30, np.sin(2 * np.pi * 523 * T(0.06)) * np.exp(-T(0.06) * 60), 0.5)
save("callout_tick", reverb(filt(x, "lowpass", 9500), 0.2, 0.12)[: int(0.7 * SR)], peak=-4)

# lock_break: chốt gãy, thân trầm, mảnh văng lấp lánh
x = np.zeros((int(0.8 * SR), 2)); t = T(0.2)
add(0, np.sin(2 * np.pi * (74 * t + 2.2 * (1 - np.exp(-t * 34)))) * np.exp(-t * 17), 1.0)
add(0, filt(rng.standard_normal(int(0.05 * SR)), "bandpass", [900, 6500]) * np.exp(-T(0.05) * 80), 0.55)
add(0.004, metal(0.3, [(640, 1), (1370, .9), (2260, .6), (3910, .4)], 26), 0.6, -0.1)
for i in range(16):
    d = 0.03 + 0.42 * rng.random() ** 1.7
    add(d, metal(0.11, [(rng.uniform(3000, 6800), 1), (rng.uniform(7000, 9500), .4)], 60), 0.24 * (1 - d), rng.uniform(-0.8, 0.8))
save("lock_break", reverb(filt(x, "lowpass", 11000), 0.4, 0.16), peak=-4)

# radar_ping: tiếng dò sạch, hai lần vọng nhỏ dần
x = np.zeros((int(1.5 * SR), 2)); t = T(0.6)
pg = (np.sin(2 * np.pi * 1174.7 * t) + 0.3 * np.sin(2 * np.pi * 2349.3 * t) * np.exp(-t * 9)) * np.exp(-t * 7) * np.clip(t / 0.003, 0, 1)
for i, (d, g_) in enumerate([(0, 1), (0.31, 0.3), (0.62, 0.11)]): add(d, pg, g_, (0, 0.5, -0.5)[i])
save("radar_ping", ends(reverb(x, 0.8, 0.22), 0.001, 0.5), peak=-4)

# riser_hit: quét lên 0.9 s (27 frame) rồi chạm gọn, đỉnh đúng frame 27
R = 0.9; t = T(2.2); x = np.zeros((len(t), 2)); u = np.clip(t / R, 0, 1); up = u ** 2.6 * (t < R) * np.clip((R - t) / 0.012, 0, 1)
for fc in np.geomspace(400, 7000, 9):
    x += filt(pink(len(t)), "bandpass", [fc / 1.25, fc * 1.25]) * (up * np.exp(-((np.log2(fc / 400) - 4.1 * u) / 0.8) ** 2))[:, None]
x /= np.abs(x).max() / 0.5
add(0, np.sin(2 * np.pi * (220 * t + 160 * t * t)) * up, 0.1)
tb = T(0.9)
add(R, np.sin(2 * np.pi * (48 * tb + 1.7 * (1 - np.exp(-tb * 30)))) * np.exp(-tb * 6), 1.0)
add(R, filt(rng.standard_normal(int(0.12 * SR)), "bandpass", [500, 5000]) * np.exp(-T(0.12) * 42), 0.5)
add(R, metal(0.5, [(587, 1), (880, .7), (1760, .3)], 9), 0.2, 0.1)
save("riser_hit", ends(reverb(x, 0.6, 0.15), 0.01, 0.5), peak=-4)
