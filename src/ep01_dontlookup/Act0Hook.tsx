/** HOOK 0–3753: sân thượng $800 → 39 vệ tinh → vỏ vệ tinh tách lớp → dữ liệu trần đối lập với TV trả phí khoá chặt */
import React from 'react';
import {plain, seaG, world} from './Ep01World';
import {blocks, cityG, desertSet, fieldSet, lamps} from './Ep01Land';
import {RoofStage, clampSet, rigB, rigger, RIGGER_S, tabletter, wrench, wrenchAt} from './Ep01Roof';
import {clothMat, gripDiag, povHand, sleeve} from '../core/CoreBody';
import {DOCU, Glow, Motes} from '../core/CoreKit';
import {add3, clamp, cross3, depthOf, f1, pj, ez, lerp, mix3, mul3, nrm3, ramp, rnd, sub3, type Fr, type V3} from '../core/CoreEng';
import {easeInBack, easeOutExpo, hitStop, springOut} from '../rules/motionTokens';
import {
  AM, BigStat, SunFlare, place, Cone, CY, Stage, STEEL, Tag, aimFr, at, atm, beam, cellTower, cruise, cruiseSky, cutCam, footRing, geoPt, globe,
  globeFr, jet, pipeline, pylon, rain, reflector, resA, resB, rigPts, roofRig, tvSet, PText, plate, wf, yawFr, PARTS, Path3, type Rig,
} from './Ep01Assets';
import {Timeline, type Shot} from './Ep01Forensic';
import {RO, SHIP_DOME, SHIP_FOAM, STORE, car, retail, storeSign, lotGround, warship} from './Ep01Fleet';
import {town} from './Ep01Town';
import {mountainBank, BankSign} from './Ep01Bank';
import {SAT_FR, geoSat, linkPair, satDish, satPath, satSpot, type Sat} from './Ep01Sat';
import {Arrow, Chip, Counter, GGREEN, GRED, Halo, HudLock, Leader, Pin, Point, QMark, Versus, hidden} from './Ep01Guide';

export const HOOK_END = PARTS[1].from;
const RIG: Rig = {p: [0.2, 0, 1], az: 150, el: 38, s: 1.35};

/* 1a · cận cảnh cờ lê siết bu-lông rồi góc thấp chảo ngẩng lên trời */
const T0 = 6;
const Opening: Shot['C'] = ({f, end}) => {
  const cut = 84;
  const k = ez((f - cut - 6) / 46);
  const rig: Rig = {...RIG, az: lerp(158, 34, k), el: lerp(14, 54, k)};
  const W = wrenchAt(RIG, f, T0);
  const [bx, by, bz] = W.b;
  const c = cutCam(f, end, [
    {at: 0, e: [[bx - 0.42, by + 0.1, bz - 0.74], [bx - 0.27, by + 0.03, bz - 0.6]], a: [[bx + 0.02, by - 0.06, bz], [bx, by - 0.055, bz]], F: [760, 800]},
    {at: cut, e: [[-1.75, 0.62, -1.7], [-1.35, 0.55, -1.95]], a: [[0.25, 1.75, 1], [0.35, 2.25, 1.2]], F: [600, 570]},
  ], 0.1 + 0.05 * W.q.load);
  return (
    <RoofStage f={f} c={c} build={(S) => {
      if (f >= cut) { rigB(S, rig, 0, -W.q.bolt); return; }
      roofRig(S, rig);
      clampSet(S, rig, 0, -W.q.bolt);
      wrench(S, W.c, [0, 0, 1], W.d);
      // bàn tay phải ôm cán, lưng bàn tay quay về máy
      const g = W.grip(0.185), d = nrm3([0.96, 0.2 - 0.3 * W.d[0], 0.06]);
      const h = gripDiag(g, mul3(W.d, -1), d, [0, 0.05, -1], 1, 0.0095, {s: 1, thumbA: 0.05});
      const el = add3(h.w, [-0.25, -0.12, -0.05]);
      povHand(S, {...h, el});
      sleeve(S, h.w, el, {mat: clothMat('#D9A05A', {rib: 1, seed: 4}), from: 0.22, r: 0.047});
    }}>
      <Glow c={c} p={rigPts(rig).lnb} r={0.7} col={DOCU.cyan} k={0.6 * k} />
      <Counter f={f} at={26} out={142} x={76} y={430} to={800} pre="$" small="ROOFTOP RIG" />
    </RoofStage>
  );
};
/* 1b · vút lên quỹ đạo: Trái Đất choán bên trái, vệ tinh nằm chéo dưới nắng gắt (bố cục theo ảnh chụp thật) */
const EARTH1: V3 = [-19.5, -7.5, 21], EARTH1_R = 17.5;
const SAT1: Fr = aimFr(nrm3([-0.86, -0.42, 0.05]), [0.12, 0.3, -1]);
const OrbitPush: Shot['C'] = ({f, end}) => {
  const u = easeOutExpo(clamp((f - 150) / 40));
  const c = cutCam(f, end, [{at: 150, e: [[1.6, lerp(-6.2, -0.5, u), -8.2], [0.9, 0.5, -6.1]], a: [[-0.5, lerp(-1.6, 0.05, u), 0], [-0.55, 0.05, 0]], F: [600, 690]}]);
  const o = {p: [0.35, 0.15, 0] as V3, F: SAT1, s: 1, open: 0, t: f, flow: 0};
  const q = place(o.p, SAT1);
  const sun = add3(EARTH1, nrm3([0.52, 0.86, -0.1]), EARTH1_R * 1.004);
  return (
    <Stage f={f} c={c} kind="space" fd={130} atmo={[EARTH1, EARTH1_R]} build={(S) => {
      globe(S, EARTH1, globeFr(-92, 24), EARTH1_R);
      geoSat(S, o);
    }}>
      <SunFlare c={c} p={sun} k={u} />
      {[-1, 0, 1].map((i) => <Path3 key={i} c={c} pts={[q(i * 0.2, 0, 1.15), mix3(q(i * 0.2, 0, 1.15), q(i * 2.4, -1.5, 11), ez((f - 160 - i * 2) / 18))]} col={DOCU.cyan} w={1.6} k={0.85} glow />)}
    </Stage>
  );
};
/* 1c · toàn cảnh sân thượng */
const Rooftop: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: 214, e: [[-3.3, 2.0, -3.1], [-2.5, 1.75, -2.5]], a: [[0.6, 1.0, 1.4], [0.5, 1.05, 1.3]], F: [600, 640]}]);
  const rig: Rig = {p: RIG.p, az: 146, el: 24, s: RIGGER_S, tri: true};
  return (
    <RoofStage f={f} c={c} build={(S) => {
      roofRig(S, rig);
      rigger(S, f, rig, {t0: 214});
      tabletter(S, f, {p: [1.5, 0, 1.35], deg: -48});
    }}>
      <Tag c={c} p={[0.35, 2.05, 1]} f={f} at={222} out={end - 10} text="OFF-THE-SHELF RIG (~$800)" col={DOCU.amber} />
    </RoofStage>
  );
};

