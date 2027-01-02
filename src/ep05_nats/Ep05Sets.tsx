/** TẬP #5 · PHÒNG MÁY CHỦ + TỦ RACK FPRSA-R + TỜ KẾ HOẠCH BAY 3D.
 *  Tủ 19" thật: khung thép sơn tĩnh điện, ray đục lỗ, máy chủ 1U–4U có mặt nạ thông gió, khay ổ đĩa, đèn LED trạng thái (tự sáng, ăn bloom),
 *  biển tên + màn hình trạng thái dán vector 1080p qua `over`, khay nạp giấy ở tầm ngực, đèn hiệu trên nóc.
 *  Toạ độ: mét, y lên trên, tủ quay mặt về −z (máy quay đứng phía −z nhìn sang +z). */
import React from 'react';
import {add3, clamp, ez, f1, lerp, mix3, rnd, type HCam, type L3D, type V3} from '../core/CoreEng';
import {bump, emitMat, fadeF, fbm, mulc, n3, plainMat, setc, sstep, thin, type Mat, type Scn} from '../core/CoreRay';
import {seen} from '../core/CineKit';
import {DATA, DISP, MAT5, OnFace, cover, every, face, faceQuad, glowMat, seam, type Face} from './Ep05Assets';

/* ═════════════ KÍCH THƯỚC ═════════════ */
export const RK = {w: 0.6, h: 2.0, d: 1.0, u: 0.04445};
/** trạng thái một tủ: 0 = chạy xanh, 1 = lỗi đỏ; blink = nháy đèn hiệu */
export type RackState = {err: number; label: string; sub?: string; blink?: number; dim?: number};

/* ═════════════ VẬT LIỆU ═════════════ */
/** mặt máy chủ: lưới lỗ thông gió lục giác, khay ổ đĩa, một hàng LED. seed đổi bố cục từng máy */
const unitMat = (W: number, H: number, seed: number, err: number, f: number, dim = 1): Mat => {
  const kind = Math.floor(rnd(seed * 3.1) * 3), ledN = 2 + Math.floor(rnd(seed * 5.3) * 3), red = err > 0.5;
  return (h) => {
    const x = h.u * W, y = h.v * H;
    setc(h, [30, 33, 39], 0.92 + 0.12 * n3(h.x * 70, h.y * 70, h.z * 70));
    // tay cầm hai bên + vít
    const ear = Math.min(x, W - x);
    if (ear < 0.022) { setc(h, [64, 70, 80]); h.gl = 0.2; }
    // vùng thông gió
    if (ear > 0.03 && x < W * (kind === 2 ? 0.42 : 0.62)) {
      const p = 0.0052, gx = every(x + (Math.floor(y / p) % 2) * p * 0.5, p), gy = every(y, p * 0.87), r = Math.hypot(gx, gy);
      const v = 1 - sstep(0.0013, 0.0021, r) * 1;
      mulc(h, 1 - 0.62 * v * fadeF(h, p * 0.5));
    }
    // khay ổ đĩa
    if (kind !== 1 && x > W * 0.64 && x < W * 0.93) { const s = every(x - W * 0.64, W * 0.0725); if (s < 0.0016) { mulc(h, 0.55); thin(h, s); } }
    // LED
    for (let i = 0; i < ledN; i++) {
      const lx = W * 0.955 - i * 0.012, ly = H * 0.5, d = Math.hypot(x - lx, y - ly);
      if (d < 0.0034) {
        const on = i === 0 ? 1 : (rnd(seed * 9 + i + Math.floor(f / (3 + i))) > 0.35 ? 1 : 0.25);
        const c = red && i === 0 ? [255, 60, 46] : i === 1 ? [255, 176, 64] : [88, 214, 141];
        setc(h, c, (0.35 + 0.65 * on) * dim); h.em = 0.9 * on * dim; h.dt = 1;
      }
    }
    h.gk = 0.03; h.gl = 0.08; h.gp = 12;
  };
};
/** mặt tấm che trống (blanking panel): gân dập ngang */
const blankMat: Mat = (h) => { setc(h, [28, 31, 37], 0.95 + 0.1 * n3(h.x * 60, h.y * 60, 3)); const g = every(h.v * 100, 50); if (g < 4) mulc(h, 0.86); h.gk = 0.03; h.gl = 0.05; };
/** ray đục lỗ vuông */
const railMat: Mat = (h) => { setc(h, [92, 98, 108], 0.9 + 0.2 * n3(h.x * 80, h.y * 80, h.z * 80)); const g = every(h.y, 0.0159), r = Math.abs(every(h.x + h.z, 0.03)); if (g < 0.0035 && r < 0.004) { mulc(h, 0.2); h.dt = 1; } h.gl = 0.22; h.gp = 16; h.gk = 0.04; };

