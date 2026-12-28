/**
 * KENHNEW — KHUNG HÌNH 3D STUDIO & HỆ HUD HIỆN ĐẠI TỐI GIẢN · 100 % SVG THUẦN · 960×540 (scale 1920×1080) · 30 fps · 0 <filter>
 *   CLEAN_STUDIO  preset ánh sáng & màu sạch cho Edutainment Storytelling 3D (0 nhiễu VHS, 0 vignette tối đen, sáng rõ, tương phản sắc nét)
 *   StudioFrame   khung hình sạch mặc định theo CLEAN_STUDIO (Film giữ tương thích ngược)
 *   StudioHud     HUD hiện đại tối giản: đồng hồ/timer (StudioClock), thanh đo thông số (MetricBar), phụ đề gọn sạch (CleanCap / ViCap / EnCap)
 */
import React from 'react';
import {getRemotionEnvironment} from 'remotion';
import {clamp, lerp, sm, f1, f2, hx, rnd, pj, depthOf, ramp, useUid, type Env, type HCam, type L3D, type V3, type Grade} from './CoreEng';
import {STUDIO_SHARP_PLAY, isPreviewOverride, mixc, type Mat} from './CoreRay';

export type CoreScene = Record<string, unknown>;
export type SP<S = CoreScene> = {f: number; d: number; sc: S};

/** chữ hiển thị chính · chữ số/đồng hồ đơn cách · chữ tiêu đề nhấn mạnh */
export const SANS = "'Segoe UI', Arial, 'Liberation Sans', sans-serif";
export const TYPE = "'Consolas', 'Courier New', 'Liberation Mono', monospace";
export const COND = "Impact, 'Arial Narrow', 'Liberation Sans Narrow', Arial, sans-serif";

export const isPreview = (): boolean => {
  if (isPreviewOverride()) return true;
  if (STUDIO_SHARP_PLAY) return false;
  try {
    return !getRemotionEnvironment().isRendering;
  } catch {
    return false;
  }
};

/* ═════════════ BẢNG MÀU & ÁNH SÁNG ═════════════ */
export type StudioLightingPreset = Grade & {
  grade: Grade;
  amb: V3;
  sky: V3;
  fog: string;
  fd: number;
  fmax: number;
  L: L3D[];
  film: {vig: number; grain: number; dust: number; bg: string};
};

/**
 * Preset ánh sáng & màu sạch cho Edutainment 3D hiện đại:
 * - Không nhiễu VHS, không hạt bẩn, không vignette tối đen
 * - Màu sắc trong trẻo, sáng rõ, tương phản sắc nét
 * - Dùng trực tiếp làm `Grade` (`gr: CLEAN_STUDIO`) hoặc dựng `Env` qua `cleanStudioEnv(cam)`
 */
const CLEAN_STUDIO_GRADE: Grade = {
  sat: 1.08,
  con: 0.28,
  lift: [0.02, 0.022, 0.026],
  gain: [1.02, 1.02, 1.03],
};

export const CLEAN_STUDIO: StudioLightingPreset = {
  ...CLEAN_STUDIO_GRADE,
  grade: CLEAN_STUDIO_GRADE,
  amb: [0.34, 0.36, 0.4],
  sky: [0.7, 0.76, 0.84],
  fog: '#eaf0f6',
  fd: 22,
  fmax: 0.22,
  L: [
    // Key light trắng ấm nhẹ từ góc trên trước trái
    {p: [-2.6, 3.8, -2.4], c: [1.18, 1.16, 1.12], r: 10},
    // Fill light xanh sáng dịu từ phía đối diện để xóa bóng gắt
    {p: [3.2, 2.2, -1.6], c: [0.56, 0.62, 0.72], r: 11},
    // Rim light tách chủ thể sắc nét khỏi nền
    {p: [0.4, 3.0, 3.6], c: [0.72, 0.78, 0.88], r: 9},
  ],
  film: {
    vig: 0,
    grain: 0,
    dust: 0,
    bg: '#eef2f7',
  },
};

