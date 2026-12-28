/**
 * TẬP #1 · THẾ GIỚI NGOÀI TRỜI LIỀN MẠCH: bầu trời theo hướng tia, mặt đất / mặt biển / biển mây trải tới chân trời,
 * sương khí quyển hoà vào đúng màu chân trời của từng phương vị (AGENTS.md mục 3, luật 1).
 */
import {emitMat, fbm, mulc, n3, plainMat, setc, sstep, type Hit, type Mat, type Scn} from '../core/CoreRay';
import {add3, clamp, hx, lerp, mul3, nrm3, rnd, type HCam, type L3D, type V3} from '../core/CoreEng';

export type WorldKind = 'cityDusk' | 'cityNight' | 'highAlt' | 'oceanDusk' | 'suburb' | 'desert' | 'alpine' | 'field';
type Preset = {
  zen: string; mid: string; hor: string; glow: string; cloud: string; cloudSh: string;
  /** hướng tới mặt trời (phương vị, độ cao) */
  sun: [number, number]; sunK: number; cover: number; far: 'city' | 'hills' | 'mesa' | 'alps' | 'none';
  fd: number; amb: V3; key: V3; fill: V3; stars: number;
};
const PRE: Record<WorldKind, Preset> = {
  cityDusk: {zen: '#14264B', mid: '#4A6794', hor: '#D9A07C', glow: '#FFC27A', cloud: '#F0AE8C', cloudSh: '#5B648A', sun: [-38, 5], sunK: 1, cover: 0.5, far: 'city', fd: 190, amb: [0.3, 0.32, 0.42], key: [1.25, 0.86, 0.54], fill: [0.22, 0.36, 0.56], stars: 70},
  cityNight: {zen: '#091226', mid: '#182C52', hor: '#4C6187', glow: '#7C8FB4', cloud: '#3C5178', cloudSh: '#1A2A4A', sun: [-38, 3], sunK: 0.25, cover: 0.35, far: 'city', fd: 190, amb: [0.24, 0.28, 0.38], key: [0.62, 0.72, 0.95], fill: [0.5, 0.36, 0.2], stars: 380},
  highAlt: {zen: '#0A1F4C', mid: '#2C66A8', hor: '#BBD3E6', glow: '#FFE3B0', cloud: '#F6EEE6', cloudSh: '#7E9ABF', sun: [-52, 17], sunK: 0.9, cover: 0.22, far: 'none', fd: 900, amb: [0.4, 0.46, 0.56], key: [1.45, 1.2, 0.92], fill: [0.2, 0.32, 0.5], stars: 0},
  oceanDusk: {zen: '#182C54', mid: '#5E769E', hor: '#E8AC7E', glow: '#FFD08A', cloud: '#F3B28A', cloudSh: '#66698C', sun: [-20, 6], sunK: 1.1, cover: 0.58, far: 'none', fd: 420, amb: [0.32, 0.33, 0.41], key: [1.3, 0.9, 0.58], fill: [0.24, 0.4, 0.62], stars: 40},
  suburb: {zen: '#172C57', mid: '#4E719F', hor: '#D6AE92', glow: '#FFCB8E', cloud: '#EBB797', cloudSh: '#626F94', sun: [-55, 9], sunK: 0.9, cover: 0.45, far: 'hills', fd: 520, amb: [0.36, 0.38, 0.47], key: [1.2, 0.9, 0.62], fill: [0.2, 0.32, 0.5], stars: 40},
  desert: {zen: '#1C3F78', mid: '#6A93BF', hor: '#EBC59C', glow: '#FFDBA0', cloud: '#F7DDC2', cloudSh: '#9AA2B8', sun: [-60, 14], sunK: 0.9, cover: 0.3, far: 'mesa', fd: 130, amb: [0.4, 0.4, 0.45], key: [1.4, 1.08, 0.74], fill: [0.2, 0.3, 0.44], stars: 0},
  alpine: {zen: '#1B3D77', mid: '#6C97C4', hor: '#D3DDE8', glow: '#FFE8C4', cloud: '#F4F0EE', cloudSh: '#93A8C6', sun: [-50, 18], sunK: 0.7, cover: 0.42, far: 'alps', fd: 90, amb: [0.42, 0.46, 0.54], key: [1.3, 1.1, 0.88], fill: [0.2, 0.32, 0.5], stars: 0},
  field: {zen: '#1A3767', mid: '#5E86B4', hor: '#E0BE9E', glow: '#FFD69C', cloud: '#F2CFB2', cloudSh: '#7C8AA8', sun: [-48, 11], sunK: 0.9, cover: 0.45, far: 'hills', fd: 130, amb: [0.37, 0.39, 0.46], key: [1.3, 0.98, 0.68], fill: [0.2, 0.32, 0.5], stars: 0},
};
export type World = Preset & {
  kind: WorldKind; t: number; eye: V3; S: V3; yaw0: number;
  c: Record<'zen' | 'mid' | 'hor' | 'glow' | 'cloud' | 'cloudSh', V3>;
  L: L3D[];
};
export type WorldO = Partial<Pick<Preset, 'fd' | 'cover' | 'far' | 'sunK' | 'amb' | 'stars' | 'key'>> & {
  /** xoay cả bầu trời (độ): đặt mặt trời / trung tâm thành phố theo hướng máy nhìn */
  yaw?: number;
  /** khoảng cách đèn chính (nhỏ = lọc bóng nhanh cho cảnh nhỏ) */
  sunD?: number;
  /** đèn chính lệch khỏi mặt trời vẽ trên trời (độ), để mặt vật phía máy quay vẫn có sáng */
  keyAz?: number; keyEl?: number;
  extra?: L3D[];
};
const A2 = Math.PI / 180;
const dirOf = (az: number, el: number): V3 => [Math.sin(az * A2) * Math.cos(el * A2), Math.sin(el * A2), Math.cos(az * A2) * Math.cos(el * A2)];
export const world = (kind: WorldKind, c: HCam, f: number, o: WorldO = {}): World => {
  const {yaw = 0, sunD = 60, keyAz, keyEl, extra = [], ...ov} = o;
  const p: Preset = {...PRE[kind], ...ov};
  const S = dirOf(p.sun[0] + yaw, p.sun[1]);
  const K = dirOf(keyAz ?? p.sun[0] + yaw, keyEl ?? Math.max(26, p.sun[1] + 16));
  const B = dirOf((keyAz ?? p.sun[0] + yaw) + 150, 30);
  const col = (k: 'zen' | 'mid' | 'hor' | 'glow' | 'cloud' | 'cloudSh') => hx(p[k]) as V3;
  return {
    ...p, kind, t: f / 30, eye: [c.X, c.Y, c.Z], S, yaw0: yaw,
    c: {zen: col('zen'), mid: col('mid'), hor: col('hor'), glow: col('glow'), cloud: col('cloud'), cloudSh: col('cloudSh')},
    L: [{p: mul3(K, sunD), c: p.key, r: sunD * 12}, {p: mul3(B, sunD), c: p.fill, r: sunD * 12}, ...extra],
  };
};

