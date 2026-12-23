/* Prueba de guiones del modo Historia (InkBot) con la IA gratis de verdad, sin editar video: se corre a mano desde Actions › «Probar guiones de Reels».
   Usa un tatuaje INVENTADO (guion.json). Uso: node tests/sim/guion.mjs <carpeta de InkBot> [modelos separados por coma] */
import http from 'http'; import fs from 'fs'; import path from 'path'; import {createRequire} from 'module';
const require = createRequire(import.meta.url), {chromium} = require('playwright-core'), {CHROME} = require('../../server/inkbot-render.js'), g = await import('../../worker/groq.mjs');
const root = path.resolve(process.argv[2]), data = JSON.parse(fs.readFileSync(new URL('./guion.json', import.meta.url)));
http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': {'.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css'}[path.extname(f)] || ''}); r.end(fs.readFileSync(f)); }).listen(8095);
const b = await chromium.launch({executablePath: CHROME, headless: true});
for (const m of (process.argv[3] || 'openai/gpt-oss-120b,qwen').split(',')) {
  const p = await b.newPage(); let n = 0;
  await p.exposeFunction('__AIJSON', async (prompt, o) => { n++; try { return {data: await g.groqJSON(process.env.GROQ_KEY, 'Eres un guionista mexicano de documentales cortos. Escribes como se habla. Respondes solo JSON válido.', prompt, {temperature: (o && o.temperature) || .7, max: m === 'qwen' ? 2000 : 3500, maxWaitMs: 230e3, effort: 'medium', prefer: m})}; } catch (e) { console.log('  error', e.message); return {err: e.message}; } });
  await p.goto('http://localhost:8095/'); await p.waitForFunction(() => window.REELS && REELS._t && REELS._t.storyBeats);
  const t0 = Date.now(), r = await p.evaluate(async d => { const T = REELS._t; T.S.clips = d.clips.map((c, i) => Object.assign({}, c, {vframes: d.vision.cells.filter(x => x.ci === i).map(x => ({t: x.t}))})); T.S.about = d.about; T.S.desc = d.desc; T.useVision(d.vision); return T.storyPlan(T.getTpl('historia'), 50, '', ''); }, data);
  console.log(`\n===== ${m} · ${n} llamadas · ${Math.round((Date.now() - t0) / 1000)} s · ${r.narration.split(/\s+/).length} palabras · revisión ${r.review} ${r.aiError || ''}\nTÍTULO: ${r.hook}\nIDEA: ${r.idea}`); r.scenes.forEach(s => console.log(`- [${s.texto}] ${s.voz}`)); console.log('CAPTION: ' + r.caption);
}
process.exit();
