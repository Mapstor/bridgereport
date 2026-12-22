import type { ReactNode } from 'react';
import { readFileSync } from 'fs';
import { join } from 'path';
import { formatNumber, getNational, stateNameMap } from '@/lib/data';
import { getUsMap } from '@/lib/albers';
import { DIAGRAMS } from '@/lib/diagrams';
import { TYPE_PICTURE } from '@/lib/pictures';
import { rowData, share, TYPE_SLUGS, typeUrl, type RowData, type RowSlug, type TypeBridge } from '@/lib/type-data';
import { SITE, bridgePath } from '@/lib/urls';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import Diagrams from '@/components/look/Diagrams';
import DotMap, { type MapDot } from '@/components/look/DotMap';
import Questions from '@/components/look/Questions';
import StateBars from '@/components/look/StateBars';
import ToScaleRows from '@/components/look/ToScaleRows';
import TypeParts from '@/components/look/TypeParts';
import { DecadeBars } from '@/components/look/TypeExtras';
import { Band, PageHead, TextLink, TitleBlock, hide, tableClass } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';
import { TYPES } from './content';

// Trestles and viaducts: bridges known by their row of short spans, whatever they are made of. The
// inventory has no code for either, so their pages count what it does hold (scripts/build_trestles.py).

interface Known { name: string; where: string; year: number; ft?: number; high?: number; longText?: string; highText?: string; about?: boolean; note: string; src: { name: string; url: string } }
const known = (slug: RowSlug): Known[] => (JSON.parse(readFileSync(join(process.cwd(), 'data', 'curated', 'trestles.json'), 'utf-8')) as Record<RowSlug, Known[]>)[slug];
const GLOSSARY = 'https://wsdot.wa.gov/TNBhistory/glossary.htm';
const n = formatNumber;
const out = (href: string, text: string) => <a href={href} rel="noopener" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">{text}</a>;
const OFF = new Set(['AK', 'HI', 'PR', 'GU', 'VI']);
const miles = (ft: number) => (ft >= 5280 ? `${(ft / 5280).toFixed(1)} miles` : `${n(Math.round(ft))} feet`);

interface Content {
  name: string;
  plural: string;
  title: string;
  description: (d: RowData) => string;
  headline: (d: RowData) => ReactNode;
  lede: (d: RowData) => ReactNode;
  caption: string;
  parts: [string, string][];
  works: string[];
  knownTitle: string;
  mapTitle: (d: RowData) => string;
  mapNote: string;
  longTitle: string;
  longNote: ReactNode;
  built: (d: RowData) => ReactNode;
  faq: (d: RowData) => [string, string][];
}

const DIFF: [string, string, string, string][] = [
  ['Trestle', 'Many frames (bents) of posts with crossed braces', 'Short, often under 30 feet', 'Open. You see the frames.'],
  ['Viaduct', 'Many piers of stone, concrete or steel', 'Short to medium, all much alike', 'A row of arches or girders on piers'],
  ['Other bridges', 'Few supports, as far apart as the type allows', 'One or a few long ones', 'The main span stands out'],
];

