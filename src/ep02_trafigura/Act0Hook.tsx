/** HOOK f0–f3559 (câu 0–15): bãi container Rotterdam tháng 12/2022 → cắt niêm phong → vận đơn 99.8 % niken rơi xuống,
 *  vách thép tách đôi lộ phế liệu (Evidence Drop, khớp khoảng lặng 33.28 s) → gần 1.000 container (Tile-Wall Matrix)
 *  → $590 triệu biến mất → Toà Thượng thẩm London, hai lần `Pause ||` ở 76.04 s và 85.59 s. */
import React from 'react';
import {Glow} from '../core/CoreKit';
import {add3, clamp, ez, lerp, mix3, nrm3, pj, ramp, type V3} from '../core/CoreEng';
import {easeInAnticipate, easeOutWhip, gravityArc, hitStop} from '../rules/motionTokens';
import {strideAt} from '../core/MannequinBody';
import {Chip, Counter, Leader, Point, QMark, Reticle, mark} from '../ep01_dontlookup/Ep01Guide';
import {BP, BigStat, Tag, cutCam, faceDeg} from './Ep02Assets';
import {at, first, to, wf} from './Ep02Data';
import {type Shot} from './Ep02Forensic';
import {COND} from '../core/CoreKit';
import {BOX_H, boltCutter, boxPts, clipboard, container, cutterHolds, inspector, inspector2, sealAt, scrapHeap, torch, type Box, type Cutter} from './Ep02Port';
import {BoardFrame, COURT, CourtStage, PortStage} from './Ep02Sets';
import {barrister, gupta, judge} from './Ep02Rooms';
import {LossBoard, Mark, Panel, StampHit, TypeLine, YearBar} from './Ep02Board';

const HERO: Box = {p: [0, 0, 0], yaw: 0, L: 6.06, lod: 2, col: '#2E5A7A', seed: 4, seal: true};
const HP = boxPts(HERO);
/** hàng niken ca-tốt "theo giấy tờ": khung dây X-quang chiếu trong lòng container */
const Ghost: React.FC<{c: Parameters<typeof pj>[0]; k: number}> = ({c, k}) => {
  if (k <= 0.01) return null;
  const boxes: [V3, V3][] = [];
  for (let i = 0; i < 4; i++) for (const z of [-0.55, 0.55]) boxes.push([[-2.3 + i * 1.2, 0.15, z], [0.5, 0.17, 0.5]]);
  const E = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  return (
    <g fill="none" stroke="#7DF3FF" strokeLinejoin="round" opacity={k}>
      {boxes.map(([o, h], n) => {
        const P = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => pj(c, add3(o, [(b & 1 ? 1 : -1) * h[0], (b & 4 ? 2 : 0) * h[1] + 0.1, (b & 2 ? 1 : -1) * h[2]])));
        const d = E.map(([a, b]) => `M${P[a][0].toFixed(1)} ${P[a][1].toFixed(1)}L${P[b][0].toFixed(1)} ${P[b][1].toFixed(1)}`).join('');
        return <g key={n}><path d={d} strokeWidth={4} strokeOpacity={0.18} /><path d={d} strokeWidth={1.2} /></g>;
      })}
    </g>
  );
};

