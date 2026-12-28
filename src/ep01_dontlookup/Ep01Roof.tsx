/** Sân thượng San Diego: mái có vân, lan can bê tông, HVAC, ống kỹ thuật, thành phố nhiều lớp · cụm bu-lông + cờ lê */
import React from 'react';
import {add3, clamp, cross3, dot3, ez, hx, lerp, facing, loc, mul3, nrm3, rnd, sub3, type Fr, type HCam, type V3} from '../core/CoreEng';
import {bump, emitMat, fbm, mixc, mulc, n3, plainMat, setc, sstep, type Mat, type Scn} from '../core/CoreRay';
import {DOCU} from '../core/CoreKit';
import {resA, resB, rigPts, roofRig, DARK, m1, rm, SLATE, Stage, STEEL, type Rig} from './Ep01Assets';
import {hazed, plain, world, type World} from './Ep01World';

/* ═════════════ MÁI ═════════════ */
const fade = (fp: number, cell: number) => clamp(1.5 - (fp / cell) * 3);
/** màng chống thấm lợp theo cuộn, mép dán chồng, vệt nước đọng */
const roofM: Mat = (h) => {
  setc(h, hx('#6A7180'));
  const g = h.fp / Math.max(0.08, Math.abs(h.dy));
  const st = fbm(h.x * 0.55 + 3, 1, h.z * 0.55);
  mulc(h, 0.78 + 0.42 * st);
  const u = m1((h.x + 0.4) / 1.15) * 1.15, k = fade(g, 0.03);
  if (k > 0) { if (u < 0.016) mulc(h, 1 - 0.42 * k); else if (u < 0.11) mulc(h, 1 + 0.09 * k); }
  const v = m1((h.z + 2 + Math.floor((h.x + 0.4) / 1.15) * 1.7) / 5.2) * 5.2;
  if (v < 0.014) mulc(h, 1 - 0.36 * k);
  const gr = fade(g, 0.012);
  if (gr > 0) mulc(h, 1 + 0.3 * gr * (n3(h.x * 95, 2, h.z * 95) - 0.5));
  const wet = sstep(0.56, 0.7, fbm(h.x * 0.8 + 9, 4, h.z * 1.1 + 2));
  mulc(h, 1 - 0.3 * wet);
  h.gl = 0.1 + 0.4 * wet;
  h.gp = 22;
};
/** bê tông đổ khuôn: vân ván, lỗ ty, vệt nước chảy từ mép trên */
const concM = (top: number): Mat => (h) => {
  setc(h, hx('#9C9A98'));
  const a = Math.abs(h.nx) > 0.6 ? h.z : h.x;
  mulc(h, 0.8 + 0.36 * fbm(a * 1.4, h.y * 1.8, 5));
  const k = fade(h.fp, 0.014);
  if (Math.abs(h.ny) < 0.5) {
    const b = m1(h.y / 0.21) * 0.21;
    if (b < 0.01) mulc(h, 1 - 0.3 * k);
    const j = m1(a / 2.4) * 2.4;
    if (j < 0.016) mulc(h, 1 - 0.5 * k);
    const tx = m1(a / 0.8) * 0.8 - 0.4, ty = m1(h.y / 0.42) * 0.42 - 0.21;
    if (tx * tx + ty * ty < 0.0004) mulc(h, 1 - 0.5 * k);
    const run = sstep(0.52, 0.8, n3(a * 5.5, h.y * 0.5, 2)) * clamp(1 - (top - h.y) / 0.75);
    mulc(h, 1 - 0.34 * run);
  }
  if (k > 0) { mulc(h, 1 + 0.2 * k * (n3(h.x * 60, h.y * 60, h.z * 60) - 0.5)); bump(h, 55, 0.12 * k); }
  h.gl = 0.06;
};
const galv: Mat = rm((h) => {
  setc(h, hx('#A3ACB8'));
  mulc(h, 0.86 + 0.26 * n3(h.x * 7, h.y * 7, h.z * 7));
  h.gl = 0.5; h.gp = 26;
});
/** vỏ máy điều hoà: tấm sơn tĩnh điện có khe chớp mặt trước */
const hvacM = (z0: number, y0: number, y1: number): Mat => (h) => {
  setc(h, hx('#B9BDC2'));
  mulc(h, 0.88 + 0.2 * fbm(h.x * 1.6, h.y * 2.2, h.z * 1.6));
  mulc(h, 1 - 0.22 * sstep(0.55, 0.8, n3(h.x * 7, h.y * 0.8, h.z * 7)));
  const k = fade(h.fp, 0.02);
  if (h.nz < -0.6 && h.z < z0 + 0.08 && h.y > y0 && h.y < y1) {
    const p = m1(h.x / 1.02) * 1.02;
    if (p > 0.07 && p < 0.95) mulc(h, lerp(0.62, 0.34 + 0.66 * m1((h.y - y0) / 0.075), k));
  } else if (Math.abs(h.ny) < 0.5) {
    const a = Math.abs(h.nx) > 0.6 ? h.z : h.x;
    if (m1(a / 1.02) * 1.02 < 0.012) mulc(h, 1 - 0.5 * k);
  }
  h.gl = 0.25; h.gp = 18;
};
const doorM = plainMat('#5B6B7D', 0.3);

