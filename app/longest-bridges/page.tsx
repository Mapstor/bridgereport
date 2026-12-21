import fs from 'fs';
import path from 'path';
import dynamicImport from 'next/dynamic';
import Link from '@/components/Link';
import type { Metadata } from 'next';
import { getBridgeRanking, formatNumber } from '@/lib/data';
import { getUsMap, getRegionLand } from '@/lib/albers';
import RankingJsonLd from '@/components/RankingJsonLd';
import DataSourceFooter from '@/components/DataSourceFooter';
import DriveHero from '@/components/look/DriveHero';
import ToScaleRows, { type ScaleRow } from '@/components/look/ToScaleRows';
import DotMap, { type MapDot } from '@/components/look/DotMap';
import Closeup, { type CloseupDot } from '@/components/look/Closeup';
import StateBars from '@/components/look/StateBars';
import s from '@/components/look/look.module.css';
import type { RankingBridge } from '@/types';

const RankingTable = dynamicImport(() => import('@/components/RankingTable'), {
  loading: () => <div className="h-96 animate-pulse bg-[#f5f7f9]" />,
});

const MI = 5280;
const URL = 'https://www.bridgereport.org/longest-bridges';

// count from the data, so the title follows the list after each NBI refresh
const N_LONGEST = getBridgeRanking('longest_bridges').length;

export const metadata: Metadata = {
  title: { absolute: `Longest Bridges in the US: ${N_LONGEST} Ranked and Drawn to Scale` },
  description:
    `The Lake Pontchartrain Causeway runs 24.1 miles. See the ${N_LONGEST} longest US highway bridges ranked, drawn to one scale and mapped, from federal inspection data.`,
  alternates: { canonical: URL },
  openGraph: {
    title: 'Longest Bridges in the US, Drawn to Scale',
    description: `The ${N_LONGEST} longest US highway bridges, ranked and mapped from the National Bridge Inventory.`,
    type: 'website',
    url: URL,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Longest bridges in the US - BridgeReport.org' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Longest Bridges in the US, Drawn to Scale',
    description: `The ${N_LONGEST} longest US highway bridges, ranked and mapped from the National Bridge Inventory.`,
    images: ['/og-image.png'],
  },
};

interface Crossing {
  name: string;
  ids: string[];
  sectionIds?: string[];
  note?: string;
}

const STATE_NAME: Record<string, string> = {};

function bridgeHref(b: RankingBridge) {
  return `/bridge/${b.state.toLowerCase()}/${encodeURIComponent(b.id)}`;
}

function loadCrossings(): Crossing[] {
  const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'curated', 'longest-crossings.json'), 'utf-8'));
  return raw.crossings;
}

