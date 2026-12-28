/** VỆ TINH ĐỊA TĨNH chi tiết theo ảnh chụp thật: chăn cách nhiệt nhăn, khung giằng, cụm chảo, bộ đẩy, cánh pin khung nhôm, ruột có bo mạch */
import {rimMat} from '../core/CoreKit';
import {emitMat, fadeF, mixc, mulc, n3, plainMat, setc, sstep, thin, type Hit, type Mat, type Scn} from '../core/CoreRay';
import {add3, clamp, ez, hx, mix3, mul3, nrm3, rnd, sub3, type Fr, type V3} from '../core/CoreEng';
import {AM, COPPER, CY, footRing, GN, RD, RIMS, aimFr, alongF, m1, packets, place, reflector, rm} from './Ep01Assets';

/* ───────────── chất liệu ───────────── */
/** nếp gấp của lá kim loại: nhiễu gãy (|n−½|) nên có gờ sắc, rồi giả phản chiếu môi trường theo hướng tia dội */
const ridge = (x: number, y: number, z: number) => Math.abs(n3(x + y * 0.4, y - z * 0.35, z + x * 0.3) - 0.5) * 2;
const DKF = hx('#1A1410'), DKS = hx('#1B2230');
export const foilMat = (lo: string, hi: string, s: number, o: {q?: number; seed?: number; silver?: boolean} = {}): Mat => {
  const L = hx(lo), H = hx(hi), Q = o.q ?? 0.23, sd = o.seed ?? 0, dk = o.silver ? DKS : DKF;
  return rimMat((h: Hit) => {
    const x = h.lx / s, y = h.ly / s, z = h.lz / s, fp = h.fp / s;
    // ô chần: phồng giữa, thắt ở đường may
    const ax = Math.abs(h.ax), ay = Math.abs(h.ay), az = Math.abs(h.az);
    const p = ax > ay && ax > az ? [y, z] : ay > az ? [x, z] : [x, y];
    const e = Math.min(...p.map((v) => { const u = m1(v / Q + 0.5); return Math.min(u, 1 - u) * Q; }));
    const k = clamp((0.05 / Math.max(1e-6, fp) - 1.4) / 3);
    const F1 = 7, F2 = 19, d = 0.012;
    const g = (X: number, Y: number, Z: number) => ridge(X * F1 + sd, Y * F1, Z * F1) * 0.075 + ridge(X * F2, Y * F2 + sd, Z * F2) * 0.026 * k;
    const g0 = g(x, y, z);
    const amt = 0.62;
    let nx = h.nx - ((g(x + d, y, z) - g0) / d) * amt, ny = h.ny - ((g(x, y + d, z) - g0) / d) * amt, nz = h.nz - ((g(x, y, z + d) - g0) / d) * amt;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const dn = h.dx * nx + h.dy * ny + h.dz * nz;
    const ry = h.dy - 2 * dn * ny, rx = h.dx - 2 * dn * nx, rz = h.dz - 2 * dn * nz;
    // trời đen, mặt trời gắt bên trái trên, Trái Đất xanh hắt từ dưới
    const sun = sstep(0.25, 0.95, rx * -0.45 + ry * 0.62 - rz * 0.62), ea = sstep(0.1, 0.9, -ry * 0.8 + rx * 0.4);
    setc(h, L);
    mixc(h, dk, 0.72 * (1 - sun) * (0.45 + 0.55 * sstep(0.1, 0.55, n3(rx * 3 + sd, ry * 3, rz * 3))));
    mixc(h, H, 0.95 * sun);
    mixc(h, [92, 150, 205], 0.3 * ea);
    const seam = 1 - sstep(0.004, 0.011, e);
    if (e < 0.03) thin(h, Math.max(0, e - 0.008) * s);
    mulc(h, 1 - 0.55 * seam);
    h.nx = nx; h.ny = ny; h.nz = nz;
    h.gl = 0.95; h.gp = 30;
    h.em = 0.1 + 0.16 * sun;
  }, RIMS);
};
const HARN = rm(plainMat('#B5622B', 0.35, 20));
const ALU = rm(plainMat('#C6D0DE', 0.95, 46));
const BLACKB = rm(plainMat('#1A2130', 0.45, 24));
const WHT = rm(plainMat('#E6EBF2', 0.5, 30));
const BELL = rm(plainMat('#5B5F6C', 0.95, 40));
/** tấm pin: mỗi ô một sắc xanh hơi khác, khe bạc, thanh góp mảnh */
const cellMat = (s: number, w: number, d: number): Mat => (h) => {
  const nU = 7, nV = 8;
  const uu = (h.lx / s / (2 * w) + 0.5) * nU, vv = (h.lz / s / (2 * d) + 0.5) * nV;
  const iu = Math.floor(uu), iv = Math.floor(vv), u = uu - iu, v = vv - iv;
  const cu = (2 * w) / nU, cv = (2 * d) / nV;
  const e = Math.min(Math.min(u, 1 - u) * cu, Math.min(v, 1 - v) * cv) * s;
  const r = rnd(iu * 3.7 + iv * 11.3);
  setc(h, hx('#14265A'));
  mixc(h, hx('#3B5FB5'), 0.2 + 0.5 * r * (0.5 + 0.5 * v));
  mixc(h, hx('#5B3E86'), 0.25 * rnd(iu * 7.1 + iv * 2.9));
  h.gl = 1; h.gp = 46; h.em = 0.1;
  const bar = Math.min(Math.abs(u - 0.33), Math.abs(u - 0.67)) * cu * s;
  const kb = fadeF(h, 0.05 * s);
  if (bar < 0.0016 * s) mixc(h, [150, 168, 200], 0.6 * kb);
  thin(h, e);
  // góc vát của ô pin
  const cn = Math.min(u, 1 - u) * cu + Math.min(v, 1 - v) * cv;
  if (e < 0.0036 * s || cn < 0.016) setc(h, hx('#A9B9D2'));
};
/** bo mạch: đường đồng bẻ góc, chân hàn, lỗ xuyên */
const pcbMat = (s: number, col: string, a: 'x' | 'y' = 'y'): Mat => {
  const B = hx(col);
  return (h) => {
    const x = h.lx / s, z = (a === 'y' ? h.lz : h.ly) / s;
    setc(h, B);
    h.gl = 0.55; h.gp = 30; h.em = 0.14;
    const row = Math.floor(z / 0.016), sh = rnd(row * 3.1), t = m1(z / 0.016), kk = Math.floor((x + sh) / 0.09);
    const on = rnd(kk * 5.3 + row * 1.7) > 0.36;
    const d = Math.abs(t - 0.5) * 0.016;
    if (on && d < 0.0032) { mixc(h, hx('#7FD3C4'), 0.62); h.em = 0.3; }
    const px = m1(x / 0.03) - 0.5, pz = m1(z / 0.032) - 0.5;
    const pr = Math.hypot(px * 0.03, pz * 0.032);
    if (pr < 0.0052 && rnd(Math.floor(x / 0.03) * 2.3 + Math.floor(z / 0.032) * 9.1) > 0.55) { setc(h, hx('#E0B65A')); h.gl = 1; }
    thin(h, Math.min(Math.abs(d - 0.0032), Math.abs(pr - 0.0052)) * s);
  };
};
const deckMat = (s: number): Mat => (h) => {
  // vách tổ ong nhôm có lỗ bắt vít
  setc(h, hx('#33425F'));
  h.gl = 0.5; h.gp = 24;
  const u = m1((h.lx / s) / 0.07) - 0.5, v = m1((h.lz / s) / 0.07) - 0.5, r = Math.hypot(u, v) * 0.07;
  if (r < 0.007) setc(h, hx('#0E1524'));
  else if (r < 0.011) setc(h, hx('#7D8FB0'));
  thin(h, Math.abs(r - 0.009) * s);
};

