/** TẬP #4 · GIAO DIỆN TRÊN MÀN HÌNH DALLAS: bộ gỡ rối lịch tổ bay (minh hoạ). Khổ 600×340 mỗi màn, tường 960×324.
 *  Mọi dòng dữ liệu là ví dụ trong lời đọc hoặc nhãn trung tính, không bịa số hiệu chuyến bay, không bịa tên người. */
import React from 'react';
import geo from './usgeo.json';
import {clamp, ez, f1, f2, lerp, rnd} from '../core/CoreEng';
import {easeOutExpo} from '../rules/motionTokens';
import {C4, DATA, DISP, HM} from './Ep04Assets';
import {CITY, NAME, ROUTES, SWA, type CityId} from './Ep04Map';

const Win: React.FC<{w?: number; h?: number; t: string; st?: string; stc?: string; children?: React.ReactNode; under?: React.ReactNode}> = ({w = 600, h = 340, t, st, stc = C4.green, children, under}) => (
  <g><rect width={w} height={h} fill="#0A1220" />{under}<rect width={w} height={30} fill="#16243C" /><text x={14} y={21} fontFamily={DISP} fontSize={17} fontWeight={700} letterSpacing={1.8} fill={C4.ink}>{t}</text>{st && <g><circle cx={w - 16 - st.length * 8.4 - 12} cy={15} r={4} fill={stc} /><text x={w - 14} y={21} textAnchor="end" fontFamily={DISP} fontSize={15} fontWeight={600} letterSpacing={1.2} fill={stc}>{st}</text></g>}{children}</g>
);
/** bản đồ phẳng trong cửa sổ: tỉ lệ s, gốc (x, y) */
const path = (L: number[][], z: boolean) => L.map((p) => { let s = ''; for (let i = 0; i < p.length; i += 2) s += `${i ? 'L' : 'M'}${p[i]} ${p[i + 1]}`; return s + (z ? 'Z' : ''); }).join('');
const PL = path(geo.land, true), PS = path(geo.states, false);
export const FlatMap: React.FC<{x: number; y: number; s: number; children?: React.ReactNode; k?: number}> = ({x, y, s, children, k = 1}) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d={PL} fill="#14223A" stroke="#6F8BB2" strokeWidth={f1(1.2 / s)} strokeOpacity={f2(k)} /><path d={PS} fill="none" stroke="#6F8BB2" strokeWidth={f1(0.6 / s)} strokeOpacity={f2(0.35 * k)} />{children}</g>;
const X = (i: CityId) => CITY[i][0], Y = (i: CityId) => CITY[i][1];
const bow = (a: CityId, b: CityId, h = 0.18) => { const L = Math.hypot(X(b) - X(a), Y(b) - Y(a)); return `M${X(a)} ${Y(a)}Q${f1((X(a) + X(b)) / 2)} ${f1((Y(a) + Y(b)) / 2 - L * h * 2)} ${X(b)} ${Y(b)}`; };
/** tổng quan mạng trên tường: đường bay sáng đều, dòng cam = chặng thiếu người */
export const NetWall: React.FC<{f: number; bad?: number; off?: number; t?: string}> = ({f, bad = 0, off = 0, t = 'NETWORK'}) => (
  <g><rect width={960} height={324} fill="#0B1424" />
    <FlatMap x={226} y={2} s={0.525} k={1 - off}>{ROUTES.map(([a, b], i) => { const hot = rnd(i * 3.3) < bad, on = rnd(i * 5.1) > off * 1.02; return <path key={i} d={bow(a, b, 0.1)} fill="none" stroke={hot ? C4.box : '#8FB0DC'} strokeWidth={hot ? 3 : 1.8} strokeOpacity={on ? (hot ? 0.9 : 0.45) : 0.05} />; })}{SWA.map((i, n) => <circle key={i} cx={X(i)} cy={Y(i)} r={4} fill={rnd(n * 7.7) < bad ? C4.box : '#DCE9FF'} opacity={f2(1 - 0.92 * off)} />)}{ROUTES.map(([a, b], i) => { if (i % 3 || off > 0.5) return null; const u = (f * 0.005 + rnd(i)) % 1; return <circle key={i} cx={f1(lerp(X(a), X(b), u))} cy={f1(lerp(Y(a), Y(b), u) - 4 * u * (1 - u) * Math.hypot(X(b) - X(a), Y(b) - Y(a)) * 0.1)} r={3.4} fill="#FFFFFF" />; })}</FlatMap>
    <text x={20} y={34} fontFamily={DISP} fontSize={26} fontWeight={700} letterSpacing={3} fill={C4.ink}>{t}</text>
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <g key={i} transform={`translate(20 ${66 + i * 34})`}><rect width={150} height={22} fill="#14223A" /><rect width={f1(150 * (0.35 + 0.6 * rnd(i * 2.2) - 0.3 * off))} height={22} fill={rnd(i * 9.1) < bad * 1.4 ? C4.box : '#2F4D78'} /></g>)}
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <g key={i} transform={`translate(790 ${66 + i * 34})`}><rect width={150} height={22} fill="#14223A" /><rect width={f1(150 * (0.3 + 0.6 * rnd(i * 4.7) - 0.3 * off))} height={22} fill={rnd(i * 6.1) < bad * 1.4 ? C4.box : '#2F4D78'} /></g>)}
  </g>
);
/** 1 · SkySolver làm đúng việc của nó: chặng hủy → quét người ở gần, đủ giờ bay → lấp chỗ. t = 0..1 từng bước */
export const Solve: React.FC<{f: number; cancel: number; near: number; legal: number; cover: number}> = ({f, cancel, near, legal, cover}) => {
  const k = (a: number, n = 12) => easeOutExpo(clamp((f - a) / n)), C: [number, number, boolean][] = [[86, 40, true], [-70, 76, false], [40, -72, true], [-96, -34, false], [118, -18, false], [-18, 104, true]], pick = 2;
  return (
    <Win t="SKYSOLVER" st={f > cover ? 'COVERED' : f > cancel ? 'OPEN LEG' : 'ON PLAN'} stc={f > cover ? C4.green : f > cancel ? C4.box : C4.green}>
      <g transform="translate(400 186)">{[34, 72, 112].map((r) => <circle key={r} r={r} fill="none" stroke="#27405F" strokeWidth={1} />)}
        {f > near && <circle r={f1(112 * ((f * 0.02) % 1))} fill="none" stroke="#8FB0DC" strokeWidth={1.4} opacity={f2(1 - ((f * 0.02) % 1))} />}
        <rect x={-9} y={-9} width={18} height={18} fill={f > cover ? C4.green : f > cancel ? C4.box : '#DCE9FF'} transform="rotate(45)" />
        {C.map(([x, y, ok], i) => { const o = k(near + i * 5), no = f > legal && !ok; return <g key={i} opacity={f2(o * (no ? 0.3 : 1))}><path d={`M0 0L${x} ${y}`} stroke={i === pick && f > cover ? C4.green : '#4A6A98'} strokeWidth={i === pick && f > cover ? 3 : 1} strokeDasharray={i === pick && f > cover ? undefined : '4 4'} /><circle cx={x} cy={y} r={9} fill={no ? '#33415A' : i === pick && f > cover ? C4.green : '#DCE9FF'} />{f > legal && <text x={x + 14} y={y + 5} fontFamily={DISP} fontSize={14} fontWeight={600} fill={no ? '#6B7A92' : C4.green}>{no ? 'NOT LEGAL' : 'LEGAL'}</text>}</g>; })}</g>
      {[['LEG', f > cancel ? 'FLIGHT CANCELED' : 'CREW ASSIGNED', cancel, f > cancel ? C4.box : C4.ink], ['WHO IS NEARBY', '6 CREWS', near, C4.ink], ['WHO IS LEGAL', '3 CREWS', legal, C4.ink], ['NEXT LEG', 'COVERED', cover, C4.green]].map(([a, b, t, col], i) => { const o = i ? k(t as number) : 1; return <g key={i} transform={`translate(18 ${52 + i * 68})`} opacity={f2(o)}><rect width={206} height={56} fill="#111D32" /><rect width={3} height={56} fill={col as string} /><text x={14} y={20} fontFamily={DISP} fontSize={13.5} fontWeight={600} letterSpacing={1.6} fill={C4.dim}>{a as string}</text><text x={14} y={44} fontFamily={DISP} fontSize={22} fontWeight={700} letterSpacing={0.6} fill={col as string}>{b as string}</text></g>; })}
    </Win>
  );
};
/** 2 · góc nhìn của máy tính về một cơ trưởng: rời Denver lúc trưa, hai giờ có mặt ở Phoenix, ba giờ có chuyến kế */
export const Believes: React.FC<{f: number; leave: number; arrive: number; next: number}> = ({f, leave, arrive, next}) => {
  const u = ez((f - leave) / Math.max(1, arrive - leave)), L = Math.hypot(X('PHX') - X('DEN'), Y('PHX') - Y('DEN')), px = lerp(X('DEN'), X('PHX'), u), py = lerp(Y('DEN'), Y('PHX'), u) - 4 * u * (1 - u) * L * 0.18, m = 720 + 120 * u, hh = Math.floor(m / 60), mm = Math.floor(m % 60), o = easeOutExpo(clamp((f - next) / 14));
  return (
    <Win t="WHERE THE SYSTEM HAS YOU" st="NO CHANGE LOGGED" stc={C4.amber} under={<FlatMap x={-176} y={-262} s={1.32}><path d={bow('DEN', 'PHX')} fill="none" stroke="#5F7FAE" strokeWidth={1.8} strokeDasharray="6 5" /><path d={bow('DEN', 'PHX')} fill="none" stroke={C4.green} strokeWidth={3.4} strokeDasharray={`${f1(L * 1.12 * u)} 999`} />{(['DEN', 'PHX'] as CityId[]).map((i) => <g key={i}><circle cx={X(i)} cy={Y(i)} r={4.6} fill="#DCE9FF" /><text x={X(i) + (i === 'DEN' ? 10 : 12)} y={Y(i) + (i === 'DEN' ? -8 : 18)} textAnchor="start" fontFamily={DISP} fontSize={16} fontWeight={700} letterSpacing={1} fill={C4.ink}>{NAME[i]}</text></g>)}<circle cx={f1(px)} cy={f1(py)} r={9} fill={C4.green} /><circle cx={f1(px)} cy={f1(py)} r={f1(12 + 8 * ((f * 0.03) % 1))} fill="none" stroke={C4.green} strokeWidth={2} opacity={f2(1 - ((f * 0.03) % 1))} /></FlatMap>}>
      <g transform="translate(430 52)"><rect width={152} height={64} fill="#111D32" /><text x={12} y={20} fontFamily={DISP} fontSize={13} fontWeight={600} letterSpacing={1.6} fill={C4.dim}>SYSTEM TIME</text><text x={12} y={51} fontFamily={DATA} fontSize={27} fontWeight={700} fill={C4.green}><HM t={`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`} /></text></g>
      <g transform={`translate(${f1(350 + 30 * (1 - o))} 236)`} opacity={f2(o)}><rect width={232} height={84} fill="#111D32" /><rect width={3} height={84} fill={C4.green} /><text x={14} y={22} fontFamily={DISP} fontSize={13.5} fontWeight={600} letterSpacing={1.6} fill={C4.dim}>NEXT, OUT OF PHOENIX</text><text x={14} y={50} fontFamily={DATA} fontSize={23} fontWeight={700} fill={C4.ink}><HM t="15:00" /></text><text x={102} y={49} fontFamily={DISP} fontSize={20} fontWeight={700} fill={C4.green}>YOUR NAME</text><text x={14} y={71} fontFamily={DISP} fontSize={13.5} fontWeight={500} letterSpacing={0.8} fill={C4.dim}>CAPTAIN · ASSIGNED</text></g>
    </Win>
  );
};
/** 3 · lịch bay rối: các dải lịch thẳng hàng xoắn vào nhau. k = 0 gọn .. 1 rối */
export const Tangle: React.FC<{f: number; k: number}> = ({f, k}) => (
  <Win t="SKYSOLVER" st="RUNNING">
    {Array.from({length: 17}, (_, i) => { const y0 = 50 + i * 16.4, y1 = 50 + ((i * 7 + 3) % 17) * 16.4, w = 26 * k * Math.sin(f * 0.03 + i), a = lerp(y0, y1, k), mid = lerp(y0, 50 + rnd(i * 3.7) * 262, k), m2 = lerp(y0, 50 + rnd(i * 8.1) * 262, k), hot = rnd(i * 5.9) < k * 0.9; return <g key={i}><path d={`M18 ${f1(y0)}C160 ${f1(y0)} 170 ${f1(mid + w)} 290 ${f1(mid)}S430 ${f1(m2 - w)} 470 ${f1((m2 + a) / 2)}S560 ${f1(a)} 582 ${f1(a)}`} fill="none" stroke={hot ? C4.box : '#7FA2D2'} strokeWidth={hot ? 2.6 : 2} strokeOpacity={0.85} />{[0, 1, 2].map((j) => <rect key={j} x={f1(60 + j * 180 + 40 * rnd(i + j * 9))} y={f1(lerp(y0, [mid, m2, a][j], k) - 4)} width={30} height={8} fill={hot ? C4.box : '#DCE9FF'} opacity={0.9} />)}</g>; })}
  </Win>
);
/** 4 · danh sách tổ bay chưa rõ vị trí */
export const Unknown: React.FC<{f: number; n?: number; done?: number}> = ({f, n = 9, done = 0}) => (
  <Win t="CREW LOCATION" st="CALLING" stc={C4.amber}>
    {['CREW', 'SYSTEM', 'ACTUAL'].map((t, i) => <text key={t} x={18 + [0, 200, 400][i]} y={52} fontFamily={DISP} fontSize={13.5} fontWeight={600} letterSpacing={1.6} fill={C4.dim}>{t}</text>)}
    {Array.from({length: n}, (_, i) => { const q = (i + Math.floor(f / 50)) * 3.7, A = BASEN[Math.floor(rnd(q) * BASEN.length)], B = BASEN[Math.floor(rnd(q + 5) * BASEN.length)], ok = i < done; return <g key={i} transform={`translate(0 ${62 + i * 30})`}><rect x={10} width={580} height={27} fill={i % 2 ? '#0F1A2D' : '#0C1525'} /><rect x={18} y={9} width={f1(90 + 40 * rnd(q + 1))} height={9} fill="#5E708E" opacity={0.7} /><text x={218} y={20} fontFamily={DISP} fontSize={17} fontWeight={600} letterSpacing={0.6} fill={C4.ink}>{A}</text><text x={418} y={20} fontFamily={DISP} fontSize={17} fontWeight={700} letterSpacing={0.6} fill={ok ? C4.green : C4.box}>{ok ? B : Math.floor(f / 8 + i) % 3 ? '?' : ''}</text></g>; })}
  </Win>
);
const BASEN = ['DENVER', 'DALLAS', 'PHOENIX', 'OAKLAND', 'BALTIMORE', 'ATLANTA', 'HOUSTON', 'ORLANDO', 'LAS VEGAS'];
export {Win};
