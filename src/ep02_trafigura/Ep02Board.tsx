/** TẬP #2 · BẢNG FORENSIC BLUEPRINT 2D: bản đồ chấm nền xanh đêm #0B1220, hải trình cobalt + dòng tiền hổ phách,
 *  thẻ vận đơn, vòng mua lại (buyback), bảng tính, thanh so sánh, bảng đếm số tiền mất. Toạ độ viewBox 960×540, 0 <filter>. */
import React from 'react';
import {COND, SANS, TYPE} from '../core/CoreKit';
import {clamp, ez, f1, f2, lerp, ramp, rnd, useUid} from '../core/CoreEng';
import {isLand} from '../core/geo';
import {easeOutExpo, springOut} from '../rules/motionTokens';
import {BP} from './Ep02Assets';
import {mark} from '../ep01_dontlookup/Ep01Guide';

export type P2 = [number, number];
/** vào nảy, ra gọn */
export const io = (f: number, at: number, out = 1e9) => ({k: springOut(clamp((f - at) / 16)), o: Math.min(clamp((f - at) / 4), 1 - ramp(f, out, 7))});

/* ═════════════ BẢN ĐỒ CHẤM ═════════════ */
/** khung bản đồ: kinh độ −12…84, vĩ độ 58…−26 */
const LON0 = -12, LAT0 = 58, SX = 9.3, SY = 6.35;
export const mapXY = (lon: number, lat: number): P2 => [30 + (lon - LON0) * SX, 20 + (LAT0 - lat) * SY];
export const LL = {
  ROTTERDAM: [4.48, 51.92], GENEVA: [6.14, 46.2], JEDDAH: [39.17, 21.49], MUMBAI: [72.88, 19.08], MAURITIUS: [57.55, -20.16],
  DUBAI: [55.27, 25.2], LONDON: [-0.13, 51.5], SUEZ: [32.55, 29.97],
} as const;
export type Place = keyof typeof LL;
export const at2 = (p: Place): P2 => mapXY(LL[p][0], LL[p][1]);
let DOTS: P2[] | null = null;
const dots = () => {
  if (DOTS) return DOTS;
  const o: P2[] = [];
  for (let lat = LAT0; lat >= -26; lat -= 1.25) for (let lon = LON0; lon <= 84; lon += 1.25) if (isLand(lat, lon)) o.push(mapXY(lon, lat));
  DOTS = o;
  return o;
};
/** hải trình Mumbai → Biển Ả Rập → Bab el-Mandeb → Jeddah → Suez → Địa Trung Hải → Gibraltar → Rotterdam */
export const LANE: P2[] = ([[72.8, 18.9], [64, 15], [53, 12.8], [44.5, 12.2], [41.5, 15.5], [39.2, 21.4], [35.6, 26.2], [32.6, 29.8], [30.5, 32.8], [22, 34.2], [12, 37.2], [2, 37.4], [-5.6, 35.9], [-9.8, 38.5], [-9.6, 43.2], [-5, 47.8], [0.8, 50], [4.1, 51.95]] as P2[]).map(([a, b]) => mapXY(a, b));
/** nhánh Ấn Độ Dương xuống Mauritius */
export const LANE_MU: P2[] = ([[72.8, 18.9], [70, 6], [63, -8], [57.6, -20]] as P2[]).map(([a, b]) => mapXY(a, b));
const lenOf = (p: P2[]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
/** điểm tại tỉ lệ u dọc đường gấp khúc */
export const along = (p: P2[], u: number): P2 => {
  let d = clamp(u) * lenOf(p);
  for (let i = 1; i < p.length; i++) {
    const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (d <= L || i === p.length - 1) { const k = clamp(d / Math.max(1e-6, L)); return [lerp(p[i - 1][0], p[i][0], k), lerp(p[i - 1][1], p[i][1], k)]; }
    d -= L;
  }
  return p[p.length - 1];
};
/** nền bảng: lưới mảnh + quầng giữa */
export const BoardBg: React.FC<{f: number; grid?: boolean}> = ({f, grid = true}) => {
  const id = useUid();
  return (
    <g>
      <defs>
        <radialGradient id={`${id}r`} cx="50%" cy="45%" r="75%"><stop offset="0" stopColor="#12203A" /><stop offset="1" stopColor={BP.night} /></radialGradient>
        <pattern id={`${id}g`} width={48} height={48} patternUnits="userSpaceOnUse" x={f1(-(f * 0.15) % 48)}>
          <path d="M0 0H48M0 0V48" stroke={BP.line} strokeWidth={0.6} strokeOpacity={0.5} fill="none" />
        </pattern>
      </defs>
      <rect width={960} height={540} fill={`url(#${id}r)`} />
      {grid && <rect width={960} height={540} fill={`url(#${id}g)`} />}
    </g>
  );
};
/** bản đồ chấm toàn vùng Á — Âu — Phi; z = phóng quanh điểm c */
export const DotMap: React.FC<{f: number; z?: number; c?: P2; children?: React.ReactNode; k?: number}> = ({f, z = 1, c = [480, 270], children, k = 1}) => (
  <g transform={`translate(${f1(480 - c[0] * z)} ${f1(270 - c[1] * z)}) scale(${f2(z)})`}>
    <g fill="#4A6FA8" opacity={f2(0.9 * k)}>
      {dots().map((p, i) => <circle key={i} cx={f1(p[0])} cy={f1(p[1])} r={f2(1.9 + 0.3 * Math.sin(f * 0.02 + i * 0.37))} />)}
    </g>
    {children}
  </g>
);
/** đường phát sáng vẽ dần (k 0..1); dash = nét đứt chạy */
export const Glide: React.FC<{p: P2[]; k: number; col?: string; w?: number; f?: number; flow?: boolean; o?: number}> = ({p, k, col = BP.cobalt, w = 2.6, f = 0, flow, o = 1}) => {
  if (k <= 0.005 || o <= 0.005) return null;
  const L = lenOf(p), d = `M${p.map((q) => `${f1(q[0])} ${f1(q[1])}`).join('L')}`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={f2(o)}>
      <path d={d} stroke={col} strokeOpacity={0.22} strokeWidth={f1(w * 4)} strokeDasharray={`${f1(L * k)} ${f1(L + 10)}`} />
      <path d={d} stroke={col} strokeWidth={f1(w)} strokeDasharray={`${f1(L * k)} ${f1(L + 10)}`} />
      {flow && k > 0.98 && <path d={d} stroke="#FFFFFF" strokeOpacity={0.8} strokeWidth={f1(w * 0.8)} strokeDasharray={`6 ${f1(46)}`} strokeDashoffset={f1(-f * 2.2)} />}
    </g>
  );
};
/** chấm thành phố: vòng sóng lan + nhãn */
export const CityPin: React.FC<{f: number; at: number; out?: number; p: P2; name: string; sub?: string; col?: string; dx?: number; dy?: number; anchor?: 'start' | 'end' | 'middle'; s?: number}> = ({f, at, out, p, name, sub, col = BP.amber, dx = 10, dy = -12, anchor = 'start', s = 1}) => {
  const {k, o} = io(f, at, out);
  if (o <= 0.01) return null;
  mark('pin', f, at, o);
  const r = ((f - at) * 0.03) % 1;
  return (
    <g opacity={f2(o)} transform={`translate(${f1(p[0])} ${f1(p[1])}) scale(${f2(s)})`}>
      <circle r={f1(4 + 20 * r)} fill="none" stroke={col} strokeWidth={2} strokeOpacity={f2(1 - r)} />
      <circle r={f1(5 * k)} fill={col} stroke={BP.night} strokeWidth={2} />
      <g transform={`translate(${dx} ${dy}) scale(${f2(0.7 + 0.3 * k)})`} textAnchor={anchor}>
        <text fontFamily={COND} fontSize={19} letterSpacing={1.6} fill={BP.ink} stroke={BP.night} strokeWidth={4} paintOrder="stroke">{name}</text>
        {sub && <text y={15} fontFamily={TYPE} fontSize={10.5} letterSpacing={1} fill={col} stroke={BP.night} strokeWidth={3} paintOrder="stroke">{sub}</text>}
      </g>
    </g>
  );
};
/** ô container chạy dọc hải trình */
export const BoxToken: React.FC<{p: P2; s?: number; col?: string; rot?: number; o?: number; bad?: boolean}> = ({p, s = 1, col = BP.cobalt2, rot = 0, o = 1, bad}) => (
  <g transform={`translate(${f1(p[0])} ${f1(p[1])}) rotate(${f1(rot)}) scale(${f2(s)})`} opacity={f2(o)}>
    <rect x={-11} y={-5} width={22} height={10} rx={1} fill={BP.night} stroke={bad ? BP.red : col} strokeWidth={1.6} />
    {[-6, -2, 2, 6].map((x) => <path key={x} d={`M${x} -3.5V3.5`} stroke={bad ? BP.red : col} strokeWidth={0.8} strokeOpacity={0.8} />)}
  </g>
);

