import type { Metadata } from 'next';
import { formatNumber } from '@/lib/data';
import { pageMeta } from '@/lib/page-meta';
import { allFamous, byHeight, famousPath, feet, shipRoom, sourceOf, type Ranked } from '@/lib/famous';
import { SITE, bridgePath } from '@/lib/urls';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import HeightRow, { type HeightItem, type Tower } from '@/components/look/HeightRow';
import Questions from '@/components/look/Questions';
import Diagrams from '@/components/look/Diagrams';
import { LIST_DIAGRAMS } from '@/lib/diagrams';
import { Band, Notes, PageHead, TextLink, TitleBlock, hide, tableClass } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';
import { PIC } from '@/lib/pictures';

const URL_ = `${SITE}/tallest-bridges`;
const TITLE = 'Tallest Bridges in the US, and the Highest, Drawn to Scale';
const DESCRIPTION = 'The Golden Gate Bridge is the tallest bridge in the US: 746 feet. The Royal Gorge Bridge is the highest: 956 feet up. Both rankings, with sources.';

export const metadata: Metadata = pageMeta({ title: TITLE, description: DESCRIPTION, url: URL_, picture: PIC.tallest });

const LINES: Record<string, [string[], Tower?]> = {
  'Golden Gate Bridge': [['Golden Gate'], 'portal'],
  'Gordie Howe International Bridge': [['Gordie', 'Howe'], 'y'],
  'Verrazzano-Narrows Bridge': [['Verrazzano-', 'Narrows'], 'portal'],
  'George Washington Bridge': [['George', 'Washington'], 'portal'],
  'Arthur Ravenel Jr. Bridge': [['Arthur', 'Ravenel Jr.'], 'diamond'],
  'Mackinac Bridge': [['Mackinac'], 'portal'],
  'Harbor Bridge': [['Harbor', 'Bridge, TX'], 'mast'],
  'San Francisco–Oakland Bay Bridge': [['Bay Bridge,', 'East Span'], 'mast'],
  'Long Beach International Gateway': [['Long Beach', 'Gateway'], 'mast'],
  'Tacoma Narrows Bridge': [['Tacoma', 'Narrows'], 'portal'],
  'Royal Gorge Bridge': [['Royal', 'Gorge']],
  "Mike O'Callaghan–Pat Tillman Memorial Bridge": [['Hoover', 'Dam Bridge']],
  'New River Gorge Bridge': [['New River', 'Gorge']],
  'Foresthill Bridge': [['Foresthill']],
  'Glade Creek (Phil G. McDonald) Bridge': [['Glade', 'Creek']],
  'Glen Canyon Dam Bridge': [['Glen Canyon', 'Dam']],
  'Rio Grande Gorge Bridge': [['Rio Grande', 'Gorge']],
  'Perrine Bridge': [['Perrine']],
  'Navajo Bridge': [['Navajo']],
  'Cold Spring Canyon Arch Bridge': [['Cold Spring', 'Canyon']],
};

const short = (x: Ranked) => x.name.replace(/ \(.*\)/, '').replace("Mike O'Callaghan–Pat Tillman Memorial Bridge", "O'Callaghan–Tillman Bridge at Hoover Dam");

const TextLinkOut = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} rel="noopener" className="underline decoration-1 underline-offset-2 hover:text-pencil">{children}</a>
);

function Name({ x }: { x: Ranked }) {
  return (
    <>
      {x.slug ? <TextLink href={famousPath({ slug: x.slug })}>{x.name}</TextLink> : x.name}
      <span className={s.under}>{[x.where, x.note].filter(Boolean).join('; ')}</span>
    </>
  );
}

