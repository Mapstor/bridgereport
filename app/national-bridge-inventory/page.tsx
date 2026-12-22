import { readFileSync } from 'fs';
import { join } from 'path';
import type { Metadata } from 'next';
import { formatNumber, formatPct, getAllStates, getNational, stateNameMap } from '@/lib/data';
import { CONTENT_LASTMOD } from '@/lib/lastmod';
import { pageMeta } from '@/lib/page-meta';
import { RATING_SCALE } from '@/lib/ratings';
import { SITE } from '@/lib/urls';
import BridgeLookup from '@/components/BridgeLookup';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import Questions from '@/components/look/Questions';
import { LineBars } from '@/components/look/Ratings';
import { PageHead, Band, TitleBlock, TextLink } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';

const URL = `${SITE}/national-bridge-inventory`;
const NBI = 'https://www.fhwa.dot.gov/bridge/nbi.cfm';
const GUIDE = 'https://www.fhwa.dot.gov/bridge/mtguide.cfm';
const SNBI = 'https://www.fhwa.dot.gov/bridge/snbi.cfm';
const TIMELINE = 'https://www.fhwa.dot.gov/bridge/pubs/NBIS-Implementation-Timeline-5.3.22_508.pdf';
const NTAD = 'https://ngda-transportation-geoplatform.hub.arcgis.com/datasets/usdot::national-bridge-inventory';

export const metadata: Metadata = pageMeta({
  title: 'National Bridge Inventory (NBI): Look Up Any US Bridge',
  description: 'Look up any of the 624,193 bridges in the 2025 National Bridge Inventory (NBI) by state, road, water or name, and see what each item and rating means.',
  url: URL,
});

interface Inventory {
  status: Record<string, number>;
  flagged: number;
  inspected: Record<string, number>;
  /** all, posted for load, closed, fracture critical */
  states: Record<string, [number, number, number, number]>;
}
let inv: Inventory | null = null;
const inventory = () => (inv ??= JSON.parse(readFileSync(join(process.cwd(), 'data', 'inventory.json'), 'utf-8')) as Inventory);

const STATUS: [string, string][] = [
  ['A', 'Open, no restriction'],
  ['P', 'Posted with a weight limit'],
  ['R', 'Posted for something else, such as speed or number of vehicles'],
  ['K', 'Closed to all traffic'],
  ['D', 'Open thanks to temporary shoring'],
  ['B', 'Open, though a weight limit is recommended'],
  ['E', 'Carried by a temporary bridge'],
  ['G', 'New, not open yet'],
];

const OWNER: Record<string, string> = {
  'State Highway Agency': 'State highway agencies',
  'County Highway Agency': 'Counties',
  'City/Municipal': 'Cities',
  'Town/Township': 'Towns and townships',
  'State Toll Authority': 'State toll authorities',
  'U.S. Forest Service': 'U.S. Forest Service',
  'Other Local': 'Other local agencies',
  'Local Toll Authority': 'Local toll authorities',
};

const ITEMS: [string, string, string][] = [
  ['8', 'Structure number', 'The state’s own number for the bridge. Together with the state it identifies one record.'],
  ['6A, 7', 'Features intersected, facility carried', 'What the bridge crosses and which road it carries, in the state’s shorthand.'],
  ['16, 17', 'Latitude, longitude', 'Where it stands. About 1,400 records have none that can be used.'],
  ['27, 106', 'Year built, year reconstructed', 'Round years such as 1900 often stand for “unknown”.'],
  ['28, 29', 'Lanes, average daily traffic', 'The count can be some years old; item 30 gives its year.'],
  ['41', 'Open, posted or closed', 'Eight letters, counted above.'],
  ['43', 'Material and design', 'Steel, concrete or timber; girder, truss, arch and so on.'],
  ['48, 49', 'Longest span, structure length', 'In meters in the file, in feet here.'],
  ['58–60, 62', 'Condition ratings', 'Deck, superstructure, substructure, or culvert, each 0 to 9.'],
  ['64, 66', 'Operating and inventory rating', 'The load it can take now and then, and the load it can take every day, in metric tons.'],
  ['90, 91', 'Last inspection, months between inspections', 'Routine inspections are at most 24 months apart for most bridges.'],
  ['92A', 'Fracture-critical members', 'A steel member in tension whose failure would likely bring down part or all of the bridge.'],
  ['113', 'Scour', 'Whether the stream can wash out the foundations.'],
];

