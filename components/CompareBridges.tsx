'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import EmbedBox from './EmbedBox';
import Link from './Link';
import { compare, lines, type Side } from '@/lib/compare';
import { SITE } from '@/lib/urls';
import d from './look/look.module.css';

// Two bridges on one sheet: the first in ink, the second in red pencil over it, both at one scale.
// Picking another one stretches the drawing from the old bridge to the new. What the server draws
// (the pair the page opens with) stays readable without script.

const INK = '#17212b';
const RED = '#c62828';
const FONT = 'var(--font-barlow), Barlow, sans-serif';
const COND = "var(--font-barlow-cond), 'Barlow Condensed', sans-serif";
const LIBERTY = 305;
const r = (v: number) => Math.round(v * 10) / 10;
const n = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 1 });
const still = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** what the pencil needs to know, in feet */
interface Shape {
  kind: Side['kind'];
  span: number;
  road: number;
  tower: number;
  reach: number;
  /** the tower height is on file */
  measured: boolean;
  /** the length of the main span is on file */
  spanned: boolean;
  canyon: boolean;
  floats: boolean;
}

const hung = (k: Side['kind']) => k === 'suspension' || k === 'stayed';
const arch = (k: Side['kind']) => k === 'archDeck' || k === 'archThru';

function shapeOf(b: Side): Shape {
  const { kind } = b;
  const span = b.span ?? (hung(kind) || arch(kind) ? Math.min(b.ft * 0.7, 1000) : /^truss/.test(kind) ? Math.min(b.ft * 0.5, 1000) : 150);
  const road = b.deck ?? b.under ?? (b.tower ? b.tower * 0.3 : 45);
  const rise = kind === 'suspension' ? (b.deck ? road * 0.16 : span * 0.105) : kind === 'stayed' ? span * 0.22 : kind === 'archThru' ? span * 0.17 : kind === 'trussThru' ? span * 0.11 : 0;
  const measured = !!b.tower && !b.parts;
  return { kind, span, road, tower: measured ? b.tower! : road + rise, reach: Math.max(0, (b.ft - span) / 2), measured, spanned: b.span != null, canyon: b.deck != null, floats: b.floats };
}

/** how wide a bridge wants to be drawn, ft */
const widthOf = (g: Shape, side: number) => (hung(g.kind) || /^(truss|arch)/.test(g.kind) ? g.span * (1 + side * 2) : Math.max(g.span * 8, 1000));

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

