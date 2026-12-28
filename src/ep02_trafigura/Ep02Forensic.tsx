/** CHUYỂN CẢNH "FORENSIC OS" tập 2 + trình tự cảnh (theo mẫu Ep01Forensic, không sửa tập 1).
 *  Bốn kiểu: sơ đồ mạch nối 5 thành phố thu nhỏ (node), dừng hình `Pause ||` khớp khoảng lặng nhạc (hold),
 *  thẻ hồ sơ rơi rồi bung (drop), tường ô ma trận (tile). Mọi thứ là hàm thuần của khung hình.
 *  Khi cảnh thu nhỏ, RayQ hạ độ mịn hàng quét đúng theo tỉ lệ nên hai cảnh cùng lúc không tốn hơn một cảnh. */
import React from 'react';
import {COND, SANS, TYPE} from '../core/CoreKit';
import {clamp, ez, f1, f2, lerp, useUid} from '../core/CoreEng';
import {easeOutExpo, springOut} from '../rules/motionTokens';
import {BP, RayQ} from './Ep02Assets';

export const OS = {bg: BP.night, bg2: '#101B30', line: '#24375A', wire: BP.cobalt, warn: BP.amber, ink: BP.ink, dim: BP.dim};
export type City = 'GENEVA' | 'MUMBAI' | 'JEDDAH' | 'MAURITIUS' | 'ROTTERDAM' | 'LONDON';
export type Trans =
  | {k: 'node'; a: City; b: City; la: string; lb: string; pre?: number; len?: number}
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

