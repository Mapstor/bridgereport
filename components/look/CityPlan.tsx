import s from './look.module.css';

// A city as a site plan: its boundary, one dot per bridge at its recorded position (red when
// rated poor), the best-known bridges numbered as in the table below it (from 768 px up; on a
// phone the numbers would be 5 px high), and a scale bar.
export interface PlanPoint {
  lon: number;
  lat: number;
  poor: boolean;
}
export interface PlanMark {
  no: number;
  lon: number;
  lat: number;
  href: string;
  title: string;
}

const W = 1000;
const H = 620;
const PAD = 34;

export default function CityPlan({ outline, points, marks, label }: { outline: [number, number][][]; points: PlanPoint[]; marks: PlanMark[]; label: string }) {
  const ring = outline.flat();
  const lats = ring.map((p) => p[1]);
  const lat0 = (Math.min(...lats) + Math.max(...lats)) / 2;
  const k = Math.cos((lat0 * Math.PI) / 180);
  // points just outside (long bridges that reach the city) widen the frame a little, not a lot
  const xs = ring.map((p) => p[0] * k);
  const x0r = Math.min(...xs);
  const x1r = Math.max(...xs);
  const y0r = Math.min(...lats);
  const y1r = Math.max(...lats);
  const grow = 0.12 * Math.max(x1r - x0r, y1r - y0r);
  const near = points.filter((p) => p.lon * k > x0r - grow && p.lon * k < x1r + grow && p.lat > y0r - grow && p.lat < y1r + grow);
  const x0 = Math.min(x0r, ...near.map((p) => p.lon * k));
  const x1 = Math.max(x1r, ...near.map((p) => p.lon * k));
  const y0 = Math.min(y0r, ...near.map((p) => p.lat));
  const y1 = Math.max(y1r, ...near.map((p) => p.lat));
  const scale = Math.min((W - 2 * PAD) / (x1 - x0 || 1e-6), (H - 2 * PAD) / (y1 - y0 || 1e-6));
  const w = Math.max(420, (x1 - x0) * scale + 2 * PAD);
  const h = Math.max(260, (y1 - y0) * scale + 2 * PAD);
  const px = (lon: number) => (lon * k - (x0 + x1) / 2) * scale + w / 2;
  const py = (lat: number) => ((y0 + y1) / 2 - lat) * scale + h / 2;
  const xy = (lon: number, lat: number) => `${px(lon).toFixed(1)},${py(lat).toFixed(1)}`;

  const border = outline.map((r) => `M${r.map(([lo, la]) => xy(lo, la)).join('L')}Z`).join('');
  const dots = (poor: boolean) =>
    near
      .filter((p) => p.poor === poor)
      .map((p) => `M${xy(p.lon, p.lat)}h.01`)
      .join('');
  const many = points.length > 400;

  // number tags: next to their dot, in the first spot that is free
  const R = 13;
  const placed: { x: number; y: number }[] = [];
  const tags = marks
    .filter((m) => m.lon * k >= x0 - 1e-9 && m.lon * k <= x1 + 1e-9 && m.lat >= y0 - 1e-9 && m.lat <= y1 + 1e-9)
    .map((m) => {
      const ax = px(m.lon);
      const ay = py(m.lat);
      let best = { x: ax + 24, y: ay - 24 };
      search: for (const d of [26, 40, 56, 74, 94]) {
        for (let a = 0; a < 12; a++) {
          const t = -Math.PI / 4 + (a * Math.PI) / 6;
          const x = ax + d * Math.cos(t);
          const y = ay + d * Math.sin(t);
          if (x < R + 2 || y < R + 2 || x > w - R - 2 || y > h - R - 2) continue;
          if (placed.every((q) => Math.hypot(q.x - x, q.y - y) > 2 * R + 4)) {
            best = { x, y };
            break search;
          }
        }
      }
      placed.push(best);
      return { ...m, ax, ay, ...best };
    });

  // scale bar: the round number of miles nearest a fifth of the width
  const perMile = scale / 69.1;
  const miles = [0.25, 0.5, 1, 2, 5, 10, 20].reduce((a, b) => (Math.abs(b * perMile - w / 5) < Math.abs(a * perMile - w / 5) ? b : a));

  return (
    <svg viewBox={`0 0 ${w.toFixed(0)} ${h.toFixed(0)}`} role="img" aria-label={label} className="mx-auto block h-auto w-full" style={{ maxWidth: w }}>
      <path d={border} fill="#eef2f6" stroke="#17212b" strokeWidth="1.6" strokeLinejoin="round" />
      <path d={dots(false)} stroke="#17212b" strokeOpacity={many ? 0.42 : 0.55} strokeWidth={many ? 4.2 : 6} strokeLinecap="round" fill="none" />
      <path d={dots(true)} stroke="#c62828" strokeWidth={many ? 6 : 8} strokeLinecap="round" fill="none" className={s.rowIn} />
      {tags.map((t) => (
        <path key={`l${t.no}`} className="hidden md:block" d={`M${t.ax.toFixed(1)},${t.ay.toFixed(1)}L${t.x.toFixed(1)},${t.y.toFixed(1)}`} stroke="#17212b" strokeWidth="1.2" />
      ))}
      {tags.map((t) => (
        <a key={t.no} href={t.href} aria-label={t.title}>
          <title>{t.title}</title>
          <circle cx={t.ax.toFixed(1)} cy={t.ay.toFixed(1)} r="4" fill="#17212b" stroke="#fff" strokeWidth="1.2" />
          <circle className="hidden md:block" cx={t.x.toFixed(1)} cy={t.y.toFixed(1)} r={R} fill="#fff" stroke="#17212b" strokeWidth="1.6" />
          <text className="hidden md:block" x={t.x.toFixed(1)} y={(t.y + 5.5).toFixed(1)} textAnchor="middle" fontFamily="var(--font-barlow-cond), 'Barlow Condensed', sans-serif" fontWeight="700" fontSize="16" fill="#17212b">
            {t.no}
          </text>
        </a>
      ))}
      <g fontFamily="var(--font-barlow), Barlow, sans-serif" className="text-[32px] md:text-[15px]" fill="#3b4652">
        <path d={`M12,${(h - 12).toFixed(1)}v-7m0,3.5h${(miles * perMile).toFixed(1)}m0,-3.5v7`} stroke="#17212b" strokeWidth="1.6" fill="none" />
        <text x={(20 + miles * perMile).toFixed(1)} y={(h - 9).toFixed(1)}>
          {miles} mi
        </text>
      </g>
    </svg>
  );
}
