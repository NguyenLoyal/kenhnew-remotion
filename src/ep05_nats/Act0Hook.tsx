/** HOOK f0–f1950: tờ kế hoạch bay FBU37M (LAX → ORY) trượt vào tủ FPRSA-R PRIMARY → đèn đỏ MAINTENANCE MODE → chuyển sang BACKUP → đỏ nối tiếp,
 *  một vòng đếm duy nhất dừng ở "< 20 s" → khoảng lặng → cột công suất 800 kế hoạch/giờ tụt thẳng xuống 60 → bầu trời Anh vẫn có radar, vẫn có liên lạc.
 *  Đúng nguồn: không ghi "đóng cửa không phận"; hai máy chỉ dùng chung một mốc "< 20 SECONDS". Mọi cảnh mô phỏng đều gắn nhãn ILLUSTRATION. */
import {add3, clamp, ez, f1, f2, lerp, mix3, type V3} from '../core/CoreEng';
import {bump, fbm, mulc, plainMat, setc, type Mat} from '../core/CoreRay';
import {easeOutExpo} from '../rules/motionTokens';
import {C5, DISP, OnFace, Stage, cutCam, every, seam} from './Ep05Assets';
import {PLAN, PlanInk, RK, planFace, planPath, planSheet, rack, rackFaces, rackOver, roomLights, serverRoom, type RackState} from './Ep05Sets';
import {DIP, T} from './timings';
import {Bracket, Illus, Lab, Lead, Stat, StatusCard, StopRing, mark, vis} from './Ep05Hud';
import {PLACE, SeaStage, Coast, Graticule, Traffic, glowOf, llP} from './Ep05Atlantic';
import {Chapter, type Shot} from '../ep04_lostpilots/Ep04Timeline';

/** hai tủ chủ: PRIMARY bên trái, BACKUP bên phải, mặt tủ ở z = 0.5 */
export const RA: V3 = [-0.42, 0, 1.0], RB: V3 = [0.42, 0, 1.0];
const lampTop = (p: V3): V3 => [p[0] + RK.w / 2 - 0.1, RK.h + 0.08, p[2] - RK.d / 2 + 0.12];
const blink = (f: number) => 0.55 + 0.45 * Math.sin(f * 0.42);
/** trạng thái hai tủ theo khung: đỏ từ mốc primary / backup */
export const pairState = (f: number, a: number, b: number): [RackState, RackState] => [
  {label: 'FPRSA-R · PRIMARY', sub: f >= a ? 'FAULT' : 'ACTIVE', err: f >= a ? 1 : 0, blink: blink(f)},
  {label: 'FPRSA-R · BACKUP', sub: f >= b ? 'FAULT' : 'STANDBY', err: f >= b ? 1 : 0, blink: blink(f + 7)},
];

