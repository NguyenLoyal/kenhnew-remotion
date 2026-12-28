/** TẬP #2 · CẢNG ROTTERDAM ĐÊM ĐÔNG: container thép gân sóng (vật liệu có độ nhám vi mô), bãi xếp, cẩu khung, cột đèn pha cao áp,
 *  mặt biển đen vô cực, đội kiểm định mặc áo phản quang, kìm cộng lực, niêm phong, hàng niken ca-tốt và đống phế liệu thép carbon. */
import {bump, emitMat, fbm, mixc, mulc, n3, plainMat, setc, sstep, type Hit, type Mat, type Scn} from '../core/CoreRay';
import {ID, add3, clamp, cross3, depthOf, hx, lerp, loc, mul3, nrm3, pj, rnd, sub3, type Fr, type HCam, type L3D, type V3} from '../core/CoreEng';
import {bodyLog, mannequin, type Hold, type MannequinO} from '../core/MannequinBody';
import {haze, plain, seaG, world, type World} from '../ep01_dontlookup/Ep01World';
import {BLACKM, DARK, LAMP, RUBBER, STEEL, alongF, alongL, place, rm, yawFr} from './Ep02Assets';

/* ═════════════ THẾ GIỚI ═════════════ */
/** mép kè: z > QUAY_Z là mặt biển */
export const QUAY_Z = 38;
/** cột đèn pha: vị trí chân cột (đỉnh cao 30 m) */
export const MASTS: V3[] = [[-26, 0, 6], [14, 0, -18], [34, 0, 22], [-8, 0, 30], [-48, 0, -14]];
export const MAST_H = 30;
/** đèn chính: đèn pha vàng ấm có bóng đổ, ánh trời đêm xanh thép, viền lạnh */
export const portLights = (key: V3 = [-26, MAST_H, 6]): L3D[] => [
  {p: key, c: [2.1, 1.42, 0.68], r: 70},
  {p: [40, 60, 80], c: [0.2, 0.3, 0.5], r: 400},
];
/** trời đêm lạnh trên cảng (dải đèn thành phố mờ ở chân trời) */
export const portWorld = (c: HCam, f: number, yaw = 0): World => world('cityNight', c, f, {yaw, cover: 0.3, stars: 220, fd: 260, amb: [0.13, 0.15, 0.22]});

/** nền bê tông bãi cảng: tấm đổ khe co giãn, vạch sơn vàng đánh dấu ô xếp, vết dầu, độ nhám vi mô */
const yardG = (w: World): Mat => (h) => {
  setc(h, hx('#4A505B'));
  const X = h.x, Z = h.z;
  const big = n3(X * 0.06, 1.3, Z * 0.06), mid = n3(X * 0.7, 4.1, Z * 0.7);
  mulc(h, 0.8 + 0.28 * big + 0.12 * mid);
  // khe tấm bê tông 6 m
  const u = ((X % 6) + 6) % 6, v = ((Z % 6) + 6) % 6, gap = Math.min(u, 6 - u, v, 6 - v);
  if (gap < 0.025) { mulc(h, 0.55); h.dt = 1; }
  // vạch sơn vàng: ô xếp container dọc trục x
  const lane = ((Z + 1.6) % 7.2 + 7.2) % 7.2;
  if (lane < 0.12 && Math.abs(X) < 80) { mixc(h, [196, 150, 52], 0.75 * (0.7 + 0.3 * n3(X * 3, 2, Z * 3))); h.dt = 1; }
  // vệt dầu loang, ẩm phản ánh đèn
  const oil = sstep(0.62, 0.8, fbm(X * 0.18 + 4, 2.2, Z * 0.18));
  mulc(h, 1 - 0.35 * oil);
  h.gl = 0.18 + 0.3 * oil;
  h.gp = 30;
  h.gk = 0.14;
  haze(h, w, 0.4);
};
/** kè cảng + mặt biển đen phản chiếu đèn tới tận chân trời */
export const quayWorld = (S: Scn, w: World) => {
  plain(S, w, 0, yardG(w), (_x, z) => z > QUAY_Z);
  plain(S, w, -2.2, seaG(w, {sc: 0.7, amp: 0.8}));
  // mép kè: tường bê tông + vạch an toàn
  S.grp(rm(plainMat('#3A3F48', 0.05, 10, {n: 0.25, fr: 6, grit: 0.16})), {cast: false});
  S.bx([-400, -2.6, QUAY_Z - 0.05], [400, 0.02, QUAY_Z + 0.4], 0.02);
  S.grp(rm(plainMat('#C9A33E', 0.1, 14, {grit: 0.1})), {cast: false});
  S.bx([-400, 0, QUAY_Z - 0.6], [400, 0.012, QUAY_Z - 0.3], 0.004);
  // cọc buộc tàu
  S.grp(BLACKM);
  for (let x = -120; x <= 120; x += 24) S.cyl([x, 0, QUAY_Z - 0.9], 0.55, 0.22, 0.18, ID, 0.04);
};

