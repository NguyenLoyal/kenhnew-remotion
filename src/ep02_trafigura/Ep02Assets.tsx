/** TẬP #2 — TRAFIGURA: bảng màu "Forensic Blueprint", vật liệu, máy quay theo nhịp, khung cảnh DOCU_CINEMA, nhãn kỹ thuật.
 *  Thế giới ngoài trời liền mạch (trời, mặt biển, sương chân trời) dùng lại thư viện Ep01World chỉ đọc, không sửa tập 1. */
import React from 'react';
import {COND, Film, SANS, docuCinemaEnv, rimMat, type Rim} from '../core/CoreKit';
import {Ray, emitMat, plainMat, type Mat, type Scn} from '../core/CoreRay';
import {
  ID, add3, cam, clamp, cross3, depthOf, dot3, ez, f1, f2, hx, lerp, loc, mix3, mul3, nrm3, pj, ramp, rnd,
  type Fr, type Env, type HCam, type L3D, type V3,
} from '../core/CoreEng';
import {skyDome, type World} from '../ep01_dontlookup/Ep01World';
import {mark} from '../ep01_dontlookup/Ep01Guide';

/* ═════════════ BẢNG MÀU ═════════════ */
/** nền xanh đêm sâu, cobalt + hổ phách, đỏ chỉ cho cảnh báo */
export const BP = {
  night: '#0B1220', panel: '#101B30', line: '#24375A', cobalt: '#3D74FF', cobalt2: '#6E9BFF', amber: '#F5A524', amber2: '#FFC861',
  red: '#FF5A52', green: '#3EE6A0', ink: '#E6EDF7', dim: '#8FA3C2', steel: '#5B6F8F',
} as const;

/* ═════════════ VẬT LIỆU ═════════════ */
export const RAY_H = 0.5;
/** độ mịn hàng quét khi cảnh bị thu nhỏ trong chuyển cảnh (undefined = RAY_H) */
export const RayQ = React.createContext<number | undefined>(undefined);
/** viền lạnh từ bầu trời đêm, viền ấm từ đèn pha cảng */
export const RIMS: Rim[] = [
  {col: '#6E9BFF', d: [0.8, 0.45, 0.3], k: 0.6},
  {col: '#F5A524', d: [-0.85, 0.4, 0.2], k: 0.5},
];
export const rm = (m: Mat) => rimMat(m, RIMS);
export const STEEL = rm(plainMat('#7F90AA', 0.45, 26, {n: 0.14, fr: 12, grit: 0.07}));
export const DARK = rm(plainMat('#2A3650', 0.25, 20, {grit: 0.08}));
export const BLACKM = rm(plainMat('#161C28', 0.3, 24, {grit: 0.05}));
export const RUBBER = plainMat('#1A1D24', 0.15, 12, {grit: 0.1});
export const PAPER = plainMat('#E9E4D6', 0.05, 8, {n: 0.06, fr: 40, grit: 0.04});
export const CY = emitMat('#4FD8F2', 1);
export const AM = emitMat('#F7B23B', 1);
export const LAMP = emitMat('#FFD79A', 1);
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
/** đổi trục để hình trụ nằm dọc theo f hoặc l */
export const alongF = (F: Fr): Fr => ({l: F.l, u: F.f, f: F.u});
export const alongL = (F: Fr): Fr => ({l: F.u, u: F.l, f: F.f});
/** xoay quanh trục đứng */
export const yawFr = (deg: number): Fr => {
  const a = (deg * Math.PI) / 180;
  return {l: [Math.cos(a), 0, -Math.sin(a)], u: [0, 1, 0], f: [Math.sin(a), 0, Math.cos(a)]};
};

/** góc `deg` của mannequin (facing) để mặt nhìn từ a về b trên mặt sàn */
export const faceDeg = (a: V3, b: V3) => (Math.atan2(b[0] - a[0], -(b[2] - a[2])) * 180) / Math.PI;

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

