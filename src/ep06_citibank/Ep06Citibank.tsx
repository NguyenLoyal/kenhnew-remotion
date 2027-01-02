/** TẬP #6 · BẢN DUYỆT BỘ CẢNH MẪU (Pre-Script Kit): Ep06CitibankDraft, 1920×1080 @ 30 fps, 3600 khung = 6 cảnh × 600 khung nối tiếp.
 *  Chưa có giọng đọc, nhạc nền, SFX: khi có kịch bản, ghép từng cảnh vào Timeline như tập 4 và truyền `cue` theo mốc từ. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {f2} from '../core/CoreEng';
import {C4, DISP, useFonts} from '../ep04_lostpilots/Ep04Assets';
import {Svg} from '../ep04_lostpilots/Ep04Timeline';
import {Ep06Picture, KIT} from './Ep06Film';
import {SCENE_LEN} from './Ep06Kit';

/** thẻ nhận diện cảnh ở góc trên phải, chỉ có trong bản duyệt (không nằm trong các cảnh mẫu) */
const Slate: React.FC<{f: number}> = ({f}) => {
  const i = Math.min(KIT.length - 1, Math.floor(f / SCENE_LEN)), t = `KIT ${i + 1}/${KIT.length} · ${KIT[i].id.toUpperCase()}`, k = Math.min(1, (f % SCENE_LEN) / 8);
  return <Svg><g opacity={f2(0.78 * k)} transform="translate(936 22)"><rect x={-(t.length * 6.1 + 18)} y={0} width={t.length * 6.1 + 18} height={18} fill={C4.night} opacity={0.7} /><text x={-9} y={13} textAnchor="end" fontFamily={DISP} fontSize={12} fontWeight={600} letterSpacing={1.2} fill={C4.dim}>{t}</text></g></Svg>;
};
export const Ep06CitibankDraft: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: C4.night}}>
      <Ep06Picture f={f} />
      <Slate f={f} />
    </AbsoluteFill>
  );
};
export default Ep06CitibankDraft;
