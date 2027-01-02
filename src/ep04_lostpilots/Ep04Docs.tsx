/** TẬP #4 · CẢNH HỒ SƠ GIẤY TOÀN KHUNG (đổi tông khỏi nền xanh tối): thẻ điều trần Thượng viện, băng podcast, tờ lịch, ngăn hồ sơ cảnh báo, bảng kê tổn thất, lệnh phạt của Bộ Giao thông.
 *  Số liệu: 10-K/8-K của Southwest (26/1/2023: ~800 triệu trước thuế quý 4/2022; 27/4/2023: ~380 triệu quý 1/2023); DOT Order 2025-12-4 (sửa Order 2023-12-11, hồ sơ DOT-OST-2023-0001).
 *  Đây là bản DỰNG LẠI để minh hoạ, có ghi nhãn trên hình, không dùng con dấu hay quốc huy của cơ quan nào. */
import React from 'react';
import {clamp, ez, f1, f2, lerp} from '../core/CoreEng';
import {easeOutExpo} from '../rules/motionTokens';
import {DATA, DISP, SERIF} from './Ep04Assets';
import {at, to, wf} from './Ep04Data';
import {mark, vis} from './Ep04Hud';
import {Desk, Marker, Meter, P4, Page, Stamp, T, Tagged, WaveClip, WaveRoll, cam2, lvl, thud, type K2} from './Ep04Paper';
import type {Shot} from './Ep04Timeline';

const rule = (x0: number, x1: number, y: number, w = 1, c = P4.line) => <path d={`M${x0} ${y}H${x1}`} stroke={c} strokeWidth={w} />;

/* ═════════════ THẺ ĐIỀU TRẦN ═════════════ */
type Line = {t: string; at: number; /** khung bắt đầu quẹt dạ quang */ hl?: number; no?: boolean};
/** thẻ lời khai: bảng tên bên trái, lời khai (diễn giải, không đặt trong ngoặc kép) bên phải, băng ghi âm chạy dưới đáy theo giọng thật */
export const Hearing: React.FC<{f: number; end: number; t0: number; who: string; role: string; file: string; lines: Line[]; cut?: number; foot?: string; size?: number}> = ({f, end, t0, who, role, file, lines, cut, foot = 'SENATE TESTIMONY, FEB 9, 2023', size = 50}) => {
  const k = easeOutExpo(clamp((f - t0) / 16)), K: K2[] = [{at: t0, v: [480, 282, 1.0], to: [492, 276, 1.05]}, ...(cut ? [{at: cut, v: [600, 252, 1.3], to: [618, 262, 1.36]} as K2] : [])]; mark('paper', f, t0);
  return (
    <Desk f={f}>
      <g transform={cam2(f, end, K)}>
        <g transform={`translate(${f1(96 + 60 * (1 - k))} ${f1(56 + 24 * (1 - k))}) rotate(${f2(-0.6 + 1.6 * (1 - k))})`}>
          <g transform="translate(14 12) rotate(1.5)"><Page w={768} h={430} tint="#EFE5CF" /></g>
          <Page w={768} h={430} clip={596}>
            <rect width={212} height={430} fill={P4.blue} /><rect x={212} width={4} height={430} fill={P4.hl} />
            <T x={24} y={44} s={13} t={file} ls={2.2} c="#AFC2DB" />{who.split('|').map((q, i) => <T key={q} x={24} y={88 + i * 36} s={34} t={q} w={700} c="#F4EEDF" ls={0.3} />)}
            <T x={24} y={88 + who.split('|').length * 36 - 8} s={15} t={role} ls={1} c="#AFC2DB" />
            <Meter f={f} x={24} y={286} h={112} /><T x={48} y={398} s={11.5} t="NARRATION LEVEL" ls={1.1} c="#8FA6C4" />
            <T x={246} y={42} s={15} t={foot} ls={1.5} w={700} c={P4.ink} /><T x={740} y={42} s={12} t="PARAPHRASED" ls={1.4} a="end" c={P4.soft} />{rule(246, 740, 54, 2, P4.ink)}
            {lines.map((q, i) => { const v = vis(f, q.at), y = 122 + i * size * 1.3; return <g key={i}>{q.hl !== undefined && <Marker f={f} at={q.hl} x={244} y={y - size * 0.82} w={Math.min(510, q.t.length * size * 0.495 + (q.no ? size : 0))} h={size * 1.06} o={0.44} sd={i + 2} />}<g opacity={f2(v)} transform={`translate(${f1(18 * (1 - v))} 0)`}>{q.no && <path d={`M${248} ${f1(y - size * 0.56)}l${f1(size * 0.44)} ${f1(size * 0.44)}m0 ${f1(-size * 0.44)}l${f1(-size * 0.44)} ${f1(size * 0.44)}`} stroke={P4.stamp} strokeWidth={size * 0.1} strokeLinecap="round" />}<T x={246 + (q.no ? size * 0.84 : 0)} y={y} s={size} t={q.t} ff={SERIF} w={600} ls={-0.4} /></g></g>; })}
            {rule(246, 740, 322)}<WaveRoll f={f} x={246} y={366} w={494} h={62} back={96} fwd={48} st={1} sw={2.1} />
          </Page>
        </g>
      </g>
      <Tagged t="ILLUSTRATION" />
    </Desk>
  );
};

