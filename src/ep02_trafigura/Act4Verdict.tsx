/** PHẦN 4 · THE VERDICT AND THE PAPER ILLUSION — f14478–f18281 (câu 62–74): phán quyết 30/01/2026 của thẩm phán Pushpinder Saini,
 *  `[2026] EWHC 159 (Comm)` → `Pause ||` ở 501.14 s → bác bỏ hoàn toàn lời bào chữa ("phi lý về thương mại") → nhân viên Trafigura
 *  trong sạch, Gupta chịu trách nhiệm gian lận, truy thu tài sản, Dubai → tiền lệ về sự trung thực ngầm định → hàng triệu container
 *  được cấp vốn bằng giấy tờ số → một tờ giấy ai cũng tin → khoá một hộp phế liệu và để cỗ máy thương mại làm nốt phần còn lại. */
import {add3, clamp, ez, lerp, ramp, rnd, type V3} from '../core/CoreEng';
import {easeOutExpo, hitStop} from '../rules/motionTokens';
import {Chip, Reticle, mark} from '../ep01_dontlookup/Ep01Guide';
import {BP, BigStat, Chapter, cutCam, faceDeg} from './Ep02Assets';
import {at, wf} from './Ep02Data';
import {type Shot} from './Ep02Forensic';
import {COND, SANS} from '../core/CoreKit';
import {barrister, gupta, judge} from './Ep02Rooms';
import {boxPts, container, sealAt, type Box} from './Ep02Port';
import {BoardFrame, COURT, CourtStage, PortStage} from './Ep02Sets';
import {BillOfLading, BoxToken, CityPin, DotMap, Glide, LANE, LANE_MU, Mark, Panel, StampHit, TypeLine, Versus2, along, at2, io, mapXY, type P2} from './Ep02Board';

const GP: V3 = [-4.6, 0.55, 11.4];

/* 1 · tiêu đề phần + thẩm phán ở bục: 30/01/2026, phán quyết quét sạch khép lại vụ việc */
const Bench: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: at(62) - 6, e: [[0.3, 2.0, 6.4], [0.2, 2.1, 8.2]], a: [[0, 1.9, 15.4], [0, 2.0, 15.4]], F: [540, 600]},
    {at: wf(63, 'justice') - 10, e: [[1.3, 2.45, 12.6], [1.1, 2.45, 12.9]], a: [[0, 2.55, 15.6], [0, 2.55, 15.6]], F: [820, 880]},
  ]);
  const read = ramp(f, wf(63, 'delivered') - 8, 14);
  return (
    <CourtStage f={f} c={c} key2={[0, 6.6, 12]} aim={COURT.judge} build={(S) => {
      judge(S, f, {p: COURT.judge, deg: 0, lean: 4 * read, gaze: read > 0.5 ? [0.2, 2.25, 14.6] : [0, 1.4, 8], handR: [-0.2, 1.24, 0.4], handL: [0.2, 1.24, 0.4]});
      gupta(S, f, {p: GP, deg: faceDeg(GP, COURT.judge), gaze: add3(COURT.judge, [0, 1.6, 0])});
    }}>
      <Chapter f={f} from={at(62) - 4} to={at(63) + 30} no="PART 4" title="THE VERDICT AND THE PAPER ILLUSION" />
      <BigStat f={f} at={wf(63, 'january') - 4} out={end - 6} x={84} y={120} big="JAN 30, 2026" small="JUDGMENT" col={BP.amber} />
      <Chip f={f} at={wf(63, 'justice')} out={end - 6} x={720} y={420} text="JUSTICE PUSHPINDER SAINI" sub="COMMERCIAL COURT · LONDON" col={BP.cobalt2} />
      <Chip f={f} at={wf(63, 'judgment')} out={end - 6} x={720} y={480} text="[2026] EWHC 159 (Comm)" col={BP.amber} />
    </CourtStage>
  );
};