/* ═════════════ BẦU TRỜI ═════════════ */
const mx = (o: number[], c: ArrayLike<number>, k: number) => {
  o[0] += (c[0] - o[0]) * k; o[1] += (c[1] - o[1]) * k; o[2] += (c[2] - o[2]) * k;
};
const near = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
/** màu trời theo hướng tia (đã chuẩn hoá); lite: bỏ mây (phản chiếu, sương) */
export const skyCol = (w: World, dx: number, dy: number, dz: number, out: number[], lite = false): number[] => {
  const e = Math.max(0, dy), hl = Math.sqrt(dx * dx + dz * dz) || 1e-6;
  const C = w.c;
  out[0] = C.hor[0]; out[1] = C.hor[1]; out[2] = C.hor[2];
  mx(out, C.mid, sstep(0, 0.3, e) * 0.98);
  mx(out, C.zen, sstep(0.16, 0.85, e));
  const sh = Math.sqrt(w.S[0] * w.S[0] + w.S[2] * w.S[2]) || 1e-6;
  const ca = (dx * w.S[0] + dz * w.S[2]) / (hl * sh);
  // phía đối diện mặt trời chân trời ngả lạnh
  mx(out, C.mid, 0.5 * sstep(0.35, -0.9, ca) * (1 - sstep(0, 0.35, e)));
  const s = Math.max(0, dx * w.S[0] + Math.max(dy, 0) * w.S[1] + dz * w.S[2]);
  mx(out, C.glow, clamp(w.sunK * (0.34 * Math.pow(s, 9) + 0.5 * Math.pow(s, 90))));
  if (!lite && dy > 0.004 && w.cover > 0.01) {
    const q = 1 / (dy + 0.05), X = (dx * q) * 1.15 + w.t * 0.012, Z = dz * q * 1.15;
    const a = fbm(X * 0.55 + 3.1, w.yaw0 * 0.1 + 1.7, Z * 1.25), b = n3(X * 2.9, 9.3, Z * 5.2);
    const d = sstep(0.62 - w.cover * 0.3, 0.86 - w.cover * 0.22, a + (b - 0.5) * 0.16) * sstep(0.012, 0.09, dy) * (1 - 0.55 * sstep(0.5, 0.95, dy));
    if (d > 0.004) {
      const a2 = fbm(X * 0.55 + 3.1 + w.S[0] * 0.16, w.yaw0 * 0.1 + 1.7, Z * 1.25 + w.S[2] * 0.2);
      const li = clamp(0.45 + (a - a2) * 5 + 0.35 * s);
      const cc = [lerp(C.cloudSh[0], C.cloud[0], li), lerp(C.cloudSh[1], C.cloud[1], li), lerp(C.cloudSh[2], C.cloud[2], li)];
      mx(cc, C.hor, 0.55 * (1 - sstep(0.02, 0.22, dy)));
      mx(out, cc, d * 0.86);
    }
  }
  if (!lite) mx(out, [255, 246, 224], clamp(w.sunK * 1.1) * sstep(0.99984, 0.99993, s));
  return out;
};
/** núi, đồi, đường chân trời thành phố ở vô cực: vẽ theo phương vị, nhiều lớp mờ dần */
const TMP = [0, 0, 0], HZ = [0, 0, 0];
const ridge = (az: number, seed: number, fr: number) => 0.55 * n3(az * fr, seed, 1.7) + 0.28 * n3(az * fr * 2.3, seed, 5.1) + 0.17 * n3(az * fr * 5.9, seed, 8.3);
const farScape = (w: World, h: Hit, o: number[]) => {
  if (w.far === 'none') return;
  const hl = Math.sqrt(h.dx * h.dx + h.dz * h.dz) || 1e-6;
  const el = Math.atan2(h.dy, hl) / A2, az = Math.atan2(h.dx, h.dz) / A2;
  if (el > 17 || el < -3) return;
  skyCol(w, h.dx / hl, 0, h.dz / hl, HZ, true);
  const px = (h.fp / (Math.hypot(h.x - w.eye[0], h.y - w.eye[1], h.z - w.eye[2]) || 1)) / A2;
  const lay = (top: number, col: V3, k: number) => {
    if (el > top) { if (el < top + 0.14) h.dt = 1; return false; }
    o[0] = col[0]; o[1] = col[1]; o[2] = col[2];
    mx(o, HZ, clamp(k + 0.3 * sstep(1.4, -0.4, el)));
    return true;
  };
  if (w.far === 'alps') {
    for (let i = 0; i < 3; i++) {
      const r = ridge(az, 11 + i * 7, 0.055 + i * 0.03), top = [13.5, 10, 6.5][i] * Math.pow(r, 1.15) + [2.6, 1.2, 0.2][i];
      if (lay(top, [84, 104, 138], 0.62 - i * 0.2)) {
        const sn = sstep(-1.4, 0.8, el - (3.4 - i * 0.7) + 2.4 * (n3(az * 1.7, el * 1.3, i) - 0.5));
        // sườn sáng, sườn khuất chuyển mềm theo gân núi đổ xuống
        const li = sstep(0.2, 0.8, 0.5 + (n3(az * 0.8 + el * 0.4, el * 0.35, 3 + i) - 0.5) * 1.5 + (n3(az * 2.6 - el * 0.9, el * 0.8, 9 + i) - 0.5) * 0.8);
        mx(o, [lerp(166, 238, li), lerp(184, 238, li), lerp(214, 242, li)], sn * (0.74 - 0.1 * i));
        return void 0;
      }
    }
    return;
  }
  if (w.far === 'mesa') {
    for (let i = 0; i < 3; i++) {
      const r = ridge(az, 3 + i * 5, 0.05 + i * 0.02), st = sstep(0.5 + i * 0.03, 0.55 + i * 0.03, r);
      const top = [4.4, 3.0, 1.5][i] * (0.22 + 0.78 * st) * (0.75 + 0.5 * r);
      if (lay(top, st > 0.5 && el > top * 0.45 ? [152, 92, 74] : [164, 112, 84], 0.7 - i * 0.18)) {
        mx(o, [96, 66, 70], 0.22 * n3(az * 6, el * 0.6, i) * (1 - i * 0.15));
      }
    }
    return;
  }
  // dãy đồi thấp sau cùng
  for (let i = 0; i < 2; i++) lay([2.9, 1.7][i] * ridge(az, 21 + i * 5, 0.05 + i * 0.03) + 0.35, [70, 84, 118], 0.62 - i * 0.18);
  if (w.far !== 'city') return;
  const night = w.kind === 'cityNight';
  // cầu Coronado cong dài ở phía vịnh
  const ba = az - w.yaw0 - 34;
  if (Math.abs(ba) < 13) {
    const y = 1.25 - 0.0065 * ba * ba;
    if (Math.abs(el - y) < 0.075 || (el < y && el > -0.6 && Math.abs(((ba + 40) % 1.6) - 0.8) < 0.055)) { lay(99, [52, 66, 100], 0.4); h.dt = 1; }
  }
  // ba lớp cao ốc: xa mờ → gần đậm, cụm trung tâm cao vọt
  for (let i = 0; i < 3; i++) {
    const cw = [0.95, 1.35, 1.9][i], a = az + i * 3.3, id = Math.floor(a / cw), u = a / cw - id;
    const R = (k: number) => rnd(id * 7.31 + i * 53.7 + k * 19.1);
    const dn = Math.exp(-Math.pow(near(id * cw - i * 3.3, w.yaw0 - 7) / 15, 2)) + 0.45 * Math.exp(-Math.pow(near(id * cw - i * 3.3, w.yaw0 - 62) / 9, 2));
    if (R(1) > 0.5 + dn * 0.7) continue;
    let top = 0.5 + R(2) * 0.9 + dn * (1.6 + 5.8 * R(3) * R(3) + 1.3 * R(4)) * [1, 0.86, 0.62][i];
    const m = 0.06 + 0.13 * R(5);
    if (u < m || u > 1 - m) { if (el < top) h.dt = 1; continue; }
    const v = (u - m) / (1 - 2 * m), cr = R(6);
    if (cr > 0.72) top -= Math.abs(v - 0.5) * 1.1;
    else if (cr > 0.45) top -= v < 0.32 ? 0.7 : 0;
    else if (cr > 0.32 && Math.abs(v - 0.5) < 0.035) top += 0.95;
    const base: V3 = night ? [22, 34, 62] : [62 + R(7) * 18, 74 + R(7) * 14, 108];
    if (!lay(top, base, [0.6, 0.4, 0.2][i] * (night ? 0.75 : 1))) continue;
    if (!night && v > 0.62) mx(o, w.c.glow, 0.17 * (1 - 0.2 * i));
    const fl = el / 0.2, wn = v * (4 + Math.floor(R(8) * 4)), fu = fl - Math.floor(fl), wu = wn - Math.floor(wn);
    if (px < 0.09 && fu > 0.32 && fu < 0.72 && wu > 0.24 && wu < 0.76 && rnd(Math.floor(fl) * 3.7 + Math.floor(wn) * 11.3 + id * 5.9 + i) > (night ? 0.52 : 0.68)) {
      mx(o, [255, 206, 138], (night ? 0.85 : 0.62) * (1 - 0.18 * (2 - i)));
      h.dt = 1;
    }
  }
};
/** phông trời: tấm lớn vuông góc máy quay, màu chỉ phụ thuộc hướng tia nên phản chiếu cũng đúng */
export const skyDome = (S: Scn, c: HCam, w: World) => {
  const a = (c.yaw ?? 0) * A2, p = (c.pitch ?? 0) * A2, D = 30000;
  const R: V3 = [Math.cos(a), 0, -Math.sin(a)];
  const U: V3 = [Math.sin(a) * Math.sin(p), Math.cos(p), Math.cos(a) * Math.sin(p)];
  const W: V3 = [Math.sin(a) * Math.cos(p), -Math.sin(p), Math.cos(a) * Math.cos(p)];
  const k = D * 3.2;
  S.quad(add3(add3(add3(w.eye, W, D), R, -k), U, -k), mul3(R, 2 * k), mul3(U, 2 * k), mul3(W, -1), (h) => {
    skyCol(w, h.dx, h.dy, h.dz, TMP);
    farScape(w, h, TMP);
    h.r = TMP[0]; h.g = TMP[1]; h.b = TMP[2];
    h.em = 1; h.nf = 1;
  }, {id: 'sky', ao: false, two: true});
};
/** sương xa: mặt đất tan vào đúng màu chân trời của phương vị đó, không còn đường ráp */
export const haze = (h: Hit, w: World, k0 = 1) => {
  const X = h.x - w.eye[0], Z = h.z - w.eye[2], d = Math.sqrt(X * X + Z * Z) || 1e-6;
  const k = 1 - Math.exp(-Math.pow((d * k0) / (w.fd * 2.2), 1.35));
  if (k < 0.004) return;
  skyCol(w, X / d, 0, Z / d, HZ, true);
  const e0 = h.em, q = Math.max(k, e0);
  h.r += (HZ[0] - h.r) * k; h.g += (HZ[1] - h.g) * k; h.b += (HZ[2] - h.b) * k;
  h.em = q; h.nf = k; h.gl *= 1 - k;
};
/** bọc vật liệu bất kỳ bằng sương xa */
export const hazed = (m: Mat, w: World, k0 = 1): Mat => (h) => { m(h); haze(h, w, k0); };

