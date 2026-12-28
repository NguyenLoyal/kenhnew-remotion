/** PART 1 · THE INVISIBLE UMBRELLA 3753–7297: cáp ngầm dưới phố → nơi cáp không tới → quỹ đạo địa tĩnh → nón sóng phủ 1/3 hành tinh → sân sau nhà dân */
import React from 'react';
import {cottage, town, TownLamps} from './Ep01Town';
import {RoofStage, rigB} from './Ep01Roof';
import {plain, seaG, tree, world} from './Ep01World';
import {alpineSet, desertSet, parked, suburbSet, trenchStreet} from './Ep01Land';
import type {Hold} from '../core/MannequinBody';
import {DOCU, Glow, Motes} from '../core/CoreKit';
import {add3, clamp, dot3, ez, facing, lerp, loc, mix3, mul3, nrm3, pj, ramp, sub3, type V3} from '../core/CoreEng';
import {emitMat, plainMat} from '../core/CoreRay';
import {easeOutExpo, springOut} from '../rules/motionTokens';
import {Arrow, Counter, Point, QMark} from './Ep01Guide';
import {
  AM, BigStat, CABLE_Y, CABLE_Z, CONC, CY, Chapter, Cone, GEO_K, PARTS, Path3, STEEL, Stage, Tag, aimFr, at, azEl, beam, cellTower, RIG_DOME,
  RIG_LEGS, rollFr, cruise, cruiseSky, cutCam, footRing, geoPt, globe, globeFr, jet, oilRig, rain, resB, vsat, wf, type Rig,
} from './Ep01Assets';
import {Timeline, type Shot} from './Ep01Forensic';
import {mountainBank, BankSign} from './Ep01Bank';
import {SAT_FR, geoSat, linkPair, satDish, satPath, type Sat} from './Ep01Sat';

const P1 = PARTS[1];
const BEAM = '#1296B5';
const O3: V3 = [0, 0, 0];

/* 1 · thẻ chương: chiếc ô sóng mở trên hành tinh */
const Title: Shot['C'] = ({f, end}) => {
  const k = easeOutExpo(clamp((f - P1.from - 4) / 60));
  const F = globeFr(-92 + (f - P1.from) * 0.06, 12), C: V3 = [0.9, -0.5, 0], sat = geoPt(C, F, 3.9, 0, -96), o: Sat = {p: sat, F: aimFr(sub3(C, sat)), s: 0.36, t: f, aim: C};
  const c = cutCam(f, end, [{at: P1.from, e: [[-5.6, 3.4, -5.6], [-5.0, 2.7, -6.4]], a: [[0.2, 0.1, -1], [0, 0, -1]], F: [640, 660]}]);
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, 1.5]} build={(S) => {
      globe(S, C, F, 1.5, {lon: -96, k});
      geoSat(S, o);
      linkPair(S, o, C, 1.5, geoPt(C, F, 1.5, 38, -78), f, k, 1.1);
    }}>
      <Cone c={c} from={satDish(o, 'tx')} ring={footRing(C, sub3(sat, C), 1.5, k)} k={0.75 * k} />
      <Chapter f={f} from={P1.from} to={end} no="PART ONE" title="The Invisible Umbrella" />
    </Stage>
  );
};

/* 2 · mặt phố rồi chui xuống lòng đất */
const Fiber: Shot['C'] = ({f, end}) => {
  const dive = wf(14, 'fiber') - 50;
  const c = cutCam(f, end, [
    {at: at(14), e: [[-4.6, 3.6, -4.8], [-2.4, 2.9, -4.6]], a: [[-0.6, 0.5, 0.6], [0.2, 0.4, 0.4]], F: [640, 660]},
    {at: dive, e: [[-2.2, 1.9, -4.4], [0.2, -0.35, -2.9]], a: [[0.2, 0.3, 0.3], [1.4, -0.45, -0.3]], F: [640, 660]},
  ]);
  const w = world('cityDusk', c, f, {yaw: 45, fd: 70, keyAz: 208, keyEl: 40});
  return (
    <Stage f={f} c={c} w={w} build={(S) => trenchStreet(S, w, f)}>
      <Glow c={c} p={[1.6, CABLE_Y, CABLE_Z]} r={0.9} col={DOCU.sky} k={0.35} />
      <Tag c={c} p={[-1.1, 2.2, 1.2]} f={f} at={wf(14, 'phone') - 2} out={dive - 6} text="CALLS" col={DOCU.sky} />
      <Tag c={c} p={[1.3, 2.4, 1.2]} f={f} at={wf(14, 'transfer') - 14} out={dive - 2} text="TRANSFERS" col={DOCU.amber} />
      <Point c={c} p={[1.5, CABLE_Y, CABLE_Z - 0.1]} f={f} at={wf(14, 'optic') - 4} dx={70} dy={58} text="FIBER OPTIC" col={DOCU.sky} />
    </Stage>
  );
};

