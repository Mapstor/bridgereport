import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { formatNumber, stateNameMap } from '@/lib/data';
import { access, byAge, theBridge, type Covered } from '@/lib/covered';
import { allDrives, driveOf, drivePath, drivesIn, mapLinks } from '@/lib/drives';
import { pageMeta } from '@/lib/page-meta';
import { SITE, bridgePath } from '@/lib/urls';
import CoveredJsonLd from '@/components/CoveredJsonLd';
import DataSourceFooter from '@/components/DataSourceFooter';
import DriveMap from '@/components/look/DriveMap';
import Questions from '@/components/look/Questions';
import { Band, Fig, Notes, PageHead, TextLink, TitleBlock } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';
import { PIC } from '@/lib/pictures';

export const revalidate = 86400;
export const generateStaticParams = () => allDrives().map((d) => ({ state: d.st.toLowerCase(), county: d.slug }));

type Params = Promise<{ state: string; county: string }>;
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const mi = (v: number) => `${v < 0.95 ? v.toFixed(1) : v < 10 ? v.toFixed(1).replace(/\.0$/, '') : Math.round(v)} ${v === 1 ? 'mile' : 'miles'}`;
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { state, county } = await params;
  const d = driveOf(state, county);
  if (!d) return { title: 'Covered bridges by county' };
  const n = d.stops.length + d.unplaced.length;
  return pageMeta({
    title: `Covered Bridges ${d.st === 'IA' ? 'of' : 'in'} ${d.name}, ${d.st}: Map & Driving Tour`,
    description: `All ${n} covered bridges ${d.st === 'IA' ? 'of' : 'in'} ${d.name}, ${stateNameMap()[d.st]} on one map in driving order: miles between stops, year built, length and which ones cars may cross.`,
    url: SITE + drivePath(d),
    picture: PIC.covered,
  });
}

