import { notFound } from 'next/navigation';
import Link from '@/components/Link';
import { getState, getAllStateAbbrs, getCountyName, getNational, formatNumber, formatPct } from '@/lib/data';
import { getInkMap } from '@/lib/inkmap';
import { BreadcrumbJsonLd } from '@/components/Breadcrumbs';
import ExpandableSection from '@/components/ExpandableSection';
import DataSourceFooter from '@/components/DataSourceFooter';
import InkMap, { type InkMark } from '@/components/look/InkMap';
import Counter from '@/components/look/Counter';
import { PageHead, Band, TitleBlock, TextLink, tableClass } from '@/components/look/Sheet';
import { RatingRuler } from '@/components/look/Ratings';
import type { Metadata } from 'next';

const SSR_VISIBLE_COUNT = 50;

// Generate static params for all states
export async function generateStaticParams() {
  const states = getAllStateAbbrs();
  return states.map((state) => ({
    state: state.toLowerCase(),
  }));
}

// Dynamic metadata
export async function generateMetadata({
  params,
}: {
  params: Promise<{ state: string }>;
}): Promise<Metadata> {
  const { state } = await params;
  const stateData = getState(state);

  if (!stateData) {
    return {
      title: 'State Not Found',
    };
  }

  const title = `Worst Bridges in ${stateData.stateName} — Lowest Rated Bridges`;
  const description = `View the bridges with the lowest condition ratings in ${stateData.stateName}. ${formatNumber(stateData.poor)} bridges (${formatPct(stateData.poorPct)}) are in poor condition.`;

  return {
    title,
    description,
    alternates: {
      canonical: `https://www.bridgereport.org/worst-bridges/${state.toLowerCase()}`,
    },
    openGraph: {
      title: `Worst Bridges in ${stateData.stateName}`,
      description,
      type: 'website',
      url: `https://www.bridgereport.org/worst-bridges/${state.toLowerCase()}`,
      images: [
        {
          url: '/og-image.png',
          width: 1200,
          height: 630,
          alt: `Worst Bridges in ${stateData.stateName} - BridgeReport.org`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `Worst Bridges in ${stateData.stateName}`,
      description,
      images: ['/og-image.png'],
    },
  };
}

function ListJsonLd({
  stateName,
  stateAbbr,
  bridges,
}: {
  stateName: string;
  stateAbbr: string;
  bridges: Array<{ id: string; facilityCarried?: string | null; featuresIntersected?: string | null }>;
}) {
  const stateLower = stateAbbr.toLowerCase();
  const itemListElement = bridges.slice(0, 100).map((b, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: b.facilityCarried
      ? (b.featuresIntersected ? `${b.facilityCarried} over ${b.featuresIntersected}` : b.facilityCarried)
      : 'Bridge',
    url: `https://www.bridgereport.org/bridge/${stateLower}/${b.id}`,
  }));

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Worst Bridges in ${stateName}`,
    description: `Top ${itemListElement.length} bridges with the lowest condition ratings in ${stateName}`,
    numberOfItems: itemListElement.length,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    itemListElement,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}

const SCALE_WORDS: [number, string][] = [
  [4, 'Poor'],
  [3, 'Serious'],
  [2, 'Critical'],
  [1, '"Imminent" failure'],
  [0, 'Failed'],
];

export default async function WorstBridgesStatePage({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const stateData = getState(state);
  const national = getNational();
  if (!stateData || !national) {
    notFound();
  }
  const ab = stateData.state.toLowerCase();
  const name = stateData.stateName;
  const breadcrumbItems = [
    { label: 'Home', href: '/' },
    { label: name, href: `/state/${ab}` },
    { label: 'Worst Bridges' },
  ];
  const all = stateData.worstBridges || [];
  const MAX_RENDERED = 200; // keeps the HTML reasonable; every record still has its own page
  const SSR_VISIBLE = 50;
  const rows = all.slice(0, MAX_RENDERED);
  const worst = all[0];
  const href = (id: string) => `/bridge/${ab}/${encodeURIComponent(id)}`;

  const map = getInkMap(stateData.state);
  const marks: InkMark[] = map
    ? all
        .slice(0, 20)
        .filter((b) => b.lat != null && b.lon != null)
        .map((b) => {
          const [x, y] = map.project(b.lon as number, b.lat as number);
          return { key: b.id, x, y, href: href(b.id), title: `${b.facilityCarried} over ${b.featuresIntersected}: lowest rating ${b.lowestRating ?? '—'} of 9` };
        })
        .filter((m) => m.x >= 0 && m.y >= 0 && m.x <= map.w && m.y <= map.h)
    : [];
  const byRating = [0, 1, 2, 3, 4].map((r) => stateData.ratingDistribution[String(r)] ?? 0);

  return (
    <>
      <BreadcrumbJsonLd items={breadcrumbItems} />
      <ListJsonLd stateName={name} stateAbbr={stateData.state} bridges={rows} />

      <PageHead
        crumbs={breadcrumbItems}
        title={
          worst ? (
            <>
              {formatNumber(stateData.poor)} bridges in {name} are rated poor. The lowest-rated is {worst.facilityCarried} over {worst.featuresIntersected}, at{' '}
              {worst.lowestRating} of 9.
            </>
          ) : (
            <>No bridge in {name} is rated poor.</>
          )
        }
        lede={
          <p className="m-0">
            A bridge is rated poor when its deck, superstructure or substructure (or its culvert) scores 4 or lower on the federal 0–9 scale.
            That is {formatPct(stateData.poorPct)} of {name}&apos;s {formatNumber(stateData.total)} bridges; nationally it is {formatPct(national.poorPct)}.
          </p>
        }
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
          <Counter value={stateData.poor} name="worstPoor" className="text-[56px] leading-none text-pencil md:text-[88px]" label={`${formatNumber(stateData.poor)} bridges rated poor`} />
          <span className="text-[24px] text-pencil md:text-[32px]">rated poor</span>
          <span className="text-[20px] font-semibold text-ink-2 md:text-[24px]">of {formatNumber(stateData.total)}</span>
        </div>
        {map && (
          <figure className="m-0 flex flex-col gap-3">
            <InkMap map={map} priority marks={marks} alt={`Map of ${name} with its mapped bridges as dots; the ${formatNumber(map.poor)} rated poor are red and the 20 lowest-rated are ringed.`} />
            <figcaption className="text-[15px] text-ink-2">
              Red: rated poor. Ringed: the {marks.length} lowest-rated with coordinates; select one to open its record.
            </figcaption>
          </figure>
        )}
      </PageHead>

      {rows.length > 0 && (
        <Band
          title="Lowest-rated first"
          lede={
            <p className="m-0">
              {formatNumber(all.length)} bridges rated 0–4, sorted by their lowest element rating.
              {all.length > MAX_RENDERED ? ` The first ${MAX_RENDERED} are listed here; every one has its own record page.` : ''}
            </p>
          }
        >
          <ExpandableSection visibleCount={SSR_VISIBLE} totalCount={rows.length} label="bridges">
            <div className="overflow-x-auto border-t-2 border-ink">
              <table className={tableClass} style={{ minWidth: 820 }}>
                <thead>
                  <tr>
                    <th scope="col" style={{ width: '6%' }}>No.</th>
                    <th scope="col" style={{ width: '40%' }}>Bridge</th>
                    <th scope="col" style={{ width: '18%' }}>County</th>
                    <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Rating</th>
                    <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Built</th>
                    <th scope="col" style={{ width: '16%', textAlign: 'right' }}>Vehicles a day</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((b, i) => (
                    <tr key={b.id}>
                      <td>{i + 1}</td>
                      <th scope="row" style={{ fontWeight: 600 }}>
                        <Link href={href(b.id)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                          {b.facilityCarried || 'Unnamed road'}
                          <span className="font-normal text-ink-2"> over {b.featuresIntersected || '—'}</span>
                        </Link>
                        {b.location && <span className="block text-[14px] font-normal text-ink-3">{b.location}</span>}
                      </th>
                      <td>{getCountyName(stateData.state, b.countyFips) ?? '—'}</td>
                      <td style={{ textAlign: 'right', color: '#c62828', fontWeight: 700 }}>{b.lowestRating ?? '—'}</td>
                      <td style={{ textAlign: 'right' }}>{b.yearBuilt ?? '—'}</td>
                      <td style={{ textAlign: 'right' }}>{b.adt ? formatNumber(b.adt) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ExpandableSection>
        </Band>
      )}

      <Band
        title={`How ${name}'s bridges rate`}
        lede={
          <p className="m-0">
            Each bridge counted once, at its lowest main element. Of the {formatNumber(stateData.poor)} rated poor,{' '}
            {byRating
              .map((n, r) => [n, r] as const)
              .filter(([n]) => n > 0)
              .map(([n, r]) => `${formatNumber(n)} score ${r}`)
              .join(', ')}
            .
          </p>
        }
      >
        <RatingRuler distribution={stateData.ratingDistribution} label={`Bar chart of ${name} bridges by lowest condition rating from 0 to 9`} />
      </Band>

      <Band title="What the low ratings mean">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <dl className="m-0 flex flex-col gap-2 text-lg">
            {SCALE_WORDS.map(([r, w]) => (
              <div key={r} className="flex items-baseline gap-4 border-b border-rule pb-2">
                <dt className="w-8 font-cond text-[28px] font-bold text-pencil">{r}</dt>
                <dd className="m-0">{w}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-4 text-lg leading-normal text-ink-2">
            <p className="m-0">
              The words are the federal coding guide&apos;s names for each score. Inspectors rate three main elements: the deck (the riding
              surface), the superstructure (beams, girders, trusses or arches that carry it) and the substructure (piers, abutments and
              foundations). A culvert gets one score in their place.
            </p>
            <p className="m-0">
              A poor rating describes condition; it is not a closure order. Under the National Bridge Inspection Standards (23 CFR 650,
              subpart C) a bridge that cannot safely carry legal loads must be load-posted or closed, and low-rated bridges may be inspected
              more often than the usual 24 months.
            </p>
            <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
              <TextLink href={`/state/${ab}`}>All {name} bridges</TextLink>
              <TextLink href="/worst-condition-bridges">Worst bridges nationwide</TextLink>
              <TextLink href="/methodology">How the ratings work</TextLink>
            </p>
          </div>
        </div>
      </Band>

      <TitleBlock drawing={`Bridges rated poor, ${name}`} sheet={formatNumber(stateData.poor)} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}
