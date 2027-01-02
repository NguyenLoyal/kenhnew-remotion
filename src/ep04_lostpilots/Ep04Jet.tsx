/** TẬP #4 · MÁY BAY BOEING 737-800 NHÌN NGOÀI (tỉ lệ thật: dài 39.5 m, sải 34 m) + sân đỗ, ống lồng, tuyết, trời.
 *  Sơn trung tính (xám nhạt, bụng và đuôi xanh đêm), không logo hãng. Gốc = điểm mặt đất dưới giữa thân, mũi hướng +f. */
import {add3, clamp, cross3, hx, loc, mul3, nrm3, rnd, turn, type Fr, type HCam, type V3} from '../core/CoreEng';
import {emitMat, fbm, mixc, mulc, n3, plainMat, setc, sstep, type Hit, type Mat, type Scn} from '../core/CoreRay';
import {cover, every, seam, yawFr} from './Ep04Assets';

const NAVY = hx('#1B2A47'), PALE = hx('#AEB5BD');
/** các mốc thật của 737-800 theo trục dọc (m, tính từ tâm gốc): chóp mũi 18.4 · kính lái 15.5–16.9 · cửa L1 14.15 · càng mũi 14.5 · càng chính −1.1 · đuôi −21 */
export const JET = {nose: 18.4, door: 14.15, ng: 14.5, mg: -1.1, eng: 4.83, cy: 3.06, r: 1.9};
/** biên dạng mũi đo theo ảnh chụp nghiêng 737-800: [z, lệch trục, bán kính] */
const NOSE: [number, number, number][] = [[11.2, 0, 1.9], [12.7, -0, 1.894], [13.4, -0.023, 1.85], [14, -0.056, 1.789], [14.5, -0.099, 1.71], [15, -0.151, 1.608], [15.4, -0.198, 1.508], [15.8, -0.25, 1.39], [16.2, -0.305, 1.254], [16.55, -0.354, 1.12], [16.9, -0.397, 0.976], [17.2, -0.43, 0.84], [17.45, -0.453, 0.715], [17.68, -0.471, 0.588], [17.86, -0.484, 0.477], [18, -0.492, 0.383]];
/** đuôi vuốt ngược: lưng gần thẳng, bụng hất lên */
const TAIL: [number, number, number][] = [[-10.2, 0, 1.9], [-12.6, 0.14, 1.74], [-15.2, 0.46, 1.36], [-18, 0.9, 0.86], [-20.7, 1.28, 0.32]];
const SL = [NOSE, TAIL].map((T) => T.map((p, i) => { const a = T[Math.max(0, i - 1)], b = T[Math.min(T.length - 1, i + 1)]; return [(b[1] - a[1]) / (b[0] - a[0]), (b[2] - a[2]) / (b[0] - a[0])]; }));
/** pháp tuyến trơn của mũi và đuôi: nội suy biên dạng thay cho mặt nón ghép khúc, nên vỏ không lộ khoanh */
const smooth = (h: Hit, F: Fr, z: number, y: number) => {
  const w = z > 0 ? 0 : 1, T = w ? TAIL : NOSE, sg = w ? -1 : 1; let i = 0; while (i < T.length - 2 && z * sg > T[i + 1][0] * sg) i++;
  const A = T[i], B = T[i + 1], t = clamp((z - A[0]) / (B[0] - A[0])), m = (a: number, b: number) => a + (b - a) * t, c = m(A[1], B[1]), r = m(A[2], B[2]), L = Math.hypot(h.lx, y - c); if (Math.abs(L - r) > (w ? 0.06 : 0.25)) return;
  const dc = m(SL[w][i][0], SL[w][i + 1][0]), dr = m(SL[w][i][1], SL[w][i + 1][1]), a = h.lx / L, b = (y - c) / L, g = -(dr + dc * b), k = 1 / Math.hypot(1, g);
  h.ax = a * k; h.ay = b * k; h.az = g * k; h.nx = F.l[0] * h.ax + F.u[0] * h.ay + F.f[0] * h.az; h.ny = F.l[1] * h.ax + F.u[1] * h.ay + F.f[1] * h.az; h.nz = F.l[2] * h.ax + F.u[2] * h.ay + F.f[2] * h.az;
};
/** vỏ sơn: bụng xanh đêm, hàng cửa sổ, 6 ô kính buồng lái có nẹp, chụp ra-đa, viền cửa, vệt bẩn dọc dòng khí. win = độ sáng cửa sổ khoang */
const skin = (win: number, snow: number, F: Fr): Mat => (h) => {
  const y = h.ly - JET.cy, z = h.lz; if ((z > 11.3 && z < 18.0) || z < -10.3) smooth(h, F, z, y);
  const line = -0.5 - 1.15 * sstep(12.6, 17.2, z) + (z < -9 ? (-9 - z) * 0.3 : 0), bl = sstep(line + 0.03, line - 0.03, y);
  setc(h, PALE, 0.95 + 0.09 * (fbm(h.lx * 0.7, y * 1.3, z * 0.35) - 0.5)); if (z > 17.06) mulc(h, 1.06); mixc(h, NAVY, bl); mixc(h, [196, 120, 62], 0.85 * cover(h, Math.abs(y - line - 0.07), 0.075) * (z < 17 ? 1 : 0));
  mulc(h, 1 - 0.1 * sstep(0.55, 0.8, n3(1, y * 6, z * 0.22))); seam(h, Math.abs(z - 17.05), 0.03, 0.4); for (const a of [11.1, 5.6, -4.4, -9.8]) seam(h, Math.abs(z - a), 0.025, 0.16);
  if (Math.abs(h.ax) > 0.5 && z > -14.2 && z < 14.8) {
    const w = every(z, 0.508), q = Math.hypot(w / 0.118, (y - 0.47) / 0.172);
    if (z < 12.9 && z > -12.8 && Math.abs(z - 0.9) > 0.3 && q < 1.5) { h.dt = 1; const on = rnd(Math.round(z / 0.508) * 3.3 + (h.ax > 0 ? 9 : 0)); if (q > 1) mulc(h, 0.8); else if (win > 0.02 && on > 0.14) { setc(h, [255, 220, 166], 0.8); h.em = win * (0.55 + 0.45 * on); } else setc(h, [28, 34, 44]); }
    for (const dz of [JET.door, -13.5]) { const a = Math.abs(z - dz) - 0.43, b = Math.abs(y - 0.3) - 0.86; if (a < 0.06 && b < 0.06) { seam(h, Math.abs(Math.max(a, b)), 0.035, 0.5); if (Math.hypot(z - dz, y - 0.62) < 0.1) setc(h, [30, 36, 46]); } }
  }
  // 6 ô kính buồng lái: góc quanh trục đứng tại z 15.35; nẹp sáng giữa các ô, mép sau ô cuối vát
  const a = Math.atan2(Math.abs(h.lx), z - 15.3), lo = 0.34 - 0.1 * sstep(0.5, 1.5, a), hi = 0.84 - 0.1 * sstep(0.2, 0.9, a) + 0.05 * sstep(0.9, 1.5, a), back = 1.46 - (y - lo) * 0.34;
  h.gl = 0.16; h.gp = 14;
  if (z > 15 && y > lo - 0.06 && y < hi + 0.06 && a < back + 0.07) {
    h.dt = 1; const post = Math.min(a * 1.3, Math.abs(a - 0.66), Math.abs(a - 1.12)), inn = y > lo && y < hi && a < back && post > 0.034;
    if (inn) { const t = (y - lo) / (hi - lo); setc(h, [20, 25, 34]); mixc(h, [92, 108, 130], 0.1 + 0.42 * t * t); if (win > 0.3) { mixc(h, [226, 168, 104], 0.22 * (1 - t) * win); h.em = 0.12 * (1 - t) * win; } h.gl = 0.55; h.gp = 50; }
    else mulc(h, post < 0.034 && y > lo && y < hi ? 0.74 : 0.5);
  }
  if (snow > 0 && h.ny > 0.5) mixc(h, [206, 214, 224], snow * sstep(0.52, 0.86, h.ny) * (0.66 + 0.34 * n3(h.x * 2, h.y * 2, h.z * 2)) * (z > 15 ? 0.45 : 1));
  h.gk = 0.03;
};
const WING = (snow: number): Mat => (h) => { setc(h, [142, 149, 158], 0.93 + 0.1 * n3(h.lx * 1.5, 2, h.lz * 1.5)); seam(h, every(h.lx, 1.9), 0.03, 0.2); if (snow > 0 && h.ny > 0.5) mixc(h, [206, 214, 224], snow * (0.7 + 0.25 * n3(h.x * 1.3, 2, h.z * 1.3))); h.gl = 0.14; h.gp = 14; h.gk = 0.04; };
const NAVYM = plainMat('#1B2A47', 0.14, 14, {n: 0.1, fr: 1, grit: 0.04}), LIP = plainMat('#A7AEB6', 0.34, 18, {n: 0.1, fr: 6, grit: 0.04}), HUB = plainMat('#7E858D', 0.16, 12, {n: 0.2, fr: 9, grit: 0.05});
export const TYRE = plainMat('#17181A', 0.03, 8, {n: 0.3, fr: 8, grit: 0.08});
/** vỏ động cơ: ngoài xanh đêm, lòng hút xám nhạt tối dần vào trong, khe nắp bảo dưỡng */
const COWL: Mat = (h) => { const r = Math.hypot(h.lx, h.ly); if (r < 0.915 && h.lz > 0.84) { setc(h, [150, 156, 164], 0.34 + 0.66 * sstep(0.8, 2.0, h.lz)); h.gl = 0.1; } else { NAVYM(h); seam(h, Math.abs(h.lz - 0.35), 0.03, 0.4); seam(h, Math.abs(h.lz + 1.1), 0.03, 0.4); } h.gk = 0.03; };
/** lòng hút: cánh quạt toả tia, tối dần ra mép, chóp quạt có vạch xoáy trắng */
const FAN: Mat = (h) => { const r = Math.hypot(h.lx, h.ly), t = Math.atan2(h.ly, h.lx) + r * 0.9, b = ((t / 6.2832 * 24) % 1 + 1) % 1; h.dt = 1; setc(h, [70, 76, 86], (0.3 + 0.7 * b) * (1.1 - 0.6 * sstep(0.3, 0.82, r))); h.gl = 0.2; h.gp = 12; };
const SPIN: Mat = (h) => { setc(h, [44, 48, 56]); const r = Math.hypot(h.lx, h.ly), t = ((Math.atan2(h.ly, h.lx) / 6.2832 - r * 3.2) % 1 + 1) % 1; if (t < 0.16) { setc(h, [206, 210, 214]); } h.dt = 1; h.gl = 0.14; };
/** tấm cánh hình thang thật: gốc O, sải U dài L, dây cung C (hướng mũi). le / te = toạ độ mép trước / sau ở gốc và ở đầu cánh. Mỗi tấm là một nhóm riêng vì mép được xén bằng mặt phẳng */
const panel = (S: Scn, mat: Mat, o: {o: V3; F: Fr}, O: V3, U: V3, C: V3, L: number, le: [number, number], te: [number, number], th: number, cut = true, root?: [number, number]) => {
  const N = nrm3(cross3(C, U)), hi = Math.max(...le), lo = Math.min(...te), at2 = (u: number, c: number) => add3(add3(O, U, u), C, c), W: Fr = {l: U, u: N, f: C};
  S.grp(mat, o); S.box(at2(L / 2, (hi + lo) / 2), [L / 2, th, (hi - lo) / 2], th * 0.9, W); if (root) S.box(at2(root[0] / 2, (hi + lo) / 2), [root[0] / 2, root[1], (hi - lo) / 2], root[1] * 0.8, W, {k: 0.5});
  for (const [e, s] of [[le, 1], [te, -1]] as [[number, number], 1 | -1][]) { const dz = e[1] - e[0], T = nrm3(add3(mul3(U, L), C, dz)), m = mul3(nrm3(add3(mul3(C, L), U, -dz)), s), D = Math.abs(dz) / 2 + 0.5; if (cut) S.box(add3(at2(L / 2, (e[0] + e[1]) / 2), m, D), [Math.hypot(L, dz) * 0.75 + D, 2, D], 0.001, {l: T, u: N, f: m}, {cut: true, k: th * 0.9}); }
};
export type Jet = {p: V3; yaw: number; /** âm = ngóc mũi */ pitch?: number; roll?: number; win?: number; snow?: number; gear?: boolean; lod?: 1 | 2; s?: number; beacon?: number; /** hệ số sắc độ sơn: hạ xuống khi nắng gắt để không cháy trắng */ alb?: number};
export const jet = (S: Scn, o: Jet) => { const al = o.alb ?? 1, tone = (m: Mat): Mat => al === 1 ? m : (h) => { m(h); if (!(h.em > 0)) mulc(h, al); };
  const F = turn(yawFr(o.yaw), 0, -(o.pitch ?? 0), o.roll ?? 0), s = o.s ?? 1, lod = o.lod ?? 2, q = (x: number, y: number, z: number): V3 => loc(o.p, F, [x * s, y * s, z * s]), G = {o: o.p, F}, Y = JET.cy;
  const sm: Mat = tone(skin(o.win ?? 0, o.snow ?? 0, F)), wg = tone(WING(o.snow ?? 0)), sk: Mat = s === 1 ? sm : (h) => { h.lx /= s; h.ly /= s; h.lz /= s; sm(h); };
  // thân: ống tròn, mũi thuôn có chóp thấp hơn trục thân 0.5 m, đuôi vuốt ngược
  S.grp(sk, G); S.cap(q(0, Y, -11), q(0, Y, 11.6), 1.9 * s);
  for (const P of [NOSE, TAIL]) { const pts = lod > 1 || P === TAIL ? P : P.filter((_, i) => i % 2 === 1 || i === 0); S.chain(pts.map(([z, y]) => q(0, Y + y, z)), pts.map((n) => n[2] * s)); }
  if (lod > 1) S.ell(q(0, 1.66, 0.9), [1.85 * s, 0.72 * s, 5.4 * s], F, {k: 0.4 * s}).cap(q(0, 4.86, -8.6), q(0, 5.5, -13.2), 0.1 * s, 0.17 * s, {k: 0.3 * s});
  // cánh chính xuôi sau 27.5°, vểnh 6°, winglet cong vuốt ở đầu cánh
  for (const d of [-1, 1]) {
    const U = nrm3(add3(mul3(F.l, d), F.u, 0.105)), O = q(d * 1.3, 2.02, 0), L = 15.9 * s;
    panel(S, wg, G, O, U, F.f, L, [5.95 * s, -2.35 * s], [-0.9 * s, -3.95 * s], 0.15 * s, true, [5.2 * s, 0.27 * s]);
    const tip = add3(O, U, L - 0.06 * s), V = nrm3(add3(mul3(F.u, 1), F.l, d * 0.24)); panel(S, NAVYM, G, add3(tip, V, -0.05 * s), V, F.f, 2.4 * s, [-2.5 * s, -4.1 * s], [-3.88 * s, -4.62 * s], 0.06 * s); S.grp(wg, G); S.cap(add3(tip, F.f, -2.55 * s), add3(tip, F.f, -3.8 * s), 0.14 * s, 0.1 * s);
  }
  // đuôi đứng xuôi sau + đuôi ngang
  panel(S, NAVYM, G, q(0, 4.5, 0), F.u, F.f, 8.0 * s, [-12.2 * s, -18.8 * s], [-18.5 * s, -20.7 * s], 0.15 * s);
  for (const d of [-1, 1]) panel(S, wg, G, q(d * 0.4, Y + 0.95, 0), nrm3(add3(mul3(F.l, d), F.u, 0.12)), F.f, 6.9 * s, [-15.7 * s, -19.7 * s], [-19.3 * s, -21.2 * s], 0.09 * s, lod > 1);
  // động cơ treo trước mép cánh: vỏ thuôn, đáy dẹt đặc trưng 737, môi hút sáng, lòng sâu, quạt + chóp, giá treo
  for (const d of [-1, 1]) {
    const A: Fr = {l: F.l, u: F.f, f: mul3(F.u, -1)}, E = (z: number, y = 1.6) => q(d * JET.eng, y, z), K = {k: 0.12 * s};
    S.grp(COWL, {o: E(3.9), F}); S.cyl(E(3.9), 2.0 * s, 1.1 * s, 1.0 * s, A, 0.12 * s).cyl(E(1.9), 2.1 * s, 0.84 * s, 1.1 * s, A, 0.06 * s, K).box(E(2.9, 2.52), [0.12 * s, 0.24 * s, 2.0 * s], 0.1 * s, F, K);
    if (lod > 1) S.box(E(4, 0.02), [1.4 * s, 0.56 * s, 3 * s], 0.01, F, {cut: true, k: 0.16 * s});
    S.cyl(E(4.75), 1.6 * s, 0.76 * s, 0.9 * s, A, 0.01, {cut: true});
    S.grp(HUB, G); S.cyl(E(0.9), 1.3 * s, 0.34 * s, 0.56 * s, A, 0.05 * s);
    S.grp(LIP, G); S.tor(E(5.9), 0.945 * s, 0.072 * s, A, 1.9);
    S.grp(FAN, {o: E(4.8), F}); S.cyl(E(4.74), 0.06 * s, 0.84 * s, 0.84 * s, A, 0.01); S.grp(SPIN, {o: E(4.8), F}); S.cap(E(4.82), E(5.2), 0.26 * s, 0.07 * s);
  }
  if (o.gear !== false) {
    const X: Fr = {l: F.u, u: F.l, f: F.f}, NZ = JET.ng, MZ = JET.mg;
    S.grp(HUB, G); S.cap(q(0, 0.5, NZ), q(0, 1.5, NZ - 0.1), 0.085 * s).cap(q(0, 0.72, NZ + 0.08), q(0, 1.5, NZ + 0.75), 0.04 * s).cap(q(-0.3, 0.37, NZ), q(0.3, 0.37, NZ), 0.07 * s); for (const d of [-1, 1]) S.cap(q(d * 2.86, 0.62, MZ), q(d * 2.66, 2.0, MZ + 0.15), 0.14 * s).cap(q(d * 2.84, 0.95, MZ), q(d * 1.7, 1.7, MZ + 0.1), 0.06 * s).cap(q(d * 2.86 - 0.58, 0.565, MZ), q(d * 2.86 + 0.58, 0.565, MZ), 0.2 * s);
    if (lod > 1) { S.grp(plainMat('#AEB5BD', 0.12, 12, {n: 0.1, fr: 2, grit: 0.04}), G); for (const d of [-1, 1]) S.box(q(d * 0.4, 1.08, NZ + 0.35), [0.018 * s, 0.2 * s, 0.7 * s], 0.012 * s, F); }
    S.grp(TYRE, G); for (const a of [-0.3, 0.09]) S.cyl(q(a, 0.345, NZ), 0.21 * s, 0.345 * s, 0.345 * s, X, 0.08 * s); for (const d of [-1, 1]) for (const a of [-0.52, 0.12]) S.cyl(q(d * 2.86 + a, 0.565, MZ), 0.4 * s, 0.565 * s, 0.565 * s, X, 0.13 * s);
  }
  if ((o.beacon ?? 0) > 0.02) { S.grp(emitMat('#FF4A36', o.beacon), {cast: false, ao: 0}); S.ell(q(0, Y + 1.97, 0), 0.14 * s); }
};
/* ═════════════ SÂN ĐỖ + TRỜI ═════════════ */
export type Air = 'storm' | 'day' | 'dusk' | 'night';
const SKYC: Record<Air, [V3, V3, V3]> = {storm: [[38, 48, 68], [74, 86, 108], [104, 116, 136]], day: [[74, 126, 190], [140, 180, 218], [206, 220, 230]], dusk: [[30, 38, 74], [116, 84, 104], [236, 150, 92]], night: [[8, 13, 28], [16, 25, 46], [34, 48, 74]]};
export const FOGC: Record<Air, string> = {storm: '#677388', day: '#C4D2DE', dusk: '#8C6A68', night: '#1A2740'};
/** vòm trời + mặt sân trải tới chân trời, hoà vào sương */
export const apron = (S: Scn, c: HCam, air: Air, o: {lines?: boolean; far?: boolean; /** khung hình: tuyết bò sát mặt sân theo gió */ t?: number; /** bước giữa các vệt bánh máy bay lăn vào chỗ đỗ (m) */ tracks?: number; wind?: [number, number]} = {}) => {
  const [A, B, D] = SKYC[air], a = ((c.yaw ?? 0) * Math.PI) / 180, R: V3 = [Math.cos(a), 0, -Math.sin(a)], W: V3 = [Math.sin(a), 0, Math.cos(a)], O: V3 = [c.X + W[0] * 900, -60, c.Z + W[2] * 900], sn = air === 'storm' ? 1 : 0;
  S.quad(add3(O, R, -1400), mul3(R, 2800), [0, 1100, 0], mul3(W, -1), (h) => {
    const e = Math.atan2(h.y - c.Y, 900) * 2.2, t = clamp(e / 1.1), i = t < 0.3 ? t / 0.3 : (t - 0.3) / 0.7, P = t < 0.3 ? D : B, Q = t < 0.3 ? B : A;
    setc(h, [P[0] + (Q[0] - P[0]) * i, P[1] + (Q[1] - P[1]) * i, P[2] + (Q[2] - P[2]) * i]);
    const cl = 0.6 * fbm(h.u * 13, h.v * 46 + 3, 2) + 0.4 * fbm(h.u * 48, h.v * 150, 6); mixc(h, air === 'dusk' ? [255, 176, 120] : [236, 240, 244], (air === 'day' ? 0.4 : air === 'dusk' ? 0.34 : 0.1) * sstep(0.46, 0.7, cl) * clamp(1.2 - t));
    if (o.far !== false) { const X = (h.u - 0.5) * 2800, top = 7 + 9 * n3(Math.floor(X / 26) * 1.7, 2, 3) + (n3(X * 0.02, 5, 1) > 0.7 ? 14 : 0); if (h.y < top) mixc(h, [D[0] * 0.55, D[1] * 0.58, D[2] * 0.66], 0.75); }
    h.em = 1; h.nf = 1;
  }, {id: 'sky', ao: false});
  S.quad([-600, 0, -600], [1200, 0, 0], [0, 0, 1200], [0, 1, 0], (h) => {
    const m = fbm(h.x * 0.35, 1, h.z * 0.35), sl = Math.min(((h.x / 7.6) % 1 + 1) % 1, ((h.z / 7.6) % 1 + 1) % 1) * 7.6;
    setc(h, air === 'day' ? [150, 150, 146] : [96, 98, 102], 0.86 + 0.26 * (m - 0.5)); if (sl < 0.05) mulc(h, 0.72);
    if (o.lines !== false && !sn) { if (Math.abs(h.x) < 0.09) setc(h, [206, 168, 62]); mixc(h, [52, 50, 50], 0.35 * sstep(0.6, 0.8, fbm(h.x * 0.6 + 4, 2, h.z * 0.5))); }
    if (sn) { const d = sstep(0.3, 0.62, fbm(h.x * 0.16 + 3, 1, h.z * 0.5)); mixc(h, [186, 200, 222], 0.4 + 0.55 * d); h.gk = 0.09; if (o.tracks && h.z < 15) { const u = ((h.x + o.tracks / 2) % o.tracks + o.tracks) % o.tracks - o.tracks / 2, w = Math.min(Math.abs(Math.abs(u) - 2.86) - 0.26, Math.abs(u) - 0.1, Math.abs(Math.abs(u - 7.5) - 1.0) - 0.05); if (w < 0.1) mixc(h, [104, 112, 126], 0.62 * sstep(0.1, -0.06, w) * sstep(0.3, 0.62, n3(h.x * 0.6, 5, h.z * 0.22))); } if (o.t !== undefined) { const [wx, wz] = o.wind ?? [0.3, -0.06], X = h.x - wx * o.t, Z = h.z - wz * o.t, al = X * 0.09 - Z * 0.02, ac = Z * 0.62 + X * 0.14, b = sstep(0.52, 0.74, 0.62 * n3(al, 4, ac) + 0.38 * n3(al * 2.7, 9, ac * 2.3)); mixc(h, [222, 230, 242], 0.62 * b); } } else h.gk = 0.07;
    h.gl = air === 'dusk' ? 0.1 : 0.03; h.gp = 8;
  }, {id: 'ramp', ao: false});
};
