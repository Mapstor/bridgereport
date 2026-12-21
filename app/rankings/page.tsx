import { getStateRanking, getNational, formatNumber, formatPct } from '@/lib/data';
import Link from '@/components/Link';
import { getUsMap, statePaths } from '@/lib/albers';
import Choropleth, { type ChoroRegion } from '@/components/look/Choropleth';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass } from '@/components/look/Sheet';
import DataSourceFooter from '@/components/DataSourceFooter';
import { BreadcrumbJsonLd } from '@/components/Breadcrumbs';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'State Bridge Rankings — Worst to Best by Condition',
  description:
    'Compare bridge conditions across all 50 states, DC, and US territories. See which states have the most structurally deficient bridges ranked by percentage in poor condition.',
  alternates: {
    canonical: 'https://www.bridgereport.org/rankings',
  },
  openGraph: {
    title: 'State Bridge Rankings — Worst to Best by Condition',
    description:
      'Compare bridge conditions across all US states. See rankings by percentage in poor condition.',
    type: 'website',
    url: 'https://www.bridgereport.org/rankings',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'US State Bridge Rankings - BridgeReport.org',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'State Bridge Rankings — Worst to Best by Condition',
    description: 'Compare bridge conditions across all US states.',
    images: ['/og-image.png'],
  },
};

// JSON-LD structured data
function JsonLd({ states }: { states: Array<{ state: string; stateName: string }> }) {
  const itemListElement = states.map((s, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: s.stateName,
    url: `https://www.bridgereport.org/state/${s.state.toLowerCase()}`,
  }));

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'US State Bridge Condition Rankings',
    description: 'All US states and territories ranked by percentage of bridges in poor condition',
    url: 'https://www.bridgereport.org/rankings',
    numberOfItems: itemListElement.length,
    itemListOrder: 'https://schema.org/ItemListOrderDescending',
    itemListElement,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}

const TERRITORIES = new Set(['PR', 'GU', 'VI', 'AS', 'MP']);

export default function RankingsPage() {
  const national = getNational();
  const ranked = getStateRanking('worst_states');
  if (!national || ranked.length === 0) {
    return <p className="p-10 text-ink-2">Error loading rankings data</p>;
  }
  const states = ranked.filter((s) => !TERRITORIES.has(s.state));
  const worst = states[0];
  const best = states[states.length - 1];
  const above = states.filter((s) => s.poorPct > national.poorPct).length;
  const usMap = getUsMap();
  const byName = new Map(states.map((s, i) => [s.stateName, { s, i }]));
  const regions: ChoroRegion[] = statePaths(usMap.project, 0.7, (n) => byName.has(n) && !['Alaska', 'Hawaii'].includes(n)).map((r) => {
    const { s, i } = byName.get(r.name)!;
    return { key: s.state, d: r.d, href: `/state/${s.state.toLowerCase()}`, title: `${s.stateName}: ${formatPct(s.poorPct)} of ${formatNumber(s.total)} bridges rated poor (rank ${i + 1})`, value: s.poorPct, order: i };
  });
  const breadcrumbItems = [{ label: 'Home', href: '/' }, { label: 'State Rankings' }];

  return (
    <>
      <BreadcrumbJsonLd items={breadcrumbItems} />
      <JsonLd states={ranked} />

      <PageHead
        crumbs={breadcrumbItems}
        title={
          <>
            {worst.stateName} has the highest share of bridges rated poor: {formatPct(worst.poorPct)}. {best.stateName} has the lowest, {formatPct(best.poorPct)}.
          </>
        }
        lede={
          <p className="m-0">
            Nationally {formatPct(national.poorPct)} of {formatNumber(national.total)} highway bridges are rated poor; {above} states are above that. A bridge is poor when its
            deck, superstructure or substructure (or its culvert) scores 4 or lower on the federal 0–9 scale. States ink in worst first; select one for its report.
          </p>
        }
      >
        <Choropleth width={usMap.width} height={usMap.height} regions={regions} label="Map of the contiguous United States with each state shaded by the share of its bridges rated poor" />
        <p className="m-0 text-[15px] text-ink-2">
          <TextLink href="/state/ak">Alaska</TextLink>, <TextLink href="/state/hi">Hawaii</TextLink> and the territories are in the table below.
        </p>
      </PageHead>

      <Band title="All states and territories, worst first" lede={<p className="m-0">Share of each state&apos;s bridges rated poor (0–4), fair (5–6) and good (7–9); vehicles a day is the average per bridge.</p>}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={tableClass} style={{ minWidth: 820 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '6%' }}>Rank</th>
                <th scope="col" style={{ width: '24%' }}>State</th>
                <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Bridges</th>
                <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Poor</th>
                <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Fair</th>
                <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Good</th>
                <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Avg. built</th>
                <th scope="col" style={{ width: '14%', textAlign: 'right' }}>Vehicles a day</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((s, i) => (
                <tr key={s.state}>
                  <td>{i + 1}</td>
                  <th scope="row" style={{ fontWeight: 600 }}>
                    <Link href={`/state/${s.state.toLowerCase()}`} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                      {s.stateName}
                    </Link>
                  </th>
                  <td style={{ textAlign: 'right' }}>{formatNumber(s.total)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: s.poorPct > national.poorPct ? '#c62828' : undefined }}>{formatPct(s.poorPct)}</td>
                  <td style={{ textAlign: 'right' }}>{formatPct(s.fairPct)}</td>
                  <td style={{ textAlign: 'right' }}>{formatPct(s.goodPct)}</td>
                  <td style={{ textAlign: 'right' }}>{s.avgYearBuilt}</td>
                  <td style={{ textAlign: 'right' }}>{formatNumber(s.avgAdt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="m-0 text-[15px] text-ink-2">Red: above the national share of {formatPct(national.poorPct)}.</p>
      </Band>

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              <Fig>{above}</Fig> of the 50 states and D.C. have a larger share rated poor than the national {formatPct(national.poorPct)}.
            </>,
            <>
              The three worst states are {states.slice(0, 3).map((s) => `${s.stateName} (${formatPct(s.poorPct)})`).join(', ')}.
            </>,
            <>
              The three best are {states.slice(-3).reverse().map((s) => `${s.stateName} (${formatPct(s.poorPct)})`).join(', ')}.
            </>,
            <>
              Among territories, the U.S. Virgin Islands rate <Fig>{formatPct(ranked.find((s) => s.state === 'VI')?.poorPct ?? 0)}</Fig> poor, on only {ranked.find((s) => s.state === 'VI')?.total ?? 0} bridges.
            </>,
          ]}
        />
      </Band>

      <Band title="More rankings">
        <p className="m-0 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/worst-condition-bridges">Worst condition bridges</TextLink>
          <TextLink href="/longest-bridges">Longest bridges</TextLink>
          <TextLink href="/longest-span-bridges">Longest spans</TextLink>
          <TextLink href="/most-trafficked-bridges">Most trafficked</TextLink>
          <TextLink href="/oldest-bridges">Oldest bridges</TextLink>
          <TextLink href="/historic-bridges">Historic bridges</TextLink>
        </p>
      </Band>

      <TitleBlock drawing="U.S. states by bridges rated poor" sheet={ranked.length} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}
