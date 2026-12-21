import s from '@/components/look/look.module.css';
import { formatNumber } from '@/lib/format';
import { bridgePath } from '@/lib/urls';
import type { Crossing } from '@/lib/state-lists';

type Col = 'length' | 'span' | 'built' | 'adt' | 'rating' | 'where' | 'state';

// Bridges as a schedule: one row per crossing, its name first and the filed road under it.
export default function CrossingTable({ rows, cols, from = 1, stateNames }: { rows: Crossing[]; cols: Col[]; from?: number; stateNames?: Record<string, string> }) {
  const has = (c: Col) => cols.includes(c);
  const statesOf = (b: Crossing) => [...new Set(b.ids.map((id) => id.slice(0, 2)))].map((st) => stateNames?.[st] ?? st).join(', ');
  return (
    <div className="overflow-x-auto border-t-2 border-ink">
      <table className={`${s.table} ${s.schedule} ${[4, 5, 6, 7, 8, 9].map((n) => s[`h${n}`]).join(' ')}`} style={{ minWidth: 320 + cols.length * 88 }}>
        <thead>
          <tr>
            <th scope="col" style={{ width: '4%' }}>No.</th>
            <th scope="col">Bridge</th>
            {has('length') && <th scope="col" className={s.r} style={{ width: '11%' }}>Length</th>}
            {has('where') && <th scope="col" style={{ width: '16%' }}>Where</th>}
            {has('state') && <th scope="col" style={{ width: '13%' }}>State</th>}
            {has('span') && <th scope="col" className={s.r} style={{ width: '9%' }}>Longest span</th>}
            {has('built') && <th scope="col" className={s.r} style={{ width: '9%' }}>Built</th>}
            {has('adt') && <th scope="col" className={s.r} style={{ width: '10%' }}>Vehicles a day</th>}
            {has('rating') && <th scope="col" className={s.r} style={{ width: '8%' }}>Lowest rating</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((b, i) => (
            <tr key={b.id}>
              <td>{from + i}</td>
              <th scope="row">
                <a href={bridgePath(b.id)}>{b.title}</a>
                {b.under && <span className={s.under}>{b.under}</span>}
                <span className={`${s.under} ${s.narrow}`}>{[has('state') ? statesOf(b) : b.where, b.built === '—' ? null : `built ${b.built}`].filter(Boolean).join(', ')}</span>
              </th>
              {has('length') && (
                <td className={s.r}>
                  {formatNumber(Math.round(b.lengthFt))} ft
                  {b.lengthFt >= 2640 && <span className={s.under}>{(b.lengthFt / 5280).toFixed(1)} mi</span>}
                </td>
              )}
              {has('where') && <td>{b.where ?? '—'}</td>}
              {has('state') && <td>{statesOf(b)}</td>}
              {has('span') && <td className={s.r}>{b.maxSpanFt ? `${formatNumber(Math.round(b.maxSpanFt))} ft` : '—'}</td>}
              {has('built') && <td className={s.r}>{b.built}</td>}
              {has('adt') && <td className={s.r}>{b.adt ? formatNumber(b.adt) : '—'}</td>}
              {has('rating') && <td className={b.rating != null && b.rating <= 4 ? `${s.r} ${s.bad}` : s.r}>{b.rating ?? '—'}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
