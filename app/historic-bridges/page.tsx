import fs from 'fs';
import path from 'path';
import dynamicImport from 'next/dynamic';
import Link from '@/components/Link';
import type { Metadata } from 'next';
import { getBridgeRanking, getRankingsMeta, getCountyName, formatNumber } from '@/lib/data';
import { designPhrase } from '@/lib/names';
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

const URL = 'https://www.bridgereport.org/historic-bridges';

export function generateMetadata(): Metadata {
  const b = getBridgeRanking('historic_bridges');
  const total = getRankingsMeta()?.historic_total ?? b.length;
  return {
    title: { absolute: 'Historic Bridges in America: The 500 Oldest on the National Register' },
    description: `The ${b.length} oldest of the ${formatNumber(total)} US highway bridges listed on the National Register of Historic Places, from the Frankford Avenue Bridge (1697) and the Choate Bridge (1764) onward, on a timeline and a map.`,
    alternates: { canonical: URL },
    openGraph: {
      title: 'Historic Bridges in America',
      description: 'The oldest highway bridges on the National Register of Historic Places, on a timeline and a map.',
      type: 'website',
      url: URL,
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Historic bridges in America - BridgeReport.org' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Historic Bridges in America',
      description: 'The oldest highway bridges on the National Register of Historic Places.',
      images: ['/og-image.png'],
    },
  };
}

const href = (b: { state: string; id: string }) => `/bridge/${b.state.toLowerCase()}/${encodeURIComponent(b.id)}`;