/* ═════════════ BĂNG PODCAST ═════════════ */
/** ba lời cảnh báo nằm đúng chỗ trên sóng âm của chính đoạn đọc: đầu đọc chạy tới đâu, đoạn đó cháy cam tới đó */
export const PodcastTape: Shot['C'] = ({f, end}) => {
  const a = at(88) - 8, b = at(91) - 2, W = 800, X = (t: number) => 30 + ((t - a) / (b - a)) * W, mel = wf(88, 'complete');
  const H: [string, string, number, number, number][] = [['ONE', 'THUNDERSTORM', wf(88, 'one'), wf(88, 'away') - 2, 1], ['ONE AIR TRAFFIC', 'CONTROL EVENT', wf(89, 'one'), to(89), 2], ['ONE ROUTER', 'FAILURE', wf(90, 'one'), to(90), 3]];
  const K: K2[] = [{at: a, v: [480, 272, 1.0], to: [470, 268, 1.045]}, {at: H[0][2] - 8, v: [X(H[0][2]) + 110, 262, 1.42], to: [X(H[0][3]) + 120, 262, 1.48]}, {at: mel - 8, v: [480, 272, 1.03], to: [520, 272, 1.06], mv: 18}, {at: H[1][2] - 8, v: [X(H[1][2]) + 40, 262, 1.42], to: [X(H[1][3]) + 20, 262, 1.48]}, {at: H[2][2] - 8, v: [X(H[2][2]) - 70, 262, 1.5], to: [X(H[2][3]) - 110, 262, 1.58]}]; mark('paper', f, a);
  return (
    <Desk f={f}>
      <g transform={cam2(f, end, K)}><g transform="translate(50 42) rotate(-0.4)"><Page w={860} h={456}>
        <rect width={860} height={58} fill={P4.ink} /><circle cx={38} cy={29} r={f1(8 + 5 * lvl(f))} fill={P4.hl} /><T x={60} y={38} s={27} t="PODCAST" w={700} ls={3} c={P4.paper} /><T x={830} y={37} s={19} t="NOV 7, 2022" ls={1.6} a="end" c="#D9CDB2" />
        <T x={30} y={98} s={25} t="CASEY MURRAY" w={700} ls={0.6} /><T x={188} y={98} s={16} t="PRESIDENT, PILOTS' UNION (SWAPA)" ls={1} c={P4.soft} /><T x={830} y={98} s={13} t="PARAPHRASED" ls={1.4} a="end" c={P4.soft} />{rule(30, 830, 112, 1.6, P4.ink)}
        <WaveClip f={f} a={a} b={b} x={30} y={278} w={W} h={150} st={2} hot={H.map((q) => [q[2], q[3]])} />
        {H.map(([p, q, s, e, n]) => { const v = vis(f, s - 2), x = X(s), hi = x; return v > 0.01 ? <g key={q} opacity={f2(v)}><path d={`M${f1(x)} 190V${f1(190 - 12 * v)}`} stroke={P4.hl} strokeWidth={2} /><rect x={f1(hi)} y={f1(140 - 6 * (1 - v))} width={f1(Math.max(p.length, q.length) * 10.1 + 16)} height={46} fill={P4.hl} /><T x={hi + 8} y={160} s={19} t={p} w={700} ls={0.5} c="#1E1206" /><T x={hi + 8} y={179} s={19} t={q} w={700} ls={0.5} c="#1E1206" /><path d={`M${f1(x)} 366H${f1(X(Math.min(f, e)))}`} stroke={P4.hl} strokeWidth={4} />{f > e - 4 && <T x={(X(s) + X(e)) / 2} y={384} s={14} t={`TRIGGER ${n}`} ls={1.6} a="middle" c={P4.stamp} w={700} />}</g> : null; })}
        {f >= mel - 4 && <g opacity={f2(vis(f, mel - 4))}><Marker f={f} at={mel} x={222} y={402} w={416} h={32} o={0.44} /><T x={430} y={427} s={27} t="AWAY FROM A COMPLETE MELTDOWN" w={700} ls={0.7} a="middle" /></g>}
      </Page></g></g>
      <Tagged t="WAVEFORM: NARRATION" />
    </Desk>
  );
};
/** ba tờ lịch bóc rơi xuống đúng tiếng Thanksgiving, Christmas, New Year's; tờ Giáng sinh bị khoanh cam */
export const Holidays: Shot['C'] = ({f, end}) => {
  const L: [string, string, string, number, number][] = [['NOVEMBER', '24', 'THANKSGIVING', wf(91, 'thanksgiving') - 6, -2.4], ['DECEMBER', '25', 'CHRISTMAS', wf(92, 'christmas') - 6, 0.8], ['JANUARY', '1', "NEW YEAR'S", wf(92, 'new') - 6, 2.2]], t0 = at(91) - 6, ring = ez((f - L[1][3] - 12) / 16), xm = L[1][3];
  mark('paper', f, t0); L.forEach((q) => mark('card', f, q[3])); mark('strike', f, xm + 12);
  return (
    <Desk f={f}>
      <g transform={cam2(f, end, [{at: t0, v: [330, 250, 1.5], to: [318, 248, 1.56]}, {at: xm - 6, v: [470, 250, 1.5], to: [482, 250, 1.54], mv: 16}, {at: L[2][3] - 4, v: [486, 250, 1.34], to: [486, 250, 1.38], mv: 14}])}>
        {L.map(([m, d, n, a, r], i) => { const k = easeOutExpo(clamp((f - a) / 14)), x = 186 + i * 204, g = f >= a; return (
          <g key={m} transform={`translate(${x} 128)`}>
            <g opacity={g ? 1 : 0.5}><Page w={180} h={236} tint="#EADFC6" /><T x={90} y={140} s={60} t="?" a="middle" ff={SERIF} w={600} c="#C3B48F" /></g>
            {g && <g transform={`translate(0 ${f1(-90 * (1 - k))}) rotate(${f2(r + 9 * (1 - k))} 90 0)`} opacity={f2(clamp(k * 1.5))}><Page w={180} h={236}><rect width={180} height={46} fill={i === 1 ? P4.stamp : P4.blue} /><T x={90} y={32} s={25} t={m} a="middle" ls={2.6} w={700} c={P4.paper} /><T x={90} y={158} s={118} t={d} a="middle" ff={SERIF} w={700} ls={-4} /><T x={90} y={208} s={22} t={n} a="middle" ls={1.4} w={700} c={P4.soft} /><T x={90} y={225} s={11} t={i === 2 ? '2023' : '2022'} a="middle" ls={2} c={P4.soft} />{[38, 142].map((q) => <g key={q}><circle cx={q} cy={6} r={5} fill="#3A3227" /><path d={`M${q} 6V-12`} stroke="#8B8F94" strokeWidth={4} strokeLinecap="round" /></g>)}</Page></g>}
          </g>); })}
        {ring > 0 && <path transform="translate(480 246) scale(0.9 0.74) translate(-480 -262)" d="M390 226c34-38 156-42 180 6c22 48-34 96-96 94c-66-2-112-40-96-84c10-26 46-42 96-44" fill="none" stroke={P4.hl} strokeWidth={6} strokeLinecap="round" strokeDasharray={560} strokeDashoffset={f1(560 * (1 - ring))} />}
      </g>
      <Tagged t="PARAPHRASED · ILLUSTRATION" />
    </Desk>
  );
};