/* ═════════════ CONTAINER THÉP GÂN SÓNG ═════════════ */
export const BOX_COLS = ['#8E3B2E', '#2E5A7A', '#2F6B66', '#6B7280', '#B5652A', '#7A2F3B', '#3D4F6B', '#5C6B4A'];
/** thép sơn gân sóng: gân hình thang bước 0.278 m (vách bên + cửa), mái gợn nông, vệt gỉ chảy dọc, bụi bám chân, hạt sần vi mô */
export const boxMat = (col: string, F: Fr, seed = 0, rust = 0.35): Mat => {
  const c = hx(col), rc: V3 = [96, 52, 30];
  return (h: Hit) => {
    setc(h, c);
    const ax = Math.abs(h.ax), az = Math.abs(h.az), ay = h.ay;
    let rib = 0, t: V3 | null = null;
    if (az > 0.7) { rib = h.lx; t = F.l; } else if (ax > 0.7) { rib = h.lz; t = F.f; }
    if (t) {
      const ph = (rib / 0.278) * Math.PI * 2 + seed;
      const s = Math.sin(ph);
      // gân thang: phẳng ở hai mặt, dốc ở sườn
      const tr = clamp(s * 1.8, -1, 1), sl = Math.cos(ph) * (1 - Math.abs(tr) * 0.6);
      // gân nhỏ hơn ~3 điểm ảnh thì tắt dần (không nhấp nháy, không bắt bộ dò tia lấy mẫu dày ở xa)
      const fk = sstep(2.5, 7, 0.278 / Math.max(1e-5, h.fp)), k = 0.55 * fk;
      h.nx += t[0] * sl * k; h.ny += t[1] * sl * k; h.nz += t[2] * sl * k;
      const l = Math.hypot(h.nx, h.ny, h.nz) || 1;
      h.nx /= l; h.ny /= l; h.nz /= l;
      mulc(h, 1 - 0.1 * fk + 0.1 * fk * tr);
    } else if (ay > 0.7) {
      mulc(h, 0.95 + 0.05 * Math.sin(h.lx * 6.3));
    }
    // vệt gỉ chảy dọc + bụi đường biển bám chân
    const st = n3(h.lx * 4.2 + seed, h.ly * 0.55, h.lz * 4.2);
    mixc(h, rc, rust * sstep(0.62, 0.86, st) * (0.6 + 0.4 * fbm(h.lx * 18, h.ly * 18, h.lz * 18)));
    mixc(h, [58, 54, 50], 0.35 * sstep(0.5, 0.05, h.ly + 1.25));
    mulc(h, 0.92 + 0.12 * fbm(h.x * 9, h.y * 9, h.z * 9));
    bump(h, 40, 0.05);
    h.gl = 0.22;
    h.gp = 22;
    h.gk = 0.07;
  };
};
export type Box = {
  /** tâm đáy */
  p: V3;
  yaw?: number;
  col?: string;
  /** dài: 6.06 (20 ft) hoặc 12.19 (40 ft) */
  L?: number;
  /** 0 xa · 1 vừa · 2 hàng đầu (vỏ rỗng, cửa mở được) */
  lod?: 0 | 1 | 2;
  /** góc mở hai cánh 0..1 */
  open?: number;
  /** còn niêm phong */
  seal?: boolean;
  seed?: number;
  /** vách bên +z trượt ra và nhấc lên (0..1) để lộ hàng bên trong */
  cut?: number;
};
export const BOX_W = 2.44, BOX_H = 2.59;
/** điểm neo quan trọng của một container (cửa ở đầu +x cục bộ) */
export const boxPts = (b: Box) => {
  const F = yawFr(b.yaw ?? 0), L = b.L ?? 6.06, q = place(b.p, F);
  return {
    F, L, q,
    /** tay khoá cửa phải (cánh mở trước) có niêm phong */
    seal: q(L / 2 + 0.13, 1.06, 0.36),
    door: q(L / 2 + 0.02, 1.3, 0),
    inside: q(L / 2 - 1.4, 0.9, 0),
    top: q(0, BOX_H + 0.05, 0),
  };
};
/** khung đúc góc, ray trên dưới, thanh khoá cửa */
const frameMat = (col: string) => rm(plainMat(col, 0.25, 20, {n: 0.12, fr: 20, grit: 0.08}));
export const container = (S: Scn, b: Box) => {
  const {F, L, q} = boxPts(b);
  const col = b.col ?? BOX_COLS[Math.floor(rnd((b.seed ?? 0) * 3.7) * BOX_COLS.length)];
  const seed = (b.seed ?? 0) * 1.7;
  const wall = rm(boxMat(col, F, seed));
  const lod = b.lod ?? 1, hw = BOX_W / 2, hl = L / 2;
  if (lod < 2) {
    S.grp(wall, {o: q(0, BOX_H / 2, 0), F});
    S.box(q(0, BOX_H / 2, 0), [hl, BOX_H / 2, hw], 0.02, F);
    if (lod === 0) return;
    S.grp(frameMat('#2B2F36'), {o: b.p, F});
    for (const x of [-1, 1]) for (const z of [-1, 1]) S.box(q(x * (hl - 0.09), BOX_H / 2, z * (hw - 0.08)), [0.1, BOX_H / 2 + 0.005, 0.09], 0.01, F);
    // thanh khoá cửa: 4 ống đứng
    S.grp(frameMat('#6A7180'));
    for (const z of [-0.88, -0.36, 0.36, 0.88]) S.cyl(q(hl + 0.035, 0.12, z), BOX_H - 0.25, 0.022, 0.022, ID, 0.004);
    return;
  }
  /* hàng đầu: vỏ rỗng có sàn gỗ, cánh cửa xoay quanh bản lề */
  const t = 0.035;
  S.grp(wall, {o: q(0, BOX_H / 2, 0), F});
  S.box(q(-0.06, BOX_H / 2, -hw + t), [hl - 0.06, BOX_H / 2, t], 0.01, F);
  const cu = clamp(b.cut ?? 0);
  if (cu < 0.999) S.box(q(-0.06, BOX_H / 2 + cu * 3.2, hw - t + cu * 2.6), [hl - 0.06, BOX_H / 2, t], 0.01, F);
  S.box(q(-hl + t, BOX_H / 2, 0), [t, BOX_H / 2, hw], 0.01, F);
  S.box(q(-0.06, BOX_H - t, 0), [hl - 0.06, t, hw], 0.01, F);
  // sàn gỗ dán + dầm thép đáy
  S.grp(rm(plainMat('#5B4636', 0.08, 12, {n: 0.3, fr: 9, grit: 0.12})), {o: b.p, F});
  S.box(q(0, 0.09, 0), [hl - 0.05, 0.04, hw - 0.05], 0.004, F);
  // khung đúc góc + dầm cửa
  S.grp(frameMat('#2B2F36'), {o: b.p, F});
  for (const x of [-1, 1]) for (const z of [-1, 1]) S.box(q(x * (hl - 0.09), BOX_H / 2, z * (hw - 0.08)), [0.1, BOX_H / 2 + 0.005, 0.09], 0.01, F);
  S.box(q(hl - 0.08, BOX_H - 0.07, 0), [0.09, 0.08, hw], 0.01, F);
  S.box(q(hl - 0.08, 0.07, 0), [0.09, 0.07, hw], 0.01, F);
  // hai cánh cửa: cánh phải (z+) mở trước, cánh trái theo sau
  const op = clamp(b.open ?? 0);
  for (const sd of [1, -1] as const) {
    const a = -(sd > 0 ? sstep(0, 0.7, op) : sstep(0.25, 1, op)) * 112 * sd;
    const H = q(hl + 0.02, 0, sd * (hw - 0.02));
    const D = turnY(F, a);
    const d = place(H, D);
    S.grp(wall, {o: d(0, BOX_H / 2, 0), F: D});
    S.box(d(0.03, BOX_H / 2, -sd * 0.6), [0.03, BOX_H / 2 - 0.1, 0.6], 0.01, D);
    // 2 thanh khoá + tay gạt + móc giữ trên mỗi cánh
    S.grp(frameMat('#6A7180'));
    for (const z of [0.36, 0.88]) {
      const hz = -sd * (hw - 0.02 - z);
      S.cyl(d(0.09, 0.12, hz), BOX_H - 0.25, 0.022, 0.022, D, 0.004);
      S.cap(d(0.1, 1.06, hz), d(0.16, 1.06, hz - sd * 0.32), 0.016);
      S.box(d(0.1, 0.18, hz), [0.04, 0.035, 0.045], 0.008, D);
      S.box(d(0.1, BOX_H - 0.18, hz), [0.04, 0.035, 0.045], 0.008, D);
    }
    // gioăng cao su viền cửa
    S.grp(RUBBER);
    S.box(d(0.012, BOX_H / 2, -sd * 1.19), [0.016, BOX_H / 2 - 0.1, 0.02], 0.006, D);
  }
  // niêm phong dạng bu-lông (bolt seal) trên tay gạt cánh phải
  if (b.seal) sealAt(S, boxPts(b).seal, F);
};
const turnY = (F: Fr, deg: number): Fr => {
  const a = (deg * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);
  const l = nrm3(add3(mul3(F.l, co), F.f, -si)), f = nrm3(add3(mul3(F.f, co), F.l, si));
  return {l, u: F.u, f};
};
/** niêm phong bu-lông: chốt thép + thân nhựa vàng in số */
export const sealAt = (S: Scn, p: V3, F: Fr, drop = 0) => {
  const q = place(add3(p, [0, -drop, 0]), F);
  S.grp(rm(plainMat('#E2B33A', 0.35, 24, {grit: 0.04})));
  S.cyl(q(0.02, -0.03, 0), 0.06, 0.016, 0.016, alongL(F), 0.004);
  S.grp(STEEL);
  S.cyl(q(0.02, -0.11, 0), 0.09, 0.006, 0.006, F, 0.002);
};

