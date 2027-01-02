/** TẬP #6 · MÀN HÌNH LỆNH CHUYỂN TIỀN (dựng lại để minh hoạ, khổ 600×340): ba ô tài khoản trung gian PRINCIPAL / FRONT / FUND.
 *  Bố cục là bản DỰNG LẠI, không chụp giao diện thật. Mọi giá trị là nhãn PLACEHOLDER cho tới khi đối chiếu được hồ sơ gốc. */
import React from 'react';
import {clamp, f2} from '../core/CoreEng';
import {easeOutExpo} from '../rules/motionTokens';
import {Btn, C6, Check, Cursor, DATA, DISP, Field, LegacyWin, ph} from './Ep06Kit';

/** toạ độ (trên khổ 600×340) của ba ô và nút gửi: cảnh nào cũng dùng chung để con trỏ và nhãn trỏ đúng chỗ */
export const BOX: [number, number][] = [[26, 172], [26, 206], [26, 240]];
export const BTN = {x: 420, y: 296, w: 162};
export const BOX_NAMES = ['PRINCIPAL', 'FRONT', 'FUND'] as const;
export type PayState = 'draft' | 'submitted' | 'review' | 'approved' | 'queue';
const STATE: Record<PayState, [string, string]> = {draft: ['DRAFT', C6.dim], submitted: ['SUBMITTED', C6.amber], review: ['PENDING APPROVAL', C6.amber], approved: ['APPROVED', C6.approve], queue: ['QUEUE EMPTY', C6.dim]};
/** f = khung hiện tại; tick = khung tích ô đầu; flag = khung bắt đầu tô cam hai ô trống; press = độ lún nút; cur = con trỏ */
export const PaymentScreen: React.FC<{f: number; tick: number; flag?: number; state: PayState; btn?: 'SUBMIT' | 'APPROVE'; press?: number; cur?: [number, number, number] | null; role?: string}> = ({f, tick, flag = 1e9, state, btn = 'SUBMIT', press = 0, cur, role}) => {
  if (state === 'queue') return <LegacyWin t="FLEXCUBE — WIRE PAYMENT" st="QUEUE EMPTY"><text x={300} y={190} textAnchor="middle" fontFamily={DATA} fontSize={13} fill={C6.dim}>NO ITEMS AWAITING ACTION</text><text x={300} y={212} textAnchor="middle" fontFamily={DATA} fontSize={10.5} fill={C6.steel}>{role ?? ''}</text></LegacyWin>;
  const [st, stc] = STATE[state], on = clamp((f - tick) / 6), fl = easeOutExpo(clamp((f - flag) / 14)), blink = fl > 0 ? 0.65 + 0.35 * Math.sin((f - flag) * 0.32) : 0;
  return (
    <LegacyWin t="FLEXCUBE — WIRE PAYMENT" st={st} stc={stc}>
      <Field x={18} y={66} l="CONTRACT REF" v={ph('REF')} w={340} />
      <Field x={18} y={90} l="VALUE DATE" v={ph('DATE')} w={340} />
      <Field x={18} y={114} l="AMOUNT" v={ph('AMOUNT')} w={340} />
      <g transform="translate(384 66)">{['TYPE', 'BOOK', 'STEP'].map((l, i) => <g key={l} transform={`translate(0 ${i * 24})`}><text y={12} fontFamily={DATA} fontSize={10.5} fill={C6.dim}>{l}</text><text x={56} y={12} fontFamily={DATA} fontSize={10.5} fill={C6.ink}>{[ph('TYPE'), ph('BOOK'), role ?? 'MAKER'][i]}</text></g>)}</g>
      <path d="M18 144.5H582" stroke="#22324D" /><text x={18} y={160} fontFamily={DISP} fontSize={14} fontWeight={700} letterSpacing={1.6} fill={C6.cool}>SETTLEMENT ACCOUNTS</text>
      {BOX.map(([x, y], i) => <Check key={i} x={x} y={y} l={BOX_NAMES[i]} on={i === 0 ? on : 0} flag={i > 0 ? fl * blink : 0} sub={`INTERNAL ACCOUNT ${ph('NO.')}`} />)}
      {fl > 0.01 && [1, 2].map((i) => <text key={i} x={232} y={BOX[i][1] + 13} fontFamily={DISP} fontSize={15} fontWeight={700} letterSpacing={1.4} fill={C6.box} opacity={f2(fl)}>NOT TICKED</text>)}
      <Btn x={BTN.x} y={BTN.y} w={BTN.w} t={btn} col={btn === 'APPROVE' ? (state === 'approved' ? C6.approveD : C6.approve) : '#3A4A66'} down={press} />
      <text x={18} y={316} fontFamily={DATA} fontSize={9.5} fill={C6.steel}>{`USER ${ph('ID')}   ·   EDITORIAL RECREATION`}</text>
      {cur && <Cursor x={cur[0]} y={cur[1]} down={cur[2]} />}
    </LegacyWin>
  );
};
/** nội suy con trỏ qua các khoá [khung, x, y]: đi êm kiểu tay người (tăng tốc rồi hãm), dừng hẳn ở mỗi khoá */
export const cursorAt = (f: number, K: [number, number, number][]): [number, number] => {
  let i = 0; while (i + 1 < K.length && f >= K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1] ?? a, t = b === a ? 0 : clamp((f - a[0]) / Math.max(1, b[0] - a[0])), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const w = 6 * Math.sin(t * Math.PI) * (i % 2 ? 1 : -1);
  return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e + w];
};
