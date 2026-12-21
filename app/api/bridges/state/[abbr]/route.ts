import { readFileSync } from 'fs';
import { join } from 'path';
import { NextResponse } from 'next/server';
import { hasBridgePage } from '@/lib/pages';
import { commonName } from '@/lib/names';
import { labels } from '@/lib/labels';

// Every mapped bridge of a state for the search map on its page, as compact rows:
// [id, lat, lon, name ("" when it has none), road, crossing, class (0 poor, 1 fair, 2 good, 3 not rated), has a page]
type SpatialEntry = [string, string, number, number, string, string, number];

let index: Map<string, SpatialEntry[]> | null = null;

function load(): Map<string, SpatialEntry[]> {
  if (index) return index;
  index = new Map();
  for (const e of JSON.parse(readFileSync(join(process.cwd(), 'public', 'spatial-index.json'), 'utf-8')) as SpatialEntry[]) {
    const list = index.get(e[1]);
    if (list) list.push(e);
    else index.set(e[1], [e]);
  }
  return index;
}

export async function GET(_req: Request, { params }: { params: Promise<{ abbr: string }> }) {
  const { abbr } = await params;
  const list = load().get(abbr.toUpperCase());
  if (!list) return NextResponse.json({ error: 'State not found' }, { status: 404 });
  const cls = (c: number) => (c === 0 || c === 1 || c === 2 ? c : 3);
  const rows = [...list]
    .sort((a, b) => cls(a[6]) - cls(b[6]))
    .map((e) => {
      const l = labels(e[0], e[4], e[5]);
      return [e[0], e[2], e[3], commonName(e[0]) ?? '', l.road, l.over, cls(e[6]), hasBridgePage(e[0]) ? 1 : 0];
    });
  return NextResponse.json({ rows }, { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' } });
}