/* 1 · bãi cảng đêm đông: cẩu nhìn xuống, hai người kiểm định đi qua lối giữa các chồng container, kẹp hồ sơ dày */
const Yard: Shot['C'] = ({f, end}) => {
  const walk = wf(0, 'walked'), hands = at(1);
  mark('paper', f, hands + 8);
  const c = cutCam(f, end, [
    {at: 0, e: [[-46, 34, -52], [-30, 15, -34]], a: [[2, 0, 2], [3, 1.4, 0]], F: [600, 640]},
    {at: walk - 26, e: [[16, 1.7, 3.6], [13.2, 1.6, 3.2]], a: [[3, 1.4, 0.4], [3.6, 1.3, 0.3]], F: [560, 600]},
    {at: hands, e: [[6.9, 1.62, 1.5], [6.6, 1.55, 1.25]], a: [[5.6, 1.16, 0.55], [5.5, 1.12, 0.45]], F: [900, 960]},
  ], 0.12);
  // quãng đi từ x = 18 tới x = 5.4 (chậm dần, dừng trước cửa container)
  const d = 12.6 * ez(clamp((f - (walk - 60)) / 330));
  const x = 18 - d, st = 0.34;
  const ph = strideAt(d, st), still = d > 12.5;
  const cb: V3 = [x - 0.38, 1.12, 0.48];
  const CB = {l: nrm3([0, 0, -1]), u: nrm3([0.55, 0.84, 0]), f: nrm3([-0.84, 0.55, 0])};
  return (
    <PortStage f={f} c={c} build={(S) => {
      container(S, HERO);
      inspector(S, f, {p: [x + 0.15, 0, -0.7], deg: -90, ph: still ? undefined : ph + 1.1, st, gaze: f < hands ? HP.door : cb});
      inspector2(S, f, {p: [x, 0, 0.45], deg: -90, ph: still ? undefined : ph, st, gaze: cb, holdL: {p: add3(cb, CB.l, 0.12), touch: 'grip', a: CB.f, r: 0.006}, holdR: {p: add3(cb, CB.l, -0.12), touch: 'grip', a: CB.f, r: 0.006}});
      clipboard(S, cb, CB);
    }}>
      <Tag c={c} p={[2, BOX_H + 1.2, 0]} f={f} at={wf(0, 'port')} out={hands - 6} text="PORT OF ROTTERDAM" />
      <Chip f={f} at={wf(0, '2022')} out={hands - 10} x={110} y={60} text="DEC 2022" col={BP.amber} />
      {f >= hands && <TypeLine f={f} at={hands + 30} x={626} y={448} s="B/L · 99.8% PURE NICKEL · STAMPED ×6" size={14} col={BP.amber} />}
      <Leader c={c} p={cb} f={f} at={wf(1, 'stamped')} out={end - 6} to={[690, 110]} text="SHIPPING DOCUMENTS" sub="STAMPED" col={BP.amber} />
    </PortStage>
  );
};

/* 2 · container khoá kín: X-quang chiếu hàng "theo giấy" — niken ca-tốt 99.8 % */
const Promise: Shot['C'] = ({f, end}) => {
  const nk = wf(2, 'nickel');
  const c = cutCam(f, end, [
    {at: at(2), e: [[9.4, 2.2, -4.6], [8.2, 2.0, -4.1]], a: [[0.6, 1.2, 0], [1.2, 1.25, 0]], F: [560, 600]},
    {at: wf(2, 'millions') - 6, e: [[5.2, 3.6, 6.8], [4.4, 3.2, 6.0]], a: [[-0.6, 0.6, 0], [-0.4, 0.7, 0]], F: [560, 590]},
  ]);
  const k = ez((f - wf(2, 'supposed')) / 24) * (1 - ramp(f, end - 14, 12));
  return (
    <PortStage f={f} c={c} build={(S) => {
      container(S, HERO);
      inspector(S, f, {p: [5.0, 0, -0.75], deg: -98, gaze: HP.seal, look: undefined});
      inspector2(S, f, {p: [5.3, 0, 0.7], deg: -84, gaze: HP.door});
    }}>
      <Ghost c={c} k={k * (0.75 + 0.25 * Math.sin(f * 0.2))} />
      <Leader c={c} p={[-1.1, 0.5, 0.55]} f={f} at={nk} out={end - 6} to={[640, 120]} text="99.8% PURE NICKEL" sub="ON PAPER" col={BP.cobalt2} />
      <Chip f={f} at={wf(2, 'battery')} out={end - 6} x={700} y={470} text="BATTERY-GRADE" col={BP.amber} />
      <Point c={c} p={HP.seal} f={f} at={wf(2, 'locked')} out={nk - 4} dx={-120} dy={-60} text="SEALED" col={BP.amber} />
    </PortStage>
  );
};

