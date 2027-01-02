/** TẬP #4 · THE AIRLINE THAT LOST ITS OWN PILOTS — mốc thời gian.
 *  Mọi mốc hình lấy từ mốc từ của giọng đọc (sentences_ep04.json) và audio_manifest.json, không gõ tay số khung trong các cảnh. */
import data from './sentences_ep04.json';
import manifest from './audio_manifest.json';

type Sentence = {id: number; part: string; text: string; from: number; to: number; words: {w: string; f: number}[]};
export const SENT = data as unknown as Sentence[];
export const EP04_TOTAL: number = manifest.totalFrames;
export const FPS = 30;
export const PARTS = manifest.parts as {id: string; title: string; from: number; to: number}[];
/** frame câu i bắt đầu / kết thúc */
export const at = (i: number) => SENT[i].from;
export const to = (i: number) => SENT[i].to;
/** frame tiếng `w` (so khớp phần đầu từ, không phân biệt hoa thường) vang lên trong câu i */
export const wf = (i: number, w: string, nth = 0): number => {
  const k = w.toLowerCase(), hit = SENT[i].words.filter((o) => o.w.toLowerCase().replace(/[^a-z0-9$%:'-]/g, '').startsWith(k));
  if (!hit[nth]) throw new Error(`Ep04: câu ${i} không có từ "${w}"`);
  return hit[nth].f;
};

/** 6 khoảng lặng cứng (Hard Silence Dip) đo trên bgm_ep04.mp3: [khung bắt đầu, khung nhạc nổ lại] */
export const DIPS: readonly (readonly [number, number])[] = [[351, 414], [1367, 1387], [4830, 4850], [10498, 10518], [12062, 12082], [14373, 14394]];
/** tên gọi các mốc để cảnh không phải nhớ số thứ tự */
export const DIP = {mess: DIPS[0], part1: DIPS[1], part2: DIPS[2], part3: DIPS[3], warning: DIPS[4], nation: DIPS[5]} as const;
