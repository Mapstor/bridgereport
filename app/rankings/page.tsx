import { readFileSync } from 'fs';
import { join } from 'path';
import type { Metadata } from 'next';
import { getStateRanking, getNational, stateNameMap, formatNumber, formatPct } from '@/lib/data';
import { getUsMap, statePaths } from '@/lib/albers';
import { CONTENT_LASTMOD } from '@/lib/lastmod';
import { pageMeta } from '@/lib/page-meta';
import { SITE } from '@/lib/urls';
import Choropleth, { COUNT_BINS, type ChoroRegion } from '@/components/look/Choropleth';
import Questions from '@/components/look/Questions';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink } from '@/components/look/Sheet';
import StatesTable, { type StateLine } from '@/components/StatesTable';
import DataSourceFooter from '@/components/DataSourceFooter';

const url = `${SITE}/rankings`;
const TERRITORIES = new Set(['PR', 'GU', 'VI', 'AS', 'MP']);

function counts() {
  const names = stateNameMap();
  const pop = JSON.parse(readFileSync(join(process.cwd(), 'data', 'meta', 'state-population.json'), 'utf-8')) as Record<string, number>;
  return getStateRanking('worst_states')
    .map((s) => ({ ...s, name: names[s.state] ?? s.stateName, per10k: pop[s.state] ? (s.total / pop[s.state]) * 10000 : null }))
    .sort((a, b) => b.total - a.total);
}

export function generateMetadata(): Metadata {
  const [a, b] = counts();
  return pageMeta({
    title: 'Number of Bridges by State: Which State Has the Most?',
    description: `${a.name} has the most bridges, ${formatNumber(a.total)}, then ${b.name} with ${formatNumber(b.total)}. Highway bridges in every state, per person, by condition and by age.`,
    url,
  });
}