export default function NationalBridgeInventoryPage() {
  const n = getNational()!;
  const names = stateNameMap();
  const { status, flagged, inspected, states } = inventory();
  const listed = getAllStates().filter((x) => x.total > 0);
  const options = listed.map((x): [string, string] => [x.state, names[x.state]]).sort((a, b) => a[1].localeCompare(b[1]));
  const rows = listed.map((x) => ({ st: x.state, name: names[x.state], all: x.total, poor: x.poor, posted: states[x.state]?.[1] ?? 0, closed: states[x.state]?.[2] ?? 0, frac: states[x.state]?.[3] ?? 0 })).sort((a, b) => a.name.localeCompare(b.name));
  const most = (k: 'posted' | 'closed' | 'frac') => [...rows].sort((a, b) => b[k] - a[k])[0];
  const recent = Object.entries(inspected).filter(([y]) => +y >= 2023).reduce((a, [, c]) => a + c, 0);
  const rated = Object.values(n.ratingDistribution).reduce((a, b) => a + b, 0);
  const owners = Object.entries(n.owners).filter(([k]) => k !== 'Unknown').sort((a, b) => b[1] - a[1]).slice(0, 8);

  const faq: [string, string][] = [
    ['What is the National Bridge Inventory?', `The federal record of every highway bridge longer than 20 feet on a public road: ${formatNumber(n.total)} in the 2025 release. The Federal Highway Administration keeps it from the inspections that states, federal agencies and tribes send in each year. It began after the Silver Bridge fell in 1967 and national inspection standards followed in 1971.`],
    ['How do I look up a bridge in the NBI?', 'Choose its state at the top of this page and type the road, the water it crosses, its name or its structure number. The result opens the inspection record: ratings, age, traffic, load limits and position.'],
    ['How often is the inventory updated?', 'Once a year. States send their data in March and the new release follows by mid-June. This site uses the 2025 release, with data as of June 20, 2025.'],
    ['What does an NBI rating of 4 mean?', `Poor: advanced section loss, deterioration, spalling or scour in a main part of the bridge. One main part at 4 or lower makes the whole bridge poor; ${formatNumber(n.poor)} bridges are. It does not mean the bridge is about to fall.`],
    ['How many US bridges are closed or have a weight limit?', `${formatNumber(status.K)} are closed to all traffic and ${formatNumber(status.P)} are posted with a weight limit. ${most('closed').name} has the most closed bridges, ${formatNumber(most('closed').closed)}; ${most('posted').name} the most posted ones, ${formatNumber(most('posted').posted)}.`],
    ['What is a fracture-critical bridge?', `One with a steel member in tension whose failure would likely bring down part or all of it. Since 2022 the rules call it a nonredundant steel tension member. ${formatNumber(flagged)} bridges are flagged, most of them in ${most('frac').name} (${formatNumber(most('frac').frac)}). The flag is about design, and calls for closer inspection; it says nothing about condition.`],
    ['What replaced the NBI Coding Guide?', 'The Specifications for the National Bridge Inventory (SNBI), published in 2022. The 2025 data was the last sent in the format of the 1995 Coding Guide. By FHWA’s timeline states report under the new specifications from March 2026, and complete, checked data is due in March 2028.'],
  ];
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'National Bridge Inventory' }];

  return (
    <>
      <PageJsonLd
        headline="National Bridge Inventory: look up any US bridge"
        description="Search the 2025 National Bridge Inventory and read what its items, ratings and codes mean, with counts by state."
        url={URL}
        crumbs={crumbs}
        faq={faq}
        extra={[
          {
            '@type': 'Dataset',
            '@id': `${URL}#dataset`,
            name: 'National Bridge Inventory 2025, by state',
            description: `Counts from the 2025 National Bridge Inventory for each state: ${formatNumber(n.total)} highway bridges by condition, posted, closed and fracture critical, with average age and traffic.`,
            url: URL,
            isBasedOn: NBI,
            dateModified: CONTENT_LASTMOD,
            creator: { '@id': `${SITE}/#organization` },
            license: 'https://creativecommons.org/licenses/by/4.0/',
            isAccessibleForFree: true,
            spatialCoverage: { '@type': 'Place', name: 'United States' },
            temporalCoverage: '2025',
            variableMeasured: ['Highway bridges', 'Condition', 'Posted bridges', 'Closed bridges', 'Fracture-critical bridges', 'Average year built', 'Average daily traffic'],
            distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE}/data/bridges-by-state.csv` }],
          },
        ]}
      />
      <PageHead
        crumbs={crumbs}
        title={<>Look up any of the {formatNumber(n.total)} bridges in the National Bridge Inventory.</>}
        lede={
          <p className="m-0">
            The <strong className="text-ink">National Bridge Inventory (NBI)</strong> is the federal record of every highway bridge longer than 20 feet on a public road, built from the inspections that states, federal agencies and tribes send to the Federal Highway Administration each year.
          </p>
        }
      >
        <BridgeLookup states={options} />
        <dl className="m-0 grid grid-cols-2 gap-x-8 gap-y-4 border-t-2 border-ink pt-5 font-cond md:grid-cols-4">
          {(
            [
              [formatNumber(n.poor), `rated poor, ${formatPct(n.poorPct)}`],
              [formatNumber(status.P), 'posted with a weight limit'],
              [formatNumber(status.K), 'closed to traffic'],
              [`${Math.round((100 * recent) / n.total)}%`, 'inspected since January 2023'],
            ] as const
          ).map(([v, k], i) => (
            <div key={k} className="flex flex-col-reverse justify-end">
              <dt className="text-[19px] font-semibold leading-tight text-ink-2">{k}</dt>
              <dd className={`m-0 text-[40px] font-bold leading-none md:text-[52px] ${i === 0 ? 'text-pencil' : 'text-ink'}`}>{v}</dd>
            </div>
          ))}
        </dl>
      </PageHead>

      <Band title="NBI ratings, 0 to 9, and how many bridges have each" lede={<p className="m-0">A bridge takes the lowest rating of its deck, superstructure and substructure, or its culvert rating. Wording from the 1995 Coding Guide.</p>}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule}`}>
            <thead>
              <tr>
                <th scope="col" className="w-14 sm:w-[8%]">Rating</th>
                <th scope="col">Meaning</th>
                <th scope="col" className={`${s.r} w-24 sm:w-[14%]`}>Bridges</th>
                <th scope="col" className={`${s.r} ${s.wide} w-[11%]`}>Share</th>
              </tr>
            </thead>
            <tbody>
              {RATING_SCALE.map(([r, word, text]) => {
                const c = n.ratingDistribution[String(r) as keyof typeof n.ratingDistribution] ?? 0;
                return (
                  <tr key={r}>
                    <td className={r <= 4 ? s.bad : ''} style={{ fontWeight: 700 }}>{r}</td>
                    <th scope="row">
                      {word}
                      <span className={s.under}>{text}</span>
                    </th>
                    <td className={s.r}>{formatNumber(c)}</td>
                    <td className={`${s.r} ${s.wide}`}>{((100 * c) / rated).toFixed(1)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="m-0 text-lg">
          <TextLink href="/methodology">How good, fair, poor and structurally deficient are set</TextLink>
        </p>
      </Band>

      <section className="border-t-2 border-ink">
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-x-14 gap-y-10 px-6 py-10 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <h2 className="m-0 font-cond text-[30px] font-bold leading-tight md:text-[36px]">Open, posted, closed</h2>
            <div className="overflow-x-auto border-t-2 border-ink">
              <table className={`${s.table} ${s.schedule}`}>
                <thead>
                  <tr>
                    <th scope="col" className="w-12">Code</th>
                    <th scope="col">Item 41</th>
                    <th scope="col" className={`${s.r} w-24`}>Bridges</th>
                  </tr>
                </thead>
                <tbody>
                  {STATUS.map(([c, text]) => (
                    <tr key={c}>
                      <td>{c}</td>
                      <th scope="row">{text}</th>
                      <td className={s.r}>{formatNumber(status[c] ?? 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <h2 className="m-0 font-cond text-[30px] font-bold leading-tight md:text-[36px]">Who owns them</h2>
            <LineBars rows={owners.map(([label, value], i) => ({ label: OWNER[label] ?? label, value, red: i === 0 }))} />
          </div>
        </div>
      </section>

      <Band title="What one record holds" lede={<p className="m-0">A record has more than a hundred items. These are the ones people look for, by their number in the <TextLink href={GUIDE}>Coding Guide</TextLink>.</p>}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule}`}>
            <thead>
              <tr>
                <th scope="col" className="w-20 sm:w-[11%]">Item</th>
                <th scope="col" className="sm:w-[30%]">Name</th>
                <th scope="col" className={s.wide}>What it tells you</th>
              </tr>
            </thead>
            <tbody>
              {ITEMS.map(([no, name, text]) => (
                <tr key={no}>
                  <td>{no}</td>
                  <th scope="row">
                    {name}
                    <span className={`${s.under} ${s.narrow}`}>{text}</span>
                  </th>
                  <td className={s.wide}>{text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Band title="Posted, closed and fracture-critical bridges by state" lede={<p className="m-0">Select a state to search its bridges.</p>}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule}`}>
            <thead>
              <tr>
                <th scope="col">State</th>
                <th scope="col" className={`${s.r} w-20 sm:w-[14%]`}>Bridges</th>
                <th scope="col" className={`${s.r} ${s.wide} w-[14%]`}>Rated poor</th>
                <th scope="col" className={`${s.r} w-16 sm:w-[14%]`}>Weight limit</th>
                <th scope="col" className={`${s.r} w-16 sm:w-[12%]`}>Closed</th>
                <th scope="col" className={`${s.r} ${s.wide} w-[16%]`}>Fracture critical</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.st}>
                  <th scope="row">
                    <a href={`/state/${r.st.toLowerCase()}`}>{r.name}</a>
                  </th>
                  <td className={s.r}>{formatNumber(r.all)}</td>
                  <td className={`${s.r} ${s.wide}`}>{formatNumber(r.poor)}</td>
                  <td className={s.r}>{formatNumber(r.posted)}</td>
                  <td className={s.r}>{formatNumber(r.closed)}</td>
                  <td className={`${s.r} ${s.wide}`}>{formatNumber(r.frac)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="m-0 text-lg">
          <a href="/data/bridges-by-state.csv" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
            Download the table (CSV)
          </a>
        </p>
      </Band>

      <Band panel title="Where the raw data is, and what is changing">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            FHWA publishes every year&apos;s records on its <TextLink href={NBI}>NBI page</TextLink>. The Bureau of Transportation Statistics serves the same release as a <TextLink href={NTAD}>map layer and download</TextLink>; that copy is the one behind this site.
          </p>
          <p className="m-0">
            The 2025 release is the last in the format used since 1995. It is being replaced by the <TextLink href={SNBI}>Specifications for the National Bridge Inventory</TextLink>. By <TextLink href={TIMELINE}>FHWA&apos;s timeline</TextLink> states send their first data in the new format in March 2026 and complete data in March 2028. Item numbers above are those of the old format.
          </p>
        </div>
      </Band>

      <Questions title="Questions about the inventory" faq={faq}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/rankings">Number of bridges by state</TextLink>
          <TextLink href="/worst-condition-bridges">Lowest-rated bridges</TextLink>
          <TextLink href="/us-bridge-statistics">US bridge statistics</TextLink>
          <TextLink href="/types-of-bridges">Types of bridges</TextLink>
          <TextLink href="/bridges-near-me">Bridges near you</TextLink>
        </p>
      </Questions>

      <TitleBlock drawing="National Bridge Inventory 2025" sheet={formatNumber(n.total)} scale="Not a drawing" />
      <DataSourceFooter />
    </>
  );
}
