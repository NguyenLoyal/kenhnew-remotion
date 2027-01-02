/** CẢNH MẪU 2 · "SIX-EYES CHECK": ba bàn nối tiếp MAKER → CHECKER → APPROVER. Cùng một lệnh đi qua ba người, ai cũng thấy ô PRINCIPAL đã tích
 *  và bấm nút xanh, không ai dừng ở hai ô trống. Mỗi lượt 160 khung: qua vai nhìn màn hình → mặt người đọc màn hình → bàn tay bấm chuột → lệnh bay sang bàn sau.
 *  Vai trò và số bước duyệt là khung kể chuyện do người dựng đặt ra: ghi PLACEHOLDER cho tới khi đối chiếu được hồ sơ tòa. */
import React from 'react';
import {add3, ez, f1, f2, lerp, pj, type L3D, type V3} from '../../core/CoreEng';
import {mixHand} from '../../core/CoreBody';
import {lookChain} from '../../core/MannequinBody';
import {Stage, cutCam, type Cut} from '../../ep04_lostpilots/Ep04Assets';
import {Lab, Pin3, vis} from '../../ep04_lostpilots/Ep04Hud';
import {act6, type Who6} from '../Ep06Cast';
import {C6, DESK, DISP, KitTag, OnMon6, bankRoom, clickK, deskLights, monFace, mouseAt, mouseGrip, typeAt, workDesk, type SceneP} from '../Ep06Kit';
import {BTN, PaymentScreen, cursorAt, type PayState} from '../Ep06Screens';

const XS = [-1.9, 0, 1.9], WHO: Who6[] = ['maker', 'checker', 'approver'], ROLE = ['MAKER', 'CHECKER', 'APPROVER'];
/** mốc: t0 = lượt bàn đầu bắt đầu, len = độ dài một lượt; trong lượt: mặt người ở +face, bàn tay ở +hand, bấm ở +click, lệnh bay ở +fly */
export const CUE2 = {t0: 40, len: 160, face: 70, hand: 105, click: 125, fly: 140, tick: 12};
const onScreen = (i: number, x: number, y: number): V3 => { const F = monFace(`mon${i}`, XS[i]); return add3(add3(F.O, F.U, x / 600), F.V, y / 340); };
/** đèn chung cho góc rộng: key toả tròn (máy ở xa), rim lạnh phía sau phải, fill thấp, đèn xa cuối phòng */
const WIDE_L: L3D[] = [{p: [-2.6, 2.6, -1.6], c: [1.9, 1.56, 1.14], r: 3.6}, {p: [3.0, 2.3, 2.0], c: [0.62, 0.86, 1.34], r: 3.6}, {p: [0, 1.5, -1.8], c: [0.22, 0.24, 0.3], r: 2.6}, {p: [0, 2.7, 3.2], c: [0.5, 0.46, 0.42], r: 4.5}];