export default function RankingsPage() {
  const national = getNational();
  const all = counts();
  if (!national || !all.length) return <p className="p-10 text-ink-2">The state counts could not be loaded.</p>;
  const states = all.filter((s) => !TERRITORIES.has(s.state));
  const [first, second, third] = states;
  const fewest = states.filter((s) => s.state !== 'DC').at(-1)!;
  const per = [...states].filter((s) => s.per10k).sort((a, b) => (b.per10k ?? 0) - (a.per10k ?? 0));
  const worst = [...states].sort((a, b) => b.poorPct - a.poorPct);
  const mostPoor = [...states].sort((a, b) => b.poor - a.poor)[0];
  const above = states.filter((s) => s.poorPct > national.poorPct).length;
  const top5 = states.slice(0, 5).reduce((n, s) => n + s.total, 0);
  const rows: StateLine[] = all.map((s) => [s.state, s.name, s.total, s.per10k ? Math.round(s.per10k * 10) / 10 : null, s.poorPct, s.goodPct, s.avgYearBuilt, s.avgAdt]);

  const usMap = getUsMap();
  const byName = new Map(states.map((s, i) => [s.stateName, { s, i }]));
  const regions: ChoroRegion[] = statePaths(usMap.project, 0.7, (n) => byName.has(n) && !['Alaska', 'Hawaii'].includes(n)).map((r) => {
    const { s, i } = byName.get(r.name)!;
    return { key: s.state, d: r.d, href: `/state/${s.state.toLowerCase()}`, title: `${s.name}: ${formatNumber(s.total)} bridges, ${formatPct(s.poorPct)} rated poor`, value: s.total, order: i };
  });
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Bridges by state' }];

  const faq: [string, string][] = [
    ['Which state has the most bridges?', `${first.name}, with ${formatNumber(first.total)} highway bridges in the 2025 National Bridge Inventory. ${second.name} has ${formatNumber(second.total)} and ${third.name} ${formatNumber(third.total)}.`],
    ['How many bridges are in the United States?', `${formatNumber(national.total)} highway bridges and large culverts longer than 20 feet, counting the 50 states, Washington, D.C., Puerto Rico and the territories. Railroad bridges, footbridges and shorter crossings are not included.`],
    ['Which state has the fewest bridges?', `${fewest.name}, with ${formatNumber(fewest.total)}. Washington, D.C., has ${formatNumber(states.find((s) => s.state === 'DC')?.total ?? 0)}.`],
    ['Which state has the most bridges per person?', `${per[0].name}: ${per[0].per10k?.toFixed(1)} for every 10,000 residents, ahead of ${per[1].name} at ${per[1].per10k?.toFixed(1)}. ${per[per.length - 1].name} has the fewest, ${per[per.length - 1].per10k?.toFixed(1)}.`],
    ['Which state has the worst bridges?', `${worst[0].name} has the largest share rated poor, ${formatPct(worst[0].poorPct)}. ${mostPoor.name} has the most by number, ${formatNumber(mostPoor.poor)}. Nationally ${formatPct(national.poorPct)} are poor.`],
  ];
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${url}#page`, name: 'Number of bridges by state', url, dateModified: CONTENT_LASTMOD, inLanguage: 'en-US', isPartOf: { '@id': `${SITE}/#website` }, author: { '@id': `${SITE}/#author` }, publisher: { '@id': `${SITE}/#organization` } },
      {
        '@type': 'Dataset',
        name: 'Highway bridges by US state, 2025',
        description: 'Number of highway bridges in every US state and territory with bridges per 10,000 residents, share rated poor and good, average year built and average daily traffic, from the 2025 National Bridge Inventory.',
        url,
        dateModified: CONTENT_LASTMOD,
        temporalCoverage: '2025',
        spatialCoverage: { '@type': 'Place', name: 'United States' },
        variableMeasured: ['Number of bridges', 'Bridges per 10,000 residents', 'Share rated poor', 'Share rated good', 'Average year built', 'Average daily traffic'],
        isAccessibleForFree: true,
        license: 'https://www.usa.gov/government-works',
        creator: { '@id': `${SITE}/#organization` },
        isBasedOn: 'https://www.fhwa.dot.gov/bridge/nbi.cfm',
      },
      {
        '@type': 'ItemList',
        name: 'US states by number of bridges',
        numberOfItems: all.length,
        itemListOrder: 'https://schema.org/ItemListOrderDescending',
        itemListElement: all.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: `${SITE}/state/${s.state.toLowerCase()}` })),
      },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, ...(c.href ? { item: SITE + c.href } : {}) })) },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />
      <PageHead
        crumbs={crumbs}
        title={
          <>
            {first.name} has more bridges than any other state: {formatNumber(first.total)}.
          </>
        }
        lede={
          <p className="m-0">
            {second.name} is second with {formatNumber(second.total)} and {third.name} third with {formatNumber(third.total)}. The five largest hold {Math.round((top5 / national.total) * 100)}% of the
            country&apos;s {formatNumber(national.total)} highway bridges. Per person the order turns over: {per[0].name} has {per[0].per10k?.toFixed(0)} bridges for every 10,000 people, {first.name}{' '}
            {first.per10k?.toFixed(0)}.
          </p>
        }
      >
        <Choropleth width={usMap.width} height={usMap.height} regions={regions} bins={COUNT_BINS} legend="Highway bridges" label="Map of the contiguous United States with each state shaded by its number of highway bridges" />
        <p className="m-0 text-[15px] text-ink-2">
          Select a state for its bridges. <TextLink href="/state/ak">Alaska</TextLink>, <TextLink href="/state/hi">Hawaii</TextLink> and the territories are in the table below.
        </p>
      </PageHead>

      <Band
        id="table"
        title="Number of bridges in every state"
        lede={<p className="m-0">Highway bridges and large culverts over 20 feet long, from the 2025 National Bridge Inventory. Select a heading to sort by it. Red: a larger share rated poor than the national {formatPct(national.poorPct)}.</p>}
      >
        <StatesTable rows={rows} poor={national.poorPct} />
      </Band>

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              <Fig>{above}</Fig> of the 50 states and D.C. have a larger share rated poor than the national {formatPct(national.poorPct)}. The highest are {worst.slice(0, 3).map((s) => `${s.name} (${formatPct(s.poorPct)})`).join(', ')}.
            </>,
            <>The lowest shares rated poor are in {worst.slice(-3).reverse().map((s) => `${s.name} (${formatPct(s.poorPct)})`).join(', ')}.</>,
            <>
              Culverts count as bridges once they are more than 20 feet long along the road. They are <Fig>{Math.round((((national.designTypes as Record<string, number>).Culvert ?? 0) / national.total) * 100)}%</Fig> of the inventory.
            </>,
            <>Residents are Census Bureau estimates for July 1, 2025.</>,
          ]}
        />
      </Band>

      <Questions title="Questions about bridges by state" faq={faq}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/longest-bridges#by-state">Longest bridge in every state</TextLink>
          <TextLink href="/oldest-bridges#by-state">Oldest bridge in every state</TextLink>
          <TextLink href="/worst-condition-bridges#by-state">Worst bridges by state</TextLink>
          <TextLink href="/covered-bridges">Covered bridges by state</TextLink>
          <TextLink href="/cities-with-the-most-bridges">Cities with the most bridges</TextLink>
          <TextLink href="/us-bridge-statistics">US bridge statistics</TextLink>
          <TextLink href="/historic-bridges#by-state">Historic bridges by state</TextLink>
        </p>
      </Questions>

      <TitleBlock drawing="U.S. bridges by state" sheet={formatNumber(national.total)} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}
