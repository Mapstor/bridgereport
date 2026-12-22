import fs from 'fs';
import path from 'path';
import { notFound, permanentRedirect } from 'next/navigation';
import { adtHolds, getNational, getState, getStateName, formatNumber, formatPct } from '@/lib/data';
import { cityBySlug, cityPath, cityFull, cityIndexed, citiesOf, movedCity, nearbyCities, type City } from '@/lib/cities';
import { cityRow, cityTitle, majorBridges, type MajorBridge } from '@/lib/city-rows';
import { famousOf, famousPath, longText, type Famous } from '@/lib/famous';
import { waysOf, wayQuestions } from '@/lib/city-ways';
import { knownNear, milesBetween } from '@/lib/near';
import { materialRows, ownerRows } from '@/lib/codes';
import { label } from '@/lib/labels';
import { riverOf, riverPath, type River } from '@/lib/rivers';
import { ROAD_OF_STATE, road, roadOf, roadPath } from '@/lib/roads';
import { commonName } from '@/lib/names';
import { stateLists } from '@/lib/state-lists';
import { SITE, bridgePath } from '@/lib/urls';
import Link from '@/components/Link';
import CityBridgeTable from '@/components/CityBridgeTable';
import DataSourceFooter from '@/components/DataSourceFooter';
import CityPlan from '@/components/look/CityPlan';
import GreatRows from '@/components/look/GreatRows';
import Counter from '@/components/look/Counter';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass, type Crumb, hide } from '@/components/look/Sheet';
import { ConditionSplit, LineBars } from '@/components/look/Ratings';
import type { Metadata } from 'next';
import { PIC } from '@/lib/pictures';
import { breadcrumbs, dataset, faqPage, webPage } from '@/lib/schema';

// City data changes with the yearly inventory release. The biggest cities are built ahead, the
// rest on first request.
export const revalidate = 86400;

export async function generateStaticParams() {
  const { getAllStateAbbrs } = await import('@/lib/data');
  return getAllStateAbbrs()
    .flatMap((st) => citiesOf(st).slice(0, 60))
    .sort((a, b) => b.total - a.total)
    .slice(0, 500)
    .map((c) => ({ state: c.state.toLowerCase(), slug: c.slug }));
}

const short = (c: City) => (/^(New York City|Washington, D\.C\.)$/.test(c.name) ? c.name : `${c.name}, ${c.state}`);
const NUMBER = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const the = (n: string) => n.replace(/^the /i, '');
/** "the Harvard Bridge", but "Paul's Bridge" */
const withThe = (n: string) => (/^\S+['’]s /.test(n) ? n : `the ${the(n)}`);
const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

export async function generateMetadata({ params }: { params: Promise<{ state: string; slug: string }> }): Promise<Metadata> {
  const { state, slug } = await params;
  const c = cityBySlug(state, slug);
  if (!c) return { title: 'City not found' };
  const title = notesFor(c).find((x) => x.title)?.title ?? titleOf(c);
  const description = summary(c);
  const url = SITE + cityPath(c);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    ...(cityIndexed(c) ? {} : { robots: { index: false, follow: true } }),
    openGraph: { title, description, type: 'website', url },
    twitter: { card: 'summary_large_image', title, description },
  };
}

/** with the state, unless that leaves no room for a big city's bridges: "Bridges in New Orleans: Crescent City Connection and 374 More" */
function titleOf(c: City): string {
  if (c.name === 'San Francisco') return cityTitle(c, c.name);
  const long = cityTitle(c, short(c));
  const bare = / Rated$/.test(long) && (c.pop ?? 0) > 300000 ? cityTitle(c, c.name) : long;
  return / Rated$/.test(bare) ? long : bare;
}

/** the page in 160 characters: for search results and the structured data */
function summary(c: City): string {
  const n = formatNumber(c.total);
  const named = majorBridges(c).filter((m) => m.named).slice(0, 3).map((m) => the(m.name));
  const lead = `${short(c)} has ${n} highway ${c.total === 1 ? 'bridge' : 'bridges'} inside its limits, ${c.poor ? `${formatNumber(c.poor)} rated poor` : 'none rated poor'}.`;
  const tail = [
    ...[3, 2, 1].filter((k) => named.length >= k).map((k) => ` ${named.slice(0, k).join(', ')} and the rest: length, age, traffic, condition.`),
    ' Length, age, traffic and condition of each, on a map and in a table.',
    ' Length, age, traffic and condition of each.',
  ].find((t) => (lead + t).length <= 160);
  return lead + (tail ?? '');
}

interface CityNote {
  text: string;
  /** also said at the top of the page: a count people quote */
  lede?: string;
  /** a page title of its own, where the question is a number */
  title?: string;
  source: string;
  url: string;
}
function notesFor(c: City): CityNote[] {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'curated', 'city-notes.json'), 'utf-8'))[`${c.state}-${c.fips}`] ?? [];
  } catch {
    return [];
  }
}

