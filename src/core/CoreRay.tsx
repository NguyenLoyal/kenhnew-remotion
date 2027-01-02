/**
 * INSTITUTE 19 · ROSTIK — LÕI 3D DÒ TIA (SDF · BVH/AABB · Crisp Preview BMP 489×273 · SHARPEN_MS 150)
 *   Kế thừa nguyên thuật toán của bộ dò tia mùa trước, tách thành file riêng của src/rostik (không import chéo, không sửa tập cũ).
 *   Bản xuất (isRendering): mặc định luồng BMP thích ứng 720×405 (RENDER_BMP_PX), 0 <filter>; đường SVG nét đầy đủ dành cho Thumbnail (`hq`). Env.gr = chỉnh màu phim tài liệu ngay trong JS (không dùng blend toàn khung).
 *   Dùng: <Ray e={e} build={(S) => {...}} over={{ten: <nội dung vẽ dán lên mặt phẳng, tự bị vật phía trước che>}} />
 */
import React from 'react';
import {getRemotionEnvironment} from 'remotion';
import {hView, hx, useUid, nrm3, sub3, add3, mul3, cross3, dot3, facing, type Env, type Grade, type V3, type Fr} from './CoreEng';

/* ═════════════ CỜ ĐIỀU KHIỂN CHẾ ĐỘ XEM TRƯỚC STUDIO (0 ảnh hưởng tới isRendering === true) ═════════════ */
/**
 *  - `false` (mặc định): khi bấm Play trong Studio dùng chế độ Crisp Preview (489×273 qua 1 thẻ `<image>` BMP,
 *    tắt tia bóng mềm / AO nhiều tia / phản chiếu / hạt VHS nặng); bấm Pause sau `SHARPEN_MS` (150 ms) tự hiện 100 % nét SVG.
 *  - `true`: giữ nguyên 100 % bản nét đầy đủ (đủ bóng đổ, AO, phản chiếu, VHS) ngay cả lúc bấm Play trong Studio.
 */
export const STUDIO_SHARP_PLAY = false;
/** Dừng hình bao lâu trong Studio thì tự nâng lên bản nét 100 % SVG (ms) */
export const SHARPEN_MS = 150;
/** Bước điểm ảnh của Crisp Preview trong hệ 960×540 (`2` = 1/2 kích thước → 489×273 kể cả overscan, 480×270 vùng nhìn) */
const PREVIEW_PX = 2;
/** Bước điểm ảnh của luồng BMP khi xuất video: `4/3` → đúng 720×405 vùng nhìn. Chữ, HUD, biểu đồ nằm ngoài lớp này nên vẫn là vector 1080p */
export const RENDER_BMP_PX = 4 / 3;
/** Đường dựng ảnh khi xuất: 'bmp' (mặc định, chuẩn mới) = ảnh BMP thích ứng 720×405 có khử răng cưa mép, độ nhám, độ sâu trường ảnh, quầng sáng;
 *  'svg' = từng hàng quét gradient ở độ nét đầy đủ (Thumbnail, và Ep01 đã duyệt theo đường này) */
export const RenderPathContext = React.createContext<'bmp' | 'svg'>('bmp');

let FORCE_PREVIEW = false;
export const setPreviewOverride = (v: boolean) => {
  FORCE_PREVIEW = v;
};
export const isPreviewOverride = () => FORCE_PREVIEW;

