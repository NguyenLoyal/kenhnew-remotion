/** Toàn bộ phần hình tập 1 theo số khung (không âm thanh): dùng chung cho bản render và các script đo */
import React from 'react';
import {Act0Hook} from './Act0Hook';
import {Act1Umbrella} from './Act1Umbrella';
import {Act4Obscurity} from './Act4Obscurity';
import {Act3Exposure} from './Act3Exposure';
import {Act2Rooftop} from './Act2Rooftop';
import {PARTS} from './Ep01Assets';
import {Timeline, type Shot} from './Ep01Forensic';

const [, p1, p2, p3, p4] = PARTS;
const ACTS: Shot[] = [
  {at: 0, C: Act0Hook},
  {at: p1.from, tr: {k: 'node', a: 'THE ROOFTOP', b: 'PART 1 · THE UMBRELLA'}, C: Act1Umbrella},
  {at: p2.from, tr: {k: 'node', a: 'THE UMBRELLA', b: 'PART 2 · THE ROOFTOP'}, C: Act2Rooftop},
  {at: p3.from, tr: {k: 'node', a: 'THE ROOFTOP', b: 'PART 3 · THE EXPOSURE'}, C: Act3Exposure},
  {at: p4.from, tr: {k: 'node', a: 'THE EXPOSURE', b: 'PART 4 · THE CAUSE'}, C: Act4Obscurity},
];
export const Ep01Picture: React.FC<{f: number}> = ({f}) => <Timeline f={f} end={PARTS[4].to} shots={ACTS} />;