/* 3 · đô thị dày đặc: cáp chạy dưới mọi toà nhà */
const Dense: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(15), e: [[4.8, 2.6, -5.0], [2.9, 2.0, -5.2]], a: [[0.4, 0.1, 0.2], [0, 0.1, 0.2]], F: [640, 640]}]);
  const w = world('cityNight', c, f, {yaw: -34, fd: 70, keyAz: 160, keyEl: 42});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      trenchStreet(S, w, f, {lit: 0.62});
      S.grp(CY, {cast: false, ao: 0});
      for (let i = 0; i < 6; i++) {
        const k = ez((f - at(15) - 10 - i * 7) / 24), x = -3.8 + i * 1.32;
        if (k > 0.03 && x < 4) S.cap([x, CABLE_Y + 0.12, CABLE_Z + 0.02], [x, lerp(CABLE_Y + 0.12, -0.02, k), CABLE_Z + 0.02], 0.014);
      }
    }}>
      <Tag c={c} p={[0, 2.95, 1.2]} f={f} at={wf(15, 'dense')} text="DENSE CITIES" col={DOCU.sky} />
    </Stage>
  );
};

/* 4 · cận cảnh ống cáp: xung ánh sáng, muốn chạm vào phải đào đường */
const Conduit: Shot['C'] = ({f, end}) => {
  const dig = ez((f - wf(16, 'digging') + 14) / 30);
  const c = cutCam(f, end, [
    {at: at(16), e: [[-1.4, -0.25, -1.9], [0.9, -0.4, -1.75]], a: [[0.3, CABLE_Y, CABLE_Z], [1.7, CABLE_Y, CABLE_Z]], F: [600, 640]},
    {at: wf(16, 'without') - 6, e: [[3.0, 1.9, -4.2], [2.2, 1.6, -3.9]], a: [[0.7, -0.1, -0.2], [0.7, -0.1, -0.2]], F: [660, 700]},
  ]);
  const w = world('cityDusk', c, f, {yaw: f < wf(16, 'without') - 6 ? 45 : -24, fd: 70, keyAz: 200, keyEl: 40});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      trenchStreet(S, w, f);
      if (dig > 0.01) {
        const y = lerp(1.7, 0.18, dig) + 0.05 * Math.sin(f * 1.4) * (dig > 0.95 ? 1 : 0);
        S.grp(AM);
        S.box([0.7, y + 0.42, -0.36], [0.09, 0.2, 0.09], 0.03);
        S.cap([0.5, y + 0.64, -0.36], [0.9, y + 0.64, -0.36], 0.03);
        S.grp(STEEL);
        S.cap([0.7, y + 0.24, -0.36], [0.7, y - 0.14, -0.36], 0.035, 0.008);
      }
    }}>
      <Glow c={c} p={[1.3, CABLE_Y, CABLE_Z]} r={0.8} col={DOCU.sky} k={0.45} />
      <Tag c={c} p={[1.4, CABLE_Y - 0.3, CABLE_Z - 0.1]} f={f} at={wf(16, 'fast') - 4} out={wf(16, 'without') - 14} text="FAST" col={DOCU.sky} />
      <Point c={c} p={[0.7, 0.05, -0.36]} f={f} at={wf(16, 'difficult')} out={end - 6} dx={130} dy={-90} text="HARD TO TAP" col={DOCU.amber} />
    </Stage>
  );
};

/* 5 · cáp đứt ở rìa thành phố, bên kia là hoang mạc */
const CityEdge: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(17), e: [[1.6, 1.0, -5.0], [6.0, 1.5, -6.2]], a: [[1.8, -0.2, 0], [5.3, 0.1, 0.2]], F: [660, 600]}]);
  const w = world('cityDusk', c, f, {yaw: -14, fd: 80, far: 'mesa', keyAz: 205, keyEl: 38});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      trenchStreet(S, w, f, {edge: 4.4});
      cellTower(S, [8.2, 0, 1.0], 0.75, f);
    }}>
      <Glow c={c} p={[4.25, CABLE_Y, CABLE_Z]} r={0.55} col={DOCU.amber} k={0.6 + 0.25 * Math.sin(f * 0.25)} />
      <Point c={c} p={[4.28, CABLE_Y, CABLE_Z]} f={f} at={wf(17, 'leave') - 14} dx={80} dy={62} text="CABLE ENDS" col={DOCU.amber} />
    </Stage>
  );
};

/* 6 · tháp di động giữa sa mạc */
export const Desert: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(18), e: [[-3.4, 0.8, -4.9], [-2.0, 2.3, -4.7]], a: [[0, 1.3, 0.3], [0, 1.6, 0.3]], F: [600, 600]}]);
  const w = world('desert', c, f, {yaw: 20, fd: 80, keyAz: 208, keyEl: 34});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      desertSet(S, w);
      cellTower(S, [0.2, 0, 0.5], 1, f);
      vsat(S, [-1.35, 0, -0.1], azEl(24, 42), 0.36, 0.75);
    }}>
      <Motes c={c} f={f} box={[[-3, 0, -1], [3, 2, 2]]} n={16} k={0.35} col="#F2D3A6" wind={0.02} />
      <Point c={c} p={[0.2, 2.2, 0.5]} f={f} at={wf(18, 'tower') - 2} dx={110} dy={-30} text="DESERT TOWER" col={DOCU.amber} />
    </Stage>
  );
};

