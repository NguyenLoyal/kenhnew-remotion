/** PART 4 · HIDING IN PLAIN SIGHT 14688–19887: vì sao để ngỏ → giá rẻ dần → cảnh báo và hai cách phản ứng → cả hành tinh → ngẩng đầu nhìn lên */
import React from 'react';
import {DOCU, Glow, Motes} from '../core/CoreKit';
import {ID, add3, clamp, ez, hx, lerp, mix3, mul3, nrm3, pj, ramp, rnd, sub3, type V3} from '../core/CoreEng';
import {emitMat, mulc, plainMat, setc, type Scn} from '../core/CoreRay';
import {springOut} from '../rules/motionTokens';
import {Chip, Counter, GGREEN, GRED, Halo, HudLock, Pin, Point, hidden, QMark} from './Ep01Guide';
import {plain, tree, world} from './Ep01World';
import {RoofStage, rigB, tabletter} from './Ep01Roof';
import {
  AM, BRASS, BigStat, CONC, CY, Chapter, Cone, DARK, GN, PARTS, PText, Path3, RD, SLATE, STEEL, Stage, Tag, WHITE, aimFr, at, azEl, beam, cellTower, cutCam, footRing,
  geoPt, globe, globeFr, labSet, packets, pipeline, plate, pylon, rain, reflector, resA, resB, rigPts, tunerCard, vsat, wf, yawFr, type Rig,
} from './Ep01Assets';
import {Timeline, type Shot} from './Ep01Forensic';
import {geoSat, satDish, type Sat} from './Ep01Sat';
import {blocks, cityG, desertSet, fieldSet, lamps, suburbSet} from './Ep01Land';
import {cottage} from './Ep01Town';
import {BankSign, mountainBank} from './Ep01Bank';
import {Screen, crew, frames} from './Act2Rooftop';

const P4 = PARTS[4];
const BEAM = '#1296B5', OPENB = '#B8402F';
const RIG0: V3 = [0, 0, 1];
const N = (n: number) => Array.from({length: n}, (_, i) => i);
const bob = (f: number, s: number) => 0.012 * Math.sin(f * 0.05 + s);

/** phòng trưng bày tối giản: sàn và tường có hạt nhám */
const room = (S: Scn, wall = 1.8) => {
  S.quad([-9, 0, -6], [18, 0, 0], [0, 0, 6 + wall], [0, 1, 0], plainMat('#445169', 0.2, 26, {n: 0.12, fr: 7}));
  S.quad([-9, 0, wall], [18, 0, 0], [0, 7, 0], [0, 0, -1], plainMat('#33445F', 0.04, 8, {n: 0.12, fr: 4}));
};
/** tủ thiết bị; out[i] = khay i kéo ra bao xa, mat/đèn theo khay */
const rack = (S: Scn, x: number, z: number, f: number, o: {out?: number[]; col?: string[]; led?: ('g' | 'r' | 'a')[]; old?: boolean} = {}) => {
  S.grp(plainMat(o.old ? '#6F6A5C' : '#27303F', 0.25, 22, {n: 0.16, fr: 12}));
  for (const s of [-1, 1]) S.bx([x + s * 0.62 - 0.05, 0, z], [x + s * 0.62 + 0.05, 2.3, z + 0.8], 0.015);
  S.bx([x - 0.67, 2.26, z], [x + 0.67, 2.34, z + 0.8], 0.015);
  S.bx([x - 0.67, 0, z], [x + 0.67, 0.1, z + 0.8], 0.015);
  S.bx([x - 0.6, 0.1, z + 0.72], [x + 0.6, 2.28, z + 0.78], 0.01);
  N(6).forEach((i) => {
    const y = 0.32 + i * 0.36, dz = -(o.out?.[i] ?? 0);
    if (dz < -1.4) return;
    S.grp(plainMat(o.col?.[i] ?? (o.old ? '#8E8773' : '#3C4A60'), 0.3, 24, {n: 0.14, fr: 14}));
    S.bx([x - 0.55, y - 0.15, z + 0.02 + dz], [x + 0.55, y + 0.15, z + 0.66 + dz], 0.015);
    S.grp(DARK);
    N(7).forEach((j) => S.bx([x - 0.2 + j * 0.06, y - 0.09, z + 0.006 + dz], [x - 0.17 + j * 0.06, y + 0.09, z + 0.03 + dz], 0.004));
    S.grp(STEEL);
    for (const s of [-1, 1]) S.bx([x + s * 0.49 - 0.015, y - 0.1, z - 0.035 + dz], [x + s * 0.49 + 0.015, y + 0.1, z + 0.02 + dz], 0.008);
    N(3).forEach((j) => {
      const on = (Math.floor(f / 7) + i * 3 + j) % 4 !== 0, l = o.led?.[i] ?? 'g';
      S.grp(on ? (l === 'r' ? RD : l === 'a' ? AM : GN) : DARK, {cast: false, ao: 0});
      S.box([x - 0.4 + j * 0.07, y + 0.05, z + 0.012 + dz], [0.016, 0.016, 0.012], 0.005);
    });
  });
};

/* 1 · thẻ chương */
const Title: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: P4.from, e: [[-4.4, 2.8, -3.8], [-3.7, 2.3, -4.0]], a: [[-0.7, 1.7, 1], [-0.6, 1.75, 1]], F: [640, 670]}]);
  const rig: Rig = {p: RIG0, az: 200, el: 42, s: 1.4};
  return (
    <RoofStage f={f} c={c} mode="dusk" build={(S) => { rigB(S, rig); beam(S, add3(rigPts(rig).lnb, rigPts(rig).B.f, 10), rigPts(rig).lnb, {k: 1, col: BEAM, m: CY, n: 18, ph: f * 0.015, size: 0.06}); }}>
      <Glow c={c} p={rigPts(rig).lnb} r={1} col={DOCU.cyan} k={0.4} />
      <Chapter f={f} from={P4.from} to={end} no="PART FOUR" title="Hiding in Plain Sight" />
    </RoofStage>
  );
};

/* 2 · trụ sở lớn: chảo trên mái để ngỏ */
const TOW = [{x: -1.75, h: 4.6, w: 0.8}, {x: 0.35, h: 5.9, w: 0.9}, {x: 2.5, h: 4.1, w: 0.85}];
const Giants: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(60), e: [[-3.8, 2.2, -9.2], [-2.4, 4.4, -9.4]], a: [[0.3, 3.1, 0], [0.3, 3.7, 0]], F: [600, 620]}]);
  const w = world('cityDusk', c, f, {yaw: 24, fd: 70, keyAz: 205, keyEl: 36});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      plain(S, w, 0, cityG(-3.2, -1.6));
      blocks(S, w, 3.8, {lit: 0.4, low: 1.3});
      TOW.forEach(({x, h, w: r}, i) => {
        S.grp((q) => {
          const u = q.z < -r + 0.02 ? q.x - x : q.z, a = u / 0.2 - Math.floor(u / 0.2), b = q.y / 0.3 - Math.floor(q.y / 0.3);
          const id = rnd(Math.floor(u / 0.2) * 3.3 + Math.floor(q.y / 0.3) * 7.1 + i * 13);
          if (a < 0.1 || b < 0.16) { setc(q, hx('#8592A6')); q.gl = 0.15; } else if (id > 0.72) { setc(q, hx('#FFD08A')); q.em = 0.5; } else { setc(q, hx('#2F557A')); mulc(q, 0.8 + 0.5 * id); q.gl = 0.7; q.gp = 60; }
        });
        S.bx([x - r, 0, -r], [x + r, h, r], 0.02);
        S.grp(CONC); S.bx([x - r - 0.04, h, -r - 0.04], [x + r + 0.04, h + 0.09, r + 0.04], 0.015);
        const d = vsat(S, [x, h + 0.08, -0.2], azEl(18, 48), 0.34, 0.45);
        beam(S, add3(d, mul3(azEl(18, 48), 9)), d, {k: ez((f - at(60) - i * 10) / 24), col: BEAM, m: CY, n: 12, ph: f * 0.014 + i * 0.3, size: 0.08});
      });
    }}>
      <QMark f={f} at={wf(60, 'overlook') - 6} x={800} y={150} size={120} col={DOCU.amber} />
      <Tag c={c} p={[0.35, 0.9, -1.2]} f={f} at={wf(60, 'billion') - 4} text="BILLION-DOLLAR" col={DOCU.cyan} size={17} />
    </Stage>
  );
};

