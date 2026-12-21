import { notFound, permanentRedirect } from 'next/navigation';
import { getBridge, getMinimalBridge, getBridgeRedirect, getCountyName, formatNumber } from '@/lib/data';
import { commonName, designPhrase } from '@/lib/names';
import { getInkMap } from '@/lib/inkmap';
import DataSourceFooter from '@/components/DataSourceFooter';
import SingleBridgeMap from '@/components/SingleBridgeMap';
import BridgeElevation, { kindOf } from '@/components/look/BridgeElevation';
import InkMap from '@/components/look/InkMap';
import { PageHead, Band, TitleBlock, TextLink, tableClass } from '@/components/look/Sheet';
import { RatingRows } from '@/components/look/Ratings';
import type { Metadata } from 'next';
import type { Bridge, RankingBridge } from '@/types';

// Use dynamic rendering to avoid memory issues during build (623K+ pages)
export const dynamic = 'force-dynamic';

// Dynamic metadata
export async function generateMetadata({
  params,
}: {
  params: Promise<{ state: string; id: string }>;
}): Promise<Metadata> {
  const { state, id } = await params;
  const bridge = getBridge(state.toUpperCase(), id) || getMinimalBridge(state.toUpperCase(), id);

  if (!bridge) {
    return {
      title: 'Bridge Not Found',
    };
  }

  // Tight title pattern (~50–60 chars typical) — drops "| BridgeReport.org" template
  // suffix because canonical/OG already identify the source. Google truncates titles
  // around 60 chars; the prior 100+ char form was getting cut mid-state.
  const facility = bridge.facilityCarried || 'Bridge';
  const features = bridge.featuresIntersected;
  const known = commonName(bridge.id);
  const shortTitle = known
    ? `${known}, NBI record ${bridge.id.slice(bridge.id.indexOf('-') + 1).trim()} | ${bridge.stateName}`
    : features
      ? `${facility} over ${features} | ${bridge.stateName}`
      : `${facility} | ${bridge.stateName}`;
  const description = `${known ? `${known}, filed as ${facility}` : facility} in ${bridge.location || bridge.stateName}. Built ${bridge.yearBuilt || 'unknown'}. Condition: ${bridge.conditionCategory || 'unknown'}. Average daily traffic: ${bridge.adt ? formatNumber(bridge.adt) : 'N/A'}.`;

  // Note: no `openGraph.images` or `twitter.images` here. Next.js auto-detects the
  // file-convention `opengraph-image.tsx` co-located in this route segment, which
  // generates a per-bridge dynamic OG image. Metadata fields would override the file
  // convention, so we omit them and let the dynamic image win for both OG and Twitter
  // (Twitter falls back to og:image when twitter:image is unset).
  return {
    title: { absolute: shortTitle },
    description,
    alternates: {
      canonical: `https://www.bridgereport.org/bridge/${state.toLowerCase()}/${id}`,
    },
    openGraph: {
      title: shortTitle,
      description,
      type: 'article',
      url: `https://www.bridgereport.org/bridge/${state.toLowerCase()}/${id}`,
    },
    twitter: {
      card: 'summary_large_image',
      title: shortTitle,
      description,
    },
  };
}

interface BreadcrumbItem {
  label: string;
  href?: string;
}

