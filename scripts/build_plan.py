#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Sinh planRostik.ts — bản đồ toàn phim INSTITUTE 19 · Hồ sơ Object 19-017 (Rostik).

Nguồn: sentences_rostik.json (157 câu, đánh số 0..156 như manifest) + audio_manifest_rostik.json + chính WAV giọng (đo RMS).
Giọng Việt KHÔNG BAO GIỜ bị đè hay cắt lẹm:
  · Mỗi điểm tách được dò trực tiếp trên waveform: khoảng lặng dài nhất (< −50 dBFS) giữa hai câu, điểm tách nằm gọn bên trong
    (cách đuôi câu trước ≥ 2 f, cách đầu câu sau ≥ 3 f), đo lại RMS hai phía rồi assert. Lẹm là script dừng.
  · 7 cue thoại gốc phát TRỌN VẸN trong 7 PAUSE (giãn đúng phần thiếu) · EN_01 = Cold Open · EN_02..EN_05 trong khoảng ngắt riêng.
  · 3 đoạn POV có thêm nhịp thở (chỉ SFX, không giọng) · 4 thẻ hồi.
Chạy:  python src/rostik/build_plan_rostik.py [--report out/check/rostik_act1/audit_waveform.json]
"""
import json
import math
import os
import sys
import wave
from array import array

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', '..', 'public')
FPS = 30
S = json.load(open(os.path.join(HERE, 'sentences_rostik.json'), encoding='utf-8'))
M = json.load(open(os.path.join(HERE, 'audio_manifest_rostik.json'), encoding='utf-8'))
VOICE_FRAMES = M['mainVoice']['frames30']
EN = M['enClips']
CUE = {c['name'].replace('.wav', ''): c for c in M['cues']}

_w = wave.open(os.path.join(PUB, M['mainVoice']['file']))
SR = _w.getframerate()
assert _w.getsampwidth() == 2 and _w.getnchannels() == 1, 'giọng phải là PCM16 mono'
PCM = array('h')
PCM.frombytes(_w.readframes(_w.getnframes()))
WIN = SR // 200
QUIET = -50.0


def rms_db(a, b):
    seg = PCM[max(0, a):min(len(PCM), b)]
    if not len(seg):
        return -140.0
    return max(-140.0, 20 * math.log10(math.sqrt(sum(v * v for v in seg) / len(seg)) / 32768 + 1e-7))


def quiet_run(i):
    """khoảng lặng dài nhất giữa câu i và i+1 → (giây đầu, giây cuối)"""
    a, b = int((S[i]['e'] - 0.35) * SR) // WIN, int((S[i + 1]['s'] + 0.35) * SR) // WIN
    best, cur = (0, 0), 0
    for k in range(a, b):
        cur = cur + 1 if rms_db(k * WIN, (k + 1) * WIN) < QUIET else 0
        if cur > best[0]:
            best = (cur, k + 1)
    return (best[1] - best[0]) * WIN / SR, best[1] * WIN / SR


def fr(sec):
    return int(round(sec * FPS))


audit, breaks = [], []


def cut_after(i, tag):
    q0, q1 = quiet_run(i)
    lo, hi = math.ceil(q0 * FPS + 2), math.floor(q1 * FPS - 3)
    assert lo <= hi, (tag, i, q0, q1)
    vf = min(hi, max(lo, int(round((lo + hi) / 2)))) if (q1 - q0) < 1.0 else min(hi, lo + 3)
    c = vf * SR // FPS
    pre, post = rms_db(c - 2 * SR // FPS, c), rms_db(c, c + 3 * SR // FPS)
    audit.append({'break': tag, 'sentence_before': i, 'vf': vf, 'sec': round(vf / FPS, 3), 'quiet_from': round(q0, 3), 'quiet_to': round(q1, 3),
                  'tail_margin_ms': round((vf / FPS - q0) * 1000), 'head_margin_ms': round((q1 - vf / FPS) * 1000),
                  'rms_2f_before_db': round(pre, 1), 'rms_3f_after_db': round(post, 1),
                  'prev_ends_with': ' '.join(S[i]['t'].split()[-4:]), 'next_starts_with': ' '.join(S[i + 1]['t'].split()[:4])})
    assert pre < QUIET and post < QUIET, ('LẸM CHỮ', audit[-1])
    return vf, fr(q1)


def add_break(key, after, items, ins=None, tail=14):
    """items: (kind, key, offset, frames). ins=None → chèn vừa đủ để mọi thứ phát trọn"""
    vf, nxt = cut_after(after, key)
    remain = nxt - vf
    need = (max(o + n for (_, _, o, n) in items) + tail) if items else 0
    breaks.append({'key': key, 'vf': vf, 'ins': ins if ins is not None else max(need - remain, 0), 'items': items, 'remain': remain, 'after': after})


def cf(k):
    return CUE[k]['frames30']


def en(k):
    return EN[k]['frames30']


# ───────────── 7 CUE GỐC · 4 BĂNG EN · THẺ HỒI · NHỊP THỞ POV ─────────────
CARD = 112  # thẻ hồi 3,7 s
add_break('B_CUE01', 5, [('cue', 'cue_01_school', 16, cf('cue_01_school'))], tail=20)
add_break('B_POV1A', 9, [('breath', 'POV1A', 0, 84)], ins=84)      # tay đặt lên cửa thép, hít vào
add_break('B_POV1B', 10, [('breath', 'POV1B', 0, 96)], ins=96)     # cửa mở, bản lề rít + thở
add_break('B_POV1C', 12, [('breath', 'POV1C', 0, 120)], ins=120)     # ngửa cổ nhìn hai tròng kính, tiếng van mặt nạ
c2 = cf('cue_02_stopped_talking')
add_break('B_CUE02', 15, [('cue', 'cue_02_stopped_talking', 14, c2), ('card', 'CARD2', 14 + c2 + 10, CARD)], tail=2)
add_break('B_CUE03', 31, [('cue', 'cue_03_only_four', 14, cf('cue_03_only_four'))], tail=24)
add_break('B_CUE04', 37, [('cue', 'cue_04_measure_291', 12, cf('cue_04_measure_291'))], tail=24)
add_break('B_EN02', 44, [('en', 'EN_02', 14, en('EN_02'))], tail=16)
add_break('B_EN03', 62, [('card', 'CARD3', 26, CARD), ('en', 'EN_03', 26 + CARD + 12, en('EN_03'))], tail=16)
add_break('B_POV2A', 84, [('breath', 'POV2A', 0, 108)], ins=108)
add_break('B_POV2B', 86, [('breath', 'POV2B', 0, 108)], ins=108)
add_break('B_CUE05', 101, [('cue', 'cue_05_live_fire', 14, cf('cue_05_live_fire'))], tail=24)
add_break('B_EN04', 108, [('card', 'CARD4', 14, CARD), ('en', 'EN_04', 14 + CARD + 12, en('EN_04'))], tail=16)
add_break('B_POV3A', 113, [('breath', 'POV3A', 0, 108)], ins=108)
add_break('B_POV3B', 117, [('breath', 'POV3B', 0, 108)], ins=108)
add_break('B_CUE06', 119, [('cue', 'cue_06_midnight_rostik', 14, cf('cue_06_midnight_rostik'))], tail=24)
add_break('B_EN05', 129, [('en', 'EN_05', 14, en('EN_05')), ('card', 'CARD5', 14 + en('EN_05') + 12, CARD)], tail=2)
add_break('B_CUE07', 151, [('cue', 'cue_07_ending_lamp', 14, cf('cue_07_ending_lamp'))], tail=30)
breaks.sort(key=lambda b: b['vf'])
audit.sort(key=lambda a: a['vf'])
TAIL_END = 210  # đèn hành lang tắt hẳn


def v2t(vf):
    return vf + sum(b['ins'] for b in breaks if vf >= b['vf'])


def gap_start(b):
    return b['vf'] + sum(x['ins'] for x in breaks if x['vf'] < b['vf'])


def bp(key):
    return next(b for b in breaks if b['key'] == key)


MAIN_TOTAL = VOICE_FRAMES + sum(b['ins'] for b in breaks) + TAIL_END
COLD_EN_AT = 44
COLD_OPEN = COLD_EN_AT + en('EN_01') + 10 + 120
placed, cards, breaths = [], {}, {}
CUE_GAIN = {'cue_01_school': 4.6, 'cue_02_stopped_talking': 4.8, 'cue_03_only_four': 4.2, 'cue_04_measure_291': 3.6,
            'cue_05_live_fire': 1.15, 'cue_06_midnight_rostik': 2.1, 'cue_07_ending_lamp': 1.25}
# cue thu rất nhỏ (−30…−39 LUFS): nhân lên; đoạn đầu có tiếng va mạnh thì ghìm riêng [giây, hệ số nhân thêm]
CUE_ENV = {'cue_02_stopped_talking': [[0.0, 0.55], [1.4, 0.55], [1.8, 1.0]], 'cue_04_measure_291': [[0.0, 0.3], [0.55, 0.3], [0.85, 1.0]],
           'cue_06_midnight_rostik': [[0.0, 0.8], [0.3, 0.8], [0.5, 1.0]]}
for b in breaks:
    g = gap_start(b)
    for (kind, key, off, n) in b['items']:
        if kind == 'card':
            cards[key] = (g + off, n)
        elif kind == 'breath':
            breaths[key] = (g, b['ins'] + b['remain'])
        else:
            placed.append({'kind': kind, 'key': key, 'at': g + off, 'frames': n, 'gain': 0.85 if kind == 'en' else CUE_GAIN[key]})
placed.sort(key=lambda x: x['at'])

# ───────────── CẢNH: (id, hồi, câu đầu, câu cuối, nhãn, dòng địa điểm HUD) ─────────────
K50, SCH, WARD, FILE_, DIAG, HALL = 'KURGAN · 1950', 'SCHOOL · SEPTEMBER 1', 'WARD 017', 'ARCHIVE · FILE COPY', 'TECHNICAL SHEET', 'CORRIDOR B'
SC = [
    ('A1_01', 1, 0, 0, 'Kurgan 1950 · bệnh viện gạch trong tuyết', K50),
    ('A1_02', 1, 1, 1, 'Hộp đèn X-quang · khung vòng Ilizarov (#04)', K50),
    ('A1_03', 1, 2, 2, 'Sơ đồ đai ốc 0,25 mm × 4 = 1 mm/ngày (#05)', DIAG),
    ('A1_04', 1, 3, 3, 'Tờ phương pháp y khoa bị đóng dấu mật', FILE_),
    ('A1_05', 1, 4, 4, 'Bìa hồ sơ 19-017 mở ra', FILE_),
    ('A1_06', 1, 5, 5, 'Tấm ảnh khai giảng kẹp trong hồ sơ', FILE_),
    ('CUE', 'cue_01_school', 'A1_07', 1, 'Sân trường ngày khai giảng (#01) · cue_01', SCH),
    ('A1_08', 1, 6, 6, 'Rostik 11 tuổi ôm bó hoa', SCH),
    ('A1_09', 1, 7, 7, 'Lớp CIVIL DEFENCE · cậu khoe mặt nạ (#02)', 'CIVIL DEFENCE CLASS'),
    ('A1_10', 1, 8, 8, 'Nhắm mắt · POV đi tới cánh cửa thép', HALL),
    ('A1_11', 1, 9, 9, 'POV · bóng đèn vàng, bàn tay đặt lên tay nắm', HALL),
    ('A1_12', 1, 10, 10, 'POV 1 · đẩy cánh cửa thép gỉ', WARD),
    ('A1_13', 1, 11, 11, 'POV 1 · đèn pin lia từ sàn gạch lên', WARD),
    ('A1_14', 1, 12, 12, 'POV 1 · ngửa cổ nhìn hai tròng kính', WARD),
    ('A1_15', 1, 13, 13, 'Người mẹ áo blouse, cờ lê trong tay', WARD),
    ('A1_16', 1, 14, 14, 'Toàn cảnh: 4 sợi xích, gần 3 m (#03)', WARD),
    ('A1_17', 1, 15, 15, 'Hai tròng kính mờ đục', WARD),
    ('CUE', 'cue_02_stopped_talking', 'A1_18', 1, 'Máy ghi âm cuộn · cue_02', 'TAPE 017-A'),
    ('CARD', 'CARD2', 'A2_00', 2, 'Thẻ Hồi 2', ''),
    ('A2_01', 2, 16, 16, 'Phiếu hồ sơ: hai tấm ảnh, một cái tên', FILE_),
    ('A2_02', 2, 17, 17, 'Đồng hồ tường gõ nhịp', WARD),
    ('A2_03', 2, 18, 18, 'Tờ TIMETABLE. OBJECT 19-017 (#06)', FILE_),
    ('A2_04', 2, 19, 19, 'Sơ đồ: khe hở 0,25 mm', DIAG),
    ('A2_05', 2, 20, 20, 'Sơ đồ: 4 lượt cộng dồn = 1 mm', DIAG),
    ('A2_06', 2, 21, 21, 'Phòng phim X-quang · bóng bác sĩ trước hộp đèn', 'KURGAN · CLINICAL RECORD'),
    ('A2_07', 2, 22, 22, 'Sơ đồ: ứng xuất căng', DIAG),
    ('A2_08', 2, 23, 23, 'Sơ đồ: điểm dừng 5–8 cm', DIAG),
    ('A2_09', 2, 24, 24, 'Sơ đồ: cơ · thần kinh · mạch máu', DIAG),
    ('A2_10', 2, 25, 25, 'Sơ đồ: kim đo lực căng vượt vạch', DIAG),
    ('A2_11', 2, 26, 26, 'Bàn pha chế: chai chế phẩm', 'LABORATORY 7'),
    ('A2_12', 2, 27, 27, 'Cánh cửa hầm tròn của Object 19-007', 'VAULT · OBJECT 19-007'),
    ('A2_13', 2, 28, 28, 'Sơ đồ: khe xương hoá cứng trước lượt sau', DIAG),
    ('A2_14', 2, 29, 29, 'Bàn tay nhấc chiếc cờ lê', WARD),
    ('A2_15', 2, 30, 30, 'Khuyên tường, xích căng và đồng hồ', WARD),
    ('A2_16', 2, 31, 31, 'Người mẹ và 3 mốc giờ ban ngày', WARD),
    ('CUE', 'cue_03_only_four', 'A2_17', 2, 'Bàn tay mẹ trong bàn tay bọc găng · cue_03', WARD),
    ('A2_18', 2, 32, 32, 'POV · cúi xuống ô cửa quan sát', HALL),
    ('A2_19', 2, 33, 33, 'Xích rơi xuống nền gạch', WARD),
    ('A2_20', 2, 34, 34, 'Qua ô cửa: ngồi bó gối trong góc (#07)', WARD),
    ('A2_21', 2, 35, 35, 'Hai tròng kính lóe sáng', WARD),
    ('A2_22', 2, 36, 36, 'Cậu bé 1m42 bên cột bê tông', 'MEASURING HALL'),
    ('A2_23', 2, 37, 37, 'Mỗi tuần một lần ra cột đo', 'MEASURING HALL'),
    ('CUE', 'cue_04_measure_291', 'A2_24', 2, 'Đứng ghế đo: “Two metres, 91” (#08) · cue_04', 'MEASURING HALL'),
    ('A2_25', 2, 38, 38, 'Sổ bìa xanh: +30 cm, +34 cm', 'GREEN LEDGER'),
    ('A2_26', 2, 39, 39, 'POV ngước từ 1m42 lên 2m91', 'MEASURING HALL'),
    ('A2_27', 2, 40, 40, 'Người mẹ trước khung cửa gỗ', "MOTHER'S ROOM"),
    ('A2_28', 2, 41, 41, 'Gian bếp cũ · chiếc khung cửa', 'THE OLD KITCHEN'),
    ('A2_29', 2, 42, 42, 'Bàn tay vạch bút chì lên gỗ', "MOTHER'S ROOM"),
    ('A2_30', 2, 43, 43, 'Vạch chì chạm đỉnh khung cửa', "MOTHER'S ROOM"),
    ('A2_31', 2, 44, 44, 'Vạch tiếp lên mảng tường phía trên', "MOTHER'S ROOM"),
    ('EN', 'EN_02', 'A2_32', 2, 'Phiếu MEDICAL LOG · EN_02', FILE_),
    ('A2_33', 2, 45, 45, 'Tuổi 15 · chiếc mặt nạ không bao giờ tháo', WARD),
    ('A2_34', 2, 46, 46, 'Chiếc túi vải bên hông', WARD),
    ('A2_35', 2, 47, 48, 'Sơ đồ 3 bình nối chung một ống (#10)', DIAG),
    ('A2_36', 2, 49, 50, 'Ba bình: khí, chế phẩm, cháo sữa', DIAG),
    ('A2_37', 2, 51, 52, 'Bếp Viện: những can cháo sữa', 'KITCHEN BLOCK'),
    ('A2_38', 2, 53, 53, '06:00 · nằm bàn sắt, mẹ thay bình (#09)', WARD),
    ('A2_39', 2, 54, 54, 'Sơ đồ: 3 bình cạn dần', DIAG),
    ('A2_40', 2, 55, 55, '09:00 · chiếc bồn tắm quá nhỏ', 'WASH ROOM'),
    ('A2_41', 2, 56, 56, 'Vòi cứu hỏa', 'WASH ROOM'),
    ('A2_42', 2, 57, 58, 'Mẹ ngồi ghế băng hành lang (#11)', HALL),
    ('A2_43', 2, 59, 60, 'POV · cánh cửa đóng kín', HALL),
    ('A2_44', 2, 61, 61, 'Bàn tay găng nhặt viên phấn', WARD),
    ('A2_45', 2, 62, 62, 'Xe tăng và máy bay trên tường gạch (#12)', WARD),
    ('CARD', 'CARD3', 'A3_00', 3, 'Thẻ Hồi 3', ''),
    ('EN', 'EN_03', 'A3_01', 3, 'Băng EN_03', FILE_),
    ('A3_02', 3, 63, 73, 'Báo cáo tình báo & mệnh lệnh 19-017 (#13–#15)', FILE_),
    ('A3_03', 3, 74, 86, 'Chuyến xe buýt đêm · POV 2 (#16)', 'BUS 19'),
    ('A3_04', 3, 87, 101, 'Bài kiểm tra thực địa (#17, #18)', 'TEST RANGE'),
    ('CUE', 'cue_05_live_fire', 'A3_05', 3, 'Bãi tập · cue_05 (#19)', 'TEST RANGE'),
    ('A3_06', 3, 102, 108, 'Biên bản PASSED (#20)', FILE_),
    ('CARD', 'CARD4', 'A4_00', 4, 'Thẻ Hồi 4', ''),
    ('EN', 'EN_04', 'A4_01', 4, 'Băng EN_04', WARD),
    ('A4_02', 4, 109, 119, 'Ca trực 0 giờ · POV 3', WARD),
    ('CUE', 'cue_06_midnight_rostik', 'A4_03', 4, '“...Rostik?” · cue_06 (#21)', WARD),
    ('A4_04', 4, 120, 129, 'Biên bản TRANSFERRED (#22)', FILE_),
    ('EN', 'EN_05', 'A5_01', 5, 'Băng EN_05', FILE_),
    ('CARD', 'CARD5', 'A5_00', 5, 'Thẻ Hồi 5', ''),
    ('A5_02', 5, 130, 151, 'Cuốn truyện tranh 12 đô la (#23)', 'NEW YORK · $12'),
    ('CUE', 'cue_07_ending_lamp', 'A5_03', 5, 'Ngọn đèn hành lang · cue_07 (#24)', HALL),
    ('A5_04', 5, 152, 156, 'Lời kết', HALL),
]
_n = 0
for row in SC:
    if row[0] not in ('EN', 'CUE', 'CARD'):
        assert row[2] == _n, row
        _n = row[3] + 1
assert _n == len(S)

PL = {p['key']: p for p in placed}
out = []
for row in SC:
    if row[0] in ('EN', 'CUE'):
        p = PL[row[1]]
        out.append({'id': row[2], 'act': row[3], 'label': row[4], 'slug': row[5], 's0': -1, 's1': -1, 'media': row[1], 'start': p['at'] - 8, 'end': p['at'] + p['frames'] + 8})
    elif row[0] == 'CARD':
        a, n = cards[row[1]]
        out.append({'id': row[2], 'act': row[3], 'label': row[4], 'slug': row[5], 's0': -1, 's1': -1, 'media': None, 'start': a - 2, 'end': a + n + 2})
    else:
        out.append({'id': row[0], 'act': row[1], 'label': row[4], 'slug': row[5], 's0': row[2], 's1': row[3], 'media': None, 'a': v2t(fr(S[row[2]]['s'])), 'b': v2t(fr(S[row[3]]['e']))})
starts = []
for i, o in enumerate(out):
    if i == 0:
        starts.append(0)
    elif 'start' in o:
        starts.append(o['start'])
    elif 'start' in out[i - 1]:
        starts.append(out[i - 1]['end'])
    else:
        g0, g1 = out[i - 1]['b'], o['a']
        cut = int(g0 + (g1 - g0) * 0.6)
        # nhịp thở POV thuộc trọn về cảnh TRƯỚC (hành động tiếp diễn trong im lặng)
        for (at, n) in breaths.values():
            if g0 - 6 <= at < g1:
                cut = g1 - 4
        starts.append(cut)
for i, o in enumerate(out):
    o['startFrame'] = starts[i]
    o['endFrame'] = starts[i + 1] if i + 1 < len(out) else MAIN_TOTAL
for a, b in zip(out, out[1:]):
    assert a['endFrame'] == b['startFrame'] and a['endFrame'] - a['startFrame'] > 20, (a['id'], b['id'], a['startFrame'], a['endFrame'])

VI = [(v2t(fr(x['s'])), v2t(fr(x['e'])), i) for i, x in enumerate(S)]
for p in placed:
    for (a, b, i) in VI:
        assert p['at'] + p['frames'] <= a + 1 or p['at'] >= b - 1, ('đè giọng', p, i, a, b)

# ───────────── BGM ─────────────
TIER = [(0, 'R1_COLDWAR_DOC', 0), (cards['CARD2'][0] - 20, 'R2_CLINICAL_GROWTH', 60), (cards['CARD3'][0] - 20, 'R3_FIELD_TESTS', 60), (cards['CARD4'][0] - 14, 'R4_BUREAUCRACY_TRAGEDY', 66)]
bgm = []
for i, (a, t, fin) in enumerate(TIER):
    last = i + 1 == len(TIER)
    b, nf = (MAIN_TOTAL, 90) if last else (TIER[i + 1][0], TIER[i + 1][2])
    bgm.append({'tier': t, 'from': a, 'to': b if last else b + nf, 'fadeIn': fin, 'fadeOut': nf})
TOT = COLD_OPEN + MAIN_TOTAL
assert 990 <= TOT / FPS <= 1020, ('tổng thời lượng phải 16:30–17:00', TOT / FPS)


def js(x):
    return json.dumps(x, ensure_ascii=False)


L = []
w = L.append
w('/* AUTO-GENERATED bởi src/rostik/build_plan_rostik.py — KHÔNG sửa tay số frame: sửa script rồi chạy lại.')
w(' * INSTITUTE 19 · HỒ SƠ OBJECT 19-017 (ROSTIK) — bản đồ toàn phim 5 hồi')
w(f" * Giọng {M['mainVoice']['durationSec']:.3f} s · {len(S)} câu (0..{len(S) - 1}) · tách {len(breaks) + 1} đoạn, mọi điểm tách nằm trong khoảng lặng < {QUIET:.0f} dBFS đo trên waveform.")
w(f' * Cold Open {COLD_OPEN} f + phim chính {MAIN_TOTAL} f = {TOT} f ({TOT // 30 // 60}:{TOT // 30 % 60:02d}). */')
w('')
w(f'export const ROSTIK_FPS = {FPS};')
w(f"export const ROSTIK_VOICE = {js(M['mainVoice']['file'])};")
w(f'export const ROSTIK_VOICE_FRAMES = {VOICE_FRAMES};')
w(f'export const ROSTIK_COLD_OPEN_FRAMES = {COLD_OPEN};')
w(f'export const ROSTIK_COLD_EN_AT = {COLD_EN_AT};')
w(f'export const ROSTIK_TOTAL_FRAMES = {MAIN_TOTAL};')
w(f'export const ROSTIK_DURATION = {TOT};')
w('')
w("export type RostikEnId = 'EN_01' | 'EN_02' | 'EN_03' | 'EN_04' | 'EN_05';")
w('export type RostikAct = 1 | 2 | 3 | 4 | 5;')
w("export type RostikBgmTier = 'R1_COLDWAR_DOC' | 'R2_CLINICAL_GROWTH' | 'R3_FIELD_TESTS' | 'R4_BUREAUCRACY_TRAGEDY';")
w('export const ROSTIK_BGM_TRACKS: Record<RostikBgmTier, string> = {')
for k, v in M['bgmTracks'].items():
    w(f"  {k}: {js(v['file'])},")
w('};')
w('export const ROSTIK_EN_FILE: Record<RostikEnId, string> = {')
for k, v in EN.items():
    w(f"  {k}: {js(v['vhsFile'])}, // {v['frames30']} f")
w('};')
w('export const ROSTIK_EN_FRAMES: Record<RostikEnId, number> = {' + ', '.join(f"{k}: {v['frames30']}" for k, v in EN.items()) + '};')
w('export const ROSTIK_CUE_FILE: Record<string, string> = {')
for k, v in CUE.items():
    w(f"  {k}: {js(v['file'])}, // {v['frames30']} f · đỉnh gốc {v['truePeakDb']} dB")
w('};')
w('/** ghìm tiếng va đầu cue: [giây, hệ số] nội suy tuyến tính */')
w(f'export const ROSTIK_CUE_ENV: Record<string, [number, number][]> = {js(CUE_ENV)};')
w('')
w('/** khoảng NGẮT giọng Việt: vf = frame giọng nơi tách · ins = số frame chèn thêm */')
w('export type RostikBreak = {key: string; vf: number; ins: number};')
w('export const ROSTIK_VOICE_BREAKS: RostikBreak[] = [')
for b in breaks:
    a = next(x for x in audit if x['break'] == b['key'])
    w(f"  {{key: '{b['key']}', vf: {b['vf']}, ins: {b['ins']}}}, // sau câu {b['after']} · lặng thật {a['quiet_from']}–{a['quiet_to']} s · dư đuôi {a['tail_margin_ms']} ms, dư đầu {a['head_margin_ms']} ms")
w('];')
w('export const voiceFrameToTimelineFrame = (vf: number) => vf + ROSTIK_VOICE_BREAKS.reduce((s, b) => (vf >= b.vf ? s + b.ins : s), 0);')
w('export const voiceSecToTimelineFrame = (sec: number) => voiceFrameToTimelineFrame(Math.round(sec * ROSTIK_FPS));')
w('export type RostikVoiceSeg = {srcStart: number; srcEnd: number; timelineFrom: number};')
w('export const ROSTIK_VOICE_SEGMENTS: RostikVoiceSeg[] = [')
v0 = 0
for v1 in [b['vf'] for b in breaks] + [VOICE_FRAMES]:
    w(f'  {{srcStart: {v0}, srcEnd: {v1}, timelineFrom: {v2t(v0)}}},')
    v0 = v1
w('];')
w('')
w('/** băng EN + cue thoại gốc trên timeline phim chính */')
w("export type RostikPlaced = {kind: 'en' | 'cue'; key: string; at: number; frames: number; gain: number};")
w('export const ROSTIK_PLACED: RostikPlaced[] = [')
for p in placed:
    w(f"  {{kind: '{p['kind']}', key: '{p['key']}', at: {p['at']}, frames: {p['frames']}, gain: {p['gain']}}},")
w('];')
w('/** nhịp thở POV (chỉ SFX): [frame đầu, độ dài] */')
w(f'export const ROSTIK_BREATHS: Record<string, [number, number]> = {js(breaths)};')
w('export type RostikBgmSegment = {tier: RostikBgmTier; from: number; to: number; fadeIn: number; fadeOut: number};')
w('export const ROSTIK_BGM_SEGMENTS: RostikBgmSegment[] = [')
for g in bgm:
    w(f"  {{tier: '{g['tier']}', from: {g['from']}, to: {g['to']}, fadeIn: {g['fadeIn']}, fadeOut: {g['fadeOut']}}},")
w('];')
w('')
w('export type RostikScene = {id: string; act: RostikAct; label: string; slug: string; startFrame: number; endFrame: number; s0: number; s1: number; media: string | null};')
w('/** s0/s1 = số câu 0..156 (−1 = cảnh băng / cue / thẻ hồi) */')
w('export const ROSTIK_SCENES: RostikScene[] = [')
for s in out:
    w(f"  {{id: '{s['id']}', act: {s['act']}, label: {js(s['label'])}, slug: {js(s['slug'])}, startFrame: {s['startFrame']}, endFrame: {s['endFrame']}, s0: {s['s0']}, s1: {s['s1']}, media: {js(s['media'])}}}, // {(s['endFrame'] - s['startFrame']) / 30:.1f} s")
w('];')
w('export const ROSTIK_AT: Record<string, number> = {' + ', '.join(f"{s['id']}: {s['startFrame']}" for s in out) + '};')
w('/** frame TRONG CẢNH nơi câu n (0..156) bắt đầu / kết thúc */')
sc_of = {i: s for s in out if s['s0'] >= 0 for i in range(s['s0'], s['s1'] + 1)}
w('export const ROSTIK_SAY: Record<number, number> = {' + ', '.join(f"{i}: {a - sc_of[i]['startFrame']}" for (a, b, i) in VI) + '};')
w('export const ROSTIK_SAID: Record<number, number> = {' + ', '.join(f"{i}: {b - sc_of[i]['startFrame']}" for (a, b, i) in VI) + '};')
w('/** cảnh chứa frame fr (phim chính) */')
w('export const sceneIndexAt = (fr: number): number => {')
w('  let lo = 0, hi = ROSTIK_SCENES.length - 1;')
w('  while (lo < hi) {')
w('    const m = (lo + hi + 1) >> 1;')
w('    if (ROSTIK_SCENES[m].startFrame <= fr) lo = m;')
w('    else hi = m - 1;')
w('  }')
w('  return lo;')
w('};')
open(os.path.join(HERE, 'planRostik.ts'), 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n')
if '--report' in sys.argv:
    p = sys.argv[sys.argv.index('--report') + 1]
    os.makedirs(os.path.dirname(p) or '.', exist_ok=True)
    json.dump({'voice': M['mainVoice']['file'], 'quiet_threshold_db': QUIET, 'breaks': audit, 'min_tail_margin_ms': min(a['tail_margin_ms'] for a in audit), 'min_head_margin_ms': min(a['head_margin_ms'] for a in audit), 'clipped': 0}, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'OK · {len(out)} cảnh · {len(breaks)} điểm ngắt · Cold Open {COLD_OPEN} f + chính {MAIN_TOTAL} f = {TOT} f = {TOT // 30 // 60}:{TOT // 30 % 60:02d}')
print('dư đuôi nhỏ nhất', min(a['tail_margin_ms'] for a in audit), 'ms · dư đầu nhỏ nhất', min(a['head_margin_ms'] for a in audit), 'ms')
