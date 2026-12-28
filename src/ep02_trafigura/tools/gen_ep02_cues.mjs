/** Gom mốc xuất hiện của mọi mũi tên, nhãn, dấu ?, bộ đếm, dấu mộc, cú cắt niêm phong… trong hình thật tập 2 rồi ghi guide_cues_ep02.json.
 *  Chạy ở thư mục gốc dự án, lại mỗi khi đổi mốc đồ hoạ: node src/ep02_trafigura/tools/gen_ep02_cues.mjs
 *  Ep02Sfx.tsx đọc tệp này để đặt tiếng đúng frame (luật 3.4 AGENTS.md: mốc tiếng lấy từ hình thật, không gõ tay). */
import {build} from 'esbuild';
import {readFileSync, mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root = resolve(import.meta.dirname, '../../..');
const step = 3, to = Number(process.argv[2] ?? 18280);
const entry = `
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {guideLog} from './src/ep01_dontlookup/Ep01Guide';
import {Ep02Picture} from './src/ep02_trafigura/Ep02Film';
export const run = (f, on) => { guideLog.on = on; renderToStaticMarkup(React.createElement(Ep02Picture, {f})); guideLog.on = null; };`;
const out = join(mkdtempSync(join(tmpdir(), 'cues2-')), 'b.mjs');
await build({
  stdin: {contents: entry, resolveDir: root, loader: 'tsx'}, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error',
  banner: {js: `import {createRequire} from 'node:module'; const require = createRequire(${JSON.stringify(pathToFileURL(join(root, 'package.json')).href)});`},
  plugins: [{name: 'noray', setup(b) {
    b.onLoad({filter: /CoreRay\.tsx$/}, (a) => ({loader: 'tsx', contents: readFileSync(a.path, 'utf8').replace(/export const Ray: React\.FC<[\s\S]*?> = \(\{e, build/, () => `export const Ray: any = ({e, build}: any) => { build(new Scn(e)); return null; };\nconst RayReal: any = ({e, build`)}));
  }}],
});
const {run} = await import(pathToFileURL(out).href);
const seen = new Set(), ev = [];
for (let f = 0; f <= to; f += step) run(f, (kind, at) => {
  const k = `${kind}:${Math.round(at)}`;
  if (!seen.has(k)) { seen.add(k); ev.push([kind, Math.round(at)]); }
});
ev.sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
writeFileSync(join(root, 'src/ep02_trafigura/guide_cues_ep02.json'), '[\n' + ev.map((e) => '  ' + JSON.stringify(e)).join(',\n') + '\n]\n');
const n = {}; for (const [k] of ev) n[k] = (n[k] ?? 0) + 1;
console.log(ev.length, 'mốc', JSON.stringify(n));
