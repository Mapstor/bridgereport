import type { ReactNode } from 'react';
import trusses from '@/data/curated/trusses.json';
import s from './look.module.css';

// Smaller drawings of the type pages: truss patterns with their forces, cross-sections of beam
// bridges, cable patterns, the three ways a drawbridge opens, and bridges by decade.

const INK = '#17212b';
const RED = '#c62828';
const r = (v: number) => Math.round(v * 10) / 10;

type Truss = { h: number; n: [number, number][]; m: [number, number, number][] };

/** one pattern: red is pushed together, ink is pulled apart, thickness is the size of the force */
export function TrussPattern({ id, label }: { id: string; label: string }) {
  const t = (trusses as unknown as Record<string, Truss>)[id];
  const w = Math.max(...t.n.map((p) => p[0]));
  const [W, H] = [340, 118];
  const k = Math.min((W - 20) / w, (H - 24) / t.h);
  const x = (v: number) => W / 2 + (v - w / 2) * k;
  const y = (v: number) => H - 12 - v * k;
  const line = ([a, b]: number[]) => `M${r(x(t.n[a][0]))},${r(y(t.n[a][1]))}L${r(x(t.n[b][0]))},${r(y(t.n[b][1]))}`;
  const sorted = [...t.m].sort((a, b) => Math.abs(a[2]) - Math.abs(b[2]));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="block h-auto w-full">
      {sorted.map((m, i) => (
        <path key={i} d={line(m)} stroke={Math.abs(m[2]) < 0.015 ? '#9aa6b2' : m[2] < 0 ? RED : INK} strokeWidth={r(1.1 + Math.abs(m[2]) * 3.6)} fill="none" strokeLinecap="round" />
      ))}
      <path d={`M${r(x(0))},${r(y(0) + 2)}l-6,9h12zM${r(x(w))},${r(y(0) + 2)}l-6,9h12z`} fill={INK} />
    </svg>
  );
}

/** what a driver sees looking up from below, sawn through */
export function BeamSection({ code, label }: { code: string; label: string }) {
  const ink = { stroke: INK, strokeWidth: 1.8, fill: '#e3e8ed', strokeLinejoin: 'round' as const };
  const slab = 'M10,26H290V38H10Z';
  const I = (x: number, h = 44) => `M${x - 13},38h26v5h-10v${h - 10}h10v5h-26v-5h10v${-(h - 10)}h-10z`;
  const tee = (x: number) => `M${x - 34},26h68v11h-25v43h-18v-43h-25z`;
  const box = (x: number, w: number, h: number) => `M${x},${38}h${w}v${h}h${-w}zM${x + 8},${46}v${h - 16}h${w - 16}v${-(h - 16)}z`;
  const draw: Record<string, ReactNode> = {
    'Stringer/Multi-beam or Girder': <><path d={[40, 95, 150, 205, 260].map((x) => I(x)).join('')} {...ink} /><path d={slab} {...ink} /></>,
    Slab: <path d="M10,26H290V56H10Z" {...ink} />,
    'Box Beam - Multiple': <path d={[12, 81, 150, 219].map((x) => `M${x},28h69v40h-69zM${x + 9},38v20h51v-20z`).join('')} {...ink} fillRule="evenodd" />,
    'Tee Beam': <path d={[44, 115, 186, 257].map(tee).join('')} {...ink} />,
    'Channel Beam': <path d={[12, 81, 150, 219].map((x) => `M${x},28h69v40h-11v-28h-47v28h-11z`).join('')} {...ink} />,
    'Box Beam - Single/Spread': <><path d={[34, 122, 210].map((x) => box(x, 56, 40)).join('')} {...ink} fillRule="evenodd" /><path d={slab} {...ink} /></>,
    'Girder and Floorbeam': <><path d={`${I(52, 50)}${I(248, 50)}M58,52h184v10h-184z`} {...ink} /><path d={[100, 150, 200].map((x) => `M${x - 6},38h12v14h-12z`).join('')} {...ink} /><path d={slab} {...ink} /></>,
    'Segmental Box Girder': <path d="M10,24H290V33L226,40L204,84H96L74,40L10,33ZM88,42L107,75H193L212,42Z" {...ink} fillRule="evenodd" />,
    Orthotropic: <><path d={`M10,28H290V33H10Z${Array.from({ length: 9 }, (_, i) => `M${28 + i * 29},33l5,13h9l5,-13`).join('')}`} {...ink} /><path d="M74,33V84H226V33" {...ink} fill="none" /></>,
  };
  return <svg viewBox="0 0 300 96" role="img" aria-label={label} className="block h-auto w-full">{draw[code]}</svg>;
}

/** how the cables of a cable-stayed bridge can run */
export function StayPattern({ kind, label }: { kind: 'fan' | 'harp' | 'semi'; label: string }) {
  const [t, road, n] = [14, 104, 7];
  const lines = [-1, 1].flatMap((d) => Array.from({ length: n }, (_, i) => {
    const k = (i + 1) / n;
    const y = kind === 'fan' ? t : kind === 'harp' ? t + (1 - k) * (road - t) : t + (1 - k) * (road - t) * 0.42;
    return `M150,${r(y)}L${r(150 + d * 130 * k)},${road}`;
  })).join('');
  return (
    <svg viewBox="0 0 300 130" role="img" aria-label={label} className="block h-auto w-full">
      <path d={lines} stroke={INK} strokeWidth="1.5" />
      <path d={`M8,${road}H292`} stroke={INK} strokeWidth="6" />
      <path d={`M150,${t - 6}V126`} stroke={INK} strokeWidth="8" />
    </svg>
  );
}

