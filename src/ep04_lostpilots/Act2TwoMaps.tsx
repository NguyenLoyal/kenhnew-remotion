/** PHẦN 2 · SKYSOLVER VÀ HAI TẤM BẢN ĐỒ f4848–f10517 (câu 35–77): phần mềm lấp chỗ trống → một cơ trưởng kẹt ở Denver mà máy tưởng đã tới Phoenix
 *  → CẢNH CHỦ ĐẠO: hai mặt phẳng nước Mỹ tách nhau, hàng trăm sợi lệch căng giữa → điện thoại chờ 3h → 17h và trần giờ làm
 *  → cơ trưởng Seth Kornblum đi từng cổng tìm người, 2:15 thành 5:22. */
import React from 'react';
import {ID, add3, clamp, cross3, ez, f1, f2, lerp, mix3, mul3, nrm3, pj, ramp, rnd, sub3, type HCam, type V3} from '../core/CoreEng';
import {mixc, type Mat, type Scn} from '../core/CoreRay';
import {seen, swivelChair} from '../core/CineKit';
import {gripWrap, restOn, skinMat} from '../core/CoreBody';
import {lookChain, strideAt, type HandPose} from '../core/MannequinBody';
import {easeOutExpo, easeOutWhip, springOut} from '../rules/motionTokens';
import {callPose, handset} from './Act0Hook';
import {C4, DATA, DISP, HM, cutCam, seam, type StageP} from './Ep04Assets';
import {act, extra, type Who} from './Ep04Cast';
import {DIP, at, to, wf} from './Ep04Data';
import {DESK_Y, FidsBoard, GATE, GateStage, gateLights, SignBoard, rollaboard, type Rows} from './Ep04Gate';
import {jet} from './Ep04Jet';
import {Illus, Lab, Lead, Path3, Pin3, Stat, mark, vis} from './Ep04Hud';
import {Borders, CITY, MapStage, Pulse, Ripple, SWA, cityP, comet, lamp, mapLights, plate, table, type CityId, type Lamp} from './Ep04Map';
import {OPS, OpsStage, deskClutter} from './Ep04Ops';
import {Quote} from './Ep04Paper';
import {CrewList, HoldScreen, PHP, PhoneStage, armOnCarpet, gripPaper, pilotArm, sheet, sheetGeo, sheetOver, type Sheet} from './Ep04Props';
import {Believes, NetWall, Solve, Tangle, Unknown} from './Ep04Screens';
import {Chapter, type SceneP, type Shot} from './Ep04Timeline';

/* ═════════════ DALLAS: PHẦN MỀM ═════════════ */
export const KB_POS: V3 = [0.03, OPS.top, 0.165], MS_POS: V3 = [0.36, OPS.top, 0.145];
/** nhịp gõ bất đối xứng kiểu người thật (~5.8 nhịp/giây ở 30fps): [khoảng khung], [tay (-1 trái / 1 phải), ngón (0 trỏ..3 út, 4 cái), hàng (-1..1), cột (-1..1)] */
const TYPE_GAPS = [5, 4, 6, 5, 4, 5, 7, 4, 5, 6, 4, 5, 8, 4, 5, 6] as const;
const TYPE_CYCLE = 83;
const TYPE_KEYS: readonly [1 | -1, 0 | 1 | 2 | 3 | 4, number, number][] = [
  [-1, 0, 0, 0.4], [1, 1, 1, 0], [-1, 2, 0, -0.3], [1, 0, -1, -0.4],
  [-1, 1, 1, 0.2], [1, 2, 0, 0.3], [1, 4, 0, 0], [-1, 0, 1, -0.2],
  [1, 0, 0, 0.3], [-1, 1, -1, 0], [1, 1, 1, -0.2], [-1, 3, 0, -0.3],
  [-1, 4, 0, 0], [-1, 2, 1, 0.1], [1, 2, -1, 0.2], [1, 0, 0, -0.3],
];
const TYPE_T0 = TYPE_GAPS.reduce<number[]>((acc, g, i) => { acc.push(i === 0 ? 0 : acc[i - 1] + TYPE_GAPS[i - 1]); return acc; }, []);
const KL_T = [-0.0275, -0.0085, 0.011, 0.0285], FR_T = [0.0079, 0.0082, 0.0078, 0.0067];
/** tư thế gõ phím giải phẫu 5 ngón 3 khớp: cổ tay tựa nhẹ ngay mép dưới bàn phím liền mạch với cẳng tay, 4 ngón khum gọn đúng dãy phím giữa, ngón cái xuôi tự nhiên trên phím Space, nhấn phím luân phiên có lấy đà & dư chấn */
export const typingPose = (f: number, side: 1 | -1, amp = 1, s = 0.985): HandPose => {
  const lift = [0.015, 0.017, 0.016, 0.013], dx = [0, 0, 0, 0], dz = [0, 0, 0, 0];
  let thumbLift = 0.011, wDx = 0, wDz = 0, wDy = 0, wRoll = 0, wW = 0;
  const cyc = Math.floor(f / TYPE_CYCLE);
  for (let c = cyc - 1; c <= cyc + 1; c++) {
    for (let i = 0; i < TYPE_KEYS.length; i++) {
      const [hd, fg, r0, c0] = TYPE_KEYS[i];
      if (hd !== side) continue;
      const tHit = c * TYPE_CYCLE + TYPE_T0[i], dt = f - tHit;
      if (dt < -6 || dt > 7) continue;
      const vR = r0 + (rnd(c * 19.3 + i * 5.7) - 0.5) * 0.55, vC = c0 + (rnd(c * 11.1 + i * 3.1) - 0.5) * 0.5;
      // vi chuyển động cổ tay & độ nhún cẳng tay mượt quanh mỗi nhịp nhấn
      const gw = Math.exp(-((dt / 2.9) ** 2));
      wDx += vC * 0.008 * gw; wDz += vR * 0.005 * gw; wW += gw;
      if (dt > -1.2 && dt < 3.4) wDy -= 0.0034 * Math.exp(-((dt - 0.35) ** 2) / 1.4);
      if (fg < 4) wRoll += (fg - 1.3) * 0.018 * gw;
      // pha nhấn từng ngón: lấy đà (-3.4..-0.9) → nhấn dứt khoát (-0.9..+0.9) → nhả hồi (+0.9..+4.4)
      let kPress = 0, kAnti = 0, kReach = 0;
      if (dt >= -3.4 && dt < -0.9) {
        const u = (dt + 3.4) / 2.5;
        kAnti = Math.sin(u * Math.PI); kReach = ez(u);
      } else if (dt >= -0.9 && dt < 0.9) {
        const u = (dt + 0.9) / 1.8;
        kPress = easeOutWhip(u); kReach = 1;
      } else if (dt >= 0.9 && dt <= 4.4) {
        const u = (dt - 0.9) / 3.5;
        kPress = 1 - ez(u); kReach = 1 - ez(u);
      }
      if (fg === 4) thumbLift = Math.min(thumbLift, lerp(0.011, 0.001, kPress) + 0.004 * kAnti);
      else {
        const base = [0.015, 0.017, 0.016, 0.013][fg];
        const targetLift = lerp(base + 0.009 * kAnti, 0.0002, kPress);
        lift[fg] = Math.min(lift[fg], targetLift) + 0.008 * kAnti * (1 - kPress);
        dx[fg] += vC * 0.0095 * kReach; dz[fg] += vR * 0.0165 * kReach;
      }
    }
  }
  const sw = Math.max(1, wW), wX = KB_POS[0] + side * 0.1 + (wDx / sw) * amp + 0.0022 * Math.sin(f * 0.11 + side), wZ = KB_POS[2] - 0.135 + (wDz / sw) * amp;
  const wY = OPS.top + 0.036 + wDy * amp + 0.0014 * Math.sin(f * 0.16 + side * 1.4);
  const g = nrm3([-side * 0.11, 0, 1]), N: V3 = [0, 1, 0], r = mul3(cross3(N, g), side);
  // trục mu bàn tay nối mượt từ cổ tay (nghiêng nhẹ +0.08) để khớp cổ tay liền lạc và 4 ngón khum tự nhiên xuống hàng phím
  const d = nrm3([g[0], 0.08, g[2]]), n = nrm3(add3([-g[0] * 0.08, 1, -g[2] * 0.08], r, wRoll * amp));
  const at = (a: number, b: number, y: number): V3 => [wX + (g[0] * a + r[0] * b) * s, y, wZ + (g[2] * a + r[2] * b) * s];
  // độ cao mặt trên phím theo độ nghiêng 3° của bàn phím (z tăng → phím cao dần)
  const keyY = (z: number) => OPS.top + 0.0245 + (z - KB_POS[2]) * 0.0523;
  const tips = [0.135, 0.143, 0.138, 0.121].map((a0, i) => {
    const idle = 0.0018 * Math.sin(f * 0.21 + i * 1.7 + side * 2.1);
    const a = a0 + dz[i] * amp, b = KL_T[i] * 1.15 + side * dx[i] * amp;
    const z = wZ + (g[2] * a + r[2] * b) * s;
    const y = keyY(z) + (FR_T[i] * 0.77 + 0.0005 + Math.max(0, lift[i] * amp + idle)) * s;
    return at(a, b, y);
  });
  // ngón cái duỗi mềm dọc thanh Spacebar (cách khớp gốc 5.6cm → gập nhẹ tự nhiên, không bẻ gập góc nhọn)
  const thZ = wZ + (g[2] * 0.104 + r[2] * -0.044) * s;
  const thumb = at(0.104, -0.044, keyY(thZ) + (0.0085 + thumbLift * amp) * s);
  return {w: [wX, wY, wZ], d, n, side, tips, thumb, s, curl: 0.45};
};
const typist = (S: Scn, f: number, o: {gaze: V3; tap?: number; who?: Who; trim?: number}) => {
  deskClutter(S, {kb: KB_POS, kbYaw: 0, mouse: MS_POS});
  if (seen(S, [OPS.sit[0], 0.52, OPS.sit[2]], 0.55)) swivelChair(S, OPS.sit, ID);
  const amp = o.tap ?? 1;
  act(S, f, o.who ?? 'sched', {trim: o.trim, p: OPS.sit, deg: 180, sit: {y: OPS.seat}, lean: 6, gaze: o.gaze, poseL: typingPose(f, -1, amp), poseR: typingPose(f, 1, amp)});
};
const Software: Shot['C'] = ({f, end}) => {
  const nm = wf(36, 'skysolver') - 6, un = at(37) - 4;
  const c = cutCam(f, end, [{at: DIP.part2[1], e: [[-3.3, 2.0, -2.4], [-2.5, 1.85, -2.0]], a: [[0.6, 1.2, 3.0], [0.5, 1.15, 2.6]], F: [460, 480]}, {at: nm, e: [[0.66, 1.5, -0.62], [0.56, 1.44, -0.44]], a: [[0.06, 1.05, 0.66], [0.05, 1.05, 0.66]], F: [500, 540]}, {at: un, e: [[1.5, 1.6, -1.35], [1.05, 1.52, -1.25]], a: [[-0.2, 1.12, 0.9], [-0.2, 1.12, 0.9]], F: [500, 520]}], 0.08);
  const close = f >= nm && f < un;
  return (
    <OpsStage f={f} c={c} fp={f < nm ? [0, 1.1, 0.5] : [0, 1.05, 0.66]} fk={f < nm ? 1.6 : close ? 4.4 : 4.2} env={{sh2: f < nm ? 3.4 : 1.9}} people={8} wall={<NetWall f={f} bad={0.18} />} mons={[<Unknown key={0} f={f} n={8} done={8} />, <Solve key={1} f={f} cancel={1e9} near={1e9} legal={1e9} cover={1e9} />, <NetWall key={2} f={f} bad={0.1} />]} build={(S) => typist(S, f, {gaze: [0, 1.06, 0.68], trim: f < nm ? undefined : 0.14})}>
      <Chapter f={f} at={DIP.part2[1] + 2} no="PART 2" title="THE TWO MAPS" />
      <Lab f={f} at={nm + 6} out={un - 4} x={48} y={470} t="SKYSOLVER" sub="CREW RECOVERY SOFTWARE" col={C4.amber} size={22} />
      <Lab f={f} at={wf(37, 'ran') - 4} x={48} y={430} t="OTHER AIRLINES: SAME TOOL, FINE" col="#BFD6F7" size={19} /><Lab f={f} at={wf(37, 'ran') + 10} x={48} y={472} t="PER THE PILOTS' UNION" col={C4.dim} size={15} />
      <Illus f={f} t="ILLUSTRATIVE SCREENS" />
    </OpsStage>
  );
};
const HowItWorks: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(38) - 6, e: [[0.16, 1.16, 0.02], [0.08, 1.12, 0.1]], a: [[0, 1.05, 0.68], [0, 1.05, 0.68]], F: [600, 640]}, {at: wf(38, 'nearby') - 12, e: [[-0.44, 1.14, 0.1], [-0.34, 1.11, 0.16]], a: [[-0.02, 1.05, 0.68], [0, 1.05, 0.68]], F: [600, 640]}, {at: wf(38, 'cover') - 14, e: [[0.13, 1.08, 0.2], [0.05, 1.07, 0.25]], a: [[0.02, 1.05, 0.68], [0.01, 1.05, 0.68]], F: [600, 640]}, {at: at(39) - 6, e: [[1.5, 1.55, -1.35], [1.2, 1.48, -1.15]], a: [[-0.12, 1.06, 0.5], [-0.1, 1.06, 0.5]], F: [520, 560]}], 0.06);
  return (
    <OpsStage f={f} c={c} fp={[0, 1.05, 0.67]} fk={3} people={4} mons={[<Unknown key={0} f={f} n={8} done={8} />, <Solve key={1} f={f} cancel={wf(38, 'cancels')} near={wf(38, 'nearby')} legal={wf(38, 'legal')} cover={wf(38, 'cover')} />, <NetWall key={2} f={f} bad={0.1} />]} build={(S) => typist(S, f, {gaze: [0, 1.06, 0.68]})}>
      <Lab f={f} at={wf(39, 'long')} x={48} y={470} t="ONLY IF IT KNOWS WHERE EVERYBODY IS" col={C4.box} size={20} />
      <Illus f={f} t="ILLUSTRATIVE SCREENS" />
    </OpsStage>
  );
};