/** sàn nâng 600 mm, một số tấm đục lỗ thổi gió lạnh */
export const floorMat = (k = 1): Mat => (h) => {
  const a = Math.floor(h.x / 0.6), b = Math.floor(h.z / 0.6), perf = rnd(a * 7.1 + b * 3.3) > 0.72, gx = every(h.x, 0.6), gz = every(h.z, 0.6);
  setc(h, perf ? [56, 61, 70] : [66, 71, 80], k * (0.9 + 0.16 * fbm(h.x * 3, 1, h.z * 3)));
  if (perf) { const p = 0.025, q = Math.hypot(every(h.x, p), every(h.z, p)); if (q < 0.0065) mulc(h, 1 - 0.55 * fadeF(h, p * 0.5)); }
  seam(h, Math.min(gx, gz), 0.004, 0.55);
  bump(h, 80, 0.05); h.gk = 0.06; h.gl = 0.06; h.gp = 10;
};
const wallMat: Mat = (h) => { setc(h, [46, 52, 62], 0.94 + 0.1 * (fbm(h.x * 0.8, h.y * 0.8, h.z * 0.8) - 0.5)); seam(h, every(h.x + h.z, 1.2), 0.005, 0.4); if (h.y < 0.1) setc(h, [26, 29, 34]); h.gk = 0.05; };
const ceilMat: Mat = (h) => { setc(h, [40, 44, 52]); seam(h, Math.min(every(h.x, 0.6), every(h.z, 0.6)), 0.004, 0.5); h.gk = 0.03; };