export type Sat = {p: V3; F: Fr; s?: number; open?: number; t: number; flow?: number; lite?: boolean; amber?: boolean; aim?: V3};
/** tâm chảo phát (tx) và chảo thu (rx): MỌI nón sóng, tia phải xuất phát từ đây, không từ thân hay cánh pin */
export const satDish = (o: Sat, k: 'tx' | 'rx'): V3 => place(o.p, o.F, o.s ?? 1)(k === 'tx' ? 1.08 : -1.08, 0, 1.08);
/** tia mảnh có đầu mũi tên chạy theo chiều truyền a → b */
export const flowArrows = (S: Scn, a: V3, b: V3, o: {k?: number; m: Mat; col: string; n: number; ph: number; r: number; size: number}) => {
  const k = clamp(o.k ?? 1), d = sub3(b, a), L = Math.hypot(...d), D = nrm3(d), F = alongF(aimFr(D));
  if (k < 0.02) return;
  S.grp(emitMat(o.col, 0.7), {cast: false, ao: 0});
  S.cap(a, add3(a, d, k), o.r);
  S.grp(o.m, {cast: false, ao: 0});
  for (let i = 0; i < o.n; i++) {
    const u = m1(o.ph + i / o.n);
    if (u > k || u < 0.05 || u > 0.97) continue;
    S.cyl(add3(a, D, u * L), o.size * 2.4, o.size, 0.0005, F);
  }
};
/** đủ hai chiều: uplink hổ phách từ mặt đất lên chảo thu, downlink xanh từ chảo phát toả xuống vùng phủ */
export const linkPair = (S: Scn, o: Sat, C: V3, R: number, gnd: V3, t: number, k: number, z = 1, kd = 0.62) => {
  const sub = sub3(o.p, C), ring = footRing(C, sub, R, kd, 6), tx = satDish(o, 'tx');
  flowArrows(S, gnd, satDish(o, 'rx'), {k: clamp(k * 1.6), m: AM, col: '#C9811C', n: 6, ph: t * 0.007, r: 0.006 * z, size: 0.032 * z});
  for (const p of [add3(C, nrm3(sub), R), ...ring]) flowArrows(S, tx, p, {k: clamp(k * 1.6 - 0.6), m: CY, col: '#1C7FB8', n: 4, ph: t * 0.009, r: 0.0045 * z, size: 0.028 * z});
  S.grp(AM, {cast: false, ao: 0});
  S.ell(gnd, 0.035 * z);
};
/** đường tín hiệu trong thân: chảo thu → bộ thu → khay phát đáp → đèn khuếch đại → loa phát */
export const satPath = (o: Sat): V3[] => {
  const q = place(o.p, o.F, o.s ?? 1);
  return [q(-0.2, 0.3, 0.98), q(-0.2, 0.3, 0.42), q(-0.3, 0.3, 0.42), q(-0.3, 0.3, -0.36), q(0.28, 0.3, -0.36), q(0.28, 0.3, 0.42), q(0.12, 0.3, 0.42), q(0.12, 0.3, 1.02)];
};
/** điểm neo chú thích trong hệ vệ tinh */
export const satSpot = (o: Sat, k: 'rx' | 'enc' | 'tx' | 'in' | 'out'): V3 => {
  const q = place(o.p, o.F, o.s ?? 1);
  return k === 'rx' ? q(-0.31, 0.27, 0.14) : k === 'enc' ? q(0, 0.27, -0.42) : k === 'tx' ? q(0.24, 0.27, 0.12) : k === 'in' ? q(-0.2, 0.3, 0.86) : q(0.12, 0.3, 0.92);
};
/** trục: f = về Trái Đất, l = dọc cánh pin, u = mặt mở ra cho thấy ruột */
export const geoSat = (S: Scn, o: Sat) => {
  const s = o.s ?? 1, F = o.F, k = o.open ?? 0, e = ez(k);
  const q = place(o.p, F, s);
  const bx = (x: number, y: number, z: number, a: number, b: number, c: number, r = 0.012) => S.box(q(x, y, z), [a * s, b * s, c * s], r * s, F);
  const cp = (a: V3, b: V3, r: number, r1 = r) => S.cap(q(...a), q(...b), r * s, r1 * s);
  const at0 = {o: o.p, F};
  const gold = foilMat('#A66A1E', '#FFD98A', s), silver = foilMat('#8C95A6', '#FFFFFF', s, {silver: true, seed: 5, q: 0.21});
  if (o.lite) {
    S.grp(gold, at0);
    bx(0, 0, 0, 0.42, 0.42, 0.55, 0.03);
    S.grp((h) => { setc(h, hx('#2E54A8')); h.gl = 0.9; h.em = 0.24; const u = m1((h.lx / s) / 0.76), v = m1((h.lz / s) / 0.45); if (Math.min(u, 1 - u) < 0.05 || Math.min(v, 1 - v) < 0.06) setc(h, hx('#C9D6EA')); h.dt = 1; }, {...at0, cast: false});
    for (const d of [-1, 1]) bx(d * 1.75, 0, 0, 1.15, 0.03, 0.45);
    S.grp(WHT);
    S.ell(q(0, 0, 0.62), [0.34 * s, 0.34 * s, 0.1 * s], F);
    for (const d of [-1, 1]) S.ell(q(d * 0.72, 0, 0.62), [0.3 * s, 0.3 * s, 0.08 * s], F);
    return;
  }
  const hi = s >= 0.6 || k > 0.02;

  /* ── khung giằng ── */
  S.grp(ALU);
  for (const x of [-0.46, 0.46]) for (const y of [-0.46, 0.46]) cp([x, y, -0.64], [x, y, 0.64], 0.017);
  for (const z of [-0.64, 0, 0.64]) for (const d of [-0.46, 0.46]) {
    cp([-0.46, d, z], [0.46, d, z], 0.015);
    cp([d, -0.46, z], [d, 0.46, z], 0.015);
  }
  if (k > 0.02) for (const d of [-0.46, 0.46]) { cp([d, -0.46, -0.64], [d, 0.46, 0], 0.009); cp([d, -0.46, 0.64], [d, 0.46, 0], 0.009); }

  /* ── vỏ chăn cách nhiệt, tách ra bốn phía khi mở ── */
  const top: V3 = [0, 0.27 * e, -1.75 * e];
  S.grp(gold, at0);
  bx(0, 0.485 + top[1], top[2], 0.455, 0.018, 0.625, 0.016);
  bx(0, 0, -0.655 - 0.35 * e, 0.455, 0.455, 0.018, 0.016);
  S.grp(silver, at0);
  bx(0, -0.485 - 0.35 * e, 0, 0.455, 0.018, 0.625, 0.016);
  for (const d of [-1, 1]) bx(d * (0.485 + 0.22 * e), 0, 0, 0.018, 0.455, 0.625, 0.016);
  // đồ gắn trên mặt trước: ô toả nhiệt gương, nẹp, dây, hộp cảm biến
  const T = (x: number, y: number, z: number): V3 => [x + top[0], y + top[1], z + top[2]];
  const tb = (x: number, y: number, z: number, a: number, b: number, c: number, r?: number) => bx(...T(x, y, z), a, b, c, r);
  S.grp((h) => {
    const u = m1((h.lx / s) / 0.052), v = m1((h.lz / s - top[2]) / 0.052), d = Math.min(u, 1 - u, v, 1 - v) * 0.052;
    setc(h, hx('#C5D3E6'), 0.86 + 0.22 * rnd(Math.floor((h.lx / s) / 0.052) * 3.3 + Math.floor((h.lz / s - top[2]) / 0.052) * 7.7));
    h.gl = 1; h.gp = 50;
    if (d < 0.0024) mulc(h, 0.45);
    thin(h, Math.abs(d - 0.0024) * s);
  }, at0);
  tb(-0.17, 0.508, -0.2, 0.235, 0.008, 0.26, 0.004);
  if (hi) {
    S.grp(ALU);
    for (const x of [-0.42, 0.08]) tb(x, 0.514, -0.2, 0.011, 0.012, 0.285, 0.004);
    for (const z of [-0.475, 0.075]) tb(-0.17, 0.514, z, 0.26, 0.012, 0.011, 0.004);
    for (const z of [-0.5, 0.35]) tb(0.27, 0.512, z, 0.14, 0.01, 0.012, 0.004);
    S.grp(BLACKB);
    tb(0.27, 0.53, -0.3, 0.09, 0.03, 0.1, 0.008);
    tb(0.27, 0.525, 0.13, 0.07, 0.026, 0.06, 0.008);
    S.cyl(q(...T(0.3, 0.55, 0.13)), 0.09 * s, 0.035 * s, 0.045 * s, F, 0.004 * s);
    S.grp(ALU);
    for (let i = 0; i < 6; i++) tb(0.27, 0.566, -0.375 + i * 0.03, 0.08, 0.012, 0.005, 0.002);
    S.grp(HARN);
    S.chain([q(...T(0.27, 0.53, -0.2)), q(...T(0.2, 0.525, -0.1)), q(...T(0.16, 0.522, 0.0)), q(...T(0.2, 0.525, 0.12))], [0.011 * s]);
    S.chain([q(...T(0.34, 0.53, -0.2)), q(...T(0.39, 0.522, 0)), q(...T(0.38, 0.52, 0.3)), q(...T(0.3, 0.51, 0.52)), q(...T(0.05, 0.508, 0.56))], [0.009 * s]);
    S.chain([q(...T(-0.38, 0.52, 0.14)), q(...T(-0.3, 0.522, 0.3)), q(...T(-0.1, 0.522, 0.34)), q(...T(0.05, 0.508, 0.5))], [0.009 * s]);
  }

  /* ── đầu trên: động cơ chính + bộ đẩy ── */
  const up = -0.68 - 0.35 * e;
  S.grp(ALU);
  S.tor(q(0, 0, up - 0.02), 0.24 * s, 0.022 * s, alongF(F));
  if (hi) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, b = a + Math.PI / 6; cp([0.24 * Math.cos(a), 0.24 * Math.sin(a), up - 0.02], [0.1 * Math.cos(b), 0.1 * Math.sin(b), up - 0.16], 0.01); }
  S.grp(BELL);
  S.cyl(q(0, 0, up - 0.16), 0.22 * s, 0.06 * s, 0.15 * s, {l: F.l, u: mul3(F.f, -1), f: F.u}, 0.006 * s);
  S.ell(q(0, 0, up - 0.13), 0.085 * s);
  if (hi) for (const x of [-1, 1]) for (const y of [-1, 1]) {
    S.grp(BLACKB);
    bx(x * 0.4, y * 0.4, up - 0.03, 0.05, 0.05, 0.035, 0.01);
    S.grp(BELL);
    S.cyl(q(x * 0.43, y * 0.4, up - 0.03), 0.08 * s, 0.014 * s, 0.03 * s, {l: F.u, u: mul3(F.l, x), f: F.f}, 0.002 * s);
    S.cyl(q(x * 0.4, y * 0.4, up - 0.06), 0.08 * s, 0.014 * s, 0.03 * s, {l: F.l, u: mul3(F.f, -1), f: F.u}, 0.002 * s);
  }

  /* ── cánh pin: tay đòn chữ V, khung nhôm, ô pin, giằng chéo mặt sau ── */
  const W = 0.385, Dp = 0.5;
  for (const d of [-1, 1]) {
    const x0 = 0.5 + 0.2 * e, w0 = x0 + 0.36;
    S.grp(BLACKB);
    S.cyl(q(d * (x0 - 0.02), 0, 0), 0.09 * s, 0.075 * s, 0.06 * s, {l: F.f, u: mul3(F.l, d), f: F.u}, 0.004 * s);
    S.grp(ALU);
    cp([d * x0, 0, 0], [d * (x0 + 0.12), 0, 0], 0.026);
    for (const z of [-1, 1]) cp([d * (x0 + 0.1), 0, z * 0.01], [d * w0, 0, z * 0.36], 0.014);
    cp([d * (x0 + 0.22), 0, -0.16], [d * (x0 + 0.22), 0, 0.16], 0.009);
    for (let i = 0; i < 3; i++) {
      const xc = d * (w0 + W + 0.012 + i * (2 * W + 0.035));
      S.grp(cellMat(s, W, Dp), {o: q(xc, 0, 0), F});
      bx(xc, 0, 0, W, 0.008, Dp, 0.002);
      S.grp(ALU);
      for (const z of [-1, 1]) bx(xc, 0, z * Dp, W + 0.012, 0.019, 0.014, 0.004);
      for (const x of [-1, 1]) bx(xc + x * W, 0, 0, 0.014, 0.019, Dp, 0.004);
      bx(xc, 0.004, 0, W, 0.01, 0.007, 0.002);
      if (hi) {
        for (const z of [-1, 1]) { cp([xc - W, -0.045, z * Dp], [xc, -0.045, 0], 0.008); cp([xc + W, -0.045, z * Dp], [xc, -0.045, 0], 0.008); }
        for (const z of [-0.3, 0.3]) if (i < 2) bx(xc + d * (W + 0.018), 0, z, 0.024, 0.026, 0.03, 0.006);
      }
    }
  }

  /* ── mặt hướng Trái Đất: tháp giằng, loa, chảo lớn hai bên, chảo nhỏ ── */
  S.grp(BLACKB);
  bx(0, 0, 0.652, 0.46, 0.46, 0.016);
  for (const d of [-1, 1]) {
    const c = q(d * 1.08, 0, 1.08), B = o.aim ? aimFr(sub3(o.aim, c), F.u) : aimFr(add3(F.f, F.l, -d * 0.24), F.u);
    S.grp(ALU);
    // tay chảo bằng giàn tam giác
    const b: V3 = add3(c, B.f, -0.1 * s);
    for (const y of [-0.13, 0.13]) S.cap(q(d * 0.45, y, 0.62), b, 0.013 * s);
    S.cap(q(d * 0.45, 0, 0.36), b, 0.013 * s);
    if (hi) for (const u of [0.33, 0.62]) {
      const a0 = mix3(q(d * 0.45, -0.13, 0.62), b, u), a1 = mix3(q(d * 0.45, 0.13, 0.62), b, u), a2 = mix3(q(d * 0.45, 0, 0.36), b, u);
      S.cap(a0, a1, 0.011 * s); S.cap(a1, a2, 0.011 * s); S.cap(a2, a0, 0.011 * s);
    }
    S.grp(BLACKB);
    S.ell(b, 0.05 * s);
    reflector(S, c, B, 0.47 * s, WHT);
    if (hi) {
      // gân mặt sau + loa mồi trên ba chân
      S.grp(ALU);
      const fd = add3(c, B.f, 0.46 * s);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; S.cap(add3(add3(add3(c, B.l, 0.44 * s * Math.cos(a)), B.u, 0.44 * s * Math.sin(a)), B.f, 0.1 * s), fd, 0.012 * s); }
      S.grp(BLACKB);
      S.cyl(add3(fd, B.f, -0.05 * s), 0.09 * s, 0.045 * s, 0.028 * s, alongF(B), 0.003 * s);
    }
  }
  S.grp(rm(plainMat('#D9A441', 0.95, 34)));
  for (const [x, y] of [[-0.2, 0.3], [0.12, 0.3], [0.12, -0.15], [-0.2, -0.15]]) {
    S.cyl(q(x, y, 0.66), 0.08 * s, 0.032 * s, 0.032 * s, alongF(F), 0.002 * s);
    S.cyl(q(x, y, 0.74), 0.17 * s, 0.034 * s, 0.092 * s, alongF(F), 0.003 * s);
  }
  if (hi) {
    reflector(S, q(-0.02, 0.08, 0.8), aimFr(add3(F.f, F.u, 0.25), F.u), 0.15 * s, WHT);
    S.grp(ALU);
    S.cap(q(-0.02, 0.06, 0.66), q(-0.02, 0.07, 0.79), 0.016 * s);
    // ăng ten thanh + cảm biến sao
    cp([0.4, 0.4, 0.64], [0.47, 0.46, 1.02], 0.009, 0.006);
    cp([-0.4, -0.4, 0.64], [-0.44, -0.46, 0.98], 0.009, 0.006);
    S.grp(WHT);
    S.cyl(q(0.36, 0.3, 0.665), 0.1 * s, 0.045 * s, 0.055 * s, alongF(F), 0.003 * s);
    S.grp(HARN);
    S.chain([q(-0.2, 0.36, 0.68), q(-0.05, 0.4, 0.69), q(0.12, 0.37, 0.68)], [0.01 * s]);
  }
  if (k <= 0.02) return;

  /* ── ruột: ba khối rõ vai trò dọc đường tín hiệu ── */
  S.grp(deckMat(s), at0);
  bx(0, 0.02, 0, 0.44, 0.012, 0.61);
  // bình nhiên liệu phía dưới sàn, có đai
  S.grp(rm(plainMat('#B9C4D6', 0.95, 44)));
  S.ell(q(0, -0.22, -0.12), 0.2 * s);
  S.grp(HARN);
  S.tor(q(0, -0.22, -0.12), 0.202 * s, 0.01 * s, F);
  // khối 1 · máy thu: bo mạch xanh lục + chip + hộp tạp âm thấp có cánh tản nhiệt
  S.grp(pcbMat(s, '#12574F'), at0);
  bx(-0.31, 0.05, 0.08, 0.105, 0.007, 0.37, 0.003);
  S.grp(BLACKB);
  for (const [x, z, a, c] of [[-0.345, -0.2, 0.034, 0.034], [-0.27, -0.22, 0.02, 0.028], [-0.355, -0.09, 0.022, 0.04], [-0.26, -0.11, 0.026, 0.026]]) bx(x, 0.066, z, a, 0.011, c, 0.003);
  S.grp(ALU);
  bx(-0.31, 0.1, 0.13, 0.085, 0.045, 0.1, 0.006);
  for (let i = 0; i < 8; i++) bx(-0.31, 0.165, 0.045 + i * 0.0245, 0.08, 0.024, 0.0045, 0.002);
  bx(-0.2, 0.17, 0.36, 0.045, 0.045, 0.03, 0.006);
  S.grp(COPPER);
  S.cyl(q(-0.2, 0.17, 0.39), 0.25 * s, 0.03 * s, 0.03 * s, alongF(F), 0.003 * s);
  // khối 2 · bộ mã hoá: khay đen, khe cắm TRỐNG viền đỏ
  S.grp(pcbMat(s, '#1D3A6E'), at0);
  bx(0, 0.05, -0.42, 0.185, 0.007, 0.14, 0.003);
  S.grp(BLACKB);
  for (const z of [-1, 1]) bx(0, 0.1, -0.42 + z * 0.092, 0.11, 0.045, 0.012, 0.004);
  for (const x of [-1, 1]) bx(x * 0.105, 0.1, -0.42, 0.012, 0.045, 0.1, 0.004);
  for (const [x, z] of [[-0.155, -0.5], [-0.155, -0.36], [0.155, -0.48], [0.155, -0.35]]) bx(x, 0.066, z, 0.02, 0.012, 0.028, 0.003);
  S.grp(rm(plainMat('#D9A441', 0.95, 34)));
  for (let i = 0; i < 9; i++) bx(-0.08 + i * 0.02, 0.062, -0.42, 0.005, 0.006, 0.07, 0.001);
  S.grp(RD, {cast: false, ao: 0});
  for (const z of [-1, 1]) bx(0, 0.147, -0.42 + z * 0.092, 0.11, 0.003, 0.004, 0.001);
  for (const x of [-1, 1]) bx(x * 0.105, 0.147, -0.42, 0.004, 0.003, 0.092, 0.001);
  // khối 3 · khuếch đại phát: ba đèn sóng chạy, ống dẫn sóng đồng, bo điều khiển
  S.grp(pcbMat(s, '#5A3A1A'), at0);
  bx(0.25, 0.05, 0.08, 0.17, 0.007, 0.37, 0.003);
  for (let i = 0; i < 3; i++) {
    const x = 0.13 + i * 0.12;
    S.grp(COPPER);
    S.cyl(q(x, 0.115, -0.2), 0.42 * s, 0.03 * s, 0.03 * s, alongF(F), 0.004 * s);
    S.grp(ALU);
    for (let j = 0; j < 5; j++) S.cyl(q(x, 0.115, -0.16 + j * 0.075), 0.022 * s, 0.045 * s, 0.045 * s, alongF(F), 0.003 * s);
    bx(x, 0.115, 0.26, 0.04, 0.045, 0.05, 0.006);
  }
  S.grp(COPPER);
  S.chain([q(0.37, 0.12, 0.31), q(0.37, 0.13, 0.42), q(0.12, 0.17, 0.44), q(0.12, 0.17, 0.62)], [0.022 * s]);
  S.chain([q(0.25, 0.12, 0.31), q(0.25, 0.13, 0.42)], [0.022 * s]);
  S.grp(HARN);
  S.chain([q(-0.25, 0.07, -0.28), q(-0.24, 0.1, -0.4), q(-0.19, 0.07, -0.42)], [0.012 * s]);
  S.chain([q(0.19, 0.07, -0.42), q(0.27, 0.1, -0.4), q(0.25, 0.09, -0.26)], [0.012 * s]);
  S.grp(GN, {cast: false, ao: 0});
  for (const [x, z] of [[-0.235, -0.02], [0.39, -0.24]]) S.ell(q(x, 0.066, z), 0.009 * s);
  const P = satPath(o);
  S.grp(emitMat(o.amber ? '#C9811C' : '#1296B5', 0.8), {cast: false, ao: 0});
  S.chain(P, [0.012 * s]);
  if ((o.flow ?? 0) > 0) packets(S, P, 11, o.t * 0.012, o.amber ? AM : emitMat('#D9FBFF', 1), 0.032 * s, o.flow);
};
/** hệ trục vệ tinh nằm ngang màn hình, bụng nhìn xuống, mặt mở quay về máy quay */
export const SAT_FR: Fr = {l: [-1, 0, 0], u: [0, 0, -1], f: [0, -1, 0]};
