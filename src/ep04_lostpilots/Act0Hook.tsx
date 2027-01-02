/** HOOK f0–f1382 (câu 0–7): buồng lái đêm, tin ACARS hiện từng dòng → im phăng phắc ở f351–414 → cắt nổ vào khoang hành khách trống
 *  → khoang co lại thành một chấm cam trên bản đồ Mỹ, 517 chấm bay rỗng → tổ bay ngồi chờ máy → buồng lái không người. */
import React from 'react';
import {add3, clamp, depthOf, ez, f1, f2, lerp, mix3, mul3, nrm3, pj, ramp, rnd, type HCam, type V3} from '../core/CoreEng';
import {plainMat, type Scn} from '../core/CoreRay';
import {seen} from '../core/CineKit';
import {lookChain, type MannequinOut} from '../core/MannequinBody';
import {pinchAt, restOn} from '../core/CoreBody';
import {C4, Stage, cutCam} from './Ep04Assets';
import {Acars, CDU_SCREEN, WindSnow, ckpLights, ckpOver, cockpit, foKey, foRest, pilots} from './Ep04Cockpit';
import {mixHand} from '../core/CoreBody';
import {cabin, cabinLights} from './Ep04Cabin';
import {act, extra} from './Ep04Cast';
import {DIP, at, wf} from './Ep04Data';
import {GateStage} from './Ep04Gate';
import {Lab, Stat, mark, vis} from './Ep04Hud';
import {Borders, MapStage, NROUTES, Net, ROUTES, SWA, arc, cityP, lamp, plate, table} from './Ep04Map';
import {type Shot} from './Ep04Timeline';

const SCR = CDU_SCREEN(1), SM: V3 = add3(add3(SCR.O, SCR.U, 0.5), SCR.V, 0.5);
const MSG = at(0) + 149, READ = at(1) + 2;
/** mốc gõ từng dòng tin theo giọng đọc */
const ON = [wf(1, 'scheduling'), wf(1, 'who'), wf(1, 'send'), wf(1, 'numbers'), DIP.mess[0] - 1];