/* ═════════════ TỦ RACK ═════════════ */
/** 20 ô máy (U cao) trong tủ 42U, từ dưới lên; 0 = tấm che trống */
const LAYOUT = [4, 0, 2, 2, 0, 1, 1, 1, 0, 2, 0, 1, 1, 0, 4, 0, 2, 1, 0, 1, 1, 0, 2, 1, 0, 1];
export const rackFaces = (id: string, p: V3) => {
  const zf = p[2] - RK.d / 2;
  return {
    lab: face(`${id}lab`, [p[0], p[1] + RK.h - 0.085, zf - 0.0235], [1, 0, 0], [0, -1, 0], [0, 0, -1], RK.w - 0.1, 0.09),
    scr: face(`${id}scr`, [p[0], p[1] + 1.52, zf - 0.03], [1, 0, 0], [0, -1, 0], [0, 0, -1], 0.34, 0.19),
  };
};
/** một tủ: p = tâm đáy. Trả các mặt dán (biển tên, màn trạng thái) */
export const rack = (S: Scn, f: number, id: string, p: V3, st: RackState, o: {hero?: boolean; feeder?: boolean} = {}) => {
  const {w, h: H, d} = RK, zf = p[2] - d / 2, cx = p[0], y0 = p[1], dim = st.dim ?? 1;
  if (!seen(S, add3(p, [0, H / 2, 0]), 1.2)) return rackFaces(id, p);
  // khung thép: hai vách, nóc, đế, cửa sau tối
  S.grp(MAT5.rack, {o: p});
  S.bx([cx - w / 2, y0 + 0.06, zf], [cx - w / 2 + 0.03, y0 + H, zf + d], 0.006).bx([cx + w / 2 - 0.03, y0 + 0.06, zf], [cx + w / 2, y0 + H, zf + d], 0.006);
  S.bx([cx - w / 2, y0 + H - 0.05, zf], [cx + w / 2, y0 + H, zf + d], 0.008).bx([cx - w / 2 + 0.02, y0, zf + 0.03], [cx + w / 2 - 0.02, y0 + 0.07, zf + d - 0.03], 0.006);
  S.bx([cx - w / 2, y0 + 0.06, zf + d - 0.03], [cx + w / 2, y0 + H - 0.05, zf + d], 0.004);
  // mép cửa trước (khung cửa mở sẵn, bản lề trái)
  S.grp(MAT5.rackEdge, {o: p});
  S.bx([cx - w / 2 - 0.004, y0 + 0.07, zf - 0.02], [cx - w / 2 + 0.034, y0 + H - 0.04, zf + 0.004], 0.006).bx([cx + w / 2 - 0.034, y0 + 0.07, zf - 0.02], [cx + w / 2 + 0.004, y0 + H - 0.04, zf + 0.004], 0.006);
  S.bx([cx - w / 2, y0 + H - 0.14, zf - 0.022], [cx + w / 2, y0 + H - 0.03, zf + 0.004], 0.006);
  // chân tăng chỉnh
  S.grp(MAT5.rail, {o: p}); for (const a of [-1, 1]) for (const b of [0.08, d - 0.08]) S.cyl([cx + a * (w / 2 - 0.05), y0, zf + b], 0.02, 0.018, 0.018, undefined, 0.002);
  // ray 19" đục lỗ hai bên
  S.grp(railMat, {o: p}); S.bx([cx - w / 2 + 0.032, y0 + 0.08, zf + 0.03], [cx - w / 2 + 0.05, y0 + H - 0.15, zf + 0.045], 0.002).bx([cx + w / 2 - 0.05, y0 + 0.08, zf + 0.03], [cx + w / 2 - 0.032, y0 + H - 0.15, zf + 0.045], 0.002);
  // máy chủ + tấm che: mỗi ô một khối thân + một mặt trước có họa tiết
  let y = y0 + 0.1;
  const inner = w - 0.1, top = y0 + H - 0.16;
  LAYOUT.forEach((u, i) => {
    const uh = (u || 1) * RK.u, yy = y; y += uh + 0.002;
    if (yy + uh > top) return;
    const O: V3 = [cx - inner / 2, yy + uh, zf + 0.025], U: V3 = [inner, 0, 0], V: V3 = [0, -uh + 0.003, 0];
    if (u) {
      S.grp(MAT5.server, {o: p}); S.bx([cx - inner / 2 + 0.005, yy + 0.002, zf + 0.03], [cx + inner / 2 - 0.005, yy + uh - 0.002, zf + 0.6], 0.003);
      S.quad(O, U, V, [0, 0, -1], unitMat(inner, uh, i * 1.7 + id.length * 3.1, st.err, f, dim), {ao: false});
    } else S.quad([O[0], O[1], O[2] + 0.004], U, V, [0, 0, -1], blankMat, {ao: false});
  });
  // biển tên + màn hình trạng thái (dán qua over)
  const F = rackFaces(id, p), errc: V3 = st.err > 0.5 ? [64, 14, 10] : [8, 26, 20];
  S.grp(MAT5.bezel, {o: p}); S.box(add3(F.scr.O, [0.17, -0.095, 0.0165]), [0.19, 0.115, 0.014], 0.006);
  faceQuad(S, F.scr, glowMat(mix3([8, 26, 20], errc, st.err) as V3, 0.9 * dim));
  faceQuad(S, F.lab, (hh) => { setc(hh, [198, 202, 208]); hh.gk = 0.02; hh.gl = 0.08; });
  // đèn hiệu trên nóc: trụ đế đen + chóp kính màu
  const bk = st.err > 0.5 ? (st.blink === undefined ? 1 : st.blink) : 1, lampC = st.err > 0.5 ? '#FF3B2E' : '#58D68D';
  S.grp(MAT5.bezel, {o: p}); S.cyl([cx + w / 2 - 0.1, y0 + H, zf + 0.12], 0.03, 0.03, 0.03, undefined, 0.004);
  S.grp(emitMat(lampC, (0.25 + 0.75 * bk) * dim), {o: p, cast: false, ao: 0}); S.cyl([cx + w / 2 - 0.1, y0 + H + 0.03, zf + 0.12], 0.07, 0.024, 0.02, undefined, 0.01);
  // dải đèn trạng thái ngang trên khung cửa
  S.grp(emitMat(lampC, (0.3 + 0.6 * bk) * dim), {o: p, cast: false, ao: 0}); S.bx([cx - w / 2 + 0.05, y0 + H - 0.158, zf - 0.024], [cx + w / 2 - 0.05, y0 + H - 0.148, zf - 0.016], 0.003);
  if (o.feeder) feeder(S, p);
  return F;
};
/** khay nạp kế hoạch bay: giá nghiêng ở tầm ngực, khe nạp tối */
export const FEED = {y: 1.18, z: -0.62};
export const feeder = (S: Scn, p: V3) => {
  const zf = p[2] - RK.d / 2, cx = p[0], y = p[1] + FEED.y;
  S.grp(MAT5.tray, {o: p}); S.bx([cx - 0.17, y - 0.012, zf - 0.2], [cx + 0.17, y, zf - 0.02], 0.004).bx([cx - 0.18, y - 0.012, zf - 0.2], [cx - 0.165, y + 0.03, zf - 0.02], 0.003).bx([cx + 0.165, y - 0.012, zf - 0.2], [cx + 0.18, y + 0.03, zf - 0.02], 0.003);
  S.grp(MAT5.bezel, {o: p}); S.bx([cx - 0.19, y - 0.03, zf - 0.03], [cx + 0.19, y + 0.07, zf + 0.004], 0.006);
  S.grp(plainMat('#050608', 0.02, 6), {o: p, cast: false}); S.bx([cx - 0.16, y + 0.006, zf - 0.034], [cx + 0.16, y + 0.018, zf - 0.028], 0.002);
};
/** nội dung biển tên (khổ 500×90) */
export const RackLabel: React.FC<{t: string; sub?: string; err?: number}> = ({t, sub, err = 0}) => (
  <g><text x={16} y={40} fontFamily={DISP} fontSize={38} fontWeight={700} letterSpacing={2} fill="#14171C">{t}</text>{sub && <text x={16} y={74} fontFamily={DISP} fontSize={24} fontWeight={600} letterSpacing={2} fill={err > 0.5 ? '#B02A1C' : '#3A4452'}>{sub}</text>}<rect x={470} y={16} width={14} height={58} fill={err > 0.5 ? '#C7370C' : '#2C6A49'} /></g>
);
/** nội dung màn trạng thái (khổ 340×190) */
export const RackScreen: React.FC<{f: number; err: number; t?: string; code?: boolean}> = ({f, err, t, code}) => {
  const red = err > 0.5, blink = Math.floor(f / 9) % 2 === 0;
  return (
    <g>
      <text x={14} y={30} fontFamily={DATA} fontSize={17} fontWeight={700} fill={red ? '#FFB3A6' : '#9EF0C2'}>{t ?? 'FPRSA-R'}</text>
      <path d="M12 40H328" stroke={red ? '#FF5B00' : '#58D68D'} strokeOpacity={0.6} strokeWidth={1.4} />
      {code ? <g>{CODE.map(([x, w], i) => <rect key={i} x={14 + x} y={54 + i * 14} width={w} height={6} fill={red ? '#FFC9BE' : '#BFE9D3'} opacity={0.75} />)}<text x={326} y={30} textAnchor="end" fontFamily={DATA} fontSize={12} fill={red ? '#FFC9BE' : '#BFE9D3'}>BUILD = SAME</text></g> : red ? (
        <g><rect x={12} y={60} width={316} height={64} fill="#FF3B2E" opacity={blink ? 0.92 : 0.7} /><text x={170} y={101} textAnchor="middle" fontFamily={DISP} fontSize={25} fontWeight={700} letterSpacing={1.5} fill="#1A0705">MAINTENANCE MODE</text><text x={14} y={156} fontFamily={DATA} fontSize={14} fill="#FFC9BE">PROCESSING HALTED</text></g>
      ) : (
        <g><text x={14} y={96} fontFamily={DISP} fontSize={44} fontWeight={700} letterSpacing={2} fill="#9EF0C2">ONLINE</text><text x={14} y={132} fontFamily={DATA} fontSize={14} fill="#BFE9D3">FLIGHT PLANS IN</text><rect x={14} y={148} width={f1(170 + 60 * Math.sin(f * 0.07))} height={8} fill="#58D68D" opacity={0.7} /></g>
      )}
    </g>
  );
};
/** "mã" giống hệt nhau trên hai máy: chỉ là các thanh dòng trừu tượng (thụt lề, độ dài), KHÔNG phải mã hay log thật của FPRSA-R */
const CODE: [number, number][] = [[0, 180], [16, 210], [32, 150], [48, 120], [32, 96], [16, 170], [0, 60], [0, 200], [16, 140]];