/* 2 · bốn linh kiện tách trục rồi ráp lại */
const Parts: Shot['C'] = ({f, end}) => {
  const [td, tm, to, tr] = [wf(1, 'satellite'), wf(1, 'basic'), wf(1, 'small'), wf(1, 'retail')];
  const pop = (a: number) => clamp(springOut(clamp((f - a + 8) / 22)), 0, 1.08);
  const join = wf(2, 'bolted');
  const kj = f < join ? 0 : easeInBack(clamp((f - join) / 26));
  const ex = 1 - clamp(kj, -0.12, 1);
  const rig: Rig = {p: [0, 0, 1], az: 155 + 20 * Math.sin((f - 304) * 0.012), el: 34, s: 1.35, ex: [ex, ex, ex], show: [pop(tm), pop(to), pop(td), pop(tr)]};
  const hit = f >= join + 26 ? hitStop(f, join + 26, 4) : 0;
  const c = cutCam(f, end, [
    {at: 304, e: [[-2.1, 2.9, -2.6], [-1.6, 2.5, -3.4]], a: [[0.1, 2.75, 1], [0.15, 1.9, 1]], F: [640, 640]},
    {at: tm - 8, e: [[2.9, 1.9, -4.0], [1.7, 1.9, -4.7]], a: [[0.1, 1.75, 1], [0.35, 1.75, 1]], F: [600, 590]},
    {at: 562, e: [[-3.4, 2.0, -3.4], [-2.6, 1.7, -3.0]], a: [[0.1, 1.6, 1], [0.1, 1.4, 1]], F: [660, 700]},
  ], 0.1 + (hit ? 0.05 : 0));
  return (
    <RoofStage f={f} c={c} build={(S) => { roofRig(S, rig); if (f >= join + 22) clampSet(S, rig); }}>
      <Point c={c} p={rigPts(rig).dish} f={f} at={td} out={tm - 12} dx={-150} dy={70} text="DISH" col={DOCU.cyan} />
      <Point c={c} p={add3(rigPts(rig).mast, [0, -0.5, 0])} f={f} at={tm} out={to - 4} dx={-120} dy={50} text="MOUNT" col={DOCU.cyan} />
      <Point c={c} p={rigPts(rig).motor} f={f} at={to - 2} out={tr - 8} dx={-130} dy={-30} text="MOTOR" col={DOCU.cyan} />
      <Point c={c} p={rigPts(rig).card} f={f} at={tr} out={558} dx={90} dy={70} text="RECEIVER CARD" col={DOCU.cyan} />
      <Tag c={c} p={[0.1, 3.1, 1]} f={f} at={join + 28} out={end - 8} text="OFF-THE-SHELF RIG (~$800)" col={DOCU.amber} />
    </RoofStage>
  );
};

/* 3 · hai người lắp chảo, chảo ngước lên, máy quay vút theo */
const Aim: Shot['C'] = ({f, end}) => {
  const slew = wf(2, 'aimed');
  const k = ez((f - slew + 8) / 46);
  const up = ez((f - slew - 34) / 62);
  const rig: Rig = {p: [0, 0, 1], az: lerp(152, 28, k), el: lerp(22, 52, k), s: RIGGER_S, tri: true};
  const d = rigPts(rig).dish;
  const c = cutCam(f, end, [
    {at: 645, e: [[-2.0, 1.75, -0.95], [-1.45, 1.6, -0.4]], a: [[0.1, 1.05, 1.15], [0.0, 1.1, 1.15]], F: [560, 580]},
    {at: slew - 12, e: [[-1.2, 0.8, -2.5], [-0.5, lerp(0.9, 6.5, up), lerp(-2.4, -1.5, up)]], a: [[0, 1.35, 1], [1.6, lerp(3.2, 26, up), 16]], F: [560, lerp(600, 760, up)]},
  ]);
  return (
    <RoofStage f={f} c={c} build={(S) => {
      roofRig(S, rig);
      // siết xong thì lùi ra, mắt dõi theo chảo đang quay
      if (f < slew - 12) rigger(S, f, rig, {t0: 650});
      else { clampSet(S, rig); resB(S, f, {p: [-1.3, 0, 1.35], deg: 108, gaze: mix3(d, [2, 6, 9], up)}); }
      tabletter(S, f, {p: [1.5, 0, 1.2], deg: -60, gaze: k > 0 ? mix3([1.2, 1.1, 1.0], d, k) : undefined});
    }}>
      <Tag c={c} p={[0.45, 2.0, 1.3]} f={f} at={wf(2, 'san')} out={slew - 22} text="SAN DIEGO" col={DOCU.amber} />
      <Glow c={c} p={[3, 34, 30]} r={14} col={DOCU.cyan} k={0.4 * up} />
    </RoofStage>
  );
};