/* 2 · toà bác bỏ hoàn toàn: phi lý về thương mại — rủi ro hơn nửa tỉ đô đổi lấy biên lợi nhuận khiêm tốn */
const Absurd: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: 15053, e: [[-1.6, 2.3, 12.4], [-1.4, 2.3, 12.7]], a: [[0, 2.45, 15.6], [0, 2.45, 15.6]], F: [760, 820]},
    {at: wf(65, 'pointing') - 10, e: [[3.6, 3.2, 6.8], [3.2, 3.1, 7.4]], a: [[0, 1.8, 14], [-0.4, 1.8, 14]], F: [560, 590]},
  ]);
  const g = hitStop(f, wf(64, 'rejected'), 4);
  return (
    <CourtStage f={f} c={c} key2={[0, 6.6, 12]} aim={COURT.judge} build={(S) => {
      judge(S, f, {p: COURT.judge, deg: faceDeg(COURT.judge, [-2, 0, 9]) * 0.4, gaze: [-2.2, 1.5, 9], handR: [-0.22, 1.2 + 0.1 * ramp(g, wf(64, 'rejected') - 6, 6), 0.42]});
      barrister(S, f, {p: [-2.4, 0, 8.4], deg: faceDeg([-2.4, 0, 8.4], COURT.judge), gaze: add3(COURT.judge, [0, 1.6, 0])});
      gupta(S, f, {p: GP, deg: faceDeg(GP, COURT.judge), gaze: add3(COURT.judge, [0, 1.6, 0])});
    }}>
      <StampHit f={f} at={wf(64, 'rejected')} out={at(65) + 40} x={700} y={130} text="DEFENCE REJECTED" />
      <Chip f={f} at={wf(65, 'commercially')} out={end - 6} x={700} y={90} text="COMMERCIALLY ABSURD" col={BP.amber} />
      <Versus2 f={f} at={wf(65, 'expose')} at2={wf(65, 'modest')} out={end - 6} y={420} a={['RISK TO EMPLOYER', '> $500M']} b={['REWARD', 'MODEST MARGINS']} ka={1} kb={0.12} colA={BP.red} colB={BP.dim} />
    </CourtStage>
  );
};

/* 3 · nhân viên Trafigura được minh oan; Gupta chịu trách nhiệm gian lận quy mô lớn; lệnh truy thu tài sản, cuộc chiến cưỡng chế tới Dubai */
const Liable: Shot['C'] = ({f, end}) => {
  const dz = ez((f - wf(66, 'cross') + 10) / 40);
  return (
    <BoardFrame f={f}>
      <Panel x={70} y={80} w={360} h={150} title="TRAFIGURA EMPLOYEES" k={ez((f - wf(66, 'employees')) / 14)} col={BP.green}>
        <TypeLine f={f} at={wf(66, 'cleared')} x={18} y={80} s="CLEARED OF DISHONESTY" size={17} col={BP.green} font={COND} w={400} />
      </Panel>
      <Mark f={f} at={wf(66, 'dishonesty')} out={end - 4} x={390} y={180} ok s={0.8} />
      <Panel x={530} y={80} w={360} h={150} title="PRATEEK GUPTA" k={ez((f - wf(66, 'gupta')) / 14)} col={BP.red}>
        <TypeLine f={f} at={wf(66, 'liable')} x={18} y={80} s="LIABLE FOR FRAUD" size={17} col={BP.red} font={COND} w={400} />
        <TypeLine f={f} at={wf(66, 'massive')} x={18} y={112} s="ON A MASSIVE SCALE" size={12.5} col={BP.dim} />
      </Panel>
      <g opacity={dz}>
        <g transform="translate(0 210) scale(0.62) translate(160 0)">
          <DotMap f={f} k={0.8}>
            <CityPin f={f} at={wf(66, 'dubai') - 4} p={at2('DUBAI')} name="DUBAI COURTS" sub="THROUGHOUT 2026" />
            <CityPin f={f} at={wf(66, 'cross')} p={at2('LONDON')} name="LONDON" col={BP.cobalt2} dx={-12} anchor="end" />
            <Glide p={[at2('LONDON'), mapXY(30, 40), at2('DUBAI')]} k={ez((f - wf(66, 'enforcement')) / 30)} col={BP.amber} w={2.4} f={f} flow />
          </DotMap>
        </g>
      </g>
      <Chip f={f} at={wf(66, 'asset')} out={end - 4} x={250} y={290} text="ASSET RECOVERY ORDERS" sub="APPROACHING $0.5 BILLION" col={BP.amber} />
      <Chip f={f} at={wf(66, 'enforcement')} out={end - 4} x={250} y={360} text="CROSS-BORDER ENFORCEMENT" col={BP.cobalt2} />
    </BoardFrame>
  );
};

