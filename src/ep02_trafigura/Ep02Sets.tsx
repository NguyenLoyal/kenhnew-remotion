/** TẬP #2 · BA SÂN KHẤU DÙNG CHUNG: cảng Rotterdam đêm (liền mạch tới chân trời biển), phòng xử London, bàn giao dịch Geneva,
 *  và khung bảng 2D Forensic Blueprint. Mỗi cảnh con chỉ khai báo máy quay + vật riêng của nó. */
import React from 'react';
import {Film} from '../core/CoreKit';
import {type HCam, type L3D, type V3} from '../core/CoreEng';
import {type Scn} from '../core/CoreRay';
import {Glow} from '../core/CoreKit';
import {BP, Stage} from './Ep02Assets';
import {mark} from '../ep01_dontlookup/Ep01Guide';
import {BoardBg} from './Ep02Board';
import {MASTS, mast, mastHead, portLights, portWorld, quayWorld, rtg, stsCrane, yard, QUAY_Z} from './Ep02Port';
import {COURT, courtLights, courtroom, officeLights, tradingDesk} from './Ep02Rooms';

/** bãi container quanh vùng trống ở gốc toạ độ (nơi đặt container chính) */
export const portBackdrop = (S: Scn, c: HCam, o: {crane?: number; dense?: boolean} = {}) => {
  // bốn khối bãi xếp 40 ft, chừa lối đi chính dọc trục x và quảng trường kiểm hàng quanh gốc
  yard(S, c, {x0: -64, z0: -34, nx: 4, nz: 7, tiers: 3, seed: 11});
  yard(S, c, {x0: 14, z0: -34, nx: 4, nz: 7, tiers: 3, seed: 23});
  yard(S, c, {x0: -64, z0: 9, nx: 4, nz: 6, tiers: 2, seed: 37});
  yard(S, c, {x0: 14, z0: 9, nx: 4, nz: 6, tiers: 3, seed: 41});
  // dãy 20 ft hai bên quảng trường kiểm hàng
  yard(S, c, {x0: -12, z0: -12, nx: 3, nz: 1, tiers: 2, L: 6.06, seed: 53});
  yard(S, c, {x0: -12, z0: 7.5, nx: 3, nz: 1, tiers: 1, L: 6.06, seed: 59});
  if (o.dense) yard(S, c, {x0: -140, z0: -90, nx: 12, nz: 10, tiers: 3, seed: 71, skip: (i, j) => i > 3 && i < 9 && j > 2});
  for (const p of MASTS) mast(S, p);
  rtg(S, [-38 + (o.crane ?? 0), 0, 20], 90);
  stsCrane(S, [-30, 0, QUAY_Z - 4]);
  stsCrane(S, [26, 0, QUAY_Z - 4]);
};
/** sân khấu cảng: trời đêm + kè + biển + bãi; build vẽ vật riêng của cảnh */
export const PortStage: React.FC<{f: number; c: HCam; yaw?: number; L?: L3D[]; key?: V3; build: (S: Scn) => void; crane?: number; dense?: boolean; children?: React.ReactNode; over?: Record<string, React.ReactNode>; noBack?: boolean}> = ({f, c, yaw = 0, L, build, crane, dense, children, over, noBack}) => {
  const w = portWorld(c, f, yaw);
  // mốc gió nền: mỗi 30 khung cảnh cảng còn hiện một mốc, Ep02Sfx gom lại thành dải gió liên tục
  mark('port', f, Math.floor(f / 30) * 30);
  return (
    <Stage f={f} c={c} w={w} L={L ?? portLights()} amb={[0.13, 0.15, 0.22]} over={over} build={(S) => {
      quayWorld(S, w);
      if (!noBack) portBackdrop(S, c, {crane, dense});
      build(S);
    }}>
      {MASTS.map((p, i) => <Glow key={i} c={c} p={mastHead(p)} r={4.5} col="#FFC56B" k={0.75} />)}
      {children}
    </Stage>
  );
};
/** sân khấu phòng xử London */
export const CourtStage: React.FC<{f: number; c: HCam; key2?: V3; aim?: V3; build: (S: Scn) => void; children?: React.ReactNode; over?: Record<string, React.ReactNode>}> = ({f, c, key2, aim, build, children, over}) => (
  <Stage f={f} c={c} kind="studio" fd={36} fog="#1A1410" amb={[0.16, 0.15, 0.16]} L={courtLights(key2, aim)} over={over} build={(S) => { courtroom(S); build(S); }}>
    {[[-3, 5.75, 5], [3, 5.75, 5], [0, 5.75, 11]].map((p, i) => <Glow key={i} c={c} p={p as V3} r={1.1} col="#FFC56B" k={0.55} />)}
    {children}
  </Stage>
);
export {COURT};
/** sân khấu bàn giao dịch Geneva */
export const DeskStage: React.FC<{f: number; c: HCam; build: (S: Scn) => void; children?: React.ReactNode; over?: Record<string, React.ReactNode>}> = ({f, c, build, children, over}) => (
  <Stage f={f} c={c} kind="studio" fd={26} fog="#0D1424" amb={[0.16, 0.18, 0.24]} L={officeLights()} over={over} build={(S) => { tradingDesk(S); build(S); }}>
    {children}
  </Stage>
);
/** khung bảng 2D thuần */
export const BoardFrame: React.FC<{f: number; children?: React.ReactNode; grid?: boolean}> = ({f, children, grid}) => (
  <Film f={f} bg={BP.night}>
    <BoardBg f={f} grid={grid} />
    {children}
  </Film>
);
