/** PART 3 · WHAT FELL OUT OF THE SKY 10518–14688: di động → hàng không → ngân hàng, bán lẻ, đường ống → tàu hải quân → nghịch lý TV trả phí */
import React from 'react';
import {DOCU, Glow, Motes} from '../core/CoreKit';
import {add3, clamp, cross3, ez, hx, lerp, mix3, mul3, nrm3, pj, ramp, rnd, sub3, type Fr, type V3} from '../core/CoreEng';
import {mulc, n3, plainMat, setc, type Scn} from '../core/CoreRay';
import {springOut} from '../rules/motionTokens';
import {Chip, Counter, GGREEN, GRED, Halo, HudLock, Leader, Pin, Point, Versus, hidden} from './Ep01Guide';
import {grassG, plain, seaG, tree, world} from './Ep01World';
import {RoofStage, rigB, rigger, RIGGER_S, tabletter} from './Ep01Roof';
import {
  PText, plate, AM, BigStat, CY, Chapter, Cone, DARK, PARTS, Path3, RD, SLATE, STEEL, Stage, Tag, aimFr, at, atm, azEl, beam, cellTower, cruise, cruiseSky,
  cutCam, footRing, geoPt, globe, globeFr, jet, labSet, pipeline, pylon, rain, reflector, resA, resB, rigPts, roofRig, slab, tvSet, vsat, wf, yawFr, type Rig,
} from './Ep01Assets';
import {Timeline, type Shot} from './Ep01Forensic';
import {geoSat, satDish, type Sat} from './Ep01Sat';
import {RO, SHIP_DOME, SHIP_FOAM, STORE, car, lotGround, retail, storeSign, warship} from './Ep01Fleet';
import {blocks, cityG, desertSet, fieldSet, lamps, parked, suburbSet} from './Ep01Land';
import {cottage, town} from './Ep01Town';
import {BankSign, mountainBank} from './Ep01Bank';
import {Screen, crew} from './Act2Rooftop';

const P3 = PARTS[3];
const BEAM = '#1296B5';
const RIG0: V3 = [0, 0, 1];
const cellRange = (n: number) => Array.from({length: n}, (_, i) => i);

/* 1 · thẻ chương: chảo dưới cơn mưa tín hiệu */
const Title: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: P3.from, e: [[4.4, 0.8, -4.4], [3.6, 1.0, -4.2]], a: [[0.5, 2.3, 1], [0.45, 2.2, 1]], F: [640, 670]}]);
  const rig: Rig = {p: RIG0, az: 196, el: 48, s: 1.5}, k = ramp(f, P3.from, 40);
  return (
    <RoofStage f={f} c={c} mode="night" yaw={-24} spin={(f - P3.from) * 0.01} build={(S) => {
      rigB(S, rig);
      rain(S, [-5, 0, -1], [5, 7, 7], Math.round(10 + 34 * k), f * 0.012, CY, [-0.15, -1, -0.25], 0.34, 0.011);
    }}>
      <Glow c={c} p={rigPts(rig).dish} r={2} col={DOCU.cyan} k={0.3} />
      <Chapter f={f} from={P3.from} to={end} no="PART THREE" title="What Fell Out of the Sky" />
    </RoofStage>
  );
};

/* 2 · quy mô: 39 vệ tinh, tia phủ xuống khắp nơi */
const Scale: Shot['C'] = ({f, end}) => {
  const t0 = at(43), C: V3 = [0, 0.1, 0], R = 1.5, F = globeFr(-104 + (f - t0) * 0.05, 8);
  const n = 39 * ez((f - t0 - 4) / 90);
  const c = cutCam(f, end, [{at: t0, e: [[-2.2, 0.5, -8.8], [1.6, 1.1, -8.4]], a: [[0, -0.15, 0], [0, -0.2, 0]], F: [640, 650]}]);
  const sats = cellRange(39).map((i) => ({p: geoPt(C, F, R * 2.3, 0, -180 + i * 4), g: geoPt(C, F, R, 8 + 44 * rnd(i * 3.7), -128 + 56 * rnd(i * 5.1 + 2))}));
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, R]} build={(S) => {
      globe(S, C, F, R, {lon: -104, k: 0});
      sats.forEach(({p}, i) => {
        const k = clamp(springOut(clamp((n - i) / 2)), 0, 1.1), B = aimFr(nrm3(sub3(C, p)));
        S.grp(k > 0.4 ? AM : STEEL, {cast: false, ao: 0});
        S.box(p, [0.045, 0.045, 0.045], 0.01, B);
        S.grp(k > 0.4 ? CY : plainMat('#3E5F92'), {cast: false, ao: 0});
        for (const s of [-1, 1]) S.box(add3(p, [0, s * 0.13, 0]), [0.03, 0.075, 0.01], 0.004);
      });
    }}>
      {sats.map(({p, g}, i) => {
        const k = clamp(n - i); if (k <= 0 || hidden(c, g, C, R * 0.99)) return null;
        const q = (f * 0.02 + i * 0.37) % 1;
        return <g key={i}><Path3 c={c} pts={[p, mix3(p, g, k)]} col={BEAM} w={1.3} k={0.75} /><Path3 c={c} pts={[mix3(p, g, q * 0.95), mix3(p, g, q * 0.95 + 0.05)]} col={DOCU.cyan} w={3} k={k} /></g>;
      })}
      <Counter f={f} at={t0 + 6} x={76} y={110} to={39} dur={90} small="SATELLITES" col={DOCU.cyan} size={78} anchor="start" />
    </Stage>
  );
};

