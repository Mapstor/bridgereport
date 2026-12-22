import type { Metadata } from 'next';
import { getNational, stateNameMap, formatNumber } from '@/lib/data';
import { getUsMap } from '@/lib/albers';
import { pageMeta } from '@/lib/page-meta';
import { nationalSpans, spanFacts, everyState, type Crossing } from '@/lib/state-lists';
import { allFamous, famousPath } from '@/lib/famous';
import { typeData, typeUrl } from '@/lib/type-data';
import { SITE, bridgePath } from '@/lib/urls';
import RankingJsonLd from '@/components/RankingJsonLd';
import DataSourceFooter from '@/components/DataSourceFooter';
import BridgeElevation from '@/components/look/BridgeElevation';
import ToScaleRows, { type ScaleRow } from '@/components/look/ToScaleRows';
import DotMap, { type MapDot } from '@/components/look/DotMap';
import EveryState from '@/components/look/EveryState';
import Questions from '@/components/look/Questions';
import Diagrams from '@/components/look/Diagrams';
import { LIST_DIAGRAMS } from '@/lib/diagrams';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, hide } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';
import { PIC } from '@/lib/pictures';

const url = `${SITE}/longest-span-bridges`;
const title = 'Longest Suspension Bridges in the US & 100 Longest Spans';
const description =
  'The longest suspension bridge in the US is the Verrazzano-Narrows, 4,260 feet between towers. The 100 longest spans by type, to scale, and the longest in each state.';

export const metadata: Metadata = pageMeta({ title, description, url, picture: PIC.spans });

const KIND: Record<string, string> = {
  Suspension: 'Suspension',
  'Cable-Stayed': 'Cable-stayed',
  'Arch - Deck': 'Arch',
  'Arch - Thru': 'Arch',
  'Truss - Deck': 'Truss',
  'Truss - Thru': 'Truss',
  'Movable - Lift': 'Lift bridge',
  'Movable - Bascule': 'Drawbridge',
  'Movable - Swing': 'Swing bridge',
};
const kind = (d: string) => KIND[d] ?? 'Girder';
const ft = (n: number) => `${formatNumber(Math.round(n))} ft`;

interface Span {
  key: string;
  title: string;
  under: string;
  href: string;
  states: string[];
  span: number;
  kind: string;
  built: string;
  length: number | null;
  lat: number | null;
  lon: number | null;
  b?: Crossing;
  why?: string;
}

/** the page of a famous bridge the inventory does not hold */
const ownPage = (name: string) => {
  const f = allFamous().find((x) => x.name === name);
  return f ? famousPath(f) : null;
};

