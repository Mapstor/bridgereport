import fs from 'fs';
import path from 'path';
import dynamicImport from 'next/dynamic';
import Link from '@/components/Link';
import type { Metadata } from 'next';
import { getBridgeRanking, formatNumber } from '@/lib/data';
import { getUsMap } from '@/lib/albers';
import RankingJsonLd from '@/components/RankingJsonLd';
import DataSourceFooter from '@/components/DataSourceFooter';
import BridgeElevation from '@/components/look/BridgeElevation';
import ToScaleRows, { type ScaleRow } from '@/components/look/ToScaleRows';
import DotMap, { type MapDot } from '@/components/look/DotMap';
import StateBars from '@/components/look/StateBars';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass } from '@/components/look/Sheet';
import { LineBars } from '@/components/look/Ratings';
import s from '@/components/look/look.module.css';
import type { RankingBridge } from '@/types';

const RankingTable = dynamicImport(() => import('@/components/RankingTable'), {
  loading: () => <div className="h-96 animate-pulse bg-[#f5f7f9]" />,
});

const URL = 'https://www.bridgereport.org/longest-span-bridges';

const COUNT = getBridgeRanking('longest_span').length;

export const metadata: Metadata = {
  title: { absolute: `Longest Span Bridges in the US: ${COUNT} Ranked and Drawn to Scale` },
  description: `The Verrazzano-Narrows Bridge spans 4,224 feet between its towers. See the ${COUNT} longest US bridge spans ranked, drawn to one scale and mapped, from federal inspection data.`,
  alternates: { canonical: URL },
  openGraph: {
    title: 'Longest Span Bridges in the US, Drawn to Scale',
    description: `The ${COUNT} longest main spans on US highway bridges, ranked and mapped from the National Bridge Inventory.`,
    type: 'website',
    url: URL,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Longest span bridges in the US - BridgeReport.org' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Longest Span Bridges in the US, Drawn to Scale',
    description: `The ${COUNT} longest main spans on US highway bridges, ranked and mapped from the National Bridge Inventory.`,
    images: ['/og-image.png'],
  },
};

interface Crossing {
  name: string;
  ids: string[];
  place: string;
  water?: boolean;
  caution?: string;
}

const href = (b: RankingBridge) => `/bridge/${b.state.toLowerCase()}/${encodeURIComponent(b.id)}`;

