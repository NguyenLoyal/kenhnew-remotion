/**
 * MANNEQUIN BODY — nhân vật mannequin sứ / đất sét lì cho phim tài liệu 3D
 *
 * - Gương mặt TẠC KHỐI cách điệu: hốc mắt, gờ mày, sống mũi, gò má, quai hàm, tai có lòng. Chất lì, không vẽ da.
 * - Mắt tối giản: nhãn cầu + tròng tối, mí là đường cắt trên nhãn cầu; tự chớp theo `f`, nhìn về `gaze`.
 * - Vai trò đọc bằng DÁNG TÓC hình khối + TRANG PHỤC may nổi khối + PHỤ KIỆN (`acc`).
 * - Tay chân dùng ik2; pole khuỷu luôn hướng ra sau và xuống, pole gối hướng tới trước.
 * - Mọi tư thế là hàm thuần của tham số truyền vào.
 */
import {add3, axisU, clamp, cross3, dot3, facing, hx, ik2, len3, lerp, loc, mix3, rnd, mul3, nrm3, sub3, turn, type Fr, type V3} from './CoreEng';
import {bump, fbm, mixc, mulc, plainMat, setc, sstep, type Hit, type Mat, type Scn} from './CoreRay';
import {rimMat, type Rim} from './CoreKit';

export type HairStyle = 'crop' | 'sidepart' | 'bob' | 'bun';
export type Outfit = {
  kind: 'suit' | 'engineer' | 'shirt';
  /** áo ngoài */
  top: string;
  /** ve áo / mảng nhấn */
  trim?: string;
  shirt?: string;
  /** bỏ trống = cổ mở, không cà vạt */
  tie?: string;
  pants: string;
  shoes?: string;
  /** vest để mở: thấy sơ mi và thắt lưng */
  open?: boolean;
  belt?: string;
};
export type Accessory = 'earpiece' | 'glasses';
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
  /** nghiêng thân tới trước, xoay ngực (độ) */
  lean?: number;
  twist?: number;
  /** đầu: xoay, cúi (độ). Chỉ dùng khi cần chỉnh tay; bỏ trống thì đầu tự quay theo `gaze` */
  look?: [number, number];
  /** điểm nhìn trong thế giới: ĐẦU quay theo (±68° ngang, ngửa 38°, cúi 58°), tròng mắt lấy nốt phần còn lại (±30°, ±18°).
   *  Bỏ trống cả `look` lẫn `gaze` mà có holdL/holdR thì tự nhìn vào điểm tay đang chạm */
  gaze?: V3;
  /** nhướng mày −1..1 */
  brow?: number;
  /** hạt giống nhịp chớp mắt (mỗi nhân vật một số) */
  seed?: number;
  /** bề ngang vai, ngực: 1 = chuẩn */
  build?: number;
  acc?: Accessory;
  /** đích cổ tay trong hệ CƠ THỂ [trái +, cao, trước], đơn vị mét ở H = 1.8 */
  handL?: V3;
  handR?: V3;
  /** nắm / tựa / chạm một điểm THẬT trong cảnh (toạ độ thế giới); thắng handL/handR */
  holdL?: Hold;
  holdR?: Hold;
  /** độ nắm 0..1 */
  curl?: number;
  /** ngón trỏ tay phải duỗi thẳng để chỉ */
  point?: number;
  clay?: string;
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

/* ───────────── vật liệu ───────────── */
const clayMat = (col: string): Mat => {
  const c = hx(col);
  return (h) => {
    setc(h, c);
    mulc(h, 0.97 + 0.06 * fbm(h.x * 24, h.y * 24, h.z * 24));
    h.gl = 0.16;
    h.gp = 26;
    h.ss = 0.4;
  };
};
/** vải dệt: vân mịn tự tắt khi ở xa */
const weave = (h: Hit, k: number) => {
  mulc(h, 1 - k * 0.5 + k * fbm(h.lx * 60, h.ly * 13, h.lz * 60));
  bump(h, 34, 0.05);
  h.gl = 0.07;
  h.gp = 12;
};
const clothMat = (col: string, k = 0.16): Mat => {
  const c = hx(col);
  return (h) => {
    setc(h, c);
    weave(h, k);
  };
};
/** áo khoác kỹ sư / sơ mi: chỉ còn hoạ tiết phẳng thật sự phẳng (dải phản quang, đường may) */
const frontMat = (o: Outfit): Mat => {
  const top = hx(o.top);
  const trim = hx(o.trim ?? o.top);
  return (h) => {
    setc(h, top);
    weave(h, 0.16);
    if (o.kind === 'engineer' && Math.abs(h.ly - 0.27) < 0.034) h.dt = 1;
    if (o.kind === 'engineer' && Math.abs(h.ly - 0.27) < 0.018) {
      mixc(h, trim, 1);
      h.em = 0.16;
    }
  };
};
/** nhãn cầu: tròng tối theo hướng nhìn g (hệ đầu), mí trên/dưới là phần đất sét cắt ngang, khép theo open */
const eyeMat = (R: number, g: V3, open: number, clay: Mat, lash: readonly number[]): Mat => (h) => {
  h.dt = 1;
  const x = h.lx / R;
  const y = h.ly / R;
  const arc = Math.max(0, 1 - (x / 0.93) ** 2);
  const up = lerp(-0.3, 0.4, open) * arc - 0.02;
  const lo = -0.32 * arc - 0.02;
  if (y > up || y < lo) {
    clay(h);
    if (y > up && y < up + 0.17) mixc(h, lash, 0.92);
    return;
  }
  const l = Math.hypot(h.lx, h.ly, h.lz) || 1;
  const d = Math.acos(clamp((h.lx * g[0] + h.ly * g[1] + h.lz * g[2]) / l, -1, 1));
  setc(h, [226, 224, 220]);
  mulc(h, 1 - 0.34 * sstep(up - 0.3, up, y));
  mixc(h, [24, 27, 36], 1 - sstep(0.55, 0.61, d));
  h.gl = 0.5;
  h.gp = 60;
  // đốm sáng nhỏ cố định cho mắt có thần
  if (Math.hypot(x - g[0] * 0.9 - 0.16, y - g[1] * 0.9 - 0.17) < 0.12) {
    setc(h, [255, 255, 255]);
    h.em = 0.8;
  }
};

