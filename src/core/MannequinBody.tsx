/**
 * MANNEQUIN BODY — nhân vật phim tài liệu điện ảnh (chuẩn CINEMATIC DOCUMENTARY 3D)
 *
 * - Mặt + tóc: `FaceSculpt.tsx`, mỗi nhân vật một `face: FaceSpec` riêng (hốc mắt, mũi, gò má, hàm, tuổi, da, râu, tóc). Da, tóc, vải đều lì.
 * - Bàn tay: bộ 5 ngón 3 khớp `povHand` cho MỌI nhân vật đủ gần; thế tay lấy từ `CoreBody`: restOn (đặt phẳng), gripWrap (nắm cán), holdEdge (cầm hồ sơ),
 *   typeOn (gõ phím), pinchAt (kẹp). Truyền thẳng qua `poseL` / `poseR`, hoặc dùng `holdL` / `holdR` kiểu cũ.
 * - Tư thế ngồi: `sit` — hông trên mặt ghế, đùi ngang, gối gập, bàn chân chạm sàn, vạt áo rủ theo đùi.
 * - Quay nhìn có độ trễ: `lookChain` trả lần lượt mắt → đầu → vai/ngực; cộng nhịp thở, chớp mắt, đảo mắt, chuyển trọng tâm riêng theo `seed`.
 * - Trang phục: vest (ve, túi, khuy, cà vạt, nếp khuỷu), sơ mi, gi-lê, áo khoác phản quang, áo choàng tư pháp.
 * - Mọi tư thế là hàm thuần của tham số truyền vào.
 */
import {add3, axisU, clamp, cross3, depthOf, dot3, facing, hx, ik2, len3, lerp, loc, mix3, rnd, mul3, nrm3, sm, sub3, turn, type Fr, type V3} from './CoreEng';
import {bump, fadeF, fbm, isLite, mulc, n3, plainMat, setc, sstep, type Hit, type Mat, type Scn} from './CoreRay';
import {rimMat, type Rim} from './CoreKit';
import {gripWrap, povHand, restOn, type HandO} from './CoreBody';
import {matteSkin, sculptHead, type FaceSpec, type HairStyle} from './FaceSculpt';

export type {FaceSpec, HairStyle} from './FaceSculpt';
export type Outfit = {
  kind: 'suit' | 'engineer' | 'shirt' | 'robe';
  /** áo ngoài */
  top: string;
  /** ve áo / mảng nhấn / nẹp nhung áo choàng / dải phản quang */
  trim?: string;
  shirt?: string;
  /** bỏ trống = cổ mở, không cà vạt */
  tie?: string;
  pants: string;
  shoes?: string;
  /** vest để mở: thấy sơ mi và thắt lưng */
  open?: boolean;
  belt?: string;
  /** áo gi-lê khoác ngoài sơ mi */
  vest?: string;
  /** xắn tay áo tới giữa cẳng tay (chỉ kind shirt) */
  rolled?: boolean;
  /** áo choàng tư pháp: màu hai vạch cổ (đỏ = High Court) */
  tabs?: string;
};
export type Accessory = 'earpiece' | 'glasses';
/** ngồi: y = cao mặt ghế; knee = bề rộng gối thêm (m), foot = bàn chân lùi/tiến (m) */
export type Sit = {y: number; knee?: number; foot?: number};
export type HandPose = Omit<HandO, 'el'>;
export type MannequinO = {
  p: V3;
  deg: number;
  /** chiều cao (m), mặc định 1.8 */
  H?: number;
  /** nhịp thở */
  f?: number;
  /** pha bước (rad) từ strideAt; bỏ trống = đứng */
  ph?: number;
  /** nửa sải bước (m) */
  st?: number;
  /** ngồi trên ghế */
  sit?: Sit;
  /** nghiêng thân tới trước, xoay ngực (độ) */
  lean?: number;
  twist?: number;
  /** đầu: xoay, cúi (độ). Chỉ dùng khi cần chỉnh tay; bỏ trống thì đầu tự quay theo `gaze` */
  look?: [number, number];
  /** điểm nhìn trong thế giới: ĐẦU quay theo (±68° ngang, ngửa 38°, cúi 58°), tròng mắt lấy nốt phần còn lại (±30°, ±18°).
   *  Bỏ trống cả `look` lẫn `gaze` mà có holdL/holdR thì tự nhìn vào điểm tay đang chạm */
  gaze?: V3;
  /** điểm ĐẦU / VAI đang hướng tới khi quay có độ trễ (lấy từ lookChain); bỏ trống = trùng gaze / giữ nguyên */
  headAt?: V3;
  chestAt?: V3;
  /** nhướng mày −1..1 · há miệng 0..1 · nhếch môi −1..1 */
  brow?: number;
  mouth?: number;
  smile?: number;
  /** hạt giống nhịp chớp mắt, nhịp thở, đảo mắt (mỗi nhân vật một số) */
  seed?: number;
  /** bề ngang vai, ngực: 1 = chuẩn */
  build?: number;
  /** bụng 0..1 */
  belly?: number;
  acc?: Accessory;
  /** mũ bảo hộ: màu */
  hat?: string;
  /** găng tay bảo hộ: màu */
  glove?: string;
  /** đích cổ tay trong hệ CƠ THỂ [trái +, cao, trước], đơn vị mét ở H = 1.8 */
  handL?: V3;
  handR?: V3;
  /** thế tay đầy đủ trong thế giới (restOn, gripWrap, holdEdge, typeOn, pinchAt…): thắng hold và hand. `pole` = hướng khuỷu */
  poseL?: HandPose & {pole?: V3};
  poseR?: HandPose & {pole?: V3};
  /** nắm / tựa / chạm một điểm THẬT trong cảnh (toạ độ thế giới); thắng handL/handR */
  holdL?: Hold;
  holdR?: Hold;
  /** độ nắm 0..1 */
  curl?: number;
  /** ngón trỏ tay phải duỗi thẳng để chỉ */
  point?: number;
  /** màu da (tên cũ `clay` giữ cho tập 1) */
  clay?: string;
  face?: FaceSpec;
  hair?: HairStyle;
  hairCol?: string;
  fit: Outfit;
  rim?: Rim[];
};

/** phần chu kỳ mỗi chân chạm đất: >0.5 nên luôn có lúc hai chân cùng trụ như người thật */
const DUTY = 0.6;
/** đế giày so với cổ chân: gót, khớp ngón (m) */
const ANK_Y = 0.085;
const HEEL_Z = -0.07;
const BALL_Z = 0.112;
/** cổ chân lệch đi bao nhiêu khi bàn chân xoay `pit` độ quanh điểm tì (0, −ANK_Y, z0) đang dính sàn */
const pivot = (pit: number, z0: number): {z: number; y: number} => {
  const a = (pit * Math.PI) / 180;
  return {z: z0 - z0 * Math.cos(a) + ANK_Y * Math.sin(a), y: ANK_Y * Math.cos(a) + z0 * Math.sin(a)};
};
const LAND = -15;
const PUSH = 36;
/**
 * Cổ chân theo pha. Chân trụ: gót chạm → bàn chân áp sàn → nhấc gót quanh khớp ngón; điểm tì luôn đứng yên tuyệt đối.
 * Chân đưa: Hermite khớp cả vị trí lẫn vận tốc ở hai đầu nên không giật. toe = góc mũi giày.
 */
export const stride = (ph: number, st: number, side: number): {z: number; y: number; pit: number; toe: number} => {
  const c0 = ph / (Math.PI * 2) + (side > 0 ? 0 : 0.5) - 0.25 + DUTY / 2;
  const c = c0 - Math.floor(c0);
  const Z = 2 * st * DUTY;
  if (c < DUTY) {
    const q = c / DUTY;
    const land = LAND * (1 - sstep(0, 0.2, q));
    const push = PUSH * sstep(0.56, 1, q);
    const o = push > 0 ? pivot(push, BALL_Z) : pivot(land, HEEL_Z);
    return {z: Z * (1 - 2 * q) + o.z, y: o.y, pit: push + land, toe: land};
  }
  const u = (c - DUTY) / (1 - DUTY);
  const P = pivot(PUSH, BALL_Z);
  const Q = pivot(LAND, HEEL_Z);
  const m = -4 * st * (1 - DUTY);
  const u2 = u * u, u3 = u2 * u;
  const z = (2 * u3 - 3 * u2 + 1) * (-Z + P.z) + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * (Z + Q.z) + (u3 - u2) * m;
  const w = 4 * u * (1 - u);
  return {z, y: lerp(P.y, Q.y, sstep(0, 1, u)) + 0.034 * w * w, pit: lerp(PUSH, LAND, sstep(0, 0.9, u)), toe: lerp(0, LAND, sstep(0, 0.7, u))};
};
/** quãng đã đi (m) → pha bước */
export const strideAt = (dist: number, st: number) => (dist * Math.PI) / (2 * st);

