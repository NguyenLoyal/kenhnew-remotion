/** Lớp SFX tập 4. Chỉ dùng tệp thật trong public/audio_lib/, không tự sinh tệp.
 *  Mốc tiếng lấy từ hình thật: guide_cues_ep04.json (scripts/gen_ep04_cues.mjs) + 6 khoảng lặng cứng của nhạc (DIPS trong Ep04Data).
 *  Ở mỗi khoảng lặng: `sfx_lock` đúng khung hình đông cứng, `sfx_hit` đúng khung nhạc nổ lại; trong khoảng lặng không có tiếng nào khác.
 *  Riêng khoảng lặng đầu (f351–414): tiếng máy lạnh buồng lái đang chạy thì tắt phụt ở f351. Mọi tiếng thấp hơn giọng ít nhất 5.5 dB:
 *  đo và hạ bằng scripts/check_ep04_mix.py --fit (ghi sfx_trim_ep04.json). */
import React from 'react';
import {Html5Audio, Sequence, staticFile} from 'remotion';
import {clamp} from '../core/CoreEng';
import {DIPS, EP04_TOTAL, at} from './Ep04Data';
import EV from './guide_cues_ep04.json';
import TRIM from './sfx_trim_ep04.json';

type Name = 'sfx_whoosh' | 'sfx_hit' | 'sfx_ui_click' | 'sfx_lock' | 'sfx_metal' | 'sfx_ambient_wind' | 'sfx_radar' | 'sfx_radar2';
/** at: frame bắt đầu; len: số frame phát; v: âm lượng; fade: vào/ra (frame); cut: tắt phụt, không hạ dần ở cuối */
export type Cue = {n: Name; at: number; len: number; v: number; fade?: number; cut?: boolean};
const hit = (n: Name, a: number, v: number, len: number): Cue => ({n, at: Math.max(0, Math.round(a)), len, v});
const whoosh = (a: number, v = 0.14): Cue => ({n: 'sfx_whoosh', at: Math.max(0, Math.round(a - 3)), len: 13, v, fade: 1});
/** nền gió / máy lạnh 12 s: nối nhiều đoạn, chồng mép 24 frame */
const bed = (a: number, b: number, v: number, cut = false): Cue[] => { const L = 358, k = Math.max(1, Math.ceil((b - a - 24) / (L - 24))); return Array.from({length: k}, (_, i): Cue => ({n: 'sfx_ambient_wind', at: Math.round(a + i * (L - 24)), len: Math.round(Math.min(L, b - a - i * (L - 24))), v, fade: Math.min(24, (b - a) / 3), cut: cut && i === k - 1})).filter((q) => q.len > 12); };
/** trong khoảng lặng không đặt tiếng bám hình */
const muted = (a: number) => DIPS.some(([x, y]) => a >= x - 5 && a < y + 3);

/* ───── tiếng bám đồ hoạ ───── */
const RULE: Record<string, [Name, number, number][]> = {
  chip: [['sfx_ui_click', 0.24, 2]], leader: [['sfx_ui_click', 0.28, 2]], tag: [['sfx_ui_click', 0.26, 2]], pin: [['sfx_ui_click', 0.18, 2]], tick: [['sfx_ui_click', 0.4, 2]], counter: [['sfx_ui_click', 0.28, 2]], count_end: [['sfx_ui_click', 0.36, 2]], match: [['sfx_ui_click', 0.4, 2]],
  card: [['sfx_whoosh', 0.1, 13]], chapter: [['sfx_whoosh', 0.1, 13]], gauge: [['sfx_whoosh', 0.1, 13]], drift: [['sfx_whoosh', 0.14, 13]], dots: [['sfx_whoosh', 0.15, 13]], burst: [['sfx_whoosh', 0.16, 13], ['sfx_metal', 0.12, 13]], split: [['sfx_whoosh', 0.14, 13], ['sfx_lock', 0.14, 13]],
  acars: [['sfx_radar2', 0.16, 24]], base: [['sfx_lock', 0.12, 13]], warn: [['sfx_lock', 0.2, 13]], slab: [['sfx_lock', 0.22, 13]], flip: [['sfx_lock', 0.24, 13]], red: [['sfx_radar', 0.14, 26]], strike: [['sfx_metal', 0.2, 13]],
  paper: [['sfx_whoosh', 0.13, 13]], marker: [['sfx_whoosh', 0.08, 13]], stamp: [['sfx_lock', 0.3, 13], ['sfx_metal', 0.14, 13]],
  off: [['sfx_lock', 0.26, 13], ['sfx_hit', 0.12, 33]], on: [['sfx_lock', 0.24, 13]], snap: [['sfx_metal', 0.26, 13]], break: [['sfx_metal', 0.24, 13], ['sfx_whoosh', 0.12, 13]], blackout: [['sfx_hit', 0.18, 33], ['sfx_metal', 0.16, 13]], peak: [['sfx_hit', 0.18, 33]],
};
const guide = (): Cue[] => {
  const last: Partial<Record<Name, {at: number; n: number}>> = {}, out: Cue[] = [];
  for (const [k, a] of EV as [string, number][]) for (const R of RULE[k] ?? []) {
    if (muted(a)) continue;
    const L = last[R[0]], near = L && a - L.at < 8;
    if (L && a - L.at < 3) continue;
    const n = near ? L.n + 1 : 0, v = R[1] * Math.pow(0.72, n);
    last[R[0]] = {at: a, n};
    out.push(R[0] === 'sfx_whoosh' ? whoosh(a + 5, v) : hit(R[0], a, v, R[2]));
  }
  return out;
};
/** 6 khoảng lặng: khoá ở khung đông cứng, cú nổ ở khung nhạc vào lại */
const dips = (): Cue[] => DIPS.flatMap(([a, b], i) => [hit('sfx_lock', a, i ? 0.24 : 0.14, 13), hit('sfx_hit', b, i === 0 || i === 5 ? 0.24 : 0.2, 33)]);
/** nền không khí: máy lạnh buồng lái (tắt phụt ở f351), gió bão ở Denver, gió cao độ lúc máy bay rỗng bay về */
const beds = (): Cue[] => [...bed(0, DIPS[0][0], 0.12, true), ...bed(at(13) - 4, at(14) - 4, 0.16), ...bed(at(15) - 4, at(17) - 14, 0.16), ...bed(at(32) - 8, at(33) - 10, 0.15), ...bed(at(84) - 10, at(85) - 8, 0.14)];

/** sfx_trim_ep04.json: hệ số hạ từng tiếng để luôn dưới giọng ít nhất 5.5 dB */
export const CUES: Cue[] = [...dips(), ...guide(), ...beds()].filter((q) => q.at < EP04_TOTAL).map((q) => ({...q, len: Math.min(q.len, EP04_TOTAL - q.at), v: q.v * ((TRIM as Record<string, number>)[`${q.n}:${q.at}`] ?? 1)}));
export const gain = (q: Cue, f: number) => (q.fade ? q.v * clamp(Math.min(f, q.cut ? 1e9 : q.len - f) / q.fade) : q.v);
export const Ep04Sfx: React.FC = () => (
  <>
    {CUES.map((q, i) => (
      <Sequence key={i} from={q.at} durationInFrames={q.len} layout="none" name={q.n}>
        <Html5Audio src={staticFile(`audio_lib/${q.n}.wav`)} volume={(f) => gain(q, f)} />
      </Sequence>
    ))}
  </>
);
