/** CHUYỂN CẢNH "FORENSIC OS" + trình tự cảnh. Bốn kiểu: nút mạch thu nhỏ (node), dừng hình có dấu || (hold),
 *  thẻ hồ sơ rơi rồi bung (drop), tường ô ma trận (tile). Mọi thứ là hàm thuần của khung hình.
 *  Khi cảnh thu nhỏ, RayQ hạ độ mịn hàng quét đúng theo tỉ lệ nên hai cảnh cùng lúc không tốn hơn một cảnh. */
import React from 'react';
import {COND, SANS} from '../core/CoreKit';
import {clamp, ez, f1, f2, lerp, useUid} from '../core/CoreEng';
import {easeOutExpo, springOut} from '../rules/motionTokens';
import {RayQ} from './Ep01Assets';
import {mark} from './Ep01Guide';

export const OS = {bg: '#0B1220', bg2: '#101B30', line: '#24375A', wire: '#3D74FF', warn: '#FF8A3D', ink: '#E6EDF7', dim: '#8FA3C2'};
type IconName = 'dish' | 'sat' | 'tower' | 'lock' | 'globe' | 'file';
export type Trans =
  | {k: 'node'; a: string; b: string; pre?: number; len?: number}
  | {k: 'tile'; labels: string[]; pre?: number; len?: number}
  | {k: 'drop'; no: string; title: string; value: string; pre?: number; len?: number};
export type Hold = {at: number; len: number; text: string};
/** C dựng một góc hoặc một chùm góc máy; fade = số khung hoà vào; tr = chuyển cảnh Forensic OS; hold = dừng hình cảnh trước ở khoảng lặng nhạc */
export type Shot = {at: number; fade?: number; tr?: Trans; hold?: Hold; C: React.FC<{f: number; end: number}>};
type P = [number, number];

const Fill: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => <div style={{position: 'absolute', inset: 0, overflow: 'hidden', ...style}}>{children}</div>;
const Svg: React.FC<{children: React.ReactNode}> = ({children}) => <svg viewBox="0 0 960 540" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>{children}</svg>;
const qOf = (s: number) => (s > 0.72 ? undefined : s > 0.42 ? 1 : 1.5);
/** cảnh thu nhỏ: tâm (x, y) trong khung 960×540, tỉ lệ s */
const Win: React.FC<{x: number; y: number; s: number; children: React.ReactNode}> = ({x, y, s, children}) => {
  if (Math.abs(x - 480) > 480 + 480 * s || Math.abs(y - 270) > 270 + 270 * s) return null;
  return (
    <RayQ.Provider value={qOf(s)}>
      <Fill style={{transform: `translate(${((x - 480) / 9.6).toFixed(3)}%, ${((y - 270) / 5.4).toFixed(3)}%) scale(${s.toFixed(4)})`}}>{children}</Fill>
    </RayQ.Provider>
  );
};
const Board: React.FC<{cx: number; cy: number; s: number}> = ({cx, cy, s}) => {
  const id = useUid(), g = 90 * s, ox = 480 - cx * s, oy = 270 - cy * s;
  return (
    <Svg>
      <defs>
        <radialGradient id={`${id}b`} cx="50%" cy="46%" r="75%"><stop offset="0" stopColor={OS.bg2} /><stop offset="1" stopColor={OS.bg} /></radialGradient>
        <pattern id={`${id}g`} width={f2(g)} height={f2(g)} x={f2(ox)} y={f2(oy)} patternUnits="userSpaceOnUse">
          <path d={`M0 0H${f2(g)}M0 0V${f2(g)}`} stroke={OS.line} strokeWidth={0.7} strokeOpacity={0.55} fill="none" />
          <path d="M-3 0H3M0 -3V3" stroke={OS.dim} strokeWidth={0.8} strokeOpacity={0.6} />
        </pattern>
      </defs>
      <rect width={960} height={540} fill={`url(#${id}b)`} />
      <rect width={960} height={540} fill={`url(#${id}g)`} />
    </Svg>
  );
};
/** viền cửa sổ kỹ thuật kèm thẻ tên */
const Frame: React.FC<{x: number; y: number; s: number; o: number; label?: string; col?: string; hot?: boolean}> = ({x, y, s, o, label, col = OS.wire, hot}) => {
  if (o <= 0.01) return null;
  const w = 960 * s, h = 540 * s, x0 = x - w / 2, y0 = y - h / 2, k = Math.min(16, 40 * s);
  const c = (a: number, b: number, dx: number, dy: number) => `M${f1(a + dx * k)} ${f1(b)}H${f1(a)}V${f1(b + dy * k)}`;
  return (
    <g opacity={f2(o)} fill="none">
      <rect x={f1(x0)} y={f1(y0)} width={f1(w)} height={f1(h)} stroke={col} strokeOpacity={0.6} strokeWidth={1.2} />
      <path d={c(x0 - 4, y0 - 4, 1, 1) + c(x0 + w + 4, y0 - 4, -1, 1) + c(x0 - 4, y0 + h + 4, 1, -1) + c(x0 + w + 4, y0 + h + 4, -1, -1)} stroke={hot ? OS.warn : OS.ink} strokeWidth={2} />
      {label && (
        <g transform={`translate(${f1(x0)} ${f1(y0 - 13)})`}>
          <rect y={-9} width={5} height={12} fill={hot ? OS.warn : OS.wire} />
          <text x={12} y={2} fontFamily={SANS} fontSize={14} fontWeight={700} letterSpacing={1.6} fill={OS.ink}>{label}</text>
        </g>
      )}
    </g>
  );
};
const ICON: Record<IconName, string> = {
  dish: 'M-30 -18A40 40 0 0 0 22 26ZM-4 4L22 -20M-10 24L-18 42H10L4 28',
  sat: 'M-10 -14H10V14H-10ZM-16 -9H-48V9H-16ZM16 -9H48V9H16ZM-32 -9V9M32 -9V9M0 14V24M-9 30A9 9 0 0 1 9 30',
  tower: 'M-16 40L0 -26L16 40M-11 20H11M-6 0H6M-11 20L6 0M11 20L-6 0M-14 -34A18 18 0 0 1 14 -34M-22 -42A28 28 0 0 1 22 -42',
  lock: 'M-22 -4H22V32H-22ZM-14 -4V-16A14 14 0 0 1 14 -16V-4M0 10V20',
  globe: 'M36 0A36 36 0 1 1 -36 0A36 36 0 1 1 36 0ZM-36 0H36M0 -36C-22 -14 -22 14 0 36C22 14 22 -14 0 -36M-30 -19H30M-30 19H30',
  file: 'M-24 -34H12L26 -20V34H-24ZM12 -34V-20H26M-14 -6H16M-14 8H16M-14 22H6',
};

