import InkMap from './InkMap';
import { placeTags } from './tags';

// The dot map of a state with its best-known bridges numbered as in the table beside it. The tags
// are sized for a map about 350 to 500 px wide, which is what a phone and the column beside the
// table both give it.
export interface KnownMark {
  no: number;
  x: number;
  y: number;
  href: string;
  title: string;
}

const COND = "var(--font-barlow-cond), 'Barlow Condensed', sans-serif";

export default function KnownMap({ map, marks, alt }: { map: { key: string; w: number; h: number }; marks: KnownMark[]; alt: string }) {
  const { w, h } = map;
  const R = Math.round(w * 0.0235);
  const tags = placeTags(marks.map((m) => ({ item: m, x: m.x, y: m.y })), w, h, R);
  return (
    <InkMap map={map} showPoor={false} alt={alt}>
      <svg viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 h-full w-full overflow-visible" role="group" aria-label="Best-known bridges">
        {tags.map((t) => (
          <path key={t.item.no} d={`M${t.ax.toFixed(1)},${t.ay.toFixed(1)}L${t.x.toFixed(1)},${t.y.toFixed(1)}`} stroke="#17212b" strokeWidth={R / 9} />
        ))}
        {tags.map(({ item: m, ax, ay, x, y }) => (
          <a key={m.no} href={m.href} aria-label={m.title}>
            <title>{m.title}</title>
            <circle cx={ax.toFixed(1)} cy={ay.toFixed(1)} r={(R / 3.2).toFixed(1)} fill="#c62828" stroke="#fff" strokeWidth={R / 11} />
            <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r={R} fill="#fff" stroke="#17212b" strokeWidth={R / 9} />
            <text x={x.toFixed(1)} y={(y + R * 0.43).toFixed(1)} textAnchor="middle" fontFamily={COND} fontWeight="700" fontSize={(R * 1.24).toFixed(1)} fill="#17212b">
              {m.no}
            </text>
          </a>
        ))}
      </svg>
    </InkMap>
  );
}
