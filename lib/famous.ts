import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { cityByFips } from './cities';
import { getCountyName, stateNameMap } from './data';
import { getRecord, type BridgeRecord } from './records';
import { kindOf, type Kind } from '@/components/look/BridgeElevation';

// The best-known bridges as whole bridges, one page each. What their owners publish comes from
// data/curated/famous.json (read on the linked pages), everything else from the 2025 inventory
// (data/famous.json, scripts/build_famous.py).

export interface Source {
  name: string;
  url: string;
}
/** the inventory, where no owner's figure is on file */
export const NBI: Source = { name: 'National Bridge Inventory 2025', url: '/national-bridge-inventory' };

export interface Figure {
  ft: number;
  /** what the figure covers: "with its approaches" */
  note: string | null;
  src: Source;
  /** given in miles, to one decimal */
  miles?: boolean;
}

export interface FamousRecord {
  id: string;
  road: string | null;
  cross: string | null;
  ft: number | null;
  year: number | null;
  adt: number | null;
  adtYear: number | null;
  rating: number | null;
  cond: 'good' | 'fair' | 'poor' | null;
  inspect: string | null;
  status: string | null;
  name: string | null;
  page: boolean;
  lanes: number | null;
}

export interface Famous {
  slug: string;
  name: string;
  /** shorter, for titles and lists: "Zakim Bunker Hill Bridge" */
  call: string;
  /** what it is, where the design code does not say it: "cantilever truss bridge" */
  type: string | null;
  /** in a sentence: "the Golden Gate Bridge" */
  ref: string;
  aka: string[];
  /** what it crosses, in words */
  over: string;
  ids: string[];
  main: string;
  /** the inventory files it in parts that keep their own pages */
  keep: boolean;
  states: string[];
  /** "San Francisco, California" */
  place: string;
  /** "between Philadelphia and Camden, New Jersey", where the place alone does not say it */
  at: string | null;
  /** Census place it stands in */
  city: string | null;
  lat: number;
  lon: number;
  length: Figure;
  /** as the inventory measures it, when the owner's figure is shown */
  filedFt: number | null;
  span: Figure | null;
  /** towers above the water */
  tower: Figure | null;
  /** road above the river or the canyon floor */
  deck: (Figure & { above: string }) | null;
  /** room for ships under it */
  under: Figure | null;
  opened: { when: string; note: string | null; src: Source } | null;
  /** when the work began */
  begun: string | null;
  /** the year it opened, or the year built as filed */
  year: number | null;
  years: number[];
  adt: { n: number; year: number | null; /** the yearly count it is worked out from */ total?: string; src: Source } | null;
  foot: { yes: boolean; /** only part of the way */ part?: boolean; text: string; src: Source } | null;
  facts: { text: string; src: Source }[];
  design: string | null;
  material: string | null;
  kind: Kind;
  /** language editions of Wikipedia with an article on it */
  langs: number;
  q: string | null;
  wiki: string | null;
  records: FamousRecord[];
  /** closed or gone: said at the top of the page and first among the questions */
  now: { q: string; text: string; lead: string; rest: string; src: Source } | null;
  gone: boolean;
  /** why the federal inventory does not hold it; null when it does */
  why: string | null;
  toll: { text: string; src: Source } | null;
  /** wording for a page whose news matters more than its length */
  say: { title?: string; headline?: string; description?: string; lede?: string };
  ask: { q: string; a: string; src: Source | null }[];
  /** how high it runs, where one clearance does not say it */
  aboveText: string | null;
  /** what people ask most about the best-known ones, each with its source */
  said: Partial<Record<Said, { short: string | null; text: string; src: Source }>>;
}
export type Said = 'by' | 'connects' | 'cost' | 'died' | 'owner' | 'named' | 'color';
const SAID: Said[] = ['by', 'connects', 'cost', 'died', 'owner', 'named', 'color'];

