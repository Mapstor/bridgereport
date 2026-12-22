import { bridgePath } from '@/lib/urls';
import type { RoadBridge } from '@/lib/roads';

// A road cut into strips by mile marker, the way a trip map folds: black where it runs over
// water, a pale band where it is on land. Everything along it is to scale.

const U = 40; // units per mile
const COND = "var(--font-barlow-cond), 'Barlow Condensed', sans-serif";
const FONT = 'var(--font-barlow), Barlow, sans-serif';

export default function RoadStrip({ rows, from, to, per = 18, name }: { rows: RoadBridge[]; from: number; to: number; per?: number; name: string }) {
  const strips: [number, number][] = [];
  for (let m = from; m > to; m -= per) strips.push([m, Math.max(to, m - per)]);
  const W = per * U;
  const H = 140;
  const y = 70;
  // a bridge's marker is written at its middle or its first end; its middle is close enough at this scale
  const spans = rows.map((b) => ({ b, a: b.mile + b.lengthFt / 10560, z: b.mile - b.lengthFt / 10560 }));
  return (
    <div className="grid grid-cols-1 gap-x-10 gap-y-2 lg:grid-cols-2">
      {strips.map(([m0, m1], i) => {
        const x = (m: number) => (m0 - m) * U;
        const here = spans.filter((s) => s.a > m1 && s.z < m0);
        // names of the long ones, where they fit
        const said: [number, number][] = [];
        // over the middle of the bridge, or as near to it as the strip allows
        const spot = (s: (typeof spans)[number]) => {
          const half = s.b.call.length * 6.4 + 2;
          return Math.min(W - half, Math.max(half, (x(Math.min(s.a, m0)) + x(Math.max(s.z, m1))) / 2));
        };
        const named = [...here].sort((p, q) => q.b.lengthFt - p.b.lengthFt).filter((s) => {
          const c = spot(s);
          if (s.b.lengthFt < 1200 || Math.min(s.a, m0) - Math.max(s.z, m1) < s.b.lengthFt / 10560 || said.some(([o, h]) => Math.abs(o - c) < h + s.b.call.length * 7 + 14)) return false;
          said.push([c, s.b.call.length * 7]);
          return true;
        });
        const marks: number[] = [];
        for (let m = Math.ceil(m1 / 5) * 5; m <= m0; m += 5) marks.push(m);
        return (
          <svg key={m0} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name}, mile marker ${Math.round(m0)} to ${Math.round(m1)}: ${here.length} bridges, drawn to scale along the road`} className="block h-auto w-full">
            <path d={`M0,${y}H${x(Math.max(m1, to))}`} stroke="#cfd8e0" strokeWidth="24" />
            {here.map((s) => {
              const a = Math.max(0, x(s.a));
              const w = Math.max(3.5, Math.min(W, x(s.z)) - a);
              return (
                <a key={s.b.id} href={bridgePath(s.b.id)} aria-label={s.b.call}>
                  <title>{`${s.b.call}, mile ${s.b.mile}, ${Math.round(s.b.lengthFt).toLocaleString('en-US')} ft`}</title>
                  <rect x={a.toFixed(1)} y={y - 24} width={w.toFixed(1)} height="48" fill="#fff" />
                  <rect x={a.toFixed(1)} y={y - 9} width={w.toFixed(1)} height="9" fill={s.b.cond === 'poor' ? '#c62828' : '#17212b'} />
                  <path d={Array.from({ length: Math.max(1, Math.round(w / 9)) }, (_, k, n = Math.max(1, Math.round(w / 9))) => `M${(a + ((k + 0.5) * w) / n).toFixed(1)},${y}v13`).join('')} stroke="#17212b" strokeWidth="1.8" />
                </a>
              );
            })}
            <g fontFamily={COND} fontWeight="700" fontSize="28" fill="#17212b" textAnchor="middle">
              {named.map((s) => (
                <text key={s.b.id} x={spot(s).toFixed(0)} y={y - 34}>
                  {s.b.call}
                </text>
              ))}
            </g>
            <path d={marks.map((m) => `M${x(m)},${y + 22}v10`).join('')} stroke="#5b6875" strokeWidth="1.6" />
            <g fontFamily={FONT} fontSize="26" fill="#3b4652" textAnchor="middle">
              {marks.map((m) => (
                <text key={m} x={Math.min(W - 18, Math.max(18, x(m)))} y={y + 62}>
                  {i === 0 && m === marks[marks.length - 1] ? `Mile ${m}` : m}
                </text>
              ))}
            </g>
          </svg>
        );
      })}
    </div>
  );
}
