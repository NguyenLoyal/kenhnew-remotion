/** TẬP #2 · NỘI DUNG DÁN LÊN MẶT PHẲNG 3D: màn hình giao dịch (blotter, bảng tính) và tờ vận đơn trên bàn.
 *  Dùng planeMx nên chữ bám đúng phối cảnh; lớp dán bị vật phía trước che nhờ clip của Ray (over theo id mặt phẳng). */
import React from 'react';
import {SANS, TYPE} from '../core/CoreKit';
import {add3, clamp, f1, f2, mul3, planeMx, rnd, type HCam, type V3} from '../core/CoreEng';
import {BP} from './Ep02Assets';
import {BOL, monQuad} from './Ep02Rooms';

/** dán nội dung khổ 580×340 lên màn hình i của bàn giao dịch */
export const OnMon: React.FC<{c: HCam; i: number; children: React.ReactNode}> = ({c, i, children}) => {
  const [O, U, V] = monQuad(i);
  return <g transform={planeMx(c, add3(O, V), mul3(U, 1 / 580), mul3(V, -1 / 340))}>{children}</g>;
};
/** dán nội dung khổ 300×380 lên tờ vận đơn nằm trên bàn */
export const OnPaper: React.FC<{c: HCam; children: React.ReactNode}> = ({c, children}) => (
  <g transform={planeMx(c, BOL.O, mul3(BOL.U, 1 / 300), mul3(BOL.V, 1 / 380))}>{children}</g>
);
const ROWS: [string, string, string][] = [
  ['NI CATH 99.8%', 'B/L RECEIVED', 'CONFIRMED'], ['NI CATH 99.8%', 'IN TRANSIT', 'CONFIRMED'], ['CU CATH A', 'B/L RECEIVED', 'SETTLED'],
  ['AL P1020', 'AT PORT', 'SETTLED'], ['NI CATH 99.8%', 'BUYBACK DUE', 'OPEN'], ['ZN SHG', 'IN TRANSIT', 'CONFIRMED'], ['NI CATH 99.8%', 'B/L RECEIVED', 'OPEN'],
];
/** sổ lệnh giao dịch kim loại: dòng chạy, dòng niken nháy hổ phách */
export const Blotter: React.FC<{f: number; hot?: number}> = ({f, hot = 0}) => {
  const sc = Math.floor(f / 40) % ROWS.length;
  return (
    <g>
      <rect width={580} height={340} fill="#0A1322" />
      <rect width={580} height={30} fill="#12223D" />
      <text x={14} y={20} fontFamily={SANS} fontSize={14} fontWeight={800} letterSpacing={1.6} fill={BP.ink}>METALS BLOTTER · GENEVA</text>
      <text x={566} y={20} textAnchor="end" fontFamily={TYPE} fontSize={12} fill={BP.green}>● LIVE</text>
      {['PRODUCT', 'DOCUMENT', 'STATUS'].map((h, i) => <text key={h} x={14 + i * 200} y={54} fontFamily={SANS} fontSize={11.5} fontWeight={800} letterSpacing={1.2} fill={BP.cobalt2}>{h}</text>)}
      {Array.from({length: 8}, (_, j) => {
        const r = ROWS[(j + sc) % ROWS.length], y = 82 + j * 31, ni = r[0].startsWith('NI');
        return (
          <g key={j}>
            <rect y={y - 20} width={580} height={28} fill={ni && hot > 0.5 ? '#3A2A0C' : j % 2 ? '#0D182B' : '#0A1322'} />
            <text x={14} y={y} fontFamily={TYPE} fontSize={14} fontWeight={700} fill={ni ? BP.amber : BP.ink}>{r[0]}</text>
            <text x={214} y={y} fontFamily={TYPE} fontSize={14} fill={BP.dim}>{r[1]}</text>
            <text x={414} y={y} fontFamily={TYPE} fontSize={14} fontWeight={700} fill={r[2] === 'OPEN' ? BP.amber : BP.green}>{r[2]}</text>
          </g>
        );
      })}
    </g>
  );
};
/** bảng lãi theo kỳ trên màn hình: cột tài sản đảm bảo "NICKEL" */
export const LedgerScreen: React.FC<{f: number; at: number}> = ({f, at}) => {
  const n = clamp((f - at) / 14, 0, 7);
  return (
    <g>
      <rect width={580} height={340} fill="#0A1322" />
      <rect width={580} height={30} fill="#12223D" />
      <text x={14} y={20} fontFamily={SANS} fontSize={14} fontWeight={800} letterSpacing={1.6} fill={BP.ink}>BUYBACK BOOK · ILLUSTRATIVE</text>
      {['CYCLE', 'CASH OUT', 'BUYBACK', 'COLLATERAL'].map((h, i) => <text key={h} x={14 + i * 142} y={54} fontFamily={SANS} fontSize={11.5} fontWeight={800} letterSpacing={1.2} fill={BP.cobalt2}>{h}</text>)}
      {Array.from({length: Math.floor(n)}, (_, j) => (
        <g key={j}>
          <rect y={64 + j * 36} width={580} height={32} fill={j % 2 ? '#0D182B' : '#0A1322'} />
          <text x={14} y={86 + j * 36} fontFamily={TYPE} fontSize={15} fill={BP.ink}>#{String(j + 1).padStart(2, '0')}</text>
          <text x={156} y={86 + j * 36} fontFamily={TYPE} fontSize={15} fill={BP.ink}>ADVANCE</text>
          <text x={298} y={86 + j * 36} fontFamily={TYPE} fontSize={15} fill={BP.amber}>+4%–6%</text>
          <text x={440} y={86 + j * 36} fontFamily={TYPE} fontSize={15} fontWeight={700} fill={BP.green}>NICKEL ✓</text>
        </g>
      ))}
    </g>
  );
};
/** tờ vận đơn nằm trên bàn: dòng hàng hoá có thể bị "sửa nhãn" (relabel 0..1: gạch dòng hàng thật, đóng dấu PURE NICKEL) */
export const PaperBL: React.FC<{f: number; hot?: number; relabel?: number; stamp?: number}> = ({f, hot = 0, relabel = 0, stamp = 0}) => {
  const W = 300, H = 380;
  const row = (y: number, l: string, v: string, hi = false) => (
    <g key={l}>
      <rect x={16} y={y} width={W - 32} height={36} fill={hi ? '#FFF1CF' : '#F3EEE2'} stroke="#ADA592" strokeWidth={0.8} />
      <text x={22} y={y + 12} fontFamily={SANS} fontSize={8} fontWeight={700} letterSpacing={0.8} fill="#6B6458">{l}</text>
      <text x={22} y={y + 28} fontFamily={TYPE} fontSize={12} fontWeight={700} fill="#1E2330">{v}</text>
    </g>
  );
  const cross = clamp(relabel * 2), neu = clamp(relabel * 2 - 1);
  return (
    <g>
      <rect width={W} height={H} fill="#ECE6D8" />
      <text x={16} y={30} fontFamily={SANS} fontSize={21} fontWeight={900} letterSpacing={1.4} fill="#1E2330">BILL OF LADING</text>
      <path d={`M16 40H${W - 16}`} stroke="#1E2330" strokeWidth={1.4} />
      {row(52, 'PORT OF DISCHARGE', 'ROTTERDAM, NL')}
      {row(94, 'DESCRIPTION OF GOODS', relabel > 0 ? 'LOWER-GRADE METAL' : 'NICKEL CATHODES', hot > 0.5)}
      {row(136, 'PURITY', '99.8% PURE NICKEL', hot > 0.5)}
      {row(178, 'WEIGHT', 'AS DECLARED', hot > 0.5)}
      {cross > 0 && <path d={`M22 ${123}H${f1(22 + 200 * cross)}`} stroke="#C2342C" strokeWidth={2.6} />}
      {neu > 0 && <text x={170} y={120} fontFamily={SANS} fontSize={13} fontWeight={900} fill="#C2342C" opacity={f2(neu)} transform="rotate(-6 170 120)">PURE NICKEL</text>}
      {hot > 0.01 && <rect x={12} y={90} width={W - 24} height={128} fill="none" stroke={BP.amber} strokeWidth={f2(3 * hot)} strokeDasharray="7 5" strokeDashoffset={f1(-f * 0.8)} />}
      <path d={`M26 ${H - 60}C44 ${H - 80} 58 ${H - 44} 76 ${H - 66}S112 ${H - 54} 128 ${H - 68}`} fill="none" stroke="#24305A" strokeWidth={1.8} />
      <text x={16} y={H - 30} fontFamily={SANS} fontSize={8} fontWeight={700} fill="#6B6458">SIGNED FOR THE CARRIER</text>
      {stamp > 0.01 && (
        <g transform={`translate(${W - 78} ${H - 76}) rotate(-12) scale(${f2(1 + 0.5 * (1 - stamp))})`} opacity={f2(stamp * 0.9)} fill="none" stroke="#C2342C">
          <circle r={40} strokeWidth={3.4} /><circle r={31} strokeWidth={1.4} />
          <text y={-4} textAnchor="middle" fontFamily={SANS} fontSize={10} fontWeight={900} fill="#C2342C" stroke="none">APPROVED</text>
          <text y={11} textAnchor="middle" fontFamily={SANS} fontSize={9} fontWeight={800} fill="#C2342C" stroke="none">CREDIT</text>
        </g>
      )}
      {Array.from({length: 18}, (_, i) => <rect key={i} x={170 + i * 6} y={H - 26} width={i % 3 ? 1.6 : 3.2} height={12} fill="#6B6458" opacity={0.5 + 0.4 * rnd(i)} />)}
    </g>
  );
};
export type {V3};
