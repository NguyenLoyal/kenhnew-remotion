/** TẬP #4 · ĐẠO CỤ CẬN CẢNH: tờ giấy cong thật (in chữ bám theo độ cong), điện thoại trên thảm, micro thu podcast, bàn hồ sơ, khối tiền phạt.
 *  Mỗi đạo cụ gồm phần dựng tia (hàm nhận Scn) và phần dán nội dung (component dùng trong `over`). */
import React from 'react';
import {ID, add3, axisU, clamp, cross3, f1, f2, lerp, mix3, mul3, nrm3, sub3, turn, type Fr, type HCam, type L3D, type V3} from '../core/CoreEng';
import {bump, emitMat, fadeF, fbm, mixc, mulc, n3, plainMat, setc, sstep, type Mat, type Scn} from '../core/CoreRay';
import {joinery, satin} from '../core/CineKit';
import {povHand, restOn, sleeve, type HandO} from '../core/CoreBody';
import {matteSkin} from '../core/FaceSculpt';
import {C4, DATA, DISP, HM, M, OnFace, Stage, Warp, face, faceQuad, glowMat, yawFr, type StageP} from './Ep04Assets';
import {rollaboard} from './Ep04Gate';

/* ═════════════ TỜ GIẤY CONG ═════════════ */
/** tấm giấy khổ w×h, tâm c, trục phải R, trục xuống D (khi phẳng), cong quanh trục R với tổng góc `bend` độ, chia n dải phẳng */
export type Sheet = {id: string; w: number; h: number; n: number; /** tờ nằm trên bàn: lõi đổ bóng lùi sâu hơn để mặt in luôn thắng tia */ flat?: boolean; arch?: number; strips: {O: V3; U: V3; V: V3; n: V3}[]};
export const sheet = (id: string, c: V3, R0: V3, D0: V3, w: number, h: number, bend = 26, n = 7, o: {/** góc gập thêm của từng dải (độ): dương = mép trên ngả ra xa, âm = mép dưới rủ xuống */ add?: number[]; /** tờ giấy vồng theo bề ngang: bóng mềm hai bên và mép trên, dưới lượn cong */ arch?: number} = {}): Sheet => {
  const R = nrm3(R0), D = nrm3(sub3(D0, mul3(R, D0[0] * R[0] + D0[1] * R[1] + D0[2] * R[2]))), N = cross3(R, D), b = (bend * Math.PI) / 180, st = h / n, dir = (a: number): V3 => add3(mul3(D, Math.cos(a)), N, Math.sin(a));
  const pts: V3[] = [[0, 0, 0]]; for (let i = 0; i < n; i++) pts.push(add3(pts[i], dir(((i + 0.5) / n - 0.5) * b + ((o.add?.[i] ?? 0) * Math.PI) / 180), st));
  const m = mix3(pts[Math.floor(n / 2)], pts[Math.ceil(n / 2)], 0.5), at = (i: number): V3 => add3(add3(c, sub3(pts[i], m)), R, -w / 2);
  return {id, w, h, n, arch: o.arch, strips: Array.from({length: n}, (_, i) => { const V = sub3(at(i + 1), at(i)); return {O: at(i), U: mul3(R, w), V, n: nrm3(cross3(R, V))}; })};
};
/** điểm trên mặt giấy (u, v 0..1) và pháp tuyến mặt trước */
export const sheetAt = (s: Sheet, u: number, v: number): {p: V3; n: V3; r: V3; d: V3} => { const q = clamp(v) * s.n, i = Math.min(s.n - 1, Math.floor(q)), k = s.strips[i]; return {p: add3(add3(k.O, k.U, u), k.V, q - i), n: k.n, r: nrm3(k.U), d: nrm3(k.V)}; };
const PAPER: Mat = (h) => { setc(h, [212, 207, 194], 0.97 + 0.07 * (n3(h.x * 90, h.y * 90, h.z * 90) - 0.5)); h.gk = 0.018; h.ss = 0.25; };
/** nét cong của mép trên / mép dưới khi giấy vồng: phần thụt vào tính theo bề cao một dải */
const arc2 = (a: number, u: number) => a * 0.13 * (1 - 4 * (u - 0.5) * (u - 0.5));
export const sheetGeo = (S: Scn, s: Sheet) => {
  const A = s.arch ?? 0, last = s.n - 1; S.grp(PAPER, {o: s.strips[0].O});
  s.strips.forEach((k, i) => { const l = nrm3(k.U), u = nrm3(k.V), F: Fr = {l, u, f: cross3(l, u)}, e = A && (i === 0 || i === last) ? 0.16 * A : 0; S.box(add3(add3(add3(k.O, k.U, 0.5), k.V, 0.5 + (i === 0 ? e / 2 : -e / 2)), k.n, s.flat ? -0.0022 : -0.0008), [s.w / 2 - (s.flat ? 0.0012 : 0), (s.h / s.n / 2) * (1 - e) + 0.0003, s.flat ? 0.0007 : 0.0004], 0.0002, F); });
  s.strips.forEach((k, i) => {
    // pháp tuyến nối mượt giữa các dải + vồng ngang: mặt giấy chuyển sáng liên tục, không lộ từng khúc gập
    const P = s.strips[Math.max(0, i - 1)].n, Q = s.strips[Math.min(last, i + 1)].n, r = nrm3(k.U), mat: Mat = s.flat ? PAPER : (h) => { PAPER(h); const t = h.v - 0.5, B = t < 0 ? P : Q, a = Math.abs(t), x = (h.u - 0.5) * 2, g = A * (0.34 * x + 0.3 * x * x * x), N: V3 = [k.n[0] + (B[0] - k.n[0]) * a + r[0] * g, k.n[1] + (B[1] - k.n[1]) * a + r[1] * g, k.n[2] + (B[2] - k.n[2]) * a + r[2] * g], L = Math.hypot(...N); h.nx = N[0] / L; h.ny = N[1] / L; h.nz = N[2] / L; };
    S.quad(k.O, k.U, k.V, k.n, mat, {id: `${s.id}${i}`, ao: false, hole: A ? (u, v) => (i === 0 && v < arc2(A, u)) || (i === last && v > 1 - A * 0.52 * (u - 0.5) * (u - 0.5)) : undefined});
  });
};
/** mảng mực trong (thanh dòng chữ, bút dạ quang): vẽ ĐẶC ở lớp riêng rồi mới hạ độ đậm cả lớp, nên chỗ các mảnh giấy giáp nhau không lộ đường chỉ */
const TintPass = React.createContext<'ink' | 'bar' | 'hi'>('ink');
export const Tint: React.FC<{t: 'bar' | 'hi'; children: React.ReactNode}> = ({t, children}) => (React.useContext(TintPass) === t ? <g visibility="visible">{children}</g> : null);
/** nội dung khổ W×H in lên tờ giấy cong: trả về các lớp over theo từng dải. hi = độ đậm của bút dạ quang */
export const sheetOver = (c: HCam, s: Sheet, W: number, H: number, art: React.ReactNode, hi = 0.42): Record<string, React.ReactNode> => Object.fromEntries(s.strips.map((k, i) => [`${s.id}${i}`, <React.Fragment key={i}>{([['bar', 0.58], ['hi', hi], ['ink', 1]] as const).map(([t, a]) => <TintPass.Provider key={t} value={t}><g opacity={a}><Warp c={c} O={k.O} U={k.U} V={k.V} w={W} h={H / s.n} nx={2} ny={1}><g transform={`translate(0 ${f2((-i * H) / s.n)})`} visibility={t === 'ink' ? undefined : 'hidden'}>{art}</g></Warp></g></TintPass.Provider>)}</React.Fragment>]));