/* ═════════════ NHIỄU 3D (cố định trên vật, không nhấp nháy) ═════════════ */
const h3Hash = (x: number, y: number, z: number) => {
  let h = x ^ y ^ z;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) * 2.3283064365386963e-10;
};
/** nhiễu mượt 0..1 (khớp bit-exact với bản gốc, tái dùng tích Math.imul theo trục) */
export const n3 = (x: number, y: number, z: number): number => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let a = x - i, b = y - j, c = z - k;
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  c = c * c * (3 - 2 * c);
  const na = 1 - a, nb = 1 - b, nc = 1 - c;
  const ix0 = Math.imul(i, 374761393), ix1 = Math.imul(i + 1, 374761393);
  const jy0 = Math.imul(j, 668265263), jy1 = Math.imul(j + 1, 668265263);
  const kz0 = Math.imul(k, 2147483647), kz1 = Math.imul(k + 1, 2147483647);
  const x00 = h3Hash(ix0, jy0, kz0) * na + h3Hash(ix1, jy0, kz0) * a;
  const x10 = h3Hash(ix0, jy1, kz0) * na + h3Hash(ix1, jy1, kz0) * a;
  const x01 = h3Hash(ix0, jy0, kz1) * na + h3Hash(ix1, jy0, kz1) * a;
  const x11 = h3Hash(ix0, jy1, kz1) * na + h3Hash(ix1, jy1, kz1) * a;
  return (x00 * nb + x10 * b) * nc + (x01 * nb + x11 * b) * c;
};
/** chế độ Crisp Preview (chỉ bật trong Remotion Studio khi đang Play): ánh sáng trực tiếp nhanh, bỏ bóng mềm + AO + phản chiếu. Bản xuất MP4 luôn = false */
let LITE = false;
export const isLite = () => LITE;
export const setLite = (v: boolean) => {
  LITE = v;
};
export const fbm = (x: number, y: number, z: number) => (LITE ? (n3(x, y, z) - 0.5) * 0.72 + 0.5 : n3(x, y, z) * 0.6 + n3(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.28 + n3(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.12);
const cl = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const sstep = (a: number, b: number, x: number) => {
  const t = cl((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* ═════════════ ĐIỂM CHẠM + CHẤT LIỆU ═════════════ */
export type Hit = {
  /** 0..1: miễn sương (nền trời, chân trời tự pha sương sẵn). Mặc định 0 */
  nf?: number;
  x: number; y: number; z: number;
  nx: number; ny: number; nz: number;
  /** hệ cục bộ của nhóm (nếu có) */
  lx: number; ly: number; lz: number;
  /** pháp tuyến trong hệ cục bộ */
  ax: number; ay: number; az: number;
  tag: number;
  /** cỡ 1 px tại điểm chạm (mét) */
  fp: number;
  u: number; v: number;
  /** màu nền 0..255 */
  r: number; g: number; b: number;
  /** độ bóng, độ gắt, tự sáng 0..1, viền lông 0..1, da xuyên sáng 0..1 */
  gl: number; gp: number; em: number; fz: number; ss: number;
  /** 1 = có nét mảnh ngay cạnh: lấy mẫu dày (vết nứt, khe ván) */
  dt: number;
  /** độ nhám vi mô 0..0.5: hạt sần bám mặt vật, luôn cỡ vài điểm ảnh ở mọi khoảng cách (cỏ, nhựa đường, cát, sơn mờ, nước) */
  gk: number;
  /** kéo dãn hạt theo phương ngang: 1 = hạt tròn, >1 = sợi/gợn nằm ngang, <1 = sợi đứng */
  ge: number;
  /** bóng khe tự vẽ trong vật liệu 0..1 (hốc mắt, dưới cằm, khe pano): nhân thêm vào AO dò tia. Mặc định 1 */
  ao: number;
  /** hướng tia nhìn */
  dx: number; dy: number; dz: number;
  /** phần ánh sáng PHẢN CHIẾU cảnh thật 0..1 (sàn bóng, mặt nước, kính) */
  rf: number;
  /** phần nhìn XUYÊN qua 0..1 (kính tủ, lọ thuỷ tinh, nước trong) */
  tr: number;
};
export type Mat = (h: Hit) => void;
export const setc = (h: Hit, c: readonly number[], k = 1) => {
  h.r = c[0] * k;
  h.g = c[1] * k;
  h.b = c[2] * k;
};
export const mixc = (h: Hit, c: readonly number[], t: number) => {
  const k = cl(t);
  h.r += (c[0] - h.r) * k;
  h.g += (c[1] - h.g) * k;
  h.b += (c[2] - h.b) * k;
};
export const mulc = (h: Hit, k: number) => {
  h.r *= k;
  h.g *= k;
  h.b *= k;
};
/** báo có nét mảnh cách điểm chạm d (mét): bộ dựng lấy mẫu dày quanh đó nên mạch gạch, vạch thước không bị đứt đoạn */
export const thin = (h: Hit, d: number) => {
  if (d < h.fp * 7.5) h.dt = 1;
};
/** giảm dần hoạ tiết khi nó nhỏ hơn ~2 px (hết nhấp nháy ở xa) */
export const fadeF = (h: Hit, period: number) => cl((period / Math.max(1e-6, h.fp) - 2.2) / 3.5);
export const bump = (h: Hit, fr: number, k: number) => {
  if (LITE) return;
  const a = k * fadeF(h, 1 / fr);
  if (a < 0.01) return;
  const x = h.x * fr, y = h.y * fr, z = h.z * fr;
  const c = n3(x, y, z);
  let nx = h.nx - (n3(x + 0.35, y, z) - c) * a * 3;
  let ny = h.ny - (n3(x, y + 0.35, z) - c) * a * 3;
  let nz = h.nz - (n3(x, y, z + 0.35) - c) * a * 3;
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l; ny /= l; nz /= l;
  h.nx = nx; h.ny = ny; h.nz = nz;
};
/** lông thú nhồi bông cũ: búi lông, vết ố, viền lông tơ bắt sáng */
export const furMat = (col: string, o: {seed?: number; dirt?: number; k?: number; fr?: number} = {}): Mat => {
  const c = hx(col);
  const s = o.seed ?? 0, dirt = o.dirt ?? 0.25, k = o.k ?? 1, fr = o.fr ?? 70;
  return (h) => {
    const X = h.x + s, Y = h.y, Z = h.z;
    if (LITE) {
      const cl0 = n3(X * 15, Y * 11, Z * 15) - 0.5;
      setc(h, c, 1 + k * 0.22 * cl0);
      if (dirt > 0) mixc(h, [62, 48, 32], dirt * 0.28 * sstep(0.35, 0.72, cl0 + 0.5));
      h.fz = 0.6;
      return;
    }
    const a = fadeF(h, 1 / fr), a2 = fadeF(h, 1 / 210);
    const w = n3(X * 14, Y * 14, Z * 14) * 0.05;
    const f1 = n3((X + w) * fr, Y * fr * 0.36, (Z + w) * fr) - 0.5;
    const f2 = a2 > 0 ? n3((X + w) * 210, Y * 62, (Z - w) * 210) - 0.5 : 0;
    const cl0 = n3(X * 17, Y * 11, Z * 17) - 0.5;
    const st = fbm(X * 4.6, Y * 4.6, Z * 4.6);
    setc(h, c, 1 + k * (0.4 * f1 * a + 0.34 * f2 * a2 + 0.16 * cl0));
    if (dirt > 0) mixc(h, [62, 48, 32], dirt * sstep(0.44, 0.74, st));
    bump(h, fr * 0.9, 0.16 * k);
    if (a2 > 0) bump(h, 170, 0.2 * k * a2);
    h.fz = 0.6;
  };
};
export const plainMat = (col: string, gl = 0, gp = 20, o: {n?: number; fr?: number; bump?: number; grit?: number} = {}): Mat => {
  const c = hx(col);
  return (h) => {
    setc(h, c, o.n ? 1 + (fbm(h.x * (o.fr ?? 14), h.y * (o.fr ?? 14), h.z * (o.fr ?? 14)) - 0.5) * o.n : 1);
    if (o.bump) bump(h, (o.fr ?? 14) * 3, o.bump);
    h.gl = gl;
    h.gp = gp;
    if (o.grit) h.gk = o.grit;
  };
};
/** gỗ có vân chạy dọc trục `ax` (0 = x, 1 = y, 2 = z của hệ cục bộ nhóm) */
export const woodMat = (col: string, ax: 0 | 1 | 2 = 0, o: {gl?: number; seed?: number; k?: number; scale?: number; wear?: number} = {}): Mat => {
  const c = hx(col), sd = (o.seed ?? 0) * 7.3, sc = o.scale ?? 1, k = o.k ?? 1;
  return (h) => {
    const L = (ax === 0 ? h.lx : ax === 1 ? h.ly : h.lz) * sc;
    const A = (ax === 0 ? h.ly : ax === 1 ? h.lz : h.lx) * sc;
    const B = (ax === 0 ? h.lz : ax === 1 ? h.lx : h.ly) * sc;
    if (LITE) {
      const ringV = Math.sin((A + B * 0.7) * 95 + sd) * 0.08;
      setc(h, c, 1 + k * (ringV + 0.22 * (n3(L * 2 + sd, A * 9, B * 9) - 0.5)));
      h.gl = o.gl ?? 0.12;
      h.gp = 14;
      return;
    }
    const w = n3(L * 1.6 + sd, A * 5, B * 5 + sd) * 2.4;
    const ringV = Math.sin((A + B * 0.7) * 95 + w * 7 + sd) * fadeF(h, 0.06 / sc);
    const fine = (n3(L * 9 + sd, A * 210, B * 210) - 0.5) * fadeF(h, 0.012 / sc);
    setc(h, c, 1 + k * (0.1 * ringV + 0.34 * fine + 0.3 * (n3(L * 2 + sd, A * 9, B * 9) - 0.5)));
    if (o.wear) mixc(h, [58, 40, 26], o.wear * sstep(0.5, 0.8, fbm(h.x * 6, h.y * 6, h.z * 6 + sd)));
    h.gl = o.gl ?? 0.12;
    h.gp = 14;
  };
};
export const emitMat = (col: string, k = 1): Mat => {
  const c = hx(col);
  return (h) => {
    setc(h, c);
    h.em = k;
  };
};

/* ═════════════ CẢNH ═════════════ */
const ST = 20;
const CAP = 0, ELL = 1, TOR = 2, BOX = 3, CYL = 4, ABOX = 5, AELL = 6;
type G = {mat: Mat; o: V3; F: Fr; cast: boolean; dz?: (x: number, y: number, z: number) => number; dzA: number; cx: number; cy: number; cz: number; R: number; i0: number; i1: number; ao: number; maxK: number; hasCut: boolean; exact: boolean};
type Q = {O: V3; U: V3; V: V3; n: V3; iu: number; iv: number; mat: Mat; two: boolean; id?: string; ao: boolean; hole?: (u: number, v: number) => boolean; lu: number; lv: number};
export type Gate = {z?: number; x?: number; a0: number; a1: number; y0: number; y1: number; soft?: number; /** chỉ chặn đèn nằm phía này của mặt phẳng (+1 / −1) */ from?: 1 | -1};
type PO = {k?: number; cut?: boolean; tag?: number};
const IDF: Fr = {l: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1]};

export class Scn {
  e: Env;
  D: number[] = [];
  /** cầu bao: x y z R */
  B: number[] = [];
  gi: number[] = [];
  g: G[] = [];
  q: Q[] = [];
  gates: Gate[] = [];
  /** số đèn đầu danh sách có bóng đổ */
  shN = 1;
  /** cảnh có kính / nước nhìn xuyên: dò mép vật cả ở phía sau lớp kính */
  glassy = false;
  /** độ mềm bóng (lớn = gắt) */
  shK = 11;
  constructor(e: Env) {
    this.e = e;
  }
  /** mở nhóm khối mới: các khối trong nhóm hoà mềm vào nhau, khác nhóm thì tách rời */
  grp(mat: Mat, o: {o?: V3; F?: Fr; cast?: boolean; ao?: number; dz?: G['dz']; dzA?: number} = {}): Scn {
    this.g.push({mat, o: o.o ?? [0, 0, 0], F: o.F ?? IDF, cast: o.cast ?? true, dz: o.dz, dzA: o.dzA ?? 0.02, cx: 0, cy: 0, cz: 0, R: 0, i0: this.gi.length, i1: this.gi.length, ao: o.ao ?? 1, maxK: 0, hasCut: false, exact: true});
    return this;
  }
  private add(t: number, a: number[], x: number, y: number, z: number, R: number, o: PO) {
    const k = o.k ?? 0;
    this.D.push(t, k, o.cut ? 1 : 0, o.tag ?? 0);
    for (let i = 0; i < 16; i++) this.D.push(a[i] ?? 0);
    this.B.push(x, y, z, R);
    const gi = this.g.length - 1;
    this.gi.push(gi);
    const g = this.g[gi];
    g.i1 = this.gi.length;
    if (k > g.maxK) g.maxK = k;
    if (o.cut) g.hasCut = true;
    // ELL dẹt, TOR dẹt, và CYL thuôn (nón cụt) dùng SDF xấp xỉ không phải 1-Lipschitz → chỉ cắt tỉa sớm AABB/cap trên nhóm exact=true để giữ khớp bit-exact 100 %
    if ((t === ELL || t === AELL) && !(a[12] === a[13] && a[13] === a[14])) g.exact = false;
    else if (t === TOR && a[14] !== 1) g.exact = false;
    else if (t === CYL && a[13] !== a[14]) g.exact = false;
    return this;
  }
  /** nang thuôn a→b, bán kính ra→rb */
  cap(a: V3, b: V3, ra: number, rb = ra, o: PO = {}): Scn {
    const v = sub3(b, a), L2 = Math.max(1e-9, dot3(v, v));
    return this.add(CAP, [a[0], a[1], a[2], v[0], v[1], v[2], 1 / L2, 0, 0, 0, 0, 0, ra, rb], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.sqrt(L2) / 2 + Math.max(ra, rb), o);
  }
  /** chuỗi nang nối tiếp */
  chain(p: V3[], r: number[], o: PO = {}): Scn {
    for (let i = 0; i + 1 < p.length; i++) this.cap(p[i], p[i + 1], r[Math.min(i, r.length - 1)], r[Math.min(i + 1, r.length - 1)], o);
    return this;
  }
  ell(c: V3, r: V3 | number, F: Fr = IDF, o: PO = {}): Scn {
    const R: V3 = typeof r === 'number' ? [r, r, r] : r;
    const isAxis = F === IDF || (F.l[0] === 1 && F.l[1] === 0 && F.l[2] === 0 && F.u[0] === 0 && F.u[1] === 1 && F.u[2] === 0 && F.f[0] === 0 && F.f[1] === 0 && F.f[2] === 1);
    return this.add(isAxis ? AELL : ELL, [...c, ...F.l, ...F.u, ...F.f, ...R], c[0], c[1], c[2], Math.max(...R), o);
  }
  /** vòng xuyến quanh trục F.u; fl = dẹt dọc trục */
  tor(c: V3, R: number, r: number, F: Fr = IDF, fl = 1, o: PO = {}): Scn {
    return this.add(TOR, [...c, 0, 0, 0, ...F.u, 0, 0, 0, R, r, fl], c[0], c[1], c[2], R + r, o);
  }
  /** hộp bo góc, h = nửa cạnh */
  box(c: V3, h: V3, r = 0.004, F: Fr = IDF, o: PO = {}): Scn {
    const rr = Math.min(r, h[0], h[1], h[2]);
    const isAxis = F === IDF || (F.l[0] === 1 && F.l[1] === 0 && F.l[2] === 0 && F.u[0] === 0 && F.u[1] === 1 && F.u[2] === 0 && F.f[0] === 0 && F.f[1] === 0 && F.f[2] === 1);
    return this.add(isAxis ? ABOX : BOX, [...c, ...F.l, ...F.u, ...F.f, h[0] - rr, h[1] - rr, h[2] - rr, rr], c[0], c[1], c[2], Math.hypot(h[0], h[1], h[2]), o);
  }
  /** hộp theo 2 góc (trục thế giới) */
  bx(lo: V3, hi: V3, r = 0.004, o: PO = {}): Scn {
    return this.box([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2], r, IDF, o);
  }
  /** trụ/nón cụt quanh trục F.u: tâm đáy c, cao h, bán kính r0→r1 */
  cyl(c: V3, h: number, r0: number, r1 = r0, F: Fr = IDF, rnd = 0.003, o: PO = {}): Scn {
    const m = add3(c, F.u, h / 2);
    return this.add(CYL, [...m, 0, 0, 0, ...F.u, 0, 0, 0, h / 2, r0, r1, Math.min(rnd, h / 2, Math.max(1e-4, Math.min(r0, r1)))], m[0], m[1], m[2], Math.hypot(h / 2, Math.max(r0, r1)), o);
  }
  /** mặt phẳng chữ nhật O + uU + vV, pháp tuyến n. id: tên lớp dán (over) */
  quad(O: V3, U: V3, V: V3, n: V3, mat: Mat, o: {id?: string; two?: boolean; ao?: boolean; hole?: Q['hole']} = {}): Scn {
    this.q.push({O, U, V, n, iu: 1 / dot3(U, U), iv: 1 / dot3(V, V), lu: Math.hypot(...U), lv: Math.hypot(...V), mat, two: o.two ?? false, id: o.id, ao: o.ao ?? true, hole: o.hole});
    return this;
  }
  /** điểm chạm của tia o→d với nhóm đang mở (đặt mắt, miệng, nút… đúng trên mặt khối) — không copy mảng */
  surf(o: V3, d: V3, max = 1): V3 {
    const g = this.g[this.g.length - 1];
    const D = this.D, B = this.B, a = g.i0, b = g.i1;
    const n = nrm3(d);
    let t = 0;
    for (let i = 0; i < 60 && t < max; i++) {
      const v = distGRaw(D, B, a, b, o[0] + n[0] * t, o[1] + n[1] * t, o[2] + n[2] * t);
      if (v < 0.0004) break;
      t += v * 0.92;
    }
    return add3(o, n, Math.min(t, max));
  }
  /** vách chắn sáng có ô cửa (tại z hoặc x): ánh đèn chỉ lọt qua ô [a0..a1]×[y0..y1] */
  gate(g: Gate): Scn {
    this.gates.push(g);
    return this;
  }
}

/* ═════════════ DÒ KHỐI ═════════════ */
let oT = 0;
const prim = (D: ArrayLike<number>, o: number, x: number, y: number, z: number): number => {
  const t = D[o];
  const px = x - D[o + 4], py = y - D[o + 5], pz = z - D[o + 6];
  if (t === CAP) {
    let h = (px * D[o + 7] + py * D[o + 8] + pz * D[o + 9]) * D[o + 10];
    h = h < 0 ? 0 : h > 1 ? 1 : h;
    const a = px - D[o + 7] * h, b = py - D[o + 8] * h, c = pz - D[o + 9] * h;
    return Math.sqrt(a * a + b * b + c * c) - (D[o + 16] + (D[o + 17] - D[o + 16]) * h);
  }
  if (t === AELL) {
    const a = px / D[o + 16], b = py / D[o + 17], c = pz / D[o + 18];
    const k0 = Math.sqrt(a * a + b * b + c * c);
    const a1 = a / D[o + 16], b1 = b / D[o + 17], c1 = c / D[o + 18];
    const k1 = Math.sqrt(a1 * a1 + b1 * b1 + c1 * c1);
    return k1 < 1e-9 ? -Math.min(D[o + 16], D[o + 17], D[o + 18]) : (k0 * (k0 - 1)) / k1;
  }
  if (t === ELL) {
    const a = (px * D[o + 7] + py * D[o + 8] + pz * D[o + 9]) / D[o + 16];
    const b = (px * D[o + 10] + py * D[o + 11] + pz * D[o + 12]) / D[o + 17];
    const c = (px * D[o + 13] + py * D[o + 14] + pz * D[o + 15]) / D[o + 18];
    const k0 = Math.sqrt(a * a + b * b + c * c);
    const a1 = a / D[o + 16], b1 = b / D[o + 17], c1 = c / D[o + 18];
    const k1 = Math.sqrt(a1 * a1 + b1 * b1 + c1 * c1);
    return k1 < 1e-9 ? -Math.min(D[o + 16], D[o + 17], D[o + 18]) : (k0 * (k0 - 1)) / k1;
  }
  if (t === ABOX) {
    const a = Math.abs(px) - D[o + 16];
    const b = Math.abs(py) - D[o + 17];
    const c = Math.abs(pz) - D[o + 18];
    const m = Math.max(a, b, c);
    if (m <= 0) return m - D[o + 19];
    const a1 = a > 0 ? a : 0, b1 = b > 0 ? b : 0, c1 = c > 0 ? c : 0;
    return Math.sqrt(a1 * a1 + b1 * b1 + c1 * c1) - D[o + 19];
  }
  if (t === BOX) {
    const a = Math.abs(px * D[o + 7] + py * D[o + 8] + pz * D[o + 9]) - D[o + 16];
    const b = Math.abs(px * D[o + 10] + py * D[o + 11] + pz * D[o + 12]) - D[o + 17];
    const c = Math.abs(px * D[o + 13] + py * D[o + 14] + pz * D[o + 15]) - D[o + 18];
    const m = Math.max(a, b, c);
    if (m <= 0) return m - D[o + 19];
    const a1 = a > 0 ? a : 0, b1 = b > 0 ? b : 0, c1 = c > 0 ? c : 0;
    return Math.sqrt(a1 * a1 + b1 * b1 + c1 * c1) - D[o + 19];
  }
  const h = px * D[o + 10] + py * D[o + 11] + pz * D[o + 12];
  const q = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - h * h));
  if (t === TOR) {
    const a = q - D[o + 16], b = h / D[o + 18];
    return (Math.sqrt(a * a + b * b) - D[o + 17]) * Math.min(1, D[o + 18]);
  }
  const rn = D[o + 19];
  const rr = D[o + 17] + (D[o + 18] - D[o + 17]) * cl((h / D[o + 16] + 1) / 2);
  const dx = q - rr + rn, dy = Math.abs(h) - D[o + 16] + rn;
  const m = Math.max(dx, dy);
  if (m <= 0) return m - rn;
  const a1 = dx > 0 ? dx : 0, b1 = dy > 0 ? dy : 0;
  return Math.sqrt(a1 * a1 + b1 * b1) - rn;
};

/** phiên bản prim nhanh cho Crisp Preview (dùng bán kính nghịch đảo & hình cầu trực tiếp, bỏ 6 phép chia ELL) */
const primLite = (D: Float64Array, IR: Float64Array, o: number, pi: number, x: number, y: number, z: number): number => {
  const t = D[o];
  const px = x - D[o + 4], py = y - D[o + 5], pz = z - D[o + 6];
  if (t === CAP) {
    let h = (px * D[o + 7] + py * D[o + 8] + pz * D[o + 9]) * D[o + 10];
    h = h < 0 ? 0 : h > 1 ? 1 : h;
    const a = px - D[o + 7] * h, b = py - D[o + 8] * h, c = pz - D[o + 9] * h;
    return Math.sqrt(a * a + b * b + c * c) - (D[o + 16] + (D[o + 17] - D[o + 16]) * h);
  }
  if (t === AELL || t === ELL) {
    const io = pi * 3, ix = IR[io], iy = IR[io + 1], iz = IR[io + 2];
    if (ix === iy && iy === iz) return Math.sqrt(px * px + py * py + pz * pz) - D[o + 16];
    let a: number, b: number, c: number;
    if (t === AELL) {
      a = px * ix; b = py * iy; c = pz * iz;
    } else {
      a = (px * D[o + 7] + py * D[o + 8] + pz * D[o + 9]) * ix;
      b = (px * D[o + 10] + py * D[o + 11] + pz * D[o + 12]) * iy;
      c = (px * D[o + 13] + py * D[o + 14] + pz * D[o + 15]) * iz;
    }
    const k0 = Math.sqrt(a * a + b * b + c * c);
    const a1 = a * ix, b1 = b * iy, c1 = c * iz;
    const k1 = Math.sqrt(a1 * a1 + b1 * b1 + c1 * c1);
    return k1 < 1e-9 ? -Math.min(D[o + 16], D[o + 17], D[o + 18]) : (k0 * (k0 - 1)) / k1;
  }
  if (t === ABOX) {
    const a = Math.abs(px) - D[o + 16], b = Math.abs(py) - D[o + 17], c = Math.abs(pz) - D[o + 18];
    const m = Math.max(a, b, c);
    if (m <= 0) return m - D[o + 19];
    const a1 = a > 0 ? a : 0, b1 = b > 0 ? b : 0, c1 = c > 0 ? c : 0;
    return Math.sqrt(a1 * a1 + b1 * b1 + c1 * c1) - D[o + 19];
  }
  return prim(D, o, x, y, z);
};

/** khoảng cách trực tiếp trên D/B cho Scn.surf (không cấp phát mảng phụ) */
const distGRaw = (D: ArrayLike<number>, B: ArrayLike<number>, a: number, b: number, x: number, y: number, z: number): number => {
  let d = 1e9;
  for (let pi = a; pi < b; pi++) {
    const o = pi * ST, k = D[o + 1], cut = D[o + 2] !== 0;
    if (d < 1e8) {
      const c = pi * 4, R = (cut ? k - d : d + k) + B[c + 3];
      const bx = x - B[c], by = y - B[c + 1], bz = z - B[c + 2];
      if (R <= 0 || bx * bx + by * by + bz * bz > R * R) continue;
    }
    const v = prim(D, o, x, y, z);
    if (!cut) {
      if (k > 0 && d < 1e8) {
        const h = k - Math.abs(d - v);
        d = Math.min(d, v) - (h > 0 ? (h * h) / (4 * k) : 0);
      } else if (v < d) d = v;
    } else if (d < 1e8) {
      const cv = -v;
      if (k > 0) {
        const h = k - Math.abs(d - cv);
        d = Math.max(d, cv) + (h > 0 ? (h * h) / (4 * k) : 0);
      } else if (cv > d) d = cv;
    }
  }
  return d;
};

/** danh sách khối gom theo nhóm: p = chỉ số khối, g = [nhóm, từ, đến, …] */
export type Lst = {p: number[]; g: number[]};
const newL = (): Lst => ({p: [], g: []});
const pushL = (L: Lst, i: number, g: number) => {
  const n = L.g.length;
  if (n && L.g[n - 3] === g) L.g[n - 1]++;
  else L.g.push(g, L.p.length, L.p.length + 1);
  L.p.push(i);
};

/** khoảng cách tới một nhóm (an toàn bit-exact 100 % với bản gốc, siết thêm cap khi nhóm exact=true và không cắt/không hoà mềm) */
const distGLim = (D: Float64Array, B: Float64Array, G0: G, P: ArrayLike<number>, a: number, b: number, x: number, y: number, z: number, cap: number): number => {
  let d = 1e9;
  const dzAdd = G0.dz && !LITE ? G0.dzA : 0;
  const capK = cap < 1e8 && G0.exact && !G0.hasCut && G0.maxK === 0 ? cap + dzAdd : 1e9;
  for (let i = a; i < b; i++) {
    const pi = P[i], o = pi * ST, k = D[o + 1], cut = D[o + 2] !== 0;
    if (!cut) {
      if (d < 1e8) {
        const c = pi * 4;
        const rOrig = d + k;
        const R = (rOrig < capK ? rOrig : capK) + B[c + 3];
        const bx = x - B[c], by = y - B[c + 1], bz = z - B[c + 2];
        if (R <= 0 || bx * bx + by * by + bz * bz > R * R) continue;
      } else if (capK < 1e8) {
        const c = pi * 4, R = capK + B[c + 3];
        const bx = x - B[c], by = y - B[c + 1], bz = z - B[c + 2];
        if (R <= 0 || bx * bx + by * by + bz * bz > R * R) continue;
      }
      const v = prim(D, o, x, y, z);
      if (k > 0 && d < 1e8) {
        const h = k - Math.abs(d - v);
        d = Math.min(d, v) - (h > 0 ? (h * h) / (4 * k) : 0);
      } else if (v < d) d = v;
    } else if (d < 1e8) {
      const c = pi * 4, R = k - d + B[c + 3];
      const bx = x - B[c], by = y - B[c + 1], bz = z - B[c + 2];
      if (R <= 0 || bx * bx + by * by + bz * bz > R * R) continue;
      const v = prim(D, o, x, y, z);
      const cv = -v;
      if (k > 0) {
        const h = k - Math.abs(d - cv);
        d = Math.max(d, cv) + (h > 0 ? (h * h) / (4 * k) : 0);
      } else if (cv > d) d = cv;
    }
  }
  if (G0.dz && !LITE && d < G0.dzA * 3) d += G0.dz(x, y, z);
  return d;
};

/** khoảng cách nhanh cho pháp tuyến Crisp Preview trên tập khối rút gọn đã lọc quanh điểm chạm */
const distGLite = (D: Float64Array, B: Float64Array, IR: Float64Array, P: Int32Array, n: number, x: number, y: number, z: number): number => {
  let d = 1e9;
  for (let i = 0; i < n; i++) {
    const pi = P[i], o = pi * ST, k = D[o + 1], cut = D[o + 2] !== 0;
    if (d < 1e8) {
      const c = pi * 4, R = (cut ? k - d : d + k) + B[c + 3];
      const bx = x - B[c], by = y - B[c + 1], bz = z - B[c + 2];
      if (R <= 0 || bx * bx + by * by + bz * bz > R * R) continue;
    }
    const v = primLite(D, IR, o, pi, x, y, z);
    if (!cut) {
      if (k > 0 && d < 1e8) {
        const h = k - Math.abs(d - v);
        d = Math.min(d, v) - (h > 0 ? (h * h) / (4 * k) : 0);
      } else if (v < d) d = v;
    } else if (d < 1e8) {
      const cv = -v;
      if (k > 0) {
        const h = k - Math.abs(d - cv);
        d = Math.max(d, cv) + (h > 0 ? (h * h) / (4 * k) : 0);
      } else if (cv > d) d = cv;
    }
  }
  return d;
};

/** khoảng cách tới khối gần nhất trong danh sách, chỉ cần đúng khi < lim (bóng khe AO) */
const nearD = (D: Float64Array, B: Float64Array, Gs: G[], GA: Float64Array, L: Lst, x: number, y: number, z: number, lim: number): number => {
  let best = lim;
  const S = L.g, n = S.length, LP = L.p;
  for (let i = 0; i < n; i += 3) {
    const gi = S[i], g = Gs[gi];
    if (g.exact) {
      const go = gi * 6;
      if (x < GA[go] - best || x > GA[go + 3] + best || y < GA[go + 1] - best || y > GA[go + 4] + best || z < GA[go + 2] - best || z > GA[go + 5] + best) continue;
    }
    const a = x - g.cx, b = y - g.cy, c = z - g.cz, R = best + g.R;
    if (a * a + b * b + c * c > R * R) continue;
    const d = distGLim(D, B, g, LP, S[i + 1], S[i + 2], x, y, z, best);
    if (d < best) best = d;
  }
  return best;
};

/** các khối tia đi qua hộp bao (đã nới biên hoà) + bảng phạm vi theo từng nhóm để bỏ qua cả nhóm O(1) */
const aP = new Int32Array(8192), aS = new Float64Array(8192), aE = new Float64Array(8192);
const agId = new Int32Array(2048), agI0 = new Int32Array(2048), agI1 = new Int32Array(2048);
const agO = new Int32Array(2048);
const agS = new Float64Array(2048), agE = new Float64Array(2048), agMaxS = new Float64Array(2048);
const normP = new Int32Array(512);
let agN = 0, oG = -1, oJ = 0;

/** khoảng cách tới MỘT nhóm trên tia (nhóm có hoà mềm/khoét) — dò từng nhóm riêng nên mỗi bước chỉ tính đúng nhóm đang xét */
const groupR = (D: Float64Array, B: Float64Array, PF: Float64Array, g: G, i0: number, i1: number, t: number, x: number, y: number, z: number): number => {
  let jp = 1e9;
  const noCut = !g.hasCut;
  let d = 1e9, near = 1e9, tag = 0;
  for (let i = i0; i < i1; i++) {
    if (t > aE[i]) continue;
    if (t < aS[i]) {
      if (aS[i] < jp) jp = aS[i];
      continue;
    }
    const pi = aP[i], o = pi * ST, k = D[o + 1];
    if (D[o + 2] === 0) {
      const pf = PF[pi];
      if (noCut && pf > 0) {
        const dLim = d < 1e8 ? (near > d + k ? near : d + k) : 1e9;
        const lim = dLim;
        if (lim < 1e8) {
          const c = pi * 4, R = (lim > 0 ? lim * pf : 0) + B[c + 3];
          const bx = x - B[c], by = y - B[c + 1], bz = z - B[c + 2];
          if (R <= 0 || bx * bx + by * by + bz * bz > R * R) continue;
        }
      }
      const v = prim(D, o, x, y, z);
      if (v < near) {
        near = v;
        tag = D[o + 3];
      }
      if (k > 0 && d < 1e8) {
        const h = k - Math.abs(d - v);
        d = Math.min(d, v) - (h > 0 ? (h * h) / (4 * k) : 0);
      } else if (v < d) d = v;
    } else if (d < 1e8) {
      const pf = PF[pi];
      if (pf === 1) {
        const c = pi * 4, R = k - d + B[c + 3];
        const bx = x - B[c], by = y - B[c + 1], bz = z - B[c + 2];
        if (R <= 0 || bx * bx + by * by + bz * bz > R * R) continue;
      }
      const v = prim(D, o, x, y, z);
      const cv = -v;
      if (k > 0) {
        const h = k - Math.abs(d - cv);
        const m = Math.max(d, cv) + (h > 0 ? (h * h) / (4 * k) : 0);
        if (cv > d - k * 0.5 && D[o + 3]) tag = D[o + 3];
        d = m;
      } else if (cv > d) {
        d = cv;
        if (D[o + 3]) tag = D[o + 3];
      }
    }
  }
  oT = tag;
  oJ = jp;
  if (d < 1e8 && g.dz && d < g.dzA * 3) d += g.dz(x, y, z);
  return d;
};

/** nhóm không hoà mềm, không khoét: từng khối độc lập, dò riêng trong đúng đoạn hộp bao của nó */
const isSimple = (g: G) => g.maxK === 0 && !g.hasCut;

/** quá SH_T mét, vùng nửa tối không nở thêm (bóng nắng của vật cao, xa vẫn sắc như thật và tia bóng khỏi xét vật ở quá xa) */
const SH_T = 3.5;

/** bóng mềm của nhóm gIdx đang nạp: trả hệ số sáng nhỏ nhất (0 = tối hẳn) */
/** bước tối thiểu của tia bóng: đường SVG giữ 1 (đúng từng bit như cũ), luồng BMP nới 1.3 */
let SHM = 1;
/** nút che khuất gần nhất của từng đèn: điểm sát bên thường bị đúng vật ấy che nên thử nó trước */
const SHH = new Int32Array(8);
const shadeGroup = (D: Float64Array, B: Float64Array, PF: Float64Array, g: G, gIdx: number, K: number, res: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): number => {
  const i0 = agI0[gIdx], i1 = agI1[gIdx];
  if (isSimple(g)) {
    for (let i = i0; i < i1; i++) {
      const o = aP[i] * ST, te = aE[i];
      let t = aS[i], pd = 1e9;
      for (let n = 0; n < 48 && t < te; n++) {
        const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
        let d = prim(D, o, x, y, z);
        if (g.dz && d < g.dzA * 3) d += g.dz(x, y, z);
        const r = (K * d) / (t < SH_T ? t : SH_T);
        if (r < res) { res = r; if (res < 0.01) return 0; }
        else if (d > pd && PF[aP[i]] === 1) break; // khối lồi: đã đi xa dần thì không còn che thêm
        pd = d;
        const mn = (0.008 + (t < SH_T ? t : SH_T) * 0.028) * SHM;
        t += d < mn ? mn : d;
      }
    }
    return res;
  }
  let t = agS[gIdx];
  const te = agE[gIdx];
  for (let n = 0; n < 64 && t < te; n++) {
    const d = groupR(D, B, PF, g, i0, i1, t, ox + dx * t, oy + dy * t, oz + dz * t);
    if (d < 1e8) {
      const r = (K * d) / (t < SH_T ? t : SH_T);
      if (r < res) { res = r; if (res < 0.01) return 0; }
    }
    const mn = (0.008 + (t < SH_T ? t : SH_T) * 0.028) * SHM, n1 = t + (d < mn ? mn : d);
    t = n1 < oJ ? n1 : oJ + 1e-6;
  }
  return res;
};

/** phiên bản distR siêu tốc riêng cho Crisp Preview (dùng primLite, bỏ dz, chặt hơn) */
const distRLite = (D: Float64Array, B: Float64Array, IR: Float64Array, Gs: G[], GA: Float64Array, t: number, x: number, y: number, z: number): number => {
  let best = 1e9, bg = -1, bt = 0, jp = 1e9;
  for (let gIdx = 0; gIdx < agN; gIdx++) {
    if (t > agE[gIdx]) continue;
    if (t < agS[gIdx]) {
      if (agS[gIdx] < jp) jp = agS[gIdx];
      continue;
    }
    const gi = agId[gIdx];
    const i0 = agI0[gIdx], i1 = agI1[gIdx];
    if (best < 1e8) {
      const go = gi * 6;
      const dx = x < GA[go] ? GA[go] - x : x > GA[go + 3] ? x - GA[go + 3] : 0;
      const dy = y < GA[go + 1] ? GA[go + 1] - y : y > GA[go + 4] ? y - GA[go + 4] : 0;
      const dz = z < GA[go + 2] ? GA[go + 2] - z : z > GA[go + 5] ? z - GA[go + 5] : 0;
      if (dx * dx + dy * dy + dz * dz >= best * best) {
        if (agMaxS[gIdx] > t) {
          for (let i = i0; i < i1; i++) if (t < aS[i] && aS[i] < jp) jp = aS[i];
        }
        continue;
      }
    }
    const g = Gs[gi];
    const bCap = best < 1e8 ? best + g.maxK : 1e9;
    let d = 1e9, near = 1e9, tag = 0;
    for (let i = i0; i < i1; i++) {
      if (t > aE[i]) continue;
      if (t < aS[i]) {
        if (aS[i] < jp) jp = aS[i];
        continue;
      }
      const pi = aP[i], o = pi * ST, k = D[o + 1];
      if (D[o + 2] === 0) {
        const lim = d < 1e8 ? (d + k < bCap ? d + k : bCap) : bCap;
        if (lim < 1e8) {
          const c = pi * 4, R = lim + B[c + 3];
          const bx = x - B[c], by = y - B[c + 1], bz = z - B[c + 2];
          if (R <= 0 || bx * bx + by * by + bz * bz > R * R) continue;
        }
        const v = primLite(D, IR, o, pi, x, y, z);
        if (v < near) {
          near = v;
          tag = D[o + 3];
        }
        if (k > 0 && d < 1e8) {
          const h = k - Math.abs(d - v);
          d = Math.min(d, v) - (h > 0 ? (h * h) / (4 * k) : 0);
        } else if (v < d) d = v;
      } else if (d < 1e8) {
        const c = pi * 4, R = k - d + B[c + 3];
        const bx = x - B[c], by = y - B[c + 1], bz = z - B[c + 2];
        if (R <= 0 || bx * bx + by * by + bz * bz > R * R) continue;
        const v = primLite(D, IR, o, pi, x, y, z);
        const cv = -v;
        if (k > 0) {
          const h = k - Math.abs(d - cv);
          const m = Math.max(d, cv) + (h > 0 ? (h * h) / (4 * k) : 0);
          if (cv > d - k * 0.5 && D[o + 3]) tag = D[o + 3];
          d = m;
        } else if (cv > d) {
          d = cv;
          if (D[o + 3]) tag = D[o + 3];
        }
      }
    }
    if (d < best) {
      best = d;
      bg = gi;
      bt = tag;
    }
  }
  oG = bg;
  oT = bt;
  oJ = jp;
  return best;
};

/** nạp nhanh cho Crisp Preview: lọc AABB nhóm + nhánh nhanh hình cầu & ABOX + chế độ lọc đúng 1–4 nhóm ở 4 góc cho sampleEdge */
const loadLite = (
  D: Float64Array, OB: Float64Array, BR: Float64Array, IR: Float64Array, GA_OB: Float64Array, L: Lst,
  ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, tmin: number, tmax: number,
  useFilter: boolean, fg0: number, fg1: number, fg2: number, fg3: number,
): void => {
  const P = L.p, S = L.g, sl = S.length;
  const idx = Math.abs(dx) > 1e-12 ? 1 / dx : (dx < 0 ? -1e12 : 1e12);
  const idy = Math.abs(dy) > 1e-12 ? 1 / dy : (dy < 0 ? -1e12 : 1e12);
  const idz = Math.abs(dz) > 1e-12 ? 1 / dz : (dz < 0 ? -1e12 : 1e12);
  let n = 0;
  agN = 0;
  for (let s = 0; s < sl; s += 3) {
    const gi = S[s];
    if (useFilter && gi !== fg0 && gi !== fg1 && gi !== fg2 && gi !== fg3) continue;
    const i0 = S[s + 1], i1 = S[s + 2];
    if (i1 - i0 >= 2) {
      const bo = gi * 6;
      let gt0 = tmin, gt1 = tmax;
      let ga = (GA_OB[bo] - ox) * idx, gb = (GA_OB[bo + 3] - ox) * idx;
      if (ga < gb) { if (ga > gt0) gt0 = ga; if (gb < gt1) gt1 = gb; } else { if (gb > gt0) gt0 = gb; if (ga < gt1) gt1 = ga; }
      if (gt0 >= gt1) continue;
      ga = (GA_OB[bo + 1] - oy) * idy; gb = (GA_OB[bo + 4] - oy) * idy;
      if (ga < gb) { if (ga > gt0) gt0 = ga; if (gb < gt1) gt1 = gb; } else { if (gb > gt0) gt0 = gb; if (ga < gt1) gt1 = ga; }
      if (gt0 >= gt1) continue;
      ga = (GA_OB[bo + 2] - oz) * idz; gb = (GA_OB[bo + 5] - oz) * idz;
      if (ga < gb) { if (ga > gt0) gt0 = ga; if (gb < gt1) gt1 = gb; } else { if (gb > gt0) gt0 = gb; if (ga < gt1) gt1 = ga; }
      if (gt0 >= gt1) continue;
    }
    const n0 = n;
    let gs = 1e9, ge = -1e9, gmaxs = -1e9;
    for (let i = i0; i < i1; i++) {
      const pi = P[i], o = pi * 15;
      const cx = OB[o] - ox, cy = OB[o + 1] - oy, cz = OB[o + 2] - oz;
      const tc = cx * dx + cy * dy + cz * dz;
      const rs = BR[pi];
      const d2 = cx * cx + cy * cy + cz * cz - tc * tc;
      if (d2 > rs * rs || tc < tmin - rs || tc > tmax + rs) continue;
      const tp = D[pi * ST];
      let t0 = tmin, t1 = tmax;
      if (tp === ABOX) {
        let a = (cx - OB[o + 12]) * idx, b = (cx + OB[o + 12]) * idx;
        if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
        if (t0 >= t1) continue;
        a = (cy - OB[o + 13]) * idy; b = (cy + OB[o + 13]) * idy;
        if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
        if (t0 >= t1) continue;
        a = (cz - OB[o + 14]) * idz; b = (cz + OB[o + 14]) * idz;
        if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
      } else if ((tp === AELL || tp === ELL) && IR[pi * 3] === IR[pi * 3 + 1] && IR[pi * 3 + 1] === IR[pi * 3 + 2]) {
        const hc = Math.sqrt(Math.max(0, rs * rs - d2));
        if (tc - hc > t0) t0 = tc - hc;
        if (tc + hc < t1) t1 = tc + hc;
      } else {
        let e = cx * OB[o + 3] + cy * OB[o + 4] + cz * OB[o + 5], f = dx * OB[o + 3] + dy * OB[o + 4] + dz * OB[o + 5], h = OB[o + 12];
        if (f > 1e-9 || f < -1e-9) {
          const a = (e - h) / f, b = (e + h) / f;
          if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
        } else if (e > h || e < -h) continue;
        if (t0 >= t1) continue;
        e = cx * OB[o + 6] + cy * OB[o + 7] + cz * OB[o + 8]; f = dx * OB[o + 6] + dy * OB[o + 7] + dz * OB[o + 8]; h = OB[o + 13];
        if (f > 1e-9 || f < -1e-9) {
          const a = (e - h) / f, b = (e + h) / f;
          if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
        } else if (e > h || e < -h) continue;
        if (t0 >= t1) continue;
        e = cx * OB[o + 9] + cy * OB[o + 10] + cz * OB[o + 11]; f = dx * OB[o + 9] + dy * OB[o + 10] + dz * OB[o + 11]; h = OB[o + 14];
        if (f > 1e-9 || f < -1e-9) {
          const a = (e - h) / f, b = (e + h) / f;
          if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
        } else if (e > h || e < -h) continue;
      }
      if (t0 >= t1 || n >= 8191) continue;
      aP[n] = pi; aS[n] = t0; aE[n] = t1;
      if (t0 < gs) gs = t0; if (t0 > gmaxs) gmaxs = t0; if (t1 > ge) ge = t1;
      n++;
    }
    if (n > n0 && agN < 2048) {
      agId[agN] = gi; agI0[agN] = n0; agI1[agN] = n; agS[agN] = gs; agE[agN] = ge; agMaxS[agN] = gmaxs;
      agN++;
    }
  }
};

/** nạp các khối của danh sách L mà tia (o, d) cắt hộp bao (nội tuyến + nhánh nhanh cho hộp thẳng trục ABOX) */
const load = (D: Float64Array, OB: Float64Array, BR: Float64Array, GA_OB: Float64Array, Gs: G[], L: Lst, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, tmin: number, tmax: number, pk: number): void => {
  const P = L.p, S = L.g, sl = S.length;
  const idx = Math.abs(dx) > 1e-12 ? 1 / dx : (dx < 0 ? -1e12 : 1e12);
  const idy = Math.abs(dy) > 1e-12 ? 1 / dy : (dy < 0 ? -1e12 : 1e12);
  const idz = Math.abs(dz) > 1e-12 ? 1 / dz : (dz < 0 ? -1e12 : 1e12);
  let n = 0;
  agN = 0;
  for (let s = 0; s < sl; s += 3) {
    const gi = S[s], i0 = S[s + 1], i1 = S[s + 2];
    if (i1 - i0 >= 2) {
      let gex = 0;
      if (pk > 0) {
        const g = Gs[gi];
        const tc = (g.cx - ox) * dx + (g.cy - oy) * dy + (g.cz - oz) * dz;
        const tHi = tc + g.R + 0.1;
        gex = 0.02 + (tHi > 0 ? Math.min(SH_T, tHi) * pk : 0);
      }
      const bo = gi * 6;
      let gt0 = tmin, gt1 = tmax;
      let ga = (GA_OB[bo] - gex - ox) * idx, gb = (GA_OB[bo + 3] + gex - ox) * idx;
      if (ga < gb) { if (ga > gt0) gt0 = ga; if (gb < gt1) gt1 = gb; } else { if (gb > gt0) gt0 = gb; if (ga < gt1) gt1 = ga; }
      if (gt0 >= gt1) continue;
      ga = (GA_OB[bo + 1] - gex - oy) * idy; gb = (GA_OB[bo + 4] + gex - oy) * idy;
      if (ga < gb) { if (ga > gt0) gt0 = ga; if (gb < gt1) gt1 = gb; } else { if (gb > gt0) gt0 = gb; if (ga < gt1) gt1 = ga; }
      if (gt0 >= gt1) continue;
      ga = (GA_OB[bo + 2] - gex - oz) * idz; gb = (GA_OB[bo + 5] + gex - oz) * idz;
      if (ga < gb) { if (ga > gt0) gt0 = ga; if (gb < gt1) gt1 = gb; } else { if (gb > gt0) gt0 = gb; if (ga < gt1) gt1 = ga; }
      if (gt0 >= gt1) continue;
    }
    const n0 = n;
    let gs = 1e9, ge = -1e9, gmaxs = -1e9;
    for (let i = i0; i < i1; i++) {
      const pi = P[i], o = pi * 15;
      const cx = OB[o] - ox, cy = OB[o + 1] - oy, cz = OB[o + 2] - oz;
      const tc = cx * dx + cy * dy + cz * dz;
      const ex = pk > 0 ? (tc > 0 ? 0.02 + (tc < SH_T ? tc : SH_T) * pk : 0.02) : 0;
      const rs = BR[pi] + ex;
      if (cx * cx + cy * cy + cz * cz - tc * tc > rs * rs || tc < tmin - rs || tc > tmax + rs) continue;
      let t0 = tmin, t1 = tmax;
      if (D[pi * ST] === ABOX && Math.abs(dx) > 1e-9 && Math.abs(dy) > 1e-9 && Math.abs(dz) > 1e-9) {
        const hx0 = OB[o + 12] + ex, hy0 = OB[o + 13] + ex, hz0 = OB[o + 14] + ex;
        let a = (cx - hx0) / dx, b = (cx + hx0) / dx;
        if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
        if (t0 >= t1) continue;
        a = (cy - hy0) / dy; b = (cy + hy0) / dy;
        if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
        if (t0 >= t1) continue;
        a = (cz - hz0) / dz; b = (cz + hz0) / dz;
        if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
      } else {
        let e = cx * OB[o + 3] + cy * OB[o + 4] + cz * OB[o + 5], f = dx * OB[o + 3] + dy * OB[o + 4] + dz * OB[o + 5], h = OB[o + 12] + ex;
        if (f > 1e-9 || f < -1e-9) {
          const a = (e - h) / f, b = (e + h) / f;
          if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
        } else if (e > h || e < -h) continue;
        if (t0 >= t1) continue;
        e = cx * OB[o + 6] + cy * OB[o + 7] + cz * OB[o + 8]; f = dx * OB[o + 6] + dy * OB[o + 7] + dz * OB[o + 8]; h = OB[o + 13] + ex;
        if (f > 1e-9 || f < -1e-9) {
          const a = (e - h) / f, b = (e + h) / f;
          if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
        } else if (e > h || e < -h) continue;
        if (t0 >= t1) continue;
        e = cx * OB[o + 9] + cy * OB[o + 10] + cz * OB[o + 11]; f = dx * OB[o + 9] + dy * OB[o + 10] + dz * OB[o + 11]; h = OB[o + 14] + ex;
        if (f > 1e-9 || f < -1e-9) {
          const a = (e - h) / f, b = (e + h) / f;
          if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
        } else if (e > h || e < -h) continue;
      }
      if (t0 >= t1 || n >= 8191) continue;
      aP[n] = pi; aS[n] = t0; aE[n] = t1;
      if (D[pi * ST + 2] === 0) {
        if (t0 < gs) gs = t0;
        if (t0 > gmaxs) gmaxs = t0;
        if (t1 > ge) ge = t1;
      }
      n++;
    }
    if (n > n0 && ge <= 0) n = n0; // chỉ chạm khối khoét
    if (n > n0 && agN < 2048) {
      agId[agN] = gi; agI0[agN] = n0; agI1[agN] = n; agS[agN] = gs; agE[agN] = ge; agMaxS[agN] = gmaxs;
      agN++;
    }
  }
};

/* ═════════════ BVH PHẲNG THEO NHÓM CHO TIA PHẢN CHIẾU (tăng tốc 10–30× ở cảnh sàn bóng, giữ nguyên 100 % kết quả) ═════════════ */
type GBVH = {box: Float64Array; left: Int32Array; right: Int32Array; grp: Int32Array; root: number; p0: Int32Array; p1: Int32Array};
const SH_BVH_MIN = 24;
const BVH_STACK = new Int32Array(4096);

/** nhóm hoà mềm/khoét là một lá; nhóm rời thì MỖI KHỐI là một lá (một nhóm trải dài cả dãy phố không còn bắt dò hết các khối) */
const buildGroupBVH = (D: Float64Array, Gs: G[], OB: Float64Array, castOnly = false): GBVH => {
  const valid: number[] = [], ig: number[] = [], i0: number[] = [], i1: number[] = [], IB: number[] = [];
  for (let gi = 0; gi < Gs.length; gi++) {
    const g = Gs[gi];
    if (g.i1 <= g.i0 || (castOnly && !g.cast)) continue;
    if (isSimple(g) && g.i1 - g.i0 > 1) {
      for (let pi = g.i0; pi < g.i1; pi++) {
        const o = pi * 15;
        const e = [0, 1, 2].map((k) => Math.abs(OB[o + 3 + k]) * OB[o + 12] + Math.abs(OB[o + 6 + k]) * OB[o + 13] + Math.abs(OB[o + 9 + k]) * OB[o + 14]);
        valid.push(ig.length); ig.push(gi); i0.push(pi); i1.push(pi + 1);
        IB.push(OB[o] - e[0], OB[o + 1] - e[1], OB[o + 2] - e[2], OB[o] + e[0], OB[o + 1] + e[1], OB[o + 2] + e[2]);
      }
    } else {
      valid.push(ig.length); ig.push(gi); i0.push(g.i0); i1.push(g.i1);
      // hộp chỉ tính khối đặc: mặt phẳng vát/khoét thường to gấp nhiều lần vật
      const u = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      for (let pi = g.i0; pi < g.i1; pi++) {
        if (D[pi * ST + 2] !== 0) continue;
        const o = pi * 15;
        for (let k = 0; k < 3; k++) {
          const e = Math.abs(OB[o + 3 + k]) * OB[o + 12] + Math.abs(OB[o + 6 + k]) * OB[o + 13] + Math.abs(OB[o + 9 + k]) * OB[o + 14];
          u[k] = Math.min(u[k], OB[o + k] - e); u[k + 3] = Math.max(u[k + 3], OB[o + k] + e);
        }
      }
      IB.push(...u);
    }
  }
  const BX = new Float64Array(IB);
  const m = valid.length;
  const maxNodes = Math.max(1, m * 2);
  const box = new Float64Array(maxNodes * 6);
  const left = new Int32Array(maxNodes).fill(-1);
  const right = new Int32Array(maxNodes).fill(-1);
  const grp = new Int32Array(maxNodes).fill(-1);
  const p0 = new Int32Array(maxNodes), p1 = new Int32Array(maxNodes);
  let nextNode = 0;
  const build = (lo: number, hi: number): number => {
    const id = nextNode++, bo = id * 6;
    if (hi - lo <= 1) {
      const gi = valid[lo], go = gi * 6;
      for (let k = 0; k < 6; k++) box[bo + k] = BX[go + k];
      grp[id] = ig[gi]; p0[id] = i0[gi]; p1[id] = i1[gi];
      return id;
    }
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    let cx0 = 1e9, cy0 = 1e9, cz0 = 1e9, cx1 = -1e9, cy1 = -1e9, cz1 = -1e9;
    for (let i = lo; i < hi; i++) {
      const go = valid[i] * 6;
      if (BX[go] < x0) x0 = BX[go]; if (BX[go + 1] < y0) y0 = BX[go + 1]; if (BX[go + 2] < z0) z0 = BX[go + 2];
      if (BX[go + 3] > x1) x1 = BX[go + 3]; if (BX[go + 4] > y1) y1 = BX[go + 4]; if (BX[go + 5] > z1) z1 = BX[go + 5];
      const cx = (BX[go] + BX[go + 3]) * 0.5, cy = (BX[go + 1] + BX[go + 4]) * 0.5, cz = (BX[go + 2] + BX[go + 5]) * 0.5;
      if (cx < cx0) cx0 = cx; if (cx > cx1) cx1 = cx;
      if (cy < cy0) cy0 = cy; if (cy > cy1) cy1 = cy;
      if (cz < cz0) cz0 = cz; if (cz > cz1) cz1 = cz;
    }
    box[bo] = x0; box[bo + 1] = y0; box[bo + 2] = z0; box[bo + 3] = x1; box[bo + 4] = y1; box[bo + 5] = z1;
    // quét SAH trên cả 3 trục: hộp con gọn hơn hẳn chia đôi (nền rộng nằm lẫn đồ nhỏ)
    const n = hi - lo, sub0 = valid.slice(lo, hi);
    let bc = Infinity, bk = n >> 1, bs = sub0;
    const ra = new Float64Array(n);
    const ext = [cx1 - cx0, cy1 - cy0, cz1 - cz0], w0 = ext.indexOf(Math.max(ext[0], ext[1], ext[2]));
    for (let ax = 0; ax < 3; ax++) {
      if (ext[ax] < 1e-6 || (n > 900 && ax !== w0)) continue;
      const q = sub0.slice().sort((a, b) => (BX[a * 6 + ax] + BX[a * 6 + ax + 3]) - (BX[b * 6 + ax] + BX[b * 6 + ax + 3]));
      const u = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      const add = (gi: number) => {
        for (let k = 0; k < 3; k++) {
          if (BX[gi * 6 + k] < u[k]) u[k] = BX[gi * 6 + k];
          if (BX[gi * 6 + k + 3] > u[k + 3]) u[k + 3] = BX[gi * 6 + k + 3];
        }
        const p = u[3] - u[0], r = u[4] - u[1], v = u[5] - u[2];
        return p * r + r * v + v * p;
      };
      for (let i = n - 1; i > 0; i--) ra[i] = add(q[i]) * (n - i);
      u[0] = u[1] = u[2] = 1e9; u[3] = u[4] = u[5] = -1e9;
      for (let i = 1; i < n; i++) {
        const cst = add(q[i - 1]) * i + ra[i];
        if (cst < bc) { bc = cst; bk = i; bs = q; }
      }
    }
    for (let i = 0; i < n; i++) valid[lo + i] = bs[i];
    const mid = lo + bk;
    left[id] = build(lo, mid);
    right[id] = build(mid, hi);
    return id;
  };
  return {box, left, right, grp, root: m > 0 ? build(0, m) : -1, p0, p1};
};

/** dò gần trước xa sau: tới lá thì dò tia ngay, trúng thì rút ngắn tmax để bỏ mọi hộp phía sau */
const traceBVH = (D: Float64Array, OB: Float64Array, BR: Float64Array, bvh: GBVH, Gs: G[], ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, tmin: number, tmax: number, sk0: number, sk1: number, sk2: number, hit: (gx: number) => number): void => {
  agN = 0;
  if (bvh.root < 0) return;
  const idx = Math.abs(dx) > 1e-12 ? 1 / dx : (dx < 0 ? -1e12 : 1e12);
  const idy = Math.abs(dy) > 1e-12 ? 1 / dy : (dy < 0 ? -1e12 : 1e12);
  const idz = Math.abs(dz) > 1e-12 ? 1 / dz : (dz < 0 ? -1e12 : 1e12);
  const axisSafe = Math.abs(dx) > 1e-9 && Math.abs(dy) > 1e-9 && Math.abs(dz) > 1e-9;
  let sp = 0, n = 0;
  BVH_STACK[sp++] = bvh.root;
  const {box, left, right, grp} = bvh;
  while (sp > 0) {
    const id = BVH_STACK[--sp], bo = id * 6;
    let bt0 = tmin, bt1 = tmax;
    let ba = (box[bo] - ox) * idx, bb = (box[bo + 3] - ox) * idx;
    if (ba < bb) { if (ba > bt0) bt0 = ba; if (bb < bt1) bt1 = bb; } else { if (bb > bt0) bt0 = bb; if (ba < bt1) bt1 = ba; }
    if (bt0 >= bt1) continue;
    ba = (box[bo + 1] - oy) * idy; bb = (box[bo + 4] - oy) * idy;
    if (ba < bb) { if (ba > bt0) bt0 = ba; if (bb < bt1) bt1 = bb; } else { if (bb > bt0) bt0 = bb; if (ba < bt1) bt1 = ba; }
    if (bt0 >= bt1) continue;
    ba = (box[bo + 2] - oz) * idz; bb = (box[bo + 5] - oz) * idz;
    if (ba < bb) { if (ba > bt0) bt0 = ba; if (bb < bt1) bt1 = bb; } else { if (bb > bt0) bt0 = bb; if (ba < bt1) bt1 = ba; }
    if (bt0 >= bt1) continue;
    const gi = grp[id];
    if (gi >= 0) {
      if (gi === sk0 || gi === sk1 || gi === sk2) continue;
      n = 0;
      let gs = 1e9, ge = -1e9, gmaxs = -1e9;
      for (let pi = bvh.p0[id], pe = bvh.p1[id]; pi < pe; pi++) {
        const o = pi * 15;
        const cx = OB[o] - ox, cy = OB[o + 1] - oy, cz = OB[o + 2] - oz;
        const tc = cx * dx + cy * dy + cz * dz;
        const rs = BR[pi];
        if (cx * cx + cy * cy + cz * cz - tc * tc > rs * rs || tc < tmin - rs || tc > tmax + rs) continue;
        let t0 = tmin, t1 = tmax;
        if (D[pi * ST] === ABOX && axisSafe) {
          let a = (cx - OB[o + 12]) / dx, b = (cx + OB[o + 12]) / dx;
          if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
          if (t0 >= t1) continue;
          a = (cy - OB[o + 13]) / dy; b = (cy + OB[o + 13]) / dy;
          if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
          if (t0 >= t1) continue;
          a = (cz - OB[o + 14]) / dz; b = (cz + OB[o + 14]) / dz;
          if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
        } else {
          let e = cx * OB[o + 3] + cy * OB[o + 4] + cz * OB[o + 5], f = dx * OB[o + 3] + dy * OB[o + 4] + dz * OB[o + 5], h = OB[o + 12];
          if (f > 1e-9 || f < -1e-9) {
            const a = (e - h) / f, b = (e + h) / f;
            if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
          } else if (e > h || e < -h) continue;
          if (t0 >= t1) continue;
          e = cx * OB[o + 6] + cy * OB[o + 7] + cz * OB[o + 8]; f = dx * OB[o + 6] + dy * OB[o + 7] + dz * OB[o + 8]; h = OB[o + 13];
          if (f > 1e-9 || f < -1e-9) {
            const a = (e - h) / f, b = (e + h) / f;
            if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
          } else if (e > h || e < -h) continue;
          if (t0 >= t1) continue;
          e = cx * OB[o + 9] + cy * OB[o + 10] + cz * OB[o + 11]; f = dx * OB[o + 9] + dy * OB[o + 10] + dz * OB[o + 11]; h = OB[o + 14];
          if (f > 1e-9 || f < -1e-9) {
            const a = (e - h) / f, b = (e + h) / f;
            if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
          } else if (e > h || e < -h) continue;
        }
        if (t0 >= t1 || n >= 8191) continue;
        aP[n] = pi; aS[n] = t0; aE[n] = t1;
        if (D[pi * ST + 2] === 0) { if (t0 < gs) gs = t0; if (t0 > gmaxs) gmaxs = t0; if (t1 > ge) ge = t1; } // khối khoét không tự có bề mặt
        n++;
      }
      if (n > 0 && ge > 0) {
        agId[0] = gi; agI0[0] = 0; agI1[0] = n; agS[0] = gs; agE[0] = ge; agMaxS[0] = gmaxs;
        const th = hit(0);
        if (th < tmax) tmax = th;
      }
    } else {
      const lf = left[id], rt = right[id], lo = lf * 6, ro = rt * 6;
      const df = (box[lo] + box[lo + 3] - box[ro] - box[ro + 3]) * dx + (box[lo + 1] + box[lo + 4] - box[ro + 1] - box[ro + 4]) * dy + (box[lo + 2] + box[lo + 5] - box[ro + 2] - box[ro + 5]) * dz;
      if (df > 0) { BVH_STACK[sp++] = lf; BVH_STACK[sp++] = rt; } else { BVH_STACK[sp++] = rt; BVH_STACK[sp++] = lf; }
    }
  }
};

/** bóng mềm qua BVH nhóm: hộp nở theo hình nón nửa tối (hẹp dần khi điểm đã tối), dò ngay tại lá, tối hẳn thì dừng */
const shadowBVH = (D: Float64Array, B: Float64Array, PF: Float64Array, OB: Float64Array, BR: Float64Array, bvh: GBVH, Gs: G[], ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, tmin: number, tmax: number, K: number, res: number, li = -1): number => {
  if (bvh.root < 0) return res;
  const hint = li >= 0 ? SHH[li] : -1; let tried = false;
  let pk = Math.min(0.09, res / K);
  const idx = Math.abs(dx) > 1e-12 ? 1 / dx : (dx < 0 ? -1e12 : 1e12);
  const idy = Math.abs(dy) > 1e-12 ? 1 / dy : (dy < 0 ? -1e12 : 1e12);
  const idz = Math.abs(dz) > 1e-12 ? 1 / dz : (dz < 0 ? -1e12 : 1e12);
  const axisSafe = Math.abs(dx) > 1e-9 && Math.abs(dy) > 1e-9 && Math.abs(dz) > 1e-9;
  let sp = 0, n = 0;
  BVH_STACK[sp++] = bvh.root;
  if (hint >= 0) BVH_STACK[sp++] = hint;
  const {box, left, right, grp} = bvh;
  while (sp > 0) {
    const id = BVH_STACK[--sp], bo = id * 6;
    if (id === hint) { if (tried) continue; tried = true; }
    // nút ở xa nhất theo hướng tia: góc hộp có tích vô hướng lớn nhất
    const tFar = ((dx > 0 ? box[bo + 3] : box[bo]) - ox) * dx + ((dy > 0 ? box[bo + 4] : box[bo + 1]) - oy) * dy + ((dz > 0 ? box[bo + 5] : box[bo + 2]) - oz) * dz;
    const gex = 0.02 + (tFar > 0 ? (tFar < SH_T ? tFar : SH_T) * pk : 0);
    let bt0 = tmin, bt1 = tmax;
    let ba = (box[bo] - gex - ox) * idx, bb = (box[bo + 3] + gex - ox) * idx;
    if (ba < bb) { if (ba > bt0) bt0 = ba; if (bb < bt1) bt1 = bb; } else { if (bb > bt0) bt0 = bb; if (ba < bt1) bt1 = ba; }
    if (bt0 >= bt1) continue;
    ba = (box[bo + 1] - gex - oy) * idy; bb = (box[bo + 4] + gex - oy) * idy;
    if (ba < bb) { if (ba > bt0) bt0 = ba; if (bb < bt1) bt1 = bb; } else { if (bb > bt0) bt0 = bb; if (ba < bt1) bt1 = ba; }
    if (bt0 >= bt1) continue;
    ba = (box[bo + 2] - gex - oz) * idz; bb = (box[bo + 5] + gex - oz) * idz;
    if (ba < bb) { if (ba > bt0) bt0 = ba; if (bb < bt1) bt1 = bb; } else { if (bb > bt0) bt0 = bb; if (ba < bt1) bt1 = ba; }
    if (bt0 >= bt1) continue;
    const gi = grp[id];
    if (gi >= 0) {
      const g = Gs[gi];
      n = 0;
      let gs = 1e9, ge = -1e9, gmaxs = -1e9;
      for (let pi = bvh.p0[id], pe = bvh.p1[id]; pi < pe; pi++) {
        const o = pi * 15;
        const cx = OB[o] - ox, cy = OB[o + 1] - oy, cz = OB[o + 2] - oz;
        const tc = cx * dx + cy * dy + cz * dz;
        const ex = tc > 0 ? 0.02 + (tc < SH_T ? tc : SH_T) * pk : 0.02;
        const rs = BR[pi] + ex;
        if (cx * cx + cy * cy + cz * cz - tc * tc > rs * rs || tc < tmin - rs || tc > tmax + rs) continue;
        let t0 = tmin, t1 = tmax;
        if (D[pi * ST] === ABOX && axisSafe) {
          let a = (cx - OB[o + 12] - ex) / dx, b = (cx + OB[o + 12] + ex) / dx;
          if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
          if (t0 >= t1) continue;
          a = (cy - OB[o + 13] - ex) / dy; b = (cy + OB[o + 13] + ex) / dy;
          if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
          if (t0 >= t1) continue;
          a = (cz - OB[o + 14] - ex) / dz; b = (cz + OB[o + 14] + ex) / dz;
          if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
        } else {
          let e = cx * OB[o + 3] + cy * OB[o + 4] + cz * OB[o + 5], f = dx * OB[o + 3] + dy * OB[o + 4] + dz * OB[o + 5], h = OB[o + 12] + ex;
          if (f > 1e-9 || f < -1e-9) {
            const a = (e - h) / f, b = (e + h) / f;
            if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
          } else if (e > h || e < -h) continue;
          if (t0 >= t1) continue;
          e = cx * OB[o + 6] + cy * OB[o + 7] + cz * OB[o + 8]; f = dx * OB[o + 6] + dy * OB[o + 7] + dz * OB[o + 8]; h = OB[o + 13] + ex;
          if (f > 1e-9 || f < -1e-9) {
            const a = (e - h) / f, b = (e + h) / f;
            if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
          } else if (e > h || e < -h) continue;
          if (t0 >= t1) continue;
          e = cx * OB[o + 9] + cy * OB[o + 10] + cz * OB[o + 11]; f = dx * OB[o + 9] + dy * OB[o + 10] + dz * OB[o + 11]; h = OB[o + 14] + ex;
          if (f > 1e-9 || f < -1e-9) {
            const a = (e - h) / f, b = (e + h) / f;
            if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
          } else if (e > h || e < -h) continue;
        }
        if (t0 >= t1 || n >= 8191) continue;
        aP[n] = pi; aS[n] = t0; aE[n] = t1;
        if (D[pi * ST + 2] === 0) { if (t0 < gs) gs = t0; if (t0 > gmaxs) gmaxs = t0; if (t1 > ge) ge = t1; } // khối khoét không tự có bề mặt
        n++;
      }
      if (n > 0 && ge > 0) {
        agI0[0] = 0; agI1[0] = n; agS[0] = gs; agE[0] = ge;
        res = shadeGroup(D, B, PF, g, 0, K, res, ox, oy, oz, dx, dy, dz);
        if (res < 0.01) { if (li >= 0) SHH[li] = id; return 0; }
        pk = Math.min(0.09, res / K);
      }
    } else {
      const lf = left[id], rt = right[id], lo = lf * 6, ro = rt * 6;
      const df = (box[lo] + box[lo + 3] - box[ro] - box[ro + 3]) * dx + (box[lo + 1] + box[lo + 4] - box[ro + 1] - box[ro + 4]) * dy + (box[lo + 2] + box[lo + 5] - box[ro + 2] - box[ro + 5]) * dz;
      if (df > 0) { BVH_STACK[sp++] = lf; BVH_STACK[sp++] = rt; } else { BVH_STACK[sp++] = rt; BVH_STACK[sp++] = lf; }
    }
  }
  return res;
};

/** lưới hướng quanh đèn (bát diện n×n): mỗi ô giữ danh sách khối có thể che đèn */
type Octa = {n: number; c: Float64Array; r: Float64Array; cr: Float64Array; sr: Float64Array};
const OCT = new Map<number, Octa>();
const octDir = (u: number, v: number): V3 => {
  const x0 = u * 2 - 1, y0 = v * 2 - 1, z = 1 - Math.abs(x0) - Math.abs(y0);
  let x = x0, y = y0;
  if (z < 0) {
    x = (1 - Math.abs(y0)) * (x0 < 0 ? -1 : 1);
    y = (1 - Math.abs(x0)) * (y0 < 0 ? -1 : 1);
  }
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
const octa = (n: number): Octa => {
  let o = OCT.get(n);
  if (!o) {
    const n2 = n * n;
    o = {n, c: new Float64Array(n2 * 3), r: new Float64Array(n2), cr: new Float64Array(n2), sr: new Float64Array(n2)};
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const d = octDir((i + 0.5) / n, (j + 0.5) / n), q = j * n + i;
        o.c.set(d, q * 3);
        let m = 1;
        for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0], [0.5, 1], [0, 0.5], [1, 0.5]]) m = Math.min(m, dot3(d, octDir((i + a) / n, (j + b) / n)));
        const r = Math.acos(Math.max(-1, m)) + 0.004;
        o.r[q] = r;
        o.cr[q] = Math.cos(r);
        o.sr[q] = Math.sin(r);
      }
    OCT.set(n, o);
  }
  return o;
};