/* ───────────── 1 · sơ đồ mạch 5 thành phố ───────────── */
/** vị trí nút trên bảng (đơn vị = điểm ảnh của cảnh ở tỉ lệ 1), bố cục gần đúng địa lý: Bắc Âu trái trên, Ấn Độ Dương phải dưới */
export const CITY: Record<City, P> = {ROTTERDAM: [-1150, -640], GENEVA: [-1000, 500], JEDDAH: [280, 260], MUMBAI: [1460, -330], MAURITIUS: [1560, 760], LONDON: [-2280, -100]};
const SUB: Record<City, string> = {ROTTERDAM: 'PORT · NL', GENEVA: 'TRADING · CH', JEDDAH: 'RED SEA · SA', MUMBAI: 'METALS · IN', MAURITIUS: 'BANKING · MU', LONDON: 'HIGH COURT · UK'};
const EDGES: [City, City][] = [['ROTTERDAM', 'GENEVA'], ['GENEVA', 'JEDDAH'], ['JEDDAH', 'MUMBAI'], ['MUMBAI', 'MAURITIUS'], ['JEDDAH', 'MAURITIUS'], ['ROTTERDAM', 'JEDDAH'], ['GENEVA', 'MUMBAI'], ['LONDON', 'ROTTERDAM'], ['LONDON', 'GENEVA']];
/** đường gấp khúc vuông góc giữa 2 nút (đi ngang rồi dọc) */
const elbow = (a: P, b: P): P[] => [a, [b[0], a[1]], b];
const NodeGraph: React.FC<{f: number; t0: number; len: number; t: Extract<Trans, {k: 'node'}>; A: React.ReactNode; B: React.ReactNode}> = ({f, t0, len, t, A, B}) => {
  const p = clamp((f - t0 + 1) / len);
  const z = ez(clamp(p / 0.36)) * (1 - ez(clamp((p - 0.62) / 0.38))), s = Math.exp(Math.log(0.21) * z);
  const PA = CITY[t.a], PB = CITY[t.b];
  // khi thu nhỏ hết cỡ, tâm khung lùi về giữa mạng để thấy đủ 5 thành phố
  const m = ez(clamp((p - 0.14) / 0.68)), mid = z * 0.85;
  const cx = lerp(lerp(PA[0], PB[0], m), -360, mid), cy = lerp(lerp(PA[1], PB[1], m), 60, mid);
  const X = (q: P): P => [480 + (q[0] - cx) * s, 270 + (q[1] - cy) * s];
  const a = X(PA), b = X(PB), o = clamp((1 - s) / 0.14), w = clamp((p - 0.22) / 0.36);
  const pts = elbow(PA, PB);
  const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), T = seg.reduce((u, v) => u + v, 0);
  const atD = (d: number): P => { let i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const k = clamp(d / Math.max(1, seg[i])); return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; };
  const tr = `translate(${f1(480 - cx * s)} ${f1(270 - cy * s)}) scale(${s.toFixed(4)})`, sw = 1 / s;
  const hd = X(atD(T * w));
  return (
    <Fill>
      <Board cx={cx} cy={cy} s={s} />
      <Svg>
        <g transform={tr} fill="none" strokeWidth={f2(1.2 * sw)} stroke={OS.dim}>
          {EDGES.map(([u, v], i) => {
            const e = elbow(CITY[u], CITY[v]), d = `M${e.map((q) => q.join(' ')).join('L')}`;
            return (
              <g key={i}>
                <path d={d} strokeOpacity={0.45} strokeDasharray={`${f1(7 * sw)} ${f1(5 * sw)}`} />
                {/* hạt dòng tiền chạy trên mạch */}
                <path d={d} stroke={OS.warn} strokeOpacity={0.7} strokeWidth={f2(2.4 * sw)} strokeDasharray={`${f1(14 * sw)} ${f1(420 * sw)}`} strokeDashoffset={f1(-(f * 9 + i * 97) * sw)} />
              </g>
            );
          })}
          {(Object.keys(CITY) as City[]).filter((n) => n !== t.a && n !== t.b).map((n) => {
            const q = CITY[n];
            return (
              <g key={n} transform={`translate(${q[0]} ${q[1]})`}>
                <rect x={-200} y={-120} width={400} height={240} fill={OS.bg2} stroke={OS.line} strokeWidth={f2(1.6 * sw)} />
                <circle r={46} stroke={OS.dim} strokeWidth={5} />
                <circle r={14} fill={OS.wire} stroke="none" />
                <path d="M-70 0H-46M46 0H70M0 -70V-46M0 46V70" stroke={OS.dim} strokeWidth={5} />
              </g>
            );
          })}
        </g>
      </Svg>
      <Win x={a[0]} y={a[1]} s={s}>{A}</Win>
      <Win x={b[0]} y={b[1]} s={s}>{B}</Win>
      <Svg>
        <g opacity={f2(o)}>
          <path d={`M${pts.map((q) => X(q).map(f1).join(' ')).join('L')}`} fill="none" stroke={OS.wire} strokeWidth={3} strokeDasharray={`${f1(T * s * w)} ${f1(T * s + 9)}`} />
          {pts.map((q, i) => { const c = X(q); return <rect key={i} x={f1(c[0] - 4)} y={f1(c[1] - 4)} width={8} height={8} fill={OS.bg} stroke={OS.wire} strokeWidth={2} />; })}
          {w > 0 && w < 1 && <><circle cx={f1(hd[0])} cy={f1(hd[1])} r={11} fill={OS.warn} opacity={0.25} /><circle cx={f1(hd[0])} cy={f1(hd[1])} r={5} fill={OS.warn} /></>}
          {(Object.keys(CITY) as City[]).map((n) => {
            const q = X(CITY[n]), self = n === t.a || n === t.b, k = springOut(clamp((o - 0.3) / 0.5));
            const y = q[1] + (self ? 270 * s + 26 : 120 * s + 24);
            return k > 0.02 && (
              <g key={n} transform={`translate(${f1(q[0])} ${f1(y)}) scale(${f2(k)})`} textAnchor="middle">
                <text fontFamily={COND} fontSize={22} letterSpacing={2} fill={self ? OS.warn : OS.ink} stroke={OS.bg} strokeWidth={4} paintOrder="stroke">{n}</text>
                <text y={16} fontFamily={TYPE} fontSize={10.5} letterSpacing={1.2} fill={OS.dim} stroke={OS.bg} strokeWidth={3} paintOrder="stroke">{SUB[n]}</text>
              </g>
            );
          })}
        </g>
        <Frame x={a[0]} y={a[1]} s={s} o={o} label={t.la} />
        <Frame x={b[0]} y={b[1]} s={s} o={o} label={t.lb} hot />
      </Svg>
    </Fill>
  );
};

