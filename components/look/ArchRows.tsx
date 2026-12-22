import Link from '@/components/Link';

export interface ArchRow {
  key: string;
  name: string;
  href: string;
  note: string;
  ft: number;
  span: number;
  red?: boolean;
}

const r = (v: number) => Math.round(v * 10) / 10;

// Deck arches of one road at one scale: length and main span as filed, the rise of the arch and
// the canyon under it schematic.
function One({ a, k, W }: { a: ArchRow; k: number; W: number }) {
  const rise = a.span * 0.37 * k;
  const top = 8;
  const base = top + 6 + rise;
  const [x0, x1] = [1, 1 + a.ft * k];
  const mid = (x0 + x1) / 2;
  const [s0, s1] = [mid - (a.span * k) / 2, mid + (a.span * k) / 2];
  const color = a.red ? '#c62828' : '#17212b';
  const arch = (x: number) => base - rise * (1 - ((x - mid) / ((a.span * k) / 2)) ** 2);
  const n = Math.max(6, Math.round((a.span * k) / 11));
  const posts = Array.from({ length: n - 1 }, (_, i) => s0 + ((i + 1) * (s1 - s0)) / n).filter((x) => arch(x) - top > 7);
  const ground = (x: number) => (x < s0 ? base - ((s0 - x) / Math.max(1, s0 - x0)) * (base - top - 3) : base - ((x - s1) / Math.max(1, x1 - s1)) * (base - top - 3));
  const side = [...Array.from({ length: Math.floor((s0 - x0) / 11) }, (_, i) => s0 - (i + 1) * 11), ...Array.from({ length: Math.floor((x1 - s1) / 11) }, (_, i) => s1 + (i + 1) * 11)].filter((x) => ground(x) - top > 7);
  const H = Math.ceil(base + 12);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" aria-hidden="true">
      <path d={`M0,${top + 3}L${r(s0)},${r(base)}L${r(s0 + 14)},${H - 3}H${r(s1 - 14)}L${r(s1)},${r(base)}L${r(x1 + 1)},${top + 3}V${H}H0Z`} fill="#dde5ec" />
      <path d={`M${r(s0)},${r(base)}Q${r(mid)},${r(base - 2 * rise)} ${r(s1)},${r(base)}`} fill="none" stroke={color} strokeWidth="4.5" />
      <path d={[...[s0, s1].map((x) => `M${r(x)},${top}V${r(base)}`), ...posts.map((x) => `M${r(x)},${top}V${r(arch(x))}`), ...side.map((x) => `M${r(x)},${top}V${r(ground(x))}`)].join('')} stroke={color} strokeWidth="1.6" fill="none" />
      <path d={`M${x0},${top}H${r(x1)}`} stroke={color} strokeWidth="5" />
    </svg>
  );
}

export default function ArchRows({ rows, caption, columns = 2 }: { rows: ArchRow[]; caption: string; columns?: 1 | 2 }) {
  const W = 720;
  const k = (W - 4) / Math.max(...rows.map((a) => a.ft));
  return (
    <figure className="m-0 flex flex-col gap-3">
      <div className={`grid grid-cols-1 gap-x-12 border-t-2 border-ink ${columns === 2 ? 'md:grid-cols-2' : ''}`}>
        {rows.map((a) => (
          <div key={a.key} className={`flex flex-col justify-end gap-2 border-b border-rule ${columns === 2 ? 'py-4' : 'py-3'}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="font-cond text-[22px] font-semibold">
                <Link href={a.href} className="underline decoration-1 underline-offset-2 hover:text-pencil">{a.name}</Link>{' '}
                <span className="font-sans text-base font-normal text-ink-3">{a.note}</span>
              </span>
              <span className="font-cond text-[20px] font-bold tabular-nums">
                {Math.round(a.ft).toLocaleString('en-US')} ft <span className="font-sans text-base font-normal text-ink-3">span {Math.round(a.span).toLocaleString('en-US')} ft</span>
              </span>
            </div>
            <One a={a} k={k} W={W} />
          </div>
        ))}
      </div>
      <figcaption className="text-[15px] text-ink-2">{caption}</figcaption>
    </figure>
  );
}