/* 7 · giàn khoan ngoài khơi */
export const Offshore: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: end - 113, e: [[5.0, 0.85, -5.6], [3.9, 1.5, -6.0]], a: [[0.1, 1.6, 0.4], [0.1, 1.65, 0.4]], F: [740, 770]}]);
  const w = world('oceanDusk', c, f, {keyAz: 118, keyEl: 30});
  const P: V3 = [0, 0, 0.4], k = 1.05;
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      plain(S, w, 0, seaG(w, {sc: 2.2, foam: [...RIG_LEGS.map(([x, z]) => [P[0] + x * k, P[2] + z * k, 0.105 * k] as [number, number, number]), [P[0] + 0.05 * k, P[2], 0.06]]}));
      oilRig(S, P, k, f);
      beam(S, [-9, 26, 20], add3(P, RIG_DOME, k), {k: ez((f - wf(18, 'offshore')) / 26), col: BEAM, m: CY, n: 18, ph: f * 0.017, size: 0.07, r: 0.009});
    }}>
      <Point c={c} p={add3(P, RIG_DOME, k)} f={f} at={wf(18, 'offshore') + 4} dx={-120} dy={-40} text="OFFSHORE RIG" col={DOCU.sky} />
    </Stage>
  );
};

/* 8 · chi nhánh ngân hàng thị trấn núi */
const Alpine: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: end - 82, e: [[-4.4, 1.55, -6.6], [-3.5, 1.3, -6.0]], a: [[0.35, 0.86, 0], [0.45, 0.86, 0]], F: [700, 740]}]);
  const w = world('alpine', c, f, {yaw: 30, fd: 60, keyAz: 205, keyEl: 36});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      alpineSet(S, w, 3.2, true);
      mountainBank(S, w, [0, 0, 0], 1);
    }}>
      <BankSign c={c} p={[0, 0, 0]} s={1} />
      <Motes c={c} f={f} box={[[-3, 0, -1.5], [3, 3, 2]]} n={30} k={0.7} col="#FFFFFF" vy={-0.012} />
      <Point c={c} p={[1.28, 1.5, 0.42]} f={f} at={end - 62} dx={90} dy={-70} text="MOUNTAIN BANK" col={DOCU.sky} />
    </Stage>
  );
};

/* 9 · máy bay bảy dặm trên cao; cáp vươn lên rồi hụt */
const SevenMiles: Shot['C'] = ({f, end}) => {
  const drag = at(19);
  const c = cutCam(f, end, [
    {at: wf(18, 'passenger') - 6, e: [[4.4, 2.6, -5.2], [3.0, 1.4, -5.6]], a: [[0, 1.4, 0], [0, 1.2, 0]], F: [620, 620]},
    {at: drag - 4, e: [[-3.4, 0.2, -6.4], [-2.6, 0.8, -7.2]], a: [[0, 0.8, 0], [0, 0.4, 0]], F: [600, 600]},
  ]);
  const F = aimFr([1, 0.03 + 0.015 * Math.sin(f * 0.04), -0.2]);
  const p: V3 = [0.12 * Math.sin(f * 0.02), 1.75 + 0.05 * Math.sin(f * 0.05), 0];
  const up = ez((f - drag) / 46), fall = ramp(f, drag + 58, 34);
  const tip: V3 = [lerp(-2.0, -0.5, up) - 1.0 * fall, lerp(-2.3, 1.0, up) - 2.6 * fall * fall, 0];
  const w = world('highAlt', c, f, {yaw: f < drag - 4 ? -22 : 34, keyAz: f < drag - 4 ? 118 : -118, keyEl: 40});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      jet(S, p, F, 1);
      cruiseSky(S, w, p, F);
      if (f >= drag - 4) {
        S.grp(emitMat('#F59E0B', 0.55), {cast: false});
        const A: V3 = [-4.6, -14, 3];
        S.chain(Array.from({length: 13}, (_, i) => {
          const t = i / 12;
          const m = mix3(A, tip, t);
          return add3(m, [0.35 * Math.sin(t * Math.PI + f * 0.03) * (0.4 + fall), -0.5 * Math.sin(t * Math.PI), 0]);
        }), [0.045]);
        S.grp(CY, {cast: false, ao: 0});
        S.ell(tip, 0.07);
      }
    }}>
      <Point c={c} p={loc(p, F, [0, 0.36, -0.15])} f={f} at={wf(18, 'seven') - 6} out={drag - 14} dx={90} dy={-46} text="7 MILES UP" col={DOCU.sky} />
      <Point c={c} p={tip} f={f} at={wf(19, 'cable') - 6} out={drag + 76} dx={110} dy={36} text="NO CABLE" col={DOCU.amber} />
    </Stage>
  );
};

/* 10 · vệ tinh lướt ngang ống kính, vỏ hé lộ mạch bên trong */
const FlyBy: Shot['C'] = ({f, end}) => {
  const open = 0.75 * easeOutExpo(clamp((f - at(20) - 46) / 50));
  const o = {p: [0, 0.3, 0] as V3, F: SAT_FR, s: 1, open, t: f, flow: clamp((f - at(20) - 66) / 40)};
  const c = cutCam(f, end, [{at: at(20), e: [[-4.2, -0.6, -3.6], [-0.8, 0.9, -4.6]], a: [[0.6, 0.3, 0], [0, 0.25, 0]], F: [560, 660]}]);
  return (
    <Stage f={f} c={c} kind="space" atmo={[[2.6, -7.0, 9], 5.2]} build={(S) => {
      globe(S, [2.6, -7.0, 9], globeFr(-80, 18), 5.2);
      geoSat(S, o);
    }}>
      <Glow c={c} p={satPath(o)[7]} r={0.6} col={DOCU.cyan} k={0.6 * o.flow} />
      <Tag c={c} p={[0, 1.45, 0]} f={f} at={wf(20, 'satellites') - 8} text="GEOSTATIONARY" col={DOCU.cyan} dy={-14} />
    </Stage>
  );
};

