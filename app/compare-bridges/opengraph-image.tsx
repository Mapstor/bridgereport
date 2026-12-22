import { shareCard, cardSize } from '@/lib/share-card';
import { famous, type Famous } from '@/lib/famous';

export const alt = 'The Golden Gate Bridge and the Brooklyn Bridge drawn over each other to one scale';
export const size = cardSize;
export const contentType = 'image/png';

const H = 226;
const WATER = 198;
const r = (v: number) => Math.round(v * 10) / 10;

/** a suspension bridge at k pixels a foot */
function hung(f: Famous, k: number, color: string, w: number): string {
  const half = (f.span!.ft * k) / 2;
  const [a, z] = [600 - half, 600 + half];
  const top = WATER - f.tower!.ft * k;
  const road = WATER - f.under!.ft * k;
  const side = f.span!.ft * 0.2 * k;
  const ctrl = 2 * (road - 3) - top;
  let ropes = '';
  const n = Math.round((z - a) / 13);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    ropes += `M${r(a + t * (z - a))},${r((1 - t) ** 2 * top + 2 * (1 - t) * t * ctrl + t * t * top)}V${r(road)}`;
  }
  return `<g fill="none" stroke="${color}"><path d="${ropes}" stroke-width="1.1" opacity="0.7"/><path d="M${r(a - side)},${r(road)}Q${r(a - side * 0.42)},${r(top + (road - top) * 0.7)} ${r(a)},${r(top)}Q600,${r(ctrl)} ${r(z)},${r(top)}Q${r(z + side * 0.42)},${r(top + (road - top) * 0.7)} ${r(z + side)},${r(road)}" stroke-width="${w}"/><path d="M${r(a - side)},${r(road)}H${r(z + side)}" stroke-width="${w + 2}"/><path d="M${r(a)},${WATER + 4}V${r(top)}M${r(z)},${WATER + 4}V${r(top)}" stroke-width="${w * 2.6}"/></g>`;
}

export default function Card() {
  const [a, b] = [famous('golden-gate-bridge')!, famous('brooklyn-bridge')!];
  const k = 1192 / (a.span!.ft * 1.4);
  const ft = (v: number) => `${v.toLocaleString('en-US')} ft`;
  return shareCard({
    where: 'Any two, drawn to one scale',
    title: 'Compare two bridges',
    sub: 'Golden Gate or Brooklyn: which one is bigger?',
    foot: { height: H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${H}" viewBox="0 0 1200 ${H}"><rect y="${WATER}" width="1200" height="${H - WATER}" fill="#e3ecf2"/>${hung(a, k, '#17212b', 4)}${hung(b, k, '#c62828', 3)}</svg>` },
    stats: [
      { label: 'Golden Gate towers', value: ft(a.tower!.ft) },
      { label: 'Brooklyn towers', value: ft(b.tower!.ft), red: true },
      { label: 'Golden Gate span', value: ft(a.span!.ft) },
      { label: 'Brooklyn span', value: ft(b.span!.ft), red: true },
    ],
  });
}