// Combined JSON-LD with @graph for Bridge + FAQ + BreadcrumbList.
// `state` and `id` come from URL params and must be used in schema URLs so that
// schema @id/url match the canonical (the page may be reachable via either the
// prefixed form "CA-54C0411" or unprefixed "54C0411").
function BridgePageJsonLd({ bridge, countyName, breadcrumbItems, state, id }: { bridge: Bridge; countyName: string | null; breadcrumbItems: BreadcrumbItem[]; state: string; id: string }) {
  const known = commonName(bridge.id);
  const bridgeName = known ?? `${bridge.facilityCarried || 'Bridge'} over ${bridge.featuresIntersected || 'Unknown'}`;
  const currentYear = new Date().getFullYear();
  const bridgeAge = bridge.yearBuilt ? currentYear - bridge.yearBuilt : null;

  const faqQuestions = bridgeFaq(bridge, countyName, known).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }));

  const graphData = {
    '@context': 'https://schema.org',
    '@graph': [
      // Bridge schema
      {
        '@type': 'Bridge',
        '@id': `https://www.bridgereport.org/bridge/${state.toLowerCase()}/${id}`,
        name: bridgeName,
        description: `${bridgeName} in ${countyName && countyName !== bridge.stateName ? `${countyName}, ` : ''}${bridge.stateName}. ${bridge.materialName || ''} ${bridge.designTypeName || ''} structure${bridge.yearBuilt ? ` built in ${bridge.yearBuilt}` : ''}. Current condition: ${bridge.conditionCategory || 'unknown'}.${bridge.adt ? ` Carries ${formatNumber(bridge.adt)} vehicles daily.` : ''}`,
        url: `https://www.bridgereport.org/bridge/${state.toLowerCase()}/${id}`,
        image: `https://www.bridgereport.org/bridge/${state.toLowerCase()}/${id}/opengraph-image`,
        address: {
          '@type': 'PostalAddress',
          addressLocality: bridge.location || countyName || undefined,
          addressRegion: bridge.stateName,
          addressCountry: 'US',
        },
        ...(bridge.lat && bridge.lon ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: bridge.lat,
            longitude: bridge.lon,
          },
        } : {}),
        ...(bridge.yearBuilt && { foundingDate: String(bridge.yearBuilt) }),
        ...(bridgeAge && {
          additionalProperty: [
            {
              '@type': 'PropertyValue',
              name: 'Age',
              value: `${bridgeAge} years`,
            },
            {
              '@type': 'PropertyValue',
              name: 'Condition Rating',
              value: bridge.conditionCategory || 'Unknown',
            },
            ...(bridge.lowestRating !== null ? [{
              '@type': 'PropertyValue',
              name: 'NBI Rating',
              value: bridge.lowestRating,
              minValue: 0,
              maxValue: 9,
            }] : []),
            ...(bridge.adt ? [{
              '@type': 'PropertyValue',
              name: 'Average Daily Traffic',
              value: bridge.adt,
              unitText: 'vehicles per day',
            }] : []),
            ...(bridge.lengthFt ? [{
              '@type': 'PropertyValue',
              name: 'Total Length',
              value: Math.round(bridge.lengthFt),
              unitCode: 'FOT',
              unitText: 'feet',
            }] : []),
          ],
        }),
        isAccessibleForFree: true,
        publicAccess: true,
      },
      // FAQ schema
      {
        '@type': 'FAQPage',
        mainEntity: faqQuestions,
      },
      // BreadcrumbList schema
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems
          .filter((item) => item.href)
          .map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.label,
            item: `https://www.bridgereport.org${item.href}`,
          })),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graphData) }}
    />
  );
}


