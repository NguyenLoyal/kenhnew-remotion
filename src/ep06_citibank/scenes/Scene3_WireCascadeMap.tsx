/** CẢNH MẪU 3 · BẢN ĐỒ DÒNG TIỀN: từ trụ sở ngân hàng một đường trục toả ra 10 nhánh tới 10 quỹ cho vay.
 *  Nhịp: trụ sở trong bóng tối → dòng dự định mảnh màu xanh lạnh ($7.8M INTENDED) → khựng → cả mạng đổi sang cam #FF5B00, nhánh bung lần lượt (~$900M SENT) → kéo máy lên cao nhìn toàn mạng.
 *  Bàn sơ đồ trải tới chân trời (không đế vuông lơ lửng). Vị trí các quỹ là SƠ ĐỒ, không phải địa lý; tên quỹ là nhãn trung tính FUND 01…10. */
import React from 'react';
import {ID, add3, clamp, ez, lerp, rnd, type L3D, type V3} from '../../core/CoreEng';
import {emitMat, fbm, mixc, n3, plainMat, setc, type Mat, type Scn} from '../../core/CoreRay';
import {easeOutExpo} from '../../rules/motionTokens';
import {Stage, cutCam, every, seam} from '../../ep04_lostpilots/Ep04Assets';
import {Lab, Path3, Pin3, Stat} from '../../ep04_lostpilots/Ep04Hud';
import {Pulse, Ripple, arc} from '../../ep04_lostpilots/Ep04Map';
import {C6, KitTag, type SceneP} from '../Ep06Kit';

export const CUE3 = {intend: 120, hold: 290, send: 318, fan: 340, gap: 9, wide: 470};
const HQ: V3 = [-1.7, 0, 0.1], HUB: V3 = [-0.55, 0.06, 0.05];
/** 10 quỹ trên một cung rộng phía phải trụ sở (sơ đồ) */
const FUNDS: V3[] = Array.from({length: 10}, (_, i) => { const a = ((-58 + i * (116 / 9)) * Math.PI) / 180, R = 1.75 + 0.22 * (rnd(i * 4.1) - 0.5); return [HUB[0] + Math.cos(a) * R, 0, HUB[2] + Math.sin(a) * R * 0.95]; });
const TOP = (p: V3): V3 => [p[0], 0.13, p[2]];
/** mặt bàn sơ đồ: sơn xám đêm, thớ lì, lưới khắc chìm 0,5 m mờ dần về xa */
const BOARD: Mat = (h) => { setc(h, [30, 38, 54], 0.86 + 0.22 * fbm(h.x * 1.6, 3, h.z * 1.6)); seam(h, every(h.x, 0.5), 0.006, 0.35); seam(h, every(h.z, 0.5), 0.006, 0.35); h.gk = 0.06; h.gl = 0.05; h.gp = 10; };
/** thân tháp: tường kính chia tầng, khung đứng, vài ô cửa còn sáng (đêm) */
const TOWER: Mat = (h) => { setc(h, [64, 74, 90], 0.92 + 0.1 * n3(h.x * 30, h.y * 30, h.z * 30)); const fl = every(h.y, 0.042), mu = every(h.x + h.z, 0.028); seam(h, fl, 0.005, 0.55); seam(h, mu, 0.003, 0.35); if (fl > 0.006 && mu > 0.004 && n3(Math.floor(h.y / 0.042) * 3.1, Math.floor((h.x + h.z) / 0.028) * 1.7, 2) > 0.66) { mixc(h, [214, 196, 150], 0.55); h.em = 0.3; } h.gk = 0.05; };
const CONC = plainMat('#59606B', 0.05, 10, {n: 0.14, fr: 30, grit: 0.07}), RING = plainMat('#6C7683', 0.22, 16, {n: 0.14, fr: 30, grit: 0.05});
const bank = (S: Scn) => {
  const q = (x: number, y: number, z: number): V3 => add3(HQ, [x, y, z]);
  S.grp(CONC, {o: HQ}); S.box(q(0, 0.035, 0), [0.34, 0.035, 0.27], 0.006).box(q(0, 0.09, 0), [0.29, 0.02, 0.22], 0.004);
  S.grp(TOWER, {o: HQ}); S.box(q(0, 0.42, 0), [0.17, 0.31, 0.14], 0.004).box(q(0.02, 0.8, 0.01), [0.13, 0.08, 0.11], 0.004).box(q(0.03, 0.93, 0.01), [0.09, 0.05, 0.08], 0.003);
  S.grp(plainMat('#2E333B', 0.1, 12, {n: 0.1, fr: 40, grit: 0.05}), {o: HQ}); S.box(q(0.03, 1.0, 0.01), [0.05, 0.02, 0.045], 0.003).cyl(q(0.05, 1.02, 0.02), 0.09, 0.004, 0.003, ID, 0.001);
  for (const s of [-1, 1]) S.box(q(s * 0.2, 0.2, 0), [0.016, 0.1, 0.13], 0.003);
};
/** trụ nút quỹ: vòng đế thép, thân lục giác vát, đèn đỉnh. hot 0..1 = đã nhận tiền chuyển nhầm */
const fundPost = (S: Scn, p: V3, hot: number, on: number) => {
  S.grp(RING, {o: p}); S.cyl(p, 0.016, 0.075, 0.072, ID, 0.004).cyl(add3(p, [0, 0.016, 0]), 0.012, 0.058, 0.058, ID, 0.003);
  S.grp(plainMat('#3A414C', 0.06, 10, {n: 0.16, fr: 40, grit: 0.06}), {o: p}); S.cyl(add3(p, [0, 0.028, 0]), 0.085, 0.04, 0.034, ID, 0.006);
  S.grp(emitMat(hot > 0.5 ? C6.box : '#9DB9DA', 0.35 + 0.6 * Math.max(on, hot)), {cast: false, ao: 0}); S.cyl(add3(p, [0, 0.113, 0]), 0.016, 0.03, 0.028, ID, 0.004);
};
const ex = (f: number, a: number, n = 16) => easeOutExpo(clamp((f - a) / n));