/* ═════════════ DENVER: MỘT CƠ TRƯỞNG KẸT LẠI ═════════════ */
const Captain: Shot['C'] = ({f, end}) => {
  const cx = wf(41, 'cancels'), log = at(42) - 4, pile = at(43) - 4, bag: V3 = [0.86, 0, 0.62];
  const c = cutCam(f, end, [
    {at: at(40) - 10, e: [[1.05, 1.62, -1.7], [0.5, 1.66, -1.45]], a: [[-0.7, 1.75, 2.6], [-1.15, 1.95, 2.9]], F: [500, 540]},
    {at: log, e: [[-0.75, 1.52, 2.7], [-0.5, 1.5, 2.45]], a: [[0.58, 1.18, 0.35], [0.56, 1.22, 0.35]], F: [540, 570]},
  ], 0.1);
  const rows: [string, string, string][] = [['PHOENIX', '12:00', f >= cx ? 'CANCELED' : 'BOARDING'], ['NASHVILLE', '12:20', 'CANCELED'], ['DALLAS', '12:35', 'CANCELED'], ['OAKLAND', '12:50', 'CANCELED'], ['ORLANDO', '13:10', 'CANCELED']];
  if (f >= cx) mark('flip', f, cx);
  const board: V3 = [-2.3, 2.3, 3.4], ph: V3 = [0.36, 1.15, 0.86];
  return (
    <GateStage f={f} c={c} air="storm" fp={f < log ? [-2.6, 2.3, 3.4] : [0.5, 1.4, 0.35]} fk={f < log ? 1.6 : 4} over={{fids: <FidsBoard c={c} rows={rows} />}} build={(S) => {
      const r = rollaboard(S, bag, 176);
      const sigh = 1.6 * Math.sin(f * 0.042) + 2.2 * ramp(f, cx, 18) * (1 - ramp(f, cx + 24, 30));
      act(S, f, 'denver', {p: [0.5, 0, 0.35], deg: f < log ? 154 : 172, lean: 1.4 + sigh, twist: 2.8 * Math.sin(f * 0.028), ...lookChain(f, [{at: 0, p: [-1.6, 1.4, 6]}, {at: at(41) + 8, p: board}, {at: cx + 40, p: [-2.4, 1.0, 8]}, {at: log + 12, p: ph}, {at: pile, p: [-1.6, 1.5, 3.2]}]), poseR: {...gripWrap(r.grip, r.axis, nrm3([0.12, -1, 0.1]), [1, 0.1, 0.1], 1, 0.0125)}});
      extra(S, f, 3, {p: [-1.9, 0, 1.4], deg: 170, lean: 1.5 + 1.3 * Math.sin(f * 0.038 + 0.8), twist: 3 * Math.sin(f * 0.024 + 1.2), ...lookChain(f, [{at: 0, p: board}, {at: cx + 26, p: [-2.7, 1.5, 1.9]}, {at: log + 10, p: board}])});
      extra(S, f, 12, {p: [-2.7, 0, 1.9], deg: 160, lean: 2 + 1.2 * Math.sin(f * 0.043 + 2.4), twist: 2.6 * Math.sin(f * 0.029 + 2.1), ...lookChain(f, [{at: 0, p: board}, {at: cx + 18, p: [-1.8, 1.2, 6.2]}])});
      extra(S, f, 24, {p: [1.9, 0, 2.2], deg: 200, crew: true, lean: 1 + 1.4 * Math.sin(f * 0.035 + 4.1), twist: 3.4 * Math.sin(f * 0.022 + 0.5), ...lookChain(f, [{at: 0, p: board}, {at: cx + 32, p: [-0.8, 1.45, 3.8]}])});
    }}>
      <Lab f={f} at={at(40) + 4} out={log - 8} x={48} y={64} t="DENVER → PHOENIX" sub="NOON FLIGHT" size={20} />
      <Stat f={f} at={wf(41, '11') - 2} out={log - 6} x={64} y={424} t="11:40" small="CANCELED" size={76} />
      <Lab f={f} at={wf(42, 'nobody')} x={48} y={64} t="CHANGE NOT LOGGED" col={C4.box} size={21} />
      {f >= pile && Array.from({length: 9}, (_, i) => { const k = springOut(clamp((f - pile - i * 4) / 14)); return k > 0.01 && <g key={i} transform={`translate(716 ${f1(470 - i * 26 - 20 * (1 - k))})`} opacity={f2(clamp(k))}><rect width={196} height={21} fill={i === 8 ? C4.box : '#17253C'} opacity={0.92} /><text x={10} y={15.5} fontFamily={DISP} fontSize={14} fontWeight={600} letterSpacing={1} fill={i === 8 ? C4.night : C4.dim}>{i === 8 ? 'YOU' : 'UNLOGGED CHANGE'}</text></g>; })}
      <Illus f={f} />
    </GateStage>
  );
};
const Computer: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(44) - 8, e: [[-0.12, 1.12, 0.06], [-0.02, 1.1, 0.14]], a: [[0, 1.05, 0.68], [0, 1.05, 0.68]], F: [620, 660]}, {at: at(45) - 6, e: [[0.42, 1.14, 0.1], [0.33, 1.11, 0.16]], a: [[0.01, 1.05, 0.68], [0, 1.05, 0.68]], F: [600, 640]}, {at: at(46) - 6, e: [[0.02, 1.07, 0.14], [0.0, 1.06, 0.19]], a: [[-0.1, 1.045, 0.68], [-0.1, 1.045, 0.68]], F: [600, 630]}], 0.05);
  return (
    <OpsStage f={f} c={c} fp={[0, 1.05, 0.67]} fk={3} people={4} mons={[<Unknown key={0} f={f} n={8} done={8} />, <Believes key={1} f={f} leave={wf(44, 'noon') - 10} arrive={wf(45, 'phoenix')} next={wf(46, 'three') - 4} />, <NetWall key={2} f={f} bad={0.2} />]} build={(S) => typist(S, f, {gaze: [0.1, 1.06, 0.68]})}>
      <Stat f={f} at={wf(45, 'two') - 2} x={64} y={424} t="14:00" small="NOT LOGGED" size={70} />
      <Illus f={f} />
    </OpsStage>
  );
};

