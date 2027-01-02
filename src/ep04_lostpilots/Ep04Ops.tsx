/** TẬP #4 · TRUNG TÂM ĐIỀU PHỐI DALLAS: tường màn hình, ba dãy bàn cong, đèn bàn, điều phối viên ngồi đúng ghế đeo tai nghe,
 *  bàn chính ba màn hình + thẻ giấy ghép tay (thẻ TỔ BAY ↔ thẻ MÁY BAY). Người ngồi quay mặt về +z. */
import React from 'react';
import {ID, add3, mul3, nrm3, turn, type Fr, type HCam, type L3D, type V3} from '../core/CoreEng';
import {bump, emitMat, fadeF, fbm, mixc, mulc, n3, plainMat, setc, sstep, thin, type Scn} from '../core/CoreRay';
import {binder, flatPanel, joinery, keyboard, looseSheets, mouse, mug, pen, satin, seen, swivelChair} from '../core/CineKit';
import {restOn} from '../core/CoreBody';
import {C4, DISP, M, OnFace, Stage, Warp, face, faceQuad, glowMat, yawFr, type Face, type StageP} from './Ep04Assets';
import {extra} from './Ep04Cast';

export const OPS = {top: 0.74, seat: 0.47, sit: [0, 0, -0.44] as V3, h: 3.5};
const MY = [-27, 0, 27], MC: V3[] = [[-0.66, 1.04, 0.56], [0, 1.05, 0.68], [0.66, 1.04, 0.56]], MW = 0.6, MH = 0.34;
/** mặt ba màn hình của bàn chính */
export const MON = (i: number): Face => { const F = turn(yawFr(MY[i]), 0, -4, 0), c = MC[i]; return {id: `mon${i}`, O: add3(add3(add3(c, F.l, -MW / 2), F.u, MH / 2), F.f, -0.0008), U: mul3(F.l, MW), V: mul3(F.u, -MH), n: mul3(F.f, -1)}; };
/** tường màn hình lớn cuối phòng */
export const WALL = face('wall', [0, 2.02, 8.4], [1, 0, 0], [0, -1, 0], [0, 0, -1], 7.4, 2.5);
const WOOD = joinery('#5A4432', 0, {seed: 3});
/** cắt nhóm khối nằm hẳn ngoài khung nhìn của các bàn nền phía sau: giữ nguyên hình ảnh nhưng giảm tải dò tia */
const trimPod = (S: Scn, g0: number, far = false) => {
  const p0 = S.g[g0]?.i0 ?? S.gi.length, G = S.g.splice(g0), D = S.D.splice(p0 * 20), B = S.B.splice(p0 * 4); S.gi.length = p0;
  for (const g of G) {
    let on = false, maxR = 0, maxY = -9;
    for (let i = g.i0; i < g.i1; i++) {
      const b = (i - p0) * 4, r = B[b + 3];
      if (r > maxR) maxR = r;
      if (B[b + 1] + r > maxY) maxY = B[b + 1] + r;
      if (!on && seen(S, [B[b], B[b + 1], B[b + 2]], r, 0.12)) on = true;
    }
    // ở bàn nền xa sau vùng nét: bỏ các chi tiết nhỏ hoàn toàn bị che khuất dưới gầm bàn và tắt đổ bóng cho chi tiết li ti
    if (!on || (far && maxY < 0.42 && maxR < 0.16)) continue;
    const i0 = S.gi.length, id = S.g.length;
    for (let i = g.i0; i < g.i1; i++) { const d = (i - p0) * 20, b = (i - p0) * 4; for (let k = 0; k < 20; k++) S.D.push(D[d + k]); for (let k = 0; k < 4; k++) S.B.push(B[b + k]); S.gi.push(id); }
    S.g.push({...g, cast: far && maxR < 0.2 ? false : g.cast, i0, i1: S.gi.length});
  }
};
/** ghế xoay rút gọn cho bàn nền xa (đủ lưng, đệm, trụ — giữ đúng silhouette trong vùng bokeh) */
const farChair = (S: Scn, p: V3, F: Fr) => {
  const y = OPS.seat, q = (a: number, h: number, b: number): V3 => add3(add3(add3(p, F.l, a), F.f, b), [0, h, 0]), BF = turn(F, 0, 8, 0), bc = q(0, y + 0.36, -0.285);
  S.grp(satin('#3A3D43', 0.2), {o: p, F, cast: false}); S.cyl(q(0, 0.06, 0), y - 0.14, 0.028, 0.022, ID, 0.004);
  S.grp(plainMat('#23262C', 0.03, 8, {n: 0.18, fr: 40, grit: 0.07}), {o: p, F}); S.box(q(0, y - 0.04, 0.01), [0.245, 0.042, 0.235], 0.036, F).box(bc, [0.225, 0.29, 0.03], 0.028, BF);
};
/** bàn phụ: mặt gỗ, vách, hai màn hình, ghế, người (nếu có), giấy */
const pod = (S: Scn, f: number, x: number, z: number, yaw: number, who: number, i: number) => {
  if (!seen(S, [x, 0.95, z], 1.15)) return;
  const g0 = S.g.length, F = yawFr(yaw), q = (a: number, y: number, b: number): V3 => add3(add3(add3([x, 0, z], F.l, a), F.f, b), [0, y, 0]), far = S.e.c.Z < z - 2.0;
  S.grp(WOOD, {o: [x, 0, z], F}); S.box(q(0, 0.722, 0.1), [0.86, 0.018, 0.4], 0.008, F); S.grp(plainMat('#33383F', 0.04, 9, {n: 0.2, fr: 40, grit: 0.07}), {o: [x, 0, z], F}); S.box(q(0, 0.5, 0.49), [0.86, 0.42, 0.02], 0.008, F); for (const a of [-0.84, 0.84]) S.box(q(a, 0.35, 0.1), [0.018, 0.35, 0.36], 0.005, F);
  for (const a of [-0.31, 0.31]) flatPanel(S, q(a, 1.02, 0.3), turn(F, a * -46), 0.54, 0.31, 0.74, undefined, {glow: [['#24405E', '#2A4A46'], ['#1E3350', '#3A3A2E'], ['#27445F', '#1F3B52']][i % 3][a > 0 ? 1 : 0], k: 0.86});
  if (far) farChair(S, q(0, 0, -0.5), F); else { swivelChair(S, q(0, 0, -0.5), F, {}); keyboard(S, q(0, 0.74, -0.08), yaw); }
  if (who >= 0) {
    // mỗi nhân viên điều phối nền có pha thở, góc xoay đầu/vai giữa 2 màn hình và nhịp tay riêng (không ngồi đơ đồng bộ)
    const ph = i * 2.31 + who * 0.97, scan = 0.5 + 0.5 * Math.sin(f * (0.048 + (i % 5) * 0.008) + ph), nod = i % 3 === 1 ? 0.08 * Math.sin(f * 0.14 + ph) : 0;
    const baseLean = [3.5, 10.5, 2.0, 8.0, 12.0, 4.5, 9.0, 3.0, 7.0][i % 9] + 3.2 * Math.sin(f * (0.052 + (i % 4) * 0.011) + ph);
    const tw = (scan - 0.5) * 20 + 3.5 * Math.sin(f * 0.045 + ph * 1.4);
    const gaze = q((scan - 0.5) * 0.86, 1.02 + nod, 0.28);
    const callK = i % 3 === 1 ? 0.5 + 0.5 * Math.sin(f * 0.058 + ph) : 0;
    const tpL = 0.016 * Math.sin(f * 0.42 + ph), tpR = 0.016 * Math.sin(f * 0.47 + ph + 1.8);
    const arms = far
      ? (i % 3 === 1
          ? {handL: [0.16, 0.77, 0.34] as V3, handR: [-0.18, 0.77 + 0.32 * callK, 0.33 - 0.18 * callK] as V3}
          : i % 3 === 0
            ? {handL: [0.12, 0.78 + tpL, 0.36] as V3, handR: [-0.12, 0.78 + tpR, 0.36] as V3}
            : {handL: [0.18, 0.77 + 0.05 * (1 - scan), 0.35] as V3, handR: [-0.21, 0.77 + 0.06 * scan, 0.3] as V3})
      : (who % 3 === 0 ? {} : {poseL: restOn(q(-0.16, 0.7645, -0.2), [0, 1, 0], F.f, -1), poseR: restOn(q(0.16, 0.7645, -0.2), [0, 1, 0], F.f, 1)});
    extra(S, f, who, {p: q(0, 0, -0.5), deg: 180 - yaw, desk: true, sit: {y: OPS.seat}, lean: baseLean, twist: tw, gaze, mouth: i % 3 === 1 ? 0.15 + 0.2 * Math.max(0, Math.sin(f * 0.36 + ph)) : 0, ...arms});
  } else mug(S, q(0.6, 0.74, -0.05));
  trimPod(S, g0, far);
};
export const opsRoom = (S: Scn, f: number, o: {people?: number; hero?: boolean; wall?: V3} = {}) => {
  const H = OPS.h, X = 7.6, z1 = 8.6, z0 = -5, c = S.e.c, n = o.people ?? 9;
  S.quad([-X, 0, z0], [2 * X, 0, 0], [0, 0, z1 - z0], [0, 1, 0], (h) => { const u = ((h.x / 0.6) % 1 + 1) % 1, v = ((h.z / 0.6) % 1 + 1) % 1, k = (Math.floor(h.x / 0.6) + Math.floor(h.z / 0.6)) & 1; setc(h, [48, 52, 60], (k ? 0.92 : 1.03) * (0.88 + 0.26 * n3(h.x * 60, 1, h.z * 60))); if (Math.min(u, v) < 0.012) mulc(h, 0.72); bump(h, 160, 0.2); h.gk = 0.11; });
  S.quad([-X, H, z0], [0, 0, z1 - z0], [2 * X, 0, 0], [0, -1, 0], (h) => { setc(h, [58, 62, 70]); const g = Math.min(((h.x / 1.2) % 1 + 1) % 1, ((h.z / 1.2) % 1 + 1) % 1) * 1.2; if (g < 0.03) { mulc(h, 1 - 0.5 * fadeF(h, 0.05) * (1 - sstep(0.006, 0.016, g))); thin(h, g); } const a = ((h.x / 2.4) % 1 + 1) % 1 - 0.5, b = ((h.z / 2.4) % 1 + 1) % 1 - 0.5; if (Math.hypot(a, b) < 0.03) { setc(h, [255, 226, 186]); h.em = 0.9; } h.gk = 0.03; }, {ao: false});
  const wall = (h: Parameters<typeof mulc>[0]) => { setc(h, [70, 76, 86], 0.94 + 0.1 * (fbm(h.z, h.y, 2) - 0.5)); const g = Math.abs((((h.z + h.x) / 1.4) % 1 + 1) % 1 - 0.5) * 1.4; if (g < 0.03) { mulc(h, 1 - 0.5 * fadeF(h, 0.05) * (1 - sstep(0.006, 0.016, g))); thin(h, g); } if (h.y < 0.12) setc(h, [30, 33, 38]); h.gk = 0.05; };
  if (c.X > -X) S.quad([-X, 0, z0], [0, 0, z1 - z0], [0, H, 0], [1, 0, 0], wall); if (c.X < X) S.quad([X, 0, z0], [0, 0, z1 - z0], [0, H, 0], [-1, 0, 0], wall); S.quad([-X, 0, z1], [2 * X, 0, 0], [0, H, 0], [0, 0, -1], wall); S.quad([-X, 0, z0], [2 * X, 0, 0], [0, H, 0], [0, 0, 1], wall);
  // tường màn hình: khung, gờ chia ô, mặt sáng
  S.grp(M.black, {o: WALL.O}); S.box([0, 2.02, 8.5], [3.8, 1.34, 0.07], 0.02); faceQuad(S, WALL, glowMat(o.wall ?? [13, 22, 38]));
  // các dãy bàn
  let k = 0; for (const [z, xs] of [[3.0, [-4.4, -2.2, 0.15, 2.5, 4.8]], [5.4, [-3.6, -1.3, 1.2, 3.6]]] as [number, number[]][]) for (const x of xs) { pod(S, f, x, z, x * -3, k < n ? 100 + k : -1, k); k++; }
  if (o.hero === false) return;
  // bàn chính
  const Y = OPS.top; S.grp(WOOD, {o: [0, 0, 0]}); S.box([0, Y - 0.016, 0.28], [1.2, 0.016, 0.5], 0.008).box([0, Y - 0.045, 0.3], [1.14, 0.014, 0.44], 0.006); S.grp(satin('#2B2E34', 0.15)); for (const x of [-1.08, 1.08]) S.box([x, 0.36, 0.3], [0.03, 0.345, 0.03], 0.006).box([x, 0.02, 0.3], [0.035, 0.018, 0.4], 0.008); S.box([0, 0.48, 0.7], [1.08, 0.18, 0.01], 0.003);
  for (let i = 0; i < 3; i++) flatPanel(S, MC[i], turn(yawFr(MY[i]), 0, -4, 0), MW, MH, Y, `mon${i}`);
};
/** đồ lặt vặt trên bàn chính khi không trải thẻ */
export const deskClutter = (S: Scn, o: {kb?: V3; kbYaw?: number; mouse?: V3} = {}) => {
  const Y = OPS.top, kb = o.kb ?? [0, Y, 0.12], ms = o.mouse ?? [0.33, Y, 0.1];
  if (seen(S, kb, 0.28)) keyboard(S, kb, o.kbYaw ?? 0);
  if (seen(S, ms, 0.12)) mouse(S, ms, -8);
  if (seen(S, [0.62, Y + 0.05, 0.18], 0.12)) mug(S, [0.62, Y, 0.18], 40);
  if (seen(S, [-0.3, Y, 0.02], 0.14)) pen(S, [-0.3, Y, 0.02], 60);
  if (seen(S, [0.96, Y + 0.16, 0.42], 0.26)) { binder(S, [0.92, Y, 0.42], 168, '#1F2A44', {seed: 1}); binder(S, [1.0, Y, 0.43], 171, '#2C333D', {seed: 3}); }
  if (seen(S, [0.86, Y, 0.06], 0.24)) looseSheets(S, [0.86, Y, 0.06], -14, {n: 5, seed: 6});
  if (seen(S, [-0.72, Y, 0.06], 0.24)) looseSheets(S, [-0.72, Y, 0.06], 12, {n: 4, seed: 9});
};
/** key ấm từ đèn trần lệch trái, rim xanh từ tường màn hình, hắt sáng màn hình lên mặt */
export const opsLights = (k = 1): L3D[] => [{p: [-1.9, 2.75, -1.0], c: [1.85 * k, 1.5 * k, 1.1 * k], r: 2.7}, {p: [2.9, 2.6, 2.8], c: [0.7 * k, 0.95 * k, 1.42 * k], r: 3.2}, {p: [0.02, 1.12, 0.42], c: [0.28 * k, 0.4 * k, 0.62 * k], r: 0.8}, {p: [0, 2.9, 4.4], c: [0.66 * k, 0.58 * k, 0.5 * k], r: 4}];
export const OpsStage: React.FC<Omit<StageP, 'L'> & {L?: L3D[]; people?: number; hero?: boolean; wall?: React.ReactNode; wallC?: V3; mons?: (React.ReactNode | null)[]}> = ({L, people, hero, wall, wallC, mons, build, over, children, f, c, ...r}) => (
  <Stage f={f} c={c} fd={36} fog="#111826" amb={[0.095, 0.102, 0.125]} sky={[0.045, 0.05, 0.064]} L={L ?? opsLights()} env={{sh2: 3.4}} {...r} over={{...(wall ? {wall: <OnFace c={c} F={WALL} w={960} h={324} nx={4} ny={2}>{wall}</OnFace>} : {}), ...Object.fromEntries((mons ?? []).map((m, i) => [`mon${i}`, m && <OnMon key={i} c={c} i={i}>{m}</OnMon>]).filter(([, m]) => m)), ...over}} build={(S) => { opsRoom(S, f, {people, hero, wall: wallC}); build(S); }}>{children}</Stage>
);
/** nội dung khổ 600×340 lên màn hình i */
export const OnMon: React.FC<{c: HCam; i: number; children: React.ReactNode}> = ({c, i, children}) => <OnFace c={c} F={MON(i)} w={600} h={340} nx={3} ny={2}>{children}</OnFace>;

