/** TÀU KHU TRỤC, XE HƠI, KHU BÁN LẺ: khối vát theo mặt phẳng cắt (không dùng hộp thô), chi tiết theo ảnh thực tế */
import {emitMat, fbm, mulc, n3, plainMat, setc, sstep, type Hit, type Mat, type Scn} from '../core/CoreRay';
import {ID, add3, clamp, hx, lerp, mul3, nrm3, rnd, type Fr, type V3} from '../core/CoreEng';
import {DARK, STEEL, WHITE, aimFr, alongF, alongL, lattice, m1, place, rm, yawFr} from './Ep01Assets';
import {hazed, tree, type World} from './Ep01World';

const GLASS = hx('#121A24') as V3;
const paint = (h: Hit, c: V3, a = 1) => { h.r += (c[0] - h.r) * a; h.g += (c[1] - h.g) * a; h.b += (c[2] - h.b) * a; };
/** nét vẽ rộng w quanh d = 0, tự nhạt khi nhỏ hơn điểm ảnh */
const ink = (h: Hit, d: number, w: number, s: number) => { const e = (h.fp / s) * 0.8 + 1e-4; return clamp((w - Math.abs(d)) / e + 0.5) * clamp((w * 4) / e); };
/** cắt bỏ nửa không gian phía n của mặt phẳng qua p (đơn vị thế giới) */
const plane = (S: Scn, p: V3, n: V3, B: number, k = 0) => { const N = nrm3(n), F = aimFr(N); S.box(add3(p, N, B), [B, B, B], 0.0005, F, {cut: true, k}); };

