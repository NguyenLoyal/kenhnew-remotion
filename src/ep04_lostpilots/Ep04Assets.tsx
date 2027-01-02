/** TẬP #4 · BẢNG MÀU, KIỂU CHỮ, SÂN KHẤU, MÁY QUAY, DÁN MÀN HÌNH LÊN MẶT PHẲNG 3D
 *  Cách dùng chuẩn cho các tập sau:
 *   1. `Stage` = một khung 960×540: nền phòng/đêm → tia (CoreRay) → lớp dán theo id mặt phẳng → HUD.
 *   2. Máy quay viết bằng `cutCam([{at, e, a, F}])`: mỗi góc một khoá, trong góc máy trôi êm từ [0] tới [1].
 *   3. Chữ trên màn hình / tờ giấy trong cảnh dán bằng `Warp` (bám đúng phối cảnh, vẫn là vector 1080p). */
import React from 'react';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {Film} from '../core/CoreKit';
import {cineEnv} from '../core/CineKit';
import {Ray, mulc, plainMat, setc, thin, type Hit, type Mat, type Scn} from '../core/CoreRay';
import {add3, cam, clamp, depthOf, ez, lerp, mix3, mul3, pj, type Env, type Fr, type Grade, type HCam, type L3D, type V3} from '../core/CoreEng';

/* ═════════════ BẢNG MÀU ═════════════ */
/** xanh đêm hàng không; hổ phách + lục của buồng lái; cam hộp đen #FF5B00 CHỈ dành cho lỗi, lệch dữ liệu, chuyến bay rỗng */
export const C4 = {
  night: '#0B1220', panel: '#121C2E', line: '#2A3A55', ink: '#E9EEF5', dim: '#8E9DB5', steel: '#5C6C86',
  box: '#FF5B00', amber: '#F2A93B', green: '#58D68D', cool: '#9DB9DA', red: '#E23B2E',
} as const;

/* ═════════════ KIỂU CHỮ ═════════════ */
/** Barlow Condensed cho nhãn và số lớn; B612 Mono (phông Airbus đặt vẽ cho màn hình buồng lái) cho dữ liệu. Đều OFL, đóng kèm tập nên máy nào cũng ra cùng một hình */
export const DISP = "'Barlow Condensed', 'Arial Narrow', 'Liberation Sans Narrow', sans-serif";
/** Source Serif 4: chữ thân của trang hồ sơ giấy */
export const SERIF = "'Source Serif 4', Georgia, 'Times New Roman', serif";
export const DATA = "'B612 Mono', Consolas, 'Liberation Mono', monospace";
export const FONT_FILES: [string, string, string][] = [
  ['Barlow Condensed', '500', 'barlow-condensed-latin-500-normal.woff2'], ['Barlow Condensed', '600', 'barlow-condensed-latin-600-normal.woff2'], ['Barlow Condensed', '700', 'barlow-condensed-latin-700-normal.woff2'],
  ['Source Serif 4', '400', 'source-serif-4-latin-400-normal.woff2'], ['Source Serif 4', '600', 'source-serif-4-latin-600-normal.woff2'], ['Source Serif 4', '700', 'source-serif-4-latin-700-normal.woff2'],
  ['B612 Mono', '400', 'b612-mono-latin-400-normal.woff2'], ['B612 Mono', '700', 'b612-mono-latin-700-normal.woff2'],
];
let fontsReady: null | (() => Promise<unknown>) = null;
/** nạp phông một lần, giữ khung hình tới khi phông sẵn sàng */
export const useFonts = () => {
  const [h] = React.useState(() => (typeof document === 'undefined' ? null : delayRender('ep04 fonts')));
  React.useEffect(() => {
    if (h === null) return;
    if (!fontsReady) {
      const p = globalThis.Promise.all(FONT_FILES.map(([fam, w, file]) => new FontFace(fam, `url(${staticFile(`ep04_lostpilots/fonts/${file}`)}) format('woff2')`, {weight: w}).load().then((x) => { document.fonts.add(x); })));
      fontsReady = () => p;
    }
    fontsReady().then(() => continueRender(h)).catch((e) => cancelRender(e));
  }, [h]);
};

/* ═════════════ VẬT LIỆU CHUNG ═════════════ */
export const M = {
  dark: plainMat('#23272E', 0.1, 12, {n: 0.14, fr: 14, grit: 0.06}),
  black: plainMat('#15171B', 0.08, 12, {n: 0.1, fr: 20, grit: 0.05}),
  alu: plainMat('#7C848E', 0.24, 16, {n: 0.16, fr: 12, grit: 0.06}),
  paint: plainMat('#B9BEC4', 0.1, 12, {n: 0.08, fr: 8, grit: 0.05}),
  rubber: plainMat('#1A1B1E', 0.04, 10, {n: 0.2, fr: 20, grit: 0.1}),
  paper: plainMat('#CFC9BB', 0.01, 6, {n: 0.08, fr: 40, grit: 0.03}),
};
/** hệ trục xoay quanh trục đứng: f = hướng (sin, cos) */
export const yawFr = (deg: number): Fr => { const a = (deg * Math.PI) / 180; return {l: [Math.cos(a), 0, -Math.sin(a)], u: [0, 1, 0], f: [Math.sin(a), 0, Math.cos(a)]}; };
/** góc `deg` của mannequin để mặt nhìn từ a về b */
export const faceDeg = (a: V3, b: V3) => (Math.atan2(b[0] - a[0], -(b[2] - a[2])) * 180) / Math.PI;

