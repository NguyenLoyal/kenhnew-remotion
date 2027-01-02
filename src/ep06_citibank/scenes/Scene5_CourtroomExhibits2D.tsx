/** CẢNH MẪU 5 · HỒ SƠ TÒA (2D, nền giấy sáng kiểu tạp chí điều tra): ba khuôn để điền lời trích và phán quyết sau Deep Research.
 *  Nhịp: phiếu email nội bộ, quẹt dạ quang dòng trích → trang phán quyết sơ thẩm, con dấu đỏ DISCHARGE FOR VALUE → lật trang sang phán quyết phúc thẩm, dấu REVERSED.
 *  Chép cách làm của Ep04Paper/Ep04Docs (Desk, Page, Marker, Stamp, cam2). Không dùng con dấu hay quốc huy thật; chữ ghi EDITORIAL RECREATION.
 *  Lắp vào kịch bản: thay các chuỗi ph(…) bằng lời trích / tên tòa / ngày đã kiểm chứng, và truyền `cue` bằng mốc wf() của câu đọc. */
import React from 'react';
import {clamp, ez, f1, f2, lerp, rnd} from '../../core/CoreEng';
import {easeOutExpo} from '../../rules/motionTokens';
import {vis} from '../../ep04_lostpilots/Ep04Hud';
import {Desk, Marker, P4, Page, Stamp, T, Tagged, cam2, thud, type K2} from '../../ep04_lostpilots/Ep04Paper';
import {DATA, DISP, ph, type SceneP} from '../Ep06Kit';
import {SERIF} from '../../ep04_lostpilots/Ep04Assets';

export const CUE5 = {mail: 0, hl: 96, ruling: 200, held: 262, stamp1: 316, flip: 404, stamp2: 486};
const rule = (x0: number, x1: number, y: number, w = 1, c = P4.line) => <path d={`M${x0} ${y}H${x1}`} stroke={c} strokeWidth={w} />;
/** các dòng thân văn bản chưa có chữ thật: vạch xám, không giả làm chữ đọc được */
const Body: React.FC<{x: number; y: number; w: number; n: number; lh?: number; sd?: number; o?: number}> = ({x, y, w, n, lh = 17, sd = 1, o = 1}) => <g opacity={f2(o)}>{Array.from({length: n}, (_, i) => <rect key={i} x={x} y={y + i * lh} width={f1(i % 6 === 5 ? w * 0.46 : w * (0.9 + 0.1 * rnd(i * 3.1 + sd)))} height={4.4} fill="#8E887C" opacity={0.55} />)}</g>;

