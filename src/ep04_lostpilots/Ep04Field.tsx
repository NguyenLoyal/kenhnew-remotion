/** TẬP #4 · SÂN BAY TRONG BÃO: nhà ga có dãy kính sáng đèn, ống lồng nối kín nhà ga ↔ cửa trước trái, xe mặt đất, cột đèn cao áp, tuyết 3 lớp.
 *  Hệ trục của bộ dò tia: máy bay quay mũi về +z thì bên TRÁI của nó là −x → ống lồng luôn ở phía −x. */
import React from 'react';
import {ID, add3, clamp, depthOf, f1, f2, loc, mix3, mul3, nrm3, pj, rnd, sub3, turn, type Fr, type HCam, type V3} from '../core/CoreEng';
import {emitMat, mixc, mulc, n3, plainMat, setc, sstep, type Mat, type Scn} from '../core/CoreRay';
import {seen} from '../core/CineKit';
import {cover, every, seam, skew, yawFr} from './Ep04Assets';
import {TYRE} from './Ep04Jet';

const SNOW: V3 = [208, 216, 226], STEEL = plainMat('#6B737D', 0.12, 12, {n: 0.2, fr: 3, grit: 0.06}), DARK = plainMat('#22262D', 0.05, 8, {n: 0.3, fr: 6, grit: 0.07});
/** phủ tuyết lên mặt ngửa */
const capS = (m: Mat, sn: number): Mat => (h) => { m(h); if (sn && h.ny > 0.55) mixc(h, SNOW, sn * sstep(0.55, 0.8, h.ny) * (0.8 + 0.2 * n3(h.x * 2.2, 3, h.z * 2.2))); };

/* ═════════════ NHÀ GA ═════════════ */
export type Term = {/** một điểm trên chân mặt tiền */ p: V3; /** hướng mặt tiền nhìn ra sân (độ) */ yaw: number; /** trải từ x0 tới x1 dọc mặt tiền */ x: [number, number]; snow?: number; /** độ sáng kính */ k?: number};
/** nhà ga hai tầng: bệ bê tông có cửa kho, tầng kính sáng ấm có nan + trần đèn + hàng ghế phía trong, cột, mái đua phủ tuyết */
export const terminal = (S: Scn, o: Term) => {
  const F = yawFr(o.yaw), q = (x: number, y: number, z: number): V3 => loc(o.p, F, [x, y, z]), [a, b] = o.x, L = b - a, m = (a + b) / 2, sn = o.snow ?? 0, k = o.k ?? 1, n = F.f;
  // tầng kính: lùi 0.7 m sau cột. Mỗi ô 1.6 m; ánh trần sáng, hàng ghế tối phía dưới, vài khoang tắt đèn
  S.quad(q(a, 4.5, -0.7), mul3(F.l, L), [0, 4.1, 0], n, (h) => {
    const X = h.u * L, v = h.v, bay = Math.floor(X / 9.6), on = 0.62 + 0.38 * rnd(bay * 3.1 + 2), px = X + (h.dx * F.l[0] + h.dz * F.l[2]) * 2.4, back = n3(px * 0.45, v * 2, 3);
    setc(h, [255, 206, 142], (0.46 + 0.34 * sstep(0.25, 1, v) + 0.16 * back) * on); const strip = every(px, 3.2); if (v > 0.78 && v < 0.84 && strip < 1.15) setc(h, [255, 240, 214], on);
    if (v < 0.24 && every(px, 2.1) < 0.86 && rnd(Math.round(px / 2.1) * 1.9) > 0.25) mulc(h, 0.34 + 0.3 * (v / 0.24)); if (every(px + 1.4, 9.6) < 0.22) mulc(h, 0.5);
    h.em = 0.86 * k; const g = Math.max(cover(h, every(X, 1.6), 0.1), cover(h, Math.abs(v - 0.34) * 4.1, 0.07)); mixc(h, [44, 50, 60], g); h.em *= 1 - 0.95 * g; h.gl = 0.2; h.gp = 30;
  }, {ao: false});
  // tầng trệt: tấm ốp, cửa cuốn, đèn tường hắt xuống
  S.quad(q(a, 0, -0.12), mul3(F.l, L), [0, 4.3, 0], n, (h) => {
    const X = h.u * L, y = h.v * 4.3; setc(h, [104, 110, 120], 0.86 + 0.24 * (n3(X * 0.8, y * 0.5, 2) - 0.5)); seam(h, every(X, 2.4), 0.03, 0.4, skew(h)); seam(h, Math.abs(y - 2.9), 0.04, 0.4);
    const d = every(X + 4.8, 9.6); if (d < 1.9 && y < 3.1) { const open = rnd(Math.round((X + 4.8) / 9.6) * 5.7) > 0.72; setc(h, open ? [255, 196, 124] : [70, 77, 88], open ? 0.8 - 0.1 * y : 0.9 + 0.16 * (((y * 5) % 1 + 1) % 1)); if (open) h.em = 0.6 * k; }
    const w = every(X, 9.6), gl = Math.max(0, 1 - Math.hypot(w / 1.5, (y - 3.3) / 2.6)) * (y < 3.6 ? 1 : 0); mixc(h, [255, 196, 118], 0.55 * gl * gl * k); if (gl > 0.3) h.em = Math.max(h.em, 0.3 * gl * k); if (sn) mixc(h, SNOW, 0.7 * sstep(0.9, 0.1, y + n3(X * 0.6, 1, 4) * 0.7)); h.gk = 0.05;
  }, {ao: false});
  S.grp(capS(plainMat('#565E69', 0.08, 10, {n: 0.16, fr: 1.4, grit: 0.05}), sn), {o: q(m, 4, 0), F}); S.box(q(m, 4.4, -0.3), [L / 2, 0.24, 0.7], 0.05, F).box(q(m, 8.95, -0.5), [L / 2, 0.38, 1.9], 0.08, F).box(q(m, 9.5, -2.4), [L / 2, 0.5, 1.6], 0.06, F);
  for (let x = Math.ceil(a / 9.6) * 9.6; x <= b; x += 9.6) { const c = q(x, 4.3, 0); if (seen(S, c, 5)) S.box(c, [0.26, 4.3, 0.26], 0.05, F); }
  S.grp(emitMat('#FFC680', 0.9 * k), {cast: false, ao: 0}); for (let x = Math.ceil(a / 9.6) * 9.6; x <= b; x += 9.6) { const c = q(x, 3.5, 0.34); if (seen(S, c, 0.6)) S.box(c, [0.16, 0.08, 0.1], 0.03, F); }
  S.grp(capS(plainMat('#4A525D', 0.06, 9, {n: 0.2, fr: 1, grit: 0.06}), sn), {o: q(m, 10, -5), F}); for (let x = a + 7; x < b; x += 17) { const c = q(x + 4 * rnd(x), 10.9, -4.5); if (seen(S, c, 3)) S.box(c, [2.4, 0.95, 1.5], 0.06, F); }
};

/* ═════════════ ỐNG LỒNG ═════════════ */
/** ống lồng thật: đoạn nối cố định từ nhà ga → tháp xoay trên trụ → hai đoạn ống lồng vào nhau → buồng lái xoay → mái bạt xếp ôm cửa.
 *  wall = điểm trên mặt tiền nhà ga, a = tâm tháp xoay, door = điểm cửa trên vỏ máy bay, n = pháp tuyến vỏ tại cửa (hướng ra ngoài) */