export default function LongestBridgesPage() {
  const bridges = getBridgeRanking('longest_bridges');
  const byId = new Map(bridges.map((b) => [b.id, b]));
  for (const b of bridges) STATE_NAME[b.state] = b.stateName;

  // The ten longest crossings: curated names, every figure read from the records
  const crossings = loadCrossings()
    .map((c) => {
      const recs = c.ids.map((id) => byId.get(id)).filter((b): b is RankingBridge => !!b && !!b.lengthFt);
      if (!recs.length) return null;
      const rep = recs.reduce((a, b) => ((b.lengthFt ?? 0) > (a.lengthFt ?? 0) ? b : a));
      const sections = (c.sectionIds ?? []).map((id) => byId.get(id)).filter((b): b is RankingBridge => !!b);
      const sectionMiles = sections.length ? Math.max(...sections.map((b) => (b.lengthFt ?? 0) / MI)) : 0;
      const years = [...new Set(recs.map((b) => b.yearBuilt).filter(Boolean))].sort();
      return {
        ...c,
        rep,
        recs,
        miles: (rep.lengthFt ?? 0) / MI,
        feet: rep.lengthFt ?? 0,
        years: years.join(', '),
        note: sectionMiles ? `a second section runs ${sectionMiles.toFixed(1)} mi` : undefined,
      };
    })
    .filter((c): c is NonNullable<typeof c> => !!c);
  const top = crossings[0];
  const highlightIds = new Set(crossings.flatMap((c) => [...c.ids, ...(c.sectionIds ?? [])]));

  // Facts for the general notes
  const N = bridges.length;
  const over10 = bridges.filter((b) => (b.lengthFt ?? 0) >= 10 * MI);
  const over10States = [...new Set(over10.map((b) => b.stateName))];
  const totalMiles = bridges.reduce((sum, b) => sum + (b.lengthFt ?? 0), 0) / MI;
  const poor = bridges.filter((b) => b.conditionCategory === 'poor').length;
  const stateCounts = Object.entries(
    bridges.reduce<Record<string, number>>((acc, b) => ((acc[b.state] = (acc[b.state] ?? 0) + 1), acc), {})
  ).sort((a, b) => b[1] - a[1]);
  const [lead, leadCount] = stateCounts[0];
  const topStateCount = stateCounts.find(([st]) => st === top.rep.state)?.[1] ?? 0;
  const tenAllIn = new Set(bridges.slice(0, 10).map((b) => b.stateName));

  // US dot map (contiguous states), drawn at build time
  const usMap = getUsMap();
  const offMap = new Set(['AK', 'HI', 'PR', 'GU', 'VI']);
  const mapped = bridges
    .map((b, i) => ({ b, rank: i + 1 }))
    .filter(({ b }) => b.lat != null && b.lon != null && !offMap.has(b.state));
  const dots: MapDot[] = mapped
    .map(({ b, rank }) => {
      const [x, y] = usMap.project(b.lon as number, b.lat as number);
      const miles = (b.lengthFt ?? 0) / MI;
      return {
        key: b.id,
        href: bridgeHref(b),
        title: `${b.facilityCarried} over ${b.featuresIntersected}, ${b.stateName}: ${miles.toFixed(1)} mi`,
        x,
        y,
        r: 1.4 + Math.sqrt(miles) * 1.55,
        highlight: highlightIds.has(b.id),
        enter: ((N - rank) / N) * 70,
      };
    })
    .reverse(); // shortest first, longest drawn on top
  const topEnds = top.recs.filter((b) => b.lat != null && b.lon != null);
  const topMid = topEnds.length
    ? usMap.project(
        topEnds.reduce((a, b) => a + (b.lon as number), 0) / topEnds.length,
        topEnds.reduce((a, b) => a + (b.lat as number), 0) / topEnds.length
      )
    : null;

  // Southeast Louisiana close-up
  const region = getRegionLand('se-louisiana-land.json');
  const [vx, vy, vw, vh] = region.viewBox.split(' ').map(Number);
  const closeDots: CloseupDot[] = dots
    .filter((d) => d.x >= vx - 2 && d.x <= vx + vw + 2 && d.y >= vy - 2 && d.y <= vy + vh + 2)
    .map((d) => {
      const b = byId.get(d.key)!;
      return { key: d.key, x: d.x, y: d.y, r: 0.35 + Math.sqrt((b.lengthFt ?? 0) / MI) * 0.22, highlight: d.highlight };
    });
  const ends = [...topEnds].sort((a, b) => (a.lat as number) - (b.lat as number));
  const south = ends.length ? usMap.project(ends[0].lon as number, ends[0].lat as number) : null;
  const north = ends.length ? usMap.project(ends[ends.length - 1].lon as number, ends[ends.length - 1].lat as number) : null;

  const rows: ScaleRow[] = crossings.map((c, i) => ({
    rank: i + 1,
    name: c.name,
    state: c.rep.stateName,
    miles: c.miles,
    feet: c.feet,
    href: bridgeHref(c.rep),
    note: c.note,
  }));

  const breadcrumbItems = [{ label: 'Home', href: '/' }, { label: 'Longest Bridges' }];
  const cond = (b: RankingBridge) => (b.conditionCategory ? b.conditionCategory[0].toUpperCase() + b.conditionCategory.slice(1) : '—');

  return (
    <>
      <RankingJsonLd
        headline="Longest Bridges in the United States"
        description={`The ${N} longest highway bridges in the United States, ranked by total length from the National Bridge Inventory.`}
        canonicalUrl={URL}
        items={bridges}
        listName="Longest Bridges in the United States"
        measured={['Structure length', 'Year built', 'Average daily traffic', 'Condition rating', 'Location']}
        listDescription={`Top ${N} longest highway bridges in the United States by total length`}
        itemListOrder="Descending"
        breadcrumbItems={breadcrumbItems}
      />

      <header className={s.grid}>
        <div className="mx-auto flex max-w-[1180px] flex-col gap-[18px] px-6 pb-9 pt-8">
          <nav aria-label="Breadcrumb" className="text-[15px] text-ink-2">
            <Link href="/" className="underline decoration-1 underline-offset-2 hover:text-pencil">Home</Link>
            <span className="mx-2">/</span>
            <span>Longest Bridges</span>
          </nav>
          <h1 className="m-0 max-w-[1000px] font-cond text-[36px] font-bold leading-[1.02] md:text-[60px]">
            The longest bridge in the United States is the {top.name}: {top.miles.toFixed(1)}&nbsp;miles end to end.
          </h1>
          <p className="m-0 max-w-[800px] text-[19px] leading-normal text-ink-2 md:text-[20px]">
            Two parallel spans cross open water between Metairie and Mandeville, Louisiana. The federal bridge inventory
            lists the {top.rep.location.toLowerCase().includes('north') ? 'northbound' : 'longer'} span at{' '}
            {formatNumber(Math.round(top.feet))} feet, abutment to abutment.
          </p>
          <DriveHero
            miles={Math.round(top.miles * 10) / 10}
            feet={Math.round(top.feet)}
            fromLabel="Metairie, south shore"
            toLabel="Mandeville, north shore"
            ariaName={top.name}
          />
        </div>
      </header>

      <section className="border-t-2 border-ink">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-1.5 px-6 py-10">
          <h2 className="m-0 font-cond text-[30px] font-bold md:text-[36px]">The ten longest crossings, drawn to one scale</h2>
          <p className="m-0 mb-2.5 max-w-[820px] text-lg leading-normal text-ink-2">
            A divided highway is filed as two bridges, one per direction; each line is the longer of the two. Piers are drawn
            schematically.
          </p>
          <ToScaleRows rows={rows} />
        </div>
      </section>

      <section className="border-t-2 border-ink">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-1.5 px-6 pb-2 pt-10">
          <h2 className="m-0 font-cond text-[30px] font-bold md:text-[36px]">Where the long bridges stand</h2>
          <p className="m-0 max-w-[820px] text-lg leading-normal text-ink-2">
            Each dot is one of the {N} longest bridges in the inventory, sized by length; select one to open its record. Red
            dots are the ten longest crossings.
          </p>
        </div>
        <figure className={`${s.map} mx-auto max-w-[1180px] px-6 pt-2`}>
          <DotMap
            width={usMap.width}
            height={usMap.height}
            statesPath={usMap.statesPath}
            dots={dots}
            label={topMid ? { x: topMid[0], y: topMid[1], line1: top.name.replace(/ Causeway$/, ''), line2: `${top.name.endsWith('Causeway') ? 'Causeway, ' : ''}${top.miles.toFixed(1)} mi` } : undefined}
            ariaLabel={`Map of the contiguous United States with ${dots.length} of the longest bridges as dots, clustered along the Gulf Coast`}
          />
          <figcaption className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2.5 text-[15px] text-ink-2">
            <span className="flex items-center gap-2">
              <svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="6" fill="#c62828" /></svg>The ten longest crossings
            </span>
            <span className="flex items-center gap-2">
              <svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="6" fill="#17212b" fillOpacity=".42" /></svg>Other long bridges
            </span>
            <span>Dot size runs from 1 to {Math.round(top.miles)} miles. {N - dots.length} records outside the contiguous states are not drawn.</span>
          </figcaption>
        </figure>
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 items-start gap-10 px-6 pb-11 pt-9 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-3">
            <h3 className="m-0 font-cond text-[28px] font-bold">Southeast Louisiana, up close</h3>
            <p className="m-0 text-[17px] leading-normal text-ink-2">
              The Causeway (red line) runs north across Lake Pontchartrain from Metairie to Mandeville. Interstates 10 and 55 cross
              the swamps and spillways around it on miles of elevated deck.
            </p>
            {south && north && (
              <Closeup
                viewBox={region.viewBox}
                landPath={region.landPath}
                dots={closeDots}
                line={{ x1: south[0], y1: south[1], x2: north[0], y2: north[1] }}
                start={{ x: south[0], y: south[1], label: 'Metairie' }}
                end={{ x: north[0], y: north[1], label: 'Mandeville' }}
                ariaLabel="Close-up of southeast Louisiana with the Causeway drawn as a red line across Lake Pontchartrain and nearby long bridges as dots"
              />
            )}
          </div>
          <div className="flex flex-col gap-3.5">
            <h3 className="m-0 font-cond text-[28px] font-bold">Which states hold them</h3>
            <p className="m-0 text-[17px] leading-normal text-ink-2">
              Of the {N} longest records. {top.rep.stateName} has the longest; {STATE_NAME[lead]} has the most.
            </p>
            <StateBars
              bars={stateCounts.slice(0, 5).map(([st, count]) => ({
                name: STATE_NAME[st],
                href: `/state/${st.toLowerCase()}`,
                count,
                highlight: st === top.rep.state,
              }))}
            />
          </div>
        </div>
      </section>

      <section className="border-y border-rule bg-[#f5f7f9]">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-[18px] px-6 py-10">
          <h2 className="m-0 font-cond text-[32px] font-bold">General notes</h2>
          <ol className="m-0 grid grid-cols-1 gap-x-12 gap-y-3.5 pl-[22px] text-lg leading-normal md:grid-cols-2">
            <li>
              <strong className="font-cond text-[22px]">{over10.length}</strong> bridge records run longer than 10 miles.{' '}
              {over10States.length === 1 ? `All ${over10.length === 4 ? 'four' : over10.length} are in ${over10States[0]}.` : `They are in ${over10States.join(', ')}.`}
            </li>
            <li>
              The {N} longest records add up to <strong className="font-cond text-[22px]">{formatNumber(Math.round(totalMiles))}</strong> miles of
              deck.
            </li>
            <li>
              {STATE_NAME[lead]} holds <strong className="font-cond text-[22px]">{leadCount}</strong> of the {N}, more than any state.{' '}
              {top.rep.stateName} holds {topStateCount}
              {tenAllIn.size === 1 ? `, including all ten of the longest records.` : '.'}
            </li>
            <li>
              <strong className="font-cond text-[22px]">{poor}</strong> of the {N} were rated poor at their last inspection.
            </li>
          </ol>
        </div>
      </section>

      <section>
        <div className="mx-auto flex max-w-[1180px] flex-col gap-4 px-6 py-10">
          <h2 className="m-0 font-cond text-[32px] font-bold">Schedule of crossings</h2>
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={s.table} style={{ minWidth: 760 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '6%' }}>No.</th>
                  <th scope="col" style={{ width: '34%' }}>Crossing</th>
                  <th scope="col" style={{ width: '13%' }}>State</th>
                  <th scope="col" style={{ width: '11%', textAlign: 'right' }}>Miles</th>
                  <th scope="col" style={{ width: '13%', textAlign: 'right' }}>Feet</th>
                  <th scope="col" style={{ width: '11%' }}>Condition</th>
                  <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Built</th>
                </tr>
              </thead>
              <tbody>
                {crossings.map((c, i) => (
                  <tr key={c.name}>
                    <td>{i + 1}</td>
                    <th scope="row" style={{ fontWeight: 600 }}>
                      <Link href={bridgeHref(c.rep)} className="underline decoration-1 underline-offset-2 hover:text-pencil">{c.name}</Link>
                    </th>
                    <td>{c.rep.stateName}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{c.miles.toFixed(1)}</td>
                    <td style={{ textAlign: 'right' }}>{formatNumber(Math.round(c.feet))}</td>
                    <td style={c.rep.conditionCategory === 'poor' ? { color: '#c62828', fontWeight: 600 } : undefined}>{cond(c.rep)}</td>
                    <td style={{ textAlign: 'right' }}>{c.years || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="border-t-2 border-ink">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-3 px-6 py-10">
          <h2 className="m-0 font-cond text-[32px] font-bold">All {N} records</h2>
          <p className="m-0 text-lg text-ink-2">
            Every bridge in the list, longest first, as filed in the inventory. Search by road, crossing, place or state.
          </p>
          <RankingTable
            bridges={bridges}
            valueColumn="lengthFt"
            valueLabel="Length"
            formatType="feet"
            sortAscending={false}
            showDescription={true}
            descriptionType="longest"
          />
        </div>
      </section>

      <section className="border-t-2 border-ink">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-4 px-6 py-10 text-lg leading-relaxed text-ink-2">
          <h2 className="m-0 font-cond text-[32px] font-bold text-ink">How the inventory measures a bridge</h2>
          <p className="m-0 max-w-[860px]">
            Length here is the structure length in the National Bridge Inventory: deck length from abutment to abutment. It is not
            the main span, the longest stretch between two supports. A causeway can be miles long on spans of a few dozen feet,
            while a suspension bridge reaches thousands of feet between towers on a much shorter deck.
          </p>
          <p className="m-0 max-w-[860px]">
            The inventory files some crossings in pieces. Interstate 55 through the Manchac Swamp appears as two long sections,
            and the I-10 crossing of the Atchafalaya Basin as several. Divided highways appear twice, once per direction. The
            ranking keeps every record as filed; the drawing above joins the directions of each crossing.
          </p>
          <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/longest-span-bridges" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Longest spans</Link>
            <Link href="/most-trafficked-bridges" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Most trafficked bridges</Link>
            <Link href="/oldest-bridges" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Oldest bridges</Link>
            <Link href="/rankings" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">State rankings</Link>
          </p>
        </div>
      </section>

      <section className="border-t-2 border-ink">
        <div className="mx-auto grid max-w-[1180px] grid-cols-2 px-6 text-[15px] leading-snug md:grid-cols-[2fr_2fr_1fr_1fr]">
          <div className="border-r border-[#c9d2db] py-4 pr-4"><div className="text-ink-3">Drawing</div><div className="font-cond text-xl font-bold">Longest bridges in the U.S.</div></div>
          <div className="py-4 pl-4 md:border-r md:border-[#c9d2db] md:pr-4"><div className="text-ink-3">Source</div><div>FHWA National Bridge Inventory 2025</div></div>
          <div className="border-r border-[#c9d2db] py-4 pr-4 md:pl-4"><div className="text-ink-3">Scale</div><div className="font-semibold">As shown</div></div>
          <div className="py-4 pl-4"><div className="text-ink-3">Records</div><div className="font-semibold">{N}</div></div>
        </div>
      </section>

      <DataSourceFooter />
    </>
  );
}
