/** TẬP #4 · HAI ẢNH BÌA (1 khung, 1920×1080). 3D dựng ở đúng 1920×1080 điểm ảnh (RayPx 0.5), không qua lưới 720×405,
 *  nên vẫn giữ đủ độ sâu trường ảnh, quầng sáng, AO của phim. */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {add3, f1, type V3} from '../core/CoreEng';
import {THREADS, Threads, TwinStage, type Gap} from './Act2TwoMaps';
import {C4, DATA, DISP, RayPx, Stage, cutCam, useFonts} from './Ep04Assets';
import {CDU_SCREEN, WindSnow, ckpLights, ckpOver, cockpit, foKey, pilots} from './Ep04Cockpit';

const Full: React.FC<{children: React.ReactNode}> = ({children}) => { useFonts(); return <AbsoluteFill style={{backgroundColor: C4.night}}><RayPx.Provider value={0.5}>{children}</RayPx.Provider></AbsoluteFill>; };
const T = 240;
const SCR = CDU_SCREEN(1), SM: V3 = add3(add3(SCR.O, SCR.U, 0.5), SCR.V, 0.5);
/** A · buồng lái tối, màn hình ACARS hắt sáng lên kính và phím: câu hỏi nằm ngay trên màn hình thật */
export const ThumbAPicture: React.FC<{f?: number}> = () => {
  const c = cutCam(T, T + 1, [{at: T, e: [[0.066, 0.985, 0.268], [0.066, 0.985, 0.268]], a: [add3(SM, [-0.004, -0.0135, 0]), add3(SM, [-0.004, -0.0135, 0])], F: [1080, 1080], roll: 0}], 0);
  const ask = (
    <g>
      <rect width={260} height={194} fill="#0B0A08" /><rect width={260} height={194} fill={C4.box} opacity={0.1} />
      <text x={12} y={21} fontFamily={DATA} fontSize={12.5} fontWeight={700} fill="#E9C9A8">ACARS UPLINK</text><path d="M10 30H250" stroke={C4.box} strokeOpacity={0.6} strokeWidth={1.2} />
      {['WHO IS', 'OPERATING', 'THIS FLIGHT?'].map((l, i) => <text key={l} x={11} y={74 + i * 50} fontFamily={DISP} fontSize={i === 1 ? 56 : 50} fontWeight={700} letterSpacing={0.4} fill={i === 1 ? '#FF6A14' : '#FFF1E4'}>{l}</text>)}
    </g>
  );
  return (
    <Stage f={T} c={c} fd={60} L={[...ckpLights({cdu: 0, k: 0.26}), {p: add3(SM, [0, 0.075, -0.05]), c: [1.5, 0.66, 0.22], r: 0.115}, {p: add3(SM, [-0.05, 0.03, -0.12]), c: [0.4, 0.19, 0.08], r: 0.16}]} fp={SM} fk={3} amb={[0.045, 0.05, 0.066]} env={{bloom: {k: 0.9, th: 170}}} over={ckpOver(c, T, ask, {sky: <WindSnow f={T} />})} build={(S) => { cockpit(S, {glow: 1}); pilots(S, T, {capt: {gaze: SM, headAt: SM}, fo: {gaze: SM, headAt: SM, lean: 9, poseL: {...foKey(1, 5, 4), pole: [-0.1, -1, -0.3]}}}); }} />
  );
};
export const ThumbA: React.FC = () => <Full><ThumbAPicture /></Full>;
/** B · hai mặt phẳng nước Mỹ tách lớp, hàng trăm sợi cam căng giữa */
export const ThumbBPicture: React.FC<{f?: number}> = () => {
  const g: Gap = {y: 1.34, off: [0.3, 0, -0.1]}, c = cutCam(T, T + 1, [{at: T, e: [[-1.35, 2.35, -4.75], [-1.35, 2.35, -4.75]], a: [[0.02, 0.5, 0], [0.02, 0.5, 0]], F: [1010, 1010]}], 0);
  const B: React.FC<{x: number; y: number; t: string; s: number; col: string}> = ({x, y, t, s, col}) => <text x={x} y={y} fontFamily={DISP} fontSize={s} fontWeight={700} letterSpacing={1} fill={col} stroke="#060A12" strokeWidth={f1(s * 0.12)} strokeLinejoin="round" paintOrder="stroke">{t}</text>;
  return (
    <TwinStage f={T} c={c} g={g} hot={1} names={0}>
      <Threads c={c} f={T} g={g} n={THREADS[330].t0} glow={1.6} />
      <rect y={396} width={960} height={144} fill="#060A12" opacity={0.0} />
      <B x={36} y={508} t="517" s={176} col={C4.box} /><B x={300} y={508} t="EMPTY PLANES" s={104} col="#FFFFFF" />
    </TwinStage>
  );
};
export const ThumbB: React.FC = () => <Full><ThumbBPicture /></Full>;