/* ═════════════ NỀN TRỜI (TRONG NHÀ) + KHUNG CẢNH ═════════════ */
export type SkyKind = 'night' | 'studio';
const SKIES: Record<SkyKind, [string, string, string]> = {
  night: ['#0B1430', '#1B2F57', '#3F6390'],
  studio: ['#0E1728', '#152238', '#1B2B46'],
};
const FOGS: Record<SkyKind, string> = {night: '#2A4468', studio: '#141F33'};
const LIGHTS: Record<SkyKind, {amb: V3; L: L3D[]}> = {
  night: {amb: [0.24, 0.28, 0.38], L: [{p: [-6, 7, -6], c: [0.85, 0.95, 1.2], r: 13}, {p: [6, 4, 3], c: [0.95, 0.66, 0.34], r: 8}]},
  studio: {amb: [0.22, 0.24, 0.3], L: [{p: [-4.5, 6.5, -5], c: [1.5, 1.2, 0.9], r: 11}, {p: [6, 4, 1], c: [0.25, 0.6, 1.0], r: 9}]},
};
/** tấm phông tự sáng đặt xa, vuông góc máy quay (trong nhà gần như luôn bị tường che) */
const SKY_D = 400;
const skyWall = (S: Scn, c: HCam, kind: SkyKind, env: Env) => {
  const a = ((c.yaw ?? 0) * Math.PI) / 180, p = ((c.pitch ?? 0) * Math.PI) / 180;
  const R: V3 = [Math.cos(a), 0, -Math.sin(a)];
  const U: V3 = [Math.sin(a) * Math.sin(p), Math.cos(p), Math.cos(a) * Math.sin(p)];
  const W: V3 = [Math.sin(a) * Math.cos(p), -Math.sin(p), Math.cos(a) * Math.cos(p)];
  const m = SKY_D / c.F, w = 620 * m, h = 450 * m;
  const O = add3([c.X, c.Y, c.Z], W, SKY_D);
  const [A, B, D] = SKIES[kind].map(hx);
  const q = Math.min(env.fmax ?? 0.96, 1 - Math.exp(-SKY_D / env.fd)) * 0.3, fog = hx(env.fog);
  S.quad(add3(add3(O, R, -w), U, -h), mul3(R, 2 * w), mul3(U, 2 * h), mul3(W, -1), (t) => {
    const y = (c.cy ?? 270) - ((t.x - O[0]) * U[0] + (t.y - O[1]) * U[1] + (t.z - O[2]) * U[2]) / m;
    const k = clamp(1 - y / 540);
    const i = k < 0.62 ? k / 0.62 : (k - 0.62) / 0.38, P = k < 0.62 ? A : B, Q = k < 0.62 ? B : D;
    t.r = (P[0] + (Q[0] - P[0]) * i - fog[0] * q) / (1 - q);
    t.g = (P[1] + (Q[1] - P[1]) * i - fog[1] * q) / (1 - q);
    t.b = (P[2] + (Q[2] - P[2]) * i - fog[2] * q) / (1 - q);
    t.em = 1;
  }, {id: 'sky', ao: false, two: true});
};
/** sao trên nền trời đêm ngoài cảng */
const Stars: React.FC<{c: HCam; n: number}> = ({c, n}) => (
  <g>
    {Array.from({length: n}, (_, i) => {
      const y = 0.08 + rnd(i * 2.7) * 0.92, th = rnd(i * 5.3) * Math.PI * 2, r = Math.sqrt(1 - y * y);
      const p = add3([c.X, c.Y, c.Z], [Math.cos(th) * r, y, Math.sin(th) * r], 900);
      if (depthOf(c, p) < 60) return null;
      const q = pj(c, p);
      if (q[0] < -4 || q[0] > 964 || q[1] < -4 || q[1] > 544) return null;
      const s = rnd(i * 9.1);
      return <circle key={i} cx={f1(q[0])} cy={f1(q[1])} r={f2(0.45 + s * s)} fill={s > 0.8 ? '#FFE3B8' : '#C9DBF5'} opacity={f2(0.2 + 0.55 * s)} />;
    })}
  </g>
);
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
  fog?: string;
  build: (S: Scn) => void;
  under?: React.ReactNode;
  over?: Record<string, React.ReactNode>;
  children?: React.ReactNode;
}> = ({f, c, kind = 'studio', w, L, amb, fd = 60, fog, build, under, over, children}) => {
  const q = React.useContext(RayQ);
  const env = w
    ? docuCinemaEnv(c, {fd: w.fd * 5, fog: fog ?? w.hor, fmax: 0.9, amb: amb ?? w.amb, L: L ?? w.L})
    : docuCinemaEnv(c, {fd, fog: fog ?? FOGS[kind], amb: amb ?? LIGHTS[kind].amb, L: L ?? LIGHTS[kind].L});
  return (
    <Film f={f} bg={BP.night}>
      <Ray
        e={env}
        h={q ?? RAY_H}
        build={(S) => {
          S.shN = 1;
          if (w) skyDome(S, c, w); else skyWall(S, c, kind, env);
          build(S);
        }}
        over={{sky: <>{w && <Stars c={c} n={w.stars} />}{under}</>, ...over}}
      />
      {children}
    </Film>
  );
};