function Bridge({ g, k, W, y, color, t, step, under = false }: { g: Shape; k: number; W: number; y: number; color: string; t: number; step: number; /** the lower drawing: a little bolder, so that it shows where the two coincide */ under?: boolean }) {
  const mid = W / 2;
  const half = (g.span * k) / 2;
  const [a, z] = [r(mid - half), r(mid + half)];
  const road = r(y - Math.max(g.road * k, 3));
  const top = r(y - g.tower * k);
  const reach = r(Math.max(3, Math.min(g.reach * k, hung(g.kind) ? g.span * 0.31 * k : g.kind === 'trussThru' ? g.span * 0.45 * k : 1e5, a - 1)));
  const fine: string[] = [];
  let bold = '';
  let posts = '';
  const count = Math.max(2, Math.floor((z - a) / step));
  const q = (u: number, p0: number, c: number, p1: number) => (1 - u) * (1 - u) * p0 + 2 * (1 - u) * u * c + u * u * p1;
  // where piers stand: on the river bed, or on the canyon walls half way down
  const foot = g.canyon ? r(road + (y - road) * 0.55) : y + 3;

  if (hung(g.kind)) {
    posts = `M${a},${g.canyon ? foot : y + 3}V${top}M${z},${g.canyon ? foot : y + 3}V${top}`;
    if (g.kind === 'stayed') {
      const c = Math.max(4, Math.min(14, Math.round(half / step / 1.4)));
      for (const x of [a, z]) for (const way of [-1, 1]) for (let i = 1; i <= c; i++) fine.push(`M${x},${r(top + ((c - i) / c) * (road - top) * 0.34 + 1)}L${r(x + (way * i * ((x === a ? way : -way) > 0 ? half - 3 : reach)) / c)},${road}`);
    } else {
      const ctrl = 2 * (road - 3) - top;
      bold = `M${r(a - reach)},${road}Q${r(a - reach * 0.42)},${r(top + (road - top) * 0.7)} ${a},${top}Q${mid},${r(ctrl)} ${z},${top}Q${r(z + reach * 0.42)},${r(top + (road - top) * 0.7)} ${r(z + reach)},${road}`;
      for (let i = 1; i < count; i++) fine.push(`M${r(a + ((z - a) * i) / count)},${r(q(i / count, top, ctrl, top))}V${road}`);
    }
  } else if (g.kind === 'archDeck') {
    const spring = road + Math.min(half * 0.5, (y - road) * 0.72);
    const ctrl = 2 * (road + 4) - spring;
    bold = `M${a},${r(spring)}Q${mid},${r(ctrl)} ${z},${r(spring)}`;
    for (let i = 1; i < count; i += 2) fine.push(`M${r(a + ((z - a) * i) / count)},${road}V${r(q(i / count, spring, ctrl, spring))}`);
  } else if (g.kind === 'archThru') {
    const spring = road + (y - road) * 0.3;
    const ctrl = 2 * top - spring;
    bold = `M${a},${r(spring)}Q${mid},${r(ctrl)} ${z},${r(spring)}`;
    posts = `M${a},${y + 3}V${r(spring)}M${z},${y + 3}V${r(spring)}`;
    for (let i = 1; i < count; i++) {
      const at = q(i / count, spring, ctrl, spring);
      if (at < road - 2) fine.push(`M${r(a + ((z - a) * i) / count)},${r(at)}V${road}`);
    }
  } else if (g.kind === 'trussThru') {
    const low = road - (road - top) * 0.3;
    bold = `M${r(a - reach)},${road}L${a},${top}Q${mid},${r(2 * low - top)} ${z},${top}L${r(z + reach)},${road}`;
    posts = `M${a},${y + 3}V${road}M${z},${y + 3}V${road}`;
    for (let i = 0; i <= count; i++) {
      const x = a + ((z - a) * i) / count;
      const at = q(i / count, top, 2 * low - top, top);
      fine.push(`M${r(x)},${r(at)}V${road}${i < count ? `L${r(x + (z - a) / count)},${r(q((i + 1) / count, top, 2 * low - top, top))}` : ''}`);
    }
    const side = Math.max(1, Math.floor(reach / step));
    for (let i = 1; i < side; i++) for (const [x, way] of [[a, -1], [z, 1]] as const) fine.push(`M${r(x + (way * reach * i) / side)},${r(top + ((road - top) * i) / side)}V${road}`);
  } else if (g.kind === 'trussDeck') {
    const h = Math.max(5, half * 0.15);
    bold = `M${r(a - reach)},${r(road + h * 0.6)}L${a},${r(road + h * 1.5)}L${r(mid - half * 0.4)},${r(road + h)}H${r(mid + half * 0.4)}L${z},${r(road + h * 1.5)}L${r(z + reach)},${r(road + h * 0.6)}`;
    posts = `M${a},${foot}V${r(road + h * 1.5)}M${z},${foot}V${r(road + h * 1.5)}`;
    for (let i = 1; i < count; i++) fine.push(`M${r(a + ((z - a) * i) / count)},${road}V${r(road + h)}`);
  } else {
    const bay = Math.max(4, g.span * k);
    // pontoons instead of piers
    if (g.floats) for (let x = mid - half - reach; x < mid + half + reach; x += bay) fine.push(`M${r(x)},${r(y - 2)}h${r(Math.min(bay * 0.7, mid + half + reach - x))}V${road}M${r(x)},${r(y - 2)}V${road}`);
    else
    for (let x = mid + half; x <= mid + half + reach; x += bay) posts += `M${r(x)},${y + 3}V${road}M${r(W - x)},${y + 3}V${road}`;
  }
  const wall = Math.max(W * 0.02, half * 0.22);
  return (
    <g stroke={color} fill="none">
      {g.canyon && <path d={`M${r(a - reach - 6)},${road + 2}L${r(a + 2)},${foot}L${r(mid - wall)},${y}M${r(z + reach + 6)},${road + 2}L${r(z - 2)},${foot}L${r(mid + wall)},${y}`} strokeWidth="1.4" strokeDasharray="7 5" opacity="0.5" />}
      <path d={fine.join('')} strokeWidth="0.8" opacity={r(0.75 * (0.1 + 0.9 * t))} />
      {bold && <path d={bold} strokeWidth={under ? 3.4 : 1.8} opacity={0.2 + 0.8 * t} />}
      <path d={`M${r(a - reach)},${road}H${r(z + reach)}`} strokeWidth={under ? 4 : 2.4} />
      {posts && <path d={posts} strokeWidth={hung(g.kind) ? Math.max(4, W * 0.0052) : under ? 3.4 : 1.8} strokeDasharray={hung(g.kind) && !g.measured ? '5 4' : undefined} />}
    </g>
  );
}

