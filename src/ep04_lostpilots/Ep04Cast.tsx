/** TẬP #4 · DÀN NHÂN VẬT: mỗi người một bộ số gương mặt, tuổi, tóc, dáng, trang phục (không ai trùng mặt ai).
 *  Tất cả là hình minh hoạ, KHÔNG phải chân dung giống thật của người trong vụ việc. Đồng phục chung chung, không logo hãng. */
import {plainMat, type Scn} from '../core/CoreRay';
import {add3, cross3, depthOf, mul3, nrm3, rnd, sub3, type V3} from '../core/CoreEng';
import {seen} from '../core/CineKit';
import {mannequin, type MannequinO, type MannequinOut} from '../core/MannequinBody';
import {shirtCuff} from './Ep04Props';

export type Pose = Partial<MannequinO> & {p: V3; deg: number; gaze?: V3; /** cảnh cận: bỏ các khối cơ thể nằm ngoài khung hình quá ngần này mét */ trim?: number; /** máy đặt ngang tầm mắt nhân vật (nhìn xuống tay mình): không dựng đầu */ pov?: boolean; /** cận mặt: lông tơ bắt sáng ở rìa, để sống mũi và cằm không bị viền tối khi đèn ở sau máy quay */ down?: number};
type Look = Partial<MannequinO> & {fit: MannequinO['fit']; /** số vạch cầu vai phi công */ bars?: number};
const PILOT = {kind: 'shirt' as const, top: '#B4B9C0', shirt: '#B4B9C0', tie: '#1B2130', pants: '#1D222D', shoes: '#141210', belt: '#17140F'};
export const CAST = {
  /** cơ trưởng buồng lái mở màn: ngoài ngũ tuần, tóc bạc cắt ngắn, hàm vuông */
  capt: {H: 1.81, seed: 3, build: 1.04, belly: 0.25, hair: 'crop', hairCol: '#7D7870', bars: 4, face: {skin: '#B4866A', age: 0.7, wide: 1.03, jaw: 1.07, cheek: 0.1, nose: 1.06, brow: 1.1, browK: 1.0, eyeCol: '#53636E', grey: 0.7}, fit: PILOT},
  /** cơ phó: nữ, ngoài tam tuần, tóc nâu sẫm búi */
  fo: {H: 1.7, seed: 8, build: 0.9, hair: 'bun', hairCol: '#33241C', bars: 3, face: {skin: '#A9795A', age: 0.25, fem: 1, wide: 0.97, jaw: 0.95, cheek: 0.4, nose: 0.9, lip: 0.45, lipF: 1.2, eyeCol: '#2C1D15'}, fit: PILOT},
  /** cơ trưởng ở Denver (ví dụ minh hoạ): tứ tuần, tóc đen, râu lún phún */
  denver: {H: 1.78, seed: 14, hair: 'sidepart', hairCol: '#231C19', bars: 4, face: {skin: '#8C5F43', age: 0.45, wide: 1.0, jaw: 1.02, cheek: 0.2, nose: 1.02, noseW: 1.14, lipF: 1.2, stubble: 0.35, eyeCol: '#2A1C14', grey: 0.15}, fit: PILOT},
  /** Seth Kornblum (hình minh hoạ, không giống chân dung): cơ trưởng 28 năm bay, tóc muối tiêu rẽ ngôi, kính */
  kornblum: {H: 1.79, seed: 21, build: 1.0, belly: 0.15, hair: 'sidepart', hairCol: '#5E564D', bars: 4, acc: 'glasses', face: {skin: '#BB8D73', age: 0.6, wide: 0.98, jaw: 1.0, cheek: -0.1, nose: 1.1, bridge: 0.6, brow: 1.05, eyeCol: '#46525A', grey: 0.55}, fit: PILOT},
  /** nhân viên cổng: nữ, tóc ngắn ngang vai, áo len xanh than */
  agent: {H: 1.67, seed: 27, build: 0.94, hair: 'bob', hairCol: '#4B3427', face: {skin: '#B98A70', age: 0.4, fem: 1, wide: 1.02, cheek: 0.4, nose: 0.92, lip: 0.5, lipF: 1.1, eyeCol: '#40302A'}, fit: {kind: 'suit', top: '#25304A', trim: '#2A3652', shirt: '#A9AFB8', pants: '#20242E'}},
  /** điều phối viên Dallas: nam, xắn tay áo, đeo tai nghe */
  sched: {H: 1.77, seed: 33, build: 1.06, belly: 0.4, hair: 'receding', hairCol: '#3B2E26', acc: 'earpiece', face: {skin: '#B58468', age: 0.5, wide: 1.06, jaw: 1.04, cheek: 0.5, nose: 1.0, stubble: 0.7, eyeCol: '#4C5B60'}, fit: {kind: 'shirt', top: '#8FA0B4', shirt: '#8FA0B4', pants: '#2B2A2C', rolled: true, tie: '#3A2830'}},
  /** điều phối viên thứ hai: nữ da màu, tóc búi, áo len xám */
  sched2: {H: 1.68, seed: 39, build: 0.95, hair: 'bun', hairCol: '#1A1513', acc: 'earpiece', face: {skin: '#6E4732', age: 0.35, fem: 1, wide: 1.02, cheek: 0.4, nose: 0.96, noseW: 1.2, lip: 0.4, lipF: 1.35, eyeCol: '#20140E'}, fit: {kind: 'suit', top: '#4A4650', trim: '#514D58', shirt: '#A39E98', pants: '#24242A', open: true}},
} satisfies Record<string, Look>;
export type Who = keyof typeof CAST;
const EPA = plainMat('#171B26', 0.03, 8, {n: 0.2, fr: 60, grit: 0.05}), GOLD = plainMat('#A98A4C', 0.18, 14, {n: 0.14, fr: 80, grit: 0.04});
/** cầu vai phi công: nẹp vải + vạch vàng, nằm sát sống vai */
const epaulettes = (S: Scn, m: MannequinOut, bars: number) => {
  for (const sd of [1, -1]) {
    const T = m.TF, s = m.s, t = (x: number, y: number, z: number): V3 => add3(add3(add3(m.hip, T.l, x * s), T.u, y * s), T.f, z * s);
    const a = t(sd * 0.075, 0.518, -0.012), b = t(sd * 0.178, 0.484, -0.008), d = nrm3(sub3(b, a)), n = nrm3(cross3(mul3(T.f, sd), d)), F = {l: d, u: n, f: T.f}, up = n[1] < 0 ? -1 : 1, c = add3(add3(a, sub3(b, a), 0.5), n, up * 0.0005);
    S.grp(EPA, {o: c, F, cast: false}); S.box(c, [0.052 * s, 0.0045, 0.0235 * s], 0.003, F);
    S.grp(GOLD, {o: c, F, cast: false}); for (let i = 0; i < bars; i++) S.box(add3(add3(c, d, (0.038 - i * 0.0135) * s), n, up * 0.0036), [0.0036 * s, 0.0022, 0.0228 * s], 0.001, F);
  }
};
/** măng-sét sơ mi phi công: vòng vải đứng dáng che đầu ống tay, lộ cổ tay và khuy */
const cuffs = (S: Scn, m: MannequinOut) => { for (const i of [0, 1] as const) { const z = depthOf(S.e.c, m.wr[i]); if (z < 0.1 || z > 5 || !seen(S, m.wr[i], 0.08)) continue; const ax = nrm3(sub3(m.wr[i], m.el[i])); shirtCuff(S, add3(m.wr[i], ax, 0.017 * m.s), ax, [0, 1, 0], 0.0405 * m.s, 0.058 * m.s); } };
/** cắt các nhóm khối (từ nhóm g0 trở đi) nằm hẳn ngoài khung hình: cận tay hay cận mặt không phải dò bóng qua chân, lưng, đầu ở ngoài hình */
const trimOut = (S: Scn, g0: number, pad: number, head?: V3) => {
  const p0 = S.g[g0]?.i0 ?? S.gi.length, G = S.g.splice(g0), D = S.D.splice(p0 * 20), B = S.B.splice(p0 * 4); S.gi.length = p0;
  for (const g of G) {
    let on = false;
    for (let i = g.i0; i < g.i1 && !on; i++) { const b = (i - p0) * 4; on = seen(S, [B[b], B[b + 1], B[b + 2]], B[b + 3], pad); }
    if (on && head) { let far = false; for (let i = g.i0; i < g.i1 && !far; i++) { const b = (i - p0) * 4; far = Math.hypot(B[b] - head[0], B[b + 1] - head[1], B[b + 2] - head[2]) > 0.34; } on = far; }
    if (!on) continue;
    const i0 = S.gi.length, id = S.g.length;
    for (let i = g.i0; i < g.i1; i++) { const d = (i - p0) * 20, b = (i - p0) * 4; for (let k = 0; k < 20; k++) S.D.push(D[d + k]); for (let k = 0; k < 4; k++) S.B.push(B[b + k]); S.gi.push(id); }
    S.g.push({...g, i0, i1: S.gi.length});
  }
};
export const act = (S: Scn, f: number, who: Who, {trim, pov, down, ...o}: Pose): MannequinOut => { const {bars, ...L} = CAST[who] as Look, g0 = S.g.length, m = mannequin(S, {...L, ...o, f}); if (bars && m.s) { epaulettes(S, m, bars); cuffs(S, m); } if (down) for (let i = g0; i < S.g.length; i++) { const g = S.g[i], b = g.i0 * 4; if (g.i1 > g.i0 && Math.hypot(S.B[b] - m.head[0], S.B[b + 1] - m.head[1], S.B[b + 2] - m.head[2]) < 0.16) { const q = g.mat; g.mat = (h) => { q(h); h.fz = Math.max(h.fz, down); }; } } if (trim !== undefined) trimOut(S, g0, trim, pov ? m.head : undefined); return m; };