/** một bãi xếp: hàng × cột × tầng, chừa lối đi; lod theo khoảng cách tới máy quay */
export const yard = (S: Scn, c: HCam, o: {x0: number; z0: number; nx: number; nz: number; tiers: number; L?: number; seed?: number; skip?: (i: number, j: number) => boolean; gapX?: number; gapZ?: number}) => {
  const L = o.L ?? 12.19, gx = o.gapX ?? 0.35, gz = o.gapZ ?? 0.3;
  for (let i = 0; i < o.nx; i++) for (let j = 0; j < o.nz; j++) {
    if (o.skip?.(i, j)) continue;
    const x = o.x0 + i * (L + gx), z = o.z0 + j * (BOX_W + gz), s = (o.seed ?? 0) + i * 31 + j * 7;
    const n = rnd(s * 1.3) < 0.78 ? o.tiers : Math.max(1, o.tiers - 1 - Math.floor(rnd(s * 2.9) * 2));
    const d = Math.hypot(x - c.X, z - c.Z);
    // cắt tỉa theo khung nhìn: chồng hộp nằm hẳn sau lưng hoặc lệch xa ngoài khung thì bỏ (giữ lề rộng cho bóng đổ)
    const cc: V3 = [x, BOX_H, z], dz = depthOf(c, cc);
    if (dz < -L) continue;
    if (dz > 0.5) { const q = pj(c, cc), m = 520 + (L * c.F) / Math.max(1, dz); if (q[0] < -m || q[0] > 960 + m || q[1] < -m - 200 || q[1] > 540 + m) continue; }
    for (let k = 0; k < n; k++) container(S, {p: [x, k * BOX_H, z], L, lod: d < 26 ? 1 : 0, seed: s + k * 3});
  }
};