export default function HistoricBridgesPage() {
  const bridges = getBridgeRanking('historic_bridges');
  const N = bridges.length;
  const names: Record<string, string> = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'curated', 'historic-names.json'), 'utf-8')).names;
  const nameOf = (b: RankingBridge) => names[b.id] ?? `${b.facilityCarried} over ${b.featuresIntersected}`;
  const sorted = [...bridges].filter((b) => b.yearBuilt).sort((a, b) => (a.yearBuilt ?? 0) - (b.yearBuilt ?? 0));
  const oldest = sorted[0];
  // one row per named crossing for the "oldest" schedule (the aqueduct and Eads are filed by two states)
  const seen = new Set<string>();
  const ten = sorted.filter((b) => {
    const k = names[b.id] ?? b.id;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 10);
  const meta = getRankingsMeta();
  const registerTotal = meta?.historic_total ?? N;
  const last = sorted[sorted.length - 1];
  const county = getCountyName(oldest.state, oldest.countyFips);
  const stoneArch = bridges.filter((b) => b.materialName === 'Masonry' && /Arch/.test(b.designTypeName || '')).length;
  const woodTruss = bridges.filter((b) => b.materialName === 'Wood or Timber' && /Truss/.test(b.designTypeName || '')).length;
  const pre1850 = sorted.filter((b) => (b.yearBuilt ?? 0) < 1850).length;
  const from = Math.floor((oldest.yearBuilt ?? 1840) / 10) * 10;
  const to = Math.ceil(((sorted[sorted.length - 1]?.yearBuilt ?? 2020) + 1) / 10) * 10;
  const dots: TimelineDot[] = sorted.map((b) => ({
    key: b.id,
    year: b.yearBuilt as number,
    href: href(b),
    title: `${nameOf(b)}, ${b.stateName}, built ${b.yearBuilt}`,
    red: (b.yearBuilt ?? 0) < 1850,
  }));
  const designs = Object.entries(bridges.reduce<Record<string, number>>((acc, b) => ((acc[b.designTypeName || 'Not recorded'] = (acc[b.designTypeName || 'Not recorded'] ?? 0) + 1), acc), {})).sort((a, b) => b[1] - a[1]);
  const stateName: Record<string, string> = {};
  for (const b of bridges) stateName[b.state] = b.stateName;
  const stateCounts = Object.entries(bridges.reduce<Record<string, number>>((acc, b) => ((acc[b.state] = (acc[b.state] ?? 0) + 1), acc), {})).sort((a, b) => b[1] - a[1]);
  const poor = bridges.filter((b) => b.conditionCategory === 'poor').length;
  const decades = Object.entries(sorted.reduce<Record<string, number>>((acc, b) => ((acc[String(Math.floor((b.yearBuilt as number) / 10) * 10)] = (acc[String(Math.floor((b.yearBuilt as number) / 10) * 10)] ?? 0) + 1), acc), {})).sort((a, b) => b[1] - a[1]);

  // positions come from each bridge's own record
  const usMap = getUsMap();
  const off = new Set(['AK', 'HI', 'PR', 'GU', 'VI']);
  const mapDots: MapDot[] = sorted
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => b.lat != null && b.lon != null && !off.has(b.state))
    .map(({ b, i }) => {
      const [x, y] = usMap.project(b.lon as number, b.lat as number);
      return { key: b.id, href: href(b), title: `${nameOf(b)}, ${b.stateName}, built ${b.yearBuilt}`, x, y, r: 3.2, highlight: (b.yearBuilt ?? 0) < 1850, enter: (i / sorted.length) * 70 };
    })
    .reverse();
  const breadcrumbItems = [{ label: 'Home', href: '/' }, { label: 'Historic Bridges' }];
  const cond = (c: string | null) => (c ? c[0].toUpperCase() + c.slice(1) : '—');

  return (
    <>
      <RankingJsonLd
        headline="Historic Bridges in America"
        description={`The ${N} oldest of the ${formatNumber(registerTotal)} US highway bridges listed on the National Register of Historic Places.`}
        canonicalUrl={URL}
        items={sorted}
        listName="Historic highway bridges on the National Register"
        measured={['Year built', 'Condition rating', 'Material', 'Design', 'Location']}
        listDescription={`The ${N} oldest highway bridges on the National Register of Historic Places`}
        itemListOrder="Ascending"
        breadcrumbItems={breadcrumbItems}
      />

      <PageHead
        crumbs={breadcrumbItems}
        title={
          <>
            Of the {formatNumber(registerTotal)} bridges the highway inventory marks as on the National Register, the oldest is the{' '}
            {nameOf(oldest).replace(/^the /i, '')}, built in {oldest.yearBuilt}.
          </>
        }
        lede={
          <p className="m-0">
            It stands in {county ? `${county}, ` : ''}
            {oldest.stateName}. This page lists the {N} oldest of them, of every length, built from {oldest.yearBuilt} to {last.yearBuilt}, as filed in
            the 2025 National Bridge Inventory. {woodTruss} are timber trusses and {stoneArch} stone arches.
          </p>
        }
      >
        <Timeline bin={10} dots={dots} from={from} to={to} label={{ year: oldest.yearBuilt as number, text: `${nameOf(oldest)}, ${oldest.yearBuilt}` }} />
        <p className="m-0 text-[15px] text-ink-2">One dot per record, stacked by decade built. Red: built before 1850. Select a dot to open its record.</p>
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
              {ten.map((b) => (
                <tr key={b.id}>
                  <td style={{ fontWeight: 700 }}>{b.yearBuilt}</td>
                  <th scope="row" style={{ fontWeight: 600 }}>
                    <Link href={href(b)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                      {nameOf(b)}
                    </Link>
                    {names[b.id] && <span className="block text-[14px] font-normal text-ink-3">{b.facilityCarried} over {b.featuresIntersected}</span>}
                  </th>
                  <td>{b.stateName}</td>
                  <td style={{ textAlign: 'right' }}>{b.lengthFt ? `${formatNumber(Math.round(b.lengthFt))} ft` : '—'}</td>
                  <td>{b.designTypeName}</td>
                  <td style={b.conditionCategory === 'poor' ? { color: '#c62828', fontWeight: 600 } : undefined}>{cond(b.conditionCategory)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <section className="border-t-2 border-ink">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-1.5 px-6 pb-2 pt-10">
          <h2 className="m-0 font-cond text-[30px] font-bold md:text-[36px]">Where they stand</h2>
          <p className="m-0 max-w-[820px] text-lg leading-normal text-ink-2">Red dots were built before 1850. Select one to open its record.</p>
        </div>
        <figure className={`${s.map} mx-auto max-w-[1180px] px-6 pt-2`}>
          <DotMap width={usMap.width} height={usMap.height} statesPath={usMap.statesPath} dots={mapDots} ariaLabel={`Map of the contiguous United States with ${mapDots.length} of the oldest historic bridges as dots`} />
          <figcaption className="pb-2 pt-2.5 text-[15px] text-ink-2">{N - mapDots.length} records without coordinates or outside the contiguous states are not drawn.</figcaption>
        </figure>
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 items-start gap-10 px-6 pb-11 pt-7 md:grid-cols-2">
          <div className="flex flex-col gap-3.5">
            <h3 className="m-0 font-cond text-[28px] font-bold">How they are built</h3>
            <LineBars rows={designs.slice(0, 7).map(([k, v]) => ({ label: k, value: v }))} />
          </div>
          <div className="flex flex-col gap-3.5">
            <h3 className="m-0 font-cond text-[28px] font-bold">Which states hold them</h3>
            <StateBars bars={stateCounts.slice(0, 6).map(([st, count], i) => ({ name: stateName[st], href: `/state/${st.toLowerCase()}`, count, highlight: i === 0 }))} />
          </div>
        </div>
      </section>

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              The <Fig>{decades[0][0]}s</Fig> account for {decades[0][1]} of the {N}, more than any other decade here.
            </>,
            <>
              <Fig>{pre1850}</Fig> were built before 1850.
            </>,
            <>
              <Fig>{designs[0][1]}</Fig> are {designPhrase(designs[0][0])} bridges, the most common design here.
            </>,
            <>
              <Fig>{poor}</Fig> were rated poor at their last inspection.
            </>,
          ]}
        />
      </Band>

      <Band title={`All ${N} records`} lede={<p className="m-0">Oldest first, as filed. Search by road, crossing, place or state.</p>}>
        <RankingTable bridges={sorted} valueColumn="yearBuilt" valueLabel="Built" formatType="year" sortAscending={true} showDescription={true} descriptionType="historic" />
      </Band>

      <Band title="What this list covers">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            The inventory records each bridge&apos;s historical significance. This list takes every record marked as listed on the National Register of
            Historic Places, whatever its length, and keeps the {N} oldest by year built. Bridges only eligible for the Register are not included.
            {meta && meta.historic_dropped > 0 && (
              <>
                {' '}
                {meta.historic_dropped} listed records are left out because their year built comes before their material was used for bridges here
                (steel or concrete before 1870, prestressed concrete before 1940), so the year cannot belong to the present structure.
              </>
            )}
          </p>
          <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
            <TextLink href="/covered-bridges">Covered bridges</TextLink>
            <TextLink href="/oldest-bridges">Oldest bridges</TextLink>
            <TextLink href="/longest-span-bridges">Longest spans</TextLink>
          </p>
        </div>
      </Band>

      <TitleBlock drawing="Historic bridges, U.S." sheet={N} scale="As shown" />
      <DataSourceFooter />
    </>
  );
}