/* 11 · đúng tỉ lệ: 22.000 dặm */
const TrueScale: Shot['C'] = ({f, end}) => {
  const s0 = wf(20, '22') - 26;
  const k = easeOutExpo(clamp((f - s0 - 6) / 44));
  const C: V3 = [-2.8, -0.15, 0], R = 0.9, F = globeFr(-96, 8);
  const A: V3 = add3(C, [R, 0, 0]), B: V3 = add3(C, [R * GEO_K, 0, 0]), tip = mix3(A, B, k);
  const c = cutCam(f, end, [{at: s0, e: [[-2.6, 0.9, -5.4], [0.3, 0.7, -8.6]], a: [[-1.9, 0, 0], [0.2, 0, 0]], F: [640, 700]}]);
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, R]} build={(S) => {
      globe(S, C, F, R);
      if (k > 0.8) geoSat(S, {p: add3(B, [0.2, 0, 0]), F: aimFr([-1, 0, 0], [0, 0, -1]), s: 0.3 * springOut(clamp((k - 0.8) * 5)), t: f});
    }}>
      <Path3 c={c} pts={[A, tip]} col={DOCU.amber} w={1.8} k={ramp(f, s0 + 4, 8)} />
      {Array.from({length: 23}, (_, i) => mix3(A, B, i / 22)).filter((p) => p[0] <= tip[0]).map((p, i) => (
        <Path3 key={i} c={c} pts={[add3(p, [0, i % 11 ? -0.05 : -0.12, 0]), add3(p, [0, i % 11 ? 0.05 : 0.12, 0])]} col={DOCU.amber} w={1.4} />
      ))}
      <Counter f={f} at={wf(20, '22') - 4} x={76} y={118} to={22000} suf=" MILES" small="35,786 KM" fmt dur={34} />
      <Tag c={c} p={[-0.2, -0.75, 0]} f={f} at={wf(20, 'equator') - 14} text="ABOVE EQUATOR" col={DOCU.cyan} />
    </Stage>
  );
};

/* 12 · nhìn từ cực: vệ tinh và Trái Đất quay cùng nhau */
const CoRotate: Shot['C'] = ({f, end}) => {
  const t = f - at(21);
  const F = globeFr(-120 + 75 * (0.25 * (t / 154) + 0.75 * ez(t / 154)), 14);
  const R = 0.72, C: V3 = O3;
  const c = cutCam(f, end, [{at: at(21), e: [[-1.6, 7.4, -7.6], [1.0, 8.4, -6.2]], a: [[0, -0.3, -0.7], [0, -0.3, -0.7]], F: [490, 510]}]);
  const LON = -98, sat = geoPt(C, F, R * GEO_K, 0, LON), gnd = geoPt(C, F, R, 0, LON);
  const orbit = Array.from({length: 73}, (_, i) => geoPt(C, F, R * GEO_K, 0, i * 5));
  const trail = Array.from({length: 22}, (_, i) => geoPt(C, F, R * GEO_K, 0, LON - 2 - i * 2.4 * clamp(t / 60)));
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, R]} build={(S) => {
      globe(S, C, F, R);
      geoSat(S, {p: sat, F: aimFr(sub3(C, sat), F.u), s: 0.3, t: f});
      beam(S, sat, gnd, {k: 1, col: BEAM, m: CY, n: 8, ph: f * 0.012, size: 0.06});
    }}>
      <Path3 c={c} pts={orbit} col="#4C86B8" w={1.1} k={0.8} />
      <Path3 c={c} pts={trail} col={DOCU.cyan} w={2.2} glow />
      <Point c={c} p={sat} f={f} at={wf(21, 'same') - 6} dx={100} dy={64} text="SAME SPEED" col={DOCU.cyan} />
    </Stage>
  );
};

/* 13 · sao trôi, vệ tinh đứng yên */
const Frozen: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(22), e: [[-1.9, 0.7, -4.2], [-1.4, 0.8, -4.6]], a: [[0.9, 3.2, 3], [0.8, 3.3, 3]], F: [560, 560]}]);
  const rig: Rig = {p: [-0.2, 0, 1], az: 14, el: 40, s: 1.3};
  const sat: V3 = [3.2, 10.2, 13];
  const k = clamp((f - wf(22, 'frozen') + 10) / 16);
  return (
    <RoofStage f={f} c={c} mode="night" spin={(f - at(22)) * 0.0045} build={(S) => {
      rigB(S, rig);
      geoSat(S, {p: sat, F: aimFr(sub3([-0.2, 2, 1], sat)), s: 0.8, t: f});
    }}>
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, y]) => {
        const s = 2.1 + 1.2 * (1 - ez(k)), q = add3(sat, [x * s, y * s * 0.8, 0]);
        return <Path3 key={`${x}${y}`} c={c} pts={[add3(q, [-x * 0.7, 0, 0]), q, add3(q, [0, -y * 0.7, 0])]} col={DOCU.amber} w={1.8} k={k} />;
      })}
      <Point c={c} p={add3(sat, [-2, -1.6, 0])} f={f} at={wf(22, 'frozen')} dx={-130} dy={50} text="FIXED POINT" col={DOCU.amber} />
    </RoofStage>
  );
};

