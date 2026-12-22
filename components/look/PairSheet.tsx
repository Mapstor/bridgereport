import type { Side } from '@/lib/compare';

// Two bridges on one sheet: the first in ink, the second in red pencil over it, one scale both ways.
// Plain drawing, no script: /compare-bridges moves it through `live`, the pages of the famous bridges
// show it as it is.

const INK = '#17212b';
const RED = '#c62828';
const FONT = 'var(--font-barlow), Barlow, sans-serif';
const COND = "var(--font-barlow-cond), 'Barlow Condensed', sans-serif";
const LIBERTY = 305;
const r = (v: number) => Math.round(v * 10) / 10;
const n = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 1 });

export interface Sheet {
  a: Side;
  b: Side;
  /** width and greatest height of the drawing, type size, the share of a side span it shows */
  W: number;
  tall: number;
  fs: number;
  side: number;
}

/** what the pencil needs to know, in feet */
export interface Shape {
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
/** its towers are drawn dashed: no height on file */
export const dashed = (s: Side) => hung(s.kind) && (!s.tower || s.parts);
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

/** the numbers of a shape that can move, and the shape with them changed */
export const measures = (g: Shape) => [g.span, g.road, g.tower, g.reach];
export const remeasured = (g: Shape, v: number[]): Shape => ({ ...g, span: v[0], road: v[1], tower: v[2], reach: v[3] });

/** both bridges and the scale at which they fill the sheet */
export function fit({ a, b, W, tall, side }: Sheet) {
  const [ga, gb] = [shapeOf(a), shapeOf(b)];
  const peak = Math.max(ga.tower, ga.road, gb.tower, gb.road);
  return { ga, gb, peak, scale: Math.min((W - 8) / Math.max(widthOf(ga, side), widthOf(gb, side)), tall / peak) };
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

export default function PairSheet({ live, ...sheet }: Sheet & { /** a drawing on its way from one pair to the next */ live?: { k: number; a: Shape; b: Shape; ta: number; tb: number } }) {
  const { a, b, W, fs } = sheet;
  const { ga, gb, peak, scale } = fit(sheet);
  const k = live?.k ?? scale;
  const [now, then] = [live?.a ?? ga, live?.b ?? gb];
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
      <Bridge g={now} k={k} W={W} y={y} color={INK} t={live?.ta ?? 1} step={step} under />
      <Bridge g={then} k={k} W={W} y={y} color={RED} t={live?.tb ?? 1} step={step} />
      {drop(a, now, INK, true)}
      {drop(b, then, RED, false)}
      {label(la, INK)}
      {label(lb, RED)}
      {dim(a, now, INK, 0)}
      {dim(b, then, RED, 1)}
    </svg>
  );
}