/** hành khách / nhân viên nền: trộn da, tóc, dáng, màu áo theo hạt giống nên không ai giống ai. crew = phi hành đoàn (sơ mi trắng, cà vạt) */
const SK = ['#B98A70', '#8E5F42', '#A97A58', '#C0907A', '#6E4732', '#B07F62'], HC = ['#2A211C', '#5B4330', '#8E8A84', '#1B1715', '#6E5338', '#3A2B20'], CO = ['#5A4A42', '#3F4F63', '#6A5A3C', '#4B3B4B', '#3E5148', '#6B4038', '#54565C', '#2F3B52'], HR = ['crop', 'sidepart', 'bob', 'slick', 'bun', 'receding', 'wavy'] as const;
export const extra = (S: Scn, f: number, i: number, o: Pose & {crew?: boolean; desk?: boolean}) => {
  const {crew, desk, ...q} = o, r = (k: number) => rnd(i * 13.7 + k * 5.3), h = HR[Math.floor(r(1) * HR.length)], fem = h === 'bob' || h === 'bun', col = CO[Math.floor(r(12) * CO.length)];
  const fit: MannequinO['fit'] = crew ? {...PILOT, tie: PILOT.tie} : desk ? {kind: 'shirt', top: ['#8794A6', '#A39F96', '#6F7F94', '#8C8478'][i % 4], pants: '#26282E', rolled: r(14) > 0.5} : r(13) > 0.45 ? {kind: 'suit', top: col, trim: col, shirt: ['#A6ABB2', '#8A7F74', '#5F6A78'][i % 3], pants: '#2A2E38', open: true} : {kind: 'shirt', top: col, pants: ['#2A3448', '#2B2A2C', '#4A4336'][i % 3]};
  return mannequin(S, {H: fem ? 1.62 + r(2) * 0.1 : 1.72 + r(2) * 0.12, seed: 60 + i * 1.7, build: (fem ? 0.9 : 0.96) + r(3) * 0.12, belly: r(15) * 0.5, hair: h, hairCol: HC[Math.floor(r(4) * 6)], acc: desk ? 'earpiece' : r(5) > 0.65 ? 'glasses' : undefined, face: {skin: SK[Math.floor(r(6) * 6)], age: 0.1 + r(7) * 0.7, fem: fem ? 1 : 0, wide: 0.95 + r(8) * 0.12, jaw: 0.95 + r(9) * 0.14, nose: 0.92 + r(10) * 0.2, stubble: fem ? 0 : r(11) * 0.4}, fit, ...q, f});
};
