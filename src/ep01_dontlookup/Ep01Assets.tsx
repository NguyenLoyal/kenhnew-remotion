/** TẬP #1 — DON'T LOOK UP: kho mô hình 3D dùng chung, bầu trời, máy quay theo nhịp, nhãn kỹ thuật */
import React from 'react';
import {mark} from './Ep01Guide';
import {COND, DOCU, Film, SANS, docuCinemaEnv, rimMat, type Rim} from '../core/CoreKit';
import {Ray, emitMat, fbm, mixc, mulc, plainMat, setc, sstep, thin, n3, type Mat, type Scn} from '../core/CoreRay';
import {
  ID, add3, cam, clamp, cross3, depthOf, dot3, ez, f1, f2, hx, len3, lerp, loc, mix3, mul3, nrm3, pj, ramp, rnd, sub3,
  planeMx, type Fr, type Env, type HCam, type L3D, type V3,
} from '../core/CoreEng';
import {earth, isLand} from '../core/geo';
import {mannequin, type MannequinO} from '../core/MannequinBody';
import {cloudSea, contrail, skyDome, type World} from './Ep01World';
import data from './sentences_ep01.json';
import manifest from './audio_manifest.json';

/* ═════════════ THỜI GIAN: mọi mốc hình lấy từ mốc từ của giọng đọc ═════════════ */
type Sentence = {id: number; part: string; text: string; from: number; to: number; words: {w: string; f: number}[]};
export const SENT = data as unknown as Sentence[];
export const EP01_TOTAL: number = manifest.totalFrames;
export const PARTS = manifest.parts as {id: string; title: string; from: number; to: number}[];
/** frame câu i bắt đầu */
export const at = (i: number) => SENT[i].from;
/** frame tiếng `w` (so khớp phần đầu từ, không phân biệt hoa thường) vang lên trong câu i */
export const wf = (i: number, w: string, nth = 0): number => {
  const k = w.toLowerCase();
  const hit = SENT[i].words.filter((o) => o.w.toLowerCase().replace(/[^a-z0-9$'-]/g, '').startsWith(k));
  if (!hit[nth]) throw new Error(`Ep01: câu ${i} không có từ "${w}"`);
  return hit[nth].f;
};

/* ═════════════ BẢNG MÀU, ĐÈN, VẬT LIỆU ═════════════ */
export const RAY_H = 0.5;
/** độ mịn hàng quét khi cảnh bị thu nhỏ trong chuyển cảnh (undefined = RAY_H) */
export const RayQ = React.createContext<number | undefined>(undefined);
export const RIMS: Rim[] = [
  {col: DOCU.sky, d: [0.8, 0.45, 0.3], k: 0.7},
  {col: DOCU.amber, d: [-0.85, 0.4, 0.2], k: 0.55},
];
export const rm = (m: Mat) => rimMat(m, RIMS);
export const WHITE = rm(plainMat('#D7DFEA', 0.24, 20, {n: 0.1, fr: 9, grit: 0.05}));
export const STEEL = rm(plainMat('#8596B0', 0.45, 26, {n: 0.14, fr: 12, grit: 0.06}));
export const DARK = rm(plainMat('#2F3D57', 0.25, 20, {grit: 0.07}));
export const SLATE = rm(plainMat('#55657F', 0.2, 18, {n: 0.1, fr: 9, grit: 0.07}));
export const CONC = rm(plainMat('#7E8796', 0.03, 10, {n: 0.2, fr: 16, grit: 0.13}));
export const BRASS = rm(plainMat('#D9A441', 0.95, 34));
export const COPPER = rm(plainMat('#C77B45', 0.8, 30));
export const CY = emitMat('#4FD8F2', 1);
export const AM = emitMat('#F7B23B', 1);
export const RD = emitMat('#F0524F', 1);
export const GN = emitMat('#4ADE9F', 1);
export const m1 = (v: number) => ((v % 1) + 1) % 1;

export type At = (x: number, y: number, z: number) => V3;
export const place = (o: V3, F: Fr = ID, s = 1): At => (x, y, z) => loc(o, F, [x * s, y * s, z * s]);
/** hệ trục nhìn theo hướng d (trục f), u ngửa lên trời */
export const aimFr = (d: V3, up: V3 = [0, 1, 0]): Fr => {
  const f = nrm3(d);
  const l = nrm3(cross3(Math.abs(dot3(f, up)) > 0.985 ? [0, 0, 1] : up, f));
  return {l, u: cross3(f, l), f};
};
/** đổi trục để hình trụ, vòng nằm dọc theo f hoặc l */
export const alongF = (F: Fr): Fr => ({l: F.l, u: F.f, f: F.u});
export const alongL = (F: Fr): Fr => ({l: F.u, u: F.l, f: F.f});
/** xoay quanh trục đứng */
export const yawFr = (deg: number): Fr => {
  const a = (deg * Math.PI) / 180;
  return {l: [Math.cos(a), 0, -Math.sin(a)], u: [0, 1, 0], f: [Math.sin(a), 0, Math.cos(a)]};
};
export const azEl = (az: number, el: number): V3 => {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
};

/* ═════════════ MÁY QUAY THEO NHỊP ═════════════ */
/** mỗi góc: từ frame `at`, mắt e0→e1, điểm nhìn a0→a1, tiêu cự F0→F1 */
export type Cut = {at: number; e: [V3, V3]; a: [V3, V3]; F: [number, number]};
export const cutCam = (f: number, end: number, cuts: Cut[], sh = 0.1): HCam => {
  let i = 0;
  while (i + 1 < cuts.length && f >= cuts[i + 1].at) i++;
  const c = cuts[i];
  const t = clamp((f - c.at) / Math.max(1, (cuts[i + 1]?.at ?? end) - c.at), 0, 1.15);
  const k = 0.45 * t + 0.55 * ez(clamp(t));
  return cam(mix3(c.e[0], c.e[1], k), mix3(c.a[0], c.a[1], k), lerp(c.F[0], c.F[1], k), f, sh);
};

/* ═════════════ NỀN TRỜI + SÂN KHẤU ═════════════ */
export type SkyKind = 'dusk' | 'night' | 'space' | 'studio' | 'day';
const SKIES: Record<SkyKind, [string, string, string]> = {
  dusk: ['#0F1E3D', '#3B5580', '#B8957C'],
  night: ['#0B1430', '#1B2F57', '#3F6390'],
  space: ['#0A1124', '#0F1A33', '#14233F'],
  studio: ['#14203A', '#1B2B4A', '#223657'],
  day: ['#2A4F7E', '#6C93BC', '#E3C59C'],
};
/** khung nhìn suy từ máy quay: cx = 270 là bản dọc 540×960, còn lại là 960×540 */
export const viewOf = (c: HCam): [number, number] => ((c.cx ?? 480) < 400 ? [540, 960] : [960, 540]);
const horizonY = (c: HCam, kind: SkyKind) => {
  const yaw = ((c.yaw ?? 0) * Math.PI) / 180;
  const far: V3 = [c.X + Math.sin(yaw) * 1e4, c.Y, c.Z + Math.cos(yaw) * 1e4];
  return kind === 'space' || kind === 'studio' || depthOf(c, far) < 1 ? viewOf(c)[1] : clamp(pj(c, far)[1], -300, 1400);
};
/** Tia không trúng gì vẫn tô kín màu sương, nên trời là một tấm phông tự sáng đặt xa, vuông góc máy quay (mép vật thể nhờ vậy vẫn mượt) */
const SKY_D = 400;
const skyWall = (S: Scn, c: HCam, kind: SkyKind, env: Env) => {
  const a = ((c.yaw ?? 0) * Math.PI) / 180, p = ((c.pitch ?? 0) * Math.PI) / 180;
  const R: V3 = [Math.cos(a), 0, -Math.sin(a)];
  const U: V3 = [Math.sin(a) * Math.sin(p), Math.cos(p), Math.cos(a) * Math.sin(p)];
  const W: V3 = [Math.sin(a) * Math.cos(p), -Math.sin(p), Math.cos(a) * Math.cos(p)];
  const vh = viewOf(c)[1], m = SKY_D / c.F, w = 620 * m, h = (vh / 2 + 150 + Math.abs((c.cy ?? 270) - vh / 2)) * m, sp = vh + 80;
  const O = add3([c.X, c.Y, c.Z], W, SKY_D);
  const hy = horizonY(c, kind), [A, B, D] = SKIES[kind].map(hx);
  const q = Math.min(env.fmax ?? 0.96, 1 - Math.exp(-SKY_D / env.fd)) * 0.3, fog = hx(env.fog);
  S.quad(add3(add3(O, R, -w), U, -h), mul3(R, 2 * w), mul3(U, 2 * h), mul3(W, -1), (t) => {
    const y = (c.cy ?? 270) - ((t.x - O[0]) * U[0] + (t.y - O[1]) * U[1] + (t.z - O[2]) * U[2]) / m;
    const k = clamp((y - hy + sp) / sp);
    const i = k < 0.62 ? k / 0.62 : (k - 0.62) / 0.38, P = k < 0.62 ? A : B, Q = k < 0.62 ? B : D;
    t.r = (P[0] + (Q[0] - P[0]) * i - fog[0] * q) / (1 - q);
    t.g = (P[1] + (Q[1] - P[1]) * i - fog[1] * q) / (1 - q);
    t.b = (P[2] + (Q[2] - P[2]) * i - fog[2] * q) / (1 - q);
    t.em = 1;
  }, {id: 'sky', ao: false, two: true});
};
const Stars: React.FC<{c: HCam; kind: SkyKind; spin?: number; count?: number}> = ({c, kind, spin = 0, count}) => {
  const flat = kind === 'space', [vw, vh] = viewOf(c);
  const hy = horizonY(c, kind);
  const n = count ?? (flat ? 520 : kind === 'night' ? 420 : kind === 'dusk' ? 110 : 0);
  return (
    <g>
      {Array.from({length: n}, (_, i) => {
        const y = flat ? rnd(i * 2.7) * 2 - 1 : 0.06 + rnd(i * 2.7) * 0.94;
        const th = rnd(i * 5.3) * Math.PI * 2;
        const r = Math.sqrt(1 - y * y);
        let v: V3 = [Math.cos(th) * r, y, Math.sin(th) * r];
        if (spin) {
          // trời quay quanh trục cực nghiêng 33° (vĩ độ San Diego)
          const ax: V3 = [0, 0.545, -0.839];
          const cs = Math.cos(spin), sn = Math.sin(spin);
          v = add3(add3(mul3(v, cs), cross3(ax, v), sn), ax, dot3(ax, v) * (1 - cs));
        }
        const p = add3([c.X, c.Y, c.Z], v, 900);
        if (depthOf(c, p) < 60) return null;
        const q = pj(c, p);
        if (q[0] < -4 || q[0] > vw + 4 || q[1] < -4 || q[1] > Math.min(vh + 4, hy - 60)) return null;
        const s = rnd(i * 9.1);
        return <circle key={i} cx={f1(q[0])} cy={f1(q[1])} r={f2(0.5 + s * s * 1.1)} fill={s > 0.8 ? '#FFE3B8' : '#C9DBF5'} opacity={f2(0.25 + 0.6 * s)} />;
      })}
    </g>
  );
};
const FOGS: Record<SkyKind, string> = {dusk: '#55617F', night: '#2A4468', space: '#111C36', studio: '#1D2D4D', day: '#A8B4C4'};

const LIGHTS: Record<SkyKind, {amb: V3; L: L3D[]}> = {
  dusk: {amb: [0.3, 0.32, 0.4], L: [{p: [-7, 6, -5], c: [1.5, 1.1, 0.72], r: 13}, {p: [7, 5, 3], c: [0.28, 0.62, 0.95], r: 11}]},
  night: {amb: [0.24, 0.28, 0.38], L: [{p: [-6, 7, -6], c: [0.85, 0.95, 1.2], r: 13}, {p: [6, 4, 3], c: [0.95, 0.66, 0.34], r: 8}]},
  space: {amb: [0.26, 0.3, 0.38], L: [{p: [-6, 5, -7], c: [1.55, 1.35, 1.1], r: 12}, {p: [7, 1, 3], c: [0.2, 0.75, 1.1], r: 10}]},
  studio: {amb: [0.3, 0.34, 0.42], L: [{p: [-4.5, 6.5, -5], c: [1.6, 1.32, 1.0], r: 11}, {p: [6, 4, 1], c: [0.25, 0.72, 1.0], r: 9}]},
  day: {amb: [0.4, 0.42, 0.46], L: [{p: [-7, 9, -6], c: [1.6, 1.35, 1.05], r: 16}, {p: [7, 4, 2], c: [0.3, 0.5, 0.75], r: 10}]},
};
/** Khung cảnh chuẩn DOCU_CINEMA: trời → lớp dưới → tia → lớp trên */
export const Stage: React.FC<{
  f: number;
  c: HCam;
  kind?: SkyKind;
  /** cảnh ngoài trời liền mạch tới chân trời (thay kind) */
  w?: World;
  L?: L3D[];
  amb?: V3;
  fd?: number;
  spin?: number;
  build: (S: Scn) => void;
  under?: React.ReactNode;
  /** địa cầu có quầng khí quyển: [tâm, bán kính] */
  atmo?: [V3, number];
  over?: Record<string, React.ReactNode>;
  children?: React.ReactNode;
}> = ({f, c, kind = 'studio', w, L, amb, fd = 60, spin, build, under, atmo, over, children}) => {
  const q = React.useContext(RayQ), [vw, vh] = viewOf(c);
  const env = w ? docuCinemaEnv(c, {fd: w.fd * 5, fog: w.hor, fmax: 0.9, amb: amb ?? w.amb, L: L ?? w.L}) : docuCinemaEnv(c, {fd, fog: FOGS[kind], amb: amb ?? LIGHTS[kind].amb, L: L ?? LIGHTS[kind].L});
  return (
  <Film f={f} bg={DOCU.night} viewSize={[vw, vh]}>
    <Ray
      box={vw < vh ? [-9, -3, vw + 9, vh + 3] : undefined}
      e={env}
      h={q ?? RAY_H}
      build={(S) => {
        S.shN = 1;
        if (w) skyDome(S, c, w); else skyWall(S, c, kind, env);
        build(S);
      }}
      over={{sky: <><Stars c={c} kind={w ? 'dusk' : kind} spin={spin} count={w?.stars} />{atmo && <Atmo c={c} C={atmo[0]} R={atmo[1]} />}{under}</>, ...over}}
    />
    {children}
  </Film>
  );
};

/* ═════════════ NHÃN KỸ THUẬT ═════════════ */
/** chữ neo giữa một điểm trong cảnh */
export const Tag: React.FC<{c: HCam; p: V3; f: number; at: number; out?: number; text: string; col?: string; size?: number; dy?: number}> = ({c, p, f, at: a, out = 1e9, text, col = DOCU.ink, size = 15, dy = 0}) => {
  const k = Math.min(ez((f - a) / 12), 1 - ramp(f, out, 9));
  if (k <= 0.005 || depthOf(c, p) < 0.2) return null;
  mark('tag', f, a);
  const [x, y] = pj(c, p);
  const w = text.length * (size * 0.68 + 1) + 20;
  return (
    <g opacity={f2(k)} transform={`translate(${f1(x)} ${f1(y + dy + 8 * (1 - k))})`}>
      <rect x={f1(-w / 2)} y={f1(-size * 0.95)} width={f1(w)} height={f1(size * 1.72)} rx={3} fill="#0F172A" opacity={0.82} />
      <rect x={f1(-w / 2)} y={f1(-size * 0.95)} width={2.4} height={f1(size * 1.72)} fill={col} />
      <text y={f1(size * 0.28)} textAnchor="middle" fontFamily={SANS} fontSize={size} fontWeight={700} letterSpacing={1} fill={DOCU.ink}>
        {text}
      </text>
    </g>
  );
};
/** số liệu lớn đặt ở vùng trống của khung hình */
export const BigStat: React.FC<{f: number; at: number; out?: number; x: number; y: number; big: string; small: string; col?: string; anchor?: 'start' | 'end'}> = ({f, at: a, out = 1e9, x, y, big, small, col = DOCU.cyan, anchor = 'start'}) => {
  const k = Math.min(ez((f - a) / 16), 1 - ramp(f, out, 10));
  if (k <= 0.005) return null;
  const s = anchor === 'start' ? 1 : -1;
  return (
    <g opacity={f2(k)} transform={`translate(${f1(x - s * 14 * (1 - k))} ${y})`} textAnchor={anchor}>
      <rect x={s > 0 ? -14 : 11.6} y={-44} width={2.4} height={f1(68 * k)} fill={col} />
      <text fontFamily={COND} fontSize={52} fontWeight={700} fill={DOCU.ink}>{big}</text>
      <text y={22} fontFamily={SANS} fontSize={14} fontWeight={700} letterSpacing={1.6} fill={col}>{small}</text>
    </g>
  );
};
/** thẻ chương gọn, không che cảnh */
export const Chapter: React.FC<{f: number; from: number; to: number; no: string; title: string}> = ({f, from, to, no, title}) => {
  const k = Math.min(ez((f - from - 4) / 18), 1 - ramp(f, to - 12, 12));
  if (k <= 0.005) return null;
  return (
    <g opacity={f2(k)} transform={`translate(${f1(64 - 18 * (1 - k))} 430)`}>
      <text fontFamily={SANS} fontSize={15} fontWeight={700} letterSpacing={3} fill={DOCU.amber}>{no}</text>
      <rect y={10} width={f1(210 * k)} height={2} fill={DOCU.amber} />
      <text y={52} fontFamily={COND} fontSize={40} fontWeight={700} letterSpacing={0.5} fill={DOCU.ink}>{title}</text>
    </g>
  );
};

/* ═════════════ TÍN HIỆU ═════════════ */
/** gói dữ liệu chạy dọc đường gấp khúc; ph = pha 0..1, reach = đầu dòng đã tới đâu */
export const packets = (S: Scn, pts: V3[], n: number, ph: number, m: Mat, size: number, reach = 1) => {
  const seg = pts.slice(1).map((p, i) => len3(sub3(p, pts[i])));
  const T = seg.reduce((a, b) => a + b, 0);
  S.grp(m, {cast: false, ao: 0});
  for (let i = 0; i < n; i++) {
    const u = m1(ph + i / n);
    if (u > reach) continue;
    let d = u * T, j = 0;
    while (j < seg.length - 1 && d > seg[j]) d -= seg[j++];
    const dir = nrm3(sub3(pts[j + 1], pts[j]));
    const e = clamp(Math.min(u, 1 - u) * 14, 0.15, 1);
    S.box(add3(pts[j], dir, d), [size * 0.55 * e, size * 0.55 * e, size * 1.5 * e], size * 0.2, aimFr(dir));
  }
};
/** tia mảnh + gói dữ liệu */
export const beam = (S: Scn, a: V3, b: V3, o: {k?: number; col: string; m: Mat; n?: number; ph: number; r?: number; size?: number}) => {
  const k = clamp(o.k ?? 1);
  if (k < 0.01) return;
  const e = mix3(a, b, k);
  S.grp(emitMat(o.col, 0.75), {cast: false, ao: 0});
  S.cap(a, e, o.r ?? 0.008);
  if (o.n) packets(S, [a, e], o.n, o.ph, o.m, o.size ?? 0.04);
};
/** mưa sóng: vệt sáng rơi song song trong hộp */
export const rain = (S: Scn, lo: V3, hi: V3, n: number, t: number, m: Mat, dir: V3 = [0, -1, 0], len = 0.16, r = 0.007) => {
  S.grp(m, {cast: false, ao: 0});
  const d = nrm3(dir);
  const H = hi[1] - lo[1];
  for (let i = 0; i < n; i++) {
    const u = m1(rnd(i * 3.1) + t * (0.8 + 0.4 * rnd(i)));
    const y = hi[1] - u * H;
    const x = lerp(lo[0], hi[0], rnd(i * 7.3)) + (d[0] / -d[1]) * u * H;
    const z = lerp(lo[2], hi[2], rnd(i * 11.9)) + (d[2] / -d[1]) * u * H;
    const L = len * clamp(Math.min(u, 1 - u) * 10);
    if (L > 0.01) S.cap([x, y, z], add3([x, y, z], d, L), r * 0.5, r);
  }
};

/* ═════════════ 1 · CHẢO THU SÂN THƯỢNG $800 ═════════════ */
export type Rig = {
  p: V3;
  /** hướng ngắm: 0° = ra xa máy quay (+z) */
  az: number;
  el: number;
  s?: number;
  /** độ tách trục 0 (ráp xong) … 1 */
  ex?: [number, number, number];
  /** hiện: đế, mô-tơ, chảo, thẻ thu */
  show?: [number, number, number, number];
  /** chân ba gọn theo ảnh chụp thật, cho cảnh có người đứng sát sau chảo */
  tri?: boolean;
};
/** điểm neo của bộ chảo, dùng chung cho hình và nhãn */
export const rigPts = (o: Rig) => {
  const s = o.s ?? 1;
  const [em, ed, ec] = o.ex ?? [0, 0, 0];
  const mast = add3(o.p, [0, 1.12 * s, 0]);
  const motor = add3(o.p, [0, (1.27 + 0.42 * em) * s, 0]);
  const B = aimFr(azEl(o.az, o.el));
  const dish = add3(add3(o.p, [0, (1.42 + 0.42 * em + 0.5 * ed) * s, 0]), B.f, (0.3 + 0.1 * ed) * s);
  const card = add3(o.p, [(0.95 + 0.25 * ec) * s, (0.16 + 0.75 * ec) * s, (-0.35 - 0.1 * ec) * s]);
  return {mast, motor, dish, card, B, lnb: loc(dish, B, [0, -0.27 * s, 0.66 * s])};
};
/** mặt chảo parabol mỏng, mở về phía B.f */
export const reflector = (S: Scn, c: V3, B: Fr, r: number, m: Mat = WHITE) => {
  S.grp(m, {o: c, F: B});
  // chỏm cầu (khoảng cách chính xác nên thành mỏng không bị tia lọt qua)
  const o = add3(c, B.f, r * 1.517);
  S.ell(o, r * 1.817);
  S.ell(o, r * 1.782, ID, {cut: true});
  S.box(add3(c, B.f, r * 2), [r * 2.2, r * 2.2, r * 2], 0.001, B, {cut: true});
  S.grp(STEEL);
  S.tor(c, r * 0.99, r * 0.02, alongF(B));
};
export const roofRig = (S: Scn, o: Rig) => {
  const s = o.s ?? 1;
  const P = rigPts(o);
  const [k0, k1, k2, k3] = o.show ?? [1, 1, 1, 1];
  const g = place(o.p, ID, s);
  if (k0 > 0.01) {
    const q = place(o.p, ID, s * k0);
    // đế không khoan mái: khung thép, bốn khối bê tông dằn, cột và chân chống
    S.grp(STEEL);
    if (o.tri) {
      const T = yawFr(o.az), w = place(o.p, T, s * k0);
      S.cyl(w(0, 0.03, 0), 1.11 * s * k0, 0.03 * s);
      for (const a of [0, 118, -118]) {
        const x = Math.sin((a * Math.PI) / 180), z = Math.cos((a * Math.PI) / 180);
        S.cap(w(0.5 * x, 0.035, 0.5 * z), w(0, 0.6, 0), 0.017 * s);
        S.cap(w(0.3 * x, 0.25, 0.3 * z), w(0, 0.2, 0), 0.011 * s);
        S.box(w(0.52 * x, 0.014, 0.52 * z), [0.075 * s, 0.012 * s, 0.055 * s], 0.005 * s, yawFr(o.az + a));
      }
    } else {
    for (const z of [-0.42, 0.42]) S.box(q(0, 0.045, z), [0.62 * s * k0, 0.025 * s, 0.025 * s], 0.005);
    for (const x of [-0.6, 0, 0.6]) S.box(q(x, 0.045, 0), [0.025 * s, 0.025 * s, 0.44 * s * k0], 0.005);
    S.cyl(q(0, 0.05, 0), 1.09 * s * k0, 0.036 * s);
    S.cap(q(-0.55, 0.07, -0.3), q(0, 0.72, 0), 0.016 * s);
    S.cap(q(0.55, 0.07, -0.3), q(0, 0.72, 0), 0.016 * s);
    S.cap(q(0, 0.07, 0.4), q(0, 0.72, 0), 0.016 * s);
    S.grp(CONC);
    for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) S.box(q(x, 0.11, z), [0.13 * s * k0, 0.045 * s * k0, 0.1 * s * k0], 0.012 * s);
    }
  }
  if (k1 > 0.01) {
    // mô-tơ xoay một trục: vỏ tròn, mặt bích, chữ thập kẹp cột
    const F = yawFr(o.az);
    const q = place(P.motor, F, s * k1);
    S.grp(DARK);
    S.cyl(q(0, -0.1, 0), 0.2 * s * k1, 0.1 * s * k1, 0.1 * s * k1, F, 0.02 * s);
    S.box(q(0, 0, -0.11), [0.07 * s * k1, 0.08 * s * k1, 0.07 * s * k1], 0.015 * s, F);
    S.grp(BRASS);
    S.tor(q(0, 0.102, 0), 0.085 * s * k1, 0.012 * s * k1);
    S.tor(q(0, -0.1, 0), 0.075 * s * k1, 0.012 * s * k1);
    S.grp(STEEL);
    S.cyl(q(0, 0.1, 0), 0.08 * s * k1, 0.03 * s * k1);
    S.grp(emitMat(DOCU.green, 0.9), {cast: false});
    S.ell(q(0.05, 0.03, -0.185), 0.011 * s * k1);
  }
  if (k2 > 0.01) {
    const c = P.dish, B = P.B, r = 0.55 * s * k2;
    reflector(S, c, B, r);
    const q = place(c, B, s * k2);
    S.grp(STEEL);
    S.box(q(0, 0, -0.205), [0.11 * s * k2, 0.14 * s * k2, 0.03 * s * k2], 0.01 * s, B);
    if ((o.ex?.[1] ?? 0) < 0.03) S.cap(q(0, -0.02, -0.22), add3(P.motor, [0, 0.16 * s, 0]), 0.03 * s);
    S.cap(q(0, -0.55, -0.01), q(0, -0.3, 0.64), 0.015 * s * k2);
    S.cap(q(-0.42, -0.36, 0), q(0, -0.3, 0.64), 0.013 * s * k2);
    S.cap(q(0.42, -0.36, 0), q(0, -0.3, 0.64), 0.013 * s * k2);
    // đầu thu LNB
    const h = aimFr(sub3(c, P.lnb), B.u);
    S.grp(DARK);
    S.cyl(P.lnb, 0.1 * s * k2, 0.032 * s * k2, 0.044 * s * k2, alongF(h));
    S.box(add3(P.lnb, h.f, -0.04 * s * k2), [0.04 * s * k2, 0.03 * s * k2, 0.055 * s * k2], 0.01 * s, h);
    S.grp(BRASS);
    S.cyl(add3(P.lnb, h.f, 0.1 * s * k2), 0.008 * s, 0.046 * s * k2, 0.046 * s * k2, alongF(h));
  }
  const packed = k0 > 0.9 && k3 > 0.9 && !(o.ex && Math.max(...o.ex) > 0.03);
  if (packed) {
    // thẻ thu nằm trong va-li thiết bị mở nắp đặt trên mái
    S.grp(plainMat('#262C38', 0.35, 26, {n: 0.05, fr: 40}));
    const q = add3(P.card, [0, -0.085 * s, 0]);
    S.box(q, [0.2 * s, 0.075 * s, 0.15 * s], 0.02 * s);
    S.box(add3(q, [0, 0.075 * s, 0]), [0.18 * s, 0.03 * s, 0.13 * s], 0.01 * s, ID, {cut: true});
    S.box(add3(q, [0, 0.19 * s, 0.175 * s]), [0.2 * s, 0.13 * s, 0.018 * s], 0.012 * s, aimFr(nrm3([0, 0.2, 1])));
  }
  if (k3 > 0.01) tunerCard(S, P.card, s * k3 * (packed ? 0.8 : 1));
  if (k0 > 0.9 && k2 > 0.9 && k3 > 0.9 && !(o.ex && Math.max(...o.ex) > 0.03)) {
    S.grp(plainMat('#1B2436', 0.4));
    S.chain([g(0.03, 1.05, -0.04), g(0.045, 0.6, -0.05), g(0.08, 0.09, -0.12), g(0.45, 0.02, -0.4), add3(P.card, [-0.14 * s, -0.02 * s, 0])], [0.01 * s]);
  }
};
/** hộp thẻ thu DVB-S2 bày bảng mạch */
export const tunerCard = (S: Scn, c: V3, s: number) => {
  const q = place(c, ID, s);
  S.grp((h) => {
    setc(h, hx('#146B57'));
    h.gl = 0.5;
    const u = m1(h.lx / s * 22), v = m1(h.lz / s * 26);
    if (h.ny > 0.8) {
      h.dt = 1;
      if (Math.min(Math.abs(u - 0.5), Math.abs(v - 0.5)) < 0.06) mixc(h, [226, 190, 104], 0.65);
    }
  }, {o: c});
  S.box(c, [0.15 * s, 0.009 * s, 0.1 * s], 0.003 * s);
  S.grp(STEEL);
  S.box(q(-0.07, 0.032, 0.02), [0.055 * s, 0.024 * s, 0.05 * s], 0.005 * s);
  S.cyl(q(-0.18, 0.03, 0.02), 0.05 * s, 0.013 * s, 0.013 * s, alongL(ID));
  S.grp(DARK);
  S.box(q(0.06, 0.018, 0.02), [0.038 * s, 0.01 * s, 0.038 * s], 0.003 * s);
  S.box(q(0.06, 0.018, -0.06), [0.05 * s, 0.009 * s, 0.014 * s], 0.003 * s);
  S.grp(emitMat(DOCU.green, 1), {cast: false});
  S.ell(q(0.13, 0.016, -0.075), 0.007 * s);
};

/* ═════════════ 2 · SÂN THƯỢNG SAN DIEGO ═════════════ */
/** hai nhà nghiên cứu: A tóc búi đeo kính, B tóc ngắn */
type Pose = Partial<MannequinO> & {p: V3; deg: number};
export const resA = (S: Scn, f: number, o: Pose) =>
  mannequin(S, {H: 1.7, hair: 'bun', hairCol: '#4A3128', acc: 'glasses', build: 0.93, seed: 3, f, rim: RIMS, handL: [0.25, 0.86, 0.07], handR: [-0.25, 0.86, 0.07], ...o,
    fit: {kind: 'engineer', top: '#2F6F8F', trim: '#6FC3DC', shirt: '#E2E8F0', pants: '#46546E', shoes: '#2A2F3A'}});
export const resB = (S: Scn, f: number, o: Pose) =>
  mannequin(S, {H: 1.8, hair: 'crop', hairCol: '#2B2420', build: 1, seed: 8, f, rim: RIMS, handL: [0.25, 0.86, 0.07], handR: [-0.25, 0.86, 0.07], ...o,
    fit: {kind: 'shirt', top: '#C98A3A', shirt: '#D9A05A', pants: '#334155', shoes: '#262B36', belt: '#1F2937'}});

/* ═════════════ 4 · ĐỊA CẦU + VÙNG PHỦ SÓNG ═════════════ */
/** (lat0, lon0) quay về phía máy quay (−z) */
export const globeFr = (lon0: number, lat0: number): Fr => {
  const f = earth(lat0, lon0);
  const e1: V3 = nrm3(cross3(f, [0, 1, 0]));
  const e2: V3 = dot3(e1, earth(0, lon0 + 90)) > 0 ? e1 : mul3(e1, -1);
  const north = nrm3(sub3([0, 1, 0], mul3(f, f[1])));
  const w = (v: V3): V3 => [dot3(v, e2), dot3(v, north), -dot3(v, f)];
  return {l: w([1, 0, 0]), u: w([0, 1, 0]), f: w([0, 0, 1])};
};
/** nghiêng hệ quả địa cầu quanh trục nhìn (độ) */
export const rollFr = (F: Fr, deg: number): Fr => {
  const a = (deg * Math.PI) / 180, r = (v: V3): V3 => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
  return {l: r(F.l), u: r(F.u), f: r(F.f)};
};
export const geoPt = (C: V3, F: Fr, R: number, lat: number, lon: number): V3 => loc(C, F, mul3(earth(lat, lon), R));
/** vệ tinh địa tĩnh cách tâm 42 164 km = 6.61 bán kính; ở góc ngẩng ≥10° vùng phủ là chỏm 71.4° ≈ 34 % bề mặt */
export const GEO_K = 6.61;
export const FOOT = 71.4;
export type Cover = {lon: number; k: number; col?: string};
const SEA0 = hx('#0A2450'), SEA1 = hx('#15498A'), LUSH = hx('#3F6B45'), WOOD = hx('#2C5140'), DRY = hx('#B08D5C'), ROCK = hx('#7E6B52'), ICE = hx('#E4EDF6'), CLOUD = hx('#F4F8FD'), AIR = hx('#6FB7FF');
/** độ phủ đất 0..1, bờ biển được làm nhoè nửa ô và xê dịch bằng nhiễu nên không còn răng cưa ô vuông */
const landK = (lat: number, lon: number, X: number, Y: number, Z: number) => {
  const a = (n3(X * 38, Y * 38, Z * 38) - 0.5) * 0.9, b = (n3(X * 38 + 9, Y * 38, Z * 38 + 4) - 0.5) * 0.9;
  const cs = Math.max(0.15, Math.cos((lat * Math.PI) / 180));
  let n = 0;
  for (const [i, j] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) if (isLand(lat + a + i, lon + (b + j) / cs)) n++;
  return n / 4;
};
const cloudK = (X: number, Y: number, Z: number) => {
  const w = fbm(X * 1.7 + 3, Y * 2.6, Z * 1.7) * 1.5;
  const v = fbm(X * 3 + w, Y * 6.2 + w * 0.7, Z * 3 - w) * 0.66 + fbm(X * 10 + w * 2, Y * 15, Z * 10 + w) * 0.34;
  return sstep(0.53, 0.68, v);
};
/** Trái Đất kiểu ảnh chụp: biển, rừng, sa mạc, băng, mây xoáy và viền khí quyển */
const globeMat = (cv?: Cover): Mat => {
  const sp = cv ? earth(0, cv.lon) : ([0, 0, 1] as V3);
  const cc = hx(cv?.col ?? '#17C3E0');
  return (h) => {
    const r = Math.hypot(h.lx, h.ly, h.lz) || 1;
    const X = h.lx / r, Y = h.ly / r, Z = h.lz / r;
    const lat = (Math.asin(clamp(Y, -1, 1)) * 180) / Math.PI;
    const lon = (Math.atan2(X, -Z) * 180) / Math.PI;
    const al = Math.abs(lat), g = fbm(X * 7 + 2, Y * 7, Z * 7), g2 = fbm(X * 24, Y * 24 + 5, Z * 24);
    const L = landK(lat, lon, X, Y, Z);
    setc(h, SEA0);
    mixc(h, SEA1, 0.25 + 0.75 * g);
    h.gl = 0.5 * (1 - L);
    h.gp = 12;
    if (L > 0) {
      const dry = clamp(sstep(9, 19, al) * (1 - sstep(33, 45, al)) * 1.25 * sstep(0.3, 0.62, g + 0.12) + 0.2 * (g2 - 0.4));
      const c: V3 = [LUSH[0], LUSH[1], LUSH[2]];
      const m = (q: readonly number[], t: number) => { for (let i = 0; i < 3; i++) c[i] += (q[i] - c[i]) * clamp(t); };
      m(WOOD, sstep(0.4, 0.65, g2));
      m(DRY, dry);
      m(ROCK, 0.55 * sstep(0.55, 0.75, g2));
      m(ICE, sstep(60, 72, al + (g - 0.5) * 14) + (lon > -58 && lon < -18 && lat > 61 ? 1 : 0));
      mixc(h, c, L);
      if (L < 1) h.dt = 1;
    }
    const cl = cloudK(X, Y, Z);
    mixc(h, CLOUD, 0.86 * cl);
    if (cl > 0.02 && cl < 0.98) thin(h, r * 0.004);
    h.em = 0.06 + 0.1 * cl;
    // lớp khí quyển sáng dần về rìa đĩa
    const fr = 1 - Math.abs((h.dx * h.nx + h.dy * h.ny + h.dz * h.nz) / (Math.hypot(h.dx, h.dy, h.dz) || 1));
    mixc(h, AIR, 0.78 * fr * fr * fr);
    h.em += 0.3 * fr * fr * fr;
    if (cv && cv.k > 0.003) {
      const a = (Math.acos(clamp((h.lx * sp[0] + h.ly * sp[1] + h.lz * sp[2]) / r, -1, 1)) * 180) / Math.PI;
      const lim = FOOT * cv.k;
      if (Math.abs(a - lim) < 1.6) h.dt = 1;
      if (a < lim) {
        const edge = sstep(lim - 9, lim, a);
        mixc(h, cc, 0.3 + 0.3 * edge);
        h.em = Math.max(h.em, 0.42 + 0.3 * edge);
      }
      if (Math.abs(a - lim) < 0.7) {
        setc(h, [214, 250, 255]);
        h.em = 1;
      }
    }
  };
};
export const globe = (S: Scn, C: V3, F: Fr, R: number, cv?: Cover) => {
  S.grp(rimMat(globeMat(cv), [{col: DOCU.cyan, d: [0.8, 0.35, 0.1], k: 0.45, pw: 3}]), {o: C, F});
  S.ell(C, R);
};
/** vành chỏm phủ sóng trên mặt cầu */
export const footRing = (C: V3, sub: V3, R: number, k = 1, n = 40): V3[] => {
  const B = aimFr(sub, [0, 1, 0.01]);
  const a = (FOOT * k * Math.PI) / 180;
  return Array.from({length: n}, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return loc(C, B, [Math.sin(a) * R * Math.cos(t), Math.sin(a) * R * Math.sin(t), Math.cos(a) * R]);
  });
};
const hull = (p: [number, number][]) => {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (q: [number, number][]) => {
    const o: [number, number][] = [];
    for (const v of q) {
      while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (v[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (v[0] - o[o.length - 2][0]) <= 0) o.pop();
      o.push(v);
    }
    o.pop();
    return o;
  };
  return [...half(s), ...half(s.reverse())];
};
/** nét kỹ thuật mảnh nối các điểm 3D: vẽ bằng đường SVG nên luôn liền nét ở mọi cự ly */
/** quầng khí quyển mỏng ôm rìa địa cầu, vẽ ngay trên lớp trời nên nằm sau mọi vật */
export const Atmo: React.FC<{c: HCam; C: V3; R: number; k?: number; id?: string}> = ({c, C, R, k = 1, id = 'atmo'}) => {
  const d = len3(sub3(C, [c.X, c.Y, c.Z]));
  if (d <= R * 1.01 || depthOf(c, C) < 0.1) return null;
  const [x, y] = pj(c, C), r = (c.F * R) / Math.sqrt(d * d - R * R), q = r * 1.13, e = r / q;
  return (
    <g opacity={f2(k)}>
      <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={f1(x - 0.02 * r)} cy={f1(y - 0.02 * r)} r={f1(q)}>
        <stop offset={f2(e - 0.03)} stopColor="#BFE3FF" stopOpacity={0.95} />
        <stop offset={f2(e + 0.012)} stopColor="#5FB0FF" stopOpacity={0.55} />
        <stop offset={f2(e + 0.045)} stopColor="#2F7FE0" stopOpacity={0.18} />
        <stop offset="1" stopColor="#1B4FA8" stopOpacity={0} />
      </radialGradient>
      <circle cx={f1(x - 0.02 * r)} cy={f1(y - 0.02 * r)} r={f1(q)} fill={`url(#${id})`} />
    </g>
  );
};
/** mặt trời loé ở rìa địa cầu */
export const SunFlare: React.FC<{c: HCam; p: V3; k?: number; s?: number}> = ({c, p, k = 1, s = 1}) => {
  if (k < 0.01 || depthOf(c, p) < 0.1) return null;
  const [x, y] = pj(c, p);
  return (
    <g opacity={f2(k)} transform={`translate(${f1(x)} ${f1(y)}) scale(${f2(s)})`}>
      <radialGradient id="sunf">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={1} />
        <stop offset="0.07" stopColor="#FFF3D0" stopOpacity={0.95} />
        <stop offset="0.2" stopColor="#FFC567" stopOpacity={0.42} />
        <stop offset="0.5" stopColor="#F79A3B" stopOpacity={0.13} />
        <stop offset="1" stopColor="#F79A3B" stopOpacity={0} />
      </radialGradient>
      <circle r={190} fill="url(#sunf)" />
      {[0, 30, 60, 90, 120, 150].map((a, i) => (
        <path key={a} transform={`rotate(${a + 8})`} d={`M${i % 2 ? -70 : -150} 0L0 -1.3L${i % 2 ? 70 : 150} 0L0 1.3Z`} fill="#FFE9BE" opacity={0.6} />
      ))}
    </g>
  );
};
export const Path3: React.FC<{c: HCam; pts: V3[]; col: string; w?: number; k?: number; glow?: boolean}> = ({c, pts, col, w = 1.4, k = 1, glow}) => {
  if (k <= 0.01 || pts.length < 2 || pts.some((p) => depthOf(c, p) < 0.1)) return null;
  const d = `M${pts.map((p) => pj(c, p)).map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" stroke={col} opacity={f2(k)}>
      {glow && <path d={d} strokeWidth={f2(w * 4)} strokeOpacity={0.22} />}
      <path d={d} strokeWidth={f2(w)} />
    </g>
  );
};
/** mặt phẳng đứng nhìn từ phía -z, gốc O ở góc trên trái, đơn vị 1 cm. Mỗi mảnh có phép chiếu riêng nên nội dung bám đúng phối cảnh của tấm */
export const plate = (c: HCam, O: V3) => {
  const at3 = (u: number, v: number): V3 => [O[0] + u / 100, O[1] - v / 100, O[2]];
  return {
    mx: (u: number, v: number) => planeMx(c, at3(u, v), [0.01, 0, 0], [0, -0.01, 0]),
    q: (u: number, v: number, w: number, h: number) => [[u, v], [u + w, v], [u + w, v + h], [u, v + h]].map(([a, b]) => pj(c, at3(a, b))).map((p) => `${f1(p[0])},${f1(p[1])}`).join(' '),
  };
};
export type Plate = ReturnType<typeof plate>;
/** dòng chữ đơn cách trên tấm: chia cụm n ký tự, mỗi cụm chiếu riêng */
export const PText: React.FC<{P: Plate; u: number; v: number; s: string; size: number; fill: string; n?: number}> = ({P, u, v, s, size, fill, n = 6}) => (
  <>
    {Array.from({length: Math.ceil(s.length / n)}, (_, i) => {
      const t = s.slice(i * n, i * n + n);
      return t.trim() ? <text key={i} transform={P.mx(u + i * n * size * 0.5498, v)} xmlSpace="preserve" fontSize={size} fill={fill}>{t}</text> : null;
    })}
  </>
);
/** nón sóng mờ: đa giác từ vệ tinh ôm vành phủ sóng */
export const Cone: React.FC<{c: HCam; from: V3; ring: V3[]; k: number; col?: string}> = ({c, from, ring, k, col = DOCU.cyan}) => {
  const id = `n${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (k <= 0.005 || depthOf(c, from) < 0.2) return null;
  const a = pj(c, from);
  const pts = hull([a, ...ring.map((p) => pj(c, p))] as [number, number][]);
  const m = ring.map((p) => pj(c, p)).reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]);
  return (
    <g>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={f1(a[0])} y1={f1(a[1])} x2={f1(m[0])} y2={f1(m[1])}>
        <stop offset="0" stopColor={col} stopOpacity={f2(0.5 * k)} />
        <stop offset="1" stopColor={col} stopOpacity={f2(0.13 * k)} />
      </linearGradient>
      <path d={`M${pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z`} fill={`url(#${id})`} />
    </g>
  );
};
/** vòng sóng lan từ vệ tinh xuống mặt đất */
export const waveRings = (S: Scn, C: V3, sat: V3, R: number, t: number, n = 4, k = 1) => {
  const d = nrm3(sub3(sat, C)), D = len3(sub3(sat, C));
  const a = (FOOT * Math.PI) / 180;
  const zf = D - R * Math.cos(a), rf = R * Math.sin(a);
  S.grp(emitMat('#27B9D6', 0.8), {cast: false, ao: 0});
  for (let i = 0; i < n; i++) {
    const u = m1(t + i / n);
    if (u > 0.06 && u < k) S.tor(add3(sat, d, -u * zf), rf * u, 0.011 * (R / 2), {l: aimFr(d).l, u: d, f: aimFr(d).u});
  }
};

/* ═════════════ 5 · ĐẾ MÔ HÌNH CẮT LỚP ═════════════ */
const hatch = (x: number, y: number) => m1((x + y) / 0.085);
/** khối đất cắt: mép trước lộ mặt cắt gạch chéo */
export const slab = (S: Scn, lo: V3, hi: V3, top: Mat, face = '#3A4862', line = '#8296B5') => {
  S.grp((h) => {
    if (h.nz < -0.8 || Math.abs(h.nx) > 0.8) {
      h.dt = 1;
      setc(h, hatch(h.x + h.z, h.y) < 0.28 ? hx(line) : hx(face));
    } else top(h);
  });
  S.bx(lo, hi, 0.006);
};
export const sandTop: Mat = (h) => {
  setc(h, hx('#C79A63'));
  mulc(h, 0.86 + 0.28 * n3(h.x * 1.6, 0, h.z * 4.5));
};
export const grassTop: Mat = (h) => {
  setc(h, hx('#4F7F62'));
  mulc(h, 0.88 + 0.24 * n3(h.x * 5, 0, h.z * 5));
};
export const snowTop: Mat = (h) => {
  setc(h, hx('#8FA3B8'));
  mulc(h, 0.9 + 0.2 * n3(h.x * 2, 0, h.z * 2));
};
export const seaTop = (t: number): Mat => (h) => {
  setc(h, hx('#1E5E86'));
  const w = Math.sin(h.x * 5 + t * 0.05 + Math.sin(h.z * 3 + t * 0.03)) * 0.5 + 0.5;
  mixc(h, [92, 178, 208], 0.5 * w * w * w);
  h.gl = 0.7;
  h.gp = 30;
};

/* ═════════════ 6 · THÁP, GIÀN KHOAN, MÁY BAY, TÀU ═════════════ */
/** khung thép giằng chéo thuôn dần */
export const lattice = (S: Scn, q: At, h0: number, h1: number, w0: number, w1: number, n: number, r: number) => {
  const c: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [x, z] of c) S.cap(q(x * w0, h0, z * w0), q(x * w1, h1, z * w1), r * 1.5);
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n;
    const wa = lerp(w0, w1, a), wb = lerp(w0, w1, b), ya = lerp(h0, h1, a), yb = lerp(h0, h1, b);
    c.forEach(([x, z], j) => {
      const [X, Z] = c[(j + 1) % 4];
      S.cap(q(x * wb, yb, z * wb), q(X * wb, yb, Z * wb), r);
      if ((i + j) % 2) S.cap(q(x * wa, ya, z * wa), q(X * wb, yb, Z * wb), r);
      else S.cap(q(X * wa, ya, Z * wa), q(x * wb, yb, z * wb), r);
    });
  }
};
/** chảo VSAT nhỏ trên cột, trả về vị trí tâm chảo */
export const vsat = (S: Scn, p: V3, dir: V3, r: number, h = r * 1.5): V3 => {
  const c = add3(p, [0, h, 0]), B = aimFr(dir);
  S.grp(STEEL);
  S.cap(p, add3(c, B.f, -r * 0.3), r * 0.09);
  S.cap(loc(c, B, [0, -r, 0]), loc(c, B, [0, -r * 0.4, r * 1.05]), r * 0.035);
  reflector(S, c, B, r);
  S.grp(DARK);
  S.ell(loc(c, B, [0, -r * 0.4, r * 1.08]), r * 0.11);
  return c;
};
export const cellTower = (S: Scn, p: V3, s: number, t: number) => {
  const q = place(p, ID, s);
  S.grp(CONC);
  S.box(q(0, 0.04, 0), [0.5 * s, 0.04 * s, 0.5 * s], 0.01);
  S.grp(rm(plainMat('#B8C4D6', 0.7, 30)));
  lattice(S, q, 0.08, 3.1, 0.3, 0.09, 8, 0.011 * s);
  S.cap(q(0, 3.1, 0), q(0, 3.55, 0), 0.014 * s);
  S.grp(WHITE);
  for (let i = 0; i < 3; i++) {
    const F = yawFr(i * 120 + 25);
    S.box(loc(q(0, 2.92, 0), F, [0, 0, 0.26 * s]), [0.055 * s, 0.24 * s, 0.03 * s], 0.015 * s, F);
    S.cap(q(0, 2.92, 0), loc(q(0, 2.92, 0), F, [0, 0, 0.24 * s]), 0.012 * s);
  }
  S.cyl(q(0.05, 2.35, -0.2), 0.1 * s, 0.13 * s, 0.13 * s, alongF(ID));
  S.grp(SLATE);
  S.box(q(0.85, 0.27, 0.15), [0.22 * s, 0.27 * s, 0.18 * s], 0.02 * s);
  S.grp(RD, {cast: false});
  S.ell(q(0, 3.57, 0), (0.028 + 0.012 * Math.sin(t * 0.16)) * s);
};
export const oilRig = (S: Scn, p: V3, s: number, t: number) => {
  const q = place(p, ID, s);
  const b = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r = 0.012) => S.bx(q(x0, y0, z0), q(x1, y1, z1), r * s);
  const c = (a: V3, d: V3, r: number, r1 = r) => S.cap(q(...a), q(...d), r * s, r1 * s);
  // chân đế: ngấm nước, hà bám sẫm ở mớn nước
  S.grp(rm((h) => {
    const y = (h.y - p[1]) / s;
    setc(h, hx('#CF8A37'));
    h.gl = 0.45; h.gp = 24;
    const n = n3(h.x * 6, h.y * 3, h.z * 6);
    mulc(h, 0.8 + 0.3 * n);
    if (y < 0.34 + n * 0.12) { mixc(h, hx('#4A3B33'), 0.8); h.gl = 0.8; }
    else if (y > 0.62 && y < 0.7) { mixc(h, hx('#F1E6D2'), 0.85); h.dt = 1; }
  }));
  const LX = 0.82, LZ = 0.56;
  for (const x of [-LX, LX]) for (const z of [-LZ, LZ]) {
    S.cyl(q(x, -1.2, z), 2.2 * s, 0.105 * s);
    S.cyl(q(x, 0.93, z), 0.07 * s, 0.15 * s);
  }
  S.cyl(q(0.05, -1.2, 0), 2.2 * s, 0.05 * s);
  for (const x of [-0.12, 0.2]) S.cyl(q(x, -1.2, 0.1), 2.2 * s, 0.022 * s);
  for (const z of [-LZ, LZ]) {
    c([-LX, 0.28, z], [LX, 0.28, z], 0.034);
    c([-LX, 0.28, z], [0, 0.88, z], 0.028); c([LX, 0.28, z], [0, 0.88, z], 0.028);
  }
  for (const x of [-LX, LX]) {
    c([x, 0.28, -LZ], [x, 0.28, LZ], 0.034);
    c([x, 0.28, -LZ], [x, 0.88, 0], 0.026); c([x, 0.28, LZ], [x, 0.88, 0], 0.026);
  }
  // sàn chính + dầm bụng
  S.grp(rm(plainMat('#56657C', 0.3, 22, {n: 0.2, fr: 5})));
  b(-1.18, 1.02, -0.86, 1.18, 1.1, 0.86);
  for (let i = 0; i < 7; i++) b(-1.05 + i * 0.35, 0.95, -0.82, -1.01 + i * 0.35, 1.02, 0.82, 0.004);
  b(-1.05, 1.52, -0.72, 0.55, 1.58, 0.76);
  b(0.5, 1.72, -0.02, 1.12, 1.77, 0.76);
  // nhà ở và khối máy
  S.grp(rm((h) => {
    setc(h, hx('#DCE2E8'));
    const y = (h.y - p[1]) / s, u = ((Math.abs(h.nx) > 0.5 ? h.z - p[2] : h.x - p[0])) / s;
    mulc(h, 0.88 + 0.14 * n3(h.x * 5, h.y * 1.4, h.z * 5));
    if (Math.abs(h.ny) < 0.5) {
      const f = m1((y - 1.1) / 0.2), g = m1(u / 0.12);
      if (Math.abs(f - 0.55) < 0.22 && Math.abs(g - 0.5) < 0.27) {
        h.dt = 1;
        if (rnd(Math.floor(u / 0.12) * 5.3 + Math.floor((y - 1.1) / 0.2) * 17 + 3) > 0.42) { setc(h, hx('#FFD291')); h.em = 0.85; } else setc(h, hx('#34455F'));
      }
      if (f < 0.05) mulc(h, 0.7);
    }
  }));
  b(-1.05, 1.1, -0.66, -0.35, 1.52, 0.7);
  b(-0.98, 1.58, -0.1, -0.4, 1.78, 0.68);
  b(0.58, 1.1, 0.05, 1.08, 1.72, 0.72);
  S.grp(rm(plainMat('#B4552F', 0.4, 22, {n: 0.2, fr: 6})));
  b(-0.16, 1.1, -0.74, 0.12, 1.34, -0.42); b(0.2, 1.1, -0.74, 0.46, 1.26, -0.42);
  S.grp(rm(plainMat('#3C7C78', 0.4, 22, {n: 0.2, fr: 6})));
  b(0.2, 1.26, -0.72, 0.46, 1.42, -0.44); b(-0.3, 1.58, 0.42, 0.0, 1.76, 0.7);
  S.grp(rm(plainMat('#C9D2DC', 0.7, 34)));
  for (const x of [0.66, 0.86]) { S.cyl(q(x, 1.1, -0.42), 0.4 * s, 0.085 * s); S.ell(q(x, 1.5, -0.42), [0.085 * s, 0.04 * s, 0.085 * s]); }
  c([0.55, 1.2, -0.2], [1.1, 1.2, -0.2], 0.03); c([0.55, 1.3, -0.2], [1.1, 1.3, -0.2], 0.022);
  // lan can quanh hai tầng sàn
  S.grp(rm(plainMat('#E7C35A', 0.4, 22)), {cast: false});
  const rail = (y: number, x0: number, z0: number, x1: number, z1: number) => {
    const P: [number, number][] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    P.forEach(([x, z], i) => {
      const [X, Z] = P[(i + 1) % 4], n = Math.round(Math.hypot(X - x, Z - z) / 0.24);
      for (const k of [0.07, 0.13]) c([x, y + k, z], [X, y + k, Z], 0.0065);
      for (let m = 0; m < n; m++) c([lerp(x, X, m / n), y, lerp(z, Z, m / n)], [lerp(x, X, m / n), y + 0.13, lerp(z, Z, m / n)], 0.0065);
    });
  };
  rail(1.1, -1.16, -0.84, 1.16, 0.84); rail(1.58, -1.03, -0.7, 0.53, 0.74);
  // tháp khoan
  S.grp(rm(plainMat('#D3DAE4', 0.7, 30)));
  lattice(S, place(q(0.12, 1.58, 0), ID, s), 0, 1.62, 0.25, 0.065, 8, 0.0105 * s);
  b(0.02, 3.2, -0.1, 0.22, 3.25, 0.1); c([0.12, 3.25, 0], [0.12, 3.5, 0], 0.008);
  S.grp(rm(plainMat('#C9402F', 0.4, 22)));
  const hk = 2.35 + 0.3 * Math.sin(t * 0.02);
  b(0.06, hk, -0.05, 0.18, hk + 0.14, 0.05); c([0.12, 1.6, 0], [0.12, hk, 0], 0.014);
  S.grp(DARK); c([0.12, hk + 0.14, 0], [0.12, 3.2, 0], 0.006);
  // cần cẩu: trụ, ca-bin, cần giàn, cáp và móc
  S.grp(rm(plainMat('#E2A33B', 0.5, 26)));
  S.cyl(q(0.86, 1.1, -0.68), 0.82 * s, 0.05 * s);
  b(0.75, 1.92, -0.79, 0.97, 2.08, -0.57);
  const sw = 1.15 + 0.12 * Math.sin(t * 0.012), bd = nrm3([Math.sin(sw), 0.95, -Math.cos(sw)]), B0: V3 = [0.86, 2.06, -0.68], bl = 1.45;
  const up = nrm3(cross3(bd, [0, 0, 1])), sd = nrm3(cross3(bd, up));
  const bp = (k: number, u: number, v: number): V3 => add3(add3(add3(B0, bd, bl * k), up, u * (1 - 0.6 * k)), sd, v * (1 - 0.6 * k));
  for (const [u, v] of [[0.05, 0], [-0.04, 0.045], [-0.04, -0.045]]) c(bp(0, u, v), bp(1, u, v), 0.013);
  for (let i = 0; i < 9; i++) { const v = i % 2 ? 0.045 : -0.045; c(bp(i / 9, 0.05, 0), bp((i + 1) / 9, -0.04, v), 0.009); c(bp(i / 9, -0.04, v), bp((i + 1) / 9, 0.05, 0), 0.009); }
  S.grp(DARK, {cast: false});
  const bt = bp(1, 0, 0);
  c([0.86, 2.4, -0.68], bt, 0.01); c(bt, [bt[0], bt[1] - 0.95, bt[2]], 0.007);
  S.grp(rm(plainMat('#E2A33B', 0.5, 26)));
  c([0.86, 2.06, -0.68], [0.86, 2.4, -0.68], 0.018); S.ell(q(bt[0], bt[1] - 0.97, bt[2]), [0.028 * s, 0.045 * s, 0.028 * s]);
  // sàn đáp trực thăng: bát giác, chữ H, vành lưới, trực thăng đậu
  const H: V3 = [-1.28, 1.98, -0.28], hc = q(...H);
  S.grp(rm((h) => {
    const x = (h.x - hc[0]) / s, z = (h.z - hc[2]) / s, r = Math.hypot(x, z);
    setc(h, hx('#3F6B5C'));
    if (h.ny > 0.5) {
      h.dt = r < 0.44 ? 1 : 0;
      if (Math.abs(r - 0.36) < 0.02) setc(h, hx('#F1D05C'));
      if ((Math.abs(Math.abs(x) - 0.1) < 0.026 && Math.abs(z) < 0.15) || (Math.abs(z) < 0.026 && Math.abs(x) < 0.1)) setc(h, hx('#F4F6F8'));
    } else setc(h, hx('#D9DEE4'));
  }));
  S.cyl(q(H[0], H[1], H[2]), 0.05 * s, 0.5 * s);
  S.grp(STEEL);
  for (const [x, z] of [[-0.3, -0.25], [0.32, -0.25], [0.32, 0.3], [-0.3, 0.3]]) c([H[0] + x * 0.4 + 0.34, 1.12, H[2] + z * 0.8 + 0.1], [H[0] + x, H[1], H[2] + z], 0.02);
  S.grp(rm(plainMat('#C9D2DC', 0.5, 24)), {cast: false});
  S.tor(q(H[0], H[1] + 0.02, H[2]), 0.56 * s, 0.008 * s, alongF({l: [1, 0, 0], u: [0, 0, 1], f: [0, 1, 0]} as Fr));
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; c([H[0] + Math.cos(a) * 0.49, H[1] + 0.02, H[2] + Math.sin(a) * 0.49], [H[0] + Math.cos(a) * 0.56, H[1] + 0.02, H[2] + Math.sin(a) * 0.56], 0.006); }
  S.grp(rm(plainMat('#D8472F', 0.8, 44)));
  S.ell(q(H[0] - 0.02, H[1] + 0.17, H[2] - 0.02), [0.17 * s, 0.085 * s, 0.075 * s]); c([H[0] + 0.1, H[1] + 0.19, H[2] - 0.02], [H[0] + 0.4, H[1] + 0.21, H[2] - 0.02], 0.024, 0.012);
  c([H[0] + 0.39, H[1] + 0.2, H[2] - 0.02], [H[0] + 0.44, H[1] + 0.32, H[2] - 0.02], 0.012);
  S.grp(DARK);
  c([H[0] - 0.02, H[1] + 0.24, H[2] - 0.02], [H[0] - 0.02, H[1] + 0.29, H[2] - 0.02], 0.014);
  for (const a of [0.5, 2.07]) c([H[0] - 0.02 - Math.cos(a) * 0.36, H[1] + 0.29, H[2] - 0.02 - Math.sin(a) * 0.36], [H[0] - 0.02 + Math.cos(a) * 0.36, H[1] + 0.29, H[2] - 0.02 + Math.sin(a) * 0.36], 0.007);
  for (const z of [-0.08, 0.05]) c([H[0] - 0.15, H[1] + 0.06, H[2] + z], [H[0] + 0.13, H[1] + 0.06, H[2] + z], 0.008);
  S.ell(q(H[0] - 0.12, H[1] + 0.185, H[2] - 0.02), [0.08 * s, 0.062 * s, 0.07 * s]);
  // cần đuốc
  S.grp(rm(plainMat('#C3CEDD', 0.7, 30)));
  const fa: V3 = [1.12, 1.12, 0.6], fb: V3 = [2.15, 1.95, 0.85];
  for (const o of [0, 0.09]) c([fa[0], fa[1] + o * 1.6, fa[2]], [fb[0], fb[1] + o * 0.3, fb[2]], 0.012);
  for (let i = 0; i < 7; i++) c(mix3([fa[0], fa[1], fa[2]], fb, i / 7), mix3([fa[0], fa[1] + 0.14, fa[2]], [fb[0], fb[1] + 0.03, fb[2]], (i + 0.6) / 7), 0.007);
  S.grp(emitMat('#FFB14A', 1), {cast: false});
  S.chain([q(...fb), q(fb[0] + 0.05, fb[1] + 0.12, fb[2]), q(fb[0] + 0.15 + 0.02 * Math.sin(t * 0.4), fb[1] + 0.27 + 0.03 * Math.sin(t * 0.55), fb[2])], [0.022 * s, 0.05 * s, 0.008 * s]);
  // chảo liên lạc + đèn báo
  S.grp(WHITE); S.cyl(q(-0.62, 1.78, 0.5), 0.1 * s, 0.03 * s); S.ell(q(-0.62, 1.98, 0.5), 0.13 * s);
  S.grp(RD, {cast: false}); S.ell(q(0.12, 3.52, 0), 0.024 * s);
  S.grp(AM, {cast: false});
  for (const [x, z] of [[-1.1, -0.8], [1.1, -0.8], [0.4, -0.8], [-0.35, -0.8]]) S.ell(q(x, 1.3, z), 0.018 * s);
};
export const RIG_LEGS: [number, number][] = [[-0.82, -0.56], [0.82, -0.56], [-0.82, 0.56], [0.82, 0.56]];
/** vị trí vòm vệ tinh trên nóc nhà ở của giàn */
export const RIG_DOME: V3 = [-0.62, 1.98, 0.5];
export const JET_DOME = [0, 0.27, -0.15] as const;
export const jet = (S: Scn, p: V3, F: Fr, s: number) => {
  const q = place(p, F, s);
  const FUS = rm((h) => {
    setc(h, hx('#EDF1F5'));
    h.gl = 0.75; h.gp = 40;
    const y = h.ly / s, z = h.lz / s;
    // mối ghép tấm vỏ
    if (h.fp < 0.012 * s && (Math.abs(m1(z * 2.1) - 0.5) < 0.006 || Math.abs(y - 0.115) < 0.0016)) mulc(h, 0.86);
    if (y < -0.055) { setc(h, hx('#B9C4D2')); }
    const sw = -0.045 + 0.1 * sstep(-0.9, -1.9, z);
    if (Math.abs(y - sw) < 0.014) { setc(h, hx('#2C7DA0')); h.dt = 1; }
    if (z < -1.32 - (y + 0.05) * 0.9) { setc(h, hx('#1F5F86')); h.dt = Math.abs(z + 1.32 + (y + 0.05) * 0.9) < 0.03 ? 1 : 0; }
    // dãy cửa sổ khoang khách
    if (Math.abs(y - 0.052) < 0.04 && z > -1.3 && z < 1.42) {
      h.dt = 1;
      const w = Math.abs(m1(z * 13) - 0.5) / 13, v = Math.abs(y - 0.052);
      if (Math.hypot(w * 1.35, v) < 0.021) { setc(h, hx(rnd(Math.floor(z * 13)) > 0.35 ? '#FFD79C' : '#30415C')); h.em = 0.5; h.gl = 0.9; }
    }
    // cửa ra vào
    for (const d of [1.5, 0.12, -1.42]) if (Math.abs(z - d) < 0.036 && y > -0.045 && y < 0.115) { h.dt = 1; if (Math.abs(z - d) > 0.029 || y > 0.107 || y < -0.038) setc(h, hx('#7C8DA3')); }
    // kính buồng lái
    if (z > 1.72 && z < 1.88 && y > 0.05 + (z - 1.72) * -0.12 && y < 0.118 - (z - 1.72) * 0.3) { h.dt = 1; setc(h, hx('#16233A')); h.gl = 1; h.gp = 70; }
  });
  S.grp(FUS, {o: p, F});
  S.chain([q(0, 0.1, -2.42), q(0, 0.055, -2.0), q(0, 0.012, -1.5), q(0, 0, -1.1), q(0, 0, 1.45), q(0, -0.012, 1.72), q(0, -0.035, 1.93)], [0.035 * s, 0.1 * s, 0.17 * s, 0.2 * s, 0.2 * s, 0.165 * s, 0.075 * s], {k: 0.05 * s});
  S.ell(q(0, -0.09, 0.05), [0.17 * s, 0.14 * s, 0.62 * s], F, {k: 0.06 * s});
  // cánh hình thang thật: mặt tấm khoét theo đường mép + mép trước bo tròn, độ khum tạo bằng pháp tuyến
  const wing = (a: V3, b2: V3, ca: number, cb: number, th: number, m: Mat, up2: V3 = F.u) => {
    // khung tấm vuông góc: U theo sải, V theo dây cung; mũi tên cánh nằm trong hàm khoét
    const sp = sub3(b2, a), dz = dot3(sp, F.f), U = add3(sp, F.f, -dz), n0 = nrm3(cross3(U, F.f)), n = dot3(n0, up2) < 0 ? mul3(n0, -1) : n0;
    const z0 = Math.min(-ca * s / 2, dz - cb * s / 2), VL = Math.max(ca * s / 2, dz + cb * s / 2) - z0;
    const eOf = (u: number, v: number) => (z0 + v * VL - dz * u) / (lerp(ca, cb, u) * s);
    S.quad(add3(a, F.f, z0), U, mul3(F.f, VL), n, (h) => {
      m(h);
      const e = clamp(eOf(h.u, h.v) + 0.5), t = 0.5 * Math.pow(e, 5) - 0.1 * (1 - e), sg = h.nx * n[0] + h.ny * n[1] + h.nz * n[2] < 0 ? -1 : 1;
      h.nx = n[0] * sg + F.f[0] * t; h.ny = n[1] * sg + F.f[1] * t; h.nz = n[2] * sg + F.f[2] * t;
      const l = 1 / Math.hypot(h.nx, h.ny, h.nz); h.nx *= l; h.ny *= l; h.nz *= l;
    }, {two: true, ao: false, hole: (u: number, v: number) => Math.abs(eOf(u, v)) > 0.5});
    S.grp(m);
    S.cap(add3(a, F.f, (ca / 2 - th * 0.8) * s), add3(b2, F.f, (cb / 2 - th * 0.35) * s), th * s, th * 0.42 * s);
    S.cap(add3(a, F.f, (ca * 0.2) * s), add3(b2, F.f, (cb * 0.2) * s), th * 0.9 * s, th * 0.36 * s);
    S.cap(add3(a, F.f, -ca * 0.5 * s), add3(b2, F.f, -cb * 0.5 * s), 0.006 * s, 0.004 * s);
    S.cap(add3(b2, F.f, -cb * 0.5 * s), add3(b2, F.f, (cb / 2 - th * 0.35) * s), 0.007 * s, th * 0.42 * s);
  };
  const WM = rm((h) => {
    setc(h, hx('#C9D2DD')); h.gl = 0.7; h.gp = 36;
    const z = (h.x - p[0]) * F.f[0] + (h.y - p[1]) * F.f[1] + (h.z - p[2]) * F.f[2], x = Math.abs((h.x - p[0]) * F.l[0] + (h.y - p[1]) * F.l[1] + (h.z - p[2]) * F.l[2]);
    const e = z / s + x / s * 0.5;
    if (Math.abs(e + 0.06) < 0.005 && x > 0.3 * s) { mulc(h, 0.62); h.dt = 1; }
    if (e > 0.42) mulc(h, 1.12);
  });
  for (const d of [-1, 1]) {
    wing(q(d * 0.12, -0.085, 0.24), q(d * 1.98, 0.12, -0.78), 1.02, 0.24, 0.05, WM);
    S.grp(rm(plainMat('#2C7DA0', 0.7, 36)));
    S.chain([q(d * 1.97, 0.115, -0.76), q(d * 2.05, 0.2, -0.85), q(d * 2.09, 0.36, -0.98)], [0.034 * s, 0.026 * s, 0.014 * s]);
    wing(q(d * 0.05, 0.07, -1.98), q(d * 0.74, 0.15, -2.36), 0.5, 0.2, 0.026, WM);
    // động cơ: vỏ rỗng, miệng hút, cánh quạt, ống xả, giá treo
    const E: V3 = [d * 0.7, -0.235, 0.36];
    S.grp(rm((h) => { setc(h, hx('#E8EDF2')); h.gl = 0.8; h.gp = 44; const z = h.lz / s; if (z > 0.62) { setc(h, hx('#BFC9D6')); h.dt = 1; } else if (Math.abs(z - 0.3) < 0.05) setc(h, hx('#2C7DA0')); }), {o: p, F});
    S.cap(q(E[0], E[1], 0.02), q(E[0], E[1], 0.56), 0.1 * s, 0.128 * s);
    S.cyl(q(E[0], E[1], 0.5), 0.24 * s, 0.1 * s, 0.1 * s, alongF(F), 0.001, {cut: true});
    S.tor(q(E[0], E[1], 0.62), 0.108 * s, 0.018 * s, F);
    S.grp((h) => { const a = Math.atan2(h.ly / s - E[1], h.lx / s - E[0]), r = Math.hypot(h.ly / s - E[1], h.lx / s - E[0]); setc(h, hx(m1(a * 3.5) > 0.5 ? '#5A6A80' : '#1B2636')); h.dt = 1; if (r < 0.03) setc(h, hx('#D8DEE6')); }, {o: p, F});
    S.cyl(q(E[0], E[1], 0.47), 0.03 * s, 0.1 * s, 0.1 * s, alongF(F));
    S.grp(rm(plainMat('#6A7688', 0.7, 30)));
    S.cap(q(E[0], E[1], -0.05), q(E[0], E[1], -0.2), 0.07 * s, 0.03 * s);
    S.cap(q(E[0], E[1] + 0.1, 0.32), q(d * 0.7, -0.06, 0.02), 0.028 * s, 0.028 * s);
    S.grp(emitMat(d > 0 ? '#FF5A4C' : '#4CE08A', 1), {cast: false});
    S.ell(q(d * 1.99, 0.13, -0.7), 0.018 * s);
  }
  // cánh đuôi đứng
  wing(q(0, 0.1, -1.86), q(0, 0.82, -2.36), 0.66, 0.27, 0.03, rm((h) => {
    setc(h, hx('#1F5F86')); h.gl = 0.7; h.gp = 36;
    const y = (h.x - p[0]) * F.u[0] + (h.y - p[1]) * F.u[1] + (h.z - p[2]) * F.u[2];
    if (Math.abs(y / s - 0.62) < 0.05) { setc(h, hx('#E9F1F6')); h.dt = 1; }
  }), F.l);
  // vòm ăng-ten vệ tinh trên lưng
  S.grp(WHITE);
  S.ell(q(0, 0.2, -0.15), [0.085 * s, 0.075 * s, 0.27 * s], F);
};
/** máy bay bay bằng ở tầng cao: tư thế + điểm vòm ăng-ten */
export const cruise = (f: number) => {
  const p: V3 = [0.1 * Math.sin(f * 0.02), 0.06 * Math.sin(f * 0.05), 0];
  const F = aimFr([1, 0.03 + 0.012 * Math.sin(f * 0.03), -0.32], [0.03 * Math.sin(f * 0.04), 1, 0]);
  return {p, F, dome: loc(p, F, [0, 0.27, -0.15])};
};
/** tầng mây dày dưới bụng, dải mây mỏng ở giữa, vệt khói sau động cơ; mây trôi lùi theo hướng bay */
export const cruiseSky = (S: Scn, w: World, p: V3, F: Fr) => {
  cloudSea(S, w, -15, {dep: 7, sc: 0.05, drift: 5});
  for (const d of [-1, 1]) contrail(S, loc(p, F, [d * 0.7, -0.23, -0.75]), add3(mul3(F.f, -1), [0, 0.17, 0]), 34, 0.05, 0.62, d * 3);
};

