import type { ReactNode } from 'react';
import trusses from '@/data/curated/trusses.json';
import s from './look.module.css';

// The parts of each bridge type, drawn like an engineer's sheet: ink lines, numbered balloons that
// match the list below, and red dashes that run the way the load runs to the ground.

const INK = '#17212b';
const RED = '#c62828';
const FONT = "var(--font-barlow-cond), 'Barlow Condensed', sans-serif";
const r = (v: number) => Math.round(v * 10) / 10;

/** point, then the centre of its balloon */
type Mark = [px: number, py: number, bx: number, by: number];
interface Art {
  art: ReactNode;
  marks: Mark[];
}
interface Size {
  W: number;
  H: number;
  /** phone drawings keep fewer lines */
  small: boolean;
}

function Water({ W, y, h }: { W: number; y: number; h: number }) {
  return <rect x="0" y={r(y)} width={W} height={r(h)} fill="#dfe9f0" />;
}
const Flow = ({ d, w = 3 }: { d: string; w?: number }) => <path d={d} stroke={RED} strokeWidth={w} fill="none" className={s.flow} />;
const Ink = ({ d, w = 1.4, fill = 'none' }: { d: string; w?: number; fill?: string }) => <path d={d} stroke={INK} strokeWidth={w} fill={fill} strokeLinejoin="round" />;
// one arrowhead per drawing: a marker inside the hidden one of the two would not show
const head = (small: boolean) => `url(#${small ? 'tpHeadS' : 'tpHead'})`;
const Block = ({ d }: { d: string }) => <path d={d} fill="#d5dce3" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />;

/** height of a cable that hangs from (a, top) and (z, top) down to low in the middle */
const sag = (x: number, a: number, z: number, top: number, low: number) => low - (low - top) * ((2 * (x - a)) / (z - a) - 1) ** 2;
const curve = (a: number, z: number, top: number, low: number) => `M${r(a)},${r(top)}Q${r((a + z) / 2)},${r(2 * low - top)} ${r(z)},${r(top)}`;

function suspension({ W, H, small }: Size): Art {
  const wl = H * 0.86;
  const road = H * 0.6;
  const top = H * 0.14;
  const [a, z] = [W * 0.29, W * 0.71];
  const low = road - H * 0.07;
  const ends = [W * 0.045, W * 0.955];
  const hang: string[] = [];
  const step = small ? 12 : 21;
  for (let x = a + step; x < z - 2; x += step) hang.push(`M${r(x)},${r(sag(x, a, z, top, low))}V${road}`);
  // the side cable sags below the straight line from tower to anchorage, steepest at the tower
  const side = (e: number, t: number, x: number) => { const u = (x - t) / (e - t); return top + (road - top) * (u + 0.7 * u * (1 - u)); };
  for (const [e, t] of [[ends[0], a], [ends[1], z]]) {
    const dir = Math.sign(e - t);
    for (let x = t + dir * step; Math.abs(x - t) < Math.abs(e - t) && road - side(e, t, x) > H * 0.03; x += dir * step) hang.push(`M${r(x)},${r(side(e, t, x))}V${road}`);
  }
  const back = (e: number, t: number) => `M${r(t)},${r(top)}${Array.from({ length: 12 }, (_, i) => { const x = t + ((e - t) * (i + 1)) / 12; return `L${r(x)},${r(side(e, t, x))}`; }).join('')}`;
  const web: string[] = [];
  const h = H * 0.035;
  for (let x = ends[0]; x < ends[1] - 1; x += h * 2) web.push(`M${r(x)},${road}l${r(h)},${r(h)}l${r(h)},${r(-h)}`);
  const cable = curve(a, z, top, low);
  const tw = small ? 7 : 13;
  return {
    art: (
      <>
        <Water W={W} y={wl} h={H - wl} />
        <Block d={`M0,${r(road + h)}H${r(W * 0.075)}V${r(wl + 6)}H0Z`} />
        <Block d={`M${W},${r(road + h)}H${r(W * 0.925)}V${r(wl + 6)}H${W}Z`} />
        <Ink d={hang.join('')} w={0.9} />
        <Ink d={web.join('')} w={1} />
        <Ink d={`M0,${road}H${W}M${r(ends[0])},${r(road + h)}H${r(ends[1])}`} w={small ? 2.4 : 3.4} />
        <Ink d={cable + back(ends[0], a) + back(ends[1], z)} w={small ? 2.6 : 4} />
        {[a, z].map((x) => (
          <path key={x} d={`M${r(x - tw * 0.8)},${r(wl + 8)}L${r(x - tw * 0.5)},${r(top - 4)}H${r(x + tw * 0.5)}L${r(x + tw * 0.8)},${r(wl + 8)}Z`} fill={INK} />
        ))}
        <Flow d={`M${W / 2},${r(low)}Q${r(W / 2 - (z - a) / 4)},${r(low)} ${r(a)},${r(top)}M${W / 2},${r(low)}Q${r(W / 2 + (z - a) / 4)},${r(low)} ${r(z)},${r(top)}${back(ends[0], a)}${back(ends[1], z)}`} w={small ? 2 : 3} />
        <Flow d={`M${r(a)},${r(top)}V${r(wl)}M${r(z)},${r(top)}V${r(wl)}`} w={small ? 2 : 3} />
      </>
    ),
    marks: [
      [W * 0.43, sag(W * 0.43, a, z, top, low), W * 0.46, H * 0.16],
      [z, H * 0.3, W * 0.77, H * 0.13],
      [W * 0.6 - ((W * 0.6 - a) % step), road - H * 0.1, W * 0.57, H * 0.27],
      [W * 0.5, road + h * 0.6, W * 0.5, H * 0.76],
      [W * 0.04, road + H * 0.13, W * 0.12, H * 0.78],
    ],
  };
}

