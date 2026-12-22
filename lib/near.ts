import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { gunzipSync } from 'zlib';
import { labels, underName } from './labels';
import { commonName } from './names';
import type { FoundBridge, Found, Place } from './near-types';

// The bridge finder's data, from scripts/build_near.py: every bridge in one file per square degree
// (a request reads the few around it, not a 44 MB index), and the known, listed and covered ones
// in one small file.

/** [id, lat, lon, road, crossing, condition, year, length ft, has a page] */
type Cell = [string, number, number, string | null, string | null, number, number | null, number | null, 0 | 1];
/** [id, name, road, crossing, lat, lon, kinds, weight, year, length ft, condition, has a page, state] */
type Known = [string, string | null, string | null, string | null, number, number, number, number, number | null, number | null, number, 0 | 1, string];

export const FAMOUS = 1;
export const LISTED = 2;
export const COVERED = 4;

const dir = join(process.cwd(), 'data', 'near');
const cells = new Map<string, Cell[]>();

function cell(la: number, lo: number): Cell[] {
  const k = `${la}_${lo}`;
  let c = cells.get(k);
  if (!c) {
    try {
      c = JSON.parse(gunzipSync(readFileSync(join(dir, 'cells', `${k}.json.gz`))).toString('utf-8')) as Cell[];
    } catch {
      c = []; // no bridge in that square
    }
    if (cells.size > 60) cells.clear(); // a warm function keeps the last few areas, not the country
    cells.set(k, c);
  }
  return c;
}

let known: Known[] | null = null;
export function knownBridges(): Known[] {
  known ??= JSON.parse(readFileSync(join(dir, 'known.json'), 'utf-8')) as Known[];
  return known;
}

let weights: Map<string, number> | null = null;
/** how likely people nearby would name a bridge: written about, listed, a sight, long, busy (build_near.py); 0 if it is not known */
export function fameOf(ids: string[]): number {
  weights ??= new Map(knownBridges().map((k) => [k[0], k[7]]));
  return Math.max(0, ...ids.map((i) => weights!.get(i) ?? 0));
}

export function milesBetween(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

function around(lat: number, lon: number, radius: number): { c: Cell; d: number }[] {
  const dLat = radius / 69;
  const dLon = radius / (69 * Math.max(Math.cos((lat * Math.PI) / 180), 0.05));
  const out: { c: Cell; d: number }[] = [];
  for (let la = Math.floor(lat - dLat); la <= Math.floor(lat + dLat); la++) {
    for (let lo = Math.floor(lon - dLon); lo <= Math.floor(lon + dLon); lo++) {
      for (const c of cell(la, lo)) {
        if (Math.abs(c[1] - lat) > dLat || Math.abs(c[2] - lon) > dLon) continue;
        const d = milesBetween(lat, lon, c[1], c[2]);
        if (d <= radius) out.push({ c, d });
      }
    }
  }
  return out.sort((a, b) => a.d - b.d);
}

function fromCell(c: Cell): FoundBridge {
  const { road, over } = labels(c[0], c[3], c[4]);
  const name = commonName(c[0]);
  return { id: c[0], name: name ?? (over ? `${road} over ${over}` : road), under: name ? underName(name, road, over) : '', lat: c[1], lon: c[2], cond: c[5], year: c[6], ft: c[7], page: c[8] === 1, st: c[0].slice(0, 2), kinds: 0 };
}

export function fromKnown(k: Known): FoundBridge {
  const plain = k[0].startsWith('c-'); // a covered bridge the inventory does not hold
  const { road, over } = plain ? { road: '', over: k[3] ?? '' } : labels(k[0], k[2], k[3]);
  const name = plain ? k[1]! : commonName(k[0]) ?? k[1] ?? (over ? `${road} over ${over}` : road);
  return { id: k[0], name, under: plain ? (over ? `over ${over}` : '') : k[1] || commonName(k[0]) ? underName(name, road, over) : '', lat: k[4], lon: k[5], cond: k[10], year: k[8], ft: k[9], page: k[11] === 1, st: k[12], kinds: k[6] };
}

/** nearest crossings of a kind, out to a distance */
function kind(lat: number, lon: number, bit: number, n: number, radius: number): FoundBridge[] {
  return knownBridges()
    .filter((k) => k[6] & bit)
    .map((k) => ({ k, d: milesBetween(lat, lon, k[4], k[5]) }))
    .filter((x) => x.d <= radius)
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map((x) => fromKnown(x.k));
}

/** the bridges people would name around here: weight falls by half every 25 miles */
function famous(lat: number, lon: number, n: number): FoundBridge[] {
  for (const radius of [60, 120, 300]) {
    const l = knownBridges()
      .filter((k) => k[6] & FAMOUS)
      .map((k) => ({ k, d: milesBetween(lat, lon, k[4], k[5]) }))
      .filter((x) => x.d <= radius);
    if (l.length >= 5 || radius === 300) {
      return l
        .sort((a, b) => b.k[7] * 2 ** (-b.d / 25) - a.k[7] * 2 ** (-a.d / 25))
        .slice(0, n)
        .map((x) => fromKnown(x.k));
    }
  }
  return [];
}

const WINDS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
/** which way it lies: "northwest" */
export function wayTo(lat1: number, lon1: number, lat2: number, lon2: number): string {
  const dy = lat2 - lat1;
  const dx = (lon2 - lon1) * Math.cos((((lat1 + lat2) / 2) * Math.PI) / 180);
  return WINDS[Math.round(((Math.atan2(dx, dy) * 180) / Math.PI + 360) / 45) % 8];
}

export interface KnownNear extends FoundBridge {
  miles: number;
  way: string;
}

/** well-known bridges around a place, the ones that `skip` names left out; the best known and the
 *  closest first, then in order of distance */
export function knownNear(lat: number, lon: number, skip: (id: string) => boolean, n = 9): KnownNear[] {
  const all = knownBridges()
    .filter((k) => k[6] & FAMOUS && k[11] === 1)
    .map((k) => ({ k, d: milesBetween(lat, lon, k[4], k[5]) }))
    .filter((x) => x.d <= 60 && !skip(x.k[0]));
  const close = all.filter((x) => x.d <= 30);
  return (close.length >= 3 ? close : all)
    .sort((a, b) => b.k[7] * 2 ** (-b.d / 30) - a.k[7] * 2 ** (-a.d / 30))
    .slice(0, n)
    .sort((a, b) => a.d - b.d)
    .map(({ k, d }) => ({ ...fromKnown(k), miles: d, way: wayTo(lat, lon, k[4], k[5]) }));
}

export function findNear(lat: number, lon: number): Found {
  const all = around(lat, lon, 50);
  return {
    known: famous(lat, lon, 15),
    near: all.slice(0, 50).map((x) => fromCell(x.c)),
    historic: kind(lat, lon, LISTED, 20, 300),
    covered: kind(lat, lon, COVERED, 25, 5000),
    poor: all.filter((x) => x.c[5] === 0).slice(0, 25).map((x) => fromCell(x.c)),
    within10: all.filter((x) => x.d <= 10).length,
  };
}

type PlaceRow = [string, string, number, number, number, string | null];
let places: { rows: PlaceRow[]; keys: string[] } | null = null;
let zips: Record<string, [number, number]> | null = null;
const plain = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\b(st|mt|ft)\b(?= )/g, (w) => ({ st: 'saint', mt: 'mount', ft: 'fort' })[w] ?? w);

