'use client';

import { useMemo, useState } from 'react';
import s from '@/components/look/look.module.css';

/** [two letters, name, bridges, bridges per 10,000 people, % poor, % good, average year built, average vehicles a day] */
export type StateLine = [string, string, number, number | null, number, number, number, number];

const COLS: { at: number; label: string; fmt: (v: number) => string; wide?: boolean }[] = [
  { at: 2, label: 'Bridges', fmt: (v) => v.toLocaleString('en-US') },
  { at: 3, label: 'Per 10,000 people', fmt: (v) => v.toFixed(1), wide: true },
  { at: 4, label: 'Rated poor', fmt: (v) => `${v.toFixed(1)}%` },
  { at: 5, label: 'Rated good', fmt: (v) => `${v.toFixed(1)}%`, wide: true },
  { at: 6, label: 'Average year built', fmt: (v) => String(v), wide: true },
  { at: 7, label: 'Vehicles a day, average', fmt: (v) => v.toLocaleString('en-US'), wide: true },
];

// Every state with its counts, most bridges first; a column heading sorts by that column.
export default function StatesTable({ rows, poor }: { rows: StateLine[]; poor: number }) {
  const [by, setBy] = useState(2);
  const [up, setUp] = useState(false);
  const sorted = useMemo(() => {
    const v = (r: StateLine) => r[by] ?? (up ? Infinity : -Infinity);
    return [...rows].sort((a, b) => (by === 1 ? String(a[1]).localeCompare(String(b[1])) * (up ? 1 : -1) : ((v(a) as number) - (v(b) as number)) * (up ? 1 : -1)));
  }, [rows, by, up]);
  const pick = (at: number) => {
    setUp(at === by ? !up : at === 1);
    setBy(at);
  };
  const head = (at: number, label: string) => (
    <button type="button" onClick={() => pick(at)} className="cursor-pointer border-0 bg-transparent p-0 text-inherit underline decoration-1 underline-offset-2 hover:text-pencil" style={{ font: 'inherit', textAlign: 'inherit' }}>
      {label}
      {by === at ? (up ? ' ▲' : ' ▼') : ''}
    </button>
  );
  const sort = (at: number) => (by === at ? (up ? 'ascending' : 'descending') : undefined) as 'ascending' | 'descending' | undefined;
  return (
    <div className="overflow-x-auto border-t-2 border-ink">
      <table className={`${s.table} ${s.schedule}`}>
        <thead>
          <tr>
            <th scope="col" className="w-8 sm:w-[5%]">No.</th>
            <th scope="col" aria-sort={sort(1)}>{head(1, 'State')}</th>
            {COLS.map((c) => (
              <th key={c.at} scope="col" aria-sort={sort(c.at)} className={`${s.r} ${c.wide ? s.wide : ''}`}>
                {head(c.at, c.label)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r, i) => (
            <tr key={r[0]}>
              <td>{i + 1}</td>
              <th scope="row">
                <a href={`/state/${r[0].toLowerCase()}`}>{r[1]}</a>
              </th>
              {COLS.map((c) => (
                <td key={c.at} className={`${s.r} ${c.wide ? s.wide : ''} ${c.at === 4 && r[4] > poor ? s.bad : ''}`}>
                  {r[c.at] == null ? '—' : c.fmt(r[c.at] as number)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
