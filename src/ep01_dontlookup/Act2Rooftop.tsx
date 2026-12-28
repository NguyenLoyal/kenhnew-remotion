/** PART 2 · THREE YEARS ON A ROOFTOP 7297–10518: hai nhà nghiên cứu → bộ thu thụ động $800 → ba năm quét 39 vệ tinh → phòng lab bóc khung, lộ plaintext */
import React from 'react';
import {DOCU, Glow, Motes} from '../core/CoreKit';
import {ID, add3, clamp, ez, f2, hx, lerp, mix3, mul3, pulse, pj, ramp, rnd, sub3, type HCam, type V3} from '../core/CoreEng';
import {emitMat, mulc, n3, plainMat, setc, type Scn} from '../core/CoreRay';
import {type Hold} from '../core/MannequinBody';
import {easeInBack, easeOutExpo, hitStop, springOut} from '../rules/motionTokens';
import {Counter, GGREEN, HudLock, Point, QMark} from './Ep01Guide';
import {grassG, plain, world} from './Ep01World';
import {RoofStage, rigB, rigger, RIGGER_S, tabletter, type RoofMode} from './Ep01Roof';
import {
  PText, plate, AM, BRASS, BigStat, COPPER, CY, Chapter, Cone, DARK, LAB, PARTS, Path3, RADIO, RD, SLATE, STEEL, Stage, Tag, WHITE, aimFr, at, azEl,
  beam, carRadio, cutCam, footRing, geoPt, globe, globeFr, labSet, packets, rain, resA, resB, rigPts, roofRig, tunerCard, wf,
  type Rig,
} from './Ep01Assets';
import {Timeline, type Shot} from './Ep01Forensic';
import {geoSat, linkPair, satDish, type Sat} from './Ep01Sat';

const P2 = PARTS[2];
const BEAM = '#1296B5';
const MONO = "Consolas, 'Courier New', monospace";
const RIG0: V3 = [0, 0, 1];

/* 1 · thẻ chương */
const Title: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: P2.from, e: [[-4.6, 0.9, -5.0], [-3.7, 1.1, -4.6]], a: [[-0.9, 2.1, 1], [-0.8, 2.0, 1]], F: [660, 690]}]);
  const rig: Rig = {p: RIG0, az: 120 + 46 * ez((f - P2.from) / 90), el: 36, s: 1.4};
  return (
    <RoofStage f={f} c={c} mode="night" spin={(f - P2.from) * 0.01} build={(S) => rigB(S, rig)}>
      <Glow c={c} p={rigPts(rig).dish} r={2} col={DOCU.cyan} k={0.22} />
      <Chapter f={f} from={P2.from} to={end} no="PART TWO" title="Three Years on a Rooftop" />
    </RoofStage>
  );
};

/* 2 · hai nhà nghiên cứu, hai trường đại học */
const Team: Shot['C'] = ({f, end}) => {
  const c2 = wf(30, 'san') - 14, c3 = wf(30, 'decided') + 6;
  const k = ez((f - c3 - 4) / 46);
  const rig: Rig = {p: RIG0, az: lerp(214, 222, k), el: lerp(24, 36, k), s: RIGGER_S, tri: true};
  const c = cutCam(f, end, [
    {at: at(30), e: [[3.5, 2.1, -2.9], [2.7, 1.8, -2.3]], a: [[-0.25, 1.05, 1.2], [-0.25, 1.1, 1.2]], F: [600, 620]},
    {at: c2, e: [[2.1, 1.55, -1.5], [1.6, 1.5, -1.8]], a: [[-0.3, 1.15, 1.1], [-0.35, 1.15, 1.1]], F: [560, 580]},
    {at: c3, e: [[2.1, 0.8, -1.3], [2.0, 0.95, -1.8]], a: [[0.1, 1.2, 1.05], [0.1, 1.3, 1.05]], F: [600, 610]},
  ]);
  return (
    <RoofStage f={f} c={c} build={(S) => {
      roofRig(S, rig);
      tabletter(S, f, {p: [-1.45, 0, 1.3], deg: 48});
      rigger(S, f, rig, {t0: at(30) + 4, stop: c3, flip: -1});
    }}>
      <Tag c={c} p={[-1.45, 1.95, 1.3]} f={f} at={wf(30, 'san')} out={c3 - 8} text="UC SAN DIEGO" col={DOCU.cyan} />
      <Tag c={c} p={[0.45, 1.95, 0.6]} f={f} at={wf(30, 'maryland') - 12} out={c3 - 8} text="UMD" col={DOCU.amber} />
      <Glow c={c} p={rigPts(rig).lnb} r={0.8} col={DOCU.cyan} k={0.5 * k} />
    </RoofStage>
  );
};

/* 3 · niềm tin cũ: sóng phủ cả lục địa thì hẳn phải mã hóa */
const Believed: Shot['C'] = ({f, end}) => {
  const k = easeOutExpo(clamp((f - wf(31, 'satellite') + 4) / 56));
  const F = globeFr(-98 + (f - at(31)) * 0.04, 24), C: V3 = [0.3, -0.5, 0], sat = geoPt(C, F, 3.7, 0, -96), o: Sat = {p: sat, F: aimFr(sub3(C, sat)), s: 0.36, t: f, aim: C};
  const c = cutCam(f, end, [{at: at(31), e: [[4.6, 3.6, -6.0], [3.4, 3.0, -6.6]], a: [[0.1, -0.75, -1], [0, -0.8, -1]], F: [560, 590]}]);
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, 1.6]} build={(S) => {
      globe(S, C, F, 1.6, {lon: -96, k});
      geoSat(S, o);
      linkPair(S, o, C, 1.6, geoPt(C, F, 1.6, 38, -112), f, k, 1.1);
    }}>
      <Cone c={c} from={satDish(o, 'tx')} ring={footRing(C, sub3(sat, C), 1.6, k)} k={0.75 * k} />
    </Stage>
  );
};
const Assumed: Shot['C'] = ({f, end}) => {
  const shut = wf(31, 'encrypting'), sens = wf(31, 'sensitive');
  const hit = f >= shut + 4 ? hitStop(f, shut + 4, 4) : 0;
  const c = cutCam(f, end, [{at: 7883, e: [[-3.6, 1.0, -4.6], [-2.0, 0.6, -5.0]], a: [[0.1, 0.1, 0], [0.1, 0.0, 0]], F: [680, 720]}], 0.1 + (hit ? 0.05 : 0));
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      // ống luồng dữ liệu chạy ngang, khiên khoá HUD phẳng nằm đè phía trước
      S.grp(STEEL);
      for (const x of [-2.3, 2.3]) S.tor([x, 0.15, 0.55], 0.44, 0.05, {l: [0, 1, 0], u: [1, 0, 0], f: [0, 0, 1]});
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.5;
        S.cap([-2.3, 0.15 + Math.sin(a) * 0.44, 0.55 + Math.cos(a) * 0.44], [2.3, 0.15 + Math.sin(a) * 0.44, 0.55 + Math.cos(a) * 0.44], 0.014);
      }
      for (let i = -1; i <= 1; i++) packets(S, [[-3.6, 0.15 + i * 0.18, 0.55], [3.6, 0.15 + i * 0.18, 0.55]], 9, f * 0.007 + i * 0.13, CY, 0.09);
    }}>
      <Glow c={c} p={[0, 0.15, 0.55]} r={2.2} ry={0.9} col={DOCU.cyan} k={0.35} />
      <HudLock f={f} at={shut - 4} x={pj(c, [0, 0.15, 0])[0]} y={pj(c, [0, 0.15, 0])[1]} s={2.2} col={GGREEN} slam />
      <QMark f={f} at={wf(31, 'must')} out={shut - 8} x={480} y={250} size={150} />
      <QMark f={f} at={sens} x={770} y={210} size={104} />
      <Tag c={c} p={[0, -0.95, -0.5]} f={f} at={shut + 6} text="ASSUMED LOCKED" col={DOCU.amber} size={18} />
    </Stage>
  );
};

