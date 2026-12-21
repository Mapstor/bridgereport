'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from '@/components/Link';
import look from '@/components/look/look.module.css';
import { formatNumber } from '@/lib/format';
import { bridgePath } from '@/lib/urls';
import type { CityRow } from '@/lib/city-rows';

type Key = 'rating' | 'built' | 'length' | 'adt' | 'road';
const COL: Record<Key, number> = { road: 2, built: 5, rating: 6, adt: 7, length: 8 };

// Every bridge of a city. The page carries the first rows; sorting or "Show all" fetches the rest,
// so a sort always covers the whole city.
export default function CityBridgeTable({ rows, total, state, slug }: { rows: CityRow[]; total: number; state: string; slug: string }) {
  const [all, setAll] = useState<CityRow[] | null>(rows.length >= total ? rows : null);
  const [open, setOpen] = useState(rows.length >= total);
  const [sort, setSort] = useState<{ key: Key; down: boolean }>({ key: 'rating', down: false });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const router = useRouter();

  const load = async (): Promise<boolean> => {
    if (all) return true;
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch(`/api/cities/${state.toLowerCase()}/${slug}/bridges`);
      if (!res.ok) throw new Error(String(res.status));
      setAll(((await res.json()) as { rows: CityRow[] }).rows);
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const by = async (key: Key) => {
    const down = sort.key === key ? !sort.down : key === 'length' || key === 'adt';
    if (await load()) setSort({ key, down });
  };

  const shown = useMemo(() => {
    const src = all ?? rows;
    const i = COL[sort.key];
    const sorted = [...src].sort((a, b) => {
      const x = a[i];
      const y = b[i];
      if (x == null) return 1;
      if (y == null) return -1;
      const d = typeof x === 'string' ? x.localeCompare(y as string) : (x as number) - (y as number);
      return sort.down ? -d : d;
    });
    return open ? sorted : sorted.slice(0, rows.length);
  }, [all, rows, sort, open]);

  const head = (key: Key, label: string, width: string, right = true) => (
    <th scope="col" style={{ width, textAlign: right ? 'right' : 'left' }} aria-sort={sort.key === key ? (sort.down ? 'descending' : 'ascending') : undefined}>
      <button type="button" onClick={() => by(key)} className={`font-cond text-[17px] font-bold underline decoration-1 underline-offset-2 hover:text-pencil ${sort.key === key ? 'text-pencil' : ''}`}>
        {label}
      </button>
    </th>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto border-t-2 border-ink">
        <table className={`${look.table} ${look.h3} ${look.h4}`} style={{ minWidth: 760 }}>
          <thead>
            <tr>
              {head('road', 'Bridge', '50%', false)}
              {head('rating', 'Rating', '12%')}
              {head('built', 'Built', '11%')}
              {head('length', 'Length', '12%')}
              {head('adt', 'Vehicles a day', '15%')}
            </tr>
          </thead>
          <tbody>
            {shown.map(([id, name, road, over, place, built, rating, adt, length, page]) => {
              const text = (
                <>
                  {name ?? road}
                  {!name && over && <span className="font-normal text-ink-2"> over {over}</span>}
                </>
              );
              return (
                <tr
                  key={id}
                  className={page ? 'cursor-pointer hover:bg-[#f5f7f9]' : undefined}
                  onClick={page ? (e) => { if (!(e.target as HTMLElement).closest('a')) router.push(bridgePath(id)); } : undefined}
                >
                  <th scope="row" style={{ fontWeight: 600 }}>
                    {page ? <Link href={bridgePath(id)} className="underline decoration-1 underline-offset-2 hover:text-pencil">{text}</Link> : text}
                    {(name || place) && <span className="block text-[14px] font-normal text-ink-3">{name ? `${road}${over ? ` over ${over}` : ''}` : place}</span>}
                  </th>
                  <td style={{ textAlign: 'right', color: rating != null && rating <= 4 ? '#c62828' : undefined, fontWeight: rating != null && rating <= 4 ? 700 : undefined }}>{rating ?? '—'}</td>
                  <td style={{ textAlign: 'right' }}>{built ?? '—'}</td>
                  <td style={{ textAlign: 'right' }}>{length ? `${formatNumber(length)} ft` : '—'}</td>
                  <td style={{ textAlign: 'right' }}>{adt ? formatNumber(adt) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!open && (
        <p className="m-0 flex flex-wrap items-center gap-x-5 gap-y-2 text-[17px]">
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              if (await load()) setOpen(true);
            }}
            className="border-2 border-ink bg-white px-4 py-2 font-cond text-lg font-bold hover:border-pencil hover:text-pencil"
          >
            {busy ? 'Loading…' : `Show all ${formatNumber(total)} bridges`}
          </button>
          <span className="text-ink-2">{failed ? 'The list did not load. Try again.' : `The ${formatNumber(rows.length)} lowest-rated are shown.`}</span>
        </p>
      )}
    </div>
  );
}
