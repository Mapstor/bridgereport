import type { Metadata } from 'next';
import { getBridgeRanking, getNational, getRankingsMeta, getCountyName, stateNameMap, formatNumber } from '@/lib/data';
import { getRecord } from '@/lib/records';
import { getUsMap } from '@/lib/albers';
import RankingJsonLd from '@/components/RankingJsonLd';
import RecordList from '@/components/RecordList';
import EveryState from '@/components/look/EveryState';
import Questions from '@/components/look/Questions';
import DataSourceFooter from '@/components/DataSourceFooter';
import { pageMeta } from '@/lib/page-meta';
import { recordRows, recordTitle } from '@/lib/record-rows';
import { builtOf, designText } from '@/lib/codes';
import { commonName } from '@/lib/names';
import { labels, underName } from '@/lib/labels';
import { everyState } from '@/lib/state-lists';
import { bridgePath } from '@/lib/urls';
import Timeline, { type TimelineDot } from '@/components/look/Timeline';
import DotMap, { type MapDot } from '@/components/look/DotMap';
import StateBars from '@/components/look/StateBars';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass, hide } from '@/components/look/Sheet';
import { LineBars } from '@/components/look/Ratings';
import s from '@/components/look/look.module.css';
import type { RankingBridge } from '@/types';
import { PIC } from '@/lib/pictures';

const URL = 'https://www.bridgereport.org/oldest-bridges';

export function generateMetadata(): Metadata {
  const b = getBridgeRanking('oldest_bridges');
  return pageMeta({
    title: 'Oldest Bridges in America: The 500 Oldest in the US',
    description: `The oldest bridge in the US is Philadelphia's Frankford Avenue Bridge, built in 1697. See the ${b.length} oldest by year, and the oldest bridge in every state.`,
    url: URL,
    picture: PIC.oldest,
  });
}

const href = (b: { id: string }) => bridgePath(b.id);