/** Tạo nhanh Env 3D sạch chuẩn CLEAN_STUDIO cho một camera */
export const cleanStudioEnv = (c: HCam, o: Partial<Omit<Env, 'c'>> = {}): Env => ({
  c,
  amb: o.amb ?? CLEAN_STUDIO.amb,
  sky: o.sky ?? CLEAN_STUDIO.sky,
  L: o.L ?? CLEAN_STUDIO.L,
  fog: o.fog ?? CLEAN_STUDIO.fog,
  fd: o.fd ?? CLEAN_STUDIO.fd,
  fmax: o.fmax ?? CLEAN_STUDIO.fmax,
  gr: o.gr ?? CLEAN_STUDIO.grade,
});

/* ═════════════ DOCU_CINEMA — phim tài liệu điện ảnh ═════════════ */
/** Bảng màu 2 tông: nền xanh đêm · vàng ấm đối lập xanh công nghệ · đỏ chỉ dùng cho cảnh báo */
export const DOCU = {
  night: '#0F172A',
  slate: '#1E293B',
  steel: '#334155',
  amber: '#F59E0B',
  gold: '#D9A441',
  cyan: '#06B6D4',
  sky: '#38BDF8',
  red: '#EF4444',
  green: '#34D399',
  ink: '#F1F5F9',
  mute: '#94A3B8',
} as const;

const DOCU_CINEMA_GRADE: Grade = {
  sat: 0.94,
  con: 0.34,
  lift: [0.018, 0.026, 0.044],
  gain: [1.03, 1.01, 1.0],
};

/** Không gian kiến trúc tối vừa: vẫn đọc rõ khối trong vùng tối, không vignette, không hạt, không VHS. */
export const DOCU_CINEMA: StudioLightingPreset = {
  ...DOCU_CINEMA_GRADE,
  grade: DOCU_CINEMA_GRADE,
  amb: [0.15, 0.17, 0.215],
  sky: [0.11, 0.13, 0.17],
  fog: DOCU.night,
  fd: 24,
  fmax: 0.6,
  L: [
    // Key vàng ấm
    {p: [-2.6, 3.9, -1.6], c: [1.5, 1.08, 0.62], r: 6},
    // Fill xanh công nghệ phía đối diện
    {p: [3.6, 2.4, -1.4], c: [0.2, 0.5, 0.72], r: 7},
    // Rim lạnh phía sau tách chủ thể khỏi nền
    {p: [1.6, 3.2, 5.4], c: [0.5, 0.95, 1.25], r: 6},
  ],
  film: {vig: 0, grain: 0, dust: 0, bg: DOCU.night},
};

/** Tạo nhanh Env DOCU_CINEMA cho một camera (mỗi cảnh truyền L riêng theo vị trí đèn trong phòng) */
export const docuCinemaEnv = (c: HCam, o: Partial<Omit<Env, 'c'>> = {}): Env => ({
  c,
  amb: o.amb ?? DOCU_CINEMA.amb,
  sky: o.sky ?? DOCU_CINEMA.sky,
  L: o.L ?? DOCU_CINEMA.L,
  fog: o.fog ?? DOCU_CINEMA.fog,
  fd: o.fd ?? DOCU_CINEMA.fd,
  fmax: o.fmax ?? DOCU_CINEMA.fmax,
  gr: o.gr ?? DOCU_CINEMA.grade,
});

/** Đèn viền: d = hướng TỪ vật TỚI đèn (thế giới), k = độ mạnh 0..1 */
export type Rim = {col: string; d: V3; k?: number; pw?: number};
/** Bọc một vật liệu bằng viền sáng fresnel có hướng, giữ nét ở cả bản xem nhanh lẫn bản xuất */
export const rimMat = (m: Mat, rims: Rim[]): Mat => {
  const R = rims.map((r) => {
    const l = Math.hypot(r.d[0], r.d[1], r.d[2]) || 1;
    return {c: hx(r.col), x: r.d[0] / l, y: r.d[1] / l, z: r.d[2] / l, k: r.k ?? 0.7, pw: r.pw ?? 2.6};
  });
  return (h) => {
    m(h);
    const e = 1 - Math.min(1, Math.abs(h.nx * h.dx + h.ny * h.dy + h.nz * h.dz));
    for (const r of R) {
      const t = clamp((h.nx * r.x + h.ny * r.y + h.nz * r.z + 0.15) / 0.9);
      const w = Math.pow(e, r.pw) * t * r.k;
      if (w < 0.004) continue;
      mixc(h, r.c, w);
      h.em = Math.min(1, h.em + w * (1 - h.em));
    }
  };
};

