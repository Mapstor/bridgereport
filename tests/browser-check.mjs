// Cross-browser smoke check of the live site: Chromium, Firefox, WebKit (Safari engine),
// desktop and iPhone-size. Run: node tests/browser-check.mjs [baseUrl]
import { chromium, firefox, webkit, devices } from 'playwright';
import fs from 'fs';

const BASE = process.argv[2] || 'https://www.bridgereport.org';
const OUT = 'browser-shots';
fs.mkdirSync(OUT, { recursive: true });

const PAGES = [
  { path: '/', expect: ['623,218'], check: 'homeMap' },
  { path: '/longest-bridges', expect: ['24.1 mi', '10+ miles'] },
  { path: '/longest-span-bridges', expect: ['4,224'] },
  { path: '/bridges-near-me', expect: ['Bridges Near Me'], check: 'nearby' },
  { path: '/bridge/fl/FL-900101', expect: ['35,868'] },
  { path: '/state/la', expect: ['Louisiana'] },
];

const RUNS = [
  { name: 'chromium-desktop', type: chromium, ctx: { viewport: { width: 1280, height: 900 } } },
  { name: 'firefox-desktop', type: firefox, ctx: { viewport: { width: 1280, height: 900 } } },
  { name: 'webkit-desktop', type: webkit, ctx: { viewport: { width: 1280, height: 900 } } },
  { name: 'webkit-iphone', type: webkit, ctx: { ...devices['iPhone 13'] } },
  { name: 'chromium-android', type: chromium, ctx: { ...devices['Pixel 7'] } },
];

const results = [];
let failures = 0;

for (const run of RUNS) {
  const browser = await run.type.launch();
  for (const pg of PAGES) {
    const ctx = await browser.newContext(run.ctx);
    const page = await ctx.newPage();
    const errors = [];
    const carto = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 160)); });
    page.on('request', (r) => { if (r.url().includes('cartocdn')) carto.push(r.url()); });
    const row = { run: run.name, path: pg.path, ok: true, notes: [] };
    try {
      const resp = await page.goto(BASE + pg.path, { waitUntil: 'domcontentloaded', timeout: 60000 });
      row.status = resp?.status();
      await page.waitForTimeout(4000);
      const text = await page.evaluate(() => document.body.innerText);
      for (const e of pg.expect) if (!text.includes(e)) { row.ok = false; row.notes.push('missing text: ' + e); }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 2) { row.ok = false; row.notes.push('sideways overflow ' + overflow + 'px'); }
      const clarity = await page.evaluate(() => typeof window.clarity);
      if (clarity !== 'function') row.notes.push('clarity not loaded');
      if (carto.length) { row.ok = false; row.notes.push('CARTO tiles requested'); }
      if (pg.check === 'homeMap') {
        const states = await page.evaluate(() => document.querySelectorAll('.leaflet-overlay-pane path').length);
        if (states < 45) { row.ok = false; row.notes.push('state shapes drawn: ' + states); }
      }
      if (pg.check === 'nearby') {
        const near = await page.evaluate(async () => {
          const r = await fetch('/api/bridges/nearby?lat=24.70&lon=-81.17&limit=3');
          const j = await r.json();
          return r.status + ' ' + (j[0] && j[0][0]);
        });
        if (!near.includes('FL-900101')) { row.ok = false; row.notes.push('nearby API: ' + near); }
      }
      const real = errors.filter((e) => !/clarity|googletagmanager|gtag|favicon/i.test(e));
      if (real.length) { row.ok = false; row.notes.push(...real.slice(0, 3)); }
      await page.screenshot({ path: `${OUT}/${run.name}${pg.path.replace(/\//g, '_') || '_home'}.jpg`, quality: 60, type: 'jpeg' });
    } catch (e) {
      row.ok = false; row.notes.push('error: ' + e.message.slice(0, 200));
    }
    if (!row.ok) failures++;
    results.push(row);
    console.log(`${row.ok ? 'PASS' : 'FAIL'} ${run.name} ${pg.path} ${row.status ?? ''} ${row.notes.join(' | ')}`);
    await ctx.close();
  }
  await browser.close();
}
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1));
console.log(`\n${results.length - failures}/${results.length} passed`);
process.exit(failures ? 1 : 0);