/* 14 · kỹ sư gắn chảo lên nóc nhà trạm xa, ngắm một lần, nối mãi mãi */
const Engineer: Shot['C'] = ({f, end}) => {
  const aim = wf(23, 'once') - 26, lock = wf(23, 'permanent') - 6;
  const drop = 1 - clamp(springOut(clamp((f - wf(23, 'mount') + 6) / 24)), 0, 1.05);
  const k = ez((f - aim) / 34);
  const base: V3 = [0.5, 1.3, 0.35];
  const dir = azEl(lerp(-6, 22, k) + 2.5 * Math.sin(f * 0.11) * (1 - k), lerp(26, 44, k));
  const c = cutCam(f, end, [
    {at: at(23), e: [[-5.4, 2.2, -6.2], [-3.8, 2.0, -5.2]], a: [[0.1, 1.3, 0.6], [0.1, 1.5, 0.5]], F: [620, 640]},
    {at: aim - 14, e: [[1.9, 2.0, -2.8], [1.5, 2.1, -3.2]], a: [[0.15, 2.2, 0.4], [0.15, 2.3, 0.4]], F: [620, 600]},
    {at: lock - 4, e: [[-3.8, 1.3, -5.0], [-4.6, 1.7, -6.6]], a: [[0.3, 2.1, 0.6], [0.3, 2.2, 0.8]], F: [600, 580]},
  ]);
  const w = world('alpine', c, f, {yaw: 30, fd: 60, keyAz: 205, keyEl: 36});
  const B = aimFr(dir);
  // đứng sau chảo, hai tay giữ hai bên vành trên để xoay; cảnh sau khoá xong thì lùi ra, buông tay
  const held = f < lock - 4, back = nrm3([azEl(8, 0)[0], 0, azEl(8, 0)[2]]), FB = facing((Math.atan2(back[0], -back[2]) * 180) / Math.PI);
  const sg = dot3(B.l, FB.l) < 0 ? -1 : 1;
  const rim = (d: V3, a: number): Hold => {
    const C = Math.cos((a * Math.PI) / 180), Q = Math.sin((a * Math.PI) / 180);
    return {p: loc(d, B, [sg * 0.44 * C, 0.44 * Q, 0]), touch: 'grip', a: loc([0, 0, 0], B, [-sg * Q, C, 0]), n: B.f, r: 0.012, curl: 0.9};
  };
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      alpineSet(S, w);
      S.grp(CONC);
      S.bx([-1.25, 0, -0.45], [1.25, 1.2, 1.15], 0.02);
      S.bx([-1.32, 1.18, -0.52], [1.32, 1.3, 1.22], 0.02);
      S.grp(emitMat('#FFD596', 0.8), {cast: false});
      S.bx([-0.95, 0.55, -0.462], [-0.45, 0.9, -0.45], 0.004);
      S.grp(STEEL);
      S.bx([0.35, 0, -0.475], [0.8, 0.92, -0.44], 0.006);
      const d = vsat(S, add3(base, [0, 0.2 * drop, 0]), dir, 0.44, 0.74);
      resB(S, f, {
        p: add3(base, back, held ? -0.42 : -0.75), deg: (Math.atan2(back[0], -back[2]) * 180) / Math.PI, H: 1.35, lean: held ? 9 : 0,
        gaze: held ? mix3(rim(d, 40).p, add3(d, mul3(dir, 6)), ramp(f, aim + 20, 30)) : add3(d, mul3(dir, 6)),
        ...(held ? {holdL: rim(d, 38), holdR: rim(d, 142)} : {}),
      });
      if (f > lock) beam(S, add3(d, mul3(dir, 9)), d, {k: ez((f - lock) / 24), col: BEAM, m: CY, n: 12, ph: f * 0.012, size: 0.08, r: 0.012});
    }}>
      <Glow c={c} p={add3(base, [0, 0.74, 0])} r={0.7} col={DOCU.cyan} k={0.7 * ramp(f, lock, 20)} />
      <Point c={c} p={add3(base, [0.05, 0.86, 0])} f={f} at={wf(23, 'once')} out={lock - 12} dx={120} dy={70} text="AIM ONCE" col={DOCU.amber} />
      <Tag c={c} p={[0, 0.02, -1.0]} f={f} at={lock + 10} text="ALWAYS CONNECTED" col={DOCU.cyan} />
    </Stage>
  );
};