/** Các preset chỉnh màu tham khảo bổ sung */
export const G_DAY: Grade = {sat: 0.94, con: 0.2, lift: [0.03, 0.032, 0.032], gain: [1.03, 1.01, 0.97]};
export const G_SNOW: Grade = {sat: 0.65, con: 0.42, lift: [0.03, 0.036, 0.042], gain: [0.99, 1.01, 1.03]};
export const G_XRAY: Grade = {sat: 0.45, con: 0.34, lift: [0.014, 0.02, 0.026], gain: [0.97, 1.01, 1.04]};
export const G_WARD: Grade = {sat: 0.84, con: 0.36, lift: [0.016, 0.019, 0.022], gain: [1.0, 1.01, 0.99]};
export const G_DOC: Grade = {sat: 0.88, con: 0.32, lift: [0.018, 0.016, 0.014], gain: [1.03, 1.0, 0.95]};
export const G_HOME: Grade = {sat: 1.0, con: 0.24, lift: [0.028, 0.024, 0.02], gain: [1.04, 1.0, 0.92]};

/* ═════════════ KHUNG HÌNH STUDIO SẠCH & FILM ═════════════ */
const GRAIN = Array.from({length: 230}, (_, i) => ({
  x: rnd(i * 3.1) * 148,
  y: rnd(i * 5.7 + 1) * 148,
  r: 0.35 + rnd(i * 7.3) * 0.5,
  l: rnd(i * 9.7) > 0.5,
  o: 0.1 + rnd(i * 4.4) * 0.28,
}));

export type FilmP = {
  f: number;
  /** mặc định 0 theo chuẩn CLEAN_STUDIO (không vignette tối đen) */
  vig?: number;
  /** mặc định 0 theo chuẩn CLEAN_STUDIO (không hạt/nhiễu) */
  grain?: number;
  /** mặc định 0 theo chuẩn CLEAN_STUDIO (không bụi/xước) */
  dust?: number;
  slug?: string;
  title?: string;
  hud?: number;
  dark?: boolean;
  over?: React.ReactNode;
  children?: React.ReactNode;
  bg?: string;
  flash?: number;
  /** kích thước viewBox: mặc định 960×540 (16:9); Short có thể truyền [540, 960] */
  viewSize?: [number, number];
};

