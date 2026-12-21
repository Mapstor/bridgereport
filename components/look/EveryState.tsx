import { bridgePath } from '@/lib/urls';
import s from './look.module.css';

export interface StateRow {
  name: string;
  href: string;
  /** the bridge: its record id, or an outside address for one the inventory does not hold */
  id: string;
  title: string;
  under?: string;
  value: string;
  extra?: string;
}

// One bridge per state, for "oldest bridge in Ohio" and the like
export default function EveryState({ rows, bridge, value, extra }: { rows: StateRow[]; bridge: string; value: string; extra?: string }) {
  return (
    <div className="overflow-x-auto border-t-2 border-ink">
      <table className={`${s.table} ${s.schedule}`}>
        <thead>
          <tr>
            <th scope="col" className={extra ? 'w-[30%] sm:w-[19%]' : 'w-[30%] sm:w-[24%]'}>State</th>
            <th scope="col">{bridge}</th>
            <th scope="col" className={`${s.r} w-[22%] sm:w-[15%]`}>{value}</th>
            {extra && <th scope="col" className={`${s.r} ${s.wide} w-[18%]`}>{extra}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.name}>
              <th scope="row">
                <a href={x.href}>{x.name}</a>
              </th>
              <td>
                {x.id ? <a href={x.id.startsWith('http') ? x.id : bridgePath(x.id)}>{x.title}</a> : x.title}
                {x.under && <span className={s.under}>{x.under}</span>}
              </td>
              <td className={s.r}>{x.value}</td>
              {extra && <td className={`${s.r} ${s.wide}`}>{x.extra ?? '—'}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
