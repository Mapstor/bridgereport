import 'server-only';
import { hasBridgePage } from './pages';
import { commonName } from './names';
import { labels, underName } from './labels';
import type { City, CityBridge } from './cities';

/** one bridge of a city as its table shows it: [id, name, road, crossing, place, built, rating, vehicles, length, has a page] */
export type CityRow = [string, string | null, string, string, string, number | null, number | null, number | null, number | null, 0 | 1];

export function cityRow(b: CityBridge): CityRow {
  const { road, over } = labels(b[0], b[1], b[2]);
  const name = commonName(b[0]);
  return [b[0], name, name ? underName(name, road, over) : road, name ? '' : over, b[3], b[4], b[5], b[6], b[7] == null ? null : Math.round(b[7]), hasBridgePage(b[0]) ? 1 : 0];
}

export interface MajorBridge {
  no: number;
  id: string;
  name: string;
  /** road over crossing, when a name stands above it */
  filed: string | null;
  built: string;
  lengthFt: number | null;
  adt: number | null;
  rating: number | null;
  lon: number;
  lat: number;
  spans: number;
  named: boolean;
}

/** the best-known bridges of a city, parallel spans as one */
export function majorBridges(c: City): MajorBridge[] {
  const at = new Map<string, CityBridge>([...c.bridges, ...(c.also ?? [])].map((b) => [b[0], b]));
  const out: MajorBridge[] = [];
  for (const ids of c.major) {
    const g = ids.map((i) => at.get(i)).filter((b): b is CityBridge => !!b);
    if (!g.length) continue;
    const first = g.find((b) => hasBridgePage(b[0])) ?? g[0];
    const known = g.map((b) => commonName(b[0])).find(Boolean) ?? null;
    const text = labels(first[0], first[1], first[2]);
    const over = text.over;
    const road = text.road.replace(g.length > 1 ? / (north|south|east|west)bound\b/ : /$^/, '');
    const filed = over ? `${road} over ${over}` : road;
    const years = [...new Set(g.map((b) => b[4]).filter((y): y is number => !!y))].sort();
    const ratings = g.map((b) => b[5]).filter((r): r is number => r != null);
    out.push({
      no: out.length + 1,
      id: first[0],
      name: known ?? filed,
      filed: known ? underName(known, road, over) || null : null,
      built: years.length > 1 ? `${years[0]}, ${years[years.length - 1]}` : String(years[0] ?? '—'),
      lengthFt: Math.max(...g.map((b) => b[7] ?? 0)) || null,
      adt: Math.max(...g.map((b) => b[6] ?? 0)) || null,
      rating: ratings.length ? Math.min(...ratings) : null,
      lon: first[9],
      lat: first[8],
      spans: g.length,
      named: !!known,
    });
  }
  return out;
}
