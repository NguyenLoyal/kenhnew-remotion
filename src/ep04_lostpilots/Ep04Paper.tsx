/** TẬP #4 · GIẤY HỒ SƠ 2D (đồ hoạ điều tra kiểu tạp chí): nền giấy ấm, trang có thớ, bút dạ quang, con dấu, sóng âm rung theo biên độ THẬT của giọng đọc.
 *  Dùng để đổi hẳn tông khỏi nền xanh tối. Thuần SVG, không tia, không bộ lọc mờ. Hệ toạ độ khung 960×540. */
import React from 'react';
import {clamp, ez, f1, f2, lerp, rnd} from '../core/CoreEng';
import {Film} from '../core/CoreKit';
import {easeOutExpo} from '../rules/motionTokens';
import {C4, DATA, DISP, SERIF} from './Ep04Assets';
import {mark, vis} from './Ep04Hud';
import ENV from './voice_env_ep04.json';

export const P4 = {desk: '#D1BD9B', desk2: '#BCA278', paper: '#F7F0E0', ink: '#1E1A14', soft: '#857963', line: '#CFC2A4', blue: '#2F4B73', blueL: '#A8B9CF', green: '#2C6A49', hl: '#FF5B00', stamp: '#C7370C', manila: '#DDB978'};

/* ═════════════ GIỌNG ĐỌC ═════════════ */
const D = ENV.d, PER = ENV.per;
/** biên độ giọng 0..1 tại khung f (có thể lẻ) */
export const lvl = (f: number) => { const i = Math.round(f * PER); return i < 0 || i >= D.length ? 0 : (D.charCodeAt(i) - 48) / 63; };
/** mức to nhất trong khung f: cho đèn, vòng rung */
export const level = (f: number) => Math.max(lvl(f), lvl(f + 0.25), lvl(f + 0.5), lvl(f + 0.75));
const peak = (a: number, b: number) => { let m = 0; for (let t = a; t < b; t += 1 / PER) m = Math.max(m, lvl(t)); return m; };
const bars = (a: number, b: number, st: number, X: (t: number) => number, y: number, h: number) => { let d = ''; for (let t = Math.ceil(a / st) * st; t < b; t += st) { const v = Math.max(0.025, peak(t, t + st)) * h * 0.5; d += `M${f1(X(t))} ${f1(y - v)}V${f1(y + v)}`; } return d; };
/** sóng âm cuộn: đầu đọc đứng yên, băng chạy qua. back / fwd = số khung đã qua / sắp tới nằm trong khung nhìn */
export const WaveRoll: React.FC<{f: number; x: number; y: number; w: number; h: number; back?: number; fwd?: number; st?: number; col?: string; dim?: string; sw?: number; head?: boolean}> = ({f, x, y, w, h, back = 80, fwd = 40, st = 1, col = P4.ink, dim = P4.line, sw = 2, head = true}) => {
  const X = (t: number) => x + ((t - f + back) / (back + fwd)) * w, hx0 = X(f);
  return <g fill="none" strokeLinecap="round" strokeWidth={sw}><path d={bars(f, f + fwd, st, X, y, h)} stroke={dim} /><path d={bars(f - back, f, st, X, y, h)} stroke={col} />{head && <><path d={`M${f1(hx0)} ${f1(y - h * 0.62)}V${f1(y + h * 0.62)}`} stroke={P4.hl} strokeWidth={2} /><circle cx={f1(hx0)} cy={f1(y - h * 0.62)} r={3.4} fill={P4.hl} /></>}</g>;
};
/** sóng âm cả đoạn a→b nằm yên, đầu đọc chạy; đoạn đánh dấu chuyển cam khi đọc tới */
export const WaveClip: React.FC<{f: number; a: number; b: number; x: number; y: number; w: number; h: number; st?: number; hot?: [number, number][]}> = ({f, a, b, x, y, w, h, st = 2, hot = []}) => {
  const X = (t: number) => x + ((t - a) / (b - a)) * w, g = clamp((f - a) / (b - a)) * (b - a) + a;
  return (
    <g fill="none" strokeLinecap="round" strokeWidth={f2(Math.min(2.4, (w / (b - a)) * st * 0.62))}>
      <path d={bars(a, b, st, X, y, h)} stroke={P4.line} /><path d={bars(a, g, st, X, y, h)} stroke={P4.ink} />
      {hot.map(([p, q]) => g > p ? <g key={p}><rect x={f1(X(p))} y={f1(y - h * 0.56)} width={f1(X(Math.min(g, q)) - X(p))} height={f1(h * 1.12)} fill={P4.hl} opacity={0.16} /><path d={bars(p, Math.min(g, q), st, X, y, h)} stroke={P4.hl} /></g> : null)}
      <path d={`M${f1(X(g))} ${f1(y - h * 0.66)}V${f1(y + h * 0.66)}`} stroke={P4.hl} strokeWidth={2} /><path d={`M${f1(X(g) - 5)} ${f1(y - h * 0.66 - 7)}H${f1(X(g) + 5)}L${f1(X(g))} ${f1(y - h * 0.66)}Z`} fill={P4.hl} stroke="none" />
    </g>
  );
};
/** cột đo mức: 14 nấc, sáng theo giọng thật */
export const Meter: React.FC<{f: number; x: number; y: number; w?: number; h?: number}> = ({f, x, y, w = 14, h = 120}) => { const v = level(f) * 14; return <g>{Array.from({length: 14}, (_, i) => <rect key={i} x={x} y={f1(y + h - ((i + 1) * h) / 14)} width={w} height={f1(h / 14 - 2)} fill={i < v ? (i > 10 ? P4.hl : P4.ink) : P4.line} />)}</g>; };