type Num = { ft?: number; mi?: number; note?: string; src: string; above?: string };
interface Cur {
  slug: string; name: string; main: string | null; over: string; call?: string; type?: string; aka?: string[]; keep?: boolean;
  out?: { why: string }; now?: { q: string; text: string; lead: string; rest: string; src: string }; gone?: boolean; begun?: string; toll?: { text: string; src: string };
  at?: string; say?: Famous['say']; ask?: [string, string, string][]; aboveText?: string; noadt?: boolean;
  length?: Num; span?: Num; tower?: Num; deck?: Num; under?: Num;
  opened?: { when: string; note?: string; src: string };
  adt?: { n: number; year?: number; total?: string; src: string };
  foot?: { yes: boolean; part?: boolean; text: string; src: string };
  facts?: [string, string][];
  by?: Answer; connects?: Answer; cost?: Answer; died?: Answer; owner?: Answer; named?: Answer; color?: Answer;
}
interface Answer { short?: string; text: string; src: string }
interface Listed { name: string; slug?: string; ft?: number; src?: string; where?: string; year?: number; design?: string; span?: number; length?: number; above?: string; note?: string; about?: boolean }
interface CurFile { sources: Record<string, Source>; bridges: Cur[]; tall: Listed[]; high: Listed[] }
type Rec = [string, string | null, string | null, number | null, number | null, number | null, number | null, number | null, FamousRecord['cond'], string | null, string | null, string | null, 0 | 1, number | null];
interface Raw {
  slug: string; ids: string[]; states: string[]; county: string; city: string | null; lat: number; lon: number; ft: number | null; span: number | null;
  design: string | null; material: string | null; years: number[]; adt: number | null; nav: number | null; langs: number; q: string | null; wiki: string | null; records: Rec[];
}

const file = <T,>(...p: string[]) => JSON.parse(readFileSync(join(process.cwd(), 'data', ...p), 'utf-8')) as T;
let cur: CurFile | null = null;
const curated = () => (cur ??= file<CurFile>('curated', 'famous.json'));

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "1937-05-27" → "May 27, 1937", "1936-11" → "November 1936" */
export function dateText(when: string): string {
  const [y, m, d] = when.split('-');
  return d ? `${MONTHS[Number(m) - 1]} ${Number(d)}, ${y}` : m ? `${MONTHS[Number(m) - 1]} ${y}` : y;
}

let all: Famous[] | null = null;

