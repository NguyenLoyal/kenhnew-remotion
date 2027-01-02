/** PHẦN 2 · FOUR HOURS f5940–f10770:
 *  (a) đồng hồ 08:32 → 12:32 BST: khay kế hoạch bay đã xử lý trước (vùng đệm) vơi dần trên bàn phòng máy, các mốc sự kiện trượt vào;
 *  (b) hai tờ giấy hành khách sáng màu (ngắt tông): thẻ lên máy bay bị đóng dấu CANCELLED, phiếu khách sạn với ô BOOKING RECORD bỏ trống;
 *  (c) cú gọi Frequentis 12:51: chờ 4 giờ 19 phút so với ~30 phút để chẩn đoán, thêm 26 phút lỗi mật khẩu, khôi phục 14:32 BST.
 *  Tài liệu giấy là bản DỰNG LẠI (EDITORIAL RECREATION), không dùng logo hãng. Vùng đệm là sơ đồ minh hoạ (ILLUSTRATION), không phải số đếm thật. */
import React from 'react';
import {add3, clamp, ez, f1, f2, lerp, rnd, type V3} from '../core/CoreEng';
import {bump, fbm, mixc, n3, plainMat, setc, sstep, type Mat, type Scn} from '../core/CoreRay';
import {joinery, mug, pen} from '../core/CineKit';
import {easeOutExpo} from '../rules/motionTokens';
import {C5, DATA, DISP, HM, SERIF, Stage, cutCam, every, seam} from './Ep05Assets';
import {rack, rackFaces, rackOver, roomLights, serverRoom, RK} from './Ep05Sets';
import {DIP, T} from './timings';
import {EventCard, Illus, Versus, mark, vis} from './Ep05Hud';
import {RA, RB, pairState} from './Act0Hook';
import {Desk, Marker, P4, Page, Stamp, T as Tx, Tagged, cam2, thud, type K2} from '../ep04_lostpilots/Ep04Paper';
import {Chapter, type Shot} from '../ep04_lostpilots/Ep04Timeline';

/* ═════════════ ĐỒNG HỒ THEO MỐC ═════════════ */
/** [khung, phút trong ngày]: đồng hồ khớp đúng từng mốc sự kiện, nội suy đều giữa hai mốc */
const keys = (): [number, number][] => [[DIP.part2[1], 8 * 60 + 32], [T('part2.reboot'), 8 * 60 + 59], [T('part2.engineer'), 10 * 60 + 12], [T('part2.cap'), 11 * 60], [T('part2.arrive'), 11 * 60 + 47], [T('part2.empty'), 12 * 60 + 32]];
export const minuteAt = (f: number): number => { const K = keys(); if (f <= K[0][0]) return K[0][1]; for (let i = 0; i + 1 < K.length; i++) if (f < K[i + 1][0]) return lerp(K[i][1], K[i + 1][1], (f - K[i][0]) / Math.max(1, K[i + 1][0] - K[i][0])); return K[K.length - 1][1]; };
export const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
/** độ đầy vùng đệm 1 → 0 trong 4 giờ (đồ hình minh hoạ, không có số đếm) */
const level = (f: number) => clamp(1 - (minuteAt(f) - (8 * 60 + 32)) / 240);

