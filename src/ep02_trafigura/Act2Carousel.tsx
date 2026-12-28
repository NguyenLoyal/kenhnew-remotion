/** PHẦN 2 · THE CAROUSEL OF GHOST CONTAINERS — f7341–f11772 (câu 31–47): 2019 → 2022 thương vụ phình to, gần 1.000 hộp chạy
 *  giữa Á — Trung Đông — Âu, tiền vòng qua Mauritius → lỗ hổng cấu trúc: hộp không bao giờ vào nhà máy → giấy tờ giả, sau ổ khoá là
 *  phế liệu → 3 năm không một tiếng chuông → giá niken chao đảo, Citibank nghi ngờ, cắt hạn mức → `Pause ||` ở 358.39 s
 *  → Rotterdam tháng 12/2022: phá niêm phong hàng loạt → lỗ gần $590 triệu, đưa Gupta ra Toà Thượng thẩm Anh. */
import {add3, clamp, ez, lerp, nrm3, ramp} from '../core/CoreEng';
import {strideAt} from '../core/MannequinBody';
import {Chip, Counter, Leader, Reticle, mark} from '../ep01_dontlookup/Ep01Guide';
import {BP, BigStat, Chapter, cutCam} from './Ep02Assets';
import {at, wf} from './Ep02Data';
import {type Shot} from './Ep02Forensic';
import {COND, TYPE} from '../core/CoreKit';
import {BOX_H, BOX_W, boltCutter, boxPts, container, cutterHolds, inspector, inspector2, scrapHeap, type Box} from './Ep02Port';
import {BoardFrame, PortStage} from './Ep02Sets';
import {BillOfLading, BoxToken, CityPin, DotMap, Glide, LANE, LANE_MU, LossBoard, Mark, Panel, StampHit, Swing, TypeLine, YearBar, along, at2, io, type P2} from './Ep02Board';
import {easeOutExpo} from '../rules/motionTokens';

/* 1 · tiêu đề phần + hải trình toàn vùng */
const Lanes: Shot['C'] = ({f, end}) => {
  const k = ez((f - at(31) + 10) / 50);
  const grow = clamp((f - wf(33, 'dozens')) / (wf(33, '1') - wf(33, 'dozens') + 20));
  const n = Math.round(lerp(4, 46, grow * grow));
  const ky = clamp((f - wf(32, '2019')) / (wf(32, '2022') - wf(32, '2019') + 12));
  return (
    <BoardFrame f={f}>
      <DotMap f={f} z={lerp(1.08, 1, ez((f - at(31)) / 120))} c={[470, 280]}>
        <Glide p={LANE} k={k} f={f} flow />
        <Glide p={LANE_MU} k={k} f={f} col={BP.cobalt2} w={1.8} />
        {Array.from({length: n}, (_, i) => {
          const u = (((f - at(31)) * 0.0011 * (0.8 + 0.4 * ((i * 37) % 10) / 10) + i / n) % 1 + 1) % 1;
          return <BoxToken key={i} p={along(i % 2 ? LANE : [...LANE].reverse(), u)} s={0.7} o={0.9} />;
        })}
        <CityPin f={f} at={wf(33, 'asia')} p={at2('MUMBAI')} name="ASIA" col={BP.cobalt2} />
        <CityPin f={f} at={wf(33, 'middle')} p={at2('JEDDAH')} name="MIDDLE EAST" col={BP.cobalt2} />
        <CityPin f={f} at={wf(33, 'europe')} p={at2('ROTTERDAM')} name="EUROPE" col={BP.cobalt2} dx={-12} anchor="end" />
      </DotMap>
      <Chapter f={f} from={at(31) - 4} to={at(32) + 20} no="PART 2" title="THE CAROUSEL OF GHOST CONTAINERS" />
      <YearBar f={f} at={wf(32, '2019') - 4} x={700} y={500} w={360} years={[2019, 2020, 2021, 2022]} k={ky} />
      <Counter f={f} at={wf(33, 'dozens')} out={end - 6} x={70} y={130} to={1000} from={24} dur={wf(33, '1') - wf(33, 'dozens') + 10} pre="~" small="CONTAINERS IN THE LOOP" fmt col={BP.amber} />
      <Chip f={f} at={wf(32, 'ballooned')} out={wf(33, 'dozens') - 4} x={760} y={70} text="BALLOONED" col={BP.amber} />
    </BoardFrame>
  );
};