/* ───────────── 1 · nút mạch ───────────── */
const B0: P = [1540, 640];
const SIDE: {p: P; i: IconName}[] = [{p: [120, 760], i: 'sat'}, {p: [1330, -170], i: 'tower'}, {p: [-700, 420], i: 'lock'}, {p: [2330, 190], i: 'globe'}, {p: [760, 1230], i: 'dish'}, {p: [700, -640], i: 'file'}, {p: [2380, 980], i: 'dish'}];
const NodeGraph: React.FC<{f: number; t0: number; len: number; t: Extract<Trans, {k: 'node'}>; A: React.ReactNode; B: React.ReactNode}> = ({f, t0, len, t, A, B}) => {
  const p = clamp((f - t0 + 1) / len);
  mark('tr_node', f, t0);
  const z = ez(clamp(p / 0.38)) * (1 - ez(clamp((p - 0.6) / 0.4))), s = Math.exp(Math.log(0.33) * z);
  const m = ez(clamp((p - 0.16) / 0.66)), cx = B0[0] * m, cy = B0[1] * m;
  const X = (q: P): P => [480 + (q[0] - cx) * s, 270 + (q[1] - cy) * s];
  const a = X([0, 0]), b = X(B0), o = clamp((1 - s) / 0.14), w = clamp((p - 0.2) / 0.36);
  const pts: P[] = [[480, 0], [770, 0], [770, B0[1]], [B0[0] - 480, B0[1]]];
  const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), T = seg.reduce((u, v) => u + v, 0);
  const at = (d: number): P => { let i = 0; while (i < 2 && d > seg[i]) d -= seg[i++]; const k = clamp(d / seg[i]); return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; };
  const tr = `translate(${f1(480 - cx * s)} ${f1(270 - cy * s)}) scale(${s.toFixed(4)})`, sw = 1 / s;
  const hd = X(at(T * w));
  return (
    <Fill>
      <Board cx={cx} cy={cy} s={s} />
      <Svg>
        <g transform={tr} fill="none" strokeWidth={f2(1.1 * sw)} stroke={OS.dim}>
          <path d="M120 270V640M770 0H1330V-90M-480 60H-700V320M2020 640H2330V310M770 640V1110M700 -520V0M2330 640V860" strokeOpacity={0.45} strokeDasharray={`${f1(7 * sw)} ${f1(5 * sw)}`} />
          {SIDE.map((n) => (
            <g key={n.p.join()} transform={`translate(${n.p[0]} ${n.p[1]})`}>
              <rect x={-150} y={-105} width={300} height={210} fill={OS.bg2} stroke={OS.line} strokeWidth={f2(1.6 * sw)} />
              <path d={ICON[n.i]} transform="scale(1.7)" strokeWidth={2.2} stroke={OS.dim} strokeLinejoin="round" strokeLinecap="round" />
            </g>
          ))}
        </g>
      </Svg>
      <Win x={a[0]} y={a[1]} s={s}>{A}</Win>
      <Win x={b[0]} y={b[1]} s={s}>{B}</Win>
      <Svg>
        <g opacity={f2(o)}>
          <path d={`M${pts.map((q) => X(q).map(f1).join(' ')).join('L')}`} fill="none" stroke={OS.wire} strokeWidth={3} strokeDasharray={`${f1(T * s * w)} ${f1(T * s + 9)}`} />
          {[pts[0], pts[1], pts[2], pts[3]].map((q, i) => { const c = X(q); return <rect key={i} x={f1(c[0] - 4)} y={f1(c[1] - 4)} width={8} height={8} fill={OS.bg} stroke={OS.wire} strokeWidth={2} />; })}
          {w > 0 && w < 1 && <><circle cx={f1(hd[0])} cy={f1(hd[1])} r={11} fill={OS.warn} opacity={0.25} /><circle cx={f1(hd[0])} cy={f1(hd[1])} r={5} fill={OS.warn} /></>}
        </g>
        <Frame x={a[0]} y={a[1]} s={s} o={o} label={t.a} />
        <Frame x={b[0]} y={b[1]} s={s} o={o} label={t.b} hot />
      </Svg>
    </Fill>
  );
};

