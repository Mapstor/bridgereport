/**
 * Bridge pages worth a crawl in one state, at their canonical addresses
 * GET /sitemap/bridges/{state} (e.g., /sitemap/bridges/tx)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSitemapBridgeIds, getAllStateAbbrs } from '@/lib/data';
import { acrossOf, getRecord } from '@/lib/records';
import { urlset } from '@/lib/sitemap';
import { bridgePath } from '@/lib/urls';

// built once, at deploy
export const dynamic = 'force-static';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const ids = getSitemapBridgeIds(state);
  if (ids.length === 0) return new NextResponse('State not found', { status: 404 });
  // the best-known bridges are in sitemap-rankings, at their own addresses; of a bridge that two
  // states file only the record that stands for it is listed
  const lead = (id: string) => {
    const b = getRecord(id);
    return !b || (acrossOf(b)?.lead ?? true);
  };
  return urlset(ids.filter(lead).map(bridgePath).filter((p) => p.startsWith('/bridge/')));
}

export const dynamicParams = false;

export async function generateStaticParams() {
  return getAllStateAbbrs().map((state) => ({ state: state.toLowerCase() }));
}