/* ═════════════ MÁY QUAY THEO NHỊP ═════════════ */
/** mỗi góc: từ frame `at`, mắt e0→e1, điểm nhìn a0→a1, tiêu cự F0→F1 */
export type Cut = {at: number; e: [V3, V3]; a: [V3, V3]; F: [number, number]; roll?: number};
export const cutCam = (f: number, end: number, cuts: Cut[], sh = 0.08): HCam => {
  let i = 0;
  while (i + 1 < cuts.length && f >= cuts[i + 1].at) i++;
  const c = cuts[i], t = clamp((f - c.at) / Math.max(1, (cuts[i + 1]?.at ?? end) - c.at), 0, 1.1), k = 0.5 * t + 0.5 * ez(clamp(t));
  return cam(mix3(c.e[0], c.e[1], k), mix3(c.a[0], c.a[1], k), lerp(c.F[0], c.F[1], k), f, sh, c.roll ?? 0);
};

/* ═════════════ SÂN KHẤU ═════════════ */
/** cảnh bị thu nhỏ trong chuyển cảnh thì giảm lưới tia theo tỉ lệ */
export const RayQ = React.createContext<number | undefined>(undefined);
/** ảnh bìa: cỡ điểm ảnh BMP 0.5 = 1920×1080 */
export const RayPx = React.createContext<number | undefined>(undefined);
/** trầm, hơi lạnh ở đáy, vùng sáng trung tính: hợp cả buồng lái đêm lẫn nhà ga ban ngày */
export const G4: Grade = {sat: 0.92, con: 0.34, lift: [0.012, 0.015, 0.022], gain: [1.02, 1.0, 0.975]};
export type StageP = {
  f: number; c: HCam; L: L3D[]; amb?: V3; sky?: V3; fog?: string; fd?: number; fmax?: number; env?: Partial<Env>;
  /** điểm lấy nét + độ xoá phông */
  fp?: V3; fk?: number; fmaxb?: number;
  /** số đèn đổ bóng (đèn 0 = key, 1 = rim) và độ gắt bóng */
  shN?: number; shK?: number; glassy?: boolean;
  build: (S: Scn) => void; over?: Record<string, React.ReactNode>; children?: React.ReactNode;
};
export const Stage: React.FC<StageP> = ({f, c, L, amb = [0.1, 0.106, 0.125], sky = [0.05, 0.056, 0.07], fog = '#0E1626', fd = 34, fmax = 0.6, env, fp, fk = 6, fmaxb = 5, shN = 2, shK = 9, glassy, build, over, children}) => {
  const q = React.useContext(RayQ), px = React.useContext(RayPx);
  const e = cineEnv(c, {L, amb, sky, fog, fd, fmax, gr: G4, spec: 0.5, aoK: 1.15, bloom: {k: 0.55, th: 184}, dof: fp ? {z: Math.max(0.12, depthOf(c, fp)), k: fk, max: fmaxb} : undefined, ...env});
  return (
    <Film f={f} bg={C4.night}>
      <Ray e={e} h={q ?? 0.5} px={px} build={(S) => { S.shN = shN; S.shK = shK; if (glassy) S.glassy = true; build(S); }} over={over} />
      {children}
    </Film>
  );
};