/** cities and ZIP codes that match what was typed, biggest first */
export function findPlaces(q: string, stateNames: Record<string, string>, n = 7): Place[] {
  const digits = q.trim().match(/^\d{3,5}(?=$|-\d{0,4}$)/)?.[0];
  if (digits) {
    zips ??= JSON.parse(readFileSync(join(dir, 'zips.json'), 'utf-8')) as Record<string, [number, number]>;
    const hits = digits.length === 5 ? (zips[digits] ? [digits] : []) : Object.keys(zips).filter((z) => z.startsWith(digits)).slice(0, n);
    return hits.map((z) => ({ label: `ZIP code ${z}`, lat: zips![z][0], lon: zips![z][1] }));
  }
  if (!places) {
    const rows = JSON.parse(readFileSync(join(dir, 'places.json'), 'utf-8')) as PlaceRow[];
    places = { rows, keys: rows.map((r) => plain(r[0])) };
  }
  let text = plain(q);
  let st: string | null = null;
  const byName = Object.entries(stateNames).sort((a, b) => b[1].length - a[1].length);
  const long = byName.find(([, name]) => text.endsWith(` ${plain(name)}`));
  if (long) [st, text] = [long[0], text.slice(0, -plain(long[1]).length).trim()];
  else {
    const m = text.match(/^(.+) ([a-z]{2})$/);
    if (m && stateNames[m[2].toUpperCase()]) [st, text] = [m[2].toUpperCase(), m[1]];
  }
  if (text.length < 2) return [];
  const { rows, keys } = places;
  const hits: { i: number; w: number }[] = [];
  for (let i = 0; i < rows.length; i++) {
    if (st && rows[i][1] !== st) continue;
    const people = rows[i][4] + 1;
    if (keys[i] === text) hits.push({ i, w: people * 10 + 20000 });
    else if (keys[i].startsWith(text)) hits.push({ i, w: people });
    else if (text.length > 3 && keys[i].includes(` ${text}`)) hits.push({ i, w: people / 20 });
  }
  if (!hits.length) {
    const tight = text.replace(/ /g, ''); // "coeur d alene"
    keys.forEach((k, i) => (!st || rows[i][1] === st) && tight.length > 3 && k.replace(/ /g, '').startsWith(tight) && hits.push({ i, w: rows[i][4] }));
  }
  hits.sort((a, b) => b.w - a.w);
  return hits.slice(0, n).map(({ i }) => {
    const r = rows[i];
    return { label: /D\.C\.$/.test(r[0]) ? r[0] : `${r[0]}, ${r[1]}`, lat: r[2], lon: r[3], href: r[5] ? `/city/${r[1].toLowerCase()}/${r[5]}` : undefined };
  });
}
