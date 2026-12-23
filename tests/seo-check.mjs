// Search plumbing check, plain HTTP: every sitemap address answers 200 with itself as the
// canonical, one H1, valid JSON-LD and no noindex; old address forms redirect to the canonical.
//   node tests/seo-check.mjs http://localhost:3000 [pages per sitemap]
const BASE = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '');
const PER = Number(process.argv[3] || 4);
const SITE = 'https://www.bridgereport.org';
const fails = [];
const warns = [];
const fail = (p, m) => fails.push(`${p}: ${m}`);
const get = (p) => fetch(BASE + p, { redirect: 'manual', signal: AbortSignal.timeout(240000) });
const pick = (list, n) => (list.length <= n ? list : Array.from({ length: n }, (_, i) => list[Math.floor((i * (list.length - 1)) / (n - 1 || 1))]));
const decode = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');

const robots = await (await get('/robots.txt')).text();
if (/Disallow:\s*\/(_next|static)/.test(robots)) fail('/robots.txt', 'blocks page assets');
if (!robots.includes(`Sitemap: ${SITE}/sitemap-index.xml`)) fail('/robots.txt', 'no sitemap line');

// what robots.txt keeps from every crawler: a picture behind it cannot show in search results
const shut = robots.split(/\n\s*\n/).filter((b) => /User-agent:\s*(\*|Googlebot(-Image)?)\s*$/im.test(b)).flatMap((b) => [...b.matchAll(/^Disallow:\s*(\S+)/gim)].map((m) => new RegExp('^' + m[1].replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'))));
const closed = (path) => shut.some((r) => r.test(path));
const pictures = new Map(); // address -> the first page that shows it

const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&').replace(SITE, '') || '/');
const maps = locs(await (await get('/sitemap-index.xml')).text());
let total = 0;
const seen = new Set();
const pages = [];
for (const m of maps) {
  const r = await get(m);
  if (r.status !== 200) { fail(m, `status ${r.status}`); continue; }
  const xml = await r.text();
  const list = locs(xml);
  for (const [, u] of xml.matchAll(/<image:loc>([^<]+)</g)) if (!pictures.has(u)) pictures.set(u, m);
  if (!list.length) fail(m, 'empty');
  for (const l of list) { if (seen.has(l)) fail(l, `listed twice (${m})`); seen.add(l); }
  total += list.length;
  pages.push(...pick(list, /rankings/.test(m) ? 150 : /states/.test(m) ? PER * 3 : PER));
}
console.log(`${maps.length} sitemaps, ${total} addresses, checking ${pages.length}`);

// Search Console does not follow a bare { "@id" } into another script block, wants dates on articles
// and 50 characters or more on data sets, and all of it has to say what the page says
const text = (h) => decode(h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ')).replace(/&nbsp;| /g, ' ').replace(/\s+/g, ' ');
function markup(p, nodes, h) {
  const walk = (n, key) => {
    if (Array.isArray(n)) return n.forEach((x) => walk(x, key));
    if (!n || typeof n !== 'object') return;
    if (['author', 'publisher', 'creator', 'isPartOf'].includes(key) && !n.name) fail(p, `${key} without a name in the JSON-LD`);
    for (const [k, v] of Object.entries(n)) walk(v, k);
  };
  walk(nodes);
  const kind = (t) => nodes.filter((n) => [n['@type']].flat().some((x) => t.test(x)));
  const [page] = kind(/^(WebPage|CollectionPage|AboutPage|ContactPage)$/);
  const pic = page?.primaryImageOfPage?.contentUrl;
  if (!pic) fail(p, 'no primaryImageOfPage');
  else {
    if (closed(pic.replace(SITE, ''))) fail(p, `robots.txt blocks its picture ${pic}`);
    if (!pictures.has(pic)) pictures.set(pic, p);
  }
  for (const a of kind(/Article$/)) if (!a.datePublished || !a.dateModified || !a.headline || a.headline.length > 110) fail(p, 'an Article without dates or with a headline over 110 characters');
  for (const d of kind(/^Dataset$/)) if (!(d.description?.length >= 50) || !d.license || !d.creator?.name) fail(p, `data set "${d.name}" lacks a description of 50 characters, a license or a creator`);
  const said = text(h);
  for (const f of kind(/^FAQPage$/)) for (const q of f.mainEntity) {
    if (!said.includes(q.name.replace(/\s+/g, ' '))) fail(p, `question in the JSON-LD but not on the page: ${q.name}`);
    else if (!said.includes(q.acceptedAnswer.text.replace(/ /g, ' ').replace(/\s+/g, ' ').slice(0, 70))) fail(p, `answer in the JSON-LD differs from the page: ${q.name}`);
  }
}

async function check(p) {
  const r = await get(p);
  if (r.status !== 200) return fail(p, `status ${r.status} ${r.headers.get('location') ?? ''}`);
  const h = await r.text();
  const canon = h.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  const want = p === '/' ? SITE : SITE + p;
  if (decode(canon ?? '') !== want) fail(p, `canonical ${canon}`);
  if (/<meta name="(robots|googlebot)" content="[^"]*noindex/.test(h)) fail(p, 'noindex in a sitemap');
  const h1 = (h.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) fail(p, `${h1} h1`);
  const head = h.slice(0, h.indexOf('</head>'));
  const title = decode(head.match(/<title>([^<]*)/)?.[1] ?? '');
  const desc = decode(head.match(/<meta name="description" content="([^"]*)/)?.[1] ?? '');
  if (!title) fail(p, 'no title in <head>');
  if (title.length > 65) warns.push(`${p}: title ${title.length} chars: ${title}`);
  if (desc.length < 60 || desc.length > 165) warns.push(`${p}: description ${desc.length} chars`);
  const ld = [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  if (!ld.length) fail(p, 'no JSON-LD');
  const nodes = [];
  for (const [, t] of ld) { try { const j = JSON.parse(t); nodes.push(...(j['@graph'] ?? [j])); } catch { fail(p, 'broken JSON-LD'); } }
  markup(p, nodes, h);
  // the card on shared links
  const card = head.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  if (!card) fail(p, 'no og:image'); else if (!pictures.has(decode(card))) pictures.set(decode(card), p);
  const kb = Math.round(h.length / 1024);
  if (kb > 900) warns.push(`${p}: ${kb} KB of HTML`);
}
for (let i = 0; i < pages.length; i += 4) await Promise.all(pages.slice(i, i + 4).map((p) => check(p).catch((e) => fail(p, e.message))));

// every picture named for search and sharing loads as a picture
const drawn = [...pictures];
for (let i = 0; i < drawn.length; i += 8)
  await Promise.all(drawn.slice(i, i + 8).map(async ([u, p]) => {
    const r = await get(u.replace(SITE, '').replace(BASE, '')).catch(() => null);
    if (r?.status !== 200 || !/^image\//.test(r.headers.get('content-type') ?? '')) fail(p, `picture ${u}: status ${r?.status} ${r?.headers.get('content-type') ?? ''}`);
    else await r.arrayBuffer();
  }));
console.log(`${drawn.length} pictures checked`);

// quiet bridges in fair or good shape tell Google, and only Google, not to list them (lib/records.ts lookedUp);
// a poor one on a busy road is open though no sitemap names it
const LISTING = [
  ['/bridge/mo/MO-7290', false],
  ['/bridge/ia/IA-000000000361740', false],
  ['/bridge/pa/PA-000000000008783', true],
];
for (const [p, open] of LISTING) {
  const h = await (await get(p)).text();
  const google = !/<meta name="googlebot" content="[^"]*noindex/.test(h);
  if (google !== open) fail(p, open ? 'closed to Google' : 'open to Google');
  if (/<meta name="robots" content="[^"]*noindex/.test(h)) fail(p, 'closed to every search engine');
}

const REDIRECTS = [
  ['/bridge/ca/34%200046', '/bridge/ca/CA-34%200046'],
  ['/bridge/ca/CA-34_0046', '/bridge/ca/CA-34%200046'],
  ['/bridge/CA/CA-34%200046', '/bridge/ca/CA-34%200046'],
  // a famous bridge has one page for all its records, whichever way the address is written
  ['/bridge/ca/27%200052', '/famous-bridges/golden-gate-bridge'],
  ['/bridge/ca/CA-27%200052', '/famous-bridges/golden-gate-bridge'],
  ['/bridge/mi/MI-000000000002456', '/famous-bridges/mackinac-bridge'],
  ['/bridge/39/OH-1537229', '/bridge/oh/OH-1537229'],
  ['/bridge/fl', '/state/fl'],
  ['/state/TX', '/state/tx'],
  ['/city/tx/houston-city', '/city/tx/houston'],
  ['/sitemap.xml', '/sitemap-index.xml'],
  // states with one or two covered bridges stand in the national list
  ['/covered-bridges/nj', '/covered-bridges'],
];
for (const [from, to] of REDIRECTS) {
  const r = await get(from);
  const [loc, twin] = (r.headers.get('location') ?? '').split(', ').map((l) => l.replace(BASE, '').replace(SITE, ''));
  if (twin !== undefined) warns.push(`${from}: two Location headers`); // next start does this for prebuilt routes
  if (r.status !== 308 || loc !== to) fail(from, `${r.status} ${loc}, expected 308 ${to}`);
}
// a bridge on a state line is filed twice: the second page points to the first, which is the one in the sitemap
for (const [from, to] of [['/bridge/la/LA-053304510900001', '/bridge/ms/MS-110002007500010'], ['/bridge/pa/PA-000000000035628', '/bridge/ny/NY-000000001091670']]) {
  const h = await (await get(from)).text();
  const canon = decode(h.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? '');
  if (canon !== SITE + to) fail(from, `canonical ${canon}, expected ${to}`);
  if (seen.has(from) || !seen.has(to)) fail(from, 'the wrong one of the two is in the sitemap');
}
// links between pages go straight to the address, never through a redirect or to a dead end
const linked = new Map();
for (const p of ['/', '/longest-bridges', '/longest-bridges/oh', '/longest-span-bridges', '/oldest-bridges', '/historic-bridges', '/most-trafficked-bridges', '/worst-condition-bridges', '/worst-bridges/pa', '/covered-bridges', '/covered-bridges/oh', '/covered-bridges/vt/windsor-county', '/bridges-near-me', '/rivers', '/rivers/ohio-river', '/types-of-bridges', '/types-of-bridges/suspension', '/types-of-bridges/cantilever', '/types-of-bridges/swing', '/cities-with-the-most-bridges', '/national-bridge-inventory', '/rankings', '/state/ny', '/state/pr', '/city/pa/pittsburgh', '/bridge/mn/MN-62017', '/famous-bridges', '/compare-bridges', '/famous-bridges/golden-gate-bridge', '/famous-bridges/chesapeake-bay-bridge-tunnel', '/tallest-bridges', '/scariest-bridges', '/us-bridge-statistics', '/city/tn/memphis']) {
  const h = await (await get(p)).text();
  const own = [...new Set([...h.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)].map((m) => decode(m[1])))].filter((u) => !seen.has(u) && !linked.has(u));
  for (const u of pick(own, PER * 2)) linked.set(u, p);
}
const todo = [...linked];
for (let i = 0; i < todo.length; i += 6)
  await Promise.all(todo.slice(i, i + 6).map(async ([u, p]) => { const r = await get(u).catch(() => null); if (r?.status !== 200) fail(u, `linked from ${p}, status ${r?.status} ${r?.headers.get('location') ?? ''}`); }));
console.log(`${todo.length} linked addresses outside the sitemaps checked`);

const lost = await get('/no-such-page-here');
if (lost.status !== 404 || /rel="canonical"/.test(await lost.text())) fail('/no-such-page-here', `status ${lost.status} or carries a canonical`);

for (const w of warns) console.log('WARN', w);
for (const f of fails) console.log('FAIL', f);
console.log(`seo-check: ${fails.length} failures, ${warns.length} warnings`);
process.exit(fails.length ? 1 : 0);