/* ═════════════ CẨU KHUNG + CỘT ĐÈN PHA ═════════════ */
const PAINT = rm(plainMat('#C99A2E', 0.3, 22, {n: 0.1, fr: 8, grit: 0.08}));
/** cẩu khung bánh lốp (RTG): 2 khung cổng, dầm trên, xe con, cabin, 8 bánh */
export const rtg = (S: Scn, p: V3, yaw = 0, s = 1) => {
  const F = yawFr(yaw), q = place(p, F, s);
  S.grp(PAINT, {o: p, F});
  for (const x of [-7, 7]) {
    for (const z of [-11.5, 11.5]) S.box(q(x, 9.5, z), [0.42, 9.5, 0.42], 0.05, F);
    S.box(q(x, 2.1, 0), [0.32, 0.45, 11.5], 0.05, F);
  }
  for (const z of [-11.5, 11.5]) S.box(q(0, 19.2, z), [7.6, 0.55, 0.5], 0.05, F);
  S.box(q(0, 19.9, 0), [7.4, 0.25, 11.9], 0.05, F);
  S.grp(DARK, {o: p, F});
  S.box(q(2.2, 18.2, 0), [1.4, 0.7, 1.3], 0.06, F);
  S.box(q(-5.6, 16.6, -10.2), [0.9, 1.1, 0.8], 0.08, F);
  S.grp(RUBBER);
  for (const x of [-7, 7]) for (const z of [-11.5, 11.5]) for (const dx of [-0.7, 0.7]) S.cyl(q(x + dx, 0.6, z), 0.6, 0.62, 0.62, alongF(F), 0.08);
};
/** cẩu bờ (STS) ở xa: chân chữ A, cần vươn ra biển */
export const stsCrane = (S: Scn, p: V3, s = 1) => {
  const q = place(p, ID, s);
  S.grp(rm(plainMat('#9DA8B8', 0.3, 20, {grit: 0.06})), {o: p});
  for (const x of [-9, 9]) for (const z of [-7, 7]) S.cap(q(x, 0, z), q(x * 0.7, 46, z * 0.4), 0.9 * s);
  S.box(q(0, 47, 18), [1.2, 1.4, 62], 0.1);
  S.box(q(0, 52, -4), [2.5, 6, 2.5], 0.1);
  S.cap(q(0, 66, -6), q(0, 48, 60), 0.35 * s);
  S.cap(q(0, 66, -6), q(0, 48, -40), 0.35 * s);
};
/** cột đèn pha 30 m: thân côn, sàn bảo trì, vòng 8 đèn hắt vàng ấm */
export const mast = (S: Scn, p: V3) => {
  const q = place(p);
  S.grp(STEEL, {o: p});
  S.cyl(q(0, 0, 0), MAST_H - 1.2, 0.48, 0.22, ID, 0.02);
  S.cyl(q(0, MAST_H - 1.3, 0), 0.25, 1.9, 1.9, ID, 0.03);
  S.grp(DARK, {o: p});
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    S.box(q(Math.cos(a) * 1.5, MAST_H - 0.6, Math.sin(a) * 1.5), [0.42, 0.34, 0.16], 0.03, yawFr((a * 180) / Math.PI + 90));
  }
  S.grp(LAMP, {cast: false, ao: 0});
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    S.box(q(Math.cos(a) * 1.38, MAST_H - 0.75, Math.sin(a) * 1.38), [0.36, 0.08, 0.12], 0.02, yawFr((a * 180) / Math.PI + 90));
  }
};
export const mastHead = (p: V3): V3 => add3(p, [0, MAST_H - 0.8, 0]);

