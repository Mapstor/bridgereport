import type { ReactNode } from 'react';
import { dotMarkup, waves } from './dots';
import s from './look.module.css';

// "Every bridge" map (DESIGN.md): every mapped bridge as an ink dot, then the red pencil
// sweeps west to east and inks in the bridges rated poor. Images from scripts/render_ink_maps.py.

export interface InkMark {
  key: string;
  x: number;
  y: number;
  href: string;
  title: string;
  r?: number;
  fill?: string;
}

const MANY = 40;

interface InkMapProps {
  map: { key: string; w: number; h: number };
  alt: string;
  marks?: InkMark[];
  showPoor?: boolean;
  label?: { x: number; y: number; text: string; sub?: string };
  priority?: boolean;
  markDelay?: number; // seconds before the first mark drops in (after the sweep by default)
  regions?: { key: string; d: string; href: string; title: string }[]; // clickable outlines (states)
  children?: ReactNode; // drawn over the map, in its frame
}

export default function InkMap({ map, alt, marks = [], showPoor = true, label, priority = false, markDelay = 3.9, regions = [], children }: InkMapProps) {
  const { key, w, h } = map;
  const left = label ? label.x > w * 0.62 : false;
  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: w, aspectRatio: `${w} / ${h}` }}>
      {/* a phone gets the 900 px picture (scripts/small_maps.py), a quarter of the weight */}
      <picture>
        <source media="(max-width: 700px)" srcSet={`/maps/${key}-s.webp`} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/maps/${key}.webp`}
          width={w}
          height={h}
          alt={alt}
          className="absolute inset-0 h-full w-full"
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
        />
      </picture>
      {showPoor && (
        <>
          <picture>
            <source media="(max-width: 700px)" srcSet={`/maps/${key}-poor-s.webp`} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/maps/${key}-poor.webp`} width={w} height={h} alt="" aria-hidden="true" className={`absolute inset-0 h-full w-full ${s.sweep}`} loading={priority ? 'eager' : 'lazy'} decoding="async" />
          </picture>
          <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${s.scan}`} />
        </>
      )}
      {regions.length > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 h-full w-full" role="group" aria-label="States">
          {regions.map((r) => (
            <a key={r.key} href={r.href} aria-label={r.title}>
              <title>{r.title}</title>
              <path d={r.d} className={s.region} />
            </a>
          ))}
        </svg>
      )}
      {(marks.length > 0 || label) && (
        <svg viewBox={`0 0 ${w} ${h}`} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" role={marks.length ? 'group' : undefined} aria-label={marks.length ? 'Marked bridges' : undefined} aria-hidden={marks.length ? undefined : true}>
          {/* one after another; many of them in waves, or the last would wait half a minute */}
          {marks.length > MANY && (
            <g className="pointer-events-auto" fill="#c62828" stroke="#fff" strokeWidth="1.5">
              {waves(marks.map((m, i) => ({ ...m, i })), (m) => m.i / marks.length).map((w) => (
                <g
                  key={w.at}
                  className={s.landIn}
                  style={{ animationDelay: `${(markDelay + w.at * 3).toFixed(2)}s` }}
                  dangerouslySetInnerHTML={{ __html: dotMarkup(w.dots.map((m) => ({ href: m.href, title: m.title, cx: m.x, cy: m.y, r: m.r ?? 5, fill: m.fill }))) }}
                />
              ))}
            </g>
          )}
          {marks.length <= MANY && marks.map((m, i) => (
            <a key={m.key} href={m.href} aria-label={m.title} className="pointer-events-auto">
              <title>{m.title}</title>
              <circle
                className={s.mark}
                cx={m.x.toFixed(1)}
                cy={m.y.toFixed(1)}
                r={m.r ?? 5}
                fill={m.fill ?? '#c62828'}
                stroke="#fff"
                strokeWidth="1.5"
                style={{ animationDelay: `${(markDelay + i * 0.08).toFixed(2)}s` }}
              />
            </a>
          ))}
          {label && (
            <g className={s.svgText} fontFamily="var(--font-barlow-cond), 'Barlow Condensed', sans-serif" fontWeight="700" fontSize="19">
              <path d={`M${label.x},${label.y}l${left ? -26 : 26},-34h${left ? -10 : 10}`} stroke="#17212b" strokeWidth="1.2" fill="none" />
              <text x={label.x + (left ? -40 : 40)} y={label.y - 30} textAnchor={left ? 'end' : 'start'} fill="#17212b">
                {label.text}
              </text>
              {label.sub && (
                <text x={label.x + (left ? -40 : 40)} y={label.y - 10} textAnchor={left ? 'end' : 'start'} fill="#c62828">
                  {label.sub}
                </text>
              )}
            </g>
          )}
        </svg>
      )}
      {children}
    </div>
  );
}