/* ═════════════ (a) KHAY VÙNG ĐỆM ═════════════ */
const DY = 0.74, TRAY: V3 = [0.05, DY, -0.55];
/** chồng giấy: cạnh xếp lớp từng tờ, hơi lệch */
const stackMat: Mat = (h) => { const y = (h.y - DY) / 0.0021, k = Math.floor(y); setc(h, [218, 212, 198], 0.92 + 0.08 * rnd(k * 1.7)); if (Math.abs(h.ny) < 0.5) { const g = every(h.y - DY, 0.0021); seam(h, g, 0.0005, 0.35); } h.gk = 0.02; h.ss = 0.2; };
const wire = plainMat('#8C939C', 0.32, 18, {n: 0.08, fr: 40, grit: 0.03});
const deskTop = joinery('#4A3A2E', 0, {seed: 5});
const tray = (S: Scn, f: number, k: number) => {
  // bàn: mặt gỗ dày + hai chân khung thép, đứng trên sàn nâng
  S.grp(deskTop, {o: [0, DY, -0.5]}); S.bx([-0.9, DY - 0.03, -0.95], [0.9, DY, -0.15], 0.006);
  S.grp(plainMat('#2A2E35', 0.16, 12, {n: 0.1, fr: 30, grit: 0.05})); for (const x of [-0.84, 0.84]) S.bx([x - 0.03, 0, -0.9], [x + 0.03, DY - 0.03, -0.2], 0.006);
  // khay lưới thép
  S.grp(wire, {o: TRAY}); const [x, y, z] = TRAY, w = 0.17, d = 0.23, H = 0.11;
  S.bx([x - w, y, z - d], [x + w, y + 0.004, z + d], 0.002);
  for (const sx of [-1, 1]) S.bx([x + sx * w - 0.003, y, z - d], [x + sx * w + 0.003, y + H, z + d], 0.002);
  S.bx([x - w, y, z + d - 0.003], [x + w, y + H, z + d + 0.003], 0.002);
  for (let i = 0; i < 7; i++) S.cap([x - w, y + 0.02 + i * 0.014, z - d], [x - w, y + 0.02 + i * 0.014, z + d], 0.0016).cap([x + w, y + 0.02 + i * 0.014, z - d], [x + w, y + 0.02 + i * 0.014, z + d], 0.0016);
  // chồng giấy trong khay
  const hh = Math.max(0.003, 0.1 * k);
  S.grp(stackMat, {o: TRAY}); S.bx([x - 0.105, y + 0.004, z - 0.148], [x + 0.105, y + 0.004 + hh, z + 0.148], 0.0012);
  // đồ trên bàn
  mug(S, [-0.52, DY, -0.62], 30); pen(S, [0.42, DY, -0.7], 40);
  void f;
};
const FA = rackFaces('A', RA), FB = rackFaces('B', RB);
const Buffer: Shot['C'] = ({f, end}) => {
  const t0 = DIP.part2[1], rb = T('part2.reboot'), en = T('part2.engineer'), cap = T('part2.cap'), ar = T('part2.arrive'), em = T('part2.empty'), k = level(f);
  const c = cutCam(f, end, [
    {at: t0, e: [[0.55, 1.36, -1.55], [0.45, 1.3, -1.45]], a: [[0.05, 0.86, -0.4], [0.05, 0.86, -0.42]], F: [600, 630]},
    {at: en - 8, e: [[-0.55, 1.25, -1.3], [-0.45, 1.2, -1.2]], a: [[0.05, 0.8, -0.5], [0.05, 0.8, -0.5]], F: [640, 660]},
    {at: ar - 8, e: [[0.3, 1.05, -0.98], [0.26, 1.0, -0.94]], a: [add3(TRAY, [0, 0.03, 0]), add3(TRAY, [0, 0.02, 0])], F: [680, 720]},
  ], 0.05);
  const [sa, sb] = pairState(f, 0, 0), lt: V3[] = [[RA[0] + RK.w / 2 - 0.1, RK.h + 0.08, RA[2] - 0.38], [RB[0] + RK.w / 2 - 0.1, RK.h + 0.08, RB[2] - 0.38]];
  const min = minuteAt(f), low = f >= em;
  if (low) mark('break', f, em);
  return (
    <Stage f={f} c={c} fd={16} fog="#0C1422" L={[{p: [-1.2, 2.2, -1.6], c: [1.9, 1.85, 1.75], r: 3.2, d: [0.4, -0.6, 0.6], cut: 0.7}, ...roomLights(0.7, lt).slice(1)]} fp={add3(TRAY, [0, 0.05, 0])} fk={4.2} over={{...rackOver(c, FA, f, sa), ...rackOver(c, FB, f, sb)}} build={(S) => {
      serverRoom(S, f);
      rack(S, f, 'A', RA, sa); rack(S, f, 'B', RB, sb);
      tray(S, f, k);
    }}>
      <Chapter f={f} at={t0 + 4} no="PART 2" title="FOUR HOURS" />
      <g transform="translate(48 86)"><rect x={-10} y={-44} width={226} height={96} fill={C5.night} opacity={0.82} /><rect x={-10} y={-44} width={3} height={96} fill={low ? C5.box : C5.amber} /><text x={6} y={14} fontFamily={DATA} fontSize={52} fontWeight={700} fill={low ? C5.box : C5.ink}><HM t={hhmm(min)} /></text><text x={168} y={14} fontFamily={DISP} fontSize={20} fontWeight={700} letterSpacing={2} fill={C5.dim}>BST</text><text x={6} y={40} fontFamily={DISP} fontSize={14} fontWeight={600} letterSpacing={2} fill={C5.dim}>28 AUG 2023</text></g>
      <BufferBar f={f} k={k} low={low} />
      {([[rb, '08:59', 'REBOOT FAILED', undefined, C5.box], [en, '10:12', 'ENGINEER CALLED ON-SITE', '1.5 HR DRIVE', C5.amber], [cap, '11:00', 'CAP 360 / HR', undefined, C5.amber], [ar, '11:47', 'ARRIVED SWANWICK', undefined, C5.cool], [em, '12:32', 'BUFFER EMPTY', '60 / HR', C5.box]] as [number, string, string, string | undefined, string][]).map(([a, tm, t, sub, col], i) => <EventCard key={tm} f={f} at={a} x={590} y={140 + i * 64} time={tm} t={t} sub={sub} col={col} w={330} />)}
      <Illus f={f} t="ILLUSTRATION · BUFFER NOT TO SCALE" />
    </Stage>
  );
};
/** thanh đứng: vùng đệm kế hoạch bay đã xử lý trước */
const BufferBar: React.FC<{f: number; k: number; low: boolean}> = ({f, k, low}) => {
  const o = vis(f, DIP.part2[1] + 30), H = 190, y0 = 196;
  if (o <= 0.01) return null;
  return (
    <g opacity={f2(o)} transform={`translate(58 ${y0})`}>
      <rect x={-10} y={-26} width={96} height={H + 62} fill={C5.night} opacity={0.78} />
      <text x={0} y={-8} fontFamily={DISP} fontSize={13} fontWeight={600} letterSpacing={1.8} fill={C5.dim}>BUFFER</text>
      <rect x={6} y={4} width={40} height={H} fill={C5.panel} stroke={C5.line} strokeWidth={1} />
      <rect x={6} y={f1(4 + H * (1 - k))} width={40} height={f1(Math.max(0, H * k))} fill={k < 0.25 ? C5.box : C5.cobalt} />
      {[0.25, 0.5, 0.75].map((q) => <path key={q} d={`M46 ${f1(4 + H * (1 - q))}h8`} stroke={C5.dim} strokeWidth={1} />)}
      <text x={0} y={H + 26} fontFamily={DISP} fontSize={13} fontWeight={600} letterSpacing={1.6} fill={low ? C5.box : C5.dim}>{low ? 'EMPTY' : 'PRE-PROCESSED'}</text>
    </g>
  );
};

