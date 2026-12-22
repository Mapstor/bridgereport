import { dotMarkup, RED, waves } from "./dots";
import s from "./look.module.css";

export interface TimelineDot {
  key: string;
  year: number;
  href: string;
  title: string;
  red: boolean;
}

// Year-built timeline: one dot per record, stacked in its year; the axis is drawn in pencil
// and the dots drop in left to right, oldest first. With `bin` (years per column, e.g. 10)
// each column holds a small grid of dots, so one crowded year cannot make the chart tall, and
// on a phone the scroller opens at the right end, where the bulk of the dots is.
export default function Timeline({
  dots,
  from,
  to,
  label,
  bin,
}: {
  dots: TimelineDot[];
  from: number;
  to: number;
  label?: { year: number; text: string };
  bin?: number;
}) {
  const x = (y: number) => 40 + ((y - from) / (to - from)) * 1100;
  const step = 7.4;
  const colW = bin ? (1100 * bin) / (to - from) : 0;
  const perRow = bin ? Math.max(1, Math.floor((colW - 6) / step)) : 1;
  const stack: Record<number, number> = {};
  const placed = [...dots]
    .sort((a, b) => a.year - b.year)
    .map((d) => {
      const key = bin ? Math.floor((d.year - from) / bin) : d.year;
      const n = (stack[key] = (stack[key] ?? 0) + 1) - 1;
      if (!bin) return { ...d, cx: x(d.year), k: n + 1 };
      const left = x(from + key * bin) + (colW - perRow * step) / 2 + step / 2;
      return {
        ...d,
        cx: left + (n % perRow) * step,
        k: Math.floor(n / perRow) + 1,
      };
    });
  const rows = (key: number) =>
    bin ? Math.ceil((stack[key] ?? 1) / perRow) : (stack[key] ?? 1);
  const tallest = Math.max(
    ...Object.keys(stack).map((k) => rows(Number(k))),
    1,
  );
  const base = 40 + tallest * step + 14;
  const H = base + 46;
  const ticks: number[] = [];
  for (let y = Math.ceil(from / 20) * 20; y <= to; y += 20) ticks.push(y);
  const labelKey = label
    ? bin
      ? Math.floor((label.year - from) / bin)
      : label.year
    : 0;
  const labelDot = label
    ? placed.find((d) => d.year === label.year)
    : undefined;
  const lx = labelDot ? labelDot.cx : label ? x(label.year) : 0;
  const ly = label ? base - rows(labelKey) * step - 10 : 0;
  return (
    <div
      className="-mx-6 overflow-x-auto px-6 md:mx-0 md:px-0"
      style={bin ? { direction: "rtl" } : undefined}
    >
      <svg
        viewBox={`0 0 1180 ${H}`}
        role="img"
        aria-label={`Timeline of ${dots.length} bridges by year built, ${from} to ${to}`}
        className="block h-auto w-full"
        style={{ minWidth: 760, direction: "ltr" }}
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
          {ticks.map((t) =>
            bin && t + bin > to ? null : (
              <text
                key={t}
                x={bin ? x(t + bin / 2) : x(t)}
                y={base + 28}
                textAnchor="middle"
              >
                {bin ? `${t}s` : t}
              </text>
            ),
          )}
        </g>
        <g fill="#17212b" fillOpacity="0.6">
          {waves(placed, (d) => (d.year - from) / (to - from)).map((w) => (
            <g
              key={w.at}
              className={s.landIn}
              style={{ animationDelay: `${(0.6 + w.at * 2.6).toFixed(2)}s` }}
              dangerouslySetInnerHTML={{
                __html: dotMarkup(
                  w.dots.map((d) => ({
                    ...d,
                    cy: base - 6 - (d.k - 1) * step,
                    r: 3.1,
                    ...(d.red ? RED : {}),
                  })),
                ),
              }}
            />
          ))}
        </g>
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