/* 4 · đủ trọn vành địa tĩnh quanh địa cầu (rút gọn bán kính cho vừa khung), ghim San Diego, nón tầm nhìn, 39 vệ tinh */
const G0 = globeFr(-112, 12);
const O3: V3 = [0, 0, 0];
const ARC_R = 1.62, ARC_K = 2.42;
const LONS = Array.from({length: 39}, (_, i) => -180 + i * 3.32 + (rnd(i * 3.7) - 0.5) * 1.1);
const RING = Array.from({length: 180}, (_, i) => geoPt(O3, G0, ARC_R * ARC_K, 0, -297 + i * 2));
export const ARC_T = {at: 836, pin: 848, cone: 862, sats: 866, arrow: 886, q: 898};
const Arc39: Shot['C'] = ({f, end}) => {
  const T = ARC_T;
  const c = cutCam(f, end, [{at: T.at, e: [[-3.2, 2.9, -8.3], [-1.3, 3.5, -8.9]], a: [[0, -0.42, 0], [0, -0.5, 0]], F: [800, 830]}]);
  const pts = LONS.map((l) => geoPt(O3, G0, ARC_R * ARC_K, 0, l));
  const sd = geoPt(O3, G0, ARC_R * 1.004, 32.7, -117.2);
  const kc = easeOutExpo(clamp((f - T.cone) / 26));
  const fan = Array.from({length: 33}, (_, i) => geoPt(O3, G0, ARC_R * ARC_K, 0, -117.2 + (i / 16 - 1) * 67 * kc)).map((p) => pj(c, p));
  const S0 = pj(c, sd);
  const poly = `M${f1(S0[0])} ${f1(S0[1])}L${fan.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z`;
  const kr = easeOutExpo(clamp((f - T.at) / 24));
  return (
    <Stage f={f} c={c} kind="space" atmo={[O3, ARC_R]} fd={90} build={(S) => {
      globe(S, O3, G0, ARC_R);
      pts.forEach((p, i) => {
        const k = clamp(springOut(clamp((f - T.sats - Math.abs(i - 19) * 0.7) / 14)), 0, 1.15);
        if (k > 0.05) geoSat(S, {p, F: aimFr(mul3(p, -1), geoPt(O3, G0, 1, 0, LONS[i] + 90)), s: 0.1 * k, t: f, lite: true});
      });
    }}>
      {kc > 0.01 && (
        <g>
          <linearGradient id="fan39" gradientUnits="userSpaceOnUse" x1={f1(S0[0])} y1={f1(S0[1])} x2={f1(fan[16][0])} y2={f1(fan[16][1])}>
            <stop offset="0" stopColor="#7DF3FF" stopOpacity={0.62} />
            <stop offset="1" stopColor={DOCU.cyan} stopOpacity={0.16} />
          </linearGradient>
          <path d={poly} fill="url(#fan39)" stroke="#7DF3FF" strokeOpacity={0.75} strokeWidth={1.8} strokeLinejoin="round" />
          <path d={`M${fan.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}`} fill="none" stroke="#7DF3FF" strokeWidth={12} strokeOpacity={0.3} strokeLinecap="round" />
        </g>
      )}
      <Halo c={c} pts={RING} C={O3} R={ARC_R} col={DOCU.cyan} w={2.8} k={kr} />
      <Pin c={c} p={sd} f={f} at={T.pin} text="SAN DIEGO" />
      <Counter f={f} at={T.sats} x={74} y={104} to={39} dur={24} small="GEO SATELLITES" col={DOCU.cyan} />
      <Arrow f={f} at={T.arrow} a={[806, 268]} b={pj(c, pts[31]) as [number, number]} bend={-0.3} gap={34} w={6} />
      <QMark f={f} at={T.q} x={826} y={250} size={118} />
    </Stage>
  );
};

/* 5 · chờ đợi bên chảo khi trời tối */
const Waiting: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: 960, e: [[-2.7, 1.6, -2.7], [-2.0, 1.5, -2.2]], a: [[0.45, 1.2, 0.8], [0.42, 1.2, 0.7]], F: [640, 690]}]);
  const nod = ramp(f, 1008, 14) - ramp(f, 1040, 18);
  return (
    <RoofStage f={f} c={c} mode="night" build={(S) => {
      rigB(S, {p: [1.55, 0, 1.5], az: 30, el: 48, s: 0.95});
      tabletter(S, f, {p: [-0.35, 0, 0.5], deg: 30});
      // người thứ hai ngước nhìn trời rồi cúi xem số đo trên máy tính bảng
      resB(S, f, {p: [0.62, 0, 0.35], deg: -52, gaze: mix3([-2.2, 5.2, -3.4], [-0.15, 1.12, 0.2], nod)});
    }}>
      <Motes c={c} f={f} box={[[-3, 0, -1], [3, 3, 3]]} n={10} k={0.3} />
    </RoofStage>
  );
};

