/**
 * CINE KIT — ánh sáng, vật liệu kiến trúc và đạo cụ dùng chung cho phim tài liệu 3D (chuẩn CINEMATIC DOCUMENTARY)
 *
 * - `cineEnv`    môi trường chuẩn mới: đáy tối vừa đủ đọc khối, vật liệu lì (spec 0.5), AO đậm, chỉnh màu phim trầm, độ sâu trường ảnh + quầng sáng tuỳ cảnh
 * - `three`      bộ đèn 3 lớp: key có hướng + rim tách nền + fill yếu, đặt theo vị trí chủ thể
 * - Vật liệu     wainscot (pano gỗ giật cấp có phào), joinery (gỗ đồ đạc), tufted (da chần múi), brass, plaster, pages (giấy có chữ)
 * - Đạo cụ       micro cổ ngỗng, hồ sơ gáy còng, tài liệu mở, ly nước, bình nước, bút, đèn bàn, ghế toà, ghế xoay, màn hình, bàn phím, cốc
 * - `Shaft`      vệt nắng cửa sổ (đa giác gradient thuần SVG, 0 <filter>)
 */
import React from 'react';
import {ID, add3, clamp, cross3, depthOf, f1, f2, hx, lerp, loc, mix3, mul3, nrm3, pj, rnd, sub3, turn, useUid, type Env, type Fr, type Grade, type HCam, type L3D, type V3} from './CoreEng';
import {bump, emitMat, fadeF, fbm, isLite, mixc, mulc, n3, plainMat, setc, sstep, type Hit, type Mat, type Scn} from './CoreRay';

