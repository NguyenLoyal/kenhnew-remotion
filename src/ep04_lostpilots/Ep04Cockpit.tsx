/** TẬP #4 · BUỒNG LÁI BOEING 737 BAN ĐÊM: kính chắn gió có khung, tấm che nắng + bảng điều khiển tự động, 5 màn hình, bệ trung tâm (2 máy CDU/ACARS,
 *  cần ga, bánh cân bằng, cần cánh tà), bảng trần, cần lái, ghế phi công. Đơn vị mét; mũi máy bay hướng +z, cơ trưởng ngồi bên trái (x < 0). */
import React from 'react';
import {ID, add3, clamp, cross3, depthOf, f1, f2, hx, len3, lerp, mix3, mul3, nrm3, rnd, sub3, turn, type Fr, type HCam, type L3D, type V3} from '../core/CoreEng';
import {emitMat, fadeF, mixc, mulc, n3, plainMat, setc, sstep, thin, type Hit, type Mat, type Scn} from '../core/CoreRay';
import {satin, seen} from '../core/CineKit';
import {gripWrap, pinchAt, restOn} from '../core/CoreBody';
import {C4, DATA, DISP, M, OnFace, every, face, faceQuad, glowMat, seam, yawFr, type Face} from './Ep04Assets';
import {act, type Pose} from './Ep04Cast';

/* ═════════════ VẬT LIỆU ═════════════ */
const GREY = plainMat('#5A5F63', 0.05, 10, {n: 0.14, fr: 18, bump: 0.05, grit: 0.06}), GREY_D = plainMat('#3B3F44', 0.05, 10, {n: 0.16, fr: 18, grit: 0.06}), LINER = plainMat('#4A4E52', 0.03, 8, {n: 0.12, fr: 9, bump: 0.05, grit: 0.07});
const KNOB = satin('#1C1E21', 0.16), WHITEK = plainMat('#A9ABA8', 0.12, 14, {n: 0.08, fr: 60, grit: 0.03}), SHEEP = plainMat('#6F6A60', 0.01, 6, {n: 0.5, fr: 60, bump: 0.3, grit: 0.14});
/** mặt bảng có chữ khắc phát sáng hổ phách: hàng nhãn ngắn, vạch chia ô, vít góc. w×h của tấm theo hệ cục bộ (l, u) */
const engraved = (w: number, h0: number, sd = 0, k = 1): Mat => { const c = hx('#45494E'); return (h) => {
  const x = h.lx + w / 2, y = h.ly + h0 / 2, rh = 0.03, j = Math.floor(y / rh), v = y / rh - j, cw = 0.036, i = Math.floor(x / cw), u = x / cw - i, a = fadeF(h, 0.0035);
  setc(h, c, 0.94 + 0.14 * (n3(h.x * 30, h.y * 30, h.z * 30) - 0.5));
  const gx = Math.min(x % 0.144, 0.144 - (x % 0.144)), gy = Math.min(y % 0.09, 0.09 - (y % 0.09)), g = Math.min(gx, gy);
  if (g < 0.0045) { mulc(h, 1 - 0.55 * fadeF(h, 0.012) * (1 - sstep(0.0004, 0.0016, g))); thin(h, g); }
  if (Math.abs(h.az) > 0.6 && a > 0 && v > 0.72 && v < 0.9 && rnd(i * 3.1 + j * 7.7 + sd) > 0.35 && u > 0.14 && u < 0.5 + 0.4 * rnd(i + j * 5 + sd) && n3(x * 900, j * 9 + sd, i) > 0.42) { mixc(h, [255, 196, 120], 0.85 * a * k); h.em = 0.7 * a * k; }
  h.gl = 0.05; h.gp = 10; h.gk = 0.05;
}; };

/* ═════════════ KÍCH THƯỚC ═════════════ */
/** mặt nghiêng: gốc ở c, mặt quay về người lái; tilt = độ ngả ra sau so với phương đứng */
const rake = (tilt: number): Fr => turn(ID, 0, -tilt, 0);
const PANEL_F = rake(12), PED_F = rake(62), OVR_F = rake(-66);
export const CKP = {seatY: 0.42, capt: [-0.53, 0, 0.02] as V3, fo: [0.53, 0, 0.02] as V3};
/** máy CDU: tâm mặt máy (i = -1 trái, 1 phải) */
const cduC = (i: -1 | 1): V3 => [i * 0.1, 0.735, 0.5];
/** hệ trục mặt CDU: l phải, u lên theo mặt, f vào trong máy */
const CDU_F = PED_F;
const cq = (i: -1 | 1, x: number, y: number, z = 0): V3 => add3(add3(add3(cduC(i), CDU_F.l, x), CDU_F.u, y), CDU_F.f, -z);
export const CDU_SCREEN = (i: -1 | 1): Face => face(i < 0 ? 'cduL' : 'cduR', cq(i, 0, 0.066, 0.0095), CDU_F.l, mul3(CDU_F.u, -1), mul3(CDU_F.f, -1), 0.118, 0.088);
/** mặt phím CDU: tấm mỏng nằm ngay trên đỉnh phím, chỉ giữ phần mặt phím, dán chữ vector */
export const CDU_KEYS = (i: -1 | 1): Face => face(i < 0 ? 'keyL' : 'keyR', cq(i, 0, -0.0518, 0.0136), CDU_F.l, mul3(CDU_F.u, -1), mul3(CDU_F.f, -1), 0.126, 0.1184);
/** phím của CDU: cột a 0..6, hàng b 0..7 */
export const cduKey = (i: -1 | 1, a: number, b: number): V3 => cq(i, -0.054 + a * 0.018, 0.0 - b * 0.0148, 0.0125);
/** 5 màn hình chính: PFD/ND hai bên, màn động cơ ở giữa */
const DUX = [-0.71, -0.505, 0.0, 0.505, 0.71];
const duC = (i: number): V3 => add3([DUX[i], 0.845, 0.8], PANEL_F.f, -0.012);
export const DU = (i: number): Face => face(`du${i}`, duC(i), PANEL_F.l, mul3(PANEL_F.u, -1), mul3(PANEL_F.f, -1), 0.172, 0.172);

