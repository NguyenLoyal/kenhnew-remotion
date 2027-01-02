/** Kiểm tra nhân vật bằng số: node scripts/check_body.mjs [bước khung] [từ] [đến] [--short | --ep02 | --ep04]
 *  - ánh mắt lệch khỏi điểm nhìn (độ), đầu lệch khỏi điểm nhìn (độ); lệch thoáng qua dưới 12 khung lúc đang quay đầu thì bỏ qua (khi bước khung ≤ 12)
 *  - độ tay lún vào thân (mm), bàn tay với hụt điểm chạm (tỷ lệ > 0.995 là hụt)
 *  Dựng cảnh thật của tập (mặc định Ep01, --ep02 = tập 2, --ep04 = tập 4) nhưng thay phần dò tia bằng việc chỉ gọi build(), nên chạy vài giây. */
import {build} from 'esbuild';
import {readFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root = resolve(import.meta.dirname, '..');
const SHORT = process.argv.includes('--short'), EP4 = process.argv.includes('--ep04'), EP2 = EP4 || process.argv.includes('--ep02');
const av = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const step = Number(av[0] ?? 10), from = Number(av[1] ?? 0), to = Number(av[2] ?? (EP4 ? 14960 : EP2 ? 18280 : 19886));
const PIC = EP4 ? ['Ep04Picture as Ep01Picture', './src/ep04_lostpilots/Ep04Film'] : EP2 ? ["Ep02Picture as Ep01Picture", './src/ep02_trafigura/Ep02Film'] : SHORT ? ['ShortPicture as Ep01Picture', './src/ep01_dontlookup/Ep01Short'] : ['Ep01Picture', './src/ep01_dontlookup/Ep01Film'];
const entry = `
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {bodyLog} from './src/core/MannequinBody';
import {${PIC[0]}} from '${PIC[1]}';
export const run = (f, on) => {
  bodyLog.on = on;
  renderToStaticMarkup(React.createElement(Ep01Picture, {f}));
};`;
const out = join(mkdtempSync(join(tmpdir(), 'body-')), 'b.mjs');
await build({
  stdin: {contents: entry, resolveDir: root, loader: 'tsx'}, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error',
  banner: {js: `import {createRequire} from 'node:module'; const require = createRequire(${JSON.stringify(pathToFileURL(join(root, 'package.json')).href)});`},
  plugins: [{name: 'noray', setup(b) {
    b.onLoad({filter: /CoreRay\.tsx$/}, (a) => ({loader: 'tsx', contents: readFileSync(a.path, 'utf8').replace(/export const Ray: React\.FC<[\s\S]*?> = \(\{e, build/, (m) => `export const Ray: any = ({e, build}: any) => { build(new Scn(e)); return null; };\nconst RayReal: any = ({e, build`)}));
  }}],
});
const {run} = await import(pathToFileURL(out).href);
const ang = (a, b) => (Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b))))) * 180) / Math.PI;
const worst = {eye: [0], head: [0], pen: [0], reach: [0]}, bad = [];
let n = 0;
for (let f = from; f <= to; f += step) {
  let k = 0;
  run(f, (r) => {
    n++; const id = `f${f}#${k++}`;
    const msg = [];
    if (r.gaze) {
      const v = r.gaze.map((x, i) => x - r.eye[i]), e = ang(r.eyeDir, v), h = ang(r.head, v);
      if (e > worst.eye[0]) worst.eye = [e, id];
      if (h > worst.head[0]) worst.head = [h, id];
      if (e > 6) msg.push(`mắt lệch ${e.toFixed(0)}°`);
    } else msg.push('không có điểm nhìn');
    for (const a of r.arms) {
      const mm = a.pen * r.s * 1000;
      if (mm > worst.pen[0]) worst.pen = [mm, id];
      if (a.reach > worst.reach[0]) worst.reach = [a.reach, id];
      if (mm > 6) msg.push(`tay ${a.side > 0 ? 'trái' : 'phải'} lún ${mm.toFixed(0)} mm`);
      if (a.reach > 0.995) msg.push(`tay ${a.side > 0 ? 'trái' : 'phải'} với hụt (${a.reach.toFixed(2)})`);
    }
    if (msg.length) bad.push(`${id}: ${msg.join(', ')}`);
  });
}
// mắt đi trước đầu khi quay nhìn (lookChain) nên lệch thoáng qua là đúng; chỉ báo khi cùng một người lệch liền từ 12 khung trở lên
const key = (t) => t.split(':')[0], only = (t) => /^f\d+#\d+: mắt lệch \d+°$/.test(t), eyes = new Set(bad.filter((t) => t.includes('mắt lệch')).map(key));
for (let i = bad.length - 1; i >= 0; i--) {
  if (!only(bad[i])) continue;
  const [, f, k] = key(bad[i]).match(/f(\d+)#(\d+)/); let a = Number(f), b = a;
  while (eyes.has(`f${a - step}#${k}`)) a -= step;
  while (eyes.has(`f${b + step}#${k}`)) b += step;
  if (b - a < 12 && step <= 12) bad.splice(i, 1);
}
console.log(`${n} tư thế, khung ${from}–${to} bước ${step}`);
console.log(`lệch mắt lớn nhất ${worst.eye[0].toFixed(1)}° ${worst.eye[1] ?? ''} | lệch đầu ${worst.head[0].toFixed(1)}° ${worst.head[1] ?? ''}`);
console.log(`tay lún thân lớn nhất ${worst.pen[0].toFixed(1)} mm ${worst.pen[1] ?? ''} | tầm với ${worst.reach[0].toFixed(3)} ${worst.reach[1] ?? ''}`);
console.log(bad.length ? `CẦN SỬA ${bad.length}:\n` + bad.slice(0, EP2 ? 400 : 40).join('\n') : 'ĐẠT');
