import { notFound, permanentRedirect } from 'next/navigation';
import { getBridgeRedirect, getState, formatNumber, formatPct } from '@/lib/data';
import { acrossOf, aroundHere, getRecord, kinOf, lookedUp, nearbyRecords, type BridgeRecord } from '@/lib/records';
import { commonName, nameInfo } from '@/lib/names';
import { label } from '@/lib/labels';
import { bridgeHeadline, bridgeMeta, bridgeText, bridgeQuestions, describe, monthYear, cityPath, STATUS, RATING_MEANS, type BridgeText } from '@/lib/bridge-text';
import { SITE, bridgePath } from '@/lib/urls';
import { typePath } from '@/lib/bridge-types';
import { designText, materialText, ownerLabel, registerText, routeText, scourText, tollText } from '@/lib/codes';
import { coveredIn, coveredPage, coveredRecord } from '@/lib/covered';
import { driveFor, drivePath } from '@/lib/drives';
import { famousOf, famousPath } from '@/lib/famous';
import { riverOf, riverPath, type RiverCrossing } from '@/lib/rivers';
import { onRoad, roadOf, roadPath } from '@/lib/roads';
import { NearbyTable, Rows, StateSpot, TwoStates, both, tons } from '@/components/BridgeParts';
import DataSourceFooter from '@/components/DataSourceFooter';
import SingleBridgeMap from '@/components/SingleBridgeMap';
import BridgeElevation from '@/components/look/BridgeElevation';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, type Crumb } from '@/components/look/Sheet';
import { RatingRows } from '@/components/look/Ratings';
import type { Metadata } from 'next';
import { kindPicture } from '@/lib/pictures';
import { breadcrumbs, faqPage, webPage } from '@/lib/schema';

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

/** a bridge on a state line is filed by both states: one of the two pages stands for it */
function leadUrl(b: BridgeRecord): string {
  const across = acrossOf(b);
  return SITE + bridgePath(across && !across.lead ? across.other.id : b.id);
}

export async function generateMetadata({ params }: { params: Promise<{ state: string; id: string }> }): Promise<Metadata> {
  const { state, id } = await params;
  const b = getRecord(askedId(state, id));
  if (!b) return { title: 'Bridge not found' };
  const { title, description } = bridgeMeta(b, bridgeText(b));
  const url = leadUrl(b);
  // no images here: opengraph-image.tsx in this folder draws the share card
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    // Google only: Bing and Copilot read these pages and send visitors to them
    ...(lookedUp(b) || (acrossOf(b)?.other && lookedUp(acrossOf(b)!.other)) ? {} : { robots: { index: true, follow: true, googleBot: { index: false, follow: true } } }),
    openGraph: { title, description, type: 'article', url },
    twitter: { card: 'summary_large_image', title, description },
  };
}