/* ═════════════ THẺ GIẤY GHÉP TAY ═════════════ */
export type Card = {id: string; p: V3; yaw: number; w?: number; d?: number; kind: 'crew' | 'plane'; label: string; sub: string; col?: string};
const CW = 0.118, CD = 0.052;
/** thẻ bìa nằm trên bàn: bề dày thật + mặt in. p = tâm đáy thẻ */
export const card = (S: Scn, o: Card) => { const F = yawFr(o.yaw), w = o.w ?? CW, d = o.d ?? CD, c = add3(o.p, [0, 0.0012, 0]); S.grp((h) => { setc(h, o.kind === 'crew' ? [206, 200, 184] : [150, 172, 198], 0.96 + 0.08 * (n3(h.x * 80, h.y * 80, h.z * 80) - 0.5)); h.gk = 0.03; }, {o: c, F}); S.box(c, [w / 2, 0.0011, d / 2], 0.0008, F); const T = cardFace(o); S.quad(T.O, T.U, T.V, T.n, (h) => { setc(h, o.kind === 'crew' ? [212, 206, 190] : [158, 180, 206]); h.gk = 0.02; }, {id: T.id, ao: false}); };
export const cardFace = (o: Card): Face => { const F = yawFr(o.yaw); return face(o.id, add3(o.p, [0, 0.0034, 0]), F.l, mul3(F.f, -1), [0, 1, 0], o.w ?? CW, o.d ?? CD); };
export const cardOver = (c: HCam, o: Card): [string, React.ReactNode] => { const T = cardFace(o); return [o.id, <Warp key={o.id} c={c} O={T.O} U={T.U} V={T.V} w={118} h={52} nx={1} ny={1}><rect width={6} height={52} fill={o.col ?? (o.kind === 'crew' ? '#8A6A2E' : '#234A7C')} /><text x={14} y={24} fontFamily={DISP} fontSize={19} fontWeight={700} letterSpacing={0.6} fill="#161B24">{o.label}</text><text x={14} y={42} fontFamily={DISP} fontSize={12.5} fontWeight={500} letterSpacing={0.8} fill="#3B4350">{o.sub}</text>{o.kind === 'plane' && <path d="M100 14L104 26L112 30V33L104 31L103 38L106 40V42L100 41L94 42V40L97 38L96 31L88 33V30L96 26Z" fill="#234A7C" />}</Warp>]; };
export {ID, bump, mixc, emitMat, nrm3, C4, type Fr};