/* 4 · công trình gốc */
const Paper: Shot['C'] = ({f, end}) => {
  const k = clamp(springOut(clamp((f - at(32) + 2) / 26)), 0, 1.05);
  const [t1, t2, t3] = [wf(32, "don't") - 4, wf(32, 'look') - 2, wf(32, 'up') - 2];
  const c = cutCam(f, end, [{at: at(32), e: [[-1.3, 1.9, -2.5], [-0.5, 1.62, -2.3]], a: [[0.05, 1.32, 0], [0, 1.4, 0]], F: [720, 760]}]);
  const y = lerp(0.2, 0.62, k), W = 1.12, H = 1.46, x0 = -W / 2, z = 0;
  const P = plate(c, [x0, y + H, z - 0.002]);
  const line = (a: number) => clamp((f - a) / 10);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      S.grp(plainMat('#CBD5E1', 0.2));
      for (let i = 2; i >= 0; i--) S.bx([x0 + 0.02 * i, y - 0.015 * i, 0.012 + i * 0.022], [x0 + W + 0.02 * i, y + H - 0.015 * i, 0.024 + i * 0.022], 0.003);
      S.quad([x0, y, z], [W, 0, 0], [0, H, 0], [0, 0, -1], (h) => { setc(h, hx('#EEF2F7')); h.em = 0.35; }, {id: 'pg', ao: false});
      S.grp(BRASS);
      S.bx([-0.12, y + H - 0.05, -0.03], [0.12, y + H + 0.05, 0.1], 0.012);
      S.grp(SLATE);
      S.cyl([0, 0, 0.12], 0.06, 0.5);
      S.cyl([0, 0.05, 0.14], Math.max(0.1, y + 0.3), 0.03);
    }} over={{pg: (
      <g fontFamily={SANS_} fill="#0F172A">
        <text transform={P.mx(9, 26)} fontSize={13.5} fontWeight={800} opacity={f2(line(t1))}>DON'T</text>
        <text transform={P.mx(9, 41)} fontSize={13.5} fontWeight={800} opacity={f2(line(t2))}>LOOK</text>
        <text transform={P.mx(56, 41)} fontSize={13.5} fontWeight={800} opacity={f2(line(t3))}>UP</text>
        <polygon points={P.q(9, 47, 94 * line(t3 + 4), 1.2)} fill="#0E7FA6" />
        <text transform={P.mx(9, 56)} fontSize={5.4} fontWeight={700} fill="#0E7FA6">ACM CCS '25</text>
        <text transform={P.mx(103, 56)} fontSize={5.4} fontWeight={700} fill="#0E7FA6" textAnchor="end">OCT 2025</text>
        {Array.from({length: 26}, (_, i) => (
          <polygon key={i} points={P.q(i % 2 ? 58 : 9, 63 + Math.floor(i / 2) * 5.6, (rnd(i * 5) > 0.8 ? 28 : 45) * line(at(32) + i), 1.9)} fill="#A9B7C9" />
        ))}
      </g>
    )}}>
      <Glow c={c} p={[0, 1.4, 0.8]} r={1.8} col={DOCU.sky} k={0.22} />
    </Stage>
  );
};
const SANS_ = "'Segoe UI', Arial, sans-serif";