/** Chỉ vẽ MỰC, không vẽ nền: màu giấy, bóng tay, độ cong do tia dựng nên tờ giấy luôn ăn sáng thật.
 *  Mỗi hàng nằm gọn trong MỘT dải giấy (388 / 7), không chữ nào vắt qua mép gấp nên không bị cắt nét.
 *  Danh sách tổ bay: hàng [vai trò, trạng thái]. Tên thay bằng thanh mờ vì đây là hình minh hoạ, không bịa tên người */
export const CrewList: React.FC<{hot?: number; rows?: [string, string][]; title?: string; hit?: number}> = ({hot = 0, hit = 3, title = 'CREW LIST', rows = [['CAPTAIN', 'ON BOARD'], ['FIRST OFFICER', 'ON BOARD'], ['FLIGHT ATTENDANT 1', 'ON BOARD'], ['FLIGHT ATTENDANT 2', 'ON BOARD'], ['FLIGHT ATTENDANT 3', 'ON BOARD']]}) => (
  <g>
    <text x={22} y={31} fontFamily={DISP} fontSize={24} fontWeight={700} letterSpacing={1.6} fill="#20242C">{title}</text><text x={278} y={31} textAnchor="end" fontFamily={DATA} fontSize={9.5} fill="#5A5C60">DEC 25</text><path d="M22 38H278" stroke="#20242C" strokeWidth={1.6} />
    <text x={22} y={51} fontFamily={DATA} fontSize={9.5} fill="#5A5C60">TO PHOENIX</text>
    {rows.map(([a, b], i) => { const y = (388 / 7) * (i + 1) + 5, h = i === hit ? hot : 0; return <g key={i}>{h > 0.01 && <Tint t="hi"><rect x={16} y={y} width={f1(268 * h)} height={40} fill={C4.box} /></Tint>}<path d={`M22 ${y + 40}H278`} stroke="#A9A496" strokeWidth={0.8} /><text x={22} y={y + 16} fontFamily={DISP} fontSize={12.5} fontWeight={600} letterSpacing={0.8} fill="#4A4C52">{a}</text><Tint t="bar"><rect x={22} y={y + 22} width={[96, 112, 88, 104, 92][i % 5]} height={9} fill="#6E6F73" /></Tint><text x={276} y={y + 27} textAnchor="end" fontFamily={DISP} fontSize={15} fontWeight={700} letterSpacing={0.5} fill={h > 0.5 ? '#B53A00' : '#2E5E46'}>{b}</text>{h > 0.02 && <path d={`M196 ${y + 22}H${f1(196 + 82 * h)}`} stroke={C4.box} strokeWidth={2.6} />}</g>; })}
    <Tint t="bar">{[0, 1, 2, 3].map((i) => <rect key={i} x={22} y={341 + i * 11} width={[240, 210, 232, 120][i]} height={3.6} fill="#8C8A84" />)}</Tint>
  </g>
);