/* 4 · tiền lệ về sự trung thực ngầm định; và một lỗ hổng thầm lặng ở trái tim thương mại hiện đại (máy lùi lên trần phòng xử) */
const Precedent: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(67) - 10, e: [[0, 2.4, 9.6], [0, 6.4, 2.4]], a: [[0, 2.1, 15.4], [0, 1.4, 13]], F: [600, 520]}]);
  return (
    <CourtStage f={f} c={c} build={(S) => {
      judge(S, f, {p: COURT.judge, deg: 0, gaze: [0, 1.4, 8]});
      gupta(S, f, {p: GP, deg: faceDeg(GP, COURT.judge), gaze: add3(COURT.judge, [0, 1.6, 0])});
      barrister(S, f, {p: [-2.4, 0, 8.4], deg: faceDeg([-2.4, 0, 8.4], COURT.judge), gaze: add3(COURT.judge, [0, 1.6, 0])});
      barrister(S, f, {p: [2.6, 0, 8.4], deg: faceDeg([2.6, 0, 8.4], COURT.judge), gaze: add3(COURT.judge, [0, 1.6, 0]), fem: true});
    }}>
      <Chip f={f} at={wf(67, 'landmark')} out={at(68) - 4} x={480} y={80} text="LANDMARK PRECEDENT" sub="IMPLIED HONESTY IN COMMERCIAL CONTRACTS" col={BP.amber} />
      <Chip f={f} at={wf(68, 'quiet')} out={end - 4} x={480} y={450} text="A QUIET VULNERABILITY" col={BP.red} />
    </CourtStage>
  );
};

/* 5 · mỗi ngày hàng triệu container niêm phong vượt đại dương, cấp vốn hoàn toàn bằng giấy tờ số; tài chính chạy nhanh hơn kiểm định */
const Global: Shot['C'] = ({f, end}) => {
  const k = ez((f - wf(69, 'millions')) / 30);
  const lanes: P2[][] = [LANE, LANE_MU, [mapXY(-10, 36), mapXY(-30, 20)], [mapXY(32, 30), mapXY(29, 44)], [mapXY(56, 26), mapXY(72.8, 18.9)], [mapXY(4, 52), mapXY(-12, 56)]];
  const docs = [0, 1, 2, 3, 4, 5, 6, 7];
  return (
    <BoardFrame f={f}>
      <DotMap f={f} z={lerp(1, 0.92, ez((f - at(69)) / 200))}>
        {lanes.map((p, i) => <Glide key={i} p={p} k={k} f={f} flow w={i < 2 ? 2.6 : 1.6} />)}
        {Array.from({length: 80}, (_, i) => {
          const L = lanes[i % lanes.length], u = (((f - at(69)) * 0.0016 * (0.6 + rnd(i * 3.3) * 0.8) + rnd(i * 7.1)) % 1 + 1) % 1;
          return k > 0.5 && <BoxToken key={i} p={along(i % 2 ? L : [...L].reverse(), u)} s={0.5} o={0.85} />;
        })}
      </DotMap>
      <Chip f={f} at={wf(69, 'energy')} out={end - 6} x={170} y={420} text="ENERGY" col={BP.amber} />
      <Chip f={f} at={wf(69, 'grain')} out={end - 6} x={300} y={420} text="GRAIN" col={BP.amber} />
      <Chip f={f} at={wf(69, 'rare')} out={end - 6} x={450} y={420} text="RARE METALS" col={BP.amber} />
      {docs.map((i) => {
        const t = wf(69, 'digital') + i * 6, {o} = io(f, t, at(70) + 10);
        const u = clamp((f - t) / 40), x = lerp(660, 880, u), y = 120 + i * 14 + Math.sin(u * Math.PI) * -40;
        return o > 0.01 && <g key={i} opacity={o} transform={`translate(${x} ${y})`}><rect x={-12} y={-15} width={24} height={30} rx={2} fill={BP.panel} stroke={BP.cobalt2} strokeWidth={1.4} /><path d="M-7 -6H7M-7 0H7M-7 6H3" stroke={BP.dim} strokeWidth={1.4} /></g>;
      })}
      <Chip f={f} at={wf(69, 'banks')} out={at(70) + 10} x={770} y={70} text="BANKS ↔ TRADING DESKS" col={BP.cobalt2} />
      <Versus2 f={f} at={wf(70, 'speed')} at2={wf(70, 'physical')} out={end - 4} y={470} a={['SPEED OF FINANCE', 'FAST']} b={['PHYSICAL VERIFICATION', 'LAGGING']} ka={1} kb={0.22} colA={BP.amber} colB={BP.red} />
    </BoardFrame>
  );
};