/* ═════════════ MÃ HOÁ BMP 24-BIT & BỘ ĐỆM LƯỚI THÍCH ỨNG 2D (CHỈ DÙNG CHO CRISP PREVIEW STUDIO) ═════════════ */
const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_BYTES = new Uint8Array(64);
for (let i = 0; i < 64; i++) B64_BYTES[i] = B64_CHARS.charCodeAt(i);
const ASCII_DEC = typeof TextDecoder !== 'undefined' ? new TextDecoder('ascii') : null;
let _bmpBuf = new Uint8Array(0);
let _b64Buf = new Uint8Array(0);
let _pvCap = 0;
let _pvVis = new Uint32Array(0);
let _pvId = new Int32Array(0);
let _pvR = new Uint8Array(0);
let _pvG = new Uint8Array(0);
let _pvB = new Uint8Array(0);
let _pvGen = 1;

const ensurePreviewBufs = (n: number) => {
  if (_pvCap < n) {
    _pvCap = n;
    _pvVis = new Uint32Array(n);
    _pvId = new Int32Array(n);
    _pvR = new Uint8Array(n);
    _pvG = new Uint8Array(n);
    _pvB = new Uint8Array(n);
  }
  _pvGen++;
  if (_pvGen >= 0xfffffffe) {
    _pvVis.fill(0);
    _pvGen = 1;
  }
};

