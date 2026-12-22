// The pictures of the pages as files, 1600 x 900, without a word in them: public/pictures/*.png.
//   node scripts/pictures/render.mjs [part of a name]
// Google shows them beside a result (primaryImageOfPage, og:image; it asks for no text in them) and
// social networks on a shared link. lib/pictures.ts says which page has which.
import { mkdirSync, readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
import { famousScene, PAGES } from './looks.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'public', 'pictures');
const json = (...p) => JSON.parse(readFileSync(join(ROOT, 'data', ...p), 'utf-8'));
const only = process.argv[2] ?? '';
mkdirSync(OUT, { recursive: true });

const save = (img, name) => img.png({ palette: true, colours: 128, quality: 92, effort: 9, compressionLevel: 9 }).toFile(join(OUT, `${name}.png`));
let done = 0;
const draw = async (name, svg) => { if (name.includes(only)) { await save(sharp(Buffer.from(svg)), name); done++; } };

const own = new Map(json('curated', 'famous.json').bridges.map((b) => [b.slug, b]));
for (const b of json('famous.json')) {
  const c = own.get(b.slug);
  await draw(b.slug, famousScene({ slug: b.slug, span: c.span?.ft ?? b.span, tower: c.tower?.ft ?? null, under: c.under?.ft ?? b.nav }));
}
for (const [name, scene] of Object.entries(PAGES)) await draw(name, scene());

// every bridge a dot, the poor ones in red: the country and each state, from the maps of their pages
const names = Object.fromEntries(json('meta', 'sitemap_states.json').map((s) => [s.state, s.stateName]));
for (const [key, file] of [['us', 'us-bridges-map'], ...Object.entries(names).map(([st, n]) => [st.toLowerCase(), `${n.toLowerCase().replace(/[.,]/g, '').replace(/ /g, '-')}-bridges-map`])]) {
  if (!file.includes(only)) continue;
  const box = key === 'us' ? [1500, 840] : [1240, 820];
  let layers;
  try { layers = await Promise.all([`${key}.webp`, `${key}-poor.webp`].map((f) => sharp(join(ROOT, 'public', 'maps', f)).resize(...box, { fit: 'inside' }).toBuffer({ resolveWithObject: true }))); } catch { console.log('no map', key); continue; }
  const { width, height } = layers[0].info;
  await save(sharp({ create: { width: 1600, height: 900, channels: 3, background: '#f3f6f8' } }).composite(layers.map((l) => ({ input: l.data, left: Math.round((1600 - width) / 2), top: Math.round((900 - height) / 2) }))), file);
  done++;
}
console.log(done, 'pictures');