/* 6 · bầu trời mà ai cũng tưởng đã khoá: vòng quỹ đạo ánh sáng mảnh + khiên khoá HUD phẳng, rồi bật tung */
const HALO = [[0.32, 2.0], [-0.62, 2.25], [1.12, 2.5]].map(([tilt, R], r) => {
  const u = nrm3([Math.sin(tilt) * 0.9, Math.cos(tilt), [-0.42, -0.5, 0.55][r]] as V3), l = nrm3(cross3([0, 0, 1], u)), g = cross3(l, u);
  return {r, R, p: (a: number): V3 => add3(mul3(l, Math.cos(a) * R), g, Math.sin(a) * R)};
});
export const WRAP_T = {ring: wf(4, 'wrapped') - 14, lock: wf(4, 'heavy') - 4, tag: wf(4, 'encryption'), near: wf(4, 'guarded') - 8, q: wf(4, 'lifetimes'), snap: wf(4, 'break') + 6};
/** 12 ổ khoá nhỏ: [vòng, góc] */
const LOCKS = Array.from({length: 12}, (_, i) => [i % 3, (Math.floor(i / 3) / 4) * Math.PI * 2 + (i % 3) * 0.7] as [number, number]);
const Wrapped: Shot['C'] = ({f, end}) => {
  const T = WRAP_T;
  const c = cutCam(f, end, [
    {at: 1077, e: [[-2.4, 1.6, -8.4], [0.6, 1.2, -7.6]], a: [[0, 0, 0], [0, 0, 0]], F: [640, 660]},
    {at: T.near, e: [[2.6, 1.3, -6.0], [1.6, 0.6, -6.6]], a: [[0, 0, 0], [0, 0, 0]], F: [660, 680]},
  ]);
  const F = globeFr(-95 + (f - 1077) * 0.05, 18), op = clamp((f - T.snap) / 10);
  const near = f >= T.near;
  return (
    <Stage f={f} c={c} kind="space" atmo={[O3, 1.62]} build={(S) => globe(S, O3, F, 1.62)}>
      {HALO.map((h) => (
        <Halo key={h.r} c={c} pts={Array.from({length: 120}, (_, i) => h.p((i / 120) * Math.PI * 2))} C={O3} R={1.62} col={op > 0 ? GRED : DOCU.cyan} w={1.9} k={easeOutExpo(clamp((f - T.ring - h.r * 7) / 26))} />
      ))}
      {HALO.map((h) => [0, 1, 2].map((j) => {
        const a = f * 0.03 * (h.r % 2 ? -1 : 1) + j * 2.1 + h.r, p = h.p(a);
        if (f < T.ring + 26 || hidden(c, p, O3, 1.62)) return null;
        const q = pj(c, p);
        return <circle key={`${h.r}${j}`} cx={f1(q[0])} cy={f1(q[1])} r={3.6} fill="#FFFFFF" />;
      }))}
      {LOCKS.map(([r, a], i) => {
        const p = HALO[r].p(a + f * 0.004 * (r % 2 ? -1 : 1)), q = pj(c, p), hid = hidden(c, p, O3, 1.62), far = depthOf(c, p) > depthOf(c, O3);
        return hid ? null : <g key={i} opacity={far ? 0.55 : 1}><HudLock f={f} at={T.lock + i * 2} openAt={T.snap + 2 + (i % 6) * 2} x={q[0]} y={q[1]} s={far ? 0.36 : 0.5} shield={false} /></g>;
      })}
      <HudLock f={f} at={near ? T.near + 4 : T.tag - 10} openAt={T.snap} x={480} y={262} s={near ? 1.95 : 1.5} slam />
      <Chip f={f} at={T.tag + 4} out={T.near - 4} x={480} y={404} text="ASSUMED ENCRYPTED" col={DOCU.cyan} size={20} />
      <QMark f={f} at={T.q} x={730} y={214} size={124} />
    </Stage>
  );
};

/* 7 · không phá một mật khẩu nào: bộ đếm đứng ở 0, dữ liệu vẫn rơi tự do qua ổ khoá mở */
export const NOPW_T = {drop: wf(5, 'never'), count: wf(5, 'crack') - 4, tag: wf(5, 'password') - 4};
const NoPassword: Shot['C'] = ({f, end}) => {
  const T = NOPW_T;
  const c = cutCam(f, end, [{at: 1406, e: [[-1.2, 1.3, -5.0], [0.2, 1.1, -4.5]], a: [[1.15, 0.3, 0], [1.05, 0.3, 0]], F: [640, 660]}]);
  const kk = ez((f - T.drop + 6) / 20), d: V3 = [1.5, -0.1, 0];
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      roofRig(S, {p: [1.5, -2.0, 0], az: 158, el: 44, s: 1.7});
      if (kk > 0) rain(S, [-0.6, 0, -1.6], [2.6, 3.6, 1.4], Math.round(26 * kk), f * 0.022, CY, [0.12, -1, 0.1], 0.4, 0.012);
    }}>
      <Glow c={c} p={d} r={1.6} col={DOCU.cyan} k={0.5 * kk} />
      <HudLock f={f} at={1406} openAt={1407} x={250} y={196} s={1.7} />
      <Counter f={f} at={T.count} x={250} y={392} to={0} from={39} dur={16} small="PASSWORDS CRACKED" size={104} anchor="middle" col={DOCU.cyan} />
    </Stage>
  );
};

/* 8 · nửa luồng dữ liệu, một phần ba hành tinh */
const Third: Shot['C'] = ({f, end}) => {
  const k = easeOutExpo(clamp((f - 1530) / 60));
  const F = globeFr(-86, 10);
  const R = 1.55, sat = geoPt([0.9, -0.35, 0], F, R * 2.55, 0, -103);
  const C0: V3 = [0.9, -0.35, 0];
  const c = cutCam(f, end, [{at: 1524, e: [[-5.2, 2.7, -7.4], [-3.9, 2.0, -7.6]], a: [[0.1, 0.1, -1], [0.1, 0, -1]], F: [660, 680]}]);
  const sub = sub3(sat, C0), o: Sat = {p: sat, F: aimFr(mul3(sub, -1), [0, 1, 0]), s: 0.42, t: f, aim: C0};
  const vis = {k: k * 0.98, lon: -103};
  return (
    <Stage f={f} c={c} kind="space" atmo={[C0, R]} build={(S) => {
      globe(S, C0, F, R, vis);
      geoSat(S, o);
      linkPair(S, o, C0, R, geoPt(C0, F, R, 38, -82), f, k, 1.15);
    }}>
      <Cone c={c} from={satDish(o, 'tx')} ring={footRing(C0, sub, R, k)} k={0.8 * k} />
      <Counter f={f} at={wf(6, 'half')} x={76} y={110} pre="~" to={50} suf="%" small="UNENCRYPTED" col={GRED} dur={30} />
      <BigStat f={f} at={wf(6, 'third') - 4} x={76} y={468} big="~1/3" small="OF EARTH" col={DOCU.sky} />
      <Arrow f={f} at={wf(6, 'third')} a={[196, 446]} b={pj(c, add3(C0, [-1.0, -0.75, -0.9])) as [number, number]} bend={0.28} gap={4} />
      <HudLock f={f} at={wf(6, 'completely') - 6} openAt={wf(6, 'unprotected')} x={830} y={150} s={1.15} />
    </Stage>
  );
};

