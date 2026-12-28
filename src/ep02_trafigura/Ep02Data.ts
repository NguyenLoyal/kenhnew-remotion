/** TẬP #2 · TRAFIGURA — mốc thời gian: mọi mốc hình lấy từ mốc từ của giọng đọc (sentences_ep02.json) và audio_manifest.json */
import data from './sentences_ep02.json';
import manifest from './audio_manifest.json';

type Sentence = {id: number; part: string; text: string; from: number; to: number; words: {w: string; f: number}[]};
export const SENT = data as unknown as Sentence[];
export const EP02_TOTAL: number = manifest.totalFrames;
export const FPS = 30;
export const PARTS = manifest.parts as {id: string; title: string; from: number; to: number}[];
/** frame câu i bắt đầu */
export const at = (i: number) => SENT[i].from;
/** frame câu i kết thúc */
export const to = (i: number) => SENT[i].to;
/** frame tiếng `w` (so khớp phần đầu từ, không phân biệt hoa thường) vang lên trong câu i */
export const wf = (i: number, w: string, nth = 0): number => {
  const k = w.toLowerCase();
  const hit = SENT[i].words.filter((o) => o.w.toLowerCase().replace(/[^a-z0-9$%'-]/g, '').startsWith(k));
  if (!hit[nth]) throw new Error(`Ep02: câu ${i} không có từ "${w}"`);
  return hit[nth].f;
};
/** frame tiếng đầu tiên của câu i */
export const first = (i: number) => SENT[i].words[0].f;

/** 7 khoảng lặng cứng (Hard Silence Dip) có sẵn trong bgm_ep02.mp3 — đo lại bằng RMS < -55 dB:
 *  33.3–33.9 · 76.05–76.7 · 85.6–86.15 · 239.45–240.0 · 358.4–359.05 · 421.35–421.95 · 501.15–501.75 (giây) */
export const DIP_SEC = [33.28, 76.04, 85.59, 239.41, 358.39, 421.33, 501.14] as const;
export const DIPS = DIP_SEC.map((s) => Math.round(s * FPS));
/** độ dài một lần đông cứng `Pause ||`: 0.6 s */
export const HOLD = 18;