/* 3 · kìm cộng lực: nâng → lấy đà → cắt (khựng 4 khung) → niêm phong rơi theo cung trọng lực → hai cánh cửa mở toang */
const SNAP = wf(3, 'snapped');
const SWING = wf(3, 'swung');
const Cut3: Shot['C'] = ({f, end}) => {
  const raise = ez((f - at(3)) / 36), ant = easeInAnticipate(clamp((f - (SNAP - 14)) / 12));
  const g = hitStop(f, SNAP, 4), cl = easeOutWhip(clamp((g - SNAP + 4) / 4));
  const open = f < SNAP - 14 ? lerp(0.25, 0.85, raise) : f < SNAP ? lerp(0.85, 1, ant) : 1 - cl;
  const back = ez((f - SWING) / 28);
  const tip: V3 = mix3([3.35, 0.45, 0.42], HP.seal, raise);
  const K: Cutter = {tip: mix3(tip, [3.9, 0.62, 0.36], back), d: nrm3([1, back > 0 ? lerp(0.16, 0.7, back) : lerp(0.9, 0.16, raise), 0.02]), n: nrm3([lerp(0, -0.7, back), 1, 0]), open: clamp(open + back * 0.4)};
  const H = cutterHolds(K);
  const doors = ez((f - SWING) / 42);
  mark('snap', f, SNAP); mark('doors', f, SWING); mark('lift', f, at(3) + 4);
  const sp = f > SNAP ? gravityArc([0, 0], [0.35, 1.03], clamp((f - SNAP) / 16), 0.4) : [0, 0];
  const c = cutCam(f, end, [
    {at: at(3), e: [[4.9, 1.55, 1.9], [4.6, 1.4, 1.6]], a: [[3.3, 1.02, 0.36], [3.2, 1.05, 0.36]], F: [820, 880]},
    {at: SNAP + 10, e: [[10.5, 1.9, 3.5], [9.4, 1.8, 3.0]], a: [[1.6, 1.2, 0], [1.9, 1.2, 0]], F: [600, 620]},
  ], f >= SNAP && f < SNAP + 6 ? 0.3 : 0.1);
  return (
    <PortStage f={f} c={c} build={(S) => {
      container(S, {...HERO, seal: false, open: doors});
      if (f < SNAP) sealAt(S, HP.seal, HP.F);
      else if (f < SNAP + 22) sealAt(S, add3(HP.seal, [sp[0], 0, 0]), HP.F, sp[1]);
      boltCutter(S, K);
      inspector(S, f, {p: [4.3 + 0.55 * back, 0, 0.36], deg: -90, lean: 8 * raise - 8 * back, gaze: K.tip, ...H});
      inspector2(S, f, {p: [5.8, 0, -1.35], deg: -62, gaze: f < SWING ? K.tip : HP.inside});
    }}>
      <Reticle c={c} p={HP.seal} f={f} at={wf(3, 'cutters')} out={SNAP + 4} r={30} />
      <Chip f={f} at={SNAP - 2} out={SNAP + 40} x={250} y={110} text="SEAL CUT" col={BP.red} />
    </PortStage>
  );
};