/* ═════════════ MẶT ĐẤT ═════════════ */
const BIG = 14000;
/** mặt phẳng vô cực ở cao độ y; hole: chỗ khoét hào */
export const plain = (S: Scn, w: World, y: number, mat: Mat, hole?: (x: number, z: number) => boolean) =>
  S.quad([w.eye[0] - BIG, y, w.eye[2] - BIG], [2 * BIG, 0, 0], [0, 0, 2 * BIG], [0, 1, 0], (h) => { mat(h); haze(h, w); },
    hole ? {hole: (u: number, v: number) => hole(w.eye[0] - BIG + u * 2 * BIG, w.eye[2] - BIG + v * 2 * BIG)} : {});
/** nhiễu nhiều tầng tự tắt khi nhỏ hơn một điểm ảnh */
const nzf = (h: Hit, fr: number) => {
  const g = h.fp / Math.max(0.05, Math.abs(h.dy)), k = clamp(1.4 - g * fr * 1.6);
  return k <= 0 ? 0 : (n3(h.x * fr, 3.7, h.z * fr) - 0.5) * k;
};
export const sandG = (sc = 1): Mat => (h) => {
  setc(h, hx('#C39360'));
  const big = n3(h.x * 0.05 * sc, 1, h.z * 0.09 * sc), rp = Math.sin((h.x * 0.8 + h.z * 2.2 + 3 * n3(h.x * 0.5 * sc, 2, h.z * 0.5 * sc)) * 5 * sc) * clamp(1.2 - (h.fp / Math.max(0.05, Math.abs(h.dy))) * 16 * sc);
  mulc(h, 0.84 + 0.3 * big + 0.045 * rp + 0.2 * nzf(h, 9 * sc) + 0.16 * nzf(h, 1.4 * sc));
  const s = n3(h.x * 2.3 * sc, 8, h.z * 2.3 * sc);
  if (s > 0.83) mulc(h, 0.82);
  // sỏi vụn: từng viên sắc cạnh, một mép sáng một mép tối
  const g = h.fp / Math.max(0.05, Math.abs(h.dy)), k = clamp(1.5 - g * 26 * sc);
  if (k > 0) {
    const a = n3(h.x * 17 * sc, 6, h.z * 17 * sc), b = n3(h.x * 17 * sc + 0.3, 6, h.z * 17 * sc - 0.2);
    if (a > 0.7) mulc(h, 1 + k * (0.16 + 3.2 * (a - b)));
    else if (b > 0.7) mulc(h, 1 - 0.42 * k);
  }
  h.gk = 0.17;
};
/** cỏ thật: búi lá sẫm chân sáng ngọn, chỗ úa, chỗ trơ đất */
export const blades = (h: Hit, sc = 1) => {
  const p = n3(h.x * 1.7 * sc, 12, h.z * 1.7 * sc);
  if (p > 0.64) { const k = Math.min(0.5, (p - 0.64) * 3); h.r += (138 - h.r) * k; h.g += (124 - h.g) * k; h.b += (84 - h.b) * k; }
  mulc(h, 1 + 0.5 * nzf(h, 9 * sc) + 0.6 * nzf(h, 30 * sc));
  h.gk = 0.34;
};
export const grassG = (sc = 1, col = '#5C7A4E'): Mat => (h) => {
  setc(h, hx(col));
  const big = n3(h.x * 0.06 * sc, 1, h.z * 0.06 * sc), m = n3(h.x * 0.5 * sc, 4, h.z * 0.5 * sc);
  mulc(h, 0.74 + 0.36 * big + 0.16 * m + 0.42 * nzf(h, 14 * sc) + 0.24 * nzf(h, 4 * sc));
  if (big > 0.58) { h.r *= 1 + 0.4 * (big - 0.58) * 2; }
  blades(h, sc);
};
export const snowG = (sc = 1): Mat => (h) => {
  setc(h, hx('#C9D6E6'));
  mulc(h, 0.84 + 0.22 * n3(h.x * 0.14 * sc, 1, h.z * 0.2 * sc) + 0.1 * nzf(h, 1.1 * sc) + 0.07 * nzf(h, 12 * sc));
  h.gk = 0.055;
};

