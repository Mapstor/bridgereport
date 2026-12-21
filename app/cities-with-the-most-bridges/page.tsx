import { readFileSync } from 'fs';
import { join } from 'path';
import type { Metadata } from 'next';
import { formatNumber, stateNameMap } from '@/lib/data';
import { getUsMap } from '@/lib/albers';
import { CONTENT_LASTMOD } from '@/lib/lastmod';
import { pageMeta } from '@/lib/page-meta';
import { SITE } from '@/lib/urls';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import Counter from '@/components/look/Counter';
import DotMap, { type MapDot } from '@/components/look/DotMap';
import Questions from '@/components/look/Questions';
import { PageHead, Band, Notes, TitleBlock, TextLink } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';

const URL = `${SITE}/cities-with-the-most-bridges`;

type Row = [string, string, string, number | null, number, number, number, number, number, number, number, number];
interface City {
  st: string;
  slug: string;
  name: string;
  pop: number | null;
  land: number;
  all: number;
  /** without culverts */
  spans: number;
  /** of those, over water */
  water: number;
  poor: number;
  long: number;
  lat: number;
  lon: number;
}

let list: City[] | null = null;
const cities = (): City[] =>
  (list ??= (JSON.parse(readFileSync(join(process.cwd(), 'data', 'top-cities.json'), 'utf-8')) as Row[]).map(([st, slug, name, pop, land, all, spans, water, poor, long, lat, lon]) => ({ st, slug, name, pop, land, all, spans, water, poor, long, lat, lon })));

export function generateMetadata(): Metadata {
  const [a, b, c] = cities();
  return pageMeta({
    title: 'Cities With the Most Bridges: The US Top 100, Counted',
    description: `${a.name} has the most highway bridges of any US city, ${formatNumber(a.all)}, ahead of ${b.name} and ${c.name}. The top 100, with bridges over water, per person and rated poor, and where Pittsburgh stands.`,
    url: URL,
  });
}

const path = (c: City) => `/city/${c.st.toLowerCase()}/${c.slug}`;
const per = (c: City) => (c.pop ? (c.all / c.pop) * 10000 : 0);
const full = (c: City, names: Record<string, string>) => (/^(New York City|Washington, D\.C\.)$/.test(c.name) ? c.name : `${c.name}, ${names[c.st]}`);
const rank = (l: City[], key: (c: City) => number, c: City) => l.filter((x) => key(x) > key(c)).length + 1;
const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