/* 4 · bên trong: đèn pin rọi vào đống thép carbon rỉ và phế liệu, không một gram niken */
const Scrap: Shot['C'] = ({f, end}) => {
  const tor: V3 = [3.55, 1.38, -0.45], aim: V3 = [-1.6, 0.4, 0.2];
  const sw = Math.sin(f * 0.05) * 0.35;
  const c = cutCam(f, end, [
    {at: at(4) - 30, e: [[4.4, 1.7, 0.9], [3.6, 1.55, 0.55]], a: [[-1.5, 0.6, 0], [-1.6, 0.5, -0.1]], F: [520, 560]},
    {at: wf(5, 'carbon') - 10, e: [[1.4, 1.1, 0.95], [0.7, 0.95, 0.7]], a: [[-1.4, 0.4, -0.3], [-1.8, 0.35, -0.4]], F: [600, 640]},
  ]);
  const beamA = add3(aim, [0, 0, sw]);
  return (
    <PortStage f={f} c={c} L={[{p: tor, c: [2.2, 2.0, 1.7], r: 9, d: nrm3([beamA[0] - tor[0], beamA[1] - tor[1], beamA[2] - tor[2]]), cut: 0.9}, {p: [-26, 30, 6], c: [0.8, 0.56, 0.3], r: 70}, {p: [40, 60, 80], c: [0.25, 0.35, 0.55], r: 400}]} build={(S) => {
      container(S, {...HERO, seal: false, open: 1});
      scrapHeap(S, [-1.3, 0.13, 0], HP.F, 3.6, 2.1, 1.05, 3, 90);
      torch(S, tor, nrm3([beamA[0] - tor[0], beamA[1] - tor[1], beamA[2] - tor[2]]));
      inspector(S, f, {p: [4.15, 0, -0.62], deg: -94, gaze: beamA, holdR: {p: add3(tor, nrm3([beamA[0] - tor[0], beamA[1] - tor[1], beamA[2] - tor[2]]), -0.12), touch: 'grip', a: nrm3([beamA[0] - tor[0], beamA[1] - tor[1], beamA[2] - tor[2]]), r: 0.02}});
    }}>
      <Glow c={c} p={tor} r={0.25} col="#FFF2D6" k={0.9} />
      <Counter f={f} at={wf(4, 'single') - 4} out={at(5) + 20} x={92} y={150} to={0} from={0} pre="" suf=" g" small="NICKEL INSIDE" col={BP.red} />
      <Leader c={c} p={[-1.0, 0.5, 0.4]} f={f} at={wf(5, 'carbon')} out={end - 6} to={[620, 120]} text="CARBON STEEL" col={BP.amber} />
      <Leader c={c} p={[-2.0, 0.35, -0.6]} f={f} at={wf(5, 'scrap')} out={end - 6} to={[620, 190]} text="SCRAP METAL" sub="WORTHLESS" col={BP.red} />
    </PortStage>
  );
};

/* 5 · một container giữa cảng bận rộn: tưởng là vụ tráo hàng lẻ */
const OneBox: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(6) - 20, e: [[22, 15, 18], [30, 22, 26]], a: [[0, 1, 0], [-2, 2, -2]], F: [600, 560]}]);
  const crane = 6 * Math.sin((f - at(6)) * 0.01);
  return (
    <PortStage f={f} c={c} crane={crane} build={(S) => {
      container(S, {...HERO, seal: false, open: 1});
      scrapHeap(S, [-1.3, 0.13, 0], HP.F, 3.6, 2.1, 1.05, 3, 40);
      inspector(S, f, {p: [4.6, 0, -0.9], deg: -100, gaze: HP.inside});
      inspector2(S, f, {p: [4.9, 0, 0.9], deg: -70, gaze: HP.inside});
    }}>
      <Reticle c={c} p={HP.door} f={f} at={wf(6, 'isolated')} out={end - 4} r={22} col={BP.amber} />
      <Chip f={f} at={wf(6, 'isolated') + 4} out={end - 4} x={680} y={120} text="ISOLATED SWITCH?" col={BP.amber} />
      <QMark f={f} at={wf(6, 'busy')} out={end - 4} x={812} y={210} size={70} />
    </PortStage>
  );
};

/* 6 · ma trận gần 1.000 container mở cửa trên nhiều bến, đếm số; câu 8: không cái nào có niken */
const Wall: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(7), e: [[-30, 46, -70], [-20, 40, -62]], a: [[-6, 0, -6], [-4, 0, -8]], F: [620, 660]}]);
  const kE = wf(8, 'empty');
  const doors = ez((f - at(7) - 20) / 90);
  return (
    <PortStage f={f} c={c} dense build={(S) => {
      for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) container(S, {p: [-34 + i * 7.2, 0, -26 + j * 3.4], L: 6.06, lod: 2, open: clamp(doors * 3 - (i + j) * 0.2), seed: i * 5 + j});
    }}>
      <Counter f={f} at={wf(7, '1') - 6} x={84} y={120} to={1000} dur={44} pre="~" small="CONTAINERS UNLOCKED" fmt col={BP.amber} />
      <Chip f={f} at={wf(7, 'multiple')} out={kE - 6} x={760} y={84} text="MULTIPLE TERMINALS" col={BP.cobalt2} />
      <StampHit f={f} at={kE} x={640} y={420} text="EMPTY OF NICKEL" sub="EVERY SINGLE ONE" />
    </PortStage>
  );
};

