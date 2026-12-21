import { NextResponse } from 'next/server';
import { getAllStates, stateNameMap } from '@/lib/data';
import { allCovered, access } from '@/lib/covered';
import { nationalLongest, nationalSpans, type Crossing } from '@/lib/state-lists';
import { SITE, bridgePath } from '@/lib/urls';

// The site's own lists as CSV, for the Dataset markup and for anyone who wants to work with them.
export const dynamic = 'force-static';
export const dynamicParams = false;

type Cell = string | number | null | undefined;

const people = async (): Promise<Record<string, number>> => (await import('@/data/meta/state-population.json')).default as unknown as Record<string, number>;

const crossings = (l: Crossing[], names: Record<string, string>): Cell[][] => [
  ['rank', 'bridge', 'road', 'crosses', 'state', 'county', 'length_ft', 'longest_span_ft', 'built', 'vehicles_a_day', 'lowest_rating', 'latitude', 'longitude', 'record_ids', 'page'],
  ...l.map((b, i): Cell[] => [i + 1, b.title, b.road, b.over, [...new Set(b.ids.map((x) => x.slice(0, 2)))].map((x) => names[x] ?? x).join('; '), b.county, Math.round(b.lengthFt), b.maxSpanFt && Math.round(b.maxSpanFt), b.built === '—' ? null : b.built, b.adt, b.rating, b.lat, b.lon, b.ids.join('; '), SITE + bridgePath(b.id)]),
];

const FILES: Record<string, () => Promise<Cell[][]> | Cell[][]> = {
  'covered-bridges.csv': () => {
    const names = stateNameMap();
    return [
      ['bridge', 'state', 'county', 'crosses', 'built', 'length_ft', 'cars', 'national_register', 'latitude', 'longitude', 'inventory_records', 'page'],
      ...allCovered().map((b): Cell[] => [b.name, b.states.map((x) => names[x]).join('; '), b.countyName, b.over, b.year, b.ft && Math.round(b.ft), access(b) === '—' ? 'not in the road inventory' : access(b).toLowerCase(), b.listed ? 'yes' : 'no', b.lat, b.lon, b.ids.join('; '), b.ids[0] ? SITE + bridgePath(b.ids[0]) : null]),
    ];
  },
  'longest-bridges.csv': () => crossings(nationalLongest(), stateNameMap()),
  'longest-spans.csv': () => crossings(nationalSpans(), stateNameMap()),
  'bridges-by-state.csv': async () => {
    const pop = await people();
    return [
      ['state', 'bridges', 'good', 'fair', 'poor', 'poor_percent', 'average_year_built', 'average_vehicles_a_day', 'population', 'bridges_per_10000_people', 'page'],
      ...getAllStates()
        .filter((x) => x.total > 0)
        .sort((a, b) => b.total - a.total)
        .map((x): Cell[] => [x.stateName, x.total, x.good, x.fair, x.poor, x.poorPct, x.avgYearBuilt, x.avgAdt, pop[x.state], pop[x.state] ? ((x.total / pop[x.state]) * 10000).toFixed(1) : null, `${SITE}/state/${x.state.toLowerCase()}`]),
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
  const rows = await make();
  return new NextResponse(rows.map((r) => r.map(cell).join(',')).join('\n') + '\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="bridgereport-${file}"`, 'X-Robots-Tag': 'noindex', 'Cache-Control': 'public, max-age=3600, s-maxage=604800' },
  });
}