/* 1 · buồng lái: toàn cảnh từ ghế phụ → hai gương mặt bắt sáng khi tin tới */
const Cockpit1: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [
    {at: 0, e: [[0.05, 1.53, -1.06], [0.03, 1.47, -0.86]], a: [[0, 0.95, 0.6], [0, 0.92, 0.6]], F: [420, 450]},
    {at: MSG - 4, e: [[-0.04, 1.16, 0.7], [-0.02, 1.15, 0.68]], a: [[0.02, 1.15, 0], [0.02, 1.145, 0]], F: [410, 430]},
  ], 0.12);
  const g = 0.35 + 0.65 * ramp(f, MSG, 8), out: V3 = [-1.2, 1.1, 9], pan: V3 = [0, 1.06, 0.73];
  if (f >= MSG) mark('acars', f, MSG);
  return (
    <Stage f={f} c={c} fd={60} shN={1} amb={f < MSG - 4 ? undefined : [0.16, 0.165, 0.188]} L={ckpLights({cdu: 1.3 * g, scr: f < MSG - 4 ? 1 : 2.6})} fp={f < MSG - 4 ? [0, 1, 0.45] : [0, 1.12, 0]} fk={2.4} over={ckpOver(c, f, <Acars f={f} on={[MSG + 4, 1e9, 1e9, 1e9, 1e9]} lines={['1 NEW MESSAGE', '', '', '', '']} />, {sky: <WindSnow f={f} />})} build={(S) => {
      cockpit(S, {glow: g});
      pilots(S, f, {trim: f < MSG - 4 ? 0.36 : 0.44, capt: {...lookChain(f, [{at: 0, p: out}, {at: 74, p: pan}, {at: MSG + 8, p: SM}, {at: MSG + 26, p: [0.46, 1.14, 0.24]}, {at: MSG + 42, p: SM}]), twist: 1.8 * Math.sin(f * 0.036), down: f < MSG - 4 ? 0 : 1.8}, fo: {...lookChain(f, [{at: 0, p: [0.6, 0.85, 0.8]}, {at: 98, p: [0.9, 1.1, 9]}, {at: MSG + 3, p: SM}, {at: MSG + 32, p: [-0.46, 1.16, 0.24]}, {at: MSG + 46, p: SM}]), twist: -1.6 * Math.sin(f * 0.041 + 1.1), down: f < MSG - 4 ? 0 : 1.8}});
    }}>
      <Lab f={f} at={14} out={MSG - 10} x={48} y={470} t="DECEMBER 2022" sub="IN THE COCKPIT" col={C4.amber} size={20} />
    </Stage>
  );
};
/* 2 · cận màn hình ACARS: từng dòng tin; từ f351 mọi chuyển động dừng hẳn, đèn khoang chùng xuống, chỉ còn dòng cuối */
const Message: Shot['C'] = ({f}) => {
  const [d0, d1] = DIP.mess, g = Math.min(f, d0), hush = ramp(f, d0 - 1, 5);
  const c = cutCam(g, d0, [{at: READ, e: [[0.04, 1.035, 0.19], [0.066, 1.0, 0.245]], a: [add3(SM, [-0.012, -0.03, 0]), add3(SM, [-0.006, -0.02, 0])], F: [690, 800]}], 0.06);
  const press = clamp(0.5 + 0.5 * Math.sin(g * 0.5)) * ramp(g, READ + 6, 10) * (1 - ramp(g, READ + 34, 10)), go = ramp(g, READ + 40, 26);
  mark('acars', f, ON[1]); mark('acars', f, ON[2]); mark('hush', f, d0);
  return (
    <Stage f={f} c={c} fd={60} shN={1} L={ckpLights({cdu: 1.5, k: lerp(1, 0.42, hush)})} fp={SM} fk={3} amb={[0.1 - 0.05 * hush, 0.106 - 0.05 * hush, 0.125 - 0.05 * hush]} over={ckpOver(c, g, <Acars f={f} on={ON} hot={f >= ON[4] ? 4 : -1} />, {sky: <WindSnow f={g} />})} build={(S) => {
      cockpit(S, {glow: 1, lite: true});
      pilots(S, g, {trim: 0, capt: {gaze: SM, headAt: SM}, fo: {gaze: SM, headAt: SM, lean: lerp(9, 6, go), poseL: {...mixHand(foKey(press, 4, 3), foRest(), go), pole: [-0.1, -1, -0.3]}}});
    }}>
      {f >= d1 && null}
    </Stage>
  );
};
/* 3 · khoang hành khách trống: máy lướt dọc lối đi, không một bóng người */
const Cabin: Shot['C'] = ({f}) => {
  const t0 = DIP.mess[1], t = (f - t0) / 300, z = -0.35 + 11.6 * (0.62 * t + 0.38 * ez(clamp(t))), y = lerp(1.62, 1.3, ez(clamp(t * 1.3)));
  const c = cutCam(f, t0 + 300, [{at: t0, e: [[0.0, y, z], [0.0, y, z]], a: [[lerp(0.24, -0.05, clamp(t)), 0.98, z + 5], [lerp(0.24, -0.05, clamp(t)), 0.98, z + 5]], F: [430, 400]}], 0.16);
  const c71 = wf(3, '71');
  return (
    <Stage f={f} c={c} fd={30} fog="#141F33" L={cabinLights(z)} fp={[0, 1, z + 3.2]} fk={2.2} build={(S) => cabin(S, z)}>
      <Stat f={f} at={c71 - 2} x={64} y={424} n={{to: 71, dur: 22, suf: '%'}} small="CANCELED" sub="SOUTHWEST · DEC 26, 2022" size={96} />
    </Stage>
  );
};