export const ROWS: Record<RowSlug, Content> = {
  trestle: {
    name: 'Trestle',
    plural: 'Trestles',
    title: 'Trestle Bridges: What a Trestle Is, How It Works, With Drawings',
    description: (d) => `What a trestle bridge is, its parts drawn, how it differs from a viaduct, the best-known railroad trestles, and the ${n(d.n)} timber ones on US roads.`,
    headline: (d) => <>A trestle is a bridge on a row of braced frames, set close together. {n(d.n)} timber ones still carry US roads.</>,
    lede: (d) => (
      <>
        <strong className="text-ink">Each frame is called a bent: posts under a cap, held stiff by crossed braces.</strong> Short beams run from one bent to the next. Railroads crossed valleys and wetlands this way, first in timber, later in steel. The timber trestles left on public roads are old and worn: {share(d.poor, d.n)} are rated poor.
      </>
    ),
    caption: 'Left, a trestle from the side; right, one of its frames from the front. The red dashes run the way the load does, down the posts into the ground.',
    parts: [
      ['Bent', 'One frame of posts, cap and braces. A trestle is a row of them. Where the posts are driven into the ground it is a pile bent.'],
      ['Cap', 'The beam across the top of the posts. It gathers the load and shares it between them.'],
      ['Post', 'Carries the weight straight down. The outer posts lean outward, so that the frame stands firm against wind and swaying trains.'],
      ['Sway brace', 'A diagonal across the frame. It keeps the posts from folding sideways.'],
      ['Stringer', 'A beam from bent to bent under the deck. In timber it reaches 15 to 30 feet.'],
      ['Deck', 'Planks for a road; ties and rails for a railroad.'],
    ],
    works: [
      'A train or a car presses on the deck, and the deck on the stringers.',
      'Each stringer only has to reach the next bent, so short, ordinary timber is enough.',
      'The cap spreads the load over the posts, and the posts take it down to the sill or into the ground.',
      'The braces carry no weight. They hold the frame square when wind or a braking train pushes it.',
    ],
    knownTitle: 'Well-known railroad trestles',
    mapTitle: (d) => `Where the ${n(d.n)} timber trestles on US roads stand`,
    mapNote: 'Timber beam and slab bridges in the 2025 inventory that are at least five times as long as their longest span. Railroad trestles are not in it.',
    longTitle: 'The longest timber trestles on US roads',
    longNote: 'From end to end, as filed in the 2025 inventory. Two of them are ferry docks: cars wait on the trestle for the boat.',
    built: (d) => <>Decade of construction of the timber trestles still on public roads. {n(d.closed)} of them are closed and {n(d.closedPosted! - d.closed)} more carry a weight limit or stand on temporary supports.</>,
    faq: (d) => [
      ['What is a trestle?', 'A bridge made of short spans that rest on a row of braced frames, called bents. The word also names a single frame of that kind, as under a trestle table.'],
      ['What is the difference between a trestle and a bridge?', 'A trestle is one kind of bridge. What sets it apart is its supports: many light frames close together, where other bridges stand on a few heavy piers far apart.'],
      ['What is the difference between a trestle and a viaduct?', 'A trestle stands on open frames, a viaduct on piers. Both are rows of short spans, and the names get mixed: the Tulip Trestle in Indiana is also called the Greene County Viaduct.'],
      ['What is a railroad trestle?', 'A trestle that carries tracks. Timber let railroads cross a valley or a swamp quickly and cheaply; many trestles were later replaced by steel ones or buried under an embankment.'],
      ['What are the parts of a trestle?', 'Bents made of posts, a cap and sway braces; stringers from bent to bent; and the deck with its planks, or ties and rails.'],
      ['How many trestles are there in the US?', `On public roads ${n(d.n)} timber ones, counting beam and slab bridges at least five times as long as their longest span in the 2025 National Bridge Inventory. It also lists ${n(d.wood! - d.n)} other timber bridges, most of them with one to four spans. Nobody publishes a count of the railroad ones.`],
      ['Are trestles safe?', `Those in use are inspected like any other bridge. The timber trestles on roads are in worse shape than most: ${share(d.poor, d.n)} are rated poor, against ${getNational()!.poorPct.toFixed(1)}% of all US bridges, and those that cannot carry legal loads are posted or closed.`],
      ['Can you walk on a railroad trestle?', 'Only where it has been turned into a trail, like the High Trestle Trail Bridge in Iowa or the Kinzua Sky Walk in Pennsylvania. Any other railroad trestle is private property, and trains need it.'],
    ],
  },
  viaduct: {
    name: 'Viaduct',
    plural: 'Viaducts',
    title: 'What Is a Viaduct? How It Differs From a Bridge, With Drawings',
    description: (d) => `A viaduct is a bridge of many short spans over a valley or a city. Its parts drawn, viaduct or trestle, six historic ones, and the longest on US roads: ${miles(d.longest[0].lengthFt)}.`,
    headline: (d) => <>A viaduct is a long bridge of many short spans, over a valley or a city. The longest on US roads runs {miles(d.longest[0].lengthFt)}.</>,
    lede: (d) => (
      <>
        <strong className="text-ink">Engineers call a row of spans on piers at short intervals a viaduct</strong> ({out(GLOSSARY, 'Washington State DOT')}). Water need not be involved: most cross land, railroad yards or city streets. {n(d.n)} bridges on US roads go by the name, from stone arches of the 1850s to elevated freeways.
      </>
    ),
    caption: 'A stone railroad viaduct. The red dashes run the way the load does: along the arches and down the piers. Neighboring arches lean on each other, so each pier is only pressed down.',
    parts: [
      ['Pier', 'Carries the ends of two spans. The piers grow with the depth of the valley; the spans stay the same.'],
      ['Arch or girder', 'One span. Old viaducts use stone arches, later ones concrete arches, and today’s mostly concrete or steel girders.'],
      ['Deck', 'The road or the track, nearly level from one side of the valley to the other.'],
      ['Abutment', 'Holds the end of the last span and the ground behind it.'],
    ],
    works: [
      'The load on one span goes to the two piers beside it.',
      'In a row of arches every arch pushes sideways, and its neighbor pushes back. The pier between them only has to carry weight.',
      'All spans are alike, so the same forms or the same girders are used again and again.',
      'The road or track stays level where the ground does not, which matters most to trains.',
    ],
    knownTitle: 'Six historic railroad viaducts',
    mapTitle: (d) => `Where the ${n(d.n)} viaducts on US roads stand`,
    mapNote: 'Records of the 2025 inventory that go by the name of viaduct. Many more elevated roads are built the same way without the word. Railroad viaducts are not in it.',
    longTitle: 'The longest viaducts on US roads',
    longNote: <>Bridges called a viaduct, by the length of the whole structure. For all others see <TextLink href="/longest-bridges">the longest bridges in the US</TextLink>.</>,
    built: (d) => <>Half were built before {d.year}. {share(d.poor, d.n)} are rated poor.</>,
    faq: (d) => [
      ['What is a viaduct?', 'A bridge made of a row of spans on piers set close together, carrying a road or a railroad over a valley, a city or low ground.'],
      ['What is the difference between a viaduct and a bridge?', 'Every viaduct is a bridge. The word is used for a long one with many similar spans, usually over land. A bridge over a river tends to have one or a few longer spans where the ships pass.'],
      ['What is the difference between a viaduct and an aqueduct?', 'What it carries. A viaduct carries a road or a railroad, an aqueduct carries water. Both can stand on the same kind of arches.'],
      ['What is the difference between a viaduct and a trestle?', 'A viaduct stands on piers, a trestle on open braced frames called bents. The names overlap: the Moodna Viaduct in New York is a steel trestle.'],
      ['What is the longest viaduct in the United States?', `Among road bridges that go by the name, the ${d.longest[0].title} near New Orleans, ${miles(d.longest[0].lengthFt)}, then the ${d.longest[1].title} in Los Angeles, ${miles(d.longest[1].lengthFt)}. The Lake Pontchartrain Causeway is built much the same way and is 24 miles long, but nobody calls it a viaduct.`],
      ['What is the oldest viaduct in the United States?', 'The Carrollton Viaduct in Baltimore, finished in 1829, was the first stone railroad viaduct in the country.'],
      ['Why are viaducts built?', 'To keep a road or track level across low or built-up ground. An embankment would cost less but cuts a valley or a neighborhood in two.'],
    ],
  },
};