/* ═════════════ TÀU KHU TRỤC ═════════════ (+x = mũi, dài 4.7·s, mớn nước tại y = 0) */
export const SHIP_DOME: V3 = [-0.98, 0.86, 0];
const HULLP: [number, number, number, number][] = [ // x, nửa rộng tại boong, góc chụm °, góc loe °
  [-0.4, 0.31, 0, 7], [0.75, 0.292, 5, 10], [1.35, 0.235, 9.5, 15], [1.95, 0.125, 15, 20],
];
export const warship = (S: Scn, p: V3, s: number, t: number) => {
  const O: V3 = [p[0], p[1] + 0.012 * s * Math.sin(t * 0.05), p[2]], q = place(O, ID, s);
  const pl = (x: number, y: number, z: number, n: V3, k = 0) => plane(S, q(x, y, z), n, 3 * s, k * s);
  const L = {o: O, F: ID};
  const steel = (col: string, o: {hull?: boolean; panel?: number} = {}): Mat => {
    const base = plainMat(col, 0.22, 16, {grit: 0.02});
    return rm((h: Hit) => {
      base(h);
      const x = h.lx / s, y = h.ly / s, z = h.lz / s, side = Math.abs(h.az) > Math.abs(h.ax) ? x : z;
      mulc(h, 0.95 + 0.08 * n3(x * 2.4, y * 7, z * 5));
      if (Math.abs(h.ay) < 0.75) {
        const g = o.panel ?? 0.17, ci = Math.floor(side / g), cj = Math.floor(y / 0.105);
        mulc(h, 0.97 + 0.055 * rnd(ci * 7.3 + cj * 31.7 + 5));
        const rs = n3(side * 38, 2, cj * 3 + 1), dn = 1 - m1(y / 0.105);
        if (rs > 0.9) { const k = (rs - 0.9) * 1.7 * dn * clamp(1.6 - (h.fp / s) * 60); h.r += (118 - h.r) * k; h.g += (84 - h.g) * k; h.b += (62 - h.b) * k; }
        mulc(h, 1 - 0.3 * Math.max(ink(h, (m1(side / g) - 0.5) * g, 0.0016, s), ink(h, (m1(y / 0.105) - 0.5) * 0.105, 0.0012, s)));
        mulc(h, 1 - 0.04 * sstep(0.6, 0.85, n3(side * 26, y * 2.2, 4)) * clamp(1.6 - (h.fp / s) * 60));
      }
      if (o.hull) {
        if (Math.abs(h.ay) < 0.75) {
          const wl = 0.062 + 0.004 * n3(x * 9, 1, 1);
          if (y < wl) { setc(h, hx('#2A2F3A')); h.gl = 0.6; }
          else mulc(h, 1 - 0.2 * sstep(0.16, 0.06, y));
        } else {
          paint(h, hx('#5C6675') as V3, 0.85);
          if (x < -1.42) { // sàn đáp
            const d = Math.hypot(x + 1.86, z), W: V3 = [226, 232, 240];
            paint(h, hx('#4B5462') as V3, 0.8);
            const m = Math.max(ink(h, d - 0.19, 0.009, s), Math.abs(z) < 0.075 && Math.abs(x + 1.86) < 0.075 ? Math.max(ink(h, Math.abs(z) - 0.055, 0.01, s), Math.abs(z) < 0.055 ? ink(h, x + 1.86, 0.01, s) : 0) : 0,
              ink(h, z, 0.006, s) * (Math.abs(d) > 0.19 && m1(x * 9) < 0.55 ? 1 : 0), Math.abs(z) < 0.27 ? ink(h, x + 2.24, 0.007, s) : 0, x > -2.24 ? ink(h, Math.abs(z) - 0.255, 0.006, s) : 0);
            paint(h, W, 0.9 * m);
          }
        }
      }
    });
  };
  /* thân: hai đoạn cùng bộ mặt cắt nên hông liền mạch; mũi vát nhọn, loe ra trên mặt nước, sống mũi ngả */
  const HM = steel('#4B688E', {hull: true, panel: 0.29});
  for (const fore of [true, false]) {
    S.grp(HM, L);
    if (fore) S.box(q(0.95, 0.1, 0), [1.6 * s, 0.5 * s, 0.4 * s], 0.001); else S.box(q(-1.4, 0.0, 0), [1.0 * s, 0.355 * s, 0.4 * s], 0.001);
    for (const [x, w, a, b] of HULLP) for (const d of [-1, 1]) {
      if (!fore && a > 6) continue;
      const A = (a * Math.PI) / 180, B = (b * Math.PI) / 180;
      pl(x, 0.44, d * w, [Math.sin(A) * Math.cos(B), -Math.sin(B), d * Math.cos(A) * Math.cos(B)], 0.03);
    }
    if (fore) pl(0.5, 0.42, 0, [-0.062, 1, 0]);
    else pl(-2.34, 0.35, 0, [-1, -0.16, 0]);
  }
  S.grp(rm(plainMat('#1E2430', 0.4, 20)));
  for (const d of [-1, 1]) S.ell(q(1.93, 0.37, d * 0.112), [0.045 * s, 0.03 * s, 0.018 * s]);
  /* tầng thượng: hình chóp cụt mặt nghiêng. y0→y1, nửa rộng w, độ nghiêng hông / trước / sau */
  const tier = (m: Mat, x0: number, x1: number, y0: number, y1: number, w: number, sl = 0.14, sf = 0.3, sb = 0.12, ch = 0) => {
    S.grp(m, L);
    S.bx(q(x0, y0 - 0.02, -w), q(x1, y1, w), 0.004 * s);
    for (const d of [-1, 1]) { pl(0, y0, d * w, [0, sl, d]); if (ch) { pl(x1 - ch, y0, d * w, [0.8, sl, d]); } }
    pl(x1, y0, 0, [1, sf, 0]); pl(x0, y0, 0, [-1, sb, 0]);
  };
  const SM = steel('#5F7A9F'), SM2 = steel('#6A86AA');
  /** dải cửa sổ buồng lái */
  const win = (m: Mat, ya: number, yb: number, n: number): Mat => (h) => {
    m(h);
    const y = h.ly / s, side = Math.abs(h.az) > Math.abs(h.ax) ? h.lx / s : h.lz / s, k = clamp(1.7 - (h.fp / s) * 18);
    if (y > ya && y < yb && Math.abs(h.ay) < 0.8) {
      const u = m1(side / n), on = u > 0.13 && u < 0.87;
      paint(h, on ? GLASS : [98, 110, 128], k * 0.95 + 0.05);
      if (on) { h.gl = 0.95; h.gp = 60; }
    }
  };
  tier(win(SM, 0.535, 0.56, 0.07), -0.05, 0.92, 0.42, 0.62, 0.285, 0.12, 0.5, 0.05, 0.12);
  tier(SM2, 0.06, 0.78, 0.62, 0.72, 0.262, 0.14, 0.4, 0.1, 0.1);
  tier(win(SM, 0.745, 0.785, 0.052), 0.1, 0.72, 0.72, 0.815, 0.27, 0.06, 0.1, 0.1, 0.12);
  tier(SM2, 0.14, 0.62, 0.815, 0.87, 0.2, 0.3, 0.5, 0.2);
  /* tháp radar liền khối 8 mặt + mặt mảng radar bát giác */
  tier(SM, 0.2, 0.56, 0.87, 1.22, 0.145, 0.16, 0.2, 0.14, 0.06);
  for (const [n, c0] of [[[1, 0.2, 0], [0.525, 1.03, 0]], [[0, 0.16, -1], [0.36, 1.03, -0.118]], [[0, 0.16, 1], [0.36, 1.03, 0.118]], [[-1, 0.14, 0], [0.225, 1.03, 0]]] as [V3, V3][]) {
    const F = aimFr(nrm3(n)), c = q(...c0);
    S.grp(rm(plainMat('#6E7A8D', 0.5, 30)));
    S.cyl(c, 0.012 * s, 0.078 * s, 0.074 * s, alongF(F), 0.003 * s);
    S.grp(rm(plainMat('#CDD5E0', 0.4, 30)));
    S.cyl(add3(c, F.f, 0.008 * s), 0.012 * s, 0.062 * s, 0.06 * s, alongF(F), 0.003 * s);
  }
  S.grp(rm(plainMat('#D6DDE7', 0.45, 30)));
  S.cyl(q(0.37, 1.2, 0), 0.06 * s, 0.1 * s, 0.085 * s);
  S.ell(q(0.37, 1.31, 0), [0.088 * s, 0.082 * s, 0.088 * s]);
  S.grp(STEEL);
  S.cap(q(0.37, 1.36, 0), q(0.37, 1.72, 0), 0.024 * s);
  S.cap(q(0.37, 1.5, -0.13), q(0.37, 1.5, 0.13), 0.012 * s);
  S.cap(q(0.37, 1.6, -0.08), q(0.37, 1.6, 0.08), 0.011 * s);
  /* cánh gà buồng lái, đèn dẫn hướng */
  tier(SM2, 0.36, 0.6, 0.71, 0.765, 0.335, -0.2, 0.2, 0.2);
  for (const d of [-1, 1]) { S.grp(emitMat(d > 0 ? '#3EE6A0' : '#FF5A52', 1), {cast: false}); S.ell(q(0.6, 0.76, d * 0.33), 0.011 * s); }
  /* pháo mũi */
  S.grp(steel('#607B9E'), L);
  S.cyl(q(1.5, 0.455, 0), 0.03 * s, 0.13 * s, 0.13 * s);
  tier(SM2, 1.37, 1.65, 0.49, 0.615, 0.1, 0.42, 1.1, 0.35, 0.07);
  S.grp(DARK);
  S.cap(q(1.56, 0.56, 0), q(1.98, 0.61, 0), 0.02 * s, 0.013 * s);
  S.cap(q(1.56, 0.56, 0), q(1.72, 0.579, 0), 0.028 * s, 0.024 * s);
  /* ống phóng đứng: lưới nắp */
  S.grp((h) => {
    setc(h, hx('#7C8798'));
    if (h.ay > 0.7) mulc(h, 1 - 0.55 * Math.max(ink(h, (m1(h.lx / s / 0.052) - 0.5) * 0.052, 0.005, s), ink(h, (m1(h.lz / s / 0.052) - 0.5) * 0.052, 0.005, s)));
  }, L);
  S.bx(q(1.0, 0.44, -0.156), q(1.26, 0.488, 0.156), 0.004 * s);
  /* ống khói + cột lưới + ăng-ten lưới quay */
  tier(SM, -0.62, -0.08, 0.42, 0.6, 0.27, 0.12, 0.2, 0.1);
  tier(SM2, -0.36, -0.12, 0.6, 0.86, 0.13, 0.12, 0.25, 0.25);
  S.grp(DARK);
  S.bx(q(-0.32, 0.85, -0.075), q(-0.17, 0.885, 0.075), 0.004 * s);
  S.grp((h) => { setc(h, m1(h.ly / s / 0.022) < 0.5 ? hx('#20262F') : hx('#4A5464')); }, L);
  for (const d of [-1, 1]) S.bx(q(-0.32, 0.66, d * 0.119 - 0.006), q(-0.17, 0.75, d * 0.119 + 0.006), 0.002 * s);
  S.grp(rm(plainMat('#7A8799', 0.6, 28)));
  lattice(S, place(q(-0.5, 0.58, 0), ID, s), 0, 0.68, 0.085, 0.034, 5, 0.0085 * s);
  S.cyl(q(-0.5, 1.26, 0), 0.03 * s, 0.05 * s);
  const a = t * 0.05, RF: Fr = {l: [Math.cos(a), 0, Math.sin(a)], u: [0, 1, 0], f: [-Math.sin(a), 0, Math.cos(a)]}, rc = q(-0.5, 1.38, 0);
  S.cap(q(-0.5, 1.26, 0), rc, 0.026 * s);
  for (let i = 0; i < 5; i++) { const u = (i / 4 - 0.5) * 0.38; S.cap(add3(add3(rc, RF.l, u * s), RF.u, -0.055 * s), add3(add3(rc, RF.l, u * s), RF.u, 0.075 * s), 0.0065 * s); }
  for (let j = 0; j < 4; j++) { const v = -0.055 + 0.043 * j; S.cap(add3(add3(rc, RF.l, -0.19 * s), RF.u, v * s), add3(add3(rc, RF.l, 0.19 * s), RF.u, v * s), 0.0065 * s); }
  /* nhà chứa trực thăng, cửa cuốn, chảo vệ tinh trong vòm, pháo phòng không */
  tier(SM, -1.4, -0.66, 0.36, 0.7, 0.27, 0.1, 0.1, 0.06);
  S.grp((h) => { setc(h, hx('#6B7789')); mulc(h, m1(h.ly / s / 0.03) < 0.16 ? 0.62 : 1); }, L);
  S.bx(q(-1.392, 0.37, -0.17), q(-1.37, 0.62, 0.17), 0.003 * s);
  S.grp(WHITE);
  S.cyl(q(SHIP_DOME[0], 0.69, 0), 0.1 * s, 0.1 * s, 0.112 * s);
  S.ell(q(...SHIP_DOME), [0.125 * s, 0.135 * s, 0.125 * s]);
  S.cyl(q(-1.26, 0.7, 0), 0.05 * s, 0.05 * s); S.cap(q(-1.26, 0.77, 0), q(-1.26, 0.87, 0), 0.042 * s);
  S.grp(DARK);
  S.cap(q(-1.26, 0.79, 0), q(-1.44, 0.8, 0), 0.013 * s);
  /* phao cứu sinh, xuồng, ăng-ten roi */
  S.grp(WHITE);
  for (const d of [-1, 1]) for (let i = 0; i < 4; i++) S.cap(q(-0.6 + i * 0.105, 0.645, d * 0.235), q(-0.545 + i * 0.105, 0.645, d * 0.235), 0.026 * s);
  S.grp(rm(plainMat('#D97B3A', 0.3, 20)));
  for (const d of [-1, 1]) S.ell(q(0.01, 0.655, d * 0.27), [0.085 * s, 0.03 * s, 0.034 * s]);
  S.grp(STEEL);
  for (const [x, z] of [[-0.7, 0.2], [-0.7, -0.2], [0.12, 0.17], [0.12, -0.17]]) S.cap(q(x, 0.68, z), q(x - 0.04, 1.02, z * 1.2), 0.017 * s);
};
/** bọt trắng men theo đường nước, dày ở mũi và đuôi */
export const SHIP_FOAM: [number, number, number][] = [
  ...Array.from({length: 26}, (_, i) => { const x = 2.06 - (i >> 1) * 0.34, w = x > 0.75 ? 0.24 * clamp((2.1 - x) / 1.3) ** 0.75 : 0.25; return [x - 0.03, (i % 2 ? -1 : 1) * (w + 0.04 + 0.02 * rnd(i)), 0.045 + 0.05 * clamp((x - 0.9) / 1.2) + 0.02 * rnd(i * 3)] as [number, number, number]; }),
  ...Array.from({length: 10}, (_, i) => { const k = (i >> 1) / 4; return [1.95 - 0.55 * k, (i % 2 ? -1 : 1) * (0.07 + 0.34 * k), 0.075 - 0.03 * k] as [number, number, number]; }),
  [-2.45, 0, 0.16], [-2.75, 0.06, 0.18], [-3.1, -0.05, 0.2],
];

