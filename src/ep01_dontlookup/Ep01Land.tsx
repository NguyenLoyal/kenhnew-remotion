/**
 * TẬP #1 · BỐI CẢNH MẶT ĐẤT: phố có hào cắt lớp, bãi xe, sân sau, đồng cỏ, sa mạc, núi tuyết.
 * Mọi nền đều chạy tới chân trời (AGENTS.md mục 3, luật 1).
 */
import {bump, emitMat, mulc, n3, plainMat, setc, type Hit, type Mat, type Scn, sstep} from '../core/CoreRay';
import {ID, add3, clamp, hx, lerp, mul3, nrm3, rnd, sub3, type Fr, type V3} from '../core/CoreEng';
import {CABLE_Y, CABLE_Z, STEEL, m1, rm, yawFr} from './Ep01Assets';
import {car} from './Ep01Fleet';
import {cottage} from './Ep01Town';
import {LAMP, grassG, hazed, plain, sandG, snowG, tree, type World} from './Ep01World';

/** độ mờ dần của chi tiết nhỏ hơn điểm ảnh trên mặt nằm ngang */
const fine = (h: Hit, fr: number) => clamp(1.4 - (h.fp / Math.max(0.05, Math.abs(h.dy))) * fr * 1.6);
const line = (h: Hit, d: number, w: number, c: V3, k = 1) => {
  const e = (h.fp / Math.max(0.08, Math.abs(h.dy))) * 0.8 + 0.002, a = clamp((w - Math.abs(d)) / e + 0.5) * k * clamp((w * 5) / e);
  if (a > 0) { h.r += (c[0] - h.r) * a; h.g += (c[1] - h.g) * a; h.b += (c[2] - h.b) * a; }
};
const WHITE = hx('#D5DAE0') as V3, YEL = hx('#E2BC6A') as V3, JOINT = hx('#5B6472') as V3;
const PEB = hx('#A29A8E') as V3, DIRT = hx('#B08E66') as V3;
const blend = (h: Hit, c: V3, a: number) => { h.r += (c[0] - h.r) * a; h.g += (c[1] - h.g) * a; h.b += (c[2] - h.b) * a; };
const asphalt = (h: Hit) => {
  setc(h, hx('#3F4756'));
  mulc(h, 0.86 + 0.26 * n3(h.x * 0.7, 2, h.z * 0.7) + 0.22 * (n3(h.x * 34, 1, h.z * 34) - 0.5) * fine(h, 34));
  h.gl = 0.03; h.gp = 10; h.gk = 0.2;
  const q = n3(h.x * 3.1, 9, h.z * 0.9);
  if (q > 0.7) mulc(h, 1 - (q - 0.7) * 0.9);
};
const walk = (h: Hit) => {
  setc(h, hx('#8B919C'));
  mulc(h, 0.86 + 0.2 * n3(h.x * 2.1, 5, h.z * 2.1) + 0.12 * (n3(h.x * 26, 1, h.z * 26) - 0.5) * fine(h, 26));
  line(h, m1(h.x / 0.3 + 0.5) * 0.3 - 0.15, 0.004, JOINT, 0.8);
  h.gk = 0.12;
};
/** phố chạy dọc trục x: vỉa hè tới za, lòng đường tới zb, vỉa hè 0.3, rồi khu nhà có các phố song song phía sau */
export const cityG = (za: number, zb: number, edge = 1e9): Mat => {
  const sand = sandG(1.6);
  return (h) => {
    const z = h.z, ms = (za + zb) / 2;
    if (h.x > edge && (z < za || z > zb)) { sand(h); return; }
    if (z >= za && z <= zb) {
      asphalt(h);
      if (m1(h.x * 1.1) < 0.5) line(h, z - ms, 0.016, YEL);
      line(h, z - za - 0.06, 0.009, WHITE, 0.8); line(h, z - zb + 0.06, 0.009, WHITE, 0.8);
      return;
    }
    if (z < zb + 0.32) { walk(h); if (z > za - 0.03 && z < zb + 0.03) mulc(h, 1.12); return; }
    const u = m1((z - zb - 0.32) / 2.7);
    if (u > 0.62 && z < zb + 17) asphalt(h); else { setc(h, hx('#5C636F')); mulc(h, 0.8 + 0.3 * n3(h.x * 0.9, 3, z * 0.9)); h.gk = 0.14; }
  };
};
/** mặt nhà có cửa sổ, tự nhoè thành màu trung bình khi ở xa */
const facade = (seed: number, c: string, lit: number): Mat => {
  const C = hx(c), ON = hx('#FBCB84'), OFF = hx('#24344E');
  return (h) => {
    setc(h, C);
    h.gk = 0.07;
    if (Math.abs(h.ny) > 0.6) { mulc(h, 0.62); return; }
    mulc(h, 0.9 + 0.16 * n3(h.x * 3, h.y * 1.2, h.z * 3) - 0.18 * clamp(0.25 - h.y) * 2);
    const u = (Math.abs(h.nx) > 0.6 ? h.z : h.x) / 0.19, v = h.y / 0.23, a = m1(u), b = m1(v), k = clamp(1.7 - h.fp * 14);
    if (h.y < 0.2) return;
    if (k <= 0.02) { mulc(h, 0.8); h.em = 0.12 * lit; return; }
    if (b < 0.07) mulc(h, 1 - 0.2 * k);
    if (a > 0.2 && a < 0.8 && b > 0.24 && b < 0.8) {
      const q = rnd(Math.floor(u) * 13.7 + Math.floor(v) * 5.1 + seed + Math.floor(h.nx) * 3), on = q > 1 - lit, W = on ? ON : OFF, s = on ? 0.7 + 0.5 * m1(q * 91) : 1;
      const fr = a < 0.25 || a > 0.75 || b < 0.3 || b > 0.74 || Math.abs(a - 0.5) < 0.025 ? 0.55 : 1;
      h.r += (W[0] * s * fr - h.r) * k; h.g += (W[1] * s * fr - h.g) * k; h.b += (W[2] * s * fr - h.b) * k;
      if (on) h.em = 0.8 * k * fr; else { h.gl = 0.6 * k; h.gp = 50; }
    }
  };
};
const COLS = ['#5B6C8A', '#84706A', '#4F6883', '#7A7F8E', '#5F6C84', '#8A7566', '#6C7A80', '#9A8874'];
/** các dãy nhà phố lùi dần tới chân trời */
export const blocks = (S: Scn, w: World, z0: number, o: {x0?: number; x1?: number; rows?: number; lit?: number; low?: number} = {}) => {
  const {x0 = -60, x1 = 60, rows = 7, lit = 0.42, low = 1} = o;
  for (let r = 0; r < rows; r++) {
    const z = z0 + r * 2.7, half = 13 + r * 5;
    for (let i = Math.ceil(-half / 1.32); i * 1.32 < half; i++) {
      if ((((i + 1) % 7) + 7) % 7 === 0) continue;
      const x = -3.8 + i * 1.32, sd = i * 4.1 + 2 + r * 57;
      if (x - 0.6 < x0 || x + 0.6 > x1) continue;
      const H = (1 + 1.5 * rnd(sd) + r * 0.22 * rnd(sd + 9)) * low, W = 0.44 + 0.16 * rnd(sd + 3), D = 1.0 + 0.3 * rnd(sd + 5);
      S.grp(hazed(facade(sd, COLS[Math.floor(rnd(sd + 7) * COLS.length)], lit), w));
      S.bx([x - W, 0, z], [x + W, H, z + D], 0.008);
      if (r < 3) {
        S.grp(hazed(plainMat('#A7A9AE', 0.1), w));
        S.bx([x - W - 0.02, H - 0.05, z - 0.03], [x + W + 0.02, H + 0.03, z + D], 0.006);
        S.bx([x - 0.2, H, z + 0.45], [x + 0.06, H + 0.16, z + 0.7], 0.01);
        if (rnd(sd + 11) > 0.5) S.cyl([x + 0.24, H, z + 0.5], 0.24, 0.1);
      }
      if (r === 0) {
        S.grp(plainMat(['#2E8B9E', '#B4574A', '#C98F45', '#5A6A86'][Math.floor(rnd(sd + 1) * 4)], 0.2));
        S.bx([x - W + 0.05, 0.36, z - 0.11], [x + W - 0.05, 0.4, z], 0.006);
        S.grp(emitMat('#FFDDA6', 0.75), {cast: false});
        S.bx([x - W + 0.08, 0.06, z - 0.006], [x + 0.02, 0.33, z + 0.01], 0.002);
      }
    }
  }
};
/** đèn đường cần cong dọc phố */
export const lamps = (S: Scn, w: World, z: number, xs: number[], s = 1) => {
  S.grp(hazed(plainMat('#4A5568', 0.5, 24), w));
  for (const x of xs) S.chain([[x, 0, z], [x, 0.98 * s, z], [x, 1.07 * s, z - 0.05 * s], [x, 1.09 * s, z - 0.2 * s]], [0.014 * s]);
  S.grp(LAMP, {cast: false, ao: 0});
  for (const x of xs) S.ell([x, 1.075 * s, z - 0.21 * s], [0.03 * s, 0.014 * s, 0.05 * s]);
};
const range = (a: number, b: number, st: number) => Array.from({length: Math.floor((b - a) / st) + 1}, (_, i) => a + i * st);