/* ═════════════ MẶT BIỂN ═════════════ */
const WV = Array.from({length: 7}, (_, i) => {
  const a = -0.5 + (rnd(i * 3.3) - 0.5) * 2.1, l = 7.5 * Math.pow(0.6, i);
  return {x: Math.sin(a), z: Math.cos(a), k: (2 * Math.PI) / l, a: 0.052 * Math.pow(0.93, i), s: Math.sqrt((9.8 * 2 * Math.PI) / l) * 0.55, p: rnd(i * 7.7) * 6.3};
});
/** đại dương: gợn sóng, phản chiếu trời chiều theo Fresnel, vệt nắng lấp lánh, bọt quanh chân trụ */
export const seaG = (w: World, o: {sc?: number; hz?: number; foam?: [number, number, number][]; wake?: {x: number; z: number; dx: number; dz: number; w: number; len: number; /** khoảng từ gốc vệt tới mũi tàu */ lead?: number}; amp?: number} = {}): Mat => {
  const sc = o.sc ?? 1, am = o.amp ?? 1;
  const deep: V3 = w.kind === 'oceanDusk' ? [16, 48, 78] : [18, 58, 92];
  return (h) => {
    const g = (h.fp / Math.max(0.012, Math.abs(h.dy))) * sc, X = h.x * sc, Z = h.z * sc;
    let nx = 0, nz = 0, lost = 0, ht = 0;
    const wx = X + 1.1 * n3(X * 0.18, 1, Z * 0.18), wz = Z + 1.1 * n3(X * 0.18, 7, Z * 0.18);
    for (const v of WV) {
      const l = 6.283 / v.k, k = clamp(1.6 - (g * 3.4) / l), th = (wx * v.x + wz * v.z) * v.k - w.t * v.s + v.p;
      if (k < 1) lost += v.a * (1 - k);
      if (k <= 0) continue;
      const c = Math.cos(th) * v.a * k * am;
      nx -= v.x * c; nz -= v.z * c; ht += Math.sin(th) * k * v.a;
    }
    const rp = clamp(1.4 - g * 7);
    if (rp > 0) { nx += (n3(X * 5 + w.t, w.t * 0.9, Z * 5) - 0.5) * 0.14 * rp; nz += (n3(X * 5, w.t * 0.9 + 9, Z * 5 - w.t) - 0.5) * 0.14 * rp; }
    // gợn lăn tăn tần số cao do gió, dày thưa theo từng luồng
    const gust = 0.45 + 1.1 * n3(X * 0.11 + w.t * 0.05, 3, Z * 0.3);
    for (const [fr, am2] of [[13, 0.2], [31, 0.17]] as const) {
      const k = clamp(1.6 - g * fr * 0.55) * am2 * gust;
      if (k <= 0) continue;
      nx += (n3(X * fr + w.t * 1.6, w.t * 0.8, Z * fr * 1.5) - 0.5) * k; nz += (n3(X * fr, w.t * 0.8 + 5, Z * fr * 1.5 - w.t * 1.8) - 0.5) * k * 1.5;
    }
    // sóng nhỏ hơn điểm ảnh: rải hạt ổn định theo vị trí để giữ vệt lấp lánh ở xa
    const gr = Math.max(0.12, g * 1.4), j = (n3(X / gr + w.t * 1.7, 2, Z / (gr * 1.3)) - 0.5) * lost * 1.5;
    nx += j; nz += (n3(X / gr, 5, Z / (gr * 1.3) + w.t * 1.3) - 0.5) * lost * 1.5;
    const l = 1 / Math.sqrt(1 + nx * nx + nz * nz);
    const Nx = nx * l, Ny = l, Nz = nz * l, nd = Math.max(0.02, -(h.dx * Nx + h.dy * Ny + h.dz * Nz));
    let Rx = h.dx + 2 * nd * Nx, Ry = Math.abs(h.dy + 2 * nd * Ny) + 0.02 + lost * 0.35, Rz = h.dz + 2 * nd * Nz;
    const rl = 1 / Math.sqrt(Rx * Rx + Ry * Ry + Rz * Rz); Rx *= rl; Ry *= rl; Rz *= rl;
    const F = 0.03 + 0.8 * Math.pow(1 - clamp(nd + lost * 0.6), 4);
    skyCol(w, Rx, Ry, Rz, TMP, true);
    const up = 0.75 + 5.5 * ht;
    h.r = deep[0] * up; h.g = deep[1] * up; h.b = deep[2] * up;
    h.r += (TMP[0] - h.r) * F; h.g += (TMP[1] - h.g) * F; h.b += (TMP[2] - h.b) * F;
    const s = Math.max(0, Rx * w.S[0] + Ry * w.S[1] + Rz * w.S[2]);
    const sp = clamp(w.sunK * (0.9 * Math.pow(s, 260) + 0.32 * Math.pow(s, 34)));
    h.r += (255 - h.r) * sp; h.g += (214 - h.g) * sp; h.b += (150 - h.b) * sp;
    let fo = 0;
    if (o.foam) for (const [fx, fz, r] of o.foam) {
      const d = Math.hypot(h.x - fx, h.z - fz) - r;
      if (d < r * 6) fo = Math.max(fo, sstep(r * 2.6, r * 0.2, d + r * 3.4 * (n3(h.x * 5 / r * 0.12, w.t * 1.2, h.z * 5 / r * 0.12) - 0.35)) * (0.8 + 0.5 * n3(h.x * 0.9 / r, w.t * 2, h.z * 0.9 / r)));
    }
    if (o.wake) {
      const W = o.wake, X1 = h.x - W.x, Z1 = h.z - W.z, al = -(X1 * W.dx + Z1 * W.dz), ac = Math.abs(X1 * W.dz - Z1 * W.dx);
      const ld = W.lead ?? W.w * 6;
      if (al > -ld) {
        const sp1 = W.w * 0.7 + Math.max(0, al) * 0.1, fade = 1 - clamp(al / W.len);
        const nn = n3(h.x * 2.6 / W.w, w.t * 1.5, h.z * 2.6 / W.w);
        if (al > 0) fo = Math.max(fo, fade * sstep(sp1 * 1.15, sp1 * 0.35, ac + (nn - 0.5) * W.w) * (0.35 + 0.65 * nn));
        const vb = (al + ld) * 0.3;
        fo = Math.max(fo, fade * 0.85 * sstep(W.w * 0.5, 0, Math.abs(ac - vb)) * nn * clamp((al + ld) * 3));
      }
    }
    if (fo > 0.01) { h.r += (226 - h.r) * fo * 0.85; h.g += (228 - h.g) * fo * 0.85; h.b += (232 - h.b) * fo * 0.85; }
    h.nx = Nx * 0.5; h.nz = Nz * 0.5; h.ny = Math.sqrt(Math.max(0.1, 1 - h.nx * h.nx - h.nz * h.nz));
    h.rf = Math.min(0.55, 0.12 + F * 0.8) * (1 - fo) * clamp(1.4 - g * 0.6);
    h.em = 0.999;
    haze(h, w, o.hz ?? 9);
    h.gk = 70; h.ge = 2.4;
  };
};