/* ═════════════ MÁY QUAY 2D ═════════════ */
/** khoá máy: v = [tâm x, tâm y, phóng, nghiêng] lúc vào; to = lúc ra (mặc định phóng thêm 3%); mv = số khung trượt từ khoá trước (0 = cắt thẳng) */
export type K2 = {at: number; v: [number, number, number, number?]; to?: [number, number, number, number?]; mv?: number};
export const cam2 = (f: number, end: number, K: K2[]): string => {
  let i = 0; while (i + 1 < K.length && f >= K[i + 1].at) i++;
  const pose = (j: number, g: number): number[] => { const k = K[j], n = K[j + 1]?.at ?? end, t = clamp((g - k.at) / Math.max(1, n - k.at)), a = [k.v[0], k.v[1], k.v[2], k.v[3] ?? 0], b = k.to ? [k.to[0], k.to[1], k.to[2], k.to[3] ?? a[3]] : [a[0], a[1], a[2] * 1.035, a[3]]; return a.map((q, m) => lerp(q, b[m], t)); };
  let p = pose(i, f); const mv = K[i].mv ?? 0; if (mv && i) { const q = pose(i - 1, K[i].at), e = ez((f - K[i].at) / mv); p = p.map((v, m) => lerp(q[m], v, e)); }
  const jx = Math.sin(f * 0.061) * 0.7, jy = Math.sin(f * 0.047 + 2) * 0.6;
  return `translate(${f2(480 + jx)} ${f2(270 + jy)}) rotate(${f2(p[3])}) scale(${p[2].toFixed(4)}) translate(${f2(-p[0])} ${f2(-p[1])})`;
};

