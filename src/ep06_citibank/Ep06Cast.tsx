/** TẬP #6 · DÀN NHÂN VẬT: nhân viên tác nghiệp ngân hàng, mỗi người một bộ số gương mặt, tóc, dáng, trang phục riêng (không ai trùng mặt ai).
 *  Tất cả là hình minh hoạ cho vai trò trong quy trình, KHÔNG phải chân dung người thật của vụ việc. Không logo, không thẻ tên thật. */
import type {Scn} from '../core/CoreRay';
import type {V3} from '../core/CoreEng';
import {seen} from '../core/CineKit';
import {mannequin, type MannequinO, type MannequinOut} from '../core/MannequinBody';

type Look = Partial<MannequinO> & {fit: MannequinO['fit']};
export const CAST6 = {
  /** người lập lệnh (Maker): nữ, ngoài tam tuần, tóc ngang vai, áo len khoác xanh than */
  maker: {H: 1.66, seed: 41, build: 0.93, hair: 'bob', hairCol: '#3E2B20', face: {skin: '#A8775A', age: 0.32, fem: 1, wide: 1.0, jaw: 0.94, cheek: 0.35, nose: 0.94, lip: 0.5, lipF: 1.15, eyeCol: '#36281F'}, fit: {kind: 'suit', top: '#2C3550', trim: '#323C58', shirt: '#B3B6BC', pants: '#23262E', open: true}},
  /** người kiểm (Checker): nam, tứ tuần, rẽ ngôi, kính, sơ mi cà vạt */
  checker: {H: 1.76, seed: 47, build: 1.0, belly: 0.2, hair: 'sidepart', hairCol: '#2B211B', acc: 'glasses', face: {skin: '#C19478', age: 0.48, wide: 0.98, jaw: 1.02, cheek: 0.0, nose: 1.08, bridge: 0.5, brow: 1.05, eyeCol: '#4B5861', grey: 0.2}, fit: {kind: 'shirt', top: '#9AA8BA', shirt: '#9AA8BA', tie: '#3B2A2E', pants: '#2A2B30'}},
  /** người duyệt cuối (Approver): nam, ngũ tuần, tóc bạc cắt ngắn, vest xám */
  approver: {H: 1.8, seed: 53, build: 1.05, belly: 0.3, hair: 'crop', hairCol: '#8A857D', face: {skin: '#8A5D42', age: 0.72, wide: 1.04, jaw: 1.06, cheek: 0.15, nose: 1.02, noseW: 1.12, brow: 1.1, eyeCol: '#2A1C14', grey: 0.8, stubble: 0.15}, fit: {kind: 'suit', top: '#4A4E56', trim: '#50545C', shirt: '#C2C4C8', tie: '#1E2A40', pants: '#2C2F35'}},
  /** người rà sao kê sáng hôm sau: nữ, tóc búi, sơ mi xắn tay */
  recon: {H: 1.64, seed: 59, build: 0.9, hair: 'bun', hairCol: '#1C1614', face: {skin: '#C9A08A', age: 0.22, fem: 1, wide: 0.97, jaw: 0.92, cheek: 0.45, nose: 0.88, lip: 0.55, lipF: 1.0, eyeCol: '#2E2119'}, fit: {kind: 'shirt', top: '#B7AFA4', pants: '#2A2A30', rolled: true}},
  /** người gọi điện đòi tiền: nam, tam tuần, tóc gợn, sơ mi xắn tay, không cà vạt */
  caller: {H: 1.79, seed: 67, build: 1.02, hair: 'wavy', hairCol: '#4A3626', face: {skin: '#B08268', age: 0.3, wide: 1.02, jaw: 1.05, cheek: 0.25, nose: 1.0, stubble: 0.55, eyeCol: '#3F4E42'}, fit: {kind: 'shirt', top: '#5E7088', pants: '#25272D', rolled: true}},
} satisfies Record<string, Look>;
export type Who6 = keyof typeof CAST6;
export type Pose6 = Partial<MannequinO> & {p: V3; deg: number; /** cảnh cận: bỏ các nhóm khối nằm ngoài khung quá ngần này mét */ trim?: number};
/** cắt các nhóm khối nằm hẳn ngoài khung (cùng cách làm với dàn nhân vật tập 4): cận tay, cận màn hình không phải dò bóng qua chân, lưng ngoài hình */
const trimOut = (S: Scn, g0: number, pad: number) => {
  const p0 = S.g[g0]?.i0 ?? S.gi.length, G = S.g.splice(g0), D = S.D.splice(p0 * 20), B = S.B.splice(p0 * 4); S.gi.length = p0;
  for (const g of G) {
    let on = false;
    for (let i = g.i0; i < g.i1 && !on; i++) { const b = (i - p0) * 4; on = seen(S, [B[b], B[b + 1], B[b + 2]], B[b + 3], pad); }
    if (!on) continue;
    const i0 = S.gi.length, id = S.g.length;
    for (let i = g.i0; i < g.i1; i++) { const d = (i - p0) * 20, b = (i - p0) * 4; for (let k = 0; k < 20; k++) S.D.push(D[d + k]); for (let k = 0; k < 4; k++) S.B.push(B[b + k]); S.gi.push(id); }
    S.g.push({...g, i0, i1: S.gi.length});
  }
};
export const act6 = (S: Scn, f: number, who: Who6, {trim, ...o}: Pose6): MannequinOut => {
  const g0 = S.g.length, m = mannequin(S, {...(CAST6[who] as Look), ...o, f});
  if (trim !== undefined) trimOut(S, g0, trim);
  return m;
};