const place = (b: TypeBridge, names: Record<string, string>) => [b.where, b.states.map((x) => names[x]).join('–')].filter(Boolean).join(', ');

export default function RowPage({ slug }: { slug: RowSlug }) {
  const c = ROWS[slug];
  const d = rowData(slug);
  const names = stateNameMap();
  const url = SITE + typeUrl(slug);
  const lower = c.plural.toLowerCase();
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Types of bridges', href: '/types-of-bridges' }, { label: c.plural }];
  const faq = c.faq(d);
  const list = d.longest.filter((b) => !/suicide/i.test(b.title)).slice(0, 20);
  const us = getUsMap();
  const top = new Set(list.slice(0, 10).map((b) => b.id));
  const dots: MapDot[] = d.dots
    .filter(([, , id]) => !OFF.has(id.slice(0, 2)))
    .map(([lat, lon, id], i, l) => {
      const [x, y] = us.project(lon, lat);
      const st = id.slice(0, 2);
      return { key: `${id}-${i}`, href: id.length > 2 ? bridgePath(id) : `/state/${st.toLowerCase()}`, title: id.length > 2 ? names[st] : `${names[st]}: no page of its own`, x, y, r: l.length > 400 ? 2.6 : 4, highlight: top.has(id), enter: (i / l.length) * 70 };
    })
    .sort((a, b) => Number(a.highlight) - Number(b.highlight));

  return (
    <>
      <PageJsonLd
        headline={c.title}
        description={c.description(d)}
        url={url}
        picture={TYPE_PICTURE[slug]}
        crumbs={crumbs}
        faq={faq}
        diagrams={DIAGRAMS[slug]}
        extra={[{ '@type': 'ItemList', name: `${c.longTitle}, by length`, numberOfItems: list.length, itemListElement: list.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b.title, ...(b.href ? { url: SITE + b.href } : {}) })) }]}
      />
      <PageHead crumbs={crumbs} title={c.headline(d)} lede={<p className="m-0">{c.lede(d)}</p>}>
        <TypeParts slug={slug} label={`${c.name} drawn with its parts numbered: ${c.parts.map(([x], i) => `${i + 1} ${x.toLowerCase()}`).join(', ')}`} caption={c.caption} />
      </PageHead>

      <Band title={`Parts of a ${c.name.toLowerCase()}`}>
        <ol className={`m-0 grid list-none grid-cols-1 gap-x-12 gap-y-5 p-0 md:grid-cols-2 ${c.parts.length % 3 === 0 ? 'lg:grid-cols-3' : ''}`}>
          {c.parts.map(([name, text], i) => (
            <li key={name} className="grid grid-cols-[38px_minmax(0,1fr)] gap-x-3">
              <span aria-hidden="true" className="flex h-[34px] w-[34px] items-center justify-center rounded-full border-2 border-ink font-cond text-[20px] font-bold">{i + 1}</span>
              <span className="text-[17px] leading-normal text-ink-2"><strong className="block font-cond text-[24px] leading-tight text-ink">{name}</strong>{text}</span>
            </li>
          ))}
        </ol>
      </Band>

      <Band panel title={`How a ${c.name.toLowerCase()} works`}>
        <ol className="m-0 grid list-decimal grid-cols-1 gap-x-12 gap-y-3.5 pl-[24px] text-lg leading-normal marker:font-bold md:grid-cols-2">
          {c.works.map((x) => <li key={x} className="pl-1">{x}</li>)}
        </ol>
      </Band>

      <Band title="Trestle, viaduct or bridge?" lede={<p className="m-0">Trestles and viaducts are both bridges. The names say how one is held up, not what it is made of or what crosses it.</p>}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${tableClass} ${hide(4)}`}>
            <thead><tr><th scope="col">Name</th><th scope="col">Stands on</th><th scope="col">Spans</th><th scope="col">Looks like</th></tr></thead>
            <tbody>
              {DIFF.map(([a, b, x, y]) => <tr key={a}><th scope="row" style={{ fontWeight: 700 }}>{a}</th><td>{b}</td><td>{x}</td><td>{y}</td></tr>)}
            </tbody>
          </table>
        </div>
      </Band>

      <Band title={c.knownTitle}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${tableClass} ${s.tail3} ${hide(5)}`}>
            <thead><tr><th scope="col">{c.name}</th><th scope="col">Built</th><th scope="col">Length</th><th scope="col">Height</th><th scope="col" style={{ textAlign: 'left', paddingLeft: 24 }}>Source</th></tr></thead>
            <tbody>
              {known(slug).map((k) => (
                <tr key={k.name}>
                  <th scope="row" style={{ fontWeight: 600 }}>{k.name}<span className={s.under}>{k.where}. {k.note}</span></th>
                  <td style={{ textAlign: 'left' }}>{k.year}</td>
                  <td className={k.longText ? '' : 'whitespace-nowrap'}>{k.longText ?? (k.ft ? `${k.about ? 'about ' : ''}${n(k.ft)} ft` : '—')}</td>
                  <td className={k.highText ? '' : 'whitespace-nowrap'}>{k.highText ?? `${k.high} ft`}</td>
                  <td style={{ textAlign: 'left', paddingLeft: 24 }}>{out(k.src.url, k.src.name)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Band id="states" title={c.mapTitle(d)} lede={<p className="m-0">{c.mapNote}</p>}>
        <div className="grid grid-cols-1 items-start gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <DotMap width={us.width} height={us.height} statesPath={us.statesPath} dots={dots} light={dots.length > 400} ariaLabel={`Map of the ${dots.length} ${lower} in the contiguous United States`} />
          <StateBars bars={d.states.slice(0, 10).map(([st, x], i) => ({ name: names[st], href: `/state/${st.toLowerCase()}`, count: x, highlight: i === 0 }))} />
        </div>
      </Band>

      <Band title={c.longTitle} lede={<p className="m-0">{c.longNote}</p>}>
        <ToScaleRows rows={list.slice(0, 8).map((b, i) => ({ rank: i + 1, name: b.title, state: b.states.join('–'), miles: b.lengthFt / 5280, feet: b.lengthFt, href: b.href ?? '#states', note: b.built }))} feetOnly={slug === 'trestle'} />
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${tableClass} ${s.schedule} ${s.tail3} ${hide(4, 5, 6)}`}>
            <thead>
              <tr>
                <th scope="col" style={{ width: 48 }}>No.</th>
                <th scope="col">{c.name}</th>
                <th scope="col">Length</th>
                <th scope="col">Built</th>
                <th scope="col">Vehicles a day</th>
                <th scope="col">Rating</th>
              </tr>
            </thead>
            <tbody>
              {list.map((b, i) => (
                <tr key={b.id}>
                  <td>{i + 1}</td>
                  <th scope="row">{b.href ? <a href={b.href}>{b.title}</a> : b.title}<span className={s.under}>{place(b, names)}{b.closed ? '; closed' : ''}</span></th>
                  <td>{n(Math.round(b.lengthFt))} ft</td>
                  <td>{b.built || '—'}</td>
                  <td>{b.adt ? n(b.adt) : '—'}</td>
                  <td className={b.rating != null && b.rating <= 4 ? s.bad : undefined}>{b.rating != null ? `${b.rating}, ${b.rating >= 7 ? 'good' : b.rating >= 5 ? 'fair' : 'poor'}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Band title="When they were built" lede={<p className="m-0">{c.built(d)}</p>}>
        <DecadeBars decades={d.decades} label={`${c.plural} on US roads, by decade built`} />
      </Band>

      <Band title={`${c.name} diagram to print`}>
        <Diagrams items={DIAGRAMS[slug]} page={typeUrl(slug)} />
      </Band>

      <Questions title={`Questions about ${lower}`} faq={faq}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/types-of-bridges">All types of bridges</TextLink>
          <TextLink href={typeUrl(slug === 'trestle' ? 'viaduct' : 'trestle')}>{slug === 'trestle' ? 'Viaducts' : 'Trestles'}</TextLink>
          {TYPE_SLUGS.map((x) => <TextLink key={x} href={typeUrl(x)}>{TYPES[x].plural}</TextLink>)}
          <TextLink href="/covered-bridges">Covered bridges</TextLink>
        </p>
      </Questions>
      <TitleBlock drawing={c.plural} source="FHWA National Bridge Inventory 2025; the pages linked in the table" scale="Lengths to scale" sheet={n(d.n)} />
      <DataSourceFooter />
    </>
  );
}
