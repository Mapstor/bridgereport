import { formatNumber } from '@/lib/format';
import { bridgePath } from '@/lib/urls';
import type { Reach, RiverCrossing } from '@/lib/rivers';
import s from '@/components/look/look.module.css';

const COND = { good: 'Good', fair: 'Fair', poor: 'Poor' };
/** the filed road, unless it is the name again, cut short: "Ambridge-Aliq Bridge" */
const road = (b: RiverCrossing) => {
  const big = (t: string) => (t.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !/^(bridge|memorial|street|avenue|road)$/.test(w));
  const own = big(b.title);
  return b.named && !b.title.includes(b.road) && !big(b.road).some((w) => own.some((o) => o.startsWith(w.slice(0, 5)))) ? b.road : null;
};
const len = (ft: number) => (ft >= 5280 ? `${(ft / 5280).toFixed(1)} mi` : `${formatNumber(Math.round(ft))} ft`);

export function BridgeName({ b }: { b: RiverCrossing }) {
  return b.page ? <a href={bridgePath(b.id)}>{b.named ? b.title : b.road}</a> : <>{b.named ? b.title : b.road}</>;
}

// The river as a line down the left edge, one stop per bridge, cut where it changes banks.
export default function RiverTable({ reaches, names, river }: { reaches: Reach[]; names: Record<string, string>; river: string }) {
  const label = (st: string[]) => st.map((x) => (x === 'DC' ? 'Washington, D.C.' : names[x] ?? x)).join(' and ');
  return (
    <div className="overflow-x-auto border-t-2 border-ink">
      <table className={`${s.table} ${s.schedule} ${s.ribbon}`} style={{ minWidth: 760 }}>
        <caption className="sr-only">{`Road bridges over the ${river} in order from source to mouth`}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-14 sm:w-[8%]">No.</th>
            <th scope="col">Bridge</th>
            <th scope="col" className={`${s.r} w-20 sm:w-[10%]`}>Length</th>
            <th scope="col" className={`${s.r} ${s.wide} w-[9%]`}>Built</th>
            <th scope="col" className={`${s.r} ${s.wide} w-[13%]`}>Vehicles a day</th>
            <th scope="col" className={`${s.wide} w-[10%]`}>Condition</th>
          </tr>
        </thead>
        {reaches.map((g, i) => (
          <tbody key={`${g.states.join()}${i}`}>
            <tr className={s.reach}>
              <th scope="rowgroup" colSpan={6}>
                {label(g.states)}
                <span className="font-normal text-ink-3">
                  , {g.rows.length} {g.rows.length === 1 ? 'bridge' : 'bridges'}
                </span>
              </th>
            </tr>
            {g.rows.map((b) => (
              <tr key={b.id} id={`no-${b.no}`} className={b.cond === 'poor' ? s.stopBad : undefined}>
                <td>{b.no}</td>
                <th scope="row">
                  <BridgeName b={b} />
                  <span className={s.under}>{[road(b), b.where].filter(Boolean).join(', ')}</span>
                  <span className={`${s.under} ${s.narrow}`}>{[b.built === '—' ? null : `built ${b.built}`, b.cond && `rated ${b.cond}`, b.closed && 'closed'].filter(Boolean).join(', ')}</span>
                </th>
                <td className={s.r}>{len(b.lengthFt)}</td>
                <td className={`${s.r} ${s.wide}`}>{b.built}</td>
                <td className={`${s.r} ${s.wide}`}>{b.adt ? formatNumber(b.adt) : '—'}</td>
                <td className={`${s.wide} ${b.cond === 'poor' ? s.bad : ''}`}>{[b.cond && COND[b.cond], b.closed && 'closed'].filter(Boolean).join(', ') || '—'}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