/* ═════════════ HÀNG HOÁ ═════════════ */
/** niken ca-tốt 99.8 %: tấm vuông 1 m bó đai thép, mặt hạt sần sáng bạc */
export const NICKEL = rm(((): Mat => {
  const c = hx('#C9CED6');
  return (h) => {
    setc(h, c);
    mulc(h, 0.9 + 0.16 * fbm(h.x * 60, h.y * 60, h.z * 60));
    bump(h, 90, 0.12);
    h.gl = 0.75;
    h.gp = 36;
    h.gk = 0.05;
  };
})());
/** một kiện ca-tốt trên pallet: n tấm 1×1 m */
export const cathodeBundle = (S: Scn, p: V3, F: Fr = ID, n = 14) => {
  const q = place(p, F);
  S.grp(rm(plainMat('#6B5442', 0.05, 10, {n: 0.3, fr: 10, grit: 0.12})), {o: p, F});
  for (const x of [-0.42, 0, 0.42]) S.box(q(x, 0.06, 0), [0.05, 0.06, 0.5], 0.006, F);
  S.box(q(0, 0.135, 0), [0.52, 0.015, 0.52], 0.004, F);
  S.grp(NICKEL, {o: p, F});
  for (let i = 0; i < n; i++) S.box(q((rnd(i * 3.1) - 0.5) * 0.012, 0.155 + i * 0.0105, (rnd(i * 5.7) - 0.5) * 0.012), [0.5, 0.0045, 0.5], 0.0025, F);
  S.grp(STEEL);
  for (const x of [-0.25, 0.25]) S.box(q(x, 0.155 + n * 0.0052, 0), [0.012, n * 0.0055 + 0.012, 0.505], 0.002, F);
};
/** thép carbon gỉ, phế liệu: màu sắt nâu cam loang, vảy gỉ sần */
export const RUST = rm(((): Mat => {
  const a = hx('#6E4128'), b = hx('#9A5A2E'), d = hx('#3C3633');
  return (h) => {
    const n = fbm(h.x * 7, h.y * 7, h.z * 7), m = n3(h.x * 31, h.y * 31, h.z * 31);
    setc(h, n > 0.55 ? b : a);
    mixc(h, d, 0.6 * sstep(0.35, 0.15, n));
    mulc(h, 0.78 + 0.38 * m);
    bump(h, 55, 0.22);
    h.gl = 0.08;
    h.gp = 10;
    h.gk = 0.2;
  };
})());
/** sắt viên ép (briquette) xám đen */
export const BRIQ = rm(plainMat('#3B3E44', 0.18, 16, {n: 0.3, fr: 30, grit: 0.16, bump: 0.1}));
/** đống phế liệu đổ đống trong lòng container: thanh, mảnh tấm, viên ép */
export const scrapHeap = (S: Scn, p: V3, F: Fr, w: number, d: number, h: number, seed = 0, n = 70) => {
  const q = place(p, F);
  S.grp(RUST, {o: p, F});
  for (let i = 0; i < n; i++) {
    const r1 = rnd(seed + i * 3.1), r2 = rnd(seed + i * 5.3), r3 = rnd(seed + i * 7.9);
    const x = (r1 - 0.5) * w, z = (r2 - 0.5) * d, top = h * (1 - (Math.abs(x) / (w / 2)) ** 2 * 0.6) * (1 - (Math.abs(z) / (d / 2)) ** 2 * 0.4);
    const y = r3 * top;
    const R = turnAll(F, r1 * 360, (r2 - 0.5) * 60, (r3 - 0.5) * 70);
    if (i % 4 === 0) S.cyl(q(x, y, z), 0.35 + r2 * 0.5, 0.025 + r3 * 0.03, 0.025 + r3 * 0.03, alongL(R), 0.006);
    else if (i % 4 === 1) S.box(q(x, y, z), [0.18 + r3 * 0.22, 0.012 + r1 * 0.02, 0.12 + r2 * 0.18], 0.006, R);
    else S.box(q(x, y, z), [0.08 + r1 * 0.1, 0.06 + r2 * 0.08, 0.07 + r3 * 0.09], 0.02, R);
  }
  S.grp(BRIQ, {o: p, F});
  for (let i = 0; i < Math.round(n / 3); i++) {
    const r1 = rnd(seed + i * 9.1 + 1), r2 = rnd(seed + i * 4.3 + 2);
    S.ell(q((r1 - 0.5) * w * 0.9, 0.05 + rnd(i * 2.2 + seed) * h * 0.45, (r2 - 0.5) * d * 0.9), [0.06, 0.04, 0.05], turnAll(F, r1 * 360, 0, 0), {k: 0.01});
  }
};
const turnAll = (F: Fr, yaw: number, pitch: number, roll: number): Fr => {
  const r = (v: V3, k: V3, deg: number): V3 => {
    const a = (deg * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a), x = cross3(k, v), dd = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - co);
    return [v[0] * co + x[0] * si + k[0] * dd, v[1] * co + x[1] * si + k[1] * dd, v[2] * co + x[2] * si + k[2] * dd];
  };
  let {l, u, f} = F;
  l = r(l, u, yaw); f = r(f, u, yaw);
  u = r(u, l, pitch); f = r(f, l, pitch);
  u = r(u, f, roll); l = r(l, f, roll);
  return {l, u, f};
};

