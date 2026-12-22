import s from './look.module.css';

const fmt = (n: number) => n.toLocaleString('en-US');

// The NBI 0–9 condition scale drawn as a ruler, with how many bridges sit at each
// lowest rating standing on it. 0–4 (poor) in red pencil.
export function RatingRuler({ distribution, label }: { distribution: Record<string, number>; label: string }) {
  const counts = Array.from({ length: 10 }, (_, i) => distribution[String(i)] ?? 0);
  const max = Math.max(...counts, 1);
  const W = 1000;
  const step = W / 10;
  const base = 190;
  return (
    <svg viewBox="0 0 1000 262" role="img" aria-label={label} className="block h-auto w-full">
      {counts.map((c, i) => {
        const h = c ? Math.max(2, (c / max) * 150) : 0;
        const x = i * step + 18;
        const red = i <= 4;
        return (
          <g key={i}>
            <rect className={s.rise} x={x} y={base - h} width={step - 36} height={h} fill={red ? '#c62828' : '#17212b'} fillOpacity={red ? 0.95 : i <= 6 ? 0.55 : 0.85} />
            <text x={x + (step - 36) / 2} y={base - h - 8} textAnchor="middle" fontFamily="var(--font-barlow-cond), 'Barlow Condensed', sans-serif" fontWeight="700" fontSize="18" fill={red ? '#c62828' : '#17212b'}>
              {fmt(c)}
            </text>
          </g>
        );
      })}
      <path d={`M0,${base}H${W}`} stroke="#17212b" strokeWidth="3" />
      <path d={Array.from({ length: 11 }, (_, i) => `M${i * step},${base}v10`).join('')} stroke="#17212b" strokeWidth="1.5" />
      {counts.map((_, i) => (
        <text key={i} x={i * step + step / 2} y={base + 30} textAnchor="middle" fontFamily="var(--font-barlow-cond), 'Barlow Condensed', sans-serif" fontWeight="700" fontSize="22" fill="#17212b">
          {i}
        </text>
      ))}
      <g fontFamily="var(--font-barlow), Barlow, sans-serif" fontSize="17">
        <path d={`M2,${base + 46}H${5 * step - 4}`} stroke="#c62828" strokeWidth="2" />
        <text x={2.5 * step} y={base + 68} textAnchor="middle" fill="#c62828" fontWeight="600">Poor · 0–4</text>
        <path d={`M${5 * step + 4},${base + 46}H${7 * step - 4}`} stroke="#3b4652" strokeWidth="2" />
        <text x={6 * step} y={base + 68} textAnchor="middle" fill="#3b4652" fontWeight="600">Fair · 5–6</text>
        <path d={`M${7 * step + 4},${base + 46}H${W - 2}`} stroke="#17212b" strokeWidth="2" />
        <text x={8.5 * step} y={base + 68} textAnchor="middle" fill="#17212b" fontWeight="600">Good · 7–9</text>
      </g>
    </svg>
  );
}

// Good / fair / poor as one deck drawn to scale.
// poorHref: where the Poor part leads (people click the bar expecting the poor bridges).
export function ConditionSplit({ good, fair, poor, poorHref }: { good: number; fair: number; poor: number; poorHref?: string }) {
  const total = good + fair + poor || 1;
  const pct = (n: number) => ((n / total) * 100).toFixed(1);
  const seg = [
    { k: 'Good', n: good, bg: '#17212b', fg: '#17212b' },
    { k: 'Fair', n: fair, bg: 'repeating-linear-gradient(90deg,#17212b 0 1px,#fff 1px 6px)', fg: '#3b4652' },
    { k: 'Poor', n: poor, bg: '#c62828', fg: '#c62828' },
  ];
  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-[18px] w-full border border-ink" aria-hidden="true">
        {seg.map((x) =>
          x.k === 'Poor' && poorHref && x.n ? (
            <a key={x.k} href={poorHref} tabIndex={-1} style={{ width: `${pct(x.n)}%`, minWidth: 3, background: x.bg }} />
          ) : (
            <div key={x.k} style={{ width: `${pct(x.n)}%`, minWidth: x.n ? 3 : 0, background: x.bg }} />
          )
        )}
      </div>
      <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-[17px]">
        {seg.map((x) => (
          <span key={x.k}>
            {x.k === 'Poor' && poorHref && x.n ? (
              <a href={poorHref} className="font-semibold underline decoration-1 underline-offset-2" style={{ color: x.fg }}>
                {x.k}
              </a>
            ) : (
              <span className="font-semibold" style={{ color: x.fg }}>
                {x.k}
              </span>
            )}{' '}
            <span className="font-cond text-xl font-bold tabular-nums" style={{ color: x.fg }}>
              {fmt(x.n)}
            </span>{' '}
            <span className="text-ink-2">({pct(x.n)}%)</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// Thin bars for a short list (materials, owners, counties): label, 3 px line, value.
export function LineBars({ rows, unit = '' }: { rows: { label: string; value: number; href?: string; red?: boolean }[]; unit?: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="flex flex-col gap-3.5 text-[17px]">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[minmax(0,180px)_minmax(0,1fr)_auto] items-center gap-3">
          <span className="font-medium leading-tight">
            {r.href ? (
              <a href={r.href} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                {r.label}
              </a>
            ) : (
              r.label
            )}
          </span>
          <span aria-hidden="true" className="block h-[3px]" style={{ width: `${((r.value / max) * 100).toFixed(1)}%`, minWidth: 2, background: r.red ? '#c62828' : '#17212b', boxShadow: `0 5px 0 -1px ${r.red ? '#f3c9c9' : '#d3dae2'}` }} />
          <span className="text-right font-cond text-xl font-bold tabular-nums">
            {fmt(r.value)}
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
}

// One inspection record's ratings: each element on its own 0–9 ruler, the mark red at 4 or below.
export function RatingRows({ rows }: { rows: { label: string; value: number | null; lowest?: boolean }[] }) {
  const cols = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 md:grid-cols-[220px_minmax(0,1fr)_56px]';
  return (
    <div className="flex flex-col gap-5">
      {rows.map((r) => {
        const red = r.value != null && r.value <= 4;
        return (
          <div key={r.label} className={cols}>
            <span className="text-[17px] font-medium">
              {r.label}
              {r.lowest && <span className="ml-2 text-[15px] font-semibold text-pencil">lowest</span>}
            </span>
            <svg viewBox="0 0 400 34" className="order-3 col-span-2 block h-auto w-full md:order-none md:col-span-1" aria-hidden="true">
              <path d="M0,20H400" stroke="#17212b" strokeWidth="2" />
              <path d={Array.from({ length: 10 }, (_, i) => `M${4 + i * 43.5},14v12`).join('')} stroke="#9aa6b2" strokeWidth="1.2" />
              <path d="M2,30H178" stroke="#c62828" strokeWidth="2" opacity=".35" />
              {r.value != null && <circle cx={4 + r.value * 43.5} cy="20" r="8" fill={red ? '#c62828' : '#17212b'} stroke="#fff" strokeWidth="2" />}
            </svg>
            <span className="text-right font-cond text-[28px] font-bold tabular-nums" style={{ color: red ? '#c62828' : '#17212b' }}>
              {r.value ?? 'N'}
            </span>
          </div>
        );
      })}
      <div className={`${cols} text-[14px] text-ink-2`}>
        <span className="hidden md:block" />
        <span className="col-span-2 flex justify-between md:col-span-1">
          <span>0 failed</span>
          <span className="text-pencil">4 or lower: poor</span>
          <span>9 excellent</span>
        </span>
      </div>
    </div>
  );
}
