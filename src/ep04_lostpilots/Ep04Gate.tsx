/** TẬP #4 · PHÒNG CHỜ NHÀ GA: vách kính nan nhôm nhìn ra sân đỗ, quầy cổng, màn hình cổng, cửa ra ống lồng, dãy ghế, sàn đá mài phản chiếu nhẹ.
 *  Ba thời tiết: `storm` (Denver), `day` (Tampa), `dusk` (Orange County chiều Giáng sinh). Kính ở z = 6, người đứng quanh gốc. */
import React from 'react';
import {ID, add3, clamp, mul3, nrm3, turn, type HCam, type L3D, type V3} from '../core/CoreEng';
import {emitMat, fbm, mixc, mulc, n3, plainMat, setc, sstep, type Mat, type Scn} from '../core/CoreRay';
import {joinery, plaster, satin, seen} from '../core/CineKit';
import {C4, DATA, DISP, M, OnFace, Stage, face, faceQuad, glowMat, seam, skew, yawFr, type StageP} from './Ep04Assets';
import {Blizzard, gse, jetBridge} from './Ep04Field';
import {FOGC, apron, jet, type Air} from './Ep04Jet';

export const GATE = {zw: 6, h: 4.4, x0: -9, x1: 9, z0: -8, desk: [3.1, 0, 3.1] as V3, door: [5.6, 0, 5.94] as V3};
/** màn hình cổng treo trên quầy: tâm, quay về phòng chờ */
export const SIGN = face('sign', [3.1, 2.62, 3.72], [1, 0, 0], [0, -1, 0], [0, 0, -1], 1.9, 0.66);
/** bảng thông tin chuyến bay treo trần bên trái */
export const FIDS = face('fids', [-3.6, 2.75, 3.4], [1, 0, 0], [0, -1, 0], [0, 0, -1], 2.6, 1.1);
const VINYL = plainMat('#2A3038', 0.08, 10, {n: 0.16, fr: 20, bump: 0.08, grit: 0.05}), STEEL = satin('#8B9199', 0.3);
const beam = (n: number, x0: number, z: number, yaw: number): [V3, ReturnType<typeof yawFr>, number][] => Array.from({length: n}, (_, i) => { const F = yawFr(yaw); return [add3([x0, 0, z], F.l, i * 0.62), F, i]; });
/** dãy ghế chờ: đệm + lưng cong bọc giả da, tay vịn thép, thanh dầm, chân chữ T. yaw = hướng người ngồi nhìn */
export const seatRow = (S: Scn, p: V3, yaw: number, n: number) => {
  const F = yawFr(yaw), mid = add3(p, F.l, (n - 1) * 0.31); if (!seen(S, [mid[0], 0.6, mid[2]], n * 0.33 + 0.3)) return;
  const q = (x: number, y: number, z: number): V3 => add3(add3(add3(p, F.l, x), F.u, y), F.f, z), B = turn(F, 0, -14, 0);
  S.grp(STEEL, {o: p, F}); S.box(q((n - 1) * 0.31, 0.33, -0.02), [n * 0.31, 0.025, 0.035], 0.008, F); for (const x of [0.1, (n - 1) * 0.62 - 0.1]) S.cap(q(x, 0.03, -0.02), q(x, 0.32, -0.02), 0.024).box(q(x, 0.016, -0.02), [0.03, 0.014, 0.28], 0.01, F);
  for (const [c, , i] of beam(n, 0, 0, 0)) { void c; const x = i * 0.62; S.grp(VINYL, {o: q(x, 0.42, 0), F}); S.box(q(x, 0.42, 0.02), [0.255, 0.04, 0.25], 0.035, F, {k: 0.02}).box(q(x, 0.7, -0.25), [0.25, 0.27, 0.034], 0.032, B, {k: 0.05}); }
  S.grp(STEEL, {o: p, F}); for (let i = 0; i <= n; i++) S.chain([q(i * 0.62 - 0.31, 0.36, -0.12), q(i * 0.62 - 0.31, 0.62, -0.1), q(i * 0.62 - 0.31, 0.63, 0.2), q(i * 0.62 - 0.31, 0.38, 0.22)], [0.012]);
};
/** quầy cổng: thân gỗ sẫm, mặt đá, màn hình, máy quét thẻ, điện thoại bàn, xấp giấy */
export const DESK_Y = 1.08;
const podium = (S: Scn) => {
  const [x, , z] = GATE.desk; if (!seen(S, [x, 1, z], 1.4)) return;
  S.grp(joinery('#4A3728', 0, {seed: 4}), {o: GATE.desk}); S.box([x, 0.5, z - 0.12], [0.92, 0.5, 0.05], 0.008).box([x - 0.9, 0.5, z + 0.14], [0.03, 0.5, 0.3], 0.008).box([x + 0.9, 0.5, z + 0.14], [0.03, 0.5, 0.3], 0.008);
  S.grp((h) => { setc(h, [92, 96, 102], 0.86 + 0.3 * n3(h.x * 60, h.y * 60, h.z * 60)); h.gl = 0.14; h.gp = 16; h.gk = 0.03; }, {o: GATE.desk}); S.box([x, DESK_Y - 0.02, z + 0.05], [0.98, 0.02, 0.28], 0.008);
  S.grp(emitMat(C4.cool, 0.5), {cast: false}); S.box([x, 0.86, z - 0.172], [0.88, 0.006, 0.003], 0.002);
  S.grp(M.black, {o: GATE.desk}); S.box([x + 0.42, DESK_Y + 0.21, z + 0.08], [0.24, 0.15, 0.012], 0.006, turn(ID, 0, 8, 0)).cap([x + 0.42, DESK_Y, z + 0.1], [x + 0.42, DESK_Y + 0.12, z + 0.1], 0.016).box([x + 0.42, DESK_Y + 0.006, z + 0.1], [0.1, 0.006, 0.07], 0.004);
  // điện thoại bàn: thân nghiêng, phím, tay nghe nằm trên giá
  S.box([x - 0.52, DESK_Y + 0.03, z + 0.08], [0.085, 0.022, 0.1], 0.012, turn(ID, 0, 12, 0)); S.chain([[x - 0.575, DESK_Y + 0.075, z - 0.0], [x - 0.575, DESK_Y + 0.082, z + 0.08], [x - 0.575, DESK_Y + 0.078, z + 0.16]], [0.021, 0.013, 0.021], {k: 0.01});
};
/** cửa ra ống lồng: khung nhôm, cánh thép có ô kính, tay nắm */
const door = (S: Scn) => {
  const [x, , z] = GATE.door; if (!seen(S, [x, 1.2, z], 1.4)) return;
  S.grp(plainMat('#6C737C', 0.12, 12, {n: 0.1, fr: 6, grit: 0.05}), {o: GATE.door}); S.box([x, 1.1, z - 0.02], [0.52, 1.1, 0.03], 0.01).box([x, 1.55, z - 0.02], [0.17, 0.3, 0.06], 0.01, ID, {cut: true}); S.grp(STEEL); for (const s of [-1, 1]) S.box([x + s * 0.58, 1.16, z - 0.03], [0.05, 1.16, 0.06], 0.008); S.box([x, 2.265, z - 0.03], [0.63, 0.08, 0.06], 0.008).cap([x - 0.4, 1.0, z - 0.09], [x - 0.4, 1.22, z - 0.09], 0.012); S.grp(plainMat('#121821', 0.4, 40), {cast: false}); S.box([x, 1.55, z - 0.02], [0.175, 0.305, 0.006], 0.003);
};
/** dãy ghế: [điểm ghế đầu tiên, hướng người ngồi nhìn (độ, 0 = ra kính, 180 = vào phòng), số ghế] */
export type Rows = [V3, number, number][];
const ROWS: Rows = [[[-6.4, 0, 1.2], 0, 5], [[-6.4, 0, 3.9], 0, 5], [[-1.6, 0, 4.4], 0, 4]];
/** phòng: sàn, trần, vách kính + nan, tường cuối có biển hiệu. bay = dựng cảnh ngoài kính */
export const lounge = (S: Scn, c: HCam, air: Air, o: {/** 'gone' = máy bay đã lùi khỏi cổng, ống lồng còn đó */ jet?: boolean | 'gone'; sign?: V3; rows?: Rows; lampK?: number; fids?: boolean} = {}) => {
  const {zw, h: H, x0, x1, z0} = GATE, day = air === 'day', w = x1 - x0;
  // ngoài kính: sàn nhà ga cao hơn sân đỗ 4.2 m
  const G = -4.2, oS = S as Scn; oS.quad([-400, G, zw + 0.6], [800, 0, 0], [0, 0, 800], [0, 1, 0], (h) => { const sn = air === 'storm' ? 1 : 0, m = fbm(h.x * 0.35, 1, h.z * 0.35); setc(h, day ? [156, 154, 148] : [92, 94, 100], 0.86 + 0.26 * (m - 0.5)); if (Math.min(((h.x / 7.6) % 1 + 1) % 1, ((h.z / 7.6) % 1 + 1) % 1) < 0.008) mulc(h, 0.74); if (sn) mixc(h, [176, 188, 206], 0.4 + 0.5 * sstep(0.3, 0.6, fbm(h.x * 0.16, 1, h.z * 0.4))); else if (Math.abs(h.x + 1.5) < 0.12) setc(h, [206, 168, 62]); h.gk = 0.06; h.gl = air === 'dusk' ? 0.12 : 0.03; }, {ao: false});
  apronSky(S, c, air);
  if (o.jet !== false) {
    const alb = day ? 0.62 : 0.84, sn = air === 'storm' ? 1 : 0;
    if (o.jet !== 'gone') jet(S, {p: [-3.9, G, 29.6], yaw: 166, win: day ? 0.12 : 0.9, snow: sn * 0.9, alb, lod: air === 'storm' ? 1 : 2});
    if (seen(S, [4.6, 0.2, 12.2], 7.8)) jetBridge(S, {wall: [5.9, 1.05, 6.4], a: [7.5, 1.05, 9.9], door: [1.37, G + 3.66, 16.33], n: [0.97, 0, 0.242], snow: sn, lit: day ? 0.08 : 0.6, gy: G, alb, lod: air === 'storm' ? 1 : 2});
    if (seen(S, [-10, G + 1.0, 17], 4.2)) gse(S, [-10, G, 17], 70, {kind: 'tug', snow: sn, lamp: 0.4, head: day ? 0 : 1, col: '#8E6D2F', lod: 1});
  }
  // sàn đá mài: hạt đá, rãnh đồng, phản chiếu mờ cửa kính
  S.quad([x0, 0, z0], [w, 0, 0], [0, 0, zw - z0], [0, 1, 0], (h) => { const k = n3(h.x * 38, 1, h.z * 38), g = Math.min(((h.x / 1.5) % 1 + 1) % 1, ((h.z / 1.5) % 1 + 1) % 1) * 1.5; setc(h, [96, 98, 102], 0.9 + 0.15 * k * k + 0.1 * (fbm(h.x * 0.8, 3, h.z * 0.8) - 0.5)); seam(h, Math.min(g, 1.5 - g), 0.008, 0.32); h.rf = air === 'storm' ? 0 : 0.1 * clamp((0.68 + h.dy) / 0.3); h.gl = air === 'storm' ? 0.1 : 0.08; h.gp = 14; h.gk = 0.03; }, {id: 'gfloor'});
  // trần: ô thả, rãnh đèn dài
  S.quad([x0, H, z0], [0, 0, zw - z0], [w, 0, 0], [0, -1, 0], (h) => { plaster('#5E646C')(h); const u = ((h.x / 1.2) % 1 + 1) % 1, v = ((h.z / 1.2) % 1 + 1) % 1; seam(h, Math.min(u, 1 - u) * 1.2, 0.016, 0.5); seam(h, Math.min(v, 1 - v) * 1.2, 0.016, 0.5, skew(h)); const s = ((h.x + 1.2) / 3.6 % 1 + 1) % 1; if (Math.abs(s - 0.5) < 0.05) h.dt = 1; if (Math.abs(s - 0.5) < 0.022) { setc(h, day ? [226, 230, 234] : [255, 236, 206]); h.em = (o.lampK ?? 0.8) * (day ? 0.6 : 1); } }, {ao: false});
  // nan kính đứng, dầm ngang, bệ thấp, viền đầu
  S.grp(plainMat('#4C535C', 0.14, 14, {n: 0.08, fr: 4, grit: 0.05}), {o: [0, 0, zw]}); for (let x = x0; x <= x1 + 0.01; x += 2.25) S.box([x, H / 2, zw + 0.05], [0.045, H / 2, 0.11], 0.012); S.box([0, 0.16, zw + 0.02], [w / 2, 0.16, 0.14], 0.02).box([0, H - 0.12, zw + 0.02], [w / 2, 0.12, 0.14], 0.02).box([0, 2.62, zw + 0.05], [w / 2, 0.038, 0.07], 0.008);
  S.quad([x0, 0.3, zw + 0.05], [w, 0, 0], [0, H - 0.5, 0], [0, 0, -1], (h) => { const e = Math.pow(1 - Math.abs(h.nx * h.dx + h.ny * h.dy + h.nz * h.dz), 3); setc(h, day ? [150, 176, 196] : [62, 74, 96]); h.tr = 0.93 - 0.35 * e; h.gl = 0.25; h.gp = 60; }, {ao: false, two: true}); S.glassy = true;
  // tường bên có cột ốp + tường sau
  const wall: Mat = (h) => { plaster('#6B6F75')(h); if (h.y < 1.1) setc(h, [96, 74, 54], 0.86 + 0.24 * n3(h.z * 1.6 + h.x * 1.6, h.y * 70, 2)); seam(h, Math.min(Math.abs((((h.z + h.x) / 1.8) % 1 + 1) % 1 - 0.5) * 1.8, Math.abs(h.y - 1.1)), 0.016, 0.42); if (h.y < 0.14) setc(h, [42, 46, 52]); };
  if (c.X > x0) S.quad([x0, 0, z0], [0, 0, zw - z0], [0, H, 0], [1, 0, 0], wall); if (c.X < x1) S.quad([x1, 0, z0], [0, 0, zw - z0], [0, H, 0], [-1, 0, 0], wall); if (c.Z > z0) S.quad([x0, 0, z0], [w, 0, 0], [0, H, 0], [0, 0, 1], wall);
  podium(S); door(S); if (c.Z > z0 && seen(S, [0, 1.5, -5.2], 3.8)) concourse(S, o.lampK ?? 0.8);
  // màn hình cổng + bảng chuyến bay: khung, thanh treo, mặt phát sáng
  for (const [F, w2, h2] of [[SIGN, 0.95, 0.33], ...(o.fids === false ? [] : [[FIDS, 1.3, 0.55]])] as [typeof SIGN, number, number][]) { const m = add3(add3(F.O, F.U, 0.5), F.V, 0.5); if (!seen(S, m, w2 + 0.3)) continue; S.grp(M.black, {o: m}); S.box(add3(m, [0, 0, 1], 0.045), [w2 + 0.03, h2 + 0.03, 0.04], 0.01); S.grp(STEEL); for (const s of [-1, 1]) S.cap(add3(m, [s * w2 * 0.7, h2, 0.045]), [m[0] + s * w2 * 0.7, H, m[2] + 0.045], 0.012); faceQuad(S, F, glowMat([10, 16, 28])); }
  for (const [p, y, n] of o.rows ?? ROWS) seatRow(S, p, y, n);
};
/** biển chỉ đường treo, quay mặt về phía cổng (+z) */
export const WAY = face('way', [-0.6, 3.25, -3.648], [-1, 0, 0], [0, -1, 0], [0, 0, 1], 2.96, 0.36);
const WaySign: React.FC<{c: HCam}> = ({c}) => <OnFace c={c} F={WAY} w={592} h={72} nx={3} ny={1}><path d="M22 36L46 16V28H74V44H46V56Z" fill="#161A22" /><text x={96} y={52} fontFamily={DISP} fontSize={46} fontWeight={700} letterSpacing={2} fill="#161A22">ALL GATES</text><text x={570} y={52} textAnchor="end" fontFamily={DISP} fontSize={46} fontWeight={700} letterSpacing={2} fill="#161A22">BAGGAGE</text></OnFace>;
/** phía trong hành lang: cột tròn ốp thép, quầy hàng đóng cửa cuốn còn sáng đèn, dải gỗ ốp, biển chỉ đường, ghế và hành lý kẹt lại */
const LUG = ['#5A2E2A', '#2C4257', '#3C3F45', '#6A5836', '#33493F'];
const suitcase = (S: Scn, p: V3, i: number) => { if (!seen(S, add3(p, [0, 0.35, 0]), 0.4)) return; const F = yawFr(i * 47), q = (x: number, y: number, z: number): V3 => add3(add3(add3(p, F.l, x), F.u, y), F.f, z), h = 0.26 + 0.05 * (i % 3); S.grp((t) => { plainMat(LUG[i % 5], 0.08, 12, {n: 0.14, fr: 20, grit: 0.05})(t); if (Math.abs(((t.lx * 22) % 1 + 1) % 1 - 0.5) < 0.12) mulc(t, 0.78); }, {o: p, F}); S.box(q(0, h + 0.05, 0), [0.19, h, 0.115], 0.04, F); S.grp(STEEL); for (const s of [-1, 1]) S.cap(q(s * 0.07, h * 2, -0.08), q(s * 0.07, h * 2 + 0.24, -0.08), 0.006); S.grp(M.black); S.cap(q(-0.08, h * 2 + 0.24, -0.08), q(0.08, h * 2 + 0.24, -0.08), 0.012); for (const s of [-1, 1]) for (const z of [-0.08, 0.08]) S.ell(q(s * 0.15, 0.025, z), 0.025); };
const concourse = (S: Scn, k: number) => {
  const z = GATE.z0;
  S.grp(joinery('#5A4330', 0, {seed: 15}), {o: [0, 0, z]}); S.box([0, 3.1, z + 0.06], [9, 0.16, 0.06], 0.02).box([0, 0.5, z + 0.05], [9, 0.5, 0.04], 0.01);
  // hai gian hàng: hốc tường, cửa cuốn thép, đèn hắt ấm, bảng tên mờ
  for (const [x, w2, col] of [[-5.2, 1.9, [255, 206, 140]], [0.4, 2.1, [208, 224, 246]], [5.9, 1.8, [255, 196, 128]]] as [number, number, V3][]) {
    S.quad([x - w2, 0.0, z + 0.115], [w2 * 2, 0, 0], [0, 2.86, 0], [0, 0, 1], (h) => { const y = h.y, sl = ((y * 9) % 1 + 1) % 1, top = y > 2.36; if (top) { setc(h, col, 0.9); h.em = 0.62 * k; } else { setc(h, [92, 98, 108], 0.78 + 0.34 * Math.abs(sl - 0.5) * 2); mixc(h, col, 0.42 * sstep(0.7, 2.36, y)); h.gl = 0.16; h.gp = 14; } h.gk = 0.03; });
    S.grp(plainMat('#3A414B', 0.12, 12, {n: 0.1, fr: 5, grit: 0.05}), {o: [x, 0, z]}); for (const s of [-1, 1]) S.box([x + s * (w2 + 0.07), 1.45, z + 0.12], [0.08, 1.45, 0.12], 0.012); S.box([x, 2.94, z + 0.12], [w2 + 0.15, 0.08, 0.13], 0.012);
  }
  // cột + biển chỉ đường
  for (const x of [-4.4, 3.4]) { if (!seen(S, [x, 2, -4.6], 2.3)) continue; S.grp(plainMat('#7C838C', 0.16, 14, {n: 0.1, fr: 3, grit: 0.05}), {o: [x, 0, -4.6]}); S.cyl([x, 0, -4.6], GATE.h, 0.29, 0.29, ID, 0.01); S.grp(M.black); S.cyl([x, 0, -4.6], 0.14, 0.31, 0.31, ID, 0.01).cyl([x, 2.5, -4.6], 0.02, 0.294, 0.294, ID, 0.002); }
  S.grp(M.black, {o: [-0.6, 3.25, -3.7]}); S.box([-0.6, 3.25, -3.7], [1.5, 0.2, 0.05], 0.012); S.grp(STEEL); for (const s of [-1, 1]) S.cap([-0.6 + s * 1.1, 3.45, -3.7], [-0.6 + s * 1.1, GATE.h, -3.7], 0.01);
  faceQuad(S, WAY, (h) => { setc(h, [226, 172, 60]); h.em = 0.7 * k; });
  seatRow(S, [-3.2, 0, -2.6], 0, 4); seatRow(S, [1.6, 0, -3.0], 0, 4); seatRow(S, [-3.2, 0, -3.5], 180, 4);
  [[-1.0, -2.2], [-0.62, -2.6], [3.0, -2.2], [3.5, -2.5], [-4.2, -2.1], [0.9, -2.4]].forEach(([x, zz], i) => suitcase(S, [x, 0, zz], i));
};
const apronSky = (S: Scn, c: HCam, air: Air) => { const n = S.q.length; apron(S, c, air); S.q.splice(n + 1, 1); };
/** bộ đèn theo thời tiết: nắng / hoàng hôn / đèn cao áp lùa qua kính là key có bóng đổ dài, đèn trần là fill */
export const gateLights = (air: Air, k = 1): L3D[] => air === 'day'
  ? [{p: [-9, 9.5, 13], c: [2.1 * k, 1.8 * k, 1.35 * k], r: 13}, {p: [2, 4.0, -4], c: [0.5 * k, 0.52 * k, 0.56 * k], r: 5}, {p: [4.5, 3.2, 5], c: [0.5 * k, 0.62 * k, 0.8 * k], r: 4}, {p: [-30, 60, -20], c: [0.9, 0.85, 0.75], r: 160}]
  : air === 'dusk'
    ? [{p: [-8.5, 4.6, 11.5], c: [2.5 * k, 1.45 * k, 0.8 * k], r: 8.5}, {p: [3.2, 3.9, -2.4], c: [0.72 * k, 0.74 * k, 0.86 * k], r: 4.2}, {p: [-1.5, 3.9, 0.5], c: [0.34 * k, 0.32 * k, 0.34 * k], r: 4.5}, {p: [-40, 14, 40], c: [1.2, 0.72, 0.46], r: 90}]
    : [{p: [-2.8, 4.0, -2.2], c: [1.5 * k, 1.3 * k, 1.02 * k], r: 4.6}, {p: [5.5, 4.4, 10], c: [0.8 * k, 1.0 * k, 1.42 * k], r: 7}, {p: [2, 3.9, 1.2], c: [0.3 * k, 0.29 * k, 0.28 * k], r: 4}, {p: [-16, 9, 22], c: [1.5, 1.45, 1.35], r: 14}];
