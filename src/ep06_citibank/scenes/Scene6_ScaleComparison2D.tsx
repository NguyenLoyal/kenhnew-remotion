/** CẢNH MẪU 6 · SO SÁNH TỈ LỆ (2D phẳng, vector 1080p): khoản lãi định trả vs khoản gốc bị gửi nhầm.
 *  Nhịp: ô vuông nhỏ $7.8M hiện ra, bộ đếm chạy → ô nhỏ nhân bản lát kín một ô vuông lớn cùng đơn vị diện tích, bộ đếm chạy tới ~$900M
 *  → khựng, viền ô lớn, tỉ số → hai thanh so sánh. Diện tích tỉ lệ đúng với hai con số truyền vào (mặc định $7.8M và $900M, đều PLACEHOLDER).
 *  Lắp vào kịch bản: truyền `a`, `b` (triệu USD) đã kiểm chứng và `cue` bằng mốc wf(); mọi hình tự tính lại theo hai số đó. */
import React from 'react';
import {clamp, ez, f1, f2, lerp} from '../../core/CoreEng';
import {Film} from '../../core/CoreKit';
import {easeOutExpo, springOut} from '../../rules/motionTokens';
import {vis} from '../../ep04_lostpilots/Ep04Hud';
import {C6, DATA, DISP, KitTag, type SceneP} from '../Ep06Kit';

export const CUE6 = {unit: 10, copy: 100, fill: 150, fillEnd: 400, pause: 420, ratio: 440, bars: 500};
const U = 26;
/** số tiền triệu USD → chữ: dưới 100 giữ một số lẻ */
const money = (m: number, pre = '$') => `${pre}${m < 100 ? m.toFixed(1) : Math.round(m).toLocaleString('en-US')}M`;
const sh = {stroke: C6.night, strokeWidth: 5, strokeOpacity: 0.6, strokeLinejoin: 'round' as const, paintOrder: 'stroke' as const};

