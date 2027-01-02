/** TẬP #5 · ẢNH BÌA A (1 khung, 1920×1080): bản đồ xuyên Đại Tây Dương, hai ghim cam ở North Dakota và Normandy cùng mang nhãn DVL, đường cong nối, chữ lớn SAME CODE.
 *  3D dựng ở đúng 1920×1080 điểm ảnh (RayPx 0.5), giữ đủ độ sâu trường ảnh, quầng sáng, AO. */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {add3, f1, mix3, pj} from '../core/CoreEng';
import {C5, DISP, RayPx, cutCam, useFonts5} from './Ep05Assets';
import {DVL_FR, DVL_ND, PLACE, SeaStage, Coast, Graticule, Thread, glowOf, greatArc, llP, pinPost} from './Ep05Atlantic';

const T0 = 240;
const FR = llP(DVL_FR[0], DVL_FR[1], 0.03), ND = llP(DVL_ND[0], DVL_ND[1], 0.03), MID = mix3(FR, ND, 0.5), ARC = greatArc(DVL_FR, DVL_ND, 60, 0.05, 0.11);
const Big: React.FC<{x: number; y: number; t: string; s: number; col: string; a?: 'start' | 'middle' | 'end'}> = ({x, y, t, s, col, a = 'start'}) => <text x={x} y={y} textAnchor={a} fontFamily={DISP} fontSize={s} fontWeight={700} letterSpacing={1} fill={col} stroke="#060A12" strokeWidth={f1(s * 0.1)} strokeLinejoin="round" paintOrder="stroke">{t}</text>;
const Pin: React.FC<{x: number; y: number}> = ({x, y}) => <g transform={`translate(${f1(x)} ${f1(y)})`}><rect x={-44} y={-70} width={88} height={44} fill={C5.box} /><path d="M-9 -26L0 -12L9 -26Z" fill={C5.box} /><text y={-38} textAnchor="middle" fontFamily={DISP} fontSize={36} fontWeight={700} letterSpacing={2} fill="#1A0A02">DVL</text></g>;
export const ThumbAPicture: React.FC = () => {
  const c = cutCam(T0, T0 + 1, [{at: T0, e: [add3(MID, [0.0, 2.7, -3.3]), add3(MID, [0.0, 2.7, -3.3])], a: [add3(MID, [-0.12, 0.3, 0.3]), add3(MID, [-0.12, 0.3, 0.3])], F: [640, 640]}], 0);
  const glow = [glowOf(DVL_FR, 1, 0.08, C5.box), glowOf(DVL_ND, 1, 0.08, C5.box), glowOf(PLACE.london, 0.5, 0.05), glowOf(PLACE.paris, 0.45, 0.045)];
  const a = pj(c, add3(FR, [0, 0.22, 0])), b = pj(c, add3(ND, [0, 0.22, 0]));
  return (
    <SeaStage f={T0} c={c} sea={{glow}} fp={MID} fk={0.8} env={{bloom: {k: 0.9, th: 170}}} over={{land: <Coast c={c} k={0.5} w={1.2} />, sea: <Graticule c={c} k={0.14} />}} build={(S) => { pinPost(S, DVL_FR, 1, 0.2); pinPost(S, DVL_ND, 1, 0.2); }}>
      <Thread c={c} pts={ARC} f={T0} draw={1} w={3.6} pulse={0} />
      <Pin x={a[0]} y={a[1]} /><Pin x={b[0]} y={b[1]} />
      <Big x={480} y={505} t="SAME CODE" s={150} col="#FFFFFF" a="middle" />
    </SeaStage>
  );
};
const ThumbA: React.FC = () => { useFonts5(); return <AbsoluteFill style={{backgroundColor: C5.night}}><RayPx.Provider value={0.5}><ThumbAPicture /></RayPx.Provider></AbsoluteFill>; };
export default ThumbA;
