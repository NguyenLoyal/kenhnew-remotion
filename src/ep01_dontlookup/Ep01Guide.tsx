/** LỚP ĐỒ HOẠ DẪN MẮT 2D: mũi tên cong, dấu ?, bộ đếm, khoá/khiên HUD phẳng, thanh so sánh, đường dẫn chú thích.
 *  Toạ độ theo viewBox 960×540. Mỗi hình báo mốc xuất hiện qua guideLog; scripts/gen_ep01_cues.mjs gom lại thành
 *  guide_cues.json để tiếng động (Ep01Sfx) rơi đúng cùng một frame. */
import React from 'react';
import {COND, DOCU, SANS} from '../core/CoreKit';
import {clamp, depthOf, ez, f1, f2, lerp, pj, ramp, rnd, type HCam, type V3} from '../core/CoreEng';
import {easeOutExpo, springOut} from '../rules/motionTokens';

export type P2 = [number, number];
/** chỉ bật khi chạy scripts/gen_ep01_cues.mjs; lúc render luôn là null */
export const guideLog: {on: null | ((kind: string, at: number) => void)} = {on: null};
export const mark = (kind: string, f: number, at: number, o = 1) => { if (guideLog.on && o > 0.01 && f >= at && f < at + 6) guideLog.on(kind, at); };
const NIGHT = '#0B1428', RED = '#FF5A52', GREEN = '#3EE6A0';
export {RED as GRED, GREEN as GGREEN};
/** vào nảy, ra gọn */
export const io = (f: number, at: number, out = 1e9) => ({k: springOut(clamp((f - at) / 16)), o: Math.min(clamp((f - at) / 4), 1 - ramp(f, out, 7))});
const fin = (p: P2) => Number.isFinite(p[0]) && Number.isFinite(p[1]);
/** điểm 3D → màn hình, null nếu nằm sau máy quay */
export const scr = (c: HCam, p: V3): P2 | null => {
  if (depthOf(c, p) < 0.1) return null;
  const q = pj(c, p) as P2;
  return fin(q) ? q : null;
};

