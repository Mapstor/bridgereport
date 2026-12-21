import Link from '@/components/Link';
import type { Metadata } from 'next';
import { getWorstConditionStats, getBridgeRanking, getBridgeRankingPaginated, getNational, formatNumber } from '@/lib/data';
import type { RankingBridge } from '@/types';
import { getInkMap } from '@/lib/inkmap';
import RankingJsonLd from '@/components/RankingJsonLd';
import DataSourceFooter from '@/components/DataSourceFooter';
import PaginatedRankingTable from '@/components/PaginatedRankingTable';
import InkMap, { type InkMark } from '@/components/look/InkMap';
import Counter from '@/components/look/Counter';
import StateBars from '@/components/look/StateBars';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass } from '@/components/look/Sheet';

const URL = 'https://www.bridgereport.org/worst-condition-bridges';

function facts() {
  const stats = getWorstConditionStats();
  const sum = (xs: number[] | undefined, upTo: number) => (xs ?? []).slice(0, upTo + 1).reduce((a, b) => a + b, 0);
  return {
    stats,
    crit: stats.rating0 + stats.rating1 + stats.rating2,
    closedCrit: sum(stats.closed, 2),
    tempCrit: sum(stats.temporary, 2),
    carryCrit: sum(stats.carrying, 2),
  };
}

export function generateMetadata(): Metadata {
  const { stats, carryCrit } = facts();
  const total = formatNumber(stats.total);
  return {
    title: { absolute: 'Worst Condition Bridges in America: Every Bridge Rated 0–3' },
    description: `The ${total} US highway bridges rated 3 or lower on the federal 0–9 condition scale: serious, critical, imminent failure or failed. Most rated 0–2 are closed; ${formatNumber(carryCrit)} still carry traffic.`,
    alternates: { canonical: URL },
    openGraph: {
      title: 'Worst Condition Bridges in America',
      description: `The ${total} US highway bridges rated 0–3 on the federal condition scale, mapped and listed.`,
      type: 'website',
      url: URL,
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Worst condition bridges in America - BridgeReport.org' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Worst Condition Bridges in America',
      description: `The ${total} US highway bridges rated 0–3 on the federal condition scale.`,
      images: ['/og-image.png'],
    },
  };
}

const WORDS: Record<number, string> = { 0: 'Failed', 1: '"Imminent" failure', 2: 'Critical', 3: 'Serious' };
// NBI item 41, open, posted or closed
const STATUS: Record<string, string> = { K: 'Closed', E: 'Temporary bridge', D: 'Open, shored', P: 'Load-posted', R: 'Restricted', A: 'Open', B: 'Open', G: 'Not yet open' };
const carrying = (b: RankingBridge) => !!b.status && 'ABDPR'.includes(b.status);