/* 5 · không xin quyền đặc biệt, không máy tình báo: cánh cửa đóng → bàn đồ cuối tuần */
const Door: Shot['C'] = ({f, end}) => {
  const cost = wf(33, 'expensive') - 8;
  const c = cutCam(f, end, [
    {at: at(33), e: [[-2.4, 1.6, -4.4], [-1.4, 1.55, -3.9]], a: [[0.2, 1.4, 1], [0.1, 1.4, 1]], F: [600, 620]},
    {at: cost, e: [[7.6, 1.9, -3.4], [6.8, 1.7, -3.3]], a: [[5.4, 1.2, 1], [5.4, 1.2, 1]], F: [600, 620]},
  ]);
  const no = ramp(f, wf(33, 'corporations') - 6, 14);
  const reach = ez((f - at(33) - 4) / 26);
  const dim = 1 - 0.75 * ramp(f, cost + 44, 22);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      S.quad([-6, 0, -5], [18, 0, 0], [0, 0, 10], [0, 1, 0], plainMat('#33425C', 0.35));
      S.grp(plainMat('#3E4F6E', 0.15));
      S.bx([-6, 0, 1.3], [-1.35, 7, 1.6], 0.01);
      S.bx([1.35, 0, 1.3], [12, 7, 1.6], 0.01);
      S.bx([-1.4, 2.75, 1.3], [1.4, 7, 1.6], 0.01);
      S.grp(STEEL);
      for (const d of [-1, 1]) {
        S.bx([d > 0 ? 0.015 : -1.33, 0.02, 1.38], [d > 0 ? 1.33 : -0.015, 2.73, 1.48], 0.02);
        S.cap([d * 0.16, 1.0, 1.3], [d * 0.16, 1.5, 1.3], 0.025);
      }
      S.grp(SLATE);
      for (const d of [-1, 1]) S.bx([d * 0.75 - 0.42, 0.4, 1.36], [d * 0.75 + 0.42, 2.35, 1.4], 0.01);
      S.grp(DARK);
      S.bx([1.6, 1.15, 1.24], [1.86, 1.55, 1.32], 0.02);
      S.grp(emitMat(DOCU.red, 0.35 + 0.65 * no));
      S.ell([1.73, 1.44, 1.235], 0.035);
      // đầu ngón tay phải chạm hẳn vào đầu đọc thẻ, mắt nhìn đúng chỗ chạm
      resB(S, f, {p: [1.62, 0, 0.78], deg: 172, lean: 4 * reach, gaze: [1.73, 1.32, 1.24],
        ...(reach > 0.35 ? {holdR: {p: [1.73, 1.32, lerp(1.0, 1.238, clamp((reach - 0.35) / 0.65))], touch: 'tip', n: [0, 0, 1]}} : {handR: [-0.2, lerp(0.88, 1.25, reach / 0.35), lerp(0.08, 0.3, reach / 0.35)]})});
      // giá máy thu chuyên dụng
      S.grp(DARK);
      for (const x of [4.4, 5.5]) {
        S.bx([x, 0.05, 0.5], [x + 0.95, 2.3, 1.2], 0.02);
      }
      for (const x of [4.4, 5.5]) for (let i = 0; i < 7; i++) {
        S.grp(i % 3 ? SLATE : STEEL);
        S.bx([x + 0.05, 0.16 + i * 0.3, 0.46], [x + 0.9, 0.4 + i * 0.3, 0.52], 0.012);
        S.grp(emitMat(i % 2 ? DOCU.green : DOCU.amber, dim * (0.55 + 0.45 * Math.sin(f * 0.12 + i * 2 + x))), {cast: false});
        for (let j = 0; j < 4; j++) S.ell([x + 0.14 + j * 0.09, 0.28 + i * 0.3, 0.455], 0.018);
      }
    }}>
      <Point c={c} p={[0.75, 1.9, 1.36]} f={f} at={wf(33, 'special') - 4} out={cost - 8} dx={150} dy={-60} text="NO SPECIAL ACCESS" col={DOCU.red} />
      <Point c={c} p={[5.45, 1.75, 0.46]} f={f} at={wf(33, 'intelligence') - 4} dx={150} dy={-70} text="NOT NEEDED" col={DOCU.red} />
    </Stage>
  );
};
/** xưởng sửa đồ tại nhà: tường gỗ, bảng treo dụng cụ, kệ thùng */
const garage = (S: Scn) => {
  S.quad([-8, 0, -6], [16, 0, 0], [0, 0, 8.6], [0, 1, 0], (h) => { setc(h, hx('#5A616D')); mulc(h, 0.8 + 0.3 * n3(h.x * 1.3, 2, h.z * 1.3) + 0.12 * n3(h.x * 9, 2, h.z * 9)); h.gl = 0.15; });
  S.quad([-4.2, 0, -6], [0, 0, 8.6], [0, 5, 0], [1, 0, 0], plainMat('#93836E', 0.1, 10, {n: 0.08, fr: 5}));
  S.quad([-8, 0, 2.6], [16, 0, 0], [0, 5, 0], [0, 0, -1], (h) => { setc(h, hx('#A9977F')); const u = h.x / 0.42 - Math.floor(h.x / 0.42); h.dt = 1; mulc(h, u < 0.05 ? 0.62 : 0.86 + 0.16 * rnd(Math.floor(h.x / 0.42) * 3.1) + 0.12 * n3(h.x * 14, h.y * 1.2, 1)); });
  S.grp((h) => { setc(h, hx('#C3A273')); const p = Math.hypot(h.x / 0.075 - Math.floor(h.x / 0.075) - 0.5, h.y / 0.075 - Math.floor(h.y / 0.075) - 0.5); if (p < 0.13) { h.dt = 1; mulc(h, 0.5); } });
  S.bx([-1.9, 1.2, 2.52], [0.9, 2.5, 2.57], 0.01);
  S.grp(STEEL);
  for (let i = 0; i < 6; i++) { const x = -1.65 + i * 0.26, L = 0.62 - i * 0.07; S.cap([x, 2.3, 2.48], [x, 2.3 - L, 2.48], 0.018); S.tor([x, 2.3 - L - 0.04, 2.48], 0.04, 0.016, {l: [1, 0, 0], u: [0, 0, 1], f: [0, 1, 0]}); }
  S.grp(plainMat('#C24A47', 0.5, 24));
  for (let i = 0; i < 3; i++) S.cap([0.1 + i * 0.22, 2.3, 2.48], [0.1 + i * 0.22, 2.12, 2.48], 0.026);
  S.grp(STEEL);
  for (let i = 0; i < 3; i++) S.cap([0.1 + i * 0.22, 2.12, 2.48], [0.1 + i * 0.22, 1.78 + i * 0.07, 2.48], 0.009);
  S.grp(plainMat('#6E5038', 0.2, 16, {n: 0.1, fr: 9}));
  for (const y of [1.25, 1.95]) S.bx([1.25, y, 2.12], [3.9, y + 0.04, 2.58], 0.006);
  for (let i = 0; i < 8; i++) {
    const x = 1.36 + (i % 4) * 0.62, y = i < 4 ? 1.29 : 1.99;
    S.grp(plainMat(['#C79A62', '#2E8B9E', '#8A93A3', '#D0A24C'][(i * 3) % 4], 0.15, 12));
    S.bx([x, y, 2.18], [x + 0.36 + 0.14 * rnd(i), y + 0.24 + 0.16 * rnd(i * 3), 2.5], 0.012);
  }
};
const Hobby: Shot['C'] = ({f, end}) => {
  const a = wf(33, 'shopped') - 12;
  const c = cutCam(f, end, [{at: a, e: [[1.9, 1.9, -2.5], [0.9, 1.7, -2.7]], a: [[0, 1.05, 0.2], [0, 1.05, 0.2]], F: [600, 630]}]);
  const land = (i: number) => clamp(springOut(clamp((f - a - 4 - i * 9) / 20)), 0, 1.06);
  return (
    <Stage f={f} c={c} kind="day" build={(S) => {
      garage(S);
      S.grp(plainMat('#A87A50', 0.3, 24, {n: 0.1, fr: 9}));
      S.bx([-1.5, 0.74, -0.35], [1.5, 0.8, 0.6], 0.012);
      S.grp(DARK);
      for (const x of [-1.4, 1.4]) for (const z of [-0.28, 0.52]) S.bx([x - 0.03, 0, z - 0.03], [x + 0.03, 0.74, z + 0.03], 0.005);
      // hộp giao hàng đang mở, đồ mua lẻ xếp trên bàn
      S.grp(plainMat('#C79A62', 0.05, 10, {n: 0.06, fr: 14}));
      S.bx([-1.35, 0.8, -0.1], [-0.65, 1.22, 0.42], 0.008);
      S.bx([-1.31, 0.86, -0.06], [-0.69, 1.4, 0.38], 0.004, {cut: true});
      S.box([-1.42, 1.27, 0.16], [0.012, 0.13, 0.25], 0.003, aimFr([0.4, 0, 1]));
      S.box([-0.56, 1.24, 0.16], [0.012, 0.13, 0.25], 0.003);
      tunerCard(S, [-0.2, 0.814 + 0.7 * (1 - land(0)), 0.2], 1.5);
      S.grp(DARK);
      const m = add3([0.35, 0.8, 0.2], [0, 0.8 * (1 - land(1)), 0]);
      S.cyl(m, 0.24, 0.12, 0.12, ID, 0.02);
      S.grp(BRASS);
      S.tor(add3(m, [0, 0.245, 0]), 0.1, 0.014);
      S.grp(STEEL);
      S.cyl(add3(m, [0, 0.24, 0]), 0.1, 0.035);
      S.grp(COPPER);
      for (let i = 0; i < 4; i++) S.tor(add3([0.85, 0.815 + i * 0.024, -0.02], [0, 0.9 * (1 - land(2)), 0]), 0.15 - i * 0.004, 0.012);
      // hai tay tựa mép bàn chờ đồ, rồi giữ lấy thẻ thu và thân mô-tơ
      const g = ez((f - a - 30) / 18), lift = 0.09 * Math.sin(Math.PI * g);
      resA(S, f, {p: [0.08, 0, 0.88], deg: 0, lean: lerp(24, 31, g) + 0.6 * Math.sin(f * 0.05), gaze: [0.1, 0.85, 0.1],
        holdR: {p: mix3([-0.3, 0.802, 0.46], [-0.3, 0.83, 0.3], g).map((v, i) => (i === 1 ? v + lift : v)) as V3, touch: 'palm', n: [0, -1, 0]},
        holdL: {p: mix3([0.48, 0.802, 0.46], [0.42, 0.93, 0.31], g).map((v, i) => (i === 1 ? v + lift : v)) as V3, touch: 'palm', n: mix3([0, -1, 0], [-0.55, 0, -0.85], g), curl: lerp(0.12, 0.45, g)},
      });
    }}>
      <Point c={c} p={[0.35, 1.0, 0.1]} f={f} at={wf(33, 'weekend') - 4} dx={120} dy={-80} text="HOBBY PARTS" col={DOCU.green} />
    </Stage>
  );
};

/* 6 · từng món linh kiện phổ thông rồi ráp thành $800 */
const Tally: Shot['C'] = ({f, end}) => {
  const sum = wf(34, 'totaling') - 4;
  const pop = (i: number) => clamp(springOut(clamp((f - at(34) - i * 24) / 22)), 0, 1.08);
  const ex = 1 - clamp(easeInBack(clamp((f - sum) / 24)), -0.12, 1);
  const rig: Rig = {p: [0.35, 0, 0], az: 150 + (f - at(34)) * 0.16, el: 32, s: 1.1, ex: [ex, ex, ex], show: [pop(0), pop(1), pop(2), pop(3)]};
  const hit = f >= sum + 24 ? hitStop(f, sum + 24, 4) : 0;
  const c = cutCam(f, end, [
    {at: at(34), e: [[-2.2, 2.4, -4.6], [-1.2, 2.0, -4.6]], a: [[0.1, 1.62, 0], [0.1, 1.62, 0]], F: [500, 520]},
    {at: sum - 8, e: [[1.5, 1.2, -4.9], [0.5, 1.4, -4.5]], a: [[-0.35, 1.35, 0], [-0.4, 1.3, 0]], F: [660, 680]},
  ], 0.1 + (hit ? 0.05 : 0));
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      S.grp(SLATE);
      S.cyl([0.35, -0.12, 0], 0.11, 1.7);
      S.grp(CY, {cast: false});
      S.tor([0.35, -0.03, 0], 1.7, 0.012);
      roofRig(S, rig);
    }}>
      <Motes c={c} f={f} box={[[-3, 0, -1], [3, 3, 3]]} n={26} k={0.35} col={DOCU.sky} vy={0.004} wind={0.002} r={0.012} />
      <Tag c={c} p={[0.35, -0.32, -1.7]} f={f} at={wf(34, '-shelf') - 6} out={sum - 14} text="OFF-THE-SHELF RIG (~$800)" col={DOCU.green} />
      <Counter f={f} at={wf(34, '$800') - 14} x={76} y={126} to={800} pre="$" small="TOTAL HARDWARE" size={92} />
    </Stage>
  );
};

