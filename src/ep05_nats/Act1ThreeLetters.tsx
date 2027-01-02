/** PHẦN 1 · THREE LETTERS f1950–f5940:
 *  (a) băng dữ liệu tuyến bay nằm trên bàn: con trỏ xuôi khoá APSOV (điểm vào Anh), con trỏ ngược gạch SITET và ETRAT (không có trong bản gốc hãng nộp) rồi dừng ở DVL;
 *  (b) sa bàn Bắc Đại Tây Dương: từ bờ biển Normandy (DVL — DEAUVILLE) lùi cao, lia qua đại dương tới Bắc Dakota (DVL — DEVIL'S LAKE), sợi cam nối hai ghim;
 *  (c) mặt cắt hai phòng máy tách biệt, hai đường điện độc lập, cùng một bản phần mềm: tờ kế hoạch bay cũ đi qua làm tắt cả hai.
 *  Không bịa dòng log của FPRSA-R: băng chỉ in tên điểm mốc; mọi mô phỏng gắn nhãn ILLUSTRATION. */
import React from 'react';
import {add3, clamp, ez, f1, f2, lerp, mix3, pj, ramp, type HCam, type V3} from '../core/CoreEng';
import {bump, fbm, mixc, mulc, n3, plainMat, setc, sstep, type Mat, type Scn} from '../core/CoreRay';
import {easeOutExpo} from '../rules/motionTokens';
import {C5, DATA, DISP, OnFace, Stage, cutCam, every, face, faceQuad, seam, type Face} from './Ep05Assets';
import {PlanInk, RK, planFace, planPath, planSheet, rack, rackFaces, rackOver} from './Ep05Sets';
import {DIP, T} from './timings';
import {Bracket, Illus, Lab, Lead, Pin3, Strike, mark, vis} from './Ep05Hud';
import {DVL_ND, DVL_FR, SeaStage, Coast, Graticule, Thread, glowOf, greatArc, llP, pinPost, PLACE} from './Ep05Atlantic';
import {Chapter, type Shot} from '../ep04_lostpilots/Ep04Timeline';

