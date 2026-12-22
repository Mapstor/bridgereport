import type { Metadata } from 'next';
import { formatNumber } from '@/lib/data';
import { getRecord } from '@/lib/records';
import { pageMeta } from '@/lib/page-meta';
import { road, type RoadBridge } from '@/lib/roads';
import { famousOf, famousPath } from '@/lib/famous';
import { SITE, bridgePath } from '@/lib/urls';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import RoadTable from '@/components/RoadTable';
import Questions from '@/components/look/Questions';
import RiverMap from '@/components/look/RiverMap';
import ToScaleRows from '@/components/look/ToScaleRows';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink } from '@/components/look/Sheet';
import { PIC } from '@/lib/pictures';

const PATH = '/oregon-coast-bridges';
/** the eleventh McCullough bridge stands on the old road beside US 101 */
const ROCKY_CREEK = 'OR-01089 009F13003';
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const listOf = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
const num = (n: number) => WORDS[n] ?? String(n);

function facts() {
  const r = road('oregon-coast');
  const all = r.rows;
  // the ones with a name, on the Register, or 500 feet and longer
  const big = all.filter((b) => (b.named && b.lengthFt >= 160) || b.register === 1 || b.lengthFt >= 500);
  const landmarks = all.filter((b) => b.register === 1);
  const first = all.find((b) => famousOf(b.id))!;
  return { r, all, big, landmarks, first, fame: famousOf(first.id)! };
}
const feetOf = (b: RoadBridge) => famousOf(b.id)?.length.ft ?? b.lengthFt;
const the = (b: RoadBridge) => (b.named ? `the ${b.call.replace(/^the /i, '')}` : `the bridge over ${b.call}`);

export function generateMetadata(): Metadata {
  return pageMeta({
    title: 'Oregon Coast Bridges: All the Big Ones on US 101, in Order',
    description: 'The bridges of US 101 from Astoria to Brookings by milepost: Astoria–Megler, Yaquina Bay, Siuslaw, McCullough, Rogue River. Length, type, year, rating.',
    url: SITE + PATH,
    picture: PIC.oregon,
  });
}

