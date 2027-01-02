/** PHẦN 1 · TWO AIRPORTS f1382–f4848 (câu 8–34): 11 crew base là 11 cột sáng → Denver tắt phụt, Chicago Midway tắt sau → 25% tổ bay đóng băng
 *  → một tổ bay kẹt ở Denver làm rụng luôn hai chặng sau → cổng Tampa nắng ấm, máy bay còn đó, không có tổ bay
 *  → hai hồ sơ đối chiếu (công đoàn phi công / COO hãng bay) → đêm Giáng sinh, ngày tệ nhất vẫn ở phía trước. */
import React from 'react';
import {add3, clamp, ez, f1, f2, lerp, loc, mix3, mul3, pj, ramp, rnd, type HCam, type V3} from '../core/CoreEng';
import {plainMat, type Scn} from '../core/CoreRay';
import {lookChain} from '../core/MannequinBody';
import {povHand, restOn, type HandO} from '../core/CoreBody';
import {matteSkin} from '../core/FaceSculpt';
import {easeOutExpo} from '../rules/motionTokens';
import {C4, DATA, DISP, Stage, cutCam, yawFr} from './Ep04Assets';
import {extra, act} from './Ep04Cast';
import {DIP, at, to, wf} from './Ep04Data';
import {GateStage, SignBoard} from './Ep04Gate';
import {Hearing} from './Ep04Docs';
import {Illus, Lab, Lead, Path3, Pin3, Stat, mark, vis} from './Ep04Hud';
import {Glow, GlowDefs, MastPole, Storm, gse, gseLamp, jetBridge, masts, terminal, type Mast} from './Ep04Field';
import {FOGC, apron, jet} from './Ep04Jet';
import {BASES, Beam, Borders, CITY, MapStage, NAME, Net, Pulse, ROUTES, Ripple, SWA, arc, basePost, cityP, lamp, plate, table, type CityId} from './Ep04Map';
import {Tint, deskTop, dossier, dossierSheet, sheetOver} from './Ep04Props';
import {Chapter, type Shot} from './Ep04Timeline';

/** cú tắt điện: chớp hai nhịp rồi tắt hẳn trong 9 khung */
export const cutOff = (f: number, a: number) => (f < a ? 1 : f < a + 2 ? 0.25 : f < a + 4 ? 0.85 : f < a + 6 ? 0.15 : f < a + 8 ? 0.4 : 0);
const cutOn = (f: number, a: number) => (f < a ? 0 : f < a + 2 ? 0.6 : f < a + 5 ? 0.2 : ez(clamp((f - a - 4) / 14)));
const DEN_OFF = wf(12, 'down'), MDW_OFF = wf(14, 'going');

