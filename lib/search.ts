import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { famousPath, longText } from './famous';
import { allNames } from './names';
import { findPlaces, knownBridges } from './near';
import { labels } from './labels';
import { hasBridgePage } from './pages';
import { RIVER_KEYS } from './rivers';
import { TYPE_SLUGS, typeUrl } from './type-data';
import { stateNameMap } from './data';
import { bridgePath } from './urls';
import folded from '@/data/meta/famous-of.json';

// What a visitor types into the box at the top of the page: a bridge, a city, a state, a river, a
// kind of bridge or a list. Every word has to match the start of a word; the best known come first.

export interface Hit {
  label: string;
  note: string;
  href: string;
}
export interface Hits {
  bridges: Hit[];
  places: Hit[];
  pages: Hit[];
  more: number;
  /** the search was for a place, not for a bridge's name */
  placeFirst: boolean;
  /** the words it searched for, when a typed one was nowhere to be found */
  instead: string | null;
}

const plain = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** words that say nothing about which one is meant */
const IDLE = new Set(['bridge', 'bridges', 'the', 'of', 'in', 'a', 'over', 'us', 'usa', 'america', 'near', 'me', 'map', 'how', 'what', 'which', 'where', 'is', 'are', 'there', 'and']);

const PAGES: [string, string, string, string][] = [
  ['Longest bridges in the US', '/longest-bridges', 'The 100 longest, and the longest in every state', 'long longest length causeway'],
  ['Longest suspension bridges and spans', '/longest-span-bridges', 'The 100 longest spans', 'span spans suspension longest'],
  ['Tallest and highest bridges', '/tallest-bridges', 'By tower and by height of the road', 'tall tallest high highest height gorge canyon'],
  ['Scariest bridges in America', '/scariest-bridges', 'By height, length and lanes', 'scary scariest dangerous fear frightening gephyrophobia'],
  ['Compare two bridges', '/compare-bridges', 'Any two famous ones, drawn over each other to scale', 'compare comparison versus vs bigger biggest size difference between'],
  ['Trestle bridges', '/types-of-bridges/trestle', 'What a trestle is, and the best-known railroad trestles', 'trestle trestles railroad train timber wooden wood bent'],
  ['Viaducts', '/types-of-bridges/viaduct', 'What a viaduct is, and the longest in the US', 'viaduct viaducts elevated arches'],
  ['Famous bridges', '/famous-bridges', 'The best known, a page each', 'famous landmark iconic best known'],
  ['Busiest bridges', '/most-trafficked-bridges', 'The 500 with the most traffic', 'busy busiest traffic'],
  ['Worst bridges in America', '/worst-condition-bridges', 'Every bridge rated 0 to 3', 'worst poor condition unsafe dangerous deficient closed'],
  ['Oldest bridges in America', '/oldest-bridges', 'The 500 oldest', 'old oldest first'],
  ['Historic bridges', '/historic-bridges', 'On the National Register of Historic Places', 'historic historical register landmark'],
  ['Covered bridges by state', '/covered-bridges', 'Every one still standing, mapped', 'covered wooden kissing'],
  ['Bridges by river', '/rivers', 'Every road bridge over twelve big rivers', 'river rivers'],
  ['Florida Keys bridges', '/florida-keys-bridges', 'All 42 on the Overseas Highway, in order', 'florida keys key west overseas highway'],
  ['Oregon Coast bridges', '/oregon-coast-bridges', 'The big ones on US 101, north to south', 'oregon coast mccullough 101'],
  ['Big Sur bridges', '/big-sur-bridges', 'All 44 on Highway 1, with Bixby and Rocky Creek', 'big sur highway 1 pacific coast bixby'],
  ['Types of bridges', '/types-of-bridges', 'How each kind works, drawn', 'type types kind kinds'],
  ['Number of bridges by state', '/rankings', 'All states compared', 'state states number count many rankings'],
  ['Cities with the most bridges', '/cities-with-the-most-bridges', 'Houston leads', 'city cities most'],
  ['US bridge statistics', '/us-bridge-statistics', 'Condition, age, traffic and owners', 'statistics stats facts numbers age average many number total'],
  ['Bridges near me', '/bridges-near-me', 'By place, ZIP code or position', 'near me nearby closest nearest map'],
  ['National Bridge Inventory lookup', '/national-bridge-inventory', 'Find a record by its structure number', 'nbi inventory national lookup number record structure'],
  ['Bridge condition ratings', '/methodology', 'What the 0 to 9 scale means', 'rating ratings condition scale methodology score'],
];