type Scene3P = SceneP & {cue?: Partial<typeof CUE3>};
export const Scene3_WireCascadeMap: React.FC<Scene3P> = ({f, end, cue}) => {
  const Q = {...CUE3, ...cue}, hitAt = (i: number) => Q.fan + i * Q.gap + 18;
  const c = cutCam(f, end, [
    {at: 0, e: [[-3.0, 0.42, -1.4], [-2.75, 0.5, -1.25]], a: [[-1.7, 0.62, 0.1], [-1.6, 0.58, 0.1]], F: [520, 540]},
    {at: Q.intend, e: [[-0.9, 3.0, -2.9], [-0.6, 3.2, -3.0]], a: [[-0.2, 0.0, 0.3], [-0.1, 0.0, 0.3]], F: [470, 480]},
    {at: Q.send, e: [[-1.15, 0.7, -1.2], [-0.2, 0.62, -1.35]], a: [[-0.5, 0.12, 0.05], [0.5, 0.12, 0.2]], F: [470, 500]},
    {at: Q.wide, e: [[0.0, 4.2, -2.4], [0.1, 4.8, -2.2]], a: [[-0.3, 0, 0.3], [-0.3, 0, 0.3]], F: [500, 500]},
  ], 0.06);
  const hot = f >= Q.send, k0 = ex(f, Q.intend + 10, 30), sent = ex(f, Q.send, 10), dim = f >= Q.hold && f < Q.send ? 0.35 : 1;
  const trunk = arc(add3(HQ, [0.2, 0.3, 0]), add3(HUB, [0, 0.02, 0]), 10, 0.25), branch = (i: number) => arc(HUB, TOP(FUNDS[i]), 12, 0.22);
  const L: L3D[] = [{p: [-3.6, 3.4, -2.6], c: [1.6, 1.45, 1.3], r: 5}, {p: [2.8, 2.2, 3.4], c: [0.62, 0.86, 1.38], r: 4.6}, {p: [0.4, 2.8, -4.2], c: [0.24, 0.26, 0.33], r: 6}, ...(hot ? [{p: [0.4, 0.6, 0.2] as V3, c: [0.95 * sent, 0.38 * sent, 0.05] as V3, r: 2.2}] : [])];
  return (
    <Stage f={f} c={c} L={L} fd={13} fmax={0.94} fog={C6.night} amb={[0.1, 0.11, 0.14]} sky={[0.05, 0.06, 0.08]} shN={1} fp={f < Q.intend ? [-1.7, 0.6, 0.1] : f < Q.wide ? HUB : [0, 0, 0.3]} fk={f < Q.intend ? 3 : 1.6}
      build={(S) => {
        S.quad([-60, 0, -60], [120, 0, 0], [0, 0, 120], [0, 1, 0], BOARD, {id: 'board', ao: false});
        bank(S);
        S.grp(RING, {o: HUB}); S.cyl(add3(HUB, [0, -0.06, 0]), 0.05, 0.05, 0.046, ID, 0.004);
        FUNDS.forEach((p, i) => fundPost(S, p, hot ? ex(f, hitAt(i), 6) : 0, k0 * 0.5));
      }}>
      {/* dòng dự định: mảnh, xanh lạnh, hạt sáng chạy đều */}
      {!hot && k0 > 0.01 && <><Path3 c={c} pts={trunk} col="#9DB9DA" w={1.3} k={k0 * dim} glow />{FUNDS.map((_, i) => <Path3 key={i} c={c} pts={branch(i)} col="#9DB9DA" w={0.9} k={k0 * dim * 0.8} draw={ez((f - Q.intend - 14 - i * 3) / 30)} />)}{FUNDS.map((_, i) => <Pulse key={`p${i}`} c={c} pts={branch(i)} f={f} at={Q.intend + 40} per={70} n={1} r={1.6} col="#DCE9FF" k={k0 * dim} />)}</>}
      {/* dòng thực gửi: dày, cam, bung lần lượt từng nhánh */}
      {hot && <><Path3 c={c} pts={trunk} col={C6.box} w={lerp(1.3, 5, sent)} glow k={0.95} />{FUNDS.map((_, i) => <Path3 key={i} c={c} pts={branch(i)} col={C6.box} w={3.2} glow k={0.95} draw={ez((f - Q.fan - i * Q.gap) / 18)} />)}{FUNDS.map((_, i) => <Pulse key={`p${i}`} c={c} pts={branch(i)} f={f} at={hitAt(i)} per={34} n={2} r={2.6} col="#FFD2B3" />)}<Pulse c={c} pts={trunk} f={f} at={Q.send} per={22} n={3} r={3.2} col="#FFE3CF" />{FUNDS.map((p, i) => <Ripple key={`r${i}`} c={c} p={[p[0], 0.005, p[2]]} f={f} at={hitAt(i)} R={0.32} per={48} n={2} col={C6.box} />)}</>}
      {/* nhãn */}
      <Pin3 c={c} p={add3(HQ, [0, 1.16, 0])} f={f} at={18} t="BANK HQ" sub="SCHEMATIC" size={17} />
      {hot && FUNDS.map((p, i) => <Pin3 key={i} c={c} p={[p[0], 0.2, p[2]]} f={f} at={hitAt(i)} t={`FUND ${String(i + 1).padStart(2, '0')}`} col={C6.box} size={14} dy={-14} />)}
      <Lab f={f} at={Q.intend + 40} out={Q.hold - 4} x={48} y={470} t="10 FUNDS ON THE LOAN" sub="COUNT · PLACEHOLDER, VERIFY" col="#9DB9DA" size={20} />
      <Stat f={f} at={Q.intend + 30} out={Q.send - 6} x={60} y={108} t="$7.8M" small="INTENDED" sub="INTEREST PAYMENT · PLACEHOLDER" col="#9DB9DA" size={62} />
      <Stat f={f} at={Q.send + 8} x={60} y={108} n={{to: 900, from: 8, dur: 90, pre: '~$', suf: 'M'}} small="SENT" sub="PRINCIPAL · PLACEHOLDER, VERIFY" col={C6.box} size={62} />
      <Lab f={f} at={Q.hold} out={Q.send - 2} x={480} y={470} anchor="middle" t="THEN THE WIRE WENT OUT" col={C6.amber} size={22} />
      <Lab f={f} at={Q.wide + 16} x={48} y={470} t="10 FUNDS · ONE WIRE" sub="SCHEMATIC, NOT GEOGRAPHIC" col={C6.box} size={22} />
      <KitTag f={f} />
    </Stage>
  );
};
export default Scene3_WireCascadeMap;
