import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { formatNumber, getAllStates } from '@/lib/data';
import { bridgeTypes, FAMILIES, family } from '@/lib/bridge-types';
import { pageMeta } from '@/lib/page-meta';
import { usStats, type StatRow } from '@/lib/stats';
import { SITE } from '@/lib/urls';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import HundredBridges, { type HundredFact } from '@/components/look/HundredBridges';
import Questions from '@/components/look/Questions';
import { DecadeBars } from '@/components/look/TypeExtras';
import { Band, Fig, PageHead, TextLink, TitleBlock, hide, tableClass } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';

const URL = `${SITE}/us-bridge-statistics`;
const n = formatNumber;
const pct = (a: number, b: number) => { const p = (100 * a) / b; return p >= 10 ? `${Math.round(p)}%` : `${p.toFixed(1)}%`; };
const bn = (v: number) => `${(v / 1e9).toFixed(1)} billion`;
const mn = (v: number) => `${Math.round(v / 1e6)} million`;
const TITLE = 'US Bridge Statistics 2025: How Many, How Old, How Safe';

export const metadata: Metadata = (() => {
  const d = usStats();
  return pageMeta({
    title: TITLE,
    description: `${n(d.total)} bridges, ${d.age} years old on average, ${pct(d.poor, d.total)} in poor condition, ${bn(d.crossings)} crossings a day. US bridge statistics from the 2025 federal inventory, with tables.`,
    url: URL,
  });
})();

