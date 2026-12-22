import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { formatNumber, getNational, stateNameMap } from '@/lib/data';
import { allFamous, famousPath } from '@/lib/famous';
import { DIAGRAMS } from '@/lib/diagrams';
import { getInkMap } from '@/lib/inkmap';
import { pageMeta } from '@/lib/page-meta';
import { ROW_SLUGS, rowData, share, TYPE_SLUGS, typeData, typeUrl, type RowSlug, type TypeBridge, type TypeSlug } from '@/lib/type-data';
import { SITE } from '@/lib/urls';
import { getUsMap } from '@/lib/albers';
import { Movables, TYPES, type Facts } from '@/components/types/content';
import RowPage, { ROWS } from '@/components/types/RowPage';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import Diagrams from '@/components/look/Diagrams';
import DotMap, { type MapDot } from '@/components/look/DotMap';
import InkMap from '@/components/look/InkMap';
import Questions from '@/components/look/Questions';
import StateBars from '@/components/look/StateBars';
import ToScaleRows from '@/components/look/ToScaleRows';
import TypeParts from '@/components/look/TypeParts';
import { DecadeBars } from '@/components/look/TypeExtras';
import { Band, PageHead, TextLink, TitleBlock, hide, tableClass } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';
import { TYPE_PICTURE } from '@/lib/pictures';

export const dynamicParams = false;
export const generateStaticParams = () => [...TYPE_SLUGS, ...ROW_SLUGS].map((type) => ({ type }));

const isType = (t: string): t is TypeSlug => (TYPE_SLUGS as readonly string[]).includes(t);
const isRow = (t: string): t is RowSlug => (ROW_SLUGS as readonly string[]).includes(t);
const KIND: Record<string, string> = { 'Movable - Bascule': 'Bascule', 'Movable - Lift': 'Lift', 'Movable - Swing': 'Swing', 'Truss - Thru': 'Through', 'Truss - Deck': 'Deck', 'Arch - Deck': 'Deck arch', 'Arch - Thru': 'Through arch' };
const OFF = new Set(['AK', 'HI', 'PR', 'GU', 'VI']);

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }): Promise<Metadata> {
  const { type } = await params;
  if (isRow(type)) return pageMeta({ title: ROWS[type].title, description: ROWS[type].description(rowData(type)), url: SITE + typeUrl(type), picture: TYPE_PICTURE[type] });
  if (!isType(type)) return { title: 'Not found' };
  const d = typeData(type);
  return pageMeta({ title: TYPES[type].title(d), description: TYPES[type].description(d), url: SITE + typeUrl(type), picture: TYPE_PICTURE[type] });
}

function Name({ b }: { b: TypeBridge }) {
  return (
    <>
      {b.href ? <a href={b.href}>{b.title}</a> : b.title}
      {b.under && <span className={s.under}>{b.under}</span>}
    </>
  );
}

function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[18px] leading-normal">
      {items.map((x, i) => <li key={i} className="border-b border-rule pb-2.5">{x}</li>)}
    </ul>
  );
}

