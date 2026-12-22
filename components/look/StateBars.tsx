import Link from '@/components/Link';

export interface StateBar {
  name: string;
  href: string;
  count: number;
  highlight: boolean;
}

export default function StateBars({ bars }: { bars: StateBar[] }) {
  const max = Math.max(...bars.map((b) => b.count));
  return (
    <div className="flex flex-col gap-4 text-[17px]">
      {bars.map((b) => (
        <div key={b.name} className="grid grid-cols-[116px_minmax(0,1fr)_auto] items-center gap-3">
          <Link href={b.href} className="font-medium underline decoration-1 underline-offset-2 hover:text-pencil">
            {b.name}
          </Link>
          <span
            aria-hidden="true"
            className="block h-[3px]"
            style={{
              width: `${((b.count / max) * 100).toFixed(1)}%`,
              background: b.highlight ? '#c62828' : '#17212b',
              boxShadow: `0 5px 0 -1px ${b.highlight ? '#f3c9c9' : '#d3dae2'}`,
            }}
          />
          <span className="min-w-[40px] text-right font-cond text-xl font-bold tabular-nums">{b.count.toLocaleString('en-US')}</span>
        </div>
      ))}
    </div>
  );
}
