import { NextResponse } from 'next/server';
import { cityBySlug } from '@/lib/cities';
import { cityRow } from '@/lib/city-rows';

// City lists change only when the inventory data is rebuilt.
export const revalidate = 86400;

export async function GET(_req: Request, { params }: { params: Promise<{ state: string; slug: string }> }) {
  const { state, slug } = await params;
  const city = cityBySlug(state, slug);
  if (!city) return NextResponse.json({ error: 'City not found' }, { status: 404 });
  return NextResponse.json(
    { rows: city.bridges.map((b) => cityRow(b, city.state)) },
    { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' } }
  );
}
