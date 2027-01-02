/** TẬP #4 · HUD PHIM TÀI LIỆU: nhãn 1–4 từ, số lớn, đường dẫn, trích dẫn có nguồn, nhãn ILLUSTRATION. Khung 960×540, vector.
 *  Mỗi hình báo mốc xuất hiện qua `mark()`; scripts/gen_ep04_cues.mjs gom lại để tiếng động rơi đúng cùng một frame. */
import React from 'react';
import {clamp, depthOf, ez, f1, f2, lerp, pj, ramp, type HCam, type V3} from '../core/CoreEng';
import {easeOutExpo} from '../rules/motionTokens';
import {mark} from '../ep01_dontlookup/Ep01Guide';
import {C4, DATA, DISP} from './Ep04Assets';

export {mark};
export type P2 = [number, number];
/** vào êm 12 khung, ra 6 khung: nhãn sau cùng chỗ mở từ `at`, nhãn trước đặt out = at − 6 thì không chồng chữ */
export const vis = (f: number, at: number, out = 1e9) => Math.min(easeOutExpo(clamp((f - at) / 12)), 1 - ramp(f, out, 6));
/** bề ngang ước lượng của Barlow Condensed 600 (em 0.46 + giãn chữ) */
export const tw = (s: string, size: number, ls = 1) => s.length * (size * 0.455 + ls);

