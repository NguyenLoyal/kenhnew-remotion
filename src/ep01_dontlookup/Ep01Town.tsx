/**
 * TẬP #1 · KHU NGOẠI Ô LIỀN MẠCH: lưới phố thật trải tới chân trời (1 đơn vị = 10 m).
 * Gần: nhà 3D nhiều kiểu, cây, xe, cột đèn. Xa: cùng lưới phố đó vẽ thẳng trên mặt đất rồi tan vào sương.
 */
import React from 'react';
import {emitMat, mulc, n3, plainMat, setc, sstep, type Hit, type Mat, type Scn} from '../core/CoreRay';
import {clamp, cross3, depthOf, dot3, f1, hx, mul3, nrm3, pj, rnd, sub3, type HCam, type V3} from '../core/CoreEng';
import {DOCU} from '../core/CoreKit';
import {rm, yawFr} from './Ep01Assets';
import {car} from './Ep01Fleet';
import {blades, haze, hazed, plain, tree, type World} from './Ep01World';

/** chu kỳ lưới phố: phố ngang mỗi 7 (70 m), phố dọc mỗi 19 (190 m), mỗi dãy 10 lô rộng 1.76 */
const PZ = 7, PX = 19, LW = 1.76, RD = 0.45, WK0 = 0.55, WK1 = 0.7;
const md = (a: number, p: number) => ((a % p) + p) % p;
const hs = (ix: number, li: number, iz: number, sd: number, k: number) => rnd(ix * 131.3 + li * 17.9 + iz * 53.1 + sd * 7.7 + k * 3.31 + 900);
/** loại khu: nhà ở / bãi đỗ xe siêu thị / công viên */
const kind = (ix: number, iz: number, sd: number): 'home' | 'shop' | 'park' =>
  ix === 0 && iz === 1 && sd === 0 ? 'shop' : (ix === -1 && iz === 2) || rnd(ix * 9.7 + iz * 4.3 + 40) > 0.93 ? 'park' : 'home';
const WALL = ['#D9CDB8', '#B9C4CE', '#C9AE8E', '#E3DED2', '#A9B49E', '#C4A096', '#9FB0C2', '#D8BF94'].map(hx);
const ROOF = ['#5C5F6B', '#7A5547', '#8C6A52', '#4E5A66', '#6C6460', '#93604B'].map(hx);
const mxh = (h: Hit, c: ArrayLike<number>, k: number) => { h.r += (c[0] - h.r) * k; h.g += (c[1] - h.g) * k; h.b += (c[2] - h.b) * k; };
const ASP = hx('#4A4F5A'), CON = hx('#A9A79F'), GRS = hx('#5E7A4C'), DRY = hx('#8C8A58'), LEAFC = hx('#4A6843'), YEL = hx('#D9B25A'), WHT = hx('#DADCDC'), WARM = hx('#FFC98A');

type TO = {/** bán kính vùng nhà 3D */ far?: number; near?: number; /** sóng vệ tinh lan trên mặt đất 0..1 */ wash?: number; t: number;
  /** khu đất dành riêng: không nhà, nền do g tô (trả false thì vẽ như thường) */ hole?: {x0: number; x1: number; z0: number; z1: number; g: (h: Hit) => boolean}};
