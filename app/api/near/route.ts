import { NextRequest, NextResponse } from 'next/server';
import { findNear } from '@/lib/near';

// Bridges around a point, for the finder on /bridges-near-me, /covered-bridges and /historic-bridges.
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const lat = Number(p.get('lat') ?? NaN);
  const lon = Number(p.get('lon') ?? NaN);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: 'lat and lon are required' }, { status: 400 });
  }
  return NextResponse.json(findNear(lat, lon), { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=604800' } });
}
