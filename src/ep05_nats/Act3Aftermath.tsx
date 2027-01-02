/** PHẦN 3 · AFTERMATH f10770–f15720:
 *  (a) thẻ hồ sơ điều trần 2D sáng màu: cột trái Martin Rolfe (NATS CEO) với hai câu trích đúng như kịch bản; cột phải Willie Walsh (IATA) và Michael O'Leary (Ryanair);
 *  (b) cú lật 2018 vs 2021 (CAA CAP2993, Phụ lục F): hai dây chuyền kiểm duyệt song song, bản 2018 gạt FBU37M sang khay MANUAL REVIEW và chạy tiếp, bản viết lại 2021 bỏ bước kiểm nên dừng đỏ; điểm nhanh tiền lệ DEC 2014 SWANWICK;
 *  (c) bảng tài chính 2D tỉ lệ thật: £65M hoá đơn của các hãng cạnh £1.8M tiền phạt NATS, ô REIMBURSED TO AIRLINES: £0, thẻ +26% REAL CHARGE INCREASE;
 *  (d) cú kết 2026: ba thẻ ngày nối tiếp trên nền phòng máy.
 *  Câu trích phía IATA / Ryanair để trống trong RIGHT_QUOTES vì kịch bản chưa chốt nguyên văn: không bịa lời người thật. */
import React from 'react';
import {add3, clamp, ez, f1, f2, lerp, rnd, type V3} from '../core/CoreEng';
import {bump, emitMat, fbm, mulc, n3, plainMat, setc, type Mat, type Scn} from '../core/CoreRay';
import {easeOutExpo} from '../rules/motionTokens';
import {C5, DATA, DISP, OnFace, SERIF, Stage, cutCam, every, seam} from './Ep05Assets';
import {PLAN, PlanInk, RK, planFace, planSheet, rack, rackFaces, rackOver, roomLights, serverRoom} from './Ep05Sets';
import {DIP, EP05_TOTAL, T} from './timings';
import {Bracket, Illus, Lab, Pin3, mark, vis} from './Ep05Hud';
import {RA, RB, pairState} from './Act0Hook';
import {Desk, Marker, P4, Page, T as Tx, Tagged, cam2, thud, type K2} from '../ep04_lostpilots/Ep04Paper';
import {Chapter, type Shot} from '../ep04_lostpilots/Ep04Timeline';

/* ═════════════ SÓNG ÂM MINH HOẠ ═════════════ */
/** chưa có giọng thật: sóng âm dựng từ nhiễu có nhịp (ghi rõ WAVEFORM: ILLUSTRATION). Khi có voice_env_ep05.json thì thay `amp` bằng biên độ đo thật */
const amp = (t: number, sd: number) => { const w = Math.floor(t / 7); const on = rnd(w * 3.1 + sd) > 0.22 ? 1 : 0.08; return on * (0.25 + 0.75 * rnd(Math.floor(t) * 1.7 + sd)) * (0.6 + 0.4 * Math.sin(t * 0.21 + sd)); };
const WaveIllus: React.FC<{f: number; x: number; y: number; w: number; h: number; sd: number; col?: string; live?: boolean}> = ({f, x, y, w, h, sd, col = P4.blue, live = true}) => {
  let d = '', g = '';
  const N = Math.floor(w / 4);
  for (let i = 0; i < N; i++) { const t = (live ? f : 0) - N + i, a = Math.max(0.04, amp(t, sd)) * h * 0.5, X = x + i * 4; (i > N * 0.82 ? (g += `M${f1(X)} ${f1(y - a)}V${f1(y + a)}`) : (d += `M${f1(X)} ${f1(y - a)}V${f1(y + a)}`)); }
  return <g strokeLinecap="round" strokeWidth={2}><path d={d} stroke={col} /><path d={g} stroke={P4.line} /><path d={`M${f1(x + w * 0.82)} ${f1(y - h * 0.62)}V${f1(y + h * 0.62)}`} stroke={P4.hl} strokeWidth={2} /></g>;
};

