import s from '@/components/look/look.module.css';
import { formatNumber } from '@/lib/format';
import { bridgePath } from '@/lib/urls';
import { access, type Covered } from '@/lib/covered';

// Covered bridges as a schedule. Rows carry ids, so the map can lead to a bridge that has no record.
export default function CoveredTable({ rows, names, numbered = false, inState }: { rows: Covered[]; names: Record<string, string>; numbered?: boolean; /** the state whose page this is: its name is left out */ inState?: string }) {
  const where = (b: Covered) => {
    const others = b.states.filter((x) => x !== inState);
    return [b.countyName && (!inState || b.states[0] === inState) ? b.countyName : null, inState ? (others.length ? `shared with ${others.map((x) => names[x]).join(', ')}` : null) : b.states.map((x) => names[x]).join(' and ')].filter(Boolean).join(', ');
  };
  return (
    <div className="overflow-x-auto border-t-2 border-ink">
      <table className={`${s.table} ${s.schedule}`}>
        <thead>
          <tr>
            {numbered && <th scope="col" className="w-8 sm:w-[5%]">No.</th>}
            <th scope="col">Bridge</th>
            <th scope="col" className={`${s.wide} w-[25%]`}>Where</th>
            <th scope="col" className={`${s.r} w-14 sm:w-[9%]`}>Built</th>
            <th scope="col" className={`${s.r} ${s.wide} w-[10%]`}>Length</th>
            <th scope="col" className="w-16 sm:w-[9%]">Cars</th>
            <th scope="col" className="w-12 sm:w-[7%]">Map</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((b, i) => (
            <tr key={b.key} id={b.key} className="scroll-mt-24 target:bg-[#fff3c4]">
              {numbered && <td>{i + 1}</td>}
              <th scope="row">
                {b.ids[0] ? <a href={bridgePath(b.ids[0])}>{b.name}</a> : b.name}
                {b.over && <span className={s.under}>over {b.over}</span>}
                <span className={`${s.under} ${s.narrow}`}>{where(b)}</span>
              </th>
              <td className={s.wide}>{where(b)}</td>
              <td className={s.r}>{b.year ?? '—'}</td>
              <td className={`${s.r} ${s.wide}`}>{b.ft ? `${formatNumber(Math.round(b.ft))} ft` : '—'}</td>
              <td>{access(b)}</td>
              <td>
                {b.lat != null && (
                  <a href={`https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lon}`} target="_blank" rel="noopener nofollow" aria-label={`${b.name} on Google Maps`}>
                    Map
                  </a>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