/* ═════════════ NGĂN HỒ SƠ 2014 → 2022 ═════════════ */
/** từ 2014 công đoàn nói đã cảnh báo: mỗi năm một bìa kẹp bật lên, năm 2022 bật cam */
export const Since: Shot['C'] = ({f, end}) => {
  const t0 = wf(96, 'had') - 4, Y = Array.from({length: 9}, (_, i) => 2014 + i), step = 12, last = wf(96, '2014') - 2, seen0 = vis(f, last);
  const K: K2[] = [{at: at(96) - 6, v: [330, 290, 1.3], to: [360, 286, 1.3]}, {at: t0 + 10, v: [820, 296, 1.16], to: [850, 292, 1.16], mv: 86}, {at: last - 4, v: [330, 262, 1.62], to: [350, 258, 1.7]}];
  mark('paper', f, at(96) - 4);
  return (
    <Desk f={f}>
      <g transform={cam2(f, end, K)}>
        {Y.map((y, i) => { const a = t0 + i * step, k = easeOutExpo(clamp((f - a) / 16)), hot = y === 2022, first = y === 2014, x = 60 + i * 86, yy = 232 + i * 7 - 74 * k, tw = 78, tx = 16; mark('tick', f, a); return (
          <g key={y} transform={`translate(${x} ${f1(yy)})`}>
            <path d={`M3 6H${tx}q5 0 8-6l6-22q2-6 9-6h${tw - 40}q7 0 9 6l6 22q3 6 8 6H440V330H3Z`} fill="#3A2C12" opacity={0.14} transform="translate(6 7)" />
            <path d={`M0 6q0-6 6-6H${tx}q5 0 8-6l6-22q2-6 9-6h${tw - 40}q7 0 9 6l6 22q3 6 8 6H434q6 0 6 6V330H0Z`} fill={hot && k > 0.3 ? '#F08A4B' : P4.manila} stroke="#9C7B3C" strokeWidth={0.9} /><path d="M0 14H440" stroke="#FFF2CF" strokeWidth={1.4} opacity={0.5} />
            {first && <Marker f={f} at={last} x={tx + 15} y={-27} w={53} h={26} o={0.62} />}<T x={tx + 41} y={-6} s={24} t={String(y)} a="middle" w={700} ls={0.5} c={P4.ink} />
            <g transform="translate(24 44)"><rect width={250} height={58} fill={P4.paper} stroke="#C0A56B" strokeWidth={0.8} /><T x={16} y={27} s={20} t="CREW SCHEDULING" ls={1.4} w={700} /><T x={16} y={46} s={14} t="UNION WARNING" ls={1.6} c={P4.soft} /></g>
          </g>); })}
      </g>
      <g opacity={f2(seen0)} transform={`translate(${f1(14 * (1 - seen0))} 0)`}><rect x={560} y={396} width={352} height={84} fill={P4.ink} /><rect x={560} y={396} width={5} height={84} fill={P4.hl} /><T x={584} y={440} s={38} t="SINCE 2014" w={700} ls={0.6} c={P4.paper} /><T x={584} y={465} s={17} t="WARNINGS, PER THE UNION" ls={1.2} c="#F4A06D" /></g>
      <Tagged t="SCHEMATIC" />
    </Desk>
  );
};

