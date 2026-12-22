// Tells Bing and the other IndexNow engines which pages changed. Only at the site's finishing line
// (DEVLOG D-06): the run is started by hand, .github/workflows/indexnow.yml.
//   node scripts/indexnow.mjs            counts the addresses in the live sitemaps, sends nothing
//   node scripts/indexnow.mjs --send     sends them, 10,000 at a time
// The key is public by design: the engines read it from the file of that name at the root of the site.
import fs from 'fs';

const SITE = 'https://www.bridgereport.org';
const FROM = process.env.BASE || SITE; // read the sitemaps of another build
const key = fs.readdirSync('public').find((f) => /^[0-9a-f]{32}\.txt$/.test(f))?.slice(0, 32);
if (!key || fs.readFileSync(`public/${key}.txt`, 'utf8') !== key) throw new Error('no key file in public/');

const get = async (url) => {
  const r = await fetch(url.replace(SITE, FROM));
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
};
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'"));

if ((await get(`${SITE}/${key}.txt`)).trim() !== key) throw new Error('the site does not serve the key file yet');
const urls = new Set();
for (const map of locs(await get(`${SITE}/sitemap-index.xml`))) for (const u of locs(await get(map))) urls.add(u);
const list = [...urls].filter((u) => u.startsWith(`${SITE}/`) || u === SITE);
console.log(list.length, 'addresses', list.length === urls.size ? '' : `(${urls.size - list.length} of another host left out)`);

if (process.argv.includes('--send')) {
  for (let i = 0; i < list.length; i += 10000) {
    const part = list.slice(i, i + 10000);
    const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: 'www.bridgereport.org', key, keyLocation: `${SITE}/${key}.txt`, urlList: part }) });
    console.log(r.status, r.statusText, part.length, 'sent');
    if (!r.ok) throw new Error(await r.text());
  }
}
