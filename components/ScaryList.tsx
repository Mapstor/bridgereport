'use client';

import { useState } from 'react';
import Link from './Link';

// The ranking of /scariest-bridges, ordered by what the reader picks. Every bridge is drawn at one
// scale: length across, height ten times enlarged; the slopes are schematic. The red dots cross at
// one speed, so a long bridge takes its time.

export interface ScaryRow {
  key: string;
  name: string;
  href: string;
  where: string;
  ft: number;
  miles: number;
  lanes: number;
  lane: number;
  /** the approaches stand on high ground: no climb to draw */
  level: boolean;
  all: number;
  tight: number;
  rating: number | null;
  poor: boolean;
}

type Mode = 'all' | 'high' | 'long' | 'tight';
const MODES: [Mode, string, (r: ScaryRow) => number][] = [
  ['all', 'All four together', (r) => r.all],
  ['high', 'Height', (r) => r.ft],
  ['long', 'Time over water', (r) => r.miles],
  ['tight', 'Few, narrow lanes', (r) => r.tight],
];

const W = 860;
const MILE = 101;
const FT = 0.2;
const BASE = 54;
const n1 = (v: number) => Math.round(v * 10) / 10;

/** the line of the road, from one shore to the other */
function road(r: ScaryRow): { d: string; end: number; cut: boolean } {
  const cut = r.miles * MILE > W;
  const end = Math.min(W, r.miles * MILE);
  const top = n1(BASE - r.ft * FT);
  if (r.level) return { d: `M0,${top}H${n1(end)}`, end, cut };
  const low = BASE - 4;
  const mid = end / 2;
  const flat = Math.min(6, end * 0.08);
  const run = Math.min(mid - flat, 88);
  const [a, b, c, d] = [mid - flat - run, mid - flat, mid + flat, mid + flat + run].map(n1);
  const h = n1(run / 2);
  return { d: `M0,${low}H${a}C${n1(a + h)},${low} ${n1(b - h)},${top} ${b},${top}H${c}C${n1(c + h)},${top} ${n1(d - h)},${low} ${d},${low}H${n1(end)}`, end, cut };
}

function Drawing({ r, i }: { r: ScaryRow; i: number }) {
  const { d, end, cut } = road(r);
  const top = BASE - r.ft * FT;
  const secs = n1(Math.max(0.6, (end / MILE) * 2.6));
  return (
    <svg viewBox={`0 0 ${W} 64`} aria-hidden="true" className="block h-auto w-full overflow-visible">
      <rect x="0" y={BASE} width={n1(end)} height="8" fill="#cfdde8" />
      {r.level && <path d={`M0,${n1(top)}V62H-26V${n1(top)}ZM${n1(end)},${n1(top)}V62h26V${n1(top)}Z`} fill="#e3e8ee" />}
      <path d={d} fill="none" stroke="#17212b" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      <path d={`M${n1(end / 2)},${n1(top + 3)}V${BASE}`} stroke="#c62828" strokeWidth="1.5" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
      {cut && <path d={`M${W - 34},34l-8,30M${W - 24},34l-8,30`} stroke="#17212b" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
      {i < 10 && (
        <circle r="6" fill="#c62828" className="motion-reduce:hidden">
          <animateMotion dur={`${secs * 2}s`} repeatCount="indefinite" path={d} keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" />
        </circle>
      )}
    </svg>
  );
}

export default function ScaryList({ rows }: { rows: ScaryRow[] }) {
  const [mode, setMode] = useState<Mode>('all');
  const by = MODES.find(([k]) => k === mode)![2];
  const sorted = [...rows].sort((a, b) => by(b) - by(a) || b.all - a.all);
  const on = (k: Mode) => (mode === k ? 'font-bold text-pencil' : 'font-semibold text-ink');
  return (
    <div>
      <div role="group" aria-label="Rank by" className="mb-2 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[17px] text-ink-2">Rank by</span>
        {MODES.map(([k, label]) => (
          <button
            key={k}
            type="button"
            aria-pressed={mode === k}
            onClick={() => setMode(k)}
            className={`min-h-[44px] border-2 border-ink px-4 text-[17px] font-medium ${mode === k ? 'bg-ink text-white' : 'bg-white hover:border-pencil'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <ol className="m-0 list-none p-0" aria-live="off">
        {sorted.map((r, i) => (
          <li key={r.key} className="grid grid-cols-[38px_minmax(0,1fr)] gap-x-3 gap-y-1 border-b border-rule py-3.5 md:grid-cols-[46px_minmax(0,250px)_minmax(0,1fr)] md:gap-x-5">
            <span className="font-cond text-[28px] font-bold leading-none md:pt-1">{i + 1}</span>
            <span className="min-w-0">
              <Link href={r.href} className="text-[18px] font-semibold leading-snug underline decoration-1 underline-offset-2 hover:text-pencil">{r.name}</Link>
              <span className="block text-[15px] text-ink-2">{r.where}</span>
            </span>
            <span className="col-span-2 block min-w-0 md:col-span-1">
              <Drawing r={r} i={i} />
              <span className="mt-1 flex flex-wrap gap-x-5 gap-y-0.5 text-[16px] tabular-nums text-ink-2">
                <span><b className={on('high')}>{Math.round(r.ft)} ft</b> up</span>
                <span><b className={on('long')}>{r.miles.toFixed(1)}</b> {r.miles.toFixed(1) === '1.0' ? 'mile' : 'miles'}</span>
                <span><b className={on('tight')}>{r.lanes} lanes</b>, {Math.round(r.lane)} ft of road each</span>
                <span><b className={on('all')}>{Math.round(r.all)}</b> points</span>
                {r.rating != null && <span>rated {r.rating}{r.poor ? ', poor' : ''}</span>}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
