'use client';

import { useMemo, useState } from 'react';
import { bridgePath } from '@/lib/urls';
import s from '@/components/look/look.module.css';
import type { RecordRow } from '@/lib/record-rows';

const STEP = 100;

// A national list as a schedule: the first hundred in the page, the rest on request, with a search
// over all of them. Rows are arrays, so five hundred bridges weigh less than one photo.
export default function RecordList({ rows, valueLabel, stateNames, hideState = false }: { rows: RecordRow[]; valueLabel: string; stateNames: Record<string, string>; hideState?: boolean }) {
  const [q, setQ] = useState('');
  const [n, setN] = useState(STEP);
  const found = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const all = rows.map((r, i) => ({ r, no: i + 1 }));
    return words.length ? all.filter(({ r }) => words.every((w) => `${r[1]} ${r[2]} ${stateNames[r[0].slice(0, 2)] ?? ''} ${r[0]}`.toLowerCase().includes(w))) : all;
  }, [rows, q, stateNames]);
  return (
    <div className="flex flex-col gap-4">
      <label className="flex max-w-[560px] flex-col gap-1 text-[15px] text-ink-2">
        {hideState ? 'Road, water or bridge name' : 'Road, water, bridge name or state'}
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setN(STEP);
          }}
          className="min-h-[48px] border-2 border-ink bg-white px-3 text-[17px] text-ink"
        />
      </label>
      {q && (
        <p className="m-0 text-[17px] text-ink-2" aria-live="polite">
          {found.length.toLocaleString('en-US')} of {rows.length.toLocaleString('en-US')} match.
        </p>
      )}
      <div className="overflow-x-auto border-t-2 border-ink">
        <table className={`${s.table} ${s.schedule}`}>
          <thead>
            <tr>
              <th scope="col" className="w-8 sm:w-[6%]">No.</th>
              <th scope="col">Bridge</th>
              <th scope="col" className={`${s.r} w-20 sm:w-[16%]`}>{valueLabel}</th>
              {!hideState && <th scope="col" className={`${s.wide} w-[17%]`}>State</th>}
              <th scope="col" className={`${s.r} w-14 sm:w-[11%]`}>Lowest rating</th>
            </tr>
          </thead>
          <tbody>
            {found.slice(0, n).map(({ r, no }) => (
              <tr key={r[0]}>
                <td>{no}</td>
                <th scope="row">
                  <a href={bridgePath(r[0])}>{r[1]}</a>
                  {r[2] && <span className={s.under}>{r[2]}</span>}
                  {!hideState && <span className={`${s.under} ${s.narrow}`}>{stateNames[r[0].slice(0, 2)] ?? r[0].slice(0, 2)}</span>}
                </th>
                <td className={s.r}>{r[3]}</td>
                {!hideState && <td className={s.wide}>{stateNames[r[0].slice(0, 2)] ?? r[0].slice(0, 2)}</td>}
                <td className={r[4] != null && r[4] <= 4 ? `${s.r} ${s.bad}` : s.r}>{r[4] ?? '—'}</td>
              </tr>
            ))}
            {!found.length && (
              <tr>
                <td colSpan={5}>No bridge on this list matches.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {found.length > n && (
        <button type="button" onClick={() => setN(n + STEP)} className="min-h-[48px] self-start border-2 border-ink bg-white px-5 text-[17px] font-semibold hover:bg-[#f5f7f9]">
          Show {Math.min(STEP, found.length - n)} more of {found.length.toLocaleString('en-US')}
        </button>
      )}
    </div>
  );
}
