/** PHẦN 1 · A GOLD MINE BUILT ON PAPER — f3559–f7341 (câu 16–30): bàn giao dịch Geneva → hải trình Á — Âu không ai mở hộp
 *  → vận đơn = "giấy chủ quyền" hàng hoá → con dấu + chữ ký → ngân hàng chuyển tiền → mạng công ty của Gupta (2019)
 *  → vòng mua lại cộng 4%–6% → logic "chống đạn" của Trafigura → `Pause ||` ở 239.41 s → bảng tính rạn nứt. */
import React from 'react';
import {add3, clamp, ez, lerp, mix3, ramp, type V3} from '../core/CoreEng';
import {Chip, Leader, QMark, mark} from '../ep01_dontlookup/Ep01Guide';
import {BP, Chapter, cutCam} from './Ep02Assets';
import {at, first, wf} from './Ep02Data';
import {type Shot} from './Ep02Forensic';
import {COND} from '../core/CoreKit';
import {BOL, DESK, paperOnDesk, stamp, trader} from './Ep02Rooms';
import {BoardFrame, DeskStage} from './Ep02Sets';
import {Blotter, LedgerScreen, OnMon, OnPaper, PaperBL} from './Ep02Screens';
import {BillOfLading, BoxToken, BuybackLoop, CityPin, DotMap, Glide, LANE, Mark, Panel, Spreadsheet, StampHit, TypeLine, YearBar, along, at2, io, type P2} from './Ep02Board';

const TP: V3 = [0.05, 0, -0.36];
const PALM: V3 = [0.34, DESK.top, 0.0];
const deskOver = (c: Parameters<typeof OnMon>[0]['c'], f: number, mid: React.ReactNode, hot = 0) => ({
  mon0: <OnMon c={c} i={0}><Blotter f={f + 120} /></OnMon>,
  mon1: <OnMon c={c} i={1}>{mid}</OnMon>,
  mon2: <OnMon c={c} i={2}><Blotter f={f} hot={hot} /></OnMon>,
});

/* 1 · bàn giao dịch Geneva: người giao dịch đọc màn hình, khối tiền hàng trăm tỉ đô một năm */
const Desk1: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: at(16) - 30, e: [[-1.9, 2.02, -1.9], [-1.5, 1.97, -1.6]], a: [[0.1, 1.32, 0.3], [0.1, 1.35, 0.35]], F: [560, 600]},
    {at: wf(17, 'thousand') - 12, e: [[1.15, 1.59, -0.35], [1.05, 1.57, -0.28]], a: [[0.62, 1.35, 0.5], [0.6, 1.35, 0.5]], F: [700, 760]},
  ]);
  const lean = 6 + 3 * Math.sin(f * 0.03);
  return (
    <DeskStage f={f} c={c} over={deskOver(c, f, <Blotter f={f + 60} hot={f > wf(17, 'thousand') ? 1 : 0} />, f > wf(17, 'thousand') ? 1 : 0)} build={(S) => {
      paperOnDesk(S);
      trader(S, f, {p: TP, deg: 180, lean, gaze: f < wf(17, 'thousand') ? DESK.mon[1] : DESK.mon[2], holdR: {p: PALM, touch: 'palm'}});
    }}>
      <Chapter f={f} from={at(16)} to={at(17) + 40} no="PART 1" title="A GOLD MINE BUILT ON PAPER" />
      <Chip f={f} at={wf(17, 'hundreds')} out={wf(17, 'thousand') - 8} x={700} y={70} text="$100s OF BILLIONS / YEAR" col={BP.cobalt2} />
      <Chip f={f} at={wf(17, 'thousand') + 4} out={end - 6} x={300} y={80} text="~1,000 BOXES OF SCRAP" col={BP.red} />
    </DeskStage>
  );
};