/* 7 · chỉ nhận xuống, không phát lên */
const DownOnly: Shot['C'] = ({f, end}) => {
  const never = wf(35, 'sent') - 14;
  const rig: Rig = {p: [0.4, 0, 1], az: 24, el: 56, s: 1.35};
  const P = rigPts(rig), up = azEl(24, 56);
  const far = add3(P.dish, up, 14);
  const k = easeOutExpo(clamp((f - at(35) - 6) / 40));
  // thử mũi tên phát lên: bật khỏi chảo rồi tắt ngấm
  const tr = pulse(f, never, 8, 14, 12), rise = 0.9 * ez((f - never) / 18);
  const c = cutCam(f, end, [
    {at: at(35), e: [[-4.4, 1.0, -3.6], [-3.7, 1.0, -4.0]], a: [[1.0, 2.9, 1.6], [0.8, 2.8, 1.6]], F: [600, 620]},
    {at: never - 6, e: [[2.9, 1.0, -3.9], [2.4, 1.1, -4.3]], a: [[0, 2.35, 1.2], [0, 2.4, 1.2]], F: [590, 600]},
  ]);
  const o = add3(P.dish, add3([0, 0, 0], P.B.l, 0.85));
  return (
    <RoofStage f={f} c={c} mode="night" build={(S) => {
      rigB(S, rig);
      for (let i = -1; i <= 1; i++) {
        const b = add3(P.dish, P.B.l, i * 0.36);
        beam(S, add3(b, up, 14), add3(b, up, 0.12), {k, col: BEAM, m: CY, n: 14, ph: f * 0.012 + i * 0.21, size: 0.06, r: 0.006});
      }
      if (tr > 0.02) {
        S.grp(RD, {cast: false, ao: 0});
        const tip = add3(o, up, 0.3 + rise);
        S.cap(o, tip, 0.03 * tr);
        S.cap(tip, add3(add3(tip, up, -0.2), P.B.u, 0.16), 0.03 * tr);
        S.cap(tip, add3(add3(tip, up, -0.2), P.B.u, -0.16), 0.03 * tr);
      }
    }}>
      <Glow c={c} p={P.lnb} r={0.9} col={DOCU.cyan} k={0.55 * k} />
      <Tag c={c} p={[0.4, 0.3, 0]} f={f} at={at(35) + 22} out={never - 14} text="RECEIVE ONLY" col={DOCU.cyan} />
      <Counter f={f} at={wf(35, 'single') - 6} x={76} y={126} from={99} to={0} dur={20} small="SIGNALS SENT UPWARD" col={DOCU.red} size={92} />
      <Path3 c={c} pts={[P.dish, far]} col={DOCU.cyan} w={0.8} k={0.3 * k} />
    </RoofStage>
  );
};

/* 8 · hoàn toàn thụ động, như bật radio ô tô */
const Passive: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(36), e: [[1.5, 3.9, 4.4], [0.7, 3.5, 4.1]], a: [[0, 1.7, 0.9], [0, 1.6, 0.8]], F: [620, 640]}]);
  const rig: Rig = {p: RIG0, az: 10, el: 48, s: 1.35};
  const P = rigPts(rig);
  return (
    <RoofStage f={f} c={c} mode="dusk" build={(S) => {
      rigB(S, rig);
      rain(S, [-1.8, 0.2, -0.4], [1.8, 5, 2.4], 20, f * 0.013, CY, mul3(P.B.f, -1), 0.24, 0.009);
      // luồng chạy trong cáp từ đầu thu xuống thẻ
      const g = (x: number, y: number, z: number): V3 => add3(RIG0, mul3([x, y, z], 1.35));
      packets(S, [P.lnb, P.dish, g(0.03, 1.05, -0.08), g(0.045, 0.6, -0.09), g(0.08, 0.1, -0.16), g(0.45, 0.05, -0.44), P.card], 9, f * 0.012, CY, 0.05);
    }}>
      <Glow c={c} p={P.dish} r={1.2} col={DOCU.cyan} k={0.35} />
      <Point c={c} p={P.card} f={f} at={wf(36, 'passive') - 8} dx={-100} dy={-70} text="PASSIVE" col={DOCU.cyan} />
    </RoofStage>
  );
};
const Dial: React.FC<{c: HCam; u: number; f: number}> = ({c, u, f}) => {
  const W = RADIO.w * 100, H = RADIO.h * 100, P = plate(c, [RADIO.x, RADIO.y + RADIO.h, RADIO.z - 0.002]);
  return (
    <g fontFamily={SANS_}>
      {Array.from({length: 41}, (_, i) => <polygon key={i} points={P.q(12 + i * 4, 17, 0.7, i % 5 ? 4 : 8)} fill="#5A3A1C" />)}
      {[88, 92, 96, 100, 104, 108].map((n, i) => <text key={n} transform={P.mx(12 + i * 32, 13)} fontSize={6.5} fontWeight={700} textAnchor="middle" fill="#5A3A1C">{n}</text>)}
      <text transform={P.mx(12, 40)} fontSize={5.4} fontWeight={700} fill="#8A5A2C">FM  MHz</text>
      {STN.map((s, i) => {
        const k = clamp(1 - Math.abs(u - s) / 0.07);
        return Array.from({length: 7}, (_, j) => {
          const h = (1 + 5 * Math.abs(Math.sin(f * 0.22 + j * 1.3 + i))) * k + 0.6;
          return <polygon key={`${i}-${j}`} points={P.q(12 + s * 160 - 9 + j * 2.7, 34 - h, 1.6, h * 1.4)} fill="#0E7FA6" opacity={f2(0.25 + 0.75 * k)} />;
        });
      })}
      <polygon points={P.q(11 + u * 160, 5, 2, H - 9)} fill="#D93A34" />
      <polygon points={P.q(0, 0, W, H)} fill="none" stroke="#7A5230" strokeWidth={1.6} />
    </g>
  );
};
const STN = [0.2, 0.52, 0.83];
const Radio: Shot['C'] = ({f, end}) => {
  const grass = grassG(0.5);
  const [a, b, d] = [wf(36, 'turning'), wf(36, 'stations'), wf(36, 'floating')];
  const u = 0.06 + 0.14 * ez((f - a) / 34) + 0.32 * ez((f - b + 14) / 30) + 0.31 * ez((f - d + 4) / 26);
  const c = cutCam(f, end, [
    {at: wf(36, 'no') - 6, e: [[-2.4, 1.7, -3.6], [-1.2, 1.4, -2.9]], a: [[0.1, 0.95, 0], [0.05, 0.88, 0]], F: [680, 720]},
    {at: b - 14, e: [[0.9, 1.15, -2.0], [0.3, 1.0, -1.85]], a: [[0.1, 0.85, 0], [0.05, 0.85, 0]], F: [740, 760]},
  ]);
  const w = world('cityDusk', c, f, {yaw: 20, fd: 60, keyAz: 205, keyEl: 34});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      // đường làng chiều tối nhìn qua kính lái, nắp capô phía trước
      plain(S, w, -2.4, (h) => {
        if (Math.abs(h.x) < 7) { setc(h, hx('#4A5160')); mulc(h, 0.85 + 0.25 * n3(h.x * 1.5, 1, h.z * 0.6)); if (Math.abs(h.x) < 0.16 && h.z / 7 - Math.floor(h.z / 7) < 0.5) setc(h, hx('#E3B75C')); if (Math.abs(Math.abs(h.x) - 6.4) < 0.12) setc(h, hx('#DCE3EC')); } else grass(h);
      });
      S.grp(plainMat('#8C3F3C', 0.8, 40));
      S.bx([-4.6, -0.6, 1.5], [4.6, 1.12, 5.4], 0.45);
      S.grp(DARK);
      S.bx([-9, -3, 0.35], [9, 0.05, 0.6], 0.02);
      S.quad([-9, -1.5, -7], [18, 0, 0], [0, 0, 7.4], [0, 1, 0], plainMat('#2A2F3B', 0.05, 8, {n: 0.1, fr: 12}));
      S.tor([-3.5, 1.05, -0.75], 1.05, 0.075, {l: [1, 0, 0], u: [0, 0.32, -0.947], f: [0, 0.947, 0.32]});
      carRadio(S, u);
      rain(S, [-3, 1.95, 0.8], [3, 4.4, 3], 14, f * 0.014, AM, [0.2, -1, 0], 0.2, 0.01);
    }} over={{dial: <Dial c={c} u={u} f={f} />}}>
      <Glow c={c} p={[0, 0.85, -0.1]} r={1.4} ry={0.6} col={DOCU.amber} k={0.3} />
      <Tag c={c} p={[0, 0.2, -0.1]} f={f} at={b + 4} text="JUST LISTENING" col={DOCU.amber} />
    </Stage>
  );
};