/** phiếu email nội bộ (Exhibit) */
const Mail: React.FC<{f: number; hl: number}> = ({f, hl}) => (
  <g>
    <g transform="translate(12 10) rotate(1.2)"><Page w={720} h={470} tint="#EEE3CB" /></g>
    <Page w={720} h={470} clip={610}>
      <T x={36} y={40} s={13} t="EXHIBIT" ls={2.4} w={700} c={P4.soft} /><T x={108} y={40} s={13} t={ph('NO.')} ls={1} w={700} c={P4.stamp} />
      <T x={684} y={40} s={12} t="INTERNAL EMAIL · EDITORIAL RECREATION" ls={1.2} a="end" c={P4.soft} />{rule(36, 684, 52, 2, P4.ink)}
      {[['FROM', ph('SENDER')], ['TO', ph('RECIPIENTS')], ['DATE', ph('DATE · TIME')], ['SUBJECT', ph('SUBJECT LINE')]].map(([l, v], i) => <g key={l} opacity={f2(vis(f, 8 + i * 5))}><T x={36} y={82 + i * 26} s={13} t={l} ff={DATA} w={700} c={P4.soft} /><T x={132} y={82 + i * 26} s={15} t={v} ff={DATA} w={400} /></g>)}
      {rule(36, 684, 182)}
      <Marker f={f} at={hl} x={34} y={236} w={560} h={30} dur={20} o={0.5} />
      {[ph('QUOTED LINE 1'), ph('QUOTED LINE 2 — KEY SENTENCE'), ph('QUOTED LINE 3')].map((t, i) => { const v = vis(f, 30 + i * 10); return <g key={i} opacity={f2(v)} transform={`translate(${f1(10 * (1 - v))} 0)`}><T x={36} y={222 + i * 36} s={22} t={t} ff={SERIF} w={i === 1 ? 700 : 400} /></g>; })}
      <Body x={36} y={336} w={620} n={5} sd={3} o={vis(f, 60)} />
      <T x={36} y={446} s={11.5} t="QUOTE PENDING VERIFICATION AGAINST THE COURT RECORD" ff={DATA} w={400} c={P4.stamp} />
    </Page>
  </g>
);
/** trang phán quyết: tòa, đầu đề, số hồ sơ, đoạn kết luận được tô, chỗ đóng dấu */
const Ruling: React.FC<{f: number; court: string; title: string; held: number; hl: string}> = ({f, court, title, held, hl}) => (
  <Page w={720} h={930} clip={664}>
    <T x={360} y={56} s={15} t={court} ls={2.2} w={700} a="middle" c={P4.soft} />
    <T x={360} y={112} s={40} t={title} ls={0.6} w={700} a="middle" />
    {rule(60, 660, 136, 2.4, P4.ink)}
    <T x={60} y={170} s={17} t={ph('CASE CAPTION')} ff={SERIF} w={600} /><T x={660} y={170} s={13} t={`DOCKET ${ph('NO.')}`} ff={DATA} w={400} a="end" c={P4.soft} />
    <T x={60} y={196} s={13} t={`DECIDED ${ph('DATE')}`} ff={DATA} w={400} c={P4.soft} />{rule(60, 660, 212)}
    <Body x={60} y={246} w={600} n={14} sd={7} />
    <T x={60} y={506} s={15} t="HOLDING" ls={2.4} w={700} c={P4.soft} />
    <Marker f={f} at={held} x={58} y={518} w={600} h={34} dur={22} o={0.5} />
    <T x={60} y={544} s={25} t={hl} ff={SERIF} w={700} />
    <Body x={60} y={586} w={600} n={12} sd={11} />
    <T x={60} y={880} s={12} t="EDITORIAL RECREATION. NOT A FACSIMILE. ALL TEXT PLACEHOLDER." ff={DATA} w={400} c={P4.soft} />
  </Page>
);
type Scene5P = SceneP & {cue?: Partial<typeof CUE5>};
export const Scene5_CourtroomExhibits2D: React.FC<Scene5P> = ({f, end, cue}) => {
  const Q = {...CUE5, ...cue};
  const K: K2[] = [
    {at: 0, v: [372, 240, 1.0], to: [372, 246, 1.06]},
    {at: Q.hl - 14, v: [372, 262, 1.24], to: [380, 264, 1.3], mv: 18},
    {at: Q.ruling, v: [360, 300, 0.66], to: [360, 300, 0.7]},
    {at: Q.held - 10, v: [360, 540, 1.1], to: [360, 540, 1.16], mv: 24},
    {at: Q.stamp1 - 16, v: [430, 420, 0.92], to: [430, 420, 0.98], mv: 14},
    {at: Q.flip, v: [360, 465, 0.6], to: [360, 465, 0.62], mv: 16},
    {at: Q.stamp2 - 24, v: [420, 470, 0.9], to: [420, 470, 0.98], mv: 20},
  ];
  const paperIn = easeOutExpo(clamp(f / 16)), r2 = easeOutExpo(clamp((f - Q.ruling) / 16)), q1 = thud(f, Q.stamp1) * 5, q2 = thud(f, Q.stamp2) * 6;
  // lật trang: nửa đầu trang sơ thẩm co bề ngang về 0, nửa sau trang phúc thẩm nở ra; bóng đổ theo độ nghiêng
  const t = clamp((f - Q.flip) / 30), front = t < 0.5, sx = front ? Math.cos(t * Math.PI) : -Math.cos(t * Math.PI), lift = Math.sin(t * Math.PI);
  return (
    <Desk f={f}>
      <g transform={cam2(f, end, K)}>
        {f < Q.ruling && <g transform={`translate(${f1(12 + 50 * (1 - paperIn))} ${f1(20 + 20 * (1 - paperIn))}) rotate(${f2(-0.5 + 1.6 * (1 - paperIn))})`}><Mail f={f} hl={Q.hl} /></g>}
        {f >= Q.ruling && <g transform={`translate(${f2(q1 + q2)} ${f1(40 * (1 - r2) + 0.6 * (q1 + q2))}) rotate(${f2(-0.4 + 1.2 * (1 - r2))} 360 465)`}>
          <g transform="translate(14 12) rotate(1)"><Page w={720} h={930} tint="#EEE3CB" /></g>
          <g transform={`translate(${f1(360 - 360 * Math.abs(sx))} ${f1(-16 * lift)}) scale(${f2(Math.max(0.01, Math.abs(sx)))} 1)`}>
            {front ? <>
              <Ruling f={f} court={ph('TRIAL COURT')} title="OPINION AND ORDER" held={Q.held} hl={ph('HOLDING, TRIAL COURT')} />
              <Stamp f={f} at={Q.stamp1} x={470} y={430} t="DISCHARGE FOR VALUE" size={34} rot={-8} />
            </> : <>
              <Ruling f={f} court={ph('APPELLATE COURT')} title="OPINION" held={Q.flip + 40} hl={ph('HOLDING, ON APPEAL')} />
              <Stamp f={f} at={Q.stamp2} x={470} y={430} t="REVERSED" size={62} rot={-11} />
            </>}
          </g>
        </g>}
      </g>
      {f >= Q.flip && f < Q.flip + 30 && <rect width={960} height={540} fill="#3A2C12" opacity={f2(0.08 * lift)} />}
      <g opacity={f2(f < Q.ruling ? vis(f, 10, 80) : f < Q.flip + 15 ? vis(f, Q.ruling + 6, Q.ruling + 80) : vis(f, Q.flip + 15, Q.flip + 90))}><rect x={24} y={492} width={f1(lerp(0, 190, ez(clamp(f / 20))))} height={30} fill={P4.ink} opacity={0.88} /><text x={36} y={512} fontFamily={DISP} fontSize={15} fontWeight={700} letterSpacing={2} fill={P4.paper}>{f < Q.ruling ? 'INTERNAL EMAIL' : f < Q.flip + 15 ? 'TRIAL COURT' : 'ON APPEAL'}</text></g>
      <Tagged t="EDITORIAL RECREATION · PLACEHOLDER" />
    </Desk>
  );
};
export default Scene5_CourtroomExhibits2D;