/* 1 · phòng máy: tờ kế hoạch bay vào tủ chính, tủ chính đỏ, chuyển sang tủ dự phòng, tủ dự phòng đỏ */
const Racks: Shot['C'] = ({f, end}) => {
  const plan = T('hook.plan'), slot = T('hook.slot'), pri = T('hook.primary'), hand = T('hook.handoff'), bak = T('hook.backup'), clk = T('hook.clock');
  const c = cutCam(f, end, [
    {at: 0, e: [[-0.15, 1.58, -3.3], [0.05, 1.5, -2.75]], a: [[0, 1.15, 1.0], [0, 1.18, 1.0]], F: [560, 580]},
    {at: plan + 30, e: [[-0.95, 1.5, -0.55], [-0.82, 1.45, -0.42]], a: [[-0.42, 1.2, 0.5], [-0.42, 1.22, 0.5]], F: [560, 600]},
    {at: pri - 8, e: [[-0.5, 1.58, -0.38], [-0.47, 1.56, -0.32]], a: [[-0.42, 1.52, 0.5], [-0.42, 1.52, 0.5]], F: [560, 610]},
    {at: hand - 6, e: [[0.05, 1.52, -1.9], [0.05, 1.5, -1.7]], a: [[0, 1.3, 0.8], [0, 1.3, 0.8]], F: [560, 590]},
    {at: bak - 8, e: [[0.36, 1.58, -0.38], [0.39, 1.56, -0.32]], a: [[0.42, 1.52, 0.5], [0.42, 1.52, 0.5]], F: [560, 610]},
    {at: clk - 10, e: [[0.0, 1.62, -2.3], [0.0, 1.7, -2.9]], a: [[0, 1.25, 1.0], [0, 1.28, 1.0]], F: [560, 560]},
  ], 0.06);
  const [sa, sb] = pairState(f, pri, bak);
  // tờ giấy: vào khe tủ A, rồi trôi ra và sang khay tủ B
  const u1 = clamp((f - plan) / Math.max(1, slot - plan)), u2 = clamp((f - hand) / Math.max(1, bak - 14 - hand));
  const seg = f < hand ? planPath(RA, u1, [-1.35, 1.42, -0.95]) : planPath(RB, u2, add3(RA, [0, 1.22, -0.55]));
  const pf = planFace('plan', seg.c, seg.pitch), red = [sa.err ? lampTop(RA) : null, sb.err ? lampTop(RB) : null].filter(Boolean) as V3[];
  return (
    <Stage f={f} c={c} fd={16} fog="#0C1422" L={roomLights(1, red)} fp={f < hand && f > plan + 30 ? seg.c : add3(RA, [0.42, 1.4, -0.5])} fk={3.2} over={{...rackOver(c, FA, f, sa), ...rackOver(c, FB, f, sb), ...(seg.vis > 0.02 ? {plan: <OnFace c={c} F={pf} w={210} h={297} nx={2} ny={2}><PlanInk /></OnFace>} : {})}} build={(S) => {
      serverRoom(S, f);
      rack(S, f, 'A', RA, sa, {feeder: true}); rack(S, f, 'B', RB, sb, {feeder: true});
      if (seg.vis > 0.02) planSheet(S, pf);
    }}>
      <Lab f={f} at={14} out={plan + 24} x={48} y={470} t="28 AUG 2023 · 08:32 BST" sub="UK FLIGHT PLAN PROCESSING" col={C5.amber} size={20} />
      {seg.vis > 0.1 && f < slot && <Lead c={c} p={seg.c} f={f} at={plan + 36} out={slot - 8} to={[650, 150]} t="FBU37M" sub="LAX → ORY" col={C5.amber} anchor="start" />}
      <Bracket c={c} pts={[add3(RA, [-0.3, 0.1, -0.5]), add3(RA, [0.3, 2.0, -0.5])]} f={f} at={pri} out={hand - 6} col={C5.box} t="PRIMARY" sub="MAINTENANCE MODE" />
      <Bracket c={c} pts={[add3(RB, [-0.3, 0.1, -0.5]), add3(RB, [0.3, 2.0, -0.5])]} f={f} at={bak} out={clk - 14} col={C5.box} t="BACKUP" sub="MAINTENANCE MODE" />
      {f >= clk - 10 && <><Bracket c={c} pts={[add3(RA, [-0.3, 0.1, -0.5]), add3(RB, [0.3, 2.0, -0.5])]} f={f} at={clk - 4} col={C5.box} t="BOTH SYSTEMS DOWN" /><Lab f={f} at={clk + 20} x={48} y={470} t="FLIGHT PLANS NOW BY HAND" col={C5.box} size={19} /></>}
      <StopRing f={f} at={slot} stop={bak + 10} x={858} y={100} r={50} t="< 20 s" small="PRIMARY + BACKUP" />
      <Illus f={f} />
    </Stage>
  );
};
const FA = rackFaces('A', RA), FB = rackFaces('B', RB);

