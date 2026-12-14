import s from "./look.module.css";

export interface PlanBridge {
  id: string;
  state: string;
  lat: number;
  lon: number;
  name: string;
  distanceMiles: number;
  poor: boolean;
  hasPage?: boolean;
}

const NICE = [0.5, 1, 2, 5, 10, 20, 50];

// Plan view around a point: range rings, every nearby bridge as a dot, and a red dimension
// line drawn from the centre to the nearest one. Dots drop in nearest first.
export default function RangePlan({
  lat,
  lon,
  bridges,
}: {
  lat: number;
  lon: number;
  bridges: PlanBridge[];
}) {
  if (!bridges.length) return null;
  const far = Math.max(...bridges.map((b) => b.distanceMiles), 0.5);
  const R = NICE.find((n) => n >= far) ?? 50;
  const rings = NICE.filter((n) => n <= R && n >= R / 10);
  const size = 640;
  const c = size / 2;
  const k = (c - 30) / R; // px per mile
  const cos = Math.cos((lat * Math.PI) / 180);
  const at = (b: PlanBridge): [number, number] => [
    c + (b.lon - lon) * cos * 69.0 * k,
    c - (b.lat - lat) * 69.0 * k,
  ];
  const nearest = bridges[0];
  const [nx, ny] = at(nearest);
  const len = Math.hypot(nx - c, ny - c);
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`Plan of the ${bridges.length} bridges nearest the chosen point, out to ${R} miles; the nearest is ${nearest.distanceMiles.toFixed(1)} miles away`}
      className="mx-auto block h-auto w-full max-w-[640px]"
    >
      <rect x="0" y="0" width={size} height={size} fill="#fff" />
      {rings.map((r) => (
        <g key={r}>
          <circle
            cx={c}
            cy={c}
            r={r * k}
            fill="none"
            stroke="#c9d2db"
            strokeWidth="1.2"
          />
          <text
            x={c + r * k * 0.707 + 4}
            y={c - r * k * 0.707 - 4}
            fontFamily="var(--font-barlow), Barlow, sans-serif"
            fontSize="14"
            fill="#4b5866"
          >
            {r} mi
          </text>
        </g>
      ))}
      <path
        d={`M${c - 10},${c}h20M${c},${c - 10}v20`}
        stroke="#17212b"
        strokeWidth="2"
      />
      <text
        x={c}
        y={18}
        textAnchor="middle"
        fontFamily="var(--font-barlow-cond), 'Barlow Condensed', sans-serif"
        fontWeight="700"
        fontSize="16"
        fill="#17212b"
      >
        N
      </text>
      {bridges.map((b, i) => {
        const [x, y] = at(b);
        const dot = (
          <>
            <title>{`${b.name}: ${b.distanceMiles.toFixed(1)} mi`}</title>
            <circle
              className={s.popIn}
              cx={x.toFixed(1)}
              cy={y.toFixed(1)}
              r={i === 0 ? 7 : 4.5}
              fill={b.poor ? "#c62828" : "#17212b"}
              fillOpacity={i === 0 || b.poor ? 0.95 : 0.55}
              stroke="#fff"
              strokeWidth="1.5"
              style={{
                animationDelay: `${(0.3 + (i / bridges.length) * 1.8).toFixed(2)}s`,
              }}
            />
          </>
        );
        return b.hasPage === false ? (
          <g key={b.id}>{dot}</g>
        ) : (
          <a
            key={b.id}
            href={`/bridge/${b.state.toLowerCase()}/${encodeURIComponent(b.id)}`}
            aria-label={`${b.name}, ${b.distanceMiles.toFixed(1)} miles`}
          >
            {dot}
          </a>
        );
      })}
      <path
        className={s.pencil}
        d={`M${c},${c}L${nx.toFixed(1)},${ny.toFixed(1)}`}
        stroke="#c62828"
        strokeWidth="2"
        fill="none"
        style={{ ["--len" as string]: `${Math.max(len, 1).toFixed(0)}` }}
      />
    </svg>
  );
}
