import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { formatNumber, formatPct, getState, stateNameMap } from '@/lib/data';
import { pageMeta } from '@/lib/page-meta';
import { allFamous, byHeight, dateText, famous, famousPath, feet, longBoth, longText, NBI, type Famous, type Figure, type Source } from '@/lib/famous';
import { besideIt, crossing, famousDescription, famousHeadline, famousQuestions, famousTitle } from '@/lib/famous-text';
import { monthYear, STATUS } from '@/lib/bridge-text';
import { typePath } from '@/lib/bridge-types';
import { cityByFips, cityIndexed, cityPath } from '@/lib/cities';
import { labels } from '@/lib/labels';
import { getRecord, nearbyRecords, type BridgeRecord } from '@/lib/records';
import { riverOf, riverPath, type RiverCrossing } from '@/lib/rivers';
import { nationalLongest, nationalSpans, spanFacts } from '@/lib/state-lists';
import { SITE, bridgePath } from '@/lib/urls';
import { NearbyTable, StateSpot } from '@/components/BridgeParts';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import SingleBridgeMap from '@/components/SingleBridgeMap';
import BridgeElevation from '@/components/look/BridgeElevation';
import GreatBridge, { drawable, type Great } from '@/components/look/GreatBridge';
import Questions from '@/components/look/Questions';
import { RatingRows } from '@/components/look/Ratings';
import { Band, Fig, Notes, PageHead, TextLink, TitleBlock, hide, tableClass } from '@/components/look/Sheet';
import ToScaleRows from '@/components/look/ToScaleRows';

export const dynamicParams = false;
export const generateStaticParams = () => allFamous().map((f) => ({ slug: f.slug }));

const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const ORD = ['', 'longest', 'second longest', 'third longest', 'fourth longest', 'fifth longest', 'sixth longest', 'seventh longest', 'eighth longest', 'ninth longest', 'tenth longest'];
const kindWord = (f: Famous) => {
  const d = (f.design ?? '').toLowerCase();
  if (f.kind === 'suspension') return 'suspension bridge';
  if (f.kind === 'stayed') return 'cable-stayed bridge';
  if (f.kind === 'archDeck' || f.kind === 'archThru') return 'arch bridge';
  if (f.kind === 'trussDeck' || f.kind === 'trussThru') return 'truss bridge';
  return /floating|other/.test(d) && /float|hood canal/i.test(f.name) ? 'floating bridge' : 'bridge';
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const f = famous((await params).slug);
  const b = f && getRecord(f.main);
  if (!f || !b) return { title: 'Bridge not found' };
  return pageMeta({ title: famousTitle(f, b), description: famousDescription(f, b), url: SITE + famousPath(f) });
}

function From({ src }: { src: Source }) {
  return src.url.startsWith('/') ? <TextLink href={src.url}>{src.name}</TextLink> : (
    <a href={src.url} rel="noopener" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">{src.name}</a>
  );
}

