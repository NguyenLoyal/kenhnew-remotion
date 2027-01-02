/**
 * FACE SCULPT — gương mặt và mái tóc nhân vật phim tài liệu (khối liền SDF, đơn vị mét, gốc = giữa hai mắt)
 *
 * - Giải phẫu: hốc mắt lõm, gờ mày, sống mũi, cánh mũi, gò má, quai hàm, cằm, môi, tai có lòng; nếp nhăn, quầng mắt, râu lún phún theo tuổi.
 * - Da lì: không đốm bóng, có mảng sắc độ, lỗ chân lông; bóng khe tự vẽ (`h.ao`) ở hốc mắt, cánh mũi, dưới môi, dưới cằm, sau tai.
 * - Tóc: chỏm ôm sọ + từng lọn xếp lớp theo chiều chải của kiểu tóc, chất lì tán xạ; KHÔNG dùng một khối cầu trơn.
 * - `FaceSpec` là bộ số riêng của mỗi nhân vật: đổi bề ngang mặt, hàm, gò má, mũi, gờ mày, tuổi, màu da, tóc, râu, kính là ra người khác.
 * - Tự hạ chi tiết theo cỡ hiển thị nên nhân vật nền không tốn khung hình.
 */
import {add3, clamp, dot3, hx, lerp, loc, mul3, rnd, sub3, turn, type Fr, type V3} from './CoreEng';
import {bump, fadeF, fbm, isLite, mixc, mulc, n3, plainMat, setc, sstep, type Hit, type Mat, type Scn} from './CoreRay';

export type HairStyle = 'crop' | 'sidepart' | 'bob' | 'bun' | 'slick' | 'receding' | 'wavy' | 'bald';
export type FaceSpec = {
  /** màu da */
  skin?: string;
  /** 0 trẻ … 1 già: nếp nhăn, quầng mắt, má hóp */
  age?: number;
  /** 0 nam … 1 nữ: hàm nhỏ, gờ mày nhẹ */
  fem?: number;
  /** bề ngang mặt, quai hàm, độ dài cằm (1 = chuẩn) */
  wide?: number;
  jaw?: number;
  chin?: number;
  /** gò má / má: −1 hóp … +1 đầy */
  cheek?: number;
  /** cỡ mũi, bề ngang cánh mũi, độ gồ sống mũi */
  nose?: number;
  noseW?: number;
  bridge?: number;
  /** gờ mày, độ đậm lông mày */
  brow?: number;
  browK?: number;
  /** môi: sắc độ, độ dày */
  lip?: number;
  lipF?: number;
  /** râu lún phún 0..1, ria, râu quai nón ngắn */
  stubble?: number;
  stache?: boolean;
  beard?: boolean;
  eyeCol?: string;
  /** tóc hoa râm ở thái dương 0..1 */
  grey?: number;
};
export type HeadO = {
  spec: FaceSpec;
  hair: HairStyle;
  hairCol: string;
  gaze?: V3;
  /** mở mắt 0..1 */
  open: number;
  /** nhướng mày −1..1 */
  brow: number;
  /** há miệng 0..1 (đang nói) · nhếch môi −1..1 */
  mouth?: number;
  smile?: number;
  acc?: 'earpiece' | 'glasses';
  wrap: (m: Mat) => Mat;
  /** đội mũ: chỉ giữ phần tóc dưới vành mũ */
  hat?: boolean;
  /** cỡ đầu trên màn hình (điểm ảnh khung 960) */
  px: number;
};

