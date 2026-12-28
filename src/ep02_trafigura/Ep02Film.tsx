/** Toàn bộ phần hình tập 2 theo số khung (không âm thanh): dùng chung cho bản render và các script đo.
 *  Nối 5 phần: Hook → Phần 1 → Phần 2 → Phần 3 → Phần 4; mỗi chỗ nối là một chuyển cảnh Forensic OS. */
import React from 'react';
import {ACT0} from './Act0Hook';
import {ACT1} from './Act1PaperGold';
import {ACT2} from './Act2Carousel';
import {ACT3} from './Act3Courtroom';
import {ACT4} from './Act4Verdict';
import {EP02_TOTAL} from './Ep02Data';
import {Timeline, type Shot} from './Ep02Forensic';

export const SHOTS: Shot[] = [...ACT0, ...ACT1, ...ACT2, ...ACT3, ...ACT4];
export const Ep02Picture: React.FC<{f: number}> = ({f}) => <Timeline f={f} end={EP02_TOTAL} shots={SHOTS} />;