/* 2 · hàng trăm triệu đô chảy qua mạng thực thể, vòng cả qua một ngân hàng nhỏ ở Mauritius */
const Money: Shot['C'] = ({f, end}) => {
  const z = lerp(1, 1.5, ez((f - wf(34, 'routing') + 10) / 60)), c: P2 = [lerp(470, 600, ez((f - wf(34, 'routing') + 10) / 60)), lerp(280, 340, ez((f - wf(34, 'routing') + 10) / 60))];
  const web: P2[] = [[360, 160], [430, 230], [520, 200], [600, 260], [520, 320], [430, 300]].map(([x, y]) => [x, y] as P2);
  const k = ez((f - wf(34, 'web')) / 30);
  return (
    <BoardFrame f={f}>
      <DotMap f={f} z={z} c={c} k={0.8}>
        <Glide p={LANE} k={1} f={f} o={0.4} />
        <g opacity={k}>
          {web.map((p, i) => web.slice(i + 1).map((q, j) => (i + j) % 2 === 0 && <path key={`${i}-${j}`} d={`M${p[0]} ${p[1]}L${q[0]} ${q[1]}`} stroke={BP.amber} strokeOpacity={0.5} strokeWidth={1.2} strokeDasharray="4 3" strokeDashoffset={-f * 0.6} />))}
          {web.map((p, i) => <rect key={i} x={p[0] - 9} y={p[1] - 6} width={18} height={12} rx={2} fill={BP.panel} stroke={BP.amber} strokeWidth={1.4} />)}
        </g>
        <Glide p={[web[3], [640, 330], at2('MAURITIUS')]} k={ez((f - wf(34, 'routing')) / 30)} col={BP.amber} w={2.4} f={f} flow />
        <CityPin f={f} at={wf(34, 'mauritius') - 6} p={at2('MAURITIUS')} name="MAURITIUS" sub="SMALL BANK" />
      </DotMap>
      <Chip f={f} at={wf(34, 'hundreds')} out={end - 6} x={240} y={70} text="$100s OF MILLIONS" col={BP.amber} />
      <Chip f={f} at={wf(34, 'web')} out={end - 6} x={240} y={118} text="A WEB OF TRADING ENTITIES" col={BP.cobalt2} />
    </BoardFrame>
  );
};

