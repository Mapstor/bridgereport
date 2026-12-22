import type { Metadata } from 'next';
import { formatNumber } from '@/lib/data';
import { pageMeta } from '@/lib/page-meta';
import { road, type RoadBridge } from '@/lib/roads';
import { famousOf, famousPath } from '@/lib/famous';
import { SITE, bridgePath } from '@/lib/urls';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import RoadTable from '@/components/RoadTable';
import ArchRows from '@/components/look/ArchRows';
import Questions from '@/components/look/Questions';
import RiverMap from '@/components/look/RiverMap';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink } from '@/components/look/Sheet';
import { famousPicture } from '@/lib/pictures';

const PATH = '/big-sur-bridges';
const PICTURE = famousPicture({ slug: 'bixby-creek-bridge', ref: 'the Bixby Creek Bridge' }, 'concrete arch bridge on the coast');
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const listOf = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
const the = (b: RoadBridge) => (b.named ? `the ${b.call}` : `the bridge over ${b.call}`);

function facts() {
  const r = road('big-sur');
  const rows = r.rows;
  const arches = rows.filter((b) => /^Arch/.test(b.design));
  const cliffs = rows.filter((b) => b.call === 'Hillside viaduct');
  const bixby = rows.find((b) => famousOf(b.id))!;
  return { r, rows, n: rows.length, arches, cliffs, bixby, fame: famousOf(bixby.id)!, rocky: rows.find((b) => b.call === 'Rocky Creek Bridge')! };
}

export function generateMetadata(): Metadata {
  const { n } = facts();
  return pageMeta({
    title: `Big Sur Bridges: Bixby, Rocky Creek and All ${n} on Highway 1`,
    description: `Every bridge on Highway 1 from Carmel to the end of Monterey County, in order: Bixby Creek, Rocky Creek, Garrapata, Pfeiffer Canyon. Length, year, rating.`,
    url: SITE + PATH,
    picture: PICTURE,
  });
}

