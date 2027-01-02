/** Đo tốc độ dò tia trong Node: node scripts/prof_ray.mjs [--ep02 | --ep04] khung1 khung2 …  (mặc định tập 1)
 *  In cho từng khung: tổng ms, số khối, số nhóm, số mặt phẳng, số tia. --prof ghi thêm hồ sơ CPU (dùng với node --cpu-prof). */
import {build} from 'esbuild';
import {readFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root = resolve(import.meta.dirname, '..');
const EP4 = process.argv.includes('--ep04'), EP2 = EP4 || process.argv.includes('--ep02');
const fr = process.argv.slice(2).filter((a) => !a.startsWith('--')).map(Number);
const entry = `
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import * as CR from './src/core/CoreRay';
import {${EP4 ? 'Ep04Picture as Picture' : EP2 ? 'Ep02Picture as Picture' : 'Ep01Picture as Picture'}} from './src/${EP4 ? 'ep04_lostpilots/Ep04Film' : EP2 ? 'ep02_trafigura/Ep02Film' : 'ep01_dontlookup/Ep01Film'}';
const Root: any = ({f}: any) => <CR.RenderPathContext.Provider value="${EP2 ? 'bmp' : 'svg'}"><Picture f={f} /></CR.RenderPathContext.Provider>;
export const run = (f) => {
  globalThis.__rs = [];
  const t = performance.now();
  const s = renderToStaticMarkup(React.createElement(Root, {f}));
  return {ms: performance.now() - t, len: s.length, rs: globalThis.__rs, svg: s};
};`;
const out = join(mkdtempSync(join(tmpdir(), 'prof-')), 'b.mjs');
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
let sum = 0, max = 0;
for (const f of fr) {
  const r = run(f);
  sum += r.ms; max = Math.max(max, r.ms);
  const bad = (r.svg.replace(/data:image[^"]*/g, "").match(/NaN|Infinity|undefined|<filter/g) ?? []).length; if (bad) console.log(`LỖI f${f}: ${bad} chỗ NaN/Infinity/undefined/<filter>`);
  console.log(`f${f} ${(r.ms / 1000).toFixed(2)}s svg ${(r.len / 1e6).toFixed(1)}MB | ` + r.rs.map((x) => `${x.ms}ms khối ${x.np} nhóm ${x.ng} mặt ${x.nq} đèn ${x.L}/${x.sh} tia ${(x.rays / 1e6).toFixed(2)}M ${x.smp ? `mẫu ${(x.smp / 1e3).toFixed(0)}k` : `stop ${(x.stops / 1e3).toFixed(0)}k`}`).join(' ; '));
}
console.log(`trung bình ${(sum / fr.length / 1000).toFixed(2)}s, chậm nhất ${(max / 1000).toFixed(2)}s`);
