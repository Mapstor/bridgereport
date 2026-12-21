import { notFound } from 'next/navigation';
import Link from '@/components/Link';
import dynamicImport from 'next/dynamic';
import {
  getCityBySlug,
  getCityName,
  getCityFipsBySlug,
  getNational,
  getState,
  formatNumber,
  formatPct,
} from '@/lib/data';
import { BreadcrumbJsonLd } from '@/components/Breadcrumbs';
import DataSourceFooter from '@/components/DataSourceFooter';
import { hasBridgePage } from '@/lib/pages';
import Counter from '@/components/look/Counter';
import Waffle from '@/components/look/Waffle';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass } from '@/components/look/Sheet';
import { ConditionSplit, LineBars } from '@/components/look/Ratings';
import type { Metadata } from 'next';
import type { CitySummary } from '@/types';

const CountyBridgeTable = dynamicImport(() => import('@/components/CountyBridgeTable'), {
  loading: () => <TableSkeleton />,
});

// ISR — city data refreshes with NBI release. 24h revalidate.
export const revalidate = 86400;

// Pre-render the top 500 cities by bridge count at build time. The remaining ~7,900
// long-tail cities stay ISR-on-demand (first hit triggers SSR + caches at the edge).
// This keeps build time bounded while ensuring the highest-traffic cities load instantly.
export async function generateStaticParams() {
  const { getAllCitySlugs, getCity } = await import('@/lib/data');
  const slugs = getAllCitySlugs();
  const enriched = slugs.map((s) => ({
    state: s.state,
    slug: s.slug,
    total: getCity(s.state.toUpperCase(), s.fips)?.total ?? 0,
  }));
  enriched.sort((a, b) => b.total - a.total);
  return enriched.slice(0, 500).map(({ state, slug }) => ({ state, slug }));
}

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-2">
      <div className="h-10 bg-slate-100 rounded" />
      {[...Array(5)].map((_, i) => (
        <div key={i} className="h-16 bg-slate-50 rounded" />
      ))}
    </div>
  );
}

// Dynamic metadata
export async function generateMetadata({
  params,
}: {
  params: Promise<{ state: string; slug: string }>;
}): Promise<Metadata> {
  const { state, slug } = await params;
  const fips = getCityFipsBySlug(state, slug);

  if (!fips) {
    return {
      title: 'City Not Found',
    };
  }

  const cityName = getCityName(state, fips);
  const city = getCityBySlug(state, slug);

  if (!city || !cityName) {
    return {
      title: 'City Not Found',
    };
  }

  const title = `Bridges in ${cityName}, ${city.stateName} — ${formatNumber(city.total)} Bridges`;
  const description = `Explore ${formatNumber(city.total)} highway bridges in ${cityName}, ${city.stateName}. ${formatNumber(city.poor)} bridges (${formatPct(city.poorPct)}) are in poor condition. View all bridges and condition ratings.`;

  return {
    title,
    description,
    alternates: {
      canonical: `https://www.bridgereport.org/city/${state.toLowerCase()}/${slug}`,
    },
    // No openGraph.images / twitter.images — file convention opengraph-image.tsx
    // generates a per-city dynamic image which would otherwise be overridden.
    openGraph: {
      title: `Bridges in ${cityName}, ${city.stateName}`,
      description,
      type: 'website',
      url: `https://www.bridgereport.org/city/${state.toLowerCase()}/${slug}`,
    },
    twitter: {
      card: 'summary_large_image',
      title: `Bridges in ${cityName}, ${city.stateName}`,
      description,
    },
  };
}

