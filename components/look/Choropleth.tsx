import s from './look.module.css';

export interface ChoroRegion {
  key: string;
  d: string;
  href: string;
  title: string;
  value: number;
  order: number; // 0 = drawn first
}

export const POOR_BINS: [number, string, string][] = [
  [3, '#eef1f4', 'under 3%'],
  [6, '#f2c4c4', '3–6%'],
  [9, '#e38585', '6–9%'],
  [12, '#cf4545', '9–12%'],
  [Infinity, '#9e1c1c', '12% or more'],
];

export const COUNT_BINS: [number, string, string][] = [
  [5000, '#eef1f4', 'under 5,000'],
  [10000, '#ccd6de', '5,000–10,000'],
  [15000, '#9caebd', '10,000–15,000'],
  [25000, '#5d7488', '15,000–25,000'],
  [Infinity, '#17212b', '25,000 or more'],
];

// States shaded by a figure; they ink in from the highest down.
export default function Choropleth({
  width,
  height,
  regions,
  label,
  bins = POOR_BINS,
  legend = 'Share rated poor',
}: {
  width: number;
  height: number;
  regions: ChoroRegion[];
  label: string;
  bins?: [number, string, string][];
  legend?: string;
}) {
  const n = regions.length;
  const fillFor = (v: number) => bins.find(([max]) => v < max)![1];
  return (
    <div className="flex flex-col gap-3">
      <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-label={label} className="block h-auto w-full">
        {regions.map((r) => (
          <a key={r.key} href={r.href} aria-label={r.title}>
            <title>{r.title}</title>
            <path d={r.d} fill={fillFor(r.value)} stroke="#17212b" strokeWidth="0.9" className={`${s.rowIn} ${s.choro}`} style={{ animationDelay: `${(0.3 + (r.order / n) * 2.4).toFixed(2)}s` }} />
          </a>
        ))}
      </svg>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-ink-2" aria-hidden="true">
        <span className="font-semibold text-ink">{legend}</span>
        {bins.map(([, c, t]) => (
          <span key={t} className="flex items-center gap-2">
            <span className="inline-block h-3.5 w-5 border border-ink" style={{ background: c }} />
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
