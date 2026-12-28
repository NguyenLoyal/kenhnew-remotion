/** Hai ảnh bìa A/B (1 frame). Chữ trên ảnh bổ sung cho tiêu đề, không lặp lại tiêu đề. */
import React from 'react';
import {COND, DOCU, Glow} from '../core/CoreKit';
import {globeFr, globe, CY, Cone, Stage, cutCam, footRing, rain, type Rig} from './Ep01Assets';
import {RoofStage, rigB, tabletter} from './Ep01Roof';
import {SAT_FR, geoSat, satDish, type Sat} from './Ep01Sat';
import {GRED, HudLock} from './Ep01Guide';
import {sub3, type V3} from '../core/CoreEng';

/** frame cố định đã qua hết hiệu ứng vào */
const T = 200;
const Big: React.FC<{x: number; y: number; t: string; size: number; col?: string; anchor?: 'start' | 'middle' | 'end'}> = ({x, y, t, size, col = '#FFFFFF', anchor = 'start'}) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={COND} fontSize={size} fill={col} stroke="#070C18" strokeWidth={size * 0.13} strokeLinejoin="round" paintOrder="stroke">{t}</text>
);
/** A · người trên sân thượng ngước nhìn dòng dữ liệu rơi vào chảo: không cần phá mật khẩu nào */
export const ThumbA: React.FC = () => {
  const c = cutCam(T, T + 1, [{at: T, e: [[-0.7, 0.85, -3.1], [-0.7, 0.85, -3.1]], a: [[0.75, 1.75, 1], [0.75, 1.75, 1]], F: [640, 640]}], 0);
  const rig: Rig = {p: [0, 0, 1], az: 28, el: 46, s: 1.15};
  return (
    <RoofStage f={T} c={c} mode="night" build={(S) => {
      rigB(S, rig);
      tabletter(S, T, {p: [-1.35, 0, 0.75], deg: 150, gaze: [0.4, 12, 7]});
      rain(S, [-5, 1.6, 3], [7, 12, 18], 60, 2.2, CY, [-0.22, -1, -0.12], 0.7, 0.028);
    }}>
      <Glow c={c} p={[1, 9, 14]} r={9} col={DOCU.cyan} k={0.4} />
      <Glow c={c} p={[0.1, 2.2, 0.8]} r={1.4} col={DOCU.cyan} k={0.4} />
      <Big x={925} y={262} t="ZERO" size={190} col="#FFC24B" anchor="end" />
      <Big x={925} y={368} t="PASSWORDS" size={92} anchor="end" />
    </RoofStage>
  );
};
/** B · vệ tinh mở vỏ, khoá bật, phủ sóng xuống Trái Đất */
export const ThumbB: React.FC = () => {
  const c = cutCam(T, T + 1, [{at: T, e: [[-1.5, 0.7, -5.2], [-1.5, 0.7, -5.2]], a: [[-0.75, -0.1, 0], [-0.75, -0.1, 0]], F: [640, 640]}], 0);
  const C0: V3 = [3.2, -7.4, 6], R = 6.2, o: Sat = {p: [0.75, 0.55, 0], F: SAT_FR, s: 0.95, open: 0, t: T, aim: C0};
  return (
    <Stage f={T} c={c} kind="space" atmo={[C0, R]} build={(S) => { globe(S, C0, globeFr(-92, 24), R); geoSat(S, o); }}>
      <Cone c={c} from={satDish(o, 'tx')} ring={footRing(C0, sub3(o.p, C0), R, 0.5)} k={0.9} />
      <HudLock f={T} at={0} openAt={100} x={690} y={415} s={2} />
      <Big x={36} y={236} t="WIDE" size={176} />
      <Big x={36} y={404} t="OPEN" size={176} col={GRED} />
    </Stage>
  );
};
