import type { Metadata } from 'next';
import { adtHolds, getWorstConditionStats, getBridgeRanking, getNational, getState, stateNameMap, formatNumber, formatPct } from '@/lib/data';
import { pageMeta } from '@/lib/page-meta';
import { recordRef, recordRows, recordTitle } from '@/lib/record-rows';
import { bridgePath } from '@/lib/urls';
import type { RankingBridge } from '@/types';
import { getInkMap } from '@/lib/inkmap';
import RankingJsonLd from '@/components/RankingJsonLd';
import DataSourceFooter from '@/components/DataSourceFooter';
import RecordList from '@/components/RecordList';
import Questions from '@/components/look/Questions';
import InkMap, { type InkMark } from '@/components/look/InkMap';
import Counter from '@/components/look/Counter';
import StateBars from '@/components/look/StateBars';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass, hide } from '@/components/look/Sheet';
import { PIC } from '@/lib/pictures';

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
  return pageMeta({
    title: 'Worst Bridges in America: Every US Bridge Rated 0 to 3',
    description: `${total} US highway bridges score 3 or lower on the federal 0–9 scale. ${formatNumber(carryCrit)} rated 0 to 2 still carry traffic. The busiest, on a map and by state.`,
    url: URL,
    picture: PIC.worst,
  });
}

const WORDS: Record<number, string> = { 0: 'Failed', 1: '"Imminent" failure', 2: 'Critical', 3: 'Serious' };
// NBI item 41, open, posted or closed
const STATUS: Record<string, string> = { K: 'Closed', E: 'Temporary bridge', D: 'Open, shored', P: 'Load-posted', R: 'Restricted', A: 'Open', B: 'Open', G: 'Not yet open' };
const carrying = (b: RankingBridge) => !!b.status && 'ABDPR'.includes(b.status);