/* 6 · vụ "niken ma" sụp đổ: không cần phần mềm tinh vi hay kẻ trộm có vũ trang — cảng đêm, cẩu bờ, dãy hộp kín */
const Truth: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(71) - 10, e: [[-52, 22, -44], [-34, 14, -30]], a: [[0, 2, 0], [0, 1, 0]], F: [520, 560]}]);
  return (
    <PortStage f={f} c={c} dense build={(S) => { container(S, {p: [0, 0, 0], L: 6.06, lod: 2, col: '#2E5A7A', seed: 4, seal: true}); }}>
      <Chip f={f} at={wf(71, 'ghost')} out={at(72) - 4} x={480} y={80} text="THE GHOST NICKEL COLLAPSE" col={BP.amber} />
      <Chip f={f} at={wf(72, 'software')} out={end - 4} x={300} y={460} text="SOPHISTICATED SOFTWARE" col={BP.dim} />
      <Mark f={f} at={wf(72, 'software') + 6} out={end - 4} x={130} y={460} ok={false} s={0.6} />
      <Chip f={f} at={wf(72, 'armed')} out={end - 4} x={680} y={460} text="ARMED THIEVES" col={BP.dim} />
      <Mark f={f} at={wf(72, 'armed') + 6} out={end - 4} x={540} y={460} ok={false} s={0.6} />
    </PortStage>
  );
};

/* 7 · chỉ cần biết tờ giấy nào ai cũng tin: khoá một hộp đầy thép phế liệu, niêm phong bấm chặt, cỗ máy thương mại làm nốt phần còn lại */
const HERO: Box = {p: [0, 0, 0], yaw: 0, L: 6.06, lod: 2, col: '#2E5A7A', seed: 4};
const Final: Shot['C'] = ({f, end}) => {
  const P = boxPts(HERO);
  const lock = wf(74, 'lock'), sh = hitStop(f, lock + 6, 4);
  const sd = easeOutExpo(clamp((sh - lock) / 8));
  const out = ez((f - wf(74, 'machinery')) / 120);
  mark('lockbox', f, lock + 6); mark('title', f, wf(74, 'machinery'));
  const c = cutCam(f, end, [
    {at: at(73) - 8, e: [[6.6, 1.6, 2.6], [5.8, 1.5, 2.2]], a: [[3.0, 1.1, 0.3], [3.0, 1.1, 0.36]], F: [680, 760]},
    {at: lock - 4, e: [[4.2, 1.2, 0.9], [4.0, 1.18, 0.82]], a: [[3.16, 1.04, 0.36], [3.16, 1.05, 0.36]], F: [980, 1040]},
    {at: wf(74, 'machinery') - 10, e: [[8, 2.6, 6], [40, 30, 50]], a: [[2, 1, 0], [0, 1, 0]], F: [600, 560]},
  ]);
  return (
    <PortStage f={f} c={c} dense build={(S) => {
      container(S, HERO);
      sealAt(S, P.seal, P.F, 0.06 * (1 - sd));
    }}>
      {f < lock && <g opacity={1 - ramp(f, lock - 14, 10)}><BillOfLading f={f} at={wf(73, 'piece') - 6} x={760} y={280} s={0.74} stampAt={wf(73, 'trusts')} rot={4} /></g>}
      <Chip f={f} at={wf(73, 'everyone')} out={lock - 6} x={760} y={60} text="THE PAPER EVERYONE TRUSTS" col={BP.amber} />
      <Reticle c={c} p={P.seal} f={f} at={lock + 6} out={wf(74, 'machinery')} r={26} col={BP.amber} />
      <Chip f={f} at={lock + 8} out={wf(74, 'machinery')} x={300} y={440} text="99.8% PURE NICKEL · ON PAPER" col={BP.cobalt2} />
      {out > 0.01 && (
        <g opacity={out} textAnchor="middle">
          <rect x={250} y={226} width={460} height={88} fill={BP.night} fillOpacity={0.72} />
          <text x={480} y={268} fontFamily={COND} fontSize={44} letterSpacing={3} fill={BP.ink}>THE PAPER ILLUSION</text>
          <text x={480} y={296} fontFamily={SANS} fontSize={13} fontWeight={800} letterSpacing={2.4} fill={BP.amber}>TRAFIGURA v. GUPTA · [2026] EWHC 159 (Comm)</text>
        </g>
      )}
      <rect width={960} height={540} fill={BP.night} opacity={ramp(f, end - 26, 24)} />
    </PortStage>
  );
};
export const ACT4: Shot[] = [
  {at: at(62), tr: {k: 'drop', no: 'JUDGMENT · COMMERCIAL COURT', title: '[2026] EWHC 159 (Comm)', value: 'JAN 30, 2026', pre: 18}, C: Bench},
  {at: 15034 + 18, hold: {at: 15034, len: 18, text: 'DEFENCE REJECTED.'}, C: Absurd},
  {at: at(66) - 8, fade: 10, C: Liable},
  {at: at(67) - 10, fade: 12, C: Precedent},
  {at: at(69) - 8, fade: 12, C: Global},
  {at: at(71) - 10, fade: 12, C: Truth},
  {at: at(73) - 8, fade: 10, C: Final},
];