/* ═════════════ BIỂN MÂY DƯỚI BỤNG MÁY BAY ═════════════ */
/** khối mây nổi thật: tia đi tiếp vào trường độ cao, sáng theo hướng nắng, mờ dần về chân trời */
export const cloudSea = (S: Scn, w: World, y: number, o: {dep?: number; sc?: number; seed?: number; cover?: number; drift?: number} = {}) => {
  const dep = o.dep ?? 5, sc = o.sc ?? 0.075, sd = o.seed ?? 0, cov = o.cover ?? 0.62, dr = (o.drift ?? 0) * w.t;
  const H = (x: number, z: number, g: number) => {
    const X = x * sc + sd, Z = (z + dr) * sc, W = 0.7 * n3(X * 0.7, 3, Z * 0.7);
    let v = 0.62 * n3(X + W, 1 + sd, Z + W), a = 0.3, f = 2.1;
    for (let i = 0; i < 4; i++) {
      if (g * sc * f > 0.9) { v += a * 0.42; } else { const n = 1 - Math.abs(2 * n3(X * f + i * 5, 2, Z * f) - 1); v += a * (1 - n * n) * 0.5 + a * 0.18; }
      a *= 0.52; f *= 2.15;
    }
    return sstep(0.36 - cov * 0.2, 0.86, v);
  };
  plain(S, w, y, (h) => {
    const dy = Math.min(-0.004, h.dy), t0 = Math.hypot(h.x - w.eye[0], h.y - w.eye[1], h.z - w.eye[2]);
    const g = h.fp / Math.max(0.03, -dy), n = g > 2.2 ? 1 : 22, ds = Math.min(dep / -dy, dep * 7) / n;
    let x = h.x, z = h.z, yy = 0, d = 0, hh = H(x, z, g), k = 0;
    for (; k < n && hh * dep - dep < yy; k++) { d = ds * (k + 1); x = h.x + h.dx * d; z = h.z + h.dz * d; yy = dy * d; hh = H(x, z, g); }
    if (k > 0 && k < n) {
      let a = d - ds, b = d;
      for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (H(h.x + h.dx * m, h.z + h.dz * m, g) * dep - dep < dy * m) a = m; else b = m; }
      d = b; x = h.x + h.dx * d; z = h.z + h.dz * d; hh = H(x, z, g);
    }
    const e = Math.max(0.6, g * 0.8), hs = H(x + w.S[0] * e * 2.2, z + w.S[2] * e * 2.2, g), h2 = H(x + w.S[0] * e * 7, z + w.S[2] * e * 7, g);
    const li = clamp(0.56 + ((hh - hs) * dep) / (e * 2.6) - 0.55 * Math.max(0, h2 - hh) + 0.25 * (hh - 0.5));
    const C = w.c;
    TMP[0] = lerp(C.cloudSh[0], C.cloud[0], li); TMP[1] = lerp(C.cloudSh[1], C.cloud[1], li); TMP[2] = lerp(C.cloudSh[2], C.cloud[2], li);
    // khe giữa các khối nhìn xuống lớp thấp xanh thẫm
    mx(TMP, [44, 84, 134], 0.72 * sstep(0.24, 0.02, hh));
    mx(TMP, C.glow, 0.2 * w.sunK * sstep(0.72, 1, li));
    h.r = TMP[0]; h.g = TMP[1]; h.b = TMP[2];
    h.em = 1;
    if (t0 + d > 0) h.gl = 0;
  });
};
/** dải mây mỏng trôi ở tầng khác, nhìn xuyên được (tạo lớp thị sai) */
export const cloudVeil = (S: Scn, w: World, y: number, o: {sc?: number; seed?: number; k?: number; drift?: number} = {}) => {
  const sc = o.sc ?? 0.05, sd = o.seed ?? 5, dr = (o.drift ?? 0) * w.t;
  plain(S, w, y, (h) => {
    const X = h.x * sc + sd, Z = (h.z + dr) * sc, a = fbm(X, sd, Z * 0.6), d = sstep(0.55, 0.8, a) * (o.k ?? 0.7);
    const li = clamp(0.55 + (a - fbm(X + w.S[0] * 0.3, sd, (Z + w.S[2] * 0.3) * 0.6)) * 3);
    h.r = lerp(w.c.cloudSh[0], w.c.cloud[0], li); h.g = lerp(w.c.cloudSh[1], w.c.cloud[1], li); h.b = lerp(w.c.cloudSh[2], w.c.cloud[2], li);
    h.em = 1; h.tr = 1 - d;
  });
};
/** vệt khói ngưng tụ: ống mây nhìn xuyên, đặc ở lõi, loang và rã dần về sau */
export const contrail = (S: Scn, a: V3, d: V3, len: number, r0: number, r1: number, seed = 0) => {
  const D = nrm3(d), n = 9;
  S.grp((h) => {
    const s = (h.x - a[0]) * D[0] + (h.y - a[1]) * D[1] + (h.z - a[2]) * D[2], k = clamp(s / len);
    const nd = Math.abs(h.nx * h.dx + h.ny * h.dy + h.nz * h.dz), q = fbm(s * 1.1 + seed, h.y * 2.2, h.x * 2.2 + h.z);
    setc(h, [255, 255, 255]);
    mulc(h, 0.94 + 0.08 * h.ny);
    h.em = 1;
    h.tr = 1 - clamp(Math.pow(nd, 1.7) * (1 - 0.7 * k) * (0.72 + 0.8 * q) * sstep(0, 0.03, k) * (1 - sstep(0.75, 1, k)));
  }, {cast: false, ao: 0});
  const p: V3[] = [], r: number[] = [];
  for (let i = 0; i <= n; i++) { const k = Math.pow(i / n, 1.4); p.push(add3(a, D, len * k)); r.push(lerp(r0, r1, k)); }
  S.chain(p, r);
};