/* ═════════════ ĐIỆN THOẠI TRÊN THẢM ═════════════ */
export const PH = {w: 0.0735, h: 0.152, t: 0.0082};
/** điện thoại nằm ngửa: khung kim loại mờ, mặt kính đen, cụm nút cạnh; yaw = hướng đầu máy. Trả mặt màn hình */
export const phoneFace = (p: V3, yaw: number): Face4 => { const F = yawFr(yaw); return face('phone', add3(p, [0, PH.t + 0.0011, 0]), F.l, mul3(F.f, -1), [0, 1, 0], PH.w - 0.006, PH.h - 0.006); };
type Face4 = ReturnType<typeof face>;
export const phone = (S: Scn, p: V3, yaw: number, k = 1) => {
  const F = yawFr(yaw), c = add3(p, [0, PH.t / 2, 0]);
  S.grp(satin('#5F666F', 0.34), {o: c, F}); S.box(c, [PH.w / 2, PH.t / 2, PH.h / 2], 0.0038, F).box(add3(c, F.l, -PH.w / 2 - 0.0002), [0.0008, 0.0014, 0.009], 0.0006, F).box(add3(add3(c, F.l, PH.w / 2 + 0.0002), F.f, 0.03), [0.0008, 0.0014, 0.006], 0.0006, F);
  S.grp(plainMat('#07090D', 0.5, 60), {o: c, F}); S.box(add3(c, [0, PH.t / 2 - 0.0009, 0]), [PH.w / 2 - 0.0014, 0.001, PH.h / 2 - 0.0014], 0.0008, F);
  faceQuad(S, phoneFace(p, yaw), glowMat([12, 18, 28], k));
};
/** màn hình cuộc gọi đang chờ. h = số giờ (thập phân) */
export const HoldScreen: React.FC<{hours: number; f: number; hot?: number; k?: number}> = ({hours, f, hot = 0, k = 1}) => {
  const s = Math.max(0, Math.floor(hours * 3600)), p2 = (n: number) => String(n).padStart(2, '0'), t = `${p2(Math.floor(s / 3600))}:${p2(Math.floor(s / 60) % 60)}:${p2(s % 60)}`;
  return (
    <g opacity={f2(k)}>
      <rect width={150} height={324} fill="#0C1420" /><rect width={150} height={324} fill={C4.box} opacity={f2(0.1 * hot)} />
      <rect x={52} y={8} width={46} height={11} rx={5.5} fill="#04060A" /><text x={14} y={17} fontFamily={DISP} fontSize={9} fontWeight={600} fill="#B9C4D4">LTE</text><rect x={122} y={10} width={16} height={7.4} rx={1.8} fill="none" stroke="#B9C4D4" strokeWidth={0.8} /><rect x={123.4} y={11.4} width={4} height={4.6} fill={C4.box} />
      <text x={75} y={58} textAnchor="middle" fontFamily={DISP} fontSize={19} fontWeight={600} letterSpacing={0.6} fill="#F3F6FA">CREW SCHEDULING</text><text x={75} y={75} textAnchor="middle" fontFamily={DISP} fontSize={12} fontWeight={500} letterSpacing={1.4} fill="#93A3BB">DALLAS</text>
      <g transform="translate(75 116)">{[0, 1, 2].map((i) => { const q = ((f * 0.02 + i / 3) % 1); return <circle key={i} r={f1(9 + 20 * q)} fill="none" stroke={hot > 0.5 ? C4.box : '#6C86AC'} strokeWidth={1.2} opacity={f2(0.7 * (1 - q))} />; })}<circle r={12} fill={hot > 0.5 ? C4.box : '#2A3C58'} /><rect x={-4.4} y={-5} width={3} height={10} fill="#F3F6FA" /><rect x={1.4} y={-5} width={3} height={10} fill="#F3F6FA" /></g>
      <text x={75} y={168} textAnchor="middle" fontFamily={DISP} fontSize={13} fontWeight={600} letterSpacing={2.6} fill="#93A3BB">ON HOLD</text>
      <text x={75} y={196} textAnchor="middle" fontFamily={DATA} fontSize={23} fontWeight={700} fill={hot > 0.5 ? '#FF8A47' : '#F3F6FA'}><HM t={t} /></text>
      {[['MUTE', 30, 232], ['KEYPAD', 75, 232], ['SPEAKER', 120, 232]].map(([n, x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><circle r={13} fill={i === 2 ? '#DCE4EE' : '#1D2A3E'} />{i === 0 ? <path d="M0 -6v6M-4 -1a4 4 0 0 0 8 0M0 4v3" stroke="#DCE4EE" strokeWidth={1.6} fill="none" /> : i === 1 ? <g fill="#DCE4EE">{[-4, 0, 4].map((a) => [-4, 0, 4].map((b) => <circle key={`${a}${b}`} cx={a} cy={b} r={1.2} />))}</g> : <path d="M-6 -2h3l4 -4v12l-4 -4h-3zM4 -3a4 4 0 0 1 0 6" fill="#0C1420" stroke="#0C1420" strokeWidth={0.8} />}<text y={23} textAnchor="middle" fontFamily={DISP} fontSize={8.4} fontWeight={500} fill="#93A3BB">{n}</text></g>)}
      <circle cx={75} cy={290} r={15} fill="#D2372B" /><path d="M-7 1.6C-3 -2.4 3 -2.4 7 1.6L5.4 4.4L2.6 3V0.6C1 0 -1 0 -2.6 0.6V3L-5.4 4.4Z" transform="translate(75 289)" fill="#FFFFFF" />
    </g>
  );
};
export const OnPhone: React.FC<{c: HCam; p: V3; yaw: number; children: React.ReactNode}> = ({c, p, yaw, children}) => <OnFace c={c} F={phoneFace(p, yaw)} w={150} h={324} nx={2} ny={4}>{children}</OnFace>;
/** thảm phòng chờ / khách sạn: vòng sợi, hoạ tiết lá lớn hai sắc, sờn lối đi */
const CARPET: Mat = (h) => {
  const a = fbm(h.x * 2.6 + 3, 1, h.z * 2.6), b = Math.sin(h.x * 26 + 4 * a) * Math.cos(h.z * 22 - 3 * a), k = fadeF(h, 0.0035);
  setc(h, [58, 64, 82], 0.9 + 0.3 * (n3(h.x * 330, 1, h.z * 330) - 0.5) * k + 0.16 * (a - 0.5));
  mixc(h, [88, 80, 72], 0.5 * sstep(0.25, 0.5, b)); mixc(h, [38, 44, 60], 0.5 * sstep(-0.35, -0.6, b));
  mulc(h, 1 - 0.36 * k * sstep(0.55, 0.85, n3(h.x * 520, 3, h.z * 260)));
  bump(h, 420, 0.5); bump(h, 120, 0.3); h.gk = 0.12; h.fz = 0.35;
};
export const PHP: V3 = [0, 0.004, 0];
/** đường cong mượt qua các điểm (dây sạc, dây đeo thẻ), không chìm dưới thảm */
const curve = (B: V3[], n = 7): V3[] => { const P: V3[] = []; for (let i = 0; i + 1 < B.length; i++) for (let j = 0; j < n; j++) { const t = j / n, p0 = B[Math.max(0, i - 1)], p1 = B[i], p2 = B[i + 1], p3 = B[Math.min(B.length - 1, i + 2)], cr = (k: 0 | 1 | 2) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t); P.push([cr(0), Math.max(0.0028, cr(1)), cr(2)]); } P.push(B[B.length - 1]); return P; };
/** góc phòng: thảm, chân tường có phào + ổ điện, dây sạc võng xuống thảm, bánh vali, chân ghế, cốc giấy, thẻ tên phi hành đoàn */
export const carpetSet = (S: Scn, o: {yaw?: number; k?: number; charging?: boolean} = {}) => {
  S.quad([-6, 0, -6], [12, 0, 0], [0, 0, 7.4], [0, 1, 0], CARPET, {id: 'carpet'});
  S.quad([-6, 0, 1.4], [12, 0, 0], [0, 3, 0], [0, 0, -1], (h) => { setc(h, [92, 88, 82], 0.92 + 0.14 * (fbm(h.x * 2, h.y * 2, 1) - 0.5)); h.gk = 0.04; });
  S.grp(joinery('#4A382A', 0, {seed: 7}), {o: [0, 0.06, 1.38]}); S.box([0, 0.06, 1.385], [6, 0.06, 0.012], 0.005).box([0, 0.123, 1.387], [6, 0.007, 0.018], 0.005);
  S.grp(plainMat('#C2BDB2', 0.1, 12, {grit: 0.03})); S.box([0.42, 0.3, 1.394], [0.036, 0.058, 0.004], 0.003); S.grp(M.black, {cast: false}); for (const y of [0.275, 0.325]) for (const x of [-0.007, 0.007]) S.box([0.42 + x, y, 1.389], [0.0016, 0.005, 0.001], 0.0004);
  phone(S, PHP, o.yaw ?? 0, o.k ?? 1);
  if (o.charging !== false) { const F = yawFr(o.yaw ?? 0), a = add3(add3(PHP, F.f, -PH.h / 2 - 0.004), [0, 0.0042, 0]), P = curve([a, add3(a, F.f, -0.05), [0.12, 0.004, -0.06], [0.26, 0.0105, 0.22], [0.36, 0.004, 0.75], [0.41, 0.05, 1.24], [0.42, 0.275, 1.36]]); S.grp(plainMat('#B9BBBD', 0.1, 12, {grit: 0.03})); S.chain(P, [0.0019]); S.box(add3(a, F.f, 0.001), [0.0045, 0.003, 0.009], 0.002, F).box([0.42, 0.275, 1.365], [0.018, 0.02, 0.024], 0.005); }
  rollaboard(S, [-0.36, 0, 0.52], 160, {tilt: 0}); 
  // thẻ phi hành đoàn có dây đeo, nằm trên thảm
  const T = yawFr(-24), t: V3 = [0.155, 0.0035, 0.085]; S.grp((h) => { setc(h, [188, 192, 198]); if (h.ny > 0.7) { if (h.lz > 0.018) setc(h, [27, 42, 71]); else if (h.lx < -0.004 && h.lz > -0.03) setc(h, [96, 104, 118]); else if (h.lx > 0.002 && Math.abs(((h.lz * 160) % 1 + 1) % 1 - 0.5) < 0.2 && h.lz > -0.03) mulc(h, 0.5); } h.gl = 0.16; h.gp = 24; h.gk = 0.02; }, {o: t, F: T}); S.box(t, [0.027, 0.0011, 0.043], 0.001, T);
  S.grp(plainMat('#2B4A78', 0.04, 8, {n: 0.2, fr: 90, grit: 0.06})); S.chain(curve([add3(t, T.f, 0.046), [0.156, 0.004, 0.17], [0.215, 0.004, 0.215], [0.3, 0.004, 0.205], [0.345, 0.004, 0.13], [0.315, 0.004, 0.06], [0.25, 0.004, 0.055], [0.2, 0.0042, 0.1], add3(t, T.f, 0.047)], 5), [0.0032]);
};
/** cánh tay áo sơ mi tì xuống thảm cạnh điện thoại, hoặc ngón trỏ chạm nút loa. t = 0 nghỉ .. 1 chạm */
export const armOnCarpet = (S: Scn, o: {p?: V3; dir?: V3; el?: V3; skin?: string} = {}) => {
  const h = restOn(o.p ?? [-0.155, 0.002, -0.13], [0, 1, 0], o.dir ?? [0.42, 0, 1], -1, {fan: 0.7}), el: V3 = o.el ?? [-0.29, 0.1, -0.42];
  povHand(S, {...(h as HandO), el, mat: matteSkin(o.skin ?? '#A9795A', {seed: 4}), sleeve: SHIRT, cuff: 0.24, sleeveR: 0.044});
};
const SHIRT = plainMat('#B4B9C0', 0.01, 6, {n: 0.12, fr: 60, bump: 0.14, grit: 0.04});
export const phoneLights = (k = 1): L3D[] => [{p: [-1.15, 0.95, -0.55], c: [2.0, 1.5, 1.02], r: 0.98}, {p: [1.2, 0.8, 1.0], c: [0.62, 0.86, 1.3], r: 1.1}, {p: [0, 0.16, 0], c: [0.14 * k, 0.2 * k, 0.32 * k], r: 0.12}];
export const PhoneStage: React.FC<Omit<StageP, 'L' | 'build'> & {yaw?: number; screen: React.ReactNode; glow?: number; charging?: boolean; build?: (S: Scn) => void}> = ({yaw = 0, screen, glow = 1, charging, build, over, children, f, c, ...r}) => (
  <Stage f={f} c={c} fd={7} fog="#0D131E" amb={[0.075, 0.08, 0.1]} sky={[0.035, 0.04, 0.05]} L={phoneLights(glow)} fk={4} {...r} over={{phone: <OnPhone c={c} p={PHP} yaw={yaw}>{screen}</OnPhone>, ...over}} build={(S) => { carpetSet(S, {yaw, k: 1, charging}); build?.(S); }}>{children}</Stage>
);

/* ═════════════ BÀN HỒ SƠ ═════════════ */
/** mặt bàn gỗ sẫm dưới đèn, dùng cho hai hồ sơ đối chiếu */
export const deskTop = (S: Scn) => { S.grp(joinery('#4B3627', 0, {seed: 11}), {o: [0, 0, 0]}); S.box([0, -0.02, 0], [2.4, 0.02, 1.1], 0.008); S.quad([-8, -0.76, -6], [16, 0, 0], [0, 0, 14], [0, 1, 0], plainMat('#23262C', 0.02, 8, {n: 0.3, fr: 20, grit: 0.1})); S.quad([-8, -0.8, 3.4], [16, 0, 0], [0, 5, 0], [0, 0, -1], (h) => { setc(h, [46, 50, 58], 0.9 + 0.2 * fbm(h.x, h.y, 2)); h.gk = 0.04; }); };
/** một tập hồ sơ: bìa cứng + xấp giấy + tờ trên cùng hơi cong ở mép. Trả tờ trên cùng để dán chữ */
export const dossierSheet = (id: string, p: V3, yaw: number): Sheet => { const F = yawFr(yaw); return {...sheet(id, add3(p, [0, 0.0215, 0]), F.l, mul3(F.f, -1), 0.216, 0.279, -5, 5), flat: true}; };
export const dossier = (S: Scn, id: string, p: V3, yaw: number, col: string) => { const F = yawFr(yaw), c = add3(p, [0, 0.004, 0]); S.grp(plainMat(col, 0.04, 9, {n: 0.16, fr: 40, grit: 0.05}), {o: c, F}); S.box(c, [0.122, 0.003, 0.155], 0.002, F); S.grp((h) => { setc(h, [204, 198, 184], 0.84 + 0.26 * n3(1, h.ly * 900, 2)); h.gk = 0.03; }, {o: c, F}); S.box(add3(c, [0, 0.0062, 0]), [0.109, 0.0034, 0.1405], 0.001, F); sheetGeo(S, dossierSheet(id, p, yaw)); S.grp(satin('#9A9DA3', 0.4)); S.box(add3(add3(p, F.f, 0.134), [0, 0.0225, 0]), [0.03, 0.0026, 0.007], 0.002, F); };

/* ═════════════ MICRO PODCAST ═════════════ */
/** micro điện động thu lời nói trên tay treo: thân trụ, đầu bọt, vòng chống rung, khớp nối, dây; p = tâm đầu bọt, hướng d = về phía người nói */
export const podMic = (S: Scn, p: V3, d0: V3) => {
  const d = nrm3(d0), A = axisU(mul3(d, -1)), b = (t: number): V3 => add3(p, d, -t);
  S.grp((h) => { setc(h, [38, 40, 45], 0.85 + 0.4 * (n3(h.x * 420, h.y * 420, h.z * 420) - 0.4)); bump(h, 300, 0.4); h.gk = 0.12; h.gl = 0.02; }, {o: p}); S.cap(b(-0.014), b(0.038), 0.0345, 0.0335);
  S.grp(satin('#3C4046', 0.22), {o: p, F: A}); S.cyl(b(0.062), 0.112, 0.0288, 0.0288, A, 0.005).cyl(b(0.174), 0.012, 0.0265, 0.021, A, 0.004); S.grp(satin('#777D85', 0.3), {o: p, F: A}); S.cyl(b(0.064), 0.006, 0.0296, 0.0296, A, 0.001).cyl(b(0.15), 0.004, 0.0293, 0.0293, A, 0.001);
  const m = b(0.115); S.grp(satin('#2B2E33', 0.2)); S.tor(m, 0.043, 0.0042, A).tor(b(0.095), 0.043, 0.0042, A); for (let i = 0; i < 6; i++) { const a = i * 1.047; S.cap(add3(add3(m, A.l, Math.cos(a) * 0.043), A.f, Math.sin(a) * 0.043), add3(add3(b(0.105), A.l, Math.cos(a + 0.5) * 0.03), A.f, Math.sin(a + 0.5) * 0.03), 0.0014); }
  const j = add3(m, [0, 1, 0], 0.058); S.cap(add3(m, [0, 1, 0], 0.043), j, 0.007).ell(j, 0.0125); const e1: V3 = [j[0] + 0.34, j[1] + 0.3, j[2] + 0.34]; S.cap(j, e1, 0.0085).ell(e1, 0.016).cap(e1, [e1[0] + 0.3, -0.02, e1[2] + 0.25], 0.0095); for (const s of [-1, 1]) S.cap(add3(j, [s * 0.012, 0.014, 0]), add3(e1, [s * 0.012, 0.014, 0]), 0.0022);
  S.grp(M.rubber); S.chain([b(0.186), [p[0] - d[0] * 0.24, p[1] - 0.03, p[2] - d[2] * 0.24], [p[0] - d[0] * 0.29 + 0.05, p[1] + 0.05, p[2] - d[2] * 0.29 + 0.04], [j[0] + 0.15, j[1] + 0.12, j[2] + 0.15]], [0.0034]);
};
/** góc phòng thu: tường mút tiêu âm gân nêm, màn hình sóng âm mờ phía sau, đèn bàn ấm. Mặt màn hình có id `wave` */
export const WAVE = face('wave', [0.62, 0.34, 1.12], nrm3([1, 0, -0.18]), [0, -1, 0], nrm3([-0.18, 0, -1]), 0.92, 0.5);
export const studio = (S: Scn) => {
  S.grp(joinery('#4B3627', 0, {seed: 11}), {o: [0, 0, 0]}); S.box([0, -0.02, 0.2], [2.4, 0.02, 1.2], 0.008);
  S.quad([-14, -0.8, 2.0], [28, 0, 0], [0, 4, 0], [0, 0, -1], (h) => { const u = ((h.x / 0.12) % 1 + 1) % 1, i = Math.floor(h.x / 0.6) + Math.floor(h.y / 0.6), v = ((h.y / 0.12) % 1 + 1) % 1, w = i & 1 ? u : v; setc(h, [70, 76, 88], 0.42 + 0.66 * Math.abs(w - 0.5) * 2); if (i & 1) h.nx += w > 0.5 ? 0.6 : -0.6; else h.ny += w > 0.5 ? 0.6 : -0.6; h.gk = 0.06; });
  const m = add3(add3(WAVE.O, WAVE.U, 0.5), WAVE.V, 0.5), F: Fr = {l: nrm3(WAVE.U), u: [0, 1, 0], f: mul3(WAVE.n, -1)}; S.grp(M.black, {o: m, F}); S.box(add3(m, F.f, 0.02), [0.475, 0.262, 0.016], 0.006, F).cap(add3(m, F.f, 0.04), [m[0], 0.01, m[2] + 0.05], 0.018).box([m[0], 0.008, m[2] + 0.03], [0.13, 0.008, 0.09], 0.005, F); faceQuad(S, WAVE, glowMat([11, 18, 30]));
};
/** tai nghe đặt trên bàn: hai chụp, quai, đệm */
export const headphones = (S: Scn, p: V3, yaw: number) => { const F = yawFr(yaw), q = (x: number, y: number, z: number): V3 => add3(add3(add3(p, F.l, x), F.u, y), F.f, z); S.grp(satin('#26292E', 0.2), {o: p, F}); for (const s of [-1, 1]) S.cyl(q(s * 0.085, 0.012, 0), 0.022, 0.041, 0.036, turn(F, 0, 0, s * 12), 0.008); const P: V3[] = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10); P.push(q(Math.cos(a) * 0.088, 0.022, Math.sin(a) * 0.16)); } S.chain(P, [0.0085, 0.0105, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.0105, 0.0085]); S.grp(plainMat('#33291F', 0.06, 9, {n: 0.3, fr: 60, bump: 0.2, grit: 0.05}), {o: p, F}); for (const s of [-1, 1]) S.tor(q(s * 0.085, 0.036, 0), 0.028, 0.0115, turn(F, 0, 0, s * 12)); };