/* 2 · công suất xử lý kế hoạch bay: cột 800/giờ tụt thẳng xuống 60/giờ, hai cột cùng tỉ lệ */
const PER = 1.9 / 800;
const colMat = (hot: number): Mat => (h) => { setc(h, hot > 0.5 ? [196, 70, 20] : [60, 104, 176], 0.9 + 0.14 * fbm(h.x * 20, h.y * 20, h.z * 20)); const g = every(h.y, 100 * PER); seam(h, g, 0.004, 0.42); bump(h, 90, 0.04); h.gl = 0.08; h.gp = 12; h.gk = 0.045; };
const studioFloor: Mat = (h) => { setc(h, [40, 46, 56], 0.88 + 0.2 * fbm(h.x * 0.9, 1, h.z * 0.9)); seam(h, Math.min(every(h.x, 0.5), every(h.z, 0.5)), 0.006, 0.5); bump(h, 60, 0.05); h.gk = 0.07; h.gl = 0.05; };
const Chart: Shot['C'] = ({f, end}) => {
  const t0 = T('hook.chart'), drop = T('hook.drop'), low = T('hook.low');
  const c = cutCam(f, end, [
    {at: DIP.both[1], e: [[-2.5, 1.35, -3.1], [-2.1, 1.45, -3.0]], a: [[0, 1.05, 0], [0, 1.0, 0]], F: [600, 620]},
    {at: drop - 10, e: [[-1.6, 1.15, -2.6], [-1.5, 1.05, -2.5]], a: [[0, 0.85, 0], [0, 0.7, 0]], F: [600, 620]},
    {at: low - 6, e: [[-1.1, 0.45, -1.8], [-0.95, 0.4, -1.65]], a: [[0, 0.12, 0], [0, 0.12, 0]], F: [640, 680]},
  ], 0.04);
  const fall = easeOutExpo(clamp((f - drop) / 16)), bounce = f > drop + 16 ? Math.exp(-(f - drop - 16) * 0.3) * Math.sin((f - drop - 16) * 1.3) * 0.02 : 0, H = lerp(800, 60, fall) * PER * (1 + bounce);
  if (f >= drop) mark('break', f, drop);
  return (
    <Stage f={f} c={c} fd={14} fog="#0C1422" L={[{p: [-2.6, 3.2, -2.2], c: [1.8, 1.78, 1.72], r: 3.6, d: [0.55, -0.7, 0.45], cut: 0.72}, {p: [2.2, 2.0, 2.6], c: [0.62, 0.86, 1.4], r: 3.4}, {p: [-1.2, 1.2, -3.4], c: [0.2, 0.22, 0.28], r: 4}]} fp={[0, f > low ? 0.1 : 0.9, 0]} fk={4} build={(S) => {
      S.quad([-40, 0, -40], [80, 0, 0], [0, 0, 80], [0, 1, 0], studioFloor);
      // đế thấp nằm trên sàn (không lơ lửng) + cột
      S.grp(plainMat('#262B33', 0.06, 10, {n: 0.14, fr: 20, grit: 0.06})); S.bx([-0.5, 0, -0.5], [0.5, 0.04, 0.5], 0.01);
      S.grp(colMat(f >= drop ? 1 : 0)); S.bx([-0.28, 0.04, -0.28], [0.28, 0.04 + Math.max(0.02, H), 0.28], 0.012);
      // bóng ma chiều cao cũ: khung mảnh
      S.grp(plainMat('#5C6C86', 0.2, 14), {cast: false}); for (const [x, z] of [[-0.29, -0.29], [0.29, -0.29], [-0.29, 0.29], [0.29, 0.29]]) S.cap([x, 0.04, z], [x, 0.04 + 800 * PER, z], 0.004);
      S.grp(plainMat('#3A4659', 0.12, 12), {cast: false}); S.bx([-0.3, 0.04 + 800 * PER - 0.006, -0.3], [0.3, 0.04 + 800 * PER, 0.3], 0.002);
      // thước đo đứng
      S.grp(plainMat('#1A1E25', 0.08, 10)); S.bx([0.6, 0, 0.26], [0.64, 0.04 + 800 * PER + 0.05, 0.34], 0.004);
    }}>
      <Stat f={f} at={t0} out={drop - 2} x={560} y={130} n={{to: 800, dur: 26}} small="FLIGHT PLANS / HOUR" sub="AUTOMATIC PROCESSING" col={C5.cobalt} size={84} />
      <Stat f={f} at={drop + 4} x={560} y={f > low ? 190 : 130} t="60" small="FLIGHT PLANS / HOUR" sub="BY HAND" col={C5.box} size={f > low ? 104 : 84} />
      <Lab f={f} at={drop + 20} out={low - 6} x={48} y={470} t="800 → 60" sub="SAME HOUR, BARS TO SCALE" col={C5.box} size={19} />
      <Illus f={f} t="ILLUSTRATION · TO SCALE" />
    </Stage>
  );
};

