import Link from '@/components/Link';
import { formatNumber } from '@/lib/data';
import type { BridgeRecord } from '@/lib/records';
import { commonName } from '@/lib/names';
import { label, labels, underName } from '@/lib/labels';
import { bridgePath } from '@/lib/urls';
import { getInkMap } from '@/lib/inkmap';
import InkMap from '@/components/look/InkMap';
import { monthYear } from '@/lib/bridge-text';
import { Band, tableClass, hide, TextLink } from '@/components/look/Sheet';

// Parts that a record page (/bridge) and the page of a famous bridge share.

export function scour(code: string | null | undefined) {
  if (!code) return null;
  if (code === 'N') return 'Not over a waterway';
  if (code === 'U') return 'Unknown foundation';
  if (code === 'T') return 'Tidal, not evaluated';
  if (code === '6') return 'Scour not yet evaluated';
  const n = Number(code);
  if (Number.isFinite(n)) return n <= 3 ? `Scour critical (code ${code})` : `Not scour critical (code ${code})`;
  return code;
}

export const both = (f: number | null, m: number | null) => (f ? `${formatNumber(Math.round(f))} ft (${m?.toFixed(1)} m)` : null);
export const tons = (t: number | null | undefined) => (t != null ? `${t.toFixed(1)} metric tons (${(t * 1.10231).toFixed(1)} US tons)` : null);

export function Rows({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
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

/** a bridge on a state line, as each of the two states files it */
export function TwoStates({ a, b }: { a: BridgeRecord; b: BridgeRecord }) {
  const [x, y] = [a.lowestRating, b.lowestRating];
  const ft = (r: BridgeRecord) => (r.lengthFt ? `${formatNumber(Math.round(r.lengthFt))} ft` : 'not filed');
  const rows: [string, (r: BridgeRecord) => string][] = [
    ['Length', ft],
    ['Built', (r) => (r.yearBuilt ? `${r.yearBuilt}${r.yearReconstructed ? `, rebuilt ${r.yearReconstructed}` : ''}` : 'not filed')],
    ['Vehicles a day', (r) => (r.adt ? `${formatNumber(r.adt)}${r.adtYear ? ` (${r.adtYear})` : ''}` : 'not filed')],
    ['Lowest score', (r) => (r.lowestRating != null ? `${r.lowestRating} of 9, ${r.conditionCategory}` : 'not rated')],
    ['Last inspection', (r) => monthYear(r.inspect) ?? 'not filed'],
  ];
  return (
    <Band
      title="One bridge, two states"
      lede={
        <p className="m-0">
          {a.stateName} and {b.stateName} each have it in their books.{' '}
          {x != null && y != null ? (x === y ? `Both give its lowest part ${x} of 9.` : `They score it differently: ${a.stateName} has its lowest part at ${x} of 9, ${b.stateName} at ${y}.`) : ''}
        </p>
      }
    >
      <div className="overflow-x-auto border-t-2 border-ink">
        <table className={tableClass}>
          <thead>
            <tr>
              <th scope="col" style={{ width: '34%' }}>As filed by</th>
              <th scope="col" style={{ width: '33%' }}>{a.stateName}, this record</th>
              <th scope="col"><TextLink href={bridgePath(b.id)}>{b.stateName}</TextLink></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([k, say]) => (
              <tr key={k}>
                <th scope="row" style={{ fontWeight: 400, color: '#3b4652' }}>{k}</th>
                <td style={{ fontWeight: 600 }}>{say(a)}</td>
                <td style={{ fontWeight: 600 }}>{say(b)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Band>
  );
}

/** the bridge on the dot map of its state */
export function StateSpot({ b, name, href }: { b: BridgeRecord; name: string; href?: string }) {
  const map = getInkMap(b.state);
  if (!map || b.lat == null || b.lon == null) return null;
  const [x, y] = map.project(b.lon, b.lat);
  if (x < 0 || y < 0 || x > map.w || y > map.h) return null;
  return (
    <InkMap
      map={map}
      showPoor={false}
      markDelay={0.4}
      marks={[{ key: 'this', x, y, href: href ?? bridgePath(b.id), title: `${name}, ${b.stateName}`, r: 7 }]}
      alt={`Map of ${b.stateName} with its ${formatNumber(map.mapped)} mapped bridges as dots and this bridge marked in red`}
    />
  );
}

const underOf = (o: { id: string; facilityCarried: string | null; featuresIntersected: string | null }, name: string) => {
  const { road, over } = labels(o.id, o.facilityCarried, o.featuresIntersected);
  return underName(name, road, over);
};

/** the closest bridges with a record page */
export function NearbyTable({ near }: { near: { bridge: BridgeRecord; miles: number }[] }) {
  return (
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
  );
}