const ground = (w: World, o: Required<Omit<TO, 'hole'>> & Pick<TO, 'hole'>): Mat => {
  const cy = hx(DOCU.cyan);
  const H = o.hole;
  return (h) => {
    if (H && h.x > H.x0 && h.x < H.x1 && h.z > H.z0 && h.z < H.z1 && H.g(h)) { haze(h, w); return; }
    const g = h.fp / Math.max(0.03, Math.abs(h.dy)), aa = (d: number) => clamp(0.5 - d / Math.max(g, 0.004));
    const iz = Math.floor((h.z + PZ / 2) / PZ), rz = h.z - iz * PZ, az = Math.abs(rz);
    const ix = Math.floor((h.x + PX / 2) / PX), rx = h.x - ix * PX, ax = Math.abs(rx);
    const cx = Math.floor(h.x / PX), cz = Math.floor(h.z / PZ), zz = h.z - cz * PZ, xx = h.x - cx * PX, sd = zz < PZ / 2 ? 0 : 1;
    const li = Math.floor((xx - WK1) / LW), lx = xx - WK1 - (li + 0.5) * LW, dz = sd ? PZ - zz : zz, K = kind(cx, cz, sd);
    const n = n3(h.x * 0.7, 1, h.z * 0.7), fine = clamp(1.4 - g * 14);
    // cỏ từng nhà mỗi sắc khác nhau
    setc(h, GRS);
    mxh(h, DRY, clamp(0.75 * hs(cx, li, cz, sd, 1) - 0.1));
    mulc(h, 0.8 + 0.3 * n + (fine > 0 ? 0.34 * fine * (n3(h.x * 26, 2, h.z * 26) - 0.5) : 0) + 0.06 * (Math.sin(h.x * 14) > 0 ? 1 : -1) * clamp(1 - g * 9));
    blades(h, 1.5);
    if (K === 'home' && li >= 0 && li < 10) {
      const gs = hs(cx, li, cz, sd, 2) > 0.5 ? 1 : -1;
      // lối xe vào, lối đi bộ
      mxh(h, CON, 0.9 * aa(Math.abs(lx - gs * 0.45) - 0.17) * aa(dz - 1.5));
      mxh(h, CON, 0.8 * aa(Math.abs(lx + gs * 0.12) - 0.05) * aa(dz - 1.5));
      // sân sau: hồ bơi, hiên lát, hàng rào
      if (hs(cx, li, cz, sd, 3) > 0.72) {
        const px = Math.abs(lx + gs * 0.2) - 0.26, pz = Math.abs(dz - 2.92) - 0.15;
        mxh(h, CON, aa(Math.max(px, pz) - 0.08));
        mxh(h, [70, 168, 190], 0.95 * aa(Math.max(px, pz)));
      }
      if (dz > 1.6) mxh(h, [150, 124, 98], 0.85 * Math.max(aa(Math.abs(Math.abs(lx) - LW / 2) - 0.02), aa(PZ / 2 - dz - 0.02)));
      const D = Math.hypot(h.x - w.eye[0], h.z - w.eye[2]);
      if (D > o.far) {
        // nhà và tán cây ở xa: cùng vị trí với nhà 3D phía gần
        const q = Math.max(Math.abs(lx) - 0.55, Math.abs(dz - 1.95) - 0.42);
        mxh(h, ROOF[Math.floor(hs(cx, li, cz, sd, 5) * 6)], aa(q));
        if (q < 0) mulc(h, dz > 1.95 === (sd === 0) ? 0.85 : 1.25);
        const tr = sstep(0.5, 0.6, n3(h.x * 1.9, 5, h.z * 1.9));
        mxh(h, LEAFC, tr * 0.9);
      }
    } else if (K === 'shop') {
      setc(h, ASP); mulc(h, 1.12 + 0.1 * n);
      const row = md(dz - 0.95, 1.05), st = md(xx, 0.28);
      if (dz > 0.95 && dz < 2.0 && xx > 1.4 && xx < 17.6) mxh(h, WHT, 0.85 * aa(Math.abs(st - 0.14) - 0.012) * (row < 0.42 || row > 0.63 ? 1 : 0));
      if (Math.abs(dz - 0.8) < 0.09) { setc(h, GRS); mulc(h, 0.9 + 0.3 * n); }
    } else if (K === 'park') {
      const p = Math.abs(dz - 2 - 0.7 * Math.sin(xx * 0.7)) - 0.09;
      mxh(h, [186, 168, 138], 0.9 * aa(p));
    }
    if (h.r + 20 > h.g * 1.05 && h.b > 70) h.gk = 0.14;
    const Dm = g > 0.35 ? sstep(0.35, 1.2, g) : 0;
    if (Dm > 0) {
      // xa tít: chỉ còn mảng cây, mái nhà, đèn lấm tấm
      const q = n3(h.x * 0.42, 3, h.z * 0.16), u = n3(h.x * 1.1, 8, h.z * 0.3);
      mxh(h, q > 0.5 ? LEAFC : [150, 134, 122], Dm * 0.75); mulc(h, 1 + Dm * (u - 0.5) * 0.9);
    }
    // vỉa hè, bó vỉa, lòng đường
    const w0 = Math.min(az, ax);
    if (w0 < WK1 + 0.1) {
      const sw = Math.max(aa(Math.abs(az - (WK0 + WK1) / 2) - 0.075) * aa(RD - ax), aa(Math.abs(ax - (WK0 + WK1) / 2) - 0.075) * aa(RD - az));
      mxh(h, CON, sw);
      if (sw > 0.5 && fine > 0 && md(az < WK1 ? h.x : h.z, 0.15) < 0.008) mulc(h, 0.8);
      const r = Math.max(aa(az - RD - 0.02), aa(ax - RD - 0.02));
      mxh(h, CON, r);
      const r2 = Math.max(aa(az - RD), aa(ax - RD));
      if (r2 > 0) {
        mxh(h, ASP, r2);
        h.gk = 0.2;
        mulc(h, 1 - r2 * (0.12 - 0.22 * n - (fine > 0 ? fine * 0.2 * (n3(h.x * 40, 4, h.z * 40) - 0.5) : 0)));
        const cross = ax < RD + 0.3 && az < RD + 0.3;
        if (!cross) {
          const al = az < RD ? h.x : h.z, off = az < RD ? rz : rx;
          mxh(h, YEL, 0.85 * aa(Math.abs(off) - 0.013) * (md(al, 0.7) < 0.42 ? 1 : 0));
          const zb = az < RD ? ax : az;
          if (zb < RD + 0.55) mxh(h, WHT, 0.8 * (zb > RD + 0.34 ? 1 : 0) * (md(off + 5, 0.11) < 0.055 ? 1 : 0) * clamp(1.5 - g * 12));
        }
      }
    }
    // vũng sáng ấm dưới cột đèn
    const lz = Math.abs(rz - 0.5), px2 = md(h.x - 1.6, 3.52) - 1.76, dl = Math.hypot(px2, lz);
    const pool = Math.exp(-dl * dl * 1.5) * 0.42 * (1 - sstep(20, 70, Math.hypot(h.x - w.eye[0], h.z - w.eye[2])) * 0.4);
    h.r += WARM[0] * pool * 0.55; h.g += WARM[1] * pool * 0.45; h.b += WARM[2] * pool * 0.3;
    if (o.wash > 0) {
      const d = Math.hypot(h.x - 2.5, h.z - 19), k = o.wash * Math.pow(Math.max(0, Math.sin(d * 0.75 - o.t * 0.13)), 7) * sstep(17.4, 16.6, d) * 0.55 + o.wash * 0.1 * sstep(17.3, 16.9, d);
      mxh(h, cy, k);
      h.em = Math.max(h.em, k * 0.8);
    }
    haze(h, w);
  };
};