/** da người lì: nền loang sắc độ, mảng ửng, lỗ chân lông; không có đốm bóng, chỉ một dải ánh rất rộng và yếu */
export const matteSkin = (col = '#C99A80', o: {red?: number; seed?: number} = {}): Mat => {
  const c = hx(col), sd = o.seed ?? 0;
  const b: V3 = [c[0] * 0.98, c[1] * 0.93, c[2] * 0.86], red: V3 = [b[0] * 0.96, b[1] * 0.68, b[2] * 0.64], dk: V3 = [b[0] * 0.72, b[1] * 0.7, b[2] * 0.66];
  return (h) => {
    const m = fbm(h.x * 26 + sd, h.y * 26, h.z * 26), q = n3(h.x * 9 + sd, h.y * 9 + 4, h.z * 9), fk = fadeF(h, 0.004);
    setc(h, b, 0.97 + 0.18 * (m - 0.5));
    mixc(h, red, (0.16 + (o.red ?? 0) * 0.3) * sstep(0.45, 0.78, m));
    mixc(h, dk, 0.16 * sstep(0.5, 0.8, q));
    if (h.tag === 1) mixc(h, red, 0.34 + (o.red ?? 0) * 0.4);
    if (fk > 0) mulc(h, 1 - 0.12 * fk * sstep(0.6, 0.95, n3(h.x * 900, h.y * 900, h.z * 900)));
    bump(h, 420, 0.1);
    bump(h, 90, 0.04);
    h.gl = 0.035;
    h.gp = 7;
    h.ss = 0.4;
    h.gk = 0.035;
  };
};
/** tóc lì: rãnh tối giữa các lọn, chân tóc sẫm, ánh tán xạ rất rộng */
export const matteHair = (col: string, grey = 0): Mat => {
  const b = hx(col), gr: V3 = [168, 164, 158];
  return (h) => {
    const a = Math.atan2(h.lx, h.lz + 0.02), w = n3(h.lx * 24, h.ly * 14, h.lz * 24) * 1.6;
    const s = (n3(a * 38 + w * 3, h.ly * 8, w) - 0.5) * 0.7 + (n3(a * 100 + w * 5, h.ly * 14, w + 4) - 0.5) * 0.7 * fadeF(h, 0.0022);
    const lo = n3(a * 17 + w * 2, h.ly * 5, 3 + w), k = Math.max(0.3, fadeF(h, 0.006));
    setc(h, b);
    if (grey > 0) mixc(h, gr, grey * clamp(sstep(0.05, -0.03, h.ly) * 0.9 + 0.35 * sstep(0.5, 0.85, n3(a * 60, h.ly * 10, 7))));
    mulc(h, 0.86 + 0.85 * s * k + 0.34 * (lo - 0.5));
    mulc(h, 1 - 0.36 * sstep(0.42, 0.16, lo));
    const u = (s * 0.8 + (lo - 0.5) * 0.45), co = Math.cos(a), si = Math.sin(a);
    h.nx += u * co; h.nz -= u * si;
    const l = Math.hypot(h.nx, h.ny, h.nz) || 1;
    h.nx /= l; h.ny /= l; h.nz /= l;
    h.gl = 0.035;
    h.gp = 7;
    h.fz = 0.3;
    h.gk = 0.12;
  };
};

const g2 = (a: number, b: number) => Math.exp(-a * a - b * b);