/* ═════════════ XE HƠI ═════════════ dài 0.9·s theo F.f, rộng 0.38·s */
type CarT = {belt: number; roof: number; f0: number; f1: number; r1: number; r0: number; hood: number; nose: number; tail: number; clr: number; bed?: boolean};
const CART: Record<string, CarT> = {
  sedan: {belt: 0.192, roof: 0.288, f0: 0.2, f1: 0.045, r1: -0.17, r0: -0.33, hood: 0.186, nose: 0.142, tail: 0.176, clr: 0.045},
  hatch: {belt: 0.196, roof: 0.3, f0: 0.21, f1: 0.07, r1: -0.32, r0: -0.41, hood: 0.19, nose: 0.146, tail: 0.196, clr: 0.047},
  suv: {belt: 0.222, roof: 0.345, f0: 0.2, f1: 0.085, r1: -0.38, r0: -0.425, hood: 0.218, nose: 0.186, tail: 0.222, clr: 0.066},
  pickup: {belt: 0.226, roof: 0.345, f0: 0.21, f1: 0.1, r1: -0.075, r0: -0.1, hood: 0.224, nose: 0.196, tail: 0.226, clr: 0.075, bed: true},
};
const KIND = ['sedan', 'suv', 'hatch', 'sedan', 'suv', 'pickup'];
export const carKind = (col: string, k = 0) => KIND[Math.floor(rnd(parseInt(col.slice(1), 16) % 977 + k * 7.3) * 6)];
export const car = (S: Scn, p: V3, s: number, col: string, F: Fr = ID, wrap: (m: Mat) => Mat = rm, kind = carKind(col), lod = 0) => {
  const T = CART[kind], q = place(p, F, s), L = {o: p, F};
  const dir = (v: V3): V3 => add3(add3(mul3(F.l, v[0]), F.u, v[1]), F.f, v[2]);
  const pl = (x: number, y: number, z: number, n: V3, k = 0) => plane(S, q(x, y, z), dir(n), 0.8 * s, k * s);
  const base = plainMat(col, 0.42, 40, {grit: 0.035}), WZ = 0.272, wr = kind === 'suv' || kind === 'pickup' ? 0.078 : 0.069, hw = 0.186;
  const body: Mat = wrap((h) => {
    base(h);
    const x = Math.abs(h.lx) / s, y = h.ly / s, z = h.lz / s, k = clamp(1.6 - (h.fp / s) * 70);
    if (y < T.clr + 0.028) { setc(h, hx('#20262F')); h.gl = 0.1; h.gk = 0.12; return; }
    // bụi đường bám thân dưới, nắp ca-pô phủ bụi mỏng
    { const d = clamp((T.belt - y) / T.belt) * 0.34 + (h.ay > 0.6 ? 0.1 : 0), v = d * (0.5 + n3(h.lx * 9 / s, y * 16, z * 9)); h.r += (128 - h.r) * v; h.g += (118 - h.g) * v; h.b += (106 - h.b) * v; h.gl *= 1 - v; }
    if (k <= 0) return;
    if (Math.abs(h.ax) > 0.6) { // khe cửa, tay nắm, gân thân
      const zB = (T.f1 + Math.max(T.r1, -0.22)) / 2 - 0.02;
      let g = 0;
      for (const zz of [T.f0 - 0.035, zB, Math.max(T.r0 + 0.12, -0.2)]) g = Math.max(g, ink(h, z - zz, 0.0022, s));
      mulc(h, 1 - 0.6 * g * k);
      mulc(h, 1 - 0.14 * k * ink(h, y - (T.belt - 0.045), 0.004, s));
      for (const zz of [zB + 0.035, Math.max(T.r0 + 0.155, -0.165)]) if (Math.abs(z - zz) < 0.017 && Math.abs(y - T.belt + 0.025) < 0.0055) paint(h, [38, 44, 54], k);
    } else if (h.az > 0.5 || h.az < -0.5) { // lưới tản nhiệt / biển số để trống
      if (h.az > 0.5 && x < 0.092 && y > T.clr + 0.036 && y < T.nose - 0.018) paint(h, m1(y / 0.012) < 0.4 ? [70, 78, 90] : [20, 24, 30], k);
      if (h.az < -0.5 && x < 0.05 && Math.abs(y - T.belt + 0.075) < 0.014) paint(h, [205, 210, 216], k);
    } else if (h.ay > 0.6 && z > T.f0) mulc(h, 1 - 0.5 * k * Math.max(ink(h, x - 0.142, 0.002, s), 0));
  });
  /* thân dưới: nắp ca-pô dốc, đuôi vát, góc xe bo, hông thót */
  S.grp(body, L);
  S.box(q(0, (T.clr + T.belt) / 2, 0), [hw * s, ((T.belt - T.clr) / 2) * s, 0.45 * s], 0.012 * s, F);
  pl(0, T.hood, T.f0 - 0.02, [0, 1, (T.hood - T.nose) / (0.45 - T.f0)], 0.008);
  pl(0, T.nose - 0.02, 0.45, [0, 0.35, 1], 0.012);
  if (!lod) {
    pl(0, T.belt - 0.04, -0.45, [0, 0.22, -1], 0.012);
    for (const d of [-1, 1]) {
      pl(d * hw, 0, 0.375, [d, 0, 0.62], 0.02); pl(d * hw, 0, -0.39, [d, 0, -0.5], 0.02);
      pl(d * hw, 0.115, 0, [d, 0.16, 0], 0.01);
    }
    for (const z of [-WZ, WZ]) S.cyl(q(-0.22, wr, z), 0.44 * s, (wr + 0.013) * s, (wr + 0.013) * s, alongL(F), 0.003, {cut: true});
  }
  if (T.bed) S.box(q(0, 0.23, -0.275), [0.15 * s, 0.085 * s, 0.155 * s], 0.004, F, {cut: true});
  /* khoang kính: bốn mặt nghiêng, cột và nóc cùng màu thân, kính tối */
  const H = T.roof - T.belt, sx = 0.032 / 0.1;
  S.grp(wrap((h) => {
    base(h);
    const x = Math.abs(h.lx) / s, y = h.ly / s, z = h.lz / s, v = (y - T.belt) / H, k = clamp(1.7 - (h.fp / s) * 34);
    if (h.ay > 0.82) { if (T.bed !== true && kind !== 'sedan' && z < 0.02 && z > T.r1 + 0.06 && x < 0.09) { paint(h, GLASS, k); h.gl = 0.9; h.gp = 70; } return; }
    if (v < 0.07 || v > 0.86) return;
    const zf = lerp(T.f0, T.f1, v), zr = lerp(T.r0, T.r1, v), wx = 0.168 - sx * (y - T.belt), zB = (T.f1 + Math.max(T.r1, -0.22)) / 2 - 0.02;
    const side = Math.abs(h.ax) > Math.abs(h.az) + Math.abs(h.ay) * 0.3;
    const g = side ? z < zf - 0.026 && z > zr + 0.024 && Math.abs(z - zB) > 0.0075 && (T.r1 > -0.3 || Math.abs(z + 0.27) > 0.01) : x < wx - 0.015;
    if (g) {
      const up = clamp(0.5 + 0.5 * v), refl = 0.18 + 0.5 * up * (side ? 0.35 : 0.7);
      paint(h, [lerp(GLASS[0], 118, refl * 0.55), lerp(GLASS[1], 142, refl * 0.55), lerp(GLASS[2], 172, refl * 0.55)], 0.3 + 0.7 * k);
      h.gl = 1; h.gp = 90;
    }
  }), L);
  S.box(q(0, T.belt + H / 2 - 0.01, (T.f0 + T.r0) / 2), [0.168 * s, (H / 2 + 0.01) * s, ((T.f0 - T.r0) / 2) * s], 0.004 * s, F);
  pl(0, T.belt, T.f0, [0, (T.f0 - T.f1) / H, 1], 0.012); pl(0, T.belt, T.r0, [0, (T.r1 - T.r0) / H, -1], 0.012);
  for (const d of [-1, 1]) pl(d * 0.168, T.belt, 0, [d, sx, 0], 0.012);
  /* bốn lốp, vành nan vẽ thẳng lên mặt lốp (một nhóm) */
  S.grp((h) => {
    const z = h.lz / s, v = h.ly / s - wr, u = z > 0 ? z - WZ : z + WZ, r = Math.hypot(u, v) / wr;
    setc(h, hx('#171B22')); h.gl = 0.04; h.gp = 10; h.gk = 0.14;
    if (Math.abs(h.ax) < 0.6 || r > 0.68) return;
    const sp = Math.abs(m1((Math.atan2(v, u) / 6.2832) * 5) - 0.5), k = clamp(1.6 - (h.fp / s) * 70);
    setc(h, hx('#8F98A5')); h.gl = 0.5; h.gp = 30;
    if (r > 0.2 && r < 0.6 && sp > 0.2) paint(h, [30, 35, 43], k);
  }, L);
  for (const d of [-1, 1]) for (const z of [-WZ, WZ]) S.cyl(q(d * 0.16 - 0.029, wr, z), 0.058 * s, wr * s, wr * s, alongL(F), 0.012 * s);
  if (!lod) S.box(q(0, T.clr + 0.02, 0), [0.15 * s, 0.018 * s, 0.4 * s], 0.004 * s, F);
  /* đèn pha, đèn hậu */
  const yl = T.nose - 0.012, yt = T.tail - 0.028, eH = emitMat('#FFF1D6', 0.8), eT = emitMat('#D8322C', 0.75);
  S.grp((h) => (h.lz > 0 ? eH(h) : eT(h)), {cast: false, ...L});
  for (const d of [-1, 1]) {
    S.ell(q(d * 0.133, yl, 0.424), [0.036 * s, 0.0125 * s, 0.024 * s], F);
    S.ell(q(d * 0.142, yt, -0.434), [0.032 * s, (kind === 'suv' || kind === 'hatch' ? 0.03 : 0.0135) * s, 0.014 * s], F);
  }
  if (!lod) {
    S.grp(body, L);
    for (const d of [-1, 1]) S.ell(q(d * 0.196, T.belt + 0.014, T.f0 - 0.06), [0.021 * s, 0.014 * s, 0.013 * s], F);
  }
};