export default async function CountyCoveredBridgesPage({ params }: { params: Params }) {
  const { state, county } = await params;
  const d = driveOf(state, county);
  if (!d) notFound();
  if (state !== state.toLowerCase() || county !== d.slug) permanentRedirect(drivePath(d));

  const names = stateNameMap();
  const l = d.stops;
  const stops = l.length;
  const every = [...l, ...d.unplaced];
  const n = every.length;
  const open = every.filter((b) => b.status === 1);
  const aged = byAge(every);
  const [oldest, next] = aged;
  const longest = l.filter((b) => b.ft).sort((a, b) => b.ft! - a.ft!)[0] ?? null;
  const total = sum(d.legs);
  const hop = d.legs.reduce((a, x, i) => (x > d.legs[a] ? i : a), 0);
  // the two that stand closest together need not follow each other on the drive
  const R = Math.PI / 180;
  const far = (a: Covered, b: Covered) => { const h = Math.sin(((b.lat! - a.lat!) * R) / 2) ** 2 + Math.cos(a.lat! * R) * Math.cos(b.lat! * R) * Math.sin(((b.lon! - a.lon!) * R) / 2) ** 2; return 7917.5 * Math.asin(Math.sqrt(h)); };
  let pair: [Covered, Covered, number] = [l[0], l[1], far(l[0], l[1])];
  for (let i = 0; i < stops; i++) for (let j = i + 1; j < stops; j++) { const q = far(l[i], l[j]); if (q < pair[2]) pair = [l[i], l[j], q]; }
  const listed = every.filter((b) => b.listed).length;
  const others = drivesIn(d.st).filter((x) => x.slug !== d.slug);
  const elsewhere = allDrives().filter((x) => x.st !== d.st).slice(0, 6);
  const links = mapLinks(d);
  const where = `${d.name}, ${names[d.st]}`;
  const url = SITE + drivePath(d);
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Covered Bridges', href: '/covered-bridges' }, { label: names[d.st], href: `/covered-bridges/${d.st.toLowerCase()}` }, { label: d.name }];
  const by = (i: number) => { const t = d.near[i]; return t ? (t[2] < 0.7 ? `in ${t[0]}` : `${mi(t[2])} ${t[3]} of ${t[0]}`) + (t[1] !== d.st ? `, ${t[1]}` : '') : null; };
  const start = by(0);

  const faq: [string, string][] = [
    [`How many covered bridges are in ${d.name}?`, `${n} still stand${open.length === n ? ', all of them filed as open to cars' : open.length ? `. The federal road inventory has ${open.length} of them open to cars; most of the others are for walkers, in parks, on private land or closed` : '. None is in the federal road inventory as open to cars; most are for walkers or stand in parks'}.`],
    ...(oldest ? ([[`What is the oldest covered bridge in ${d.name}?`, `${cap(theBridge(oldest))}, built in ${oldest.year}${next ? `. Next comes ${theBridge(next)}, ${next.year}` : ''}.`]] as [string, string][]) : []),
    ...(longest ? ([[`What is the longest covered bridge in ${d.name}?`, `Of those in the road inventory, ${theBridge(longest)}: ${formatNumber(Math.round(longest.ft!))} feet with its approaches.`]] as [string, string][]) : []),
    ['How far apart are they?', `In the order given here ${mi(total)} in all, measured in a straight line from stop to stop; the roads are longer. The two closest together, ${theBridge(pair[0])} and ${theBridge(pair[1])}, are ${pair[2] < 0.1 ? 'side by side' : `${mi(Math.round(pair[2] * 10) / 10)} apart`}. The longest hop, ${mi(d.legs[hop])}, is from ${theBridge(l[hop])} to ${theBridge(l[hop + 1])}.`],
    ['Can you drive through them?', `${open.length ? `Through ${open.length === n ? `all ${n}` : `${open.length} of the ${n}`}, as far as the federal road inventory shows.` : 'The federal road inventory has none of these open to cars. Ask locally before you count on it.'} Most covered bridges have one lane and a low limit for weight and height. Read the signs at the portal.`],
  ];

  return (
    <>
      <CoveredJsonLd name={`Covered bridges in ${where}`} description={`${n} covered bridges in ${where}, in driving order, with position, year built and access.`} url={url} rows={every} crumbs={crumbs} faq={faq} place={where} />
      <PageHead
        crumbs={crumbs}
        title={<>{where}, has {n} covered bridges. {stops === n ? 'One drive passes them all.' : `One drive passes the ${stops} with a known spot.`}</>}
        lede={
          <p className="m-0">
            <strong className="text-ink">{open.length === n ? `Cars may cross all ${n}.` : open.length ? `Cars may cross ${open.length === 1 ? 'one' : open.length} of them.` : 'None is in the road inventory as open to cars.'}</strong> The drive below starts {start ? `${start} ` : ''}at {theBridge(l[0])} and takes the shortest line past {stops === n ? 'every one' : `all ${stops}`}: {mi(total)} from stop to stop as the crow flies, so longer by road.
            {oldest && ` The oldest dates from ${oldest.year}.`}
          </p>
        }
      >
        <figure className="m-0 flex flex-col gap-3">
          <DriveMap drive={d} label={`Map of ${where} with ${stops} covered bridges numbered in driving order`} />
          <figcaption className="text-[15px] text-ink-2">Red: open to cars. Black: closed, not in the road inventory, for walkers or private. The red line joins the stops; it does not follow the roads. Select a number for the bridge.</figcaption>
        </figure>
        <p className="m-0 flex flex-wrap gap-3">
          {links.map(([a, b, href]) => (
            <a key={a} href={href} target="_blank" rel="noopener nofollow" className="inline-flex min-h-[48px] items-center border-2 border-ink bg-white px-5 font-cond text-xl font-bold text-ink no-underline hover:border-pencil hover:text-pencil">
              {links.length === 1 ? 'Open the drive in Google Maps' : `Google Maps: stops ${a} to ${b}`}
            </a>
          ))}
        </p>
      </PageHead>

      <Band title="The drive, stop by stop">
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule}`}>
            <thead>
              <tr>
                <th scope="col" className="w-9 sm:w-[5%]">Stop</th>
                <th scope="col">Bridge</th>
                <th scope="col" className={`${s.wide} w-[27%]`}>Where</th>
                <th scope="col" className={`${s.r} w-14 sm:w-[8%]`}>Built</th>
                <th scope="col" className={`${s.r} ${s.wide} w-[9%]`}>Length</th>
                <th scope="col" className="w-16 sm:w-[8%]">Cars</th>
                <th scope="col" className={`${s.r} ${s.wide} w-[11%]`}>To the next</th>
                <th scope="col" className="w-12 sm:w-[6%]">Map</th>
              </tr>
            </thead>
            <tbody>
              {l.map((b, i) => (
                <tr key={b.key} id={b.key} className="scroll-mt-24 target:bg-[#fff3c4]">
                  <td>{i + 1}</td>
                  <th scope="row">
                    {b.ids[0] ? <a href={bridgePath(b.ids[0])}>{b.name}</a> : b.name}
                    {b.over && <span className={s.under}>over {b.over}</span>}
                    {by(i) && <span className={`${s.under} ${s.narrow}`}>{by(i)}</span>}
                  </th>
                  <td className={s.wide}>{by(i) ?? '—'}</td>
                  <td className={s.r}>{b.year ?? '—'}</td>
                  <td className={`${s.r} ${s.wide}`}>{b.ft ? `${formatNumber(Math.round(b.ft))} ft` : '—'}</td>
                  <td>{access(b)}</td>
                  <td className={`${s.r} ${s.wide}`}>{i < stops - 1 ? `${d.legs[i].toFixed(1)} mi` : '—'}</td>
                  <td>
                    <a href={`https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lon}`} target="_blank" rel="noopener nofollow" aria-label={`${b.name} on Google Maps`}>Map</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {d.unplaced.length > 0 && <p className="m-0 text-[17px]">Also in the county, without a published position: {d.unplaced.map((b) => `${b.name}${b.year ? ` (${b.year})` : ''}`).join(', ')}.</p>}
        {open.length < n && <p className="m-0 text-[15px] text-ink-2">Cars: a dash marks a bridge that is not in the road inventory. Most of those are for walkers, in a park, on private land or bypassed; check access before you go.</p>}
      </Band>

      <Questions title={`Questions about the covered bridges of ${d.name}`} faq={faq} />

      <Band panel title="General notes">
        <Notes
          items={[
            ...(aged.length ? [<><Fig>{aged.filter((b) => b.year! < 1900).length}</Fig> were built before 1900{aged.length < n ? `; ${n - aged.length} ${n - aged.length === 1 ? 'has' : 'have'} no known year` : ''}.</>] : []),
            ...(listed ? [<><Fig>{listed}</Fig> {listed === 1 ? 'is' : 'are'} on the National Register of Historic Places.</>] : []),
            <>Distances are straight lines between the bridges, and towns are measured from their middle. The order is the shortest we found past all {stops}; a road closure can make another one better.</>,
            <>The list joins Wikidata, Wikipedia&apos;s state lists and the National Register to the federal inventory. Roads and rivers on the map are from Natural Earth, the county line from the Census Bureau.</>,
          ]}
        />
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href={`/covered-bridges/${d.st.toLowerCase()}`}>All covered bridges in {names[d.st]}</TextLink>
          {others.map((x) => <TextLink key={x.slug} href={drivePath(x)}>{x.name}</TextLink>)}
          {elsewhere.map((x) => <TextLink key={x.st + x.slug} href={drivePath(x)}>{x.name}, {names[x.st]}</TextLink>)}
          <TextLink href="/covered-bridges">Covered bridges closest to you</TextLink>
        </p>
      </Band>
      <TitleBlock drawing={`Covered bridges, ${d.name}, ${d.st}`} source="Wikidata, National Register of Historic Places, FHWA National Bridge Inventory 2025" sheet={n} scale="Map to scale" />
      <DataSourceFooter />
    </>
  );
}
