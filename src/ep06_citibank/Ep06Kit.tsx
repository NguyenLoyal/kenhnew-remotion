/** TẬP #6 · BỘ KHUNG DÙNG CHUNG CHO 6 CẢNH MẪU (Pre-Script Kit): bảng màu, nhãn PLACEHOLDER, bàn làm việc ngân hàng, thế tay chuột / bàn phím.
 *  Chép CẤU TRÚC của mẫu vàng src/ep04_lostpilots/ (Stage, OnFace, Lab, Illus, typingPose), không sửa tệp nào của tập 4.
 *  Mọi con số, tên người, tên tài khoản, mã hồ sơ trên hình đều là nhãn trung tính cho tới khi có Deep Research. */
import React from 'react';
import {add3, clamp, f1, f2, nrm3, turn, type Fr, type L3D, type V3} from '../core/CoreEng';
import {bump, fbm, mulc, n3, plainMat, setc, sstep, thin, fadeF, type Mat, type Scn} from '../core/CoreRay';
import {binder, flatPanel, joinery, keyboard, looseSheets, mouse, mug, pen, satin, seen, swivelChair} from '../core/CineKit';
import type {HandPose} from '../core/MannequinBody';
import {C4, DATA, DISP, OnFace, yawFr, type Face} from '../ep04_lostpilots/Ep04Assets';
import {KB_POS, MS_POS, typingPose} from '../ep04_lostpilots/Act2TwoMaps';
import {Illus} from '../ep04_lostpilots/Ep04Hud';
import type {SceneP} from '../ep04_lostpilots/Ep04Timeline';

export type {SceneP};
/** mỗi cảnh mẫu dài 600 khung (20 s) để duyệt riêng, rồi ghép lại vào kịch bản chính */
export const SCENE_LEN = 600;

/* ═════════════ BẢNG MÀU ═════════════ */
/** nền xanh đêm của tập 4 + cam #FF5B00 CHỈ cho lỗi / khoản chuyển nhầm; lục cho nút duyệt; đỏ cho số dư lệch */
export const C6 = {...C4, approve: '#2FA36B', approveD: '#1D6E47', alarm: '#E23B2E', win: '#0A1220', bar: '#16243C', field: '#101A2C', legacy: '#C9CDD3'} as const;

/* ═════════════ NHÃN TRUNG TÍNH ═════════════ */
/** chữ giữ chỗ cho số liệu gốc: luôn đóng ngoặc vuông để không ai nhầm là số liệu có nguồn */
export const ph = (what: string) => `[${what} — PLACEHOLDER]`;
/** nhãn góc dưới phải bắt buộc cho mọi cảnh của bộ kit */
export const KitTag: React.FC<{f: number; t?: string}> = ({f, t = 'ILLUSTRATION / PLACEHOLDER'}) => <Illus f={f} t={t} />;

