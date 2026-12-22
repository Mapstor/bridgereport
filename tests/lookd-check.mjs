// Look D cross-browser check: every page type in Chromium, Firefox and WebKit
// (Safari's engine), desktop and phone. Run against a dev or preview server:
//   node tests/lookd-check.mjs http://localhost:3000
import { chromium, firefox, webkit, devices } from 'playwright';
import fs from 'fs';

const BASE = process.argv[2] || 'http://localhost:3000';
const OUT = 'lookd-shots';
fs.mkdirSync(OUT, { recursive: true });

// the finder: type a place, press Enter (the keyboard's search key), wait for the sentence with the answer
const find = (place, answer) => async (page) => {
  await page.getByLabel('City or ZIP code').fill(place);
  await page.waitForTimeout(900);
  await page.getByLabel('City or ZIP code').press('Enter');
  await page.waitForSelector(`text=${answer}`, { timeout: 60000 });
};
const type = (label, text) => async (page) => { await page.getByLabel(label).first().fill(text); await page.waitForTimeout(700); };
const PAGES = [
  { path: '/', expect: ['America has 624,193 highway bridges', 'Famous bridges', 'Cities with the most bridges'], img: true },
  // the box on the home page is a plain form: a city leads to its page and, one click on, to the finder
  { path: '/#place', expect: ['Well known near Houston, TX'], act: async (page) => {
    await page.getByLabel('Bridge, city, state, river or ZIP code').fill('houston');
    await page.getByRole('button', { name: 'Search' }).click();
    await page.getByRole('link', { name: 'Bridges around Houston, TX' }).click();
    await page.waitForSelector('text=Well known near Houston', { timeout: 60000 });
  } },
  { path: '/longest-bridges', expect: ['Lake Pontchartrain Causeway', '24.1', 'The longest bridge in every state', 'Louisiana Highway 1 Bridge', 'measured five ways', 'What is the longest bridge in North America?'], img: true },
  { path: '/longest-bridges/mi', expect: ['Mackinac Bridge', 'The 100 longest bridges in Michigan'] },
  { path: '/longest-span-bridges', expect: ['Verrazzano-Narrows Bridge', '4,260', 'Gordie Howe International Bridge'] },
  { path: '/most-trafficked-bridges', expect: ['busiest bridges in the United States', '1 of 500 match'], act: type('Road, water, bridge name or state', 'gilman') },
  { path: '/historic-bridges', expect: ['National Register of Historic Places', 'Frankford Avenue Bridge', 'Historic bridges by state', 'The nearest listed historic bridge to Savannah, GA'], act: find('savannah, ga', 'The nearest listed historic bridge to Savannah') },
  { path: '/covered-bridges', expect: ['819 covered bridges still stand', 'The nearest covered bridge to Lancaster, PA'], act: find('lancaster, pa', 'The nearest covered bridge to Lancaster') },
  { path: '/methodology', expect: ['National Bridge Inventory', 'Corrections'] },
  { path: '/rivers', expect: ['road bridges cross 12 of America', 'Mississippi River', 'Willamette River'] },
  { path: '/rivers/mississippi-river', expect: ['Roads cross the Mississippi River on', 'Eads Bridge', 'Minnesota and Wisconsin', 'How many bridges cross the Mississippi River?', 'Which bridges connect Illinois and Missouri?'] },
  { path: '/rivers/hudson-river', expect: ['George Washington Bridge', 'Bear Mountain Bridge'] },
  { path: '/florida-keys-bridges', expect: ['42 bridges carry the Overseas Highway', 'Seven Mile Bridge', 'Which bridge connects the Florida Keys to the mainland?'] },
  { path: '/oregon-coast-bridges', expect: ['on the Oregon coast', 'Yaquina Bay Bridge', 'Who designed the Oregon coast bridges?'] },
  { path: '/big-sur-bridges', expect: ['Highway 1 crosses 44 bridges along Big Sur', 'Rocky Creek Bridge', 'Pfeiffer Canyon Bridge'] },
  { path: '/types-of-bridges', expect: ['plain beams and culverts', 'Cable-stayed bridge', 'What are the seven types of bridges?'] },
  { path: '/types-of-bridges/suspension', expect: ['The US has 77 of them', 'Parts of a suspension bridge', 'Ambassador Bridge'] },
  { path: '/types-of-bridges/truss', expect: ['A truss bridge carries its load on triangles', 'Warren truss', 'Rated poor'.toLowerCase(), 'Put this picture on your site', 'You may use it in class'], img: true },
  { path: '/types-of-bridges/trestle', expect: ['A trestle is a bridge on a row of braced frames', 'Parts of a trestle', 'Tulip Trestle', 'Powder Point Bridge'], img: true },
  { path: '/types-of-bridges/viaduct', expect: ['A viaduct is a long bridge of many short spans', 'Thomas Viaduct', 'What is the difference between a viaduct and a bridge?'], img: true },
  // one state opened: its bridges show up
  { path: '/types-of-bridges/drawbridge', expect: ['A drawbridge moves out of the way of ships', 'Vertical lift bridge', 'Pin Hook Bridge'], act: async (page) => { await page.locator('details#LA summary').click(); await page.waitForTimeout(400); } },
  { path: '/cities-with-the-most-bridges', expect: ['Houston has more bridges than any other US city', 'Pittsburgh'] },
  // the lookup opens the state page with the search filled in
  { path: '/national-bridge-inventory', expect: ['Pennsylvania has', 'Walnut Lane Bridge'], act: async (page) => {
    await page.locator('select').first().selectOption('PA');
    await page.getByLabel('Road, water, bridge name or structure number').fill('walnut lane');
    await page.getByRole('button', { name: 'Look up' }).click();
    await page.waitForURL(/\/state\/pa/, { timeout: 60000 });
    await page.waitForSelector('text=Walnut Lane Bridge', { timeout: 60000 });
  } },
  { path: '/bridges-near-me', expect: ['Well known near you', 'highway bridges stand within ten miles'], near: true },
  { path: '/bridges-near-me?place=Pittsburgh%2C%20PA', expect: ['Well known near Pittsburgh, PA', 'Fort Pitt Bridge'] },
  { path: '/state/tx', expect: ['Texas has 56,951 highway bridges', 'The best-known bridges in Texas', 'Fred Hartman Bridge'] },
  // the code of the card for other sites opens under the questions
  { path: '/state/mi', expect: ['The best-known bridges in Michigan', 'Ambassador Bridge', 'Blue Water Bridge', 'Copy the code'], act: async (page) => { await page.getByText('on your site').click(); await page.waitForTimeout(500); } },
  { path: '/embed/state/mi?map=1', expect: ['Michigan: 11,397 highway bridges', 'Rated poor', 'BridgeReport.org'] },
  { path: '/embed/compare?a=mackinac-bridge&b=golden-gate-bridge', expect: ['The Mackinac Bridge is 2.9 times as long as the Golden Gate Bridge', 'BridgeReport.org'] },
  { path: '/embed/hundred', expect: ['If America had 100 bridges', 'over water', 'BridgeReport.org'] },
  // the search map loads on approach: scroll to it, search, expect the one bridge people mean
  { path: '/state/la', expect: ['Lake Pontchartrain Causeway', 'of 12,684'], act: async (page) => {
    await page.locator('input[type=search]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(4000);
    await page.locator('input[type=search]').fill('pontchartrain');
    await page.waitForTimeout(1500);
  } },
  { path: '/worst-bridges/ia', expect: ['bridges in Iowa are rated poor', '330 bridges in Iowa are closed to all traffic', 'Poor bridges by county'], img: true },
  { path: '/bridge/ga/GA-000000026350140', expect: ['Gorman Road Bridge over CSX Railroad', 'closed to all traffic'] },
  { path: '/bridge/la/LA-022600000020407', expect: ['1,543', 'Inspection ratings'] },
  // route numbers that end in 0 ("Interstate 8" until 2026-12-22)
  { path: '/bridge/ne/NE-S080%2042729L', expect: ['I-80 Bridge over Platte River', 'Interstate 80'] },
  { path: '/bridge/ne/NE-S051%2003644', expect: ['One bridge, two states', 'Nebraska and Iowa each have it in their books'] },
  // tolls, owners and flood scour in words, not codes
  { path: '/bridge/wv/WV-00000000020A640', expect: ['On a toll segment of an Interstate', 'State toll authority', 'Flood scour', 'Interstate 77'] },
  { path: '/bridge/mn/MN-62017', expect: ['Inspection ratings', 'road bridges over the Mississippi River', 'Next downstream'] },
  { path: '/famous-bridges', expect: ['America\'s best-known bridge', 'Brooklyn Bridge', 'Famous bridges by state'] },
  { path: '/famous-bridges/mackinac-bridge', expect: ['26,372', '552 feet tall', 'How long does it take to drive across the Mackinac Bridge?', 'Compared with the Golden Gate Bridge', 'The Mackinac Bridge is 2.9 times as long'] },
  { path: '/famous-bridges/golden-gate-bridge', expect: ['8,981', 'International Orange', 'How many workers died building the Golden Gate Bridge?', 'The Golden Gate Bridge in pictures'], img: true },
  { path: '/famous-bridges/tacoma-narrows-bridge', expect: ['Yes on the newer bridge (2007), no on the older one, as filed'] },
  { path: '/famous-bridges/new-river-gorge-bridge', expect: ['stands 876 feet above the New River'] },
  { path: '/famous-bridges/vincent-thomas-bridge', expect: ['closed until March 2028', 'Port of Los Angeles'] },
  { path: '/famous-bridges/gordie-howe-international-bridge', expect: ['722 feet tall', '2,798 feet'] },
  // a pair picked in the list is drawn and told; a pair in the address opens the page with it
  { path: '/compare-bridges', expect: ['The Mackinac Bridge is 2.9 times as long as the Golden Gate Bridge', 'From end to end', 'Pairs people ask about', '400 feet longer'], act: async (page) => { await page.locator('select').nth(1).selectOption('mackinac-bridge'); await page.waitForTimeout(1800); } },
  { path: '/compare-bridges#new-river-gorge-bridge+royal-gorge-bridge', expect: ['The road runs higher on the Royal Gorge Bridge', '956 ft above the Arkansas River'] },
  { path: '/tallest-bridges', expect: ['tallest bridge at 746 feet', 'The most room for ships'] },
  // picking what scares you reorders the list: by length the Causeway leads
  { path: '/scariest-bridges', expect: ['scariest bridge is the Astoria–Megler', 'How the points work', '1\nLake Pontchartrain Causeway'], act: async (page) => { await page.getByRole('button', { name: 'Time over water' }).click(); await page.waitForTimeout(500); } },
  { path: '/us-bridge-statistics', expect: ['If America had 100 bridges', 'The real number is 624,193', 'are posted: heavy trucks'], act: async (page) => { await page.getByText('with a posted weight limit').first().click(); await page.waitForTimeout(500); } },
  { path: '/city/ny/new-york-city', expect: ['The best-known bridges in New York City', 'drawn to one scale', 'Grand Central Parkway', 'Which bridges connect Manhattan and Brooklyn?', 'How many bridges are in Manhattan?'] },
  // two bridges to Canada that the inventory does not hold still lead the city's list
  { path: '/city/mi/detroit', expect: ['highway bridges in Detroit, Michigan', 'Ambassador Bridge', 'Gordie Howe International Bridge'] },
  { path: '/city/pa/pittsburgh', expect: ['highway bridges in Pittsburgh, Pennsylvania', 'The 446 often quoted', "Pittsburgh's river bridges in order", 'Which are the Three Sisters bridges in Pittsburgh?'] },
  // a column heading sorts: Iowa has the largest share rated poor
  { path: '/rankings', expect: ['Texas has more bridges than any other state', '2\tIowa'], act: async (page) => { await page.getByRole('button', { name: 'Rated poor' }).click(); await page.waitForTimeout(500); } },
  { path: '/oldest-bridges', expect: ['Frankford Avenue Bridge', 'Choate Bridge', 'The oldest bridge in every state'] },
  { path: '/worst-condition-bridges', expect: ['are rated 3 or lower', 'Worst bridges by state'] },
  { path: '/covered-bridges/pa', expect: ['Pennsylvania has 200 covered bridges', 'Which covered bridges are closest to Pittsburgh?'] },
  { path: '/covered-bridges/pa/lancaster-county', expect: ['has 29 covered bridges', 'The drive, stop by stop', 'Google Maps: stops 1 to 8'] },
  { path: '/covered-bridges/ia/madison-county', expect: ['Madison County, Iowa, has 6 covered bridges', 'Roseman Covered Bridge', 'Open the drive in Google Maps'] },
  // the box in the header: a name, a place and a misspelling
  { path: '/search', expect: ['Found for “verazano”', 'Verrazzano-Narrows Bridge', 'The closest spelling is'], act: async (page) => {
    await page.getByLabel('Bridge, city, state, river or ZIP code').fill('verazano');
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForSelector('text=Found for', { timeout: 60000 });
  } },
  { path: '/search?q=golden%20gate', expect: ['Golden Gate Bridge', 'California; 1.7 miles'] },
  { path: '/about', expect: ['Marko Visic'] },
  { path: '/contact', expect: ['info@bridgereport.org'] },
  { path: '/privacy', expect: ['Privacy Policy'] },
  { path: '/terms', expect: ['Terms of Use'] },
  { path: '/no-such-page-here', expect: ['There is no page at this address'], status: 404 },
];

const RUNS = [
  { name: 'chromium-desktop', type: chromium, ctx: { viewport: { width: 1280, height: 900 } } },
  { name: 'firefox-desktop', type: firefox, ctx: { viewport: { width: 1280, height: 900 } } },
  { name: 'webkit-desktop', type: webkit, ctx: { viewport: { width: 1280, height: 900 } } },
  { name: 'webkit-iphone', type: webkit, ctx: { ...devices['iPhone 13'] } },
  { name: 'chromium-android', type: chromium, ctx: { ...devices['Pixel 7'] } },
];

// quick look on a machine with only Chrome: LOCAL_CHROME=/usr/bin/google-chrome ONLY=covered node tests/lookd-check.mjs <base>
const { LOCAL_CHROME, ONLY } = process.env;

const results = [];
let failures = 0;
let seconds = 0;
for (const run of LOCAL_CHROME ? RUNS.filter((r) => r.type === chromium) : RUNS) {
  const browser = await run.type.launch(LOCAL_CHROME ? { executablePath: LOCAL_CHROME, args: ['--no-sandbox'] } : {});
  const check = async (pg) => {
    const ctx = await browser.newContext({ ...run.ctx, geolocation: { latitude: 41.5868, longitude: -93.625 }, permissions: ['geolocation'] });
    // keep test runs out of GA4 and Clarity when checking production
    await ctx.route(/googletagmanager\.com|google-analytics\.com|clarity\.ms/, (r) => r.abort());
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 160)); });
    const row = { run: run.name, path: pg.path, ok: true, notes: [] };
    try {
      const resp = await page.goto(BASE + pg.path, { waitUntil: 'load', timeout: 240000 });
      row.status = resp?.status();
      if (row.status !== (pg.status ?? 200)) { row.ok = false; row.notes.push('status ' + row.status); }
      if (pg.near) {
        await page.getByRole('button', { name: 'Use my location' }).click();
        await page.waitForSelector('text=Well known near you', { timeout: 60000 });
      }
      await page.waitForTimeout(pg.act ? 3000 : 5000);
      if (pg.act) await pg.act(page);
      const text = await page.evaluate(() => document.body.innerText);
      for (const e of pg.expect) if (!text.includes(e)) { row.ok = false; row.notes.push('missing text: ' + e); }
      const m = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        h1: document.querySelectorAll('h1').length,
        brokenImgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').map((i) => i.src).slice(0, 3),
        font: getComputedStyle(document.querySelector('h1')).fontFamily.slice(0, 60),
      }));
      if (m.overflow > 2) { row.ok = false; row.notes.push('sideways overflow ' + m.overflow + 'px'); }
      if (m.h1 !== 1) { row.ok = false; row.notes.push('h1 count ' + m.h1); }
      if (m.brokenImgs.length) { row.ok = false; row.notes.push('broken images ' + m.brokenImgs.join(' ')); }
      if (pg.img) {
        // maps and drawings below the fold load when they come into view: go to each and give it ten seconds
        const ink = await page.evaluate(async () => {
          const list = [...document.images].filter((i) => /\/(maps|pictures|diagrams)\//.test(i.src));
          for (const i of list) {
            i.scrollIntoView({ block: 'center' });
            for (let t = 0; t < 40 && !i.naturalWidth; t++) await new Promise((r) => setTimeout(r, 250));
          }
          window.scrollTo(0, 0);
          return list.map((i) => i.naturalWidth);
        });
        if (!ink.length || ink.some((w) => !w)) { row.ok = false; row.notes.push('maps and drawings ' + JSON.stringify(ink)); }
      }
      const real = errors.filter((e) => !/clarity|googletagmanager|gtag|favicon|tile\.openstreetmap|ERR_NAME|net::|Failed to load resource/i.test(e));
      if (real.length) { row.ok = false; row.notes.push(...real.slice(0, 3)); }
      row.font = m.font;
      const file = `${OUT}/${run.name}${pg.path.replace(/[^a-z0-9]+/gi, '_') || '_home'}.jpg`;
      const tall = run.name === 'webkit-iphone' || run.name === 'webkit-desktop';
      if (tall) {
        // full page up to 8,000 CSS px (WebKit refuses images over 32,767 device px)
        const h = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 8000));
        const w = await page.evaluate(() => document.documentElement.clientWidth);
        await page.screenshot({ path: file, quality: 55, type: 'jpeg', fullPage: true, clip: { x: 0, y: 0, width: w, height: h } });
      } else {
        await page.screenshot({ path: file, quality: 55, type: 'jpeg' });
      }
    } catch (e) {
      row.ok = false; row.notes.push('error: ' + e.message.slice(0, 200));
    }
    await ctx.close();
    return row;
  };
  for (const pg of PAGES.filter((x) => !ONLY || new RegExp(ONLY).test(x.path))) {
    let row = await check(pg);
    // a busy runner sometimes drops one request; only a time-out gets a second try, and it is counted
    if (!row.ok && row.notes.every((n) => /Timeout \d+ms exceeded/.test(n))) {
      const first = row.notes.join(' | ').split('\n')[0];
      seconds++;
      row = await check(pg);
      row.notes.push('second try after: ' + first);
    }
    if (!row.ok) failures++;
    results.push(row);
    console.log(`${row.ok ? 'PASS' : 'FAIL'} ${run.name} ${pg.path} ${row.status ?? ''} ${row.notes.join(' | ')}`);
  }
  await browser.close();
}
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1));
console.log(`\n${results.length - failures}/${results.length} passed${seconds ? `, ${seconds} on a second try` : ''}`);
process.exit(failures ? 1 : 0);
