import s from './look.module.css';

export interface MapDot {
  key: string;
  href: string;
  title: string;
  x: number;
  y: number;
  r: number;
  highlight: boolean;
  enter: number; // 0..70, where in the map's entry the dot drops in
}

interface DotMapProps {
  width: number;
  height: number;
  statesPath: string;
  dots: MapDot[];
  label?: { x: number; y: number; line1: string; line2: string };
  ariaLabel: string;
  intro?: boolean; // hero use: dots drop in on load instead of on scroll
  light?: boolean; // hundreds of dots: all alike, no entry, a third of the markup
}

// Contiguous-US dot map drawn at build time. Each dot links to its bridge page.
// Dots drop in, shortest first, as the map scrolls into view (where the browser supports it).
export default function DotMap({ width, height, statesPath, dots, label, ariaLabel, intro = false, light = false }: DotMapProps) {
  return (
    <svg viewBox={`0 0 ${width} ${height + 20}`} role="img" aria-label={ariaLabel} className="block h-auto w-full">
      <path d={statesPath} fill="#eef2f6" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
      {light && (
        <g fill="#17212b" fillOpacity="0.5">
          {dots.map((d) => (
            <a key={d.key} href={d.href}>
              <title>{d.title}</title>
              <circle cx={Math.round(d.x)} cy={Math.round(d.y)} r={d.r} />
            </a>
          ))}
        </g>
      )}
      {!light && dots.map((d) => (
        <a key={d.key} href={d.href}>
          <title>{d.title}</title>
          <circle
            className={intro ? s.popIn : s.dot}
            cx={d.x.toFixed(1)}
            cy={d.y.toFixed(1)}
            r={d.r.toFixed(1)}
            fill={d.highlight ? '#c62828' : '#17212b'}
            fillOpacity={d.highlight ? 0.95 : 0.42}
            style={intro ? { animationDelay: `${(0.6 + (d.enter / 70) * 2.6).toFixed(2)}s` } : { animationRange: `entry ${d.enter.toFixed(1)}% entry ${(d.enter + 25).toFixed(1)}%` }}
          />
        </a>
      ))}
      {label && (() => {
        const left = label.x > width * 0.75;
        const tx = left ? label.x + 21 : label.x - 21;
        const anchor = left ? 'end' : 'start';
        return (
          <g className={s.svgText}>
            <path d={`M${label.x + 1},${label.y + 2}L${label.x + (left ? -5 : 7)},${label.y + 45}`} stroke="#17212b" strokeWidth="1.2" />
            <text x={tx} y={label.y + 63} textAnchor={anchor} fontFamily="var(--font-barlow-cond), 'Barlow Condensed', sans-serif" fontSize="19" fontWeight="700" fill="#17212b" stroke="#fff" strokeWidth="4" paintOrder="stroke">
              {label.line1}
            </text>
            <text x={tx} y={label.y + 84} textAnchor={anchor} fontFamily="var(--font-barlow-cond), 'Barlow Condensed', sans-serif" fontSize="19" fontWeight="700" fill="#c62828" stroke="#fff" strokeWidth="4" paintOrder="stroke">
              {label.line2}
            </text>
          </g>
        );
      })()}
    </svg>
  );
}
