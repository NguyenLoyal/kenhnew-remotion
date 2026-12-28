/** TẬP #2 · THE $590M GHOST NICKEL SCAM — Trafigura vs. Prateek Gupta: ghép giọng, nhạc nền, SFX và phần hình theo audio_manifest.json.
 *  1920×1080 @ 30 fps, 18281 khung. Bản 16:9 không có phụ đề cứng. */
import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {Ep02Picture} from './Ep02Film';
import {Ep02Sfx} from './Ep02Sfx';
import {BP} from './Ep02Assets';

/** giọng đọc: đổi sang .wav khi chạy local nếu cần */
const VOICE_SRC = staticFile('ep02_trafigura/voice_ep02_en.mp3');
const BGM_SRC = staticFile('ep02_trafigura/bgm_ep02.mp3');
/** âm lượng nhạc nền (tools/check_ep02_mix.py đọc số này) */
export const BGM_V = 0.27;

export const Ep02Trafigura: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: BP.night}}>
    <Ep02Picture f={useCurrentFrame()} />
    <Html5Audio src={VOICE_SRC} />
    <Html5Audio src={BGM_SRC} volume={BGM_V} />
    <Ep02Sfx />
  </AbsoluteFill>
);
export default Ep02Trafigura;