/* ═════════════ KHỐI TIỀN (biểu đồ 3D) ═════════════ */
/** khối hộp bê tông mịn có đường nối: đáy y0, cao h; tone = màu */
export const slab = (S: Scn, x: number, z: number, y0: number, h: number, w: number, col: string, o: {em?: number; tr?: number; d?: number; /** vạch chia ngang mỗi `seam` mét */ seam?: number} = {}) => {
  if (h < 0.002) return;
  const m0 = plainMat(col, 0.06, 10, {n: 0.16, fr: 9, bump: 0.05, grit: 0.05}), sm = o.seam, m: Mat = sm ? (q) => { m0(q); if (Math.abs(q.ny) < 0.5) { const v = (q.y - y0) / sm, e = Math.abs(v - Math.round(v)) * sm; if (e < 0.012) { mulc(q, 1 - 0.7 * (1 - sstep(0.0022, 0.005, e))); q.dt = 1; } } } : m0; S.grp(o.em || o.tr ? (q) => { m(q); q.em = o.em ?? 0; q.tr = o.tr ?? 0; } : m, {o: [x, y0, z], cast: !o.tr}); S.box([x, y0 + h / 2, z], [w / 2, h / 2, (o.d ?? w) / 2], Math.min(0.006, h * 0.3));
};
export {ID, emitMat, lerp};

