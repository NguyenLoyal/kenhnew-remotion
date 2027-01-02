/** CẢNH MẪU 1 · MÀN HÌNH LỆNH CHUYỂN TIỀN: con trỏ chỉ tích ô PRINCIPAL, bỏ trống FRONT và FUND, rồi bấm gửi.
 *  4 nhịp (600 khung): qua vai người lập lệnh → cận màn hình, tích ô đầu → cận bàn tay bấm chuột gửi lệnh → quay lại màn hình, hai ô trống sáng cam.
 *  Lắp vào kịch bản: truyền `cue` bằng mốc từ wf() của câu tương ứng (tick = "ticked", submit = "sent", flag = "two boxes"…). */
import React from 'react';
import {add3, ez, type V3} from '../../core/CoreEng';
import {mixHand, restOn} from '../../core/CoreBody';
import {lookChain} from '../../core/MannequinBody';
import {Stage, cutCam} from '../../ep04_lostpilots/Ep04Assets';
import {Lab} from '../../ep04_lostpilots/Ep04Hud';
import {act6} from '../Ep06Cast';
import {C6, DESK, KitTag, OnMon6, bankRoom, clickK, deskLights, monFace, mouseAt, mouseGrip, typeAt, workDesk, type SceneP} from '../Ep06Kit';
import {BOX, BTN, PaymentScreen, cursorAt} from '../Ep06Screens';

/** mốc nội bộ của cảnh (khung tính từ đầu cảnh) */
export const CUE1 = {push: 150, tick: 212, macro: 300, submit: 372, over: 420, flag: 446};
/** điểm 3D của một toạ độ trên màn hình 600×340 */
const onScreen = (x: number, y: number): V3 => { const F = monFace('mon', 0); return add3(add3(F.O, F.U, x / 600), F.V, y / 340); };

type Scene1P = SceneP & {cue?: Partial<typeof CUE1>};
export const Scene1_FlexcubeCheckboxes: React.FC<Scene1P> = ({f, end, cue}) => {
  const Q = {...CUE1, ...cue};
  // con trỏ: nằm yên lúc đang gõ → trượt tới ô PRINCIPAL, bấm → lướt qua ô FRONT không dừng → tới nút gửi, bấm → lùi ra
  const K: [number, number, number][] = [[0, 372, 236], [Q.push + 12, 372, 236], [Q.tick - 8, BOX[0][0] + 8, BOX[0][1] + 9], [Q.tick + 18, BOX[0][0] + 8, BOX[0][1] + 9], [Q.tick + 46, 150, BOX[1][1] + 14], [Q.submit - 12, BTN.x + 78, BTN.y + 14], [Q.submit + 26, BTN.x + 78, BTN.y + 14], [end, BTN.x + 40, BTN.y - 46]];
  const [cx, cy] = cursorAt(f, K), press = clickK(f, [Q.tick, Q.submit]), down = Math.max(0, press), sent = f >= Q.submit + 1;
  const c = cutCam(f, end, [
    {at: 0, e: [[0.64, 1.42, -0.8], [0.56, 1.38, -0.68]], a: [[0.02, 0.98, 0.5], [0.02, 0.99, 0.52]], F: [500, 520]},
    {at: Q.push, e: [[0.08, 1.1, -0.04], [0.04, 1.08, 0.06]], a: [[-0.02, 1.03, 0.56], [-0.02, 1.03, 0.56]], F: [640, 690]},
    {at: Q.macro, e: [[0.7, 0.93, 0.3], [0.66, 0.91, 0.27]], a: [[0.36, 0.77, 0.11], [0.37, 0.77, 0.11]], F: [640, 680]},
    {at: Q.over, e: [[-0.18, 1.12, -0.02], [-0.1, 1.1, 0.08]], a: [[-0.06, 1.03, 0.56], [-0.05, 1.03, 0.56]], F: [620, 680]},
  ], 0.07);
  const shot = f < Q.push ? 0 : f < Q.macro ? 1 : f < Q.over ? 2 : 3;
  // tay trái gõ nốt dòng ghi chú rồi đặt xuống mặt bàn cạnh bàn phím; tay phải ôm chuột suốt cảnh
  const rest = restOn([-0.33, DESK.top + 0.0008, 0.04], [0, 1, 0], [0.18, 0, 1], -1, {fan: 0.6}), L = mixHand(typeAt(f, -1, 0), rest, ez((f - Q.push + 24) / 18)), R = mouseGrip(mouseAt(0, cx, cy), press, f);
  const gz = lookChain(f, [{at: 0, p: [0.0, 1.0, 0.5]}, {at: Q.push - 20, p: onScreen(cx, cy)}, {at: Q.tick + 30, p: onScreen(BTN.x + 60, BTN.y)}, {at: Q.submit + 20, p: onScreen(300, 100)}]);
  return (
    <Stage f={f} c={c} L={deskLights(0)} fd={12} fp={shot === 2 ? [0.36, 0.77, 0.15] : [0, 1.03, 0.56]} fk={shot === 0 ? 3 : shot === 2 ? 7 : 4.5} shN={shot === 0 ? 2 : 1}
      over={{mon: <OnMon6 c={c} id="mon" X={0}><PaymentScreen f={f} tick={Q.tick} flag={Q.flag} state={sent ? 'submitted' : 'draft'} press={f > Q.submit - 6 && f < Q.submit + 8 ? down : 0} cur={[cx, cy, down]} /></OnMon6>}}
      build={(S) => {
        bankRoom(S);
        workDesk(S, 0, 'mon', {clutter: shot === 1 || shot === 3 ? 0 : 1});
        act6(S, f, 'maker', {trim: shot === 0 ? undefined : shot === 2 ? 0.05 : 0.12, p: DESK.sit, deg: 180, sit: {y: DESK.seat}, lean: 9 + 1.2 * Math.sin(f * 0.05), twist: 2 * Math.sin(f * 0.031), ...gz, poseL: L, poseR: {...R, pole: [0.5, -1, -0.3]}});
      }}>
      <Lab f={f} at={Q.push + 14} out={Q.tick - 4} x={48} y={470} t="WIRE PAYMENT SCREEN" sub="EDITORIAL RECREATION" col={C6.cool} size={20} />
      <Lab f={f} at={Q.tick + 10} out={Q.macro - 6} x={48} y={470} t="PRINCIPAL: TICKED" sub="FRONT, FUND: LEFT EMPTY" col={C6.amber} size={20} />
      <Lab f={f} at={Q.macro + 12} out={Q.over - 6} x={48} y={470} t="ONE CLICK TO SEND" col={C6.amber} size={20} />
      <Lab f={f} at={Q.flag + 40} x={48} y={470} t="1 OF 3 BOXES TICKED" sub="ILLUSTRATIVE, PENDING SOURCES" col={C6.box} size={22} />
      <KitTag f={f} />
    </Stage>
  );
};
export default Scene1_FlexcubeCheckboxes;
