/**
 * INSTITUTE 19 · ROSTIK — THÂN NGƯỜI & BÀN TAY (kế thừa bộ tay 5 ngón 3 khớp của mùa trước, file riêng của src/rostik)
 *   povHand   bàn tay 3 khớp thon, khe ngón tách rõ, cổ tay thẳng trục cẳng tay · đầu ngón đặt đúng lên mặt vật (tips) nên không xuyên
 *   gripDiag  bàn tay ôm vật dài (cờ lê, đèn pin, bút) · restOn/restHand  bàn tay úp lên mặt phẳng · pinchAt  kẹp ngón cái – trỏ · sleeve  ống tay
 *   person()  dáng đứng / đi / ngồi: gối, khuỷu giải IK đúng chiều sinh học, bàn chân trụ đứng yên · pov()  hệ trục bám máy quay
 */
import {Scn, n3, fbm, sstep, setc, mixc, mulc, bump, fadeF, plainMat, nrm3, sub3, add3, mul3, cross3, dot3, isLite, type Hit, type Mat} from './CoreRay';
import {rnd, clamp, lerp, hx, turn, facing, loc, ik2, mix3, len3, rotV, type Fr, type HCam, type V3} from './CoreEng';

/** hệ trục từ 2 hướng: f = trục dài, u ≈ hướng lên */
export const frm = (f: V3, u: V3): Fr => {
  const F = nrm3(f);
  const l = nrm3(cross3(u, F));
  return {l, u: nrm3(cross3(F, l)), f: F};
};
export const skinMat = (col = '#c99a80', o: {wet?: number; red?: number; seed?: number} = {}): Mat => {
  const c = hx(col), sd = o.seed ?? 0;
  return (h) => {
    const m = fbm(h.x * 26 + sd, h.y * 26, h.z * 26);
    setc(h, c, 0.95 + 0.12 * (m - 0.5));
    // nhãn 1 = khớp ngón / đầu mũi / vành tai: da ửng hơn
    if (h.tag === 1) mixc(h, [178, 92, 76], 0.3 + (o.red ?? 0) * 0.4);
    else mixc(h, [176, 96, 80], (0.1 + (o.red ?? 0) * 0.3) * sstep(0.45, 0.75, m));
    if (h.tag === 3) setc(h, [70, 30, 26]);
    bump(h, 420, 0.1);
    h.gl = 0.1 + (o.wet ?? 0) * 0.35;
    h.gp = 16;
    h.ss = 0.8;
  };
};
const NAIL: Mat = (h) => {
  setc(h, [214, 172, 156]);
  h.gl = 0.3;
  h.gp = 40;
  h.ss = 0.5;
};
export type HandO = {
  /** cổ tay */
  w: V3;
  /** hướng từ cổ tay ra khớp bàn ngón */
  d: V3;
  /** pháp tuyến MU bàn tay */
  n: V3;
  /** 1 = tay phải, −1 = tay trái */
  side: 1 | -1;
  /** gập từng ngón 0..1 (trỏ, giữa, áp út, út) khi không có tips */
  curl?: number | [number, number, number, number];
  spread?: number;
  /** điểm đặt đầu ngón trong thế giới (trỏ, giữa, áp út, út) */
  tips?: (V3 | null)[];
  thumb?: V3;
  /** 0 = đầu ngón ghì đúng tips · 1 = buông lỏng tự nhiên (đang đưa tay đi) */
  free?: number;
  s?: number;
  mat?: Mat;
  /** false = đeo găng, không vẽ móng */
  nails?: boolean;
  el?: V3;
  sleeve?: Mat | null;
  /** ống tay phủ từ tỉ lệ này của cẳng tay (0 = cổ tay) */
  cuff?: number;
  sleeveR?: number;
  cast?: boolean;
  /** thanh tròn đang nắm (tâm, trục, bán kính): mọi đốt ngón được đẩy ra sát NGOÀI mặt thanh, không bao giờ xuyên */
  bar?: {c: V3; A: V3; r: number};
  /** 0..1 = tay da bọc xương: đốt dài mảnh, khớp lồi, gân nổi */
  bony?: number;
  /** góc gập riêng từng ngón [gốc, giữa, đầu] (độ): thế nắm ôm kín của gripWrap */
  flex?: [number, number, number][];
  /** ngón mập thêm theo tỉ lệ (găng bảo hộ) */
  fat?: number;
  /** ngón cái giải phẫu thật (ngắn, dày, ụ gốc nổi): m = khớp bàn ngón, i = khớp giữa, t = tâm đầu ngón, nail = hướng mặt móng (toạ độ thế giới). Bỏ trống = dáng cũ */
  tb?: {m: V3; i: V3; t: V3; nail: V3};
};
/** đẩy chuỗi khớp ra ngoài thanh tròn: khớp trước, rồi tới giữa mỗi đốt */
const clearBar = (p: V3[], R: number, b: {c: V3; A: V3; r: number}, from = 1): V3[] => {
  const q = p.slice(), lim = b.r + R + 0.0006;
  const out = (v: V3): [V3, number] => { const w = sub3(v, b.c), e = sub3(w, mul3(b.A, dot3(w, b.A))), l = len3(e); return [l > 1e-6 ? mul3(e, 1 / l) : b.A, l]; };
  for (let it = 0; it < 6; it++) {
    for (let i = from; i < q.length; i++) { const [e, l] = out(q[i]); if (l < lim) q[i] = add3(q[i], e, lim - l); }
    for (let i = 0; i + 1 < q.length; i++) for (const t of [0.3, 0.5, 0.7]) { const [e, l] = out(mix3(q[i], q[i + 1], t)); if (l < lim) { const k = (lim - l) * 0.9; if (i >= from) q[i] = add3(q[i], e, k); q[i + 1] = add3(q[i + 1], e, k * (i >= from ? 1 : 1.6)); } }
  }
  return q;
};
const FL = [[0.043, 0.027, 0.021], [0.048, 0.031, 0.022], [0.045, 0.029, 0.022], [0.035, 0.022, 0.019]];
const FR_ = [0.0079, 0.0082, 0.0078, 0.0067];
const KF = [0.09, 0.094, 0.088, 0.078], KL = [-0.0275, -0.0085, 0.011, 0.0285], KN = [0.0, 0.0025, 0.001, -0.003];
const DIP = 0.62;
/** gập ngón 3 khớp thật (đốt giữa θ, đốt cuối 0,62θ): tìm θ sao cho gốc ngón → đầu ngón đúng bằng l. Trả về toạ độ phẳng, đầu ngón nằm trên trục x, lưng ngón ở phía +y */
const curlTo = (L: number[], l0: number) => {
  const at = (t: number) => {
    const t2 = t * (1 + DIP);
    const ax = L[0], bx = ax + L[1] * Math.cos(t), by = -L[1] * Math.sin(t);
    return {bx, by, tx: bx + L[2] * Math.cos(t2), ty: by - L[2] * Math.sin(t2), t2};
  };
  let lo = 0.05, hi = 1.98;
  for (let i = 0; i < 16; i++) {
    const m = (lo + hi) / 2, q = at(m);
    if (Math.hypot(q.tx, q.ty) > l0) lo = m;
    else hi = m;
  }
  const q = at((lo + hi) / 2), l = Math.hypot(q.tx, q.ty), c = q.tx / l, s = -q.ty / l;
  const R = (x: number, y: number): [number, number] => [x * c - y * s, x * s + y * c];
  return {a: R(L[0], 0), b: R(q.bx, q.by), l, back: R(Math.sin(q.t2), Math.cos(q.t2))};
};
/** bàn tay POV dùng chung (3 đốt/ngón thuôn, khe ngón tách rời, gân mu tay, móng phẳng theo đầu ngón) — trả về hệ trục để đặt vật trong lòng tay */
export const povHand = (S: Scn, o: HandO) => {
  const s = o.s ?? 1, sd = o.side;
  const d = nrm3(o.d);
  const n = nrm3(sub3(o.n, mul3(d, dot3(o.n, d))));
  const r = mul3(cross3(n, d), sd); // về phía ngón út
  const P = (a: number, b: number, c: number): V3 => add3(add3(add3(o.w, d, a * s), r, b * s), n, c * s);
  const mat = o.mat ?? skinMat();
  const curl = Array.isArray(o.curl) ? o.curl : [o.curl ?? 0.25, o.curl ?? 0.25, (o.curl ?? 0.25) * 1.05, (o.curl ?? 0.25) * 1.12];
  const sp = o.spread ?? 1, fr = o.free ?? 0, bn = o.bony ?? 0, th = (1 - 0.3 * bn) * (1 + (o.fat ?? 0)), kj = 1 + 0.2 * bn;
  S.grp(mat, {cast: o.cast ?? true});
  // cổ tay dẹt gọn + 4 xương bàn tay + đệm lòng bàn tay + mô cái, mô út
  S.ell(P(0.004, 0, -0.002), [0.0235 * s, 0.0162 * s, 0.0275 * s], {l: r, u: n, f: d}, {k: 0.013 * s});
  const kn = KF.map((f, i) => P(f, KL[i] * (0.94 + 0.06 * sp), KN[i]));
  for (let i = 0; i < 4; i++) S.cap(P(0.012, KL[i] * 0.55, 0.001), kn[i], 0.0118 * s * th, 0.0088 * s * th, {k: 0.013 * s * th});
  S.ell(P(0.05, 0.001, -0.007), [0.033 * s, 0.0118 * s * th, 0.041 * s], {l: r, u: n, f: d}, {k: 0.012 * s});
  S.ell(P(0.038, -0.023, -0.0105), [0.014 * s, 0.0132 * s, 0.03 * s], {l: r, u: n, f: nrm3(add3(d, r, -0.35))}, {k: 0.012 * s});
  S.ell(P(0.036, 0.0245, -0.008), [0.0105 * s, 0.0112 * s, 0.03 * s], {l: r, u: n, f: d}, {k: 0.012 * s});
  const nails: {c: V3; d: V3; n: V3; w: number}[] = [];
  for (let i = 0; i < 4; i++) {
    const L = FL[i].map((x) => x * s * (1 + 0.2 * bn)), R = FR_[i] * s * th, rt = R * 0.77;
    const fan = (i - 1.35) * 0.075 * sp;
    const fd = nrm3(add3(d, r, fan));
    // dáng gập tự nhiên (động học xuôi): dùng khi không có điểm đặt, và làm đích khi tay đang buông
    const c = curl[i];
    const bend = (v: V3, deg: number) => rotV(v, r, sd * deg);
    const fx = o.flex?.[i], g1 = fx ? fx[0] : c * 72, g2 = g1 + (fx ? fx[1] : c * 92 + 4), g3 = g2 + (fx ? fx[2] : c * 56 + 3);
    const d1 = bend(fd, g1), d2 = bend(fd, g2), d3 = bend(fd, g3);
    let a = add3(kn[i], d1, L[0]), b = add3(a, d2, L[1]), t = add3(b, d3, L[2]);
    let nn = bend(n, g3);
    const tip0 = o.tips?.[i];
    if (tip0 && fr < 0.999) {
      // gập 3 khớp tới đúng điểm đặt; lưng ngón luôn gồ ra phía mu tay nên không gãy ngược, không chụm cục
      const tip = fr > 0 ? mix3(tip0, t, fr) : tip0;
      const v = sub3(tip, kn[i]), e1 = nrm3(v), pole = add3(n, d, 0.5);
      const e2 = nrm3(sub3(pole, mul3(e1, dot3(pole, e1))));
      const q = curlTo(L, len3(v)), at = (p: [number, number]): V3 => add3(mul3(e1, p[0]), e2, p[1]);
      a = add3(kn[i], at(q.a));
      b = add3(kn[i], at(q.b));
      t = add3(kn[i], e1, q.l);
      nn = nrm3(at(q.back));
    }
    if (o.bar && !o.flex && fr < 0.5) [, a, b, t] = clearBar([kn[i], a, b, t], R * 0.9, o.bar);
    // khớp bàn ngón hoà vào mu tay; các đốt sau chỉ hoà rất hẹp nên hai ngón cạnh nhau không dính
    S.ell(add3(kn[i], n, 0.0006 * s), 0.0098 * s * (i === 3 ? 0.88 : 1), undefined, {k: 0.008 * s, tag: 1});
    S.cap(kn[i], a, R * 1.06, R * 0.94, {k: 0.0034 * s});
    S.ell(a, R * 0.965 * kj, undefined, {k: 0.0026 * s, tag: 1});
    S.cap(a, b, R * 0.93, R * 0.85, {k: 0.0018 * s});
    S.ell(b, R * 0.855 * kj, undefined, {k: 0.0024 * s, tag: 1});
    S.cap(b, t, R * 0.84, rt, {k: 0.001 * s});
    nails.push({c: add3(add3(t, nrm3(sub3(t, b)), -R * 0.22), nn, rt * 0.5), d: nrm3(sub3(t, b)), n: nn, w: rt});
  }
  // gân mu bàn tay
  for (let i = 0; i < 4; i++) S.cap(P(0.03, KL[i] * 0.6, 0.0108), add3(kn[i], n, 0.006 * s), (0.0012 + 0.0012 * bn) * s, (0.002 + 0.0012 * bn) * s, {k: 0.006 * s});
  // ngón cái: gốc ở mô cái, xương bàn đối chiếu dần vào lòng tay khi đích nằm phía lòng tay
  const t0 = P(0.02, -0.024, -0.009);
  const op = o.thumb ? clamp((-dot3(sub3(o.thumb, o.w), n) / s - 0.022) / 0.034) * clamp((dot3(sub3(o.thumb, o.w), d) / s - 0.055) / 0.035) * (1 - fr) : 0;
  const t1 = P(0.05 + 0.002 * op, -0.043 + 0.011 * op, -0.014 - 0.017 * op);
  const tn = add3(add3(add3(t1, d, 0.055 * s), r, -0.016 * s), n, -0.013 * s);
  const tt = o.thumb ? mix3(o.thumb, tn, fr) : tn;
  const po = add3(mul3(r, -1), n, 0.25);
  let [k2, e2] = ik2(t1, tt, 0.034 * s, 0.027 * s, po);
  if (o.bar && fr < 0.5) [, k2, e2] = clearBar([t1, k2, e2], 0.0092 * s, o.bar);
  if (o.tb) {
    // ngón cái bè: xương bàn vùi trong ụ thịt gốc (thenar), đốt gần ngắn dày, đốt xa có đệm thịt dẹt ở mặt bụng
    const {m, i: j, t, nail} = o.tb, pr = nrm3(sub3(j, m)), dd = nrm3(sub3(t, j)), nn = nrm3(sub3(nail, mul3(dd, dot3(nail, dd)))), c0 = P(0.012, -0.018, -0.012), mc = nrm3(sub3(m, c0)), th2 = mix3(c0, m, 0.56);
    S.ell(add3(th2, n, -0.0035 * s), [0.0178 * s, 0.0165 * s, 0.0315 * s], {l: nrm3(cross3(n, mc)), u: nrm3(cross3(mc, cross3(n, mc))), f: mc}, {k: 0.014 * s});
    S.cap(c0, m, 0.0155 * s, 0.0132 * s, {k: 0.01 * s}); S.ell(m, 0.0136 * s, undefined, {k: 0.007 * s, tag: 1}); S.cap(P(0.05, -0.03, -0.006), add3(m, pr, 0.006 * s), 0.0085 * s, 0.0095 * s, {k: 0.012 * s});
    S.cap(m, j, 0.013 * s, 0.0111 * s, {k: 0.004 * s}); S.ell(j, [0.0122 * s, 0.0112 * s, 0.0116 * s], {l: nrm3(cross3(nn, dd)), u: nn, f: dd}, {k: 0.0035 * s, tag: 1});
    S.ell(mix3(j, t, 0.62), [0.0116 * s, 0.0094 * s, 0.0165 * s], {l: nrm3(cross3(nn, dd)), u: nn, f: dd}, {k: 0.004 * s}); S.ell(t, [0.0104 * s, 0.0088 * s, 0.0098 * s], {l: nrm3(cross3(nn, dd)), u: nn, f: dd}, {k: 0.004 * s});
    nails.push({c: add3(add3(t, dd, -0.0012 * s), nn, 0.0068 * s), d: nrm3(add3(dd, nn, -0.1)), n: nrm3(add3(nn, dd, 0.1)), w: 0.0102 * s});
  } else {
    S.cap(t0, t1, 0.0128 * s, 0.0106 * s, {k: 0.007 * s});
    S.ell(t1, 0.0108 * s, undefined, {k: 0.005 * s, tag: 1});
    S.cap(t1, k2, 0.01 * s, 0.0091 * s, {k: 0.003 * s});
    S.ell(k2, 0.0096 * s, undefined, {k: 0.002 * s, tag: 1});
    S.cap(k2, e2, 0.0092 * s, 0.0074 * s, {k: 0.0015 * s});
    {
      const dd = nrm3(sub3(e2, k2)), nn = nrm3(sub3(po, mul3(dd, dot3(po, dd))));
      nails.push({c: add3(add3(e2, dd, 0.0004 * s), nn, 0.0037 * s), d: dd, n: nn, w: 0.0074 * s});
    }
  }
  // cẳng tay (cùng nhóm nên liền cổ tay, chuyển tiếp mảnh mượt không phình cục)
  if (o.el) {
    const q = mix3(o.w, o.el, 0.45);
    S.cap(o.w, q, 0.0195 * s * th, 0.03 * s * th, {k: 0.013 * s});
    S.cap(q, o.el, 0.03 * s * th, 0.038 * s * th, {k: 0.018 * s});
    S.ell(P(-0.012, 0.013, 0.007), 0.0058 * s, undefined, {k: 0.008 * s});
  }
  S.grp(NAIL, {cast: false});
  if (o.nails !== false) for (const q of nails) S.ell(q.c, [q.w * 0.7, q.w * 0.555, q.w * 0.98], frm(q.d, q.n));
  if (o.el && o.sleeve !== null) sleeve(S, o.w, o.el, {mat: o.sleeve, from: o.cuff ?? 0.3, r: (o.sleeveR ?? 0.047) * s, cast: o.cast});
  return {P, d, n, r};
};
/** bàn tay úp lên một mặt phẳng bất kỳ (gốc p0 nằm trên mặt, pháp tuyến N): cổ tay nâng, lòng tay hở, 4 đầu ngón và ngón cái chạm đúng mặt (không bao giờ lún) */
export const restOn = (p0: V3, N0: V3, dir: V3, side: 1 | -1, o: {s?: number; reach?: number; fan?: number} = {}): Omit<HandO, 'el'> => {
  const s = o.s ?? 1, N = nrm3(N0), g = nrm3(sub3(dir, mul3(N, dot3(dir, N)))), d = nrm3(add3(g, N, -0.075)), n = nrm3(add3(N, g, 0.075));
  const r = mul3(cross3(N, g), side), k = o.reach ?? 1, fn = o.fan ?? 1;
  const at = (a: number, b: number, y: number): V3 => add3(add3(add3(p0, g, a * s), r, b * s), N, y * s);
  const tips = [0.079, 0.086, 0.08, 0.064].map((l, i) => at(KF[i] + l * k, KL[i] + (i - 1.35) * 0.0085 * fn, FR_[i] * 0.77 + 0.0006));
  return {w: at(0, 0, 0.031), d, n, side, tips, thumb: at(0.1, -0.07, 0.0082), s, curl: 0.3};
};
/** tay nghỉ trên mặt bàn ngang y = Y */
export const restHand = (x: number, z: number, dir: [number, number], Y: number, side: 1 | -1, o: {s?: number; reach?: number; fan?: number} = {}) => restOn([x, Y, z], [0, 1, 0], [dir[0], 0, dir[1]], side, o);
/** thế KẸP: ngón cái một bên, trỏ + giữa bên đối diện, áp út + út gập gọn về lòng tay. K = khớp gốc ngón trỏ → cổ tay suy ra từ đó nên luôn thẳng trục cẳng tay */
export const pinchAt = (K: V3, d0: V3, n0: V3, side: 1 | -1, idx: V3 | null, mid: V3 | null, thumb: V3, o: {s?: number; ring?: V3 | null; pinky?: V3 | null; free?: number; fist?: number} = {}): Omit<HandO, 'el'> => {
  const s = o.s ?? 1, d = nrm3(d0), n = nrm3(sub3(n0, mul3(d, dot3(n0, d)))), r = mul3(cross3(n, d), side);
  const w = add3(add3(K, d, -KF[0] * s), r, -KL[0] * s), q = o.fist ?? 0.7;
  const fold = (i: number): V3 => add3(add3(add3(add3(w, d, KF[i] * s), r, KL[i] * s), d, lerp(0.045, -0.014, q) * s), n, -lerp(0.03, 0.023, q) * s);
  return {w, d, n, side, tips: [idx, mid, o.ring ?? fold(2), o.pinky ?? fold(3)], thumb, s, curl: [0.3, 0.32, 0.6, 0.66], free: o.free ?? 0};
};
/** pha giữa hai thế tay */
export const mixHand = <T extends Omit<HandO, 'el'>>(a: T, b: T, t: number): T => {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const p = (u?: V3 | null, v?: V3 | null): V3 | null => (u && v ? mix3(u, v, t) : null);
  return {...a, w: mix3(a.w, b.w, t), d: nrm3(mix3(a.d, b.d, t)), n: nrm3(mix3(a.n, b.n, t)), tips: [0, 1, 2, 3].map((i) => p(a.tips?.[i], b.tips?.[i])), thumb: p(a.thumb, b.thumb) ?? undefined, free: lerp(a.free ?? 0, b.free ?? 0, t)};
};
/** vải len/dạ cho ống tay */
export const clothMat = (col: string, o: {rib?: number; seed?: number; k?: number} = {}): Mat => {
  const c = hx(col), sd = o.seed ?? 0;
  return (h) => {
    const w = (n3(h.x * 240 + sd, h.y * 240, h.z * 240) - 0.5) * fadeF(h, 0.008);
    const m = fbm(h.x * 9 + sd, h.y * 9, h.z * 9);
    setc(h, c, 1 + 0.3 * w + 0.24 * (m - 0.5));
    if (o.rib && h.tag === 2) mulc(h, 1 - o.rib * 0.5 * (0.5 + 0.5 * Math.sin(Math.atan2(h.ay, h.ax) * 34)) * fadeF(h, 0.012));
    bump(h, 90, 0.22 * (o.k ?? 1));
    h.fz = 0.2;
  };
};
/** ống tay áo bao ngoài cẳng tay từ w → el: măng-sét, miệng ống có bề dày, nếp dồn */
export const sleeve = (S: Scn, w: V3, el: V3, o: {mat?: Mat; from?: number; r?: number; over?: number; cast?: boolean} = {}) => {
  const ax = nrm3(sub3(el, w));
  const L = len3(sub3(el, w));
  const a = add3(w, ax, L * (o.from ?? 0.3));
  const b = add3(el, ax, o.over ?? 0.25);
  const r = o.r ?? 0.05;
  const F = frm(cross3(ax, [0.31, 0.9, 0.2]), ax);
  S.grp(o.mat ?? clothMat('#2f353b', {rib: 0.6}), {
    cast: o.cast ?? true,
    o: a, F, dzA: 0.007,
    dz: (x, y, z) => {
      const X = x - a[0], Y = y - a[1], Z = z - a[2];
      const t = X * ax[0] + Y * ax[1] + Z * ax[2];
      if (t < 0.035) return 0;
      const q = n3(x * 16, y * 16, z * 16);
      const lo = n3(x * 7 + 3, y * 7, z * 7);
      return -0.0021 * Math.sin(t * 78 + q * 9 + lo * 11) * Math.min(1, (t - 0.035) * 14) * (0.25 + q) * (0.35 + 0.65 * Math.exp(-t * 7));
    },
  });
  S.cap(add3(a, ax, 0.045), mix3(a, b, 0.55), r * 0.98, r * 1.1, {k: 0.015});
  S.cap(mix3(a, b, 0.55), b, r * 1.1, r * 1.28, {k: 0.015});
  S.cyl(a, 0.048, r * 0.9, r * 0.94, {l: F.l, u: ax, f: F.f}, 0.005, {k: 0.008, tag: 2});
  S.cyl(add3(a, ax, -0.02), 0.045, r * 0.76, r * 0.74, {l: F.l, u: ax, f: F.f}, 0.003, {cut: true, k: 0.003, tag: 2});
};

