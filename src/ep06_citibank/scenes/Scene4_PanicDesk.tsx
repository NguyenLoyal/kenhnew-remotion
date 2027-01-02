/** CẢNH MẪU 4 · SÁNG HÔM SAU: phòng xử lý sự cố. Màn hình đối soát báo số dư lệch đỏ rực, điện thoại bàn đổ chuông, đồng hồ tường chạy tua nhanh.
 *  Hai tư thế đối lập rõ: người A ngồi cúi sát màn hình, ngón tay dò từng dòng sao kê; người B đứng, áp điện thoại gọi đòi lại tiền, tay kia chống bàn.
 *  Giờ giấc, số tiền, tên quỹ trên hình đều là PLACEHOLDER. */
import React from 'react';
import {ID, add3, clamp, depthOf, ez, f1, f2, lerp, pj, type L3D, type V3} from '../../core/CoreEng';
import {emitMat, plainMat, setc, type Mat, type Scn} from '../../core/CoreRay';
import {pages, satin} from '../../core/CineKit';
import {restOn} from '../../core/CoreBody';
import {lookChain} from '../../core/MannequinBody';
import {Stage, Warp, cutCam, face, faceQuad, glowMat} from '../../ep04_lostpilots/Ep04Assets';
import {Lab} from '../../ep04_lostpilots/Ep04Hud';
import {callPose, handset} from '../../ep04_lostpilots/Act0Hook';
import {act6} from '../Ep06Cast';
import {C6, DATA, DESK, DISP, KitTag, LegacyWin, OnMon6, bankRoom, clickK, mouseAt, mouseGrip, ph, workDesk, type SceneP} from '../Ep06Kit';

export const CUE4 = {red: 40, closeA: 110, caller: 230, trace: 340, clock: 430, faceA: 500};
const XA = -0.85, XB = 0.85, Y = DESK.top, PB: V3 = [1.08, 0, -0.32], DB = 162, PHONE: V3 = [XB + 0.5, Y, 0.34];
const CLOCK = face('clock', [0.05, 2.02, 2.175], [1, 0, 0], [0, -1, 0], [0, 0, -1], 0.34, 0.34);
/** tờ sao kê in nằm trên bàn người A */
const SHEET = {c: [XA - 0.36, Y + 0.0012, 0.12] as V3, w: 0.21, h: 0.297};
/** mặt số: trong vòng tròn là nền sứ sáng nhẹ, ngoài vòng tròn trùng màu tường để không lộ góc vuông của mặt dán */
const DIAL: Mat = (h) => { if (Math.hypot(h.u - 0.5, h.v - 0.5) > 0.49) { setc(h, [78, 82, 90]); h.gk = 0.05; return; } glowMat([214, 210, 198], 0.3)(h); };
const ringing = (f: number) => (f % 64 < 34 ? 1 : 0) * (f < CUE4.trace + 40 ? 1 : 0);

