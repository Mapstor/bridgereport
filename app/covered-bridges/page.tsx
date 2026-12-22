import type { Metadata } from 'next';
import { formatNumber, stateNameMap } from '@/lib/data';
import { getUsMap } from '@/lib/albers';
import { pageMeta } from '@/lib/page-meta';
import { bridgePath } from '@/lib/urls';
import { allCovered, byAge, coveredStates, theBridge, type Covered } from '@/lib/covered';
import DataSourceFooter from '@/components/DataSourceFooter';
import Finder from '@/components/near/Finder';
import CoveredTable from '@/components/CoveredTable';
import DriveList from '@/components/DriveList';
import { allDrives } from '@/lib/drives';
import CoveredJsonLd from '@/components/CoveredJsonLd';
import DotMap, { type MapDot } from '@/components/look/DotMap';
import Counter from '@/components/look/Counter';
import Questions from '@/components/look/Questions';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';
import { PIC } from '@/lib/pictures';

const URL = 'https://www.bridgereport.org/covered-bridges';
const MANUAL = 'https://www.fhwa.dot.gov/publications/research/infrastructure/structures/04098/01.cfm';
const INTRANS = 'https://www.intrans.iastate.edu/news/preserving-americas-historical-covered-bridges/';

export const revalidate = 86400;

export function generateMetadata(): Metadata {
  const total = allCovered().length;
  const [a, b, c] = coveredStates();
  return pageMeta({
    title: `Covered Bridges Near Me and by State: All ${total}, Mapped`,
    description: `Find the covered bridges near any city or ZIP code. ${total} still stand in the US: ${a.count} in ${a.name}, ${b.count} in ${b.name}, ${c.count} in ${c.name}. Ages, maps, open to cars or not.`,
    url: URL,
    picture: PIC.covered,
  });
}

