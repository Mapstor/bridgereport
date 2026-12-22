import type { ReactNode } from 'react';
import { Liberty, LIBERTY_FT } from './GreatBridge';
import s from './look.module.css';

// Heights side by side, one scale: the towers of the tallest bridges out of the water, or the roads
// of the highest ones over their canyons. The Statue of Liberty closes the row.

export type Tower = 'portal' | 'y' | 'diamond' | 'mast';
export interface HeightItem {
  key: string;
  /** short name, split over the lines it is printed on */
  lines: string[];
  ft: number;
  about?: boolean;
  href: string;
  tower?: Tower;
  /** what carries the road over the canyon */
  carry?: 'arch' | 'truss' | 'hung';
}

const INK = '#17212b';
const RED = '#c62828';
const FONT = 'var(--font-barlow), Barlow, sans-serif';
const COND = "var(--font-barlow-cond), 'Barlow Condensed', sans-serif";
const r = (v: number) => Math.round(v * 10) / 10;
const n = (v: number) => v.toLocaleString('en-US');

/** a tower seen along the road: feet at (x, y), h high */
function TowerShape({ kind, x, y, h, w }: { kind: Tower; x: number; y: number; h: number; w: number }): ReactNode {
  const top = y - h;
  const road = y - h * 0.31;
  const half = w / 2;
  let d = '';
  if (kind === 'portal') {
    const t = half * 0.72;
    d = `M${r(x - half)},${y}L${r(x - t)},${top}M${r(x + half)},${y}L${r(x + t)},${top}`;
    for (const u of [0.98, 0.8, 0.62, 0.46]) {
      const yy = r(y - h * u);
      const ww = half - (half - t) * u;
      d += `M${r(x - ww)},${yy}H${r(x + ww)}`;
    }
    d += `M${r(x - half * 0.94)},${r(y - h * 0.06)}L${r(x + half * 0.88)},${r(road + h * 0.03)}M${r(x + half * 0.94)},${r(y - h * 0.06)}L${r(x - half * 0.88)},${r(road + h * 0.03)}`;
  } else if (kind === 'y') {
    d = `M${r(x - half)},${y}L${x},${r(y - h * 0.62)}V${top}M${r(x + half)},${y}L${x},${r(y - h * 0.62)}`;
  } else if (kind === 'diamond') {
    d = `M${r(x - half * 0.35)},${y}L${r(x - half)},${r(road + 2)}L${x},${r(y - h * 0.72)}V${top}M${r(x + half * 0.35)},${y}L${r(x + half)},${r(road + 2)}L${x},${r(y - h * 0.72)}`;
  } else d = `M${x},${y}V${top}`;
  const sw = kind === 'mast' ? Math.max(4, w * 0.2) : Math.max(2.4, w * 0.1);
  return (
    <>
      <path d={d} stroke={INK} strokeWidth={r(sw)} fill="none" strokeLinejoin="round" />
      <path d={`M${r(x - half * 1.25)},${r(road)}H${r(x + half * 1.25)}`} stroke={INK} strokeWidth={Math.max(3, r(w * 0.11))} />
    </>
  );
}

/** a slot of canyon with the road across its top */
function Slot({ x, y, h, w, carry }: { x: number; y: number; h: number; w: number; carry: 'arch' | 'truss' | 'hung' }): ReactNode {
  const top = y - h;
  const b = w * 0.17;
  const wall = (d: 1 | -1) => `M${r(x - (d * w) / 2)},${y + 2}V${r(top + 4)}L${r(x - d * w * 0.36)},${r(top + 4)}L${r(x - d * w * 0.3)},${r(top + h * 0.34)}L${r(x - d * w * 0.24)},${r(top + h * 0.4)}L${r(x - d * w * 0.2)},${r(top + h * 0.78)}L${r(x - d * b)},${y + 2}Z`;
  const rise = Math.min(h * 0.16, w * 0.22);
  return (
    <>
      <path d={`${wall(1)}${wall(-1)}`} fill="#e3e8ed" stroke="#9aa6b2" strokeWidth="1" />
      <path d={`M${r(x - b)},${y}H${r(x + b)}`} stroke="#8fb3c9" strokeWidth="5" />
      {carry === 'arch' && <path d={`M${r(x - w * 0.31)},${r(top + rise * 1.5)}Q${x},${r(top - rise * 0.75)} ${r(x + w * 0.31)},${r(top + rise * 1.5)}`} stroke={INK} strokeWidth="1.8" fill="none" />}
      {carry === 'truss' && (
        <path d={`M${r(x - w * 0.36)},${r(top + rise * 0.55)}H${r(x + w * 0.36)}${Array.from({ length: 8 }, (_, i) => `M${r(x + w * (i * 0.09 - 0.36))},${r(top)}l${r(w * 0.045)},${r(rise * 0.55)}l${r(w * 0.045)},${r(-rise * 0.55)}`).join('')}`} stroke={INK} strokeWidth="1.3" fill="none" />
      )}
      {carry === 'hung' && <path d={`M${r(x - w * 0.46)},${r(top)}L${r(x - w * 0.31)},${r(top - rise * 0.62)}Q${x},${r(top + rise * 0.5)} ${r(x + w * 0.31)},${r(top - rise * 0.62)}L${r(x + w * 0.46)},${r(top)}M${r(x - w * 0.31)},${r(top - rise * 0.62)}V${r(top + rise * 0.5)}M${r(x + w * 0.31)},${r(top - rise * 0.62)}V${r(top + rise * 0.5)}`} stroke={INK} strokeWidth="1.8" fill="none" />}
      <path d={`M${r(x - w / 2)},${r(top)}H${r(x + w / 2)}`} stroke={INK} strokeWidth="4" />
    </>
  );
}