export default function WorstConditionBridgesPage() {
  const { stats, crit, closedCrit, tempCrit, carryCrit } = facts();
  const national = getNational();
  const all = getBridgeRanking('worst_condition');
  const { total, rating0, rating1, rating2, rating3 } = stats;
  const href = (b: { id: string }) => bridgePath(b.id);

  const map = getInkMap('US');
  const marks: InkMark[] = map
    ? all
        .filter((b) => (b.lowestRating ?? 3) <= 2 && carrying(b) && b.lat != null && b.lon != null)
        .map((b) => {
          const [x, y] = map.project(b.lon as number, b.lat as number);
          return { key: b.id, x, y, href: href(b), title: `${recordTitle(b)}, ${b.stateName}: rated ${b.lowestRating} (${WORDS[b.lowestRating ?? 3] ?? ''})`, r: 4.5, fill: '#17212b' };
        })
        .filter((m) => m.x >= 0 && m.y >= 0 && m.x <= map.w && m.y <= map.h)
    : [];
  const failed = all.filter((b) => b.lowestRating === 0 && adtHolds(b)).slice(0, 15);
  const names = stateNameMap();
  const low = all.reduce<Record<string, number>>((acc, b) => ((acc[b.state] = (acc[b.state] ?? 0) + 1), acc), {});
  const states = Object.keys(names)
    .map((st) => ({ st, name: names[st], d: getState(st), low: low[st] ?? 0 }))
    .filter((x): x is typeof x & { d: NonNullable<typeof x.d> } => !!x.d && x.d.total > 0 && !['VI', 'GU'].includes(x.st))
    .sort((a, b) => b.d.poorPct - a.d.poorPct);
  const stateCounts = [...states].sort((a, b) => b.low - a.low);
  const open = all.filter((b) => (b.lowestRating ?? 9) <= 2 && carrying(b) && adtHolds(b)).sort((a, b) => (b.adt ?? 0) - (a.adt ?? 0));
  const busy = all.filter((b) => carrying(b) && adtHolds(b) && (b.adt ?? 0) >= 10000).length;
  const breadcrumbItems = [{ label: 'Home', href: '/' }, { label: 'Worst bridges' }];
  const most = [...states].sort((a, b) => b.d.poor - a.d.poor)[0];
  const faq: [string, string][] = [
    [
      'What is the worst bridge in America?',
      `By rating, ${formatNumber(rating0)} bridges share the lowest score, 0, and ${formatNumber(stats.closed?.[0] ?? 0)} of those are closed. The busiest one rated 2 or lower and still open is ${recordRef(open[0])} in ${open[0].stateName}, with ${formatNumber(open[0].adt ?? 0)} vehicles a day.`,
    ],
    [
      'What percentage of US bridges are unsafe?',
      `The federal inventory has no "unsafe" label. ${formatPct(national?.poorPct ?? 0)} of bridges, ${formatNumber(national?.poor ?? 0)} of ${formatNumber(national?.total ?? 0)}, are rated poor, which means a main part has deteriorated. A bridge that cannot carry legal loads must be posted with a weight limit or closed.`,
    ],
    ['Which state has the worst bridges?', `By share, ${states[0].name}: ${formatPct(states[0].d.poorPct)} of its bridges are rated poor, ahead of ${states[1].name} at ${formatPct(states[1].d.poorPct)}. By number, ${most.name} has the most, ${formatNumber(most.d.poor)}.`],
    ['What do bridge condition ratings mean?', 'Inspectors score the deck, superstructure, substructure or culvert from 9 (excellent) to 0 (failed). The lowest score sets the category: 7 to 9 is good, 5 or 6 is fair, 4 or lower is poor. This page starts at 3, "serious".'],
  ];

  return (
    <>
      <RankingJsonLd
        headline="Worst Condition Bridges in America"
        description={`The ${formatNumber(total)} US highway bridges rated 0–3 on the federal condition scale.`}
        canonicalUrl={URL}
        picture={PIC.worst}
        items={all}
        listName="Worst Condition Bridges in America"
        measured={['Lowest condition rating', 'Operating status', 'Average daily traffic', 'Year built', 'Location']}
        listDescription={`${formatNumber(total)} US highway bridges with the lowest condition ratings`}
        itemListOrder="Ascending"
        breadcrumbItems={breadcrumbItems}
        faq={faq}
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
          <table className={`${tableClass} ${hide(5)}`} style={{ minWidth: 640 }}>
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
            <table className={`${tableClass} ${hide(3, 4, 5)}`} style={{ minWidth: 860 }}>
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
                      <a href={href(b)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                        {recordTitle(b)}
                      </a>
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
            <h2 className="m-0 font-cond text-[30px] font-bold">States with the most</h2>
            <StateBars bars={stateCounts.slice(0, 6).map((x, i) => ({ name: x.name, href: `/worst-bridges/${x.st.toLowerCase()}`, count: x.low, highlight: i === 0 }))} />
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

      <Band id="list" title="Rated 0 to 2 and still open" lede={<p className="m-0">Critical or worse, yet carrying traffic at the last inspection, most of them under a weight limit. Busiest first.</p>}>
        <RecordList rows={recordRows(open, (b) => formatNumber(b.adt ?? 0))} valueLabel="Vehicles a day" stateNames={names} />
      </Band>

      <Band id="by-state" title="Worst bridges by state" lede={<p className="m-0">By share of bridges rated poor. Each state&apos;s page lists its lowest-rated and busiest poor bridges, by county.</p>}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${tableClass} ${hide(4)}`} style={{ minWidth: 560 }}>
            <thead>
              <tr>
                <th scope="col">State</th>
                <th scope="col" style={{ width: '18%', textAlign: 'right' }}>Rated poor</th>
                <th scope="col" style={{ width: '18%', textAlign: 'right' }}>Share</th>
                <th scope="col" style={{ width: '18%', textAlign: 'right' }}>Rated 0–3</th>
                <th scope="col" style={{ width: '18%', textAlign: 'right' }}>All bridges</th>
              </tr>
            </thead>
            <tbody>
              {states.map((x) => (
                <tr key={x.st}>
                  <th scope="row" style={{ fontWeight: 600 }}>
                    <a href={`/worst-bridges/${x.st.toLowerCase()}`} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                      {x.name}
                    </a>
                  </th>
                  <td style={{ textAlign: 'right' }}>{formatNumber(x.d.poor)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatPct(x.d.poorPct)}</td>
                  <td style={{ textAlign: 'right' }}>{formatNumber(x.low)}</td>
                  <td style={{ textAlign: 'right' }}>{formatNumber(x.d.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
            <TextLink href="/us-bridge-statistics">US bridge statistics</TextLink>
            <TextLink href="/scariest-bridges">Scariest bridges, which is another matter</TextLink>
            <TextLink href="/methodology">How the ratings work</TextLink>
            <TextLink href="/bridges-near-me">Bridges near me</TextLink>
          </p>
        </div>
      </Band>

      <Questions title="Questions about America's worst bridges" faq={faq} />

      <TitleBlock drawing="Bridges rated 0–3, U.S." sheet={formatNumber(total)} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}