/* ═════════════ HAI TAY CẦM GIẤY ═════════════ */
/** kẹp mép giấy giữa ngón cái và bốn ngón: lòng tay hướng về người đọc, bốn ngón đỡ mặt sau, ngón cái NGẮN và BÈ đè mặt trước, ụ thịt gốc ngón cái tì sát ngoài mép giấy */
export const gripPaper = (s: Sheet, side: 1 | -1, v: number, k = 1): Omit<HandO, 'el'> & {edge: V3} => {
  const q = sheetAt(s, side > 0 ? 1 : 0, v), E = mul3(q.r, side), up = mul3(q.d, -1), N = q.n, fi = 0.3, d = nrm3(add3(mul3(E, -Math.cos(fi)), up, Math.sin(fi))), n = mul3(N, -1), r = mul3(cross3(n, d), side), cP = -0.0212, aE = 0.077, bE = -0.03;
  const w = add3(add3(add3(q.p, d, -aE * k), r, -bE * k), n, -cP * k), P = (a: number, b: number, c: number): V3 => add3(add3(add3(w, d, a * k), r, b * k), n, c * k);
  const KL = [-0.0275, -0.0085, 0.011, 0.0285], FR = [0.0061, 0.0063, 0.006, 0.0052];
  return {w, d, n, side, s: k, curl: 0.3, tips: [0.157, 0.166, 0.158, 0.136].map((a, i) => P(a, KL[i] * 1.06, cP + FR[i] + 0.0011)), thumb: P(0.108, -0.05, cP - 0.0098), tb: {m: P(0.051, -0.036, cP - 0.0128), i: P(0.0825, -0.0445, cP - 0.0146), t: P(0.1075, -0.051, cP - 0.0098), nail: add3(mul3(n, -1), r, -0.32)}, edge: q.p};
};
/** vải sơ mi phi công: dệt mịn, đường may măng-sét, nếp là */
const PILOTSH: Mat = (h) => { const a = fadeF(h, 1 / 900), t = Math.sin((h.lx + h.lz) * 2600) * 0.06 * a; setc(h, [203, 208, 214], 0.94 + t + 0.14 * (fbm(h.x * 11, h.y * 11, h.z * 11) - 0.5)); bump(h, 120, 0.14); h.gk = 0.03; h.fz = 0.12; };
/** măng-sét đứng dáng: vòng vải dày hơn ống tay, hai đường may, khuy, miệng hở thấy cổ tay. c = tâm miệng, ax = hướng ra bàn tay, out = phía đính khuy */
export const shirtCuff = (S: Scn, c: V3, ax: V3, out: V3, r = 0.038, L = 0.056, mat: Mat = PILOTSH) => {
  const F = axisU(ax), b0 = add3(c, ax, -L), o = nrm3(sub3(out, mul3(ax, out[0] * ax[0] + out[1] * ax[1] + out[2] * ax[2])));
  S.grp((h) => { mat(h); const y = (h.x - b0[0]) * ax[0] + (h.y - b0[1]) * ax[1] + (h.z - b0[2]) * ax[2]; for (const q of [0.0035, L - 0.0035]) if (Math.abs(y - q) < 0.0007) { mulc(h, 0.72); h.dt = 1; } if (y < 0.001) mulc(h, 0.8); }, {o: b0, F});
  S.cyl(b0, L, r * 1.07, r, F, 0.0032).cyl(add3(c, ax, -0.02), 0.03, r - 0.0042, r - 0.0036, F, 0.001, {cut: true});
  S.grp(plainMat('#E3E5E8', 0.2, 20), {cast: false}); S.ell(add3(add3(c, ax, -L * 0.46), o, r * 1.045), [0.0056, 0.0018, 0.0056], {l: ax, u: o, f: nrm3(cross3(ax, o))});
};
/** cánh tay phi công trong cận cảnh: bàn tay, cẳng tay, măng-sét và ống tay áo có nếp dồn */
export const pilotArm = (S: Scn, h: Omit<HandO, 'el'>, el: V3, skin: Mat) => {
  const ax = nrm3(sub3(h.w, el)), c = add3(h.w, ax, -0.004); povHand(S, {...h, el, mat: skin, sleeve: null});
  sleeve(S, h.w, el, {mat: PILOTSH, from: 0.16, r: 0.0455}); shirtCuff(S, c, ax, h.n, 0.0375, 0.058);
};
