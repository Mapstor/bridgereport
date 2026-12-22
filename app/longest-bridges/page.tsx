import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { byHeight, famous, famousPath, feet, longText } from '@/lib/famous';
import { getAllStateAbbrs, getStateName, formatNumber } from '@/lib/data';
import { getUsMap, getRegionLand } from '@/lib/albers';
import { getRecord } from '@/lib/records';
import { nationalLongest, stateLists, longestIn, lengthPhrase, lengthNotes, refTo, type Crossing } from '@/lib/state-lists';
import { SITE, bridgePath } from '@/lib/urls';
import RankingJsonLd from '@/components/RankingJsonLd';
import CrossingTable from '@/components/CrossingTable';
import DataSourceFooter from '@/components/DataSourceFooter';
import DriveHero from '@/components/look/DriveHero';
import ToScaleRows, { type ScaleRow } from '@/components/look/ToScaleRows';
import DotMap, { type MapDot } from '@/components/look/DotMap';
import Closeup, { type CloseupDot } from '@/components/look/Closeup';
import StateBars from '@/components/look/StateBars';
import Questions from '@/components/look/Questions';
import Diagrams from '@/components/look/Diagrams';
import { LIST_DIAGRAMS } from '@/lib/diagrams';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, type Crumb, hide } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';
import { PIC } from '@/lib/pictures';
import { pageMeta } from '@/lib/page-meta';

const MI = 5280;
const url = `${SITE}/longest-bridges`;
const title = 'Longest Bridge in the US: The 100 Longest Bridges, Mapped';
const description =
  'The longest bridge in the US is the Lake Pontchartrain Causeway, 24.1 miles. The 100 longest by length, on a map, plus the longest bridge in every state.';

export const metadata: Metadata = pageMeta({ title, description, url, picture: PIC.longest });

const placeName = (st: string) => (st === 'DC' ? 'Washington, D.C.' : getStateName(st) ?? st);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const miles = (b: Crossing) => b.lengthFt / MI;
const statesOf = (b: Crossing) => [...new Set(b.ids.map((i) => i.slice(0, 2)))];
const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">{children}</a>
);

/** the ten longest in a few sentences each: what the inventory files, and what their owners and builders say */
const ABOUT: Record<string, ReactNode> = {
  'LA-625230123900732': (
    <>
      Two parallel spans join Metairie, next to New Orleans, with Mandeville on the north shore. The first opened on August 30, 1956, the second in 1969. Most of it runs only
      about 10 feet above the lake, on more than 9,000 piles, <Out href="https://thecauseway.us/about-the-bridge/">says the commission that runs it</Out>, and a drawbridge near the north shore lets tall boats through.
    </>
  ),
  'LA-624804520100002': <>Interstate 55 on low concrete trestles through the swamp between Lake Maurepas and Lake Pontchartrain, built from 1975 to 1979. No bridge in the country has more road surface.</>,
  'LA-612404500700651': <>Interstate 10 between Baton Rouge and Lafayette, built in 1971 and 1972. It stands in the swamp of the Atchafalaya Basin and rises for two shipping channels, the Atchafalaya River and Whiskey Bay.</>,
  'LA-024504501400002': <>Interstate 10 west of New Orleans, built in 1972. It crosses the Bonnet Carré Spillway, the flood channel that lets the Mississippi into Lake Pontchartrain at high water, and the swamp beside it.</>,
  'LA-022900000020469': (
    <>
      A two-lane toll road on stilts from Leeville to Port Fourchon on the Gulf, finished in December 2011. The state is building it on north to Golden Meadow and{' '}
      <Out href="https://dotd.la.gov/about/office-of-the-secretary/louisiana-transportation-authority/lta-projects/la-1-improvements">expects to finish in 2027</Out>.
    </>
  ),
  'AL-011931': <>Interstate 10 across the top of Mobile Bay, between Mobile and the bay&apos;s eastern shore. Two parallel bridges, built in 1978.</>,
  'CA-35 0054': (
    <>
      The longest bridge in California, opened in October 1967 across the south part of San Francisco Bay. It has 1.9 miles of high steel spans over the ship channel and 5.1 miles of low trestle,{' '}
      <Out href="https://mtc.ca.gov/operations/programs-projects/bridges/san-mateo-hayward-bridge">by the count of the region&apos;s transportation commission</Out>, and carries 120,000 vehicles a day.
    </>
  ),
  'FL-900101': (
    <>
      US 1 in the Florida Keys, west of Marathon. It opened in 1982 beside the old railroad bridge and stands on 264 spans, <Out href="https://www.figgbridge.com/seven-mile-bridge">says the firm that designed it</Out>.
    </>
  ),
  'AL-012322': <>Interstate 65 over the river delta north of Mobile, built in 1980 as two bridges side by side. Each runs low through the swamp and climbs to a steel arch of 800 feet.</>,
  'LA-025504240708361': <>US 90 on two parallel viaducts over drainage canals, Louisiana Highway 20 and a railroad, built in 1995.</>,
};

