/** TẬP #5 · THE FLIGHT PLAN THAT CRASHED AIR TRAFFIC CONTROL (NATS UK, 28/08/2023) — MỐC THỜI GIAN BẢN NHÁP (Pre-Audio Draft).
 *
 *  Chưa có giọng đọc: mọi mốc cảnh tính bằng TỈ LỆ PHẦN TRĂM trong từng phần (hook / part1 / part2 / part3).
 *  Khi nạp giọng thật:
 *   1. Đặt `voice_ep05_en.wav` (và `bgm_ep05.mp3` nếu có) vào `public/ep05_nats/`, đổi `HAS_AUDIO = true`.
 *   2. Sửa `EP05_TOTAL` và `PART_FRAMES` theo audio_manifest (nhớ sửa luôn durationInFrames trong src/Root.tsx).
 *   3. Với mốc nào cần khớp đúng từ, ghi đè số khung vào `PIN` (ví dụ `PIN['hook.backup'] = wf(4, 'backup')` sau khi có sentences_ep05.json).
 *      Cảnh chỉ gọi `T('hook.backup')`, không ai gõ số khung tay trong cảnh.
 *   4. Dời 6 khoảng lặng `DIP_PCT` cho khớp bgm đã đo (hoặc ghi đè thẳng `DIPS`).
 *  Tệp này KHÔNG import tệp âm thanh nào, nên render vẫn chạy khi public/ep05_nats/ chưa tồn tại. */

/** cờ nối âm thanh: false = bản nháp câm (không gọi staticFile tới giọng đọc chưa có) */
export const HAS_AUDIO = false;
/** có phát lớp SFX dùng chung trong public/audio_lib/ không (8 tệp này đã nằm sẵn trong repo) */
export const HAS_SFX = true;
/** đường dẫn sẽ dùng với staticFile() khi HAS_AUDIO = true */
export const VOICE_PATH = 'ep05_nats/voice_ep05_en.wav';
export const BGM_PATH = 'ep05_nats/bgm_ep05.mp3';
export const SENTENCES_PATH = 'src/ep05_nats/sentences_ep05.json';

export const FPS = 30;
/** 8'44" tạm */
export const EP05_TOTAL = 15720;

export type PartId = 'hook' | 'part1' | 'part2' | 'part3';
/** [khung bắt đầu, khung kết thúc) của 4 phần */
export const PART_FRAMES: Record<PartId, readonly [number, number]> = {
  hook: [0, 1950],
  part1: [1950, 5940],
  part2: [5940, 10770],
  part3: [10770, 15720],
};
export const PART_TITLE: Record<PartId, string> = {hook: 'HOOK', part1: 'THREE LETTERS', part2: 'FOUR HOURS', part3: 'AFTERMATH'};

/** mốc cảnh con: tỉ lệ 0..1 trong phần của nó. Tên khoá = `<phần>.<mốc>` */
export const BEATS = {
  hook: {
    open: 0, plan: 0.03, slot: 0.085, primary: 0.13, handoff: 0.19, backup: 0.25, clock: 0.3,
    /* — khoảng lặng hook nằm ở 0.335 — */
    chart: 0.36, drop: 0.45, low: 0.53,
    status: 0.66, radar: 0.69, pax: 0.78, flew: 0.86,
  },
  part1: {
    tape: 0, lax: 0.03, fwd: 0.07, apsov: 0.115, back: 0.16, etrat: 0.195, sitet: 0.23, dvl: 0.27, twice: 0.31,
    /* — khoảng lặng DVL nằm ở 0.355 — */
    map: 0.36, fr: 0.375, lift: 0.43, nd: 0.5, thread: 0.53, apart: 0.56, exit: 0.61,
    rooms: 0.69, feeds: 0.73, code: 0.79, same: 0.83, old: 0.87, dead: 0.91,
  },
  part2: {
    clock: 0, reboot: 0.055, engineer: 0.14, cap: 0.22, arrive: 0.3, empty: 0.39,
    pass: 0.45, cancel: 0.5, hotel: 0.56, blank: 0.62,
    /* — khoảng lặng Frequentis nằm ở 0.68 — */
    call: 0.69, wait: 0.73, diag: 0.78, pwd: 0.84, fix: 0.9,
  },
  part3: {
    hearing: 0, rolfe1: 0.03, rolfe2: 0.09, right: 0.15,
    /* — khoảng lặng 2018 vs 2021 nằm ở 0.235 — */
    lines: 0.24, v18: 0.27, tray: 0.31, v21: 0.35, stop: 0.38, y14: 0.45,
    money: 0.52, bill: 0.55, fine: 0.59, zero: 0.63, charge: 0.68,
    end: 0.76, d1: 0.78, d2: 0.84, d3: 0.91,
  },
} as const;
export type BeatKey = {[P in PartId]: `${P}.${keyof (typeof BEATS)[P] & string}`}[PartId];

/** mốc ghi đè bằng số khung thật (điền sau khi có sentences_ep05.json): key → khung */
export const PIN: Partial<Record<BeatKey, number>> = {};

/** khung của một tỉ lệ bất kỳ trong phần p */
export const pct = (p: PartId, k: number): number => { const [a, b] = PART_FRAMES[p]; return Math.round(a + (b - a) * k); };
/** khung của một mốc cảnh con (ưu tiên PIN) */
export const T = (key: BeatKey): number => {
  const pin = PIN[key];
  if (pin !== undefined) return pin;
  const [p, b] = key.split('.') as [PartId, string];
  return pct(p, (BEATS[p] as Record<string, number>)[b]);
};
export const partFrom = (p: PartId) => PART_FRAMES[p][0];
export const partTo = (p: PartId) => PART_FRAMES[p][1];

/** 6 khoảng lặng cứng (Hard Silence Dip): [phần, tỉ lệ bắt đầu, độ dài khung]. Cảnh trước đông cứng, hai vạch Pause ||, rồi cắt nổ */
export const DIP_PCT: readonly (readonly [PartId, number, number])[] = [
  ['hook', 0.335, 24], // cả hai máy cùng tắt
  ['part1', 0, 20], // vào phần 1
  ['part1', 0.355, 22], // hai điểm DVL
  ['part2', 0, 20], // vào phần 2
  ['part2', 0.68, 20], // cú gọi Frequentis
  ['part3', 0.235, 22], // 2018 vs 2021
];
/** [khung bắt đầu, khung cắt nổ] */
export const DIPS: readonly (readonly [number, number])[] = DIP_PCT.map(([p, k, n]) => [pct(p, k), pct(p, k) + n] as const);
export const DIP = {both: DIPS[0], part1: DIPS[1], dvl: DIPS[2], part2: DIPS[3], call: DIPS[4], flip: DIPS[5]} as const;
