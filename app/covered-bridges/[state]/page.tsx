import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { formatNumber, getStateName, stateNameMap } from '@/lib/data';
import { pageMeta } from '@/lib/page-meta';
import { bridgePath } from '@/lib/urls';
import { getInkMap } from '@/lib/inkmap';
import { drivePath, drivesIn } from '@/lib/drives';
import { byAge, coveredIn, coveredNearCities, coveredPage, coveredStates, theBridge, type Covered } from '@/lib/covered';
import DataSourceFooter from '@/components/DataSourceFooter';
import CoveredTable from '@/components/CoveredTable';
import DriveList from '@/components/DriveList';
import CoveredJsonLd from '@/components/CoveredJsonLd';
import InkMap, { type InkMark } from '@/components/look/InkMap';
import Counter from '@/components/look/Counter';
import Questions from '@/components/look/Questions';
import { LineBars } from '@/components/look/Ratings';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink } from '@/components/look/Sheet';
import { PIC } from '@/lib/pictures';

export const revalidate = 86400;

export function generateStaticParams() {
  return coveredStates()
    .filter((x) => x.page)
    .map((x) => ({ state: x.st.toLowerCase() }));
}

const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const listOf = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);

/** counties with the most, for the lede and the bars */
function counties(l: Covered[], st: string): { name: string; count: number }[] {
  const by = new Map<string, number>();
  for (const b of l) if (b.states[0] === st && b.countyName) by.set(b.countyName, (by.get(b.countyName) ?? 0) + 1);
  return [...by].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export async function generateMetadata({ params }: { params: Promise<{ state: string }> }): Promise<Metadata> {
  const { state } = await params;
  const st = state.toUpperCase();
  const name = getStateName(st);
  if (!name || !coveredPage(st)) return { title: 'Covered bridges by state' };
  const l = coveredIn(st);
  const oldest = byAge(l)[0];
  const top = counties(l, st).slice(0, 3);
  return pageMeta({
    title: `Covered Bridges in ${name}: Map and List of All ${l.length}`,
    description: `${l.length} covered bridges stand in ${name}${l.some((b) => b.status === 1) ? `, ${l.filter((b) => b.status === 1).length} of them open to cars` : ''}. ${top.length > 1 && top[0].count > top[1].count ? `${top[0].name} has the most, ${top[0].count}. ` : ''}${oldest ? `The oldest is ${theBridge(oldest)}, ${oldest.year}.` : ''}`,
    url: `https://www.bridgereport.org/covered-bridges/${state.toLowerCase()}`,
    picture: PIC.covered,
  });
}

export default async function StateCoveredBridgesPage({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const st = state.toUpperCase();
  const name = getStateName(st);
  if (!name) notFound();
  if (state !== state.toLowerCase()) permanentRedirect(`/covered-bridges/${state.toLowerCase()}`);
  if (!coveredPage(st)) permanentRedirect('/covered-bridges');

  const names = stateNameMap();
  const l = coveredIn(st);
  const all = coveredStates();
  const rank = all.findIndex((x) => x.st === st);
  const n = l.length;
  const open = l.filter((b) => b.status === 1);
  const none = l.filter((b) => b.status === 0).length;
  const aged = byAge(l);
  const oldest = aged[0];
  const longest = l.filter((b) => b.ft).sort((a, b) => b.ft! - a.ft!)[0] ?? null;
  const by = counties(l, st);
  const listed = l.filter((b) => b.listed).length;
  const pre1900 = aged.filter((b) => b.year! < 1900).length;
  const url = `https://www.bridgereport.org/covered-bridges/${st.toLowerCase()}`;
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Covered Bridges', href: '/covered-bridges' }, { label: name }];
  const rows = [...l].sort((a, b) => (a.states[0] === st ? 0 : 1) - (b.states[0] === st ? 0 : 1) || (a.countyName ?? '').localeCompare(b.countyName ?? '') || a.name.localeCompare(b.name));
  const ties = by.filter((c) => c.count === by[0].count).map((c) => c.name);

  const drives = drivesIn(st);
  const tour = new Map(drives.map((d) => [d.name, drivePath(d)]));
  const map = getInkMap(st);
  const marks: InkMark[] = map
    ? l
        .filter((b) => b.lat != null && b.lon != null)
        .map((b) => {
          const [x, y] = map.project(b.lon as number, b.lat as number);
          return { key: b.key, x, y, href: b.ids[0] ? bridgePath(b.ids[0]) : `#${b.key}`, title: `${b.name}${b.year ? `, built ${b.year}` : ''}${b.status === 1 ? ', open to cars' : ''}`, r: n > 60 ? 5 : 6, fill: b.status === 1 ? '#c62828' : '#17212b' };
        })
        .filter((m) => m.x >= 0 && m.y >= 0 && m.x <= map.w && m.y <= map.h)
    : [];

  const filed = n - none;
  const inventory =
    filed === 0
      ? 'None is in the federal road inventory. Most are kept for walkers, stand in parks or on private land, or were bypassed.'
      : `${filed === n ? 'All of them are' : filed === 1 ? 'One is' : `${filed} are`} in the federal road inventory${open.length === filed ? ' and open to cars' : open.length ? `, ${open.length} of those open to cars` : ', none of them open to cars'}${none ? `; ${none === 1 ? 'the other one is' : `most of the other ${none} are`} kept for walkers, stand${none === 1 ? 's' : ''} in parks or on private land, or ${none === 1 ? 'was' : 'were'} bypassed` : ''}.`;
  const faq: [string, string][] = [
    [`How many covered bridges are in ${name}?`, `${n} that can be named and placed${rank === 0 ? ', more than in any other state' : rank < 6 ? `, the ${['', 'second', 'third', 'fourth', 'fifth', 'sixth'][rank]} most of any state` : ''}. ${inventory}`],
    ...(oldest ? ([[`What is the oldest covered bridge in ${name}?`, `${cap(theBridge(oldest))}${oldest.countyName ? ` in ${oldest.countyName}` : ''}, built in ${oldest.year}${aged[1] ? `. Next comes ${theBridge(aged[1])}, ${aged[1].year}` : ''}.`]] as [string, string][]) : []),
    ...(longest ? ([[`What is the longest covered bridge in ${name}?`, `Of those in the road inventory, ${theBridge(longest)}: ${formatNumber(Math.round(longest.ft!))} feet with its approaches${longest.year ? `, built in ${longest.year}` : ''}.`]] as [string, string][]) : []),
    ...(by.length > 1 && by[0].count > 2
      ? ([[`Which county in ${name} has the most covered bridges?`, ties.length > 2 ? `${listOf(ties)} have ${by[0].count} each.` : `${listOf(ties)}, with ${by[0].count}${ties.length > 1 ? ' each' : ''}${by[ties.length] ? `, ahead of ${by[ties.length].name} with ${by[ties.length].count}` : ''}.`]] as [string, string][])
      : []),
    ...coveredNearCities(st).map((c): [string, string] => {
      const where = ({ b, miles }: (typeof c.rows)[number]) => `${theBridge(b)}${b.countyName ? ` in ${b.countyName}${b.states[0] === st ? '' : `, ${names[b.states[0]]}`}` : ''} (${miles < 1.5 ? 'about a mile' : `${Math.round(miles)} miles`})`;
      return [`Which covered bridges are closest to ${c.city}?`, `From the middle of the city in a straight line: ${listOf(c.rows.map(where))}.`];
    }),
  ];

  return (
    <>
      <CoveredJsonLd name={`Covered Bridges in ${name}`} description={`${n} covered bridges standing in ${name}, with position, year built and access.`} url={url} rows={rows} crumbs={crumbs} faq={faq} place={name} />

      <PageHead
        crumbs={crumbs}
        title={
          <>
            {name} has {n} covered bridges{rank === 0 ? ', more than any other state' : oldest ? `; the oldest dates from ${oldest.year}` : ''}.
          </>
        }
        lede={
          <p className="m-0">
            {open.length === 0 ? 'None of them is in the federal road inventory as open to cars. ' : open.length === n ? 'Cars may cross all of them. ' : `Cars may cross ${open.length}; most of the rest are for walkers, in parks, on private land or closed. `}
            {by.length > 1 && by[0].count > 2 && ties.length === 1 && `${by[0].name} has the most, ${by[0].count}.`}
          </p>
        }
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
          <Counter value={n} name="coveredState" duration={2} className="text-[56px] leading-none text-pencil md:text-[88px]" label={`${n} covered bridges`} />
          <span className="text-[24px] text-pencil md:text-[32px]">covered bridges</span>
        </div>
        {map && (
          <figure className="m-0 flex flex-col gap-3">
            <InkMap map={map} priority showPoor={false} markDelay={0.4} marks={marks} alt={`Map of ${name} with ${marks.length} covered bridges marked`} />
            <figcaption className="text-[15px] text-ink-2">Red: open to cars. Black: walkers only, private, closed or bypassed. Fine dots: every other highway bridge. Select a mark for the bridge.</figcaption>
          </figure>
        )}
        <p className="m-0 text-lg">
          <TextLink href="/covered-bridges">Find the covered bridges closest to you</TextLink>
        </p>
      </PageHead>

      {drives.length > 0 && (
        <Band title={drives.length === 1 ? `The drive through ${drives[0].name}` : 'Driving tours by county'} lede={<p className="m-0">The bridges of one county on one map, numbered in the shortest order we found, with links that open the route in Google Maps.</p>}>
          <DriveList drives={drives} />
        </Band>
      )}

      <Band title={`All ${n} covered bridges in ${name}, by county`}>
        <CoveredTable rows={rows} names={names} inState={st} />
        {none > 0 && <p className="m-0 text-[15px] text-ink-2">Cars: a dash marks a bridge that is not in the road inventory. Most of those are for walkers, in a park, on private land or bypassed; check access before you go.</p>}
      </Band>

      {by.length > 3 && by[0].count > 2 && (
        <Band title="By county">
          <div className="grid grid-cols-1 gap-x-14 gap-y-3.5 md:grid-cols-2">
            <LineBars rows={by.slice(0, Math.min(8, Math.ceil(by.length / 2))).map((c, i) => ({ label: c.name, value: c.count, href: tour.get(c.name), red: i === 0 }))} />
            <LineBars rows={by.slice(Math.min(8, Math.ceil(by.length / 2)), 16).map((c) => ({ label: c.name, value: c.count, href: tour.get(c.name) }))} />
          </div>
        </Band>
      )}

      <Questions title={`Questions about ${name}’s covered bridges`} faq={faq} />

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              <Fig>{pre1900}</Fig> were built before 1900{aged.length < n ? `; ${n - aged.length} have no known year` : ''}.
            </>,
            <>
              <Fig>{listed}</Fig> are on the National Register of Historic Places.
            </>,
            <>
              The list joins Wikidata, Wikipedia&apos;s state lists and the National Register to the federal inventory; small roofed footbridges are mostly missing.{' '}
              <TextLink href="/covered-bridges#by-state">How states compare</TextLink>
            </>,
            <>Many covered bridges carry one lane and a low weight limit. Read the signs at the portal.</>,
          ]}
        />
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          {all
            .filter((x) => x.page && x.st !== st)
            .slice(0, 6)
            .map((x) => (
              <TextLink key={x.st} href={`/covered-bridges/${x.st.toLowerCase()}`}>
                Covered bridges in {x.name}
              </TextLink>
            ))}
          <TextLink href={`/state/${st.toLowerCase()}`}>All {name} bridges</TextLink>
        </p>
      </Band>

      <TitleBlock drawing={`Covered bridges, ${name}`} source="Wikidata, National Register of Historic Places, FHWA National Bridge Inventory 2025" sheet={n} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}