/* ═════════════ GÓC NHÌN THỨ NHẤT ═════════════ */
const D2R = Math.PI / 180;
export type Pov = {V: (x: number, y: number, z: number) => V3; fw: V3; rt: V3; up: V3; F: Fr};
/** hệ trục của người cầm máy: x phải, y lên, z ra trước (mét) */
export const pov = (c: HCam): Pov => {
  const a = (c.yaw ?? 0) * D2R, p = (c.pitch ?? 0) * D2R;
  const fw = nrm3([Math.sin(a) * Math.cos(p), -Math.sin(p), Math.cos(a) * Math.cos(p)]);
  const rt = nrm3([fw[2], 0, -fw[0]]), up = cross3(fw, rt);
  return {fw, rt, up, F: {l: rt, u: up, f: fw}, V: (x, y, z) => add3(add3(add3([c.X, c.Y, c.Z], fw, z), rt, x), up, y)};
};
/** bàn tay nắm thanh trục A tại c (bán kính rad) với xương bàn tay chếch: d = hướng cổ tay → khớp ngón, n = mu tay */
export const gripDiag = (c: V3, A0: V3, d0: V3, n0: V3, side: 1 | -1, rad: number, o: {s?: number; wrap?: number; thumb?: number; thumbA?: number} = {}): Omit<HandO, 'el'> => {
  const s = o.s ?? 1, A = nrm3(A0), d = nrm3(d0), n = nrm3(sub3(n0, mul3(d, dot3(n0, d))));
  const r = mul3(cross3(n, d), side);
  const w = add3(add3(c, n, rad + 0.021 * s), d, -0.062 * s);
  const N = nrm3(sub3(n, mul3(A, dot3(n, A)))), M0 = sub3(d, mul3(A, dot3(d, A))), M = nrm3(sub3(M0, mul3(N, dot3(M0, N))));
  const Q = (deg: number, al: number, lift: number): V3 => add3(add3(add3(c, A, al), N, Math.cos(deg * D2R) * (rad + lift)), M, Math.sin(deg * D2R) * (rad + lift));
  const KL = [-0.0275, -0.008, 0.0115, 0.0295];
  const tips = KF.map((f, i) => {
    const k = add3(add3(add3(w, d, f * s), r, KL[i] * s), c, -1);
    return Q((o.wrap ?? 178) - i * 8, dot3(k, A) * 0.72, 0.0072 * s);
  });
  return {w, d, n, side, tips, thumb: Q(o.thumb ?? -78, o.thumbA ?? 0.045, 0.0085 * s), s, bar: {c, A, r: rad}};
};