/* ═════════════ PHÒNG MÁY ═════════════ */
export type RoomO = {X?: number; z0?: number; z1?: number; H?: number; rows?: boolean; ceil?: boolean};
/** sàn nâng, tường, trần có máng cáp và dải đèn, hai dãy tủ nền tối */
export const serverRoom = (S: Scn, f: number, o: RoomO = {}) => {
  const X = o.X ?? 6, z0 = o.z0 ?? -6, z1 = o.z1 ?? 4.2, H = o.H ?? 3.2, c = S.e.c;
  S.quad([-X, 0, z0], [2 * X, 0, 0], [0, 0, z1 - z0], [0, 1, 0], floorMat());
  if (o.ceil !== false) {
    S.quad([-X, H, z0], [0, 0, z1 - z0], [2 * X, 0, 0], [0, -1, 0], ceilMat, {ao: false});
    // dải đèn trần
    S.grp(emitMat('#DDE6F2', 0.85), {cast: false, ao: 0}); for (const x of [-2.4, 0, 2.4]) if (seen(S, [x, H - 0.03, (z0 + z1) / 2], 5)) S.bx([x - 0.06, H - 0.04, z0 + 0.6], [x + 0.06, H - 0.02, z1 - 0.4], 0.004);
    // máng cáp lưới phía trên dãy tủ
    const ta = Math.max(z0 + 1, -0.6);
    S.grp(MAT5.tray); for (const x of [-3, 0, 3]) { S.bx([x - 0.25, 2.5, ta], [x + 0.25, 2.515, z1 - 0.3], 0.003); S.bx([x - 0.26, 2.5, ta], [x - 0.245, 2.58, z1 - 0.3], 0.002).bx([x + 0.245, 2.5, ta], [x + 0.26, 2.58, z1 - 0.3], 0.002); }
    S.grp(MAT5.cable); for (const x of [-3, 0, 3]) for (let i = 0; i < 4; i++) S.cap([x - 0.15 + i * 0.1, 2.54, ta + 0.1], [x - 0.15 + i * 0.1, 2.54, z1 - 0.4], 0.018);
    // cáp rủ từ máng xuống nóc hai tủ chủ
    S.grp(MAT5.cableY); for (const x of [-0.5, -0.34, 0.34, 0.5]) S.chain([[x * 0.5, 2.52, 0.9], [x * 0.8, 2.3, 0.95], [x, RK.h + 0.02, 1.05]], [0.012]);
  }
  if (c.X > -X) S.quad([-X, 0, z0], [0, 0, z1 - z0], [0, H, 0], [1, 0, 0], wallMat);
  if (c.X < X) S.quad([X, 0, z0], [0, 0, z1 - z0], [0, H, 0], [-1, 0, 0], wallMat);
  S.quad([-X, 0, z1], [2 * X, 0, 0], [0, H, 0], [0, 0, -1], wallMat);
  if (o.rows !== false) {
    // hai dãy tủ nền: quay mặt vào lối đi giữa (x = 0), tối hơn, ít chi tiết
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const p: V3 = [side * 3.0, 0, 2.6 - i * 0.62];
      if (!seen(S, add3(p, [0, 1, 0]), 1.2)) continue;
      S.grp(MAT5.rack, {o: p}); S.box(add3(p, [0, RK.h / 2, 0]), [0.5, RK.h / 2, 0.3], 0.008);
      S.quad([p[0] - side * 0.502, 0.12, p[2] + 0.28], [0, 0, -0.56], [0, 1.7, 0], [-side, 0, 0], (h) => { blankMat(h); const t = Math.floor(h.v * 38), on = rnd(t * 3.7 + i * 11 + side) > 0.55; if (on && Math.abs(h.u - 0.9) < 0.015 && every(h.v * 38, 1) < 0.08) { setc(h, rnd(t + Math.floor(f / 20)) > 0.5 ? [88, 214, 141] : [70, 140, 220]); h.em = 0.8; } }, {ao: false});
    }
  }
};
/** key lạnh từ trần lệch trái, rim xanh lơ sau phải, fill yếu; err = tô thêm đèn đỏ hắt từ đèn hiệu */
export const roomLights = (k = 1, red: V3[] = []): L3D[] => [
  {p: [-1.5, 2.7, -1.3], c: [2.0 * k, 2.0 * k, 2.08 * k], r: 4.6, d: [0.42, -0.55, 0.72], cut: 0.62},
  {p: [2.0, 2.5, 2.6], c: [0.75 * k, 1.05 * k, 1.6 * k], r: 3.8},
  {p: [0.6, 1.5, -2.6], c: [0.42 * k, 0.44 * k, 0.5 * k], r: 4.4},
  ...red.map((p): L3D => ({p, c: [1.6, 0.28, 0.18], r: 0.9})),
];