function Heights({ rows, what }: { rows: Ranked[]; what: 'tall' | 'high' }) {
  return (
    <div className="overflow-x-auto border-t-2 border-ink">
      <table className={`${tableClass} ${hide(4, 6)}`}>
        <thead>
          <tr>
            <th scope="col" style={{ width: 52 }}>No.</th>
            <th scope="col">Bridge</th>
            <th scope="col" style={{ textAlign: 'right' }}>{what === 'tall' ? 'Towers' : 'Road'}</th>
            <th scope="col" style={{ textAlign: 'right' }}>{what === 'tall' ? 'Main span' : 'Length'}</th>
            <th scope="col" style={{ textAlign: 'right' }}>Year</th>
            <th scope="col" style={{ paddingLeft: 28 }}>Source of the height</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x, i) => (
            <tr key={x.name} id={`${what}-${i + 1}`} style={{ scrollMarginTop: 80 }}>
              <td>{i + 1}</td>
              <th scope="row" style={{ fontWeight: 600 }}><Name x={x} /></th>
              <td style={{ textAlign: 'right', fontWeight: 700, color: i === 0 ? '#c62828' : undefined }}>{x.about ? 'about ' : x.least ? 'over ' : ''}{formatNumber(x.ft)} ft</td>
              <td style={{ textAlign: 'right' }}>{what === 'tall' ? (x.span ? `${formatNumber(Math.round(x.span))} ft` : '—') : x.length ? `${formatNumber(Math.round(x.length))} ft` : '—'}</td>
              <td style={{ textAlign: 'right' }}>{x.year ?? '—'}</td>
              <td className="text-ink-2" style={{ paddingLeft: 28 }}>
                <a href={x.src.url} rel="noopener" className="underline decoration-1 underline-offset-2 hover:text-pencil">{x.src.name}</a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function TallestBridges() {
  const tall = byHeight('tall');
  const high = byHeight('high');
  const road = high.filter((x) => x.name !== 'Royal Gorge Bridge');
  const ships = shipRoom();
  const items = (rows: Ranked[], what: 'tall' | 'high'): HeightItem[] =>
    rows.map((x, i) => ({ key: x.name, lines: LINES[x.name]?.[0] ?? [x.name.replace(' Bridge', '')], ft: x.ft, about: x.about, href: x.slug ? famousPath({ slug: x.slug }) : `#${what}-${i + 1}`, tower: LINES[x.name]?.[1], carry: x.kind === 'suspension' ? 'hung' : x.kind === 'trussDeck' || x.kind === 'trussThru' ? 'truss' : 'arch' }));
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Tallest bridges' }];
  const lib = sourceOf('liberty');
  const skyway = allFamous().find((f) => f.slug === 'sunshine-skyway-bridge')!;

  const faq: [string, string][] = [
    ['What is the tallest bridge in the United States?', `The Golden Gate Bridge in California. Its two towers rise ${feet(tall[0].ft)} above the water. The ${tall[1].name} between Detroit and Windsor, open since July 27, 2026, is second at ${feet(tall[1].ft)}, and New York's ${tall[2].name} third at ${feet(tall[2].ft)}.`],
    ['What is the highest bridge in the United States?', `The Royal Gorge Bridge near Cañon City, Colorado, ${feet(high[0].ft)} above the Arkansas River. It stands in a private park. The highest on a public road is the ${short(road[0])}, ${feet(road[0].ft)} above the Colorado River, ahead of West Virginia's ${road[1].name} at ${feet(road[1].ft)}.`],
    ['What is the difference between the tallest and the highest bridge?', 'Tall is the size of the bridge itself, measured to the top of its towers. High is the drop under the road. The Golden Gate Bridge is the tallest, but its road is only some 220 feet above the water, and the Royal Gorge Bridge is the highest because of the canyon under it.'],
    ['What are the tallest and the highest bridge in the world?', 'The tallest is the Millau Viaduct in France, 1,104 feet (336.4 meters). The highest is the Huajiang Grand Canyon Bridge in China, open since September 2025: its road is 2,051 feet (625 meters) above the river.'],
    ['What is the tallest bridge in New York?', `The ${tall[2].name}, with towers of ${feet(tall[2].ft)}. The ${tall[3].name} is next at ${feet(tall[3].ft)}.`],
    ['What is the highest bridge in California?', `The Foresthill Bridge at Auburn: its road is ${feet(high.find((x) => x.slug === 'foresthill-bridge')!.ft)} above the North Fork of the American River.`],
    ['How tall is the Sunshine Skyway Bridge?', `Its two towers over Tampa Bay are ${feet(skyway.tower!.ft)} tall, and ships have ${feet(skyway.under!.ft)} of room under the road.`],
    ['What is the tallest bridge in Texas?', `The new Harbor Bridge in Corpus Christi. Its towers are ${feet(tall.find((x) => x.name === 'Harbor Bridge')!.ft)} tall. It opened on June 28, 2025.`],
    ['Which US bridge leaves the most room for ships?', `The ${ships[0].name}, ${feet(ships[0].ft)} above high water as filed in the federal inventory, then the ${ships[1].name} with ${feet(ships[1].ft)}.`],
  ];

  return (
    <>
      <PageJsonLd
        headline="The tallest and the highest bridges in the United States"
        description={DESCRIPTION}
        url={URL_}
        picture={PIC.tallest}
        crumbs={crumbs}
        faq={faq}
        extra={[
          { '@type': 'ItemList', name: 'Tallest bridges in the United States by tower height', numberOfItems: tall.length, itemListElement: tall.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: x.slug ? SITE + famousPath({ slug: x.slug }) : `${URL_}#tall-${i + 1}` })) },
          { '@type': 'ItemList', name: 'Highest bridges in the United States by the height of the road', numberOfItems: high.length, itemListElement: high.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: x.slug ? SITE + famousPath({ slug: x.slug }) : `${URL_}#high-${i + 1}` })) },
        ]}
      />
      <PageHead
        crumbs={crumbs}
        title={<>The Golden Gate is America&apos;s tallest bridge at {tall[0].ft} feet. The Royal Gorge is the highest at {high[0].ft}.</>}
        lede={
          <p className="m-0">
            <strong className="text-ink">Tall</strong> is the bridge itself, up to the top of its towers. <strong className="text-ink">High</strong> is how far the road is above the ground. The highest bridge on a public road is the one below Hoover Dam, {road[0].ft} feet over the Colorado River.
          </p>
        }
      >
        <HeightRow
          items={items(tall, 'tall')}
          what="tall"
          label={`Towers of the tallest US bridges side by side: ${tall.map((x) => `${x.name} ${x.ft} feet`).join(', ')}, and the Statue of Liberty, 305 feet.`}
          caption={<>Towers above the water, one scale. <span className="md:hidden">The numbers under them are those of the list below. </span>The Statue of Liberty is 305 feet from the ground to the torch (<a href={lib.url} rel="noopener" className="underline decoration-1 underline-offset-2 hover:text-pencil">{lib.name}</a>).</>}
        />
      </PageHead>

      <Band id="tallest" title={`The tallest: ${tall.length} bridges with towers over 500 feet`} lede={<p className="m-0">Height of the towers above the water, as the owner or the builder gives it. A bridge whose tower height nobody publishes is not in the list.</p>}>
        <Heights rows={tall} what="tall" />
      </Band>

      <Band id="highest" title={`The highest: ${high.length} bridges with the road 400 feet up or more`} lede={<p className="m-0">Height of the road above the river or the canyon floor.</p>}>
        <HeightRow
          items={items(high, 'high')}
          what="high"
          label={`Roads of the highest US bridges above their canyons: ${high.map((x) => `${x.name} ${x.ft} feet`).join(', ')}, and the Statue of Liberty, 305 feet.`}
          caption="From the river to the road, one scale. The canyons are schematic."
        />
        <Heights rows={high} what="high" />
      </Band>

      <Band id="ships" title={`The most room for ships: ${ships.length} bridges with 175 feet or more`} lede={<p className="m-0">Clearance over the shipping channel. Where the owner publishes no figure it is item 39 of the federal inventory. A bridge with neither is left out.</p>}>
        <ol className="m-0 list-none gap-x-12 p-0 sm:columns-2">
          {ships.map((x, i) => (
            <li key={x.name} className="flex break-inside-avoid items-baseline justify-between gap-4 border-b border-rule py-2 text-[17px]">
              <span><span className="tabular-nums text-ink-3">{i + 1}.</span> <TextLink href={x.slug ? famousPath({ slug: x.slug }) : bridgePath(x.id)}>{x.name}</TextLink> <span className="text-ink-3">{x.states}</span></span>
              <span className="flex-none font-semibold tabular-nums">{formatNumber(x.ft)} ft</span>
            </li>
          ))}
        </ol>
      </Band>

      <Band title="Side by side, as pictures" lede={<p className="m-0">For a class, a report or another site.</p>}>
        <Diagrams items={[LIST_DIAGRAMS.tallest, LIST_DIAGRAMS.highest]} page="/tallest-bridges" />
      </Band>

      <Questions title="Questions about tall bridges" faq={faq} />

      <Band panel title="General notes">
        <Notes
          items={[
            <>The federal inventory holds no tower heights and no canyon depths. That is why both rankings rest on what owners, builders and parks publish; every figure links to its page.</>,
            <>Two figures circulate for the Rio Grande Gorge Bridge. The one here is from the New Mexico Department of Transportation, which owns it.</>,
            <>Railroad bridges and footbridges are left out, except the Royal Gorge Bridge, which many people mean when they ask for the highest.</>,
            <>The world records: Millau from <TextLinkOut href="https://www.guinnessworldrecords.com/world-records/tallest-bridge">Guinness World Records</TextLinkOut>, Huajiang from <TextLinkOut href="https://www.cnn.com/travel/huajiang-bridge-china-tourism-intl-hnk">CNN</TextLinkOut>.</>,
            <>The Gordie Howe International Bridge and the Harbor Bridge in Corpus Christi opened after the 2025 inventory was filed.</>,
          ]}
        />
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/scariest-bridges">Scariest bridges</TextLink>
          <TextLink href="/famous-bridges">Famous bridges</TextLink>
          <TextLink href="/compare-bridges">Compare two bridges</TextLink>
          <TextLink href="/longest-span-bridges">Longest spans</TextLink>
          <TextLink href="/longest-bridges">Longest bridges</TextLink>
          <TextLink href="/types-of-bridges">Types of bridges</TextLink>
        </p>
      </Band>
      <TitleBlock drawing="Tallest and highest bridges" source="Owners and builders, linked by row; National Bridge Inventory 2025" scale="Heights to scale" sheet={tall.length + high.length} />
      <DataSourceFooter />
    </>
  );
}