/* ═════════════ 7 · ĐIỂM CUỐI TRÊN MẶT ĐẤT ═════════════ */
export const atm = (S: Scn, p: V3, s: number, t: number) => {
  const q = place(p, ID, s);
  S.grp(rm(plainMat('#3E6E9E', 0.5, 30)));
  S.bx(q(-0.42, 0, -0.1), q(0.42, 1.75, 0.45), 0.04 * s);
  S.bx(q(-0.46, 1.6, -0.32), q(0.46, 1.86, 0.45), 0.03 * s);
  S.grp(rm(plainMat('#C9D4E3', 0.6, 30)));
  S.bx(q(-0.36, 0.62, -0.16), q(0.36, 1.52, -0.08), 0.02 * s);
  S.bx(q(-0.36, 0.78, -0.34), q(0.36, 0.86, -0.1), 0.015 * s);
  S.grp((h) => {
    setc(h, hx('#0F3D63'));
    h.em = 0.9;
    h.dt = 1;
    const v = m1((h.y - p[1]) / s * 9);
    if (v < 0.3 && h.x - p[0] < 0.1 * s) setc(h, hx('#8BE3F7'));
  }, {cast: false});
  S.bx(q(-0.24, 1.0, -0.18), q(0.24, 1.42, -0.155), 0.008 * s);
  S.grp(DARK);
  for (let i = 0; i < 12; i++) S.box(q(-0.2 + (i % 4) * 0.07, 0.875, -0.3 + Math.floor(i / 4) * 0.055), [0.026 * s, 0.01 * s, 0.02 * s], 0.004 * s);
  S.bx(q(-0.22, 0.67, -0.175), q(0.22, 0.71, -0.15), 0.004 * s);
  const out = 0.09 * clamp(Math.sin(t * 0.05) * 1.6 + 0.4);
  S.grp(rm(plainMat('#7FC79B', 0.2)));
  S.bx(q(-0.17, 0.68, -0.17 - out), q(0.17, 0.695, -0.1), 0.002 * s);
  S.grp(AM, {cast: false});
  S.bx(q(-0.36, 1.68, -0.335), q(0.36, 1.78, -0.318), 0.005 * s);
};
/** ổ khoá: open 0 = khoá chặt, 1 = bật càng */
export const padlock = (S: Scn, p: V3, s: number, open: number, col = '#D9A441', F: Fr = ID) => {
  const q = place(p, F, s);
  const y = 0.13 + 0.17 * open;
  S.grp(STEEL);
  const pts: V3[] = [q(-0.17, y - 0.08, 0)];
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * (1 - i / 10);
    pts.push(q(Math.cos(a) * 0.17, y + 0.14 + Math.sin(a) * 0.17, 0));
  }
  pts.push(q(0.17, y - 0.08 + 0.13 * clamp(open * 3), 0));
  S.chain(pts, [0.042 * s]);
  S.grp(rm(plainMat(col, 0.9, 34)));
  S.box(q(0, -0.12, 0), [0.29 * s, 0.24 * s, 0.1 * s], 0.05 * s, F);
  S.grp(plainMat('#1B2436', 0.3));
  S.cyl(q(0, -0.08, -0.106), 0.02 * s, 0.045 * s, 0.045 * s, alongF(F));
  S.box(q(0, -0.17, -0.096), [0.017 * s, 0.07 * s, 0.01 * s], 0.004 * s, F);
};
/** trụ sở ngân hàng nhỏ có hàng cột */
export const pylon = (S: Scn, p: V3, s: number) => {
  const q = place(p, ID, s);
  S.grp(rm(plainMat('#AEBBD0', 0.7, 30)));
  lattice(S, q, 0, 1.9, 0.27, 0.06, 6, 0.012 * s);
  for (const [y, w] of [[1.25, 0.62], [1.62, 0.46]]) {
    S.cap(q(-w, y, 0), q(w, y, 0), 0.02 * s);
    S.cap(q(-w, y, 0), q(0, y + 0.2, 0), 0.011 * s);
    S.cap(q(w, y, 0), q(0, y + 0.2, 0), 0.011 * s);
  }
  S.grp(AM, {cast: false});
  for (const [y, w] of [[1.25, 0.6], [1.62, 0.44]]) for (const d of [-1, 1]) S.ell(q(d * w, y - 0.07, 0), 0.032 * s);
};
export const house = (S: Scn, p: V3, s: number, col: string, F: Fr = ID) => {
  const q = place(p, F, s);
  S.grp(rm(plainMat(col, 0.1)));
  S.box(q(0, 0.32, 0), [0.62 * s, 0.32 * s, 0.45 * s], 0.01 * s, F);
  S.grp(rm(plainMat('#6B4B45', 0.1)));
  for (const d of [-1, 1]) {
    const n = nrm3(add3(mul3(F.u, 1), F.f, d * 0.62));
    const R = aimFr(n, F.l);
    S.box(q(0, 0.79, d * 0.26), [0.035 * s, 0.0, 0.0].map((_, i) => (i === 2 ? 0.02 * s : i === 0 ? 0.33 * s : 0.7 * s)) as V3, 0.006 * s, {l: cross3(R.f, F.l), u: F.l, f: R.f});
  }
  S.grp(emitMat('#FFD596', 0.8), {cast: false});
  for (const x of [-0.36, 0.36]) S.box(q(x, 0.36, -0.452), [0.11 * s, 0.1 * s, 0.006 * s], 0.003 * s, F);
  S.grp(rm(plainMat('#E2E8F0', 0.2)));
  S.box(q(0, 0.23, -0.455), [0.09 * s, 0.22 * s, 0.008 * s], 0.003 * s, F);
};
/** đường ống dầu khí có van điều khiển từ xa */
export const pipeline = (S: Scn, p: V3, s: number, valve: number) => {
  const q = place(p, ID, s);
  const PR = 0.19;
  /** thép sơn mờ: mối hàn chu vi mỗi đốt ống, gỉ rỉ xuống từ mối hàn, bụi cát bám nửa trên */
  S.grp(rm((h) => {
    const x = h.lx / s, y = h.ly / s - 0.5, z = h.lz / s, k = clamp(1.6 - (h.fp / s) * 45), e = Math.abs(((x + 1.65 + 330) % 3.3) - 1.65);
    setc(h, hx('#A3A9A8'));
    mulc(h, 0.8 + 0.3 * n3(x * 1.6, y * 5, z * 5) + 0.12 * n3(x * 14, y * 30, z * 30));
    const dr = n3(x * 24, 3, z > 0 ? 1 : 7), rust = Math.max(0, (dr - 0.5) * 2) * clamp((0.5 - e) * 2.4) * clamp(0.65 - y * 3) + 0.7 * clamp((0.055 - e) * 30);
    h.r += (124 - h.r) * rust * 0.75; h.g += (78 - h.g) * rust * 0.75; h.b += (50 - h.b) * rust * 0.75;
    if (y > 0.09) { const d = clamp((y - 0.09) * 9) * (0.4 + 0.6 * n3(x * 5, 1, z * 9)); h.r += (190 - h.r) * d * 0.6; h.g += (156 - h.g) * d * 0.6; h.b += (112 - h.b) * d * 0.6; }
    if (e < 0.016) mulc(h, 1 + k * 0.5 * (n3(x * 60, Math.atan2(y, z) * 22, 4) - 0.55));
    if (Math.abs(e - 0.02) < 0.004) mulc(h, 1 - 0.4 * k);
    h.gl = 0.12; h.gp = 12; h.gk = 0.12;
  }), {o: p, F: ID});
  S.cap(q(-46, 0.5, 0), q(46, 0.5, 0), PR * s);
  for (let i = -3; i <= 3; i++) S.cyl(q(i * 3.3 - 0.014, 0.5, 0), 0.028 * s, (PR + 0.007) * s, (PR + 0.007) * s, alongL(ID), 0.006 * s);
  /* gối đỡ bê tông, đai thép */
  S.grp(CONC);
  for (const x of [-22, -18, -14.4, -10.8, -7.2, -4.8, -2.4, 2.4, 4.8, 7.2, 10.8, 14.4, 18, 22]) S.box(q(x, 0.12, 0), [0.11 * s, 0.22 * s, 0.24 * s], 0.006 * s);
  S.grp(rm(plainMat('#6C7076', 0.2, 16, {n: 0.3, fr: 18, grit: 0.1})));
  for (const x of [-4.8, -2.4, 2.4, 4.8]) S.cyl(q(x - 0.035, 0.5, 0), 0.07 * s, (PR + 0.012) * s, (PR + 0.012) * s, alongL(ID), 0.003 * s);
  /** mặt bích đôi có gioăng và vòng bu-lông */
  const flange = (x: number, bolts: boolean) => {
    for (const d of [-0.034, 0.006]) S.cyl(q(x + d, 0.5, 0), 0.028 * s, 0.275 * s, 0.275 * s, alongL(ID), 0.003 * s);
    if (bolts) for (let i = 0; i < 12; i++) { const a = (i + 0.5) * Math.PI / 6; S.cyl(q(x - 0.06, 0.5 + Math.sin(a) * 0.235, Math.cos(a) * 0.235), 0.12 * s, 0.017 * s, 0.017 * s, alongL(ID), 0.002 * s); }
  };
  for (const x of [-1.2, -0.36, 0.36, 1.2]) flange(x, true);
  for (const x of [-7.2, 7.2]) flange(x, false);
  /* thân van cổng: ống thắt, nắp chụp bắt bu-lông, trục, hộp truyền động */
  S.grp(rm(plainMat('#A67A3A', 0.14, 14, {n: 0.45, fr: 9, grit: 0.13})));
  S.cyl(q(-0.34, 0.5, 0), 0.68 * s, 0.215 * s, 0.215 * s, alongL(ID), 0.01 * s);
  S.box(q(0, 0.56, 0), [0.17 * s, 0.27 * s, 0.15 * s], 0.03 * s);
  S.cyl(q(0, 0.83, 0), 0.03 * s, 0.2 * s, 0.2 * s, ID, 0.003 * s);
  S.cyl(q(0, 0.866, 0), 0.03 * s, 0.2 * s, 0.2 * s, ID, 0.003 * s);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; S.cyl(q(Math.cos(a) * 0.17, 0.81, Math.sin(a) * 0.17), 0.11 * s, 0.014 * s, 0.014 * s); }
  S.cyl(q(0, 0.89, 0), 0.24 * s, 0.075 * s, 0.06 * s);
  S.grp(rm(plainMat('#5F6B78', 0.16, 14, {n: 0.3, fr: 12, grit: 0.1})));
  S.box(q(0, 1.22, 0), [0.19 * s, 0.13 * s, 0.14 * s], 0.012 * s);
  for (const x of [-0.12, -0.04, 0.04, 0.12]) S.box(q(x, 1.22, -0.142), [0.012 * s, 0.1 * s, 0.012 * s], 0.002 * s);
  S.cap(q(0.19, 1.2, 0), q(0.34, 1.0, 0.04), 0.013 * s); S.cap(q(0.34, 1.0, 0.04), q(0.36, 0.1, 0.05), 0.013 * s);
  const a = valve * Math.PI;
  const W: Fr = {l: [Math.cos(a), Math.sin(a), 0], u: [0, 0, 1], f: [-Math.sin(a), Math.cos(a), 0]};
  S.grp(rm(plainMat('#9E4440', 0.18, 16, {n: 0.3, fr: 14, grit: 0.08})));
  S.tor(q(0, 0.98, -0.2), 0.2 * s, 0.022 * s, W);
  for (let i = 0; i < 3; i++) {
    const b = a + (i * Math.PI) / 3;
    S.cap(q(Math.cos(b) * 0.2, 0.98 + Math.sin(b) * 0.2, -0.2), q(-Math.cos(b) * 0.2, 0.98 - Math.sin(b) * 0.2, -0.2), 0.013 * s);
  }
};

