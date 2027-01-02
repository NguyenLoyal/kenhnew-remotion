/** Toàn bộ phần hình tập 5 theo số khung (không âm thanh): dùng chung cho bản render và các script đo. */
import React from 'react';
import {ACT0} from './Act0Hook';
import {ACT1} from './Act1ThreeLetters';
import {ACT2} from './Act2Countdown';
import {ACT3} from './Act3Aftermath';
import {EP05_TOTAL} from './timings';
import {Timeline, type Shot} from '../ep04_lostpilots/Ep04Timeline';

export const SHOTS: Shot[] = [...ACT0, ...ACT1, ...ACT2, ...ACT3];
export const Ep05Picture: React.FC<{f: number}> = ({f}) => <Timeline f={f} end={EP05_TOTAL} shots={SHOTS} />;