/* 7 · gần 600 triệu đô biến mất khỏi Trafigura */
const Vanish: Shot['C'] = ({f, end}) => {
  const k = ez((f - at(9)) / 20);
  return (
    <BoardFrame f={f}>
      <LossBoard f={f} at={wf(9, 'six') - 4} x={480} y={230} to={590e6} dur={50} label="TRAFIGURA · DEC 2022" />
      <Panel x={300} y={340} w={360} h={104} title="TRAFIGURA" k={ez((f - wf(9, 'trafigura')) / 18)} col={BP.amber}>
        <TypeLine f={f} at={wf(9, 'largest')} x={16} y={56} s="ONE OF THE LARGEST COMMODITY" size={13} />
        <TypeLine f={f} at={wf(9, 'largest') + 18} x={16} y={78} s="TRADING GROUPS ON EARTH" size={13} />
      </Panel>
      {Array.from({length: 26}, (_, i) => {
        const t = (f - wf(9, 'silently') - i * 3) / 60;
        if (t <= 0 || t > 1) return null;
        return <text key={i} x={240 + ((i * 97) % 480)} y={230 - 140 * t} fontFamily={COND} fontSize={22} fill={BP.red} opacity={(1 - t) * 0.8 * k}>$</text>;
      })}
      <Chip f={f} at={first(9)} out={end - 6} x={480} y={88} text="ALMOST $600,000,000" sub="SILENTLY VANISHED" col={BP.red} />
    </BoardFrame>
  );
};

/* 8 · giới tài chính tưởng là trò "tráo hàng" của một nhà buôn kim loại người Ấn — Prateek Gupta, trong phòng xử London */
const Assumed: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: at(10) - 10, e: [[2.4, 2.4, 3.2], [1.4, 2.2, 4.4]], a: [[-3.6, 1.3, 11], [-4.2, 1.4, 11.2]], F: [560, 620]},
  ]);
  const GP: V3 = [-4.6, 0.55, 11.3];
  return (
    <CourtStage f={f} c={c} build={(S) => {
      gupta(S, f, {p: GP, deg: faceDeg(GP, COURT.judge), gaze: add3(COURT.judge, [0, 1.6, 0])});
      judge(S, f, {p: COURT.judge, deg: faceDeg(COURT.judge, GP) * 0.6, gaze: add3(GP, [0, 1.5, 0])});
      barrister(S, f, {p: [-1.8, 0, 8.2], deg: faceDeg([-1.8, 0, 8.2], GP), gaze: add3(GP, [0, 1.6, 0])});
    }}>
      <Leader c={c} p={add3(GP, [0, 1.62, 0])} f={f} at={wf(10, 'prateek')} out={end - 4} to={[620, 110]} text="PRATEEK GUPTA" sub="METALS DEALER · INDIA" col={BP.amber} />
      <Chip f={f} at={wf(10, 'bait')} out={end - 4} x={300} y={430} text="BAIT AND SWITCH?" col={BP.cobalt2} />
      <QMark f={f} at={wf(10, 'switch')} out={end - 4} x={430} y={400} size={60} />
    </CourtStage>
  );
};

