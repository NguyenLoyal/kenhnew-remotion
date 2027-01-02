/** Toàn bộ phần hình tập 4 theo số khung (không âm thanh): dùng chung cho bản render và các script đo. */
import React from 'react';
import {ACT0} from './Act0Hook';
import {ACT1} from './Act1Airports';
import {ACT2} from './Act2TwoMaps';
import {ACT3} from './Act3Reset';
import {EP04_TOTAL} from './Ep04Data';
import {Timeline, type Shot} from './Ep04Timeline';

export const SHOTS: Shot[] = [...ACT0, ...ACT1, ...ACT2, ...ACT3];
export const Ep04Picture: React.FC<{f: number}> = ({f}) => <Timeline f={f} end={EP04_TOTAL} shots={SHOTS} />;
