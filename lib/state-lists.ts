import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { labels, underName } from './labels';
import { getCountyName } from './data';
import { cityByFips } from './cities';

// Per-state lists from scripts/build_state_lists.py: one row per crossing, parallel spans and the
// two banks' records of one bridge together.

export type Raw = [string[], string | null, string, string, string, string | null, number[], number, number | null, number | null, number | null, number | null, number | null, string, number];

export interface Crossing {
  id: string;
  /** records that make up the crossing */
  ids: string[];
  /** the name people use, else road over crossing */
  title: string;
  named: boolean;
  road: string;
  over: string;
  /** what to print under the name: road and crossing, when they read as words */
  under: string;
  /** "Metairie" or "Jefferson Parish" */
  where: string | null;
  county: string | null;
  built: string;
  year: number | null;
  lengthFt: number;
  maxSpanFt: number | null;
  adt: number | null;
  rating: number | null;
  lat: number | null;
  lon: number | null;
  design: string;
  water: boolean;
  /** records end to end that add up to the length; 0 when one record covers it */
  sections: number;
  /** set when maxSpanFt is the owner's or engineer's figure instead of the inventory's */
  spanSource?: { filedFt: number | null; by: string; url: string };
}

export interface Register {
  /** bridges on the National Register of Historic Places */
  count: number;
  eligible: number;
  oldest: Crossing[];
}

export interface CountyRow {
  fips: string;
  name: string;
  total: number;
  poor: number;
  poorPct: number;
  avgAdt: number | null;
}

export interface StateLists {
  longest: Crossing[];
  busiest: Crossing[];
  oldest: Crossing[];
  /** by main span, longest first */
  spans: Crossing[];
  register: Register;
  counties: CountyRow[];
}

interface SpanFacts {
  fixes: Record<string, { ft: number; by: string; url: string }>;
  designs: Record<string, string>;
  /** the year it opened, where the inventory files another one (data/curated/famous.json has the source) */
  opened: Record<string, number>;
  unfiled: { name: string; states: string[]; where: string; ft: number; year: number; design: string; lat: number; lon: number; why: string; url: string }[];
}
let facts: SpanFacts | null = null;
export function spanFacts(): SpanFacts {
  return (facts ??= JSON.parse(readFileSync(join(process.cwd(), 'data', 'curated', 'span-facts.json'), 'utf-8')) as SpanFacts);
}

const WATER = /\b(RIVER|RIV|RVR|RIVS?|RV|R|CREEK|CRK|CR|CK|BAYOU|BAY|LAKE|LK|CANAL|HARBOR|HBR|SOUND|INLET|CHANNEL|CHAN|STRAITS?|SLOUGH|PASS|ICWW|WATERWAY|SPILLWAY|SWAMP|FLOODWAY|FLDWAY|RESERVOIR|RESRVR|RES|RESV|NARROWS|KILL|LAGOON|HUDSON|MISSISSIPPI|DELAWARE|OCEAN|GULF|COVE|BASIN|POND|BRANCH|FORK|DAM|MARSH|WASH|ARROYO)\b/;
let known: { wet: Set<string>; dry: Set<string> } | null = null;

function isWater(r: Raw): boolean {
  if (!known) {
    const j = JSON.parse(readFileSync(join(process.cwd(), 'data', 'curated', 'over-water.json'), 'utf-8')) as { ids: string[]; dry: string[] };
    known = { wet: new Set(j.ids), dry: new Set(j.dry) };
  }
  if (r[0].some((i) => known!.dry.has(i))) return false;
  return r[0].some((i) => known!.wet.has(i)) || WATER.test(r[3].toUpperCase().replace(/[.,;/&@-]/g, ' '));
}

/** the filed years of a bridge, with the year it opened in place of the one filed for it where they differ */
export function openedYears(ids: string[], years: number[]): number[] {
  const open = ids.map((i) => spanFacts().opened[i]).find(Boolean);
  if (!open || !years.length) return years;
  const near = years.reduce((a, y) => (Math.abs(y - open) < Math.abs(a - open) ? y : a), years[0]);
  return years.map((y) => (y === near ? open : y));
}

