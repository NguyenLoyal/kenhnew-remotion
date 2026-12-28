/** PHẦN 3 · THE COURTROOM COUNTERATTACK — f11772–f14478 (câu 48–61): tưởng là vụ lừa đảo rõ ràng (3 dòng sự thật) → luật sư
 *  của Gupta bác giả thuyết "tráo hàng trên biển" → `Pause ||` ở 421.33 s → lời cáo buộc ngược: hai nhà giao dịch ở Geneva và
 *  Mumbai biết từ đầu (Node-Graph Zoom-Out ra mạch 5 thành phố) → theo lời Gupta, giấy tờ được dán nhãn "niken nguyên chất" để
 *  qua duyệt tín dụng → nạn nhân hay đồng phạm → email, tin nhắn, ghi âm, bảng tính bị mổ xẻ từng dòng. */
import {add3, clamp, ez, ramp, type V3} from '../core/CoreEng';
import {Chip, Leader, QMark, mark} from '../ep01_dontlookup/Ep01Guide';
import {BP, Chapter, cutCam, faceDeg} from './Ep02Assets';
import {at, wf} from './Ep02Data';
import {type Shot} from './Ep02Forensic';
import {COND, SANS, TYPE} from '../core/CoreKit';
import {BOL, DESK, barrister, gupta, judge, paperOnDesk, stamp, trader} from './Ep02Rooms';
import {BoardFrame, COURT, CourtStage, DeskStage} from './Ep02Sets';
import {Blotter, OnMon, OnPaper, PaperBL} from './Ep02Screens';
import {CityPin, DotMap, Glide, Mark, TypeLine, Versus2, at2, io, type P2} from './Ep02Board';

const GP: V3 = [-4.6, 0.55, 11.4];
const DEF: V3 = [-2.4, 0, 8.4];

/* 1 · phòng xử toàn cảnh: ai cũng chờ một phiên xử lừa đảo rõ ràng; ba dòng sự thật */
const Open3: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(48) - 10, e: [[5.6, 3.4, 1.2], [4.2, 3.1, 2.6]], a: [[-1.2, 1.4, 12], [-1.4, 1.4, 12.4]], F: [520, 560]}]);
  const rows: [number, string, string, boolean][] = [[wf(50, 'contracts'), 'CONTRACTS', 'PURE NICKEL', true], [wf(51, 'containers'), 'CONTAINERS', 'SCRAP', false], [wf(52, 'missing'), 'MISSING', '> $500,000,000', false]];
  return (
    <CourtStage f={f} c={c} build={(S) => {
      judge(S, f, {p: COURT.judge, deg: 0, gaze: [0, 1.4, 8]});
      gupta(S, f, {p: GP, deg: faceDeg(GP, COURT.judge), gaze: add3(COURT.judge, [0, 1.6, 0])});
      barrister(S, f, {p: DEF, deg: faceDeg(DEF, COURT.judge), gaze: add3(COURT.judge, [0, 1.6, 0])});
      barrister(S, f, {p: [2.6, 0, 8.4], deg: faceDeg([2.6, 0, 8.4], COURT.judge), gaze: add3(COURT.judge, [0, 1.6, 0]), fem: true});
    }}>
      <Chapter f={f} from={at(48) - 4} to={at(49) + 30} no="PART 3" title="THE COURTROOM COUNTERATTACK" />
      <Chip f={f} at={wf(49, 'open')} out={at(50) - 4} x={700} y={80} text="OPEN-AND-SHUT FRAUD?" col={BP.amber} />
      {rows.map(([t, a, b, ok], i) => {
        const {k, o} = io(f, t, end - 6);
        return o > 0.01 && (
          <g key={a} opacity={o} transform={`translate(${560 + 30 * (1 - k)} ${150 + i * 62})`}>
            <rect width={330} height={46} rx={4} fill={BP.night} fillOpacity={0.88} stroke={ok ? BP.cobalt2 : BP.red} strokeWidth={1.6} />
            <text x={16} y={29} fontFamily={SANS} fontSize={13} fontWeight={800} letterSpacing={1.4} fill={BP.dim}>{a}</text>
            <text x={318} y={31} textAnchor="end" fontFamily={COND} fontSize={23} letterSpacing={1} fill={ok ? BP.ink : BP.red}>{b}</text>
          </g>
        );
      })}
    </CourtStage>
  );
};