export const GateStage: React.FC<Omit<StageP, 'L'> & {air: Air; L?: L3D[]; jetOn?: boolean | 'gone'; rows?: Rows; fids?: boolean}> = ({air, L, jetOn = true, rows, fids, build, over, children, f, c, ...r}) => (
  <Stage f={f} c={c} fd={air === 'storm' ? 70 : 260} fmax={0.9} fog={FOGC[air]} amb={air === 'day' ? [0.2, 0.215, 0.24] : air === 'dusk' ? [0.115, 0.112, 0.14] : [0.105, 0.112, 0.135]} sky={air === 'day' ? [0.1, 0.11, 0.13] : [0.05, 0.05, 0.066]} L={L ?? gateLights(air)} over={{way: <WaySign c={c} />, ...(air === 'storm' ? {sky: <Blizzard c={c} f={f} n={170} k={0.8} box={[[-16, -4, 9], [16, 9, 30]]} />} : {}), ...over}} {...r} build={(S) => { lounge(S, c, air, {jet: jetOn, rows, fids}); build(S); }}>{children}</Stage>
);

/* ═════════════ NỘI DUNG MÀN HÌNH ═════════════ */
/** màn hình cổng: điểm đến, giờ, tình trạng. Cột giờ ghi trung tính "TIME" */
export const SignBoard: React.FC<{c: HCam; dest: string; time: string; status: string; col?: string; flip?: number}> = ({c, dest, time, status, col = C4.amber, flip = 0}) => (
  <OnFace c={c} F={SIGN} w={380} h={132} nx={3} ny={2}>
    <rect width={380} height={132} fill="#0A1220" /><rect width={380} height={26} fill="#1A2942" />
    {[['TO', 16], ['TIME', 180], ['STATUS', 292]].map(([t, x]) => <text key={t} x={x} y={18} fontFamily={DISP} fontSize={13} fontWeight={600} letterSpacing={1.8} fill={C4.cool}>{t}</text>)}
    <text x={16} y={80} fontFamily={DISP} fontSize={36} fontWeight={700} letterSpacing={0.4} fill={C4.ink}>{dest}</text>
    <g transform={`translate(180 80) scale(1 ${Math.max(0.05, Math.abs(1 - 2 * flip)).toFixed(3)})`}><text fontFamily={DISP} fontSize={33} fontWeight={700} fill={col}>{time}</text></g>
    <rect x={290} y={53} width={78} height={33} fill={col} /><text x={329} y={76} textAnchor="middle" fontFamily={DISP} fontSize={18} fontWeight={700} letterSpacing={0.6} fill="#0A1220">{status}</text>
    <path d="M16 104H364" stroke="#24344F" strokeWidth={1} /><text x={16} y={121} fontFamily={DATA} fontSize={9.5} fill={C4.dim}>GATE INFORMATION</text>
  </OnFace>
);
/** bảng chuyến bay: hàng [điểm đến, giờ, tình trạng]; dòng nóng đổi cam */
export const FidsBoard: React.FC<{c: HCam; rows: [string, string, string][]; title?: string}> = ({c, rows, title = 'DEPARTURES'}) => (
  <OnFace c={c} F={FIDS} w={520} h={220} nx={4} ny={2}>
    <rect width={520} height={220} fill="#0A1220" /><rect width={520} height={32} fill="#1A2942" /><text x={14} y={22} fontFamily={DISP} fontSize={18} fontWeight={700} letterSpacing={2} fill={C4.ink}>{title}</text>
    {rows.map(([d, t, s], i) => { const bad = s === 'CANCELED'; return <g key={i} transform={`translate(0 ${40 + i * 29})`}><rect width={520} height={27} fill={i % 2 ? '#0E1829' : '#0A1220'} /><text x={14} y={20} fontFamily={DISP} fontSize={19} fontWeight={600} letterSpacing={0.8} fill={C4.ink}>{d}</text><text x={270} y={20} fontFamily={DATA} fontSize={15} fill={C4.ink}>{t}</text><text x={506} y={20} textAnchor="end" fontFamily={DISP} fontSize={19} fontWeight={700} letterSpacing={1} fill={bad ? C4.box : C4.green}>{s}</text></g>; })}
  </OnFace>
);
/** vali kéo phi hành đoàn: thân vải, khoá kéo, cần kéo hai ống, bánh. Trả tâm tay kéo và trục ngang để tay nắm đúng */
export const rollaboard = (S: Scn, p: V3, yaw: number, o: {tilt?: number; h?: number} = {}): {grip: V3; axis: V3} => {
  const F = turn(yawFr(yaw), 0, o.tilt ?? 0, 0), q = (x: number, y: number, z: number): V3 => add3(add3(add3(p, F.l, x), F.u, y), F.f, z), H = o.h ?? 0.98;
  S.grp(plainMat('#1B1E24', 0.04, 9, {n: 0.2, fr: 60, bump: 0.12, grit: 0.07}), {o: p, F}); S.box(q(0, 0.31, 0), [0.18, 0.255, 0.11], 0.035, F).box(q(0, 0.36, 0.115), [0.15, 0.15, 0.022], 0.02, F, {k: 0.01}); S.grp(STEEL); for (const s of [-1, 1]) S.cap(q(s * 0.075, 0.54, -0.09), q(s * 0.075, H, -0.09), 0.0065); S.grp(M.black, {o: p, F}); S.cap(q(-0.085, H, -0.09), q(0.085, H, -0.09), 0.0125); S.grp(M.rubber); for (const s of [-1, 1]) S.cyl(q(s * 0.15 - 0.012, 0.035, -0.08), 0.024, 0.035, 0.035, {l: F.u, u: F.l, f: F.f}, 0.006);
  return {grip: q(0, H, -0.09), axis: F.l};
};
export {nrm3, mul3};