/* ═════════════ CẢNH CHỦ ĐẠO: HAI MẶT PHẲNG NƯỚC MỸ ═════════════ */
export type Thread = {a: CityId; b: CityId; t0: number; s: number};
/** n sợi: a = chỗ hệ thống tưởng, b = chỗ người thật đang đứng; t0 = lúc xuất hiện 0..1 */
export const THREADS: Thread[] = Array.from({length: 380}, (_, i) => { const a = SWA[Math.floor(rnd(i * 3.17 + 1) * SWA.length)]; let b = SWA[Math.floor(rnd(i * 7.31 + 5) * SWA.length)]; const q = SWA.filter((x) => x !== a).sort((x, y) => Math.abs(Math.hypot(CITY[x][0] - CITY[a][0], CITY[x][1] - CITY[a][1]) - 110 - 230 * rnd(i * 2.3)) - Math.abs(Math.hypot(CITY[y][0] - CITY[a][0], CITY[y][1] - CITY[a][1]) - 110 - 230 * rnd(i * 2.3))); if (rnd(i * 9.9) > 0.18) b = q[Math.floor(rnd(i * 1.7) * 5)]; return {a, b: b === a ? q[0] : b, t0: (i + rnd(i * 4.4) * 14) / 394, s: rnd(i * 6.1)}; });
export type Gap = {y: number; off: V3};
const upP = (id: CityId, g: Gap): V3 => add3(cityP(id, g.y + 0.004), g.off);
/** một sợi căng: hai đầu bám mặt bản đồ, bụng võng nhẹ, rung theo nhịp */
const threadPts = (A: V3, B: V3, f: number, s: number, slack: number, n = 8): V3[] => Array.from({length: n + 1}, (_, i) => { const t = i / n, w = Math.sin(t * Math.PI), p = mix3(A, B, 0.5 * t + 0.5 * ez(t)); return [p[0] + w * 0.012 * Math.sin(f * 0.16 + s * 40), lerp(A[1], B[1], t) - w * slack, p[2] + w * 0.012 * Math.cos(f * 0.13 + s * 60)]; });
export const Threads: React.FC<{c: HCam; f: number; g: Gap; n: number; k?: number; glow?: number}> = ({c, f, g, n, k = 1, glow = 1}) => {
  const T = ['', '', ''], U: React.ReactNode[] = [], D: React.ReactNode[] = [], H: React.ReactNode[] = []; let TL = '';
  THREADS.forEach((q, i) => {
    const o = clamp((n - q.t0) * 24); if (o <= 0.02) return;
    const A = upP(q.a, g), B = cityP(q.b, 0.056), P = threadPts(A, mix3(A, B, ez(o)), f, q.s, 0.02).map((p) => pj(c, p));
    T[Math.min(2, Math.floor(q.s * 3))] += `M${P.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}`;
    if (i % 3 === 0 && o > 0.9) { const t = (f * (0.011 + 0.008 * rnd(i * 2.9)) + rnd(i * 5.7)) % 1, [d, q] = comet(P, t, 0.17); TL += d; H.push(<circle key={i} cx={f1(q[0])} cy={f1(q[1])} r={1.9} opacity={f2(Math.min(1, t * 7, (1 - t) * 7))} />); }
    if (i % 2 === 0) { const a = P[0], b = P[8]; U.push(<circle key={i} cx={f1(a[0])} cy={f1(a[1])} r={1.7} />); D.push(<circle key={i} cx={f1(b[0])} cy={f1(b[1])} r={2} opacity={f2(o)} />); }
  });
  return (
    <g fill="none" strokeLinecap="round" opacity={f2(k)}>
      {T.map((d, i) => d && <g key={i}><path d={d} stroke={C4.box} strokeWidth={5.5} strokeOpacity={f2(0.07 * glow)} /><path d={d} stroke={['#FF5B00', '#FF7A2B', '#FF9B5C'][i]} strokeWidth={[1.5, 1.1, 0.8][i]} strokeOpacity={[0.85, 0.7, 0.6][i]} /></g>)}
      {TL && <path d={TL} stroke="#FFF0E2" strokeWidth={1.7} strokeOpacity={0.75} />}<g fill="#FFF6EE">{H}</g>
      <g fill="#E4EFFF">{U}</g><g fill={C4.box}>{D}</g>
    </g>
  );
};
/** sân khấu hai tầng: SYSTEM MAP (kính in lưới) treo trên REALITY (địa hình thật) */
export const TwinStage: React.FC<{f: number; c: HCam; g: Gap; hot?: number; sysK?: number; lampsU?: Lamp[]; lampsD?: Lamp[]; children?: React.ReactNode; names?: number; /** chỗ neo chữ REALITY: mép phải (mặc định) hoặc trái */ realLeft?: boolean; extra?: Partial<StageP>}> = ({f, c, g, hot = 0, sysK = 1, lampsU = [], lampsD = [], children, names = 1, realLeft, extra: ex}) => {
  const P = add3([0, g.y, 0], g.off), L = mapLights(1);
  return (
    <MapStage f={f} c={c} glassy fd={14} L={[...L, {p: [0, g.y * 0.5, -0.2], c: [1.5 * hot, 0.56 * hot, 0.08 * hot], r: 0.9}]} {...ex} over={{us: <Borders c={c} />}} build={(S) => {
      table(S); plate(S, {lamps: [...SWA.map((i) => lamp(i, 0.16 + 0.34 * hot, {r: 0.05, c: hot > 0.05 ? C4.box : undefined})), ...lampsD]});
      if (sysK > 0.01) plate(S, {y: g.y, kind: 'system', id: 'sys', off: g.off, tr: lerp(0.9, 0.3, sysK), lamps: [...SWA.map((i) => lamp(i, 0.3, {r: 0.035})), ...lampsU].map((l) => ({...l, x: l.x + g.off[0], z: l.z + g.off[2]}))});
    }}>
      {children}
      <g opacity={f2(sysK)}><Shifted c={c} g={g} /></g>
      <Pin3 c={c} p={add3(P, [-1.86, 0, 1.12])} f={f} at={names > 0 ? -99 : 1e9} t="SYSTEM MAP (SKYSOLVER)" size={18} dy={-16} dx={0} anchor="start" ink="#CFE2FF" />
      <Pin3 c={c} p={realLeft ? [-1.78, 0.05, -0.3] : [1.02, 0.05, -1.2]} f={f} at={names > 0 ? -99 : 1e9} t="REALITY" size={18} dy={realLeft ? 34 : 14} anchor={realLeft ? 'start' : 'end'} ink={hot > 0.3 ? '#FF9B5C' : C4.ink} />
    </MapStage>
  );
};
/** ranh giới bang của tầng trên (tầng này có thể trượt ngang nên không dùng over theo id) */
const Shifted: React.FC<{c: HCam; g: Gap}> = ({c, g}) => <Borders c={{...c, X: c.X - g.off[0], Y: c.Y, Z: c.Z - g.off[2]}} y={g.y + g.off[1]} col="#A9CBF2" coast="#E2EEFF" k={0.3} ck={0.8} />;
const GAP_Y = 1.16;
/** một chấm "bạn": vòng ngắm + nhãn */
const You: React.FC<{c: HCam; p: V3; f: number; at: number; t: string; sub: string; col: string; to: [number, number]; anchor?: 'start' | 'end'; out?: number}> = ({c, p, f, at: a, ...r}) => <><Lead c={c} p={p} f={f} at={a} {...r} size={19} /><Ripple c={c} p={p} f={f} at={a} out={r.out} R={0.26} per={54} col={r.col} w={2.4} /></>;
const TwoMaps: Shot['C'] = ({f, end}) => {
  const lift = wf(47, 'two') - 8, u = ez((f - lift) / 48), px = wf(48, 'phoenix') - 6, dn = wf(49, 'denver') - 6, fx = wf(50, 'quick') - 4, fix = ez((f - fx) / 22);
  const c = cutCam(f, end, [{at: at(47) - 6, e: [[-0.35, 2.5, -4.2], [-0.45, 2.85, -4.75]], a: [[-0.12, 0.45, 0.0], [-0.05, 0.6, 0.0]], F: [880, 980]}, {at: at(48) - 6, e: [[-1.5, 2.3, -3.9], [-1.3, 2.34, -3.8]], a: [[-0.5, 0.72, 0.0], [-0.52, 0.72, 0.0]], F: [1020, 1080]}, {at: dn - 8, e: [[-1.55, 1.72, -3.5], [-1.15, 2.15, -3.75]], a: [[-0.5, 0.52, 0.0], [-0.52, 0.6, 0.0]], F: [1040, 1080]}, {at: at(50) - 8, e: [[-1.15, 2.15, -3.75], [-0.9, 2.3, -4.0]], a: [[-0.52, 0.6, 0.0], [-0.4, 0.6, 0.0]], F: [1080, 1040]}], 0.05);
  const g: Gap = {y: lerp(0.075, GAP_Y, u), off: [0, 0, 0]}, sys = mix3(upP('PHX', g), upP('DEN', g), fix), real = cityP('DEN', 0.056), k = ez((f - dn - 4) / 20);
  mark('split', f, lift); mark('snap', f, fx + 14);
  return (
    <TwinStage f={f} c={c} g={g} realLeft sysK={ramp(f, lift - 6, 16)} names={u > 0.9 ? 1 : 0} lampsU={f >= px ? [{x: sys[0], z: sys[2], k: 0.8, r: 0.09, c: fix > 0.9 ? [88, 214, 141] : [207, 226, 255]}] : []} lampsD={f >= dn ? [lamp('DEN', 0.8, {r: 0.11, c: fix > 0.9 ? C4.green : C4.box})] : []}>
      {k > 0 && <Path3 c={c} pts={threadPts(sys, mix3(sys, real, k), f, 0.3, 0.02 * (1 - fix), 16)} col={fix > 0.9 ? C4.green : C4.box} w={3} glow />}
      {k > 0.95 && <Pulse c={c} pts={threadPts(sys, real, f, 0.3, 0.02 * (1 - fix), 16)} f={f} at={dn + 24} per={34} n={2} r={3.4} k={1 - fix} />}
      {fix > 0.9 && <Ripple c={c} p={real} f={f} at={fx + 18} R={0.34} per={50} col={C4.green} w={2.6} />}
      <You c={c} p={sys} f={f} at={px} t="YOU, IN PHOENIX" sub="THE COMPUTER'S MAP" col="#CFE2FF" to={[640, 40]} out={fx} />
      <You c={c} p={real} f={f} at={dn} t="YOU, IN DENVER" sub="THE REAL ONE" col={C4.box} to={[640, 438]} out={fx} />
      <Stat f={f} at={wf(49, 'looking') - 6} out={fx - 2} x={64} y={424} n={{to: 602, dur: 26}} small="MILES APART" sub="DENVER TO PHOENIX" size={74} />
      <Lab f={f} at={fx + 10} x={640} y={438} t="ONE CREW: A QUICK FIX" col={C4.green} size={21} />
      <Illus f={f} />
    </TwinStage>
  );
};
/** 1.000 rồi hơn 1.400 chuyến hủy: sợi cam tràn ra, hai tầng trượt lệch nhau */
const Apart: Shot['C'] = ({f, end}) => {
  const k1 = wf(51, 'about') - 4, k2 = wf(52, 'more') - 4, dr = wf(53, 'two') - 4, u = ez((f - dr) / 90);
  const n = 0.36 * ez((f - k1) / 60) + 0.34 * ez((f - k2) / 50) + 0.34 * ez((f - at(53)) / 150);
  const c = cutCam(f, end, [{at: at(51) - 8, e: [[0.1, 2.95, -5.1], [0.6, 2.75, -4.9]], a: [[-0.32, 0.56, 0], [-0.3, 0.58, 0]], F: [900, 900]}, {at: at(52) - 6, e: [[1.75, 2.3, -4.2], [1.4, 2.2, -4.3]], a: [[-0.02, 0.58, 0], [-0.04, 0.58, 0]], F: [900, 920]}, {at: at(53) - 4, e: [[-1.9, 1.75, -4.0], [-1.6, 1.8, -4.2]], a: [[-0.3, 0.6, 0], [-0.28, 0.62, 0]], F: [900, 900]}, {at: dr - 8, e: [[-0.9, 2.3, -5.2], [0.1, 2.5, -5.5]], a: [[-0.2, 0.64, 0], [-0.2, 0.68, 0]], F: [900, 900]}], 0.06);
  const g: Gap = {y: GAP_Y + 0.16 * u, off: [0.34 * u, 0, -0.1 * u]};
  mark('burst', f, k1); mark('burst', f, k2); mark('drift', f, dr);
  return (
    <TwinStage f={f} c={c} g={g} hot={clamp(n * 1.1)}>
      <Threads c={c} f={f} g={g} n={n} />
      <Stat f={f} at={k1} out={at(52) - 4} x={64} y={424} n={{to: 1000, dur: 40, pre: '~'}} small="CANCELED" sub="DEC 22" size={80} />
      <Stat f={f} at={k2} out={dr - 6} x={64} y={424} n={{to: 1400, from: 1000, dur: 30, suf: '+'}} small="CANCELED" sub="DEC 23" size={80} />
      <Lab f={f} at={dr} x={48} y={470} t="DRIFTING APART" col={C4.box} size={24} />
      <Illus f={f} t="SCHEMATIC" />
    </TwinStage>
  );
};
/** vào sát vài sợi: hệ thống ghi một nơi, người ở nơi khác */
const WrongCity: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(54) - 8, e: [[1.5, 2.35, -3.5], [1.75, 2.25, -3.3]], a: [[-0.12, 0.62, 0.0], [-0.08, 0.6, 0.0]], F: [690, 715]}, {at: wf(54, 'cities') - 12, e: [[1.3, 1.5, -2.75], [1.55, 1.42, -2.55]], a: [[0.2, 0.66, -0.05], [0.22, 0.64, -0.05]], F: [640, 670]}], 0.06), g: Gap = {y: GAP_Y + 0.16, off: [0.34, 0, -0.1]};
  const a = wf(54, 'cities'), P: [CityId, CityId][] = [['STL', 'BWI'], ['MCO', 'ATL']];
  return (
    <TwinStage f={f} c={c} g={g} hot={1} names={0}>
      <Threads c={c} f={f} g={g} n={0.62} k={0.5} />
      {P.map(([s, r], i) => <g key={i}><Path3 c={c} pts={threadPts(upP(s, g), cityP(r, 0.056), f, 0.2 + i, 0.01, 14)} col="#FFD0B0" w={3.2} glow k={vis(f, a - 30 + i * 16)} /><Pulse c={c} pts={threadPts(upP(s, g), cityP(r, 0.056), f, 0.2 + i, 0.01, 14)} f={f} at={a - 20 + i * 16} per={38} r={3.6} /><Ripple c={c} p={upP(s, g)} f={f} at={a - 26 + i * 16} R={0.2} col="#CFE2FF" w={2.2} /><Ripple c={c} p={cityP(r, 0.06)} f={f} at={a - 6 + i * 16} R={0.24} w={2.6} /></g>)}
      <Lab f={f} at={a - 26} x={914} y={84} anchor="end" t="SYSTEM: ONE CITY" col="#CFE2FF" size={18} /><Lab f={f} at={a - 6} x={914} y={452} anchor="end" t="CREW: ANOTHER" col={C4.box} size={18} />
      <Quote f={f} at={wf(54, 'vice')} x={40} y={60} w={346} lines={['Crews were stuck in cities', "the system didn't have", 'them in.']} who="FLIGHT ATTENDANTS' UNION" src="VICE PRESIDENT, TWU LOCAL 556 · PARAPHRASED" col={C4.box} />
      <Illus f={f} t="SCHEMATIC" />
    </TwinStage>
  );
};