/* 3 · phòng lab xem kiến trúc */
const Study: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: at(61), e: [[1.9, 2.5, -2.2], [1.1, 2.1, -1.9]], a: [[0, 1.3, 2.2], [0, 1.4, 2.2]], F: [600, 630]},
  ]);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => { labSet(S, f, 0.8); crew(S, f, 0); }}
      over={{scr: <Screen c={c} f={f} mode="text" k={1} scroll={18 - (f - at(61)) * 0.04} />}}>
      <Glow c={c} p={[0, 1.6, 2.1]} r={1.8} ry={1} col={DOCU.cyan} k={0.3} />
    </Stage>
  );
};

/* 4 · hai giả thuyết bị gạch bỏ */
const Suspects: Shot['C'] = ({f, end}) => {
  const T = [wf(61, 'brilliant') + 14, wf(61, 'hidden') + 18], t0 = wf(61, 'brilliant') - 16;
  const c = cutCam(f, end, [{at: t0, e: [[-2.3, 1.7, -5.2], [1.1, 1.6, -5.4]], a: [[-0.1, 1.35, 0], [0.05, 1.35, 0]], F: [720, 740]}]);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      room(S);
      [-1.3, 1.3].forEach((x) => {
        S.grp(SLATE); S.bx([x - 0.5, 0, -0.1], [x + 0.5, 0.1, 0.3], 0.02);
        S.grp(plainMat('#202A3B', 0.4, 30)); S.box([x, 1.35, 0.06], [0.98, 1.08, 0.05], 0.04);
        S.grp(STEEL); for (const s of [-1, 1]) S.cyl([x + s * 0.4, 0.05, 0.14], 0.4, 0.025);
      });
    }}>
      {[-1.3, 1.3].map((x, i) => {
        const P = plate(c, [x - 0.92, 2.37, 0.003]), k = ez((f - T[i]) / 10);
        return (
          <g key={x} fontFamily="Consolas, monospace" fontWeight={700}>
            <polygon points={P.q(0, 0, 184, 204)} fill="#10243A" /><polygon points={P.q(0, 0, 184, 26)} fill="#1A3B60" />
            <PText P={P} u={10} v={18} s={i ? 'HIDDEN BUG' : 'MASTER HACKER'} size={14} fill="#D5E7F7" n={13} />
            {i === 0 ? <>
              <polygon points={[[92, 50], [122, 66], [132, 104], [156, 172], [28, 172], [52, 104], [62, 66]].map(([a, b]) => P.q(a, b, 0.01, 0.01).split(' ')[0]).join(' ')} fill="#45617F" />
              <polygon points={[[92, 70], [110, 82], [112, 108], [92, 126], [72, 108], [74, 82]].map(([a, b]) => P.q(a, b, 0.01, 0.01).split(' ')[0]).join(' ')} fill="#0A1626" />
              <polygon points={P.q(80, 95, 9, 4)} fill={DOCU.cyan} /><polygon points={P.q(96, 95, 9, 4)} fill={DOCU.cyan} />
            </> : N(9).map((j) => <polygon key={j} points={P.q(16 + (j % 3) * 9, 44 + j * 15, 40 + 90 * rnd(j * 2.7), 7)} fill={j === 5 ? GRED : '#45617F'} />)}
            {k > 0 && <><Path3 c={c} pts={[[x - 0.8, 0.45, -0.02], mix3([x - 0.8, 0.45, -0.02], [x + 0.8, 2.0, -0.02], k)]} col={GRED} w={11} /><Path3 c={c} pts={[[x + 0.8, 0.45, -0.02], mix3([x + 0.8, 0.45, -0.02], [x - 0.8, 2.0, -0.02], ez((f - T[i] - 6) / 10))]} col={GRED} w={11} /></>}
          </g>
        );
      })}
    </Stage>
  );
};

/* 5 · bức màn che chiếc tủ không khoá */
const Curtain: Shot['C'] = ({f, end}) => {
  const k = ez((f - wf(62, 'security') + 6) / 34), t = wf(62, 'obscurity') - 4;
  const c = cutCam(f, end, [{at: at(62), e: [[-2.6, 1.7, -5.6], [-0.9, 1.5, -5.0]], a: [[0, 1.3, 0], [0, 1.25, 0]], F: [680, 710]}]);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      room(S);
      rack(S, 0, 0.3, f, {led: ['r', 'r', 'r', 'r', 'r', 'r']});
      S.grp(BRASS); S.cap([-2.9, 2.72, -0.3], [2.9, 2.72, -0.3], 0.03, 0.03);
      S.grp(plainMat('#7A2F35', 0.05, 6, {n: 0.2, fr: 18}));
      for (const s of [-1, 1]) N(9).forEach((j) => {
        const span = lerp(1.35, 0.55, k), x0 = lerp(0, 1.55, k), x = s * (x0 + ((j + 0.5) / 9) * span);
        const sway = 0.02 * Math.sin(f * 0.06 + j);
        S.cap([x, 2.68, -0.3 + (j % 2) * 0.07], [x + sway, 0.06, -0.3 + (j % 2) * 0.07], span / 14, span / 11);
      });
    }}>
      <Glow c={c} p={[0, 1.2, 0.2]} r={1.6} col={GRED} k={0.25 * k} />
      <HudLock f={f} at={t - 40} openAt={t - 6} x={pj(c, [0, 1.3, 0])[0]} y={pj(c, [0, 1.3, 0])[1]} s={1.5} />
      <Chip f={f} at={t} x={480} y={478} text="SECURITY THROUGH OBSCURITY" col={DOCU.amber} />
    </Stage>
  );
};

/* 6 · bầu trời như căn phòng khoá */
const LockedSky: Shot['C'] = ({f, end}) => {
  const t = wf(63, 'locked') - 14, k = ez((f - t) / 30), h = 1.75;
  const o: Sat = {p: [0, 0.3 + bob(f, 0), 0], F: aimFr([0.1, -0.9, -0.3]), s: 0.62, t: f, open: 0.2, flow: 1};
  const c = cutCam(f, end, [{at: at(63), e: [[-3.4, 1.9, -7.2], [-1.6, 1.5, -7.6]], a: [[0, 0.05, 0], [0, 0.05, 0]], F: [600, 620]}]);
  const V = N(8).map((i): V3 => [(i & 1 ? 1 : -1) * h * 1.35, (i & 2 ? 1 : -1) * h, (i & 4 ? 1 : -1) * h]);
  const E: [number, number][] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const L = pj(c, [0, -h, -h]);
  return (
    <Stage f={f} c={c} kind="space" build={(S) => {
      geoSat(S, o);
      S.grp(plainMat('#4C7FA8', 0.5, 30, {n: 0.1, fr: 12}));
      E.forEach(([a, b], i) => { const q = clamp(k * 2.4 - i * 0.11); if (q > 0) S.cap(V[a], mix3(V[a], V[b], q), 0.03, 0.03); });
    }}>
      <HudLock f={f} at={t + 30} x={L[0]} y={L[1] - 10} s={1.1} slam />
      <Chip f={f} at={wf(63, 'hard') - 4} x={480} y={500} text="HARD TO REACH" />
    </Stage>
  );
};