const hvac = (S: Scn, x: number, z: number, w: number, d: number, hgt: number, t: number) => {
  S.grp(DARK);
  for (const q of [0.12, w - 0.12]) S.bx([x + q - 0.06, 0, z], [x + q + 0.06, 0.2, z + d], 0.01);
  S.grp(hvacM(z, 0.36, 0.2 + hgt - 0.14));
  S.bx([x, 0.2, z], [x + w, 0.2 + hgt, z + d], 0.025);
  const n = Math.max(1, Math.round(w / 1.25)), y = 0.2 + hgt;
  for (let i = 0; i < n; i++) {
    const cx = x + (w * (i + 0.5)) / n, cz = z + d / 2, r = Math.min(d, w / n) * 0.4;
    S.grp(STEEL);
    S.cyl([cx, y, cz], 0.16, r);
    S.cyl([cx, y + 0.03, cz], 0.2, r * 0.9, r * 0.9, undefined, 0, {cut: true});
    S.grp(DARK);
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 4 + t * 7 + i;
      S.cap([cx - Math.cos(a) * r * 0.82, y + 0.09, cz - Math.sin(a) * r * 0.82], [cx + Math.cos(a) * r * 0.82, y + 0.09, cz + Math.sin(a) * r * 0.82], 0.016);
    }
  }
};