/** hai bảng phụ cạnh màn động cơ: trái = đồng hồ dự phòng, phải = càng đáp */
const SUB = (s: -1 | 1): Face => face(s < 0 ? 'subL' : 'subR', add3([s * 0.255, 0.835, 0.8], PANEL_F.f, -0.0148), PANEL_F.l, mul3(PANEL_F.u, -1), mul3(PANEL_F.f, -1), 0.148, 0.168);

/** năm ô số trên bảng lái tự động: chỉ ghi tên ô, không bịa trị số */
const MCPF = (i: number): Face => face(`mcp${i}`, [[-0.27, -0.155, -0.04, 0.08, 0.2][i], 1.078, 0.6872], [1, 0, 0], [0, -1, 0], [0, 0, -1], 0.06, 0.02);
/** bốn ô chọn đài trên bệ giữa: chữ là vector, không dùng đốm sáng giả chữ */
const RAD: V3[] = [[-0.09, 0.609, -0.03], [0.09, 0.609, -0.03], [-0.09, 0.609, -0.2], [0.09, 0.609, -0.2]];
const RADF = (i: number): Face => face(`rad${i}`, RAD[i], [1, 0, 0], [0, 0, -1], [0, 1, 0], 0.066, 0.021);

/* ═════════════ DỰNG ═════════════ */
const knob = (S: Scn, p: V3, F: Fr, r = 0.009, h = 0.014) => { const A: Fr = {l: F.l, u: mul3(F.f, -1), f: F.u}; S.cyl(p, h, r, r * 0.86, A, 0.002).box(add3(p, F.f, -h), [r * 0.16, r * 0.7, 0.0012], 0.0005, F); };
const toggle = (S: Scn, p: V3, F: Fr, up = true) => { const t = add3(add3(p, F.f, -0.018), F.u, up ? 0.009 : -0.009); S.cap(p, t, 0.0022, 0.0034); };
const cdu = (S: Scn, i: -1 | 1, glow: number) => {
  const F = CDU_F, c = cduC(i);
  S.grp(GREY_D, {o: c, F, cast: false}); S.box(add3(c, F.f, 0.012), [0.073, 0.122, 0.02], 0.004, F);
  S.box(cq(i, 0, 0.066, 0.0), [0.073, 0.056, 0.013], 0.004, F).box(cq(i, 0, 0.066, 0.018), [0.0595, 0.0445, 0.0118], 0.002, F, {cut: true});
  // mỗi nửa hàng phím một nhóm: chỉ dựng phím 3D nổi khi máy ở cận cảnh (< 1.15m), ở xa mặt CDU_KEYS đã đủ sắc nét
  if (depthOf(S.e.c, c) < 1.15) {
    for (let b = 0; b < 8; b++) for (let a = 0; a < 7; a++) { if (a % 4 === 0) S.grp(KNOB, {o: c, F, cast: false}); if (b === 7 && a > 4) continue; S.box(add3(cduKey(i, a, b), F.f, 0.006), [0.0073, 0.0055, 0.0065], 0.0016, F); }
    for (const s of [-1, 1]) for (let b = 0; b < 6; b++) { if (b % 3 === 0) S.grp(KNOB, {o: c, F, cast: false}); S.box(cq(i, s * 0.0655, 0.095 - b * 0.0128, 0.012), [0.0042, 0.0028, 0.003], 0.001, F); }
  }
  faceQuad(S, CDU_SCREEN(i), glowMat([9 + 8 * glow, 20 + 12 * glow, 18 + 10 * glow]));
  const K = CDU_KEYS(i); S.quad(K.O, K.U, K.V, K.n, KNOB, {id: K.id, ao: false, hole: (u, v) => { const a = u * 7, b = v * 8; return Math.abs(a - Math.floor(a) - 0.5) > 0.36 || Math.abs(b - Math.floor(b) - 0.5) > 0.33 || (b > 7 && a > 5); }});
};
const yoke = (S: Scn, x: number) => {
  if (!seen(S, [x, 0.6, 0.5], 0.4, 0.1)) return;
  const c: V3 = [x, 0.7, 0.47], F = turn(ID, 0, 18, 0), q = (a: number, b: number, z = 0): V3 => add3(add3(add3(c, F.l, a), F.u, b), F.f, z);
  S.grp(M.black, {o: c, F}); S.cap([x, 0.06, 0.6], q(0, -0.03, 0.05), 0.03, 0.027, {k: 0.02}).box(q(0, 0, 0.03), [0.055, 0.04, 0.026], 0.014, F, {k: 0.02});
  for (const s of [-1, 1]) S.chain([q(0, -0.005, 0.01), q(s * 0.1, -0.02, 0), q(s * 0.158, 0.02, 0), q(s * 0.165, 0.1, 0), q(s * 0.14, 0.135, -0.004)], [0.017, 0.016, 0.0165, 0.017, 0.013], {k: 0.012});
  S.grp(WHITEK, {o: c, F, cast: false}); S.box(q(0, 0.004, 0.0025), [0.034, 0.022, 0.003], 0.002, F);
};
const seat = (S: Scn, x: number) => {
  if (!seen(S, [x, 0.7, -0.15], 0.62, 0.1)) return;
  const c = CKP.seatY, z = x < 0 ? CKP.capt[2] : CKP.fo[2], q = (a: number, y: number, b: number): V3 => [x + a, y, z + b], B = turn(ID, 0, -9, 0);
  S.grp(GREY_D, {o: q(0, 0, 0)}); S.box(q(0, 0.17, -0.02), [0.17, 0.17, 0.2], 0.03).box(q(0, c + 0.42, -0.315), [0.235, 0.42, 0.028], 0.05, B);
  for (const s of [-1, 1]) S.box(q(s * 0.265, c + 0.2, -0.06), [0.024, 0.016, 0.16], 0.014).cap(q(s * 0.262, c + 0.02, -0.2), q(s * 0.265, c + 0.19, -0.17), 0.013);
  S.grp(SHEEP, {o: q(0, 0, 0)}); S.box(q(0, c - 0.045, 0.0), [0.225, 0.055, 0.225], 0.04).box(q(0, c + 0.36, -0.262), [0.2, 0.35, 0.03], 0.035, B).box(q(0, c + 0.79, -0.33), [0.13, 0.085, 0.04], 0.04, B);
};
/** bệ trung tâm: vỏ, cần ga, cần giảm lực, cần cánh tà, hai bánh cân bằng, mảng vô tuyến phía sau */
export const THR: V3 = [0, 0.815, 0.3];
const pedestal = (S: Scn) => {
  S.grp(GREY, {o: [0, 0, 0.1]}); S.box([0, 0.3, 0.2], [0.19, 0.3, 0.52], 0.02).box([0, 0.63, 0.3], [0.125, 0.05, 0.13], 0.03, ID, {k: 0.02}).box(add3([0, 0.735, 0.5], CDU_F.f, 0.062), [0.185, 0.138, 0.05], 0.012, CDU_F, {k: 0.02});
  // mặt bảng vô tuyến phía sau cần ga
  const F: Fr = {l: ID.l, u: ID.f, f: [0, -1, 0]}, c: V3 = [0, 0.602, -0.07];
  S.grp(engraved(0.36, 0.44, 4), {o: c, F}); S.box(c, [0.18, 0.22, 0.004], 0.002, F);
  S.grp(KNOB, {o: c}); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) knob(S, [-0.13 + i * 0.087, 0.606, -0.24 + j * 0.085], F, i % 3 ? 0.008 : 0.011, 0.016);
  for (let i = 0; i < 4; i++) { const p = RAD[i]; S.grp(M.black, {o: p, cast: false}); S.box([p[0], 0.6068, p[2]], [0.036, 0.0012, 0.0125], 0.0005); faceQuad(S, RADF(i), glowMat([38, 22, 8])); }
  // cần ga
  const T: Fr = turn(ID, 0, -16, 0);
  for (const s of [-1, 1]) { S.grp(WHITEK, {o: THR}); S.cap([s * 0.027, 0.65, 0.27], [s * 0.027, 0.79, 0.3], 0.0065, 0.007); S.grp(M.black, {o: THR}); S.box([s * 0.0275, 0.815, 0.302], [0.0235, 0.02, 0.026], 0.011, T).cap([s * 0.03, 0.80, 0.33], [s * 0.03, 0.73, 0.352], 0.0055, 0.006, {k: 0.006}); }
  S.grp(WHITEK, {o: THR}); S.cap([-0.088, 0.66, 0.4], [-0.088, 0.735, 0.42], 0.005, 0.0052).cap([0.092, 0.66, 0.2], [0.092, 0.75, 0.185], 0.005, 0.0052);
  S.grp(M.black, {o: THR}); S.box([-0.088, 0.745, 0.422], [0.017, 0.01, 0.01], 0.005).ell([0.092, 0.757, 0.184], [0.02, 0.011, 0.014]);
  // bánh cân bằng: vành trắng xen vạch, trục ngang
  for (const s of [-1, 1]) { const F2: Fr = {l: [0, 1, 0], u: [s, 0, 0], f: [0, 0, 1]}; S.grp((h) => { const a = Math.atan2(h.ly, h.lz); setc(h, Math.sin(a * 6) > 0.75 ? [196, 194, 186] : [28, 30, 33]); h.gl = 0.08; h.gp = 12; h.gk = 0.03; }, {o: [s * 0.15, 0.62, 0.32]}); S.cyl([s * 0.143, 0.62, 0.32], 0.014, 0.132, 0.132, F2, 0.005); }
};
/** tấm che nắng, bảng MCP, bảng chính, viền màn hình, đồng hồ dự phòng, cần càng đáp */
const mainPanel = (S: Scn, k: number) => {
  S.grp(M.black, {o: [0, 1, 0.8]}); S.box([0, 1.008, 0.86], [0.92, 0.018, 0.2], 0.016).box([0, 0.99, 0.69], [0.9, 0.024, 0.03], 0.018, ID, {k: 0.02});
  S.grp(GREY, {o: [0, 0.8, 0.82], F: PANEL_F}); S.box([0, 0.8, 0.82], [0.92, 0.21, 0.02], 0.008, PANEL_F); for (let i = 0; i < 5; i++) S.box(add3(duC(i), PANEL_F.f, -0.002), [0.0955, 0.0955, 0.012], 0.006, PANEL_F, {k: 0.003}).box(add3(duC(i), PANEL_F.f, -0.008), [0.0865, 0.0865, 0.0125], 0.003, PANEL_F, {cut: true});
  // MCP trên gờ tấm che
  const c: V3 = [0, 1.062, 0.735];
  S.grp(engraved(0.66, 0.075, 9), {o: c}); S.box(c, [0.33, 0.038, 0.045], 0.006);
  S.grp(KNOB, {o: c}); for (const x of [-0.27, -0.16, -0.05, 0.075, 0.19, 0.285]) knob(S, [x, 1.045, 0.69], ID, 0.0115, 0.018);
  S.grp(emitMat('#1B1206', 0.9), {cast: false}); for (const x of [-0.27, -0.155, -0.04, 0.08, 0.2]) S.box([x, 1.078, 0.6895], [0.031, 0.0105, 0.001], 0.0005);
  for (let i = 0; i < 5; i++) faceQuad(S, MCPF(i), glowMat([30, 20, 9]));
  S.grp(KNOB); for (let i = 0; i < 9; i++) S.box([-0.31 + i * 0.077, 1.032, 0.69], [0.011, 0.006, 0.004], 0.002);
  // đồng hồ dự phòng + cụm công tắc + cần càng đáp
  S.grp(engraved(0.26, 0.17, 12, 0), {o: add3([-0.255, 0.835, 0.8], PANEL_F.f, -0.011), F: PANEL_F}); S.box(add3([-0.255, 0.835, 0.8], PANEL_F.f, -0.011), [0.075, 0.085, 0.003], 0.002, PANEL_F); S.box(add3([0.255, 0.835, 0.8], PANEL_F.f, -0.011), [0.075, 0.085, 0.003], 0.002, PANEL_F);
  for (const [x, y] of [[-0.29, 0.87], [-0.29, 0.79], [-0.215, 0.87]]) { const p = add3([x, y, 0.8], PANEL_F.f, -0.016); S.grp(M.black); S.cyl(p, 0.012, 0.031, 0.03, {l: ID.l, u: mul3(PANEL_F.f, -1), f: ID.u}, 0.003); S.grp(emitMat('#CFE0D2', 0.55 * k), {cast: false}); for (let a = 0; a < 10; a++) S.box(add3(add3(add3(p, PANEL_F.f, -0.0126), ID.l, Math.sin(a * 0.6283) * 0.024), PANEL_F.u, Math.cos(a * 0.6283) * 0.024), [0.001, 0.0028, 0.0005], 0.0003, turn(PANEL_F, 0, 0, -a * 36)); }
  S.grp(WHITEK); S.cap([0.215, 0.86, 0.77], [0.215, 0.85, 0.7], 0.006); S.cyl([0.206, 0.85, 0.692], 0.018, 0.021, 0.021, {l: ID.u, u: ID.l, f: ID.f}, 0.004);
  S.grp(emitMat('#49D07C', 0.9 * k), {cast: false}); for (const [x, y] of [[0.27, 0.9], [0.255, 0.875], [0.285, 0.875]]) S.box(add3([x, y, 0.8], PANEL_F.f, -0.016), [0.011, 0.007, 0.002], 0.001, PANEL_F);
  S.grp(emitMat('#C9792A', 0.85), {cast: false}); for (const x of [-0.42, 0.42]) S.box([x, 1.03, 0.672], [0.03, 0.012, 0.003], 0.002);
  for (let i = 0; i < 5; i++) faceQuad(S, DU(i), glowMat([8, 12, 20]));
  for (const s of [-1, 1] as const) faceQuad(S, SUB(s), engraved(0.26, 0.17, 12, 0));
};
const overhead = (S: Scn) => {
  const c: V3 = [0, 1.6, 0.2], F = OVR_F;
  if (!seen(S, c, 0.6)) return;
  const q = (x: number, y: number, z = 0): V3 => add3(add3(add3(c, F.l, x), F.u, y), F.f, z);
  S.grp(engraved(0.6, 0.8, 21, 0.9), {o: c, F}); S.box(c, [0.3, 0.4, 0.02], 0.006, F);
  S.grp(M.black, {o: c, F}); for (const x of [-0.156, -0.012, 0.132]) S.box(q(x + 0.01, 0, -0.021), [0.0035, 0.39, 0.003], 0.001, F);
  S.grp(KNOB, {o: c, F}); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) if (rnd(i * 3 + j * 7) > 0.35) knob(S, q(-0.225 + i * 0.146, -0.3 + j * 0.145, -0.02), F, 0.012, 0.016);
  S.grp(WHITEK, {o: c, F}); for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) if (rnd(i * 5.1 + j * 3.3) > 0.4) toggle(S, q(-0.27 + i * 0.049, -0.35 + j * 0.13, -0.02), F, rnd(i + j * 9) > 0.35);
  S.grp(emitMat('#FFAE3D', 0.95), {cast: false}); for (const [x, y] of [[-0.24, 0.2], [-0.2, 0.2], [0.08, -0.04], [0.21, 0.12]]) S.box(q(x, y, -0.0215), [0.014, 0.006, 0.0015], 0.001, F);
  S.grp(emitMat('#7FB6FF', 0.8), {cast: false}); for (const [x, y] of [[0.02, 0.22], [0.06, 0.22], [-0.09, 0.05]]) S.box(q(x, y, -0.0215), [0.012, 0.005, 0.0015], 0.001, F);
};
/** thân vỏ: khung kính 6 ô, vách, trần, vách sau có cửa */
const shell = (S: Scn, lite = false) => {
  S.quad([-1.05, 0, -1.25], [2.1, 0, 0], [0, 0, 2.6], [0, 1, 0], plainMat('#2A2C30', 0.02, 8, {n: 0.3, fr: 40, grit: 0.12}));
  if (lite) return;
  S.quad([-1.0, 1.74, -1.25], [2.0, 0, 0], [0, 0, 1.75], [0, -1, 0], LINER, {ao: false});
  S.grp(LINER, {o: [0, 0, 0]});
  for (const s of [-1, 1]) {
    // vách dưới cửa sổ, cột sau, vòm trên cửa sổ
    S.box([s * 1.02, 0.5, -0.1], [0.05, 0.54, 1.15], 0.02).box([s * 1.0, 1.36, -0.78], [0.05, 0.4, 0.48], 0.03).box([s * 0.93, 1.66, 0.0], [0.13, 0.09, 1.2], 0.05, turn(ID, 0, 0, s * 24));
    S.box([s * 0.9, 0.93, 0.62], [0.12, 0.035, 0.42], 0.02);
  }
  S.box([0, 1.59, 0.66], [0.86, 0.075, 0.12], 0.04, turn(ID, 0, -28, 0));
  // thanh khung kính: trụ giữa, trụ góc, trụ sườn, viền trên và dưới
  S.grp(plainMat('#565B60', 0.06, 10, {n: 0.12, fr: 14, grit: 0.05}), {o: [0, 1.2, 0.9]});
  const A: V3 = [0, 1.02, 1.05], A1: V3 = [0, 1.54, 0.76];
  /** thanh khung dẹt giữa hai điểm: bề ngang w, bề dày t, mặt phẳng hướng vào trong khoang */
  const bar = (a: V3, b: V3, w: number, t = 0.02) => { const u = nrm3(sub3(b, a)), m = mix3(a, b, 0.5), f0 = nrm3([m[0] * 0.8, 0, m[2]]), l = nrm3(cross3(u, f0)), F: Fr = {l, u, f: cross3(l, u)}; S.box(m, [w, len3(sub3(b, a)) / 2 + 0.012, t], 0.008, F, {k: 0.006}); };
  bar(A, A1, 0.026);
  for (const s of [-1, 1]) {
    const B: V3 = [s * 0.63, 1.0, 0.93], B1: V3 = [s * 0.58, 1.53, 0.68], D: V3 = [s * 0.97, 1.0, 0.42], D1: V3 = [s * 0.87, 1.55, 0.36], E: V3 = [s * 1.0, 1.04, -0.12], E1: V3 = [s * 0.9, 1.56, -0.12];
    bar(B, B1, 0.034); bar(D, D1, 0.03); bar(E, E1, 0.036); bar(A, B, 0.03); bar(A1, B1, 0.03); bar(B, D, 0.03); bar(B1, D1, 0.03); bar(D, E, 0.032); bar(D1, E1, 0.032);
  }
  // vách sau + cửa buồng lái
  if (seen(S, [0, 1, -1.2], 0.9)) { S.grp(LINER); S.box([-0.68, 0.87, -1.2], [0.36, 0.87, 0.04], 0.01).box([0.68, 0.87, -1.2], [0.36, 0.87, 0.04], 0.01); S.grp(GREY); S.box([0, 0.85, -1.22], [0.32, 0.86, 0.025], 0.01); S.grp(M.black); S.cyl([0, 1.45, -1.196], 0.01, 0.012, 0.012, {l: ID.l, u: ID.f, f: ID.u}, 0.002); }
};
/** cảnh ngoài kính: sân đỗ đêm có đèn cao áp, đường chân trời, trời tuyết. Tuyết rơi vẽ ở over.sky */
const outside = (S: Scn, k: number) => {
  S.quad([-26, -6, 14], [52, 0, 0], [0, 20, 0], [0, 0, -1], (h) => {
    const X = -26 + h.u * 52, y = -6 + h.v * 20, HZ = 0.25;
    if (y > HZ) {
      const g = Math.exp(-(y - HZ) * 0.3); setc(h, [15 + 48 * g, 22 + 52 * g, 40 + 58 * g]);
      // nhà ga: dải mái dài, cửa kính sáng ấm, vài đuôi máy bay đậu
      const tm = X > -9 && X < 7.5, top = HZ + (tm ? 0.95 : 0.28 + 0.2 * n3(Math.floor(X * 0.8) * 2.1, 4, 1));
      if (y < top) { setc(h, [24, 30, 44]); if (tm && y > HZ + 0.3 && y < HZ + 0.68) { setc(h, [236, 196, 140], 0.62 + 0.3 * n3(Math.floor(X * 1.7) * 3.1, 2, 7)); seam(h, every(X, 1 / 1.7), 0.08, 0.85); } }
      for (const tx of [-15, 11.5, 17]) { const q = (X - tx) / 1.5, v = (y - HZ) / 1.7; if (v > 0 && v < 1 && q > -0.45 + v * 0.55 && q < 0.45 + v * 0.12) setc(h, [46, 56, 78]); }
    } else {
      const d = (HZ - y) / 2.4; setc(h, [96, 108, 130], 0.5 + 0.26 * n3(X * 0.5 / (0.16 + d), y * 5, 3) + 0.12 * n3(X * 3 / (0.16 + d), y * 14, 5));
      const tr = Math.abs((X - 0.8) / (0.3 + d * 1.6)); if (Math.abs(tr - 0.7) < 0.1) mulc(h, 0.66);
    }
    for (const [lx, ly] of [[-12.4, 2.7], [-5.6, 2.9], [3.4, 2.8], [9.2, 2.7], [19, 2.9]]) { const dx = X - lx, d = Math.hypot(dx, (y - ly) * 1.1), e = 0.05 / (d * d + 0.05) + 0.2 * Math.exp(-d * 1.05) + (y < HZ ? 0.42 * Math.exp(-(dx * dx) / 1.6 - Math.abs(y + 0.2) * 1.3) : 0); mixc(h, [255, 226, 184], clamp(e * k)); if (y > HZ && y < ly) seam(h, Math.abs(dx), 0.07, 0.5); }
    h.em = 1; h.nf = 1;
  }, {id: 'sky', ao: false});
};