/** bascule, lift and swing: the span moves out of the way, a boat goes through, the span comes back */
export function MovableKind({ kind, label }: { kind: 'bascule' | 'lift' | 'swing'; label: string }) {
  const boat = (
    <g className={s.pass}>
      <path d="M-34,150h50l-7,13h-36zM-26,150v-14h20v14zM-4,150v-24h8v24zM0,126v-22" fill={INK} stroke={INK} strokeWidth="1.6" />
    </g>
  );
  const pier = (x: number, w = 24) => <path key={x} d={`M${x - w / 2},106h${w}v66h${-w}z`} fill="#d5dce3" stroke={INK} strokeWidth="1.6" />;
  const deck = { stroke: INK, strokeWidth: 9 };
  return (
    <svg viewBox="0 0 360 178" role="img" aria-label={label} className="block h-auto w-full overflow-hidden">
      <rect x="0" y="160" width="360" height="18" fill="#dfe9f0" />
      {kind === 'swing' ? (
        <>
          {boat}
          {pier(180, 40)}{pier(66)}{pier(294)}
          <path d="M0,102H64M296,102H360" {...deck} />
          <g className={s.spin} style={{ transformOrigin: '180px 100px' }}>
            <path d="M68,102H292" {...deck} />
            <path d="M70,97L180,66L290,97M125,97V82M235,97V82M180,97V66M125,82L180,97L235,82" stroke={INK} strokeWidth="2" fill="none" />
          </g>
          <path d="M160,106h40" stroke={RED} strokeWidth="5" />
        </>
      ) : kind === 'lift' ? (
        <>
          {boat}
          {pier(92)}{pier(268)}
          <path d="M0,102H88M272,102H360" {...deck} />
          <path d="M84,102V14h16v88M260,102V14h16v88M84,58l16,-22M84,80l16,-22M84,102l16,-22M260,36l16,22M260,58l16,22M260,80l16,22M78,14h28M254,14h28" stroke={INK} strokeWidth="2.2" fill="none" />
          <g className={s.hoist}>
            <path d="M102,102H258" {...deck} />
            <path d="M104,97L124,74H236L256,97M124,97V74M152,97V74M180,97V74M208,97V74M236,97V74M124,74L152,97M152,74L180,97M208,74L180,97M236,74L208,97" stroke={INK} strokeWidth="2" fill="none" />
          </g>
          <g className={s.weigh}><path d="M70,22h11v24h-11zM279,22h11v24h-11z" fill={RED} /></g>
        </>
      ) : (
        <>
          {boat}
          {pier(84, 40)}{pier(276, 40)}
          <path d="M0,102H70M290,102H360" {...deck} />
          <g className={s.leafL} style={{ transformOrigin: '90px 102px' }}><path d="M64,102H179" {...deck} /><path d="M62,97h22v20h-22z" fill={RED} /></g>
          <g className={s.leafR} style={{ transformOrigin: '270px 102px' }}><path d="M296,102H181" {...deck} /><path d="M276,97h22v20h-22z" fill={RED} /></g>
          <circle cx="90" cy="102" r="5" fill="#fff" stroke={INK} strokeWidth="2" /><circle cx="270" cy="102" r="5" fill="#fff" stroke={INK} strokeWidth="2" />
        </>
      )}
    </svg>
  );
}

/** how many of those standing were built in each decade */
export function DecadeBars({ decades, label, since, firstLabel }: { decades: [number, number][]; label: string; /** the first column; earlier decades go into it */ since?: number; firstLabel?: string }) {
  const first = since ?? Math.max(1870, decades.find(([, n]) => n > 0)?.[0] ?? 1870);
  const before = decades.filter(([d]) => d < first).reduce((a, [, n]) => a + n, 0);
  const cols: [string, number][] = [];
  for (let d = first; d <= 2020; d += 10) cols.push([`${d}s`, (decades.find(([x]) => x === d)?.[1] ?? 0) + (d === first ? before : 0)]);
  if (before || firstLabel) cols[0][0] = firstLabel ?? `to ${first + 9}`;
  const max = Math.max(...cols.map((c) => c[1]));
  return (
    <div className="sm:overflow-x-auto">
      {/* a phone shows every column, with the figure on the tallest and every other decade named */}
      <ol aria-label={label} className="m-0 flex h-[230px] list-none items-end gap-1 border-b-2 border-ink p-0 sm:min-w-[620px] sm:gap-2">
        {cols.map(([d, n], i) => (
          <li key={d} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center">
            <span className={`self-center whitespace-nowrap font-cond text-[17px] font-bold tabular-nums ${n === max ? '' : 'max-sm:sr-only'}`} style={{ color: n === max ? RED : INK }}>{n.toLocaleString('en-US')}</span>
            <span aria-hidden="true" className={s.growUp} style={{ height: `${Math.max(1, (n / max) * 150).toFixed(0)}px`, background: n === max ? RED : INK }} />
            <span className={`-mb-7 h-7 self-center whitespace-nowrap pt-1.5 text-[14px] text-ink-2 ${i % 2 ? 'max-sm:invisible' : ''}`}>{d.replace(/^(\d{4})s$/, (_, y) => (Number(y) % 100 === 0 || d === cols[0][0] ? `${y}s` : `’${y.slice(2)}s`))}</span>
          </li>
        ))}
      </ol>
      <div className="h-8" />
    </div>
  );
}
