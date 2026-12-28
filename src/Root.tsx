import React from 'react';
import {Composition} from 'remotion';
import {Ep01DontLookUp} from './ep01_dontlookup/Ep01DontLookUp';
import {Ep01Short} from './ep01_dontlookup/Ep01Short';
import {ThumbA, ThumbB} from './ep01_dontlookup/Ep01Thumb';
import {SHORT_TOTAL} from './ep01_dontlookup/Ep01ShortData';
import {EP01_TOTAL} from './ep01_dontlookup/Ep01Assets';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Ep01DontLookUp" component={Ep01DontLookUp} durationInFrames={EP01_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="Ep01DontLookUpShort" component={Ep01Short} durationInFrames={SHORT_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Ep01ThumbA" component={ThumbA} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="Ep01ThumbB" component={ThumbB} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="Ep02Trafigura" lazyComponent={() => import('./ep02_trafigura/Ep02Trafigura')} durationInFrames={18281} fps={30} width={1920} height={1080} />
  </>
);