export const Film: React.FC<FilmP> = ({
  f,
  vig = CLEAN_STUDIO.film.vig,
  grain = CLEAN_STUDIO.film.grain,
  dust = CLEAN_STUDIO.film.dust,
  slug,
  title,
  hud = 0,
  dark = true,
  over,
  children,
  bg = CLEAN_STUDIO.film.bg,
  flash = 0,
  viewSize = [960, 540],
}) => {
  const [vw, vh] = viewSize;
  const id = useUid();
  const lite = isPreview();
  const hasGrain = !lite && grain > 0;
  const hasDust = !lite && dust > 0;
  const hasVig = vig > 0.004;
  const wx = hasGrain ? (rnd(Math.floor(f / 2) * 1.9) - 0.5) * 0.5 : 0;
  const wy = hasGrain ? (rnd(Math.floor(f / 2) * 3.7) - 0.5) * 0.6 : 0;
  const scr = hasDust && rnd(Math.floor(f / 26) * 5.3) > 0.62 ? 60 + rnd(Math.floor(f / 26) * 2.9) * (vw - 120) : -1;

  return (
    <svg viewBox={`0 0 ${vw} ${vh}`} width="100%" height="100%" style={{position: 'absolute', inset: 0, background: bg}}>
      <defs>
        {hasVig && (
          <radialGradient id={`${id}v`} cx="50%" cy="48%" r="72%">
            <stop offset="0.46" stopColor="#000000" stopOpacity={0} />
            <stop offset="0.78" stopColor="#000000" stopOpacity={f2(0.34 * vig)} />
            <stop offset="1" stopColor="#000000" stopOpacity={f2(0.95 * vig)} />
          </radialGradient>
        )}
        {hasGrain && (
          <pattern
            id={`${id}g`}
            width="148"
            height="148"
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${Math.round(rnd(f * 1.7) * 148)} ${Math.round(rnd(f * 2.9 + 4) * 148)})`}
          >
            {GRAIN.map((s, i) => (
              <circle key={i} cx={f1(s.x)} cy={f1(s.y)} r={f2(s.r)} fill={s.l ? '#ffffff' : '#000000'} opacity={f2(s.o)} />
            ))}
          </pattern>
        )}
      </defs>
      <rect width={vw} height={vh} fill={bg} />
      <g transform={wx !== 0 || wy !== 0 ? `translate(${f2(wx)} ${f2(wy)})` : undefined}>{children}</g>
      {hasGrain && <rect width={vw} height={vh} fill={`url(#${id}g)`} opacity={f2(0.3 * grain)} />}
      {hasDust && (
        <g opacity={f2(dust)}>
          {scr > 0 && <rect x={f1(scr + Math.sin(f * 0.7) * 0.8)} y={0} width={0.7} height={vh} fill="#ffffff" opacity={0.16} />}
          {[0, 1, 2].map((i) => {
            const k = f * 3 + i;
            return rnd(k * 1.3) > 0.72 ? (
              <path
                key={i}
                d={`M${f1(rnd(k) * (vw - 20))} ${f1(rnd(k * 2.1) * (vh - 20))}q${f1(rnd(k * 3) * 8 - 4)} ${f1(rnd(k * 4) * 6)} ${f1(rnd(k * 5) * 5)} ${f1(3 + rnd(k * 6) * 9)}`}
                stroke={rnd(k * 7) > 0.4 ? '#0a0a0a' : '#f4f0e4'}
                strokeWidth={f2(0.6 + rnd(k * 8))}
                fill="none"
                opacity={0.5}
              />
            ) : null;
          })}
        </g>
      )}
      {hasVig && <rect width={vw} height={vh} fill={`url(#${id}v)`} pointerEvents="none" />}
      {flash > 0.004 && <rect width={vw} height={vh} fill="#ffffff" opacity={f2(clamp(flash))} />}
      {hud > 0.01 && <Hud k={hud} title={title} slug={slug} dark={dark} vw={vw} />}
      {over}
    </svg>
  );
};

/** Alias tường minh cho khung hình sạch 100 % không nhiễu, không vignette */
export const StudioFrame: React.FC<Omit<FilmP, 'vig' | 'grain' | 'dust'>> = (props) => (
  <Film {...props} vig={0} grain={0} dust={0} />
);

/* ═════════════ HUD HIỆN ĐẠI TỐI GIẢN ═════════════ */
/** Thanh nhãn đầu khung tối giản */
export const Hud: React.FC<{k?: number; title?: string; slug?: string; dark?: boolean; vw?: number}> = ({
  k = 1,
  title = 'EDUTAINMENT 3D',
  slug,
  dark = true,
  vw = 960,
}) => {
  const fg = dark ? '#111827' : '#f8fafc';
  const sub = dark ? '#475569' : '#cbd5e1';
  const accent = '#2563eb';
  return (
    <g fontFamily={SANS} opacity={f2(clamp(k))}>
      <rect x={28} y={24} width={4} height={18} rx={2} fill={accent} />
      <text x={40} y={38} fontSize={12.5} fontWeight={700} fill={fg} letterSpacing={1.4}>
        {title}
      </text>
      {slug && (
        <text x={vw - 28} y={38} textAnchor="end" fontSize={12} fontWeight={600} fill={sub} letterSpacing={0.8}>
          {slug}
        </text>
      )}
    </g>
  );
};

/** Định dạng giây thành MM:SS (hoặc HH:MM:SS) không NaN */
export const formatClock = (sec: number, showHours = false): string => {
  const safe = Number.isFinite(sec) ? Math.max(0, Math.floor(sec)) : 0;
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return showHours || h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

/** Đồng hồ hiện đại tối giản (chạy theo frame hoặc chuỗi thời gian tuỳ chỉnh, 0 <filter>) */
export const StudioClock: React.FC<{
  f?: number;
  fps?: number;
  text?: string;
  label?: string;
  x?: number;
  y?: number;
  align?: 'left' | 'right';
  accent?: string;
  dark?: boolean;
  k?: number;
}> = ({f = 0, fps = 30, text, label, x = 932, y = 24, align = 'right', accent = '#2563eb', dark = true, k = 1}) => {
  if (k <= 0.01) return null;
  const timeStr = text ?? formatClock(f / Math.max(1, fps));
  const w = label ? Math.max(122, label.length * 7.2 + timeStr.length * 8.5 + 34) : Math.max(88, timeStr.length * 9.5 + 32);
  const h = 30;
  const bx = align === 'right' ? x - w : x;
  const bg = dark ? '#ffffff' : '#0f172a';
  const stroke = dark ? '#cbd5e1' : '#334155';
  const fg = dark ? '#0f172a' : '#f8fafc';
  const sub = dark ? '#64748b' : '#94a3b8';

  return (
    <g opacity={f2(clamp(k))}>
      <rect x={f1(bx)} y={f1(y)} width={f1(w)} height={h} rx={7} fill={bg} fillOpacity={0.92} stroke={stroke} strokeWidth={1} />
      <circle cx={f1(bx + 14)} cy={f1(y + h / 2)} r={3.6} fill={accent} />
      {label && (
        <text x={f1(bx + 24)} y={f1(y + 19.5)} fontFamily={SANS} fontSize={11} fontWeight={700} fill={sub} letterSpacing={0.8}>
          {label}
        </text>
      )}
      <text
        x={f1(bx + w - 12)}
        y={f1(y + 20)}
        textAnchor="end"
        fontFamily={TYPE}
        fontSize={14}
        fontWeight={700}
        fill={fg}
        letterSpacing={0.6}
      >
        {timeStr}
      </text>
    </g>
  );
};

/** Thanh đo thông số hiện đại tối giản (áp suất, nhiệt độ, xác suất, tiến độ...) */
export const MetricBar: React.FC<{
  label: string;
  value: number;
  displayValue?: string;
  unit?: string;
  x?: number;
  y?: number;
  width?: number;
  color?: string;
  dark?: boolean;
  k?: number;
}> = ({
  label,
  value,
  displayValue,
  unit = '',
  x = 28,
  y = 58,
  width = 216,
  color = '#2563eb',
  dark = true,
  k = 1,
}) => {
  if (k <= 0.01) return null;
  const v = clamp(Number.isFinite(value) ? value : 0, 0, 1);
  const bg = dark ? '#ffffff' : '#0f172a';
  const stroke = dark ? '#cbd5e1' : '#334155';
  const track = dark ? '#e2e8f0' : '#1e293b';
  const fg = dark ? '#0f172a' : '#f8fafc';
  const sub = dark ? '#475569' : '#94a3b8';
  const pad = 12;
  const barW = Math.max(20, width - pad * 2);
  const valText = displayValue ?? `${Math.round(v * 100)}${unit || '%'}`;

  return (
    <g opacity={f2(clamp(k))}>
      <rect x={f1(x)} y={f1(y)} width={f1(width)} height={46} rx={8} fill={bg} fillOpacity={0.92} stroke={stroke} strokeWidth={1} />
      <text x={f1(x + pad)} y={f1(y + 19)} fontFamily={SANS} fontSize={11.5} fontWeight={700} fill={sub} letterSpacing={0.6}>
        {label}
      </text>
      <text x={f1(x + width - pad)} y={f1(y + 19)} textAnchor="end" fontFamily={TYPE} fontSize={12.5} fontWeight={700} fill={fg}>
        {valText}
      </text>
      <rect x={f1(x + pad)} y={f1(y + 28)} width={f1(barW)} height={7} rx={3.5} fill={track} />
      {v > 0.002 && <rect x={f1(x + pad)} y={f1(y + 28)} width={f1(Math.max(4, barW * v))} height={7} rx={3.5} fill={color} />}
    </g>
  );
};

/** Cụm HUD tổng hợp tối giản: tiêu đề góc trái + đồng hồ góc phải + danh sách thanh đo thông số */
export const StudioHud: React.FC<{
  f: number;
  fps?: number;
  title?: string;
  clockText?: string;
  clockLabel?: string;
  metrics?: Array<{label: string; value: number; displayValue?: string; unit?: string; color?: string}>;
  dark?: boolean;
  k?: number;
  vw?: number;
}> = ({f, fps = 30, title, clockText, clockLabel, metrics = [], dark = true, k = 1, vw = 960}) => {
  if (k <= 0.01) return null;
  return (
    <g opacity={f2(clamp(k))}>
      {title && <Hud k={1} title={title} dark={dark} vw={vw} />}
      <StudioClock f={f} fps={fps} text={clockText} label={clockLabel} x={vw - 28} y={20} align="right" dark={dark} />
      {metrics.map((m, idx) => (
        <MetricBar
          key={`${m.label}-${idx}`}
          label={m.label}
          value={m.value}
          displayValue={m.displayValue}
          unit={m.unit}
          color={m.color}
          dark={dark}
          x={28}
          y={56 + idx * 54}
        />
      ))}
    </g>
  );
};

/* ═════════════ PHỤ ĐỀ GỌN SẠCH ═════════════ */
export const wrapText = (t: string, n: number): string[] => {
  const o: string[] = [];
  let c = '';
  for (const w of t.split(' ')) {
    if (c && (c + ' ' + w).length > n) {
      o.push(c);
      c = w;
    } else c = c ? `${c} ${w}` : w;
  }
  if (c) o.push(c);
  return o;
};

const bal = (t: string, n: number): string[] => {
  const L = wrapText(t, n);
  if (L.length !== 2) return L;
  let b = L;
  for (let m = Math.ceil(t.length / 2); m <= n; m++) {
    const q = wrapText(t, m);
    if (q.length === 2) {
      b = q;
      break;
    }
  }
  return b;
};

/** cắt câu dài thành các nhịp ≤ 2 dòng, chia theo số chữ, ưu tiên ngắt ở dấu phẩy, không để dòng mồ côi */
export const splitCap = (t: string, n = 56): string[][] => {
  const L = wrapText(t, n);
  if (L.length <= 2) return [bal(t, n)];
  const W = t.split(' '),
    parts = Math.ceil(L.length / 2),
    out: string[][] = [];
  let i = 0;
  for (let p = 0; p < parts; p++) {
    const rest = W.length - i,
      want = Math.round(rest / (parts - p));
    let j = i + want;
    if (p < parts - 1) {
      let best = 99;
      for (let k = i + 3; k < W.length - 2; k++) {
        const pen = Math.abs(k - (i + want)) - (/[,.;:]$/.test(W[k - 1]) ? 3.5 : 0);
        if (pen < best && wrapText(W.slice(i, k).join(' '), n).length <= 2) {
          best = pen;
          j = k;
        }
      }
    } else j = W.length;
    out.push(bal(W.slice(i, j).join(' '), n));
    i = j;
  }
  return out;
};

const CAPY = 506;
export const CapLines: React.FC<{
  lines: string[];
  size?: number;
  y?: number;
  x?: number;
  fill?: string;
  stroke?: string;
  font?: string;
  w?: number;
  ls?: number;
}> = ({lines, size = 21, y = CAPY, x = 480, fill = '#ffffff', stroke = '#0f172a', font = SANS, w = 700, ls = 0}) => (
  <g
    textAnchor="middle"
    fontFamily={font}
    fontWeight={w}
    fontSize={size}
    fill={fill}
    letterSpacing={ls}
    stroke={stroke}
    strokeWidth={size * 0.2}
    strokeLinejoin="round"
    paintOrder="stroke"
  >
    {lines.map((l, i) => (
      <text key={i} x={x} y={y - (lines.length - 1 - i) * (size + 5)}>
        {l}
      </text>
    ))}
  </g>
);

/** Phụ đề hiện đại gọn sạch có nền bán trong suốt mảnh dễ đọc trên cả nền sáng và nền tối */
export const CleanCap: React.FC<{
  text: string;
  f: number;
  dur: number;
  y?: number;
  x?: number;
  maxChars?: number;
  size?: number;
  pill?: boolean;
}> = ({text, f, dur, y = 500, x = 480, maxChars = 54, size = 20, pill = true}) => {
  const P = splitCap(text, maxChars);
  const T = Math.max(1, P.reduce((s, p) => s + p.join(' ').length, 0));
  let a = 0;
  for (let i = 0; i < P.length; i++) {
    const n = P[i].join(' ').length / T,
      b = a + n;
    if (f < b * dur || i === P.length - 1) {
      const l = f - a * dur,
        r = b * dur - f;
      const o = Math.min(i === 0 ? sm((l + 4) / 5) : sm((l + 1) / 3), i === P.length - 1 ? sm((r + 6) / 5) : 1);
      const lines = P[i];
      const maxLen = Math.max(...lines.map((ln) => ln.length));
      const boxW = Math.min(860, Math.max(160, maxLen * (size * 0.56) + 36));
      const lineH = size + 6;
      const boxH = lines.length * lineH + 14;
      const topY = y - (lines.length - 1) * lineH - size - 6;
      return (
        <g opacity={f2(o)}>
          {pill && <rect x={f1(x - boxW / 2)} y={f1(topY)} width={f1(boxW)} height={f1(boxH)} rx={10} fill="#0f172a" fillOpacity={0.78} />}
          <g textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={size} fill="#ffffff">
            {lines.map((ln, idx) => (
              <text key={idx} x={x} y={y - (lines.length - 1 - idx) * lineH}>
                {ln}
              </text>
            ))}
          </g>
        </g>
      );
    }
    a = b;
  }
  return null;
};

export const ViCap: React.FC<{text: string; f: number; dur: number}> = ({text, f, dur}) => {
  const P = splitCap(text),
    T = Math.max(1, P.reduce((s, p) => s + p.join(' ').length, 0));
  let a = 0;
  for (let i = 0; i < P.length; i++) {
    const n = P[i].join(' ').length / T,
      b = a + n;
    if (f < b * dur || i === P.length - 1) {
      const l = f - a * dur,
        r = b * dur - f,
        o = Math.min(i === 0 ? sm((l + 4) / 5) : sm((l + 1) / 3), i === P.length - 1 ? sm((r + 6) / 5) : 1);
      return (
        <g opacity={f2(o)}>
          <CapLines lines={P[i]} />
        </g>
      );
    }
    a = b;
  }
  return null;
};

export const EnCap: React.FC<{en: string; vi: string; f: number; dur: number}> = ({en, vi, f, dur}) => {
  const o = Math.min(sm((f + 3) / 4), sm((dur + 5 - f) / 5)),
    V = bal(vi, 58),
    E = bal(en, 60);
  return (
    <g opacity={f2(o)}>
      <CapLines lines={V} size={19.5} />
      <CapLines lines={E} size={17} y={CAPY - V.length * 24.5 - 2} fill="#e2e8f0" font={TYPE} />
    </g>
  );
};

/* ═════════════ LỚP PHỤ TRONG CẢNH ═════════════ */
/** quầng sáng mềm tại một điểm 3D (dùng radialGradient thuần SVG, 0 <filter>) */
export const Glow: React.FC<{c: HCam; p: V3; r: number; ry?: number; col: string; k?: number}> = ({c, p, r, ry, col, k = 1}) => {
  const id = useUid(),
    z = depthOf(c, p);
  if (z < 0.15 || k <= 0.005) return null;
  const q = pj(c, p),
    s = c.F / z;
  if (q[0] < -r * s - 60 || q[0] > 1020 + r * s || q[1] < -r * s - 60 || q[1] > 600 + r * s) return null;
  return (
    <g>
      <radialGradient id={id}>
        <stop offset="0" stopColor={col} stopOpacity={f2(clamp(0.8 * k))} />
        <stop offset="0.2" stopColor={col} stopOpacity={f2(clamp(0.4 * k))} />
        <stop offset="0.55" stopColor={col} stopOpacity={f2(clamp(0.11 * k))} />
        <stop offset="1" stopColor={col} stopOpacity={0} />
      </radialGradient>
      <ellipse cx={f1(q[0])} cy={f1(q[1])} rx={f1(r * s)} ry={f1((ry ?? r) * s)} fill={`url(#${id})`} />
    </g>
  );
};

/** hạt lơ lửng trong khối không khí 3D */
export const Motes: React.FC<{
  c: HCam;
  f: number;
  box: [V3, V3];
  n?: number;
  k?: number;
  col?: string;
  vy?: number;
  wind?: number;
  r?: number;
}> = ({c, f, box, n = 22, k = 0.6, col = '#e2e8f0', vy = 0.03, wind = 0, r = 0.0022}) => (
  <g fill={col}>
    {Array.from({length: isPreview() ? Math.ceil(n / 2) : n}, (_, i) => {
      const H = box[1][1] - box[0][1],
        t = (((rnd(i * 3.3) + (f / 30) * (vy / H) * (0.7 + 0.6 * rnd(i))) % 1) + 1) % 1,
        Wx = box[1][0] - box[0][0];
      const x = (((rnd(i * 5.1) + ((f / 30) * wind) / Wx) % 1) + 1) % 1;
      const p: V3 = [
          box[0][0] + x * Wx + Math.sin(f * 0.03 + i) * 0.04,
          box[1][1] - t * H,
          lerp(box[0][2], box[1][2], rnd(i * 7.7)),
        ],
        z = depthOf(c, p);
      if (z < 0.25) return null;
      const q = pj(c, p);
      if (q[0] < -5 || q[0] > 965 || q[1] < -5 || q[1] > 545) return null;
      return (
        <circle
          key={i}
          cx={f1(q[0])}
          cy={f1(q[1])}
          r={f2(Math.min(4.5, (r * c.F) / z))}
          opacity={f2(k * (0.3 + 0.7 * rnd(i * 9)) * Math.min(1, 6 * Math.min(t, 1 - t)))}
        />
      );
    })}
  </g>
);

export const Fade: React.FC<{k: number; col?: string}> = ({k, col = '#ffffff'}) =>
  k <= 0.004 ? null : <rect x={-20} y={-20} width={1000} height={580} fill={col} opacity={f2(clamp(k))} />;

/** tem thời gian kiểu lịch trình gọn sạch */
export const TimeTag: React.FC<{f: number; at?: number; t: string; sub?: string; dark?: boolean}> = ({f, at = 6, t, sub, dark = true}) => {
  const n = Math.floor(clamp((f - at) / 2.2, 0, t.length)),
    k = ramp(f, at + 14, 10),
    c = dark ? '#0f172a' : '#f8fafc';
  if (f < at) return null;
  return (
    <g
      fontFamily={TYPE}
      fontWeight={700}
      fill={c}
      stroke={dark ? 'none' : '#0f172a'}
      strokeWidth={dark ? 0 : 2.4}
      strokeOpacity={0.55}
      paintOrder="stroke"
    >
      <text x={30} y={80} fontSize={30}>
        {t.slice(0, n)}
      </text>
      {sub && (
        <text x={31} y={100} fontSize={14} opacity={f2(k)} fontFamily={SANS} fontWeight={700}>
          {sub}
        </text>
      )}
    </g>
  );
};
