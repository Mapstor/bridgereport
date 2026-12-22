import { notFound, permanentRedirect } from 'next/navigation';
import Link from '@/components/Link';
import { getBridgeRedirect, getState, formatNumber, formatPct } from '@/lib/data';
import { getRecord, nearbyRecords, type BridgeRecord } from '@/lib/records';
import { nameInfo, sameName, commonName } from '@/lib/names';
import { label, labels, underName } from '@/lib/labels';
import { bridgeText, bridgeQuestions, describe, monthYear, cityPath, STATUS, RATING_MEANS, type BridgeText } from '@/lib/bridge-text';
import { SITE, bridgePath } from '@/lib/urls';
import { typePath } from '@/lib/bridge-types';
import { coveredIn, coveredPage, coveredRecord } from '@/lib/covered';
import { riverOf, riverPath, type RiverCrossing } from '@/lib/rivers';
import { getInkMap } from '@/lib/inkmap';
import DataSourceFooter from '@/components/DataSourceFooter';
import SingleBridgeMap from '@/components/SingleBridgeMap';
import BridgeElevation from '@/components/look/BridgeElevation';
import InkMap from '@/components/look/InkMap';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass, type Crumb, hide } from '@/components/look/Sheet';
import { RatingRows } from '@/components/look/Ratings';
import type { Metadata } from 'next';

// 73,675 pages: rendered on request, not at build
export const dynamic = 'force-dynamic';

const decode = (id: string) => {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
};

/** the full id a URL asks for, whatever form it was linked in */
function askedId(state: string, id: string): string {
  const raw = decode(id);
  // old links carried the state's FIPS number: /bridge/39/OH-1537229
  const ST = /^\d\d$/.test(state) && /^[A-Za-z]{2}-/.test(raw) ? raw.slice(0, 2).toUpperCase() : state.toUpperCase();
  return raw.toUpperCase().startsWith(`${ST}-`) ? `${ST}-${raw.slice(3)}` : `${ST}-${raw}`;
}

export async function generateMetadata({ params }: { params: Promise<{ state: string; id: string }> }): Promise<Metadata> {
  const { state, id } = await params;
  const b = getRecord(askedId(state, id));
  if (!b) return { title: 'Bridge not found' };
  const t = bridgeText(b);
  // no images here: opengraph-image.tsx in this folder draws the share card
  return {
    title: { absolute: t.metaTitle },
    description: t.metaDescription,
    alternates: { canonical: SITE + bridgePath(b.id) },
    openGraph: { title: t.metaTitle, description: t.metaDescription, type: 'article', url: SITE + bridgePath(b.id) },
    twitter: { card: 'summary_large_image', title: t.metaTitle, description: t.metaDescription },
  };
}

function JsonLd({ b, t, crumbs, faq }: { b: BridgeRecord; t: BridgeText; crumbs: Crumb[]; faq: [string, string][] }) {
  const url = SITE + bridgePath(b.id);
  const info = nameInfo(b.id);
  const prop = (name: string, value: string | number | null | undefined, more: object = {}) => (value == null || value === '' ? [] : [{ '@type': 'PropertyValue', name, value, ...more }]);
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Bridge',
        '@id': `${url}#bridge`,
        name: t.title,
        ...(t.known ? { alternateName: t.filed } : {}),
        description: t.metaDescription,
        url,
        identifier: { '@type': 'PropertyValue', propertyID: 'NBI structure number', value: b.structureNumber.trim() },
        address: { '@type': 'PostalAddress', addressLocality: t.city?.name ?? t.county ?? undefined, addressRegion: b.state, addressCountry: 'US' },
        ...(b.lat != null && b.lon != null ? { geo: { '@type': 'GeoCoordinates', latitude: b.lat, longitude: b.lon } } : {}),
        containedInPlace: { '@type': 'State', name: b.stateName, url: `${SITE}/state/${b.state.toLowerCase()}` },
        ...(info?.q ? { sameAs: [`https://www.wikidata.org/wiki/${info.q}`, ...(info.wiki ? [`https://en.wikipedia.org/wiki/${encodeURIComponent(info.wiki.replace(/ /g, '_'))}`] : [])] } : {}),
        additionalProperty: [
          ...prop('Year built', b.yearBuilt),
          ...prop('Structure length', b.lengthFt ? Math.round(b.lengthFt) : null, { unitCode: 'FOT' }),
          ...prop('Longest span', b.maxSpanFt ? Math.round(b.maxSpanFt) : null, { unitCode: 'FOT' }),
          ...prop('Average daily traffic', b.adt, { unitText: 'vehicles per day' }),
          ...prop('Lowest condition rating', b.lowestRating, { minValue: 0, maxValue: 9 }),
          ...prop('Condition', b.conditionCategory),
        ],
      },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, ...(c.href ? { item: SITE + c.href } : {}) })),
      },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
}