/** toàn bộ buồng lái. glow = độ sáng màn CDU (tin vừa tới thì sáng lên) */
export const cockpit = (S: Scn, o: {glow?: number; k?: number; /** cận màn CDU: vách, trần, khung kính ở ngoài hình nên không dựng */ lite?: boolean} = {}) => {
  shell(S, o.lite); outside(S, o.k ?? 1); mainPanel(S, 1); pedestal(S); overhead(S); cdu(S, -1, 0); cdu(S, 1, o.glow ?? 0);
  for (const x of [CKP.capt[0], CKP.fo[0]]) { yoke(S, x); seat(S, x); }
};
/** đèn: key ấm từ đèn trần lệch sau trái, rim lạnh hắt qua kính từ sân đỗ, ánh màn hình hắt lên mặt, ánh màn CDU */
export const ckpLights = (o: {cdu?: number; k?: number; /** ánh màn hình hắt từ dưới lên mặt */ scr?: number} = {}): L3D[] => { const k = o.k ?? 1, g = o.cdu ?? 0.5, w = k * (o.scr ?? 1); return [
  {p: [-0.42, 1.68, -0.62], c: [1.12 * k, 0.8 * k, 0.5 * k], r: 1.15}, {p: [1.5, 2.1, 2.6], c: [0.95 * k, 1.12 * k, 1.42 * k], r: 2.3},
  {p: [0, 0.92, 0.62], c: [0.24 * w, 0.36 * w, 0.45 * w], r: 0.5},
  {p: add3(cq(1, 0, 0.066, 0.14), [0, 0.02, 0]), c: [0.26 * g, 0.62 * g, 0.44 * g], r: 0.24},
]; };
/** hai phi công ngồi đúng ghế; tay phải cơ trưởng ôm cần ga có vi chuyển động nhẹ, tay trái cơ phó tì cạnh CDU hoặc bấm phím (press = 0..1) */
export const captThr = (f = 0) => gripWrap([0.002 * Math.sin(f * 0.065), 0.822 + 0.0025 * Math.sin(f * 0.052), 0.302], [1, 0, 0], nrm3([0.62, -0.18, 0.76]), nrm3([-0.1, 1, 0.05]), 1, 0.019, {sq: 0.35 + 0.08 * Math.sin(f * 0.055), thumbA: 0.04});
export const foKey = (press: number, a = 3, b = 4) => { const p = add3(cduKey(1, a, b), CDU_F.f, -0.0072 - 0.012 * (1 - press)), n = mul3(CDU_F.f, -1), d = nrm3([-0.5, -0.12, 0.86]); const K = add3(add3(p, d, -0.072), n, 0.042); return pinchAt(K, d, n, -1, p, null, add3(add3(p, d, -0.03), n, 0.03), {fist: 0.55, ring: null, pinky: null}); };
export const foRest = (f = 0) => restOn([0.155 + 0.003 * Math.sin(f * 0.05 + 1.2), 0.6095, 0.05 + 0.004 * Math.cos(f * 0.062)], [0, 1, 0], [-0.32, 0, 1], -1, {fan: 0.6});
export const pilots = (S: Scn, f: number, o: {capt?: Partial<Pose>; fo?: Partial<Pose>; trim?: number} = {}) => {
  act(S, f, 'capt', {trim: o.trim, p: CKP.capt, deg: 180, sit: {y: CKP.seatY, foot: 0.06}, lean: 4 + 0.8 * Math.sin(f * 0.054), poseR: {...captThr(f), pole: [0.2, -1, -0.2]}, ...o.capt});
  act(S, f, 'fo', {trim: o.trim, p: CKP.fo, deg: 180, sit: {y: CKP.seatY, foot: 0.06}, lean: 6 + 0.9 * Math.sin(f * 0.064 + 1.7), poseL: {...foRest(f), pole: [-0.1, -1, -0.3]}, ...o.fo});
};