/* ═════════════ BÀN LÀM VIỆC NGÂN HÀNG ═════════════ */
/** cùng cao độ với bàn Dallas của tập 4 để dùng lại nguyên nhịp gõ phím typingPose */
export const DESK = {top: 0.74, seat: 0.47, sit: [0, 0, -0.44] as V3, mon: [0, 1.04, 0.56] as V3, mw: 0.6, mh: 0.34};
const WOOD = joinery('#5B4634', 0, {seed: 11});
/** mặt màn hình của bàn đặt tại x = X (người ngồi nhìn về +z) */
export const monFace = (id: string, X: number): Face => {
  const F = turn(yawFr(0), 0, -4, 0), c = add3(DESK.mon, [X, 0, 0]);
  return {id, O: add3(add3(add3(c, F.l, -DESK.mw / 2), F.u, DESK.mh / 2), F.f, -0.0008), U: [F.l[0] * DESK.mw, F.l[1] * DESK.mw, F.l[2] * DESK.mw], V: [-F.u[0] * DESK.mh, -F.u[1] * DESK.mh, -F.u[2] * DESK.mh], n: [-F.f[0], -F.f[1], -F.f[2]]};
};
/** nội dung khổ 600×340 dán lên màn hình bàn X */
export const OnMon6: React.FC<{c: Parameters<typeof OnFace>[0]['c']; id: string; X: number; children: React.ReactNode}> = ({c, id, X, children}) => <OnFace c={c} F={monFace(id, X)} w={600} h={340} nx={3} ny={2}>{children}</OnFace>;
/** bàn gỗ có vách chắn, chân bàn, một màn hình, bàn phím, chuột, ghế xoay; bỏ các món ngoài khung */
export const workDesk = (S: Scn, X: number, id: string, o: {chair?: boolean; clutter?: number; phone?: boolean} = {}) => {
  const Y = DESK.top, q = (a: number, y: number, b: number): V3 => [X + a, y, b];
  if (!seen(S, q(0, 0.8, 0.2), 1.2)) return;
  S.grp(WOOD, {o: q(0, 0, 0)}); S.box(q(0, Y - 0.016, 0.28), [0.78, 0.016, 0.42], 0.007);
  S.grp(plainMat('#2E333B', 0.05, 9, {n: 0.18, fr: 40, grit: 0.07}), {o: q(0, 0, 0)});
  S.box(q(0, 0.42, 0.69), [0.76, 0.32, 0.018], 0.006); for (const a of [-0.75, 0.75]) S.box(q(a, 0.36, 0.28), [0.02, 0.36, 0.38], 0.005);
  S.box(q(0, Y - 0.05, 0.3), [0.72, 0.012, 0.36], 0.005);
  flatPanel(S, add3(DESK.mon, [X, 0, 0]), turn(yawFr(0), 0, -4, 0), DESK.mw, DESK.mh, Y, id, {glow: '#15233A', k: 0.9});
  if (seen(S, add3(KB_POS, [X, 0, 0]), 0.26, 0.2)) keyboard(S, add3(KB_POS, [X, 0, 0]), 0);
  if (seen(S, add3(MS_POS, [X, 0, 0]), 0.1, 0.2)) mouse(S, add3(MS_POS, [X, 0, 0]), 0);
  const k = o.clutter ?? 1;
  if (k > 0 && seen(S, q(0.6, Y + 0.05, 0.5), 0.14)) mug(S, q(0.6, Y, 0.5), 30 + X * 20);
  if (k > 0 && seen(S, q(-0.32, Y, 0.04), 0.14)) pen(S, q(-0.34, Y, 0.03), 64);
  if (k > 0.5 && seen(S, q(-0.62, Y + 0.16, 0.46), 0.26)) { binder(S, q(-0.64, Y, 0.46), 172, '#1F2A44', {seed: 2 + X}); binder(S, q(-0.56, Y, 0.47), 169, '#3A3128', {seed: 5 + X}); }
  if (k > 0.5 && seen(S, q(-0.6, Y, 0.12), 0.24)) looseSheets(S, q(-0.6, Y, 0.1), 14, {n: 4, seed: 7 + X, head: true});
  if (o.chair !== false && seen(S, q(0, 0.5, -0.44), 0.6)) swivelChair(S, q(0, 0, -0.44), yawFr(0) as Fr);
};
/** sàn thảm ô vuông, tường trát vữa có pano, trần tấm thạch cao có đèn panel: phòng tác nghiệp ngân hàng kín, trải rộng hơn khung hình */
export const bankRoom = (S: Scn, o: {x0?: number; x1?: number; zb?: number; z0?: number; H?: number; win?: boolean} = {}) => {
  const x0 = o.x0 ?? -6, x1 = o.x1 ?? 6, zb = o.zb ?? 2.2, z0 = o.z0 ?? -6, H = o.H ?? 2.9, c = S.e.c;
  S.quad([x0, 0, z0], [x1 - x0, 0, 0], [0, 0, zb - z0], [0, 1, 0], (h) => { const u = ((h.x / 0.5) % 1 + 1) % 1, v = ((h.z / 0.5) % 1 + 1) % 1, k = (Math.floor(h.x / 0.5) + Math.floor(h.z / 0.5)) & 1; setc(h, [52, 55, 62], (k ? 0.93 : 1.02) * (0.9 + 0.2 * n3(h.x * 70, 1, h.z * 70))); if (Math.min(u, v) < 0.01) mulc(h, 0.8); bump(h, 180, 0.22); h.gk = 0.12; });
  S.quad([x0, H, z0], [0, 0, zb - z0], [x1 - x0, 0, 0], [0, -1, 0], (h) => { setc(h, [66, 69, 76]); const g = Math.min(((h.x / 0.6) % 1 + 1) % 1, ((h.z / 0.6) % 1 + 1) % 1) * 0.6; if (g < 0.02) { mulc(h, 1 - 0.45 * fadeF(h, 0.04) * (1 - sstep(0.004, 0.012, g))); thin(h, g); } const a = ((h.x / 1.8) % 1 + 1) % 1, b = ((h.z / 1.8) % 1 + 1) % 1; if (Math.abs(a - 0.5) < 0.16 && Math.abs(b - 0.5) < 0.16) { setc(h, [232, 228, 218]); h.em = 0.8; } h.gk = 0.03; }, {ao: false});
  const wall: Mat = (h) => { setc(h, [78, 82, 90], 0.95 + 0.1 * (fbm(h.x * 0.8, h.y * 0.8, h.z * 0.8) - 0.5)); const g = Math.abs((((h.x + h.z) / 1.2) % 1 + 1) % 1 - 0.5) * 1.2; if (h.y > 0.12 && g < 0.02) { mulc(h, 1 - 0.4 * fadeF(h, 0.05) * (1 - sstep(0.004, 0.012, g))); thin(h, g); } if (h.y < 0.1) setc(h, [32, 34, 39]); if (Math.abs(h.y - 1.0) < 0.018) mulc(h, 0.82); h.gk = 0.05; };
  S.quad([x0, 0, zb], [x1 - x0, 0, 0], [0, H, 0], [0, 0, -1], wall);
  if (c.X > x0) S.quad([x0, 0, z0], [0, 0, zb - z0], [0, H, 0], [1, 0, 0], wall);
  if (c.X < x1) S.quad([x1, 0, z0], [0, 0, zb - z0], [0, H, 0], [-1, 0, 0], wall);
  S.quad([x0, 0, z0], [x1 - x0, 0, 0], [0, H, 0], [0, 0, 1], wall);
  // gờ chân tường + thanh chặn ghế giữa tường: phào thật có bề dày
  S.grp(satin('#2A2D33', 0.1)); S.box([(x0 + x1) / 2, 0.05, zb - 0.012], [(x1 - x0) / 2, 0.05, 0.012], 0.004).box([(x0 + x1) / 2, 1.0, zb - 0.01], [(x1 - x0) / 2, 0.022, 0.01], 0.004);
};
/** key ấm từ đèn trần lệch trái (có hướng, đổ bóng) · rim xanh lạnh phía sau · fill thấp từ màn hình · đèn phòng xa */
export const deskLights = (X = 0, k = 1): L3D[] => [
  {p: [X - 1.6, 2.6, -1.2], c: [1.9 * k, 1.55 * k, 1.12 * k], r: 2.6, d: nrm3([1.6, -1.8, 1.5]), cut: 0.62},
  {p: [X + 1.8, 2.2, 1.9], c: [0.62 * k, 0.86 * k, 1.34 * k], r: 2.9},
  {p: [X, 1.1, 0.42], c: [0.24 * k, 0.34 * k, 0.52 * k], r: 0.8},
  {p: [X, 2.7, 3.2], c: [0.55 * k, 0.5 * k, 0.45 * k], r: 4},
];