/* 2 · bản đồ: kim loại tinh chế chạy giữa châu Á và châu Âu, gần như không ai mở từng hộp */
const Route: Shot['C'] = ({f, end}) => {
  const k = ez((f - wf(18, 'shipped')) / 60), z = lerp(1, 1.35, ez((f - wf(18, 'nobody')) / 70));
  const mid: P2 = [lerp(480, 470, k), 260];
  return (
    <BoardFrame f={f}>
      <DotMap f={f} z={z} c={mid}>
        <Glide p={LANE} k={k} f={f} flow />
        {k > 0.98 && [0, 1, 2, 3, 4].map((i) => { const u = (((f - wf(18, 'shipped')) * 0.002 + i / 5) % 1 + 1) % 1; return <BoxToken key={i} p={along([...LANE].reverse(), u)} s={1} />; })}
        <CityPin f={f} at={wf(18, 'switzerland')} p={at2('GENEVA')} name="GENEVA" sub="BUYER" dx={-12} anchor="end" />
        <CityPin f={f} at={wf(18, 'asia')} p={at2('MUMBAI')} name="ASIA" col={BP.cobalt2} />
        <CityPin f={f} at={wf(18, 'europe')} p={at2('ROTTERDAM')} name="EUROPE" col={BP.cobalt2} dx={-12} anchor="end" />
      </DotMap>
      <Chip f={f} at={wf(18, 'tens')} out={end - 6} x={760} y={70} text="10,000s OF TONS" col={BP.amber} />
      <Chip f={f} at={wf(18, 'nobody')} out={end - 6} x={480} y={470} text="ALMOST NOBODY OPENS THE BOX" col={BP.red} />
      <Mark f={f} at={wf(18, 'crack')} out={end - 6} x={250} y={470} ok={false} s={0.8} />
    </BoardFrame>
  );
};

/* 3 · tờ vận đơn trên bàn: giấy chủ quyền cho hàng trên biển, khai cái gì nằm trong, nặng bao nhiêu, tinh khiết cỡ nào */
const Bill: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: at(19) - 6, e: [[-0.22, 1.63, -0.46], [-0.3, 1.53, -0.38]], a: [[-0.49, DESK.top, 0.17], [-0.49, DESK.top, 0.16]], F: [800, 880]},
    {at: at(20) - 4, e: [[-0.92, 1.41, -0.12], [-0.86, 1.35, -0.06]], a: [[-0.47, DESK.top, 0.2], [-0.47, DESK.top, 0.18]], F: [880, 940]},
  ]);
  const hot = clamp((f - wf(20, 'certifying')) / 10);
  const P = (u: number, v: number): V3 => add3(add3(BOL.O, BOL.U, u), BOL.V, v);
  return (
    <DeskStage f={f} c={c} over={{...deskOver(c, f, <Blotter f={f} />), bol: <OnPaper c={c}><PaperBL f={f} hot={hot} /></OnPaper>}} build={(S) => {
      paperOnDesk(S);
      trader(S, f, {p: [-0.32, 0, -0.36], deg: 180, lean: 14, gaze: P(0.5, 0.4), holdL: {p: P(0.15, 0.85), touch: 'tip'}, holdR: {p: [-0.02, DESK.top, 0.0], touch: 'palm'}});
    }}>
      <Chip f={f} at={wf(19, 'bill')} out={at(20) - 6} x={480} y={80} text="BILL OF LADING" col={BP.amber} />
      <Chip f={f} at={wf(20, 'title')} out={end - 6} x={240} y={70} text="A TITLE DEED FOR CARGO" col={BP.cobalt2} />
      <Leader c={c} p={P(0.5, 0.29)} f={f} at={wf(20, 'inside')} out={end - 4} to={[700, 150]} text="WHAT'S INSIDE" col={BP.amber} />
      <Leader c={c} p={P(0.5, 0.51)} f={f} at={wf(20, 'weighs')} out={end - 4} to={[700, 250]} text="WEIGHT" col={BP.amber} />
      <Leader c={c} p={P(0.5, 0.4)} f={f} at={wf(20, 'pure')} out={end - 4} to={[700, 350]} text="PURITY" col={BP.amber} />
    </DeskStage>
  );
};

