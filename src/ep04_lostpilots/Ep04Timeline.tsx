/** TẬP #4 · TRÌNH TỰ CẢNH. Mỗi phần xuất ra một mảng `Shot`; Timeline ghép lại theo số khung, thuần hàm của f.
 *  Ba kiểu nối: cắt thẳng (mặc định) · `fade` hoà n khung · `hold` đông cứng cảnh trước ở khoảng lặng nhạc rồi cắt nổ (Pause ||).
 *  Riêng `shrink`: cảnh trước co lại thành một chấm trên cảnh sau (khoang rỗng → 517 chấm cam). */
import React from 'react';
import {clamp, ez, f1, f2, lerp} from '../core/CoreEng';
import {easeOutExpo} from '../rules/motionTokens';
import {C4, DISP, RayQ} from './Ep04Assets';
import {mark, vis} from './Ep04Hud';

export type SceneP = {f: number; end: number};
export type Hold = {at: number; to: number; text?: string};
export type Shot = {at: number; fade?: number; hold?: Hold; shrink?: {len: number; x: number; y: number}; C: React.FC<SceneP>};
const Fill: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => <div style={{position: 'absolute', inset: 0, overflow: 'hidden', ...style}}>{children}</div>;
export const Svg: React.FC<{children: React.ReactNode}> = ({children}) => <svg viewBox="0 0 960 540" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>{children}</svg>;
/** Pause ||: hình đứng, tối đi một nấc, hai vạch hộp đen + một dòng chữ */
const Pause: React.FC<{f: number; h: Hold}> = ({f, h}) => {
  const k = easeOutExpo(clamp((f - h.at + 1) / 6));
  mark('pause', f, h.at);
  return (
    <Svg>
      <rect width={960} height={540} fill={C4.night} opacity={f2(0.46 * k)} />
      <g transform="translate(480 270)" opacity={f2(k)}>
        <g fill={C4.box}><rect x={-17} y={f1(-34 * k)} width={12} height={f1(68 * k)} /><rect x={5} y={f1(-34 * k)} width={12} height={f1(68 * k)} /></g>
        {h.text && <text y={66} textAnchor="middle" fontFamily={DISP} fontSize={20} fontWeight={600} letterSpacing={f1(lerp(9, 4, k))} fill={C4.ink}>{h.text}</text>}
      </g>
    </Svg>
  );
};
/** tên chương: góc dưới trái, gọn, không che chủ thể */
export const Chapter: React.FC<{f: number; at: number; no: string; title: string}> = ({f, at, no, title}) => {
  const k = vis(f, at, at + 96);
  if (k <= 0.01) return null;
  mark('chapter', f, at, k);
  return (
    <g opacity={f2(k)} transform={`translate(${f1(48 - 14 * (1 - k))} 470)`}>
      <rect x={0} y={-34} width={3} height={f1(56 * k)} fill={C4.box} />
      <text x={16} y={-20} fontFamily={DISP} fontSize={15} fontWeight={600} letterSpacing={3.4} fill={C4.box}>{no}</text>
      <text x={16} y={16} fontFamily={DISP} fontSize={36} fontWeight={700} letterSpacing={0.8} fill={C4.ink} stroke={C4.night} strokeWidth={5} strokeOpacity={0.5} paintOrder="stroke">{title}</text>
    </g>
  );
};
export const Timeline: React.FC<{f: number; end: number; shots: Shot[]}> = ({f, end, shots}) => {
  const open = (s: Shot) => s.hold ? s.hold.at : s.at;
  let i = 0;
  while (i + 1 < shots.length && f >= open(shots[i + 1])) i++;
  const draw = (n: number, g = f) => { const s = shots[n]; return <s.C f={g} end={shots[n + 1] ? open(shots[n + 1]) : end} />; };
  const s = shots[i];
  if (i > 0 && s.hold && f < s.hold.to) return <Fill><Fill style={{transform: `scale(${(1 + 0.025 * easeOutExpo(clamp((f - s.hold.at) / 14))).toFixed(4)})`}}>{draw(i - 1, s.hold.at)}</Fill><Pause f={f} h={s.hold} /></Fill>;
  if (i > 0 && s.shrink && f < s.at + s.shrink.len) {
    const t = clamp((f - s.at + 1) / s.shrink.len), k = ez(t), z = Math.exp(Math.log(0.006) * k), x = lerp(480, s.shrink.x, ez(clamp(t * 1.1))), y = lerp(270, s.shrink.y, ez(clamp(t * 1.1)));
    return (
      <Fill>
        <Fill>{draw(i)}</Fill>
        <RayQ.Provider value={z > 0.6 ? undefined : 1.4}><Fill style={{transform: `translate(${((x - 480) / 9.6).toFixed(3)}%, ${((y - 270) / 5.4).toFixed(3)}%) scale(${z.toFixed(4)})`, opacity: f2(1 - clamp((t - 0.8) / 0.2))}}>{draw(i - 1)}</Fill></RayQ.Provider>
        <Svg><rect x={f1(x - 480 * z)} y={f1(y - 270 * z)} width={f1(960 * z)} height={f1(540 * z)} fill={C4.box} fillOpacity={f2(clamp((t - 0.45) / 0.4))} stroke={C4.box} strokeWidth={1.6} opacity={f2(1 - clamp((t - 0.9) / 0.1))} /></Svg>
      </Fill>
    );
  }
  if (i > 0 && s.fade && f < s.at + s.fade) return <Fill><Fill>{draw(i - 1)}</Fill><Fill style={{opacity: f2(ez((f - s.at + 1) / s.fade))}}>{draw(i)}</Fill></Fill>;
  return <Fill>{draw(i)}</Fill>;
};
