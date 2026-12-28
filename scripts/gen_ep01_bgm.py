#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Ep01 ("Don't Look Up") Forensic Tech Documentary BGM Generator (`public/ep01_dontlookup/bgm_ep01.mp3`)
Style: Modern international investigative documentary (fern / LEMMiNO / Hoog)
  - Minimalist D minor harmony, 100 BPM (96-104 BPM spec)
  - Deep sub-bass analog pulse + warm atmospheric pad (mid-carved 300 Hz - 2.5 kHz for deep male voice)
  - Muted felt piano & restrained bowed cello/pizzicato tension escalating through Hook & Part 3
  - Natural studio-hall FFT convolution reverb, clean dynamics, zero horror/VHS/game-electro clichés
  - 7 programmed Hard Silence Dips (0.56-0.68 s, crisp 40 ms fade-out) right before major plot twists
  - Mastered to 48 kHz stereo MP3 (192 kbps), -20.5 LUFS (±0.15 LU), true peak <= -2.0 dBTP
"""
import gc
import json
import os
import re
import subprocess
import tempfile
import time
import wave
import numpy as np
from scipy import signal

T0 = time.time()
SR = 48000
BPM = 100.0
BEAT_S = 60.0 / BPM        # 0.600 s
EIGHTH_S = BEAT_S / 2.0    # 0.300 s
SIXTEENTH_S = BEAT_S / 4.0 # 0.150 s
BAR_S = BEAT_S * 4.0       # 2.400 s

TARGET_LUFS = -20.5
MAX_TP_DB = -2.0
FADE_OUT_DIP_S = 0.040     # 40 ms crisp fade-out into hard silence
FADE_IN_DIP_S = 0.012      # 12 ms click-free re-entry on twist downbeat

VOICE_WAV = os.path.join("public", "ep01_dontlookup", "voice_ep01_en.wav")
MANIFEST_JSON = os.path.join("src", "ep01_dontlookup", "audio_manifest.json")
SENTENCES_JSON = os.path.join("src", "ep01_dontlookup", "sentences_ep01.json")
OUT_MP3 = os.path.join("public", "ep01_dontlookup", "bgm_ep01.mp3")


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def smoothstep(x: np.ndarray) -> np.ndarray:
    c = np.clip(x, 0.0, 1.0).astype(np.float32)
    return c * c * (np.float32(3.0) - np.float32(2.0) * c)


def probe_duration(path: str) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", path],
        stdout=subprocess.PIPE, check=True, text=True,
    ).stdout.strip()
    return float(out)


def measure_lufs_and_peaks(path: str):
    p = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-nostats", "-i", path,
            "-filter_complex", "ebur128=peak=true:framelog=quiet,volumedetect",
            "-f", "null", "-",
        ],
        capture_output=True, text=True,
    )
    stderr = p.stderr
    summary = stderr[stderr.rfind("Summary:"):] if "Summary:" in stderr else stderr
    m_i = re.findall(r"I:\s+(-?\d+\.\d+)\s+LUFS", summary)
    m_lra = re.findall(r"LRA:\s+(-?\d+\.\d+)\s+LU", summary)
    m_tp = re.findall(r"Peak:\s+(-?\d+\.\d+)\s+dBFS", summary)
    m_mv = re.findall(r"max_volume:\s+(-?\d+\.\d+)\s+dB", stderr)
    return (
        float(m_i[-1]) if m_i else None,
        float(m_lra[-1]) if m_lra else None,
        float(m_tp[-1]) if m_tp else None,
        float(m_mv[-1]) if m_mv else None,
    )


def make_studio_hall_ir(sr: int, rt60_s: float = 2.8, damp_hz: float = 2300.0,
                        hpf_hz: float = 125.0, predelay_ms: float = 22.0, seed: int = 2025) -> np.ndarray:
    """Clean modern studio/cinematic hall stereo impulse response (smooth diffuse decay, no metallic ring)."""
    rng = np.random.default_rng(seed)
    n = int(rt60_s * sr)
    t = np.arange(n, dtype=np.float32) / sr
    env_lo = np.exp(-6.91 * t / rt60_s).astype(np.float32)
    env_hi = np.exp(-6.91 * t / (rt60_s * 0.42)).astype(np.float32)

    sos_lo = signal.butter(2, [hpf_hz, 850.0], btype="band", fs=sr, output="sos")
    sos_hi = signal.butter(2, [820.0, damp_hz], btype="band", fs=sr, output="sos")
    pd = int(predelay_ms * 0.001 * sr)
    ir = np.zeros((n, 2), dtype=np.float32)

    for ch in range(2):
        noise = rng.standard_normal(n).astype(np.float32)
        tail = (
            signal.sosfilt(sos_lo, noise).astype(np.float32) * env_lo * np.float32(1.15)
            + signal.sosfilt(sos_hi, noise).astype(np.float32) * env_hi * np.float32(0.55)
        )
        tail[:pd] = 0.0
        ramp = int(0.018 * sr)
        if pd + ramp < n:
            tail[pd:pd + ramp] *= np.linspace(0.0, 1.0, ramp, dtype=np.float32)
        er = (0.014, 0.029, 0.048, 0.072, 0.104) if ch == 0 else (0.017, 0.034, 0.055, 0.081, 0.116)
        for idx, et in enumerate(er):
            ei = int(et * sr)
            if ei < n:
                tail[ei] += np.float32((0.26 / (idx + 1.25)) * (1.0 if idx % 2 == 0 else -1.0))
        ir[:, ch] = tail

    l2 = float(np.sqrt(np.mean(np.sum(ir ** 2, axis=0)))) + 1e-9
    ir *= np.float32(1.0 / l2)
    return ir


def convolve_stereo(dry: np.ndarray, ir: np.ndarray) -> np.ndarray:
    n = dry.shape[0]
    wet = np.empty_like(dry)
    for ch in range(2):
        wet[:, ch] = signal.oaconvolve(dry[:, ch], ir[:, ch], mode="full")[:n].astype(np.float32)
    return wet


def add_stereo(bus: np.ndarray, t0: float, mono: np.ndarray, gain: float = 1.0, pan: float = 0.0):
    i0 = int(round(t0 * SR))
    if i0 < 0 or i0 >= bus.shape[0]:
        return
    m = min(len(mono), bus.shape[0] - i0)
    if m <= 0:
        return
    ang = (pan + 1.0) * 0.25 * np.pi
    bus[i0:i0 + m, 0] += mono[:m] * np.float32(gain * np.cos(ang))
    bus[i0:i0 + m, 1] += mono[:m] * np.float32(gain * np.sin(ang))


# ═══════════════════════════════════════════════════════════════════════════
#  FORENSIC TECH DOCUMENTARY INSTRUMENT GENERATORS (CLEAN, WARM, ANALYTICAL)
# ═══════════════════════════════════════════════════════════════════════════

def make_sub_pulse_note(midi: int, dur_s: float, warmth: float = 0.25) -> np.ndarray:
    """Clean, deep analog sub-bass pulse (40-150 Hz fundamental + warm 2nd harmonic)."""
    ns = int(round(dur_s * SR))
    t = np.arange(ns, dtype=np.float32) / SR
    f0 = midi_to_hz(midi)
    # Tiny organic analog pitch settle (0.3% over 15 ms)
    f_inst = f0 * (np.float32(1.0) + np.float32(0.003) * np.exp(-t * np.float32(75.0)))
    ph = np.cumsum(f_inst) * np.float32(2.0 * np.pi / SR)
    sig = (
        np.float32(0.86) * np.sin(ph)
        + np.float32(0.24 * (0.65 + warmth)) * np.sin(ph * np.float32(2.0) + np.float32(0.25)) * np.exp(-t * np.float32(3.5))
        + np.float32(0.07 * warmth) * np.sin(ph * np.float32(3.0)) * np.exp(-t * np.float32(7.0))
    )
    att = smoothstep(t / np.float32(0.010))
    rel = smoothstep((np.float32(dur_s) - t) / np.float32(min(0.085, dur_s * 0.35)))
    return (sig * att * rel).astype(np.float32)


def make_sub_anchor_drop(midi: int = 38, dur_s: float = 1.65) -> np.ndarray:
    """Deep cinematic documentary sub-anchor landing on twist re-entries and chapter downbeats."""
    ns = int(round(dur_s * SR))
    t = np.arange(ns, dtype=np.float32) / SR
    f0 = midi_to_hz(midi - 12) if midi >= 38 else midi_to_hz(midi)  # D1 = 36.7 Hz or Bb0/G1
    f0 = max(36.7, min(55.0, f0))
    f_inst = f0 + np.float32(38.0) * np.exp(-t * np.float32(22.0))
    ph = np.cumsum(f_inst) * np.float32(2.0 * np.pi / SR)
    env = smoothstep(t / np.float32(0.008)) * np.exp(-t * np.float32(2.1)) * smoothstep((np.float32(dur_s) - t) / np.float32(0.18))
    sig = np.float32(0.88) * np.sin(ph) + np.float32(0.18) * np.sin(ph * np.float32(2.0)) * np.exp(-t * np.float32(4.2))
    return (sig * env).astype(np.float32)


def make_muffled_kick(dur_s: float = 0.24) -> np.ndarray:
    """Soft, deep documentary pulse kick (LPF ~260 Hz, warm velvet thump — NOT EDM punch)."""
    ns = int(round(dur_s * SR))
    t = np.arange(ns, dtype=np.float32) / SR
    f_inst = np.float32(44.0) + np.float32(58.0) * np.exp(-t * np.float32(34.0))
    ph = np.cumsum(f_inst) * np.float32(2.0 * np.pi / SR)
    env = smoothstep(t / np.float32(0.004)) * np.exp(-t * np.float32(14.5))
    return (np.sin(ph) * env).astype(np.float32)


def make_precision_tick(rng: np.random.Generator, accent: bool = False) -> np.ndarray:
    """Subtle analytical micro-tick (damped watch/telemetry pulse, soft top end, never harsh hi-hat)."""
    dur = 0.032 if accent else 0.022
    ns = int(round(dur * SR))
    t = np.arange(ns, dtype=np.float32) / SR
    n_sig = rng.standard_normal(ns).astype(np.float32)
    sos = signal.butter(2, [1100.0, 2900.0] if accent else [900.0, 2200.0], btype="band", fs=SR, output="sos")
    filt = signal.sosfilt(sos, n_sig).astype(np.float32)
    filt /= (float(np.std(filt)) + 1e-9)
    tone = np.sin(2.0 * np.pi * np.float32(1480.0 if accent else 1120.0) * t).astype(np.float32)
    env = smoothstep(t / np.float32(0.001)) * np.exp(-t * np.float32(145.0 if accent else 185.0))
    return ((0.65 * filt + 0.35 * tone) * env).astype(np.float32)


def make_felt_piano_note(midi: int, dur_s: float, rng: np.random.Generator) -> np.ndarray:
    """Warm minimalist felt piano note (realistic acoustic overtones + soft felt hammer thud)."""
    ns = int(round(dur_s * SR))
    t = np.arange(ns, dtype=np.float32) / SR
    f0 = midi_to_hz(midi) * (2.0 ** (float(rng.uniform(-1.8, 1.8)) / 1200.0))
    ph1 = np.float32(2.0 * np.pi * f0) * t
    ph2 = np.float32(2.0 * np.pi * (f0 * 1.00042)) * t + np.float32(0.32)

    voice = np.zeros(ns, dtype=np.float32)
    harm_weights = (1.0, 0.40, 0.17, 0.075, 0.032)
    freq_scale = (f0 / 240.0) ** 0.32
    for k, w in enumerate(harm_weights, start=1):
        inh = k * np.sqrt(1.0 + 0.00024 * k * k)
        if f0 * inh > SR * 0.36:
            continue
        decay = np.float32((0.62 + 0.48 * k) * freq_scale)
        ek = np.exp(-t * decay).astype(np.float32)
        voice += np.float32(w * 0.62) * np.sin(ph1 * np.float32(inh)) * ek
        if k <= 3:
            voice += np.float32(w * 0.38) * np.sin(ph2 * np.float32(inh)) * ek

    # Soft felt hammer thud
    hl = min(ns, int(0.06 * SR))
    sos_h = signal.butter(2, [140.0, 680.0], btype="band", fs=SR, output="sos")
    ham = signal.sosfilt(sos_h, rng.standard_normal(hl).astype(np.float32)).astype(np.float32)
    ham /= (float(np.std(ham)) + 1e-9)
    voice[:hl] += ham * np.exp(-t[:hl] * np.float32(55.0)).astype(np.float32) * np.float32(0.075)

    att = smoothstep(t / np.float32(0.012))
    rel = smoothstep((np.float32(dur_s) - t) / np.float32(min(0.42, dur_s * 0.28)))
    return (voice * att * rel).astype(np.float32)


def make_muted_pizz(midi: int, dur_s: float, rng: np.random.Generator) -> np.ndarray:
    """Restrained dark cello/analog pizzicato pulse (warm woody low-mid, zero toy synth buzz)."""
    ns = int(round(dur_s * SR))
    t = np.arange(ns, dtype=np.float32) / SR
    f0 = midi_to_hz(midi) * (2.0 ** (float(rng.uniform(-2.0, 2.0)) / 1200.0))
    f_inst = f0 * (np.float32(1.0) + np.float32(0.010) * np.exp(-t * np.float32(42.0)))
    ph = np.cumsum(f_inst) * np.float32(2.0 * np.pi / SR)
    sig = (
        np.float32(0.75) * np.sin(ph) * np.exp(-t * np.float32(6.5))
        + np.float32(0.32) * np.sin(ph * np.float32(2.0) + np.float32(0.4)) * np.exp(-t * np.float32(11.0))
        + np.float32(0.11) * np.sin(ph * np.float32(3.0)) * np.exp(-t * np.float32(16.0))
    )
    att = smoothstep(t / np.float32(0.004))
    rel = smoothstep((np.float32(dur_s) - t) / np.float32(0.035))
    return (sig * att * rel).astype(np.float32)


def render_pad_chord(bus: np.ndarray, t0: float, dur_s: float, midi_notes, gain: float,
                     intensity: float, rng: np.random.Generator):
    """
    Lush, deep, smooth atmospheric analog pad chord with wide stereo imaging.
    Built cleanly from warm detuned low-order harmonics (no fizzy buzz), breathing gently.
    """
    i0 = int(round(t0 * SR))
    ns = int(round(dur_s * SR))
    if i0 >= bus.shape[0] or ns < 256:
        return
    ns = min(ns, bus.shape[0] - i0)
    t = np.arange(ns, dtype=np.float32) / SR

    att = smoothstep(t / np.float32(min(1.15, dur_s * 0.28)))
    rel = smoothstep((np.float32(dur_s) - t) / np.float32(min(1.25, dur_s * 0.30)))
    breath = np.float32(0.86) + np.float32(0.14) * np.sin(np.pi * np.clip(t / np.float32(dur_s), 0.0, 1.0))
    env = att * rel * breath

    ch_l = np.zeros(ns, dtype=np.float32)
    ch_r = np.zeros(ns, dtype=np.float32)
    detunes = (-6.5, -2.0, 2.2, 6.8)
    pans = (-0.58, -0.18, 0.18, 0.58)
    norm = np.float32(1.0 / np.sqrt(len(midi_notes) * len(detunes)))

    for m_idx, m in enumerate(midi_notes):
        f_base = midi_to_hz(m)
        # Weight lower notes slightly warmer, higher shimmer slightly airier
        note_w = np.float32(1.0 if m_idx < 2 else (0.72 if m_idx == 2 else 0.48))
        for dc, vp in zip(detunes, pans):
            f = f_base * (2.0 ** (dc / 1200.0))
            ph0 = float(rng.uniform(0, 2 * np.pi))
            # Ultra-gentle organic chorus movement (clean, NOT tape wow!)
            lfo = np.float32(0.0009) * np.sin(2.0 * np.pi * np.float32(0.28 + 0.07 * m_idx) * t + np.float32(ph0))
            ph = np.cumsum(np.float32(f) * (np.float32(1.0) + lfo)) * np.float32(2.0 * np.pi / SR) + np.float32(ph0)
            sig = (
                np.float32(0.70) * np.sin(ph)
                + np.float32(0.24 * (0.7 + 0.5 * intensity)) * np.sin(ph * np.float32(2.0) + np.float32(0.5))
                + np.float32(0.09 * intensity) * np.sin(ph * np.float32(3.0))
            ) * note_w
            ang = (vp + 1.0) * 0.25 * np.pi
            ch_l += sig * np.float32(np.cos(ang))
            ch_r += sig * np.float32(np.sin(ang))

    scale = env * norm * np.float32(gain)
    bus[i0:i0 + ns, 0] += ch_l * scale
    bus[i0:i0 + ns, 1] += ch_r * scale


def render_bowed_cello_swell(bus: np.ndarray, t0: float, dur_s: float, midi: int,
                             gain: float, pan: float, rng: np.random.Generator):
    """Deep, expressive bowed cello line for Hook escalation and Part 3 gravity."""
    i0 = int(round(t0 * SR))
    ns = int(round(dur_s * SR))
    if i0 >= bus.shape[0] or ns < 256:
        return
    ns = min(ns, bus.shape[0] - i0)
    t = np.arange(ns, dtype=np.float32) / SR

    att = smoothstep(t / np.float32(min(1.2, dur_s * 0.30)))
    rel = smoothstep((np.float32(dur_s) - t) / np.float32(min(1.3, dur_s * 0.32)))
    bow = np.float32(0.82) + np.float32(0.18) * np.sin(np.pi * np.clip(t / np.float32(dur_s), 0.0, 1.0))
    env = att * rel * bow

    f_base = midi_to_hz(midi)
    vib_depth = smoothstep((t - np.float32(0.5)) / np.float32(0.8)) * np.float32(5.5 / 1200.0 * np.log(2.0))
    v_l = np.zeros(ns, dtype=np.float32)
    v_r = np.zeros(ns, dtype=np.float32)

    for dc, dp in ((-4.8, -0.18), (0.0, 0.0), (5.0, 0.18)):
        f = f_base * (2.0 ** (dc / 1200.0))
        vf = 4.4 * float(rng.uniform(0.95, 1.05))
        vp = float(rng.uniform(0, 2 * np.pi))
        inst_f = np.float32(f) * (np.float32(1.0) + vib_depth * np.sin(2.0 * np.pi * np.float32(vf) * t + np.float32(vp)))
        ph = np.cumsum(inst_f) * np.float32(2.0 * np.pi / SR) + np.float32(rng.uniform(0, 6.28))
        sig = np.zeros(ns, dtype=np.float32)
        for k in range(1, 7):
            w = (1.0 / (k ** 1.32)) * (1.0 if k % 2 == 1 else -0.78)
            sig += np.float32(w) * np.sin(ph * np.float32(k))
        ang = (np.clip(pan + dp, -0.8, 0.8) + 1.0) * 0.25 * np.pi
        v_l += sig * np.float32(np.cos(ang) / 1.732)
        v_r += sig * np.float32(np.sin(ang) / 1.732)

    scale = env * np.float32(gain)
    bus[i0:i0 + ns, 0] += v_l * scale
    bus[i0:i0 + ns, 1] += v_r * scale


# ═══════════════════════════════════════════════════════════════════════════
#  SCORE COMPOSITION & MASTERING
# ═══════════════════════════════════════════════════════════════════════════

def main():
    assert os.path.exists(VOICE_WAV), f"Missing voice track: {VOICE_WAV}"
    man = json.load(open(MANIFEST_JSON, encoding="utf-8"))
    sen = json.load(open(SENTENCES_JSON, encoding="utf-8"))
    sen = sen if isinstance(sen, list) else sen["sentences"]

    fps = float(man["fps"])
    dur_s = probe_duration(VOICE_WAV)
    n_total = int(round(dur_s * SR))
    print(f"Voice duration: {dur_s:.3f}s ({n_total} samples @ {SR}Hz) | Tempo: {BPM:.0f} BPM", flush=True)

    # 7 Major Plot-Twist Hard Silence Dips (sentence_id, dip_dur_s, label)
    # Verified directly against sentences_ep01.json breath gaps (all within 0.56-0.68 s)
    dip_specs = [
        (5,  0.65, "They never had to crack a single password"),
        (9,  0.62, "And here is the sharpest irony"),
        (24, 0.60, "But that convenience hides a massive physical trade-off"),
        (41, 0.65, "Instead, readable plaintext started scrolling"),
        (54, 0.68, "Pause for a moment and compare"),
        (69, 0.58, "They forgot one simple law of technology"),
        (81, 0.56, "All it takes is an $800 dish"),
    ]
    dips = []
    for sid, dip_dur, label in dip_specs:
        w0_s = sen[sid]["words"][0]["f"] / fps
        dips.append((w0_s, dip_dur, sid, label))
        print(f"  Dip s{sid:2d} @ {w0_s:6.2f}s (silent {w0_s - dip_dur:6.2f}..{w0_s:6.2f}s, {dip_dur:.2f}s): {label}", flush=True)

    dip_times = {d[0]: d[1] for d in dips}
    chapter_starts = [p["from"] / fps for p in man["parts"]]
    part_bounds = [(p["id"], p["from"] / fps, p["to"] / fps) for p in man["parts"]]

    def part_at(t_s: float) -> str:
        for pid, a, b in part_bounds:
            if a <= t_s < b:
                return pid
        return "part4"

    # Build contiguous musical segments split cleanly at chapter starts & twist re-entries
    cuts = sorted(set([0.0] + chapter_starts + [d[0] for d in dips]))

    rng = np.random.default_rng(1002025)
    buf_len = n_total + SR * 4
    sub_bus = np.zeros((buf_len, 2), dtype=np.float32)
    pad_bus = np.zeros((buf_len, 2), dtype=np.float32)
    piano_bus = np.zeros((buf_len, 2), dtype=np.float32)
    pulse_bus = np.zeros((buf_len, 2), dtype=np.float32)

    # Minimalist D-minor progressions: (sub_root_midi, pad_chord_tuple, piano_tones_tuple)
    # Prog A: Analytical / cool modern D minor (Hook intro, Part 1, Part 2, Part 4)
    prog_analytical = [
        (38, (50, 57, 62, 64), (62, 69, 65, 64)),  # Dm(add9)
        (34, (46, 53, 57, 62), (62, 65, 69, 62)),  # Bbmaj7
        (31, (43, 50, 53, 58), (67, 65, 62, 58)),  # Gm7
        (33, (45, 52, 55, 62), (64, 62, 57, 60)),  # Asus4/7
        (38, (50, 57, 60, 64), (62, 64, 65, 69)),  # Dm9
        (40, (48, 55, 62, 64), (67, 64, 62, 60)),  # C(add9)/E
        (34, (46, 53, 57, 60), (65, 62, 60, 57)),  # Bbmaj9
        (33, (45, 52, 57, 62), (64, 62, 61, 57)),  # A(sus4 -> A)
    ]
    # Prog B: High-tension forensic D-pedal (Hook climax & Part 3 "What Fell Out of the Sky")
    prog_tension = [
        (38, (50, 57, 62, 65), (62, 65, 69, 64)),  # Dm
        (38, (46, 53, 57, 62), (65, 64, 62, 58)),  # Bbmaj7/D
        (38, (43, 50, 55, 58), (67, 65, 62, 60)),  # Gm/D
        (33, (45, 52, 57, 64), (64, 61, 57, 62)),  # A(add9)
        (38, (50, 57, 62, 64), (74, 69, 65, 64)),  # Dm(add9)
        (34, (46, 53, 58, 62), (70, 69, 65, 62)),  # Bb
        (36, (48, 55, 60, 62), (67, 65, 64, 60)),  # Csus2
        (33, (45, 52, 57, 61), (64, 62, 61, 57)),  # A
    ]

    kick_sample = make_muffled_kick()
    sub_cache = {}

    def get_sub(m: int, d: float, w: float):
        key = (m, round(d, 3), round(w, 2))
        if key not in sub_cache:
            sub_cache[key] = make_sub_pulse_note(m, d, w)
        return sub_cache[key]

    # Segment-by-segment score rendering
    macro_env_pts = []
    for seg_idx, (seg_a, seg_b) in enumerate(zip(cuts, cuts[1:] + [dur_s])):
        next_is_dip = seg_b in dip_times
        dip_d = dip_times.get(seg_b, 0.0)
        # Stop musical phrases right before the silence dip fade-out
        seg_end = (seg_b - dip_d) if next_is_dip else seg_b
        if seg_end <= seg_a + 0.1:
            continue

        pid = part_at(seg_a + 0.5)
        n_bars = int(np.ceil((seg_end - seg_a) / BAR_S))

        # Section emotional baseline (Hook & Part 3 carry highest tension; Part 1 & 4 more analytical/reflective)
        if pid == "hook":
            base_i = 0.56 if seg_a < 47.0 else (0.82 if seg_a < 86.0 else 0.72)
        elif pid == "part1":
            base_i = 0.44 if seg_a < 203.0 else 0.64
        elif pid == "part2":
            base_i = 0.54 if seg_a < 344.0 else 0.80
        elif pid == "part3":
            base_i = 0.86 if seg_a < 453.0 else 0.72
        else:  # part4
            base_i = 0.50 if seg_a < 566.0 else (0.64 if seg_a < 650.0 else 0.46)

        use_tension = (pid == "part3") or (pid == "hook" and seg_a >= 47.0)
        prog = prog_tension if use_tension else prog_analytical

        # Deep sub-anchor downbeat on twist re-entries & chapter transitions
        if seg_a in dip_times or seg_a in chapter_starts:
            root_first = prog[0][0]
            anchor_gain = 0.58 if seg_a in dip_times else 0.42
            add_stereo(sub_bus, seg_a, make_sub_anchor_drop(root_first, 1.7), gain=anchor_gain, pan=0.0)

        macro_env_pts.append((seg_a, 0.85))

        for b in range(n_bars):
            t_bar = seg_a + b * BAR_S
            if t_bar >= seg_end - 0.05:
                break
            rem_s = seg_end - t_bar
            frac = b / max(1, n_bars)

            # Gradual narrative escalation within each segment + pre-twist tension swell
            inten = base_i + 0.18 * frac
            if next_is_dip and rem_s < BAR_S * 3.0:
                inten = min(1.0, inten + 0.16 * (1.0 - rem_s / (BAR_S * 3.0)))
            if seg_b == dur_s and rem_s < 14.0:
                # Thoughtful winding-down finale (except brief punchline anchor at 655.63s)
                inten = max(0.32, inten * (0.45 + 0.55 * (rem_s / 14.0)))
            inten = float(np.clip(inten, 0.28, 1.0))

            macro_env_pts.append((t_bar + BAR_S * 0.5, 0.72 + 0.28 * inten))

            chord_idx = (b // 2) % len(prog)
            root_m, pad_notes, piano_notes = prog[chord_idx]

            # 1) Atmospheric Warm Pad (re-triggered cleanly every 2 bars, with subtle overlap)
            if b % 2 == 0:
                pad_dur = min(BAR_S * 2.35, rem_s + 0.25)
                if pad_dur > 0.6:
                    render_pad_chord(pad_bus, t_bar, pad_dur, pad_notes, gain=0.145 * (0.75 + 0.25 * inten), intensity=inten, rng=rng)

            # 2) Bowed Cello Tension Line (Hook post-twist & Part 3 gravity)
            if use_tension and b % 4 == 0 and rem_s > 2.2:
                cello_m = root_m + 12  # D3 / Bb2 / C3 / A2
                render_bowed_cello_swell(
                    pad_bus, t_bar + 0.15, min(BAR_S * 3.8, rem_s), cello_m,
                    gain=0.095 * inten, pan=-0.22 if (b // 4) % 2 == 0 else 0.22, rng=rng,
                )
                if inten > 0.78 and rem_s > 3.5:
                    # High melancholic tension fifth/minor-3rd counter-voice
                    hi_m = piano_notes[1]
                    render_bowed_cello_swell(
                        pad_bus, t_bar + BAR_S * 1.2, min(BAR_S * 2.5, rem_s - BAR_S * 1.2), hi_m,
                        gain=0.055 * inten, pan=0.28 if (b // 4) % 2 == 0 else -0.28, rng=rng,
                    )

            # 3) Deep Sub-Bass Analytical Pulse (8th-note / dotted-8th groove @ 100 BPM)
            # Patterns feel cool, investigative, forward-moving — never cheesy techno
            sub_steps = (0, 3, 6) if inten < 0.62 else (0, 2, 3, 5, 6)
            for s8 in range(8):
                t_st = t_bar + s8 * EIGHTH_S
                if t_st >= seg_end - 0.04:
                    break
                if s8 in sub_steps:
                    # Drop down an octave to D1 (36.7 Hz) on strong downbeats for cinematic sub weight
                    m_sub = root_m if root_m >= 33 else root_m
                    dur_n = min(EIGHTH_S * (1.75 if s8 == 0 else 0.92), seg_end - t_st)
                    vel = 0.50 if s8 == 0 else (0.34 if s8 in (3, 6) else 0.24)
                    add_stereo(sub_bus, t_st, get_sub(m_sub, dur_n, 0.20 + 0.35 * inten), gain=vel * (0.78 + 0.25 * inten), pan=0.0)

            # 4) Muffled Velvet Kick Pulse + Precision Telemetry Micro-Ticks
            kick_steps = (0,) if inten < 0.52 else ((0, 5) if inten < 0.78 else (0, 3, 5))
            for s8 in kick_steps:
                t_k = t_bar + s8 * EIGHTH_S
                if t_k < seg_end - 0.05:
                    kg = (0.36 if s8 == 0 else 0.24) * (0.65 + 0.35 * inten)
                    add_stereo(pulse_bus, t_k, kick_sample, gain=kg, pan=0.0)

            # Subtle precision micro-ticks (only when investigative momentum is active)
            if inten >= 0.48:
                for s16 in range(16):
                    t_tk = t_bar + s16 * SIXTEENTH_S
                    if t_tk >= seg_end - 0.03:
                        break
                    if s16 in (2, 6, 10, 14) or (inten > 0.74 and s16 in (4, 12, 15)):
                        acc = s16 in (6, 14)
                        tk = make_precision_tick(rng, accent=acc)
                        tg = (0.048 if acc else 0.026) * (0.6 + 0.5 * inten)
                        add_stereo(pulse_bus, t_tk, tk, gain=tg, pan=-0.26 if s16 % 4 == 2 else 0.26)

            # Restrained muted cello pizzicato pulse (Part 2 rooftop sweep & Part 3 escalation)
            if pid in ("part2", "part3") or (pid == "hook" and seg_a >= 47.0):
                pizz_steps = (0, 3, 6) if pid == "part2" else (0, 2, 4, 6)
                for s8 in pizz_steps:
                    t_pz = t_bar + s8 * EIGHTH_S
                    if t_pz >= seg_end - 0.05:
                        break
                    m_pz = root_m + 12 + (7 if s8 == 6 else (3 if s8 == 3 and not use_tension else 0))
                    pz = make_muted_pizz(m_pz, min(0.32, seg_end - t_pz), rng)
                    pg = (0.11 if s8 == 0 else 0.075) * inten
                    add_stereo(pulse_bus, t_pz, pz, gain=pg, pan=-0.20 if s8 % 2 == 0 else 0.20)

            # 5) Minimalist Muted Felt Piano Motif (sparse, intelligent, never busy)
            # Plays 2-3 sparse notes per 2-bar chord phrase so voice always breathes
            if b % 2 == 0:
                motif_offsets = (
                    (0.0, 0, 0.78, -0.16),
                    (BEAT_S * 2.5, 1, 0.62, 0.14),
                    (BAR_S + BEAT_S * 1.0, 2, 0.66, -0.10),
                    (BAR_S + BEAT_S * 3.0, 3, 0.52, 0.18),
                )
                for dt, n_idx, vel, pan in motif_offsets:
                    t_pn = t_bar + dt
                    if t_pn >= seg_end - 0.12:
                        break
                    # Keep Part 1 & Part 4 calm and clear; raise octave sparingly on Part 3 / climax
                    m_pn = piano_notes[n_idx % len(piano_notes)]
                    if pid == "part3" and n_idx == 1 and (b // 2) % 2 == 1:
                        m_pn += 12
                    d_pn = min(2.6, seg_end - t_pn + 0.08)
                    pn = make_felt_piano_note(m_pn, d_pn, rng)
                    add_stereo(piano_bus, t_pn, pn, gain=0.145 * vel * (0.82 + 0.18 * inten), pan=pan)

    print(f"  Synthesized stems in {time.time() - T0:.1f}s; applying clean bus EQ & hall reverb...", flush=True)

    # ── Bus-level Clean Spectral Separation (CRITICAL for deep male voice clarity) ──
    # 1. Sub bus: strictly clean below 185 Hz, highpass 30 Hz
    sos_sub_hp = signal.butter(2, 30.0, btype="high", fs=SR, output="sos")
    sos_sub_lp = signal.butter(2, 185.0, btype="low", fs=SR, output="sos")
    for ch in range(2):
        sub_bus[:, ch] = signal.sosfilt(sos_sub_lp, signal.sosfilt(sos_sub_hp, sub_bus[:, ch])).astype(np.float32)

    # 2. Pad bus: smooth warm bed + explicit 300 Hz - 2.5 kHz mid-pocket carve so voice floats above
    # Carve using parallel dry - attenuated mid-band (-6.5 dB across 320..2400 Hz)
    sos_pad_mid = signal.butter(2, [320.0, 2400.0], btype="band", fs=SR, output="sos")
    sos_pad_lp = signal.butter(2, 4200.0, btype="low", fs=SR, output="sos")
    sos_pad_hp = signal.butter(2, 75.0, btype="high", fs=SR, output="sos")
    for ch in range(2):
        p = signal.sosfilt(sos_pad_lp, signal.sosfilt(sos_pad_hp, pad_bus[:, ch])).astype(np.float32)
        p_mid = signal.sosfilt(sos_pad_mid, p).astype(np.float32)
        pad_bus[:, ch] = (p - np.float32(0.55) * p_mid).astype(np.float32)

    # 3. Piano bus: warm felt rolloff (110..2600 Hz, gentle)
    sos_pn_hp = signal.butter(2, 110.0, btype="high", fs=SR, output="sos")
    sos_pn_lp = signal.butter(2, 2600.0, btype="low", fs=SR, output="sos")
    for ch in range(2):
        piano_bus[:, ch] = signal.sosfilt(sos_pn_lp, signal.sosfilt(sos_pn_hp, piano_bus[:, ch])).astype(np.float32)

    # 4. Pulse bus: warm tight percussion & pizzicato (36..3600 Hz)
    sos_pl_hp = signal.butter(2, 36.0, btype="high", fs=SR, output="sos")
    sos_pl_lp = signal.butter(2, 3600.0, btype="low", fs=SR, output="sos")
    for ch in range(2):
        pulse_bus[:, ch] = signal.sosfilt(sos_pl_lp, signal.sosfilt(sos_pl_hp, pulse_bus[:, ch])).astype(np.float32)

    # 5. Clean Studio Hall Convolution Reverb on Piano + Pad + small send of Pulse (Sub stays 100% dry)
    ir = make_studio_hall_ir(SR, rt60_s=2.8, damp_hz=2300.0, hpf_hz=125.0, predelay_ms=22.0, seed=2025)
    rev_send = (pad_bus * np.float32(0.58) + piano_bus * np.float32(0.85) + pulse_bus * np.float32(0.14))
    rev_wet = convolve_stereo(rev_send, ir)
    del rev_send
    gc.collect()

    # Combine buses cleanly into stereo mix (truncated to exact voice length)
    mix = (
        sub_bus[:n_total] * np.float32(0.95)
        + pad_bus[:n_total] * np.float32(0.85)
        + piano_bus[:n_total] * np.float32(0.80)
        + pulse_bus[:n_total] * np.float32(0.85)
        + rev_wet[:n_total] * np.float32(0.50)
    )
    del sub_bus, pad_bus, piano_bus, pulse_bus, rev_wet
    gc.collect()

    # Soft transparent analog warmth saturation (preserves dynamics)
    mix = np.tanh(mix * np.float32(0.95)).astype(np.float32)

    # ── Macro Dynamics + 7 Hard Silence Dips (APPLIED POST-REVERB = TRUE DEAD SILENCE) ──
    t = np.arange(n_total, dtype=np.float32) / SR
    env = np.clip(t / np.float32(0.06), 0.0, 1.0) * (np.clip((np.float32(dur_s) - t) / np.float32(3.2), 0.0, 1.0) ** np.float32(1.4))

    # Smooth macro arc
    if macro_env_pts:
        xs, ys = zip(*sorted(macro_env_pts))
        env *= np.interp(t, np.array(xs, dtype=np.float32), np.array(ys, dtype=np.float32)).astype(np.float32)

    # Apply the 7 Hard Silence Dips: 40 ms crisp cosine fade-out -> true 0.0 silence -> crisp 12 ms re-entry
    for w0_s, dip_dur, _sid, _lbl in dips:
        t_sil_start = w0_s - dip_dur
        t_fade_start = t_sil_start - FADE_OUT_DIP_S
        t_reentry_start = w0_s - FADE_IN_DIP_S

        # Build dip multiplier in [0, 1]
        i_fs = max(0, int(round(t_fade_start * SR)))
        i_ss = max(0, int(round(t_sil_start * SR)))
        i_rs = max(0, int(round(t_reentry_start * SR)))
        i_re = min(n_total, int(round(w0_s * SR)))

        if i_ss > i_fs:
            u_out = np.linspace(0.0, 1.0, i_ss - i_fs, dtype=np.float32)
            env[i_fs:i_ss] *= np.float32(0.5) * (np.float32(1.0) + np.cos(np.pi * u_out))
        if i_rs > i_ss:
            env[i_ss:i_rs] = np.float32(0.0)
        if i_re > i_rs:
            u_in = np.linspace(0.0, 1.0, i_re - i_rs, dtype=np.float32)
            env[i_rs:i_re] *= np.float32(0.5) * (np.float32(1.0) - np.cos(np.pi * u_in))

    mix *= env[:, None]
    assert np.all(np.isfinite(mix)), "Non-finite samples in BGM mix!"

    # Normalize safely before writing temp WAV
    pk = float(np.max(np.abs(mix))) + 1e-9
    mix *= np.float32(0.72 / pk)

    fd_raw, tmp_raw = tempfile.mkstemp(suffix=".wav")
    fd_pm, tmp_pm = tempfile.mkstemp(suffix=".wav")
    os.close(fd_raw)
    os.close(fd_pm)
    tmp_mp3 = OUT_MP3 + ".tmp.mp3"

    try:
        with wave.open(tmp_raw, "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            chunk = SR * 12
            for s0 in range(0, n_total, chunk):
                blk = np.clip(mix[s0:s0 + chunk] * np.float32(32767.0), -32768, 32767).astype(np.int16)
                wf.writeframes(blk.tobytes())
        del mix
        gc.collect()

        # Master polish EQ (wide mid-pocket carve 300Hz-2.5kHz for deep male voice + clean glue compression)
        master_af = (
            "highpass=f=30:poles=2,"
            "lowpass=f=12000:poles=2,"
            "equalizer=f=680:width_type=o:width=1.45:g=-2.5,"
            "equalizer=f=1850:width_type=o:width=1.35:g=-3.5,"
            "acompressor=threshold=-20dB:ratio=2.0:attack=25:release=180:makeup=1"
        )
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error", "-i", tmp_raw,
                "-af", master_af, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s24le",
                tmp_pm,
            ],
            check=True,
        )

        # Iterative LUFS & True-Peak mastering: -20.5 LUFS (±0.15 LU), true peak <= -2.0 dBTP
        lufs0, _, _, _ = measure_lufs_and_peaks(tmp_pm)
        gain_db = (TARGET_LUFS - lufs0) if lufs0 is not None else 0.0
        limit_lin = 10.0 ** (-2.45 / 20.0)  # ceiling -2.45 dB guarantees MP3 true peak <= -2.0 dBTP

        for _attempt in range(6):
            subprocess.run(
                [
                    "ffmpeg", "-y", "-v", "error", "-i", tmp_pm,
                    "-af", f"volume={gain_db:.2f}dB,alimiter=limit={limit_lin:.4f}:level=false:attack=4:release=70",
                    "-ar", str(SR), "-ac", "2", "-b:a", "192k",
                    tmp_mp3,
                ],
                check=True,
            )
            lufs_c, lra_c, tp_c, mv_c = measure_lufs_and_peaks(tmp_mp3)
            lufs_ok = lufs_c is not None and abs(lufs_c - TARGET_LUFS) <= 0.15
            peak_ok = (tp_c is None or tp_c <= MAX_TP_DB) and (mv_c is None or mv_c <= MAX_TP_DB)
            if lufs_ok and peak_ok:
                break
            if lufs_c is not None and not lufs_ok:
                gain_db += (TARGET_LUFS - lufs_c)
            if tp_c is not None and tp_c > MAX_TP_DB:
                limit_lin *= 10.0 ** ((MAX_TP_DB - tp_c - 0.35) / 20.0)

        os.replace(tmp_mp3, OUT_MP3)
    finally:
        for p in (tmp_raw, tmp_pm, tmp_mp3):
            if os.path.exists(p):
                os.remove(p)

    # Post-encode verification of loudness, peak, duration, and all 7 hard silence dips
    out_dur = probe_duration(OUT_MP3)
    lufs_f, lra_f, tp_f, mv_f = measure_lufs_and_peaks(OUT_MP3)
    print(
        f"\nOK {OUT_MP3} | dur={out_dur:.3f}s | LUFS={lufs_f:.2f} | LRA={lra_f:.1f} LU | "
        f"TruePeak={tp_f:.2f} dBTP | MaxVol={mv_f:.2f} dB | elapsed={time.time() - T0:.1f}s",
        flush=True,
    )
    assert abs(lufs_f - TARGET_LUFS) <= 0.2, f"LUFS out of spec: {lufs_f}"
    assert tp_f <= MAX_TP_DB, f"True peak > {MAX_TP_DB} dBTP: {tp_f}"

    # Verify silence floor inside every single Hard Silence Dip directly from decoded MP3
    dec = np.frombuffer(
        subprocess.check_output(["ffmpeg", "-v", "error", "-i", OUT_MP3, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"]),
        dtype=np.float32,
    )
    print("\nHard Silence Dip Verification (decoded MP3):", flush=True)
    for w0_s, dip_dur, sid, lbl in dips:
        a_i = int((w0_s - dip_dur + 0.04) * SR)
        b_i = int((w0_s - 0.03) * SR)
        seg_rms_db = 20.0 * np.log10(float(np.sqrt(np.mean(dec[a_i:b_i] ** 2))) + 1e-12)
        print(f"  s{sid:2d} [{w0_s - dip_dur:6.2f}s .. {w0_s:6.2f}s] ({dip_dur:.2f}s) -> {seg_rms_db:6.1f} dBFS | {lbl}", flush=True)
        assert seg_rms_db < -60.0, f"Silence dip too loud at s{sid}: {seg_rms_db:.1f} dBFS"


if __name__ == "__main__":
    main()
