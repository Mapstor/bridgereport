import { NextRequest, NextResponse } from 'next/server';
import { findPlaces } from '@/lib/near';
import { stateNameMap } from '@/lib/data';

// Cities and ZIP codes for the finder's search box.
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') ?? '').slice(0, 60);
  return NextResponse.json(findPlaces(q, stateNameMap()), { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=604800' } });
}