/* ═════════════ (a) THẺ ĐIỀU TRẦN ═════════════ */
/** lời trích phía hãng bay: điền nguyên văn khi kịch bản chốt ([dòng, người nói]); để trống thì chỉ hiện bảng tên + sóng âm */
export const RIGHT_QUOTES: [string, 'walsh' | 'oleary'][] = [];
const rule = (x0: number, x1: number, y: number, w = 1, c = P4.line) => <path d={`M${x0} ${y}H${x1}`} stroke={c} strokeWidth={w} />;
const Hearing: Shot['C'] = ({f, end}) => {
  const t0 = T('part3.hearing'), r1 = T('part3.rolfe1'), r2 = T('part3.rolfe2'), rt = T('part3.right'), k = easeOutExpo(clamp((f - t0) / 16));
  const K: K2[] = [{at: t0, v: [480, 272, 1.0], to: [476, 270, 1.04]}, {at: r1 - 6, v: [300, 250, 1.42], to: [296, 252, 1.48], mv: 16}, {at: r2 - 6, v: [300, 330, 1.42], to: [304, 334, 1.48], mv: 14}, {at: rt - 6, v: [660, 280, 1.3], to: [668, 282, 1.36], mv: 20}];
  mark('paper', f, t0);
  const name = (x: number, y: number, n: string, r: string, at: number, sd: number) => { const o = vis(f, at); return <g opacity={f2(o)} transform={`translate(${f1(x + 16 * (1 - o))} ${y})`}><rect width={330} height={124} fill="#EFE7D4" stroke={P4.line} strokeWidth={1} /><rect width={5} height={124} fill={P4.stamp} /><Tx x={20} y={38} s={28} t={n} w={700} ls={0.4} /><Tx x={20} y={62} s={14.5} t={r} ls={1.4} c={P4.soft} /><WaveIllus f={f} x={20} y={96} w={290} h={30} sd={sd} col={P4.ink} live={f >= at} /></g>; };
  return (
    <Desk f={f}>
      <g transform={cam2(f, end, K)}><g transform={`translate(${f1(60 + 50 * (1 - k))} ${f1(48 + 20 * (1 - k))}) rotate(${f2(-0.5 + 1.4 * (1 - k))})`}>
        <g transform="translate(12 10) rotate(1.2)"><Page w={840} h={450} tint="#EEE3CB" /></g>
        <Page w={840} h={450} clip={640}>
          <Tx x={30} y={40} s={15} t="UK PARLIAMENT · COMMITTEE HEARING" ls={2} w={700} c={P4.ink} /><Tx x={810} y={40} s={12} t="QUOTED" ls={1.4} a="end" c={P4.soft} />{rule(30, 810, 52, 2.2, P4.ink)}
          {/* cột trái: CEO của NATS */}
          <rect x={30} y={70} width={400} height={356} fill={P4.blue} /><rect x={430} y={70} width={4} height={356} fill={P4.hl} />
          <Tx x={50} y={108} s={34} t="MARTIN ROLFE" w={700} c="#F4EEDF" ls={0.3} /><Tx x={50} y={132} s={15} t="CEO, NATS" ls={1.4} c="#AFC2DB" />
          {([['"One in 15 million"', r1], ['"Passed it to people"', r2]] as [string, number][]).map(([q, a], i) => { const o = vis(f, a), y = 206 + i * 86; return <g key={q}><Marker f={f} at={a + 14} x={48} y={y - 36} w={Math.min(360, q.length * 17.2)} h={44} o={0.36} col="#FFB27A" sd={i + 3} /><g opacity={f2(o)} transform={`translate(${f1(14 * (1 - o))} 0)`}><Tx x={50} y={y} s={36} t={q} ff={SERIF} w={600} c="#FFFFFF" ls={-0.3} /></g></g>; })}
          <g transform="translate(50 384)"><WaveIllus f={f} x={0} y={0} w={360} h={34} sd={5} col="#DCE6F2" live={f >= r1 && f < rt} /></g>
          {/* cột phải: các hãng bay */}
          <Tx x={466} y={98} s={15} t="THE AIRLINES" ls={2.2} w={700} c={P4.stamp} o={vis(f, rt - 10)} />
          {name(466, 116, 'WILLIE WALSH', 'DIRECTOR GENERAL, IATA', rt, 11)}
          {name(466, 262, "MICHAEL O'LEARY", 'CEO, RYANAIR', rt + 12, 19)}
          {RIGHT_QUOTES.map(([q, who], i) => <Tx key={i} x={486} y={(who === 'walsh' ? 180 : 326) + 0} s={18} t={q} ff={SERIF} w={600} o={vis(f, rt + 20 + i * 10)} />)}
        </Page>
      </g></g>
      <Tagged t="EDITORIAL RECREATION · WAVEFORM: ILLUSTRATION" />
      <rect x={36} y={420} width={300} height={74} fill={C5.night} opacity={f2(0.86 * vis(f, t0 + 4, t0 + 96))} />
      <Chapter f={f} at={t0 + 4} no="PART 3" title="AFTERMATH" />
    </Desk>
  );
};