/* 3 · lỗ hổng cấu trúc: cùng một mạng bán ra rồi mua lại, hộp không bao giờ vào nhà máy để nấu chảy hay kiểm định */
const Flaw: Shot['C'] = ({f, end}) => {
  const C: P2 = [430, 290], R = 150, k = ez((f - at(35) + 6) / 30);
  const fac: P2 = [790, 290];
  return (
    <BoardFrame f={f}>
      <g opacity={k}>
        <circle cx={C[0]} cy={C[1]} r={R} fill="none" stroke={BP.cobalt} strokeWidth={3} strokeDasharray="10 6" strokeDashoffset={-f * 1.2} />
        {Array.from({length: 10}, (_, i) => { const a = (i / 10) * Math.PI * 2 + (f - at(35)) * 0.012; return <BoxToken key={i} p={[C[0] + Math.cos(a) * R, C[1] + Math.sin(a) * R]} s={1.6} rot={(a * 180) / Math.PI + 90} />; })}
        <text x={C[0]} y={C[1] - 8} textAnchor="middle" fontFamily={COND} fontSize={26} letterSpacing={1.4} fill={BP.ink}>SELL → BUY BACK</text>
        <text x={C[0]} y={C[1] + 20} textAnchor="middle" fontFamily={TYPE} fontSize={12} fill={BP.dim}>SAME NETWORK · SAME BOXES</text>
      </g>
      <g opacity={ez((f - wf(36, 'factory')) / 14)}>
        <path d={`M${fac[0] - 60} ${fac[1] + 50}V${fac[1] - 10}L${fac[0] - 30} ${fac[1] + 10}V${fac[1] - 10}L${fac[0]} ${fac[1] + 10}V${fac[1] - 40}H${fac[0] + 24}V${fac[1] - 70}H${fac[0] + 44}V${fac[1] + 50}Z`} fill={BP.panel} stroke={BP.dim} strokeWidth={2} />
        <text x={fac[0] - 8} y={fac[1] + 80} textAnchor="middle" fontFamily={COND} fontSize={18} letterSpacing={1.4} fill={BP.dim}>FACTORY</text>
        <path d={`M${C[0] + R + 20} ${C[1]}H${fac[0] - 80}`} stroke={BP.red} strokeWidth={3} strokeDasharray="8 6" />
      </g>
      <Mark f={f} at={wf(36, 'never') + 4} out={end - 4} x={(C[0] + R + fac[0] - 60) / 2} y={C[1]} ok={false} s={0.9} />
      <Chip f={f} at={wf(35, 'glaring')} out={end - 6} x={480} y={70} text="A GLARING STRUCTURAL FLAW" col={BP.red} />
      <Chip f={f} at={wf(36, 'melted')} out={end - 6} x={760} y={430} text="NEVER MELTED · NEVER INSPECTED" col={BP.amber} />
      <TypeLine f={f} at={wf(35, 'auditors')} x={92} y={500} s="AUDITORS PIECED IT TOGETHER YEARS LATER" size={14} col={BP.dim} />
    </BoardFrame>
  );
};

/* 4 · giấy tờ giả mô tả niken sáng bóng, sau ổ khoá là sắt viên, thép carbon, phế liệu (vách container cắt lớp) */
const Behind: Shot['C'] = ({f, end}) => {
  const B: Box = {p: [0, 0, 0], yaw: 0, L: 6.06, lod: 2, col: '#7A2F3B', seed: 9, seal: true};
  const P = boxPts(B);
  const cut = ez((f - wf(38, 'behind') + 6) / 22);
  const c = cutCam(f, end, [
    {at: at(37) - 8, e: [[30, 9, 22], [22, 7, 15]], a: [[0, 1.2, 0], [0, 1.2, 0]], F: [560, 600]},
    {at: wf(38, 'behind') - 10, e: [[4.2, 2.6, 6.6], [3.2, 2.3, 6.0]], a: [[-0.8, 0.8, 0], [-0.9, 0.7, 0]], F: [580, 620]},
  ]);
  return (
    <PortStage f={f} c={c} build={(S) => {
      container(S, {...B, cut});
      if (cut > 0.02) scrapHeap(S, [-0.5, 0.13, 0], P.F, 4.6, 2.0, 0.9, 7, 80);
    }}>
      <Chip f={f} at={wf(37, 'circulated')} out={wf(38, 'forged') - 4} x={680} y={70} text="PORT TO PORT, QUIETLY" col={BP.cobalt2} />
      <g opacity={1 - ramp(f, wf(38, 'behind') - 8, 10)}><BillOfLading f={f} at={wf(38, 'forged') - 4} x={190} y={300} s={0.78} stampAt={wf(38, 'certificates')} hot={ez((f - wf(38, 'gleaming')) / 8)} rot={-4} /></g>
      <Chip f={f} at={wf(38, 'forged')} out={wf(38, 'behind') - 6} x={700} y={100} text="FORGED CERTIFICATES" col={BP.red} />
      <Chip f={f} at={wf(38, 'duplicate')} out={wf(38, 'behind') - 6} x={700} y={150} text="DUPLICATE DOCUMENTS" col={BP.red} />
      <Leader c={c} p={[-1.6, 0.35, 1.0]} f={f} at={wf(38, 'iron')} out={end - 4} to={[700, 110]} text="IRON BRIQUETTES" col={BP.amber} />
      <Leader c={c} p={[0.4, 0.5, 0.9]} f={f} at={wf(38, 'carbon')} out={end - 4} to={[700, 180]} text="CARBON STEEL" col={BP.amber} />
      <Leader c={c} p={[1.6, 0.3, 0.8]} f={f} at={wf(38, 'scrap')} out={end - 4} to={[660, 250]} text="SCRAP" sub="A FRACTION OF STATED VALUE" col={BP.red} />
      <Reticle c={c} p={P.seal} f={f} at={wf(38, 'padlocks')} out={end - 4} r={20} />
    </PortStage>
  );
};