/* ───────────── mũi tên cong ───────────── */
/** vẽ dần từ a tới b trong 12 frame, đầu mũi bật ra khi chạm rồi nhún nhẹ dọc hướng chỉ */
export const Arrow: React.FC<{f: number; at: number; out?: number; a: P2; b: P2; bend?: number; col?: string; w?: number; gap?: number}> = ({f, at, out, a, b, bend = 0.25, col = DOCU.amber, w = 4.6, gap = 8}) => {
  const {o} = io(f, at, out);
  if (o <= 0.01 || !fin(a) || !fin(b)) return null;
  mark('arrow', f, at, o);
  const k = easeOutExpo(clamp((f - at) / 14));
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const m: P2 = [(a[0] + b[0]) / 2 - dy * bend, (a[1] + b[1]) / 2 + dx * bend];
  let ux = b[0] - m[0], uy = b[1] - m[1];
  const ul = Math.hypot(ux, uy) || 1;
  ux /= ul; uy /= ul;
  const nod = f > at + 14 ? 3.4 * Math.sin((f - at - 14) * 0.24) : 0;
  const e: P2 = [b[0] - ux * (gap + nod), b[1] - uy * (gap + nod)];
  const h = 4.1 * w * 0.82 * springOut(clamp((f - at - 7) / 11));
  const s: P2 = [e[0] - ux * h * 0.72, e[1] - uy * h * 0.72];
  const d = `M${f1(a[0])} ${f1(a[1])}Q${f1(m[0])} ${f1(m[1])} ${f1(s[0])} ${f1(s[1])}`;
  const hd = `M${f1(e[0])} ${f1(e[1])}L${f1(e[0] - ux * h - uy * h * 0.62)} ${f1(e[1] - uy * h + ux * h * 0.62)}L${f1(s[0])} ${f1(s[1])}L${f1(e[0] - ux * h + uy * h * 0.62)} ${f1(e[1] - uy * h - ux * h * 0.62)}Z`;
  const LL = L * 1.6;
  return (
    <g opacity={f2(o)} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${f1(LL * k)} ${f1(LL)}`}>
      <path d={d} stroke={NIGHT} strokeWidth={w + 4} strokeOpacity={0.6} />
      <path d={d} stroke={col} strokeWidth={w} />
      {h > 1 && <path d={hd} fill={col} stroke={NIGHT} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="none" paintOrder="stroke" />}
    </g>
  );
};
/** mũi tên chỉ vào một điểm 3D, gốc lệch (dx, dy), kèm nhãn ở gốc */
export const Point: React.FC<{c: HCam; p: V3; f: number; at: number; out?: number; dx: number; dy: number; text?: string; sub?: string; col?: string; bend?: number; size?: number; gap?: number; w?: number}> = ({c, p, f, at, out, dx, dy, text, sub, col = DOCU.amber, bend, size = 17, gap, w}) => {
  const q = scr(c, p);
  if (!q) return null;
  const a: P2 = [q[0] + dx, q[1] + dy];
  const under = Math.abs(dy) >= Math.abs(dx) * 0.7;
  return (
    <>
      <Arrow f={f} at={at} out={out} a={a} b={q} bend={bend} col={col} gap={gap} w={w} />
      {text && <Chip f={f} at={at - 3} out={out} x={under ? a[0] : a[0] + Math.sign(dx) * 8} y={under ? a[1] + Math.sign(dy) * (size * 0.95 + 4) : a[1]} anchor={under ? 'middle' : dx > 0 ? 'start' : 'end'} text={text} sub={sub} col={col} size={size} />}
    </>
  );
};

/* ───────────── nhãn tấm ───────────── */
export const chipW = (t: string, size: number) => t.length * (size * 0.69 + 0.9) + size * 1.35;
export const Chip: React.FC<{f: number; at: number; out?: number; x: number; y: number; text: string; sub?: string; col?: string; size?: number; anchor?: 'start' | 'middle' | 'end'; solid?: boolean}> = ({f, at, out, x, y, text, sub, col = DOCU.amber, size = 17, anchor = 'middle', solid}) => {
  const {k, o} = io(f, at, out);
  if (o <= 0.01) return null;
  mark('chip', f, at, o);
  const w = Math.max(chipW(text, size), sub ? chipW(sub, size * 0.68) : 0), h = size * (sub ? 2.7 : 1.8);
  const x0 = anchor === 'start' ? 0 : anchor === 'end' ? -w : -w / 2;
  return (
    <g opacity={f2(o)} transform={`translate(${f1(x)} ${f1(y)}) scale(${f2(0.72 + 0.28 * k)})`}>
      <rect x={f1(x0)} y={f1(-h / 2)} width={f1(w)} height={f1(h)} rx={4} fill={solid ? col : NIGHT} fillOpacity={solid ? 1 : 0.88} stroke={col} strokeWidth={1.6} />
      <text x={f1(x0 + w / 2)} y={f1(sub ? -size * 0.12 : size * 0.355)} textAnchor="middle" fontFamily={SANS} fontSize={size} fontWeight={800} letterSpacing={0.8} fill={solid ? NIGHT : '#FFFFFF'}>{text}</text>
      {sub && <text x={f1(x0 + w / 2)} y={f1(size * 0.88)} textAnchor="middle" fontFamily={SANS} fontSize={f1(size * 0.68)} fontWeight={700} letterSpacing={0.8} fill={solid ? NIGHT : col}>{sub}</text>}
    </g>
  );
};
/** đường dẫn chú thích gấp khúc: vòng ngắm khoá vào bộ phận → nét chạy ra → tấm nhãn bật; hạt sáng chạy ngược về bộ phận */
export const Leader: React.FC<{c: HCam; p: V3; f: number; at: number; out?: number; to: P2; text: string; sub?: string; col?: string; size?: number; anchor?: 'start' | 'end'}> = ({c, p, f, at, out, to, text, sub, col = DOCU.cyan, size = 18, anchor = 'start'}) => {
  const q = scr(c, p), {o} = io(f, at, out);
  if (!q || o <= 0.01) return null;
  mark('leader', f, at, o);
  const sg = anchor === 'start' ? 1 : -1;
  const el: P2 = [to[0] - sg * 34, to[1]];
  const l1 = Math.hypot(el[0] - q[0], el[1] - q[1]), L = l1 + 34, k = easeOutExpo(clamp((f - at - 3) / 13));
  const r = lerp(26, 9, easeOutExpo(clamp((f - at) / 9)));
  const u = 1 - (((f - at) * 0.022) % 1), d = u * L, t = d < l1 ? d / l1 : 1;
  const z: P2 = d < l1 ? [lerp(q[0], el[0], t), lerp(q[1], el[1], t)] : [lerp(el[0], to[0], (d - l1) / 34), to[1]];
  const path = `M${f1(q[0])} ${f1(q[1])}L${f1(el[0])} ${f1(el[1])}L${f1(to[0])} ${f1(to[1])}`;
  return (
    <>
      <g opacity={f2(o)} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d={path} stroke={NIGHT} strokeOpacity={0.65} strokeWidth={6} strokeDasharray={`${f1(L * k)} ${f1(L + 9)}`} />
        <path d={path} stroke={col} strokeWidth={2.4} strokeDasharray={`${f1(L * k)} ${f1(L + 9)}`} />
        <circle cx={f1(q[0])} cy={f1(q[1])} r={f1(r)} stroke={col} strokeWidth={2.2} />
        <circle cx={f1(q[0])} cy={f1(q[1])} r={3.4} fill={col} />
        {[0, 90, 180, 270].map((a) => <path key={a} transform={`rotate(${a} ${f1(q[0])} ${f1(q[1])})`} d={`M${f1(q[0] + r + 2)} ${f1(q[1])}h5`} stroke={col} strokeWidth={2.2} />)}
        {f > at + 20 && <circle cx={f1(z[0])} cy={f1(z[1])} r={3.6} fill="#FFFFFF" />}
      </g>
      <Chip f={f} at={at + 9} out={out} x={to[0]} y={to[1]} text={text} sub={sub} col={col} size={size} anchor={anchor} />
    </>
  );
};
/** vòng ngắm quanh điểm */
export const Reticle: React.FC<{c: HCam; p: V3; f: number; at: number; out?: number; r?: number; col?: string}> = ({c, p, f, at, out, r = 26, col = DOCU.amber}) => {
  const q = scr(c, p), {o} = io(f, at, out);
  if (!q || o <= 0.01) return null;
  mark('reticle', f, at, o);
  const R = r * lerp(2.1, 1, easeOutExpo(clamp((f - at) / 12)));
  return (
    <g opacity={f2(o)} fill="none" stroke={col} strokeWidth={3} strokeLinecap="round" transform={`translate(${f1(q[0])} ${f1(q[1])}) rotate(${f1(f * 0.5)})`}>
      {[0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + 0.35, b = a + 0.87; return <path key={i} d={`M${f1(R * Math.cos(a))} ${f1(R * Math.sin(a))}A${f1(R)} ${f1(R)} 0 0 1 ${f1(R * Math.cos(b))} ${f1(R * Math.sin(b))}`} />; })}
    </g>
  );
};

/* ───────────── dấu hỏi ───────────── */
export const QMark: React.FC<{f: number; at: number; out?: number; x: number; y: number; size?: number; col?: string}> = ({f, at, out, x, y, size = 92, col = DOCU.amber}) => {
  const {k, o} = io(f, at, out);
  if (o <= 0.01) return null;
  mark('qmark', f, at, o);
  const t = f - at, hop = t > 16 ? Math.abs(Math.sin((t - 16) * 0.13)) * Math.exp(-(t - 16) * 0.012) : 0;
  const sq = t > 16 ? 0.05 * (1 - 2 * hop) * Math.exp(-(t - 16) * 0.02) : 0;
  const ring = clamp((t - 2) / 18);
  return (
    <g opacity={f2(o)} transform={`translate(${f1(x)} ${f1(y - hop * size * 0.13)}) rotate(${f1(-10 * (1 - k) + 4 * Math.sin(t * 0.09))})`}>
      {ring < 1 && <circle r={f1(size * (0.3 + 0.55 * ring))} cy={f1(-size * 0.33)} fill="none" stroke={col} strokeWidth={f1(5 * (1 - ring))} />}
      <g transform={`scale(${f2((k * (1 + sq) * size) / 100)} ${f2((k * (1 - sq) * size) / 100)})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {[[NIGHT, 30, 12.5], [col, 18, 9.5]].map(([cc, w, r]) => (
          <g key={cc as string}>
            <path d="M-22 -58C-22 -88 24 -88 24 -58C24 -40 0 -40 0 -21" stroke={cc as string} strokeWidth={w as number} />
            <circle cy={2} r={r as number} fill={cc as string} stroke={cc as string} strokeWidth={(w as number) > 20 ? 6 : 0} />
          </g>
        ))}
      </g>
    </g>
  );
};