function Table({ head, rows, total, first }: { head: string; rows: StatRow[]; total: number; first?: (r: StatRow) => ReactNode }) {
  const all = rows.reduce((a, r) => a + r[4], 0);
  return (
    <div className="overflow-x-auto border-t-2 border-ink">
      <table className={`${tableClass} ${s.schedule} ${s.tail2} ${hide(5, 6)}`}>
        <thead>
          <tr>
            <th scope="col">{head}</th>
            <th scope="col">Bridges</th>
            <th scope="col">Share</th>
            <th scope="col">Rated poor</th>
            <th scope="col">Share of crossings</th>
            <th scope="col">Middle year built</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              <th scope="row">{first ? first(r) : r[0]}</th>
              <td>{n(r[1])}</td>
              <td>{pct(r[1], total)}</td>
              <td className={r[2] / r[1] > 0.1 ? s.bad : undefined}>{pct(r[2], r[1])}</td>
              <td>{pct(r[4], all)}</td>
              <td>{r[5]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function UsBridgeStatisticsPage() {
  const d = usStats();
  const T = d.total;
  const hundred = (v: number) => Math.round((100 * v) / T);
  const states = getAllStates().filter((x) => x.total > 0);
  const most = [...states].sort((a, b) => b.total - a.total)[0];
  const worst = [...states].filter((x) => x.total > 500).sort((a, b) => b.poorPct - a.poorPct);
  const culverts = family('culvert').n;
  const owner = (k: string) => d.owners.find((r) => r[0] === k)!;
  const road = (k: string) => d.roads.find((r) => r[0] === k)!;
  const short = d.lengths[0][1] + d.lengths[1][1];
  const quiet = d.volumes[0];
  const inspected = Object.values(d.freq).reduce((a, b) => a + b, 0);
  const round = (v: number) => `${Math.floor((10 * v) / 24901) * 10}%`; // of the equator, 24,901 miles

  const facts: HundredFact[] = [
    { key: 'poor', label: 'in poor condition', n: hundred(d.poor), text: <><Fig>{n(d.poor)}</Fig> bridges are rated poor: deck, superstructure, substructure or culvert is at 4 or lower on a scale that ends at 9. {n(d.poorOpen)} of them are open to traffic.</> },
    { key: 'old', label: '50 years or older', n: hundred(d.over50), text: <><Fig>{n(d.over50)}</Fig> were built in {d.year - 50} or earlier. {n(d.over100)} have passed 100.</> },
    { key: 'water', label: 'over water', n: hundred(d.under.water), text: <><Fig>{n(d.under.water)}</Fig> cross a river, a creek or other water. {n(d.under.road)} cross another road and {n(d.under.rail)} a railroad.</> },
    { key: 'culvert', label: 'culverts', n: hundred(culverts), text: <><Fig>{n(culverts)}</Fig> are culverts, pipes or concrete boxes under the road. The inventory counts them from 20 feet up.</> },
    { key: 'short', label: 'shorter than 100 feet', n: hundred(short), text: <><Fig>{n(short)}</Fig> are shorter than 100 feet. Half of all bridges are under {d.medianFt} feet; {n(d.lengths[4][1])} records are longer than a mile.</> },
    { key: 'limit', label: 'with a posted weight limit', n: hundred(d.posted), text: <><Fig>{n(d.posted)}</Fig> are posted: heavy trucks have to go another way. {n(d.closed)} are closed altogether.</> },
    { key: 'quiet', label: 'with under 100 vehicles a day', n: hundred(quiet[1]), text: <><Fig>{n(quiet[1])}</Fig> carry fewer than 100 vehicles a day. The busiest 1% carry {d.top1}% of all crossings.</> },
  ];

  const faq: [string, string][] = [
    ['How many bridges are there in the United States?', `${n(T)} highway bridges and large culverts, by the ${d.year} National Bridge Inventory. It counts every structure on a public road longer than 20 feet. ${most.stateName} has the most, ${n(most.total)}.`],
    ['How many US bridges are in poor condition?', `${n(d.poor)}, or ${pct(d.poor, T)}. ${n(d.poorOpen)} of them are open to traffic. Poor is what used to be called structurally deficient; it does not mean unsafe by itself.`],
    ['How old is the average bridge in the US?', `${d.age} years. Half of the bridges were built before ${d.medianYear}, and ${n(d.over50)} are 50 years old or older.`],
    ['How much traffic crosses poor bridges?', `About ${mn(d.overPoor)} crossings a day, ${d.crossed.poor}% of the total. The share is smaller than the share of bridges because big, busy bridges are in better condition than small ones.`],
    ['Which state has the worst bridges?', `${worst[0].stateName}: ${worst[0].poorPct}% of its ${n(worst[0].total)} bridges are rated poor. ${worst[1].stateName} follows with ${worst[1].poorPct}% and ${worst[2].stateName} with ${worst[2].poorPct}%.`],
    ['How often are bridges inspected?', `${pct(d.freq['24'], inspected)} are on a 24-month schedule, ${pct(d.freq['48'], inspected)} on 48 months and ${pct(d.freq['12'], inspected)} on 12. Of those checked every year ${d.poor12}% are rated poor.`],
    ['Who owns the bridges in the US?', `States own ${pct(owner('States')[1], T)} of them and carry ${pct(owner('States')[4], d.crossings)} of the traffic. Counties own ${pct(owner('Counties')[1], T)}, cities and towns ${pct(owner('Cities and towns')[1], T)}.`],
    ['How many bridges are built each year?', `About ${n(Math.round(d.perYear / 100) * 100)} a year in the ten years to ${d.year - 2}. The peak was the 1960s: ${n(d.decades.find((r) => r[0] === 1960)![1])} bridges of that decade are still in use, more than ${n(Math.floor(d.decades.find((r) => r[0] === 1960)![1] / 1000) * 100)} for each year, and ${n(d.interstate60s)} of them are on Interstates.`],
  ];
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'US bridge statistics' }];

  return (
    <>
      <PageJsonLd
        headline={TITLE}
        description={`National figures from the ${d.year} National Bridge Inventory: number, condition, age, traffic, owners, length and material of US bridges.`}
        url={URL}
        crumbs={crumbs}
        faq={faq}
        extra={[{ '@type': 'Dataset', '@id': `${URL}#dataset`, name: `US bridge statistics ${d.year}`, description: `Bridges in the United States by road class, owner, decade built, length, traffic and material, with the share rated poor and the share of daily crossings. From the ${d.year} National Bridge Inventory of the Federal Highway Administration.`, url: URL, creator: { '@id': `${SITE}/#organization` }, temporalCoverage: String(d.year), spatialCoverage: { '@type': 'Place', name: 'United States' }, isBasedOn: 'https://www.fhwa.dot.gov/bridge/nbi/ascii.cfm', isAccessibleForFree: true, distribution: { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE}/data/us-bridge-statistics.csv` } }]}
      />
      <PageHead
        crumbs={crumbs}
        title={<>If America had 100 bridges, {hundred(d.poor)} would be in poor condition and {hundred(d.over50)} would be 50 years or older.</>}
        lede={
          <p className="m-0">
            <strong className="text-ink">The real number is {n(T)}.</strong> End to end they would stretch {n(d.miles)} miles, more than {round(d.miles)} of the way around the Earth. Traffic crosses them {bn(d.crossings)} times a day. Every figure here is counted from the {d.year} National Bridge Inventory.
          </p>
        }
      >
        <HundredBridges facts={facts} label="Of 100 American bridges" />
      </PageHead>

      <Band id="condition" title="Condition: three ways to count" lede={<p className="m-0">By number, {pct(d.poor, T)} of US bridges are poor. By the area of their decks it is {d.area.poor}%, by the traffic they carry {d.crossed.poor}%: large, busy bridges are in better shape than small ones on back roads.</p>}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${tableClass} ${s.schedule} ${s.tail2} ${hide(3)}`}>
            <thead>
              <tr><th scope="col">Rating</th><th scope="col">Bridges</th><th scope="col">Share of bridges</th><th scope="col">Of deck area</th><th scope="col">Of crossings</th></tr>
            </thead>
            <tbody>
              {(['good', 'fair', 'poor'] as const).map((k) => (
                <tr key={k}>
                  <th scope="row">{k === 'good' ? 'Good (7 to 9)' : k === 'fair' ? 'Fair (5 and 6)' : 'Poor (0 to 4)'}</th>
                  <td>{n(d[k])}</td><td>{pct(d[k], T)}</td><td>{d.area[k]}%</td><td className={k === 'poor' ? s.bad : undefined}>{d.crossed[k]}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="m-0 text-[17px]">
          <TextLink href="/worst-condition-bridges">The bridges rated 3 or lower</TextLink>; <TextLink href="/rankings">condition by state</TextLink>; <TextLink href="/methodology">what the ratings mean</TextLink>
        </p>
      </Band>

      <Band id="age" title="Age: the 1960s built the most" lede={<p className="m-0">The average bridge is {d.age} years old. {n(d.rebuilt)} have been rebuilt or widened since they opened. The bars count the bridges still standing by the decade they date from.</p>}>
        <DecadeBars decades={d.decades.map((r) => [Number(r[0]), r[1]])} label="US bridges in use, by decade built" since={1890} firstLabel="to 1899" />
        <Table head="Built" rows={d.decades} total={T} first={(r) => (r[0] === 1890 ? 'Before 1900' : r[0] === 2020 ? 'Since 2020' : `${r[0]}s`)} />
        <p className="m-0 text-[17px]">Owners often file 1900 when nobody knows the year. <TextLink href="/oldest-bridges">The oldest bridges in the country</TextLink></p>
      </Band>

      <Band id="roads" title="Roads: Interstates carry the traffic, counties the numbers" lede={<p className="m-0">{pct(road('Interstates')[1], T)} of the bridges stand on Interstates and take {pct(road('Interstates')[4], d.crossings)} of all crossings. County roads have {pct(road('County roads')[1], T)} of the bridges and {pct(road('County roads')[4], d.crossings)} of the crossings.</p>}>
        <Table head="Road" rows={d.roads} total={T} />
        <p className="m-0 text-[17px]"><TextLink href="/most-trafficked-bridges">The busiest bridges</TextLink></p>
      </Band>

      <Band id="owners" title="Owners">
        <Table head="Owner" rows={d.owners} total={T} />
      </Band>

      <Band id="traffic" title="Traffic: a few bridges do most of the work" lede={<p className="m-0">Half of the bridges carry fewer than {n(d.medianAdt)} vehicles a day. The {n(d.volumes[4][1])} with 100,000 and more take {pct(d.volumes[4][4], d.crossings)} of all crossings. About {mn(d.trucks)} of the {bn(d.crossings)} daily crossings are trucks.</p>}>
        <Table head="Vehicles a day" rows={d.volumes} total={T} />
      </Band>

      <Band id="length" title="Length: most are short" lede={<p className="m-0">Half are under {d.medianFt} feet long. Together their decks cover about {d.deckSqMi} square miles.</p>}>
        <Table head="Length" rows={d.lengths} total={T} />
        <p className="m-0 text-[17px]"><TextLink href="/longest-bridges">The 100 longest bridges</TextLink>; <TextLink href="/longest-span-bridges">the longest spans</TextLink></p>
      </Band>

      <Band id="material" title="Material and type" lede={<p className="m-0">Steel bridges are older and more of them are poor. {pct(family('beam').n + culverts, bridgeTypes().total)} of all bridges are plain beams or culverts; trusses, arches, frames, suspension and cable-stayed bridges make up the rest. The inventory tells {Object.values(FAMILIES).flat().length} designs apart.</p>}>
        <Table head="Material" rows={d.materials} total={T} />
        <p className="m-0 text-[17px]"><TextLink href="/types-of-bridges">Every type of bridge, drawn and counted</TextLink></p>
      </Band>

      <Band panel title="Limits, tolls and other counts">
        <ul className="m-0 grid list-none grid-cols-1 gap-x-12 gap-y-3.5 p-0 text-lg leading-normal md:grid-cols-2">
          <li><Fig>{n(d.posted)}</Fig> bridges have a posted weight limit, {pct(d.posted, T)}.</li>
          <li><Fig>{n(d.closed)}</Fig> are closed to traffic.</li>
          <li><Fig>{n(d.oneLane)}</Fig> have a single lane.</li>
          <li><Fig>{n(d.walk)}</Fig> carry a walkway beside the road.</li>
          <li><Fig>{n(d.toll)}</Fig> are toll bridges or stand on a toll road.</li>
          <li><Fig>{n(d.scour)}</Fig> are rated scour-critical: a flood could wash out the ground under their foundations.</li>
          <li><Fig>{n(d.span1000)}</Fig> records have a main span of 1,000 feet or more.</li>
          <li><Fig>{n(d.register)}</Fig> are on the National Register of Historic Places.</li>
        </ul>
        <p className="m-0 mt-2 text-lg"><TextLink href="/national-bridge-inventory">Posted, closed and fracture-critical bridges by state</TextLink></p>
      </Band>

      <Questions title="Questions about US bridges" faq={faq} />

      <Band id="cite" title="Use these numbers">
        <p className="m-0 max-w-[820px] text-lg leading-normal">
          The tables are one <a href="/data/us-bridge-statistics.csv" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">CSV file</a>. A source line to copy:
        </p>
        <p className="m-0 max-w-[820px] select-all border border-ink bg-white px-4 py-3 text-[17px] leading-normal">
          BridgeReport.org, US Bridge Statistics {d.year}, from the FHWA National Bridge Inventory {d.year}. {URL}
        </p>
        <p className="m-0 max-w-[820px] text-[15px] leading-normal text-ink-2">
          One record is one structure: twin spans count twice, and a bridge between two states can be filed by both. Counts of vehicles are the last ones the owners filed; those above what the lanes can carry are left out. The inventory covers all states, the District of Columbia, Puerto Rico and the US Virgin Islands.
        </p>
      </Band>
      <TitleBlock drawing={`US bridge statistics ${d.year}`} sheet={n(T)} scale="Counts" />
      <DataSourceFooter />
    </>
  );
}