/* ═════════════ THÀNH PHỐ ═════════════ */
const FACADE = ['#8F8478', '#6F7E95', '#A08C7C', '#5E6F8A', '#87807C', '#77685F', '#7C8BA0'];
const GY = -24;
const towerM = (seed: number, w: World, night: boolean, day: boolean): Mat => {
  const base = FACADE[Math.floor(rnd(seed) * FACADE.length) % FACADE.length];
  const band = rnd(seed + 2) > 0.55, cw = 2.4 + 1.6 * rnd(seed + 3), ch = 3.3, lit = day ? 2 : (night ? 0.5 : 0.68) + 0.1 * rnd(seed + 5);
  return hazed((h) => {
    setc(h, hx(base));
    if (night) mulc(h, 0.55);
    if (Math.abs(h.ny) > 0.6) { mulc(h, 0.7); return; }
    const a = (Math.abs(h.nx) > 0.6 ? h.z : h.x) / cw, b = (h.y - GY) / ch;
    const u = m1(a), v = m1(b), k = clamp(1.7 - (h.fp / 2.4) * 2.6);
    const win = (band || (u > 0.2 && u < 0.8)) && v > 0.3 && v < 0.82;
    const r = rnd(Math.floor(a) * 13.7 + Math.floor(b) * 5.1 + seed);
    // xa hơn một điểm ảnh: trả về độ sáng trung bình thay vì nhấp nháy
    mulc(h, 1 - 0.2 * (1 - k));
    if (win && k > 0) {
      if (r > lit) { mixc(h, [250, 200, 128], 0.9 * k); h.em = 0.75 * k; }
      else mixc(h, [44, 60, 90], 0.75 * k);
    }
  }, w, 1.15);
};
const TOWERS = (() => {
  const L: {x: number; z: number; w: number; d: number; top: number; seed: number}[] = [];
  let D = 46;
  for (let r = 0; r < 9; r++) {
    const step = 10.5 + r * 2.2;
    const n = Math.floor((D * 2.5) / step);
    for (let i = 0; i <= n; i++) {
      const q = r * 100 + i, az = -72 + (150 * (i + 0.7 * (rnd(q) - 0.5))) / n;
      const down = Math.exp(-(((az - 23) / 13) ** 2)) + 0.75 * Math.exp(-(((az + 32) / 8) ** 2));
      const tall = down * sstep(80, 150, D);
      const top = GY + 5 + 10 * rnd(q + 0.3) ** 1.5 + (r < 2 ? 2 : 0) + tall * (14 + 46 * rnd(q + 0.7) ** 1.4);
      if (rnd(q + 0.11) < 0.12) continue;
      const a = (az * Math.PI) / 180, dd = D * (1 + 0.1 * (rnd(q + 0.9) - 0.5));
      L.push({x: Math.sin(a) * dd, z: Math.cos(a) * dd, w: 3.4 + 3.4 * rnd(q + 0.5), d: 3.4 + 3 * rnd(q + 0.6), top, seed: q});
    }
    D *= 1.23;
  }
  return L;
})();
const ROOFS = ['#A79C90', '#7C6A62', '#8E8F98', '#B4846A', '#6E7480', '#C2B6A4', '#5D5A62'];
/** mặt phố xa: ô nhà thấp nhiều màu mái, cây, đường sáng đèn, rồi tới vịnh nước */
const streets = (day: boolean): Mat => (h) => {
  const D = Math.hypot(h.x, h.z), g = h.fp / Math.max(0.03, Math.abs(h.dy));
  // vịnh San Diego: dải nước ngoài xa, mép bờ lượn
  const bay = sstep(0, 14, D - 235 - 50 * fbm(h.x * 0.012, 3, 1)) * (1 - sstep(0, 26, D - 455 - 60 * fbm(h.x * 0.009, 7, 2)));
  setc(h, hx('#4A5262'));
  const bx = Math.floor(h.x / 26), bz = Math.floor(h.z / 21), u = h.x - bx * 26, v = h.z - bz * 21;
  const road = u < 5 || v < 5;
  if (!road) {
    const cx = Math.floor((u - 5) / 5.25), cz = Math.floor((v - 5) / 5.34), r = rnd(bx * 31.7 + bz * 17.3 + cx * 3.1 + cz * 7.7);
    const eu = m1((u - 5) / 5.25), ev = m1((v - 5) / 5.34), green = r < 0.24 || eu < 0.1 || ev < 0.13;
    if (green) mixc(h, [52, 74, 60], 0.85);
    else { mixc(h, hx(ROOFS[Math.floor(r * 53) % ROOFS.length]), 0.85); mulc(h, ev < 0.34 ? 0.5 : 0.95); }
    if (!day && !green && ev < 0.32 && rnd(r * 91) > 0.45) { mixc(h, [255, 206, 130], 0.8); h.em = 0.6; }
  } else if (!day) {
    const k = clamp(1.5 - g / 14);
    mixc(h, [250, 182, 104], 0.2 + 0.28 * k); h.em = 0.4;
  }
  if (bay > 0) { mixc(h, day ? [92, 138, 176] : [120, 128, 158], bay); h.em *= 1 - bay; }
};
const city = (S: Scn, w: World, night: boolean, day: boolean) => {
  plain(S, w, GY, streets(day));
  for (const b of TOWERS) {
    S.grp(towerM(b.seed * 3.1, w, night, day), {cast: false, ao: 0});
    S.bx([b.x - b.w, GY, b.z - b.d], [b.x + b.w, b.top, b.z + b.d], 0.02);
    if (rnd(b.seed + 0.4) > 0.45) S.bx([b.x - b.w * 0.5, b.top - 0.1, b.z - b.d * 0.4], [b.x + b.w * 0.2, b.top + 1.6, b.z + b.d * 0.4], 0.02);
  }
};