/* ───────────── bàn tay ───────────── */
/** điểm bám của bàn tay lên vật thể.
 *  grip: p nằm trên trục cán (hướng a, bán kính r) · palm: p nằm trên mặt tựa, n là hướng lòng bàn tay ép vào · tip: đầu ngón trỏ chạm p */
export type Hold = {p: V3; touch?: 'grip' | 'palm' | 'tip'; a?: V3; n?: V3; r?: number; curl?: number; pole?: V3};
const holdHand = (h: Hold, sh: V3, pole: V3, s: number): {T: V3; fd: V3; n: V3} => {
  let T = h.p, fd: V3 = [0, 0, 1], n: V3 = h.n ?? [0, -1, 0];
  const kind = h.touch ?? 'grip';
  for (let i = 0; i < 7; i++) {
    const [el, wr] = ik2(sh, T, 0.288 * s, 0.262 * s, pole);
    fd = nrm3(sub3(wr, el));
    if (kind === 'grip' && h.a) {
      const q = cross3(fd, h.a);
      if (len3(q) > 0.05) n = mul3(nrm3(q), dot3(q, h.n ?? sub3(h.p, sh)) < 0 ? -1 : 1);
    } else if (h.n) n = h.n;
    n = nrm3(sub3(n, mul3(fd, dot3(n, fd))));
    const [along, off] = kind === 'grip' ? [0.09, 0.02 * s + (h.r ?? 0.015)] : kind === 'palm' ? [0.064, 0.0195 * s] : [0.162, 0.03 * s];
    T = add3(add3(h.p, fd, -along * s), n, -off);
  }
  return {T, fd, n};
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
/** w cổ tay · d hướng cẳng tay · n hướng lòng bàn tay · side +1 tay trái */
const hand = (S: Scn, m: Mat, w: V3, d: V3, n0: V3, s: number, curl: number, side: number, point = 0) => {
  const u = nrm3(d);
  const n = nrm3(sub3(n0, mul3(u, dot3(n0, u))));
  const a = mul3(cross3(u, n), side);
  const at = (x: number, y: number, z: number): V3 => add3(add3(add3(w, a, x * s), u, y * s), n, z * s);
  S.grp(m, {o: w});
  S.cap(at(0, -0.012, 0), at(0, 0.02, 0), 0.0235 * s, 0.025 * s);
  S.ell(at(0, 0.052, 0.002), [0.038 * s, 0.047 * s, 0.0175 * s], {l: a, u, f: n}, {k: 0.022 * s});
  const L = [0.066, 0.075, 0.07, 0.055];
  for (let i = 0; i < 4; i++) {
    const x = 0.027 - i * 0.018;
    const cu = i === 0 ? curl * (1 - point) : curl;
    const a1 = 0.18 + cu * 1.05;
    const a2 = a1 + 0.22 + cu * 1.15;
    const l1 = L[i] * 0.54;
    const l2 = L[i] * 0.5;
    const y0 = 0.09 - Math.abs(i - 1.2) * 0.004;
    const y1 = y0 + l1 * Math.cos(a1);
    const z1 = l1 * Math.sin(a1);
    S.chain([at(x, y0 - 0.012, 0), at(x * 1.04, y1, z1), at(x * 1.02, y1 + l2 * Math.cos(a2), z1 + l2 * Math.sin(a2))], [0.0098 * s, 0.009 * s, 0.0074 * s], {k: 0.006 * s});
  }
  S.chain([at(0.025, 0.022, 0.006), at(0.048, 0.052, 0.018 + curl * 0.008), at(0.047 - curl * 0.014, 0.082, 0.03 + curl * 0.016)], [0.0135 * s, 0.0108 * s, 0.0085 * s], {k: 0.012 * s});
};

/** tóc: khối lì có rãnh chải dọc theo đầu */
const hairMat = (col: string): Mat => {
  const c = hx(col);
  return (h) => {
    const n = fbm(h.lx * 190 + 5, h.ly * 22, h.lz * 16);
    setc(h, c);
    mulc(h, 1 + (n - 0.5) * 0.75 * sstep(0.012, 0.003, h.fp));
    h.gl = 0.28;
    h.gp = 16;
  };
};

/* ───────────── đầu & tóc ───────────── */
type HeadO = {clay: Mat; hairM: Mat; style: HairStyle; hairCol: readonly number[]; gaze?: V3; open: number; brow: number; acc?: Accessory; wrap: (m: Mat) => Mat};
const head = (S: Scn, o: V3, F: Fr, s: number, H: HeadO) => {
  const q = (x: number, y: number, z: number): V3 => loc(o, F, [x * s, y * s, z * s]);
  const r = (x: number, y: number, z: number): V3 => [x * s, y * s, z * s];
  S.grp(H.clay, {o, F});
  // sọ, hàm, cằm
  S.ell(q(0, 0.026, -0.012), r(0.0755, 0.09, 0.093), F);
  S.ell(q(0, -0.046, 0.022), r(0.057, 0.063, 0.059), F, {k: 0.036 * s});
  for (const d of [-1, 1]) S.cap(q(d * 0.05, -0.042, 0.002), q(d * 0.02, -0.093, 0.058), 0.017 * s, 0.013 * s, {k: 0.02 * s});
  S.ell(q(0, -0.094, 0.064), r(0.021, 0.0145, 0.0155), F, {k: 0.016 * s});
  // gò má, gờ mày, hốc mắt
  for (const d of [-1, 1]) {
    S.ell(q(d * 0.045, -0.018, 0.053), r(0.02, 0.015, 0.019), F, {k: 0.034 * s});
    S.cap(q(d * 0.012, 0.027, 0.0775), q(d * 0.048, 0.029, 0.06), 0.0095 * s, 0.008 * s, {k: 0.014 * s});
  }
  for (const d of [-1, 1]) S.ell(q(d * 0.031, 0.004, 0.088), r(0.0195, 0.0125, 0.021), F, {k: 0.01 * s, cut: true});
  // mũi: sống, đầu mũi, cánh mũi
  S.cap(q(0, 0.018, 0.0765), q(0, -0.024, 0.0955), 0.0062 * s, 0.0078 * s, {k: 0.011 * s});
  S.ell(q(0, -0.029, 0.096), r(0.0095, 0.0078, 0.0095), F, {k: 0.007 * s});
  for (const d of [-1, 1]) S.ell(q(d * 0.0105, -0.032, 0.087), r(0.0065, 0.0062, 0.009), F, {k: 0.006 * s});
  // môi: hai khối thấp, một rãnh
  S.ell(q(0, -0.0565, 0.078), r(0.021, 0.0062, 0.0095), F, {k: 0.007 * s});
  S.ell(q(0, -0.0675, 0.0765), r(0.0175, 0.0066, 0.0095), F, {k: 0.007 * s});
  S.cap(q(-0.0185, -0.062, 0.0865), q(0.0185, -0.062, 0.0865), 0.0022 * s, 0.0022 * s, {k: 0.004 * s, cut: true});
  // tai: vành + lòng tai khoét
  for (const d of [-1, 1]) {
    const E = turn(F, d * -18, -8);
    S.ell(q(d * 0.079, 0.0, -0.012), r(0.0095, 0.0285, 0.018), E, {k: 0.005 * s});
    S.ell(q(d * 0.0885, 0.004, -0.007), r(0.0065, 0.0165, 0.0095), E, {k: 0.004 * s, cut: true});
  }
  // điểm đặt chân mày: chiếu lên đúng mặt khối
  const on = (x: number, y: number): V3 => S.surf(q(x, y, 0.2), mul3(F.f, -1), 0.3 * s);
  const bz = 0.004 * H.brow;
  const brows = [-1, 1].map((d) => [on(d * 0.0145, 0.031 + bz * 0.6), on(d * 0.033, 0.035 + bz), on(d * 0.05, 0.029 + bz * 0.7)]);

  // mắt
  const R = 0.0152 * s;
  for (const d of [-1, 1]) {
    const c = q(d * 0.031, 0.004, 0.0605);
    let g: V3 = [0, 0, 1];
    if (H.gaze) {
      const v = sub3(H.gaze, c);
      const x = dot3(v, F.l), y = dot3(v, F.u), z = dot3(v, F.f);
      const yw = clamp(Math.atan2(x, z), -0.52, 0.52);
      const pt = clamp(Math.atan2(y, Math.hypot(x, z)), -0.31, 0.31);
      g = [Math.sin(yw) * Math.cos(pt), Math.sin(pt), Math.cos(yw) * Math.cos(pt)];
    }
    S.grp(eyeMat(R, g, H.open, H.clay, [38, 32, 32]), {o: c, F, cast: false});
    S.ell(c, R);
  }
  S.grp(H.hairM, {o, F});
  for (const b of brows) S.chain(b, [0.0042 * s, 0.004 * s, 0.0022 * s]);

  // tóc
  S.grp(H.hairM, {o, F});
  if (H.style === 'bob') {
    S.ell(q(0, 0.036, -0.018), r(0.092, 0.099, 0.103), F);
    S.ell(q(0, -0.045, -0.032), r(0.097, 0.085, 0.086), F, {k: 0.035 * s});
    S.box(q(0, -0.066, 0.107), r(0.07, 0.125, 0.085), 0.03 * s, F, {cut: true});
    S.box(q(0, -0.18, 0), r(0.2, 0.075, 0.2), 0.004 * s, F, {cut: true});
    S.cap(q(-0.055, 0.09, 0.062), q(0.062, 0.062, 0.062), 0.022 * s, 0.015 * s, {k: 0.02 * s});
  } else {
    S.ell(q(0, 0.034, -0.018), r(0.081, 0.094, 0.099), F, {k: 0.03 * s});
    S.box(q(0, -0.084, 0.1), r(0.13, 0.126, 0.092), 0.03 * s, F, {cut: true, k: 0.014 * s});
    S.ell(q(H.style === 'sidepart' ? 0.012 : 0, -0.03, 0.105), r(0.078, 0.095, 0.075), F, {cut: true, k: 0.01 * s});
    S.box(q(0, -0.135, 0), r(0.2, 0.085, 0.2), 0.012 * s, F, {cut: true});
    // khoét quanh tai
    for (const d of [-1, 1]) S.ell(q(d * 0.088, -0.006, -0.008), r(0.024, 0.037, 0.027), F, {cut: true});
    if (H.style === 'sidepart') {
      S.cap(q(0.042, 0.103, 0.05), q(-0.05, 0.108, 0.034), 0.018 * s, 0.026 * s, {k: 0.022 * s});
      S.cap(q(-0.05, 0.106, 0.03), q(-0.058, 0.08, -0.05), 0.025 * s, 0.026 * s, {k: 0.025 * s});
    } else if (H.style === 'bun') {
      S.ell(q(0, 0.082, -0.108), r(0.044, 0.042, 0.04), F, {k: 0.012 * s});
    } else {
      S.ell(q(0, 0.088, 0), r(0.068, 0.046, 0.078), F, {k: 0.02 * s});
      S.cap(q(-0.046, 0.098, 0.05), q(0.046, 0.101, 0.047), 0.021 * s, 0.023 * s, {k: 0.022 * s});
    }
  }

  // phụ kiện
  if (H.acc === 'earpiece') {
    S.grp(H.wrap(plainMat('#1A2130', 0.5, 40)), {cast: false});
    S.ell(q(-0.089, -0.002, -0.004), r(0.0075, 0.0085, 0.0085), F);
    S.cap(q(-0.089, 0.0, -0.006), q(-0.087, 0.024, -0.022), 0.0032 * s);
    // dây xoắn từ sau tai xuống cổ áo
    const n = 44;
    const pts: V3[] = [q(-0.087, 0.024, -0.022), q(-0.086, 0.006, -0.034)];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const a = u * Math.PI * 2 * 5;
      const k = 0.0075 * sstep(0, 0.12, u);
      pts.push(q(-0.083 + 0.02 * sstep(0, 0.6, u) + Math.cos(a) * k, -0.004 - 0.134 * u, -0.036 + 0.012 * u + Math.sin(a) * k));
    }
    // ống dẫn âm trong, màu sáng: đọc được trên nền tối
    S.grp(H.wrap(plainMat('#C6D2E2', 0.6, 40)), {cast: false});
    S.chain(pts, [0.0034 * s]);
  } else if (H.acc === 'glasses') {
    S.grp(H.wrap(plainMat('#20283A', 0.8, 50)), {cast: false});
    const G: Fr = {l: F.l, u: F.f, f: mul3(F.u, -1)};
    for (const d of [-1, 1]) {
      S.tor(q(d * 0.0325, 0.002, 0.0925), 0.0225 * s, 0.0022 * s, G);
      S.chain([q(d * 0.0545, 0.008, 0.091), q(d * 0.0765, 0.012, 0.066), q(d * 0.0855, 0.014, -0.016)], [0.0026 * s]);
    }
    S.cap(q(-0.0105, 0.007, 0.0945), q(0.0105, 0.007, 0.0945), 0.0024 * s);
  }
};

