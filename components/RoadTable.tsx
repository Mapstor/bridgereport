import { formatNumber } from '@/lib/format';
import { bridgePath } from '@/lib/urls';
import type { RoadBridge } from '@/lib/roads';
import s from '@/components/look/look.module.css';

const COND = { good: 'Good', fair: 'Fair', poor: 'Poor' };
const len = (ft: number) => (ft >= 5280 ? `${(ft / 5280).toFixed(1)} mi` : `${formatNumber(Math.round(ft))} ft`);

export interface Stretch {
  key: string;
  title: string;
  /** "mile marker 107 to 77" */
  from: string;
}

// The road as a line down the left edge, one stop per bridge, with its mile marker.
export default function RoadTable({ rows, stretches, caption, mile, digits = 1 }: { rows: RoadBridge[]; stretches: Stretch[]; caption: string; mile: string; digits?: number }) {
  return (
    <div className="overflow-x-auto border-t-2 border-ink">
      <table className={`${s.table} ${s.schedule} ${s.ribbon} ${s.road}`} style={{ minWidth: 760 }}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-24 sm:w-[11%]">{mile}</th>
            <th scope="col">Bridge</th>
            <th scope="col" className={`${s.r} w-20 sm:w-[10%]`}>Length</th>
            <th scope="col" className={`${s.r} ${s.wide} w-[10%]`}>Built</th>
            <th scope="col" className={`${s.r} ${s.wide} w-[13%]`}>Vehicles a day</th>
            <th scope="col" className={`${s.wide} w-[11%]`}>Condition</th>
          </tr>
        </thead>
        {stretches.map((g) => {
          const part = rows.filter((b) => b.group === g.key);
          return (
            <tbody key={g.key}>
              <tr className={s.reach}>
                <th scope="rowgroup" colSpan={6}>
                  {g.title}
                  <span className="font-normal text-ink-3">
                    , {g.from}: {part.length} {part.length === 1 ? 'bridge' : 'bridges'}
                  </span>
                </th>
              </tr>
              {part.map((b) => (
                <tr key={b.id} className={b.cond === 'poor' ? s.stopBad : undefined}>
                  <td className="tabular-nums">{b.mile.toFixed(digits)}</td>
                  <th scope="row">
                    {b.page ? <a href={bridgePath(b.id)}>{b.call}</a> : b.call}
                    <span className={s.under}>
                      {[b.named && b.over && !b.title.includes(b.over.split(' ')[0]) ? `over ${b.over}` : null, b.register === 1 ? 'on the National Register' : null, /Movable/.test(b.design) ? 'drawbridge' : null].filter(Boolean).join(', ')}
                    </span>
                    <span className={`${s.under} ${s.narrow}`}>{[b.built === '—' ? null : `built ${b.built}`, b.cond && `rated ${b.cond}`, b.closed && 'closed'].filter(Boolean).join(', ')}</span>
                  </th>
                  <td className={s.r}>{len(b.lengthFt)}</td>
                  <td className={`${s.r} ${s.wide}`}>{b.built}</td>
                  <td className={`${s.r} ${s.wide}`}>{b.adt ? formatNumber(b.adt) : '—'}</td>
                  <td className={`${s.wide} ${b.cond === 'poor' ? s.bad : ''}`}>{[b.cond && COND[b.cond], b.closed && 'closed'].filter(Boolean).join(', ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}
