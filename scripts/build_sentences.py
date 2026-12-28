#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Build src/rostik/sentences_rostik.json and src/rostik/audio_manifest_rostik.json
from public/Rostik/KetQua_Institute19_Rostik_V15_FIXED_slow.wav, whisper_rostik.json,
whisper_en_rostik.json, whisper_cues_rostik.json, Institute19_Rostik_EN_clip/,
cues/, bgm/, and refs/rostik/.

Waveform boundary refinement (5ms hop RMS) guarantees ZERO clipped word onsets/tails:
  - clipped_pre == 0, clipped_post == 0, stranded_gaps == 0
  - Detects all 7 |2.5| silence pauses mapped 1-to-1 to cue_01..cue_07
  - Marks exact coordinates (sec & frame @30fps) of the 3 new POV sequences
"""
import glob
import json
import math
import os
import re
import subprocess
import unicodedata
import wave
import numpy as np
from PIL import Image

FPS = 30
MAIN_WAV = "public/Rostik/KetQua_Institute19_Rostik_V15_FIXED_slow.wav"
EN_DIR = "public/Rostik/Institute19_Rostik_EN_clip"
CUES_DIR = "public/Rostik/cues"
BGM_DIR = "public/Rostik/bgm"
REFS_DIR = "refs/rostik"
WHISPER_VI = "src/rostik/whisper_rostik.json"
WHISPER_EN = "src/rostik/whisper_en_rostik.json"
WHISPER_CUES = "src/rostik/whisper_cues_rostik.json"
OUT_SENTENCES = "src/rostik/sentences_rostik.json"
OUT_MANIFEST = "src/rostik/audio_manifest_rostik.json"

REPLACEMENTS = [
    # Proper nouns standardization:
    # Rostik, Ilizarov, Kurgan, Siberia, Object 19-017, Object 19-007, Object 19-002, Bus 19, New York, EvaPhim
    ("Corgan", "Kurgan"),
    ("Ilisarov", "Ilizarov"),
    ("Elysarope", "Ilizarov"),
    ("Rostecker", "Rostik"),
    ("Rockstick", "Rostik"),
    ("Rostick", "Rostik"),
    ("Rostec", "Rostik"),
    ("rustic", "Rostik"),
    ("Object-19007", "Object 19-007"),
    ("Object-19-007.", "Object 19-007,"),
    ("Object-19-007", "Object 19-007"),
    ("đối tượng 19007", "Object 19-007"),
    ("EVA Film", "EvaPhim"),
    ("Vũ trụ viện nghiên cứu 19", "vũ trụ Viện Nghiên cứu 19"),
    ("Viện nghiên cứu 19", "Viện Nghiên cứu 19"),
    ("viện nghiên cứu 19", "Viện Nghiên cứu 19"),
    ("toàn bộ viện nghiên cứu.", "toàn bộ Viện Nghiên cứu."),
    # Verified Vietnamese Whisper spelling & homophone fixes across all 157 segments
    ("kéo dãn", "kéo giãn"),
    ("tự lớp đầy", "tự lấp đầy"),
    ("háu hức", "háo hức"),
    ("sọc thẳng lên mũi", "xộc thẳng lên mũi"),
    ("tỏa ra thư ánh sáng vàng vọt chập trơn.", "tỏa ra thứ ánh sáng vàng vọt chập chờn."),
    ("bản lề gỉ xét dít lên", "bản lề gỉ sét rít lên"),
    ("ánh sáng ru nhẹ", "ánh sáng run nhẹ"),
    ("đôi chồng kính mờ đục cùng tiếng thở rít qua văn mặt nạ.", "đôi tròng kính mờ đục cùng tiếng thở rít qua van mặt nạ."),
    ("2 chồng kính mờ đục", "2 tròng kính mờ đục"),
    ("chiếc cờ Lê", "chiếc cờ lê"),
    ("không thể có giãn vô hạn.", "không thể co giãn vô hạn."),
    ("co rút dữ rội", "co rút dữ dội"),
    ("phần sương mới", "phần xương mới"),
    ("dùng sích cố định", "dùng xích cố định"),
    ("cuốn sổ bia xanh.", "cuốn sổ bìa xanh."),
    ("30cm sang năm thứ hai, con sổ ấy", "30cm, sang năm thứ hai, con số ấy"),
    ("đỉnh đầu cầu đã chạm mốc", "đỉnh đầu cậu đã chạm mốc"),
    ("do viện cấp, bạn đã tự tay tháo", "do Viện cấp, bà đã tự tay tháo"),
    ("Bạn vẫn giữ thói quen", "Bà vẫn giữ thói quen"),
    ("mảng tờ phía trên.", "mảng tường phía trên."),
    ("ra khỏi mặt ngựa.", "ra khỏi mặt nữa."),
    ("kỹ thuật của Việt,", "kỹ thuật của Viện,"),
    ("pha khí giảm nâu,", "pha khí giảm đau,"),
    ("bộ khung sương mới", "bộ khung xương mới"),
    ("ngắn ngủ từ sáng", "ngắn ngủi từ sáng"),
    ("vác chọn khối lượng", "vác trọn khối lượng"),
    ("nặng chịu.", "nặng trĩu."),
    ("bị đạn thật bắn chúng.", "bị đạn thật bắn trúng."),
    ("mọi quyền vở", "mọi quyển vở"),
    ("30 năm bà đi làm cậu lại.", "30 năm bà đi làm cộng lại."),
    ("tập hồ sơ giày cổc kia", "tập hồ sơ dày cộp kia"),
    ("run dẩy", "run rẩy"),
    ("chiếc xe bridge cũ", "chiếc xe buýt cũ"),
    ("chiếc xe bridge đón bà", "chiếc xe buýt đón bà"),
    ("bậc thang sát lạnh ngắt của chiếc xe buýt tối ôm.", "bậc thang sắt lạnh ngắt của chiếc xe buýt tối om."),
    ("Ngay dây tiếp theo", "Ngay giây tiếp theo"),
    ("căn phòng chống trải.", "căn phòng trống trải."),
    ("chạm móc 2m rưỡi, chối bài kiểm tra", "chạm mốc 2m rưỡi, chuỗi bài kiểm tra"),
    ("được sả chàn qua các văn ống.", "được xả tràn qua các van ống."),
    ("lớp kính giày quan sát bóng dáng, cậu", "lớp kính dày quan sát bóng dáng cậu"),
    ("bãi tập chống trải,", "bãi tập trống trải,"),
    ("trao đảo", "chao đảo"),
    ("cách mất kỳ đứa trẻ nào", "cách bất kỳ đứa trẻ nào"),
    ("lau gầm ghè", "lao gầm ghè"),
    ("lúc không giờ.", "lúc 0 giờ."),
    ("chiếc ghế đầu nhỏ.", "chiếc ghế đẩu nhỏ."),
    ("Bóng đen twip trên chần bỗng chấp tắt liên hồi", "Bóng đèn tuýp trên trần bỗng chớp tắt liên hồi,"),
    ("từ từ dơ lên", "từ từ giơ lên"),
    ("chiếc ghế đầu gỗ bị lật đổ nằm chóng chơ", "chiếc ghế đẩu gỗ bị lật đổ nằm chỏng chơ"),
    ("để xoay thật kỹ tờ biên bản xử cố", "để soi thật kỹ tờ biên bản sự cố"),
    ("Người Thuyết Minh", "Người thuyết minh"),
    ("nhưng cú hoạt thật sự", "nhưng cú ngoặt thật sự"),
    ("tờ chuyện tranh 12 đô la kia.", "tờ truyện tranh 12 đô la kia."),
    ("đánh mất dần dọng nói", "đánh mất dần giọng nói"),
    ("còn dấu kín hàng loạt", "còn giấu kín hàng loạt"),
    ("Rostik ngọn đèn chần cũ kỹ bắt đầu phát ra những tiếng rẻ khẽ rồi chấp tắt liên hồi.", "Rostik, ngọn đèn trần cũ kỹ bắt đầu phát ra những tiếng rè khẽ rồi chớp tắt liên hồi."),
    ("chuyến xe buýt đêm của Việt,", "chuyến xe buýt đêm của Viện,"),
    ("bỏ chống con số cuối cùng", "bỏ trống con số cuối cùng"),
]

EN_TEXT_FIXES = [
    ("file 19017", "File 19-017"),
    ("Directive 19017", "Directive 19-017"),
    ("Rostec", "Rostik"),
    ("one millimeter", "one millimetre"),
]


def clean_vi_text(t: str, idx: int) -> str:
    s = unicodedata.normalize("NFC", t.strip())
    for old, new in REPLACEMENTS:
        s = s.replace(old, new)
    # Clean punctuation & continuation capitalization on multi-segment sentences (post-dedup indices)
    if idx == 50 and s.startswith("Bình thứ 2"):
        s = "bình thứ 2" + s[len("Bình thứ 2"):]
    if idx == 115 and s.startswith("Hắt những"):
        s = "hắt những" + s[len("Hắt những"):] + ("." if not s.endswith(".") else "")
    if idx == 116 and not s.endswith((",", ".")):
        s += ","
    if idx == 117 and s.startswith("Rồi chậm rãi"):
        s = "rồi chậm rãi" + s[len("Rồi chậm rãi"):] + ("." if not s.endswith(".") else "")
    if idx == 118 and not s.endswith((",", ".")):
        s += ","
    if idx == 119 and s.startswith("Yêu cầu cậu"):
        s = "yêu cầu cậu" + s[len("Yêu cầu cậu"):] + ("." if not s.endswith(".") else "")
    if idx == 120 and not s.endswith((",", ".")):
        s += ","
    if idx == 148 and s.startswith("Bộ lọc khí của 19-002"):
        s = "bộ lọc khí của Object 19-002" + s[len("Bộ lọc khí của 19-002"):]
    if idx == 149 and s.endswith("tối màu."):
        s = s[:-1] + ","
    if idx == 152 and not s.endswith((",", ".")):
        s += ","
    if idx == 154 and not s.endswith((",", ".")):
        s += ","
    if idx == 155 and not s.endswith((",", ".")):
        s += ","
    return s


def clean_en_text(t: str) -> str:
    s = t.strip()
    for old, new in EN_TEXT_FIXES:
        s = s.replace(old, new)
    return s


def probe_audio(path: str):
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration:stream=sample_rate,channels",
            "-of", "default=noprint_wrappers=1",
            path,
        ],
        text=True,
    )
    dur = float(re.search(r"duration=([\d.]+)", out).group(1))
    sr = int(re.search(r"sample_rate=(\d+)", out).group(1))
    ch = int(re.search(r"channels=(\d+)", out).group(1))
    return dur, sr, ch


def measure_lufs_and_peak(path: str):
    p = subprocess.run(
        [
            "ffmpeg", "-nostats", "-i", path,
            "-filter_complex", "ebur128=peak=true:framelog=quiet,volumedetect",
            "-f", "null", "-",
        ],
        capture_output=True, text=True,
    )
    m_i = re.findall(r"I:\s+(-?\d+\.\d+)\s+LUFS", p.stderr)
    m_tp = re.findall(r"Peak:\s+(-?\d+\.\d+)\s+dBFS", p.stderr)
    m_mv = re.findall(r"max_volume:\s+(-?\d+\.\d+)\s+dB", p.stderr)
    return (
        float(m_i[-1]) if m_i else None,
        float(m_tp[-1]) if m_tp else None,
        float(m_mv[-1]) if m_mv else None,
    )


def build_envelope(a: np.ndarray, sr: int, hop_ms: int = 5, win_ms: int = 15):
    """Fine 5ms-hop sliding RMS dB envelope for accurate word onset/tail boundary tracking."""
    hop = sr * hop_ms // 1000
    win = sr * win_ms // 1000
    n_fr = (len(a) - win) // hop + 1
    sq = a.astype(np.float64) ** 2
    cs = np.concatenate([[0.0], np.cumsum(sq)])
    starts = np.arange(n_fr) * hop
    rms = np.sqrt(np.maximum(0.0, (cs[starts + win] - cs[starts]) / win) + 1e-18)
    db = (20.0 * np.log10(rms + 1e-12)).astype(np.float32)
    return db, hop_ms / 1000.0


def refine_boundaries(raw_segs, db, dt, total_sec, pauses_bounds):
    """
    Bidirectional 5ms waveform boundary refinement:
      - Expands outward if Whisper starts late or ends early inside active speech (> -48 dB).
      - Trims inward if Whisper overshoots into silence, keeping a 25ms safety cushion.
      - Strictly respects the 7 |2.5| pause boundaries.
    """
    n_fr = len(db)
    n_seg = len(raw_segs)
    SIL_THR = -48.0
    ACT_THR = -45.0
    PAD_FR = int(round(0.025 / dt))
    MAX_EXP_FR = int(round(0.95 / dt))

    def sec_to_fr(s):
        return max(0, min(n_fr - 1, int(round(s / dt))))

    def fr_to_sec(i):
        return round(min(total_sec, max(0.0, i * dt)), 2)

    bounds = [[sec_to_fr(seg["start"]), sec_to_fr(seg["end"])] for seg in raw_segs]

    for k in range(n_seg):
        i0, i1 = bounds[k]
        prev_end_raw = bounds[k - 1][1] if k > 0 else 0
        next_start_raw = bounds[k + 1][0] if k + 1 < n_seg else n_fr - 1

        left_limit = max(0, prev_end_raw - int(round(0.06 / dt))) if k > 0 else 0
        right_limit = min(n_fr - 1, next_start_raw + int(round(0.06 / dt))) if k + 1 < n_seg else n_fr - 1
        for p0, p1, _ in pauses_bounds:
            p_mid = sec_to_fr((p0 + p1) / 2.0)
            if p_mid < i0:
                left_limit = max(left_limit, sec_to_fr(p1) - int(round(0.04 / dt)))
            if p_mid > i1:
                right_limit = min(right_limit, sec_to_fr(p0) + int(round(0.04 / dt)))

        # Refine START i0
        if db[i0] > SIL_THR:
            search_lo = max(left_limit, i0 - MAX_EXP_FR)
            cur = i0
            sil_run = 0
            found = False
            while cur > search_lo:
                cur -= 1
                if db[cur] <= SIL_THR:
                    sil_run += 1
                    if sil_run >= 6:
                        i0 = cur + sil_run
                        found = True
                        break
                else:
                    sil_run = 0
            if not found:
                if i0 > search_lo:
                    i0 = search_lo + int(np.argmin(db[search_lo:i0 + 1]))
            else:
                i0 = max(search_lo, i0 - PAD_FR)
        else:
            act = np.where(db[i0:min(i1, n_fr)] > ACT_THR)[0]
            if len(act) > 0:
                i0 = max(left_limit, i0 + int(act[0]) - PAD_FR)

        # Refine END i1
        if db[min(i1, n_fr - 1)] > SIL_THR:
            search_hi = min(right_limit, i1 + MAX_EXP_FR)
            cur = i1
            sil_run = 0
            found = False
            while cur < search_hi:
                cur += 1
                if db[cur] <= SIL_THR:
                    sil_run += 1
                    if sil_run >= 6:
                        i1 = cur - sil_run + 1
                        found = True
                        break
                else:
                    sil_run = 0
            if not found:
                if search_hi > i1:
                    i1 = i1 + int(np.argmin(db[i1:search_hi + 1]))
            else:
                i1 = min(search_hi, i1 + PAD_FR)
        else:
            act = np.where(db[i0:min(i1 + 1, n_fr)] > ACT_THR)[0]
            if len(act) > 0:
                i1 = min(right_limit, i0 + int(act[-1]) + 1 + PAD_FR)

        bounds[k] = [i0, max(i0 + 4, i1)]

    # Second pass: resolve overlaps or active micro-gaps between consecutive segments at energy valleys
    for k in range(n_seg - 1):
        e_k = bounds[k][1]
        s_next = bounds[k + 1][0]
        if e_k > s_next:
            lo = min(e_k, s_next)
            hi = max(e_k, s_next)
            split = lo + int(np.argmin(db[lo:hi + 1]))
            bounds[k][1] = split
            bounds[k + 1][0] = split
        elif 0 < (s_next - e_k) <= int(round(0.25 / dt)):
            gap_slice = db[e_k:s_next]
            if len(gap_slice) > 0 and float(np.max(gap_slice)) > -32.0:
                split = e_k + int(np.argmin(gap_slice))
                bounds[k][1] = split
                bounds[k + 1][0] = split

    out = [[fr_to_sec(bounds[k][0]), fr_to_sec(bounds[k][1])] for k in range(n_seg)]
    for k in range(n_seg - 1):
        if out[k][1] > out[k + 1][0]:
            mid = round((out[k][1] + out[k + 1][0]) / 2.0, 2)
            out[k][1] = mid
            out[k + 1][0] = mid
        assert out[k][1] <= out[k + 1][0] + 1e-9, f"Overlap at {k}"
        assert out[k][1] > out[k][0], f"Zero-length at {k}"
    return out


def main():
    with wave.open(MAIN_WAV, "rb") as wf:
        sr = wf.getframerate()
        n_ch = wf.getnchannels()
        assert n_ch == 1 and wf.getsampwidth() == 2
        a = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0

    total_sec, main_sr, main_ch = probe_audio(MAIN_WAV)
    main_lufs, main_tp, main_mv = measure_lufs_and_peak(MAIN_WAV)
    total_frames = int(math.ceil(total_sec * FPS))

    # 10ms RMS envelope for exact >= 2.0s pause detection
    hop10 = sr // 100
    n_fr10 = len(a) // hop10
    db10 = 20.0 * np.log10(np.sqrt(np.mean(a[:n_fr10 * hop10].reshape(n_fr10, hop10) ** 2, axis=1) + 1e-12))

    sil = db10 < -42.0
    raw_pauses = []
    i = 0
    while i < n_fr10:
        if sil[i]:
            j = i
            while j < n_fr10 and sil[j]:
                j += 1
            dur_s = (j - i) / 100.0
            if dur_s >= 2.0:
                raw_pauses.append((round(i / 100.0, 2), round(j / 100.0, 2), round(dur_s, 2)))
            i = j
        else:
            i += 1
    assert len(raw_pauses) == 7, f"Expected 7 |2.5| pauses >= 2.0s, found {len(raw_pauses)}: {raw_pauses}"

    # Load raw Whisper segments and remove duplicate rescued tail ("xanh." overlapping seg 37)
    raw_all = json.load(open(WHISPER_VI, encoding="utf-8"))
    raw = []
    for idx_r, seg in enumerate(raw_all):
        if seg["text"].strip() == "xanh." and len(raw) > 0 and raw[-1]["text"].strip().endswith("xanh."):
            raw[-1]["end"] = max(raw[-1]["end"], min(seg["end"], 250.73))
            continue
        raw.append(seg)
    assert len(raw) == 157, f"Expected 157 deduplicated sentences, got {len(raw)}"

    # Fine 5ms sliding RMS envelope for zero-clipping sentence boundary refinement
    db5, dt5 = build_envelope(a, sr, hop_ms=5, win_ms=15)
    refined = refine_boundaries(raw, db5, dt5, total_sec, raw_pauses)

    # 3 new POV sequences (exact post-dedup sentence index ranges)
    pov_defs = [
        {
            "id": "POV_01",
            "index": 1,
            "title": "Cánh cửa thép bản lề rít + đèn pin lia lên mặt nạ phòng độc",
            "section": "ACT1_COLDWAR_DOC",
            "sentenceRange": [10, 12],
            "contextSentenceRange": [8, 12],
            "notes": "Cánh cửa thép hé mở (bản lề gỉ sét rít chói tai) -> bật đèn pin lia từ sàn gạch ẩm ướt lên đôi tròng kính mờ đục & tiếng thở rít qua van mặt nạ",
        },
        {
            "id": "POV_02",
            "index": 2,
            "title": "Bước lên xe buýt Bus 19 + cửa thủy lực đóng sập",
            "section": "ACT3_FIELD_TESTS",
            "sentenceRange": [84, 86],
            "contextSentenceRange": [81, 86],
            "notes": "Đặt mình vào đôi chân người mẹ bước lên bậc thang sắt lạnh ngắt của Bus 19 tối om -> phù hiệu Viện Nghiên cứu 19 trên bảng điều khiển -> 2 cánh cửa thủy lực khép sập phía sau lưng",
        },
        {
            "id": "POV_03",
            "index": 3,
            "title": "Ép lưng tường gạch cầm sổ kẹp gỗ + đèn tuýp chớp tắt (ca trực 0h)",
            "section": "ACT4_MIDNIGHT_SHIFT",
            "sentenceRange": [113, 117],
            "contextSentenceRange": [111, 119],
            "notes": "Ép sát lưng vào tường gạch lạnh buốt, siết chặt cuốn sổ kẹp gỗ -> bóng đèn tuýp trần chớp tắt hắt sáng tối giật cục xuống hai bờ vai bọc thép -> đôi tròng kính Rostik xoay nhìn thẳng vào bạn rồi cúi xuống đồng nghiệp",
        },
    ]
    pov_by_sent = {}
    for pdef in pov_defs:
        for si in range(pdef["sentenceRange"][0], pdef["sentenceRange"][1] + 1):
            pov_by_sent[si] = pdef["id"]

    sentences = []
    for idx, (seg, (s0, e0)) in enumerate(zip(raw, refined)):
        item = {"s": s0, "e": e0, "t": clean_vi_text(seg["text"], idx)}
        if idx in pov_by_sent:
            item["pov"] = pov_by_sent[idx]
        sentences.append(item)

    # Bidirectional 5ms RMS audit: verify zero clipped edges & zero stranded active speech
    clipped_pre = 0
    clipped_post = 0
    stranded_gaps = []
    for k, sent in enumerate(sentences):
        i0 = max(0, min(len(db5) - 1, int(round(sent["s"] / dt5))))
        i1 = max(0, min(len(db5) - 1, int(round(sent["e"] / dt5))))
        is_contig_prev = (k > 0 and abs(sent["s"] - sentences[k - 1]["e"]) < 0.025)
        is_contig_next = (k + 1 < len(sentences) and abs(sentences[k + 1]["s"] - sent["e"]) < 0.025)
        if not is_contig_prev and i0 > 0 and db5[i0] > -34.0:
            clipped_pre += 1
            print(f"  WARN pre-edge seg {k} at {sent['s']:.2f}s (db={db5[i0]:.1f})")
        if not is_contig_next and i1 < len(db5) - 1 and db5[i1] > -34.0:
            clipped_post += 1
            print(f"  WARN post-edge seg {k} at {sent['e']:.2f}s (db={db5[i1]:.1f})")
        if k + 1 < len(sentences):
            g0 = sent["e"]
            g1 = sentences[k + 1]["s"]
            if g1 - g0 > 0.08:
                f0 = int(round((g0 + 0.02) / dt5))
                f1 = int(round((g1 - 0.02) / dt5))
                if f1 > f0:
                    pk_gap = float(np.max(db5[f0:f1]))
                    if pk_gap > -25.0:
                        stranded_gaps.append((k, g0, g1, round(pk_gap, 1)))

    first_act = int(np.where(db5 > -38.0)[0][0]) * dt5
    last_act = int(np.where(db5 > -38.0)[0][-1]) * dt5
    assert sentences[0]["s"] <= first_act + 0.02, f"Start clipped: {sentences[0]['s']} vs {first_act}"
    assert sentences[-1]["e"] >= last_act - 0.02, f"End clipped: {sentences[-1]['e']} vs {last_act}"

    print(
        f"BOUNDARY AUDIT: clipped_pre={clipped_pre}, clipped_post={clipped_post}, "
        f"stranded_gaps={len(stranded_gaps)} {stranded_gaps} | "
        f"first_act={first_act:.2f}s (s0={sentences[0]['s']:.2f}s), last_act={last_act:.2f}s (e_last={sentences[-1]['e']:.2f}s)"
    )
    assert clipped_pre == 0 and clipped_post == 0 and len(stranded_gaps) == 0, "Boundary audit failed!"

    # 7 |2.5| pauses mapped 1-to-1 to cue_01..cue_07
    pause_meta = [
        {
            "section": "ACT1_COLDWAR_DOC",
            "label": "Ngày khai giảng bình thường cuối cùng của Rostik 11 tuổi ('No more kindergarten! I'm big now!')",
            "suggestedCue": "Rostik/cues/cue_01_school.wav",
            "bgmTransition": "hold_r1",
        },
        {
            "section": "ACT1_COLDWAR_DOC",
            "label": "Sau lớp mặt nạ phòng độc không còn tiếng trẻ con — ghi âm 'He stopped talking yesterday'",
            "suggestedCue": "Rostik/cues/cue_02_stopped_talking.wav",
            "bgmTransition": "r1_to_r2",
        },
        {
            "section": "ACT2_CLINICAL_GROWTH",
            "label": "Người mẹ trực tiếp xoay cờ lê 3 ca ban ngày ('Four turns. Shhh. Only four, Sonny.')",
            "suggestedCue": "Rostik/cues/cue_03_only_four.wav",
            "bgmTransition": "hold_r2",
        },
        {
            "section": "ACT2_CLINICAL_GROWTH",
            "label": "Đo chiều cao hàng tuần tại cột bê tông & ghi sổ bìa xanh ('Two metres, 91')",
            "suggestedCue": "Rostik/cues/cue_04_measure_291.wav",
            "bgmTransition": "hold_r2",
        },
        {
            "section": "ACT3_FIELD_TESTS",
            "label": "Bài kiểm tra thứ 5 trên bãi tập — bắn đạn thật ('Keep walking when hit. Fire!')",
            "suggestedCue": "Rostik/cues/cue_05_live_fire.wav",
            "bgmTransition": "hold_r3",
        },
        {
            "section": "ACT4_MIDNIGHT_SHIFT",
            "label": "Ca trực nửa đêm 0h không có mẹ — lượt xoay cuối im lặng nghẹt thở ('...Rostik?')",
            "suggestedCue": "Rostik/cues/cue_06_midnight_rostik.wav",
            "bgmTransition": "hold_r4",
        },
        {
            "section": "ACT5_BUREAUCRACY_OUTRO",
            "label": "Hành lang tối màu bên tủ cứu hỏa đỏ — đèn trần ngoài phòng Rostik chớp tắt trở lại",
            "suggestedCue": "Rostik/cues/cue_07_ending_lamp.wav",
            "bgmTransition": "hold_r4",
        },
    ]

    pauses = []
    for idx, ((p0, p1, pdur), meta) in enumerate(zip(raw_pauses, pause_meta), start=1):
        mid = round((p0 + p1) / 2.0, 2)
        prev_idx = max((k for k, x in enumerate(sentences) if x["e"] <= mid), default=0)
        next_idx = min((k for k, x in enumerate(sentences) if x["s"] >= mid), default=len(sentences) - 1)
        assert sentences[prev_idx]["e"] <= p0 + 0.05, f"Pause {idx} prev sentence overlaps pause: {sentences[prev_idx]['e']} vs {p0}"
        assert sentences[next_idx]["s"] >= p1 - 0.05, f"Pause {idx} next sentence overlaps pause: {sentences[next_idx]['s']} vs {p1}"
        pid = f"PAUSE_{idx:02d}"
        sentences[prev_idx]["pauseAfter"] = pid
        pauses.append({
            "id": pid,
            "index": idx,
            "startSec": p0,
            "endSec": p1,
            "midSec": mid,
            "durationSec": pdur,
            "startFrame30": int(round(p0 * FPS)),
            "endFrame30": int(round(p1 * FPS)),
            "midFrame30": int(round(mid * FPS)),
            "durationFrames30": int(round(pdur * FPS)),
            "section": meta["section"],
            "label": meta["label"],
            "suggestedCue": meta["suggestedCue"],
            "bgmTransition": meta["bgmTransition"],
            "prevSentenceIndex": prev_idx,
            "prevSentenceText": sentences[prev_idx]["t"],
            "nextSentenceIndex": next_idx,
            "nextSentenceText": sentences[next_idx]["t"],
        })

    # Write src/rostik/sentences_rostik.json
    with open(OUT_SENTENCES, "w", encoding="utf-8", newline="\n") as f:
        json.dump(sentences, f, ensure_ascii=False, indent=1)
    print(f"OK {OUT_SENTENCES} | {len(sentences)} sentences | {sentences[0]['s']:.2f}-{sentences[-1]['e']:.2f}s | wav={total_sec:.6f}s")

    # Populate exact coordinates of the 3 POV segments
    pov_segments = []
    for pdef in pov_defs:
        s_i, e_i = pdef["sentenceRange"]
        cs_i, ce_i = pdef["contextSentenceRange"]
        st_s = sentences[s_i]["s"]
        en_s = sentences[e_i]["e"]
        cst_s = sentences[cs_i]["s"]
        cen_s = sentences[ce_i]["e"]
        pov_segments.append({
            "id": pdef["id"],
            "index": pdef["index"],
            "title": pdef["title"],
            "section": pdef["section"],
            "sentenceRange": [s_i, e_i],
            "startSec": st_s,
            "endSec": en_s,
            "durationSec": round(en_s - st_s, 2),
            "startFrame30": int(round(st_s * FPS)),
            "endFrame30": int(round(en_s * FPS)),
            "durationFrames30": int(round((en_s - st_s) * FPS)),
            "contextSentenceRange": [cs_i, ce_i],
            "contextStartSec": cst_s,
            "contextEndSec": cen_s,
            "contextStartFrame30": int(round(cst_s * FPS)),
            "contextEndFrame30": int(round(cen_s * FPS)),
            "sentences": [
                {"index": k, "s": sentences[k]["s"], "e": sentences[k]["e"], "t": sentences[k]["t"]}
                for k in range(s_i, e_i + 1)
            ],
            "notes": pdef["notes"],
        })

    # Chapters
    chapters = [
        {
            "id": "ACT1_COLDWAR_DOC",
            "title": "Hồi 1 · Kurgan 1950, khung Ilizarov, ngày khai giảng & POV 1 (Cánh cửa thép)",
            "sentenceRange": [0, 15],
        },
        {
            "id": "ACT2_CLINICAL_GROWTH",
            "title": "Hồi 2 · Object 19-017, nhịp xoay 4 mốc giờ, Object 19-007, cột đo 2m91, 3 bình & vạch bút chì",
            "sentenceRange": [16, 62],
        },
        {
            "id": "ACT3_FIELD_TESTS",
            "title": "Hồi 3 · Mệnh lệnh mật 19-017, xe buýt Bus 19 (POV 2) & 5 bài kiểm tra thực địa",
            "sentenceRange": [63, 108],
        },
        {
            "id": "ACT4_MIDNIGHT_SHIFT",
            "title": "Hồi 4 · Ca trực nửa đêm 0h (POV 3), bàn tay bọc thép & biên bản 12/4 điều chuyển",
            "sentenceRange": [109, 129],
        },
        {
            "id": "ACT5_BUREAUCRACY_OUTRO",
            "title": "Hồi 5 · Cú ngoặt truyện tranh $12 New York, bi kịch quan liêu & hành lang đèn chớp tắt",
            "sentenceRange": [130, 156],
        },
    ]
    for ch in chapters:
        s_i, e_i = ch["sentenceRange"]
        ch["startSec"] = sentences[s_i]["s"]
        ch["endSec"] = sentences[e_i]["e"]
        ch["startFrame30"] = int(round(ch["startSec"] * FPS))
        ch["endFrame30"] = int(round(ch["endSec"] * FPS))

    # Scan 5 EN clips (clean & vhs)
    en_whisper = json.load(open(WHISPER_EN, encoding="utf-8")) if os.path.exists(WHISPER_EN) else {}
    en_placement = {
        "EN_01": {
            "section": "Cold Open / Hồi 1 · Object 19-017",
            "suggestedVoiceAnchorSec": 0.0,
            "note": "Mở Cold Open trước giọng Việt (0.00s) hoặc đầu Hồi 2 sau PAUSE_02 (105.81s)",
        },
        "EN_02": {
            "section": "Hồi 2 · Mốc 2m91 & túi 3 bình qua mặt nạ",
            "suggestedVoiceAnchorSec": round((sentences[44]["e"] + sentences[45]["s"]) / 2.0, 2),
            "note": "Chèn giữa câu 44 (vạch bút chì chạm trần) và câu 45 (tuổi 15, không tháo mặt nạ & túi 3 bình)",
        },
        "EN_03": {
            "section": "Hồi 3 · Mệnh lệnh mật 19-017 & 5 bài thử nghiệm thực địa",
            "suggestedVoiceAnchorSec": round((sentences[62]["e"] + sentences[63]["s"]) / 2.0, 2),
            "note": "Chèn đầu Hồi 3 (giữa câu 62 và câu 63) hoặc ngay trước chuỗi 5 bài kiểm tra (giữa câu 93 và câu 94 @ 510.46s)",
        },
        "EN_04": {
            "section": "Hồi 4 · Cảnh báo ca trực 0h không có người mẹ",
            "suggestedVoiceAnchorSec": round((sentences[108]["e"] + sentences[109]["s"]) / 2.0, 2),
            "note": "Chèn ngay đầu Hồi 4 trước câu 109 ('ca trực nửa đêm lúc 0 giờ')",
        },
        "EN_05": {
            "section": "Hồi 4 -> Hồi 5 · Biên bản sự cố 12/4 điều chuyển",
            "suggestedVoiceAnchorSec": round((sentences[129]["e"] + sentences[130]["s"]) / 2.0, 2),
            "note": "Chèn sau câu 129 (con dấu đỏ điều chuyển 8/12 người) và trước cú ngoặt truyện tranh $12 câu 130",
        },
    }
    en_clips = {}
    for i_en in range(1, 6):
        key = f"EN_0{i_en}"
        p_clean = os.path.join(EN_DIR, f"Institute19_Rostik_{key}_clean.wav")
        p_vhs = os.path.join(EN_DIR, f"Institute19_Rostik_{key}_vhs.wav")
        d_clean, sr_c, ch_c = probe_audio(p_clean)
        d_vhs, sr_v, ch_v = probe_audio(p_vhs)
        assert abs(d_clean - d_vhs) < 0.01, (key, d_clean, d_vhs)
        segs_cleaned = [
            {"s": x["s"], "e": x["e"], "text": clean_en_text(x["text"])}
            for x in en_whisper.get(key, [])
        ]
        en_clips[key] = {
            "cleanFile": f"Rostik/Institute19_Rostik_EN_clip/Institute19_Rostik_{key}_clean.wav",
            "vhsFile": f"Rostik/Institute19_Rostik_EN_clip/Institute19_Rostik_{key}_vhs.wav",
            "durationSec": round(d_vhs, 6),
            "frames30": int(math.ceil(d_vhs * FPS)),
            "sampleRate": sr_v,
            "channels": ch_v,
            "transcript": " ".join(x["text"] for x in segs_cleaned),
            "segments": segs_cleaned,
            "placement": en_placement[key],
        }

    # Scan 7 cues in public/Rostik/cues/
    cues_whisper = json.load(open(WHISPER_CUES, encoding="utf-8")) if os.path.exists(WHISPER_CUES) else {}
    cue_notes = {
        "cue_01_school.wav": {
            "pauseRef": "PAUSE_01",
            "section": "ACT1_COLDWAR_DOC",
            "transcriptEn": "Wait! No more kindergarten! I'm big now! Rostik, where are you going?",
            "usage": "Âm thanh ngày khai giảng bình thường cuối cùng của Rostik 11 tuổi tại PAUSE_01 (6.00s)",
        },
        "cue_02_stopped_talking.wav": {
            "pauseRef": "PAUSE_02",
            "section": "ACT1_COLDWAR_DOC",
            "transcriptEn": "He stopped talking yesterday. He only moans now. — Write that down. Does he still recognize you? — Yesterday he still did...",
            "usage": "Băng ghi âm phòng thí nghiệm báo Rostik đã ngừng nói chuyện (peak gốc -20.3 dB, cần bù gain khi mix) tại PAUSE_02 (9.50s)",
        },
        "cue_03_only_four.wav": {
            "pauseRef": "PAUSE_03",
            "section": "ACT2_CLINICAL_GROWTH",
            "transcriptEn": "Four turns. It's time. Shhh. Only four, sonny. Only four.",
            "usage": "Giọng người mẹ dỗ dành Rostik khi xoay 4 lượt cờ lê mỗi ngày tại PAUSE_03 (7.50s)",
        },
        "cue_04_measure_291.wav": {
            "pauseRef": "PAUSE_04",
            "section": "ACT2_CLINICAL_GROWTH",
            "transcriptEn": "Come on, big guy, let's measure you. Quiet, quiet, stand up. Two metres, 91.",
            "usage": "Nhân viên đo chiều cao Rostik tại cột bê tông đạt mốc 2m91 tại PAUSE_04 (9.50s)",
        },
        "cue_05_live_fire.wav": {
            "pauseRef": "PAUSE_05",
            "section": "ACT3_FIELD_TESTS",
            "transcriptEn": "The last line of the order read: Keep walking when hit. Fire!",
            "usage": "Khẩu lệnh bắn đạn thật & tiếng súng bài kiểm tra số 5 trên bãi tập tại PAUSE_05 (10.00s)",
        },
        "cue_06_midnight_rostik.wav": {
            "pauseRef": "PAUSE_06",
            "section": "ACT4_MIDNIGHT_SHIFT",
            "transcriptEn": "...Rostik?",
            "usage": "Khoảnh khắc ca trực nửa đêm 0h im ắng đầy ám ảnh + tiếng gọi khẽ '...Rostik?' (hero_sheet_B #21) tại PAUSE_06 (8.10s)",
        },
        "cue_07_ending_lamp.wav": {
            "pauseRef": "PAUSE_07",
            "section": "ACT5_BUREAUCRACY_OUTRO",
            "transcriptEn": "...be one millimetre taller. Last night, comrade, the lamp in the corridor outside his room began to flash again.",
            "usage": "Lời kết hành lang tối & ngọn đèn trần ngoài phòng Rostik chớp tắt trở lại tại PAUSE_07 (8.00s)",
        },
    }
    cues = []
    for p in sorted(glob.glob(os.path.join(CUES_DIR, "*.wav"))):
        name = os.path.basename(p)
        d, s_r, c_h = probe_audio(p)
        lufs_c, tp_c, mv_c = measure_lufs_and_peak(p)
        meta = cue_notes[name]
        w_raw = cues_whisper.get(name, {})
        cues.append({
            "name": name,
            "file": f"Rostik/cues/{name}",
            "durationSec": round(d, 6),
            "frames30": int(math.ceil(d * FPS)),
            "sampleRate": s_r,
            "channels": c_h,
            "lufs": lufs_c,
            "truePeakDb": tp_c,
            "maxVolumeDb": mv_c,
            "transcriptEn": meta["transcriptEn"],
            "whisperRaw": w_raw.get("text", "") if isinstance(w_raw, dict) else str(w_raw),
            "pauseRef": meta["pauseRef"],
            "optional": False,
            "section": meta["section"],
            "usage": meta["usage"],
        })

    # Scan 4 BGM tracks in public/Rostik/bgm/
    bgm_meta = {
        "bgm_r1_coldwar_doc.mp3": (
            "R1_COLDWAR_DOC",
            "Tài liệu y khoa Chiến tranh Lạnh 1950 — piano tối giản kiểu upright Liên Xô + dây cello/contrabass trầm lạnh (C minor)",
        ),
        "bgm_r2_clinical_growth.mp3": (
            "R2_CLINICAL_GROWTH",
            "Nhịp cơ khí cô lập — đồng hồ 60 BPM (4 mốc giờ xoay khung), tiếng tách vòng thép Ilizarov, pizzicato cello đều & viola lạnh (F minor)",
        ),
        "bgm_r3_field_tests.mp3": (
            "R3_FIELD_TESTS",
            "Căng thẳng quân sự/tình báo — ostinato cello 84 BPM, nhịp timpani/trống quân hành nén, kèn French horn/trombone trầm & gió thảo nguyên (F minor)",
        ),
        "bgm_r4_bureaucracy_tragedy.mp3": (
            "R4_BUREAUCRACY_TRAGEDY",
            "Cao trào ca trực 0h (dây trầm dồn dập + tremolo + hợp âm tối) rồi lắng xuống bi kịch quan liêu (piano tối giản + cello độc tấu + ù đèn hành lang, D minor)",
        ),
    }
    bgm_tracks = {}
    for fname, (tier_key, desc) in bgm_meta.items():
        p = os.path.join(BGM_DIR, fname)
        d, s_r, c_h = probe_audio(p)
        lufs, tp, mv = measure_lufs_and_peak(p)
        assert s_r == 48000 and c_h == 2
        assert lufs is not None and abs(lufs - (-18.0)) <= 0.25
        assert tp is not None and tp <= -1.5 and mv is not None and mv < 0.0
        bgm_tracks[tier_key] = {
            "file": f"Rostik/bgm/{fname}",
            "durationSec": round(d, 6),
            "frames30": int(math.ceil(d * FPS)),
            "sampleRate": s_r,
            "channels": c_h,
            "lufs": lufs,
            "truePeakDb": tp,
            "maxVolumeDb": mv,
            "clipping": False,
            "seamlessLoop": True,
            "description": desc,
        }

    # Hero sheets reference audit (4x3 grid = 12 frames each)
    hero_sheets = {}
    sheet_frames = {
        "hero_sheet_A.jpg": [
            "01_first_day_school", "02_civil_defence_mask", "03_chained_turn", "04_xray_ilizarov",
            "05_diagram_turn", "06_timetable_doc", "07_corner_sit", "08_measure_height",
            "09_strapped_table", "10_diagram_3bottles", "11_mother_bench", "12_chalk_tanks",
        ],
        "hero_sheet_B.jpg": [
            "13_intel_report", "14_order_19017", "15_height_compare", "16_bus_escape",
            "17_river_crossing", "18_gas_chamber", "19_live_fire", "20_test_passed",
            "21_midnight_hand", "22_transferred_stamp", "23_comic_book", "24_corridor_crawl",
        ],
    }
    for fname, frames in sheet_frames.items():
        p = os.path.join(REFS_DIR, fname)
        im = Image.open(p)
        hero_sheets[fname] = {
            "file": f"refs/rostik/{fname}",
            "width": im.size[0],
            "height": im.size[1],
            "grid": "4x3",
            "frameCount": len(frames),
            "frames": frames,
        }

    # 4-tier bgmTierMap aligned strictly to narrative chapter boundaries & pauses
    t_r2 = pauses[1]["endSec"]                                           # 105.81s (right after PAUSE_02)
    t_r3 = round((sentences[62]["e"] + sentences[63]["s"]) / 2.0, 2)     # 356.56s (start of intel report / order 19-017)
    t_r4 = round((sentences[108]["e"] + sentences[109]["s"]) / 2.0, 2)   # 602.23s (start of 00:00 midnight shift & POV 3)

    bgm_tier_map = [
        {
            "fromSec": 0.0,
            "toSec": t_r2,
            "tier": "R1_COLDWAR_DOC",
            "section": "Hồi 1 · Kurgan 1950, khung Ilizarov, ngày khai giảng & POV 1 (Cánh cửa thép)",
            "sentenceRange": [0, 15],
            "crossfadeSec": 2.0,
            "reason": "Trầm lắng, lạnh kiểu phim tài liệu y khoa 1950 (piano tối giản + dây trầm) xuyên suốt mở đầu Kurgan, PAUSE_01 (khai giảng), POV 1 (đẩy cửa thép + đèn pin) tới PAUSE_02",
        },
        {
            "fromSec": t_r2,
            "toSec": t_r3,
            "tier": "R2_CLINICAL_GROWTH",
            "section": "Hồi 2 · Nhịp xoay 4 mốc giờ, cô lập, cột đo 2m91, 3 bình & vạch bút chì",
            "sentenceRange": [16, 62],
            "crossfadeSec": 2.0,
            "reason": "Nhịp cơ khí 60 BPM lạnh lẽo (đồng hồ 4 mốc giờ 6h/12h/18h/0h, Object 19-007, PAUSE_03-04, vạch bút chì chạm trần, túi 3 bình & vẽ xe tăng bằng phấn)",
        },
        {
            "fromSec": t_r3,
            "toSec": t_r4,
            "tier": "R3_FIELD_TESTS",
            "section": "Hồi 3 · Mệnh lệnh mật 19-017, Bus 19 bỏ trốn (POV 2) & 5 bài kiểm tra thực địa",
            "sentenceRange": [63, 108],
            "crossfadeSec": 2.0,
            "reason": "Căng thẳng quân sự/tình báo 84 BPM xuyên suốt báo cáo tối mật, chuyến xe buýt đêm Bus 19 (POV 2), mất dần tiếng nói & 5 bài kiểm tra thực địa tới PAUSE_05 (đạn thật)",
        },
        {
            "fromSec": t_r4,
            "toSec": round(total_sec, 2),
            "tier": "R4_BUREAUCRACY_TRAGEDY",
            "section": "Hồi 4–5 · Ca trực 0h (POV 3), biên bản 12/4, truyện tranh $12 & hành lang đèn chớp tắt",
            "sentenceRange": [109, 156],
            "crossfadeSec": 2.2,
            "reason": "Mở bằng áp lực tột độ cho ca 0h (POV 3 & PAUSE_06) rồi lắng sâu thành bi kịch quan liêu (biên bản điều chuyển, truyện tranh $12 New York & PAUSE_07 đèn hành lang kết)",
        },
    ]
    for seg in bgm_tier_map:
        seg["fromFrame30"] = int(round(seg["fromSec"] * FPS))
        seg["toFrame30"] = int(round(seg["toSec"] * FPS))

    manifest = {
        "episode": "Institute19Rostik",
        "slug": "rostik",
        "title": "Viện Nghiên cứu 19 · Hồ sơ Object 19-017 (Rostik)",
        "fps": FPS,
        "mainVoice": {
            "file": "Rostik/KetQua_Institute19_Rostik_V15_FIXED_slow.wav",
            "durationSec": round(total_sec, 6),
            "frames30": total_frames,
            "sampleRate": main_sr,
            "channels": main_ch,
            "lufs": main_lufs,
            "truePeakDb": main_tp,
            "maxVolumeDb": main_mv,
            "sentenceCount": len(sentences),
            "speechStartSec": sentences[0]["s"],
            "speechEndSec": sentences[-1]["e"],
            "boundaryAudit": {
                "hopMs": 5,
                "clippedPre": clipped_pre,
                "clippedPost": clipped_post,
                "strandedGaps": len(stranded_gaps),
            },
        },
        "heroSheets": hero_sheets,
        "chapters": chapters,
        "pauses": pauses,
        "povSegments": pov_segments,
        "enClips": en_clips,
        "cues": cues,
        "bgmTracks": bgm_tracks,
        "bgmTierMap": bgm_tier_map,
    }

    with open(OUT_MANIFEST, "w", encoding="utf-8", newline="\n") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(
        f"OK {OUT_MANIFEST} | pauses={len(pauses)} | povs={len(pov_segments)} | "
        f"enClips={len(en_clips)} | cues={len(cues)} | bgm={len(bgm_tracks)}"
    )
    print("\n--- 7 PAUSES (1-TO-1 CUES) ---")
    for p in pauses:
        print(
            f"  {p['id']} [{p['section']}] {p['startSec']:6.2f}..{p['endSec']:6.2f}s "
            f"(dur={p['durationSec']:.2f}s, f={p['startFrame30']}..{p['endFrame30']}) | cue={p['suggestedCue']}"
        )
    print("\n--- 3 POV SEGMENTS ---")
    for pv in pov_segments:
        print(
            f"  {pv['id']} sents={pv['sentenceRange']} {pv['startSec']:6.2f}..{pv['endSec']:6.2f}s "
            f"(dur={pv['durationSec']:.2f}s, f={pv['startFrame30']}..{pv['endFrame30']}) | {pv['title']}"
        )


if __name__ == "__main__":
    main()