/** vách đất cắt lớp: nhựa đường, đá dăm, đất thịt, sét lẫn đá cuội */
const strata = (edge: number): Mat => (h) => {
  const y = h.y + 0.03 * (n3(h.x * 1.7, 1, 3) - 0.5) + 0.012 * (n3(h.x * 9, 4, 3) - 0.5), g = clamp(1.5 - h.fp * 40);
  const ek = clamp((h.x - edge + 0.5 * (n3(h.x * 2, h.y * 5, 9) - 0.5)) / 0.5 + 0.5);
  const c = ek > 0.5 ? (y > -0.3 ? '#B88A58' : y > -0.7 ? '#9A7048' : '#7C5A3F') : y > -0.05 ? '#343B48' : y > -0.17 ? '#7F8088' : y > -0.55 ? '#7B5E48' : y > -0.9 ? '#694E3E' : '#58443A';
  setc(h, hx(c));
  mulc(h, 0.8 + 0.4 * n3(h.x * 4, h.y * 14, 1) + g * 0.45 * (n3(h.x * 30, h.y * 34, 2) - 0.5));
  h.gk = 0.2;
  const s = n3(h.x * 11, h.y * 15, 6);
  if (g > 0 && s > 0.72 && y < -0.17) { blend(h, PEB, 0.5 * g); }
};
/** hệ trục xoay quanh trục đứng rồi nghiêng nhẹ: dùng cho đá, sỏi */
export const tilt = (y: number, a: number, b: number): Fr => {
  const u = nrm3([Math.sin(a), Math.cos(a) * Math.cos(b), Math.sin(b)]), l0: V3 = [Math.cos(y), 0, Math.sin(y)];
  const l = nrm3(sub3(l0, mul3(u, l0[0] * u[0] + l0[1] * u[1] + l0[2] * u[2])));
  return {l, u, f: [l[1] * u[2] - l[2] * u[1], l[2] * u[0] - l[0] * u[2], l[0] * u[1] - l[1] * u[0]]};
};
/** phố chạy tới chân trời, phía trước là hào kỹ thuật cắt dọc để lộ ống cáp quang. edge: thành phố và cáp dừng ở x này */
export const trenchStreet = (S: Scn, w: World, t: number, o: {edge?: number; close?: number; lit?: number} = {}) => {
  const {edge = 1e9, close = 0, lit = 0.42} = o, cut = -0.5, end = edge < 1e8, xe = end ? edge - 0.05 : 34;
  plain(S, w, 0, cityG(-0.28, 0.95, edge), (_, z) => z < cut);
  S.quad([-70, -1.25, cut], [140, 0, 0], [0, 1.25, 0], [0, 0, -1], hazed(strata(edge), w), {two: true});
  plain(S, w, -1.25, (h) => {
    setc(h, hx('#5E493C'));
    mulc(h, 0.72 + 0.4 * n3(h.x * 0.8, 2, h.z * 0.8) + 0.3 * n3(h.x * 5, 2, h.z * 5) * fine(h, 5) + 0.3 * (n3(h.x * 26, 2, h.z * 26) - 0.5) * fine(h, 26));
  }, (_, z) => z > cut);
  blocks(S, w, 1.28, {x1: end ? edge + 0.1 : 60, lit});
  lamps(S, w, 1.05, range(-12.4, end ? edge - 0.3 : 20, 2.64));
  for (let i = 0; i < 5; i++) {
    const x = -3.2 + (i - 1) * 2.64;
    if (x < edge - 0.5) tree(S, w, [x + 0.5, 0, 1.12], 0.115, i + 3, true);
  }
  for (let i = 0; i < 5; i++) {
    const d = i % 2 ? -1 : 1, X = ((((i * 3.7 + t * 0.018) % 18) + 18) % 18) - 9;
    if (X * d < edge - 0.4) car(S, [X * d, 0, i % 2 ? 0.66 : 0.06], 0.75, ['#C24A47', '#D7DFEA', '#2E8B9E', '#8A93A3', '#D0A24C'][i], yawFr(90 * d));
  }
  // ống nước và cống ngầm nằm cùng hào
  S.grp(hazed(plainMat('#7E8A98', 0.5, 20), w));
  S.cap([-34, -1.05, -0.56], [xe + (end ? -1.2 : 0), -1.05, -0.56], 0.075);
  for (const x of range(-9.6, Math.min(xe - 1.4, 14), 1.9)) S.cyl([x, -1.05, -0.56], 0.05, 0.098, 0.098, {l: [0, 1, 0], u: [1, 0, 0], f: [0, 0, 1]});
  S.grp(STEEL);
  for (const x of range(-8.7, Math.min(xe - 0.3, 14), 1.45)) S.bx([x - 0.02, CABLE_Y - 0.2, -0.7], [x + 0.02, CABLE_Y - 0.15, -0.49], 0.003);
  // ống cáp cắt vát, sợi quang lộ ra
  S.grp(rm(plainMat('#D08B35', 0.4, 24)));
  S.cap([-34, CABLE_Y, CABLE_Z], [xe, CABLE_Y, CABLE_Z], 0.15);
  S.box([-0.1, CABLE_Y, CABLE_Z - 0.2], [3.4 + close, 0.3, 0.2], 0.001, ID, {cut: true});
  S.cap([-3.6, CABLE_Y, CABLE_Z], [3.4 + close, CABLE_Y, CABLE_Z], 0.12, 0.12, {cut: true});
  ['#38BDF8', '#F59E0B', '#34D399', '#A5B4FC', '#4FD8F2'].forEach((k, i) => {
    const y = CABLE_Y + 0.055 * Math.sin((i / 5) * Math.PI * 2), z = CABLE_Z + 0.045 * Math.cos((i / 5) * Math.PI * 2);
    S.grp(emitMat(k, 0.55), {cast: false, ao: 0});
    S.cap([-4.4, y, z], [Math.min(xe + 0.06, 4.4), y, z], 0.019);
    S.grp(emitMat('#FFFFFF', 1), {cast: false, ao: 0});
    for (let j = 0; j < 6; j++) {
      const X = lerp(-4.3, Math.min(xe, 4.3) - 0.12, m1(j / 6 + rnd(i * 5) + t * 0.011 * (i % 2 ? -1 : 1)));
      S.cap([X, y, z], [X + 0.11, y, z], 0.022);
    }
  });
};