/** độ mở mắt 0..1: chớp nhanh khép, chậm mở, cách nhau 2,5–5 giây, đôi khi chớp kép */
export const blinkAt = (f: number, seed = 1): number => {
  const P = 112;
  const one = (t: number) => (t < 0 || t > 10 ? 0 : t < 3 ? sstep(0, 3, t) : t < 4.5 ? 1 : 1 - sstep(4.5, 10, t));
  let shut = 0;
  for (let i = Math.floor(f / P) - 1; i <= Math.floor(f / P); i++) {
    const t0 = i * P + 8 + rnd(i * 3.1 + seed * 17.3) * 74;
    shut = Math.max(shut, one(f - t0), rnd(i * 5.7 + seed * 9.1) > 0.78 ? one(f - t0 - 13) : 0);
  }
  return 1 - shut;
};

/* ───────────── chuỗi quay nhìn có độ trễ ───────────── */
export type LookKey = {at: number; p: V3};
/** mắt → đầu → vai → thân: mỗi phần đổi hướng sau phần trước một nhịp. keys = [mốc khung, điểm nhìn] theo thứ tự thời gian */
export const lookChain = (f: number, keys: LookKey[]): {gaze: V3; headAt: V3; chestAt: V3} => {
  const at = (delay: number, len: number): V3 => {
    let p = keys[0].p;
    for (let i = 1; i < keys.length; i++) p = mix3(p, keys[i].p, sm(clamp((f - keys[i].at - delay) / len)));
    return p;
  };
  return {gaze: at(0, 6), headAt: at(4, 17), chestAt: at(11, 27)};
};

/* ───────────── vật liệu ───────────── */
/** sống nếp: gờ hẹp nhọn giữa các mảng phẳng (vải dày gấp thật) */
const rdg = (x: number, y: number, z: number) => { const q = 2 * n3(x, y, z) - 1, v = 1.1 - Math.sqrt(q * q + 0.024); return v * v * v; };
/** vải lì: sợi dệt, mảng đậm nhạt, xơ vải; không có đốm bóng */
export const fabric = (col: string, o: {k?: number; seed?: number; fz?: number; paint?: (h: Hit) => void} = {}): Mat => {
  const c = hx(col), sd = o.seed ?? 0, k = o.k ?? 1;
  return (h) => {
    setc(h, c, 0.97 + 0.11 * (fbm(h.lx * 9 + sd, h.ly * 7, h.lz * 9) - 0.5));
    o.paint?.(h);
    if (h.fp < 0.005) mulc(h, 1 + 0.2 * k * (n3(h.x * 420, h.y * 420, h.z * 420) - 0.5) * fadeF(h, 0.004));
    bump(h, 150, 0.14 * k);
    h.gl = 0.012;
    h.gp = 6;
    h.fz = o.fz ?? 0.14;
    h.gk = 0.022 + 0.026 * k;
  };
};
/** vest: đường may giữa thân, đường chiết eo, mép ve hơi bạc */
const suitPaint = (h: Hit) => {
  if (h.lz > 0.02 && Math.abs(h.lx - 0.008) < 0.0022 && h.ly < 0.16) mulc(h, 0.55);
  const d = Math.abs(Math.abs(h.lx) - 0.088 - 0.1 * Math.max(0, h.ly - 0.12));
  if (h.lz > 0.02 && h.ly < 0.3 && h.ly > -0.06 && d < 0.0016) mulc(h, 1 - 0.22 * fadeF(h, 0.003));
};
const tieMat = (col: string): Mat => fabric(col, {k: 0.6, fz: 0.06, paint: (h) => {
  const t = Math.sin((h.lx + h.ly * 0.9) * 330);
  mulc(h, 1 + 0.1 * t * fadeF(h, 0.012));
}});
/** áo khoác phản quang: dải ngang ngực + eo, hai dải đứng qua vai, khoá kéo */
const hivisMat = (o: Outfit): Mat => {
  const T = hx(o.trim ?? '#C9CED2');
  return fabric(o.top, {k: 1.1, fz: 0.1, paint: (h) => {
    const ax = Math.abs(h.lx), y = h.ly, a = Math.min(Math.abs(y - 0.245), Math.abs(y - 0.075)), b = y > 0.245 ? Math.abs(ax - 0.092) : 1, e = Math.min(a, b);
    if (e < 0.034) h.dt = h.fp < 0.01 ? 1 : 0;
    if (e < 0.0245) {
      setc(h, T, 0.86 + 0.16 * n3(h.x * 90, h.y * 90, h.z * 90));
      if (e > 0.0205) mulc(h, 0.72);
      h.em = Math.max(h.em, 0.05);
    }
    if (h.lz > 0.02 && ax < 0.0042) { setc(h, [44, 44, 46]); }
    else if (h.lz > 0.02 && ax < 0.017 && ax > 0.0145) mulc(h, 0.7);
  }});
};

/* ───────────── bàn tay ───────────── */
/** điểm bám của bàn tay lên vật thể.
 *  grip: p nằm trên trục cán (hướng a, bán kính r) · palm: p nằm trên mặt tựa, n là hướng lòng bàn tay ép vào · tip: đầu ngón trỏ chạm p */
