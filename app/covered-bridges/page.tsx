import Link from '@/components/Link';
import type { Metadata } from 'next';
import { getAllCoveredBridges, formatNumber } from '@/lib/data';
import { getUsMap } from '@/lib/albers';
import RankingJsonLd from '@/components/RankingJsonLd';
import ExpandableSection from '@/components/ExpandableSection';
import DataSourceFooter from '@/components/DataSourceFooter';
import DotMap, { type MapDot } from '@/components/look/DotMap';
import Counter from '@/components/look/Counter';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass } from '@/components/look/Sheet';
import { LineBars } from '@/components/look/Ratings';
import type { RankingBridge, ConditionCategory } from '@/types';

const URL = 'https://www.bridgereport.org/covered-bridges';

export const metadata: Metadata = {
  title: { absolute: 'Covered Bridges in America: 419 Timber Truss Bridges Mapped by State' },
  description:
    'Map and list of the 419 timber truss and arch bridges in the federal highway inventory, the closest match it has to covered bridges. Pennsylvania has the most.',
  alternates: { canonical: URL },
  openGraph: {
    title: 'Covered Bridges in America, Mapped',
    description: 'The 419 timber truss and arch bridges in the National Bridge Inventory, by state, with condition and year built.',
    type: 'website',
    url: URL,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Covered bridges in America - BridgeReport.org' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Covered Bridges in America, Mapped',
    description: 'The 419 timber truss and arch bridges in the National Bridge Inventory, by state.',
    images: ['/og-image.png'],
  },
};

export const revalidate = 86400;