/* ═════════════ GIẤY ═════════════ */
const fib = (n: number, W: number, H: number, sd: number) => Array.from({length: n}, (_, i) => { const x = rnd(i * 1.7 + sd) * W, y = rnd(i * 3.1 + sd) * H, a = rnd(i * 5.3 + sd) * 6.28, l = 4 + 13 * rnd(i * 7.9 + sd); return `M${f1(x)} ${f1(y)}q${f1(Math.cos(a) * l * 0.5 + 3)} ${f1(Math.sin(a) * l * 0.5)} ${f1(Math.cos(a) * l)} ${f1(Math.sin(a) * l)}`; }).join('');
const speck = (n: number, W: number, H: number, sd: number) => Array.from({length: n}, (_, i) => `M${f1(rnd(i * 2.3 + sd) * W)} ${f1(rnd(i * 4.9 + sd) * H)}h.9`).join('');
const FIBS = [fib(190, 1000, 1000, 1), fib(150, 1000, 1000, 77), speck(420, 1000, 1000, 9)];
/** mặt bàn giấy bồi sẫm phía sau trang, có ô lưới mờ của bàn cắt giấy */
export const Desk: React.FC<{f: number; children: React.ReactNode}> = ({f, children}) => (
  <Film f={f} bg={P4.desk} vig={0.16} dark={false}>
    <svg viewBox="0 0 960 540" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
      <defs>
        <radialGradient id="p4desk" cx="0.42" cy="0.34" r="0.9"><stop offset="0" stopColor="#E0CFAF" /><stop offset="0.6" stopColor={P4.desk} /><stop offset="1" stopColor={P4.desk2} /></radialGradient>
        <linearGradient id="p4page" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFBF0" stopOpacity={0.75} /><stop offset="0.5" stopColor="#FFFBF0" stopOpacity={0} /><stop offset="1" stopColor="#B59F76" stopOpacity={0.16} /></linearGradient>
      </defs>
      <rect width={960} height={540} fill="url(#p4desk)" /><path d={Array.from({length: 21}, (_, i) => `M${i * 48} 0V540`).join('') + Array.from({length: 12}, (_, i) => `M0 ${i * 48}H960`).join('')} stroke="#AD9265" strokeWidth={0.6} opacity={0.34} /><path d={FIBS[2]} stroke="#8D7B56" strokeWidth={0.9} opacity={0.3} />
      {children}
    </svg>
  </Film>
);
/** một trang giấy khổ w×h: bóng đổ xếp lớp (không dùng bộ lọc), thớ giấy, sắc độ chuyển nhẹ. clip = kẹp giấy ở mép trên */
export const Page: React.FC<{w: number; h: number; tint?: string; clip?: number; children?: React.ReactNode}> = ({w, h, tint = P4.paper, clip, children}) => (
  <g>
    {[16, 11, 7, 3.5].map((d, i) => <rect key={d} x={f1(-d * 0.35)} y={f1(d * 0.55)} width={f1(w + d)} height={f1(h + d * 0.5)} rx={f1(d * 0.5)} fill="#3A2C12" opacity={f2(0.05 + i * 0.02)} />)}
    <rect width={w} height={h} fill={tint} /><rect width={w} height={h} fill="url(#p4page)" />
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}><path d={FIBS[0]} stroke="#9C8A63" strokeWidth={0.7} fill="none" opacity={0.2} /><path d={FIBS[1]} stroke="#FFFFFF" strokeWidth={0.8} fill="none" opacity={0.45} /></svg>
    <rect width={w} height={h} fill="none" stroke="#BCAB83" strokeWidth={0.7} />{children}
    {clip !== undefined && <g transform={`translate(${clip} -16)`} fill="none" stroke="#5E6670" strokeWidth={3} strokeLinecap="round"><path d="M0 46V12a9 9 0 0 1 18 0V52a6 6 0 0 1-12 0V20" /></g>}
  </g>
);
/** chữ trong trang */
export const T: React.FC<{x: number; y: number; s: number; t: string; c?: string; w?: number; a?: 'start' | 'middle' | 'end'; ff?: string; ls?: number; o?: number; num?: boolean}> = ({x, y, s, t, c = P4.ink, w = 600, a = 'start', ff = DISP, ls = 0, o = 1, num}) => o <= 0.01 ? null : <text x={x} y={y} fontSize={s} fontFamily={ff} fontWeight={w} letterSpacing={ls} textAnchor={a} fill={c} opacity={f2(o)} style={num ? {fontVariantNumeric: 'tabular-nums'} : undefined}>{t}</text>;
/** bút dạ quang: nét quẹt thật, mép xiên và gợn, hai lượt chồng nhau. Đặt TRƯỚC chữ để mực vẫn đen */
export const Marker: React.FC<{f: number; at: number; x: number; y: number; w: number; h: number; dur?: number; col?: string; o?: number; sd?: number}> = ({f, at, x, y, w, h, dur = 15, col = P4.hl, o = 0.5, sd = 1}) => {
  const k = ez((f - at) / dur); if (k <= 0) return null; mark('marker', f, at); const W = w * k, n = Math.max(2, Math.round(W / 26)), top: string[] = [], bot: string[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, px = x - 4 + (W + 8) * u; top.push(`${f1(px + 3)} ${f1(y + 1.4 * Math.sin(u * 9 + sd) + 1.2 * rnd(i + sd))}`); bot.unshift(`${f1(px - 3)} ${f1(y + h + 1.2 * Math.sin(u * 7 + sd * 2) - 1.2 * rnd(i * 3 + sd))}`); }
  return <g fill={col}><path d={`M${top.join('L')}L${bot.join('L')}Z`} opacity={o} /><path d={`M${f1(x - 2)} ${f1(y + h * 0.52)}L${f1(x + W + 2)} ${f1(y + h * 0.46)}V${f1(y + h * 0.9)}L${f1(x - 3)} ${f1(y + h * 0.95)}Z`} opacity={o * 0.35} /></g>;
};
/** con dấu đóng xuống: rơi nhanh, mực loang lỗ chỗ, hai viền */
export const Stamp: React.FC<{f: number; at: number; x: number; y: number; t: string; rot?: number; size?: number; col?: string; kind?: string}> = ({f, at, x, y, t, rot = -9, size = 24, col = P4.stamp, kind = 'stamp'}) => {
  if (f < at) return null; mark(kind, f, at); const k = clamp((f - at + 1) / 5), e = 1 - Math.pow(1 - k, 3), W = t.length * (size * 0.47 + 1.4) + size * 0.9, H = size * 1.62, s = lerp(1.9, 1, e);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s.toFixed(3)})`} opacity={f2(0.94 * e)}>
      <rect x={f1(-W / 2)} y={f1(-H / 2)} width={f1(W)} height={f1(H)} rx={3} fill={P4.paper} opacity={0.5} /><rect x={f1(-W / 2)} y={f1(-H / 2)} width={f1(W)} height={f1(H)} rx={3} fill="none" stroke={col} strokeWidth={f1(size * 0.12)} /><rect x={f1(-W / 2 + size * 0.17)} y={f1(-H / 2 + size * 0.17)} width={f1(W - size * 0.34)} height={f1(H - size * 0.34)} rx={2} fill="none" stroke={col} strokeWidth={f1(size * 0.045)} />
      <text y={f1(size * 0.35)} textAnchor="middle" fontFamily={DISP} fontSize={size} fontWeight={700} letterSpacing={1.4} fill={col}>{t}</text>
      <path d={Array.from({length: 90}, (_, i) => `M${f1((rnd(i * 1.9) - 0.5) * W)} ${f1((rnd(i * 4.3) - 0.5) * H)}h${f1(0.6 + 1.6 * rnd(i * 6.1))}`).join('')} stroke={P4.paper} strokeWidth={f1(size * 0.05)} strokeLinecap="round" opacity={0.8} />
    </g>
  );
};
/** số rung rơi vào chỗ: trang giấy giật nhẹ khi đóng dấu */
export const thud = (f: number, at: number) => (f < at + 3 ? 0 : Math.exp(-(f - at - 3) * 0.34) * Math.sin((f - at - 3) * 1.9));
/** nhãn nguồn nhỏ góc dưới phải cho cảnh giấy */
export const Tagged: React.FC<{t: string; x?: number; y?: number}> = ({t, x = 936, y = 522}) => { const w = t.length * 6.3 + 16; return <g transform={`translate(${f1(x - w)} ${y - 15})`}><rect width={f1(w)} height={19} fill={P4.ink} opacity={0.86} /><text x={f1(w / 2)} y={13.6} textAnchor="middle" fontFamily={DISP} fontSize={11.5} fontWeight={600} letterSpacing={1.3} fill={P4.paper}>{t}</text></g>; };

/* ═════════════ PHIẾU LỜI KHAI (đè lên cảnh 3D) ═════════════ */
/** mẩu giấy lời khai trượt vào: chữ hiện từng dòng, dòng chính được quẹt dạ quang, chân phiếu là sóng âm rung theo giọng thật. Cùng tham số với thẻ trích dẫn cũ */
export const Quote: React.FC<{f: number; at: number; out?: number; x: number; y: number; w?: number; lines: string[]; who: string; src: string; col?: string; size?: number; /** dòng được tô (mặc định dòng cuối) và khung tô */ hl?: [number, number]; /** khung hiện của từng dòng */ when?: number[]}> = ({f, at, out = 1e9, x, y, w = 330, lines, who, src, size = 23, hl, when}) => {
  const k = vis(f, at, out); if (k <= 0.01) return null; mark('paper', f, at); const lh = size * 1.28, H = 58 + lines.length * lh + 52, [hi, ha] = hl ?? [lines.length - 1, at + 26];
  return (
    <g opacity={f2(clamp(k * 1.6))} transform={`translate(${f1(x + 40 * (1 - k))} ${f1(y - 6 + 6 * k)}) rotate(${f2(-0.7 + 2.4 * (1 - k))})`}>
      <defs><linearGradient id="p4page" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFBF0" stopOpacity={0.75} /><stop offset="0.5" stopColor="#FFFBF0" stopOpacity={0} /><stop offset="1" stopColor="#B59F76" stopOpacity={0.16} /></linearGradient></defs>
      <Page w={w} h={f1n(H)} clip={w - 44}>
        <T x={20} y={26} s={15.5} t={who} ls={0.9} w={700} c={P4.blue} /><path d={`M20 36H${w - 20}`} stroke={P4.ink} strokeWidth={1.4} />
        {lines.map((t, i) => { const a = when?.[i] ?? at + 6 + i * 5, v = vis(f, a), ty = 36 + (i + 1) * lh; return <g key={i}>{i === hi && <Marker f={f} at={ha} x={18} y={ty - size * 0.86} w={Math.min(w - 36, t.length * size * 0.475)} h={size * 1.1} o={0.42} />}<g opacity={f2(v)} transform={`translate(${f1(8 * (1 - v))} 0)`}><T x={20} y={ty} s={size} t={t} ff={SERIF} w={600} /></g></g>; })}
        <WaveRoll f={f} x={20} y={H - 42} w={w - 40} h={22} back={64} fwd={22} st={1} sw={1.7} col={P4.blue} head={false} />
        <T x={20} y={H - 13} s={11.5} t={src} ls={0.5} c={P4.soft} />
      </Page>
    </g>
  );
};
const f1n = (v: number) => Math.round(v * 10) / 10;
export {C4, DATA, DISP, SERIF, easeOutExpo};