/* 9 · Gupta bước vào Toà Thượng thẩm London, đi dọc lối giữa tới bục nhân chứng */
const Walk: Shot['C'] = ({f, end}) => {
  const t0 = at(11) - 10, d = 6.2 * ez(clamp((f - t0) / 150)), st = 0.33;
  const p: V3 = [lerp(-0.4, -3.6, clamp(d / 6.2)), 0, 3.6 + d * 0.92];
  const still = d > 6.15;
  const c = cutCam(f, end, [
    {at: t0, e: [[1.8, 1.6, 1.2], [0.8, 1.6, 4.6]], a: [[-1.2, 1.3, 7], [-2.6, 1.3, 9.6]], F: [520, 560]},
    {at: at(12) - 6, e: [[-1.4, 1.55, 13.6], [-1.7, 1.5, 13.2]], a: [[-3.6, 1.45, 9.4], [-3.6, 1.4, 9.6]], F: [700, 740]},
  ]);
  return (
    <CourtStage f={f} c={c} build={(S) => {
      gupta(S, f, {p, deg: faceDeg([-0.4, 0, 3.6], [-3.6, 0, 9.3]) + ((((faceDeg(p, COURT.judge) - faceDeg([-0.4, 0, 3.6], [-3.6, 0, 9.3])) % 360) + 540) % 360 - 180) * clamp((d / 6.2 - 0.6) * 2.5), ph: still ? undefined : strideAt(d, st), st, gaze: mix3(add3(add3(p, [0, 1.55, 0]), nrm3([-3.2, 0, 5.7]), 4), add3(COURT.judge, [0, 1.6, 0]), clamp(d / 6.2 - 0.6) * 2.5)});
      judge(S, f, {p: COURT.judge, deg: faceDeg(COURT.judge, p) * 0.5, gaze: add3(p, [0, 1.5, 0])});
      barrister(S, f, {p: [2.2, 0, 8.2], deg: faceDeg([2.2, 0, 8.2], p), gaze: add3(p, [0, 1.6, 0]), fem: true});
    }}>
      <Chip f={f} at={wf(11, 'london') - 2} out={at(12) - 8} x={250} y={70} text="HIGH COURT · LONDON" col={BP.amber} />
      <Chip f={f} at={wf(12, 'scrap')} out={end - 4} x={640} y={440} text="CONTAINERS HELD SCRAP" col={BP.ink} />
      <Mark f={f} at={wf(12, 'deny') + 8} out={end - 4} x={460} y={440} ok />
    </CourtStage>
  );
};

/* 10 · Gupta ở bục nhân chứng thừa nhận, rồi tung cáo buộc ngược về bữa trưa năm 2019 */
const Admit: Shot['C'] = ({f, end}) => {
  const GP: V3 = [-4.6, 0.55, 11.4];
  const ges = ramp(f, wf(14, 'claiming') - 10, 16) * (1 - ramp(f, wf(14, 'lunch') + 20, 20));
  const c = cutCam(f, end, [
    {at: first(13) - 10, e: [[-2.6, 2.2, 13.3], [-2.9, 2.15, 13.0]], a: [[-4.6, 1.9, 11.2], [-4.6, 1.95, 11.3]], F: [900, 980]},
    {at: at(14) - 8, e: [[-0.2, 2.3, 9.0], [-0.8, 2.2, 9.5]], a: [[-4.4, 1.7, 11.4], [-4.2, 1.7, 11.6]], F: [620, 680]},
  ]);
  return (
    <CourtStage f={f} c={c} build={(S) => {
      gupta(S, f, {p: GP, deg: faceDeg(GP, COURT.judge) - 25, gaze: f < at(14) ? COURT.bench : add3(COURT.counselL, [0, 1.5, 0]), handR: [-0.22, 1.18 + 0.16 * ges, 0.36 + 0.12 * ges], point: ges});
      judge(S, f, {p: COURT.judge, deg: faceDeg(COURT.judge, GP) * 0.6, gaze: add3(GP, [0, 1.6, 0])});
      barrister(S, f, {p: [-2.4, 0, 8.3], deg: faceDeg([-2.4, 0, 8.3], GP), gaze: add3(GP, [0, 1.6, 0])});
    }}>
      <Chip f={f} at={wf(13, 'never')} out={at(14) - 4} x={700} y={420} text="NO NICKEL · EVER" col={BP.red} />
      <Chip f={f} at={wf(14, 'bombshell')} out={end - 6} x={700} y={92} text="COUNTER-CLAIM" sub="TRAFIGURA STAFF KNEW?" col={BP.amber} />
      <YearBar f={f} at={wf(14, 'lunch') - 6} out={end - 6} x={680} y={480} w={300} years={[2019, 2020, 2021, 2022]} k={0} hot={2019} />
      <Chip f={f} at={wf(14, '2019')} out={end - 6} x={530} y={440} text="LUNCH · 2019" col={BP.cobalt2} />
    </CourtStage>
  );
};