const allocBmp = (w: number, h: number): {buf: Uint8Array; stride: number; size: number} => {
  const stride = (w * 3 + 3) & ~3;
  const imgSize = stride * h;
  const size = 54 + imgSize;
  if (_bmpBuf.length < size) _bmpBuf = new Uint8Array(size);
  const b = _bmpBuf;
  b.fill(0, 0, 54);
  b[0] = 0x42; b[1] = 0x4d;
  b[2] = size & 255; b[3] = (size >>> 8) & 255; b[4] = (size >>> 16) & 255; b[5] = (size >>> 24) & 255;
  b[10] = 54; b[14] = 40;
  b[18] = w & 255; b[19] = (w >>> 8) & 255; b[20] = (w >>> 16) & 255; b[21] = (w >>> 24) & 255;
  b[22] = h & 255; b[23] = (h >>> 8) & 255; b[24] = (h >>> 16) & 255; b[25] = (h >>> 24) & 255;
  b[26] = 1; b[28] = 24;
  b[34] = imgSize & 255; b[35] = (imgSize >>> 8) & 255; b[36] = (imgSize >>> 16) & 255; b[37] = (imgSize >>> 24) & 255;
  return {buf: b, stride, size};
};

/** BMP 8 bit thang xám (hàng dưới lên) → data URI; dùng làm mặt nạ độ phủ của lớp dán */
const grayBmpUri = (w: number, h: number, at: (x: number, y: number) => number): string => {
  const stride = (w + 3) & ~3, off = 54 + 1024, size = off + stride * h, b = new Uint8Array(size), v = new DataView(b.buffer);
  b[0] = 66; b[1] = 77; v.setUint32(2, size, true); v.setUint32(10, off, true); v.setUint32(14, 40, true); v.setInt32(18, w, true); v.setInt32(22, h, true);
  v.setUint16(26, 1, true); v.setUint16(28, 8, true); v.setUint32(34, stride * h, true); v.setUint32(46, 256, true);
  for (let i = 0; i < 256; i++) { b[54 + i * 4] = b[55 + i * 4] = b[56 + i * 4] = i; }
  for (let y = 0; y < h; y++) for (let x = 0, o = off + (h - 1 - y) * stride; x < w; x++) b[o + x] = at(x, y);
  return encodeBmpDataUri(b, size);
};
const encodeBmpDataUri = (src: Uint8Array, len: number): string => {
  const outLen = Math.ceil(len / 3) * 4;
  if (_b64Buf.length < outLen) _b64Buf = new Uint8Array(outLen);
  const dst = _b64Buf;
  let si = 0, di = 0;
  const lim = len - (len % 3);
  while (si < lim) {
    const n = (src[si++] << 16) | (src[si++] << 8) | src[si++];
    dst[di++] = B64_BYTES[(n >>> 18) & 63];
    dst[di++] = B64_BYTES[(n >>> 12) & 63];
    dst[di++] = B64_BYTES[(n >>> 6) & 63];
    dst[di++] = B64_BYTES[n & 63];
  }
  const rem = len - lim;
  if (rem === 1) {
    const n = src[si] << 16;
    dst[di++] = B64_BYTES[(n >>> 18) & 63];
    dst[di++] = B64_BYTES[(n >>> 12) & 63];
    dst[di++] = 61; dst[di++] = 61;
  } else if (rem === 2) {
    const n = (src[si++] << 16) | (src[si] << 8);
    dst[di++] = B64_BYTES[(n >>> 18) & 63];
    dst[di++] = B64_BYTES[(n >>> 12) & 63];
    dst[di++] = B64_BYTES[(n >>> 6) & 63];
    dst[di++] = 61;
  }
  if (ASCII_DEC) return `data:image/bmp;base64,${ASCII_DEC.decode(dst.subarray(0, outLen))}`;
  let s = '';
  for (let i = 0; i < outLen; i += 8192) s += String.fromCharCode.apply(null, dst.subarray(i, Math.min(outLen, i + 8192)) as unknown as number[]);
  return `data:image/bmp;base64,${s}`;
};

/* ═════════════ BỘ ĐỆM + HẬU KỲ CỦA LUỒNG BMP XUẤT VIDEO ═════════════ */
const RB = {cap: 0, gen: 0, vis: new Uint32Array(0), id: new Int32Array(0), dt: new Uint8Array(0), r: new Float32Array(0), g: new Float32Array(0), b: new Float32Array(0), k: new Float32Array(0), e: new Float32Array(0), x: new Float32Array(0), y: new Float32Array(0), z: new Float32Array(0), f: new Float32Array(0), t: new Float32Array(0), ir: new Float32Array(0), ig: new Float32Array(0), ib: new Float32Array(0), it: new Float32Array(0), l: new Float32Array(0), c: new Float32Array(0), ao: new Float32Array(0), s0: new Float32Array(0), s1: new Float32Array(0)};
const ensureRB = (n: number) => {
  if (RB.cap >= n) return;
  RB.cap = n; RB.gen = 0;
  RB.vis = new Uint32Array(n); RB.id = new Int32Array(n); RB.dt = new Uint8Array(n);
  for (const k of ['r', 'g', 'b', 'k', 'e', 'x', 'y', 'z', 'f', 't', 'ir', 'ig', 'ib', 'it', 'l', 'c', 'ao', 's0', 's1'] as const) RB[k] = new Float32Array(n);
};
/** đĩa lấy mẫu xoắn ốc góc vàng */
const DISK = Array.from({length: 22}, (_, i) => { const r = Math.sqrt((i + 0.6) / 22), a = i * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r, r] as const; });
/** độ sâu trường ảnh thật tính trên ảnh dò tia: nét ở z, mờ dần theo |1/z − 1/zf|; vật gần sắc nét không bị nền loang vào */
const dofBlur = (w: number, h: number, d: {z: number; k: number; max?: number; near?: number}, px: number) => {
  const {ir, ig, ib, it, c, r, g, b} = RB, mx = (d.max ?? 5) * px, zf = d.z;
  for (let i = 0; i < w * h; i++) {
    const q = it[i] > zf ? 1 / zf - 1 / it[i] : (1 / it[i] - 1 / zf) * (d.near ?? 0.35);
    c[i] = Math.min(mx, Math.max(0, q * zf * d.k * px - 0.35));
    r[i] = ir[i]; g[i] = ig[i]; b[i] = ib[i];
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, R = c[i];
    if (R < 0.5) continue;
    let sr = r[i], sg = g[i], sb = b[i], sw = 1;
    for (let j = 0; j < 22; j++) {
      const D = DISK[j], X = Math.round(x + D[0] * R), Y = Math.round(y + D[1] * R);
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const q = Y * w + X, m = it[q] >= it[i] - 0.25 ? 1 : Math.min(1, c[q] / Math.max(0.5, D[2] * R));
      if (m <= 0.02) continue;
      sr += r[q] * m; sg += g[q] * m; sb += b[q] * m; sw += m;
    }
    ir[i] = sr / sw; ig[i] = sg / sw; ib[i] = sb / sw;
  }
};
/** quầng sáng nhẹ quanh nguồn sáng thật (đèn, cửa sổ, màn hình): thu nhỏ 1/8, làm mềm 2 lượt, cộng lại */
let _blA = new Float32Array(0), _blB = new Float32Array(0);
const bloomAdd = (w: number, h: number, o: {k: number; th?: number}) => {
  const S8 = 8, bw = Math.ceil(w / S8) + 1, bh = Math.ceil(h / S8) + 1, n = bw * bh * 3, th = o.th ?? 190, {ir, ig, ib} = RB;
  if (_blA.length < n) { _blA = new Float32Array(n); _blB = new Float32Array(n); }
  const A = _blA, B = _blB;
  A.fill(0, 0, n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, m = Math.max(ir[i], ig[i], ib[i]);
    if (m <= th) continue;
    const k = (m - th) / m / (S8 * S8), q = ((y >> 3) * bw + (x >> 3)) * 3;
    A[q] += ir[i] * k; A[q + 1] += ig[i] * k; A[q + 2] += ib[i] * k;
  }
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) for (let c = 0; c < 3; c++) {
      const q = (y * bw + x) * 3 + c, l = x > 0 ? q - 3 : q, r = x < bw - 1 ? q + 3 : q;
      B[q] = A[q] * 0.4 + (A[l] + A[r]) * 0.3;
    }
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) for (let c = 0; c < 3; c++) {
      const q = (y * bw + x) * 3 + c, u = y > 0 ? q - bw * 3 : q, d = y < bh - 1 ? q + bw * 3 : q;
      A[q] = B[q] * 0.4 + (B[u] + B[d]) * 0.3;
    }
  }
  for (let y = 0; y < h; y++) {
    const fy = Math.max(0, y / S8 - 0.5), y0 = Math.floor(fy), v = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.max(0, x / S8 - 0.5), x0 = Math.floor(fx), u = fx - x0, q = (y0 * bw + x0) * 3, p = q + bw * 3, i = y * w + x;
      const a = (1 - u) * (1 - v) * o.k, b = u * (1 - v) * o.k, c = (1 - u) * v * o.k, d = u * v * o.k;
      const r = A[q] * a + A[q + 3] * b + A[p] * c + A[p + 3] * d;
      if (r < 0.02 && A[q + 2] < 0.02) continue;
      ir[i] += r; ig[i] += A[q + 1] * a + A[q + 4] * b + A[p + 1] * c + A[p + 4] * d; ib[i] += A[q + 2] * a + A[q + 5] * b + A[p + 2] * c + A[p + 5] * d;
    }
  }
};

/* ═════════════ BỘ ĐỆM KHÔNG CẤP PHÁT CHO MARK() BAO LỒI ═════════════ */
const _vx = new Float64Array(8), _vy = new Float64Array(8), _vz = new Float64Array(8);
const _px = new Float64Array(24), _py = new Float64Array(24);
const _ord = new Int32Array(24);
const _hx = new Float64Array(26), _hy = new Float64Array(26);
const EDG = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];

/* ═════════════ BỘ DỰNG ẢNH → SVG (HOẶC BMP CHO STUDIO CRISP PREVIEW) ═════════════ */
const HEX = Array.from({length: 256}, (_, i) => i.toString(16).padStart(2, '0'));
const hex3 = (r: number, g: number, b: number) => `#${HEX[r < 0 ? 0 : r > 255 ? 255 : Math.round(r)]}${HEX[g < 0 ? 0 : g > 255 ? 255 : Math.round(g)]}${HEX[b < 0 ? 0 : b > 255 ? 255 : Math.round(b)]}`;
export type RayStats = {rays: number; stops: number; ms: number; rw?: number; rh?: number; smp?: number};
export type RayOut = {defs: string; body: string; bmp?: string; bmpBox?: [number, number, number, number]; clips: Record<string, string>; /** mặt nạ độ phủ (luồng BMP): mép lớp dán mượt như mép ảnh, thay cho clipPath bậc thang */ masks?: Record<string, {uri: string; box: [number, number, number, number]}>; st: RayStats};