/* ───────────── 2 · dừng hình ───────────── */
const HoldOn: React.FC<{f: number; h: Hold; A: React.ReactNode}> = ({f, h, A}) => {
  const t = f - h.at, k = easeOutExpo(clamp((t + 1) / 6)), push = 1 + 0.04 * easeOutExpo(clamp((t + 1) / h.len));
  const w = h.text.length * 27 + 60;
  return (
    <Fill>
      <Fill style={{transform: `scale(${push.toFixed(4)})`}}>{A}</Fill>
      <Svg>
        <rect width={960} height={540} fill={OS.bg} opacity={f2(0.5 * k)} />
        <rect x={0} y={f1(212 + 40 * (1 - k))} width={960} height={f1(116 * k)} fill={OS.bg} opacity={0.8} />
        <path d={`M0 212H${f1(960 * k)}M960 328H${f1(960 - 960 * k)}`} stroke={OS.wire} strokeWidth={1.6} />
        <g transform={`translate(${f1(480 - (w + 74) / 2)} 270)`} opacity={f2(k)}>
          <g fill={OS.warn}><rect x={0} y={-29} width={15} height={58} /><rect x={27} y={-29} width={15} height={58} /></g>
          <text x={f1(74 + 60 * (1 - k))} y={19} fontFamily={COND} fontWeight={700} fontSize={56} letterSpacing={1.5} fill={OS.ink}>{h.text}</text>
        </g>
      </Svg>
    </Fill>
  );
};

