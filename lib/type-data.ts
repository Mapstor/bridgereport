import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { allFamous, famousPath } from './famous';
import { crossing, spanFacts, type Crossing, type Raw } from './state-lists';
import { bridgePath } from './urls';

// The pages about one bridge type: data/types/<slug>.json from scripts/build_types.py.

export const TYPE_SLUGS = ['suspension', 'cable-stayed', 'truss', 'arch', 'cantilever', 'beam', 'drawbridge', 'swing'] as const;
/** rows of short spans: the inventory has no code for them (scripts/build_trestles.py) */
export const ROW_SLUGS = ['trestle', 'viaduct'] as const;
export type RowSlug = (typeof ROW_SLUGS)[number];
export type TypeSlug = (typeof TYPE_SLUGS)[number];
export const typeUrl = (slug: string) => `/types-of-bridges/${slug}`;

export interface TypeBridge extends Crossing {
  /** its record or its own page; null when it has neither */
  href: string | null;
  /** why the inventory does not hold it; unset when it does */
  why?: string;
  closed: boolean;
  /** built, but not open to traffic when the inventory was filed */
  pending: boolean;
  /** filed on both banks, both states */
  states: string[];
}

export interface TypeStats {
  /** records in the inventory */
  n: number;
  good: number;
  fair: number;
  poor: number;
  closed: number;
  span: number | null;
  length: number | null;
  year: number;
  /** [state, records, of them poor], most first */
  states: [string, number, number][];
  decades: [number, number][];
}

export interface TypeData extends TypeStats {
  slug: TypeSlug;
  /** bridges, twin spans and both banks' records counted once, with the ones the inventory misses; the records where not every one is listed */
  m: number;
  /** bridges the inventory does not hold: opened since, or privately owned */
  added: TypeBridge[];
  /** every one, longest span first; empty for the types with thousands */
  all: TypeBridge[];
  longest: TypeBridge[];
  oldest: TypeBridge[];
  designs: Record<string, TypeStats>;
}

type Row = [...Raw, 0 | 1, 0 | 1 | 2];
type File = TypeStats & { m?: number; all?: Row[]; longest?: Row[]; oldest?: Row[]; designs: Record<string, TypeStats> };

const bridge = (r: Row): TypeBridge => ({
  ...crossing(r.slice(0, 15) as unknown as Raw),
  href: r[15] === 1 ? bridgePath(r[0][0]) : null,
  closed: r[16] === 1,
  pending: r[16] === 2,
  states: [...new Set(r[0].map((i) => i.slice(0, 2)))],
});

/** opened after the inventory was filed, or not in it at all: data/curated/span-facts.json */
const unfiled = (design: string): TypeBridge[] =>
  spanFacts().unfiled.filter((u) => u.design === design).map((u) => {
    const own = allFamous().find((f) => f.name === u.name && !f.ids.length);
    return {
      id: `new-${u.name.toLowerCase().replace(/[^a-z]+/g, '-')}`, ids: [], title: u.name, named: true, road: '', over: '', under: '', where: u.where, county: null, built: String(u.year), year: u.year, lengthFt: 0,
      maxSpanFt: u.ft, adt: null, rating: null, lat: u.lat, lon: u.lon, design: u.design, water: true, sections: 0, href: own ? famousPath(own) : u.url, why: u.why, closed: false, pending: false, states: u.states,
    };
  });

const cache = new Map<string, TypeData>();
export function typeData(slug: TypeSlug): TypeData {
  const hit = cache.get(slug);
  if (hit) return hit;
  const f = JSON.parse(readFileSync(join(process.cwd(), 'data', 'types', `${slug}.json`), 'utf-8')) as File;
  const added = slug === 'suspension' ? unfiled('Suspension') : slug === 'cable-stayed' ? unfiled('Cable-Stayed') : [];
  const all = [...(f.all ?? []).map(bridge), ...added].sort((a, b) => (b.maxSpanFt ?? 0) - (a.maxSpanFt ?? 0));
  const old = (l: TypeBridge[]) => l.filter((b) => b.year && b.year >= 1690).sort((a, b) => a.year! - b.year! || (b.maxSpanFt ?? 0) - (a.maxSpanFt ?? 0));
  const d: TypeData = {
    ...f, slug, all, added, m: f.m ? f.m + added.length : f.n,
    longest: f.longest ? f.longest.map(bridge) : all.filter((b) => b.maxSpanFt),
    oldest: f.oldest ? f.oldest.map(bridge) : old(all),
  };
  cache.set(slug, d);
  return d;
}

/** a share in whole percent, or with one decimal when small */
export const share = (a: number, b: number) => {
  const p = (100 * a) / b;
  return p >= 10 ? `${Math.round(p)}%` : `${p.toFixed(1)}%`;
};

export interface RowData extends TypeStats {
  slug: RowSlug;
  longest: TypeBridge[];
  /** latitude, longitude and the record with a page, or the state */
  dots: [number, number, string][];
  /** timber bridges of every kind, and those that are beams or slabs */
  wood?: number;
  beams?: number;
  /** closed, posted with a weight limit, or held up by temporary supports */
  closedPosted?: number;
}
const rows = new Map<string, RowData>();
/** trestles or viaducts, longest whole structure first */
export function rowData(slug: RowSlug): RowData {
  const hit = rows.get(slug);
  if (hit) return hit;
  const f = JSON.parse(readFileSync(join(process.cwd(), 'data', 'types', `${slug}.json`), 'utf-8')) as Omit<RowData, 'slug' | 'longest'> & { longest: Row[] };
  const d: RowData = { ...f, slug, longest: f.longest.map(bridge) };
  rows.set(slug, d);
  return d;
}