export default function CoveredBridgesPage() {
  const { total, byState, bridges } = getAllCoveredBridges();
  const href = (b: { state: string; id: string }) => `/bridge/${b.state.toLowerCase()}/${encodeURIComponent(b.id)}`;
  const name = (b: { facilityCarried: string | null; featuresIntersected: string | null }) =>
    `${b.facilityCarried || 'Unnamed road'}${b.featuresIntersected ? ` over ${b.featuresIntersected}` : ''}`;
  const dated = bridges.filter((b) => b.yearBuilt).sort((a, b) => (a.yearBuilt ?? 0) - (b.yearBuilt ?? 0));
  const oldest = dated[0];
  const ten = dated.slice(0, 10);
  const tenIds = new Set(ten.map((b) => b.id));
  const [first, second, third] = byState;
  const pre1900 = dated.filter((b) => (b.yearBuilt ?? 0) < 1900).length;
  const poor = bridges.filter((b) => b.conditionCategory === 'poor').length;
  const register = bridges.filter((b) => b.historical === '1').length;
  const medianLen = [...bridges].map((b) => b.lengthFt ?? 0).sort((a, b) => a - b)[Math.floor(bridges.length / 2)];

  const usMap = getUsMap();
  const off = new Set(['AK', 'HI', 'PR', 'GU', 'VI']);
  const dots: MapDot[] = dated
    .concat(bridges.filter((b) => !b.yearBuilt))
    .map((b, i, arr) => ({ b, i, n: arr.length }))
    .filter(({ b }) => b.lat != null && b.lon != null && !off.has(b.state))
    .map(({ b, i, n }) => {
      const [x, y] = usMap.project(b.lon as number, b.lat as number);
      return {
        key: b.id,
        href: href(b),
        title: `${name(b)}, ${b.stateName}${b.yearBuilt ? `, built ${b.yearBuilt}` : ''}`,
        x,
        y,
        r: 3.2,
        highlight: tenIds.has(b.id),
        enter: (i / n) * 70, // oldest first
      };
    })
    .reverse();
  const [ox, oy] = oldest && oldest.lat != null && oldest.lon != null ? usMap.project(oldest.lon, oldest.lat) : [0, 0];
  const breadcrumbItems = [{ label: 'Home', href: '/' }, { label: 'Covered Bridges' }];
  const cond = (c: string | null) => (c ? c[0].toUpperCase() + c.slice(1) : '—');
  const asRanking = dated as unknown as RankingBridge[];

  return (
    <>
      <RankingJsonLd
        headline="Covered Bridges in America"
        description={`The ${total} timber truss and arch bridges in the National Bridge Inventory, oldest first.`}
        canonicalUrl={URL}
        items={asRanking}
        listName="Timber truss and arch bridges in the United States"
        measured={['Length', 'Year built', 'Condition rating', 'Location']}
        listDescription={`${total} timber truss and arch highway bridges, oldest first`}
        itemListOrder="Ascending"
        breadcrumbItems={breadcrumbItems}
      />

      <PageHead
        crumbs={breadcrumbItems}
        title={
          <>
            {first.stateName} has the most covered bridges in the highway inventory: {first.count} of {total} timber truss bridges.
          </>
        }
        lede={
          <p className="m-0">
            The National Bridge Inventory has no field for a covered bridge; its closest match is a timber truss or timber arch, and that is what
            this page counts. {second.stateName} has {second.count} and {third.stateName} {third.count}. The oldest, in {oldest.stateName}, dates from{' '}
            {oldest.yearBuilt}.
          </p>
        }
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
          <Counter value={total} name="covered" duration={2.6} className="text-[56px] leading-none text-pencil md:text-[88px]" label={`${total} timber truss and arch bridges`} />
          <span className="text-[24px] text-pencil md:text-[32px]">timber truss and arch bridges</span>
        </div>
        <figure className="m-0 flex flex-col gap-2">
          <DotMap
            intro
            width={usMap.width}
            height={usMap.height}
            statesPath={usMap.statesPath}
            dots={dots}
            label={oldest.lat != null ? { x: ox, y: oy, line1: `Oldest: ${oldest.stateName}`, line2: `built ${oldest.yearBuilt}` } : undefined}
            ariaLabel={`Map of the contiguous United States with ${dots.length} timber truss bridges as dots, clustered in Pennsylvania, Vermont, Ohio and Indiana`}
          />
          <figcaption className="text-[15px] text-ink-2">Dots drop in oldest first. Red: the ten oldest. Select a dot to open its record.</figcaption>
        </figure>
      </PageHead>

      <Band title="The ten oldest">
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={tableClass} style={{ minWidth: 780 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '9%' }}>Built</th>
                <th scope="col" style={{ width: '43%' }}>Bridge</th>
                <th scope="col" style={{ width: '18%' }}>State</th>
                <th scope="col" style={{ width: '14%', textAlign: 'right' }}>Length</th>
                <th scope="col" style={{ width: '16%' }}>Condition</th>
              </tr>
            </thead>
            <tbody>
              {ten.map((b) => (
                <tr key={b.id}>
                  <td style={{ fontWeight: 700 }}>{b.yearBuilt}</td>
                  <th scope="row" style={{ fontWeight: 600 }}>
                    <Link href={href(b)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                      {name(b)}
                    </Link>
                    {b.countyName && <span className="block text-[14px] font-normal text-ink-3">{b.countyName}</span>}
                  </th>
                  <td>{b.stateName}</td>
                  <td style={{ textAlign: 'right' }}>{b.lengthFt ? `${formatNumber(Math.round(b.lengthFt))} ft` : '—'}</td>
                  <td style={b.conditionCategory === 'poor' ? { color: '#c62828', fontWeight: 600 } : undefined}>{cond(b.conditionCategory as ConditionCategory | null)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <section className="border-t-2 border-ink">
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-10 px-6 py-10 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <h2 className="m-0 font-cond text-[30px] font-bold md:text-[36px]">By state</h2>
            <LineBars rows={byState.slice(0, 12).map((s) => ({ label: s.stateName, value: s.count, href: `/covered-bridges/${s.state.toLowerCase()}`, red: s.state === first.state }))} />
          </div>
          <div className="flex flex-col gap-4">
            <h2 className="m-0 font-cond text-[30px] font-bold md:text-[36px]">General notes</h2>
            <Notes
              items={[
                <>
                  <Fig>{pre1900}</Fig> were built before 1900.
                </>,
                <>
                  <Fig>{register}</Fig> are listed on the National Register of Historic Places.
                </>,
                <>
                  Half are <Fig>{formatNumber(Math.round(medianLen))}</Fig> feet long or shorter.
                </>,
                <>
                  <Fig>{poor}</Fig> were rated poor at their last inspection.
                </>,
              ]}
            />
          </div>
        </div>
      </section>

      <Band title={`All ${total}, oldest first`} lede={<p className="m-0">Every record as filed. Undated records are at the end.</p>}>
        <ExpandableSection visibleCount={50} totalCount={bridges.length} label="bridges">
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={tableClass} style={{ minWidth: 860 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '8%' }}>Built</th>
                  <th scope="col" style={{ width: '40%' }}>Bridge</th>
                  <th scope="col" style={{ width: '16%' }}>State</th>
                  <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Length</th>
                  <th scope="col" style={{ width: '12%' }}>Design</th>
                  <th scope="col" style={{ width: '12%' }}>Condition</th>
                </tr>
              </thead>
              <tbody>
                {dated.concat(bridges.filter((b) => !b.yearBuilt)).map((b) => (
                  <tr key={b.id}>
                    <td>{b.yearBuilt ?? '—'}</td>
                    <th scope="row" style={{ fontWeight: 600 }}>
                      <Link href={href(b)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                        {name(b)}
                      </Link>
                    </th>
                    <td>{b.stateName}</td>
                    <td style={{ textAlign: 'right' }}>{b.lengthFt ? `${formatNumber(Math.round(b.lengthFt))} ft` : '—'}</td>
                    <td>{(b.designTypeName || '—').replace('Truss - Thru', 'Through truss').replace('Truss - Deck', 'Deck truss')}</td>
                    <td style={b.conditionCategory === 'poor' ? { color: '#c62828', fontWeight: 600 } : undefined}>{cond(b.conditionCategory)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ExpandableSection>
      </Band>

      <Band title="What counts here">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            The inventory records what a bridge is made of and how it is built, not whether it has a roof. This list takes every highway bridge filed as
            wood or timber with a truss or arch design, which is how covered bridges are built. A few uncovered timber trusses may be included, and
            covered bridges filed under another design, or closed to road traffic, are not.
          </p>
          <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
            <TextLink href="/historic-bridges">Historic bridges</TextLink>
            <TextLink href="/oldest-bridges">Oldest bridges</TextLink>
            <TextLink href="/rankings">State rankings</TextLink>
          </p>
        </div>
      </Band>

      <TitleBlock drawing="Timber truss and arch bridges, U.S." sheet={total} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}