/* ═════════════ MÔI TRƯỜNG + ÁNH SÁNG ═════════════ */
/** trầm sắc, đáy tối ấm nhẹ, vùng sáng ngả vàng rất ít */
export const G_CINE: Grade = {sat: 0.9, con: 0.32, lift: [0.014, 0.015, 0.02], gain: [1.03, 1.0, 0.965]};
export const cineEnv = (c: HCam, o: Partial<Omit<Env, 'c'>> = {}): Env => ({
  c, amb: [0.105, 0.108, 0.122], sky: [0.06, 0.065, 0.078], L: [], fog: '#17140F', fd: 34, fmax: 0.5, gr: G_CINE, spec: 0.5, aoK: 1.15, sh2: 9, bloom: {k: 0.5, th: 188}, ...o,
});
const hyp = (a: V3, b: V3) => Math.max(0.5, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
/** 3 lớp quanh chủ thể tại p, nhìn từ máy ở e: key lệch bên `side` (±1) cao 3/4, rim đối diện phía sau, fill sát trục máy.
 *  k, rm, fl = độ mạnh từng lớp; warm = độ ấm key 0..1 */
export const three = (p: V3, e: V3, o: {side?: 1 | -1; k?: number; rm?: number; fl?: number; warm?: number; dist?: number; h?: number; cut?: number; cool?: boolean} = {}): L3D[] => {
  const v = nrm3([e[0] - p[0], 0, e[2] - p[2]]), r: V3 = [v[2], 0, -v[0]], sd = o.side ?? 1, D = o.dist ?? 3.2, w = o.warm ?? 0.5;
  const K = add3(add3(add3(p, v, D * 0.62), r, sd * D * 0.82), [0, 1, 0], o.h ?? D * 0.95), R = add3(add3(add3(p, v, -D * 0.72), r, -sd * D * 0.55), [0, 1, 0], D * 0.85), F = add3(add3(e, r, -sd * 0.9), [0, 1, 0], 0.25);
  const kk = o.k ?? 1, rk = o.rm ?? 1, fk = o.fl ?? 1;
  return [
    {p: K, c: [2.5 * kk, lerp(2.5, 2.0, w) * kk, lerp(2.55, 1.5, w) * kk], r: hyp(K, p) * 1.15, d: nrm3(sub3(p, K)), cut: o.cut ?? 0.78},
    {p: R, c: o.cool === false ? [1.7 * rk, 1.3 * rk, 0.85 * rk] : [1.15 * rk, 1.4 * rk, 1.8 * rk], r: hyp(R, p) * 1.1},
    {p: F, c: [0.2 * fk, 0.21 * fk, 0.25 * fk], r: hyp(F, p) * 1.6},
  ];
};
/** vệt nắng từ ô cửa: 4 góc ô cửa W, hướng nắng d (thế giới), dài len; vẽ bằng gradient, mờ dần */
export const Shaft: React.FC<{c: HCam; W: [V3, V3, V3, V3]; d: V3; len: number; col?: string; k?: number}> = ({c, W, d, len, col = '#DCE6F2', k = 0.14}) => {
  const id = useUid(), D = mul3(nrm3(d), len), E = W.map((p) => add3(p, D)), P = [...W, ...E];
  if (k <= 0.004 || P.some((p) => depthOf(c, p) < 0.3)) return null;
  const Q = P.map((p) => pj(c, p)), a = mix3(W[0], W[2], 0.5), g0 = pj(c, a), g1 = pj(c, add3(a, D));
  // bao lồi 8 đỉnh
  const s = Q.map((q) => [q[0], q[1]]).sort((u, v) => u[0] - v[0] || u[1] - v[1]), H: number[][] = [];
  const cr = (o: number[], u: number[], v: number[]) => (u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0]);
  for (const pass of [s, [...s].reverse()]) { const b = H.length; for (const p of pass) { while (H.length - b > 1 && cr(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop(); H.push(p); } H.pop(); }
  return (
    <g>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={f1(g0[0])} y1={f1(g0[1])} x2={f1(g1[0])} y2={f1(g1[1])}>
        <stop offset="0" stopColor={col} stopOpacity={f2(k)} /><stop offset="0.5" stopColor={col} stopOpacity={f2(k * 0.5)} /><stop offset="1" stopColor={col} stopOpacity={0} />
      </linearGradient>
      <path d={`M${H.map((q) => `${f1(q[0])} ${f1(q[1])}`).join('L')}Z`} fill={`url(#${id})`} />
    </g>
  );
};

/* ═════════════ VẬT LIỆU KIẾN TRÚC ═════════════ */
const tilt = (h: Hit, F: Fr, u: number, v: number) => {
  h.nx += F.l[0] * u + F.u[0] * v; h.ny += F.l[1] * u + F.u[1] * v; h.nz += F.l[2] * u + F.u[2] * v;
  const l = Math.hypot(h.nx, h.ny, h.nz) || 1;
  h.nx /= l; h.ny /= l; h.nz /= l;
};
/** vân gỗ chạy dọc L, cắt ngang A (mét): vòng năm uốn, thớ mịn, mảng đậm nhạt */
const grain = (h: Hit, c: readonly number[], L: number, A: number, B: number, k: number) => {
  const w = n3(L * 1.3, A * 4.5, B) * 2.6, ring = Math.sin(A * 88 + w * 6.5 + B * 3) * fadeF(h, 0.05), fine = (n3(L * 8, A * 200, B) - 0.5) * fadeF(h, 0.011), big = n3(L * 1.7, A * 7, B + 5) - 0.5;
  setc(h, c, 1 + k * (0.09 * ring + 0.3 * fine + 0.34 * big));
};
/** pano gỗ ốp giật cấp (raised & fielded): khung đố, rãnh phào, mặt vát, lõi nổi; mỗi ô một sắc độ. F = hệ trục mặt tường (l ngang, u đứng), O = gốc ô */
export const wainscot = (col: string, F: Fr, O: V3, o: {pw?: number; ph?: number; st?: number; seed?: number; gl?: number} = {}): Mat => {
  const c = hx(col), pw = o.pw ?? 0.78, ph = o.ph ?? 1.12, st = o.st ?? 0.058, sd = o.seed ?? 0;
  return (h) => {
    const X = h.x - O[0], Y = h.y - O[1], Z = h.z - O[2], U = X * F.l[0] + Y * F.l[1] + Z * F.l[2], V = X * F.u[0] + Y * F.u[1] + Z * F.u[2];
    const i = Math.floor(U / pw), j = Math.floor(V / ph), a = U - i * pw, b = V - j * ph, ea = Math.min(a, pw - a), eb = Math.min(b, ph - b), e = Math.min(ea, eb), sa = a < pw / 2 ? 1 : -1, sb = b < ph / 2 ? 1 : -1, hor = eb < ea;
    const flat = Math.abs((h.nx * F.l[0] + h.ny * F.l[1] + h.nz * F.l[2])) < 0.5 && Math.abs(h.nx * F.u[0] + h.ny * F.u[1] + h.nz * F.u[2]) < 0.5, r = rnd(i * 7.1 + j * 3.3 + sd) - 0.5;
    if (hor && e < st) grain(h, c, U, V, j * 3 + sd, 1); else grain(h, c, V, U, i * 5 + sd + (e < st ? 9 : 0), 1);
    mulc(h, 1 + (e < st ? 0 : 0.2 * r));
    if (flat) {
      const px = h.fp, g = st + 0.012, bw = 0.048;
      if (e > st && e < g) { h.ao *= 0.42; tilt(h, F, hor ? 0 : -sa * 0.8, hor ? -sb * 0.8 : 0); }
      else if (e >= g && e < g + bw) { const t = (e - g) / bw; tilt(h, F, hor ? 0 : -sa * 0.42, hor ? -sb * 0.42 : 0); h.ao *= 0.72 + 0.28 * t; }
      else if (e < st) h.ao *= 0.84 + 0.16 * sstep(0, 0.02, st - e);
      // báo bộ lấy mẫu dày quanh rãnh hẹp (lề đủ rộng để lưới 4×4 không bỏ lọt, không thành nét đứt)
      if (px < 0.026 && e > st - px * 3.4 && e < g + bw + px * 1.6 && (e < g + px * 3.4 || e > g + bw - px * 1.6)) h.dt = 1;
    }
    // xỉn ở khe thấp, sờn sáng rất nhẹ ở ngang tay
    mixc(h, [26, 17, 11], 0.3 * sstep(0.55, 0.85, fbm(U * 1.3 + sd, V * 1.3, 2)));
    h.gl = o.gl ?? 0.085; h.gp = 11; h.gk = 0.03;
  };
};
/** gỗ đồ đạc: vân dọc trục ax của nhóm, lớp vecni mờ, cạnh hơi sờn */
export const joinery = (col: string, ax: 0 | 1 | 2 = 0, o: {seed?: number; gl?: number; k?: number} = {}): Mat => {
  const c = hx(col), sd = (o.seed ?? 0) * 3.7;
  return (h) => {
    const L = ax === 0 ? h.lx : ax === 1 ? h.ly : h.lz, A = ax === 0 ? h.lz + h.ly * 0.6 : ax === 1 ? h.lx + h.lz * 0.6 : h.lx + h.ly * 0.6;
    grain(h, c, L + sd, A, sd, o.k ?? 1);
    h.gl = o.gl ?? 0.09; h.gp = 12; h.gk = 0.028;
  };
};
/** da chần múi: lưới thoi phồng, nút lõm, nếp hằn, da lì sờn nhẹ ở đỉnh múi */
export const tufted = (col: string, F: Fr, O: V3, s = 0.115): Mat => {
  const c = hx(col);
  return (h) => {
    const X = h.x - O[0], Y = h.y - O[1], Z = h.z - O[2], U = X * F.l[0] + Y * F.l[1] + Z * F.l[2], V = X * F.u[0] + Y * F.u[1] + Z * F.u[2];
    const p = (U + V * 0.8) / s, q = (U - V * 0.8) / s, a = p - Math.floor(p) - 0.5, b = q - Math.floor(q) - 0.5, fk = fadeF(h, s * 0.35);
    setc(h, c, 0.94 + 0.22 * (fbm(h.x * 7, h.y * 7, h.z * 7) - 0.5));
    if (fk > 0) {
      const da = Math.sin(a * Math.PI) * 0.62 * fk, db = Math.sin(b * Math.PI) * 0.62 * fk, e = Math.min(0.5 - Math.abs(a), 0.5 - Math.abs(b)), bt = Math.hypot(0.5 - Math.abs(a), 0.5 - Math.abs(b));
      tilt(h, F, da + db, (da - db) * 0.8);
      h.ao *= 1 - fk * (0.55 * (1 - sstep(0, 0.13, e)) + 0.25 * (1 - sstep(0.05, 0.22, bt)));
      if (bt < 0.085) { mulc(h, 0.72); }
      mixc(h, [c[0] * 1.5 + 14, c[1] * 1.42 + 12, c[2] * 1.4 + 10], 0.16 * fk * sstep(0.24, 0.45, e) * n3(h.x * 60, h.y * 60, h.z * 60));
    }
    bump(h, 260, 0.12);
    h.gl = 0.11; h.gp = 10; h.gk = 0.03;
  };
};
/** da trơn lì (đệm ngồi) */
export const hide = (col: string): Mat => { const c = hx(col); return (h) => { setc(h, c, 0.94 + 0.24 * (fbm(h.x * 9, h.y * 9, h.z * 9) - 0.5)); mulc(h, 1 - 0.16 * sstep(0.7, 0.9, n3(h.x * 40, h.y * 90, h.z * 40))); bump(h, 240, 0.12); h.gl = 0.1; h.gp = 10; h.gk = 0.035; }; };
/** đồng xỉn: loang ô-xi hoá, xước mờ */
export const brass = (col = '#8A6A38', gl = 0.4): Mat => { const c = hx(col); return (h) => { const m = fbm(h.x * 22, h.y * 22, h.z * 22); setc(h, c, 0.84 + 0.34 * (m - 0.5)); mixc(h, [66, 52, 32], 0.4 * sstep(0.52, 0.8, m)); h.gl = gl; h.gp = 16; h.gk = 0.03; }; };
/** kim loại sẫm mờ */
export const satin = (col = '#2B2D31', gl = 0.22): Mat => plainMat(col, gl, 16, {n: 0.14, fr: 26, grit: 0.035});
/** tường/trần thạch cao: loang rất nhẹ */
export const plaster = (col: string): Mat => { const c = hx(col); return (h) => { setc(h, c, 0.95 + 0.14 * (fbm(h.x * 0.7, h.y * 0.7, h.z * 0.7) - 0.5)); h.gk = 0.045; }; };
/** trang giấy có chữ: dòng chữ từng từ, tiêu đề đậm, lề; F.l = phải, F.u = lên theo trang; w×h mét, gốc O giữa trang */
export const pages = (F: Fr, O: V3, w: number, hh: number, o: {seed?: number; head?: boolean; mark?: boolean} = {}): Mat => (h) => {
  const X = h.x - O[0], Y = h.y - O[1], Z = h.z - O[2], U = (X * F.l[0] + Y * F.l[1] + Z * F.l[2]) / w + 0.5, V = 0.5 - (X * F.u[0] + Y * F.u[1] + Z * F.u[2]) / hh, sd = o.seed ?? 0;
  setc(h, [214, 207, 190], 0.98 + 0.06 * (n3(h.x * 30, h.y * 30, h.z * 30) - 0.5));
  if (U > 0.09 && U < 0.91 && V > 0.06 && V < 0.94) {
    const hd = (o.head ?? true) && V < 0.15, n = hd ? 10 : 30, r = V * n, j = Math.floor(r), y = r - j, sz = hh / n, k = fadeF(h, sz * 0.55), len = hd ? 0.62 : j % 6 === 5 ? 0.42 : 0.86 + 0.05 * rnd(j + sd);
    const cw = U * (hd ? 16 : 27) + rnd(j * 3.1 + sd) * 9, wi = Math.floor(cw), gap = cw - wi < 0.16 + 0.1 * rnd(wi * 1.7 + j);
    const on = U < 0.09 + len * 0.86 && y > 0.28 && y < (hd ? 0.82 : 0.68) && !(j % 6 === 0 && j > 2 && !hd && U < 0.12);
    if (on) mixc(h, [40, 38, 42], (gap ? 0.08 : 0.74 * (0.7 + 0.3 * n3(U * 260, j * 3, sd))) * Math.max(0.45, k));
    if (o.mark && j >= 12 && j <= 14) mixc(h, [226, 188, 70], 0.38);
    if (h.fp < 0.0016) h.dt = 1;
  }
  h.gl = 0.01; h.gk = 0.02;
};

/* ═════════════ ĐẠO CỤ TRÊN BÀN ═════════════ */
const yawF = (deg: number): Fr => { const a = (deg * Math.PI) / 180; return {l: [Math.cos(a), 0, -Math.sin(a)], u: [0, 1, 0], f: [Math.sin(a), 0, Math.cos(a)]}; };
const Q = (o: V3, F: Fr) => (x: number, y: number, z: number): V3 => loc(o, F, [x, y, z]);
const BLK = satin('#1D1E21', 0.12), FOAM = plainMat('#141416', 0.01, 6, {n: 0.4, fr: 160, grit: 0.12}), PAPERM = plainMat('#CFC8B7', 0.01, 6, {n: 0.1, fr: 60, grit: 0.03});
/** micro cổ ngỗng: đế, cổ uốn, đầu thu, vòng đèn đỏ khi mở. p = điểm trên mặt bàn, aim = hướng miệng người nói (yaw độ) */
export const gooseMic = (S: Scn, p: V3, yaw: number, o: {h?: number; on?: boolean} = {}) => {
  const F = yawF(yaw), q = Q(p, F), H = o.h ?? 0.34;
  S.grp(BLK, {o: p, F});
  S.box(q(0, 0.013, -0.02), [0.048, 0.013, 0.062], 0.008, F).cyl(q(0, 0.024, -0.03), 0.02, 0.012, 0.009, ID, 0.003);
  const P: V3[] = []; for (let i = 0; i <= 9; i++) { const t = i / 9; P.push(q(0, 0.03 + H * Math.sin(t * 1.45) * 0.98, -0.03 + H * 0.52 * (1 - Math.cos(t * 1.5)))); }
  S.chain(P, [0.0038]);
  const a = P[9], d = nrm3(sub3(P[9], P[8]));
  S.grp(FOAM); S.cap(add3(a, d, 0.012), add3(a, d, 0.052), 0.0105, 0.0098);
  S.grp(o.on === false ? BLK : emitMat('#C2281E', 0.9), {cast: false}); S.cyl(a, 0.006, 0.0082, 0.0082, {l: F.l, u: d, f: nrm3(cross3(F.l, d))}, 0.001);
};
/** hồ sơ gáy còng dày: bìa, tập giấy có gờ tờ, nhãn gáy, lỗ kéo kim loại. Nằm (lie) hoặc đứng; p = tâm đáy, yaw = hướng gáy */
export const binder = (S: Scn, p: V3, yaw: number, col = '#1F2A44', o: {lie?: boolean; w?: number; seed?: number} = {}) => {
  const w = o.w ?? 0.07, Y = yawF(yaw), F: Fr = o.lie ? {l: Y.u, u: mul3(Y.l, -1), f: Y.f} : Y, c = add3(p, [0, 1, 0], o.lie ? w / 2 : 0.158), q = Q(c, F), sd = o.seed ?? 0;
  // F.l = bề dày · F.u = cao 0.316 · F.f = sâu 0.285 (gáy ở +f)
  S.grp(plainMat(col, 0.05, 10, {n: 0.16, fr: 34, grit: 0.05}), {o: c, F});
  for (const d of [-1, 1]) S.box(q(d * (w / 2 - 0.0015), 0, 0), [0.0015, 0.158, 0.1425], 0.001, F);
  S.box(q(0, 0, 0.1405), [w / 2, 0.158, 0.002], 0.0012, F);
  S.grp((h) => { setc(h, [202, 195, 178], 0.82 + 0.3 * n3(h.lx * 900 + sd, 1, 2) + 0.06 * n3(h.x * 40, h.y * 40, h.z * 40)); h.gk = 0.03; }, {o: c, F});
  S.box(q(0, -0.004, -0.008), [w / 2 - 0.007, 0.148, 0.128], 0.001, F);
  if (isLite()) return;
  S.grp((h) => { setc(h, [206, 200, 186]); const v = (h.ly + 0.055) / 0.11; if (Math.abs(h.lx) < w * 0.3 && v > 0.1 && v < 0.9 && Math.sin(v * 44 + sd) > 0.1) mulc(h, 0.4); h.gk = 0.02; }, {o: q(0, 0.055, 0.143), F, cast: false});
  S.box(q(0, 0.055, 0.1428), [w * 0.36, 0.055, 0.0006], 0.0003, F);
  S.grp(satin('#8C8F94', 0.35), {cast: false}); S.tor(q(0, -0.095, 0.1425), 0.011, 0.0022, {l: F.l, u: F.f, f: F.u});
};
/** hồ sơ mở: bìa, hai trang cong nhẹ có chữ, còng kim loại giữa. p = tâm trên mặt bàn, yaw = hướng người đọc nhìn tới */
export const openBinder = (S: Scn, p: V3, yaw: number, o: {seed?: number; col?: string; s?: number; mark?: boolean; tilt?: number} = {}) => {
  const Y = turn(yawF(yaw), 0, o.tilt ?? 0, 0), s = o.s ?? 1, q = Q(p, Y);
  S.grp(plainMat(o.col ?? '#1F2A44', 0.05, 10, {n: 0.14, fr: 30, grit: 0.04}), {o: p, F: Y});
  S.box(q(0, 0.003, 0), [0.262 * s, 0.003, 0.162 * s], 0.002, Y);
  for (const d of [-1, 1]) {
    const F = turn(Y, 0, 0, -d * 4.2), c = q(d * 0.128 * s, 0.021, 0), P: Fr = {l: F.l, u: F.f, f: F.u};
    S.grp(PAPERM, {o: c, F}); S.box(add3(c, F.u, -0.0075), [0.112 * s, 0.0085, 0.149 * s], 0.002, F);
    S.grp(pages(P, c, 0.224 * s, 0.298 * s, {seed: (o.seed ?? 0) + d * 3, head: d > 0, mark: o.mark && d > 0}), {o: c, F}); S.box(add3(c, F.u, 0.0016), [0.1115 * s, 0.0009, 0.1485 * s], 0.0005, F);
  }
  if (!isLite()) { S.grp(satin('#8C8F94', 0.35)); for (const z of [-0.07, 0.07]) S.tor(q(0, 0.016, z * s), 0.0155, 0.0019, {l: Y.l, u: Y.f, f: Y.u}); }
};
/** xấp tờ rời: vài tờ lệch góc, tờ trên cùng có chữ */
export const looseSheets = (S: Scn, p: V3, yaw: number, o: {n?: number; seed?: number; head?: boolean} = {}) => {
  const n = o.n ?? 3, sd = o.seed ?? 0;
  for (let i = 0; i < n; i++) {
    const F = yawF(yaw + (rnd(i * 3.3 + sd) - 0.5) * 16), c = add3(p, [(rnd(i * 5.1 + sd) - 0.5) * 0.03, 0.0012 + i * 0.0016, (rnd(i * 7.7 + sd) - 0.5) * 0.03]);
    S.grp(i === n - 1 ? pages({l: F.l, u: F.f, f: F.u}, c, 0.21, 0.297, {seed: sd, head: o.head}) : PAPERM, {o: c, F}); S.box(c, [0.105, 0.0007, 0.1485], 0.0004, F);
  }
};
const GLASS: Mat = (h) => { const e = 1 - Math.abs(h.nx * h.dx + h.ny * h.dy + h.nz * h.dz); setc(h, [170, 182, 186]); h.tr = 0.9 - 0.62 * e * e; h.gl = 0.9; h.gp = 60; };
const WATER: Mat = (h) => { const e = 1 - Math.abs(h.nx * h.dx + h.ny * h.dy + h.nz * h.dz); setc(h, [120, 134, 138]); h.tr = 0.84 - 0.4 * e * e; h.gl = 0.7; h.gp = 60; };
/** ly nước thuỷ tinh: thành mỏng, mực nước, đáy dày */
export const tumbler = (S: Scn, p: V3, o: {h?: number; r?: number; fill?: number} = {}) => {
  const H = o.h ?? 0.105, r = o.r ?? 0.034, fl = o.fill ?? 0.62;
  S.grp(WATER, {cast: false, ao: 0.5}); S.cyl(add3(p, [0, 0.01, 0]), H * fl, r * 0.84, r * 0.92, ID, 0.002);
  S.grp(GLASS, {cast: false, ao: 0.5}); S.cyl(p, H, r * 0.92, r, ID, 0.004).cyl(add3(p, [0, 0.009, 0]), H, r * 0.86, r * 0.94, ID, 0.002, {cut: true});
};
/** bình nước có cổ thắt */
export const carafe = (S: Scn, p: V3) => {
  S.grp(WATER, {cast: false, ao: 0.5}); S.cyl(add3(p, [0, 0.008, 0]), 0.12, 0.05, 0.047, ID, 0.01);
  S.grp(GLASS, {cast: false, ao: 0.5}); S.cyl(p, 0.15, 0.056, 0.05, ID, 0.012, {k: 0.02}).cyl(add3(p, [0, 0.15, 0]), 0.075, 0.044, 0.028, ID, 0.004, {k: 0.03}).tor(add3(p, [0, 0.226, 0]), 0.029, 0.003);
};
export const pen = (S: Scn, p: V3, yaw: number, col = '#14161B') => { const F = yawF(yaw); S.grp(satin(col, 0.3)); S.cap(add3(add3(p, F.f, -0.062), [0, 0.0048, 0]), add3(add3(p, F.f, 0.05), [0, 0.0048, 0]), 0.0048, 0.0046).cap(add3(add3(p, F.f, 0.05), [0, 0.0048, 0]), add3(add3(p, F.f, 0.068), [0, 0.0042, 0]), 0.0036, 0.0012); S.grp(satin('#9A9DA3', 0.4), {cast: false}); S.cyl(add3(add3(p, F.f, 0.006), [0, 0.0048, 0]), 0.004, 0.0051, 0.0051, {l: F.l, u: F.f, f: F.u}, 0.0005); };
/** đèn bàn đồng mờ kiểu thư phòng: đế tròn, thân, chao kính xanh/đen, bóng ấm dưới chao. Trả điểm phát sáng */
export const deskLamp = (S: Scn, p: V3, yaw: number, o: {col?: string; on?: number; h?: number} = {}): V3 => {
  const F = yawF(yaw), q = Q(p, F), H = o.h ?? 0.36, B = brass(), on = o.on ?? 1;
  S.grp(B, {o: p, F}); S.cyl(p, 0.018, 0.078, 0.07, ID, 0.006).cyl(add3(p, [0, 0.018, 0]), 0.014, 0.034, 0.02, ID, 0.005).cyl(add3(p, [0, 0.03, 0]), H - 0.03, 0.008, 0.007, ID, 0.002).ell(add3(p, [0, H * 0.45, 0]), [0.014, 0.018, 0.014]);
  S.cap(q(-0.1, H, 0), q(0.1, H, 0), 0.006).cap(q(-0.1, H, 0), q(-0.1, H - 0.03, 0.03), 0.005).cap(q(0.1, H, 0), q(0.1, H - 0.03, 0.03), 0.005);
  S.grp((h) => { setc(h, hx(o.col ?? '#21412F'), 0.9); h.gl = 0.35; h.gp = 24; if (h.ny < -0.1) { setc(h, [255, 214, 150]); h.em = 0.85 * on; } else h.em = 0.1 * on; }, {o: q(0, H, 0.035), F, cast: false});
  S.cap(q(-0.122, H - 0.012, 0.035), q(0.122, H - 0.012, 0.035), 0.05).box(q(0, H - 0.09, 0.035), [0.2, 0.066, 0.1], 0.002, F, {cut: true, k: 0.004}).cap(q(-0.118, H - 0.024, 0.035), q(0.118, H - 0.024, 0.035), 0.042, 0.042, {cut: true});
  if (on > 0.02) { S.grp(emitMat('#FFDCA0', on), {cast: false, ao: 0}); S.cap(q(-0.09, H - 0.012, 0.035), q(0.09, H - 0.012, 0.035), 0.012); }
  return q(0, H - 0.03, 0.035);
};
export const mug = (S: Scn, p: V3, yaw = 0, col = '#C9C5BC') => { const F = yawF(yaw), q = Q(p, F); S.grp(plainMat(col, 0.12, 14, {n: 0.06, fr: 20, grit: 0.02}), {o: p, F}); S.cyl(p, 0.095, 0.036, 0.041, ID, 0.006).tor(q(0.045, 0.05, 0), 0.024, 0.005, {l: F.l, u: F.f, f: F.u}, 1, {k: 0.004}).cyl(add3(p, [0, 0.012, 0]), 0.1, 0.031, 0.036, ID, 0.003, {cut: true}); S.grp(plainMat('#24150D', 0.3, 30), {cast: false}); S.cyl(add3(p, [0, 0.07, 0]), 0.004, 0.0345, 0.0345, ID, 0.001); };

/* ═════════════ GHẾ ═════════════ */
/** ghế toà án: khung gỗ, tay vịn, đệm da dày, lưng da chần múi. p = điểm sàn dưới tâm mặt ngồi, deg = hướng người ngồi nhìn (như mannequin), y = cao mặt ngồi */
export const courtChair = (S: Scn, p: V3, F: Fr, o: {y?: number; back?: number; col?: string; wood?: string; w?: number; arms?: boolean} = {}) => {
  const y = o.y ?? 0.47, bk = o.back ?? 0.62, w = o.w ?? 0.29, col = o.col ?? '#1F3A2E', wd = joinery(o.wood ?? '#3E2616', 1, {seed: 2}), q = Q(p, F), BF = turn(F, 0, 9, 0), bc = q(0, y + 0.05 + bk / 2, -0.29 - bk * 0.06);
  S.grp(wd, {o: p, F});
  for (const x of [-1, 1]) { S.cap(q(x * (w - 0.02), 0, 0.2), q(x * (w - 0.025), y - 0.06, 0.2), 0.018, 0.024).cap(q(x * (w - 0.02), 0, -0.29), q(x * (w - 0.025), y - 0.05, -0.23), 0.018, 0.024); }
  S.box(q(0, y - 0.075, -0.01), [w, 0.032, 0.25], 0.01, F);
  // khung lưng + đỉnh lưng
  for (const x of [-1, 1]) S.box(add3(bc, F.l, x * (w - 0.012)), [0.021, bk / 2 + 0.03, 0.026], 0.008, BF);
  S.box(add3(bc, BF.u, bk / 2 + 0.03), [w + 0.008, 0.026, 0.032], 0.012, BF);
  if (o.arms !== false) for (const x of [-1, 1]) { S.cap(q(x * (w + 0.005), y + 0.21, 0.2), q(x * (w + 0.005), y + 0.225, -0.24), 0.021, 0.02, {k: 0.01}).cap(q(x * (w - 0.005), y - 0.06, 0.19), q(x * (w + 0.005), y + 0.21, 0.18), 0.017, 0.016, {k: 0.01}); S.ell(q(x * (w + 0.005), y + 0.208, 0.215), [0.026, 0.024, 0.028], F, {k: 0.01}); }
  S.grp(hide(col), {o: p, F}); S.box(q(0, y - 0.035, 0.0), [w - 0.03, 0.045, 0.235], 0.034, F);
  S.grp(tufted(col, BF, bc), {o: bc, F: BF}); S.box(add3(bc, BF.f, 0.012), [w - 0.034, bk / 2, 0.036], 0.026, BF);
};
/** ghế xoay văn phòng: chân sao 5 cánh, ty hơi, mâm, đệm, lưng lưới có khung, tay vịn */
export const swivelChair = (S: Scn, p: V3, F: Fr, o: {y?: number; col?: string} = {}) => {
  const y = o.y ?? 0.47, q = Q(p, F), col = o.col ?? '#23262C', BF = turn(F, 0, 8, 0), bc = q(0, y + 0.36, -0.285);
  S.grp(satin('#3A3D43', 0.25), {o: p, F});
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3, e = q(Math.cos(a) * 0.3, 0.075, Math.sin(a) * 0.3); S.cap(q(0, 0.12, 0), e, 0.02, 0.014, {k: 0.012}); S.ell(add3(e, [0, -0.045, 0]), [0.018, 0.029, 0.029], yawF(a * 57.3)); }
  S.cyl(q(0, 0.1, 0), y - 0.19, 0.026, 0.022, ID, 0.004).box(q(0, y - 0.085, 0), [0.12, 0.018, 0.14], 0.01, F);
  S.chain([q(0, y - 0.08, -0.1), q(0, y - 0.05, -0.3), q(0, y + 0.18, -0.335)], [0.02, 0.022, 0.018], {k: 0.01});
  for (const x of [-1, 1]) S.chain([q(x * 0.12, y - 0.08, 0), q(x * 0.285, y - 0.04, 0.0), q(x * 0.29, y + 0.17, 0.0)], [0.014, 0.016, 0.015], {k: 0.01}).box(q(x * 0.29, y + 0.185, 0.03), [0.036, 0.014, 0.125], 0.012, F, {k: 0.008});
  S.grp(plainMat(col, 0.03, 8, {n: 0.2, fr: 60, bump: 0.12, grit: 0.07}), {o: p, F});
  S.box(q(0, y - 0.04, 0.01), [0.245, 0.042, 0.235], 0.036, F).box(add3(bc, BF.f, 0.0), [0.225, 0.29, 0.03], 0.028, BF).box(add3(add3(bc, BF.u, -0.13), BF.f, 0.02), [0.19, 0.09, 0.026], 0.024, BF, {k: 0.03});
};

/* ═════════════ MÀN HÌNH + BÀN PHÍM ═════════════ */
/** màn hình mỏng: khung, chân, đế. c = tâm mặt hiển thị, F.f = hướng TỪ người xem TỚI màn hình. Mặt hiển thị là quad có id để dán dữ liệu */
export const flatPanel = (S: Scn, c: V3, F: Fr, w: number, hh: number, Y: number, id: string | undefined, o: {glow?: string; k?: number; pole?: boolean} = {}) => {
  S.grp(satin('#191B1F', 0.14), {o: c, F});
  S.box(add3(c, F.f, 0.014), [w / 2 + 0.008, hh / 2 + 0.009, 0.013], 0.005, F).box(add3(add3(c, F.f, 0.034), F.u, -0.02), [w * 0.24, hh * 0.24, 0.014], 0.01, F);
  if (o.pole !== false) {
    const b: V3 = [c[0] + F.f[0] * 0.09, Y, c[2] + F.f[2] * 0.09];
    S.grp(satin('#4A4D53', 0.25), {o: c, F}); S.cap(add3(b, [0, 0.01, 0]), [b[0], c[1] - 0.02, b[2]], 0.016).cap([b[0], c[1] - 0.02, b[2]], add3(c, F.f, 0.04), 0.014).box(add3(b, [0, 0.005, 0]), [0.12, 0.005, 0.085], 0.004, F);
  }
  const O = add3(add3(add3(c, F.l, -w / 2), F.u, -hh / 2), F.f, -0.0008);
  // bản xem nhanh trong Studio dò tia thô hơn: nhấc mặt màn hình ra 14 mm để vỏ máy không che mất nội dung
  S.quad(isLite() ? add3(O, F.f, -0.014) : O, mul3(F.l, w), mul3(F.u, hh), mul3(F.f, -1), emitMat(o.glow ?? '#0E1624', o.k ?? 0.96), {id, ao: false});
};
/** bàn phím rời: thân dốc nhẹ, từng hàng phím nổi */
export const keyboard = (S: Scn, p: V3, yaw: number, o: {col?: string; key?: string} = {}) => {
  const F = turn(yawF(yaw), 0, 3, 0), q = Q(p, F), kc = hx(o.key ?? '#2C2F35');
  S.grp(satin(o.col ?? '#16181C', 0.1), {o: p, F}); S.box(q(0, 0.009, 0), [0.222, 0.007, 0.068], 0.004, F);
  S.grp((h) => {
    // rãnh giữa các phím + chữ khắc mờ
    const u = ((h.lx / 0.0192 + 40 + 0.35 * Math.floor(h.lz / 0.0192 + 9)) % 1 + 1) % 1, v = ((h.lz / 0.0192 + 40) % 1 + 1) % 1, e = Math.min(u, 1 - u, v, 1 - v), k = fadeF(h, 0.012);
    setc(h, kc, 1 + 0.1 * n3(h.x * 90, h.y * 90, h.z * 90));
    if (h.ny > 0.6) { h.ao *= 1 - 0.7 * k * (1 - sstep(0.02, 0.12, e)); if (Math.abs(u - 0.42) < 0.12 && Math.abs(v - 0.6) < 0.12) mixc(h, [150, 154, 160], 0.4 * k); if (h.fp < 0.0025) h.dt = 1; }
    h.gl = 0.06; h.gp = 12; h.gk = 0.02;
  }, {o: p, F}); S.box(q(0, 0.019, 0), [0.216, 0.0045, 0.0625], 0.002, F);
};
/** mặt trên phím của keyboard tại p (để đặt đầu ngón): cao độ */
export const KEY_TOP = 0.0245;
export const mouse = (S: Scn, p: V3, yaw: number) => { const F = yawF(yaw); S.grp(satin('#1C1E22', 0.16), {o: p, F}); S.ell(add3(p, [0, 0.008, 0]), [0.031, 0.027, 0.055], F).box(add3(p, [0, -0.02, 0]), [0.05, 0.02, 0.08], 0.001, F, {cut: true}); };
export {yawF, clamp};
/** quả cầu (p, R) có lọt vào khung nhìn không (nới thêm `pad` mét cho bóng đổ): bỏ dựng đạo cụ ngoài khung để tiết kiệm */
export const seen = (S: Scn, p: V3, R: number, pad = 0.4): boolean => {
  const c = S.e.c, a = (c.yaw ?? 0) * (Math.PI / 180), b = (c.pitch ?? 0) * (Math.PI / 180), dx = p[0] - c.X, dy = p[1] - c.Y, dz = p[2] - c.Z;
  const x = dx * Math.cos(a) - dz * Math.sin(a), z1 = dx * Math.sin(a) + dz * Math.cos(a), y = dy * Math.cos(b) + z1 * Math.sin(b), z = -dy * Math.sin(b) + z1 * Math.cos(b), q = R + pad;
  if (z < -q) return false;
  const kx = 500 / c.F, ky = 290 / c.F;
  return Math.abs(x) < z * kx + q * Math.hypot(1, kx) && Math.abs(y) < z * ky + q * Math.hypot(1, ky);
};