/* 7 · định dạng công nghiệp khó hiểu */
const Formats: Shot['C'] = ({f, end}) => {
  const k = ez((f - at(64)) / 60);
  const c = cutCam(f, end, [{at: at(64), e: [[-3.6, 2.6, -4.6], [-2.2, 2.1, -5.2]], a: [[0, 1.3, 0], [0, 1.3, 0]], F: [640, 660]}]);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      room(S, 2.6);
      frames(S, [0, 1.35, 0], [0.02, lerp(1.5, 0.02, clamp(k * 1.6)), lerp(2.6, 0.02, clamp(k * 1.6 - 0.5))], f, 0.4);
    }}>
      <Tag c={c} p={[0, 0.12, -1.2]} f={f} at={wf(64, 'obscure') - 4} text="OBSCURE FORMATS" col={DOCU.amber} size={17} />
    </Stage>
  );
};
const Overhead: Shot['C'] = ({f, end}) => {
  const t0 = wf(64, 'traveling') - 6, C: V3 = [0, -2.6, 0], R = 2.3, F = globeFr(-100, 10), sat = geoPt(C, F, R * 2.15, 70, -100);
  const o: Sat = {p: sat, F: aimFr(sub3(C, sat)), s: 0.42, t: f, open: 0.5, flow: 1, aim: C}, g = geoPt(C, F, R, 60, -100);
  const c = cutCam(f, end, [{at: t0, e: [[-4.8, 0.2, -7.6], [-3.4, 0.9, -8.2]], a: [[0, 0.3, 0], [0, 0.3, 0]], F: [620, 630]}]);
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, R]} build={(S) => { globe(S, C, F, R, {lon: -100, k: 0}); geoSat(S, o); beam(S, satDish(o, 'tx'), g, {k: ez((f - t0) / 30), col: BEAM, m: CY, n: 9, ph: f * 0.017, size: 0.06}); }}>
      <Counter f={f} at={t0 + 8} x={76} y={110} to={22000} dur={50} pre="~" small="MILES OVERHEAD" size={70} anchor="start" />
      <Glow c={c} p={sat} r={1.2} col={DOCU.cyan} k={0.3} />
    </Stage>
  );
};
/** chảo trên sân thượng xoay theo hàm góc */
const roofDish = (mode: 'dusk' | 'night' | 'day', cuts: Parameters<typeof cutCam>[2], rigOf: (f: number) => Rig, on: (f: number) => number, over: (o: {f: number; c: ReturnType<typeof cutCam>; rig: Rig; end: number}) => React.ReactNode): Shot['C'] => {
  const RoofDish: Shot['C'] = ({f, end}) => {
    const c = cutCam(f, end, cuts), rig = rigOf(f), P = rigPts(rig), k = on(f);
    return (
      <RoofStage f={f} c={c} mode={mode} build={(S) => { rigB(S, rig); if (k > 0) beam(S, add3(P.lnb, P.B.f, 10), P.lnb, {k, col: BEAM, m: CY, n: 18, ph: f * 0.015, size: 0.06}); }}>
        <Motes c={c} f={f} box={[[-3, 0.2, -1], [3, 3, 3]]} n={12} k={0.3} col="#CFE6FF" wind={0.01} />
        {over({f, c, rig, end})}
      </RoofStage>
    );
  };
  return RoofDish;
};
const tN = wf(64, 'nobody') - 8;
const Lost = roofDish('night', [
  {at: tN, e: [[3.2, 0.9, -3.0], [2.4, 1.2, -3.4]], a: [[0.1, 1.8, 1], [0.1, 1.8, 1]], F: [600, 620]},
  {at: wf(64, 'decode') - 20, e: [[-1.9, 1.5, -1.9], [-1.5, 1.6, -2.1]], a: [[0, 1.7, 0.9], [0, 1.7, 0.9]], F: [580, 600]},
], (f) => ({p: RIG0, az: 185 + 34 * Math.sin((f - tN) * 0.03), el: 40 + 8 * Math.sin((f - tN) * 0.043), s: 1.35}), () => 0,
({f}) => <>
  <QMark f={f} at={wf(64, 'where') - 4} out={wf(64, 'decode') - 24} x={760} y={150} size={110} col={DOCU.amber} />
  <Chip f={f} at={wf(64, 'where')} out={wf(64, 'decode') - 24} x={480} y={478} text="WHERE TO POINT?" col={DOCU.amber} />
  <Chip f={f} at={wf(64, 'decode') - 6} x={480} y={478} text="HOW TO DECODE?" col={DOCU.amber} />
</>);

/* 8 · trạm sa mạc hai mươi năm */
const TwentyYears: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(65), e: [[-4.4, 1.2, -5.0], [-2.8, 1.7, -5.4]], a: [[0, 1.0, 1], [0, 1.0, 1]], F: [600, 630]}]);
  const u = (f - at(65)) / 110, w = world('desert', c, f, {yaw: 20, fd: 80, keyAz: lerp(150, 215, u), keyEl: 34});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      desertSet(S, w, false);
      const d = azEl(24, 44);
      [[-1.6, 0.2, 0.85], [0.5, 1.2, 1.05], [2.7, 2.6, 0.9]].forEach(([x, z, r], i) => {
        S.grp(CONC); S.bx([x - 0.5, 0, z - 0.5], [x + 0.5, 0.12, z + 0.5], 0.02);
        const p = vsat(S, [x, 0.1, z], d, r, r * 1.5);
        beam(S, add3(p, mul3(d, 9)), p, {k: 1, col: BEAM, m: CY, n: 12, ph: f * 0.014 + i * 0.3, size: 0.07});
      });
    }}>
      <Counter f={f} at={wf(65, '20') - 2} x={76} y={110} to={20} dur={34} small="YEARS" size={84} anchor="start" col={DOCU.amber} />
    </Stage>
  );
};

