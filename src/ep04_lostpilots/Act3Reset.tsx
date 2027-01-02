/** PHẦN 3 · GHÉP TAY Ở DALLAS VÀ HẬU QUẢ f10517–f14961 (câu 78–106): thẻ giấy ghép tay cứ gần xong lại đổ → 26/12 hãng "tắt đi, bật lại"
 *  → 30/12 mạng sáng lại → lời cảnh báo sáu tuần trước, Florida 2021, án phạt → CÚ CHỐT: đúng hiệu ứng tắt đèn ngày 26/12,
 *  nhưng lần này là cả nước Mỹ, 13/11/2026. */
import React from 'react';
import {ID, clamp, ez, f1, f2, lerp, mix3, nrm3, pj, ramp, rnd, type HCam, type L3D, type V3} from '../core/CoreEng';
import {type Scn} from '../core/CoreRay';
import {swivelChair} from '../core/CineKit';
import {mixHand, restOn} from '../core/CoreBody';
import {lookChain} from '../core/MannequinBody';
import {easeOutExpo} from '../rules/motionTokens';
import {KB_POS, MS_POS, typingPose} from './Act2TwoMaps';
import {C4, DISP, OnFace, Stage, cutCam} from './Ep04Assets';
import {act} from './Ep04Cast';
import {DIP, at, wf} from './Ep04Data';
import {Holidays, LossSheet, PenaltyOrder, PodcastTape, Since} from './Ep04Docs';
import {Illus, Lab, Lead, Stat, mark, vis} from './Ep04Hud';
import {apron, jet} from './Ep04Jet';
import {BASES, Beam, Borders, CITY, MapStage, NATION, NROUTES, Net, ROUTES, Ripple, SWA, basePost, lamp, cityP, mapLights, mp, plate, table, type CityId} from './Ep04Map';
import {OPS, OpsStage, card, cardOver, deskClutter, type Card} from './Ep04Ops';
import {WaveRoll, level} from './Ep04Paper';
import {WAVE, headphones, podMic, studio} from './Ep04Props';
import {NetWall, Unknown} from './Ep04Screens';
import {Chapter, type Shot} from './Ep04Timeline';