function Row({ items, what, W, H, fs, names }: { items: HeightItem[]; what: 'tall' | 'high'; W: number; H: number; fs: number; names: boolean }) {
  const col = W / (items.length + 1);
  const k = H / Math.max(...items.map((i) => i.ft));
  const base = fs * (items.some((i) => i.carry === 'hung') ? 2.7 : 2) + H;
  const foot = names ? fs * 4.4 : fs * 2.6;
  const w = what === 'tall' ? Math.min(col * 0.44, 46) : col * 0.86;
  const lib = LIBERTY_FT * k;
  return (
    <svg viewBox={`0 0 ${W} ${r(base + foot)}`} aria-hidden="true" className="block h-auto w-full overflow-hidden">
      {what === 'tall' && <rect x="0" y={base} width={W} height={r(fs * 0.9)} fill="#cfdfe9" />}
      {items.map((it, i) => {
        const x = r(col * (i + 0.5));
        const h = it.ft * k;
        const red = i === 0;
        return (
          <a key={it.key} href={it.href} className={s.riverPick} tabIndex={-1}>
            <title>{`${it.lines.join(' ')}: ${it.about ? 'about ' : ''}${n(it.ft)} feet`}</title>
            <rect x={r(col * i)} y="0" width={r(col)} height={r(base + foot)} fill="transparent" />
            <g className={s.gbTower} style={{ animationDelay: `${(i * 0.16).toFixed(2)}s` }}>
              {what === 'tall' ? <TowerShape kind={it.tower ?? 'portal'} x={x} y={base} h={h} w={w} /> : <Slot x={x} y={base} h={h} w={w} carry={it.carry ?? 'arch'} />}
            </g>
            {what === 'high' && <path d={`M${x},${base - 3}V${r(base - h + 5)}`} stroke={RED} strokeWidth={red ? 2.4 : 1.4} pathLength={1} className={s.gbCable} style={{ animationDelay: `${(1.2 + i * 0.16).toFixed(2)}s` }} />}
            <text x={x} y={r(base - h - fs * (it.carry === 'hung' ? 1.15 : 0.45))} textAnchor="middle" fontFamily={COND} fontWeight="700" fontSize={r(fs * 1.25)} fill={red ? RED : INK} className={s.gbDim} style={{ animationDelay: `${(1.4 + i * 0.16).toFixed(2)}s` }}>
              {n(it.ft)}{names ? ' ft' : ''}
            </text>
            {names ? (
              it.lines.map((l, j) => (
                <text key={l} x={x} y={r(base + fs * (2.1 + j * 1.15))} textAnchor="middle" fontFamily={FONT} fontSize={fs} fontWeight={600} fill={INK}>
                  {l}
                </text>
              ))
            ) : (
              <text x={x} y={r(base + fs * 2.2)} textAnchor="middle" fontFamily={COND} fontSize={r(fs * 1.2)} fontWeight={700} fill={INK}>
                {i + 1}
              </text>
            )}
          </a>
        );
      })}
      <Liberty x={W - col * 0.5} y={base + 1} h={lib} />
      <text x={W - col * 0.5} y={r(base - lib - fs * 0.45)} textAnchor="middle" fontFamily={COND} fontWeight="700" fontSize={r(fs * 1.1)} fill="#5a6875">
        305{names ? ' ft' : ''}
      </text>
      {names &&
        ['Statue', 'of Liberty'].map((l, j) => (
          <text key={l} x={W - col * 0.5} y={r(base + fs * (2.1 + j * 1.15))} textAnchor="middle" fontFamily={FONT} fontSize={fs} fill="#3b4652">
            {l}
          </text>
        ))}
    </svg>
  );
}

export default function HeightRow({ items, what, label, caption }: { items: HeightItem[]; what: 'tall' | 'high'; label: string; caption: ReactNode }) {
  return (
    <figure className="m-0 flex flex-col gap-2">
      <div role="img" aria-label={label}>
        <div className={s.desk}>
          <Row items={items} what={what} W={1180} H={330} fs={14.5} names />
        </div>
        <div className={s.phone}>
          <Row items={items} what={what} W={400} H={210} fs={11.5} names={false} />
        </div>
      </div>
      <figcaption className="text-[15px] text-ink-2">{caption}</figcaption>
    </figure>
  );
}