export default function LongestSpanBridgesPage() {
  const names = stateNameMap();
  const facts = spanFacts();
  const filed: Span[] = nationalSpans().map((b) => ({
    key: b.id,
    title: b.title,
    under: b.under,
    href: bridgePath(b.id),
    states: [...new Set(b.ids.map((i) => i.slice(0, 2)))],
    span: b.maxSpanFt ?? 0,
    kind: kind(b.design),
    built: b.built,
    length: b.lengthFt,
    lat: b.lat,
    lon: b.lon,
    b,
  }));
  const added: Span[] = facts.unfiled.map((u) => ({
    key: u.name,
    title: u.name,
    under: u.where,
    href: ownPage(u.name) ?? u.url,
    states: u.states,
    span: u.ft,
    kind: kind(u.design),
    built: String(u.year),
    length: null,
    lat: u.lat,
    lon: u.lon,
    why: u.why,
  }));
  const all = [...filed, ...added].sort((a, b) => b.span - a.span);
  const inState = (x: Span) => x.states.map((st) => names[st]).join('–');
  const [top, second, third] = all;
  const of = (k: string) => all.filter((x) => x.kind === k);
  const kinds: [string, string, number, string, string][] = [
    ['Suspension', 'Longest suspension bridges', 10, typeUrl('suspension'), `All ${typeData('suspension').m} suspension bridges, and how they work`],
    ['Cable-stayed', 'Longest cable-stayed bridges', 10, typeUrl('cable-stayed'), `All ${typeData('cable-stayed').m} cable-stayed bridges, and how they work`],
    ['Arch', 'Longest arch bridges', 8, typeUrl('arch'), 'How an arch bridge works'],
    ['Truss', 'Longest truss bridges', 8, typeUrl('truss'), 'Types of truss, and how they work'],
  ];
  const [stayed, stayedUs] = [of('Cable-stayed')[0], of('Cable-stayed').filter((x) => x.states[0] !== 'MI')[0]];
  const over1000 = all.filter((x) => x.span >= 1000).length;
  const last = filed.reduce((a, b) => (b.span < a.span ? b : a));
  const oldest = filed.reduce((a, b) => ((b.b?.year ?? 9999) < (a.b?.year ?? 9999) ? b : a));
  const designs = (getNational()?.designTypes ?? {}) as Record<string, number>;

  const rows: ScaleRow[] = all.slice(0, 10).map((x, i) => ({
    rank: i + 1,
    name: x.title,
    state: inState(x),
    miles: x.span / 5280,
    feet: x.span,
    href: x.href,
    note: x.kind.toLowerCase(),
  }));

  const usMap = getUsMap();
  const dots: MapDot[] = all
    .map((x, i) => ({ x, i }))
    .filter(({ x }) => x.lat != null && x.lon != null)
    .map(({ x, i }) => {
      const [px, py] = usMap.project(x.lon as number, x.lat as number);
      return { key: x.key, href: x.href, title: `${x.title}, ${inState(x)}: ${ft(x.span)} span`, x: px, y: py, r: 1.8 + Math.sqrt(x.span / 1000) * 3.2, highlight: i < 10, enter: ((all.length - i) / all.length) * 60 };
    })
    .reverse();
  const [lx, ly] = usMap.project(top.lon as number, top.lat as number);

  const perState = everyState(names).filter((x) => x.lists.spans[0]);
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Longest spans' }];
  const fixes = all.filter((x) => x.b?.spanSource);

  const faq: [string, string][] = [
    [
      'What is the longest suspension bridge in the United States?',
      `The Verrazzano-Narrows Bridge in New York City, with ${formatNumber(top.span)} feet between its towers. The Golden Gate Bridge is ${Math.round(top.span - second.span)} feet shorter at ${formatNumber(Math.round(second.span))} feet, and Michigan's Mackinac Bridge is third at ${formatNumber(Math.round(third.span))}.`,
    ],
    [
      'What is the longest cable-stayed bridge in the United States?',
      `The ${stayed.title} between Detroit and Windsor, Ontario, opened on July 27, 2026, with a main span of ${formatNumber(stayed.span)} feet. The longest entirely inside the country is the ${stayedUs.title} in Corpus Christi, Texas, at ${formatNumber(stayedUs.span)} feet, opened in June 2025.`,
    ],
    ['What is the longest arch bridge in the United States?', `The ${of('Arch')[0].title} in West Virginia: its steel arch spans ${formatNumber(of('Arch')[0].span)} feet. The ${of('Arch')[1].title} between New Jersey and Staten Island is next at ${formatNumber(of('Arch')[1].span)} feet.`],
    ['What is the longest truss bridge in the United States?', `The ${of('Truss')[0].title} over the Delaware River between New Jersey and Pennsylvania, a cantilever truss with a main span of ${formatNumber(Math.round(of('Truss')[0].span))} feet.`],
    ['How many suspension bridges are there in the United States?', `The 2025 National Bridge Inventory holds ${designs['Suspension'] ?? 96} suspension bridge records and ${designs['Cable-Stayed'] ?? 70} cable-stayed ones, out of ${formatNumber(getNational()?.total ?? 624193)}. Twin bridges and bridges between two states are filed more than once, and footbridges are not in it.`],
    ['Is the bridge with the longest span also the longest bridge?', "No. The longest bridge from end to end is Louisiana's Lake Pontchartrain Causeway, 24.1 miles on spans of 56 feet. A span is the distance between two supports; a suspension bridge reaches farthest because cables hold the deck from above."],
  ];

  return (
    <>
      <RankingJsonLd
        headline="Longest suspension bridges and longest bridge spans in the United States"
        description={description}
        canonicalUrl={url}
        picture={PIC.spans}
        csv="/data/longest-spans.csv"
        items={filed.map((x) => ({ id: x.key, title: x.title }))}
        listName="The 100 longest bridge spans in the United States"
        measured={['Main span length', 'Structure length', 'Year built', 'Design', 'Location']}
        listDescription="The 100 US highway bridges with the longest main spans in the 2025 National Bridge Inventory, each crossing once"
        itemListOrder="Descending"
        breadcrumbItems={crumbs}
        faq={faq}
      />

      <PageHead
        crumbs={crumbs}
        title={
          <>
            The longest suspension bridge in the United States is the {top.title}: {formatNumber(top.span)}&nbsp;feet between its towers.
          </>
        }
        lede={
          <p className="m-0">
            The {second.title} follows at {formatNumber(Math.round(second.span))} feet and the {third.title} at {formatNumber(Math.round(third.span))}. No other kind of bridge
            in the country reaches as far. Below are the 100 longest spans, suspension, cable-stayed, arch and truss, and the longest in every state.
          </p>
        }
      >
        <BridgeElevation lengthFt={top.length ?? 0} maxSpanFt={top.span} design="Suspension" feature={top.b?.over ?? ''} water name={top.title} measure="span" />
      </PageHead>

      <Band title="The ten longest spans, drawn to one scale" lede={<p className="m-0">Twin bridges, double decks and bridges filed by two states count once.</p>}>
        <ToScaleRows rows={rows} feetOnly />
      </Band>

      <Band title="The longest of each kind">
        <div className="grid grid-cols-1 gap-x-12 gap-y-9 md:grid-cols-2">
          {kinds.map(([k, h, n, page, more]) => (
            <div key={k} className="flex flex-col gap-2.5">
              <h3 className="m-0 font-cond text-[26px] font-bold">{h}</h3>
              <ol className="m-0 list-none border-t border-ink p-0">
                {of(k)
                  .slice(0, n)
                  .map((x, i) => (
                    <li key={x.key} className="flex items-baseline gap-3 border-b border-rule py-2 text-[17px]">
                      <span className="w-6 flex-none text-ink-3">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <a href={x.href} className="font-semibold underline decoration-1 underline-offset-2 hover:text-pencil">
                          {x.title}
                        </a>{' '}
                        <span className="text-ink-3">{inState(x)}</span>
                      </span>
                      <span className="flex-none tabular-nums">{ft(x.span)}</span>
                    </li>
                  ))}
              </ol>
              <TextLink href={page}>{more}</TextLink>
            </div>
          ))}
        </div>
      </Band>

      <section className="border-t-2 border-ink">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-1.5 px-6 pb-2 pt-10">
          <h2 className="m-0 font-cond text-[30px] font-bold md:text-[36px]">Where the long spans are</h2>
          <p className="m-0 max-w-[820px] text-lg leading-normal text-ink-2">Every dot is a bridge below, sized by its main span. Red dots are the ten longest.</p>
        </div>
        <figure className={`${s.map} mx-auto max-w-[1180px] px-6 pb-9 pt-2`}>
          <DotMap
            width={usMap.width}
            height={usMap.height}
            statesPath={usMap.statesPath}
            dots={dots}
            label={{ x: lx, y: ly, line1: 'Verrazzano-Narrows', line2: `${formatNumber(top.span)} ft span` }}
            ariaLabel={`Map of the contiguous United States with ${dots.length} long-span bridges as dots, most of them in New York Harbor, along the Ohio and Mississippi rivers and around San Francisco Bay`}
          />
        </figure>
      </section>

      <Band
        id="list"
        title="The 100 longest bridge spans in the US"
        lede={<p className="m-0">Main span is the longest distance between two supports. Figures are the 2025 National Bridge Inventory&apos;s unless a second figure shows what was filed. Three bridges the inventory does not hold are added from their sources.</p>}
      >
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule} ${hide(4, 5, 6, 7, 8)}`} style={{ minWidth: 860 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '4%' }}>No.</th>
                <th scope="col">Bridge</th>
                <th scope="col" className={s.r} style={{ width: '12%' }}>Main span</th>
                <th scope="col" style={{ width: '12%' }}>Kind</th>
                <th scope="col" style={{ width: '16%' }}>State</th>
                <th scope="col" className={s.r} style={{ width: '11%' }}>Total length</th>
                <th scope="col" className={s.r} style={{ width: '9%' }}>Built</th>
                <th scope="col" className={s.r} style={{ width: '8%' }}>Lowest rating</th>
              </tr>
            </thead>
            <tbody>
              {all.map((x, i) => (
                <tr key={x.key}>
                  <td>{i + 1}</td>
                  <th scope="row">
                    <a href={x.href}>{x.title}</a>
                    {x.under && <span className={s.under}>{x.under}</span>}
                    <span className={`${s.under} ${s.narrow}`}>
                      {x.kind}, {inState(x)}, {x.built}
                    </span>
                  </th>
                  <td className={s.r}>
                    {ft(x.span)}
                    {x.b?.spanSource?.filedFt && <span className={s.under}>filed {ft(x.b.spanSource.filedFt)}</span>}
                    {x.why && <span className={s.under}>not in inventory</span>}
                  </td>
                  <td>{x.kind}</td>
                  <td>{inState(x)}</td>
                  <td className={s.r}>{x.length ? ft(x.length) : '—'}</td>
                  <td className={s.r}>{x.built}</td>
                  <td className={x.b?.rating != null && x.b.rating <= 4 ? `${s.r} ${s.bad}` : s.r}>{x.b?.rating ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Band id="by-state" title="The longest bridge span in every state" lede={<p className="m-0">A bridge between two states appears in both.</p>}>
        <EveryState
          bridge="Longest span"
          value="Main span"
          extra="Kind"
          rows={perState.map((x) => {
            const own = x.lists.spans[0];
            const u = facts.unfiled.filter((v) => v.states.includes(x.st) && v.ft > (own.maxSpanFt ?? 0)).sort((a, b) => b.ft - a.ft)[0];
            return u
              ? { name: x.name, href: `/state/${x.st.toLowerCase()}`, id: ownPage(u.name) ?? u.url, title: u.name, under: u.where, value: ft(u.ft), extra: kind(u.design) }
              : { name: x.name, href: `/state/${x.st.toLowerCase()}`, id: own.id, title: own.title, value: ft(own.maxSpanFt ?? 0), extra: kind(own.design) };
          })}
        />
      </Band>

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              <Fig>{over1000}</Fig> bridges here have a main span of 1,000 feet or more. The shortest of the 100 filed spans is {ft(last.span)}.
            </>,
            <>
              The oldest is the <TextLink href={oldest.href}>{oldest.title}</TextLink>, built in <Fig>{oldest.b?.year}</Fig>.
            </>,
            <>
              Five filed spans are replaced by the owner&apos;s or engineers&apos; figure:{' '}
              {fixes.map((x, i) => (
                <span key={x.key}>
                  {i ? '; ' : ''}
                  {x.title}, <TextLink href={x.b!.spanSource!.url}>{x.b!.spanSource!.by.replace(/^the /, '')}</TextLink>
                </span>
              ))}
              .
            </>,
            <>
              Added from other sources:{' '}
              {facts.unfiled.map((u, i) => (
                <span key={u.name}>
                  {i ? '; ' : ''}
                  the {ownPage(u.name) ? <TextLink href={ownPage(u.name)!}>{u.name}</TextLink> : u.name}, {u.why} (<TextLink href={u.url}>source</TextLink>)
                </span>
              ))}
              .
            </>,
            <>
              Left out: spans a bridge&apos;s own design cannot reach, such as Washington&apos;s floating bridges, filed as one span from shore to shore, and Montana&apos;s Koocanusa Bridge, a truss filed with a
              2,382-foot span on a 2,437-foot deck.
            </>,
          ]}
        />
      </Band>

      <Band title="The ten longest spans, as a picture" lede={<p className="m-0">For a class, a report or another site.</p>}>
        <Diagrams items={[LIST_DIAGRAMS.spans]} page="/longest-span-bridges" />
      </Band>

      <Questions title="Questions about long-span bridges" faq={faq}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/longest-bridges">Longest bridges, end to end</TextLink>
          <TextLink href="/tallest-bridges">Tallest and highest bridges</TextLink>
          <TextLink href="/famous-bridges">Famous bridges</TextLink>
          <TextLink href="/compare-bridges">Compare two bridges</TextLink>
          <TextLink href="/most-trafficked-bridges">Busiest bridges</TextLink>
          <TextLink href="/oldest-bridges">Oldest bridges</TextLink>
          <TextLink href="/types-of-bridges">Types of bridges, drawn</TextLink>
          <TextLink href="/rankings">Bridges by state</TextLink>
        </p>
      </Questions>

      <TitleBlock drawing="Longest bridge spans in the U.S." sheet={all.length} />
      <DataSourceFooter />
    </>
  );
}