/* 9 · CUTAWAY REVEAL */
export const LEAD_T = {rx: wf(7, 'calls'), enc: wf(7, 'text') - 4, tx: wf(7, 'messages') + 2, near: wf(7, 'mobile') - 4};
export const Reveal: Shot['C'] = ({f, end}) => {
  const a = 1734, near = f >= wf(7, 'mobile') - 6;
  const open = f < a ? 0 : easeOutExpo(clamp((f - a) / 44));
  const flow = clamp((f - a - 22) / 50);
  const o = {p: [0, 0.35, 0] as V3, F: SAT_FR, s: 1, open, t: f, flow};
  const c = cutCam(f, end, [
    {at: 1724, e: [[-2.9, 1.0, -4.9], [-1.4, 0.9, -5.1]], a: [[0.1, 0.35, 0], [0.05, 0.25, 0]], F: [640, 660]},
    {at: wf(7, 'mobile') - 6, e: [[1.4, 0.75, -2.7], [0.5, 0.2, -2.9]], a: [[-0.05, 0.2, 0], [0, 0, 0]], F: [640, 660]},
  ]);
  const out = satPath(o)[7];
  return (
    <Stage f={f} c={c} kind="space" build={(S) => {
      geoSat(S, o);
      if (flow > 0.9) for (let i = 0; i < 3; i++) beam(S, add3(out, [0, -0.02, 0]), [out[0] + (i - 1) * 1.3, -4.6, 0.4 * i - 0.4], {k: (flow - 0.9) * 10, col: '#1296B5', m: CY, n: 9, ph: f * 0.016 + i * 0.3, size: 0.055, r: 0.006});
    }}>
      <Glow c={c} p={out} r={0.7} col={DOCU.cyan} k={0.6 * flow} />
      <Chip f={f} at={a - 4} out={a + 30} x={480} y={478} text="INSIDE THE SATELLITE" col={DOCU.cyan} size={20} />
      {!near && <Leader c={c} p={satSpot(o, 'in')} f={f} at={LEAD_T.rx} to={[704, 420]} text="UPLINK RX" sub="CALLS + TEXTS IN" col={DOCU.cyan} />}
      {near ? (
        <>
          <Leader c={c} p={satSpot(o, 'rx')} f={f} at={LEAD_T.near} to={[700, 190]} text="UPLINK RX" col={DOCU.cyan} />
          <Leader c={c} p={satSpot(o, 'enc')} f={f} at={LEAD_T.near + 3} to={[688, 92]} text="ENCRYPTION: OFF" col={GRED} size={21} />
          <Leader c={c} p={satSpot(o, 'tx')} f={f} at={LEAD_T.near + 6} to={[236, 330]} text="RAW DOWNLINK" col={DOCU.amber} anchor="end" />
        </>
      ) : (
        <>
          <Leader c={c} p={satSpot(o, 'enc')} f={f} at={LEAD_T.enc} to={[704, 74]} text="ENCRYPTION: OFF" sub="EMPTY SOCKET" col={GRED} />
          <Leader c={c} p={satSpot(o, 'out')} f={f} at={LEAD_T.tx} to={[262, 452]} text="RAW DOWNLINK" sub="ANYONE CAN HEAR" col={DOCU.amber} anchor="end" />
        </>
      )}
    </Stage>
  );
};

/* 10 · máy bay */
export const JetShot: Shot['C'] = ({f, end}) => {
  const cm = wf(7, 'commercial') - 6;
  const c = cutCam(f, end, [
    {at: 1880, e: [[-2.6, 0.14, -5.0], [-1.8, 0.08, -5.2]], a: [[-0.55, 0.5, 0], [-0.4, 0.55, 0]], F: [720, 760]},
    {at: cm, e: [[4.2, 0.6, -4.0], [3.6, 1.0, -4.3]], a: [[0.1, 0.4, 0], [0.1, 0.42, 0]], F: [680, 700]},
  ]);
  const {p, F, dome} = cruise(f);
  const sky: V3 = [-7, 21, 17], pk = Array.from({length: 20}, (_, i) => ((i / 20 + f * 0.017) % 1) * 0.99);
  const w = world('highAlt', c, f, {yaw: f < cm ? 84 : 14, keyAz: f < cm ? -62 : 120, keyEl: 40});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      cruiseSky(S, w, p, F);
      jet(S, p, F, 1);
    }}>
      <Path3 c={c} pts={[sky, mix3(sky, dome, ez((f - 1874) / 14))]} col="#1296B5" w={6} />
      {pk.map((u, i) => <Path3 key={i} c={c} pts={[mix3(sky, dome, u), mix3(sky, dome, u + 0.007)]} col={DOCU.cyan} w={13} k={ramp(f, 1884, 6)} />)}
      <Glow c={c} p={dome} r={0.55} col={DOCU.cyan} k={0.75} />
      <Point c={c} p={dome} f={f} at={wf(7, 'web')} out={wf(7, 'commercial') - 10} dx={96} dy={-60} text="WEB BROWSING" col={DOCU.cyan} />
    </Stage>
  );
};

