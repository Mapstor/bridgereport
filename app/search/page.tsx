import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import SearchBox from '@/components/SearchBox';
import { Band, PageHead, TextLink } from '@/components/look/Sheet';
import { searchSite, type Hit } from '@/lib/search';

// The answer page of the box in the header. Search engines are asked to leave it out: every result
// has an address of its own.
type Props = { searchParams: Promise<{ q?: string | string[] }> };
const asked = async (p: Props['searchParams']) => {
  const { q } = await p;
  return (Array.isArray(q) ? q[0] : q ?? '').trim().slice(0, 80);
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = await asked(searchParams);
  return { title: { absolute: q ? `${q}: search | BridgeReport.org` : 'Search | BridgeReport.org' }, robots: { index: false, follow: true } };
}

const List = ({ items }: { items: Hit[] }) => (
  <ul className="m-0 grid list-none grid-cols-1 gap-x-12 p-0 md:grid-cols-2">
    {items.map((h) => (
      <li key={h.href} className="border-b border-rule py-2.5 text-lg">
        <TextLink href={h.href}>{h.label}</TextLink>
        <span className="block text-[15px] text-ink-2">{h.note}</span>
      </li>
    ))}
  </ul>
);

export default async function SearchPage({ searchParams }: Props) {
  const q = await asked(searchParams);
  const r = q ? searchSite(q) : null;
  // a ZIP code can only mean one thing: what stands around it
  if (/^\d{5}$/.test(q) && r?.places.length === 1) redirect(r.places[0].href);
  const n = r ? r.bridges.length + r.places.length + r.pages.length : 0;
  const places = r && r.places.length > 0 && <Band title="Places"><List items={r.places} /></Band>;
  return (
    <>
      <PageHead
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Search' }]}
        title={!r ? 'Search the bridges' : n ? <>Found for “{q}”</> : <>Nothing found for “{q}”</>}
        lede={
          <p className="m-0">
            {r?.instead
              ? `No bridge goes by that name. The closest spelling is “${r.instead}”.`
              : r && !n
              ? 'Try the name alone, or the nearest city. Most bridges in the federal inventory have no name; the finder shows every one around a place.'
              : 'Named bridges, cities, states, rivers, kinds of bridges and the national lists.'}
          </p>
        }
      >
        <SearchBox value={q} />
      </PageHead>
      {r && r.pages.length > 0 && <Band title="Lists and guides"><List items={r.pages} /></Band>}
      {r?.placeFirst && places}
      {r && r.bridges.length > 0 && (
        <Band title={r.bridges.length === 1 && !r.more ? 'One bridge' : 'Bridges'}>
          <List items={r.bridges} />
          {r.more > 0 && <p className="m-0 text-[17px] text-ink-2">And {r.more.toLocaleString('en-US')} more. Add a word or a state to narrow it down.</p>}
        </Band>
      )}
      {!r?.placeFirst && places}
      {(!r || !n) && (
        <Band title="Or start from a list">
          <p className="m-0 flex flex-wrap gap-x-6 gap-y-2 text-lg">
            <TextLink href="/famous-bridges">Famous bridges</TextLink>
            <TextLink href="/longest-bridges">Longest bridges</TextLink>
            <TextLink href="/covered-bridges">Covered bridges</TextLink>
            <TextLink href="/rankings">Bridges by state</TextLink>
            <TextLink href="/types-of-bridges">Types of bridges</TextLink>
            <TextLink href="/bridges-near-me">Bridges near me</TextLink>
          </p>
        </Band>
      )}
    </>
  );
}