/* ───────────── 2 · dừng hình ───────────── */
const HoldOn: React.FC<{f: number; h: Hold; A: React.ReactNode}> = ({f, h, A}) => {
  const t = f - h.at, k = easeOutExpo(clamp((t + 1) / 7)), push = 1 + 0.035 * easeOutExpo(clamp((t + 1) / h.len));
  mark('pause', f, h.at);
  const w = h.text.length * 27 + 60;
  return (
    <Fill>
      <Fill style={{transform: `scale(${push.toFixed(4)})`}}>{A}</Fill>
      <Svg>
        <rect width={960} height={540} fill={OS.bg} opacity={f2(0.5 * k)} />
        <rect x={0} y={f1(212 + 40 * (1 - k))} width={960} height={f1(116 * k)} fill={OS.bg} opacity={0.78} />
        <path d={`M0 212H${f1(960 * k)}M960 328H${f1(960 - 960 * k)}`} stroke={OS.wire} strokeWidth={1.6} />
        <g transform={`translate(${f1(480 - (w + 74) / 2)} 270)`} opacity={f2(k)}>
          <g fill={OS.warn}><rect x={0} y={-29} width={15} height={58} /><rect x={27} y={-29} width={15} height={58} /></g>
          <text x={f1(74 + 60 * (1 - k))} y={19} fontFamily={COND} fontWeight={700} fontSize={56} letterSpacing={1.5} fill={OS.ink}>{h.text}</text>
        </g>
      </Svg>
    </Fill>
  );
};

