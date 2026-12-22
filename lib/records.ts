import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import type { Bridge, ConditionCategory } from '@/types';
import { getMeta } from './data';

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
    toll: v<number>('toll') === 1,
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