/* 4 · con dấu và chữ ký khớp nhau → ngân hàng chuyển hàng trăm triệu đô chỉ dựa vào tờ giấy */
const Wire: Shot['C'] = ({f, end}) => {
  const s1 = wf(21, 'stamps'), s2 = wf(21, 'signatures'), wire = wf(21, 'wire');
  const k = ez((f - wire) / 30);
  const pts: P2[] = [[370, 270], [520, 270], [680, 270]];
  return (
    <BoardFrame f={f}>
      <BillOfLading f={f} at={at(21) - 10} x={230} y={280} s={0.92} stampAt={s1} hot={0} rot={-3} />
      <StampHit f={f} at={s2 + 2} x={260} y={420} text="SIGNED" s={0.7} col={BP.cobalt2} rot={6} />
      <Panel x={700} y={200} w={200} h={140} title="MAJOR BANKS" k={ez((f - wf(21, 'banks')) / 14)} col={BP.amber}>
        <text x={100} y={92} textAnchor="middle" fontFamily={COND} fontSize={40} fill={BP.amber}>$</text>
        <TypeLine f={f} at={wire + 10} x={18} y={124} s="WIRE · $100s OF MILLIONS" size={11.5} />
      </Panel>
      <Glide p={pts} k={k} col={BP.amber} w={3} f={f} flow />
      <Chip f={f} at={wf(21, 'paper')} out={end - 6} x={600} y={440} text="ON THE STRENGTH OF PAPER ALONE" col={BP.red} />
    </BoardFrame>
  );
};

/* 5 · năm 2019: Trafigura ký loạt thương vụ với mạng công ty do Prateek Gupta kiểm soát */
const Network: Shot['C'] = ({f, end}) => {
  const k = ez((f - wf(22, 'network')) / 26);
  const G: P2 = [640, 260], T: P2 = [250, 260];
  const subs: P2[] = [[560, 150], [720, 150], [790, 270], [720, 380], [560, 380]];
  return (
    <BoardFrame f={f}>
      <YearBar f={f} at={wf(22, '2019') - 4} x={480} y={490} w={420} years={[2019, 2020, 2021, 2022]} k={0} />
      <Panel x={T[0] - 110} y={T[1] - 50} w={220} h={100} title="TRAFIGURA" k={ez((f - wf(22, 'trafigura')) / 14)} col={BP.amber}>
        <TypeLine f={f} at={wf(22, 'entered')} x={16} y={64} s="GENEVA · TRADING DESK" size={12} />
      </Panel>
      <g opacity={k}>
        {subs.map((p, i) => (
          <g key={i}>
            <path d={`M${G[0]} ${G[1]}L${p[0]} ${p[1]}`} stroke={BP.cobalt} strokeWidth={1.6} strokeDasharray="5 4" />
            <rect x={p[0] - 34} y={p[1] - 20} width={68} height={40} rx={4} fill={BP.panel} stroke={BP.cobalt2} strokeWidth={1.6} />
            <path d={`M${p[0] - 18} ${p[1] + 6}H${p[0] + 18}M${p[0] - 18} ${p[1] - 4}H${p[0] + 10}`} stroke={BP.dim} strokeWidth={2} />
          </g>
        ))}
        <circle cx={G[0]} cy={G[1]} r={44} fill={BP.night} stroke={BP.cobalt2} strokeWidth={2.4} />
        <text x={G[0]} y={G[1] + 6} textAnchor="middle" fontFamily={COND} fontSize={17} letterSpacing={1} fill={BP.ink}>GUPTA</text>
      </g>
      <Glide p={[[T[0] + 110, T[1]], [G[0] - 46, G[1]]]} k={ez((f - wf(22, 'deals')) / 20)} col={BP.amber} w={3} f={f} flow />
      <Chip f={f} at={wf(22, 'controlled')} out={end - 6} x={640} y={70} text="CONTROLLED BY PRATEEK GUPTA" col={BP.cobalt2} />
      <Chip f={f} at={wf(22, 'scrap')} out={end - 6} x={640} y={440} text="SCRAP & LOW-GRADE ALLOYS" col={BP.dim} />
    </BoardFrame>
  );
};

/* 6 · thoả thuận mua lại: bán "niken" lấy tiền mặt, tới cảng thì mua lại đúng lô đó, cộng 4%–6% */
const Buyback: Shot['C'] = ({f, end}) => (
  <BoardFrame f={f}>
    <BuybackLoop f={f} at={wf(25, 'sold')} t1={wf(26, 'buy')} t2={wf(26, '4')} x={480} y={290} />
    <Chip f={f} at={wf(23, 'risk')} out={at(24) - 4} x={480} y={74} text="A RISK-FREE MACHINE?" col={BP.amber} />
    <QMark f={f} at={wf(23, 'machine')} out={at(24) - 4} x={660} y={92} size={46} />
    <Chip f={f} at={wf(24, 'buyback')} out={end - 6} x={480} y={74} text="BUYBACK AGREEMENT" col={BP.cobalt2} />
    <Chip f={f} at={wf(25, 'immediate')} out={end - 6} x={760} y={170} text="IMMEDIATE CASH" col={BP.amber} />
    <Chip f={f} at={wf(26, 'months')} out={end - 6} x={200} y={420} text="MONTHS LATER" col={BP.amber} />
  </BoardFrame>
);