/** sa mạc: cát gợn, đá tảng, bụi khô, lối xe vào trạm */
export const desertSet = (S: Scn, w: World, fence = true) => {
  const G = sandG(1.5);
  plain(S, w, 0, (h) => {
    G(h);
    const c = 1.7 + 0.5 * Math.sin(h.z * 0.16), d = Math.abs(h.x - c), k = clamp((0.42 - d) * 9);
    if (k > 0) { blend(h, DIRT, 0.4 * k); if (Math.abs(d - 0.2) < 0.055) mulc(h, 0.86); }
  });
  // đá sa thạch: phiến xếp tầng gãy cạnh, đá vụn quanh chân, bụi cành khô
  const N = (h: Hit) => {
    const y = h.y + 0.05 * n3(h.x * 3, 2, h.z * 3), b = m1(y * 13 + 0.4 * n3(h.x * 2, y * 9, h.z * 2));
    setc(h, hx(n3(1, y * 21, 3) > 0.5 ? '#9C6F49' : '#7F5A40'));
    mulc(h, (b < 0.14 ? 0.68 : 1) * (0.72 + 0.5 * n3(h.x * 9, h.y * 26, h.z * 9)));
    if (h.ny > 0.6) blend(h, DIRT, 0.55);
    bump(h, 22, 0.35);
    h.gk = 0.24;
  };
  S.grp(hazed(N, w));
  for (let i = 0; i < 15; i++) {
    const a = rnd(i * 3.1) * 6.283, r = 3.6 + 24 * Math.pow(rnd(i * 7.3), 1.5), s = (0.1 + 0.2 * rnd(i * 5.9)) * (r > 7 ? 2.2 : 0.8);
    const x = Math.cos(a) * r, z = 2 + Math.sin(a) * r, y0 = rnd(i * 1.7) * 6.283, n = 2 + Math.floor(rnd(i * 9.7) * 3);
    if (Math.abs(z) < 0.5) continue;
    let y = -0.02;
    for (let j = 0; j < n; j++) {
      const hh = s * (0.16 + 0.16 * rnd(i * 4 + j)), k = 1 - j * 0.2, F = tilt(y0 + (rnd(i + j * 7.7) - 0.5) * 1.1, (rnd(i * 2 + j * 3.1) - 0.5) * 0.24, (rnd(i * 5 + j * 1.3) - 0.5) * 0.24);
      S.box([x + (rnd(i * 6 + j) - 0.5) * s * 0.6, y + hh, z + (rnd(i * 8 + j) - 0.5) * s * 0.5], [s * k * (0.8 + 0.4 * rnd(i + j)), hh, s * k * 0.62], 0.004, F);
      y += hh * 1.75;
    }
    for (let j = 0; j < 7; j++) {
      const b = rnd(i * 11 + j * 3.3) * 6.283, q = s * (1.05 + 0.9 * rnd(i * 13 + j)), v = s * (0.05 + 0.11 * rnd(i * 17 + j));
      S.box([x + Math.cos(b) * q, v * 0.5, z + Math.sin(b) * q], [v * 1.3, v * 0.75, v], 0.001, tilt(b * 3, 0.5 * Math.sin(j * 9), 0.6 * Math.cos(j * 5 + i)));
    }
  }
  // sỏi sắc cạnh rải ở tiền cảnh
  S.grp(hazed((h) => { setc(h, hx('#8E6D52')); mulc(h, 0.75 + 0.5 * n3(h.x * 14, h.y * 14, h.z * 14)); h.gk = 0.22; }, w));
  for (let i = 0; i < 70; i++) {
    const x = -3.4 + 6.8 * rnd(i * 2.7 + 3), z = -2.6 + 5.4 * rnd(i * 6.1 + 3), v = 0.007 + 0.02 * Math.pow(rnd(i * 4.3), 3);
    S.box([x, v * 0.4, z], [v * 1.4, v * 0.7, v], 0.0006, tilt(i * 2.3, 0.7 * Math.sin(i * 1.9), 0.6 * Math.cos(i * 2.9)));
  }
  S.grp(hazed((h) => { setc(h, hx('#8A8058')); mulc(h, 0.6 + 0.8 * n3(h.x * 30, h.y * 30, h.z * 30)); h.gk = 0.3; }, w));
  for (let i = 0; i < 30; i++) {
    const a = rnd(i * 4.7 + 1) * 6.283, r = 2.9 + 22 * Math.pow(rnd(i * 2.9 + 1), 1.5), s = 0.14 + 0.16 * rnd(i * 6.1), x = Math.cos(a) * r, z = 2 + Math.sin(a) * r, n = r < 9 ? 16 : 8;
    if (Math.abs(z) < 0.35) continue;
    for (let j = 0; j < n; j++) {
      const b = j * 2.4 + i, u = 0.3 + 0.7 * rnd(i * 19 + j), l = s * (0.7 + 0.5 * rnd(i * 23 + j)), e: V3 = [x + Math.cos(b) * u * l, l * (1.05 - 0.6 * u), z + Math.sin(b) * u * l], t = 0.0032 + r * 0.00055;
      S.cap([x, 0, z], e, t * 1.3, t * 0.7);
      S.cap([lerp(x, e[0], 0.6), e[1] * 0.6, lerp(z, e[2], 0.6)], [e[0] + Math.cos(b + 1.5) * l * 0.25, e[1] * 0.95, e[2] + Math.sin(b + 1.5) * l * 0.25], t * 0.8, t * 0.5);
    }
  }
  if (!fence) return;
  // hàng rào lưới quanh trạm
  S.grp(hazed(plainMat('#A9B2C0', 0.6, 24), w));
  const F = [[-2.0, -0.7], [1.15, -0.7], [1.15, 1.7], [-2.0, 1.7]];
  for (let i = 1; i < 4; i++) {
    const A = F[i], B = F[(i + 1) % 4];
    for (let j = 0; j <= 5; j++) S.cap([lerp(A[0], B[0], j / 5), 0, lerp(A[1], B[1], j / 5)], [lerp(A[0], B[0], j / 5), 0.42, lerp(A[1], B[1], j / 5)], 0.012);
    for (const y of [0.14, 0.28, 0.41]) S.cap([A[0], y, A[1]], [B[0], y, B[1]], 0.006);
  }
};

