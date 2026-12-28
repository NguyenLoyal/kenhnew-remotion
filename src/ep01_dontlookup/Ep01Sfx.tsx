/** Lớp SFX tập 1: mỗi tiếng đặt theo mốc hình (nhịp cờ lê, khoá sập, chuyển cảnh). Chỉ dùng 8 tệp chuẩn trong public/audio_lib/, không tự sinh tệp.
 *  Mọi tiếng phải thấp hơn giọng ít nhất 5 dB: đo bằng scripts/check_ep01_mix.py. */
import React from 'react';
import {Html5Audio, Sequence, staticFile} from 'remotion';
import {clamp} from '../core/CoreEng';
import {PARTS, SENT, at, wf} from './Ep01Assets';
import {ARC_T} from './Act0Hook';
import {RAT} from './Ep01Roof';
import EV from './guide_cues.json';
import TRIM from './sfx_trim.json';

type Name = 'sfx_whoosh' | 'sfx_hit' | 'sfx_ui_click' | 'sfx_lock' | 'sfx_radar' | 'sfx_radar2' | 'sfx_metal' | 'sfx_ambient_wind';
/** at: frame bắt đầu; len: số frame phát; v: âm lượng; fade: vào/ra (frame); s: bỏ qua s frame đầu tệp */
export type Cue = {n: Name; at: number; len: number; v: number; fade?: number; s?: number};

const hit = (n: Name, a: number, v: number, len: number): Cue => ({n, at: Math.round(a), len, v});
/** gió nền dài 12 s: cần dài hơn thì nối nhiều đoạn, chồng mép 24 frame */
const wind = (a: number, b: number, v = 0.12, fade = 24): Cue[] => {
  const L = 358, k = Math.max(1, Math.ceil((b - a - 24) / (L - 24)));
  return Array.from({length: k}, (_, i): Cue => ({n: 'sfx_ambient_wind', at: Math.round(a + i * (L - 24)), len: Math.round(Math.min(L, b - a - i * (L - 24))), v, fade: Math.min(fade, (b - a) / 3)}));
};
/** mỗi lần kéo cờ lê (rat): tiếng chạm nằm ở frame thứ 4 của tệp, rơi đúng frame thứ 3 của chu kỳ RAT */
const wrench = (t0: number, stop: number, v = 0.26): Cue[] =>
  Array.from({length: Math.max(0, Math.ceil((stop - t0 - 24) / RAT))}, (_, i) => hit('sfx_metal', Math.max(0, t0 + i * RAT - 1), v, 13));
/** một nhịp vút (tệp dài 0,46 s, đỉnh ở frame thứ 3): đỉnh rơi đúng frame a */
const whoosh = (a: number, v = 0.17): Cue => ({n: 'sfx_whoosh', at: Math.max(0, Math.round(a - 3)), len: 13, v, fade: 1});
/** vút lên rồi chạm đúng frame a */
const reveal = (a: number, v = 0.17): Cue[] => [whoosh(a, v * 0.8), hit('sfx_hit', a, v, 33)];
const ping = (a: number, v = 0.17) => hit('sfx_radar', a, v, 56);
const pulse = (a: number, v = 0.18) => hit('sfx_radar2', a, v, 46);
/** dòng dữ liệu: tiếng quét thưa, 150 frame một lần */
const stream = (a: number, b: number, v = 0.12): Cue[] => Array.from({length: Math.max(1, Math.floor((b - a) / 150))}, (_, i) => pulse(a + 6 + i * 150, v));

const [, , P2, P3, P4] = PARTS;
const aim = wf(2, 'aimed');
/** frame tiếng đầu tiên của câu i */
const first = (i: number) => SENT[i].words[0].f;
/** khoảng nhạc tắt trước câu cú lật: cũng không đặt tiếng mới */
const MUTE: [number, number][] = [5, 9, 24, 41, 54, 69, 81].map((i) => [first(i) - 20, first(i)]);