/* ═════════════ 8 · LÁT CẮT ĐƯỜNG PHỐ ═════════════ */
export const CABLE_Y = -0.62;
export const CABLE_Z = -0.62;
/** núi: các khối nón xếp lớp, chỏm tuyết theo độ cao */
export const mountains = (S: Scn, z: number, s: number, n = 6) => {
  S.grp((h) => {
    setc(h, hx('#4B5D7C'));
    mulc(h, 0.8 + 0.4 * n3(h.x * 2.4, h.y * 5, h.z * 2.4));
    const y = h.y / s + 0.18 * (n3(h.x * 7, 0, h.z * 7) - 0.5);
    if (y > 1.25) setc(h, hx('#DCE6F2'));
  });
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 1.35 * s, H = (1.5 + 0.9 * rnd(i * 3 + 1)) * s;
    S.cyl([x, -0.1, z + rnd(i * 5) * 0.8], H, 1.25 * s, 0.05 * s, ID, 0.02, {k: 0.05});
  }
};

/* ═════════════ 9 · PHÒNG LAB ═════════════ */
export const LAB = {x: -1.12, y: 0.98, w: 2.24, h: 1.26, z: 2.3};
export const labSet = (S: Scn, t: number, k = 1) => {
  S.quad([-4.5, 0, -4], [9, 0, 0], [0, 0, 7.5], [0, 1, 0], (h) => {
    setc(h, hx('#3B475E'));
    const g = Math.min(Math.abs(m1(h.x / 0.8) - 0.5), Math.abs(m1(h.z / 0.8) - 0.5));
    if (g < 0.03) h.dt = 1;
    if (g < 0.008) mulc(h, 0.7);
    h.gl = 0.3;
    h.rf = 0.1;
  });
  S.quad([-4.5, 0, 3.4], [9, 0, 0], [0, 3.4, 0], [0, 0, -1], (h) => {
    setc(h, hx('#3E4D69'));
    if (h.y < 1.0) setc(h, hx('#303D57'));
    if (Math.abs(h.y - 1.0) < 0.02) setc(h, hx('#7387A8'));
  });
  S.quad([-4.5, 0, -4], [0, 0, 7.5], [0, 3.4, 0], [1, 0, 0], plainMat('#35435D'));
  S.quad([4.5, 0, -4], [0, 0, 7.5], [0, 3.4, 0], [-1, 0, 0], plainMat('#35435D'));
  // bàn gỗ, chân thép
  S.grp(rm(plainMat('#A87A50', 0.35, 24, {n: 0.1, fr: 9})));
  S.bx([-1.7, 0.72, 1.55], [1.7, 0.78, 2.6], 0.012);
  S.grp(DARK);
  for (const x of [-1.6, 1.6]) for (const z of [1.65, 2.5]) S.bx([x - 0.03, 0, z - 0.03], [x + 0.03, 0.72, z + 0.03], 0.005);
  // màn hình
  S.bx([LAB.x - 0.04, LAB.y - 0.04, LAB.z + 0.003], [LAB.x + LAB.w + 0.04, LAB.y + LAB.h + 0.04, LAB.z + 0.07], 0.02);
  S.bx([-0.05, 0.8, LAB.z + 0.04], [0.05, 1.1, LAB.z + 0.1], 0.01);
  S.bx([-0.3, 0.775, LAB.z - 0.1], [0.3, 0.795, LAB.z + 0.16], 0.008);
  S.quad([LAB.x, LAB.y, LAB.z - 0.004], [LAB.w, 0, 0], [0, LAB.h, 0], [0, 0, -1], (h) => {
    setc(h, hx('#0D1B31'));
    mixc(h, [22, 70, 104], 0.45 * k * sstep(2.3, 0.9, h.y));
    h.em = 0.95;
  }, {id: 'scr', ao: false});
  // bàn phím, thẻ thu cắm cáp, cốc, đèn bàn, sách
  S.grp(rm(plainMat('#CBD5E1', 0.3)));
  S.bx([-0.42, 0.78, 1.68], [0.32, 0.8, 1.9], 0.008);
  S.grp(DARK);
  for (let i = 0; i < 30; i++) S.box([-0.37 + (i % 10) * 0.071, 0.805, 1.73 + Math.floor(i / 10) * 0.06], [0.029, 0.006, 0.023], 0.004);
  tunerCard(S, [1.05, 0.81, 1.86], 1.15);
  S.grp(plainMat('#1B2436', 0.4));
  S.chain([[0.8, 0.84, 1.88], [0.68, 0.8, 1.95], [0.66, 0.79, 2.3], [0.9, 0.79, 2.58], [1.5, 0.79, 2.62], [1.75, 1.3, 3.3], [1.75, 3.2, 3.36]], [0.011]);
  S.grp(rm(plainMat('#C2553F', 0.4)));
  S.cyl([-0.85, 0.78, 1.82], 0.11, 0.045);
  S.grp(STEEL);
  S.chain([[-1.45, 0.79, 2.2], [-1.5, 1.2, 2.25], [-1.28, 1.42, 2.05]], [0.013]);
  S.cyl([-1.45, 0.78, 2.2], 0.02, 0.1);
  S.cyl([-1.26, 1.34, 2.02], 0.1, 0.1, 0.04);
  S.grp(emitMat('#FFDCA3', 1), {cast: false});
  S.ell([-1.26, 1.345, 2.02], [0.075, 0.02, 0.075]);
  // giá sách
  S.grp(rm(plainMat('#5B4A44', 0.15)));
  for (const y of [1.35, 1.9, 2.45]) S.bx([2.05, y, 3.05], [4.1, y + 0.035, 3.38], 0.005);
  for (let i = 0; i < 24; i++) {
    const y = [1.385, 1.935][i % 2], x = 2.15 + Math.floor(i / 2) * 0.155, H = 0.27 + 0.13 * rnd(i * 3);
    S.grp(rm(plainMat(['#2E8B9E', '#C98A3A', '#7C8BA6', '#8C4A47', '#D7DFEA'][Math.floor(rnd(i * 7) * 5)], 0.15)));
    S.bx([x, y, 3.1], [x + 0.06 + 0.06 * rnd(i), y + H, 3.34], 0.005);
  }
  // bảng trắng ghi hình học quỹ đạo
  S.grp(STEEL);
  S.bx([-3.9, 1.15, 3.33], [-1.75, 2.45, 3.39], 0.01);
  S.quad([-3.84, 1.21, 3.325], [2.03, 0, 0], [0, 1.18, 0], [0, 0, -1], (h) => {
    setc(h, hx('#D5DEE9'));
    const x = h.x + 3.25, y = h.y - 1.72;
    const r = Math.hypot(x, y), R = Math.hypot(x, y);
    h.dt = 1;
    if (Math.abs(r - 0.2) < 0.012) setc(h, hx('#2C6E9E'));
    if (Math.abs(R - 0.46) < 0.007 && x > -0.2) setc(h, hx('#8092AC'));
    const u = x - 0.2 * 0.7, v = y;
    if (x > 0.1 && x < 1.1 && Math.abs(Math.abs(v) - (1.1 - x) * 0.17) < 0.008 && u > 0) setc(h, hx('#C98A3A'));
    if (Math.hypot(x - 1.1, y) < 0.035) setc(h, hx('#C24A47'));
  });
  S.grp(emitMat('#E9F3FF', 0.85 + 0.02 * Math.sin(t * 0.02)), {cast: false});
  for (const x of [-1.9, 1.9]) S.bx([x - 0.6, 3.25, 0.6], [x + 0.6, 3.29, 0.75], 0.005);
};