export default async function FamousBridgePage({ params }: { params: Promise<{ slug: string }> }) {
  const f = famous((await params).slug);
  const b = f && getRecord(f.main);
  if (!f || !b) notFound();
  const names = stateNameMap();
  const st = f.states[0];
  const stateData = getState(st);
  const url = SITE + famousPath(f);
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Famous bridges', href: '/famous-bridges' }, { label: f.name }];
  const faq = famousQuestions(f, b);
  const seen = monthYear(b.inspect);
  const t = crossing(f);
  const town = b.city ? cityByFips(st, b.city) : null;

  // the drawing: towers or canyon to scale where the heights are known, else the deck to scale
  const great: Great = {
    name: f.name, stayed: f.kind === 'stayed', arch: f.kind === 'archDeck' || f.kind === 'archThru', span: f.span?.ft ?? 0,
    tower: f.tower?.ft ?? null, under: f.under?.ft ?? null, deck: f.deck?.ft ?? null, length: f.length.ft,
  };
  const how = drawable(great, !f.keep && (f.kind === 'suspension' || f.kind === 'stayed' || !!f.deck));

  const row = (label: string, value: React.ReactNode, src: Source): [string, React.ReactNode, Source] => [label, value, src];
  const fig = (x: Figure) => feet(x.ft);
  const rows: [string, React.ReactNode, Source][] = [
    row('Length', <>{longBoth(f.length)}{f.length.note ? `, ${f.length.note}` : ''}</>, f.length.src),
    ...(f.filedFt ? [row('Length as filed', feet(f.filedFt), NBI)] : []),
    ...(f.tower ? [row(f.kind === 'suspension' || f.kind === 'stayed' ? 'Towers above the water' : 'Height above the water', <>{fig(f.tower)}{f.tower.note ? `, ${f.tower.note}` : ''}</>, f.tower.src)] : []),
    ...(f.deck ? [row(`Road above ${f.deck.above}`, <>{f.deck.note ? `${f.deck.note} ` : ''}{fig(f.deck)}</>, f.deck.src)] : []),
    ...(f.span && f.span.ft >= 200 ? [row('Main span', fig(f.span), f.span.src)] : []),
    ...(f.under ? [row('Room for ships under it', fig(f.under), f.under.src)] : []),
    ...(f.opened ? [row('Opened', <>{dateText(f.opened.when)}{f.opened.note ? ` (${f.opened.note})` : ''}</>, f.opened.src)] : f.year ? [row('Built, as filed', f.years.join(' and '), NBI)] : []),
    ...(f.adt ? [row('Vehicles a day', <>{formatNumber(f.adt.n)}{f.adt.year ? ` (${f.adt.year})` : ''}</>, f.adt.src)] : []),
    row('Type', f.design && typePath(f.design) ? <TextLink href={typePath(f.design)!}>{cap(kindWord(f))}</TextLink> : cap(kindWord(f)), NBI),
    row('Toll', b.toll ? 'Yes, as filed' : 'No, as filed', NBI),
    ...(f.foot ? [row('On foot', f.foot.text, f.foot.src)] : []),
    row('Time to cross', `${cap(t.car)} by car at ${t.mph} mph${f.foot?.yes ? `, ${t.foot} on foot` : ''}`, { name: 'Our arithmetic', url: '/methodology' }),
  ];

  const main = ([['Deck', b.deckCondition], ['Superstructure', b.superstructureCondition], ['Substructure', b.substructureCondition]] as [string, string | null][])
    .filter(([, v]) => v != null && /^\d$/.test(v))
    .map(([label, v]) => ({ label, value: Number(v) }));
  const lowest = Math.min(...main.map((x) => x.value));

  const has = (ids: string[]) => ids.some((i) => f.ids.includes(i));
  const byLength = f.keep ? 0 : nationalLongest().findIndex((x) => has(x.ids)) + 1;
  const spans = [...nationalSpans().map((x) => ({ ft: x.maxSpanFt ?? 0, us: has(x.ids) })), ...spanFacts().unfiled.map((x) => ({ ft: x.ft, us: false }))].sort((x, y) => y.ft - x.ft);
  const bySpan = spans.findIndex((x) => x.us) + 1;
  const tall = byHeight('tall');
  const high = byHeight('high');
  const [atTall, atHigh] = [tall.findIndex((x) => x.slug === f.slug) + 1, high.findIndex((x) => x.slug === f.slug) + 1];
  const onRiver = riverOf(f.main);
  const step = (x: RiverCrossing | undefined, way: string) => (x ? <> {way}: {x.page ? <TextLink href={bridgePath(x.id)}>{x.call}</TextLink> : x.call}.</> : null);

  const ranks: React.ReactNode[] = [
    ...(f.facts.map((x) => <>{x.text} <span className="text-[15px]">(<From src={x.src} />)</span></>)),
    ...(atTall ? [<><Fig>No. {atTall}</Fig> among US bridges by the height of its towers. <TextLink href="/tallest-bridges">The tallest bridges, side by side</TextLink></>] : []),
    ...(atHigh ? [<><Fig>No. {atHigh}</Fig> among US bridges by the height of the road above the ground. <TextLink href="/tallest-bridges#highest">The highest bridges, side by side</TextLink></>] : []),
    ...(bySpan ? [<>Its main span is {bySpan <= 10 ? <>the <Fig>{ORD[bySpan]}</Fig></> : <><Fig>No. {bySpan}</Fig></>} in the country. <TextLink href="/longest-span-bridges">The longest spans</TextLink></>] : []),
    ...(byLength ? [<><Fig>No. {byLength}</Fig> in the country by the length of the whole structure. <TextLink href="/longest-bridges">The longest bridges</TextLink></>] : []),
    ...(b.rankLength && stateData ? [<>By length it is <Fig>No. {b.rankLength}</Fig> of the {formatNumber(stateData.total)} bridges in {names[st]}. <TextLink href={`/state/${st.toLowerCase()}`}>{names[st]} bridges</TextLink></>] : []),
    ...(b.rankAdt ? [<>By traffic it is <Fig>No. {b.rankAdt}</Fig> in {names[st]}, on the counts the state files. <TextLink href="/most-trafficked-bridges">The busiest bridges</TextLink></>] : []),
    ...(onRiver ? [<>It is <Fig>No. {onRiver.b.no}</Fig> of the {onRiver.river.rows.length} road bridges over the {onRiver.river.name}, counted from the source.{step(onRiver.river.rows[onRiver.b.no - 2], 'Next upstream')}{step(onRiver.river.rows[onRiver.b.no], 'Next downstream')} <TextLink href={riverPath(onRiver.river)}>All {onRiver.river.name} bridges</TextLink></>] : []),
    ...(b.conditionCategory && stateData && !f.keep ? [<><Fig>{formatPct(b.conditionCategory === 'good' ? stateData.goodPct : b.conditionCategory === 'poor' ? stateData.poorPct : stateData.fairPct)}</Fig> of {names[st]} bridges share its {b.conditionCategory} rating.</>] : []),
    ...(f.langs >= 5 ? [<>Wikipedia has an article on it in <Fig>{f.langs}</Fig> languages.</>] : []),
  ];

  const beside = besideIt(f);
  const near = nearbyRecords(b, 8);
  const kin = allFamous().filter((x) => x.slug !== f.slug && x.states.some((s) => f.states.includes(s)));
  const more = [...kin, ...allFamous().filter((x) => x.slug !== f.slug && !kin.includes(x))].slice(0, 24);
  const closed = f.records.every((x) => x.status === 'K');
  const parts = f.records.length > 1;

  return (
    <>
      <PageJsonLd
        headline={famousHeadline(f)}
        description={famousDescription(f, b)}
        url={url}
        crumbs={crumbs}
        faq={faq}
        extra={[
          {
            '@type': 'Bridge',
            '@id': `${url}#bridge`,
            name: f.name,
            ...(f.aka.length ? { alternateName: f.aka } : {}),
            url,
            description: famousDescription(f, b),
            identifier: f.ids.map((i) => ({ '@type': 'PropertyValue', propertyID: 'NBI structure number', value: `${i.slice(0, 2)} ${i.slice(3).trim()}` })),
            address: { '@type': 'PostalAddress', ...(town ? { addressLocality: town.name } : {}), addressRegion: st, addressCountry: 'US' },
            geo: { '@type': 'GeoCoordinates', latitude: f.lat, longitude: f.lon },
            ...(f.q ? { sameAs: [`https://www.wikidata.org/wiki/${f.q}`, ...(f.wiki ? [`https://en.wikipedia.org/wiki/${f.wiki}`] : [])] } : {}),
            additionalProperty: [
              { '@type': 'PropertyValue', name: 'Length', value: f.length.ft, unitCode: 'FOT' },
              ...(f.span ? [{ '@type': 'PropertyValue', name: 'Main span', value: f.span.ft, unitCode: 'FOT' }] : []),
              ...(f.tower ? [{ '@type': 'PropertyValue', name: 'Tower height above water', value: f.tower.ft, unitCode: 'FOT' }] : []),
              ...(f.deck ? [{ '@type': 'PropertyValue', name: `Height above ${f.deck.above}`, value: f.deck.ft, unitCode: 'FOT' }] : []),
              ...(f.under ? [{ '@type': 'PropertyValue', name: 'Clearance above water', value: f.under.ft, unitCode: 'FOT' }] : []),
              ...(f.year ? [{ '@type': 'PropertyValue', name: f.opened ? 'Opened' : 'Year built', value: f.opened?.when ?? String(f.year) }] : []),
              ...(f.adt ? [{ '@type': 'PropertyValue', name: 'Average daily traffic', value: f.adt.n, unitText: 'vehicles per day' }] : []),
              ...(b.lowestRating != null && !f.keep ? [{ '@type': 'PropertyValue', name: 'Lowest condition rating', value: b.lowestRating, minValue: 0, maxValue: 9 }] : []),
            ],
          },
        ]}
      />
      <PageHead
        crumbs={crumbs}
        title={famousHeadline(f)}
        lede={
          <p className="m-0">
            {f.aka.length ? `Also known as the ${f.aka.slice(0, 2).join(' or the ')}, it` : 'It'} is a {kindWord(f)} over {f.over}
            {f.year && (f.deck || f.tower) ? `, ${f.opened ? 'opened' : 'built'} in ${f.year}` : ''}
            {f.adt ? `, with about ${formatNumber(f.adt.n)} vehicles a day` : ''}.{' '}
            {!f.keep && b.lowestRating != null && (
              <>
                {seen ? `Inspected in ${seen}, it` : 'It'} is rated <strong className={b.conditionCategory === 'poor' ? 'text-pencil' : 'text-ink'}>{b.conditionCategory}</strong>: its lowest part scored {b.lowestRating} of 9.
              </>
            )}
          </p>
        }
      >
        {how ? <GreatBridge b={great} how={how} about={!!f.deck?.note} /> : <BridgeElevation lengthFt={f.length.ft} maxSpanFt={f.span && f.span.ft >= 200 ? f.span.ft : null} design={f.design} feature="river" name={f.name} water={!/swamp|basin/i.test(f.over)} />}
        {closed && <p className="m-0 border-l-4 border-pencil pl-3 text-lg font-semibold text-pencil">Filed in the 2025 inventory as closed to all traffic.</p>}
      </PageHead>

      <Band title={`${f.call} in numbers`} lede={<p className="m-0">The owner&apos;s own figures where it publishes them, the federal inventory for the rest.</p>}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${tableClass} ${hide(3)}`}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '26%' }}>Question</th>
                <th scope="col" style={{ width: '42%' }}>Answer</th>
                <th scope="col">Source</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([k, v, src]) => (
                <tr key={k}>
                  <th scope="row" style={{ fontWeight: 400, color: '#3b4652' }}>{k}</th>
                  <td style={{ fontWeight: 600 }}>{v}</td>
                  <td className="text-ink-2"><From src={src} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      {!f.keep && main.length > 0 && (
        <Band
          title="What the inspectors found"
          lede={<p className="m-0">Bridges on public roads are inspected at least every 24 months as a rule. Each main part gets a score from 0 (failed) to 9 (excellent), and the lowest one is the bridge&apos;s rating: 7 to 9 good, 5 or 6 fair, 4 or lower poor.{b.status && STATUS[b.status] ? ` The 2025 inventory files the bridge as ${STATUS[b.status]}.` : ''}</p>}
        >
          <RatingRows rows={main.map((x) => ({ ...x, lowest: x.value === lowest && main.length > 1 }))} />
        </Band>
      )}

      {parts && (
        <Band
          title={f.keep ? 'Its parts in the inventory' : 'Filed as more than one record'}
          lede={<p className="m-0">{f.keep ? 'The federal inventory has no record for the whole crossing, only for the structures in it.' : 'The states file twin spans, levels and each bank separately. Each is inspected on its own.'}</p>}
        >
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={`${tableClass} ${hide(3, 4)}`}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '40%' }}>Record</th>
                  <th scope="col" style={{ textAlign: 'right' }}>Length</th>
                  <th scope="col" style={{ textAlign: 'right' }}>Built</th>
                  <th scope="col" style={{ textAlign: 'right' }}>Vehicles a day</th>
                  <th scope="col" style={{ textAlign: 'right' }}>Rating</th>
                </tr>
              </thead>
              <tbody>
                {f.records.map((x) => {
                  const l = labels(x.id, x.road, x.cross);
                  const title = f.keep && x.name ? x.name.replace(`${f.name}, `, '') : l.road;
                  return (
                    <tr key={x.id}>
                      <th scope="row" style={{ fontWeight: 600 }}>
                        {f.keep && x.page ? <TextLink href={bridgePath(x.id)}>{cap(title)}</TextLink> : cap(title)}
                        <span className="block text-[14px] font-normal text-ink-3">{names[x.id.slice(0, 2)]} record {x.id.slice(3).trim().replace(/^0+(?=\d)/, '')}</span>
                      </th>
                      <td style={{ textAlign: 'right' }}>{x.ft ? `${formatNumber(x.ft)} ft` : '—'}</td>
                      <td style={{ textAlign: 'right' }}>{x.year ?? '—'}</td>
                      <td style={{ textAlign: 'right' }}>{x.adt ? formatNumber(x.adt) : '—'}</td>
                      <td style={{ textAlign: 'right', color: x.cond === 'poor' ? '#c62828' : undefined }}>{x.rating != null ? `${x.rating}, ${x.cond}` : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Band>
      )}

      <Band panel title="How it compares">
        <Notes items={ranks} />
      </Band>

      <Band title="Next to other famous bridges" lede={<p className="m-0">Total length, all to one scale. <TextLink href="/famous-bridges">All {allFamous().length} famous bridges</TextLink></p>}>
        <ToScaleRows
          mark={famousPath(f)}
          rows={beside.map((x) => ({ rank: 0, name: x.call, state: x.states.join('–'), miles: x.length.ft / 5280, feet: x.length.ft, href: famousPath(x), note: x.tower ? `${formatNumber(x.tower.ft)} ft tall` : x.deck ? `${formatNumber(x.deck.ft)} ft up` : undefined }))}
        />
      </Band>

      <Band title="Where it stands">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <SingleBridgeMap lat={f.lat} lon={f.lon} condition={f.keep ? null : b.conditionCategory} facilityCarried={f.name} featuresIntersected={cap(f.over)} height={340} />
            <p className="m-0 text-[15px] text-ink-2">{f.place} · {f.lat.toFixed(4)}, {f.lon.toFixed(4)}</p>
          </div>
          <StateSpot b={b as BridgeRecord} name={f.name} />
        </div>
      </Band>

      {near.length > 0 && (
        <Band title="Bridges nearby" lede={<p className="m-0">The closest ones with a record here, by straight-line distance. <TextLink href="/bridges-near-me">Find the ones closest to you</TextLink></p>}>
          <NearbyTable near={near.filter((x) => !f.ids.includes(x.bridge.id))} />
        </Band>
      )}

      <Questions title={`Questions about ${f.ref}`} faq={faq}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          {town && cityIndexed(town) && <TextLink href={cityPath(town)}>All bridges in {town.name}</TextLink>}
          <TextLink href={`/state/${st.toLowerCase()}`}>{names[st]} bridges</TextLink>
          <TextLink href="/methodology">How the ratings work</TextLink>
        </p>
      </Questions>

      <Band title="More famous bridges">
        <ul className="m-0 list-none gap-x-10 p-0 sm:columns-2 lg:columns-3">
          {more.map((x) => (
            <li key={x.slug} className="flex break-inside-avoid items-baseline justify-between gap-3 border-b border-rule py-1.5 text-[17px]">
              <TextLink href={famousPath(x)}>{x.call}</TextLink>
              <span className="flex-none tabular-nums text-ink-2">{longText(x.length)}</span>
            </li>
          ))}
        </ul>
      </Band>

      <TitleBlock drawing={f.name} source="Its owner and the 2025 National Bridge Inventory" scale={how ? 'To scale' : 'Length to scale'} sheet={f.records.length} />
      <DataSourceFooter />
    </>
  );
}