/* 15 · cái giá: nhìn từ vệ tinh, chùm sóng loe rộng */
const TradeOff: Shot['C'] = ({f, end}) => {
  const k = ez((f - at(24) - 20) / 120);
  const up = ez((f - at(24) - 6) / 50), LON = -92;
  const C: V3 = [3.3, -2.7, 3.2], R = 3, F = rollFr(globeFr(-34 + (f - at(24)) * 0.01, 0), -38), p = geoPt(C, F, R * 2.45, 0, LON);
  const o: Sat = {p, F: aimFr(sub3(C, p), [0, 0.35, -1]), s: 0.66, t: f, open: 0.7, flow: 1, aim: C};
  const gnd = geoPt(C, F, R, 40, -80), ring = footRing(C, sub3(p, C), R, 0.08 + 0.55 * k), tx = satDish(o, 'tx'), rx = satDish(o, 'rx');
  const c = cutCam(f, end, [{at: at(24), e: [[0.9, 0.7, -8.6], [0.2, 0.3, -8.2]], a: [[0.35, -0.2, 0], [0.35, -0.2, 0]], F: [640, 640]}]);
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, R]} build={(S) => {
      globe(S, C, F, R, {lon: LON, k: 0.1 + 0.6 * k});
      geoSat(S, o);
      linkPair(S, o, C, R, gnd, f, up, 1.5, 0.08 + 0.5 * k);
    }}>
      <Cone c={c} from={tx} ring={ring} k={0.6 * ramp(f, at(24) + 24, 30)} col={DOCU.sky} />
      <Tag c={c} p={mix3(gnd, rx, 0.45)} f={f} at={at(24) + 12} text="UPLINK" col={DOCU.amber} dy={-34} />
      <Tag c={c} p={mix3(tx, ring[20], 0.6)} f={f} at={at(24) + 34} text="DOWNLINK" col={DOCU.sky} dy={44} />
      <Point c={c} p={add3(tx, [0, 0, 0])} f={f} at={wf(24, 'hides') - 4} dx={-60} dy={96} text="HIDDEN TRADE-OFF" col={DOCU.amber} />
      <QMark f={f} at={wf(24, 'nobody')} x={840} y={150} size={112} />
    </Stage>
  );
};

/* 16 · không phải tia laser rọi đúng một mái nhà */
const Laser: Shot['C'] = ({f, end}) => {
  const las = wf(25, 'tight') - 6, on = ramp(f, las + 2, 10) * (1 - ramp(f, end - 22, 10));
  const c = cutCam(f, end, [
    {at: at(25), e: [[-5.2, 5.4, -10.5], [-3.6, 4.7, -9.2]], a: [[2.4, 2.1, 12], [2.6, 2.2, 12]], F: [560, 580]},
    {at: las, e: [[-1.6, 1.9, -3.6], [-0.9, 2.2, -4.2]], a: [[2.6, 1.0, 1.9], [2.6, 1.1, 1.9]], F: [600, 600]},
  ]);
  const w = world('suburb', c, f, {yaw: 28, fd: 80, keyAz: -118, keyEl: 24, cover: 0.5});
  const wash = f < las ? easeOutExpo(clamp((f - at(25) - 4) / 34)) : ramp(f, end - 24, 20) * 0.8;
  const top: V3 = [2.5, 40, 22], ring = Array.from({length: 48}, (_, i): V3 => [2.5 + 17 * Math.cos((i / 48) * Math.PI * 2), 0, 19 + 17 * Math.sin((i / 48) * Math.PI * 2)]);
  const hit: V3 = [3.1, 0.55, 1.9];
  return (
    <Stage f={f} c={c} w={w} build={(S) => town(S, w, c, {t: f, wash})}>
      <TownLamps c={c} w={w} />
      <Cone c={c} from={top} ring={ring} k={0.62 * wash} />
      <Path3 c={c} pts={[add3(hit, [0.6, 9, 1.2]), hit]} col={DOCU.red} w={2.6} k={on} glow />
      <Glow c={c} p={hit} r={0.5} col={DOCU.red} k={0.8 * on} />
      <Tag c={c} p={[3.1, 0.75, 1.9]} f={f} at={wf(25, 'laser') - 6} text="NOT A LASER" col={DOCU.red} />
    </Stage>
  );
};

/* 17 · sóng tràn khắp lục địa */
const Flood: Shot['C'] = ({f, end}) => {
  const k = easeOutExpo(clamp((f - at(26) - 8) / 70));
  const C: V3 = [0.3, -0.2, 0], F = globeFr(-94, 22), sat = geoPt(C, F, 5.2, 0, -97);
  const c = cutCam(f, end, [{at: at(26), e: [[2.4, 3.6, -5.2], [1.6, 2.9, -6.2]], a: [[0.2, 0.1, -0.6], [0.1, 0, -0.6]], F: [620, 620]}]);
  const ripple = [0, 1, 2, 3].map((i) => ((f * 0.011 + i / 4) % 1) * k);
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, 2]} build={(S) => {
      globe(S, C, F, 2, {lon: -97, k});
      S.grp(CY, {cast: false, ao: 0});
      for (const r of ripple) if (r > 0.05) {
        const ring = footRing(C, sub3(sat, C), 2.02, r, 40);
        S.chain([...ring, ring[0]], [0.009]);
      }
    }}>
      <Glow c={c} p={geoPt(C, F, 2, 10, -97)} r={1.7} col={DOCU.cyan} k={0.35 * k} />
      <Tag c={c} p={geoPt(C, F, 2.1, 40, -100)} f={f} at={wf(26, 'continent') - 10} text="ENTIRE CONTINENT" col={DOCU.cyan} />
    </Stage>
  );
};