/** every famous bridge, best known first */
export function allFamous(): Famous[] {
  if (all) return all;
  const { sources, bridges } = curated();
  const names = stateNameMap();
  const by = new Map(bridges.map((b) => [b.slug, b]));
  const fig = (n: Num | undefined): Figure | null =>
    n ? { ft: n.ft ?? Math.round(n.mi! * 5280), note: n.note ?? null, src: sources[n.src], ...(n.mi ? { miles: true } : {}) } : null;
  all = file<Raw[]>('famous.json').map((r) => {
    const c = by.get(r.slug)!;
    const filed = (ft: number | null): Figure | null => (ft ? { ft, note: null, src: NBI } : null);
    const st = r.states[0];
    const city = r.city ? cityByFips(st, r.city)?.name ?? null : null;
    const county = getCountyName(st, r.county);
    const own = fig(c.length);
    const deck = c.deck ? { ...fig(c.deck)!, above: c.deck.above ?? 'the river' } : null;
    const length = own ?? filed(r.ft)!;
    const year = c.opened ? Number(c.opened.when.slice(0, 4)) : r.years[0] ?? null;
    // a count older than the bridge, or than 2005, says nothing about it today
    const counted = r.records.find((x) => x[5] === r.adt)?.[6] ?? null;
    const fresh = counted != null && counted >= 2005 && counted >= (year ?? 0);
    return {
      slug: r.slug,
      name: c.name,
      call: c.call ?? c.name,
      type: c.type ?? null,
      ref: /^London /.test(c.name) ? c.name : `the ${c.name}`,
      aka: c.aka ?? [],
      over: c.over,
      ids: r.ids,
      main: r.ids[0] ?? '',
      keep: !!c.keep,
      states: r.states,
      place: `${city ? `${city}, ` : county ? `${county}, ` : ''}${names[st] ?? st}`,
      at: c.at ?? null,
      city: r.city,
      lat: r.lat,
      lon: r.lon,
      length,
      filedFt: own && r.ft && Math.abs(r.ft - own.ft) > 30 ? r.ft : null,
      span: fig(c.span) ?? filed(r.span),
      tower: fig(c.tower),
      deck,
      under: fig(c.under) ?? filed(r.nav),
      opened: c.opened ? { when: c.opened.when, note: c.opened.note ?? null, src: sources[c.opened.src] } : null,
      begun: c.begun ?? null,
      year,
      years: r.years,
      adt: c.noadt ? null : c.adt ? { n: c.adt.n, year: c.adt.year ?? null, total: c.adt.total, src: sources[c.adt.src] } : r.adt && fresh ? { n: r.adt, year: counted, src: NBI } : null,
      foot: c.foot ? { ...c.foot, src: sources[c.foot.src] } : null,
      facts: (c.facts ?? []).map(([text, s]) => ({ text, src: sources[s] })),
      design: r.design,
      material: r.material,
      kind: kindOf(r.design),
      langs: r.langs,
      q: r.q,
      wiki: r.wiki,
      records: r.records.map(([id, road, cross, ft, year, adt, adtYear, rating, cond, inspect, status, name, page, lanes]) => ({ id, road, cross, ft, year, adt, adtYear, rating, cond, inspect, status, name, page: page === 1, lanes })),
      now: c.now ? { ...c.now, src: sources[c.now.src] } : null,
      gone: !!c.gone,
      why: c.out?.why ?? null,
      toll: c.toll ? { ...c.toll, src: sources[c.toll.src] } : null,
      say: c.say ?? {},
      ask: (c.ask ?? []).map(([q, a, s]) => ({ q, a, src: s ? sources[s] : null })),
      aboveText: c.aboveText ?? null,
      said: Object.fromEntries(SAID.flatMap((k) => (c[k] ? [[k, { short: c[k]!.short ?? null, text: c[k]!.text, src: sources[c[k]!.src] }]] : []))),
    };
  });
  return all;
}

export const famous = (slug: string): Famous | null => allFamous().find((f) => f.slug === slug) ?? null;
export const famousPath = (f: { slug: string }) => `/famous-bridges/${f.slug}`;

/** its main record; an empty one for a bridge the inventory does not hold */
export function recordOf(f: Famous): BridgeRecord {
  const b = f.main ? getRecord(f.main) : null;
  if (b) return b;
  const st = f.states[0];
  return {
    id: '', structureNumber: '', state: st, stateName: stateNameMap()[st] ?? st, lat: f.lat, lon: f.lon, city: null, facilityCarried: f.name, featuresIntersected: f.over, status: '', inspect: null,
    lowestRating: null, conditionCategory: null, deckCondition: null, superstructureCondition: null, substructureCondition: null, rankLength: null, rankAdt: null, toll: null,
  } as unknown as BridgeRecord;
}

/** whether it costs a toll, as its records file it; of two bridges side by side only one may */
export function tollAsFiled(f: Famous): string | null {
  const all = f.ids.map((id) => getRecord(id)).filter((b): b is BridgeRecord => b?.toll != null);
  const [free, paid] = [all.filter((b) => b.toll === 3), all.filter((b) => b.toll !== 3)];
  const built = (l: BridgeRecord[]) => Math.max(...l.map((b) => b.yearBuilt ?? 0));
  if (!all.length) return null;
  if (!free.length) return 'Yes, as filed';
  if (!paid.length) return 'No, as filed';
  const [is, other] = built(paid) > built(free) ? ['newer', 'older'] : ['older', 'newer'];
  return `Yes on the ${is} bridge (${built(paid)}), no on the ${other} one, as filed`;
}

let of: Map<string, Famous> | null = null;
/** the famous bridge a record belongs to, its parts with pages of their own included */
export function famousOf(id: string): Famous | null {
  of ??= new Map(allFamous().flatMap((f) => f.ids.map((i) => [i, f] as [string, Famous])));
  return of.get(id) ?? null;
}

