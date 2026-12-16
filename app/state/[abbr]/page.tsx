import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getState, getNational, getCountyName, getBridgeRanking, formatNumber, formatPct } from '@/lib/data';
import { getInkMap } from '@/lib/inkmap';
import { CONTENT_LASTMOD } from '@/lib/lastmod';
import StateBridgeExplorer from '@/components/StateBridgeExplorer';
import DataSourceFooter from '@/components/DataSourceFooter';
import InkMap, { type InkMark } from '@/components/look/InkMap';
import Counter from '@/components/look/Counter';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass } from '@/components/look/Sheet';
import { RatingRuler, ConditionSplit, LineBars } from '@/components/look/Ratings';
import type { Metadata } from 'next';
import type { StateSummary } from '@/types';

// ISR — state data refreshes annually with NBI release. 24h revalidate is plenty.
// The 2024 processing dropped years built up to 1800; the full-inventory oldest list keeps them.
function oldestYearOf(abbr: string, fallback: number) {
  const listed = getBridgeRanking('oldest_bridges').filter((b) => b.state === abbr.toUpperCase() && b.yearBuilt);
  return Math.min(fallback, ...listed.map((b) => b.yearBuilt as number));
}

export const revalidate = 86400;

export async function generateStaticParams() {
  const { getAllStateAbbrs } = await import('@/lib/data');
  return getAllStateAbbrs().map((abbr) => ({ abbr: abbr.toLowerCase() }));
}

// Dynamic metadata
export async function generateMetadata({
  params,
}: {
  params: Promise<{ abbr: string }>;
}): Promise<Metadata> {
  const { abbr } = await params;
  const state = getState(abbr);

  if (!state) {
    return { title: 'State Not Found' };
  }

  const title = `${state.stateName} Bridges — ${formatNumber(state.total)} Bridges, ${formatPct(state.poorPct)} Poor`;
  const description = `${formatNumber(state.total)} highway bridges in ${state.stateName}. ${formatNumber(state.poor)} bridges (${formatPct(state.poorPct)}) in poor condition. County data, worst bridges, infrastructure profile.`;

  return {
    title,
    description,
    alternates: {
      canonical: `https://www.bridgereport.org/state/${abbr.toLowerCase()}`,
    },
    // No openGraph.images / twitter.images — file convention opengraph-image.tsx
    // generates a per-state dynamic image which would otherwise be overridden.
    openGraph: {
      title: `${state.stateName} Bridges — Condition Report`,
      description,
      type: 'website',
      url: `https://www.bridgereport.org/state/${abbr.toLowerCase()}`,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${state.stateName} Bridges — Condition Report`,
      description,
    },
  };
}

interface BreadcrumbItem {
  label: string;
  href?: string;
}

// Combined JSON-LD with @graph for Article + Dataset + FAQ + BreadcrumbList
function StatePageJsonLd({ state, breadcrumbItems, faq }: { state: StateSummary; breadcrumbItems: BreadcrumbItem[]; faq: [string, string][] }) {
  const avgAge = new Date().getFullYear() - state.avgYearBuilt;
  const stateUrl = `https://www.bridgereport.org/state/${state.state.toLowerCase()}`;

  const graphData = {
    '@context': 'https://schema.org',
    '@graph': [
      // Article schema — the state page carries 4 paragraphs of analytical prose
      // about the state's bridge infrastructure. Article entity makes that prose
      // citable as content (journalists, researchers, ranking aggregators).
      {
        '@type': 'Article',
        '@id': `${stateUrl}#article`,
        headline: `${state.stateName} Bridge Infrastructure Report`,
        description: `Analysis of ${formatNumber(state.total)} highway bridges in ${state.stateName}: ${formatPct(state.poorPct)} in poor condition, average age ${avgAge} years, ${formatNumber(state.totalDailyCrossings)} daily crossings.`,
        url: stateUrl,
        image: `${stateUrl}/opengraph-image`,
        about: { '@type': 'Place', name: state.stateName },
        author: { '@id': 'https://www.bridgereport.org/#organization' },
        publisher: { '@id': 'https://www.bridgereport.org/#organization' },
        isPartOf: { '@id': 'https://www.bridgereport.org/#website' },
        mainEntityOfPage: { '@type': 'WebPage', '@id': stateUrl },
        dateModified: CONTENT_LASTMOD,
        keywords: [
          `${state.stateName} bridges`,
          `${state.stateName} infrastructure`,
          `${state.stateName} bridge inspection`,
          'National Bridge Inventory',
          'structurally deficient',
        ],
      },
      // Dataset schema (Google Dataset rich-result eligible)
      {
        '@type': 'Dataset',
        name: `${state.stateName} Highway Bridge Inventory`,
        description: `Complete inventory of ${formatNumber(state.total)} highway bridges in ${state.stateName}, with condition ratings, year built, traffic, and structural deficiency status.`,
        url: `https://www.bridgereport.org/state/${state.state.toLowerCase()}`,
        license: 'https://www.usa.gov/government-works',
        creator: {
          '@type': 'GovernmentOrganization',
          name: 'Federal Highway Administration',
          url: 'https://www.fhwa.dot.gov/',
        },
        spatialCoverage: { '@type': 'Place', name: state.stateName },
        temporalCoverage: '2024',
        variableMeasured: [
          'Bridge condition ratings',
          'Structural deficiency status',
          'Average daily traffic',
          'Year built',
          'Construction materials',
          'Span length',
        ],
        distribution: {
          '@type': 'DataDownload',
          encodingFormat: 'text/html',
          contentUrl: `https://www.bridgereport.org/state/${state.state.toLowerCase()}`,
        },
        isBasedOn: {
          '@type': 'Dataset',
          name: 'National Bridge Inventory',
          url: 'https://www.fhwa.dot.gov/bridge/nbi.cfm',
        },
      },
      // FAQ schema
      {
        '@type': 'FAQPage',
        mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
      // BreadcrumbList schema
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems
          .filter((item) => item.href)
          .map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.label,
            item: `https://www.bridgereport.org${item.href}`,
          })),
      },
    ],
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graphData) }} />;
}