// JSON-LD for MinimalBridgePage. RankingBridge has fewer fields than Bridge
// (no truckPct/conditions per component, etc.) but still enough for Bridge entity,
// a 2-question FAQ, and the BreadcrumbList — better than zero schema.
function MinimalBridgePageJsonLd({
  bridge,
  countyName,
  breadcrumbItems,
  state,
  id,
}: {
  bridge: RankingBridge;
  countyName: string | null;
  breadcrumbItems: BreadcrumbItem[];
  state: string;
  id: string;
}) {
  const facility = bridge.facilityCarried || 'Bridge';
  const features = bridge.featuresIntersected || 'crossing';
  const known = commonName(bridge.id);
  const bridgeName = known ?? `${facility} over ${features}`;
  const url = `https://www.bridgereport.org/bridge/${state.toLowerCase()}/${id}`;

  const faq = bridgeFaq(bridge, countyName, known).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }));

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Bridge',
        '@id': url,
        name: bridgeName,
        description: `${bridgeName} in ${countyName && countyName !== bridge.stateName ? `${countyName}, ` : ''}${bridge.stateName}.${bridge.yearBuilt ? ` Built in ${bridge.yearBuilt}.` : ''} Current condition: ${bridge.conditionCategory || 'unknown'}.`,
        url,
        image: `${url}/opengraph-image`,
        address: {
          '@type': 'PostalAddress',
          addressLocality: bridge.location || countyName || undefined,
          addressRegion: bridge.stateName,
          addressCountry: 'US',
        },
        ...(bridge.lat != null && bridge.lon != null
          ? { geo: { '@type': 'GeoCoordinates', latitude: bridge.lat, longitude: bridge.lon } }
          : {}),
        ...(bridge.yearBuilt ? { foundingDate: String(bridge.yearBuilt) } : {}),
        ...(bridge.lowestRating !== null || bridge.lengthFt
          ? {
              additionalProperty: [
                ...(bridge.conditionCategory ? [{ '@type': 'PropertyValue', name: 'Condition Rating', value: bridge.conditionCategory }] : []),
                ...(bridge.lowestRating !== null ? [{ '@type': 'PropertyValue', name: 'NBI Rating', value: bridge.lowestRating, minValue: 0, maxValue: 9 }] : []),
                ...(bridge.lengthFt ? [{ '@type': 'PropertyValue', name: 'Total Length', value: Math.round(bridge.lengthFt), unitCode: 'FOT', unitText: 'feet' }] : []),
              ],
            }
          : {}),
        isAccessibleForFree: true,
        publicAccess: true,
      },
      { '@type': 'FAQPage', mainEntity: faq },
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems
          .filter((item) => item.href)
          .map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.label,
            item: `https://www.bridgereport.org${item.href}`,
          })),
      },
    ],
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
}

type AnyBridge = Pick<Bridge, 'facilityCarried' | 'featuresIntersected' | 'conditionCategory' | 'lowestRating' | 'yearBuilt' | 'adt' | 'location' | 'stateName'> & {
  yearReconstructed?: number | null;
  truckPct?: number | null;
  adtYear?: number | null;
  lat?: number | null;
  lon?: number | null;
};

// Questions answered on the page and in its FAQ schema (same text in both places).
function bridgeFaq(b: AnyBridge, countyName: string | null, known?: string | null): [string, string][] {
  const name = known ? `the ${known.replace(/^the /i, '')}` : b.facilityCarried || 'This bridge';
  const age = b.yearBuilt ? new Date().getFullYear() - b.yearBuilt : null;
  const out: [string, string][] = [
    [
      `What condition is ${name} in?`,
      `${name[0].toUpperCase()}${name.slice(1)} is rated ${b.conditionCategory ?? 'unrated'} in the National Bridge Inventory${b.lowestRating != null ? `, with a lowest element rating of ${b.lowestRating} on the 0–9 scale` : ''}.`,
    ],
  ];
  if (b.yearBuilt && age != null) out.push([`How old is ${name}?`, `It was built in ${b.yearBuilt}, ${age} years ago${b.yearReconstructed ? `, and reconstructed in ${b.yearReconstructed}` : ''}.`]);
  if (b.adt) out.push([`How much traffic does ${name} carry?`, `About ${formatNumber(b.adt)} vehicles a day${b.adtYear ? ` (${b.adtYear} count)` : ''}${b.truckPct ? `, ${b.truckPct}% of them trucks` : ''}.`]);
  out.push([
    `Where is ${name}?`,
    `${b.location ? `${b.location}, ` : ''}${countyName ? `${countyName}, ` : ''}${b.stateName}${b.lat != null && b.lon != null ? ` (${b.lat.toFixed(5)}, ${b.lon.toFixed(5)})` : ''}.`,
  ]);
  return out;
}