// JSON-LD structured data for city.
// Includes geo (centroid of city's bridge locations only when tightly clustered)
// and containedInPlace (parent state) for richer geographic queryability.
// Receives slug from URL params (NOT rederived from cityName — getCityName strips
// " city"/" CDP" suffixes for display, which would produce a wrong slug).
function PlaceJsonLd({ city, cityName, slug }: { city: CitySummary; cityName: string; slug: string }) {
  const bridgesWithCoords = city.bridges.filter((b) => b.lat != null && b.lon != null);
  // Only emit geo when bridges are tightly spatially clustered (~30km box).
  // The source data associates bridges with cities by a coarser geography than the
  // city boundary (sometimes county-level), so for big cities like LA/Houston the
  // computed centroid lands hundreds of km away. Skip rather than mislead Google.
  let geo: { '@type': string; latitude: number; longitude: number } | undefined;
  if (bridgesWithCoords.length >= 2) {
    const lats = bridgesWithCoords.map((b) => b.lat as number);
    const lons = bridgesWithCoords.map((b) => b.lon as number);
    const latSpan = Math.max(...lats) - Math.min(...lats);
    const lonSpan = Math.max(...lons) - Math.min(...lons);
    if (latSpan < 0.3 && lonSpan < 0.3) {
      geo = {
        '@type': 'GeoCoordinates',
        latitude: lats.reduce((s, v) => s + v, 0) / lats.length,
        longitude: lons.reduce((s, v) => s + v, 0) / lons.length,
      };
    }
  } else if (bridgesWithCoords.length === 1) {
    geo = {
      '@type': 'GeoCoordinates',
      latitude: bridgesWithCoords[0].lat as number,
      longitude: bridgesWithCoords[0].lon as number,
    };
  }

  const cityUrl = `https://www.bridgereport.org/city/${city.state.toLowerCase()}/${slug}`;
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: cityName,
    url: cityUrl,
    image: `${cityUrl}/opengraph-image`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: cityName,
      addressRegion: city.stateName,
      addressCountry: 'US',
    },
    ...(geo ? { geo } : {}),
    containedInPlace: {
      '@type': 'State',
      name: city.stateName,
      url: `https://www.bridgereport.org/state/${city.state.toLowerCase()}`,
    },
    description: `${cityName}, ${city.stateName} has ${formatNumber(city.total)} highway bridges. ${formatNumber(city.poor)} bridges (${formatPct(city.poorPct)}) are in poor condition.`,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}

