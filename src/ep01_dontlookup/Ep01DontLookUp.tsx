/** TẬP 1 · Don't Look Up — ghép giọng, nhạc nền và toàn bộ phần hình theo mốc trong audio_manifest.json */
import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {Ep01Picture} from './Ep01Film';
import {Ep01Sfx} from './Ep01Sfx';

export const Ep01DontLookUp: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: '#0B1220'}}>
    <Ep01Picture f={useCurrentFrame()} />
    <Html5Audio src={staticFile('ep01_dontlookup/voice_ep01_en.wav')} />
    <Html5Audio src={staticFile('ep01_dontlookup/bgm_ep01.mp3')} volume={0.27} />
    <Ep01Sfx />
  </AbsoluteFill>
);