/** Liberty with her pedestal, 305 ft */
function Statue({ x, y, h }: { x: number; y: number; h: number }) {
  return (
    <g transform={`translate(${r(x)},${r(y)}) scale(${(h / 100).toFixed(4)})`} fill="#8fa0ac">
      <path d="M-15,0h30l-3,-8h-24zM-10,-8h20l-2,-38h-16zM-11,-46h22v-4h-22z" />
      <path d="M-8,-50h16l-2,-20q0,-9 -5,-12l-1,-3a4.2,4.2 0 1 0 -5,-1l-1,4q-3,3 -3,12z" />
      <path d="M-5,-79l-6,-15h-1.6v-3.4h1.2l1.4,-2.6l1.4,2.6h1.2v3.4h-1l6,12zM4,-74l6,3l-1,9l-4,-1z" />
    </g>
  );
}

function Overlay({ a, b, W, tall, fs, side }: { a: Side; b: Side; W: number; tall: number; fs: number; side: number }) {
  const [ga, gb] = [shapeOf(a), shapeOf(b)];
  const peak = Math.max(ga.tower, ga.road, gb.tower, gb.road);
  const scale = Math.min((W - 8) / Math.max(widthOf(ga, side), widthOf(gb, side)), tall / peak);
  const [[k]] = useTween([scale], `${a.slug} ${b.slug}`);
  const [va, ta] = useTween([ga.span, ga.road, ga.tower, ga.reach], a.slug);
  const [vb, tb] = useTween([gb.span, gb.road, gb.tower, gb.reach], b.slug);
  const as = (g: Shape, v: number[]): Shape => ({ ...g, span: v[0], road: v[1], tower: v[2], reach: v[3] });
  const [now, then] = [as(ga, va), as(gb, vb)];
  // the sheet takes the height of the new pair at once; only the pencil moves
  const y = r(fs * 2 + Math.max(peak * scale, fs * 3));
  const row = fs * 1.75;
  const H = r(y + row * 2 + fs * 0.9);
  const ends = (g: Shape) => [W / 2 - (g.span * k) / 2, W / 2 + (g.span * k) / 2];
  const topOf = (g: Shape) => y - Math.max(g.tower, g.road) * k;

  // tower heights stand over the towers: the first bridge's on the left, the second's on the right
  const place = (s: Side, g: Shape, other: Shape, left: boolean) => {
    if (!g.measured) return null;
    const text = `${n(s.tower!)} ft`;
    const own = topOf(g);
    const wide = text.length * fs * 0.62;
    const x = ends(g)[left ? 0 : 1];
    // clear of the other bridge's tower when the two stand close
    const near = hung(other.kind) && Math.abs(ends(other)[left ? 0 : 1] - x) < wide / 2 + 6;
    const at = near ? Math.min(own, topOf(other)) : own;
    return { text, x: Math.min(Math.max(x, wide / 2 + 2), W - wide / 2 - 2), y: Math.max(fs * 1.15, at - fs * 0.45) };
  };
  const la = place(a, now, then, true);
  const lb = place(b, then, now, false);
  const label = (l: { text: string; x: number; y: number } | null, color: string) =>
    l && (
      <text x={r(l.x)} y={r(l.y)} textAnchor="middle" fontFamily={COND} fontWeight="700" fontSize={r(fs * 1.35)} fill={color} stroke="#fff" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round">
        {l.text}
      </text>
    );
  const dim = (s: Side, g: Shape, color: string, no: number) => {
    if (!g.spanned) return null;
    const [x0, x1] = ends(g);
    const yy = r(y + row * (no + 0.62));
    const full = `${n(s.span!)} ft between supports`;
    const inside = x1 - x0 > full.length * fs * 0.5 + fs * 3;
    const text = inside ? full : `${n(s.span!)} ft`;
    return (
      <g>
        <path d={`M${r(x0)},${yy}H${r(x1)}M${r(x0)},${yy - 5}v10M${r(x1)},${yy - 5}v10`} stroke={color} strokeWidth="1.8" />
        <text x={r(inside ? W / 2 : x1 + 8)} y={r(yy + fs * 0.34)} textAnchor={inside ? 'middle' : 'start'} fontFamily={FONT} fontWeight="600" fontSize={fs} fill={color} stroke="#e3ecf2" strokeWidth="8" paintOrder="stroke" strokeLinejoin="round">
          {text}
        </text>
      </g>
    );
  };
  // without a tower height the road is measured, from the water up
  const drop = (s: Side, g: Shape, color: string, left: boolean) => {
    const ft = s.deck ?? (g.measured ? null : s.under);
    const h = g.road * k;
    if (!ft || h < fs * 1.5) return null;
    const x = r(W / 2 + (left ? -1 : 1) * fs * 0.7);
    const top = r(y - h + 3);
    const low = r(y - (h > fs * 6 ? h * (left ? 0.48 : 0.3) : h * 0.5 - fs * 0.42));
    const tip = Math.min(8, h * 0.2);
    return (
      <g>
        <path d={`M${x},${y}V${top}M${r(x - tip / 2)},${r(top + tip)}L${x},${top}L${r(x + tip / 2)},${r(top + tip)}M${r(x - tip / 2)},${r(y - tip)}L${x},${y}L${r(x + tip / 2)},${r(y - tip)}`} stroke={color} strokeWidth="1.6" fill="none" />
        <text x={r(x + (left ? -fs * 0.6 : fs * 0.6))} y={low} textAnchor={left ? 'end' : 'start'} fontFamily={COND} fontWeight="700" fontSize={r(fs * 1.35)} fill={color} stroke="#fff" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round">
          {n(ft)} ft{s.deck ? '' : ' for ships'}
        </text>
      </g>
    );
  };
  const lib = LIBERTY * k;
  const step = Math.max(6, W / 130);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="block h-auto w-full overflow-hidden">
      <rect x="0" y={y} width={W} height={r(H - y)} fill="#e3ecf2" />
      {lib > 12 && lib < y && <Statue x={W - Math.max(8, lib * 0.2)} y={y + 1} h={lib} />}
      <Bridge g={now} k={k} W={W} y={y} color={INK} t={ta} step={step} under />
      <Bridge g={then} k={k} W={W} y={y} color={RED} t={tb} step={step} />
      {drop(a, now, INK, true)}
      {drop(b, then, RED, false)}
      {label(la, INK)}
      {label(lb, RED)}
      {dim(a, now, INK, 0)}
      {dim(b, then, RED, 1)}
    </svg>
  );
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
            Heights and main spans to scale, with the Statue of Liberty in grey where she fits; side spans, cables and arches are schematic. Dashed towers: no height on file.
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
