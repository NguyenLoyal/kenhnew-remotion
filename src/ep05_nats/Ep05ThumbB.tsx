/** TẬP #5 · ẢNH BÌA B (1 khung, 1920×1080): hai tủ PRIMARY và BACKUP cạnh nhau cùng bật đèn lỗi đỏ, một tờ kế hoạch bay kẹp giữa, chữ lớn 20 SECONDS. */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {f1, type V3} from '../core/CoreEng';
import {C5, DISP, OnFace, RayPx, Stage, cutCam, useFonts5} from './Ep05Assets';
import {PlanInk, RK, planFace, planSheet, rack, rackFaces, rackOver, roomLights, serverRoom} from './Ep05Sets';

const T0 = 240, A: V3 = [-0.36, 0, 1.0], B: V3 = [0.36, 0, 1.0], FA = rackFaces('TA', A), FB = rackFaces('TB', B);
const Big: React.FC<{x: number; y: number; t: string; s: number; col: string}> = ({x, y, t, s, col}) => <text x={x} y={y} textAnchor="middle" fontFamily={DISP} fontSize={s} fontWeight={700} letterSpacing={1} fill={col} stroke="#060A12" strokeWidth={f1(s * 0.1)} strokeLinejoin="round" paintOrder="stroke">{t}</text>;
export const ThumbBPicture: React.FC = () => {
  const c = cutCam(T0, T0 + 1, [{at: T0, e: [[0.0, 1.35, -1.9], [0.0, 1.35, -1.9]], a: [[0, 1.2, 0.6], [0, 1.2, 0.6]], F: [600, 600]}], 0);
  const sa = {label: 'FPRSA-R · PRIMARY', sub: 'FAULT', err: 1, blink: 1}, sb = {label: 'FPRSA-R · BACKUP', sub: 'FAULT', err: 1, blink: 1};
  // tờ kế hoạch bay dựng đứng, kẹp giữa khe hai tủ, nghiêng nhẹ về phía máy
  const pf = planFace('tplan', [0, 1.16, 0.44], -84, 0), lt: V3[] = [[A[0] + RK.w / 2 - 0.1, RK.h + 0.08, A[2] - 0.38], [B[0] + RK.w / 2 - 0.1, RK.h + 0.08, B[2] - 0.38]];
  return (
    <Stage f={T0} c={c} fd={16} fog="#0C1422" L={roomLights(1, lt)} fp={[0, 1.2, 0.42]} fk={2.4} env={{bloom: {k: 0.95, th: 165}}} over={{...rackOver(c, FA, T0, sa), ...rackOver(c, FB, T0, sb), tplan: <OnFace c={c} F={pf} w={210} h={297} nx={2} ny={2}><PlanInk hot={1} /></OnFace>}} build={(S) => { serverRoom(S, T0); rack(S, T0, 'TA', A, sa); rack(S, T0, 'TB', B, sb); planSheet(S, pf, {warm: 0.8}); }}>
      <Big x={480} y={512} t="20 SECONDS" s={150} col="#FFFFFF" />
    </Stage>
  );
};
const ThumbB: React.FC = () => { useFonts5(); return <AbsoluteFill style={{backgroundColor: C5.night}}><RayPx.Provider value={0.5}><ThumbBPicture /></RayPx.Provider></AbsoluteFill>; };
export default ThumbB;