export type Hold = {p: V3; touch?: 'grip' | 'palm' | 'tip'; a?: V3; n?: V3; r?: number; curl?: number; pole?: V3; /** ngón cái khoá đè ngón trỏ */ lock?: boolean; sq?: number};
/** giải thế tay của một Hold: lặp vì hướng cẳng tay phụ thuộc vị trí cổ tay */
const poseOf = (h: Hold, sh: V3, pole: V3, s: number, side: 1 | -1): HandPose => {
  const kind = h.touch ?? 'grip';
  let T = h.p, g: HandPose | undefined;
  for (let i = 0; i < 7; i++) {
    const [el, wr] = ik2(sh, T, 0.288 * s, 0.262 * s, pole), fd = nrm3(sub3(wr, el));
    if (kind === 'grip') {
      const a = h.a ?? [0, 1, 0], q = cross3(fd, a);
      const n = len3(q) > 0.05 ? mul3(nrm3(q), dot3(q, h.n ?? sub3(h.p, sh)) < 0 ? 1 : -1) : mul3(h.n ?? [0, -1, 0], -1);
      g = gripWrap(h.p, a, fd, n, side, h.r ?? 0.015, {s, sq: h.sq ?? 0.6, lock: h.lock});
    } else if (kind === 'palm') {
      const N = mul3(h.n ?? [0, -1, 0], -1), dir = nrm3(add3(sub3(h.p, sh), N, -dot3(sub3(h.p, sh), N)));
      g = restOn(add3(h.p, dir, -0.062 * s), N, dir, side, {s, reach: 0.98});
    } else {
      const N = mul3(h.n ?? [0, -1, 0], -1), d = nrm3(add3(fd, N, -0.18)), n = nrm3(sub3(N, mul3(d, dot3(N, d)))), tip = add3(h.p, N, 0.0068 * s);
      const r = mul3(cross3(n, d), side), w = add3(add3(add3(tip, d, -0.172 * s), r, 0.027 * s), n, 0.026 * s);
      const fold = (a: number, b: number): V3 => add3(add3(add3(w, d, a * s), r, b * s), n, -0.03 * s);
      g = {w, d, n, side, s, tips: [tip, fold(0.098, -0.006), fold(0.088, 0.012), fold(0.078, 0.028)], thumb: add3(add3(add3(w, d, 0.092 * s), r, -0.034 * s), n, -0.03 * s), curl: 0.5};
    }
    T = g.w;
  }
  return g!;
};
/** nhật ký tư thế cho script kiểm tra góc nhìn và độ xuyên thân (scripts/check_body.mjs); bình thường để trống */
export type BodyRec = {s: number; eye: V3; head: V3; eyeDir: V3; gaze?: V3; locked: boolean; arms: {side: number; hold: boolean; pen: number; reach: number}[]};
export const bodyLog: {on?: (r: BodyRec) => void} = {};
/** góc quay đầu [xoay, cúi] (độ) để mặt hướng về điểm g, tính từ gốc cổ n theo hệ thân B */
const headTo = (n: V3, B: Fr, g: V3, s: number): [number, number] => {
  // tâm hai mắt cao hơn gốc cổ chừng 10 cm và nhô ra trước 6 cm
  const v = sub3(g, add3(add3(n, B.u, 0.1 * s), B.f, 0.05 * s)), x = dot3(v, B.l), y = dot3(v, B.u), z = dot3(v, B.f);
  const yw = (Math.atan2(x, z) * 180) / Math.PI, pt = (Math.atan2(-y, Math.hypot(x, z)) * 180) / Math.PI;
  return [clamp(yw * 0.9, -68, 68), clamp(Math.max(pt * 0.8, pt - 13), -38, 60)];
};
/** lực đẩy đưa điểm p (bán kính ra) ra khỏi khối thân; trả [hướng đẩy, độ lún] trong hệ thân TF, gốc hông */
const bodyPush = (hip: V3, TF: Fr, p: V3, ra: number, s: number, w1: number): [V3, number] => {
  const v = sub3(p, hip), x = dot3(v, TF.l) / s, y = dot3(v, TF.u) / s, z = dot3(v, TF.f) / s;
  // nửa bề ngang theo độ cao: hông, eo, ngực; ngoài đoạn này coi như không còn thân
  const lv = sstep(-0.24, -0.16, y) * sstep(0.5, 0.44, y);
  if (lv <= 0) return [[0, 0, 0], 0];
  const W = (0.15 + 0.024 * sstep(0.12, 0.34, y) + 0.008 * sstep(0.02, -0.1, y)) * w1 + ra, D = 0.118 + ra;
  const e = Math.hypot(x / W, z / D);
  if (e >= 1) return [[0, 0, 0], 0];
  // ưu tiên đẩy ra trước và ra ngoài, không bao giờ đẩy vòng ra sau lưng
  const g = nrm3([x / (W * W), 0, Math.max(z, -0.02) / (D * D) + 0.6]);
  const dep = (1 - e) * Math.min(W, D) * lv;
  return [add3(mul3(TF.l, g[0]), TF.f, g[2]), dep];
};
/** bàn tay của nhân vật ở xa (< 13 điểm ảnh): lòng tay + 4 ngón 2 đốt, cùng dáng với bộ đủ khớp */
const farHand = (S: Scn, m: Mat, w: V3, d: V3, n0: V3, s: number, curl: number, side: number, point = 0) => {
  const u = nrm3(d), n = nrm3(sub3(n0, mul3(u, dot3(n0, u)))), a = mul3(cross3(u, n), side);
  const at = (x: number, y: number, z: number): V3 => add3(add3(add3(w, a, x * s), u, y * s), n, z * s);
  S.grp(m, {o: w});
  S.cap(at(0, -0.012, 0), at(0, 0.02, 0), 0.0225 * s, 0.024 * s, {k: 0.01 * s});
  S.ell(at(0, 0.052, 0.002), [0.037 * s, 0.047 * s, 0.0165 * s], {l: a, u, f: n}, {k: 0.02 * s});
  if (isLite()) { S.cap(at(0, 0.085, 0.004), at(0, 0.14, 0.02 + curl * 0.04), 0.024 * s, 0.014 * s, {k: 0.012 * s}); return; }
  const L = [0.066, 0.075, 0.07, 0.055];
  for (let i = 0; i < 4; i++) {
    const x = 0.027 - i * 0.018, cu = i === 0 ? curl * (1 - point) : curl, a1 = 0.18 + cu * 1.05, a2 = a1 + 0.22 + cu * 1.15, l1 = L[i] * 0.54, l2 = L[i] * 0.5, y0 = 0.09 - Math.abs(i - 1.2) * 0.004;
    const y1 = y0 + l1 * Math.cos(a1), z1 = l1 * Math.sin(a1);
    S.chain([at(x, y0 - 0.012, 0), at(x * 1.04, y1, z1), at(x * 1.02, y1 + l2 * Math.cos(a2), z1 + l2 * Math.sin(a2))], [0.0094 * s, 0.0086 * s, 0.007 * s], {k: 0.004 * s});
  }
  S.chain([at(0.025, 0.022, 0.006), at(0.048, 0.052, 0.018 + curl * 0.008), at(0.047 - curl * 0.014, 0.082, 0.03 + curl * 0.016)], [0.0125 * s, 0.0102 * s, 0.0082 * s], {k: 0.01 * s});
};
/** mũ bảo hộ ôm sọ: vòm có gờ sống, vành, lưỡi trai, quai */
const hardHat = (S: Scn, o: V3, F: Fr, s: number, m: Mat, strap: Mat) => {
  const q = (x: number, y: number, z: number): V3 => loc(o, F, [x * s, y * s, z * s]);
  S.grp(m, {o, F});
  S.ell(q(0, 0.05, -0.014), [0.1 * s, 0.088 * s, 0.122 * s], F, {k: 0.008 * s});
  // ba gờ sống dọc vòm
  for (const x of [-0.024, 0, 0.024]) S.ell(q(x, 0.05, -0.014), [0.0065 * s, (0.0925 - Math.abs(x) * 0.12) * s, 0.112 * s], F, {k: 0.01 * s});
  S.box(q(0, -0.0405, 0), [0.2 * s, 0.085 * s, 0.2 * s], 0.003 * s, F, {cut: true, k: 0.003 * s});
  S.ell(q(0, 0.0475, 0.002), [0.1065 * s, 0.0046 * s, 0.132 * s], F, {k: 0.006 * s}).ell(q(0, 0.044, 0.068), [0.08 * s, 0.0044 * s, 0.078 * s], turn(F, 0, 8, 0), {k: 0.008 * s});
  S.grp(strap, {cast: false});
  for (const d of [-1, 1]) S.chain([q(d * 0.087, 0.055, -0.002), q(d * 0.0855, -0.03, 0.004), q(d * 0.05, -0.096, 0.036)], [0.0024 * s]);
};