/* ═════════════ 10 · RADIO Ô TÔ ═════════════ */
export const RADIO = {x: -0.92, y: 0.62, w: 1.84, h: 0.46, z: -0.055};
export const carRadio = (S: Scn, tune: number) => {
  S.grp(rm(plainMat('#5A4236', 0.35, 22, {n: 0.1, fr: 20})));
  S.bx([-9, 0.0, 0.05], [9, 1.75, 0.6], 0.12);
  S.bx([-9, 1.62, -0.35], [9, 1.92, 0.6], 0.14, {k: 0.05});
  S.grp(rm(plainMat('#AEB9C9', 0.95, 40)));
  S.bx([-1.75, 0.3, -0.04], [1.75, 1.32, 0.1], 0.06);
  S.grp(plainMat('#1B2436', 0.5));
  S.bx([-1.66, 0.38, -0.05], [1.66, 1.24, 0.0], 0.05);
  S.quad([RADIO.x, RADIO.y, RADIO.z], [RADIO.w, 0, 0], [0, RADIO.h, 0], [0, 0, -1], (h) => {
    setc(h, hx('#F2D9A6'));
    mixc(h, [240, 170, 80], 0.5 * Math.abs(h.x) / 0.92);
    h.em = 0.8;
  }, {id: 'dial', ao: false});
  for (const d of [-1, 1]) {
    const a = d > 0 ? tune * 5 : 0.6;
    S.grp(rm(plainMat('#C9D2DF', 0.95, 40)));
    S.cyl([d * 1.3, 0.85, -0.2], 0.16, 0.17, 0.19, {l: [1, 0, 0], u: [0, 0, 1], f: [0, 1, 0]}, 0.02);
    S.grp(DARK);
    S.cap([d * 1.3 + Math.cos(a) * 0.05, 0.85 + Math.sin(a) * 0.05, -0.205], [d * 1.3 + Math.cos(a) * 0.14, 0.85 + Math.sin(a) * 0.14, -0.205], 0.012);
  }
  S.grp(rm(plainMat('#D7DFEA', 0.8, 34)));
  for (let i = 0; i < 5; i++) S.box([-0.72 + i * 0.36, 0.48, -0.07], [0.14, 0.05, 0.035], 0.015);
  S.grp(DARK);
  for (const d of [-1, 1]) for (let i = 0; i < 6; i++) S.box([d * 2.5, 0.45 + i * 0.16, 0.04], [0.5, 0.035, 0.03], 0.02);
};