/* ═════════════ (b) HAI DÂY CHUYỀN KIỂM DUYỆT ═════════════ */
/** hai băng chuyền chạy theo +z: trái = bản 2018 (x = −0.85), phải = bản viết lại 2021 (x = +0.85); cổng kiểm ở z = GZ */
const LX = [-0.85, 0.85] as const, BY = 0.82, GZ = 0.6, Z0 = -2.2, Z1 = 3.4, SP = 0.0105, GAP = 0.55, TRAYX = -1.62;
const beltMat = (run: number): Mat => (h) => { const u = ((h.z - run) % 0.12 + 0.12) % 0.12; setc(h, [36, 38, 42], 0.9 + 0.12 * n3(h.x * 90, 1, h.z * 90)); if (u < 0.006) mulc(h, 0.7); bump(h, 200, 0.06); h.gk = 0.08; h.gl = 0.04; };
const frameMat = plainMat('#4C5562', 0.18, 14, {n: 0.1, fr: 30, grit: 0.05});
const legMat = plainMat('#2B3039', 0.12, 12, {n: 0.12, fr: 30, grit: 0.05});
const gateMat = plainMat('#C9CDD3', 0.1, 12, {n: 0.08, fr: 30, grit: 0.04});
const sheetMat: Mat = (h) => { setc(h, [214, 208, 194], 0.96 + 0.06 * n3(h.x * 90, h.y * 90, h.z * 90)); const g = every(h.z, 0.018); if (g < 0.003 && Math.abs(h.x - Math.round(h.x / 1.7) * 1.7) < 2) mulc(h, 0.86); h.gk = 0.02; h.ss = 0.2; };
const factoryFloor: Mat = (h) => { setc(h, [46, 50, 58], 0.86 + 0.2 * fbm(h.x * 0.9, 2, h.z * 0.9)); seam(h, Math.min(every(h.x, 1.2), every(h.z, 1.2)), 0.008, 0.45); bump(h, 60, 0.06); h.gk = 0.07; h.gl = 0.04; };
/** vị trí z của tờ thứ i trên băng `side`: tờ FBU37M (i = 0) chạm cổng đúng khung `hitAt`; băng dừng hẳn từ khung `stopAt` */
const sheetZ = (f: number, hitAt: number, i: number, stopAt = 1e9) => GZ + SP * (Math.min(f, stopAt) - hitAt) - i * GAP;
const line = (S: Scn, side: 0 | 1, f: number, o: {hit: number; stop?: number; err: number; divert?: number}) => {
  const x = LX[side], run = SP * Math.min(f, o.stop ?? 1e9);
  // khung băng: hai thành bên, chân đứng có đế, con lăn hai đầu
  S.grp(frameMat); for (const s of [-1, 1]) S.bx([x + s * 0.3 - 0.02, BY - 0.07, Z0], [x + s * 0.3 + 0.02, BY + 0.03, Z1], 0.006);
  S.grp(legMat); for (let z = Z0 + 0.3; z < Z1; z += 1.1) for (const s of [-1, 1]) { S.bx([x + s * 0.27 - 0.025, 0, z - 0.025], [x + s * 0.27 + 0.025, BY - 0.07, z + 0.025], 0.005).bx([x + s * 0.27 - 0.05, 0, z - 0.05], [x + s * 0.27 + 0.05, 0.015, z + 0.05], 0.004); }
  S.grp(frameMat); for (const z of [Z0 + 0.05, Z1 - 0.05]) S.cyl([x - 0.28, BY - 0.02, z], 0.56, 0.045, 0.045, {l: [0, 1, 0], u: [1, 0, 0], f: [0, 0, 1]}, 0.004);
  S.quad([x - 0.28, BY + 0.001, Z0], [0.56, 0, 0], [0, 0, Z1 - Z0], [0, 1, 0], beltMat(run), {ao: false});
  // cổng kiểm: hai trụ + xà ngang + đèn trạng thái
  S.grp(gateMat); S.bx([x - 0.36, 0, GZ - 0.05], [x - 0.32, 1.42, GZ + 0.05], 0.008).bx([x + 0.32, 0, GZ - 0.05], [x + 0.36, 1.42, GZ + 0.05], 0.008).bx([x - 0.36, 1.32, GZ - 0.07], [x + 0.36, 1.46, GZ + 0.07], 0.01);
  S.grp(emitMat(o.err > 0.5 ? '#FF3B2E' : '#58D68D', o.err > 0.5 ? 0.55 + 0.45 * Math.sin(f * 0.4) : 0.85), {cast: false, ao: 0}); S.bx([x - 0.3, 1.3, GZ - 0.075], [x + 0.3, 1.32, GZ - 0.068], 0.003);
  S.grp(plainMat('#1A1D22', 0.08, 10)); S.cyl([x + 0.33, 1.46, GZ], 0.04, 0.03, 0.03, undefined, 0.004);
  S.grp(emitMat(o.err > 0.5 ? '#FF3B2E' : '#58D68D', 0.8), {cast: false, ao: 0}); S.cyl([x + 0.33, 1.5, GZ], 0.07, 0.024, 0.02, undefined, 0.008);
  // các tờ kế hoạch bay khác trên băng (i ≥ 1): tờ thường, không in chữ
  S.grp(sheetMat, {cast: true});
  for (let i = 1; i < 12; i++) { const z = sheetZ(f, o.hit, i, o.stop); if (z < Z0 + 0.15 || z > Z1 - 0.15) continue; S.box([x + 0.02 * Math.sin(i * 2.1), BY + 0.004, z], [PLAN.w / 2, 0.0015, PLAN.h / 2], 0.0006, {l: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1]}); }
  for (let i = -6; i < 0; i++) { const z = sheetZ(f, o.hit, i, o.stop); if (z < Z0 + 0.15 || z > Z1 - 0.15) continue; S.box([x + 0.02 * Math.sin(i * 2.1), BY + 0.004, z], [PLAN.w / 2, 0.0015, PLAN.h / 2], 0.0006, {l: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1]}); }
  // tay gạt (chỉ bản 2018): xoay quanh trụ ở mép trái cổng
  if (side === 0) {
    const a = o.divert ?? 0, piv: V3 = [x - 0.31, BY + 0.06, GZ + 0.12], dir: V3 = [Math.sin(lerp(0.2, 1.35, a)), 0, -Math.cos(lerp(0.2, 1.35, a))];
    S.grp(plainMat('#D9A441', 0.14, 14, {n: 0.08, fr: 30, grit: 0.04})); S.cyl(add3(piv, [0, -0.06, 0]), 0.1, 0.025, 0.025, undefined, 0.004); S.cap(piv, add3(piv, dir, 0.42), 0.018);
    // khay MANUAL REVIEW cạnh băng
    S.grp(plainMat('#5B6370', 0.2, 16, {n: 0.12, fr: 24, grit: 0.05})); S.bx([TRAYX - 0.24, 0, GZ - 0.24], [TRAYX + 0.24, 0.62, GZ + 0.3], 0.01);
    S.grp(plainMat('#1A1D22', 0.06, 10), {cast: false}); S.bx([TRAYX - 0.2, 0.56, GZ - 0.2], [TRAYX + 0.2, 0.63, GZ + 0.26], 0.004);
  }
};
/** tờ FBU37M: theo băng tới cổng; bản 2018 bị gạt sang khay, bản 2021 kẹt ở cổng */
const hero = (f: number, side: 0 | 1, hit: number, stop?: number): {c: V3; tilt: number} => {
  const x = LX[side], z = sheetZ(f, hit, 0, stop);
  if (side === 1 || f < hit) return {c: [x, BY + 0.0055, Math.min(z, side === 1 ? GZ - 0.12 : z)], tilt: 0};
  const u = ez(clamp((f - hit) / 30)), v = ez(clamp((f - hit - 24) / 16));
  return {c: [lerp(x, TRAYX + 0.02, u), lerp(BY + 0.0055, 0.64, v) + 0.12 * Math.sin(u * Math.PI) * (1 - v), GZ - 0.02 + 0.04 * u], tilt: -14 * Math.sin(u * Math.PI)};
};
const Lines: Shot['C'] = ({f, end}) => {
  const t0 = DIP.flip[1], v18 = T('part3.v18'), tr = T('part3.tray'), v21 = T('part3.v21'), st = T('part3.stop'), y14 = T('part3.y14');
  const c = cutCam(f, end, [
    {at: t0, e: [[0, 2.5, -3.4], [0, 2.4, -3.2]], a: [[0, 0.8, 0.8], [0, 0.8, 0.8]], F: [560, 580]},
    {at: v18 - 6, e: [[-1.9, 1.7, -1.2], [-1.75, 1.6, -1.05]], a: [[-0.95, 0.9, 0.6], [-0.95, 0.88, 0.6]], F: [580, 600]},
    {at: v21 - 6, e: [[1.9, 1.7, -1.2], [1.75, 1.6, -1.05]], a: [[0.85, 0.9, 0.5], [0.85, 0.9, 0.5]], F: [580, 600]},
    {at: st + 30, e: [[0, 2.5, -3.2], [0, 2.7, -3.6]], a: [[0, 0.75, 0.9], [0, 0.75, 0.9]], F: [560, 560]},
  ], 0.04);
  const h0 = hero(f, 0, tr), h1 = hero(f, 1, st, st), div = ez(clamp((f - tr + 4) / 10)) * (1 - ez(clamp((f - tr - 30) / 20))), e1 = f >= st ? 1 : 0;
  const F0 = planFace('hero0', h0.c, h0.tilt), F1 = planFace('hero1', h1.c, 0), lt: V3[] = e1 ? [[LX[1] + 0.33, 1.56, GZ]] : [];
  if (f >= tr) mark('snap', f, tr);
  return (
    <Stage f={f} c={c} fd={18} fog="#0D1421" L={[{p: [-2.2, 3.6, -2.0], c: [2.0, 1.98, 1.92], r: 5.4, d: [0.45, -0.75, 0.48], cut: 0.7}, {p: [2.4, 2.6, 3.6], c: [0.6, 0.85, 1.35], r: 5}, {p: [0.2, 1.8, -3.4], c: [0.3, 0.32, 0.38], r: 5}, ...lt.map((p) => ({p, c: [1.6, 0.3, 0.18] as V3, r: 1.2}))]} fp={f < v18 - 6 || f > st + 30 ? [0, 0.8, 0.6] : f < v21 - 6 ? [-0.9, 0.85, 0.6] : [0.85, 0.85, 0.6]} fk={2.6} over={{hero0: <OnFace c={c} F={F0} w={210} h={297} nx={2} ny={2}><PlanInk hot={1} /></OnFace>, hero1: <OnFace c={c} F={F1} w={210} h={297} nx={2} ny={2}><PlanInk hot={1} /></OnFace>}} build={(S) => {
      S.quad([-40, 0, -40], [80, 0, 0], [0, 0, 80], [0, 1, 0], factoryFloor);
      line(S, 0, f, {hit: tr, err: 0, divert: div}); line(S, 1, f, {hit: st, stop: st, err: e1});
      planSheet(S, F0); planSheet(S, F1);
    }}>
      <Pin3 c={c} p={[LX[0], 1.62, GZ]} f={f} at={t0 + 10} t="2018 VERSION" sub="CHECK IN PLACE" col={C5.green} size={20} />
      <Pin3 c={c} p={[LX[1], 1.62, GZ]} f={f} at={t0 + 22} t="2021 REWRITE" sub="CHECK DROPPED" col={C5.box} size={20} />
      <Bracket c={c} pts={[[TRAYX - 0.24, 0.6, GZ - 0.24], [TRAYX + 0.24, 0.66, GZ + 0.3]]} f={f} at={tr + 30} out={v21 - 8} col={C5.green} t="MANUAL REVIEW" sub="LINE KEEPS RUNNING" side="bottom" />
      <Bracket c={c} pts={[[LX[1] - 0.36, 0.8, GZ], [LX[1] + 0.36, 1.5, GZ]]} f={f} at={st} col={C5.box} t="HALT" sub="WHOLE LINE STOPS" side="bottom" />
      <Lab f={f} at={t0 + 30} out={v18 - 8} x={48} y={470} t="SAME FLIGHT PLAN · TWO VERSIONS" sub="PER CAA CAP2993, APPENDIX F" col={C5.amber} size={19} />
      <Dec2014 f={f} at={y14} />
      <Illus f={f} t="ILLUSTRATION · SCHEMATIC" />
    </Stage>
  );
};
/** điểm nhanh tiền lệ: thẻ ngày trượt vào */
const Dec2014: React.FC<{f: number; at: number}> = ({f, at}) => {
  const k = vis(f, at);
  if (k <= 0.01) return null;
  mark('card', f, at, k);
  return <g opacity={f2(k)} transform={`translate(${f1(610 + 30 * (1 - k))} 380)`}><rect width={302} height={96} fill={C5.night} opacity={0.9} /><rect width={4} height={96} fill={C5.amber} /><text x={22} y={30} fontFamily={DISP} fontSize={15} fontWeight={600} letterSpacing={2.4} fill={C5.dim}>PRECEDENT</text><text x={22} y={70} fontFamily={DISP} fontSize={36} fontWeight={700} letterSpacing={1} fill={C5.ink}>DEC 2014 · SWANWICK</text></g>;
};