export const jetBridge = (S: Scn, o: {wall: V3; a: V3; door: V3; n: V3; snow?: number; lit?: number; gy?: number; lod?: 1 | 2; alb?: number}) => {
  const al = o.alb ?? 1, gy = o.gy ?? 0, sn = o.snow ?? 0, lit = o.lit ?? 0, up: V3 = [0, 1, 0], cab = add3(o.door, o.n, 3.0), fr = (d: V3): Fr => { const f = nrm3(d), l = nrm3([f[2], 0, -f[0]]); const u: V3 = [f[1] * l[2] - f[2] * l[1], f[2] * l[0] - f[0] * l[2], f[0] * l[1] - f[1] * l[0]]; return {l, u: u[1] < 0 ? mul3(u, -1) : u, f}; };
  const tube = (ins: boolean): Mat => (h) => {
    setc(h, ins ? [124, 132, 142] : [140, 147, 156], al * (0.9 + 0.12 * n3(h.lx, h.ly * 2, h.lz * 0.8))); const side = Math.abs(h.ax) > 0.6; if (side) mulc(h, 0.9 + 0.16 * Math.abs(((h.lz * 1.9) % 1 + 1) % 1 - 0.5) * 2);
    if (side && !ins && h.ly > -0.05 && h.ly < 0.78) { const w = every(h.lz, 1.7), v = Math.max(cover(h, Math.abs(w), 0.3, skew(h)), cover(h, Math.abs(h.ly - 0.365) - 0.38, 0.05)); if (Math.abs(h.ly - 0.365) < 0.38) { const r: V3 = [30, 38, 50], g = 1 - v; mixc(h, r, g); mixc(h, [255, 214, 154], 0.78 * lit * g); h.em = 0.74 * lit * g; } }
    if (sn && h.ny > 0.6) mixc(h, SNOW, 0.92 * sn); h.gl = 0.06; h.gk = 0.05;
  };
  const seg = (A: V3, B: V3, hw: number, hh: number, mat: Mat) => { const d = sub3(B, A), L = Math.hypot(...d), F = fr(d), c = add3(A, F.f, L / 2); S.grp(mat, {o: c, F}); S.box(c, [hw, hh, L / 2], 0.1, F); return {F, L}; };
  seg(add3(o.wall, nrm3(sub3(o.a, o.wall)), -1.2), o.a, 1.35, 1.35, tube(false));
  const d = sub3(cab, o.a), F = fr(d), L = Math.hypot(...d), mid = add3(o.a, F.f, L * 0.56);
  seg(o.a, add3(mid, F.f, 1.2), 1.34, 1.3, tube(false)); seg(mid, cab, 1.56, 1.48, tube(false));
  // tháp xoay + trụ, buồng xoay đầu máy bay
  const shell: Mat = (h) => { plainMat('#8C939C', 0.08, 10, {n: 0.14, fr: 2, grit: 0.05})(h); mulc(h, al); if (sn && h.ny > 0.55) mixc(h, SNOW, sn * sstep(0.55, 0.8, h.ny)); }; S.grp(shell, {o: o.a}); S.cyl([o.a[0], o.a[1] - 1.65, o.a[2]], 3.3, 1.95, 1.95, ID, 0.08).cyl([cab[0], cab[1] - 1.6, cab[2]], 3.2, 1.85, 1.85, ID, 0.08); S.grp(STEEL, {o: o.a}); S.cyl([o.a[0], gy, o.a[2]], o.a[1] - 1.6 - gy, 0.5, 0.42, ID, 0.03).cyl([o.a[0], gy, o.a[2]], 0.5, 1.1, 1.0, ID, 0.05);
  // mái bạt xếp: nhiều nếp cao su, mép trong ôm sát vỏ máy bay
  const N = fr(mul3(o.n, -1)), c0 = add3(o.door, o.n, 0.72); S.grp((h) => { setc(h, [38, 42, 50], 0.8 + 0.5 * Math.abs(((h.lz * 4.2) % 1 + 1) % 1 - 0.5)); if (sn && h.ny > 0.6) mixc(h, SNOW, 0.7 * sn); h.gk = 0.07; }, {o: c0, F: N}); S.box(c0, [1.42, 1.42, 0.86], 0.22, N).box(add3(c0, up, -0.1), [1.02, 1.12, 1.2], 0.04, N, {cut: true});
  S.grp(shell, {o: c0, F: N}); S.box(add3(c0, o.n, 1.3), [1.5, 1.5, 0.7], 0.08, N);
  // trục bánh nâng: hai cột, dầm, hai bánh đôi
  const g = add3(o.a, F.f, L * 0.84), H: Fr = {l: F.l, u: up, f: nrm3([F.f[0], 0, F.f[2]])}; S.grp(STEEL, {o: g}); for (const x of [-1.75, 1.75]) S.box(add3([g[0], (gy + 1.2 + g[1] + 1.0) / 2, g[2]], F.l, x), [0.17, (g[1] + 1.0 - gy - 1.2) / 2, 0.2], 0.03, H); S.box([g[0], gy + 1.34, g[2]], [1.95, 0.16, 0.34], 0.05, H).box([g[0], gy + 0.9, g[2]], [0.26, 0.4, 0.22], 0.05, H).cap(add3([g[0], gy + 0.55, g[2]], F.l, -1.24), add3([g[0], gy + 0.55, g[2]], F.l, 1.24), 0.1).box([g[0], g[1] - 1.7, g[2]], [1.9, 0.13, 0.26], 0.04, H);
  S.grp(TYRE); for (const x of [-0.95, 0.95]) S.cyl(add3([g[0], gy + 0.55, g[2]], F.l, x - 0.22), 0.44, 0.55, 0.55, {l: up, u: F.l, f: H.f}, 0.12);
  if ((o.lod ?? 2) > 1 && lit) { S.grp(emitMat('#FFD9A0', lit), {cast: false, ao: 0}); S.ell(add3(add3(cab, up, -1.72), o.n, 0.4), 0.13); }
};

