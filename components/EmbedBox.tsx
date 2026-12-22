import CopyCode from './CopyCode';
import { SITE } from '@/lib/urls';

// "Put this on your site": the code of a card under /embed. The credit line is a plain link with the
// site's name in it, nothing else.
export default function EmbedBox({ what, src, page, title, height, width = 480 }: { what: string; src: string; page: string; title: string; height: number; width?: number }) {
  const code = `<iframe src="${SITE}${src}" title="${title}" width="100%" height="${height}" style="max-width:${width}px;border:0" loading="lazy"></iframe>\n<p>Source: <a href="${SITE}${page}">BridgeReport.org</a></p>`;
  return (
    <details className="m-0 text-lg leading-normal">
      <summary className="cursor-pointer font-semibold underline decoration-1 underline-offset-4">Put {what} on your site</summary>
      <p className="m-0 mt-3 max-w-[640px] text-ink-2">Paste this where the card should stand. It always shows the current figures. Please keep the line with the source.</p>
      <CopyCode code={code} label={`Code for ${what}`} />
    </details>
  );
}
