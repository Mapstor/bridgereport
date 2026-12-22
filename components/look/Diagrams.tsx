import type { Diagram } from '@/lib/diagrams';
import { SITE } from '@/lib/urls';
import CopyCode from '@/components/CopyCode';
import FreeToUse from './FreeToUse';

// Picture files of the drawings: what image search finds, what a class can print and what another
// site can show with a link back.
export default function Diagrams({ items, page }: { items: Diagram[]; /** where they stand, as a site path */ page: string }) {
  const code = (d: Diagram) =>
    `<img src="${SITE}${d.src}" alt="${d.alt.replace(/"/g, '&quot;')}" width="${d.w}" height="${d.h}" style="max-width:100%;height:auto" loading="lazy">\n<p>Drawing: <a href="${SITE}${page}">BridgeReport.org</a></p>`;
  return (
    <div className={`grid grid-cols-1 items-start gap-8 ${items.length > 1 ? 'lg:grid-cols-2' : 'max-w-[820px]'}`}>
      {items.map((d) => (
        <figure key={d.src} className="m-0 flex min-w-0 flex-col gap-2">
          <a href={d.src} className="block border border-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.src} width={d.w} height={d.h} alt={d.alt} loading="lazy" decoding="async" className="block h-auto w-full" />
          </a>
          <figcaption className="text-[15px] text-ink-2">
            {d.title}.{' '}
            <a href={d.src} download className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Download the picture</a> (PNG, {d.w} × {d.h}). <FreeToUse what="it" />
          </figcaption>
          <details className="m-0 text-[17px] leading-normal">
            <summary className="cursor-pointer font-semibold underline decoration-1 underline-offset-4">Put this picture on your site</summary>
            <CopyCode code={code(d)} label={`Code for the picture: ${d.title}`} />
          </details>
        </figure>
      ))}
    </div>
  );
}
