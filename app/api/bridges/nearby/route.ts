import { NextRequest, NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';

// Nearest bridges to a point, from the spatial index, so Bridges Near Me no longer
// downloads the whole 44 MB index into the browser.
// Entry shape matches public/spatial-index.json:
// [id, state, lat, lon, facilityCarried, featuresIntersected, conditionCode]; responses add hasPage (0/1)
type SpatialEntry = [string, string, number, number, string, string, number];

let grid: Map<string, SpatialEntry[]> | null = null;
let pages: Set<string> | null = null;

// Ids that have a page on the site (scripts/build_page_ids.py); the rest get no link.
function loadPages(): Set<string> {
  if (pages) return pages;
  pages = new Set<string>(JSON.parse(readFileSync(join(process.cwd(), 'data', 'meta', 'page-ids.json'), 'utf-8')));
  return pages;
}

const cell = (lat: number, lon: number) => `${Math.floor(lat)}:${Math.floor(lon)}`;

function loadGrid(): Map<string, SpatialEntry[]> {
  if (grid) return grid;
  const data: SpatialEntry[] = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'spatial-index.json'), 'utf-8')
  );
  const g = new Map<string, SpatialEntry[]>();
  for (const e of data) {
    const k = cell(e[2], e[3]);
    const list = g.get(k);
    if (list) list.push(e);
    else g.set(k, [e]);
  }
  grid = g;
  return g;
}

function miles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r;
  const dLon = (lon2 - lon1) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 3958.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const lat = Number(p.get('lat'));
  const lon = Number(p.get('lon'));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: 'lat and lon are required' }, { status: 400 });
  }
  const radius = Math.min(Math.max(Number(p.get('radius')) || 50, 1), 100);
  const limit = Math.min(Math.max(Number(p.get('limit')) || 50, 1), 200);

  const g = loadGrid();
  const dLat = radius / 69;
  const dLon = radius / (69 * Math.max(Math.cos((lat * Math.PI) / 180), 0.05));
  const found: { e: SpatialEntry; d: number }[] = [];
  for (let la = Math.floor(lat - dLat); la <= Math.floor(lat + dLat); la++) {
    for (let lo = Math.floor(lon - dLon); lo <= Math.floor(lon + dLon); lo++) {
      const list = g.get(`${la}:${lo}`);
      if (!list) continue;
      for (const e of list) {
        if (Math.abs(e[2] - lat) > dLat || Math.abs(e[3] - lon) > dLon) continue;
        const d = miles(lat, lon, e[2], e[3]);
        if (d <= radius) found.push({ e, d });
      }
    }
  }
  found.sort((a, b) => a.d - b.d);

  const has = loadPages();
  // 8th element: 1 when the bridge has its own page
  return NextResponse.json(
    found.slice(0, limit).map((f) => [...f.e, has.has(f.e[0]) ? 1 : 0]),
    { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } }
  );
}