function scour(code: string | null | undefined) {
  if (!code) return null;
  if (code === 'N') return 'Not over a waterway';
  if (code === 'U') return 'Unknown foundation';
  if (code === 'T') return 'Tidal, not evaluated';
  if (code === '6') return 'Scour not yet evaluated';
  const n = Number(code);
  if (Number.isFinite(n)) return n <= 3 ? `Scour critical (code ${code})` : `Not scour critical (code ${code})`;
  return code;
}

const capital = (t: string) => t[0].toUpperCase() + t.slice(1);
const ft = (v: number | null | undefined) => (v ? `${formatNumber(Math.round(v))} ft` : null);
const both = (f: number | null, m: number | null) => (f ? `${formatNumber(Math.round(f))} ft (${m?.toFixed(1)} m)` : null);
const tons = (t: number | null | undefined) => (t != null ? `${t.toFixed(1)} metric tons (${(t * 1.10231).toFixed(1)} US tons)` : null);

function Rows({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
  const shown = rows.filter(([, v]) => v !== null && v !== undefined && v !== '');
  if (!shown.length) return null;
  return (
    <div>
      <h3 className="m-0 mb-2 font-cond text-[24px] font-bold">{title}</h3>
      <table className={tableClass}>
        <tbody>
          {shown.map(([k, v]) => (
            <tr key={k}>
              <th scope="row" style={{ fontWeight: 400, color: '#3b4652', width: '48%' }}>{k}</th>
              <td style={{ fontWeight: 600 }}>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StateSpot({ b, name }: { b: BridgeRecord; name: string }) {
  const map = getInkMap(b.state);
  if (!map || b.lat == null || b.lon == null) return null;
  const [x, y] = map.project(b.lon, b.lat);
  if (x < 0 || y < 0 || x > map.w || y > map.h) return null;
  return (
    <InkMap
      map={map}
      showPoor={false}
      markDelay={0.4}
      marks={[{ key: 'this', x, y, href: bridgePath(b.id), title: `${name}, ${b.stateName}`, r: 7 }]}
      alt={`Map of ${b.stateName} with its ${formatNumber(map.mapped)} mapped bridges as dots and this bridge marked in red`}
    />
  );
}

const underOf = (o: { id: string; facilityCarried: string | null; featuresIntersected: string | null }, name: string) => {
  const { road, over } = labels(o.id, o.facilityCarried, o.featuresIntersected);
  return underName(name, road, over);
};

export default async function BridgePage({ params }: { params: Promise<{ state: string; id: string }> }) {
  const { state, id } = await params;
  const asked = askedId(state, id);
  const b = getRecord(asked);
  if (!b) {
    // a bridge that left the inventory and was replaced points to its replacement
    const target = getBridgeRedirect(asked);
    if (target) permanentRedirect(bridgePath(target));
    notFound();
  }
  // One URL per bridge, built from the record's own id. The same record also answered without the
  // state prefix, with an upper-case state and with underscores for spaces (duplicate pages).
  const path = bridgePath(b.id);
  if (`/bridge/${state}/${encodeURIComponent(decode(id))}` !== path) permanentRedirect(path);

  const t = bridgeText(b);
  const st = b.state.toLowerCase();
  const stateData = getState(b.state);
  const faq = bridgeQuestions(b, t);
  const seen = monthYear(b.inspect);
  const crumbs: Crumb[] = [
    { label: 'Home', href: '/' },
    { label: b.stateName, href: `/state/${st}` },
    ...(t.city ? [{ label: t.city.name, href: cityPath(t.city) }] : t.county ? [{ label: t.county }] : []),
    { label: t.known ? trimPart(t) : t.road },
  ];

  const r = (v: string | null) => (v != null && /^\d$/.test(v) ? Number(v) : null);
  const main = [
    { label: 'Deck', value: r(b.deckCondition) },
    { label: 'Superstructure', value: r(b.superstructureCondition) },
    { label: 'Substructure', value: r(b.substructureCondition) },
    { label: 'Culvert', value: r(b.culvertCondition) },
  ].filter((x) => x.value != null);
  const lowest = Math.min(...main.map((x) => x.value ?? 10));
  const ratingRows = [
    ...main.map((x) => ({ ...x, lowest: x.value === lowest && main.length > 1 })),
    ...(r(b.channelCondition) != null ? [{ label: 'Channel (not counted)', value: r(b.channelCondition) }] : []),
  ];

  const near = nearbyRecords(b, 8);
  const kin = sameName(b.id)
    .map((k) => getRecord(k))
    .filter((k): k is BridgeRecord => !!k && k.lat != null && b.lat != null && Math.hypot((k.lat - b.lat) * 69, ((k.lon ?? 0) - (b.lon ?? 0)) * 54) < 12);

  const design = typePath(b.designTypeName);
  const covered = coveredRecord(b.id);
  const facts: React.ReactNode[] = [];
  const onRiver = riverOf(b.id);
  if (onRiver) {
    const { river: rv, b: own } = onRiver;
    const step = (x: RiverCrossing | undefined, way: string) => (x ? <> {way}: {x.page ? <TextLink href={bridgePath(x.id)}>{x.call}</TextLink> : x.call}.</> : null);
    facts.push(
      <>
        It is <Fig>No. {own.no}</Fig> of the {rv.rows.length} road bridges over the {rv.name}, counted from the source.{step(rv.rows[own.no - 2], 'Next upstream')}
        {step(rv.rows[own.no], 'Next downstream')} <TextLink href={riverPath(rv)}>All {rv.name} bridges in order</TextLink>
      </>
    );
  }
  if (covered && coveredPage(b.state))
    facts.push(<>It is one of <Fig>{coveredIn(b.state).length}</Fig> covered bridges still standing in {b.stateName}. <TextLink href={`/covered-bridges/${st}`}>See them all, mapped</TextLink></>);
  if (stateData) {
    if (b.rankLength) facts.push(<>By length it is <Fig>No. {b.rankLength}</Fig> of the {formatNumber(stateData.total)} bridges in {b.stateName}. <TextLink href="/longest-bridges">The longest in the country</TextLink></>);
    if (b.rankAdt) facts.push(<>By traffic it is <Fig>No. {b.rankAdt}</Fig> in {b.stateName}, on the counts the state files.</>);
    if (b.conditionCategory === 'poor')
      facts.push(<>It is one of <Fig>{formatNumber(stateData.poor)}</Fig> {b.stateName} bridges rated poor, {formatPct(stateData.poorPct)} of the state&apos;s total. <TextLink href={`/worst-bridges/${st}`}>See the whole list</TextLink></>);
    else if (b.conditionCategory)
      facts.push(<><Fig>{formatPct(b.conditionCategory === 'good' ? stateData.goodPct : stateData.fairPct)}</Fig> of {b.stateName} bridges share its {b.conditionCategory} rating; {formatPct(stateData.poorPct)} are rated poor.</>);
    if (b.yearBuilt) facts.push(<>Built in <Fig>{b.yearBuilt}</Fig>; the average {b.stateName} bridge dates from {stateData.avgYearBuilt}.</>);
    if (b.adt) facts.push(<>It carries <Fig>{formatNumber(b.adt)}</Fig> vehicles a day, against an average of {formatNumber(stateData.avgAdt)} for a {b.stateName} bridge.</>);
  }

  return (
    <>
      <JsonLd b={b} t={t} crumbs={crumbs} faq={faq} />
      <PageHead
        crumbs={crumbs}
        title={t.known ? <>{t.title}{t.part && t.part.endsWith('bound') ? `, ${t.part}` : ''}</> : t.title}
        lede={
          <p className="m-0">
            {t.known ? `${t.filed}: ${describe(b, t.isCulvert)}` : capital(describe(b, t.isCulvert))} in {t.place}
            {b.yearBuilt ? `, built in ${b.yearBuilt}` : ''}.{' '}
            {b.lowestRating != null ? (
              <>
                {seen ? `Inspected in ${seen}, it` : 'It'} is rated <strong className={b.conditionCategory === 'poor' ? 'text-pencil' : 'text-ink'}>{b.conditionCategory}</strong>: its lowest element scored {b.lowestRating} of 9
                {b.structurallyDeficient ? ', which makes it structurally deficient' : ''}.
              </>
            ) : (
              'The 2025 inventory carries no condition rating for it.'
            )}
          </p>
        }
      >
        {b.lengthFt ? <BridgeElevation lengthFt={b.lengthFt} maxSpanFt={b.maxSpanFt} design={b.designTypeName} feature={b.featuresIntersected} name={t.title} /> : null}
        {b.status && b.status !== 'A' && STATUS[b.status] && (
          <p className="m-0 border-l-4 border-pencil pl-3 text-lg font-semibold text-pencil">Filed in the 2025 inventory as {STATUS[b.status]}.</p>
        )}
      </PageHead>

      {ratingRows.length > 0 && (
        <Band
          title="Inspection ratings"
          lede={
            <p className="m-0">
              {b.lowestRating != null && (
                <>
                  Its lowest score, {b.lowestRating}, means {RATING_MEANS[b.lowestRating]}.{' '}
                </>
              )}
              Inspectors score each main element from 0 (failed) to 9 (excellent), and the bridge takes its rating from the lowest: 7–9 good, 5–6 fair, 4 or
              lower poor.
            </p>
          }
        >
          <RatingRows rows={ratingRows} />
        </Band>
      )}

      <Band title="The record" lede={<p className="m-0">As filed in the 2025 National Bridge Inventory, structure number {b.structureNumber.trim()}.</p>}>
        <div className="grid grid-cols-1 gap-x-12 gap-y-10 md:grid-cols-2">
          <Rows
            title="Construction"
            rows={[
              ['Road, as filed', b.facilityCarried],
              ['Crossing, as filed', b.featuresIntersected],
              ['Year built', b.yearFiled ? `${b.yearBuilt} (${b.yearFiled} as filed)` : b.yearBuilt],
              ['Year reconstructed', b.yearReconstructed],
              ['Material', b.materialName],
              ['Design', design ? <TextLink key="design" href={design}>{b.designTypeName}</TextLink> : b.designTypeName],
              ['Owner', b.ownerName],
              ['County', t.county],
            ]}
          />
          <Rows
            title="Dimensions"
            rows={[
              ['Total length', both(b.lengthFt, b.lengthM)],
              ['Longest span', both(b.maxSpanFt, b.maxSpanM)],
              ['Deck width', ft(b.deckWidthFt)],
              ['Deck area', b.deckArea ? `${formatNumber(Math.round(b.deckArea * 10.7639))} sq ft (${formatNumber(Math.round(b.deckArea))} sq m)` : null],
              ['Lanes on / under', b.lanesOn ? `${b.lanesOn} / ${b.lanesUnder ?? 0}` : null],
            ]}
          />
          <Rows
            title="Traffic"
            rows={[
              ['Vehicles a day', b.adt ? `${formatNumber(b.adt)}${b.adtYear ? ` (${b.adtYear})` : ''}` : null],
              ['Trucks', b.truckPct != null ? `${b.truckPct}%` : null],
              ['Projected vehicles a day', b.futureAdt ? formatNumber(b.futureAdt) : null],
              ['Route', b.routePrefixName !== 'Other' ? `${b.routePrefixName}${b.routeNumber && b.routeNumber !== '0' ? ` ${b.routeNumber}` : ''}` : null],
              ['Toll', b.toll ? 'Yes' : 'No'],
            ]}
          />
          <Rows
            title="Load and status"
            rows={[
              ['Status', b.status && STATUS[b.status] ? capital(STATUS[b.status]) : null],
              ['Last inspection', seen],
              ['Operating rating', tons(b.operatingRating)],
              ['Inventory rating', tons(b.inventoryRating)],
              ['Scour', scour(b.scourCritical)],
              ['Detour if closed', b.detourKm && b.detourKm < 199 ? `${Math.max(1, Math.round(b.detourKm * 0.621371))} mi (${b.detourKm} km)` : null],
              ['Historic register', b.historicalName],
            ]}
          />
        </div>
        <p className="m-0 text-[15px] text-ink-2">
          Operating rating is the heaviest load the bridge may carry on occasion; inventory rating is the load it can carry day after day. The
          inventory records both in metric tons.
        </p>
      </Band>

      {facts.length > 0 && (
        <Band panel title={`How it compares in ${b.stateName}`}>
          <Notes items={facts} />
        </Band>
      )}

      {b.lat != null && b.lon != null && (
        <Band title="Where it stands">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <SingleBridgeMap lat={b.lat} lon={b.lon} condition={b.conditionCategory} facilityCarried={t.road} featuresIntersected={t.over} height={340} />
              <p className="m-0 text-[15px] text-ink-2">
                {b.location ? `${b.location} · ` : ''}
                {b.lat.toFixed(5)}, {b.lon.toFixed(5)}
              </p>
            </div>
            <StateSpot b={b} name={t.title} />
          </div>
        </Band>
      )}

      {kin.length > 0 && t.known && (
        <Band title={`Other records of the ${t.known.replace(/^the /i, '')}`} lede={<p className="m-0">Parallel spans, approaches and the same bridge&apos;s sections are filed separately.</p>}>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-lg">
            {kin.slice(0, 10).map((k) => (
              <li key={k.id}>
                <TextLink href={bridgePath(k.id)}>{label(k.id, k.facilityCarried, k.featuresIntersected)}</TextLink>
                <span className="text-ink-2">
                  : {k.lengthFt ? `${formatNumber(Math.round(k.lengthFt))} ft` : 'length not filed'}
                  {k.yearBuilt ? `, built in ${k.yearBuilt}` : ''}
                  {k.conditionCategory ? `, ${k.conditionCategory}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </Band>
      )}

      {near.length > 0 && (
        <Band title="Bridges nearby" lede={<p className="m-0">The closest bridges with a record here, by straight-line distance. <TextLink href="/bridges-near-me">Find the ones closest to you</TextLink></p>}>
          <div className="overflow-x-auto border-t-2 border-ink">
            <table className={`${tableClass} ${hide(3, 4)}`} style={{ minWidth: 700 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '50%' }}>Bridge</th>
                  <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Distance</th>
                  <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Built</th>
                  <th scope="col" style={{ width: '16%', textAlign: 'right' }}>Vehicles a day</th>
                  <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Rating</th>
                </tr>
              </thead>
              <tbody>
                {near.map(({ bridge: o, miles }) => {
                  const nm = commonName(o.id);
                  return (
                    <tr key={o.id}>
                      <th scope="row" style={{ fontWeight: 600 }}>
                        <Link href={bridgePath(o.id)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                          {nm ?? label(o.id, o.facilityCarried, o.featuresIntersected)}
                        </Link>
                        {nm && underOf(o, nm) && <span className="block text-[14px] font-normal text-ink-3">{underOf(o, nm)}</span>}
                      </th>
                      <td style={{ textAlign: 'right' }}>{miles < 0.1 ? '<0.1' : miles.toFixed(1)} mi</td>
                      <td style={{ textAlign: 'right' }}>{o.yearBuilt ?? '—'}</td>
                      <td style={{ textAlign: 'right' }}>{o.adt ? formatNumber(o.adt) : '—'}</td>
                      <td style={{ textAlign: 'right', color: o.conditionCategory === 'poor' ? '#c62828' : undefined, fontWeight: o.conditionCategory === 'poor' ? 700 : undefined }}>
                        {o.lowestRating != null ? `${o.lowestRating}, ${o.conditionCategory}` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Band>
      )}

      <Band title="Questions">
        <dl className="m-0 grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
          {faq.map(([q, a]) => (
            <div key={q}>
              <dt className="font-cond text-[22px] font-bold leading-tight">{q}</dt>
              <dd className="m-0 mt-1.5 text-lg leading-normal text-ink-2">{a}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          {t.city && <TextLink href={cityPath(t.city)}>All bridges in {t.city.name}</TextLink>}
          <TextLink href={`/state/${st}`}>{b.stateName} bridges</TextLink>
          <TextLink href={`/state/${st}#find`}>Search {b.stateName} bridges</TextLink>
          <TextLink href={`/worst-bridges/${st}`}>Worst bridges in {b.stateName}</TextLink>
          <TextLink href="/methodology">How the ratings work</TextLink>
        </p>
      </Band>

      <TitleBlock drawing={t.title} sheet={b.structureNumber.trim()} scale="Length to scale" />
      <DataSourceFooter />
    </>
  );
}

function trimPart(t: BridgeText): string {
  return `${t.known}${t.part?.endsWith('bound') ? `, ${t.part}` : ''}`;
}