/* ═════════════ CÂY, ĐÈN, NHÀ (đơn vị mét thật × s) ═════════════ */
const leaf = (col: string, w: World, s = 1): Mat => {
  const c = hx(col), a = 0.95 / s, b = 2.6 / s;
  return (h) => {
    setc(h, c);
    const gx = h.nx, gy = h.ny, gz = h.nz, g = clamp(1.5 - h.fp * b * 1.2), q = n3(h.x * a, h.y * a, h.z * a);
    if (g > 0) {
      const e = 0.28 / b, n0 = n3(h.x * b, h.y * b, h.z * b);
      h.nx -= g * 0.9 * (n3((h.x + e) * b, h.y * b, h.z * b) - n0) * 2.4; h.ny -= g * 0.9 * (n3(h.x * b, (h.y + e) * b, h.z * b) - n0) * 2.4; h.nz -= g * 0.9 * (n3(h.x * b, h.y * b, (h.z + e) * b) - n0) * 2.4;
      const l = 1 / Math.hypot(h.nx, h.ny, h.nz); h.nx *= l; h.ny *= l; h.nz *= l;
      mulc(h, 1 + g * 0.9 * (n0 - 0.5));
    }
    mulc(h, 0.52 + 0.3 * h.ny + 0.62 * q);
    // chùm lá: mép tán răng cưa lọt trời, kẽ sâu tối, ngọn lá bắt sáng
    const fr = 6.5 / s, k = clamp(1.7 - h.fp * fr);
    if (k > 0) {
      const v = n3(h.x * fr, h.y * fr, h.z * fr), e = -(gx * h.dx + gy * h.dy + gz * h.dz);
      if (e < 0.62 * (v - 0.18) * k) h.tr = 1;
      mulc(h, 1 + k * (v < 0.36 ? (v - 0.36) * 2.1 : (v - 0.36) * 0.75));
      if (v > 0.66) { h.r *= 1.1; h.g *= 1.06; }
    }
    h.gk = 0.3;
    haze(h, w);
  };
};
const LEAF = ['#4B6B45', '#5A7746', '#3F6148', '#6E7E48'];
export const tree = (S: Scn, w: World, p: V3, s: number, seed: number, near0 = true) => {
  const R = (k: number) => rnd(seed * 3.77 + k * 13.1);
  const H = (4.4 + R(1) * 2.6) * s;
  if (near0) {
    S.grp(hazed(plainMat('#5B4738', 0, 10, {n: 0.3, fr: 6}), w));
    S.cap(p, add3(p, [0, H * 0.55, 0]), 0.2 * s, 0.12 * s);
  }
  S.grp(leaf(LEAF[Math.floor(R(2) * 4)], w, s));
  const n = near0 ? 11 : 3;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + R(3) * 6, q = i ? (0.9 + 0.6 * R(20 + i)) * s : 0;
    S.ell(add3(p, [Math.cos(a) * q, H * (0.64 + 0.3 * (R(4 + i) - 0.3)) + (i ? 0 : 0.7 * s), Math.sin(a) * q]), [(0.8 + 0.6 * R(9 + i)) * s, (0.6 + 0.5 * R(12 + i)) * s, (0.8 + 0.6 * R(15 + i)) * s], undefined, {k: 0.05 * s});
  }
};
export const palm = (S: Scn, w: World, p: V3, s: number, seed: number) => {
  const H = (8 + rnd(seed * 5.1) * 4) * s, b = (rnd(seed * 2.3) - 0.5) * 0.9 * s, top: V3 = [p[0] + b, p[1] + H, p[2] + b * 0.4];
  S.grp(hazed(plainMat('#7A624A', 0, 10, {n: 0.4, fr: 5}), w));
  S.chain([p, [p[0] + b * 0.3, p[1] + H * 0.5, p[2]], top], [0.2 * s, 0.15 * s, 0.13 * s]);
  S.grp(leaf('#506B40', w, s));
  for (let i = 0; i < 11; i++) {
    const a = i * 0.571 + seed, u = 0.5 + 0.5 * rnd(i * 3 + seed), q = 2.3 * s;
    const m = add3(top, [Math.cos(a) * q * 0.55, 0.75 * s * u, Math.sin(a) * q * 0.55]);
    S.chain([top, m, add3(top, [Math.cos(a) * q, -0.7 * s * (1.2 - u), Math.sin(a) * q])], [0.1 * s, 0.2 * s, 0.05 * s]);
  }
};
export const LAMP = emitMat('#FFD79A', 1);