/* ───── tiếng bám đồ hoạ: mốc lấy từ hình thật (guide_cues.json, do scripts/gen_ep01_cues.mjs ghi) ───── */
const RULE: Record<string, [Name, number, number]> = {
  arrow: ['sfx_ui_click', 0.3, 2], leader: ['sfx_ui_click', 0.3, 2], tag: ['sfx_ui_click', 0.22, 2], chip: ['sfx_ui_click', 0.26, 2],
  qmark: ['sfx_ui_click', 0.36, 2], counter: ['sfx_ui_click', 0.28, 2], count_end: ['sfx_ui_click', 0.38, 2], pin: ['sfx_ui_click', 0.34, 2], versus: ['sfx_ui_click', 0.28, 2],
  lock: ['sfx_lock', 0.13, 13], slam: ['sfx_lock', 0.2, 13], vs_lock: ['sfx_lock', 0.18, 13], open: ['sfx_lock', 0.16, 13], vs_open: ['sfx_lock', 0.18, 13],
  tr_node: ['sfx_whoosh', 0.15, 13], tr_tile: ['sfx_whoosh', 0.15, 13], tr_drop: ['sfx_whoosh', 0.13, 13], tr_land: ['sfx_hit', 0.17, 33], tr_open: ['sfx_metal', 0.24, 13],
};
/** nhiều hình bật sát nhau: tiếng thứ hai trở đi trong 8 frame nhỏ dần, dưới 3 frame thì gộp */
const guide = (): Cue[] => {
  const last: Partial<Record<Name, {at: number; n: number}>> = {}, out: Cue[] = [];
  for (const [k, a] of EV as [string, number][]) {
    const R = RULE[k];
    if (!R || MUTE.some(([x, y]) => a >= x && a < y)) continue;
    const L = last[R[0]], near = L && a - L.at < 8;
    if (L && a - L.at < 3) continue;
    const n = near ? L.n + 1 : 0;
    last[R[0]] = {at: a, n};
    const v = R[1] * Math.pow(0.72, n);
    out.push(R[0] === 'sfx_whoosh' ? whoosh(a + 18, v) : hit(R[0], a, v, R[2]));
  }
  return out;
};

