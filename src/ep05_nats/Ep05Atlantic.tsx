/** TẬP #5 · SA BÀN BẮC ĐẠI TÂY DƯƠNG 3D (kế thừa cách dựng sa bàn của Ep04Map): mặt biển trải tới chân trời, lục địa là tấm có bề dày thật
 *  khoét theo đường bờ Natural Earth 1:50m, phép chiếu trụ đều (vĩ tuyến chuẩn 52°N). Hai ghim DVL, sợi cam nối theo cung vòng lớn.
 *  Toạ độ: rộng 6 m, gốc ở giữa, x sang đông, z lên bắc, y lên trên. */
import React from 'react';
import geo from './atlantic.json';
import {add3, clamp, depthOf, f1, f2, hx, lerp, mix3, pj, rnd, type HCam, type L3D, type V3} from '../core/CoreEng';
import {bump, emitMat, fbm, mixc, mulc, n3, plainMat, setc, sstep, type Mat, type Scn} from '../core/CoreRay';
import {C5, Stage, type StageP} from './Ep05Assets';
import {comet} from '../ep04_lostpilots/Ep04Map';

/* ═════════════ TOẠ ĐỘ ═════════════ */
const GW = geo.W, GH = geo.H;
export const AW = 6, AK = AW / GW, AD = GH * AK;
/** toạ độ ảnh (0..GW, 0..GH) → mét */
export const ap = (ax: number, ay: number, y = 0): V3 => [(ax - GW / 2) * AK, y, (GH / 2 - ay) * AK];
/** kinh độ, vĩ độ → toạ độ ảnh */
export const ll = (lon: number, lat: number): [number, number] => [(lon - geo.lon0) * Math.cos((geo.latc * Math.PI) / 180) * geo.k, (geo.lat1 - lat) * geo.k];
export const llP = (lon: number, lat: number, y = 0.04): V3 => { const [x, z] = ll(lon, lat); return ap(x, z, y); };
/** hai điểm mốc cùng mã DVL (toạ độ sân bay gần đó, làm tròn: minh hoạ vị trí, không phải toạ độ dẫn đường) */
export const DVL_ND: [number, number] = [-98.91, 48.11], DVL_FR: [number, number] = [0.16, 49.37];
export const PLACE = {devils: DVL_ND, deauville: DVL_FR, london: [-0.12, 51.5] as [number, number], paris: [2.35, 48.86] as [number, number], swanwick: [-1.27, 50.88] as [number, number], dublin: [-6.26, 53.35] as [number, number], manchester: [-2.24, 53.48] as [number, number], edinburgh: [-3.19, 55.95] as [number, number], amsterdam: [4.9, 52.37] as [number, number]};
/** cung vòng lớn giữa hai điểm (n đoạn), nhô cao theo khoảng cách: trả điểm 3D */
export const greatArc = (a: [number, number], b: [number, number], n = 40, y = 0.05, hk = 0.1): V3[] => {
  const v = ([lo, la]: [number, number]): V3 => { const p = (lo * Math.PI) / 180, q = (la * Math.PI) / 180; return [Math.cos(q) * Math.cos(p), Math.cos(q) * Math.sin(p), Math.sin(q)]; };
  const A = v(a), B = v(b), w = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1)), L = Math.hypot(...ll(...a).map((q, i) => q - ll(...b)[i])) * AK;
  return Array.from({length: n + 1}, (_, i) => {
    const t = i / n, s = Math.sin(w), ka = Math.sin((1 - t) * w) / s, kb = Math.sin(t * w) / s, P: V3 = [A[0] * ka + B[0] * kb, A[1] * ka + B[1] * kb, A[2] * ka + B[2] * kb];
    const lon = (Math.atan2(P[1], P[0]) * 180) / Math.PI, lat = (Math.atan2(P[2], Math.hypot(P[0], P[1])) * 180) / Math.PI;
    return add3(llP(lon, lat, y), [0, 4 * t * (1 - t) * L * hk, 0]);
  });
};