function JsonLd({ b, t, crumbs, faq }: { b: BridgeRecord; t: BridgeText; crumbs: Crumb[]; faq: [string, string][] }) {
  const url = SITE + bridgePath(b.id);
  const info = nameInfo(b.id);
  const picture = kindPicture(b.designTypeName, !!coveredRecord(b.id));
  const prop = (name: string, value: string | number | null | undefined, more: object = {}) => (value == null || value === '' ? [] : [{ '@type': 'PropertyValue', name, value, ...more }]);
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      webPage({ url: leadUrl(b), name: t.title, description: t.metaDescription, picture, about: { '@id': `${leadUrl(b)}#bridge` } }),
      {
        '@type': 'Bridge',
        '@id': `${leadUrl(b)}#bridge`,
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
      faqPage(faq),
      breadcrumbs(crumbs.filter((c, i) => c.href || i === crumbs.length - 1), url),
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
}

const capital = (t: string) => t[0].toUpperCase() + t.slice(1);
const ft = (v: number | null | undefined) => (v ? `${formatNumber(Math.round(v))} ft` : null);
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
  const kin = kinOf(b);
  const across = acrossOf(b)?.other ?? null;
  // the ones people look up around here, so that each of them is linked from several pages
  const mates = aroundHere(b, new Set([...near.map((x) => x.bridge.id), ...kin.map((x) => x.id)]));

  const design = typePath(b.designTypeName);
  const covered = coveredRecord(b.id);
  const facts: React.ReactNode[] = [];
  const whole = famousOf(b.id);
  if (whole) facts.push(<>It is part of {whole.ref}. <TextLink href={famousPath(whole)}>The whole crossing in numbers</TextLink></>);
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
  const road = roadOf(b.id);
  if (road) facts.push(<>{onRoad(road)} <TextLink href={roadPath(road.key)}>See them in order</TextLink></>);
  const drive = covered && driveFor(covered.states[0], covered.county);
  const stop = drive ? drive.stops.findIndex((x) => x.key === covered.key) + 1 : 0;
  if (drive && stop)
    facts.push(<>It is stop <Fig>{stop}</Fig> on <TextLink href={drivePath(drive)}>the drive past the {drive.stops.length} covered bridges of {drive.name}</TextLink>.</>);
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
    if (b.adt) facts.push(<>It carries <Fig>{formatNumber(b.adt)}</Fig> vehicles a day, against an average of {formatNumber(stateData.avgAdt)} for {/^[AEIO]/.test(b.stateName) ? 'an' : 'a'} {b.stateName} bridge.</>);
  }

  return (
    <>
      <JsonLd b={b} t={t} crumbs={crumbs} faq={faq} />
      <PageHead
        crumbs={crumbs}
        title={bridgeHeadline(b, t)}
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
        {b.lengthFt ? <BridgeElevation lengthFt={b.lengthFt} maxSpanFt={b.maxSpanFt} design={b.designTypeName} feature={b.featuresIntersected} name={t.title} closed={b.status === 'K'} /> : null}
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
              ['Material', materialText(b)],
              ['Design', design ? <TextLink key="design" href={design}>{designText(b.designTypeName)}</TextLink> : designText(b.designTypeName)],
              ['Owner', ownerLabel(b.ownerName, b.state)],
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
              ['Route', routeText(b)],
              ['Toll', tollText(b)],
            ]}
          />
          <Rows
            title="Load and status"
            rows={[
              ['Status', b.status && STATUS[b.status] ? capital(STATUS[b.status]) : null],
              ['Last inspection', seen],
              ['Operating rating', tons(b.operatingRating)],
              ['Inventory rating', tons(b.inventoryRating)],
              ['Flood scour', scourText(b.scourCritical)],
              ['Detour if closed', b.detourKm && b.detourKm < 199 ? `${Math.max(1, Math.round(b.detourKm * 0.621371))} mi (${b.detourKm} km)` : null],
              ['Historic register', registerText(b.historical)],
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

      {across && <TwoStates a={b} b={across} />}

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

      {near.length + mates.length > 0 && (
        <Band title="Bridges nearby" lede={<p className="m-0">{near.length > 0 ? 'The closest bridges with a record here, by straight-line distance.' : 'The inventory holds no usable position for this one, so these are bridges of its county and around it.'} <TextLink href="/bridges-near-me">Find the ones closest to you</TextLink></p>}>
          {near.length > 0 && <NearbyTable near={near} />}
          {mates.length > 0 && (
            <>
              <h3 className="m-0 mt-4 font-cond text-[24px] font-bold">Closed, low-rated and named bridges around here</h3>
              <ul className="m-0 grid list-none grid-cols-1 gap-x-10 p-0 text-[17px] md:grid-cols-2">
                {mates.map(({ bridge: m, miles }) => (
                  <li key={m.id} className="flex items-baseline justify-between gap-4 border-b border-rule py-2">
                    <span>
                      <TextLink href={bridgePath(m.id)}>{commonName(m.id) ?? label(m.id, m.facilityCarried, m.featuresIntersected)}</TextLink>
                      <span className="whitespace-nowrap text-[15px] text-ink-3"> {miles == null ? '' : miles < 0.1 ? 'beside it' : `${miles < 1 ? miles.toFixed(1) : Math.round(miles)} mi`}</span>
                    </span>
                    <span className={m.conditionCategory === 'poor' || m.status === 'K' ? 'flex-none text-pencil' : 'flex-none text-ink-2'}>{m.status === 'K' ? 'closed' : m.lowestRating != null ? `${m.lowestRating}, ${m.conditionCategory}` : 'not rated'}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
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