type Scene2P = SceneP & {cue?: Partial<typeof CUE2>};
export const Scene2_SixEyesApproval: React.FC<Scene2P> = ({f, end, cue}) => {
  const Q = {...CUE2, ...cue}, T = (i: number) => Q.t0 + Q.len * i, CL = (i: number) => T(i) + Q.click;
  const turn = Math.max(0, Math.min(2, Math.floor((f - Q.t0) / Q.len))), u = f - T(turn), fin = T(2) + Q.fly;
  // góc máy: rộng mở cảnh → với mỗi bàn: qua vai, mặt, tay, lệnh bay; sau lượt cuối là góc rộng khép cảnh
  const cuts: Cut[] = [{at: 0, e: [[-3.5, 2.15, -2.7], [-3.2, 2.05, -2.45]], a: [[0.3, 0.95, 0.4], [0.2, 0.95, 0.4]], F: [430, 450]}];
  XS.forEach((X, i) => {
    const t = T(i);
    cuts.push({at: t, e: [[X + 0.64, 1.42, -0.8], [X + 0.56, 1.38, -0.7]], a: [[X + 0.02, 0.98, 0.5], [X + 0.02, 0.99, 0.52]], F: [500, 520]});
    cuts.push({at: t + Q.face, e: [[X + 0.98, 1.3, 0.98], [X + 0.9, 1.28, 0.9]], a: [[X - 0.02, 1.13, -0.36], [X - 0.02, 1.14, -0.36]], F: [560, 590]});
    cuts.push({at: t + Q.hand, e: [[X + 0.7, 0.93, 0.3], [X + 0.66, 0.91, 0.27]], a: [[X + 0.36, 0.77, 0.11], [X + 0.37, 0.77, 0.11]], F: [640, 680]});
    if (i < 2) cuts.push({at: t + Q.fly, e: [[X + 1.0, 2.0, -2.6], [X + 1.5, 2.0, -2.6]], a: [[X + 0.95, 0.95, 0.5], [X + 1.35, 0.95, 0.5]], F: [470, 480]});
  });
  cuts.push({at: fin, e: [[3.4, 2.1, -2.6], [3.0, 2.0, -2.3]], a: [[-0.3, 0.95, 0.4], [-0.2, 0.95, 0.4]], F: [430, 445]});
  const c = cutCam(f, end, cuts, 0.07), kind = f < Q.t0 || f >= fin ? 'wide' : u < Q.face ? 'os' : u < Q.hand ? 'face' : u < Q.fly ? 'hand' : 'fly';
  const near = kind === 'os' || kind === 'face' || kind === 'hand';
  // trạng thái từng màn hình + con trỏ
  const scr = XS.map((_, i) => {
    const t = T(i), k = CL(i), state: PayState = i === 0 ? (f < k ? 'draft' : 'submitted') : f < t - 6 ? 'queue' : f < k ? 'review' : 'approved';
    const idle: [number, number] = [372, 236], Kc: [number, number, number][] = [[t, ...idle], [t + 24, 120, 124], [t + 50, 140, 188], [t + 78, 420, 150], [k - 10, BTN.x + 70, BTN.y + 13], [k + 24, BTN.x + 70, BTN.y + 13], [k + 60, 380, 230]];
    if (i === 0) Kc.splice(1, 2, [t + Q.tick - 10, 34, 181], [t + Q.tick + 16, 34, 181]);
    const [x, y] = f < t ? idle : cursorAt(f, Kc), p = clickK(f, i === 0 ? [t + Q.tick, k] : [k]);
    return {state, x, y, p, tick: i === 0 ? t + Q.tick : -1e9};
  });
  const L = near ? deskLights(XS[turn]) : WIDE_L, fp: V3 = kind === 'hand' ? [XS[turn] + 0.36, 0.77, 0.15] : kind === 'face' ? [XS[turn], 1.18, -0.36] : near ? onScreen(turn, 300, 170) : [0, 1.0, 0.3];
  // lệnh bay từ màn này sang màn sau (vector, neo theo toạ độ 3D của hai màn)
  const flyK = turn < 2 && u >= Q.click + 4 && u < Q.len ? ez((u - Q.click - 4) / (Q.len - Q.click - 8)) : 0, A = pj(c, onScreen(turn, 300, 150)), B = pj(c, onScreen(Math.min(2, turn + 1), 300, 150));
  const fx = lerp(A[0], B[0], flyK), fy = lerp(A[1], B[1], flyK) - 60 * Math.sin(flyK * Math.PI);
  return (
    <Stage f={f} c={c} L={L} fd={near ? 14 : 22} fp={fp} fk={kind === 'hand' ? 7 : kind === 'os' ? 5.5 : near ? 4 : 2} shN={kind === 'os' && turn < 2 ? 2 : 1}
      over={Object.fromEntries(XS.map((X, i) => [`mon${i}`, <OnMon6 key={i} c={c} id={`mon${i}`} X={X}><PaymentScreen f={f} tick={scr[i].tick} state={scr[i].state} btn={i === 0 ? 'SUBMIT' : 'APPROVE'} role={ROLE[i]} press={Math.max(0, scr[i].p)} cur={scr[i].state === 'queue' ? null : [scr[i].x, scr[i].y, Math.max(0, scr[i].p)]} /></OnMon6>]))}
      build={(S) => {
        bankRoom(S, {x0: -5, x1: 5});
        XS.forEach((X, i) => {
          workDesk(S, X, `mon${i}`, {clutter: near && i === turn ? 1 : 0.4});
          const s = scr[i], mine = f >= T(i) - 20 && f < CL(i) + 30, onMouse = ez((f - (T(i) + Q.face - 20)) / 14) * (1 - ez((f - CL(i) - 18) / 16));
          const R0 = typeAt(f + i * 29, 1, X, mine ? 1 : 0.35), R = mixHand(R0, mouseGrip(mouseAt(X, s.x, s.y), s.p, f), onMouse);
          const gz = lookChain(f, [{at: 0, p: onScreen(i, 300, 170)}, {at: T(i) + 10, p: onScreen(i, s.x, s.y)}, {at: CL(i) + 40, p: i < 2 ? onScreen(i + 1, 300, 170) : onScreen(i, 300, 100)}, {at: CL(i) + 80, p: onScreen(i, 300, 170)}]);
          act6(S, f, WHO[i], {trim: near && i === turn ? 0.12 : 0.25, p: [X, 0, DESK.sit[2]], deg: 180, sit: {y: DESK.seat}, lean: [8, 12, 5][i] + 1.4 * Math.sin(f * 0.048 + i * 2), twist: 2.2 * Math.sin(f * (0.03 + i * 0.004) + i), ...gz, mouth: 0, poseL: typeAt(f + i * 29, -1, X, mine ? 1 : 0.35), poseR: {...R, pole: [0.5, -1, -0.3]}});
        });
      }}>
      {!near && XS.map((X, i) => <Pin3 key={i} c={c} p={[X, 1.62, DESK.sit[2]]} f={f} at={6 + i * 8} t={ROLE[i]} sub={`STEP ${i + 1} OF 3`} col={i <= turn || f >= fin ? C6.approve : C6.dim} size={17} dy={-18} />)}
      {kind === 'os' && <Lab f={f} at={T(turn) + 8} x={48} y={470} t={ROLE[turn]} sub={turn === 0 ? 'ENTERS THE PAYMENT' : 'REVIEWS THE SAME SCREEN'} col={C6.cool} size={22} />}
      {kind === 'face' && <Lab f={f} at={T(turn) + Q.face + 6} x={48} y={470} t="TWO BOXES STILL EMPTY" sub="NOBODY STOPS" col={C6.box} size={20} />}
      {kind === 'hand' && <Lab f={f} at={CL(turn) + 2} x={48} y={470} t={turn === 0 ? 'SUBMITTED' : 'APPROVED'} sub={`${turn + 1} OF 3 SIGN-OFFS`} col={C6.approve} size={22} />}
      {flyK > 0.01 && flyK < 0.99 && <g opacity={f2(Math.min(1, flyK * 6, (1 - flyK) * 6))} transform={`translate(${f1(fx)} ${f1(fy)})`}><rect x={-15} y={-19} width={30} height={38} fill="#E9EEF5" /><path d="M-9 -9H9M-9 -2H9M-9 5H4" stroke="#2A3A55" strokeWidth={2} /><text y={34} textAnchor="middle" fontFamily={DISP} fontSize={13} fontWeight={700} letterSpacing={1.2} fill={C6.ink} stroke={C6.night} strokeWidth={3} paintOrder="stroke">WIRE FILE</text></g>}
      {f >= fin && <g opacity={f2(vis(f, fin + 20))}><Lab f={f} at={fin + 20} x={48} y={470} t="3 SIGN-OFFS · 0 CATCHES" sub="SIX-EYES CHECK · PLACEHOLDER" col={C6.box} size={22} /></g>}
      {f < 40 && <Lab f={f} at={4} out={34} x={48} y={470} t="SIX-EYES CHECK" sub="MAKER · CHECKER · APPROVER" col={C6.cool} size={22} />}
      <KitTag f={f} />
    </Stage>
  );
};
export default Scene2_SixEyesApproval;
