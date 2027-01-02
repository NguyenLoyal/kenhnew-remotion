/**
 * INSTITUTE 19 · ROSTIK — NỀN TOÁN CỦA LÕI 3D (độc lập, không import tập cũ)
 *   véc-tơ, hệ trục, IK 2 khớp, máy quay phối cảnh thật, dán hình lên mặt phẳng · đơn vị mét, y hướng lên, z ra xa
 */
import React from 'react';

export type V2 = [number, number];
export type V3 = [number, number, number];
export type RGB = [number, number, number];
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sm = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};
/** ease 5 bậc: vào ra đều êm */
export const ez = (t: number) => {
  const x = clamp(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
/** vào nhanh, ghìm êm */
export const eo = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const f1 = (n: number) => (Number.isFinite(n) ? n.toFixed(1) : '0');
export const f2 = (n: number) => (Number.isFinite(n) ? n.toFixed(2) : '0');
export const f4 = (n: number) => (Number.isFinite(n) ? n.toFixed(4) : '0');
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const nz = (t: number, s = 0) => Math.sin(t * 1.3 + s) * 0.5 + Math.sin(t * 2.7 + s * 1.7) * 0.3 + Math.sin(t * 5.3 + s * 2.3) * 0.2;
/** 0→1 có ease từ frame `from`, dài `len` */
export const ramp = (f: number, from: number, len: number) => sm(clamp((f - from) / Math.max(1, len)));
export const pulse = (f: number, from: number, up: number, hold: number, dn: number) => (f < from ? 0 : f < from + up ? sm((f - from) / up) : f < from + up + hold ? 1 : 1 - sm((f - from - up - hold) / Math.max(1, dn)));

/* ───────────── màu ───────────── */
export const hx = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const toHex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(Number.isFinite(v) ? v : 0))).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a: string, b: string, t: number) => {
  const A = hx(a), B = hx(b), k = clamp(t);
  return toHex(lerp(A[0], B[0], k), lerp(A[1], B[1], k), lerp(A[2], B[2], k));
};

/* ───────────── véc-tơ ───────────── */
export const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len3 = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const nrm3 = (a: V3): V3 => {
  const l = len3(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const rotV = (v: V3, k: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a), d = dot3(k, v) * (1 - co), x = cross3(k, v);
  return [v[0] * co + x[0] * si + k[0] * d, v[1] * co + x[1] * si + k[1] * d, v[2] * co + x[2] * si + k[2] * d];
};
/** hệ trục người / vật: l = bên trái nhân vật, u = lên, f = hướng mặt */
export type Fr = {l: V3; u: V3; f: V3};
export const ID: Fr = {l: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1]};
export const facing = (deg: number): Fr => {
  const a = (deg * Math.PI) / 180;
  return {l: [Math.cos(a), 0, Math.sin(a)], u: [0, 1, 0], f: [Math.sin(a), 0, -Math.cos(a)]};
};
export const turn = (F: Fr, yaw = 0, pitch = 0, roll = 0): Fr => {
  let {l, u, f} = F;
  if (yaw) { l = rotV(l, u, -yaw); f = rotV(f, u, -yaw); }
  if (pitch) { u = rotV(u, l, -pitch); f = rotV(f, l, -pitch); }
  if (roll) { u = rotV(u, f, roll); l = rotV(l, f, roll); }
  return {l, u, f};
};
export const loc = (o: V3, F: Fr, p: V3): V3 => add3(add3(add3(o, F.l, p[0]), F.u, p[1]), F.f, p[2]);
/** hệ trục có trục u = hướng a (vòng thép quanh chi, chai lọ nằm nghiêng) */
export const axisU = (a: V3, hint: V3 = [0.13, 0.21, 0.97]): Fr => {
  const u = nrm3(a), l = nrm3(cross3(u, Math.abs(dot3(u, nrm3(hint))) > 0.98 ? [1, 0, 0] : hint));
  return {l, u, f: cross3(l, u)};
};
/** IK 2 khớp: gốc A, đích T, dài a + b, khớp giữa lồi về phía pole */
export const ik2 = (A: V3, T: V3, a: number, b: number, pole: V3): [V3, V3] => {
  const d0 = sub3(T, A), L = clamp(len3(d0), Math.abs(a - b) + 0.01, (a + b) * 0.996), d = nrm3(d0), k = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - k * k));
  let p = sub3(pole, mul3(d, dot3(pole, d)));
  p = len3(p) < 1e-4 ? nrm3(cross3(d, [0, 1, 0.01])) : nrm3(p);
  return [add3(add3(A, d, k), p, h), add3(A, d, L)];
};