/* ═════════════ NHÃN KỸ THUẬT ═════════════ */
/** chữ neo giữa một điểm trong cảnh */
export const Tag: React.FC<{c: HCam; p: V3; f: number; at: number; out?: number; text: string; col?: string; size?: number; dy?: number}> = ({c, p, f, at: a, out = 1e9, text, col = BP.amber, size = 15, dy = 0}) => {
  const k = Math.min(ez((f - a) / 12), 1 - ramp(f, out, 9));
  if (k <= 0.005 || depthOf(c, p) < 0.2) return null;
  mark('tag', f, a);
  const [x, y] = pj(c, p);
  const w = text.length * (size * 0.68 + 1) + 20;
  return (
    <g opacity={f2(k)} transform={`translate(${f1(x)} ${f1(y + dy + 8 * (1 - k))})`}>
      <rect x={f1(-w / 2)} y={f1(-size * 0.95)} width={f1(w)} height={f1(size * 1.72)} rx={3} fill={BP.night} opacity={0.84} />
      <rect x={f1(-w / 2)} y={f1(-size * 0.95)} width={2.4} height={f1(size * 1.72)} fill={col} />
      <text y={f1(size * 0.28)} textAnchor="middle" fontFamily={SANS} fontSize={size} fontWeight={700} letterSpacing={1} fill={BP.ink}>{text}</text>
    </g>
  );
};
/** số liệu lớn đặt ở vùng trống của khung hình */
export const BigStat: React.FC<{f: number; at: number; out?: number; x: number; y: number; big: string; small: string; col?: string; anchor?: 'start' | 'end'; size?: number}> = ({f, at: a, out = 1e9, x, y, big, small, col = BP.amber, anchor = 'start', size = 52}) => {
  const k = Math.min(ez((f - a) / 16), 1 - ramp(f, out, 10));
  if (k <= 0.005) return null;
  mark('tag', f, a);
  const s = anchor === 'start' ? 1 : -1;
  return (
    <g opacity={f2(k)} transform={`translate(${f1(x - s * 14 * (1 - k))} ${y})`} textAnchor={anchor}>
      <rect x={s > 0 ? -14 : 11.6} y={f1(-size * 0.85)} width={2.4} height={f1((size * 0.85 + 26) * k)} fill={col} />
      <text fontFamily={COND} fontSize={size} fontWeight={700} fill={BP.ink} stroke={BP.night} strokeWidth={4} strokeOpacity={0.6} paintOrder="stroke">{big}</text>
      <text y={22} fontFamily={SANS} fontSize={14} fontWeight={700} letterSpacing={1.6} fill={col} stroke={BP.night} strokeWidth={3} strokeOpacity={0.6} paintOrder="stroke">{small}</text>
    </g>
  );
};
/** thẻ chương gọn, không che cảnh */
export const Chapter: React.FC<{f: number; from: number; to: number; no: string; title: string}> = ({f, from, to, no, title}) => {
  const k = Math.min(ez((f - from - 4) / 18), 1 - ramp(f, to - 12, 12));
  if (k <= 0.005) return null;
  return (
    <g opacity={f2(k)} transform={`translate(${f1(64 - 18 * (1 - k))} 420)`}>
      <rect x={-12} y={-24} width={f1(Math.max(240, title.length * 21 + 30))} height={92} fill={BP.night} opacity={0.6} />
      <text fontFamily={SANS} fontSize={15} fontWeight={700} letterSpacing={3} fill={BP.amber}>{no}</text>
      <rect y={10} width={f1(210 * k)} height={2} fill={BP.amber} />
      <text y={52} fontFamily={COND} fontSize={40} fontWeight={700} letterSpacing={0.5} fill={BP.ink}>{title}</text>
    </g>
  );
};
/** đường gấp khúc 3D phát sáng (hải trình, dòng tiền) */
export const Path3: React.FC<{c: HCam; pts: V3[]; col: string; w?: number; k?: number; glow?: boolean; dash?: string}> = ({c, pts, col, w = 1.4, k = 1, glow, dash}) => {
  if (k <= 0.01) return null;
  const P = pts.filter((p) => depthOf(c, p) > 0.15).map((p) => pj(c, p));
  if (P.length < 2) return null;
  const d = `M${P.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={f2(k)}>
      {glow && <path d={d} stroke={col} strokeWidth={f1(w * 4)} strokeOpacity={0.22} />}
      <path d={d} stroke={col} strokeWidth={f1(w)} strokeDasharray={dash} />
    </g>
  );
};