export default function LongestSpanBridgesPage() {
  const bridges = getBridgeRanking('longest_span');
  const byId = new Map(bridges.map((b) => [b.id, b]));
  const curated: Crossing[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'curated', 'longest-spans.json'), 'utf-8')).crossings;

  const crossings = curated
    .map((c) => {
      const recs = c.ids.map((id) => byId.get(id)).filter((b): b is RankingBridge => !!b && !!b.maxSpanFt);
      if (!recs.length) return null;
      const rep = recs.reduce((a, b) => ((b.maxSpanFt ?? 0) > (a.maxSpanFt ?? 0) ? b : a));
      const years = [...new Set(recs.map((b) => b.yearBuilt).filter(Boolean))].sort();
      return { ...c, rep, recs, span: rep.maxSpanFt ?? 0, length: rep.lengthFt ?? 0, years: years.join(', ') };
    })
    .filter((c): c is NonNullable<typeof c> => !!c);
  const top = crossings[0];
  const second = crossings[1];
  const highlight = new Set(crossings.flatMap((c) => c.ids));

  const N = bridges.length;
  const minSpan = Math.round(bridges[N - 1]?.maxSpanFt ?? 0);
  const over1000 = bridges.filter((b) => (b.maxSpanFt ?? 0) >= 1000).length;
  const designs = Object.entries(
    bridges.reduce<Record<string, number>>((acc, b) => {
      const k = b.designTypeName || 'Not recorded';
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);
  const suspension = designs.find(([k]) => k === 'Suspension')?.[1] ?? 0;
  const stateName: Record<string, string> = {};
  for (const b of bridges) stateName[b.state] = b.stateName;
  const stateCounts = Object.entries(bridges.reduce<Record<string, number>>((acc, b) => ((acc[b.state] = (acc[b.state] ?? 0) + 1), acc), {})).sort((a, b) => b[1] - a[1]);
  const poor = bridges.filter((b) => b.conditionCategory === 'poor').length;
  const oldestTen = crossings.reduce((a, c) => (Number(c.years.split(', ')[0]) < Number(a.years.split(', ')[0]) ? c : a));

  const usMap = getUsMap();
  const off = new Set(['AK', 'HI', 'PR', 'GU', 'VI']);
  const mapped = bridges.map((b, i) => ({ b, rank: i + 1 })).filter(({ b }) => b.lat != null && b.lon != null && !off.has(b.state));
  const dots: MapDot[] = mapped
    .map(({ b, rank }) => {
      const [x, y] = usMap.project(b.lon as number, b.lat as number);
      const span = b.maxSpanFt ?? 0;
      return {
        key: b.id,
        href: href(b),
        title: `${b.facilityCarried} over ${b.featuresIntersected}, ${b.stateName}: ${formatNumber(Math.round(span))}-ft main span`,
        x,
        y,
        r: 1.4 + Math.sqrt(span / 1000) * 3.2,
        highlight: highlight.has(b.id),
        enter: ((N - rank) / N) * 70,
      };
    })
    .reverse();
  const [lx, ly] = top.rep.lat != null && top.rep.lon != null ? usMap.project(top.rep.lon, top.rep.lat) : [0, 0];

  const rows: ScaleRow[] = crossings.map((c, i) => ({
    rank: i + 1,
    name: c.name,
    state: c.place,
    miles: c.span / 5280,
    feet: c.span,
    href: href(c.rep),
    note: c.caution ? 'span as filed, see note' : undefined,
  }));
  const breadcrumbItems = [{ label: 'Home', href: '/' }, { label: 'Longest Span Bridges' }];
  const cond = (b: RankingBridge) => (b.conditionCategory ? b.conditionCategory[0].toUpperCase() + b.conditionCategory.slice(1) : '—');

  return (
    <>
      <RankingJsonLd
        headline="Longest Span Bridges in the United States"
        description={`The ${N} US highway bridges with the longest main spans, from the National Bridge Inventory.`}
        canonicalUrl={URL}
        items={bridges}
        listName="Longest Span Bridges in the United States"
        measured={['Length of maximum span', 'Structure length', 'Year built', 'Design', 'Location']}
        listDescription={`Top ${N} US highway bridges by maximum span length`}
        itemListOrder="Descending"
        breadcrumbItems={breadcrumbItems}
      />

      <PageHead
        crumbs={breadcrumbItems}
        title={
          <>
            The longest bridge span in the United States belongs to the {top.name}: {formatNumber(Math.round(top.span))}&nbsp;feet between its towers.
          </>
        }
        lede={
          <p className="m-0">
            A main span is the longest stretch of deck between two supports. The {second.name} follows at {formatNumber(Math.round(second.span))} feet. The
            {N} longest main spans in the federal bridge inventory are all {formatNumber(minSpan)} feet or more.
          </p>
        }
      >
        <BridgeElevation
          lengthFt={top.length}
          maxSpanFt={top.span}
          design={top.rep.designTypeName}
          feature={top.rep.featuresIntersected}
          water={top.water}
          name={top.name}
          measure="span"
        />
      </PageHead>

      <Band
        title="The ten longest spans, drawn to one scale"
        lede={<p className="m-0">Twin bridges, double decks and crossings filed by two states appear once, at their longest span.</p>}
      >
        <ToScaleRows rows={rows} feetOnly />
        {crossings
          .filter((c) => c.caution)
          .map((c) => (
            <p key={c.name} className="m-0 text-[15px] text-ink-2">
              {c.name}: {c.caution}
            </p>
          ))}
      </Band>

      <section className="border-t-2 border-ink">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-1.5 px-6 pb-2 pt-10">
          <h2 className="m-0 font-cond text-[30px] font-bold md:text-[36px]">Where the long spans are</h2>
          <p className="m-0 max-w-[820px] text-lg leading-normal text-ink-2">
            Each dot is one of the {N} records, sized by main span; select one to open it. Red dots are the ten crossings above.
          </p>
        </div>
        <figure className={`${s.map} mx-auto max-w-[1180px] px-6 pt-2`}>
          <DotMap
            width={usMap.width}
            height={usMap.height}
            statesPath={usMap.statesPath}
            dots={dots}
            label={top.rep.lat != null ? { x: lx, y: ly, line1: top.name.replace(/ Bridge$/, ''), line2: `${formatNumber(Math.round(top.span))} ft span` } : undefined}
            ariaLabel={`Map of the contiguous United States with ${dots.length} long-span bridges as dots, clustered around New York, San Francisco Bay and the Great Lakes`}
          />
          <figcaption className="pb-2 pt-2.5 text-[15px] text-ink-2">{N - dots.length} records outside the contiguous states are not drawn.</figcaption>
        </figure>
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 items-start gap-10 px-6 pb-11 pt-7 md:grid-cols-2">
          <div className="flex flex-col gap-3.5">
            <h3 className="m-0 font-cond text-[28px] font-bold">What carries them</h3>
            <LineBars rows={designs.slice(0, 7).map(([k, v]) => ({ label: k, value: v, red: k === 'Suspension' }))} />
          </div>
          <div className="flex flex-col gap-3.5">
            <h3 className="m-0 font-cond text-[28px] font-bold">Which states hold them</h3>
            <StateBars bars={stateCounts.slice(0, 6).map(([st, count]) => ({ name: stateName[st], href: `/state/${st.toLowerCase()}`, count, highlight: st === top.rep.state }))} />
          </div>
        </div>
      </section>

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              <Fig>{over1000}</Fig> records have a main span of 1,000 feet or more.
            </>,
            <>
              <Fig>{suspension}</Fig> of the {N} are suspension bridges, more than any other design.
            </>,
            <>
              The oldest of the ten is the {oldestTen.name}, built in <Fig>{oldestTen.years.split(', ')[0]}</Fig>.
            </>,
            <>
              <Fig>{poor}</Fig> of the {N} were rated poor at their last inspection.
            </>,
          ]}
        />
      </Band>

      <Band title="Schedule of the ten">
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={tableClass} style={{ minWidth: 860 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '5%' }}>No.</th>
                <th scope="col" style={{ width: '30%' }}>Crossing</th>
                <th scope="col" style={{ width: '13%', textAlign: 'right' }}>Main span</th>
                <th scope="col" style={{ width: '13%', textAlign: 'right' }}>Total length</th>
                <th scope="col" style={{ width: '14%' }}>Design</th>
                <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Built</th>
                <th scope="col" style={{ width: '13%' }}>Condition</th>
              </tr>
            </thead>
            <tbody>
              {crossings.map((c, i) => (
                <tr key={c.name}>
                  <td>{i + 1}</td>
                  <th scope="row" style={{ fontWeight: 600 }}>
                    <Link href={href(c.rep)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                      {c.name}
                    </Link>
                    <span className="block text-[14px] font-normal text-ink-3">{c.place}</span>
                  </th>
                  <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatNumber(Math.round(c.span))} ft</td>
                  <td style={{ textAlign: 'right' }}>{formatNumber(Math.round(c.length))} ft</td>
                  <td>{c.rep.designTypeName}</td>
                  <td style={{ textAlign: 'right' }}>{c.years || '—'}</td>
                  <td style={c.rep.conditionCategory === 'poor' ? { color: '#c62828', fontWeight: 600 } : undefined}>{cond(c.rep)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Band title={`All ${N} records`} lede={<p className="m-0">Every bridge in the list, longest main span first, as filed. Search by road, crossing, place or state.</p>}>
        <RankingTable bridges={bridges} valueColumn="maxSpanFt" valueLabel="Main span" formatType="feet" sortAscending={false} showDescription={true} descriptionType="span" />
      </Band>

      <Band title="How the inventory measures a span">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            The figure here is the inventory&apos;s maximum span length: the longest distance between two supports, such as piers or towers.
            Total length is a different measure; see <TextLink href="/longest-bridges">the longest bridges</TextLink> for that. A causeway can
            run for miles on short spans, while a suspension bridge reaches thousands of feet between towers on a shorter deck.
          </p>
          <p className="m-0">
            Some crossings appear more than once. The George Washington Bridge is filed by New Jersey and New York, one record per deck, and the
            records do not give the same span. The table of all records keeps each one as filed; the drawing and the ten above take the longest.
          </p>
          <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
            <TextLink href="/longest-bridges">Longest bridges</TextLink>
            <TextLink href="/most-trafficked-bridges">Most trafficked bridges</TextLink>
            <TextLink href="/historic-bridges">Historic bridges</TextLink>
            <TextLink href="/rankings">State rankings</TextLink>
          </p>
        </div>
      </Band>

      <TitleBlock drawing="Longest bridge spans in the U.S." sheet={N} />
      <DataSourceFooter />
    </>
  );
}