export default function LongestBridgesPage() {
  const all = nationalLongest();
  const N = all.length;
  const ten = all.slice(0, 10);
  const top = all[0];
  const names: Record<string, string> = Object.fromEntries(getAllStateAbbrs().map((st) => [st, placeName(st)]));

  const rows: ScaleRow[] = ten.map((b, i) => ({
    rank: i + 1,
    name: b.title,
    state: statesOf(b).map((x) => names[x]).join(', '),
    miles: miles(b),
    feet: b.lengthFt,
    href: bridgePath(b.id),
    note: b.sections ? `filed as ${b.sections} records end to end` : undefined,
  }));

  // facts for the notes
  const over10 = all.filter((b) => miles(b) >= 10);
  const over3 = all.filter((b) => miles(b) >= 3);
  const sum = all.reduce((a, b) => a + miles(b), 0);
  const poor = all.filter((b) => b.rating != null && b.rating <= 4);
  const per = new Map<string, number>();
  for (const b of all) for (const st of statesOf(b)) per.set(st, (per.get(st) ?? 0) + 1);
  const byState = [...per].sort((a, b) => b[1] - a[1]);
  const oldest = all.filter((b) => b.year).reduce((a, b) => ((b.year as number) < (a.year as number) ? b : a));

  // the longest bridge of every state
  const perState = getAllStateAbbrs()
    .map((st) => ({ st, name: names[st], list: stateLists(st)?.longest ?? [] }))
    .filter((x) => x.list.length && x.list[0].lengthFt >= 500)
    .map((x) => ({ ...x, ...longestIn(x.list) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  // US dot map (contiguous states), drawn at build time
  const usMap = getUsMap();
  const offMap = new Set(['AK', 'HI', 'PR', 'GU', 'VI']);
  const mapped = all.map((b, i) => ({ b, rank: i + 1 })).filter(({ b }) => b.lat != null && b.lon != null && !offMap.has(b.id.slice(0, 2)));
  const dots: MapDot[] = mapped
    .map(({ b, rank }) => {
      const [x, y] = usMap.project(b.lon as number, b.lat as number);
      return { key: b.id, href: bridgePath(b.id), title: `${rank}. ${b.title}: ${lengthPhrase(b.lengthFt)}`, x, y, r: 2.2 + Math.sqrt(miles(b)) * 1.9, highlight: rank <= 10, enter: ((N - rank) / N) * 70 };
    })
    .reverse(); // shortest first, longest drawn on top

  // Southeast Louisiana close-up; the Causeway's two records carry its two ends
  const region = getRegionLand('se-louisiana-land.json');
  const [vx, vy, vw, vh] = region.viewBox.split(' ').map(Number);
  const byKey = new Map(all.map((b) => [b.id, b]));
  const closeDots: CloseupDot[] = dots
    .map((d) => ({ key: d.key, x: d.x, y: d.y, r: 0.35 + Math.sqrt(miles(byKey.get(d.key)!)) * 0.22, highlight: d.highlight }))
    .filter((d) => d.x > vx + d.r && d.x < vx + vw - d.r && d.y > vy + d.r && d.y < vy + vh - d.r); // none cut by the frame
  const ends = top.ids
    .map((i) => getRecord(i))
    .filter((r) => r?.lat != null && r?.lon != null)
    .sort((a, b) => (a!.lat as number) - (b!.lat as number));
  const south = ends.length ? usMap.project(ends[0]!.lon as number, ends[0]!.lat as number) : null;
  const north = ends.length > 1 ? usMap.project(ends[ends.length - 1]!.lon as number, ends[ends.length - 1]!.lat as number) : null;
  const mid = south && north ? [(south[0] + north[0]) / 2, (south[1] + north[1]) / 2] : null;

  const guinness = lengthNotes('LA')[0];
  const cbbt = lengthNotes('VA')[0];
  const both = (b: Crossing) => `${miles(b).toFixed(1)} miles (${formatNumber(Math.round(b.lengthFt))} feet)`;

  const deck = famous('manchac-swamp-bridge')!.ids.reduce((n, i) => n + (getRecord(i)?.deckArea ?? 0) * 10.7639, 0);
  const acres = Math.round(deck / 43560);
  const at = (id: string) => all.find((b) => b.ids.includes(id))!;
  const far = (b: Crossing) => `${miles(b).toFixed(1)} miles`;
  const keys = at('FL-900101');
  const dare = at('NC-000000000550054');
  // how many of the longest, counted from the top, stand in the leading state
  const lead = byState[0][0];
  const run = all.findIndex((b) => !statesOf(b).includes(lead));
  const count = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

  // "biggest" and "largest" are asked as often as "longest"; each measure has a winner of its own
  const [tower] = byHeight('tall');
  const [high] = byHeight('high');
  const wide = famous('verrazzano-narrows-bridge')!;
  const mac = famous('mackinac-bridge')!;
  const biggest: { by: string; name: string; href: string; figure: string; more: string; list: [string, string] }[] = [
    { by: 'Longest from end to end', name: top.title, href: bridgePath(top.id), figure: far(top), more: 'Louisiana', list: ['The 100 longest', '#list'] },
    { by: 'Most road surface', name: 'Manchac Swamp Bridge', href: '/famous-bridges/manchac-swamp-bridge', figure: `${acres} acres`, more: 'Louisiana, both spans together', list: ['About the bridge', '/famous-bridges/manchac-swamp-bridge'] },
    { by: 'Longest single span', name: wide.name, href: famousPath(wide), figure: feet(wide.span!.ft), more: 'New York, between the towers', list: ['The 100 longest spans', '/longest-span-bridges'] },
    { by: 'Tallest towers', name: tower.name, href: `/famous-bridges/${tower.slug}`, figure: feet(tower.ft), more: 'California, above the water', list: ['The tallest bridges', '/tallest-bridges'] },
    { by: 'Highest deck', name: high.name, href: `/famous-bridges/${high.slug}`, figure: feet(high.ft), more: 'Colorado, above the Arkansas River', list: ['The highest bridges', '/tallest-bridges'] },
  ];
  const faq: [string, string][] = [
    ['What is the longest bridge in the United States?', `${cap(refTo(top))} in Louisiana: ${both(top)} across Lake Pontchartrain, between Metairie and Mandeville. Its two parallel spans opened in ${top.built.replace(', ', ' and ')}.`],
    ['Where is the longest bridge in the US?', `In southeast Louisiana, just outside New Orleans. ${cap(refTo(top))} starts in Metairie, crosses Lake Pontchartrain from south to north and ends in Mandeville.`],
    [
      'What are the second and third longest bridges in the US?',
      `${cap(refTo(all[1]))} comes second, ${far(all[1])} of Interstate 55 northwest of New Orleans, and ${refTo(all[2])} on Interstate 10 between Baton Rouge and Lafayette third, ${far(all[2])}. Both are in Louisiana.`,
    ],
    ['What are the ten longest bridges in the US?', `${ten.map((b, i) => `${i + 1}. ${b.title} (${statesOf(b).join('/')}), ${miles(b).toFixed(1)} miles`).join('; ')}.`],
    [
      'What state has the longest bridge?',
      `${names[lead]}. It has the ${count[run] ?? run} longest bridges in the country and ${byState[0][1]} of the ${N} longest. ${names[byState[1][0]]} has ${byState[1][1]} of them and ${names[byState[2][0]]} ${byState[2][1]}.`,
    ],
    [
      'What is the longest bridge in North America?',
      `The same one: ${refTo(top)}, ${far(top)}. Canada's Confederation Bridge between New Brunswick and Prince Edward Island is 12.9 kilometers long, 8 miles.`,
    ],
    [
      'What is the longest bridge over water in the US?',
      `${cap(refTo(top))}, which is over the open lake for nearly all of its ${far(top)}. Guinness World Records lists it as the longest continuous bridge over water in the world. The runner-up, ${refTo(all[1])}, stands mostly in swamp.`,
    ],
    [
      'What is the longest bridge on the East Coast?',
      `Counting the Florida Keys, ${refTo(keys)}, ${far(keys)}. North of Florida it is ${refTo(dare)} to Roanoke Island in North Carolina, ${far(dare)}.`,
    ],
    ['Is the Chesapeake Bay Bridge–Tunnel longer?', 'From shore to shore it measures 17.6 miles, but two tunnels interrupt it, so it is not one bridge. Its longest unbroken trestle is 4.6 miles.'],
    [
      'What is the longest suspension bridge in the US?',
      `By main span, ${wide.ref} in New York, ${feet(wide.span!.ft)} between its towers. ${cap(mac.ref)} in Michigan is longer from end to end, ${longText(mac.length)} with its approaches, on a main span of ${feet(mac.span!.ft)}.`,
    ],
    [
      'What is the biggest bridge in the US?',
      `By length it is ${refTo(top)}, ${far(top)}. By road surface it is Louisiana's Manchac Swamp Bridge, with ${acres} acres on its two spans. The largest single span is the ${wide.name}'s, ${feet(wide.span!.ft)}, and the tallest towers are the ${tower.name}'s, ${feet(tower.ft)}.`,
    ],
    [
      'What is the longest bridge in the world?',
      `The Danyang–Kunshan Grand Bridge in China, which carries a railroad: 164 kilometers, or 102 miles, says Guinness World Records. That is more than four times the length of ${refTo(top)}.`,
    ],
    ['How is the length of a bridge measured?', 'Here it is structure length in the National Bridge Inventory: the deck from abutment to abutment. Bridges filed as several records end to end are added up; parallel spans count once.'],
  ];
  const crumbs: Crumb[] = [{ label: 'Home', href: '/' }, { label: 'Longest bridges' }];

  return (
    <>
      <RankingJsonLd
        headline="Longest Bridges in the United States"
        description={`The ${N} longest highway bridges in the United States by structure length, and the longest bridge in every state, from the 2025 National Bridge Inventory.`}
        canonicalUrl={url}
        picture={PIC.longest}
        diagrams={[LIST_DIAGRAMS.longest]}
        csv="/data/longest-bridges.csv"
        items={all.map((b) => ({ id: b.id, title: b.title }))}
        listName="Longest bridges in the United States"
        listDescription={`The ${N} longest highway bridges in the United States, sections joined and parallel spans counted once, with length, longest span, year built, traffic and condition rating.`}
        measured={['Structure length', 'Longest span', 'Year built', 'Average daily traffic', 'Condition rating']}
        breadcrumbItems={crumbs}
        faq={faq}
      />

      <PageHead
        crumbs={crumbs}
        title={
          <>
            The longest bridge in the United States is the {top.title}: {miles(top).toFixed(1)}&nbsp;miles.
          </>
        }
        lede={
          <p className="m-0">
            Two parallel spans cross open water between Metairie and Mandeville, Louisiana. The federal inventory lists the longer one at{' '}
            {formatNumber(Math.round(top.lengthFt))} feet, abutment to abutment, and{' '}
            <a href={guinness.url} target="_blank" rel="noopener" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Guinness World Records</a>{' '}
            has it as the longest continuous bridge over water in the world.
          </p>
        }
      >
        <DriveHero miles={Math.round(miles(top) * 10) / 10} feet={Math.round(top.lengthFt)} fromLabel="Metairie, south shore" toLabel="Mandeville, north shore" ariaName={top.title} />
      </PageHead>

      <Band
        title="The ten longest bridges in the US, drawn to one scale"
        lede={
          <p className="m-0">
            Bridges the inventory files in pieces are joined here, and parallel spans count once at the longer one&apos;s length. Piers are drawn schematically.
          </p>
        }
      >
        <ToScaleRows rows={rows} />
        <p className="m-0 mt-3 max-w-[860px] border-l-4 border-ink pl-4 text-lg leading-normal text-ink-2">
          {cbbt.text}{' '}
          <a href={cbbt.url} target="_blank" rel="noopener" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">{cbbt.source}</a>
        </p>
      </Band>

      <Band title="The ten longest, one by one" lede={<p className="m-0">What each one crosses, when it was built and what makes it long.</p>}>
        <ol className="m-0 grid list-none grid-cols-1 gap-x-12 gap-y-7 p-0 md:grid-cols-2">
          {ten.map((b, i) => (
            <li key={b.id} className="border-t-2 border-ink pt-3">
              <h3 className="m-0 flex flex-col gap-x-4 font-cond text-[24px] font-bold leading-tight sm:flex-row sm:items-baseline sm:justify-between">
                <span>
                  {i + 1}. <TextLink href={bridgePath(b.id)}>{b.title}</TextLink>
                </span>
                <span className="whitespace-nowrap text-pencil">{far(b)}</span>
              </h3>
              <p className="m-0 mt-1.5 text-[17px] leading-normal text-ink-2">
                {ABOUT[b.id]}
              </p>
            </li>
          ))}
        </ol>
      </Band>

      <Band
        panel
        id="biggest"
        title="The biggest bridge in the US, measured five ways"
        lede={<p className="m-0">Biggest or largest can mean the length, the road surface, one span, the towers or the height. Each has a different winner.</p>}
      >
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule} ${hide(4, 5)}`}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '22%' }}>Measure</th>
                <th scope="col" style={{ width: '27%' }}>Bridge</th>
                <th scope="col" className={s.r} style={{ width: '14%' }}>Figure</th>
                <th scope="col" style={{ width: '21%' }}>Where</th>
                <th scope="col" style={{ width: '16%' }}>More</th>
              </tr>
            </thead>
            <tbody>
              {biggest.map((x) => (
                <tr key={x.by}>
                  <th scope="row">{x.by}</th>
                  <td>
                    <a href={x.href}>{x.name}</a>
                    <span className={`${s.under} ${s.narrow}`}>{x.more}</span>
                  </td>
                  <td className={s.r}>{x.figure}</td>
                  <td>{x.more}</td>
                  <td>
                    <a href={x.list[1]}>{x.list[0]}</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <section className="border-t-2 border-ink">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-1.5 px-6 pb-2 pt-10">
          <h2 className="m-0 font-cond text-[30px] font-bold leading-tight md:text-[36px]">Where the long bridges stand</h2>
          <p className="m-0 max-w-[860px] text-lg leading-normal text-ink-2">
            Each dot is one of the {N} longest, sized by length; select one to open its record. The ten longest are red.
          </p>
        </div>
        <figure className={`${s.map} mx-auto max-w-[1180px] px-6 pt-2`}>
          <DotMap
            width={usMap.width}
            height={usMap.height}
            statesPath={usMap.statesPath}
            dots={dots}
            label={mid ? { x: mid[0], y: mid[1], line1: 'Lake Pontchartrain', line2: `Causeway, ${miles(top).toFixed(1)} mi` } : undefined}
            ariaLabel={`Map of the contiguous United States with ${dots.length} of the longest bridges as dots, clustered along the Gulf Coast`}
          />
          <figcaption className="pt-2.5 text-[15px] text-ink-2">
            Dot size runs from {miles(all[N - 1]).toFixed(0)} to {Math.round(miles(top))} miles.
            {N > dots.length ? ` ${N - dots.length} outside the contiguous states or without a usable position ${N - dots.length === 1 ? 'is' : 'are'} not drawn.` : ''}
          </figcaption>
        </figure>
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 items-start gap-10 px-6 pb-11 pt-9 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-3">
            <h3 className="m-0 font-cond text-[28px] font-bold">Southeast Louisiana, up close</h3>
            <p className="m-0 text-[17px] leading-normal text-ink-2">
              The Causeway (red line) runs north across Lake Pontchartrain. Interstates 10 and 55 cross the swamps and spillways around it on
              miles of elevated deck, which is why Louisiana holds the {count[run] ?? run} longest bridges in the country.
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
            <p className="m-0 text-[17px] leading-normal text-ink-2">Of the {N} longest. A bridge between two states counts for both.</p>
            <StateBars bars={byState.slice(0, 8).map(([st, count]) => ({ name: names[st], href: `/longest-bridges/${st.toLowerCase()}`, count, highlight: st === top.id.slice(0, 2) }))} />
          </div>
        </div>
      </section>

      <Band
        id="list"
        title={`The ${N} longest bridges in the United States`}
        lede={<p className="m-0">Structure length, abutment to abutment, from the 2025 National Bridge Inventory. The rating is the lowest of the bridge&apos;s main elements on a 0–9 scale; 4 or lower is poor.</p>}
      >
        <CrossingTable rows={all} cols={['state', 'length', 'span', 'built', 'adt', 'rating']} stateNames={names} />
      </Band>

      <Band
        id="by-state"
        title="The longest bridge in every state"
        lede={<p className="m-0">Bridges over water lead where an elevated road is longer; the last column names the road. Select a state for its 100 longest.</p>}
      >
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule} ${hide(4)}`} style={{ minWidth: 760 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '17%' }}>State</th>
                <th scope="col" style={{ width: '38%' }}>Longest bridge</th>
                <th scope="col" className={s.r} style={{ width: '14%' }}>Length</th>
                <th scope="col" style={{ width: '31%' }}>Longer elevated road</th>
              </tr>
            </thead>
            <tbody>
              {perState.map((x) => (
                <tr key={x.st}>
                  <th scope="row">
                    <a href={`/longest-bridges/${x.st.toLowerCase()}`}>{x.name}</a>
                  </th>
                  <td>
                    <a href={bridgePath(x.lead.id)}>{x.lead.title}</a>
                  </td>
                  <td className={s.r}>
                    {formatNumber(Math.round(x.lead.lengthFt))} ft
                    {x.lead.lengthFt >= 2640 && <span className={s.under}>{miles(x.lead).toFixed(1)} mi</span>}
                  </td>
                  <td>{x.longer ? `${x.longer.title}, ${lengthPhrase(x.longer.lengthFt)}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              <Fig>{over10.length}</Fig> crossings run longer than 10 miles, and all are in Louisiana. <Fig>{over3.length}</Fig> run longer than three.
            </>,
            <>
              End to end, the {N} longest would reach <Fig>{formatNumber(Math.round(sum))}</Fig> miles.
            </>,
            <>
              <Fig>{poor.length}</Fig> of the {N} have a main element rated poor.
            </>,
            <>
              The oldest on the list is <TextLink href={bridgePath(oldest.id)}>{refTo(oldest)}</TextLink>, built in <Fig>{oldest.year}</Fig>.
            </>,
            <>
              Length is not span. A causeway can run for miles on spans of 50 feet; the <TextLink href="/longest-span-bridges">longest spans</TextLink> belong to suspension
              bridges whose decks are far shorter.
            </>,
            <>
              The inventory files a divided highway as two bridges and some long crossings as several. It lists the Atchafalaya Basin Bridge as seven records end to end; here it is one.
            </>,
            <>Published lengths can differ by a mile or so, mostly over where an approach ends. These are the lengths states file with the Federal Highway Administration.</>,
            <>Railroad bridges, footbridges and tunnels are not in the inventory, so none are ranked here.</>,
          ]}
        />
      </Band>

      <Band title="The ten longest, as a picture" lede={<p className="m-0">For a class, a report or another site.</p>}>
        <Diagrams items={[LIST_DIAGRAMS.longest]} page="/longest-bridges" />
      </Band>

      <Questions title="Questions about the longest bridges" faq={faq}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/longest-span-bridges">Longest spans</TextLink>
          <TextLink href="/most-trafficked-bridges">Busiest bridges</TextLink>
          <TextLink href="/oldest-bridges">Oldest bridges</TextLink>
          <TextLink href="/rivers">Bridges by river</TextLink>
          <TextLink href="/tallest-bridges">Tallest bridges</TextLink>
          <TextLink href="/scariest-bridges">Scariest bridges</TextLink>
          <TextLink href="/famous-bridges">Famous bridges</TextLink>
          <TextLink href="/compare-bridges">Compare two bridges</TextLink>
          <TextLink href="/types-of-bridges">Types of bridges</TextLink>
          <TextLink href="/rankings">Bridges by state</TextLink>
        </p>
      </Questions>

      <TitleBlock drawing="Longest bridges in the U.S." sheet={N} />
      <DataSourceFooter />
    </>
  );
}