function stayed({ W, H, small }: Size): Art {
  const wl = H * 0.86;
  const road = H * 0.63;
  const top = H * 0.1;
  const [a, z] = [W * 0.31, W * 0.69];
  const n = small ? 7 : 11;
  const reach = (z - a) / 2 - 4;
  const lines: string[] = [];
  const flow: string[] = [];
  for (const t of [a, z])
    for (const d of [-1, 1])
      for (let i = 1; i <= n; i++) {
        const y = top + (n - i) * ((road - top) * 0.038) + 6;
        const x = t + (d * reach * i) / n;
        lines.push(`M${r(t)},${r(y)}L${r(x)},${road}`);
        if (i % 3 === (n % 3)) flow.push(`M${r(x)},${road}L${r(t)},${r(y)}`);
      }
  const tw = small ? 7 : 13;
  return {
    art: (
      <>
        <Water W={W} y={wl} h={H - wl} />
        <Ink d={lines.join('')} w={small ? 1 : 1.5} />
        <Flow d={flow.join('')} w={small ? 1.8 : 2.6} />
        <Ink d={`M0,${road}H${W}`} w={small ? 5 : 9} />
        <Ink d={`M${r(a - reach)},${road}V${r(wl + 6)}M${r(z + reach)},${road}V${r(wl + 6)}`} w={small ? 3 : 6} />
        {[a, z].map((x) => (
          <path key={x} d={`M${r(x - tw * 0.8)},${r(wl + 8)}L${r(x - tw * 0.45)},${r(top)}H${r(x + tw * 0.45)}L${r(x + tw * 0.8)},${r(wl + 8)}Z`} fill={INK} />
        ))}
        <Flow d={`M${r(a)},${r(top + 4)}V${r(wl)}M${r(z)},${r(top + 4)}V${r(wl)}`} w={small ? 2 : 3} />
      </>
    ),
    marks: [
      [a, H * 0.24, W * 0.235, H * 0.14],
      [a + reach * 0.62, H * 0.42, W * 0.5, H * 0.2],
      [W * 0.5, road, W * 0.5, H * 0.77],
      [z + reach, road + H * 0.12, W * 0.93, H * 0.78],
    ],
  };
}