/* ═════════════ 1 · GHÉP TAY TỔ BAY VỚI MÁY BAY ═════════════ */
const TY = OPS.top, N = 5;
/** 5 cặp thẻ: hàng xa là MÁY BAY, hàng gần là TỔ BAY được đẩy lên khớp từng cặp. brk = khung mọi thứ xô lệch; n = số cặp đã khớp */
const pairs = (f: number, t0: number, gap: number, brk: number): Card[] => Array.from({length: N * 2}, (_, q) => {
  const i = q >> 1, plane = q % 2 === 0, x = -0.29 + i * 0.145, z1 = 0.265, on = ez((f - t0 - i * gap) / 20), b = f < brk ? 0 : easeOutExpo(clamp((f - brk - i * 1.5) / 22)), r = (k: number) => rnd(q * 3.7 + k) - 0.5;
  const p0: V3 = plane ? [x, TY, z1] : [x + (1 - on) * r(1) * 0.06, TY, lerp(0.1 + 0.03 * r(2), z1 - 0.056, on)], p: V3 = [p0[0] + b * r(5) * 0.24, TY + (b > 0 ? 0.0026 * (q % 4) : 0), p0[2] + b * (r(6) * 0.12 - 0.03)], ok = !plane && on > 0.97 && b < 0.02;
  return {id: `card${q}`, kind: plane ? 'plane' : 'crew', p, yaw: (plane ? 0 : (1 - on) * r(3) * 26) + b * r(8) * 90, label: plane ? 'AIRCRAFT' : 'CREW', sub: plane ? (on > 0.97 && b < 0.02 ? 'CREWED' : 'NEEDS CREW') : ok ? 'MATCHED' : 'WHERE?', col: b > 0.02 ? C4.box : ok || (plane && on > 0.97) ? '#2E7D53' : undefined};
});
const seatDeskLights: L3D[] = [{p: [-1.5, 2.3, -0.3], c: [2.0, 1.62, 1.16], r: 1.9}, {p: [1.9, 2.0, 1.9], c: [0.72, 0.98, 1.46], r: 2.3}, {p: [0.02, 1.12, 0.42], c: [0.28, 0.4, 0.62], r: 0.8}, {p: [0, 2.9, 4.4], c: [0.6, 0.54, 0.48], r: 4}];
const ByHand: Shot['C'] = ({f, end}) => {
  const t0 = wf(78, 'matching') - 40, brk = wf(79, 'break') - 2, over = wf(79, 'start') - 4, close = wf(78, 'schedulers') - 4;
  const C = f < over ? pairs(f, t0, 34, brk) : pairs(f, over + 14, 26, 1e9), cur = f < over ? clamp((f - t0) / 34, 0, 4.4) : clamp((f - over - 14) / 26, 0, 4.4), i = Math.floor(cur), u = cur - i;
  const c = cutCam(f, end, [
    {at: DIP.part3[1], e: [[2.9, 1.9, -1.9], [2.2, 1.75, -1.5]], a: [[-0.5, 1.0, 1.4], [-0.35, 0.98, 1.0]], F: [480, 500]},
    {at: close, e: [[0.3, 1.36, -0.16], [0.16, 1.3, -0.08]], a: [[0.0, TY, 0.2], [0.0, TY, 0.21]], F: [500, 530]},
    {at: at(79) - 4, e: [[-1.5, 1.42, 0.5], [-1.2, 1.36, 0.44]], a: [[0.08, 1.0, 0.0], [0.08, 0.98, 0.02]], F: [560, 600]},
    {at: wf(79, 'close') - 10, e: [[0.02, 1.4, -0.1], [-0.06, 1.3, -0.04]], a: [[0, TY, 0.2], [0, TY, 0.21]], F: [500, 530]},
    {at: over, e: [[-0.72, 1.24, -0.12], [-0.6, 1.2, -0.08]], a: [[0.02, TY, 0.19], [0.04, TY, 0.19]], F: [620, 650]},
  ], 0.1);
  /** tay trái lo hai thẻ bên trái, tay phải lo ba thẻ còn lại; đầu ngón luôn nằm trên mặt thẻ đang đẩy, tay kia tì mép bàn */
  const on = (k: number): V3 => { const q = C[k * 2 + 1].p; return [q[0] + (k < 2 ? -0.012 : 0.012), TY + 0.0034, q[2] - 0.115]; }, L0: V3 = [-0.36, TY + 0.0008, 0.02], R0: V3 = [0.3, TY + 0.0008, 0.02], sw = ez((u - 0.72) / 0.28), hop = 0.035 * Math.sin(clamp((u - 0.72) / 0.28) * Math.PI);
  const pl = i < 1 ? mix3(on(0), on(1), sw) : i < 2 ? mix3(on(1), L0, sw) : L0, pr = i < 1 ? R0 : i < 2 ? mix3(R0, on(2), sw) : mix3(on(i), on(Math.min(4, i + 1)), sw), up = (p: V3, k: boolean): V3 => (k ? [p[0], p[1] + hop, p[2]] : p);
  const L = restOn(up(pl, i < 2), [0, 1, 0], [i < 2 ? 0.12 : 0.3, 0, 1], -1, {fan: 0.6}), R = restOn(up(pr, i > 0 && i < 4), [0, 1, 0], [-0.12, 0, 1], 1, {fan: 0.6}), throwK = f >= brk && f < over ? ez((f - brk - 6) / 16) * (1 - ez((f - over + 16) / 14)) : 0;
  const RR = throwK > 0 ? mixHand(R, restOn([0.3, TY + 0.0008, 0.0], [0, 1, 0], [-0.3, 0, 1], 1, {fan: 0.8}), throwK) : R;
  mark('break', f, brk); for (let k = 0; k < 5; k++) { mark('match', f, t0 + k * 34 + 20); mark('match', f, over + 34 + k * 26); }
  const wide = f < close, done = C.filter((q) => q.sub === 'MATCHED').length;
  return (
    <OpsStage f={f} c={c} L={wide ? undefined : seatDeskLights} fp={wide ? [0, 1.0, 0.2] : [0, TY, 0.2]} fk={wide ? 1.8 : 3} people={9} wall={<NetWall f={f} bad={0.75} />} mons={[<Unknown key={0} f={f} n={9} />, <Unknown key={1} f={f + 900} n={9} />, <NetWall key={2} f={f} bad={0.8} />]} over={Object.fromEntries(C.map((q) => cardOver(c, q)))} build={(S) => {
      C.forEach((q) => card(S, q)); swivelChair(S, OPS.sit, ID);
      act(S, f, 'sched', {trim: wide ? undefined : 0.12, p: OPS.sit, deg: 180, sit: {y: OPS.seat}, lean: 13, ...lookChain(f, [{at: 0, p: [0, TY, 0.2]}, {at: brk + 4, p: [-0.5, 1.05, 0.58]}, {at: over, p: [0, TY, 0.2]}]), poseR: RR, poseL: L});
      if (wide || (f >= at(79) - 4 && f < wf(79, 'close') - 10)) act(S, f, 'sched2', {trim: 0.12, p: [1.25, 0, 0.1], deg: 236, handR: [-0.27, 0.86, 0.1], ...lookChain(f, [{at: 0, p: [0.1, TY, 0.2]}, {at: at(79) + 40, p: [0.0, 1.25, -0.3]}])});
    }}>
      <Chapter f={f} at={DIP.part3[1] + 2} no="PART 3" title="BY HAND" />
      <Lab f={f} at={wf(78, 'hand') - 6} out={at(79) - 8} x={48} y={470} t="MATCHED BY HAND" sub="DALLAS" size={20} />
      {f >= at(79) && <Lab f={f} at={at(79) + 6} out={brk - 7} x={48} y={470} t={`CLOSE: ${done} OF ${N}`} sub="PER ANDREW WATTERSON, COO" size={20} />}
      <Lab f={f} at={brk} out={over - 4} x={48} y={470} t="SOMETHING ELSE BREAKS" col={C4.box} size={22} /><Lab f={f} at={over} x={48} y={470} t="START OVER" col={C4.box} size={24} />
      <Illus f={f} />
    </OpsStage>
  );
};