/* ═════════════ SÂN THƯỢNG ═════════════ */
export const PAR = 0.92;
export const roofSet = (S: Scn, w: World) => {
  const night = w.kind === 'cityNight', day = w.stars === 0, t = w.t;
  S.quad([-9, 0, -8], [18, 0, 0], [0, 0, 14], [0, 1, 0], roofM);
  S.grp(concM(PAR));
  S.bx([-9, 0, 5.7], [9, PAR, 5.96], 0.012);
  S.grp(concM(PAR));
  S.bx([-9, 0, -8], [-8.74, PAR, 5.96], 0.012);
  S.grp(concM(PAR));
  S.bx([8.74, 0, -8], [9, PAR, 5.96], 0.012);
  // nắp tôn mép lan can, gờ chống thấm chân tường
  S.grp(concM(PAR));
  S.bx([-9, 0, -8.26], [9, PAR, -8], 0.012);
  S.grp(galv);
  S.bx([-9.08, PAR, 5.62], [9.08, PAR + 0.045, 6.04], 0.01);
  S.bx([-9.08, PAR, -8], [-8.66, PAR + 0.045, 6.04], 0.01);
  S.bx([8.66, PAR, -8], [9.08, PAR + 0.045, 6.04], 0.01);
  S.grp(DARK);
  S.bx([-8.74, 0, 5.6], [8.74, 0.16, 5.7], 0.03);
  // HVAC lớn bên phải, máy nhỏ bên trái, ống gió nối vào mái
  hvac(S, 3.5, 3.2, 2.7, 1.3, 1.3, t);
  hvac(S, -8.1, 0.9, 1.15, 1.1, 0.95, t + 2);
  S.grp(galv);
  S.bx([6.2, 0.55, 3.45], [7.5, 1.15, 4.2], 0.02);
  S.bx([7.0, 0, 3.45], [7.6, 1.16, 4.2], 0.03);
  for (const x of [6.5, 6.9]) S.bx([x, 0.53, 3.43], [x + 0.03, 1.17, 4.22], 0.005);
  // ba ống kỹ thuật chạy dọc lan can trên gối đỡ
  S.grp(galv);
  S.cap([-4.2, 0.3, 5.25], [8.5, 0.3, 5.25], 0.055);
  S.cap([-4.2, 0.27, 5.06], [3.9, 0.27, 5.06], 0.036);
  S.cap([3.9, 0.27, 5.06], [3.9, 0.27, 4.5], 0.036);
  S.grp(plainMat('#A8553C', 0.35));
  S.cap([-4.2, 0.25, 4.92], [8.5, 0.25, 4.92], 0.026);
  S.grp(DARK);
  for (let x = -3.8; x < 8.5; x += 1.75) S.bx([x - 0.05, 0, 4.84], [x + 0.05, 0.225, 5.36], 0.01);
  // buồng thang: tường trát, cửa thép, đèn trên cửa, cột ăng-ten
  S.grp(concM(2.2));
  S.bx([-6.8, 0, 3.3], [-4.4, 2.25, 5.3], 0.015);
  S.grp(galv);
  S.bx([-6.95, 2.25, 3.15], [-4.25, 2.33, 5.45], 0.01);
  S.cyl([-6.4, 2.3, 4.9], 1.7, 0.022);
  for (const y of [3.3, 3.55, 3.8]) S.cap([-6.75, y, 4.9], [-6.05, y, 4.9], 0.009);
  S.grp(doorM);
  S.bx([-6.05, 0.06, 3.25], [-5.15, 2.0, 3.31], 0.01);
  S.grp(STEEL);
  S.cap([-5.28, 1.02, 3.2], [-5.4, 1.02, 3.2], 0.012);
  S.grp(emitMat('#FFD9A0', night ? 1 : 0.7), {cast: false, ao: 0});
  S.ell([-5.6, 2.12, 3.22], [0.1, 0.05, 0.05]);
  // ống thông hơi có chụp
  for (const [x, z] of [[-2.9, 4.3], [2.4, 4.4], [-3.5, 3.4]]) {
    S.grp(galv);
    S.cyl([x, 0, z], 0.5, 0.075);
    S.cyl([x, 0.53, z], 0.09, 0.15, 0.03);
    S.cyl([x, 0, z], 0.05, 0.13, 0.09);
  }
  // hộp đấu nối + ống luồn dây chạy sàn
  S.grp(SLATE);
  S.bx([2.55, 0.1, 2.72], [2.95, 0.55, 2.9], 0.015);
  S.cap([2.62, 0, 2.8], [2.62, 0.12, 2.8], 0.02);
  S.cap([2.88, 0, 2.8], [2.88, 0.12, 2.8], 0.02);
  S.grp(galv);
  S.chain([[2.75, 0.12, 2.82], [2.75, 0.035, 2.95], [3.1, 0.035, 3.0], [3.5, 0.035, 3.4]], [0.018]);
  city(S, w, night, day);
};
/** khung cảnh sân thượng: trời ngày / hoàng hôn / đêm, thành phố ở phía sau */
export type RoofMode = 'dusk' | 'night' | 'day';
const DAY = {zen: '#275A9C', mid: '#7BA7D0', hor: '#D5E0E8', glow: '#FFF0CE', cloud: '#F6F4EF', cloudSh: '#9FB2C8', stars: 0, sunK: 0.5, cover: 0.42};
export const RoofStage: React.FC<{f: number; c: HCam; mode?: RoofMode; yaw?: number; spin?: number; build: (S: Scn, w: World) => void; children?: React.ReactNode}> = ({f, c, mode = 'dusk', yaw = 30, spin, build, children}) => {
  const amb: V3 = mode === 'night' ? [0.27, 0.31, 0.42] : mode === 'day' ? [0.46, 0.49, 0.55] : [0.34, 0.36, 0.45];
  const w = world(mode === 'night' ? 'cityNight' : 'cityDusk', c, f, {...(mode === 'day' ? DAY : {}), yaw, keyAz: mode === 'night' ? -140 : -112, keyEl: mode === 'dusk' ? 27 : 44, amb, fd: 270});
  return <Stage f={f} c={c} w={w} spin={spin} build={(S) => { roofSet(S, w); build(S, w); }}>{children}</Stage>;
};