interface Named {
  name: string;
  /** the name and what else it is called */
  called: string[];
  /** all of that and the state */
  key: string;
  href: string;
  note: string;
  weight: number;
}
let index: Named[] | null = null;

function bridges(): Named[] {
  if (index) return index;
  const names = stateNameMap();
  const out: Named[] = [];
  const seen = new Set<string>();
  // straight from the files: allFamous() would read the city files of thirty states for one search
  const read = <T,>(...p: string[]) => JSON.parse(readFileSync(join(process.cwd(), 'data', ...p), 'utf-8')) as T;
  const says = new Map(read<{ bridges: { slug: string; name: string; call?: string; aka?: string[]; length?: { ft?: number; mi?: number } }[] }>('curated', 'famous.json').bridges.map((b) => [b.slug, b]));
  read<{ slug: string; states: string[]; ft: number | null; ids: string[] }[]>('famous.json').forEach((f, i) => {
    const b = says.get(f.slug)!;
    const where = f.states.map((s) => names[s] ?? s);
    const ft = b.length?.ft ?? (b.length?.mi ? b.length.mi * 5280 : f.ft);
    for (const id of f.ids) seen.add(id);
    const called = [b.name, b.call ?? '', ...(b.aka ?? [])].filter(Boolean).map(plain);
    out.push({ name: b.name, called, key: ` ${called.join(' ')} ${plain(where.join(' '))} `, href: famousPath(f), note: `${where.join(' and ')}${ft ? `; ${longText({ ft })}` : ''}`, weight: 2000 - i });
  });
  const known = new Map(knownBridges().map((k) => [k[0], k]));
  const rows = [...allNames()].map(([id, v]) => ({ id, name: v.name, w: known.get(id)?.[7] ?? 0 })).sort((a, b) => b.w - a.w);
  for (const { id, name, w } of rows) {
    if (seen.has(id) || (folded as Record<string, string>)[id] || !hasBridgePage(id)) continue;
    const st = id.slice(0, 2);
    const once = `${st}|${name}`;
    if (seen.has(once)) continue; // the other span of a pair
    seen.add(once);
    const k = known.get(id);
    const over = k ? labels(id, k[2], k[3]).over : '';
    out.push({ name, called: [plain(name)], key: ` ${plain(`${name} ${names[st] ?? ''}`)} `, href: bridgePath(id), note: `${names[st] ?? st}${over && !name.includes(over) ? `; over ${over}` : ''}`, weight: w });
  }
  return (index = out);
}

