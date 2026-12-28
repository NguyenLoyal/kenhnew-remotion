/** TẬP #2 · NỘI THẤT: phòng xử Toà Thượng thẩm London (gỗ ốp tối, bục thẩm phán, bục nhân chứng, đèn chùm + đèn rọi điện ảnh)
 *  và bàn giao dịch kim loại ở Geneva (màn hình dữ liệu, xấp vận đơn). Mọi nhân vật là mannequin với ánh nhìn khoá vào vật thao tác. */
import {emitMat, fbm, mixc, mulc, plainMat, setc, sstep, woodMat, type Mat, type Scn} from '../core/CoreRay';
import {ID, add3, hx, mul3, nrm3, sub3, type Fr, type L3D, type V3} from '../core/CoreEng';
import {mannequin, type MannequinO} from '../core/MannequinBody';
import {BLACKM, DARK, LAMP, PAPER, STEEL, alongF, rm, yawFr} from './Ep02Assets';

/* ═════════════ VẬT LIỆU NỘI THẤT ═════════════ */
/** gỗ sồi ốp ô vuông nổi: khung pano sẫm, lõi pano vân gỗ, viền phào bắt sáng */
const panelWood = (col: string, pw = 0.9, ph = 1.1, ax: 0 | 1 | 2 = 1): Mat => {
  const w = woodMat(col, ax, {gl: 0.2, k: 0.9, wear: 0.15});
  return (h) => {
    w(h);
    const u = Math.abs(h.az) > 0.7 ? h.lx : h.lz, v = h.ly;
    const a = ((u % pw) + pw) % pw, b = ((v % ph) + ph) % ph;
    const e = Math.min(a, pw - a, b, ph - b);
    // khung pano sẫm 7 cm, gờ phào sáng ở mép trong; chỉ báo nét mảnh ngay đường gờ để không lấy mẫu dày cả dải
    if (e < 0.07) { mulc(h, 0.72); if (e > 0.05) mulc(h, 1.35); if (e < 0.012 || Math.abs(e - 0.05) < 0.008) h.dt = 1; }
    h.gk = 0.05;
  };
};
export const OAK = rm(panelWood('#5A3B26'));
export const OAK_D = rm(panelWood('#3E2819', 0.7, 0.8));
export const DESKW = rm(woodMat('#6B4A30', 0, {gl: 0.32, k: 0.8, wear: 0.08}));
/** thảm xanh rêu của phòng xử */
export const CARPET = rm(((): Mat => {
  const c = hx('#2E4639');
  return (h) => {
    setc(h, c);
    mulc(h, 0.86 + 0.2 * fbm(h.x * 22, 1, h.z * 22));
    h.gk = 0.22;
    h.gl = 0.02;
  };
})());
/** da ghế xanh lục đậm */
export const LEATHER = rm(plainMat('#1F4A3C', 0.35, 24, {n: 0.15, fr: 30, grit: 0.05}));
/** trần thạch cao ô cờ */
const CEIL = rm(((): Mat => (h) => {
  setc(h, hx('#C9BFAE'));
  const a = ((h.x % 2) + 2) % 2, b = ((h.z % 2) + 2) % 2;
  if (Math.min(a, 2 - a, b, 2 - b) < 0.12) mulc(h, 0.72);
  mixc(h, [120, 100, 80], 0.15 * sstep(0.5, 0.8, fbm(h.x * 0.5, 2, h.z * 0.5)));
  h.gk = 0.04;
})());