/* ───────────── bộ đếm số ───────────── */
export const Counter: React.FC<{f: number; at: number; out?: number; x: number; y: number; to: number; from?: number; dur?: number; pre?: string; suf?: string; small?: string; col?: string; size?: number; anchor?: 'start' | 'middle' | 'end'; fmt?: boolean}> = ({f, at, out, x, y, to, from = 0, dur = 26, pre = '', suf = '', small, col = DOCU.amber, size = 74, anchor = 'start', fmt}) => {
  const {o} = io(f, at, out);
  if (o <= 0.01) return null;
  mark('counter', f, at, o); mark('count_end', f, Math.round(at + dur * 0.72), o);
  const k = easeOutExpo(clamp((f - at) / dur)), done = f - at - dur * 0.72;
  const v = Math.round(lerp(from, to, k)), p = done > 0 ? 1 + 0.1 * Math.exp(-done * 0.22) * Math.cos(done * 0.6) : 1;
  const s = anchor === 'end' ? -1 : 1;
  return (
    <g opacity={f2(o)} transform={`translate(${f1(x)} ${f1(y)})`} textAnchor={anchor}>
      {anchor !== 'middle' && <rect x={s > 0 ? -18 : 14} y={f1(-size * 0.8)} width={4} height={f1((size * 0.8 + (small ? 30 : 6)) * Math.min(1, k * 1.2))} fill={col} />}
      <text transform={`scale(${f2(p)})`} fontFamily={COND} fontSize={size} fontWeight={800} fill="#FFFFFF" stroke={NIGHT} strokeWidth={5} strokeOpacity={0.7} strokeLinejoin="round" paintOrder="stroke">{pre}{fmt ? v.toLocaleString('en-US') : v}{suf}</text>
      {small && <text y={26} fontFamily={SANS} fontSize={18} fontWeight={800} letterSpacing={1.8} fill={col} stroke={NIGHT} strokeWidth={4} strokeOpacity={0.7} strokeLinejoin="round" paintOrder="stroke">{small}</text>}
    </g>
  );
};

