import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import type { Bridge, ConditionCategory } from '@/types';
import { getMeta, getSitemapBridgeIds } from './data';
import { labels } from './labels';
import { nameInfo, sameName, sameNameAcross } from './names';

// Full inventory records of every bridge with a page: data/records/{ST}.json, built by
// scripts/build_records.py as one array per bridge (field order in the file).

export interface BridgeRecord extends Bridge {
  /** month of the latest inspection, "2023-05" (item 90) */
  inspect: string | null;
  /** Census place holding the bridge (scripts/build_cities.py) */
  city: string | null;
  /** place among the state's 100 longest / busiest, when it is one of them */
  rankLength: number | null;
  rankAdt: number | null;
  /** the year in the inventory, where yearBuilt comes from a better source (data/meta/years.json) */
  yearFiled: number | null;
}

type Row = (string | number | null)[];
interface StateFile {
  at: Record<string, number>;
  rows: Record<string, Row>;
  /** ids by spelling: spaces and underscores alike, upper case */
  spelled: Map<string, string>;
}

const cache = new Map<string, StateFile | null>();

function load(st: string): StateFile | null {
  const key = st.toUpperCase();
  if (cache.has(key)) return cache.get(key) ?? null;
  let file: StateFile | null = null;
  if (/^[A-Z]{2}$/.test(key)) {
    try {
      const j = JSON.parse(readFileSync(join(process.cwd(), 'data', 'records', `${key}.json`), 'utf-8')) as { fields: string[]; records: Record<string, Row> };
      file = {
        at: Object.fromEntries(j.fields.map((f, i) => [f, i])),
        rows: j.records,
        spelled: new Map(Object.keys(j.records).map((id) => [spell(id), id])),
      };
    } catch {}
  }
  cache.set(key, file);
  return file;
}

const roads = new Map<string, { I: Set<number>; US: Set<number> }>();
/** the numbers in a road text that it calls an Interstate or a US highway */
export function numbersIn(text: string): { I: number[]; US: number[] } {
  const all = (re: RegExp) => [...text.toUpperCase().matchAll(re)].map((m) => Number(m[1]));
  return { I: all(/\b(?:INTERSTATE|IH|IS|I)[ -]*0*(\d{1,3})(?!\d)/g), US: all(/\bU\.?S\.?H?[ -]*(?:HWY|HIGHWAY|ROUTE|RTE?)?\.?[ -]*0*(\d{1,3})(?!\d)/g) };
}
/** every such number a state's records name: a filed "US 19" in Hawaii has no US highway behind it */
export function roadsNamedIn(st: string): { I: Set<number>; US: Set<number> } {
  const key = st.toUpperCase();
  const known = roads.get(key);
  if (known) return known;
  const out = { I: new Set<number>(), US: new Set<number>() };
  const file = load(key);
  for (const row of Object.values(file?.rows ?? {})) {
    for (const f of ['facilityCarried', 'featuresIntersected', 'location']) {
      const n = numbersIn(String(row[file!.at[f]] ?? ''));
      n.I.forEach((x) => out.I.add(x));
      n.US.forEach((x) => out.US.add(x));
    }
  }
  roads.set(key, out);
  return out;
}

const spell = (id: string) => id.toUpperCase().replace(/_/g, ' ');

const feet = (m: number | null) => (m ? Math.round(m * 3.28084 * 10) / 10 : null);
const category = (r: number | null): ConditionCategory | null => (r == null ? null : r >= 7 ? 'good' : r >= 5 ? 'fair' : 'poor');