/* ═════════════ (c) BẢNG TÀI CHÍNH TỈ LỆ THẬT ═════════════ */
const Money: Shot['C'] = ({f, end}) => {
  const t0 = T('part3.money'), bl = T('part3.bill'), fi = T('part3.fine'), ze = T('part3.zero'), ch = T('part3.charge'), k = easeOutExpo(clamp((f - t0) / 16));
  const W = 700, S = W / 65, X0 = 40, g1 = ez(clamp((f - bl) / 30)), g2 = ez(clamp((f - fi) / 14)), q = thud(f, ze) * 4;
  const K: K2[] = [{at: t0, v: [480, 272, 1.0], to: [482, 270, 1.03]}, {at: fi - 6, v: [300, 300, 1.55], to: [290, 302, 1.62], mv: 16}, {at: ze - 8, v: [480, 272, 1.04], to: [480, 270, 1.07], mv: 16}, {at: ch - 6, v: [640, 380, 1.4], to: [648, 384, 1.46], mv: 18}];
  mark('paper', f, t0); mark('counter', f, bl);
  return (
    <Desk f={f}>
      <g transform={cam2(f, end, K)}><g transform={`translate(${f1(50 + 40 * (1 - k) + q)} ${f1(34 + q * 0.5)}) rotate(${f2(-0.35 + 1.2 * (1 - k))})`}>
        <g transform="translate(12 10) rotate(1.1)"><Page w={860} h={470} tint="#EEE3CB" /></g>
        <Page w={860} h={470} clip={24}>
          <Tx x={56} y={36} s={15} t="28 AUG 2023 · THE BILL" ls={2} w={700} c={P4.soft} /><Tx x={830} y={36} s={12} t="£ MILLIONS · BARS TO SCALE" ff={DATA} w={400} a="end" c={P4.soft} />{rule(X0, 830, 48, 2.4, P4.ink)}
          <Tx x={X0} y={94} s={17} t="AIRLINES' BILL" ls={1.6} w={700} c={P4.stamp} o={vis(f, bl - 4)} />
          <rect x={X0} y={104} width={f1(Math.max(0.01, 65 * S * g1))} height={58} fill={P4.hl} /><Tx x={X0 + 16} y={146} s={40} t={`£${Math.round(65 * g1)}M`} w={700} c="#201003" o={vis(f, bl)} />
          <Tx x={X0} y={206} s={17} t="NATS PENALTY" ls={1.6} w={700} c={P4.blue} o={vis(f, fi - 4)} />
          <rect x={X0} y={216} width={f1(Math.max(0.01, 1.8 * S * g2))} height={58} fill={P4.blue} /><Tx x={X0 + 1.8 * S + 14} y={258} s={40} t="£1.8M" w={700} c={P4.blue} o={vis(f, fi + 6)} />
          {[0, 10, 20, 30, 40, 50, 60].map((v) => <g key={v} opacity={f2(vis(f, bl))}><path d={`M${f1(X0 + v * S)} 282v7`} stroke={P4.soft} strokeWidth={1.2} /><Tx x={X0 + v * S} y={304} s={13.5} t={v ? `£${v}M` : '0'} a={v ? 'middle' : 'start'} c={P4.soft} /></g>)}
          {/* ô đóng khung £0 */}
          <g opacity={f2(vis(f, ze - 2))}><rect x={X0} y={330} width={420} height={96} fill="none" stroke={P4.ink} strokeWidth={3} /><Tx x={X0 + 20} y={362} s={16} t="REIMBURSED TO AIRLINES" ls={1.8} w={700} c={P4.soft} /><Tx x={X0 + 20} y={412} s={52} t="£0" w={700} ls={0.5} /></g>
          {/* thẻ tăng phí */}
          <g opacity={f2(vis(f, ch))} transform={`translate(${f1(520 + 20 * (1 - vis(f, ch)))} 330)`}><rect width={300} height={96} fill={P4.ink} /><rect width={5} height={96} fill={P4.hl} /><Tx x={22} y={52} s={46} t="+26%" w={700} c={P4.paper} ls={0.5} /><Tx x={150} y={40} s={15} t="REAL CHARGE" ls={1.6} w={700} c="#F4A06D" /><Tx x={150} y={60} s={15} t="INCREASE" ls={1.6} w={700} c="#F4A06D" /></g>
        </Page>
      </g></g>
      <Tagged t="EDITORIAL RECREATION · BARS TO SCALE" />
    </Desk>
  );
};