/* 2 · luật sư bên Gupta đứng lên: không hề cho rằng hàng bị trộm tráo trên biển */
const Turn: Shot['C'] = ({f, end}) => {
  const up = ez((f - wf(53, 'defense') + 6) / 20);
  const ges = ramp(f, wf(54, 'argue') - 6, 12) * (1 - ramp(f, end - 20, 14));
  const c = cutCam(f, end, [
    {at: at(53) - 8, e: [[0.4, 1.6, 5.2], [0.2, 1.6, 5.6]], a: [[-2.4, 1.45, 8.6], [-2.4, 1.5, 8.6]], F: [620, 700]},
  ]);
  const p: V3 = [DEF[0], 0, DEF[2] + 0.2 * up];
  return (
    <CourtStage f={f} c={c} key2={[-2.6, 6.5, 5.6]} aim={DEF} build={(S) => {
      barrister(S, f, {p, deg: faceDeg(p, COURT.judge), lean: 6 - 6 * up, gaze: add3(COURT.judge, [0, 1.6, 0]), handR: [-0.24, 0.95 + 0.25 * ges, 0.3 + 0.12 * ges], point: ges * 0.6});
      judge(S, f, {p: COURT.judge, deg: faceDeg(COURT.judge, p) * 0.5, gaze: add3(p, [0, 1.6, 0])});
    }}>
      <Chip f={f} at={wf(53, 'london')} out={at(54) - 4} x={700} y={80} text="FULL TRIAL · LONDON" col={BP.amber} />
      <Chip f={f} at={wf(53, 'shockingly')} out={at(54) - 4} x={700} y={130} text="AN AGGRESSIVE TURN" col={BP.red} />
      <Chip f={f} at={wf(54, 'swapped')} out={end - 4} x={680} y={440} text="SWAPPED BY THIEVES AT SEA?" col={BP.dim} />
      <Mark f={f} at={wf(54, 'thieves') + 4} out={end - 4} x={480} y={440} ok={false} s={0.7} />
    </CourtStage>
  );
};

/* 3 · Gupta ở bục nhân chứng: một lời cáo buộc ngược chấn động */
const Claim: Shot['C'] = ({f, end}) => {
  const ges = ramp(f, wf(55, 'stunning') - 8, 12);
  const c = cutCam(f, end, [{at: 12659, e: [[-2.5, 2.15, 13.3], [-2.75, 2.1, 13.05]], a: [[-4.6, 1.95, 11.3], [-4.6, 1.95, 11.35]], F: [880, 960]}]);
  return (
    <CourtStage f={f} c={c} build={(S) => {
      gupta(S, f, {p: GP, deg: faceDeg(GP, COURT.judge) - 20, gaze: add3(COURT.counselL, [0, 1.5, 0]), handL: [0.22, 1.1 + 0.14 * ges, 0.34 + 0.1 * ges], brow: 0.5 * ges});
      judge(S, f, {p: COURT.judge, deg: faceDeg(COURT.judge, GP) * 0.6, gaze: add3(GP, [0, 1.6, 0])});
    }}>
      <Chip f={f} at={wf(55, 'counter')} out={end + 30} x={680} y={440} text="COUNTER-ACCUSATION" col={BP.amber} />
    </CourtStage>
  );
};

/* 4 · theo Gupta: hai nhà giao dịch niken cấp cao của Trafigura ở Geneva và Mumbai biết từ ngày đầu không hề có niken */
const Traders: Shot['C'] = ({f, end}) => {
  const z = 1.15 + 0.15 * ez((f - at(56)) / 150);
  const ge = at2('GENEVA'), mu = at2('MUMBAI');
  const k = ez((f - wf(56, 'mumbai')) / 24);
  const arc: P2[] = Array.from({length: 24}, (_, i) => { const u = i / 23; return [ge[0] + (mu[0] - ge[0]) * u, ge[1] + (mu[1] - ge[1]) * u - Math.sin(u * Math.PI) * 70]; });
  return (
    <BoardFrame f={f}>
      <DotMap f={f} z={z * 0.9} c={[505, 200]}>
        <Glide p={arc} k={k} col={BP.red} w={2.4} f={f} flow />
        <CityPin f={f} at={wf(56, 'geneva')} p={ge} name="GENEVA" sub="SENIOR NICKEL TRADER" dx={-12} anchor="end" />
        <CityPin f={f} at={wf(56, 'mumbai')} p={mu} name="MUMBAI" sub="SENIOR NICKEL TRADER" />
      </DotMap>
      <Chip f={f} at={wf(56, 'claimed')} out={end - 6} x={480} y={66} text="GUPTA'S CLAIM" col={BP.amber} />
      <Chip f={f} at={wf(56, 'known')} out={end - 6} x={480} y={460} text="KNEW FROM DAY ONE: NO NICKEL?" col={BP.red} />
      <QMark f={f} at={wf(56, 'existed')} out={end - 6} x={700} y={420} size={56} />
    </BoardFrame>
  );
};