function expand(id: string, row: Row, at: Record<string, number>): BridgeRecord {
  const v = <T,>(k: string) => (row[at[k]] ?? null) as T | null;
  const s = (k: string) => (row[at[k]] ?? '') as string;
  const st = id.slice(0, 2);
  const codes = getMeta();
  const lowest = v<number>('lowestRating');
  const lengthM = v<number>('lengthM');
  const maxSpanM = v<number>('maxSpanM');
  const deckWidthM = v<number>('deckWidthM');
  return {
    id,
    structureNumber: id.slice(3),
    state: st,
    stateFips: '',
    stateName: codes?.stateNames[st] ?? st,
    countyFips: s('countyFips'),
    placeFips: v<string>('city') ?? '',
    location: s('location'),
    featuresIntersected: s('featuresIntersected'),
    facilityCarried: s('facilityCarried'),
    lat: v('lat'),
    lon: v('lon'),
    routePrefix: s('routePrefix'),
    routePrefixName: codes?.routePrefix[s('routePrefix')] ?? 'Other',
    routeNumber: s('routeNumber'),
    owner: s('owner'),
    ownerName: codes?.owners[s('owner')] ?? 'Unknown',
    functionalClass: '',
    yearBuilt: v('yearBuilt'),
    yearReconstructed: v('yearReconstructed'),
    material: s('material'),
    materialName: codes?.materials[s('material')] ?? 'Unknown',
    materialGroup: codes?.materialGroups[s('material')] ?? 'Other',
    designType: s('designType'),
    designTypeName: codes?.designs[s('designType')] ?? 'Unknown',
    lanesOn: v<number>('lanesOn') ?? 0,
    lanesUnder: v<number>('lanesUnder') ?? 0,
    maxSpanM,
    maxSpanFt: feet(maxSpanM),
    lengthM,
    lengthFt: feet(lengthM),
    deckWidthM,
    deckWidthFt: feet(deckWidthM),
    roadwayWidthM: v('roadwayWidthM'),
    adt: v('adt'),
    adtYear: v('adtYear'),
    truckPct: v('truckPct'),
    futureAdt: v('futureAdt'),
    deckCondition: v('deckCondition'),
    superstructureCondition: v('superstructureCondition'),
    substructureCondition: v('substructureCondition'),
    culvertCondition: v('culvertCondition'),
    channelCondition: v('channelCondition'),
    lowestRating: lowest,
    conditionCategory: category(lowest),
    structurallyDeficient: lowest != null && lowest <= 4,
    operatingRating: v('operatingRating'),
    inventoryRating: v('inventoryRating'),
    toll: v<number>('toll'),
    historical: v('historical'),
    historicalName: codes?.historical[s('historical')] ?? null,
    scourCritical: s('scourCritical'),
    detourKm: v('detourKm'),
    status: s('status'),
    deckArea: v('deckArea'),
    inspect: v('inspect'),
    city: v('city'),
    rankLength: v('rankLength'),
    rankAdt: v('rankAdt'),
    yearFiled: v('yearFiled'),
  };
}

/** a record by its id, however the id was written in the link */
export function getRecord(id: string): BridgeRecord | null {
  const f = load(id.slice(0, 2));
  if (!f) return null;
  const real = f.rows[id] ? id : f.spelled.get(spell(id));
  return real ? expand(real, f.rows[real], f.at) : null;
}

/** the state's bridges filed as closed to all traffic, busiest first on their last count */
export function closedIn(st: string): BridgeRecord[] {
  const f = load(st);
  if (!f) return [];
  return Object.entries(f.rows)
    .filter(([, r]) => r[f.at.status] === 'K')
    .map(([id, r]) => expand(id, r, f.at))
    .sort((a, b) => (b.adt ?? 0) - (a.adt ?? 0) || a.id.localeCompare(b.id));
}

const counties = new Map<string, BridgeRecord[]>();
/** the bridges of one county that have a page */
export function countyRecords(st: string, fips: string): BridgeRecord[] {
  const key = `${st}-${fips}`;
  let l = counties.get(key);
  if (!l) {
    const f = load(st);
    l = f ? Object.entries(f.rows).filter(([, r]) => r[f.at.countyFips] === fips).map(([id, r]) => expand(id, r, f.at)) : [];
    if (counties.size > 40) counties.clear();
    counties.set(key, l);
  }
  return l;
}

/** position along a Hilbert curve over a square around the point (0–1): neighbours on the curve are neighbours on the ground */
function along(x: number, y: number): number {
  const n = 1 << 14;
  let [px, py, d] = [Math.floor(x * (n - 1)), Math.floor(y * (n - 1)), 0];
  for (let s = n / 2; s >= 1; s /= 2) {
    const rx = (px & s) > 0 ? 1 : 0;
    const ry = (py & s) > 0 ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    if (!ry) {
      if (rx) [px, py] = [n - 1 - px, n - 1 - py];
      [px, py] = [py, px];
    }
  }
  return d;
}