/* 9 · thiết bị đời cũ: ống hẹp, gói chen nhau */
const OldGear: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(66), e: [[2.8, 1.9, -4.4], [1.5, 1.6, -4.6]], a: [[0, 1.25, 0.2], [0, 1.25, 0.2]], F: [660, 680]}]);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      room(S);
      rack(S, 0, 0.3, f, {old: true, led: ['a', 'a', 'a', 'a', 'a', 'a']});
      S.grp(plainMat('#5E6675', 0.3, 24, {n: 0.14, fr: 12}));
      S.cap([-3.4, 1.4, 0.7], [-0.68, 1.4, 0.7], 0.09, 0.09); S.cap([0.68, 1.4, 0.7], [3.4, 1.4, 0.7], 0.09, 0.09);
      S.grp(BRASS); for (const x of [-0.78, 0.78]) S.cyl([x - 0.06, 1.4, 0.7], 0.12, 0.15, 0.15, aimFr([1, 0, 0]));
      N(9).forEach((i) => { const u = (i / 9 + f * 0.004) % 1; S.grp(CY, {cast: false, ao: 0}); S.box([lerp(-3.6, -0.9, u), 1.56 + 0.02 * Math.sin(i * 2), 0.5], [0.09, 0.05, 0.05], 0.015); });
    }}>
      <Point c={c} p={[0.1, 2.1, 0.3]} f={f} at={wf(66, 'strict') - 6} dx={170} dy={-40} text="SPEED LIMIT" col={DOCU.amber} />
      <Chip f={f} at={wf(66, 'capacity') - 6} x={480} y={490} text="LOW CAPACITY" col={DOCU.amber} />
    </Stage>
  );
};
/* 10 · ba cái giá của mã hoá */
const Swap: Shot['C'] = ({f, end}) => {
  const t = wf(67, 'replacing') - 6, o = N(6).map((i) => 1.5 * ez((f - t - i * 7) / 26) - (f > t + i * 7 + 26 ? 1.5 * ez((f - t - i * 7 - 28) / 24) : 0));
  const c = cutCam(f, end, [{at: at(67), e: [[-2.8, 2.0, -4.0], [-1.7, 1.6, -4.4]], a: [[0, 1.2, 0], [0, 1.2, 0]], F: [640, 660]}]);
  const fresh = N(6).map((i) => f > t + i * 7 + 27);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => { room(S); rack(S, 0, 0.3, f, {out: o, old: true, col: fresh.map((b) => (b ? '#2B6E8E' : '#8E8773')), led: fresh.map((b) => (b ? 'g' : 'a'))}); }}>
      <Chip f={f} at={wf(67, 'expensive') - 4} x={480} y={478} text="1 · NEW HARDWARE" col={DOCU.amber} />
    </Stage>
  );
};
const Keys: Shot['C'] = ({f, end}) => {
  const t0 = wf(67, 'managing') - 6;
  const c = cutCam(f, end, [{at: t0, e: [[0.6, 2.0, -5.6], [-0.4, 3.6, -6.6]], a: [[0, 0.7, 3], [0, 0.4, 3]], F: [600, 600]}]);
  const w = world('desert', c, f, {yaw: -14, fd: 80, keyAz: 208, keyEl: 34}), d = azEl(20, 44);
  const st = N(14).map((i): V3 => [(((i * 0.618) % 1) - 0.5) * (6.2 + i * 1.5), 0, 0.2 + i * 1.5]);
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      desertSet(S, w, false);
      st.forEach((p) => { S.grp(WHITE); S.bx([p[0] + 0.3, 0, p[2]], [p[0] + 0.85, 0.42, p[2] + 0.5], 0.02); vsat(S, p, d, 0.36, 0.6); });
    }}>
      {st.map((p, i) => { const q = pj(c, add3(p, [0.1, 1.45, 0])); return <HudLock key={i} f={f} at={t0 + 12 + i * 4} x={q[0]} y={q[1]} s={clamp(5.2 / (p[2] + 6.5), 0.2, 0.8)} col={DOCU.amber} />; })}
      <Chip f={f} at={wf(67, 'keys') - 4} x={480} y={490} text="2 · KEYS EVERYWHERE" col={DOCU.amber} />
    </Stage>
  );
};
const Bandwidth: Shot['C'] = ({f, end}) => {
  const t0 = wf(67, 'paying') - 6, c = cutCam(f, end, [{at: t0, e: [[-3.4, 2.4, -4.6], [-1.6, 2.2, -5.0]], a: [[0, 0.95, 0], [0, 0.95, 0]], F: [640, 660]}]);
  const ex = ez((f - wf(67, 'extra') + 10) / 24);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      room(S, 2.4);
      S.grp(SLATE); S.bx([-6, 0.5, -0.45], [6, 0.62, 0.45], 0.03);
      S.grp(DARK); for (const x of [-3.2, -1, 1.2, 3.4]) S.bx([x - 0.08, 0, -0.3], [x + 0.08, 0.52, 0.3], 0.02);
      N(9).forEach((i) => {
        const x = ((i * 1.35 + f * 0.022) % 12.15) - 6;
        S.grp(plainMat('#2B8CAB', 0.35, 26, {n: 0.1, fr: 14})); S.bx([x - 0.42, 0.62, -0.3], [x + 0.42, 1.12, 0.3], 0.04);
        if (ex > 0) { S.grp(plainMat('#D0892C', 0.35, 26, {n: 0.1, fr: 14})); S.bx([x - 0.42, 1.13, -0.3], [x + 0.42, 1.13 + 0.42 * ex, 0.3], 0.04); }
      });
    }}>
      <Tag c={c} p={[0, 0.22, -0.7]} f={f} at={wf(67, 'extra') - 4} text="ENCRYPTION OVERHEAD" col={DOCU.amber} />
      <Chip f={f} at={wf(67, 'bandwidth') - 4} x={480} y={490} text="3 · EXTRA BANDWIDTH" col={DOCU.amber} />
    </Stage>
  );
};
/* 11 · công tắc mã hoá bị gạt xuống */
const SkipIt: Shot['C'] = ({f, end}) => {
  const t = wf(68, 'skipped') - 2, k = ez((f - t) / 9), an = lerp(38, -38, k) * Math.PI / 180;
  const c = cutCam(f, end, [{at: at(68), e: [[1.9, 1.7, -3.2], [1.2, 1.5, -3.0]], a: [[0, 1.3, 0], [0, 1.3, 0]], F: [640, 680]}]);
  const P = plate(c, [-0.62, 2.12, -0.062]);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      room(S, 0.4);
      S.grp(plainMat('#39465B', 0.25, 24, {n: 0.16, fr: 12})); S.box([0, 1.3, 0.12], [0.8, 0.95, 0.18], 0.04);
      S.grp(DARK); S.box([0, 1.2, -0.07], [0.13, 0.42, 0.03], 0.03);
      const T: V3 = [0, 1.2 + 0.46 * Math.sin(an), -0.1 - 0.46 * Math.cos(an)];
      S.grp(STEEL); S.cap([0, 1.2, -0.08], T, 0.045, 0.04);
      S.grp(plainMat('#B8402F', 0.4, 30)); S.cap(add3(T, [-0.13, 0, 0]), add3(T, [0.13, 0, 0]), 0.06, 0.06);
      S.grp(k > 0.5 ? RD : GN, {cast: false, ao: 0}); S.ell([0.5, 1.2, -0.07], [0.07, 0.07, 0.03]);
      S.grp(STEEL); for (const x of [-0.7, 0.7]) for (const y of [0.45, 2.15]) S.ell([x, y, -0.06], [0.03, 0.03, 0.015]);
    }}>
      <g fontFamily="Arial, sans-serif" fontWeight={700}><PText P={P} u={18} v={14} s="ENCRYPTION" size={14} fill="#E8EEF6" n={10} /></g>
      <Glow c={c} p={[0.5, 1.2, -0.12]} r={0.4} col={k > 0.5 ? GRED : GGREEN} k={0.8} />
      <Chip f={f} at={t + 6} x={480} y={490} text="SWITCHED OFF" col={GRED} />
    </Stage>
  );
};

/* 12 · quy luật công nghệ: cục máy khổng lồ và tấm thẻ nhỏ */
const Law: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(69), e: [[2.6, 1.3, -3.4], [1.6, 1.4, -4.2]], a: [[0.4, 1.0, 0], [0, 1.1, 0]], F: [620, 620]}]);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      room(S); rack(S, -1.6, 0.3, f, {old: true, led: ['a', 'a', 'a', 'a', 'a', 'a']});
      S.grp(SLATE); S.bx([0.7, 0, -0.4], [1.9, 0.8, 0.5], 0.03);
      tunerCard(S, [1.3, 1.02 + bob(f, 1), 0], 1.5);
    }}>
      <Glow c={c} p={[1.3, 1.05, 0]} r={0.9} col={DOCU.cyan} k={0.4} />
    </Stage>
  );
};
const Curves: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(70), e: [[-2.6, 1.8, -5.4], [-0.6, 1.7, -5.8]], a: [[0, 1.5, 0], [0, 1.5, 0]], F: [680, 700]}]);
  const k1 = ez((f - at(70)) / 46), k2 = ez((f - wf(70, 'software') + 4) / 46), X = (u: number) => lerp(-2.2, 2.2, u);
  const line = (k: number, y: (u: number) => number): V3[] => N(2 + Math.floor(38 * k)).map((i): V3 => { const u = Math.min(k, i / 39); return [X(u), y(u), -0.03]; });
  const cost = (u: number) => 0.6 + 1.75 * Math.exp(-3 * u), soft = (u: number) => 0.55 + 1.75 * u * u;
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      room(S);
      S.grp(plainMat('#1B2A40', 0.2, 20, {n: 0.1, fr: 9})); S.bx([-2.5, 0.3, 0], [2.5, 2.7, 0.08], 0.03);
      N(11).forEach((i) => { const u = i / 10, h = cost(u) - 0.42, q = clamp(k1 * 12 - i); if (q <= 0) return; S.grp(plainMat('#A8702A', 0.3, 24, {n: 0.12, fr: 14})); S.bx([X(u) - 0.12, 0.38, -0.02], [X(u) + 0.12, 0.38 + h * 0.96 * q, 0.02], 0.01); });
    }}>
      {N(4).map((i) => <Path3 key={i} c={c} pts={[[-2.35, 0.4 + i * 0.55, -0.005], [2.35, 0.4 + i * 0.55, -0.005]]} col="#5F7EA3" w={1} k={0.4} />)}
      <Path3 c={c} pts={line(k1, cost)} col={DOCU.amber} w={6} glow />
      {k2 > 0 && <Path3 c={c} pts={line(k2, soft)} col={DOCU.cyan} w={6} glow />}
      <Point c={c} p={[X(0.12), cost(0.12), -0.03]} f={f} at={wf(70, 'cheaper') - 6} dx={120} dy={-40} text="HARDWARE COST" col={DOCU.amber} />
      <Point c={c} p={[X(0.95), soft(0.95), -0.03]} f={f} at={wf(70, 'smarter') - 6} dx={-60} dy={-54} text="SOFTWARE" col={DOCU.cyan} />
    </Stage>
  );
};