/* ───────────── toàn thân ───────────── */
/** cỡ hiển thị (điểm ảnh khung 960) của vật dài L mét tại p */
const pxAt = (S: Scn, p: V3, L: number) => { const c = S.e.c; return (c.F * L) / Math.max(0.12, Math.hypot(p[0] - c.X, p[1] - c.Y, p[2] - c.Z)); };
export type MannequinOut = {head: V3; HF: Fr; hip: V3; TF: Fr; chest: V3; s: number; wr: [V3, V3]; el: [V3, V3]};
/** bán kính nhoè (px, khung 960) do độ sâu trường ảnh tại điểm p: người đứng ngoài vùng nét thì dựng gọn, mắt không phân biệt được */
const softAt = (S: Scn, p: V3): number => { const d = S.e.dof; if (!d) return 0; const t = Math.max(0.2, depthOf(S.e.c, p)); return Math.min(d.max ?? 5, Math.max(0, (t > d.z ? 1 / d.z - 1 / t : (1 / t - 1 / d.z) * (d.near ?? 0.35)) * d.z * d.k)); };
export const mannequin = (S: Scn, o: MannequinO): MannequinOut => {
  const s = (o.H ?? 1.8) / 1.8, f = o.f ?? 0, sd0 = o.seed ?? 1, B = facing(o.deg), sit = o.sit;
  const walk = o.ph !== undefined && !sit, ph = o.ph ?? 0, st = o.st ?? 0.33, w1 = o.build ?? 1, bl = o.belly ?? 0;
  const K = o.fit.kind, suit = K === 'suit', robe = K === 'robe', eng = K === 'engineer';
  // nhịp sống: thở, đổi trọng tâm, lắc đầu rất nhẹ — mỗi người một pha
  const breath = Math.sin(f * 0.068 + sd0 * 1.9) * 0.0036, idle = walk ? 0 : 1;
  const sway = idle * (Math.sin(f * 0.021 + sd0 * 2.3) * 0.0075 + Math.sin(f * 0.0093 + sd0) * 0.006) * (sit ? 0.35 : 1);
  const bob = walk ? -0.045 * Math.cos(ph) ** 2 : 0;
  const R = o.rim ?? [], w = (m: Mat): Mat => (R.length ? rimMat(m, R) : m);
  const bpx = pxAt(S, add3(o.p, [0, 1.1, 0]), 1.75 * s), blur = softAt(S, add3(o.p, [0, 1.3 * s, 0])), lod = isLite() ? 0 : bpx > 165 && blur < 1.3 ? 2 : bpx > 60 && blur < 4.4 ? 1 : 0;
  const spec: FaceSpec = {skin: o.clay ?? '#C9A088', ...o.face}, skinCol = spec.skin!;
  const skinM = w(matteSkin(skinCol, {seed: sd0}));
  const topM = w(eng ? hivisMat(o.fit) : fabric(o.fit.top, {seed: sd0, paint: suit ? suitPaint : undefined}));
  const slvM = w(fabric(o.fit.top, {seed: sd0 + 4})), trimM = w(fabric(o.fit.trim ?? o.fit.top, {seed: sd0 + 2, k: 0.9}));
  const shirtM = w(fabric(o.fit.shirt ?? '#D9DCE0', {k: 0.55, fz: 0.08})), pantM = w(fabric(o.fit.pants, {seed: sd0 + 6}));
  const shoeM = w(plainMat(o.fit.shoes ?? '#1A1613', 0.09, 12, {n: 0.3, fr: 40, grit: 0.05})), hornM = w(plainMat('#1C1815', 0.1, 14)), metalM = w(plainMat('#8C8678', 0.25, 18, {grit: 0.04}));
  const hairCol = o.hairCol ?? '#3A2F2B';

  const hip = add3(loc(o.p, B, [sway * s, 0, 0]), [0, 1, 0], sit ? sit.y + 0.1 * s : (0.985 + bob) * s);
  const PF = turn(B, walk ? Math.sin(ph + Math.PI / 2) * -5 : 0, 0, walk ? Math.sin(ph) * 1.6 : sway * 95);
  // vai/ngực xoay theo điểm nhìn với độ trễ riêng (chestAt), không quay cứng cả người; tay đang tì vật thì chỉ xoay ít để không rời điểm chạm
  let tw = o.twist ?? 0;
  if (o.chestAt) { const v = sub3(o.chestAt, o.p), yw = (Math.atan2(dot3(v, B.l), dot3(v, B.f)) * 180) / Math.PI; const m = o.poseL || o.poseR || o.holdL || o.holdR ? 11 : 26; tw += clamp(yw * 0.38, -m, m); }
  const TF = turn(B, tw + (walk ? Math.sin(ph + Math.PI / 2) * 6 : 0), (o.lean ?? 0) + (walk ? 2.5 : 0) + breath * 90, walk ? 0 : -sway * 60);
  const t = (x: number, y: number, z: number): V3 => loc(hip, TF, [x * s, y * s, z * s]);

  /* ───── chân ───── */
  const legs = [1, -1].map((sd) => {
    const A = loc(hip, PF, [sd * 0.092 * s, -0.03 * s, 0]);
    let ank: V3, pole: V3, pit = 0, toe = 0;
    if (sit) {
      ank = add3(loc(o.p, B, [sd * (0.115 + (sit.knee ?? 0)) * s, 0, (0.45 + (sit.foot ?? 0) + sd * 0.025) * s]), [0, 1, 0], ANK_Y * s);
      pole = add3(add3(B.f, [0, 1, 0], 1.1), B.l, sd * (0.12 + (sit.knee ?? 0)));
    } else {
      const g = walk ? stride(ph, st / s, sd) : {z: sd * 0.018, y: ANK_Y, pit: 0, toe: 0};
      ank = add3(loc(o.p, B, [sd * (walk ? 0.078 : 0.122) * s, 0, g.z * s]), [0, 1, 0], g.y * s);
      pole = add3(B.f, B.l, sd * 0.09); pit = g.pit; toe = g.toe;
    }
    const [kn, an] = ik2(A, ank, (walk ? 0.462 : sit ? 0.452 : 0.4465) * s, (walk ? 0.445 : sit ? 0.432 : 0.4275) * s, pole), Y = turn(B, sd * (walk ? 4 : 11));
    return {A, kn, an, FF: turn(Y, 0, pit), TT: turn(Y, 0, toe)};
  });
  const foldLeg = lod < 2 ? {} : {dzA: 0.008 * s, dz: (x: number, y: number, z: number) => {
    let m = 9;
    for (const {kn, an} of legs) m = Math.min(m, Math.hypot(x - kn[0], y - kn[1], z - kn[2]), Math.hypot(x - an[0], y - an[1], z - an[2]) * 0.8);
    return -s * rdg(x * 9, y * 26 + n3(x * 7, y * 5, z * 7) * 3, z * 9) * (0.0018 + 0.0055 * Math.exp(-Math.pow(m / (0.11 * s), 2)));
  }};
  S.grp(pantM, {o: hip, F: PF, ...foldLeg});
  S.ell(loc(hip, PF, [0, 0, -0.006 * s]), [0.156 * w1 * s, 0.13 * s, 0.116 * s], PF, {k: 0.035 * s});
  for (const L of legs) {
    S.cap(L.A, L.kn, 0.092 * s, 0.064 * s, {k: 0.035 * s});
    S.cap(L.kn, add3(L.an, nrm3(sub3(L.kn, L.an)), 0.02 * s), 0.063 * s, 0.053 * s, {k: 0.014 * s});
    if (lod) S.tor(add3(L.an, nrm3(sub3(L.kn, L.an)), 0.035 * s), 0.044 * s, 0.013 * s, axisU(sub3(L.kn, L.an)), 1, {k: 0.012 * s});
  }
  if (eng && lod) { S.grp(w(plainMat('#C9CED2', 0.05, 10, {n: 0.1, fr: 60, grit: 0.05})), {cast: false}); for (const L of legs) S.cyl(mix3(L.kn, L.an, 0.42), 0.036 * s, 0.0635 * s, 0.0625 * s, axisU(sub3(L.an, L.kn)), 0.002); }
  S.grp(shoeM, {o: o.p});
  for (const L of legs) {
    const at = (x: number, y: number, z: number): V3 => loc(L.an, L.FF, [x * s, y * s, z * s]);
    const ball = add3(at(0, -ANK_Y, BALL_Z), L.TT.u, 0.019 * s), tt = (x: number, y: number, z: number): V3 => loc(ball, L.TT, [x * s, y * s, z * s]);
    S.ell(at(0, -0.034, -0.01), [0.042 * s, 0.045 * s, 0.056 * s], L.FF).ell(at(0, -0.045, 0.065), [0.044 * s, 0.034 * s, 0.07 * s], L.FF, {k: 0.03 * s});
    S.box(at(0, -0.076, 0.021), [0.0385 * s, 0.009 * s, 0.088 * s], 0.008 * s, L.FF, {k: 0.01 * s});
    // mũi giày gập ở khớp ngón
    S.ell(tt(0, 0.012, 0.022), [0.044 * s, 0.027 * s, 0.056 * s], L.TT, {k: 0.022 * s}).box(tt(0, -0.01, 0.028), [0.038 * s, 0.009 * s, 0.044 * s], 0.008 * s, L.TT, {k: 0.01 * s});
  }

  /* ───── thân ───── */
  const er = (x: number, y: number, z: number): V3 => [x * s, y * s, z * s], shX = 0.17 * w1;
  /** nếp vải thân: dồn quanh eo/khuy, rủ dọc phía tà; ngực và ve phẳng */
  const lc = (x: number, y: number, z: number): V3 => { const X = x - hip[0], Y = y - hip[1], Z = z - hip[2]; return [(X * TF.l[0] + Y * TF.l[1] + Z * TF.l[2]) / s, (X * TF.u[0] + Y * TF.u[1] + Z * TF.u[2]) / s, (X * TF.f[0] + Y * TF.f[1] + Z * TF.f[2]) / s]; };
  const foldBody = (a: number, dr = 0) => (lod < 2 ? {} : {dzA: (a + dr) * 1.3 * s + 0.002, dz: (x: number, y: number, z: number) => {
    const [X, Y, Z] = lc(x, y, z), w0 = n3(X * 5 + 2 + sd0, Y * 3, Z * 5) * 2.4, r2 = rdg(X * 8 + 4, Y * 17 + w0 * 1.7 + Math.abs(X) * 11, Z * 8), wa = Math.exp(-Math.pow((Y - 0.12) / 0.1, 2));
    const q = r2 * (0.16 + 0.84 * wa) * sstep(0.36, 0.2, Y), v = dr > 0 ? rdg(X * 17 + w0, Y * 1.6, Z * 17 + 5) * (0.35 + 0.65 * sstep(0.42, 0.1, Y)) * (Z > 0 ? sstep(0.052, 0.1, Math.abs(X)) : 1) : 0;
    return -s * (a * q + dr * v);
  }});
  const torso = (g: number) => {
    S.ell(t(0, 0.35, 0.002), er(0.176 * w1 + breath + g, 0.168 + g, 0.12 + breath + g), TF, {k: 0.12 * s});
    S.ell(t(0, 0.235, 0.002 + 0.012 * bl), er(0.16 * w1 + g, 0.17, 0.114 + g + 0.02 * bl), TF, {k: 0.12 * s});
    S.ell(t(0, 0.12, 0.022 * bl), er(0.15 * w1 + g + 0.012 * bl, 0.2, 0.108 + g + 0.03 * bl), TF, {k: 0.12 * s});
  };
  const yoke = (g: number) => {
    for (const sd of [-1, 1]) S.cap(t(sd * 0.032, 0.47, -0.016), t(sd * shX, 0.424, -0.008), (0.048 + g) * s, (0.06 + g) * s, {k: 0.04 * s});
  };
  const front = (x: number, y: number): V3 => S.surf(t(x, y, 0.4), mul3(TF.f, -1), 0.5 * s);
  /** cắt bỏ phần vải nằm bên phải đường a→b (nhìn từ trước, toạ độ x·sd, y): cạnh thẳng, sắc như may thật */
  const trimTo = (a: number[], b: number[], sd = 1, half = 0.6) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    const u = nrm3(add3(mul3(TF.l, (sd * dx) / L), TF.u, dy / L)), n = nrm3(add3(mul3(TF.l, (sd * dy) / L), TF.u, -dx / L));
    S.box(add3(t((sd * (a[0] + b[0])) / 2, (a[1] + b[1]) / 2, 0), n, 0.3 * s), er(0.3, half, 0.4), 0.0015 * s, {l: n, u, f: TF.f}, {cut: true});
  };
  const noBack = () => S.box(t(0, 0.3, -0.27), er(0.4, 0.5, 0.3), 0.002 * s, TF, {cut: true});
  const neckBase = (g: number) => S.cap(t(0, 0.455, -0.01), t(0, 0.505, -0.008), (0.074 + g) * s, (0.052 + g) * s, {k: 0.045 * s});
  /** khoét quanh cổ cho lá cổ sơ mi lộ hẳn ra ngoài ve áo */
  const neckCut = () => S.ell(t(0, 0.538, 0.04), er(0.084, 0.052, 0.086), TF, {cut: true, k: 0.004 * s});
  /** nẹp hoặc cà vạt: thân nới g, rộng wa ở ya và wb ở yb */
  const band = (g: number, wa: number, ya: number, wb: number, yb: number) => {
    torso(g); neckBase(g); noBack();
    for (const sd of [-1, 1]) trimTo([wa, ya], [wb, yb], sd);
    trimTo([0.3, yb], [-0.3, yb]);
    trimTo([-0.3, ya], [0.3, ya]);
  };
  /** tà áo dưới thắt lưng: đứng thì buông tới y0, ngồi thì rủ theo đùi */
  const skirt = (wx: number, dz: number, y0: number) => {
    if (sit) {
      S.ell(t(0, 0.0, 0.0), er(wx, 0.16, dz), TF, {k: 0.08 * s});
      for (const L of legs) S.cap(add3(L.A, [0, 0.012 * s, 0]), add3(add3(L.A, sub3(L.kn, L.A), 0.42), [0, 0.012 * s, 0]), 0.1 * s, 0.088 * s, {k: 0.05 * s});
      S.box(add3(hip, [0, -0.29 * s, 0]), er(0.6, 0.2, 0.6), 0.006 * s, undefined, {cut: true, k: 0.01 * s});
    } else {
      S.ell(t(0, y0 + 0.21, 0.004), er(wx, 0.36, dz), TF, {k: 0.09 * s});
      for (const L of legs) S.cap(L.A, add3(L.A, sub3(L.kn, L.A), 0.5), 0.104 * s, 0.09 * s, {k: 0.05 * s});
      S.box(t(0, y0 - 0.18, 0), er(0.4, 0.18, 0.4), 0.004 * s, TF, {cut: true});
    }
  };

  /** không cà vạt: cổ sơ mi mở khuy trên, lộ hõm cổ */
  const bare = suit && !o.fit.tie && lod > 0;
  /** khoét chữ V thẳng: nón có trục nằm ngay trên mặt ngực, đỉnh ở (y0) và nửa bề rộng r tại y1 */
  const vee = (y0: number, z0: number, y1: number, z1: number, r: number, r0 = 0.001) => { const a = t(0, y0, z0), v = sub3(t(0, y1, z1), a); S.cyl(a, len3(v), r0 * s, r * s, axisU(v), 0.0008 * s, {cut: true}); };
  if (suit) {
    const open = o.fit.open ?? false;
    if (bare) { S.grp(skinM, {o: hip, F: TF}); torso(-0.0035); neckBase(-0.0035); S.box(t(0, 0.1, 0), er(0.4, 0.22, 0.4), 0.002 * s, TF, {cut: true}); }
    S.grp(shirtM, {o: hip, F: TF});
    torso(0);
    S.ell(t(0, 0.06, 0), er(0.152, 0.1, 0.116), TF, {k: 0.04 * s});
    S.box(t(0, -0.16, 0), er(0.3, 0.2, 0.3), 0.004 * s, TF, {cut: true});
    neckBase(0); if (bare) vee(0.365, 0.108, 0.56, 0.05, 0.05);
    const knot = front(0, 0.478);
    // áo khoác: vỏ dày phủ ngoài, khoét chữ V thật để lộ sơ mi, vạt trước lượn cong
    S.grp(topM, {o: hip, F: TF, ...foldBody(0.0085)});
    torso(0.011); yoke(0.002); skirt(0.186 * w1 + 0.01 * bl, 0.15 + 0.022 * bl, -0.27);
    const y0 = open ? -0.2 : 0.14, r0 = open ? 0.058 : 0.012, vz = (open ? 0.112 : 0.132) + 0.02 * bl;
    if (open) S.cyl(t(0, y0, vz), (0.54 - y0) * s, r0 * s, 0.086 * s, TF, 0.003 * s, {cut: true}); else vee(y0, 0.136 + 0.024 * bl, 0.56, 0.082, 0.104, 0.002); neckCut();
    if (!open && !sit) S.box(t(0.0, -0.235, 0.17), er(0.034, 0.034, 0.12), 0.004 * s, turn(TF, 0, 0, 45), {cut: true, k: 0.006 * s});
    const btn = open || lod === 0 ? [] : [front(0.014, 0.135), front(0.014, 0.045)], pk = lod ? front(0.112 * w1, 0.352) : t(0, 0, 0), fl = lod === 2 && !sit ? [-1, 1].map((d) => front(d * 0.108 * w1, -0.045)) : [];
    // ve áo: lớp vải thứ hai dày hơn áo, cắt thẳng theo mép trong, mép ngoài và đường xẻ ve nên cạnh sắc như may thật
    const A2 = [open ? 0.06 : 0.004, 0.125], B2 = [open ? 0.136 : 0.122, 0.392], C2 = [0.07, 0.545];
    if (lod) for (const sd of [-1, 1]) {
      S.grp(trimM, {o: hip, F: TF});
      torso(0.0185); yoke(0.0095);
      if (open) S.cyl(t(0, y0, vz), (0.54 - y0) * s, r0 * s, 0.086 * s, TF, 0.002 * s, {cut: true}); else vee(y0, 0.136 + 0.024 * bl, 0.56, 0.082, 0.104, 0.002); neckCut();
      noBack();
      S.box(t(-sd * 0.3, 0.3, 0), er(0.3, 0.5, 0.4), 0.002 * s, TF, {cut: true});
      trimTo(A2, B2, sd);
      trimTo(B2, C2, sd);
      // khuyết ve: khe chữ V giữa ve và cổ áo
      const nu = nrm3(add3(mul3(TF.l, sd * 0.93), TF.u, 0.36));
      S.box(t(sd * 0.128, 0.436, 0.1), er(0.034, 0.0075, 0.2), 0.001 * s, {l: nu, u: nrm3(cross3(TF.f, nu)), f: TF.f}, {cut: true});
    }
    if (btn.length) { S.grp(hornM, {cast: false}); for (const b of btn) S.ell(b, er(0.0092, 0.0092, 0.0042), TF); }
    if (lod === 2) {
      // túi ngực viền + nắp túi hông
      S.grp(trimM, {o: hip, F: TF, cast: false});
      S.box(add3(pk, TF.f, -0.001 * s), er(0.042, 0.0105, 0.0045), 0.002 * s, turn(TF, 12, 0, 5));
      fl.forEach((p, i) => S.box(add3(p, TF.f, -0.001 * s), er(0.062, 0.021, 0.0055), 0.003 * s, turn(TF, i ? 22 : -22, 0, i ? 3 : -3)));
    }
    if (o.fit.tie) {
      S.grp(w(tieMat(o.fit.tie)), {o: hip, F: TF});
      band(0.0065, 0.0285, 0.17, 0.0115, 0.475);
      S.ell(add3(knot, TF.f, 0.004 * s), er(0.0165, 0.0155, 0.011), TF, {k: 0.006 * s});
    } else if (lod) {
      S.grp(shirtM, {o: hip, F: TF});
      band(0.003, 0.0125, 0.06, 0.0125, bare ? 0.358 : 0.47);
    }
  } else if (robe) {
    // áo choàng tư pháp dân sự (từ 10/2008): vải gabardine sẫm, hai nẹp nhung dọc thân, cổ đứng, hai vạch màu ở cổ; không tóc giả, không dải cổ trắng
    S.grp(topM, {o: hip, F: TF, ...foldBody(0.004, 0.016)});
    torso(0.022); yoke(0.015); neckBase(0.012); skirt(0.225 * w1, 0.185, -0.42);
    if (lod) {
      const tb = [-1, 1].map((d) => front(d * 0.041, 0.452));
      for (const sd of [-1, 1]) {
        // nẹp nhung chạy từ cổ xuống tà, chừa khe khoá ở giữa
        S.grp(trimM, {o: hip, F: TF});
        torso(0.0275); yoke(0.0195); neckBase(0.0165); noBack();
        S.box(t(-sd * 0.3022, 0.2, 0), er(0.3, 0.6, 0.4), 0.002 * s, TF, {cut: true});
        trimTo([0.05, -0.3], [0.056, 0.42], sd); trimTo([0.056, 0.42], [0.066, 0.56], sd);
      }
      S.grp(w(fabric(o.fit.tabs ?? '#8E1D22', {k: 0.5})), {o: hip, F: TF, cast: false});
      tb.forEach((p, i) => S.box(add3(add3(p, TF.f, 0.0065 * s), TF.u, -0.004 * s), er(0.0115, 0.036, 0.0032), 0.0012 * s, turn(TF, i ? 16 : -16, -30, i ? 5 : -5)));
    }
  } else {
    const base = eng ? 0.016 : 0.004;
    S.grp(topM, {o: hip, F: TF, ...foldBody(eng ? 0.011 : 0.0075, eng ? 0 : 0.002)});
    torso(base); yoke(eng ? 0.012 : 0);
    if (eng) {
      // áo khoác bảo hộ phồng, bo gấu dưới hông
      S.ell(t(0, -0.05, 0), er(0.209 * w1, 0.36, 0.172), TF, {k: 0.07 * s});
      S.box(t(0, -0.29, 0), er(0.3, 0.17, 0.3), 0.01 * s, TF, {cut: true, k: 0.008 * s});
    } else {
      S.ell(t(0, 0.07, 0.02 * bl), er(0.158 * w1 + 0.012 * bl, 0.1, 0.12 + 0.03 * bl), TF, {k: 0.04 * s});
      S.box(t(0, -0.16, 0), er(0.3, 0.2, 0.3), 0.004 * s, TF, {cut: true});
    }
    neckBase(eng ? 0.008 : 0);
    if (eng && lod) {
      const pk = [-1, 1].map((sd) => front(sd * 0.095, 0.335));
      S.grp(slvM, {o: hip, F: TF, cast: false});
      pk.forEach((p, i) => { const G = turn(TF, i ? 20 : -20); S.box(p, er(0.036, 0.04, 0.008), 0.006 * s, G).box(add3(p, TF.u, 0.034 * s), er(0.038, 0.012, 0.0125), 0.004 * s, G); });
      if (lod === 2) { S.grp(w(plainMat('#1E2024', 0.1, 12, {grit: 0.04})), {cast: false}); S.box(add3(add3(pk[1], TF.u, 0.035 * s), TF.f, 0.012 * s), er(0.017, 0.032, 0.009), 0.004 * s, TF).cap(add3(add3(pk[1], TF.u, 0.065 * s), TF.f, 0.012 * s), add3(add3(add3(pk[1], TF.u, 0.125 * s), TF.f, 0.004 * s), TF.l, 0.008 * s), 0.0028 * s); }
    } else if (lod && !o.fit.vest) {
      S.grp(topM, {o: hip, F: TF});
      band(0.008, 0.012, 0.065, 0.012, 0.47);
      const bt = [0.13, 0.215, 0.3, 0.385].map((y) => front(0, y));
      if (lod === 2) { S.grp(w(plainMat('#C9C4B8', 0.08, 14)), {cast: false}); for (const b of bt) S.ell(b, er(0.0052, 0.0052, 0.0025), TF); }
    }
    if (o.fit.vest) {
      // gi-lê len/dạ: thân riêng dày hơn sơ mi, cổ chữ V, lỗ tay khoét
      S.grp(w(fabric(o.fit.vest, {k: 1.2, seed: sd0 + 8})), {o: hip, F: TF, ...foldBody(0.006)});
      torso(0.0145); S.ell(t(0, 0.07, 0.02 * bl), er(0.166 * w1, 0.13, 0.13), TF, {k: 0.04 * s});
      for (const sd of [-1, 1]) S.cap(t(sd * 0.05, 0.47, -0.014), t(sd * 0.12, 0.44, -0.012), 0.062 * s, 0.064 * s, {k: 0.03 * s});
      neckCut();
      S.cyl(t(0, 0.24, 0.13), 0.32 * s, 0.006 * s, 0.088 * s, TF, 0.003 * s, {cut: true}).box(t(0, -0.2, 0), er(0.3, 0.2, 0.3), 0.004 * s, TF, {cut: true});
      for (const sd of [-1, 1]) S.ell(t(sd * (shX + 0.035), 0.4, -0.006), er(0.062, 0.1, 0.1), TF, {cut: true, k: 0.006 * s});
      if (lod === 2) { const bt = [0.02, 0.09, 0.16, 0.225].map((y) => front(0, y)); S.grp(hornM, {cast: false}); for (const b of bt) S.ell(b, er(0.0066, 0.0066, 0.003), TF); }
    }
    if (o.fit.tie && lod) { S.grp(w(tieMat(o.fit.tie)), {o: hip, F: TF}); band(0.0105, 0.0285, o.fit.vest ? 0.26 : 0.09, 0.0115, 0.475); S.ell(add3(t(0, 0.478, 0.07), TF.f, 0.012 * s), er(0.0165, 0.0155, 0.011), TF, {k: 0.006 * s}); }
  }
  /* thắt lưng nổi khối + khoá */
  if (lod && ((suit && o.fit.open) || (K === 'shirt' && !o.fit.vest))) {
    S.grp(w(plainMat(o.fit.belt ?? '#241C17', 0.08, 12, {grit: 0.05})), {o: hip, F: TF});
    S.ell(t(0, 0.045, 0), er(0.169 * (suit ? 1 : w1), 0.3, 0.13), TF);
    S.box(t(0, 0.265, 0), er(0.3, 0.2, 0.3), 0.004 * s, TF, {cut: true}).box(t(0, -0.175, 0), er(0.3, 0.2, 0.3), 0.004 * s, TF, {cut: true});
    S.grp(metalM, {cast: false});
    S.box(t(0, 0.045, 0.132), er(0.023, 0.0175, 0.006), 0.004 * s, TF);
  }
  /* cổ áo: vành ôm cổ liền mạch + lá cổ bẻ ngoài, hai mũi nhọn đổ xuống trước ngực */
  const CF = turn(TF, 0, 13), nc = t(0, 0.5, -0.006), ring = (y0: number, h: number, ra: number, rb: number, th: number) => {
    const c = add3(nc, CF.u, y0 * s);
    S.cyl(c, h * s, ra * s, rb * s, CF, 0.003 * s).cyl(add3(c, CF.u, -0.01 * s), (h + 0.02) * s, (ra - th) * s, (rb - th) * s, CF, 0.001 * s, {cut: true, k: 0.002 * s});
  };
  S.grp(eng ? slvM : shirtM, {o: hip, F: TF});
  if (eng) { ring(-0.022, 0.066, 0.081, 0.073, 0.011); S.box(add3(add3(nc, CF.u, 0.03 * s), CF.f, 0.09 * s), er(0.011, 0.08, 0.06), 0.002 * s, CF, {cut: true, k: 0.004 * s}); }
  else {
    ring(-0.016, 0.047, 0.0665, 0.0605, 0.006);
    if (bare) vee(0.4, 0.1, 0.57, 0.062, 0.05, 0.012); else S.box(add3(add3(nc, CF.u, 0.045 * s), CF.f, 0.085 * s), er(0.02, 0.02, 0.06), 0.002 * s, turn(CF, 0, 0, 45), {cut: true, k: 0.002 * s});
  }
  if (!eng && !robe && lod) for (const sd of [-1, 1]) {
    // lá cổ: mỗi bên một mảnh, mép trước xẻ chéo từ khuy cổ xuống mũi nhọn
    S.grp(shirtM, {o: hip, F: TF});
    ring(-0.045, 0.077, 0.1035, 0.0685, 0.0085);
    S.box(add3(nc, CF.f, -0.212 * s), er(0.3, 0.2, 0.2), 0.001 * s, CF, {cut: true});
    const m = add3(add3(nc, CF.l, sd * (bare ? 0.034 : 0.0205) * s), CF.u, -0.008 * s), n = nrm3(add3(mul3(CF.l, -sd * 0.9), CF.u, bare ? 0.06 : -0.44));
    S.box(add3(add3(m, n, 0.2 * s), CF.f, 0.11 * s), er(0.2, 0.2, 0.11), 0.001 * s, {l: n, u: nrm3(cross3(CF.f, n)), f: CF.f}, {cut: true});
  }

  if (suit && lod) {
    // cổ áo vest ôm gáy, chỉ hở một viền sơ mi
    S.grp(trimM, {o: hip, F: TF});
    ring(-0.05, 0.07, 0.092, 0.0715, 0.009);
    S.box(add3(nc, CF.f, 0.21 * s), er(0.3, 0.2, 0.2), 0.001 * s, CF, {cut: true, k: 0.004 * s});
  }

  /* ───── cổ và đầu: quay sau mắt, trước vai ───── */
  const nk = t(0, 0.5, -0.006), n0 = t(0, 0.574, 0.006);
  const held = [o.poseL && o.poseL.w, o.poseR && o.poseR.w, o.holdL?.p, o.holdR?.p].filter((h): h is V3 => !!h);
  const g0 = o.gaze ?? (!o.look && held.length ? mul3(held.reduce((a, b) => add3(a, b)), 1 / held.length) : undefined);
  // đảo mắt rất nhỏ quanh điểm nhìn, giữ 1,5–3,5 giây mỗi điểm
  let gaze = g0;
  if (g0 && !walk) { const q = f / 74 + sd0 * 3.7, i = Math.floor(q), u = sm(clamp((q - i) * 14)), L = len3(sub3(g0, n0)) * 0.022, J = (k: number): V3 => [rnd(k * 3.1 + sd0) - 0.5, (rnd(k * 5.7 + sd0) - 0.5) * 0.6, rnd(k * 7.3 + sd0) - 0.5]; gaze = add3(g0, mix3(J(i - 1), J(i), u), L); }
  const hAt = o.headAt ?? g0, lock = !o.look && hAt ? headTo(n0, B, hAt, s) : undefined;
  const mY = idle * (Math.sin(f * 0.027 + sd0 * 4.1) * 0.8 + Math.sin(f * 0.061 + sd0) * 0.35), mP = idle * Math.sin(f * 0.034 + sd0 * 2.7) * 0.6, mR = Math.sin(f * 0.019 + sd0 * 1.3) * 0.9;
  const HF = lock ? turn(turn(B, lock[0] + mY), 0, lock[1] + mP, mR) : turn(turn(B, (o.look?.[0] ?? 0) + tw * 0.5), 0, (o.look?.[1] ?? 0) + (o.lean ?? 0) * 0.35);
  const nt = add3(n0, HF.f, 0.006 * s), hc = loc(nt, HF, [0, 0.092 * s, 0.014 * s]), hs = s * 1.06 * lerp(1, 0.965, spec.fem ?? 0);
  sculptHead(S, hc, HF, nk, hs, {spec, hair: o.hair ?? 'crop', hairCol, gaze, open: blinkAt(f, sd0), brow: o.brow ?? 0, mouth: o.mouth, smile: o.smile, acc: o.acc, wrap: w, hat: !!o.hat, px: pxAt(S, hc, 0.25 * s) * (blur > 3.2 ? 0.5 : 1)});
  if (o.hat) hardHat(S, hc, HF, hs, w(plainMat(o.hat, 0.12, 12, {n: 0.1, fr: 30, grit: 0.05})), w(plainMat('#22252B', 0.04, 10)));

  /* ───── tay ───── */
  const arms: BodyRec['arms'] = [], wrs: V3[] = [], els: V3[] = [], A2: {sh: V3; el: V3; wr: V3; sd: number; pose?: HandPose; held: boolean}[] = [];
  for (const sd of [1, -1]) {
    let sh = t(sd * (shX + 0.018), 0.414, -0.008);
    const sh0 = sh, side: 1 | -1 = sd > 0 ? -1 : 1;
    const want = sd > 0 ? o.handL : o.handR, hold = sd > 0 ? o.holdL : o.holdR, direct = sd > 0 ? o.poseL : o.poseR, fixed = !!(hold || direct);
    let T: V3, pole: V3, pose: HandPose | undefined = direct;
    if (fixed) {
      pole = direct?.pole ?? hold?.pole ?? add3(add3(mul3(TF.f, -0.35), TF.l, sd * 0.45), [0, 1, 0], -1);
      T = direct?.w ?? hold!.p;
    } else if (want) {
      T = loc(o.p, B, [want[0] * s, want[1] * s, want[2] * s]);
      // tay giơ cao: khuỷu buông thẳng xuống, không dang ngang
      const up = sstep(1.2, 1.5, want[1]);
      pole = add3(add3(mul3(TF.f, -0.55 + 0.75 * up), TF.l, sd * (0.5 - 0.2 * up)), [0, 1, 0], -0.8 - 0.5 * up);
    } else if (sit) {
      // ngồi không giữ gì: bàn tay úp hờ lên đùi
      const L = legs[sd > 0 ? 0 : 1], dir = nrm3(sub3(L.kn, L.A));
      pose = restOn(add3(add3(mix3(L.A, L.kn, 0.56), [0, 1, 0], 0.079 * s), TF.l, -sd * 0.012 * s), [0, 1, 0], add3(dir, TF.l, -sd * 0.18), side, {s, reach: 0.95});
      T = pose.w; pole = add3(add3(mul3(TF.f, -0.8), TF.l, sd * 0.5), [0, 1, 0], -0.4);
    } else {
      const sw = walk ? Math.sin(ph + (sd > 0 ? Math.PI : 0) + Math.PI / 2) : 0;
      T = add3(sh, loc([0, 0, 0], TF, [sd * 0.052 * s, (-0.535 + 0.035 * Math.max(0, sw)) * s, (0.045 + sw * 0.17) * s]));
      pole = add3(mul3(TF.f, -1), TF.l, sd * 0.3);
    }
    // chống xuyên thân: lấy mẫu dọc cánh tay, cẳng tay, bàn tay; phần lún đẩy khuỷu xoay ra và (khi không nắm vật) đẩy cổ tay ra
    let el: V3 = sh, wr: V3 = T, pen = 0;
    pole = nrm3(pole);
    for (let i = 0; ; i++) {
      if (hold && !direct) { pose = poseOf(hold, sh0, pole, s, side); T = pose.w; }
      if (fixed || pose) {
        // với xa thì bả vai trượt theo tay (tối đa 7 cm) như người thật
        const v = sub3(T, sh0), L = len3(v);
        sh = add3(sh0, v, clamp((L - 0.94 * 0.55 * s) / (0.07 * s), 0, 1) * 0.07 * s / L);
      }
      [el, wr] = ik2(sh, T, 0.288 * s, 0.262 * s, pole);
      const d = nrm3(sub3(wr, el)), pts: [V3, number, number][] = [
        ...[0.62, 0.8, 1].map((k): [V3, number, number] => [mix3(sh, el, k), 0.05, 0]),
        ...[0.25, 0.5, 0.75, 1].map((k): [V3, number, number] => [mix3(el, wr, k), 0.05 - 0.013 * k, k]),
        [add3(wr, d, 0.09 * s), 0.024, 1],
      ];
      let ep: V3 = [0, 0, 0], wp: V3 = [0, 0, 0];
      pen = 0;
      for (const [q, ra, k] of pts) {
        const [g, dep] = bodyPush(hip, TF, q, ra, s, w1);
        if (dep <= 0) continue;
        pen = Math.max(pen, dep);
        ep = add3(ep, g, dep * (1.2 - 0.6 * k));
        wp = add3(wp, g, dep * k);
      }
      if (i >= 9 || pen < 0.0015) break;
      pole = nrm3(add3(pole, ep, 7));
      if (!fixed && !pose) T = add3(T, wp, 0.55 * s);
    }
    arms.push({side: sd, hold: fixed, pen, reach: fixed || pose ? len3(sub3(T, sh)) / (0.55 * s) : 0});
    A2.push({sh, el, wr, sd, pose, held: fixed}); wrs.push(wr); els.push(el);
  }
  /** nếp tay áo: dồn ở khuỷu và gần cổ tay */
  const foldArm = lod < 2 ? {} : {dzA: 0.0095 * s, dz: (x: number, y: number, z: number) => {
    let q = 0;
    for (const {sh, el, wr} of A2) {
      const X = x - el[0], Y = y - el[1], Z = z - el[2], e = X * X + Y * Y + Z * Z;
      if (e > 0.13 * s * s) continue;
      const u = nrm3(sub3(sh, el)), v = nrm3(sub3(wr, el)), tu = X * u[0] + Y * u[1] + Z * u[2], tv = X * v[0] + Y * v[1] + Z * v[2], k = (tu - tv) / Math.max(0.35, 1 - dot3(u, v)), g = rdg(k * 30 + n3(x * 9, y * 9, z * 9) * 2.6, x * 10 + z * 10, y * 7);
      q = Math.max(q, g * (0.0022 + 0.0062 * Math.exp(-Math.pow(k / (0.075 * s), 2)) + 0.0032 * sstep(-0.13 * s, -0.22 * s, k)));
    }
    return -q * s;
  }};
  const roll = K === 'shirt' && (o.fit.rolled ?? false), nd = robe ? 0.012 : eng ? 0.011 : 0;
  for (const {sh, el, wr, sd, pose, held: hd} of A2) {
    const fd = nrm3(sub3(wr, el)), cuff = roll ? mix3(el, wr, 0.4) : add3(wr, fd, -0.024 * s), side: 1 | -1 = sd > 0 ? -1 : 1, AF = axisU(fd);
    S.grp(eng && lod ? w(fabric(o.fit.top, {seed: 5, paint: (h) => { const y = Math.abs(h.ly + 0.17 * s); if (y < 0.021) { setc(h, [201, 206, 210], 0.92); h.em = 0.05; } }})) : slvM, {o: sh, F: axisU(sub3(sh, el)), ...foldArm});
    if (robe) {
      // tay áo choàng rộng, loe ở cổ tay
      S.cap(sh, el, 0.074 * s, 0.071 * s, {k: 0.02 * s}).cap(el, add3(wr, fd, -0.05 * s), 0.071 * s, 0.078 * s, {k: 0.03 * s});
      S.cyl(add3(wr, fd, -0.075 * s), 0.12 * s, 0.062 * s, 0.064 * s, AF, 0.004 * s, {cut: true, k: 0.006 * s});
      S.grp(trimM); S.cap(mix3(el, wr, 0.55), add3(wr, fd, -0.028 * s), 0.043 * s, 0.0385 * s);
    } else {
      S.cap(sh, el, (0.0605 + nd) * s, (0.05 + nd) * s, {k: 0.02 * s});
      S.cap(el, cuff, (0.051 + nd) * s, roll ? 0.048 * s : (0.0395 + nd * 0.7) * s, {k: 0.014 * s});
      if (roll) S.tor(cuff, 0.0425 * s, 0.0085 * s, AF, 1.7, {k: 0.004 * s}).tor(add3(cuff, fd, -0.02 * s), 0.0435 * s, 0.0085 * s, AF, 1.6, {k: 0.004 * s});
      else if (eng) S.cyl(add3(cuff, fd, -0.012 * s), 0.03 * s, 0.042 * s, 0.04 * s, AF, 0.006 * s, {k: 0.004 * s});
    }
    if (!roll && !eng) { S.grp(shirtM, {o: cuff}); S.cyl(add3(cuff, fd, -0.006 * s), 0.028 * s, 0.0335 * s, 0.0315 * s, AF, 0.003 * s); }
    if (suit && lod === 2) { S.grp(hornM, {cast: false}); const ot = nrm3(add3(add3(AF.l, AF.f, -0.4), fd, 0)); for (let i = 0; i < 3; i++) S.ell(add3(add3(cuff, fd, (-0.012 - i * 0.014) * s), ot, 0.0412 * s), 0.0048 * s); }
    /* bàn tay */
    const gl = o.glove ? w(plainMat(o.glove, 0.03, 8, {n: 0.3, fr: 40, bump: 0.12, grit: 0.08})) : undefined, hm = gl ?? skinM, hsz = s * lerp(1, 0.93, spec.fem ?? 0);
    // lòng bàn tay quay vào thân; khi với ra trước thì úp xuống
    const fwd = clamp(dot3(fd, B.f)), n = add3(mul3(TF.l, -sd * (1.05 - fwd)), [0, 1, 0], -fwd * 1.2), pn = pose ? mul3(pose.n, -1) : len3(n) < 0.05 ? ([0, -1, 0] as V3) : n;
    const curl = o.curl ?? 0.32, pt = !hd && sd < 0 ? o.point ?? 0 : 0;
    if (isLite() || pxAt(S, wr, 0.19 * s) < (blur > 2.6 ? 60 : 13)) farHand(S, hm, wr, pose?.d ?? fd, pn, hsz, pose?.flex ? 1 : hd ? 0.3 : curl, sd, pt);
    else {
      const life = pose ? 0 : 0.03 * Math.sin(f * 0.05 + sd0 * 3 + sd);
      povHand(S, {w: wr, d: fd, n: mul3(pn, -1), side, s: hsz, curl: [lerp(curl * 0.7 + life, 0.02, pt), curl * 0.92 + life, curl * 1.1 + life, curl * 1.22 + life], spread: 0.8, mat: hm, nails: !gl, fat: gl ? 0.16 : 0, sleeve: null, ...(pose ? {...pose, w: wr} : {})});
      S.grp(hm); S.cap(wr, add3(wr, fd, -(roll ? 0.11 : 0.05) * s), 0.0205 * hsz, (roll ? 0.033 : 0.026) * hsz);
      if (roll) S.cap(add3(wr, fd, -0.11 * s), cuff, 0.033 * hsz, 0.038 * hsz, {k: 0.02 * s});
      if (gl) S.cyl(add3(wr, fd, -0.05 * s), 0.05 * s, 0.043 * s, 0.031 * s, AF, 0.005 * s, {k: 0.012 * s});
    }
  }
  if (bodyLog.on) {
    const eye = loc(hc, HF, [0, 0.004 * s, 0.06 * s]);
    let dir = HF.f;
    if (gaze) {
      const v = sub3(gaze, eye), yw = clamp(Math.atan2(dot3(v, HF.l), dot3(v, HF.f)), -0.55, 0.55), pt = clamp(Math.atan2(dot3(v, HF.u), Math.hypot(dot3(v, HF.l), dot3(v, HF.f))), -0.35, 0.35);
      dir = add3(add3(mul3(HF.l, Math.sin(yw) * Math.cos(pt)), HF.u, Math.sin(pt)), HF.f, Math.cos(yw) * Math.cos(pt));
    }
    bodyLog.on({s, eye, head: HF.f, eyeDir: dir, gaze, locked: !!lock, arms});
  }
  return {head: hc, HF, hip, TF, chest: t(0, 0.35, 0), s, wr: [wrs[0], wrs[1]], el: [els[0], els[1]]};
};