/* ═════════════ BẢNG KÊ TỔN THẤT ═════════════ */
/** 2021 mất 75 triệu, lần này hơn một tỉ: hai thanh CÙNG TỈ LỆ trên một trục; dưới là hai dòng công ty tự báo cáo trong 8-K */
export const LossSheet: Shot['C'] = ({f, end}) => {
  const t0 = at(97) - 8, old = wf(97, 'this') - 6, c0 = wf(97, 'cost'), bn = wf(97, 'billion'), led = wf(98, 'the') - 2, k = easeOutExpo(clamp((f - t0) / 16)), u = clamp((f - c0) / (bn + 4 - c0)), run = Math.pow(u, 1.7), V = Math.round(1000 * run), M = 800 / 1180, X0 = 30, oldW = 75 * M * ez((f - old) / 14);
  const len = (f < bn + 4 ? 1000 * run : 1180) * M, grow = f < bn + 4 ? len : lerp(1000 * M, 1180 * M, ez((f - bn - 4) / 14)), sep = ez((f - led) / 16), r1 = vis(f, led + 2), r2 = vis(f, led + 16), num = f >= bn + 4 ? '$1,000,000,000' : `$${(V * 1e6 + (u > 0 && u < 1 ? ((f * 7919) % 1000) * 997 : 0)).toLocaleString('en-US')}`;
  mark('paper', f, t0); mark('chip', f, old); mark('counter', f, c0); mark('count_end', f, bn + 2); mark('split', f, led);
  const K: K2[] = [{at: t0, v: [330, 288, 1.34], to: [320, 290, 1.4]}, {at: c0 - 5, v: [400, 214, 1.3], to: [420, 226, 1.22]}, {at: bn - 2, v: [480, 270, 1.0], to: [480, 272, 1.02], mv: 16}, {at: led - 2, v: [428, 356, 1.22], to: [424, 358, 1.25], mv: 18}];
  return (
    <Desk f={f}>
      <g transform={cam2(f, end, K)}><g transform={`translate(${f1(50 + 40 * (1 - k))} 30) rotate(${f2(-0.35 + 1.2 * (1 - k))})`}>
        <g transform="translate(12 10) rotate(1.1)"><Page w={860} h={486} tint="#EEE3CB" /></g>
        <Page w={860} h={486} clip={24}>
          <T x={56} y={34} s={15} t="SOUTHWEST AIRLINES" ls={2} w={700} c={P4.soft} /><T x={830} y={34} s={12} t="SOURCE: COMPANY 8-K FILINGS" ff={DATA} w={400} a="end" c={P4.soft} />{rule(X0, 830, 46, 2.4, P4.ink)}
          <T x={X0} y={86} s={34} t="COST OF THE MELTDOWN" w={700} ls={0.4} />
          {f >= c0 - 3 && <><Marker f={f} at={bn + 6} x={X0} y={112} w={648} h={92} dur={16} o={0.4} /><T x={X0} y={196} s={102} t={(f >= bn + 2 ? '>' : '') + num} w={700} ls={-0.5} num /></>}
          <T x={X0} y={246} s={17} t="OCT 2021, FLORIDA STORMS" ls={1.2} w={700} c={P4.blue} o={vis(f, old)} /><rect x={X0} y={254} width={f1(Math.max(0.01, oldW))} height={26} fill={P4.blue} /><T x={X0 + 75 * M + 12} y={276} s={28} t="$75M" w={700} o={vis(f, old + 8)} />
          <T x={X0} y={312} s={17} t="DEC 2022" ls={1.2} w={700} c={P4.stamp} o={vis(f, c0)} />
          {grow > 0.5 && <><rect x={X0} y={320} width={f1(Math.min(grow, 800 * M - 1.5 * sep))} height={48} fill={P4.hl} />{grow > 800 * M && <rect x={f1(X0 + 800 * M + 1.5 * sep)} y={320} width={f1(grow - 800 * M - 1.5 * sep)} height={48} fill={sep > 0.3 ? '#FF8A48' : P4.hl} />}</>}
          <T x={X0 + 14} y={356} s={34} t=">$1,000M" w={700} c="#201003" o={vis(f, bn)} />
          {[0, 250, 500, 750, 1000].map((q) => <g key={q} opacity={f2(vis(f, old))}><path d={`M${f1(X0 + q * M)} 376v7`} stroke={P4.soft} strokeWidth={1.2} /><T x={X0 + q * M} y={397} s={14} t={q ? `$${q.toLocaleString('en-US')}M` : '0'} ls={0.6} a={q ? 'middle' : 'start'} c={P4.soft} /></g>)}
          {[['Q4 2022', 'PRE-TAX IMPACT', '~$800M', 'FILED JAN 26, 2023', r1, 400 * M, P4.hl], ['Q1 2023', 'PRE-TAX IMPACT', '~$380M', 'FILED APR 27, 2023', r2, 990 * M, '#FF8A48']].map(([q, a, v, s, o, cx, col], i) => { const y = 430 + i * 32, O = o as number; return O > 0.01 ? <g key={i} opacity={f2(O)} transform={`translate(${f1(20 * (1 - O))} 0)`}><rect x={X0} y={y - 17} width={12} height={22} fill={col as string} /><T x={X0 + 22} y={y + 1} s={24} t={q as string} w={700} /><T x={X0 + 118} y={y} s={17} t={a as string} ls={1.2} c={P4.soft} /><T x={X0 + 262} y={y + 2} s={29} t={v as string} w={700} /><T x={X0 + 372} y={y} s={12} t={s as string} ff={DATA} w={400} c={P4.soft} />{rule(X0, 620, y + 11)}<path d={`M${f1(X0 + (cx as number))} 368v${f1(6 * O)}`} stroke={col as string} strokeWidth={3} /></g> : null; })}
        </Page>
      </g></g>
      <Tagged t="BARS TO SCALE" />
    </Desk>
  );
};

