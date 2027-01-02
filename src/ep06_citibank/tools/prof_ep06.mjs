/** Đo tốc độ dò tia tập 6 trong Node (bản sao có chỉnh của scripts/prof_ray.mjs, để không phải sửa scripts/):
 *  node src/ep06_citibank/tools/prof_ep06.mjs <khung toàn cục…>   (khung 0..3599; cảnh k = khung k*600 … k*600+599)
 *  In cho từng khung: thời gian, số khối, số tia; báo NaN / Infinity / undefined / <filter> trong SVG xuất ra.
 *  DUMP=<thư mục> ghi thêm SVG của từng khung ra tệp để soi (ảnh BMP nhúng trong SVG). */
import {build} from 'esbuild';
import {readFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root = resolve(import.meta.dirname, '../../..');
const fr = process.argv.slice(2).filter((a) => !a.startsWith('--')).map(Number);
const entry = `
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import * as CR from './src/core/CoreRay';
import {Ep06Picture as Picture} from './src/ep06_citibank/Ep06Film';
const Root: any = ({f}: any) => <CR.RenderPathContext.Provider value="bmp"><Picture f={f} /></CR.RenderPathContext.Provider>;
export const run = (f) => {
  globalThis.__rs = [];
  const t = performance.now();
  const s = renderToStaticMarkup(React.createElement(Root, {f}));
  return {ms: performance.now() - t, len: s.length, rs: globalThis.__rs, svg: s};
};`;
const out = join(mkdtempSync(join(tmpdir(), 'prof6-')), 'b.mjs');
await build({
  stdin: {contents: entry, resolveDir: root, loader: 'tsx'}, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', define: {'process.env.NODE_ENV': '"production"'},
  banner: {js: `import {createRequire} from 'node:module'; const require = createRequire(${JSON.stringify(pathToFileURL(join(root, 'package.json')).href)});`},
  plugins: [{name: 'st', setup(b) {
    b.onLoad({filter: /CoreRay\.tsx$/}, (a) => ({loader: 'tsx', contents: readFileSync(a.path, 'utf8')
      .replace('export const isStudioRay = (): boolean => {', 'export const isStudioRay = (): boolean => { if (1) return false;')
      .replace('LAST_STATS = {...r.st, ms};', 'LAST_STATS = {...r.st, ms}; (globalThis as any).__rs?.push({ms, ...(globalThis as any).__sc, rays: r.st.rays, stops: r.st.stops, smp: r.st.smp});')
      .replace('    r = rayTrace(S, {uid,', '    (globalThis as any).__sc = {np: S.gi.length, ng: S.g.length, nq: S.q.length, L: e.L.length, sh: S.shN}; r = rayTrace(S, {uid,')}));
  }}],
});
const {run} = await import(pathToFileURL(out).href);
import {writeFileSync} from "node:fs";
let sum = 0, max = 0, bad = 0;
for (const f of fr) {
  const r = run(f);
  if (process.env.DUMP) writeFileSync(`${process.env.DUMP}/f${f}.html`, r.svg);
  sum += r.ms; max = Math.max(max, r.ms);
  const b = (r.svg.replace(/data:image[^"]*/g, '').match(/NaN|Infinity|undefined|<filter|blur\(/g) ?? []).length; bad += b;
  if (b) console.log(`LỖI f${f}: ${b} chỗ NaN/Infinity/undefined/<filter>/blur`);
  console.log(`f${f} ${(r.ms / 1000).toFixed(2)}s svg ${(r.len / 1e6).toFixed(1)}MB | ` + r.rs.map((x) => `${x.ms}ms khối ${x.np} nhóm ${x.ng} mặt ${x.nq} đèn ${x.L}/${x.sh} tia ${(x.rays / 1e6).toFixed(2)}M`).join(' ; '));
}
console.log(`trung bình ${(sum / fr.length / 1000).toFixed(2)}s, chậm nhất ${(max / 1000).toFixed(2)}s, lỗi ${bad}`);