const RAW: Cue[] = [
  ...guide(),
  // Hook
  ...wrench(6, 84), ...wind(0, 154), pulse(146),
  ...wind(214, 306), ...wrench(214, 304),
  ...wind(645, 860), ...wrench(650, aim - 12, 0.2), ...reveal(ARC_T.at + 2), ping(ARC_T.cone), ping(wf(2, 'satellites') + 90, 0.13),
  pulse(1077), pulse(first(5), 0.15), ping(1524, 0.15), ...reveal(wf(6, 'unprotected')), ...reveal(1732), ...stream(1752, 1880),
  ...wind(1878, wf(7, 'bank') - 6, 0.14), ...stream(wf(7, 'bank') - 6, 2300), pulse(2300), ...stream(wf(8, 'pouring'), 2560),
  ...reveal(wf(11, 'open'), 0.14), ...wind(3309, 3753 - 20),
  // Part 1
  ...stream(at(14), at(15)), ...stream(at(16), at(17) - 6),
  ...wind(at(18), 4745), ...wind(4745, wf(18, 'passenger') - 6), ...wind(wf(18, 'passenger') - 8, at(20) + 6, 0.14), pulse(at(20)), ping(wf(20, '22')),
  pulse(at(21)), ping(at(22), 0.15), ...wind(at(23), first(24) - 22), ...reveal(at(26) + 5), pulse(at(27)), ping(wf(27, 'third') - 40, 0.15),
  ...wind(at(28), 6998, 0.1), ...wind(6998, wf(28, 'onto') - 4, 0.14), ...wind(wf(28, 'onto') - 6, P2.from - 20, 0.1),
  // Part 2
  ...wind(at(30), at(31)), ...wrench(at(30) + 4, wf(30, 'decided') + 16), pulse(at(31)), whoosh(at(32)),
  ...wind(at(35), at(36), 0.1), ...wind(at(37), at(38)), ping(wf(37, 'locking')), ping(wf(37, '39')), ...stream(at(38), at(39)),
  hit('sfx_lock', wf(39, 'layers') + 8, 0.16, 13), hit('sfx_lock', wf(39, 'those') + 4, 0.16, 13), hit('sfx_metal', wf(39, 'peel') + 2, 0.24, 13),
  ...stream(at(40), first(41) - 60), ...reveal(wf(41, 'plain')), ...stream(first(41) + 60, P3.from - 40),
  // Part 3
  ...wind(P3.from, at(43) - 4), pulse(at(43)), ...stream(at(45), at(46)), ...wind(at(47), wf(47, 'calls') - 22, 0.1), ping(wf(47, 'united')),
  ...wind(at(48), at(51) - 20, 0.14), ...reveal(wf(49, 'cabin') - 8, 0.14), ...stream(at(51), at(52)), ...wind(12966, 13580, 0.11), ping(13328 + 40, 0.14),
  ...reveal(at(54) + 6), pulse(at(54) + 60), ...wind(at(55), at(56), 0.1), whoosh(at(56)), ...wind(at(57), wf(57, 'free') - 6, 0.1), ...wind(at(58), P4.from - 14, 0.11),
  // Part 4
  ...wind(P4.from, at(61) - 4, 0.11), whoosh(wf(61, 'brilliant') - 16), hit('sfx_hit', wf(61, 'brilliant') + 16, 0.14, 33), hit('sfx_hit', wf(61, 'hidden') + 20, 0.14, 33),
  whoosh(wf(62, 'security') + 4), pulse(at(63)), ping(wf(64, 'traveling'), 0.15), ...wind(wf(64, 'nobody') - 8, at(66) - 4, 0.11),
  hit('sfx_metal', wf(67, 'replacing') + 8, 0.24, 13), hit('sfx_metal', wf(67, 'replacing') + 36, 0.2, 13), ...wind(wf(67, 'managing') - 6, wf(67, 'paying') - 6, 0.11),
  hit('sfx_lock', wf(68, 'skipped') + 4, 0.2, 13), ...reveal(first(69) + 8, 0.16), whoosh(at(70)), ...wind(at(71), wf(71, 'fit') - 20, 0.11),
  whoosh(at(72)), ...wind(wf(72, 'privately') - 6, at(73) - 4, 0.1), ...reveal(wf(73, 'split'), 0.15), ...wind(at(74), at(76) - 4, 0.11),
  pulse(at(76)), ping(wf(76, 'visible'), 0.15), pulse(wf(77, 'europe'), 0.15), pulse(wf(77, 'asia'), 0.15), pulse(wf(77, 'africa'), 0.15),
  ...wind(at(78), at(80) - 4, 0.11), pulse(at(80), 0.15), ...reveal(first(81) + 4, 0.16), ...wind(first(81), P4.to - 4, 0.11), ping(wf(81, 'up'), 0.15),
];

/** sfx_trim.json: hệ số hạ từng tiếng để luôn dưới giọng ít nhất 5 dB, do `check_ep01_mix.py --fit` đo và ghi */
const LOUD = 1.5;
export const CUES: Cue[] = RAW.map((q) => {
  const v = q.n === 'sfx_ambient_wind' ? q.v : Math.min(1, q.v * LOUD);
  return {...q, v: v * ((TRIM as Record<string, number>)[`${q.n}:${q.at}`] ?? 1)};
});

export const gain = (q: Cue, f: number) => (q.fade ? q.v * clamp(Math.min(f, q.len - f) / q.fade) : q.v);

/** cues: bản Short truyền danh sách riêng của nó */
export const Ep01Sfx: React.FC<{cues?: Cue[]}> = ({cues = CUES}) => (
  <>
    {cues.map((q, i) => (
      <Sequence key={i} from={q.at} durationInFrames={q.len} layout="none" name={q.n}>
        <Html5Audio src={staticFile(`audio_lib/${q.n}.wav`)} trimBefore={q.s ?? 0} volume={(f) => gain(q, f)} />
      </Sequence>
    ))}
  </>
);