/** vân sam núi: thân thẳng, nhiều tầng cành rủ so le, mép cành xơ lọt trời, tuyết đọng từng mảng */
export const pine = (S: Scn, w: World, p: V3, s: number, seed: number, far = false) => {
  const H = s * (1.35 + 0.55 * rnd(seed * 3.3)), n = far ? 4 : 8, W = 0.34 + 0.1 * rnd(seed * 5.1);
  const T = Array.from({length: n}, (_, i) => {
    const v = i / n;
    return {y: H * (0.13 + 0.8 * v), r: s * W * Math.pow(1 - v, 0.85) * (0.86 + 0.3 * rnd(seed * 7 + i)) + 0.03 * s, h: H * (1.75 / n) * (1 - 0.25 * v)};
  });
  S.grp(hazed(plainMat('#4C3D34', 0, 10, {n: 0.4, fr: 20, grit: 0.2}), w));
  S.cyl(p, H * 0.3, 0.035 * s, 0.028 * s);
  S.grp(hazed((h) => {
    const y = h.y - p[1], X = h.x - p[0], Z = h.z - p[2], R = Math.hypot(X, Z), cx = X / (R + 1e-6), cz = Z / (R + 1e-6);
    let bi = 0, bd = 1e9;
    for (let i = 0; i < n; i++) { const t = T[i], v = (y - t.y) / t.h; if (v < -0.02 || v > 1.02) continue; const d = Math.abs(t.r * (1 - v) - R); if (d < bd) { bd = d; bi = i; } }
    const t = T[bi], v = (y - t.y) / t.h, a = n3(cx * 5.5 + bi * 3, bi * 7.1 + seed, cz * 5.5), b = n3(cx * 15, bi * 3.3 + seed + v * 2, cz * 15);
    const lip = 0.62 * a + 0.3 * b - 0.18;
    if (!far && (h.ny < -0.8 ? R > t.r * (1 - lip) : v < lip)) { h.tr = 1; return; }
    const nd = n3(cx * 30, y * 26 / s, cz * 30), sn = sstep(0.5, 0.68, 0.55 * n3(cx * 4 + 9, bi * 5 + seed, cz * 4) + 0.32 * nd + 0.3 * (1 - v) * (0.3 + clamp(h.ny + 0.4)));
    setc(h, [lerp(38, 206, sn), lerp(62, 219, sn), lerp(52, 234, sn)]);
    mulc(h, (0.5 + 0.7 * nd) * (0.62 + 0.5 * (1 - clamp(v))) + 0.22 * sn);
    h.gk = 0.26 - 0.16 * sn;
  }, w));
  T.forEach((t, i) => S.cyl(add3(p, [0, t.y, 0]), t.h, t.r, 0.004 * s, far ? ID : tilt(0, 0.05 * Math.sin(seed + i * 2.1), 0.05 * Math.cos(seed * 3 + i * 1.7))));
};
/** town: đường nhựa có vệt bánh, bãi đỗ nhỏ trước chi nhánh; mốc: đường z -2.75..-1.75, bãi x 0.95..3.3 */
export const TOWN = {z0: -2.8, z1: -1.75, x0: 0.98, x1: 3.35, zp: -0.42};
export const alpineSet = (S: Scn, w: World, clear = 1.9, town = false) => {
  const G = snowG(1.4);
  plain(S, w, 0, !town ? G : (h) => {
    G(h);
    const e = 0.16 * (n3(h.x * 1.6, 3, h.z * 1.6) - 0.5) + 0.07 * (n3(h.x * 8, 3, h.z * 8) - 0.5);
    const rd = Math.min(h.z - TOWN.z0, TOWN.z1 - h.z), pk = Math.min(h.x - TOWN.x0, TOWN.x1 - h.x, h.z - TOWN.z1 + 0.3, TOWN.zp - h.z), wk = Math.min(0.5 - Math.abs(h.x - 0.05), h.z - TOWN.z1 + 0.3, -0.7 - h.z);
    const d = Math.max(rd, pk, wk) + e, k = clamp(d * 11);
    if (k <= 0) return;
    const r0 = h.r, g0 = h.g, b0 = h.b;
    asphalt(h); mulc(h, 0.86);
    let sl = 0.3 + 0.5 * sstep(0.42, 0.72, n3(h.x * 0.9, 6, h.z * 3.4)) + 0.3 * (n3(h.x * 6, 6, h.z * 12) - 0.5); // tuyết nhão còn sót
    if (rd > pk) for (const z of [-2.62, -2.42, -2.12, -1.92]) sl *= 1 - 0.92 * clamp((0.062 + 0.02 * n3(h.x * 2, z, 1) - Math.abs(h.z - z)) * 40);
    else for (const x of [1.25, 1.44, 1.78, 1.97, 2.31, 2.5, 2.84, 3.03]) sl *= 1 - 0.85 * clamp((0.05 - Math.abs(h.x - x - 0.05 * Math.sin(h.z * 2))) * 40);
    if (sl < 0.12) { h.gl = 0.3; h.gp = 24; }
    const q = Math.max(1 - k, clamp(sl) * 0.8);
    h.r += (r0 - h.r) * q; h.g += (g0 - h.g) * q; h.b += (b0 - h.b) * q;
  });
  for (let i = 0; i < 54; i++) {
    const a = -1.35 + 2.7 * rnd(i * 3.7), r = 5 + 34 * Math.pow(rnd(i * 8.1), 1.3), x = Math.sin(a) * r, z = Math.cos(a) * r - 1.4;
    if ((Math.abs(x) < clear && z < 7) || (town && (z < -1.2 || (x > 0 && x < 4.2 && z < 2.2)))) continue;
    pine(S, w, [x, -0.02, z], 0.95 + 0.8 * rnd(i * 2.3), i, r > 15);
  }
  // đá tảng gãy cạnh, mặt trên đọng tuyết
  S.grp(hazed((h) => { setc(h, h.ny > 0.62 ? hx('#D2DDEA') : hx('#5E6570')); mulc(h, 0.66 + 0.6 * n3(h.x * 8, h.y * 16, h.z * 8)); bump(h, 16, 0.3); h.gk = h.ny > 0.62 ? 0.06 : 0.22; }, w));
  for (let i = 0; i < 12; i++) {
    const x = (rnd(i * 5.3) - 0.5) * 18, s = 0.16 + 0.26 * rnd(i * 2.9), z = 0.6 + rnd(i * 7.7) * 7;
    if (Math.abs(x) > (town ? 4 : 2)) for (let j = 0; j < 3; j++) S.box([x + (j - 1) * s * 0.8, s * 0.16, z + (rnd(i + j * 3) - 0.5) * s], [s * (0.8 - 0.2 * j), s * (0.55 - 0.13 * j), s * 0.6], 0.012, tilt(i + j * 1.3, 0.35 * Math.sin(i * 3 + j), 0.3 * Math.cos(i + j * 2)));
  }
  if (!town) return;
  S.grp(hazed((h) => { setc(h, hx('#CBD7E5')); mulc(h, 0.8 + 0.3 * n3(h.x * 6, h.y * 9, h.z * 6)); bump(h, 13, 0.4); h.gk = 0.07; }, w));
  for (let i = 0; i < 26; i++) { const x = -6.5 + i * 0.55 + 0.2 * rnd(i), z = i % 2 ? -2.98 : -1.6; if (z > -2 && ((x > -0.6 && x < 3.5) || [-2.3, 0.72, 3.7].some((l) => Math.abs(x - l) < 0.62))) continue; S.ell([x, 0, z], [0.36 + 0.16 * rnd(i * 3), 0.07 + 0.07 * rnd(i * 5), 0.13 + 0.05 * rnd(i * 7)]); }
  car(S, [1.35, 0, -0.86], 0.66, '#7F2F2A', yawFr(180), rm, 'suv');
  car(S, [1.88, 0, -0.86], 0.66, '#C9CED6', yawFr(0), rm, 'pickup');
  car(S, [2.94, 0, -0.86], 0.66, '#33475F', yawFr(180), rm, 'sedan');
  lamps(S, w, -1.45, [-2.3, 0.72, 3.7], 1);
};