/** NẮM CHẶT thanh tròn (tâm c, trục A, bán kính rad): thanh nằm đúng nếp gốc ngón, bốn ngón vòng ôm kín phía xa rồi gập đầu ngón về lòng tay, ngón cái vòng phía ngược lại.
 *  d0 = hướng cẳng tay → khớp ngón · n0 = phía mu tay · lock = ngón cái khoá đè đốt giữa ngón trỏ · sq 0..1 = siết thêm lực */
export const gripWrap = (c: V3, A0: V3, d0: V3, n0: V3, side: 1 | -1, rad: number, o: {s?: number; thumbA?: number; lock?: boolean; sq?: number; skew?: number} = {}): Omit<HandO, 'el'> => {
  const s = o.s ?? 1, A = nrm3(A0), sk = o.skew ?? 0.34, dA = clamp(dot3(nrm3(d0), A), -sk, sk);
  const dp0 = sub3(d0, mul3(A, dot3(d0, A))), dp = len3(dp0) > 0.05 ? nrm3(dp0) : nrm3(cross3(A, n0)), d = nrm3(add3(dp, A, dA));
  const sg = dot3(mul3(cross3(n0, d), side), A) >= 0 ? 1 : -1, r = nrm3(sub3(mul3(A, sg), mul3(d, sg * dot3(A, d)))), n = nrm3(cross3(d, mul3(r, side)));
  const sq = o.sq ?? 0.5, h0 = rad + 0.0112 * s, x0 = 0.007 * s, w = add3(add3(c, n, h0), d, x0 - KF[1] * s), tb = dot3(A, d) / Math.max(0.2, Math.abs(dot3(A, r))) * sg;
  const flex = [0, 1, 2, 3].map((i): [number, number, number] => {
    const lim = rad + FR_[i] * s * lerp(1.04, 0.94, sq), P: [number, number] = [(KF[i] - KF[1]) * s + x0 - KL[i] * s * tb, h0 + KN[i] * s], out: number[] = [];
    let th = 0;
    for (let j = 0; j < 3; j++) {
      const rho = Math.max(lim * 1.0001, Math.hypot(P[0], P[1])), al = Math.atan2(P[1], -P[0]), be = Math.asin(clamp(lim / rho)), want = ((al - be) * 180) / Math.PI, step = clamp(((want - th + 540) % 360) - 180, [12, 20, 16][j], [92, 108, 70][j]);
      out.push(step); th += step;
      const L = FL[i][j] * s, t = th * D2R; P[0] += L * Math.cos(t); P[1] -= L * Math.sin(t);
    }
    return out as [number, number, number];
  });
  const ta = o.thumbA ?? 0.045, lk = o.lock ?? false, od = lk ? nrm3(add3(mul3(n, -0.95), d, 0.22)) : nrm3(add3(mul3(d, -0.8), n, -0.52));
  const thumb = lk ? add3(add3(c, od, rad + 0.0255 * s), r, -0.012 * s) : add3(add3(c, od, rad + 0.0082 * s), r, -Math.max(0.036, ta) * s);
  return {w, d, n, side, flex, thumb, s, bar: {c, A, r: rad}, curl: 0.8};
};
/** GÕ PHÍM: bàn tay cong nhẹ, cổ tay hở mặt bàn, bốn đầu ngón nằm đúng mặt phím cao Y; press = độ nhấc từng ngón (m) */
export const typeOn = (x: number, z: number, dir: [number, number], Y: number, side: 1 | -1, press: number[] = [0, 0, 0, 0], s = 1): Omit<HandO, 'el'> => {
  const g = nrm3([dir[0], 0, dir[1]]), N: V3 = [0, 1, 0], r = mul3(cross3(N, g), side), d = nrm3(add3(g, N, -0.12)), n = nrm3(add3(N, g, 0.12));
  const at = (a: number, b: number, y: number): V3 => [x + (g[0] * a + r[0] * b) * s, Y + y * s, z + (g[2] * a + r[2] * b) * s];
  const tips = [0.142, 0.15, 0.146, 0.128].map((a, i) => at(a, KL[i] * 1.12, FR_[i] * 0.77 + 0.0008 + (press[i] ?? 0) / s));
  return {w: at(0, 0, 0.046), d, n, side, tips, thumb: at(0.098, -0.052, 0.0085), s, curl: 0.4};
};
/** GIỮ MÉP tấm phẳng (kẹp hồ sơ, tập giấy): bốn ngón đỡ mặt dưới, ngón cái đè mặt trên. p = điểm giữa mép, E = hướng từ tấm ra ngoài mép, N = pháp tuyến mặt trên, th = nửa bề dày */
export const holdEdge = (p: V3, E0: V3, N0: V3, side: 1 | -1, th: number, s = 1): Omit<HandO, 'el'> => {
  const N = nrm3(N0), E = nrm3(sub3(E0, mul3(N, dot3(E0, N)))), d = nrm3(add3(mul3(E, -1), N, 0.1)), n = nrm3(add3(mul3(N, -1), E, -0.1)), r = mul3(cross3(n, d), side);
  const at = (a: number, b: number, y: number): V3 => add3(add3(add3(p, E, -a * s), r, b * s), N, y);
  const w = at(-0.052, 0, -th - 0.03 * s);
  const tips = [0.098, 0.104, 0.096, 0.08].map((a, i) => at(a, KL[i] * 1.05, -th - FR_[i] * 0.77 * s - 0.0006));
  return {w, d, n, side, tips, thumb: at(0.03, -0.034, th + 0.0082 * s), s, curl: 0.35};
};