/* ═════════════ DÁN NỘI DUNG 2D LÊN MẶT PHẲNG 3D ═════════════ */
/** khổ w×h vẽ trên mặt phẳng gốc O (góc trên trái), U sang phải, V XUỐNG dưới. Chia lưới nx×ny ô, mỗi ô hai tam giác khớp đúng ba đỉnh thật */
export const Warp: React.FC<{c: HCam; O: V3; U: V3; V: V3; w: number; h: number; nx?: number; ny?: number; children: React.ReactNode}> = ({c, O, U, V, w, h, nx = 4, ny = 2, children}) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, ''), P = (a: number, b: number) => pj(c, add3(add3(O, U, a / nx), V, b / ny)), tw = w / nx, th = h / ny, g = 0.6;
  if ([[0, 0], [nx, 0], [0, ny], [nx, ny]].some(([a, b]) => depthOf(c, add3(add3(O, U, a / nx), V, b / ny)) < 0.03)) return null;
  return (
    <>
      {Array.from({length: nx * ny * 2}, (_, k) => {
        const n = k >> 1, i = n % nx, j = Math.floor(n / nx), lo = k & 1, x = i * tw, y = j * th, b = P(i + 1, j), d = P(i, j + 1), q = lo ? P(i + 1, j + 1) : P(i, j);
        const xs = [b[0], d[0], q[0]], ys = [b[1], d[1], q[1]];
        if (Math.max(...xs) < -4 || Math.min(...xs) > 964 || Math.max(...ys) < -4 || Math.min(...ys) > 544) return null;
        const ux = (lo ? q[0] - d[0] : b[0] - q[0]) / tw, uy = (lo ? q[1] - d[1] : b[1] - q[1]) / tw, vx = (lo ? q[0] - b[0] : d[0] - q[0]) / th, vy = (lo ? q[1] - b[1] : d[1] - q[1]) / th;
        const X = lo ? x + tw : x, Y = lo ? y + th : y, id = `${uid}w${k}`;
        const pts = lo ? `${x + tw + g},${y + th + g} ${x - 2 * g},${y + th + g} ${x + tw + g},${y - 2 * g}` : `${x - g},${y - g} ${x + tw + 2 * g},${y - g} ${x - g},${y + th + 2 * g}`;
        return (
          <g key={k} transform={`matrix(${ux.toFixed(5)} ${uy.toFixed(5)} ${vx.toFixed(5)} ${vy.toFixed(5)} ${(q[0] - ux * X - vx * Y).toFixed(3)} ${(q[1] - uy * X - vy * Y).toFixed(3)})`}>
            <clipPath id={id}><polygon points={pts} /></clipPath>
            {/* opacity 0.999 gộp mảnh thành một lớp trước khi cắt: hết đường chỉ tối ở chỗ hai tam giác giáp nhau */}
            <g clipPath={`url(#${id})`} opacity={0.999}>{children}</g>
          </g>
        );
      })}
    </>
  );
};
/** giờ dạng 14:05 bằng B612 Mono: kéo dấu hai chấm sát lại cho gọn mắt */
export const HM: React.FC<{t: string}> = ({t}) => <>{t.split(':').map((q, i) => <React.Fragment key={i}>{i > 0 && <tspan dx="-0.07em">:</tspan>}<tspan dx={i > 0 ? '-0.25em' : undefined}>{q}</tspan></React.Fragment>)}</>;
/** mặt màn hình / tờ giấy: khai báo một lần, dùng cho cả tia lẫn lớp dán */
export type Face = {O: V3; U: V3; V: V3; n: V3; id: string};
/** mặt phẳng tâm c, trục phải R, trục xuống D, khổ w×h (m) */
export const face = (id: string, c: V3, R: V3, D: V3, n: V3, w: number, h: number): Face => ({id, n, U: mul3(R, w), V: mul3(D, h), O: add3(add3(c, R, -w / 2), D, -h / 2)});
/** độ phủ 0..1 của một nét rộng w cách điểm chạm g mét, tính theo diện tích điểm ảnh. sk = độ xiên của mặt (dùng `skew(h)` khi nét chạy ngang hướng nhìn) */
export const cover = (h: Hit, g: number, w: number, sk = 1): number => {
  const r = Math.max(1e-4, h.fp * 0.8 * sk), v = Math.max(0, (Math.min(g + r, w / 2) - Math.max(g - r, -w / 2)) / (2 * r));
  if (v > 0.04) h.dt = 1; else thin(h, g * 2);
  return v;
};
export const skew = (h: Hit) => 1 / Math.max(0.08, Math.abs(h.nx * h.dx + h.ny * h.dy + h.nz * h.dz));
/** khe ghép rộng w, đậm k: khe mảnh ở xa mờ dần, không đứt thành gạch nối */
export const seam = (h: Hit, g: number, w: number, k: number, sk = 1) => { const v = cover(h, g, w, sk); if (v > 0) mulc(h, 1 - k * v); };
/** khoảng cách tới vạch gần nhất của lưới bước p */
export const every = (x: number, p: number) => { const u = ((x / p) % 1 + 1) % 1; return Math.min(u, 1 - u) * p; };
export const faceQuad = (S: Scn, F: Face, mat: Mat) => { S.quad(F.O, F.U, F.V, F.n, mat, {id: F.id, ao: false}); };
/** nền phát sáng của màn hình: sáng đều, hơi tối về mép */
export const glowMat = (rgb: V3, k = 0.96): Mat => (h) => { const e = 1 - 0.22 * Math.pow(Math.max(Math.abs(h.u - 0.5), Math.abs(h.v - 0.5)) * 2, 4); setc(h, rgb, e); h.em = k; };
export const OnFace: React.FC<{c: HCam; F: Face; w: number; h: number; nx?: number; ny?: number; children: React.ReactNode}> = ({c, F, ...r}) => <Warp c={c} O={F.O} U={F.U} V={F.V} {...r} />;