/* 13 · trạm nghe khổng lồ, rồi cả hệ thống nằm gọn trong thùng giao hàng */
const BigStation: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(71), e: [[-4.6, 0.7, -5.6], [-3.0, 1.0, -6.4]], a: [[0, 2.1, 1.4], [0, 2.1, 1.4]], F: [600, 620]}]);
  const w = world('desert', c, f, {yaw: 24, fd: 80, keyAz: 208, keyEl: 34}), d = azEl(-26, 38);
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      desertSet(S, w, false);
      S.grp(CONC); S.cyl([0, 0, 1.6], 0.5, 1.5, 1.4); S.cyl([0, 0.5, 1.6], 1.3, 0.6, 0.42);
      S.grp(STEEL); S.box([0, 1.95, 1.6], [0.5, 0.28, 0.4], 0.05);
      for (const s of [-1, 1]) S.cap([s * 0.45, 1.9, 1.6], add3(add3([0, 2.7, 1.6], d, 0.1), [s * 0.8, 0.1, 0]), 0.07, 0.06);
      reflector(S, add3([0, 2.7, 1.6], d, 0.3), aimFr(d), 1.7);
      S.grp(WHITE); S.bx([2.3, 0, 1.4], [4.3, 0.85, 2.6], 0.03);
      S.grp(DARK); S.bx([2.6, 0, 1.38], [2.95, 0.62, 1.42], 0.01);
      S.grp(emitMat('#FFD08A', 0.6), {ao: 0}); S.bx([3.2, 0.36, 1.385], [4.0, 0.6, 1.42], 0.01);
      beam(S, add3([0, 2.7, 1.6], d, 11), add3([0, 2.7, 1.6], d, 1.4), {k: 1, col: BEAM, m: CY, n: 13, ph: f * 0.014, size: 0.09});
    }}>
      <Chip f={f} at={wf(71, 'multi') - 4} x={480} y={490} text="MULTI-MILLION STATION" col={DOCU.amber} />
    </Stage>
  );
};
const Box: Shot['C'] = ({f, end}) => {
  const t0 = wf(71, 'fit') - 6, c = cutCam(f, end, [{at: t0, e: [[-2.4, 2.7, -3.6], [-1.4, 2.3, -3.8]], a: [[0, 0.85, 0], [0, 0.85, 0]], F: [640, 660]}]);
  const k = (i: number) => springOut(clamp((f - t0 - 4 - i * 9) / 22)), CARD = plainMat('#B58A57', 0.03, 6, {n: 0.22, fr: 16});
  const lid = 1.9 * ez((f - t0) / 24), up = (i: number, y: number) => 0.45 + (y - 0.45) * k(i);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      room(S, 2.4);
      S.grp(CARD);
      S.bx([-0.95, 0, -0.65], [0.95, 0.04, 0.65], 0.01);
      for (const s of [-1, 1]) { S.bx([s * 0.93 - 0.025, 0, -0.65], [s * 0.93 + 0.025, 0.8, 0.65], 0.01); S.bx([-0.95, 0, s * 0.63 - 0.025], [0.95, 0.8, s * 0.63 + 0.025], 0.01); }
      for (const s of [-1, 1]) { const u: V3 = [s * Math.sin(lid - 1.1), Math.cos(lid - 1.1), 0]; S.box(add3([s * 0.94, 0.8, 0], u, 0.24), [0.02, 0.24, 0.63], 0.008, {l: [u[1], -u[0], 0], u, f: [0, 0, 1]}); }
      S.grp(plainMat('#D9C49A', 0.2, 12)); S.bx([-0.12, 0.02, -0.66], [0.12, 0.8, -0.652], 0.003);
      reflector(S, [-0.25, up(0, 1.5), 0.15], aimFr(nrm3([-0.35, 0.45, -0.8])), 0.55 * clamp(k(0), 0.2, 1));
      S.grp(DARK); S.cyl([0.55, up(1, 1.15), 0.1], 0.3, 0.13); S.grp(BRASS); S.cyl([0.55, up(1, 1.15) + 0.3, 0.1], 0.05, 0.15);
      tunerCard(S, [0.35, up(2, 1.05), -0.35], 0.75);
    }}>
      <Tag c={c} p={[0, 0.02, -1.0]} f={f} at={t0 + 20} text="SHIPPING BOX" col={DOCU.cyan} size={17} />
      <BigStat f={f} at={wf(71, '$800') - 10} x={76} y={96} big="~$800" small="OFF-THE-SHELF RIG" col={DOCU.amber} />
    </Stage>
  );
};

