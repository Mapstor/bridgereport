import type { CSSProperties } from 'react';
import { bridgePath } from '@/lib/urls';
import type { River, RiverCrossing } from '@/lib/rivers';
import s from './look.module.css';

const RUN = 6; // seconds from source to mouth
const START = 0.6;

/** the part of the frame a phone shows: the river with some land around it */
function crop(rows: { x: number; y: number }[], w: number, h: number, course: string) {
  const pts = [...course.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  const xs = [...pts.map((p) => p[0]), ...rows.map((r) => r.x)];
  const ys = [...pts.map((p) => p[1]), ...rows.map((r) => r.y)];
  const [x0, x1, y0, y1] = [Math.min(...xs) - 34, Math.max(...xs) + 34, Math.min(...ys) - 24, Math.max(...ys) + 24];
  let cw = Math.min(w, x1 - x0);
  const ch = Math.min(h, y1 - y0);
  if (cw < ch * 0.78) cw = ch * 0.78; // never narrower than a phone is
  return { cx: Math.max(0, Math.min(w - cw, (x0 + x1) / 2 - cw / 2)), cy: Math.max(0, Math.min(h - ch, (y0 + y1) / 2 - ch / 2)), cw, ch };
}

// The river draws itself from source to mouth with a towboat at its head, and each bridge drops in
// as the boat passes. Dots link to the bridges' records.
export default function RiverMap({ river, mark, car }: { river: Pick<River, 'map' | 'rows' | 'name'>; mark: RiverCrossing; /** a road instead of a river: a car runs along it, and its label hangs below the line or beside it; beside, the frame closes in on the road */ car?: 'below' | 'left' | 'right' }) {
  const { map: m, rows, name } = river;
  const c = crop(rows, m.w, m.h, m.course);
  const box = { '--cx': c.cx.toFixed(1), '--cy': c.cy.toFixed(1), '--cw': c.cw.toFixed(1), '--ch': c.ch.toFixed(1) } as CSSProperties;
  const left = car ? car === 'left' : mark.x > m.w / 2; // label on the side with more room
  const tx = mark.x + (left ? -26 : 26);
  const below = car === 'below';
  const drop = below ? 58 : 0;
  const delay = (at: number) => `${(START + at * RUN).toFixed(2)}s`;
  // on a road the bridges themselves are drawn: a dash per bridge along the line, at its length
  const dashes: number[] = [];
  if (car && m.mile) {
    let end = 0;
    for (const b of [...rows].sort((p, q) => p.at - q.at)) {
      const half = Math.max(1, (b.lengthFt / 10560) * m.mile);
      const from = Math.max(end, b.at * m.len - half);
      const to = Math.max(from + 0.5, b.at * m.len + half);
      dashes.push(from - end, to - from);
      end = to;
    }
  }
  return (
    <div className={`${s.riverBox} ${car && car !== 'below' ? s.riverCrop : ''}`} style={box}>
      <svg viewBox={`0 0 ${m.w} ${m.h}`} role="img" aria-label={`Map of the ${name} with its ${rows.length} road bridges as dots; red ones are rated poor`}>
        <path d={m.land} fill={car ? '#dde5ec' : '#eef2f6'} stroke="#fff" strokeWidth={car ? 0 : 1.6} strokeLinejoin="round" />
        <g className={c.cw > 640 ? s.svgText : undefined} fontFamily="var(--font-barlow), Barlow, sans-serif" fontSize="17" fill="#5b6875" textAnchor="middle">
          {m.labels.map(([n, x, y]) => (
            <text key={n} x={x} y={y}>
              {n}
            </text>
          ))}
        </g>
        <path d={m.course} fill="none" stroke={car ? '#fff' : '#dbe7f0'} strokeWidth={car ? 7 : 9} strokeLinecap="round" strokeLinejoin="round" />
        <path d={m.course} fill="none" stroke={car ? '#5b6875' : '#6b94ad'} strokeWidth={car ? 3 : 4.5} strokeLinecap="round" strokeLinejoin="round" className={s.riverLine} style={{ '--len': m.len + 4 } as CSSProperties} />
        {dashes.length > 0 && (
          <>
            <mask id="road-run" maskUnits="userSpaceOnUse" x="0" y="0" width={m.w} height={m.h}>
              <path d={m.course} fill="none" stroke="#fff" strokeWidth="24" className={s.riverLine} style={{ '--len': m.len + 4 } as CSSProperties} />
            </mask>
            <path d={m.course} fill="none" stroke="#17212b" strokeWidth="8" strokeDasharray={`0 ${dashes.map((d) => d.toFixed(1)).join(' ')} ${m.len}`} mask="url(#road-run)" />
          </>
        )}
        {rows.map((b) => {
          const dot = <circle className={s.popIn} cx={b.x} cy={b.y} r={car ? 4.6 : 5.4} fill={b.cond === 'poor' ? '#c62828' : '#17212b'} fillOpacity="0.86" stroke="#fff" strokeWidth="1.2" style={{ animationDelay: delay(b.at) }} />;
          const title = `${b.no}. ${b.call}${b.year ? `, ${b.year}` : ''}`;
          return b.page ? (
            <a key={b.id} href={bridgePath(b.id)}>
              <title>{title}</title>
              {dot}
            </a>
          ) : (
            <g key={b.id}>
              <title>{title}</title>
              {dot}
            </g>
          );
        })}
        <g className={s.riverMark} style={{ animationDelay: `${START + RUN}s` }} fontFamily="var(--font-barlow-cond), 'Barlow Condensed', sans-serif" fontWeight="700" fontSize="22" textAnchor={left ? 'end' : 'start'} stroke="#fff" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round">
          <path d={below ? `M${mark.x},${mark.y + 7}V${mark.y + 34}` : `M${mark.x + (left ? -8 : 8)},${mark.y}H${tx + (left ? 4 : -4)}`} stroke="#c62828" strokeWidth="2" />
          <text x={below ? mark.x - 4 : tx} y={mark.y - 2 + drop} fill="#17212b">
            {mark.call}
          </text>
          <text x={below ? mark.x - 4 : tx} y={mark.y + 21 + drop} fill="#c62828">
            {`the longest, ${mark.lengthFt >= 5280 ? `${(mark.lengthFt / 5280).toFixed(1)} mi` : `${Math.round(mark.lengthFt).toLocaleString('en-US')} ft`}`}
          </text>
        </g>
        <g className={s.boat} aria-hidden="true">
          {car ? (
            <g transform="translate(-15,-17)">
              <path d="M1,14V9.5Q1,8 3,7.7L7,7 11,2.4Q12,1.4 13.4,1.4H20Q21.4,1.4 22.3,2.4L26,7 28.2,7.6Q29.6,8 29.6,9.5V14Z" fill="#c62828" stroke="#fff" strokeWidth="1" />
              <circle cx="8" cy="14" r="3" fill="#17212b" stroke="#fff" strokeWidth="1" />
              <circle cx="23" cy="14" r="3" fill="#17212b" stroke="#fff" strokeWidth="1" />
            </g>
          ) : (
            <g transform="translate(-17,-15)">
              <path d="M0,9H34L30,17H3Z" fill="#17212b" />
              <path d="M5,9V1H15V9ZM17,9V5H27V9Z" fill="#17212b" stroke="#fff" strokeWidth="1" />
            </g>
          )}
          <animateMotion dur={`${RUN}s`} begin={`${START}s`} fill="freeze" calcMode="linear" path={m.course} />
        </g>
      </svg>
    </div>
  );
}