/* 3 · mười sáu liên kết, một nửa không khoá */
const Half: Shot['C'] = ({f, end}) => {
  const flip = wf(44, 'half') - 4, zero = wf(44, 'zero') - 4;
  const o: Sat = {p: [0, 3.1, 0.6], F: aimFr([0, -1, -0.12]), s: 0.42, t: f, open: 0.7, flow: 1, aim: [0, 0, 0]};
  const c = cutCam(f, end, [
    {at: at(44), e: [[-3.2, 2.7, -7.6], [-1.4, 2.4, -7.2]], a: [[0, 1.35, 0], [0, 1.35, 0]], F: [610, 620]},
    {at: zero - 14, e: [[2.6, 1.5, -5.2], [1.4, 1.6, -5.6]], a: [[1.3, 0.9, 0], [1.0, 0.95, 0]], F: [620, 620]},
  ]);
  const pads = cellRange(16).map((i): V3 => [-3.15 + (i % 8) * 0.9, 0, i < 8 ? 0.75 : -0.45]);
  const open = (i: number) => (i % 8) >= 4;
  return (
    <Stage f={f} c={c} kind="space" build={(S) => {
      slab(S, [-3.8, -0.16, -1.1], [3.8, 0, 1.4], plainMat('#2B3B58', 0.2, 12, {n: 0.12, fr: 6}));
      geoSat(S, o);
      pads.forEach((p, i) => {
        const d = vsat(S, p, nrm3(sub3(o.p, p)), 0.17, 0.34), bad = open(i) && f > flip + (i % 4) * 5;
        const k = ez((f - at(44) - i * 2) / 20);
        if (k > 0) beam(S, satDish(o, 'tx'), d, {k, col: bad ? '#B8402F' : BEAM, m: bad ? RD : CY, n: 5, ph: f * 0.013 + i * 0.13, size: 0.045, r: 0.008});
      });
    }}>
      <Glow c={c} p={o.p} r={1.2} col={DOCU.cyan} k={0.3} />
      {pads.map((p, i) => { const q = pj(c, add3(p, [0, 0.72, 0])); return <HudLock key={i} f={f} at={at(44) + 26 + i} openAt={open(i) ? flip + (i % 4) * 5 : undefined} x={q[0]} y={q[1]} s={0.42} col={GGREEN} shield={false} />; })}
      <BigStat f={f} at={flip} out={zero - 18} x={76} y={96} big="~50%" small="UNENCRYPTED" col={GRED} />
      <Chip f={f} at={zero} x={480} y={478} text="ZERO ENCRYPTION" col={GRED} />
    </Stage>
  );
};

/** người đứng nhắn tin: tay trái đỡ lưng máy, ngón phải chạm màn hình */
const texter = (S: Scn, f: number, p: V3, deg: number, who: 'A' | 'B') => {
  const fwd: V3 = nrm3([Math.sin((deg * Math.PI) / 180), 0, -Math.cos((deg * Math.PI) / 180)]);
  const l: V3 = nrm3(cross3([0, 1, 0], fwd)), h = who === 'B' ? 1.8 : 1.7;
  const c = add3(add3(p, fwd, 0.33), [0, 0.7 * h, 0]);
  const n = nrm3(add3(mul3(fwd, -0.75), [0, 1, 0], 0.66)), u0 = nrm3(cross3(n, l)), u: V3 = u0[1] < 0 ? mul3(u0, -1) : u0;
  const F: Fr = {l: cross3(u, n), u, f: n};
  S.grp(DARK, {o: c, F});
  S.box(c, [0.037, 0.077, 0.0045], 0.006, F);
  S.quad(add3(add3(add3(c, n, 0.0062), F.l, -0.033), u, -0.071), mul3(F.l, 0.066), mul3(u, 0.142), n, (q) => {
    const v = q.v ?? 0, x = q.u ?? 0, row = Math.floor(v * 7), mine = row % 2 === 0;
    setc(q, hx('#10273D')); if (v * 7 - row > 0.25 && (mine ? x > 0.35 && x < 0.92 : x > 0.08 && x < 0.62)) setc(q, hx(mine ? DOCU.cyan : '#7F9CBD'));
    q.em = 0.9;
  }, {ao: false});
  const tap = 0.5 - 0.5 * Math.cos(f * 0.3);
  const pose = {p, deg, lean: 3, gaze: c, holdL: {p: add3(c, n, -0.0045), n, touch: 'palm' as const, curl: 0.35},
    holdR: {p: add3(add3(add3(c, u, -0.035), l, -0.01 + 0.012 * Math.sin(f * 0.21)), n, 0.0065 + 0.016 * tap), n: mul3(n, -1), touch: 'tip' as const}};
  if (who === 'B') resB(S, f, pose); else resA(S, f, pose);
  return c;
};

/* 4 · thị trấn nhỏ: người nhắn tin, cột sóng cuối làng */
const TWR: V3 = [6.4, 0, 17];
const Phone: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: at(45), e: [[-2.4, 1.6, -3.4], [-1.5, 1.5, -2.9]], a: [[0.8, 1.6, 1.5], [0.7, 1.55, 1.2]], F: [560, 580]},
    {at: at(46), e: [[1.5, 1.75, -1.35], [1.25, 1.6, -1.5]], a: [[-0.05, 1.33, 0.1], [0, 1.33, 0.05]], F: [600, 640]},
  ]);
  const w = world('field', c, f, {yaw: 24, fd: 90, keyAz: 208, keyEl: 32});
  const up = ez((f - wf(46, 'text')) / 30), ph: V3 = [0.02, 1.2, -0.3], top: V3 = [TWR[0], 11.5, TWR[2]];
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      const g = grassG(1);
      plain(S, w, 0, (h) => { if (h.z > -0.9 && h.z < 0.9) { setc(h, hx('#8C8F92')); mulc(h, 0.82 + 0.3 * n3(h.x * 6, 2, h.z * 6)); const s = h.x / 1.4 - Math.floor(h.x / 1.4); if (s < 0.018) mulc(h, 0.6); h.gl = 0.03; } else g(h); });
      cottage(S, w, [-4.6, 0, 9], 6.4, 2, 9, 1);
      cottage(S, w, [2.4, 0, 14], 6.2, 0, 3, 1);
      tree(S, w, [-8.6, 0, 7], 1.3, 5); tree(S, w, [10.5, 0, 14], 1.4, 14);
      cellTower(S, TWR, 3.6, f);
      texter(S, f, [0, 0, 0], 18, 'A');
      if (up > 0) beam(S, ph, top, {k: up, col: '#C9811C', m: AM, n: 9, ph: f * 0.02, size: 0.045, r: 0.008});
    }}>
      <Point c={c} p={[TWR[0], 10, TWR[2]]} f={f} at={wf(45, 'mobile') - 6} out={at(46) - 6} dx={-110} dy={-30} text="LOCAL TOWER" col={DOCU.amber} />
      <Tag c={c} p={[0, 0.98, 0]} f={f} at={wf(46, 'text')} text="CALLS + TEXTS" col={DOCU.cyan} />
    </Stage>
  );
};