/* ═════════════ KHU BÁN LẺ ═════════════ bám bố cục ảnh thực tế, biển trung lập */
/** nhà kho bán lẻ: mặt tiền z = 0 nhìn về −z, x ∈ [−w, w], sâu dep, cao H */
export const STORE = {w: 4.6, dep: 4.4, H: 1.0, px: -1.35, pw: 0.95, ph: 1.32};
export const store = (S: Scn, w: World, p: V3, s = 1) => {
  const q = place(p, ID, s), D = STORE, L = {o: p, F: ID};
  const wall: Mat = (h) => {
    const y = h.ly / s, u = (Math.abs(h.ax) > 0.6 ? h.lz : h.lx) / s, k = clamp(1.6 - (h.fp / s) * 30);
    setc(h, hx('#C2C6CB'));
    if (h.ay > 0.6) { setc(h, hx('#D9DCE0')); return; }
    mulc(h, 1 - 0.2 * k * (0.5 + 0.5 * Math.sin((u / 0.045) * 6.283)) - 0.08 * n3(u * 2, y * 3, 1));
    if (y > 0.72 && y < 0.86) { setc(h, hx('#2B6C86')); mulc(h, 1 - 0.14 * k * (0.5 + 0.5 * Math.sin((u / 0.045) * 6.283))); }
    if (y < 0.12) { setc(h, hx('#7B828C')); }
    if (m1(u / 1.15) < 0.012) mulc(h, 0.72);
  };
  S.grp(hazed(wall, w), L);
  S.bx(q(-D.w, 0, 0), q(D.w, D.H, D.dep), 0.004 * s);
  S.box(q(0, D.H, D.dep / 2), [(D.w - 0.05) * s, 0.055 * s, (D.dep / 2 - 0.05) * s], 0.002, ID, {cut: true});
  /* mặt mái trắng, mối nối, vệt nước */
  S.quad(q(-D.w + 0.05, D.H - 0.053, 0.05), [(2 * D.w - 0.1) * s, 0, 0], [0, 0, (D.dep - 0.1) * s], [0, 1, 0], hazed((h) => {
    const X = (h.x - p[0]) / s, Z = (h.z - p[2]) / s;
    setc(h, hx('#D8DBDE'));
    mulc(h, 0.9 + 0.14 * fbm(X * 1.3, 2, Z * 1.3) - 0.1 * sstep(0.55, 0.8, n3(X * 0.8, 7, Z * 2.6)));
    mulc(h, 1 - 0.1 * Math.max(ink(h, (m1(X / 0.62) - 0.5) * 0.62, 0.006, s), ink(h, (m1(Z / 1.24) - 0.5) * 1.24, 0.006, s)));
  }, w));
  /* máy lạnh mái, giếng trời, ống gió */
  S.grp(hazed(rm(plainMat('#AEB7C2', 0.3, 20)), w));
  const AC: [number, number][] = [[-3.4, 1.3], [-2.0, 2.4], [0.4, 1.4], [1.9, 2.5], [3.3, 1.2], [-0.8, 3.6], [2.9, 3.9], [-3.1, 3.9]];
  for (const [x, z] of AC) { S.bx(q(x - 0.17, D.H - 0.05, z - 0.11), q(x + 0.17, D.H + 0.1, z + 0.11), 0.008 * s); S.bx(q(x + 0.17, D.H - 0.05, z - 0.05), q(x + 0.42, D.H + 0.01, z + 0.05), 0.006 * s); }
  S.grp(DARK);
  for (const [x, z] of AC) S.cyl(q(x, D.H + 0.1, z), 0.012 * s, 0.075 * s);
  S.grp(hazed((h) => { setc(h, hx('#8FB3CC')); h.gl = 0.9; h.gp = 60; }, w));
  for (let i = 0; i < 10; i++) S.bx(q(-3.9 + (i % 5) * 1.9, D.H - 0.05, i < 5 ? 1.95 : 3.1), q(-3.62 + (i % 5) * 1.9, D.H - 0.015, i < 5 ? 2.13 : 3.28), 0.006 * s);
  /* cổng vào nhô ra, gân đứng, lối vào sâu tối, biển hiệu trung lập */
  const x0 = D.px - D.pw, x1 = D.px + D.pw;
  S.grp(hazed((h) => {
    const u = (Math.abs(h.ax) > 0.6 ? h.lz : h.lx) / s, y = h.ly / s, k = clamp(1.6 - (h.fp / s) * 26);
    setc(h, hx('#D8C4A2'));
    if (h.ay < 0.6) { mulc(h, 1 - 0.17 * k * (0.5 + 0.5 * Math.sin((u / 0.06) * 6.283))); if (y > D.ph - 0.05) setc(h, hx('#EEF0F2')); if (y < 0.14) setc(h, hx('#8C8374')); }
  }, w), L);
  S.bx(q(x0, 0, -0.62), q(x1, D.ph, 0.3), 0.006 * s);
  S.bx(q(D.px - 0.6, -0.1, -0.9), q(D.px + 0.6, 0.62, -0.12), 0.004 * s, {cut: true});
  S.bx(q(x0 - 0.5, -0.1, -0.5), q(x0 + 0.62, 0.62, -0.12), 0.004 * s, {cut: true});
  S.grp(emitMat('#FFE2B0', 0.75), {cast: false});
  for (let i = 0; i < 4; i++) S.bx(q(D.px - 0.52 + i * 0.27, 0.03, -0.128), q(D.px - 0.29 + i * 0.27, 0.5, -0.118), 0.002 * s);
  S.grp((h) => { setc(h, hx('#1C4F66')); h.gl = 0.4; });
  S.bx(q(D.px - 0.72, 0.8, -0.645), q(D.px + 0.72, 1.12, -0.615), 0.006 * s);
  /* cọc chắn đỏ, hàng xe đẩy */
  S.grp(rm(plainMat('#C8402F', 0.4, 24)));
  for (let i = 0; i < 9; i++) S.cap(q(x0 + 0.06 + i * 0.226, 0, -0.78), q(x0 + 0.06 + i * 0.226, 0.105, -0.78), 0.017 * s);
  S.grp(hazed(rm(plainMat('#98A3B2', 0.8, 34)), w));
  for (let r = 0; r < 2; r++) for (let i = 0; i < 11; i++) {
    const x = x1 + 0.3 + i * 0.075, z = -0.2 - r * 0.22;
    S.cap(q(x, 0.045, z - 0.05), q(x, 0.13, z - 0.055), 0.0055 * s); S.cap(q(x, 0.045, z + 0.05), q(x, 0.13, z + 0.055), 0.0055 * s); S.cap(q(x, 0.13, z - 0.055), q(x, 0.13, z + 0.055), 0.0065 * s); S.cap(q(x, 0.05, z - 0.05), q(x, 0.05, z + 0.05), 0.0055 * s);
  }
  /* khu bốc dỡ: cửa cuốn, gờ đệm, xe thùng lùi vào */
  S.grp((h) => { setc(h, hx('#E3E6EA')); mulc(h, m1(h.ly / s / 0.05) < 0.14 ? 0.72 : 1); }, L);
  for (let i = 0; i < 3; i++) S.bx(q(2.62 + i * 0.62, 0.14, -0.012), q(3.02 + i * 0.62, 0.56, 0.01), 0.002 * s);
  S.grp(DARK);
  for (let i = 0; i < 3; i++) { S.bx(q(2.58 + i * 0.62, 0.1, -0.03), q(2.62 + i * 0.62, 0.6, 0), 0.004 * s); S.bx(q(3.02 + i * 0.62, 0.1, -0.03), q(3.06 + i * 0.62, 0.6, 0), 0.004 * s); S.bx(q(2.58 + i * 0.62, 0.56, -0.05), q(3.06 + i * 0.62, 0.61, 0), 0.004 * s); }
  const tx = 2.82;
  S.grp(hazed(rm(plainMat('#E6EAEF', 0.4, 26)), w));
  S.bx(q(tx - 0.15, 0.13, -1.36), q(tx + 0.15, 0.47, -0.05), 0.008 * s);
  S.grp(hazed(rm(plainMat('#2E6F9A', 0.7, 34)), w), L);
  S.bx(q(tx - 0.14, 0.07, -1.74), q(tx + 0.14, 0.4, -1.42), 0.012 * s);
  plane(S, q(tx, 0.24, -1.74), [0, 0.42, -1], s, 0.01 * s);
  S.grp((h) => { setc(h, GLASS); h.gl = 1; h.gp = 80; });
  S.box(q(tx, 0.305, -1.71), [0.115 * s, 0.05 * s, 0.006 * s], 0.003, aimFr(nrm3([0, 0.42, -1])));
  S.grp(plainMat('#171B22', 0.1));
  for (const z of [-1.6, -1.33, -0.42, -0.25]) for (const d of [-1, 1]) S.cyl(q(tx + d * 0.125 - 0.025, 0.062, z), 0.05 * s, 0.062 * s, 0.062 * s, alongL(ID), 0.008 * s);
};
/** chữ biển hiệu dán lên cổng: 4 góc trong thế giới */
export const storeSign = (p: V3, s = 1) => { const q = place(p, ID, s); return {o: q(STORE.px - 0.72, 1.12, -0.648), u: q(STORE.px + 0.72, 1.12, -0.648), v: q(STORE.px - 0.72, 0.8, -0.648)}; };

