/** TẬP #4 · SA BÀN NƯỚC MỸ 3D: tấm bản đồ có bề dày thật (khoét theo đường bờ us-atlas, phép chiếu Albers), nền bàn có bóng tiếp xúc,
 *  đế kim loại + cột sáng ở 11 crew base, quầng sáng thành phố ngấm vào mặt đất, đường bay vòm, hai tầng SYSTEM / REALITY.
 *  Toạ độ: rộng 4 m, gốc ở giữa, x sang đông, z lên bắc, y lên trên. */
import React from 'react';
import geo from './usgeo.json';
import {ID, add3, clamp, depthOf, ez, f1, f2, hx, lerp, mix3, pj, rnd, sm, type HCam, type L3D, type V3} from '../core/CoreEng';
import {bump, emitMat, fbm, mixc, mulc, n3, plainMat, setc, sstep, type Hit, type Mat, type Scn} from '../core/CoreRay';
import {C4, Stage, type StageP} from './Ep04Assets';

/* ═════════════ TOẠ ĐỘ ═════════════ */
const GW = 975, GH = 610;
export const MW = 4, MK = MW / GW, MD = GH * MK;
export const mp = (ax: number, ay: number, y = 0): V3 => [(ax - GW / 2) * MK, y, (GH / 2 - ay) * MK];
export type CityId = keyof typeof geo.city;
export const CITY = geo.city as Record<CityId, number[]>;
export const cityP = (id: CityId, y = 0): V3 => mp(CITY[id][0], CITY[id][1], y);
/** 11 crew base của Southwest cuối 2022 (Nashville tới 2024 mới thành base thứ 12) */
export const BASES: CityId[] = ['DEN', 'MDW', 'ATL', 'BWI', 'DAL', 'HOU', 'LAS', 'LAX', 'OAK', 'MCO', 'PHX'];
export const NAME: Partial<Record<CityId, string>> = {DEN: 'DENVER', MDW: 'CHICAGO MIDWAY', ATL: 'ATLANTA', BWI: 'BALTIMORE', DAL: 'DALLAS', HOU: 'HOUSTON', LAS: 'LAS VEGAS', LAX: 'LOS ANGELES', OAK: 'OAKLAND', MCO: 'ORLANDO', PHX: 'PHOENIX', BNA: 'NASHVILLE', TPA: 'TAMPA', SNA: 'ORANGE COUNTY'};
const ALL = Object.keys(CITY) as CityId[], CUT = ALL.indexOf('JFK' as CityId);
/** điểm bay kiểu Southwest / toàn bộ sân bay của cảnh dừng cất cánh toàn quốc */
export const SWA: CityId[] = ALL.slice(0, CUT), NATION: CityId[] = ALL;