/* 5 · tháp đẩy lên vệ tinh, vệ tinh trả về mạng chính */
const Backhaul: Shot['C'] = ({f, end}) => {
  const C: V3 = [0.9, -2.0, 0.6], R = 2.5, F = globeFr(-99, 6), t0 = wf(46, 'beams') - 10;
  const sat = geoPt(C, F, R * 1.62, 66, -99), o: Sat = {p: sat, F: aimFr(sub3(C, sat)), s: 0.4, t: f, open: 0.6, flow: 1, aim: C};
  const A = geoPt(C, F, R, 34, -122), B = geoPt(C, F, R, 34, -78), k1 = ez((f - t0) / 40), k2 = ez((f - wf(46, 'satellite')) / 36);
  const c = cutCam(f, end, [{at: t0, e: [[-3.6, 1.0, -7.4], [-1.6, 1.5, -7.8]], a: [[0.6, 0.35, 0], [0.8, 0.4, 0]], F: [610, 620]}]);
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, R]} build={(S) => {
      globe(S, C, F, R, {lon: -99, k: 0});
      geoSat(S, o);
      beam(S, A, satDish(o, 'rx'), {k: k1, col: '#C9811C', m: AM, n: 9, ph: f * 0.016, size: 0.07});
      if (k2 > 0) beam(S, satDish(o, 'tx'), B, {k: k2, col: BEAM, m: CY, n: 9, ph: f * 0.016, size: 0.07});
    }}>
      <Pin c={c} p={A} f={f} at={t0 + 6} text="RURAL TOWER" col={DOCU.amber} dx={-60} />
      <Pin c={c} p={B} f={f} at={wf(46, 'main') - 6} text="MAIN NETWORK" col={DOCU.cyan} dx={60} />
      <Glow c={c} p={sat} r={1.2} col={DOCU.cyan} k={0.3} />
    </Stage>
  );
};

/* 6 · hai người trên sân thượng bắt gặp luồng thoại */
const RoofPair: Shot['C'] = ({f, end}) => {
  const rig: Rig = {p: RIG0, az: 220, el: 33, s: RIGGER_S, tri: true}, obs = wf(47, 'observed') - 6;
  const c = cutCam(f, end, [
    {at: at(47), e: [[3.5, 2.3, -3.6], [2.6, 1.9, -3.2]], a: [[-0.4, 1.45, 1], [-0.45, 1.45, 1]], F: [800, 820]},
    {at: obs, e: [[-2.95, 1.7, -0.5], [-2.7, 1.62, -0.75]], a: [[-1.1, 1.25, 1.15], [-1.1, 1.25, 1.15]], F: [560, 600]},
  ]);
  const P = rigPts(rig);
  return (
    <RoofStage f={f} c={c} mode="dusk" build={(S) => {
      roofRig(S, rig);
      rigger(S, f, rig, {t0: at(47), stop: obs, flip: -1});
      tabletter(S, f, {p: [-1.45, 0, 1.3], deg: 48});
      beam(S, add3(P.dish, P.B.f, 9), P.dish, {k: 1, col: BEAM, m: CY, n: 16, ph: f * 0.014, size: 0.06});
    }}>
      <Glow c={c} p={P.dish} r={1} col={DOCU.cyan} k={0.4} />
      <Tag c={c} p={[-1.2, 0.95, 1.0]} f={f} at={obs + 6} text="LIVE FEED" col={DOCU.cyan} />
    </RoofStage>
  );
};

/* 7 · ba loại nội dung trên ba chiếc điện thoại cắt lớp */
const PANE = [{x: -1.75, name: 'VOICE CALLS'}, {x: 0, name: 'TEXT MESSAGES'}, {x: 1.75, name: 'LOGIN CODES'}];
const Panes: Shot['C'] = ({f, end}) => {
  const T = [wf(47, 'calls') - 14, wf(47, 'messages') - 14, wf(47, 'login') - 8];
  const c = cutCam(f, end, [{at: T[0] - 8, e: [[-2.9, 2.0, -5.4], [1.4, 1.75, -5.6]], a: [[-0.1, 1.3, 0], [0.05, 1.3, 0]], F: [760, 780]}]);
  const W = 1.04, H = 1.94;
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      S.quad([-6, 0, -4], [12, 0, 0], [0, 0, 6], [0, 1, 0], plainMat('#46546C', 0.22, 26, {n: 0.1, fr: 8}));
      S.quad([-6, 0, 2], [12, 0, 0], [0, 4.6, 0], [0, 0, -1], plainMat('#33445F', 0.05, 8, {n: 0.1, fr: 5}));
      PANE.forEach(({x}, i) => {
        S.grp(SLATE); S.bx([x - 0.6, 0, -0.16], [x + 0.6, 0.12, 0.3], 0.03);
        S.grp(plainMat('#1D2432', 0.55, 40)); S.box([x, 0.18 + H / 2 + 0.05, 0.05], [W / 2 + 0.07, H / 2 + 0.07, 0.045], 0.05);
        S.grp(STEEL); S.box([x + W / 2 + 0.075, 1.5, 0.05], [0.008, 0.16, 0.02], 0.004);
        const k = ez((f - T[i]) / 16);
        if (k > 0) beam(S, [x + 0.5, 5.4, 0.6], [x, 0.18 + H + 0.12, 0.05], {k, col: BEAM, m: CY, n: 6, ph: f * 0.02 + i * 0.3, size: 0.06});
      });
    }}>
      {PANE.map(({x, name}, i) => {
        const P = plate(c, [x - W / 2, 0.23 + H, -0.002]), t = f - T[i], on = ramp(f, T[i] + 4, 12);
        const bx = (u: number, v: number, w: number, h: number, col: string, k = 1) => <polygon points={P.q(u, v, w, h)} fill={col} opacity={k} />;
        return (
          <g key={name}>
            {bx(0, 0, 104, 194, '#0E2136')}{bx(0, 0, 104, 18, '#17375A')}
            <g opacity={on} fontFamily="Consolas, monospace" fontWeight={700}>
              <PText P={P} u={7} v={12.5} s={name} size={9.4} fill="#CFE4F7" />
              {i === 0 && cellRange(22).map((j) => { const a = 5 + 44 * Math.abs(Math.sin(j * 0.9 + f * 0.11) * Math.sin(j * 0.37 - f * 0.07)); return <g key={j}>{bx(8 + j * 4.1, 96 - a, 2.4, 2 * a, DOCU.cyan)}</g>; })}
              {i === 1 && cellRange(5).map((j) => { const k = ramp(f, T[1] + 8 + j * 9, 8), me = j % 2, w = 52 + 18 * rnd(j * 3.1); return <g key={j} opacity={k}>{bx(me ? 98 - w : 6, 28 + j * 31, w, 23, me ? '#1D7E96' : '#38536F')}<PText P={P} u={me ? 104 - w : 12} v={43 + j * 31} s={['ON MY WAY', '**** ****', 'CALL ME', '*** *****', 'OK, SEE YOU'][j].slice(0, 11)} size={7.6} fill="#F1F7FC" n={11} /></g>; })}
              {i === 2 && <>{bx(8, 46, 88, 44, '#1B3A5A')}{cellRange(6).map((j) => <PText key={j} P={P} u={15 + j * 13} v={75} s={t > 10 + j * 5 ? '#' : ' '} size={18} fill={DOCU.amber} n={1} />)}<PText P={P} u={22} v={112} s="ONE-TIME CODE" size={8.4} fill="#9DB9D4" n={13} /></>}
            </g>
          </g>
        );
      })}
      <Tag c={c} p={[0, 0.04, -0.9]} f={f} at={T[2] + 16} text="READABLE" col={DOCU.cyan} size={18} />
    </Stage>
  );
};

