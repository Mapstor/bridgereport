import { bridgePath } from '@/lib/urls';
import type { Drive } from '@/lib/drives';
import s from './look.module.css';

// A county and the drive past its covered bridges, drawn at build time: roads with their numbers,
// rivers, the larger towns, a red line from stop to stop. The line draws itself, the stops appear
// as it reaches them. Two drawings, wide and phone, so that numbers stay readable on both.

const INK = '#17212b';
const RED = '#c62828';
const COND = "var(--font-barlow-cond), 'Barlow Condensed', sans-serif";
const SECONDS = 7;
type Pt = [number, number];
type Rect = [number, number, number, number];
const r1 = (v: number) => Math.round(v * 10) / 10;
const hit = (a: Rect, b: Rect) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

function Drawing({ d, W, H, small }: { d: Drive; W: number; H: number; small: boolean }) {
  const [x0, y0, x1, y1] = d.frames[small ? 1 : 0];
  const at = (lon: number, lat: number): Pt => [((lon - x0) / (x1 - x0)) * W, ((y1 - lat) / (y1 - y0)) * H];
  // points less than a pixel or two apart are left out
  const line = (l: [number, number][]) => {
    let last: Pt = [-99, -99];
    return l.map(([a, b], i) => {
      const [x, y] = at(a, b);
      if (i && i < l.length - 1 && Math.hypot(x - last[0], y - last[1]) < (small ? 1.6 : 1.8)) return '';
      last = [x, y];
      return `${i ? 'L' : 'M'}${r1(x)},${r1(y)}`;
    }).join('');
  };
  const R = small ? (d.stops.length > 16 ? 9.5 : 11) : d.stops.length > 20 ? 12.5 : 14;

  // stops: the number stands on its bridge, or beside it on a short leader where two would touch
  const true_ = d.stops.map((b) => at(b.lon!, b.lat!));
  const put: Pt[] = true_.map(([x, y], i) => [x + Math.cos(i * 2.4) * 0.5, y + Math.sin(i * 2.4) * 0.5]);
  for (let k = 0; k < 400; k++) {
    for (let i = 0; i < put.length; i++)
      for (let j = i + 1; j < put.length; j++) {
        const [dx, dy] = [put[j][0] - put[i][0], put[j][1] - put[i][1]];
        const q = Math.hypot(dx, dy) || 0.01;
        const gap = R * 2.15 - q;
        if (gap > 0) for (const [m, sign] of [[i, -1], [j, 1]] as const) put[m] = [put[m][0] + (sign * dx * gap) / q / 2, put[m][1] + (sign * dy * gap) / q / 2];
      }
    if (k < 340) put.forEach((p, i) => { p[0] += (true_[i][0] - p[0]) * 0.06; p[1] += (true_[i][1] - p[1]) * 0.06; });
    put.forEach((p) => { p[0] = Math.min(W - R - 2, Math.max(R + 2, p[0])); p[1] = Math.min(H - R - 2, Math.max(R + 2, p[1])); });
  }
  const busy: Rect[] = put.map(([x, y]) => [x - R - 2, y - R - 2, x + R + 2, y + R + 2]);
  true_.forEach(([x, y]) => busy.push([x - 3, y - 3, x + 3, y + 3]));
  const free = (b: Rect) => b[0] > 2 && b[1] > 2 && b[2] < W - 2 && b[3] < H - 2 && !busy.some((o) => hit(o, b));

  const fs = small ? 13 : 16;
  const shown = d.towns.slice(0, small ? 5 : 9).map(([name, lat, lon]) => ({ name, p: at(lon, lat) })).filter(({ p: [x, y] }) => x > 0 && y > 0 && x < W && y < H);
  shown.forEach(({ p: [x, y] }) => busy.push([x - 4, y - 4, x + 4, y + 4]));
  const towns = shown.flatMap(({ name, p: [x, y] }) => {
    const w = name.length * fs * 0.47 + 4;
    const spots: [number, number, 'start' | 'end' | 'middle', Rect][] = [
      [x + 7, y + fs * 0.35, 'start', [x + 5, y - fs * 0.6, x + 9 + w, y + fs * 0.6]],
      [x - 7, y + fs * 0.35, 'end', [x - 9 - w, y - fs * 0.6, x - 5, y + fs * 0.6]],
      [x, y - 8, 'middle', [x - w / 2, y - 8 - fs, x + w / 2, y - 5]],
      [x, y + fs + 5, 'middle', [x - w / 2, y + 5, x + w / 2, y + fs + 9]],
    ];
    const ok = spots.find((t) => free(t[3]));
    if (!ok) return [];
    busy.push(ok[3]);
    return [{ name, x, y, tx: ok[0], ty: ok[1], a: ok[2] }];
  });

  // one number per road, on its longest piece, where there is room
  const rf = small ? 10.5 : 13;
  const seen = new Set<string>();
  const shields = [...d.roads].filter((q) => q[0]).sort((a, b) => a[1] - b[1] || b[2].length - a[2].length).flatMap(([n, rank, l]) => {
    if (seen.has(n) || (small && rank === 3)) return [];
    const pts = l.map(([a, b]) => at(a, b));
    const w = n.length * rf * 0.5 + 9;
    for (const f of [0.5, 0.35, 0.65, 0.22, 0.78, 0.1, 0.9]) {
      const [x, y] = pts[Math.round((pts.length - 1) * f)];
      const b: Rect = [x - w / 2 - 2, y - rf * 0.75, x + w / 2 + 2, y + rf * 0.75];
      if (free(b)) {
        busy.push(b);
        seen.add(n);
        return [{ n, x, y, w }];
      }
    }
    return [];
  }).slice(0, small ? 5 : 14);

  const named = new Set<string>();
  const waters = small ? [] : d.rivers.flatMap(([n, l]) => {
    if (!n || named.has(n)) return [];
    const pts = l.map(([a, b]) => at(a, b));
    const w = n.length * 6.6;
    for (const f of [0.5, 0.3, 0.7, 0.15, 0.85]) {
      const [x, y] = pts[Math.round((pts.length - 1) * f)];
      const b: Rect = [x + 6, y - 9, x + 8 + w, y + 9];
      if (free(b)) {
        busy.push(b);
        named.add(n);
        return [{ n, x: x + 8, y: y + 5 }];
      }
    }
    return [];
  });

  const total = d.legs.reduce((a, b) => a + b, 0) || 1;
  let gone = 0;
  const when = d.stops.map((_, i) => { if (i) gone += d.legs[i - 1]; return 0.5 + (gone / total) * SECONDS; });
  const tone = ['#c3ccd5', '#aab6c1', '#cfd7de'];
  return (
    <>
      <path d={d.outline.map((l) => `${line(l)}Z`).join('')} fill="#f3f6f9" stroke="none" />
      {d.rivers.map(([n, l], i) => <path key={`${n}${i}`} d={line(l)} stroke="#b5d0e1" strokeWidth={small ? 2 : 3} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
      {[3, 2, 1].map((k) => <path key={k} d={d.roads.filter((q) => q[1] === k).map((q) => line(q[2])).join('')} stroke={tone[k === 1 ? 1 : k === 2 ? 0 : 2]} strokeWidth={(small ? 0.7 : 1) * (k === 1 ? 3.4 : k === 2 ? 2.4 : 1.3)} fill="none" strokeLinejoin="round" />)}
      <path d={d.outline.map((l) => `${line(l)}Z`).join('')} fill="none" stroke={INK} strokeWidth={small ? 1.2 : 1.8} strokeLinejoin="round" />
      {waters.map((w) => <text key={w.n} x={r1(w.x)} y={r1(w.y)} fontSize="14" fontStyle="italic" fill="#33698a" stroke="#fff" strokeWidth="3" paintOrder="stroke">{w.n}</text>)}
      {shields.map((q) => (
        <g key={q.n}>
          <rect x={r1(q.x - q.w / 2)} y={r1(q.y - rf * 0.68)} width={r1(q.w)} height={r1(rf * 1.36)} fill="#fff" stroke="#5a6875" strokeWidth="1" />
          <text x={r1(q.x)} y={r1(q.y + rf * 0.36)} textAnchor="middle" fontFamily={COND} fontSize={rf} fontWeight="600" fill="#3c4854">{q.n}</text>
        </g>
      ))}
      {towns.map((t) => (
        <g key={t.name}>
          <rect x={r1(t.x - 2.8)} y={r1(t.y - 2.8)} width="5.6" height="5.6" fill="#fff" stroke={INK} strokeWidth="1.4" />
          <text x={r1(t.tx)} y={r1(t.ty)} textAnchor={t.a} fontSize={fs} fontWeight="600" fill={INK} stroke="#fff" strokeWidth="3.5" paintOrder="stroke">{t.name}</text>
        </g>
      ))}
      <path d={true_.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)},${r1(y)}`).join('')} pathLength="1" className={s.route} style={{ animationDuration: `${SECONDS}s` }} stroke={RED} strokeWidth={small ? 1.8 : 2.6} fill="none" strokeLinejoin="round" />
      {put.map(([x, y], i) => Math.hypot(x - true_[i][0], y - true_[i][1]) > R * 0.7 && (
        <g key={i} className={s.stop} style={{ animationDelay: `${when[i].toFixed(2)}s` }}>
          <path d={`M${r1(true_[i][0])},${r1(true_[i][1])}L${r1(x)},${r1(y)}`} stroke={INK} strokeWidth="1.2" />
          <circle cx={r1(true_[i][0])} cy={r1(true_[i][1])} r={small ? 2 : 3} fill={INK} />
        </g>
      ))}
      {d.stops.map((b, i) => (
        <a key={b.key} href={b.ids[0] ? bridgePath(b.ids[0]) : `#${b.key}`}>
          <title>{`${i + 1}. ${b.name}${b.year ? `, ${b.year}` : ''}${b.status === 1 ? ', open to cars' : ''}`}</title>
          <g className={s.stop} style={{ animationDelay: `${when[i].toFixed(2)}s` }}>
            <circle cx={r1(put[i][0])} cy={r1(put[i][1])} r={R} fill={b.status === 1 ? RED : INK} stroke="#fff" strokeWidth={small ? 1.4 : 2} />
            <text x={r1(put[i][0])} y={r1(put[i][1] + R * 0.38)} textAnchor="middle" fontFamily={COND} fontWeight="700" fontSize={r1(R * 1.18)} fill="#fff">{i + 1}</text>
          </g>
        </a>
      ))}
    </>
  );
}

export default function DriveMap({ drive, label }: { drive: Drive; label: string }) {
  const [x0, y0, x1, y1] = drive.frames[1];
  const tall = Math.round((400 * (y1 - y0)) / ((x1 - x0) * Math.cos((((y0 + y1) / 2) * Math.PI) / 180)));
  return (
    <div role="group" aria-label={label} className="border border-ink bg-white">
      <svg className={s.desk} viewBox="0 0 1180 700" style={{ width: '100%', height: 'auto', overflow: 'hidden' }}><Drawing d={drive} W={1180} H={700} small={false} /></svg>
      <svg className={s.phone} viewBox={`0 0 400 ${tall}`} style={{ width: '100%', height: 'auto', overflow: 'hidden' }}><Drawing d={drive} W={400} H={tall} small /></svg>
    </div>
  );
}