/* ═════════════ PHẦN MỀM VẪN CHẠY ═════════════ */
const Running: Shot['C'] = ({f, end}) => {
  const un = wf(57, 'untangle') - 10, pt = at(58) - 6, k = ez((f - at(57)) / 80);
  const c = cutCam(f, end, [{at: at(55) - 6, e: [[-1.15, 1.55, -0.95], [-0.82, 1.46, -0.72]], a: [[0.05, 1.04, 0.66], [0.04, 1.05, 0.66]], F: [520, 560]}, {at: un - 24, e: [[0.1, 1.12, 0.04], [0.0, 1.06, 0.2]], a: [[0, 1.05, 0.68], [0, 1.05, 0.68]], F: [600, 640]}, {at: pt, e: [[1.75, 1.7, -1.5], [1.45, 1.62, -1.2]], a: [[-0.05, 1.05, 0.5], [-0.05, 1.05, 0.5]], F: [500, 520]}], 0.07);
  return (
    <OpsStage f={f} c={c} fp={[0, 1.05, 0.66]} fk={3} people={7} wall={<NetWall f={f} bad={0.55} />} mons={[<Unknown key={0} f={f} n={9} />, <Tangle key={1} f={f} k={0.2 + 0.8 * k} />, <NetWall key={2} f={f} bad={0.6} />]} build={(S) => { deskClutter(S); swivelChair(S, OPS.sit, ID); act(S, f, 'sched', {trim: 0.14, p: OPS.sit, deg: 180, sit: {y: OPS.seat}, lean: 4 + 1.3 * Math.sin(f * 0.046), twist: 2.2 * Math.sin(f * 0.025), ...lookChain(f, [{at: 0, p: [0, 1.06, 0.68]}, {at: pt + 10, p: [-0.66, 1.04, 0.56]}, {at: at(59), p: [0.05, 0.78, 0.3]}]), poseL: restOn([-0.19 + 0.004 * Math.sin(f * 0.04), 0.7415, 0.0], [0, 1, 0], [0.35, 0, 1], -1), poseR: restOn([0.2, 0.7415, 0.0 + 0.004 * Math.cos(f * 0.045)], [0, 1, 0], [-0.35, 0, 1], 1)}); }}>
      <Quote f={f} at={wf(55, 'never') - 6} out={at(56) - 6} x={572} y={70} w={336} lines={['SkySolver never', 'stopped working.']} who="SOUTHWEST, TO THE SENATE" src="PARAPHRASED" col="#8FC0F2" />
      <Quote f={f} at={wf(56, 'generally') - 4} out={un - 28} x={572} y={70} w={336} lines={['It generally did what it', 'was designed to do.']} who="BOB JORDAN, CEO" src="PARAPHRASED" col="#8FC0F2" />
      <Lab f={f} at={un} out={pt - 4} x={48} y={470} t="COULDN'T UNTANGLE IT" col={C4.box} size={21} />
      <Lab f={f} at={wf(59, 'nobody')} x={48} y={470} t="NOT DESIGNED FOR THIS" col={C4.box} size={24} />
      <Illus f={f} t="ILLUSTRATIVE SCREENS" />
    </OpsStage>
  );
};