const LOTC = ['#E9ECEF', '#C9CED6', '#1E232B', '#8D96A3', '#A8322C', '#E9ECEF', '#2F4B73', '#5B626D', '#D9D3C6', '#C9CED6', '#3D5A4C', '#1E232B'];
/** gốc khu bán lẻ trong lưới phố: giữa ô phố x 0..19, z −7..7 */
export const RO: V3 = [9.5, 0, 1.45];
export const LOT = {z0: -2.2, row: 1.62, rows: 3, pitch: 0.37, x0: -6.6, x1: 6.4, len: 0.74};
/** vị trí ô đỗ: dãy r (hai hàng xe đâu đầu), ô i */
export const lotCars = (S: Scn, skip: (x: number, z: number) => boolean = () => false, lod = (_x: number, _z: number) => 0) => {
  for (let r = 0; r < LOT.rows; r++) for (const sd of [0, 1]) for (let x = LOT.x0 + LOT.pitch / 2; x < LOT.x1; x += LOT.pitch) {
    const z = LOT.z0 - r * LOT.row - sd * 0.6, k = Math.round(x / LOT.pitch) * 3.7 + r * 91 + sd * 17;
    if (rnd(k) > 0.66 || skip(x, z) || islandAt(x)) continue;
    const c = LOTC[Math.floor(rnd(k + 1) * 12)], j = (rnd(k + 2) - 0.5) * 0.03;
    car(S, [RO[0] + x + j, 0, RO[2] + z + (rnd(k + 5) - 0.5) * 0.04], 0.58, c, yawFr((sd ? 0 : 180) + (rnd(k + 3) > 0.8 ? 180 : 0) + (rnd(k + 4) - 0.5) * 4), rm, KIND[Math.floor(rnd(k + 6) * 6)], lod(x, z));
  }
};
export const ISL = [-6.6, -2.2, 2.2, 6.6];
const islandAt = (x: number) => ISL.some((a) => Math.abs(x - a) < 0.3);
/** nền bãi xe: nhựa, vạch ô, mũi tên, vạch đi bộ, đảo cây có bó vỉa; trả false khi ngoài bãi */
export const lotGround = (h: Hit): boolean => {
  const x = h.x - RO[0], z = h.z - RO[2], zEnd = LOT.z0 - LOT.rows * LOT.row + 0.2;
  if (z > 0) { setc(h, hx('#8F9296')); return x > -8 && x < 8 && z < 4.7; }
  if (x < -7.6 || x > 7.6 || z < zEnd - 0.35) return false;
  setc(h, hx('#565C66'));
  const f = clamp(1.4 - (h.fp / Math.max(0.05, Math.abs(h.dy))) * 40);
  mulc(h, 0.88 + 0.2 * fbm(x * 0.9, 2, z * 0.9) + 0.16 * (n3(x * 38, 1, z * 38) - 0.5) * f);
  h.gl = 0.1; h.gp = 12;
  const W: V3 = [226, 229, 232], lk = (d: number, w: number, c = W, a = 0.88) => { const e = (h.fp / Math.max(0.12, Math.abs(h.dy))) * 0.8 + 0.001; paint(h, c, clamp((w - Math.abs(d)) / e + 0.5) * clamp((w * 4) / e) * a); };
  if (z > -0.42) { setc(h, hx('#A9ABAC')); mulc(h, 0.9 + 0.14 * n3(x * 3, 2, z * 3)); lk((m1(x / 0.5) - 0.5) * 0.5, 0.004, [120, 124, 130]); return true; }
  if (Math.abs(z + 0.42) < 0.02) { paint(h, [206, 208, 210]); return true; }
  // vạch đi bộ trước cổng
  if (Math.abs(x - STORE.px) < 0.62 && z > -1.45 && z < -0.5) { if (m1(x / 0.16) < 0.5) paint(h, W, 0.88); return true; }
  if (z > -1.5 && x < 7.2 && x > -7.2) { if (m1(x * 0.9) < 0.5) lk(z + 0.97, 0.012, [226, 184, 92]); return true; }
  for (let r = 0; r < LOT.rows; r++) {
    const c = LOT.z0 - r * LOT.row - 0.3, d = z - c;
    if (Math.abs(d) > 0.62) continue;
    if (islandAt(x)) { // đảo cây
      const e = Math.max(Math.abs(d) - 0.36, 0), xd = Math.min(...ISL.map((a) => Math.abs(x - a))), R = Math.hypot(e, xd);
      if (R < 0.24) { if (R > 0.205) paint(h, [198, 200, 202]); else { setc(h, hx('#5B7A46')); mulc(h, 0.7 + 0.6 * n3(x * 24, 3, z * 24)); if (n3(x * 7, 1, z * 7) > 0.62) paint(h, [126, 100, 74], 0.6); } }
      return true;
    }
    if (x > LOT.x0 && x < LOT.x1) { lk((m1(x / LOT.pitch) < 0.5 ? m1(x / LOT.pitch) : m1(x / LOT.pitch) - 1) * LOT.pitch, 0.0105); lk(d, 0.0105); }
    return true;
  }
  // mũi tên chỉ hướng trên lối chạy
  const rr = (LOT.z0 - 1.12 - z) / LOT.row, zi = (rr - Math.round(rr)) * LOT.row, xi = (m1(x / 2.2) - 0.5) * 2.2;
  if (Math.abs(zi) < 0.1) { if (xi > -0.2 && xi < 0.05 && Math.abs(zi) < 0.02) paint(h, W, 0.8); if (xi >= 0.05 && xi < 0.2 && Math.abs(zi) < (0.2 - xi) * 0.45) paint(h, W, 0.8); }
  return true;
};
/** cột đèn bãi xe cao, hai chóa */
export const lotLamps = (S: Scn, w: World) => {
  for (const X of [-4.4, 0, 4.4]) for (const r of [0, 1, 2]) {
    const x = RO[0] + X, z = RO[2] + LOT.z0 - r * LOT.row - 0.3;
    S.grp(hazed(rm(plainMat('#9AA3AF', 0.6, 28)), w));
    S.cyl([x, 0, z], 0.09, 0.05); S.cap([x, 0, z], [x, 1.35, z], 0.017, 0.012); S.cap([x - 0.2, 1.36, z], [x + 0.2, 1.36, z], 0.011);
    S.grp(emitMat('#F4F6F8', 0.5), {cast: false});
    for (const d of [-1, 1]) S.bx([x + d * 0.22 - 0.06, 1.345, z - 0.035], [x + d * 0.22 + 0.06, 1.368, z + 0.035], 0.006);
  }
};
/** cả khu: cửa hàng, bãi xe, đèn, cây non trong đảo */
export const retail = (S: Scn, w: World, skip?: (x: number, z: number) => boolean) => {
  store(S, w, RO);
  lotCars(S, skip, () => 0);
  lotLamps(S, w);
  for (const a of ISL) for (let r = 0; r < LOT.rows; r++) for (const d of [-0.28, 0.22]) if (rnd(a + r * 3 + d) > 0.2) tree(S, w, [RO[0] + a + (rnd(a * 7 + r) - 0.5) * 0.1, 0, RO[2] + LOT.z0 - r * LOT.row - 0.3 + d], 0.07 + 0.025 * rnd(a + r * 5 + d * 9), Math.abs(Math.round(a * 3 + r * 7 + d * 10)) + 2, true);
};