/* ═════════════ (a) BĂNG DỮ LIỆU TUYẾN BAY ═════════════ */
/** các ô trên băng: tên điểm mốc thật trong câu chuyện, ô '···' là đoạn tuyến rút gọn */
export const CELLS = ['LAX', '···', 'DVL', '···', 'APSOV', '···', 'SITET', '···', 'ETRAT', '···', 'DVL', '···', 'ORY'];
const CW = 0.17, TL = CELLS.length * CW, TX0 = -TL / 2, TY = 0.742, TZ = 0;
/** tâm ô i trên mặt băng */
export const cellP = (i: number, y = TY + 0.0015): V3 => [TX0 + (i + 0.5) * CW, y, TZ];
const tapeFace = (i: number): Face => face(`tp${i}`, cellP(i), [1, 0, 0], [0, 0, -1], [0, 1, 0], CW, 0.1);
const TAPE: Mat = (h) => { setc(h, [206, 199, 182], 0.95 + 0.07 * n3(h.x * 140, 1, h.z * 140)); const e = Math.abs(h.z - TZ), hole = Math.hypot(every(h.x, 0.0254), e - 0.0425); if (e > 0.036 && hole < 0.0032) { setc(h, [24, 22, 20]); h.dt = 1; } h.gk = 0.02; h.ss = 0.2; };
const DESK: Mat = (h) => { setc(h, [44, 40, 38], 0.86 + 0.2 * fbm(h.x * 2, 1, h.z * 2)); mixc(h, [58, 50, 44], 0.35 * sstep(0.5, 0.8, n3(h.x * 0.8, 3, h.z * 14))); bump(h, 120, 0.04); h.gl = 0.07; h.gp = 12; h.gk = 0.05; };
/** ô chữ trên băng: tên điểm mốc bằng phông dữ liệu; ô trạng thái tô theo con trỏ */
const CellInk: React.FC<{t: string; st: 'none' | 'entry' | 'struck' | 'exit' | 'dvl'}> = ({t, st}) => (
  <g>
    <path d="M0 6H170M0 94H170" stroke="#8C8578" strokeWidth={1.2} /><path d="M169 14V86" stroke="#B4AC9B" strokeWidth={1} strokeDasharray="3 3" />
    <text x={85} y={64} textAnchor="middle" fontFamily={DATA} fontSize={t === '···' ? 30 : 34} fontWeight={700} letterSpacing={1} fill={st === 'struck' ? '#8A8278' : st === 'exit' || st === 'dvl' ? '#B53A00' : st === 'entry' ? '#1F6B43' : '#24262B'}>{t}</text>
  </g>
);
const Tape: Shot['C'] = ({f, end}) => {
  const t0 = DIP.part1[1], lax = T('part1.lax'), fwd = T('part1.fwd'), aps = T('part1.apsov'), back = T('part1.back'), etr = T('part1.etrat'), sit = T('part1.sitet'), dvl = T('part1.dvl'), two = T('part1.twice');
  // con trỏ xuôi: LAX → APSOV; con trỏ ngược: từ ETRAT lùi về DVL đầu tiên
  const fw = lerp(0, 4, ez(clamp((f - fwd) / Math.max(1, aps - fwd)))), bw = f < etr ? 8 : f < sit ? lerp(8, 6, ez(clamp((f - etr) / 40))) : f < dvl ? lerp(6, 2, ez(clamp((f - sit) / Math.max(1, dvl - sit)))) : 2;
  const look = f < back ? cellP(lerp(0, 4, ez(clamp((f - t0) / Math.max(1, aps - t0)))) + (f < aps ? 0 : 0)) : f < two ? cellP(bw) : cellP(6);
  const c = cutCam(f, end, [
    {at: t0, e: [[-1.5, 1.32, -0.62], [-1.2, 1.28, -0.58]], a: [[TX0 + 0.4, TY, 0], [TX0 + 0.5, TY, 0]], F: [640, 660]},
    {at: fwd - 6, e: [add3(cellP(1), [-0.15, 0.42, -0.5]), add3(cellP(3.6), [-0.15, 0.4, -0.48])], a: [cellP(1.6), cellP(4)], F: [660, 680]},
    {at: back - 6, e: [add3(cellP(8.4), [0.3, 0.38, -0.46]), add3(cellP(6.5), [0.2, 0.36, -0.44])], a: [cellP(8), cellP(6)], F: [660, 680]},
    {at: sit + 20, e: [add3(cellP(5.5), [0.1, 0.46, -0.6]), add3(cellP(3.4), [0.05, 0.42, -0.56])], a: [cellP(5), cellP(2.6)], F: [660, 680]},
    {at: two - 8, e: [[0.1, 2.05, -0.95], [0.05, 2.1, -1.0]], a: [[0, TY, 0.06], [0, TY, 0.06]], F: [560, 560]},
  ], 0.04);
  const st = (i: number): 'none' | 'entry' | 'struck' | 'exit' | 'dvl' => (i === 4 && f >= aps ? 'entry' : (i === 6 && f >= sit + 10) || (i === 8 && f >= etr + 10) ? 'struck' : i === 2 && f >= dvl ? 'exit' : i === 10 && f >= two ? 'dvl' : 'none');
  const px = (i: number, dy = 0): [number, number] => { const q = pj(c, add3(cellP(i), [0, 0, dy])); return [q[0], q[1]]; };
  const corner = (i: number): V3[] => [add3(cellP(i), [-CW / 2 + 0.006, 0, -0.05]), add3(cellP(i), [CW / 2 - 0.006, 0, 0.05])];
  void look;
  return (
    <Stage f={f} c={c} fd={12} fog="#0E141F" L={[{p: [-1.2, 2.4, -1.4], c: [1.9, 1.86, 1.78], r: 3.2, d: [0.4, -0.75, 0.5], cut: 0.72}, {p: [1.6, 1.6, 1.5], c: [0.55, 0.78, 1.25], r: 2.8}, {p: [0.2, 1.2, -1.8], c: [0.22, 0.23, 0.28], r: 3}]} fp={look} fk={3.4} over={Object.fromEntries(CELLS.map((t, i) => [`tp${i}`, <OnFace key={i} c={c} F={tapeFace(i)} w={170} h={100} nx={2} ny={1}><CellInk t={t} st={st(i)} /></OnFace>]))} build={(S) => {
      S.quad([-30, TY - 0.03, -30], [60, 0, 0], [0, 0, 60], [0, 1, 0], DESK);
      // băng giấy có bề dày, hai mép cuộn
      S.grp(TAPE); S.bx([TX0 - 0.04, TY - 0.03, TZ - 0.05], [TX0 + TL + 0.04, TY + 0.0008, TZ + 0.05], 0.0006);
      for (let i = 0; i < CELLS.length; i++) S.quad(add3(tapeFace(i).O, [0, 0.0004, 0]), tapeFace(i).U, tapeFace(i).V, [0, 1, 0], TAPE, {id: `tp${i}`, ao: false});
      S.grp(plainMat('#C9C1AE', 0.02, 8, {n: 0.08, fr: 60, grit: 0.02})); S.cyl([TX0 - 0.09, TY - 0.03 + 0.045, TZ - 0.055], 0.11, 0.045, 0.045, {l: [1, 0, 0], u: [0, 0, 1], f: [0, -1, 0]}, 0.004).cyl([TX0 + TL + 0.09, TY - 0.03 + 0.045, TZ - 0.055], 0.11, 0.045, 0.045, {l: [1, 0, 0], u: [0, 0, 1], f: [0, -1, 0]}, 0.004);
      S.grp(plainMat('#2A2E35', 0.2, 14)); for (const x of [TX0 - 0.09, TX0 + TL + 0.09]) S.cyl([x, TY - 0.03 + 0.045, TZ - 0.07], 0.14, 0.012, 0.012, {l: [1, 0, 0], u: [0, 0, 1], f: [0, -1, 0]}, 0.002);
    }}>
      <Chapter f={f} at={t0 + 4} no="PART 1" title="THREE LETTERS" />
      <Lab f={f} at={lax} out={fwd - 8} x={912} y={70} t="FBU37M · FILED ROUTE" sub="LAX → ORY" col={C5.amber} anchor="end" size={18} />
      {f >= fwd && f < back && <Bracket c={c} pts={corner(fw)} f={f} at={fwd} col={C5.green} t={f >= aps ? 'UK ENTRY' : 'SEARCH →'} sub={f >= aps ? 'APSOV · FOUND' : undefined} />}
      {f >= aps && <Bracket c={c} pts={corner(4)} f={f} at={aps} col={C5.green} side="bottom" t={f >= back ? 'ENTRY' : undefined} />}
      {f >= back && <Bracket c={c} pts={corner(bw)} f={f} at={back} col={C5.box} t={f >= dvl ? 'EXIT = DVL?' : '← SEARCH FOR UK EXIT'} sub={f >= dvl ? 'FIRST MATCH ON THE ROUTE' : undefined} />}
      {[6, 8].map((i) => { const a = i === 6 ? sit : etr, k = clamp((f - a) / 10); if (k <= 0) return null; mark('strike', f, a); const p = px(i), q = px(i + 0.42); return <Strike key={i} x={p[0]} y={p[1]} w={Math.abs(q[0] - p[0]) * 1.7} k={k} />; })}
      <Lab f={f} at={etr + 14} out={dvl - 6} x={912} y={470} t="SITET · ETRAT" sub="NOT IN THE FILED PLAN" col={C5.box} anchor="end" size={19} />
      {f >= two && <><Bracket c={c} pts={corner(2)} f={f} at={two} col={C5.box} side="bottom" t="DVL" sub="DEVIL'S LAKE, ND" /><Bracket c={c} pts={corner(10)} f={f} at={two + 8} col={C5.box} side="bottom" t="DVL" sub="DEAUVILLE, FRANCE" /><Lab f={f} at={two + 20} x={48} y={470} t="SAME THREE LETTERS" sub="TWO DIFFERENT PLACES" col={C5.box} size={20} /></>}
      <Illus f={f} t="ILLUSTRATION · ROUTE SHORTENED" />
    </Stage>
  );
};