/* ═════════════ CỤM BU-LÔNG + CỜ LÊ ═════════════ */
const HEAD = 0.017;
/** tâm đầu bu-lông thứ i (0 trên-trái, 1 trên-phải, 2 dưới-trái, 3 dưới-phải); mặt siết quay về −z */
export const boltPt = (r: Rig, i: number): V3 => {
  const s = r.s ?? 1;
  return add3(r.p, [(i % 2 ? 1 : -1) * 0.052, 1.02 * s + (i < 2 ? 0.04 : -0.04), -0.036 * s - 0.034]);
};
const hexB = (S: Scn, c: V3, r: number, th: number, deg: number) => {
  // lục giác = giao của ba bản dày xoay 60°, dựng bằng ba hộp
  for (let i = 0; i < 3; i++) {
    const a = ((deg + i * 60) * Math.PI) / 180, l: V3 = [Math.cos(a), Math.sin(a), 0], u: V3 = [-Math.sin(a), Math.cos(a), 0];
    S.box(c, [r * 0.577, r, th], 0.0012, {l, u, f: [0, 0, 1]});
  }
};
/** kẹp cột hai nửa + bốn bu-lông lục giác; turn: góc xoay riêng của bu-lông đang siết */
export const clampSet = (S: Scn, r: Rig, active = 0, deg = 0) => {
  const s = r.s ?? 1, y = 1.02 * s, mz = 0.036 * s, o = r.p;
  S.grp(rm(plainMat('#7E8A9C', 0.6, 24)), {o: add3(o, [0, y, 0])});
  S.box(add3(o, [0, y, -mz - 0.012]), [0.088, 0.075, 0.009], 0.006);
  S.box(add3(o, [0, y, mz + 0.012]), [0.088, 0.075, 0.009], 0.006);
  S.cyl(add3(o, [0, y - 0.055, 0]), 0.11, mz + 0.01, mz + 0.01, undefined, 0.004);
  for (let i = 0; i < 4; i++) {
    const b = boltPt(r, i), a = i === active ? deg : i * 17;
    S.grp(plainMat('#D5DBE4', 0.95, 40), {o: b});
    S.cyl(add3(b, [0, 0, 0.0125]), 0.003, 0.024, 0.024, {l: [1, 0, 0], u: [0, 0, 1], f: [0, -1, 0]});
    hexB(S, b, HEAD, 0.0095, a);
    S.cap(b, add3(b, [0, 0, 2 * mz + 0.075]), 0.0075);
  }
};
/** nhịp cờ lê: kéo 30° (bu-lông xoay theo) → nhấc → trả về → tra lại; chu kỳ 44 khung */
export const RAT = 44;
export const PULL = 18;
export const rat = (f: number, t0 = 0) => {
  const q = f - t0, n = Math.max(0, Math.floor(q / RAT)), u = q < 0 ? 0 : q - n * RAT;
  const pull = ez(clamp((u - 3) / PULL)), back = ez(clamp((u - PULL - 7) / 14));
  const off = sstep(PULL + 4, PULL + 9, u) * sstep(RAT, RAT - 6, u);
  return {swing: 30 * (pull - back), bolt: 30 * (n + pull), off, load: pull > 0.02 && pull < 0.98 ? 1 : 0};
};
/** cờ lê vòng-miệng: đầu ở c, thân theo hướng d (nằm trong mặt vuông góc trục n) */
export const wrench = (S: Scn, c: V3, n: V3, d0: V3, L = 0.27) => {
  const f = nrm3(n), u = nrm3(sub3(d0, mul3(f, dot3(d0, f)))), F: Fr = {l: cross3(u, f), u, f};
  const a = (y: number, x = 0, z = 0): V3 => add3(add3(add3(c, u, y), F.l, x), f, z);
  const M: Mat = rm(plainMat('#C9D2DE', 1, 46));
  const Fy: Fr = {l: F.l, u: f, f: mul3(u, -1)};
  S.grp(M, {o: c, F});
  // đầu vòng ôm bu-lông
  S.cyl(a(0, 0, -0.0075), 0.015, 0.031, 0.031, Fy, 0.003);
  S.cyl(a(0, 0, -0.012), 0.024, HEAD * 1.17, HEAD * 1.17, Fy, 0, {cut: true});
  S.grp(M, {o: c, F});
  // thân có rãnh chìm hai mặt
  S.box(a(L / 2), [0.0105, L / 2 - 0.026, 0.0048], 0.0035, F);
  for (const z of [-0.0062, 0.0062]) S.box(a(L / 2, 0, z), [0.0052, L / 2 - 0.05, 0.003], 0.002, F, {cut: true});
  // đầu miệng hở
  S.grp(M, {o: a(L), F});
  S.cyl(a(L, 0, -0.0065), 0.013, 0.03, 0.03, Fy, 0.003);
  S.box(a(L + 0.022, 0.004), [HEAD * 0.95, 0.026, 0.02], 0.001, F, {cut: true});
};
/** hướng cán cờ lê trong mặt phẳng xy: 0° chúc thẳng xuống, dương lệch sang −x */
export const handleDir = (deg: number, flip = 1): V3 => [-flip * Math.sin((deg * Math.PI) / 180), -Math.cos((deg * Math.PI) / 180), 0];
/** máy tính bảng: tâm c, hệ trục F (f = mặt màn hình) */
export const tablet = (S: Scn, c: V3, F: Fr, id = 'tab') => {
  S.grp(plainMat('#1E2636', 0.6), {o: c, F});
  S.box(c, [0.125, 0.085, 0.0045], 0.006, F);
  const o = add3(add3(add3(c, F.f, 0.0062), F.l, -0.113), F.u, -0.074);
  S.quad(o, mul3(F.l, 0.226), mul3(F.u, 0.148), F.f, (h) => {
    setc(h, hx('#0F2438'));
    const u = h.u ?? 0, v = h.v ?? 0;
    const y = 0.32 + 0.4 * Math.exp(-(((u - 0.52) / 0.07) ** 2)) + 0.08 * Math.sin(u * 60);
    if (v < y) setc(h, hx(DOCU.cyan), v > y - 0.05 ? 1 : 0.35);
    h.em = 0.9;
  }, {id, ao: false});
};