/* ───────────── khoá + khiên HUD vector phẳng ───────────── */
const SHIELD = 'M0 -50L42 -35V2C42 28 24 44 0 56C-24 44 -42 28 -42 2V-35Z';
/** openAt: khung bật mở. Nảy lên, còng gạt sang bên, viền đổi màu, mảnh vỡ và vòng xung kích phẳng */
export const HudLock: React.FC<{f: number; at: number; out?: number; openAt?: number; x: number; y: number; s?: number; col?: string; colOpen?: string; shield?: boolean; slam?: boolean}> = ({f, at, out, openAt = 1e9, x, y, s = 1, col = DOCU.cyan, colOpen = RED, shield = true, slam}) => {
  const {k, o} = io(f, at, out);
  if (o <= 0.01) return null;
  mark(slam ? 'slam' : 'lock', f, at, o); mark('open', f, openAt, o);
  const t = f - openAt, op = t < 0 ? 0 : springOut(clamp(t / 11)), C = t >= 0 ? colOpen : col;
  const pre = t < 0 && t > -5 ? (t + 5) * 0.9 : 0;
  const K = slam ? 1 + 1.6 * (1 - easeOutExpo(clamp((f - at) / 9))) : k;
  const ring = clamp(t / 16);
  return (
    <g opacity={f2(o)} transform={`translate(${f1(x + (pre ? Math.sin(f * 2.6) * pre : 0))} ${f1(y)}) scale(${f2(s * K)})`}>
      {t >= 0 && ring < 1 && <circle r={f1(40 + 62 * easeOutExpo(ring))} fill="none" stroke={C} strokeWidth={f1(7 * (1 - ring))} />}
      {t >= 0 && t < 26 && Array.from({length: 10}, (_, i) => {
        const a = (i / 10) * Math.PI * 2 + rnd(i * 3.1), d = 34 + 52 * easeOutExpo(clamp(t / 20)) * (0.6 + 0.6 * rnd(i * 7.7));
        return <path key={i} transform={`translate(${f1(d * Math.cos(a))} ${f1(d * Math.sin(a))}) rotate(${f1((a * 180) / Math.PI + t * 6)})`} d="M-5 -2.4L6 0L-5 2.4Z" fill={C} opacity={f2(1 - t / 26)} />;
      })}
      {shield && <path d={SHIELD} fill={NIGHT} fillOpacity={0.84} stroke={C} strokeWidth={3.4} strokeLinejoin="round" />}
      {shield && <path d={SHIELD} transform="scale(0.87)" fill="none" stroke={C} strokeOpacity={0.35} strokeWidth={1.4} strokeDasharray="5 5" strokeDashoffset={f1(-f * 0.6)} />}
      <path transform={`translate(0 ${f1(-7 * op)}) rotate(${f1(34 * op)} 12 -6)`} d="M-12 -4V-14A12 12 0 0 1 12 -14V-4" fill="none" stroke={shield ? '#FFFFFF' : C} strokeWidth={5.4} strokeLinecap="round" />
      <rect x={-19} y={-7} width={38} height={30} rx={5} fill={C} stroke={shield ? 'none' : NIGHT} strokeWidth={2} />
      <path d="M0 3.2a4 4 0 0 1 2.2 7.3L3 17H-3L-2.2 10.5A4 4 0 0 1 0 3.2Z" fill={NIGHT} />
    </g>
  );
};