const STATUS: Record<string, string> = {
  A: 'Open, no restriction',
  B: 'Open; load posting recommended but not in place',
  D: 'Open with temporary shoring or supports',
  E: 'Open on a temporary structure',
  G: 'New structure, not yet open',
  K: 'Closed to all traffic',
  P: 'Posted for load',
  R: 'Posted for another restriction (speed or number of vehicles)',
};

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

const cap = (t: string | null | undefined) => (t ? t[0].toUpperCase() + t.slice(1) : '—');
const ft = (v: number | null | undefined) => (v ? `${formatNumber(Math.round(v))} ft` : null);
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

function Lede({ b, countyName, filedAs }: { b: AnyBridge & { lengthFt: number | null; materialName?: string | null; designTypeName?: string | null; structurallyDeficient?: boolean }; countyName: string | null; filedAs?: string | null }) {
  const kind = kindOf(b.designTypeName);
  const what = kind === 'culvert' ? 'culvert' : 'bridge';
  const mat = b.materialName && b.materialName !== 'Other' ? `${b.materialName.toLowerCase()} ` : '';
  const design = kind !== 'culvert' && designPhrase(b.designTypeName) ? `${designPhrase(b.designTypeName)} ` : '';
  return (
    <p className="m-0">
      {b.lengthFt ? `A ${formatNumber(Math.round(b.lengthFt))}-foot ` : 'A '}
      {mat}
      {design}
      {what} in {countyName ? `${countyName}, ` : ''}
      {b.stateName}
      {b.yearBuilt ? `, built in ${b.yearBuilt}` : ''}. At its latest inspection it was rated{' '}
      <strong className={b.conditionCategory === 'poor' ? 'text-pencil' : 'text-ink'}>{b.conditionCategory ?? 'unrated'}</strong>
      {b.lowestRating != null ? `: its lowest element scored ${b.lowestRating} of 9` : ''}.
      {b.structurallyDeficient ? ' That makes it structurally deficient: a main element rated 4 or lower.' : ''}
      {filedAs ? ` The inventory files it as ${filedAs}.` : ''}
    </p>
  );
}

function WhereItStands({ b, href }: { b: { state: string; stateName: string; lat: number | null; lon: number | null; facilityCarried: string; lat6?: string }; href: string }) {
  const map = getInkMap(b.state);
  if (!map || b.lat == null || b.lon == null) return null;
  const [x, y] = map.project(b.lon, b.lat);
  if (x < 0 || y < 0 || x > map.w || y > map.h) return null;
  return (
    <InkMap
      map={map}
      showPoor={false}
      markDelay={0.4}
      marks={[{ key: 'this', x, y, href, title: `${b.facilityCarried}, ${b.stateName}`, r: 7 }]}
      alt={`Map of ${b.stateName} with its ${formatNumber(map.mapped)} mapped bridges as dots and this bridge marked in red`}
    />
  );
}

function Questions({ faq }: { faq: [string, string][] }) {
  return (
    <dl className="m-0 grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
      {faq.map(([q, a]) => (
        <div key={q}>
          <dt className="font-cond text-[22px] font-bold leading-tight">{q}</dt>
          <dd className="m-0 mt-1.5 text-lg leading-normal text-ink-2">{a}</dd>
        </div>
      ))}
    </dl>
  );
}

