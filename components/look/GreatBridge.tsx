import type { ReactNode } from 'react';
import Counter from './Counter';
import FreeToUse from './FreeToUse';
import s from './look.module.css';

// A great bridge drawn to one scale both ways, from the figures on its page: towers, main span, the
// road over the water, or the drop to the canyon floor. The Statue of Liberty stands by for size.

export interface Great {
  name: string;
  stayed: boolean;
  arch: boolean;
  /** a suspension bridge */
  hung: boolean;
  span: number;
  /** towers above the water, ft */
  tower: number | null;
  /** clearance under the road, ft */
  under: number | null;
  /** road above the canyon floor or river, ft */
  deck: number | null;
  length: number;
  /** the length in miles, where its owner gives it so */
  miles?: number;
}

const INK = '#17212b';
const RED = '#c62828';
const FONT = 'var(--font-barlow), Barlow, sans-serif';
const n = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 1 });
const r = (v: number) => Math.round(v * 10) / 10;

export const LIBERTY_FT = 305;
/** the statue on its pedestal, feet at (x, y), h high */
export function Liberty({ x, y, h, fill = '#6b7f8c' }: { x: number; y: number; h: number; fill?: string }) {
  const k = h / 100;
  return (
    <g transform={`translate(${r(x)},${r(y)}) scale(${k.toFixed(4)})`} fill={fill}>
      <path d="M-15,0h30l-3,-8h-24zM-10,-8h20l-2,-38h-16zM-11,-46h22v-4h-22z" />
      <path d="M-8,-50h16l-2,-20q0,-9 -5,-12l-1,-3a4.2,4.2 0 1 0 -5,-1l-1,4q-3,3 -3,12z" />
      <path d="M-5,-79l-6,-15h-1.6v-3.4h1.2l1.4,-2.6l1.4,2.6h1.2v3.4h-1l6,12z" />
      <path d="M4,-74l6,3l-1,9l-4,-1z" />
    </g>
  );
}

function water(W: number, y: number, h: number, step = 52): ReactNode {
  const d: string[] = [];
  for (let yy = y + 9, i = 0; yy < y + h; yy += 13, i++) for (let x = (i % 2) * 26; x < W + step; x += step) d.push(`M${x},${yy}h26`);
  return (
    <>
      <rect x="0" y={y} width={W} height={h} fill="#e3ecf2" />
      <g className={s.waves}>
        <path d={d.join('')} stroke="#a9bfcd" strokeWidth="1.5" fill="none" />
      </g>
    </>
  );
}