/* ═════════════ LỆNH PHẠT CỦA BỘ GIAO THÔNG ═════════════ */
/** dựng lại nội dung Order 2025-12-4: 140 = 105 tín dụng (33 điểm + 72 phiếu) + 35 tiền mặt (12 · 12 · 11), kỳ cuối đóng dấu WAIVED */
export const PenaltyOrder: Shot['C'] = ({f, end}) => {
  const t0 = wf(98, 'record') - 6, n140 = wf(98, '$140') - 4, cr = at(99) - 8, poi = wf(99, 'points') - 6, vou = wf(99, 'vouchers') - 4, cash = at(100) - 6, n35 = wf(100, '$35') - 4, three = wf(101, 'three') - 8, two = wf(101, 'two') - 4, y25 = at(102) - 6, skip = wf(102, 'skip') - 4, eleven = wf(102, '$11') - 2, spent = wf(102, 'spent') - 12;
  const k = easeOutExpo(clamp((f - t0) / 16)), B = 640 / 140, x0 = 40, xc = x0 + 105 * B, g1 = ez((f - cr) / 24), g2 = ez((f - cash) / 20), open = ez((f - three) / 24), cw = [12, 12, 11].map((q) => (q / 35) * 640 - 8), cx = [x0, x0 + (12 / 35) * 640, x0 + (24 / 35) * 640], split = ez((f - poi) / 14), q = thud(f, eleven) * 5;
  const K: K2[] = [{at: t0, v: [360, 200, 1.16], to: [360, 206, 1.22]}, {at: n140, v: [330, 226, 1.5], to: [340, 232, 1.58], mv: 16}, {at: cr, v: [360, 336, 1.26], to: [356, 340, 1.3], mv: 24}, {at: poi - 4, v: [262, 346, 1.74], to: [310, 346, 1.78]}, {at: cash, v: [528, 346, 1.62], to: [532, 350, 1.72], mv: 20}, {at: three, v: [360, 456, 1.3], to: [360, 462, 1.34], mv: 22}, {at: y25, v: [360, 716, 1.36], to: [360, 708, 1.42]}, {at: skip - 10, v: [360, 704, 1.42], to: [362, 694, 1.46]}, {at: eleven - 8, v: [538, 486, 1.7], to: [530, 490, 1.8], mv: 7}, {at: spent, v: [360, 590, 1.16], to: [360, 584, 1.2], mv: 30}];
  mark('paper', f, t0); mark('chip', f, n140); mark('slab', f, cr); mark('split', f, poi); mark('split', f, n35); mark('split', f, three); mark('chip', f, y25 + 6); mark('chip', f, spent + 6);
  const cells: [string, string, string][] = [['$12M', 'PAID FEB 5, 2024', 'PAYMENT 1'], ['$12M', 'PAID JAN 31, 2025', 'PAYMENT 2'], ['$11M', 'DUE JAN 31, 2026', 'PAYMENT 3']], terms: [string, string, number][] = [['1', '$35M to the U.S. Treasury, in three payments', y25 + 4], ['2', 'First two paid: $12M and $12M', wf(102, '2025') - 6], ['3', 'Final $11M: credited in lieu of payment', wf(102, 'transportation') - 2], ['4', 'Credit for a $112.4M operations control upgrade', spent + 10]];
  return (
    <Desk f={f}>
      <g transform={cam2(f, end, K)}><g transform={`translate(${f2(q)} ${f1(50 * (1 - k) + q * 0.6)}) rotate(${f2(-0.3 + 1.4 * (1 - k))} 360 300)`}>
        <g transform="translate(13 11) rotate(0.9)"><Page w={720} h={930} tint="#EEE3CB" /></g>
        <Page w={720} h={930} clip={664}>
          <T x={x0} y={38} s={14} t="U.S. DEPARTMENT OF TRANSPORTATION" ls={2.2} w={700} c={P4.soft} /><T x={x0} y={84} s={46} t="ORDER 2025-12-4" w={700} ls={0.4} />
          {['ISSUED DEC 5, 2025', 'DOCKET DOT-OST-2023-0001', 'AMENDS ORDER 2023-12-11'].map((t, i) => <T key={t} x={620} y={54 + i * 16} s={10.5} t={t} ff={DATA} w={400} a="end" c={P4.soft} />)}
          {rule(x0, 680, 100, 2.6, P4.ink)}<T x={x0} y={124} s={15} t="RESPONDENT: SOUTHWEST AIRLINES CO." ls={1.4} /><T x={680} y={124} s={15} t="CONSUMER PROTECTION" ls={1.4} a="end" c={P4.soft} />{rule(x0, 680, 134)}
          <T x={x0} y={166} s={20} t="CIVIL PENALTY" ls={2.4} w={700} c={P4.stamp} /><Marker f={f} at={n140 + 4} x={x0} y={174} w={436} h={74} dur={18} o={0.52} /><T x={x0} y={240} s={86} t="$140,000,000" w={700} ls={-0.3} num />
          {/* thanh tỉ lệ 140 = 105 + 35 */}
          <T x={x0} y={292} s={13} t="HOW IT IS PAID, $ MILLIONS" ls={1.6} c={P4.soft} o={vis(f, cr) * (1 - split)} />
          {split > 0.01 && <><T x={x0} y={293} s={21} t="$105M CREDIT" w={700} ls={0.8} c={P4.blue} o={split} /><T x={xc + 3} y={293} s={21} t="$35M CASH" w={700} ls={0.8} c={P4.stamp} o={g2} /></>}
          {g1 > 0.01 && <>
            <rect x={x0} y={302} width={f1(Math.min(105 * B, 640 * g1))} height={62} fill={P4.blueL} />{g1 * 140 > 105 && <rect x={f1(xc)} y={302} width={f1((140 * g1 - 105) * B)} height={62} fill={g2 > 0.05 ? P4.hl : '#D8B597'} />}<path d={`M${f1(xc)} 296V370`} stroke={P4.paper} strokeWidth={4} />
            {split > 0.01 && <path d={`M${f1(x0 + 33 * B)} ${f1(333 - 31 * split)}V${f1(333 + 31 * split)}`} stroke={P4.paper} strokeWidth={2.4} />}
            <T x={x0 + 52.5 * B} y={342} s={36} t="$105M" w={700} a="middle" c={P4.blue} o={vis(f, cr + 14) * (1 - split)} /><T x={x0 + 16.5 * B} y={341} s={27} t="$33M" w={700} a="middle" c={P4.blue} o={split} /><T x={x0 + 69 * B} y={342} s={34} t="$72M" w={700} a="middle" c={P4.blue} o={vis(f, vou)} /><T x={x0 + 122.5 * B} y={343} s={36} t="$35M" w={700} a="middle" c={g2 > 0.3 ? '#201003' : P4.soft} o={vis(f, cr + 20)} />
            {Array.from({length: 15}, (_, i) => <path key={i} d={`M${f1(x0 + i * 10 * B)} 370v${i % 5 ? 4 : 8}`} stroke={P4.soft} strokeWidth={1} opacity={f2(g1)} />)}
            <path d={`M${x0} 384H${f1(xc - 3)}`} stroke={P4.blue} strokeWidth={2.4} opacity={f2(vis(f, cr + 16))} /><T x={x0} y={402} s={17} t="CREDIT: POINTS + VOUCHERS" ls={1} w={700} c={P4.blue} o={vis(f, cr + 18) * (1 - vis(f, poi))} /><T x={x0} y={402} s={16} t="POINTS" ls={1} w={700} c={P4.blue} o={vis(f, poi)} /><T x={x0 + 33 * B + 4} y={402} s={16} t="FUTURE VOUCHERS" ls={1} w={700} c={P4.blue} o={vis(f, vou)} /><T x={x0 + 33 * B + 4} y={418} s={12.5} t="TO ITS OWN CUSTOMERS" ls={1} c={P4.soft} o={vis(f, wf(99, 'own') - 4)} />
            <path d={`M${f1(xc + 3)} 384H680`} stroke={P4.hl} strokeWidth={2.4} opacity={f2(g2)} /><T x={xc + 3} y={402} s={16} t="U.S. TREASURY" ls={1} w={700} c={P4.stamp} o={vis(f, n35)} />
          </>}
          {/* 35 tách thành ba ô */}
          {open > 0.01 && <><path d={`M${f1(xc)} 410L${f1(lerp(xc, x0, open))} 452H${f1(lerp(680, 672, open))}L680 410Z`} fill={P4.hl} opacity={f2(0.16 * open)} />
            {cells.map(([v, s, d], i) => { const X = lerp(xc + i * 11 * B, cx[i], open), W = lerp((i < 2 ? 12 : 11) * B, cw[i], open), paid = i < 2 && f >= two + i * 9, gone = i === 2 && f >= eleven; return <g key={i}><rect x={f1(X)} y={452} width={f1(W)} height={104} fill={paid ? '#CFE0D2' : gone ? '#EFE0C8' : '#FFC7A6'} stroke={paid ? P4.green : P4.hl} strokeWidth={2.2} strokeDasharray={gone ? '6 5' : undefined} /><g opacity={f2(clamp(open * 2 - 1))}><T x={X + 14} y={505} s={50} t={v} w={700} c={gone ? '#B9A48A' : '#201003'} />{paid && <path d={`M${f1(X + W - 40)} 484l9 10l17-20`} fill="none" stroke={P4.green} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}<T x={X + 14} y={540} s={16} t={paid || (i === 2 && f >= y25) ? s : d} ls={0.8} w={700} c={paid ? P4.green : P4.soft} o={gone ? 0 : 1} /></g></g>; })}</>}
          <Stamp f={f} at={eleven} x={cx[2] + cw[2] / 2 + 2} y={500} t="WAIVED — DEC 2025" size={25} rot={-10} /><T x={cx[2]} y={574} s={12.5} t="CREDITED IN LIEU OF PAYMENT" ls={0.8} w={700} c={P4.stamp} o={vis(f, eleven + 12)} />
          {/* điều khoản tóm tắt */}
          <T x={x0} y={620} s={15} t="TERMS, SUMMARIZED" ls={2.2} w={700} c={P4.soft} o={vis(f, three)} /><Marker f={f} at={wf(102, 'december')} x={556} y={604} w={122} h={21} o={0.5} /><T x={678} y={620} s={15} t="DEC 5, 2025" ls={1.6} w={700} a="end" o={vis(f, wf(102, 'december') - 4)} />{rule(x0, 680, 630, 1.6, P4.ink)}
          {terms.map(([n, t, a], i) => { const v = vis(f, a), y = 666 + i * 38; return <g key={n}>{i === 2 && <Marker f={f} at={skip} x={x0 + 28} y={y - 23} w={474} h={32} dur={18} o={0.56} />}<g opacity={f2(v)} transform={`translate(${f1(12 * (1 - v))} 0)`}><T x={x0} y={y} s={19} t={n} ff={DATA} w={700} c={P4.stamp} /><T x={x0 + 32} y={y} s={25} t={t} ff={SERIF} w={i === 2 ? 700 : 400} /></g>{rule(x0, 680, y + 12)}</g>; })}
          <T x={x0} y={848} s={12} t="EDITORIAL RECREATION. NOT A FACSIMILE." ff={DATA} w={400} c={P4.soft} /><T x={680} y={848} s={12} t="TRANSPORTATION.GOV" ff={DATA} w={400} a="end" c={P4.soft} />
        </Page>
      </g></g>
      <Tagged t="EDITORIAL RECREATION" />
    </Desk>
  );
};
export {DISP};
