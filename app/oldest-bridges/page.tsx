import fs from 'fs';
import path from 'path';
import dynamicImport from 'next/dynamic';
import Link from '@/components/Link';
import type { Metadata } from 'next';
import { getBridgeRanking, getRankingsMeta, getCountyName, formatNumber } from '@/lib/data';
import { getUsMap } from '@/lib/albers';
import RankingJsonLd from '@/components/RankingJsonLd';
import DataSourceFooter from '@/components/DataSourceFooter';
import Timeline, { type TimelineDot } from '@/components/look/Timeline';
import DotMap, { type MapDot } from '@/components/look/DotMap';
import StateBars from '@/components/look/StateBars';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass } from '@/components/look/Sheet';
import { LineBars } from '@/components/look/Ratings';
import s from '@/components/look/look.module.css';
import type { RankingBridge } from '@/types';

const RankingTable = dynamicImport(() => import('@/components/RankingTable'), {
  loading: () => <div className="h-96 animate-pulse bg-[#f5f7f9]" />,
});

const URL = 'https://www.bridgereport.org/oldest-bridges';

export function generateMetadata(): Metadata {
  const b = getBridgeRanking('oldest_bridges');
  const last = b[b.length - 1]?.yearBuilt;
  return {
    title: { absolute: 'Oldest Bridges in America: The 500 Oldest Highway Bridges' },
    description: `The ${b.length} oldest US highway bridges by year built, from the Frankford Avenue Bridge in Philadelphia (1697) and the Choate Bridge in Ipswich (1764) to ${last}, on a timeline and a map.`,
    alternates: { canonical: URL },
    openGraph: {
      title: 'Oldest Bridges in America',
      description: 'The oldest highway bridges in the United States, on a timeline and a map.',
      type: 'website',
      url: URL,
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Oldest bridges in America - BridgeReport.org' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Oldest Bridges in America',
      description: 'The oldest highway bridges in the United States, by year built.',
      images: ['/og-image.png'],
    },
  };
}

const href = (b: { state: string; id: string }) => `/bridge/${b.state.toLowerCase()}/${encodeURIComponent(b.id)}`;

export default function OldestBridgesPage() {
  const bridges = getBridgeRanking('oldest_bridges');
  const N = bridges.length;
  const names: Record<string, string> = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'curated', 'historic-names.json'), 'utf-8')).names;
  const nameOf = (b: RankingBridge) => names[b.id] ?? `${b.facilityCarried} over ${b.featuresIntersected}`;
  const sorted = [...bridges].filter((b) => b.yearBuilt).sort((a, b) => (a.yearBuilt ?? 0) - (b.yearBuilt ?? 0));
  const seen = new Set<string>();
  const ten = sorted
    .filter((b) => {
      const k = names[b.id] ?? b.id;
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
  const y1850 = sorted.filter((x) => x.yearBuilt === 1850).length;
  const from = Math.floor((a.yearBuilt ?? 1840) / 10) * 10;
  const to = Math.ceil(((last?.yearBuilt ?? 1930) + 1) / 10) * 10;
  const dots: TimelineDot[] = sorted.map((x) => ({ key: x.id, year: x.yearBuilt as number, href: href(x), title: `${nameOf(x)}, ${x.stateName}, built ${x.yearBuilt}`, red: (x.yearBuilt ?? 0) < 1800 }));
  const count = (key: (x: RankingBridge) => string) =>
    Object.entries(bridges.reduce<Record<string, number>>((acc, x) => ((acc[key(x)] = (acc[key(x)] ?? 0) + 1), acc), {})).sort((p, q) => q[1] - p[1]);
  const materials = count((x) => x.materialName || 'Not recorded');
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
  const breadcrumbItems = [{ label: 'Home', href: '/' }, { label: 'Oldest Bridges' }];
  const cond = (c: string | null) => (c ? c[0].toUpperCase() + c.slice(1) : '—');

  return (
    <>
      <RankingJsonLd
        headline="Oldest Bridges in America"
        description={`The ${N} oldest US highway bridges in the National Bridge Inventory, by year built.`}
        canonicalUrl={URL}
        items={sorted}
        listName="Oldest long highway bridges in the United States"
        measured={['Year built', 'Material', 'Structure length', 'Condition rating', 'Location']}
        listDescription={`${N} oldest US highway bridges`}
        itemListOrder="Ascending"
        breadcrumbItems={breadcrumbItems}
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
          <table className={tableClass} style={{ minWidth: 820 }}>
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
                    <Link href={href(x)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                      {nameOf(x)}
                    </Link>
                    {names[x.id] && <span className="block text-[14px] font-normal text-ink-3">{x.facilityCarried} over {x.featuresIntersected}</span>}
                  </th>
                  <td>{x.stateName}</td>
                  <td style={{ textAlign: 'right' }}>{x.lengthFt ? `${formatNumber(Math.round(x.lengthFt))} ft` : '—'}</td>
                  <td>{x.designTypeName}</td>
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
              <Fig>{pre1800}</Fig> of the {N} were built before 1800.{y1850 > 0 && <> The year 1850 is filed {y1850} times, more than any other year on the list.</>}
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

      <Band title={`All ${N} records`} lede={<p className="m-0">Oldest first, as filed. Search by road, crossing, place or state.</p>}>
        <RankingTable bridges={sorted} valueColumn="yearBuilt" valueLabel="Built" formatType="year" sortAscending={true} showDescription={true} descriptionType="oldest" />
      </Band>

      <Band title="What this list covers">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            The year is the inventory&apos;s year built; a bridge rebuilt later keeps its original year and records the rebuild separately. Every bridge in
            the inventory is ranked, whatever its length.
            {meta && meta.oldest_dropped > 0 && (
              <>
                {' '}
                {meta.oldest_dropped} records that would make the list are left out because their year built comes before their material was used for
                bridges here: steel or concrete before 1870, prestressed concrete before 1940. Prestressed concrete reached US bridges with
                Philadelphia&apos;s Walnut Lane Bridge in 1950. Such a year cannot belong to the present structure.
              </>
            )}
          </p>
          <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
            <TextLink href="/historic-bridges">Historic bridges</TextLink>
            <TextLink href="/covered-bridges">Covered bridges</TextLink>
            <TextLink href="/longest-bridges">Longest bridges</TextLink>
          </p>
        </div>
      </Band>

      <TitleBlock drawing="Oldest bridges, U.S." sheet={N} scale="As shown" />
      <DataSourceFooter />
    </>
  );
}
