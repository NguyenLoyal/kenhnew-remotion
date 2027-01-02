/** TẬP #5 · NỀN DÙNG CHUNG: bảng màu, phông, sân khấu 3 đèn, máy quay theo nhịp, dán chữ lên mặt phẳng 3D.
 *  Chép theo mẫu vàng `src/ep04_lostpilots/` (AGENTS.md mục 6): các khối nền tảng (Stage, cutCam, Warp, HUD, giấy hồ sơ) được IMPORT chỉ-đọc từ tập 4,
 *  tập 5 không sửa tệp nào của tập 4. Phông: dùng đúng bộ phông OFL đóng kèm tập 4 (public/ep04_lostpilots/fonts/), nạp MỀM:
 *  máy nào thiếu phông thì vẫn render bằng phông dự phòng, không huỷ render. */
import React from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import {plainMat, type Mat} from '../core/CoreRay';
import {hx} from '../core/CoreEng';
import {C4, FONT_FILES} from '../ep04_lostpilots/Ep04Assets';

export {C4, DATA, DISP, SERIF, HM, M, RayPx, RayQ, Stage, OnFace, Warp, cover, cutCam, every, face, faceDeg, faceQuad, glowMat, seam, skew, yawFr, type Cut, type Face, type StageP} from '../ep04_lostpilots/Ep04Assets';

/** bảng màu tập 5 = bảng màu tập 4 (xanh đêm hàng không, cam hộp đen CHỈ cho lỗi) + vài sắc phòng máy */
export const C5 = {...C4, rack: '#1B1F26', rackHi: '#2A303A', led: '#58D68D', ledRed: '#FF3B2E', tape: '#D9D2C1', cobalt: '#3C7BE0'} as const;

let fontsP: Promise<unknown> | null = null;
/** nạp phông một lần; lỗi tải (thiếu tệp) thì vẫn cho render tiếp bằng phông dự phòng */
export const useFonts5 = () => {
  const [h] = React.useState(() => (typeof document === 'undefined' ? null : delayRender('ep05 fonts', {timeoutInMilliseconds: 20000})));
  React.useEffect(() => {
    if (h === null) return;
    if (!fontsP) fontsP = globalThis.Promise.allSettled(FONT_FILES.map(([fam, w, file]) => new FontFace(fam, `url(${staticFile(`ep04_lostpilots/fonts/${file}`)}) format('woff2')`, {weight: w}).load().then((x) => { document.fonts.add(x); })));
    fontsP.then(() => continueRender(h), () => continueRender(h));
  }, [h]);
};

/* ═════════════ VẬT LIỆU PHÒNG MÁY ═════════════ */
/** thép sơn tĩnh điện mờ (vỏ tủ rack), có hạt sần */
export const powder = (col: string, gl = 0.08): Mat => plainMat(col, gl, 12, {n: 0.12, fr: 30, grit: 0.06});
export const MAT5 = {
  rack: powder('#1E222A'),
  rackEdge: powder('#343B47', 0.12),
  rail: plainMat('#6E7580', 0.26, 18, {n: 0.1, fr: 40, grit: 0.04}),
  blank: powder('#15181E', 0.05),
  server: powder('#1F232A', 0.1),
  bezel: plainMat('#101217', 0.06, 10, {n: 0.1, fr: 40, grit: 0.04}),
  cable: plainMat('#1C2633', 0.12, 14, {n: 0.18, fr: 60, grit: 0.05}),
  cableY: plainMat('#8A6A1E', 0.1, 12, {n: 0.16, fr: 60, grit: 0.05}),
  tray: plainMat('#5B6370', 0.2, 16, {n: 0.12, fr: 24, grit: 0.05}),
  concrete: plainMat('#2B313B', 0.04, 8, {n: 0.22, fr: 6, grit: 0.08}),
};
export const RGB = (s: string) => hx(s);