/* 4 · bản đồ: các hãng khác sáng lại, Southwest kẹt; rồi 517 chấm cam bay rỗng */
const N517 = 517;
/** 517 chuyến bay rỗng: mỗi chấm một chuyến trên một đường bay, pha và nhịp riêng, xuất hiện lan dần */
export const EmptyDots: React.FC<{c: HCam; f: number; at: number; k?: number; r?: number; dur?: number; y?: number}> = ({c, f, at: a, k = 1, r = 2.1, dur = 46, y = 0.07}) => {
  mark('dots', f, a);
  const T: string[] = [];
  const D = Array.from({length: N517}, (_, i) => {
    const on = ez(clamp((f - a - dur * rnd(i * 2.9)) / 10)) * k;
    if (on < 0.02) return null;
    const [A, B] = ROUTES[Math.floor(rnd(i * 7.3) * ROUTES.length)], fl = rnd(i * 4.1) > 0.5, P0 = cityP(fl ? A : B, y), P1 = cityP(fl ? B : A, y), P = arc(P0, P1, 10, 0.12 + 0.1 * rnd(i * 5.5)), u = (rnd(i * 3.7) + (f - a) * 0.0032 * (0.7 + 0.6 * rnd(i))) % 1;
    const p = (v: number) => { const q = clamp(v) * 10, j = Math.min(9, Math.floor(q)); return pj(c, mix3(P[j], P[j + 1], q - j)); }, q = p(u), w = p(u - 0.09);
    if (depthOf(c, P0) < 0.1) return null;
    T.push(`M${f1(w[0])} ${f1(w[1])}L${f1(q[0])} ${f1(q[1])}`);
    return <circle key={i} cx={f1(q[0])} cy={f1(q[1])} r={f1(r * (0.8 + 0.4 * rnd(i * 9.1)) * on)} />;
  });
  return <g><path d={T.join('')} stroke={C4.box} strokeWidth={f1(r * 0.7)} strokeOpacity={0.34} strokeLinecap="round" fill="none" /><g fill={C4.box}>{D}</g></g>;
};
const MapHook: Shot['C'] = ({f, end}) => {
  const t0 = at(4) - 6, two = wf(5, 'two') - 8, fl = wf(5, '517'), back = wf(4, 'mostly');
  const c = cutCam(f, end, [{at: t0, e: [[0.25, 2.75, -3.55], [0.0, 2.55, -3.25]], a: [[0, 0, -0.12], [0.0, 0, -0.1]], F: [760, 760]}, {at: two - 8, e: [[-1.2, 1.9, -2.9], [-0.95, 1.8, -2.8]], a: [[-0.02, 0.02, -0.08], [0.0, 0.02, -0.08]], F: [760, 780]}, {at: fl - 12, e: [[0.55, 2.7, -3.4], [0.2, 2.4, -3.0]], a: [[0, 0, -0.12], [0.02, 0, -0.1]], F: [760, 760]}], 0.05);
  const oth = lerp(0.12, 1, ramp(f, back - 14, 34)) * (1 - 0.78 * ramp(f, two - 10, 24)), sw = 1 - ramp(f, back - 20, 30);
  return (
    <MapStage f={f} c={c} over={{us: <Borders c={c} />}} build={(S) => { table(S); plate(S, {lamps: SWA.map((i) => lamp(i, 0.12 + 0.5 * oth, {r: 0.045}))}); }}>
      <Net c={c} f={f} routes={NROUTES} on={(_a, _b, i) => (i % 3 ? oth : 0)} k={0.42} />
      <Net c={c} f={f} routes={ROUTES} on={() => 0.5 * sw + 0.12} col={C4.box} k={0.5} flow={false} />
      <Lab f={f} at={wf(4, 'other')} out={two - 14} x={48} y={64} t="OTHER AIRLINES" sub="SAME STORM · MOSTLY RECOVERED" col="#BFD6F7" size={19} />
      <Lab f={f} at={wf(4, 'other') + 14} out={two - 14} x={48} y={118} t="SOUTHWEST" sub="71% CANCELED (DEC 26)" col={C4.box} size={19} />
      <Stat f={f} at={two} x={64} y={112} n={{to: 2000000, dur: 30}} small="STRANDED" size={68} />
      <EmptyDots c={c} f={f} at={fl - 6} />
      <Stat f={f} at={fl - 2} x={896} y={440} n={{to: 517, dur: 22}} small="FLIGHTS, NOBODY IN THE BACK" size={78} anchor="end" />
    </MapStage>
  );
};

