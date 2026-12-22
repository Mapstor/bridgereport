import { notFound, permanentRedirect } from 'next/navigation';
import Link from '@/components/Link';
import { coveredPage } from '@/lib/covered';
import { getStateName, getState, getNational, getCountyName, formatNumber, formatPct } from '@/lib/data';
import { getInkMap } from '@/lib/inkmap';
import { CONTENT_LASTMOD } from '@/lib/lastmod';
import { citiesOf, cityIndexed, cityPath } from '@/lib/cities';
import { bestKnown, calledInTitle, shortInTitle, type KnownBridge } from '@/lib/best-known';
import { longText } from '@/lib/famous';
import { allRivers, bordersAt, borderQuestion, riverPath } from '@/lib/rivers';
import { ROAD_OF_STATE, roadPath } from '@/lib/roads';
import { hasLongestPage, stateLists, lengthPhrase, longestIn, refTo, whatItDoes, type Crossing } from '@/lib/state-lists';
import { label } from '@/lib/labels';
import { commonName } from '@/lib/names';
import { SITE, bridgePath } from '@/lib/urls';
import CrossingTable from '@/components/CrossingTable';
import StateBridgeExplorer from '@/components/StateBridgeExplorer';
import DataSourceFooter from '@/components/DataSourceFooter';
import InkMap, { type InkMark } from '@/components/look/InkMap';
import EmbedBox from '@/components/EmbedBox';
import KnownMap from '@/components/look/KnownMap';
import MapJump from '@/components/look/MapJump';
import Counter from '@/components/look/Counter';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass, type Crumb, hide } from '@/components/look/Sheet';
import { RatingRuler, ConditionSplit, LineBars } from '@/components/look/Ratings';
import type { Metadata } from 'next';
import type { StateSummary } from '@/types';

// ISR — state data refreshes annually with NBI release. 24h revalidate is plenty.
export const revalidate = 86400;