/* ═════════════ XE MẶT ĐẤT ═════════════ */
export type Gse = {snow?: number; col?: string; /** đèn chớp cam trên nóc 0..1 */ lamp?: number; /** fuel = xe bồn nhiên liệu · ice = xe phá băng có cần nâng · tug = đầu kéo đẩy máy bay */ kind?: 'fuel' | 'ice' | 'tug'; /** đèn pha 0..1 */ head?: number; /** mức chi tiết: 1 = xa (rút gọn chi tiết li ti), 2 = cận cảnh đầy đủ (tự giảm khi cách máy > 26 m) */ lod?: 1 | 2; /** số khung để đầu cần/vòi phun xe phá băng có vi chuyển động tự nhiên */ f?: number};
const GLASS: Mat = (h) => { setc(h, [20, 26, 36]); mixc(h, [112, 128, 150], 0.14 + 0.44 * sstep(-0.28, 0.42, h.ly)); h.gl = 0.58; h.gp = 52; };
const HAZ = (sn = 0): Mat => (h) => {
  const s = (((h.lx + h.ly) * 3.4) % 1 + 1) % 1;
  setc(h, s < 0.5 ? [214, 170, 40] : [30, 31, 34]);
  if (sn && h.ny > 0.52) mixc(h, SNOW, sn * sstep(0.52, 0.78, h.ny) * (0.78 + 0.22 * n3(h.x * 3.4, 2, h.z * 3.4)));
  else if (sn && h.y < 0.52) mixc(h, SNOW, sn * 0.22 * sstep(0.45, 0.85, n3(h.x * 6, h.y * 9, h.z * 6)));
  h.dt = 1; h.gk = 0.04;
};
const SNOWM: Mat = (h) => { setc(h, SNOW, 0.94 + 0.1 * n3(h.x * 6, h.y * 6, h.z * 6)); h.gl = 0.06; h.gp = 10; h.gk = 0.08; };
/** dựng dầm hộp vát cạnh chạy từ điểm A tới B (tiết diện chữ nhật hw × hh): dùng cho cần cẩu xe phá băng */
const beamBox = (S: Scn, A: V3, B: V3, hw: number, hh: number, r = 0.02) => {
  const d = sub3(B, A), L = Math.hypot(...d), f = nrm3(d);
  const l = nrm3([f[2], 0, -f[0]]), u: V3 = [f[1] * l[2] - f[2] * l[1], f[2] * l[0] - f[0] * l[2], f[0] * l[1] - f[1] * l[0]];
  const F: Fr = {l, u: u[1] < 0 ? mul3(u, -1) : u, f}, c = add3(A, f, L / 2);
  S.box(c, [hw, hh, L / 2], r, F);
};
/** cabin COE sắc cạnh + khung gầm đôi + cản sọc vàng–đen + vòm bánh/chắn bùn + lốp lì & mâm la-zăng khoét sâu (dùng chung cho xe bồn fuel & xe phá băng ice) */
const heavyChassis = (S: Scn, p: V3, F: Fr, q: (x: number, y: number, z: number) => V3, W: Fr, sn: number, hd: number, lamp: number, lod: 1 | 2, cabCol: string) => {
  const wr = 0.5, zs = [2.52, -1.52, -2.72], G = {o: p, F}, hi = lod > 1;
  const body = capS(plainMat(cabCol, 0.09, 12, {n: 0.14, fr: 3, grit: 0.05}), sn);
  const cabMat: Mat = (h) => {
    body(h);
    if (Math.abs(h.ax) > 0.65 && h.ly > 0.64 && h.ly < 2.34) {
      seam(h, Math.abs(h.lz - 2.08), 0.018, 0.52);
      seam(h, Math.abs(h.lz - 3.56), 0.018, 0.45);
    }
    seam(h, Math.abs(h.ly - 1.42), 0.022, 0.36);
    if (h.ly < 0.85) mulc(h, 0.86 + 0.14 * sstep(0.55, 0.85, h.ly));
  };
  const darkSnow = capS(DARK, sn), gunmetal = plainMat('#3A414A', 0.18, 16, {n: 0.16, fr: 5, grit: 0.05});
  // ── CABIN SẮC CẠNH (COE công nghiệp)
  S.grp(cabMat, G);
  S.box(q(0, 1.01, 2.86), [1.12, 0.41, 0.9], 0.04, F).box(q(0, 1.91, 2.83), [1.11, 0.51, 0.88], 0.052, F);
  S.cyl(q(-1.4, wr, zs[0]), 2.8, wr + 0.115, wr + 0.115, W, 0.015, {cut: true});
  S.box(q(0, 1.94, 3.69), [0.97, 0.35, 0.11], 0.014, F, {cut: true});
  S.box(q(0, 1.94, 2.88), [1.16, 0.32, 0.56], 0.014, F, {cut: true});
  if (hi) {
    S.box(q(0, 1.09, 3.74), [0.64, 0.21, 0.09], 0.01, F, {cut: true});
    for (const x of [-1, 1]) {
      S.box(q(x * 0.88, 0.9, 3.74), [0.165, 0.092, 0.09], 0.01, F, {cut: true});
      S.box(q(x * 1.08, 0.72, 3.42), [0.12, 0.135, 0.21], 0.01, F, {cut: true});
    }
  }
  // kính lái + kính hông đặt sâu trong hốc
  S.grp(GLASS, {o: q(0, 1.94, 3.61), F, cast: false});
  S.box(q(0, 1.94, 3.61), [0.96, 0.34, 0.016], 0.006, F);
  for (const x of [-1, 1]) S.box(q(x * 1.045, 1.94, 2.88), [0.016, 0.31, 0.55], 0.005, F);
  // khung viền kính, trụ giữa, gạt mưa, tấm che nắng, lưới tản nhiệt, gương West-Coast, tay nắm cửa, bậc bước
  S.grp(DARK, {o: p, F, cast: false});
  S.box(q(0, 2.38, 3.78), [1.04, 0.022, 0.13], 0.006, turn(F, 0, -16, 0));
  S.box(q(0, 1.09, 3.695), [0.635, 0.205, 0.028], 0.004, F);
  for (const x of [-1, 1]) S.box(q(x * 1.43, 1.97, 3.64), [0.026, 0.235, 0.115], 0.012, F);
  if (hi) {
    S.box(q(0, 2.285, 3.645), [0.975, 0.02, 0.03], 0.005, F).box(q(0, 1.595, 3.645), [0.975, 0.022, 0.03], 0.005, F);
    for (const x of [-0.96, 0, 0.96]) S.box(q(x, 1.94, 3.645), [0.02, 0.345, 0.03], 0.005, F);
    S.cap(q(-0.68, 1.58, 3.68), q(-0.2, 1.78, 3.65), 0.01).cap(q(0.16, 1.58, 3.68), q(0.64, 1.78, 3.65), 0.01);
    for (const x of [-1, 1]) {
      S.box(q(x * 1.06, 2.255, 2.88), [0.018, 0.018, 0.565], 0.004, F).box(q(x * 1.06, 1.625, 2.88), [0.018, 0.018, 0.565], 0.004, F);
      S.box(q(x * 1.06, 1.94, 2.325), [0.018, 0.32, 0.02], 0.004, F).box(q(x * 1.06, 1.94, 3.435), [0.018, 0.32, 0.02], 0.004, F).box(q(x * 1.06, 1.94, 3.22), [0.016, 0.31, 0.014], 0.004, F);
      S.box(q(x * 1.125, 1.32, 2.3), [0.018, 0.048, 0.092], 0.008, F).box(q(x * 1.145, 1.32, 2.3), [0.01, 0.016, 0.068], 0.005, F);
      S.box(q(x * 0.88, 0.9, 3.68), [0.162, 0.09, 0.02], 0.005, F);
      S.box(q(x * 0.88, 0.992, 3.74), [0.172, 0.014, 0.038], 0.004, F).box(q(x * 0.88, 0.808, 3.74), [0.172, 0.014, 0.038], 0.004, F);
      S.box(q(x * 1.43, 1.64, 3.64), [0.022, 0.075, 0.095], 0.01, F);
    }
    S.grp(gunmetal, {o: p, F, cast: false});
    for (const y of [0.93, 1.01, 1.09, 1.17, 1.25]) S.box(q(0, y, 3.735), [0.615, 0.015, 0.022], 0.004, F);
    for (const x of [-0.22, 0.22]) S.box(q(x, 1.09, 3.715), [0.015, 0.195, 0.018], 0.004, F);
    for (const x of [-1, 1]) {
      S.cap(q(x * 1.11, 2.27, 3.36), q(x * 1.43, 2.27, 3.64), 0.014).cap(q(x * 1.11, 1.54, 3.36), q(x * 1.43, 1.54, 3.64), 0.014).cap(q(x * 1.43, 1.52, 3.64), q(x * 1.43, 2.29, 3.64), 0.014).cap(q(x * 1.11, 2.18, 3.66), q(x * 1.43, 2.22, 3.64), 0.011);
      S.cap(q(x * 1.15, 1.18, 2.09), q(x * 1.15, 1.72, 2.09), 0.013);
      S.box(q(x * 1.04, 0.67, 3.42), [0.085, 0.015, 0.195], 0.005, F).box(q(x * 1.06, 0.44, 3.42), [0.085, 0.015, 0.195], 0.005, F);
      S.cap(q(x * 1.06, 0.62, 3.26), q(x * 1.06, 0.44, 3.26), 0.01).cap(q(x * 1.06, 0.62, 3.58), q(x * 1.06, 0.44, 3.58), 0.01);
    }
  } else {
    S.box(q(0, 1.94, 3.645), [0.022, 0.34, 0.026], 0.005, F);
    for (const x of [-1, 1]) S.cap(q(x * 1.11, 2.25, 3.38), q(x * 1.43, 2.25, 3.64), 0.015);
  }
  // cụm đèn pha chữ nhật + xi-nhan cam + đèn định vị nóc
  if (hd > 0) {
    S.grp((h) => { const fl = 0.9 + 0.1 * Math.sin(h.ly * 140); setc(h, [255, 242, 214], fl); h.em = 0.95 * hd; h.gl = 0.45; h.gp = 30; }, {o: p, F, cast: false, ao: 0});
    for (const x of [-1, 1]) S.box(q(x * 0.835, 0.9, hi ? 3.722 : 3.765), [0.095, 0.066, 0.015], 0.006, F);
    S.grp(emitMat('#F29A2B', 0.65 * hd), {o: p, F, cast: false, ao: 0});
    for (const x of [-1, 1]) S.box(q(x * 0.985, 0.9, hi ? 3.724 : 3.766), [0.036, 0.066, 0.014], 0.005, F);
    if (hi) for (const x of [-0.54, 0, 0.54]) S.box(q(x, 2.435, 3.63), [0.055, 0.018, 0.028], 0.006, F);
  }
  // đèn xoay cảnh báo màu hổ phách nổi rõ trên nóc cabin
  S.grp(DARK, {o: p, F, cast: false});
  S.cyl(q(0, 2.42, 3.16), 0.075, 0.145, 0.13, ID, 0.01).cyl(q(0, 2.71, 3.16), 0.022, 0.09, 0.082, ID, 0.008);
  S.grp((h) => { const rib = 0.88 + 0.14 * Math.sin(Math.atan2(h.lx, h.lz - 3.16) * 14); setc(h, [255, 148, 28], rib); h.em = 0.52 + 0.48 * lamp; h.gl = 0.5; h.gp = 34; }, {o: p, F, cast: false, ao: 0});
  S.cyl(q(0, 2.495, 3.16), 0.215, 0.116, 0.096, ID, 0.028);

  // ── KHUNG GẦM ĐÔI & CẢN SỌC VÀNG–ĐEN SẮC NÉT + TUYẾT TỰ NHIÊN
  S.grp(DARK, G);
  for (const x of [-0.46, 0.46]) S.box(q(x, 0.78, -1.12), [0.065, 0.135, 2.98], 0.012, F);
  S.box(q(0, 0.78, 1.64), [0.52, 0.1, 0.09], 0.01, F);
  S.grp(HAZ(sn), {o: q(0, 0.48, 3.83), F}); S.box(q(0, 0.48, 3.83), [1.14, 0.125, 0.095], 0.018, F);
  S.grp(HAZ(sn), {o: q(0, 0.62, -4.12), F}); S.box(q(0, 0.62, -4.12), [1.12, 0.12, 0.065], 0.018, F);
  if (hi) {
    S.grp(emitMat('#D83226', 0.85), {o: p, F, cast: false, ao: 0});
    for (const x of [-0.88, 0.88]) S.box(q(x, 0.78, -4.12), [0.13, 0.055, 0.025], 0.008, F);
    if (sn > 0.2) {
      S.grp(SNOWM, {o: p, F, cast: false});
      S.ell(q(-0.62, 0.61, 3.83), [0.46, 0.032, 0.078], F).ell(q(0.08, 0.612, 3.84), [0.52, 0.036, 0.082], F).ell(q(0.76, 0.608, 3.82), [0.34, 0.028, 0.075], F);
    }
  }
  // ── CHẮN BÙN & VÒM BÁNH XE SẮC NÉT + LỐP ĐEN LÌ + MÂM LA-ZĂNG KHOÉT SÂU
  S.grp(darkSnow, G);
  for (const x of [-1, 1]) S.tor(q(x * 1.11, wr + 0.01, zs[0]), wr + 0.125, 0.034, W);
  S.box(q(0, 0.24, zs[0]), [1.4, 0.24, 0.9], 0.01, F, {cut: true});
  for (const x of [-1, 1]) {
    S.box(q(x * 0.94, 1.075, -2.12), [0.22, 0.022, 1.24], 0.008, F);
    S.box(q(x * 0.94, 0.84, -0.84), [0.21, 0.24, 0.022], 0.008, turn(F, 0, 24, 0));
    S.box(q(x * 0.94, 0.84, -3.4), [0.21, 0.24, 0.022], 0.008, turn(F, 0, -24, 0));
    if (hi) S.box(q(x * 0.94, 0.36, -3.46), [0.2, 0.22, 0.012], 0.005, F);
  }
  const tyreM: Mat = (h) => {
    TYRE(h);
    if (sn) {
      const edge = 1 - sstep(0.55, 0.82, Math.abs(h.ax));
      mixc(h, SNOW, sn * 0.42 * edge * sstep(0.35, 0.72, n3(h.x * 5, h.y * 5, h.z * 5)));
      if (h.y < 0.12) mixc(h, SNOW, sn * 0.45 * (1 - h.y / 0.12));
    }
  };
  S.grp(tyreM, G);
  for (const z of zs) {
    const tw = z > 0 ? 0.34 : 0.38, cx = z > 0 ? 0.92 : 0.91;
    for (const x of [-1, 1]) {
      S.cyl(q(x * cx - tw / 2, wr, z), tw, wr, wr, W, 0.075);
      if (hi) S.cyl(q(x > 0 ? cx + tw / 2 - 0.095 : -cx - tw / 2 - 0.045, wr, z), 0.14, 0.285, 0.285, W, 0.012, {cut: true});
    }
  }
  const rimM: Mat = hi
    ? (h) => {
        plainMat('#8B939D', 0.26, 18, {n: 0.16, fr: 8, grit: 0.05})(h);
        let dz = 9; for (const z of zs) if (Math.abs(h.lz - z) < Math.abs(dz)) dz = h.lz - z;
        const dy = h.ly - wr, rr = Math.hypot(dz, dy), a = Math.atan2(dy, dz);
        if (rr > 0.155 && rr < 0.225 && Math.cos(a * 6) > 0.56) mulc(h, 0.26);
        else if (rr > 0.112 && rr < 0.142 && Math.cos(a * 10) > 0.62) mulc(h, 0.42);
        if (rr > 0.235 && Math.abs(h.ax) > 0.6) mulc(h, 0.72);
      }
    : STEEL;
  S.grp(rimM, {o: p, F, cast: false});
  for (const z of zs) {
    const tw = z > 0 ? 0.34 : 0.38, ox = (z > 0 ? 0.92 : 0.91) + tw / 2;
    for (const x of [-1, 1]) {
      if (hi) S.tor(q(x * (ox - 0.016), wr, z), 0.272, 0.026, W);
      S.cyl(q(x > 0 ? ox - (hi ? 0.092 : 0.025) : -ox + (hi ? 0.062 : -0.005), wr, z), 0.03, 0.268, 0.268, W, 0.006);
    }
  }
  if (hi) {
    S.grp(DARK, {o: p, F, cast: false});
    for (const z of zs) {
      const tw = z > 0 ? 0.34 : 0.38, ox = (z > 0 ? 0.92 : 0.91) + tw / 2;
      for (const x of [-1, 1]) S.cyl(q(x > 0 ? ox - 0.075 : -ox + 0.005, wr, z), 0.07, x > 0 ? 0.095 : 0.08, x > 0 ? 0.08 : 0.095, W, 0.012);
    }
  }
};
/** xe phục vụ mặt đất đồng bộ chuẩn công nghiệp sắc cạnh: xe bồn Jet-A (fuel), xe phá băng có cần thủy lực & giỏ phun (ice), xe đẩy máy bay Pushback Tug (tug). Mũi xe hướng +f */
export const gse = (S: Scn, p: V3, yaw: number, o: Gse = {}) => {
  const F = yawFr(yaw), q = (x: number, y: number, z: number) => loc(p, F, [x, y, z]), sn = o.snow ?? 0, kind = o.kind ?? 'fuel', G = {o: p, F}, hd = o.head ?? 1, W: Fr = {l: F.u, u: F.l, f: F.f};
  if (!seen(S, q(0, kind === 'ice' ? 2.6 : 1.5, 0), kind === 'tug' ? 3.6 : 6.2)) return;
  const dist = Math.max(1, depthOf(S.e.c, q(0, 1.5, 0))), lod: 1 | 2 = o.lod ?? (dist > 26 ? 1 : 2), hi = lod > 1, lamp = o.lamp ?? 0;
  const steelSnow = capS(STEEL, sn), darkSnow = capS(DARK, sn);

  /* ── 1. XE BỒN TIẾP NHIÊN LIỆU JET-A (fuel) ── */
  if (kind === 'fuel') {
    heavyChassis(S, p, F, q, W, sn, hd, lamp, lod, o.col ?? '#9E9F98');
    // gối đỡ bồn + ống xả đứng + bầu lọc nhiên liệu trong khe khung gầm
    S.grp(DARK, G); for (const z of [0.74, -0.96, -3.22]) S.box(q(0, 1.0, z), [0.68, 0.2, 0.11], 0.015, F);
    S.grp(STEEL, G);
    S.cyl(q(-0.78, 0.92, 1.68), 1.78, 0.065, 0.062, ID, 0.012);
    if (hi) S.cap(q(-0.78, 2.68, 1.68), q(-0.88, 2.8, 1.62), 0.052, 0.046).cyl(q(0.54, 0.92, 1.62), 0.76, 0.135, 0.135, ID, 0.025).cap(q(0.54, 1.48, 1.62), q(0.54, 1.48, 1.24), 0.036);
    // cụm bồn Jet-A + đai tăng cứng + cổ nắp bồn + lan can mảnh
    S.grp((h) => {
      plainMat('#B2B7BC', 0.16, 16, {n: 0.12, fr: 1.6, grit: 0.05})(h);
      seam(h, every(h.lz + 0.65, 1.28), 0.032, 0.45);
      if (Math.abs(h.ax) > 0.52) {
        if (Math.abs(h.ly - 1.78) < 0.115) setc(h, [158, 56, 36], 0.92);
        else if (Math.abs(Math.abs(h.ly - 1.78) - 0.128) < 0.014) setc(h, [42, 46, 52], 0.9);
      }
      if (h.ly < 1.38) mulc(h, 0.8 + 0.2 * sstep(1.12, 1.38, h.ly));
      if (sn && h.ny > 0.5) mixc(h, SNOW, sn * sstep(0.5, 0.78, h.ny) * (0.76 + 0.24 * n3(h.x * 2.1, 2, h.z * 2.1)));
    }, G);
    S.box(q(0, 1.86, -1.28), [1.13, 0.72, 2.58], 0.3, F);
    S.grp(steelSnow, G);
    for (const z of [0.74, -1.28, -3.28]) S.box(q(0, 1.86, z), [1.142, 0.73, 0.024], 0.305, F);
    S.box(q(0, 2.585, -1.28), [0.42, 0.02, 2.28], 0.008, F);
    if (hi) {
      for (const x of [-0.46, 0.46]) S.box(q(x, 2.615, -1.28), [0.028, 0.042, 2.3], 0.008, F);
      for (const z of [0.44, -1.28, -2.96]) S.cyl(q(0, 2.58, z), 0.165, 0.245, 0.225, ID, 0.02).cyl(q(0, 2.745, z), 0.055, 0.205, 0.19, ID, 0.016);
      S.grp(STEEL, {o: p, F, cast: false});
      for (const x of [-0.48, 0.48]) {
        S.cap(q(x, 3.04, 0.96), q(x, 3.04, -3.54), 0.017).cap(q(x, 2.83, 0.96), q(x, 2.83, -3.54), 0.014);
        for (const z of [0.96, -0.54, -2.04, -3.54]) S.cap(q(x, 2.6, z), q(x, 3.04, z), 0.017);
      }
    }
    // tủ van bơm & cuộn ống giữa 2 trục bánh
    S.grp(capS(plainMat('#7E848C', 0.12, 12, {n: 0.14, fr: 4, grit: 0.05}), sn), G);
    S.box(q(0.84, 0.82, 0.34), [0.28, 0.34, 0.82], 0.02, F).box(q(-0.84, 0.8, 0.34), [0.26, 0.3, 0.76], 0.022, F);
    if (hi) {
      S.box(q(1.04, 0.82, -0.07), [0.18, 0.26, 0.32], 0.012, F, {cut: true}).box(q(1.04, 0.82, 0.71), [0.18, 0.26, 0.36], 0.012, F, {cut: true});
      S.grp(TYRE, {o: p, F, cast: false}); S.tor(q(0.99, 0.82, -0.07), 0.185, 0.068, W);
      S.grp(STEEL, {o: p, F, cast: false});
      S.cyl(q(0.92, 0.82, -0.07), 0.024, 0.22, 0.22, W, 0.006).cyl(q(1.06, 0.82, -0.07), 0.024, 0.22, 0.22, W, 0.006);
      S.cap(q(1.01, 0.72, 0.4), q(1.01, 0.72, 1.02), 0.032).cap(q(1.01, 0.72, 0.54), q(1.01, 1.14, 0.54), 0.025).cap(q(1.01, 0.72, 0.88), q(1.01, 1.14, 0.88), 0.025);
      S.grp(plainMat('#B23326', 0.14, 14, {grit: 0.04}), {o: p, F, cast: false});
      S.tor(q(1.07, 0.72, 0.54), 0.062, 0.014, W).tor(q(1.07, 0.72, 0.88), 0.062, 0.014, W).cyl(q(1.075, 0.82, -0.07), 0.028, 0.055, 0.05, W, 0.006);
      S.grp(plainMat('#DDE2E8', 0.12, 14), {o: p, F, cast: false});
      S.cyl(q(1.02, 0.96, 0.58), 0.022, 0.056, 0.056, W, 0.006).box(q(1.025, 0.96, 0.84), [0.018, 0.055, 0.11], 0.006, F);
    }
    return;
  }

  /* ── 2. XE PHÁ BĂNG SÂN BAY (ice): cabin COE sắc cạnh + bồn glycol có gân & tủ bơm + mâm xoay + cần 2 khớp có xi-lanh thủy lực + giỏ vận hành khung kính & vòi phun ── */
  if (kind === 'ice') {
    heavyChassis(S, p, F, q, W, sn, hd, lamp, lod, o.col ?? '#AEB3B8');
    const fr = o.f ?? 0, sw = Math.sin(fr * 0.042), sw2 = Math.cos(fr * 0.033);
    const boomYel = capS(plainMat('#CCA030', 0.12, 14, {n: 0.14, fr: 3, grit: 0.05}), sn * 0.65);
    // ống xả + ống khói lò gia nhiệt glycol trong khe hở khung gầm giữa cabin và bồn (z = 1.26..1.95)
    S.grp(DARK, G); S.box(q(0, 1.03, -3.28), [1.06, 0.09, 0.72], 0.015, F);
    S.grp(STEEL, G);
    S.cyl(q(0.76, 0.92, 1.66), 1.82, 0.062, 0.058, ID, 0.012);
    if (hi) S.cyl(q(-0.68, 0.92, 1.62), 1.48, 0.11, 0.105, ID, 0.02).cap(q(-0.68, 1.56, 1.62), q(-0.68, 1.56, 1.22), 0.036);
    // bồn dung dịch glycol cách nhiệt có gân tăng cứng & dải cảnh báo cam
    S.grp((h) => {
      plainMat('#B8BEC4', 0.12, 14, {n: 0.12, fr: 2, grit: 0.05})(h);
      seam(h, every(h.lz + 0.55, 0.96), 0.024, 0.42);
      if (Math.abs(h.ax) > 0.55) {
        if (Math.abs(h.ly - 1.72) < 0.085) setc(h, [214, 134, 36], 0.92);
        else if (Math.abs(Math.abs(h.ly - 1.72) - 0.098) < 0.013) setc(h, [38, 42, 48], 0.9);
      }
      if (h.ly < 1.32) mulc(h, 0.82 + 0.18 * sstep(1.08, 1.32, h.ly));
      if (sn && h.ny > 0.52) mixc(h, SNOW, sn * sstep(0.52, 0.78, h.ny) * (0.76 + 0.24 * n3(h.x * 2.2, 2, h.z * 2.2)));
    }, G);
    S.box(q(0, 1.74, -0.66), [1.12, 0.64, 1.92], 0.055, F);
    if (hi) {
      // 4 gờ gân đứng gia cường bên hông bồn + nắp nạp glycol trên nóc
      S.grp(steelSnow, G);
      for (const z of [1.02, 0.04, -0.94, -1.92]) S.box(q(0, 1.74, z), [1.14, 0.65, 0.022], 0.058, F);
      for (const z of [0.4, -1.4]) S.cyl(q(0, 2.37, z), 0.12, 0.21, 0.19, ID, 0.018);
      // tủ bơm/van & đồng hồ gia nhiệt âm hông (mặt -x hướng máy quay ở f4398)
      S.grp(capS(plainMat('#7A8088', 0.12, 12, {n: 0.14, fr: 4, grit: 0.05}), sn), G);
      S.box(q(-0.84, 0.82, 0.34), [0.28, 0.34, 0.82], 0.02, F).box(q(0.84, 0.8, 0.34), [0.26, 0.3, 0.76], 0.022, F);
      S.box(q(-1.04, 0.82, -0.06), [0.18, 0.25, 0.32], 0.012, F, {cut: true}).box(q(-1.04, 0.82, 0.7), [0.18, 0.25, 0.35], 0.012, F, {cut: true});
      S.grp(TYRE, {o: p, F, cast: false}); S.tor(q(-0.99, 0.82, -0.06), 0.175, 0.062, W);
      S.grp(STEEL, {o: p, F, cast: false});
      S.cyl(q(-1.085, 0.82, -0.06), 0.022, 0.21, 0.21, W, 0.006);
      S.cap(q(-1.01, 0.72, 0.4), q(-1.01, 0.72, 1.0), 0.03).cap(q(-1.01, 0.72, 0.56), q(-1.01, 1.12, 0.56), 0.024).cap(q(-1.01, 0.72, 0.86), q(-1.01, 1.12, 0.86), 0.024);
      S.grp(plainMat('#B83526', 0.14, 14), {o: p, F, cast: false});
      S.tor(q(-1.07, 0.72, 0.56), 0.06, 0.014, W).tor(q(-1.07, 0.72, 0.86), 0.06, 0.014, W);
      S.grp(plainMat('#DDE2E8', 0.12, 14), {o: p, F, cast: false});
      S.cyl(q(-1.04, 0.96, 0.62), 0.022, 0.055, 0.055, W, 0.006).box(q(-1.025, 0.96, 0.86), [0.018, 0.052, 0.1], 0.006, F);
    }
    // bệ xoay mâm cẩu (turret) gắn sau bồn, nối xuống sàn sau
    S.grp(DARK, G); S.cyl(q(0, 1.1, -3.28), 0.24, 0.54, 0.5, ID, 0.02);
    S.grp(boomYel, G);
    S.cyl(q(0, 1.34, -3.28), 0.88, 0.4, 0.34, ID, 0.035);
    for (const x of [-0.22, 0.22]) S.box(q(x, 2.26, -3.26), [0.055, 0.26, 0.22], 0.02, F);
    // cần cẩu vàng 2 đoạn có khớp khuỷu, xi-lanh thủy lực & ống dẫn mềm chạy dọc cần
    const P0 = q(0, 2.28, -3.24), P1 = q(0.03 * sw, 5.72 + 0.04 * sw, -0.28), P2 = q(0.07 * sw, 6.2 + 0.08 * sw, 2.48 + 0.04 * sw2);
    beamBox(S, P0, P1, 0.16, 0.19, 0.024);
    beamBox(S, P1, P2, 0.125, 0.15, 0.02);
    // khớp khuỷu nối 2 đoạn cần + cụm xi-lanh thủy lực tối màu + ống mềm
    S.grp(DARK, G);
    S.box(P1, [0.21, 0.24, 0.24], 0.03, F);
    const r1A = q(0, 1.56, -2.72), r1B = add3(mix3(P0, P1, 0.44), [0, -0.22, 0]), r1M = mix3(r1A, r1B, 0.62);
    S.cap(r1A, r1M, 0.072, 0.068);
    if (hi) {
      const r2A = add3(mix3(P0, P1, 0.76), [0, -0.2, 0]), r2B = add3(mix3(P1, P2, 0.32), [0, -0.18, 0]), r2M = mix3(r2A, r2B, 0.56);
      S.cap(r2A, r2M, 0.056, 0.054);
      // ống dẫn dung dịch glycol & dây thủy lực mềm chạy dọc hông cần (-x)
      S.chain([q(-0.22, 1.9, -3.05), add3(mix3(P0, P1, 0.5), F.l, -0.22), add3(add3(P1, F.l, -0.24), [0, 0.16, 0]), add3(mix3(P1, P2, 0.55), F.l, -0.18), add3(P2, F.l, -0.18)], [0.032]);
      S.grp(STEEL, {o: p, F, cast: false});
      S.cap(r1M, r1B, 0.042, 0.042).cap(r2M, r2B, 0.034, 0.034).cyl(add3(P1, F.l, -0.24), 0.48, 0.062, 0.062, W, 0.01);
    }
    // ── GIỎ VẬN HÀNH PHÁ BĂNG KHUNG KÍNH THẬT + VÒI PHUN DÀI + ĐÈN LÀM VIỆC DƯỚI GIỎ
    const bc = add3(P2, F.f, 0.64), bq = (x: number, y: number, z: number) => loc(bc, F, [x, y, z]);
    S.grp(DARK, G); S.cap(P2, bq(0, -0.16, -0.46), 0.075).box(bq(0, -0.28, -0.18), [0.24, 0.06, 0.34], 0.015, F);
    // thân dưới giỏ màu trắng-xám có vạch an toàn vàng-đen dưới đáy
    S.grp((h) => {
      capS(plainMat('#CFD4D8', 0.1, 12, {n: 0.1, fr: 3, grit: 0.05}), sn * 0.7)(h);
      if (h.ly < -0.24 && h.ly > -0.34) { const st = (((h.lx + h.lz) * 6) % 1 + 1) % 1; setc(h, st < 0.5 ? [216, 172, 42] : [32, 34, 38]); }
    }, {o: bc, F});
    S.box(bq(0, 0.02, 0), [0.54, 0.35, 0.5], 0.04, F);
    // nóc ca-bin giỏ phủ tuyết
    S.grp(capS(plainMat('#C6CCD2', 0.1, 12, {n: 0.1, fr: 3, grit: 0.05}), sn), {o: bc, F});
    S.box(bq(0, 1.18, 0.02), [0.54, 0.045, 0.52], 0.022, F);
    // khung lan can & 4 trụ cột góc ca-bin giỏ mở rõ hình khối (không phải hộp đặc kín bưng)
    S.grp(DARK, {o: bc, F, cast: false});
    for (const x of [-0.49, 0.49]) for (const z of [-0.45, 0.45]) S.cap(bq(x, 0.35, z), bq(x, 1.16, z), 0.028);
    for (const y of [0.38, 1.13]) {
      S.box(bq(0, y, 0.46), [0.5, 0.026, 0.026], 0.008, F).box(bq(0, y, -0.46), [0.5, 0.026, 0.026], 0.008, F);
      for (const x of [-0.49, 0.49]) S.box(bq(x, y, 0), [0.026, 0.026, 0.46], 0.008, F);
    }
    if (hi) {
      // lan can bảo vệ ngoài & khung bệ gắn vòi phun + chóa đèn làm việc dưới giỏ
      for (const x of [-0.57, 0.57]) S.cap(bq(x, 0.36, -0.42), bq(x, 0.36, 0.46), 0.016);
      S.cap(bq(-0.57, 0.36, 0.46), bq(0.57, 0.36, 0.46), 0.016);
      S.box(bq(0, -0.37, 0.34), [0.14, 0.055, 0.08], 0.012, F);
      // ánh đèn bảng điều khiển ấm dịu bên trong giỏ vận hành
      S.grp(emitMat('#E8A64C', 0.52), {o: bc, F, cast: false, ao: 0});
      S.box(bq(0, 0.48, 0.24), [0.3, 0.06, 0.14], 0.01, turn(F, 0, -24, 0));
    }
    // kính bao quanh đặt lùi vào trong khung trụ
    S.grp(GLASS, {o: bc, F, cast: false});
    S.box(bq(0, 0.76, 0.42), [0.45, 0.35, 0.014], 0.006, F).box(bq(0, 0.76, -0.42), [0.45, 0.35, 0.014], 0.006, F);
    for (const x of [-0.45, 0.45]) S.box(bq(x, 0.76, 0), [0.014, 0.35, 0.42], 0.006, F);
    // vòi phun phá băng dài hướng thẳng về phía cánh máy bay (+z)
    const noz0 = bq(-0.32, 0.26, 0.54), noz1 = bq(-0.24 + 0.06 * sw, -0.06 + 0.05 * sw2, 1.66);
    S.grp(STEEL, {o: bc, F, cast: false});
    S.cyl(bq(-0.32, 0.14, 0.52), 0.18, 0.07, 0.055, ID, 0.01).cap(noz0, noz1, 0.036, 0.02);
    S.grp(plainMat('#B8964A', 0.35, 22), {o: bc, F, cast: false});
    S.cap(noz1, add3(noz1, nrm3(sub3(noz1, noz0)), 0.14), 0.024, 0.032);
    // đèn pha làm việc sáng ấm gắn dưới mũi giỏ
    S.grp(emitMat('#FFF2D4', 0.96), {o: bc, F, cast: false, ao: 0});
    S.box(bq(0, -0.37, 0.42), [0.115, 0.036, 0.014], 0.006, F);
    return;
  }

  /* ── 3. XE ĐẦU KÉO ĐẨY MÁY BAY (tug — Aircraft Pushback Tug): thân thấp rộng góc cạnh, cabin kính vát, cản đối trọng sọc vàng-đen, thanh kéo towbar ── */
  const wr = 0.4, zs = [1.06, -1.06];
  const tugBody = capS(plainMat(o.col ?? '#8E6D2F', 0.1, 12, {n: 0.15, fr: 3, grit: 0.05}), sn);
  S.grp(tugBody, G);
  // thân đối trọng thấp rộng sắc cạnh + mũi vát dốc + khoét hốc bánh
  S.box(q(0, 0.72, -0.02), [1.08, 0.34, 1.88], 0.045, F);
  S.box(q(0, 0.96, 1.38), [1.02, 0.16, 0.52], 0.04, turn(F, 0, -14, 0));
  S.box(q(0, 1.02, -1.16), [1.04, 0.14, 0.7], 0.035, F);
  for (const z of zs) S.cyl(q(-1.35, wr, z), 2.7, wr + 0.11, wr + 0.11, W, 0.015, {cut: true});
  // buồng lái kính vát thấp có khung cột A/B
  S.box(q(0, 1.38, 0.24), [0.92, 0.34, 0.68], 0.038, F);
  S.box(q(0, 1.4, 0.88), [0.8, 0.24, 0.12], 0.012, F, {cut: true});
  S.box(q(0, 1.4, 0.24), [0.98, 0.24, 0.48], 0.012, F, {cut: true});
  if (hi) S.box(q(0, 1.4, -0.4), [0.78, 0.24, 0.12], 0.012, F, {cut: true});
  // kính lái, kính hông & kính hậu
  S.grp(GLASS, {o: q(0, 1.4, 0.24), F, cast: false});
  S.box(q(0, 1.4, 0.83), [0.79, 0.235, 0.016], 0.005, F);
  for (const x of [-1, 1]) S.box(q(x * 0.86, 1.4, 0.24), [0.016, 0.235, 0.47], 0.005, F);
  if (hi) S.box(q(0, 1.4, -0.35), [0.77, 0.235, 0.016], 0.005, F);
  // khung đen cửa kính, khe gió động cơ, chắn bùn hốc bánh, thanh kéo & khớp móc
  S.grp(darkSnow, G);
  S.box(q(0, 1.4, 0.855), [0.02, 0.24, 0.02], 0.004, F).box(q(0, 0.72, 1.88), [0.54, 0.14, 0.04], 0.006, F);
  for (const x of [-1, 1]) S.box(q(x * 1.09, 0.74, 0.0), [0.02, 0.16, 0.56], 0.006, F);
  if (hi) {
    for (const z of zs) for (const x of [-1, 1]) S.tor(q(x * 1.04, wr + 0.01, z), wr + 0.11, 0.03, W);
    S.box(q(0, 0.18, 0), [1.3, 0.2, 2.2], 0.01, F, {cut: true});
  }
  // cản đối trọng trước – sau sọc vàng-đen sắc nét
  S.grp(HAZ(sn), {o: q(0, 0.46, 1.94), F}); S.box(q(0, 0.46, 1.94), [1.1, 0.135, 0.095], 0.018, F);
  S.grp(HAZ(sn), {o: q(0, 0.46, -1.96), F}); S.box(q(0, 0.46, -1.96), [1.1, 0.135, 0.095], 0.018, F);
  // thanh kéo towbar gắn đầu xe (đặc trưng Aircraft Pushback Tug)
  S.grp(DARK, {o: p, F, cast: false});
  S.box(q(0, 0.44, 2.08), [0.16, 0.09, 0.1], 0.012, F).box(q(0, 0.36, 4.14), [0.16, 0.075, 0.12], 0.012, F);
  S.grp(plainMat('#D4A432', 0.12, 14, {grit: 0.05}), {o: p, F, cast: false});
  S.cap(q(0, 0.44, 2.12), q(0, 0.36, 4.08), 0.052, 0.044);
  if (hi) {
    S.grp(TYRE, {o: p, F, cast: false});
    for (const x of [-0.14, 0.14]) S.cyl(q(x - 0.025, 0.15, 3.12), 0.05, 0.15, 0.15, W, 0.015);
    S.grp(STEEL, {o: p, F, cast: false}); S.cap(q(0, 0.4, 3.12), q(0, 0.15, 3.12), 0.022).cap(q(-0.16, 0.15, 3.12), q(0.16, 0.15, 3.12), 0.018);
  }
  // 4 lốp rộng lì + mâm thép
  S.grp(TYRE, G);
  for (const z of zs) for (const x of [-1, 1]) {
    S.cyl(q(x * 0.88 - 0.17, wr, z), 0.34, wr, wr, W, 0.065);
    if (hi) S.cyl(q(x > 0 ? 0.965 : -1.105, wr, z), 0.14, 0.22, 0.22, W, 0.01, {cut: true});
  }
  S.grp(STEEL, {o: p, F, cast: false});
  for (const z of zs) for (const x of [-1, 1]) S.cyl(q(x > 0 ? 0.97 : -1.01, wr, z), 0.04, 0.21, 0.21, W, 0.008);
  // đèn pha chữ nhật + đèn hậu đỏ + đèn xoay cảnh báo cam trên nóc
  if (hd > 0) {
    S.grp(emitMat('#FFF2D6', 0.95 * hd), {o: p, F, cast: false, ao: 0});
    for (const x of [-0.76, 0.76]) S.box(q(x, 0.84, 1.88), [0.1, 0.058, 0.016], 0.006, F);
    S.grp(emitMat('#D83226', 0.8 * hd), {o: p, F, cast: false, ao: 0});
    for (const x of [-0.78, 0.78]) S.box(q(x, 0.78, -1.9), [0.09, 0.05, 0.016], 0.006, F);
  }
  S.grp(DARK, {o: p, F, cast: false}); S.cyl(q(0, 1.72, 0.36), 0.06, 0.125, 0.11, ID, 0.01);
  S.grp(emitMat('#FF9624', 0.48 + 0.52 * lamp), {o: p, F, cast: false, ao: 0}); S.cyl(q(0, 1.78, 0.36), 0.17, 0.096, 0.082, ID, 0.025);
};
/** vị trí đèn chớp và đèn pha của xe, để vẽ quầng sáng */
export const gseLamp = (p: V3, yaw: number, kind: Gse['kind'] = 'fuel'): {top: V3; head: V3[]; work?: V3} => {
  const F = yawFr(yaw);
  if (kind === 'tug') return {top: loc(p, F, [0, 1.89, 0.36]), head: [-1, 1].map((x) => loc(p, F, [x * 0.76, 0.84, 1.92]))};
  const out: {top: V3; head: V3[]; work?: V3} = {top: loc(p, F, [0, 2.64, 3.16]), head: [-1, 1].map((x) => loc(p, F, [x * 0.84, 0.9, 3.78]))};
  if (kind === 'ice') out.work = loc(p, F, [0, 5.83, 3.54]);
  return out;
};