/* 5 · cũng theo lời Gupta: cần vốn cho kim loại cấp thấp (2019), nhân viên Trafigura gợi ý ghi giấy tờ là niken nguyên chất để qua duyệt tín dụng */
const Relabel: Shot['C'] = ({f, end}) => {
  const rl = clamp((f - wf(58, 'labeling') + 4) / 40), st = ez((f - wf(58, 'approval') + 4) / 8);
  const c = cutCam(f, end, [
    {at: at(57) - 8, e: [[-0.95, 1.57, -0.38], [-0.88, 1.49, -0.3]], a: [[-0.49, DESK.top, 0.17], [-0.49, DESK.top, 0.16]], F: [780, 860]},
    {at: wf(58, 'pass') - 10, e: [[-1.05, 1.42, 0.12], [-0.98, 1.38, 0.08]], a: [[-0.44, DESK.top, 0.1], [-0.44, DESK.top, 0.1]], F: [860, 920]},
  ]);
  mark('stampdesk', f, wf(58, 'approval') + 4);
  const P = (u: number, v: number): V3 => add3(add3(BOL.O, BOL.U, u), BOL.V, v);
  const sp: V3 = add3(P(0.74, 0.8), [0.06 * (1 - st), 0.1 * (1 - st), 0]);
  return (
    <DeskStage f={f} c={c} over={{mon1: <OnMon c={c} i={1}><Blotter f={f} hot={1} /></OnMon>, bol: <OnPaper c={c}><PaperBL f={f} relabel={rl} stamp={st} hot={rl > 0.1 && rl < 1 ? 1 : 0} /></OnPaper>}} build={(S) => {
      paperOnDesk(S);
      stamp(S, sp);
      trader(S, f, {p: [-0.3, 0, -0.34], deg: 180, lean: 14, gaze: P(0.5, 0.32), holdR: {p: add3(sp, [0, 0.105, 0]), touch: 'grip', a: [0, 1, 0], r: 0.022}, holdL: {p: P(0.08, 0.9), touch: 'tip'}});
    }}>
      <Chip f={f} at={wf(57, 'according')} out={end - 6} x={210} y={66} text="ACCORDING TO GUPTA" col={BP.amber} />
      <Chip f={f} at={wf(57, 'lower')} out={wf(58, 'labeling') - 4} x={700} y={110} text="LOWER-GRADE METALS · 2019" col={BP.dim} />
      <Leader c={c} p={P(0.55, 0.29)} f={f} at={wf(58, 'labeling')} out={end - 4} to={[560, 100]} text="LABELED AS PURE NICKEL" col={BP.red} />
      <Chip f={f} at={wf(58, 'internal')} out={end - 4} x={720} y={440} text="PASS INTERNAL CREDIT APPROVAL" col={BP.cobalt2} />
    </DeskStage>
  );
};

