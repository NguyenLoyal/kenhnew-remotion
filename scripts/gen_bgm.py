#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generate the 4-tier original copyright-free Cold War Documentary & Medical Tragedy BGM kit
for Institute19Rostik (Object 19-017 · Kurgan / Siberia) into public/Rostik/bgm/:

  1. bgm_r1_coldwar_doc.mp3           (90.0s — Tài liệu y khoa Chiến tranh Lạnh 1950)
     Minimalist muted Soviet upright piano + deep bowed cello/contrabass ensemble in C minor
     (warm acoustic body formants, 16mm archive film warmth, cold austere hall reverb).
  2. bgm_r2_clinical_growth.mp3       (90.0s — Nhịp cơ khí cô lập, 4 mốc giờ & 3 bình)
     Relentless 60 BPM clinical wall-clock / escapement pulse, sparse cello pizzicato,
     cold bowed viola pedal, subtle metallic Ilizarov ring resonance & sterile ward air.
  3. bgm_r3_field_tests.mp3           (90.0s — Căng thẳng quân sự/tình báo & 5 bài thử nghiệm)
     Cold War espionage/military thriller score: 84 BPM taut staccato cello/bass ostinato,
     muffled tactical timpani/snare march pulse, muted French-horn/trombone minor swells, cold steppe draft.
  4. bgm_r4_bureaucracy_tragedy.mp3   (96.0s — Cao trào ca 0h -> bi kịch quan liêu & hành lang kết)
     Opens with 00:00 midnight shift tension (heavy pulsing low strings, dark piano/horn impacts)
     then subsides into a devastating minimalist piano & solo cello elegy over cold corridor air.