/* ═════════════ THẺ & BẢNG ═════════════ */
/** khung kỹ thuật bo góc mảnh có tiêu đề */
export const Panel: React.FC<{x: number; y: number; w: number; h: number; title?: string; k?: number; col?: string; children?: React.ReactNode}> = ({x, y, w, h, title, k = 1, col = BP.cobalt, children}) => {
  if (k <= 0.01) return null;
  const e = easeOutExpo(clamp(k));
  return (
    <g opacity={f2(clamp(k * 1.4))} transform={`translate(${f1(x)} ${f1(y + 16 * (1 - e))})`}>
      <rect width={w} height={h} fill={BP.panel} fillOpacity={0.93} stroke={BP.line} strokeWidth={1.2} />
      <path d={`M0 14V0H14M${w - 14} 0H${w}V14M0 ${h - 14}V${h}H14M${w - 14} ${h}H${w}V${h - 14}`} stroke={col} strokeWidth={2} fill="none" />
      {title && <><rect y={0} width={w} height={26} fill="#1A2C4E" /><rect width={5} height={26} fill={col} /><text x={14} y={18} fontFamily={SANS} fontSize={12.5} fontWeight={800} letterSpacing={1.8} fill={BP.ink}>{title}</text></>}
      {children}
    </g>
  );
};
/** dòng dữ liệu đánh máy dần */
export const TypeLine: React.FC<{f: number; at: number; x: number; y: number; s: string; size?: number; col?: string; speed?: number; font?: string; w?: number}> = ({f, at, x, y, s, size = 12, col = BP.ink, speed = 1.6, font = TYPE, w = 600}) => {
  const n = Math.floor(clamp((f - at) * speed, 0, s.length));
  if (n <= 0) return null;
  return <text x={x} y={y} fontFamily={font} fontSize={size} fontWeight={w} fill={col} letterSpacing={0.4}>{s.slice(0, n)}{n < s.length && Math.floor(f / 4) % 2 ? '▍' : ''}</text>;
};
/** vận đơn (bill of lading) 2D: các ô khai báo, dòng hàng 99.8 % niken, chữ ký + dấu mộc. hot = ô hàng hoá được đánh dấu */
export const BillOfLading: React.FC<{f: number; at: number; x: number; y: number; s?: number; stampAt?: number; hot?: number; fake?: number; rot?: number}> = ({f, at, x, y, s = 1, stampAt = 1e9, hot = 0, fake = 0, rot = 0}) => {
  const {k, o} = io(f, at);
  if (o <= 0.01) return null;
  mark('card', f, at, o); mark('stamp', f, stampAt, o);
  const st = f - stampAt, sk = st < 0 ? 0 : springOut(clamp(st / 8)), drop = st < 0 ? 1 : 1 - easeOutExpo(clamp(st / 6));
  const W = 300, H = 380;
  const row = (yy: number, l: string, v: string, hi = false) => (
    <g key={l}>
      <rect x={16} y={yy} width={W - 32} height={34} fill={hi ? '#FFF3D6' : '#F6F2E8'} stroke="#B9B2A2" strokeWidth={0.8} />
      <text x={22} y={yy + 11} fontFamily={SANS} fontSize={7.5} fontWeight={700} letterSpacing={0.8} fill="#6B6458">{l}</text>
      <text x={22} y={yy + 26} fontFamily={TYPE} fontSize={10.5} fontWeight={700} fill="#1E2330">{v}</text>
    </g>
  );
  return (
    <g opacity={f2(o)} transform={`translate(${f1(x)} ${f1(y + 24 * (1 - k))}) rotate(${f2(rot)}) scale(${f2(s * (0.9 + 0.1 * k))})`}>
      <rect x={-W / 2 + 6} y={-H / 2 + 8} width={W} height={H} fill="#000000" opacity={0.3} />
      <g transform={`translate(${-W / 2} ${-H / 2})`}>
        <rect width={W} height={H} fill="#EDE8DC" stroke="#9E9686" strokeWidth={1} />
        <text x={16} y={30} fontFamily={COND} fontSize={22} letterSpacing={1.5} fill="#1E2330">BILL OF LADING</text>
        <text x={W - 16} y={30} textAnchor="end" fontFamily={TYPE} fontSize={9} fill="#6B6458">ORIGINAL · NEGOTIABLE</text>
        <path d={`M16 40H${W - 16}`} stroke="#1E2330" strokeWidth={1.4} />
        {row(50, 'SHIPPER', 'SELLER · PER CONTRACT')}
        {row(88, 'PORT OF DISCHARGE', 'ROTTERDAM, NL')}
        {row(126, 'DESCRIPTION OF GOODS', fake > 0.5 ? 'CARBON STEEL · SCRAP' : 'NICKEL CATHODES', hot > 0.5)}
        {row(164, 'PURITY', '99.8% PURE NICKEL', hot > 0.5)}
        {row(202, 'GROSS WEIGHT', 'AS DECLARED')}
        {row(240, 'CONTAINERS', '1 × 20 FT · SEALED')}
        <path d={`M24 ${H - 54}C40 ${H - 74} 52 ${H - 40} 70 ${H - 62}S104 ${H - 50} 118 ${H - 64}`} fill="none" stroke="#24305A" strokeWidth={1.6} strokeDasharray={`${f1(140 * clamp((f - at - 10) / 20))} 200`} />
        <path d={`M16 ${H - 44}H140`} stroke="#6B6458" strokeWidth={0.8} />
        <text x={16} y={H - 32} fontFamily={SANS} fontSize={7.5} fontWeight={700} fill="#6B6458">SIGNED FOR THE CARRIER</text>
        {hot > 0.01 && <rect x={12} y={122} width={W - 24} height={80} fill="none" stroke={BP.amber} strokeWidth={f1(2.4 * hot)} strokeDasharray="6 4" strokeDashoffset={f1(-f * 0.8)} />}
        {sk > 0.01 && (
          <g transform={`translate(${W - 76} ${H - 70}) rotate(-12) scale(${f2((1 + 0.6 * drop) * sk)})`} opacity={f2(0.88 * sk)} fill="none" stroke="#C2342C">
            <circle r={40} strokeWidth={3.4} /><circle r={31} strokeWidth={1.4} />
            <text y={-6} textAnchor="middle" fontFamily={SANS} fontSize={10} fontWeight={900} fill="#C2342C" stroke="none" letterSpacing={1}>INSPECTED</text>
            <text y={9} textAnchor="middle" fontFamily={SANS} fontSize={12} fontWeight={900} fill="#C2342C" stroke="none">99.8% Ni</text>
          </g>
        )}
      </g>
    </g>
  );
};
/** thanh hai hàng so sánh tuỳ biến: hàng trên đầy, hàng dưới trống/vỡ */
export const Versus2: React.FC<{f: number; at: number; at2: number; out?: number; x?: number; y?: number; w?: number; a: [string, string]; b: [string, string]; ka?: number; kb?: number; colA?: string; colB?: string}> = ({f, at, at2, out, x = 480, y = 440, w = 660, a, b, ka = 1, kb = 0.18, colA = BP.green, colB = BP.red}) => {
  const {o} = io(f, at, out);
  if (o <= 0.01) return null;
  mark('versus', f, at, o); mark('vs_lock', f, at + 12, o); mark('versus', f, at2, o); mark('vs_open', f, at2 + 12, o);
  const e = easeOutExpo(clamp((f - at) / 16));
  const row = (yy: number, t0: number, name: string, st: string, col: string, full: number) => {
    const k = easeOutExpo(clamp((f - t0 - 3) / 22)) * full, q = clamp((f - t0) / 5), n = 22, bw = w - 330;
    return (
      <g transform={`translate(${f1(x - w / 2)} ${yy})`} opacity={f2(q)}>
        <text x={14} y={6} fontFamily={SANS} fontSize={15} fontWeight={800} letterSpacing={0.6} fill="#FFFFFF">{name}</text>
        {Array.from({length: n}, (_, i) => {
          const on = i / n < k, bx = 220 + (i * bw) / n;
          return <rect key={i} x={f1(bx)} y={-9} width={f1(bw / n - 3)} height={18} rx={2} fill={on ? col : '#24324F'} fillOpacity={on ? 1 : 0.7} />;
        })}
        <g transform={`translate(${f1(w - 50)} 0) scale(${f2(springOut(clamp((f - t0 - 12) / 12)))})`}>
          <rect x={-46} y={-13} width={92} height={26} rx={4} fill={col} />
          <text y={5.6} textAnchor="middle" fontFamily={SANS} fontSize={13.5} fontWeight={800} fill={BP.night}>{st}</text>
        </g>
      </g>
    );
  };
  return (
    <g opacity={f2(o)} transform={`translate(0 ${f1(40 * (1 - e))})`}>
      <rect x={f1(x - w / 2 - 8)} y={y - 30} width={w + 16} height={96} rx={6} fill={BP.night} fillOpacity={0.9} stroke="#3C5078" strokeWidth={1.4} />
      {row(y, at, a[0], a[1], colA, ka)}
      {row(y + 36, at2, b[0], b[1], colB, kb)}
    </g>
  );
};
/** dấu ✓ / ✕ phẳng bật nảy */
export const Mark: React.FC<{f: number; at: number; out?: number; x: number; y: number; ok: boolean; s?: number}> = ({f, at, out, x, y, ok, s = 1}) => {
  const {k, o} = io(f, at, out);
  if (o <= 0.01) return null;
  mark(ok ? 'ok' : 'no', f, at, o);
  const col = ok ? BP.green : BP.red, L = 70, d = clamp((f - at - 3) / 10);
  return (
    <g opacity={f2(o)} transform={`translate(${f1(x)} ${f1(y)}) scale(${f2(s * k)})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <circle r={30} fill={BP.night} fillOpacity={0.85} stroke={col} strokeWidth={3} />
      <path d={ok ? 'M-14 1L-4 11L15 -10' : 'M-11 -11L11 11M11 -11L-11 11'} stroke={col} strokeWidth={6} strokeDasharray={`${f1(L * d)} ${L}`} />
    </g>
  );
};
/** bảng đếm tiền mất: số đỏ chạy, khung nháy */
export const LossBoard: React.FC<{f: number; at: number; out?: number; x?: number; y?: number; to: number; label: string; dur?: number; prefix?: string}> = ({f, at, out, x = 480, y = 270, to, label, dur = 40, prefix = 'MISSING: $'}) => {
  const {k, o} = io(f, at, out);
  if (o <= 0.01) return null;
  mark('counter', f, at, o); mark('count_end', f, Math.round(at + dur * 0.72), o);
  const v = Math.round(to * easeOutExpo(clamp((f - at) / dur)) / 1e5) * 1e5;
  const blink = f - at > dur && Math.floor((f - at) / 9) % 2 === 0;
  const s = `${prefix}${v.toLocaleString('en-US')}`, w = s.length * 30 + 60;
  return (
    <g opacity={f2(o)} transform={`translate(${f1(x)} ${f1(y)}) scale(${f2(0.8 + 0.2 * k)})`} textAnchor="middle">
      <rect x={f1(-w / 2)} y={-54} width={f1(w)} height={92} fill={BP.night} fillOpacity={0.9} stroke={blink ? BP.red : '#7A2E33'} strokeWidth={2.4} />
      <text y={14} fontFamily={COND} fontSize={56} letterSpacing={1} fill={BP.red}>{s}</text>
      <text y={-30} fontFamily={SANS} fontSize={12} fontWeight={800} letterSpacing={3} fill={BP.dim}>{label}</text>
    </g>
  );
};
/** dải thời gian năm: 2019 → 2022, chấm chạy */
export const YearBar: React.FC<{f: number; at: number; out?: number; x?: number; y?: number; w?: number; years: number[]; k?: number; hot?: number}> = ({f, at, out, x = 480, y = 500, w = 520, years, k, hot}) => {
  const {o} = io(f, at, out);
  if (o <= 0.01) return null;
  mark('tag', f, at, o);
  const u = k ?? easeOutExpo(clamp((f - at) / 60)), x0 = x - w / 2;
  return (
    <g opacity={f2(o)}>
      <path d={`M${f1(x0)} ${y}H${f1(x0 + w)}`} stroke={BP.line} strokeWidth={3} />
      <path d={`M${f1(x0)} ${y}H${f1(x0 + w * u)}`} stroke={BP.amber} strokeWidth={3} />
      {years.map((yr, i) => {
        const px = x0 + (w * i) / (years.length - 1), on = u >= i / (years.length - 1) - 0.001;
        return (
          <g key={yr} transform={`translate(${f1(px)} ${y})`} textAnchor="middle">
            <circle r={on ? 6 : 4} fill={on ? (hot === yr ? BP.red : BP.amber) : BP.night} stroke={on ? BP.night : BP.dim} strokeWidth={2} />
            <text y={-14} fontFamily={COND} fontSize={18} letterSpacing={1} fill={on ? BP.ink : BP.dim}>{yr}</text>
          </g>
        );
      })}
    </g>
  );
};
/** ô dấu mộc đỏ dập xuống (khựng 4 khung khi chạm) */
export const StampHit: React.FC<{f: number; at: number; out?: number; x: number; y: number; text: string; sub?: string; col?: string; rot?: number; s?: number}> = ({f, at, out, x, y, text, sub, col = '#D2463E', rot = -10, s = 1}) => {
  const {o} = io(f, at - 6, out);
  if (o <= 0.01 || f < at - 6) return null;
  mark('slam', f, at, o);
  const t = f - at, fall = t < 0 ? 1 + (-t / 6) * 1.2 : 1, sq = t >= 0 && t < 4 ? 0.9 : 1;
  const w = Math.max(text.length, (sub ?? '').length * 0.7) * 17 + 40;
  return (
    <g opacity={f2(o * clamp((t + 6) / 3))} transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${f2(s * fall)} ${f2(s * fall * sq)})`} textAnchor="middle">
      <rect x={f1(-w / 2)} y={-30} width={f1(w)} height={sub ? 66 : 54} rx={6} fill="none" stroke={col} strokeWidth={4} />
      <rect x={f1(-w / 2 + 6)} y={-24} width={f1(w - 12)} height={sub ? 54 : 42} rx={3} fill="none" stroke={col} strokeWidth={1.4} />
      <text y={11} fontFamily={COND} fontSize={32} letterSpacing={2} fill={col}>{text}</text>
      {sub && <text y={30} fontFamily={SANS} fontSize={11} fontWeight={800} letterSpacing={1.6} fill={col}>{sub}</text>}
    </g>
  );
};
/** bảng tính: hàng lãi cộng dồn theo kỳ, ô cuối nhảy số. bad = cột tài sản đảm bảo chuyển đỏ */
export const Spreadsheet: React.FC<{f: number; at: number; out?: number; x: number; y: number; bad?: number; glitch?: number}> = ({f, at, out, x, y, bad = 0, glitch = 0}) => {
  const {k, o} = io(f, at, out);
  if (o <= 0.01) return null;
  const rows = ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6'], cols = ['PERIOD', 'CASH ADVANCED', 'MARKUP', 'COLLATERAL'];
  const W = [70, 150, 90, 150], cw = W.reduce((a, b) => a + b, 0);
  const n = clamp((f - at - 8) / 10, 0, rows.length);
  return (
    <g opacity={f2(o)} transform={`translate(${f1(x)} ${f1(y + 20 * (1 - k))})`}>
      <rect x={-8} y={-34} width={cw + 16} height={34 + 28 * (rows.length + 1) + 12} fill={BP.panel} stroke={BP.line} />
      <text y={-14} fontFamily={SANS} fontSize={12} fontWeight={800} letterSpacing={1.8} fill={BP.dim}>BUYBACK LEDGER · ILLUSTRATIVE</text>
      {cols.map((c, i) => <text key={c} x={W.slice(0, i).reduce((a, b) => a + b, 0) + 6} y={14} fontFamily={SANS} fontSize={10.5} fontWeight={800} letterSpacing={1} fill={BP.cobalt2}>{c}</text>)}
      <path d={`M0 22H${cw}`} stroke={BP.line} />
      {rows.map((r, i) => {
        if (i >= n) return null;
        const yy = 44 + i * 28, jit = glitch > 0 ? (rnd(i * 7.7 + Math.floor(f / 2)) - 0.5) * 14 * glitch : 0;
        const vals = [r, 'ADVANCE', '+4%–6%', bad > (i + 1) / rows.length ? 'SCRAP?' : 'NICKEL ✓'];
        return (
          <g key={r} transform={`translate(${f1(jit)} 0)`}>
            <rect y={yy - 18} width={cw} height={26} fill={i % 2 ? '#0E1A2E' : '#13213B'} />
            {vals.map((v, j) => <text key={j} x={W.slice(0, j).reduce((a, b) => a + b, 0) + 6} y={yy} fontFamily={TYPE} fontSize={12} fontWeight={700} fill={j === 3 ? (v === 'SCRAP?' ? BP.red : BP.green) : j === 2 ? BP.amber : BP.ink}>{v}</text>)}
          </g>
        );
      })}
    </g>
  );
};
/** vòng mua lại: hai nút (GUPTA NETWORK ↔ TRAFIGURA), container đi một chiều, tiền đi chiều ngược, nhãn +4%–6% */
export const BuybackLoop: React.FC<{f: number; at: number; t1: number; t2: number; out?: number; x?: number; y?: number; ghost?: number}> = ({f, at, t1, t2, out, x = 480, y = 270, ghost = 0}) => {
  const {o} = io(f, at, out);
  if (o <= 0.01) return null;
  const R = 150, A: P2 = [x - 230, y], B: P2 = [x + 230, y];
  const arc = (a: P2, b: P2, up: number) => `M${f1(a[0])} ${f1(a[1])}Q${f1((a[0] + b[0]) / 2)} ${f1(y + up)} ${f1(b[0])} ${f1(b[1])}`;
  mark('chip', f, at, o); mark('chip', f, t1, o); mark('slam', f, t2, o);
  const ka = easeOutExpo(clamp((f - at) / 24)), kb = easeOutExpo(clamp((f - t1) / 24));
  const qb = (u: number, up: number, a: P2, b: P2): P2 => { const m: P2 = [(a[0] + b[0]) / 2, y + up]; return [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * m[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * m[1] + u * u * b[1]]; };
  const node = (p: P2, t: string, s: string, col: string) => (
    <g transform={`translate(${f1(p[0])} ${f1(p[1])})`} textAnchor="middle">
      <rect x={-96} y={-40} width={192} height={80} rx={8} fill={BP.panel} stroke={col} strokeWidth={2} />
      <text y={-6} fontFamily={COND} fontSize={24} letterSpacing={1.4} fill={BP.ink}>{t}</text>
      <text y={16} fontFamily={SANS} fontSize={11} fontWeight={800} letterSpacing={1.4} fill={col}>{s}</text>
    </g>
  );
  return (
    <g opacity={f2(o)}>
      <path d={arc(A, B, -R)} fill="none" stroke={BP.cobalt} strokeWidth={3} strokeDasharray={`${f1(560 * ka)} 600`} />
      <path d={arc(B, A, R)} fill="none" stroke={BP.amber} strokeWidth={3} strokeDasharray={`${f1(560 * kb)} 600`} />
      {ka > 0.95 && [0, 1, 2].map((i) => { const u = ((f - at) * 0.008 + i / 3) % 1; const p = qb(u, -R, A, B); return <BoxToken key={i} p={p} s={1.5} bad={ghost > 0.5} />; })}
      {kb > 0.95 && [0, 1, 2].map((i) => { const u = ((f - t1) * 0.008 + i / 3) % 1; const p = qb(u, R, B, A); return <g key={i} transform={`translate(${f1(p[0])} ${f1(p[1])})`}><circle r={11} fill={BP.night} stroke={BP.amber} strokeWidth={2} /><text y={5} textAnchor="middle" fontFamily={COND} fontSize={15} fill={BP.amber}>$</text></g>; })}
      {node(A, 'GUPTA NETWORK', 'SELLS "NICKEL"', BP.cobalt2)}
      {node(B, 'TRAFIGURA', 'PAYS CASH NOW', BP.amber)}
      <text x={x} y={y - R - 14} textAnchor="middle" fontFamily={SANS} fontSize={13} fontWeight={800} letterSpacing={1.6} fill={BP.cobalt2} opacity={f2(ka)}>CARGO SOLD</text>
      <text x={x} y={y + R + 26} textAnchor="middle" fontFamily={SANS} fontSize={13} fontWeight={800} letterSpacing={1.6} fill={BP.amber} opacity={f2(kb)}>BOUGHT BACK MONTHS LATER</text>
      {f >= t2 && (
        <g transform={`translate(${x} ${y}) scale(${f2(springOut(clamp((f - t2) / 14)))})`} textAnchor="middle">
          <rect x={-104} y={-30} width={208} height={60} rx={6} fill={BP.night} stroke={BP.amber} strokeWidth={2.4} />
          <text y={12} fontFamily={COND} fontSize={34} letterSpacing={1.4} fill={BP.amber}>+4%–6%</text>
          <text y={-16} fontFamily={SANS} fontSize={9.5} fontWeight={800} letterSpacing={2} fill={BP.dim}>MARKUP</text>
        </g>
      )}
    </g>
  );
};
/** đường giá dao động mạnh (minh hoạ, không phải số liệu thật) */
export const Swing: React.FC<{f: number; at: number; out?: number; x: number; y: number; w: number; h: number}> = ({f, at, out, x, y, w, h}) => {
  const {o} = io(f, at, out);
  if (o <= 0.01) return null;
  const n = 90, u = easeOutExpo(clamp((f - at) / 50));
  const pts: P2[] = Array.from({length: n}, (_, i) => {
    const t = i / (n - 1), amp = 0.12 + 0.88 * Math.pow(t, 2.2);
    return [x + t * w, y + h / 2 - (Math.sin(t * 19 + 0.5) * 0.5 + Math.sin(t * 47) * 0.3 + (rnd(i * 3.3) - 0.5) * 0.4) * amp * h * 0.48];
  });
  const m = Math.max(2, Math.round(n * u));
  return (
    <g opacity={f2(o)}>
      <rect x={x - 12} y={y - 30} width={w + 24} height={h + 52} fill={BP.panel} fillOpacity={0.9} stroke={BP.line} />
      <text x={x} y={y - 12} fontFamily={SANS} fontSize={11.5} fontWeight={800} letterSpacing={1.8} fill={BP.dim}>NICKEL PRICE · LATE 2022 · SCHEMATIC</text>
      <path d={`M${x} ${y + h / 2}H${x + w}`} stroke={BP.line} strokeDasharray="4 4" />
      <path d={`M${pts.slice(0, m).map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}`} fill="none" stroke={BP.red} strokeWidth={2.4} strokeLinejoin="round" />
    </g>
  );
};
export {ez};
