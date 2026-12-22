import type { Metadata } from 'next';
import { formatNumber, formatPct, getAllStates, getNational, stateNameMap } from '@/lib/data';
import { citiesOf, cityPath, type City } from '@/lib/cities';
import { allCovered, coveredStates } from '@/lib/covered';
import { knownIn } from '@/lib/city-rows';
import { CONTENT_LASTMOD } from '@/lib/lastmod';
import { pageMeta } from '@/lib/page-meta';
import { SITE } from '@/lib/urls';
import DataSourceFooter from '@/components/DataSourceFooter';
import Finder from '@/components/near/Finder';
import Questions from '@/components/look/Questions';
import EmbedBox from '@/components/EmbedBox';
import { PageHead, Band, TitleBlock, TextLink } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';

const URL = `${SITE}/bridges-near-me`;

export const revalidate = 86400;

export const metadata: Metadata = pageMeta({
  title: 'Bridges Near Me: Famous, Covered & Historic Bridges, Mapped',
  description: 'Type a city or ZIP code, or use your location: the famous, covered and historic bridges around you and the 50 closest, with distance, age and condition.',
  url: URL,
});

/** the bridge most people would name first in a city */
const star = (c: City) => knownIn(c)[0] ?? null;

export default function BridgesNearMePage() {
  const names = stateNameMap();
  const national = getNational();
  const total = national?.total ?? 0;
  const states = getAllStates().filter((x) => x.total > 0);
  const big = states
    .flatMap((x) => citiesOf(x.state).filter((c) => c.pop))
    .sort((a, b) => b.pop! - a.pop!)
    .slice(0, 50);
  const covered = allCovered().length;
  const [c1, c2, c3, c4] = coveredStates();
  const listed = states.length;
  const faq: [string, string][] = [
    ['How do I find the bridges near me?', 'Type a city or ZIP code in the box at the top, or press Use my location. The first tab ranks well-known bridges by how widely they are written about, their length and traffic, and how close they are to you; the second lists the 50 closest of any kind.'],
    ['What bridge am I on?', 'Press Use my location and open the Nearest 50 tab. It is sorted by distance, so the bridge under you stands at or near the top, depending on how exactly your phone knows where it is. Each row names the road and what it crosses. Footbridges and railroad bridges are not in the federal list and will not show.'],
    ['Are there covered bridges near me?', `${covered} covered bridges still stand in the United States, most of them in ${c1.name} (${c1.count}), ${c2.name} (${c2.count}), ${c3.name} (${c3.count}) and ${c4.name} (${c4.count}). The Covered tab shows the 25 closest to you, however far that is.`],
    ['Which historic bridges are near me?', 'The Historic tab lists the closest bridges on the National Register of Historic Places, up to 300 miles away, with the year each was built.'],
    ['Does this show footbridges and railroad bridges?', 'No. The federal inventory holds bridges and large culverts on public roads, longer than 20 feet. Covered bridges kept for walkers are the one exception: they were added from other lists.'],
    ['Is a bridge rated poor dangerous?', 'Not by itself. Poor means a main part of the bridge scored 4 or lower out of 9 at its last inspection: worn, but standing. A bridge that cannot carry legal loads has to be posted with a weight limit or closed.'],
    ['How many bridges are there in the United States?', `${formatNumber(total)} on public roads in the 2025 inventory, across the ${listed === 53 ? '50 states, Washington, D.C., Puerto Rico and the U.S. Virgin Islands' : `${listed} states and territories`}. ${formatNumber(national?.poor ?? 0)} of them, ${formatPct(national?.poorPct ?? 0)}, are rated poor.`],
    ['Is my location stored?', 'No. Your browser asks you first. The page sends the server a position rounded to about half a mile, gets the bridges back and works out the distances on your device.'],
  ];
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Bridges Near Me' }];
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${URL}#tool`,
        name: 'Bridges near me',
        url: URL,
        description: 'Finds the best-known, closest, covered, historic and poorly rated bridges around a US city, ZIP code or position.',
        applicationCategory: 'TravelApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        dateModified: CONTENT_LASTMOD,
        isPartOf: { '@id': `${SITE}/#website` },
        author: { '@id': `${SITE}/#author` },
        publisher: { '@id': `${SITE}/#organization` },
      },
      { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, item: c.href ? SITE : URL })) },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />
      <PageHead
        crumbs={crumbs}
        title="Bridges near me: the famous, the covered, the historic, and the 50 closest."
        lede={
          <p className="m-0">
            Type a city or ZIP code, or use your location. The search covers {formatNumber(total)} highway bridges and {covered} covered ones, with ages, lengths and condition ratings.
          </p>
        }
      >
        <Finder stateNames={names} />
      </PageHead>

      <Band
        title="Bridges in the 50 largest cities"
        lede={<p className="m-0">Highway bridges and large culverts inside the city limits, the one people name first, and the share rated poor. Select a city for its map and lists.</p>}
      >
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule}`}>
            <thead>
              <tr>
                <th scope="col" className="sm:w-[30%]">City</th>
                <th scope="col" className={`${s.r} w-20 sm:w-[12%]`}>Bridges</th>
                <th scope="col" className={s.wide}>Best-known bridge</th>
                <th scope="col" className={`${s.r} w-20 sm:w-[12%]`}>Rated poor</th>
              </tr>
            </thead>
            <tbody>
              {big.map((c) => {
                const top = star(c);
                return (
                  <tr key={`${c.state}${c.slug}`}>
                    <th scope="row">
                      <a href={cityPath(c)}>{c.name}</a>
                      {c.state !== 'DC' && <span className="font-normal text-ink-3">, {c.state}</span>}
                      {top && <span className={`${s.under} ${s.narrow}`}>{top.name}</span>}
                    </th>
                    <td className={s.r}>{formatNumber(c.total)}</td>
                    <td className={s.wide}>{top ? top.href ? <a href={top.href}>{top.name}</a> : top.name : '—'}</td>
                    <td className={`${s.r} ${c.poorPct > (national?.poorPct ?? 7) ? s.bad : ''}`}>{formatPct(c.poorPct)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Band>

      <Band title="Bridges by state" lede={<p className="m-0">Every state with its number of highway bridges.</p>}>
        <ul className="m-0 list-none gap-x-10 p-0 sm:columns-2 lg:columns-3">
          {[...states]
            .sort((a, b) => a.stateName.localeCompare(b.stateName))
            .map((x) => (
              <li key={x.state} className="flex break-inside-avoid items-baseline justify-between gap-3 border-b border-rule py-1.5 text-[17px]">
                <a href={`/state/${x.state.toLowerCase()}`} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                  {x.stateName}
                </a>
                <span className="tabular-nums text-ink-2">{formatNumber(x.total)}</span>
              </li>
            ))}
        </ul>
      </Band>

      <Questions title="Questions about the search" faq={faq}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/covered-bridges">Covered bridges by state</TextLink>
          <TextLink href="/historic-bridges">Historic bridges</TextLink>
          <TextLink href="/longest-bridges">Longest bridges</TextLink>
          <TextLink href="/worst-condition-bridges">Lowest-rated bridges</TextLink>
          <TextLink href="/methodology">How the ratings work</TextLink>
        </p>
        <EmbedBox what="a bridge search" src="/embed/find" page="/bridges-near-me" title="Bridges near you" height={210} />
      </Questions>

      <TitleBlock drawing="Bridges near you" sheet={formatNumber(total)} scale="Rings in miles" />
      <DataSourceFooter />
    </>
  );
}