export function crossing(r: Raw): Crossing {
  const ST = r[0][0].slice(0, 2);
  // a bridge both banks filed can carry the other state's text: "SR 0006 TR 6" is Pennsylvania's
  const from = /^SR 0\d{3}\b/.test(r[2] ?? '') ? (r[0].find((i) => i.startsWith('PA-')) ?? r[0][0]) : r[0][0];
  const text = labels(from, r[2], r[3]);
  const road = text.road.replace(r[0].length > 1 ? / (north|south|east|west)bound\b/ : /$^/, '');
  const over = text.over;
  const county = getCountyName(ST, r[4]);
  const f = spanFacts();
  const fixed = r[0].map((i) => f.fixes[i]).find(Boolean);
  const years = openedYears(r[0], r[6]);
  return {
    id: r[0][0],
    ids: r[0],
    title: r[1] ?? (over ? `${road} over ${over}` : road),
    named: !!r[1],
    road,
    over,
    under: r[1] ? underName(r[1], road, over) : '',
    where: cityByFips(ST, r[5])?.name ?? county,
    county,
    built: years.length > 1 ? `${years[0]}, ${years[years.length - 1]}` : String(years[0] ?? '—'),
    year: years[0] ?? null,
    lengthFt: r[7],
    maxSpanFt: fixed?.ft ?? r[8],
    adt: r[9],
    rating: r[10],
    lat: r[11],
    lon: r[12],
    design: r[0].map((i) => f.designs[i]).find(Boolean) ?? r[13],
    water: isWater(r),
    sections: r[14] ?? 0,
    ...(fixed ? { spanSource: { filedFt: r[8], by: fixed.by, url: fixed.url } } : {}),
  };
}

let nation: Crossing[] | null = null;

/** the 100 longest crossings in the country, longest first */
export function nationalLongest(): Crossing[] {
  if (!nation) nation = (JSON.parse(readFileSync(join(process.cwd(), 'data', 'crossings.json'), 'utf-8')) as Raw[]).map(crossing);
  return nation;
}

let wide: Crossing[] | null = null;

/** the 100 longest main spans in the country, longest first */
export function nationalSpans(): Crossing[] {
  if (!wide)
    wide = (JSON.parse(readFileSync(join(process.cwd(), 'data', 'spans.json'), 'utf-8')) as Raw[]).map(crossing).sort((a, b) => (b.maxSpanFt ?? 0) - (a.maxSpanFt ?? 0));
  return wide;
}

const cache = new Map<string, StateLists | null>();

export function stateLists(state: string): StateLists | null {
  const ST = state.toUpperCase();
  if (cache.has(ST)) return cache.get(ST) ?? null;
  let out: StateLists | null = null;
  if (/^[A-Z]{2}$/.test(ST)) {
    try {
      const j = JSON.parse(readFileSync(join(process.cwd(), 'data', 'state-lists', `${ST}.json`), 'utf-8')) as {
        longest: Raw[];
        busiest: Raw[];
        oldest: Raw[];
        spans: Raw[];
        register: { count: number; eligible: number; oldest: Raw[] };
        counties: [string, number, number, number, number | null][];
      };
      const row = crossing;
      out = {
        longest: j.longest.map(row),
        busiest: j.busiest.map(row),
        oldest: j.oldest.map(row),
        spans: j.spans.map(row).sort((a, b) => (b.maxSpanFt ?? 0) - (a.maxSpanFt ?? 0)),
        register: { count: j.register.count, eligible: j.register.eligible, oldest: j.register.oldest.map(row) },
        counties: j.counties.map(([fips, total, poor, poorPct, avgAdt]) => ({ fips, name: getCountyName(ST, fips) ?? `County ${fips}`, total, poor, poorPct, avgAdt })),
      };
    } catch {}
  }
  cache.set(ST, out);
  return out;
}