/* ═════════════ ĐỘI KIỂM ĐỊNH ═════════════ */
type Pose = Partial<MannequinO> & {p: V3; deg: number; gaze: V3};
const HIVIS = {kind: 'engineer' as const, top: '#E8792B', trim: '#D7DEE8', pants: '#2A3242', shoes: '#1C1F26'};
const HAT = rm(plainMat('#F1F3F6', 0.45, 34, {grit: 0.03}));
/** mũ bảo hộ đặt đúng theo đầu: lấy vị trí mắt và hướng mặt từ nhật ký tư thế của mannequin */
const withHat = (S: Scn, o: MannequinO, col?: Mat) => {
  const prev = bodyLog.on;
  let eye: V3 | null = null, fw: V3 = [0, 0, 1];
  bodyLog.on = (r) => { eye = r.eye; fw = r.head; prev?.(r); };
  mannequin(S, o);
  bodyLog.on = prev;
  if (!eye) return;
  const s = (o.H ?? 1.8) / 1.8, up: V3 = nrm3(sub3([0, 1, 0], mul3(fw, 0.25 * fw[1])));
  // tâm sọ nằm cao hơn mắt ~2 cm, lùi sau ~7 cm: vòm mũ ôm sọ, phần dưới bị khoét phẳng, lưỡi trai nhô trước trán
  const C = add3(add3(eye, up, 0.05 * s), fw, -0.07 * s);
  const F: Fr = {l: nrm3(cross3(up, fw)), u: up, f: fw};
  S.grp(col ?? HAT, {o: C, F});
  S.ell(add3(C, up, 0.012 * s), [0.112 * s, 0.1 * s, 0.13 * s], F, {k: 0.01});
  S.box(add3(C, up, -0.1 * s), [0.2 * s, 0.1 * s, 0.2 * s], 0.004, F, {cut: true});
  S.ell(add3(add3(C, up, 0.004 * s), fw, 0.035 * s), [0.122 * s, 0.011 * s, 0.155 * s], F, {k: 0.008});
};
/** người kiểm định: áo phản quang cam, mũ trắng */
export const inspector = (S: Scn, f: number, o: Pose) =>
  withHat(S, {H: 1.79, seed: 3, hair: 'crop', hairCol: '#2E2622', clay: '#D8CCBF', fit: HIVIS, rim: [{col: '#F5A524', d: [-0.85, 0.4, 0.2], k: 0.5}, {col: '#6E9BFF', d: [0.8, 0.45, 0.3], k: 0.55}], ...o, f});