/* 9 · ba năm: cùng một góc mái, trời đổi, mô-tơ quét */
const sweepAz = (f: number) => {
  const u = (f - at(37)) / 190;
  return -62 + 124 * (0.5 - 0.5 * Math.cos(clamp(u) * Math.PI * 3));
};
const sweep = (mode: RoofMode): Shot['C'] => {
  const Sweep: Shot['C'] = ({f}) => {
    const c = cutCam(f, 9406, [{at: at(37), e: [[-3.3, 1.7, -4.6], [2.6, 2.1, -5.0]], a: [[0.1, 1.9, 1], [-0.1, 1.95, 1]], F: [620, 640]}]);
    const rig: Rig = {p: RIG0, az: sweepAz(f), el: 44 - 10 * Math.abs(sweepAz(f)) / 62, s: 1.45};
    const P = rigPts(rig);
    return (
      <RoofStage f={f} c={c} mode={mode} spin={(f - at(37)) * 0.05} build={(S) => rigB(S, rig)}>
        <Glow c={c} p={P.motor} r={0.5} col={DOCU.amber} k={0.3} />
        <Point c={c} p={P.motor} f={f} at={wf(37, 'motorized') + 4} out={wf(37, 'southern')} dx={110} dy={50} text="MOTOR SWEEP" col={DOCU.amber} />
        <BigStat f={f} at={at(37) + 8} out={9396} x={76} y={110} big="3 YEARS" small="ONE ROOFTOP" col={DOCU.cyan} />
      </RoofStage>
    );
  };
  return Sweep;
};
const SDay = sweep('day'), SDusk = sweep('dusk'), SNight = sweep('night');
const Lock39: Shot['C'] = ({f, end}) => {
  const a = 9410, z = wf(37, 'visible') + 8;
  const n = clamp((f - a) / (z - a)) * 39;
  const pos = (i: number): V3 => { const t = (i / 38) * 2 - 1; return [t * 17, 15.5 - 8.5 * t * t, 22 - 5 * t * t]; };
  const cur = pos(Math.min(38, n));
  const c = cutCam(f, end, [{at: 9406, e: [[-1.2, 1.0, -5.8], [0.8, 1.0, -6.4]], a: [[0, 4.6, 6], [0, 4.7, 6]], F: [450, 470]}]);
  const d = sub3(cur, [0, 1.9, 1]);
  const rig: Rig = {p: RIG0, az: (Math.atan2(d[0], d[2]) * 180) / Math.PI, el: (Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180) / Math.PI, s: 1.45};
  const P = rigPts(rig);
  return (
    <RoofStage f={f} c={c} mode="night" build={(S) => {
      rigB(S, rig);
      for (let i = 0; i < 39; i++) {
        const p = pos(i), k = clamp(springOut(clamp((n - i) / 3)), 0, 1.15);
        S.grp(k > 0.4 ? AM : STEEL, {cast: false, ao: 0});
        S.box(p, mul3([0.13, 0.13, 0.13], 1 + 0.5 * k), 0.03);
        S.grp(k > 0.4 ? CY : plainMat('#3E5F92'), {cast: false, ao: 0});
        for (const s of [-1, 1]) S.box(add3(p, [0, s * 0.42, 0]), mul3([0.09, 0.22, 0.03], 1 + 0.4 * k), 0.01);
      }
      if (n < 39) beam(S, cur, add3(P.dish, P.B.f, 0.1), {col: BEAM, m: CY, n: 16, ph: f * 0.02, size: 0.07, r: 0.01});
    }}>
      <Path3 c={c} pts={Array.from({length: 39}, (_, i) => pos(i))} col={DOCU.sky} w={0.9} k={0.35} />
      {n < 39 && <Path3 c={c} pts={[cur, P.dish]} col={DOCU.cyan} w={1.2} k={0.6} glow />}
      <Glow c={c} p={cur} r={1.6} col={DOCU.cyan} k={n < 39 ? 0.6 : 0} />
      <BigStat f={f} at={9412} x={76} y={110} big={String(Math.max(1, Math.round(n)))} small="GEO SATELLITES" col={DOCU.cyan} />
    </RoofStage>
  );
};

/* 10 · màn hình phòng lab: nhiễu → tường mã xáo trộn → plaintext */
/** Khung mẫu dựng đúng cấu trúc chuẩn: BBHEADER DVB-S2 (10 byte, có CRC-8) · GSE (4) · IPv4 (20) · UDP (8) · dữ liệu (36).
 *  Địa chỉ thuộc dải tài liệu RFC 5737, nội dung là mẫu minh hoạ, không trích từ dữ liệu của nghiên cứu. */
