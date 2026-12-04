// Automated checks for Digestive Expedition.
//   npm test            (needs Playwright + Chromium: `npm i -D playwright && npx playwright install chromium`)
// 1. Content checks (plain Node): hotspot fields, AO tags, 6-mark questions, route data.
// 2. Browser checks (headless Chromium with software WebGL): boot, every stop, panels, investigations,
//    journal tabs, localStorage namespace, report export, accessibility basics.
// These are automated checks in a headless browser only – they are NOT tests on real school hardware.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) { pass++; console.log('  ✓', msg); } else { fail++; console.log('  ✗', msg); } };

// ---------------------------------------------------------------- 1. content
console.log('Content');
const { HOTSPOTS } = await import('../src/content/hotspots.js');
const { STOPS, CHECKPOINTS } = await import('../src/content/stops.js');
const { CHALLENGES, EXAM } = await import('../src/content/questions.js');
const { FIELD_TASKS } = await import('../src/content/fieldtasks.js');
const { TRACK, TRACKER_QS } = await import('../src/content/tracker.js');
const { VOCAB } = await import('../src/content/vocab.js');
const { EXPEDITIONS } = await import('../src/content/expeditions.js');

ok(HOTSPOTS.length >= 35 && HOTSPOTS.length <= 45, `35–45 hotspots (${HOTSPOTS.length})`);
ok(new Set(HOTSPOTS.map(x => x.id)).size === HOTSPOTS.length, 'hotspot ids unique');
const missing = HOTSPOTS.filter(x => !(x.title && x.text && x.sf && x.vocab?.length && x.misconception && x.narr && x.q));
ok(missing.length === 0, 'every hotspot has explanation, structure→function, vocabulary, misconception, narration and quick check' + (missing.length ? ` (missing: ${missing.map(x => x.id)})` : ''));
ok(HOTSPOTS.every(x => STOPS.some(s => s.id === x.stop)), 'every hotspot belongs to a stop');
ok(HOTSPOTS.some(x => x.ext), 'some hotspots carry a “Beyond GCSE” tag');
ok(HOTSPOTS.flatMap(x => x.vocab).every(v => VOCAB[v]), 'every hotspot vocabulary term is defined');
ok(CHECKPOINTS.length === 8, '8 checkpoints');
ok(STOPS[0].id === 'mouth' && STOPS[STOPS.length - 1].id === 'anus', 'route runs mouth → anus');
ok(!STOPS.some(s => /liver|pancreas|gallbladder/i.test(s.id)), 'food never passes through accessory organs (no stop inside them)');
ok(STOPS.every(s => TRACK[s.id]), 'nutrient tracker defined for every stop');
const allQ = [...Object.values(CHALLENGES).flat(), ...EXAM.flatMap(s => s.questions), ...FIELD_TASKS.map(t => t.q), ...TRACKER_QS];
ok(allQ.every(q => /^AO[123]$/.test(q.ao)), 'every challenge, exam, field-task and tracker question has an AO tag');
ok(new Set(allQ.map(q => q.id)).size === allQ.length, 'question ids unique');

ok(EXAM.flatMap(s => s.questions).filter(q => q.type === 'extended').length >= 2 && EXAM.flatMap(s => s.questions).filter(q => q.type === 'extended').every(q => q.marks === 6 && q.levels?.length), 'two 6-mark extended responses, self-assessed with levels of response');
ok(['AO1', 'AO2', 'AO3'].every(a => allQ.some(q => q.ao === a)), 'AO1, AO2 and AO3 all assessed');
ok(Object.values(EXPEDITIONS).length === 3, 'Express, Core and Full expeditions');
// QA 1.1 science/assessment regressions
ok(/maltose/.test(VOCAB.amylase) && /maltose/.test(VOCAB.maltose || '') && /salivary glands and the pancreas/.test(VOCAB.amylase), 'amylase → maltose; amylase made in salivary glands and pancreas');
ok(/metabolism/.test(VOCAB.excretion) && !/metabolism/.test(VOCAB.egestion.replace('Most of faeces', '')) && /egestion/.test(VOCAB.excretion), 'egestion and excretion defined distinctly');
{ const qs = new Map(HOTSPOTS.map(x => [JSON.stringify(x.q?.prompt), x.id])); const dup = allQ.filter(q => qs.has(JSON.stringify(q.prompt)));
  ok(dup.length === 0, 'no hotspot quick check repeats a challenge/exam question' + (dup.length ? ` (${dup.map(q => q.id)})` : '')); }
{ const d1 = EXAM.flatMap(s => s.questions).find(q => q.id === 'e_d1'); const am = d1?.pairs.find(p => /amylase/i.test(p.left));
  ok(am && /salivary/i.test(am.answer) && /pancreas/i.test(am.answer) && !/intestine/i.test(am.answer), 'exam: amylase production sites are salivary glands and pancreas'); }
{ const c2 = EXAM.flatMap(s => s.questions).find(q => q.id === 'e_c2'); ok(c2 && c2.items.some(i => /35/.test(i)), 'pH practical method uses a ~35 °C water bath (AQA method)'); }
ok(EXPEDITIONS.express.stops.every(id => STOPS.some(s => s.id === id)) && EXPEDITIONS.express.hotspots.every(id => HOTSPOTS.some(x => x.id === id)), 'Express ids exist');

