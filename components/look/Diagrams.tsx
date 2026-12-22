import type { Diagram } from '@/lib/diagrams';

// Picture files of the drawings: what image search finds and what a class can print.
export default function Diagrams({ items }: { items: Diagram[] }) {
  return (
    <div className={`grid grid-cols-1 gap-8 ${items.length > 1 ? 'lg:grid-cols-2' : 'max-w-[820px]'}`}>
      {items.map((d) => (
        <figure key={d.src} className="m-0 flex flex-col gap-2">
          <a href={d.src} className="block border border-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.src} width={d.w} height={d.h} alt={d.alt} loading="lazy" decoding="async" className="block h-auto w-full" />
          </a>
          <figcaption className="text-[15px] text-ink-2">
            {d.title}.{' '}
            <a href={d.src} download className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Download the picture</a> (PNG, {d.w} × {d.h})
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