/* ═════════════ (b) HAI TỜ GIẤY HÀNH KHÁCH ═════════════ */
const rule = (x0: number, x1: number, y: number, w = 1, c = P4.line) => <path d={`M${x0} ${y}H${x1}`} stroke={c} strokeWidth={w} />;
const Passengers: Shot['C'] = ({f, end}) => {
  const t0 = T('part2.pass'), cn = T('part2.cancel'), ho = T('part2.hotel'), bl = T('part2.blank');
  const kA = easeOutExpo(clamp((f - t0) / 16)), kB = easeOutExpo(clamp((f - ho + 10) / 16)), q = thud(f, cn) * 4;
  const K: K2[] = [{at: t0, v: [300, 250, 1.35], to: [292, 256, 1.42]}, {at: cn - 8, v: [330, 260, 1.62], to: [334, 262, 1.68], mv: 12}, {at: ho - 10, v: [650, 300, 1.32], to: [660, 296, 1.38], mv: 20}, {at: bl - 8, v: [690, 360, 1.7], to: [694, 356, 1.78], mv: 14}];
  mark('paper', f, t0); mark('paper', f, ho - 10);
  return (
    <Desk f={f}>
      <g transform={cam2(f, end, K)}>
        {/* thẻ lên máy bay */}
        <g transform={`translate(${f1(70 + 60 * (1 - kA) + q)} ${f1(120 + 20 * (1 - kA))}) rotate(${f2(-3 + 2 * (1 - kA))})`} opacity={f2(clamp(kA * 1.6))}>
          <Page w={460} h={190} tint="#F3EEE2">
            <rect width={460} height={44} fill={P4.blue} /><Tx x={20} y={30} s={22} t="BOARDING PASS" w={700} ls={3} c={P4.paper} /><Tx x={440} y={30} s={22} t="BA" w={700} ls={2} a="end" c={P4.paper} />
            <path d="M330 44V190" stroke={P4.line} strokeWidth={1.4} strokeDasharray="5 5" />
            <Tx x={20} y={72} s={12.5} t="PASSENGER" ls={1.6} c={P4.soft} /><Tx x={20} y={94} s={22} t="LYUDMILA HRISTOVA" w={700} ls={0.6} />
            <Tx x={20} y={148} s={46} t="LHR" w={700} ff={SERIF} /><Tx x={114} y={142} s={22} t="→" w={700} /><Tx x={146} y={148} s={46} t="SOF" w={700} ff={SERIF} />
            <Tx x={20} y={176} s={13} t="LONDON HEATHROW → SOFIA" ls={1.2} c={P4.soft} />
            <Tx x={350} y={72} s={12.5} t="DEPARTS" ls={1.6} c={P4.soft} /><Tx x={350} y={106} s={32} t="14:00" w={700} ff={DATA} /><Tx x={350} y={134} s={12.5} t="28 AUG 2023" ls={1.4} c={P4.soft} />
            {Array.from({length: 22}, (_, i) => <rect key={i} x={350 + i * 4.6} y={150} width={rnd(i * 3.1) > 0.5 ? 2.6 : 1.2} height={26} fill={P4.ink} />)}
          </Page>
          <Stamp f={f} at={cn} x={230} y={108} t="CANCELLED" rot={-14} size={44} />
        </g>
        {/* phiếu khách sạn */}
        <g transform={`translate(${f1(470 + 60 * (1 - kB))} ${f1(210 + 20 * (1 - kB))}) rotate(${f2(2.2 - 2 * (1 - kB))})`} opacity={f2(clamp(kB * 1.6))}>
          <Page w={430} h={250} tint="#F7F1E3" clip={380}>
            <Tx x={22} y={38} s={13} t="HOTEL VOUCHER" ls={2.4} w={700} c={P4.soft} /><Tx x={22} y={74} s={30} t="HOTEL BOOMERANG" w={700} ls={0.6} /><Tx x={22} y={98} s={16} t="SUNNY BEACH, BULGARIA" ls={1.4} c={P4.soft} />{rule(22, 408, 112, 1.6, P4.ink)}
            <Tx x={22} y={138} s={12.5} t="GUESTS" ls={1.6} c={P4.soft} /><Tx x={22} y={160} s={19} t="BENJAMIN GROVES + FAMILY" w={700} ls={0.4} /><Tx x={300} y={160} s={19} t="5 PEOPLE" w={700} a="start" />
            <Tx x={22} y={192} s={12.5} t="BOOKING RECORD" ls={1.6} w={700} c={P4.stamp} />
            <rect x={22} y={200} width={386} height={34} fill="none" stroke={P4.stamp} strokeWidth={1.6} />
            {f >= bl && <><Marker f={f} at={bl} x={24} y={202} w={382} h={30} o={0.18} /><path d={`M26 230L${f1(26 + 378 * ez(clamp((f - bl) / 12)))} ${f1(230 - 26 * ez(clamp((f - bl) / 12)))}`} stroke={P4.stamp} strokeWidth={2.6} strokeLinecap="round" /></>}
          </Page>
          {f >= bl + 14 && <g opacity={f2(vis(f, bl + 14))}><rect x={218} y={-42} width={212} height={30} fill={P4.ink} /><Tx x={232} y={-21} s={17} t="NO BOOKING ON FILE" w={700} ls={1.2} c={P4.paper} /></g>}
        </g>
      </g>
      <Tagged t="EDITORIAL RECREATION · PASSENGERS AS REPORTED" />
    </Desk>
  );
};

