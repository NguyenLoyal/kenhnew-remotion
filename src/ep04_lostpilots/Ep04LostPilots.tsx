/** TẬP #4 · THE AIRLINE THAT LOST ITS OWN PILOTS — ghép giọng, nhạc nền, SFX và phần hình theo audio_manifest.json.
 *  1920×1080 @ 30 fps, 14961 khung. Bản 16:9 không có phụ đề cứng. */
import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {C4, useFonts} from './Ep04Assets';
import {Ep04Picture} from './Ep04Film';
import {Ep04Sfx} from './Ep04Sfx';

/** giọng đọc bản master WAV, đã chuẩn âm lượng -16.20 LUFS */
const VOICE_SRC = staticFile('ep04_lostpilots/voice_ep04_en.wav');
/** nhạc nền 104 BPM, -20.50 LUFS, 6 khoảng lặng cứng */
const BGM_SRC = staticFile('ep04_lostpilots/bgm_ep04.mp3');
/** âm lượng nhạc nền (scripts/check_ep04_mix.py đọc số này) */
export const BGM_V = 0.3;

export const Ep04LostPilots: React.FC = () => {
  useFonts();
  return (
    <AbsoluteFill style={{backgroundColor: C4.night}}>
      <Ep04Picture f={useCurrentFrame()} />
      <Html5Audio src={VOICE_SRC} />
      <Html5Audio src={BGM_SRC} volume={BGM_V} />
      <Ep04Sfx />
    </AbsoluteFill>
  );
};
export default Ep04LostPilots;