// Comparison table row
export default async function CityPage({ params }: { params: Promise<{ state: string; slug: string }> }) {
  const { state, slug } = await params;
  const fips = getCityFipsBySlug(state, slug);
  if (!fips) {
    notFound();
  }
  const city = getCityBySlug(state, slug);
  const cityName = getCityName(state, fips);
  if (!city || !cityName) {
    notFound();
  }
  const national = getNational();
  const stateData = getState(state);
  const st = state.toLowerCase();
  const year = new Date().getFullYear();
  const breadcrumbItems = [
    { label: 'Home', href: '/' },
    { label: city.stateName, href: `/state/${st}` },
    { label: cityName },
  ];
  const href = (id: string) => `/bridge/${st}/${encodeURIComponent(id)}`;
  const bridges = city.bridges.map((b) => ({ ...b, hasPage: hasBridgePage(b.id) }));
  const ranked = [...bridges].sort((a, b) => (a.lowestRating ?? 10) - (b.lowestRating ?? 10));
  const worst = ranked.filter((b) => b.lowestRating != null).slice(0, 10);
  const name = (b: { facilityCarried: string | null; featuresIntersected: string | null }) => `${b.facilityCarried || 'Unnamed road'} over ${b.featuresIntersected || '—'}`;
  const sorted = (d: Record<string, number>) => Object.entries(d).sort(([, a], [, b]) => b - a);
  const materials = sorted(city.materials).slice(0, 6);
  const owners = sorted(city.owners).slice(0, 6);
  const top = materials[0];
  const vsState = stateData ? (city.poorPct < stateData.poorPct ? 'below' : city.poorPct > stateData.poorPct ? 'above' : 'the same as') : null;

  return (
    <>
      <BreadcrumbJsonLd items={breadcrumbItems} />
      <PlaceJsonLd city={city} cityName={cityName} slug={slug} />

      <PageHead
        crumbs={breadcrumbItems}
        title={
          city.poor > 0 ? (
            <>
              {cityName}, {city.stateName}, has {formatNumber(city.total)} highway {city.total === 1 ? 'bridge' : 'bridges'}. {formatNumber(city.poor)} {city.poor === 1 ? 'is' : 'are'} rated poor.
            </>
          ) : (
            <>
              {cityName}, {city.stateName}, has {formatNumber(city.total)} highway {city.total === 1 ? 'bridge' : 'bridges'}, and none {city.total === 1 ? 'is' : 'are'} rated poor.
            </>
          )
        }
        lede={
          <p className="m-0">
            That is {formatPct(city.poorPct)} rated poor{vsState && stateData ? `, ${vsState} ${city.stateName}'s ${formatPct(stateData.poorPct)}` : ''}. Below, every bridge in{' '}
            {cityName} is one square, lowest-rated first: red is poor (4 or lower on the federal 0–9 scale), grey fair, ink good.
          </p>
        }
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
          {city.poor > 0 ? (
            <>
              <Counter value={city.poor} name="cityPoor" duration={2.4} className="text-[56px] leading-none text-pencil md:text-[88px]" label={`${formatNumber(city.poor)} bridges rated poor`} />
              <span className="text-[24px] text-pencil md:text-[32px]">rated poor</span>
              <span className="text-[20px] font-semibold text-ink-2 md:text-[24px]">of {formatNumber(city.total)}</span>
            </>
          ) : (
            <>
              <Counter value={city.total} name="cityTotal" duration={2.4} className="text-[56px] leading-none md:text-[88px]" label={`${formatNumber(city.total)} bridges`} />
              <span className="text-[24px] md:text-[32px]">{city.total === 1 ? 'bridge' : 'bridges'}, none rated poor</span>
            </>
          )}
        </div>
        <figure className="m-0 flex flex-col gap-3">
          <Waffle
            label={`${formatNumber(city.total)} squares, one per bridge in ${cityName}: ${formatNumber(city.poor)} poor, ${formatNumber(city.fair)} fair, ${formatNumber(city.good)} good`}
            cells={ranked.map((b) => ({
              id: b.id,
              title: `${name(b)}: lowest rating ${b.lowestRating ?? '—'} of 9`,
              cond: (b.conditionCategory as 'good' | 'fair' | 'poor' | null) ?? null,
              href: b.hasPage ? href(b.id) : undefined,
            }))}
          />
          <figcaption className="text-[15px] text-ink-2">One square per bridge. Red squares with a record page open it.</figcaption>
        </figure>
        <ConditionSplit good={city.good} fair={city.fair} poor={city.poor} poorHref="#lowest-rated" />
      </PageHead>

      {worst.length > 0 && (
        <Band id="lowest-rated" title={`The lowest-rated bridges in ${cityName}`} lede={<p className="m-0">Ranked by the lowest of each bridge&apos;s deck, superstructure and substructure ratings.</p>}>
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={tableClass} style={{ minWidth: 760 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '5%' }}>No.</th>
                  <th scope="col" style={{ width: '47%' }}>Bridge</th>
                  <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Rating</th>
                  <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Built</th>
                  <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Length</th>
                  <th scope="col" style={{ width: '14%', textAlign: 'right' }}>Vehicles a day</th>
                </tr>
              </thead>
              <tbody>
                {worst.map((b, i) => (
                  <tr key={b.id}>
                    <td>{i + 1}</td>
                    <th scope="row" style={{ fontWeight: 600 }}>
                      {b.hasPage ? (
                        <Link href={href(b.id)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                          {b.facilityCarried || 'Unnamed road'}
                          <span className="font-normal text-ink-2"> over {b.featuresIntersected || '—'}</span>
                        </Link>
                      ) : (
                        <>
                          {b.facilityCarried || 'Unnamed road'}
                          <span className="font-normal text-ink-2"> over {b.featuresIntersected || '—'}</span>
                        </>
                      )}
                      {b.location && <span className="block text-[14px] font-normal text-ink-3">{b.location}</span>}
                    </th>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: (b.lowestRating ?? 9) <= 4 ? '#c62828' : undefined }}>{b.lowestRating ?? '—'}</td>
                    <td style={{ textAlign: 'right' }}>{b.yearBuilt ?? '—'}</td>
                    <td style={{ textAlign: 'right' }}>{b.lengthFt ? `${formatNumber(Math.round(b.lengthFt))} ft` : '—'}</td>
                    <td style={{ textAlign: 'right' }}>{b.adt ? formatNumber(b.adt) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Band>
      )}

      <Band title={`All ${formatNumber(city.total)} bridges in ${cityName}`} lede={<p className="m-0">Select a column to sort. Bridges with their own record page are underlined.</p>}>
        <CountyBridgeTable bridges={bridges.slice(0, 100)} state={state} slug={slug} totalCount={bridges.length} />
      </Band>

      {(materials.length > 0 || owners.length > 0) && (
        <section className="border-t-2 border-ink">
          <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-10 px-6 py-10 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <h2 className="m-0 font-cond text-[30px] font-bold">What they are built of</h2>
              <LineBars rows={materials.map(([k, v]) => ({ label: k, value: v }))} />
            </div>
            <div className="flex flex-col gap-4">
              <h2 className="m-0 font-cond text-[30px] font-bold">Who owns them</h2>
              <LineBars rows={owners.map(([k, v]) => ({ label: k, value: v }))} />
            </div>
          </div>
        </section>
      )}

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              The average bridge here was built in <Fig>{city.avgYearBuilt}</Fig>, about {year - city.avgYearBuilt} years ago
              {stateData ? `; across ${city.stateName} the average is ${stateData.avgYearBuilt}` : ''}.
            </>,
            <>
              The oldest dates from <Fig>{city.oldestYear}</Fig>, the newest from {city.newestYear}.
            </>,
            <>
              A bridge here carries <Fig>{formatNumber(city.avgAdt)}</Fig> vehicles a day on average; together they log{' '}
              {formatNumber(city.totalDailyCrossings)} crossings a day.
            </>,
            top ? (
              <>
                <Fig>{formatPct((top[1] / city.total) * 100)}</Fig> are {top[0].toLowerCase()}, the most common material.
              </>
            ) : (
              <>No material breakdown is recorded.</>
            ),
          ]}
        />
      </Band>

      <Band title={`${cityName} against ${city.stateName} and the US`}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={tableClass} style={{ minWidth: 600 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '34%' }}>Measure</th>
                <th scope="col" style={{ width: '22%', textAlign: 'right' }}>{cityName}</th>
                <th scope="col" style={{ width: '22%', textAlign: 'right' }}>{city.stateName}</th>
                <th scope="col" style={{ width: '22%', textAlign: 'right' }}>United States</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Rated poor', formatPct(city.poorPct), stateData ? formatPct(stateData.poorPct) : '—', national ? formatPct(national.poorPct) : '—'],
                ['Rated good', formatPct(city.goodPct), stateData ? formatPct(stateData.goodPct) : '—', national ? formatPct(national.goodPct) : '—'],
                ['Average year built', String(city.avgYearBuilt), stateData ? String(stateData.avgYearBuilt) : '—', national ? String(national.avgYearBuilt) : '—'],
                ['Vehicles a day per bridge', formatNumber(city.avgAdt), stateData ? formatNumber(stateData.avgAdt) : '—', national ? formatNumber(national.avgAdt) : '—'],
                ['Average length', `${formatNumber(Math.round(city.avgLengthFt))} ft`, stateData ? `${formatNumber(Math.round(stateData.avgLengthFt))} ft` : '—', national ? `${formatNumber(Math.round(national.avgLengthFt))} ft` : '—'],
              ].map(([k, a, b, c]) => (
                <tr key={k}>
                  <th scope="row" style={{ fontWeight: 600 }}>{k}</th>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{a}</td>
                  <td style={{ textAlign: 'right' }}>{b}</td>
                  <td style={{ textAlign: 'right' }}>{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href={`/state/${st}`}>All {city.stateName} bridges</TextLink>
          <TextLink href={`/worst-bridges/${st}`}>Worst bridges in {city.stateName}</TextLink>
          <TextLink href="/bridges-near-me">Bridges near me</TextLink>
          <TextLink href="/methodology">How the ratings work</TextLink>
        </p>
      </Band>

      <TitleBlock drawing={`${cityName}, ${city.stateName}: highway bridges`} sheet={formatNumber(city.total)} scale="One square per bridge" />
      <DataSourceFooter />
    </>
  );
}
