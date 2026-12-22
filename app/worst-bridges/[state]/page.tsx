import { readFileSync } from 'fs';
import { join } from 'path';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { adtHolds, getState, getStateName, getAllStateAbbrs, getCountyName, getNational, getBridgeRanking, stateNameMap, formatNumber, formatPct } from '@/lib/data';
import { getInkMap } from '@/lib/inkmap';
import { pageMeta } from '@/lib/page-meta';
import { recordRef, recordRows, recordTitle } from '@/lib/record-rows';
import { closedIn } from '@/lib/records';
import { monthYear } from '@/lib/bridge-text';
import { stateLists } from '@/lib/state-lists';
import { cityOf } from '@/lib/cities';
import { SITE, bridgePath } from '@/lib/urls';
import RankingJsonLd from '@/components/RankingJsonLd';
import RecordList from '@/components/RecordList';
import DataSourceFooter from '@/components/DataSourceFooter';
import InkMap, { type InkMark } from '@/components/look/InkMap';
import Counter from '@/components/look/Counter';
import Questions from '@/components/look/Questions';
import { PageHead, Band, TitleBlock, TextLink } from '@/components/look/Sheet';
import { RatingRuler } from '@/components/look/Ratings';
import s from '@/components/look/look.module.css';
import type { RankingBridge } from '@/types';
import { PIC } from '@/lib/pictures';

type Props = { params: Promise<{ state: string }> };

const OPEN = 50;
const CLOSED = 120;
const LISTED = 300; // keeps the page light; every bridge rated poor is on its city's and county's lists

export function generateStaticParams() {
  return getAllStateAbbrs().map((state) => ({ state: state.toLowerCase() }));
}

const place = (ab: string) => (ab === 'DC' ? 'Washington, D.C.' : ab === 'VI' ? 'the U.S. Virgin Islands' : getStateName(ab) ?? ab);
/** "Ohio's", "the U.S. Virgin Islands'" */
const own = (name: string) => (/Islands$/.test(name) ? `${name}'` : `${name}'s`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { state } = await params;
  const d = getState(state);
  if (!d) return { title: 'State not found' };
  const name = place(d.state);
  const top = busiest(d.worstBridges ?? [])[0];
  return pageMeta({
    title: `Worst Bridges in ${name}: ${formatNumber(d.poor)} Rated Poor${d.countyCount > 1 && name.length < 16 ? ', by County' : ''}`,
    description: `${formatNumber(d.poor)} of ${own(name)} ${formatNumber(d.total)} bridges, ${formatPct(d.poorPct)}, are rated poor. The busiest${top?.adt ? ` carries ${formatNumber(top.adt)} vehicles a day` : ''}. The lowest-rated, on a map${d.countyCount > 1 ? ' and by county' : ''}.`,
    url: `${SITE}/worst-bridges/${d.state.toLowerCase()}`,
    picture: PIC.worst,
  });
}

const SCALE_WORDS: [number, string][] = [
  [4, 'Poor'],
  [3, 'Serious'],
  [2, 'Critical'],
  [1, '"Imminent" failure'],
  [0, 'Failed'],
];
// NBI item 41
const STATUS: Record<string, string> = { A: 'Open', B: 'Open, posting advised', D: 'Open on temporary shoring', P: 'Open, weight limit', R: 'Open, restricted' };

const busiest = <T extends { id: string; adt?: number | null }>(b: T[]) => b.filter(adtHolds).sort((p, q) => (q.adt ?? 0) - (p.adt ?? 0));

