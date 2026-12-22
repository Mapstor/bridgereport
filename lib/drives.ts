import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { allCovered, type Covered } from './covered';

// A drive past every covered bridge of a county with five or more:
// data/covered-drives.json from scripts/build_covered_drives.py.

type P = [lon: number, lat: number];
type Box = [x0: number, y0: number, x1: number, y1: number];
/** town, state, miles, direction from it */
export type Near = [string, string, number, string] | null;

export interface Drive {
  st: string;
  fips: string;
  /** "Lancaster County" */
  name: string;
  slug: string;
  /** covered bridges in driving order */
  stops: Covered[];
  /** in the county too, but without a position anyone has published */
  unplaced: Covered[];
  /** straight-line miles from one stop to the next */
  legs: number[];
  near: Near[];
  /** what the wide map and the phone's show */
  frames: [Box, Box];
  outline: P[][];
  /** number, 1 interstate or freeway, 2 US highway, 3 other */
  roads: [string, 1 | 2 | 3, P[]][];
  rivers: [string, P[]][];
  /** largest first */
  towns: [string, number, number, number][];
}

let all: Drive[] | null = null;
/** most bridges first */
export function allDrives(): Drive[] {
  if (!all) {
    const by = new Map(allCovered().map((b) => [b.key, b]));
    const raw = JSON.parse(readFileSync(join(process.cwd(), 'data', 'covered-drives.json'), 'utf-8')) as (Omit<Drive, 'stops' | 'unplaced'> & { stops: string[] })[];
    all = raw.map((d) => ({ ...d, stops: d.stops.map((k) => by.get(k)!), unplaced: allCovered().filter((b) => b.states[0] === d.st && b.county === d.fips && !d.stops.includes(b.key)) }));
  }
  return all;
}

export const drivePath = (d: Pick<Drive, 'st' | 'slug'>) => `/covered-bridges/${d.st.toLowerCase()}/${d.slug}`;
export const driveOf = (st: string, slug: string) => allDrives().find((d) => d.st === st.toUpperCase() && d.slug === slug.toLowerCase());
export const drivesIn = (st: string) => allDrives().filter((d) => d.st === st.toUpperCase());
export const driveFor = (st: string, fips: string | null) => (fips ? allDrives().find((d) => d.st === st && d.fips === fips) : undefined);

/** Google Maps takes a start, an end and up to eight stops between them in one link: [first stop, last stop, address] */
export function mapLinks(d: Drive): [number, number, string][] {
  const at = (b: Covered) => `${b.lat},${b.lon}`;
  const legs = d.stops.length - 1;
  const size = Math.ceil(legs / Math.ceil(legs / 9)); // parts of about the same length
  const out: [number, number, string][] = [];
  for (let i = 0; i < legs; i += size) {
    const part = d.stops.slice(i, i + size + 1);
    const via = part.slice(1, -1).map(at).join('|');
    out.push([i + 1, i + part.length, `https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${at(part[0])}&destination=${at(part[part.length - 1])}${via ? `&waypoints=${encodeURIComponent(via)}` : ''}`]);
  }
  return out;
}