/* 5 · tiền mới chảy vào, mua lại cũ thanh toán đúng hạn: không ai cầm kìm cộng lực, ba năm không một tiếng chuông */
const Quiet: Shot['C'] = ({f, end}) => {
  const k1 = ez((f - wf(39, 'fresh')) / 24), k2 = ez((f - wf(39, 'old')) / 24);
  const A: P2 = [270, 220], B: P2 = [690, 220];
  const yr = clamp((f - wf(40, 'three')) / 70);
  return (
    <BoardFrame f={f}>
      <Panel x={A[0] - 120} y={A[1] - 48} w={240} h={96} title="FRESH FINANCING" k={k1} col={BP.amber}><TypeLine f={f} at={wf(39, 'rolling')} x={16} y={66} s="KEEPS ROLLING IN" size={13} /></Panel>
      <Panel x={B[0] - 120} y={B[1] - 48} w={240} h={96} title="OLD BUYBACKS" k={k2} col={BP.green}><TypeLine f={f} at={wf(39, 'settled')} x={16} y={66} s="SETTLED ON SCHEDULE" size={13} /></Panel>
      <Glide p={[[A[0] + 120, A[1] - 12], [B[0] - 120, B[1] - 12]]} k={k1} col={BP.amber} w={2.6} f={f} flow />
      <Glide p={[[B[0] - 120, B[1] + 14], [A[0] + 120, A[1] + 14]]} k={k2} col={BP.green} w={2.6} f={f} flow />
      <Chip f={f} at={wf(39, 'nobody')} out={at(40) - 4} x={480} y={340} text="NO REASON TO CHECK INSIDE" col={BP.dim} />
      <YearBar f={f} at={wf(40, 'three') - 6} out={end - 4} x={480} y={420} w={420} years={[2019, 2020, 2021, 2022]} k={yr} />
      {f >= wf(40, 'alarm') - 4 && (() => {
        const {k, o} = io(f, wf(40, 'alarm') - 4);
        return (
          <g opacity={o} transform={`translate(480 490) scale(${k})`} textAnchor="middle">
            <path d="M-16 6C-16 -14 -10 -22 0 -22C10 -22 16 -14 16 6L22 12H-22ZM-5 16A5 5 0 0 0 5 16" fill="none" stroke={BP.dim} strokeWidth={3} />
            <path d="M-26 -26L26 22" stroke={BP.red} strokeWidth={4} />
            <text x={0} y={46} fontFamily={COND} fontSize={18} letterSpacing={1.4} fill={BP.ink}>0 ALARMS · 3 YEARS</text>
          </g>
        );
      })()}
    </BoardFrame>
  );
};

