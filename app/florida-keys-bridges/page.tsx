import type { Metadata } from 'next';
import { formatNumber } from '@/lib/data';
import { getRecord } from '@/lib/records';
import { pageMeta } from '@/lib/page-meta';
import { road, type RoadBridge } from '@/lib/roads';
import { famousOf, famousPath } from '@/lib/famous';
import { stateLists } from '@/lib/state-lists';
import { SITE, bridgePath } from '@/lib/urls';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import RoadTable from '@/components/RoadTable';
import Questions from '@/components/look/Questions';
import RiverMap from '@/components/look/RiverMap';
import RoadStrip from '@/components/look/RoadStrip';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink } from '@/components/look/Sheet';
import { famousPicture } from '@/lib/pictures';

const PATH = '/florida-keys-bridges';
const PICTURE = famousPicture({ slug: 'seven-mile-bridge', ref: 'the Seven Mile Bridge' }, 'girder bridge over turquoise water');
const CARD_SOUND = 'FL-904990';

function facts() {
  const r = road('florida-keys');
  const rows = r.rows;
  const long = [...rows].sort((a, b) => b.lengthFt - a.lengthFt);
  const miles = rows.reduce((n, b) => n + b.lengthFt, 0) / 5280;
  const by = (c: string) => rows.filter((b) => b.cond === c).length;
  return { r, rows, long, miles, good: by('good'), fair: by('fair'), poor: by('poor'), n: rows.length };
}
const mi = (ft: number) => (ft / 5280).toFixed(1);
const at = (b: RoadBridge) => `mile marker ${Number(b.mile.toFixed(1))}`;

export function generateMetadata(): Metadata {
  const { n, miles } = facts();
  return pageMeta({
    title: `Florida Keys Bridges: All ${n} on the Overseas Highway, in Order`,
    description: `Every bridge on US 1 from the mainland to Key West by mile marker: ${n} over water, ${miles.toFixed(1)} miles in all. Seven Mile, Long Key, Bahia Honda and the rest.`,
    url: SITE + PATH,
    picture: PICTURE,
  });
}

