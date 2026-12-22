import { ImageResponse } from 'next/og';
import { readFileSync } from 'fs';
import { join } from 'path';
import { kindOf, type Kind } from '@/components/look/BridgeElevation';

// Share cards in look D: drafting grid, ink type, the answer in red pencil, a side elevation at
// the foot. Used by every opengraph-image route.
export const cardSize = { width: 1200, height: 630 };

const INK = '#17212b';
const RED = '#c62828';
const W = 1200;

function font(file: string) {
  return readFileSync(join(process.cwd(), 'data', 'fonts', file));
}

/** the structure above and below a deck at y = 70 in a 1200 x 150 strip */
function elevation(kind: Kind): string {
  const deck = 70;
  const ground = 128;
  const piers = (xs: number[]) => xs.map((x) => `<path d="M${x},${deck}V${ground}" stroke="${INK}" stroke-width="7"/>`).join('');
  const line = (d: string, w = 3) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}"/>`;
  let body = '';
  if (kind === 'suspension') {
    body = line(`M120,${deck}Q250,${deck - 6} 400,12Q600,118 800,12Q950,${deck - 6} 1080,${deck}`, 4);
    for (let x = 430; x <= 770; x += 34) body += line(`M${x},${12 + 106 * 2 * ((x - 400) / 400) * (1 - (x - 400) / 400)}V${deck}`, 1.5);
    body += `<path d="M400,6V${ground}M800,6V${ground}" stroke="${INK}" stroke-width="12"/>` + piers([120, 1080]);
  } else if (kind === 'stayed') {
    for (const t of [420, 780]) for (let i = 1; i <= 6; i++) body += line(`M${t},${8 + i * 4}L${t - i * 45},${deck}M${t},${8 + i * 4}L${t + i * 29},${deck}`, 1.6);
    body += `<path d="M420,2V${ground}M780,2V${ground}" stroke="${INK}" stroke-width="11"/>` + piers([150, 1050]);
  } else if (kind === 'trussThru' || kind === 'trussDeck' || kind === 'movable') {
    const y1 = kind === 'trussDeck' ? deck + 4 : 24;
    const y2 = kind === 'trussDeck' ? 112 : deck - 4;
    let d = `M300,${kind === 'trussDeck' ? y1 : y2}L345,${kind === 'trussDeck' ? y2 : y1}H855L900,${kind === 'trussDeck' ? y1 : y2}`;
    for (let i = 0; i < 12; i++) d += `M${345 + i * 46.4},${i % 2 ? y2 : y1}L${345 + (i + 1) * 46.4},${i % 2 ? y1 : y2}`;
    body = line(d) + piers([300, 900, 120, 1080]);
  } else if (kind === 'archDeck' || kind === 'archThru') {
    const top = kind === 'archThru' ? 8 : deck + 8;
    body = line(`M300,${ground}Q600,${2 * top - ground} 900,${ground}`, 6);
    for (let x = 340; x <= 860; x += 40) {
      const t = (x - 300) / 600;
      const y = (1 - t) ** 2 * ground + 2 * t * (1 - t) * (2 * top - ground) + t ** 2 * ground;
      body += line(`M${x},${deck}V${y}`, 1.8);
    }
    body += piers([300, 900, 120, 1080]);
  } else if (kind === 'culvert') {
    body = `<path d="M60,${deck}H1140V${ground}H60Z" fill="#eef2f6" stroke="${INK}" stroke-width="3"/><path d="M430,${ground}V96a42,42 0 0 1 84,0V${ground}M686,${ground}V96a42,42 0 0 1 84,0V${ground}" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
  } else {
    body = piers([150, 330, 510, 690, 870, 1050]);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="150" viewBox="0 0 1200 150"><rect y="${ground}" width="1200" height="22" fill="#e3ecf2"/><path d="M0,${ground}H1200" stroke="#a9bfcd" stroke-width="2"/>${body}<path d="M0,${deck}H1200" stroke="${INK}" stroke-width="9"/></svg>`;
}

const GRID = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><path d="${Array.from({ length: 49 }, (_, i) => `M${i * 25},0V630`).join('')}${Array.from({ length: 25 }, (_, i) => `M0,${i * 25}H1200`).join('')}" stroke="#e8eef3" stroke-width="1"/></svg>`;
const uri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

export interface Card {
  /** top right: "Michigan" */
  where: string;
  title: string;
  sub?: string;
  stats: { label: string; value: string; red?: boolean }[];
  design?: string | null;
  /** a drawing of its own at the foot, 1200 wide, shapes only */
  foot?: { svg: string; height: number };
}

export function shareCard({ where, title, sub, stats, design, foot }: Card): ImageResponse {
  const size = title.length > 46 ? 64 : title.length > 28 ? 80 : 98;
  const cut = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#fff', color: INK, fontFamily: 'Barlow', position: 'relative' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={uri(GRID)} width={W} height={630} alt="" style={{ position: 'absolute', left: 0, top: 0 }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '38px 56px 0', fontSize: 32, fontFamily: 'Barlow Condensed', fontWeight: 700 }}>
          <span>BridgeReport.org</span>
          <span style={{ color: '#3b4652' }}>{where}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', padding: '26px 56px 0', flexGrow: 1 }}>
          <div style={{ display: 'flex', fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: size, lineHeight: 1.02 }}>{cut(title, 84)}</div>
          {sub && <div style={{ display: 'flex', marginTop: 12, fontSize: 32, color: '#3b4652' }}>{cut(sub, 62)}</div>}
          <div style={{ display: 'flex', marginTop: 'auto', marginBottom: 20 }}>
            {stats.slice(0, 4).map((s) => (
              <div key={s.label} style={{ display: 'flex', flexDirection: 'column', marginRight: 58 }}>
                <span style={{ fontSize: 26, color: '#4b5866' }}>{s.label}</span>
                <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 62, lineHeight: 1.05, color: s.red ? RED : INK }}>{s.value}</span>
              </div>
            ))}
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={uri(foot?.svg ?? elevation(kindOf(design)))} width={W} height={foot?.height ?? 150} alt="" />
      </div>
    ),
    {
      ...cardSize,
      fonts: [
        { name: 'Barlow Condensed', data: font('barlow-condensed-latin-700-normal.woff'), weight: 700, style: 'normal' },
        { name: 'Barlow', data: font('barlow-latin-500-normal.woff'), weight: 500, style: 'normal' },
      ],
    }
  );
}