/* ═════════════ 11 · MÂY, KHUNG TV, TRÌNH TỰ CẢNH ═════════════ */
export const clouds = (S: Scn, t: number, y: number, z: number, n = 5, seed = 0, spread = 14) => {
  S.grp(plainMat('#C6D3E6', 0, 10), {cast: false, ao: 0});
  for (let i = 0; i < n; i++) {
    const X = m1(rnd(seed + i * 4.7) - t * 0.0011 * (0.8 + 0.4 * rnd(i))) * spread - spread / 2;
    const Z = z + rnd(seed + i * 2.9) * 4, Y = y + (rnd(seed + i * 8.3) - 0.5) * 0.7;
    for (let j = 0; j < 4; j++) S.ell([X + (j - 1.5) * 0.55, Y + 0.12 * (j % 2), Z + 0.2 * rnd(i + j)], [0.62, 0.26 + 0.12 * rnd(i * 3 + j), 0.45], ID, {k: 0.16});
  }
};
export const TV = {x: -1.2, y: 0.62, w: 2.4, h: 1.35, z: -0.06};
export const tvSet = (S: Scn, t: number, lock: number) => {
  S.grp(rm(plainMat('#8A6A4C', 0.25, 20, {n: 0.1, fr: 10})));
  S.bx([-1.6, 0, -0.35], [1.6, 0.42, 0.45], 0.02);
  S.grp(DARK);
  S.bx([TV.x - 0.06, TV.y - 0.06, -0.05], [TV.x + TV.w + 0.06, TV.y + TV.h + 0.06, 0.06], 0.025);
  S.bx([-0.5, 0.42, -0.2], [0.5, 0.45, 0.2], 0.01);
  S.bx([-0.08, 0.44, -0.02], [0.08, 0.6, 0.05], 0.01);
  S.quad([TV.x, TV.y, TV.z], [TV.w, 0, 0], [0, TV.h, 0], [0, 0, -1], (h) => {
    const x = h.x, y = h.y - TV.y;
    h.dt = 1;
    // sân bóng đang phát, khoá vào thì vỡ thành ô xáo trộn
    setc(h, m1(x * 1.7 + y * 0.35) < 0.5 ? hx('#3E9A5E') : hx('#358A53'));
    if (Math.abs(x + (y - 0.6) * 0.1) < 0.012 || Math.abs(Math.hypot(x, (y - 0.62) * 1.6) - 0.36) < 0.012 || Math.abs(y - 0.08) < 0.01 || Math.abs(y - 1.1) < 0.01) setc(h, hx('#EAF6EC'));
    if (y > 1.14) setc(h, hx('#24426B'));
    for (let i = 0; i < 8; i++) {
      const px = Math.sin(i * 2.4 + t * 0.021 * (1 + 0.2 * i)) * 0.95, py = 0.25 + 0.7 * rnd(i * 3) + 0.06 * Math.sin(t * 0.04 + i);
      if (Math.abs(x - px) < 0.028 && Math.abs(y - py) < 0.075) setc(h, i % 2 ? hx('#F0524F') : hx('#F8FAFC'));
    }
    if (Math.hypot(x - Math.sin(t * 0.045) * 0.7, y - 0.5 - 0.25 * Math.sin(t * 0.07)) < 0.024) setc(h, [255, 255, 255]);
    if (lock > 0.01) {
      const a = Math.floor(x * 14), b = Math.floor(y * 14);
      const r = rnd(a * 7.1 + b * 13.3 + Math.floor(t / 7) * 3.7);
      if (rnd(a * 3.3 + b * 9.7) < lock * 1.02) setc(h, r > 0.72 ? hx('#5D7FA8') : r > 0.4 ? hx('#33496C') : hx('#1E2F4C'));
    }
    h.em = 0.9;
  }, {ao: false});
};
/** đoạn xích giữa hai điểm */
export const chainLinks = (S: Scn, a: V3, b: V3, r: number) => {
  const d = nrm3(sub3(b, a)), L = len3(sub3(b, a)), n = Math.max(2, Math.round(L / (r * 2.6)));
  const B = aimFr(d);
  S.grp(STEEL);
  for (let i = 0; i < n; i++) {
    const p = add3(a, d, ((i + 0.5) / n) * L);
    const w = i % 2 ? B.l : B.u;
    S.cap(add3(add3(p, w, r * 0.5), d, -r * 0.8), add3(add3(p, w, r * 0.5), d, r * 0.8), r * 0.22);
    S.cap(add3(add3(p, w, -r * 0.5), d, -r * 0.8), add3(add3(p, w, -r * 0.5), d, r * 0.8), r * 0.22);
    S.cap(add3(add3(p, w, -r * 0.5), d, r * 0.8), add3(add3(p, w, r * 0.5), d, r * 0.8), r * 0.22);
    S.cap(add3(add3(p, w, -r * 0.5), d, -r * 0.8), add3(add3(p, w, r * 0.5), d, -r * 0.8), r * 0.22);
  }
};
