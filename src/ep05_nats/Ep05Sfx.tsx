/** Lớp SFX tập 5 (bản nháp). Chỉ dùng 8 tệp thật trong public/audio_lib/, không tự sinh tệp.
 *  Mốc tiếng lấy từ đúng các mốc hình trong timings.ts (cùng hàm T() mà cảnh dùng), không gõ tay số khung.
 *  Ở mỗi khoảng lặng: `sfx_lock` đúng khung đông cứng, `sfx_hit` đúng khung cắt nổ; trong khoảng lặng không có tiếng nào khác.
 *  Âm lượng đặt thấp và CHƯA đo với giọng (chưa có giọng): khi có voice_ep05_en.wav, chép check_ep04_mix.py cho tập 5 và chạy --fit
 *  để mọi tiếng thấp hơn giọng ít nhất 5.5 dB (AGENTS.md mục 3.4), rồi ghi hệ số vào TRIM. */
import React from 'react';
import {Html5Audio, Sequence, staticFile} from 'remotion';
import {clamp} from '../core/CoreEng';
import {DIPS, EP05_TOTAL, T, partFrom, type BeatKey} from './timings';

type Name = 'sfx_whoosh' | 'sfx_hit' | 'sfx_ui_click' | 'sfx_lock' | 'sfx_metal' | 'sfx_ambient_wind' | 'sfx_radar' | 'sfx_radar2';
export type Cue = {n: Name; at: number; len: number; v: number; fade?: number; cut?: boolean};
/** hệ số hạ từng tiếng (điền sau khi đo với giọng thật): key `${tên}:${khung}` */
export const TRIM: Record<string, number> = {};
const hit = (n: Name, a: number, v: number, len = 13): Cue => ({n, at: Math.max(0, Math.round(a)), len, v});
const whoosh = (a: number, v = 0.12): Cue => ({n: 'sfx_whoosh', at: Math.max(0, Math.round(a - 3)), len: 13, v, fade: 1});
/** nền quạt phòng máy 12 s: nối nhiều đoạn, chồng mép 24 khung */
const bed = (a: number, b: number, v: number, cut = false): Cue[] => { const L = 358, k = Math.max(1, Math.ceil((b - a - 24) / (L - 24))); return Array.from({length: k}, (_, i): Cue => ({n: 'sfx_ambient_wind', at: Math.round(a + i * (L - 24)), len: Math.round(Math.min(L, b - a - i * (L - 24))), v, fade: Math.min(24, (b - a) / 3), cut: cut && i === k - 1})).filter((q) => q.len > 12); };
const muted = (a: number) => DIPS.some(([x, y]) => a >= x - 5 && a < y + 3);
/** [mốc, kiểu tiếng] bám đồ hoạ: click = nhãn/thẻ, lock = khoá/đèn đỏ, whoosh = thẻ trượt/đổi cảnh, radar = quét, metal = va chạm */
const AT: [BeatKey, 'click' | 'lock' | 'whoosh' | 'radar' | 'metal' | 'red', number?][] = [
  ['hook.plan', 'whoosh'], ['hook.slot', 'metal'], ['hook.primary', 'red'], ['hook.handoff', 'whoosh'], ['hook.backup', 'red'], ['hook.clock', 'lock'],
  ['hook.chart', 'click'], ['hook.drop', 'metal'], ['hook.status', 'radar'], ['hook.radar', 'click'], ['hook.pax', 'click'], ['hook.flew', 'click'],
  ['part1.lax', 'click'], ['part1.fwd', 'whoosh'], ['part1.apsov', 'lock'], ['part1.back', 'whoosh'], ['part1.etrat', 'metal'], ['part1.sitet', 'metal'], ['part1.dvl', 'red'], ['part1.twice', 'lock'],
  ['part1.fr', 'click'], ['part1.lift', 'whoosh'], ['part1.nd', 'click'], ['part1.thread', 'whoosh'], ['part1.apart', 'click'], ['part1.exit', 'lock'],
  ['part1.rooms', 'whoosh'], ['part1.feeds', 'click'], ['part1.code', 'click'], ['part1.same', 'lock'], ['part1.old', 'whoosh'], ['part1.dead', 'red'],
  ['part2.reboot', 'red'], ['part2.engineer', 'click'], ['part2.cap', 'click'], ['part2.arrive', 'click'], ['part2.empty', 'metal'],
  ['part2.pass', 'whoosh'], ['part2.cancel', 'lock'], ['part2.hotel', 'whoosh'], ['part2.blank', 'metal'],
  ['part2.call', 'radar'], ['part2.wait', 'click'], ['part2.diag', 'click'], ['part2.pwd', 'red'], ['part2.fix', 'lock'],
  ['part3.hearing', 'whoosh'], ['part3.rolfe1', 'click'], ['part3.rolfe2', 'click'], ['part3.right', 'whoosh'],
  ['part3.v18', 'click'], ['part3.tray', 'metal'], ['part3.v21', 'click'], ['part3.stop', 'red'], ['part3.y14', 'whoosh'],
  ['part3.bill', 'click'], ['part3.fine', 'click'], ['part3.zero', 'lock'], ['part3.charge', 'click'],
  ['part3.d1', 'lock'], ['part3.d2', 'red'], ['part3.d3', 'lock'],
];
const guide = (): Cue[] => AT.flatMap(([k, s]): Cue[] => {
  const a = T(k);
  if (muted(a)) return [];
  return s === 'click' ? [hit('sfx_ui_click', a, 0.24, 2)] : s === 'lock' ? [hit('sfx_lock', a, 0.2)] : s === 'whoosh' ? [whoosh(a + 5)] : s === 'radar' ? [hit('sfx_radar2', a, 0.14, 24)] : s === 'metal' ? [hit('sfx_metal', a, 0.18)] : [hit('sfx_lock', a, 0.2), hit('sfx_radar', a + 2, 0.12, 26)];
});
const dips = (): Cue[] => DIPS.flatMap(([a, b]) => [hit('sfx_lock', a, 0.22), hit('sfx_hit', b, 0.2, 33)]);
/** quạt phòng máy dưới các cảnh phòng máy, tắt phụt ở khoảng lặng đầu */
const beds = (): Cue[] => [...bed(0, DIPS[0][0], 0.1, true), ...bed(T('part1.rooms'), partFrom('part2'), 0.09), ...bed(T('part2.call'), partFrom('part3'), 0.09), ...bed(T('part3.end'), EP05_TOTAL - 30, 0.08)];

export const CUES: Cue[] = [...dips(), ...guide(), ...beds()].filter((q) => q.at < EP05_TOTAL).map((q) => ({...q, len: Math.min(q.len, EP05_TOTAL - q.at), v: q.v * (TRIM[`${q.n}:${q.at}`] ?? 1)}));
export const gain = (q: Cue, f: number) => (q.fade ? q.v * clamp(Math.min(f, q.cut ? 1e9 : q.len - f) / q.fade) : q.v);
export const Ep05Sfx: React.FC = () => (
  <>
    {CUES.map((q, i) => (
      <Sequence key={i} from={q.at} durationInFrames={q.len} layout="none" name={q.n}>
        <Html5Audio src={staticFile(`audio_lib/${q.n}.wav`)} volume={(f) => gain(q, f)} />
      </Sequence>
    ))}
  </>
);