export default function FloridaKeysPage() {
  const { r, rows, long, miles, good, fair, poor, n } = facts();
  const [first, second, third] = long;
  const seven = famousOf(first.id)!;
  const draw = rows.find((b) => /Movable/.test(b.design))!;
  const start = rows[0];
  const sound = getRecord(CARD_SOUND);
  const county = stateLists('FL')?.counties.find((c) => c.fips === '087');
  const eighties = rows.filter((b) => b.year && b.year >= 1978 && b.year <= 1982).length;
  const oldest = [...rows].sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999));
  const newest = [...rows].sort((a, b) => (b.year ?? 0) - (a.year ?? 0))[0];
  const busy = [...rows].sort((a, b) => (b.adt ?? 0) - (a.adt ?? 0))[0];
  const gaps = rows.slice(1).map((b, i) => ({ a: rows[i], b, d: rows[i].mile - b.mile })).sort((x, y) => y.d - x.d)[0];
  const url = SITE + PATH;
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Florida', href: '/state/fl' }, { label: 'Florida Keys' }];

  const faq: [string, string][] = [
    [
      'How many bridges are in the Florida Keys?',
      `${n} on the Overseas Highway, US 1, between Jewfish Creek at mile marker 107 and Key West: bridges over water, twin spans counted once.${county ? ` All of Monroe County, side roads and Everglades included, has ${formatNumber(county.total)} highway bridges in the federal inventory.` : ''}`,
    ],
    [
      'What is the longest bridge in the Florida Keys?',
      `Seven Mile Bridge, between Marathon and Little Duck Key: ${formatNumber(Math.round(first.lengthFt))} feet, or ${(first.lengthFt / 5280).toFixed(2)} miles, opened in ${first.year}. ${second.call} follows with ${mi(second.lengthFt)} miles and ${third.call} with ${mi(third.lengthFt)}.`,
    ],
    ['How many miles of bridges are there on the way to Key West?', `${miles.toFixed(1)} miles, adding up the ${n} lengths in the inventory. That is about a fifth of the 107 miles from Jewfish Creek to the end of the road.`],
    [
      'Which bridge connects the Florida Keys to the mainland?',
      `There are two ways in. US 1 crosses Jewfish Creek on a bridge of ${mi(start.lengthFt)} miles, built in ${start.year}.${sound ? ` Card Sound Road crosses farther east on the Card Sound Bridge, ${formatNumber(Math.round(sound.lengthFt ?? 0))} feet, built in ${sound.yearBuilt}${sound.toll ? ' and filed as a toll bridge' : ''}.` : ''}`,
    ],
    ['Is there a drawbridge on the way to Key West?', `One: the ${draw.call} at ${at(draw)}, a bascule bridge of ${formatNumber(Math.round(draw.lengthFt))} feet built in ${draw.year}. Every other bridge on the road is fixed.`],
    [
      'What condition are the Florida Keys bridges in?',
      `${poor ? `${poor} of the ${n} are rated poor.` : `None of the ${n} is rated poor`}: ${good} are good and ${fair} fair on the last inspections in the 2025 inventory. Seven Mile Bridge is fair, with ${first.rating} of 9 as its lowest score.`,
    ],
    [
      'How old are the bridges in the Florida Keys?',
      `${eighties} of the ${n} were built between 1978 and 1982. The oldest on the road is the ${oldest[0].call} of ${oldest[0].year}, the newest the ${newest.call} of ${newest.year}.`,
    ],
  ];

  return (
    <>
      <PageJsonLd
        headline={`The ${n} bridges of the Florida Keys, in order`}
        description={`The bridges of the Overseas Highway from the mainland to Key West, with mile marker, length, year, traffic and condition.`}
        url={url}
        picture={PICTURE}
        crumbs={crumbs}
        faq={faq}
        extra={[
          {
            '@type': 'ItemList',
            name: 'Bridges on the Overseas Highway, mainland to Key West',
            numberOfItems: n,
            itemListElement: rows.map((b) => ({ '@type': 'ListItem', position: b.no, name: b.named ? b.call : `US 1 over ${b.call}`, ...(b.page ? { url: SITE + bridgePath(b.id) } : {}) })),
          },
        ]}
      />
      <PageHead
        crumbs={crumbs}
        title={
          <>
            {n} bridges carry the Overseas Highway through the Florida Keys. Together they run {miles.toFixed(1)} miles.
          </>
        }
        lede={
          <p className="m-0">
            In order from the mainland to Key West, by mile marker, with the length, age, traffic and rating of each. The longest, <TextLink href={famousPath(seven)}>Seven Mile Bridge</TextLink>, runs {mi(first.lengthFt)} miles between Marathon and
            Little Duck Key. {poor ? `${poor} are rated poor.` : 'None of them is rated poor.'}
          </p>
        }
      >
        <figure className="m-0 flex flex-col gap-2">
          <RiverMap river={r} mark={first} car="below" />
          <figcaption className="text-[15px] text-ink-2">One dot per bridge along US 1. Select a dot for its record. The small keys are drawn as the road&apos;s own strip of land.</figcaption>
        </figure>
      </PageHead>

      <Band
        id="strip"
        title="The road to Key West, mile by mile"
        lede={
          <p className="m-0">
            Black where US 1 is a bridge, grey where it runs on land, to scale. The longest stretch without a bridge is on Key Largo: {gaps.d.toFixed(0)} miles between the {gaps.a.call.replace(/^the /i, '')} and the {gaps.b.call}.
          </p>
        }
      >
        <RoadStrip rows={rows} from={108} to={0} name="The Overseas Highway" />
      </Band>

      <Band id="in-order" title={`All ${n} bridges from the mainland to Key West`} lede={<p className="m-0">The mile marker is the one written into each record; the numbers count down to Key West. A bridge without a name of its own goes by the channel it crosses.</p>}>
        <RoadTable
          rows={rows}
          mile="Mile marker"
          caption="Bridges on the Overseas Highway from the mainland to Key West"
          stretches={[
            { key: 'upper', title: 'Upper Keys', from: 'Key Largo to Lower Matecumbe Key' },
            { key: 'middle', title: 'Middle Keys', from: 'Craig Key to Little Duck Key' },
            { key: 'lower', title: 'Lower Keys', from: 'Little Duck Key to Key West' },
          ]}
        />
      </Band>

      <Questions title="Questions about the bridges of the Florida Keys" faq={faq} />

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              The {n} bridges are filed under <Fig>{r.records}</Fig> records of the 2025 National Bridge Inventory; five of them have a separate span for each direction.
            </>,
            <>Left out because they cross no water: two underpasses for Key deer on Big Pine Key (mile markers 31.4 and 32.4) and the overpass at the naval base on Boca Chica Key.</>,
            <>
              The busiest is over {busy.over}, {at(busy)}: <Fig>{formatNumber(busy.adt!)}</Fig> vehicles a day. Seven Mile Bridge carries {formatNumber(first.adt!)}.
            </>,
            <>The old railroad bridges beside the road at Long Key, Bahia Honda and Seven Mile carry no public road, so the inventory does not hold them.</>,
          ]}
        />
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href={famousPath(seven)}>Seven Mile Bridge</TextLink>
          <TextLink href="/longest-bridges/fl">Longest bridges in Florida</TextLink>
          <TextLink href="/state/fl">Florida bridges</TextLink>
          <TextLink href="/city/fl/key-west">Bridges in Key West</TextLink>
          <TextLink href="/oregon-coast-bridges">Oregon Coast bridges</TextLink>
          <TextLink href="/big-sur-bridges">Big Sur bridges</TextLink>
          <TextLink href="/rivers">Bridges by river</TextLink>
        </p>
      </Band>

      <TitleBlock drawing="Overseas Highway bridges" source="FHWA National Bridge Inventory 2025, US Census Bureau" sheet={r.records} scale="Map and strips to scale" />
      <DataSourceFooter />
    </>
  );
}