/* 18 · nón phủ một phần ba hành tinh */
export const OneThird: Shot['C'] = ({f, end}) => {
  const k = easeOutExpo(clamp((f - at(27) - 6) / 70));
  const C: V3 = [1.3, -0.5, 0], R = 1.75, F = globeFr(-78 + (f - at(27)) * 0.03, 12);
  const LON = -100, sat = geoPt(C, F, R * 2.5, 0, LON), o: Sat = {p: sat, F: aimFr(sub3(C, sat)), s: 0.46, t: f, open: 0.6, flow: 1, aim: C};
  const c = cutCam(f, end, [{at: at(27), e: [[-6.6, 2.4, -6.6], [-5.6, 3.0, -7.4]], a: [[-0.3, -0.25, -1], [-0.2, -0.3, -1]], F: [780, 820]}]);
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, R]} build={(S) => {
      globe(S, C, F, R, {lon: LON, k});
      geoSat(S, o);
      linkPair(S, o, C, R, geoPt(C, F, R, 38, LON + 24), f, k, 1.2);
    }}>
      <Cone c={c} from={satDish(o, 'tx')} ring={footRing(C, sub3(sat, C), R, k)} k={0.8 * k} />
      <BigStat f={f} at={wf(27, 'nearly') - 4} x={76} y={96} big="~1/3" small="OF EARTH" />
      <Arrow f={f} at={wf(27, 'third')} a={[250, 112]} b={pj(c, geoPt(C, F, R, 22, LON + 6))} bend={-0.25} col={DOCU.amber} />
    </Stage>
  );
};

/* 19 · một luồng cho tháp, một luồng cho máy bay, cả hai rơi khắp nơi */
const RainTower: Shot['C'] = ({f, end}) => {
  const k = ramp(f, at(28) + 30, 80);
  const c = cutCam(f, end, [{at: at(28), e: [[-4.2, 3.4, -5.6], [-3.0, 1.6, -5.4]], a: [[0, 1.7, 0.4], [0, 1.5, 0.4]], F: [600, 600]}]);
  const w = world('desert', c, f, {yaw: 20, fd: 80, keyAz: 208, keyEl: 34});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      desertSet(S, w);
      cellTower(S, [0.2, 0, 0.5], 1, f);
      const d = vsat(S, [-1.35, 0, -0.1], azEl(24, 42), 0.36, 0.75);
      beam(S, add3(d, mul3(azEl(24, 42), 9)), d, {k: ez((f - at(28)) / 30), col: BEAM, m: CY, n: 12, ph: f * 0.012, size: 0.075});
      if (k > 0) rain(S, [-3.2, 0, -1.2], [3.2, 5.6, 2.6], Math.round(24 * k), f * 0.011, CY, [-0.2, -1, -0.3], 0.26, 0.011);
    }}>
      <Glow c={c} p={[-1.35, 0.75, -0.1]} r={0.5} col={DOCU.cyan} k={0.6} />
      <Point c={c} p={[-1.35, 0.8, -0.1]} f={f} at={wf(28, 'cell') - 6} dx={-60} dy={-90} text="MEANT FOR ONE" col={DOCU.cyan} />
    </Stage>
  );
};
const RainJet: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: 7000, e: [[4.4, 2.3, -4.6], [3.7, 1.5, -5.0]], a: [[0, 0.5, 0], [0, 0.3, 0]], F: [580, 600]}]);
  const {p, F, dome} = cruise(f);
  const w = world('highAlt', c, f, {yaw: 14, keyAz: 120, keyEl: 40});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      cruiseSky(S, w, p, F);
      jet(S, p, F, 1);
      beam(S, [-7, 21, 17], dome, {k: 1, col: BEAM, m: CY, n: 20, ph: f * 0.014, size: 0.08});
      rain(S, [-5, -3, -1.5], [5, 5, 4], Math.round(34 * ramp(f, 7006, 60)), f * 0.011, CY, [0.2, -1, -0.25], 0.3, 0.012);
    }}>
      <Tag c={c} p={[0, -0.7, 0]} f={f} at={wf(28, 'raining') - 4} text="FALLS EVERYWHERE" col={DOCU.cyan} />
    </Stage>
  );
};