function CountyList({ rows }: { rows: { fips: string; name: string; poor: number; total: number }[] }) {
  return (
    <ol className="m-0 list-none gap-x-10 p-0 md:columns-2">
      {rows.map((c) => (
        <li key={c.fips} className="flex break-inside-avoid items-baseline justify-between gap-3 border-b border-rule py-1.5 text-[17px]">
          <span>{c.name}</span>
          <span className="tabular-nums">
            <strong className="text-pencil">{formatNumber(c.poor)}</strong> <span className="text-ink-3">of {formatNumber(c.total)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export default async function WorstBridgesStatePage({ params }: Props) {
  const { state } = await params;
  const d = getState(state);
  const national = getNational();
  if (!d || !national) notFound();
  const ab = d.state.toLowerCase();
  const name = place(d.state);
  const poor = [...((d.worstBridges ?? []) as unknown as RankingBridge[])].sort((a, b) => (a.lowestRating ?? 9) - (b.lowestRating ?? 9) || (b.adt ?? 0) - (a.adt ?? 0));
  const where = (b: { id: string; countyFips?: string | null }) => cityOf(b.id)?.name ?? (b.countyFips ? getCountyName(d.state, b.countyFips) : null) ?? '';
  const ten = busiest(poor).slice(0, 10);
  const low = getBridgeRanking('worst_condition').filter((b) => b.state === d.state);
  const open = busiest(low.filter((b) => b.status && STATUS[b.status]));
  const closed = closedIn(d.state);
  // every one the state filed, the few without a page of their own included
  const shut = (JSON.parse(readFileSync(join(process.cwd(), 'data', 'inventory.json'), 'utf-8')) as { states: Record<string, number[]> }).states[d.state]?.[2] ?? closed.length;
  const counties = (stateLists(ab)?.counties ?? []).filter((c) => c.poor > 0).sort((a, b) => b.poor - a.poor);
  const names = stateNameMap();
  const crumbs = [{ label: 'Home', href: '/' }, { label: name.replace(/^the /, ''), href: `/state/${ab}` }, { label: 'Worst bridges' }];
  const url = `${SITE}/worst-bridges/${ab}`;

  const map = getInkMap(d.state);
  const marks: InkMark[] = map
    ? ten
        .filter((b) => b.lat != null && b.lon != null)
        .map((b) => {
          const [x, y] = map.project(b.lon as number, b.lat as number);
          return { key: b.id, x, y, href: bridgePath(b.id), title: `${recordTitle(b)}: lowest rating ${b.lowestRating ?? '—'}, ${formatNumber(b.adt ?? 0)} vehicles a day` };
        })
        .filter((m) => m.x >= 0 && m.y >= 0 && m.x <= map.w && m.y <= map.h)
    : [];
  const byRating = [0, 1, 2, 3, 4].map((r) => d.ratingDistribution[String(r)] ?? 0);
  const than = d.poorPct > national.poorPct ? 'above' : d.poorPct < national.poorPct ? 'below' : 'equal to';

  const faq: [string, string][] = [
    [`How many bridges in ${name} are in poor condition?`, `${formatNumber(d.poor)} of ${formatNumber(d.total)}, or ${formatPct(d.poorPct)}, in the 2025 National Bridge Inventory. That is ${than} the national share of ${formatPct(national.poorPct)}.`],
    ...(open.length
      ? [[`What is the worst bridge in ${name} still open to traffic?`, `The busiest one rated 3 or lower is ${recordRef(open[0])}${where(open[0]) ? ` in ${where(open[0])}` : ''}, rated ${open[0].lowestRating} with ${formatNumber(open[0].adt ?? 0)} vehicles a day. ${formatNumber(open.length)} ${open.length === 1 ? 'bridge' : 'bridges'} in ${name} rated 3 or lower ${open.length === 1 ? 'is' : 'are'} open.`] as [string, string]]
      : []),
    ...(shut > 0 ? [[`How many bridges are closed in ${name}?`, `${formatNumber(shut)} ${shut === 1 ? 'is' : 'are'} filed as closed to all traffic in the 2025 National Bridge Inventory${d.total ? `, ${((100 * shut) / d.total).toFixed(1)}% of the state's bridges` : ''}. Closures since then are not in it.`] as [string, string]] : []),
    ...(counties.length > 1 ? [[`Which county in ${name} has the most poor bridges?`, `${counties[0].name}, with ${formatNumber(counties[0].poor)} of its ${formatNumber(counties[0].total)} bridges rated poor. ${counties[1].name} is next with ${formatNumber(counties[1].poor)}.`] as [string, string]] : []),
    ['Is it dangerous to drive over a bridge rated poor?', 'A poor rating means a main part of the bridge has deteriorated, not that it is about to fail. Under federal inspection rules a bridge that cannot carry legal loads must be posted with a weight limit or closed.'],
  ];

  return (
    <>
      <RankingJsonLd
        headline={`Worst bridges in ${name}`}
        description={`${formatNumber(d.poor)} bridges in ${name} rated poor in the 2025 National Bridge Inventory, lowest-rated first.`}
        canonicalUrl={url}
        picture={PIC.worst}
        items={poor.slice(0, 100)}
        listName={`Lowest-rated bridges in ${name}`}
        measured={['Lowest condition rating', 'Average daily traffic', 'Year built', 'Location']}
        listDescription={`Bridges in ${name} with the lowest condition ratings in the 2025 National Bridge Inventory`}
        itemListOrder="Ascending"
        breadcrumbItems={crumbs}
        place={name}
        faq={faq}
      />

      <PageHead
        crumbs={crumbs}
        title={
          d.poor > 0 ? (
            <>
              {formatNumber(d.poor)} bridges in {name} are rated poor, {formatPct(d.poorPct)} of all the bridges there.
            </>
          ) : (
            <>No bridge in {name} is rated poor.</>
          )
        }
        lede={
          <p className="m-0">
            {ten[0] && (
              <>
                The busiest is {recordRef(ten[0])}
                {where(ten[0]) ? ` in ${where(ten[0])}` : ''}, with {formatNumber(ten[0].adt ?? 0)} vehicles a day.{' '}
              </>
            )}
            {low.length > 0 && (
              <>
                {formatNumber(low.length)} {low.length === 1 ? 'bridge is' : 'bridges are'} rated 3 or lower, and {open.length ? formatNumber(open.length) : 'none'} of those{' '}
                {open.length === 1 ? 'is' : 'are'} still open.{' '}
              </>
            )}
            Nationally {formatPct(national.poorPct)} of bridges are poor: a deck, superstructure, substructure or culvert scoring 4 or lower out of 9.
          </p>
        }
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
          <Counter value={d.poor} name="worstPoor" className="text-[56px] leading-none text-pencil md:text-[88px]" label={`${formatNumber(d.poor)} bridges rated poor`} />
          <span className="text-[24px] text-pencil md:text-[32px]">rated poor</span>
          <span className="text-[20px] font-semibold text-ink-2 md:text-[24px]">of {formatNumber(d.total)}</span>
        </div>
        {map && (
          <figure className="m-0 flex flex-col gap-3">
            <InkMap map={map} priority marks={marks} alt={`Map of ${name} with its bridges as dots; the ${formatNumber(map.poor)} rated poor are red and the ten busiest of them are ringed.`} />
            <figcaption className="text-[15px] text-ink-2">Red: rated poor. Ringed: the {marks.length} busiest of them; select one to open its record.</figcaption>
          </figure>
        )}
      </PageHead>

      {ten.length > 0 && (
        <Band title={`The busiest poor bridges in ${name}`} lede={<p className="m-0">Rated 4 or lower at the last inspection, by vehicles a day.</p>}>
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={`${s.table} ${s.schedule}`}>
              <thead>
                <tr>
                  <th scope="col">Bridge</th>
                  <th scope="col" className={`${s.r} w-20 sm:w-[17%]`}>Vehicles a day</th>
                  <th scope="col" className={`${s.r} w-14 sm:w-[12%]`}>Lowest rating</th>
                  <th scope="col" className={`${s.r} ${s.wide} w-[10%]`}>Built</th>
                </tr>
              </thead>
              <tbody>
                {ten.map((b) => (
                  <tr key={b.id}>
                    <th scope="row">
                      <a href={bridgePath(b.id)}>{recordTitle(b)}</a>
                      {where(b) && <span className={s.under}>{where(b)}</span>}
                    </th>
                    <td className={s.r}>{formatNumber(b.adt ?? 0)}</td>
                    <td className={`${s.r} ${s.bad}`}>{b.lowestRating}</td>
                    <td className={`${s.r} ${s.wide}`}>{b.yearBuilt ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Band>
      )}

      {open.length > 0 && (
        <Band title="Rated 3 or lower and still open" lede={<p className="m-0">{open.length > OPEN ? `The ${OPEN} busiest of ${formatNumber(open.length)}.` : 'Busiest first.'} The status is the one on file at the last inspection.</p>}>
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={`${s.table} ${s.schedule}`}>
              <thead>
                <tr>
                  <th scope="col">Bridge</th>
                  <th scope="col" className={`${s.r} w-14 sm:w-[12%]`}>Lowest rating</th>
                  <th scope="col" className={`${s.wide} w-[24%]`}>Status</th>
                  <th scope="col" className={`${s.r} w-20 sm:w-[16%]`}>Vehicles a day</th>
                </tr>
              </thead>
              <tbody>
                {open.slice(0, OPEN).map((b) => (
                  <tr key={b.id}>
                    <th scope="row">
                      <a href={bridgePath(b.id)}>{recordTitle(b)}</a>
                      {where(b) && <span className={s.under}>{where(b)}</span>}
                      <span className={`${s.under} ${s.narrow}`}>{STATUS[b.status as string]}</span>
                    </th>
                    <td className={`${s.r} ${s.bad}`}>{b.lowestRating}</td>
                    <td className={s.wide}>{STATUS[b.status as string]}</td>
                    <td className={s.r}>{formatNumber(b.adt ?? 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Band>
      )}

      {closed.length > 0 && (
        <Band
          id="closed"
          title={shut === 1 ? `One bridge in ${name} is closed to all traffic` : `${formatNumber(shut)} bridges in ${name} are closed to all traffic`}
          lede={
            <p className="m-0">
              Filed as closed in the 2025 inventory, with the month of the last inspection on file. Some have reopened or been replaced since, and newer closures are not here.
              {closed.length > CLOSED ? ` These are the ${CLOSED} that carried the most traffic.` : ''}
            </p>
          }
        >
          <ul className="m-0 list-none gap-x-10 p-0 md:columns-2">
            {closed.slice(0, CLOSED).map((b) => (
              <li key={b.id} className="break-inside-avoid border-b border-rule py-1.5 text-[17px]">
                <a href={bridgePath(b.id)} className="underline decoration-1 underline-offset-2 hover:text-pencil">{recordTitle(b)}</a>
                <span className={s.under}>{[where(b), monthYear(b.inspect)].filter(Boolean).join(', ')}</span>
              </li>
            ))}
          </ul>
        </Band>
      )}

      {counties.length > 1 && (
        <Band id="by-county" title={`Poor bridges by county`} lede={<p className="m-0">Every county in {name} with a bridge rated poor.</p>}>
          <CountyList rows={counties.slice(0, 24)} />
          {counties.length > 24 && (
            <details>
              <summary className="cursor-pointer py-3 text-[17px] font-semibold underline decoration-1 underline-offset-2">The other {counties.length - 24} counties</summary>
              <CountyList rows={counties.slice(24)} />
            </details>
          )}
        </Band>
      )}

      {poor.length > 0 && (
        <Band
          id="list"
          title={`The lowest-rated bridges in ${name}`}
          lede={<p className="m-0">{poor.length > LISTED ? `The ${LISTED} lowest of ${formatNumber(poor.length)} rated poor` : `All ${formatNumber(poor.length)} rated poor`}, lowest rating first and then by traffic. Many of those rated 0 are closed.</p>}
        >
          <RecordList rows={recordRows(poor.slice(0, LISTED), (b) => (adtHolds(b) ? formatNumber(b.adt as number) : '—'))} valueLabel="Vehicles a day" stateNames={names} hideState />
        </Band>
      )}

      <Band
        title={`How ${own(name)} bridges rate`}
        lede={
          <p className="m-0">
            Each bridge counted once, at its lowest main element. Of the {formatNumber(d.poor)} rated poor,{' '}
            {byRating
              .map((n, r) => [n, r] as const)
              .filter(([n]) => n > 0)
              .map(([n, r]) => `${formatNumber(n)} score ${r}`)
              .join(', ')}
            .
          </p>
        }
      >
        <RatingRuler distribution={d.ratingDistribution} label={`Bar chart of ${name.replace(/^the /, '')} bridges by lowest condition rating from 0 to 9`} />
        <dl className="m-0 flex flex-wrap gap-x-10 gap-y-2 text-lg">
          {SCALE_WORDS.map(([r, w]) => (
            <div key={r} className="flex items-baseline gap-3">
              <dt className="font-cond text-[26px] font-bold text-pencil">{r}</dt>
              <dd className="m-0">{w}</dd>
            </div>
          ))}
        </dl>
      </Band>

      <Questions title={`Questions about ${own(name)} worst bridges`} faq={faq}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href={`/state/${ab}`}>All {name.replace(/^the /, '')} bridges</TextLink>
          <TextLink href="/worst-condition-bridges">Worst bridges nationwide</TextLink>
          <TextLink href="/methodology">How the ratings work</TextLink>
        </p>
      </Questions>

      <TitleBlock drawing={`Bridges rated poor, ${name}`} sheet={formatNumber(d.poor)} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}