/** a red dimension line with arrowheads: up the page or across it */
function Dim({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  const up = x1 === x2;
  const heads = up ? `M${x1},${y1}l-5,-11h10zM${x2},${y2}l-5,11h10z` : `M${x1},${y1}l11,-5v10zM${x2},${y2}l-11,-5v10z`;
  return (
    <g className={s.gbDim}>
      <path d={`M${x1},${y1}L${x2},${y2}`} stroke={RED} strokeWidth="2" />
      <path d={heads} fill={RED} />
    </g>
  );
}

function Label({ x, y, anchor = 'middle', size, bold = false, red = false, halo, children }: { x: number; y: number; anchor?: 'start' | 'middle' | 'end'; size: number; bold?: boolean; red?: boolean; /** the colour behind it, to keep lines off the letters */ halo?: string; children: ReactNode }) {
  return (
    <text x={r(x)} y={r(y)} textAnchor={anchor} fontFamily={FONT} fontSize={size} fontWeight={bold ? 700 : 400} fill={red ? RED : '#3b4652'} className={s.gbDim} {...(halo ? { stroke: halo, strokeWidth: 7, strokeLinejoin: 'round', paintOrder: 'stroke' } : {})}>
      {children}
    </text>
  );
}

/** suspension and cable-stayed bridges: towers, cables, the road, a ship under it */
function Towers({ b, W, fs, tall }: { b: Great; W: number; fs: number; tall: number }) {
  const T = b.tower!;
  const k = Math.min(W / (b.span * 1.62), tall / T);
  const top = fs * 2.2;
  const wl = r(top + T * k); // water line
  const band = fs * 3.6;
  const under = b.under ?? T * 0.3;
  const road = r(wl - under * k - 3);
  const [a, z] = [r(W / 2 - (b.span * k) / 2), r(W / 2 + (b.span * k) / 2)];
  const low = road - 7;
  const reach = Math.min(b.span * 0.31 * k, a - 6);
  const tw = Math.max(5, b.span * k * 0.011);
  const step = Math.max(9, W / 90);
  const hang: string[] = [];
  let cable = '';
  if (b.stayed) {
    const stays = Math.max(6, Math.min(16, Math.round((b.span * k) / 2 / step / 1.4)));
    for (const c of [a, z])
      for (const d of [-1, 1])
        for (let i = 1; i <= stays; i++) {
          const x = c + (d * i * ((c === a ? d : -d) > 0 ? (b.span * k) / 2 - 6 : reach)) / stays;
          hang.push(`M${c},${r(top + ((stays - i) / stays) * (road - top) * 0.34 + 3)}L${r(x)},${road}`);
        }
  } else {
    const ctrl = 2 * low - top;
    cable = `M${r(a - reach)},${road}Q${r(a - reach * 0.42)},${r((road + top) / 2 + (road - top) * 0.2)} ${a},${top}Q${r(W / 2)},${r(ctrl)} ${z},${top}Q${r(z + reach * 0.42)},${r((road + top) / 2 + (road - top) * 0.2)} ${r(z + reach)},${road}`;
    const cnt = Math.floor((z - a) / step);
    for (let i = 1; i < cnt; i++) {
      const t = i / cnt;
      hang.push(`M${r(a + t * (z - a))},${r((1 - t) * (1 - t) * top + 2 * (1 - t) * t * ctrl + t * t * top)}V${road}`);
    }
    const sc = Math.floor(reach / step);
    for (let i = 1; i < sc; i++) {
      const t = i / sc;
      const y = t * t * road + 2 * (1 - t) * t * ((road + top) / 2 + (road - top) * 0.2) + (1 - t) * (1 - t) * top;
      const dx = 2 * (1 - t) * t * reach * 0.42 + t * t * reach;
      hang.push(`M${r(a - dx)},${r(y)}V${road}M${r(z + dx)},${r(y)}V${road}`);
    }
  }
  const lib = LIBERTY_FT * k;
  const lx = Math.min(z + Math.max(reach * 0.62, lib * 0.3 + tw), W - lib * 0.3 - 4);
  const ship = Math.max(26, Math.min(under * k * 1.5, W * 0.1));
  return (
    <svg viewBox={`0 0 ${W} ${r(wl + band)}`} aria-hidden="true" className="block h-auto w-full overflow-hidden">
      {water(W, wl, band)}
      <Liberty x={lx} y={wl + 1} h={lib} />
      <g className={s.ship} style={{ ['--run' as string]: `${W + ship * 2}px` }}>
        <path transform={`translate(${-ship},${wl + 2}) scale(${(ship / 60).toFixed(3)})`} d="M0,-9h60l-6,9h-48zM6,-9v-6h34v6zM44,-9v-13h9v13zM47,-22v-4h3v4z" fill={INK} />
      </g>
      <path d={hang.join('')} stroke={INK} strokeWidth={b.stayed ? 0.9 : 0.7} className={s.gbHang} fill="none" />
      {cable && <path d={cable} stroke={INK} strokeWidth="2.4" fill="none" pathLength={1} className={s.gbCable} />}
      <path d={`M0,${road}H${W}`} stroke={INK} strokeWidth={Math.max(3.5, fs * 0.3)} className={s.gbDeck} />
      {[a, z].map((x) => (
        <path key={x} d={`M${r(x - tw * 0.8)},${wl + 5}L${r(x - tw * 0.4)},${top}h${r(tw * 0.8)}L${r(x + tw * 0.8)},${wl + 5}z`} fill={INK} className={s.gbTower} />
      ))}
      <path d={`M${r(a - tw - fs * 0.7)},${r(road - 6)}V${top}`} stroke="#fff" strokeWidth="7" className={s.gbDim} />
      <Dim x1={r(a - tw - fs * 0.7)} y1={wl} x2={r(a - tw - fs * 0.7)} y2={top} />
      <Label x={a} y={top - fs * 0.5} size={fs * 1.35} bold red>
        {n(T)} ft
      </Label>
      <Dim x1={a} y1={r(wl + fs * 1.1)} x2={z} y2={r(wl + fs * 1.1)} />
      <Label x={W / 2} y={wl + fs * 2.7} size={fs * 1.05} bold halo="#e3ecf2">
        {n(b.span)} ft between the towers
      </Label>
      {b.under && under * k > fs * 1.6 && (
        <>
          <path d={`M${r(W / 2)},${wl}V${r(road + 3)}`} stroke={RED} strokeWidth="1.5" strokeDasharray="4 3" className={s.gbDim} />
          <Label x={W / 2 + fs * 0.5} y={(wl + road) / 2 + fs * 0.45} anchor="start" size={fs * 0.95} red halo="#fff">
            {n(b.under)} ft
          </Label>
        </>
      )}
    </svg>
  );
}

/** arches and trusses over a canyon: how far down the river is */
function Canyon({ b, W, fs, tall }: { b: Great; W: number; fs: number; tall: number }) {
  const D = b.deck!;
  const k = Math.min(W / (b.length * 1.1), tall / D);
  const road = b.hung ? fs * 1.9 + D * k * 0.16 : fs * 1.9;
  const floor = r(road + D * k);
  const H = r(floor + fs * 2.2);
  const [l, e] = [W / 2 - (b.length * k) / 2, W / 2 + (b.length * k) / 2];
  const span = Math.min(b.span || b.length * 0.7, b.length * 0.97) * k;
  const [a, z] = [W / 2 - span / 2, W / 2 + span / 2];
  const drop = D * k;
  const foot = b.arch ? Math.min(span * 0.25, drop * 0.72) : drop * 0.55; // where arch or piers meet the rock
  const rw = Math.max(W * 0.05, Math.min(span * 0.16, W * 0.12));
  const [ra, rz] = [W / 2 - rw, W / 2 + rw];
  const wall = (d: 1 | -1) => {
    const [rim, spring, edge] = d === 1 ? [l, a, ra] : [e, z, rz];
    const p = (t: number, u: number, x0: number, y0: number, x1: number, y1: number) => `${r(x0 + (x1 - x0) * t)},${r(y0 + (y1 - y0) * u)}`;
    const s0: [number, number] = [rim, road + 5];
    const s1: [number, number] = [spring, road + foot];
    const s2: [number, number] = [edge, floor];
    return `L${p(0, 0, ...s0, ...s1)}L${p(0.3, 0.42, ...s0, ...s1)}L${p(0.62, 0.55, ...s0, ...s1)}L${p(1, 1, ...s0, ...s1)}L${p(0.28, 0.42, ...s1, ...s2)}L${p(0.6, 0.58, ...s1, ...s2)}L${p(0.8, 0.92, ...s1, ...s2)}L${p(1, 1, ...s1, ...s2)}`;
  };
  const left = `M0,${road + 5}${wall(1)}`;
  const right = `M${W},${road + 5}${wall(-1)}`;
  const posts: string[] = [];
  let shape = '';
  if (b.hung) {
    const up = road - drop * 0.16;
    const low = road - 6;
    shape = `M${r(l)},${r(road)}L${r(a)},${r(up)}Q${W / 2},${r(2 * low - up)} ${r(z)},${r(up)}L${r(e)},${r(road)}`;
    const cnt = Math.max(12, Math.round(span / (fs * 0.8)));
    for (let i = 1; i < cnt; i++) {
      const t = i / cnt;
      posts.push(`M${r(a + t * span)},${r((1 - t) * (1 - t) * up + 2 * (1 - t) * t * (2 * low - up) + t * t * up)}V${r(road)}`);
    }
    for (const x of [a, z]) posts.push(`M${r(x - 3)},${r(up)}V${r(road + foot * 0.4)}M${r(x + 3)},${r(up)}V${r(road + foot * 0.4)}`);
  } else if (b.arch) {
    const crown = road + Math.max(7, drop * 0.03);
    const ctrl = 2 * crown - (road + foot);
    const yAt = (t: number, off = 0) => (1 - t) * (1 - t) * (road + foot) + 2 * (1 - t) * t * (ctrl + off) + t * t * (road + foot);
    const rib = Math.max(5, foot * 0.1);
    shape = `M${r(a)},${r(road + foot)}Q${W / 2},${r(ctrl)} ${r(z)},${r(road + foot)}M${r(a + rib * 0.6)},${r(road + foot + rib * 0.5)}Q${W / 2},${r(ctrl + rib * 2)} ${r(z - rib * 0.6)},${r(road + foot + rib * 0.5)}`;
    const cnt = Math.max(8, Math.min(18, Math.round(span / (fs * 2.4))));
    for (let i = 1; i < cnt; i++) {
      const t = i / cnt;
      const x = a + t * span;
      posts.push(`M${r(x)},${road}V${r(yAt(t))}`);
      posts.push(`M${r(x)},${r(yAt(t))}L${r(x + (span / cnt) * (t < 0.5 ? -0.5 : 0.5))},${r(yAt(Math.min(1, Math.max(0, t + (t < 0.5 ? -0.5 : 0.5) / cnt)), rib * 2))}`);
    }
    for (const [from, to] of [[l, a], [z, e]]) {
      const c = Math.max(1, Math.round((to - from) / (fs * 3)));
      for (let i = 1; i <= c; i++) {
        const t = from === l ? i / c : (i - 1) / c;
        const depth = from === l ? t : 1 - t;
        posts.push(`M${r(from + (to - from) * t)},${road}V${r(road + foot * (depth < 0.3 ? depth * 1.4 : depth < 0.62 ? 0.42 + (depth - 0.3) * 0.4 : 0.55 + (depth - 0.62) * 1.18))}`);
      }
    }
  } else {
    // deck truss on two tall piers
    const h = Math.max(8, span * 0.075);
    shape = `M${r(l)},${r(road + h * 0.6)}L${r(a)},${r(road + h * 1.5)}L${r(W / 2 - span * 0.2)},${r(road + h)}H${r(W / 2 + span * 0.2)}L${r(z)},${r(road + h * 1.5)}L${r(e)},${r(road + h * 0.6)}`;
    const cnt = Math.round((e - l) / (h * 1.2));
    for (let i = 1; i < cnt; i++) {
      const x = l + ((e - l) * i) / cnt;
      const dd = Math.min(Math.abs(x - a), Math.abs(x - z));
      const low = road + h * Math.max(x < a || x > z ? 0.6 : 1, 1.5 - (dd / (span * 0.3)) * 0.5);
      posts.push(`M${r(x)},${road}V${r(low)}M${r(x)},${road}L${r(x + (e - l) / cnt)},${r(low)}`);
    }
    for (const x of [a, z]) posts.push(`M${r(x - 5)},${r(road + h * 1.5)}L${r(x - 8)},${r(road + foot)}M${r(x + 5)},${r(road + h * 1.5)}L${r(x + 8)},${r(road + foot)}M${r(x - 5)},${r(road + h * 1.5)}L${r(x + 8)},${r(road + foot)}`);
  }
  const lib = LIBERTY_FT * k;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="block h-auto w-full overflow-hidden">
      <rect x={r(ra - 6)} y={floor} width={r(rw * 2 + 12)} height={r(H - floor)} fill="#cfdfe9" />
      <path d={`${left}V${H}H0Z`} fill="#e9edf1" stroke="none" />
      <path d={`${right}V${H}H${W}Z`} fill="#e9edf1" stroke="none" />
      <path d={left} stroke={INK} strokeWidth="2" fill="none" pathLength={1} className={s.gbCable} style={{ animationDelay: '0.2s' }} />
      <path d={right} stroke={INK} strokeWidth="2" fill="none" pathLength={1} className={s.gbCable} style={{ animationDelay: '0.2s' }} />
      {D >= 330 && <Liberty x={ra - lib * 0.05} y={floor + 1} h={lib} />}
      <path d={shape} stroke={INK} strokeWidth="2.2" fill="none" pathLength={1} className={s.gbCable} style={{ animationDelay: '1.4s' }} />
      <path d={posts.join('')} stroke={INK} strokeWidth="1" fill="none" className={s.gbHang} />
      <path d={`M0,${road}H${W}`} stroke={INK} strokeWidth={Math.max(3.5, fs * 0.32)} className={s.gbDeck} />
      <Dim x1={r(W / 2 + rw * 0.35)} y1={floor} x2={r(W / 2 + rw * 0.35)} y2={r(road + 4)} />
      <Label x={W / 2 + rw * 0.35 + fs * 0.7} y={floor - drop * 0.3} anchor="start" size={fs * 1.5} bold red>
        {n(D)} ft
      </Label>
    </svg>
  );
}

