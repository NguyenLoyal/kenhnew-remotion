/** Gom mốc xuất hiện của mọi mũi tên, nhãn, dấu ?, bộ đếm, ổ khoá trong hình thật rồi ghi guide_cues.json.
 *  Chạy lại mỗi khi đổi mốc đồ hoạ: node scripts/gen_ep01_cues.mjs [đến khung]. Ep01Sfx.tsx đọc tệp này để đặt tiếng đúng frame. */
import {build} from 'esbuild';
import {readFileSync, mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root = resolve(import.meta.dirname, '..');
const step = 3, from = 0, to = Number(process.argv[2] ?? 19886);
const entry = `
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {guideLog} from './src/ep01_dontlookup/Ep01Guide';
import {Ep01Picture} from './src/ep01_dontlookup/Ep01Film';
export const run = (f, on) => {
  guideLog.on = on;
  renderToStaticMarkup(React.createElement(Ep01Picture, {f}));
};`;
const out = join(mkdtempSync(join(tmpdir(), 'cues-')), 'b.mjs');
await build({
  stdin: {contents: entry, resolveDir: root, loader: 'tsx'}, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error',
  banner: {js: `import {createRequire} from 'node:module'; const require = createRequire(${JSON.stringify(pathToFileURL(join(root, 'package.json')).href)});`},
  plugins: [{name: 'noray', setup(b) {
    b.onLoad({filter: /CoreRay\.tsx$/}, (a) => ({loader: 'tsx', contents: readFileSync(a.path, 'utf8').replace(/export const Ray: React\.FC<[\s\S]*?> = \(\{e, build/, (m) => `export const Ray: any = ({e, build}: any) => { build(new Scn(e)); return null; };\nconst RayReal: any = ({e, build`)}));
  }}],
});
const {run} = await import(pathToFileURL(out).href);
const seen = new Set(), ev = [];
for (let f = from; f <= to; f += step) run(f, (kind, at) => {
  const k = `${kind}:${Math.round(at)}`;
  if (!seen.has(k)) { seen.add(k); ev.push([kind, Math.round(at)]); }
});
ev.sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
writeFileSync(join(root, 'src/ep01_dontlookup/guide_cues.json'), '[\n' + ev.map((e) => '  ' + JSON.stringify(e)).join(',\n') + '\n]\n');
const n = {}; for (const [k] of ev) n[k] = (n[k] ?? 0) + 1;
console.log(ev.length, 'mốc', JSON.stringify(n));