// ---------------------------------------------------------------- 2. browser
let chromium;
try { chromium = createRequire(import.meta.url)('playwright').chromium; } catch (e) { console.log('\nPlaywright not installed – browser checks skipped.'); }
if (chromium) {
  console.log('Browser (headless Chromium, software WebGL)');
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.map': 'application/json' };
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, path.normalize(p)); if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
  });
  await new Promise(res => srv.listen(0, res));
  const base = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];
  const page = await b.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const failed404 = []; page.on('response', r => { if (r.status() >= 400) failed404.push(r.url()); });
  try {
    await page.goto(base + '?quality=low');
    await page.waitForFunction(() => window.__expedition, null, { timeout: 180000 });
    ok(true, 'app boots and builds the 3D world');
    ok(failed404.length === 0, 'all assets load with relative paths' + (failed404.length ? ` (${failed404})` : ''));
    ok(await page.isVisible('.modal'), 'mission briefing shown on first visit');
    await page.click('.mode-card');
    const keys = await page.evaluate(() => Object.keys(localStorage));
    await page.waitForTimeout(400);
    const keys2 = await page.evaluate(() => Object.keys(localStorage));
    ok(keys2.length > 0 && keys2.every(k => k.startsWith('digestiveExpedition.')), `localStorage uses only the digestiveExpedition.* namespace (${keys2.join(', ') || keys.join(', ')})`);
    // every stop renders
    const stopIds = await page.evaluate(() => window.__expedition.constructor && ['mouth', 'pharynx', 'oesophagus', 'stomach', 'pylorus', 'duodenum', 'jejunum', 'ileum', 'villus', 'colon_a', 'colon_b', 'rectum', 'anus']);
    let allStops = true;
    for (const id of stopIds) {
      await page.evaluate((id) => window.__expedition.travelToId(id, true), id);
      await page.waitForTimeout(1600);
      const r = await page.evaluate(() => { const a = window.__expedition; return { id: a.currentStopDef().id, n: a.hotspots.items.filter(i => i.el && !i.el.hidden && i.el.style.display !== 'none').length, info: document.getElementById('loc-name').textContent }; });
      if (r.id !== id) { allStops = false; console.log('    stop mismatch', id, r); }
    }
    ok(allStops, 'guided travel reaches all 13 stops');
    ok(await page.evaluate(() => document.querySelector('#tracker .tr-rows') !== null), 'nutrient tracker HUD rendered');
    ok(await page.evaluate(() => /illustrative/i.test(document.getElementById('tracker').textContent)), 'tracker is labelled illustrative');
    // hotspot card
    await page.evaluate(() => { const a = window.__expedition; a.openCard(a.hotspots.items[0].def); });
    ok(await page.isVisible('#card h2'), 'hotspot information card opens');
    ok(await page.evaluate(() => /Structure → function/.test(document.getElementById('card').textContent)), 'card shows structure → function');
    ok(await page.evaluate(() => !!document.querySelector('#card .tag.gcse, #card .tag.ext')), 'card states GCSE content or Beyond GCSE enrichment');
    await page.evaluate(() => window.__expedition.closeCard());
    // journal tabs
    await page.click('#btn-journal');
    const tabs = await page.$$eval('[role=tab]', els => els.map(e => e.textContent));
    ok(tabs.length === 9, `journal has 9 tabs (${tabs.join(' | ')})`);
    for (const k of ['observations', 'diagrams', 'vocab', 'tracker', 'tasks', 'predictions', 'investigations', 'exam', 'summary']) await page.click(`[data-k="${k}"]`);
    ok(await page.evaluate(() => /Marks by assessment objective/.test(document.querySelector('.modal').textContent)), 'summary shows marks by AO');
    await page.keyboard.press('Escape');
    // answer a question and check autosave + AO record
    await page.evaluate(() => window.__expedition.openChallenge('c1'));
    const first = await page.$('.modal .q-opt, .modal .opt, .modal button.option');
    if (first) await first.click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('digestiveExpedition.progress.v1') || '{}'));
    ok(saved.visited && Object.keys(saved.visited).length >= 13, 'progress autosaves to localStorage');
    // investigations
    for (const x of ['A', 'B', 'C', 'D']) {
      await page.click('#btn-invest'); await page.waitForTimeout(200);
      const btns = await page.$$('.modal .card .btn.primary'); await btns['ABCD'.indexOf(x)].click(); await page.waitForTimeout(500);
      const t = await page.evaluate(() => document.querySelector('.modal').textContent);
      ok(/VIRTUAL RESULTS/.test(t), `Investigation ${x} opens and is labelled virtual`);
      await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    }
    // required practical: run one full pH trial
    await page.click('#btn-invest'); await page.waitForTimeout(200);
    await (await page.$$('.modal .card .btn.primary'))[1].click();
    await page.click('text=1. Add iodine'); await page.click('text=2. Warm tubes'); await page.click('text=3. Add starch');
    for (let i = 0; i < 8; i++) await page.click('text=4. Take a sample now');
    await page.click('text=5. Iodine stayed');
    const inv = await page.evaluate(() => JSON.parse(localStorage.getItem('digestiveExpedition.progress.v1') || '{}').investigations?.B?.results);
    await page.waitForTimeout(400);
    const invB = await page.evaluate(() => window.__expedition.store.inv('B').results);
    ok(invB && Object.keys(invB).length === 1, 'pH practical records a timed result');
    ok(await page.evaluate(() => /Simulated data/.test(document.querySelector('.modal .ft-graph')?.textContent || '') && /Simulated results/.test(document.querySelector('.modal .res-table caption')?.textContent || '')), 'practical graph and table are marked as simulated data');
    await page.keyboard.press('Escape');
    // enzyme animation + anatomy
    await page.evaluate(() => window.__expedition.travelToId('jejunum', true)); await page.waitForTimeout(1500);
    await page.click('text=Enzyme animation'); await page.waitForTimeout(400);
    ok(await page.evaluate(() => /lock-and-key/i.test(document.querySelector('.modal').textContent)), 'enzyme animation opens with model caveat');
    await page.keyboard.press('Escape');
    await page.click('#btn-anat'); await page.waitForTimeout(1500);
    ok(await page.evaluate(() => /Accessory organs/.test(document.querySelector('.modal').textContent)), 'anatomy view distinguishes accessory organs');
    await page.keyboard.press('Escape');
    // report export
    const rep = await page.evaluate(async () => (await import('/src/ui/report.js').catch(() => null)) ? 'module' : 'bundle');
    await page.evaluate(() => window.__expedition.openJournal('summary'));
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }).catch(() => null), page.click('text=Download report (HTML)')]);
    ok(!!dl, 'journal report downloads as HTML');
    if (dl) { const p = await dl.path(); const html = fs.readFileSync(p, 'utf8'); ok(/Marks by assessment objective/.test(html) && /Self-assessed/.test(html), 'report includes AO breakdown with self-assessed marks'); }
    await page.keyboard.press('Escape');
    // accessibility basics
    const unnamed = await page.$$eval('button', bs => bs.filter(b => b.offsetParent && !(b.textContent.trim() || b.getAttribute('aria-label') || b.getAttribute('title'))).length);
    ok(unnamed === 0, `all visible buttons have accessible names (${unnamed} unnamed)`);
    const svgs = await page.$$eval('svg[role=img]', s => s.filter(x => !x.getAttribute('aria-label')).length);
    ok(svgs === 0, 'all informative SVGs have text alternatives');
    await page.evaluate(() => window.__expedition.settings.set('dyslexia', true));
    ok(await page.evaluate(() => document.documentElement.classList.contains('dyslexia')), 'dyslexia mode applies');
    await page.evaluate(() => window.__expedition.settings.set('reducedMotion', true));
    ok(await page.evaluate(() => document.documentElement.classList.contains('reduce-motion')), 'reduced motion applies');
    ok(await page.evaluate(() => !document.pointerLockElement), 'mouse is never locked without the user choosing it');
    await page.keyboard.press('KeyH'); ok(await page.isVisible('.modal'), 'H opens help from the keyboard'); await page.keyboard.press('Escape');
    ok(errors.length === 0, 'no console errors' + (errors.length ? `: ${errors.slice(0, 5).join(' | ')}` : ''));
  } catch (e) { ok(false, 'browser run: ' + e.message.split('\n')[0]); }
  await b.close(); srv.close();
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