export const rayTrace = (S: Scn, o: {x0?: number; x1?: number; y0?: number; y1?: number; h?: number; tol?: number; uid: string; raster?: Uint8Array; q?: number; wantClips?: boolean; bmp?: boolean}): RayOut => {
  const T0 = Date.now();
  const e = S.e, c = e.c, SH2 = e.sh2 ?? 9;
  const X0 = o.x0 ?? -9, X1 = o.x1 ?? 969, Y0 = o.y0 ?? -3, Y1 = o.y1 ?? 543;
  const useBmp = LITE && !o.raster;
  /** xuất video: ảnh BMP 720×405 đủ bóng đổ, AO, độ nhám */
  const useRB = !LITE && !o.raster && Boolean(o.bmp);
  const HH = o.h ?? (useBmp ? PREVIEW_PX : useRB ? RENDER_BMP_PX : 1.5), tol = o.tol ?? 2.2;
  const TILE = 16;
  const D = Float64Array.from(S.D), B = Float64Array.from(S.B), GI = Int32Array.from(S.gi), Gs = S.g, Qs = S.q;
  const np = S.gi.length, nq = Qs.length, ng = Gs.length;
  // bán kính nghịch đảo cho ELL/AELL trong Crisp Preview + hệ số Lipschitz chuẩn từng khối PF cho bản xuất MP4
  const IR = LITE ? new Float64Array(np * 3) : null;
  const PF = LITE ? null : new Float64Array(np);
  for (let i = 0; i < np; i++) {
    const o0 = i * ST, t0 = D[o0];
    if (t0 === ELL || t0 === AELL) {
      const r0 = D[o0 + 16], r1 = D[o0 + 17], r2 = D[o0 + 18];
      if (IR) { IR[i * 3] = 1 / r0; IR[i * 3 + 1] = 1 / r1; IR[i * 3 + 2] = 1 / r2; }
      if (PF) {
        const rMn = Math.min(r0, r1, r2), rMx = Math.max(r0, r1, r2);
        PF[i] = rMn > 1e-6 ? rMx / rMn : 0;
      }
    } else if (PF) {
      if (t0 === TOR) PF[i] = D[o0 + 18] === 1 ? 1 : 0;
      else if (t0 === CYL) PF[i] = D[o0 + 17] === D[o0 + 18] ? 1 : 0;
      else PF[i] = 1;
    }
  }
  // máy quay
  const ex = c.X, ey = c.Y, ez = c.Z, F = c.F, CX = c.cx ?? 480, CY = c.cy ?? 270;
  const a = hView(c, ex + 1, ey, ez), b = hView(c, ex, ey + 1, ez), d0 = hView(c, ex, ey, ez + 1);
  const Rx = a[0], Ry = b[0], Rz = d0[0], Ux = a[1], Uy = b[1], Uz = d0[1], Wx = a[2], Wy = b[2], Wz = d0[2];
  // chia ô màn hình
  const NX = Math.ceil((X1 - X0) / TILE), NY = Math.ceil((Y1 - Y0) / TILE);
  const TL: Lst[] = Array.from({length: NX * NY}, newL);
  const TL_FINE = LITE || useRB ? new Uint8Array(NX * NY) : null;
  const TA: Lst[] = LITE ? [] : Array.from({length: NX * NY}, newL);
  const TQ: number[][] = Array.from({length: NX * NY}, () => []);
  const ALL_Q = Array.from({length: nq}, (_, i) => i);

  // hộp định hướng bao khối i + AABB từng nhóm
  const OB = new Float64Array(np * 15), BR = new Float64Array(np);
  const SEQ = new Int32Array(np);
  for (let i = 0; i < np; i++) SEQ[i] = i;
  const GA_OB = new Float64Array(ng * 6), GA_SDF = new Float64Array(ng * 6);
  for (let gi = 0; gi < ng; gi++) {
    const go = gi * 6;
    GA_OB[go] = GA_OB[go + 1] = GA_OB[go + 2] = 1e9;
    GA_OB[go + 3] = GA_OB[go + 4] = GA_OB[go + 5] = -1e9;
    GA_SDF[go] = GA_SDF[go + 1] = GA_SDF[go + 2] = 1e9;
    GA_SDF[go + 3] = GA_SDF[go + 4] = GA_SDF[go + 5] = -1e9;
  }

  const NZ = 0.045;
  const markOB = (o15: number, exPad: number, fn: (q: number) => void) => {
    const c0x = OB[o15], c0y = OB[o15 + 1], c0z = OB[o15 + 2];
    const a0x = OB[o15 + 3], a0y = OB[o15 + 4], a0z = OB[o15 + 5];
    const a1x = OB[o15 + 6], a1y = OB[o15 + 7], a1z = OB[o15 + 8];
    const a2x = OB[o15 + 9], a2y = OB[o15 + 10], a2z = OB[o15 + 11];
    const h0 = OB[o15 + 12] + exPad, h1 = OB[o15 + 13] + exPad, h2 = OB[o15 + 14] + exPad;
    let np0 = 0, anyFront = false;
    for (let k = 0; k < 8; k++) {
      const s0 = k & 1 ? h0 : -h0, s1 = k & 2 ? h1 : -h1, s2 = k & 4 ? h2 : -h2;
      const wx = c0x + a0x * s0 + a1x * s1 + a2x * s2 - ex;
      const wy = c0y + a0y * s0 + a1y * s1 + a2y * s2 - ey;
      const wz = c0z + a0z * s0 + a1z * s1 + a2z * s2 - ez;
      const vx = wx * Rx + wy * Ry + wz * Rz;
      const vy = wx * Ux + wy * Uy + wz * Uz;
      const vz = wx * Wx + wy * Wy + wz * Wz;
      _vx[k] = vx; _vy[k] = vy; _vz[k] = vz;
      if (vz >= NZ) {
        anyFront = true;
        _px[np0] = CX + (F * vx) / vz;
        _py[np0] = CY - (F * vy) / vz;
        np0++;
      }
    }
    if (!anyFront) return;
    if (np0 < 8) {
      for (let k = 0; k < 24; k += 2) {
        const ia = EDG[k], ib = EDG[k + 1];
        const za = _vz[ia], zb = _vz[ib];
        if ((za < NZ) === (zb < NZ)) continue;
        const t = (NZ - za) / (zb - za);
        _px[np0] = CX + (F * (_vx[ia] + (_vx[ib] - _vx[ia]) * t)) / NZ;
        _py[np0] = CY - (F * (_vy[ia] + (_vy[ib] - _vy[ia]) * t)) / NZ;
        np0++;
      }
    }
    if (np0 < 3) return;
    let mx = 1e9, Mx = -1e9, my = 1e9, My = -1e9;
    for (let k = 0; k < np0; k++) {
      const px = _px[k], py = _py[k];
      if (px < mx) mx = px; if (px > Mx) Mx = px;
      if (py < my) my = py; if (py > My) My = py;
    }
    if (Mx < X0 || mx > X1 || My < Y0 || my > Y1) return;
    const i0 = Math.max(0, Math.floor((mx - X0) / TILE)), i1 = Math.min(NX - 1, Math.floor((Mx - X0) / TILE));
    const j0 = Math.max(0, Math.floor((my - Y0) / TILE)), j1 = Math.min(NY - 1, Math.floor((My - Y0) / TILE));
    for (let k = 0; k < np0; k++) _ord[k] = k;
    for (let k = 1; k < np0; k++) {
      const idx = _ord[k], px = _px[idx], py = _py[idx];
      let j = k - 1;
      while (j >= 0 && (_px[_ord[j]] > px || (_px[_ord[j]] === px && _py[_ord[j]] > py))) {
        _ord[j + 1] = _ord[j];
        j--;
      }
      _ord[j + 1] = idx;
    }
    let hn = 0;
    for (let k = 0; k < np0; k++) {
      const idx = _ord[k], wx = _px[idx], wy = _py[idx];
      while (hn > 1 && (_hx[hn - 1] - _hx[hn - 2]) * (wy - _hy[hn - 2]) - (_hy[hn - 1] - _hy[hn - 2]) * (wx - _hx[hn - 2]) <= 0) hn--;
      _hx[hn] = wx; _hy[hn] = wy; hn++;
    }
    const loN = hn;
    for (let k = np0 - 2; k >= 0; k--) {
      const idx = _ord[k], wx = _px[idx], wy = _py[idx];
      while (hn > loN && (_hx[hn - 1] - _hx[hn - 2]) * (wy - _hy[hn - 2]) - (_hy[hn - 1] - _hy[hn - 2]) * (wx - _hx[hn - 2]) <= 0) hn--;
      _hx[hn] = wx; _hy[hn] = wy; hn++;
    }
    hn--;
    if (hn < 3) {
      for (let j = j0; j <= j1; j++) for (let m = i0; m <= i1; m++) fn(j * NX + m);
      return;
    }
    for (let j = j0; j <= j1; j++)
      for (let m = i0; m <= i1; m++) {
        const x0 = X0 + m * TILE, y0 = Y0 + j * TILE;
        let out = false;
        for (let k = 0; k < hn; k++) {
          const kn = k + 1 < hn ? k + 1 : 0;
          const ax = _hx[k], ay = _hy[k];
          const ex0 = _hx[kn] - ax, ey0 = _hy[kn] - ay;
          const xx = ey0 < 0 ? x0 + TILE : x0, yy = ex0 > 0 ? y0 + TILE : y0;
          if (ex0 * (yy - ay) - ey0 * (xx - ax) < 0) { out = true; break; }
        }
        if (!out) fn(j * NX + m);
      }
  };

  for (let i = 0; i < np; i++) {
    const gi = GI[i], g = Gs[gi], o = i * ST, t = D[o], o15 = i * 15;
    const cx = B[i * 4], cy = B[i * 4 + 1], cz = B[i * 4 + 2];
    const p0 = D[o + 1] * 0.95 + (g.dz ? g.dzA : 0) + 0.002;
    let a0x: number, a0y: number, a0z: number, a1x: number, a1y: number, a1z: number, a2x: number, a2y: number, a2z: number, h0: number, h1: number, h2: number;
    if (t === ELL || t === AELL || t === BOX || t === ABOX) {
      const rr = t === ELL || t === AELL ? 0 : D[o + 19];
      a0x = D[o + 7]; a0y = D[o + 8]; a0z = D[o + 9];
      a1x = D[o + 10]; a1y = D[o + 11]; a1z = D[o + 12];
      a2x = D[o + 13]; a2y = D[o + 14]; a2z = D[o + 15];
      h0 = D[o + 16] + rr; h1 = D[o + 17] + rr; h2 = D[o + 18] + rr;
    } else {
      let ax: number, ay: number, az: number, hh: number, rr: number;
      if (t === CAP) {
        const L = Math.hypot(D[o + 7], D[o + 8], D[o + 9]);
        if (L > 1e-6) { ax = D[o + 7] / L; ay = D[o + 8] / L; az = D[o + 9] / L; }
        else { ax = 0; ay = 1; az = 0; }
        rr = Math.max(D[o + 16], D[o + 17]);
        hh = L / 2 + rr;
      } else {
        ax = D[o + 10]; ay = D[o + 11]; az = D[o + 12];
        if (t === TOR) {
          rr = D[o + 16] + D[o + 17];
          hh = D[o + 17] * Math.max(1, D[o + 18]);
        } else {
          rr = Math.max(D[o + 17], D[o + 18]);
          hh = D[o + 16];
        }
      }
      let px0: number, py0: number, pz0: number;
      if (Math.abs(ay) < 0.9) { px0 = -az; py0 = 0; pz0 = ax; }
      else { px0 = 0; py0 = az; pz0 = -ay; }
      const pl = Math.hypot(px0, py0, pz0) || 1;
      a0x = px0 / pl; a0y = py0 / pl; a0z = pz0 / pl;
      a1x = ax; a1y = ay; a1z = az;
      a2x = a0y * az - a0z * ay; a2y = a0z * ax - a0x * az; a2z = a0x * ay - a0y * ax;
      h0 = rr; h1 = hh; h2 = rr;
    }
    const ph0 = h0 + p0, ph1 = h1 + p0, ph2 = h2 + p0;
    OB[o15] = cx; OB[o15 + 1] = cy; OB[o15 + 2] = cz;
    OB[o15 + 3] = a0x; OB[o15 + 4] = a0y; OB[o15 + 5] = a0z;
    OB[o15 + 6] = a1x; OB[o15 + 7] = a1y; OB[o15 + 8] = a1z;
    OB[o15 + 9] = a2x; OB[o15 + 10] = a2y; OB[o15 + 11] = a2z;
    OB[o15 + 12] = ph0; OB[o15 + 13] = ph1; OB[o15 + 14] = ph2;
    BR[i] = t === ELL || t === AELL || t === CAP ? B[i * 4 + 3] + p0 : Math.hypot(ph0, ph1, ph2);

    const go = gi * 6;
    const exW = Math.abs(a0x) * ph0 + Math.abs(a1x) * ph1 + Math.abs(a2x) * ph2;
    const eyW = Math.abs(a0y) * ph0 + Math.abs(a1y) * ph1 + Math.abs(a2y) * ph2;
    const ezW = Math.abs(a0z) * ph0 + Math.abs(a1z) * ph1 + Math.abs(a2z) * ph2;
    if (D[o + 2] === 0) {
      if (cx - exW < GA_OB[go]) GA_OB[go] = cx - exW;
      if (cy - eyW < GA_OB[go + 1]) GA_OB[go + 1] = cy - eyW;
      if (cz - ezW < GA_OB[go + 2]) GA_OB[go + 2] = cz - ezW;
      if (cx + exW > GA_OB[go + 3]) GA_OB[go + 3] = cx + exW;
      if (cy + eyW > GA_OB[go + 4]) GA_OB[go + 4] = cy + eyW;
      if (cz + ezW > GA_OB[go + 5]) GA_OB[go + 5] = cz + ezW;
    }
    if (D[o + 2] === 0) {
      // đệm g.maxK (thay vì chỉ D[o+1]) để bao kín 100 % vùng hoà mềm liên khối
      const sp = g.maxK + (g.dz ? g.dzA : 0);
      const sxW = Math.abs(a0x) * h0 + Math.abs(a1x) * h1 + Math.abs(a2x) * h2 + sp;
      const syW = Math.abs(a0y) * h0 + Math.abs(a1y) * h1 + Math.abs(a2y) * h2 + sp;
      const szW = Math.abs(a0z) * h0 + Math.abs(a1z) * h1 + Math.abs(a2z) * h2 + sp;
      if (cx - sxW < GA_SDF[go]) GA_SDF[go] = cx - sxW;
      if (cy - syW < GA_SDF[go + 1]) GA_SDF[go + 1] = cy - syW;
      if (cz - szW < GA_SDF[go + 2]) GA_SDF[go + 2] = cz - szW;
      if (cx + sxW > GA_SDF[go + 3]) GA_SDF[go + 3] = cx + sxW;
      if (cy + syW > GA_SDF[go + 4]) GA_SDF[go + 4] = cy + syW;
      if (cz + szW > GA_SDF[go + 5]) GA_SDF[go + 5] = cz + szW;
    }

    let isFine = false;
    if (LITE) {
      const qx = cx - ex, qy = cy - ey, qz = cz - ez;
      const vx = qx * Rx + qy * Ry + qz * Rz, vy = qx * Ux + qy * Uy + qz * Uz, vz = qx * Wx + qy * Wy + qz * Wz;
      const R = B[i * 4 + 3] + p0;
      if (vz < -R) continue;
      // chỉ chi tiết gần (< 2,8 m: mặt, mắt, ngón tay, vòng, thú nhồi bông gần) mới khởi điểm 4×4; đồ nền/kệ ở xa khởi điểm 8×8
      isFine = TL_FINE !== null && BR[i] <= 0.2 && vz < 2.8;
      if (vz > R + 0.12) {
        const pr = (F * R) / (vz - R);
        if (pr < 0.85) continue;
        if (pr < TILE * 2.2) {
          const sx = CX + (F * vx) / vz, sy = CY - (F * vy) / vz;
          if (sx + pr < X0 || sx - pr > X1 || sy + pr < Y0 || sy - pr > Y1) continue;
          const i0 = Math.max(0, Math.floor((sx - pr - X0) / TILE)), i1 = Math.min(NX - 1, Math.floor((sx + pr - X0) / TILE));
          const j0 = Math.max(0, Math.floor((sy - pr - Y0) / TILE)), j1 = Math.min(NY - 1, Math.floor((sy + pr - Y0) / TILE));
          for (let j = j0; j <= j1; j++)
            for (let m = i0; m <= i1; m++) {
              const qi = j * NX + m;
              pushL(TL[qi], i, gi);
              if (isFine) TL_FINE![qi] = 1;
            }
          continue;
        }
      }
    } else if (useRB) {
      // ô có nét mảnh (ngón tay, gọng kính, dây, chốt) khởi điểm lưới 2×2 nên không sót
      const vz = (cx - ex) * Wx + (cy - ey) * Wy + (cz - ez) * Wz, m = Math.min(h0, h1, h2);
      if (vz > 0.05) {
        const pr = (F * m) / vz;
        // khối nhỏ hơn 1/4 điểm ảnh ở xa: bỏ hẳn, không tốn tia
        if ((F * Math.max(h0, h1, h2)) / vz < 0.3) continue;
        isFine = pr < 3.2 && (F * Math.max(h0, h1, h2)) / vz > 1.2;
      }
    }
    markOB(o15, 0, (q) => {
      pushL(TL[q], i, gi);
      if (isFine) TL_FINE![q] = 1;
    });
    if (g.ao > 0 && !LITE) markOB(o15, 0.13 * g.ao - p0 * 0.6, (q) => pushL(TA[q], i, gi));
  }

  for (let gi = 0; gi < ng; gi++) {
    const g = Gs[gi];
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9, c0 = 1e9, c1 = -1e9;
    for (let i = g.i0; i < g.i1; i++) {
      if (D[i * ST + 2]) continue;
      const R = B[i * 4 + 3] + D[i * ST + 1] * 0.25;
      a0 = Math.min(a0, B[i * 4] - R); a1 = Math.max(a1, B[i * 4] + R);
      b0 = Math.min(b0, B[i * 4 + 1] - R); b1 = Math.max(b1, B[i * 4 + 1] + R);
      c0 = Math.min(c0, B[i * 4 + 2] - R); c1 = Math.max(c1, B[i * 4 + 2] + R);
    }
    g.cx = (a0 + a1) / 2; g.cy = (b0 + b1) / 2; g.cz = (c0 + c1) / 2;
    g.R = Math.hypot(a1 - a0, b1 - b0, c1 - c0) / 2 + (g.dz ? g.dzA : 0);
  }

  // chia mặt phẳng (quad) vào các ô màn hình + trải phẳng sang Float64Array QF để march() không truy cập mảng lồng nhau
  const QF = new Float64Array(nq * 15);
  const QHOLE = new Uint8Array(nq);
  const aoQIdx: number[] = [];
  const aoQBox: number[] = [];
  const qv = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < nq; i++) {
    const q = Qs[i];
    const ox0 = q.O[0], oy0 = q.O[1], oz0 = q.O[2];
    const ux0 = q.U[0], uy0 = q.U[1], uz0 = q.U[2];
    const vx0 = q.V[0], vy0 = q.V[1], vz0 = q.V[2];
    const qo = i * 15;
    QF[qo] = ox0; QF[qo + 1] = oy0; QF[qo + 2] = oz0;
    QF[qo + 3] = ux0; QF[qo + 4] = uy0; QF[qo + 5] = uz0;
    QF[qo + 6] = vx0; QF[qo + 7] = vy0; QF[qo + 8] = vz0;
    QF[qo + 9] = q.n[0]; QF[qo + 10] = q.n[1]; QF[qo + 11] = q.n[2];
    QF[qo + 12] = q.iu; QF[qo + 13] = q.iv; QF[qo + 14] = q.two ? 1 : 0;
    if (q.hole) QHOLE[i] = 1;
    const cs: [number, number, number][] = [
      [ox0, oy0, oz0],
      [ox0 + ux0, oy0 + uy0, oz0 + uz0],
      [ox0 + ux0 + vx0, oy0 + uy0 + vy0, oz0 + uz0 + vz0],
      [ox0 + vx0, oy0 + vy0, oz0 + vz0],
    ];
    let qx0 = 1e9, qy0 = 1e9, qz0 = 1e9, qx1 = -1e9, qy1 = -1e9, qz1 = -1e9;
    let npq = 0, anyF = false;
    for (let k = 0; k < 4; k++) {
      const p = cs[k];
      if (p[0] < qx0) qx0 = p[0]; if (p[0] > qx1) qx1 = p[0];
      if (p[1] < qy0) qy0 = p[1]; if (p[1] > qy1) qy1 = p[1];
      if (p[2] < qz0) qz0 = p[2]; if (p[2] > qz1) qz1 = p[2];
      const wx = p[0] - ex, wy = p[1] - ey, wz = p[2] - ez;
      const x1 = wx * Rx + wy * Ry + wz * Rz, y1 = wx * Ux + wy * Uy + wz * Uz, z1 = wx * Wx + wy * Wy + wz * Wz;
      qv[k][0] = x1; qv[k][1] = y1; qv[k][2] = z1;
      if (z1 >= NZ) {
        anyF = true;
        _px[npq] = CX + (F * x1) / z1;
        _py[npq] = CY - (F * y1) / z1;
        npq++;
      }
    }
    if (q.ao && !LITE) {
      const pad = 0.31 + 0.021 * (q.lu + q.lv);
      aoQIdx.push(i);
      aoQBox.push(qx0 - pad, qy0 - pad, qz0 - pad, qx1 + pad, qy1 + pad, qz1 + pad);
    }
    if (!anyF) continue;
    if (npq < 4) {
      for (let k = 0; k < 4; k++) {
        const A = qv[k], Bq = qv[(k + 1) & 3];
        if ((A[2] < NZ) === (Bq[2] < NZ)) continue;
        const t = (NZ - A[2]) / (Bq[2] - A[2]);
        _px[npq] = CX + (F * (A[0] + (Bq[0] - A[0]) * t)) / NZ;
        _py[npq] = CY - (F * (A[1] + (Bq[1] - A[1]) * t)) / NZ;
        npq++;
      }
    }
    if (npq < 3) continue;
    let mx = 1e9, Mx = -1e9, my = 1e9, My = -1e9;
    for (let k = 0; k < npq; k++) {
      if (_px[k] < mx) mx = _px[k]; if (_px[k] > Mx) Mx = _px[k];
      if (_py[k] < my) my = _py[k]; if (_py[k] > My) My = _py[k];
    }
    if (Mx < X0 || mx > X1 || My < Y0 || my > Y1) continue;
    const i0 = Math.max(0, Math.floor((mx - X0) / TILE)), i1 = Math.min(NX - 1, Math.floor((Mx - X0) / TILE));
    const j0 = Math.max(0, Math.floor((my - Y0) / TILE)), j1 = Math.min(NY - 1, Math.floor((My - Y0) / TILE));
    for (let j = j0; j <= j1; j++) for (let m = i0; m <= i1; m++) TQ[j * NX + m].push(i);
  }
  const nAoQ = aoQIdx.length;
  const aoQF = Float64Array.from(aoQBox);

  const FOG = hx(e.fog), fmax = e.fmax ?? 0.96, SPEC = e.spec ?? 1, AOK = e.aoK ?? 1;
  const Ls = e.L;
  const h: Hit = {x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, lx: 0, ly: 0, lz: 0, ax: 0, ay: 0, az: 0, tag: 0, fp: 0.001, u: 0, v: 0, r: 0, g: 0, b: 0, gl: 0, gp: 20, em: 0, fz: 0, ss: 0, dt: 0, gk: 0, ge: 1, ao: 1, dx: 0, dy: 0, dz: 1, rf: 0, tr: 0};
  let rays = 0, stopsN = 0;
  let gK = 0, gE = 1, gX = 0, gY = 0, gZ = 0, gF = 0.001, gT = 1e4;
  let hq = -1, hg = -1, ht = 0, hT = 0, dx = 0, dy = 0, dz = 0, zw = 1, tile = 0;
  const segOf = (L: Lst, g: number) => {
    for (let i = 0; i < L.g.length; i += 3) if (L.g[i] === g) return i;
    return 0;
  };

  let ox = ex, oy = ey, oz = ez, cL: Lst = TL[0] ?? newL(), cA: Lst = newL(), cQ: number[] = ALL_Q, useBVH = false, edgeFast = false;
  let edgeFilter = false, fg0 = -1, fg1 = -1, fg2 = -1, fg3 = -1;
  const NOL = newL();
  let bvh: GBVH | null = null;
  const sk = [-1, -1, -1];

  /** dò MỘT nhóm đang nạp ở ô gx, cập nhật điểm trúng gần nhất */
  const marchGroup = (gx: number): number => {
    const gi = agId[gx], g = Gs[gi], i0 = agI0[gx], i1 = agI1[gx];
    if (isSimple(g)) {
      for (let i = i0; i < i1; i++) {
        let t1 = aS[i];
        const pi = aP[i], o1 = pi * ST, st1 = PF![pi] === 1 && !g.dz ? 1 : 0.92, te1 = aE[i];
        for (let n = 0; n < 120 && t1 < te1 && t1 < ht; n++) {
          const x = ox + dx * t1, y = oy + dy * t1, z = oz + dz * t1;
          let d = prim(D, o1, x, y, z);
          if (g.dz && d < g.dzA * 3) d += g.dz(x, y, z);
          const eps = 0.0004 + t1 * 0.00045;
          if (d < eps) {
            const th = t1 + d - eps * 0.5;
            if (th < ht) { ht = th; hg = gi; hT = D[o1 + 3]; hq = -1; }
            break;
          }
          t1 += d * st1;
        }
      }
    } else {
      let t1 = agS[gx];
      const te1 = agE[gx];
      for (let n = 0; n < 120 && t1 < te1 && t1 < ht; n++) {
        const d = groupR(D, B, PF!, g, i0, i1, t1, ox + dx * t1, oy + dy * t1, oz + dz * t1);
        const eps = 0.0004 + t1 * 0.00045;
        if (d < eps) {
          const th = t1 + d - eps * 0.5;
          if (th < ht) { ht = th; hg = gi; hT = oT; hq = -1; }
          break;
        }
        const n1 = t1 + d * 0.92;
        t1 = n1 < oJ ? n1 : oJ + 1e-6;
      }
    }
    return ht;
  };
  const march = (tmin: number, tmax: number): number => {
    hq = -1; hg = -1; ht = tmax;
    const ql = cQ.length;
    for (let qi = 0; qi < ql; qi++) {
      const i = cQ[qi], qo = i * 15;
      const nxq = QF[qo + 9], nyq = QF[qo + 10], nzq = QF[qo + 11];
      const dn = dx * nxq + dy * nyq + dz * nzq;
      if (dn > -1e-5 && !(QF[qo + 14] !== 0 && dn > 1e-5)) continue;
      const oxq = QF[qo], oyq = QF[qo + 1], ozq = QF[qo + 2];
      const t = ((oxq - ox) * nxq + (oyq - oy) * nyq + (ozq - oz) * nzq) / dn;
      if (t < tmin || t >= ht) continue;
      const px = ox + dx * t - oxq, py = oy + dy * t - oyq, pz = oz + dz * t - ozq;
      const u = (px * QF[qo + 3] + py * QF[qo + 4] + pz * QF[qo + 5]) * QF[qo + 12];
      if (u < 0 || u > 1) continue;
      const v = (px * QF[qo + 6] + py * QF[qo + 7] + pz * QF[qo + 8]) * QF[qo + 13];
      if (v < 0 || v > 1) continue;
      if (QHOLE[i] !== 0 && Qs[i].hole!(u, v)) continue;
      ht = t; hq = i; h.u = u; h.v = v;
    }
    const tStart = Math.max(tmin, 0.004);
    if (!LITE && !useBVH && cL.p.length > 48 && !bvh) bvh = buildGroupBVH(D, Gs, OB);
    if (bvh && (useBVH || (!LITE && cL.p.length > 48))) {
      agN = 0;
      traceBVH(D, OB, BR, bvh, Gs, ox, oy, oz, dx, dy, dz, tStart, ht, sk[0], sk[1], sk[2], marchGroup);
    } else if (cL.p.length) {
      if (LITE && IR) loadLite(D, OB, BR, IR, GA_OB, cL, ox, oy, oz, dx, dy, dz, tStart, ht, edgeFilter, fg0, fg1, fg2, fg3);
      else load(D, OB, BR, GA_OB, Gs, cL, ox, oy, oz, dx, dy, dz, tStart, ht, 0);
      if (sk[0] >= 0 || sk[1] >= 0 || sk[2] >= 0) {
        let gn = 0;
        for (let gIdx = 0; gIdx < agN; gIdx++) {
          const gid = agId[gIdx];
          if (gid === sk[0] || gid === sk[1] || gid === sk[2]) continue;
          agId[gn] = gid; agI0[gn] = agI0[gIdx]; agI1[gn] = agI1[gIdx];
          agS[gn] = agS[gIdx]; agE[gn] = agE[gIdx]; agMaxS[gn] = agMaxS[gIdx];
          gn++;
        }
        agN = gn;
      }
    } else {
      agN = 0;
    }
    if (agN > 0) {
      let t = 1e9, te = 0;
      for (let gIdx = 0; gIdx < agN; gIdx++) {
        if (agS[gIdx] < t) t = agS[gIdx];
        if (agE[gIdx] > te) te = agE[gIdx];
      }
      if (LITE && IR) {
        // bước dò an toàn 0,98 (0 xuyên vật mỏng, 0 chấm thủng trên mép tai/tay); theo dõi điểm gần nhất khi tia sượt hết bước
        // nhân vật mặc nhiều lớp áo: mỗi hộp bao đi qua tốn 1 bước, 16 bước không đủ chạm tới vải (thủng thân áo)
        const maxSt = edgeFast ? 30 : 48;
        const epsA = edgeFast ? 0.0028 : 0.0022;
        const epsB = edgeFast ? 0.0038 : 0.003;
        let minD = 1e9, minT = 0, minG = -1, minTag = 0;
        for (let i = 0; i < maxSt && t < te; i++) {
          const d = distRLite(D, B, IR, Gs, GA_SDF, t, ox + dx * t, oy + dy * t, oz + dz * t);
          const eps = epsA + t * epsB;
          if (d < minD) { minD = d; minT = t; minG = oG; minTag = oT; }
          if (d < eps) {
            ht = t + d - eps * 0.5; hg = oG; hT = oT; hq = -1;
            minG = -1;
            break;
          }
          const n = t + d * 0.99;
          t = n < oJ ? n : oJ + 1e-6;
        }
        if (hg < 0 && minG >= 0 && minD < (epsA + minT * epsB) * 1.75) {
          ht = minT + minD * 0.5; hg = minG; hT = minTag; hq = -1;
        }
      } else {
        // gần trước xa sau; đã trúng thì bỏ mọi nhóm bắt đầu phía sau điểm trúng
        for (let k = 0; k < agN; k++) agO[k] = k;
        for (let k = 1; k < agN; k++) {
          const v = agO[k], sv = agS[v];
          let j = k - 1;
          while (j >= 0 && agS[agO[j]] > sv) { agO[j + 1] = agO[j]; j--; }
          agO[j + 1] = v;
        }
        for (let k = 0; k < agN; k++) {
          const gx = agO[k];
          if (agS[gx] >= ht) break;
          marchGroup(gx);
        }
      }
    }
    return hg >= 0 ? hg + 1 : hq >= 0 ? -(hq + 1) : 0;
  };
  const vis = (sx: number, sy: number): number => {
    rays++;
    const a1 = (sx - CX) / F, b1 = -(sy - CY) / F;
    dx = Rx * a1 + Ux * b1 + Wx; dy = Ry * a1 + Uy * b1 + Wy; dz = Rz * a1 + Uz * b1 + Wz;
    const il = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
    dx *= il; dy *= il; dz *= il;
    zw = il;
    let tx = Math.floor((sx - X0) / TILE), ty = Math.floor((sy - Y0) / TILE);
    tx = tx < 0 ? 0 : tx >= NX ? NX - 1 : tx;
    ty = ty < 0 ? 0 : ty >= NY ? NY - 1 : ty;
    tile = ty * NX + tx;
    ox = ex; oy = ey; oz = ez;
    cL = TL[tile]; cA = LITE ? NOL : TA[tile]; cQ = TQ[tile]; useBVH = false;
    sk[0] = sk[1] = sk[2] = -1;
    // điểm nằm giữa 4 góc cùng vật: chỉ dò quanh độ sâu đã biết, trượt mới dò lại từ đầu
    if (lrT1 > 0) { const a = march(Math.max(0.03, lrT0 / zw), lrT1 / zw); if (a !== 0) return a; }
    return march(0.03, 1e9);
  };
  /* dùng lại ánh sáng (bóng đổ, AO) giữa các điểm ảnh sát nhau trên cùng một vật: bóng và AO đổi chậm hơn vân bề mặt rất nhiều */
  let lrId = 0, lrA = 1, lrS0 = 1, lrS1 = 1, lrT0 = 0, lrT1 = 0, gAO = 1, gS0 = -1, gS1 = -1;

  /* danh sách khối che đèn theo hướng nhìn từ đèn — bản Crisp Preview TẮT bóng mềm */
  const OC = LITE ? null : octa(40);
  const shNs = LITE ? 0 : Math.min(S.shN, Ls.length);
  const CL: (Lst | null)[][] = [];
  // cảnh đông nhóm (bãi xe, thị trấn, vành vệ tinh): đèn ở xa dồn mọi khối vào vài ô hướng → dùng BVH theo nhóm
  const shBvh = OC && shNs > 0 && ng > SH_BVH_MIN ? buildGroupBVH(D, Gs, OB, true) : null;
  if (OC && !shBvh) {
    const n2 = OC.n * OC.n;
    const ocC = OC.c, ocR = OC.r, ocCr = OC.cr, ocSr = OC.sr;
    for (let li = 0; li < shNs; li++) {
      const lp = Ls[li].p, C: (Lst | null)[] = new Array(n2).fill(null);
      const gc: number[] = [];
      let lg = -1;
      for (let i = 0; i < np; i++) {
        const gi = GI[i], g = Gs[gi];
        if (!g.cast) continue;
        if (gi !== lg) {
          lg = gi;
          gc.length = 0;
          const x = g.cx - lp[0], y = g.cy - lp[1], z = g.cz - lp[2], l = Math.hypot(x, y, z) || 1e-6, R = g.R + 0.05;
          if (l <= R) {
            for (let q = 0; q < n2; q++) gc.push(q);
          } else {
            const il = 1 / l, nx0 = x * il, ny0 = y * il, nz0 = z * il;
            const an = Math.asin(R / l) + 0.075, ca = Math.cos(an), sa = Math.sin(an);
            for (let q = 0; q < n2; q++) {
              if (an + ocR[q] > 3.1 || ocC[q * 3] * nx0 + ocC[q * 3 + 1] * ny0 + ocC[q * 3 + 2] * nz0 > ca * ocCr[q] - sa * ocSr[q]) gc.push(q);
            }
          }
        }
        const x = B[i * 4] - lp[0], y = B[i * 4 + 1] - lp[1], z = B[i * 4 + 2] - lp[2], l = Math.hypot(x, y, z) || 1e-6, R = B[i * 4 + 3] + D[i * ST + 1] * 0.25 + 0.02;
        if (l <= R) {
          for (let qi = 0; qi < gc.length; qi++) pushL((C[gc[qi]] ??= newL()), i, gi);
        } else {
          const il = 1 / l, nx0 = x * il, ny0 = y * il, nz0 = z * il;
          const an = Math.asin(R / l) + 0.075, ca = Math.cos(an), sa = Math.sin(an);
          for (let qi = 0; qi < gc.length; qi++) {
            const q = gc[qi];
            if (an + ocR[q] > 3.1 || ocC[q * 3] * nx0 + ocC[q * 3 + 1] * ny0 + ocC[q * 3 + 2] * nz0 > ca * ocCr[q] - sa * ocSr[q]) pushL((C[q] ??= newL()), i, gi);
          }
        }
      }
      CL.push(C);
    }
  }
  SHM = useRB ? 1.3 : 1; SHH.fill(-1);
  const hasGates = S.gates.length > 0;
  const gateMask = (px: number, py: number, pz: number, lx: number, ly: number, lz: number, dl: number): number => {
    let res = 1;
    for (let gi = 0; gi < S.gates.length; gi++) {
      const g = S.gates[gi];
      const w = g.z !== undefined;
      const p0 = w ? pz : px, l0 = w ? pz + lz * dl : px + lx * dl, w0 = w ? (g.z as number) : (g.x as number);
      if ((p0 - w0) * (l0 - w0) >= 0 || (g.from !== undefined && (l0 - w0) * g.from < 0)) continue;
      const t = (w0 - p0) / (l0 - p0);
      const s0 = w ? px + lx * dl * t : pz + lz * dl * t, y0 = py + ly * dl * t;
      const m = Math.min(s0 - g.a0, g.a1 - s0, y0 - g.y0, g.y1 - y0);
      res = Math.min(res, sstep(-1, 1, m / (g.soft ?? 0.04)));
      if (res <= 0.004) return 0;
    }
    return res;
  };
  const shadow = (li: number, px: number, py: number, pz: number, lx: number, ly: number, lz: number, dl: number): number => {
    let res = hasGates ? gateMask(px, py, pz, lx, ly, lz, dl) : 1;
    if (res <= 0.004 || !OC) return res;
    if (shBvh) {
      res = shadowBVH(D, B, PF!, OB, BR, shBvh, Gs, px, py, pz, lx, ly, lz, 0.012, dl, S.shK, res, useRB ? li : -1);
      return res * res * (3 - 2 * res);
    } else {
    const ax = -lx, ay = -ly, az = -lz, m = Math.abs(ax) + Math.abs(ay) + Math.abs(az);
    let u = ax / m, v = ay / m;
    if (az < 0) {
      const u0 = u;
      u = (1 - Math.abs(v)) * (u0 < 0 ? -1 : 1);
      v = (1 - Math.abs(u0)) * (v < 0 ? -1 : 1);
    }
    const n = OC.n, ci = Math.min(n - 1, Math.floor((u + 1) * 0.5 * n)), cj = Math.min(n - 1, Math.floor((v + 1) * 0.5 * n));
    const L = CL[li][cj * n + ci];
    if (!L) return res;
    load(D, OB, BR, GA_OB, Gs, L, px, py, pz, lx, ly, lz, 0.012, dl, 0.09);
    }
    for (let gIdx = 0; gIdx < agN; gIdx++) {
      res = shadeGroup(D, B, PF!, Gs[agId[gIdx]], gIdx, S.shK, res, px, py, pz, lx, ly, lz);
      if (res < 0.01) return 0;
    }
    return res * res * (3 - 2 * res);
  };

  let cr = 0, cg = 0, cb = 0, vid = 0;
  const shade = (id: number, dep = 0): void => {
    vid = id;
    if (id === 0) {
      cr = FOG[0]; cg = FOG[1]; cb = FOG[2];
      return;
    }
    const t = ht;
    const px = ox + dx * t, py = oy + dy * t, pz = oz + dz * t;
    h.dx = dx; h.dy = dy; h.dz = dz; h.rf = 0; h.tr = 0;
    h.x = px; h.y = py; h.z = pz;
    h.fp = t / F;
    h.gl = 0; h.gp = 20; h.em = 0; h.fz = 0; h.ss = 0; h.dt = 0; h.gk = 0; h.ge = 1; h.tag = hT; h.nf = 0; h.ao = 1;
    let gn: number, gN: number, gb: number, ao = 1;
    const LA = cA;
    if (id > 0) {
      const g = Gs[hg];
      const q = 0.0007 + t * 0.0005;
      let k1: number, k2: number, k3: number, k4: number;
      if (LITE && IR) {
        // Crisp Preview: chỉ lọc 1–4 khối của nhóm hg thực sự nằm ngay quanh điểm chạm ht
        let npN = 0;
        const padT = q * 4 + 0.025;
        for (let gi = 0; gi < agN; gi++) {
          if (agId[gi] === hg) {
            const sa = agI0[gi], sb0 = agI1[gi];
            for (let i = sa; i < sb0 && npN < 512; i++) {
              if (aS[i] <= t + padT && aE[i] >= t - padT) normP[npN++] = aP[i];
            }
            break;
          }
        }
        if (npN > 0) {
          k1 = distGLite(D, B, IR, normP, npN, px + q, py - q, pz - q);
          k2 = distGLite(D, B, IR, normP, npN, px - q, py - q, pz + q);
          k3 = distGLite(D, B, IR, normP, npN, px - q, py + q, pz - q);
          k4 = distGLite(D, B, IR, normP, npN, px + q, py + q, pz + q);
        } else {
          const L = cL, sg0 = segOf(L, hg);
          k1 = distGLim(D, B, g, L.p, L.g[sg0 + 1], L.g[sg0 + 2], px + q, py - q, pz - q, 1e9);
          k2 = distGLim(D, B, g, L.p, L.g[sg0 + 1], L.g[sg0 + 2], px - q, py - q, pz + q, 1e9);
          k3 = distGLim(D, B, g, L.p, L.g[sg0 + 1], L.g[sg0 + 2], px - q, py + q, pz - q, 1e9);
          k4 = distGLim(D, B, g, L.p, L.g[sg0 + 1], L.g[sg0 + 2], px + q, py + q, pz + q, 1e9);
        }
      } else {
        // Bản xuất MP4: không đặt cap ép khi tính pháp tuyến → giữ khớp bit-exact 100 %
        if (useBVH && bvh) {
          k1 = distGLim(D, B, g, SEQ, g.i0, g.i1, px + q, py - q, pz - q, 1e9);
          k2 = distGLim(D, B, g, SEQ, g.i0, g.i1, px - q, py - q, pz + q, 1e9);
          k3 = distGLim(D, B, g, SEQ, g.i0, g.i1, px - q, py + q, pz - q, 1e9);
          k4 = distGLim(D, B, g, SEQ, g.i0, g.i1, px + q, py + q, pz + q, 1e9);
        } else {
          const L = cL;
          const sg0 = segOf(L, hg), sa = L.g[sg0 + 1], sb0 = L.g[sg0 + 2], LP = L.p;
          k1 = distGLim(D, B, g, LP, sa, sb0, px + q, py - q, pz - q, 1e9);
          k2 = distGLim(D, B, g, LP, sa, sb0, px - q, py - q, pz + q, 1e9);
          k3 = distGLim(D, B, g, LP, sa, sb0, px - q, py + q, pz - q, 1e9);
          k4 = distGLim(D, B, g, LP, sa, sb0, px + q, py + q, pz + q, 1e9);
        }
      }
      gn = k1 - k2 - k3 + k4; gN = -k1 - k2 + k3 + k4; gb = -k1 + k2 - k3 + k4;
      const l = Math.sqrt(gn * gn + gN * gN + gb * gb) || 1;
      gn /= l; gN /= l; gb /= l;
      h.nx = gn; h.ny = gN; h.nz = gb;
      const X = px - g.o[0], Y = py - g.o[1], Z = pz - g.o[2];
      const f = g.F;
      h.lx = X * f.l[0] + Y * f.l[1] + Z * f.l[2]; h.ly = X * f.u[0] + Y * f.u[1] + Z * f.u[2]; h.lz = X * f.f[0] + Y * f.f[1] + Z * f.f[2];
      h.ax = gn * f.l[0] + gN * f.l[1] + gb * f.l[2]; h.ay = gn * f.u[0] + gN * f.u[1] + gb * f.u[2]; h.az = gn * f.f[0] + gN * f.f[1] + gb * f.f[2];
      g.mat(h);
    } else {
      const q = Qs[hq];
      const s = dx * q.n[0] + dy * q.n[1] + dz * q.n[2] > 0 ? -1 : 1;
      gn = q.n[0] * s; gN = q.n[1] * s; gb = q.n[2] * s;
      h.nx = gn; h.ny = gN; h.nz = gb; h.ax = gn; h.ay = gN; h.az = gb;
      h.lx = px; h.ly = py; h.lz = pz;
      q.mat(h);
    }
    const lr = lrId !== 0 && dep === 0 && (id > 0 ? (id << 5) | (hT & 31) : id) === lrId;
    if (dep === 0) { gS0 = gS1 = -1; }
    if (lr) ao = lrA;
    else if (!LITE && h.em < 0.999) {
      if (LA.p.length) {
        const d1 = nearD(D, B, Gs, GA_SDF, LA, px + gn * 0.014, py + gN * 0.014, pz + gb * 0.014, 0.014);
        const d2 = nearD(D, B, Gs, GA_SDF, LA, px + gn * 0.05, py + gN * 0.05, pz + gb * 0.05, 0.05);
        const d3 = nearD(D, B, Gs, GA_SDF, LA, px + gn * 0.13, py + gN * 0.13, pz + gb * 0.13, 0.13);
        const oc = Math.max(0, 0.014 - d1) * 22 + Math.max(0, 0.05 - d2) * 7 + Math.max(0, 0.13 - d3) * 2.6;
        ao = 1 - 0.86 * cl(oc * AOK);
      }
      for (let qi = 0; qi < nAoQ; qi++) {
        const i = aoQIdx[qi];
        if (i === hq) continue;
        const bo = qi * 6;
        if (px < aoQF[bo] || px > aoQF[bo + 3] || py < aoQF[bo + 1] || py > aoQF[bo + 4] || pz < aoQF[bo + 2] || pz > aoQF[bo + 5]) continue;
        const q = Qs[i];
        const X = px - q.O[0], Y = py - q.O[1], Z = pz - q.O[2];
        const dd = X * q.n[0] + Y * q.n[1] + Z * q.n[2];
        if (dd < -0.01 || dd > 0.3) continue;
        const u = (X * q.U[0] + Y * q.U[1] + Z * q.U[2]) * q.iu, v = (X * q.V[0] + Y * q.V[1] + Z * q.V[2]) * q.iv;
        if (u < -0.02 || u > 1.02 || v < -0.02 || v > 1.02) continue;
        const fc = 0.5 - 0.5 * (gn * q.n[0] + gN * q.n[1] + gb * q.n[2]);
        ao *= 1 - (0.2 + 0.5 * fc) * (1 - sstep(0, 0.3, dd));
      }
    }
    // chuẩn chất liệu lì: hạ độ phản chiếu gương và nới rộng ánh cho mọi vật liệu của cảnh (Env.spec)
    if (SPEC !== 1 && h.gl > 0) { h.gl *= SPEC; if (h.gp > 9) h.gp = 9 + (h.gp - 9) * SPEC; }
    if (dep === 0) gAO = ao;
    if (h.ao < 1) ao *= h.ao;
    const nx = h.nx, ny = h.ny, nz = h.nz;
    const ndv = Math.max(0, -(nx * dx + ny * dy + nz * dz));
    const aoL = 0.35 + 0.65 * ao;
    let r = e.amb[0] * ao, g = e.amb[1] * ao, bl = e.amb[2] * ao;
    if (e.sky) {
      const u = (0.35 + 0.65 * Math.max(0, ny)) * ao;
      r += e.sky[0] * u; g += e.sky[1] * u; bl += e.sky[2] * u;
    }
    let sr = 0, sg = 0, sb = 0;
    if (h.em < 0.999) {
      if (LITE) {
        for (let i = 0; i < Ls.length; i++) {
          const l = Ls[i];
          let lx = l.p[0] - px, ly = l.p[1] - py, lz = l.p[2] - pz;
          const dl = Math.sqrt(lx * lx + ly * ly + lz * lz) || 0.01;
          lx /= dl; ly /= dl; lz /= dl;
          let at = 1 / (1 + (dl / l.r) * (dl / l.r));
          if (l.d) {
            const ca = -(lx * l.d[0] + ly * l.d[1] + lz * l.d[2]);
            at *= sstep(0, 1, (ca - (l.cut ?? 0.8)) / 0.14);
          }
          if (at < 0.002) continue;
          const nl = nx * lx + ny * ly + nz * lz;
          const w = h.fz ? (nl + 0.22) / 1.22 : h.ss ? (nl + 0.3 * h.ss) / (1 + 0.3 * h.ss) : nl;
          let k = Math.max(0, w) * 0.94 + 0.06;
          if (hasGates && i < S.shN && w > 0) {
            const s = gateMask(px + gn * 0.006, py + gN * 0.006, pz + gb * 0.006, lx, ly, lz, dl);
            k = Math.max(0, w) * 0.94 * s + 0.06 * (0.3 + 0.7 * s);
          }
          const kk = k * at;
          r += l.c[0] * kk; g += l.c[1] * kk; bl += l.c[2] * kk;
        }
      } else {
        for (let i = 0; i < Ls.length; i++) {
          const l = Ls[i];
          let lx = l.p[0] - px, ly = l.p[1] - py, lz = l.p[2] - pz;
          const dl = Math.sqrt(lx * lx + ly * ly + lz * lz) || 0.01;
          lx /= dl; ly /= dl; lz /= dl;
          const nl = nx * lx + ny * ly + nz * lz;
          let w = nl;
          if (h.fz) w = (nl + 0.22) / 1.22;
          else if (h.ss) w = (nl + 0.3 * h.ss) / (1 + 0.3 * h.ss);
          let at = 1 / (1 + (dl / l.r) * (dl / l.r));
          if (l.d) {
            const ca = -(lx * l.d[0] + ly * l.d[1] + lz * l.d[2]);
            at *= sstep(0, 1, (ca - (l.cut ?? 0.8)) / 0.14);
          }
          if (at < 0.0015) continue;
          let k = Math.max(0, w) * 0.94 + 0.06;
          if (i < S.shN && w > 0 && dep < 2 && (!useRB || i === 0 || (dep === 0 && t < SH2))) {
            let s = lr ? (i === 0 ? lrS0 : i === 1 ? lrS1 : -1) : -1;
            if (s < 0) s = shadow(i, px + gn * 0.006, py + gN * 0.006, pz + gb * 0.006, lx, ly, lz, dl);
            if (dep === 0) { if (i === 0) gS0 = s; else if (i === 1) gS1 = s; }
            k = Math.max(0, w) * 0.94 * s + 0.06 * (0.3 + 0.7 * s);
            if (h.gl && s > 0.02) {
              let hx1 = lx - dx, hy1 = ly - dy, hz1 = lz - dz;
              const hl = Math.sqrt(hx1 * hx1 + hy1 * hy1 + hz1 * hz1) || 1;
              hx1 /= hl; hy1 /= hl; hz1 /= hl;
              const nh = Math.max(0, nx * hx1 + ny * hy1 + nz * hz1);
              const sp = h.gl * Math.pow(nh, h.gp) * at * s * 1.6;
              sr += l.c[0] * sp; sg += l.c[1] * sp; sb += l.c[2] * sp;
            }
          } else if (h.gl) {
            let hx1 = lx - dx, hy1 = ly - dy, hz1 = lz - dz;
            const hl = Math.sqrt(hx1 * hx1 + hy1 * hy1 + hz1 * hz1) || 1;
            hx1 /= hl; hy1 /= hl; hz1 /= hl;
            const sp = h.gl * Math.pow(Math.max(0, nx * hx1 + ny * hy1 + nz * hz1), h.gp) * at * 0.8 * aoL;
            sr += l.c[0] * sp; sg += l.c[1] * sp; sb += l.c[2] * sp;
          }
          if (h.fz) k += h.fz * 0.3 * Math.pow(1 - ndv, 3) * Math.max(0, nl + 0.35);
          const kk = k * at * aoL;
          r += l.c[0] * kk; g += l.c[1] * kk; bl += l.c[2] * kk;
          if (h.ss && nl < 0.35 && nl > -0.35) r += l.c[0] * at * h.ss * 0.07 * (1 - Math.abs(nl) / 0.35) * aoL;
        }
      }
    }
    let R1: number, G1: number, B1: number, q: number;
    if (LITE) {
      // xấp xỉ hữu tỉ 1 - exp(-x) sai số < 0,4 % cho Crisp Preview (nhanh hơn 4× Math.exp)
      const xr = Math.max(0, (h.r * 0.006666666666666667) * r);
      const xg = Math.max(0, (h.g * 0.006666666666666667) * g);
      const xb = Math.max(0, (h.b * 0.006666666666666667) * bl);
      R1 = 255 * (1 - 1 / (1 + xr * (1 + xr * (0.5 + xr * (0.1667 + 0.042 * xr)))));
      G1 = 255 * (1 - 1 / (1 + xg * (1 + xg * (0.5 + xg * (0.1667 + 0.042 * xg)))));
      B1 = 255 * (1 - 1 / (1 + xb * (1 + xb * (0.5 + xb * (0.1667 + 0.042 * xb)))));
      const zf = Math.max(0, (t * zw) / e.fd);
      q = Math.min(fmax, 1 - 1 / (1 + zf * (1 + zf * (0.5 + zf * 0.1667)))) * (1 - h.em * 0.7) * (1 - (h.nf ?? 0));
    } else {
      R1 = 255 * (1 - Math.exp(-((h.r / 255) * r + sr * 0.5) * 1.7));
      G1 = 255 * (1 - Math.exp(-((h.g / 255) * g + sg * 0.5) * 1.7));
      B1 = 255 * (1 - Math.exp(-((h.b / 255) * bl + sb * 0.5) * 1.7));
      const zq = t * zw;
      q = Math.min(fmax, 1 - Math.exp(-zq / e.fd)) * (1 - h.em * 0.7) * (1 - (h.nf ?? 0));
    }
    if (h.em > 0) {
      R1 += (h.r - R1) * h.em; G1 += (h.g - G1) * h.em; B1 += (h.b - B1) * h.em;
    }
    cr = R1 + (FOG[0] - R1) * q; cg = G1 + (FOG[1] - G1) * q; cb = B1 + (FOG[2] - B1) * q;
    if (!(cr === cr && cg === cg && cb === cb)) {
      cr = FOG[0]; cg = FOG[1]; cb = FOG[2];
    }
    if (dep === 0) {
      gK = h.gk > 0 ? h.gk * (1 - q) * (1 - h.em) : 0; gT = t * zw;
      gE = h.ge; gX = px; gY = py; gZ = pz; gF = h.fp / Math.sqrt(Math.max(0.12, Math.abs(gn * dx + gN * dy + gb * dz)));
    }
    const rf = LITE ? 0 : h.rf, tr = h.tr;
    if (dep >= (LITE ? 1 : 3) || (rf < 0.015 && tr < 0.015)) return;
    let r0 = cr, g0 = cg, b0 = cb;
    const dt = h.dt, D0 = dx, D1 = dy, D2 = dz, P0 = ox, P1 = oy, P2 = oz, zw0 = zw, L0 = cL, A0 = cA, Q0 = cQ, hg0 = hg, bvh0 = useBVH;
    let vd = id;
    if (rf >= 0.015 && dep < 1) {
      const k = 2 * (D0 * nx + D1 * ny + D2 * nz);
      dx = D0 - nx * k; dy = D1 - ny * k; dz = D2 - nz * k;
      const l = 1 / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1);
      dx *= l; dy *= l; dz *= l;
      ox = px + gn * 0.004; oy = py + gN * 0.004; oz = pz + gb * 0.004;
      if (!bvh) bvh = buildGroupBVH(D, Gs, OB);
      const sk0 = sk[0], sk1 = sk[1], sk2 = sk[2];
      useBVH = true; cA = NOL; cQ = ALL_Q; zw = 1;
      sk[0] = hg0; sk[1] = sk[2] = -1;
      shade(march(0.004, 1e9), 2);
      const kk = rf * (1 - q);
      r0 += (cr - r0) * kk; g0 += (cg - g0) * kk; b0 += (cb - b0) * kk;
      dx = D0; dy = D1; dz = D2; ox = P0; oy = P1; oz = P2; zw = zw0; cL = L0; cA = A0; cQ = Q0; useBVH = bvh0;
      sk[0] = sk0; sk[1] = sk1; sk[2] = sk2;
    }
    if (tr >= 0.015) {
      if (hg0 >= 0) sk[dep] = hg0;
      cQ = dep === 0 ? Q0 : ALL_Q;
      shade(march(t + 0.002, 1e9), dep + 1);
      r0 += (cr - r0) * tr; g0 += (cg - g0) * tr; b0 += (cb - b0) * tr;
      if (tr > 0.45) vd = vid;
      sk[dep] = -1;
    }
    cr = r0; cg = g0; cb = b0;
    h.dt = dt; vid = vd;
  };

  /** chỉnh màu phim: khử màu, tương phản, nhấc vùng tối, nhuộm vùng sáng */
  const GR: Grade | undefined = e.gr;
  const shadeG = (id: number): void => {
    shade(id);
    if (!GR) return;
    const l = 0.3 * cr + 0.59 * cg + 0.11 * cb;
    const cv = (v: number, i: 0 | 1 | 2) => {
      const x = cl((l + (v - l) * GR.sat) / 255), y = x + (x * x * (3 - 2 * x) - x) * GR.con;
      return 255 * cl(GR.lift[i] + y * (GR.gain[i] - GR.lift[i]));
    };
    const r = cv(cr, 0), g = cv(cg, 1), b = cv(cb, 2);
    cr = r; cg = g; cb = b;
  };
  const W = X1 - X0, H = Y1 - Y0;
  const wantClips = o.wantClips !== false;

  /* ═════════════ NHÁNH 1: CRISP PREVIEW (STUDIO PLAY) — LƯỚI THÍCH ỨNG 2D (8×8/4×4 → 2×2 → 1×1) → 1 THẺ <image> BMP ═════════════ */
  if (useBmp) {
    const RW = Math.max(2, Math.round(W / HH));
    const RH = Math.max(2, Math.round(H / HH));
    const dxPx = W / RW, dyPx = H / RH;
    ensurePreviewBufs(RW * RH);
    const pvVis = _pvVis, pvId = _pvId, pvR = _pvR, pvG = _pvG, pvB = _pvB, gen = _pvGen;
    const bmpObj = allocBmp(RW, RH);
    const buf = bmpObj.buf, stride = bmpObj.stride;
    // lưu id mặt dán nếu có over
    const clipIds = wantClips ? new Int16Array(RW * RH) : null;

    const sampleAt = (ix: number, iy: number): number => {
      const idx = iy * RW + ix;
      if (pvVis[idx] === gen) return idx;
      pvVis[idx] = gen;
      shadeG(vis(X0 + (ix + 0.5) * dxPx, Y0 + (iy + 0.5) * dyPx));
      pvId[idx] = vid > 0 ? (vid << 5) | (hT & 31) : vid;
      pvR[idx] = cr < 0 ? 0 : cr > 255 ? 255 : (cr + 0.5) | 0;
      pvG[idx] = cg < 0 ? 0 : cg > 255 ? 255 : (cg + 0.5) | 0;
      pvB[idx] = cb < 0 ? 0 : cb > 255 ? 255 : (cb + 0.5) | 0;
      return idx;
    };

    const fillBlock = (x0: number, y0: number, x1: number, y1: number, i00: number, i10: number, i01: number, i11: number, idFill: number) => {
      const r00 = pvR[i00], g00 = pvG[i00], b00 = pvB[i00];
      const r10 = pvR[i10], g10 = pvG[i10], b10 = pvB[i10];
      const r01 = pvR[i01], g01 = pvG[i01], b01 = pvB[i01];
      const r11 = pvR[i11], g11 = pvG[i11], b11 = pvB[i11];
      const invW = x1 > x0 ? 1 / (x1 - x0) : 0;
      const invH = y1 > y0 ? 1 / (y1 - y0) : 0;
      const xEnd = x1 === RW - 1 ? RW : x1;
      const yEnd = y1 === RH - 1 ? RH : y1;
      for (let y = y0; y < yEnd; y++) {
        const ty = (y - y0) * invH, nty = 1 - ty;
        const rL = r00 * nty + r01 * ty, gL = g00 * nty + g01 * ty, bL = b00 * nty + b01 * ty;
        const rR = r10 * nty + r11 * ty, gR = g10 * nty + g11 * ty, bR = b10 * nty + b11 * ty;
        const rowOff = 54 + (RH - 1 - y) * stride;
        const cOff = y * RW;
        for (let x = x0; x < xEnd; x++) {
          const tx = (x - x0) * invW;
          const p = rowOff + x * 3;
          buf[p] = (bL + (bR - bL) * tx + 0.5) | 0;
          buf[p + 1] = (gL + (gR - gL) * tx + 0.5) | 0;
          buf[p + 2] = (rL + (rR - rL) * tx + 0.5) | 0;
          if (clipIds) clipIds[cOff + x] = idFill;
        }
      }
    };

    /** mẫu cạnh 1×1 siêu tốc: chỉ dò vis() trên đúng 1–4 nhóm hiện diện tại 4 góc ô 2×2 (không tính pháp tuyến/vật liệu/đèn), lấy đúng màu góc khớp id */
    const sampleEdge = (ix: number, iy: number, c0: number, c1: number, c2: number, c3: number): number => {
      const idx = iy * RW + ix;
      if (pvVis[idx] === gen) return idx;
      pvVis[idx] = gen;
      edgeFast = true;
      if (!S.glassy) {
        edgeFilter = true;
        const k0 = pvId[c0], k1 = pvId[c1], k2 = pvId[c2], k3 = pvId[c3];
        fg0 = k0 > 0 ? (k0 >> 5) - 1 : -1;
        fg1 = k1 > 0 ? (k1 >> 5) - 1 : -1;
        fg2 = k2 > 0 ? (k2 >> 5) - 1 : -1;
        fg3 = k3 > 0 ? (k3 >> 5) - 1 : -1;
      }
      const id0 = vis(X0 + (ix + 0.5) * dxPx, Y0 + (iy + 0.5) * dyPx);
      edgeFast = false;
      edgeFilter = false;
      if (S.glassy && id0 !== 0) {
        shadeG(id0);
        pvId[idx] = vid > 0 ? (vid << 5) | (hT & 31) : vid;
        pvR[idx] = cr < 0 ? 0 : cr > 255 ? 255 : (cr + 0.5) | 0;
        pvG[idx] = cg < 0 ? 0 : cg > 255 ? 255 : (cg + 0.5) | 0;
        pvB[idx] = cb < 0 ? 0 : cb > 255 ? 255 : (cb + 0.5) | 0;
        return idx;
      }
      const key = id0 > 0 ? (id0 << 5) | (hT & 31) : id0;
      pvId[idx] = key;
      // tìm góc cùng id gần nhất để mượn màu (0 chi phí shade/normal/mat!)
      let rr = 0, gg = 0, bb = 0, cnt = 0;
      if (pvId[c0] === key) { rr += pvR[c0]; gg += pvG[c0]; bb += pvB[c0]; cnt++; }
      if (pvId[c1] === key) { rr += pvR[c1]; gg += pvG[c1]; bb += pvB[c1]; cnt++; }
      if (pvId[c2] === key) { rr += pvR[c2]; gg += pvG[c2]; bb += pvB[c2]; cnt++; }
      if (pvId[c3] === key) { rr += pvR[c3]; gg += pvG[c3]; bb += pvB[c3]; cnt++; }
      if (cnt > 0) {
        pvR[idx] = (rr / cnt + 0.5) | 0;
        pvG[idx] = (gg / cnt + 0.5) | 0;
        pvB[idx] = (bb / cnt + 0.5) | 0;
      } else {
        shadeG(id0);
        pvId[idx] = vid > 0 ? (vid << 5) | (hT & 31) : vid;
        pvR[idx] = cr < 0 ? 0 : cr > 255 ? 255 : (cr + 0.5) | 0;
        pvG[idx] = cg < 0 ? 0 : cg > 255 ? 255 : (cg + 0.5) | 0;
        pvB[idx] = cb < 0 ? 0 : cb > 255 ? 255 : (cb + 0.5) | 0;
      }
      return idx;
    };

    const writePx = (x: number, y: number, idx: number) => {
      const p = 54 + (RH - 1 - y) * stride + x * 3;
      buf[p] = pvB[idx]; buf[p + 1] = pvG[idx]; buf[p + 2] = pvR[idx];
      if (clipIds) clipIds[y * RW + x] = pvId[idx] < 0 ? pvId[idx] : 0;
    };

    const refine = (x0: number, y0: number, s: number, fineZone: boolean) => {
      const x1 = x0 + s < RW ? x0 + s : RW - 1;
      const y1 = y0 + s < RH ? y0 + s : RH - 1;
      const i00 = sampleAt(x0, y0);
      const i10 = sampleAt(x1, y0);
      const i01 = sampleAt(x0, y1);
      const i11 = sampleAt(x1, y1);
      const id00 = pvId[i00];
      const sameId = pvId[i10] === id00 && pvId[i01] === id00 && pvId[i11] === id00;
      const rMin = Math.min(pvR[i00], pvR[i10], pvR[i01], pvR[i11]);
      const rMax = Math.max(pvR[i00], pvR[i10], pvR[i01], pvR[i11]);
      const gMin = Math.min(pvG[i00], pvG[i10], pvG[i01], pvG[i11]);
      const gMax = Math.max(pvG[i00], pvG[i10], pvG[i01], pvG[i11]);
      const bMin = Math.min(pvB[i00], pvB[i10], pvB[i01], pvB[i11]);
      const bMax = Math.max(pvB[i00], pvB[i10], pvB[i01], pvB[i11]);
      const dc = Math.max(rMax - rMin, gMax - gMin, bMax - bMin);
      // Vùng gần/mặt/ngón tay (fineZone): dò 1×1 sắc nét tại mọi mép vật/tag rõ; đồ nền/kệ ở xa: chỉ dò 1×1 khi tương phản rõ (dc > 32)
      const needSub = !sameId
        ? dc > (s <= 2 ? (fineZone ? 18 : 32) : 6)
        : s >= 4 && dc > (s >= 8 ? 46 : id00 > 0 ? 36 : 60);
      if (!needSub) {
        fillBlock(x0, y0, x1, y1, i00, i10, i01, i11, id00 < 0 ? id00 : 0);
        return;
      }
      if (s === 2) {
        // ô 2×2 trên mép vật: chỉ bắn vis() ở đúng cạnh có đổi id & điểm giữa (nhanh gấp ~4× mà mép vẫn sắc nét 489×273)
        writePx(x0, y0, i00);
        if (x0 + 1 < RW) {
          if (pvId[i00] === pvId[i10]) {
            const p = 54 + (RH - 1 - y0) * stride + (x0 + 1) * 3;
            buf[p] = (pvB[i00] + pvB[i10]) >> 1; buf[p + 1] = (pvG[i00] + pvG[i10]) >> 1; buf[p + 2] = (pvR[i00] + pvR[i10]) >> 1;
            if (clipIds) clipIds[y0 * RW + x0 + 1] = pvId[i00] < 0 ? pvId[i00] : 0;
          } else writePx(x0 + 1, y0, sampleEdge(x0 + 1, y0, i00, i10, i01, i11));
        }
        if (y0 + 1 < RH) {
          if (pvId[i00] === pvId[i01]) {
            const p = 54 + (RH - 2 - y0) * stride + x0 * 3;
            buf[p] = (pvB[i00] + pvB[i01]) >> 1; buf[p + 1] = (pvG[i00] + pvG[i01]) >> 1; buf[p + 2] = (pvR[i00] + pvR[i01]) >> 1;
            if (clipIds) clipIds[(y0 + 1) * RW + x0] = pvId[i00] < 0 ? pvId[i00] : 0;
          } else writePx(x0, y0 + 1, sampleEdge(x0, y0 + 1, i00, i10, i01, i11));
          if (x0 + 1 < RW) writePx(x0 + 1, y0 + 1, sampleEdge(x0 + 1, y0 + 1, i00, i10, i01, i11));
        }
        if (x1 === RW - 1) {
          writePx(x1, y0, i10);
          if (y0 + 1 < RH) writePx(x1, y0 + 1, pvId[i10] === pvId[i11] ? i10 : sampleEdge(x1, y0 + 1, i00, i10, i01, i11));
        }
        if (y1 === RH - 1) {
          writePx(x0, y1, i01);
          if (x0 + 1 < RW) writePx(x0 + 1, y1, pvId[i01] === pvId[i11] ? i01 : sampleEdge(x0 + 1, y1, i00, i10, i01, i11));
          if (x1 === RW - 1) writePx(x1, y1, i11);
        }
        return;
      }
      const h2 = s >> 1;
      refine(x0, y0, h2, fineZone);
      if (x0 + h2 < RW - 1) refine(x0 + h2, y0, h2, fineZone);
      if (y0 + h2 < RH - 1) refine(x0, y0 + h2, h2, fineZone);
      if (x0 + h2 < RW - 1 && y0 + h2 < RH - 1) refine(x0 + h2, y0 + h2, h2, fineZone);
    };

    // quét theo khối 8×8: chỉ ô có chi tiết gần (mặt, ngón tay, vòng, đồ chơi gần) mới khởi đầu 4×4; tường/đồ xa khởi đầu 8×8
    for (let y0 = 0; y0 < RH - 1; y0 += 8) {
      for (let x0 = 0; x0 < RW - 1; x0 += 8) {
        const sx0 = X0 + (x0 + 4) * dxPx, sy0 = Y0 + (y0 + 4) * dyPx;
        const tx = Math.max(0, Math.min(NX - 1, Math.floor((sx0 - X0) / TILE)));
        const ty = Math.max(0, Math.min(NY - 1, Math.floor((sy0 - Y0) / TILE)));
        if (TL_FINE![ty * NX + tx]) {
          refine(x0, y0, 4, true);
          if (x0 + 4 < RW - 1) refine(x0 + 4, y0, 4, true);
          if (y0 + 4 < RH - 1) refine(x0, y0 + 4, 4, true);
          if (x0 + 4 < RW - 1 && y0 + 4 < RH - 1) refine(x0 + 4, y0 + 4, 4, true);
        } else {
          refine(x0, y0, 8, false);
        }
      }
    }

    const clips: Record<string, string[]> = {};
    if (clipIds) {
      const rhStr = (dyPx + 0.45).toFixed(2);
      for (let y = 0; y < RH; y++) {
        const ryStr = (Y0 + y * dyPx).toFixed(2);
        const cOff = y * RW;
        let x = 0;
        while (x < RW) {
          const cid = clipIds[cOff + x];
          if (cid >= 0) { x++; continue; }
          let x2 = x + 1;
          while (x2 < RW && clipIds[cOff + x2] === cid) x2++;
          const nm = Qs[-cid - 1]?.id;
          if (nm) (clips[nm] ??= []).push(`M${(X0 + x * dxPx).toFixed(1)} ${ryStr}H${(X0 + x2 * dxPx).toFixed(1)}v${rhStr}H${(X0 + x * dxPx).toFixed(1)}Z`);
          x = x2;
        }
      }
    }
    const C: Record<string, string> = {};
    for (const k of Object.keys(clips)) C[k] = clips[k].join('');
    const bmp = encodeBmpDataUri(bmpObj.buf, bmpObj.size);
    return {defs: '', body: '', bmp, bmpBox: [X0, Y0, W, H], clips: C, st: {rays, stops: 0, ms: Date.now() - T0, rw: RW, rh: RH}};
  }

  /* ═════════════ NHÁNH 1b: XUẤT VIDEO — BMP THÍCH ỨNG 720×405 (đủ bóng/AO/phản chiếu · khử răng cưa mép · hạt nhám bám vật · độ sâu trường ảnh · quầng sáng) ═════════════ */
  if (useRB) {
    const RW = Math.max(2, Math.round(W / HH)), RH = Math.max(2, Math.round(H / HH)), N = RW * RH;
    const dxPx = W / RW, dyPx = H / RH;
    ensureRB(N);
    const {id, r: PR, g: PG, b: PB, dt: PD, k: PK, x: PX, y: PY, z: PZ, f: PF1, e: PE, t: PT, vis: PV, ao: PA, s0: P0S, s1: P1S} = RB, gen = ++RB.gen;
    const clipIds = wantClips ? new Int16Array(N) : null;
    const iR = RB.ir, iG = RB.ig, iB = RB.ib, iT = RB.it;
    let nS = 0;
    const put = (idx: number) => {
      id[idx] = vid > 0 ? (vid << 5) | (hT & 31) : vid;
      PR[idx] = cr; PG[idx] = cg; PB[idx] = cb;
      PD[idx] = vid ? h.dt : 0;
      PK[idx] = vid ? gK : 0; PE[idx] = gE; PX[idx] = gX; PY[idx] = gY; PZ[idx] = gZ; PF1[idx] = gF;
      PT[idx] = vid ? gT : 1e4;
      PA[idx] = gAO; P0S[idx] = gS0; P1S[idx] = gS1;
    };
    const dof = e.dof, dK = dof ? dof.z * dof.k / HH : 0, dM = dof ? (dof.max ?? 5) / HH : 0;
    /** bán kính nhoè (điểm ảnh lưới BMP) ở độ sâu t: vùng nhoè sẵn không cần lấy mẫu dày */
    const coc = (t: number) => dof ? Math.min(dM, Math.max(0, (t > dof.z ? 1 / dof.z - 1 / t : (1 / t - 1 / dof.z) * (dof.near ?? 0.35)) * dK - 0.35)) : 0;
    const at = (ix: number, iy: number): number => {
      const idx = iy * RW + ix;
      if (PV[idx] === gen) return idx;
      PV[idx] = gen; nS++;
      gK = 0; gT = 1e4;
      shadeG(vis(X0 + (ix + 0.5) * dxPx, Y0 + (iy + 0.5) * dyPx));
      put(idx);
      return idx;
    };
    /** hạt sần bám mặt vật: hai quãng tám pha theo khoảng cách nên đứng yên khi máy quay tới lui */
    const grain = (k: number, e1: number, X: number, Y: number, Z: number, f: number): number => {
      const l = Math.log2(f * HH * 1.5), i = Math.floor(l), t = l - i, m = 2 ** -i;
      const n = (n3(X * m / e1, Y * m, Z * m / e1) - 0.5) * (1 - t) + (n3(X * m * 0.5 / e1 + 9, Y * m * 0.5, Z * m * 0.5 / e1) - 0.5) * t;
      return 1 + 1.7 * k * n / Math.sqrt(1 - 2 * t * (1 - t));
    };
    const write = (x: number, y: number, i: number) => {
      const q = y * RW + x, m = PK[i] > 0.004 ? grain(PK[i], PE[i], PX[i], PY[i], PZ[i], PF1[i]) : 1;
      iR[q] = PR[i] * m; iG[q] = PG[i] * m; iB[q] = PB[i] * m; iT[q] = PT[i];
      if (clipIds) clipIds[q] = id[i] < 0 ? id[i] : 0;
    };
    /** nội suy ô phẳng: màu + vị trí + hạt sần theo từng điểm ảnh */
    const fill = (x0: number, y0: number, x1: number, y1: number, a: number, b: number, c1: number, d: number) => {
      const iw = 1 / Math.max(1, x1 - x0), ih = 1 / Math.max(1, y1 - y0), xe = x1 === RW - 1 ? RW : x1, ye = y1 === RH - 1 ? RH : y1;
      const k = (PK[a] + PK[b] + PK[c1] + PK[d]) / 4, fl = (PF1[a] + PF1[b] + PF1[c1] + PF1[d]) / 4, cid = id[a] < 0 ? id[a] : 0;
      for (let y = y0; y < ye; y++) {
        const v = (y - y0) * ih, nv = 1 - v;
        for (let x = x0; x < xe; x++) {
          const u = (x - x0) * iw, wa = (1 - u) * nv, wb = u * nv, wc = (1 - u) * v, wd = u * v, q = y * RW + x;
          const m = k > 0.004 ? grain(k, PE[a], PX[a] * wa + PX[b] * wb + PX[c1] * wc + PX[d] * wd, PY[a] * wa + PY[b] * wb + PY[c1] * wc + PY[d] * wd, PZ[a] * wa + PZ[b] * wb + PZ[c1] * wc + PZ[d] * wd, fl) : 1;
          iR[q] = (PR[a] * wa + PR[b] * wb + PR[c1] * wc + PR[d] * wd) * m;
          iG[q] = (PG[a] * wa + PG[b] * wb + PG[c1] * wc + PG[d] * wd) * m;
          iB[q] = (PB[a] * wa + PB[b] * wb + PB[c1] * wc + PB[d] * wd) * m;
          iT[q] = PT[a] * wa + PT[b] * wb + PT[c1] * wc + PT[d] * wd;
          if (clipIds) clipIds[q] = cid;
        }
      }
    };
    const refine = (x0: number, y0: number, s: number) => {
      const x1 = Math.min(RW - 1, x0 + s), y1 = Math.min(RH - 1, y0 + s);
      const a = at(x0, y0), b = at(x1, y0), c1 = at(x0, y1), d = at(x1, y1);
      const same = id[b] === id[a] && id[c1] === id[a] && id[d] === id[a], any = PD[a] || PD[b] || PD[c1] || PD[d];
      const dc = Math.max(Math.max(PR[a], PR[b], PR[c1], PR[d]) - Math.min(PR[a], PR[b], PR[c1], PR[d]), Math.max(PG[a], PG[b], PG[c1], PG[d]) - Math.min(PG[a], PG[b], PG[c1], PG[d]), Math.max(PB[a], PB[b], PB[c1], PB[d]) - Math.min(PB[a], PB[b], PB[c1], PB[d]));
      const bl = dof ? Math.min(coc(PT[a]), coc(PT[b]), coc(PT[c1]), coc(PT[d])) : 0;
      if ((same ? !any && dc <= (s >= 4 ? 11 : 16) : s < 4 && dc <= 6 && !any) || (bl > 3.4 && !any && dc <= 26) || (s < 4 && same && bl > 1.6)) { fill(x0, y0, x1, y1, a, b, c1, d); return; }
      // 4 góc cùng vật, bóng và AO gần như bằng nhau: điểm bên trong dùng lại ánh sáng, chỉ tính vân bề mặt
      const k0 = lrId, kA = lrA, k1 = lrS0, k2 = lrS1, kt = lrT0, kT = lrT1;
      if (same && id[a] !== 0) {
        const t0 = Math.min(PT[a], PT[b], PT[c1], PT[d]), t1 = Math.max(PT[a], PT[b], PT[c1], PT[d]);
        lrT0 = t0 - (t1 - t0) * 0.5 - 0.004 * t0 - 0.006; lrT1 = t1 + (t1 - t0) * 0.5 + 0.004 * t1 + 0.006;
        const v = (P: Float32Array, m: number) => { const lo = Math.min(P[a], P[b], P[c1], P[d]); return lo >= 0 && Math.max(P[a], P[b], P[c1], P[d]) - lo < m ? (P[a] + P[b] + P[c1] + P[d]) / 4 : -1; };
        const A = v(PA, 0.13);
        if (A >= 0) { lrId = id[a]; lrA = A; lrS0 = v(P0S, 0.1); lrS1 = v(P1S, 0.2); } else lrId = 0;
      } else { lrId = 0; lrT1 = 0; }
      if (s === 2) {
        const xe = x1 === RW - 1 ? RW : x1, ye = y1 === RH - 1 ? RH : y1;
        for (let y = y0; y < ye; y++) for (let x = x0; x < xe; x++) write(x, y, at(x, y));
        lrId = k0; lrA = kA; lrS0 = k1; lrS1 = k2; lrT0 = kt; lrT1 = kT;
        return;
      }
      refine(x0, y0, 2);
      if (x0 + 2 < RW - 1) refine(x0 + 2, y0, 2);
      if (y0 + 2 < RH - 1) refine(x0, y0 + 2, 2);
      if (x0 + 2 < RW - 1 && y0 + 2 < RH - 1) refine(x0 + 2, y0 + 2, 2);
      lrId = k0; lrA = kA; lrS0 = k1; lrS1 = k2; lrT0 = kt; lrT1 = kT;
    };
    for (let y0 = 0; y0 < RH - 1; y0 += 4) for (let x0 = 0; x0 < RW - 1; x0 += 4) {
      const tx = Math.min(NX - 1, Math.floor(((x0 + 2) * dxPx) / TILE)), ty = Math.min(NY - 1, Math.floor(((y0 + 2) * dyPx) / TILE));
      if (TL_FINE![ty * NX + tx]) {
        refine(x0, y0, 2);
        if (x0 + 2 < RW - 1) refine(x0 + 2, y0, 2);
        if (y0 + 2 < RH - 1) refine(x0, y0 + 2, 2);
        if (x0 + 2 < RW - 1 && y0 + 2 < RH - 1) refine(x0 + 2, y0 + 2, 2);
      } else refine(x0, y0, 4);
    }
    /** độ phủ của từng lớp dán tại các điểm ảnh mép: [ô, phần phủ, …] theo id mặt phẳng */
    const cov: Record<number, number[]> = {}, named = (v: number) => v < 0 && Qs[-v - 1]?.id !== undefined;
    /* khử răng cưa: điểm ảnh nằm trên mép vật (khác id hoặc lệch sáng mạnh với hàng xóm) lấy thêm 3 mẫu lệch pha rồi trung bình */
    {
      const L = RB.l, E: number[] = [];
      for (let i = 0; i < N; i++) L[i] = 0.3 * iR[i] + 0.59 * iG[i] + 0.11 * iB[i];
      for (let y = 1; y < RH - 1; y++) for (let x = 1; x < RW - 1; x++) {
        const q = y * RW + x;
        if (PV[q] !== gen || (dof && coc(PT[q]) > 1.8)) continue;
        const l = L[q], d = Math.max(Math.abs(L[q - 1] - l), Math.abs(L[q + 1] - l), Math.abs(L[q - RW] - l), Math.abs(L[q + RW] - l));
        if (d > 11 && ((PV[q - 1] === gen && id[q - 1] !== id[q]) || (PV[q + 1] === gen && id[q + 1] !== id[q]) || (PV[q - RW] === gen && id[q - RW] !== id[q]) || (PV[q + RW] === gen && id[q + RW] !== id[q]) || (d > 20 && PD[q]))) E.push(q);
        else if (clipIds && ((named(id[q]) || named(id[q - 1]) || named(id[q + 1]) || named(id[q - RW]) || named(id[q + RW])) && (id[q - 1] !== id[q] || id[q + 1] !== id[q] || id[q - RW] !== id[q] || id[q + RW] !== id[q]))) E.push(q);
      }
      const n = E.length > 34000 ? 1 : E.length > 20000 ? 2 : 3, OX = [0.3, -0.34, 0.06], OY = [0.18, 0.1, -0.36], hit = [0, 0, 0];
      for (const q of E) {
        const x = q % RW, y = (q - x) / RW;
        let sr = iR[q], sg = iG[q], sb = iB[q];
        lrId = id[q]; lrA = PA[q]; lrS0 = P0S[q]; lrS1 = P1S[q]; lrT1 = 0;
        for (let j = 0; j < n; j++) {
          gK = 0;
          shadeG(vis(X0 + (x + 0.5 + OX[j]) * dxPx, Y0 + (y + 0.5 + OY[j]) * dyPx));
          sr += cr; sg += cg; sb += cb; nS++;
          if (clipIds) hit[j] = vid;
        }
        if (clipIds) for (const w of [id[q], ...hit.slice(0, n)]) if (named(w)) { const L = (cov[w] ??= []); if (L[L.length - 2] !== q) L.push(q, 0); L[L.length - 1] += 1 / (n + 1); }
        iR[q] = sr / (n + 1); iG[q] = sg / (n + 1); iB[q] = sb / (n + 1);
      }
      lrId = 0;
    }
    if (e.dof) dofBlur(RW, RH, e.dof, 1 / HH);
    if (e.bloom) bloomAdd(RW, RH, e.bloom);
    const bmpObj = allocBmp(RW, RH), buf = bmpObj.buf, stride = bmpObj.stride;
    for (let y = 0; y < RH; y++) {
      const ro = 54 + (RH - 1 - y) * stride;
      for (let x = 0; x < RW; x++) {
        // rung nhẹ nửa mức xám: xoá dải màu ở vùng tối chuyển êm
        const q = y * RW + x, p = ro + x * 3, j = ((x * 7 + y * 13) % 8) / 8;
        const r = iR[q] + j, g = iG[q] + j, b = iB[q] + j;
        buf[p] = b < 0 ? 0 : b > 255 ? 255 : b; buf[p + 1] = g < 0 ? 0 : g > 255 ? 255 : g; buf[p + 2] = r < 0 ? 0 : r > 255 ? 255 : r;
      }
    }
    const bmp = encodeBmpDataUri(bmpObj.buf, bmpObj.size), C: Record<string, string> = {}, masks: RayOut['masks'] = {};
    if (clipIds) {
      const bx: Record<number, [number, number, number, number]> = {};
      for (let y = 0, q = 0; y < RH; y++) for (let x = 0; x < RW; x++, q++) {
        const w = clipIds[q];
        if (w >= 0) continue;
        const b = (bx[w] ??= [x, y, x, y]);
        if (x < b[0]) b[0] = x; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y;
      }
      for (const k of Object.keys(bx)) {
        const w = Number(k), nm = Qs[-w - 1]?.id;
        if (!nm) continue;
        const b = bx[w], x0 = b[0] - 2, y0 = b[1] - 2, mw = b[2] - b[0] + 5, mh = b[3] - b[1] + 5, part: Record<number, number> = {}, L = cov[w] ?? [];
        for (let i = 0; i < L.length; i += 2) part[L[i]] = Math.round(255 * Math.min(1, L[i + 1]));
        // ngoài khung hình thì kéo dài giá trị ở biên để mép khung không bị mờ
        const at1 = (x: number, y: number) => { const xx = x < 0 ? 0 : x >= RW ? RW - 1 : x, yy = y < 0 ? 0 : y >= RH ? RH - 1 : y, q = yy * RW + xx; return part[q] ?? (clipIds[q] === w ? 255 : 0); };
        C[nm] = '1';
        masks[nm] = {uri: grayBmpUri(mw, mh, (x, y) => at1(x0 + x, y0 + y)), box: [X0 + x0 * dxPx, Y0 + y0 * dyPx, mw * dxPx, mh * dyPx]};
      }
    }
    return {defs: '', body: '', bmp, bmpBox: [X0, Y0, W, H], clips: C, masks, st: {rays, stops: 0, ms: Date.now() - T0, rw: RW, rh: RH, smp: nS}};
  }

  /* ═════════════ NHÁNH 2: BẢN XUẤT MP4 / NÉT 100 % SVG THUẦN (KHỚP TUYỆT ĐỐI BẢN GỐC) ═════════════ */
  type Sm = {x: number; id: number; r: number; g: number; b: number; t: number; k: number; e: number; X: number; Y: number; Z: number; f: number};
  type Ed = {x: number; a: number; b: number};
  const smp = (x: number, y: number): Sm => {
    gK = 0;
    shadeG(vis(x, y));
    return {x, id: vid, r: cr, g: cg, b: cb, t: vid ? h.dt : 0, k: vid ? gK : 0, e: gE, X: gX, Y: gY, Z: gZ, f: gF};
  };
  const [wq, wg, nq0, ng0, dcL, we] = [12.5, 6.5, 3.1, 1.6, 3.4, 1.6];
  const [stG, stQ] = [6, 12];
  /** hạt sần: hai quãng tám kề nhau pha theo khoảng cách nên hạt đứng yên trên mặt vật khi máy quay tới lui */
  const grain = (k: number, e1: number, X: number, Y: number, Z: number, f: number): number => {
    const l = Math.log2(f * 2.3), i = Math.floor(l), t = l - i, m = 2 ** -i;
    const n = (n3(X * m / e1, Y * m, Z * m / e1) - 0.5) * (1 - t) + (n3(X * m * 0.5 / e1 + 9, Y * m * 0.5, Z * m * 0.5 / e1) - 0.5) * t;
    return 1 + 2 * k * n / Math.sqrt(1 - 2 * t * (1 - t));
  };
  const GSTEP = 1.35 * Math.max(1, HH / 0.5);
  const gritRow = (a: Sm[]): Sm[] => {
    const o2: Sm[] = [];
    for (let i = 0; i < a.length; i++) {
      const A = a[i], B1 = a[i + 1];
      if (A.k > 0.004) {
        const m = grain(A.k, A.e, A.X, A.Y, A.Z, A.f);
        o2.push({...A, r: Math.min(255, A.r * m), g: Math.min(255, A.g * m), b: Math.min(255, A.b * m)});
      } else o2.push(A);
      if (!B1 || A.id !== B1.id || Math.min(A.k, B1.k) * (A.r + A.g + A.b + B1.r + B1.g + B1.b) < 9) continue;
      const w = B1.x - A.x, nn = Math.round(w / GSTEP);
      const zA = 1 / A.f, zB = 1 / B1.f;
      for (let j = 1; j < nn; j++) {
        const s = j / nn, u = (s * zB) / (zA + (zB - zA) * s) || s, v = 1 - s;
        const m = grain(A.k * v + B1.k * s, A.e, A.X + (B1.X - A.X) * u, A.Y + (B1.Y - A.Y) * u, A.Z + (B1.Z - A.Z) * u, A.f * v + B1.f * s);
        o2.push({...A, x: A.x + w * s, r: Math.min(255, (A.r * v + B1.r * s) * m), g: Math.min(255, (A.g * v + B1.g * s) * m), b: Math.min(255, (A.b * v + B1.b * s) * m)});
      }
    }
    return o2;
  };
  const defs: string[] = [], body: string[] = [];
  const clips: Record<string, string[]> = {};
  let prev: Ed[] = [];
  const NR = Math.ceil(H / HH);
  for (let row = 0; row < NR; row++) {
    const y = Y0 + (row + 0.5) * HH;
    const ty = Math.min(NY - 1, Math.floor((y - Y0) / TILE));
    let out: Sm[] = [];
    const eds: Ed[] = [];
    const walk = (A: Sm, B1: Sm) => {
      const w = B1.x - A.x;
      const dc = Math.max(Math.abs(A.r - B1.r), Math.abs(A.g - B1.g), Math.abs(A.b - B1.b));
      if (A.id === B1.id) {
        if ((A.t || B1.t) && !LITE) {
          if (w <= 1.6) return;
          const M = smp((A.x + B1.x) / 2, y);
          walk(A, M);
          out.push(M);
          walk(M, B1);
          return;
        }
        if (w <= (A.id < 0 ? wq : wg) && dc <= dcL) return;
        if (w <= (A.id < 0 ? nq0 : ng0)) return;
        const M = smp((A.x + B1.x) / 2, y);
        walk(A, M);
        out.push(M);
        walk(M, B1);
        return;
      }
      if (w > we) {
        const M = smp((A.x + B1.x) / 2, y);
        walk(A, M);
        out.push(M);
        walk(M, B1);
        return;
      }
      let a0 = A.x, b0 = B1.x;
      for (let i = 0; i < 3; i++) {
        const m = (a0 + b0) / 2;
        const id = S.glassy ? smp(m, y).id : vis(m, y);
        if (id === A.id) a0 = m;
        else b0 = m;
      }
      const xe = (a0 + b0) / 2;
      if (dc > 3) {
        eds.push({x: xe, a: A.id, b: B1.id});
        out.push({...A, x: xe}, {...B1, x: xe});
      }
    };
    let A = smp(X0, y);
    out.push(A);
    let x = X0;
    while (x < X1 - 0.01) {
      const tx = Math.min(NX - 1, Math.floor((x - X0 + 0.01) / TILE));
      const st = TL[ty * NX + tx].p.length ? stG : stQ;
      const nx1 = Math.min(X1, x + st);
      const B1 = smp(nx1, y);
      walk(A, B1);
      out.push(B1);
      A = B1;
      x = nx1;
    }
    let n = out.length;
    let ei = 0;
    for (let i = 0; i + 1 < n; i++) {
      if (out[i].x === out[i + 1].x && ei < eds.length && Math.abs(eds[ei].x - out[i].x) < 1e-6) {
        const E = eds[ei++];
        let w = 0.7;
        let bd = 46;
        for (const p of prev) if (((p.a === E.a && p.b === E.b) || p.b === E.b || p.a === E.a) && Math.abs(p.x - E.x) < bd) {
          bd = Math.abs(p.x - E.x);
          w = Math.max(0.7, bd);
        }
        const lo = i > 0 ? out[i - 1].x : X0, hi = i + 2 < n ? out[i + 2].x : X1;
        out[i] = {...out[i], x: Math.max(lo, E.x - w / 2)};
        out[i + 1] = {...out[i + 1], x: Math.min(hi, E.x + w / 2)};
      }
    }
    prev = eds;
    if (!LITE) {
      out = gritRow(out);
      n = out.length;
    }
    if (o.raster) {
      const rw0 = Math.round(X1 - X0);
      let k = 0;
      for (let i = 0; i < rw0; i++) {
        const xx = X0 + i + 0.5;
        while (k + 2 < n && out[k + 1].x < xx) k++;
        const A0 = out[k], B0 = out[k + 1], w = B0.x - A0.x, t = w < 1e-6 ? 1 : cl((xx - A0.x) / w), q = (row * rw0 + i) * 3;
        o.raster[q] = A0.r + (B0.r - A0.r) * t;
        o.raster[q + 1] = A0.g + (B0.g - A0.g) * t;
        o.raster[q + 2] = A0.b + (B0.b - A0.b) * t;
      }
      continue;
    }
    let s = `<stop offset="0" stop-color="${hex3(out[0].r, out[0].g, out[0].b)}"/>`;
    let nst = 1;
    let last = hex3(out[0].r, out[0].g, out[0].b), same = true;
    let i0 = 0;
    while (i0 < n - 1) {
      const P = out[i0];
      let l0 = -1e9, h0 = 1e9, l1 = -1e9, h1 = 1e9, l2 = -1e9, h2 = 1e9;
      let j = i0 + 1, ok = i0 + 1;
      for (; j < n; j++) {
        const Q1 = out[j];
        const w = Q1.x - P.x;
        if (w < 0.05) {
          if (j === i0 + 1) {
            ok = j;
            break;
          }
          break;
        }
        const s0 = (Q1.r - P.r) / w, s1 = (Q1.g - P.g) / w, s2 = (Q1.b - P.b) / w;
        if (s0 < l0 || s0 > h0 || s1 < l1 || s1 > h1 || s2 < l2 || s2 > h2) break;
        ok = j;
        const tt = tol / w;
        l0 = Math.max(l0, s0 - tt); h0 = Math.min(h0, s0 + tt);
        l1 = Math.max(l1, s1 - tt); h1 = Math.min(h1, s1 + tt);
        l2 = Math.max(l2, s2 - tt); h2 = Math.min(h2, s2 + tt);
      }
      const Q1 = out[ok];
      const cc = hex3(Q1.r, Q1.g, Q1.b);
      if (cc !== last) same = false;
      last = cc;
      s += `<stop offset="${((Q1.x - X0) / W).toFixed(4).replace(/^0(?=\.)/, '')}" stop-color="${cc}"/>`;
      nst++;
      i0 = ok;
    }
    stopsN += nst;
    const ry = (Y0 + row * HH).toFixed(2), rh = (HH + 0.45).toFixed(2);
    if (same) body.push(`<rect x="${X0}" y="${ry}" width="${W}" height="${rh}" fill="${last}"/>`);
    else {
      defs.push(`<linearGradient id="${o.uid}${row}" gradientUnits="userSpaceOnUse" x1="${X0}" y1="0" x2="${X1}" y2="0">${s}</linearGradient>`);
      body.push(`<rect x="${X0}" y="${ry}" width="${W}" height="${rh}" fill="url(#${o.uid}${row})"/>`);
    }
    if (wantClips) {
      let r0 = 0;
      for (let i = 1; i <= n; i++) {
        if (i < n && out[i].id === out[r0].id) continue;
        const id = out[r0].id;
        if (id < 0) {
          const nm = Qs[-id - 1].id;
          if (nm) (clips[nm] ??= []).push(`M${out[r0].x.toFixed(1)} ${ry}H${out[i - 1].x.toFixed(1)}v${rh}H${out[r0].x.toFixed(1)}Z`);
        }
        r0 = i;
      }
    }
  }
  const C: Record<string, string> = {};
  for (const k of Object.keys(clips)) C[k] = clips[k].join('');
  return {defs: defs.join(''), body: body.join(''), clips: C, st: {rays, stops: stopsN, ms: Date.now() - T0}};
};

