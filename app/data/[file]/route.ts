import { readFileSync } from 'fs';
import { join } from 'path';
import { NextResponse } from 'next/server';
import { getAllStates, stateNameMap } from '@/lib/data';
import { allCovered, access } from '@/lib/covered';
import { usStats, type StatRow } from '@/lib/stats';
import { nationalLongest, nationalSpans, type Crossing } from '@/lib/state-lists';
import { SITE, bridgePath } from '@/lib/urls';

// The site's own lists as CSV, for the Dataset markup and for anyone who wants to work with them.
export const dynamic = 'force-static';
export const dynamicParams = false;

type Cell = string | number | null | undefined;

const read = <T,>(...f: string[]): T => JSON.parse(readFileSync(join(process.cwd(), 'data', ...f), 'utf-8')) as T;

const crossings = (l: Crossing[], names: Record<string, string>): Cell[][] => [
  ['rank', 'bridge', 'road', 'crosses', 'state', 'county', 'length_ft', 'longest_span_ft', 'built', 'vehicles_a_day', 'lowest_rating', 'latitude', 'longitude', 'record_ids', 'page'],
  ...l.map((b, i): Cell[] => [i + 1, b.title, b.road, b.over, [...new Set(b.ids.map((x) => x.slice(0, 2)))].map((x) => names[x] ?? x).join('; '), b.county, Math.round(b.lengthFt), b.maxSpanFt && Math.round(b.maxSpanFt), b.built === '—' ? null : b.built, b.adt, b.rating, b.lat, b.lon, b.ids.join('; '), SITE + bridgePath(b.id)]),
];

const FILES: Record<string, () => Cell[][]> = {
  'covered-bridges.csv': () => {
    const names = stateNameMap();
    return [
      ['bridge', 'state', 'county', 'crosses', 'built', 'length_ft', 'cars', 'national_register', 'latitude', 'longitude', 'inventory_records', 'page'],
      ...allCovered().map((b): Cell[] => [b.name, b.states.map((x) => names[x]).join('; '), b.countyName, b.over, b.year, b.ft && Math.round(b.ft), access(b) === '—' ? 'not in the road inventory' : access(b).toLowerCase(), b.listed ? 'yes' : 'no', b.lat, b.lon, b.ids.join('; '), b.ids[0] ? SITE + bridgePath(b.ids[0]) : null]),
    ];
  },
  'longest-bridges.csv': () => crossings(nationalLongest(), stateNameMap()),
  'longest-spans.csv': () => crossings(nationalSpans(), stateNameMap()),
  'bridges-by-city.csv': () => {
    const names = stateNameMap();
    const rows = read<[string, string, string, number | null, number, number, number, number, number, number, number, number][]>('top-cities.json');
    return [
      ['rank', 'city', 'state', 'bridges', 'without_culverts', 'over_water', 'length_500_ft_or_more', 'rated_poor', 'population', 'land_square_miles', 'page'],
      ...rows.map((r, i): Cell[] => [i + 1, r[2], names[r[0]], r[5], r[6], r[7], r[9], r[8], r[3], r[4], `${SITE}/city/${r[0].toLowerCase()}/${r[1]}`]),
    ];
  },
  'us-bridge-statistics.csv': () => {
    const d = usStats();
    const part = (name: string, l: StatRow[]): Cell[][] => l.map((r) => [name, r[0] === 1890 && name === 'decade built' ? 'before 1900' : r[0], r[1], ((100 * r[1]) / d.total).toFixed(2), r[2], ((100 * r[2]) / r[1]).toFixed(2), r[3], r[4], r[5], r[6]]);
    return [
      ['by', 'group', 'bridges', 'share_percent', 'poor', 'poor_percent', 'closed', 'crossings_a_day', 'median_year_built', 'total_length_miles'],
      ['all', 'United States', d.total, '100.00', d.poor, ((100 * d.poor) / d.total).toFixed(2), d.closed, d.crossings, d.medianYear, d.miles],
      ...part('decade built', d.decades), ...part('road', d.roads), ...part('owner', d.owners), ...part('vehicles a day', d.volumes), ...part('length', d.lengths), ...part('material', d.materials),
    ];
  },
  'bridges-by-state.csv': () => {
    const pop = read<Record<string, number>>('meta', 'state-population.json');
    const inv = read<{ states: Record<string, [number, number, number, number]> }>('inventory.json').states;
    return [
      ['state', 'bridges', 'good', 'fair', 'poor', 'poor_percent', 'posted_for_load', 'closed', 'fracture_critical', 'average_year_built', 'average_vehicles_a_day', 'population', 'bridges_per_10000_people', 'page'],
      ...getAllStates()
        .filter((x) => x.total > 0)
        .sort((a, b) => b.total - a.total)
        .map((x): Cell[] => [x.stateName, x.total, x.good, x.fair, x.poor, x.poorPct, inv[x.state]?.[1], inv[x.state]?.[2], inv[x.state]?.[3], x.avgYearBuilt, x.avgAdt, pop[x.state], pop[x.state] ? ((x.total / pop[x.state]) * 10000).toFixed(1) : null, `${SITE}/state/${x.state.toLowerCase()}`]),
    ];
  },
};

export function generateStaticParams() {
  return Object.keys(FILES).map((file) => ({ file }));
}

const cell = (v: Cell) => (v == null || v === '' ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const make = FILES[file];
  if (!make) return new NextResponse('Not found', { status: 404 });
  const rows = make();
  return new NextResponse(rows.map((r) => r.map(cell).join(',')).join('\n') + '\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="bridgereport-${file}"`, 'X-Robots-Tag': 'noindex', 'Cache-Control': 'public, max-age=3600, s-maxage=604800' },
  });
}