interface Chain {
  /** ids of the state's bridges in the sitemap, in the order of the curve */
  ids: string[];
  at: number[];
  place: (lat: number, lon: number) => number;
}
const chains = new Map<string, Chain>();
function chainOf(st: string): Chain | null {
  const have = chains.get(st);
  if (have) return have;
  const f = load(st);
  if (!f) return null;
  const spotOf = (id: string) => {
    const [lat, lon] = [f.rows[id][f.at.lat], f.rows[id][f.at.lon]] as (number | null)[];
    return lat != null && lon != null ? { id, lat, lon } : null;
  };
  // a few records hold no usable position: they stand in the middle of their county
  const middle = (id: string) => {
    const all = Object.keys(f.rows).filter((x) => f.rows[x][f.at.countyFips] === f.rows[id][f.at.countyFips]).map(spotOf).filter((p) => !!p);
    return all.length ? { id, lat: all.reduce((n, p) => n + p.lat, 0) / all.length, lon: all.reduce((n, p) => n + p.lon, 0) / all.length } : null;
  };
  const pts = getSitemapBridgeIds(st)
    .filter((id) => f.rows[id])
    .map((id) => spotOf(id) ?? middle(id))
    .filter((p) => !!p);
  if (!pts.length) return null;
  const [la0, lo0] = [Math.min(...pts.map((p) => p.lat)), Math.min(...pts.map((p) => p.lon))];
  const size = Math.max(Math.max(...pts.map((p) => p.lat)) - la0, Math.max(...pts.map((p) => p.lon)) - lo0, 0.01);
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const place = (lat: number, lon: number) => along(clamp((lon - lo0) / size), clamp((lat - la0) / size));
  const sorted = pts.map((p) => ({ id: p.id, d: place(p.lat, p.lon) })).sort((a, b) => a.d - b.d || a.id.localeCompare(b.id));
  const chain = { ids: sorted.map((x) => x.id), at: sorted.map((x) => x.d), place };
  chains.set(st, chain);
  return chain;
}

/** The bridges around here that people look up (closed, low-rated or named: the ones in the sitemap):
 *  the four before and the four after this one on a curve through all of the state's. Every one of
 *  them is linked from eight others that way, so none hangs loose. */
export function aroundHere(b: BridgeRecord, skip: Set<string>, n = 4): { bridge: BridgeRecord; miles: number | null }[] {
  const chain = chainOf(b.state);
  if (!chain) return [];
  const own = chain.ids.indexOf(b.id);
  if (own < 0 && (b.lat == null || b.lon == null)) return [];
  const spot = own >= 0 ? 0 : chain.place(b.lat!, b.lon!);
  const at = own >= 0 ? own : chain.at.findIndex((d) => d >= spot);
  const from = at < 0 ? chain.ids.length : at;
  const total = chain.ids.length;
  const pick = new Set<string>();
  for (let k = 1; k <= n && k < total; k++) {
    pick.add(chain.ids[(((from - k) % total) + total) % total]);
    pick.add(chain.ids[(from + (own >= 0 ? k : k - 1)) % total]);
  }
  pick.delete(b.id);
  return [...pick]
    .filter((id) => !skip.has(id))
    .map((id) => getRecord(id))
    .filter((r): r is BridgeRecord => !!r)
    .map((r) => ({
      bridge: r,
      miles: [r.lat, r.lon, b.lat, b.lon].includes(null) ? null : Math.hypot((r.lat! - b.lat!) * 69.05, (r.lon! - b.lon!) * 69.17 * Math.cos((b.lat! * Math.PI) / 180)),
    }))
    .sort((x, y) => (x.miles ?? 1e9) - (y.miles ?? 1e9));
}

/** Is this a page people look up, so that Google should keep it? The ones in the sitemap are, and
 *  every bridge in trouble that carries traffic. Measured in Search Console on 2026-12-22 for the
 *  three months before: 199 of 17,713 pages of closed, serious or busy poor bridges were opened from
 *  a search result, and 48 of the 56,000 others, all of which are in the sitemap since. The rest stay
 *  open to visitors and other search engines and tell Google not to list them. A bridge that closes
 *  or drops to a serious rating opens by itself with the next data. */
export function lookedUp(b: BridgeRecord): boolean {
  const adt = b.adt ?? 0;
  const low = b.lowestRating ?? 9;
  return b.status === 'K' || (low <= 3 && adt >= 100) || (low === 4 && adt >= 1000) || getSitemapBridgeIds(b.state).includes(b.id);
}

/** other records of the same bridge: parallel spans, approaches, sections. A bridge of the same
 *  name elsewhere in the state is not one of them */
export function kinOf(b: BridgeRecord): BridgeRecord[] {
  return sameName(b.id)
    .map((k) => getRecord(k))
    .filter((k): k is BridgeRecord => !!k && k.lat != null && b.lat != null && Math.hypot((k.lat - b.lat) * 69, ((k.lon ?? 0) - (b.lon ?? 0)) * 54) < 12);
}