/* ═════════════ MẶT NẠ ĐẤT LIỀN ═════════════ */
/** độ mịn mặt nạ: 3 ô trên một đơn vị us-atlas (1.4 mm), mép bờ không bậc thang ở cận cảnh */
const Q3 = 3, LW = GW * Q3, LH = GH * Q3;
let LAND: Uint8Array | null = null, SOFT: Float32Array | null = null;
const land = () => {
  if (LAND) return LAND;
  const m = new Uint8Array(LW * LH);
  for (const p of geo.land) for (let y = 0; y < LH; y++) {
    const X: number[] = [], n = p.length / 2, Y = (y + 0.5) / Q3;
    for (let i = 0, j = n - 1; i < n; j = i++) { const a = p[i * 2 + 1], b = p[j * 2 + 1]; if (a > Y !== b > Y) X.push((p[i * 2] + ((Y - a) / (b - a)) * (p[j * 2] - p[i * 2])) * Q3); }
    X.sort((a, b) => a - b);
    for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, Math.ceil(X[i] - 0.5)); x < Math.min(LW, X[i + 1] - 0.5); x++) m[y * LW + x] = 1;
  }
  LAND = m;
  return m;
};
/** bản nhoè 1/8 cỡ của mặt nạ (đệm 40 ô quanh rìa): bóng tiếp xúc mềm của tấm bản đồ xuống bàn */
const SP = 5, SW = Math.ceil(GW / SP) + 80, SH = Math.ceil(GH / SP) + 80;
const soft = () => {
  if (SOFT) return SOFT;
  const L = land();
  let a = new Float32Array(SW * SH);
  for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) { const x = (i - 40) * SP, y = (j - 40) * SP; a[j * SW + i] = x >= 0 && y >= 0 && x < GW && y < GH ? L[y * Q3 * LW + x * Q3] : 0; }
  for (let pass = 0; pass < 3; pass++) {
    const b = new Float32Array(SW * SH), R = 6;
    for (let j = 0; j < SH; j++) { let s = 0; for (let i = -R; i < SW; i++) { s += i + R < SW ? a[j * SW + i + R] : 0; if (i - R - 1 >= 0) s -= a[j * SW + i - R - 1]; if (i >= 0) b[j * SW + i] = s / (2 * R + 1); } }
    a = new Float32Array(SW * SH);
    for (let i = 0; i < SW; i++) { let s = 0; for (let j = -R; j < SH; j++) { s += j + R < SH ? b[(j + R) * SW + i] : 0; if (j - R - 1 >= 0) s -= b[(j - R - 1) * SW + i]; if (j >= 0) a[j * SW + i] = s / (2 * R + 1); } }
  }
  SOFT = a;
  return a;
};
const softAt = (x: number, z: number) => { const i = (x / MK + GW / 2) / SP + 40, j = (GH / 2 - z / MK) / SP + 40, a = Math.floor(i), b = Math.floor(j); if (a < 0 || b < 0 || a >= SW - 1 || b >= SH - 1) return 0; const s = soft(), u = i - a, v = j - b, k = b * SW + a; return (s[k] * (1 - u) + s[k + 1] * u) * (1 - v) + (s[k + SW] * (1 - u) + s[k + SW + 1] * u) * v; };
export const isLand4 = (ax: number, ay: number) => { const x = Math.floor(ax * Q3), y = Math.floor(ay * Q3); return x >= 0 && y >= 0 && x < LW && y < LH && land()[y * LW + x] === 1; };