/* 20 · sân sau, bãi xe, chiếc chảo rẻ tiền */
export const Backyard: Shot['C'] = ({f, end}) => {
  const lot = wf(28, 'parking') - 8, cheap = wf(28, 'cheap') - 8;
  const c = cutCam(f, end, [
    {at: end - 188, e: [[-3.9, 2.0, -3.9], [-2.7, 1.45, -3.4]], a: [[-0.7, 0.45, 0.6], [-0.7, 0.45, 0.6]], F: [620, 640]},
    {at: lot, e: [[5.2, 1.7, -4.6], [4.5, 1.4, -4.3]], a: [[2.2, 0.25, 0.4], [2.0, 0.3, 0.4]], F: [620, 620]},
    {at: cheap, e: [[-1.15, 0.5, -2.1], [-1.0, 0.85, -3.1]], a: [[-0.2, 0.46, 0], [-0.05, 0.62, 0.3]], F: [640, 600]},
  ]);
  const w = world('suburb', c, f, {yaw: f >= lot && f < cheap ? -30 : 62, fd: 46, sunK: 0.5, amb: [0.3, 0.33, 0.44], key: [0.86, 0.72, 0.62], keyAz: 208, keyEl: 34, cover: 0.55});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      suburbSet(S, w, {lot: [1.32, 7.32, -9, 2.55], road: 3.6});
      cottage(S, w, [-2.5, 0, 2.5], 1.62, 0, 3, -1);
      cottage(S, w, [-0.2, 0, 2.55], 1.5, 2, 9, -1);
      tree(S, w, [-3.9, 0, 0.5], 0.27, 5);
      tree(S, w, [1.02, 0, 1.0], 0.17, 9);
      tree(S, w, [-1.32, 0, 1.9], 0.15, 14);
      parked(S, [[0, 0.1, '#C24A47', 0], [1, 0.1, '#D7DFEA', 180], [2, 0.1, '#2E8B9E', 0], [3, 0.1, '#2F3642', 180], [5, 0.1, '#8A93A3', 0], [6, 0.1, '#D0A24C', 180], [7, 0.1, '#D7DFEA', 0], [1, -2.9, '#5A6A86', 0], [2, -2.9, '#8A93A3', 0], [4, -2.9, '#D7DFEA', 180], [6, -2.9, '#C24A47', 0]]);
      S.grp(plainMat('#A98A66', 0.1));
      // hàng rào gỗ thấp ngăn hai sân sau
      for (let i = 0; i < 17; i++) S.bx([-1.36, 0, 1.55 - i * 0.13], [-1.345, 0.2, 1.66 - i * 0.13], 0.003);
      S.bx([-1.342, 0.055, -0.55], [-1.33, 0.075, 1.66], 0.003); S.bx([-1.342, 0.14, -0.55], [-1.33, 0.16, 1.66], 0.003);
      S.grp(plainMat('#9FA7B2', 0.1, 10, {n: 0.1, fr: 9}));
      S.bx([-0.75, 0, 0.75], [0.3, 0.022, 1.4], 0.004); S.bx([-3.1, 0, 0.75], [-2.0, 0.022, 1.3], 0.004);
      const d = vsat(S, [-0.35, 0, -0.45], azEl(22, 44), 0.2, 0.38);
      S.grp(CY, {cast: false, ao: 0});
      const k = ramp(f, cheap + 6, 20);
      if (k > 0) S.tor(add3(d, mul3(azEl(22, 44), 0.06)), 0.23 + 0.2 * ((f * 0.02) % 1), 0.005, {l: aimFr(azEl(22, 44)).l, u: azEl(22, 44), f: aimFr(azEl(22, 44)).u});
      rain(S, [-3.6, 0, -1.3], [3.6, 5.2, 2.6], 28, f * 0.011, CY, [-0.15, -1, -0.3], 0.24, 0.011);
    }}>
      <Glow c={c} p={[-0.35, 0.4, -0.45]} r={0.36} col={DOCU.cyan} k={0.25 + 0.4 * ramp(f, cheap, 20)} />
      <Tag c={c} p={[-1.4, 0.02, -1.2]} f={f} at={end - 176} out={lot - 10} text="BACKYARDS" col={DOCU.cyan} />
      <Tag c={c} p={[2.4, 0.02, -1.2]} f={f} at={lot + 6} out={cheap - 10} text="PARKING LOTS" col={DOCU.cyan} />
      <Tag c={c} p={[-0.2, 0.02, -0.8]} f={f} at={cheap + 6} text="ANY CHEAP DISH" col={DOCU.amber} />
    </Stage>
  );
};

const SHOTS: Shot[] = [
  {at: P1.from, C: Title},
  {at: at(14), fade: 10, C: Fiber},
  {at: at(15), C: Dense},
  {at: at(16), tr: {k: 'drop', no: 'EVIDENCE 01', value: 'FIBER', title: 'BURIED CABLE', pre: 26}, C: Conduit},
  {at: at(17), C: CityEdge},
  {at: at(18), C: Desert},
  {at: 4745, tr: {k: 'node', a: 'DESERT TOWER', b: 'OFFSHORE RIG', pre: 14, len: 36}, C: Offshore},
  {at: 4858, tr: {k: 'node', a: 'OFFSHORE RIG', b: 'MOUNTAIN BANK', pre: 14, len: 36}, C: Alpine},
  {at: wf(18, 'passenger') - 6, C: SevenMiles},
  {at: at(20), fade: 12, C: FlyBy},
  {at: wf(20, '22') - 26, fade: 8, C: TrueScale},
  {at: at(21), C: CoRotate},
  {at: at(22), fade: 10, C: Frozen},
  {at: at(23), C: Engineer},
  {at: at(24), hold: {at: 6092, len: 17, text: 'THE CATCH'}, C: TradeOff},
  {at: at(25), C: Laser},
  {at: at(26), fade: 8, C: Flood},
  {at: at(27), fade: 10, C: OneThird},
  {at: at(28), C: RainTower},
  {at: 7000, C: RainJet},
  {at: wf(28, 'onto') - 6, C: Backyard},
];
export const Act1Umbrella: React.FC<{f: number}> = ({f}) => <Timeline f={f} end={P1.to} shots={SHOTS} />;