export default function WorstConditionBridgesPage() {
  const { stats, crit, closedCrit, tempCrit, carryCrit } = facts();
  const national = getNational();
  const all = getBridgeRanking('worst_condition');
  const { bridges: initialBridges, total: initialTotal } = getBridgeRankingPaginated('worst_condition', 50);
  const { total, rating0, rating1, rating2, rating3 } = stats;
  const href = (b: { state: string; id: string }) => `/bridge/${b.state.toLowerCase()}/${encodeURIComponent(b.id)}`;

  const map = getInkMap('US');
  const marks: InkMark[] = map
    ? all
        .filter((b) => (b.lowestRating ?? 3) <= 2 && carrying(b) && b.lat != null && b.lon != null)
        .map((b) => {
          const [x, y] = map.project(b.lon as number, b.lat as number);
          return { key: b.id, x, y, href: href(b), title: `${b.facilityCarried} over ${b.featuresIntersected}, ${b.stateName}: rated ${b.lowestRating} (${WORDS[b.lowestRating ?? 3] ?? ''})`, r: 4.5, fill: '#17212b' };
        })
        .filter((m) => m.x >= 0 && m.y >= 0 && m.x <= map.w && m.y <= map.h)
    : [];
  const failed = all.filter((b) => b.lowestRating === 0).slice(0, 25);
  const stateName: Record<string, string> = {};
  for (const b of all) stateName[b.state] = b.stateName;
  const stateCounts = Object.entries(all.reduce<Record<string, number>>((acc, b) => ((acc[b.state] = (acc[b.state] ?? 0) + 1), acc), {})).sort((a, b) => b[1] - a[1]);
  const busy = all.filter((b) => carrying(b) && (b.adt ?? 0) >= 10000).length;
  const breadcrumbItems = [{ label: 'Home', href: '/' }, { label: 'Worst Condition Bridges' }];

  return (
    <>
      <RankingJsonLd
        headline="Worst Condition Bridges in America"
        description={`The ${formatNumber(total)} US highway bridges rated 0–3 on the federal condition scale.`}
        canonicalUrl={URL}
        items={all}
        listName="Worst Condition Bridges in America"
        measured={['Lowest condition rating', 'Operating status', 'Average daily traffic', 'Year built', 'Location']}
        listDescription={`${formatNumber(total)} US highway bridges with the lowest condition ratings`}
        itemListOrder="Ascending"
        breadcrumbItems={breadcrumbItems}
      />

      <PageHead
        crumbs={breadcrumbItems}
        title={
          <>
            {formatNumber(total)} bridges in the United States are rated 3 or lower. {formatNumber(rating0)} of them are rated 0, failed.
          </>
        }
        lede={
          <p className="m-0">
            Across the whole 2025 National Bridge Inventory, these are the bridges whose deck, superstructure, substructure or culvert scored serious (3),
            critical (2), “imminent” failure (1) or failed (0) at the last inspection. Of the {formatNumber(crit)} rated 0–2, {formatNumber(closedCrit)} are
            closed and {formatNumber(tempCrit)} have a temporary bridge carrying their traffic. The black dots are the {formatNumber(carryCrit)} still carrying
            traffic; the red pencil inks in all {national ? formatNumber(national.poor) : ''} bridges rated poor.
          </p>
        }
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
          <Counter value={total} name="worstUs" duration={2.4} className="text-[56px] leading-none text-pencil md:text-[88px]" label={`${formatNumber(total)} bridges rated 0 to 3`} />
          <span className="text-[24px] text-pencil md:text-[32px]">rated 0–3</span>
        </div>
        {map && (
          <figure className="m-0 flex flex-col gap-3">
            <InkMap map={map} priority marks={marks} alt={`Map of the contiguous United States with every mapped bridge as a dot; bridges rated poor are red and the ${marks.length} rated 0–2 that still carry traffic are black`} />
            <figcaption className="text-[15px] text-ink-2">Black dots: bridges rated 0–2 still carrying traffic; select one to open its record.</figcaption>
          </figure>
        )}
      </PageHead>

      <Band title="By rating">
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={tableClass} style={{ minWidth: 640 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '10%' }}>Rating</th>
                <th scope="col" style={{ width: '26%' }}>Coding guide&apos;s word</th>
                <th scope="col" style={{ width: '14%', textAlign: 'right' }}>Bridges</th>
                <th scope="col" style={{ width: '14%', textAlign: 'right' }}>Closed</th>
                <th scope="col" style={{ width: '18%', textAlign: 'right' }}>Temporary bridge</th>
                <th scope="col" style={{ width: '18%', textAlign: 'right' }}>Carrying traffic</th>
              </tr>
            </thead>
            <tbody>
              {[
                [0, rating0],
                [1, rating1],
                [2, rating2],
                [3, rating3],
              ].map(([r, n]) => (
                <tr key={r}>
                  <td style={{ fontWeight: 700, color: '#c62828' }}>{r}</td>
                  <th scope="row" style={{ fontWeight: 600 }}>{WORDS[r]}</th>
                  <td style={{ textAlign: 'right' }}>{formatNumber(n)}</td>
                  <td style={{ textAlign: 'right' }}>{formatNumber(stats.closed?.[r] ?? 0)}</td>
                  <td style={{ textAlign: 'right' }}>{formatNumber(stats.temporary?.[r] ?? 0)}</td>
                  <td style={{ textAlign: 'right' }}>{formatNumber(stats.carrying?.[r] ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      {failed.length > 0 && (
        <Band
          title="Rated 0, failed: the highest traffic counts"
          lede={
            <p className="m-0">
              A 0 means the element is out of service and beyond corrective action, according to the federal coding guide. {formatNumber(stats.closed?.[0] ?? 0)} of
              the {formatNumber(rating0)} are closed and {formatNumber(stats.temporary?.[0] ?? 0)} have a temporary bridge carrying their traffic; the count is the
              last one filed.
            </p>
          }
        >
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={tableClass} style={{ minWidth: 860 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '40%' }}>Bridge</th>
                  <th scope="col" style={{ width: '14%' }}>State</th>
                  <th scope="col" style={{ width: '16%' }}>Status</th>
                  <th scope="col" style={{ width: '8%', textAlign: 'right' }}>Built</th>
                  <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Length</th>
                  <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Vehicles a day</th>
                </tr>
              </thead>
              <tbody>
                {failed.map((b) => (
                  <tr key={b.id}>
                    <th scope="row" style={{ fontWeight: 600 }}>
                      <Link href={href(b)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                        {b.facilityCarried}
                        <span className="font-normal text-ink-2"> over {b.featuresIntersected}</span>
                      </Link>
                    </th>
                    <td>{b.stateName}</td>
                    <td>{b.status ? STATUS[b.status] ?? b.status : '—'}</td>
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

      <section className="border-t-2 border-ink">
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-10 px-6 py-10 md:grid-cols-2">
          <div className="flex flex-col gap-4">
            <h2 className="m-0 font-cond text-[30px] font-bold">Which states hold them</h2>
            <StateBars bars={stateCounts.slice(0, 6).map(([st, c], i) => ({ name: stateName[st], href: `/worst-bridges/${st.toLowerCase()}`, count: c, highlight: i === 0 }))} />
          </div>
          <div className="flex flex-col gap-4">
            <h2 className="m-0 font-cond text-[30px] font-bold">General notes</h2>
            <Notes
              items={[
                <>
                  <Fig>{formatNumber(busy)}</Fig> of those still carrying traffic carry 10,000 or more vehicles a day.
                </>,
                <>
                  A low rating describes condition. A bridge that cannot carry legal loads must be load-posted or closed under the inspection standards.
                </>,
              ]}
            />
          </div>
        </div>
      </section>

      <Band title={`All ${formatNumber(total)} records`} lede={<p className="m-0">Lowest rating first, as filed. Search by road, crossing, place or state.</p>}>
        <PaginatedRankingTable rankingType="worst_condition" valueColumn="lowestRating" valueLabel="Rating" formatType="rating" showDescription={true} descriptionType="condition" initialBridges={initialBridges} initialTotal={initialTotal} />
      </Band>

      <Band title="What this list covers">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            Every bridge in the inventory rated 0–3 is listed, whatever its length. Status comes from the inventory&apos;s open, posted or closed field:
            closed; closed with a temporary bridge carrying its traffic; open on temporary shoring; posted for load; or open. Each state&apos;s worst-bridges
            page lists every bridge rated poor there.
          </p>
          <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
            <TextLink href="/rankings">States ranked</TextLink>
            <TextLink href="/methodology">How the ratings work</TextLink>
            <TextLink href="/bridges-near-me">Bridges near me</TextLink>
          </p>
        </div>
      </Band>

      <TitleBlock drawing="Bridges rated 0–3, U.S." sheet={formatNumber(total)} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}
