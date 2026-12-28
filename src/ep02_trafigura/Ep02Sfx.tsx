/** Lớp SFX tập 2. Chỉ dùng tệp thật trong public/audio_lib/ (sfx_whoosh, sfx_hit, sfx_ui_click, sfx_lock, sfx_metal, sfx_ambient_wind), không tự sinh tệp.
 *  Mốc tiếng lấy từ hình thật: guide_cues_ep02.json (tools/gen_ep02_cues.mjs) + cửa sổ chuyển cảnh Forensic OS tính từ SHOTS.
 *  7 khoảng lặng nhạc nền: đúng mốc có một tiếng hit, ngoài ra không đặt tiếng mới. Mọi tiếng thấp hơn giọng ít nhất 5.5 dB:
 *  đo và hạ bằng tools/check_ep02_mix.py --fit (ghi sfx_trim_ep02.json). */
import React from 'react';
import {Html5Audio, Sequence, staticFile} from 'remotion';
import {clamp} from '../core/CoreEng';
import {DIPS, EP02_TOTAL, HOLD} from './Ep02Data';
import {SHOTS} from './Ep02Film';
import {TR_DEF} from './Ep02Forensic';
import EV from './guide_cues_ep02.json';
import TRIM from './sfx_trim_ep02.json';

type Name = 'sfx_whoosh' | 'sfx_hit' | 'sfx_ui_click' | 'sfx_lock' | 'sfx_metal' | 'sfx_ambient_wind';
/** at: frame bắt đầu; len: số frame phát; v: âm lượng; fade: vào/ra (frame); s: bỏ qua s frame đầu tệp */
export type Cue = {n: Name; at: number; len: number; v: number; fade?: number; s?: number};

const hit = (n: Name, a: number, v: number, len: number): Cue => ({n, at: Math.max(0, Math.round(a)), len, v});
/** nhịp vút (tệp 0.46 s, đỉnh ở frame thứ 3): đỉnh rơi đúng frame a */
const whoosh = (a: number, v = 0.15): Cue => ({n: 'sfx_whoosh', at: Math.max(0, Math.round(a - 3)), len: 13, v, fade: 1});
/** gió nền 12 s: nối nhiều đoạn, chồng mép 24 frame */
const wind = (a: number, b: number, v = 0.1): Cue[] => {
  const L = 358, k = Math.max(1, Math.ceil((b - a - 24) / (L - 24)));
  return Array.from({length: k}, (_, i): Cue => ({n: 'sfx_ambient_wind', at: Math.round(a + i * (L - 24)), len: Math.round(Math.min(L, b - a - i * (L - 24))), v, fade: Math.min(24, (b - a) / 3)})).filter((q) => q.len > 12);
};
/** khoảng lặng nhạc: không đặt tiếng mới (trừ tiếng hit đúng mốc) */
const MUTE: [number, number][] = DIPS.map((d) => [d - 4, d + HOLD]);
const muted = (a: number) => MUTE.some(([x, y]) => a >= x && a < y);