/* ═════════════ MẶT NẠ ĐẤT LIỀN ═════════════ */
const Q = 2, LW = Math.ceil(GW * Q), LH = Math.ceil(GH * Q);
let LAND: Uint8Array | null = null;
const land = () => {
  if (LAND) return LAND;
  const m = new Uint8Array(LW * LH);
  for (const p of geo.land) for (let y = 0; y < LH; y++) {
    const X: number[] = [], n = p.length / 2, Y = (y + 0.5) / Q;
    for (let i = 0, j = n - 1; i < n; j = i++) { const a = p[i * 2 + 1], b = p[j * 2 + 1]; if (a > Y !== b > Y) X.push((p[i * 2] + ((Y - a) / (b - a)) * (p[j * 2] - p[i * 2])) * Q); }
    X.sort((a, b) => a - b);
    for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, Math.ceil(X[i] - 0.5)); x < Math.min(LW, X[i + 1] - 0.5); x++) m[y * LW + x] ^= 1;
  }
  LAND = m;
  return m;
};
const hole = (u: number, v: number) => land()[Math.max(0, Math.min(LH - 1, Math.floor((1 - v) * LH))) * LW + Math.max(0, Math.min(LW - 1, Math.floor(u * LW)))] === 0;
/** khoảng cách tới bờ gần nhất (ước lượng nhanh theo lưới thô): dùng tô dải nước nông ven bờ */
let NEAR: Float32Array | null = null;
const NS = 6, NW = Math.ceil(GW / NS), NH = Math.ceil(GH / NS);
const near = () => {
  if (NEAR) return NEAR;
  const L = land(), a = new Float32Array(NW * NH);
  for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) a[j * NW + i] = L[Math.min(LH - 1, j * NS * Q) * LW + Math.min(LW - 1, i * NS * Q)];
  for (let pass = 0; pass < 4; pass++) { const b = new Float32Array(a); for (let j = 1; j < NH - 1; j++) for (let i = 1; i < NW - 1; i++) { const k = j * NW + i; b[k] = Math.max(a[k], 0.82 * Math.max(a[k - 1], a[k + 1], a[k - NW], a[k + NW])); } a.set(b); }
  NEAR = a;
  return a;
};
const nearAt = (x: number, z: number) => { const i = Math.floor((x / AK + GW / 2) / NS), j = Math.floor((GH / 2 - z / AK) / NS); if (i < 0 || j < 0 || i >= NW || j >= NH) return 0; return near()[j * NW + i]; };

/* ═════════════ VẬT LIỆU ═════════════ */
export type Glow = {x: number; z: number; k: number; r?: number; c?: readonly number[]};
const WARM = hx('#FFD7A0');
const glowAt = (h: {x: number; z: number; em: number}, G: Glow[], set: (c: readonly number[], k: number) => void) => {
  let e = 0, r = 0, g = 0, b = 0;
  for (const l of G) { const R = l.r ?? 0.05, d = ((h.x - l.x) ** 2 + (h.z - l.z) ** 2) / (R * R); if (d > 6) continue; const w = l.k * (0.6 * Math.exp(-d * 1.5) + 0.5 * Math.exp(-d * 12)), c = l.c ?? WARM; e += w; r += c[0] * w; g += c[1] * w; b += c[2] * w; }
  if (e > 0.004) set([r / e, g / e, b / e], Math.min(0.92, e));
};
const terrain = (G: Glow[]): Mat => (h) => {
  const r = fbm(h.x * 6, 3, h.z * 6), hi = sstep(0.55, 0.8, fbm(h.x * 2.2 + 4, 1, h.z * 2.2)), north = sstep(0.6, 1.2, h.z);
  setc(h, [50, 62, 76], 0.84 + 0.32 * r);
  mixc(h, [78, 84, 92], 0.45 * hi); mixc(h, [132, 142, 156], 0.55 * north * sstep(0.5, 0.75, r)); // ice/tundra toward the north
  bump(h, 34, 0.08 + 0.3 * hi); bump(h, 110, 0.05);
  h.gk = 0.05; h.gl = 0.02;
  glowAt(h, G, (c, k) => { mixc(h, c, k); h.em = Math.max(h.em, k * 0.85); });
};
const EDGE: Mat = (h) => { setc(h, [70, 82, 98], 0.86 + 0.24 * n3(h.x * 60, h.y * 300, h.z * 60)); h.gk = 0.05; };
/** mặt biển: xanh đêm, gợn sóng nhỏ tần số cao, dải nước nông ven bờ sáng hơn một chút */
const ocean: Mat = (h) => {
  const s = nearAt(h.x, h.z), w = fbm(h.x * 1.4, 0.5, h.z * 1.4);
  setc(h, [16, 30, 48], 0.86 + 0.24 * w); mixc(h, [34, 58, 80], 0.5 * s);
  bump(h, 240, 0.06); bump(h, 60, 0.05);
  h.gl = 0.16; h.gp = 30; h.gk = 0.04; h.rf = 0.08;
};
export type SeaO = {glow?: Glow[]; th?: number; y?: number};
/** biển vô tận + tấm lục địa dày th */
export const atlantic = (S: Scn, o: SeaO = {}) => {
  const y = o.y ?? 0.03, th = o.th ?? 0.03, n = Math.max(2, Math.round(th / 0.005)), O: V3 = [-AW / 2, y, -AD / 2];
  S.quad([-60, 0, -60], [120, 0, 0], [0, 0, 120], [0, 1, 0], ocean, {id: 'sea', ao: false});
  S.quad(O, [AW, 0, 0], [0, 0, AD], [0, 1, 0], terrain(o.glow ?? []), {id: 'land', hole, ao: false});
  for (let i = 1; i <= n; i++) S.quad([O[0], y - (th * i) / n, O[2]], [AW, 0, 0], [0, 0, AD], [0, 1, 0], EDGE, {hole, ao: false, two: true});
};
/** cột ghim: đế kim loại + thân tự sáng màu cam (chỉ dùng cho điểm lệch dữ liệu), cao H */
const RING = plainMat('#707A88', 0.24, 16, {n: 0.14, fr: 30, grit: 0.05});
export const pinPost = (S: Scn, lonlat: [number, number], k: number, H = 0.32, col: string = C5.box) => {
  const p = llP(lonlat[0], lonlat[1], 0.03);
  S.grp(RING, {o: p}); S.cyl(p, 0.012, 0.03, 0.028, undefined, 0.003);
  if (k > 0.02) { S.grp(emitMat(col, 0.6 + 0.4 * k), {cast: false, ao: 0}); S.cyl(add3(p, [0, 0.01, 0]), Math.max(0.01, H * k), 0.007, 0.004, undefined, 0.002); S.ell(add3(p, [0, 0.01 + H * k, 0]), 0.012 * (0.6 + 0.4 * k)); }
};
export const glowOf = (lonlat: [number, number], k: number, r = 0.05, col?: string): Glow => { const p = llP(lonlat[0], lonlat[1]); return {x: p[0], z: p[2], k, r, c: col ? hx(col) : undefined}; };