/* ───────────── 3 · thẻ hồ sơ rơi vào khung rồi tách đôi ───────────── */
const Drop: React.FC<{f: number; t0: number; len: number; t: Extract<Trans, {k: 'drop'}>; A: React.ReactNode; B: React.ReactNode}> = ({f, t0, len, t, A, B}) => {
  const q = f - t0, land = 9, open = len - 17;
  const fall = clamp((q + 1) / land), y = 270 - 420 * (1 - fall * fall), hop = q > land ? 9 * Math.exp(-(q - land) * 0.35) * Math.abs(Math.sin((q - land) * 0.7)) : 0;
  const rot = -5 * (1 - fall) + (q > land ? 0.9 * Math.exp(-(q - land) * 0.3) * Math.sin(q - land) : 0);
  const e = ez(clamp((q - open + 1) / 17)), W = 460, H = 260, hw = lerp(0, 480, e), hh = lerp(H / 2, 270, ez(clamp((q - open - 3) / 13)));
  const half = (sg: -1 | 1) => (
    <g transform={`translate(${f1(480 + sg * hw)} ${f1(y - hop)}) rotate(${f2(rot)})`}>
      <svg x={sg < 0 ? -W / 2 : 0} y={-H / 2} width={W / 2} height={H} viewBox={`${sg < 0 ? 0 : W / 2} 0 ${W / 2} ${H}`}>
        <rect width={W} height={H} fill="#12203A" />
        <rect x={1} y={1} width={W - 2} height={H - 2} fill="none" stroke={OS.wire} strokeWidth={2} />
        <rect width={W} height={34} fill="#1C3158" /><rect width={7} height={34} fill={OS.warn} />
        <text x={20} y={23} fontFamily={SANS} fontSize={15} fontWeight={700} letterSpacing={2} fill={OS.ink}>{t.no}</text>
        <path d={`M${W - 76} 12H${W - 20}M${W - 60} 20H${W - 20}`} stroke={OS.dim} strokeWidth={2} />
        <text x={W / 2} y={128} textAnchor="middle" fontFamily={COND} fontSize={Math.min(70, 700 / t.value.length)} fontWeight={700} fill={OS.warn}>{t.value}</text>
        <text x={W / 2} y={172} textAnchor="middle" fontFamily={SANS} fontSize={18} fontWeight={700} letterSpacing={2.4} fill={OS.ink}>{t.title}</text>
        {/* dấu mộc tròn */}
        <g transform={`translate(${W - 70} ${H - 70}) rotate(-14)`} fill="none" stroke="#D2463E" strokeOpacity={0.85}>
          <circle r={30} strokeWidth={3} /><circle r={23} strokeWidth={1.2} />
          <text y={5} textAnchor="middle" fontFamily={SANS} fontSize={11} fontWeight={800} fill="#D2463E" stroke="none">CERTIFIED</text>
        </g>
        <path d={`M20 ${H - 36}H${W - 120}`} stroke={OS.line} strokeWidth={1.4} />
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
  const z = ez(clamp(p / 0.42)) * (1 - ez(clamp((p - 0.56) / 0.44))), s = Math.exp(Math.log(0.12) * z);
  const m = ez(clamp((p - 0.3) / 0.52)), G: P = [2 * TX, -TY], cx = G[0] * m, cy = G[1] * m;
  const X = (i: number, j: number): P => [480 + (i * TX - cx) * s, 270 + (j * TY - cy) * s];
  const a = X(0, 0), b = X(2, -1), o = clamp((1 - s) / 0.2), cells: [number, number][] = [];
  for (let j = -5; j <= 4; j++) for (let i = -7; i <= 9; i++) if ((i || j) && !(i === 2 && j === -1)) { const q = X(i, j); if (Math.abs(q[0] - 480) < 480 + 480 * s && Math.abs(q[1] - 270) < 270 + 270 * s) cells.push([i, j]); }
  return (
    <Fill>
      <Board cx={cx} cy={cy} s={s} />
      {cells.length > 0 && (
        <Svg>
          <defs><g id={`${id}t`}><svg width={960} height={540} viewBox="0 0 960 540"><RayQ.Provider value={3}>{A}</RayQ.Provider></svg></g></defs>
          {cells.map(([i, j]) => { const q = X(i, j), d = Math.hypot(i - 1, j + 0.5); return clamp((p * 26 - d) / 2) > 0.01 && <use key={`${i},${j}`} href={`#${id}t`} transform={`translate(${f1(q[0] - 480 * s)} ${f1(q[1] - 270 * s)}) scale(${s.toFixed(4)})`} opacity={f2(o * clamp((p * 26 - d) / 2) * (0.55 + 0.4 * ((i * 7 + j * 13 + 90) % 5) / 5))} />; })}
        </Svg>
      )}
      <Win x={a[0]} y={a[1]} s={s}>{A}</Win>
      <Win x={b[0]} y={b[1]} s={s}>{B}</Win>
      <Svg>
        {cells.map(([i, j]) => { const q = X(i, j); return <rect key={`${i},${j}`} x={f1(q[0] - 480 * s)} y={f1(q[1] - 270 * s)} width={f1(960 * s)} height={f1(540 * s)} fill="none" stroke={OS.wire} strokeOpacity={f2(0.5 * o)} strokeWidth={1} />; })}
        <Frame x={a[0]} y={a[1]} s={s} o={o} /><Frame x={b[0]} y={b[1]} s={s} o={o} hot />
        {t.labels.map((l, n) => {
          const k = springOut(clamp((p - 0.36 - n * 0.05) / 0.16)) * (1 - clamp((p - 0.7) / 0.08));
          const w = Math.max(224, l.length * 19 + 40);
          return k > 0.01 && <g key={l} transform={`translate(480 ${f1(270 + (n - (t.labels.length - 1) / 2) * 70)}) scale(${f2(k)})`}><rect x={f1(-w / 2)} y={-27} width={f1(w)} height={54} fill={OS.bg} fillOpacity={0.92} stroke={OS.warn} strokeWidth={2} /><text y={12} textAnchor="middle" fontFamily={COND} fontSize={35} fontWeight={700} letterSpacing={2} fill={OS.ink}>{l}</text></g>;
        })}
      </Svg>
    </Fill>
  );
};

/* ───────────── trình tự cảnh ───────────── */
export const TR_DEF = {node: [20, 64], tile: [20, 60], drop: [24, 42]} as const;
/** [mốc mở, mốc đóng] của chỗ nối vào cảnh s */
export const win = (s: Shot): [number, number] => {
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
    return <><Fill>{draw(A)}</Fill><Fill style={{opacity: f2(ez((f - s.at + 1) / Math.max(1, s.fade ?? 1)))}}>{draw(i)}</Fill></>;
  }
  return <Fill>{draw(i)}</Fill>;
};
