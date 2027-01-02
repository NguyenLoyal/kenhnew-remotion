/** TẬP #4 · KHOANG HÀNH KHÁCH 737 TRỐNG KHÔNG: 3+3 ghế mỗi hàng, giá hành lý, cửa sổ hắt sáng lạnh, dải đèn trần, vách sau.
 *  Máy bay nhìn từ mũi về đuôi: +z là phía đuôi, ghế quay mặt về máy quay (−z). */
import {ID, add3, turn, type L3D, type V3} from '../core/CoreEng';
import {bump, emitMat, fadeF, fbm, mixc, mulc, n3, plainMat, setc, sstep, thin, type Mat, type Scn} from '../core/CoreRay';
import {M, cover, every, seam, skew} from './Ep04Assets';

export const CAB = {pitch: 0.8, rows: 22, z0: 1.5, w: 1.74, h: 2.12};
/** vải ghế: da tổng hợp xanh xám có đường chỉ, sờn nhẹ */
const LEATHER: Mat = (h) => { const y = h.ly, x = h.lx; setc(h, [74, 90, 120], 0.92 + 0.2 * (fbm(h.x * 8, h.y * 8, h.z * 8) - 0.5)); const st = Math.min(Math.abs(Math.abs(x) - 0.15), Math.abs(y - 0.2)); if (Math.abs(h.az) > 0.5) { mulc(h, 1 - 0.4 * (1 - sstep(0.001, 0.005, st)) * fadeF(h, 0.012)); if (st < 0.01) thin(h, st); } bump(h, 220, 0.1); h.gl = 0.07; h.gp = 9; h.gk = 0.04; };
const HEAD: Mat = plainMat('#8A919C', 0.04, 8, {n: 0.16, fr: 30, bump: 0.08, grit: 0.05});
const SHELL: Mat = plainMat('#7E848B', 0.08, 12, {n: 0.08, fr: 10, grit: 0.05});
/** một hàng ba ghế. d = khoảng cách tới máy (m): gần thì đủ đường chỉ, tay vịn, chân; xa thì gọn dần */
const triple = (S: Scn, x0: number, z: number, d: number) => {
  const X = [-0.46, 0, 0.46], B = turn(ID, 0, 10, 0), c = (x: number, y: number, dz: number): V3 => [x0 + x, y, z + dz];
  if (d > 9) { S.grp(LEATHER, {o: c(0, 0.5, 0)}); S.box(c(0, 0.41, 0.0), [0.68, 0.06, 0.22], 0.05).box(c(0, 0.84, 0.25), [0.68, 0.34, 0.045], 0.05, B); S.grp(HEAD); for (const x of X) S.box(c(x, 1.13, 0.292), [0.15, 0.085, 0.05], 0.04, B); return; }
  for (const x of X) {
    S.grp(LEATHER, {o: c(x, 0.62, 0.23), F: B}); S.box(c(x, 0.42, 0.0), [0.215, 0.062, 0.235], 0.05).box(c(x, 0.78, 0.225), [0.205, 0.32, 0.045], 0.045, B, {k: 0.015});
    if (d < 5) S.box(c(x, 0.66, 0.178), [0.15, 0.17, 0.018], 0.016, B, {k: 0.012});
    S.grp(HEAD, {o: c(x, 1.13, 0.29), F: B}); S.box(c(x, 1.13, 0.272), [0.158, 0.09, 0.04], 0.035, B); for (const s of [-1, 1]) S.box(c(x + s * 0.155, 1.13, 0.245), [0.022, 0.082, 0.042], 0.02, turn(B, s * 22), {k: 0.02});
  }
  S.grp(SHELL, {o: c(0, 0.6, 0.3)}); S.box(c(0, 0.8, 0.285), [0.69, 0.35, 0.022], 0.03, B).box(c(0, 0.33, 0.02), [0.68, 0.022, 0.2], 0.015);
  for (const x of [-0.695, -0.23, 0.23, 0.695]) { S.box(c(x, 0.655, 0.06), [0.024, 0.016, 0.185], 0.014); if (d < 5) S.cap(c(x, 0.4, 0.2), c(x, 0.65, 0.2), 0.012, 0.014); }
  S.grp(M.alu, {o: c(0, 0.2, 0)}); for (const x of [-0.42, 0.42]) S.cap(c(x, 0.02, 0.18), c(x, 0.33, 0.08), 0.016).cap(c(x, 0.02, -0.16), c(x, 0.33, -0.04), 0.016).box(c(x, 0.012, 0), [0.018, 0.01, 0.22], 0.004);
  if (d < 6) { S.grp(M.black, {o: c(0, 0.48, 0), cast: false}); for (const x of X) for (const s of [-1, 1]) S.chain([c(x + s * 0.2, 0.47, 0.16), c(x + s * 0.12, 0.492, 0.02), c(x + s * 0.03, 0.49, -0.05)], [0.012, 0.014, 0.012]); S.grp(M.alu, {cast: false}); for (const x of X) S.box(c(x + 0.02, 0.492, -0.055), [0.026, 0.006, 0.018], 0.004); }
};
/** vách cong có hàng cửa sổ: lòng cửa sáng lạnh, gờ nhựa, nắp che kéo dở ngẫu nhiên */
const wallMat = (sd: number, glow: number): Mat => (h) => {
  const p = 0.508, i = Math.floor(h.z / p), w = (h.z / p - i - 0.5) * p, y = h.y - 1.0, q = Math.pow(Math.abs(w) / 0.122, 4) + Math.pow(Math.abs(y) / 0.172, 4), o = Math.pow(Math.abs(w) / 0.168, 4) + Math.pow(Math.abs(y) / 0.225, 4);
  setc(h, [122, 128, 136], 0.94 + 0.08 * (fbm(h.z * 3, h.y * 3, sd) - 0.5)); h.gk = 0.04; h.gl = 0.03;
  const shade = rnd01(i * 3.7 + sd) > 0.72 ? 0.17 - 0.3 * rnd01(i * 9.1 + sd) : 9;
  if (q < 1) { if (y > shade) { setc(h, [150, 154, 158]); } else { const g = 0.8 + 0.2 * (y + 0.17) / 0.34; setc(h, [172 * g, 204 * g, 240 * g]); h.em = glow; } h.ao = 0.9; }
  else if (o < 1) { const t = Math.pow(o, 0.25); h.ny += (y > 0 ? -1 : 1) * 0.35 * (1 - t) * 4; h.ao = 0.62 + 0.38 * t; mixc(h, [178, 200, 228], 0.45 * (1 - (t - 0.72) * 3)); }
  seam(h, every(h.z, 1.016), 0.012, 0.4, skew(h));
  if (h.y < 0.36) mulc(h, 0.72);
};
const rnd01 = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const binMat: Mat = (h) => { setc(h, [134, 140, 148], 0.95 + 0.07 * (n3(h.z * 2, h.y * 4, 3) - 0.5)); const sk = skew(h), u = ((h.z / 1.016) % 1 + 1) % 1; seam(h, every(h.z, 1.016), 0.011, 0.55, sk); if (Math.abs(u - 0.5) < 0.055 && h.y > 1.565 && h.y < 1.6) { mulc(h, 0.5); h.dt = 1; } if (h.ny < -0.7) { const v = ((h.z / 0.8) % 1 + 1) % 1; if (Math.abs(v - 0.5) < 0.16) { mulc(h, 0.78); const q = cover(h, Math.min(Math.abs(v - 0.5), Math.abs(Math.abs(v - 0.5) - 0.09)) * 0.8, 0.019, sk); mixc(h, [250, 236, 206], q); h.em = 0.35 * q; } } h.gl = 0.07; h.gp = 10; h.gk = 0.035; };
/** toàn khoang. z = vị trí máy quay (bỏ hàng ghế phía sau máy) · glow = ánh cửa sổ */
export const cabin = (S: Scn, zc: number, o: {glow?: number} = {}) => {
  const {w, z0, rows, pitch} = CAB, g = o.glow ?? 0.95, z1 = z0 + rows * pitch + 1.2, zs = zc - 1.5, L = z1 - zs;
  S.quad([-w, 0, zs], [2 * w, 0, 0], [0, 0, L], [0, 1, 0], (h) => { const a = Math.abs(h.x) < 0.27; setc(h, a ? [44, 50, 62] : [32, 38, 50], 0.86 + 0.3 * n3(h.x * 60, 2, h.z * 60)); if (a) { const u = ((h.x * 9) % 1 + 1) % 1, v = ((h.z * 9) % 1 + 1) % 1; if (Math.abs(u - 0.5) + Math.abs(v - 0.5) < 0.16) mixc(h, [92, 104, 128], 0.5 * fadeF(h, 0.05)); } { const q = cover(h, Math.abs(Math.abs(h.x) - 0.285), 0.022); mixc(h, [150, 220, 190], q); h.em = 0.22 * q; } bump(h, 120, 0.2); h.gk = 0.11; });
  for (const s of [-1, 1]) {
    // vách dưới nghiêng nhẹ, vách trên bo vào giá hành lý
    S.quad([s * (w - 0.1), 0, zs], [0, 0, L], [s * 0.1, 0.62, 0], [-s, 0, 0], wallMat(s, g)); S.quad([s * w, 0.62, zs], [0, 0, L], [s * -0.03, 0.72, 0], [-s, 0, 0], wallMat(s, g)); S.quad([s * (w - 0.03), 1.34, zs], [0, 0, L], [s * -0.2, 0.3, 0], [-s, -0.3, 0], wallMat(s, g));
    S.grp(binMat, {o: [s * 1.25, 1.7, 0]}); S.box([s * 1.28, 1.72, (zs + z1) / 2], [0.36, 0.17, L / 2], 0.11);
    S.grp(M.alu, {o: [s * 0.93, 1.56, 0]}); S.cap([s * 0.935, 1.575, zs], [s * 0.935, 1.575, z1], 0.012);
  }
  // trần: tấm giữa sẫm, hai dải đèn hắt
  S.quad([-0.92, CAB.h, zs], [0, 0, L], [1.84, 0, 0], [0, -1, 0], (h) => { const a = Math.abs(h.x); setc(h, [108, 114, 124]); if (a > 0.62) { setc(h, [186, 206, 236], 1 - (0.92 - a) * 0.6); h.em = 0.62 * sstep(0.62, 0.86, a); } seam(h, every(h.z, 1.6), 0.013, 0.4, skew(h)); h.gk = 0.03; }, {ao: false});
  // máng hắt sáng nối giá hành lý với trần
  for (const s of [-1, 1]) S.quad([s * 0.92, CAB.h, zs], [0, 0, L], [s * 0.42, -0.26, 0], [-s * 0.5, -0.85, 0], (h) => { setc(h, [150, 172, 204], 0.94); h.em = 0.34 * (1 - h.v); h.gk = 0.03; }, {ao: false});
  // vách sau + biển thoát hiểm
  S.grp(plainMat('#747A83', 0.05, 10, {n: 0.08, fr: 4, grit: 0.05}), {o: [0, 1, z1]}); for (const s of [-1, 1]) S.box([s * 1.05, 1.06, z1], [0.72, 1.08, 0.05], 0.02); S.box([0, 2.03, z1], [0.36, 0.12, 0.05], 0.02); S.grp(plainMat('#3A3F48', 0.05, 10, {grit: 0.05})); S.box([0, 0.96, z1 + 0.6], [0.4, 0.98, 0.05], 0.02);
  S.grp(emitMat('#D8402E', 0.9), {cast: false}); S.box([0, 2.0, z1 - 0.055], [0.13, 0.045, 0.006], 0.004);
  for (let r = 0; r < rows; r++) { const z = z0 + r * pitch, d = z - zc; if (d < -0.75) continue; triple(S, -0.985, z, Math.max(0, d)); triple(S, 0.985, z, Math.max(0, d)); }
};
/** sáng lạnh lùa từ cửa sổ trái (key, đổ bóng), rim cuối khoang, hắt nhẹ bên phải; đi theo máy */
export const cabinLights = (zc: number): L3D[] => [{p: [-1.45, 1.62, zc + 1.9], c: [1.5, 1.8, 2.3], r: 2.1}, {p: [0.2, 1.8, zc + 8.4], c: [0.9, 1.1, 1.45], r: 3.2}, {p: [1.5, 1.15, zc + 2.6], c: [0.7, 0.85, 1.15], r: 1.7}, {p: [0, 1.95, zc + 0.6], c: [0.5, 0.48, 0.5], r: 2.0}];
export const cabEye = (z: number): V3 => add3([0, 1.28, 0], [0, 0, 1], z);