function MinimalBridgePage({ bridge, state, id, countyName }: { bridge: RankingBridge; state: string; id: string; countyName: string | null }) {
  const st = state.toLowerCase();
  const href = `/bridge/${st}/${id}`;
  const filed = `${bridge.facilityCarried || 'Bridge'}${bridge.featuresIntersected ? ` over ${bridge.featuresIntersected}` : ''}`;
  const known = commonName(bridge.id);
  const name = known ?? filed;
  const breadcrumbItems = [
    { label: 'Home', href: '/' },
    { label: bridge.stateName, href: `/state/${st}` },
    ...(countyName ? [{ label: countyName }] : []),
    { label: known ?? (bridge.facilityCarried || 'Bridge') },
  ];
  const faq = bridgeFaq(bridge, countyName, known);
  return (
    <>
      <MinimalBridgePageJsonLd bridge={bridge} countyName={countyName} breadcrumbItems={breadcrumbItems} state={state} id={id} />
      <PageHead crumbs={breadcrumbItems} title={name} lede={<Lede b={bridge} countyName={countyName} filedAs={known ? `${filed}, record ${bridge.id.slice(bridge.id.indexOf('-') + 1).trim()}` : null} />}>
        {bridge.lengthFt ? (
          <BridgeElevation lengthFt={bridge.lengthFt} maxSpanFt={bridge.maxSpanFt ?? null} design={bridge.designTypeName} feature={bridge.featuresIntersected} name={name} />
        ) : null}
      </PageHead>

      <Band title="The record" lede={<p className="m-0">The main fields of this bridge&apos;s record. Full records, with element and load ratings, are published for bridges 500 feet and longer and for covered bridges.</p>}>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          <Rows
            title="Construction"
            rows={[
              ['Year built', bridge.yearBuilt],
              ['Material', bridge.materialName],
              ['Design', bridge.designTypeName],
            ]}
          />
          <Rows
            title="Size and use"
            rows={[
              ['Total length', ft(bridge.lengthFt)],
              ['Longest span', ft(bridge.maxSpanFt)],
              ['Vehicles a day', bridge.adt ? formatNumber(bridge.adt) : null],
              ['Lowest element rating', bridge.lowestRating != null ? `${bridge.lowestRating} of 9` : null],
              ['Condition', cap(bridge.conditionCategory)],
            ]}
          />
        </div>
      </Band>

      {bridge.lat != null && bridge.lon != null && (
        <Band title="Where it stands">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <SingleBridgeMap lat={bridge.lat} lon={bridge.lon} condition={bridge.conditionCategory} facilityCarried={bridge.facilityCarried} featuresIntersected={bridge.featuresIntersected} height={340} />
              <p className="m-0 text-[15px] text-ink-2">
                {bridge.lat.toFixed(5)}, {bridge.lon.toFixed(5)}
              </p>
            </div>
            <WhereItStands b={bridge} href={href} />
          </div>
        </Band>
      )}

      <Band title="Questions">
        <Questions faq={faq} />
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href={`/state/${st}`}>All {bridge.stateName} bridges</TextLink>
          <TextLink href={`/worst-bridges/${st}`}>Worst bridges in {bridge.stateName}</TextLink>
          <TextLink href="/bridges-near-me">Bridges near me</TextLink>
        </p>
      </Band>

      <TitleBlock drawing={name} sheet={bridge.id} scale="Length to scale" />
      <DataSourceFooter />
    </>
  );
}

