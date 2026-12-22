import Link from '@/components/Link';
import type { ReactNode } from 'react';
import s from './look.module.css';

// Look D page frame (DESIGN.md): drafting-grid head with the answer as a sentence,
// full-width bands with 2 px ink rules, and the title block at the foot.

export interface Crumb {
  label: string;
  href?: string;
}

export function PageHead({ crumbs, title, lede, children }: { crumbs: Crumb[]; title: ReactNode; lede?: ReactNode; children?: ReactNode }) {
  return (
    <header className={s.grid}>
      <div className="mx-auto flex max-w-[1180px] flex-col gap-[18px] px-6 pb-9 pt-8">
        {crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="text-[15px] text-ink-2">
          {crumbs.map((c, i) => (
            <span key={c.label}>
              {i > 0 && <span className="mx-2">/</span>}
              {c.href ? (
                <Link href={c.href} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                  {c.label}
                </Link>
              ) : (
                <span>{c.label}</span>
              )}
            </span>
          ))}
        </nav>
        )}
        <h1 className="m-0 max-w-[1040px] font-cond text-[36px] font-bold leading-[1.02] md:text-[60px]">{title}</h1>
        {lede && <div className="m-0 max-w-[820px] text-[19px] leading-normal text-ink-2 md:text-[20px]">{lede}</div>}
        {children}
      </div>
    </header>
  );
}

export function Band({
  title,
  lede,
  children,
  panel = false,
  id,
  as = 'h2',
}: {
  title?: ReactNode;
  lede?: ReactNode;
  children?: ReactNode;
  panel?: boolean;
  id?: string;
  as?: 'h2' | 'h3';
}) {
  const H = as;
  return (
    <section id={id} className={panel ? 'border-y border-rule bg-[#f5f7f9]' : 'border-t-2 border-ink'}>
      <div className="mx-auto flex max-w-[1180px] flex-col gap-3 px-6 py-10">
        {title && <H className="m-0 font-cond text-[30px] font-bold leading-tight md:text-[36px]">{title}</H>}
        {lede && <div className="m-0 max-w-[860px] text-lg leading-normal text-ink-2">{lede}</div>}
        {children}
      </div>
    </section>
  );
}

export function Notes({ items }: { items: ReactNode[] }) {
  return (
    <ul className="m-0 grid list-none grid-cols-1 gap-x-12 gap-y-3.5 p-0 text-lg leading-normal md:grid-cols-2">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}

export function Fig({ children }: { children: ReactNode }) {
  return <strong className="font-cond text-[22px] tabular-nums">{children}</strong>;
}

export function TitleBlock({ drawing, source = 'FHWA National Bridge Inventory 2025', scale = 'As shown', sheet }: { drawing: string; source?: string; scale?: string; sheet: ReactNode }) {
  return (
    <section className="border-t-2 border-ink">
      <div className="mx-auto grid max-w-[1180px] grid-cols-2 px-6 text-[15px] leading-snug md:grid-cols-[2fr_2fr_1fr_1fr]">
        <div className="border-r border-[#c9d2db] py-4 pr-4">
          <div className="text-ink-3">Drawing</div>
          <div className="font-cond text-xl font-bold">{drawing}</div>
        </div>
        <div className="py-4 pl-4 md:border-r md:border-[#c9d2db] md:pr-4">
          <div className="text-ink-3">Source</div>
          <div>{source}</div>
        </div>
        <div className="border-r border-[#c9d2db] py-4 pr-4 md:pl-4">
          <div className="text-ink-3">Scale</div>
          <div className="font-semibold">{scale}</div>
        </div>
        <div className="py-4 pl-4">
          <div className="text-ink-3">Records</div>
          <div className="font-semibold">{sheet}</div>
        </div>
      </div>
    </section>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
      {children}
    </Link>
  );
}

export const tableClass = s.table;
/** columns a phone leaves out, counted from 1 */
export const hide = (...cols: number[]) => cols.map((n) => s[`h${n}`]).join(' ');