export default async function BridgeTypePage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  if (isRow(type)) return <RowPage slug={type} />;
  if (!isType(type)) notFound();
  const c = TYPES[type];
  const d = typeData(type);
  const names = stateNameMap();
  const every = d.all.length > 0;
  const movable = type === 'drawbridge' || type === 'swing';
  const lower = c.plural.toLowerCase();
  const one = `${/^[AEIOU]/.test(c.name) ? 'an' : 'a'} ${c.name.toLowerCase()}`;

  // bridges by state: whole bridges where every one is listed, records elsewhere
  const per = new Map<string, TypeBridge[]>();
  for (const b of d.all) for (const st of b.states) per.set(st, [...(per.get(st) ?? []), b]);
  const byState: [string, number][] = every ? [...per].map(([st, l]) => [st, l.length] as [string, number]).sort((a, b) => b[1] - a[1] || names[a[0]].localeCompare(names[b[0]])) : d.states.map(([st, n]) => [st, n]);
  const place = (b: TypeBridge) => b.where?.includes('Ontario') ? b.where : `${b.where && !b.where.includes(names[b.states[0]]) ? `${b.where}, ` : ''}${b.states.map((x) => names[x]).join('–')}`;
  const facts: Facts = {
    longest: d.longest[0], second: d.longest[1], oldest: d.oldest[0],
    topState: names[byState[0][0]], topCount: byState[0][1], nextState: names[byState[1][0]], nextCount: byState[1][1],
    national: getNational()?.poorPct ?? 0, place,
  };
  const faq = c.faq(d, facts);
  const extra = c.extra?.(d);
  const url = SITE + typeUrl(type);
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Types of bridges', href: '/types-of-bridges' }, { label: c.plural }];

  const us = getUsMap();
  const dots: MapDot[] = d.all
    .filter((b) => b.lat != null && b.lon != null && !OFF.has(b.states[0]))
    .map((b, i, l) => {
      const [x, y] = us.project(b.lon as number, b.lat as number);
      const big = i < 10 && !movable;
      return { key: b.id, href: b.href ?? (movable ? `#${b.states[0]}` : '#all'), title: `${b.title}, ${b.states.join('–')}${b.maxSpanFt ? `: ${formatNumber(Math.round(b.maxSpanFt))} ft` : ''}`, x, y, r: d.all.length > 200 ? 3 : 4.6, highlight: big, enter: ((l.length - i) / l.length) * 70 };
    })
    .reverse();
  const inkUs = getInkMap('US');
  const ink = every || type === 'beam' ? null : inkUs;
  const famous = allFamous().filter((f) => (type === 'suspension' ? f.kind === 'suspension' : type === 'cable-stayed' ? f.kind === 'stayed' : type === 'arch' ? /^arch/.test(f.kind) : type === 'truss' ? /^truss/.test(f.kind) : type === 'cantilever' ? d.all.some((b) => f.ids.includes(b.id)) : false)).slice(0, 18);
  const top = d.longest.filter((b) => b.maxSpanFt).slice(0, 10);
  const shown = every ? (movable ? [] : d.all) : d.longest.slice(0, 25);

  return (
    <>
      <PageJsonLd
        headline={c.title(d)}
        description={c.description(d)}
        url={url}
        picture={TYPE_PICTURE[type]}
        crumbs={crumbs}
        faq={faq}
        diagrams={DIAGRAMS[type]}
        extra={[{ '@type': 'ItemList', name: `The longest ${lower} in the United States by main span`, numberOfItems: top.length, itemListElement: top.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b.title, ...(b.href?.startsWith('/') ? { url: SITE + b.href } : {}) })) }]}
      />
      <PageHead crumbs={crumbs} title={c.headline(d)} lede={<p className="m-0">{c.lede}</p>}>
        {type === 'drawbridge' ? <Movables /> : <TypeParts slug={type} label={`${c.name} drawn with its parts numbered: ${c.parts.map(([x], i) => `${i + 1} ${x.toLowerCase()}`).join(', ')}`} caption={c.caption} />}
      </PageHead>

      <Band title={type === 'drawbridge' ? 'Three ways to open' : `Parts of ${one}`}>
        <ol className={`m-0 grid list-none grid-cols-1 gap-x-12 gap-y-5 p-0 md:grid-cols-2 ${c.parts.length % 3 === 0 ? 'lg:grid-cols-3' : ''}`}>
          {c.parts.map(([name, text], i) => (
            <li key={name} className="grid grid-cols-[38px_minmax(0,1fr)] gap-x-3">
              <span aria-hidden="true" className="flex h-[34px] w-[34px] items-center justify-center rounded-full border-2 border-ink font-cond text-[20px] font-bold">{i + 1}</span>
              <span className="text-[17px] leading-normal text-ink-2"><strong className="block font-cond text-[24px] leading-tight text-ink">{name}</strong>{text}</span>
            </li>
          ))}
        </ol>
      </Band>

      <Band panel title={movable ? `How ${one} opens` : `How ${one} works`}>
        <ol className="m-0 grid list-decimal grid-cols-1 gap-x-12 gap-y-3.5 pl-[24px] text-lg leading-normal marker:font-bold md:grid-cols-2">
          {c.works.map((x) => <li key={x} className="pl-1">{x}</li>)}
        </ol>
      </Band>

      {extra && <Band id="types" title={extra.title} lede={extra.lede}>{extra.body}</Band>}

      <Band
        id="states"
        title={every ? `${c.plural} in the US, by state` : `Where the ${formatNumber(d.n)} ${lower} stand`}
        lede={<p className="m-0">{every ? 'Every dot is one bridge and opens its record. A bridge between two states counts in both.' : 'Records in the 2025 inventory. Twin spans and both banks of a border river count separately.'}</p>}
      >
        <div className="grid grid-cols-1 items-start gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {ink ? (
            <InkMap map={{ key: `type-${type}`, w: ink.w, h: ink.h }} alt={`Map of the contiguous US with ${formatNumber(d.n)} ${lower} as dots, the ones rated poor in red`} />
          ) : type === 'beam' ? (
            inkUs && <InkMap map={inkUs} alt="Map of the contiguous US with every bridge as a dot, the ones rated poor in red" />
          ) : (
            <DotMap width={us.width} height={us.height} statesPath={us.statesPath} dots={dots} light={dots.length > 200} ariaLabel={`Map of the ${d.m} ${lower} in the contiguous United States`} />
          )}
          <StateBars bars={byState.slice(0, 10).map(([st, n], i) => ({ name: names[st], href: `/state/${st.toLowerCase()}`, count: n, highlight: i === 0 }))} />
        </div>
        {ink && <p className="m-0 text-[15px] text-ink-2">Red: rated poor.</p>}
        {type === 'beam' && <p className="m-0 text-[15px] text-ink-2">The map shows every bridge in the inventory; nearly three in four are beam or girder bridges.</p>}
        {!movable && (
          <details className="text-[17px]">
            <summary className="cursor-pointer font-semibold underline decoration-1 underline-offset-2 hover:text-pencil">Every state and territory that has one</summary>
            <ul className="m-0 mt-3 list-none gap-x-10 p-0 sm:columns-2 lg:columns-4">
              {byState.map(([st, n]) => (
                <li key={st} className="flex break-inside-avoid justify-between gap-3 border-b border-rule py-1"><TextLink href={`/state/${st.toLowerCase()}`}>{names[st]}</TextLink><span className="tabular-nums">{formatNumber(n)}</span></li>
              ))}
            </ul>
          </details>
        )}
      </Band>

      {movable && (
        <Band title={`All ${d.m} ${lower}, state by state`} lede={<p className="m-0">Open a state for its bridges, busiest first. The year is the one on file; {d.closed} records are filed as closed to traffic.</p>}>
          <div className="border-t-2 border-ink">
            {byState.map(([st, n]) => {
              const l = [...per.get(st)!].sort((a, b) => (b.adt ?? 0) - (a.adt ?? 0));
              const kinds = ['Movable - Bascule', 'Movable - Lift', 'Movable - Swing'].map((k) => [KIND[k].toLowerCase(), l.filter((b) => b.design === k).length] as const).filter(([, x]) => x > 0);
              return (
                <details key={st} id={st} className="group scroll-mt-20 border-b border-rule">
                  <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-4 py-3 text-[17px] hover:text-pencil">
                    <span className="font-cond text-[24px] font-bold underline decoration-1 underline-offset-2">{names[st]}</span>
                    <span className="font-cond text-[24px] font-bold tabular-nums text-pencil">{n}</span>
                    {type === 'drawbridge' && <span className="text-ink-2">{kinds.map(([k, x]) => `${x} ${k}`).join(', ')}</span>}
                  </summary>
                  <div className="overflow-x-auto pb-4">
                    <table className={`${tableClass} ${s.schedule} ${s.tail3} ${hide(4, 5)}`}>
                      <thead>
                        <tr>
                          <th scope="col">{c.name}</th>
                          <th scope="col">{type === 'drawbridge' ? 'Kind' : 'Where'}</th>
                          <th scope="col">Built</th>
                          <th scope="col">Vehicles a day</th>
                          <th scope="col">Rating</th>
                        </tr>
                      </thead>
                      <tbody>
                        {l.map((b) => (
                          <tr key={b.id}>
                            <th scope="row"><Name b={b} />{(b.closed || b.pending) && <span className={`${s.under} text-pencil`}>{b.closed ? 'closed' : 'not yet open when filed'}</span>}</th>
                            <td>{type === 'drawbridge' ? KIND[b.design] : b.where ?? b.county}</td>
                            <td>{b.year ?? '—'}</td>
                            <td>{b.adt ? formatNumber(b.adt) : '—'}</td>
                            <td className={b.rating != null && b.rating <= 4 ? s.bad : undefined}>{b.rating != null ? `${b.rating}, ${b.rating >= 7 ? 'good' : b.rating >= 5 ? 'fair' : 'poor'}` : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              );
            })}
          </div>
        </Band>
      )}

      <Band title={`The longest ${lower}`} lede={<p className="m-0">By main span, drawn to one scale. {type === 'cantilever' ? 'For a cantilever that is the distance between the two main piers.' : movable ? 'The filed span is the longest of the bridge, not always the one that moves.' : <>For the length of whole bridges see <TextLink href="/longest-bridges">the longest bridges in the US</TextLink>.</>}</p>}>
        <ToScaleRows rows={top.map((b, i) => ({ rank: i + 1, name: b.title, state: b.states.join('–'), miles: (b.maxSpanFt ?? 0) / 5280, feet: b.maxSpanFt ?? 0, href: b.href ?? '#states', note: b.built }))} feetOnly />
      </Band>

      {shown.length > 0 && (
        <Band id="all" title={every ? `All ${d.m} ${lower}` : `The 25 longest ${lower}`}>
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={`${tableClass} ${s.schedule} ${s.tail3} ${hide(4, 5, 6)}`}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: 48 }}>No.</th>
                  <th scope="col">Bridge</th>
                  <th scope="col">Main span</th>
                  <th scope="col">Built</th>
                  <th scope="col">Vehicles a day</th>
                  <th scope="col">Rating</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((b, i) => (
                  <tr key={b.id}>
                    <td>{i + 1}</td>
                    <th scope="row"><Name b={b} /><span className={s.under}>{place(b)}{b.closed ? '; closed' : b.pending ? '; not yet open when the inventory was filed' : ''}{b.why ? `; ${b.why}` : ''}</span></th>
                    <td>{b.maxSpanFt ? `${formatNumber(Math.round(b.maxSpanFt))} ft` : '—'}</td>
                    <td>{b.built || '—'}</td>
                    <td>{b.adt ? formatNumber(b.adt) : '—'}</td>
                    <td className={b.rating != null && b.rating <= 4 ? s.bad : undefined}>{b.rating != null ? `${b.rating}, ${b.rating >= 7 ? 'good' : b.rating >= 5 ? 'fair' : 'poor'}` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Band>
      )}

      <Band title="When they were built" lede={<p className="m-0">Decade of construction of those still in the inventory. Half were built before {d.year}; {share(d.poor, d.n)} are rated poor, against {facts.national.toFixed(1)}% of all US bridges.</p>}>
        <DecadeBars decades={d.decades} label={`${c.plural} still standing, by decade built`} />
        {type !== 'beam' && (
          <p className="m-0 text-[17px] leading-normal text-ink-2">
            The oldest on file: {d.oldest.slice(0, 5).map((b, i) => (
              <span key={b.id}>{i ? '; ' : ''}{b.href ? <TextLink href={b.href}>{b.title}</TextLink> : b.title}, {place(b)}, {b.year}</span>
            ))}. <TextLink href="/oldest-bridges">The oldest bridges of all types</TextLink>
          </p>
        )}
      </Band>

      <Band panel title={`${c.name}: advantages and disadvantages`}>
        <div className="grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
          <div><h3 className="m-0 mb-3 font-cond text-[24px] font-bold">Advantages</h3><List items={c.good} /></div>
          <div><h3 className="m-0 mb-3 font-cond text-[24px] font-bold text-pencil">Disadvantages</h3><List items={c.bad} /></div>
        </div>
      </Band>

      <Band title={`${c.name} diagram${DIAGRAMS[type].length > 1 ? 's' : ''} to print`}>
        <Diagrams items={DIAGRAMS[type]} page={`/types-of-bridges/${type}`} />
      </Band>

      {famous.length > 0 && (
        <Band title={`Famous ${lower}`} lede={<p className="m-0">Each with its length, height, age and last inspection.</p>}>
          <ul className="m-0 list-none gap-x-10 p-0 text-[17px] sm:columns-2 lg:columns-3">
            {famous.map((f) => <li key={f.slug} className="break-inside-avoid border-b border-rule py-1.5"><TextLink href={famousPath(f)}>{f.call}</TextLink></li>)}
          </ul>
        </Band>
      )}

      <Questions title={`Questions about ${lower}`} faq={faq}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/types-of-bridges">All types of bridges</TextLink>
          <TextLink href="/compare-bridges">Compare two bridges</TextLink>
          {TYPE_SLUGS.filter((x) => x !== type).map((x) => <TextLink key={x} href={typeUrl(x)}>{TYPES[x].plural}</TextLink>)}
          {ROW_SLUGS.map((x) => <TextLink key={x} href={typeUrl(x)}>{ROWS[x].plural}</TextLink>)}
          <TextLink href="/covered-bridges">Covered bridges</TextLink>
        </p>
      </Questions>
      <TitleBlock drawing={c.plural} source={type === 'cantilever' ? 'FHWA National Bridge Inventory 2025; Wikidata for the type' : undefined} scale="Spans to scale" sheet={formatNumber(d.n)} />
      <DataSourceFooter />
    </>
  );
}
