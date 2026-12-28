/** BẢN DỌC 1080×1920 (viewBox 540×960): bố cục máy quay riêng cho khung dọc, phụ đề động theo mốc từng từ của giọng gốc */
import React from 'react';
import {AbsoluteFill, Html5Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {plain, world} from './Ep01World';
import {blocks, cityG, fieldSet, lamps} from './Ep01Land';
import {RIGGER_S, RoofStage, clampSet, rigB, rigger, tabletter, wrench, wrenchAt} from './Ep01Roof';
import {clothMat, gripDiag, povHand, sleeve} from '../core/CoreBody';
import {COND, DOCU, Glow} from '../core/CoreKit';
import {add3, clamp, ez, f1, f2, lerp, mul3, nrm3, pj, ramp, sub3, type V3} from '../core/CoreEng';
import {easeOutExpo, springOut} from '../rules/motionTokens';
import {
  AM, CY, Cone, Path3, SENT, STEEL, Stage, aimFr, atm, beam, cellTower, cruise, cruiseSky, cutCam, footRing, geoPt, globe, globeFr, jet,
  pylon, rain, reflector, rigPts, roofRig, tvSet, wf, yawFr, type Rig,
} from './Ep01Assets';
import {OS} from './Ep01Forensic';
import {car} from './Ep01Fleet';
import {BankSign, mountainBank} from './Ep01Bank';
import {SAT_FR, geoSat, linkPair, satDish, satSpot, type Sat} from './Ep01Sat';
import {Chip, Counter, GGREEN, GRED, HudLock, Leader, QMark, Versus} from './Ep01Guide';
import {Ep01Sfx} from './Ep01Sfx';
import {BGM, FROM, PAUSE, SEGS, SHORT_CUES, bgmGain} from './Ep01ShortData';

type C = React.FC<{f: number; end: number}>;
const CYV = 432;
/** máy quay dọc: tâm ngắm hơi cao hơn giữa khung để chừa chỗ cho phụ đề */
const vcam = (...a: Parameters<typeof cutCam>) => ({...cutCam(...a), cx: 270, cy: CYV});
const RIG: Rig = {p: [0.2, 0, 1], az: 150, el: 38, s: 1.35};

/* A1 · cờ lê siết bu-lông */
const Wrench: C = ({f, end}) => {
  const W = wrenchAt(RIG, f, 6), [bx, by, bz] = W.b;
  const c = vcam(f, end, [{at: 0, e: [[bx - 0.36, by + 0.12, bz - 0.78], [bx - 0.24, by + 0.05, bz - 0.64]], a: [[bx, by - 0.02, bz], [bx, by - 0.03, bz]], F: [720, 760]}], 0.1 + 0.05 * W.q.load);
  return (
    <RoofStage f={f} c={c} build={(S) => {
      roofRig(S, RIG);
      clampSet(S, RIG, 0, -W.q.bolt);
      wrench(S, W.c, [0, 0, 1], W.d);
      const g = W.grip(0.185), d = nrm3([0.96, 0.2 - 0.3 * W.d[0], 0.06]);
      const h = gripDiag(g, mul3(W.d, -1), d, [0, 0.05, -1], 1, 0.0095, {s: 1, thumbA: 0.05}), el = add3(h.w, [-0.25, -0.12, -0.05]);
      povHand(S, {...h, el});
      sleeve(S, h.w, el, {mat: clothMat('#D9A05A', {rib: 1, seed: 4}), from: 0.22, r: 0.047});
    }}>
      <Counter f={f} at={14} x={270} y={176} to={800} pre="$" small="ROOFTOP RIG" size={104} anchor="middle" dur={20} col={DOCU.amber} />
    </RoofStage>
  );
};
/* A2 · chảo ngẩng lên trời */
const DishUp: C = ({f, end}) => {
  const k = ez((f - 92) / 56), rig: Rig = {...RIG, az: lerp(158, 34, k), el: lerp(14, 54, k)};
  const c = vcam(f, end, [{at: 84, e: [[-1.5, 0.55, -2.0], [-1.1, 0.5, -2.3]], a: [[0.2, 1.75, 1], [0.35, 2.35, 1.1]], F: [560, 540]}]);
  return (
    <RoofStage f={f} c={c} build={(S) => rigB(S, rig)}>
      <Glow c={c} p={rigPts(rig).lnb} r={0.7} col={DOCU.cyan} k={0.6 * k} />
    </RoofStage>
  );
};
/* A3 · hai nhà nghiên cứu trên sân thượng */
const Crew: C = ({f, end}) => {
  const rig: Rig = {p: RIG.p, az: 146, el: 24, s: RIGGER_S, tri: true};
  const c = vcam(f, end, [{at: 190, e: [[-2.5, 1.95, -3.3], [-1.8, 1.7, -2.9]], a: [[0.45, 1.05, 1.2], [0.45, 1.1, 1.2]], F: [800, 860]}]);
  return (
    <RoofStage f={f} c={c} build={(S) => {
      roofRig(S, rig);
      rigger(S, f, rig, {t0: 190});
      tabletter(S, f, {p: [1.35, 0, 1.3], deg: -48});
    }}>
      <QMark f={f} at={240} x={270} y={170} size={130} />
    </RoofStage>
  );
};
/* B · không phá mật khẩu nào */
const NoPw: C = ({f, end}) => {
  const c = vcam(f, end, [{at: 1406, e: [[-1.0, 1.0, -5.2], [0.3, 0.9, -4.7]], a: [[0.1, 0.5, 0], [0.05, 0.5, 0]], F: [600, 630]}]);
  const kk = ez((f - 1428) / 20);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      roofRig(S, {p: [0.1, -2.4, 0], az: 158, el: 44, s: 1.7});
      if (kk > 0) rain(S, [-1.9, -0.4, -1.6], [2.1, 4.4, 1.4], Math.round(30 * kk), f * 0.022, CY, [0.12, -1, 0.1], 0.4, 0.012);
    }}>
      <Glow c={c} p={[0.1, -0.5, 0]} r={1.6} col={DOCU.cyan} k={0.5 * kk} />
      <HudLock f={f} at={1400} openAt={1426} x={270} y={352} s={2} />
      <Counter f={f} at={1462} x={270} y={190} to={0} from={39} dur={16} small="PASSWORDS CRACKED" size={120} anchor="middle" col={DOCU.cyan} />
    </Stage>
  );
};
/* C · một nửa luồng, một phần ba hành tinh */
const Third: C = ({f, end}) => {
  const k = easeOutExpo(clamp((f - 1524) / 60)), F = globeFr(-86, 10), R = 1.75, C0: V3 = [0, -1.7, 0];
  const c = vcam(f, end, [{at: 1518, e: [[-3.6, 1.6, -8.4], [-2.4, 1.1, -8.4]], a: [[0, 0.1, 0], [0, 0.05, 0]], F: [800, 830]}]);
  const sat: V3 = [0.25, 2.05, -0.5], sub = sub3(sat, C0), o: Sat = {p: sat, F: aimFr(mul3(sub, -1), [0, 0, 1]), s: 0.4, t: f, aim: C0};
  return (
    <Stage f={f} c={c} kind="space" atmo={[C0, R]} build={(S) => {
      globe(S, C0, F, R);
      geoSat(S, o);
      linkPair(S, o, C0, R, geoPt(C0, F, R, 44, -70), f, k, 1.15);
    }}>
      <Cone c={c} from={satDish(o, 'tx')} ring={footRing(C0, sub, R, k)} k={0.8 * k} />
      <Counter f={f} at={1541} out={1604} x={270} y={150} pre="~" to={50} suf="%" small="UNENCRYPTED" size={112} anchor="middle" col={GRED} dur={26} />
      <Counter f={f} at={1612} x={270} y={150} pre="~1/" from={9} to={3} small="OF EARTH" size={112} anchor="middle" col={DOCU.sky} dur={14} />
      <HudLock f={f} at={1650} openAt={1685} x={270} y={556} s={1.35} />
    </Stage>
  );
};
/* D1 · bổ vỏ vệ tinh */
const Inside: C = ({f, end}) => {
  const open = f < 1732 ? 0 : easeOutExpo(clamp((f - 1732) / 40)), flow = clamp((f - 1752) / 44);
  const o = {p: [0, 0.3, 0] as V3, F: SAT_FR, s: 1, open, t: f, flow};
  const c = vcam(f, end, [
    {at: 1720, e: [[-2.4, 1.3, -5.6], [-1.1, 1.0, -5.4]], a: [[0, 0.35, 0], [0, 0.25, 0]], F: [560, 600]},
    {at: 1828, e: [[1.3, 0.8, -3.4], [0.5, 0.4, -3.5]], a: [[0, 0.3, 0], [0, 0.25, 0]], F: [600, 630]},
  ]);
  return (
    <Stage f={f} c={c} kind="space" build={(S) => geoSat(S, o)}>
      {f < 1828 && <Chip f={f} at={1734} x={270} y={150} text="INSIDE THE SATELLITE" col={DOCU.cyan} size={22} />}
      {f < 1828 && <Leader c={c} p={satSpot(o, 'in')} f={f} at={1756} to={[300, 238]} text="CALLS + TEXTS" col={DOCU.cyan} size={19} />}
      {f >= 1828 && <Leader c={c} p={satSpot(o, 'enc')} f={f} at={1838} to={[222, 170]} text="ENCRYPTION: OFF" col={GRED} size={22} />}
    </Stage>
  );
};
/* D2 · máy bay */
const Jet: C = ({f, end}) => {
  const c = vcam(f, end, [{at: 1880, e: [[4.4, 1.2, -5.6], [3.6, 1.5, -5.9]], a: [[0.1, 0.75, 0], [0.1, 0.8, 0]], F: [680, 730]}]);
  const {p, F, dome} = cruise(f), sky: V3 = [-3, 16, 9];
  const w = world('highAlt', c, f, {yaw: 14, keyAz: 120, keyEl: 40});
  return (
    <Stage f={f} c={c} w={w} build={(S) => { cruiseSky(S, w, p, F); jet(S, p, F, 1); }}>
      <Path3 c={c} pts={[sky, dome]} col="#1296B5" w={6} />
      {Array.from({length: 14}, (_, i) => { const u = ((i / 14 + f * 0.017) % 1) * 0.98; return <Path3 key={i} c={c} pts={[add3(sky, sub3(dome, sky), u), add3(sky, sub3(dome, sky), u + 0.01)]} col={DOCU.cyan} w={12} />; })}
      <Glow c={c} p={dome} r={0.55} col={DOCU.cyan} k={0.75} />
      <Chip f={f} at={1909} x={270} y={150} text="IN-FLIGHT WI-FI" col={DOCU.cyan} size={24} />
    </Stage>
  );
};
/* D3 · trụ ATM */
const Atm: C = ({f, end}) => {
  const c = vcam(f, end, [{at: 2037, e: [[-1.9, 1.75, -4.3], [-1.2, 1.5, -3.9]], a: [[0.15, 1.35, 0.1], [0.15, 1.3, 0.1]], F: [760, 800]}]);
  const d: V3 = [0.8, 2.45, 0.5];
  const w = world('cityNight', c, f, {yaw: 30, fd: 60, keyAz: 205, keyEl: 42, extra: [{p: [-0.15, 1.5, -1.4], c: [0.12, 0.42, 0.5], r: 3.2}]});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      plain(S, w, 0, cityG(1.7, 3.2));
      blocks(S, w, 3.6, {lit: 0.55, low: 1.35});
      lamps(S, w, 1.62, [-7.2, -3.4, 0.4, 4.2, 8], 2.3);
      car(S, [(f - 2037) * 0.035 - 1.8, 0, 2.05], 1.15, '#C24A47', yawFr(90));
      atm(S, [-0.15, 0, 0], 1.1, f);
      S.grp(STEEL);
      S.cyl([0.8, 0, 0.6], 2.42, 0.035);
      reflector(S, d, aimFr([0.42, 0.88, -0.28]), 0.42);
      S.grp(AM, {cast: false, ao: 0});
      S.chain([[0.8, 2.1, 0.55], [0.8, 0.05, 0.5], [0.3, 0.05, 0.4]], [0.014]);
      beam(S, [1.8, 6.5, -0.4], d, {k: ez((f - 2037) / 18), col: '#1296B5', m: CY, n: 9, ph: f * 0.018, size: 0.06});
    }}>
      <Glow c={c} p={[-0.15, 1.35, -0.3]} r={0.8} col={DOCU.cyan} k={0.35} />
      <Chip f={f} at={2066} x={270} y={150} text="BANK CASH MACHINES" col={GRED} size={24} />
    </Stage>
  );
};
/* E · truyền hình trả phí khoá chặt */
const Tv: C = ({f, end}) => {
  const hit = wf(10, 'locked') + 2;
  const c = vcam(f, end, [
    {at: 2700, e: [[-2.4, 1.9, -5.2], [-1.6, 1.6, -4.9]], a: [[0, 1.2, 0], [0, 1.25, 0]], F: [860, 890]},
    {at: 2850, e: [[1.7, 1.3, -4.6], [0.4, 1.3, -4.1]], a: [[0, 1.25, 0], [0, 1.25, 0]], F: [760, 800]},
  ], 0.1 + 0.5 * Math.max(0, 1 - Math.abs(f - hit) / 6));
  const L = pj(c, [0, 1.27, -0.12]);
  return (
    <Stage f={f} c={c} kind="studio" build={(S) => {
      S.quad([-5, 0, -5], [10, 0, 0], [0, 0, 6.2], [0, 1, 0], (h) => { h.r = 74; h.g = 84; h.b = 106; h.gl = 0.2; });
      S.quad([-5, 0, 1.2], [10, 0, 0], [0, 6, 0], [0, 0, -1], (h) => { h.r = 62; h.g = 80; h.b = 112; });
      tvSet(S, f, ramp(f, hit, 12));
    }}>
      <Glow c={c} p={[0, 1.3, -0.2]} r={2} col={f > hit ? DOCU.amber : '#7FD6A0'} k={0.22} />
      <Chip f={f} at={2787} x={270} y={160} text="PAID TV" sub={f > hit ? 'LOCKED' : 'MOVIES + LIVE SPORTS'} col={GGREEN} size={34} />
      <HudLock f={f} at={hit - 8} x={L[0]} y={L[1]} s={2.4} col={GGREEN} slam />
    </Stage>
  );
};
/* F · ba hạ tầng để ngỏ */
const Bank: C = ({f, end}) => {
  const c = vcam(f, end, [{at: 3026, e: [[-3.0, 1.25, -7.4], [-1.6, 1.1, -6.6]], a: [[0, 0.95, 0], [0, 0.95, 0]], F: [900, 940]}]);
  const w = world('alpine', c, f, {yaw: 30, fd: 70, keyAz: 208, keyEl: 34});
  return (
    <Stage f={f} c={c} w={w} build={(S) => { fieldSet(S, w); mountainBank(S, w, [0, 0, 0], 0.72, true, false); }}>
      <BankSign c={c} p={[0, 0, 0]} s={0.72} />
      <HudLock f={f} at={3078} openAt={3112} x={270} y={214} s={1.7} />
      <Chip f={f} at={3105} x={270} y={92} text="BANKS" col={GRED} size={34} />
    </Stage>
  );
};
const Mast: C = ({f, end}) => {
  const grid = f >= 3176;
  const c = vcam(f, end, [
    {at: 3130, e: [[-2.4, 0.6, -4.4], [-1.9, 0.7, -4.2]], a: [[0, 1.75, 0.3], [0, 1.85, 0.3]], F: [540, 560]},
    {at: 3176, e: [[2.5, 0.7, -5.0], [2.0, 0.8, -4.7]], a: [[0.3, 1.7, 1], [0.3, 1.75, 1]], F: [540, 560]},
  ]);
  const w = world('field', c, f, {yaw: 44, fd: 70, keyAz: 208, keyEl: 36});
  return (
    <Stage f={f} c={c} w={w} build={(S) => {
      fieldSet(S, w);
      if (grid) for (const [x, z] of [[0, 0.2], [0.9, 7], [1.9, 15], [3.1, 24]]) pylon(S, [x, 0, z], 1.1);
      else cellTower(S, [0, 0, 0.3], 0.8, f);
      rain(S, [-2.4, 0, -0.6], [2.4, 6, 3], 12, f * 0.012, CY, [-0.12, -1, 0], 0.2, 0.01);
    }}>
      {!grid && <HudLock f={f} at={3132} openAt={3150} x={270} y={214} s={1.7} />}
      {!grid && <Chip f={f} at={3134} x={270} y={92} text="PHONE NETWORKS" col={GRED} size={30} />}
      {grid && <HudLock f={f} at={3178} openAt={3196} x={270} y={214} s={1.7} />}
      {grid && <Chip f={f} at={3180} x={270} y={92} text="ENERGY GRID" col={GRED} size={32} />}
    </Stage>
  );
};
const Open: C = ({f, end}) => {
  const c = vcam(f, end, [{at: 3220, e: [[-1.3, 0.9, -6.0], [0.2, 0.7, -5.6]], a: [[0, 0.75, 0], [0, 0.75, 0]], F: [600, 620]}]);
  const o = {p: [0, 1.4, 0] as V3, F: SAT_FR, s: 0.62, open: 0.85, t: f, flow: 1};
  const X: V3[] = [[-1.5, -1.9, 0], [0, -2.2, 0], [1.5, -1.9, 0]];
  return (
    <Stage f={f} c={c} kind="space" build={(S) => {
      geoSat(S, o);
      X.forEach((p, i) => beam(S, satDish(o, 'tx'), p, {k: ez((f - 3222 - i * 5) / 20), col: '#1296B5', m: CY, n: 8, ph: f * 0.016 + i * 0.3, size: 0.06}));
    }}>
      <HudLock f={f} at={3222} openAt={3282} x={270} y={572} s={1.6} slam />
      <Versus f={f} at={3222} at2={3262} x={270} y={136} w={480} />
    </Stage>
  );
};
/* G · một chiếc chảo, một sân thượng, một người ngước nhìn */
const LookUp: C = ({f, end}) => {
  const up = ez((f - 19800) / 60);
  const c = vcam(f, end, [
    {at: 19662, e: [[-1.7, 0.6, -2.0], [-1.3, 0.75, -2.3]], a: [[0.1, 1.7, 1], [0.1, 1.9, 1]], F: [560, 560]},
    {at: 19756, e: [[1.9, 1.5, -3.6], [1.2, 1.0, -4.6]], a: [[-0.3, 1.4, 1], [-0.2, 2.1, 1.6]], F: [720, 760]},
  ]);
  const rig: Rig = {p: [0, 0, 1], az: 28, el: 50, s: 1.0};
  return (
    <RoofStage f={f} c={c} mode="night" build={(S) => {
      rigB(S, rig);
      if (f >= 19756) tabletter(S, f, {p: [-1.0, 0, 1.2], deg: 150, gaze: up > 0 ? [lerp(-0.9, 0.4, up), lerp(1.1, 12, up), lerp(1.6, 7, up)] : undefined});
      if (up > 0) rain(S, [-6, 0.6, 2.5], [6, 13, 20], Math.round(44 * up), f * 0.009, CY, [-0.22, -1, -0.12], 0.5, 0.02);
    }}>
      <Glow c={c} p={[1, 11, 16]} r={11} col={DOCU.cyan} k={0.34 * up} />
      <Counter f={f} at={19709} out={19752} x={270} y={176} to={800} pre="$" small="DISH" size={104} anchor="middle" dur={16} col={DOCU.amber} />
    </RoofStage>
  );
};