/* ═════════════ THẾ TAY ═════════════ */
/** dời một thế tay sang bàn khác (các bàn cùng hướng, chỉ khác x) */
export const shiftPose = (p: HandPose, d: V3): HandPose => ({...p, w: add3(p.w, d), tips: p.tips?.map((t) => (t ? add3(t, d) : t)), thumb: p.thumb ? add3(p.thumb, d) : undefined});
/** gõ phím trái/phải tại bàn X: dùng nguyên nhịp gõ bất đối xứng của tập 4 */
export const typeAt = (f: number, side: 1 | -1, X: number, amp = 1): HandPose => shiftPose(typingPose(f, side, amp), [X, 0, 0]);
/** độ nhấn phím chuột 0..1 quanh các khung bấm: lấy đà nhấc ngón 3 khung → nhấn dứt 2 khung → nhả dư chấn */
export const clickK = (f: number, clicks: number[]) => {
  let k = 0;
  for (const t of clicks) { const d = f - t; if (d >= -4 && d < -1) k = Math.min(k, -0.6 * Math.sin(((d + 4) / 3) * Math.PI)); else if (d >= -1 && d < 1.5) k = Math.max(k, 1); else if (d >= 1.5 && d < 6) k = Math.max(k, Math.exp(-(d - 1.5) * 0.9) * Math.cos((d - 1.5) * 1.2)); }
  return clamp(k, -1, 1);
};
/** tay phải ôm chuột tại m (đã dời theo bàn): lòng tay tì lưng chuột, trỏ + giữa trên hai phím, áp út + út ôm hông phải, ngón cái kẹp hông trái.
 *  press 0..1 = phím trái lún; âm = ngón trỏ nhấc lên lấy đà. slide = chuột đang trượt (m) */