100% original procedural DSP synthesis (NumPy + SciPy + FFmpeg) — distinct from K.O.N.T.U.R.
Master spec: 48 kHz stereo MP3 (192 kbps), -18.0 LUFS (±0.20 LU), true peak <= -1.5 dBTP,
0 clipping, seamless equal-power loop crossfade (6.0s).
"""
import gc
import os
import re
import subprocess
import tempfile
import wave
import numpy as np
from scipy import signal

OUT_DIR = os.path.join("public", "Rostik", "bgm")
SR = 48000
TARGET_LUFS = -18.0
MAX_PEAK_DB = -1.5


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def smoothstep(x: np.ndarray) -> np.ndarray:
    c = np.clip(x, 0.0, 1.0).astype(np.float32)
    return c * c * (np.float32(3.0) - np.float32(2.0) * c)


def probe_audio(path: str):
    out = subprocess.run(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration:stream=sample_rate,channels",
            "-of", "default=noprint_wrappers=1",
            path,
        ],
        stdout=subprocess.PIPE, check=True, text=True,
    ).stdout
    dur = float(re.search(r"duration=([\d.]+)", out).group(1))
    sr = int(re.search(r"sample_rate=(\d+)", out).group(1))
    ch = int(re.search(r"channels=(\d+)", out).group(1))
    return dur, sr, ch


def measure_lufs_and_peaks(path: str):
    """Return (integrated_lufs, true_peak_dbtp, max_volume_db)."""
    p = subprocess.run(
        [
            "ffmpeg", "-nostats", "-i", path,
            "-filter_complex", "ebur128=peak=true:framelog=quiet,volumedetect",
            "-f", "null", "-",
        ],
        capture_output=True, text=True,
    )
    stderr = p.stderr
    m_i = re.findall(r"I:\s+(-?\d+\.\d+)\s+LUFS", stderr)
    m_tp = re.findall(r"Peak:\s+(-?\d+\.\d+)\s+dBFS", stderr)
    m_mv = re.findall(r"max_volume:\s+(-?\d+\.\d+)\s+dB", stderr)
    lufs = float(m_i[-1]) if m_i else None
    tp = float(m_tp[-1]) if m_tp else None
    mv = float(m_mv[-1]) if m_mv else None
    return lufs, tp, mv


# ═══════════════════════════════════════════════════════════════════════════
#  CHAMBER & ARCHIVAL DOCUMENTARY DSP INSTRUMENTS
# ═══════════════════════════════════════════════════════════════════════════

def make_chamber_ir(sr: int, rt60_s: float = 3.2, damp_hz: float = 2400.0,
                    hpf_hz: float = 85.0, predelay_ms: float = 22.0, seed: int = 19017) -> np.ndarray:
    """Cold Soviet auditorium / tiled institute room impulse response."""
    rng = np.random.default_rng(seed)
    n = int(rt60_s * sr)
    t = np.arange(n, dtype=np.float32) / sr
    env_lo = np.exp(-6.91 * t / rt60_s).astype(np.float32)
    env_hi = np.exp(-6.91 * t / (rt60_s * 0.42)).astype(np.float32)

    sos_lo = signal.butter(2, [hpf_hz, min(damp_hz, 900.0)], btype="band", fs=sr, output="sos")
    sos_hi = signal.butter(2, [min(damp_hz, 850.0), damp_hz], btype="band", fs=sr, output="sos")
    pd = int(predelay_ms * 0.001 * sr)
    ir = np.zeros((n, 2), dtype=np.float32)

    for ch in range(2):
        noise = rng.standard_normal(n).astype(np.float32)
        tail = (
            signal.sosfilt(sos_lo, noise).astype(np.float32) * env_lo * np.float32(1.25)
            + signal.sosfilt(sos_hi, noise).astype(np.float32) * env_hi * np.float32(0.55)
        )
        tail[:pd] = 0.0
        ramp = int(0.022 * sr)
        if pd + ramp < n:
            tail[pd:pd + ramp] *= np.linspace(0.0, 1.0, ramp, dtype=np.float32)
        er = [0.013, 0.027, 0.044, 0.068, 0.097] if ch == 0 else [0.016, 0.031, 0.052, 0.075, 0.109]
        for idx, et in enumerate(er):
            ei = int(et * sr)
            if ei < n:
                tail[ei] += np.float32((0.32 / (idx + 1.2)) * (1.0 if idx % 2 == 0 else -1.0))
        ir[:, ch] = tail

    l2 = float(np.sqrt(np.mean(np.sum(ir ** 2, axis=0)))) + 1e-9
    ir *= np.float32(1.0 / l2)
    return ir


def convolve_reverb(dry_stereo: np.ndarray, ir: np.ndarray, wet: float = 0.65, dry: float = 0.65) -> np.ndarray:
    n = dry_stereo.shape[0]
    out = np.empty_like(dry_stereo)
    for ch in range(2):
        conv = signal.fftconvolve(dry_stereo[:, ch], ir[:, ch], mode="full")[:n].astype(np.float32)
        out[:, ch] = dry_stereo[:, ch] * np.float32(dry) + conv * np.float32(wet)
    return out


def synth_felt_piano_layer(n_samples: int, sr: int, events, gain: float = 0.22,
                           warmth_hz: float = 2100.0, seed: int = 101) -> np.ndarray:
    """
    Minimalist 1950s muted Soviet upright / felt piano.
    events: list of (time_s, midi, dur_s, vel, pan)
    """
    rng = np.random.default_rng(seed)
    buf = np.zeros((n_samples, 2), dtype=np.float32)
    sos_ham = signal.butter(2, [160.0, 820.0], btype="band", fs=sr, output="sos")

    for t0, midi, dur_s, vel, pan in events:
        i0 = int(round(t0 * sr))
        ns = int(round(dur_s * sr))
        if i0 >= n_samples or ns < 128:
            continue
        ns = min(ns, n_samples - i0)
        t = np.arange(ns, dtype=np.float32) / sr
        f0 = midi_to_hz(midi) * (2.0 ** (float(rng.uniform(-2.2, 2.2)) / 1200.0))

        # Slight string unison beating (2 slightly detuned piano strings)
        drift = 1.0 + np.float32(0.00055) * np.sin(2.0 * np.pi * np.float32(0.42) * t + np.float32(rng.uniform(0, 6.28)))
        ph1 = np.cumsum(drift) * np.float32(2.0 * np.pi * f0 / sr)
        ph2 = np.cumsum(drift) * np.float32(2.0 * np.pi * (f0 * 1.00045) / sr) + np.float32(0.35)

        voice = np.zeros(ns, dtype=np.float32)
        harm_weights = [1.0, 0.44, 0.20, 0.10, 0.048, 0.022]
        freq_scale = (f0 / 220.0) ** 0.34
        for k, w in enumerate(harm_weights, start=1):
            inh = k * np.sqrt(1.0 + 0.00028 * k * k)
            if f0 * inh > sr * 0.40:
                continue
            decay = np.float32((0.55 + 0.46 * k) * freq_scale)
            env_k = np.exp(-t * decay).astype(np.float32)
            voice += np.float32(w * 0.62) * np.sin(ph1 * np.float32(inh)) * env_k
            if k <= 3:
                voice += np.float32(w * 0.38) * np.sin(ph2 * np.float32(inh)) * env_k

        # Soft felt hammer thud
        ham_len = min(ns, int(0.09 * sr))
        ham = signal.sosfilt(sos_ham, rng.standard_normal(ham_len).astype(np.float32)).astype(np.float32)
        ham /= (float(np.std(ham)) + 1e-9)
        ham *= np.exp(-t[:ham_len] * np.float32(48.0)).astype(np.float32) * np.float32(0.09)
        voice[:ham_len] += ham

        att = smoothstep(t / np.float32(0.014))
        rel = smoothstep((np.float32(dur_s) - t) / np.float32(min(0.45, dur_s * 0.28)))
        voice *= att * rel * np.float32(vel * gain)

        ang = (pan + 1.0) * 0.25 * np.pi
        buf[i0:i0 + ns, 0] += voice * np.float32(np.cos(ang))
        buf[i0:i0 + ns, 1] += voice * np.float32(np.sin(ang))

    sos_lp = signal.butter(2, warmth_hz, btype="low", fs=sr, output="sos")
    for ch in range(2):
        buf[:, ch] = signal.sosfilt(sos_lp, buf[:, ch]).astype(np.float32)
    return buf


def synth_bowed_strings_layer(n_samples: int, sr: int, notes, gain: float = 0.16,
                              lpf_hz: float = 1450.0, vibrato_hz: float = 4.6,
                              vibrato_cents: float = 7.5, tremolo_hz: float = 0.0,
                              seed: int = 202) -> np.ndarray:
    """
    Warm melancholic bowed cello / contrabass / viola ensemble.
    notes: list of (start_s, dur_s, midi, vel, pan, attack_s, release_s)
    """
    rng = np.random.default_rng(seed)
    buf = np.zeros((n_samples, 2), dtype=np.float32)
    detunes = (-8.5, -2.8, 3.1, 8.8)

    for start_s, dur_s, midi, vel, pan, att_s, rel_s in notes:
        i0 = int(round(start_s * sr))
        ns = int(round((dur_s + rel_s) * sr))
        if i0 >= n_samples or ns < 128:
            continue
        ns = min(ns, n_samples - i0)
        t = np.arange(ns, dtype=np.float32) / sr

        att = smoothstep(t / np.float32(max(0.05, att_s)))
        rel = np.where(
            t <= dur_s,
            np.float32(1.0),
            smoothstep((np.float32(dur_s + rel_s) - t) / np.float32(max(0.08, rel_s))),
        ).astype(np.float32)
        # Natural bow-pressure swell in mid-note
        bow_swell = (np.float32(0.84) + np.float32(0.16) * np.sin(np.pi * np.clip(t / np.float32(max(0.2, dur_s)), 0.0, 1.0))).astype(np.float32)
        env = att * rel * bow_swell
        if tremolo_hz > 0.5:
            trem = (np.float32(0.76) + np.float32(0.24) * np.sin(2.0 * np.pi * np.float32(tremolo_hz) * t + np.float32(rng.uniform(0, 6.28)))).astype(np.float32)
            env *= trem

        f_base = midi_to_hz(midi)
        voice_l = np.zeros(ns, dtype=np.float32)
        voice_r = np.zeros(ns, dtype=np.float32)
        n_v = len(detunes)
        v_pans = np.linspace(max(-0.85, pan - 0.30), min(0.85, pan + 0.30), n_v)
        # Vibrato blooms gently after attack
        vib_depth = smoothstep((t - np.float32(att_s * 0.4)) / np.float32(0.8)) * np.float32(vibrato_cents / 1200.0 * np.log(2.0))

        for dc, vp in zip(detunes, v_pans):
            f = f_base * (2.0 ** (dc / 1200.0))
            v_ph = float(rng.uniform(0, 2 * np.pi))
            vf = vibrato_hz * float(rng.uniform(0.92, 1.08))
            inst_f = f * (1.0 + vib_depth * np.sin(2.0 * np.pi * np.float32(vf) * t + np.float32(v_ph)))
            ph = np.cumsum(inst_f) * np.float32(2.0 * np.pi / sr) + np.float32(rng.uniform(0, 2 * np.pi))

            # Bowed string saw-like harmonic rolloff with warm body emphasis
            sig = np.zeros(ns, dtype=np.float32)
            max_h = min(9, int((sr * 0.35) / max(30.0, f)))
            for k in range(1, max_h + 1):
                w = (1.0 / (k ** 1.28)) * (1.0 if k % 2 == 1 else -0.82)
                sig += np.float32(w) * np.sin(ph * np.float32(k))

            ang = (vp + 1.0) * 0.25 * np.pi
            voice_l += sig * np.float32(np.cos(ang) / np.sqrt(n_v))
            voice_r += sig * np.float32(np.sin(ang) / np.sqrt(n_v))

        scale = env * np.float32(vel * gain)
        buf[i0:i0 + ns, 0] += voice_l * scale
        buf[i0:i0 + ns, 1] += voice_r * scale

    # Warm cello wood-body shaping + low-pass
    sos_lp = signal.butter(2, lpf_hz, btype="low", fs=sr, output="sos")
    sos_hp = signal.butter(1, 36.0, btype="high", fs=sr, output="sos")
    for ch in range(2):
        x = signal.sosfilt(sos_hp, buf[:, ch]).astype(np.float32)
        buf[:, ch] = signal.sosfilt(sos_lp, x).astype(np.float32)
    return buf


def synth_cello_pizzicato_layer(n_samples: int, sr: int, events, gain: float = 0.16,
                                lpf_hz: float = 1600.0, seed: int = 303) -> np.ndarray:
    """Dry clinical cello/bass pizzicato (short wooden plucked pulse)."""
    rng = np.random.default_rng(seed)
    buf = np.zeros((n_samples, 2), dtype=np.float32)

    for t0, midi, dur_s, vel, pan in events:
        i0 = int(round(t0 * sr))
        ns = int(round(dur_s * sr))
        if i0 >= n_samples or ns < 64:
            continue
        ns = min(ns, n_samples - i0)
        t = np.arange(ns, dtype=np.float32) / sr
        f0 = midi_to_hz(midi) * (2.0 ** (float(rng.uniform(-3.0, 3.0)) / 1200.0))
        # Subtle initial pluck pitch drop
        f_inst = f0 * (1.0 + np.float32(0.012) * np.exp(-t * np.float32(38.0)))
        ph = np.cumsum(f_inst) * np.float32(2.0 * np.pi / sr)

        sig = np.zeros(ns, dtype=np.float32)
        for k, w in enumerate([1.0, 0.52, 0.24, 0.10, 0.04], start=1):
            env_k = np.exp(-t * np.float32(3.8 + 3.4 * k)).astype(np.float32)
            sig += np.float32(w) * np.sin(ph * np.float32(k)) * env_k

        att = smoothstep(t / np.float32(0.005))
        sig *= att * np.float32(vel * gain)
        ang = (pan + 1.0) * 0.25 * np.pi
        buf[i0:i0 + ns, 0] += sig * np.float32(np.cos(ang))
        buf[i0:i0 + ns, 1] += sig * np.float32(np.sin(ang))

    sos_lp = signal.butter(2, lpf_hz, btype="low", fs=sr, output="sos")
    for ch in range(2):
        buf[:, ch] = signal.sosfilt(sos_lp, buf[:, ch]).astype(np.float32)
    return buf


def synth_clinical_clock_and_ratchet(n_samples: int, sr: int, tot_s: float,
                                     bpm: float = 60.0, gain: float = 0.085, seed: int = 404) -> np.ndarray:
    """
    Sterile Soviet wall clock / surgical timer escapement (tick-tock at 60 BPM)
    + subtle periodic steel-ring ratchet click every 4 seconds (Ilizarov turn motif).
    """
    rng = np.random.default_rng(seed)
    buf = np.zeros((n_samples, 2), dtype=np.float32)
    beat_s = 60.0 / bpm
    n_ticks = int(tot_s / (beat_s * 0.5))

    sos_tick = signal.butter(2, [1100.0, 3200.0], btype="band", fs=sr, output="sos")
    sos_tock = signal.butter(2, [780.0, 2200.0], btype="band", fs=sr, output="sos")
    sos_ring = signal.butter(2, [520.0, 1400.0], btype="band", fs=sr, output="sos")

    for idx in range(n_ticks):
        t0 = idx * (beat_s * 0.5)
        i0 = int(round(t0 * sr))
        is_main = (idx % 2 == 0)
        is_bar = (idx % 8 == 0)
        ns = min(int(0.045 * sr), n_samples - i0)
        if ns <= 16:
            continue
        t = np.arange(ns, dtype=np.float32) / sr
        noise = rng.standard_normal(ns).astype(np.float32)
        if is_main:
            clk = signal.sosfilt(sos_tick, noise).astype(np.float32)
            clk *= np.exp(-t * np.float32(135.0)).astype(np.float32)
            body = np.sin(2.0 * np.pi * np.float32(1680.0) * t) * np.exp(-t * np.float32(160.0))
            vel = 1.0 if is_bar else 0.72
            pan = -0.18 if (idx // 2) % 2 == 0 else 0.18
        else:
            clk = signal.sosfilt(sos_tock, noise).astype(np.float32)
            clk *= np.exp(-t * np.float32(160.0)).astype(np.float32)
            body = np.sin(2.0 * np.pi * np.float32(1180.0) * t) * np.exp(-t * np.float32(180.0))
            vel = 0.34
            pan = 0.08 if (idx // 2) % 2 == 0 else -0.08

        clk /= (float(np.std(clk)) + 1e-9)
        sig = (clk * np.float32(0.55) + body.astype(np.float32) * np.float32(0.45)) * np.float32(vel * gain)
        ang = (pan + 1.0) * 0.25 * np.pi
        buf[i0:i0 + ns, 0] += sig * np.float32(np.cos(ang))
        buf[i0:i0 + ns, 1] += sig * np.float32(np.sin(ang))

        # Every 8 seconds (quarter-turn mechanical ratchet + faint steel ring harmonic)
        if idx % 16 == 0:
            r_ns = min(int(0.65 * sr), n_samples - i0)
            tr = np.arange(r_ns, dtype=np.float32) / sr
            ring = (
                0.55 * np.sin(2.0 * np.pi * np.float32(740.0) * tr) * np.exp(-tr * np.float32(6.5))
                + 0.30 * np.sin(2.0 * np.pi * np.float32(1492.0) * tr) * np.exp(-tr * np.float32(11.0))
                + 0.15 * signal.sosfilt(sos_ring, rng.standard_normal(r_ns).astype(np.float32)) * np.exp(-tr * np.float32(28.0))
            ).astype(np.float32) * np.float32(gain * 0.42)
            buf[i0:i0 + r_ns, 0] += ring * np.float32(0.62)
            buf[i0:i0 + r_ns, 1] += ring * np.float32(0.78)

    return buf


def synth_muted_brass_swells(n_samples: int, sr: int, events, gain: float = 0.15,
                             lpf_hz: float = 1150.0, seed: int = 505) -> np.ndarray:
    """
    Cold War documentary / espionage muted French horn & low trombone swells.
    events: list of (start_s, dur_s, midi_tuple, vel, pan)
    """
    rng = np.random.default_rng(seed)
    buf = np.zeros((n_samples, 2), dtype=np.float32)

    for start_s, dur_s, notes, vel, pan in events:
        i0 = int(round(start_s * sr))
        ns = int(round(dur_s * sr))
        if i0 >= n_samples or ns < 128:
            continue
        ns = min(ns, n_samples - i0)
        t = np.arange(ns, dtype=np.float32) / sr
        att = smoothstep(t / np.float32(min(1.6, dur_s * 0.35)))
        rel = smoothstep((np.float32(dur_s) - t) / np.float32(min(1.8, dur_s * 0.38)))
        env = att * rel

        chord = np.zeros(ns, dtype=np.float32)
        for m in notes:
            f0 = midi_to_hz(m)
            for det in (-4.5, 4.5):
                f = f0 * (2.0 ** (det / 1200.0))
                drift = 1.0 + np.float32(0.0012) * np.sin(2.0 * np.pi * np.float32(0.35) * t + np.float32(rng.uniform(0, 6.28)))
                ph = np.cumsum(drift) * np.float32(2.0 * np.pi * f / sr)
                # Warm horn harmonic profile (strong 1, 2, 3, soft 4, 5)
                chord += (
                    np.float32(0.55) * np.sin(ph)
                    + np.float32(0.42) * np.sin(ph * np.float32(2.0) + np.float32(0.4))
                    + np.float32(0.24) * np.sin(ph * np.float32(3.0) + np.float32(0.8))
                    + np.float32(0.11) * np.sin(ph * np.float32(4.0)) * env
                    + np.float32(0.05) * np.sin(ph * np.float32(5.0)) * env
                ) / np.float32(len(notes) * 1.8)

        sig = chord * env * np.float32(vel * gain)
        ang = (pan + 1.0) * 0.25 * np.pi
        buf[i0:i0 + ns, 0] += sig * np.float32(np.cos(ang))
        buf[i0:i0 + ns, 1] += sig * np.float32(np.sin(ang))

    sos_lp = signal.butter(2, lpf_hz, btype="low", fs=sr, output="sos")
    for ch in range(2):
        buf[:, ch] = signal.sosfilt(sos_lp, buf[:, ch]).astype(np.float32)
    return buf


def synth_tactical_percussion(n_samples: int, sr: int, tot_s: float, bpm: float = 84.0,
                              gain: float = 0.13, seed: int = 606) -> np.ndarray:
    """
    Cold War military intelligence thriller rhythm:
    muffled orchestral timpani thumps + tight brushed field-drum pulse (no EDM kick/horror boom).
    """
    rng = np.random.default_rng(seed)
    buf = np.zeros((n_samples, 2), dtype=np.float32)
    step_s = (60.0 / bpm) / 2.0  # 8th note
    n_steps = int(tot_s / step_s)
    sos_brush = signal.butter(2, [450.0, 1800.0], btype="band", fs=sr, output="sos")

    # 8-step military ostinato pattern (4/4)
    timp_pat = {0: (41, 1.00), 3: (41, 0.58), 4: (36, 0.78), 6: (43, 0.64)}  # F2 / C2 / G2
    brush_pat = [0.22, 0.45, 0.65, 0.35, 0.25, 0.50, 0.72, 0.42]

    for st in range(n_steps):
        t0 = st * step_s
        i0 = int(round(t0 * sr))
        m_step = st % 8

        # Muffled timpani hit
        if m_step in timp_pat:
            midi, vel = timp_pat[m_step]
            ns = min(int(0.42 * sr), n_samples - i0)
            if ns > 32:
                t = np.arange(ns, dtype=np.float32) / sr
                f0 = midi_to_hz(midi)
                f_inst = f0 * (1.0 + np.float32(0.08) * np.exp(-t * np.float32(28.0)))
                ph = np.cumsum(f_inst) * np.float32(2.0 * np.pi / sr)
                env = smoothstep(t / np.float32(0.008)) * np.exp(-t * np.float32(7.5)).astype(np.float32)
                hit = (np.sin(ph) * np.float32(0.78) + np.sin(ph * np.float32(1.5)) * np.float32(0.22)) * env * np.float32(vel * gain)
                pan = -0.12 if m_step in (0, 3) else 0.12
                ang = (pan + 1.0) * 0.25 * np.pi
                buf[i0:i0 + ns, 0] += hit * np.float32(np.cos(ang))
                buf[i0:i0 + ns, 1] += hit * np.float32(np.sin(ang))

        # Tight muted military snare/brush pulse
        bvel = brush_pat[m_step]
        b_ns = min(int(0.075 * sr), n_samples - i0)
        if b_ns > 32:
            t = np.arange(b_ns, dtype=np.float32) / sr
            br = signal.sosfilt(sos_brush, rng.standard_normal(b_ns).astype(np.float32)).astype(np.float32)
            br /= (float(np.std(br)) + 1e-9)
            br *= smoothstep(t / np.float32(0.004)) * np.exp(-t * np.float32(42.0)).astype(np.float32) * np.float32(bvel * gain * 0.28)
            pan = 0.22 if (st % 2 == 0) else -0.22
            ang = (pan + 1.0) * 0.25 * np.pi
            buf[i0:i0 + b_ns, 0] += br * np.float32(np.cos(ang))
            buf[i0:i0 + b_ns, 1] += br * np.float32(np.sin(ang))

    return buf


def synth_archival_room_air(n_samples: int, sr: int, lo_hz: float = 70.0, hi_hz: float = 420.0,
                            gain: float = 0.022, hum_hz: float = 0.0, hum_gain: float = 0.0,
                            seed: int = 707) -> np.ndarray:
    """Subtle 1950s archival film/ward room tone (clean, unobtrusive under voiceover)."""
    rng = np.random.default_rng(seed)
    t = np.arange(n_samples, dtype=np.float32) / sr
    sos = signal.butter(2, [lo_hz, hi_hz], btype="band", fs=sr, output="sos")
    out = np.zeros((n_samples, 2), dtype=np.float32)
    for ch in range(2):
        n_raw = rng.standard_normal(n_samples).astype(np.float32)
        air = signal.sosfilt(sos, n_raw).astype(np.float32)
        air /= (float(np.std(air)) + 1e-9)
        swell = (np.float32(0.75) + np.float32(0.25) * np.sin(2.0 * np.pi * np.float32(0.065) * t + np.float32(ch * 1.4))).astype(np.float32)
        out[:, ch] = air * swell * np.float32(gain)
        if hum_hz > 10.0 and hum_gain > 0.0:
            hum = (
                np.float32(0.55) * np.sin(2.0 * np.pi * np.float32(hum_hz) * t + np.float32(ch * 0.3))
                + np.float32(0.32) * np.sin(2.0 * np.pi * np.float32(hum_hz * 2.0) * t + np.float32(ch * 0.7))
                + np.float32(0.13) * np.sin(2.0 * np.pi * np.float32(hum_hz * 3.0) * t)
            ).astype(np.float32)
            out[:, ch] += hum * np.float32(hum_gain)
    return out


def finalize_and_master(seg: np.ndarray, out_mp3: str, loop_dur_s: float, xfade_s: float,
                        hpf_hz: float = 30.0, lpf_hz: float = 3200.0, drive: float = 1.08,
                        vocal_dip_db: float = -2.5):
    """Equal-power seamless loop wrap + 48 kHz stereo MP3 mastering @ -18.0 LUFS, peak <= -1.5 dBTP, 0 clipping."""
    n_loop = int(round(loop_dur_s * SR))
    n_xf = int(round(xfade_s * SR))
    assert seg.shape[0] >= n_loop + n_xf

    if drive > 1.01:
        dr = np.float32(drive)
        inv = np.float32(1.0 / np.tanh(dr))
        for ch in range(2):
            seg[:, ch] = np.tanh(seg[:, ch] * dr) * inv

    assert np.all(np.isfinite(seg)), f"Non-finite samples in {out_mp3}"
    # Seamless equal-power loop crossfade
    u = np.linspace(0.0, 1.0, n_xf, dtype=np.float32)[:, None]
    seg[:n_xf] = seg[:n_xf] * np.sin(0.5 * np.pi * u) + seg[n_loop:n_loop + n_xf] * np.cos(0.5 * np.pi * u)
    looped = seg[:n_loop].copy()

    pk = float(np.max(np.abs(looped))) + 1e-9
    looped *= np.float32(0.75 / pk)

    fd_wav, tmp_wav = tempfile.mkstemp(suffix=".wav")
    os.close(fd_wav)
    tmp_mp3 = out_mp3 + ".tmp.mp3"
    try:
        with wave.open(tmp_wav, "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            chunk = SR * 10
            for s0 in range(0, looped.shape[0], chunk):
                blk = np.clip(looped[s0:s0 + chunk] * np.float32(32767.0), -32768, 32767).astype(np.int16)
                wf.writeframes(blk.tobytes())

        del looped
        gc.collect()

        fd_pm, tmp_pm = tempfile.mkstemp(suffix=".wav")
        os.close(fd_pm)
        try:
            polish_af = (
                f"highpass=f={hpf_hz}:poles=2,"
                f"lowpass=f={lpf_hz}:poles=2,"
                f"equalizer=f=2000:width_type=o:width=1.25:g={vocal_dip_db:.1f}"
            )
            subprocess.run(
                [
                    "ffmpeg", "-y", "-v", "error", "-i", tmp_wav,
                    "-af", polish_af,
                    "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s24le",
                    tmp_pm,
                ],
                check=True,
            )

            lufs0, _, _ = measure_lufs_and_peaks(tmp_pm)
            gain_db = (TARGET_LUFS - lufs0) if lufs0 is not None else 0.0
            limit_lin = 10.0 ** (-2.0 / 20.0)

            for _attempt in range(6):
                subprocess.run(
                    [
                        "ffmpeg", "-y", "-v", "error", "-i", tmp_pm,
                        "-af", f"volume={gain_db:.2f}dB,alimiter=limit={limit_lin:.4f}:level=false:attack=4:release=60",
                        "-ar", str(SR), "-ac", "2", "-b:a", "192k",
                        tmp_mp3,
                    ],
                    check=True,
                )
                lufs_chk, tp_chk, mv_chk = measure_lufs_and_peaks(tmp_mp3)
                lufs_ok = lufs_chk is not None and abs(lufs_chk - TARGET_LUFS) <= 0.15
                peak_ok = (tp_chk is None or tp_chk <= MAX_PEAK_DB) and (mv_chk is None or mv_chk <= MAX_PEAK_DB)
                if lufs_ok and peak_ok:
                    break
                if lufs_chk is not None and not lufs_ok:
                    gain_db += (TARGET_LUFS - lufs_chk)
                if tp_chk is not None and tp_chk > MAX_PEAK_DB:
                    limit_lin *= 10.0 ** ((MAX_PEAK_DB - tp_chk - 0.35) / 20.0)

            os.replace(tmp_mp3, out_mp3)
        finally:
            if os.path.exists(tmp_pm):
                os.remove(tmp_pm)
    finally:
        for p in (tmp_wav, tmp_mp3):
            if os.path.exists(p):
                os.remove(p)

    dur, sr_out, ch_out = probe_audio(out_mp3)
    lufs, tp, mv = measure_lufs_and_peaks(out_mp3)
    print(
        f"  OK {os.path.basename(out_mp3):34s} | dur={dur:6.2f}s | {sr_out}Hz {ch_out}ch | "
        f"LUFS={lufs:6.2f} | TruePeak={tp:6.2f} dBTP | MaxVol={mv:6.2f} dB",
        flush=True,
    )
    return {
        "file": os.path.basename(out_mp3),
        "duration": dur,
        "sr": sr_out,
        "ch": ch_out,
        "lufs": lufs,
        "true_peak_db": tp,
        "max_vol_db": mv,
    }


# ═══════════════════════════════════════════════════════════════════════════
#  4-TIER ROSTIK COLD WAR DOCUMENTARY & MEDICAL TRAGEDY SCORES
# ═══════════════════════════════════════════════════════════════════════════

def build_r1_coldwar_doc(out_mp3: str):
    """
    Tier 1 (90s — bgm_r1_coldwar_doc.mp3):
    Trầm lắng, lạnh kiểu phim tài liệu y khoa 1950 (piano tối giản + dây trầm).
    Key: C minor (Cm -> Abmaj7 -> Fm9 -> Gsus4/G) over 30s archival documentary phrasing.
    """
    loop_s, xf_s = 90.0, 6.0
    tot_s = loop_s + xf_s
    n = int(round(tot_s * SR))
    print("Building Tier 1: bgm_r1_coldwar_doc.mp3 (90s)...", flush=True)

    # Deep somber bowed contrabass & cello progression (30s cycle x 3 + overlap)
    string_notes = []
    prog = [
        # (offset, dur, [bass, cello1, cello2], vel)
        (0.0,  7.6, [36, 48, 51, 55], 0.85),   # Cm (C2, C3, Eb3, G3)
        (7.5,  7.6, [32, 44, 48, 55], 0.78),   # Abmaj7 (Ab1, Ab2, C3, G3)
        (15.0, 7.6, [41, 48, 53, 56], 0.82),   # Fm (F2, C3, F3, Ab3)
        (22.5, 7.6, [43, 47, 50, 55], 0.76),   # G (G2, B2, D3, G3 — unresolved cold cadence)
    ]
    for cyc in range(4):
        base_t = cyc * 30.0
        for dt, dur, mids, vel in prog:
            if base_t + dt >= tot_s - 0.5:
                continue
            for idx, m in enumerate(mids):
                pan = -0.35 + idx * 0.23
                string_notes.append((base_t + dt, dur, m, vel * (0.95 if idx == 0 else 0.72), pan, 1.8, 1.8))

    # Mournful solo cello counter-line entering on cycles 1 and 2
    cello_line = [
        (31.5, 5.2, 60, 0.56, 0.16, 1.1, 1.2),  # C4
        (37.2, 5.8, 63, 0.62, 0.18, 1.1, 1.2),  # Eb4
        (43.8, 6.4, 62, 0.54, 0.12, 1.2, 1.4),  # D4
        (51.5, 7.0, 55, 0.50, 0.14, 1.3, 1.5),  # G3
        (61.5, 5.4, 67, 0.58, 0.16, 1.1, 1.3),  # G4
        (67.4, 5.8, 65, 0.56, 0.18, 1.1, 1.3),  # F4
        (73.8, 6.4, 63, 0.54, 0.15, 1.2, 1.4),  # Eb4
        (81.5, 6.8, 62, 0.48, 0.12, 1.2, 1.5),  # D4
    ]
    strings_dry = synth_bowed_strings_layer(n, SR, string_notes + cello_line, gain=0.165, lpf_hz=1380.0, seed=1911)

    # Minimalist 1950s muted upright piano (sparse poignant documentary notes)
    piano_events = []
    motif_a = [
        (0.6,  60, 4.4, 0.78, -0.18),  # C4
        (3.8,  67, 4.6, 0.70,  0.14),  # G4
        (8.1,  63, 4.8, 0.76, -0.12),  # Eb4
        (11.6, 62, 4.2, 0.64,  0.18),  # D4
        (15.6, 65, 4.8, 0.74, -0.16),  # F4
        (19.2, 63, 4.4, 0.66,  0.15),  # Eb4
        (23.2, 62, 5.2, 0.72, -0.10),  # D4
        (27.0, 55, 4.2, 0.58,  0.12),  # G3
    ]
    motif_b = [
        (0.6,  72, 4.8, 0.74, -0.14),  # C5
        (4.2,  67, 4.4, 0.66,  0.16),  # G4
        (8.4,  68, 4.8, 0.72, -0.18),  # Ab4
        (12.2, 67, 4.4, 0.64,  0.14),  # G4
        (15.8, 65, 4.8, 0.72, -0.12),  # F4
        (19.6, 60, 4.6, 0.62,  0.18),  # C4
        (23.4, 62, 5.4, 0.70, -0.10),  # D4
        (27.4, 59, 4.0, 0.54,  0.10),  # B3
    ]
    for cyc in range(4):
        base_t = cyc * 30.0
        src_m = motif_a if (cyc % 2 == 0) else motif_b
        for dt, m, d, v, p in src_m:
            if base_t + dt < tot_s - 0.5:
                piano_events.append((base_t + dt, m, d, v, p))
                # Soft left-hand root octave on bar starts
                if dt < 1.0 or abs(dt - 15.6) < 0.5:
                    piano_events.append((base_t + dt, m - 24, d + 0.8, v * 0.52, -0.26))

    piano_dry = synth_felt_piano_layer(n, SR, piano_events, gain=0.22, warmth_hz=1950.0, seed=1912)
    ir = make_chamber_ir(SR, rt60_s=3.4, damp_hz=2100.0, hpf_hz=90.0, predelay_ms=24.0, seed=1913)
    wet_chamber = convolve_reverb(strings_dry + piano_dry, ir, wet=0.72, dry=0.68)
    air = synth_archival_room_air(n, SR, lo_hz=65.0, hi_hz=360.0, gain=0.016, seed=1914)

    mix = wet_chamber + air
    return finalize_and_master(mix, out_mp3, loop_dur_s=loop_s, xfade_s=xf_s, hpf_hz=30.0, lpf_hz=2850.0, drive=1.06, vocal_dip_db=-2.2)


def build_r2_clinical_growth(out_mp3: str):
    """
    Tier 2 (90s — bgm_r2_clinical_growth.mp3):
    Nhịp cơ khí đều đều lạnh lẽo (đồng hồ 4 mốc giờ, cô lập, 3 bình & vạch bút chì).
    Key: F minor sterile clinical minimalism — 60 BPM mechanical escapement + cello pizzicato + cold viola pedal.
    """
    loop_s, xf_s = 90.0, 6.0
    tot_s = loop_s + xf_s
    n = int(round(tot_s * SR))
    print("Building Tier 2: bgm_r2_clinical_growth.mp3 (90s)...", flush=True)

    # Relentless 60 BPM surgical wall clock + 8s Ilizarov steel-ring quarter-turn click
    clock = synth_clinical_clock_and_ratchet(n, SR, tot_s, bpm=60.0, gain=0.095, seed=1921)

    # Sterile, repeating cello pizzicato ostinato (4-second clinical cycle, 60 BPM)
    pizz_events = []
    # 16s macro-harmony: Fm -> Db/F -> Bbm/F -> C/F (inexorable pedal F2 = 41)
    bar_notes = [
        (41, 48, 44, 48),  # Fm: F2 C3 Ab2 C3
        (41, 49, 44, 49),  # Db/F: F2 Db3 Ab2 Db3
        (41, 46, 49, 46),  # Bbm/F: F2 Bb2 Db3 Bb2
        (41, 48, 43, 47),  # C/F tension: F2 C3 G2 B2
    ]
    for bar_idx in range(int(tot_s // 4.0) + 1):
        bt = bar_idx * 4.0
        chord = bar_notes[bar_idx % 4]
        for b, m in enumerate(chord):
            t_ev = bt + b * 1.0
            if t_ev < tot_s - 0.2:
                pizz_events.append((t_ev, m, 0.85, 0.86 if b == 0 else 0.62, -0.25 if b % 2 == 0 else 0.25))
            # Subtle mechanical half-beat pulse on beats 2.5 and 3.5
            if b in (1, 3) and t_ev + 0.5 < tot_s - 0.2:
                pizz_events.append((t_ev + 0.5, m + 12, 0.55, 0.34, 0.32 if b == 1 else -0.32))

    pizz_dry = synth_cello_pizzicato_layer(n, SR, pizz_events, gain=0.19, lpf_hz=1550.0, seed=1922)

    # Cold clinical sustained viola/cello pedal + slow rising pitch tension (symbolizing relentless bone lengthening)
    pedal_notes = []
    for cyc in range(6):
        base_t = cyc * 16.0
        if base_t >= tot_s - 1.0:
            continue
        # Low F2 sustained clinical floor
        pedal_notes.append((base_t, 15.8, 41, 0.78, -0.22, 1.6, 1.6))
        # High cold viola harmonic stepping gradually (C4 -> Db4 -> C4 -> B3)
        pedal_notes.append((base_t + 0.2, 7.6, 60, 0.44,  0.28, 1.5, 1.5))
        pedal_notes.append((base_t + 8.0, 7.6, 61 if cyc % 2 == 0 else 59, 0.46, -0.28, 1.5, 1.5))
        # Distant hollow upper voice (Ab4 / G4)
        pedal_notes.append((base_t + 4.0, 7.2, 68, 0.34,  0.35, 1.8, 1.6))
        pedal_notes.append((base_t + 11.2, 4.6, 67, 0.32, -0.35, 1.2, 1.4))

    strings_dry = synth_bowed_strings_layer(n, SR, pedal_notes, gain=0.145, lpf_hz=1400.0, vibrato_cents=4.0, seed=1923)

    # Sparse sterile piano single-note drops marking the 4 daily turn hours (every 4s)
    piano_events = []
    hour_notes = [65, 68, 67, 64]  # F4, Ab4, G4, E4 (cold institutional cadence)
    for cyc in range(6):
        base_t = cyc * 16.0
        for h_i, m in enumerate(hour_notes):
            t_ev = base_t + h_i * 4.0 + 0.02
            if t_ev < tot_s - 0.5:
                piano_events.append((t_ev, m, 3.2, 0.56, -0.14 if h_i % 2 == 0 else 0.14))
    piano_dry = synth_felt_piano_layer(n, SR, piano_events, gain=0.15, warmth_hz=1850.0, seed=1924)

    ir = make_chamber_ir(SR, rt60_s=2.6, damp_hz=2300.0, hpf_hz=110.0, predelay_ms=18.0, seed=1925)
    wet_room = convolve_reverb(strings_dry + piano_dry + pizz_dry * np.float32(0.55), ir, wet=0.62, dry=0.72)
    air = synth_archival_room_air(n, SR, lo_hz=80.0, hi_hz=460.0, gain=0.015, hum_hz=50.0, hum_gain=0.010, seed=1926)

    mix = clock + pizz_dry * np.float32(0.45) + wet_room + air
    return finalize_and_master(mix, out_mp3, loop_dur_s=loop_s, xfade_s=xf_s, hpf_hz=30.0, lpf_hz=3100.0, drive=1.08, vocal_dip_db=-2.4)


def build_r3_field_tests(out_mp3: str):
    """
    Tier 3 (90s — bgm_r3_field_tests.mp3):
    Căng thẳng quân sự/tình báo (mệnh lệnh mật, xe buýt bỏ trốn & 5 bài kiểm tra thực địa).
    Key: F minor / G Phrygian military intelligence thriller — 84 BPM driving low-string ostinato,
    muffled timpani & brushed march percussion, muted French-horn/trombone fifths.
    """
    loop_s, xf_s = 90.0, 6.0
    tot_s = loop_s + xf_s
    n = int(round(tot_s * SR))
    print("Building Tier 3: bgm_r3_field_tests.mp3 (90s)...", flush=True)

    bpm = 84.0
    step_s = (60.0 / bpm) / 2.0  # 8th note ~0.35714s
    bar_s = step_s * 8.0         # 1 bar ~2.85714s

    perc = synth_tactical_percussion(n, SR, tot_s, bpm=bpm, gain=0.145, seed=1931)

    # Taut staccato cello/bass 8th-note espionage ostinato (8-bar cycle = 22.857s)
    pizz_events = []
    ost_bars = [
        [41, 41, 48, 41, 44, 41, 43, 41],  # Bar 0: Fm driving
        [41, 41, 48, 41, 49, 48, 44, 43],  # Bar 1: Fm -> Db tension
        [37, 37, 44, 37, 41, 37, 44, 41],  # Bar 2: Db
        [36, 36, 43, 36, 44, 43, 41, 40],  # Bar 3: C7sus/b9 espionage turnaround
        [41, 41, 48, 41, 44, 41, 43, 41],  # Bar 4: Fm
        [34, 34, 41, 34, 46, 44, 41, 39],  # Bar 5: Bbm
        [37, 37, 44, 37, 49, 48, 44, 43],  # Bar 6: Db -> C
        [36, 36, 43, 40, 43, 44, 43, 40],  # Bar 7: C dominant push
    ]
    n_bars = int(tot_s / bar_s) + 1
    for b_i in range(n_bars):
        pat = ost_bars[b_i % 8]
        for s_i, m in enumerate(pat):
            t_ev = b_i * bar_s + s_i * step_s
            if t_ev < tot_s - 0.15:
                accent = 0.96 if s_i in (0, 4) else (0.76 if s_i in (2, 6) else 0.56)
                pan = -0.28 if (s_i % 2 == 0) else 0.24
                pizz_events.append((t_ev, m, step_s * 1.15, accent, pan))
    ost_dry = synth_cello_pizzicato_layer(n, SR, pizz_events, gain=0.18, lpf_hz=1750.0, seed=1932)

    # Muted Soviet French horn / low trombone tactical swells (bare fifths & minor sixths)
    brass_events = []
    horn_cycle = [
        (0.0 * bar_s, 3.6 * bar_s, (41, 48, 53), 0.86, -0.32),  # F2-C3-F3
        (3.8 * bar_s, 3.8 * bar_s, (37, 44, 52), 0.78,  0.34),  # Db2-Ab2-E3 (espionage suspense)
        (4.0 * bar_s, 3.8 * bar_s, (36, 43, 51), 0.84, -0.18),  # C2-G2-Eb3
        (6.0 * bar_s, 2.2 * bar_s, (43, 48, 55), 0.90,  0.26),  # G2-C3-G3 brass call
    ]
    for cyc in range(int(tot_s / (8.0 * bar_s)) + 2):
        bt = cyc * 8.0 * bar_s
        for dt, dur, mids, vel, pan in horn_cycle:
            if bt + dt < tot_s - 0.6:
                brass_events.append((bt + dt, dur, mids, vel, pan))
    brass_dry = synth_muted_brass_swells(n, SR, brass_events, gain=0.165, lpf_hz=1180.0, seed=1933)

    # Tense high bowed tremolo strings (surveillance / firing-range dread)
    trem_notes = []
    for cyc in range(int(tot_s / (8.0 * bar_s)) + 2):
        bt = cyc * 8.0 * bar_s
        if bt < tot_s - 1.0:
            trem_notes.append((bt + 0.5, 4.0 * bar_s, 65, 0.42, -0.40, 1.4, 1.4))  # F4
            trem_notes.append((bt + 4.0 * bar_s, 4.0 * bar_s, 67, 0.48, 0.40, 1.2, 1.4))  # G4
            trem_notes.append((bt + 2.0 * bar_s, 5.5 * bar_s, 60, 0.46, 0.05, 1.6, 1.4))  # C4
    trem_dry = synth_bowed_strings_layer(n, SR, trem_notes, gain=0.13, lpf_hz=1650.0, tremolo_hz=7.0, seed=1934)

    # Cold Siberian steppe wind under outdoor field tests
    wind = synth_archival_room_air(n, SR, lo_hz=95.0, hi_hz=580.0, gain=0.028, seed=1935)

    ir = make_chamber_ir(SR, rt60_s=2.4, damp_hz=2000.0, hpf_hz=95.0, predelay_ms=16.0, seed=1936)
    wet_orch = convolve_reverb(brass_dry + trem_dry + ost_dry * np.float32(0.42), ir, wet=0.58, dry=0.72)

    mix = perc + ost_dry * np.float32(0.58) + wet_orch + wind
    return finalize_and_master(mix, out_mp3, loop_dur_s=loop_s, xfade_s=xf_s, hpf_hz=28.0, lpf_hz=3050.0, drive=1.14, vocal_dip_db=-2.6)


def build_r4_bureaucracy_tragedy(out_mp3: str):
    """
    Tier 4 (96s — bgm_r4_bureaucracy_tragedy.mp3):
    Căng tột độ ở ca 0h rồi lắng xuống bi kịch quan liêu (truyện tranh $12 & hành lang kết).
    Key: D minor -> A minor tragic elegy.
      - 0..36s: Midnight 00:00 shift crisis (intense pulsing low strings, tremolo tension, ominous low brass & dark piano octaves)
      - 36..96s: Devastating bureaucratic tragedy ($12 comic book stamped SECRET + corridor lamp ending — aching solo cello & sparse minimalist piano)
      - 90..96s crossfade smoothly bridges back via brooding low D2/A2 cello pedal.
    """
    loop_s, xf_s = 96.0, 6.0
    tot_s = loop_s + xf_s
    n = int(round(tot_s * SR))
    print("Building Tier 4: bgm_r4_bureaucracy_tragedy.mp3 (96s)...", flush=True)

    # --- SECTION A (0..38s): Midnight 00:00 Crisis Pressure ---
    crisis_strings = [
        # Heavy urgent pulsing bass/cello bed in D minor (D2, A2, F3, Bb3)
        (0.0,  9.5, 38, 1.00, -0.32, 1.2, 1.8),  # D2
        (0.0,  9.5, 45, 0.85,  0.28, 1.4, 1.8),  # A2
        (0.4,  9.0, 53, 0.72, -0.18, 1.6, 1.6),  # F3
        (9.2,  9.6, 34, 1.00, -0.30, 1.1, 1.8),  # Bb1
        (9.2,  9.6, 46, 0.82,  0.30, 1.3, 1.8),  # Bb2
        (9.6,  9.0, 57, 0.74,  0.18, 1.5, 1.6),  # A3 (searing maj7 tension over Bb)
        (18.6, 9.6, 33, 1.00, -0.28, 1.0, 2.0),  # A1
        (18.6, 9.6, 45, 0.88,  0.26, 1.2, 2.0),  # A2
        (19.0, 9.2, 52, 0.76, -0.16, 1.4, 1.8),  # E3
        (28.0, 9.5, 38, 0.92, -0.25, 1.2, 3.0),  # D2 climax release into grief
        (28.0, 9.5, 50, 0.75,  0.22, 1.4, 3.0),  # D3
    ]
    crisis_trem = [
        (1.0, 17.5, 62, 0.56, -0.42, 1.6, 2.0),  # D4 tremolo
        (10.0, 17.5, 65, 0.62, 0.42, 1.4, 2.2),  # F4 tremolo
        (18.5, 13.0, 64, 0.66, 0.05, 1.2, 3.0),  # E4 agonizing peak
    ]
    crisis_brass = [
        (2.0,  7.2, (38, 45, 50), 0.92, -0.26),  # D2-A2-D3
        (10.5, 7.8, (34, 41, 46), 0.98,  0.24),  # Bb1-F2-Bb2
        (19.5, 8.5, (33, 40, 49), 1.00, -0.14),  # A1-E2-C#3 midnight break
        (28.5, 7.5, (38, 45, 53), 0.72,  0.18),  # D minor hollow subsidence
    ]
    # Urgent heartbeat-like cello pizzicato during 0..34s only
    crisis_pizz = []
    for k in range(int(34.0 / 0.75)):
        t_ev = k * 0.75
        m = 38 if t_ev < 9.2 else (34 if t_ev < 18.6 else (33 if t_ev < 28.0 else 38))
        fade = max(0.2, 1.0 - max(0.0, (t_ev - 26.0) / 8.5))
        crisis_pizz.append((t_ev, m, 0.65, (0.95 if k % 2 == 0 else 0.55) * fade, -0.16 if k % 2 == 0 else 0.16))

    # --- SECTION B (36..102s): Bureaucratic Tragedy Elegy ($12 Comic & Flashing Corridor Lamp) ---
    elegy_strings = [
        # Slow, aching chamber chords: Dm -> Bbmaj7 -> Gm7 -> A7sus4 -> Dm (gentle loop bridge)
        (36.5, 11.5, 38, 0.68, -0.30, 2.2, 2.4),  # D2
        (36.5, 11.5, 50, 0.54,  0.24, 2.4, 2.4),  # D3
        (37.0, 11.0, 53, 0.50, -0.14, 2.4, 2.2),  # F3
        (48.0, 11.5, 34, 0.64, -0.28, 2.2, 2.4),  # Bb1
        (48.0, 11.5, 46, 0.52,  0.26, 2.4, 2.4),  # Bb2
        (48.5, 11.0, 53, 0.48,  0.12, 2.4, 2.2),  # F3
        (59.5, 11.5, 43, 0.62, -0.28, 2.2, 2.4),  # G2
        (59.5, 11.5, 50, 0.50,  0.26, 2.4, 2.4),  # D3
        (60.0, 11.0, 55, 0.46, -0.16, 2.4, 2.2),  # G3
        (71.0, 11.5, 33, 0.64, -0.26, 2.2, 2.4),  # A1
        (71.0, 11.5, 45, 0.54,  0.24, 2.4, 2.4),  # A2
        (71.5, 11.0, 52, 0.48,  0.14, 2.4, 2.2),  # E3
        # Final corridor stillness + gentle crossfade tail (82.5..102s)
        (82.5, 18.5, 38, 0.72, -0.30, 2.2, 2.2),  # D2
        (82.5, 18.5, 45, 0.58,  0.26, 2.4, 2.2),  # A2
        (83.0, 18.0, 53, 0.52, -0.15, 2.4, 2.2),  # F3
    ]
    # Solo cello mourning melody over Section B
    elegy_cello = [
        (39.0, 6.5, 62, 0.66, 0.14, 1.3, 1.5),  # D4
        (45.8, 5.8, 65, 0.70, 0.16, 1.2, 1.5),  # F4
        (52.0, 6.2, 64, 0.64, 0.12, 1.2, 1.5),  # E4
        (59.8, 6.6, 62, 0.62, 0.16, 1.3, 1.6),  # D4
        (66.8, 5.6, 58, 0.58, 0.12, 1.2, 1.5),  # Bb3
        (72.8, 7.2, 57, 0.60, 0.14, 1.4, 1.8),  # A3
        (84.5, 8.0, 62, 0.52, 0.12, 1.6, 2.2),  # D4 fading into corridor
    ]

    # Minimalist piano: dark heavy chords during 00:00 crisis, then fragile lonely elegy notes
    piano_events = [
        # Midnight 00:00 heavy low octaves
        (0.5,  38, 5.2, 0.85, -0.18), (0.5,  50, 5.2, 0.72,  0.14),
        (9.5,  34, 5.4, 0.88, -0.16), (9.5,  46, 5.4, 0.74,  0.16),
        (18.8, 33, 5.6, 0.92, -0.14), (18.8, 45, 5.6, 0.78,  0.18),
        (24.0, 64, 4.2, 0.68,  0.22), (26.2, 65, 4.2, 0.70, -0.20),
        (28.2, 38, 6.5, 0.80, -0.15), (28.2, 62, 5.8, 0.66,  0.15),
        # Bureaucratic tragedy fragile piano motif ($12 comic & empty corridor)
        (37.2, 69, 5.2, 0.70, -0.14),  # A4
        (41.2, 65, 4.8, 0.64,  0.14),  # F4
        (45.0, 64, 5.0, 0.60, -0.12),  # E4
        (48.8, 62, 5.4, 0.68,  0.16),  # D4
        (53.4, 65, 4.8, 0.62, -0.16),  # F4
        (57.2, 64, 4.6, 0.56,  0.12),  # E4
        (60.4, 67, 5.4, 0.66, -0.14),  # G4
        (64.8, 65, 5.0, 0.60,  0.16),  # F4
        (68.8, 64, 5.2, 0.58, -0.12),  # E4
        (72.0, 61, 5.6, 0.62,  0.14),  # C#4 (bitter bureaucratic irony)
        (76.8, 64, 5.2, 0.54, -0.14),  # E4
        (83.2, 62, 6.2, 0.64,  0.10),  # D4
        (88.2, 57, 6.0, 0.52, -0.12),  # A3
        (93.4, 62, 5.6, 0.48,  0.10),  # D4 (re-enters gently into crossfade)
    ]

    strings_main = synth_bowed_strings_layer(n, SR, crisis_strings + elegy_strings + elegy_cello, gain=0.165, lpf_hz=1480.0, seed=1941)
    strings_trem = synth_bowed_strings_layer(n, SR, crisis_trem, gain=0.12, lpf_hz=1750.0, tremolo_hz=7.5, seed=1942)
    brass_dry = synth_muted_brass_swells(n, SR, crisis_brass, gain=0.155, lpf_hz=1100.0, seed=1943)
    pizz_dry = synth_cello_pizzicato_layer(n, SR, crisis_pizz, gain=0.165, lpf_hz=1400.0, seed=1944)
    piano_dry = synth_felt_piano_layer(n, SR, piano_events, gain=0.225, warmth_hz=1950.0, seed=1945)

    ir = make_chamber_ir(SR, rt60_s=3.8, damp_hz=2150.0, hpf_hz=85.0, predelay_ms=26.0, seed=1946)
    wet_hall = convolve_reverb(strings_main + strings_trem + brass_dry + piano_dry, ir, wet=0.76, dry=0.66)
    # Subtle empty corridor 50Hz lamp hum softly present under the tragedy
    corridor_air = synth_archival_room_air(n, SR, lo_hz=70.0, hi_hz=390.0, gain=0.017, hum_hz=50.0, hum_gain=0.011, seed=1947)

    mix = wet_hall + pizz_dry * np.float32(0.75) + corridor_air
    return finalize_and_master(mix, out_mp3, loop_dur_s=loop_s, xfade_s=xf_s, hpf_hz=28.0, lpf_hz=2950.0, drive=1.10, vocal_dip_db=-2.4)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    results = [
        build_r1_coldwar_doc(os.path.join(OUT_DIR, "bgm_r1_coldwar_doc.mp3")),
        build_r2_clinical_growth(os.path.join(OUT_DIR, "bgm_r2_clinical_growth.mp3")),
        build_r3_field_tests(os.path.join(OUT_DIR, "bgm_r3_field_tests.mp3")),
        build_r4_bureaucracy_tragedy(os.path.join(OUT_DIR, "bgm_r4_bureaucracy_tragedy.mp3")),
    ]
    print("\nALL 4 INSTITUTE 19 ROSTIK BGM TRACKS READY IN", OUT_DIR)
    for r in results:
        assert r["sr"] == 48000, f"Sample rate mismatch: {r}"
        assert r["ch"] == 2, f"Channel mismatch: {r}"
        assert abs(r["lufs"] - TARGET_LUFS) <= 0.25, f"LUFS out of spec: {r}"
        assert r["true_peak_db"] <= MAX_PEAK_DB, f"True peak > {MAX_PEAK_DB} dBTP: {r}"
        assert r["max_vol_db"] < 0.0, f"Clipping detected: {r}"


if __name__ == "__main__":
    main()
