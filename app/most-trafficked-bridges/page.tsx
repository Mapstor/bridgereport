import type { Metadata } from 'next';
import { getBridgeRanking, getRankingsMeta, formatNumber } from '@/lib/data';
import { getUsMap } from '@/lib/albers';
import { getRecord } from '@/lib/records';
import RankingJsonLd from '@/components/RankingJsonLd';
import RecordList from '@/components/RecordList';
import Questions from '@/components/look/Questions';
import DataSourceFooter from '@/components/DataSourceFooter';
import { recordRows, recordTitle } from '@/lib/record-rows';
import { bridgePath } from '@/lib/urls';
import TrafficHero from '@/components/look/TrafficHero';
import ToScaleRows, { type ScaleRow } from '@/components/look/ToScaleRows';
import DotMap, { type MapDot } from '@/components/look/DotMap';
import StateBars from '@/components/look/StateBars';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';
import type { RankingBridge } from '@/types';
import { PIC } from '@/lib/pictures';
import { pageMeta } from '@/lib/page-meta';

const URL = 'https://www.bridgereport.org/most-trafficked-bridges';
// The hero counts at the rate of this record: Interstate 405 over Pico and Exposition boulevards, Los Angeles.
const HERO_ID = 'CA-53 0704';

export function generateMetadata(): Metadata {
  const b = getBridgeRanking('most_trafficked');
  const ca = b.filter((x) => x.state === 'CA').length;
  const la = b.filter((x) => x.state === 'CA' && /-LA-/.test(x.location || '')).length;
  const title = 'Busiest Bridges in the US: The 500 With the Most Traffic';
  const description = `The ${b.length} busiest US bridges by average daily traffic. California holds ${ca}, ${la} of them in Los Angeles County. Vehicles a day, year and condition of each.`;
  return pageMeta({ title, description, url: URL, picture: PIC.busiest });
}

const href = (b: RankingBridge) => bridgePath(b.id);

// What the record itself says about what is being counted
function scope(b: RankingBridge) {
  const f = (b.facilityCarried || '').toUpperCase();
  if (/\b(RP|RAMP|RMP|ENTR|EXIT|CONN)\b/.test(f)) return 'ramp or connector';
  if (/\b(NB|SB|EB|WB)\b/.test(f) || /\b(NORTHBOUND|SOUTHBOUND|EASTBOUND|WESTBOUND)\b/.test(f)) return 'one direction';
  return undefined;
}