const FRAME = '72000000bcc80000005ce0420800450000401a2b40004011343ec000020ec6336402c350c35a002c1dbf7374617475733d4f4b206c696e6b3d7570206d6f64653d4155544f20616c61726d3d300a'.match(/../g) as string[];
const LAY = [
  {n: 10, name: 'BBFRAME', col: '#E8A33A'}, {n: 4, name: 'GSE', col: '#D98A6A'}, {n: 20, name: 'IPv4', col: '#7FB4E6'},
  {n: 8, name: 'UDP', col: '#A9A4F0'}, {n: 36, name: 'PAYLOAD', col: '#7DEBFF'},
];
const layOf = FRAME.map((_, i) => { let k = 0, s = 0; while (i >= (s += LAY[k].n)) k++; return k; });
/** dòng nhật ký đã ẩn danh: địa chỉ và mã trạm bị che */
const LOG: [string, string][] = [
  ['UDP  36', 'status=OK link=up mode=AUTO alarm=0'], ['TCP 118', 'login user=****** pass=******'], ['UDP  52', 'unit=## temp=21.4C door=CLOSED'],
  ['TCP 240', 'Subject: shift report, attached'], ['UDP  44', 'unit=## pump=ON valve=OPEN ack=1'], ['TCP  96', 'sync inventory: 14 items updated'],
  ['UDP  36', 'status=OK link=up mode=AUTO alarm=0'], ['TCP 172', 'msg to=****** "arriving at 18:40"'],
];
const HEX = '0123456789ABCDEF';
const hexB = (s: number) => HEX[Math.floor(rnd(s * 1.71) * 16)] + HEX[Math.floor(rnd(s * 2.93 + 4) * 16)];
const junk = (row: number, n: number, t: number) => Array.from({length: Math.ceil(n / 3)}, (_, i) => hexB(row * 37.1 + i * 5.3 + Math.floor(t + rnd(i + row) * 9) * 1.7)).join(' ');
/** sóng mang trên phổ: [tâm, nửa bề rộng, mức], u 0..1 */
const CAR: [number, number, number][] = [[0.1, 0.035, 0.5], [0.24, 0.06, 0.78], [0.385, 0.03, 0.42], [0.55, 0.085, 0.94], [0.73, 0.04, 0.6], [0.83, 0.025, 0.36], [0.93, 0.028, 0.52]];
const psd = (u: number, s: number) => {
  let v = 0.09;
  for (const [m, b, a] of CAR) { const d = Math.abs(u - m) / b, e = clamp((1.12 - d) / 0.24); v = Math.max(v, a * (0.5 - 0.5 * Math.cos(Math.PI * e))); }
  return clamp(v + (rnd(u * 913.7 + s * 17.31) - 0.5) * 0.1);
};
const WF_COL = ['#123257', '#174670', '#1C5E8A', '#2480A0', '#36A6B4', '#6CC7A6', '#B4DC8C', '#F0D27A'];
export const Screen: React.FC<{c: HCam; f: number; mode: 'static' | 'text'; k: number; scroll: number}> = ({c, f, mode, k, scroll}) => {
  const W = LAB.w * 100, H = LAB.h * 100, P = plate(c, [LAB.x, LAB.y + LAB.h, LAB.z - 0.006]);
  const t = Math.floor(f / 3), lock = mode === 'text';
  const X0 = 6, XW = 82, SY = 16, SH = 38, WY = 62, NR = 40, NC = 68, RX = 97, RW = W - RX - 5;
  const at2 = (u: number, v: number) => P.q(u, v, 0, 0).split(' ')[0];
  const line = Array.from({length: 111}, (_, i) => {
    const u = i / 110, v = 0.6 * psd(u, t) + 0.4 * psd(u, 3);
    return at2(X0 + u * XW, SY + SH * (1 - v));
  });
  const cells: string[] = WF_COL.map(() => '');
  for (let r = 0; r < NR; r++) for (let i = 0; i < NC; i++) {
    const v = psd((i + 0.5) / NC, t - r) * (0.8 + 0.2 * Math.sin((t - r) * 0.23 + i * 0.9)) + (rnd(i * 3.1 + (t - r) * 7.7) - 0.5) * 0.2, q = clamp(Math.floor(v * 8.4), 0, 7);
    if (q > 0) cells[q] += `M${P.q(X0 + (i * XW) / NC, WY + r * 1.46, XW / NC + 0.05, 1.5).split(' ').join('L')}Z`;
  }
  // lớp vỏ thứ i bóc xong khi k đi qua (i+1)/5
  const peel = (i: number) => (lock ? clamp(k * 5.4 - i) : 0);
  const step = lock ? Math.min(4, Math.floor(k * 5.4)) : -1;
  const T = (u: number, v: number, s: string, size: number, fill: string, n?: number) => <PText P={P} u={u} v={v} s={s} size={size} fill={fill} n={n} />;
  return (
    <g fontFamily={MONO} fontWeight={700}>
      <polygon points={P.q(0, 0, W, H)} fill="#0B1830" />
      <polygon points={P.q(0, 0, W, 10)} fill="#142947" />
      {T(X0, 7, 'RF SPECTRUM', 5, '#BFD4EA')}
      {T(RX, 7, lock ? 'DECODED STREAM' : 'DEMOD OUTPUT', 5, '#BFD4EA')}
      {T(W - 38, 6.8, lock ? 'FRAME LOCK' : 'NO FRAMING', 4.6, lock ? '#6EE7B7' : '#E8A33A')}
      <polygon points={P.q(92, 10, 0.5, H - 10)} fill="#25466E" />
      {/* phổ công suất: lưới dB, vệt đỉnh, sóng mang đang khoá */}
      {[0, 1, 2, 3, 4].map((i) => <polygon key={i} points={P.q(X0, SY + (i * SH) / 4, XW, 0.25)} fill="#25466E" />)}
      <polygon points={P.q(X0 + XW * 0.455, SY, XW * 0.19, SH)} fill="#4FD8F2" opacity={lock ? 0.16 : 0.06} />
      <polygon points={`${at2(X0, SY + SH)} ${line.join(' ')} ${at2(X0 + XW, SY + SH)}`} fill="#2FA3B5" opacity={0.28} />
      <polyline points={line.join(' ')} fill="none" stroke="#7DEBFF" strokeWidth={1.1} strokeLinejoin="round" />
      {T(X0, 60, 'WATERFALL', 3.8, '#7F9CBD')}
      {T(X0 + XW - 24, 60, 'FREQUENCY', 3.8, '#7F9CBD')}
      <polygon points={P.q(X0, WY, XW, NR * 1.46)} fill={WF_COL[0]} />
      {cells.map((d, i) => (d ? <path key={i} d={d} fill={WF_COL[i]} /> : null))}
      {!lock && Array.from({length: 17}, (_, r) => <g key={r}>{T(RX, 19 + r * 6.3, junk(r + 3, 45, f / 4), 4.9, r % 3 ? '#3F658C' : '#6F95B8')}</g>)}
      {lock && LAY.map((l, i) => {
        const x = RX + [0, 27, 43, 62, 78][i], on = i <= step;
        return (
          <g key={l.name}>
            <polygon points={P.q(x, 13.5, l.name.length * 2.5 + 3.4, 7.4)} fill={on ? l.col : '#1C3557'} opacity={i === step ? 1 : on ? 0.55 : 1} />
            {T(x + 1.7, 18.8, l.name, 4.5, on ? '#0B1830' : '#5F7FA5')}
          </g>
        );
      })}
      {lock && FRAME.map((b, i) => {
        const r = i >> 4, l = layOf[i], op = peel(l), dead = l < 4 && step > l;
        return <g key={i} opacity={dead ? 0.5 : 1}>{T(RX + (i % 16) * 7.4 + (i % 16 > 7 ? 1.6 : 0), 28.5 + r * 5.8, b, 4.7, op > 0 ? LAY[l].col : '#4F7499', 2)}</g>;
      })}
      {lock && <polygon points={P.q(RX, 56, RW, 0.4)} fill="#25466E" />}
      {lock && Array.from({length: 10}, (_, r) => {
        const row = r + Math.floor(scroll), y = 63.5 + (r - (((scroll % 1) + 1) % 1)) * 6.6;
        const [m, s] = LOG[((row % LOG.length) + LOG.length) % LOG.length], open = clamp((k - 0.72) * 14 - r * 0.32);
        const o = clamp(Math.min((y - 57) / 5, (H + 1 - y) / 5));
        if (open <= 0 || o <= 0) return null;
        return (
          <g key={r} opacity={f2(o)}>
            {T(RX, y, m, 4.7, '#7F9CBD')}
            {T(RX + 22, y, s.slice(0, Math.ceil(s.length * open)), 4.9, '#7DEBFF')}
          </g>
        );
      })}
      <polygon points={P.q(W - 45, H - 6.6, 45, 6.6)} fill="#0B1830" />
      {T(W - 42, H - 2.4, 'ILLUSTRATIVE DATA', 3.9, '#7F9CBD')}
    </g>
  );
};
/** hai người ở bàn lab: tay tựa hẳn lên mặt bàn; w = độ hào hứng, tay trong của B đưa lên chỉ màn hình */
const TOP = 0.782, DN: V3 = [0, -1, 0];
export const crew = (S: Scn, f: number, w: number) => {
  const br = 0.6 * Math.sin(f * 0.045);
  resB(S, f, {
    p: [1.3, 0, 1.3], deg: -146, lean: 30 + br, gaze: [0.1, 1.6, 2.3],
    holdR: {p: [1.6, TOP, 1.68], touch: 'palm', n: DN},
    holdL: {p: [0.86, TOP, 1.64], touch: 'palm', n: DN},
  });
  resA(S, f, {
    p: [-1.38, 0, 1.32], deg: 146, lean: 31 - br - 2 * w, gaze: [0, 1.6, 2.3],
    holdR: {p: [-0.98, TOP, 1.68], touch: 'palm', n: DN}, holdL: {p: [-1.54, TOP, 1.7], touch: 'palm', n: DN},
  });
};
const LabStatic: Shot['C'] = ({f, end}) => {
  const c2 = wf(38, 'meaningless') - 14;
  const c = cutCam(f, end, [
    {at: at(38), e: [[2.8, 2.2, -3.0], [2.0, 2.0, -2.5]], a: [[0, 1.3, 2.2], [0, 1.35, 2.2]], F: [600, 620]},
    {at: c2, e: [[0.9, 1.75, -1.1], [0.5, 1.7, -0.7]], a: [[0.05, 1.55, 2.3], [0, 1.58, 2.3]], F: [620, 650]},
  ]);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      labSet(S, f, 0.6);
      crew(S, f, 0);
    }} over={{scr: <Screen c={c} f={f} mode="static" k={0} scroll={0} />}}>
      <Glow c={c} p={[0, 1.6, 2.1]} r={1.7} ry={1} col={DOCU.sky} k={0.3} />
      <Point c={c} p={[0.5, 1.9, 2.25]} f={f} at={wf(38, 'digital') - 4} dx={120} dy={-60} text="STATIC" col={DOCU.amber} />
    </Stage>
  );
};