/* 1 · hai sân bay → 11 crew base mọc lên → một chuyến đi khép kín → DEN + MDW = một phần tư */
const Bases: Shot['C'] = ({f, end}) => {
  const all = wf(9, '11') - 4, q = wf(11, 'quarter'), tr = at(10), two = wf(11, 'two') - 6;
  const c = cutCam(f, end, [
    {at: DIP.part1[1], e: [[0.0, 1.7, -2.5], [-0.05, 1.85, -2.75]], a: [[0.02, 0.1, 0.28], [0.0, 0.08, 0.2]], F: [900, 820]},
    {at: at(9) - 4, e: [[0.5, 2.5, -3.7], [-0.5, 2.05, -3.35]], a: [[0, 0.1, -0.1], [0.0, 0.1, -0.1]], F: [850, 860]},
    {at: two, e: [[-0.35, 1.25, -2.05], [0.05, 1.1, -1.7]], a: [[0.04, 0.12, 0.26], [0.05, 0.13, 0.28]], F: [780, 800]},
  ], 0.05);
  const LOOP: CityId[] = ['BWI', 'BNA', 'DEN', 'SMF', 'PHX', 'AUS', 'MCO', 'BWI'], u = (f - tr - 6) / (to(10) - tr - 10) * 7;
  const k = (b: CityId, i: number) => (b === 'DEN' || b === 'MDW' ? ez((f - at(8) - (b === 'DEN' ? 6 : 16)) / 14) : ez((f - all - i * 3) / 14));
  const dimO = f >= two ? 1 - 0.72 * ramp(f, two + 6, 20) : 1;
  BASES.forEach((b, i) => mark('base', f, b === 'DEN' ? at(8) + 6 : b === 'MDW' ? at(8) + 16 : all + i * 3));
  return (
    <MapStage f={f} c={c} fp={f >= two ? [0, 0.1, 0.2] : undefined} fk={3} over={{us: <Borders c={c} />}} build={(S) => {
      table(S); plate(S, {lamps: [...BASES.map((b, i) => lamp(b, 0.85 * k(b, i) * (b === 'DEN' || b === 'MDW' ? 1 : dimO), {r: 0.12})), ...SWA.map((i) => lamp(i, 0.1, {r: 0.035}))]});
      BASES.forEach((b, i) => { const v = k(b, i) * (b === 'DEN' || b === 'MDW' ? 1 : lerp(0.35, 1, dimO)); if (v > 0.02) basePost(S, b, 0.05, v, 0.42); });
    }}>
      {BASES.map((b, i) => <Beam key={b} c={c} id={b} k={k(b, i) * (b === 'DEN' || b === 'MDW' ? 1 : dimO)} H={0.42} />)}
      {f >= two && (['DEN', 'MDW'] as CityId[]).map((b, i) => <Ripple key={b} c={c} p={cityP(b, 0.056)} f={f} at={two + 6 + i * 22} R={0.26} per={64} col={f >= q - 2 ? C4.box : '#CFE2FF'} w={2.2} />)}
      {f < two && LOOP.slice(1).map((b, i) => { const a = LOOP[i], v = clamp(u - i); return v > 0 && <g key={i}><Path3 c={c} pts={arc(cityP(a, 0.07), cityP(b, 0.07), 14, 0.22)} col={C4.amber} w={2.4} glow draw={v} />{v >= 1 && <Ripple c={c} p={cityP(b, 0.056)} f={f} at={tr + 6 + Math.round(((i + 1) * (to(10) - tr - 10)) / 7)} R={0.15} per={50} n={1} col={C4.amber} />}</g>; })}
      {BASES.map((b, i) => <Pin3 key={b} c={c} p={cityP(b, 0.05)} f={f} at={b === 'DEN' || b === 'MDW' ? at(8) + 14 : all + i * 3 + 6} out={b === 'DEN' || b === 'MDW' ? undefined : two - 4} t={NAME[b]!} size={b === 'DEN' || b === 'MDW' ? 18 : 13} dy={b === 'DEN' || b === 'MDW' ? 26 : 19} dx={({LAS: 24, LAX: -8, OAK: -20, PHX: 16} as Partial<Record<CityId, number>>)[b] ?? 0} />)}
      <Lab f={f} at={all + 8} out={tr - 4} x={48} y={64} t="11 CREW BASES" col="#BFD6F7" size={20} />
      <Lab f={f} at={tr + 4} out={two - 6} x={48} y={64} t="ONE TRIP" sub="STARTS AND ENDS AT YOUR BASE" col={C4.amber} size={20} />
      <Stat f={f} at={q - 2} x={64} y={112} t="25%" small="OF FLIGHT CREWS" sub="DENVER + CHICAGO MIDWAY" col={C4.box} size={78} />
      <Chapter f={f} at={DIP.part1[1] + 2} no="PART 1" title="TWO AIRPORTS" />
    </MapStage>
  );
};
/* 2 · Denver tắt phụt */
const mapDark = (f: number, S: Scn, den: number, mdw: number, o: {rest?: number; hot?: number} = {}) => {
  const v = (b: CityId) => (b === 'DEN' ? den : b === 'MDW' ? mdw : o.rest ?? 0.55), hot = 0.35 + 0.15 * Math.sin(f * 0.12);
  table(S); plate(S, {lamps: [...BASES.map((b) => lamp(b, 0.85 * v(b), {r: 0.12})), ...(den < 0.05 ? [lamp('DEN', hot * (1 - (o.hot ?? 0)), {r: 0.2, c: C4.box})] : []), ...(mdw < 0.05 ? [lamp('MDW', hot * (1 - (o.hot ?? 0)), {r: 0.2, c: C4.box})] : []), ...SWA.map((i) => lamp(i, 0.12, {r: 0.035}))]});
  BASES.forEach((b) => basePost(S, b, 0.05, v(b), 0.42));
};
const DenverDown: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(12) - 4, e: [[-0.95, 0.95, -1.35], [-0.72, 0.78, -1.05]], a: [[-0.42, 0.2, 0.18], [-0.48, 0.17, 0.16]], F: [760, 800]}], 0.05), d = cutOff(f, DEN_OFF);
  mark('off', f, DEN_OFF);
  return (
    <MapStage f={f} c={c} fp={cityP('DEN', 0.1)} fk={5} over={{us: <Borders c={c} />}} build={(S) => mapDark(f, S, d, 1)}>
      {BASES.map((b) => <Beam key={b} c={c} id={b} k={b === 'DEN' ? d : 0.55} H={0.42} />)}
      <Pin3 c={c} p={cityP('DEN', 0.05)} f={f} at={-99} t="DENVER" size={22} dy={40} ink={d < 0.1 ? C4.box : C4.ink} sub={f > DEN_OFF + 8 ? 'DOWN' : undefined} col={C4.box} />
      <Lab f={f} at={wf(12, 'december') - 2} x={48} y={64} t="DEC 21" sub="EVENING" col={C4.amber} size={22} />
    </MapStage>
  );
};
/* 3 · sân đỗ Denver trong bão: nhiệt kế rơi 30 độ trong nửa giờ */
const STORM_L = [{p: [17, 13.5, 21] as V3, c: [1.72, 1.66, 1.56] as V3, r: 15}, {p: [-21, 7.2, 2] as V3, c: [1.35, 0.98, 0.6] as V3, r: 14}, {p: [24, 16, -34] as V3, c: [0.95, 1.15, 1.6] as V3, r: 34}];
const MASTS: Mast[] = [{p: [21, 0, -44], h: 25}, {p: [-33, 0, -52], h: 27}, {p: [40, 0, -96], h: 26}];
/** góc cổng B: nhà ga chạy dọc bên trái máy bay, ống lồng từ nhà ga ôm cửa trước trái */
const TRUCK = {p: [13.2, 0, 9.5] as V3, yaw: 22};
const gateSet = (S: Scn, c: HCam, f: number) => {
  apron(S, c, 'storm', {t: f, far: false, tracks: 400}); terminal(S, {p: [-24, 0, 0], yaw: 90, x: [-44, 92], snow: 1}); masts(S, c, MASTS);
  jet(S, {p: [0, 0, 0], yaw: 0, win: 0.9, snow: 0.95, beacon: f % 40 < 5 ? 1 : 0}); jetBridge(S, {wall: [-24, 5.3, 7.4], a: [-20.2, 5.25, 8], door: [-1.86, 3.66, 14.15], n: [-1, 0, 0], snow: 1, lit: 0.9});
};
const StormSky: React.FC<{c: HCam; L?: Mast[]; k?: number}> = ({c, L = MASTS, k = 1}) => <>{L.map((m, i) => <MastPole key={`p${i}`} c={c} m={m} />)}{L.map((m, i) => <Glow key={i} c={c} p={add3(m.p, [0, m.h - 0.4, 0])} r={9} k={k} cone={m.h * 0.9} />)}</>;
/** quầng đèn pha + đèn chớp cam của một xe */
const TruckGlow: React.FC<{c: HCam; f: number; p: V3; yaw: number; kind?: 'fuel' | 'ice' | 'tug'; ph?: number}> = ({c, f, p, yaw, kind = 'fuel', ph = 0}) => {
  const L = gseLamp(p, yaw, kind), b = amber(f + ph), heavy = kind === 'fuel' || kind === 'ice';
  return (
    <>
      <Glow c={c} p={L.top} r={heavy ? 1.25 : 1.1} col="amber" k={0.38 + 0.62 * b} />
      {L.head.map((h, i) => <Glow key={i} c={c} p={h} r={heavy ? 0.44 : 0.55} col="head" k={heavy ? 0.48 : 0.62} />)}
      {L.work && <Glow c={c} p={L.work} r={0.62} col="head" k={0.55} />}
    </>
  );
};
/** đèn chớp cam quay: bừng nhanh, tắt dần, chu kỳ 0.9 giây */
const amber = (f: number) => Math.pow(Math.max(0, Math.cos(((f % 27) / 27) * 6.2832)), 3);
const Ramp: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(13) - 4, e: [[12.6, 0.85, 29.4], [10.6, 1.0, 27.4]], a: [[-1.7, 5.5, 8], [-1.5, 5.5, 8]], F: [650, 670]}], 0.22);
  const t0 = wf(13, 'dropped'), t1 = wf(13, 'hour'), k = ez((f - t0) / (t1 - t0)), v = Math.round(30 * k), y = 122, H = 250;
  mark('counter', f, t0); mark('count_end', f, t1);
  return (
    <Stage f={f} c={c} fd={58} fmax={0.94} fog={FOGC.storm} amb={[0.17, 0.19, 0.24]} L={STORM_L} over={{sky: <StormSky c={c} />}} build={(S) => { gateSet(S, c, f); gse(S, TRUCK.p, TRUCK.yaw, {snow: 0.9, lamp: amber(f)}); gse(S, [-8.5, 0, 21.5], 200, {kind: 'tug', snow: 0.8, col: '#7A5A2A', lamp: amber(f + 11)}); }}>
      <GlowDefs /><TruckGlow c={c} f={f} {...TRUCK} /><TruckGlow c={c} f={f} p={[-8.5, 0, 21.5]} yaw={200} kind="tug" ph={11} />
      <Storm c={c} f={f} n={lerp(560, 980, k) | 0} k={lerp(0.75, 1, k)} near={lerp(20, 38, k) | 0} v={[lerp(0.3, 0.62, k), -0.1, -0.08]} />
      <Lab f={f} at={at(13)} x={48} y={470} t="DENVER, DEC 21" sub="PER A SOUTHWEST CAPTAIN" size={19} />
      <g opacity={f2(vis(f, t0 - 26))} transform={`translate(884 ${y})`}>
        <rect x={-104} y={-44} width={136} height={H + 92} fill={C4.night} opacity={0.72} />
        <rect x={-7} y={0} width={14} height={H} rx={7} fill="#1B2A42" stroke={C4.dim} strokeWidth={1} /><rect x={-4} y={f1(12 + (H - 60) * k)} width={8} height={f1(H - 16 - (H - 60) * k)} rx={4} fill={k > 0.9 ? '#7FB4EC' : C4.box} /><circle cy={H + 8} r={14} fill={k > 0.9 ? '#7FB4EC' : C4.box} stroke={C4.dim} strokeWidth={1} />
        {[0, 10, 20, 30].map((d) => <g key={d} transform={`translate(0 ${f1(12 + (H - 60) * (d / 30))})`}><path d="M-20 0H-10" stroke={C4.dim} strokeWidth={1.2} /><text x={-25} y={4.5} textAnchor="end" fontFamily={DATA} fontSize={12} fill={C4.dim}>{d ? `-${d}°` : '0'}</text></g>)}
        <text x={-36} y={-18} textAnchor="middle" fontFamily={DISP} fontSize={14} fontWeight={600} letterSpacing={2} fill={C4.dim}>DROP</text>
      </g>
      <Stat f={f} at={t0} x={64} y={112} t={`−${v}°`} small="IN 30 MINUTES" size={84} col="#8FC0F2" />
    </Stage>
  );
};
/* 4 · Midway tắt sau: đủ hai lỗ đen trên bản đồ */
const MidwayDown: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(14) - 4, e: [[-0.1, 1.15, -1.65], [0.1, 1.0, -1.3]], a: [[0.3, 0.15, 0.24], [0.36, 0.13, 0.25]], F: [760, 800]}], 0.05), m = cutOff(f, MDW_OFF);
  mark('off', f, MDW_OFF);
  return (
    <MapStage f={f} c={c} over={{us: <Borders c={c} />}} build={(S) => mapDark(f, S, 0, m)}>
      {BASES.map((b) => <Beam key={b} c={c} id={b} k={b === 'DEN' ? 0 : b === 'MDW' ? m : 0.55} H={0.42} />)}
      <Pin3 c={c} p={cityP('DEN', 0.05)} f={f} at={-99} t="DENVER" size={18} dy={30} ink={C4.box} /><Pin3 c={c} p={cityP('MDW', 0.05)} f={f} at={-99} t="CHICAGO MIDWAY" size={20} dy={34} ink={m < 0.1 ? C4.box : C4.ink} />
      <Lab f={f} at={at(14) + 4} x={48} y={64} t="DEC 22" sub="MIDDAY" size={22} />
    </MapStage>
  );
};
const WMASTS: Mast[] = [{p: [-34, 0, -24], h: 26}, {p: [57, 0, -24], h: 26}, {p: [133, 0, -24], h: 26}, {p: [95, 0, 52], h: 27}];
/* 5 · đóng băng: khớp ống lồng kẹt, nhiên liệu trong xe mặt đất đông đặc → hàng máy bay nằm im */
const ICE = plainMat('#A9BACB', 0.3, 30, {n: 0.2, fr: 30, bump: 0.12, grit: 0.05});
const icicles = (S: Scn, a: V3, b: V3, n: number, L: number, sd: number) => { S.grp(ICE, {o: a}); for (let i = 0; i < n; i++) { const p = mix3(a, b, (i + 0.5 * rnd(i + sd)) / n), l = L * (0.35 + 0.65 * rnd(i * 3.7 + sd)); S.cap(p, add3(p, [0, -l, 0]), 0.035, 0.006, {k: 0.02}); } };
const Frozen: Shot['C'] = ({f, end}) => {
  const jb = wf(15, 'jet'), fu = wf(15, 'fuel'), nr = at(16) - 4;
  const c = cutCam(f, end, [
    {at: at(15) - 4, e: [[4.6, 1.0, 26.5], [3.4, 1.1, 25.4]], a: [[-7.4, 4.3, 13], [-7.6, 4.2, 13]], F: [600, 640]},
    {at: fu - 14, e: [[21.4, 1.0, 14.6], [20.6, 1.05, 14.9]], a: [[13.2, 2.0, 10.2], [13.1, 1.95, 10.3]], F: [600, 640]},
    {at: nr, e: [[-36, 12.5, 23], [-33, 14, 22]], a: [[30, 1.5, 14], [30, 1.0, 14]], F: [620, 620]},
  ], 0.18), wide = f >= nr, ROW = [0, 38, 76, 114];
  return (
    <Stage f={f} c={c} fd={wide ? 105 : 62} fmax={0.94} fog={FOGC.storm} amb={[0.17, 0.19, 0.24]} L={wide ? [{p: [-20, 24, 6], c: [1.7, 1.68, 1.62], r: 40}, {p: [20, 7.5, 37], c: [1.5, 1.08, 0.66], r: 30}, {p: [90, 30, -30], c: [0.8, 1.05, 1.5], r: 80}] : STORM_L} fp={wide ? undefined : f < fu - 14 ? [-5, 2.8, 14.6] : [13, 1.6, 12]} fk={5} over={{sky: <StormSky c={c} L={wide ? WMASTS : MASTS} />}} build={(S) => {
      if (wide) {
        apron(S, c, 'storm', {t: f, far: false, tracks: 38}); terminal(S, {p: [0, 0, 41], yaw: 180, x: [-190, 46], snow: 1}); masts(S, c, WMASTS);
        ROW.forEach((x, i) => { jet(S, {p: [x, 0, 0], yaw: 0, win: 0.6, snow: 1, lod: i ? 1 : 2}); jetBridge(S, {wall: [x - 15, 5.3, 41], a: [x - 15, 5.25, 36.6], door: [x - 1.86, 3.66, 14.15], n: [-1, 0, 0], snow: 1, lit: 0.8, lod: i ? 1 : 2}); });
        gse(S, [21, 0, 11], -62, {kind: 'ice', snow: 1, lamp: amber(f), lod: 1, f}); gse(S, [58, 0, 17], -36, {snow: 1, lamp: amber(f + 9), lod: 1}); gse(S, [12, 0, 29], 250, {kind: 'tug', snow: 1, col: '#8E6D2F', lamp: amber(f + 17), lod: 2}); return;
      }
      gateSet(S, c, f); gse(S, TRUCK.p, TRUCK.yaw, {snow: 1, lamp: amber(f)});
      if (f < fu - 14) { icicles(S, [-1.95, 2.25, 15.5], [-4.7, 2.18, 15.6], 15, 0.7, 3); icicles(S, [-7.2, 2.37, 14.85], [-12.1, 2.9, 12.85], 30, 0.5, 9); }
    }}>
      <GlowDefs />{wide ? <><TruckGlow c={c} f={f} p={[21, 0, 11]} yaw={-62} kind="ice" /><TruckGlow c={c} f={f} p={[58, 0, 17]} yaw={-36} ph={9} /><TruckGlow c={c} f={f} p={[12, 0, 29]} yaw={250} kind="tug" ph={17} /></> : <TruckGlow c={c} f={f} {...TRUCK} />}
      <Storm c={c} f={f} n={wide ? 950 : 780} k={0.95} near={wide ? 32 : 26} v={[0.5, -0.09, -0.08]} />
      <Lead c={c} p={[-4.6, 2.3, 15.5]} f={f} at={jb} out={fu - 20} to={[330, 96]} t="JET BRIDGES" sub="FROZEN" col="#8FC0F2" anchor="end" />
      <Lead c={c} p={loc(TRUCK.p, yawFr(TRUCK.yaw), [1.1, 1.7, 0])} f={f} at={fu} out={nr - 6} to={[640, 104]} t="FUEL IN GROUND EQUIPMENT" sub="FROZEN" col="#8FC0F2" />
      <Lab f={f} at={wf(16, 'nearly')} x={48} y={470} t="NEARLY EVERY FLIGHT CANCELED" sub="DENVER + CHICAGO MIDWAY" col={C4.box} size={21} />
    </Stage>
  );
};
/* 6 · hai sân bay ngoại tuyến bao lâu: hai thanh thời gian neo trên bản đồ */
const Outage: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(17) - 14, e: [[0.15, 1.75, -2.5], [0.0, 1.6, -2.25]], a: [[0.05, 0.1, 0.16], [0.05, 0.1, 0.18]], F: [800, 820]}], 0.05);
  const X = 300, W = 600, day = (d: number) => X + (d / 3) * W, bar = (y: number, a: number, b: number, t0: number, name: string, lab: string) => { const k = easeOutExpo(clamp((f - t0) / 26)), o = vis(f, t0); mark('chip', f, t0); return <g opacity={f2(o)}><text x={X - 14} y={y + 6} textAnchor="end" fontFamily={DISP} fontSize={18} fontWeight={600} letterSpacing={1} fill={C4.ink}>{name}</text><rect x={f1(day(a))} y={y - 8} width={f1((day(b) - day(a)) * k)} height={16} fill={C4.box} /><text x={f1(day(a) + (day(b) - day(a)) * k + 10)} y={y + 6} fontFamily={DISP} fontSize={16} fontWeight={600} letterSpacing={0.8} fill={C4.box}>{k > 0.9 ? lab : ''}</text></g>; };
  return (
    <MapStage f={f} c={c} over={{us: <Borders c={c} />}} build={(S) => mapDark(f, S, 0, 0)}>
      {BASES.map((b) => <Beam key={b} c={c} id={b} k={b === 'DEN' || b === 'MDW' ? 0 : 0.55} H={0.42} />)}
      <Pin3 c={c} p={cityP('DEN', 0.05)} f={f} at={-99} t="DENVER" size={17} dy={28} ink={C4.box} /><Pin3 c={c} p={cityP('MDW', 0.05)} f={f} at={-99} t="CHICAGO MIDWAY" size={17} dy={30} ink={C4.box} />
      <Lab f={f} at={at(17) - 4} x={48} y={64} t="25% OF CREWS" sub="FROZEN IN PLACE" col={C4.box} size={22} />
      <g opacity={f2(vis(f, at(17) - 6))}>
        <rect x={0} y={420} width={960} height={120} fill={C4.night} opacity={0.8} />
        {['DEC 21', 'DEC 22', 'DEC 23'].map((d, i) => <g key={d}><path d={`M${f1(day(i))} 438V524`} stroke={C4.line} strokeWidth={1} /><text x={f1(day(i) + 6)} y={438} fontFamily={DATA} fontSize={11} fill={C4.dim}>{d}</text></g>)}
        {bar(466, 0.78, 2.36, at(17), 'DENVER', 'MORNING')}{bar(500, 1.5, 2.86, at(18), 'MIDWAY', 'NIGHT')}
      </g>
    </MapStage>
  );
};