export const mouseGrip = (m: V3, press: number, f: number): HandPose => {
  const Y = m[1], x = m[0], z = m[2], br = 0.0012 * Math.sin(f * 0.13), dip = 0.0028 * Math.max(0, press), lift = 0.006 * Math.max(0, -press);
  return {
    w: [x + 0.012, Y + 0.054 + br, z - 0.118], d: nrm3([-0.06, -0.14, 1]), n: nrm3([0.08, 1, 0.12]), side: 1, s: 0.97, curl: 0.35,
    tips: [[x - 0.011, Y + 0.0312 - dip + lift, z + 0.036], [x + 0.009, Y + 0.0318, z + 0.034], [x + 0.027, Y + 0.02, z + 0.014], [x + 0.034, Y + 0.011, z - 0.004]],
    thumb: [x - 0.033, Y + 0.013, z - 0.008],
  };
};
/** chuột dịch theo con trỏ (px trên màn 600×340 → mét trên mặt bàn) */
export const mouseAt = (X: number, cx: number, cy: number): V3 => [MS_POS[0] + X + (cx - 300) * 0.00011, DESK.top, MS_POS[2] - (cy - 170) * 0.00009];

/* ═════════════ GIAO DIỆN PHẦN MỀM NGÂN HÀNG CŨ (2D, khổ 600×340) ═════════════ */
/** cửa sổ kiểu phần mềm lõi ngân hàng đời cũ: thanh tiêu đề xám xanh, khung viền nổi, chữ đơn cách */
export const LegacyWin: React.FC<{t: string; st?: string; stc?: string; children?: React.ReactNode}> = ({t, st, stc = C6.dim, children}) => (
  <g>
    <rect width={600} height={340} fill="#0C1526" /><rect width={600} height={28} fill={C6.bar} /><path d="M0 28.5H600" stroke="#3A4C6C" strokeWidth={1} />
    <text x={12} y={19.5} fontFamily={DATA} fontSize={13.5} fontWeight={700} letterSpacing={0.6} fill={C6.ink}>{t}</text>
    {st && <text x={588} y={19.5} textAnchor="end" fontFamily={DATA} fontSize={12} fontWeight={700} fill={stc}>{st}</text>}
    {['FILE', 'EDIT', 'TRANSACTION', 'QUERY', 'HELP'].map((m, i) => <text key={m} x={[12, 64, 116, 216, 280][i]} y={46} fontFamily={DATA} fontSize={10.5} fill={C6.dim}>{m}</text>)}<path d="M0 54.5H600" stroke="#22324D" strokeWidth={1} />
    {children}
  </g>
);
/** một dòng trường dữ liệu: nhãn trái, ô giá trị lõm */
export const Field: React.FC<{x: number; y: number; l: string; v: string; w?: number; hot?: boolean}> = ({x, y, l, v, w = 290, hot}) => (
  <g transform={`translate(${x} ${y})`}><text y={12} fontFamily={DATA} fontSize={10.5} fill={C6.dim}>{l}</text><rect x={150} y={-2} width={w - 150} height={19} fill={C6.field} stroke={hot ? C6.box : '#2A3A58'} strokeWidth={hot ? 1.6 : 1} /><text x={156} y={12} fontFamily={DATA} fontSize={10.5} fill={C6.ink}>{v}</text></g>
);
/** ô đánh dấu 16×16: on = đã tích (0..1 để nét tích hiện dần), flag = viền cam khi bị chỉ ra là bỏ trống */
export const Check: React.FC<{x: number; y: number; l: string; on?: number; flag?: number; sub?: string}> = ({x, y, l, on = 0, flag = 0, sub}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width={16} height={16} fill="#0A111E" stroke={flag > 0.01 ? C6.box : '#8D9BB3'} strokeWidth={flag > 0.01 ? 1.2 + 1.4 * flag : 1.2} />
    {flag > 0.01 && <rect x={-5} y={-5} width={26} height={26} fill="none" stroke={C6.box} strokeWidth={1.2} opacity={f2(0.6 * flag)} />}
    {on > 0.01 && <path d="M3.5 8.5L7 12L13 4" fill="none" stroke={C6.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="16" strokeDashoffset={f1(16 * (1 - clamp(on)))} />}
    <text x={26} y={12.5} fontFamily={DATA} fontSize={12} fontWeight={700} fill={C6.ink}>{l}</text>{sub && <text x={26} y={27} fontFamily={DATA} fontSize={9.5} fill={C6.dim}>{sub}</text>}
  </g>
);
/** nút bấm phần mềm cũ; down = đang bị nhấn */
export const Btn: React.FC<{x: number; y: number; w: number; t: string; col?: string; down?: number; dim?: boolean}> = ({x, y, w, t, col = '#3A4A66', down = 0, dim}) => (
  <g transform={`translate(${x} ${y + 1.5 * down})`} opacity={dim ? 0.45 : 1}><rect width={w} height={26} fill={col} /><path d={`M0 26V0H${w}`} fill="none" stroke="#FFFFFF" strokeOpacity={f2(0.28 * (1 - down))} /><path d={`M${w} 0V26H0`} fill="none" stroke="#000000" strokeOpacity={0.45} /><text x={w / 2} y={17.5} textAnchor="middle" fontFamily={DATA} fontSize={11.5} fontWeight={700} fill={C6.ink}>{t}</text></g>
);
/** con trỏ mũi tên chuẩn hệ điều hành (vector), nhún nhẹ khi bấm */
export const Cursor: React.FC<{x: number; y: number; down?: number}> = ({x, y, down = 0}) => (
  <g transform={`translate(${f1(x)} ${f1(y)}) scale(${f2(1 - 0.08 * clamp(down))})`}><path d="M0 0V17L4.2 13L7.2 19.6L10 18.4L7.1 11.9H12.8Z" fill="#F4F6FA" stroke="#0A0C10" strokeWidth={1.1} strokeLinejoin="round" /></g>
);
export {DISP, DATA};
