import type { Metadata } from 'next';
import { pageMeta } from '@/lib/page-meta';
import { MARKS, scaryBridges, type Scary } from '@/lib/scary';
import { SITE } from '@/lib/urls';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import ScaryList from '@/components/ScaryList';
import Questions from '@/components/look/Questions';
import { Band, Fig, PageHead, TextLink, TitleBlock, tableClass } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';
import { PIC } from '@/lib/pictures';

const URL_ = `${SITE}/scariest-bridges`;
const N = 30;
const TITLE = 'The 30 Scariest Bridges in America, Ranked by the Numbers';
const DESCRIPTION = 'Astoria–Megler, Chesapeake Bay, Mackinac: the scariest bridges in America ranked by height, length and lanes, with the rating each got at its last inspection.';

export const metadata: Metadata = pageMeta({ title: TITLE, description: DESCRIPTION, url: URL_, picture: PIC.scariest });

/** both ends on high ground */
const LEVEL = new Set(['golden-gate-bridge', 'george-washington-bridge', 'tacoma-narrows-bridge', 'deception-pass-bridge']);
/** where the filed detour is a road trip a reader can picture */
const AROUND = ['lake-pontchartrain-causeway', 'sunshine-skyway-bridge', 'golden-gate-bridge', 'richmond-san-rafael-bridge', 'san-francisco-oakland-bay-bridge', 'commodore-barry-bridge', 'san-mateo-hayward-bridge'];

const the = (n: string) => (/^The /.test(n) ? n : `the ${n}`);
const join = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
const WORD = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