/* ═════════════ LỚP VECTOR ═════════════ */
/** đường bờ, neo theo mặt tấm */
export const Coast: React.FC<{c: HCam; y?: number; col?: string; k?: number; w?: number}> = ({c, y = 0.03, col = '#C9D8EE', k = 0.5, w = 1}) => {
  const d = geo.land.map((p) => { let s = '', pen = false, closed = true; for (let i = 0; i < p.length; i += 2) { const q = ap(p[i], p[i + 1], y), v = pj(c, q); if (depthOf(c, q) < 0.05 || !inView(v)) { pen = false; closed = false; continue; } s += `${pen ? 'L' : 'M'}${f1(v[0])} ${f1(v[1])}`; pen = true; } return s.includes('L') ? s + (closed ? 'Z' : '') : ''; }).join('');
  return <path d={d} fill="none" stroke={col} strokeOpacity={f2(k)} strokeWidth={w} strokeLinejoin="round" />;
};
/** điểm chiếu còn trong vùng vẽ hợp lý (bỏ điểm sát máy quay cho toạ độ khổng lồ) */
const inView = (v: [number, number]) => v[0] > -2000 && v[0] < 2960 && v[1] > -2000 && v[1] < 2540;
/** lưới kinh vĩ mờ trên mặt biển */
export const Graticule: React.FC<{c: HCam; k?: number}> = ({c, k = 0.18}) => {
  const L: string[] = [];
  for (let lon = -110; lon <= 10; lon += 10) { let s = ''; for (let la = 36; la <= 70; la += 2) { const q = llP(lon, la, 0.001); const v = pj(c, q); if (depthOf(c, q) < 0.05 || !inView(v)) { L.push(s); s = ''; continue; } s += `${s ? 'L' : 'M'}${f1(v[0])} ${f1(v[1])}`; } L.push(s); }
  for (let la = 40; la <= 70; la += 10) { let s = ''; for (let lon = -112; lon <= 8; lon += 4) { const q = llP(lon, la, 0.001); const v = pj(c, q); if (depthOf(c, q) < 0.05 || !inView(v)) { L.push(s); s = ''; continue; } s += `${s ? 'L' : 'M'}${f1(v[0])} ${f1(v[1])}`; } L.push(s); }
  return <path d={L.filter((q) => q.includes('L')).join('') || 'M0 0'} fill="none" stroke="#7F9CC2" strokeOpacity={f2(k)} strokeWidth={0.7} />;
};
/** sợi sáng chạy dọc các điểm 3D: vẽ dần theo draw 0..1, xung sáng phát lặp */
export const Thread: React.FC<{c: HCam; pts: V3[]; f: number; draw: number; col?: string; w?: number; pulse?: number}> = ({c, pts, f, draw, col = C5.box, w = 2.4, pulse = 1}) => {
  if (draw <= 0.01 || pts.some((p) => depthOf(c, p) < 0.05)) return null;
  const P = pts.map((p) => pj(c, p)), n = Math.max(2, Math.ceil(P.length * clamp(draw))), d = `M${P.slice(0, n).map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}`;
  const pulses = draw >= 1 && pulse > 0 ? [0, 1].map((i) => { const t = ((f / 52 + i / 2) % 1), [dd, q] = comet(P, t, 0.16), o = Math.min(1, t * 8, (1 - t) * 8); return <g key={i} opacity={f2(o * pulse)}><path d={dd} stroke="#FFE7D6" strokeWidth={f1(w * 1.3)} /><circle cx={f1(q[0])} cy={f1(q[1])} r={f1(w * 2.6)} fill={col} opacity={0.3} /><circle cx={f1(q[0])} cy={f1(q[1])} r={f1(w * 1.2)} fill="#FFF1E4" /></g>; }) : null;
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={col} strokeWidth={f1(w * 4.5)} strokeOpacity={0.18} /><path d={d} stroke={col} strokeWidth={w} />{pulses}</g>;
};
/** chấm máy bay vẫn bay (minh hoạ): mỗi chấm một đường thẳng ngẫu nhiên qua vùng quanh tâm */
export const Traffic: React.FC<{c: HCam; f: number; ctr: [number, number]; n?: number; R?: number; col?: string; k?: number}> = ({c, f, ctr, n = 90, R = 7, col = C5.green, k = 1}) => {
  if (k <= 0.01) return null;
  const T: string[] = [], D: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const a = rnd(i * 3.7) * Math.PI * 2, r0 = R * (0.2 + 0.8 * rnd(i * 5.1)), u = ((f * (0.0016 + 0.0014 * rnd(i * 2.2)) + rnd(i * 9.7)) % 1) * 2 - 1, L = R * 1.1;
    const cx = ctr[0] + r0 * Math.cos(a) * 0.5, cy = ctr[1] + r0 * Math.sin(a) * 0.35, dx = Math.cos(a + 1.3) * L, dy = Math.sin(a + 1.3) * L * 0.6;
    const p0 = llP(cx + dx * u, cy + dy * u, 0.05), p1 = llP(cx + dx * (u - 0.06), cy + dy * (u - 0.06), 0.05);
    if (depthOf(c, p0) < 0.05) continue;
    const q = pj(c, p0), w = pj(c, p1);
    if (q[0] < -20 || q[0] > 980 || q[1] < -20 || q[1] > 560) continue;
    T.push(`M${f1(w[0])} ${f1(w[1])}L${f1(q[0])} ${f1(q[1])}`);
    D.push(<circle key={i} cx={f1(q[0])} cy={f1(q[1])} r={2} />);
  }
  return <g opacity={f2(k)}><path d={T.join('')} stroke={col} strokeWidth={1.4} strokeOpacity={0.45} strokeLinecap="round" fill="none" /><g fill={col}>{D}</g></g>;
};

/* ═════════════ SÂN KHẤU ═════════════ */
export const seaLights = (k = 1): L3D[] => [{p: [-3.6, 3.4, -2.8], c: [1.45 * k, 1.45 * k, 1.5 * k], r: 5.2}, {p: [3.4, 2.2, 3.4], c: [0.55 * k, 0.8 * k, 1.3 * k], r: 4.6}, {p: [0.8, 3.0, -4.6], c: [0.22 * k, 0.25 * k, 0.32 * k], r: 6.5}];
export const SeaStage: React.FC<Omit<StageP, 'L' | 'build'> & {L?: L3D[]; build?: (S: Scn) => void; sea?: SeaO}> = ({L, build, sea, ...r}) => (
  <Stage fd={7} fmax={0.9} fog="#0D1626" amb={[0.1, 0.112, 0.14]} sky={[0.05, 0.06, 0.08]} L={L ?? seaLights()} shN={1} {...r} build={(S) => { atlantic(S, sea); build?.(S); }} />
);
export {lerp, mix3, mulc};
