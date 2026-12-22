import type { Metadata } from 'next';
import { getBridgeRanking, getRankingsMeta, stateNameMap, formatNumber } from '@/lib/data';
import { getUsMap } from '@/lib/albers';
import { designText } from '@/lib/codes';
import { pageMeta } from '@/lib/page-meta';
import { recordRows, recordTitle } from '@/lib/record-rows';
import { everyState } from '@/lib/state-lists';
import { SITE, bridgePath } from '@/lib/urls';
import RankingJsonLd from '@/components/RankingJsonLd';
import RecordList from '@/components/RecordList';
import DataSourceFooter from '@/components/DataSourceFooter';
import Timeline, { type TimelineDot } from '@/components/look/Timeline';
import DotMap, { type MapDot } from '@/components/look/DotMap';
import Finder from '@/components/near/Finder';
import Questions from '@/components/look/Questions';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink } from '@/components/look/Sheet';
import { LineBars } from '@/components/look/Ratings';
import s from '@/components/look/look.module.css';
import type { RankingBridge } from '@/types';
import { PIC } from '@/lib/pictures';

const url = `${SITE}/historic-bridges`;

function states() {
  const names = stateNameMap();
  const by = everyState(names)
    .map((x) => ({ ...x, reg: x.lists.register }))
    .sort((a, b) => b.reg.count - a.reg.count || a.name.localeCompare(b.name));
  return { names, by, total: getRankingsMeta()?.historic_total ?? by.reduce((n, x) => n + x.reg.count, 0), eligible: by.reduce((n, x) => n + x.reg.eligible, 0) };
}

export function generateMetadata(): Metadata {
  const { by, total } = states();
  return pageMeta({
    title: 'Historic Bridges in the US: Count and Oldest in Every State',
    description: `${formatNumber(total)} US highway bridges are on the National Register of Historic Places, led by ${by[0].name} with ${by[0].reg.count}. Counts by state, a map and the 500 oldest.`,
    url,
    picture: PIC.historic,
  });
}

/** "are stringer or girder bridges" from an inventory design name */
function designPhrase(d: string) {
  if (/girder/i.test(d)) return 'stringer or girder';
  if (/arch/i.test(d)) return 'arch';
  if (/truss/i.test(d)) return 'truss';
  return d.toLowerCase();
}