/* 14 · bài báo tháng 10/2025 và lời cảnh báo riêng */
const Paper: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(72), e: [[-1.7, 2.6, -2.6], [-1.0, 2.3, -2.4]], a: [[0, 0.95, 0.1], [0, 0.95, 0.1]], F: [640, 670]}]);
  const F = {l: ID.l, u: nrm3([0, 0.72, 0.69]), f: nrm3([0, 0.69, -0.72])}, cen: V3 = [0, 0.99, -0.05];
  const Q = (u: number, v: number): V3 => add3(add3(add3(cen, F.l, (u - 50) / 80), F.u, (65 - v) / 80), F.f, 0.013);
  const quad = (u: number, v: number, w: number, h: number) => [Q(u, v), Q(u + w, v), Q(u + w, v + h), Q(u, v + h)].map((p) => pj(c, p)).map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');
  const a = pj(c, Q(10, 24)), b = pj(c, Q(90, 24)), d = pj(c, Q(10, 34)), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const M = `matrix(${((b[0] - a[0]) / 80).toFixed(4)} ${((b[1] - a[1]) / 80).toFixed(4)} ${((d[0] - a[0]) / 10).toFixed(4)} ${((d[1] - a[1]) / 10).toFixed(4)} ${a[0].toFixed(1)} ${a[1].toFixed(1)})`;
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      room(S, 1.6);
      S.grp(plainMat('#6E5138', 0.2, 18, {n: 0.25, fr: 9})); S.bx([-1.7, 0.3, -0.7], [1.7, 0.4, 0.9], 0.02);
      for (const x of [-1.5, 1.5]) S.bx([x - 0.07, 0, -0.5], [x + 0.07, 0.3, 0.7], 0.01);
      S.grp(SLATE); S.box(add3(cen, F.f, -0.05), [0.68, 0.86, 0.02], 0.02, F); S.bx([-0.7, 0.4, -0.75], [0.7, 0.46, -0.55], 0.01);
      S.grp(WHITE); S.box(cen, [0.625, 0.8125, 0.01], 0.004, F);
    }}>
      <polygon points={quad(0, 0, 100, 130)} fill="#EEF1F5" />
      <polygon points={quad(0, 0, 100, 9)} fill="#1C4D7A" />
      {L > 10 && <g transform={M} fontFamily="Georgia, serif"><text x={40} y={2} fontSize={11.5} fontWeight={700} textAnchor="middle" fill="#14243A">Don’t Look Up</text><text x={40} y={11} fontSize={5} textAnchor="middle" fill="#4C5E76">ACM CCS ’25</text></g>}
      {N(26).map((i) => <polygon key={i} points={quad(i % 2 ? 53 : 10, 44 + Math.floor(i / 2) * 6, 30 + 7 * rnd(i * 1.9), 2)} fill="#A9B5C4" />)}
      <BigStat f={f} at={wf(72, 'october') - 6} x={76} y={96} big="OCT 2025" small="PUBLISHED" col={DOCU.cyan} />
    </Stage>
  );
};
const trio = (S: Scn, w: Parameters<typeof mountainBank>[1], f: number) => {
  fieldSet(S, w);
  for (const [x, z] of [[2.9, 6], [3.8, 13], [4.8, 21]]) pylon(S, [x, 0, z], 1.15);
  cellTower(S, [0, 0, 0.3], 0.58, f); mountainBank(S, w, [-2.15, 0, 0], 0.52, false, false); pylon(S, [2.15, 0, 0.2], 0.95);
};
const HEAD: V3[] = [[-2.15, 1.0, 0], [0, 2.1, 0.2], [2.15, 1.85, 0.2]];
const Warn: Shot['C'] = ({f, end}) => {
  const t0 = wf(72, 'privately') - 6, c = cutCam(f, end, [{at: t0, e: [[-3.0, 2.8, -7.0], [-1.4, 2.4, -7.2]], a: [[0, 1.4, 0], [0, 1.35, 0]], F: [640, 660]}]);
  const w = world('field', c, f, {yaw: -30, fd: 70, keyAz: 208, keyEl: 34}), src: V3 = [0, 3.5, -1.2];
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      trio(S, w, f);
      HEAD.forEach((h, i) => {
        const u = ez((f - t0 - 10 - i * 9) / 36), p = add3(mix3(src, h, u), [0, 0.7 * Math.sin(Math.PI * u), 0]);
        if (f < t0 + 10 + i * 9 || u >= 1) return;
        S.grp(WHITE); S.box(p, [0.24, 0.16, 0.02], 0.008, yawFr(20 * Math.sin(f * 0.1 + i)));
        S.grp(RD); S.box(add3(p, [0, 0, -0.024]), [0.045, 0.045, 0.012], 0.01);
      });
    }}>
      <BankSign c={c} p={[-2.15, 0, 0]} s={0.52} />
      {HEAD.map((h, i) => f > t0 + 46 + i * 9 && <Glow key={i} c={c} p={h} r={0.9} col={DOCU.amber} k={0.5 * (0.6 + 0.4 * Math.sin(f * 0.2))} />)}
      <Chip f={f} at={wf(72, 'warned') - 2} x={480} y={490} text="PRIVATE WARNING" col={DOCU.amber} />
    </Stage>
  );
};
/* 15 · phản ứng chẻ đôi */
const Split: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(73), e: [[0, 3.0, -5.4], [0, 2.5, -4.9]], a: [[0, 0.5, 0.6], [0, 0.55, 0.8]], F: [620, 640]}]);
  const k = ez((f - wf(73, 'split') + 8) / 26), J: V3 = [0, 0.35, -0.3], A: V3 = [-2.4, 0.35, 1.8], B: V3 = [2.4, 0.35, 1.8];
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      room(S, 3.4);
      S.grp(plainMat('#55647C', 0.3, 24, {n: 0.14, fr: 12})); S.cap([0, 0.35, -4], J, 0.13, 0.13); S.ell(J, 0.24);
      if (k > 0) { S.grp(plainMat('#2F8F68', 0.3, 24, {n: 0.14, fr: 12})); S.cap(J, mix3(J, A, k), 0.13, 0.13); S.grp(plainMat('#A8402F', 0.3, 24, {n: 0.14, fr: 12})); S.cap(J, mix3(J, B, k), 0.13, 0.13); }
      packets(S, [[0, 0.56, -4], [0, 0.56, -0.3]], 6, f * 0.02, AM, 0.07);
    }}>
      {[A, B].map((p, i) => { const q = pj(c, add3(p, [0, 0.8, 0])); return <HudLock key={i} f={f} at={wf(73, 'split') + 2} openAt={i ? wf(73, 'two') - 2 : undefined} x={q[0]} y={q[1]} s={1.3} col={GGREEN} />; })}
    </Stage>
  );
};
/* 16 · nhà mạng khoá nhanh */
const Carriers: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: at(74), e: [[-4.4, 1.6, -5.0], [-3.2, 1.9, -5.4]], a: [[-0.4, 1.25, 1.2], [-0.3, 1.3, 1.2]], F: [600, 620]},
    {at: wf(74, 'within') - 8, e: [[2.6, 1.1, -4.0], [1.9, 1.5, -4.5]], a: [[-0.4, 1.5, 0.6], [-0.4, 1.5, 0.6]], F: [600, 620]},
  ]);
  const w = world('suburb', c, f, {yaw: 62, fd: 46, keyAz: 208, keyEl: 34, cover: 0.55}), T: V3[] = [[-0.7, 0, 0.4], [-0.6, 0, 9], [4.6, 0, 9]];
  const t = (i: number) => wf(74, 'encryption') - 4 + i * 9;
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      suburbSet(S, w, {lot: [1.32, 7.32, -9, 2.55], road: 3.6});
      cottage(S, w, [-2.9, 0, 2.5], 1.62, 0, 3, -1); cottage(S, w, [0.9, 0, 2.55], 1.5, 2, 9, -1); tree(S, w, [-3.9, 0, 0.5], 0.27, 5);
      T.forEach((p, i) => { cellTower(S, p, 0.72, f + i * 9); const h = add3(p, [0, 2.5, 0]), ok = f > t(i); beam(S, h, add3(h, [1.6, 6, 1.4]), {k: 1, col: ok ? '#1E8F6B' : OPENB, m: ok ? GN : RD, n: 8, ph: f * 0.016 + i * 0.2, size: 0.06}); });
    }}>
      {T.map((p, i) => { const q = pj(c, add3(p, [0, 1.7, -0.3])); return <HudLock key={i} f={f} at={t(i)} x={q[0]} y={q[1]} s={i ? 0.6 : 1.25} col={GGREEN} slam={i === 0} />; })}
      <Chip f={f} at={wf(74, 'within') - 4} x={480} y={490} text="LOCKED IN WEEKS" col={GGREEN} />
    </Stage>
  );
};
/* 17 · nơi khác vẫn để ngỏ */
const SlowPipe: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(75), e: [[3.6, 1.5, -3.8], [2.6, 1.4, -4.2]], a: [[0.1, 1.0, 0.2], [0.1, 1.0, 0.2]], F: [660, 680]}]);
  const w = world('desert', c, f, {yaw: 30, fd: 70, keyAz: 150, keyEl: 30}), d: V3 = [0.95, 1.62, 0.55], q = pj(c, [0, 1.75, 0]);
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      desertSet(S, w, false); pipeline(S, [0, 0, 0.1], 0.82, 0.2);
      S.grp(STEEL); S.cyl([0.95, 0, 0.6], 1.5, 0.03); reflector(S, d, aimFr([0.42, 0.88, -0.28]), 0.42);
      beam(S, d, [2.9, 6, -1.2], {k: 1, col: OPENB, m: RD, n: 10, ph: f * 0.018, size: 0.06});
    }}>
      <HudLock f={f} at={wf(75, 'critical') - 20} openAt={wf(75, 'critical')} x={q[0]} y={q[1]} s={1.2} />
      <Chip f={f} at={wf(75, 'infrastructure') - 2} x={480} y={490} text="CRITICAL INFRA" col={GRED} />
    </Stage>
  );
};
const SlowGrid: Shot['C'] = ({f, end}) => {
  const t0 = wf(75, 'reacted') - 6, mo = wf(75, 'months') - 6;
  const c = cutCam(f, end, [
    {at: t0, e: [[-2.8, 0.8, -4.6], [-1.8, 1.0, -4.9]], a: [[0.4, 1.5, 2], [0.4, 1.5, 2]], F: [600, 610]},
    {at: mo, e: [[4.2, 2.6, -5.0], [3.2, 2.9, -5.6]], a: [[0, 1.2, 2], [0, 1.2, 2]], F: [600, 610]},
  ]);
  const u = clamp((f - t0) / (end - t0)), w = world('field', c, f, {yaw: 44, fd: 70, keyAz: lerp(170, 215, u), keyEl: 30}), X: V3[] = [[0.2, 0, 0.2], [1.6, 0, 5], [3.0, 0, 10], [4.4, 0, 16]];
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      fieldSet(S, w); X.forEach((p) => pylon(S, p, 1.15));
      const d = vsat(S, [-1.4, 0, -0.2], azEl(20, 44), 0.4, 0.8); S.grp(WHITE); S.bx([-2.5, 0, 0.1], [-1.75, 0.6, 0.8], 0.02);
      beam(S, d, add3(d, mul3(azEl(20, 44), 9)), {k: 1, col: OPENB, m: RD, n: 12, ph: f * 0.015, size: 0.06});
    }}>
      {X.slice(0, 3).map((p, i) => { const q = pj(c, add3(p, [0, 2.75, 0])); return <HudLock key={i} f={f} at={t0 + 8 + i * 5} openAt={t0 + 26 + i * 5} x={q[0]} y={Math.max(70, q[1])} s={[1, 0.62, 0.44][i]} />; })}
      <Chip f={f} at={mo + 4} x={480} y={490} text="MONTHS LATER: OPEN" col={GRED} />
    </Stage>
  );
};

