/** TẬP #5 · HUD: dùng lại bộ nhãn của tập 4 (Lab, Stat, Lead, Pin3, Illus, Path3, Clock) + vài mảnh riêng của tập 5:
 *  khung ngắm quanh vật 3D, thẻ trạng thái xanh, vòng đếm không số, thẻ mốc giờ trượt vào, thẻ ngày. Khung 960×540, thuần vector. */
import React from 'react';
import {clamp, depthOf, ez, f1, f2, lerp, pj, type HCam, type V3} from '../core/CoreEng';
import {easeOutExpo} from '../rules/motionTokens';
import {C5, DATA, DISP} from './Ep05Assets';
import {mark, tw, vis} from '../ep04_lostpilots/Ep04Hud';

export {Clock, Illus, Lab, Lead, Path3, Pin3, Stat, mark, tw, vis, type P2} from '../ep04_lostpilots/Ep04Hud';

/** khung ngắm 4 góc bao quanh các điểm 3D */
export const Bracket: React.FC<{c: HCam; pts: V3[]; f: number; at: number; out?: number; col?: string; pad?: number; t?: string; sub?: string; side?: 'top' | 'bottom'}> = ({c, pts, f, at, out, col = C5.amber, pad = 8, t, sub, side = 'top'}) => {
  const k = vis(f, at, out);
  if (k <= 0.01 || pts.some((p) => depthOf(c, p) < 0.05)) return null;
  mark('bracket', f, at, k);
  const P = pts.map((p) => pj(c, p)), x0 = Math.min(...P.map((p) => p[0])) - pad, x1 = Math.max(...P.map((p) => p[0])) + pad, y0 = Math.min(...P.map((p) => p[1])) - pad, y1 = Math.max(...P.map((p) => p[1])) + pad, g = lerp(1.25, 1, easeOutExpo(clamp((f - at) / 14))), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const X0 = cx + (x0 - cx) * g, X1 = cx + (x1 - cx) * g, Y0 = cy + (y0 - cy) * g, Y1 = cy + (y1 - cy) * g, L = Math.min(18, (X1 - X0) * 0.25, (Y1 - Y0) * 0.25);
  const d = `M${f1(X0)} ${f1(Y0 + L)}V${f1(Y0)}H${f1(X0 + L)}M${f1(X1 - L)} ${f1(Y0)}H${f1(X1)}V${f1(Y0 + L)}M${f1(X1)} ${f1(Y1 - L)}V${f1(Y1)}H${f1(X1 - L)}M${f1(X0 + L)} ${f1(Y1)}H${f1(X0)}V${f1(Y1 - L)}`;
  const ty = side === 'top' ? Y0 - 10 : Y1 + 22;
  return (
    <g opacity={f2(k)}>
      <path d={d} fill="none" stroke={C5.night} strokeOpacity={0.6} strokeWidth={4} /><path d={d} fill="none" stroke={col} strokeWidth={1.6} />
      {t && <text x={f1(X0)} y={f1(ty)} fontFamily={DISP} fontSize={16} fontWeight={700} letterSpacing={1.6} fill={C5.ink} stroke={C5.night} strokeWidth={4} strokeOpacity={0.6} paintOrder="stroke">{t}</text>}
      {sub && <text x={f1(X0)} y={f1(ty + 16)} fontFamily={DISP} fontSize={13} fontWeight={600} letterSpacing={1.4} fill={col} stroke={C5.night} strokeWidth={4} strokeOpacity={0.6} paintOrder="stroke">{sub}</text>}
    </g>
  );
};
/** thẻ trạng thái: chấm màu + dòng chữ, dùng cho RADAR: ON · RADIO: ON */
export const StatusCard: React.FC<{f: number; at: number; out?: number; x: number; y: number; rows: [string, string, string][]; title?: string; w?: number}> = ({f, at, out, x, y, rows, title, w = 300}) => {
  const k = vis(f, at, out);
  if (k <= 0.01) return null;
  mark('card', f, at, k);
  const H = (title ? 38 : 12) + rows.length * 40;
  return (
    <g opacity={f2(k)} transform={`translate(${f1(x + 24 * (1 - k))} ${f1(y)})`}>
      <rect width={w} height={H} fill={C5.night} opacity={0.86} /><rect width={3} height={f1(H * k)} fill={C5.green} />
      {title && <text x={16} y={25} fontFamily={DISP} fontSize={14} fontWeight={600} letterSpacing={2.2} fill={C5.dim}>{title}</text>}
      {rows.map(([a, b, col], i) => { const o = vis(f, at + 8 + i * 8), yy = (title ? 38 : 12) + i * 40; if (i > 0) mark('chip', f, at + 8 + i * 8, o); return <g key={a} opacity={f2(o)} transform={`translate(${f1(10 * (1 - o))} ${yy})`}><circle cx={22} cy={16} r={6} fill={col} /><circle cx={22} cy={16} r={f1(6 + 6 * ((f * 0.03 + i * 0.4) % 1))} fill="none" stroke={col} strokeWidth={1.4} opacity={f2(1 - ((f * 0.03 + i * 0.4) % 1))} /><text x={40} y={23} fontFamily={DISP} fontSize={21} fontWeight={700} letterSpacing={1.4} fill={C5.ink}>{a}</text><text x={w - 16} y={23} textAnchor="end" fontFamily={DISP} fontSize={21} fontWeight={700} letterSpacing={1.4} fill={col}>{b}</text></g>; })}
    </g>
  );
};
/** vòng đếm không số: cung chạy theo thời gian, dừng hẳn thì hiện đúng một con số làm tròn ("< 20 s") */
export const StopRing: React.FC<{f: number; at: number; stop: number; x: number; y: number; r?: number; t: string; small?: string}> = ({f, at, stop, x, y, r = 46, t, small}) => {
  const k = vis(f, at);
  if (k <= 0.01) return null;
  const g = Math.min(f, stop), u = clamp((g - at) / Math.max(1, stop - at)), a = -Math.PI / 2 + u * Math.PI * 1.75, done = f >= stop, pop = done ? easeOutExpo(clamp((f - stop) / 10)) : 0;
  if (done) mark('count_end', f, stop);
  const p = (q: number) => `${f1(x + r * Math.cos(q))} ${f1(y + r * Math.sin(q))}`;
  return (
    <g opacity={f2(k)}>
      <circle cx={x} cy={y} r={r + 16} fill={C5.night} opacity={0.78} /><circle cx={x} cy={y} r={r} fill="none" stroke={C5.line} strokeWidth={5} />
      <path d={`M${p(-Math.PI / 2)}A${r} ${r} 0 ${u > 0.571 ? 1 : 0} 1 ${p(a)}`} fill="none" stroke={done ? C5.box : C5.amber} strokeWidth={5} strokeLinecap="round" />
      {!done && <circle cx={f1(x + r * Math.cos(a))} cy={f1(y + r * Math.sin(a))} r={4} fill={C5.ink} />}
      <text x={x} y={f1(y + 11)} textAnchor="middle" fontFamily={DATA} fontSize={f1(lerp(17, 23, pop))} fontWeight={700} fill={done ? C5.ink : C5.dim} opacity={done ? 1 : 0.5}>{done ? t : '· · ·'}</text>
      {small && <text x={x} y={f1(y + r + 38)} textAnchor="middle" fontFamily={DISP} fontSize={15} fontWeight={600} letterSpacing={2} fill={done ? C5.box : C5.dim}>{small}</text>}
    </g>
  );
};
/** thẻ mốc giờ trượt vào từ phải, xếp chồng theo thứ tự */
export const EventCard: React.FC<{f: number; at: number; out?: number; x: number; y: number; time: string; t: string; sub?: string; col?: string; w?: number}> = ({f, at, out, x, y, time, t, sub, col = C5.amber, w = 330}) => {
  const k = vis(f, at, out);
  if (k <= 0.01) return null;
  mark('card', f, at, k);
  return (
    <g opacity={f2(k)} transform={`translate(${f1(x + 40 * (1 - k))} ${f1(y)})`}>
      <rect width={w} height={sub ? 56 : 40} fill={C5.night} opacity={0.86} /><rect width={3} height={sub ? 56 : 40} fill={col} />
      <text x={14} y={27} fontFamily={DATA} fontSize={19} fontWeight={700} fill={col}>{time}</text>
      <text x={98} y={27} fontFamily={DISP} fontSize={20} fontWeight={700} letterSpacing={1} fill={C5.ink}>{t}</text>
      {sub && <text x={98} y={47} fontFamily={DISP} fontSize={14} fontWeight={600} letterSpacing={1.2} fill={C5.dim}>{sub}</text>}
    </g>
  );
};
/** thanh so sánh hai hàng cùng tỉ lệ */
export const Versus: React.FC<{f: number; at: number; x: number; y: number; w: number; rows: {t: string; v: number; col: string; lab: string; at?: number}[]; max: number}> = ({f, at, x, y, w, rows, max}) => {
  const k = vis(f, at);
  if (k <= 0.01) return null;
  return (
    <g opacity={f2(k)} transform={`translate(${x} ${y})`}>
      {rows.map((r, i) => { const a = r.at ?? at + i * 14, g = ez(clamp((f - a) / 26)), o = vis(f, a); mark('split', f, a, o); return <g key={r.t} transform={`translate(0 ${i * 76})`} opacity={f2(o)}><text y={0} fontFamily={DISP} fontSize={16} fontWeight={600} letterSpacing={2} fill={C5.dim}>{r.t}</text><rect y={10} width={w} height={34} fill={C5.panel} opacity={0.8} /><rect y={10} width={f1(Math.max(2, (w * r.v * g) / max))} height={34} fill={r.col} /><text x={f1((w * r.v * g) / max > w * 0.6 ? (w * r.v * g) / max - 12 : Math.max(2, (w * r.v * g) / max) + 12)} y={36} textAnchor={(w * r.v * g) / max > w * 0.6 ? 'end' : 'start'} fontFamily={DISP} fontSize={26} fontWeight={700} letterSpacing={0.6} fill={C5.ink} stroke={C5.night} strokeWidth={4} strokeOpacity={0.55} paintOrder="stroke">{r.lab}</text></g>; })}
    </g>
  );
};
/** gạch chéo một điểm trên màn hình */
export const Strike: React.FC<{x: number; y: number; w: number; k: number; col?: string}> = ({x, y, w, k, col = C5.box}) => k <= 0.01 ? null : <path d={`M${f1(x - w / 2)} ${f1(y - w * 0.32)}L${f1(x - w / 2 + w * ez(k))} ${f1(y - w * 0.32 + w * 0.64 * ez(k))}`} stroke={col} strokeWidth={3.4} strokeLinecap="round" />;
export {tw as textW};