/** màn hình đối soát: số dư dự kiến vs thực, chênh lệch đỏ nhấp nháy, bảng sao kê cuộn */
const Recon: React.FC<{f: number; red: number; row: number}> = ({f, red, row}) => {
  const k = ez((f - red) / 14), bl = f >= red ? 0.62 + 0.38 * Math.abs(Math.sin((f - red) * 0.12)) : 0, off = Math.max(0, f - red) * 0.35;
  return (
    <LegacyWin t="ACCOUNT RECONCILIATION" st={f >= red ? 'BREAK' : 'RUNNING'} stc={f >= red ? C6.alarm : C6.dim}>
      {[['EXPECTED', ph('BALANCE')], ['ACTUAL', ph('BALANCE')]].map(([l, v], i) => <g key={l} transform={`translate(${18 + i * 196} 66)`}><rect width={184} height={46} fill={C6.field} stroke="#2A3A58" /><text x={10} y={16} fontFamily={DATA} fontSize={10} fill={C6.dim}>{l}</text><text x={10} y={35} fontFamily={DATA} fontSize={10.5} fill={C6.ink}>{v}</text></g>)}
      <g transform="translate(410 66)" opacity={f2(Math.max(0.25, k))}><rect width={172} height={46} fill={C6.alarm} opacity={f2(0.22 + 0.5 * bl * k)} /><rect width={172} height={46} fill="none" stroke={C6.alarm} strokeWidth={2} /><text x={10} y={16} fontFamily={DATA} fontSize={10} fontWeight={700} fill="#FFD6D0">VARIANCE</text><text x={10} y={36} fontFamily={DISP} fontSize={19} fontWeight={700} fill="#FFFFFF">{f >= red ? '−[AMOUNT]' : '—'}</text></g>
      <g transform="translate(18 128)"><rect width={564} height={18} fill={C6.bar} />{['VALUE DATE', 'COUNTERPARTY', 'DEBIT', 'STATUS'].map((t, i) => <text key={t} x={[8, 120, 330, 460][i]} y={13} fontFamily={DATA} fontSize={10} fontWeight={700} fill={C6.cool}>{t}</text>)}</g>
      <g>{Array.from({length: 8}, (_, i) => { const y = 150 + i * 20 - (off % 20), j = i + Math.floor(off / 20), o = clamp(Math.min(y - 146, 292 - y) / 10), hot = j % 10 < 10 && f >= red && j >= 2 && j < 12, me = j === row; return o <= 0.01 ? null : <g key={i} opacity={f2(o)} transform={`translate(18 ${f1(y)})`}>{me && <rect width={564} height={19} fill={C6.amber} opacity={0.2} />}<text x={8} y={14} fontFamily={DATA} fontSize={10} fill={C6.ink}>{'[DATE]'}</text><text x={120} y={14} fontFamily={DATA} fontSize={10} fill={C6.ink}>{`FUND ${String((j % 10) + 1).padStart(2, '0')}`}</text><text x={330} y={14} fontFamily={DATA} fontSize={10} fill={hot ? '#FF8A7E' : C6.ink}>{'[AMOUNT]'}</text><text x={460} y={14} fontFamily={DATA} fontSize={10} fontWeight={700} fill={hot ? C6.alarm : C6.green}>{hot ? 'UNEXPECTED' : 'OK'}</text></g>; })}</g>
      <text x={18} y={316} fontFamily={DATA} fontSize={9.5} fill={C6.steel}>EDITORIAL RECREATION · ALL VALUES PLACEHOLDER</text>
    </LegacyWin>
  );
};
/** màn người B: danh sách 10 quỹ, trạng thái gọi đòi lại từng nơi */
const Recall: React.FC<{f: number}> = ({f}) => (
  <LegacyWin t="OUTBOUND WIRES · RECALL" st="IN PROGRESS" stc={C6.amber}>
    {Array.from({length: 10}, (_, i) => { const s = f > 60 + i * 38 ? (i % 3 === 0 ? 'NO RESPONSE' : '[STATUS]') : f > 30 + i * 38 ? 'CALLING…' : 'QUEUED'; return <g key={i} transform={`translate(18 ${64 + i * 24})`}><rect width={564} height={20} fill={i % 2 ? '#0E1829' : C6.field} /><text x={8} y={14} fontFamily={DATA} fontSize={10.5} fill={C6.ink}>{`FUND ${String(i + 1).padStart(2, '0')}`}</text><text x={120} y={14} fontFamily={DATA} fontSize={10.5} fill={C6.dim}>{'[CONTACT]'}</text><text x={556} y={14} textAnchor="end" fontFamily={DATA} fontSize={10.5} fontWeight={700} fill={s === 'CALLING…' ? C6.amber : s === 'QUEUED' ? C6.dim : C6.box}>{s}</text></g>; })}
  </LegacyWin>
);
/** mặt đồng hồ tường: 60 vạch, kim giờ + phút quay tua nhanh (vector, dán lên mặt số 3D) */
const Dial: React.FC<{t: number}> = ({t}) => {
  const mA = (t % 60) * 6, hA = (t / 60) * 30 + 8 * 30;
  return (
    <g transform="translate(170 170)"><circle r={166} fill="#E9E5DA" />{Array.from({length: 60}, (_, i) => { const a = (i * 6 * Math.PI) / 180, r0 = i % 5 ? 148 : 134; return <path key={i} d={`M${f1(Math.sin(a) * r0)} ${f1(-Math.cos(a) * r0)}L${f1(Math.sin(a) * 158)} ${f1(-Math.cos(a) * 158)}`} stroke="#1E2128" strokeWidth={i % 5 ? 2.5 : 7} />; })}
      <g transform={`rotate(${f2(hA)})`}><path d="M-6 18L-4 -86H4L6 18Z" fill="#1E2128" /></g><g transform={`rotate(${f2(mA)})`}><path d="M-4 22L-2.5 -128H2.5L4 22Z" fill="#1E2128" /></g><circle r={9} fill="#1E2128" /><circle r={3} fill={C6.alarm} /></g>
  );
};
const phone = (S: Scn, on: number) => {
  const p = PHONE, q = (x: number, y: number, z: number): V3 => add3(p, [x, y, z]);
  S.grp(satin('#1C1E22', 0.14), {o: p}); S.box(q(0, 0.025, 0), [0.1, 0.025, 0.09], 0.012).box(q(-0.02, 0.058, -0.01), [0.085, 0.016, 0.028], 0.012);
  S.grp(plainMat('#2C2F35', 0.08, 12, {n: 0.1, fr: 40, grit: 0.04}), {o: p}); for (let i = 0; i < 12; i++) S.box(q(0.03 + (i % 3) * 0.022, 0.051, 0.0 + Math.floor(i / 3) * 0.018), [0.008, 0.003, 0.006], 0.002);
  S.grp(emitMat(on ? '#FF3B2E' : '#4A1612', on ? 1 : 0.4), {cast: false, ao: 0}); S.cyl(q(-0.07, 0.05, 0.06), 0.004, 0.007, 0.007, ID, 0.002);
};
type Scene4P = SceneP & {cue?: Partial<typeof CUE4>};
export const Scene4_PanicDesk: React.FC<Scene4P> = ({f, end, cue}) => {
  const Q = {...CUE4, ...cue};
  const c = cutCam(f, end, [
    {at: 0, e: [[-2.5, 1.8, -1.95], [-2.2, 1.72, -1.75]], a: [[0.1, 1.05, 0.3], [0.05, 1.04, 0.3]], F: [460, 480]},
    {at: Q.closeA, e: [[-0.28, 1.32, -0.74], [-0.36, 1.27, -0.6]], a: [[XA, 1.02, 0.56], [XA, 1.02, 0.56]], F: [560, 600]},
    {at: Q.caller, e: [[2.05, 1.62, 1.05], [1.9, 1.6, 0.92]], a: [[1.0, 1.48, -0.32], [1.02, 1.5, -0.32]], F: [560, 590]},
    {at: Q.trace, e: [[XA + 0.32, 1.06, -0.16], [XA + 0.26, 1.02, -0.1]], a: [[XA - 0.24, 0.75, 0.12], [XA - 0.22, 0.75, 0.12]], F: [600, 630]},
    {at: Q.clock, e: [[0.32, 1.78, 1.05], [0.26, 1.82, 1.2]], a: [[0.05, 2.02, 2.18], [0.05, 2.02, 2.18]], F: [760, 800]},
    {at: Q.faceA, e: [[XA + 0.62, 1.3, 0.95], [XA + 0.55, 1.28, 0.86]], a: [[XA - 0.02, 1.16, -0.3], [XA - 0.02, 1.17, -0.3]], F: [560, 590]},
  ], 0.08);
  const shot = f < Q.closeA ? 0 : f < Q.caller ? 1 : f < Q.trace ? 2 : f < Q.clock ? 3 : f < Q.faceA ? 4 : 5;
  const red = ez((f - Q.red) / 14), fl = f >= Q.red ? 0.75 + 0.25 * Math.abs(Math.sin((f - Q.red) * 0.12)) : 0, row = 3 + Math.floor(Math.max(0, f - Q.red) / 48);
  const L: L3D[] = [
    {p: [-2.3, 2.6, -1.3], c: [1.85, 1.5, 1.12], r: 3.2, d: [0.55, -0.62, 0.55], cut: 0.55},
    {p: [2.4, 2.3, 2.0], c: [0.62, 0.86, 1.36], r: 3.4},
    {p: [XA, 1.08, 0.38], c: [lerp(0.24, 0.95, red) * fl, lerp(0.34, 0.16, red), lerp(0.52, 0.12, red)], r: 0.95},
    {p: [0, 2.7, 3.2], c: [0.5, 0.46, 0.42], r: 4.2},
  ];
  // người A: ngón trỏ trái dò xuống từng dòng của tờ sao kê; tay phải cuộn chuột (ngón trỏ lăn bánh xe)
  const v = clamp((f - Q.red) / 470), tp: V3 = [SHEET.c[0] + 0.03, Y + 0.0012, SHEET.c[2] + 0.1 - 0.2 * v + 0.004 * Math.sin(f * 0.2)];
  const Lp = restOn(add3(tp, [0.02, 0, -0.13]), [0, 1, 0], [0.12, 0, 1], -1, {fan: 0.5}), scroll = 0.5 * Math.sin(f * 0.5) * (f % 90 < 50 ? 1 : 0), R = mouseGrip(mouseAt(XA, 300, 170), scroll + clickK(f, [Q.red + 90, Q.trace + 30]), f);
  const gA = lookChain(f, [{at: 0, p: [XA, 1.03, 0.56]}, {at: Q.trace - 10, p: tp}, {at: Q.clock - 10, p: [XA, 1.0, 0.56]}]);
  // người B: đứng, điện thoại áp tai phải, tay trái chống mép bàn, thân lắc nhẹ sốt ruột
  const sway = Math.sin(f * 0.045), h = callPose(PB, DB + 6 * sway, [0, 1.67, 0.09]);
  const gB = lookChain(f, [{at: 0, p: [XB, 1.03, 0.56]}, {at: Q.caller + 30, p: [2.2, 1.55, 0.8]}, {at: Q.caller + 90, p: [XB, 1.03, 0.56]}]);
  const Lb = restOn([XB - 0.26, Y + 0.0008, -0.02], [0, 1, 0], [0.05, 0, 1], -1, {fan: 0.9, s: 1.02});
  const rk = ringing(f), PP = pj(c, add3(PHONE, [0, 0.06, 0])), seeP = depthOf(c, PHONE) > 0.2 && PP[0] > -40 && PP[0] < 1000 && PP[1] > -40 && PP[1] < 580;
  return (
    <Stage f={f} c={c} L={L} fd={13} fp={shot === 2 ? [1.05, 1.5, -0.32] : shot === 3 ? tp : shot === 4 ? CLOCK.O : shot === 5 ? [XA, 1.18, -0.3] : [XA, 1.02, 0.56]} fk={shot === 0 ? 2.2 : 4} shN={shot === 0 || shot === 3 ? 2 : 1}
      over={{monA: <OnMon6 c={c} id="monA" X={XA}><Recon f={f} red={Q.red} row={row} /></OnMon6>, monB: <OnMon6 c={c} id="monB" X={XB}><Recall f={f} /></OnMon6>, clock: <Warp c={c} O={CLOCK.O} U={CLOCK.U} V={CLOCK.V} w={340} h={340} nx={2} ny={2}><Dial t={2 + f * 0.075} /></Warp>}}
      build={(S) => {
        bankRoom(S, {x0: -4.5, x1: 4.5});
        workDesk(S, XA, 'monA', {clutter: shot === 3 ? 0.4 : 1});
        workDesk(S, XB, 'monB', {chair: false, clutter: 0.4});
        phone(S, rk);
        // tờ sao kê phẳng trên bàn, có bề dày giấy
        S.quad(add3(SHEET.c, [-SHEET.w / 2, 0, -SHEET.h / 2]), [SHEET.w, 0, 0], [0, 0, SHEET.h], [0, 1, 0], pages({l: [1, 0, 0], u: [0, 0, 1], f: [0, -1, 0]}, SHEET.c, SHEET.w, SHEET.h, {seed: 4, mark: true}), {ao: false});
        // đồng hồ tường: vành thép, mặt kính phẳng; mặt số dán vector
        S.grp(satin('#2A2D33', 0.3), {o: CLOCK.O}); S.tor([0.05, 2.02, 2.172], 0.176, 0.012, {l: [1, 0, 0], u: [0, 0, 1], f: [0, 1, 0]});
        S.grp(plainMat('#1E2128', 0.1, 12, {n: 0.1, fr: 30, grit: 0.04}), {o: CLOCK.O}); S.cyl([0.05, 2.02, 2.2], 0.02, 0.172, 0.172, {l: [1, 0, 0], u: [0, 0, -1], f: [0, 1, 0]}, 0.004);
        faceQuad(S, CLOCK, DIAL);
        act6(S, f, 'recon', {trim: shot === 0 ? undefined : 0.14, p: [XA, 0, DESK.sit[2]], deg: 180, sit: {y: DESK.seat}, lean: 21 + 1.6 * Math.sin(f * 0.07), twist: -3 + 2 * Math.sin(f * 0.04), ...gA, brow: 0.6, poseL: Lp, poseR: {...R, pole: [0.5, -1, -0.3]}});
        handset(S, h);
        act6(S, f, 'caller', {trim: shot === 2 || shot === 0 ? undefined : 0.2, p: PB, deg: DB + 6 * sway, lean: 9 + 2 * sway, twist: 5 * Math.sin(f * 0.031), ...gB, brow: 0.35, mouth: 0.18 + 0.22 * Math.max(0, Math.sin(f * 0.42) * Math.sin(f * 0.13)), poseR: h.pose, poseL: {...Lb, pole: [-0.5, -1, -0.4]}});
      }}>
      {rk > 0 && seeP && <g fill="none" stroke={C6.alarm} strokeLinecap="round" opacity={0.85}>{[0, 1, 2].map((i) => { const r = 12 + i * 9 + (f % 16) * 0.6; return <path key={i} d={`M${f1(PP[0] - r * 0.7)} ${f1(PP[1] - r * 0.7)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(PP[0] + r * 0.7)} ${f1(PP[1] - r * 0.7)}`} strokeWidth={2} strokeOpacity={f2(1 - i * 0.28)} />; })}</g>}
      <Lab f={f} at={6} out={Q.closeA - 6} x={48} y={64} t="THE NEXT MORNING" sub={ph('DATE · TIME')} col={C6.cool} size={22} />
      <Lab f={f} at={Q.closeA + 10} out={Q.caller - 6} x={48} y={470} t="BALANCE DOESN'T MATCH" sub={ph('VARIANCE')} col={C6.alarm} size={22} />
      <Lab f={f} at={Q.caller + 12} out={Q.trace - 6} x={48} y={470} t="CALLING EVERY LENDER" sub="ASKING FOR IT BACK" col={C6.amber} size={22} />
      <Lab f={f} at={Q.trace + 10} out={Q.clock - 6} x={48} y={470} t="LINE BY LINE" sub="STATEMENT · PLACEHOLDER" col={C6.cool} size={22} />
      <Lab f={f} at={Q.clock + 8} out={Q.faceA - 6} x={48} y={470} t="HOURS PASS" sub={ph('TIME')} col={C6.dim} size={22} />
      <KitTag f={f} />
    </Stage>
  );
};
export default Scene4_PanicDesk;