/* ───────────── máy quay ───────────── */
export type HCam = {F: number; cx?: number; cy?: number; X: number; Y: number; Z: number; yaw?: number; pitch?: number; roll?: number};
const D2R = Math.PI / 180;
export const hView = (c: HCam, X: number, Y: number, Z: number): V3 => {
  const dx = X - c.X, dy = Y - c.Y, dz = Z - c.Z, a = (c.yaw ?? 0) * D2R, p = (c.pitch ?? 0) * D2R, r = (c.roll ?? 0) * D2R;
  const x1 = dx * Math.cos(a) - dz * Math.sin(a), z1 = dx * Math.sin(a) + dz * Math.cos(a);
  const y2 = dy * Math.cos(p) + z1 * Math.sin(p), z2 = -dy * Math.sin(p) + z1 * Math.cos(p);
  return [x1 * Math.cos(r) - y2 * Math.sin(r), x1 * Math.sin(r) + y2 * Math.cos(r), z2];
};
export const pj = (c: HCam, p: V3): V2 => {
  const v = hView(c, p[0], p[1], p[2]), z = Math.max(0.01, v[2]);
  return [(c.cx ?? 480) + (c.F * v[0]) / z, (c.cy ?? 270) - (c.F * v[1]) / z];
};
export const depthOf = (c: HCam, p: V3) => hView(c, p[0], p[1], p[2])[2];
/** máy quay đặt tại a nhìn vào b */
export const camLook = (a: V3, b: V3, F: number, roll = 0): HCam => {
  const d = sub3(b, a);
  return {F, X: a[0], Y: a[1], Z: a[2], yaw: Math.atan2(d[0], d[2]) / D2R, pitch: -Math.atan2(d[1], Math.hypot(d[0], d[2])) / D2R, roll};
};
/** rung tay theo nhịp thở */
export const handheld = (c: HCam, f: number, amt = 1, hit = 0): HCam => {
  const br = Math.sin(f * 0.052);
  return {...c, yaw: (c.yaw ?? 0) + (nz(f * 0.021, 1) * 0.42 + br * 0.08) * amt + (rnd(f * 1.37) - 0.5) * 2.2 * hit, pitch: (c.pitch ?? 0) + (br * 0.3 + nz(f * 0.017, 4) * 0.22) * amt + (rnd(f * 2.11 + 3) - 0.5) * 1.8 * hit, roll: (c.roll ?? 0) + nz(f * 0.015, 7) * 0.5 * amt + (rnd(f * 0.93 + 7) - 0.5) * 2.4 * hit, Y: c.Y + br * 0.006 * amt};
};
export const cam = (a: V3, b: V3, F: number, f = 0, sh = 0.25, roll = 0, hit = 0): HCam => handheld(camLook(a, b, F, roll), f, sh, hit);

/* ───────────── ánh sáng ───────────── */
export type L3D = {p: V3; c: V3; r: number; /** đèn rọi: hướng + cos góc mép */ d?: V3; cut?: number};
/** chỉnh màu phim: sat 0..1.2 · con 0..1 (chữ S) · lift = đáy đen · gain = đỉnh trắng (0..1) */
export type Grade = {sat: number; con: number; lift: V3; gain: V3};
export type Env = {
  c: HCam; amb: V3; sky?: V3; L: L3D[]; fog: string; fd: number; fmax?: number; gr?: Grade;
  /** hệ số phản chiếu gương toàn cảnh: 1 = như vật liệu khai báo, < 1 = lì hơn và ánh rộng hơn */
  spec?: number;
  /** độ đậm bóng khe AO dò tia (mặc định 1) */
  aoK?: number;
  /** đèn thứ hai trở đi chỉ đổ bóng trong tầm này (m), luồng BMP */
  sh2?: number;
  /** độ sâu trường ảnh (chỉ luồng BMP): z = khoảng cách lấy nét (m), k = độ mờ, max = bán kính mờ lớn nhất (đơn vị khung 960) */
  dof?: {z: number; k: number; max?: number; near?: number};
  /** quầng sáng quanh nguồn sáng (chỉ luồng BMP) */
  bloom?: {k: number; th?: number};
};

export const useUid = () => `r${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
/** ma trận SVG dán hình 2D (gốc O, U sang phải, V LÊN trên · đơn vị mét) lên một mảnh nhỏ của mặt phẳng trong cảnh */
export const planeMx = (c: HCam, O: V3, U: V3, V: V3): string => {
  const a = pj(c, O), z = Math.max(0.05, depthOf(c, O)), h = Math.min(0.02, z * 0.02), u = pj(c, add3(O, U, h)), v = pj(c, add3(O, V, h));
  return `matrix(${((u[0] - a[0]) / h).toFixed(3)} ${((u[1] - a[1]) / h).toFixed(3)} ${((v[0] - a[0]) / h).toFixed(3)} ${((v[1] - a[1]) / h).toFixed(3)} ${f2(a[0])} ${f2(a[1])})`;
};
