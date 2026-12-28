/** Bản dọc 60 giây: các đoạn giọng cắt từ bản thu gốc (không thu lại), nhạc nền và SFX. Mọi mốc tính theo frame. */
import type {Cue} from './Ep01Sfx';
import TRIM from './sfx_trim_short.json';
/** src: frame bắt đầu trên giọng gốc; len: số frame; s: số thứ tự câu dùng làm phụ đề */
export type Seg = {src: number; len: number; s: number};
export const SEGS: Seg[] = [
  {src: 0, len: 294, s: 0},
  {src: 1408, len: 97, s: 5},
  {src: 1518, len: 190, s: 6},
  {src: 1720, len: 398, s: 7},
  {src: 2700, len: 323, s: 10},
  {src: 3026, len: 279, s: 11},
  {src: 19662, len: 200, s: 81},
];
export const FROM = SEGS.map((_, i) => SEGS.slice(0, i).reduce((a, q) => a + q.len, 0));
export const SHORT_TOTAL = SEGS.reduce((a, q) => a + q.len, 0);
/** frame của bản gốc → frame của bản dọc, theo đoạn i */
export const sf = (i: number, src: number) => FROM[i] + src - SEGS[i].src;
/** hai khoảng lặng nhạc trước cú lật: [từ, đến, chữ] */
export const PAUSE: [number, number, string][] = [
  [FROM[1], FROM[1] + 17, 'HACKED?'],
  [FROM[5] - 17, FROM[5] + 3, 'BUT…'],
];
/** nhạc: đoạn 1 đặt sao cho khoảng lặng có sẵn 1407–1425 rơi đúng PAUSE[0]; đoạn 2 vào lại ngay sau khoảng lặng thứ hai của bài */
export const BGM = [
  {at: 0, src: 1408 - FROM[1], len: PAUSE[1][0]},
  {at: PAUSE[1][1], src: 2580, len: SHORT_TOTAL - PAUSE[1][1]},
];
export const BGM_V = 0.27;
export const bgmGain = (i: number, f: number) => BGM_V * Math.max(0, Math.min(1, i ? (BGM[1].len - f) / 24 : Math.min((f + 1) / 6, (BGM[0].len - f) / 4)));

const q = (n: Cue['n'], at: number, v: number, len: number, fade?: number): Cue => ({n, at: Math.round(at), len, v, fade});
const whoosh = (a: number, v = 0.2) => q('sfx_whoosh', a - 3, v, 13, 1);
const click = (a: number, v = 0.4) => q('sfx_ui_click', a, v, 2);
const lock = (a: number, v = 0.22) => q('sfx_lock', a, v, 13);
const RAW: Cue[] = [
  q('sfx_ambient_wind', 0, 0.12, 290, 20),
  ...[0, 1, 2].map((i) => q('sfx_metal', 8 + i * 26, 0.3, 13)),
  click(32), whoosh(84), whoosh(190), click(sf(0, 240)),
  lock(FROM[1] + 1), click(sf(1, 1462)), click(sf(1, 1480)),
  whoosh(FROM[2]), q('sfx_radar', FROM[2] + 6, 0.2, 56), click(sf(2, 1541)), click(sf(2, 1618)), lock(sf(2, 1685)),
  whoosh(FROM[3]), q('sfx_metal', sf(3, 1734), 0.3, 13), click(sf(3, 1756)), click(sf(3, 1787)), click(sf(3, 1844)),
  whoosh(sf(3, 1882)), q('sfx_radar2', sf(3, 1900), 0.2, 46), click(sf(3, 1909)), whoosh(sf(3, 2039)), click(sf(3, 2066)), click(sf(3, 2089)),
  whoosh(FROM[4]), click(sf(4, 2787)), whoosh(sf(4, 2850)), lock(sf(4, 2900), 0.26),
  whoosh(FROM[5] + 2, 0.24), q('sfx_hit', FROM[5] + 3, 0.2, 33), click(sf(5, 3105)), lock(sf(5, 3112)), whoosh(sf(5, 3134)), lock(sf(5, 3150)),
  whoosh(sf(5, 3178)), lock(sf(5, 3196)), whoosh(sf(5, 3222)), click(sf(5, 3226)), lock(sf(5, 3282)),
  whoosh(FROM[6]), q('sfx_ambient_wind', FROM[6], 0.12, 198, 20), click(sf(6, 19709)), q('sfx_radar', sf(6, 19776), 0.18, 56), q('sfx_hit', sf(6, 19851), 0.14, 9, 2),
];
/** hệ số hạ do scripts/check_ep01_mix.py --short --fit ghi ra để mọi tiếng thấp hơn giọng ít nhất 5 dB */
export const SHORT_CUES: Cue[] = RAW.map((c) => ({...c, v: c.v * ((TRIM as Record<string, number>)[`${c.n}:${c.at}`] ?? 1)}));
