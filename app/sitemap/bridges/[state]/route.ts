/**
 * Bridge pages worth a crawl in one state, at their canonical addresses
 * GET /sitemap/bridges/{state} (e.g., /sitemap/bridges/tx)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSitemapBridgeIds, getAllStateAbbrs } from '@/lib/data';
import { urlset } from '@/lib/sitemap';
import { bridgePath } from '@/lib/urls';

// built once, at deploy
export const dynamic = 'force-static';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const ids = getSitemapBridgeIds(state);
  if (ids.length === 0) return new NextResponse('State not found', { status: 404 });
  return urlset(ids.map(bridgePath));
}

export const dynamicParams = false;

export async function generateStaticParams() {
  return getAllStateAbbrs().map((state) => ({ state: state.toLowerCase() }));
}