/* ═════════════ 2 · CÚ TẮT ĐÈN (dùng chung cho 26/12/2022 và 13/11/2026) ═════════════ */
/** sóng tắt lan từ tây sang đông: mỗi điểm chớp hai nhịp rồi tối hẳn. Trả độ sáng 0..1 của thành phố */
export const waveOff = (id: CityId, f: number, a: number, len: number) => { const d = f - a - (CITY[id][0] / 975) * len - 5 * rnd(CITY[id][1]); return d < 0 ? 1 : d < 2 ? 0.3 : d < 4 ? 0.9 : d < 6 ? 0.12 : d < 8 ? 0.42 : 0; };
export type Blackout = {f: number; c: HCam; nation?: boolean; /** độ sáng từng thành phố, từng đường bay */ city: (id: CityId) => number; kill?: (i: number) => number; glow?: (id: CityId) => number; children?: React.ReactNode};
/** một khung hình duy nhất cho cả hai lần tắt đèn: cùng máy, cùng sa bàn, cùng nhịp, chỉ khác mạng nào bị tắt */
export const BlackoutMap: React.FC<Blackout> = ({f, c, nation, city, kill = () => 1, glow, children}) => {
  const L = nation ? NATION : SWA, avg = L.reduce((s, i) => s + city(i), 0) / L.length, dim = 0.62 + 0.38 * avg;
  return (
    <MapStage f={f} c={c} L={mapLights(dim)} over={{us: <Borders c={c} k={0.18 + 0.16 * avg} ck={0.3 + 0.28 * avg} />}} build={(S) => {
      table(S); plate(S, {lamps: [...L.map((i, n) => lamp(i, (nation && n >= SWA.length ? 0.55 : 0.6) * city(i) * kill(n), {r: 0.055})), ...BASES.map((b) => lamp(b, 0.5 * city(b), {r: 0.12})), ...L.map((i) => lamp(i, 0.72 * (glow?.(i) ?? 0), {r: 0.045, c: C4.box}))]});
      BASES.forEach((b) => basePost(S, b, 0.05, city(b), 0.36));
    }}>
      <Net c={c} f={f} routes={nation ? NROUTES : ROUTES} on={(a, b, i) => Math.min(city(a), city(b)) * kill(i)} k={nation ? 0.42 : 0.5} />
      {BASES.map((b) => <Beam key={b} c={c} id={b} k={city(b)} H={0.36} />)}
      {children}
    </MapStage>
  );
};
/** máy quay của cú tắt đèn: t tính từ lúc cảnh mở */
export const offCam = (t: number): HCam => cutCam(t, 420, [{at: 0, e: [[0.35, 2.35, -3.75], [-0.25, 2.75, -4.15]], a: [[0, 0.02, -0.12], [0, 0.02, -0.12]], F: [860, 860]}], 0.05);
/** 2/3 mạng tắt, 1/3 còn sáng */
const KEEP = new Set(SWA.filter((id, i) => rnd(i * 3.9 + 2) < 0.34 || id === 'DAL'));
const Quit: Shot['C'] = ({f, end}) => {
  const t0 = at(80) - 8, a = at(81), off = wf(82, 'off') - 2, on = wf(82, 'on') - 2, fl = f >= off && f < on ? 1 : 0, back = ez((f - on - 3) / 22);
  mark('blackout', f, a); mark('off', f, off); mark('on', f, on);
  const c = f < at(82) - 6 ? offCam(f - t0) : cutCam(f, end, [{at: at(82) - 6, e: [[1.15, 1.6, -2.95], [0.9, 1.55, -2.85]], a: [[0.02, 0.06, -0.06], [0.02, 0.06, -0.06]], F: [820, 840]}, {at: on - 3, e: [[-0.5, 2.3, -3.5], [-0.2, 2.15, -3.3]], a: [[0, 0.02, -0.12], [0, 0.02, -0.12]], F: [840, 860]}], 0.05), city = (id: CityId) => { const w = KEEP.has(id) ? 1 : waveOff(id, f, a, 40); return f < off ? w : fl ? (f < off + 5 ? w * (rnd(f) > 0.5 ? 0.6 : 0.1) : 0) : back; };
  const PB = (k: number, col: string) => <g transform="translate(838 122)" fill="none" stroke={col} strokeWidth={9} strokeLinecap="round" opacity={f2(k)}><path d="M-19 -26A32 32 0 1 0 19 -26" /><path d="M0 -44V-8" /></g>;
  return (
    <BlackoutMap f={f} c={c} city={city} kill={(i) => (f >= on ? 1 : f >= a ? (KEEP.has(SWA[i % SWA.length]) ? 1 : 0.9) : 1)} glow={(id) => (f > a + 60 && f < off && !KEEP.has(id) ? 0.8 : 0)}>
      {f < a + 30 && <g opacity={f2(vis(f, t0 + 8, a - 4))}>{[22, 23, 24, 25, 26].map((d, i) => { const q = t0 + 12 + i * Math.round((wf(80, '26th') - t0 - 12) / 4), v = vis(f, q), hot = d === 26; if (f >= q) mark('tick', f, q); return <g key={d} transform={`translate(${48 + i * 74} ${f1(440 + 10 * (1 - v))})`}><rect width={66} height={52} fill={v > 0.1 ? (hot ? C4.box : '#22344F') : '#121C2E'} opacity={0.94} /><text x={33} y={18} textAnchor="middle" fontFamily={DISP} fontSize={12} fontWeight={600} letterSpacing={2} fill={hot && v > 0.1 ? '#201003' : C4.dim}>DEC</text><text x={33} y={44} textAnchor="middle" fontFamily={DISP} fontSize={27} fontWeight={700} fill={hot && v > 0.1 ? '#201003' : C4.ink} opacity={f2(0.25 + 0.75 * v)}>{d}</text></g>; })}</g>}
      <Lab f={f} at={wf(80, '26th') - 6} out={off - 6} x={48} y={64} t="DEC 26" sub="SOUTHWEST STOPS TRYING TO CATCH UP" col={C4.box} size={23} />
      <Stat f={f} at={wf(81, 'two') - 2} out={off - 6} x={64} y={424} t="2/3" small="OF FLIGHTS CANCELED" sub="FOR THREE DAYS" size={86} />
      {f >= at(82) && PB(vis(f, at(82) + 6), f < off ? C4.dim : fl ? C4.box : C4.green)}
      <Lab f={f} at={off} out={on - 3} x={48} y={470} t="OFF" col={C4.box} size={34} /><Lab f={f} at={on} x={48} y={470} t="ON AGAIN" col={C4.green} size={34} />
    </BlackoutMap>
  );
};
/* 3 · một nghìn nhân viên được huấn luyện để gọi từng người */
const Callers: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(83) - 8, e: [[-5.6, 1.75, 1.2], [-4.4, 1.7, 0.9]], a: [[2.2, 1.0, 3.9], [2.6, 1.0, 3.9]], F: [500, 520]}, {at: wf(83, 'calling') - 8, e: [[-1.42, 1.42, 0.34], [-1.22, 1.38, 0.28]], a: [[0.12, 1.08, -0.22], [0.1, 1.08, -0.22]], F: [600, 650]}], 0.09), cl = f >= wf(83, 'calling') - 8;
  return (
    <OpsStage f={f} c={c} shN={cl ? 1 : 2} fp={cl ? [0, 1.2, -0.3] : [-1, 1.1, 3.2]} fk={cl ? 4 : 1.4} people={9} wall={<NetWall f={f} bad={0.3} off={0.5} />} mons={[<Unknown key={0} f={f} n={9} done={Math.floor((f - at(83)) / 16)} />, <Unknown key={1} f={f} n={9} />, null]} build={(S) => {
      deskClutter(S, {kb: KB_POS, kbYaw: 0, mouse: MS_POS}); swivelChair(S, OPS.sit, ID);
      act(S, f, 'sched2', {trim: cl ? 0.14 : undefined, p: OPS.sit, deg: 180, sit: {y: OPS.seat}, lean: 5 + 1.3 * Math.sin(f * 0.052), twist: 2.5 * Math.sin(f * 0.028), mouth: cl ? 0.28 + 0.24 * Math.sin(f * 0.5) * Math.sin(f * 0.17) : 0, ...lookChain(f, [{at: 0, p: [-0.4, 1.05, 0.6]}, {at: wf(83, 'crew'), p: [0.3, 1.15, 0.7]}, {at: wf(83, 'one') + 8, p: [-0.5, 1.02, 0.58]}]), poseL: typingPose(f, -1, 0.85, 0.94), poseR: typingPose(f, 1, 0.85, 0.94)});
    }}>
      <Stat f={f} at={wf(83, 'thousand') - 4} out={wf(83, 'calling') - 12} x={64} y={424} n={{to: 1000, dur: 26, pre: '~'}} small="EMPLOYEES TRAINED TO HELP" size={76} col={C4.amber} />
      <Lab f={f} at={wf(83, 'calling')} x={48} y={470} t="ONE CALL AT A TIME" size={21} />
      <Illus f={f} />
    </OpsStage>
  );
};
/* 4 · máy bay rỗng bay về chỗ cũ, cửa sổ tối đen */
const Ferry: Shot['C'] = ({f, end}) => {
  const t = f - at(84) + 10, z = 6 + t * 0.09, c = cutCam(f, end, [{at: at(84) - 10, e: [[21, 60.8, 33], [19.5, 60.4, 32]], a: [[0, 60.6, 5.5], [0, 60.8, 9]], F: [560, 590]}], 0.14);
  return (
    <Stage f={f} c={c} fd={520} fmax={0.9} fog="#8C6A68" amb={[0.15, 0.15, 0.2]} L={[{p: [-120, 74, 90], c: [2.2, 1.24, 0.72], r: 260}, {p: [90, 110, -60], c: [0.5, 0.66, 1.1], r: 200}]} build={(S) => {
      apron(S, c, 'dusk', {far: false}); S.q.pop();
      // biển mây dưới cánh trải tới chân trời
      S.quad([-900, 30, -900], [1800, 0, 0], [0, 0, 1800], [0, 1, 0], (h) => { const X = h.x + f * 0, Z = h.z + t * 0.9, n = cloud(X, Z), n2 = cloud(X + 2.4, Z) - n, n3b = cloud(X, Z + 2.4) - n; h.nx = -n2 * 1.5; h.nz = -n3b * 1.5; h.ny = 1; const l = Math.hypot(h.nx, 1, h.nz); h.nx /= l; h.ny /= l; h.nz /= l; h.r = 150 + 50 * n; h.g = 146 + 46 * n; h.b = 160 + 44 * n; h.ss = 0.4; h.gk = 0.03; }, {id: 'clouds', ao: false});
      jet(S, {p: [0, 57.8 + 0.12 * Math.sin(f * 0.05), z - 6], yaw: 2, pitch: -2, roll: 1.4 * Math.sin(f * 0.03), win: 0, gear: false, beacon: f % 34 < 5 ? 1 : 0});
    }}>
      <Lead c={c} p={[1.9, 61.2, z - 2]} f={f} at={at(84) + 8} to={[600, 120]} t="NOBODY IN THE BACK" sub="PUTTING PLANES BACK IN PLACE" col={C4.box} />
    </Stage>
  );
};
const cloud = (x: number, z: number) => { const s = (a: number, b: number) => Math.sin(a) * Math.cos(b); return clamp(0.5 + 0.26 * s(x * 0.043 + 1.3 * s(z * 0.02, x * 0.013), z * 0.037) + 0.16 * s(x * 0.11 + 2, z * 0.093 + 1.7 * s(x * 0.05, z * 0.04)) + 0.09 * s(x * 0.29, z * 0.26 + 3) + 0.05 * s(x * 0.7 + z * 0.3, z * 0.66)); };
/* 5 · 30/12: mạng sáng lại */
const BackUp: Shot['C'] = ({f, end}) => {
  const up = wf(85, 'back') - 4, c = cutCam(f, end, [{at: at(85) - 8, e: [[-0.3, 2.75, -4.1], [0.1, 2.6, -3.9]], a: [[0, 0.02, -0.12], [0, 0.02, -0.12]], F: [860, 860]}, {at: wf(85, '34') - 9, e: [[1.3, 1.7, -3.0], [1.0, 1.6, -2.9]], a: [[0.02, 0.04, -0.06], [0.0, 0.04, -0.06]], F: [820, 840]}, {at: at(86) - 6, e: [[-0.9, 2.3, -3.6], [-0.5, 2.15, -3.4]], a: [[0, 0.02, -0.12], [0, 0.02, -0.12]], F: [840, 860]}], 0.05), n34 = wf(85, '34') - 3, tot = wf(86, 'more') - 3;
  const city = (id: CityId) => ez((f - up - Math.hypot(CITY[id][0] - CITY.DAL[0], CITY[id][1] - CITY.DAL[1]) * 0.09) / 16);
  mark('on', f, up);
  return (
    <BlackoutMap f={f} c={c} city={city}>
      <Lab f={f} at={wf(85, 'december') - 2} x={48} y={64} t="DEC 30" sub="THE SCHEDULE IS BACK" col={C4.green} size={23} />
      <Stat f={f} at={n34} out={tot - 6} x={64} y={424} t="34" small="CANCELED, ALL DAY" size={86} col={C4.green} />
      <Stat f={f} at={tot} x={64} y={424} n={{to: 16000, dur: 30, pre: '>'}} small="CANCELED BEFORE THAT" size={86} />
    </BlackoutMap>
  );
};