/* ═════════════ NỘI DUNG MÀN HÌNH ═════════════ */
/** PFD tối giản: chân trời, thước tốc độ, thước cao, la bàn. Máy bay đang đỗ nên các số đứng yên */
export const Pfd: React.FC<{f: number}> = ({f}) => (
  <g>
    <rect width={200} height={200} fill="#070B12" /><rect x={48} y={26} width={104} height={62} fill="#2F6FB4" /><rect x={48} y={88} width={104} height={58} fill="#6B4A2B" /><path d="M48 88H152" stroke="#F2F5FA" strokeWidth={1.4} />
    {[-2, -1, 1, 2].map((i) => <path key={i} d={`M${100 - (i % 2 ? 9 : 17)} ${88 - i * 13}H${100 + (i % 2 ? 9 : 17)}`} stroke="#F2F5FA" strokeWidth={1} />)}
    <path d="M66 88H88V94M134 88H112V94" stroke="#0B0D10" strokeWidth={4.6} fill="none" /><path d="M66 88H88V94M134 88H112V94" stroke="#F7E36B" strokeWidth={2} fill="none" />
    <rect x={14} y={26} width={26} height={120} fill="#1A2230" /><rect x={160} y={26} width={28} height={120} fill="#1A2230" />
    {[0, 1, 2, 3, 4].map((i) => <g key={i} fontFamily={DATA} fontSize={8} fill="#E9EEF5"><text x={18} y={44 + i * 24}>{100 - i * 20}</text><text x={164} y={44 + i * 24}>{(5600 - i * 100).toString()}</text></g>)}
    <path d="M30 196A78 78 0 0 1 170 196" fill="none" stroke="#5F6B7C" strokeWidth={12} />{Array.from({length: 13}, (_, i) => { const a = ((i - 6) * 11 * Math.PI) / 180; return <path key={i} d={`M${f1(100 + 71 * Math.sin(a))} ${f1(218 - 71 * Math.cos(a))}L${f1(100 + 78 * Math.sin(a))} ${f1(218 - 78 * Math.cos(a))}`} stroke="#F2F5FA" strokeWidth={1.1} />; })}
    <text x={100} y={17} textAnchor="middle" fontFamily={DATA} fontSize={8.5} fill="#58D68D">{Math.floor(f / 45) % 9 ? 'FD' : ''}</text>
  </g>
);
export const Nd: React.FC<{f: number}> = ({f}) => (
  <g>
    <rect width={200} height={200} fill="#070B12" /><path d="M22 118A90 90 0 0 1 178 118" fill="none" stroke="#E9EEF5" strokeWidth={1.2} /><path d="M58 126A50 50 0 0 1 142 126" fill="none" stroke="#5F6B7C" strokeWidth={0.9} strokeDasharray="4 4" />
    {Array.from({length: 15}, (_, i) => { const a = ((i - 7) * 10 * Math.PI) / 180; return <path key={i} d={`M${f1(100 + 86 * Math.sin(a))} ${f1(162 - 86 * Math.cos(a))}L${f1(100 + 92 * Math.sin(a))} ${f1(162 - 92 * Math.cos(a))}`} stroke="#E9EEF5" strokeWidth={1.1} />; })}
    <path d="M100 160L104 128L122 100L116 66" fill="none" stroke="#C763D8" strokeWidth={1.8} /><path d="M100 150L94 168H106Z" fill="none" stroke="#F2F5FA" strokeWidth={1.5} />
    {/* mảng tuyết trên ra-đa thời tiết */}
    {Array.from({length: 26}, (_, i) => { const a = (rnd(i * 3.1) - 0.5) * 1.7, r = 40 + 46 * rnd(i * 7.7); return <ellipse key={i} cx={f1(100 + r * Math.sin(a))} cy={f1(160 - r * Math.cos(a))} rx={f1(5 + 7 * rnd(i))} ry={f1(3 + 4 * rnd(i * 2))} fill={rnd(i * 9) > 0.72 ? '#B9A02B' : '#2C8A4A'} opacity={f2(0.5 + 0.25 * Math.sin(f * 0.03 + i))} />; })}
  </g>
);
export const Eicas: React.FC = () => (
  <g>
    <rect width={200} height={200} fill="#070B12" />
    {[58, 142].map((x) => [48, 118].map((y, j) => <g key={`${x}${y}`}><path d={`M${x} ${y}m-24 0a24 24 0 1 1 24 24`} fill="none" stroke="#E9EEF5" strokeWidth={1.6} /><path d={`M${x} ${y}L${x - 20} ${y - 6}`} stroke="#E9EEF5" strokeWidth={2} /><rect x={x + 2} y={y - 24} width={28} height={13} fill="none" stroke="#8E9DB5" strokeWidth={0.8} /><text x={x + 28} y={y - 14} textAnchor="end" fontFamily={DATA} fontSize={9.5} fill="#E9EEF5">{j ? '62' : '20.4'}</text></g>))}
    <text x={100} y={52} textAnchor="middle" fontFamily={DATA} fontSize={8.5} fill="#41B7C9">N1</text><text x={100} y={122} textAnchor="middle" fontFamily={DATA} fontSize={8.5} fill="#41B7C9">EGT</text><path d="M20 160H180" stroke="#2A3A55" strokeWidth={0.8} /><text x={100} y={180} textAnchor="middle" fontFamily={DATA} fontSize={9} fill="#58D68D">FUEL  KG</text>
  </g>
);
/** trang ACARS trên CDU: từng dòng tin hiện theo mốc. Nguyên văn tin điều phối gửi buồng lái, theo hồ sơ điều trần Thượng viện của SWAPA (báo chí 9/2/2023) */
export const ACARS_LINES = ['SCHED IS ASKING TO CONFIRM', 'WHO IS OPERATING THIS FLIGHT', 'PLS SEND EMP NUMBERS', 'TO CONFIRM', "IT'S A MESS DOWN HERE"] as const;
export const Acars: React.FC<{f: number; on: number[]; hot?: number; lines?: readonly string[]; size?: number}> = ({f, on, hot = -1, lines = ACARS_LINES, size = 13.2}) => (
  <g>
    <rect width={260} height={194} fill="#07100F" />
    <text x={130} y={19} textAnchor="middle" fontFamily={DATA} fontSize={12} fontWeight={700} fill="#E9EEF5" letterSpacing={0.6}>ACARS  UPLINK</text>
    <path d="M10 28H250" stroke="#2F5A4C" strokeWidth={1} />
    {lines.map((l, i) => { const n = Math.floor(clamp((f - on[i]) * 1.5, 0, l.length)), h = i === hot; return n > 0 && <g key={i}>{h && <rect x={6} y={33.5 + i * 25.4} width={248} height={23} fill={C4.box} opacity={f2(clamp((f - on[i]) / 8))} />}<text x={12} y={50 + i * 25.4} fontFamily={DATA} fontSize={size} fontWeight={700} fill={h ? '#120803' : '#6BE39B'}>{l.slice(0, n)}{n < l.length ? '█' : ''}</text></g>; })}
    <path d="M10 166H250" stroke="#2F5A4C" strokeWidth={1} />
    <text x={12} y={183} fontFamily={DATA} fontSize={10.5} fill="#E9EEF5">{'<RETURN'}</text><text x={248} y={183} textAnchor="end" fontFamily={DATA} fontSize={10.5} fill="#E9EEF5">{'PRINT>'}</text>
  </g>
);
/** chữ trên phím CDU (bố cục rút gọn) */
const KEYS = ['INIT|REF', 'RTE', 'CLB', 'CRZ', 'DES', 'DIR', 'FIX', 'MENU', 'LEGS', 'DEP|ARR', 'HOLD', 'PROG', 'N1', 'EXEC', '1', '2', '3', 'A', 'B', 'C', 'D', '4', '5', '6', 'E', 'F', 'G', 'H', '7', '8', '9', 'I', 'J', 'K', 'L', '.', '0', '+/-', 'M', 'N', 'O', 'P', 'PREV', 'NEXT', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y'];
const Keys: React.FC = () => <g><rect width={210} height={197} fill="#1B1D21" />{KEYS.map((k, i) => { const x = (i % 7) * 30 + 15, y = Math.floor(i / 7) * 24.6 + 12.3, L = k.split('|'); return <g key={i}>{i === 13 && <rect x={x - 9} y={y + 4} width={18} height={2} fill="#F2A93B" />}{L.map((t, j) => <text key={j} x={x} y={y + (L.length > 1 ? -0.4 + j * 6.6 : t.length > 2 ? 2.4 : 4.2) - (i === 13 ? 2 : 0)} textAnchor="middle" fontFamily={DISP} fontWeight={600} fontSize={L.length > 1 ? 7 : t.length > 2 ? 7.6 : 13} fill="#E9DFC8">{t}</text>)}</g>; })}</g>;
const LBL = '#D9B98A';
/** lớp dán cho mọi màn hình của buồng lái */
export const ckpOver = (c: HCam, f: number, acars: React.ReactNode, extra: Record<string, React.ReactNode> = {}): Record<string, React.ReactNode> => ({
  ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`du${i}`, <OnFace key={i} c={c} F={DU(i)} w={200} h={200} nx={2} ny={2}>{i === 2 ? <Eicas /> : i === 0 || i === 4 ? <Pfd f={f} /> : <Nd f={f} />}</OnFace>])),
  cduL: <OnFace c={c} F={CDU_SCREEN(-1)} w={260} h={194} nx={2} ny={2}><rect width={260} height={194} fill="#07100F" /><text x={130} y={19} textAnchor="middle" fontFamily={DATA} fontSize={12} fontWeight={700} fill="#E9EEF5">POS INIT</text>{[0, 1, 2, 3].map((i) => <g key={i}><text x={12} y={52 + i * 30} fontFamily={DATA} fontSize={11} fill="#6BE39B">{['REF AIRPORT', 'GATE', 'SET IRS POS', 'GMT'][i]}</text><text x={248} y={52 + i * 30} textAnchor="end" fontFamily={DATA} fontSize={11} fill="#E9EEF5">{'-----'}</text></g>)}</OnFace>,
  cduR: <OnFace c={c} F={CDU_SCREEN(1)} w={260} h={194} nx={3} ny={3}>{acars}</OnFace>,
  keyL: <OnFace c={c} F={CDU_KEYS(-1)} w={210} h={197} nx={2} ny={2}><Keys /></OnFace>, keyR: <OnFace c={c} F={CDU_KEYS(1)} w={210} h={197} nx={2} ny={2}><Keys /></OnFace>,
  ...Object.fromEntries(['VHF 1', 'VHF 2', 'ADF', 'XPDR'].map((t, i) => [`rad${i}`, <OnFace key={t} c={c} F={RADF(i)} w={66} h={21}><text x={33} y={16} textAnchor="middle" fontFamily={DATA} fontSize={15} fontWeight={700} fill="#FFB04A">{t}</text></OnFace>])),
  ...Object.fromEntries(['CRS', 'IAS', 'HDG', 'ALT', 'V/S'].map((t, i) => [`mcp${i}`, <OnFace key={t} c={c} F={MCPF(i)} w={60} h={20}><text x={30} y={15.6} textAnchor="middle" fontFamily={DATA} fontSize={15.5} fontWeight={700} fill="#FFE2B0">{t}</text></OnFace>])),
  subL: <OnFace c={c} F={SUB(-1)} w={148} h={168}>{([[39, 84, 'AIRSPEED'], [114, 84, 'ALTITUDE'], [39, 164, 'ATTITUDE']] as [number, number, string][]).map(([x, y, t]) => <text key={t} x={x} y={y} textAnchor="middle" fontFamily={DISP} fontWeight={600} fontSize={7} letterSpacing={0.4} fill={LBL}>{t}</text>)}</OnFace>,
  subR: <OnFace c={c} F={SUB(1)} w={148} h={168}><g fontFamily={DISP} fontWeight={600} letterSpacing={0.4} fill={LBL}><text x={26} y={14} fontSize={8}>LANDING GEAR</text><text x={14} y={48} fontSize={7}>UP</text><text x={14} y={74} fontSize={7}>OFF</text><text x={14} y={118} fontSize={7}>DN</text><text x={84} y={112} fontSize={7}>FLAPS</text><text x={84} y={146} fontSize={7}>AUTO BRAKE</text><path d="M10 128H138" stroke={LBL} strokeWidth={0.7} opacity={0.6} /></g></OnFace>,
  ...extra,
});
/** tuyết bay ngoài kính (nằm trên phông `sky` nên khung kính, người đều che được) */
export const WindSnow: React.FC<{f: number; n?: number; k?: number}> = ({f, n = 90, k = 0.7}) => <g stroke="#DDE8F6" strokeLinecap="round">{Array.from({length: n}, (_, i) => { const s = 0.5 + rnd(i * 3.7), x = ((rnd(i * 1.3) * 1100 + f * (5 + 6 * s)) % 1100) - 70, y = ((rnd(i * 5.9) * 420 + f * (2.4 + 3 * s) + 8 * Math.sin(f * 0.06 + i)) % 420) - 10; return <path key={i} d={`M${f1(x)} ${f1(y)}l${f1(3.4 * s)} ${f1(1.7 * s)}`} strokeWidth={f2(0.7 + s * 0.9)} opacity={f2(k * (0.25 + 0.5 * rnd(i * 8.1)))} />; })}</g>;
export {lerp, sstep, yawFr, type Hit};