/* ═════════════ VẬT LIỆU ═════════════ */
/** đèn thành phố: p = toạ độ mét, k = độ sáng 0..1, c = màu */
export type Lamp = {x: number; z: number; k: number; r?: number; c?: readonly number[]};
const ICE = hx('#CFE2FF'), BOXC = hx(C4.box);
export const lamp = (id: CityId, k: number, o: {r?: number; c?: string} = {}): Lamp => { const p = cityP(id); return {x: p[0], z: p[2], k, r: o.r, c: o.c ? hx(o.c) : undefined}; };
/** lưới tra nhanh đèn gần điểm chạm */
const grid = (Ls: Lamp[]) => {
  const N = 40, B: Lamp[][] = Array.from({length: N * N}, () => []), ix = (v: number) => Math.max(0, Math.min(N - 1, Math.floor((v + 2.4) / 4.8 * N)));
  for (const l of Ls) { if (l.k < 0.01) continue; const r = (l.r ?? 0.1) * 2.3; for (let a = ix(l.x - r); a <= ix(l.x + r); a++) for (let b = ix(l.z - r); b <= ix(l.z + r); b++) B[b * N + a].push(l); }
  return (x: number, z: number) => B[ix(z) * N + ix(x)];
};
const lit = (h: Hit, near: Lamp[]) => {
  let e = 0, r = 0, g = 0, b = 0;
  for (const l of near) { const R = l.r ?? 0.1, d = ((h.x - l.x) ** 2 + (h.z - l.z) ** 2) / (R * R); if (d > 5.3) continue; const w = l.k * (0.62 * Math.exp(-d * 1.6) + 0.5 * Math.exp(-d * 14)), c = l.c ?? ICE; e += w; r += c[0] * w; g += c[1] * w; b += c[2] * w; }
  if (e < 0.004) return;
  const k = Math.min(0.94, e);
  mixc(h, [r / e, g / e, b / e], k); h.em = Math.max(h.em, k * 0.9);
};
/** mặt đất THẬT: địa hình (núi phía tây gồ ghề, đồng bằng êm), sắc xanh xám */
const terrain = (near: (x: number, z: number) => Lamp[], tone = 1): Mat => (h) => {
  const w = sstep(0.1, -0.55, h.x) * sstep(-1.95, -1.6, h.x), ap = sstep(0.75, 1.0, h.x) * sstep(1.5, 1.2, h.x) * 0.45, r = fbm(h.x * 7, 3, h.z * 7);
  setc(h, [44, 56, 74], tone * (0.86 + 0.3 * r + 0.12 * (w + ap) * (n3(h.x * 26, 1, h.z * 26) - 0.5)));
  mixc(h, [66, 74, 84], 0.5 * (w + ap) * sstep(0.45, 0.8, r));
  bump(h, 30, 0.05 + 0.5 * w + 0.3 * ap); bump(h, 90, 0.04 + 0.16 * w);
  h.gk = 0.05; h.gl = 0.02;
  lit(h, near(h.x, h.z));
};
/** bản đồ của HỆ THỐNG: tấm kính mờ in lưới, phẳng tuyệt đối */
const system = (near: (x: number, z: number) => Lamp[], tr = 0.35): Mat => (h) => {
  const s = 0.1, u = Math.abs(((h.x / s) % 1 + 1) % 1 - 0.5), v = Math.abs(((h.z / s) % 1 + 1) % 1 - 0.5), ln = 0.5 - Math.max(u, v) < (h.fp * 0.75) / s ? 1 : 0;
  setc(h, [30, 52, 80], 1); if (ln) mixc(h, [96, 140, 190], 0.35);
  h.em = 0.26; h.tr = tr; h.gl = 0.06; h.gp = 12;
  lit(h, near(h.x, h.z)); if (h.em > 0.3) h.tr *= 0.35;
};
const EDGE: Mat = (h) => { setc(h, [84, 98, 120], 0.9 + 0.2 * n3(h.x * 60, h.y * 200, h.z * 60)); h.gk = 0.04; };
const EDGE_S: Mat = (h) => { setc(h, [104, 150, 200]); h.em = 0.45; h.tr = 0.2; };
const hole = (u: number, v: number) => land()[Math.max(0, Math.min(LH - 1, Math.floor((1 - v) * LH))) * LW + Math.max(0, Math.min(LW - 1, Math.floor(u * LW)))] === 0;
export type PlateO = {y?: number; kind?: 'real' | 'system'; lamps?: Lamp[]; id?: string; th?: number; tone?: number; tr?: number; off?: V3};
/** tấm nước Mỹ: mặt trên + các lớp mép xếp sát thành bề dày */
export const plate = (S: Scn, o: PlateO = {}) => {
  const y = o.y ?? 0.05, sys = o.kind === 'system', th = o.th ?? (sys ? 0.016 : 0.05), n = Math.max(2, Math.round(th / 0.0055)), O: V3 = add3([-MW / 2, y, -MD / 2], o.off ?? [0, 0, 0]);
  const near = grid(o.lamps ?? []), m = sys ? system(near, o.tr) : terrain(near, o.tone);
  S.quad(O, [MW, 0, 0], [0, 0, MD], [0, 1, 0], m, {id: o.id ?? 'us', hole, ao: false, two: sys});
  for (let i = 1; i <= n; i++) S.quad([O[0], y - (th * i) / n, O[2]], [MW, 0, 0], [0, 0, MD], [0, 1, 0], sys ? EDGE_S : EDGE, {hole, ao: false, two: true});
};
/** mặt bàn trải tới chân trời: bê tông sẫm, bóng tiếp xúc mềm dưới tấm bản đồ */
export const table = (S: Scn, o: {y?: number; sh?: number; warm?: number} = {}) => {
  const y = o.y ?? 0, k = o.sh ?? 1;
  S.quad([-60, y, -60], [120, 0, 0], [0, 0, 120], [0, 1, 0], (h) => {
    setc(h, [36, 45, 62], 0.84 + 0.22 * fbm(h.x * 1.3, 2, h.z * 1.3));
    mulc(h, 1 - 0.72 * k * sstep(0.04, 0.75, softAt(h.x - 0.05, h.z + 0.05)));
    h.gk = 0.05; h.gl = 0.05; h.gp = 10;
  }, {id: 'table', ao: false});
};
/** đế kim loại + lõi sáng của một crew base. k = độ sáng 0..1, h = chiều cao cột */
const RING = plainMat('#6C7683', 0.25, 16, {n: 0.14, fr: 30, grit: 0.05}), DEAD = plainMat('#2C323C', 0.05, 10, {n: 0.2, fr: 30, grit: 0.06});
export const basePost = (S: Scn, id: CityId, y: number, k: number, H = 0.5, col = '#DCE9FF') => {
  const p = cityP(id, y);
  S.grp(RING, {o: p}); S.cyl(p, 0.014, 0.036, 0.034, ID, 0.004).cyl(add3(p, [0, 0.008, 0]), 0.012, 0.022, 0.022, ID, 0.002, {cut: true});
  if (k > 0.03) { S.grp(emitMat(col, 0.55 + 0.45 * k), {cast: false, ao: 0}); S.cyl(add3(p, [0, 0.008, 0]), Math.max(0.01, H * k), 0.0085, 0.0045, ID, 0.003); }
  else { S.grp(DEAD, {o: p}); S.cyl(add3(p, [0, 0.006, 0]), 0.006, 0.02, 0.02, ID, 0.002); }
};