/* ═════════════ CAO TRÀO: CUỘC GỌI CHỜ ═════════════ */
const H3 = wf(63, 'three'), H8 = wf(63, 'eight'), H12 = wf(63, 'twelve'), H17 = at(64);
/** số giờ trên máy: chạy thật từng giây rồi nhảy theo đúng tiếng đọc 3 → 8 → 12 → 17 */
export const holdHours = (f: number) => { const j = (a: number, d = 9) => easeOutExpo(clamp((f - a) / d)); return 0.62 + (f - at(60)) / 108000 + (3 - 0.62) * j(H3) + 5 * j(H8) + 4 * j(H12) + 5 * j(H17 + 2, 12); };
const Steps: React.FC<{f: number; out?: number}> = ({f, out}) => <g>{([[3, H3], [8, H8], [12, H12], [17, H17 + 2]] as const).map(([h, a], i) => { const k = springOut(clamp((f - a) / 12)), last = i === 3; if (f >= a) mark(last ? 'peak' : 'tick', f, a); return f >= a && <g key={h} transform={`translate(${last ? 748 : 660} ${last ? 380 : 96 + i * 74}) scale(${f2(k)})`} opacity={f2(1 - ramp(f, out ?? 1e9, 10))}><text textAnchor={last ? 'middle' : 'start'} fontFamily={DISP} fontSize={last ? 150 : 58 + i * 6} fontWeight={700} fill={last ? C4.box : C4.ink} opacity={last ? 1 : f >= H17 ? 0.45 : 1} stroke={C4.night} strokeWidth={6} strokeOpacity={0.5} paintOrder="stroke">{h}h</text></g>; })}</g>;
const OnTheFloor: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(60) - 6, e: [[0.2, 0.5, -0.62], [0.12, 0.36, -0.44]], a: [[0.05, 0.02, 0.05], [0.05, 0.0, 0.02]], F: [620, 700]}, {at: at(62) - 6, e: [[0.13, 0.31, -0.3], [0.11, 0.28, -0.265]], a: [[0.062, 0.0, 0.012], [0.06, 0, 0.01]], F: [700, 740]}, {at: at(63) - 5, e: [[-0.16, 0.3, -0.26], [-0.11, 0.26, -0.23]], a: [[0.05, 0.0, 0.01], [0.055, 0, 0.008]], F: [680, 720]}, {at: at(64) - 5, e: [[0.11, 0.24, -0.22], [0.1, 0.215, -0.195]], a: [[0.06, 0.0, 0.01], [0.058, 0, 0.008]], F: [720, 760]}], 0.1);
  const hot = ramp(f, H17, 10), h = holdHours(f), all = wf(61, 'all');
  return (
    <PhoneStage f={f} c={c} yaw={10} fp={PHP} glow={1 + hot} screen={<HoldScreen hours={h} f={f} hot={hot} />} build={(S) => armOnCarpet(S)}>
      <Lab f={f} at={wf(60, 'telephone')} out={all - 6} x={48} y={470} t="THE TELEPHONE" col={C4.amber} size={22} />
      <Lab f={f} at={all} out={at(62) - 6} x={48} y={470} t="ALL AT ONCE" col={C4.box} size={22} />
      <Lab f={f} at={wf(62, 'screenshots')} x={48} y={470} t="HOLD TIMES" sub="SCREENSHOTS SENT TO THE UNION" col={C4.box} size={20} />
      <Steps f={f} />
    </PhoneStage>
  );
};
/** thanh giờ làm còn lại: đầy → tụt qua vạch 14h, 9h → vùng đỏ */
const DutyBar: React.FC<{f: number; at: number; lim: number; burn: [number, number]}> = ({f, at: a, lim, burn}) => {
  const k = vis(f, a); if (k <= 0.01) return null;
  const X0 = 596, Y0 = 92, W = 58, H = 340, v = lerp(1, 0.04, ez((f - burn[0]) / (burn[1] - burn[0]))), y = (h: number) => Y0 + H * (1 - h / 14), red = clamp((0.42 - v) / 0.12), l = easeOutExpo(clamp((f - lim) / 16));
  mark('gauge', f, a); mark('red', f, Math.round(lerp(burn[0], burn[1], 0.62)));
  return (
    <g opacity={f2(k)}>
      <rect x={X0 - 18} y={Y0 - 50} width={330} height={H + 92} fill={C4.night} opacity={0.82} /><text x={X0} y={Y0 - 22} fontFamily={DISP} fontSize={19} fontWeight={600} letterSpacing={2} fill={C4.ink}>DUTY TIME LEFT</text>
      <rect x={X0} y={Y0} width={W} height={H} fill="#142038" /><rect x={X0} y={y(3.6)} width={W} height={f1(Y0 + H - y(3.6))} fill={C4.red} opacity={0.34} />
      <rect x={X0} y={f1(Y0 + H * (1 - v))} width={W} height={f1(H * v)} fill={red > 0.5 ? C4.red : C4.amber} /><path d={`M${X0 - 6} ${f1(Y0 + H * (1 - v))}H${X0 + W + 10}`} stroke={C4.ink} strokeWidth={2.4} />
      {[0, 2, 4, 6, 8, 10, 12, 14].map((h) => <path key={h} d={`M${X0 + W + 4} ${f1(y(h))}h7`} stroke={C4.dim} strokeWidth={1} />)}
      <g opacity={f2(l)}><rect x={X0 + W + 16} y={f1(y(14))} width={f1(10)} height={f1(y(9) - y(14))} fill={C4.box} /><text x={X0 + W + 38} y={f1((y(14) + y(9)) / 2 - 4)} fontFamily={DISP} fontSize={40} fontWeight={700} fill={C4.ink}>9–14h</text><text x={X0 + W + 38} y={f1((y(14) + y(9)) / 2 + 20)} fontFamily={DISP} fontSize={18} fontWeight={600} letterSpacing={2} fill={C4.box}>DUTY LIMIT</text><text x={X0 + W + 38} y={f1((y(14) + y(9)) / 2 + 40)} fontFamily={DISP} fontSize={13.5} fontWeight={500} letterSpacing={0.8} fill={C4.dim}>PILOTS, BY START TIME AND FLIGHTS</text></g>
      <text x={X0 + W / 2} y={Y0 + H + 26} textAnchor="middle" fontFamily={DATA} fontSize={16} fontWeight={700} fill={red > 0.5 ? '#FF7A6E' : C4.ink}><HM t={`${Math.floor(14 * v)}:${String(Math.floor((14 * v * 60) % 60)).padStart(2, '0')}`} /></text>
      <g opacity={f2(red)}><text x={X0 + W + 38} y={Y0 + H - 16} fontFamily={DISP} fontSize={20.5} fontWeight={700} letterSpacing={0.6} fill="#FF7A6E">NEVER LEFT THE GROUND</text></g>
    </g>
  );
};
const Duty: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(65) - 8, e: [[0.2, 0.3, -0.28], [0.18, 0.27, -0.25]], a: [[0.098, 0.0, 0.0], [0.094, 0, 0.002]], F: [700, 740]}, {at: at(66) - 6, e: [[-0.02, 0.34, -0.33], [0.02, 0.3, -0.29]], a: [[0.085, 0.0, 0.0], [0.085, 0, 0.0]], F: [700, 740]}, {at: wf(66, 'depending') - 6, e: [[0.33, 0.26, -0.17], [0.3, 0.24, -0.16]], a: [[0.095, 0.0, 0.0], [0.095, 0, 0.0]], F: [700, 740]}, {at: at(67) - 6, e: [[0.15, 0.23, -0.22], [0.14, 0.2, -0.19]], a: [[0.092, 0.0, 0.002], [0.09, 0, 0.004]], F: [700, 760]}], 0.1);
  return (
    <PhoneStage f={f} c={c} yaw={10} fp={PHP} glow={2} screen={<HoldScreen hours={holdHours(f)} f={f} hot={1} />} build={(S) => armOnCarpet(S)}>
      <Lab f={f} at={wf(65, 'duty') - 4} out={at(66) - 4} x={48} y={470} t="WAITING COUNTS AS DUTY" col={C4.amber} size={20} />
      <Lab f={f} at={at(66) + 10} x={48} y={470} t="STILL ON HOLD" col={C4.box} size={20} />
      <DutyBar f={f} at={wf(65, 'legal') - 14} lim={wf(66, 'nine') - 2} burn={[wf(65, 'duty'), wf(67, 'without')]} />
      <Illus f={f} t="ILLUSTRATIVE GAUGE" />
    </PhoneStage>
  );
};