/* 6 · cuối 2022: giá niken chao đảo, tiền mua lại trễ hạn, Citibank nghi ngờ → đòi kiểm định thực tế, cắt hạn mức tín dụng */
const Crack: Shot['C'] = ({f, end}) => {
  const late = [0, 1, 2, 3, 4, 5].map((i) => wf(42, 'slipping') + i * 6);
  return (
    <BoardFrame f={f}>
      <Chip f={f} at={wf(41, 'late')} out={at(42) - 4} x={480} y={80} text="LATE 2022" col={BP.amber} />
      <Chip f={f} at={wf(41, 'shattered')} out={at(42) - 4} x={480} y={130} text="OUTSIDE PRESSURE" col={BP.red} />
      <Swing f={f} at={wf(42, 'global')} out={end - 6} x={70} y={130} w={360} h={170} />
      <Panel x={530} y={100} w={360} h={170} title="BUYBACK PAYMENTS" k={ez((f - wf(42, 'buyback')) / 14)} col={BP.amber}>
        {late.map((t, i) => {
          const on = f >= t;
          return <g key={i} transform={`translate(${30 + i * 52} 80)`}><rect x={-18} y={-18} width={36} height={36} rx={4} fill={on ? '#3A1518' : BP.night} stroke={on ? BP.red : BP.line} strokeWidth={2} /><text y={6} textAnchor="middle" fontFamily={TYPE} fontSize={12} fontWeight={700} fill={on ? BP.red : BP.dim}>{on ? 'LATE' : 'DUE'}</text></g>;
        })}
        <TypeLine f={f} at={wf(42, 'behind')} x={14} y={140} s="SLIPPING BEHIND SCHEDULE" size={13} col={BP.red} />
      </Panel>
      <Panel x={300} y={330} w={360} h={130} title="CITIBANK · LENDER" k={ez((f - wf(42, 'citibank')) / 14)} col={BP.cobalt2}>
        <TypeLine f={f} at={wf(42, 'suspicious') - 4} x={16} y={60} s="STATUS: SUSPICIOUS" size={14} col={BP.amber} />
        <TypeLine f={f} at={wf(43, 'demanded')} x={16} y={86} s="DEMAND: PHYSICAL VERIFICATION" size={14} col={BP.ink} />
      </Panel>
      <StampHit f={f} at={wf(43, 'cut')} x={760} y={420} text="CREDIT LINE CUT" />
    </BoardFrame>
  );
};

/* 7 · Rotterdam tháng 12/2022: lần đầu sau ba năm, đội kiểm định phá niêm phong cả dãy; container nối container lộ phế liệu */
const ROW = [0, 1, 2, 3, 4, 5].map((i): Box => ({p: [-0.5, 0, -12 + i * (BOX_W + 0.6)], yaw: 0, L: 6.06, lod: 2, col: ['#2E5A7A', '#8E3B2E', '#2F6B66', '#6B7280', '#B5652A', '#3D4F6B'][i], seed: 20 + i, seal: true}));
const Seals: Shot['C'] = ({f, end}) => {
  const t0 = wf(44, 'break') - 8, snap = t0 + 26;
  const opens = ROW.map((_, i) => ez((f - (wf(45, 'doors') + i * 26)) / 30));
  const B = ROW[0], P = boxPts(B);
  const raise = ez((f - t0 + 30) / 26), cl = easeOutExpo(clamp((f - snap) / 4)), back = ez((f - snap - 10) / 24);
  const K = {tip: add3(P.seal, [0.5 * back, -0.45 * back + 0.5 * (1 - raise), 0]), d: nrm3([1, lerp(0.16, 0.7, back), 0.02]), n: nrm3([-0.7 * back, 1, 0]), open: f < snap ? lerp(0.6, 1, raise) : 1 - cl + 0.4 * back};
  const H = cutterHolds(K);
  mark('snap', f, snap); ROW.forEach((_, i) => mark('doors', f, wf(45, 'doors') + i * 26));
  const walk = clamp((f - wf(45, 'doors')) / 170), wd = 13 * ez(walk);
  const c = cutCam(f, end, [
    {at: at(44) - 10, e: [[8.4, 1.9, -9.4], [7.6, 1.8, -10.3]], a: [[2.6, 1.15, -12], [2.8, 1.1, -12]], F: [600, 640]},
    {at: wf(45, 'doors') - 8, e: [[13.5, 2.6, -15], [12.4, 2.4, -9]], a: [[0, 1.0, -6], [0, 1.0, -1]], F: [600, 640]},
  ]);
  return (
    <PortStage f={f} c={c} build={(S) => {
      ROW.forEach((b, i) => {
        container(S, {...b, seal: i === 0 ? f < snap : opens[i] < 0.01, open: opens[i]});
        if (opens[i] > 0.05) scrapHeap(S, add3(b.p, [-1.1, 0.13, 0]), boxPts(b).F, 3.4, 2.0, 0.9, i * 13, 36);
      });
      boltCutter(S, K);
      inspector(S, f, {p: [P.seal[0] + 1.14 + 0.5 * back, 0, P.seal[2]], deg: -90, lean: 8 - 8 * back, gaze: f < snap + 20 ? P.seal : boxPts(ROW[1]).door, ...H});
      inspector2(S, f, {p: [4.6, 0, -11 + wd], deg: 180, ph: walk > 0 && walk < 1 ? strideAt(wd, 0.32) : undefined, st: 0.32, gaze: add3(boxPts(ROW[clamp(Math.round(wd / 3) + 1, 0, 5)]).door, [0, 0.3, 0])});
    }}>
      <Chip f={f} at={wf(44, 'first')} out={wf(44, 'break')} x={250} y={70} text="FIRST TIME IN 3 YEARS" col={BP.amber} />
      <Chip f={f} at={wf(44, 'break')} out={at(45) + 20} x={250} y={70} text="BREAK THE SEALS" col={BP.red} />
      <Chip f={f} at={wf(45, 'december')} out={end - 6} x={760} y={70} text="DEC 2022 · ROTTERDAM" col={BP.amber} />
      <Chip f={f} at={wf(45, 'fortress')} out={at(46) - 4} x={480} y={470} text="THE $0.5B FORTRESS COLLAPSES" col={BP.red} />
      <Chip f={f} at={wf(46, 'rusted')} out={end - 6} x={300} y={470} text="RUSTED SCRAP" col={BP.red} />
      <Chip f={f} at={wf(46, 'battery')} out={end - 6} x={620} y={470} text="BATTERY METAL" col={BP.dim} />
      <Mark f={f} at={wf(46, 'battery') + 4} out={end - 6} x={740} y={470} ok={false} s={0.6} />
    </PortStage>
  );
};

