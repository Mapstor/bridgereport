import type { Metadata } from 'next';
import { pageMeta } from '@/lib/page-meta';
import { famousPath } from '@/lib/famous';
import { bigger, compare, times, type Say, type Side } from '@/lib/compare';
import { compareSides, FIRST_PAIR } from '@/lib/compare-sides';
import { CONTENT_LASTMOD } from '@/lib/lastmod';
import { SITE } from '@/lib/urls';
import CompareBridges from '@/components/CompareBridges';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import Questions from '@/components/look/Questions';
import { Band, Notes, PageHead, TextLink, TitleBlock } from '@/components/look/Sheet';
import { PIC } from '@/lib/pictures';
import { AUTHOR, ORG, WEBSITE } from '@/lib/schema';

const URL_ = `${SITE}/compare-bridges`;
const SIDES = compareSides();
const N = SIDES.length;
const of = (slug: string) => SIDES.find((s) => s.slug === slug)!;

const TITLE = `Compare Bridges: Any Two of ${N} Famous Ones, to Scale`;
const DESCRIPTION = 'Golden Gate or Mackinac? Pick two famous US bridges and see them drawn over each other at one scale, with length, height, span, age and traffic side by side.';

export const metadata: Metadata = pageMeta({ title: TITLE, description: DESCRIPTION, url: URL_, picture: PIC.compare });

/** the pairs people type into a search box; the first word of the answer comes from the figures too */
const PAIRS: { a: string; b: string; q: string; ask?: 'bigger' | 'longer'; lead?: string; say: Say[] }[] = [
  { a: 'golden-gate-bridge', b: 'brooklyn-bridge', q: 'Is the Golden Gate Bridge bigger than the Brooklyn Bridge?', ask: 'bigger', say: ['length', 'height', 'span', 'age'] },
  { a: 'mackinac-bridge', b: 'golden-gate-bridge', q: 'Is the Mackinac Bridge longer than the Golden Gate Bridge?', ask: 'longer', say: ['length', 'height', 'span'] },
  { a: 'verrazzano-narrows-bridge', b: 'golden-gate-bridge', q: 'Which is longer, the Verrazzano or the Golden Gate?', say: ['span', 'length', 'height'] },
  { a: 'san-francisco-oakland-bay-bridge', b: 'golden-gate-bridge', q: 'Which is longer, the Bay Bridge or the Golden Gate Bridge?', say: ['length', 'span', 'age'] },
  { a: 'gordie-howe-international-bridge', b: 'ambassador-bridge', q: 'How does the Gordie Howe Bridge compare with the Ambassador Bridge?', lead: 'Both cross the Detroit River to Canada.', say: ['span', 'height', 'age'] },
  { a: 'brooklyn-bridge', b: 'manhattan-bridge', q: 'Which is longer, the Brooklyn Bridge or the Manhattan Bridge?', say: ['length', 'span', 'age'] },
  { a: 'george-washington-bridge', b: 'brooklyn-bridge', q: 'Is the George Washington Bridge bigger than the Brooklyn Bridge?', ask: 'bigger', say: ['span', 'height', 'length', 'age'] },
  { a: 'chesapeake-bay-bridge', b: 'chesapeake-bay-bridge-tunnel', q: 'Is the Chesapeake Bay Bridge the same as the Bridge–Tunnel?', lead: 'No. The Bay Bridge carries US 50 across the bay in Maryland, the Bridge–Tunnel carries US 13 over its mouth in Virginia.', say: ['length', 'height', 'age'] },
  { a: 'seven-mile-bridge', b: 'lake-pontchartrain-causeway', q: 'Is the Seven Mile Bridge longer than the Lake Pontchartrain Causeway?', ask: 'longer', say: ['length', 'height'] },
  { a: 'royal-gorge-bridge', b: 'new-river-gorge-bridge', q: 'Which is higher, the Royal Gorge Bridge or the New River Gorge Bridge?', say: ['height', 'length', 'age'] },
  { a: 'sunshine-skyway-bridge', b: 'arthur-ravenel-jr-bridge', q: 'Which is taller, the Sunshine Skyway or the Ravenel Bridge?', say: ['height', 'length', 'span'] },
  { a: 'sagamore-bridge', b: 'bourne-bridge', q: 'Sagamore or Bourne: which Cape Cod bridge is longer?', say: ['length', 'span', 'age'] },
];

function answer(p: (typeof PAIRS)[number]): string {
  const [a, b] = [of(p.a), of(p.b)];
  const yes = p.ask === 'longer' ? (a.ft > b.ft ? 'Yes.' : 'No.') : p.ask === 'bigger' ? bigger(a, b) : '';
  return [yes, p.lead ?? '', compare(a, b, p.say)].filter(Boolean).join(' ');
}

const short = (slug: string) => of(slug).name.replace(/ Bridge$/, '');
const miles = (ft: number) => `${(ft / 5280).toFixed(1).replace(/\.0$/, '')} miles`;
const feet = (v: number) => `${v.toLocaleString('en-US', { maximumFractionDigits: 1 })} feet`;
const top = (f: (s: Side) => number) => [...SIDES].sort((a, b) => f(b) - f(a));