/* 11 · khung công nghiệp bọc nhiều lớp quanh gói tin, rồi bị bóc từng lớp */
const SHELL: {r: number; m: string; name: string; col: string}[] = [
  {r: 0.5, m: '#2E8B9E', name: 'INNER FRAME', col: DOCU.cyan},
  {r: 0.72, m: '#C98A3A', name: 'MIDDLE FRAME', col: DOCU.amber},
  {r: 0.96, m: '#7C8BA6', name: 'OUTER FRAME', col: DOCU.mute},
];
const L_ = 1.55;
/** gap[i] = độ tách hai nửa vỏ thứ i dọc trục x, tính bằng mét */
export const frames = (S: Scn, p: V3, gap: number[], t: number, glow: number) => {
  S.grp(emitMat('#0E7FA6', 0.5 + 0.35 * glow), {cast: false});
  S.box(p, [0.95, 0.24, 0.24], 0.05);
  packets(S, [add3(p, [-0.9, 0, -0.27]), add3(p, [0.9, 0, -0.27])], 6, t * 0.012, CY, 0.08);
  SHELL.forEach((s, i) => {
    if (gap[i] > 4.5) return;
    const h = s.r, len = L_ * (0.72 + 0.16 * i);
    for (const d of [-1, 1]) {
      const q = (x: number, y: number, z: number): V3 => add3(p, [d * (x + gap[i]), y, z]);
      S.grp(plainMat(s.m, 0.55, 26));
      S.box(q(len / 2, 0, 0), [len / 2 - 0.006, h, h], 0.05);
      S.box(q(len / 2 - 0.05, 0, 0), [len / 2, h - 0.055, h - 0.055], 0.03, ID, {cut: true});
      S.box(q(len / 2, 0, -h), [len / 2 - 0.09, h - 0.12, 0.2], 0.03, ID, {cut: true});
      S.grp(STEEL);
      for (const y of [-1, 1]) S.box(q(len / 2, y * h, -h), [len / 2 - 0.02, 0.028, 0.028], 0.01);
      S.box(q(0.05, h, 0), [0.045, 0.028, h], 0.01);
      S.box(q(0.05, 0, -h), [0.045, h, 0.028], 0.01);
    }
  });
};
const Wrap: Shot['C'] = ({f, end}) => {
  const ign = wf(39, 'everyday') - 8;
  const shut = [wf(39, 'inside') - 14, wf(39, 'specialized') - 4, wf(39, 'industrial')];
  const gap = shut.map((a) => { const u = clamp((f - a) / 24); return u >= 1 ? 0 : 5 * (1 - easeOutExpo(u)); });
  const slide = ez((f - ign) / 30), bounce = pulse(f, ign + 30, 5, 4, 18);
  const p: V3 = [-1.9 * slide - 0.3 * bounce, 0, 0];
  const c = cutCam(f, end, [
    {at: at(39), e: [[-1.6, 1.1, -4.2], [-2.7, 1.5, -5.0]], a: [[0, 0.05, 0], [0, 0, 0]], F: [700, 680]},
    {at: ign, e: [[1.0, 1.7, -7.2], [0.4, 1.5, -7.0]], a: [[0.3, 0, 0], [0.2, 0, 0]], F: [680, 690]},
  ]);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      frames(S, p, gap, f, 1);
      if (f >= ign - 2) {
        // đầu thu gia dụng: đèn đỏ, không nhận khung
        const x = 2.3 + 0.08 * bounce;
        S.grp(DARK);
        S.bx([x - 0.8, -0.45, -0.7], [x + 1.0, 0.35, 0.7], 0.05);
        S.grp(SLATE);
        S.bx([x - 0.7, -0.3, -0.73], [x + 0.9, 0.2, -0.68], 0.02);
        S.grp(STEEL);
        for (const d of [-1, 1]) S.cap([x + d * 0.3, 0.35, 0.3], [x + d * 0.75, 1.25, 0.4], 0.032);
        S.grp(emitMat(DOCU.red, 0.45 + 0.55 * clamp(bounce + ramp(f, ign + 30, 8))), {cast: false});
        S.ell([x + 0.7, -0.05, -0.74], 0.05);
        S.grp(WHITE);
        for (let i = 0; i < 4; i++) S.box([x - 0.5 + i * 0.22, -0.05, -0.74], [0.07, 0.05, 0.02], 0.01);
      }
    }}>
      <Glow c={c} p={add3(p, [0, 0, -0.4])} r={1.8} ry={0.8} col={DOCU.cyan} k={0.35 * clamp(gap[2] / 3)} />
      <Point c={c} p={[0.3, -0.18, -0.3]} f={f} at={at(39) + 10} out={shut[0] - 4} dx={150} dy={90} text="INTERNET DATA" col={DOCU.cyan} />
      <Point c={c} p={[0.2, 0.9, -0.9]} f={f} at={wf(39, 'formats') - 10} out={ign - 8} dx={90} dy={-78} text="INDUSTRIAL FRAMES" col={DOCU.amber} />
      <Point c={c} p={[2.4, -0.4, -0.72]} f={f} at={wf(39, 'ignore') - 6} dx={-40} dy={110} text="IGNORED" col={DOCU.red} />
    </Stage>
  );
};
const Peel: Shot['C'] = ({f, end}) => {
  const pl = [wf(39, 'layers') + 2, wf(39, 'those') - 2, wf(39, 'peel') - 4];
  const gap = pl.map((a) => { const u = (f - a) / 34; return u <= 0 ? 0 : u < 0.22 ? -0.05 * Math.sin((u / 0.22) * Math.PI) * 0 + 0.06 * ez(u / 0.22) : 0.06 + 5 * ez((u - 0.22) / 0.9); });
  const raw = wf(39, 'inspect') - 6;
  const c = cutCam(f, end, [
    {at: wf(39, 'so') - 4, e: [[-2.8, 1.5, -5.4], [-2.0, 1.2, -4.9]], a: [[0, 0, 0], [0, 0, 0]], F: [680, 700]},
    {at: raw, e: [[1.9, 0.75, -2.5], [1.2, 0.5, -2.3]], a: [[0, 0.02, 0], [0, 0.02, 0]], F: [660, 690]},
  ]);
  const scan = ((f - wf(39, 'so')) * 0.022) % 1;
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      frames(S, [0, 0, 0], gap, f, 1);
      if (f > raw) rain(S, [-2.4, -1.5, 0.8], [2.4, 1.6, 2.4], 12, f * 0.012, CY, [0, -1, 0], 0.26, 0.009);
    }}>
      <Glow c={c} p={[0, 0, -0.35]} r={1.9} ry={0.9} col={DOCU.cyan} k={0.5 * clamp(gap[0] / 2)} />
      {f < pl[2] && <Path3 c={c} pts={[-1, 1, 1, -1, -1].map((y, i) => [lerp(-1.7, 1.7, scan), y * 1.02, [-1, -1, 1, 1, -1][i] * 1.02] as V3)} col={DOCU.cyan} w={1.8} glow />}
      {SHELL.map((s, i) => <Tag key={i} c={c} p={add3([0, 0, 0], [1.1 + clamp(gap[i], 0, 1.2), s.r + 0.22, -s.r])} f={f} at={pl[i] - 2} out={pl[i] + 20} text={s.name} col={s.col} />)}
      <Point c={c} p={[0.2, -0.2, -0.3]} f={f} at={wf(39, 'raw') - 4} dx={130} dy={90} text="RAW TRAFFIC" col={DOCU.cyan} />
    </Stage>
  );
};