/* 5 · tổ bay ngồi chờ máy trong phòng chờ: 2 tư thế bất đối xứng tự nhiên, nhịp sống lệch pha */
const BLK = plainMat('#101318', 0.3, 40, {grit: 0.02});
const SCR_GLOW = plainMat('#264A78', 0.25, 24);
/** điện thoại áp tai phải: máy nằm dọc má, bốn ngón ôm lưng máy, ngón cái tì cạnh. Trả thế tay để truyền vào poseR */
export const callPose = (p: V3, deg: number, eye: V3, side: 1 | -1 = 1) => {
  const a = (deg * Math.PI) / 180, F: V3 = [Math.sin(a), 0, -Math.cos(a)], L: V3 = [Math.cos(a), 0, Math.sin(a)], out: V3 = [-L[0] * side, 0, -L[2] * side], ear = add3(add3(add3(p, [0, eye[1] - 0.012, 0]), F, eye[2] - 0.02), out, 0.088);
  const ax = nrm3([F[0] * 0.5, -0.86, F[2] * 0.5]), m = add3(ear, ax, 0.045), n = out, d = nrm3(add3([F[0] * 0.2, 0.8, F[2] * 0.2], out, -0.25)), back = add3(m, n, 0.0052);
  const K = add3(add3(back, d, -0.03), n, 0.02), fr = F, tip = (u: number, v: number): V3 => add3(add3(add3(back, d, u), fr, v), n, 0.0068);
  return {m, ax, n, fr, pose: {...pinchAt(K, d, n, side, tip(0.036, 0.024), tip(0.044, 0.004), add3(add3(m, fr, -0.041), n, -0.002), {ring: tip(0.036, -0.016), pinky: tip(0.018, -0.03), fist: 0.3}), pole: add3([0, -1, 0], add3(F, out, 0.7), 0.5) as V3}};
};
export const handset = (S: Scn, h: ReturnType<typeof callPose>) => { S.grp(BLK, {o: h.m}); S.box(h.m, [0.036, 0.074, 0.0042], 0.004, {l: h.fr, u: h.ax, f: h.n}); };
/** tay trái tì tay vịn gõ nhẹ 3 ngón sốt ruột theo nhịp lệch pha */
const tapArmrest = (p: V3, f: number) => {
  const b = restOn(p, [0, 1, 0], [0.06, 0, -1], -1, {reach: 0.94, fan: 0.75});
  const tap = (i: number) => {
    const cy = ((f + i * 5.2) % 24) / 24;
    return i > 2 ? 0 : cy < 0.32 ? 0.015 * Math.sin((cy / 0.32) * Math.PI) : 0;
  };
  return {...b, tips: b.tips?.map((t, i) => (t ? ([t[0], t[1] + tap(i), t[2]] as V3) : null)), pole: [0.35, -1, 0.45] as V3};
};
/** tay trái phi công bên phải cầm điện thoại bật loa ngoài ngang đầu gối, nhìn xuống màn hình đếm giờ */
const speakerHold = (S: Scn, p: V3) => {
  // màn hình nghiêng ngửa lên về phía mắt phi công (~25°) và hơi chếch về máy quay để lộ ánh xanh tự nhiên
  const N = nrm3([0.22, 0.96, 0.16]), u0: V3 = [-0.66, 0.06, -0.75];
  const dU = u0[0] * N[0] + u0[1] * N[1] + u0[2] * N[2];
  const u = nrm3([u0[0] - N[0] * dU, u0[1] - N[1] * dU, u0[2] - N[2] * dU]);
  const r = nrm3([u[1] * N[2] - u[2] * N[1], u[2] * N[0] - u[0] * N[2], u[0] * N[1] - u[1] * N[0]]);
  // thân máy + mặt màn hình phát sáng xanh dịu hướng về mặt người ngồi
  S.grp(BLK, {o: p}); S.box(p, [0.036, 0.074, 0.0042], 0.004, {l: r, u, f: N});
  S.grp((h) => { SCR_GLOW(h); h.em = 0.72; }, {o: p, cast: false, ao: 0});
  S.box(add3(p, N, 0.0046), [0.032, 0.066, 0.0008], 0.001, {l: r, u, f: N});
  // bàn tay trái (side=-1) ngửa lòng đỡ lưng máy thẳng trục cẳng tay (không bẻ cổ tay, không xoắn măng-sét)
  const w = add3(add3(p, u, -0.088), N, -0.022), n = mul3(N, -1);
  const tip = (au: number, ar: number, an: number): V3 => add3(add3(add3(p, u, au), r, ar), N, an);
  return {
    w, d: u, n, side: -1 as const, s: 0.92,
    tips: [tip(0.058, 0.018, -0.01), tip(0.064, -0.004, -0.01), tip(0.044, -0.036, 0.001), tip(0.014, -0.038, 0.001)],
    thumb: tip(-0.008, 0.039, 0.006), curl: [0.32, 0.34, 0.42, 0.48] as [number, number, number, number], pole: [0.58, -1, 0.24] as V3,
  };
};
const OnHold: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(6) - 6, e: [[0.7, 1.24, 2.1], [0.35, 1.2, 2.45]], a: [[-1.0, 1.0, 4.4], [-0.98, 1.0, 4.4]], F: [560, 600]}], 0.1);
  const tint = f >= wf(6, 'on') - 2;
  // ── Phi công TRÁI (capt): ngả lưng mệt mỏi, tay phải cầm máy áp tai, tay trái gõ ngón sốt ruột trên tay vịn, liếc ra cửa kính tuyết
  const pL: V3 = [-1.6, 0, 4.4], captLean = -4.5 + 0.95 * Math.sin(f * 0.056), radL = (captLean * Math.PI) / 180;
  const hL = callPose(pL, 0, [0, 0.46 + 0.1 + 0.715 * (1.81 / 1.8) * Math.cos(radL), 0.09 + 0.58 * Math.sin(radL)]);
  // ── Phi công PHẢI (fo): chồm người về trước, tay trái tựa gối cầm điện thoại loa ngoài, tay phải đưa lên xoa trán/sống mũi rồi hạ xuống đùi
  const pR: V3 = [-0.36, 0, 4.4], rubUp = ez(clamp((f - 1190) / 20)), rubDn = ez(clamp((f - 1222) / 22)), rubK = rubUp * (1 - rubDn);
  const foLean = 17.0 + 3.6 * rubK - 2.6 * rubDn + 0.9 * Math.sin(f * 0.068 + 1.4);
  const foTwist = -7.5 + 3.2 * rubK + 4.2 * rubDn + 1.4 * Math.sin(f * 0.032);
  const spP: V3 = [-0.3, 0.748 - 0.018 * rubK + 0.005 * Math.sin(f * 0.068 + 1.4), 3.92];
  const foKneeR = restOn([-0.5, 0.568, 4.04], [0, 1, 0], [-0.14, 0, -1], 1, {s: 0.92, fan: 0.7});
  const rubJ = 0.006 * Math.sin(f * 0.24);
  const browTip: V3 = [-0.368 + rubJ, 1.122, 4.042];
  const foBrowR = pinchAt(add3(browTip, [-0.032, -0.056, -0.044]), nrm3([0.38, 0.74, 0.55]), nrm3([-0.74, 0.14, -0.66]), 1, browTip, add3(browTip, [0.014, 0.011, -0.006]), add3(browTip, [-0.022, -0.028, -0.01]), {s: 0.92, fist: 0.52});
  const foPoseR = {...mixHand(foKneeR, foBrowR, rubK), pole: [-0.65, -0.95, -0.35 * rubK + 0.25 * (1 - rubK)] as V3};
  const shakeX = 0.11 * Math.sin((f - 1165) * 0.15) * clamp(1 - Math.abs(f - 1178) / 16);
  return (
    <GateStage f={f} c={c} air="storm" fids={false} shN={1} fp={[-0.95, 1.05, 4.2]} fk={6.8} rows={[[[0.26, 0, 4.42], 180, 4], [[-4.54, 0, 3.9], 0, 2]]} build={(S) => {
      handset(S, hL);
      const mL: MannequinOut = act(S, f, 'capt', {
        trim: 0.15, p: pL, deg: 0, sit: {y: 0.46, foot: 0.07, knee: 0.02}, lean: captLean, twist: -4.5 + 2.2 * Math.sin(f * 0.026),
        ...lookChain(f, [{at: 0, p: [-1.85, 0.78, 2.3]}, {at: at(6) + 54, p: [-3.3, 1.35, 3.1]}, {at: at(6) + 108, p: [-0.65, 1.02, 2.2]}]),
        poseR: hL.pose, poseL: tapArmrest([-1.29, 0.642, 4.35], f),
      }); void mL;
      const foPoseL = speakerHold(S, spP);
      const mR: MannequinOut = act(S, f, 'fo', {
        trim: 0.15, p: pR, deg: 0, sit: {y: 0.46, knee: 0.05, foot: -0.08}, lean: foLean, twist: foTwist, brow: -0.35 - 0.35 * rubK,
        ...lookChain(f, [{at: 0, p: add3(spP, [shakeX, 0.02, 0])}, {at: 1190, p: add3(spP, [0, -0.09, 0.04])}, {at: 1228, p: [-1.05, 0.96, 2.15]}]),
        poseL: foPoseL, poseR: foPoseR,
      }); void mR;
      if (seen(S, [1.9, 1.0, 5.3], 0.6)) extra(S, f, 31, {p: [1.9, 0, 5.3], deg: 196, crew: true, lean: 1.5 + 1.4 * Math.sin(f * 0.045 + 1.1), twist: 3 * Math.sin(f * 0.028), ...lookChain(f, [{at: 0, p: [-2.0, 1.0, 14]}, {at: at(6) + 64, p: [0.4, 1.2, 8.2]}])});
    }}>
      <Lab f={f} at={wf(6, 'crew')} x={48} y={470} t="CREW LOUNGES · HOTEL ROOMS" sub={tint ? 'ON HOLD WITH DALLAS' : undefined} col={C4.box} size={19} />
    </GateStage>
  );
};
/* 6 · buồng lái không người, tin nhắn vẫn chờ trả lời */
const Nobody: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(7) - 14, e: [[0.06, 1.3, -0.32], [0.03, 1.46, -0.84]], a: [[0.05, 0.86, 0.6], [0, 0.93, 0.6]], F: [470, 430]}], 0.08), bl = 0.7 + 0.3 * Math.sin(f * 0.2);
  return (
    <Stage f={f} c={c} fd={60} shN={1} L={ckpLights({cdu: 1.4 * bl, k: 0.8})} fp={SM} fk={2} over={ckpOver(c, f, <Acars f={9999} on={[0, 0, 0, 0, 0]} hot={Math.floor(f / 16) % 2 ? 1 : -1} />, {sky: <WindSnow f={f} />})} build={(S) => cockpit(S, {glow: 1})}>
      <g opacity={f2(vis(f, wf(7, 'pilots') - 2))} />
    </Stage>
  );
};
export const ACT0: Shot[] = [
  {at: 0, C: Cockpit1}, {at: READ, C: Message}, {at: DIP.mess[1], C: Cabin},
  {at: at(4) - 6, shrink: {len: 30, x: 436, y: 292}, C: MapHook}, {at: at(6) - 6, C: OnHold}, {at: at(7) - 14, C: Nobody},
];
export {restOn};