function truss({ W, H, small }: Size): Art {
  const t = trusses.pratt as unknown as { h: number; n: [number, number][]; m: [number, number, number][] };
  const span = 8;
  const k = (W * 0.86) / span;
  const base = H * 0.72;
  const x = (v: number) => W * 0.07 + v * k;
  const y = (v: number) => base - v * Math.min(k, (H * 0.5) / t.h);
  const [red, ink] = [t.m.filter((m) => m[2] < -0.005), t.m.filter((m) => m[2] >= -0.005)];
  const line = (m: [number, number, number]) => `M${r(x(t.n[m[0]][0]))},${r(y(t.n[m[0]][1]))}L${r(x(t.n[m[1]][0]))},${r(y(t.n[m[1]][1]))}`;
  const w = (f: number) => (small ? 1.2 : 2) + Math.abs(f) * (small ? 4 : 8);
  return {
    art: (
      <>
        <Water W={W} y={H * 0.9} h={H * 0.1} />
        <Block d={`M0,${r(base + 8)}H${r(W * 0.085)}V${r(H * 0.95)}H0Z`} />
        <Block d={`M${W},${r(base + 8)}H${r(W * 0.915)}V${r(H * 0.95)}H${W}Z`} />
        {ink.map((m, i) => <path key={i} d={line(m)} stroke={INK} strokeWidth={r(w(m[2]))} fill="none" />)}
        {red.map((m, i) => <path key={i} d={line(m)} stroke={RED} strokeWidth={r(w(m[2]))} fill="none" />)}
        {t.n.map(([a, b], i) => <circle key={i} cx={r(x(a))} cy={r(y(b))} r={small ? 3 : 5.5} fill="#fff" stroke={INK} strokeWidth={small ? 1.4 : 2} />)}
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M${r(x(i + 1))},${r(base + (small ? 8 : 14))}v${small ? 14 : 30}m${small ? -3 : -5},${small ? -4 : -8}l${small ? 3 : 5},${small ? 5 : 9}l${small ? 3 : 5},${small ? -5 : -9}`} stroke="#5a6875" strokeWidth={small ? 1.4 : 2} fill="none" />
        ))}
      </>
    ),
    marks: [
      [x(3.5), y(t.h), W * 0.45, H * 0.1],
      [x(4.5), y(0), W * 0.55, H * 0.93],
      [x(5), y(t.h * 0.45), W * 0.645, H * 0.1],
      [x(6.5), y(t.h * 0.5), W * 0.755, H * 0.1],
      [x(0.55), y(t.h * 0.55), W * 0.06, H * 0.28],
      [x(2), y(t.h), W * 0.24, H * 0.1],
    ],
  };
}

function arch({ W, H, small }: Size): Art {
  const road = H * 0.24;
  const spring = H * 0.8;
  const crown = road + H * 0.06;
  const [a, z] = [W * 0.2, W * 0.8];
  const ctrl = 2 * crown - spring;
  const at = (x: number) => { const t = (x - a) / (z - a); return (1 - t) ** 2 * spring + 2 * (1 - t) * t * ctrl + t * t * spring; };
  const rib = small ? 7 : 14;
  const cols: string[] = [];
  const n = small ? 11 : 17;
  for (let i = 1; i < n; i++) { const x = a + ((z - a) * i) / n; if (at(x) - road > 9) cols.push(`M${r(x)},${road}V${r(at(x))}`); }
  const hill = (d: 1 | -1) => { const X = (v: number) => (d === 1 ? v * W : W - v * W); return `M${X(0)},${r(road + 4)}L${r(X(0.1))},${r(road + 4)}L${r(X(0.135))},${r(H * 0.5)}L${r(X(0.17))},${r(H * 0.62)}L${r(X(0.2))},${r(spring - rib * 1.2)}L${r(X(0.215))},${r(spring + rib * 1.3)}L${r(X(0.25))},${r(H * 0.93)}L${r(X(0.27))},${H}H${X(0)}Z`; };
  const push = (x: number, d: 1 | -1) => { const l = small ? 24 : 58; const [dx, dy] = [-d * l * 0.62, l * 0.78]; const [ex, ey] = [x + dx, spring + dy]; return `M${r(x - d * 6)},${r(spring + 8)}L${r(ex)},${r(ey)}`; };
  return {
    art: (
      <>
        <Water W={W} y={H * 0.94} h={H * 0.06} />
        <path d={hill(1)} fill="#e3e8ed" stroke="#9aa6b2" strokeWidth="1.4" />
        <path d={hill(-1)} fill="#e3e8ed" stroke="#9aa6b2" strokeWidth="1.4" />
        <Ink d={cols.join('')} w={small ? 1.4 : 2.4} />
        <Ink d={`M${r(a)},${r(spring)}Q${W / 2},${r(ctrl)} ${r(z)},${r(spring)}`} w={rib} />
        <Ink d={`M0,${road}H${W}`} w={small ? 4 : 8} />
        <Flow d={`M${W / 2},${r(crown)}Q${r(W / 2 - (z - a) / 4)},${r(crown)} ${r(a)},${r(spring)}M${W / 2},${r(crown)}Q${r(W / 2 + (z - a) / 4)},${r(crown)} ${r(z)},${r(spring)}`} w={small ? 2 : 3.4} />
        {[push(a, 1), push(z, -1)].map((d) => <path key={d} d={d} stroke={RED} strokeWidth={small ? 2.4 : 4} markerEnd={head(small)} fill="none" />)}
      </>
    ),
    marks: [
      [W * 0.33, at(W * 0.33), W * 0.4, H * 0.72],
      [W * 0.5, crown, W * 0.5, H * 0.5],
      [a + ((z - a) * (small ? 9 : 14)) / n, (road + at(a + ((z - a) * (small ? 9 : 14)) / n)) / 2, W * 0.62, H * 0.6],
      [z, spring, W * 0.7, H * 0.86],
      [W * 0.115, H * 0.72, W * 0.07, H * 0.5],
      [W * 0.62, road, W * 0.62, H * 0.09],
    ],
  };
}

function beam({ W, H, small }: Size): Art {
  const road = H * 0.4;
  const d = H * 0.11;
  const wl = H * 0.86;
  const xs = [0.09, 0.36, 0.64, 0.91].map((v) => v * W);
  const bend = (a: number, b: number) => `Q${r((a + b) / 2)},${r(road + d + H * 0.075)} ${r(b)},${r(road + d)}`;
  return {
    art: (
      <>
        <Water W={W} y={wl} h={H - wl} />
        <Block d={`M0,${r(road)}H${r(W * 0.075)}V${r(road + d + 6)}H${r(W * 0.115)}V${r(wl + 8)}H0Z`} />
        <Block d={`M${W},${r(road)}H${r(W * 0.925)}V${r(road + d + 6)}H${r(W * 0.885)}V${r(wl + 8)}H${W}Z`} />
        {xs.slice(1, 3).map((x) => <Block key={x} d={`M${r(x - W * 0.03)},${r(road + d + 6)}h${r(W * 0.06)}v${r(H * 0.05)}h${r(-W * 0.017)}V${r(wl + 8)}h${r(-W * 0.026)}V${r(road + d + 6 + H * 0.05)}h${r(-W * 0.017)}Z`} />)}
        <path d={`M${r(xs[0] - 8)},${r(road)}H${r(xs[3] + 8)}V${r(road + d)}H${r(xs[0] - 8)}Z`} fill="#fff" stroke={INK} strokeWidth={small ? 1.6 : 2.6} />
        <Ink d={xs.slice(0, 3).map((x, i) => Array.from({ length: small ? 5 : 8 }, (_, j) => `M${r(x + ((xs[i + 1] - x) * (j + 0.5)) / (small ? 5 : 8))},${r(road)}v${r(d)}`).join('')).join('')} w={0.9} />
        <Ink d={`M0,${r(road - 3)}H${W}`} w={small ? 5 : 9} />
        <Ink d={xs.map((x) => `M${r(x - 7)},${r(road + d + 6)}l7,-6l7,6z`).join('')} w={1.2} fill={INK} />
        <path d={`M${r(xs[1])},${r(road + d)}${bend(xs[1], xs[2])}`} stroke={RED} strokeWidth={small ? 1.6 : 2.4} strokeDasharray="7 5" fill="none" />
        <Flow d={`M${W / 2},${r(road + d / 2)}H${r(xs[1])}V${r(wl)}M${W / 2},${r(road + d / 2)}H${r(xs[2])}V${r(wl)}`} w={small ? 2 : 3.2} />
        <path d={`M${W / 2},${r(road - H * 0.28)}V${r(road - H * 0.05)}`} stroke={RED} strokeWidth={small ? 2.6 : 4} markerEnd={head(small)} />
      </>
    ),
    marks: [
      [W * 0.25, road - 4, W * 0.2, H * 0.16],
      [W * 0.78, road + d * 0.6, W * 0.78, H * 0.16],
      [xs[2], road + d + 3, W * 0.72, H * 0.68],
      [xs[1], H * 0.72, W * 0.27, H * 0.74],
      [W * 0.05, H * 0.7, W * 0.145, H * 0.74],
    ],
  };
}

function cantilever({ W, H, small }: Size): Art {
  const wl = H * 0.86;
  const road = H * 0.56;
  const peak = H * 0.13;
  const [a, z] = [W * 0.29, W * 0.71];
  const [e, f] = [W * 0.06, W * 0.94];
  const [p, q] = [W * 0.42, W * 0.58];
  const hangH = H * 0.13;
  const topAt = (x: number) => {
    const seg: [number, number, number, number][] = [[e, road - H * 0.09, a, peak], [a, peak, p, road - hangH], [p, road - hangH, q, road - hangH], [q, road - hangH, z, peak], [z, peak, f, road - H * 0.09]];
    const g = seg.find(([x0, , x1]) => x >= x0 - 0.01 && x <= x1 + 0.01)!;
    const t = (x - g[0]) / (g[2] - g[0]);
    const lin = g[1] + (g[3] - g[1]) * t;
    return g[0] === p ? lin : lin + Math.sin(Math.PI * t) * H * 0.06; // the chords curve in
  };
  const web: string[] = [];
  // panel points, so that a joint stands over each main pier and at each end of the middle span
  const [l, m, k] = small ? [6, 3, 4] : [9, 5, 6];
  const xs = [e];
  for (const [to, panels] of [[a, l], [p, m], [q, k], [z, m], [f, l]]) { const from = xs[xs.length - 1]; for (let i = 1; i <= panels; i++) xs.push(from + ((to - from) * i) / panels); }
  const n = xs.length - 1;
  xs.forEach((x, i) => {
    web.push(`M${r(x)},${r(topAt(x))}V${road}`);
    if (i < n) web.push(i % 2 ? `M${r(x)},${road}L${r(xs[i + 1])},${r(topAt(xs[i + 1]))}` : `M${r(x)},${r(topAt(x))}L${r(xs[i + 1])},${road}`);
  });
  const chord = (from: number, to: number) => { const l = xs.filter((x) => x >= Math.min(from, to) - 0.1 && x <= Math.max(from, to) + 0.1); return (to < from ? l.reverse() : l).map((x, i) => `${i ? 'L' : 'M'}${r(x)},${r(topAt(x))}`).join(''); };
  return {
    art: (
      <>
        <Water W={W} y={wl} h={H - wl} />
        {[[e, 0.026], [a, 0.04], [z, 0.04], [f, 0.026]].map(([x, w]) => <Block key={x} d={`M${r(x - (w * W) / 2)},${r(road + 7)}h${r(w * W)}l${r(w * W * 0.15)},${r(wl + 8 - road - 7)}h${r(-w * W * 1.3)}Z`} />)}
        <Ink d={web.join('')} w={small ? 0.9 : 1.4} />
        <Ink d={chord(e, f)} w={small ? 2.6 : 4.5} />
        <Ink d={`M${r(e)},${road}H${r(f)}`} w={small ? 3 : 5} />
        <Ink d={`M0,${r(road)}H${W}`} w={small ? 2 : 3} />
        <Ink d={`M${r(a)},${peak}V${road}M${r(z)},${peak}V${road}`} w={small ? 3.4 : 6} />
        <path d={`M${r(p)},${r(road - hangH - 8)}V${r(road + 10)}M${r(q)},${r(road - hangH - 8)}V${r(road + 10)}`} stroke={RED} strokeWidth={small ? 1.8 : 2.6} strokeDasharray="5 4" />
        <Flow d={`${chord(p, a)}V${r(wl)}${chord(q, z)}V${r(wl)}`} w={small ? 2 : 3.2} />
        <path d={`M${W / 2},${r(road - H * 0.42)}V${r(road - hangH - 6)}`} stroke={RED} strokeWidth={small ? 2.6 : 4} markerEnd={head(small)} />
      </>
    ),
    marks: [
      [a - (a - e) * 0.42, topAt(a - (a - e) * 0.42), W * 0.13, H * 0.17],
      [a + (p - a) * 0.4, topAt(a + (p - a) * 0.4), W * 0.385, H * 0.14],
      [W * 0.5, road, W * 0.5, H * 0.72],
      [z, H * 0.72, W * 0.64, H * 0.76],
      [f, H * 0.72, W * 0.87, H * 0.76],
    ],
  };
}

function swing({ W, H, small }: Size): Art {
  // seen from above: the span turned open, a ship passing on one side of the pivot
  const cy = H * 0.5;
  const c = W / 2;
  const L = Math.min(W * 0.2, H * 0.42);
  const w = small ? 12 : 26;
  const deck = (x0: number, x1: number) => <><rect x={r(x0)} y={r(cy - w / 2)} width={r(x1 - x0)} height={w} fill="#fff" stroke={INK} strokeWidth={small ? 1.6 : 2.4} /><path d={`M${r(x0)},${cy}H${r(x1)}`} stroke={INK} strokeWidth="1.2" strokeDasharray="10 8" /></>;
  const bank = W * 0.19;
  return {
    art: (
      <>
        <Water W={W} y={0} h={H} />
        <path d={`M0,0H${r(bank)}Q${r(bank + 14)},${cy} ${r(bank)},${H}H0ZM${W},0H${r(W - bank)}Q${r(W - bank - 14)},${cy} ${r(W - bank)},${H}H${W}Z`} fill="#e9edf1" stroke="#9aa6b2" strokeWidth="1.4" />
        {deck(0, c - L)}
        {deck(c + L, W)}
        {[c - L, c + L].map((x) => <path key={x} d={`M${r(x)},${r(cy - w)}V${r(cy + w)}`} stroke={INK} strokeWidth={small ? 5 : 10} />)}
        <path d={`M${r(c)},${r(cy - L - w * 0.6)}l${r(w * 0.75)},${r(w * 0.9)}V${r(cy + L - w * 0.3)}l${r(-w * 0.75)},${r(w * 0.9)}l${r(-w * 0.75)},${r(-w * 0.9)}V${r(cy - L + w * 0.3)}Z`} fill="none" stroke="#5a6875" strokeWidth={small ? 1.4 : 2} strokeDasharray="6 4" />
        <circle cx={c} cy={cy} r={small ? 13 : 26} fill="#d5dce3" stroke={INK} strokeWidth={small ? 1.6 : 2.4} />
        <g className={s.turn} style={{ transformOrigin: `${c}px ${cy}px` }}>{deck(c - L, c + L)}<circle cx={c} cy={cy} r={small ? 4 : 7} fill={RED} /></g>
        <path d={`M${r(c + L * 0.72)},${r(cy + L * 0.72)}A${r(L * 1.02)},${r(L * 1.02)} 0 0 1 ${r(c + w * 1.1)},${r(cy + L * 1.0)}`} stroke={RED} strokeWidth={small ? 1.8 : 3} fill="none" markerEnd={head(small)} />
        <g className={s.sail} style={{ ['--sail' as string]: `${-(H + 90)}px` }}>
          <path transform={`translate(${r(c - L / 2)},${H + 40}) scale(${small ? 0.6 : 1.1})`} d="M0,-34Q15,-12 13,34H-13Q-15,-12 0,-34ZM-7,6h14v16h-14z" fill={INK} stroke="#fff" strokeWidth="1.4" />
        </g>
      </>
    ),
    marks: [
      [c + (small ? 9 : 18), cy + (small ? 9 : 18), c + L * 0.5, cy + L * 0.42],
      [c, cy - L * 0.6, c + L * 0.42, cy - L * 0.72],
      [c + L, cy - w * 0.8, c + L + (small ? 22 : 60), cy - L * 0.62],
      [c - L * 0.62, cy - L * 0.55, c - L * 0.98, cy - L * 0.72],
    ],
  };
}

/** a trestle: from the side a row of braced frames in a valley, beside it one frame from the front */
function trestle({ W, H, small }: Size): Art {
  const road = H * 0.24;
  const split = small ? W : W * 0.64; // a phone gets the side view alone, over the frame
  const h1 = small ? H * 0.52 : H;
  const floor = h1 * 0.93;
  const ground = (x: number) => { const u = Math.abs(x / split - 0.5) * 2; return road + (floor - road) * Math.min(1, Math.max(0, 1.12 - u ** 2.6 * 1.25)); };
  const step = small ? 34 : 62;
  const deep = small ? 5 : 9;
  const bents: number[] = [];
  for (let x = split / 2 - Math.floor(split / 2 / step) * step; x < split; x += step) if (ground(x) - road > deep * 2.4) bents.push(x);
  const legs: string[] = [];
  const girts: string[] = [];
  bents.forEach((x, i) => {
    legs.push(`M${r(x)},${r(road + deep)}V${r(ground(x))}`);
    const next = bents[i + 1];
    if (next == null) return;
    const storey = small ? 34 : 56;
    for (let y = road + deep + storey; y < Math.min(ground(x), ground(next)) - 6; y += storey) {
      girts.push(`M${r(x)},${r(y)}H${r(next)}`);
      if (i % 2 === 0) girts.push(`M${r(x)},${r(y)}L${r(next)},${r(y - storey)}M${r(x)},${r(y - storey)}L${r(next)},${r(y)}`);
    }
  });
  const land = `M0,${r(road + deep)}${Array.from({ length: 41 }, (_, i) => `L${r((split * i) / 40)},${r(Math.max(road + deep, ground((split * i) / 40)))}`).join('')}V${r(h1)}H0Z`;
  // the frame from the front: four posts, the outer ones leaning, cap above and sill below
  const cx = small ? W * 0.5 : W * 0.84;
  const top = small ? h1 + H * 0.1 : road;
  const foot = small ? H * 0.95 : floor;
  const half = (y: number) => (small ? 34 : 52) + ((y - top) / (foot - top)) * (small ? 40 : 66);
  const cap = top + (small ? 9 : 16);
  const posts = [-1, -0.38, 0.38, 1].map((k) => `M${r(cx + k * half(cap))},${r(cap)}L${r(cx + k * half(foot))},${r(foot)}`).join('');
  const levels = [cap, cap + (foot - cap) / 2, foot];
  const sway = [0, 1].map((i) => { const [a, b] = [levels[i], levels[i + 1]]; return `M${r(cx - half(a))},${r(a)}L${r(cx + half(b))},${r(b)}M${r(cx + half(a))},${r(a)}L${r(cx - half(b))},${r(b)}`; }).join('');
  const w = small ? 4 : 7;
  // points on the frame for the balloons: a brace a quarter of the way down, the right-hand post
  const brace: [number, number] = [cx - half(cap) + 0.25 * (half(cap) + half(levels[1])), cap + 0.25 * (levels[1] - cap)];
  const leg = (y: number): [number, number] => [cx + half(y), y];
  const b0 = bents[Math.floor(bents.length / 2)];
  const b1 = bents[Math.floor(bents.length / 2) + 1] ?? b0;
  return {
    art: (
      <>
        <Block d={land} />
        <Ink d={girts.join('')} w={small ? 1 : 1.5} />
        <Ink d={legs.join('')} w={small ? 2.6 : 5} />
        <Ink d={`M0,${r(road + deep / 2)}H${r(split)}`} w={deep} />
        <Ink d={`M0,${r(road - (small ? 2.5 : 4))}H${r(split)}`} w={small ? 2 : 3} />
        <Flow d={bents.filter((_, i) => i % 2 === 1).map((x) => `M${r(x)},${r(road + deep)}V${r(ground(x))}`).join('')} w={small ? 2 : 3} />
        <Block d={small ? `M${r(cx - 100)},${r(foot + 3)}H${r(cx + 100)}V${H}H${r(cx - 100)}Z` : `M${r(cx - 150)},${r(foot + 5)}H${r(cx + 150)}V${H}H${r(cx - 150)}Z`} />
        <Ink d={sway} w={small ? 1.4 : 2.4} />
        <Ink d={posts} w={w} />
        <Ink d={`M${r(cx - half(cap) - 8)},${r(cap)}H${r(cx + half(cap) + 8)}M${r(cx - half(levels[1]) - 4)},${r(levels[1])}H${r(cx + half(levels[1]) + 4)}M${r(cx - half(foot) - 8)},${r(foot)}H${r(cx + half(foot) + 8)}`} w={w * 1.1} />
        <Ink d={[-0.62, -0.42, 0.42, 0.62].map((k) => { const x = cx + k * half(cap); const s0 = small ? 6 : 10; return `M${r(x - s0 / 2)},${r(cap - w / 2 - s0)}h${s0}v${s0}h${-s0}z`; }).join('')} w={1.2} fill="#fff" />
        <Ink d={`M${r(cx - half(cap) - (small ? 10 : 18))},${r(cap - w / 2 - (small ? 8.5 : 14))}H${r(cx + half(cap) + (small ? 10 : 18))}`} w={small ? 4 : 7} />
        <Ink d={[-0.5, 0.5].map((k) => `M${r(cx + k * half(cap))},${r(cap - w / 2 - (small ? 10 : 17))}v${small ? -4 : -8}`).join('')} w={small ? 3 : 5} />
      </>
    ),
    marks: small
      ? [
          [b0, road + H * 0.12, W * 0.38, H * 0.045],
          [cx - half(cap), cap, W * 0.16, h1 + H * 0.05],
          [...leg(levels[1] + H * 0.07), W * 0.88, H * 0.8],
          [...brace, W * 0.12, H * 0.74],
          [(b0 + b1) / 2, road + deep / 2, W * 0.62, H * 0.045],
          [cx + half(cap), cap - 12, W * 0.86, h1 + H * 0.05],
        ]
      : [
          [b0, road + H * 0.2, W * 0.255, H * 0.09],
          [cx - half(cap) - 4, cap, W * 0.7, H * 0.13],
          [...leg(levels[1] + H * 0.12), W * 0.965, H * 0.72],
          [...brace, W * 0.7, H * 0.56],
          [(b0 + b1) / 2, road + deep / 2, W * 0.4, H * 0.09],
          [cx + half(cap) + 14, cap - 16, W * 0.955, H * 0.13],
        ],
  };
}

/** a viaduct: many equal spans across a valley, each pair of arches leaning on the pier between them */
function viaduct({ W, H, small }: Size): Art {
  const road = H * 0.2;
  const n = small ? 5 : 8;
  const a = W * 0.075;
  const z = W * 0.925;
  const step = (z - a) / n;
  const pier = small ? 12 : 26;
  const rise = step / 2 - pier / 2;
  const spring = road + (small ? 12 : 20) + rise;
  const floor = H * 0.9;
  const ground = (x: number) => { const u = Math.abs(x / W - 0.5) * 2; return Math.min(floor, spring + 6 + (floor - spring) * Math.max(0, 1.18 - u ** 2 * 1.35)); };
  const arches = Array.from({ length: n }, (_, i) => a + i * step);
  const holes = arches.map((x) => { const [l, e] = [x + pier / 2, x + step - pier / 2]; return `M${r(l)},${r(H)}V${r(spring)}A${r(rise)},${r(rise)} 0 0 1 ${r(e)},${r(spring)}V${r(H)}Z`; }).join('');
  const land = `M0,${r(road + 10)}H${r(W * 0.045)}L${r(a + pier)},${r(spring + 8)}${Array.from({ length: 33 }, (_, i) => { const x = a + pier + ((z - a - 2 * pier) * i) / 32; return `L${r(x)},${r(ground(x))}`; }).join('')}L${r(z - pier)},${r(spring + 8)}L${r(W * 0.955)},${r(road + 10)}H${W}V${H}H0Z`;
  const mid = arches[Math.floor(n / 2)];
  const flow = arches.slice(1).map((x) => `M${r(x + step / 2)},${r(spring - rise - 5)}Q${r(x + pier * 0.4)},${r(spring - rise * 0.75)} ${r(x)},${r(spring + 8)}M${r(x - step / 2)},${r(spring - rise - 5)}Q${r(x - pier * 0.4)},${r(spring - rise * 0.75)} ${r(x)},${r(spring + 8)}M${r(x)},${r(spring + 8)}V${r(ground(x) + 4)}`).join('');
  return {
    art: (
      <>
        <path d={`M0,${r(road)}H${W}V${H}H0Z${holes}`} fillRule="evenodd" fill="#e9edf1" stroke={INK} strokeWidth={small ? 1.3 : 2} />
        <path d={land} fill="#d5dce3" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d={`M${r(W * 0.43)},${r(floor + 3)}h${r(W * 0.14)}v${r(H * 0.05)}h${r(-W * 0.14)}z`} fill="#b9d0de" />
        <Ink d={`M0,${r(road)}H${W}`} w={small ? 5 : 9} />
        <Flow d={flow} w={small ? 1.8 : 2.8} />
      </>
    ),
    marks: small
      ? [
          [mid, (spring + ground(mid)) / 2, W * 0.36, H * 0.83],
          [mid + step / 2, spring - rise, W * 0.6, H * 0.07],
          [mid - step / 2, road, W * 0.3, H * 0.07],
          [W * 0.03, road + 20, W * 0.09, H * 0.62],
        ]
      : [
          [mid, (spring + ground(mid)) / 2 + 6, W * 0.435, H * 0.78],
          [mid + step / 2, spring - rise - 2, W * 0.6, H * 0.08],
          [mid - step / 2, road, W * 0.38, H * 0.08],
          [W * 0.035, road + 40, W * 0.1, H * 0.78],
        ],
  };
}

const DRAW: Record<string, (z: Size) => Art> = { suspension, 'cable-stayed': stayed, truss, arch, beam, cantilever, swing, trestle, viaduct };
const SHAPE: Record<string, [number, number]> = { suspension: [400, 230], 'cable-stayed': [400, 230], truss: [380, 220], arch: [420, 250], beam: [340, 210], cantilever: [380, 220], swing: [420, 270], trestle: [440, 460], viaduct: [430, 240] };

function Balloons({ marks, small }: { marks: Mark[]; small: boolean }) {
  const R = small ? 9.5 : 15;
  return (
    <>
      {marks.map(([px, py, bx, by], i) => {
        const d = Math.hypot(px - bx, py - by) || 1;
        return (
          <g key={i}>
            <path d={`M${r(bx + ((px - bx) / d) * R)},${r(by + ((py - by) / d) * R)}L${r(px)},${r(py)}`} stroke={INK} strokeWidth={small ? 1 : 1.4} />
            <circle cx={r(px)} cy={r(py)} r={small ? 2.2 : 3.4} fill={INK} />
            <circle cx={r(bx)} cy={r(by)} r={R} fill="#fff" stroke={INK} strokeWidth={small ? 1.3 : 1.8} />
            <text x={r(bx)} y={r(by + R * 0.38)} textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize={small ? 13 : 20} fill={INK}>{i + 1}</text>
          </g>
        );
      })}
    </>
  );
}

const Head = ({ small }: { small: boolean }) => (
  <defs>
    <marker id={small ? 'tpHeadS' : 'tpHead'} viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.4" markerHeight="4.4" orient="auto-start-reverse">
      <path d="M0,0L10,5L0,10Z" fill={RED} />
    </marker>
  </defs>
);

export function hasParts(slug: string) {
  return slug in DRAW;
}

export default function TypeParts({ slug, label, caption }: { slug: string; label: string; caption: ReactNode }) {
  const draw = DRAW[slug];
  const [h, hs] = SHAPE[slug];
  const big = draw({ W: 1180, H: h, small: false });
  const tiny = draw({ W: 400, H: hs, small: true });
  return (
    <figure className="m-0 flex flex-col gap-2">
      <div role="img" aria-label={label}>
        <svg className={s.desk} viewBox={`0 0 1180 ${h}`} aria-hidden="true" style={{ width: '100%', height: 'auto', overflow: 'hidden' }}><Head small={false} />{big.art}<Balloons marks={big.marks} small={false} /></svg>
        <svg className={s.phone} viewBox={`0 0 400 ${hs}`} aria-hidden="true" style={{ width: '100%', height: 'auto', overflow: 'hidden' }}><Head small />{tiny.art}<Balloons marks={tiny.marks} small /></svg>
      </div>
      <figcaption className="text-[15px] text-ink-2">{caption}</figcaption>
    </figure>
  );
}
