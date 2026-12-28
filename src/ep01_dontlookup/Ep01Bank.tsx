/** CHI NHÁNH NGÂN HÀNG THỊ TRẤN NÚI: chân đá, thân ốp gỗ, mái dốc phủ tuyết, sảnh kính sáng đèn. Mặt tiền quay về -z, dài 3.4·s */
import React from 'react';
import {bump, mulc, n3, plainMat, setc, sstep, type Hit, type Mat, type Scn} from '../core/CoreRay';
import {ID, add3, clamp, hx, nrm3, rnd, f1, type HCam, type V3} from '../core/CoreEng';
import {STEEL, PText, aimFr, m1, place, plate, rm, vsat} from './Ep01Assets';
import {hazed, type World} from './Ep01World';

const mix = (h: Hit, c: V3, a: number) => { h.r += (c[0] - h.r) * a; h.g += (c[1] - h.g) * a; h.b += (c[2] - h.b) * a; };
const MORTAR = hx('#4C4B4C') as V3, SNOW = hx('#D3DEEB') as V3;
const STONES = ['#8C8780', '#77736F', '#9A9080', '#6B6C70', '#857866'];
const TH = (39 * Math.PI) / 180, C0 = Math.cos(TH), S0 = Math.sin(TH);
/** đá chẻ xếp lớp không đều */
const stone = (h: Hit, u: number, y: number, s: number) => {
  const r = Math.floor(y / 0.062), hv = y / 0.062 - r, wd = 0.1 + 0.07 * rnd(r * 3.1), a = u / wd + rnd(r * 7.7) * 5, i = Math.floor(a), hu = a - i;
  setc(h, hx(STONES[Math.floor(rnd(i * 5.3 + r * 17.9) * 5)]));
  mulc(h, 0.72 + 0.4 * n3(u * 22, y * 26, i));
  const e = clamp(1.6 - (h.fp / s) * 60);
  if (hv < 0.13 || hu < 0.06) mix(h, MORTAR, 0.8 * e);
  else if (hv > 0.82) mulc(h, 1 + 0.18 * e);
  bump(h, 26 / s, 0.35); h.gk = 0.22;
};
const boards = (h: Hit, u: number, y: number, s: number, w = 0.075) => {
  const i = Math.floor(u / w), v = u / w - i, e = clamp(1.6 - (h.fp / s) * 40);
  setc(h, hx('#80563A'));
  mulc(h, 0.78 + 0.26 * rnd(i * 9.1) + 0.3 * (n3(u * 60, y * 3.5, i) - 0.5) - 0.14 * sstep(0.5, 0.2, y));
  if (v < 0.1) mulc(h, 1 - 0.5 * e); else if (v > 0.9) mulc(h, 1 + 0.16 * e);
  h.gk = 0.13;
};
const timber: Mat = (h) => { setc(h, hx('#6B4630')); mulc(h, 0.72 + 0.5 * n3(h.x * 9, h.y * 9, h.z * 30)); h.gk = 0.12; };
/** kính nhìn thấu vào sảnh: dò tia tiếp trong khối phòng nên nội thất trượt đúng phối cảnh */
const lobby = (s: number): Mat => (h) => {
  const X = h.lx / s, Y = h.ly / s, D = 0.75, H = 0.63, dz = Math.max(0.05, h.dz);
  let t = D / dz, k = 0;
  if (h.dy > 1e-4 && (H - Y) / h.dy < t) { t = (H - Y) / h.dy; k = 1; }
  if (h.dy < -1e-4 && -Y / h.dy < t) { t = -Y / h.dy; k = 2; }
  const tc = 0.42 / dz, yc = Y + h.dy * tc, xc = X + h.dx * tc;
  if (tc < t && yc < 0.23 && Math.abs(xc) > 0.32) { t = tc; k = 3; }
  const x = X + h.dx * t, y = Y + h.dy * t, z = dz * t;
  if (k === 0) { // vách gỗ, bảng thông tin, cửa phòng giao dịch
    setc(h, hx('#C9935A')); mulc(h, 0.8 + 0.12 * (m1(x / 0.16) < 0.06 ? -3 : 1) + 0.2 * y);
    if (m1(x / 0.85 + 0.2) < 0.36 && y > 0.3 && y < 0.5) setc(h, hx('#39546C'));
  } else if (k === 1) { // trần có đèn máng
    setc(h, hx('#D9B98C')); mulc(h, 0.72);
    if (m1(z / 0.25 + 0.3) < 0.2 && m1(x / 0.42) < 0.74) setc(h, [255, 240, 208]);
  } else if (k === 2) { setc(h, hx('#8C6F52')); mulc(h, 0.7 + 0.3 * n3(x * 8, 1, z * 8)); }
  else { // quầy giao dịch
    setc(h, hx('#7A4C2C')); if (yc > 0.205) setc(h, hx('#F0D9AE')); else if (m1(xc / 0.2) < 0.05) mulc(h, 0.6);
  }
  mulc(h, 1.34 - 0.2 * z); h.r = Math.min(255, h.r * 1.06); h.b *= 0.86;
  const q = 0.07 + 0.1 * clamp((X * 0.7 + Y * 1.3 + 4) % 0.9 < 0.16 ? 1 : 0); // vệt trời loang trên kính
  mix(h, [178, 200, 224], q);
  h.em = 0.92; h.gl = 0; h.gk = 0;
};
export const BANK_SIGN = {x: 0.05, y: 0.735, w: 0.62};
/** chữ chìm trên biển hiệu, chiếu đúng mặt biển */
export const BankSign: React.FC<{c: HCam; p: V3; s: number}> = ({c, p, s}) => {
  if (p[2] - 0.7 * s < c.Z) return null;
  const P = plate(c, [p[0] + (BANK_SIGN.x - 0.34) * s, p[1] + 0.9 * s, p[2] - 0.674 * s]);
  return <g fontFamily="Arial, sans-serif" fontWeight={700} letterSpacing={f1(1.4 * s)}><PText P={P} u={16 * s} v={11.6 * s} s="BANK" size={12.5 * s} fill="#F3E6C8" n={4} /></g>;
};
export const mountainBank = (S: Scn, w: World, p: V3, s = 1, dish = true, winter = true): V3 => {
  const q = place(p, ID, s), L = {o: p, F: ID}, B = (x: number) => x * s;
  const slope = (x: number, y: number, z: number, hx1: number, len: number, d: 1 | -1) => { // tấm mái dốc theo z, đỉnh tại (y, z)
    const F = {l: [1, 0, 0] as V3, u: [0, C0, d * S0] as V3, f: [0, -d * -S0 * -1, C0] as V3};
    const e: V3 = [0, -S0, d * C0];
    F.f = [0, -d * S0, C0];
    return {F, c: add3(q(x, y, z), e, (len / 2) * s), half: (t: number): V3 => [B(hx1), B(t), B(len / 2)]};
  };
  const wall: Mat = (h) => {
    const side = Math.abs(h.ax) > 0.6, u = (side ? h.lz : h.lx) / s, y = h.ly / s;
    if (y < 0.27 || (!side && Math.abs(Math.abs(u) - 1.6) < 0.1 && y < 0.72)) stone(h, u, y, s); else boards(h, u, y, s);
    if (winter && y < 0.03) mix(h, SNOW, 0.75);
  };
  /* thân nhà: hộp cắt theo hai mái nên đầu hồi liền khối */
  S.grp(hazed(rm(wall), w), L);
  S.bx(q(-1.7, 0, 0), q(1.7, 1.42, 1.7), 0.004 * s);
  for (const d of [-1, 1]) { const N = nrm3([0, C0, d * S0]), F = aimFr(N); S.box(add3(q(0, 1.42, 0.85), N, 3 * s), [3 * s, 3 * s, 3 * s], 0.0005, F, {cut: true}); }
  /* gờ đá đội tường, hiên lát đá */
  S.grp(hazed(rm(plainMat('#A7A39C', 0.02, 8, {n: 0.25, fr: 14, grit: 0.16})), w));
  S.bx(q(-1.73, 0.262, -0.03), q(-0.5, 0.29, 0.02), 0.004 * s);
  S.bx(q(0.6, 0.262, -0.03), q(1.73, 0.29, 0.02), 0.004 * s);
  S.bx(q(-0.62, 0, -0.72), q(0.72, 0.035, 0), 0.004 * s);
  /* kính lớn sáng đèn */
  S.grp(hazed(lobby(s), w), {...L, cast: false});
  S.bx(q(-1.46, 0.29, -0.012), q(-0.62, 0.69, 0.02), 0.001 * s);
  S.bx(q(0.72, 0.29, -0.012), q(1.46, 0.69, 0.02), 0.001 * s);
  S.bx(q(-0.46, 0.035, -0.012), q(0.56, 0.7, 0.02), 0.001 * s);
  S.grp(hazed(rm(plainMat('#2C2A2B', 0.25, 20, {grit: 0.06})), w));
  for (const x of [-1.46, -1.18, -0.9, -0.62, 0.72, 0.967, 1.213, 1.46]) S.bx(q(x - 0.011, 0.28, -0.03), q(x + 0.011, 0.7, 0), 0.002 * s);
  for (const [a, b] of [[-1.47, -0.61], [0.71, 1.47]]) for (const y of [0.29, 0.56, 0.69]) S.bx(q(a, y - 0.01, -0.03), q(b, y + 0.01, 0), 0.002 * s);
  for (const x of [-0.46, -0.2, 0.05, 0.3, 0.56]) S.bx(q(x - 0.012, 0.03, -0.03), q(x + 0.012, 0.7, 0), 0.002 * s);
  S.bx(q(-0.47, 0.49, -0.03), q(0.57, 0.515, 0), 0.002 * s); S.bx(q(-0.47, 0.69, -0.03), q(0.57, 0.715, 0), 0.002 * s);
  S.grp(STEEL);
  for (const x of [0.02, 0.08]) S.cap(q(x, 0.2, -0.045), q(x, 0.36, -0.045), 0.006 * s);
  /* mái: ván gỗ sẫm, lớp tuyết dày trên lưng, mép tuyết lượn */
  const deck = hazed(rm((h) => { setc(h, hx('#4A382E')); mulc(h, 0.7 + 0.5 * n3(h.x * 30, h.y * 8, h.z * 8)); h.gk = 0.1; }), w);
  const snow = hazed((h) => { setc(h, SNOW); mulc(h, 0.88 + 0.16 * n3(h.x * 5 / s, h.y * 5 / s, h.z * 5 / s)); bump(h, 7 / s, 0.25); h.gk = 0.05; }, w);
  const M = ([-1, 1] as const).map((d) => slope(0, 1.44, 0.85, 1.92, 1.34, d));
  S.grp(deck);
  for (const m of M) S.box(m.c, m.half(0.028), 0.003 * s, m.F);
  const g0 = -0.72, gy = 1.2, gl = 0.8; // mái hiên: đỉnh chạy theo z
  const G = ([-1, 1] as const).map((d) => {
    const u: V3 = [d * S0, C0, 0], l: V3 = [C0, -d * S0, 0], e: V3 = [d * C0, -S0, 0];
    return {F: {l, u, f: [0, 0, 1] as V3}, c: add3(q(0.05, gy, 0.0), e, (gl / 2) * s), half: (t: number): V3 => [B(gl / 2), B(t), B(-g0 + 0.1)]};
  });
  for (const m of G) S.box(m.c, m.half(0.024), 0.003 * s, m.F);
  S.grp(snow);
  if (!winter) S.grp(hazed(rm((h) => { // ngói phiến
    const u = h.lx / s, v = h.lz / s, r = Math.floor(v / 0.07), a = u / 0.09 + (r % 2) * 0.5;
    setc(h, hx('#5B5A60')); mulc(h, 0.72 + 0.4 * rnd(Math.floor(a) * 3.3 + r * 9.7)); if (v / 0.07 - r < 0.14 || a - Math.floor(a) < 0.06) mulc(h, 0.68); h.gk = 0.18;
  }), w), L);
  for (const m of [...M, ...G]) { const t = winter ? 0.034 : 0.01, h0 = m.half(t); S.box(add3(m.c, m.F.u, (winter ? 0.052 : 0.036) * s), [h0[0] - 0.035 * s, h0[1], h0[2] - 0.035 * s], (winter ? 0.026 : 0.004) * s, m.F); }
  for (let i = 0; i < 9 && winter; i++) S.ell(add3(q(-1.75 + i * 0.44, 1.44, 0.85), [0, C0 * 0.05 * s, 0]), [0.26 * s, 0.045 * s, 0.09 * s]);
  /* khung gỗ hiên: cột, kèo, thanh chống trên bệ đá */
  S.grp(hazed(rm(timber), w));
  for (const x of [-0.46, 0.56]) { S.bx(q(x - 0.042, 0.2, -0.64), q(x + 0.042, 0.8, -0.556), 0.006 * s); S.cap(q(x, 0.55, -0.6), q(x + (x < 0 ? 0.2 : -0.2), 0.77, -0.6), 0.022 * s); }
  S.bx(q(-0.58, 0.77, -0.645), q(0.68, 0.85, -0.55), 0.006 * s);
  S.bx(q(0.015, 0.85, -0.63), q(0.085, 1.14, -0.565), 0.005 * s);
  for (const d of [-1, 1]) S.cap(q(0.05 + d * 0.03, 0.88, -0.6), q(0.05 + d * 0.26, 0.98, -0.6), 0.022 * s);
  for (const x of [-1.7, 1.7]) S.bx(q(x - 0.02, 0.69, -0.18), q(x + 0.02, 0.73, 0.02), 0.004 * s);
  S.grp(hazed(rm((h) => stone(h, (Math.abs(h.ax) > 0.6 ? h.lz : h.lx) / s, h.ly / s, s)), w), L);
  for (const x of [-0.46, 0.56]) S.bx(q(x - 0.08, 0, -0.68), q(x + 0.08, 0.21, -0.52), 0.005 * s);
  S.bx(q(-1.32, 0.9, 0.95), q(-1.0, 1.72, 1.2), 0.005 * s);
  S.grp(snow);
  if (winter) S.box(q(-1.16, 1.745, 1.075), [0.18 * s, 0.03 * s, 0.145 * s], 0.02 * s);
  /* biển hiệu chìm trên xà hiên */
  S.grp(hazed(rm(plainMat('#1F3A55', 0.1, 14, {grit: 0.05})), w));
  S.bx(q(BANK_SIGN.x - 0.34, 0.735 + 0.025, -0.672), q(BANK_SIGN.x + 0.34, 0.735 + 0.165, -0.64), 0.006 * s);
  /* tuyết xúc dồn chân tường */
  S.grp(snow);
  if (winter) for (const [x, z, r] of [[-1.55, -0.1, 0.24], [-1.15, -0.12, 0.2], [-0.8, -0.1, 0.17], [1.1, -0.1, 0.22], [1.6, -0.08, 0.25], [1.82, 0.5, 0.2], [-1.85, 0.5, 0.24]]) S.ell(q(x, 0, z), [r * s, r * 0.42 * s, r * 0.6 * s]);
  if (!dish) return q(1.2, 1.2, 0.4);
  return vsat(S, q(1.28, 1.08, 0.42), nrm3([-0.52, 0.45, -0.72]), 0.27 * s, 0.4 * s);
};