/* 11 · trụ ATM */
export const AtmShot: Shot['C'] = ({f, end}) => {
  const s0 = end - 104;
  const c = cutCam(f, end, [{at: s0, e: [[-2.3, 1.7, -4.0], [-1.4, 1.35, -3.6]], a: [[0.15, 1.25, 0.1], [0.15, 1.15, 0.1]], F: [640, 660]}]);
  const d: V3 = [0.95, 2.45, 0.5];
  const w = world('cityNight', c, f, {yaw: 30, fd: 60, keyAz: 205, keyEl: 42, extra: [{p: [-0.15, 1.5, -1.4], c: [0.12, 0.42, 0.5], r: 3.2}]});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      plain(S, w, 0, cityG(1.7, 3.2));
      blocks(S, w, 3.6, {lit: 0.55, low: 1.35});
      lamps(S, w, 1.62, [-7.2, -3.4, 0.4, 4.2, 8], 2.3);
      car(S, [((f - s0) * 0.035) - 2.6, 0, 2.05], 1.15, '#C24A47', yawFr(90));
      atm(S, [-0.15, 0, 0], 1.1, f);
      S.grp(STEEL);
      S.cyl([0.95, 0, 0.6], 2.42, 0.035);
      reflectorOn(S, d);
      S.grp(AM, {cast: false, ao: 0});
      S.chain([[0.95, 2.1, 0.55], [0.95, 0.05, 0.5], [0.3, 0.05, 0.4]], [0.014]);
      beam(S, [2.6, 6, -0.6], d, {k: ez((f - s0) / 18), col: '#1296B5', m: CY, n: 9, ph: f * 0.018, size: 0.06});
    }}>
      <Glow c={c} p={[-0.15, 1.35, -0.3]} r={0.8} col={DOCU.cyan} k={0.35} />
      <Point c={c} p={d} f={f} at={s0 + 12} dx={-110} dy={-14} text="BANK UPLINK" col={DOCU.cyan} />
      <Tag c={c} p={[-0.15, 0.02, -0.75]} f={f} at={s0 + 28} text="CASH MACHINES" col={DOCU.cyan} />
    </Stage>
  );
};
const reflectorOn = (S: Parameters<Parameters<typeof Stage>[0]['build']>[0], c: V3) => reflector(S, c, aimFr([0.42, 0.88, -0.28]), 0.42);

/* 12 · cửa hàng rồi đường ống dầu khí */
export const Supply: Shot['C'] = ({f, end}) => {
  const cm = wf(7, 'remote') - 4;
  const c = cutCam(f, end, [
    {at: 2141, e: [[3.4, 3.6, -7.0], [4.6, 2.5, -5.2]], a: [[8.8, 0.35, 0.7], [9.0, 0.55, 1.2]], F: [660, 700]},
    {at: cm, e: [[2.8, 1.8, -4.4], [1.7, 1.3, -4.0]], a: [[0, 0.8, 0], [0, 0.8, 0]], F: [620, 660]},
  ]);
  const pipe = f >= cm;
  const turnV = ez((f - wf(7, 'commands')) / 40);
  const d: V3 = pipe ? [0.95, 1.62, 0.55] : [RO[0] + 0.75, STORE.H + 0.42, RO[2] + 0.75];
  const w = pipe ? world('desert', c, f, {yaw: 10, fd: 70, keyAz: 150, keyEl: 34}) : world('suburb', c, f, {yaw: 60, fd: 46, keyAz: 212, keyEl: 40});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      if (pipe) desertSet(S, w, false); else town(S, w, c, {t: f, far: 60, near: 13, hole: {x0: 0.7, x1: 18.3, z0: -6.3, z1: 6.3, g: lotGround}});
      if (pipe) {
        pipeline(S, [0, 0, 0.1], 0.82, turnV);
        S.grp(STEEL);
        S.cyl([0.95, 0, 0.6], 1.5, 0.03);
      } else {
        retail(S, w);
        car(S, [RO[0] + lerp(-3.6, -1.9, (f - 2141) / 80), 0, RO[2] - 1.22], 0.58, '#A8322C', yawFr(90), undefined, 'suv');
        S.grp(STEEL);
        S.cyl([d[0], STORE.H - 0.05, d[2] + 0.04], 0.45, 0.025);
      }
      if (pipe) reflectorOn(S, d); else reflector(S, d, aimFr([0.3, 0.9, 0.1]), 0.42);
      beam(S, pipe ? [d[0] + 1.9, 6, -1.2] : [d[0] + 2.2, 6.5, d[2] + 1.6], d, {k: 1, col: '#1296B5', m: CY, n: 10, ph: f * 0.018, size: 0.06});
    }}>
      <Glow c={c} p={d} r={0.5} col={DOCU.cyan} k={0.6} />
      {!pipe && (() => { const g = storeSign(RO), P = plate(c, g.o); return <g fontFamily="Arial, sans-serif" fontWeight={700}><PText P={P} u={10} v={20.5} s="RETAIL CENTER" size={14} fill="#F4F7FA" n={13} /></g>; })()}
      {!pipe && <Point c={c} p={d} f={f} at={wf(7, 'store') - 2} out={cm - 8} dx={92} dy={-46} text="STORE UPLINK" col={DOCU.cyan} />}
      {!pipe && <Point c={c} p={[RO[0] + 2.82, 0.45, RO[2] - 0.7]} f={f} at={wf(7, 'supply') - 2} out={cm - 8} dx={70} dy={104} text="SUPPLY CHAINS" col={DOCU.amber} />}
      <Tag c={c} p={[0, 0.02, -1.0]} f={f} at={cm + 8} text="REMOTE COMMANDS" col={DOCU.amber} />
    </Stage>
  );
};