/* 7 · theo một tổ bay: sợi nối đầu đứt, hai chặng sau rụng theo (minh hoạ) */
const LEG: [CityId, CityId][] = [['DEN', 'BNA'], ['BNA', 'TPA'], ['TPA', 'MCO']];
const OneCrew: Shot['C'] = ({f, end}) => {
  const s1 = wf(20, 'miss'), s2 = wf(21, 'miss'), s3 = wf(22, 'tampa'), S0 = [s1, s2, s3];
  const c = cutCam(f, end, [{at: at(19) - 6, e: [[-0.75, 1.0, -1.8], [-0.35, 0.95, -1.75]], a: [[0.0, 0.12, 0.06], [0.1, 0.1, 0.0]], F: [760, 740]}, {at: at(20) - 6, e: [[-0.5, 0.72, -1.15], [-0.36, 0.7, -1.1]], a: [[-0.06, 0.13, 0.12], [0.02, 0.12, 0.08]], F: [720, 740]}, {at: at(21) - 6, e: [[0.3, 0.9, -1.75], [0.42, 0.84, -1.65]], a: [[0.42, 0.1, -0.1], [0.46, 0.1, -0.12]], F: [760, 780]}, {at: at(22) - 10, e: [[0.75, 0.95, -2.0], [0.85, 0.85, -1.85]], a: [[0.78, 0.12, -0.3], [0.8, 0.1, -0.42]], F: [760, 800]}], 0.05);
  const stub = (a: V3, b: V3): V3 => add3(b, mul3([b[0] - a[0], 0, b[2] - a[2]], 0.35));
  /** chặng i: vẽ ra rồi đứt ở giữa, hai nửa rơi xuống mặt bản đồ theo trọng lực */
  const leg = (i: number) => {
    const [a, b] = LEG[i], A = cityP(a, 0.075), B = i === 2 ? add3(cityP('TPA', 0.075), [0.42, 0.0, 0.3]) : cityP(b, 0.075), P = arc(i === 2 ? cityP('TPA', 0.075) : A, B, 24, 0.3), dr = clamp((f - at(19) - 8 - i * 12) / 20), t = Math.max(0, f - S0[i]) / 30, cut = f >= S0[i];
    mark('snap', f, S0[i]);
    if (!cut) return <g key={i}><Path3 c={c} pts={P} col="#DCE9FF" w={2.6} glow draw={dr} />{dr >= 1 && (() => { const u = ((f * 0.012) % 1) * 24, j = Math.min(23, Math.floor(u)), q = pj(c, mix3(P[j], P[j + 1], u - j)); return i === 0 && <circle cx={f1(q[0])} cy={f1(q[1])} r={3.2} fill="#FFFFFF" />; })()}</g>;
    const fall = (p: V3, n: number): V3 => [p[0], Math.max(0.062, p[1] - 1.1 * t * t * (0.4 + 0.6 * Math.sin((n / 24) * Math.PI))), p[2]];
    const h1 = P.slice(0, 12).map(fall), h2 = P.slice(13).map((p, n) => fall(p, n + 13)), k = 1 - 0.55 * clamp(t * 0.8);
    return <g key={i}><Path3 c={c} pts={h1} col={C4.box} w={2.4} k={k} dash="6 4" /><Path3 c={c} pts={h2} col={C4.box} w={2.4} k={k} dash="6 4" />{t < 0.7 && (() => { const q = pj(c, P[12]); return <g stroke={C4.box} strokeWidth={2.2} opacity={f2(1 - t / 0.7)}>{Array.from({length: 8}, (_, j) => { const an = j * 0.785, r0 = 5 + 50 * t, r1 = 10 + 66 * t; return <path key={j} d={`M${f1(q[0] + r0 * Math.cos(an))} ${f1(q[1] + r0 * Math.sin(an))}L${f1(q[0] + r1 * Math.cos(an))} ${f1(q[1] + r1 * Math.sin(an))}`} />; })}</g>; })()}</g>;
  };
  void stub;
  return (
    <MapStage f={f} c={c} over={{us: <Borders c={c} />}} build={(S) => { table(S); plate(S, {lamps: [lamp('DEN', 0.55, {r: 0.16, c: C4.box}), lamp('BNA', f >= s2 ? 0.45 : 0.6, {r: 0.1, c: f >= s2 ? C4.box : '#CFE2FF'}), lamp('TPA', f >= s3 ? 0.45 : 0.6, {r: 0.1, c: f >= s3 ? C4.box : '#CFE2FF'}), ...SWA.map((i) => lamp(i, 0.1, {r: 0.035}))]}); basePost(S, 'DEN', 0.05, 0); for (const b of ['BNA', 'TPA'] as CityId[]) basePost(S, b, 0.05, 0.2, 0.16); }}>
      {[0, 1, 2].map(leg)}
      <Ripple c={c} p={cityP('DEN', 0.056)} f={f} at={at(19) + 6} R={0.2} per={70} />{f >= s2 && <Ripple c={c} p={cityP('BNA', 0.056)} f={f} at={s2} R={0.18} per={56} />}{f >= s3 && <Ripple c={c} p={cityP('TPA', 0.056)} f={f} at={s3} R={0.18} per={56} />}
      <Pin3 c={c} p={cityP('DEN', 0.05)} f={f} at={at(19)} t="DENVER" sub="CREW STUCK" col={C4.box} size={19} dy={34} />
      <Pin3 c={c} p={cityP('BNA', 0.05)} f={f} at={at(19) + 12} t="NASHVILLE" sub={f >= s2 ? 'THU · MISSED' : 'THU AFTERNOON'} col={f >= s2 ? C4.box : C4.dim} size={19} dy={32} />
      <Pin3 c={c} p={cityP('TPA', 0.05)} f={f} at={at(19) + 24} t="TAMPA" sub={f >= s3 ? 'FRI · MISSED' : 'FRI MORNING'} col={f >= s3 ? C4.box : C4.dim} size={19} dx={-16} dy={8} anchor="end" />
      <Lab f={f} at={at(19) + 4} x={48} y={64} t="ONE CREW" sub="THREE FLIGHTS" size={21} />
      <Illus f={f} at={at(19)} />
    </MapStage>
  );
};
/* 8 · Tampa: trời nắng, máy bay ngoài cổng, phòng chờ kín người, không có tổ bay */
const Tampa: Shot['C'] = ({f, end}) => {
  const g = wf(24, 'gate'), no = wf(24, 'no');
  const c = cutCam(f, end, [{at: at(23) - 6, e: [[-1.6, 1.55, -3.4], [-1.1, 1.55, -2.7]], a: [[-0.4, 1.6, 4], [0.1, 1.55, 4]], F: [470, 490]}, {at: wf(24, 'waiting') - 8, e: [[3.6, 1.62, -1.6], [3.2, 1.58, -1.1]], a: [[-1.6, 1.1, 3.4], [0.6, 1.25, 3.8]], F: [450, 460]}], 0.1);
  const SEATED: [number, number][] = [[-6.4, 1.2], [-5.78, 1.2], [-4.54, 1.2], [-3.92, 1.2], [-5.78, 3.9], [-5.16, 3.9], [-3.92, 3.9], [-1.6, 4.4], [-0.98, 4.4], [0.26, 4.4]];
  return (
    <GateStage f={f} c={c} air="day" fids={false} fp={[-0.6, 1.4, 3.2]} fk={2.4} over={{sign: <SignBoard c={c} dest="TAMPA" time="FRI" status="NO CREW" col={C4.box} />}} build={(S) => {
      SEATED.forEach(([x, z], i) => {
        const ph = i * 2.13, sw = 0.5 + 0.5 * Math.sin(f * (0.026 + (i % 4) * 0.006) + ph);
        const gA: V3 = i % 4 === 1 ? [x, 0.62, z + 0.7] : [-2.4, 0.4, 20], gB: V3 = i % 3 === 0 ? [3.1, 2.6, 3.7] : [x + 0.6, 1.15, z + 2.8];
        extra(S, f, i + 2, {p: [x, 0, z], deg: 180, sit: {y: 0.46, foot: i % 3 ? 0 : -0.08}, lean: (i % 4 === 1 ? 11 : 2.5) + 1.4 * Math.sin(f * (0.036 + (i % 5) * 0.005) + ph), twist: 3.8 * Math.sin(f * 0.024 + ph), gaze: mix3(gA, gB, ez(sw))});
      });
      extra(S, f, 17, {p: [1.5, 0, 2.7], deg: 164, lean: 1.5 + 1.3 * Math.sin(f * 0.044), twist: 2.5 * Math.sin(f * 0.028 + 0.6), ...lookChain(f, [{at: 0, p: [-2.4, 0.5, 20]}, {at: g, p: [3.1, 2.6, 3.72]}])});
      extra(S, f, 21, {p: [2.15, 0, 1.9], deg: 150, lean: 2 + 1.2 * Math.sin(f * 0.039 + 2.2), twist: 3 * Math.sin(f * 0.025 + 1.4), ...lookChain(f, [{at: 0, p: [3.1, 2.6, 3.72]}, {at: g + 24, p: [1.5, 1.5, 2.7]}, {at: no + 6, p: [3.1, 2.6, 3.72]}])});
    }}>
      <Lab f={f} at={at(23)} out={wf(24, 'waiting') - 10} x={48} y={470} t="TAMPA" sub="NO BLIZZARD" col={C4.amber} size={21} />
      <Lead c={c} p={[-2.6, 0.9, 17]} f={f} at={g - 4} out={wf(24, 'waiting') - 10} to={[560, 150]} t="PLANE AT THE GATE" col={C4.amber} />
      <Lab f={f} at={no} x={48} y={470} t="NO CREW" col={C4.box} size={24} />
      <Illus f={f} />
    </GateStage>
  );
};
/* 9 · mạng bay nhảy cóc từ thành phố này sang thành phố khác: rắc rối đi theo */
const Network: Shot['C'] = ({f, end}) => {
  const hub = wf(26, 'instead'), tv = at(27), CH: CityId[] = ['SEA', 'BOI', 'DEN', 'MCI', 'STL', 'BNA', 'ATL', 'JAX', 'FLL'];
  const c = cutCam(f, end, [{at: at(25) - 8, e: [[-0.4, 2.35, -3.4], [0.0, 2.25, -3.25]], a: [[0, 0.02, -0.1], [0.02, 0.02, -0.08]], F: [800, 800]}, {at: wf(25, 'blame') - 10, e: [[1.5, 1.5, -2.7], [1.2, 1.42, -2.55]], a: [[0.1, 0.06, -0.08], [0.08, 0.06, -0.06]], F: [780, 800]}, {at: wf(26, 'hop') - 8, e: [[-1.75, 1.3, -1.7], [-0.5, 1.25, -2.0]], a: [[-0.75, 0.08, 0.3], [0.25, 0.08, 0.0]], F: [760, 780]}, {at: tv - 8, e: [[0.5, 2.3, -3.3], [0.35, 2.05, -3.05]], a: [[0.02, 0.02, -0.1], [0.02, 0.02, -0.08]], F: [800, 800]}], 0.05);
  const u = (f - wf(26, 'hop')) / 13, tr = (f - tv) / 6, H: CityId[] = ['SEA', 'SLC', 'PHX', 'MSP', 'DTW', 'BOS', 'CLT', 'MCO', 'HOU', 'SAN', 'LAX', 'BWI'];
  mark('dots', f, tv);
  return (
    <MapStage f={f} c={c} over={{us: <Borders c={c} />}} build={(S) => { table(S); plate(S, {lamps: SWA.map((i) => { const j = CH.indexOf(i); return lamp(i, j >= 0 && tr > j ? 0.7 : 0.35, {r: j >= 0 && tr > j ? 0.1 : 0.05, c: j >= 0 && tr > j ? C4.box : undefined}); })}); }}>
      <Net c={c} f={f} on={() => 0.55} k={0.34} />
      {CH.slice(1).map((b, i) => <Path3 key={b} c={c} pts={arc(cityP(CH[i], 0.07), cityP(b, 0.07), 14, 0.24)} col={tr > i ? C4.box : C4.amber} w={2.8} glow draw={clamp(u - i)} k={u > i ? 1 : 0} />)}
      {CH.map((b, i) => tr > i && <Ripple key={b} c={c} p={cityP(b, 0.056)} f={f} at={tv + i * 6} R={0.2} per={48} />)}{tr > 8 && CH.slice(1).map((b, i) => <Pulse key={b} c={c} pts={arc(cityP(CH[i], 0.07), cityP(b, 0.07), 10, 0.24)} f={f} at={tv + 50} per={36} n={1} r={2.6} />)}
      {f > hub && H.map((b, i) => <Path3 key={b} c={c} pts={arc(cityP('MCI', 0.07), cityP(b, 0.07), 12, 0.2)} col={C4.dim} w={1.3} dash="3 5" draw={clamp((f - hub - i * 2) / 14)} k={0.85 * (1 - ramp(f, tv - 8, 10))} />)}
      <Lab f={f} at={wf(25, 'blame')} out={wf(26, 'hop') - 6} x={48} y={64} t="BLAME THE NETWORK?" size={21} />
      <Lab f={f} at={wf(26, 'hop')} x={48} y={64} t="CITY TO CITY" sub="NOT BACK TO A HUB" col={C4.amber} size={21} />
      <Lab f={f} at={tv} x={48} y={470} t="TROUBLE TRAVELS" col={C4.box} size={24} />
      <Illus f={f} t="SCHEMATIC" />
    </MapStage>
  );
};
/* 10 · hai hồ sơ trên bàn: công đoàn phi công ↔ COO của hãng */
const Testimony: React.FC<{hl: number}> = ({hl}) => (
  <g><text x={150} y={40} textAnchor="middle" fontFamily={DISP} fontSize={15} fontWeight={600} letterSpacing={1.6} fill="#2A2E36">WRITTEN TESTIMONY OF</text><text x={150} y={64} textAnchor="middle" fontFamily={DISP} fontSize={21} fontWeight={700} fill="#161A22">CAPTAIN CASEY MURRAY</text><text x={150} y={91} textAnchor="middle" fontFamily={DISP} fontSize={12.5} fontWeight={500} letterSpacing={0.8} fill="#3A3E46">SOUTHWEST AIRLINES PILOTS ASSOCIATION</text><path d="M90 100H210" stroke="#2A2E36" strokeWidth={1} /><text x={150} y={118} textAnchor="middle" fontFamily={DISP} fontSize={12.5} fontWeight={500} letterSpacing={0.8} fill="#3A3E46">U.S. SENATE · FEBRUARY 9, 2023</text>
    <Tint t="bar">{Array.from({length: 15}, (_, i) => <rect key={i} x={28} y={145.2 + i * 15.52} width={i % 5 === 4 ? 130 : 236 + 8 * rnd(i)} height={4} fill="#6E6C66" />)}</Tint>
    <Tint t="hi"><rect x={24} y={202.5} width={f1(252 * hl)} height={28} fill={C4.amber} /></Tint></g>
);
const Company: React.FC<{hl: number}> = ({hl}) => (
  <g><text x={150} y={40} textAnchor="middle" fontFamily={DISP} fontSize={15} fontWeight={600} letterSpacing={1.6} fill="#2A2E36">TESTIMONY OF</text><text x={150} y={64} textAnchor="middle" fontFamily={DISP} fontSize={21} fontWeight={700} fill="#161A22">ANDREW WATTERSON</text><text x={150} y={91} textAnchor="middle" fontFamily={DISP} fontSize={12.5} fontWeight={500} letterSpacing={0.8} fill="#3A3E46">CHIEF OPERATING OFFICER, SOUTHWEST AIRLINES</text><path d="M90 100H210" stroke="#2A2E36" strokeWidth={1} /><text x={150} y={118} textAnchor="middle" fontFamily={DISP} fontSize={12.5} fontWeight={500} letterSpacing={0.8} fill="#3A3E46">U.S. SENATE · FEBRUARY 9, 2023</text>
    <Tint t="bar">{Array.from({length: 15}, (_, i) => <rect key={i} x={28} y={145.2 + i * 15.52} width={i % 4 === 3 ? 160 : 232 + 10 * rnd(i + 9)} height={4} fill="#6E6C66" />)}</Tint>
    <Tint t="hi"><rect x={24} y={249} width={f1(252 * hl)} height={28} fill="#8FC0F2" /></Tint></g>
);
const DA: [V3, number] = [[-0.19, 0, 0], -7], DB: [V3, number] = [[0.19, 0, 0.015], 8];
const Dossiers: Shot['C'] = ({f, end}) => {
  const right = f >= at(30) - 8, a = dossierSheet('da', ...DA), b = dossierSheet('db', ...DB);
  const c = cutCam(f, end, right ? [{at: at(30) - 8, e: [[0.09, 0.56, -0.44], [0.13, 0.46, -0.34]], a: [[0.12, 0, 0.02], [0.17, 0, 0.015]], F: [720, 760]}] : [{at: at(28) - 10, e: [[-0.02, 0.62, -0.5], [-0.1, 0.48, -0.36]], a: [[-0.12, 0, 0.01], [-0.17, 0, 0.0]], F: [720, 760]}], 0.07);
  /** bàn tay lật tới, đặt cạnh tập hồ sơ đang nói tới */
  const hp: V3 = right ? [0.335, 0.001, -0.08] : [-0.355, 0.001, -0.06], hd: V3 = right ? [-0.55, 0, 1] : [0.55, 0, 1], sd: 1 | -1 = right ? 1 : -1, br = 0.002 * Math.sin(f * 0.07);
  return (
    <Stage f={f} c={c} fd={9} fp={right ? DB[0] : DA[0]} fk={4} L={[{p: [-0.85, 0.95, 0.55], c: [1.9, 1.5, 1.02], r: 0.95}, {p: [1.1, 0.8, 0.75], c: [0.55, 0.78, 1.2], r: 1.1}, {p: [0, 1.4, -0.9], c: [0.22, 0.23, 0.27], r: 1.6}]} over={{...sheetOver(c, a, 300, 388, <Testimony hl={ez((f - wf(28, 'every')) / 30)} />), ...sheetOver(c, b, 300, 388, <Company hl={ez((f - wf(31, 'watterson')) / 24)} />)}} build={(S) => {
      deskTop(S); dossier(S, 'da', ...DA, '#24324C'); dossier(S, 'db', ...DB, '#4A3524');
      povHand(S, {...(restOn(hp, [0, 1, 0], hd, sd, {fan: 0.7}) as HandO), el: [hp[0] + sd * 0.12, 0.09 + br, -0.4], mat: matteSkin(right ? '#B58468' : '#8C5F43', {seed: 3}), sleeve: plainMat(right ? '#2A3040' : '#39404C', 0.01, 6, {n: 0.14, fr: 60, bump: 0.16, grit: 0.05}), cuff: 0.26, sleeveR: 0.046});
    }}>
      {right ? <><Lab f={f} at={wf(30, 'company')} out={wf(31, 'watterson') - 6} x={48} y={470} t="THE COMPANY'S ANSWER" col="#8FC0F2" size={21} /><Lab f={f} at={wf(31, 'watterson')} x={48} y={470} t="ANDREW WATTERSON" sub="CHIEF OPERATING OFFICER" col="#8FC0F2" size={21} /></> : <Lab f={f} at={wf(28, 'union')} x={48} y={470} t="THE PILOTS' UNION" sub="EVERY REASON TO PILE ON" size={21} />}
    </Stage>
  );
};
/** lời khai của công đoàn và của COO: thẻ điều trần giấy toàn khung */
const UnionSays: Shot['C'] = ({f, end}) => <Hearing f={f} end={end} t0={wf(28, 'told') - 4} cut={at(29) - 4} who="PILOTS'|UNION" role="SWAPA" file="WITNESS STATEMENT" size={43} lines={[{t: 'The network', at: wf(28, 'network') - 4}, {t: 'was not to blame.', at: wf(28, 'wasn') - 4, hl: wf(28, 'blame') - 6}, {t: 'Run well,', at: wf(29, 'run') - 2}, {t: "it's an advantage.", at: wf(29, "it's") - 4, hl: wf(29, 'advantage') - 6}]} />;
const CooSays: Shot['C'] = ({f, end}) => <Hearing f={f} end={end} t0={wf(31, 'said') - 5} cut={wf(31, 'winter') - 8} who="ANDREW|WATTERSON" role="CHIEF OPERATING OFFICER" file="WITNESS STATEMENT" size={58} lines={[{t: 'Root cause:', at: wf(31, 'root') - 4}, {t: 'winter operations.', at: wf(31, 'winter') - 4, hl: wf(31, 'operations') - 6}]} />;
/* xe phá băng dưới cánh máy bay, rồi miệng động cơ phủ tuyết */
const ICER = {p: [12.4, 0, 9.2] as V3, yaw: 196, kind: 'ice' as const};
const DeIce: Shot['C'] = ({f, end}) => {
  const cold = wf(32, 'weren') - 8, near = f >= cold, c = cutCam(f, end, [{at: at(32) - 8, e: [[19.6, 1.0, 1.6], [18.8, 1.05, 1.0]], a: [[11.0, 3.9, 6.6], [10.6, 4.0, 6.4]], F: [560, 590]}, {at: cold, e: [[9.0, 0.95, 11.6], [8.4, 1.0, 11.2]], a: [[4.6, 1.95, 5.2], [4.5, 1.95, 5.2]], F: [640, 680]}], 0.18);
  return (
    <Stage f={f} c={c} fd={62} fmax={0.94} fog={FOGC.storm} amb={[0.17, 0.19, 0.24]} L={STORM_L} fp={near ? [4.8, 1.6, 6] : [12, 2.2, 6.4]} fk={4} over={{sky: <StormSky c={c} />}} build={(S) => {
      gateSet(S, c, f); gse(S, ICER.p, ICER.yaw, {kind: 'ice', snow: 1, lamp: amber(f), f});
      if (near) { icicles(S, [4.1, 0.86, 6.06], [5.6, 0.86, 6.06], 11, 0.3, 4); icicles(S, [6.2, 2.42, 3.5], [10.5, 2.9, 1.3], 26, 0.42, 8); S.grp(ICE, {o: [4.83, 0.8, 5.5]}); S.ell([4.83, 0.84, 5.55], [0.62, 0.16, 0.5]); }
    }}>
      <GlowDefs /><TruckGlow c={c} f={f} p={ICER.p} yaw={ICER.yaw} kind="ice" /><Storm c={c} f={f} n={820} k={0.95} near={28} v={[0.5, -0.09, -0.08]} />
      <Lab f={f} at={wf(32, 'de') - 2} out={cold - 2} x={48} y={470} t="NOT ENOUGH DE-ICING EQUIPMENT" sub="PER THE COO · ILLUSTRATION" col="#8FC0F2" size={21} /><Lab f={f} at={wf(32, 'ready') - 4} x={48} y={470} t="NOT READY FOR THE COLD" sub="PER THE COO · ILLUSTRATION" col="#8FC0F2" size={21} />
    </Stage>
  );
};
/* 11 · đêm Giáng sinh: hai cột sáng lại, nhưng cả mạng bắt đầu nhuốm cam */
const Eve: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(33) - 10, e: [[-0.3, 1.8, -2.6], [-0.1, 2.0, -2.8]], a: [[0, 0.12, 0.15], [0, 0.08, 0.08]], F: [820, 800]}, {at: wf(34, 'denver') - 10, e: [[-0.55, 0.95, -1.5], [-0.25, 0.95, -1.5]], a: [[-0.08, 0.12, 0.24], [0.05, 0.12, 0.24]], F: [700, 730]}, {at: wf(34, 'worst', 1) - 12, e: [[0.35, 2.2, -3.1], [0.05, 2.5, -3.5]], a: [[0, 0.04, -0.05], [0, 0.03, -0.1]], F: [800, 800]}], 0.05);
  const on1 = wf(34, 'denver'), on2 = wf(34, 'chicago'), w = wf(34, 'worst', 1), k1 = cutOn(f, on1), k2 = cutOn(f, on2), sp = (f - w + 10) / 110;
  const bad = (id: CityId) => clamp(sp * 1.5 - Math.hypot(CITY[id][0] - 487, CITY[id][1] - 380) / 620 * 0.9 + 0.1 * rnd(ROUTES.length + CITY[id][0]));
  mark('on', f, on1); mark('on', f, on2); mark('dots', f, w);
  return (
    <MapStage f={f} c={c} over={{us: <Borders c={c} />}} build={(S) => { table(S); plate(S, {lamps: [...BASES.map((b) => lamp(b, 0.7 * (b === 'DEN' ? k1 : b === 'MDW' ? k2 : 1) * (1 - 0.8 * bad(b)), {r: 0.12})), ...SWA.map((i) => lamp(i, 0.2 + 0.55 * bad(i), {r: lerp(0.04, 0.085, bad(i)), c: bad(i) > 0.05 ? C4.box : undefined}))]}); BASES.forEach((b) => basePost(S, b, 0.05, b === 'DEN' ? k1 : b === 'MDW' ? k2 : 1, 0.36, bad(b) > 0.4 ? '#FF9A5E' : undefined)); }}>
      <Net c={c} f={f} on={(a, b) => 0.5 * (1 - Math.max(bad(a), bad(b)))} k={0.4} /><Net c={c} f={f} on={(a, b) => Math.min(bad(a), bad(b))} col={C4.box} k={0.6} flow={false} />
      <Ripple c={c} p={cityP('DEN', 0.056)} f={f} at={on1} out={w} R={0.24} col="#CFE2FF" /><Ripple c={c} p={cityP('MDW', 0.056)} f={f} at={on2} out={w} R={0.24} col="#CFE2FF" />{SWA.filter((_, i) => i % 3 === 0).map((i) => bad(i) > 0.5 && <Ripple key={i} c={c} p={cityP(i, 0.056)} f={f} at={w + Math.round(40 * rnd(CITY[i][0]))} R={0.15} per={64} n={1} />)}
      <Pin3 c={c} p={cityP('DEN', 0.05)} f={f} at={on1} t="DENVER" size={17} dy={26} /><Pin3 c={c} p={cityP('MDW', 0.05)} f={f} at={on2} t="CHICAGO MIDWAY" size={17} dy={28} />
      <Lab f={f} at={wf(34, 'christmas')} x={48} y={64} t="DEC 24" sub="THROUGH THE WORST OF THE STORM" col="#BFD6F7" size={22} />
      <Lab f={f} at={w} x={48} y={470} t="WORST DAYS STILL AHEAD" sub="SOUTHWEST" col={C4.box} size={22} />
    </MapStage>
  );
};
export const ACT1: Shot[] = [
  {at: DIP.part1[1], hold: {at: DIP.part1[0], to: DIP.part1[1]}, C: Bases}, {at: at(12) - 4, fade: 8, C: DenverDown}, {at: at(13) - 4, C: Ramp}, {at: at(14) - 4, C: MidwayDown}, {at: at(15) - 4, C: Frozen},
  {at: at(17) - 14, fade: 8, C: Outage}, {at: at(19) - 6, fade: 8, C: OneCrew}, {at: at(23) - 6, C: Tampa}, {at: at(25) - 8, C: Network}, {at: at(28) - 10, C: Dossiers}, {at: wf(28, 'told') - 4, C: UnionSays}, {at: at(30) - 8, C: Dossiers}, {at: wf(31, 'said') - 5, C: CooSays}, {at: at(32) - 8, C: DeIce}, {at: at(33) - 10, fade: 10, C: Eve},
];
export {cutOn, act};