/* 11 · tháng 1/2026 thẩm phán ra phán quyết; dấu vết giấy tờ dẫn về một điểm mù của vận tải toàn cầu */
const Verdict0: Shot['C'] = ({f, end}) => {
  const rv = wf(15, 'reveals');
  if (f >= rv - 10) {
    const c = cutCam(f, end, [{at: rv - 10, e: [[40, 30, 52], [30, 22, 40]], a: [[0, 1, 0], [0, 1.5, 0]], F: [560, 600]}]);
    return (
      <PortStage f={f} c={c} build={(S) => { container(S, {...HERO, seal: true}); }}>
        <Reticle c={c} p={HP.door} f={f} at={wf(15, 'blind')} out={end} r={26} col={BP.amber} />
        <Chip f={f} at={wf(15, 'blind') + 2} out={end} x={680} y={110} text="ONE BLIND SPOT" col={BP.amber} />
        <BigStat f={f} at={wf(15, 'half')} out={end} x={84} y={460} big="~$590M" small="A HALF-BILLION-DOLLAR HOLE" col={BP.red} />
      </PortStage>
    );
  }
  const c = cutCam(f, end, [{at: at(15) - 10, e: [[0.2, 2.6, 10.2], [0.1, 2.5, 11.4]], a: [[0, 2.1, 15.6], [0, 2.15, 15.6]], F: [620, 720]}]);
  const gav = wf(15, 'verdict');
  return (
    <CourtStage f={f} c={c} key2={[0, 6.6, 12]} aim={COURT.judge} build={(S) => {
      judge(S, f, {p: COURT.judge, deg: 0, gaze: [0, 1.2, 9], handR: [-0.2, 1.22, 0.42 + 0.04 * Math.sin((f - gav) * 0.4) * ramp(f, gav, 4)]});
    }}>
      <BigStat f={f} at={wf(15, 'january') - 4} out={rv - 12} x={84} y={120} big="JAN 30, 2026" small="VERDICT" col={BP.amber} />
      <Chip f={f} at={wf(15, 'british')} out={rv - 12} x={700} y={460} text="[2026] EWHC 159 (Comm)" col={BP.cobalt2} />
      <TypeLine f={f} at={wf(15, 'paper')} x={560} y={110} s="PAPER TRAIL → 2019–2022" size={15} col={BP.ink} />
    </CourtStage>
  );
};

export const ACT0: Shot[] = [
  {at: 0, C: Yard},
  {at: at(2) - 8, fade: 10, C: Promise},
  {at: at(3) - 6, C: Cut3},
  {at: at(4), tr: {k: 'drop', no: 'B/L · ROTTERDAM · DEC 2022', title: 'BILL OF LADING', value: '99.8% PURE NICKEL', pre: 28}, C: Scrap},
  {at: at(6) - 12, fade: 12, C: OneBox},
  {at: at(7), tr: {k: 'tile', labels: ['~1,000 CONTAINERS', 'MULTIPLE TERMINALS']}, C: Wall},
  {at: at(9) - 10, fade: 10, C: Vanish},
  {at: at(10) - 12, fade: 12, C: Assumed},
  {at: 2281 + 18, hold: {at: 2281, len: 18, text: 'HIGH COURT · LONDON'}, C: Walk},
  {at: 2568 + 18, hold: {at: 2568, len: 18, text: 'NEVER ANY NICKEL.'}, C: Admit},
  {at: at(15) - 12, fade: 12, C: Verdict0},
];
export {to};