/** nhãn: vạch màu + chữ, nền xanh đêm mờ, không viền hộp */
export const Lab: React.FC<{f: number; at: number; out?: number; x: number; y: number; t: string; sub?: string; col?: string; size?: number; anchor?: 'start' | 'middle' | 'end'; kind?: string}> = ({f, at, out, x, y, t, sub, col = C4.amber, size = 17, anchor = 'start', kind = 'chip'}) => {
  const k = vis(f, at, out);
  if (k <= 0.01) return null;
  mark(kind, f, at, k);
  const w = Math.max(tw(t, size, 1.1), sub ? tw(sub, size * 0.72, 0.9) : 0) + 24, h = size * (sub ? 2.55 : 1.62), x0 = anchor === 'start' ? 0 : anchor === 'end' ? -w : -w / 2;
  return (
    <g opacity={f2(k)} transform={`translate(${f1(x + (1 - k) * (anchor === 'end' ? 14 : -14))} ${f1(y)})`}>
      <rect x={f1(x0)} y={f1(-h / 2)} width={f1(w)} height={f1(h)} fill={C4.night} opacity={0.82} />
      <rect x={f1(x0)} y={f1(-h / 2)} width={3} height={f1(h * k)} fill={col} />
      <text x={f1(x0 + 13)} y={f1(sub ? -size * 0.14 : size * 0.34)} fontFamily={DISP} fontSize={size} fontWeight={600} letterSpacing={1.1} fill={C4.ink}>{t}</text>
      {sub && <text x={f1(x0 + 13)} y={f1(size * 0.82)} fontFamily={DISP} fontSize={f1(size * 0.74)} fontWeight={500} letterSpacing={0.9} fill={col}>{sub}</text>}
    </g>
  );
};
/** số lớn: chữ trắng, vạch dọc màu, dòng nhỏ dưới. n = số đếm lên (tuỳ chọn) */
export const Stat: React.FC<{f: number; at: number; out?: number; x: number; y: number; t?: string; n?: {to: number; from?: number; dur?: number; pre?: string; suf?: string}; small: string; sub?: string; col?: string; size?: number; anchor?: 'start' | 'end'}> = ({f, at, out, x, y, t, n, small, sub, col = C4.box, size = 72, anchor = 'start'}) => {
  const k = vis(f, at, out);
  if (k <= 0.01) return null;
  mark(n ? 'counter' : 'tag', f, at, k);
  const d = n?.dur ?? 24, v = n ? Math.round(lerp(n.from ?? 0, n.to, easeOutExpo(clamp((f - at) / d)))) : 0;
  if (n) mark('count_end', f, Math.round(at + d * 0.7), k);
  const s = anchor === 'start' ? 1 : -1, s0 = {stroke: C4.night, strokeWidth: 5, strokeOpacity: 0.55, strokeLinejoin: 'round' as const, paintOrder: 'stroke' as const};
  return (
    <g opacity={f2(k)} transform={`translate(${f1(x - s * 16 * (1 - k))} ${f1(y)})`} textAnchor={anchor}>
      <rect x={s > 0 ? -16 : 13} y={f1(-size * 0.72)} width={3} height={f1((size * 0.72 + (sub ? 46 : 28)) * k)} fill={col} />
      <text fontFamily={DISP} fontSize={size} fontWeight={700} fill={C4.ink} {...s0}>{n ? `${n.pre ?? ''}${v.toLocaleString('en-US')}${n.suf ?? ''}` : t}</text>
      <text y={23} fontFamily={DISP} fontSize={19} fontWeight={600} letterSpacing={2} fill={col} {...s0}>{small}</text>
      {sub && <text y={43} fontFamily={DISP} fontSize={14.5} fontWeight={500} letterSpacing={1.4} fill={C4.dim} {...s0}>{sub}</text>}
    </g>
  );
};
/** đường dẫn từ một điểm 3D ra nhãn */
export const Lead: React.FC<{c: HCam; p: V3; f: number; at: number; out?: number; to: P2; t: string; sub?: string; col?: string; size?: number; anchor?: 'start' | 'end'}> = ({c, p, f, at, out, to, t, sub, col = C4.amber, size = 17, anchor = 'start'}) => {
  const k = vis(f, at, out);
  if (k <= 0.01 || depthOf(c, p) < 0.05) return null;
  const q = pj(c, p), sg = anchor === 'start' ? 1 : -1, e: P2 = [to[0] - sg * 26, to[1]], L = Math.hypot(e[0] - q[0], e[1] - q[1]) + 26, g = easeOutExpo(clamp((f - at) / 14)), d = `M${f1(q[0])} ${f1(q[1])}L${f1(e[0])} ${f1(e[1])}H${f1(to[0])}`;
  return (
    <>
      <g opacity={f2(k)} fill="none" strokeLinejoin="round">
        <path d={d} stroke={C4.night} strokeOpacity={0.6} strokeWidth={4.4} strokeDasharray={`${f1(L * g)} ${f1(L + 9)}`} />
        <path d={d} stroke={col} strokeWidth={1.5} strokeDasharray={`${f1(L * g)} ${f1(L + 9)}`} />
        <circle cx={f1(q[0])} cy={f1(q[1])} r={f1(lerp(15, 5, g))} stroke={col} strokeWidth={1.5} /><circle cx={f1(q[0])} cy={f1(q[1])} r={1.8} fill={col} />
      </g>
      <Lab f={f} at={at + 5} out={out} x={to[0]} y={to[1]} t={t} sub={sub} col={col} size={size} anchor={anchor} kind="leader" />
    </>
  );
};
/** chữ neo vào một điểm 3D (tên thành phố, tên tầng bản đồ) */
export const Pin3: React.FC<{c: HCam; p: V3; f: number; at: number; out?: number; t: string; sub?: string; col?: string; size?: number; dy?: number; dx?: number; anchor?: 'start' | 'middle' | 'end'; ink?: string}> = ({c, p, f, at, out, t, sub, col = C4.dim, size = 15, dy = -12, dx = 0, anchor = 'middle', ink = C4.ink}) => {
  const k = vis(f, at, out);
  if (k <= 0.01 || depthOf(c, p) < 0.05) return null;
  mark('pin', f, at, k);
  const q = pj(c, p), s0 = {stroke: C4.night, strokeWidth: 3.6, strokeOpacity: 0.75, strokeLinejoin: 'round' as const, paintOrder: 'stroke' as const};
  return (
    <g opacity={f2(k)} transform={`translate(${f1(q[0] + dx)} ${f1(q[1] + dy + 5 * (1 - k))})`} textAnchor={anchor}>
      <text fontFamily={DISP} fontSize={size} fontWeight={600} letterSpacing={1.2} fill={ink} {...s0}>{t}</text>
      {sub && <text y={f1(size * 0.92)} fontFamily={DISP} fontSize={f1(size * 0.78)} fontWeight={500} letterSpacing={0.9} fill={col} {...s0}>{sub}</text>}
    </g>
  );
};
/** nhãn nhỏ góc dưới phải cho mọi ví dụ minh hoạ (luật dữ liệu) */
export const Illus: React.FC<{f: number; at?: number; out?: number; t?: string}> = ({f, at = -99, out, t = 'ILLUSTRATION'}) => {
  const k = vis(f, at, out);
  if (k <= 0.01) return null;
  const w = tw(t, 12.5, 1.6) + 16;
  return <g opacity={f2(0.92 * k)} transform="translate(936 514)"><rect x={f1(-w)} y={-12} width={f1(w)} height={18} fill={C4.night} opacity={0.72} /><rect x={f1(-w)} y={-12} width={f1(w)} height={18} fill="none" stroke={C4.dim} strokeWidth={0.8} /><text x={f1(-w / 2)} y={1.6} textAnchor="middle" fontFamily={DISP} fontSize={12.5} fontWeight={600} letterSpacing={1.6} fill={C4.dim}>{t}</text></g>;
};
/** đường phát sáng qua các điểm 3D */
export const Path3: React.FC<{c: HCam; pts: V3[]; col: string; w?: number; k?: number; glow?: boolean; dash?: string; off?: number; draw?: number}> = ({c, pts, col, w = 1.4, k = 1, glow, dash, off, draw}) => {
  if (k <= 0.01) return null;
  const P = pts.filter((p) => depthOf(c, p) > 0.1).map((p) => pj(c, p));
  if (P.length < 2) return null;
  const n = draw === undefined ? P.length : Math.max(2, Math.ceil(P.length * clamp(draw))), d = `M${P.slice(0, n).map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={f2(k)}>
      {glow && <path d={d} stroke={col} strokeWidth={f1(w * 4)} strokeOpacity={0.2} />}
      <path d={d} stroke={col} strokeWidth={f1(w)} strokeDasharray={dash} strokeDashoffset={off === undefined ? undefined : f1(off)} />
    </g>
  );
};
/** đồng hồ số B612 cho mốc giờ, giờ chờ */
export const Clock: React.FC<{x: number; y: number; t: string; size?: number; col?: string; k?: number; anchor?: 'start' | 'middle' | 'end'}> = ({x, y, t, size = 30, col = C4.ink, k = 1, anchor = 'start'}) => k <= 0.01 ? null : <text x={x} y={y} opacity={f2(k)} textAnchor={anchor} fontFamily={DATA} fontSize={size} fontWeight={700} fill={col}>{t}</text>;
export {clamp, ez};