export default async function BridgePage({ params }: { params: Promise<{ state: string; id: string }> }) {
  const { state, id } = await params;
  // One URL per bridge: /bridge/<state lower>/<STATE-id>. The same record also answered at
  // /bridge/oh/4805860 and /bridge/OH/..., each with a self canonical (duplicate pages).
  const ST = state.toUpperCase();
  let rawId = id;
  try {
    rawId = decodeURIComponent(id);
  } catch {}
  const prefixed = rawId.toUpperCase().startsWith(`${ST}-`) ? `${ST}-${rawId.slice(ST.length + 1)}` : `${ST}-${rawId}`;
  if ((prefixed !== rawId || state !== state.toLowerCase()) && (getBridge(ST, prefixed) || getMinimalBridge(ST, prefixed))) {
    permanentRedirect(`/bridge/${state.toLowerCase()}/${encodeURIComponent(prefixed)}`);
  }
  const bridge = getBridge(state.toUpperCase(), id);
  if (!bridge) {
    const minimalBridge = getMinimalBridge(state.toUpperCase(), id);
    if (minimalBridge) {
      const countyName = getCountyName(state, minimalBridge.countyFips);
      return <MinimalBridgePage bridge={minimalBridge} state={state} id={id} countyName={countyName} />;
    }
    // a bridge that left the inventory and was replaced points to its replacement
    const raw = decodeURIComponent(id);
    const target = getBridgeRedirect(raw.toUpperCase().startsWith(`${state.toUpperCase()}-`) ? raw : `${state.toUpperCase()}-${raw}`);
    if (target) permanentRedirect(`/bridge/${state.toLowerCase()}/${encodeURIComponent(target)}`);
    notFound();
  }

  const countyName = getCountyName(state, bridge.countyFips);
  const st = state.toLowerCase();
  const href = `/bridge/${st}/${id}`;
  const filed = `${bridge.facilityCarried || 'Bridge'}${bridge.featuresIntersected ? ` over ${bridge.featuresIntersected}` : ''}`;
  const known = commonName(bridge.id);
  const name = known ?? filed;
  const breadcrumbItems = [
    { label: 'Home', href: '/' },
    { label: bridge.stateName, href: `/state/${st}` },
    ...(countyName ? [{ label: countyName }] : []),
    { label: known ?? (bridge.facilityCarried || 'Bridge') },
  ];
  const faq = bridgeFaq(bridge, countyName, known);
  const r = (v: string | null) => (v != null && /^\d$/.test(v) ? Number(v) : null);
  const main = [
    { label: 'Deck', value: r(bridge.deckCondition) },
    { label: 'Superstructure', value: r(bridge.superstructureCondition) },
    { label: 'Substructure', value: r(bridge.substructureCondition) },
    ...(r(bridge.culvertCondition) != null ? [{ label: 'Culvert', value: r(bridge.culvertCondition) }] : []),
  ].filter((x) => x.value != null || x.label !== 'Culvert');
  const lowestVal = Math.min(...main.map((x) => x.value ?? 10));
  const ratingRows = [
    ...main.map((x) => ({ ...x, lowest: x.value === lowestVal && lowestVal < 10 })),
    ...(r(bridge.channelCondition) != null ? [{ label: 'Channel (not counted)', value: r(bridge.channelCondition) }] : []),
  ];
  const status = bridge.status ? STATUS[bridge.status] ?? bridge.status : null;

  return (
    <>
      <BridgePageJsonLd bridge={bridge} countyName={countyName} breadcrumbItems={breadcrumbItems} state={state} id={id} />
      <PageHead crumbs={breadcrumbItems} title={name} lede={<Lede b={bridge} countyName={countyName} filedAs={known ? `${filed}, record ${bridge.id.slice(bridge.id.indexOf('-') + 1).trim()}` : null} />}>
        {bridge.lengthFt ? (
          <BridgeElevation lengthFt={bridge.lengthFt} maxSpanFt={bridge.maxSpanFt} design={bridge.designTypeName} feature={bridge.featuresIntersected} name={name} />
        ) : null}
        {status && bridge.status !== 'A' && (
          <p className="m-0 border-l-4 border-pencil pl-3 text-lg font-semibold text-pencil">Status in the inventory: {status}.</p>
        )}
      </PageHead>

      <Band
        title="Inspection ratings"
        lede={
          <p className="m-0">
            Inspectors score each main element from 0 (failed) to 9 (excellent). The bridge takes its rating from the lowest of them: 7–9 good,
            5–6 fair, 4 or lower poor. The channel score is recorded but not counted.
          </p>
        }
      >
        <RatingRows rows={ratingRows} />
      </Band>

      <Band title="The record" lede={<p className="m-0">As filed in the 2025 National Bridge Inventory, structure number {bridge.structureNumber}.</p>}>
        <div className="grid grid-cols-1 gap-x-12 gap-y-10 md:grid-cols-2">
          <Rows
            title="Construction"
            rows={[
              ['Year built', bridge.yearBuilt],
              ['Year reconstructed', bridge.yearReconstructed],
              ['Material', bridge.materialName],
              ['Design', bridge.designTypeName],
              ['Owner', bridge.ownerName],
            ]}
          />
          <Rows
            title="Dimensions"
            rows={[
              ['Total length', bridge.lengthFt ? `${formatNumber(Math.round(bridge.lengthFt))} ft (${bridge.lengthM?.toFixed(1)} m)` : null],
              ['Longest span', bridge.maxSpanFt ? `${formatNumber(Math.round(bridge.maxSpanFt))} ft (${bridge.maxSpanM?.toFixed(1)} m)` : null],
              ['Deck width', ft(bridge.deckWidthFt)],
              ['Deck area', bridge.deckArea ? `${formatNumber(Math.round(bridge.deckArea))} sq m` : null],
              ['Lanes on / under', bridge.lanesOn != null ? `${bridge.lanesOn} / ${bridge.lanesUnder ?? 0}` : null],
            ]}
          />
          <Rows
            title="Traffic"
            rows={[
              ['Vehicles a day', bridge.adt ? `${formatNumber(bridge.adt)}${bridge.adtYear ? ` (${bridge.adtYear})` : ''}` : null],
              ['Trucks', bridge.truckPct != null ? `${bridge.truckPct}%` : null],
              ['Projected vehicles a day', bridge.futureAdt ? formatNumber(bridge.futureAdt) : null],
              ['Route', bridge.routePrefixName ? `${bridge.routePrefixName}${bridge.routeNumber && bridge.routeNumber !== '0' ? ` ${bridge.routeNumber}` : ''}` : null],
              ['Toll', bridge.toll ? 'Yes' : 'No'],
            ]}
          />
          <Rows
            title="Load and status"
            rows={[
              ['Operating rating', tons(bridge.operatingRating)],
              ['Inventory rating', tons(bridge.inventoryRating)],
              ['Status', status],
              ['Scour', scour(bridge.scourCritical)],
              ['Detour if closed', bridge.detourKm ? `${Math.round(bridge.detourKm * 0.621371)} mi (${bridge.detourKm} km)` : null],
              ['Historic register', bridge.historicalName],
            ]}
          />
        </div>
        <p className="m-0 text-[15px] text-ink-2">
          Operating rating is the heaviest load the bridge may carry on occasion; inventory rating is the load it can carry day after day. The
          inventory records both in metric tons.
        </p>
      </Band>

      {bridge.lat != null && bridge.lon != null && (
        <Band title="Where it stands">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <SingleBridgeMap lat={bridge.lat} lon={bridge.lon} condition={bridge.conditionCategory} facilityCarried={bridge.facilityCarried} featuresIntersected={bridge.featuresIntersected} height={340} />
              <p className="m-0 text-[15px] text-ink-2">
                {bridge.location ? `${bridge.location} · ` : ''}
                {bridge.lat.toFixed(5)}, {bridge.lon.toFixed(5)}
              </p>
            </div>
            <WhereItStands b={bridge} href={href} />
          </div>
        </Band>
      )}

      <Band title="Questions">
        <Questions faq={faq} />
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href={`/state/${st}`}>All {bridge.stateName} bridges</TextLink>
          <TextLink href={`/worst-bridges/${st}`}>Worst bridges in {bridge.stateName}</TextLink>
          <TextLink href="/bridges-near-me">Bridges near me</TextLink>
          <TextLink href="/methodology">How the ratings work</TextLink>
        </p>
      </Band>

      <TitleBlock drawing={name} sheet={bridge.structureNumber} scale="Length to scale" />
      <DataSourceFooter />
    </>
  );
}