export default function BigSurPage() {
  const { r, rows, n, arches, cliffs, bixby, fame, rocky } = facts();
  const poor = rows.filter((b) => b.cond === 'poor');
  const good = rows.filter((b) => b.cond === 'good').length;
  const newest = [...rows].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  const long = [...rows].sort((a, b) => b.lengthFt - a.lengthFt);
  const since2010 = rows.filter((b) => (b.year ?? 0) >= 2010).sort((a, b) => b.mile - a.mile);
  const span = fame.span ?? { ft: bixby.maxSpanFt! };
  const apart = Math.abs(rocky.mile - bixby.mile).toFixed(1);
  const url = SITE + PATH;
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'California', href: '/state/ca' }, { label: 'Big Sur' }];

  const faq: [string, string][] = [
    [
      'How many bridges are on Highway 1 in Big Sur?',
      `${n} in Monterey County, from the Carmel River south to the county line, by the postmiles in the federal inventory. ${cap(WORDS[cliffs.length] ?? String(cliffs.length))} of them cross no water: they carry the road along the hillside above the ocean.`,
    ],
    [
      'What is the most famous bridge in Big Sur?',
      `The Bixby Creek Bridge, ${Math.round(rows[0].mile - bixby.mile)} miles south of the Carmel River: ${formatNumber(fame.length.ft)} feet long with a main span of ${formatNumber(span.ft)} feet, opened in ${fame.year}. It is also the longest bridge on this road.`,
    ],
    [
      'What is the difference between Bixby Bridge and Rocky Creek Bridge?',
      `Both are open concrete arches of 1932, and they stand ${apart} miles apart. Rocky Creek comes first from the north and is the smaller one: ${formatNumber(Math.round(rocky.lengthFt))} feet long with a span of ${formatNumber(Math.round(rocky.maxSpanFt!))} feet, against ${formatNumber(fame.length.ft)} and ${formatNumber(span.ft)} for Bixby.`,
    ],
    [
      'Which concrete arch bridges are on the Big Sur coast?',
      `${cap(WORDS[arches.length] ?? String(arches.length))}, from north to south: ${listOf(arches.map((b) => b.call.replace(/ Bridge$/, '')))}. They were built between ${Math.min(...arches.map((b) => b.year!))} and ${Math.max(...arches.map((b) => b.year!))}, and the inventory marks all of them as eligible for the National Register of Historic Places.`,
    ],
    [
      'Are the Big Sur bridges in good condition?',
      `${good} of the ${n} are rated good${poor.length ? `; ${poor.length === 1 ? `one is rated poor, ${the(poor[0])} at postmile ${poor[0].mile}` : `${poor.length} are rated poor: ${listOf(poor.map(the))}`}` : ' and none poor'}. Bixby is ${bixby.cond}, with ${bixby.rating} of 9 as its lowest score.`,
    ],
    ['Is Highway 1 through Big Sur open?', 'The inventory shows the bridges as they were at their last inspection, not slides or road work. Caltrans lists current closures on quickmap.dot.ca.gov.'],
  ];

  return (
    <>
      <PageJsonLd
        headline={`The ${n} bridges of Highway 1 along Big Sur, in order`}
        description="The bridges of Highway 1 in Monterey County from the Carmel River south, with postmile, length, year, traffic and condition."
        url={url}
        picture={PICTURE}
        crumbs={crumbs}
        faq={faq}
        extra={[
          {
            '@type': 'ItemList',
            name: 'Bridges on Highway 1 along Big Sur, north to south',
            numberOfItems: n,
            itemListElement: rows.map((b) => ({ '@type': 'ListItem', position: b.no, name: b.named ? b.call : `Highway 1 over ${b.call}`, ...(b.page ? { url: SITE + bridgePath(b.id) } : {}) })),
          },
        ]}
      />
      <PageHead
        crumbs={crumbs}
        title={
          <>
            Highway 1 crosses {n} bridges along Big Sur. {cap(WORDS[arches.length])} are concrete arches of the 1930s.
          </>
        }
        lede={
          <p className="m-0">
            In order from the Carmel River to the end of Monterey County, with the length, age, traffic and rating of each. <TextLink href={famousPath(fame)}>Bixby Creek Bridge</TextLink> is the longest, {formatNumber(fame.length.ft)} feet; Rocky Creek, its
            look-alike, stands {apart} miles north of it.
          </p>
        }
      >
        <div className="grid grid-cols-1 items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <figure className="m-0 flex flex-col gap-2 lg:sticky lg:top-8">
            <RiverMap river={r} mark={bixby} car="right" />
            <figcaption className="text-[15px] text-ink-2">One dot per bridge along Highway 1. Red: rated poor. Select a dot for its record.</figcaption>
          </figure>
          <section aria-labelledby="arches">
            <h2 id="arches" className="m-0 mb-3 font-cond text-[28px] font-bold leading-tight">
              The {WORDS[arches.length]} arches, north to south, drawn to one scale
            </h2>
            <ArchRows
              columns={1}
              rows={arches.map((b) => ({ key: b.id, name: b.call, href: bridgePath(b.id), note: `built ${b.year}`, ft: b === bixby ? fame.length.ft : b.lengthFt, span: b === bixby ? span.ft : b.maxSpanFt!, red: b === bixby }))}
              caption="Length and main span to scale. The rise of the arches and the canyons are schematic."
            />
          </section>
        </div>
      </PageHead>

      <Band
        id="in-order"
        title={`All ${n} bridges from Carmel to the county line`}
        lede={<p className="m-0">Postmiles are Caltrans&apos;s own, as written into each record: they count from the county line in the south, so they fall on the way from Carmel. A bridge without a name of its own goes by the creek it crosses.</p>}
      >
        <RoadTable
          rows={rows}
          mile="Postmile"
          digits={2}
          caption="Bridges on Highway 1 along Big Sur from north to south"
          stretches={[
            { key: 'north', title: 'Carmel to the Little Sur River', from: 'postmile 72 to 56' },
            { key: 'valley', title: 'Big Sur valley to Big Creek', from: 'postmile 48 to 28' },
            { key: 'south', title: 'Big Creek to the county line', from: 'postmile 26 to 1' },
          ]}
        />
      </Band>

      <Questions title="Questions about the Big Sur bridges" faq={faq} />

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              After Bixby the longest are {listOf(long.slice(1, 4).map((b) => `${b.call === 'Hillside viaduct' ? `the hillside viaduct at postmile ${b.mile}` : the(b)} (${formatNumber(Math.round(b.lengthFt))} ft)`))}.
            </>,
            <>
              <Fig>{since2010.length}</Fig> were built in 2010 or later: {listOf(since2010.map((b) => `${b.call === 'Hillside viaduct' ? `a hillside viaduct at postmile ${b.mile}` : the(b)} (${b.year})`))}. The newest dates from {newest[0].year}.
            </>,
            <>The southern end of the drive, from the county line to San Simeon, is in San Luis Obispo County and not in this list.</>,
          ]}
        />
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href={famousPath(fame)}>Bixby Creek Bridge</TextLink>
          <TextLink href="/state/ca">California bridges</TextLink>
          <TextLink href="/types-of-bridges/arch">Arch bridges</TextLink>
          <TextLink href="/longest-bridges/ca">Longest bridges in California</TextLink>
          <TextLink href="/oregon-coast-bridges">Oregon Coast bridges</TextLink>
          <TextLink href="/florida-keys-bridges">Florida Keys bridges</TextLink>
        </p>
      </Band>

      <TitleBlock drawing="Highway 1 bridges, Big Sur" source="FHWA National Bridge Inventory 2025, US Census Bureau" sheet={r.records} scale="Map and arches to scale" />
      <DataSourceFooter />
    </>
  );
}