/* ═════════════ (c) CÚ GỌI FREQUENTIS ═════════════ */
const Vendor: Shot['C'] = ({f, end}) => {
  const t0 = DIP.call[1], call = T('part2.call'), wt = T('part2.wait'), dg = T('part2.diag'), pw = T('part2.pwd'), fx = T('part2.fix');
  const c = cutCam(f, end, [
    {at: t0, e: [[-0.9, 1.5, -1.9], [-0.7, 1.46, -1.75]], a: [[0, 1.2, 0.9], [0, 1.2, 0.9]], F: [560, 580]},
    {at: pw - 8, e: [[0.55, 1.6, -1.3], [0.45, 1.56, -1.2]], a: [[0, 1.3, 0.8], [0, 1.3, 0.8]], F: [580, 600]},
    {at: fx - 6, e: [[0.0, 1.55, -2.5], [0.0, 1.5, -2.2]], a: [[0, 1.15, 1.0], [0, 1.15, 1.0]], F: [560, 580]},
  ], 0.05);
  const ok = f >= fx + 20, st = pairState(f, ok ? 1e9 : 0, ok ? 1e9 : 0), lt: V3[] = ok ? [] : [[RA[0] + RK.w / 2 - 0.1, RK.h + 0.08, RA[2] - 0.38], [RB[0] + RK.w / 2 - 0.1, RK.h + 0.08, RB[2] - 0.38]];
  const dim = 0.55 * vis(f, wt - 4, pw - 6) + 0.35 * vis(f, pw, fx - 4);
  return (
    <Stage f={f} c={c} fd={16} fog="#0C1422" L={roomLights(1, lt)} fp={[0, 1.3, 0.6]} fk={dim > 0.2 ? 5 : 3} over={{...rackOver(c, FA, f, st[0]), ...rackOver(c, FB, f, st[1])}} build={(S) => { serverRoom(S, f); rack(S, f, 'A', RA, st[0]); rack(S, f, 'B', RB, st[1]); }}>
      <rect width={960} height={540} fill={C5.night} opacity={f2(dim)} />
      <EventCard f={f} at={call} out={wt - 6} x={48} y={410} time="12:51" t="FREQUENTIS CALLED" sub="THE SYSTEM'S MANUFACTURER" col={C5.amber} w={360} />
      {f >= wt - 4 && f < pw - 6 && <Versus f={f} at={wt} x={80} y={200} w={760} max={259} rows={[{t: 'FIRST FAILURE → CALL TO THE MANUFACTURER', v: 259, col: C5.box, lab: '4 HOURS 19 MIN WAIT'}, {t: 'TIME TO DIAGNOSE, ONCE CALLED', v: 30, col: C5.green, lab: '~30 MIN TO DIAGNOSE', at: dg}]} />}
      {f >= pw && f < fx - 4 && <g opacity={f2(vis(f, pw))} transform={`translate(${f1(200 + 30 * (1 - vis(f, pw)))} 200)`}><rect width={560} height={120} fill={C5.night} opacity={0.9} /><rect width={4} height={120} fill={C5.box} /><text x={26} y={52} fontFamily={DISP} fontSize={44} fontWeight={700} letterSpacing={1} fill={C5.box}>+26 MIN DELAY</text><text x={26} y={90} fontFamily={DISP} fontSize={22} fontWeight={600} letterSpacing={2} fill={C5.ink}>PASSWORD SERVER MISMATCH</text></g>}
      {f >= fx - 4 && <g opacity={f2(vis(f, fx - 4))} transform="translate(48 84)"><rect x={-10} y={-44} width={300} height={100} fill={C5.night} opacity={0.82} /><rect x={-10} y={-44} width={3} height={100} fill={C5.green} /><text x={6} y={14} fontFamily={DATA} fontSize={52} fontWeight={700} fill={C5.green}><HM t="14:32" /></text><text x={168} y={14} fontFamily={DISP} fontSize={20} fontWeight={700} letterSpacing={2} fill={C5.dim}>BST</text><text x={6} y={42} fontFamily={DISP} fontSize={16} fontWeight={700} letterSpacing={2} fill={C5.green}>SYSTEM RECOVERED</text></g>}
      <Illus f={f} />
    </Stage>
  );
};

export const ACT2: Shot[] = [
  {at: DIP.part2[1], hold: {at: DIP.part2[0], to: DIP.part2[1]}, C: Buffer},
  {at: T('part2.pass'), C: Passengers},
  {at: DIP.call[1], hold: {at: DIP.call[0], to: DIP.call[1], text: '12:51'}, C: Vendor},
];
export {bump, fbm, mixc, n3, sstep, DATA};