type Scene6P = SceneP & {cue?: Partial<typeof CUE6>; a?: number; b?: number};
export const Scene6_ScaleComparison2D: React.FC<Scene6P> = ({f, cue, a = 7.8, b = 900}) => {
  const Q = {...CUE6, ...cue}, ratio = b / a, n = Math.floor(ratio), side = Math.ceil(Math.sqrt(ratio)), big = side * U;
  const X0 = 470, Y0 = 270 - big / 2, ux = 150, uy = 270 - U / 2;
  // số ô đã lát: chạy chậm → nhanh → chậm (cảm giác khối tiền dồn tới), cộng nốt phần lẻ của ô cuối
  const fk = clamp((f - Q.fill) / (Q.fillEnd - Q.fill)), filled = ratio * (fk < 0.5 ? 2 * fk * fk : 1 - Math.pow(-2 * fk + 2, 2) / 2);
  const unitK = springOut(clamp((f - Q.unit) / 18)), copyK = ez((f - Q.copy) / 40), cnt = f < Q.fill ? a * ez((f - Q.unit - 6) / 30) : a * Math.max(1, filled);
  const pz = ez((f - Q.pause) / 16) * (1 - ez((f - Q.bars) / 20)), barK = easeOutExpo(clamp((f - Q.bars) / 30)), mapK = 1 - ez((f - Q.bars) / 18);
  const cells: React.ReactNode[] = [];
  for (let i = 0; i < side * side; i++) {
    const r = Math.floor(i / side), c = i % side, cover = clamp(filled - i); if (cover <= 0 || i >= Math.ceil(ratio)) continue;
    const x = X0 + c * U, y = Y0 + r * U, w = i === n ? U * Math.min(1, (ratio - n) * (cover)) : U * cover;
    cells.push(<rect key={i} x={f1(x + 0.8)} y={f1(y + 0.8)} width={f1(Math.max(0, w - 1.6))} height={U - 1.6} fill={C6.box} opacity={f2(0.62 + 0.38 * clamp((filled - i) / 3))} />);
  }
  return (
    <Film f={f} bg={C6.night} vig={0.18}>
      <svg viewBox="0 0 960 540" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        {/* bảng kẻ ô kiểu bản vẽ kỹ thuật: lưới chính 104 px, phụ 26 px */}
        <path d={Array.from({length: 38}, (_, i) => `M${i * 26} 0V540`).join('') + Array.from({length: 22}, (_, i) => `M0 ${i * 26 + 10}H960`).join('')} stroke="#1A2740" strokeWidth={0.6} />
        <path d={Array.from({length: 10}, (_, i) => `M${i * 104} 0V540`).join('') + Array.from({length: 6}, (_, i) => `M0 ${i * 104 + 10}H960`).join('')} stroke="#22324F" strokeWidth={1} />
        <g opacity={f2(mapK)}>
          {/* ô đơn vị: khoản định trả */}
          <g opacity={f2(unitK)} transform={`translate(${f1(ux + U / 2)} ${f1(uy + U / 2)}) scale(${f2(Math.max(0.01, unitK))}) translate(${-U / 2} ${-U / 2})`}><rect width={U} height={U} fill="#9DB9DA" /><rect width={U} height={U} fill="none" stroke="#DCE9FF" strokeWidth={1.2} /></g>
          <g opacity={f2(vis(f, Q.unit + 10))} textAnchor="middle">
            <text x={ux + U / 2} y={uy - 46} fontFamily={DISP} fontSize={44} fontWeight={700} fill={C6.ink} {...sh}>{money(f < Q.fill ? cnt : a)}</text>
            <text x={ux + U / 2} y={uy - 22} fontFamily={DISP} fontSize={17} fontWeight={600} letterSpacing={2} fill="#9DB9DA">INTENDED</text>
            <text x={ux + U / 2} y={uy + U + 28} fontFamily={DISP} fontSize={13.5} fontWeight={500} letterSpacing={1.4} fill={C6.dim}>INTEREST · PLACEHOLDER</text>
          </g>
          {/* bản sao trượt sang góc ô lớn */}
          {copyK > 0.01 && f < Q.fill + 4 && <rect x={f1(lerp(ux, X0, copyK))} y={f1(lerp(uy, Y0, copyK))} width={U} height={U} fill={copyK > 0.95 ? C6.box : '#9DB9DA'} />}
          {/* khung ô lớn (đích lát) và các ô đã lát */}
          {f >= Q.copy && <rect x={X0} y={f1(Y0)} width={f1(big)} height={f1(big)} fill="none" stroke="#3A4C6C" strokeWidth={1} strokeDasharray="4 4" opacity={f2(copyK)} />}
          {cells}
          {pz > 0.01 && <rect x={f1(X0 - 6 * pz)} y={f1(Y0 - 6 * pz)} width={f1(big + 12 * pz)} height={f1(big + 12 * pz)} fill="none" stroke={C6.box} strokeWidth={2.4} opacity={f2(pz)} />}
          <g opacity={f2(vis(f, Q.fill))} textAnchor="start">
            <text x={X0 + big + 26} y={f1(Y0 + 52)} fontFamily={DISP} fontSize={58} fontWeight={700} fill={C6.ink} {...sh}>{money(cnt, f >= Q.fillEnd ? '~$' : '$')}</text>
            <text x={X0 + big + 26} y={f1(Y0 + 78)} fontFamily={DISP} fontSize={18} fontWeight={600} letterSpacing={2} fill={C6.box}>SENT</text>
            <text x={X0 + big + 26} y={f1(Y0 + 100)} fontFamily={DISP} fontSize={13.5} fontWeight={500} letterSpacing={1.4} fill={C6.dim}>PRINCIPAL · PLACEHOLDER</text>
            <text x={X0 + big + 26} y={f1(Y0 + big - 8)} fontFamily={DATA} fontSize={14} fill={C6.dim}>{`${Math.floor(Math.max(1, filled))} × ${money(a)}`}</text>
          </g>
          {f >= Q.ratio && <g opacity={f2(vis(f, Q.ratio, Q.bars - 6))} textAnchor="middle"><rect x={150 - 110} y={398} width={246} height={64} fill={C6.night} opacity={0.85} /><rect x={150 - 110} y={398} width={3} height={64} fill={C6.box} /><text x={163} y={436} fontFamily={DISP} fontSize={36} fontWeight={700} fill={C6.ink}>{`≈${Math.round(ratio)}×`}</text><text x={163} y={455} fontFamily={DISP} fontSize={12.5} fontWeight={600} letterSpacing={1.4} fill={C6.dim}>DERIVED FROM PLACEHOLDERS</text></g>}
        </g>
        {/* hai thanh so sánh: cùng thang, thanh trên mảnh như sợi chỉ */}
        {barK > 0.01 && <g opacity={f2(barK)}>
          <text x={90} y={206} fontFamily={DISP} fontSize={18} fontWeight={600} letterSpacing={2} fill="#9DB9DA">INTENDED</text><rect x={90} y={216} width={f1(Math.max(2, (780 * a) / b * barK))} height={34} fill="#9DB9DA" /><text x={f1(90 + Math.max(2, (780 * a) / b) + 12)} y={241} fontFamily={DISP} fontSize={26} fontWeight={700} fill={C6.ink}>{money(a)}</text>
          <text x={90} y={306} fontFamily={DISP} fontSize={18} fontWeight={600} letterSpacing={2} fill={C6.box}>SENT</text><rect x={90} y={316} width={f1(780 * barK)} height={34} fill={C6.box} /><text x={f1(90 + 780 * barK - 12)} y={341} textAnchor="end" fontFamily={DISP} fontSize={26} fontWeight={700} fill="#201003">{money(b, '~$')}</text>
          <path d="M90 372V380H870V372" fill="none" stroke={C6.dim} strokeWidth={1} /><text x={480} y={400} textAnchor="middle" fontFamily={DISP} fontSize={13.5} fontWeight={500} letterSpacing={1.4} fill={C6.dim}>SAME SCALE · FIGURES PENDING VERIFICATION</text>
        </g>}
      </svg>
      <KitTag f={f} />
    </Film>
  );
};
export default Scene6_ScaleComparison2D;