function JsonLd({ c, full, crumbs, major, faq }: { c: City; full: string; crumbs: Crumb[]; major: MajorBridge[]; faq: [string, string][] }) {
  const url = SITE + cityPath(c);
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      webPage({ url, name: `Highway bridges in ${full}`, description: summary(c), picture: PIC.city, about: { '@type': 'City', name: c.name } }),
      dataset({
        url, name: `Highway bridges in ${full}`,
        description: `The ${formatNumber(c.total)} bridges of the 2025 National Bridge Inventory that stand inside ${full}, with condition rating, year built, length and daily traffic. ${formatNumber(c.poor)} are rated poor.`,
        measured: ['Condition rating', 'Year built', 'Structure length', 'Average daily traffic'],
        place: {
          '@type': 'City',
          name: c.name,
          containedInPlace: { '@type': 'State', name: getStateName(c.state) ?? c.state },
          geo: { '@type': 'GeoCoordinates', latitude: c.lat, longitude: c.lon },
        },
      }),
      ...(major.length > 1
        ? [
            {
              '@type': 'ItemList',
              name: `Best-known bridges in ${full}`,
              numberOfItems: major.length,
              itemListElement: major.map((m) => ({ '@type': 'ListItem', position: m.no, name: m.name, ...(m.href ? { url: SITE + m.href } : {}) })),
            },
          ]
        : []),
      faqPage(faq),
      breadcrumbs(crumbs, url),
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
}