/* ───────────── 3 · thẻ hồ sơ rơi rồi bung ───────────── */
const Drop: React.FC<{f: number; t0: number; len: number; t: Extract<Trans, {k: 'drop'}>; A: React.ReactNode; B: React.ReactNode}> = ({f, t0, len, t, A, B}) => {
  const q = f - t0, land = 9, open = len - 17;
  mark('tr_drop', f, t0); mark('tr_land', f, t0 + land); mark('tr_open', f, t0 + open);
  const fall = clamp((q + 1) / land), y = 270 - 420 * (1 - fall * fall), hop = q > land ? 9 * Math.exp(-(q - land) * 0.35) * Math.abs(Math.sin((q - land) * 0.7)) : 0;
  const rot = -5 * (1 - fall) + (q > land ? 0.9 * Math.exp(-(q - land) * 0.3) * Math.sin(q - land) : 0);
  const e = ez(clamp((q - open + 1) / 17)), W = 430, H = 250, hw = lerp(0, 480, e), hh = lerp(H / 2, 270, ez(clamp((q - open - 3) / 13)));
  const half = (sg: -1 | 1) => (
    <g transform={`translate(${f1(480 + sg * hw)} ${f1(y - hop)}) rotate(${f2(rot)})`} clipPath={undefined}>
      <svg x={sg < 0 ? -W / 2 : 0} y={-H / 2} width={W / 2} height={H} viewBox={`${sg < 0 ? 0 : W / 2} 0 ${W / 2} ${H}`}>
        <rect width={W} height={H} fill="#12203A" />
        <rect x={1} y={1} width={W - 2} height={H - 2} fill="none" stroke={OS.wire} strokeWidth={2} />
        <rect width={W} height={34} fill="#1C3158" /><rect width={7} height={34} fill={OS.warn} />
        <text x={20} y={23} fontFamily={SANS} fontSize={15} fontWeight={700} letterSpacing={2} fill={OS.ink}>{t.no}</text>
        <path d={`M${W - 76} 12H${W - 20}M${W - 60} 20H${W - 20}`} stroke={OS.dim} strokeWidth={2} />
        <text x={W / 2} y={134} textAnchor="middle" fontFamily={COND} fontSize={Math.min(76, 660 / t.value.length)} fontWeight={700} fill={OS.warn}>{t.value}</text>
        <text x={W / 2} y={178} textAnchor="middle" fontFamily={SANS} fontSize={19} fontWeight={700} letterSpacing={2.4} fill={OS.ink}>{t.title}</text>
        <path d={`M20 ${H - 36}H${W - 20}`} stroke={OS.line} strokeWidth={1.4} />
        {Array.from({length: 22}, (_, i) => <rect key={i} x={20 + i * 8.4} y={H - 26} width={i % 3 ? 2 : 4.4} height={13} fill={OS.dim} opacity={0.7} />)}
      </svg>
    </g>
  );
  return (
    <Fill>
      {hw < 470 && <RayQ.Provider value={q > land ? 1 : undefined}><Fill>{A}</Fill></RayQ.Provider>}
      <Svg><rect width={960} height={540} fill={OS.bg} opacity={f2(0.62 * clamp(q / land))} /></Svg>
      {e > 0 && <Fill style={{clipPath: `inset(${((270 - hh) / 5.4).toFixed(2)}% ${((480 - hw) / 9.6).toFixed(2)}%)`}}>{B}</Fill>}
      <Svg>
        {e > 0 && e < 1 && <rect x={f1(480 - hw)} y={f1(270 - hh)} width={f1(hw * 2)} height={f1(hh * 2)} fill="none" stroke={OS.warn} strokeWidth={2} />}
        <g opacity={f2(1 - clamp((e - 0.7) / 0.3))}>{half(-1)}{half(1)}</g>
      </Svg>
    </Fill>
  );
};