/* 8 · Hoa Kỳ và Mexico dưới cùng một luồng */
const TwoLands: Shot['C'] = ({f, end}) => {
  const t0 = wf(47, 'united') - 26, pour = ez((f - wf(47, 'pouring') + 10) / 30);
  const C: V3 = [0.3, -1.1, 0], R = 2.2, F = globeFr(-102, 20), sat = geoPt(C, F, R * 1.75, 66, -62);
  const o: Sat = {p: sat, F: aimFr(sub3(C, sat)), s: 0.44, t: f, open: 0.7, flow: 1, aim: C};
  const c = cutCam(f, end, [{at: t0, e: [[-1.8, 1.4, -7.6], [-0.9, 1.0, -7.0]], a: [[0.2, 0.55, 0], [0.2, 0.45, 0]], F: [610, 640]}]);
  const US = geoPt(C, F, R, 40, -98), MX = geoPt(C, F, R, 23, -102);
  const G = cellRange(18).map((i) => geoPt(C, F, R, 18 + 30 * rnd(i * 2.3 + 1), -118 + 34 * rnd(i * 4.7)));
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, R]} build={(S) => {
      globe(S, C, F, R, {lon: -100, k: 0});
      geoSat(S, o);
      if (pour > 0) G.forEach((g, i) => beam(S, satDish(o, 'tx'), g, {k: clamp(pour * 1.5 - i * 0.028), col: BEAM, m: CY, n: 4, ph: f * 0.017 + i * 0.21, size: 0.042, r: 0.006}));
    }}>
      <Glow c={c} p={US} r={1.1} col={DOCU.cyan} k={0.35} />
      <Point c={c} p={US} f={f} at={wf(47, 'united') - 4} dx={-190} dy={-40} text="UNITED STATES" col={DOCU.cyan} />
      <Point c={c} p={MX} f={f} at={wf(47, 'mexico') - 4} dx={-170} dy={60} text="MEXICO" col={DOCU.amber} />
    </Stage>
  );
};

/* 9 · hàng không: hai góc máy, chùm sóng vào vòm lưng */
const jetAt = (cuts: Parameters<typeof cutCam>[2], yaw: number, keyAz: number, over: (o: {f: number; c: ReturnType<typeof cutCam>; dome: V3}) => React.ReactNode): Shot['C'] => {
  const JetView: Shot['C'] = ({f, end}) => {
    const c = cutCam(f, end, cuts), {p, F, dome} = cruise(f), sky: V3 = [6, 20, 12];
    const w = world('highAlt', c, f, {yaw, keyAz, keyEl: 38});
    return (
      <Stage f={f} c={c} w={w} build={(S) => { cruiseSky(S, w, p, F); jet(S, p, F, 1); }}>
        <Path3 c={c} pts={[sky, dome]} col={BEAM} w={5} />
        {cellRange(20).map((i) => { const u = ((i / 20 + f * 0.015) % 1) * 0.99; return <Path3 key={i} c={c} pts={[mix3(sky, dome, u), mix3(sky, dome, u + 0.007)]} col={DOCU.cyan} w={11} />; })}
        <Glow c={c} p={dome} r={0.55} col={DOCU.cyan} k={0.7} />
        {over({f, c, dome})}
      </Stage>
    );
  };
  return JetView;
};
const JetA = jetAt([
  {at: at(48), e: [[5.6, 1.5, -4.6], [4.4, 1.0, -4.9]], a: [[0.2, 0.35, 0], [0.2, 0.35, 0]], F: [640, 660]},
  {at: wf(49, 'rely') - 6, e: [[-3.6, 2.5, -3.4], [-2.6, 2.1, -3.7]], a: [[-0.1, 0.25, 0], [-0.05, 0.25, 0]], F: [600, 620]},
], 16, 118, ({f, c, dome}) => <Point c={c} p={dome} f={f} at={wf(49, 'satellites') - 4} dx={120} dy={-66} text="SATELLITE DOME" col={DOCU.cyan} />);
const JetB = jetAt([{at: wf(49, 'cabin') - 8, e: [[-1.5, 0.35, -2.7], [0.6, 0.35, -2.8]], a: [[-0.4, 0.12, 0], [0.4, 0.1, 0]], F: [600, 620]}], 62, -70,
  ({f, c}) => <>
    <Tag c={c} p={[0, -0.32, -0.2]} f={f} at={wf(49, 'internet') - 6} out={wf(49, 'without') - 6} text="CABIN INTERNET" col={DOCU.cyan} size={18} />
    <HudLock f={f} at={wf(49, 'without')} openAt={wf(49, 'single')} x={760} y={150} s={1.5} />
    <Chip f={f} at={wf(49, 'single')} x={760} y={246} text="LEFT OPEN" col={GRED} />
  </>);