/* ═════════════ CỘT ĐÈN CAO ÁP ═════════════ */
export type Mast = {p: V3; h: number};
/** thân cột: đoạn dưới tầm mắt là khối 3D, đoạn nổi trên nền trời vẽ bằng nét vector trong lớp `sky` (MastPole) nên không răng cưa */
export const masts = (S: Scn, c: HCam, L: Mast[]) => { for (const {p, h} of L) { S.grp(STEEL, {o: p}); S.cap(p, add3(p, [0, Math.max(0.5, c.Y), 0]), 0.24, 0.22).cyl(add3(p, [0, h - 0.3, 0]), 0.2, 1.1, 1.1, ID, 0.05); S.grp(emitMat('#FFEBC4', 1), {cast: false, ao: 0}); for (let i = 0; i < 6; i++) { const a = i * 1.047; S.box(add3(p, [Math.cos(a) * 1.25, h - 0.34, Math.sin(a) * 1.25]), [0.26, 0.14, 0.26], 0.05); } } };
export const MastPole: React.FC<{c: HCam; m: Mast}> = ({c, m}) => { const a = add3(m.p, [0, Math.max(0, c.Y - 0.5), 0]), t = add3(m.p, [0, m.h - 0.2, 0]), z = depthOf(c, a); if (z < 1) return null; const p = pj(c, a), q = pj(c, t), w = (0.32 * c.F) / z; return <path d={`M${f2(p[0] - w)} ${f1(p[1])}L${f2(q[0] - w * 0.5)} ${f1(q[1])}H${f2(q[0] + w * 0.5)}L${f2(p[0] + w)} ${f1(p[1])}Z`} fill="#5A6679" opacity={f2(clamp(1.15 - z / 190, 0.35, 0.95))} />; };
/** quầng sáng trong tuyết: lõi, quầng rộng, chùm hắt xuống. Vẽ bằng chuyển sắc, không dùng bộ lọc mờ */
export const Glow: React.FC<{c: HCam; p: V3; r: number; k?: number; col?: 'lamp' | 'amber' | 'head'; /** độ cao chùm sáng đổ xuống (m) */ cone?: number}> = ({c, p, r, k = 1, col = 'lamp', cone = 0}) => {
  const z = depthOf(c, p); if (z < 0.6 || k <= 0.01) return null; const a = pj(c, p), R = (r * c.F) / z; if (a[0] < -R * 2 || a[0] > 960 + R * 2 || a[1] < -R * 2 || a[1] > 540 + R * 2) return null;
  return (
    <g opacity={f2(k)}>
      {cone > 0 ? <ellipse cx={f1(a[0])} cy={f1(a[1])} rx={f1(R * 1.5)} ry={f1((cone * c.F) / z)} fill="url(#ep4cone)" /> : null}
      <circle cx={f1(a[0])} cy={f1(a[1])} r={f1(R)} fill={`url(#ep4${col})`} /><circle cx={f1(a[0])} cy={f1(a[1])} r={f1(R * 0.3)} fill={`url(#ep4${col})`} />
    </g>
  );
};
export const GlowDefs: React.FC = () => (
  <defs>
    {([['lamp', '#FFEBC4', 0.62], ['amber', '#FF9A2A', 0.85], ['head', '#FFF3DC', 0.8]] as [string, string, number][]).map(([id, col, o]) => <radialGradient key={id} id={`ep4${id}`}><stop offset="0" stopColor={col} stopOpacity={o} /><stop offset="0.25" stopColor={col} stopOpacity={o * 0.42} /><stop offset="0.6" stopColor={col} stopOpacity={o * 0.11} /><stop offset="1" stopColor={col} stopOpacity={0} /></radialGradient>)}
    <radialGradient id="ep4cone"><stop offset="0" stopColor="#FFEBC4" stopOpacity={0.3} /><stop offset="0.35" stopColor="#FFEBC4" stopOpacity={0.13} /><stop offset="1" stopColor="#FFEBC4" stopOpacity={0} /></radialGradient>
    <radialGradient id="ep4flake"><stop offset="0" stopColor="#F2F6FC" stopOpacity={0.9} /><stop offset="0.45" stopColor="#E8EFF9" stopOpacity={0.5} /><stop offset="1" stopColor="#E2EBF7" stopOpacity={0} /></radialGradient>
    <radialGradient id="ep4mist"><stop offset="0" stopColor="#DCE6F2" stopOpacity={0.5} /><stop offset="0.5" stopColor="#D6E1EF" stopOpacity={0.22} /><stop offset="1" stopColor="#D0DCEC" stopOpacity={0} /></radialGradient>
  </defs>
);