/* ═════════════ (b) HAI ĐIỂM DVL TRÊN SA BÀN ═════════════ */
const FR = llP(DVL_FR[0], DVL_FR[1], 0.03), ND = llP(DVL_ND[0], DVL_ND[1], 0.03), ARC = greatArc(DVL_FR, DVL_ND, 44, 0.05, 0.08);
const TwoDVL: Shot['C'] = ({f, end}) => {
  const t0 = DIP.dvl[1], fr = T('part1.fr'), lift = T('part1.lift'), nd = T('part1.nd'), th = T('part1.thread'), apart = T('part1.apart'), exit = T('part1.exit');
  const mid = mix3(FR, ND, 0.5);
  const c = cutCam(f, end, [
    {at: t0, e: [add3(FR, [-0.1, 0.32, -0.62]), add3(FR, [-0.12, 0.36, -0.66])], a: [add3(FR, [0.02, 0, 0.06]), add3(FR, [0.0, 0, 0.06])], F: [620, 640]},
    {at: lift, e: [add3(FR, [-0.6, 1.5, -2.2]), add3(ND, [1.6, 1.35, -2.0])], a: [add3(FR, [-0.6, 0, 0.2]), add3(ND, [0.3, 0, 0.1])], F: [620, 620]},
    {at: nd - 6, e: [add3(ND, [0.15, 0.36, -0.66]), add3(ND, [0.18, 0.38, -0.7])], a: [add3(ND, [0.02, 0, 0.05]), add3(ND, [0.02, 0, 0.05])], F: [620, 640]},
    {at: th - 4, e: [add3(mid, [0, 3.0, -3.3]), add3(mid, [0, 3.2, -3.55])], a: [add3(mid, [0, 0, 0.2]), add3(mid, [0, 0, 0.2])], F: [620, 620]},
    {at: exit - 6, e: [add3(mid, [0.3, 2.3, -3.4]), add3(mid, [0.2, 2.2, -3.25])], a: [add3(mid, [-0.1, 0.15, 0.15]), add3(mid, [-0.1, 0.15, 0.15])], F: [580, 590]},
  ], 0.03);
  const kF = ez(clamp((f - fr) / 20)), kN = ez(clamp((f - nd) / 20)), draw = ez(clamp((f - th) / 46));
  const glow = [glowOf(DVL_FR, 0.9 * kF, 0.06, C5.box), glowOf(DVL_ND, 0.9 * kN, 0.06, C5.box), glowOf(PLACE.london, 0.55, 0.05), glowOf(PLACE.paris, 0.5, 0.045)];
  if (f >= th) mark('burst', f, th);
  return (
    <SeaStage f={f} c={c} sea={{glow}} fp={f < lift ? FR : f < th ? ND : mid} fk={f < th ? 2.4 : 1.4} over={{land: <Coast c={c} k={0.42} />, sea: <Graticule c={c} k={0.12} />}} build={(S) => { pinPost(S, DVL_FR, kF, 0.2); pinPost(S, DVL_ND, kN, 0.2); }}>
      <Pin3 c={c} p={add3(FR, [0, 0.2 * kF + 0.03, 0])} f={f} at={fr + 6} t="DVL — DEAUVILLE, FRANCE" sub="WAYPOINT" col={C5.box} size={17} dy={-14} />
      <Pin3 c={c} p={add3(ND, [0, 0.2 * kN + 0.03, 0])} f={f} at={nd + 6} t="DVL — DEVIL'S LAKE, ND" sub="WAYPOINT" col={C5.box} size={17} dy={-14} />
      <Thread c={c} pts={ARC} f={f} draw={draw} />
      <Lab f={f} at={apart} x={480} y={96} t="~4,000 NM APART" sub="PER THE NATS REPORT" col={C5.box} size={24} anchor="middle" />
      <ExitBeforeEntry f={f} at={exit} />
      <Illus f={f} t="ILLUSTRATION · PIN POSITIONS APPROXIMATE" />
    </SeaStage>
  );
};
/** sơ đồ thứ tự: hệ thống cần ENTRY trước EXIT, nhưng điểm "EXIT" nó chọn lại nằm trước ENTRY trên tuyến */
const ExitBeforeEntry: React.FC<{f: number; at: number}> = ({f, at}) => {
  const k = vis(f, at);
  if (k <= 0.01) return null;
  mark('card', f, at, k);
  const a = ez(clamp((f - at - 10) / 24)), chip = (x: number, t: string, s: string, col: string, o: number) => <g transform={`translate(${x} 0)`} opacity={f2(o)}><rect width={150} height={54} fill={C5.night} opacity={0.88} /><rect width={150} height={3} fill={col} /><text x={12} y={26} fontFamily={DISP} fontSize={21} fontWeight={700} letterSpacing={1.4} fill={col}>{t}</text><text x={12} y={45} fontFamily={DISP} fontSize={13.5} fontWeight={600} letterSpacing={1.2} fill={C5.dim}>{s}</text></g>;
  return (
    <g opacity={f2(k)} transform={`translate(${f1(262 + 20 * (1 - k))} 392)`}>
      <text x={0} y={-14} fontFamily={DISP} fontSize={30} fontWeight={700} letterSpacing={2} fill={C5.ink} stroke={C5.night} strokeWidth={5} strokeOpacity={0.55} paintOrder="stroke">EXIT BEFORE ENTRY</text>
      {chip(0, 'EXIT', 'DVL · NORTH DAKOTA', C5.box, a)}{chip(286, 'ENTRY', 'APSOV · UK', C5.green, 1)}
      <path d={`M${f1(282 - 124 * a)} 27H282`} stroke={C5.box} strokeWidth={2.4} /><path d={`M${f1(160 + 122 * (1 - a))} 27l10 -7v14z`} fill={C5.box} opacity={f2(a)} />
      <text x={221} y={74} textAnchor="middle" fontFamily={DISP} fontSize={14} fontWeight={600} letterSpacing={1.6} fill={C5.dim} opacity={f2(a)}>ORDER ON THE ROUTE</text>
    </g>
  );
};