/* 10 · chảo bắt sóng máy bay cách hàng nghìn dặm */
const FarJet: Shot['C'] = ({f, end}) => {
  const C: V3 = [0, -2.3, 0], R = 3, F = globeFr(-88, 16), t0 = wf(50, 'internal') - 10;
  const c = cutCam(f, end, [{at: t0, e: [[1.4, 1.6, -7.8], [-0.6, 1.3, -7.4]], a: [[0, 0.35, 0], [0, 0.3, 0]], F: [610, 630]}]);
  const sat = geoPt(C, F, R * 1.5, 66, -86), o: Sat = {p: sat, F: aimFr(sub3(C, sat)), s: 0.4, t: f, open: 0.6, flow: 1, aim: C};
  const SD = geoPt(C, F, R, 32.7, -117.2), J = geoPt(C, F, R * 1.03, 38 + (f - t0) * 0.02, -52 - (f - t0) * 0.02);
  const arc = cellRange(31).map((i) => geoPt(C, F, R * 1.015, lerp(32.7, 38, i / 30) + 5 * Math.sin((Math.PI * i) / 30), lerp(-117.2, -52, i / 30)));
  const k = ez((f - t0) / 34), far = ez((f - wf(50, 'thousands') + 10) / 34);
  return (
    <Stage f={f} c={c} kind="space" atmo={[C, R]} build={(S) => {
      globe(S, C, F, R, {lon: -90, k: 0});
      geoSat(S, o);
      jet(S, add3(J, [0, 0.05, 0]), yawFr(-80), 0.13);
      beam(S, satDish(o, 'tx'), J, {k, col: BEAM, m: CY, n: 8, ph: f * 0.017, size: 0.06});
      beam(S, satDish(o, 'tx'), SD, {k, col: BEAM, m: CY, n: 8, ph: f * 0.017, size: 0.06});
    }}>
      <Cone c={c} from={satDish(o, 'tx')} ring={footRing(C, sub3(sat, C), R, k)} k={0.4 * k} />
      {far > 0 && <Halo c={c} pts={arc.slice(0, 2 + Math.floor(29 * far))} C={C} R={R} col={DOCU.amber} w={3} />}
      <Pin c={c} p={SD} f={f} at={t0 + 8} text="ROOFTOP" col={DOCU.cyan} dx={-40} />
      <Pin c={c} p={J} f={f} at={t0 + 16} text="JET" col={DOCU.amber} dx={40} />
      <Chip f={f} at={wf(50, 'thousands')} x={480} y={478} text="THOUSANDS OF MILES" />
    </Stage>
  );
};
/** chảo trên sân thượng, góc máy và màn trời đổi theo cảnh */
const dishShot = (mode: 'dusk' | 'night' | 'day', cuts: Parameters<typeof cutCam>[2], rigOf: (f: number) => Rig, amber: boolean, over: (o: {f: number; c: ReturnType<typeof cutCam>; dish: V3; end: number}) => React.ReactNode): Shot['C'] => {
  const DishView: Shot['C'] = ({f, end}) => {
    const c = cutCam(f, end, cuts), rig = rigOf(f), P = rigPts(rig);
    return (
      <RoofStage f={f} c={c} mode={mode} build={(S) => {
        rigB(S, rig);
        beam(S, add3(P.dish, P.B.f, 10), P.lnb, {k: 1, col: amber ? '#C9811C' : BEAM, m: amber ? AM : CY, n: 18, ph: f * 0.015, size: 0.06});
      }}>
        <Glow c={c} p={P.lnb} r={0.8} col={amber ? DOCU.amber : DOCU.cyan} k={0.55} />
        <Motes c={c} f={f} box={[[-3, 0.2, -1], [3, 3, 3]]} n={12} k={0.3} col="#CFE6FF" wind={0.01} />
        {over({f, c, dish: P.lnb, end})}
      </RoofStage>
    );
  };
  return DishView;
};
const CatchJet = dishShot('dusk', [{at: at(50), e: [[-2.9, 0.75, -1.9], [-2.2, 1.0, -2.3]], a: [[0.15, 1.75, 0.9], [0.1, 1.7, 0.9]], F: [600, 620]}],
  () => ({p: RIG0, az: 214, el: 40, s: 1.3}), false,
  ({f, c, dish}) => <Point c={c} p={dish} f={f} at={wf(50, 'web') - 4} dx={-120} dy={-70} text="WEB BROWSING" col={DOCU.cyan} />);

/* phòng lab: hai người đào sâu vào liên kết doanh nghiệp */
const LabDeep: Shot['C'] = ({f, end}) => {
  const t0 = at(51), c = cutCam(f, end, [
    {at: t0, e: [[-2.9, 2.3, -2.7], [-2.1, 2.0, -2.3]], a: [[0, 1.3, 2.2], [0, 1.35, 2.2]], F: [600, 620]},
    {at: wf(51, 'findings') - 6, e: [[-0.7, 1.8, -1.4], [-0.3, 1.75, -0.9]], a: [[0, 1.5, 2.3], [0, 1.52, 2.3]], F: [640, 670]},
  ]);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => { labSet(S, f, 0.7); crew(S, f, 0); }}
      over={{scr: <Screen c={c} f={f} mode="text" k={1} scroll={26 - (f - t0) * 0.05} />}}>
      <Glow c={c} p={[0, 1.6, 2.1]} r={1.8} ry={1} col={DOCU.cyan} k={0.3} />
      <Chip f={f} at={wf(51, 'corporate') - 4} out={wf(51, 'findings') - 10} x={480} y={478} text="CORPORATE + INDUSTRIAL" col={DOCU.amber} />
    </Stage>
  );
};