/** 8,981 feet → "1.7 miles", 3,030 → "3,030 feet" */
export const longText = (f: { ft: number }) => (f.ft >= 5280 ? `${(f.ft / 5280).toFixed(1).replace(/\.0$/, '')} miles` : `${Math.round(f.ft).toLocaleString('en-US')} feet`);
/** "1.7 miles (8,981 feet)" */
export const longBoth = (f: Figure) => (f.ft >= 5280 ? (f.miles ? longText(f) : `${longText(f)} (${Math.round(f.ft).toLocaleString('en-US')} feet)`) : longText(f));
export const feet = (n: number) => `${n % 1 ? n.toLocaleString('en-US', { maximumFractionDigits: 1 }) : n.toLocaleString('en-US')} feet`;

export interface Ranked {
  name: string;
  slug: string | null;
  ft: number;
  about: boolean;
  /** the source says "more than" */
  least: boolean;
  src: Source;
  where: string;
  year: number | null;
  kind: Kind;
  design: string;
  span: number | null;
  length: number | null;
  above: string | null;
  note: string | null;
}

/** bridges by height: towers above the water, or the road above the canyon */
export function byHeight(what: 'tall' | 'high'): Ranked[] {
  const { sources } = curated();
  const names = stateNameMap();
  const listed = curated()[what];
  const given = listed.filter((x) => !x.slug).map((x) => ({
    name: x.name, slug: null, ft: x.ft!, about: !!x.about, least: false, src: sources[x.src!], where: x.where!, year: x.year ?? null, kind: kindOf(x.design), design: x.design ?? '', span: x.span ?? null, length: x.length ?? null, above: x.above ?? null, note: x.note ?? null,
  }));
  // a height that belongs to a later part of the crossing brings its own year and span
  const set = new Map(listed.filter((x) => x.slug && 'year' in x).map((x) => [x.slug!, { year: x.year ?? null, span: x.span ?? null }]));
  const ours = allFamous()
    .filter((f) => (what === 'tall' ? f.tower && f.tower.ft >= 500 : f.deck && f.deck.ft >= 400))
    .map((f) => {
      const h = what === 'tall' ? f.tower! : f.deck!;
      const [city, state] = [f.place.split(', ')[0], f.states];
      return {
        name: f.name, slug: f.slug, ft: h.ft, about: h.note === 'about', least: h.note === 'more than' || h.note === 'over', src: h.src, where: `${city}${city === names[state[0]] ? '' : `, ${state.join('–')}`}`, year: f.year, kind: f.kind, design: f.design ?? '', span: f.span?.ft ?? null, length: f.length.ft, above: f.deck?.above ?? null,
        note: h.note && !['about', 'more than', 'over'].includes(h.note) ? h.note : null,
        ...(set.get(f.slug) ?? {}),
      };
    });
  return [...given, ...ours].sort((a, b) => b.ft - a.ft);
}

/** the height of the Statue of Liberty from the ground to the torch, for scale */
export const LIBERTY = { ft: 305, src: 'liberty' };
export const sourceOf = (key: string): Source => curated().sources[key];

/** the height a share card shows */
export const heightText = (f: Famous): { label: string; value: string } | null =>
  f.deck ? { label: 'Height of the road', value: `${f.deck.ft.toLocaleString('en-US')} ft` } : f.tower ? { label: 'Towers', value: `${f.tower.ft.toLocaleString('en-US')} ft` } : null;

/** the most clearance over a shipping channel, from the owners or item 39 of the inventory */
export function shipRoom(least = 175): { id: string; name: string; slug: string | null; ft: number; states: string }[] {
  const ours = allFamous()
    .filter((f) => !f.gone && f.under && f.under.ft >= least)
    .map((f) => ({ id: f.main, name: f.name, slug: f.slug as string | null, ft: f.under!.ft, states: f.states.join('–') }));
  const others = file<[string, string, number, string[]][]>('ship-room.json').map(([id, name, ft, st]) => ({ id, name, slug: null, ft, states: st.join('–') }));
  return [...ours, ...others].sort((a, b) => b.ft - a.ft || a.name.localeCompare(b.name));
}