export default function OregonCoastPage() {
  const { r, all, big, landmarks, first, fame } = facts();
  const n = all.length;
  const rocky = getRecord(ROCKY_CREEK)!;
  const long = [...big].sort((a, b) => feetOf(b) - feetOf(a));
  const open = big.filter((b) => /Movable/.test(b.design));
  const kind = (b: RoadBridge) => (/Bascule/.test(b.design) ? 'a bascule' : /Swing/.test(b.design) ? 'a swing span' : 'a lift span');
  const poor = big.filter((b) => b.cond === 'poor');
  const years = landmarks.map((b) => b.year!);
  const url = SITE + PATH;
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Oregon', href: '/state/or' }, { label: 'Oregon Coast' }];

  const faq: [string, string][] = [
    [
      'How many bridges are on the Oregon coast?',
      `US 101 has ${n} between the Columbia River and the California line, by the mileposts in the federal inventory, sections of one bridge counted once. ${big.length} of them are listed here: the ones with a name, on the National Register, or 500 feet and longer.`,
    ],
    [
      'What is the longest bridge on the Oregon coast?',
      `The Astoria–Megler Bridge over the mouth of the Columbia, ${formatNumber(Math.round(feetOf(first)))} feet (${(feetOf(first) / 5280).toFixed(1)} miles). Next are ${the(long[1])} (${formatNumber(Math.round(feetOf(long[1])))} feet) and ${the(long[2])} (${formatNumber(Math.round(feetOf(long[2])))} feet).`,
    ],
    [
      'Who designed the Oregon coast bridges?',
      `Conde B. McCullough designed the famous ones. The National Register of Historic Places listed eleven of them together on August 5, 2005, under the title “McCullough, C. B., Major Oregon Coast Highway Bridges”: ${num(landmarks.length)} on US 101 and the Rocky Creek Bridge on the old loop road south of Depoe Bay.`,
    ],
    ['Which bridges on the Oregon coast open for ships?', `${cap(num(open.length))} on US 101: ${listOf(open.map((b) => `${the(b)} (${kind(b)})`))}.`],
    ['What is the oldest big bridge on the Oregon Coast Highway?', `The Depoe Bay Bridge of ${Math.min(...years)}. The Rocky Creek Bridge, bypassed by today's road, was built the same year.`],
    [
      'Are any of the big Oregon coast bridges in poor condition?',
      poor.length ? `${cap(num(poor.length))} of the ${big.length} ${poor.length === 1 ? 'has' : 'have'} a main part rated 4 or lower out of 9: ${listOf(poor.map(the))}. Poor is a call for repair, not a sign that a bridge is unsafe to cross.` : `None of the ${big.length}.`,
    ],
  ];

  return (
    <>
      <PageJsonLd
        headline="The big bridges of the Oregon Coast Highway, in order"
        description="The bridges of US 101 along the Oregon coast from Astoria to Brookings, with milepost, length, type, year and condition."
        url={url}
        picture={PIC.oregon}
        crumbs={crumbs}
        faq={faq}
        extra={[
          {
            '@type': 'ItemList',
            name: 'Big bridges on US 101 along the Oregon coast, north to south',
            numberOfItems: big.length,
            itemListElement: big.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b.named ? b.call : `US 101 over ${b.call}`, ...(b.page ? { url: SITE + bridgePath(b.id) } : {}) })),
          },
        ]}
      />
      <PageHead
        crumbs={crumbs}
        title={
          <>
            US 101 crosses {n} bridges on the Oregon coast. {cap(num(landmarks.length))} are Conde McCullough&apos;s landmarks.
          </>
        }
        lede={
          <p className="m-0">
            The {big.length} big ones in order from Astoria to Brookings, with the length, age, traffic and rating of each. The longest is <TextLink href={famousPath(fame)}>Astoria–Megler</TextLink>, {(feetOf(first) / 5280).toFixed(1)} miles; McCullough&apos;s ten went up
            between {Math.min(...years)} and {Math.max(...years)}.
          </p>
        }
      >
        <div className="grid grid-cols-1 items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <figure className="m-0 flex flex-col gap-2 lg:sticky lg:top-8">
            <RiverMap river={{ ...r, rows: big }} mark={first} car="left" />
            <figcaption className="text-[15px] text-ink-2">One dot per big bridge along US 101. Red: rated poor. Select a dot for its record.</figcaption>
          </figure>
          <section aria-labelledby="mccullough">
            <h2 id="mccullough" className="m-0 font-cond text-[28px] font-bold leading-tight">
              McCullough&apos;s {num(landmarks.length + 1)}, north to south, drawn to one scale
            </h2>
            <ToScaleRows
              feetOnly
              mark="none"
              rows={[
                ...landmarks.map((b) => ({ rank: 0, name: b.call, state: b.call.startsWith(b.over.split(' ')[0]) || /^Ten Mile/.test(b.call) ? '' : b.over, miles: b.lengthFt / 5280, feet: b.lengthFt, href: bridgePath(b.id), note: String(b.year), lat: b.lat! })),
                { rank: 0, name: 'Rocky Creek Bridge', state: 'on Otter Crest Loop', miles: (rocky.lengthFt ?? 0) / 5280, feet: rocky.lengthFt ?? 0, href: bridgePath(ROCKY_CREEK), note: String(rocky.yearBuilt), lat: rocky.lat! },
              ].sort((a, b) => b.lat - a.lat)}
            />
          </section>
        </div>
      </PageHead>

      <Band id="in-order" title="The big bridges from Astoria to Brookings" lede={<p className="m-0">Mileposts are the state&apos;s own, written into each record&apos;s number; they start at the Columbia. A bridge without a name of its own goes by the water it crosses.</p>}>
        <RoadTable
          rows={big}
          mile="Milepost"
          caption="Big bridges on US 101 along the Oregon coast from north to south"
          stretches={[
            { key: 'north', title: 'North Coast', from: 'Clatsop and Tillamook counties' },
            { key: 'central', title: 'Central Coast', from: 'Lincoln and Lane counties' },
            { key: 'south', title: 'South Coast', from: 'Douglas, Coos and Curry counties' },
          ]}
        />
      </Band>

      <Questions title="Questions about the Oregon coast bridges" faq={faq} />

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              The {n} bridges are filed under <Fig>{r.records}</Fig> records of the 2025 National Bridge Inventory. The Astoria–Megler Bridge alone takes {num(first.ids.length)} on the Oregon side, the McCullough Memorial and Yaquina Bay bridges three each.
            </>,
            <>
              The {n - big.length} left out of the table are short: creek crossings, sloughs and half viaducts along the cliffs.
            </>,
            <>
              The <TextLink href={bridgePath(ROCKY_CREEK)}>Rocky Creek Bridge</TextLink>, also called the Ben Jones Bridge, stands on Otter Crest Loop, the old road beside US 101 south of Depoe Bay. Lengths include the approaches.
            </>,
            <>The National Register listing dates and the group title are from the National Park Service&apos;s list of May 2026.</>,
          ]}
        />
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href={famousPath(fame)}>Astoria–Megler Bridge</TextLink>
          <TextLink href="/state/or">Oregon bridges</TextLink>
          <TextLink href="/covered-bridges/or">Covered bridges in Oregon</TextLink>
          <TextLink href="/longest-bridges/or">Longest bridges in Oregon</TextLink>
          <TextLink href="/big-sur-bridges">Big Sur bridges</TextLink>
          <TextLink href="/florida-keys-bridges">Florida Keys bridges</TextLink>
        </p>
      </Band>

      <TitleBlock drawing="US 101 bridges, Oregon coast" source="FHWA National Bridge Inventory 2025, National Park Service, US Census Bureau" sheet={r.records} scale="Map and bars to scale" />
      <DataSourceFooter />
    </>
  );
}