/** toàn bộ đầu: o = gốc giữa hai mắt, F = hệ trục mặt, nb = gốc cổ, s = tỉ lệ */
export const sculptHead = (S: Scn, o: V3, F: Fr, nb: V3, s: number, H: HeadO) => {
  const T = (x: number, y: number, z: number): V3 => loc(o, F, [x * s, y * s, z * s]);
  const r = (x: number, y: number, z: number): V3 => [x * s, y * s, z * s];
  const q = H.spec, lite = isLite(), far = H.px < 15, near = !lite && H.px > 46;
  const fem = q.fem ?? 0, age = q.age ?? 0.35, wd = (q.wide ?? 1) * lerp(1, 0.965, fem), jw = (q.jaw ?? 1) * lerp(1, 0.84, fem), chin = q.chin ?? 1, ck = q.cheek ?? 0;
  const nk = (q.nose ?? 1) * lerp(1, 0.88, fem), nw = (q.noseW ?? 1) * lerp(1, 0.9, fem), nb0 = q.bridge ?? 0, br = (q.brow ?? 1) * lerp(1, 0.55, fem);
  const SO = lerp(1, 0.35, fem);
  const ew = 0.0308 * lerp(1, wd, 0.6), eyY = 0.005, my = -0.0545 * lerp(1, chin, 0.5), op = H.mouth ?? 0, smi = H.smile ?? 0, gp = 0.0105 * op, ey = clamp(H.open);
  const mw = 0.0252 * lerp(1, wd, 0.7) + 0.004 * smi;
  const base = matteSkin(q.skin ?? '#C9A088', {seed: 3 + age * 9});
  const sk = hx(q.skin ?? '#C9A088'), dkS: V3 = [sk[0] * 0.55, sk[1] * 0.46, sk[2] * 0.42], redS: V3 = [sk[0] * 0.94, sk[1] * 0.62, sk[2] * 0.58], beardS: V3 = [sk[0] * 0.5, sk[1] * 0.5, sk[2] * 0.52];
  const bw = hx(H.hairCol).map((v) => v * 0.7), stub = Math.max(q.stubble ?? 0, q.beard ? 1 : 0);
  if (far) {
    S.grp(H.wrap(base), {o, F});
    S.cap(nb, T(0, -0.06, -0.018), 0.054 * s, 0.05 * s, {k: 0.02 * s});
    S.ell(T(0, 0.03, -0.012), r(0.0755 * wd, 0.089, 0.095), F, {k: 0.03 * s}).ell(T(0, -0.045, 0.026), r(0.052 * jw, 0.058 * chin, 0.056), F, {k: 0.034 * s});
    S.cap(T(0, 0.012, 0.084), T(0, -0.022, 0.1), 0.008 * s, 0.01 * s, {k: 0.01 * s});
    if (H.hat) return;
    S.grp(H.wrap(matteHair(H.hairCol, q.grey ?? 0)), {o, F});
    if (H.hair !== 'bald') S.ell(T(0, 0.04, -0.024), r(0.084 * wd, 0.089, 0.1), F, {k: 0.02 * s});
    S.ell(T(0, -0.005, -0.045), r(0.08 * wd, 0.06, 0.066), F, {k: 0.03 * s}).ell(T(0, -0.012, 0.09), r(0.07, 0.085, 0.07), F, {cut: true, k: 0.01 * s});
    if (H.hair === 'bun') S.ell(T(0, 0.05, -0.12), r(0.042, 0.042, 0.036), F);
    return;
  }
  const skin: Mat = (h) => {
    base(h);
    const X = h.lx / s, Y = h.ly / s, Z = h.lz / s, ax = Math.abs(X);
    if (Z > -0.005) {
      // mảng sắc độ: má, chóp mũi, tai ửng; hốc mắt sẫm; vùng râu xám
      mixc(h, redS, 0.2 * g2((ax - 0.045) / 0.018, (Y + 0.026) / 0.015) + 0.2 * g2(X / 0.013, (Y + 0.024) / 0.012));
      mixc(h, dkS, SO * (0.24 + 0.2 * age) * g2((ax - ew + 0.004) / 0.019, (Y - eyY - 0.005) / 0.0135));
      mixc(h, dkS, SO * (0.08 + 0.26 * age) * g2((ax - ew + 0.003) / 0.015, (Y - eyY + 0.0155) / 0.0062));
      // bóng khe tự nhiên: hốc mắt trong, cánh mũi, rãnh mũi–má, dưới môi, dưới cằm
      h.ao *= 1 - 0.42 * g2((ax - 0.0175) / 0.0085, (Y - 0.012) / 0.011);
      h.ao *= 1 - 0.38 * g2((ax - 0.0165 * nw) / 0.0055, (Y + 0.027) / 0.009);
      h.ao *= 1 - SO * (0.1 + 0.34 * age) * g2((ax - 0.0215 - (-0.022 - Y) * 0.44) / 0.0042, (Y + 0.041) / 0.017);
      h.ao *= 1 - 0.3 * g2(X / 0.017, (Y - my + 0.016) / 0.005);
      h.ao *= 1 - 0.45 * sstep(-0.094 * chin, -0.112 * chin, Y);
      if (ck < 0) h.ao *= 1 + 0.32 * ck * g2((ax - 0.047) / 0.012, (Y + 0.05) / 0.02);
      const dt = Math.max(0.25, fadeF(h, 0.005));
      // nếp trán, chân chim, nhăn giữa hai mày
      if (age > 0.3) {
        mulc(h, 1 - 0.24 * age * dt * sstep(0.72, 1, Math.sin(Y * 590 + n3(X * 30, 2, 3) * 3.4)) * sstep(0.042, 0.052, Y) * sstep(0.084, 0.072, Y) * sstep(0.05, 0.03, ax));
        mulc(h, 1 - 0.3 * age * dt * sstep(0.62, 1, Math.sin(Math.atan2(Y - eyY, ax - 0.05) * 13)) * g2((ax - 0.058) / 0.008, (Y - eyY) / 0.012));
        mulc(h, 1 - 0.34 * age * dt * g2((ax - 0.0055) / 0.0016, (Y - 0.031) / 0.009));
      }
      if (stub > 0) {
        const bz = Math.max(sstep(-0.03, -0.052, Y) * sstep(0.0, 0.028, Z + ax * 0.2), 0) * (1 - g2(X / 0.02, (Y - my) / 0.009) * 0.9) * (1 - sstep(0.02, 0, Math.abs(Y + 0.03)) * sstep(0.03, 0.02, ax) * 0.6);
        mixc(h, q.beard ? bw : beardS, stub * bz * (0.45 + 0.4 * n3(h.x * 760, h.y * 760, h.z * 760)));
        h.gk += 0.1 * stub * bz;
      }
      // lông mày: từng sợi ngắn, thưa dần ra đuôi, theo độ nhướng
      const tb = (ax - 0.0125) / 0.037;
      if (tb > -0.06 && tb < 1.06) {
        const yb = eyY + 0.0212 + 0.0046 * Math.sin(clamp(tb) * 2.2) - 0.002 * tb + H.brow * (0.0042 - 0.002 * tb), wb = lerp(0.0036, 0.0012, clamp(tb)) * lerp(1, 0.66, fem) * (q.browK ?? 1), e = Math.max(0.0009, (h.fp * 0.8) / s);
        mixc(h, bw, (0.6 + 0.4 * n3(ax * 700 - Y * 420, Y * 150, 1)) * 0.88 * (1 - sstep(wb - e, wb + e, Math.abs(Y - yb))) * sstep(-0.05, 0.06, tb) * sstep(1.05, 0.8, tb));
      }
      // môi + khe miệng
      const mt = X / mw, yc = Y - my - (0.0095 * smi - 0.0015) * mt * mt, inr = 1 - sstep(0.86, 1.04, Math.abs(mt)), e = Math.max(0.0008, (h.fp * 0.7) / s);
      if (inr > 0) {
        const lf = q.lipF ?? 1, up = 0.0052 * lf * (1 - 0.8 * mt * mt) + 0.0008, dn = 0.0068 * lf * (1 - 0.75 * mt * mt) + gp;
        mixc(h, redS, (0.42 + (q.lip ?? 0) * 0.5) * inr * (1 - sstep(up - e, up + e, yc)) * sstep(-dn - e, -dn + e, yc));
        mixc(h, [46, 24, 22], 0.8 * (1 - 0.45 * Math.abs(mt)) * (1 - sstep(0.0007, 0.0007 + e * 1.6, Math.abs(yc))));
      }
      // mí trên + nếp mí
      const u = (ax - ew) / 0.0165;
      if (u > -1.1 && u < 1.15) { const a = Math.max(0, 1 - u * u), yu = eyY + lerp(0.0082, 0.0093, fem) * ey * a; mixc(h, [40, 25, 22], lerp(0.72, 0.95, fem) * g2(0, (Y - yu - 0.0006) / 0.0019) * sstep(-0.05, 0.3, a)); mulc(h, 1 - 0.3 * g2(0, (Y - yu - 0.0068) / 0.0016) * sstep(0.05, 0.5, a)); }
      if (H.px > 40) h.dt = Math.abs(Y - eyY) < 0.016 && ax < 0.055 ? 1 : 0;
    }
    if (h.tag === 5) { setc(h, [38, 15, 14]); h.ss = 0; }
    if (h.tag === 6) { mulc(h, 0.7); h.ao *= 0.6; }
  };
  S.grp(H.wrap(skin), {o, F});
  // cổ: hai cơ ức đòn chũm + yết hầu
  const nt = T(0, -0.064, -0.02), nr = lerp(0.055, 0.046, fem) * lerp(1, wd, 0.5);
  S.cap(nb, nt, nr * s, (nr - 0.003) * s, {k: 0.026 * s});
  if (near) {
    for (const d of [-1, 1]) S.cap(add3(nb, add3(mul3(F.l, d * 0.016 * s), F.f, 0.042 * s)), T(d * 0.058, -0.04, -0.028), 0.012 * s, 0.013 * s, {k: 0.02 * s});
    if (fem < 0.5) S.ell(add3(add3(nb, sub3(nt, nb), 0.52), F.f, 0.05 * s), r(0.009, 0.013, 0.009), F, {k: 0.016 * s});
  }
  // sọ, trán, hàm, cằm
  S.ell(T(0, 0.03, -0.012), r(0.0755 * wd, 0.089, 0.095), F, {k: 0.03 * s}).ell(T(0, 0.036, 0.024), r(0.061 * wd, 0.05, 0.056), F, {k: 0.03 * s});
  S.ell(T(0, -0.036, 0.02), r(0.0525 * lerp(1, wd * jw, 0.6), 0.062 * lerp(1, chin, 0.6), 0.0625), F, {k: 0.034 * s});
  const cy = -0.088 * chin - 0.012 * op;
  S.ell(T(0, cy, 0.056), r(0.0205 * jw, 0.0158, 0.0205), F, {k: 0.026 * s});
  for (const d of [-1, 1]) {
    S.ell(T(d * 0.0405 * jw * wd, -0.054 * lerp(1, chin, 0.6) - 0.005 * op, 0.002), r(0.0175 * jw, 0.024, 0.031), turn(F, 0, 0, d * 14), {k: 0.03 * s});
    S.cap(T(d * 0.034 * jw, cy + 0.018, 0.022), T(d * 0.01, cy, 0.056), 0.0165 * s, 0.0145 * s, {k: 0.024 * s});
    // gò má cao, má đầy / hóp
    S.ell(T(d * 0.0445 * wd, -0.0165 + 0.004 * smi, 0.054), r(0.0185, 0.0125, 0.0185), turn(F, d * 24, 0, 0), {k: 0.028 * s});
    if (ck > 0) S.ell(T(d * 0.039, -0.042, 0.047), r(0.02, 0.019, 0.0165 + 0.005 * ck), turn(F, d * 24, 0, 0), {k: 0.026 * s});
    if (age > 0.55 && ck > -0.45) S.ell(T(d * 0.033, -0.071, 0.04), r(0.012, 0.012, 0.013), F, {k: 0.02 * s});
  }
  for (const d of [-1, 1]) {
    // hốc mắt khoét + gờ mày che bóng
    S.ell(T(d * (ew - 0.001), eyY + 0.002, 0.0915), r(0.0198, 0.0148, 0.0188), F, {cut: true, k: 0.015 * s});
    S.cap(T(d * 0.013, eyY + 0.0215 + 0.0012 * H.brow, 0.0815 + 0.0025 * br), T(d * 0.05 * wd, eyY + 0.02, 0.065), lerp(0.0056, 0.0086, clamp(br)) * s, 0.0062 * s, {k: 0.014 * s});
    // tai: vành + lòng khoét
    S.ell(T(d * 0.0805 * wd, -0.002, -0.012), r(0.0088, 0.0305, 0.0185), turn(F, -d * 24, -8, 0), {k: 0.006 * s});
    if (near) S.ell(T(d * 0.0885 * wd, 0.0, -0.004), r(0.0044, 0.0185, 0.0098), turn(F, -d * 24, -8, 0), {cut: true, k: 0.005 * s, tag: 6}).ell(T(d * 0.081 * wd, -0.027, -0.006), r(0.0052, 0.0075, 0.0066), F, {k: 0.004 * s});
  }
  // mí trên / mí dưới ôm nhãn cầu, khép theo ey
  for (const d of [-1, 1]) {
    const U = eyY + lerp(0.0002, lerp(0.0073, 0.0084, fem), ey), L = eyY - lerp(0.0014, 0.0072, ey) + 0.0016 * Math.max(0, smi), dr = 0.0016 * age;
    S.chain([T(d * (ew - 0.0155), eyY - 0.0002, 0.0792), T(d * (ew - 0.0068), U - 0.0014, 0.0842), T(d * (ew + 0.003), U - dr * 0.4, 0.0832), T(d * (ew + 0.0152), eyY - 0.0004 - dr, 0.0718)], [0.0013 * s, 0.0021 * s, 0.0022 * s, 0.0014 * s], {k: 0.0075 * s});
    S.chain([T(d * (ew - 0.0155), eyY - 0.0006, 0.0792), T(d * (ew - 0.005), L, 0.0832), T(d * (ew + 0.0045), L, 0.0815), T(d * (ew + 0.0152), eyY - 0.001 - dr, 0.0718)], [0.001 * s, 0.0013 * s, 0.0014 * s, 0.001 * s], {k: 0.008 * s});
    if (age > 0.4 && near) S.cap(T(d * (ew - 0.009), eyY - 0.0165, 0.0805), T(d * (ew + 0.009), eyY - 0.0155, 0.0755), 0.0028 * s, 0.0026 * s, {k: 0.008 * s});
  }
  // mũi: sống, chóp, cánh, lỗ
  S.cap(T(0, 0.018, 0.0825), T(0, -0.004, 0.0925 + 0.003 * nb0), 0.0062 * s * nk, 0.0074 * s * nk, {k: 0.012 * s}).cap(T(0, -0.004, 0.0925 + 0.003 * nb0), T(0, -0.0235 * lerp(1, nk, 0.6), 0.1035 + 0.006 * (nk - 1)), 0.0068 * s * nk, 0.009 * s * nk, {k: 0.008 * s});
  for (const d of [-1, 1]) {
    S.ell(T(d * 0.0106 * nk * nw, -0.0265 * lerp(1, nk, 0.6), 0.0925), r(0.0068 * nk * nw, 0.0062 * nk, 0.0088 * nk), F, {k: 0.006 * s});
    if (near) S.ell(T(d * 0.0058 * nw, -0.0335 * lerp(1, nk, 0.6), 0.0975), r(0.003 * nw, 0.0024, 0.0042), F, {cut: true, k: 0.002 * s, tag: 5});
  }
  // miệng
  const M = (t: number, dy = 0, dz = 0): V3 => T(t * mw, my + dy + (0.0095 * smi - 0.0015) * t * t, 0.0856 - (0.0135 + 0.004 * Math.abs(smi)) * t * t + dz), N = near ? [-1, -0.55, 0, 0.55, 1] : [-1, 0, 1], lf = q.lipF ?? 1;
  S.ell(T(0, my + 0.001, 0.0655), r(0.027, 0.021, 0.0185), F, {k: 0.022 * s});
  S.chain(N.map((t) => M(t, 0.0026 + gp * 0.4 * (1 - t * t))), N.map((t) => (0.003 * lf - 0.0018 * t * t) * s), {k: 0.0036 * s});
  S.chain(N.map((t) => M(t, -0.0034 - gp * (1 - t * t), -0.002 * op)), N.map((t) => (0.004 * lf - 0.0026 * t * t) * s), {k: 0.0042 * s});
  S.chain(N.map((t) => M(t, -gp * 0.3 * (1 - t * t), 0.0012)), N.map((t) => (0.0011 + (0.0004 + gp * 0.62) * (1 - t * t)) * s), {cut: true, k: 0.0012 * s, tag: 5});
  if (q.stache || q.beard) {
    S.grp(H.wrap(matteHair(H.hairCol, q.grey ?? 0)), {o, F});
    S.chain([T(-0.021, my + 0.0075, 0.0835), T(0, my + 0.0118, 0.0895), T(0.021, my + 0.0075, 0.0835)], [0.0026 * s, 0.0046 * s, 0.0026 * s], {k: 0.004 * s});
    if (q.beard) S.ell(T(0, cy - 0.003, 0.055), r(0.024 * jw, 0.0165, 0.0205), F, {k: 0.012 * s});
  }

  /* mắt: nhãn cầu ngà lì, tròng có viền sẫm, đồng tử, một đốm sáng nhỏ; mí trên đổ bóng lên nhãn cầu */
  const iris = hx(q.eyeCol ?? '#4A3426'), lk = [-1, 1].map((d): [number, number] => {
    if (!H.gaze) return [0, 0];
    const v = sub3(H.gaze, T(d * ew, eyY, 0.0722)), x = dot3(v, F.l), y = dot3(v, F.u), z = dot3(v, F.f);
    return [Math.sin(clamp(Math.atan2(x, z), -0.55, 0.55)) * 0.0118, Math.sin(clamp(Math.atan2(y, Math.hypot(x, z)), -0.35, 0.35)) * 0.0118];
  });
  S.grp((h) => {
    const k = h.lx > 0 ? 1 : 0, sg = k ? 1 : -1, X = h.lx / s - sg * ew - lk[k][0], Y = h.ly / s - eyY - lk[k][1], R = Math.hypot(X, Y);
    setc(h, [188, 180, 168]);
    mixc(h, [158, 112, 98], 0.34 * sstep(0.0075, 0.012, Math.hypot(h.lx / s - sg * ew, h.ly / s - eyY)));
    mixc(h, iris, 1 - sstep(0.0062, 0.0071, R));
    mixc(h, [18, 14, 13], 0.6 * (1 - sstep(0.0008, 0.0016, Math.abs(R - 0.0062))));
    mixc(h, [9, 8, 9], 1 - sstep(0.0027, 0.0034, R));
    mixc(h, [224, 226, 222], 0.75 * (1 - sstep(0.0007, 0.0015, Math.hypot(X + 0.0021, Y - 0.0026))));
    mulc(h, 1 - 0.6 * sstep(-0.001, 0.0075, h.ly / s - eyY));
    h.gl = 0.12; h.gp = 40; h.dt = 1;
  }, {o, F, cast: false});
  for (const d of [-1, 1]) S.ell(T(d * ew, eyY, 0.0722), 0.0122 * s);

  /* ═══ TÓC ═══ */
  hairOf(S, o, F, s, H, T, r, wd, near);

  /* phụ kiện */
  if (H.acc === 'glasses') {
    S.grp(H.wrap(plainMat('#1B1D22', 0.18, 22)), {cast: false});
    for (const d of [-1, 1]) {
      const c = d * (ew + 0.0012), hw = 0.0218, hh = 0.0148, y0 = eyY - 0.0022, zi = 0.0958, zo = 0.0895;
      const A = T(c - d * hw, y0 + hh, zi), B = T(c + d * hw, y0 + hh * 0.96, zo), C = T(c + d * (hw - 0.003), y0 - hh, zo), D = T(c - d * (hw - 0.004), y0 - hh, zi);
      S.chain([A, B, C, D, A], [0.0015 * s]);
      S.chain([T(c + d * hw, y0 + 0.01, zo), T(d * 0.0795 * wd, 0.012, 0.06), T(d * 0.0855 * wd, 0.013, -0.012), T(d * 0.084 * wd, -0.002, -0.028)], [0.0018 * s]);
    }
    S.cap(T(-0.0098, eyY + 0.005, 0.0965), T(0.0098, eyY + 0.005, 0.0965), 0.0016 * s);
  } else if (H.acc === 'earpiece') {
    S.grp(H.wrap(plainMat('#1A2130', 0.2, 20)), {cast: false});
    S.ell(T(-0.089, -0.002, -0.004), r(0.0075, 0.0085, 0.0085), F);
    S.cap(T(-0.089, 0.0, -0.006), T(-0.087, 0.024, -0.022), 0.0032 * s);
    const n = 44, pts: V3[] = [T(-0.087, 0.024, -0.022), T(-0.086, 0.006, -0.034)];
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = u * Math.PI * 2 * 5, k = 0.0075 * sstep(0, 0.12, u);
      pts.push(T(-0.083 + 0.02 * sstep(0, 0.6, u) + Math.cos(a) * k, -0.004 - 0.134 * u, -0.036 + 0.012 * u + Math.sin(a) * k));
    }
    S.grp(H.wrap(plainMat('#C6D2E2', 0.2, 20)), {cast: false});
    S.chain(pts, [0.0034 * s]);
  }
};