/* ═════════════ 6 · SÁU TUẦN TRƯỚC: LỜI CẢNH BÁO ═════════════ */
const WARN: [string, number][] = [['ONE THUNDERSTORM', wf(88, 'one') - 3], ['ONE AIR TRAFFIC CONTROL EVENT', at(89) - 2], ['ONE ROUTER FAILURE', at(90) - 2]];
/** màn hình thu: sóng âm chạy theo biên độ thật của giọng đọc */
const Wave: React.FC<{f: number}> = ({f}) => <g><rect width={920} height={500} fill="#0A1220" /><rect width={920} height={46} fill="#16243C" /><text x={22} y={32} fontFamily={DISP} fontSize={26} fontWeight={700} letterSpacing={3} fill={C4.ink}>PODCAST</text><circle cx={840} cy={23} r={f1(6 + 7 * level(f))} fill={C4.box} /><WaveRoll f={f} x={20} y={272} w={880} h={380} back={64} fwd={28} st={1} sw={6} col="#9DBCE6" dim="#35507A" /></g>;
const Podcast: Shot['C'] = ({f, end}) => {
  const pr = wf(87, 'president') - 8, c = cutCam(f, end, [{at: DIP.warning[1], e: [[-0.5, 0.42, -0.56], [-0.34, 0.37, -0.44]], a: [[0.08, 0.31, 0.08], [0.08, 0.31, 0.08]], F: [600, 640]}, {at: pr, e: [[-0.28, 0.33, -0.34], [-0.2, 0.33, -0.3]], a: [[0.0, 0.305, 0.06], [0.02, 0.305, 0.06]], F: [640, 680]}, {at: wf(87, 'went') - 6, e: [[0.52, 0.3, -0.5], [0.44, 0.31, -0.52]], a: [[0.02, 0.27, 0.06], [0.02, 0.27, 0.06]], F: [640, 660]}], 0.1), v = level(f);
  return (
    <Stage f={f} c={c} fd={9} fp={[0.02, 0.3, 0.02]} fk={5} L={[{p: [-0.8, 0.85, -0.6], c: [3.4, 2.6, 1.8], r: 0.9}, {p: [0.7, 0.8, 0.6], c: [1.9, 2.6, 3.8], r: 0.95}, {p: [0.4, 0.35, 0.9], c: [0.2 + 0.24 * v, 0.3 + 0.34 * v, 0.5 + 0.5 * v], r: 0.6}, {p: [-0.6, 1.2, 1.2], c: [0.7, 0.5, 0.34], r: 1.1}]} over={{wave: <OnFace c={c} F={WAVE} w={920} h={500} nx={3} ny={2}><Wave f={f} /></OnFace>}} build={(S) => { studio(S); podMic(S, [0, 0.3, 0], [-0.75, 0.05, -0.65]); headphones(S, [0.27, 0, -0.04], 28); }}>
      <Lab f={f} at={wf(87, 'weeks') - 4} out={pr - 2} x={48} y={64} t="SIX WEEKS EARLIER" sub="NOV 7, 2022" size={22} />
      <Lab f={f} at={pr + 4} x={48} y={64} t="CASEY MURRAY" sub="PRESIDENT, PILOTS' UNION (SWAPA)" size={22} />
    </Stage>
  );
};
/* ═════════════ 7 · FLORIDA 10/2021: BẢN THU NHỎ CỦA CÙNG MỘT LỖI ═════════════ */
const Florida: Shot['C'] = ({f, end}) => {
  const st = wf(94, 'storms') - 6, kn = wf(94, 'knocked') - 4, c = cutCam(f, end, [{at: at(93) - 8, e: [[1.75, 1.15, -2.45], [1.55, 1.25, -2.6]], a: [[1.1, 0.06, -0.72], [1.02, 0.05, -0.62]], F: [780, 780]}, {at: kn - 10, e: [[0.9, 1.9, -3.1], [0.5, 2.1, -3.4]], a: [[0.45, 0.05, -0.3], [0.25, 0.04, -0.2]], F: [800, 800]}, {at: at(95) - 6, e: [[-0.6, 1.9, -3.3], [-0.3, 1.8, -3.1]], a: [[0.02, 0.02, -0.16], [0.04, 0.02, -0.16]], F: [800, 820]}], 0.05), u = (f - kn) / 120;
  const O = mp(790, 540, 0.05), hit = (id: CityId) => ez(clamp((u * 1.6 - Math.hypot(CITY[id][0] - 790, CITY[id][1] - 540) / 520) * 5));
  mark('dots', f, kn);
  return (
    <MapStage f={f} c={c} over={{us: <Borders c={c} />}} build={(S) => { table(S); plate(S, {lamps: [...SWA.map((i) => { const h = hit(i); return lamp(i, 0.35 + 0.3 * h, {r: lerp(0.05, 0.09, h), c: h > 0.05 ? C4.box : undefined}); }), {x: O[0], z: O[2], k: 0.5 * ramp(f, st, 20), r: 0.24, c: [150, 176, 214]}]}); BASES.forEach((b) => basePost(S, b, 0.05, 1 - 0.8 * hit(b), 0.3)); }}>
      <Net c={c} f={f} on={(a, b) => 0.6 * (1 - Math.max(hit(a), hit(b)))} k={0.45} /><Net c={c} f={f} on={(a, b) => Math.max(hit(a), hit(b))} col={C4.box} k={0.55} flow={false} />
      {/* xoáy dông: các cung mây quay quanh Florida */}
      {Array.from({length: 26}, (_, i) => { const r = 0.05 + 0.27 * rnd(i * 2.7), a0 = rnd(i * 5.1) * 6.28 + f * (0.012 + 0.012 * (0.3 - r)), P = Array.from({length: 7}, (_v, j) => pj(c, [O[0] + r * Math.cos(a0 + j * 0.16), 0.13 + 0.05 * rnd(i), O[2] + r * Math.sin(a0 + j * 0.16)])); return <path key={i} d={`M${P.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}`} fill="none" stroke="#C6D6EC" strokeWidth={f1(3 + 9 * rnd(i * 3.3))} strokeLinecap="round" opacity={f2(0.2 * ramp(f, st, 24))} />; })}
      {f > st && <Ripple c={c} p={[O[0], 0.06, O[2]]} f={f} at={st} R={0.5} per={80} n={3} col="#C6D6EC" w={1.6} k={0.7} />}{f > kn && SWA.filter((_, i) => i % 2 === 0).map((i) => hit(i) > 0.5 && <Ripple key={i} c={c} p={cityP(i, 0.056)} f={f} at={kn + 20 + Math.round(30 * rnd(CITY[i][1]))} R={0.14} per={62} n={1} />)}
      {f > st && f % 47 < 3 && <circle cx={f1(pj(c, O)[0] + 60 * (rnd(f) - 0.5))} cy={f1(pj(c, O)[1] - 20)} r={26} fill="#EAF2FF" opacity={0.5} />}
      <Lab f={f} at={wf(93, 'smaller') - 4} out={wf(94, 'october') - 8} x={48} y={64} t="A SMALLER ONE" size={22} />
      <Lab f={f} at={wf(94, 'october') - 2} x={48} y={64} t="OCTOBER 2021" sub="FLORIDA STORMS, HOLIDAY WEEKEND" size={22} />
      <Lab f={f} at={wf(94, 'same') - 2} out={at(95) - 4} x={48} y={470} t="SAME CREW NETWORK" col={C4.box} size={21} />
      <Stat f={f} at={wf(95, 'more') - 2} x={64} y={424} n={{to: 2000, dur: 26, pre: '>'}} small="FLIGHTS CANCELED" size={78} /><Stat f={f} at={wf(95, '$75') - 2} x={896} y={424} t="$75M" small="COST" size={78} anchor="end" />
    </MapStage>
  );
};
/* 8 · từ 2014 đã cảnh báo; 9 · hoá đơn và án phạt: đồ hoạ hồ sơ giấy 2D, xem Ep04Docs.tsx */