/* 13 · tàu biển */
const ShipShot: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: 2300, e: [[4.7, 1.35, -3.3], [4.0, 1.0, -3.0]], a: [[0.25, 0.62, 0], [0.25, 0.66, 0]], F: [760, 780]},
    {at: wf(8, 'pouring') - 6, e: [[-4.2, 1.9, -3.7], [-3.5, 1.6, -3.9]], a: [[-0.3, 0.95, 0], [-0.25, 0.95, 0]], F: [600, 600]},
  ]);
  const pour = ez((f - wf(8, 'pouring') + 14) / 40);
  const dome = SHIP_DOME;
  const w = world('oceanDusk', c, f, {yaw: 30, keyAz: 205, keyEl: 34});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      plain(S, w, 0, seaG(w, {sc: 2.2, foam: SHIP_FOAM, wake: {x: -2.3, z: 0, dx: 1, dz: 0, w: 0.34, len: 24, lead: 4.4}}));
      warship(S, [0, 0, 0], 1, f);
      beam(S, [1.8, 7.5, 1.6], dome, {k: ez((f - 2320) / 30), col: '#1296B5', m: CY, n: 11, ph: f * 0.015, size: 0.075});
      if (pour > 0) rain(S, [-3.2, 0.05, -1.2], [3.2, 5.2, 2.4], Math.round(18 * pour), f * 0.012, CY, [-0.18, -1, -0.05], 0.24, 0.009);
    }}>
      <Glow c={c} p={dome} r={0.7} col={DOCU.cyan} k={0.6} />
      <Point c={c} p={dome} f={f} at={wf(8, 'ships')} out={wf(8, 'pouring') - 10} dx={-120} dy={-46} text="SHIP LINK" col={DOCU.cyan} />
      <Tag c={c} p={[0, 0.02, -1.3]} f={f} at={wf(8, 'plain') - 4} text="PLAIN, READABLE" col={DOCU.cyan} size={17} />
    </Stage>
  );
};

/* 14 · cùng một vệ tinh, hai luồng */
const TwoBeams: Shot['C'] = ({f, end}) => {
  const open = ez((f - 2590) / 40);
  const o = {p: [0, 1.25, 0] as V3, F: SAT_FR, s: 0.72, open: 0.8 * open, t: f, flow: open};
  const c = cutCam(f, end, [{at: 2580, e: [[-2.6, 0.6, -6.2], [-0.6, 0.2, -5.8]], a: [[0, 0, 0], [0, 0, 0]], F: [640, 640]}]);
  const A: V3 = [-1.7, -1.3, 0], B: V3 = [1.7, -1.3, 0];
  return (
    <Stage f={f} c={c} kind="space" build={(S) => {
      geoSat(S, o);
      beam(S, satDish(o, 'rx'), A, {k: open, col: '#C9811C', m: AM, n: 7, ph: f * 0.016, size: 0.07});
      beam(S, satDish(o, 'tx'), B, {k: open, col: '#1296B5', m: CY, n: 7, ph: f * 0.016, size: 0.07});
    }}>
      <Glow c={c} p={B} r={0.8} col={DOCU.cyan} k={0.4} />
      <HudLock f={f} at={2604} x={pj(c, A)[0]} y={pj(c, A)[1]} s={1.12} col={GGREEN} />
      <HudLock f={f} at={2610} openAt={2632} x={pj(c, B)[0]} y={pj(c, B)[1]} s={1.12} />
      <Tag c={c} p={[-1.7, -2.12, 0]} f={f} at={2634} text="PAID TV" col={DOCU.amber} />
      <Tag c={c} p={[1.7, -2.12, 0]} f={f} at={2644} text="EVERYTHING ELSE" col={DOCU.cyan} />
    </Stage>
  );
};

/* 15 · kênh trả phí khoá chặt */
export const PaidTv: Shot['C'] = ({f, end}) => {
  const hit = wf(10, 'locked') + 4;
  const k = f < hit - 14 ? 0 : clamp((f - hit + 14) / 14);
  const c = cutCam(f, end, [
    {at: 2704, e: [[-3.1, 1.9, -4.6], [-2.0, 1.5, -4.3]], a: [[0, 1.15, 0], [0, 1.2, 0]], F: [640, 660]},
    {at: wf(10, 'live') - 4, e: [[1.9, 1.2, -3.0], [1.4, 1.25, -3.4]], a: [[0, 1.25, 0], [0, 1.25, 0]], F: [620, 640]},
    {at: hit - 26, e: [[-1.6, 1.4, -4.4], [-0.6, 1.3, -3.7]], a: [[0, 1.2, 0], [0, 1.15, 0]], F: [640, 660]},
  ], 0.1 + 0.5 * Math.max(0, 1 - Math.abs(f - hit) / 6));
  const L = pj(c, [0, 1.27, -0.12]);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      S.quad([-5, 0, -4], [10, 0, 0], [0, 0, 5.2], [0, 1, 0], (h) => { h.r = 74; h.g = 84; h.b = 106; h.gl = 0.2; });
      S.quad([-5, 0, 1.2], [10, 0, 0], [0, 4, 0], [0, 0, -1], (h) => { h.r = 62; h.g = 80; h.b = 112; });
      tvSet(S, f, ramp(f, hit, 12));
    }}>
      <Glow c={c} p={[0, 1.3, -0.2]} r={2} col={k > 0.9 ? DOCU.amber : '#7FD6A0'} k={0.22} />
      <HudLock f={f} at={hit - 8} x={L[0]} y={L[1]} s={2.3} col={GGREEN} slam />
      <Tag c={c} p={[0, 0.2, -0.4]} f={f} at={hit + 8} text="LOCKED" col={GGREEN} size={18} />
    </Stage>
  );
};