export function drawable(b: Great, whole: boolean): 'towers' | 'canyon' | null {
  if (!whole) return null;
  if (b.deck && b.deck >= 250) return 'canyon';
  return b.tower && b.span >= 700 ? 'towers' : null;
}

export default function GreatBridge({ b, how, about = null }: { b: Great; how: 'towers' | 'canyon'; /** "about", "over": what the height is given with */ about?: string | null }) {
  const high = how === 'canyon';
  const big = high ? b.deck! : b.length;
  const miles = high ? undefined : b.miles;
  const Draw = high ? Canyon : Towers;
  const beside = !high || b.deck! >= 330;
  return (
    <figure className="m-0 flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline gap-x-3.5 font-cond font-bold text-pencil">
        <Counter value={miles ?? Math.round(big)} decimals={miles ? 1 : 0} name="greatMain" duration={3} className="text-[56px] leading-none md:text-[88px]" label={miles ? `${miles} miles long` : `${n(Math.round(big))} feet ${high ? 'high' : 'long'}`} />
        <span className="text-[26px] md:text-[34px]">{high ? (!about ? 'ft up' : about === 'about' ? 'ft or so up' : 'ft up, at least') : miles ? 'miles long' : 'ft long'}</span>
        <span className="ml-1 flex items-baseline gap-x-2 text-ink md:ml-4">
          <Counter value={Math.round(high ? b.length : b.tower!)} name="greatSide" duration={3} delay={1} className="text-[34px] leading-none md:text-[52px]" label={`${n(Math.round(high ? b.length : b.tower!))} feet ${high ? 'long' : 'tall'}`} />
          <span className="text-[20px] md:text-[26px]">{high ? 'ft long' : 'ft tall'}</span>
        </span>
      </div>
      <div role="img" aria-label={high ? `${b.name} drawn to scale: the road stands ${n(b.deck!)} feet above the canyon floor.${beside ? ' The Statue of Liberty, 305 feet, stands beside it for size.' : ''}` : `${b.name} drawn to scale: towers of ${n(b.tower!)} feet, ${n(b.span)} feet apart. The Statue of Liberty, 305 feet, stands beside it for size.`}>
        <div className={s.desk}>
          <Draw b={b} W={1180} fs={17} tall={high ? 360 : 300} />
        </div>
        <div className={s.phone}>
          <Draw b={b} W={400} fs={13} tall={high ? 230 : 170} />
        </div>
      </div>
      <figcaption className="text-[15px] text-ink-2">
        {high ? (b.hung ? 'Height and length to scale; towers, cables and canyon walls are schematic.' : 'Height, length and main span to scale; the canyon walls are schematic.') : 'Towers, main span and clearance to scale; the side spans are schematic.'}{beside ? ' In grey: the Statue of Liberty, 305 feet from the ground to the torch.' : ''} <FreeToUse />
      </figcaption>
    </figure>
  );
}