/** ngoại ô nhìn ngang tầm người: bãi xe, phố, các dãy nhà và cây lùi tới chân trời. lot: [x0,x1,z0,z1] trải nhựa */
export const suburbSet = (S: Scn, w: World, o: {lot?: [number, number, number, number]; road?: number; from?: number}) => {
  const {lot = [9e9, 9e9, 0, 0], road = 4.2, from = road + 1.6} = o, G = grassG(1.2, '#5E7F50');
  plain(S, w, 0, (h) => {
    const dz = h.z - road;
    if (dz > 0 && dz < 1.1) { asphalt(h); if (m1(h.x * 0.8) < 0.5) line(h, dz - 0.55, 0.016, YEL); return; }
    if ((dz > -0.3 && dz < 0) || (dz > 1.1 && dz < 1.4)) { walk(h); return; }
    if (h.x > lot[0] && h.x < lot[1] && h.z > lot[2] && h.z < lot[3]) {
      asphalt(h);
      const a = Math.abs(h.z - 0.1);
      if (a < 0.62) line(h, (m1((h.x - 1.32) / 0.75 + 0.5) - 0.5) * 0.75, 0.014, WHITE);
      if (Math.abs(h.z + 2.9) < 0.62) line(h, (m1((h.x - 1.32) / 0.75 + 0.5) - 0.5) * 0.75, 0.014, WHITE);
      return;
    }
    const u = m1((h.z - road) / 5.2);
    if (dz > 5 && u < 0.2) { asphalt(h); return; }
    G(h);
  });
  for (let r = 0; r < 6; r++) for (let i = -5 - r * 2; i <= 5 + r * 2; i++) {
    const sd = i * 7.7 + r * 31.3, x = i * 2.35 + (rnd(sd) - 0.5) * 0.7 + (r % 2) * 0.9, z = from + r * 5.2 + (rnd(sd + 1) - 0.5) * 0.4 + 0.6;
    if (rnd(sd + 2) > 0.12) cottage(S, w, [x, 0, z + (r % 2 ? 0.6 : -0.5)], 1.32 + 0.24 * rnd(sd + 3), Math.floor(rnd(sd + 4) * 5), Math.abs(i * 7 + r * 13) + 2, r % 2 ? -1 : 1, r < 2);
    if (rnd(sd + 5) > 0.3) tree(S, w, [x + 1.15, 0, z + (rnd(sd + 8) - 0.6) * 1.6], 0.2 + 0.08 * rnd(sd + 9), Math.abs(i * 5 + r * 11) + 1, r < 2);
  }
  lamps(S, w, road - 0.12, range(-10, 12, 3.1), 1.5);
};
/** xe đỗ trong ô */
export const parked = (S: Scn, list: [number, number, string, 0 | 180][]) => list.forEach(([i, z, k, a]) => car(S, [1.32 + (i + 0.5) * 0.75, 0, z], 0.72, k, yawFr(a)));

/** đồng cỏ có đường điện chạy về chân trời */
export const fieldSet = (S: Scn, w: World) => {
  const G = grassG(1.1, '#6B8250');
  plain(S, w, 0, (h) => {
    G(h);
    const d = Math.abs(h.z + 1.05), k = clamp((0.26 - d) * 12);
    if (k > 0) { blend(h, DIRT, 0.7 * k); }
    const f0 = n3(Math.floor(h.x / 11 + 0.3) * 3.1, 2, Math.floor(h.z / 8) * 5.3);
    if (h.z > 9 && f0 > 0.55) { h.r *= 1.32; h.g *= 1.1; h.b *= 0.86; }
  });
  for (let i = 0; i < 42; i++) {
    const x = (rnd(i * 3.3) - 0.5) * 60, z = 5 + 42 * rnd(i * 6.7);
    if (Math.abs(x - 2.1 - z * 0.13) < 1.6) continue;
    tree(S, w, [x, 0, z], 0.2 + 0.12 * rnd(i * 9.1), i + 2, z < 14);
  }
};