/* 7 · logic chống đạn: tiền ứng ra, lãi đều đặn, kim loại thật làm tài sản đảm bảo */
const Logic: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: at(27) - 8, e: [[-1.4, 1.87, -1.25], [-1.2, 1.82, -1.05]], a: [[0.1, 1.37, 0.45], [0.1, 1.37, 0.5]], F: [600, 640]},
    {at: at(29) - 6, e: [[0.75, 1.69, -0.95], [0.6, 1.67, -0.8]], a: [[-0.1, 1.42, 0.5], [-0.05, 1.39, 0.5]], F: [640, 680]},
  ]);
  mark('stamp', f, wf(28, 'collecting'));
  const nod = ramp(f, wf(29, 'recover') - 6, 10) * (1 - ramp(f, wf(29, 'cent') + 10, 14));
  return (
    <DeskStage f={f} c={c} over={deskOver(c, f, <LedgerScreen f={f} at={wf(28, 'collecting')} />)} build={(S) => {
      paperOnDesk(S);
      stamp(S, [-0.2, DESK.top, 0.32]);
      trader(S, f, {p: TP, deg: 180 - 8 * nod, lean: 4 + 4 * nod, gaze: mix3(DESK.mon[1], add3(DESK.mon[1], [0, -0.25, -0.3]), nod), holdR: {p: PALM, touch: 'palm'}});
    }}>
      <Chip f={f} at={wf(27, 'bulletproof')} out={at(28) - 4} x={250} y={70} text="BULLETPROOF?" col={BP.amber} />
      <Chip f={f} at={wf(28, 'interest')} out={end - 6} x={250} y={70} text="STEADY INTEREST" col={BP.amber} />
      <Chip f={f} at={wf(28, 'collateral')} out={end - 6} x={250} y={120} text="REAL METAL AS COLLATERAL" col={BP.green} />
      <Chip f={f} at={wf(29, 'sell')} out={end - 6} x={700} y={440} text="SELL THE NICKEL · RECOVER EVERY CENT" col={BP.cobalt2} />
      <Mark f={f} at={wf(29, 'recover')} out={end - 6} x={460} y={440} ok s={0.7} />
    </DeskStage>
  );
};

/* 8 · "ít nhất là trên bảng tính": bảng rung, cột tài sản đảm bảo đổi màu */
const Math30: Shot['C'] = ({f, end}) => {
  const g = ramp(f, wf(30, 'spreadsheet') - 6, 8);
  const {o} = io(f, at(30) - 16);
  return (
    <BoardFrame f={f}>
      <g opacity={o}><Spreadsheet f={f} at={at(30) - 30} x={250} y={150} bad={g} glitch={g} /></g>
      <Chip f={f} at={wf(30, 'math')} out={end - 4} x={480} y={460} text="THE MATH · ON A SPREADSHEET" col={BP.amber} />
    </BoardFrame>
  );
};

export const ACT1: Shot[] = [
  {at: at(16), tr: {k: 'node', a: 'ROTTERDAM', b: 'GENEVA', la: 'ROTTERDAM · DEC 2022', lb: 'PART 1 · PAPER GOLD'}, C: Desk1},
  {at: at(18) - 10, fade: 12, C: Route},
  {at: at(19) - 6, fade: 10, C: Bill},
  {at: at(21) - 10, fade: 10, C: Wire},
  {at: at(22) - 8, fade: 10, C: Network},
  {at: first(23) - 10, fade: 10, C: Buyback},
  {at: at(27) - 8, fade: 10, C: Logic},
  {at: 7182 + 18, hold: {at: 7182, len: 18, text: 'ON A SPREADSHEET.'}, C: Math30},
];