/* ───────────── thanh so sánh ───────────── */
/** hai thanh đối lập: PAID TV: LOCKED (đầy) và CRITICAL INFRA: OPEN (vỡ, trống) */
export const Versus: React.FC<{f: number; at: number; at2: number; out?: number; x?: number; y?: number; w?: number}> = ({f, at, at2, out, x = 480, y = 440, w = 640}) => {
  const {o} = io(f, at, out);
  if (o <= 0.01) return null;
  mark('versus', f, at, o); mark('vs_lock', f, at + 12, o); mark('versus', f, at2, o); mark('vs_open', f, at2 + 12, o);
  const e = easeOutExpo(clamp((f - at) / 16));
  const row = (yy: number, a: number, name: string, st: string, col: string, lock: boolean) => {
    const k = easeOutExpo(clamp((f - a - 3) / 20)), q = clamp((f - a) / 5), n = 22, bw = w - 250;
    return (
      <g transform={`translate(${f1(x - w / 2)} ${yy})`} opacity={f2(q)}>
        <text x={14} y={6} fontFamily={SANS} fontSize={17} fontWeight={800} letterSpacing={0.6} fill="#FFFFFF">{name}</text>
        {Array.from({length: n}, (_, i) => {
          const on = i / n < k, bx = 172 + (i * bw) / n;
          return <rect key={i} x={f1(bx)} y={-9} width={f1(bw / n - 3)} height={18} rx={2} fill={on ? (lock ? col : 'none') : '#24324F'} fillOpacity={on ? 1 : 0.7} stroke={on && !lock ? col : 'none'} strokeWidth={1.6} strokeDasharray="4 3" />;
        })}
        <g transform={`translate(${f1(w - 40)} 0) scale(${f2(springOut(clamp((f - a - 12) / 12)))})`}>
          <rect x={-36} y={-13} width={72} height={26} rx={4} fill={col} />
          <text y={5.6} textAnchor="middle" fontFamily={SANS} fontSize={16} fontWeight={800} fill={NIGHT}>{st}</text>
        </g>
      </g>
    );
  };
  return (
    <g opacity={f2(o)} transform={`translate(0 ${f1(40 * (1 - e))})`}>
      <rect x={f1(x - w / 2 - 8)} y={y - 30} width={w + 16} height={96} rx={6} fill={NIGHT} fillOpacity={0.88} stroke="#3C5078" strokeWidth={1.4} />
      {row(y, at, 'PAID TV', 'LOCKED', GREEN, true)}
      {row(y + 36, at2, 'CRITICAL INFRA', 'OPEN', RED, false)}
    </g>
  );
};
export const ezk = ez;