/** người thứ hai: mũ vàng, cầm kẹp hồ sơ */
export const inspector2 = (S: Scn, f: number, o: Pose) =>
  withHat(S, {H: 1.72, seed: 7, hair: 'bun', hairCol: '#4A3A30', clay: '#D9C6B4', acc: 'glasses', fit: {...HIVIS, top: '#D8E04A'}, rim: [{col: '#F5A524', d: [-0.85, 0.4, 0.2], k: 0.5}, {col: '#6E9BFF', d: [0.8, 0.45, 0.3], k: 0.55}], ...o, f}, rm(plainMat('#E7C33C', 0.45, 34, {grit: 0.03})));

/* ═════════════ KÌM CỘNG LỰC + KẸP HỒ SƠ + ĐÈN PIN ═════════════ */
export type Cutter = {
  /** điểm giữa hai lưỡi kìm */
  tip: V3;
  /** hướng từ lưỡi về tay cầm */
  d: V3;
  /** pháp tuyến mặt phẳng hai càng */
  n: V3;
  /** độ mở càng 0 (khép) … 1 */
  open: number;
};
/** điểm nắm của hai tay trên cán (đích grip), trục cán */
export const cutterGrips = (k: Cutter) => {
  const d = nrm3(k.d), n = nrm3(k.n), s = nrm3(cross3(n, d));
  const spread = lerp(0.05, 0.2, k.open);
  const g = (sd: number) => add3(add3(k.tip, d, 0.78), s, sd * spread);
  const a = (sd: number) => nrm3(add3(d, s, sd * spread * 0.4));
  return {L: g(1), R: g(-1), aL: a(1), aR: a(-1), s, d, n};
};
/** kìm cộng lực 36 inch: hai càng thép, cán bọc cao su đỏ, lưỡi kẹp hở theo `open` */
export const boltCutter = (S: Scn, k: Cutter) => {
  const G = cutterGrips(k), piv = add3(k.tip, G.d, 0.12);
  const jaw = lerp(0.004, 0.026, k.open);
  S.grp(rm(plainMat('#9AA3B0', 0.7, 40, {grit: 0.04})));
  for (const sd of [1, -1]) {
    const e = add3(add3(k.tip, G.s, sd * jaw), G.d, -0.02);
    S.cap(e, add3(piv, G.s, sd * 0.02), 0.014, 0.022);
    S.cap(add3(piv, G.s, sd * 0.02), add3(add3(piv, G.d, 0.42), G.s, sd * (0.03 + lerp(0.02, 0.12, k.open))), 0.015, 0.012);
  }
  S.grp(DARK);
  S.cyl(add3(piv, G.n, -0.02), 0.04, 0.03, 0.03, {l: G.s, u: G.n, f: G.d}, 0.006);
  S.grp(rm(plainMat('#B52F2A', 0.25, 18, {grit: 0.08})));
  for (const sd of [1, -1]) {
    const a = add3(add3(piv, G.d, 0.42), G.s, sd * (0.03 + lerp(0.02, 0.12, k.open)));
    const b = sd > 0 ? G.L : G.R;
    S.cap(a, add3(b, sub3(b, a), 0.18), 0.017, 0.019);
  }
};
/** kẹp hồ sơ dày: tấm cứng + xấp vận đơn có dấu mộc đỏ */
export const clipboard = (S: Scn, c: V3, F: Fr) => {
  const q = place(c, F);
  S.grp(rm(plainMat('#2E3442', 0.3, 20, {grit: 0.05})), {o: c, F});
  S.box(c, [0.12, 0.005, 0.165], 0.004, F);
  S.grp(rm(plainMat('#E9E4D6', 0.05, 8, {n: 0.06, fr: 40, grit: 0.04})), {o: c, F});
  for (let i = 0; i < 6; i++) S.box(q((rnd(i) - 0.5) * 0.006, 0.007 + i * 0.0026, 0.004), [0.106, 0.0011, 0.148], 0.0006, F);
  S.grp(rm(plainMat('#B8BFCA', 0.8, 40)), {o: c, F});
  S.box(q(0, 0.024, -0.15), [0.04, 0.008, 0.014], 0.004, F);
};
/** đèn pin trong tay: thân nhôm + mặt kính phát sáng */
export const torch = (S: Scn, tip: V3, d: V3) => {
  const D = nrm3(d);
  S.grp(rm(plainMat('#2B303B', 0.5, 30)));
  S.cap(add3(tip, D, -0.2), add3(tip, D, -0.02), 0.017, 0.022);
  S.grp(emitMat('#FFF2D6', 1), {cast: false});
  S.cyl(add3(tip, D, -0.02), 0.012, 0.021, 0.021, {l: [1, 0, 0], u: D, f: [0, 0, 1]}, 0.002);
};
/** đặt tay cầm cán kìm: holdL/holdR kiểu nắm */
export const cutterHolds = (k: Cutter): {holdL: Hold; holdR: Hold} => {
  const G = cutterGrips(k);
  return {holdL: {p: G.L, touch: 'grip', a: G.aL, r: 0.018, n: G.n}, holdR: {p: G.R, touch: 'grip', a: G.aR, r: 0.018, n: G.n}};
};
export {loc};