export default async function CityPage({ params }: { params: Promise<{ state: string; slug: string }> }) {
  const { state, slug } = await params;
  const c = cityBySlug(state, slug);
  if (!c) {
    const to = movedCity(state, slug);
    if (to) permanentRedirect(to);
    notFound();
  }
  if (`/city/${state}/${slug}` !== cityPath(c)) permanentRedirect(cityPath(c));

  const stateName = getStateName(c.state) ?? c.state;
  const full = cityFull(c, stateName);
  const st = c.state.toLowerCase();
  const national = getNational();
  const stateData = getState(c.state);
  const isDC = c.state === 'DC';
  const year = new Date().getFullYear();
  const crumbs: Crumb[] = [{ label: 'Home', href: '/' }, ...(isDC ? [] : [{ label: stateName, href: `/state/${st}` }]), { label: c.name }];

  const major = majorBridges(c);
  const shownMajor = major.length >= 2 || (major.length === 1 && major[0].named) ? major : [];
  const every = [...c.bridges, ...(c.also ?? [])];
  const nameOf = (b: (typeof every)[number]) => commonName(b[0]) ?? label(b[0], b[1], b[2]);
  const refOf = (b: (typeof every)[number]) => famousOf(b[0])?.ref ?? (commonName(b[0]) ? withThe(commonName(b[0]) as string) : / over /.test(nameOf(b)) ? nameOf(b) : `a bridge on ${nameOf(b)}`);
  // a famous bridge counts at its whole length, whichever half of it stands here
  const lengthOf = (b: (typeof every)[number]) => famousOf(b[0])?.length.ft ?? b[7] ?? 0;
  const longest = [...every].filter(lengthOf).sort((a, b) => lengthOf(b) - lengthOf(a))[0];
  const busiest = [...every].filter((b) => adtHolds({ id: b[0], adt: b[6] })).sort((a, b) => (b[6] ?? 0) - (a[6] ?? 0) || Number(!!commonName(b[0])) - Number(!!commonName(a[0])))[0];
  // the oldest year is that of the bridges inside; one that only touches the limits can be older
  const touching = new Set((c.also ?? []).map((b) => b[0]));
  const oldest = [...every].filter((b) => b[4] && (b[4] >= c.oldestYear || (touching.has(b[0]) && !!commonName(b[0])))).sort((a, b) => (a[4] ?? 0) - (b[4] ?? 0))[0];
  const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

  // cities with several great cable bridges get them drawn side by side
  const famous = [...new Set(shownMajor.map((m) => m.famous))].filter((f): f is Famous => !!f && !f.gone);
  const great = famous.filter((f) => f.tower && f.span && (f.kind === 'suspension' || f.kind === 'stayed'));
  const onFoot = (ok: (f: Famous) => boolean) => famous.filter((f) => f.foot && ok(f)).map((f) => the(f.name));
  const [walk, half, none] = [onFoot((f) => f.foot!.yes && !f.foot!.part), onFoot((f) => !!f.foot!.part), onFoot((f) => !f.foot!.yes)];
  const walking = [walk.length ? `Yes: the ${list(walk)} ${walk.length === 1 ? 'has a path' : 'have paths'} for walkers.` : '', half.length ? `The ${list(half)} has a path over part of its length.` : '', none.length ? `The ${list(none)} ${none.length === 1 ? 'has' : 'have'} no path.` : '', 'This covers only the famous bridges in the table.'].filter(Boolean).join(' ');
  // the big rivers it stands on, with the crossings inside its limits
  const rivers = new Map<string, { river: River; at: Set<number> }>();
  for (const b of every) {
    const hit = riverOf(b[0]);
    if (hit) rivers.set(hit.river.key, { river: hit.river, at: (rivers.get(hit.river.key)?.at ?? new Set<number>()).add(hit.b.no) });
  }
  const coastal = [...new Set(every.map((b) => roadOf(b[0])?.b.no).filter(Boolean))];
  const coast = coastal.length > 0 ? ROAD_OF_STATE[c.state] : null;
  const onRivers = [...rivers.values()].sort((a, b) => b.at.size - a.at.size);
  const namedOnes = shownMajor.filter((m) => m.named).map((m) => the(m.name).replace(/, (.+)$/, ' ($1)'));

  const ways = waysOf(c);
  // "portland bridges in order": the crossings of the big river, down the channel
  const inOrder = ways
    ? []
    : onRivers
        .map(({ river, at }) => ({ river, rows: river.rows.filter((b) => at.has(b.no)) }))
        .filter((x) => x.rows.length >= 3 && x.rows.length <= 16);
  const ordered = (rows: (typeof inOrder)[number]['rows']) => list(rows.map((b) => (b.named ? the(b.title).replace(/, (.+)$/, ' ($1)') : `the ${b.road} bridge`)));

  const notes = notesFor(c);
  // "how many bridges are in Manhattan": the county's count, and the ones that lead off the island
  const island = c.state === 'NY' && ways ? ways.rows.filter((r) => r.way.startsWith('Manhattan – ')) : [];
  const off = new Set(island.flatMap((r) => r.bridges.map((b) => b.name)));
  const manhattan: [string, string] | null = island.length
    ? [
        'How many bridges are in Manhattan?',
        `${formatNumber(stateLists('NY')?.counties.find((x) => x.fips === '061')?.total ?? 0)} highway bridges stand in Manhattan, counting overpasses and ramps. ${off.size} road bridges lead off the island: ${list(island.map((r) => `${NUMBER[r.bridges.length].toLowerCase()} to ${r.way.replace('Manhattan – ', '')}`))}. The Robert F. Kennedy Bridge counts for both Queens and the Bronx.`,
      ]
    : null;
  const faq: [string, string][] = [
    [
      `How many bridges are in ${c.name}?`,
      `${full} has ${formatNumber(c.total)} highway ${c.total === 1 ? 'bridge' : 'bridges'} inside its limits, by position in the 2025 National Bridge Inventory. That counts public road bridges longer than 20 feet; footbridges and railroad bridges are not in the inventory.${notes[0] ? ` ${notes[0].text}` : ''}`,
    ],
    ...(namedOnes.length >= 4 ? [[`What are the best-known bridges in ${c.name}?`, `${cap(withThe(namedOnes[0]))}${list(['', ...namedOnes.slice(1, 10)])}${namedOnes.length > 10 ? `, among ${shownMajor.length} listed on this page` : ''}.`] as [string, string]] : []),
    ...(manhattan ? [manhattan] : []),
    ...(ways ? wayQuestions(ways).slice(0, 4) : []),
    ...inOrder
      .filter((x) => x.rows.length >= 5 && x.rows.filter((b) => b.named).length >= x.rows.length * 0.7)
      .map((x) => [`What are the ${x.river.short} River bridges in ${c.name}, in order?`, `Going downstream: ${ordered(x.rows)}.`] as [string, string]),
    ...(longest
      ? [
          [
            `What is the longest bridge in ${c.name}?`,
            `${cap(refOf(longest))}, ${formatNumber(Math.round(lengthOf(longest)))} feet${lengthOf(longest) >= 2640 ? ` (${(lengthOf(longest) / 5280).toFixed(1)} miles)` : ''}${famousOf(longest[0]) ? ' from end to end' : ''}${(famousOf(longest[0])?.year ?? longest[4]) ? `, ${famousOf(longest[0]) ? 'opened' : 'built'} in ${famousOf(longest[0])?.year ?? longest[4]}` : ''}.`,
          ] as [string, string],
        ]
      : []),
    ...(busiest?.[6] ? [[`What is the busiest bridge in ${c.name}?`, `${cap(refOf(busiest))}, with about ${formatNumber(busiest[6])} vehicles a day on the count filed with the inventory.`] as [string, string]] : []),
    ...(oldest?.[4] ? [[`What is the oldest bridge in ${c.name}?`, `${cap(refOf(oldest))}, filed as built in ${oldest[4]}.`] as [string, string]] : []),
    ...(walk.length || half.length ? [[`Can you walk across the bridges in ${c.name}?`, walking] as [string, string]] : []),
    [
      `How many bridges in ${c.name} are in poor condition?`,
      c.poor
        ? `${formatNumber(c.poor)} of ${formatNumber(c.total)} (${formatPct(c.poorPct)}): a main element of each is rated 4 or lower on the 0–9 scale. A poor bridge is not by itself unsafe; one that cannot carry legal loads must be posted or closed.`
        : `None. Every bridge in ${c.name} is rated fair or good in the 2025 inventory.`,
    ],
  ];

  const sorted = (d: Record<string, number>) => Object.entries(d).sort(([, a], [, b]) => b - a).slice(0, 6);
  const materials = sorted(c.materials);
  const owners = ownerRows(c.owners, c.state);
  const vsState = stateData && !isDC ? (c.poorPct < stateData.poorPct ? 'below' : c.poorPct > stateData.poorPct ? 'above' : 'the same as') : null;
  const near = isDC ? [] : nearbyCities(c, 12);
  // the well-known ones just outside: people look for "bridges in San Francisco" and mean the bay
  const inside = new Set(every.map((b) => b[0]));
  // a bridge to the next state is in the list above under this state's record
  const twice = (b: { name: string; lat: number; lon: number }) => shownMajor.some((m) => m.named && m.name === b.name && milesBetween(m.lat, m.lon, b.lat, b.lon) < 2);
  const famousHere = new Set(shownMajor.map((m) => m.famous).filter(Boolean));
  const seenNear = new Set<Famous>();
  const around = knownNear(c.lat, c.lon, (id) => inside.has(id) || famousHere.has(famousOf(id)), 12)
    .map((b) => ({ ...b, fame: famousOf(b.id) }))
    .filter((b) => !twice(b))
    .filter((b) => !b.fame || (!seenNear.has(b.fame) && !!seenNear.add(b.fame)))
    .slice(0, 9);
  const planMarks = shownMajor.slice(0, 12);
  const limits = /city|town|village|borough/.test(c.kind ?? 'city') ? `${(c.kind ?? 'city').replace(/ .*/, '')} limits` : 'boundary';

  return (
    <>
      <JsonLd c={c} full={full} crumbs={crumbs} major={shownMajor} faq={faq} />

      <PageHead
        crumbs={crumbs}
        title={
          <>
            There {c.total === 1 ? 'is' : 'are'} {formatNumber(c.total)} highway {c.total === 1 ? 'bridge' : 'bridges'} in {full}
            {/\.$/.test(full) ? ', and' : '.'} {c.poor > 0 ? `${formatNumber(c.poor)} ${c.poor === 1 ? 'is' : 'are'} rated poor.` : c.total === 1 ? 'It is not rated poor.' : 'None are rated poor.'}
          </>
        }
        lede={
          <p className="m-0">
            {c.total > 1 && c.poor > 0 && (
              <>
                That is {formatPct(c.poorPct)} rated poor{vsState && stateData ? `, ${vsState} ${stateName}'s ${formatPct(stateData.poorPct)}` : national && isDC ? `, against ${formatPct(national.poorPct)} nationwide` : ''}.{' '}
              </>
            )}
            {c.total > 1 && !c.poor && stateData && stateData.poor > 0 && <>Across {stateName}, {formatPct(stateData.poorPct)} are. </>}
            The count takes in every bridge of the 2025 National Bridge Inventory that stands inside the {limits}: public road bridges longer than 20 feet, so
            footbridges and railroad bridges are left out.{notes.filter((n) => n.lede).map((n) => ` ${n.lede}`).join('')}
          </p>
        }
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
          <Counter value={c.total} name="cityTotal" duration={2.4} className="text-[56px] leading-none md:text-[88px]" label={`${formatNumber(c.total)} bridges`} />
          <span className="text-[24px] md:text-[32px]">{c.total === 1 ? 'bridge' : 'bridges'}</span>
          {c.poor > 0 && <span className="text-[24px] text-pencil md:text-[32px]">{formatNumber(c.poor)} rated poor</span>}
        </div>
        <figure className="m-0 flex flex-col gap-3">
          <CityPlan
            outline={c.outline}
            points={c.bridges.map((b) => ({ lon: b[9], lat: b[8], poor: b[5] != null && b[5] <= 4 }))}
            marks={planMarks.map((m) => ({ no: m.no, lon: m.lon, lat: m.lat, href: m.href ?? '#all', title: m.name }))}
            label={`Outline of ${full} with one dot for each of its ${formatNumber(c.total)} highway bridges; the ${formatNumber(c.poor)} rated poor are red`}
          />
          <figcaption className="flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-ink-2">
            <span>One dot per bridge at its recorded position, inside the 2024 {limits}.</span>
            {c.poor > 0 && <span className="text-pencil">Red: rated poor</span>}
            {planMarks.length > 0 && <span className="hidden md:inline">Numbers: the bridges in the table below</span>}
          </figcaption>
        </figure>
        <ConditionSplit good={c.good} fair={c.fair} poor={c.poor} poorHref="#all" />
      </PageHead>

      {shownMajor.length > 0 && (
        <Band
          id="known"
          title={shownMajor.filter((m) => m.named).length >= 2 ? `The best-known bridges in ${c.name}` : `The biggest bridges in ${c.name}`}
          lede={
            <p className="m-0">
              {famous.length > 0 ? 'The famous ones first, then other bridges with a name of their own and the longest crossings of water.' : 'Bridges with a name of their own and the longest crossings of water.'} Parallel
              spans and the sections of a long viaduct share a row, with the longest one&apos;s length and the busiest one&apos;s traffic.
            </p>
          }
        >
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={`${tableClass} ${hide(3, 5)}`} style={{ minWidth: 760 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '6%' }}>No.</th>
                  <th scope="col" style={{ width: '46%' }}>Bridge</th>
                  <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Built</th>
                  <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Length</th>
                  <th scope="col" style={{ width: '14%', textAlign: 'right' }}>Vehicles a day</th>
                  <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Rating</th>
                </tr>
              </thead>
              <tbody>
                {shownMajor.map((m) => (
                  <tr key={m.no}>
                    <td>{m.no}</td>
                    <th scope="row" style={{ fontWeight: 600 }}>
                      {m.href ? (
                        <Link href={m.href} className="underline decoration-1 underline-offset-2 hover:text-pencil">{m.name}</Link>
                      ) : (
                        m.name
                      )}
                      {m.filed && <span className="block text-[14px] font-normal text-ink-3">{m.filed}</span>}
                    </th>
                    <td style={{ textAlign: 'right' }}>{m.built}</td>
                    <td style={{ textAlign: 'right' }}>{m.lengthFt ? `${formatNumber(Math.round(m.lengthFt))} ft` : '—'}</td>
                    <td style={{ textAlign: 'right' }}>{m.adt ? formatNumber(m.adt) : '—'}</td>
                    <td style={{ textAlign: 'right', color: m.rating != null && m.rating <= 4 ? '#c62828' : undefined, fontWeight: m.rating != null && m.rating <= 4 ? 700 : undefined }}>{m.rating ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {coast && (
            <p className="m-0 max-w-prose text-lg">
              {coastal.length === 1 ? 'One bridge here is' : `${NUMBER[coastal.length] ?? coastal.length} bridges here are`} on the {road(coast.key).name}: <TextLink href={roadPath(coast.key)}>{coast.label} in order</TextLink>.
            </p>
          )}
          {onRivers.length > 0 && (
            <p className="m-0 max-w-prose text-lg">
              {onRivers.map(({ river, at }, i) => (
                <span key={river.key}>
                  {i > 0 && ' '}
                  {at.size === 1 ? 'One road bridge here crosses' : `${NUMBER[at.size] ?? at.size} road bridges here cross`} the {river.name}:{' '}
                  <TextLink href={riverPath(river)}>all {river.rows.length} {river.short} River bridges in order</TextLink>.
                </span>
              ))}
            </p>
          )}
          {inOrder.map((x) => (
            <p key={x.river.key} className="m-0 max-w-prose text-lg">
              Going down the {x.river.short}, inside {c.name}: {ordered(x.rows)}.
            </p>
          ))}
        </Band>
      )}

      {ways && (
        <Band id="ways" title={ways.title} lede={<p className="m-0">{ways.lede}</p>}>
          <div className="border-t-2 border-ink">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th scope="col">Between</th>
                  <th scope="col">Bridges (year built)</th>
                </tr>
              </thead>
              <tbody>
                {ways.rows.map((r) => (
                  <tr key={r.way + r.over}>
                    <th scope="row" style={{ fontWeight: 600, verticalAlign: 'top' }}>
                      {r.way}
                      {r.over && <span className="block text-[14px] font-normal text-ink-3">{r.over}</span>}
                    </th>
                    <td className="leading-relaxed">
                      {r.bridges.map((b, i) => (
                        <span key={b.name + b.year}>
                          {i > 0 && ', '}
                          {b.href ? <Link href={b.href} className="underline decoration-1 underline-offset-2 hover:text-pencil">{b.name}</Link> : b.name}
                          {b.year ? ` (${b.year})` : ''}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Band>
      )}

      {great.length >= 4 && (
        <Band title={`The great bridges of ${c.name}, drawn to one scale`}>
          <GreatRows
            rows={great.map((f) => ({ key: f.slug, name: f.call, href: famousPath(f), stayed: f.kind === 'stayed', span: f.span!.ft, tower: f.tower!.ft, under: f.under?.ft ?? null }))}
            caption="Towers, main span and clearance to one scale; the side spans are schematic."
          />
        </Band>
      )}

      <Band
        id="all"
        title={c.total === 1 ? `The bridge in ${c.name}` : `All ${formatNumber(c.total)} bridges in ${c.name}, lowest-rated first`}
        lede={<p className="m-0">The rating is the lowest of each bridge&apos;s deck, superstructure and substructure scores: 7–9 good, 5–6 fair, 4 or lower poor. Select a column to sort.</p>}
      >
        <CityBridgeTable rows={c.bridges.slice(0, 60).map((b) => cityRow(b))} total={c.total} state={c.state} slug={c.slug} />
      </Band>

      <Band title={`Questions about ${c.name}'s bridges`}>
        <dl className="m-0 grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
          {faq.map(([q, a]) => (
            <div key={q}>
              <dt className="font-cond text-[22px] font-bold leading-tight">{q}</dt>
              <dd className="m-0 mt-1.5 text-lg leading-normal text-ink-2">{a}</dd>
            </div>
          ))}
        </dl>
      </Band>

      <Band panel title="General notes">
        <Notes
          items={[
            ...notes.map((n) => (
              <span key={n.url}>
                {n.text}{' '}
                <a href={n.url} rel="noopener" target="_blank" className="underline decoration-1 underline-offset-2 hover:text-pencil">{n.source}</a>
              </span>
            )),
            <>
              The average bridge here was built in <Fig>{c.avgYearBuilt}</Fig>, about {year - c.avgYearBuilt} years ago
              {stateData && !isDC ? `; across ${stateName} the average is ${stateData.avgYearBuilt}` : ''}.
            </>,
            ...(c.avgAdt ? [<>A bridge here carries <Fig>{formatNumber(c.avgAdt)}</Fig> vehicles a day on average; together they log {formatNumber(c.totalDailyCrossings)} crossings a day.</>] : []),
            ...(c.pop && c.pop > 1000 && c.total >= 5 ? [<>With {formatNumber(c.pop)} residents (Census estimate, 2025), {c.name} has <Fig>{((c.total / c.pop) * 10000).toFixed(1)}</Fig> highway bridges per 10,000 people{national ? '; the national figure is 18.2' : ''}.</>] : []),
            ...(c.land >= 1 && c.total >= 5 ? [<>They stand on {formatNumber(Math.round(c.land))} square miles of land: <Fig>{(c.total / c.land).toFixed(1)}</Fig> per square mile.</>] : []),
          ]}
        />
      </Band>

      {c.total >= 5 && (materials.length > 0 || owners.length > 0) && (
        <section className="border-t-2 border-ink">
          <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-10 px-6 py-10 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <h2 className="m-0 font-cond text-[30px] font-bold">What they are built of</h2>
              <LineBars rows={materialRows(c.materials)} />
            </div>
            <div className="flex flex-col gap-4">
              <h2 className="m-0 font-cond text-[30px] font-bold">Who owns them</h2>
              <LineBars rows={owners} />
            </div>
          </div>
        </section>
      )}

      {c.total >= 5 && (
        <Band title={isDC ? 'Washington against the US' : `${c.name} against ${stateName} and the US`}>
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={tableClass} style={{ minWidth: 600 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '34%' }}>Measure</th>
                  <th scope="col" style={{ width: '22%', textAlign: 'right' }}>{c.name}</th>
                  {!isDC && <th scope="col" style={{ width: '22%', textAlign: 'right' }}>{stateName}</th>}
                  <th scope="col" style={{ width: '22%', textAlign: 'right' }}>United States</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Rated poor', formatPct(c.poorPct), stateData ? formatPct(stateData.poorPct) : '—', national ? formatPct(national.poorPct) : '—'],
                  ['Rated good', formatPct(c.goodPct), stateData ? formatPct(stateData.goodPct) : '—', national ? formatPct(national.goodPct) : '—'],
                  ['Average year built', String(c.avgYearBuilt), stateData ? String(stateData.avgYearBuilt) : '—', national ? String(national.avgYearBuilt) : '—'],
                  ['Vehicles a day per bridge', formatNumber(c.avgAdt), stateData ? formatNumber(stateData.avgAdt) : '—', national ? formatNumber(national.avgAdt) : '—'],
                  ['Average length', `${formatNumber(Math.round(c.avgLengthFt))} ft`, stateData ? `${formatNumber(Math.round(stateData.avgLengthFt))} ft` : '—', national ? `${formatNumber(Math.round(national.avgLengthFt))} ft` : '—'],
                ].map(([k, a, b, d]) => (
                  <tr key={k}>
                    <th scope="row" style={{ fontWeight: 600 }}>{k}</th>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>{a}</td>
                    {!isDC && <td style={{ textAlign: 'right' }}>{b}</td>}
                    <td style={{ textAlign: 'right' }}>{d}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Band>
      )}

      <Band
        id="near"
        title={near.length || around.length ? `Bridges near ${c.name}` : 'More'}
        lede={around.length > 0 ? <p className="m-0">Well-known bridges outside the {limits}, by straight-line distance. <TextLink href={`/bridges-near-me?place=${encodeURIComponent(short(c))}`}>Every kind, on a map</TextLink></p> : undefined}
      >
        {around.length > 0 && (
          <ul className="m-0 grid list-none grid-cols-1 gap-x-10 border-t-2 border-ink p-0 text-lg sm:grid-cols-2 lg:grid-cols-3">
            {around.map((b) => (
              <li key={b.id} className="border-b border-rule py-2.5">
                <TextLink href={bridgePath(b.id)}>{b.fame ? b.fame.name : b.name}</TextLink>
                <span className="block text-[15px] text-ink-3">
                  {Math.max(1, Math.round(b.miles))} mi {b.way}
                  {b.fame ? `, ${longText(b.fame.length)}` : b.ft ? `, ${longText({ ft: b.ft })}` : ''}
                  {(b.fame?.year ?? b.year) ? `, built ${b.fame?.year ?? b.year}` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
        {near.length > 0 && around.length > 0 && <h3 className="m-0 mt-4 font-cond text-[24px] font-bold">Cities and towns nearby</h3>}
        {near.length > 0 && (
          <ul className="m-0 grid list-none grid-cols-1 gap-x-10 gap-y-2 p-0 text-lg sm:grid-cols-2 lg:grid-cols-3">
            {near.map(({ city: o, miles }) => (
              <li key={o.fips}>
                <TextLink href={cityPath(o)}>{o.name}</TextLink>
                <span className="text-ink-2">
                  : {formatNumber(o.total)} bridges, {Math.max(1, Math.round(miles))} mi
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href={`/state/${st}`}>{isDC ? 'District of Columbia bridges' : `${stateName} bridges`}</TextLink>
          <TextLink href={`/worst-bridges/${st}`}>Worst bridges in {stateName}</TextLink>
          <TextLink href="/cities-with-the-most-bridges">Cities with the most bridges</TextLink>
          <TextLink href="/bridges-near-me">Bridges near me</TextLink>
          <TextLink href="/methodology">How the ratings work</TextLink>
        </p>
      </Band>

      <TitleBlock drawing={`${full}: highway bridges`} sheet={formatNumber(c.total)} scale="Plan to scale" />
      <DataSourceFooter />
    </>
  );
}
