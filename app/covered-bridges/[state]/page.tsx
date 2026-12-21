import { notFound } from 'next/navigation';
import Link from '@/components/Link';
import {
  getCoveredBridgesForState,
  getStateName,
  getAllStateAbbrs,
  formatNumber,
} from '@/lib/data';
import { BreadcrumbJsonLd } from '@/components/Breadcrumbs';
import DataSourceFooter from '@/components/DataSourceFooter';
import { getInkMap } from '@/lib/inkmap';
import InkMap, { type InkMark } from '@/components/look/InkMap';
import Counter from '@/components/look/Counter';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass } from '@/components/look/Sheet';
import type { Metadata } from 'next';

// ISR — covered bridge data refreshes with NBI release.
export const revalidate = 86400;

export async function generateStaticParams() {
  const { getAllStateAbbrs } = await import('@/lib/data');
  return getAllStateAbbrs().map((state) => ({ state: state.toLowerCase() }));
}

// Generate metadata dynamically
export async function generateMetadata({
  params,
}: {
  params: Promise<{ state: string }>;
}): Promise<Metadata> {
  const { state } = await params;
  const stateAbbr = state.toUpperCase();
  const stateName = getStateName(stateAbbr);

  if (!stateName) {
    return {
      title: 'State Not Found',
    };
  }

  const bridges = getCoveredBridgesForState(stateAbbr);
  const count = bridges.length;

  if (count === 0) {
    return {
      title: `No Covered Bridges in ${stateName}`,
      description: `${stateName} has no timber truss or arch bridges in the National Bridge Inventory.`,
      robots: { index: false, follow: true },
    };
  }

  return {
    title: { absolute: `Covered Bridges in ${stateName}: ${count} Timber Truss Bridges Mapped` },
    description: `Map and list of the ${count} timber truss and arch bridges in ${stateName} in the federal highway inventory, the closest match it has to covered bridges, with year built and condition.`,
    alternates: {
      canonical: `https://www.bridgereport.org/covered-bridges/${state.toLowerCase()}`,
    },
    openGraph: {
      title: `Covered Bridges in ${stateName}`,
      description: `Explore ${count} covered bridges in ${stateName} with condition ratings and locations.`,
      type: 'website',
      url: `https://www.bridgereport.org/covered-bridges/${state.toLowerCase()}`,
      images: [
        {
          url: '/og-image.png',
          width: 1200,
          height: 630,
          alt: `Covered Bridges in ${stateName} - BridgeReport.org`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `Covered Bridges in ${stateName}`,
      description: `Explore ${count} covered bridges in ${stateName} with condition ratings and locations.`,
      images: ['/og-image.png'],
    },
  };
}

// JSON-LD
function StateJsonLd({
  stateName,
  stateAbbr,
  bridges,
}: {
  stateName: string;
  stateAbbr: string;
  bridges: Array<{ id: string; facilityCarried: string | null; featuresIntersected: string | null }>;
}) {
  const stateLower = stateAbbr.toLowerCase();
  const itemListElement = bridges.slice(0, 100).map((b, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: b.facilityCarried
      ? (b.featuresIntersected ? `${b.facilityCarried} over ${b.featuresIntersected}` : b.facilityCarried)
      : 'Covered Bridge',
    url: `https://www.bridgereport.org/bridge/${stateLower}/${b.id}`,
  }));

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Covered Bridges in ${stateName}`,
    description: `Covered bridges in ${stateName} from the National Bridge Inventory`,
    numberOfItems: itemListElement.length,
    itemListElement,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}

export default async function StateCoveredBridgesPage({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const stateAbbr = state.toUpperCase();
  const stateName = getStateName(stateAbbr);
  const allStates = getAllStateAbbrs();
  if (!allStates.includes(stateAbbr) || !stateName) {
    notFound();
  }
  const bridges = getCoveredBridgesForState(stateAbbr);
  const st = stateAbbr.toLowerCase();
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'Covered Bridges', href: '/covered-bridges' },
    { label: stateName },
  ];
  const href = (id: string) => `/bridge/${st}/${encodeURIComponent(id)}`;
  const name = (b: { facilityCarried: string | null; featuresIntersected: string | null }) => `${b.facilityCarried || 'Unnamed road'}${b.featuresIntersected ? ` over ${b.featuresIntersected}` : ''}`;
  const dated = bridges.filter((b) => b.yearBuilt).sort((a, b) => (a.yearBuilt ?? 0) - (b.yearBuilt ?? 0));
  const rows = dated.concat(bridges.filter((b) => !b.yearBuilt));
  const oldest = dated[0];
  const register = bridges.filter((b) => b.historical === '1').length;
  const poor = bridges.filter((b) => b.conditionCategory === 'poor').length;
  const pre1900 = dated.filter((b) => (b.yearBuilt ?? 0) < 1900).length;
  const cond = (c: string | null) => (c ? c[0].toUpperCase() + c.slice(1) : '—');

  const map = getInkMap(stateAbbr);
  const marks: InkMark[] = map
    ? bridges
        .filter((b) => b.lat != null && b.lon != null)
        .map((b) => {
          const [x, y] = map.project(b.lon as number, b.lat as number);
          return { key: b.id, x, y, href: href(b.id), title: `${name(b)}${b.yearBuilt ? `, built ${b.yearBuilt}` : ''}`, r: 5.5 };
        })
        .filter((m) => m.x >= 0 && m.y >= 0 && m.x <= map.w && m.y <= map.h)
    : [];

  if (bridges.length === 0) {
    return (
      <>
        <BreadcrumbJsonLd items={breadcrumbs} />
        <PageHead crumbs={breadcrumbs} title={<>{stateName} has no timber truss or arch bridges in the highway inventory.</>} lede={<p className="m-0">The inventory has no field for covered bridges; this site counts timber trusses and arches, how covered bridges are built.</p>}>
          <p className="m-0 flex flex-wrap gap-x-6 gap-y-2 text-lg">
            <TextLink href="/covered-bridges">Covered bridges in every state</TextLink>
            <TextLink href={`/state/${st}`}>All {stateName} bridges</TextLink>
          </p>
        </PageHead>
        <DataSourceFooter />
      </>
    );
  }

  return (
    <>
      <BreadcrumbJsonLd items={breadcrumbs} />
      <StateJsonLd stateName={stateName} stateAbbr={stateAbbr} bridges={rows} />

      <PageHead
        crumbs={breadcrumbs}
        title={
          <>
            {stateName} has {bridges.length} timber truss {bridges.length === 1 ? 'bridge' : 'and arch bridges'} in the highway inventory
            {oldest ? `; the oldest dates from ${oldest.yearBuilt}` : ''}.
          </>
        }
        lede={
          <p className="m-0">
            The National Bridge Inventory has no field for a covered bridge, so this page counts its closest match: highway bridges filed as wood or timber trusses
            or arches. They are the red dots on the map of {stateName}&apos;s bridges.
          </p>
        }
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
          <Counter value={bridges.length} name="coveredState" duration={2} className="text-[56px] leading-none text-pencil md:text-[88px]" label={`${bridges.length} timber truss and arch bridges`} />
          <span className="text-[24px] text-pencil md:text-[32px]">timber truss and arch {bridges.length === 1 ? 'bridge' : 'bridges'}</span>
        </div>
        {map && (
          <figure className="m-0 flex flex-col gap-3">
            <InkMap map={map} priority showPoor={false} markDelay={0.4} marks={marks} alt={`Map of ${stateName}'s bridges with ${marks.length} timber truss and arch bridges in red`} />
            <figcaption className="text-[15px] text-ink-2">Red: timber truss and arch bridges with coordinates ({marks.length} of {bridges.length}); select one to open its record.</figcaption>
          </figure>
        )}
      </PageHead>

      <Band title={`All ${bridges.length}, oldest first`}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={tableClass} style={{ minWidth: 820 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '8%' }}>Built</th>
                <th scope="col" style={{ width: '42%' }}>Bridge</th>
                <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Length</th>
                <th scope="col" style={{ width: '16%' }}>Design</th>
                <th scope="col" style={{ width: '10%' }}>Register</th>
                <th scope="col" style={{ width: '12%' }}>Condition</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id}>
                  <td style={{ fontWeight: 700 }}>{b.yearBuilt ?? '—'}</td>
                  <th scope="row" style={{ fontWeight: 600 }}>
                    <Link href={href(b.id)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                      {name(b)}
                    </Link>
                    {b.location && <span className="block text-[14px] font-normal text-ink-3">{b.location}</span>}
                  </th>
                  <td style={{ textAlign: 'right' }}>{b.lengthFt ? `${formatNumber(Math.round(b.lengthFt))} ft` : '—'}</td>
                  <td>{(b.designTypeName || '—').replace('Truss - Thru', 'Through truss').replace('Truss - Deck', 'Deck truss')}</td>
                  <td>{b.historical === '1' ? 'Listed' : '—'}</td>
                  <td style={b.conditionCategory === 'poor' ? { color: '#c62828', fontWeight: 600 } : undefined}>{cond(b.conditionCategory)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              <Fig>{pre1900}</Fig> were built before 1900.
            </>,
            <>
              <Fig>{register}</Fig> are listed on the National Register of Historic Places.
            </>,
            <>
              <Fig>{poor}</Fig> were rated poor at their last inspection.
            </>,
            <>
              A few uncovered timber trusses may be counted here, and covered bridges filed under another design are not.
            </>,
          ]}
        />
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/covered-bridges">Covered bridges in every state</TextLink>
          <TextLink href={`/state/${st}`}>All {stateName} bridges</TextLink>
          <TextLink href="/historic-bridges">Historic bridges</TextLink>
        </p>
      </Band>

      <TitleBlock drawing={`Timber truss and arch bridges, ${stateName}`} sheet={bridges.length} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}
