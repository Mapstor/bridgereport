export interface CloseupDot {
  key: string;
  x: number;
  y: number;
  r: number;
  highlight: boolean;
}

interface CloseupProps {
  viewBox: string;
  landPath: string;
  dots: CloseupDot[];
  line: { x1: number; y1: number; x2: number; y2: number };
  start: { x: number; y: number; label: string };
  end: { x: number; y: number; label: string };
  ariaLabel: string;
}

// Regional close-up: Natural Earth land on water, the record crossing as a red line
// between its inventory end coordinates.
export default function Closeup({ viewBox, landPath, dots, line, start, end, ariaLabel }: CloseupProps) {
  return (
    <svg viewBox={viewBox} role="img" aria-label={ariaLabel} className="block h-auto w-full border border-ink bg-[#dbe7f0]">
      <path d={landPath} fill="#fff" fillRule="evenodd" stroke="#9fb3c4" strokeWidth=".2" />
      {dots.map((d) => (
        <circle key={d.key} cx={d.x.toFixed(2)} cy={d.y.toFixed(2)} r={d.r.toFixed(2)} fill={d.highlight ? '#c62828' : '#17212b'} fillOpacity={d.highlight ? 0.95 : 0.5} />
      ))}
      <path d={`M${line.x1.toFixed(2)},${line.y1.toFixed(2)}L${line.x2.toFixed(2)},${line.y2.toFixed(2)}`} stroke="#c62828" strokeWidth="1.1" strokeLinecap="round" fill="none" />
      <text x={(end.x + 1.8).toFixed(1)} y={(end.y + 0.8).toFixed(1)} fontFamily="var(--font-barlow-cond), 'Barlow Condensed', sans-serif" fontSize="2.6" fontWeight="700" fill="#17212b">
        {end.label}
      </text>
      <text x={(start.x - 1.8).toFixed(1)} y={(start.y + 3.4).toFixed(1)} textAnchor="end" fontFamily="var(--font-barlow-cond), 'Barlow Condensed', sans-serif" fontSize="2.6" fontWeight="700" fill="#17212b">
        {start.label}
      </text>
    </svg>
  );
}
