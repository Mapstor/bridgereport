import type { ReactNode } from 'react';
import { Band } from './Sheet';

// Questions people type, answered in a sentence or two; the same text goes into the page's schema.
export default function Questions({ title, faq, children }: { title: string; faq: [string, string][]; children?: ReactNode }) {
  return (
    <Band title={title}>
      <dl className="m-0 grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
        {faq.map(([q, a]) => (
          <div key={q}>
            <dt className="font-cond text-[22px] font-bold leading-tight">{q}</dt>
            <dd className="m-0 mt-1.5 text-lg leading-normal text-ink-2">{a}</dd>
          </div>
        ))}
      </dl>
      {children}
    </Band>
  );
}