/* ═════════════ LỚP DÁN + ĐƯỜNG BAY (VECTOR) ═════════════ */
/** ranh giới bang + đường bờ, neo theo mặt tấm; đặt trong over[id] nên bị vật phía trước che */
export const Borders: React.FC<{c: HCam; y?: number; col?: string; k?: number; coast?: string; ck?: number; w?: number}> = ({c, y = 0.05, col = '#8FA6C6', k = 0.32, coast = '#C9D8EE', ck = 0.55, w = 0.8}) => {
  const path = (L: number[][], close: boolean) => L.map((p) => { let s = ''; for (let i = 0; i < p.length; i += 2) { const q = mp(p[i], p[i + 1], y); if (depthOf(c, q) < 0.05) return s; const v = pj(c, q); s += `${i ? 'L' : 'M'}${f1(v[0])} ${f1(v[1])}`; } return s + (close ? 'Z' : ''); }).join('');
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={path(geo.states, false)} stroke={col} strokeOpacity={f2(k)} strokeWidth={w} />
      <path d={path(geo.land, true)} stroke={coast} strokeOpacity={f2(ck)} strokeWidth={f1(w * 1.4)} />
    </g>
  );
};
/** vòm bay giữa hai điểm: n điểm, đỉnh cao theo khoảng cách */
export const arc = (a: V3, b: V3, n = 14, hk = 0.2): V3[] => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]); return Array.from({length: n + 1}, (_, i) => { const t = i / n, p = mix3(a, b, t); return [p[0], p[1] + 4 * t * (1 - t) * L * hk, p[2]] as V3; }); };
const near2 = (id: CityId, S: CityId[], n: number, sd: number) => S.filter((b) => b !== id).map((b) => ({b, d: Math.hypot(CITY[b][0] - CITY[id][0], CITY[b][1] - CITY[id][1]) * (0.75 + 0.6 * rnd(sd + S.indexOf(b) * 3.7))})).sort((p, q) => p.d - q.d).slice(0, n).map((q) => q.b);
const uniq = (R: [CityId, CityId][]) => { const seen = new Set<string>(); return R.filter(([a, b]) => { const k = [a, b].sort().join(); if (seen.has(k)) return false; seen.add(k); return true; }); };
/** mạng điểm-nối-điểm (minh hoạ): mỗi điểm bay nối vài điểm khác, không dồn về một trục */
export const ROUTES: [CityId, CityId][] = uniq(SWA.flatMap((id, i) => [...near2(id, SWA, 2, i * 7.1), ...near2(id, BASES, 2, i * 3.3 + 50)].map((b): [CityId, CityId] => [id, b])));
const BIG: CityId[] = ['JFK', 'EWR', 'ORD', 'DFW', 'IAH', 'SFO', 'MIA', 'IAD', 'SEA', 'MSP', 'DTW', 'CLT', 'SLC', 'PHL', 'BOS', ...BASES] as CityId[];
export const NROUTES: [CityId, CityId][] = uniq([...ROUTES, ...NATION.flatMap((id, i) => near2(id, BIG, 3, i * 5.9 + 9).map((b): [CityId, CityId] => [id, b])), ...BIG.flatMap((a, i) => BIG.filter((_, j) => j > i && rnd(i * 17 + j * 3.1) > 0.62).map((b): [CityId, CityId] => [a, b]))]);
type Q2 = readonly [number, number] | number[];
const onPoly = (P: Q2[], t: number): [number, number] => { const u = clamp(t) * (P.length - 1), j = Math.min(P.length - 2, Math.floor(u)), v = u - j; return [P[j][0] + (P[j + 1][0] - P[j][0]) * v, P[j][1] + (P[j + 1][1] - P[j][1]) * v]; };
/** xung sáng có đuôi chạy dọc một đường gấp khúc trên màn hình: t = vị trí đầu 0..1, L = độ dài đuôi. Trả [nét đuôi, đầu] để gộp nhiều xung vào một thẻ path */
export const comet = (P: Q2[], t: number, L = 0.14): [string, [number, number]] => { let d = ''; for (let i = 0; i <= 4; i++) { const q = onPoly(P, Math.max(0, t - L * (1 - i / 4))); d += `${i ? 'L' : 'M'}${f1(q[0])} ${f1(q[1])}`; } return [d, onPoly(P, t)]; };
/** xung sáng lặp lại dọc một đường 3D */
export const Pulse: React.FC<{c: HCam; pts: V3[]; f: number; at?: number; per?: number; n?: number; col?: string; r?: number; k?: number}> = ({c, pts, f, at = 0, per = 46, n = 2, col = '#FFF1E4', r = 3, k = 1}) => {
  if (k <= 0.02 || f < at || pts.some((p) => depthOf(c, p) < 0.1)) return null; const P = pts.map((p) => pj(c, p));
  return <g opacity={f2(k)} fill="none" strokeLinecap="round">{Array.from({length: n}, (_, i) => { const t = (((f - at) / per + i / n) % 1), [d, h] = comet(P, t, 0.2), o = Math.min(1, t * 8, (1 - t) * 8); return <g key={i} opacity={f2(o)}><path d={d} stroke={col} strokeWidth={r * 0.8} strokeOpacity={0.55} /><circle cx={f1(h[0])} cy={f1(h[1])} r={f1(r * 2.2)} fill={col} opacity={0.22} /><circle cx={f1(h[0])} cy={f1(h[1])} r={r} fill={col} /></g>; })}</g>;
};
/** vòng sóng lan trên mặt bản đồ quanh một sân bay (vòng tròn thật trong 3D nên bẹt theo phối cảnh) */
export const Ripple: React.FC<{c: HCam; p: V3; f: number; at?: number; out?: number; R?: number; per?: number; n?: number; col?: string; w?: number; k?: number}> = ({c, p, f, at = 0, out = 1e9, R = 0.2, per = 60, n = 2, col = C4.box, w = 1.8, k = 1}) => {
  const o = clamp((f - at) / 8) * (1 - clamp((f - out) / 8)) * k; if (o <= 0.02 || depthOf(c, p) < 0.3) return null;
  return <g fill="none" stroke={col} opacity={f2(o)}>{Array.from({length: n}, (_, i) => { const t = ((f - at) / per + i / n) % 1, r = R * (0.12 + 0.88 * (1 - (1 - t) * (1 - t))); let d = ''; for (let j = 0; j <= 20; j++) { const q = pj(c, [p[0] + r * Math.cos(j * 0.31416), p[1], p[2] + r * Math.sin(j * 0.31416)]); d += `${j ? 'L' : 'M'}${f1(q[0])} ${f1(q[1])}`; } return <path key={i} d={`${d}Z`} strokeWidth={f2(w * (1 - 0.6 * t))} strokeOpacity={f2((1 - t) * 0.9)} />; })}</g>;
};
/** cả mạng đường bay: on(route) → độ sáng 0..1. Hạt sáng chạy dọc vòm khi còn điện */
export const Net: React.FC<{c: HCam; f: number; y?: number; routes?: [CityId, CityId][]; on: (a: CityId, b: CityId, i: number) => number; col?: string; w?: number; k?: number; hk?: number; flow?: boolean}> = ({c, f, y = 0.06, routes = ROUTES, on, col = '#BFD6F7', w = 0.8, k = 0.5, hk = 0.16, flow = true}) => {
  const B: string[] = ['', '', '', ''], D: React.ReactNode[] = []; let TL = '';
  routes.forEach(([a, b], i) => {
    const o = clamp(on(a, b, i));
    if (o < 0.04) return;
    const P = arc(cityP(a, y), cityP(b, y), 9, hk);
    if (depthOf(c, P[0]) < 0.1 || depthOf(c, P[9]) < 0.1) return;
    B[Math.min(3, Math.floor(o * 4))] += `M${P.map((p) => { const q = pj(c, p); return `${f1(q[0])} ${f1(q[1])}`; }).join('L')}`;
    if (flow && i % 2 === 0) { const t = (f * (0.005 + 0.004 * rnd(i)) + rnd(i * 3.1)) % 1, [d, q] = comet(P.map((p) => pj(c, p)), t, 0.16); if (o > 0.14) TL += d; D.push(<circle key={i} cx={f1(q[0])} cy={f1(q[1])} r={1.5} opacity={f2(o)} />); }
  });
  return (<g fill="none" strokeLinecap="round">{B.map((d, i) => d && <path key={i} d={d} stroke={col} strokeWidth={w} strokeOpacity={f2(k * (0.25 + 0.25 * i))} />)}{TL && <path d={TL} stroke="#F4F8FF" strokeWidth={f2(w * 1.5)} strokeOpacity={f2(Math.min(0.6, k * 1.1))} />}<g fill="#F4F8FF">{D}</g></g>);
};
/** vệt sáng đứng của cột base (gradient dọc, luôn quay về máy) */
export const Beam: React.FC<{c: HCam; id: CityId; y?: number; k: number; H?: number; col?: string; r?: number}> = ({c, id, y = 0.06, k, H = 0.5, col = '#DCE9FF', r = 0.045}) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, ''), a = cityP(id, y), b = add3(a, [0, H * k * 1.25, 0]);
  if (k < 0.03 || depthOf(c, a) < 0.1) return null;
  const p = pj(c, a), q = pj(c, b), w = (c.F * r) / depthOf(c, a);
  return (
    <g>
      <linearGradient id={uid} gradientUnits="userSpaceOnUse" x1={0} y1={f1(p[1])} x2={0} y2={f1(q[1])}><stop offset="0" stopColor={col} stopOpacity={f2(0.5 * k)} /><stop offset="1" stopColor={col} stopOpacity={0} /></linearGradient>
      <path d={`M${f1(p[0] - w * 0.55)} ${f1(p[1])}L${f1(q[0] - w * 0.25)} ${f1(q[1])}H${f1(q[0] + w * 0.25)}L${f1(p[0] + w * 0.55)} ${f1(p[1])}Z`} fill={`url(#${uid})`} />
    </g>
  );
};

/* ═════════════ SÂN KHẤU SA BÀN ═════════════ */
/** key chếch trái phía trước, rim lạnh sau phải, fill yếu */
export const mapLights = (k = 1): L3D[] => [{p: [-3.4, 3.6, -2.6], c: [1.5 * k, 1.5 * k, 1.55 * k], r: 4.4}, {p: [3.2, 2.3, 3.6], c: [0.6 * k, 0.86 * k, 1.35 * k], r: 4.2}, {p: [1.2, 3.0, -4.4], c: [0.24 * k, 0.27 * k, 0.34 * k], r: 6}];
export const MapStage: React.FC<Omit<StageP, 'L' | 'build'> & {L?: L3D[]; dim?: number; build: (S: Scn) => void}> = ({L, dim = 1, build, ...r}) => <Stage fd={9} fmax={0.94} fog={C4.night} amb={[0.1 * dim, 0.112 * dim, 0.14 * dim]} sky={[0.05 * dim, 0.06 * dim, 0.08 * dim]} L={L ?? mapLights(dim)} shN={1} {...r} build={build} />;
export {ICE, BOXC, MD as MDEPTH, lerp, sm, ez};
