import Link from '@/components/Link';
import s from './look.module.css';

export interface ScaleRow {
  rank: number;
  name: string;
  state: string;
  miles: number;
  feet: number;
  href: string;
  note?: string;
}

// Crossings drawn to one scale: a deck bar with pier ticks, width = value / max.
// mark: the row in red by its address; without it the first one is. A rank of 0 prints none.
export default function ToScaleRows({ rows, feetOnly = false, unit, mark }: { rows: ScaleRow[]; feetOnly?: boolean; unit?: string; mark?: string }) {
  const max = Math.max(...rows.map((r) => r.miles));
  return (
    <div>
      {rows.map((r, i) => {
        const color = (mark ? r.href === mark : i === 0) ? '#c62828' : '#17212b';
        return (
          <div key={r.href} className="flex flex-col gap-1.5 border-b border-rule py-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <div className="font-cond text-[22px] font-semibold">
                {r.rank ? `${r.rank}. ` : ''}
                {r.href === mark ? (
                  <span className="text-pencil">{r.name}</span>
                ) : (
                  <Link href={r.href} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                    {r.name}
                  </Link>
                )}{' '}
                <span className="font-sans text-base font-normal text-ink-3">
                  {r.state}
                  {r.note ? ` · ${r.note}` : ''}
                </span>
              </div>
              <div className="font-cond text-[22px] font-bold tabular-nums" style={{ color }}>
                {unit ? `${Math.round(r.feet).toLocaleString('en-US')} ${unit}` : `${feetOnly ? '' : `${r.miles.toFixed(1)} mi · `}${Math.round(r.feet).toLocaleString('en-US')} ft`}
              </div>
            </div>
            <div className={s.deck} style={{ width: `${((r.miles / max) * 100).toFixed(1)}%` }} aria-hidden="true">
              <div style={{ height: 3, background: color }} />
              <div style={{ height: 10, background: `repeating-linear-gradient(90deg,${color} 0 1px,transparent 1px 7px)` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
