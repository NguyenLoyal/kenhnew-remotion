/** TẬP #6 · PHẦN HÌNH CỦA BẢN DUYỆT Ep06CitibankDraft (không âm thanh): 6 cảnh mẫu nối tiếp, mỗi cảnh 600 khung.
 *  Dùng chung cho composition và script đo tốc độ (tools/prof_ep06.mjs). Mỗi cảnh nhận khung cục bộ 0..599 nên tháo ra ghép lại được. */
import React from 'react';
import {SCENE_LEN, type SceneP} from './Ep06Kit';
import {Scene1_FlexcubeCheckboxes} from './scenes/Scene1_FlexcubeCheckboxes';
import {Scene2_SixEyesApproval} from './scenes/Scene2_SixEyesApproval';
import {Scene3_WireCascadeMap} from './scenes/Scene3_WireCascadeMap';
import {Scene4_PanicDesk} from './scenes/Scene4_PanicDesk';
import {Scene5_CourtroomExhibits2D} from './scenes/Scene5_CourtroomExhibits2D';
import {Scene6_ScaleComparison2D} from './scenes/Scene6_ScaleComparison2D';

export const KIT: {id: string; C: React.FC<SceneP>}[] = [
  {id: 'Scene1_FlexcubeCheckboxes', C: Scene1_FlexcubeCheckboxes},
  {id: 'Scene2_SixEyesApproval', C: Scene2_SixEyesApproval},
  {id: 'Scene3_WireCascadeMap', C: Scene3_WireCascadeMap},
  {id: 'Scene4_PanicDesk', C: Scene4_PanicDesk},
  {id: 'Scene5_CourtroomExhibits2D', C: Scene5_CourtroomExhibits2D},
  {id: 'Scene6_ScaleComparison2D', C: Scene6_ScaleComparison2D},
];
export const EP06_TOTAL = KIT.length * SCENE_LEN;
export const Ep06Picture: React.FC<{f: number}> = ({f}) => {
  const i = Math.max(0, Math.min(KIT.length - 1, Math.floor(f / SCENE_LEN))), S = KIT[i].C;
  return <S f={f - i * SCENE_LEN} end={SCENE_LEN} />;
};