/* ═════════════ CƠ TRƯỞNG SETH KORNBLUM, ORANGE COUNTY, 25/12 ═════════════ */
/** tờ danh sách cầm hai tay trước ngực: giấy cong, ngón cái đè mặt trước, bốn ngón đỡ mặt sau */
const heldList = (p: V3, deg: number, o: {y?: number; z?: number; bend?: number; tilt?: number} = {}): {s: Sheet; poseL: ReturnType<typeof gripPaper>; poseR: ReturnType<typeof gripPaper>; m: V3} => {
  const a = (deg * Math.PI) / 180, F: V3 = [Math.sin(a), 0, -Math.cos(a)], R: V3 = [-Math.cos(a), 0, -Math.sin(a)], t = ((o.tilt ?? 46) * Math.PI) / 180, D = nrm3(add3(mul3(F, -Math.sin(t)), [0, 1, 0], -Math.cos(t))), m = add3(add3(p, F, o.z ?? 0.4), [0, 1, 0], o.y ?? 1.17), s = sheet('list', m, R, D, 0.216, 0.279, o.bend ?? 6, 7, {add: [17, 7, 1, 0, 0, -2, -6], arch: 1});
  return {s, m, poseL: gripPaper(s, -1, 0.6), poseR: gripPaper(s, 1, 0.6)};
};
const KP: V3 = [0.9, 0, 0.2], KDEG = 164;
const PAX: [number, number, number][] = [[-1.6, 4.4, 180], [-0.98, 4.4, 180], [0.26, 4.4, 180]];
const Orange: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(68) - 8, e: [[1.52, 1.72, -0.7], [1.42, 1.68, -0.48]], a: [[0.35, 1.42, 3.0], [0.42, 1.36, 3.0]], F: [520, 560]}, {at: wf(68, 'planeload') - 10, e: [[-0.62, 1.5, 2.7], [-0.4, 1.48, 2.48]], a: [[1.12, 1.32, 0.2], [1.08, 1.34, 0.2]], F: [900, 940]}], 0.1), h = heldList(KP, KDEG, {y: 1.17 + 0.005 * Math.sin(f * 0.052), tilt: 46 + 1.2 * Math.sin(f * 0.036)}), front = f >= wf(68, 'planeload') - 10;
  return (
    <GateStage f={f} c={c} air="dusk" fids={false} fp={front ? [0.9, 1.4, 0.1] : [0.8, 1.3, 0.55]} fk={front ? 4 : 3} over={{...sheetOver(c, h.s, 300, 388, <CrewList />), sign: <SignBoard c={c} dest="PHOENIX" time="2:15 PM" status="DELAYED" col={C4.amber} />}} build={(S) => {
      sheetGeo(S, h.s); act(S, f, 'kornblum', {p: KP, deg: KDEG, lean: 3 + 1.2 * Math.sin(f * 0.044), twist: 2.2 * Math.sin(f * 0.026), ...lookChain(f, [{at: 0, p: [0.7, 0.9, 9]}, {at: wf(68, 'captain') + 14, p: [1.35, 0.8, 1.9]}, {at: wf(68, 'captain') + 32, p: h.m}, {at: wf(68, 'planeload') - 16, p: [0.1, 1.1, 4.4]}, {at: wf(68, 'missing') - 6, p: h.m}]), poseL: h.poseL, poseR: h.poseR});
      if (!front) PAX.forEach(([x, z, d], i) => extra(S, f, i + 5, {p: [x, 0, z], deg: d, sit: {y: 0.46}, lean: 2 + 1.3 * Math.sin(f * (0.035 + i * 0.007) + i * 1.9), twist: 3 * Math.sin(f * 0.025 + i * 2.1), gaze: mix3([-2.4, 0.2, 20], [3.1, 2.5, 3.7], 0.5 + 0.5 * Math.sin(f * 0.024 + i * 2.3))}));
      else extra(S, f, 8, {p: [3.5, 0, -1.7], deg: 232, lean: 1.5 + 1.1 * Math.sin(f * 0.042 + 1), twist: 2.5 * Math.sin(f * 0.028), gaze: [-3, 1.3, 1.5]});
    }}>
      <Lab f={f} at={at(68) + 6} x={48} y={64} t="DEC 25, ORANGE COUNTY" sub="CAPTAIN SETH KORNBLUM · ILLUSTRATION" size={20} />
      <Lab f={f} at={wf(68, 'one')} x={48} y={470} t="ONE FLIGHT ATTENDANT MISSING" col={C4.box} size={21} />
    </GateStage>
  );
};
/** da bàn tay cận cảnh: ửng hồng mềm quanh hai khớp ngón cái, vài nếp gấp mảnh ngang khớp; không lộ ranh giữa các khối ghép */
const palmSkin = (j: V3, m: V3): Mat => { const base = skinMat('#BB8D73', {seed: 21, red: 0.2}), ax = nrm3(sub3(j, m)); return (h) => { h.tag = 0; base(h); const v = sub3([h.x, h.y, h.z], j), d = Math.hypot(...v), t = v[0] * ax[0] + v[1] * ax[1] + v[2] * ax[2], e = Math.hypot(h.x - m[0], h.y - m[1], h.z - m[2]); mixc(h, [196, 112, 92], 0.26 * Math.exp(-((d / 0.014) ** 2)) + 0.16 * Math.exp(-((e / 0.019) ** 2))); if (d < 0.02) for (const q of [-0.0034, 0.0004, 0.0038]) seam(h, Math.abs(t - q + 0.0003 * Math.sin((h.x + h.z) * 260)), 0.0007, 0.24); }; };
/** cận tờ danh sách trong hai bàn tay: dòng "ON BOARD" bị gạch cam */
const List: Shot['C'] = ({f, end}) => {
  const h = heldList(KP, KDEG, {y: 1.17 + 0.0028 * Math.sin(f * 0.055), tilt: 46 + 0.8 * Math.sin(f * 0.042)}), A = (KDEG * Math.PI) / 180, Fw: V3 = [Math.sin(A), 0, -Math.cos(A)], Rt: V3 = [-Math.cos(A), 0, -Math.sin(A)], hot = ez((f - wf(70, 'home')) / 12), n = h.s.strips[3].n;
  const c = cutCam(f, end, [{at: at(69) - 6, e: [add3(add3(h.m, n, 0.44), [0.1, 0.08, 0]), add3(add3(h.m, n, 0.37), [0.05, 0.06, 0])], a: [add3(h.m, [0, -0.012, 0]), add3(h.m, [0, -0.016, 0])], F: [640, 660]}], 0.12);
  mark('strike', f, wf(70, 'home'));
  return (
    <GateStage f={f} c={c} air="dusk" fids={false} fp={h.m} fk={5} L={[...gateLights('dusk'), {p: add3(h.m, [0.5, 0.75, -0.55]), c: [0.95, 0.9, 0.82], r: 0.8}]} over={sheetOver(c, h.s, 300, 388, <CrewList hot={hot} hit={4} />, 0.34)} build={(S) => { sheetGeo(S, h.s); for (const [q, sd] of [[h.poseL, -1], [h.poseR, 1]] as const) { const e0 = add3(add3(add3(KP, [0, 1.0, 0]), Rt, sd * 0.3), Fw, 0.06); pilotArm(S, q, add3(q.w, nrm3(sub3(e0, q.w)), 0.27), palmSkin(q.tb!.i, q.tb!.m)); } }}>
      <Lab f={f} at={wf(69, 'list')} out={at(70) - 4} x={48} y={470} t="THE LIST: ON THE TRIP" col="#BFD6F7" size={20} />
      <Lab f={f} at={wf(70, 'home')} x={48} y={470} t="AT HOME" sub={f >= at(71) ? 'HIS FLIGHT IN WAS CANCELED' : 'HUNDREDS OF MILES AWAY'} col={C4.box} size={22} />
      <Illus f={f} />
    </GateStage>
  );
};
/** đi dọc các cổng, tờ danh sách trên tay; máy lùi trước mặt ở cỡ trung */
const GateToGate: Shot['C'] = ({f, end}) => {
  const t0 = at(72) - 6, st = 0.34, d = (f - t0) * 0.0375, x = 4.6 - d, p: V3 = [x, 0, 1.55], deg = -90, h = heldList(p, deg, {y: 1.15 + 0.008 * Math.sin(strideAt(d, st) * 2), z: 0.36, tilt: 52});
  const c = cutCam(f, end, [{at: t0, e: [[x - 1.75, 1.5, 0.35], [x - 1.7, 1.5, 0.45]], a: [[x, 1.28, 1.6], [x, 1.28, 1.6]], F: [500, 510]}], 0.2);
  return (
    <GateStage f={f} c={c} air="dusk" fids={false} fp={[x, 1.3, 1.55]} fk={4} rows={[[[-5.4, 0, 4.4], 0, 4], [[-1.6, 0, 4.4], 0, 4]]} over={sheetOver(c, h.s, 300, 388, <CrewList hot={1} hit={4} />, 0.24)} build={(S) => {
      sheetGeo(S, h.s); act(S, f, 'kornblum', {p, deg, ph: strideAt(d, st), st, ...lookChain(f, [{at: 0, p: add3(h.m, [0, 0, 0])}, {at: wf(72, 'gate') + 4, p: [x - 2.2, 1.5, 3.6]}, {at: wf(72, 'looking') + 6, p: [x - 2.6, 1.4, 0.9]}]), poseL: h.poseL, poseR: h.poseR});
      PAX.forEach(([a, z, g], i) => extra(S, f, i + 5, {p: [a, 0, z], deg: g, sit: {y: 0.46}, lean: 2 + 1.3 * Math.sin(f * 0.038 + i * 2), gaze: mix3([-2.4, 0.2, 20], [x, 1.4, 1.55], 0.4 + 0.4 * Math.sin(f * 0.03 + i))}));
      act(S, f, 'agent', {p: [3.1, 0, 3.78], deg: 0, lean: 1.5 + 1.1 * Math.sin(f * 0.046), twist: 2.5 * Math.sin(f * 0.03), gaze: [x, 1.6, 1.55], poseR: restOn([2.85, DESK_Y, 3.3], [0, 1, 0], [0.25, 0, -1], 1, {s: 0.93})});
    }}>
      <Lab f={f} at={wf(72, 'gate')} x={48} y={470} t="GATE TO GATE" sub="LOOKING FOR SOMEBODY WHO COULD WORK" size={21} />
    </GateStage>
  );
};
/** hai giờ chờ duyệt người thay: tựa quầy, điện thoại áp tai */
const TwoHours: Shot['C'] = ({f, end}) => {
  const P: V3 = [2.32, 0, 2.62], deg = 146, c = cutCam(f, end, [{at: at(73) - 6, e: [[4.5, 1.6, 0.95], [4.2, 1.56, 1.2]], a: [[2.6, 1.34, 2.85], [2.6, 1.36, 2.85]], F: [620, 660]}], 0.1), h = callPose(P, deg, [0, 1.69, 0.09]), u = ez((f - wf(73, 'two')) / 100), s = sheet('list', [2.72, DESK_Y + 0.004, 3.0], [1, 0, -0.1], [-0.1, 0, -1], 0.216, 0.279, -4, 3);
  return (
    <GateStage f={f} c={c} air="dusk" fids={false} fp={[2.35, 1.45, 2.65]} fk={5} over={sheetOver(c, s, 300, 388, <CrewList hot={1} hit={4} />, 0.24)} build={(S) => {
      handset(S, h); sheetGeo(S, s);
      act(S, f, 'kornblum', {p: P, deg, lean: 6 + 1.3 * Math.sin(f * 0.046), twist: 2 * Math.sin(f * 0.025), ...lookChain(f, [{at: 0, p: [2.72, 1.08, 3.0]}, {at: wf(73, 'replacement'), p: [-2, 1.2, 9]}, {at: wf(73, 'phone'), p: [3.5, 1.3, 3.8]}]), poseR: h.pose, poseL: restOn([2.42, DESK_Y, 2.98 + 0.004 * Math.sin(f * 0.05)], [0, 1, 0], [0.45, 0, 1], -1)});
      act(S, f, 'agent', {p: [3.35, 0, 3.8], deg: 10, lean: 1.5 + 1.1 * Math.sin(f * 0.052 + 1.3), twist: 2.5 * Math.sin(f * 0.032), gaze: [2.4, 1.6, 2.7], poseR: restOn([3.18, DESK_Y, 3.33], [0, 1, 0], [0.1, 0, -1], 1, {s: 0.93}), poseL: restOn([3.5, DESK_Y, 3.33], [0, 1, 0], [-0.1, 0, -1], -1, {s: 0.93})});
    }}>
      <Stat f={f} at={wf(73, 'two') - 2} x={896} y={420} t={`${Math.floor(2 * u)}:${String(Math.floor((120 * u) % 60)).padStart(2, '0')}`} small="TO APPROVE ONE REPLACEMENT" size={78} anchor="end" />
      <Lab f={f} at={wf(73, 'phone')} x={48} y={470} t="PHONE LINES SWAMPED" col={C4.box} size={20} />
    </GateStage>
  );
};
/** bảng cổng lật từ 2:15 PM sang 5:22 PM; máy bay cuối cùng cũng lùi khỏi cổng */
const Board: Shot['C'] = ({f, end}) => {
  const fl = wf(75, '5:22') - 6, k = clamp((f - fl) / 9), out = wf(75, 'made') - 4, c = cutCam(f, end, [{at: at(74) - 8, e: [[2.2, 1.6, 0.75], [2.45, 1.66, 1.0]], a: [[2.9, 2.5, 3.7], [2.98, 2.5, 3.7]], F: [560, 590]}, {at: out, e: [[1.1, 1.66, -0.9], [0.9, 1.66, -0.7]], a: [[0.2, 1.98, 6], [0.02, 2.04, 6]], F: [500, 520]}], 0.09), g = (f - out) / 30;
  mark('flip', f, fl + 4);
  return (
    <GateStage f={f} c={c} air="dusk" fids={false} jetOn="gone" fp={f < out ? [3.1, 2.5, 3.72] : [0.6, 1.7, 9]} fk={f < out ? 3 : 1.2} over={{sign: <SignBoard c={c} dest="PHOENIX" time={k < 0.5 ? '2:15 PM' : '5:22 PM'} status={k < 0.5 ? 'DELAYED' : 'DEPARTED'} col={k < 0.5 ? C4.amber : C4.box} flip={k} />}} build={(S) => {
      act(S, f, 'agent', {p: [3.1, 0, 3.8], deg: 0, lean: 1.2 + 1.2 * Math.sin(f * 0.044), twist: 2.2 * Math.sin(f * 0.028), ...lookChain(f, [{at: 0, p: [2.4, 1.5, 0.5]}, {at: fl + 6, p: [2.9, 2.4, 3.2]}]), poseR: restOn([2.85, DESK_Y, 3.32], [0, 1, 0], [0.25, 0, -1], 1, {s: 0.93})});
      // chuyến đó bay được thật: cổng vắng, máy bay đang lấy độ cao ngoài kính (cơ trưởng ở trên máy bay, không còn đứng ở cổng)
      if (f >= out) jet(S, {p: [-2 - 24 * g, 17 + 9 * g, 112 + 26 * g], yaw: -44, pitch: -10, gear: false, win: 0.9, beacon: f % 30 < 4 ? 1 : 0});
    }}>
      <Lab f={f} at={at(74)} out={out - 6} x={48} y={470} t="DEC 25" sub="ORANGE COUNTY → PHOENIX" size={20} />
      <Lab f={f} at={out + 4} x={48} y={470} t="THAT ONE MADE IT OUT" col={C4.green} size={22} />
    </GateStage>
  );
};
/** những tổ bay khác tự ghép người trên hành lang; không ai gọi được Dallas để duyệt */
const WR: Rows = [[[-5.4, 0, 4.4], 0, 4]];
const Wander: Shot['C'] = ({f, end}) => {
  const t0 = at(76) - 6, no = wf(77, 'get') - 6, d = Math.max(0, f - t0) * 0.02, q = ez((f - no + 10) / 24), st = 0.3;
  const c = cutCam(f, end, [{at: t0, e: [[-1.9, 1.5, -0.6], [-1.35, 1.48, -0.15]], a: [[0.35, 1.28, 2.0], [0.3, 1.3, 2.0]], F: [500, 530]}], 0.1), A: V3 = [2.9 - Math.min(d, 2.3), 0, 1.7], h = heldList(A, -84, {y: 1.13, z: 0.37}), hp = callPose([-0.35, 0, 2.35], 60, [0, 1.6, 0.09]), walk = d < 2.3;
  void q;
  return (
    <GateStage f={f} c={c} air="dusk" fids={false} rows={WR} fp={[0.2, 1.3, 2.0]} fk={3} over={sheetOver(c, h.s, 300, 388, <CrewList title="CREW LIST" rows={[['CAPTAIN', 'HERE'], ['FIRST OFFICER', 'HERE'], ['FLIGHT ATTENDANT 1', '?'], ['FLIGHT ATTENDANT 2', '?'], ['FLIGHT ATTENDANT 3', '?']]} />)} build={(S) => {
      sheetGeo(S, h.s); act(S, f, 'capt', {p: A, deg: -84, ph: walk ? strideAt(d, st) : undefined, st, lean: walk ? 1 : 2 + 1.2 * Math.sin(f * 0.046), ...lookChain(f, [{at: 0, p: h.m}, {at: t0 + 90, p: [-0.3, 1.5, 2.3]}, {at: no, p: h.m}]), poseL: h.poseL, poseR: h.poseR});
      handset(S, hp); act(S, f, 'fo', {p: [-0.35, 0, 2.35], deg: 60, lean: 1.5 + 1.3 * Math.sin(f * 0.05 + 1.4), twist: 3 * Math.sin(f * 0.03), ...lookChain(f, [{at: 0, p: [2.0, 1.4, 1.6]}, {at: no, p: [1.4, 0.9, 2.2]}]), poseR: hp.pose}); extra(S, f, 26, {p: [-1.25, 0, 1.75], deg: 74, crew: true, lean: 1.2 + 1.2 * Math.sin(f * 0.04 + 2.6), twist: 2.8 * Math.sin(f * 0.025 + 1.1), ...lookChain(f, [{at: 0, p: [1.4, 1.5, 1.8]}, {at: t0 + 70, p: [-0.35, 1.5, 2.35]}, {at: no, p: [1.2, 1.4, 1.8]}])});
    }}>
      <Lab f={f} at={wf(76, 'legal') - 6} out={no - 6} x={48} y={470} t="BUILDING THEIR OWN CREWS" sub="PER A UNION PILOT" size={20} />
      <Lab f={f} at={no} x={48} y={470} t="NO ANSWER FROM DALLAS" col={C4.box} size={22} />
      <Illus f={f} />
    </GateStage>
  );
};
export const ACT2: Shot[] = [
  {at: DIP.part2[1], hold: {at: DIP.part2[0], to: DIP.part2[1]}, C: Software}, {at: at(38) - 6, C: HowItWorks}, {at: at(40) - 10, C: Captain}, {at: at(44) - 8, C: Computer}, {at: at(47) - 6, C: TwoMaps}, {at: at(51) - 8, C: Apart}, {at: at(54) - 8, C: WrongCity},
  {at: at(55) - 6, C: Running}, {at: at(60) - 6, C: OnTheFloor}, {at: at(65) - 8, C: Duty}, {at: at(68) - 8, C: Orange}, {at: at(69) - 6, C: List}, {at: at(72) - 6, C: GateToGate}, {at: at(73) - 6, C: TwoHours}, {at: at(74) - 8, C: Board}, {at: at(76) - 6, C: Wander},
];
export {GATE, to, type SceneP};