/* 12 · gồng mình chờ bức tường mã xáo trộn */
const Wall: Shot['C'] = ({f, end}) => {
  const up = ez((f - at(40) + 6) / 60);
  const c = cutCam(f, end, [{at: at(40), e: [[-2.6, 1.3, -4.6], [-1.6, 1.2, -4.1]], a: [[0.2, 1.75, 1], [0.1, 1.75, 1]], F: [600, 620]}]);
  const w = 8, h = 3.8, y0 = lerp(-3.4, 0, up), z = 2.4;
  const P = plate(c, [-w / 2, y0 + h, z - 0.004]);
  const br = ez((f - wf(40, 'braced') + 4) / 16);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      S.quad([-6, 0, -5], [12, 0, 0], [0, 0, 7.4], [0, 1, 0], (g) => { setc(g, hx('#33425C')); g.gl = 0.3; g.rf = 0.12; });
      S.grp(SLATE);
      S.bx([-w / 2 - 0.08, y0 - 0.1, z + 0.01], [w / 2 + 0.08, y0 + h + 0.08, z + 0.35], 0.03);
      S.quad([-w / 2, y0, z], [w, 0, 0], [0, h, 0], [0, 0, -1], (g) => { setc(g, hx('#0D1B31')); g.em = 0.9; }, {id: 'wall', ao: false});
      // tay vịn thép: hai người bám chặt, ngả lưng chờ bức tường dựng lên
      S.grp(STEEL);
      S.cap([-1.9, 0.98, 0.86], [1.9, 0.98, 0.86], 0.024);
      S.cap([-1.9, 0.52, 0.86], [1.9, 0.52, 0.86], 0.014);
      for (const x of [-1.9, 0, 1.9]) S.cap([x, 0, 0.86], [x, 0.98, 0.86], 0.02);
      const rail = (x: number): Hold => ({p: [x, 0.98, 0.86], touch: 'grip', a: [1, 0, 0], r: 0.024});
      resA(S, f, {p: [-0.75, 0, 0.42], deg: 172, st: 0.12, lean: lerp(6, -7, br), gaze: mix3([-0.3, 1.3, 2.4], [-0.1, 2.5, 2.4], br), holdL: rail(-1.02), holdR: rail(-0.5)});
      resB(S, f, {p: [0.75, 0, 0.42], deg: -172, st: -0.12, lean: lerp(6, -8, br), gaze: mix3([0.3, 1.3, 2.4], [0.2, 2.5, 2.4], br), holdL: rail(0.48), holdR: rail(1.03)});
    }} over={{wall: (
      <g fontFamily={MONO} fontWeight={700}>
        {Array.from({length: 17}, (_, r) => (
          <PText key={r} n={2} P={P} u={14} v={24 + r * 21.6} s={junk(r, 66, f / 6)} size={21} fill={r % 4 === 1 ? '#E8A33A' : r % 3 ? '#4F86B0' : '#7FB4D6'} />
        ))}
      </g>
    )}}>
      <Glow c={c} p={[0, 1.9, 2.3]} r={3.4} ry={2} col={DOCU.sky} k={0.22 * up} />
      <QMark f={f} at={wf(40, 'scrambled') - 4} x={830} y={190} size={130} />
      <Tag c={c} p={[0, 0.25, 0.2]} f={f} at={wf(40, 'scrambled') - 6} text="SCRAMBLED?" col={DOCU.amber} />
    </Stage>
  );
};
const Plain: Shot['C'] = ({f, end}) => {
  const rd = wf(41, 'readable') - 10, sc = wf(41, 'started');
  const k = clamp((f - rd) / 52);
  const c = cutCam(f, end, [
    {at: at(41), e: [[0.15, 1.75, 0.2], [0.1, 1.68, 0.75]], a: [[0, 1.6, 2.3], [0, 1.6, 2.3]], F: [640, 640]},
    {at: sc - 4, e: [[0.75, 1.85, -1.8], [0.35, 1.75, -1.25]], a: [[0, 1.42, 2.2], [0, 1.46, 2.2]], F: [660, 690]},
  ]);
  const wow = ez((f - sc - 6) / 18);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      labSet(S, f, 1);
      if (f >= sc - 4) crew(S, f, wow);
    }} over={{scr: <Screen c={c} f={f} mode="text" k={k} scroll={-ez((f - sc) / 30) * Math.max(0, f - sc) * 0.05 + 26} />}}>
      <Glow c={c} p={[0, 1.6, 2.1]} r={1.9} ry={1.1} col={DOCU.cyan} k={0.2 + 0.2 * k} />
      <Point c={c} p={[LAB.x + LAB.w * 0.9, 1.9, 2.28]} f={f} at={sc + 16} dx={70} dy={-60} text="PLAINTEXT" col={DOCU.cyan} size={18} />
    </Stage>
  );
};

const SHOTS: Shot[] = [
  {at: P2.from, C: Title},
  {at: at(30), fade: 10, C: Team},
  {at: at(31), C: Believed},
  {at: 7883, C: Assumed},
  {at: at(32), fade: 8, C: Paper},
  {at: at(33), C: Door},
  {at: wf(33, 'shopped') - 12, C: Hobby},
  {at: at(34), tr: {k: 'drop', no: 'EVIDENCE 02', value: '~$800', title: 'OFF-THE-SHELF RIG', pre: 26}, C: Tally},
  {at: at(35), C: DownOnly},
  {at: at(36), C: Passive},
  {at: wf(36, 'no') - 6, C: Radio},
  {at: at(37), C: SDay},
  {at: 9266, fade: 16, C: SDusk},
  {at: 9318, fade: 16, C: SNight},
  {at: 9362, fade: 14, C: SDusk},
  {at: 9406, C: Lock39},
  {at: at(38), C: LabStatic},
  {at: at(39), C: Wrap},
  {at: wf(39, 'so') - 4, C: Peel},
  {at: at(40), C: Wall},
  {at: at(41), hold: {at: 10317, len: 17, text: 'INSTEAD'}, C: Plain},
];
export const Act2Rooftop: React.FC<{f: number}> = ({f}) => <Timeline f={f} end={P2.to} shots={SHOTS} />;