/* ═════════════ (d) CÚ KẾT 2026 ═════════════ */
const FA = rackFaces('A', RA), FB = rackFaces('B', RB);
const Ending: Shot['C'] = ({f, end}) => {
  const t0 = T('part3.end'), d1 = T('part3.d1'), d2 = T('part3.d2'), d3 = T('part3.d3');
  const c = cutCam(f, end, [{at: t0, e: [[0.0, 1.5, -3.6], [0.0, 1.45, -2.4]], a: [[0, 1.2, 1.0], [0, 1.2, 1.0]], F: [560, 580]}], 0.03);
  const red = f >= d2 + 10, st = pairState(f, red ? 0 : 1e9, red ? 0 : 1e9), lt: V3[] = red ? [[RA[0] + RK.w / 2 - 0.1, RK.h + 0.08, RA[2] - 0.38], [RB[0] + RK.w / 2 - 0.1, RK.h + 0.08, RB[2] - 0.38]] : [];
  const out = clamp((f - (EP05_TOTAL - 50)) / 44), dim = 0.42;
  const card = (at: number, i: number, date: string, t: string, col: string, serif = false) => { const o = vis(f, at); if (o <= 0.01) return null; mark('card', f, at, o); return <g key={i} opacity={f2(o)} transform={`translate(${f1(96 + 24 * (1 - o))} ${142 + i * 98})`}><rect width={768} height={82} fill={C5.night} opacity={0.9} /><rect width={4} height={82} fill={col} /><text x={24} y={50} fontFamily={DATA} fontSize={22} fontWeight={700} fill={col}>{date}</text><text x={226} y={51} fontFamily={serif ? SERIF : DISP} fontSize={serif ? 27 : 30} fontWeight={serif ? 600 : 700} fontStyle={serif ? 'italic' : undefined} letterSpacing={serif ? 0 : 1.2} fill={C5.ink}>{t}</text></g>; };
  return (
    <Stage f={f} c={c} fd={16} fog="#0C1422" L={roomLights(0.9, lt)} fp={[0, 1.3, 0.5]} fk={5} over={{...rackOver(c, FA, f, st[0]), ...rackOver(c, FB, f, st[1])}} build={(S) => { serverRoom(S, f); rack(S, f, 'A', RA, st[0]); rack(S, f, 'B', RB, st[1]); }}>
      <rect width={960} height={540} fill={C5.night} opacity={f2(dim * vis(f, d1 - 10))} />
      {card(d1, 0, '19 JUN 2026', '34/34 ACTIONS CLOSED', C5.green)}
      {card(d2, 1, '08 SEP 2026', 'SWANWICK FAILED AGAIN (>2,000 CANCELLED)', C5.box)}
      {card(d3, 2, 'DEC 2026', '"SOMETHING ELSE WOULD, AT SOME POINT."', C5.amber)}
      <Illus f={f} />
      <rect width={960} height={540} fill="#000000" opacity={f2(out)} />
    </Stage>
  );
};

export const ACT3: Shot[] = [
  {at: T('part3.hearing'), fade: 16, C: Hearing},
  {at: DIP.flip[1], hold: {at: DIP.flip[0], to: DIP.flip[1], text: '2018 vs 2021'}, C: Lines},
  {at: T('part3.money'), C: Money},
  {at: T('part3.end'), fade: 20, C: Ending},
];
export {Chapter, emitMat, mulc, n3, plainMat, setc, bump, fbm, rnd, C5 as PAL, Lab, Marker};