export default function ComparePage() {
  const [a, b] = FIRST_PAIR.map(of);
  const pairs = PAIRS.map((p) => ({ a: p.a, b: p.b, q: p.q, text: answer(p) }));
  const long = top((s) => s.ft);
  const span = top((s) => s.span ?? 0);
  const tall = top((s) => s.tower ?? 0);
  const high = top((s) => s.deck ?? 0);
  const busy = top((s) => s.adt ?? 0);
  const faq: [string, string][] = [
    [
      'How is the size of a bridge measured?',
      `In four ways, and each has a different record holder. From end to end, ${long[0].ref} leads with ${miles(long[0].ft)}. Between two supports it is ${span[0].ref}, with a main span of ${feet(span[0].span!)}. By its towers it is ${tall[0].ref} at ${feet(tall[0].tower!)}, and by the height of the road ${high[0].ref}, ${feet(high[0].deck!)} above ${high[0].above}.`,
    ],
    ...pairs.map((p): [string, string] => [p.q, p.text]),
  ];
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Compare bridges' }];
  return (
    <>
      <PageJsonLd
        headline={TITLE}
        description={DESCRIPTION}
        url={URL_}
        picture={PIC.compare}
        crumbs={crumbs}
        faq={faq}
        extra={[{
          '@type': 'WebApplication', '@id': `${URL_}#tool`, name: 'Compare two bridges', url: URL_, description: `Draws any two of ${N} famous US bridges over each other at one scale and sets their figures side by side.`,
          applicationCategory: 'EducationalApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, dateModified: CONTENT_LASTMOD,
          isPartOf: WEBSITE, author: AUTHOR, publisher: ORG,
        }]}
      />
      <PageHead
        crumbs={crumbs}
        title={<>The Golden Gate&apos;s towers are {times(a.tower! / b.tower!)} as tall as the Brooklyn Bridge&apos;s. Compare any two bridges, drawn to one scale.</>}
        lede={<p className="m-0">Pick two of {N} famous American bridges. The second is drawn over the first at the same scale.</p>}
      >
        <CompareBridges sides={SIDES} first={FIRST_PAIR}>
          <p className="m-0 max-w-[70ch] text-[15px] text-ink-2">
            The figures are the owners&apos; own where they publish them and the 2025 National Bridge Inventory&apos;s for the rest; the page of each bridge names the source of every one.
          </p>
        </CompareBridges>
      </PageHead>

      <Band id="pairs" title="Pairs people ask about">
        <ul className="m-0 grid list-none grid-cols-1 gap-x-12 gap-y-7 p-0 md:grid-cols-2">
          {pairs.map((p) => (
            <li key={p.q} className="border-t border-rule pt-4">
              <h3 className="m-0 font-cond text-[23px] font-bold leading-tight">{p.q}</h3>
              <p className="m-0 mt-1.5 text-[18px] leading-normal text-ink-2">{p.text}</p>
              <a href={`#${p.a}+${p.b}`} className="mt-1.5 inline-block py-1.5 text-[17px] font-semibold text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
                Draw {short(p.a)} and {short(p.b)}
              </a>
            </li>
          ))}
        </ul>
      </Band>

      <Band panel title="The biggest, by five measures">
        <Notes
          items={[
            <>End to end: <TextLink href={famousPath(long[0])}>{long[0].name}</TextLink>, <strong>{miles(long[0].ft)}</strong>, then {long[1].ref} with {miles(long[1].ft)}. <TextLink href="/longest-bridges">The 100 longest</TextLink></>,
            <>Between two supports: <TextLink href={famousPath(span[0])}>{span[0].name}</TextLink>, <strong>{feet(span[0].span!)}</strong>, then {span[1].ref} with {feet(span[1].span!)}. <TextLink href="/longest-span-bridges">The longest spans</TextLink></>,
            <>By its towers: <TextLink href={famousPath(tall[0])}>{tall[0].name}</TextLink>, <strong>{feet(tall[0].tower!)}</strong>, then {tall[1].ref} with {feet(tall[1].tower!)}. <TextLink href="/tallest-bridges">The tallest bridges</TextLink></>,
            <>By the height of the road: <TextLink href={famousPath(high[0])}>{high[0].name}</TextLink>, <strong>{feet(high[0].deck!)}</strong> above {high[0].above}, then {high[1].ref} with {feet(high[1].deck!)}. <TextLink href="/tallest-bridges#highest">The highest bridges</TextLink></>,
            <>By traffic among the {N}: <TextLink href={famousPath(busy[0])}>{busy[0].name}</TextLink>, <strong>{busy[0].adt!.toLocaleString('en-US')}</strong> vehicles a day. <TextLink href="/most-trafficked-bridges">The busiest bridges</TextLink></>,
            <>Lengths are not all measured alike: some owners count the approaches, some only what stands between the anchorages. Spans and tower heights compare cleanly.</>,
          ]}
        />
      </Band>

      <Questions title="A question of size" faq={faq.slice(0, 1)}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/famous-bridges">Famous bridges</TextLink>
          <TextLink href="/tallest-bridges">Tallest bridges</TextLink>
          <TextLink href="/longest-bridges">Longest bridges</TextLink>
          <TextLink href="/types-of-bridges">Types of bridges</TextLink>
          <TextLink href="/scariest-bridges">Scariest bridges</TextLink>
        </p>
      </Questions>
      <TitleBlock drawing="Two bridges, one sheet" source="Owners, linked on each bridge's page; National Bridge Inventory 2025" scale="One scale for both" sheet={N} />
      <DataSourceFooter />
    </>
  );
}
