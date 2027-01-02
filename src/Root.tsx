import React from 'react';
import {Composition, Still} from 'remotion';
import {Ep01DontLookUp} from './ep01_dontlookup/Ep01DontLookUp';
import {Ep01Short} from './ep01_dontlookup/Ep01Short';
import {ThumbA, ThumbB} from './ep01_dontlookup/Ep01Thumb';
import {SHORT_TOTAL} from './ep01_dontlookup/Ep01ShortData';
import {EP01_TOTAL} from './ep01_dontlookup/Ep01Assets';

/** ảnh bìa tập 4 nằm chung gói tải chậm với phim, không làm nặng gói chính */
const ep04Thumb = (k: 'ThumbA' | 'ThumbB') => (): Promise<{default: React.FC}> => import('./ep04_lostpilots/Ep04Thumb').then((m) => ({default: m[k]}));

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Ep01DontLookUp" component={Ep01DontLookUp} durationInFrames={EP01_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="Ep01DontLookUpShort" component={Ep01Short} durationInFrames={SHORT_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Ep01ThumbA" component={ThumbA} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="Ep01ThumbB" component={ThumbB} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="Ep02Trafigura" lazyComponent={() => import('./ep02_trafigura/Ep02Trafigura')} durationInFrames={18281} fps={30} width={1920} height={1080} />
    <Composition id="Ep04LostPilots" lazyComponent={() => import('./ep04_lostpilots/Ep04LostPilots')} durationInFrames={14961} fps={30} width={1920} height={1080} />
    <Still id="Ep04ThumbA" lazyComponent={ep04Thumb('ThumbA')} width={1920} height={1080} />
    <Still id="Ep04ThumbB" lazyComponent={ep04Thumb('ThumbB')} width={1920} height={1080} />
    <Composition id="Ep05Nats" lazyComponent={() => import('./ep05_nats/Ep05Nats')} durationInFrames={15720} fps={30} width={1920} height={1080} />
    <Still id="Ep05ThumbA" lazyComponent={() => import('./ep05_nats/Ep05ThumbA')} width={1920} height={1080} />
    <Still id="Ep05ThumbB" lazyComponent={() => import('./ep05_nats/Ep05ThumbB')} width={1920} height={1080} />
  </>
);