/* ───────────── vòng quỹ đạo ánh sáng: phần khuất sau hành tinh mờ đi ───────────── */
/** điểm p có bị quả cầu (C, R) che không */
export const hidden = (c: HCam, p: V3, C: V3, R: number) => {
  const e: V3 = [c.X, c.Y, c.Z], d = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], L = Math.hypot(d[0], d[1], d[2]);
  const m = [C[0] - e[0], C[1] - e[1], C[2] - e[2]], t = (m[0] * d[0] + m[1] * d[1] + m[2] * d[2]) / L;
  return t > 0 && t < L && m[0] * m[0] + m[1] * m[1] + m[2] * m[2] - t * t < R * R;
};
/** pts là vòng khép kín. Đoạn trước: sáng; đoạn xa sau hành tinh: mảnh, mờ; đoạn bị che: nét đứt rất mờ */
export const Halo: React.FC<{c: HCam; pts: V3[]; C: V3; R: number; col: string; w?: number; k?: number; o?: number}> = ({c, pts, C, R, col, w = 2.4, k = 1, o = 1}) => {
  if (o <= 0.01 || k <= 0.01) return null;
  const n = pts.length, m = Math.round(n * Math.min(1, k)), zc = depthOf(c, C);
  const runs: {t: number; d: string}[] = [];
  for (let i = 0; i < m; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    if (depthOf(c, a) < 0.12 || depthOf(c, b) < 0.12) continue;
    const t = hidden(c, a, C, R) || hidden(c, b, C, R) ? 2 : depthOf(c, a) > zc ? 1 : 0;
    const A = pj(c, a), B = pj(c, b), L = runs[runs.length - 1];
    if (L && L.t === t && i > 0) L.d += `L${f1(B[0])} ${f1(B[1])}`;
    else runs.push({t, d: `M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}`});
  }
  return (
    <g fill="none" stroke={col} strokeLinejoin="round" strokeLinecap="round" opacity={f2(o)}>
      {runs.map((r, i) => (
        <React.Fragment key={i}>
          {r.t === 0 && <path d={r.d} strokeWidth={f1(w * 3.6)} strokeOpacity={0.2} />}
          <path d={r.d} strokeWidth={f1(w * [1, 0.7, 0.55][r.t])} strokeOpacity={[1, 0.42, 0.2][r.t]} strokeDasharray={r.t === 2 ? '3 7' : undefined} />
        </React.Fragment>
      ))}
    </g>
  );
};
/** ghim sáng cắm trên mặt cầu */
export const Pin: React.FC<{c: HCam; p: V3; f: number; at: number; out?: number; text?: string; col?: string; dx?: number}> = ({c, p, f, at, out, text, col = DOCU.amber, dx = -20}) => {
  const q = scr(c, p), {k, o} = io(f, at, out);
  if (!q || o <= 0.01) return null;
  mark('pin', f, at, o);
  const r = ((f - at) * 0.035) % 1, drop = 60 * (1 - easeOutExpo(clamp((f - at) / 10)));
  return (
    <>
      <g opacity={f2(o)} transform={`translate(${f1(q[0])} ${f1(q[1])})`}>
        <ellipse rx={f1(5 + 24 * r)} ry={f1((5 + 24 * r) * 0.6)} fill="none" stroke={col} strokeWidth={2.4} strokeOpacity={f2(1 - r)} />
        <g transform={`translate(0 ${f1(-drop)}) scale(${f2(0.6 + 0.4 * k)})`}>
          <path d="M0 0C-4 -11 -13 -17 -13 -27A13 13 0 0 1 13 -27C13 -17 4 -11 0 0Z" fill={col} stroke={NIGHT} strokeWidth={2} />
          <circle cy={-27} r={5} fill={NIGHT} />
        </g>
      </g>
      {text && <Chip f={f} at={at + 5} out={out} x={q[0] + dx} y={q[1] - 26} text={text} col={col} size={17} anchor={dx < 0 ? 'end' : 'start'} />}
    </>
  );
};