/* ═════════════ HAI NGƯỜI LÀM VIỆC ═════════════ */
/** bộ chảo có kẹp cột */
export const rigB = (S: Scn, r: Rig, active = 0, deg = 0) => { roofRig(S, r); clampSet(S, r, active, deg); };
/** góc cán khi nghỉ, trước nhịp kéo */
const REST = 10;
export const wrenchAt = (r: Rig, f: number, t0: number, flip = 1) => {
  const q = rat(f, t0), b = boltPt(r, flip > 0 ? 0 : 1), d = handleDir(REST + q.swing, flip);
  const c = add3(b, [0, 0, -0.022 * q.off]);
  return {q, b, c, d, grip: (k: number) => add3(c, d, k)};
};
/** người siết bu-lông: đứng nghiêng cạnh cột, một tay bám cán cờ lê, tay kia giữ cột; flip 1 = đứng bên trái khung hình */
export const wrencher = (S: Scn, f: number, r: Rig, o: {t0?: number; flip?: 1 | -1; who?: 'A' | 'B'; stop?: number} = {}) => {
  const flip = o.flip ?? 1, g = Math.min(f, o.stop ?? 1e9), W = wrenchAt(r, g, o.t0 ?? 0, flip), s = r.s ?? 1;
  clampSet(S, r, flip > 0 ? 0 : 1, -flip * W.q.bolt);
  wrench(S, W.c, [0, 0, 1], W.d);
  const near = {p: W.grip(0.2), a: W.d, n: [0, 0, 1] as V3, r: 0.011, touch: 'grip' as const};
  const far = {p: add3(r.p, [0, 0.86 * s, 0]), a: [0, 1, 0] as V3, r: 0.037 * s, touch: 'grip' as const, curl: 0.86};
  const pose = {p: add3(r.p, [-flip * 0.5, 0, 0.12]), deg: 90 * flip, lean: 9 + 2.5 * W.q.load, gaze: W.b, ...(flip > 0 ? {holdR: near, holdL: far} : {holdL: near, holdR: far})};
  if (o.who === 'A') resA(S, f, pose); else resB(S, f, pose);
};
/** thợ chỉnh chảo (theo ảnh chụp thật): đứng SAU chảo, tay trái giữ vành trên, tay phải vặn cờ lê ở cụm kẹp phía sau cột, mắt nhìn xuống cụm kẹp.
 *  Chảo cỡ thật chừng 0,9 m (s = 0.8), tâm chảo ngang ngực. ang: góc trên vành (90 = đỉnh) */