/* ═════════════ VẢI · TÓC · NGƯỜI ═════════════ */
type ClothO = {/** nếp chỉ hiện rõ dần từ độ cao này xuống (m, so với gốc O): vai và ngực áo phẳng, tà áo rủ nếp */ fall?: number; n?: number; amp?: number; seed?: number; gl?: number; weave?: number; cr?: number; paint?: (h: Hit, a: number, y: number) => void; o?: V3; F?: Fr};
/** nếp rủ dọc quanh thân (n nếp) + nếp nhăn chéo ở khuỷu/eo: bẻ pháp tuyến nên bắt sáng như vải thật */
export const cloth = (col: string, F: Fr, O: V3, o: ClothO = {}): Mat => {
  const b = hx(col), n = o.n ?? 9, sd = o.seed ?? 0, amp = o.amp ?? 0.5;
  return (h) => {
    const p: V3 = [h.x - O[0], h.y - O[1], h.z - O[2]];
    const X = p[0] * F.l[0] + p[1] * F.l[1] + p[2] * F.l[2], Y = p[0] * F.u[0] + p[1] * F.u[1] + p[2] * F.u[2], Z = p[0] * F.f[0] + p[1] * F.f[1] + p[2] * F.f[2];
    const a = Math.atan2(X, Z);
    const w = n3(X * 5 + sd, Y * 2.2, Z * 5) * 5.2;
    const am = o.fall === undefined ? amp : amp * (0.16 + 0.84 * sstep(o.fall, o.fall - 0.55, Y)), ph = a * n + w, c = Math.sin(ph), d = Math.cos(ph);
    const cr = o.cr ?? 0.5, q = (X + Z * 0.6) * 46 + Y * 62 + n3(X * 9, Y * 9, Z * 9 + sd) * 9, cc = Math.cos(q);
    const pat = cr * sstep(0.5, 0.72, n3(X * 6 + 3, Y * 6 + sd, Z * 6));
    setc(h, b, 0.94 + 0.16 * (fbm(h.x * 9 + sd, h.y * 9, h.z * 9) - 0.5));
    o.paint?.(h, a, Y);
    if (h.fp < 0.004) mulc(h, 1 + (o.weave ?? 0.16) * (n3(h.x * 420, h.y * 420, h.z * 420) - 0.5));
    mulc(h, 1 - 0.34 * am * sstep(0.1, 1, -c) - 0.22 * pat * sstep(0.2, 1, Math.sin(q)));
    // tiếp tuyến quanh thân
    const tx = Math.cos(a), tz = -Math.sin(a), k = -d * am * 0.42 - cc * pat * 0.3;
    h.nx += (F.l[0] * tx + F.f[0] * tz) * k + F.u[0] * cc * pat * 0.26;
    h.ny += (F.l[1] * tx + F.f[1] * tz) * k + F.u[1] * cc * pat * 0.26;
    h.nz += (F.l[2] * tx + F.f[2] * tz) * k + F.u[2] * cc * pat * 0.26;
    const l = Math.hypot(h.nx, h.ny, h.nz) || 1;
    h.nx /= l; h.ny /= l; h.nz /= l;
    h.gl = o.gl ?? 0.05;
    h.gp = 14;
  };
};
/** hoa nhí in trên vải: bông 5 cánh + lá */
export const floral = (cols: number[][], leaf: number[], s = 0.075) => (h: Hit, a: number, y: number) => {
  const U = a * 0.17 + h.x * 0.0, V = y + n3(a * 1.3, 1, 2) * s * 1.7, i0 = Math.floor(U / s), j0 = Math.floor(V / s + (i0 % 2) * 0.5);
  const x = U / s - i0 - 0.5 - (rnd(i0 * 3.1 + j0 * 7.7) - 0.5) * 0.3, z = V / s + (i0 % 2) * 0.5 - j0 - 0.5 - (rnd(i0 * 5.1 + j0 * 2.7) - 0.5) * 0.3;
  const r = Math.hypot(x, z), an = Math.atan2(z, x) + rnd(i0 + j0 * 3) * 6;
  const k = Math.max(0.35, fadeF(h, s * 0.4));
  const lf = Math.hypot(x + 0.26, (z + 0.2) * 2.2);
  mixc(h, leaf, k * 0.85 * (1 - sstep(0.12, 0.17, lf)));
  const pet = 0.24 + 0.075 * Math.cos(an * 5);
  mixc(h, cols[Math.abs(i0 * 7 + j0 * 3) % cols.length], k * (1 - sstep(pet - 0.03, pet + 0.02, r)));
  mixc(h, [204, 168, 70], k * (1 - sstep(0.05, 0.08, r)));
};
export const hairMat = (col: string, o: {fr?: number; gl?: number} = {}): Mat => {
  const b = hx(col), fr = o.fr ?? 240;
  return (h) => {
    const a = Math.atan2(h.lx, h.lz + 0.02), w = n3(h.lx * 24, h.ly * 14, h.lz * 24) * 1.6;
    const s = n3(a * fr * 0.1 + w * 3, h.ly * 9, w) - 0.5;
    setc(h, b, 0.86 + 0.9 * s * Math.max(0.3, fadeF(h, 0.006)) + 0.3 * (n3(h.lx * 40, h.ly * 40, h.lz * 40) - 0.5));
    h.nx += s * 0.5 * Math.cos(a);
    h.nz -= s * 0.5 * Math.sin(a);
    h.gl = o.gl ?? 0.25;
    h.gp = 10;
    h.fz = 0.35;
  };
};
const hand = (S: Scn, w: V3, d0: V3, n0: V3, s: number, curl: number, side: number) => {
  const d = nrm3(d0), r = nrm3(cross3(d, n0)), n = cross3(r, d);
  const P = (x: number, y: number, z: number): V3 => add3(add3(add3(w, r, x * s * side), d, y * s), n, z * s);
  S.ell(P(0, 0.045, 0), [0.0375 * s, 0.05 * s, 0.0155 * s], {l: r, u: d, f: n}, {k: 0.012 * s});
  if (isLite()) {
    S.cap(P(0, 0.08, 0), P(0, 0.15, -0.03 - curl * 0.03), 0.026 * s, 0.014 * s, {k: 0.014 * s});
    return;
  }
  for (let i = 0; i < 4; i++) {
    const x = [-0.028, -0.009, 0.01, 0.028][i], L = [0.07, 0.08, 0.075, 0.058][i], c = curl * (0.9 + i * 0.08);
    const k0 = P(x, 0.084, 0), k1 = P(x * 1.04, 0.084 + L * 0.5 * Math.cos(c * 0.8), -L * 0.5 * Math.sin(c * 0.8)), k2 = P(x * 1.0, 0.084 + L * (0.5 * Math.cos(c * 0.8) + 0.5 * Math.cos(c * 1.9)), -L * (0.5 * Math.sin(c * 0.8) + 0.5 * Math.sin(c * 1.9)));
    S.cap(k0, k1, 0.0082 * s, 0.0073 * s, {k: 0.0035 * s}).cap(k1, k2, 0.0072 * s, 0.0055 * s, {k: 0.0014 * s});
  }
  S.cap(P(-0.03, 0.03, -0.004), P(-0.05, 0.066, -0.016), 0.0112 * s, 0.0086 * s, {k: 0.009 * s}).cap(P(-0.05, 0.066, -0.016), P(-0.048, 0.092, -0.026), 0.0084 * s, 0.0066 * s, {k: 0.002 * s});
};
/** một bàn chân trong chu kỳ bước: trụ (nằm yên trên sàn, trôi lùi so với hông) → lăng (nhấc gót, đưa ra trước). z theo hướng đi, y cổ chân, pit = độ chúc mũi */
export const gait = (ph: number, st: number, sd: number, lf = 0.07): {z: number; y: number; pit: number} => {
  let q = (ph + (sd > 0 ? 0 : Math.PI)) % (2 * Math.PI);
  if (q < 0) q += 2 * Math.PI;
  if (q < Math.PI) {
    const u = q / Math.PI;
    return {z: st * (1 - 2 * u), y: 0.085 + 0.05 * sstep(0.78, 1, u), pit: 26 * sstep(0.74, 1, u) - 10 * (1 - sstep(0, 0.16, u))};
  }
  const u = (q - Math.PI) / Math.PI, e = u - (Math.sin(2 * Math.PI * u) / (2 * Math.PI)) * 0.9;
  return {z: st * (-1 + 2 * e), y: 0.085 + 0.05 * (1 - sstep(0, 0.4, u)) + lf * Math.sin(Math.PI * u), pit: lerp(38, -14, sstep(0.05, 0.85, u))};
};
/** quãng đã đi (m) → pha bước (rad): chân trụ đứng yên tuyệt đối trên sàn */
export const walkAt = (dist: number, st: number) => (dist * Math.PI) / (2 * st);
export type PersonO = {
  p: V3; deg: number; H?: number; f?: number;
  /** pha + nửa sải bước (m); lf = nhấc gót */
  ph?: number; st?: number; lf?: number;
  lean?: number; hunch?: number; tw?: number; roll?: number; crouch?: number;
  hy?: number; hp?: number; ht?: number;
  /** đích bàn tay (thế giới) + độ khum; không có = buông xuôi, vung theo nhịp */
  R?: V3; L?: V3; curl?: number;
  /** tư thế ngã / ngồi / bị kéo: đặt thẳng hông và cổ chân trong thế giới (thứ tự: bên −F.l, bên +F.l); gối tự gập lên trên */
  hipAt?: V3; feet?: [V3, V3]; footPit?: [number, number];
  /** gối đặt thẳng trong thế giới (đã giải động học bên ngoài) */
  knees?: [V3, V3];
  /** 0..1: khối mông – hông đầy của quần nối liền thắt lưng với đùi khi cúi gập (không hở vạt áo) */
  seat?: number;
  /** hướng bàn tay + mu bàn tay (cùng thứ tự), hướng khuỷu trỏ ra */
  handDir?: [V3 | null, V3 | null]; handN?: [V3 | null, V3 | null]; elbow?: V3;
  /** khuỷu bành ra ngoài (mặc định 0,35) */
  elOut?: number; swing?: number; armOut?: number;
  w?: number; belly?: number;
  skin?: Mat; top: (F: Fr, O: V3) => Mat; sleeve?: (F: Fr, O: V3) => Mat; pants?: (F: Fr, O: V3) => Mat; shoe?: string; barefoot?: boolean; beard?: boolean;
  /** cao vạt áo (m so với sàn, theo H=1,72) và độ loe */
  hem?: number; flare?: number; skirt?: boolean; bareLegs?: boolean; thick?: number;
  head: 'bun' | 'scarf' | 'hood' | 'bald' | 'grey' | 'wild' | 'cap' | 'long';
  hair?: string; face?: number; eyes?: number; blank?: boolean; age?: number; mouth?: number;
  cast?: boolean;
  /** không vẽ bàn tay bên −F.l / +F.l (để đặt povHand đủ ngón thay vào) */
  noHand?: [boolean, boolean];
  /** cánh tay trần (áo cộc): thuôn theo bắp tay, không măng-sét */
  bareArm?: boolean;
  /** thay đầu mặc định bằng đầu điêu khắc riêng (gã nhân bản, Max) */
  headFn?: (S: Scn, c: V3, HF: Fr, nb: V3, s: number) => void;
};
export type PersonOut = {head: V3; HF: Fr; chest: V3; UF: Fr; hip: V3; TF: Fr; sh: [V3, V3]; hands: [V3, V3]; s: number; kn: [V3, V3]; an: [V3, V3]; el: [V3, V3]; wr: [V3, V3]};
export const person = (S: Scn, o: PersonO): PersonOut => {
  const s = (o.H ?? 1.72) / 1.72, F = facing(o.deg), ph = o.ph ?? 0, st = o.st ?? 0, wk = st > 0 ? 1 : 0, w = o.w ?? 1, th = o.thick ?? 1;
  const br = Math.sin((o.f ?? 0) * 0.07) * 0.004;
  const bob = wk * -0.05 * Math.pow(Math.min(1.3, st / 0.34), 2) * Math.pow(Math.cos(ph), 2) - (o.crouch ?? 0);
  const G = (x: number, y: number, z: number): V3 => loc(o.p, F, [x * s, y * s, z * s]);
  const hip = o.hipAt ?? G(Math.sin(ph) * 0.018 * wk, 0.962 + bob, 0);
  const TF = turn(F, (o.tw ?? 0) + Math.sin(ph) * 5 * wk, (o.lean ?? 0), (o.roll ?? 0) + Math.cos(ph) * 1.4 * wk);
  const mid = add3(hip, TF.u, 0.21 * s);
  const UF = turn(TF, -Math.sin(ph) * 9 * wk, o.hunch ?? 0, 0);
  const chest = add3(mid, UF.u, (0.2 + br) * s);
  const C = (x: number, y: number, z: number): V3 => loc(chest, UF, [x * s, y * s, z * s]), M = (x: number, y: number, z: number): V3 => loc(mid, TF, [x * s, y * s, z * s]), Hp = (x: number, y: number, z: number): V3 => loc(hip, TF, [x * s, y * s, z * s]);
  const cast = o.cast ?? true, skin = o.skin ?? skinMat('#b08e78');
  const topM = o.top(TF, hip), slM = (o.sleeve ?? o.top)(UF, chest), pantM = o.pants?.(F, G(0, 0.5, 0)) ?? topM;
  // ── chân: trụ (sin đi từ trước ra sau, bàn chân nằm yên trên sàn) → lăng (nhấc gót, gập gối)
  const foot = (sd: number): {a: V3; pit: number} => {
    if (o.feet) return {a: o.feet[sd < 0 ? 0 : 1], pit: o.footPit?.[sd < 0 ? 0 : 1] ?? 0};
    if (!wk) return {a: G(sd * 0.095, 0.085, sd * 0.012), pit: 0};
    let q = (ph + (sd > 0 ? 0 : Math.PI)) % (2 * Math.PI);
    if (q < 0) q += 2 * Math.PI;
    if (q < Math.PI) {
      const u = q / Math.PI;
      return {a: G(sd * 0.085, 0.085 + 0.05 * sstep(0.78, 1, u), 0).map((v, i) => v + F.f[i] * st * (1 - 2 * u)) as V3, pit: 26 * sstep(0.74, 1, u) - 10 * (1 - sstep(0, 0.16, u))};
    }
    const u = (q - Math.PI) / Math.PI, e = u - Math.sin(2 * Math.PI * u) / (2 * Math.PI) * 0.9;
    return {a: G(sd * 0.085, 0.085 + 0.05 * (1 - sstep(0, 0.4, u)) + (o.lf ?? 0.07) * Math.sin(Math.PI * u), 0).map((v, i) => v + F.f[i] * st * (-1 + 2 * e)) as V3, pit: lerp(38, -14, sstep(0.05, 0.85, u))};
  };
  const legs: {kn: V3; an: V3; hj: V3; pit: number}[] = [];
  for (const sd of [-1, 1]) {
    const hj = Hp(sd * 0.088 * w, -0.03, 0), {a, pit} = foot(sd);
    const [kn, an] = o.knees ? [o.knees[sd < 0 ? 0 : 1], a] : ik2(hj, a, 0.435 * s, 0.43 * s, o.feet ? add3(add3([0, 1, 0], F.f, 0.45), F.l, sd * 0.22) : add3(F.f, F.l, sd * 0.08));
    legs.push({kn, an, hj, pit});
  }
  S.grp(o.bareLegs ? skin : pantM, {cast});
  legs.forEach(({kn, an, hj}, i) => {
    const sd = i ? 1 : -1;
    if (o.bareLegs) S.cap(kn, an, 0.052 * s, 0.034 * s, {k: 0.02 * s}).cap(mix3(hj, kn, (o.hem ?? 0.82) <= 0.52 ? 0.82 : 0.5), kn, ((o.hem ?? 0.82) <= 0.52 ? 0.058 : 0.075) * s, 0.054 * s, {k: 0.02 * s}).ell(add3(mix3(kn, an, 0.34), F.f, -0.018 * s), [0.05 * s, 0.09 * s, 0.05 * s], F, {k: 0.03 * s});
    else {
      S.cap(hj, kn, 0.086 * s * th, 0.071 * s * th, {k: 0.045 * s}).cap(kn, add3(an, [0, 0.02 * s, 0]), 0.07 * s * th, 0.064 * s * th, {k: 0.03 * s});
      S.tor(add3(an, [0, 0.012 * s, 0]), 0.05 * s * th, 0.018 * s, F, 1, {k: 0.02 * s}).tor(add3(an, [sd * 0.002, 0.05 * s, 0]), 0.053 * s * th, 0.014 * s, turn(F, 0, 8, sd * 6), 1, {k: 0.016 * s});
    }
  });
  if (!o.bareLegs) S.cap(Hp(-0.07 * w, 0.02, 0), Hp(0.07 * w, 0.02, 0), 0.094 * s * th, 0.094 * s * th, {k: 0.05 * s});
  if (!o.bareLegs && (o.seat ?? 0) > 0) {
    // cạp quần phủ kín dưới gấu áo → mông → mặt sau đùi: một khối liên tục
    const q = o.seat!;
    S.cap(Hp(-0.062 * w, 0.05, -0.004), Hp(0.062 * w, 0.05, -0.004), 0.109 * s * th, 0.109 * s * th, {k: 0.06 * s});
    legs.forEach(({kn, hj}, i) => {
      const sd = i ? 1 : -1;
      S.ell(Hp(sd * 0.07 * w, -0.028, -0.034 * q), [0.09 * s * th, 0.106 * s * th, 0.09 * s * th], TF, {k: 0.06 * s}).cap(Hp(sd * 0.074 * w, -0.04, -0.022 * q), mix3(hj, kn, 0.55), 0.1 * s * th, 0.081 * s * th, {k: 0.06 * s});
    });
  }
  // giày
  S.grp(o.barefoot ? skin : plainMat(o.shoe ?? '#17130f', 0.55, 20, {n: 0.4, fr: 40}), {cast});
  legs.forEach(({an, pit}, i) => {
    const sd = i ? 1 : -1, SF = turn(F, 0, pit, 0), YF = turn(SF, sd * -7 * 0, 0, 0);
    const Q = (x: number, y: number, z: number): V3 => loc(an, YF, [x * s, y * s, z * s]);
    S.ell(Q(0, -0.03, -0.012), [0.041 * s, 0.05 * s, 0.056 * s], YF, {k: 0.03 * s}).ell(Q(0, -0.05, 0.075), [0.046 * s, 0.034 * s, 0.1 * s], YF, {k: 0.03 * s}).box(Q(0, -0.076, 0.045), [0.043 * s, 0.009 * s, 0.125 * s], 0.008 * s, YF, {k: 0.008 * s});
  });
  // ── thân áo: 2 nang song song hoà nhau (tiết diện bầu dục), vạt cắt phẳng
  const hem = o.hem ?? 0.82, fl = o.flare ?? 1, bl = o.belly ?? 0;
  S.grp(topM, {cast});
  for (const sd of [-1, 1]) {
    S.cap(C(sd * 0.082 * w, 0.075, -0.012), M(sd * 0.066 * w, 0.02, 0), 0.108 * s * th, 0.102 * s * th, {k: 0.09 * s});
    S.cap(C(sd * 0.03 * w, 0.17, -0.02), C(sd * 0.17 * w, 0.112, -0.012), 0.056 * s * th, 0.062 * s * th, {k: 0.06 * s});
    const hy = (hem - 0.962) - 0.14 * fl, r1 = lerp(0.112, 0.115 + 0.19 * (0.962 - hem), clamp(fl));
    S.cap(M(sd * 0.066 * w, 0.02, 0), Hp(sd * (0.07 + 0.04 * (0.962 - hem) * fl) * w, hy, -Math.sin(ph) * 0), 0.103 * s * th, r1 * s * th * (o.skirt ? 1.08 : 1), {k: 0.08 * s});
  }
  if (bl > 0) S.ell(M(0, -0.06, 0.045), [0.15 * w * s, 0.17 * s, 0.12 * s * bl], TF, {k: 0.09 * s});
  // vạt quét theo gối khi đi
  if (wk && hem < 0.7) legs.forEach(({kn}, i) => S.cap(Hp((i ? 1 : -1) * 0.07, -0.05, 0), add3(kn, F.f, 0.02 * s), 0.11 * s * th, 0.1 * s * th, {k: 0.09 * s}));
  const hc = Hp(0, hem - 0.962 - 0.35, 0);
  S.box(hc, [0.6 * s, 0.35 * s, 0.6 * s], 0.004, turn(TF, 0, 0, 0), {cut: true, k: 0.006 * s});
  // ── tay (đích R/L tự gán cho bên gần nhất nên không bao giờ bắt chéo tay)
  const lat = (q: V3) => (q[0] - o.p[0]) * F.l[0] + (q[2] - o.p[2]) * F.l[2];
  const swap = o.R && o.L ? lat(o.R) < lat(o.L) : o.R ? lat(o.R) < 0 : o.L ? lat(o.L) > 0 : false;
  const TR = swap ? o.L : o.R, TL = swap ? o.R : o.L;
  const sh: V3[] = [], hands: V3[] = [];
  const arms = [-1, 1].map((sd) => {
    const a = C(sd * 0.183 * w * lerp(1, th, 0.5), 0.092, -0.012), T = sd < 0 ? TL : TR;
    const sw = Math.sin(ph + (sd > 0 ? Math.PI / 2 * 0 + Math.PI : 0) + Math.PI / 2) * (o.swing ?? 1) * wk * Math.min(1, st / 0.32);
    const t = T ?? add3(add3(add3(add3(a, [0, -1, 0], 0.535 * s), F.l, sd * (0.035 + (o.armOut ?? 0) + 0.02 * th) * s), F.f, (0.035 + sw * 0.19) * s), [0, 1, 0], Math.abs(sw) * 0.05 * s);
    const [el, wr] = ik2(a, t, 0.285 * s, 0.262 * s, o.elbow ? add3(o.elbow, F.l, sd * 0.18) : add3(add3(mul3(F.f, -1), F.l, sd * (o.elOut ?? 0.35)), [0, T ? -0.6 : 0, 0]));
    sh.push(a);
    hands.push(wr);
    return {a, el, wr, sd};
  });
  S.grp(slM, {cast});
  if (o.bareArm) for (const {a, el, wr} of arms) S.cap(a, el, 0.052 * s * th, 0.041 * s * th, {k: 0.03 * s}).cap(el, mix3(el, wr, 0.35), 0.041 * s * th, 0.0405 * s * th, {k: 0.02 * s}).cap(mix3(el, wr, 0.35), wr, 0.0405 * s * th, 0.0265 * s * th, {k: 0.02 * s});
  else for (const {a, el, wr} of arms) S.cap(a, el, 0.064 * s * th, 0.052 * s * th, {k: 0.03 * s}).cap(el, mix3(el, wr, 0.93), 0.052 * s * th, 0.041 * s * th, {k: 0.022 * s}).tor(mix3(el, wr, 0.9), 0.031 * s * th, 0.013 * s, frmU(nrm3(sub3(wr, el)), F.f), 1, {k: 0.012 * s});
  S.grp(skin, {cast});
  for (const {el, wr, sd} of arms) {
    const hi = sd < 0 ? 0 : 1, d = o.handDir?.[hi] ?? nrm3(add3(nrm3(sub3(wr, el)), [0, -1, 0], (sd < 0 ? TL : TR) ? 0 : 0.4));
    S.cap(mix3(el, wr, 0.85), wr, 0.028 * s, 0.026 * s, {k: 0.012 * s});
    if (!o.noHand?.[hi]) hand(S, wr, d, o.handN?.[hi] ?? mul3(F.l, sd), s, o.curl ?? 0.42, sd);
  }
  // ── đầu
  const HF = turn(UF, o.hy ?? 0, -(o.hunch ?? 0) * 0.7 - (o.lean ?? 0) * 0.6 + (o.hp ?? 0), o.ht ?? 0);
  const nb = C(0, 0.175, -0.018), head = add3(add3(nb, nrm3(add3(HF.u, UF.u)), 0.155 * s), HF.f, 0.022 * s);
  if (o.headFn) o.headFn(S, head, HF, nb, s);
  else headOf(S, head, HF, nb, s, o, skin, cast);
  return {head, HF, chest, UF, hip, TF, sh: [sh[0], sh[1]], hands: swap ? [hands[1], hands[0]] : [hands[0], hands[1]], s, kn: [legs[0].kn, legs[1].kn], an: [legs[0].an, legs[1].an], el: [arms[0].el, arms[1].el], wr: [arms[0].wr, arms[1].wr]};
};
const frmU = (u: V3, f: V3): Fr => {
  const l = nrm3(cross3(u, f));
  return {l, u, f: cross3(l, u)};
};
const headOf = (S: Scn, c: V3, HF: Fr, nb: V3, s: number, o: PersonO, skin: Mat, cast: boolean) => {
  const T = (x: number, y: number, z: number): V3 => loc(c, HF, [x * s, y * s, z * s]);
  const age = o.age ?? 0.4, mo = o.mouth ?? 0;
  const fm: Mat = (h) => {
    skin(h);
    const X = h.lx / s, Y = h.ly / s, Z = h.lz / s;
    if (Z > 0.03) {
      const dt = Math.max(0.2, fadeF(h, 0.006));
      // quầng mắt, nếp mũi má, vệt nhăn trán và đuôi mắt
      for (const d of [-1, 1]) {
        mulc(h, 1 - (0.2 + 0.24 * age) * Math.exp(-(Math.pow((X - d * 0.031) / 0.02, 2) + Math.pow((Y - 0.004) / 0.014, 2))));
        mulc(h, 1 - 0.42 * age * dt * (1 - sstep(0.0012, 0.0045, Math.abs(X * d - (0.018 + (-0.018 - Y) * 0.42)))) * sstep(-0.066, -0.05, Y) * sstep(-0.014, -0.026, Y));
      }
      mulc(h, 1 - 0.3 * age * dt * sstep(0.7, 1, Math.sin(Y * 560 + n3(X * 30, 2, 3) * 3)) * sstep(0.038, 0.05, Y) * sstep(0.085, 0.07, Y));
      if (!o.blank) mixc(h, [118, 62, 56], 0.55 * (1 - sstep(0.005, 0.0095, Math.abs(Y + 0.055))) * (1 - sstep(0.016, 0.026, Math.abs(X))));
    }
    if (h.tag === 5) setc(h, [22, 8, 8]);
    if (h.tag === 6) mulc(h, 0.4);
  };
  S.grp(fm, {o: c, F: HF, cast});
  S.cap(nb, T(0, -0.055, -0.018), 0.054 * s, 0.05 * s, {k: 0.03 * s});
  S.ell(T(0, 0.03, -0.012), [0.076 * s, 0.088 * s, 0.096 * s], HF, {k: 0.03 * s}).ell(T(0, -0.035, 0.022), [0.058 * s, 0.062 * s, 0.062 * s], HF, {k: 0.035 * s}).ell(T(0, -0.082, 0.05), [0.024 * s, 0.017 * s, 0.022 * s], HF, {k: 0.025 * s});
  if (o.blank) {
    S.ell(T(0, -0.015, 0.05), [0.05 * s, 0.075 * s, 0.045 * s], HF, {k: 0.04 * s});
    return;
  }
  for (const d of [-1, 1]) {
    S.ell(T(d * 0.031, 0.007, 0.087), [0.0165 * s, 0.0105 * s, 0.014 * s], HF, {cut: true, k: 0.012 * s});
    S.cap(T(d * 0.013, 0.026, 0.083), T(d * 0.05, 0.026, 0.066), 0.0085 * s, 0.0075 * s, {k: 0.014 * s}).ell(T(d * 0.045, -0.018, 0.062), [0.02 * s, 0.016 * s, 0.018 * s], HF, {k: 0.022 * s});
    S.ell(T(d * 0.077, 0.0, -0.01), [0.0085 * s, 0.031 * s, 0.019 * s], turn(HF, -d * 18, -10, 0), {k: 0.006 * s}).ell(T(d * 0.084, 0.002, -0.003), [0.004 * s, 0.018 * s, 0.009 * s], HF, {cut: true, k: 0.005 * s, tag: 6});
  }
  S.cap(T(0, 0.016, 0.086), T(0, -0.021, 0.103), 0.0095 * s, 0.0115 * s, {k: 0.011 * s});
  for (const d of [-1, 1]) S.ell(T(d * 0.0105, -0.025, 0.094), [0.0075 * s, 0.0065 * s, 0.0085 * s], HF, {k: 0.007 * s});
  S.cap(T(-0.017, -0.05, 0.079), T(0.017, -0.05, 0.079), 0.0075 * s, 0.0075 * s, {k: 0.01 * s}).cap(T(-0.015, -0.062, 0.076), T(0.015, -0.062, 0.076), 0.008 * s, 0.008 * s, {k: 0.01 * s});
  S.cap(T(-0.023, -0.0555 - mo * 0.006, 0.088), T(0.023, -0.0555 - mo * 0.006, 0.088), (0.0022 + mo * 0.011) * s, (0.0022 + mo * 0.011) * s, {cut: true, k: (0.0012 + mo * 0.003) * s, tag: 5});
  // mắt
  const ey = o.eyes ?? 0;
  S.grp((h) => {
    const X = Math.abs(h.lx / s) - 0.031, Y = h.ly / s - 0.007, r = Math.hypot(X, Y);
    setc(h, [176, 168, 154]);
    mixc(h, [70, 74, 72], 1 - sstep(0.0052, 0.0062, r));
    mixc(h, [10, 9, 9], 1 - sstep(0.0022, 0.003, r));
    mulc(h, 1 - 0.55 * sstep(0.002, 0.008, Y));
    if (ey) { mixc(h, [240, 240, 226], ey); h.em = ey * 0.9; }
    h.gl = 1.1;
    h.gp = 40;
  }, {o: c, F: HF, cast: false});
  for (const d of [-1, 1]) S.ell(T(d * 0.031, 0.007, 0.0745), 0.0122 * s);
  S.grp(fm, {o: c, F: HF, cast: false});
  for (const d of [-1, 1]) S.cap(T(d * 0.0195, 0.0145, 0.083), T(d * 0.043, 0.0135, 0.0785), 0.0046 * s, 0.0044 * s).cap(T(d * 0.021, -0.0015, 0.0835), T(d * 0.042, -0.001, 0.079), 0.0034 * s, 0.0032 * s);

  /* ── tóc / khăn / mũ ── */
  const hc = o.hair ?? '#3a2c22';
  if (o.head === 'bald') return;
  if (o.head === 'scarf') {
    const m = cloth('#86847c', HF, c, {n: 7, amp: 0.75, cr: 0.9, seed: 3, paint: floral([[104, 38, 40], [70, 76, 92]], [70, 72, 56], 0.034)});
    S.grp(m, {o: c, F: HF, cast});
    S.ell(T(0, 0.028, -0.02), [0.09 * s, 0.1 * s, 0.108 * s], HF, {k: 0.03 * s}).ell(T(0, -0.055, -0.02), [0.082 * s, 0.075 * s, 0.085 * s], HF, {k: 0.04 * s});
    S.chain([T(0, -0.02, -0.11), T(0, -0.1, -0.118), T(0, -0.19, -0.1)], [0.055 * s, 0.05 * s, 0.012 * s], {k: 0.05 * s});
    S.ell(T(0, -0.018, 0.085), [0.052 * s, 0.078 * s, 0.075 * s], HF, {cut: true, k: 0.012 * s});
    S.cap(T(-0.05, -0.095, 0.03), T(0, -0.118, 0.05), 0.016 * s, 0.02 * s, {k: 0.02 * s}).cap(T(0.05, -0.095, 0.03), T(0, -0.118, 0.05), 0.016 * s, 0.02 * s, {k: 0.02 * s});
    return;
  }
  if (o.head === 'hood') {
    S.grp((o.sleeve ?? o.top)(HF, c), {o: c, F: HF, cast});
    S.ell(T(0, 0.03, -0.022), [0.1 * s, 0.112 * s, 0.118 * s], HF, {k: 0.03 * s}).cap(T(0, -0.06, -0.03), T(0, -0.16, -0.05), 0.092 * s, 0.11 * s, {k: 0.06 * s}).ell(T(0, 0.09, -0.09), [0.04 * s, 0.045 * s, 0.05 * s], HF, {k: 0.05 * s});
    S.ell(T(0, -0.01, 0.1), [0.06 * s, 0.088 * s, 0.08 * s], HF, {cut: true, k: 0.014 * s});
    return;
  }
  S.grp(hairMat(hc, {gl: o.head === 'long' ? 0.5 : 0.22}), {o: c, F: HF, cast, dz: isLite() ? undefined : (x, y, z) => (o.head === 'wild' || o.head === 'grey' ? -0.006 : -0.003) * n3(x * 90, y * 40, z * 90), dzA: 0.007});
  const up = o.head === 'wild' ? 1.12 : 1;
  S.ell(T(0, 0.04, -0.022), [0.084 * s * up, 0.087 * s * up, 0.099 * s * up], HF, {k: 0.02 * s}).ell(T(0, -0.01, -0.055), [0.076 * s, 0.075 * s, 0.062 * s], HF, {k: 0.03 * s});
  if (o.head === 'long') {
    S.chain([T(0, 0.02, -0.075), T(0.0, -0.12, -0.095), T(0.0, -0.32, -0.085)], [0.07 * s, 0.066 * s, 0.03 * s], {k: 0.04 * s});
    for (const d of [-1, 1]) S.chain([T(d * 0.066, 0.04, 0.02), T(d * 0.083, -0.07, 0.0), T(d * 0.08, -0.26, 0.0)], [0.026 * s, 0.024 * s, 0.01 * s], {k: 0.02 * s});
  }
  if (o.head === 'wild') for (let i = 0; i < (isLite() ? 8 : 26); i++) {
    const a = rnd(i * 3.3) * 6.28, e = rnd(i * 5.7) * 1.2 - 0.1, b = T(Math.sin(a) * 0.075 * Math.cos(e), 0.04 + 0.075 * Math.sin(e), -0.03 + Math.cos(a) * 0.08 * Math.cos(e) - 0.01);
    if (Math.cos(a) * Math.cos(e) < 0.5) S.chain([b, add3(add3(b, nrm3(sub3(b, c)), 0.02 * s), HF.u, -0.004 * s), add3(add3(b, nrm3(sub3(b, c)), 0.03 * s), HF.u, -0.026 * s)], [0.013 * s, 0.009 * s, 0.002 * s], {k: 0.01 * s});
  }
  if (o.head === 'bun') S.ell(T(0, 0.05, -0.125), [0.042 * s, 0.04 * s, 0.034 * s], HF, {k: 0.012 * s});
  if (o.beard) S.ell(T(0, -0.088, 0.052), [0.05 * s, 0.045 * s, 0.042 * s], HF, {k: 0.02 * s}).ell(T(0, -0.13, 0.05), [0.034 * s, 0.045 * s, 0.026 * s], HF, {k: 0.03 * s});
  if (o.head === 'grey') for (const d of [-1, 1]) S.cap(T(d * 0.074, 0.02, -0.01), T(d * 0.076, -0.025, -0.02), 0.016 * s, 0.01 * s, {k: 0.014 * s});
  // đường chân tóc trước trán
  S.ell(T(0, -0.006, 0.088), [(o.head === 'bun' ? 0.071 : 0.063) * s, (o.head === 'bun' ? 0.088 : 0.077) * s, (o.head === 'bun' ? 0.078 : 0.064) * s], HF, {cut: true, k: 0.01 * s});
  if (o.head === 'cap') {
    S.grp(cloth('#232c30', HF, c, {n: 6, amp: 0.2, cr: 0.2}), {o: c, F: HF, cast});
    S.cyl(T(0, 0.055, -0.012), 0.045 * s, 0.092 * s, 0.09 * s, HF, 0.01 * s, {k: 0.01 * s}).cyl(T(0, 0.096, -0.004), 0.03 * s, 0.092 * s, 0.112 * s, turn(HF, 0, -7, 0), 0.012 * s, {k: 0.014 * s});
    S.grp(plainMat('#0d0e0f', 1.1, 24), {cast: false}).ell(T(0, 0.054, 0.085), [0.07 * s, 0.006 * s, 0.05 * s], turn(HF, 0, 16, 0));
  }
};
export const M_ = (c: string, o: ClothO = {}) => (F: Fr, O: V3) => cloth(c, F, O, o);
export {frmU, hand as midHand};