export default async function StatePage({ params }: { params: Promise<{ abbr: string }> }) {
  const { abbr } = await params;
  const state = getState(abbr);
  const national = getNational();
  if (!state || !national) {
    notFound();
  }

  const year = new Date().getFullYear();
  const avgAge = year - state.avgYearBuilt;
  const nationalAvgAge = year - national.avgYearBuilt;
  const ab = state.state.toLowerCase();
  const name = state.stateName;
  const bridgeHref = (id: string) => `/bridge/${ab}/${encodeURIComponent(id)}`;

  const counties = state.topCounties.map((c) => ({ ...c, name: getCountyName(state.state, c.fips) || `County ${c.fips}` }));
  const mostCounty = counties[0];
  const worstCounty = counties.length ? counties.reduce((w, c) => (c.poorPct > w.poorPct ? c : w)) : null;
  const worst = state.worstBridges.slice(0, 10);

  const map = getInkMap(state.state);
  const marks: InkMark[] = map
    ? worst
        .filter((b) => b.lat != null && b.lon != null)
        .map((b) => {
          const [x, y] = map.project(b.lon as number, b.lat as number);
          return { key: b.id, x, y, href: bridgeHref(b.id), title: `${b.facilityCarried} over ${b.featuresIntersected}: lowest rating ${b.lowestRating ?? '—'} of 9` };
        })
        .filter((m) => m.x >= 0 && m.y >= 0 && m.x <= map.w && m.y <= map.h)
    : [];

  const sorted = (d: Record<string, number>) => Object.entries(d).sort(([, a], [, b]) => b - a);
  const materials = sorted(state.materials).slice(0, 6);
  const owners = sorted(state.owners).slice(0, 6);
  const topMaterial = materials[0];
  const versus = state.poorPct < national.poorPct ? 'below' : state.poorPct > national.poorPct ? 'above' : 'equal to';

  const breadcrumbItems = [
    { label: 'Home', href: '/' },
    { label: 'States', href: '/rankings' },
    { label: name },
  ];

  const faq: [string, string][] = [
    [`How many bridges are in ${name}?`, `${name} has ${formatNumber(state.total)} highway bridges across ${state.countyCount} counties. ${formatNumber(state.good)} (${formatPct(state.goodPct)}) are rated good, ${formatNumber(state.fair)} (${formatPct(state.fairPct)}) fair and ${formatNumber(state.poor)} (${formatPct(state.poorPct)}) poor.`],
    [`What percentage of ${name} bridges are in poor condition?`, `${formatPct(state.poorPct)} of bridges in ${name} are rated poor (structurally deficient): ${formatNumber(state.poor)} of ${formatNumber(state.total)}. The national figure is ${formatPct(national.poorPct)}.`],
    ['How are bridge conditions rated?', 'Inspectors rate the deck, superstructure and substructure (or the culvert) from 0 to 9. A bridge is counted at its lowest rating: 7–9 is good, 5–6 fair, 0–4 poor.'],
    [`What is the average age of bridges in ${name}?`, `The average ${name} bridge was built in ${state.avgYearBuilt}, about ${avgAge} years ago. The oldest dates from ${oldestYearOf(state.state, state.oldestYear)}, the newest from ${state.newestYear}.`],
  ];

  return (
    <>
      <StatePageJsonLd state={state} breadcrumbItems={breadcrumbItems} faq={faq} />

      <PageHead
        crumbs={breadcrumbItems}
        title={
          state.poor > 0 ? (
            <>
              {name} has {formatNumber(state.total)} highway bridges. {formatNumber(state.poor)} of them are rated poor.
            </>
          ) : (
            <>{name} has {formatNumber(state.total)} highway bridges, and none are rated poor.</>
          )
        }
        lede={
          <p className="m-0">
            That is {formatPct(state.poorPct)} of the state&apos;s bridges, {versus} the national share of {formatPct(national.poorPct)}. Every dot
            below is one bridge in the 2024 National Bridge Inventory; the red pencil marks the ones rated poor, 4 or lower on a 0–9
            scale.
          </p>
        }
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
          <Counter value={state.poor} name="statePoor" className="text-[56px] leading-none text-pencil md:text-[88px]" label={`${formatNumber(state.poor)} bridges rated poor`} />
          <span className="text-[24px] text-pencil md:text-[32px]">rated poor</span>
          <span className="text-[20px] font-semibold text-ink-2 md:text-[24px]">of {formatNumber(state.total)}</span>
        </div>
        {map && (
          <figure className="m-0 flex flex-col gap-3">
            <InkMap
              map={map}
              priority
              marks={marks}
              alt={`Map of ${name} with each of its ${formatNumber(map.mapped)} mapped highway bridges as a dot; the ${formatNumber(map.poor)} rated poor are red.`}
            />
            <figcaption className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] text-ink-2">
              <span className="flex items-center gap-2">
                <svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4" fill="#17212b" fillOpacity=".5" /></svg>Good or fair
              </span>
              <span className="flex items-center gap-2">
                <svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4" fill="#c62828" /></svg>Rated poor
              </span>
              {marks.length > 0 && (
                <span className="flex items-center gap-2">
                  <svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="#c62828" stroke="#fff" strokeWidth="1.5" /></svg>The {marks.length} lowest-rated
                </span>
              )}
              <span>
                {formatNumber(map.mapped)} of {formatNumber(state.total)} bridges mapped
                {state.total > map.mapped ? `; ${formatNumber(state.total - map.mapped)} have no usable coordinates in the inventory` : ''}.
              </span>
            </figcaption>
          </figure>
        )}
        <ConditionSplit good={state.good} fair={state.fair} poor={state.poor} />
      </PageHead>

      {worst.length > 0 && (
        <Band
          title={`The lowest-rated bridges in ${name}`}
          lede={
            <p className="m-0">
              Ranked by the lowest of their deck, superstructure and substructure ratings. A 4 means advanced deterioration; 2 or
              below is critical. <TextLink href={`/worst-bridges/${ab}`}>All {formatNumber(state.poor)} bridges rated poor in {name}</TextLink>
            </p>
          }
        >
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={tableClass} style={{ minWidth: 760 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '5%' }}>No.</th>
                  <th scope="col" style={{ width: '38%' }}>Bridge</th>
                  <th scope="col" style={{ width: '20%' }}>County</th>
                  <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Lowest rating</th>
                  <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Built</th>
                  <th scope="col" style={{ width: '15%', textAlign: 'right' }}>Vehicles a day</th>
                </tr>
              </thead>
              <tbody>
                {worst.map((b, i) => (
                  <tr key={b.id}>
                    <td>{i + 1}</td>
                    <th scope="row" style={{ fontWeight: 600 }}>
                      <Link href={bridgeHref(b.id)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                        {b.facilityCarried}
                      </Link>
                      <span className="font-normal text-ink-2"> over {b.featuresIntersected}</span>
                    </th>
                    <td>{getCountyName(state.state, b.countyFips) ?? '—'}</td>
                    <td style={{ textAlign: 'right', color: '#c62828', fontWeight: 700 }}>{b.lowestRating ?? '—'}</td>
                    <td style={{ textAlign: 'right' }}>{b.yearBuilt ?? '—'}</td>
                    <td style={{ textAlign: 'right' }}>{b.adt ? formatNumber(b.adt) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Band>
      )}

      {counties.length > 0 && mostCounty && (
        <Band
          title={`Bridges by county`}
          lede={
            <p className="m-0">
              The {counties.length} {counties.length === 1 ? 'county' : 'counties'} with the most bridges. {mostCounty.name} has the most,{' '}
              {formatNumber(mostCounty.total)} ({Math.round((mostCounty.total / state.total) * 100)}% of the state&apos;s).
              {worstCounty && worstCounty.poorPct > 0 && counties.length > 1 && (
                <> Of these, {worstCounty.name} has the highest share rated poor, {formatPct(worstCounty.poorPct)}.</>
              )}
            </p>
          }
        >
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={tableClass} style={{ minWidth: 700 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '34%' }}>County</th>
                  <th scope="col" style={{ width: '16%', textAlign: 'right' }}>Bridges</th>
                  <th scope="col" style={{ width: '16%', textAlign: 'right' }}>Rated poor</th>
                  <th scope="col" style={{ width: '14%', textAlign: 'right' }}>Share poor</th>
                  <th scope="col" style={{ width: '20%', textAlign: 'right' }}>Avg vehicles a day</th>
                </tr>
              </thead>
              <tbody>
                {counties.map((c) => (
                  <tr key={c.fips}>
                    <th scope="row" style={{ fontWeight: 600 }}>{c.name}</th>
                    <td style={{ textAlign: 'right' }}>{formatNumber(c.total)}</td>
                    <td style={{ textAlign: 'right', color: c.poor ? '#c62828' : undefined, fontWeight: c.poor ? 600 : undefined }}>{formatNumber(c.poor)}</td>
                    <td style={{ textAlign: 'right' }}>{formatPct(c.poorPct)}</td>
                    <td style={{ textAlign: 'right' }}>{formatNumber(c.avgAdt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Band>
      )}

      <Band title={`Find a bridge in ${name}`} lede={<p className="m-0">Search by road, crossing or place, or pan the map. Select a bridge to open its inspection record.</p>}>
        <StateBridgeExplorer stateAbbr={state.state} stateName={name} />
      </Band>

      <Band
        title="How the bridges rate"
        lede={
          <p className="m-0">
            Each bridge is counted once, at the lowest of its deck, superstructure and substructure ratings (or its culvert rating).
          </p>
        }
      >
        <RatingRuler distribution={state.ratingDistribution} label={`Bar chart of ${name} bridges by lowest condition rating from 0 to 9`} />
      </Band>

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

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              The average {name} bridge was built in <Fig>{state.avgYearBuilt}</Fig>, about {avgAge} years ago; the national average
              is {nationalAvgAge} years.
            </>,
            <>
              The oldest bridge on record dates from <Fig>{oldestYearOf(state.state, state.oldestYear)}</Fig>; the newest was finished in {state.newestYear}.
            </>,
            <>
              A {name} bridge carries <Fig>{formatNumber(state.avgAdt)}</Fig> vehicles a day on average, against {formatNumber(national.avgAdt)}{' '}
              nationally. Together they log {formatNumber(state.totalDailyCrossings)} vehicle crossings a day.
            </>,
            topMaterial ? (
              <>
                <Fig>{formatPct((topMaterial[1] / state.total) * 100)}</Fig> are {topMaterial[0].toLowerCase()}, the most common material.
              </>
            ) : (
              <>The inventory lists no material breakdown for {name}.</>
            ),
            <>
              &quot;Structurally deficient&quot; and &quot;poor&quot; describe the same <Fig>{formatNumber(state.structurallyDeficient)}</Fig> bridges here: a
              rating of 4 or lower on a main element.
            </>,
            <>
              Bridges are spread over <Fig>{state.countyCount}</Fig> counties and {formatNumber(state.cityCount)} places.
            </>,
          ]}
        />
      </Band>

      <Band title={`${name} against the national figures`}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={tableClass} style={{ minWidth: 560 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '40%' }}>Measure</th>
                <th scope="col" style={{ width: '30%', textAlign: 'right' }}>{name}</th>
                <th scope="col" style={{ width: '30%', textAlign: 'right' }}>United States</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Rated poor', formatPct(state.poorPct), formatPct(national.poorPct)],
                ['Rated good', formatPct(state.goodPct), formatPct(national.goodPct)],
                ['Average age', `${avgAge} years`, `${nationalAvgAge} years`],
                ['Vehicles a day per bridge', formatNumber(state.avgAdt), formatNumber(national.avgAdt)],
                ['Average length', `${formatNumber(Math.round(state.avgLengthFt))} ft`, `${formatNumber(Math.round(national.avgLengthFt))} ft`],
              ].map(([k, a, b]) => (
                <tr key={k}>
                  <th scope="row" style={{ fontWeight: 600 }}>{k}</th>
                  <td style={{ textAlign: 'right' }}>{a}</td>
                  <td style={{ textAlign: 'right' }}>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Band title="Questions">
        <dl className="m-0 grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
          {faq.map(([q, a]) => (
            <div key={q}>
              <dt className="font-cond text-[22px] font-bold leading-tight">{q}</dt>
              <dd className="m-0 mt-1.5 text-lg leading-normal text-ink-2">{a}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href={`/worst-bridges/${ab}`}>Worst bridges in {name}</TextLink>
          <TextLink href={`/covered-bridges/${ab}`}>Covered bridges in {name}</TextLink>
          <TextLink href="/rankings">All states ranked</TextLink>
          <TextLink href="/methodology">How the ratings work</TextLink>
        </p>
      </Band>

      <TitleBlock drawing={`${name} highway bridges`} sheet={formatNumber(state.total)} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}