/* 3 · trời Anh vẫn có radar, vẫn liên lạc: máy bay vẫn bay, chỉ kế hoạch bay phải làm tay */
const Skies: Shot['C'] = ({f, end}) => {
  const t0 = T('hook.status'), rd = T('hook.radar'), px = T('hook.pax'), fl = T('hook.flew'), uk = llP(-2.2, 53.2, 0), glow = [glowOf(PLACE.london, 0.8, 0.05), glowOf(PLACE.paris, 0.6, 0.045), glowOf(PLACE.manchester, 0.45, 0.035), glowOf(PLACE.dublin, 0.4, 0.035), glowOf(PLACE.amsterdam, 0.45, 0.035), glowOf(PLACE.edinburgh, 0.35, 0.03)];
  const c = cutCam(f, end, [
    {at: t0, e: [add3(uk, [-0.18, 0.95, -1.15]), add3(uk, [-0.04, 0.85, -1.0])], a: [add3(uk, [0.05, 0, 0.05]), add3(uk, [0.08, 0, 0.05])], F: [640, 660]},
    {at: px - 8, e: [add3(uk, [0.45, 0.7, -0.95]), add3(uk, [0.35, 0.66, -0.88])], a: [add3(uk, [0.1, 0, 0.1]), add3(uk, [0.1, 0, 0.08])], F: [640, 660]},
  ], 0.04);
  mark('dots', f, t0);
  return (
    <SeaStage f={f} c={c} sea={{glow}} fp={uk} fk={2.2} over={{land: <Coast c={c} k={0.45} />, sea: <Graticule c={c} k={0.14} />}}>
      <Traffic c={c} f={f} ctr={[-2.5, 52.6]} n={110} R={9} k={vis(f, t0 + 4)} />
      <Chapter f={f} at={t0 + 6} no="28 AUG 2023" title="UK AIRSPACE" />
      <StatusCard f={f} at={rd} x={626} y={48} title="STILL WORKING" rows={[['RADAR', 'ON', C5.green], ['RADIO', 'ON', C5.green], ['FLIGHT PLANS', 'BY HAND', C5.amber]]} />
      <Stat f={f} at={px} x={660} y={330} n={{to: 700000, dur: 30, pre: '>'}} small="PASSENGERS AFFECTED" size={60} col={C5.box} />
      <Stat f={f} at={fl} x={660} y={444} n={{to: 5500, dur: 24, pre: '~'}} small="FLIGHTS STILL FLEW" size={48} col={C5.green} />
      <Illus f={f} t="ILLUSTRATION · TRAFFIC NOT TO SCALE" />
    </SeaStage>
  );
};

export const ACT0: Shot[] = [
  {at: 0, C: Racks},
  {at: DIP.both[1], hold: {at: DIP.both[0], to: DIP.both[1], text: '< 20 SECONDS'}, C: Chart},
  {at: T('hook.status'), fade: 14, C: Skies},
];
export {ez, f1, f2, mix3, mulc, easeOutExpo, DISP, PLAN};