const STATES = 'AK AL AR AZ CA CO CT DC DE FL GA HI IA ID IL IN KS KY LA MA MD ME MI MN MO MS MT NC ND NE NH NJ NM NV NY OH OK OR PA PR RI SC SD TN TX UT VA VT WA WI WV WY'.split(' ');
/** the lists of the 50 states, D.C. and Puerto Rico, in order of name */
export function everyState(names: Record<string, string>): { st: string; name: string; lists: StateLists }[] {
  return STATES.map((st) => ({ st, name: names[st], lists: stateLists(st) }))
    .filter((x): x is { st: string; name: string; lists: StateLists } => !!x.lists && !!x.name)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** states with a longest-bridges page of their own: the Virgin Islands' longest bridge is 154 feet */
export const hasLongestPage = (st: string): boolean => (stateLists(st)?.longest[0]?.lengthFt ?? 0) >= 500;

/** "24.1 miles" from half a mile up, else "1,210 feet" */
export function lengthPhrase(ft: number): string {
  const mi = ft / 5280;
  return mi >= 1 ? `${mi.toFixed(1)} miles` : `${Math.round(ft).toLocaleString('en-US')} feet`;
}

const the = (n: string) => n.replace(/^the /i, '');
/** "Mobile Bay" and "Pelican Creek" stay, "Pascagoula River" becomes "the Pascagoula River" */
const article = (over: string) => (/^the /i.test(over) || !/^(\p{Lu}[\p{L}.'’-]* ){1,3}(River|Canal|Floodway|Spillway|Channel)\b|^Rio Grande\b|^Straits?\b/u.test(over) ? over : `the ${over}`);

/** how a sentence calls a crossing: "the Mackinac Bridge", "the I-10 bridge over the Pascagoula River",
 *  "the I-135 viaduct in Wichita" */
export function refTo(b: Crossing): string {
  if (b.named) return /^(I-|US )\d+( over|,)/.test(b.title) || /^\p{Lu}[\p{L}.]*['’]s? \p{Lu}/u.test(b.title) ? b.title : `the ${the(b.title)}`; // "Roebling's Delaware Aqueduct"

  const road = b.road.replace(/ \((?!Lorain|I-)[^)]*\)$/, '').replace(/ (north|south|east|west)bound$/, '');
  if (b.water && b.over && b.over.length < 48) return `the ${road} bridge over ${article(b.over)}`;
  const kind = /ramp|connector|viaduct|trestle|flyover|boardwalk|bridge/i.test(road) ? '' : ' viaduct';
  return `the ${road}${kind}${b.where && b.where !== 'Washington, D.C.' ? ` in ${b.where}` : ''}`;
}

/** The answer to "longest bridge in X". The inventory counts elevated roads as bridges; when one of
 *  those tops the list, a well-known bridge over water is still what people mean, so it leads and
 *  the road is named as the longer structure. */
export function longestIn(all: Crossing[]): { lead: Crossing; longer: Crossing | null } {
  const [top] = all;
  const wet = top.water ? null : all.find((b) => b.water);
  return wet && (wet.named || /ramp|connector/i.test(top.road)) ? { lead: wet, longer: top } : { lead: top, longer: null };
}

/** what a bridge does, for a sentence: "carries US 90 over the Mississippi River in Jefferson Parish" */
export function whatItDoes(b: Crossing): string {
  const at = b.where && b.where !== 'Washington, D.C.' ? (b.where === b.county ? ` in ${b.where}` : ` at ${b.where}`) : '';
  const over = b.over ? article(b.over) : '';
  const road = b.road.replace(/ (north|south|east|west)bound$/, '');
  if (!b.named) return refTo(b).includes(' bridge over ') ? `stands${at}` : `crosses ${over || 'city streets'}`;
  const isRoute = /\d|\b(Street|Road|Avenue|Highway|Parkway|Boulevard|Drive|Expressway|Freeway|Turnpike)\b/.test(road) && !b.title.includes(road);
  if (isRoute) return `carries ${road}${over ? ` over ${over}` : ''}${at}`;
  return over ? `crosses ${over}${at}` : `stands${at || ' here'}`;
}

export interface LengthNote {
  text: string;
  source: string;
  url: string;
}
let notes: Record<string, LengthNote[]> | null = null;
/** sourced notes where the usual answer to "how long" differs from the inventory's */
export function lengthNotes(state: string): LengthNote[] {
  if (!notes) notes = JSON.parse(readFileSync(join(process.cwd(), 'data', 'curated', 'length-notes.json'), 'utf-8')).states;
  return notes![state.toUpperCase()] ?? [];
}
