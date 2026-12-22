import 'server-only';
import { hasBridgePage } from './pages';
import { commonName } from './names';
import { labels, underName } from './labels';
import { allFamous, famousOf, famousPath, type Famous } from './famous';
import { bridgePath } from './urls';
import { openedYears } from './state-lists';
import { calledInTitle, shortInTitle } from './best-known';
import { fameOf, milesBetween } from './near';
import { leadOf } from './city-ways';
import type { City, CityBridge } from './cities';

/** one bridge of a city as its table shows it: [id, name, road, crossing, place, built, rating, vehicles, length, has a page] */
export type CityRow = [string, string | null, string, string, string, number | null, number | null, number | null, number | null, 0 | 1];

export function cityRow(b: CityBridge): CityRow {
  const { road, over } = labels(b[0], b[1], b[2]);
  const name = commonName(b[0]);
  return [b[0], name, name ? underName(name, road, over) : road, name ? '' : over, b[3], b[4] && openedYears([b[0]], [b[4]])[0], b[5], b[6], b[7] == null ? null : Math.round(b[7]), hasBridgePage(b[0]) ? 1 : 0];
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
  famous: Famous | null;
  /** its page; null for a record without one */
  href: string | null;
}

/** the best-known bridges of a city, the famous ones first, parallel spans as one */
export function majorBridges(c: City): MajorBridge[] {
  const at = new Map<string, CityBridge>([...c.bridges, ...(c.also ?? [])].map((b) => [b[0], b]));
  const out: MajorBridge[] = [];
  const fames = new Map<MajorBridge, number>();
  const lead = leadOf(c);
  // "Marion County Bridge 0501F" is a number, not a name
  const fameIn = (name: string | null, ids: string[]) => (!name || /\b[A-Z]?\d{3,}[A-Z]?\b/.test(name) ? 0 : lead.includes(name) ? 100 - lead.indexOf(name) : fameOf(ids));
  for (const ids of c.major) {
    const g = ids.map((i) => at.get(i)).filter((b): b is CityBridge => !!b);
    if (!g.length) continue;
    const first = g.find((b) => hasBridgePage(b[0])) ?? g[0];
    const known = g.map((b) => commonName(b[0])).find(Boolean) ?? null;
    const text = labels(first[0], first[1], first[2]);
    const over = text.over;
    const road = text.road.replace(g.length > 1 ? / (north|south|east|west)bound\b/ : /$^/, '');
    const filed = over ? `${road} over ${over}` : road;
    const years = openedYears(g.map((b) => b[0]), [...new Set(g.map((b) => b[4]).filter((y): y is number => !!y))].sort());
    const fame = g.map((b) => famousOf(b[0])).find(Boolean) ?? null;
    const ratings = g.map((b) => b[5]).filter((r): r is number => r != null);
    // the Bay Bridge is filed as two, one for each side of the island: one bridge, one row. So are
    // the decks of the Marquam Bridge, and the bridges a causeway hops over the islands with
    const reach = /causeway/i.test(known ?? '') ? 4 : 0.75;
    const twin = fame ? out.find((m) => m.famous === fame) : out.find((m) => !m.famous && m.name === (known ?? filed) && milesBetween(m.lat, m.lon, first[8], first[9]) < reach);
    if (twin) {
      const all = [...new Set([...twin.built.split(', '), ...years.map(String)])].filter((y) => y !== '—').sort();
      twin.built = all.length > 1 ? `${all[0]}, ${all[all.length - 1]}` : all[0] ?? '—';
      if (fame) twin.name = fame.name;
      else twin.lengthFt = Math.max(twin.lengthFt ?? 0, ...g.map((b) => b[7] ?? 0)) || null;
      twin.adt = Math.max(twin.adt ?? 0, ...g.map((b) => b[6] ?? 0)) || null;
      twin.rating = ratings.length ? Math.min(twin.rating ?? 9, ...ratings) : twin.rating;
      twin.spans += g.length;
      fames.set(twin, Math.max(fames.get(twin) ?? 0, fameIn(known, ids)));
      continue;
    }
    out.push({
      no: out.length + 1,
      id: first[0],
      name: known ?? filed,
      filed: known ? underName(known, road, over) || null : null,
      built: years.length > 1 ? `${years[0]}, ${years[years.length - 1]}` : String(years[0] ?? '—'),
      lengthFt: fame?.length.ft ?? (Math.max(...g.map((b) => b[7] ?? 0)) || null),
      adt: Math.max(...g.map((b) => b[6] ?? 0)) || null,
      rating: ratings.length ? Math.min(...ratings) : null,
      lon: first[9],
      lat: first[8],
      spans: g.length,
      named: !!known,
      famous: fame,
      href: fame ? famousPath(fame) : hasBridgePage(first[0]) ? bridgePath(first[0]) : null,
    });
    fames.set(out[out.length - 1], fameIn(known, ids));
  }
  // Detroit's two bridges to Canada are not in the federal inventory
  for (const f of allFamous()) {
    if (f.ids.length || f.city !== c.fips || f.states[0] !== c.state) continue;
    out.push({
      no: out.length + 1, id: '', name: f.name, filed: `over ${f.over}, not in the federal inventory`, built: String(f.year ?? '—'), lengthFt: f.length.ft, adt: f.adt?.n ?? null, rating: null,
      lon: f.lon, lat: f.lat, spans: 1, named: true, famous: f, href: famousPath(f),
    });
  }
  const all = allFamous();
  const place = (m: MajorBridge) => (m.famous ? all.indexOf(m.famous) : all.length);
  // the famous ones, then those people here would name, then the long crossings
  return out.sort((a, b) => place(a) - place(b) || (fames.get(b) ?? 0) - (fames.get(a) ?? 0) || a.no - b.no).map((m, i) => ({ ...m, no: i + 1 }));
}

/** the bridges a city is known for, still standing, best known first */
export const knownIn = (c: City): MajorBridge[] =>
  // Houston's limits follow the ship channel out to the Fred Hartman Bridge at Baytown
  majorBridges(c).filter((m) => m.named && !m.famous?.gone && !/collapsed/.test(m.name) && !(c.name === 'Houston' && m.famous));

/** "Bridges in Charleston, SC: Ravenel, Don N. Holt and 103 More": the names people look for, where
 *  a city has well-known ones */
export function cityTitle(c: City, where: string): string {
  const n = c.total.toLocaleString('en-US');
  const known = knownIn(c);
  const names = [...new Set(known.map((m) => calledInTitle(m.name, m.famous)))];
  const cut = shortInTitle;
  // one that the inventory does not hold is not among the city's count
  const more = (k: number) => `${(c.total - known.slice(0, k).filter((m) => m.id).length).toLocaleString('en-US')} More`;
  const base = `Bridges in ${where}`;
  const well = known.some((m) => m.famous) || known.length >= 6;
  return (
    [
      ...(well && names.length >= 3 && c.total > 12 ? [`${base}: ${cut(names[0])}, ${cut(names[1])}, ${cut(names[2])} and ${more(3)}`] : []),
      ...(well && names.length >= 2 && c.total > 12 ? [`${base}: ${cut(names[0])}, ${cut(names[1])} and ${more(2)}`] : []),
      ...(well && names.length >= 1 && c.total > 12 ? [`${base}: ${names[0]} and ${more(1)}`] : []),
      `${base}: All ${n} Mapped and Rated`,
      `${base}: All ${n} Rated`,
    ].find((t) => t.length <= 62) ?? base
  );
}