/* ═════════════ TỜ KẾ HOẠCH BAY ═════════════ */
/** tờ A4 nằm nghiêng theo khay: tâm c, nghiêng pitch độ quanh trục x. Trả mặt in để dán chữ */
export const PLAN = {w: 0.21, h: 0.297};
export const planFace = (id: string, c: V3, pitch = 0, yaw = 0): Face => {
  const a = (pitch * Math.PI) / 180, b = (yaw * Math.PI) / 180, R: V3 = [Math.cos(b), 0, -Math.sin(b)], D: V3 = [Math.sin(b) * Math.cos(a), -Math.sin(a), Math.cos(b) * Math.cos(a)], n: V3 = [Math.sin(b) * Math.sin(a), Math.cos(a), Math.cos(b) * Math.sin(a)];
  return face(id, add3(c, n, 0.0012), R, [-D[0], -D[1], -D[2]], n, PLAN.w, PLAN.h);
};
export const planSheet = (S: Scn, F: Face, o: {warm?: number} = {}) => {
  const c = add3(add3(F.O, F.U, 0.5), F.V, 0.5);
  S.grp((h) => { setc(h, [214, 208, 194], 0.96 + 0.06 * n3(h.x * 90, h.y * 90, h.z * 90)); h.gk = 0.02; h.ss = 0.2; }, {o: c});
  S.box(add3(c, F.n, -0.0014), [PLAN.w / 2, PLAN.h / 2, 0.0006], 0.0004, {l: [F.U[0] / PLAN.w, F.U[1] / PLAN.w, F.U[2] / PLAN.w], u: [-F.V[0] / PLAN.h, -F.V[1] / PLAN.h, -F.V[2] / PLAN.h], f: F.n});
  faceQuad(S, F, (h) => { setc(h, [224, 219, 205], (o.warm ?? 1) * (0.97 + 0.05 * n3(h.x * 120, h.y * 120, h.z * 120))); h.gk = 0.018; });
};
/** chữ in của kế hoạch bay (khổ 210×297): số hiệu, tuyến, dải điểm mốc rút gọn */
export const PlanInk: React.FC<{hot?: number}> = ({hot = 0}) => (
  <g>
    <text x={12} y={24} fontFamily={DATA} fontSize={11} fontWeight={700} fill="#24262B">FLIGHT PLAN · FPL</text><path d="M12 30H198" stroke="#24262B" strokeWidth={1.2} />
    <text x={12} y={66} fontFamily={DISP} fontSize={40} fontWeight={700} letterSpacing={1} fill="#14161B">FBU37M</text>
    <text x={12} y={96} fontFamily={DISP} fontSize={22} fontWeight={700} letterSpacing={1.4} fill="#14161B">LAX → ORY</text>
    {['… DVL …', 'APSOV …', '… DVL …'].map((t, i) => <text key={i} x={12} y={134 + i * 22} fontFamily={DATA} fontSize={13} fill={hot > 0.5 && i !== 1 ? '#B53A00' : '#3A3D44'}>{t}</text>)}
    {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={12} y={212 + i * 13} width={[170, 150, 176, 120, 160][i]} height={4} fill="#8A8780" />)}
  </g>
);
/** vị trí tờ giấy theo tiến độ u: bay từ điểm a vào khe nạp của tủ ở p (trượt trên khay, chui vào khe) */
export const planPath = (p: V3, u: number, from: V3): {c: V3; pitch: number; vis: number} => {
  const zf = p[2] - RK.d / 2, tray: V3 = [p[0], p[1] + FEED.y + 0.004, zf - 0.11], slot: V3 = [p[0], p[1] + FEED.y + 0.012, zf + 0.12];
  const a = ez(clamp(u / 0.7)), b = ez(clamp((u - 0.7) / 0.3));
  const c = u < 0.7 ? add3(mix3(from, tray, a), [0, 0.16 * Math.sin(a * Math.PI), 0]) : mix3(tray, slot, b);
  return {c, pitch: lerp(8, 18, a), vis: 1 - sstep(0.7, 1, b)};
};
export {RK as RACK, cover, lerp};
/** nội dung biển tên + màn hình gộp lại thành lớp over cho một tủ */
export const rackOver = (c: HCam, F: ReturnType<typeof rackFaces>, f: number, st: RackState, o: {code?: boolean; scr?: string} = {}): Record<string, React.ReactNode> => ({
  [F.lab.id]: <OnFace key="l" c={c} F={F.lab} w={500} h={90} nx={2} ny={1}><RackLabel t={st.label} sub={st.sub} err={st.err} /></OnFace>,
  [F.scr.id]: <OnFace key="s" c={c} F={F.scr} w={340} h={190} nx={2} ny={1}><RackScreen f={f} err={st.err} code={o.code} t={o.scr} /></OnFace>,
});