/* 18 · chỉ một lát trời từ một mái nhà */
const Slice: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(76), e: [[-1.7, 1.0, -6.0], [0.6, 1.0, -6.6]], a: [[0, 4.2, 6], [0, 4.2, 6]], F: [450, 470]}]);
  const n = 39 * ez((f - at(76) - 10) / 70), pos = (i: number): V3 => { const t = (i / 38) * 2 - 1; return [t * 17, 15.5 - 8.5 * t * t, 22 - 5 * t * t]; };
  const tar = pos(clamp(n - 1, 0, 38)), dv = sub3(tar, RIG0), rig: Rig = {p: RIG0, az: (Math.atan2(dv[0], dv[2]) * 180) / Math.PI, el: (Math.atan2(dv[1], Math.hypot(dv[0], dv[2])) * 180) / Math.PI, s: 1.3};
  return (
    <RoofStage f={f} c={c} mode="night" build={(S) => {
      rigB(S, rig);
      N(39).forEach((i) => {
        const p = pos(i), on = i < n;
        S.grp(on ? AM : STEEL, {cast: false, ao: 0}); S.box(p, [0.13, 0.13, 0.13], 0.03);
        S.grp(on ? CY : plainMat('#3E5F92'), {cast: false, ao: 0}); for (const s of [-1, 1]) S.box(add3(p, [0, s * 0.42, 0]), [0.09, 0.22, 0.03], 0.01);
      });
    }}>
      <Path3 c={c} pts={N(39).map(pos)} col={DOCU.sky} w={0.9} k={0.35} />
      <BigStat f={f} at={at(76) + 14} x={76} y={110} big="39" small="GEO SATELLITES" col={DOCU.cyan} />
    </RoofStage>
  );
};
const ring = (S: Scn, C: V3, F: ReturnType<typeof globeFr>, R: number, on: (lon: number) => boolean) => N(60).forEach((i) => {
  const lon = -180 + i * 6, p = geoPt(C, F, R * 2.1, 0, lon), k = on(lon), B = aimFr(nrm3(sub3(C, p)));
  S.grp(k ? AM : STEEL, {cast: false, ao: 0}); S.box(p, [0.045, 0.045, 0.045], 0.01, B);
  S.grp(k ? CY : plainMat('#5277A8'), {cast: false, ao: 0}); for (const s of [-1, 1]) S.box(add3(p, [0, s * 0.12, 0]), [0.028, 0.07, 0.01], 0.004);
});
const OneRoof: Shot['C'] = ({f, end}) => {
  const t0 = wf(76, 'visible') - 10, C: V3 = [0, 0.1, 0], R = 1.55, F = globeFr(-108 + (f - t0) * 0.04, 8), SD = geoPt(C, F, R, 32.7, -117.2), k = ez((f - t0) / 40);
  const c = cutCam(f, end, [{at: t0, e: [[-1.4, 0.9, -8.6], [0.4, 1.2, -8.8]], a: [[0, -0.1, 0], [0, -0.1, 0]], F: [640, 640]}]);
  const vis = (l: number) => Math.abs(l + 117) < 62;
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, R]} build={(S) => { globe(S, C, F, R, {lon: -108, k: 0}); ring(S, C, F, R, vis); }}>
      {N(60).map((i) => -180 + i * 6).filter(vis).map((l) => <Path3 key={l} c={c} pts={[SD, mix3(SD, geoPt(C, F, R * 2.1, 0, l), k)]} col={DOCU.cyan} w={1.2} k={0.6} />)}
      <Pin c={c} p={SD} f={f} at={t0 + 6} text="ONE ROOFTOP" col={DOCU.amber} dx={-70} />
    </Stage>
  );
};
/* 19 · cùng thói quen ở châu Âu, châu Á, châu Phi */
const World3: Shot['C'] = ({f, end}) => {
  const T = [wf(77, 'europe'), wf(77, 'asia'), wf(77, 'africa')], turn = ez((f - T[1] + 14) / 26) - ez((f - T[2] + 14) / 26);
  const C: V3 = [0, 0.05, 0], R = 1.75, F = globeFr(22 + 62 * turn, 14);
  const c = cutCam(f, end, [{at: at(77), e: [[1.6, 0.9, -8.4], [-0.8, 0.7, -8.0]], a: [[0, -0.05, 0], [0, -0.05, 0]], F: [650, 660]}]);
  const o = (lon: number, lat: number): Sat => { const p = geoPt(C, F, R * 1.6, lat, lon); return {p, F: aimFr(sub3(C, p)), s: 0.26, t: f, open: 0.6, flow: 1, aim: C}; };
  const G = [{lon: -18, lat: 58, g: [48, 12]}, {lon: 122, lat: 52, g: [32, 95]}, {lon: 62, lat: -8, g: [2, 22]}];
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, R]} build={(S) => {
      globe(S, C, F, R, {lon: 30, k: 0}); ring(S, C, F, R, (l) => l > -30 && l < 150 && f > at(77) + (l + 30) * 0.3);
      G.forEach((q) => geoSat(S, o(q.lon, q.lat)));
    }}>
      {G.map((q, i) => { const s = o(q.lon, q.lat), k = ez((f - T[i] + 8) / 24); return k > 0 && !hidden(c, s.p, C, R) && <Cone key={i} c={c} from={satDish(s, 'tx')} ring={footRing(C, sub3(geoPt(C, F, R, q.g[0], q.g[1]), C), R, 0.42 * k)} k={0.7 * k} />; })}
      {G.map((q, i) => <Pin key={i} c={c} p={geoPt(C, F, R, q.g[0], q.g[1])} f={f} at={T[i] - 4} text={['EUROPE', 'ASIA', 'AFRICA'][i]} col={DOCU.amber} dx={0} out={i === 0 ? T[1] - 14 : i === 1 ? T[2] - 14 : undefined} />)}
      <Halo c={c} pts={N(61).map((i) => geoPt(C, F, R * 2.1, 0, i * 6))} C={C} R={R} col={DOCU.sky} w={0.8} k={0.3} />
    </Stage>
  );
};

