import { notFound, permanentRedirect } from 'next/navigation';
import { getAllStateAbbrs, getStateName, formatNumber } from '@/lib/data';
import { getInkMap } from '@/lib/inkmap';
import { stateLists, nationalLongest, lengthPhrase, longestIn, refTo, whatItDoes, lengthNotes, type Crossing } from '@/lib/state-lists';
import { SITE, bridgePath } from '@/lib/urls';
import CrossingTable from '@/components/CrossingTable';
import RankingJsonLd from '@/components/RankingJsonLd';
import DataSourceFooter from '@/components/DataSourceFooter';
import BridgeElevation from '@/components/look/BridgeElevation';
import InkMap, { type InkMark } from '@/components/look/InkMap';
import Questions from '@/components/look/Questions';
import ToScaleRows, { type ScaleRow } from '@/components/look/ToScaleRows';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, type Crumb } from '@/components/look/Sheet';
import type { Metadata } from 'next';

// Longest bridges of one state. The data moves with the yearly inventory release.
export const revalidate = 86400;
export const dynamicParams = true;

/** states with a list worth a page: the Virgin Islands' longest bridge is 154 feet */
const worthIt = (st: string) => (stateLists(st)?.longest[0]?.lengthFt ?? 0) >= 500;

export function generateStaticParams() {
  return getAllStateAbbrs().filter(worthIt).map((st) => ({ state: st.toLowerCase() }));
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const placeName = (st: string) => (st === 'DC' ? 'Washington, D.C.' : getStateName(st) ?? st);
const mi = (ft: number) => (ft / 5280).toFixed(1);

export async function generateMetadata({ params }: { params: Promise<{ state: string }> }): Promise<Metadata> {
  const { state } = await params;
  const lists = stateLists(state);
  if (!lists || !worthIt(state)) return { title: 'State not found' };
  const place = placeName(state.toUpperCase());
  const { lead: a, longer } = longestIn(lists.longest);
  const b = lists.longest.find((x) => x !== a && x !== longer && x.water === a.water) ?? lists.longest[1];
  const n = lists.longest.length;
  const title = `Longest Bridges in ${place}: Top ${n}, Drawn to Scale`;
  const lead = `The longest bridge in ${place} is ${refTo(a)}, ${lengthPhrase(a.lengthFt)}${longer ? ' over water' : ''}.`;
  const description =
    [
      `${lead} Next: ${refTo(b)}, ${lengthPhrase(b.lengthFt)}. The ${n} longest, with span, age and traffic.`,
      `${lead} The ${n} longest with length, longest span, age and traffic, mapped.`,
      `${lead} The ${n} longest, mapped.`,
    ].find((t) => t.length <= 160) ?? lead;
  const url = `${SITE}/longest-bridges/${state.toLowerCase()}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, type: 'website', url },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function LongestInState({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const ST = state.toUpperCase();
  const lists = stateLists(ST);
  if (!lists || !worthIt(ST)) notFound();
  const st = ST.toLowerCase();
  if (state !== st) permanentRedirect(`/longest-bridges/${st}`);

  const place = placeName(ST);
  const isDC = ST === 'DC';
  const all = lists.longest;
  const n = all.length;
  const { lead: top, longer } = longestIn(all);
  // runners-up of the same sort: after a bridge over water, the next ones over water
  const [second, third] = all.filter((b) => b !== top && b !== longer && (!longer || b.water));
  const rows: ScaleRow[] = all.slice(0, 10).map((b, i) => ({
    rank: i + 1,
    name: b.title,
    state: isDC ? '' : b.where ?? '',
    miles: b.lengthFt / 5280,
    feet: b.lengthFt,
    href: bridgePath(b.id),
    note: b.sections ? `filed as ${b.sections} records end to end` : undefined,
  }));

  // main spans; floating bridges are filed as one span the length of the deck
  const spans = all
    .filter((b) => b.maxSpanFt && !(b.maxSpanFt >= 0.98 * b.lengthFt && /^(Other|Box Beam - Multiple)$/.test(b.design)))
    .sort((a, b) => (b.maxSpanFt ?? 0) - (a.maxSpanFt ?? 0))
    .slice(0, 5);
  const span = spans[0];
  const national = nationalLongest();
  const inTop = national.filter((b) => b.ids.some((i) => i.startsWith(ST)));
  const first = longer ?? top;
  const place1 = national.findIndex((b) => b.ids.includes(first.id));
  const over1 = all.filter((b) => b.lengthFt >= 5280).length;
  const sum = all.reduce((a, b) => a + b.lengthFt, 0) / 5280;
  const notes = lengthNotes(ST);

  const map = getInkMap(ST);
  const marks: InkMark[] = map
    ? all
        .map((b, i) => ({ b, i }))
        .filter(({ b }) => b.lat != null && b.lon != null)
        .map(({ b, i }) => {
          const [x, y] = map.project(b.lon as number, b.lat as number);
          return { key: b.id, x, y, href: bridgePath(b.id), title: `${i + 1}. ${b.title}: ${lengthPhrase(b.lengthFt)}`, r: i < 10 ? 7 : 4, fill: i < 10 ? '#c62828' : '#17212b' };
        })
        .filter((m) => m.x >= 0 && m.y >= 0 && m.x <= map.w && m.y <= map.h)
        .reverse()
    : [];

  const crumbs: Crumb[] = [{ label: 'Home', href: '/' }, { label: 'Longest bridges', href: '/longest-bridges' }, { label: place }];
  const url = `${SITE}/longest-bridges/${st}`;
  const feet = (b: Crossing) => `${formatNumber(Math.round(b.lengthFt))} feet`;
  const both = (b: Crossing) => (b.lengthFt >= 5280 ? `${mi(b.lengthFt)} miles (${feet(b)})` : feet(b));

  const faq: [string, string][] = [
    [
      `What is the longest bridge in ${place}?`,
      `${cap(refTo(top))}: ${both(top)}${top.built !== '—' ? `, built in ${top.built.replace(', ', ' and ')}` : ''}.${longer ? ` That is the longest over water. The inventory also counts elevated roads as bridges, and ${refTo(longer)} is longer: ${both(longer)}.` : ''}`,
    ],
    ...(second ? [[`What is the second-longest bridge in ${place}?`, `${longer ? 'Over water, ' + refTo(second) : cap(refTo(second))}, ${both(second)}${third ? `. Third is ${refTo(third)}, ${both(third)}` : ''}.`] as [string, string]] : []),
    ...(span?.maxSpanFt
      ? [
          [
            `Which bridge in ${place} has the longest span?`,
            `Among the ${n} longest it is ${refTo(span)}: ${formatNumber(Math.round(span.maxSpanFt))} feet between two supports, on a bridge ${lengthPhrase(span.lengthFt)} long.`,
          ] as [string, string],
        ]
      : []),
    [
      `How many bridges in ${place} are longer than a mile?`,
      over1 ? `${over1 >= n ? `At least ${n}` : over1}, counting parallel spans once${longer ? ' and elevated roads as bridges' : ''}.` : `None: the longest, ${refTo(longer ?? top)}, is ${feet(longer ?? top)}. A mile is 5,280.`,
    ],
  ];

  return (
    <>
      <RankingJsonLd
        headline={`Longest Bridges in ${place}`}
        description={`The ${n} longest highway bridges in ${place} by structure length, from the 2025 National Bridge Inventory.`}
        canonicalUrl={url}
        items={all.map((b) => ({ id: b.id, title: b.title }))}
        listName={`Longest bridges in ${place}`}
        listDescription={`The ${n} longest highway bridges in ${place}, parallel spans counted once, with length, longest span, year built, traffic and condition rating.`}
        measured={['Structure length', 'Longest span', 'Year built', 'Average daily traffic', 'Condition rating']}
        place={place}
        breadcrumbItems={crumbs}
        faq={faq}
      />

      <PageHead
        crumbs={crumbs}
        title={
          <>
            The longest bridge in {place} is {refTo(top)}: {lengthPhrase(top.lengthFt).replace(' ', '\u00a0')}
            {longer ? ' over water.' : '.'}
          </>
        }
        lede={
          <p className="m-0">
            <TextLink href={bridgePath(top.id)}>{cap(refTo(top))}</TextLink> {whatItDoes(top)}
            {top.built !== '—' ? `, and was built in ${top.built.replace(', ', ' and ')}` : ''}.
            {top.sections ? ` The inventory files it as ${top.sections} records end to end, ${feet(top)} in all.` : ` Structure length: ${feet(top)}, abutment to abutment.`}
            {longer && (
              <>
                {' '}
                The inventory counts elevated roads as bridges too, so the full list below starts with <TextLink href={bridgePath(longer.id)}>{refTo(longer)}</TextLink>, {lengthPhrase(longer.lengthFt)}.
              </>
            )}
          </p>
        }
      >
        <BridgeElevation lengthFt={top.lengthFt} maxSpanFt={top.maxSpanFt} design={top.design} feature={top.over} name={top.title} water={top.water} />
        {notes.map((x) => (
          <p key={x.url} className="m-0 max-w-[860px] border-l-4 border-ink pl-4 text-lg leading-normal text-ink-2">
            {x.text}{' '}
            <a href={x.url} target="_blank" rel="noopener" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">{x.source}</a>
          </p>
        ))}
      </PageHead>

      <Band
        title={`The ten longest, drawn to one scale`}
        lede={<p className="m-0">Each line is one crossing; where a road has parallel spans, the longer of the two. Piers are drawn schematically.</p>}
      >
        <ToScaleRows rows={rows} />
      </Band>

      {map && (
        <Band title={`Where the long bridges of ${place} stand`} lede={<p className="m-0">Large red dots are the ten longest, dark dots the rest of the list. The fine dots behind them are every other bridge in {isDC ? 'the District' : 'the state'}.</p>}>
          <InkMap map={map} marks={marks} showPoor={false} markDelay={0.6} alt={`Map of ${place} with its ${n} longest bridges marked over all ${formatNumber(map.mapped)} mapped highway bridges`} />
        </Band>
      )}

      <Band
        id="list"
        title={`The ${n} longest bridges in ${place}`}
        lede={<p className="m-0">Structure length from abutment to abutment, as filed in the 2025 National Bridge Inventory. Select a bridge for its inspection record.</p>}
      >
        <CrossingTable rows={all} cols={isDC ? ['length', 'span', 'built', 'adt', 'rating'] : ['where', 'length', 'span', 'built', 'adt', 'rating']} />
      </Band>

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              <Fig>{over1 >= n ? `${n}+` : over1}</Fig> {over1 === 1 ? 'crossing is' : 'crossings are'} a mile long or more.
            </>,
            <>
              End to end, the {n} on this list would reach <Fig>{formatNumber(Math.round(sum))}</Fig> miles.
            </>,
            ...(inTop.length
              ? [
                  <>
                    <Fig>{inTop.length}</Fig> of the <TextLink href="/longest-bridges">100 longest bridges in the country</TextLink> {inTop.length === 1 ? 'is' : 'are'} in {place}
                    {place1 >= 0 ? `; ${refTo(first)} ranks no. ${place1 + 1}` : ''}.
                  </>,
                ]
              : [
                  <>
                    None is among the <TextLink href="/longest-bridges">100 longest bridges in the country</TextLink>; that list ends at {lengthPhrase(national[national.length - 1].lengthFt)}.
                  </>,
                ]),
            ...(span?.maxSpanFt
              ? [
                  <>
                    The longest single span on the list, <Fig>{formatNumber(Math.round(span.maxSpanFt))}</Fig> feet, belongs to <TextLink href={bridgePath(span.id)}>{refTo(span)}</TextLink>.
                  </>,
                ]
              : []),
            <>Length and span are different things: a causeway can run for miles on spans of 50 feet, and a suspension bridge can clear 4,000 feet on a much shorter deck.</>,
            <>The inventory covers public road bridges longer than 20 feet. Railroad bridges, footbridges and tunnels are not in it.</>,
          ]}
        />
      </Band>

      <Questions title={`Questions about long bridges in ${place}`} faq={faq}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href={`/state/${st}`}>All bridges in {place}</TextLink>
          <TextLink href={`/worst-bridges/${st}`}>Worst bridges in {place}</TextLink>
          <TextLink href="/longest-bridges">Longest bridges in the US</TextLink>
          <TextLink href="/longest-span-bridges">Longest spans in the US</TextLink>
        </p>
      </Questions>

      <Band title="Longest bridges in other states">
        <p className="m-0 flex flex-wrap gap-x-4 gap-y-1.5 text-[16px] [&_a]:underline [&_a]:decoration-1 [&_a]:underline-offset-2 [&_a:hover]:text-pencil">
          {getAllStateAbbrs()
            .filter((x) => x !== ST && worthIt(x))
            .map((x) => [x, placeName(x)] as const)
            .sort((a, b) => a[1].localeCompare(b[1]))
            .map(([x, name]) => (
              <a key={x} href={`/longest-bridges/${x.toLowerCase()}`}>{name}</a>
            ))}
        </p>
      </Band>

      <TitleBlock drawing={`Longest bridges in ${place}`} sheet={n} />
      <DataSourceFooter />
    </>
  );
}