/* 11 · cây ATM: góc nhìn từ vỉa hè bên kia */
const Atm: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: at(52), e: [[3.6, 2.4, -4.6], [2.5, 1.8, -4.1]], a: [[0.3, 1.35, 0.2], [0.3, 1.3, 0.2]], F: [600, 620]},
    {at: wf(52, 'tied') - 4, e: [[-1.5, 1.5, -2.5], [-1.05, 1.4, -2.2]], a: [[-0.1, 1.25, 0], [-0.1, 1.2, 0]], F: [600, 620]},
  ]);
  const w = world('cityNight', c, f, {yaw: 30, fd: 60, keyAz: 205, keyEl: 42, extra: [{p: [-0.15, 1.5, -1.4], c: [0.12, 0.42, 0.5], r: 3.2}]}), d: V3 = [0.95, 2.45, 0.5];
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      plain(S, w, 0, cityG(1.7, 3.2));
      blocks(S, w, 3.6, {lit: 0.55, low: 1.35});
      lamps(S, w, 1.62, [-7.2, -3.4, 0.4, 4.2, 8], 2.3);
      atm(S, [-0.15, 0, 0], 1.1, f);
      S.grp(STEEL); S.cyl([0.95, 0, 0.6], 2.42, 0.035);
      reflector(S, d, aimFr([0.42, 0.88, -0.28]), 0.42);
      S.grp(AM, {cast: false, ao: 0}); S.chain([[0.95, 2.1, 0.55], [0.95, 0.05, 0.5], [0.3, 0.05, 0.4]], [0.014]);
      beam(S, d, [2.6, 6, -0.6], {k: ez((f - at(52)) / 24), col: '#C9811C', m: AM, n: 9, ph: f * 0.018, size: 0.06});
    }}>
      <Glow c={c} p={[-0.15, 1.35, -0.3]} r={0.8} col={DOCU.cyan} k={0.35} />
      <Point c={c} p={[-0.1, 1.55, -0.32]} f={f} at={wf(52, 'cash') - 4} dx={130} dy={-70} text="CASH MACHINE" col={DOCU.cyan} />
    </Stage>
  );
};
/* 12 · bán lẻ */
const Retail: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: 12950, e: [[13.4, 3.1, -5.6], [12.4, 2.4, -4.9]], a: [[9.2, 0.45, 0.8], [9.3, 0.5, 1.0]], F: [620, 650]}]);
  const w = world('suburb', c, f, {yaw: -40, fd: 46, keyAz: 212, keyEl: 40}), d: V3 = [RO[0] + 0.75, STORE.H + 0.42, RO[2] + 0.75];
  const g = storeSign(RO), P = plate(c, g.o);
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      town(S, w, c, {t: f, far: 60, near: 13, hole: {x0: 0.7, x1: 18.3, z0: -6.3, z1: 6.3, g: lotGround}});
      retail(S, w);
      car(S, [RO[0] + lerp(3.4, 1.7, (f - 12950) / 110), 0, RO[2] - 1.22], 0.58, '#2E5C8A', yawFr(-90), undefined, 'suv');
      S.grp(STEEL); S.cyl([d[0], STORE.H - 0.05, d[2] + 0.04], 0.45, 0.025);
      reflector(S, d, aimFr([0.3, 0.9, 0.1]), 0.42);
      beam(S, [d[0] + 2.2, 6.5, d[2] + 1.6], d, {k: 1, col: BEAM, m: CY, n: 10, ph: f * 0.018, size: 0.06});
    }}>
      <g fontFamily="Arial, sans-serif" fontWeight={700}><PText P={P} u={10} v={20.5} s="RETAIL CENTER" size={14} fill="#F4F7FA" n={13} /></g>
      <Point c={c} p={d} f={f} at={wf(52, 'inventory') - 6} dx={-110} dy={-50} text="INVENTORY" col={DOCU.cyan} />
    </Stage>
  );
};
/* 13 · đường ống */
const Pipe: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: 13040, e: [[-3.6, 1.2, -4.0], [-2.6, 1.35, -4.0]], a: [[0.1, 0.95, 0.2], [0.1, 0.95, 0.2]], F: [780, 820]},
  ]);
  const w = world('desert', c, f, {yaw: -18, fd: 70, keyAz: 214, keyEl: 34}), d: V3 = [0.95, 1.62, 0.55];
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      desertSet(S, w, false);
      pipeline(S, [0, 0, 0.1], 0.82, ez((f - wf(52, 'maintenance')) / 50));
      S.grp(STEEL); S.cyl([0.95, 0, 0.6], 1.5, 0.03);
      reflector(S, d, aimFr([0.42, 0.88, -0.28]), 0.42);
      beam(S, [2.9, 6, -1.2], d, {k: 1, col: BEAM, m: CY, n: 10, ph: f * 0.018, size: 0.06});
    }}>
      <Glow c={c} p={d} r={0.5} col={DOCU.cyan} k={0.6} />
      <Leader c={c} p={[0, 1.0, -0.1]} f={f} at={wf(52, 'oil') - 12} to={[300, 120]} text="OIL + GAS" col={DOCU.amber} />
    </Stage>
  );
};

/* 14 · chiếc chảo ~$800, rồi tàu hải quân hai nước */
const Dish800 = dishShot('night', [{at: at(53), e: [[1.0, 0.55, -2.5], [1.9, 0.9, -2.5]], a: [[-0.1, 1.55, 0.9], [-0.1, 1.55, 0.9]], F: [560, 580]}],
  (f) => ({p: RIG0, az: 160 + 30 * ez((f - at(53)) / 90), el: 34, s: 1.25}), false,
  ({f}) => <Counter f={f} at={wf(53, '$800') - 8} x={76} y={120} to={800} dur={26} pre="~$" small="OFF-THE-SHELF RIG" size={78} anchor="start" />);
const Navy: Shot['C'] = ({f, end}) => {
  const both = wf(53, 'vessels') + 14;
  const c = cutCam(f, end, [
    {at: 13310, e: [[5.4, 2.2, -4.4], [4.4, 1.6, -4.2]], a: [[0.2, 0.8, 0], [0.2, 0.8, 0]], F: [840, 880]},
    {at: both, e: [[-5.2, 2.4, -5.4], [-4.2, 2.1, -5.6]], a: [[0.6, 0.8, 2.6], [0.6, 0.8, 2.6]], F: [680, 700]},
  ]);
  const w = world('oceanDusk', c, f, {yaw: f < both ? 30 : -30, keyAz: 205, keyEl: 34}), S2: V3 = [1.2, 0, 7.6];
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      plain(S, w, 0, seaG(w, {sc: 2.2, foam: SHIP_FOAM, wake: {x: -2.3, z: 0, dx: 1, dz: 0, w: 0.34, len: 24, lead: 4.4}}));
      warship(S, [0, 0, 0], 1, f);
      beam(S, [1.8, 7.5, 1.6], SHIP_DOME, {k: 1, col: BEAM, m: CY, n: 11, ph: f * 0.015, size: 0.07});
      if (f >= both) { warship(S, S2, 1, f + 40); beam(S, [3.4, 9, 9.4], add3(S2, SHIP_DOME), {k: 1, col: BEAM, m: CY, n: 11, ph: f * 0.015, size: 0.09}); }
    }}>
      <Glow c={c} p={SHIP_DOME} r={0.7} col={DOCU.cyan} k={0.6} />
      <Point c={c} p={SHIP_DOME} f={f} at={wf(53, 'tracking') - 4} out={both - 8} dx={-130} dy={-50} text="TRACKING DATA" col={DOCU.cyan} />
      <Tag c={c} p={[0, 0.02, -1.1]} f={f} at={wf(53, 'united') - 4} text="UNITED STATES" col={DOCU.cyan} />
      <Tag c={c} p={add3(S2, [0, 0.02, -1])} f={f} at={wf(53, 'mexico') - 6} text="MEXICO" col={DOCU.amber} />
    </Stage>
  );
};