export default function CoveredBridgesPage() {
  const all = allCovered();
  const states = coveredStates();
  const names = stateNameMap();
  const [first, second, third, fourth] = states;
  const aged = byAge(all);
  const ten = aged.slice(0, 10);
  const tenKeys = new Set(ten.map((b) => b.key));
  const long = all.filter((b) => b.ft).sort((a, b) => b.ft! - a.ft!);
  const open = all.filter((b) => b.status === 1).length;
  const old = aged.filter((b) => b.year! < 1900).length;
  const modern = aged.filter((b) => b.year! >= 1955).length;
  const listed = all.filter((b) => b.listed).length;
  const named = (b: Covered) => `${theBridge(b)} in ${b.states.map((x) => names[x]).join(' and ')}`;
  const hyde = all.find((b) => b.name === 'Hyde Hall Bridge');
  const statePage = new Map(states.map((x) => [x.st, x.page]));
  const href = (b: Covered) => (b.ids[0] ? bridgePath(b.ids[0]) : statePage.get(b.states[0]) ? `/covered-bridges/${b.states[0].toLowerCase()}#${b.key}` : '#by-state');

  const usMap = getUsMap();
  const dots: MapDot[] = aged
    .concat(all.filter((b) => !b.year))
    .filter((b) => b.lat != null && b.lon != null)
    .map((b, i, arr) => {
      const [x, y] = usMap.project(b.lon as number, b.lat as number);
      return { key: b.key, href: href(b), title: `${b.name}, ${b.states.map((x2) => names[x2]).join(' and ')}${b.year ? `, built ${b.year}` : ''}`, x, y, r: 3, highlight: tenKeys.has(b.key), enter: (i / arr.length) * 70 };
    })
    .reverse();

  const faq: [string, string][] = [
    ['Which state has the most covered bridges?', `${first.name}, with ${first.count}. ${second.name} follows with ${second.count}, ${third.name} with ${third.count} and ${fourth.name} with ${fourth.count}. For its size Vermont has the most: about one for every ${Math.round(9217 / third.count)} square miles of land.`],
    ['How many covered bridges are left in the United States?', `At least ${total(all)} that can be named and placed. ${old} of those with a known year were built before 1900 and ${modern} since 1955. The federal covered bridge manual counts fewer than 900 historic ones left of about 14,000 that once stood.`],
    ['Why were bridges covered?', 'To keep the weather off the timber. The roof and walls protect the trusses that carry the load; engineers at Iowa State University put the life of a covered timber bridge at up to five times that of an uncovered one.'],
    ['What is the oldest covered bridge in the United States?', hyde ? `Hyde Hall Bridge in Glimmerglass State Park, New York, built in 1825, is the oldest with documents to show it. Pennsylvania’s Hassenplug Bridge is also dated 1825. The oldest still open to cars on public roads are ${listOf(aged.filter((b) => b.status === 1 && b.name !== 'Hassenplug Bridge').slice(0, 2).map((b) => `${named(b)} (${b.year})`))}.` : ''],
    ['What is the longest covered bridge in the United States?', `${cap(theBridge(long[0]))} near Ashtabula, Ohio: ${formatNumber(Math.round(long[0].ft!))} feet, opened in ${long[0].year}. The longest from the 19th century is ${theBridge(long.find((b) => b.year && b.year < 1900)!)} between New Hampshire and Vermont, ${formatNumber(Math.round(long.find((b) => b.year && b.year < 1900)!.ft!))} feet, built in ${long.find((b) => b.year && b.year < 1900)!.year}.`],
    ['Can you drive through a covered bridge?', `Through ${open} of them: they are on public roads and filed as open to cars, most with a posted weight limit and a single lane. Most of the others are kept for walkers, stand in parks or on private land, or are closed.`],
  ];
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Covered Bridges' }];

  return (
    <>
      <CoveredJsonLd name="Covered Bridges in the United States" description={`${all.length} covered bridges standing in the United States, with position, year built and access.`} url={URL} rows={aged} crumbs={crumbs} faq={faq} csv="/data/covered-bridges.csv" />

      <PageHead
        crumbs={crumbs}
        title={
          <>
            {all.length} covered bridges still stand in the United States. {first.name} has the most: {first.count}.
          </>
        }
        lede={
          <p className="m-0">
            Type a city or ZIP code to see the ones closest to you, or go by state. Cars may still cross {open} of them.
          </p>
        }
      >
        <Finder lead="covered" stateNames={names} />
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
          <Counter value={all.length} name="covered" duration={2.6} className="text-[56px] leading-none text-pencil md:text-[88px]" label={`${all.length} covered bridges`} />
          <span className="text-[24px] text-pencil md:text-[32px]">covered bridges, mapped</span>
        </div>
        <figure className="m-0 flex flex-col gap-2">
          <DotMap
            intro
            width={usMap.width}
            height={usMap.height}
            statesPath={usMap.statesPath}
            dots={dots}
            ariaLabel={`Map of the contiguous United States with ${dots.length} covered bridges as dots, clustered in Pennsylvania, Ohio, Vermont, Indiana and western Oregon`}
          />
          <figcaption className="text-[15px] text-ink-2">Dots drop in oldest first. Red: the ten oldest. Select a dot for the bridge.</figcaption>
        </figure>
      </PageHead>

      <Band id="by-state" title="Covered bridges by state" lede={<p className="m-0">Every state that has one. Open to cars means on a public road and not filed as closed.</p>}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule}`}>
            <thead>
              <tr>
                <th scope="col" className="w-8 sm:w-[6%]">No.</th>
                <th scope="col">State</th>
                <th scope="col" className={`${s.r} w-[22%] sm:w-[14%]`}>Covered bridges</th>
                <th scope="col" className={`${s.r} w-[22%] sm:w-[14%]`}>Open to cars</th>
                <th scope="col" className={`${s.wide} w-[36%]`}>Oldest</th>
              </tr>
            </thead>
            <tbody>
              {states.map((x, i) => (
                <tr key={x.st}>
                  <td>{i + 1}</td>
                  <th scope="row">{x.page ? <a href={`/covered-bridges/${x.st.toLowerCase()}`}>{x.name}</a> : x.name}</th>
                  <td className={s.r}>{x.count}</td>
                  <td className={s.r}>{x.open || '—'}</td>
                  <td className={s.wide}>{x.oldest ? `${x.oldest.name}, ${x.oldest.year}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Band id="tours" title="Covered bridge driving tours" lede={<p className="m-0">Every county with five or more. Each page has the bridges on one map, numbered in driving order, with the miles between them and links that open the route in Google Maps.</p>}>
        <DriveList drives={allDrives()} names={names} />
      </Band>

      <Band title="The ten oldest">
        <CoveredTable rows={ten} names={names} numbered />
      </Band>

      <Band title="The ten longest on public roads" lede={<p className="m-0">Length as the federal inventory files it, approaches included.</p>}>
        <CoveredTable rows={long.slice(0, 10)} names={names} numbered />
      </Band>

      <Band title="In states without a page of their own">
        <CoveredTable rows={states.filter((x) => !x.page).flatMap((x) => all.filter((b) => b.states[0] === x.st))} names={names} />
      </Band>

      <Questions title="Questions about covered bridges" faq={faq}>
        <p className="m-0 mt-2 text-[15px] text-ink-2">
          Sources: <TextLink href={MANUAL}>Covered Bridge Manual, Federal Highway Administration</TextLink>; <TextLink href={INTRANS}>Institute for Transportation, Iowa State University</TextLink>.
        </p>
      </Questions>

      <Band panel title="How they were counted">
        <Notes
          items={[
            <>The National Bridge Inventory has no field for a roof and leaves out bridges closed to road traffic, so the list starts elsewhere: Wikidata, Wikipedia&apos;s state lists and the National Register of Historic Places.</>,
            <>Each bridge was then matched to its inventory record by position, name and material. A concrete bridge beside a covered one does not count as it.</>,
            <>
              Burned, washed-out and dismantled bridges were taken out. <Fig>{listed}</Fig> of the rest are on the National Register.
            </>,
            <>Small roofed footbridges on golf courses, farms and private drives are mostly missing, so the true number is higher.</>,
          ]}
        />
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <a href="/data/covered-bridges.csv" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
            Download the list (CSV)
          </a>
          <TextLink href="/historic-bridges">Historic bridges</TextLink>
          <TextLink href="/oldest-bridges">Oldest bridges</TextLink>
          <TextLink href="/bridges-near-me">All bridges near you</TextLink>
        </p>
      </Band>

      <TitleBlock drawing="Covered bridges of the United States" source="Wikidata, National Register of Historic Places, FHWA National Bridge Inventory 2025" sheet={all.length} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}

const total = (l: Covered[]) => formatNumber(l.length);
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const listOf = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