/** tam giác / hình thang vát hai đầu: dùng cho mái và đầu hồi */
const trap = (S: Scn, a: V3, b: V3, c: V3, d: V3, up: V3, m: Mat) => {
  // đáy a→b, đỉnh d→c (song song đáy)
  const U = sub3(b, a), u2 = dot3(U, U), s0 = dot3(sub3(d, a), U) / u2, s1 = dot3(sub3(c, a), U) / u2;
  const V = sub3(sub3(d, a), mul3(U, s0));
  let n = nrm3(cross3(U, V));
  if (dot3(n, up) < 0) n = mul3(n, -1);
  S.quad(a, U, V, n, m, {two: true, ao: false, hole: s0 < 0.001 && s1 > 0.999 ? undefined : (u: number, v: number) => u < s0 * v || u > 1 - (1 - s1) * v});
};
const lotSeed = (x: number, z: number) => {
  const cx = Math.floor(x / PX), cz = Math.floor(z / PZ), zz = z - cz * PZ;
  return [cx, Math.floor((x - cx * PX - WK1) / LW), cz, zz < PZ / 2 ? 0 : 1] as const;
};
const wallM = (w: World): Mat => (h) => {
  const [a, b, c, d] = lotSeed(h.x, h.z), g = h.fp;
  setc(h, WALL[Math.floor(hs(a, b, c, d, 6) * 8)]);
  mulc(h, 0.94 + 0.12 * n3(h.x * 3, h.y * 3, h.z * 3) - (g < 0.012 && md(h.y, 0.03) < 0.005 ? 0.1 : 0));
  h.gk = 0.09;
  const ws = n3(h.x * 21, h.y * 4, h.z * 21);
  mulc(h, 1 - 0.13 * sstep(0.55, 0.9, ws));
  if (h.y < 0.035) mulc(h, 0.72);
  if (Math.abs(h.ny) < 0.3) {
    const q = Math.abs(h.nz) > 0.5 ? h.x : h.z, cell = Math.floor(q / 0.27), u = md(q, 0.27) - 0.135, fl = h.y > 0.31 ? 1 : 0, v = h.y - (fl ? 0.42 : 0.175);
    const e = Math.max(Math.abs(u) - 0.062, Math.abs(v) - 0.05), r = rnd(cell * 5.3 + fl * 31 + b * 11.7 + c * 3.1 + d);
    if (r > 0.22 && e < 0.016) {
      setc(h, WHT);
      if (e < 0) {
        const lit = r > 0.52;
        setc(h, lit ? [255, 204, 138] : [58, 74, 98]);
        if (lit) h.em = 0.85; else h.gl = 0.5;
        if (Math.abs(u) < 0.005 || Math.abs(v) < 0.004) { mulc(h, 0.6); }
      }
    }
  }
  haze(h, w);
};
const roofM = (w: World): Mat => (h) => {
  const [a, b, c, d] = lotSeed(h.x, h.z);
  setc(h, ROOF[Math.floor(hs(a, b, c, d, 5) * 6)]);
  const k = clamp(1.3 - h.fp * 60);
  mulc(h, 0.95 + 0.16 * n3(h.x * 5, h.y * 5, h.z * 5) + (k > 0 ? k * (md(h.y, 0.022) < 0.005 ? -0.2 : 0.12 * (rnd(Math.floor(h.y / 0.022) * 7.1 + Math.floor((h.x + h.z) / 0.045)) - 0.5)) : 0));
  h.gk = 0.24;
  haze(h, w);
};
/** một căn nhà: kiểu 0 hồi ngang + gara, 1 mái bốn dốc, 2 hai tầng + hiên, 3 hiện đại mái bằng, 4 hồi quay ra phố */
const home = (S: Scn, x: number, z: number, dir: number, ty: number, gs: number, r: number, det: boolean, W: Mat, R: Mat, T: Mat, sc = 1) => {
  const bx = (x0: number, x1: number, y1: number, z0: number, z1: number, y0 = 0) => {
    const a = x + gs * x0 * sc, b = x + gs * x1 * sc, c = z + dir * z0 * sc, d = z + dir * z1 * sc;
    S.bx([Math.min(a, b), y0 * sc, Math.min(c, d)], [Math.max(a, b), y1 * sc, Math.max(c, d)], 0.004);
  };
  const P = (u: number, y: number, v: number): V3 => [x + gs * u * sc, y * sc, z + dir * v * sc];
  const UP: V3 = [0, 1, 0];
  /** mái: gờ dọc theo u; hip = độ vát hai đầu */
  const roof = (u0: number, u1: number, v0: number, v1: number, y: number, rise: number, hip: number) => {
    const e = 0.05, vm = (v0 + v1) / 2, y0 = y - 0.02, a = u0 - e, b = u1 + e;
    trap(S, P(a, y0, v0 - e), P(b, y0, v0 - e), P(b - hip, y + rise, vm), P(a + hip, y + rise, vm), UP, R);
    trap(S, P(a, y0, v1 + e), P(b, y0, v1 + e), P(b - hip, y + rise, vm), P(a + hip, y + rise, vm), UP, R);
    for (const [q, qe, s] of [[a, u0, -1], [b, u1, 1]] as const) {
      if (hip > 0) trap(S, P(q, y0, v0 - e), P(q, y0, v1 + e), P(q - s * hip, y + rise, vm), P(q - s * hip, y + rise, vm), UP, R);
      else trap(S, P(qe, y, v0), P(qe, y, v1), P(qe, y + rise * 0.94, vm), P(qe, y + rise * 0.94, vm), [gs * s, 0, 0], W);
    }
  };
  /** mái hồi quay ra phố: gờ dọc theo v */
  const roofV = (u0: number, u1: number, v0: number, v1: number, y: number, rise: number) => {
    const e = 0.05, um = (u0 + u1) / 2, y0 = y - 0.02;
    trap(S, P(u0 - e, y0, v0 - e), P(u0 - e, y0, v1), P(um, y + rise, v1), P(um, y + rise, v0 - e), UP, R);
    trap(S, P(u1 + e, y0, v0 - e), P(u1 + e, y0, v1), P(um, y + rise, v1), P(um, y + rise, v0 - e), UP, R);
    trap(S, P(u0, y, v0), P(u1, y, v0), P(um, y + rise * 0.94, v0), P(um, y + rise * 0.94, v0), [0, 0, -dir], W);
  };
  const w0 = 0.48 + 0.16 * r;
  S.grp(W);
  if (ty === 0) { bx(-w0, 0.2, 0.3, 0, 0.8); bx(0.2, 0.68, 0.26, -0.12, 0.62); roof(-w0, 0.24, 0, 0.8, 0.3, 0.24, 0); roofV(0.2, 0.68, -0.12, 0.62, 0.26, 0.16); }
  else if (ty === 1) { bx(-w0 - 0.04, 0.66, 0.3, 0, 0.86); roof(-w0 - 0.04, 0.66, 0, 0.86, 0.3, 0.22, 0.42); }
  else if (ty === 2) { bx(-w0, 0.24, 0.57, 0, 0.76); bx(0.24, 0.68, 0.28, 0.02, 0.6); roof(-w0, 0.24, 0, 0.76, 0.57, 0.25, 0); roof(0.24, 0.66, 0.02, 0.6, 0.28, 0.14, 0.12); }
  else if (ty === 3) { bx(-w0, 0.66, 0.31, 0, 0.8); bx(-w0 + 0.1, 0.18, 0.58, 0.06, 0.72); }
  else { bx(-w0, 0.12, 0.5, -0.1, 0.8); bx(0.12, 0.68, 0.28, 0.04, 0.7); roofV(-w0, 0.12, -0.1, 0.8, 0.5, 0.27); roof(0.1, 0.68, 0.04, 0.7, 0.28, 0.18, 0); }
  if (!det) return;
  S.grp(T);
  if (ty === 3) { bx(-w0 - 0.03, 0.69, 0.335, -0.05, 0.83, 0.31); bx(-w0 + 0.07, 0.21, 0.605, 0.02, 0.75, 0.58); }
  // cửa gara cuốn, cửa chính, ống khói
  const gz = ty === 0 ? -0.12 : ty === 1 || ty === 3 ? 0 : ty === 2 ? 0.02 : 0.04;
  bx(0.3, 0.6, 0.21, gz - 0.008, gz + 0.01);
  const dz = ty === 4 ? -0.1 : 0;
  bx(-0.16, -0.075, 0.205, dz - 0.01, dz + 0.01);
  if (ty === 2) { for (const u of [-0.42, -0.02]) S.cap(P(u, 0, -0.2), P(u, 0.27, -0.2), 0.012 * sc); bx(-w0, 0.04, 0.295, -0.24, 0, 0.27); }
  if (ty !== 3 && r > 0.4) { const y = ty === 2 || ty === 4 ? 0.88 : 0.6; bx(-0.34, -0.24, y, 0.5, 0.6, 0.2); }
};
/** nhà lẻ phóng tỉ lệ tuỳ ý: cùng tường, cửa sổ, mái ngói với thị trấn. p = giữa mặt tiền; dir 1 quay về -z, -1 quay về +z */
export const cottage = (S: Scn, w: World, p: V3, sc: number, ty: number, seed: number, dir: 1 | -1 = 1, det = true) => {
  const cx = seed % 7, li = seed % 5, ax = cx * PX + WK1 + (li + 0.5) * LW, az = (seed % 11) * PZ + 1.0;
  const CL: World = {...w, eye: [ax, 0, az], fd: 1e9};
  const wrap = (m: Mat): Mat => (h) => {
    const {x, y, z, fp} = h;
    h.x = ax + (x - p[0]) / sc; h.y = (y - p[1]) / sc; h.z = az + (dir * (z - p[2])) / sc; h.fp = fp / sc;
    m(h);
    h.x = x; h.y = y; h.z = z; h.fp = fp;
    haze(h, w);
  };
  home(S, p[0], p[2], dir, ty, seed % 2 ? 1 : -1, rnd(seed * 3.3), det, wrap(wallM(CL)), wrap(roofM(CL)), hazed(plainMat('#E6E2D8', 0.15), w), sc);
};
const CARC = ['#B8483C', '#D8DCE2', '#3D5F8C', '#2E3440', '#9AA3AE', '#C99A3E'];
/** vị trí cột đèn hai bên phố ngang */
const lamps = (w: World, far: number): V3[] => {
  const o: V3[] = [];
  for (let k = Math.floor((w.eye[2] - 4) / PZ); k * PZ < w.eye[2] + far; k++) for (let i = -14; i <= 14; i++) {
    const x = i * 3.52 + 1.6 + 1.76 + Math.floor(w.eye[0] / 3.52) * 3.52, z = k * PZ + 0.5;
    if (Math.abs(md(x + PX / 2, PX) - PX / 2) < 0.7) continue;
    if (Math.hypot(x - w.eye[0], z - w.eye[2]) < far) o.push([x, 0, z]);
  }
  return o;
};
export const town = (S: Scn, w: World, c: HCam, o: TO) => {
  const O = {far: 74, near: 17, wash: 0, ...o};
  plain(S, w, 0, ground(w, O));
  const W = wallM(w), R = roofM(w), T = hazed(plainMat('#E6E2D8', 0.15), w), ex = w.eye[0], ez = w.eye[2];
  const seen = (x: number, z: number, m: number) => {
    const d = depthOf(c, [x, 0.3, z]);
    if (d < -0.5) return false;
    const a = ((c.yaw ?? 0) * Math.PI) / 180, side = (x - ex) * Math.cos(a) - (z - ez) * Math.sin(a);
    return Math.abs(side) < (Math.max(d, 0) * 500) / c.F + m;
  };
  const inH = (x: number, z: number) => !!O.hole && x > O.hole.x0 && x < O.hole.x1 && z > O.hole.z0 && z < O.hole.z1;
  const wind = Math.sin(O.t / 47) * 0.01;
  for (let cz = Math.floor((ez - 3) / PZ); cz * PZ < ez + O.far; cz++) for (let cx = Math.floor((ex - O.far) / PX); cx * PX < ex + O.far; cx++) for (const sd of [0, 1]) {
    const K = kind(cx, cz, sd), dir = sd ? -1 : 1, zAt = (d: number) => cz * PZ + (sd ? PZ - d : d);
    if (K === 'shop' && !inH(cx * PX + PX / 2, zAt(1.5))) {
      // siêu thị + bãi đỗ xe
      const x0 = cx * PX;
      S.grp(hazed(plainMat('#C9C3B6', 0.1, 10, {n: 0.08, fr: 4}), w));
      S.bx([x0 + 2, 0, zAt(2.35)], [x0 + 12.5, 0.62, zAt(3.4)], 0.01);
      S.bx([x0 + 13, 0, zAt(2.35)], [x0 + 17, 0.48, zAt(3.4)], 0.01);
      S.grp(hazed(plainMat('#3E6E93', 0.2), w));
      S.bx([x0 + 5.6, 0.36, zAt(2.2)], [x0 + 8.8, 0.8, zAt(2.42)], 0.01);
      S.bx([x0 + 13, 0.3, zAt(2.24)], [x0 + 17, 0.36, zAt(2.36)], 0.005);
      S.grp((h) => { setc(h, md(h.x, 0.3) < 0.02 ? [60, 70, 86] : [255, 216, 160]); h.em = md(h.x, 0.3) < 0.02 ? 0 : 0.8; haze(h, w); }, {cast: false});
      S.bx([x0 + 3, 0.05, zAt(2.35) - 0.012], [x0 + 12, 0.3, zAt(2.35)], 0.002);
      for (let i = 0; i < 56; i++) for (const rw of [0, 1]) {
        const x = x0 + 1.54 + i * 0.28, z = zAt(rw ? 1.79 : 1.16);
        if (x > x0 + 17.4 || rnd(i * 3.1 + rw * 17) < 0.42 || !seen(x, z, 0.3)) continue;
        const F = yawFr(rnd(i + rw * 9) > 0.5 ? 0 : 180), col = CARC[Math.floor(rnd(i * 5.7 + rw) * 6)];
        car(S, [x, 0, z], 0.44, col, F, rm, undefined, 1);
      }
      continue;
    }
    for (let li = 0; li < 10; li++) {
      const x = cx * PX + WK1 + (li + 0.5) * LW, z = zAt(1.5), D = Math.hypot(x - ex, z - ez), h = (k: number) => hs(cx, li, cz, sd, k);
      if (D > O.far || inH(x, z) || !seen(x, z, 1.2)) continue;
      const nr = D < O.near, gs = h(2) > 0.5 ? 1 : -1;
      if (K === 'park') {
        for (let i = 0; i < 3; i++) tree(S, w, [x + (h(20 + i) - 0.5) * 1.5, 0, zAt(1 + 2.3 * h(30 + i))], 0.11 + 0.05 * h(40 + i), li * 7 + i + cz, D < O.near);
        continue;
      }
      home(S, x, z, dir, Math.floor(h(7) * 5), gs, h(8), D < O.near * 1.5, W, R, T);
      // cây trước nhà, sau nhà
      if (h(9) > 0.25) tree(S, w, [x - gs * (0.45 + 0.2 * h(10)) + wind, 0, zAt(0.98)], 0.085 + 0.05 * h(11), li * 3 + cz * 11 + cx, nr);
      if (h(12) > 0.3) tree(S, w, [x + gs * (h(13) - 0.5) * 1.1 + wind, 0, zAt(3.0)], 0.1 + 0.05 * h(14), li * 5 + cz * 7 + cx + 3, nr);
      if (D < O.near * 1.9) {
        const col = CARC[Math.floor(h(16) * 6)];
        if (h(15) > 0.4) car(S, [x + gs * 0.45, 0, zAt(1.12)], 0.46, col, yawFr(sd ? 180 : 0), rm, undefined, D < 7 ? 0 : 1);
        if (h(17) > 0.72) car(S, [x - gs * 0.2, 0, zAt(0.36)], 0.46, CARC[Math.floor(h(18) * 6)], yawFr(sd ? 90 : -90), rm, undefined, D < 7 ? 0 : 1);
      }
    }
  }
  const L = lamps(w, O.near * 1.7).filter((p) => seen(p[0], p[2], 0.4) && !inH(p[0], p[2]));
  S.grp(hazed(plainMat('#4B5361', 0.4), w));
  for (const p of L) S.chain([p, [p[0], 0.62, p[2]], [p[0], 0.68, p[2] - 0.14]], [0.012, 0.009, 0.008]);
  S.grp(emitMat('#FFE2B4', 1), {cast: false});
  for (const p of L) S.ell([p[0], 0.67, p[2] - 0.17], [0.026, 0.014, 0.045]);
};
/** quầng ấm quanh đầu đèn đường */
export const TownLamps: React.FC<{c: HCam; w: World; far?: number}> = ({c, w, far = 29}) => (
  <g>
    <radialGradient id="ep01lamp">
      <stop offset="0" stopColor="#FFE0B0" stopOpacity={0.75} />
      <stop offset="0.25" stopColor="#FFC98A" stopOpacity={0.3} />
      <stop offset="1" stopColor="#FFC98A" stopOpacity={0} />
    </radialGradient>
    {lamps(w, far).map((p, i) => {
      const q: V3 = [p[0], 0.66, p[2] - 0.17], z = depthOf(c, q);
      if (z < 1) return null;
      const [x, y] = pj(c, q);
      return x < -30 || x > 990 || y < -30 || y > 570 ? null : <circle key={i} cx={f1(x)} cy={f1(y)} r={f1((0.42 * c.F) / z)} fill="url(#ep01lamp)" />;
    })}
  </g>
);