/* ───────────── 4 · tường ô ma trận ───────────── */
const TX = 1020, TY = 610;
const TileWall: React.FC<{f: number; t0: number; len: number; t: Extract<Trans, {k: 'tile'}>; A: React.ReactNode; B: React.ReactNode}> = ({f, t0, len, t, A, B}) => {
  const id = useUid(), p = clamp((f - t0 + 1) / len);
  mark('tr_tile', f, t0);
  const z = ez(clamp(p / 0.42)) * (1 - ez(clamp((p - 0.56) / 0.44))), s = Math.exp(Math.log(0.186) * z);
  const m = ez(clamp((p - 0.3) / 0.52)), G: P = [2 * TX, -TY], cx = G[0] * m, cy = G[1] * m;
  const X = (i: number, j: number): P => [480 + (i * TX - cx) * s, 270 + (j * TY - cy) * s];
  const a = X(0, 0), b = X(2, -1), o = clamp((1 - s) / 0.2), cells: [number, number][] = [];
  for (let j = -3; j <= 2; j++) for (let i = -4; i <= 5; i++) if ((i || j) && !(i === 2 && j === -1)) { const q = X(i, j); if (Math.abs(q[0] - 480) < 480 + 480 * s && Math.abs(q[1] - 270) < 270 + 270 * s) cells.push([i, j]); }
  return (
    <Fill>
      <Board cx={cx} cy={cy} s={s} />
      {cells.length > 0 && (
        <Svg>
          <defs><g id={`${id}t`}><svg width={960} height={540} viewBox="0 0 960 540"><RayQ.Provider value={3}>{A}</RayQ.Provider></svg></g></defs>
          {cells.map(([i, j]) => { const q = X(i, j); return <use key={`${i},${j}`} href={`#${id}t`} transform={`translate(${f1(q[0] - 480 * s)} ${f1(q[1] - 270 * s)}) scale(${s.toFixed(4)})`} opacity={f2(o * (0.5 + 0.4 * ((i * 7 + j * 13 + 90) % 5) / 5))} />; })}
        </Svg>
      )}
      <Win x={a[0]} y={a[1]} s={s}>{A}</Win>
      <Win x={b[0]} y={b[1]} s={s}>{B}</Win>
      <Svg>
        {cells.map(([i, j]) => { const q = X(i, j); return <rect key={`${i},${j}`} x={f1(q[0] - 480 * s)} y={f1(q[1] - 270 * s)} width={f1(960 * s)} height={f1(540 * s)} fill="none" stroke={OS.wire} strokeOpacity={f2(0.5 * o)} strokeWidth={1} />; })}
        <Frame x={a[0]} y={a[1]} s={s} o={o} /><Frame x={b[0]} y={b[1]} s={s} o={o} hot />
        {t.labels.map((l, n) => {
          const k = springOut(clamp((p - 0.36 - n * 0.05) / 0.16)) * (1 - clamp((p - 0.66) / 0.08));
          return k > 0.01 && <g key={l} transform={`translate(${f1(480 + (n - (t.labels.length - 1) / 2) * 270)} 270) scale(${f2(k)})`}><rect x={-112} y={-27} width={224} height={54} fill={OS.bg} fillOpacity={0.92} stroke={OS.warn} strokeWidth={2} /><text y={12} textAnchor="middle" fontFamily={COND} fontSize={35} fontWeight={700} letterSpacing={2} fill={OS.ink}>{l}</text></g>;
        })}
      </Svg>
    </Fill>
  );
};

/* ───────────── trình tự cảnh ───────────── */
const TR_DEF = {node: [18, 50], tile: [20, 56], drop: [24, 42]} as const;
/** [mốc mở, mốc đóng] của chỗ nối vào cảnh s */
const win = (s: Shot): [number, number] => {
  if (s.hold) return [s.hold.at, s.hold.at + s.hold.len];
  if (s.tr) { const [p, l] = TR_DEF[s.tr.k], a = s.at - (s.tr.pre ?? p); return [a, a + (s.tr.len ?? l)]; }
  return [s.at, s.at + (s.fade ?? 0)];
};
/** cảnh đầu nhận cả khung trước mốc và cảnh cuối nhận cả khung sau mốc, để chỗ nối giữa hai phần có hình ở cả hai bên */
export const Timeline: React.FC<{f: number; end: number; shots: Shot[]}> = ({f, end, shots}) => {
  let i = 0;
  while (i + 1 < shots.length && f >= win(shots[i + 1])[0]) i++;
  const draw = (n: number, g = f) => { const s = shots[n]; return <s.C f={g} end={shots[n + 1]?.at ?? end} />; };
  const s = shots[i], [t0, t1] = win(s);
  if (i > 0 && f < t1) {
    const A = i - 1, len = t1 - t0;
    if (s.hold) return <HoldOn f={f} h={s.hold} A={draw(A, t0)} />;
    if (s.tr?.k === 'node') return <NodeGraph f={f} t0={t0} len={len} t={s.tr} A={draw(A)} B={draw(i)} />;
    if (s.tr?.k === 'tile') return <TileWall f={f} t0={t0} len={len} t={s.tr} A={draw(A)} B={draw(i)} />;
    if (s.tr?.k === 'drop') return <Drop f={f} t0={t0} len={len} t={s.tr} A={draw(A)} B={draw(i)} />;
    return <><Fill>{draw(A)}</Fill><Fill style={{opacity: f2(ez((f - s.at + 1) / s.fade!))}}>{draw(i)}</Fill></>;
  }
  return <Fill>{draw(i)}</Fill>;
};