/* ───────────── phụ đề động ───────────── */
type W = {t: string; a: number; b: number};
/** gộp từ thành cụm tối đa 3 từ / 16 ký tự, ngắt ở dấu câu; mốc theo frame của bản dọc */
const LINES: W[][] = SEGS.flatMap((g, i) => {
  const ws: W[] = [];
  for (const q of SENT[g.s].words) {
    if (q.f < g.src || q.f >= g.src + g.len) continue;
    const a = FROM[i] + q.f - g.src, l = ws[ws.length - 1];
    if (q.w.startsWith('-') && l) { l.t += q.w; continue; }
    if (l) l.b = a;
    ws.push({t: q.w, a, b: FROM[i] + g.len});
  }
  const out: W[][] = [];
  for (const q of ws) {
    const l = out[out.length - 1], p = l?.[l.length - 1];
    if (!l || l.length === 3 || /[.,]$/.test(p.t) || [...l, q].map((x) => x.t).join(' ').length > 16) out.push([q]); else l.push(q);
  }
  return out;
});
const Captions: React.FC<{f: number}> = ({f}) => {
  const i = LINES.findIndex((l, j) => f >= l[0].a - 1 && f < Math.min(l[l.length - 1].b, l[l.length - 1].a + 34, LINES[j + 1] ? LINES[j + 1][0].a - 1 : 1e9));
  if (i < 0) return null;
  const l = LINES[i], k = 0.82 + 0.18 * springOut(clamp((f - l[0].a + 3) / 9));
  const txt = (own: boolean) => l.map((w, j) => <tspan key={j} fill={own && f >= w.a - 1 && (j === l.length - 1 || f < l[j + 1].a - 1) ? '#FFC24B' : '#FFFFFF'}>{(j ? ' ' : '') + w.t.replace(/[.,]$/, '').toUpperCase()}</tspan>);
  const P = {textAnchor: 'middle' as const, fontFamily: COND, fontSize: 60, fontWeight: 400, letterSpacing: 0.6};
  return (
    <g transform={`translate(270 716) scale(${f2(k)})`}>
      <text {...P} stroke="#070C18" strokeWidth={13} strokeLinejoin="round">{txt(false)}</text>
      <text {...P}>{txt(true)}</text>
    </g>
  );
};
/* ───────────── dừng hình Forensic OS khổ dọc ───────────── */
const PauseV: React.FC<{f: number}> = ({f}) => {
  const h = PAUSE.find(([a, b]) => f >= a && f < b);
  if (!h) return null;
  const k = easeOutExpo(clamp((f - h[0] + 1) / 7)), w = h[2].length * 38 + 86;
  return (
    <g>
      <rect width={540} height={960} fill={OS.bg} opacity={f2(0.5 * k)} />
      <rect y={f1(360 + 72 * (1 - k))} width={540} height={f1(144 * k)} fill={OS.bg} opacity={0.82} />
      <path d={`M0 360H${f1(540 * k)}M540 504H${f1(540 - 540 * k)}`} stroke={OS.wire} strokeWidth={1.8} />
      <g transform={`translate(${f1(270 - w / 2)} 432)`} opacity={f2(k)}>
        <g fill={OS.warn}><rect y={-38} width={19} height={76} /><rect x={34} y={-38} width={19} height={76} /></g>
        <text x={f1(86 + 50 * (1 - k))} y={27} fontFamily={COND} fontSize={76} letterSpacing={2} fill={OS.ink}>{h[2]}</text>
      </g>
    </g>
  );
};

