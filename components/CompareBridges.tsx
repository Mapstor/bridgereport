'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import EmbedBox from './EmbedBox';
import Link from './Link';
import { compare, lines, type Side } from '@/lib/compare';
import { SITE } from '@/lib/urls';
import FreeToUse from './look/FreeToUse';
import PairSheet, { dashed, fit, measures, remeasured, type Sheet } from './look/PairSheet';
import d from './look/look.module.css';

// Two bridges on one sheet: the first in ink, the second in red pencil over it, both at one scale.
// Picking another one stretches the drawing from the old bridge to the new. What the server draws
// (the pair the page opens with) stays readable without script.

const INK = '#17212b';
const RED = '#c62828';
const COND = "var(--font-barlow-cond), 'Barlow Condensed', sans-serif";
const r = (v: number) => Math.round(v * 10) / 10;
const n = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 1 });
const still = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** numbers on their way from one drawing to the next */
function useTween(to: number[], key: string, ms = 1000): [number[], number] {
  const [now, setNow] = useState(to);
  const [t, setT] = useState(1);
  const cur = useRef(to);
  const shown = useRef(key);
  const goal = useRef(to);
  goal.current = to;
  useEffect(() => {
    if (shown.current === key) return;
    shown.current = key;
    const from = cur.current;
    const end = goal.current;
    if (still()) {
      cur.current = end;
      setNow(end);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (time: number) => {
      const p = Math.min(1, Math.max(0, (time - start) / ms));
      const e = 1 - Math.pow(1 - p, 3);
      cur.current = end.map((v, i) => from[i] + (v - from[i]) * e);
      setNow(cur.current);
      setT(p);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [key, ms]);
  return [now, t];
}

function Overlay(p: Sheet) {
  const { a, b } = p;
  const { ga, gb, scale } = fit(p);
  const [[k]] = useTween([scale], `${a.slug} ${b.slug}`);
  const [va, ta] = useTween(measures(ga), a.slug);
  const [vb, tb] = useTween(measures(gb), b.slug);
  return <PairSheet {...p} live={{ k, a: remeasured(ga, va), b: remeasured(gb, vb), ta, tb }} />;
}

/** the whole length of both, a car on each at the same speed */
function Ends({ a, b, W, fs }: { a: Side; b: Side; W: number; fs: number }) {
  const max = Math.max(a.ft, b.ft);
  const [[wa, wb]] = useTween([a.ft / max, b.ft / max], `${a.slug} ${b.slug}`);
  const car = Math.max(16, W * 0.02);
  const line = (s: Side, w: number, color: string, y: number) => {
    const end = Math.max(car, w * (W - 2));
    const secs = r(1 + (s.ft / max) * 9);
    return (
      <g key={s.slug + color}>
        <text x="0" y={y - fs * 1.35} fontFamily={COND} fontWeight="700" fontSize={r(fs * 1.35)} fill={color}>
          {s.name}: {s.miles || s.ft >= 5280 ? `${n(Math.round(s.ft / 528) / 10)} miles` : `${n(s.ft)} ft`}
        </text>
        <path d={`M0,${y}H${r(end)}`} stroke={color} strokeWidth="5" />
        <path d={`M2,${y}v9M${r(end - 2)},${y}v9`} stroke={color} strokeWidth="4" />
        <g className="motion-reduce:hidden" key={`${s.slug} ${secs}`}>
          <g transform={`translate(${-car},${y - 2.5}) scale(${(car / 38).toFixed(3)})`}>
            <path d="M0,-3h38v-7l-6,-1l-6,-6h-12l-6,6l-8,1z" fill={color} />
            <circle cx="9" cy="-3" r="3.6" fill={color} stroke="#fff" strokeWidth="1.2" />
            <circle cx="29" cy="-3" r="3.6" fill={color} stroke="#fff" strokeWidth="1.2" />
          </g>
          <animateTransform attributeName="transform" type="translate" from="0 0" to={`${r(end + car)} 0`} dur={`${secs}s`} repeatCount="indefinite" />
        </g>
      </g>
    );
  };
  return (
    <svg viewBox={`0 0 ${W} ${r(fs * 8.4)}`} aria-hidden="true" className="block h-auto w-full overflow-hidden">
      {line(a, wa, INK, r(fs * 3))}
      {line(b, wb, RED, r(fs * 7.4))}
    </svg>
  );
}

function Pick({ label, sides, value, other, color, on }: { label: string; sides: Side[]; value: string; other: string; color: string; on: (v: string) => void }) {
  const sorted = useMemo(() => [...sides].sort((x, y) => x.name.localeCompare(y.name, 'en')), [sides]);
  return (
    <label className="grid min-w-0 gap-1.5 text-[16px] text-ink-2">
      <span className="flex items-center gap-2"><i aria-hidden="true" className="inline-block h-[5px] w-7" style={{ background: color }} />{label}</span>
      <select value={value} onChange={(e) => on(e.target.value)} className="min-h-[52px] w-full min-w-0 rounded-none border-2 bg-white px-3 font-cond text-[21px] font-bold text-ink md:text-[24px]" style={{ borderColor: color }}>
        {sorted.map((s) => <option key={s.slug} value={s.slug} disabled={s.slug === other}>{s.name}</option>)}
      </select>
    </label>
  );
}

const told = (a: Side, b: Side, story: string) => `${a.name} and ${b.name} drawn over each other at one scale. ${story}`;

/** the tool as a card on another site: two lists, the drawing, one sentence and the way here */
export function CompareCard({ sides, first }: { sides: Side[]; first: [string, string] }) {
  const [pick, setPick] = useState<[string, string]>(first);
  const [a, b] = pick.map((x) => sides.find((s) => s.slug === x)!);
  const story = compare(a, b, ['length']);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const [x, y] = [q.get('a'), q.get('b')];
    if (x && y && x !== y && sides.some((s) => s.slug === x) && sides.some((s) => s.slug === y)) setPick([x, y]);
  }, [sides]);
  return (
    <div data-embed className="max-w-[640px] border-2 border-ink bg-white p-4 text-ink">
      <h1 className="m-0 mb-2 font-cond text-[26px] font-bold leading-tight">Compare two bridges</h1>
      <div className="grid gap-2 sm:grid-cols-2 sm:gap-4">
        <Pick label="In ink" sides={sides} value={a.slug} other={b.slug} color={INK} on={(v) => setPick([v, b.slug])} />
        <Pick label="In red pencil" sides={sides} value={b.slug} other={a.slug} color={RED} on={(v) => setPick([a.slug, v])} />
      </div>
      <div role="img" aria-label={told(a, b, story)} className="mt-3">
        <div className="hidden sm:block"><Overlay a={a} b={b} W={600} tall={190} fs={14} side={0.15} /></div>
        <div className="sm:hidden"><Overlay a={a} b={b} W={380} tall={170} fs={14} side={0.1} /></div>
      </div>
      <p aria-live="polite" className="m-0 mt-2 text-[17px] leading-snug">{story}</p>
      <p className="m-0 mt-2 text-[14px] text-ink-2">
        Heights and main spans to scale. More from{' '}
        <a href={`${SITE}/compare-bridges#${a.slug}+${b.slug}`} target="_blank" rel="noopener" className="underline decoration-1 underline-offset-2">BridgeReport.org</a>
      </p>
    </div>
  );
}

export default function CompareBridges({ sides, first, children }: { sides: Side[]; first: [string, string]; children?: ReactNode }) {
  const by = useMemo(() => new Map(sides.map((s) => [s.slug, s])), [sides]);
  const [pick, setPick] = useState<[string, string]>(first);
  const [said, setSaid] = useState('');
  const sheet = useRef<HTMLDivElement>(null);
  const [a, b] = [by.get(pick[0])!, by.get(pick[1])!];
  const story = compare(a, b);

  const choose = useCallback((x: string, y: string, write = true) => {
    setPick([x, y]);
    setSaid('');
    if (write) window.history.replaceState(null, '', `#${x}+${y}`);
  }, []);

  // a pair in the address: /compare-bridges#mackinac-bridge+brooklyn-bridge, or one bridge alone.
  // The ready pairs further down the page are links of that kind.
  useEffect(() => {
    const read = () => {
      const [x, y] = decodeURIComponent(window.location.hash.slice(1)).split('+');
      if (!by.has(x)) return false;
      choose(x, y && y !== x && by.has(y) ? y : x === first[0] ? first[1] : first[0], false);
      return true;
    };
    const follow = () => {
      if (read()) sheet.current?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' });
    };
    read();
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, [by, choose, first]);

  const random = () => {
    const x = sides[Math.floor(Math.random() * sides.length)].slug;
    let y = x;
    while (y === x) y = sides[Math.floor(Math.random() * sides.length)].slug;
    choose(x, y);
  };
  const copy = async () => {
    const url = `${window.location.origin}${window.location.pathname}#${pick[0]}+${pick[1]}`;
    try {
      await navigator.clipboard.writeText(url);
      setSaid('Link copied');
    } catch {
      setSaid(url);
    }
  };
  const button = 'min-h-[48px] border-2 border-ink bg-white px-4 text-[17px] font-semibold hover:border-pencil';
  return (
    <>
      <div ref={sheet} className="flex scroll-mt-4 flex-col gap-4">
        <div className="grid gap-3 md:grid-cols-2 md:gap-6">
          <Pick label="In ink" sides={sides} value={a.slug} other={b.slug} color={INK} on={(v) => choose(v, b.slug)} />
          <Pick label="In red pencil" sides={sides} value={b.slug} other={a.slug} color={RED} on={(v) => choose(a.slug, v)} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={button} onClick={() => choose(b.slug, a.slug)}>Swap them</button>
          <button type="button" className={button} onClick={random}>Two at random</button>
        </div>
        <figure className="m-0 flex flex-col gap-2">
          <div role="img" aria-label={told(a, b, story)}>
            <div className={d.desk}><Overlay a={a} b={b} W={1130} tall={300} fs={16} side={0.2} /></div>
            <div className={d.phone}><Overlay a={a} b={b} W={380} tall={200} fs={13} side={0.1} /></div>
          </div>
          <figcaption className="text-[15px] text-ink-2">
            Heights and main spans to scale, with the Statue of Liberty in grey where she fits; side spans, cables and arches are schematic.{dashed(a) || dashed(b) ? ' Dashed towers have no height on file.' : ''} <FreeToUse />
          </figcaption>
        </figure>
        <div aria-live="polite" className="max-w-[60ch] text-[20px] leading-normal text-ink md:text-[22px]">
          <p className="m-0">{story}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <button type="button" className={button} onClick={copy}>Copy a link to this pair</button>
          <span role="status" className="min-w-0 break-all text-[16px] text-ink-2">{said}</span>
        </div>
        <EmbedBox what="this drawing" src={`/embed/compare?a=${a.slug}&b=${b.slug}`} page="/compare-bridges" title={`${a.name} and ${b.name}, drawn to one scale`} height={600} width={640} />
      </div>

      <div className="mt-2 flex flex-col gap-2">
        <h2 className="m-0 font-cond text-[26px] font-bold md:text-[30px]">From end to end</h2>
        <div aria-hidden="true">
          <div className={d.desk}><Ends a={a} b={b} W={1130} fs={17} /></div>
          <div className={d.phone}><Ends a={a} b={b} W={380} fs={14} /></div>
        </div>
        <p className="m-0 text-[15px] text-ink-2">Both cars drive at the same speed.</p>
      </div>

      <div className="overflow-x-auto border-t-2 border-ink">
        <table className={`${d.table} ${d.h4}`}>
          <thead>
            <tr>
              <th scope="col" style={{ width: '20%' }}>Measure</th>
              <th scope="col" style={{ width: '31%' }}><Link href={`/famous-bridges/${a.slug}`} className="underline decoration-1 underline-offset-2 hover:text-pencil">{a.name}</Link></th>
              <th scope="col" style={{ width: '31%', color: RED }}><Link href={`/famous-bridges/${b.slug}`} className="underline decoration-1 underline-offset-2">{b.name}</Link></th>
              <th scope="col">Difference</th>
            </tr>
          </thead>
          <tbody>
            {lines(a, b).map((l) => (
              <tr key={l.label}>
                <th scope="row" style={{ fontWeight: 400, color: '#3b4652' }}>{l.label}</th>
                <td style={{ fontWeight: 600 }}>{l.a}</td>
                <td style={{ fontWeight: 600 }}>{l.b}</td>
                <td className="text-ink-2">{l.diff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {children}
    </>
  );
}