/** the same bridge in the books of the state across the water */
export interface Across {
  other: BridgeRecord;
  /** this record stands for the bridge in search results, the other points to it */
  lead: boolean;
}
const wayOf = (b: BridgeRecord) => labels(b.id, b.facilityCarried, b.featuresIntersected).road.match(/\b(north|south|east|west)bound\b/i)?.[1][0].toUpperCase() ?? '';
const AGAINST = new Set(['NS', 'SN', 'EW', 'WE']);
/** how unlike two records are: years between them, length, the other side of the road */
function apart(x: BridgeRecord, y: BridgeRecord): { years: number; length: number; sum: number } | null {
  const way = wayOf(x) + wayOf(y);
  if (AGAINST.has(way)) return null;
  const years = x.yearBuilt && y.yearBuilt ? Math.abs(x.yearBuilt - y.yearBuilt) : 0;
  const length = x.lengthFt && y.lengthFt ? Math.abs(x.lengthFt - y.lengthFt) / Math.max(x.lengthFt, y.lengthFt) : 0;
  return { years, length, sum: years + length * 100 + (/^(?:NW|WN|SE|ES)$/.test(way) ? 0.5 : 0) };
}

/** Two states that share a bridge file it once each: one page of the two stands for it. Where there
 *  are two spans, or an old bridge beside the new one, the records most alike go together. */
export function acrossOf(b: BridgeRecord): Across | null {
  const own = nameInfo(b.id);
  if (!own || b.lat == null || b.lon == null) return null;
  const close = (k: BridgeRecord) => k.lat != null && k.lon != null && Math.hypot((k.lat - b.lat!) * 69, (k.lon - b.lon!) * 69 * Math.cos((b.lat! * Math.PI) / 180)) < 3;
  const near = sameNameAcross(b.id)
    .filter((id) => !own.q || !nameInfo(id)?.q || nameInfo(id)!.q === own.q)
    .map((id) => getRecord(id))
    .filter((k): k is BridgeRecord => !!k && close(k));
  if (!near.length) return null;
  const state = near.map((k) => k.state).sort()[0];
  const theirs = near.filter((k) => k.state === state);
  const ours = [b, ...kinOf(b).filter(close)];
  const alone = ours.length === 1 && theirs.length === 1;
  const pairs = ours
    .flatMap((x) => theirs.map((y) => ({ x, y, d: apart(x, y) })))
    .filter((p): p is typeof p & { d: NonNullable<typeof p.d> } => !!p.d && (alone || (p.d.years <= 8 && p.d.length <= 0.2)))
    .sort((p, q) => p.d.sum - q.d.sum || [p.x.id, p.y.id].sort().join().localeCompare([q.x.id, q.y.id].sort().join()));
  const taken = new Set<string>();
  for (const { x, y } of pairs) {
    if (taken.has(x.id) || taken.has(y.id)) continue;
    taken.add(x.id).add(y.id);
    if (x.id !== b.id) continue;
    // the one inside a town, where people look for it; else the longer one
    const first = Number(!!b.city) - Number(!!y.city) || (b.lengthFt ?? 0) - (y.lengthFt ?? 0) || y.id.localeCompare(b.id);
    return { other: y, lead: first > 0 };
  }
  return null;
}

export interface NearbyRecord {
  bridge: BridgeRecord;
  miles: number;
}

/** the closest bridges with a page in the same state; parallel spans of the bridge itself left out */
export function nearbyRecords(b: BridgeRecord, n = 8): NearbyRecord[] {
  const f = load(b.state);
  if (!f || b.lat == null || b.lon == null) return [];
  const { lat, lon } = b;
  const kx = 69.17 * Math.cos((lat * Math.PI) / 180);
  const found: { id: string; d: number }[] = [];
  const iLat = f.at.lat;
  const iLon = f.at.lon;
  for (const id in f.rows) {
    const row = f.rows[id];
    const la = row[iLat] as number | null;
    const lo = row[iLon] as number | null;
    if (la == null || lo == null || id === b.id) continue;
    const dy = (la - lat) * 69.05;
    const dx = (lo - lon) * kx;
    if (Math.abs(dy) > 60 || Math.abs(dx) > 60) continue;
    found.push({ id, d: Math.hypot(dx, dy) });
  }
  found.sort((x, y) => x.d - y.d);
  const out: NearbyRecord[] = [];
  const seen = new Set([`${b.facilityCarried}|${b.featuresIntersected}`]);
  for (const { id, d } of found) {
    const o = expand(id, f.rows[id], f.at);
    const k = `${o.facilityCarried}|${o.featuresIntersected}`;
    if (d < 0.06 && o.featuresIntersected === b.featuresIntersected) continue;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ bridge: o, miles: d });
    if (out.length >= n) break;
  }
  return out;
}
