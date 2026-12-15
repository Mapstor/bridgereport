import s from './look.module.css';

export interface WaffleCell {
  id: string;
  title: string;
  cond: 'good' | 'fair' | 'poor' | null;
  href?: string;
}

const FILL = { poor: '#c62828', fair: '#8a96a3', good: '#17212b', none: '#d3dae2' } as const;

// Every bridge in a place as one square, lowest-rated first, rows filling in from the top.
export default function Waffle({ cells, label }: { cells: WaffleCell[]; label: string }) {
  const n = cells.length;
  if (!n) return null;
  const cols = Math.min(n, Math.max(10, Math.min(80, Math.ceil(Math.sqrt(n * 3.4)))));
  const cell = Math.max(9, Math.min(34, Math.floor(1100 / cols) - 3));
  const gap = cell >= 20 ? 4 : 2;
  const step = cell + gap;
  const rows = Math.ceil(n / cols);
  const W = cols * step - gap;
  const H = rows * step - gap;
  const linked: { c: WaffleCell; x: number; y: number }[] = [];
  const rowsOut: { y: number; d: Record<string, string> }[] = [];
  for (let r = 0; r < rows; r++) {
    const d: Record<string, string> = {};
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (i >= n) break;
      const cl = cells[i];
      const x = c * step;
      const y = r * step;
      if (cl.href && cl.cond === 'poor') {
        linked.push({ c: cl, x, y });
        continue;
      }
      const k = cl.cond ?? 'none';
      d[k] = (d[k] ?? '') + `M${x},${y}h${cell}v${cell}h-${cell}z`;
    }
    rowsOut.push({ y: r * step, d });
  }
  const delay = (y: number) => `${(0.4 + Math.min((y / Math.max(H, 1)) * 2.2, 2.2)).toFixed(2)}s`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="block h-auto" style={{ width: '100%', maxWidth: W }}>
      {rowsOut.map((row) => (
        <g key={row.y} className={s.rowIn} style={{ animationDelay: delay(row.y) }}>
          {Object.entries(row.d).map(([k, d]) => (
            <path key={k} d={d} fill={FILL[k as keyof typeof FILL]} />
          ))}
        </g>
      ))}
      {linked.map(({ c, x, y }) => (
        <a key={c.id} href={c.href} aria-label={c.title} className={s.rowIn} style={{ animationDelay: delay(y) }}>
          <title>{c.title}</title>
          <rect x={x} y={y} width={cell} height={cell} fill={FILL.poor} />
        </a>
      ))}
    </svg>
  );
}