/* ═════════════ PHÒNG XỬ ═════════════ */
/** hệ toạ độ phòng xử: x ngang (−7..7), z sâu (0 cửa → 18 bục thẩm phán), y cao (0..7.2) */
export const COURT = {
  judge: [0, 1.0, 15.6] as V3,
  bench: [0, 1.0, 14.9] as V3,
  witness: [-4.6, 0.55, 11.4] as V3,
  counselL: [-2.6, 0, 8.4] as V3,
  counselR: [2.6, 0, 8.4] as V3,
  /** ánh đèn rọi */
  spotW: [-3.6, 6.8, 9.2] as V3,
};
/** đèn: đèn rọi bục nhân chứng (bóng đổ), đèn chùm vàng ấm, viền xanh lạnh từ cửa sổ cao */
export const courtLights = (key: V3 = COURT.spotW, aim: V3 = COURT.witness): L3D[] => [
  {p: key, c: [2.1, 1.7, 1.25], r: 16, d: nrm3(sub3(aim, key)), cut: 0.84},
  {p: [0, 6.2, 10], c: [1.0, 0.72, 0.42], r: 14},
  {p: [6.5, 6, 16], c: [0.35, 0.55, 0.9], r: 14},
];
export const courtroom = (S: Scn, o: {chand?: boolean} = {}) => {
  // sàn, tường, trần
  S.quad([-7.2, 0, -1], [14.4, 0, 0], [0, 0, 20], [0, 1, 0], CARPET);
  S.quad([-7.2, 7.2, -1], [0, 0, 20], [14.4, 0, 0], [0, -1, 0], CEIL);
  S.grp(OAK, {o: [0, 0, 18], F: ID});
  S.box([0, 3.6, 18.1], [7.3, 3.6, 0.1], 0.01);
  S.grp(OAK, {o: [-7.2, 0, 0], F: yawFr(90)});
  S.box([-7.3, 3.6, 8.5], [0.1, 3.6, 9.6], 0.01);
  S.grp(OAK, {o: [7.2, 0, 0], F: yawFr(90)});
  S.box([7.3, 3.6, 8.5], [0.1, 3.6, 9.6], 0.01);
  S.grp(OAK, {o: [0, 0, -1], F: ID});
  S.box([0, 3.6, -1.1], [7.3, 3.6, 0.1], 0.01);
  // phào chân tường + gờ đỉnh pano
  S.grp(OAK_D);
  for (const z of [18, -1]) S.box([0, 4.2, z - Math.sign(z - 8) * 0.05], [7.2, 0.08, 0.06], 0.01);
  for (const x of [-7.2, 7.2]) S.box([x - Math.sign(x) * 0.05, 4.2, 8.5], [0.06, 0.08, 9.5], 0.01);
  // cửa sổ cao hai bên (ánh trời lạnh)
  S.grp(emitMat('#7E9CC8', 0.55), {cast: false});
  for (const z of [4, 9, 14]) for (const x of [-7.17, 7.17]) S.box([x, 5.6, z], [0.02, 1.1, 0.75], 0.02);
  // bục thẩm phán: dais + mặt quầy cao + vách sau có hốc vòm
  S.grp(OAK_D, {o: [0, 0, 15], F: ID});
  S.box([0, 0.5, 16.2], [5.5, 0.5, 1.8], 0.02);
  S.box([0, 1.6, 14.75], [4.6, 0.62, 0.18], 0.02);
  S.box([0, 2.27, 14.65], [4.75, 0.05, 0.34], 0.015);
  S.grp(OAK, {o: [0, 0, 17.9], F: ID});
  S.box([0, 3.4, 17.85], [2.2, 2.4, 0.12], 0.02);
  S.grp(LEATHER);
  S.box([0, 1.9, 17.35], [0.48, 0.9, 0.12], 0.06);
  S.box([0, 1.35, 16.9], [0.45, 0.08, 0.38], 0.04);
  // bục nhân chứng có lan can
  S.grp(OAK_D, {o: COURT.witness, F: ID});
  S.box(add3(COURT.witness, [0, -0.28, 0]), [0.85, 0.27, 0.8], 0.02);
  for (const x of [-0.82, 0.82]) S.box(add3(COURT.witness, [x, 0.55, 0]), [0.05, 0.55, 0.78], 0.01);
  S.box(add3(COURT.witness, [0, 0.55, -0.76]), [0.85, 0.55, 0.05], 0.01);
  S.box(add3(COURT.witness, [0, 1.12, -0.76]), [0.9, 0.04, 0.09], 0.01);
  // bàn luật sư hai dãy + ghế băng da
  for (const zr of [8.4, 6.2]) {
    S.grp(DESKW, {o: [0, 0, zr], F: ID});
    S.box([0, 0.74, zr + 0.45], [5.6, 0.035, 0.38], 0.01);
    S.box([0, 0.4, zr + 0.78], [5.6, 0.36, 0.03], 0.01);
    S.grp(LEATHER);
    S.box([0, 0.45, zr - 0.3], [5.4, 0.06, 0.25], 0.04);
    S.box([0, 0.85, zr - 0.56], [5.4, 0.36, 0.05], 0.04);
  }
  // ghế khán phòng phía sau
  S.grp(OAK_D);
  for (const zr of [3.2, 1.6]) { S.box([0, 0.45, zr], [6, 0.05, 0.3], 0.02); S.box([0, 0.85, zr - 0.3], [6, 0.38, 0.04], 0.02); }
  // xấp hồ sơ trên bàn
  S.grp(PAPER);
  for (let i = 0; i < 9; i++) S.box([-4.2 + i * 1.05, 0.79 + (i % 3) * 0.02, 8.85], [0.16, 0.01 + (i % 3) * 0.02, 0.22], 0.004);
  S.grp(rm(plainMat('#2B3F6B', 0.2, 16, {grit: 0.04})));
  for (let i = 0; i < 5; i++) S.box([-3.6 + i * 1.8, 0.8, 8.7], [0.17, 0.03, 0.23], 0.01);
  // đèn chùm đồng: vòng + bầu sáng
  if (o.chand !== false) for (const [x, z] of [[-3, 5], [3, 5], [0, 11]] as [number, number][]) {
    S.grp(rm(plainMat('#B08A4A', 0.85, 34)));
    S.cap([x, 7.2, z], [x, 5.8, z], 0.015);
    S.tor([x, 5.7, z], 0.55, 0.025);
    S.grp(LAMP, {cast: false, ao: 0});
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; S.ell([x + Math.cos(a) * 0.55, 5.82, z + Math.sin(a) * 0.55], [0.06, 0.09, 0.06]); }
  }
  // đèn bàn thẩm phán
  S.grp(rm(plainMat('#B08A4A', 0.85, 34)));
  S.cap([1.4, 2.3, 14.6], [1.4, 2.7, 14.6], 0.012);
  S.grp(emitMat('#FFD79A', 0.9), {cast: false});
  S.ell([1.4, 2.72, 14.55], [0.12, 0.05, 0.08]);
};

