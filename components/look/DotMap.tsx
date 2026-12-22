import { dotMarkup, RED, waves } from './dots';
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
  light?: boolean; // hundreds of dots: all alike, no entry
}

// Contiguous-US dot map drawn at build time. Each dot links to its bridge page.
// Dots drop in wave by wave, first in the list first, as the map scrolls into view (where the browser supports it).
export default function DotMap({ width, height, statesPath, dots, label, ariaLabel, intro = false, light = false }: DotMapProps) {
  return (
    <svg viewBox={`0 0 ${width} ${height + 20}`} role="img" aria-label={ariaLabel} className="block h-auto w-full">
      <path d={statesPath} fill="#eef2f6" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
      {light ? (
        <g fill="#17212b" fillOpacity="0.5" dangerouslySetInnerHTML={{ __html: dotMarkup(dots.map((d) => ({ ...d, cx: Math.round(d.x), cy: Math.round(d.y) }))) }} />
      ) : (
        <g fill="#17212b" fillOpacity="0.42">
          {waves(dots, (d) => d.enter / 70).map((w) => (
            <g
              key={w.at}
              className={intro ? s.landIn : s.land}
              style={intro ? { animationDelay: `${(0.6 + w.at * 2.6).toFixed(2)}s` } : { animationRange: `entry ${(w.at * 70).toFixed(1)}% entry ${(w.at * 70 + 25).toFixed(1)}%` }}
              dangerouslySetInnerHTML={{ __html: dotMarkup(w.dots.map((d) => ({ ...d, cx: d.x, cy: d.y, ...(d.highlight ? RED : {}) }))) }}
            />
          ))}
        </g>
      )}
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