/* ───────────── toàn thân ───────────── */
export const mannequin = (S: Scn, o: MannequinO) => {
  const s = (o.H ?? 1.8) / 1.8;
  const f = o.f ?? 0;
  const B = facing(o.deg);
  const walk = o.ph !== undefined;
  const ph = o.ph ?? 0;
  const st = o.st ?? 0.33;
  const w1 = o.build ?? 1;
  const suit = o.fit.kind === 'suit';
  const breath = Math.sin(f * 0.07) * 0.0035;
  const sway = walk ? 0 : Math.sin(f * 0.026) * 0.006;
  const bob = walk ? -0.045 * Math.cos(ph) ** 2 : 0;
  const R = o.rim ?? [];
  const w = (m: Mat): Mat => (R.length ? rimMat(m, R) : m);
  const clay = w(clayMat(o.clay ?? '#D9D2C8'));
  const topM = w(clothMat(o.fit.top));
  const trimM = w(clothMat(o.fit.trim ?? o.fit.top, 0.1));
  const shirtM = w(clothMat(o.fit.shirt ?? '#E8EDF4', 0.06));
  const pantM = w(clothMat(o.fit.pants, 0.12));
  const shoeM = w(plainMat(o.fit.shoes ?? '#20242D', 0.5, 40));
  const cuffM = o.fit.kind === 'engineer' ? trimM : shirtM;
  const metalM = w(plainMat('#D9B36A', 0.9, 34));
  const hairCol = o.hairCol ?? '#3A2F2B';
  const hairM = w(hairMat(hairCol));

  const hip = add3(loc(o.p, B, [sway * s, 0, 0]), [0, 1, 0], (0.985 + bob) * s);
  const PF = turn(B, walk ? Math.sin(ph + Math.PI / 2) * -5 : 0, 0, walk ? Math.sin(ph) * 1.6 : 0);
  const TF = turn(B, (o.twist ?? 0) + (walk ? Math.sin(ph + Math.PI / 2) * 6 : 0), (o.lean ?? 0) + (walk ? 2.5 : 0), 0);
  const t = (x: number, y: number, z: number): V3 => loc(hip, TF, [x * s, y * s, z * s]);

  /* chân */
  const legs = [1, -1].map((sd) => {
    const g = walk ? stride(ph, st / s, sd) : {z: sd * 0.018, y: ANK_Y, pit: 0, toe: 0};
    const A = loc(hip, PF, [sd * 0.092 * s, -0.03 * s, 0]);
    const ank = add3(loc(o.p, B, [sd * (walk ? 0.078 : 0.122) * s, 0, g.z * s]), [0, 1, 0], g.y * s);
    const pole = add3(B.f, B.l, sd * 0.09);
    const [kn, an] = ik2(A, ank, 0.462 * s, 0.445 * s, pole);
    const Y = turn(B, sd * (walk ? 4 : 11));
    return {A, kn, an, FF: turn(Y, 0, g.pit), TT: turn(Y, 0, g.toe)};
  });
  S.grp(pantM, {o: hip, F: PF});
  S.ell(loc(hip, PF, [0, 0, -0.006 * s]), [0.156 * w1 * s, 0.13 * s, 0.116 * s], PF, {k: 0.035 * s});
  for (const L of legs) {
    S.cap(L.A, L.kn, 0.092 * s, 0.064 * s, {k: 0.035 * s});
    S.cap(L.kn, add3(L.an, nrm3(sub3(L.kn, L.an)), 0.02 * s), 0.063 * s, 0.053 * s, {k: 0.014 * s});
  }
  S.grp(shoeM, {o: o.p});
  for (const L of legs) {
    const at = (x: number, y: number, z: number): V3 => loc(L.an, L.FF, [x * s, y * s, z * s]);
    const ball = add3(at(0, -ANK_Y, BALL_Z), L.TT.u, 0.019 * s);
    const tt = (x: number, y: number, z: number): V3 => loc(ball, L.TT, [x * s, y * s, z * s]);
    S.ell(at(0, -0.034, -0.01), [0.042 * s, 0.045 * s, 0.056 * s], L.FF);
    S.ell(at(0, -0.045, 0.065), [0.044 * s, 0.034 * s, 0.07 * s], L.FF, {k: 0.03 * s});
    S.box(at(0, -0.076, 0.021), [0.0385 * s, 0.009 * s, 0.088 * s], 0.008 * s, L.FF, {k: 0.01 * s});
    // mũi giày gập ở khớp ngón
    S.ell(tt(0, 0.012, 0.022), [0.044 * s, 0.027 * s, 0.056 * s], L.TT, {k: 0.022 * s});
    S.box(tt(0, -0.01, 0.028), [0.038 * s, 0.009 * s, 0.044 * s], 0.008 * s, L.TT, {k: 0.01 * s});
  }

  /* thân */
  const er = (x: number, y: number, z: number): V3 => [x * s, y * s, z * s];
  const shX = 0.17 * w1;
  // khối ngực, eo; g = nới ra ngoài (áo khoác phủ lên sơ mi)
  const torso = (g: number) => {
    // khối đầu cũng khai k: lõi cắt tỉa theo bán kính + k, thiếu là hiện đường gãy ở chỗ hoà
    S.ell(t(0, 0.35, 0.002), er(0.176 * w1 + breath + g, 0.168 + g, 0.12 + breath + g), TF, {k: 0.12 * s});
    S.ell(t(0, 0.235, 0.002), er(0.16 * w1 + g, 0.17, 0.114 + g), TF, {k: 0.12 * s});
    S.ell(t(0, 0.12, 0), er(0.15 * w1 + g, 0.2, 0.108 + g), TF, {k: 0.12 * s});
  };
  const yoke = (g: number) => {
    for (const sd of [-1, 1]) S.cap(t(sd * 0.032, 0.478, -0.014), t(sd * shX, 0.43, -0.008), (0.05 + g) * s, (0.06 + g) * s, {k: 0.04 * s});
  };
  const front = (x: number, y: number): V3 => S.surf(t(x, y, 0.4), mul3(TF.f, -1), 0.5 * s);
  /** cắt bỏ phần vải nằm bên phải đường a→b (nhìn từ trước, toạ độ x·sd, y): cạnh thẳng, sắc như may thật */
  const trimTo = (a: number[], b: number[], sd = 1, half = 0.6) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    const u = nrm3(add3(mul3(TF.l, (sd * dx) / L), TF.u, dy / L));
    const n = nrm3(add3(mul3(TF.l, (sd * dy) / L), TF.u, -dx / L));
    S.box(add3(t((sd * (a[0] + b[0])) / 2, (a[1] + b[1]) / 2, 0), n, 0.3 * s), er(0.3, half, 0.4), 0.0015 * s, {l: n, u, f: TF.f}, {cut: true});
  };
  const noBack = () => S.box(t(0, 0.3, -0.27), er(0.4, 0.5, 0.3), 0.002 * s, TF, {cut: true});
  const neckBase = (g: number) => S.cap(t(0, 0.455, -0.01), t(0, 0.505, -0.008), (0.074 + g) * s, (0.052 + g) * s, {k: 0.045 * s});
  /** nẹp hoặc cà vạt: thân nới g, rộng w0 ở y0 và w1 ở y1 */
  const band = (g: number, wa: number, ya: number, wb: number, yb: number) => {
    torso(g);
    neckBase(g);
    noBack();
    for (const sd of [-1, 1]) trimTo([wa, ya], [wb, yb], sd);
    trimTo([0.3, yb], [-0.3, yb]);
    trimTo([-0.3, ya], [0.3, ya]);
  };

  if (suit) {
    const open = o.fit.open ?? false;
    S.grp(shirtM, {o: hip, F: TF});
    torso(0);
    S.ell(t(0, 0.06, 0), er(0.152, 0.1, 0.116), TF, {k: 0.04 * s});
    S.box(t(0, -0.16, 0), er(0.3, 0.2, 0.3), 0.004 * s, TF, {cut: true});
    neckBase(0);
    const knot = front(0, 0.478);
    // áo khoác: vỏ dày phủ ngoài, khoét chữ V thật để lộ sơ mi
    S.grp(topM, {o: hip, F: TF});
    torso(0.011);
    yoke(0.002);
    S.ell(t(0, -0.06, 0.004), er(0.186 * w1, 0.36, 0.15), TF, {k: 0.09 * s});
    // vạt áo phủ lên đùi khi bước
    for (const L of legs) S.cap(L.A, add3(L.A, sub3(L.kn, L.A), 0.5), 0.104 * s, 0.09 * s, {k: 0.05 * s});
    S.box(t(0, -0.33, 0), er(0.3, 0.18, 0.3), 0.004 * s, TF, {cut: true});
    const y0 = open ? -0.2 : 0.14;
    const r0 = open ? 0.058 : 0.012;
    S.cyl(t(0, y0, open ? 0.112 : 0.132), (0.54 - y0) * s, r0 * s, 0.086 * s, TF, 0.003 * s, {cut: true});
    const btn = open ? [] : [front(0.014, 0.135), front(0.014, 0.055)];
    const pk = front(0.112 * w1, 0.365);
    // ve áo: lớp vải thứ hai dày hơn áo, cắt thẳng theo mép trong, mép ngoài và đường xẻ ve nên cạnh sắc như may thật
    const A2 = [open ? 0.06 : 0.004, 0.125];
    const B2 = [open ? 0.136 : 0.122, 0.392];
    const C2 = [0.07, 0.545];
    for (const sd of [-1, 1]) {
      S.grp(trimM, {o: hip, F: TF});
      torso(0.0185);
      yoke(0.0095);
      S.cyl(t(0, y0, open ? 0.112 : 0.132), (0.54 - y0) * s, r0 * s, 0.086 * s, TF, 0.002 * s, {cut: true});
      noBack();
      S.box(t(-sd * 0.3, 0.3, 0), er(0.3, 0.5, 0.4), 0.002 * s, TF, {cut: true});
      trimTo(A2, B2, sd);
      trimTo(B2, C2, sd);
      // khuyết ve: khe chữ V giữa ve và cổ áo
      const nu = nrm3(add3(mul3(TF.l, sd * 0.93), TF.u, 0.36));
      S.box(t(sd * 0.128, 0.436, 0.1), er(0.034, 0.0075, 0.2), 0.001 * s, {l: nu, u: nrm3(cross3(TF.f, nu)), f: TF.f}, {cut: true});
    }
    if (btn.length) {
      S.grp(metalM, {cast: false});
      for (const b of btn) S.ell(b, er(0.0095, 0.0095, 0.005), TF);
    }
    S.grp(shirtM, {o: hip, F: TF});
    const PX = turn(TF, 14, 0, 0);
    S.box(add3(pk, TF.f, 0.001 * s), er(0.021, 0.0095, 0.006), 0.004 * s, PX);
    if (o.fit.tie) {
      S.grp(w(plainMat(o.fit.tie, 0.25, 20)), {o: hip, F: TF});
      band(0.0065, 0.029, 0.17, 0.0115, 0.475);
      S.ell(add3(knot, TF.f, 0.004 * s), er(0.0165, 0.0145, 0.011), TF, {k: 0.006 * s});
    } else {
      band(0.003, 0.0125, 0.06, 0.0125, 0.47);
    }
  } else {
    S.grp(w(frontMat(o.fit)), {o: hip, F: TF});
    torso(0.004);
    yoke(0);
    S.ell(t(0, 0.07, 0), er(0.158 * w1, 0.1, 0.12), TF, {k: 0.04 * s});
    S.box(t(0, -0.16, 0), er(0.3, 0.2, 0.3), 0.004 * s, TF, {cut: true});
    neckBase(0);
    const pk = [-1, 1].map((sd) => front(sd * 0.085, 0.375));
    S.grp(o.fit.kind === 'engineer' ? w(plainMat('#C8D0DA', 0.6, 30)) : shirtM, {o: hip, F: TF});
    band(0.008, 0.0065, 0.065, 0.0065, 0.47);
    if (o.fit.kind === 'engineer') {
      S.grp(topM, {o: hip, F: TF});
      for (const [i, sd] of [[0, -1], [1, 1]] as const) {
        const K = turn(TF, sd * 22);
        S.box(pk[i], er(0.034, 0.036, 0.009), 0.006 * s, K);
        S.box(add3(pk[i], TF.u, 0.03 * s), er(0.036, 0.012, 0.014), 0.005 * s, K);
      }
    }
  }
  /* thắt lưng nổi khối + khoá */
  if (!suit || o.fit.open) {
    S.grp(w(plainMat(o.fit.belt ?? '#2A2430', 0.45, 30)), {o: hip, F: TF});
    S.ell(t(0, 0.045, 0), er(0.169 * (suit ? 1 : w1), 0.3, 0.13), TF);
    S.box(t(0, 0.265, 0), er(0.3, 0.2, 0.3), 0.004 * s, TF, {cut: true});
    S.box(t(0, -0.175, 0), er(0.3, 0.2, 0.3), 0.004 * s, TF, {cut: true});
    S.grp(metalM, {cast: false});
    S.box(t(0, 0.045, 0.132), er(0.023, 0.0175, 0.006), 0.004 * s, TF);
  }
  /* cổ sơ mi: hai cánh cổ bẻ */
  S.grp(o.fit.kind === 'engineer' ? topM : shirtM, {o: hip, F: TF});
  S.tor(t(0, 0.522, -0.004), 0.0575 * s, 0.0085 * s, turn(TF, 0, 16), 1.9);
  for (const sd of [-1, 1]) {
    S.grp(o.fit.kind === 'engineer' ? topM : shirtM, {o: hip, F: TF});
    const n = nrm3(add3(add3(mul3(TF.l, sd * 0.42), TF.u, 0.4), TF.f, 0.82));
    const u = nrm3(sub3(t(sd * 0.03, 0.521, 0.052), t(sd * 0.05, 0.464, 0.092)));
    const m = nrm3(sub3(n, mul3(u, dot3(n, u))));
    const l = cross3(u, m);
    const c = t(sd * 0.043, 0.489, 0.077);
    S.box(c, er(0.021, 0.038, 0.0045), 0.003 * s, {l, u, f: m});
    // cắt chéo đáy cánh cổ cho ra mũi nhọn
    const v = nrm3(add3(mul3(l, sd * 0.62), u, -0.78));
    S.box(add3(c, v, 0.127 * s), er(0.2, 0.1, 0.05), 0.001 * s, {l: cross3(v, m), u: v, f: m}, {cut: true});
  }

  /* cổ và đầu */
  const nk = t(0, 0.5, -0.006);
  const held = [o.holdL, o.holdR].filter((h): h is Hold => !!h).map((h) => h.p);
  const gaze = o.gaze ?? (!o.look && held.length ? mul3(held.reduce((a, b) => add3(a, b)), 1 / held.length) : undefined);
  const lock = !o.look && gaze ? headTo(t(0, 0.574, 0.006), B, gaze, s) : undefined;
  const HF = lock ? turn(turn(B, lock[0]), 0, lock[1]) : turn(turn(B, (o.look?.[0] ?? 0) + (o.twist ?? 0) * 0.5), 0, (o.look?.[1] ?? 0) + (o.lean ?? 0) * 0.35);
  const nt = add3(t(0, 0.574, 0.006), HF.f, 0.006 * s);
  S.grp(clay, {o: nk, F: TF});
  S.cap(nk, nt, 0.056 * s, 0.051 * s);
  head(S, loc(nt, HF, [0, 0.092 * s, 0.014 * s]), HF, s * 1.02, {
    clay, hairM, style: o.hair ?? 'crop', hairCol: hx(hairCol), gaze, open: blinkAt(f, o.seed ?? 1), brow: o.brow ?? 0, acc: o.acc, wrap: w,
  });

  /* tay */
  const arms: BodyRec['arms'] = [];
  for (const sd of [1, -1]) {
    let sh = t(sd * (shX + 0.018), 0.414, -0.008);
    const sh0 = sh;
    const want = sd > 0 ? o.handL : o.handR;
    const hold = sd > 0 ? o.holdL : o.holdR;
    let T: V3;
    let pole: V3;
    let grip: {T: V3; n: V3} | undefined;
    if (hold) {
      pole = hold.pole ?? add3(add3(mul3(TF.f, -0.35), TF.l, sd * 0.45), [0, 1, 0], -1);
      T = hold.p;
    } else if (want) {
      T = loc(o.p, B, [want[0] * s, want[1] * s, want[2] * s]);
      // tay giơ cao: khuỷu buông thẳng xuống, không dang ngang
      const up = sstep(1.2, 1.5, want[1]);
      pole = add3(add3(mul3(TF.f, -0.55 + 0.75 * up), TF.l, sd * (0.5 - 0.2 * up)), [0, 1, 0], -0.8 - 0.5 * up);
    } else {
      const sw = walk ? Math.sin(ph + (sd > 0 ? Math.PI : 0) + Math.PI / 2) : 0;
      T = add3(sh, loc([0, 0, 0], TF, [sd * 0.052 * s, (-0.535 + 0.035 * Math.max(0, sw)) * s, (0.045 + sw * 0.17) * s]));
      pole = add3(mul3(TF.f, -1), TF.l, sd * 0.3);
    }
    // chống xuyên thân: lấy mẫu dọc cánh tay, cẳng tay, bàn tay; phần lún đẩy khuỷu xoay ra và (khi không nắm vật) đẩy cổ tay ra
    let el: V3 = sh, wr: V3 = T, pen = 0;
    pole = nrm3(pole);
    for (let i = 0; ; i++) {
      if (hold) {
        grip = holdHand(hold, sh0, pole, s); T = grip.T;
        // với xa thì bả vai trượt theo tay (tối đa 5 cm) như người thật
        const v = sub3(T, sh0), L = len3(v);
        sh = add3(sh0, v, clamp((L - 0.95 * 0.55 * s) / (0.05 * s), 0, 1) * 0.05 * s / L);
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
      if (!hold) T = add3(T, wp, 0.55 * s);
    }
    arms.push({side: sd, hold: !!hold, pen, reach: hold ? len3(sub3(T, sh)) / (0.55 * s) : 0});
    const fd = nrm3(sub3(wr, el));
    const cuff = add3(wr, fd, -0.022 * s);
    S.grp(topM, {o: sh, F: axisU(sub3(sh, el))});
    S.cap(sh, el, 0.0605 * s, 0.05 * s);
    S.cap(el, cuff, 0.051 * s, 0.0385 * s, {k: 0.012 * s});
    S.grp(cuffM, {o: cuff});
    S.cyl(add3(cuff, fd, -0.004 * s), 0.026 * s, 0.0345 * s, 0.032 * s, axisU(fd), 0.004 * s);
    // lòng bàn tay quay vào thân; khi với ra trước thì úp xuống
    const fwd = clamp(dot3(fd, B.f));
    const n = grip ? grip.n : add3(mul3(TF.l, -sd * (1.05 - fwd)), [0, 1, 0], -fwd * 1.2);
    const curl = hold ? (hold.curl ?? {grip: 1, palm: 0.12, tip: 0.75}[hold.touch ?? 'grip']) : (o.curl ?? 0.32);
    hand(S, clay, add3(wr, fd, 0.012 * s), fd, len3(n) < 0.05 ? [0, -1, 0] : n, s, curl, sd, hold ? (hold.touch === 'tip' ? 1 : 0) : sd < 0 ? (o.point ?? 0) : 0);
  }
  if (bodyLog.on) {
    const eye = loc(loc(nt, HF, [0, 0.092 * s, 0.014 * s]), HF, [0, 0.004 * s, 0.06 * s]);
    let dir = HF.f;
    if (gaze) {
      const v = sub3(gaze, eye), yw = clamp(Math.atan2(dot3(v, HF.l), dot3(v, HF.f)), -0.52, 0.52), pt = clamp(Math.atan2(dot3(v, HF.u), Math.hypot(dot3(v, HF.l), dot3(v, HF.f))), -0.31, 0.31);
      dir = add3(add3(mul3(HF.l, Math.sin(yw) * Math.cos(pt)), HF.u, Math.sin(pt)), HF.f, Math.cos(yw) * Math.cos(pt));
    }
    bodyLog.on({s, eye, head: HF.f, eyeDir: dir, gaze, locked: !!lock, arms});
  }
};