/* 6 · nếu lời Gupta đứng vững: Trafigura không còn là nạn nhân, mà là kẻ biết chuyện */
const Stakes: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(59) - 10, e: [[0.2, 4.6, 1.0], [0.2, 4.0, 2.6]], a: [[0, 1.2, 12], [0, 1.3, 12]], F: [520, 560]}]);
  return (
    <CourtStage f={f} c={c} build={(S) => {
      judge(S, f, {p: COURT.judge, deg: 0, gaze: [-2, 1.2, 9]});
      gupta(S, f, {p: GP, deg: faceDeg(GP, COURT.judge), gaze: add3(COURT.judge, [0, 1.6, 0])});
      barrister(S, f, {p: DEF, deg: faceDeg(DEF, COURT.judge), gaze: add3(GP, [0, 1.6, 0])});
      barrister(S, f, {p: [2.6, 0, 8.4], deg: faceDeg([2.6, 0, 8.4], GP), gaze: add3(GP, [0, 1.6, 0]), fem: true});
    }}>
      <Chip f={f} at={wf(59, 'missing')} out={at(60) - 4} x={480} y={80} text="NO LONGER JUST ABOUT MISSING METAL" col={BP.amber} />
      <Versus2 f={f} at={wf(60, 'innocent')} at2={wf(60, 'knowingly')} out={end - 6} y={420} a={['INNOCENT VICTIM?', 'TRAFIGURA']} b={['KNOWING PARTNER?', 'IF CLAIM HOLDS']} ka={0.85} kb={0.85} colA={BP.cobalt2} colB={BP.red} />
    </CourtStage>
  );
};

/* 7 · nhiều năm email, tin nhắn, ghi âm điện thoại, bảng tính nội bộ bị mổ xẻ từng dòng */
const KINDS: [string, number][] = [['EMAILS', 0], ['CHAT LOGS', 1], ['PHONE RECORDINGS', 2], ['INTERNAL SPREADSHEETS', 3]];
const Evidence: Shot['C'] = ({f, end}) => {
  const ts = [wf(61, 'emails'), wf(61, 'chat'), wf(61, 'phone'), wf(61, 'internal')];
  const scan = ((f - wf(61, 'dissected')) * 3.2) % 400;
  return (
    <BoardFrame f={f}>
      {Array.from({length: 24}, (_, i) => {
        const kind = i % 4, t = ts[kind] + Math.floor(i / 4) * 4, {k, o} = io(f, t);
        if (o <= 0.01) return null;
        const x = 90 + (i % 6) * 135, y = 110 + Math.floor(i / 6) * 92;
        return (
          <g key={i} opacity={o} transform={`translate(${x} ${y + 30 * (1 - k)}) rotate(${(i % 3) - 1})`}>
            <rect width={118} height={76} rx={3} fill={BP.panel} stroke={kind === 2 ? BP.amber : BP.line} strokeWidth={1.4} />
            {kind === 2
              ? Array.from({length: 22}, (_, j) => <rect key={j} x={10 + j * 4.5} y={40 - 4 - ((j * 7) % 13) * 1.4} width={2.4} height={8 + ((j * 7) % 13) * 2.8} fill={BP.amber} opacity={0.8} />)
              : [0, 1, 2, 3, 4].map((j) => <rect key={j} x={10} y={14 + j * 11} width={[90, 70, 96, 60, 80][(j + i) % 5]} height={4} fill={kind === 3 ? BP.green : BP.dim} opacity={0.7} />)}
            <text x={6} y={-6} fontFamily={TYPE} fontSize={9.5} fill={BP.dim}>{KINDS[kind][0]}</text>
          </g>
        );
      })}
      {f >= wf(61, 'dissected') && <rect x={70} y={100 + scan} width={820} height={3} fill={BP.cobalt2} opacity={0.6} />}
      <Chip f={f} at={wf(61, 'spotlight')} out={end - 4} x={480} y={480} text="DISSECTED LINE BY LINE" col={BP.amber} />
      <TypeLine f={f} at={at(61)} x={70} y={66} s="EVIDENCE · YEARS OF RECORDS" size={15} col={BP.ink} />
    </BoardFrame>
  );
};

export const ACT3: Shot[] = [
  {at: at(48), tr: {k: 'node', a: 'ROTTERDAM', b: 'LONDON', la: 'ROTTERDAM · 2023', lb: 'PART 3 · THE COURTROOM'}, C: Open3},
  {at: at(53) - 8, fade: 10, C: Turn},
  {at: 12640 + 18, hold: {at: 12640, len: 18, text: 'COUNTER-ACCUSATION'}, C: Claim},
  {at: at(56), tr: {k: 'node', a: 'LONDON', b: 'GENEVA', la: 'HIGH COURT · LONDON', lb: "GUPTA'S CLAIM · GENEVA — MUMBAI"}, C: Traders},
  {at: at(57) - 8, fade: 10, C: Relabel},
  {at: at(59) - 10, fade: 10, C: Stakes},
  {at: at(61) - 6, fade: 10, C: Evidence},
];