/* 20 · bài học: nhìn từ mái nhà ra thành phố */
const Lesson: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(78), e: [[-2.6, 2.2, -4.6], [-1.6, 2.5, -4.9]], a: [[0.4, 1.5, 3], [0.4, 1.6, 3]], F: [600, 610]}]);
  const rig: Rig = {p: [1.5, 0, 1.6], az: 200, el: 44, s: 1.2};
  return (
    <RoofStage f={f} c={c} mode="dusk" build={(S) => { rigB(S, rig); tabletter(S, f, {p: [-0.5, 0, 1.2], deg: 40}); }}>
      <Glow c={c} p={rigPts(rig).lnb} r={0.8} col={DOCU.cyan} k={0.45} />
    </RoofStage>
  );
};
const Shortcuts: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: at(79), e: [[-3.8, 2.4, -7.0], [-1.6, 3.4, -7.4]], a: [[0, 2.0, 2], [0, 2.0, 2]], F: [600, 620]},
    {at: wf(79, 'survive') - 6, e: [[3.4, 1.4, -4.6], [2.2, 1.8, -5.0]], a: [[0, 1.7, 2], [0, 1.8, 2]], F: [600, 620]},
  ]);
  const w = world('cityNight', c, f, {yaw: 30, fd: 60, keyAz: 205, keyEl: 42}), t = wf(79, 'hides') - 4;
  const L: V3[] = [[-3.2, 2.4, 3.4], [-1.5, 3.2, 3.4], [0.2, 2.2, 3.4], [1.9, 3.4, 3.4], [3.6, 2.6, 3.4], [5.2, 3.2, 3.4]];
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      plain(S, w, 0, cityG(1.7, 3.2)); blocks(S, w, 3.6, {lit: 0.6, low: 1.2}); lamps(S, w, 1.62, [-7.2, -3.4, 0.4, 4.2, 8], 2.3);
      cellTower(S, [-1.6, 0, 0.6], 0.7, f);
      const d = vsat(S, [1.2, 0, 0.2], azEl(20, 46), 0.5, 1); beam(S, add3(d, mul3(azEl(20, 46), 9)), d, {k: 1, col: BEAM, m: CY, n: 12, ph: f * 0.015, size: 0.06});
    }}>
      {L.map((p, i) => { const q = pj(c, p); return <HudLock key={i} f={f} at={at(79) + 8 + i * 5} openAt={t + i * 8} x={q[0]} y={Math.max(60, q[1])} s={0.8} />; })}
      <Chip f={f} at={wf(79, 'nobody') - 4} x={480} y={490} text="NOBODY CHECKS" col={DOCU.amber} />
    </Stage>
  );
};
const Expensive: Shot['C'] = ({f, end}) => {
  const C: V3 = [2.2, -5.2, 7], R = 5.2, F = globeFr(-100, 24), o: Sat = {p: [0, 0.35 + bob(f, 2), 0], F: aimFr([0.22, -0.72, 0.62]), s: 0.9, t: f, open: 0.15, flow: 1};
  const c = cutCam(f, end, [{at: at(80), e: [[-4.0, 1.6, -4.8], [-2.4, 1.0, -5.6]], a: [[0.2, 0, 0], [0.3, 0, 0]], F: [620, 630]}]);
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, R]} build={(S) => { globe(S, C, F, R, {lon: -100, k: 0}); geoSat(S, o); }}>
      <Glow c={c} p={o.p} r={2} col={DOCU.cyan} k={0.2} />
    </Stage>
  );
};

/* 21 · kết: chiếc chảo ~$800, một mái nhà, một người ngẩng lên */
const LookUp: Shot['C'] = ({f, end}) => {
  const roof = wf(81, 'rooftop') - 8, who = wf(81, 'someone') - 8;
  const c = cutCam(f, end, [
    {at: at(81), e: [[-1.7, 0.8, -1.9], [-1.4, 0.95, -2.1]], a: [[0.05, 1.75, 0.9], [0.05, 1.75, 0.9]], F: [620, 640]},
    {at: roof, e: [[2.9, 1.7, -4.2], [2.5, 1.7, -4.0]], a: [[-0.4, 1.4, 1.2], [-0.4, 1.45, 1.2]], F: [620, 630]},
    {at: who, e: [[-2.7, 1.25, -1.0], [-1.2, 5.2, -9.0]], a: [[-1.2, 1.6, 1.7], [0, 3.4, 5]], F: [600, 520]},
  ]);
  const rig: Rig = {p: RIG0, az: 20, el: 50, s: 1.25}, P = rigPts(rig);
  return (
    <RoofStage f={f} c={c} mode="night" build={(S) => {
      rigB(S, rig);
      if (f >= roof) { resA(S, f, {p: [-1.4, 0, 1.6], deg: 158, gaze: [1.5, 9, 12]}); resB(S, f, {p: [1.45, 0, 1.6], deg: 195, gaze: [2, 9, 12]}); }
      beam(S, add3(P.lnb, P.B.f, 12), P.lnb, {k: 1, col: BEAM, m: CY, n: 20, ph: f * 0.014, size: 0.06});
      if (f >= who) rain(S, [-9, 3, 4], [9, 12, 16], Math.round(26 * ez((f - who) / 50)), f * 0.008, CY, [-0.15, -1, -0.25], 0.34, 0.014);
    }}>
      <Glow c={c} p={P.lnb} r={1} col={DOCU.cyan} k={0.45} />
      <Counter f={f} at={wf(81, '$800') - 6} out={roof - 4} x={76} y={110} to={800} dur={20} pre="~$" small="OFF-THE-SHELF RIG" size={78} anchor="start" />
      <rect x={-10} y={-10} width={980} height={560} fill="#04070D" opacity={ramp(f, P4.to - 22, 20)} />
    </RoofStage>
  );
};

const SHOTS: Shot[] = [
  {at: P4.from, C: Title},
  {at: at(60), fade: 10, C: Giants},
  {at: at(61), C: Study},
  {at: wf(61, 'brilliant') - 16, C: Suspects},
  {at: at(62), C: Curtain},
  {at: at(63), C: LockedSky},
  {at: at(64), C: Formats},
  {at: wf(64, 'traveling') - 6, C: Overhead},
  {at: tN, C: Lost},
  {at: at(65), C: TwentyYears},
  {at: at(66), C: OldGear},
  {at: at(67), C: Swap},
  {at: wf(67, 'managing') - 6, tr: {k: 'node', a: 'HARDWARE', b: 'DESERT STATIONS', pre: 14, len: 36}, C: Keys},
  {at: wf(67, 'paying') - 6, C: Bandwidth},
  {at: at(68), C: SkipIt},
  {at: at(69), hold: {at: 16983, len: 15, text: 'ONE SIMPLE LAW'}, C: Law},
  {at: at(70), C: Curves},
  {at: at(71), C: BigStation},
  {at: wf(71, 'fit') - 6, tr: {k: 'drop', no: 'EVIDENCE 04', value: '~$800', title: 'OFF-THE-SHELF RIG', pre: 24}, C: Box},
  {at: at(72), C: Paper},
  {at: wf(72, 'privately') - 6, C: Warn},
  {at: at(73), C: Split},
  {at: at(74), C: Carriers},
  {at: at(75), tr: {k: 'node', a: 'PHONE CARRIERS', b: 'CRITICAL INFRA', pre: 14, len: 36}, C: SlowPipe},
  {at: wf(75, 'reacted') - 6, C: SlowGrid},
  {at: at(76), C: Slice},
  {at: wf(76, 'visible') - 10, C: OneRoof},
  {at: at(77), tr: {k: 'tile', labels: ['EUROPE', 'ASIA', 'AFRICA']}, C: World3},
  {at: at(78), C: Lesson},
  {at: at(79), C: Shortcuts},
  {at: at(80), C: Expensive},
  {at: at(81), hold: {at: 19653, len: 9, text: 'ALL IT TAKES'}, C: LookUp},
];
export const Act4Obscurity: React.FC<{f: number}> = ({f}) => <Timeline f={f} end={P4.to} shots={SHOTS} />;