export default function MostTraffickedBridgesPage() {
  const bridges = getBridgeRanking('most_trafficked');
  const N = bridges.length;
  const meta = getRankingsMeta();
  const short = bridges.filter((b) => (b.lengthFt ?? 0) > 0 && (b.lengthFt as number) < 300).length;
  const hero = bridges.find((b) => b.id === HERO_ID) ?? bridges[0];
  const top = bridges[0];
  const stateName: Record<string, string> = {};
  for (const b of bridges) stateName[b.state] = b.stateName;
  const stateCounts = Object.entries(bridges.reduce<Record<string, number>>((acc, b) => ((acc[b.state] = (acc[b.state] ?? 0) + 1), acc), {})).sort((a, b) => b[1] - a[1]);
  const [lead, leadCount] = stateCounts[0];
  const over300 = bridges.filter((b) => (b.adt ?? 0) >= 300000).length;
  // Caltrans locations carry a district-county-route postmile code; -LA- is Los Angeles County
  const laCounty = bridges.filter((b) => b.state === 'CA' && /-LA-/.test(b.location || '')).length;
  const minAdt = bridges[N - 1]?.adt ?? 0;
  const poor = bridges.filter((b) => b.conditionCategory === 'poor').length;
  const years = bridges.map((b) => b.yearBuilt).filter((y): y is number => !!y).sort((a, b) => a - b);
  const medianYear = years[Math.floor(years.length / 2)];
  const ten = bridges.slice(0, 10);
  const tenIds = new Set(ten.map((b) => b.id));

  const rows: ScaleRow[] = ten.map((b, i) => ({
    rank: i + 1,
    name: recordTitle(b),
    state: b.stateName,
    miles: (b.adt ?? 0) / 5280,
    feet: b.adt ?? 0,
    href: href(b),
    note: scope(b),
  }));

  const usMap = getUsMap();
  const off = new Set(['AK', 'HI', 'PR', 'GU', 'VI']);
  const dots: MapDot[] = bridges
    .map((b, i) => ({ b, rank: i + 1 }))
    .filter(({ b }) => b.lat != null && b.lon != null && !off.has(b.state))
    .map(({ b, rank }) => {
      const [x, y] = usMap.project(b.lon as number, b.lat as number);
      return {
        key: b.id,
        href: href(b),
        title: `${recordTitle(b)}, ${b.stateName}: ${formatNumber(b.adt ?? 0)} vehicles a day`,
        x,
        y,
        r: 1.2 + Math.sqrt((b.adt ?? 0) / 100000) * 2.4,
        highlight: tenIds.has(b.id),
        enter: ((N - rank) / N) * 70,
      };
    })
    .reverse();
  const breadcrumbItems = [{ label: 'Home', href: '/' }, { label: 'Busiest bridges' }];

  // the busiest over open water: both states file the count of the whole bridge for each of its two
  // levels, so the levels are not added up
  const gwb = getRecord('NJ-3822508')!;
  const faq: [string, string][] = [
    [
      'What is the busiest bridge in the United States?',
      `Of the crossings of rivers and bays, the George Washington Bridge between New York and New Jersey: ${formatNumber(gwb.adt ?? 0)} vehicles a day in ${gwb.adtYear} by New Jersey's count. Los Angeles freeways carry about as many: Interstate 405 over Pico and Exposition boulevards is filed at ${formatNumber(hero.adt ?? 0)}.`,
    ],
    ['What is the busiest bridge in the world?', 'The George Washington Bridge as well, says its owner, the Port Authority of New York and New Jersey. It has eight lanes on the upper level and six on the lower one.'],
    ['Which state has the busiest bridges?', `${stateName[lead]}, with ${leadCount} of the ${N} highest counts${laCounty ? `; ${laCounty} stand in Los Angeles County` : ''}. ${stateName[stateCounts[1][0]]} follows with ${stateCounts[1][1]} and ${stateName[stateCounts[2][0]]} with ${stateCounts[2][1]}.`],
    ['How many US bridges carry more than 300,000 vehicles a day?', `${over300} records in the 2025 National Bridge Inventory, counting each direction of a divided highway as its own record where the state files it so.`],
    ['What does average daily traffic mean?', 'The number of vehicles that cross on an average day of the year, from the latest count or estimate a state filed with the Federal Highway Administration.'],
  ];

  return (
    <>
      <RankingJsonLd
        headline="Most Trafficked Bridges in the United States"
        description={`The ${N} busiest US highway bridges, ranked by average daily traffic in the National Bridge Inventory.`}
        canonicalUrl={URL}
        picture={PIC.busiest}
        items={bridges}
        listName="Most Trafficked Bridges in the United States"
        measured={['Average daily traffic', 'Condition rating', 'Year built', 'Location']}
        listDescription={`Top ${N} US highway bridges by average daily traffic`}
        itemListOrder="Descending"
        breadcrumbItems={breadcrumbItems}
        faq={faq}
      />

      <PageHead
        crumbs={breadcrumbItems}
        title={
          <>
            {stateName[lead]} has {leadCount} of the {N} busiest bridges in the United States{lead === 'CA' && laCounty ? `, ${laCounty} of them in Los Angeles County` : ''}.
          </>
        }
        lede={
          <p className="m-0">
            Ranked by average daily traffic across all {meta ? formatNumber(meta.with_adt) : ''} bridges with a count in the 2025 National Bridge
            Inventory, whatever their length. {over300} carry 300,000 vehicles a
            day or more. Read the top rows with care: the first, {recordTitle(top)} in {top.stateName}, is filed at{' '}
            {formatNumber(top.adt ?? 0)} vehicles a day for {scope(top) ?? 'the whole crossing'}.
          </p>
        }
      >
        <TrafficHero adt={hero.adt ?? 0} name="Interstate 405 over Pico and Exposition boulevards" place="Los Angeles" />
      </PageHead>

      <Band
        title="The ten highest counts, drawn to one scale"
        lede={<p className="m-0">As filed. Where a record covers one direction of a divided highway or a ramp, it says so.</p>}
      >
        <ToScaleRows rows={rows} unit="a day" />
      </Band>

      <section className="border-t-2 border-ink">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-1.5 px-6 pb-2 pt-10">
          <h2 className="m-0 font-cond text-[30px] font-bold md:text-[36px]">Where the traffic is</h2>
          <p className="m-0 max-w-[820px] text-lg leading-normal text-ink-2">Each dot is one of the {N}, sized by daily traffic. Red dots are the ten highest counts.</p>
        </div>
        <figure className={`${s.map} mx-auto max-w-[1180px] px-6 pt-2`}>
          <DotMap width={usMap.width} height={usMap.height} statesPath={usMap.statesPath} dots={dots} ariaLabel={`Map of the contiguous United States with ${dots.length} busy bridges as dots, clustered in Los Angeles and Orange counties`} />
          <figcaption className="pb-2 pt-2.5 text-[15px] text-ink-2">{N - dots.length} records outside the contiguous states are not drawn.</figcaption>
        </figure>
        <div className="mx-auto flex max-w-[1180px] flex-col gap-3.5 px-6 pb-11 pt-7">
          <h3 className="m-0 font-cond text-[28px] font-bold">Which states hold them</h3>
          <div className="max-w-[720px]">
            <StateBars bars={stateCounts.slice(0, 6).map(([st, count]) => ({ name: stateName[st], href: `/state/${st.toLowerCase()}`, count, highlight: st === lead }))} />
          </div>
        </div>
      </section>

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              The {N}th busiest still carries <Fig>{formatNumber(minAdt)}</Fig> vehicles a day.
            </>,
            <>
              <Fig>{over300}</Fig> records carry 300,000 vehicles a day or more.
            </>,
            <>
              Half of these bridges were built in <Fig>{medianYear}</Fig> or earlier.
            </>,
            <>
              <Fig>{poor}</Fig> of the {N} were rated poor at their last inspection.
            </>,
          ]}
        />
      </Band>

      <Band id="list" title={`The ${N} busiest bridges in the US`} lede={<p className="m-0">Highest daily count first, as filed. A name opens the bridge&apos;s inspection record.</p>}>
        <RecordList rows={recordRows(bridges, (b) => formatNumber(b.adt ?? 0))} valueLabel="Vehicles a day" stateNames={stateName} />
      </Band>

      <Band title="How traffic is counted">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            The figure is the inventory&apos;s average daily traffic: the vehicles a bridge carries on an average day, from the state&apos;s most recent
            count or estimate. States file it per record, so a divided highway filed as two bridges shows each direction&apos;s traffic, and a crossing
            filed by two states can carry different counts in each record.
          </p>
          <p className="m-0">
            Every bridge in the inventory with a count is ranked, whatever its length; {short} of the {N} are shorter than 300 feet. Two kinds of record
            are left out. A count of 999,999 is a placeholder. And a freeway lane at capacity carries about 2,400 vehicles an hour, the base capacity in
            the Highway Capacity Manual, or 57,600 over a full day: {meta ? meta.traffic_dropped : ''} records that would otherwise make the list claim
            more than that for each lane on the bridge, so the count cannot be that bridge&apos;s own traffic.
          </p>
          <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
            <TextLink href="/longest-bridges">Longest bridges</TextLink>
            <TextLink href="/longest-span-bridges">Longest spans</TextLink>
            <TextLink href="/famous-bridges">Famous bridges</TextLink>
            <TextLink href="/bridges-near-me">Bridges near me</TextLink>
            <TextLink href="/rankings">State rankings</TextLink>
          </p>
        </div>
      </Band>

      <Questions title="Questions about busy bridges" faq={faq} />

      <TitleBlock drawing="Busiest bridges, U.S." sheet={N} scale="As shown" />
      <DataSourceFooter />
    </>
  );
}