function Table({ rows, value, label }: { rows: City[]; value: (c: City) => string; label: string }) {
  return (
    <div className="overflow-x-auto border-t-2 border-ink">
      <table className={`${s.table} ${s.schedule}`}>
        <thead>
          <tr>
            <th scope="col" className="w-8 sm:w-[10%]">No.</th>
            <th scope="col">City</th>
            <th scope="col" className={`${s.r} w-[34%]`}>{label}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c, i) => (
            <tr key={`${c.st}${c.slug}`}>
              <td>{i + 1}</td>
              <th scope="row">
                <a href={path(c)}>{c.name}</a>
                {c.st !== 'DC' && <span className="font-normal text-ink-3">, {c.st}</span>}
              </th>
              <td className={s.r}>{value(c)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function CitiesWithTheMostBridgesPage() {
  const names = stateNameMap();
  const all = cities();
  const top = all.slice(0, 100);
  const [first, second, third] = all;
  const pit = all.find((c) => c.name === 'Pittsburgh' && c.st === 'PA')!;
  const nyc = all.find((c) => c.name === 'New York City')!;
  const byWater = [...all].sort((a, b) => b.water - a.water);
  const big = all.filter((c) => (c.pop ?? 0) >= 100000);
  const byPeople = [...big].sort((a, b) => per(b) - per(a));
  const byLand = [...big].sort((a, b) => b.all / b.land - a.all / a.land);
  const byLong = [...all].sort((a, b) => b.long - a.long);

  const usMap = getUsMap();
  const max = Math.sqrt(first.all);
  const dots: MapDot[] = top
    .filter((c) => !['AK', 'HI', 'PR'].includes(c.st))
    .map((c, i, arr) => {
      const [x, y] = usMap.project(c.lon, c.lat);
      return { key: `${c.st}${c.slug}`, href: path(c), title: `${full(c, names)}: ${formatNumber(c.all)} bridges`, x, y, r: 3 + (13 * Math.sqrt(c.all)) / max, highlight: i < 10, enter: ((arr.length - i) / arr.length) * 70 };
    });
  const [hx, hy] = usMap.project(first.lon, first.lat);

  const faq: [string, string][] = [
    ['What US city has the most bridges?', `${full(first, names)}. ${formatNumber(first.all)} highway bridges and large culverts stand inside its limits in the 2025 National Bridge Inventory, ahead of ${full(second, names)} (${formatNumber(second.all)}) and ${full(third, names)} (${formatNumber(third.all)}). Freeway overpasses and bayou crossings account for most of them.`],
    ['Is Pittsburgh the city with the most bridges?', `Not by road bridges: the inventory holds ${formatNumber(pit.all)} in Pittsburgh, ${nth(rank(all, (c) => c.all, pit))} in the country. The 446 often quoted comes from a 2006 book that also counted footbridges and railroad bridges. For its size Pittsburgh ranks higher, ${nth(rank(big, (c) => c.all / c.land, pit))} among cities of 100,000 or more in bridges per square mile.`],
    ['Which city has the most bridges over water?', `${full(byWater[0], names)}, with about ${formatNumber(byWater[0].water)} over bayous, creeks and channels, culverts not counted. ${full(byWater[1], names)} is next with about ${formatNumber(byWater[1].water)}.`],
    ['Which city has the most bridges for its population?', `Among cities of 100,000 or more, ${full(byPeople[0], names)}: ${per(byPeople[0]).toFixed(1)} for every 10,000 people. ${full(byPeople[1], names)} follows with ${per(byPeople[1]).toFixed(1)}. New York City has ${per(nyc).toFixed(1)}.`],
  ];
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Cities With the Most Bridges' }];

  return (
    <>
      <PageJsonLd
        headline="Cities with the most bridges in the United States"
        description={`The 100 US cities with the most highway bridges, led by ${first.name} with ${formatNumber(first.all)}.`}
        url={URL}
        crumbs={crumbs}
        faq={faq}
        extra={[
          { '@type': 'ItemList', name: 'US cities by number of highway bridges', numberOfItems: top.length, itemListOrder: 'https://schema.org/ItemListOrderDescending', itemListElement: top.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: full(c, names), url: SITE + path(c) })) },
          { '@type': 'Dataset', name: 'Highway bridges by US city', description: 'Highway bridges and large culverts inside the limits of each US city, 2025 National Bridge Inventory, with those over water, 500 feet or longer and rated poor.', url: URL, dateModified: CONTENT_LASTMOD, creator: { '@id': `${SITE}/#organization` }, license: 'https://creativecommons.org/licenses/by/4.0/', isAccessibleForFree: true, distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE}/data/bridges-by-city.csv` }] },
        ]}
      />
      <PageHead
        crumbs={crumbs}
        title={
          <>
            {first.name} has more bridges than any other US city. Pittsburgh, the City of Bridges, is {nth(rank(all, (c) => c.all, pit))}.
          </>
        }
        lede={
          <p className="m-0">
            That counts every highway bridge and large culvert inside the city limits in the federal inventory: {formatNumber(first.all)} in {first.name}, {formatNumber(second.all)} in {second.name}, {formatNumber(third.all)} in {third.name}, {formatNumber(pit.all)} in Pittsburgh. Footbridges and railroad bridges are not in it.
          </p>
        }
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
          <Counter value={first.all} name="houston" duration={2.6} className="text-[56px] leading-none text-pencil md:text-[88px]" label={`${formatNumber(first.all)} bridges in ${first.name}`} />
          <span className="text-[24px] text-pencil md:text-[32px]">bridges in {first.name}</span>
        </div>
        <figure className="m-0 flex flex-col gap-2">
          <DotMap
            intro
            width={usMap.width}
            height={usMap.height}
            statesPath={usMap.statesPath}
            dots={dots}
            label={{ x: hx, y: hy, line1: first.name, line2: `${formatNumber(first.all)} bridges` }}
            ariaLabel="Map of the contiguous United States with the 100 cities that have the most bridges as dots, sized by the number"
          />
          <figcaption className="text-[15px] text-ink-2">The 100 cities, sized by number of bridges. Red: the top ten. Select a city for its map and lists.</figcaption>
        </figure>
      </PageHead>

      <Band title="The 100 cities with the most bridges">
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule}`}>
            <thead>
              <tr>
                <th scope="col" className="w-8 sm:w-[6%]">No.</th>
                <th scope="col">City</th>
                <th scope="col" className={`${s.r} w-20 sm:w-[12%]`}>Bridges</th>
                <th scope="col" className={`${s.r} ${s.wide} w-[14%]`}>Over water, no culverts</th>
                <th scope="col" className={`${s.r} ${s.wide} w-[14%]`}>500 feet or longer</th>
                <th scope="col" className={`${s.r} ${s.wide} w-[14%]`}>Per 10,000 people</th>
                <th scope="col" className={`${s.r} w-16 sm:w-[11%]`}>Rated poor</th>
              </tr>
            </thead>
            <tbody>
              {top.map((c, i) => (
                <tr key={`${c.st}${c.slug}`}>
                  <td>{i + 1}</td>
                  <th scope="row">
                    <a href={path(c)}>{c.name}</a>
                    {c.st !== 'DC' && <span className="font-normal text-ink-3">, {c.st}</span>}
                  </th>
                  <td className={s.r}>{formatNumber(c.all)}</td>
                  <td className={`${s.r} ${s.wide}`}>{formatNumber(c.water)}</td>
                  <td className={`${s.r} ${s.wide}`}>{formatNumber(c.long)}</td>
                  <td className={`${s.r} ${s.wide}`}>{c.pop ? per(c).toFixed(1) : '—'}</td>
                  <td className={`${s.r} ${c.poor / c.all > 0.067 ? s.bad : ''}`}>{formatNumber(c.poor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <section className="border-t-2 border-ink">
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-x-14 gap-y-10 px-6 py-10 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <h2 className="m-0 font-cond text-[30px] font-bold leading-tight md:text-[36px]">Most over water</h2>
            <Table rows={byWater.slice(0, 10)} value={(c) => formatNumber(c.water)} label="Over water" />
          </div>
          <div className="flex flex-col gap-3">
            <h2 className="m-0 font-cond text-[30px] font-bold leading-tight md:text-[36px]">Most long bridges</h2>
            <Table rows={byLong.slice(0, 10)} value={(c) => formatNumber(c.long)} label="500 feet or longer" />
          </div>
          <div className="flex flex-col gap-3">
            <h2 className="m-0 font-cond text-[30px] font-bold leading-tight md:text-[36px]">Most for its people</h2>
            <Table rows={byPeople.slice(0, 10)} value={(c) => per(c).toFixed(1)} label="Per 10,000 people" />
          </div>
          <div className="flex flex-col gap-3">
            <h2 className="m-0 font-cond text-[30px] font-bold leading-tight md:text-[36px]">Most for its land</h2>
            <Table rows={byLand.slice(0, 10)} value={(c) => (c.all / c.land).toFixed(1)} label="Per square mile" />
          </div>
          <p className="m-0 text-[15px] text-ink-2 md:col-span-2">The last two lists take cities of 100,000 people or more.</p>
        </div>
      </section>

      <Questions title="Questions about cities and bridges" faq={faq}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/rankings">Number of bridges by state</TextLink>
          <TextLink href={path(pit)}>Pittsburgh’s bridges</TextLink>
          <TextLink href={path(nyc)}>New York City’s bridges</TextLink>
          <TextLink href="/bridges-near-me">Bridges near you</TextLink>
        </p>
      </Questions>

      <Band panel title="How they were counted">
        <Notes
          items={[
            <>A bridge belongs to a city when its recorded position lies inside the 2024 Census limits. Cities that cover a lot of land gain from it: Houston has {Math.round(first.land)} square miles, Pittsburgh {Math.round(pit.land)}.</>,
            <>The inventory holds bridges and culverts longer than 20 feet on public roads. Each roadway of a divided highway is usually filed as a bridge of its own.</>,
            <>Over water goes by the name of what is crossed (river, creek, bayou, canal), so it is close, not exact.</>,
            <>
              Population: Census estimates for 2025. <a href="/data/bridges-by-city.csv" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Download the table (CSV)</a>
            </>,
          ]}
        />
      </Band>

      <TitleBlock drawing="Highway bridges by city" sheet={formatNumber(top.reduce((a, c) => a + c.all, 0))} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}