/* 16 · ngân hàng, mạng di động, điện lưới để ngỏ */
export const WideOpen: Shot['C'] = ({f, end}) => {
  const T = [wf(11, 'banks') + 6, wf(11, 'phone'), wf(11, 'energy')];
  const c = cutCam(f, end, [
    {at: 3029, e: [[-3.9, 1.7, -5.6], [-1.3, 1.5, -5.6]], a: [[-1.4, 1.0, 0], [0.6, 1.0, 0]], F: [640, 640]},
    {at: wf(11, 'left') - 6, e: [[1.7, 2.6, -7.4], [0.3, 2.1, -7.0]], a: [[0, 1.2, 0], [0, 1.1, 0]], F: [640, 660]},
  ]);
  const X = [-2.1, 0, 2.1], left = wf(11, 'left'), wide = wf(11, 'wide');
  const w = world('field', c, f, {yaw: 44, fd: 70, keyAz: 208, keyEl: 36});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      fieldSet(S, w);
      for (const [x, z] of [[2.9, 6], [3.8, 13], [4.8, 21], [6, 31]]) pylon(S, [x, 0, z], 1.15);
      mountainBank(S, w, [X[0], 0, 0], 0.52, false, false);
      cellTower(S, [X[1], 0, 0.3], 0.58, f);
      pylon(S, [X[2], 0, 0.2], 0.95);
      rain(S, [-3.3, 0, -0.6], [3.3, 4.6, 1.6], 12, f * 0.012, CY, [-0.12, -1, 0], 0.2, 0.008);
    }}>
      <BankSign c={c} p={[X[0], 0, 0]} s={0.52} />
      {['BANKS', 'PHONE NETWORKS', 'ENERGY'].map((t, i) => <Tag key={t} c={c} p={[X[i], 0.02, -0.72]} f={f} at={T[i] + 4} out={left - 8} text={t} col={DOCU.cyan} />)}
      {X.map((x, i) => { const q = pj(c, [x, 2.75, -0.2]); return <HudLock key={x} f={f} at={T[i]} openAt={wide - 16 + i * 7} x={q[0]} y={Math.max(76, q[1])} s={1.15} />; })}
      <QMark f={f} at={wf(11, 'somehow')} out={T[1] - 6} x={820} y={210} size={104} />
      <Versus f={f} at={left} at2={wide - 4} y={446} />
    </Stage>
  );
};

/* 17 · chảo nhỏ dưới bầu trời đầy sóng */
const Overhead: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: 3309, e: [[-3.0, 1.0, -3.0], [-2.2, 1.4, -2.7]], a: [[0.1, 1.7, 1], [0.1, 1.8, 1]], F: [680, 700]},
    {at: wf(12, 'blind') - 10, e: [[2.9, 0.9, -3.8], [2.2, 1.2, -4.4]], a: [[0, 2.1, 1.4], [0, 2.3, 1.4]], F: [600, 600]},
    {at: wf(12, 'invisible') - 8, e: [[-1.6, 1.8, -4.4], [-1.0, 4.4, -8.6]], a: [[0.3, 2.6, 2], [0.3, 2.9, 4]], F: [600, 560]},
  ]);
  const k = ramp(f, 3440, 80);
  const rig: Rig = {p: [0, 0, 1], az: 28 + 8 * Math.sin(f * 0.014), el: 50, s: 1.0};
  return (
    <RoofStage f={f} c={c} mode="night" build={(S) => {
      rigB(S, rig);
      if (k > 0) rain(S, [-9, 0.3, 1.5], [9, 11, 20], Math.round(40 * k), f * 0.009, CY, [-0.22, -1, -0.12], 0.5, 0.017);
      resA(S, f, {p: [-1.35, 0, 1.9], deg: 158, gaze: [1.5, 9, 12]});
      resB(S, f, {p: [1.35, 0, 1.75], deg: 195, gaze: [2, 9, 12]});
    }}>
      <Glow c={c} p={[2, 10, 16]} r={11} col={DOCU.cyan} k={0.3 * k} />
      <Tag c={c} p={[0.1, 3.05, 1]} f={f} at={wf(12, '$800') - 4} out={wf(12, 'blind') - 16} text="OFF-THE-SHELF RIG (~$800)" col={DOCU.amber} />
      <Counter f={f} at={wf(12, '$800') - 6} out={wf(12, 'blind') - 16} x={76} y={126} to={800} pre="$" small="TOTAL HARDWARE" />
      <QMark f={f} at={wf(12, 'blind')} out={wf(12, 'invisible') - 12} x={770} y={230} size={110} />
    </RoofStage>
  );
};

const SHOTS: Shot[] = [
  {at: 0, C: Opening},
  {at: 150, fade: 6, C: OrbitPush},
  {at: 214, fade: 6, C: Rooftop},
  {at: 304, fade: 8, C: Parts},
  {at: 645, C: Aim},
  {at: ARC_T.at, fade: 10, C: Arc39},
  {at: 960, C: Waiting},
  {at: 1077, fade: 10, C: Wrapped},
  {at: 1406, hold: {at: 1407, len: 17, text: 'HEAVY ENCRYPTION?'}, C: NoPassword},
  {at: 1524, fade: 10, C: Third},
  {at: 1724, fade: 10, C: Reveal},
  {at: 1880, C: JetShot},
  {at: wf(7, 'bank') - 8, C: AtmShot},
  {at: 2141, tr: {k: 'node', a: 'BANKING', b: 'SUPPLY CHAIN', pre: 14, len: 36}, C: Supply},
  {at: 2300, fade: 8, C: ShipShot},
  {at: at(9), hold: {at: 2562, len: 17, text: 'THE IRONY'}, C: TwoBeams},
  {at: at(10), C: PaidTv},
  {at: at(11), fade: 8, C: WideOpen},
  {at: at(12), fade: 10, C: Overhead},
];
export const Act0Hook: React.FC<{f: number}> = ({f}) => <Timeline f={f} end={HOOK_END} shots={SHOTS} />;