/* ═════════════ NHÂN VẬT ═════════════ */
type Pose = Partial<MannequinO> & {p: V3; deg: number; gaze: V3};
const COURT_RIM = [{col: '#FFC861', d: [-0.6, 0.6, -0.5] as V3, k: 0.6}, {col: '#6E9BFF', d: [0.85, 0.35, 0.3] as V3, k: 0.5}];
/** thẩm phán: áo choàng đen, cổ áo băng trắng, tóc bạc */
export const judge = (S: Scn, f: number, o: Pose) =>
  mannequin(S, {H: 1.78, seed: 11, hair: 'crop', hairCol: '#BFC2C6', clay: '#D9CBBE', acc: 'glasses', fit: {kind: 'suit', top: '#15171C', trim: '#22252C', shirt: '#F2F2EE', tie: '#F2F2EE', pants: '#15171C'}, rim: COURT_RIM, ...o, f});
/** Prateek Gupta: vest xanh than, sơ mi trắng, không cà vạt */
export const gupta = (S: Scn, f: number, o: Pose) =>
  mannequin(S, {H: 1.76, seed: 5, hair: 'sidepart', hairCol: '#1E1A18', clay: '#B98E6E', build: 1.06, fit: {kind: 'suit', top: '#1E2B45', trim: '#27365A', shirt: '#E8EDF4', pants: '#1E2B45'}, rim: COURT_RIM, ...o, f});
/** luật sư: vest đen, cà vạt xám */
export const barrister = (S: Scn, f: number, o: Pose & {fem?: boolean}) =>
  mannequin(S, {H: o.fem ? 1.69 : 1.8, seed: o.fem ? 21 : 17, hair: o.fem ? 'bun' : 'crop', hairCol: o.fem ? '#5A4032' : '#2B2522', clay: o.fem ? '#E0CDBE' : '#D3BFAE', fit: {kind: 'suit', top: '#191C24', trim: '#232733', shirt: '#EEF1F5', tie: '#5B6476', pants: '#191C24'}, rim: COURT_RIM, ...o, f});
/** nhà giao dịch kim loại: sơ mi xanh nhạt, áo gi-lê */
export const trader = (S: Scn, f: number, o: Pose) =>
  mannequin(S, {H: 1.8, seed: 9, hair: 'sidepart', hairCol: '#4B3A2E', clay: '#DCC9B8', fit: {kind: 'shirt', top: '#B9C9DE', shirt: '#B9C9DE', pants: '#2C3444', shoes: '#2A1F1A'}, rim: COURT_RIM, ...o, f});