export default function HistoricBridgesPage() {
  const { names, by, total, eligible } = states();
  const meta = getRankingsMeta();
  const bridges = getBridgeRanking('historic_bridges');
  const N = bridges.length;
  const sorted = [...bridges].filter((b) => b.yearBuilt).sort((a, b) => (a.yearBuilt ?? 0) - (b.yearBuilt ?? 0));
  const oldest = sorted[0];
  const last = sorted[sorted.length - 1];
  const nameOf = (b: RankingBridge) => recordTitle(b);
  const stoneArch = bridges.filter((b) => b.materialName === 'Masonry' && /Arch/.test(b.designTypeName || '')).length;
  const woodTruss = bridges.filter((b) => b.materialName === 'Wood or Timber' && /Truss/.test(b.designTypeName || '')).length;
  const pre1850 = sorted.filter((b) => (b.yearBuilt ?? 0) < 1850).length;
  const poor = bridges.filter((b) => b.conditionCategory === 'poor').length;
  const from = Math.floor((oldest.yearBuilt ?? 1840) / 10) * 10;
  const to = Math.ceil(((last.yearBuilt ?? 2020) + 1) / 10) * 10;
  const dots: TimelineDot[] = sorted.map((b) => ({ key: b.id, year: b.yearBuilt as number, href: bridgePath(b.id), title: `${nameOf(b)}, ${b.stateName}, built ${b.yearBuilt}`, red: (b.yearBuilt ?? 0) < 1850 }));
  const tally = (key: (b: RankingBridge) => string) => Object.entries(bridges.reduce<Record<string, number>>((acc, b) => ((acc[key(b)] = (acc[key(b)] ?? 0) + 1), acc), {})).sort((a, b) => b[1] - a[1]);
  const designs = tally((b) => b.designTypeName || 'Not recorded');
  const decades = tally((b) => String(Math.floor((b.yearBuilt ?? 0) / 10) * 10));
  const [first, second, third] = by;
  const none = by.filter((x) => x.reg.count <= 1);

  const usMap = getUsMap();
  const off = new Set(['AK', 'HI', 'PR', 'GU', 'VI']);
  const mapDots: MapDot[] = sorted
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => b.lat != null && b.lon != null && !off.has(b.state))
    .map(({ b, i }) => {
      const [x, y] = usMap.project(b.lon as number, b.lat as number);
      return { key: b.id, href: bridgePath(b.id), title: `${nameOf(b)}, ${b.stateName}, built ${b.yearBuilt}`, x, y, r: 3.2, highlight: (b.yearBuilt ?? 0) < 1850, enter: (i / sorted.length) * 70 };
    })
    .reverse();
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Historic bridges' }];

  const faq: [string, string][] = [
    ['Which state has the most historic bridges?', `${first.name}, with ${first.reg.count} highway bridges on the National Register of Historic Places, then ${second.name} with ${second.reg.count} and ${third.name} with ${third.reg.count}.`],
    ['How many bridges are on the National Register of Historic Places?', `${formatNumber(total)} bridges in the 2025 National Bridge Inventory are marked as listed, and ${formatNumber(eligible)} more as eligible. The inventory covers bridges that carry public roads, so listed footbridges and railroad bridges come on top.`],
    ['What makes a bridge historic?', "The Register takes a bridge for its place in history, its design or its engineering, usually once it is 50 years old. Each state's historic preservation office handles nominations."],
    ['What is the oldest bridge on the National Register?', `Among bridges still carrying a road, the ${nameOf(oldest).replace(/^the /i, '')} in Philadelphia, built in ${oldest.yearBuilt}.`],
  ];

  return (
    <>
      <RankingJsonLd
        headline="Historic bridges in the United States, by state"
        description={`${formatNumber(total)} US highway bridges are listed on the National Register of Historic Places: counts by state and the ${N} oldest.`}
        canonicalUrl={url}
        picture={PIC.historic}
        items={sorted}
        listName="The oldest US highway bridges on the National Register of Historic Places"
        measured={['National Register listing', 'Year built', 'Condition rating', 'Location']}
        listDescription={`The ${N} oldest highway bridges on the National Register of Historic Places, with counts of listed bridges by state`}
        itemListOrder="Ascending"
        breadcrumbItems={crumbs}
        faq={faq}
      />

      <PageHead
        crumbs={crumbs}
        title={
          <>
            {formatNumber(total)} US highway bridges are on the National Register of Historic Places. {first.name} has {first.reg.count} of them.
          </>
        }
        lede={
          <p className="m-0">
            {second.name} follows with {second.reg.count} and {third.name} with {third.reg.count}, and {formatNumber(eligible)} more bridges across the country are eligible. The
            oldest is Philadelphia&apos;s {nameOf(oldest).replace(/^the /i, '')}, built in {oldest.yearBuilt}. The {N} oldest are drawn here by decade.
          </p>
        }
      >
        <Timeline bin={10} dots={dots} from={from} to={to} label={{ year: oldest.yearBuilt as number, text: `${nameOf(oldest)}, ${oldest.yearBuilt}` }} />
        <p className="m-0 text-[15px] text-ink-2">One dot per bridge, stacked by decade built. Red: built before 1850. Select a dot to open its record.</p>
      </PageHead>

      <Band
        id="near"
        title="Historic bridges near you"
        lede={<p className="m-0">Type a city or ZIP code for the listed bridges closest to it, with the covered and the best-known ones around.</p>}
      >
        <Finder lead="historic" stateNames={names} />
      </Band>

      <Band
        id="by-state"
        title="Historic bridges by state"
        lede={<p className="m-0">Highway bridges each state marks as listed on the National Register, those it marks as eligible, and the oldest one listed.</p>}
      >
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule} ${s.h3}`} style={{ minWidth: 640 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '22%' }}>State</th>
                <th scope="col" className={s.r} style={{ width: '14%' }}>On the Register</th>
                <th scope="col" className={s.r} style={{ width: '12%' }}>Eligible</th>
                <th scope="col">Oldest one listed</th>
                <th scope="col" className={s.r} style={{ width: '9%' }}>Built</th>
              </tr>
            </thead>
            <tbody>
              {by.map((x) => {
                const o = x.reg.oldest[0];
                return (
                  <tr key={x.st}>
                    <th scope="row">
                      <a href={`/state/${x.st.toLowerCase()}`}>{x.name}</a>
                    </th>
                    <td className={s.r}>{x.reg.count}</td>
                    <td className={s.r}>{x.reg.eligible}</td>
                    <td>
                      {o ? <a href={bridgePath(o.id)}>{o.title}</a> : '—'}
                      {o?.where && <span className={s.under}>{o.where}</span>}
                    </td>
                    <td className={s.r}>{o?.year ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="m-0 max-w-[820px] text-[17px] text-ink-2">
          States fill in this field with different care: {none.map((x) => x.name).join(' and ')} mark {none.length > 1 ? 'one or none' : 'at most one'}, though both have bridges on the Register.
        </p>
      </Band>

      <section className="border-t-2 border-ink">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-1.5 px-6 pb-2 pt-10">
          <h2 className="m-0 font-cond text-[30px] font-bold md:text-[36px]">Where the {N} oldest stand</h2>
          <p className="m-0 max-w-[820px] text-lg leading-normal text-ink-2">Red dots were built before 1850. Select one to open its record.</p>
        </div>
        <figure className={`${s.map} mx-auto max-w-[1180px] px-6 pt-2`}>
          <DotMap width={usMap.width} height={usMap.height} statesPath={usMap.statesPath} dots={mapDots} ariaLabel={`Map of the contiguous United States with ${mapDots.length} of the oldest historic bridges as dots`} />
        </figure>
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 items-start gap-10 px-6 pb-11 pt-7 md:grid-cols-2">
          <div className="flex flex-col gap-3.5">
            <h3 className="m-0 font-cond text-[28px] font-bold">How they are built</h3>
            <LineBars rows={designs.slice(0, 7).map(([k, v]) => ({ label: designText(k) ?? 'Another design', value: v }))} />
          </div>
          <Notes
            items={[
              <>
                <Fig>{woodTruss}</Fig> of the {N} are timber trusses, nearly all of them <TextLink href="/covered-bridges">covered bridges</TextLink>, and <Fig>{stoneArch}</Fig> are stone arches.
              </>,
              <>
                The <Fig>{decades[0][0]}s</Fig> account for {decades[0][1]}, more than any other decade, and <Fig>{pre1850}</Fig> were built before 1850.
              </>,
              <>
                {designPhrase(designs[0][0]).replace(/^./, (c) => c.toUpperCase())} bridges are the most common, <Fig>{designs[0][1]}</Fig> of them.
              </>,
              <>
                <Fig>{poor}</Fig> were rated poor at their last inspection.
              </>,
            ]}
          />
        </div>
      </section>

      <Band id="list" title={`The ${N} oldest historic bridges`} lede={<p className="m-0">Listed on the National Register, oldest first, built from {oldest.yearBuilt} to {last.yearBuilt}. A name opens the bridge&apos;s inspection record.</p>}>
        <RecordList rows={recordRows(sorted, (b) => String(b.yearBuilt))} valueLabel="Built" stateNames={names} />
      </Band>

      <Questions title="Questions about historic bridges" faq={faq}>
        {meta && meta.historic_dropped > 0 && (
          <p className="m-0 mt-2 max-w-[860px] text-lg text-ink-2">
            {meta.historic_dropped} listed records are left out of the {N}: their year built comes before their material was used for bridges here (steel or concrete before 1870,
            prestressed concrete before 1940), so it cannot be the present structure&apos;s.
          </p>
        )}
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/covered-bridges">Covered bridges by state</TextLink>
          <TextLink href="/oldest-bridges">Oldest bridges</TextLink>
          <TextLink href="/bridges-near-me">Bridges near me</TextLink>
        </p>
      </Questions>

      <TitleBlock drawing="Historic bridges, U.S." sheet={formatNumber(total)} scale="As shown" />
      <DataSourceFooter />
    </>
  );
}
