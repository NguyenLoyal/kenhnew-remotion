/** Đo tốc độ dò tia trong Node: node scripts/prof_ray.mjs [--h 0.5] khung1 khung2 …
 *  In cho từng khung: tổng ms, số khối, số nhóm, số mặt phẳng, số tia. --prof ghi thêm hồ sơ CPU (dùng với node --cpu-prof). */
import {build} from 'esbuild';
import {readFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root = resolve(import.meta.dirname, '..');
const fr = process.argv.slice(2).map(Number);
const entry = `
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import * as CR from './src/core/CoreRay';
import {Ep01Picture} from './src/ep01_dontlookup/Ep01Film';
export const run = (f) => {
  globalThis.__rs = [];
  const t = performance.now();
  const s = renderToStaticMarkup(React.createElement(Ep01Picture, {f}));
  return {ms: performance.now() - t, len: s.length, rs: globalThis.__rs, svg: s};
};`;
const out = join(mkdtempSync(join(tmpdir(), 'prof-')), 'b.mjs');
await build({
  stdin: {contents: entry, resolveDir: root, loader: 'tsx'}, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', define: {'process.env.NODE_ENV': '"production"'},
  banner: {js: `import {createRequire} from 'node:module'; const require = createRequire(${JSON.stringify(pathToFileURL(join(root, 'package.json')).href)});`},
  plugins: [{name: 'st', setup(b) {
    b.onLoad({filter: /CoreRay\.tsx$/}, (a) => ({loader: 'tsx', contents: readFileSync(a.path, 'utf8')
      .replace('export const isStudioRay = (): boolean => {', 'export const isStudioRay = (): boolean => { if (1) return false;')
      .replace('LAST_STATS = {...r.st, ms};', 'LAST_STATS = {...r.st, ms}; (globalThis as any).__rs?.push({ms, ...(globalThis as any).__sc, rays: r.st.rays, stops: r.st.stops});')
      .replace('    r = rayTrace(S, {uid,', '    (globalThis as any).__sc = {np: S.gi.length, ng: S.g.length, nq: S.q.length, L: e.L.length, sh: S.shN}; r = rayTrace(S, {uid,')}));
  }}],
});
const {run} = await import(pathToFileURL(out).href);
let sum = 0, max = 0;
for (const f of fr) {
  const r = run(f);
  sum += r.ms; max = Math.max(max, r.ms);
  const bad = (r.svg.match(/NaN|Infinity|undefined|<filter/g) ?? []).length; if (bad) console.log(`LỖI f${f}: ${bad} chỗ NaN/Infinity/undefined/<filter>`);
  console.log(`f${f} ${(r.ms / 1000).toFixed(2)}s svg ${(r.len / 1e6).toFixed(1)}MB | ` + r.rs.map((x) => `${x.ms}ms khối ${x.np} nhóm ${x.ng} mặt ${x.nq} đèn ${x.L}/${x.sh} tia ${(x.rays / 1e6).toFixed(2)}M stop ${(x.stops / 1e3).toFixed(0)}k`).join(' ; '));
}
console.log(`trung bình ${(sum / fr.length / 1000).toFixed(2)}s, chậm nhất ${(max / 1000).toFixed(2)}s`);