/* ═════════════ BÀN GIAO DỊCH GENEVA ═════════════ */
/** bàn đứng của sàn giao dịch: mặt bàn cao 1.02 m, dài theo x, mép trước ở z ≈ −0.12; màn hình ở z ≈ 0.55 */
export const DESK = {top: 1.02, mon: [[-0.62, 1.35, 0.5], [0, 1.37, 0.56], [0.62, 1.35, 0.5]] as V3[], paper: [-0.46, 1.026, 0.16] as V3};
/** góc màn hình (O, U phải, V lên) để dán dữ liệu bằng planeMx */
export const monQuad = (i: number): [V3, V3, V3] => {
  const c = DESK.mon[i], yaw = [-24, 0, 24][i], F = yawFr(yaw);
  const O = add3(add3(c, F.l, -0.29), [0, -0.17, 0]);
  return [add3(O, F.f, -0.025), mul3(F.l, 0.58), [0, 0.34, 0]];
};
export const officeLights = (): L3D[] => [
  {p: [-1.6, 2.6, -1.2], c: [1.5, 1.25, 0.95], r: 7},
  {p: [1.6, 1.9, 0.9], c: [0.35, 0.6, 1.1], r: 6},
];
export const tradingDesk = (S: Scn) => {
  // sàn gỗ tối + kính đêm phía sau (đèn thành phố)
  S.quad([-6, 0, -6], [12, 0, 0], [0, 0, 12], [0, 1, 0], rm(woodMat('#3A2B22', 0, {gl: 0.4, k: 0.6, scale: 0.6})));
  S.grp(rm(plainMat('#0E1626', 0.6, 60, {grit: 0.02})));
  S.box([0, 1.6, 3.2], [6, 1.6, 0.04], 0.01);
  S.grp(emitMat('#F7B23B', 0.7), {cast: false});
  for (let i = 0; i < 60; i++) {
    const x = -5.5 + ((i * 37) % 110) / 10, y = 0.4 + ((i * 53) % 22) / 10;
    S.box([x, y, 3.15], [0.03, 0.02, 0.005], 0.003);
  }
  S.grp(DESKW, {o: [0, 0, 0], F: ID});
  S.box([0, DESK.top - 0.02, 0.3], [1.3, 0.022, 0.42], 0.01);
  S.grp(DARK);
  for (const x of [-1.2, 1.2]) S.box([x, DESK.top / 2, 0.3], [0.03, DESK.top / 2 - 0.01, 0.38], 0.01);
  // ba màn hình: viền đen, chân thép; mặt hiển thị là quad có id để dán dữ liệu
  for (let i = 0; i < 3; i++) {
    const c = DESK.mon[i], F = yawFr([-24, 0, 24][i]);
    S.grp(BLACKM, {o: c, F});
    S.box(c, [0.31, 0.19, 0.018], 0.01, F);
    S.grp(STEEL);
    S.cyl(add3(c, F.f, 0.06), 0.0001 + (c[1] - DESK.top - 0.12), 0.018, 0.018, {l: F.l, u: [0, -1, 0], f: F.f}, 0.004);
    S.box([c[0], DESK.top + 0.008, c[2] + 0.05], [0.12, 0.008, 0.09], 0.004, F);
    const [O, U, V] = monQuad(i);
    S.quad(O, U, V, mul3(F.f, -1), emitMat('#0B1220', 0.96), {id: `mon${i}`});
  }
  // bàn phím, chuột, cốc cà phê
  S.grp(rm(plainMat('#1F2430', 0.4, 30, {grit: 0.03})));
  S.box([0, DESK.top + 0.012, 0.08], [0.22, 0.012, 0.07], 0.006);
  S.box([0.34, DESK.top + 0.014, 0.08], [0.03, 0.014, 0.05], 0.012);
  S.grp(rm(plainMat('#E6E8EC', 0.5, 30)));
  S.cyl([0.74, DESK.top, 0.04], 0.1, 0.04, 0.045, ID, 0.008);
};
/** tờ vận đơn nằm trên bàn: mặt phẳng có id `bol` để dán nội dung 2D */
export const BOL = {O: [-0.62, DESK.top + 0.003, 0.36] as V3, U: [0.32, 0, 0.04] as V3, V: [-0.06, 0, -0.42] as V3};
export const paperOnDesk = (S: Scn, id = 'bol') => {
  S.quad(BOL.O, BOL.U, BOL.V, [0, 1, 0], PAPER, {id});
  // xấp giấy bên dưới
  const C = add3(add3(BOL.O, BOL.U, 0.5), BOL.V, 0.5), F: Fr = {l: nrm3(BOL.U), u: [0, 1, 0], f: nrm3(mul3(BOL.V, -1))};
  S.grp(PAPER, {o: C, F});
  S.box(add3(C, [0, -0.0045, 0]), [0.158, 0.0022, 0.207], 0.0008, F);
};
/** con dấu cao su có tay cầm gỗ */
export const stamp = (S: Scn, p: V3) => {
  S.grp(rm(woodMat('#7A5233', 1, {gl: 0.3})));
  S.cyl(add3(p, [0, 0.03, 0]), 0.07, 0.016, 0.022, ID, 0.006);
  S.ell(add3(p, [0, 0.105, 0]), [0.024, 0.02, 0.024]);
  S.grp(rm(plainMat('#2A2A30', 0.2, 20)));
  S.box(add3(p, [0, 0.014, 0]), [0.04, 0.014, 0.028], 0.004);
};
export {alongF};