/** [đoạn, frame gốc bắt đầu, cảnh] */
const SHOTS: [number, number, C][] = [
  [0, 0, Wrench], [0, 84, DishUp], [0, 190, Crew],
  [1, 1408, NoPw], [2, 1518, Third],
  [3, 1720, Inside], [3, 1880, Jet], [3, 2037, Atm],
  [4, 2700, Tv],
  [5, 3026, Bank], [5, 3130, Mast], [5, 3220, Open],
  [6, 19662, LookUp],
];
export const ShortPicture: React.FC<{f: number}> = ({f}) => {
  // trong lúc dừng hình, cảnh trước đứng yên ở frame cuối
  const h = PAUSE.find(([a, b]) => f >= a && f < b), g = h ? h[0] - 1 : f;
  let i = SEGS.length - 1;
  while (i > 0 && g < FROM[i]) i--;
  const src = g - FROM[i] + SEGS[i].src;
  let j = 0;
  while (j + 1 < SHOTS.length && (SHOTS[j + 1][0] < i || (SHOTS[j + 1][0] === i && SHOTS[j + 1][1] <= src))) j++;
  const [, , V] = SHOTS[j], end = SHOTS[j + 1]?.[0] === i ? SHOTS[j + 1][1] : SEGS[i].src + SEGS[i].len;
  return (
    <AbsoluteFill style={{backgroundColor: '#0B1220'}}>
      <V key={j} f={src} end={end} />
      <svg viewBox="0 0 540 960" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <PauseV f={f} />
        <Captions f={f} />
      </svg>
    </AbsoluteFill>
  );
};
export const Ep01Short: React.FC = () => (
  <AbsoluteFill>
    <ShortPicture f={useCurrentFrame()} />
    {SEGS.map((g, i) => (
      <Sequence key={i} from={FROM[i]} durationInFrames={g.len} layout="none">
        <Html5Audio src={staticFile('ep01_dontlookup/voice_ep01_en.wav')} trimBefore={g.src} />
      </Sequence>
    ))}
    {BGM.map((b, i) => (
      <Sequence key={i} from={b.at} durationInFrames={b.len} layout="none">
        <Html5Audio src={staticFile('ep01_dontlookup/bgm_ep01.mp3')} trimBefore={b.src} volume={(f) => bgmGain(i, f)} />
      </Sequence>
    ))}
    <Ep01Sfx cues={SHORT_CUES} />
  </AbsoluteFill>
);