/* ═════════════ (c) HAI PHÒNG MÁY TÁCH BIỆT, CÙNG MỘT PHẦN MỀM ═════════════ */
const CA: V3 = [-1.1, 0, 1.2], CB: V3 = [1.1, 0, 1.2], WALL_H = 1.25;
const FCA = rackFaces('CA', CA), FCB = rackFaces('CB', CB);
const slabMat: Mat = (h) => { const top = h.ny > 0.8; setc(h, top ? [112, 116, 122] : [58, 62, 70], 0.9 + 0.16 * fbm(h.x * 4, h.y * 4, h.z * 4)); if (top) { const g = every(h.x + h.z, 0.05); seam(h, g, 0.006, 0.25); } bump(h, 70, 0.06); h.gk = 0.07; h.gl = 0.04; };
const groundMat: Mat = (h) => { setc(h, [34, 38, 44], 0.84 + 0.24 * fbm(h.x * 0.7, 2, h.z * 0.7)); bump(h, 50, 0.08); h.gk = 0.08; };
const panelMat = plainMat('#5A626E', 0.12, 12, {n: 0.1, fr: 30, grit: 0.05});
/** cáp điện tự sáng từng đốt chạy về tủ: on = độ sáng 0..1 */
const feedMat = (col: [number, number, number], on: number, f: number): Mat => (h) => { setc(h, [40, 46, 56], 0.9 + 0.1 * n3(h.x * 40, h.y * 40, h.z * 40)); h.gl = 0.14; h.gp = 14; h.gk = 0.04; if (on > 0.01) { const u = ((h.z - Math.abs(h.x) * 0.6 + f * 0.018) % 0.32 + 0.32) % 0.32; if (u < 0.16) { mixc(h, col, 0.85 * on); h.em = 0.8 * on; } } };
const cutaway = (S: Scn, f: number, onA = 0, onB = 0) => {
  S.quad([-60, -0.02, -60], [120, 0, 0], [0, 0, 120], [0, 1, 0], groundMat, {ao: false});
  // sàn toà nhà (mép cắt nhìn thấy bề dày) nằm trên mặt đất, không lơ lửng
  S.grp(slabMat); S.bx([-2.6, -0.02, -0.2], [2.6, 0.02, 3.0], 0.004);
  // tường bao cắt ngang ở độ cao WALL_H, tường giữa dày ngăn hai phòng
  for (const [a, b] of [[[-2.6, 0, 2.8], [2.6, WALL_H, 3.0]], [[-2.6, 0, -0.2], [-2.4, WALL_H, 3.0]], [[2.4, 0, -0.2], [2.6, WALL_H, 3.0]], [[-0.15, 0, -0.2], [0.15, WALL_H, 3.0]], [[-2.6, 0, -0.2], [-1.6, 0.45, -0.05]], [[-0.6, 0, -0.2], [0.6, 0.45, -0.05]], [[1.6, 0, -0.2], [2.6, 0.45, -0.05]]] as [V3, V3][]) S.bx(a, b, 0.006);
  // tủ điện (PDU/UPS) trên tường sau mỗi phòng + ống dẫn điện dưới sàn tới tủ
  for (const x of [-1.9, 1.9]) { S.grp(panelMat); S.bx([x - 0.22, 0.3, 2.62], [x + 0.22, 1.05, 2.8], 0.01); S.grp(plainMat('#2B3038', 0.1, 10)); S.bx([x - 0.18, 0.62, 2.6], [x + 0.18, 0.94, 2.625], 0.004); }
  for (const s of [-1, 1]) {
    S.grp(feedMat(s < 0 ? [242, 169, 59] : [60, 123, 224], s < 0 ? onA : onB, f), {cast: false});
    S.chain([[s * 1.9, 0.3, 2.66], [s * 1.9, 0.05, 2.5], [s * 1.5, 0.05, 2.0], [s * 1.1, 0.05, 1.75]], [0.022]);
    // hai đường cáp ngầm từ hai phía toà nhà: nguồn điện độc lập
    S.chain([[s * 1.9, 0.2, 2.9], [s * 1.9, 0.01, 3.6], [s * 2.6, 0.01, 6.0], [s * 4.5, 0.01, 11]], [0.03]);
  }
};
export const FEEDA: V3[] = [[-4.5, 0.02, 11], [-2.6, 0.02, 6.0], [-1.9, 0.03, 3.6], [-1.9, 0.3, 2.9], [-1.9, 0.05, 2.5], [-1.5, 0.06, 2.0], [-1.1, 0.06, 1.75]];
export const FEEDB: V3[] = FEEDA.map((p) => [-p[0], p[1], p[2]] as V3);
const Rooms: Shot['C'] = ({f, end}) => {
  const t0 = T('part1.rooms'), fe = T('part1.feeds'), code = T('part1.code'), same = T('part1.same'), old = T('part1.old'), dead = T('part1.dead');
  const c = cutCam(f, end, [
    {at: t0, e: [[0.0, 3.5, -3.6], [0.3, 3.3, -3.4]], a: [[0, 0.5, 1.4], [0, 0.55, 1.4]], F: [600, 620]},
    {at: code - 6, e: [[0, 2.2, -1.4], [0, 2.1, -1.25]], a: [[0, 1.3, 1.0], [0, 1.32, 1.0]], F: [600, 620]},
    {at: old - 8, e: [[-1.5, 1.9, -1.2], [-1.35, 1.85, -1.05]], a: [add3(CA, [0, 1.2, -0.5]), add3(CA, [0, 1.2, -0.5])], F: [600, 620]},
    {at: dead - 4, e: [[0.0, 3.2, -3.2], [0.0, 3.4, -3.5]], a: [[0, 0.7, 1.3], [0, 0.7, 1.3]], F: [600, 600]},
  ], 0.04);
  const ua = clamp((f - old) / 60), ub = clamp((f - old - 70) / 60), errA = f >= old + 60 ? 1 : 0, errB = f >= dead ? 1 : 0;
  const sa = {label: 'FPRSA-R · PRIMARY', sub: errA ? 'FAULT' : 'ROOM A', err: errA, blink: 0.6 + 0.4 * Math.sin(f * 0.4)}, sb = {label: 'FPRSA-R · BACKUP', sub: errB ? 'FAULT' : 'ROOM B', err: errB, blink: 0.6 + 0.4 * Math.sin(f * 0.4 + 2)};
  const seg = f < old + 70 ? planPath(CA, ua, add3(CA, [-0.5, 1.5, -1.0])) : planPath(CB, ub, add3(CA, [0.5, 1.5, -0.7])), pf = planFace('plan', seg.c, seg.pitch), show = f >= old && seg.vis > 0.02;
  const red = [errA ? add3(CA, [0.2, RK.h + 0.08, -0.38]) : null, errB ? add3(CB, [0.2, RK.h + 0.08, -0.38]) : null].filter(Boolean) as V3[];
  return (
    <Stage f={f} c={c} fd={20} fog="#0C1422" L={[{p: [-2.4, 4.2, -2.2], c: [2.0, 1.98, 1.95], r: 6, d: [0.45, -0.72, 0.52], cut: 0.7}, {p: [2.6, 3.2, 4.2], c: [0.6, 0.85, 1.35], r: 5.5}, {p: [0.5, 2.0, -3.6], c: [0.3, 0.32, 0.38], r: 5}, ...red.map((p) => ({p, c: [1.5, 0.26, 0.16] as V3, r: 1.1}))]} fp={f < code - 6 ? [0, 0.6, 1.4] : f < dead - 4 ? add3(CA, [0, 1.3, -0.5]) : [0, 0.8, 1.3]} fk={2.6} over={{...rackOver(c, FCA, f, sa, {code: f >= code - 6 && f < old}), ...rackOver(c, FCB, f, sb, {code: f >= code - 6 && f < old}), ...(show ? {plan: <OnFace c={c} F={pf} w={210} h={297} nx={2} ny={2}><PlanInk hot={1} /></OnFace>} : {})}} build={(S) => {
      cutaway(S, f, ramp(f, fe, 14), ramp(f, fe + 10, 14));
      rack(S, f, 'CA', CA, sa, {feeder: true}); rack(S, f, 'CB', CB, sb, {feeder: true});
      if (show) planSheet(S, pf);
    }}>
      <Lab f={f} at={t0 + 10} out={fe - 6} x={48} y={470} t="TWO ROOMS · TWO MACHINES" sub="PRIMARY AND BACKUP" col={C5.cool} size={19} />
      <Lead c={c} p={[-1.9, 0.75, 2.62]} f={f} at={fe + 4} out={code - 8} to={[140, 150]} t="POWER FEED A" sub="INDEPENDENT" col={C5.amber} anchor="start" />
      <Lead c={c} p={[1.9, 0.75, 2.62]} f={f} at={fe + 14} out={code - 8} to={[820, 150]} t="POWER FEED B" sub="INDEPENDENT" col={C5.cobalt} anchor="end" />
      {f >= code && f < old && <SameCode c={c} f={f} at={code} same={same} />}
      {f >= old && <Lab f={f} at={old + 10} out={dead - 6} x={48} y={470} t="THE SAME FLIGHT PLAN" sub="SENT TO BOTH" col={C5.box} size={19} />}
      {f >= dead && <Lab f={f} at={dead + 6} x={48} y={470} t="SAME INPUT · SAME CODE" sub="SAME FAILURE" col={C5.box} size={20} />}
      <Illus f={f} t="ILLUSTRATION · CUTAWAY" />
    </Stage>
  );
};
/** nối hai màn hình bằng một khung chung: IDENTICAL SOFTWARE · ZERO DIVERSITY */
const SameCode: React.FC<{c: HCam; f: number; at: number; same: number}> = ({c, f, at, same}) => {
  const k = vis(f, at);
  const P = (F: Face): [number, number][] => [F.O, add3(F.O, F.U), add3(add3(F.O, F.U), F.V), add3(F.O, F.V)].map((p) => pj(c, p) as [number, number]);
  const a = P(FCA.scr), b = P(FCB.scr), ca = [(a[0][0] + a[2][0]) / 2, a[0][1] - 12], cb = [(b[0][0] + b[2][0]) / 2, b[0][1] - 12], top = Math.min(ca[1], cb[1]) - 46, g = ez(clamp((f - same) / 18));
  mark('match', f, same);
  return (
    <g opacity={f2(k)} fill="none">
      {[a, b].map((q, i) => <path key={i} d={`M${q.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z`} stroke={C5.amber} strokeWidth={2} />)}
      <path d={`M${f1(ca[0])} ${f1(ca[1])}V${f1(top)}H${f1(cb[0])}V${f1(cb[1])}`} stroke={C5.amber} strokeWidth={1.8} strokeDasharray={`${f1(900 * g)} 999`} />
      <g opacity={f2(g)} transform={`translate(480 ${f1(top - 14)})`}><rect x={-196} y={-30} width={392} height={50} fill={C5.night} opacity={0.88} /><text y={-6} textAnchor="middle" fontFamily={DISP} fontSize={22} fontWeight={700} letterSpacing={2} fill={C5.ink}>IDENTICAL SOFTWARE</text><text y={13} textAnchor="middle" fontFamily={DISP} fontSize={15} fontWeight={600} letterSpacing={3} fill={C5.amber}>ZERO DIVERSITY</text></g>
    </g>
  );
};

export const ACT1: Shot[] = [
  {at: DIP.part1[1], hold: {at: DIP.part1[0], to: DIP.part1[1]}, C: Tape},
  {at: DIP.dvl[1], hold: {at: DIP.dvl[0], to: DIP.dvl[1], text: 'DVL'}, C: TwoDVL},
  {at: T('part1.rooms'), fade: 16, C: Rooms},
];
export {easeOutExpo, faceQuad, mulc};