export default function OldestBridgesPage() {
  const bridges = getBridgeRanking('oldest_bridges');
  const N = bridges.length;
  const nameOf = (b: RankingBridge) => recordTitle(b);
  const filedAs = (b: RankingBridge) => {
    const { road, over } = labels(b.id, b.facilityCarried, b.featuresIntersected);
    return underName(recordTitle(b), road, over);
  };
  const sorted = [...bridges].filter((b) => b.yearBuilt).sort((a, b) => (a.yearBuilt ?? 0) - (b.yearBuilt ?? 0));
  const seen = new Set<string>();
  const ten = sorted
    .filter((b) => {
      const k = commonName(b.id) ?? b.id;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 10);
  const [a, b] = ten;
  const last = sorted[sorted.length - 1];
  const pre1800 = sorted.filter((x) => (x.yearBuilt ?? 0) < 1800).length;
  const meta = getRankingsMeta();
  const county = getCountyName(a.state, a.countyFips);
  const from = Math.floor((a.yearBuilt ?? 1840) / 10) * 10;
  const to = Math.ceil(((last?.yearBuilt ?? 1930) + 1) / 10) * 10;
  const dots: TimelineDot[] = sorted.map((x) => ({ key: x.id, year: x.yearBuilt as number, href: href(x), title: `${nameOf(x)}, ${x.stateName}, built ${x.yearBuilt}`, red: (x.yearBuilt ?? 0) < 1800 }));
  const count = (key: (x: RankingBridge) => string) =>
    Object.entries(bridges.reduce<Record<string, number>>((acc, x) => ((acc[key(x)] = (acc[key(x)] ?? 0) + 1), acc), {})).sort((p, q) => q[1] - p[1]);
  const materials = count((x) => (x.materialName ? builtOf(x.materialName).replace(' or aluminum', '') : 'Not recorded'));
  const stateCounts = count((x) => x.state);
  const stateName: Record<string, string> = {};
  for (const x of bridges) stateName[x.state] = x.stateName;
  const poor = bridges.filter((x) => x.conditionCategory === 'poor').length;
  const onRegister = new Set(getBridgeRanking('historic_bridges').map((x) => x.id));
  const register = bridges.filter((x) => onRegister.has(x.id)).length;

  const usMap = getUsMap();
  const off = new Set(['AK', 'HI', 'PR', 'GU', 'VI']);
  const mapDots: MapDot[] = sorted
    .map((x, i) => ({ x, i }))
    .filter(({ x }) => x.lat != null && x.lon != null && !off.has(x.state))
    .map(({ x, i }) => {
      const [px, py] = usMap.project(x.lon as number, x.lat as number);
      return { key: x.id, href: href(x), title: `${nameOf(x)}, ${x.stateName}, built ${x.yearBuilt}`, x: px, y: py, r: 3.2, highlight: (x.yearBuilt ?? 0) < 1800, enter: (i / sorted.length) * 70 };
    })
    .reverse();
  const breadcrumbItems = [{ label: 'Home', href: '/' }, { label: 'Oldest bridges' }];

  const first = getRecord(a.id);
  const covered = sorted.find((x) => x.materialName === 'Wood or Timber' && /Truss|Arch/.test(x.designTypeName ?? ''));
  const susp = sorted.filter((x) => x.designTypeName === 'Suspension');
  const hung = [...new Map(susp.map((x) => [nameOf(x), x])).values()];
  const national = getNational();
  const faq: [string, string][] = [
    [
      'What is the oldest bridge in the United States?',
      `The ${nameOf(a)} over Pennypack Creek in Philadelphia, filed as built in ${a.yearBuilt}. The stone arch bridge is ${a.lengthFt ? `${formatNumber(Math.round(a.lengthFt))} feet long and ` : ''}still open${first?.adt ? `, carrying ${formatNumber(first.adt)} vehicles a day` : ''}.`,
    ],
    ['What is the second oldest bridge?', `The ${nameOf(b)} in Ipswich, Massachusetts, built in ${b.yearBuilt}, another stone arch. ${pre1800} highway bridges in the inventory were built before 1800.`],
    ...(covered ? [['What is the oldest covered bridge still carrying cars?', `In the inventory, the ${nameOf(covered)} in ${covered.stateName}, filed as built in ${covered.yearBuilt}. Covered bridges kept only for walkers are not in it.`] as [string, string]] : []),
    ...(hung.length > 1 ? [['What is the oldest suspension bridge in the United States?', `${nameOf(hung[0])} between Pennsylvania and New York, finished in ${hung[0].yearBuilt} to carry canal boats and now a road. The ${nameOf(hung[1])} in West Virginia followed in ${hung[1].yearBuilt}.`] as [string, string]] : []),
    ...(national ? [['How old is the average US bridge?', `The average year built is ${national.avgYearBuilt}. Of ${formatNumber(national.total)} highway bridges, ${formatNumber((national.ageDistribution as Record<string, number>)['80+ years'])} are more than 80 years old.`] as [string, string]] : []),
  ];
  const cond = (c: string | null) => (c ? c[0].toUpperCase() + c.slice(1) : '—');

  return (
    <>
      <RankingJsonLd
        headline="Oldest Bridges in America"
        description={`The ${N} oldest US highway bridges in the National Bridge Inventory, by year built.`}
        canonicalUrl={URL}
        picture={PIC.oldest}
        items={sorted}
        listName="Oldest highway bridges in the United States"
        measured={['Year built', 'Material', 'Structure length', 'Condition rating', 'Location']}
        listDescription={`${N} oldest US highway bridges`}
        itemListOrder="Ascending"
        breadcrumbItems={breadcrumbItems}
        faq={faq}
      />

      <PageHead
        crumbs={breadcrumbItems}
        title={
          <>
            The oldest bridge in America&apos;s highway inventory is the {nameOf(a).replace(/^the /i, '')}, built in {a.yearBuilt}.
          </>
        }
        lede={
          <p className="m-0">
            It stands in {county ? `${county}, ` : ''}
            {a.stateName}; next comes the {nameOf(b).replace(/^the /i, '')} in {b.stateName} ({b.yearBuilt}). This list ranks every bridge in the 2025
            National Bridge Inventory by its year built, whatever its length. {pre1800} of the {N} oldest
            were built before 1800; the list reaches {last.yearBuilt} before it fills up.
          </p>
        }
      >
        <Timeline bin={10} dots={dots} from={from} to={to} label={{ year: a.yearBuilt as number, text: `${nameOf(a)}, ${a.yearBuilt}` }} />
        <p className="m-0 text-[15px] text-ink-2">One dot per record, stacked by decade built. Red: built before 1800. Select a dot to open its record.</p>
      </PageHead>

      <Band title="The ten oldest">
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${tableClass} ${hide(4, 5, 6)}`} style={{ minWidth: 820 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '8%' }}>Built</th>
                <th scope="col" style={{ width: '42%' }}>Bridge</th>
                <th scope="col" style={{ width: '16%' }}>State</th>
                <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Length</th>
                <th scope="col" style={{ width: '12%' }}>Design</th>
                <th scope="col" style={{ width: '10%' }}>Condition</th>
              </tr>
            </thead>
            <tbody>
              {ten.map((x) => (
                <tr key={x.id}>
                  <td style={{ fontWeight: 700 }}>{x.yearBuilt}</td>
                  <th scope="row" style={{ fontWeight: 600 }}>
                    <a href={href(x)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                      {nameOf(x)}
                    </a>
                    {commonName(x.id) && filedAs(x) && <span className="block text-[14px] font-normal text-ink-3">{filedAs(x)}</span>}
                  </th>
                  <td>{x.stateName}</td>
                  <td style={{ textAlign: 'right' }}>{x.lengthFt ? `${formatNumber(Math.round(x.lengthFt))} ft` : '—'}</td>
                  <td>{designText(x.designTypeName) ?? '—'}</td>
                  <td style={x.conditionCategory === 'poor' ? { color: '#c62828', fontWeight: 600 } : undefined}>{cond(x.conditionCategory)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <section className="border-t-2 border-ink">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-1.5 px-6 pb-2 pt-10">
          <h2 className="m-0 font-cond text-[30px] font-bold md:text-[36px]">Where they stand</h2>
          <p className="m-0 max-w-[820px] text-lg leading-normal text-ink-2">Red dots were built before 1800. Select one to open its record.</p>
        </div>
        <figure className={`${s.map} mx-auto max-w-[1180px] px-6 pt-2`}>
          <DotMap width={usMap.width} height={usMap.height} statesPath={usMap.statesPath} dots={mapDots} ariaLabel={`Map of the contiguous United States with ${mapDots.length} of the oldest bridges as dots`} />
          <figcaption className="pb-2 pt-2.5 text-[15px] text-ink-2">{N - mapDots.length} records without coordinates or outside the contiguous states are not drawn.</figcaption>
        </figure>
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 items-start gap-10 px-6 pb-11 pt-7 md:grid-cols-2">
          <div className="flex flex-col gap-3.5">
            <h3 className="m-0 font-cond text-[28px] font-bold">What they are built of</h3>
            <LineBars rows={materials.slice(0, 6).map(([k, v]) => ({ label: k, value: v }))} />
          </div>
          <div className="flex flex-col gap-3.5">
            <h3 className="m-0 font-cond text-[28px] font-bold">Which states hold them</h3>
            <StateBars bars={stateCounts.slice(0, 6).map(([st, c], i) => ({ name: stateName[st], href: `/state/${st.toLowerCase()}`, count: c, highlight: i === 0 }))} />
          </div>
        </div>
      </section>

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              <Fig>{pre1800}</Fig> of the {N} were built before 1800{sorted.filter((x) => (x.yearBuilt ?? 0) < 1800).every((x) => x.materialName === 'Masonry') ? ', all of them stone arches' : ''}.
            </>,
            <>
              <Fig>{register}</Fig> are listed on the National Register of Historic Places; see <TextLink href="/historic-bridges">historic bridges</TextLink>.
            </>,
            <>
              {materials[0][0]} is the most common material, on <Fig>{materials[0][1]}</Fig> of them.
            </>,
            <>
              <Fig>{poor}</Fig> were rated poor at their last inspection.
            </>,
          ]}
        />
      </Band>

      <Band id="by-state" title="The oldest bridge in every state" lede={<p className="m-0">Of the highway bridges still in the federal inventory. Select a bridge for its record, or a state for all of its bridges.</p>}>
        <EveryState
          bridge="Oldest bridge"
          value="Built"
          rows={everyState(stateNameMap()).map((x) => {
            const o = x.lists.oldest[0];
            return { name: x.name, href: `/state/${x.st.toLowerCase()}`, id: o.id, title: o.title, under: o.where ?? undefined, value: String(o.year) };
          })}
        />
      </Band>

      <Band id="list" title={`The ${N} oldest bridges in the US`} lede={<p className="m-0">Oldest first, by the year each state files. A rating of 4 or lower is poor.</p>}>
        <RecordList rows={recordRows(sorted, (x) => String(x.yearBuilt))} valueLabel="Built" stateNames={stateNameMap()} />
      </Band>

      <Band title="What this list covers">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            The year is the inventory&apos;s year built; a bridge rebuilt later keeps its original year and records the rebuild separately. Every bridge in
            the inventory is ranked, whatever its length. Footbridges and railroad bridges are not in it.
          </p>
          {meta && (
            <p className="m-0">
              Two kinds of record are left out. {meta.oldest_dropped} give a year before their material was used for bridges here: steel or concrete before
              1870, prestressed concrete before 1940. And {meta.oldest_round} give exactly 1800 or 1850 with nothing else behind the date, neither a name nor a
              National Register listing. Round years are how an unknown date gets filed: {meta.year_counts['1850']} bridges say 1850, {meta.year_counts['1851']} say
              1851, and {formatNumber(meta.year_counts['1900'])} say 1900.
            </p>
          )}
          <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
            <TextLink href="/historic-bridges">Historic bridges</TextLink>
            <TextLink href="/covered-bridges">Covered bridges</TextLink>
            <TextLink href="/longest-bridges">Longest bridges</TextLink>
            <TextLink href="/famous-bridges">Famous bridges</TextLink>
          </p>
        </div>
      </Band>

      <Questions title="Questions about old bridges" faq={faq} />

      <TitleBlock drawing="Oldest bridges, U.S." sheet={N} scale="As shown" />
      <DataSourceFooter />
    </>
  );
}
