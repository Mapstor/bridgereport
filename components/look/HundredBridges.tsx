import type { ReactNode } from 'react';

// "If America had 100 bridges": a hundred little bridges and a row of facts to pick from; the ones a
// fact covers turn red one after another. Radio buttons and CSS, no script; every sentence is in the page.

export interface HundredFact {
  key: string;
  /** on the button: "in poor condition" */
  label: string;
  /** out of 100 */
  n: number;
  text: ReactNode;
}

const ICON = 'M1,13H47M10,13V25M38,13V25M10,13Q24,-1 38,13M17,13V9M24,13V7M31,13V9';

export default function HundredBridges({ facts, label }: { facts: HundredFact[]; label: string }) {
  const css = facts
    .map(
      (f) =>
        `.hb-${f.key}:checked~.hb-grid path:nth-child(-n+${f.n}){stroke:#c62828;stroke-width:3.4}` +
        `.hb-${f.key}:checked~.hb-grid-s path:nth-child(-n+${f.n}){stroke:#c62828;stroke-width:3.4}` +
        `.hb-${f.key}:checked~.hb-keys label[for=hb-${f.key}]{background:#17212b;color:#fff}` +
        `.hb-${f.key}:focus-visible~.hb-keys label[for=hb-${f.key}]{outline:3px solid #c62828;outline-offset:2px}` +
        `.hb-${f.key}:checked~.hb-says>[data-k=${f.key}]{display:block}`,
    )
    .join('');
  const grid = (cols: number) => {
    const rows = 100 / cols;
    return (
      <>
        {Array.from({ length: 100 }, (_, i) => (
          <path key={i} d={ICON} transform={`translate(${(i % cols) * 56 + 4},${Math.floor(i / cols) * 38 + 4})`} style={{ transitionDelay: `${i * 14}ms` }} />
        ))}
        <title>{`${label}: a hundred bridges in ${rows} rows`}</title>
      </>
    );
  };
  return (
    <div className="relative">
      <style>{`.hb-r{position:absolute;opacity:0;pointer-events:none}.hb-grid path,.hb-grid-s path{fill:none;stroke:#9aa6b2;stroke-width:2.4;transition:stroke .25s,stroke-width .25s}.hb-says>*{display:none}.hb-grid-s{display:none}@media(max-width:700px){.hb-grid{display:none}.hb-grid-s{display:block}}@media(prefers-reduced-motion:reduce){.hb-grid path,.hb-grid-s path{transition:none}}${css}`}</style>
      {facts.map((f, i) => (
        <input key={f.key} type="radio" name="hundred" id={`hb-${f.key}`} className={`hb-r hb-${f.key}`} defaultChecked={i === 0} />
      ))}
      <div className="hb-keys mb-5 flex flex-wrap gap-2" role="group" aria-label={label}>
        {facts.map((f) => (
          <label key={f.key} htmlFor={`hb-${f.key}`} className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border-2 border-ink bg-white px-4 text-[17px] font-medium hover:border-pencil">
            <b className="font-cond text-[22px]">{f.n}</b> {f.label}
          </label>
        ))}
      </div>
      <svg className="hb-grid h-auto w-full" viewBox="0 0 1124 196" aria-hidden="true">{grid(20)}</svg>
      <svg className="hb-grid-s h-auto w-full" viewBox="0 0 564 386" aria-hidden="true">{grid(10)}</svg>
      <div className="hb-says mt-4 min-h-[84px] max-w-[820px] text-[19px] leading-normal" aria-live="polite">
        {facts.map((f) => (
          <p key={f.key} data-k={f.key} className="m-0">{f.text}</p>
        ))}
      </div>
    </div>
  );
}