/** letters apart, up to `max` */
function apart(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
let vocabulary: Map<string, number> | null = null;
/** the closest word that a name does hold: "verazano" → "verrazzano" */
function nearest(word: string): string {
  if (!vocabulary) {
    vocabulary = new Map();
    for (const b of bridges()) for (const w of b.key.trim().split(' ')) if (w.length > 3) vocabulary.set(w, Math.max(vocabulary.get(w) ?? 0, b.weight + 1));
  }
  if (word.length < 5 || [...vocabulary.keys()].some((v) => v.startsWith(word))) return word;
  const max = word.length > 7 ? 2 : 1;
  let best: [number, number, string] = [max + 1, 0, word];
  for (const [v, w] of vocabulary) {
    const d = apart(word, v, max);
    if (d < best[0] || (d === best[0] && d <= max && w > best[1])) best = [d, w, v];
  }
  return best[2];
}

function match(words: string[]): Named[] {
  if (!words.length) return [];
  const said = words.join(' ');
  const whole = (t: string) => ` ${t} `;
  return bridges()
    .filter((b) => words.every((w) => b.key.includes(` ${w}`)))
    .map((b) => {
      const exact = b.called.some((c) => c === said || c.replace(/ bridge$/, '') === said);
      const named = b.called.some((c) => words.every((w) => whole(c).includes(` ${w} `)));
      const starts = b.called.some((c) => words.every((w) => whole(c).includes(` ${w}`)));
      return { b, w: b.weight + (exact ? 9000 : named ? 6000 : starts ? 3000 : 0) };
    })
    .sort((x, y) => y.w - x.w || x.b.name.localeCompare(y.b.name))
    .map((x) => x.b);
}

export function searchSite(q: string, n = 25): Hits {
  const names = stateNameMap();
  const text = plain(q).slice(0, 80);
  const all = text.split(' ').filter(Boolean);
  let words = all.filter((w) => !IDLE.has(w)).slice(0, 8);
  const none: Hits = { bridges: [], places: [], pages: [], more: 0, placeFirst: false, instead: null };
  if (!all.length || text.length < 2) return none;
  let hits = match(words);
  if (!hits.length && words.join('').length > 5) hits = bridges().filter((b) => b.called.some((c) => c.replace(/ /g, '').includes(words.join('')))); // "goldengate"

  const places: Hit[] = [];
  const state = Object.entries(names).find(([st, name]) => plain(name) === words.join(' ') || (words.length === 1 && words[0] === st.toLowerCase() && words[0].length === q.trim().length));
  if (state) places.push({ label: `Bridges in ${state[1]}`, note: 'State page', href: `/state/${state[0].toLowerCase()}` });
  for (const p of findPlaces(q.replace(/\b(bridges?|in|near|the)\b/gi, ' ').trim(), names, 6))
    places.push({ label: `Bridges in ${p.label}`.replace('in ZIP', 'near ZIP'), note: p.href ? 'City page' : 'Bridges around it', href: p.href ?? `/bridges-near-me?place=${encodeURIComponent(p.label.replace('ZIP code ', ''))}` });

  // the finder, for what stands around the first place meant
  const first = places[0];
  if (first?.href.startsWith('/city/') && /, [A-Z]{2}$/.test(first.label)) {
    const at = first.label.replace(/^Bridges in /, '');
    places.splice(places.indexOf(first) + 1, 0, { label: `Bridges around ${at}`, note: 'The well-known ones and the 50 closest', href: `/bridges-near-me?place=${encodeURIComponent(at)}` });
  }

  const pages: Hit[] = [];
  for (const key of RIVER_KEYS) if (words.length && words.every((w) => `${key} river`.split(' ').some((x) => x.startsWith(w)))) pages.push({ label: `${key[0].toUpperCase()}${key.slice(1)} River bridges`, note: 'Every road bridge in order', href: `/rivers/${key}-river` });
  for (const t of TYPE_SLUGS) if (words.length && words.every((w) => `${plain(t)} ${t === 'drawbridge' ? 'movable bascule lift draw' : ''} type kind`.split(' ').some((x) => x.startsWith(w)))) pages.push({ label: `${t[0].toUpperCase()}${t.slice(1)}${t === 'drawbridge' ? 's' : ' bridges'}`, note: 'How they work, and where they are', href: typeUrl(t) });
  for (const [label, href, note, keys] of PAGES) if (words.length ? words.every((w) => ` ${plain(label)} ${keys} `.includes(` ${w}`)) : /near|map/.test(text) && href === '/bridges-near-me') pages.push({ label, note, href });

  // nothing at all: try the closest spelling once
  let instead: string | null = null;
  if (!hits.length && !places.length && !pages.length && words.length) {
    const near = words.map(nearest);
    if (near.join(' ') !== words.join(' ')) {
      words = near;
      hits = match(near);
      if (hits.length) instead = near.join(' ');
    }
  }
  // "Columbus" is the city, "Brooklyn" the bridge
  const there = places.find((p) => plain(p.label.replace(/^Bridges in /, '').replace(/, [A-Z]{2}$/, '')) === words.join(' '));
  const byName = hits.length > 0 && hits[0].called.some((c) => words.every((w) => ` ${c} `.includes(` ${w} `)));
  return { bridges: hits.slice(0, n).map((b) => ({ label: b.name, note: b.note, href: b.href })), places, pages: pages.slice(0, 8), more: Math.max(0, hits.length - n), placeFirst: places.length > 0 && (!byName || (!!there && hits[0].weight < 1000)), instead };
}
