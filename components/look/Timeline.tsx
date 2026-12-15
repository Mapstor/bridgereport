import s from "./look.module.css";

export interface TimelineDot {
  key: string;
  year: number;
  href: string;
  title: string;
  red: boolean;
}

// Year-built timeline: one dot per record, stacked in its year; the axis is drawn in pencil
// and the dots drop in left to right, oldest first.
export default function Timeline({
  dots,
  from,
  to,
  label,
}: {
  dots: TimelineDot[];
  from: number;
  to: number;
  label?: { year: number; text: string };
}) {
  const x = (y: number) => 40 + ((y - from) / (to - from)) * 1100;
  const stack: Record<number, number> = {};
  const placed = [...dots]
    .sort((a, b) => a.year - b.year)
    .map((d) => {
      const k = (stack[d.year] = (stack[d.year] ?? 0) + 1);
      return { ...d, cx: x(d.year), k };
    });
  const tallest = Math.max(...Object.values(stack), 1);
  const step = 7.4;
  const base = 40 + tallest * step + 14;
  const H = base + 46;
  const ticks: number[] = [];
  for (let y = Math.ceil(from / 20) * 20; y <= to; y += 20) ticks.push(y);
  const lx = label ? x(label.year) : 0;
  const ly = label ? base - (stack[label.year] ?? 1) * step - 10 : 0;
  return (
    <div className="-mx-6 overflow-x-auto px-6 md:mx-0 md:px-0">
      <svg
        viewBox={`0 0 1180 ${H}`}
        role="img"
        aria-label={`Timeline of ${dots.length} bridges by year built, ${from} to ${to}`}
        className="block h-auto w-full"
        style={{ minWidth: 760 }}
      >
        <path
          className={s.pencil}
          d={`M40,${base}H1140`}
          stroke="#17212b"
          strokeWidth="2.5"
          style={{ ["--len" as string]: "1100" }}
        />
        <path
          d={ticks.map((t) => `M${x(t)},${base}v8`).join("")}
          stroke="#17212b"
          strokeWidth="1.4"
        />
        <g
          fontFamily="var(--font-barlow), Barlow, sans-serif"
          fontSize="15"
          fill="#3b4652"
        >
          {ticks.map((t) => (
            <text key={t} x={x(t)} y={base + 28} textAnchor="middle">
              {t}
            </text>
          ))}
        </g>
        {placed.map((d) => (
          <a key={d.key} href={d.href} aria-label={d.title}>
            <title>{d.title}</title>
            <circle
              className={s.popIn}
              cx={d.cx.toFixed(1)}
              cy={(base - 6 - (d.k - 1) * step).toFixed(1)}
              r="3.1"
              fill={d.red ? "#c62828" : "#17212b"}
              fillOpacity={d.red ? 0.95 : 0.6}
              style={{
                animationDelay: `${(0.6 + ((d.year - from) / (to - from)) * 2.6).toFixed(2)}s`,
              }}
            />
          </a>
        ))}
        {label && (
          <g
            fontFamily="var(--font-barlow-cond), 'Barlow Condensed', sans-serif"
            fontWeight="700"
            fontSize="19"
          >
            <path
              d={`M${lx},${ly}V${ly - 34}h10`}
              stroke="#17212b"
              strokeWidth="1.2"
              fill="none"
            />
            <text
              x={lx + 14}
              y={ly - 29}
              fill="#c62828"
              stroke="#fff"
              strokeWidth="4"
              paintOrder="stroke"
            >
              {label.text}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