export async function generateStaticParams() {
  const { getAllStateAbbrs } = await import('@/lib/data');
  return getAllStateAbbrs().map((abbr) => ({ abbr: abbr.toLowerCase() }));
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const listOf = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
/** what people type for the place: "Washington, D.C." for the District */
const placeName = (s: StateSummary) => (s.state === 'DC' ? 'Washington, D.C.' : s.state === 'VI' ? 'the U.S. Virgin Islands' : s.stateName);

const UNIT: Record<string, [string, string]> = {
  LA: ['parish', 'parishes'],
  AK: ['borough or census area', 'boroughs and census areas'],
  PR: ['municipio', 'municipios'],
  VI: ['island', 'islands'],
  VA: ['county or independent city', 'counties and independent cities'],
};
const unitOf = (st: string) => UNIT[st] ?? ['county', 'counties'];
/** what the card for other sites needs in height, on a wide page and on a phone: the map, and the title and figures around it */
const embedHeight = (m: { w: number; h: number }) => {
  const at = (width: number, rest: number) => (Math.min(width, m.w) * m.h) / m.w + rest;
  return Math.ceil(Math.max(at(444, 280), at(307, 355)) / 10) * 10;
};

export async function generateMetadata({ params }: { params: Promise<{ abbr: string }> }): Promise<Metadata> {
  const { abbr } = await params;
  const s = getState(abbr);
  if (!s) return { title: 'State not found' };
  const n = formatNumber(s.total);
  const place = placeName(s);
  const named = s.state === 'VI' ? s.stateName : place;
  const by = s.state === 'DC' ? 'by ' : `by ${unitOf(s.state)[0].split(' ')[0].replace(/^\w/, (c) => c.toUpperCase())}, `;
  // people who type "Michigan bridges" look for the Mackinac Bridge first
  const known = bestKnown(s.state).filter((b) => !b.famous?.gone && (b.famous || b.weight >= 12)).slice(0, 2);
  const [first, second] = known.map((b) => calledInTitle(b.name, b.famous));
  const unit = s.state === 'DC' ? '' : ` by ${unitOf(s.state)[0].split(' ')[0].replace(/^\w/, (c) => c.toUpperCase())}`;
  const title =
    [
      ...(second ? [`${named} Bridges: ${shortInTitle(first)}, ${shortInTitle(second)} and All ${n}${unit}`, `${named} Bridges: ${shortInTitle(first)}, ${shortInTitle(second)} and All ${n}`] : []),
      ...(first ? [`${named} Bridges: ${first} and All ${n}${unit}`, `${named} Bridges: ${shortInTitle(first)} and All ${n}${unit}`] : []),
      `${named} Bridges: All ${n} ${by}Length and Condition`, `${named} Bridges: All ${n} by Length and Condition`,
      `${named} Bridges: All ${n} Listed and Rated`,
    ].find((t) => t.length <= 62) ?? `${named} Bridges: All ${n}`;
  const longest = stateLists(s.state)?.longest ?? [];
  const top = longest.length ? longestIn(longest).lead : null;
  const lead = `${cap(place)} ${s.state === 'VI' ? 'have' : 'has'} ${n} highway bridges; ${s.poor ? `${formatNumber(s.poor)} (${formatPct(s.poorPct)}) are` : 'none are'} rated poor.`;
  const tails = [
    top ? ` The longest${top === longest[0] ? '' : ' over water'} is ${refTo(top)}, ${lengthPhrase(top.lengthFt)}. Every county, city and bridge mapped.` : '',
    top ? ` The longest${top === longest[0] ? '' : ' over water'} is ${refTo(top)}, ${lengthPhrase(top.lengthFt)}.` : '',
    ' The longest, busiest and oldest, every county and city, and a map of each bridge.',
    '',
  ];
  const description = lead + (tails.find((t) => t && (lead + t).length <= 160) ?? '');
  const url = `${SITE}/state/${abbr.toLowerCase()}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, type: 'website', url },
    twitter: { card: 'summary_large_image', title, description },
  };
}

function JsonLd({ s, place, crumbs, faq, longest, description }: { s: StateSummary; place: string; crumbs: Crumb[]; faq: [string, string][]; longest: Crossing[]; description: string }) {
  const url = `${SITE}/state/${s.state.toLowerCase()}`;
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': url,
        url,
        name: `Highway bridges in ${place}`,
        description,
        about: { '@type': 'State', name: s.stateName },
        author: { '@id': `${SITE}/#author` },
        publisher: { '@id': `${SITE}/#organization` },
        isPartOf: { '@id': `${SITE}/#website` },
        dateModified: CONTENT_LASTMOD,
        primaryImageOfPage: `${url}/opengraph-image`,
      },
      {
        '@type': 'Dataset',
        '@id': `${url}#dataset`,
        name: `${s.stateName} bridge inventory 2025`,
        description: `The ${formatNumber(s.total)} highway bridges of ${s.stateName} in the 2025 National Bridge Inventory, with condition ratings, year built, length, traffic and position, by county and city.`,
        url,
        dateModified: CONTENT_LASTMOD,
        temporalCoverage: '2025',
        isAccessibleForFree: true,
        license: 'https://www.usa.gov/government-works',
        creator: { '@type': 'GovernmentOrganization', name: 'Federal Highway Administration', url: 'https://highways.dot.gov/' },
        publisher: { '@id': `${SITE}/#organization` },
        isBasedOn: 'https://www.fhwa.dot.gov/bridge/nbi.cfm',
        spatialCoverage: { '@type': 'State', name: s.stateName },
        variableMeasured: ['Condition rating', 'Structurally deficient status', 'Average daily traffic', 'Year built', 'Structure length', 'Main material'],
      },
      ...(longest.length
        ? [
            {
              '@type': 'ItemList',
              name: `Longest bridges in ${place}`,
              itemListOrder: 'https://schema.org/ItemListOrderDescending',
              numberOfItems: longest.length,
              itemListElement: longest.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b.title, url: SITE + bridgePath(b.id) })),
            },
          ]
        : []),
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, ...(c.href ? { item: SITE + c.href } : {}) })) },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
}