/* ═════════════ 10 · CÚ CHỐT: CẢ NƯỚC MỸ TẮT ĐÈN, 13/11/2026 ═════════════ */
const T0 = DIP.nation[1];
/** đúng máy quay và nhịp của ngày 26/12; sóng tắt mở ở f14394, điểm cuối tối hẳn đúng tiếng "stopped" */
const Nation: Shot['C'] = ({f, end}) => {
  const last = wf(103, 'stopped'), len = last - T0 - 14, c = f < wf(103, 'more') - 10 ? cutCam(f, end, [{at: T0, e: [[0.35, 2.35, -3.75], [-0.25, 2.75, -4.15]], a: [[0, 0.02, -0.12], [0, 0.02, -0.12]], F: [860, 860]}], 0.05) : cutCam(f, end, [{at: wf(103, 'more') - 10, e: [[-1.25, 1.65, -3.0], [-1.0, 1.6, -2.9]], a: [[-0.08, 0.02, -0.06], [-0.06, 0.02, -0.06]], F: [820, 840]}, {at: at(104) - 6, e: [[1.0, 2.1, -3.4], [0.7, 2.0, -3.2]], a: [[0.04, 0.02, -0.1], [0.03, 0.02, -0.1]], F: [840, 860]}], 0.05), city = (id: CityId) => waveOff(id, f, T0 + 1, len);
  mark('blackout', f, T0); mark('off', f, last);
  const faa = wf(104, 'said') - 6, hrs = wf(103, 'more') - 4;
  return (
    <BlackoutMap f={f} c={c} nation city={city} glow={(id) => (f < last + 6 ? 0 : 0.55 * ez((f - last - 6 - 20 * rnd(CITY[id][0])) / 20) * (0.75 + 0.25 * Math.sin(f * 0.08 + CITY[id][0])))}>
      <Lab f={f} at={wf(103, 'november') - 2} x={48} y={64} t="NOV 13, 2026" sub="THE ENTIRE UNITED STATES" col={C4.box} size={25} />
      <Lab f={f} at={last} out={hrs - 6} x={48} y={470} t="DEPARTURES STOPPED" col={C4.box} size={26} />
      <Stat f={f} at={hrs} x={64} y={424} t=">4 HOURS" small="NO DEPARTURES, NATIONWIDE" size={82} />
      <Lab f={f} at={faa} x={914} y={64} anchor="end" t="FAA: BADLY INSTALLED ROUTER" sub="SUSPECTED CAUSE, PER THE FAA HEAD" col={C4.amber} size={21} />
    </BlackoutMap>
  );
};
/** danh sách của Murray quay lại, dòng thứ ba sáng cam; bản đồ tối, cuối cùng chỉ còn một hãng sáng lên rồi tắt */
const OnTheList: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(105) - 8, e: [[-0.2, 2.7, -4.1], [0.05, 2.35, -3.7]], a: [[-0.62, 0.02, -0.12], [-0.6, 0.02, -0.12]], F: [860, 860]}], 0.05), one = wf(106, 'one') - 6, last = f - (end - 26), k = ez((f - one) / 18), sw = new Set<CityId>(SWA), fade = clamp(last / 24);
  mark('warn', f, at(105) + 2); mark('on', f, one);
  return (
    <BlackoutMap f={f} c={c} nation city={() => 0} glow={(id) => (0.5 + 0.5 * (sw.has(id) ? k : -k)) * (0.9 + 0.1 * Math.sin(f * 0.08 + CITY[id][0]))}>
      <Net c={c} f={f} routes={ROUTES} on={() => k} col={C4.box} k={0.6} flow={false} />
      <Lab f={f} at={at(105) - 4} x={48} y={150} t="CASEY MURRAY, NOV 7, 2022" col={C4.dim} size={16} />
      {WARN.map(([t], i) => { const on = i === 2, a = at(105) - 2 + i * 4, v = vis(f, a); return <g key={t} opacity={f2(v * (on ? 1 : 0.42))}><Lab f={f} at={a} x={48} y={204 + i * 50} t={t} col={on ? C4.box : C4.dim} size={on ? 27 : 21} kind="warn" />{on && <rect x={48} y={326} width={f1(248 * easeOutExpo(clamp((f - at(105) - 14) / 14)))} height={3} fill={C4.box} />}</g>; })}
      <Lab f={f} at={one} x={48} y={430} t="HE MEANT ONE AIRLINE" col={C4.amber} size={24} />
      <rect width={960} height={540} fill="#04070D" opacity={f2(fade)} />
    </BlackoutMap>
  );
};
export const ACT3: Shot[] = [
  {at: DIP.part3[1], hold: {at: DIP.part3[0], to: DIP.part3[1]}, C: ByHand}, {at: at(80) - 8, C: Quit}, {at: at(83) - 8, C: Callers}, {at: at(84) - 10, C: Ferry}, {at: at(85) - 8, C: BackUp},
  {at: DIP.warning[1], hold: {at: DIP.warning[0], to: DIP.warning[1], text: 'SIX WEEKS EARLIER'}, C: Podcast}, {at: at(88) - 8, C: PodcastTape}, {at: at(91) - 6, C: Holidays}, {at: at(93) - 8, C: Florida}, {at: at(96) - 6, C: Since}, {at: at(97) - 8, C: LossSheet}, {at: wf(98, 'record') - 6, C: PenaltyOrder},
  {at: DIP.nation[1], hold: {at: DIP.nation[0], to: DIP.nation[1]}, C: Nation}, {at: at(105) - 8, fade: 10, C: OnTheList},
];
export {nrm3, type Scn};