/* 15 · cùng một vệ tinh chở hai loại dữ liệu */
const SameSat: Shot['C'] = ({f, end}) => {
  const o: Sat = {p: [0, 0.75, 0], F: aimFr([0.25, -0.82, -0.5]), s: 0.85, t: f, open: 1, flow: 1};
  const c = cutCam(f, end, [{at: at(54), e: [[3.8, 2.2, -5.4], [2.5, 1.6, -5.8]], a: [[0, 0.1, 0], [0, 0, 0]], F: [600, 610]}]);
  const T = satDish(o, 'tx'), A: V3 = [-2.0, -2.3, -0.6], B: V3 = [1.7, -2.3, -0.6], k = ez((f - at(54) - 20) / 34);
  return (
    <Stage f={f} c={c} kind="space" build={(S) => {
      geoSat(S, o);
      beam(S, T, A, {k, col: '#1E8F6B', m: plainMat('#5BE0A8', 0.4, 20), n: 8, ph: f * 0.016, size: 0.08});
      beam(S, T, B, {k, col: BEAM, m: CY, n: 8, ph: f * 0.016, size: 0.08});
    }}>
      <Glow c={c} p={T} r={1.1} col={DOCU.cyan} k={0.5} />
      <Tag c={c} p={mix3(T, A, 0.72)} f={f} at={wf(54, 'else') - 6} text="TV CHANNELS" col={GGREEN} />
      <Tag c={c} p={mix3(T, B, 0.72)} f={f} at={wf(54, 'same') - 6} text="INFRASTRUCTURE" col={DOCU.cyan} />
    </Stage>
  );
};
const ScanTv = dishShot('day', [
  {at: at(55), e: [[-3.4, 2.5, -3.6], [-2.6, 2.0, -3.4]], a: [[0, 1.7, 1], [0, 1.65, 1]], F: [620, 640]},
  {at: wf(55, 'checked') - 6, e: [[2.3, 1.0, -1.6], [2.0, 1.2, -1.9]], a: [[0.1, 1.7, 0.9], [0.1, 1.7, 0.9]], F: [580, 600]},
], (f) => ({p: RIG0, az: 150 + 60 * ez((f - at(55)) / 150), el: 42, s: 1.35}), true,
({f, c, dish}) => <Point c={c} p={dish} f={f} at={wf(55, 'television') - 6} dx={150} dy={-40} text="SATELLITE TV" col={DOCU.amber} />);

/* 16 · tường kênh trả phí: khoá sập từng ô */
const PIC = ['#C2573F', '#2E7F9E', '#3F8A57', '#B98A2F', '#6C5AA8', '#2F5FA0'];
const Channels: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: at(56), e: [[-3.7, 1.6, -5.2], [-1.6, 1.7, -6.2]], a: [[-0.4, 1.62, 0], [0, 1.6, 0]], F: [760, 790]},
  ]);
  const hit = wf(56, 'heavily') - 4, X = (i: number) => (i % 5) * 1.32 - 2.64, Y = (i: number) => 0.72 + Math.floor(i / 5) * 0.98;
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      S.quad([-7, 0, -5], [14, 0, 0], [0, 0, 6], [0, 1, 0], plainMat('#3D4A62', 0.3, 30, {n: 0.1, fr: 7}));
      S.quad([-7, 0, 0.8], [14, 0, 0], [0, 5, 0], [0, 0, -1], plainMat('#2E3D57', 0.04, 8, {n: 0.1, fr: 5}));
      cellRange(15).forEach((i) => {
        S.grp(DARK); S.box([X(i), Y(i), 0.1], [0.61, 0.38, 0.06], 0.02);
        const lit = f < hit + (i % 5) * 4 + Math.floor(i / 5) * 3, col = hx(PIC[(i * 5 + 2) % 6]);
        S.quad([X(i) - 0.575, Y(i) - 0.335, 0.036], [1.15, 0, 0], [0, 0.67, 0], [0, 0, -1], (h) => {
          const u = h.u ?? 0, v = h.v ?? 0;
          if (lit) { setc(h, col); mulc(h, 0.55 + 0.6 * v + 0.35 * n3(u * 4 + f * 0.05 + i * 7, v * 4, i)); if (v < 0.36 + 0.12 * Math.sin(u * 5 + i + f * 0.03)) mulc(h, 0.5); }
          else { setc(h, hx('#18314A')); mulc(h, 0.7 + 0.6 * rnd(Math.floor(u * 26) * 3.1 + Math.floor(v * 15) * 7.7 + Math.floor(f / 3) * 1.3 + i)); }
          h.em = 0.85;
        }, {ao: false});
      });
    }}>
      {cellRange(15).map((i) => { const q = pj(c, [X(i), Y(i), 0.02]); return <HudLock key={i} f={f} at={hit + (i % 5) * 4 + Math.floor(i / 5) * 3} x={q[0]} y={q[1]} s={0.72} col={GGREEN} />; })}
      <Tag c={c} p={[0, 0.14, -0.4]} f={f} at={hit + 14} text="PAID TV: LOCKED" col={GGREEN} size={19} />
    </Stage>
  );
};