export default function ScariestBridgesPage() {
  const { rows: all, missing } = scaryBridges();
  const rows = all.slice(0, N);
  const [a, b, c] = rows;
  const at = (key: string) => all.find((r) => r.key === key)!;
  const bay = at('chesapeake-bay-bridge');
  const poor = rows.filter((r) => r.cond === 'poor');
  const good = rows.filter((r) => r.cond === 'good').length;
  const fair = rows.filter((r) => r.cond === 'fair').length;
  const way = all.filter((r) => r.around && (AROUND.includes(r.key) || r.name === 'Lewis and Clark Bridge')).sort((x, y) => y.around! - x.around!);
  const left = missing.filter((f) => f.length.ft >= 5280 && !f.gone).map((f) => f.call);
  const spanOf = (r: Scary) => `${r.miles.toFixed(1)} miles`;

  const faq: [string, string][] = [
    ['What is the scariest bridge in America?', `By height, length and lanes, ${the(a.name)} between Oregon and Washington, with ${Math.round(a.points.all)} of 100 points: ${WORD[a.lanes].toLowerCase()} lanes, ${spanOf(a)}, ${a.ft} feet above the Columbia River. ${the(b.name).replace(/^t/, 'T')} in ${b.where} comes second and ${the(c.name)} in ${c.where} third.`],
    ['Is the Chesapeake Bay Bridge scary to drive?', `It ranks second here. It is ${spanOf(bay)} long, leaves ${bay.ft} feet for ships and its older span has ${WORD[bay.lanes].toLowerCase()} lanes with ${Math.round(bay.lanes * bay.lane)} feet between the curbs. Its lowest rated part is at ${bay.rating} of 9, which is ${bay.cond}.`],
    ['What is the fear of driving over bridges called?', 'Gephyrophobia, from gephyra, the Greek word for bridge.'],
    ['What is the most dangerous bridge in the US?', 'The federal inventory rates the condition of a bridge; it does not count accidents. The lowest-rated bridges in the country are on the list of the worst bridges, most of them short and on back roads, and none of the 30 here is among them.'],
    ['Are scary bridges unsafe?', `Not for that reason. Of the ${N} bridges here ${good} are rated good, ${fair} fair and ${poor.length} poor. Height, length and lanes do not enter a condition rating.`],
    ['What about bridges over canyons?', 'They are ranked apart, by the height of the road. The Royal Gorge Bridge in Colorado is the highest at 956 feet. On a public highway it is the bridge at Hoover Dam, 890 feet above the Colorado River.'],
  ];
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Scariest bridges' }];

  return (
    <>
      <PageJsonLd
        headline={TITLE}
        description={DESCRIPTION}
        url={URL_}
        picture={PIC.scariest}
        crumbs={crumbs}
        faq={faq}
        extra={[{ '@type': 'ItemList', name: 'The scariest bridges in America by height, length and lanes', numberOfItems: rows.length, itemListElement: rows.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.name, url: SITE + r.href })) }]}
      />
      <PageHead
        crumbs={crumbs}
        title={<>By the numbers, America&apos;s scariest bridge is the Astoria–Megler: two lanes, {spanOf(a)}, {a.ft} feet above the Columbia.</>}
        lede={
          <p className="m-0">
            Four things about a frightening bridge can be measured: how high the road runs, how long it stays over the water, how few lanes it has and how narrow they are. Together they make 100 points. These are the {N} US bridges over water that score the most.
          </p>
        }
      />

      <Band id="list" title="What scares you most?" lede={<p className="m-0">Pick one and the list reorders. The red dots all drive at the same speed.</p>}>
        <ScaryList
          rows={rows.map((r) => ({ key: r.key, name: r.name, href: r.href, where: r.where, ft: r.ft, miles: r.miles, lanes: r.lanes, lane: r.lane, level: LEVEL.has(r.key), all: r.points.all, tight: r.points.few + r.points.narrow, rating: r.rating, poor: r.cond === 'poor' }))}
        />
        <p className="m-0 max-w-prose text-[15px] text-ink-2">
          Drawn to one scale, with heights enlarged ten times and schematic slopes; bridges longer than 8.5 miles are cut. Height is the clearance under the main span; the road lies higher still. Lanes and their width are those of the narrower span where two run side by side.
        </p>
      </Band>

      <Band panel id="points" title="How the points work">
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${tableClass} ${s.schedule}`}>
            <thead><tr><th scope="col">Measure</th><th scope="col">Most points</th><th scope="col">All of them for</th><th scope="col">None for</th></tr></thead>
            <tbody>
              <tr><th scope="row">Height over the water</th><td>{MARKS.high.max}</td><td>{MARKS.high.full} feet and more</td><td>water level</td></tr>
              <tr><th scope="row">Length</th><td>{MARKS.long.max}</td><td>{MARKS.long.full} miles and more</td><td>a few steps</td></tr>
              <tr><th scope="row">Few lanes</th><td>{MARKS.few.max}</td><td>{MARKS.few.full} lanes</td><td>{MARKS.few.none} lanes and more</td></tr>
              <tr><th scope="row">Narrow lanes</th><td>{MARKS.narrow.max}</td><td>{MARKS.narrow.full} feet of road per lane</td><td>{MARKS.narrow.none} feet and more</td></tr>
            </tbody>
          </table>
        </div>
        <p className="m-0 max-w-prose text-lg text-ink-2">
          The weights are ours; the figures come from the bridges&apos; owners and the 2025 federal inventory, and each bridge&apos;s page names the source. Wind and steep grades unsettle people too, but the inventory does not record them.
          {left.length > 0 && <> Not ranked, for want of a height we could confirm: {join(left.map(the))}.</>}
        </p>
      </Band>

      <Band id="safe" title="Frightening is not the same as unsafe" lede={<p className="m-0">Inspectors rate the deck, the superstructure and the substructure from 0 to 9. Of these {N} bridges {good} are rated good, {fair} fair and {poor.length} poor, which means one main part is at 4 or lower.</p>}>
        <ul className="m-0 grid list-none grid-cols-1 gap-x-12 gap-y-2.5 p-0 text-lg sm:grid-cols-2 lg:grid-cols-3">
          {poor.map((r) => (
            <li key={r.key}><TextLink href={r.href}>{r.name}</TextLink>: <Fig>{r.rating}</Fig></li>
          ))}
        </ul>
        <p className="m-0 max-w-prose text-lg text-ink-2">
          A poor bridge stays open while it can carry its loads; one that cannot must be posted with a weight limit or closed. <TextLink href="/worst-condition-bridges">The lowest-rated bridges in the country</TextLink> are mostly short ones on back roads.
        </p>
      </Band>

      <Band panel id="around" title="The extra miles if you skip it" lede={<p className="m-0">The inventory files a detour for every bridge: the miles a trip grows by when it is closed.</p>}>
        <ul className="m-0 grid list-none grid-cols-1 gap-x-12 gap-y-2.5 p-0 text-lg sm:grid-cols-2">
          {way.map((r) => (
            <li key={r.key} className="flex justify-between gap-4 border-b border-rule pb-2"><span>{r.name}</span><span className="tabular-nums"><Fig>{r.around}</Fig> miles</span></li>
          ))}
        </ul>
      </Band>

      <Questions title="Questions about scary bridges" faq={faq}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/tallest-bridges">Tallest and highest bridges</TextLink>
          <TextLink href="/longest-bridges">Longest bridges</TextLink>
          <TextLink href="/famous-bridges">Famous bridges</TextLink>
          <TextLink href="/compare-bridges">Compare two bridges</TextLink>
          <TextLink href="/worst-condition-bridges">Worst bridges</TextLink>
          <TextLink href="/bridges-near-me">Bridges near me</TextLink>
        </p>
      </Questions>

      <TitleBlock drawing="Scariest bridges in the United States" sheet={`${N} of ${all.length} measured`} scale="Lengths to scale" />
      <DataSourceFooter />
    </>
  );
}