/** mái tóc: chỏm ôm sọ (khoét mặt, gáy, quanh tai) + các lọn xếp lớp theo chiều chải */
const hairOf = (S: Scn, o: V3, F: Fr, s: number, H: HeadO, T: (x: number, y: number, z: number) => V3, r: (x: number, y: number, z: number) => V3, wd: number, near: boolean) => {
  const st = H.hair, lite = isLite(), mat = H.wrap(matteHair(H.hairCol, H.spec.grey ?? 0));
  // rãnh lọn nổi thật trên chỏm: lệch theo góc quanh đầu và chiều cao
  const groove = (amp: number) => (x: number, y: number, z: number): number => {
    const X = x - o[0], Y = y - o[1], Z = z - o[2], lx = X * F.l[0] + Y * F.l[1] + Z * F.l[2], ly = (X * F.u[0] + Y * F.u[1] + Z * F.u[2]) / s, lz = X * F.f[0] + Y * F.f[1] + Z * F.f[2], a = Math.atan2(lx, lz);
    return -s * amp * (0.66 * n3(a * 15 + n3(ly * 20, a * 3, 2) * 1.5, ly * 15, 3) + 0.34 * n3(a * 40, ly * 24, 7));
  };
  const opt = {o, F, ...(lite || !near ? {} : {dz: groove(st === 'crop' ? 0.0045 : 0.0055), dzA: 0.006 * s})};
  /** điểm trên mặt chỏm tóc: az quanh trục đứng (0 = trước, + = bên trái nhân vật), el = góc cao */
  const P = (az: number, el: number, k = 1): V3 => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return T(Math.sin(a) * Math.cos(e) * 0.083 * wd * k, 0.034 + Math.sin(e) * 0.09 * k, -0.02 + Math.cos(a) * Math.cos(e) * 0.099 * k); };
  const lock = (p: V3[], w: number, w2: number, k = 0.007) => S.chain(p, p.map((_, i) => lerp(w, w2, i / Math.max(1, p.length - 1)) * s), {k: k * s});
  const ears = (e = 0.03) => { for (const d of [-1, 1]) S.ell(T(d * 0.088 * wd, -0.012, -0.004), r(0.026, e, 0.027), F, {cut: true, k: 0.004 * s}); };
  const rec = st === 'receding' ? 0.02 : 0;
  S.grp(mat, opt);
  if (H.hat) {
    // chỉ phần gáy và tóc mai lộ dưới vành mũ
    S.ell(T(0, 0.0, -0.045), r(0.079 * wd, 0.062, 0.064), F, {k: 0.02 * s}).ell(T(0, -0.02, 0.09), r(0.07, 0.09, 0.075), F, {cut: true, k: 0.01 * s}).box(T(0, -0.13, 0), r(0.2, 0.082, 0.2), 0.012 * s, F, {cut: true, k: 0.008 * s});
    ears();
    if (st === 'bun' || st === 'bob') S.ell(T(0, -0.045, -0.092), r(0.032, 0.03, 0.028), F, {k: 0.016 * s});
    return;
  }
  if (st === 'bald') {
    S.ell(T(0, 0.004, -0.03), r(0.081 * wd, 0.052, 0.083), F, {k: 0.01 * s}).box(T(0, 0.13, 0), r(0.2, 0.09, 0.2), 0.01 * s, F, {cut: true, k: 0.016 * s}).ell(T(0, -0.005, 0.07), r(0.085, 0.1, 0.07), F, {cut: true, k: 0.01 * s});
    ears();
    return;
  }
  if (st === 'bob') {
    S.ell(T(0, 0.036, -0.018), r(0.09 * wd, 0.096, 0.103), F, {k: 0.02 * s}).ell(T(0, -0.045, -0.032), r(0.095 * wd, 0.085, 0.084), F, {k: 0.035 * s});
    S.box(T(0, -0.066, 0.107), r(0.066, 0.125, 0.085), 0.03 * s, F, {cut: true, k: 0.006 * s}).box(T(0, -0.18, 0), r(0.2, 0.075, 0.2), 0.004 * s, F, {cut: true, k: 0.01 * s});
    if (!lite) for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const a = d * (38 + i * 24); lock([P(d * 12, 82 - i * 4, 1.05), P(a, 38, 1.13), P(a + d * 3, -12, 1.18), P(a + d * 4, -52, 1.24)], 0.014, 0.011); }
    lock([P(26, 70, 1.03), P(-8, 56, 1.06), P(-46, 36, 1.08), P(-66, 4, 1.1)], 0.015, 0.009);
    return;
  }
  S.ell(T(0, 0.034, -0.021), r(0.0815 * wd, 0.0885, 0.0985), F, {k: 0.02 * s}).ell(T(0, -0.012, -0.053), r(0.0745 * wd, 0.062, 0.057), F, {k: 0.03 * s});
  S.ell(T(0, -0.012 + rec, 0.088 - rec * 0.6), r(0.0665, 0.084, 0.068 + rec * 0.7), F, {cut: true, k: 0.008 * s});
  if (rec) for (const d of [-1, 1]) S.ell(T(d * 0.036, 0.083, 0.066), r(0.021, 0.026, 0.04), F, {cut: true, k: 0.012 * s});
  S.box(T(0, -0.142, 0), r(0.2, 0.085, 0.2), 0.012 * s, F, {cut: true, k: 0.01 * s});
  ears(st === 'bun' ? 0.02 : 0.034);
  // dọn mảng tóc trước tai: thái dương và má trống, chỉ chừa tóc mai ngắn
  if (st !== 'bun') S.box(T(0, -0.078, 0.102), r(0.2, 0.1, 0.1), 0.004 * s, F, {cut: true, k: 0.006 * s});
  // tóc mai trước tai
  if (near) for (const d of [-1, 1]) S.cap(T(d * 0.0748 * wd, 0.03, 0.01), T(d * 0.0738 * wd, 0.004, 0.0105), 0.0056 * s, 0.0018 * s, {k: 0.007 * s});
  if (lite) { S.ell(T(0, 0.085, 0.004), r(0.064 * wd, 0.04, 0.072), F, {k: 0.02 * s}); return; }
  S.grp(mat, {o, F});
  const m = near ? 1 : 0.6;
  if (st === 'sidepart') {
    // rẽ ngôi lệch trái: lọn chải từ đường ngôi qua đỉnh, buông xuống bên phải và ra sau
    const n = Math.round(9 * m) + 2;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), a0 = lerp(24, 152, u), j = rnd(i * 3.7) - 0.5;
      lock([P(a0, 58 + 6 * j, 1.0), P(lerp(2, -178, u * 0.62 + 0.02), 72 + 6 * j, 1.075), P(lerp(-34, -152, u), 47 + 8 * j, 1.075), P(lerp(-60, -160, u), 18 + 8 * j, 1.02)], 0.0155, 0.007);
    }
    for (let i = 0; i < Math.round(5 * m); i++) { const a0 = 32 + i * 27; lock([P(a0 - 4, 56, 1.01), P(a0 + 8, 34, 1.035), P(a0 + 14, 8, 1.0)], 0.011, 0.005); }
    lock([P(18, 61, 1.02), P(-8, 60, 1.1), P(-34, 47, 1.09), P(-52, 30, 1.02)], 0.014, 0.006);
  } else if (st === 'slick' || st === 'receding') {
    // chải ngược ra sau; tóc hói trán thì mỏng và ôm sọ hơn
    const n = Math.round(11 * m) + 2;
    for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5, j = rnd(i * 5.1) - 0.5; const e0 = rec ? 66 - Math.abs(u) * 62 : 50 - Math.abs(u) * 34, up = rec ? 1.012 : 1.065, a1 = u * (rec ? 150 : 118); lock([P(u * (rec ? 128 : 104), e0 + 4 * j, 0.99), P(a1, Math.min(84, e0 + 22), up), P((u < 0 ? -180 : 180) - (u < 0 ? -1 : 1) * Math.abs(u) * 130, 62 - Math.abs(u) * 60 + 6 * j, up - 0.01), P((u < 0 ? -180 : 180) - (u < 0 ? -1 : 1) * Math.abs(u) * 112, 14 + 6 * j, 1.0)], rec ? 0.011 : 0.0145, 0.0075); }
  } else if (st === 'wavy') {
    const n = Math.round(15 * m) + 4;
    for (let i = 0; i < n; i++) { const a = -150 + (300 * i) / (n - 1), j = rnd(i * 7.7) - 0.5, e = 78 - 10 * Math.abs(j), d = a > 0 ? 1 : -1; lock([P(a * 0.35 + 10, e, 1.0), P(a * 0.75, 62 + 12 * j, 1.075), P(a + d * 9, 42 + 9 * j, 1.07), P(a - d * 5, Math.abs(a) < 62 ? 34 + 5 * j : 14 + 12 * j, 1.0)], 0.0165, 0.0085, 0.012); }
    lock([P(26, 58, 1.03), P(0, 58, 1.13), P(-26, 44, 1.09), P(-38, 32, 1.02)], 0.014, 0.006);
  } else if (st === 'bun') {
    for (const d of [-1, 1]) for (let i = 0; i < Math.round(6 * m) + 1; i++) { const a = d * (8 + i * 16); lock([P(a, 50 - i * 5.5, 1.0), P(d * (52 + i * 15), 48 - i * 8, 1.045), P(d * (120 + i * 7), 32 - i * 4, 1.035), P(d * 170, 18, 1.05)], 0.0125, 0.01); }
    S.ell(T(0, 0.04, -0.128), r(0.038, 0.037, 0.03), F, {k: 0.012 * s});
    if (near) for (let i = 0; i < 5; i++) { const a = i * 1.257; S.tor(T(Math.cos(a) * 0.011, 0.04 + Math.sin(a) * 0.011, -0.134), 0.022 * s, 0.0095 * s, turn(F, i * 50, 70, i * 72), 1, {k: 0.004 * s}); }
  } else {
    // crop: tóc ngắn, túm nhỏ hướng ra trước và lệch bên
    const n = Math.round(24 * m), up = 1.045;
    for (let i = 0; i < n; i++) {
      const e = 32 + 54 * Math.sqrt(rnd(i * 2.3 + 1)), a = (i * 137.5) % 360 - 180;
      if (Math.abs(a) < 50 && e < 57) continue;
      const da = -14 * Math.sign(a || 1);
      lock([P(a, e, 0.99), P(a + da, e + 2, up + 0.012 * rnd(i)), P(a + da * 2.1, e - 5, up)], 0.0115, 0.005, 0.008);
    }
    for (let i = 0; i < 6; i++) { const a = -44 + i * 17; lock([P(a, 70, 1.03), P(a - 5, 60, 1.065), P(a - 9, 51, 1.01)], 0.0115, 0.0042, 0.008); }
  }
};
export type {Hit};