/* 17 · nhà nào cũng gắn chảo rẻ, truyền hình đổ tiền khoá kênh */
const CheapDishes: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(57), e: [[-4.6, 2.5, -4.4], [-2.9, 1.7, -3.9]], a: [[-0.9, 0.6, 1.2], [-0.8, 0.6, 1.2]], F: [600, 630]}]);
  const w = world('suburb', c, f, {yaw: 62, fd: 46, keyAz: 208, keyEl: 34, cover: 0.55}), D: V3[] = [[-2.5, 0, 0.35], [-0.95, 0, 0.6], [0.5, 0, 0.3]];
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      suburbSet(S, w, {lot: [1.32, 7.32, -9, 2.55], road: 3.6});
      cottage(S, w, [-2.5, 0, 2.5], 1.62, 0, 3, -1);
      cottage(S, w, [-0.2, 0, 2.55], 1.5, 2, 9, -1);
      tree(S, w, [-3.9, 0, 0.9], 0.27, 5); tree(S, w, [1.02, 0, 1.0], 0.17, 9);
      parked(S, [[0, 0.1, '#C24A47', 0], [2, 0.1, '#2E8B9E', 0], [4, 0.1, '#D7DFEA', 180]]);
      D.forEach((p, i) => {
        const k = springOut(clamp((f - wf(57, 'buy') + 10 - i * 7) / 18)); if (k <= 0.02) return;
        const d = vsat(S, p, azEl(22, 44), 0.2 * k, 0.4 * k);
        beam(S, add3(d, mul3(azEl(22, 44), 8)), d, {k: 1, col: '#C9811C', m: AM, n: 12, ph: f * 0.014 + i * 0.2, size: 0.05, r: 0.008});
      });
    }}>
      <Tag c={c} p={[-0.9, 0.02, -0.7]} f={f} at={wf(57, 'cheap') - 4} text="CHEAP DISHES" col={DOCU.amber} />
    </Stage>
  );
};
const LockTv: Shot['C'] = ({f, end}) => {
  const hit = wf(57, 'locking') - 2, c = cutCam(f, end, [{at: wf(57, 'free') - 6, e: [[2.9, 1.9, -4.3], [1.4, 1.5, -4.2]], a: [[0, 1.3, 0], [0, 1.25, 0]], F: [680, 710]}], 0.1 + 0.4 * Math.max(0, 1 - Math.abs(f - hit) / 6));
  const L = pj(c, [0, 1.27, -0.12]), k = ez((f - wf(57, 'invested')) / 40);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      S.quad([-5, 0, -4], [10, 0, 0], [0, 0, 5.2], [0, 1, 0], plainMat('#4A546A', 0.2, 26, {n: 0.1, fr: 7}));
      S.quad([-5, 0, 1.2], [10, 0, 0], [0, 4, 0], [0, 0, -1], plainMat('#3E5070', 0.04, 8, {n: 0.1, fr: 5}));
      tvSet(S, f, ramp(f, hit, 12));
      beam(S, [0.9, 5.2, 0.3], [0, 2.05, 0], {k: 1, col: '#C9811C', m: AM, n: 7, ph: f * 0.016, size: 0.07});
      // ba tầng vành khoá khép dần quanh màn hình
      cellRange(3).forEach((i) => {
        const q = clamp(k * 3 - i); if (q <= 0) return;
        S.grp(plainMat(['#3FA37C', '#4DBE90', '#6ADBAA'][i], 0.35, 30, {n: 0.08, fr: 14}));
        const x = 1.36 + i * 0.12 + 0.8 * (1 - ez(q)), y0 = 0.5 - i * 0.1, y1 = 2.09 + i * 0.12;
        for (const s of [-1, 1]) S.bx([Math.min(s * x, s * (x + 0.05)), Math.max(0.02, y0), -0.1 - i * 0.1], [Math.max(s * x, s * (x + 0.05)), y1, -0.03 - i * 0.1], 0.012);
        S.bx([-x - 0.05, y1 - 0.05, -0.1 - i * 0.1], [x + 0.05, y1, -0.03 - i * 0.1], 0.012);
      });
    }}>
      <Glow c={c} p={[0, 1.3, -0.2]} r={2} col={GGREEN} k={0.2} />
      <HudLock f={f} at={hit - 8} x={L[0]} y={L[1]} s={2.1} col={GGREEN} slam />
    </Stage>
  );
};

/* 18 · cao trào: TV khoá chặt, hạ tầng để ngỏ */
const Clear: Shot['C'] = ({f, end}) => {
  const T = [wf(58, 'telecom'), wf(58, 'banking'), wf(58, 'energy')], X = [0, -2.15, 2.15], vs = wf(58, 'completely') - 14;
  const c = cutCam(f, end, [
    {at: at(58), e: [[3.4, 1.0, -5.6], [0.6, 1.9, -7.0]], a: [[0.4, 1.25, 0], [0, 1.2, 0]], F: [650, 720]},
  ]);
  const w = world('field', c, f, {yaw: 44, fd: 70, keyAz: 208, keyEl: 30});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      fieldSet(S, w);
      for (const [x, z] of [[2.9, 6], [3.8, 13], [4.8, 21]]) pylon(S, [x, 0, z], 1.15);
      cellTower(S, [X[0], 0, 0.3], 0.58, f);
      mountainBank(S, w, [X[1], 0, 0], 0.52, false, false);
      pylon(S, [X[2], 0, 0.2], 0.95);
      X.forEach((x, i) => { const k = ez((f - T[i]) / 20); if (k > 0) beam(S, [x, [2.05, 0.95, 1.8][i], 0.2], [x + 0.9, 6.5, 1.4], {k, col: '#B8402F', m: RD, n: 8, ph: f * 0.017, size: 0.06}); });
    }}>
      <BankSign c={c} p={[X[1], 0, 0]} s={0.52} />
      {['TELECOM', 'BANKING', 'ENERGY'].map((t, i) => <Tag key={t} c={c} p={[X[i], 0.02, -0.72]} f={f} at={T[i]} out={vs - 8} text={t} col={DOCU.cyan} />)}
      {X.map((x, i) => { const q = pj(c, [x, 2.7, -0.2]); return <HudLock key={x} f={f} at={T[i]} openAt={wf(58, 'broadcasting') + i * 6} x={q[0]} y={Math.max(76, q[1])} s={1.1} />; })}
      <Versus f={f} at={vs} at2={wf(58, 'clear') - 6} y={446} />
    </Stage>
  );
};

const N = (a: string, b: string) => ({k: 'node' as const, a, b, pre: 14, len: 36});
const SHOTS: Shot[] = [
  {at: P3.from, C: Title},
  {at: at(43), fade: 10, C: Scale},
  {at: at(44), tr: {k: 'drop', no: 'EVIDENCE 03', value: '~50%', title: 'OPEN DATA LINKS', pre: 24}, C: Half},
  {at: at(45), C: Phone},
  {at: wf(46, 'beams') - 10, C: Backhaul},
  {at: at(47), C: RoofPair},
  {at: wf(47, 'calls') - 22, C: Panes},
  {at: wf(47, 'united') - 26, C: TwoLands},
  {at: at(48), tr: N('MOBILE NETWORKS', 'AVIATION'), C: JetA},
  {at: wf(49, 'cabin') - 8, C: JetB},
  {at: at(50), C: CatchJet},
  {at: wf(50, 'internal') - 10, C: FarJet},
  {at: at(51), tr: {k: 'tile', labels: ['TELECOM', 'AVIATION', 'INDUSTRY']}, C: LabDeep},
  {at: at(52), C: Atm},
  {at: 12966, tr: N('CASH MACHINE', 'RETAIL'), C: Retail},
  {at: 13052, tr: N('RETAIL', 'PIPELINE'), C: Pipe},
  {at: at(53), C: Dish800},
  {at: 13328, tr: N('ROOFTOP DISH', 'NAVAL VESSEL'), C: Navy},
  {at: at(54), hold: {at: 13587, len: 17, text: 'NOW COMPARE'}, C: SameSat},
  {at: at(55), C: ScanTv},
  {at: at(56), C: Channels},
  {at: at(57), C: CheapDishes},
  {at: wf(57, 'free') - 6, C: LockTv},
  {at: at(58), C: Clear},
];
export const Act3Exposure: React.FC<{f: number}> = ({f}) => <Timeline f={f} end={P3.to} shots={SHOTS} />;