/* ═════════════ TUYẾT ═════════════ */
type Snow = {c: HCam; f: number; n?: number; k?: number; box?: [V3, V3]; /** vận tốc mỗi khung theo hướng máy: x sang phải, y lên, z ra trước */ v?: V3};
const VEL: V3 = [0.42, -0.1, -0.06];
/** chạy vòng trong hộp bám theo máy, trả điểm thế giới của hạt thứ i */
const flake = (c: HCam, f: number, i: number, box: [V3, V3], v: V3, sp: number): {P: V3; W: (q: V3) => V3} => {
  const w = (a: number, j: 0 | 1 | 2) => { const L = box[1][j] - box[0][j]; return box[0][j] + ((((a - box[0][j]) % L) + L) % L); }, g = Math.sin(f * 0.07 + i) * 0.22;
  const p: V3 = [w(box[0][0] + rnd(i * 1.7) * (box[1][0] - box[0][0]) + f * v[0] * sp, 0), w(rnd(i * 5.3) * 9 + f * v[1] * sp + g, 1), w(rnd(i * 7.9) * (box[1][2] - box[0][2]) + f * v[2] * sp, 2)], yw = ((c.yaw ?? 0) * Math.PI) / 180, W = (q: V3): V3 => [q[0] * Math.cos(yw) + q[2] * Math.sin(yw), q[1], -q[0] * Math.sin(yw) + q[2] * Math.cos(yw)];
  return {P: add3([c.X, 0, c.Z], W(p)), W};
};
/** lớp giữa: hạt rơi xiên theo gió, gộp thành vài đường nét theo độ sâu và cỡ hạt (nhẹ dù có hàng trăm hạt): hạt gần to, mềm, kéo vệt; hạt xa là chấm li ti dày đặc */
const LAY = [[4.5, 2.6, 0.26], [8, 1.9, 0.42], [13, 1.45, 0.5], [20, 1.15, 0.46], [99, 0.95, 0.34]];
export const Blizzard: React.FC<Snow> = ({c, f, n = 240, k = 1, box = [[-16, 0, 2.4], [16, 9, 30]], v = VEL}) => {
  const out = LAY.map(() => ['', '', '']);
  for (let i = 0; i < n; i++) {
    const sp = 0.7 + 0.6 * rnd(i * 3.3), {P, W} = flake(c, f, i, box, v, sp), z = depthOf(c, P); if (z < 1.2) continue;
    const a = pj(c, P); if (a[0] < -20 || a[0] > 980 || a[1] < -20 || a[1] > 560) continue;
    const jx = rnd(i * 8.3), b = pj(c, add3(P, W([v[0], v[1] * (0.6 + 1.9 * rnd(i * 2.7 + 1)), v[2]]), -0.03 - 0.25 * jx * jx));
    out[LAY.findIndex((q) => z < q[0])][i % 3] += `M${f1(a[0])} ${f1(a[1])}l${f1(b[0] - a[0])} ${f1(b[1] - a[1] + 0.1)}`;
  }
  return <g stroke="#E8F0FA" strokeLinecap="round" fill="none">{out.map((q, j) => q.map((d, i) => d ? <path key={`${j}${i}`} d={d} strokeWidth={f2(LAY[j][1] * [1.35, 0.95, 0.66][i])} opacity={f2(k * LAY[j][2] * [0.66, 1, 1.5][i])} /> : null))}</g>;
};
/** bão tuyết 3 lớp chiều sâu: (1) hạt mờ lớn lao sát ống kính, (2) hạt rơi xiên trung cảnh, (3) sương tuyết cuộn sát mặt sân */
export const Storm: React.FC<Snow & {/** cao độ mặt sân */ gy?: number; near?: number; mist?: number}> = ({c, f, n = 260, k = 1, v = VEL, gy = 0, near = 26, mist = 16, box}) => {
  const a0 = Math.atan2(-v[1], v[0]), deg = (a0 * 180) / Math.PI;
  return (
    <g>
      {Array.from({length: mist}, (_, i) => {
        const B: [V3, V3] = [[-26, 0, 5], [26, 9, 46]], sp = 0.55 + 0.35 * rnd(i * 4.7), {P} = flake(c, f, i + 400, B, [v[0], 0, v[2]], sp), q: V3 = [P[0], gy + 0.35 + 0.5 * rnd(i * 2.3), P[2]], z = depthOf(c, q); if (z < 3) return null;
        const s = pj(c, q), rx = ((3.4 + 4.2 * rnd(i * 8.1)) * c.F) / z, ry = ((0.62 + 0.5 * rnd(i * 3.7) + 0.14 * Math.sin(f * 0.06 + i)) * c.F) / z; if (s[0] < -rx || s[0] > 960 + rx) return null;
        return <ellipse key={`m${i}`} cx={f1(s[0])} cy={f1(s[1])} rx={f1(rx)} ry={f1(ry)} fill="url(#ep4mist)" opacity={f2(k * 0.7 * clamp((z - 3) / 4))} />;
      })}
      <Blizzard c={c} f={f} n={n} k={k} v={v} box={box} />
      {Array.from({length: near}, (_, i) => {
        const sp = 34 + 30 * rnd(i * 3.1), W = 1240, H = 700, md = (a: number, m: number) => ((a % m) + m) % m, x = md(rnd(i * 1.3) * W + f * sp * (v[0] / 0.42), W) - 140, y = md(rnd(i * 5.9) * H + f * sp * Math.abs(v[1] / 0.42) + 20 * Math.sin(f * 0.09 + i * 2), H) - 80, r = 3.5 + 17 * Math.pow(rnd(i * 7.7), 2.6), st = 1.7 + 1.5 * rnd(i * 2.1);
        return <ellipse key={`n${i}`} rx={f1(r * st)} ry={f1(r)} transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(deg)})`} fill="url(#ep4flake)" opacity={f2(k * (0.3 + 0.34 * rnd(i * 9.1)))} />;
      })}
    </g>
  );
};