export default async function StatePage({ params }: { params: Promise<{ abbr: string }> }) {
  const { abbr } = await params;
  const state = getState(abbr);
  const national = getNational();
  const lists = stateLists(abbr);
  if (!state || !national || !lists) notFound();
  if (abbr !== abbr.toLowerCase()) permanentRedirect(`/state/${abbr.toLowerCase()}`);

  const year = new Date().getFullYear();
  const avgAge = year - state.avgYearBuilt;
  const nationalAvgAge = year - national.avgYearBuilt;
  const ab = state.state.toLowerCase();
  const isDC = state.state === 'DC';
  const isVI = state.state === 'VI';
  const name = placeName(state);
  // "the average Ohio bridge"; "the U.S. Virgin Islands have"
  const adj = isVI ? state.stateName : name;
  const has = isVI ? 'have' : 'has';
  const [unit, units] = unitOf(state.state);

  const { counties, longest, busiest, oldest } = lists;
  const mostCounty = counties[0];
  const worstCounty = counties.filter((c) => c.total >= 20).reduce<(typeof counties)[number] | null>((w, c) => (!w || c.poorPct > w.poorPct ? c : w), null);
  const worst = state.worstBridges.slice(0, 10);
  const { lead: top, longer } = longest.length ? longestIn(longest) : { lead: null, longer: null };

  const cities = citiesOf(state.state);
  const linked = cities.filter(cityIndexed);
  const bigCities = linked.slice(0, 24);
  const otherCities = linked.slice(24).sort((a, b) => a.name.localeCompare(b.name));

  const map = getInkMap(state.state);
  const marks: InkMark[] = map
    ? worst
        .filter((b) => b.lat != null && b.lon != null)
        .map((b) => {
          const [x, y] = map.project(b.lon as number, b.lat as number);
          return { key: b.id, x, y, href: bridgePath(b.id), title: `${commonName(b.id) ?? label(b.id, b.facilityCarried, b.featuresIntersected)}: lowest rating ${b.lowestRating ?? '—'} of 9` };
        })
        .filter((m) => m.x >= 0 && m.y >= 0 && m.x <= map.w && m.y <= map.h)
    : [];

  const sorted = (d: Record<string, number>) => Object.entries(d).sort(([, a], [, b]) => b - a);
  const materials = sorted(state.materials).slice(0, 6);
  const owners = sorted(state.owners).slice(0, 6);
  const topMaterial = materials[0];
  const versus = state.poorPct < national.poorPct ? 'below' : state.poorPct > national.poorPct ? 'above' : 'equal to';
  const hasLong = longest.length >= 5;
  const known = bestKnown(state.state);
  const knownMarks = map
    ? known
        .slice(0, 15)
        .filter((b) => b.lat != null && b.lon != null)
        .map((b) => {
          const [x, y] = map.project(b.lon as number, b.lat as number);
          return { no: b.no, x, y, href: b.href ?? '#known', title: b.name };
        })
        .filter((m) => m.x >= 0 && m.y >= 0 && m.x <= map.w && m.y <= map.h)
    : [];
  const wide = !!map && map.w / map.h > 1.9;
  const oldestYear = oldest[0]?.year ?? state.oldestYear;

  const crumbs: Crumb[] = [{ label: 'Home', href: '/' }, { label: 'States', href: '/rankings' }, { label: isDC ? 'Washington, D.C.' : state.stateName }];

  const faq: [string, string][] = [
    [
      `How many bridges are in ${name}?`,
      `${cap(name)} ${has} ${formatNumber(state.total)} highway bridges${isDC ? '' : ` in ${counties.length} ${counties.length === 1 ? unit : units}`}, counting public road bridges longer than 20 feet. ${formatNumber(state.good)} (${formatPct(state.goodPct)}) are rated good, ${formatNumber(state.fair)} (${formatPct(state.fairPct)}) fair and ${formatNumber(state.poor)} (${formatPct(state.poorPct)}) poor.`,
    ],
    ...(top
      ? [
          [
            `What is the longest bridge in ${name}?`,
            `${cap(refTo(top))}, ${lengthPhrase(top.lengthFt)}${top.lengthFt >= 5280 ? ` (${formatNumber(Math.round(top.lengthFt))} feet)` : ''}${top.named ? `. It ${whatItDoes(top)}` : ''}.${longer ? ` The inventory also counts elevated roads as bridges, and ${refTo(longer)} is longer: ${lengthPhrase(longer.lengthFt)}.` : ''}`,
          ] as [string, string],
        ]
      : []),
    ...(busiest[0]?.adt ? [[`What is the busiest bridge in ${name}?`, `${cap(busiest[0].named ? refTo(busiest[0]) : `the ${busiest[0].title} bridge`)}${busiest[0].where && !isDC ? ` in ${busiest[0].where}` : ''}, with about ${formatNumber(busiest[0].adt)} vehicles a day on the count filed with the inventory.`] as [string, string]] : []),
    ...(known.length >= 4
      ? [[`What are the most famous bridges in ${name}?`, `The ${listOf(known.filter((b) => !b.famous?.gone).slice(0, known.filter((b) => b.famous).length >= 5 ? 8 : 5).map((b) => b.name.replace(/^the /i, '').replace(/, (.+)$/, ' ($1)')))}.`] as [string, string]]
      : []),
    ...bordersAt(state.state).slice(0, 3).map((b) => borderQuestion(b, (st) => (st === 'DC' ? 'Washington, D.C.' : getStateName(st) ?? st))),
    [
      `What percentage of ${adj} bridges are in poor condition?`,
      `${formatPct(state.poorPct)}: ${formatNumber(state.poor)} of ${formatNumber(state.total)} have a main element rated 4 or lower. The national figure is ${formatPct(national.poorPct)}.`,
    ],
    ...(!isDC && counties.length > 2 && mostCounty ? [[`Which ${adj} ${unit} has the most bridges?`, `${mostCounty.name}, with ${formatNumber(mostCounty.total)}. ${linked[0] ? `Among cities it is ${linked[0].name}, with ${formatNumber(linked[0].total)} inside its limits.` : ''}`.trim()] as [string, string]] : []),
    [`How old are the bridges in ${name}?`, `The average one was built in ${state.avgYearBuilt}, about ${avgAge} years ago. The oldest still in use ${oldest[0] ? `is ${refTo(oldest[0])}, built in ${oldestYear}` : `is filed as built in ${oldestYear}`}.`],
  ];
  const summary = `${formatNumber(state.total)} highway bridges in ${name}, ${formatNumber(state.poor)} rated poor: the longest, busiest, oldest and lowest-rated, every ${unit} and city.`;

  return (
    <>
      <JsonLd s={state} place={name} crumbs={crumbs} faq={faq} longest={longest.slice(0, 10)} description={summary} />

      <PageHead
        crumbs={crumbs}
        title={
          state.poor > 0 ? (
            <>
              {cap(name)} {has} {formatNumber(state.total)} highway bridges. {formatNumber(state.poor)} of them are rated poor.
            </>
          ) : (
            <>{cap(name)} {has} {formatNumber(state.total)} highway bridges, and none are rated poor.</>
          )
        }
        lede={
          <p className="m-0">
            That is {formatPct(state.poorPct)} of its bridges, {versus} the national share of {formatPct(national.poorPct)}.
            {top && (
              <>
                {' '}
                The longest is <TextLink href={bridgePath(top.id)}>{refTo(top)}</TextLink>, {lengthPhrase(top.lengthFt)}
                {longer && <> over water; {refTo(longer)} runs {lengthPhrase(longer.lengthFt)} on land</>}
                .
              </>
            )}{' '}
            Every dot below is one bridge in the 2025 National Bridge Inventory; the red pencil marks the ones rated poor, 4 or lower on a 0–9 scale.
          </p>
        }
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
          <Counter value={state.poor} name="statePoor" className="text-[56px] leading-none text-pencil md:text-[88px]" label={`${formatNumber(state.poor)} bridges rated poor`} />
          <span className="text-[24px] text-pencil md:text-[32px]">rated poor</span>
          <span className="text-[20px] font-semibold text-ink-2 md:text-[24px]">of {formatNumber(state.total)}</span>
        </div>
        {map && (
          <figure className="m-0 flex flex-col gap-3">
            <MapJump to="find">
              <InkMap
                map={map}
                priority
                marks={marks}
                alt={`Map of ${name} with each of its ${formatNumber(map.mapped)} mapped highway bridges as a dot; the ${formatNumber(map.poor)} rated poor are red.`}
              />
            </MapJump>
            <figcaption className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] text-ink-2">
              <span className="flex items-center gap-2">
                <svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4" fill="#17212b" fillOpacity=".5" /></svg>Good or fair
              </span>
              <span className="flex items-center gap-2">
                <svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4" fill="#c62828" /></svg>Rated poor
              </span>
              {marks.length > 0 && (
                <span className="flex items-center gap-2">
                  <svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="#c62828" stroke="#fff" strokeWidth="1.5" /></svg>The {marks.length} lowest-rated
                </span>
              )}
              <a href="#find" className="underline decoration-1 underline-offset-2 hover:text-pencil">Search these bridges on a map</a>
              <span>
                {formatNumber(map.mapped)} of {formatNumber(state.total)} bridges mapped
                {state.total > map.mapped ? `; ${formatNumber(state.total - map.mapped)} ${state.total - map.mapped === 1 ? 'has' : 'have'} no usable coordinates in the inventory` : ''}.
              </span>
            </figcaption>
          </figure>
        )}
        <ConditionSplit good={state.good} fair={state.fair} poor={state.poor} poorHref={`/worst-bridges/${ab}`} />
      </PageHead>

      {known.length >= 3 && (
        <Band
          id="known"
          title={`The best-known bridges in ${name}`}
          lede={
            <p className="m-0">
              {known.some((b) => b.famous) ? 'The famous ones first, then by' : 'By'} how widely each is written about, its place on the National Register, its length and its traffic.{' '}
              {known.some((b) => b.famous) && <TextLink href="/famous-bridges">Famous bridges across the country</TextLink>}
            </p>
          }
        >
          <div className={wide ? 'flex flex-col gap-6' : 'grid grid-cols-1 items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]'}>
            {map && knownMarks.length >= 3 && (
              <div className={wide ? 'mx-auto w-full max-w-[760px]' : 'mx-auto w-full max-w-[440px] lg:sticky lg:top-8'}>
                <KnownMap map={map} marks={knownMarks} alt={`Map of ${name} with its ${knownMarks.length} best-known bridges numbered as in the table`} />
              </div>
            )}
            <div>
              <KnownTable rows={known.slice(0, 15)} />
              {known.length > 15 && (
                <details className="mt-4 text-lg">
                  <summary className="cursor-pointer font-semibold underline decoration-1 underline-offset-2">{known.length - 15} more</summary>
                  <div className="mt-4">
                    <KnownTable rows={known.slice(15)} />
                  </div>
                </details>
              )}
            </div>
          </div>
        </Band>
      )}

      {hasLong && (
        <Band
          id="longest"
          title={`The longest bridges in ${name}`}
          lede={
            <p className="m-0">
              Measured from abutment to abutment; parallel spans and bridges filed in sections count once.
{' '}
              {hasLongestPage(state.state) && <TextLink href={`/longest-bridges/${ab}`}>The {longest.length} longest bridges in {name}, drawn to scale</TextLink>}
            </p>
          }
        >
          <CrossingTable rows={longest.slice(0, 10)} cols={isDC ? ['length', 'built', 'adt', 'rating'] : ['where', 'length', 'built', 'adt', 'rating']} />
        </Band>
      )}

      {worst.length > 0 && (
        <Band
          title={`The lowest-rated bridges in ${name}`}
          lede={
            <p className="m-0">
              Ranked by the lowest of their deck, superstructure and substructure ratings. A 4 means advanced deterioration; 2 or
              below is critical. <TextLink href={`/worst-bridges/${ab}`}>All {formatNumber(state.poor)} bridges rated poor in {name}</TextLink>
            </p>
          }
        >
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={`${tableClass} ${hide(3, 5)}`} style={{ minWidth: 720 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '5%' }}>No.</th>
                  <th scope="col">Bridge</th>
                  <th scope="col" style={{ width: '20%' }}>{cap(unit.split(' ')[0])}</th>
                  <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Lowest rating</th>
                  <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Built</th>
                  <th scope="col" style={{ width: '14%', textAlign: 'right' }}>Vehicles a day</th>
                </tr>
              </thead>
              <tbody>
                {worst.map((b, i) => (
                  <tr key={b.id}>
                    <td>{i + 1}</td>
                    <th scope="row" style={{ fontWeight: 600 }}>
                      <Link href={bridgePath(b.id)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                        {commonName(b.id) ?? label(b.id, b.facilityCarried, b.featuresIntersected)}
                      </Link>
                    </th>
                    <td>{getCountyName(state.state, b.countyFips) ?? '—'}</td>
                    <td style={{ textAlign: 'right', color: '#c62828', fontWeight: 700 }}>{b.lowestRating ?? '—'}</td>
                    <td style={{ textAlign: 'right' }}>{b.yearBuilt ?? '—'}</td>
                    <td style={{ textAlign: 'right' }}>{b.adt ? formatNumber(b.adt) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Band>
      )}

      {bigCities.length > 0 && !isDC && (
        <Band
          id="cities"
          title={`Bridges by city`}
          lede={
            <p className="m-0">
              {bigCities[0].name} has the most of any city in {name}: {formatNumber(bigCities[0].total)}. A bridge belongs to the city whose limits it stands in.
            </p>
          }
        >
          <ul className="m-0 grid list-none grid-cols-1 gap-x-10 gap-y-2.5 border-t-2 border-ink p-0 pt-4 text-lg sm:grid-cols-2 lg:grid-cols-3">
            {bigCities.map((c) => (
              <li key={c.fips} className="flex items-baseline justify-between gap-3 border-b border-rule pb-1.5">
                <TextLink href={cityPath(c)}>{c.name}</TextLink>
                <span className="whitespace-nowrap">
                  <span className="font-cond text-xl font-bold tabular-nums">{formatNumber(c.total)}</span>
                  {c.poor > 0 && <span className="text-[15px] text-pencil"> {formatNumber(c.poor)} poor</span>}
                </span>
              </li>
            ))}
          </ul>
          {otherCities.length > 0 && (
            <details className="mt-1 text-lg">
              <summary className="cursor-pointer font-semibold underline decoration-1 underline-offset-2">
                {formatNumber(otherCities.length)} more cities and towns with five bridges or more
              </summary>
              <ul className="m-0 mt-4 list-none columns-2 gap-x-10 p-0 text-[16px] text-ink-3 sm:columns-3 lg:columns-4 [&_a]:text-ink [&_a]:underline [&_a]:decoration-1 [&_a]:underline-offset-2">
                {otherCities.map((c) => (
                  <li key={c.fips} className="mb-1.5">
                    <a href={cityPath(c)}>{c.name}</a> {formatNumber(c.total)}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Band>
      )}

      {!isDC && counties.length > 1 && mostCounty && (
        <Band
          id="counties"
          title={`Bridges by ${unit}`}
          lede={
            <p className="m-0">
              {mostCounty.name} has the most, {formatNumber(mostCounty.total)} ({Math.round((mostCounty.total / state.total) * 100)}% of all).
              {worstCounty && worstCounty.poorPct > 0 && (
                <>
                  {' '}
                  {worstCounty.name} has the highest share rated poor, {formatPct(worstCounty.poorPct)}, among {units} with 20 bridges or more.
                </>
              )}
            </p>
          }
        >
          <CountyTable rows={counties.slice(0, 15)} unit={cap(unit.split(' ')[0])} />
          {counties.length > 15 && (
            <details className="text-lg">
              <summary className="cursor-pointer font-semibold underline decoration-1 underline-offset-2">All {counties.length} {units}</summary>
              <div className="mt-4">
                <CountyTable rows={counties.slice(15)} unit={cap(unit.split(' ')[0])} />
              </div>
            </details>
          )}
        </Band>
      )}

      <Band id="find" title={`Find a bridge in ${name}`} lede={<p className="m-0">Search by road, water or bridge name, or move the map. A name opens that bridge&apos;s inspection record.</p>}>
        <StateBridgeExplorer stateAbbr={state.state} stateName={name} total={map?.mapped ?? state.total} />
      </Band>

      {busiest.length > 0 && oldest.length > 0 && (
        <Band title={`The busiest and the oldest bridges in ${name}`} lede={<p className="m-0">Traffic is the average day in the last count filed with the inventory. Round years on very old bridges are often estimates.</p>}>
          <h3 className="m-0 mt-2 font-cond text-[24px] font-bold">Busiest</h3>
          <CrossingTable rows={busiest.slice(0, 5)} cols={isDC ? ['adt', 'built', 'rating'] : ['where', 'adt', 'built', 'rating']} />
          <h3 className="m-0 mt-5 font-cond text-[24px] font-bold">Oldest</h3>
          <CrossingTable rows={oldest.slice(0, 5)} cols={isDC ? ['built', 'length', 'rating'] : ['where', 'built', 'length', 'rating']} />
        </Band>
      )}

      <Band
        title="How the bridges rate"
        lede={
          <p className="m-0">
            Each bridge is counted once, at the lowest of its deck, superstructure and substructure ratings (or its culvert rating).
          </p>
        }
      >
        <RatingRuler distribution={state.ratingDistribution} label={`Bar chart of ${adj} bridges by lowest condition rating from 0 to 9`} />
      </Band>

      <section className="border-t-2 border-ink">
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-10 px-6 py-10 md:grid-cols-2">
          <div className="flex flex-col gap-4">
            <h2 className="m-0 font-cond text-[30px] font-bold">What they are built of</h2>
            <LineBars rows={materials.map(([k, v]) => ({ label: k, value: v }))} />
          </div>
          <div className="flex flex-col gap-4">
            <h2 className="m-0 font-cond text-[30px] font-bold">Who owns them</h2>
            <LineBars rows={owners.map(([k, v]) => ({ label: k, value: v }))} />
          </div>
        </div>
      </section>

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              The average {isDC ? 'bridge in the District' : `${adj} bridge`} was built in <Fig>{state.avgYearBuilt}</Fig>, about {avgAge} years ago; the national average
              is {nationalAvgAge} years.
            </>,
            <>
              The oldest bridge on record dates from <Fig>{oldestYear}</Fig>; the newest was finished in {state.newestYear}.
            </>,
            <>
              A bridge here carries <Fig>{formatNumber(state.avgAdt)}</Fig> vehicles a day on average, against {formatNumber(national.avgAdt)}{' '}
              nationally. Together they log {formatNumber(state.totalDailyCrossings)} vehicle crossings a day.
            </>,
            topMaterial ? (
              <>
                <Fig>{formatPct((topMaterial[1] / state.total) * 100)}</Fig> are {topMaterial[0].toLowerCase()}, the most common material.
              </>
            ) : (
              <>The inventory lists no material breakdown for {name}.</>
            ),
            <>
              &quot;Structurally deficient&quot; and &quot;poor&quot; describe the same <Fig>{formatNumber(state.structurallyDeficient)}</Fig> bridges here: a
              rating of 4 or lower on a main element.
            </>,
            ...(isDC
              ? []
              : [
                  <>
                    They are spread over <Fig>{counties.length}</Fig> {units}; <Fig>{formatNumber(cities.length)}</Fig> cities, towns and census places have two or more.
                  </>,
                ]),
          ]}
        />
      </Band>

      <Band title={`${cap(name)} against the national figures`}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={tableClass} style={{ minWidth: 560 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '40%' }}>Measure</th>
                <th scope="col" style={{ width: '30%', textAlign: 'right' }}>{adj}</th>
                <th scope="col" style={{ width: '30%', textAlign: 'right' }}>United States</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Rated poor', formatPct(state.poorPct), formatPct(national.poorPct)],
                ['Rated good', formatPct(state.goodPct), formatPct(national.goodPct)],
                ['Average age', `${avgAge} years`, `${nationalAvgAge} years`],
                ['Vehicles a day per bridge', formatNumber(state.avgAdt), formatNumber(national.avgAdt)],
                ['Average length', `${formatNumber(Math.round(state.avgLengthFt))} ft`, `${formatNumber(Math.round(national.avgLengthFt))} ft`],
              ].map(([k, a, b]) => (
                <tr key={k}>
                  <th scope="row" style={{ fontWeight: 600 }}>{k}</th>
                  <td style={{ textAlign: 'right' }}>{a}</td>
                  <td style={{ textAlign: 'right' }}>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Band title={`Questions about ${name}${isVI ? "'" : "'s"} bridges`}>
        <dl className="m-0 grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
          {faq.map(([q, a]) => (
            <div key={q}>
              <dt className="font-cond text-[22px] font-bold leading-tight">{q}</dt>
              <dd className="m-0 mt-1.5 text-lg leading-normal text-ink-2">{a}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          {hasLongestPage(state.state) && <TextLink href={`/longest-bridges/${ab}`}>Longest bridges in {name}</TextLink>}
          {state.poor > 0 && <TextLink href={`/worst-bridges/${ab}`}>Worst bridges in {name}</TextLink>}
          {isDC && cities[0] && <TextLink href={cityPath(cities[0])}>Bridges in Washington, mapped</TextLink>}
          {coveredPage(state.state) && <TextLink href={`/covered-bridges/${ab}`}>Covered bridges in {name}</TextLink>}
          {ROAD_OF_STATE[state.state] && <TextLink href={roadPath(ROAD_OF_STATE[state.state].key)}>{ROAD_OF_STATE[state.state].label}</TextLink>}
          {allRivers()
            .filter((r) => r.rows.some((b) => b.states.includes(state.state)))
            .map((r) => (
              <TextLink key={r.key} href={riverPath(r)}>
                {r.name} bridges
              </TextLink>
            ))}
          <TextLink href="/rankings">All states ranked</TextLink>
          <TextLink href="/methodology">How the ratings work</TextLink>
        </p>
        {map && <EmbedBox what={`the map of ${name}${isVI ? "'" : "'s"} bridges`} src={`/embed/state/${ab}?map=1`} page={`/state/${ab}`} title={`Bridges in ${name}`} height={embedHeight(map)} />}
      </Band>

      <TitleBlock drawing={`${adj} highway bridges`} sheet={formatNumber(state.total)} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}

function KnownTable({ rows }: { rows: KnownBridge[] }) {
  return (
    <div className="overflow-x-auto border-t-2 border-ink">
      <table className={`${tableClass} ${hide(3, 6)}`} style={{ minWidth: 560 }}>
        <thead>
          <tr>
            <th scope="col" style={{ width: '6%' }}>No.</th>
            <th scope="col">Bridge</th>
            <th scope="col" style={{ width: '18%' }}>Where</th>
            <th scope="col" style={{ width: '11%', textAlign: 'right' }}>Built</th>
            <th scope="col" style={{ width: '14%', textAlign: 'right' }}>Length</th>
            <th scope="col" style={{ width: '15%' }}>Type</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.key}>
              <td>{b.no}</td>
              <th scope="row" style={{ fontWeight: 600 }}>
                {b.href ? <TextLink href={b.href}>{b.name}</TextLink> : b.name}
                {b.under && <span className="block text-[14px] font-normal text-ink-3">{b.under}</span>}
              </th>
              <td>{b.where ?? '—'}</td>
              <td style={{ textAlign: 'right' }}>{b.built}</td>
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{b.lengthFt ? longText({ ft: b.lengthFt }).replace(' feet', ' ft').replace(' miles', ' mi') : '—'}</td>
              <td>{b.typeHref ? <TextLink href={b.typeHref}>{b.type}</TextLink> : b.type || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CountyTable({ rows, unit }: { rows: { fips: string; name: string; total: number; poor: number; poorPct: number; avgAdt: number | null }[]; unit: string }) {
  return (
    <div className="overflow-x-auto border-t-2 border-ink">
      <table className={`${tableClass} ${hide(5)}`} style={{ minWidth: 620 }}>
        <thead>
          <tr>
            <th scope="col" style={{ width: '36%' }}>{unit}</th>
            <th scope="col" style={{ width: '15%', textAlign: 'right' }}>Bridges</th>
            <th scope="col" style={{ width: '15%', textAlign: 'right' }}>Rated poor</th>
            <th scope="col" style={{ width: '14%', textAlign: 'right' }}>Share poor</th>
            <th scope="col" style={{ width: '20%', textAlign: 'right' }}>Average vehicles a day</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.fips}>
              <th scope="row" style={{ fontWeight: 600 }}>{c.name}</th>
              <td style={{ textAlign: 'right' }}>{formatNumber(c.total)}</td>
              <td style={{ textAlign: 'right', color: c.poor ? '#c62828' : undefined, fontWeight: c.poor ? 600 : undefined }}>{formatNumber(c.poor)}</td>
              <td style={{ textAlign: 'right' }}>{formatPct(c.poorPct)}</td>
              <td style={{ textAlign: 'right' }}>{c.avgAdt == null ? '—' : formatNumber(c.avgAdt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
