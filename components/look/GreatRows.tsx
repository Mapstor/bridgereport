import type { ReactNode } from 'react';
import s from './look.module.css';

// Several great bridges under each other at one scale: towers, cables and the road, each row a link.

export interface GreatRow {
  key: string;
  name: string;
  href: string;
  stayed: boolean;
  span: number;
  tower: number;
  under: number | null;
}

const INK = '#17212b';
const RED = '#c62828';
const FONT = 'var(--font-barlow), Barlow, sans-serif';
const COND = "var(--font-barlow-cond), 'Barlow Condensed', sans-serif";
const r = (v: number) => Math.round(v * 10) / 10;
const n = (v: number) => Math.round(v).toLocaleString('en-US');

function One({ b, W, k, fs, i }: { b: GreatRow; W: number; k: number; fs: number; i: number }): ReactNode {
  const wl = r(fs * 1.7 + b.tower * k);
  const H = r(wl + fs * 0.9);
  const mid = W / 2;
  const half = (b.span * k) / 2;
  const [a, z] = [mid - half, mid + half];
  const top = wl - b.tower * k;
  const road = r(wl - (b.under ?? b.tower * 0.3) * k - 1.5);
  const reach = Math.min(b.span * 0.31 * k, a - 2);
  const d: string[] = [];
  const step = fs * 0.55;
  if (b.stayed) {
    const c = Math.max(5, Math.round(half / step / 1.5));
    for (const x of [a, z]) for (const dir of [-1, 1]) for (let j = 1; j <= c; j++) d.push(`M${r(x)},${r(top + ((c - j) / c) * (road - top) * 0.34 + 1)}L${r(x + (dir * j * ((x === a ? dir : -dir) > 0 ? half - 3 : reach)) / c)},${road}`);
  } else {
    const ctrl = 2 * (road - 3) - top;
    const c = Math.floor((z - a) / step);
    for (let j = 1; j < c; j++) {
      const t = j / c;
      d.push(`M${r(a + t * (z - a))},${r((1 - t) * (1 - t) * top + 2 * (1 - t) * t * ctrl + t * t * top)}V${road}`);
    }
  }
  const cable = b.stayed ? '' : `M${r(a - reach)},${road}Q${r(a - reach * 0.42)},${r(top + (road - top) * 0.7)} ${r(a)},${r(top)}Q${mid},${r(2 * (road - 3) - top)} ${r(z)},${r(top)}Q${r(z + reach * 0.42)},${r(top + (road - top) * 0.7)} ${r(z + reach)},${road}`;
  const wait = (t: number) => ({ animationDelay: `${(t + i * 0.35).toFixed(2)}s` });
  const tw = Math.max(3, fs * 0.28);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="block h-auto w-full overflow-hidden">
      <rect x="0" y={wl} width={W} height={r(H - wl)} fill="#dfe9f0" />
      <path d={d.join('')} stroke={INK} strokeWidth="0.7" className={s.gbHang} style={wait(1.6)} fill="none" />
      {cable && <path d={cable} stroke={INK} strokeWidth="1.8" fill="none" pathLength={1} className={s.gbCable} style={wait(0.7)} />}
      <path d={`M${r(a - reach)},${road}H${r(z + reach)}`} stroke={INK} strokeWidth="3" className={s.gbDeck} style={wait(1)} />
      {[a, z].map((x) => (
        <path key={x} d={`M${r(x)},${wl + 2}V${r(top)}`} stroke={INK} strokeWidth={r(tw)} className={s.gbTower} style={wait(0)} />
      ))}
      <text x={r(a - fs * 0.7)} y={r(top + fs * 0.9)} textAnchor="end" fontFamily={COND} fontWeight="700" fontSize={r(fs * 1.25)} fill={RED}>
        {n(b.tower)} ft
      </text>
      <text x={mid} y={r(wl - (road < wl - fs * 1.6 ? fs * 0.35 : -fs * 0.7))} textAnchor="middle" fontFamily={FONT} fontSize={r(fs * 0.92)} fill="#3b4652">
        {n(b.span)} ft
      </text>
    </svg>
  );
}

export default function GreatRows({ rows, caption }: { rows: GreatRow[]; caption: ReactNode }) {
  const wide = Math.max(...rows.map((b) => b.span)) * 1.64;
  return (
    <figure className="m-0 flex flex-col gap-1">
      <ul className="m-0 list-none p-0">
        {rows.map((b, i) => (
          <li key={b.key} className="border-b border-rule pb-1 pt-2">
            <a href={b.href} className="group block text-ink no-underline" aria-label={`${b.name}: towers ${n(b.tower)} feet, main span ${n(b.span)} feet`}>
              <span className="font-cond text-[20px] font-bold underline decoration-1 underline-offset-2 group-hover:text-pencil md:text-[22px]">{b.name}</span>
              <span className={s.desk}><One b={b} W={1130} k={1130 / wide} fs={16} i={i} /></span>
              <span className={s.phone}><One b={b} W={380} k={380 / wide} fs={13} i={i} /></span>
            </a>
          </li>
        ))}
      </ul>
      <figcaption className="text-[15px] text-ink-2">{caption}</figcaption>
    </figure>
  );
}