export let LAST_STATS: RayStats = {rays: 0, stops: 0, ms: 0};
/** đang XEM (Studio / Player) chứ không phải xuất MP4 / ảnh tĩnh */
export const isStudioRay = (): boolean => {
  if (FORCE_PREVIEW) return true;
  if (STUDIO_SHARP_PLAY) return false;
  try {
    return !getRemotionEnvironment().isRendering;
  } catch {
    return false;
  }
};
/** khung cảnh dò khối: build khai báo mọi vật; over = lớp vẽ dán trên mặt phẳng có id (tự bị vật phía trước che).
 *  Xuất MP4: BMP thích ứng 720×405 đủ bóng/AO/độ nhám (chữ, HUD vẫn vector 1080p); `hq` hoặc RenderPathContext 'svg' giữ đường SVG nét đầy đủ.
 *  Trong Studio: đang chạy → Crisp Preview (1 thẻ <image> BMP); dừng hình 150 ms → hiện đúng bản sẽ xuất. */
export const Ray: React.FC<{e: Env; build: (S: Scn) => void; h?: number; tol?: number; over?: Record<string, React.ReactNode>; box?: [number, number, number, number]; /** true = dựng nét đầy đủ dù đang ở đường BMP (Thumbnail) */ hq?: boolean; /** cỡ 1 điểm ảnh BMP (đơn vị khung 960): 0.5 = 1920×1080, dành cho ảnh bìa 1 khung cần đủ dof, bloom, AO; bỏ trống = 720×405 */ px?: number}> = ({e, build, h: h0, tol, over, box, hq, px}) => {
  const uid = useUid();
  const studio = isStudioRay();
  const [sharp, setSharp] = React.useState<((S: Scn) => void) | null>(null);
  React.useEffect(() => {
    if (!studio || FORCE_PREVIEW) return undefined;
    const t = setTimeout(() => setSharp(() => build), SHARPEN_MS);
    return () => clearTimeout(t);
  }, [studio, build]);
  const lite = studio && sharp !== build;
  const path = React.useContext(RenderPathContext), bmp = !lite && !hq && path === 'bmp';
  // cảnh thu nhỏ trong chuyển cảnh truyền h > 0.6: lưới BMP thưa ra theo đúng tỉ lệ
  const h = lite ? PREVIEW_PX : bmp && px ? px : bmp ? (h0 === undefined || h0 <= 0.75 ? RENDER_BMP_PX : h0 * 2) : h0 ?? 1.5;
  const T0 = Date.now();
  setLite(lite);
  let r: RayOut;
  try {
    const S = new Scn(e);
    build(S);
    r = rayTrace(S, {uid, h, tol, x0: box?.[0], y0: box?.[1], x1: box?.[2], y1: box?.[3], wantClips: Boolean(over), bmp});
  } finally {
    setLite(false);
  }
  const ms = Date.now() - T0;
  LAST_STATS = {...r.st, ms};
  return (
    <g>
      {r.bmp && r.bmpBox ? (
        <image x={r.bmpBox[0]} y={r.bmpBox[1]} width={r.bmpBox[2]} height={r.bmpBox[3]} href={r.bmp} preserveAspectRatio="none" />
      ) : (
        <>
          {/* bản thứ hai lệch nửa hàng, mờ 50 %: nội suy dọc giữa 2 hàng nên mép xiên mượt như ảnh gấp đôi độ phân giải */}
          <g id={`${uid}im`} dangerouslySetInnerHTML={{__html: `<defs>${r.defs}</defs>${r.body}`}} />
          <use href={`#${uid}im`} y={h / 2} opacity={0.5} />
        </>
      )}
      {over &&
        Object.keys(over)
          .filter((k) => r.clips[k])
          .map((k) => r.masks?.[k] ? (
            <g key={k}>
              <mask id={`${uid}m${k}`} maskUnits="userSpaceOnUse" x={r.masks[k].box[0]} y={r.masks[k].box[1]} width={r.masks[k].box[2]} height={r.masks[k].box[3]}>
                <image x={r.masks[k].box[0]} y={r.masks[k].box[1]} width={r.masks[k].box[2]} height={r.masks[k].box[3]} href={r.masks[k].uri} preserveAspectRatio="none" />
              </mask>
              <g mask={`url(#${uid}m${k})`}>{over[k]}</g>
            </g>
          ) : (
            <g key={k}>
              <clipPath id={`${uid}c${k}`}>
                <path d={r.clips[k]} />
              </clipPath>
              <g clipPath={`url(#${uid}c${k})`}>{over[k]}</g>
            </g>
          ))}
    </g>
  );
};
/** ảnh dựng MỘT lần (960×540) rồi làm hoạ tiết in: trả về chất liệu dán lên mặt phẳng, nhận đủ ánh sáng, phối cảnh, bóng đổ của cảnh */
const TEX = new Map<string, {p: Uint8Array; w: number; h: number}>();
export const plateTex = (k0: string, make: () => {e: Env; build: (S: Scn) => void}): {p: Uint8Array; w: number; h: number} => {
  // bản xem nhẹ dùng ảnh thưa riêng, không lẫn vào bộ nhớ của bản nét
  const k = LITE ? `${k0}~` : k0, hh = LITE ? 4 : 1;
  let r = TEX.get(k);
  if (!r) {
    const m = make();
    const S = new Scn(m.e);
    m.build(S);
    r = {p: new Uint8Array(960 * (540 / hh) * 3), w: 960, h: 540 / hh};
    rayTrace(S, {uid: `tx${k0}`, h: hh, x0: 0, x1: 960, y0: 0, y1: 540, raster: r.p, wantClips: false});
    TEX.set(k, r);
  }
  return r;
};
/** lấy màu ảnh tại (u: 0 trái → 1 phải, v: 0 trên → 1 dưới), nội suy 2 chiều */
export const texAt = (h: Hit, t: {p: Uint8Array; w: number; h: number}, u: number, v: number, k = 1) => {
  const x = cl(u) * (t.w - 1.001), y = cl(v) * (t.h - 1.001);
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
  const q = (j * t.w + i) * 3, r = q + t.w * 3;
  const f = (c: number) => (t.p[q + c] * (1 - a) + t.p[q + 3 + c] * a) * (1 - b) + (t.p[r + c] * (1 - a) + t.p[r + 3 + c] * a) * b;
  h.r = f(0) * k;
  h.g = f(1) * k;
  h.b = f(2) * k;
};
export {IDF, facing, nrm3, sub3, add3, mul3, cross3, dot3};
