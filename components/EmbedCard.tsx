import type { ReactNode } from 'react';
import { SITE } from '@/lib/urls';

// A bridge or a state as a card for other sites (/embed/…), in look D. The source link is the
// point of the card: it opens the full page here.

export interface EmbedStat {
  label: string;
  value: string;
  red?: boolean;
}

export default function EmbedCard({ title, sub, stats, href, compact, dark, picture }: { title: string; sub?: string | null; stats: EmbedStat[]; href: string; compact: boolean; dark: boolean; picture?: ReactNode }) {
  const c = dark ? { box: 'bg-ink border-white text-white', soft: 'text-[#c9d2db]', red: 'text-[#ff8a80]' } : { box: 'bg-white border-ink text-ink', soft: 'text-ink-2', red: 'text-pencil' };
  const link = (
    <a href={SITE + href} target="_blank" rel="noopener" className="underline decoration-1 underline-offset-2">
      BridgeReport.org
    </a>
  );
  return (
    <div data-embed className={`${picture ? 'max-w-[480px]' : 'max-w-[440px]'} border-2 p-4 ${c.box}`}>
      <h1 className="m-0 font-cond text-[26px] font-bold leading-tight">{title}</h1>
      {sub && <p className={`m-0 mt-0.5 text-[16px] leading-snug ${c.soft}`}>{sub}</p>}
      {picture && <div className="mt-3">{picture}</div>}
      <dl className={`m-0 mt-3 grid gap-x-6 gap-y-2 ${compact ? 'grid-cols-2' : 'grid-cols-2 border-t border-current/30 pt-3'}`}>
        {(compact ? stats.slice(0, 2) : stats).map((s) => (
          <div key={s.label}>
            <dt className={`text-[14px] ${c.soft}`}>{s.label}</dt>
            <dd className={`m-0 font-cond text-[24px] font-bold leading-tight tabular-nums ${s.red ? c.red : ''}`}>{s.value}</dd>
          </div>
        ))}
      </dl>
      <p className={`m-0 mt-3 text-[14px] ${c.soft}`}>
        National Bridge Inventory 2025, from {link}
      </p>
    </div>
  );
}