/* 8 · đầu 2023: khoản lỗ gần $590 triệu; Trafigura kéo Gupta ra Toà Thượng thẩm Anh */
const Loss: Shot['C'] = ({f, end}) => {
  const c = cutCam(f, end, [{at: at(47) - 10, e: [[34, 20, -26], [40, 26, -32]], a: [[0, 1, -4], [0, 1.5, -4]], F: [600, 580]}]);
  return (
    <PortStage f={f} c={c} build={(S) => {
      ROW.forEach((b, i) => { container(S, {...b, seal: false, open: 1}); scrapHeap(S, add3(b.p, [-1.1, 0.13, 0]), boxPts(b).F, 3.4, 2.0, 0.9, i * 13, 24); });
    }}>
      <LossBoard f={f} at={wf(47, 'nearly') - 6} x={480} y={250} to={590e6} dur={40} label="TRAFIGURA · LOSS BOOKED · EARLY 2023" prefix="~$" />
      <BigStat f={f} at={wf(47, 'early')} out={end} x={84} y={460} big="EARLY 2023" small="LOSS BOOKED" col={BP.amber} />
      <Chip f={f} at={wf(47, 'hauled')} out={end} x={720} y={440} text="→ ENGLISH HIGH COURT" col={BP.cobalt2} />
      <Reticle c={c} p={[ROW[2].p[0] + 3.1, BOX_H / 2, ROW[2].p[2]]} f={f} at={at(47)} out={wf(47, 'nearly') - 8} r={24} col={BP.red} />
    </PortStage>
  );
};

export const ACT2: Shot[] = [
  {at: at(31), tr: {k: 'node', a: 'GENEVA', b: 'MUMBAI', la: 'GENEVA · 2019', lb: 'PART 2 · THE CAROUSEL'}, C: Lanes},
  {at: at(34) - 10, fade: 12, C: Money},
  {at: at(35) - 10, fade: 12, C: Flaw},
  {at: at(37) - 8, fade: 10, C: Behind},
  {at: at(39) - 10, fade: 10, C: Quiet},
  {at: at(41) - 10, fade: 10, C: Crack},
  {at: 10752 + 18, hold: {at: 10752, len: 18, text: 'DEC 2022 · ROTTERDAM'}, C: Seals},
  {at: at(47) - 10, fade: 12, C: Loss},
];
