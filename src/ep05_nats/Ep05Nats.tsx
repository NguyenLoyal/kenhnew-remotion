/** TẬP #5 · THE FLIGHT PLAN THAT CRASHED AIR TRAFFIC CONTROL (NATS UK, 28/08/2023).
 *  1920×1080 @ 30 fps, tạm 15720 khung (8'44"). Bản nháp trước audio: phần hình hoàn chỉnh, lớp SFX dùng chung, chỗ nối giọng + nhạc đã sẵn.
 *  Khi có giọng thật: đổi HAS_AUDIO trong timings.ts (xem hướng dẫn đầu tệp đó). Bản 16:9 không có phụ đề cứng. */
import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {C5, useFonts5} from './Ep05Assets';
import {Ep05Picture} from './Ep05Film';
import {Ep05Sfx} from './Ep05Sfx';
import {BGM_PATH, HAS_AUDIO, HAS_SFX, VOICE_PATH} from './timings';

/** âm lượng nhạc nền khi có bgm thật */
export const BGM_V = 0.3;
/** chỉ gọi staticFile tới giọng đọc khi cờ bật, để bản nháp không đòi tệp chưa tồn tại */
const Voice: React.FC = () => (HAS_AUDIO ? <><Html5Audio src={staticFile(VOICE_PATH)} /><Html5Audio src={staticFile(BGM_PATH)} volume={BGM_V} /></> : null);

export const Ep05Nats: React.FC = () => {
  useFonts5();
  return (
    <AbsoluteFill style={{backgroundColor: C5.night}}>
      <Ep05Picture f={useCurrentFrame()} />
      <Voice />
      {HAS_SFX && <Ep05Sfx />}
    </AbsoluteFill>
  );
};
export default Ep05Nats;