/* ───── tiếng bám đồ hoạ (guide_cues_ep02.json) ───── */
const RULE: Record<string, [Name, number, number][]> = {
  arrow: [['sfx_ui_click', 0.3, 2]], leader: [['sfx_ui_click', 0.3, 2]], tag: [['sfx_ui_click', 0.22, 2]], chip: [['sfx_ui_click', 0.26, 2]],
  pin: [['sfx_ui_click', 0.32, 2]], reticle: [['sfx_ui_click', 0.24, 2]], qmark: [['sfx_ui_click', 0.36, 2]], counter: [['sfx_ui_click', 0.28, 2]],
  count_end: [['sfx_ui_click', 0.38, 2]], versus: [['sfx_ui_click', 0.28, 2]], ok: [['sfx_ui_click', 0.36, 2]], paper: [['sfx_ui_click', 0.2, 2]],
  slam: [['sfx_lock', 0.2, 13]], vs_lock: [['sfx_lock', 0.16, 13]], vs_open: [['sfx_lock', 0.16, 13]], no: [['sfx_lock', 0.16, 13]],
  card: [['sfx_whoosh', 0.12, 13]], stamp: [['sfx_lock', 0.22, 13]], stampdesk: [['sfx_lock', 0.22, 13]], lift: [['sfx_whoosh', 0.1, 13]],
  snap: [['sfx_metal', 0.3, 13], ['sfx_hit', 0.13, 33]], doors: [['sfx_metal', 0.24, 13]], lockbox: [['sfx_lock', 0.26, 13], ['sfx_metal', 0.2, 13]],
  title: [['sfx_hit', 0.14, 33]],
};
const guide = (): Cue[] => {
  const last: Partial<Record<Name, {at: number; n: number}>> = {}, out: Cue[] = [];
  for (const [k, a] of EV as [string, number][]) {
    for (const R of RULE[k] ?? []) {
      if (muted(a)) continue;
      const L = last[R[0]], near = L && a - L.at < 8;
      if (L && a - L.at < 3) continue;
      const n = near ? L.n + 1 : 0;
      last[R[0]] = {at: a, n};
      const v = R[1] * Math.pow(0.72, n);
      out.push(R[0] === 'sfx_whoosh' ? whoosh(a + 6, v) : hit(R[0], a, v, R[2]));
    }
  }
  return out;
};
/** dải gió nền ở mọi cảnh cảng (mốc `port` mỗi 30 khung) */
const portWind = (): Cue[] => {
  const t = (EV as [string, number][]).filter(([k]) => k === 'port').map(([, a]) => a).sort((a, b) => a - b), out: Cue[] = [];
  let s = t[0], p = t[0];
  for (const a of [...t.slice(1), 1e9]) {
    if (a - p > 31) { out.push(...wind(s, Math.min(EP02_TOTAL, p + 30))); s = a; }
    p = a;
  }
  return out;
};
/** chuyển cảnh Forensic OS + đông cứng `Pause ||` ở 7 khoảng lặng */
const trans = (): Cue[] => {
  const out: Cue[] = [];
  for (const s of SHOTS) {
    if (s.hold) { out.push(hit('sfx_hit', s.hold.at, 0.18, 33)); continue; }
    if (!s.tr) continue;
    const [p, l] = TR_DEF[s.tr.k], t0 = s.at - (s.tr.pre ?? p), len = s.tr.len ?? l;
    if (s.tr.k === 'node') out.push(whoosh(t0 + 8, 0.15), whoosh(t0 + len - 18, 0.12));
    if (s.tr.k === 'tile') out.push(whoosh(t0 + 8, 0.15), hit('sfx_lock', t0 + Math.round(len * 0.4), 0.14, 13));
    if (s.tr.k === 'drop') out.push(whoosh(t0, 0.13), hit('sfx_hit', t0 + 9, 0.18, 33), hit('sfx_metal', t0 + len - 17, 0.24, 13));
  }
  return out;
};
const RAW: Cue[] = [...trans(), ...guide(), ...portWind()];

/** sfx_trim_ep02.json: hệ số hạ từng tiếng để luôn dưới giọng ít nhất 5.5 dB, do tools/check_ep02_mix.py --fit đo và ghi */
export const CUES: Cue[] = RAW.filter((q) => q.at < EP02_TOTAL).map((q) => ({...q, len: Math.min(q.len, EP02_TOTAL - q.at), v: q.v * ((TRIM as Record<string, number>)[`${q.n}:${q.at}`] ?? 1)}));
export const gain = (q: Cue, f: number) => (q.fade ? q.v * clamp(Math.min(f, q.len - f) / q.fade) : q.v);

export const Ep02Sfx: React.FC = () => (
  <>
    {CUES.map((q, i) => (
      <Sequence key={i} from={q.at} durationInFrames={q.len} layout="none" name={q.n}>
        <Html5Audio src={staticFile(`audio_lib/${q.n}.wav`)} trimBefore={q.s ?? 0} volume={(f) => gain(q, f)} />
      </Sequence>
    ))}
  </>
);