export const RIGGER_S = 0.9;
const riggerWrench = (r: Rig, f: number, t0: number, fl: number) => {
  const s = r.s ?? 1, q = rat(f, t0), b = add3(boltPt(r, fl > 0 ? 0 : 1), [0, 0, 2 * (0.036 * s + 0.034)]), d = handleDir(REST + 14 + q.swing, fl);
  const c = add3(b, [0, 0, 0.022 * q.off]);
  return {q, b, c, d, grip: (k: number) => add3(c, d, k)};
};
export const rigger = (S: Scn, f: number, r: Rig, o: {t0?: number; stop?: number; who?: 'A' | 'B'; ang?: number; back?: number; side?: number; flip?: 1 | -1} = {}) => {
  const fl = o.flip ?? 1;
  const g = Math.min(f, o.stop ?? 1e9), W = riggerWrench(r, g, o.t0 ?? 0, fl), s = r.s ?? 1, P = rigPts(r);
  clampSet(S, r, fl > 0 ? 0 : 1, -W.q.bolt * fl);
  // đầu bu-lông phía sau cho cờ lê ôm vào
  S.grp(plainMat('#D5DBE4', 0.95, 40), {o: W.b});
  hexB(S, W.b, HEAD, 0.0095, -W.q.bolt * fl);
  wrench(S, W.c, [0, 0, -1], W.d);
  const h = nrm3([P.B.f[0], 0, P.B.f[2]]), deg = (Math.atan2(h[0], -h[2]) * 180) / Math.PI, B = facing(deg);
  const a = ((o.ang ?? 62) * Math.PI) / 180, R = 0.55 * s * 0.99, C = Math.cos(a), Q = Math.sin(a);
  const sgn = (dot3(P.B.l, B.l) < 0 ? -1 : 1) * fl;
  const rimP = loc(P.dish, P.B, [sgn * R * C, R * Q, 0]), rimA = loc([0, 0, 0], P.B, [-sgn * Q, C, 0]);
  const pose = {
    p: add3(add3(r.p, h, -(o.back ?? 0.52)), B.l, o.side ?? 0.02), deg, lean: 24 + 1.5 * W.q.load, gaze: W.b,
    [fl > 0 ? 'holdL' : 'holdR']: {p: rimP, a: rimA, n: mul3(P.B.f, 1), r: 0.55 * s * 0.02, touch: 'grip' as const, curl: 0.9},
    [fl > 0 ? 'holdR' : 'holdL']: {p: W.grip(0.2), a: W.d, n: [0, 0, -1] as V3, r: 0.011, touch: 'grip' as const},
  };
  if (o.who === 'A') resA(S, f, pose); else resB(S, f, pose);
};
/** người cầm máy tính bảng: tay trái đỡ dưới, ngón trỏ phải chạm màn hình theo nhịp */
export const tabletter = (S: Scn, f: number, o: {p: V3; deg: number; who?: 'A' | 'B'; gaze?: V3; look?: [number, number]; lean?: number}) => {
  const B = facing(o.deg), h = o.who === 'B' ? 1.8 : 1.7, k = h / 1.8;
  const c = loc(o.p, B, [0.02 * k, 1.17 * k, 0.37 * k]);
  const n = nrm3(add3(mul3(B.f, -0.62), [0, 1, 0], 0.78)), u = nrm3(cross3(n, B.l)), up: V3 = u[1] < 0 ? mul3(u, -1) : u;
  // F.l theo chiều dương để hệ trục thuận tay
  const F: Fr = {l: cross3(up, n), u: up, f: n};
  tablet(S, c, F);
  const q = 0.5 - 0.5 * Math.cos(f * 0.13), sx = 0.03 * Math.sin(f * 0.041);
  const pose = {
    p: o.p, deg: o.deg, lean: o.lean ?? 3, look: o.look, gaze: o.gaze ?? add3(c, B.l, sx * 0.5),
    holdL: {p: add3(add3(c, B.l, 0.075), n, -0.0045), n, touch: 'palm' as const, curl: 0.2},
    holdR: {p: add3(add3(c, B.l, -0.045 + sx), n, 0.0065 + 0.02 * q), n: mul3(n, -1), touch: 'tip' as const},
  };
  if (o.who === 'B') resB(S, f, pose); else resA(S, f, pose);
};
