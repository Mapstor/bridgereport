import type { Metadata } from 'next';
import { formatNumber, stateNameMap } from '@/lib/data';
import { getUsMap } from '@/lib/albers';
import { pageMeta } from '@/lib/page-meta';
import { allRivers, riverPath, say, type RiverCrossing } from '@/lib/rivers';
import { lengthPhrase } from '@/lib/state-lists';
import { SITE, bridgePath } from '@/lib/urls';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import { waves } from '@/components/look/dots';
import Questions from '@/components/look/Questions';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';
import { PIC } from '@/lib/pictures';

const URL = `${SITE}/rivers`;
const dated = (b: RiverCrossing) => !!b.year && (b.named || ![1800, 1850, 1900].includes(b.year));

function sums() {
  const rivers = allRivers()
    .map((r) => ({ r, n: r.rows.length, long: [...r.rows].sort((a, b) => b.lengthFt - a.lengthFt)[0], old: r.rows.filter(dated).sort((a, b) => a.year! - b.year!)[0], poor: r.rows.filter((b) => b.cond === 'poor').length }))
    .sort((a, b) => b.n - a.n);
  return { rivers, total: rivers.reduce((n, x) => n + x.n, 0) };
}

export function generateMetadata(): Metadata {
  const { rivers, total } = sums();
  return pageMeta({
    title: 'Bridges by River: Mississippi, Ohio, Delaware, Hudson and More',
    description: `${total} road bridges over ${rivers.length} big US rivers, each river's in order from source to mouth, with length, year built, traffic and condition.`,
    url: URL,
    picture: PIC.river,
  });
}

export default function RiversPage() {
  const { rivers, total } = sums();
  const names = stateNameMap();
  const us = getUsMap();
  const [first, second] = rivers;
  const long = [...rivers].sort((a, b) => b.long.lengthFt - a.long.lengthFt)[0];
  const old = [...rivers].sort((a, b) => a.old.year! - b.old.year!).slice(0, 3);
  const worst = [...rivers].sort((a, b) => b.poor / b.n - a.poor / a.n)[0];
  const at = (b: RiverCrossing) => `${b.where}${b.where?.includes('D.C.') ? '' : `, ${names[b.states[0]]}`}`;
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Rivers' }];
  const faq: [string, string][] = [
    ['Which US river has the most bridges?', `Of the ${rivers.length} rivers here, the ${first.r.name}, with ${first.n} road crossings, then the ${second.r.name} with ${second.n}. Both start as small streams, and many of those bridges are short: ${first.r.rows.filter((b) => b.lengthFt < 500).length} of the ${first.r.short}'s are under 500 feet.`],
    [`What is the longest bridge over a river in this list?`, `${say(long.long).replace(/^t/, 'T')} over the ${long.r.name}: ${lengthPhrase(long.long.lengthFt)} with its approaches, built in ${long.long.built.replace(', ', ' and ')}.`],
    ['What are the oldest river bridges still carrying a road?', `${old.map((x) => `${say(x.old)} over the ${x.r.name} (${x.old.year})`).join(', ').replace(/^t/, 'T').replace(/, ([^,]*)$/, ' and $1')}.`],
  ];

  return (
    <>
      <PageJsonLd headline="Road bridges over the big rivers of the United States" description={`${total} road crossings of ${rivers.length} rivers, in order from source to mouth.`} url={URL} picture={PIC.river} crumbs={crumbs} faq={faq} />
      <PageHead
        crumbs={crumbs}
        title={
          <>
            {total} road bridges cross {rivers.length} of America&apos;s big rivers. The {first.r.name} has {first.n} of them.
          </>
        }
        lede={<p className="m-0">Select a river for its bridges in order from source to mouth, on a map, with the length, age, traffic and condition of each.</p>}
      >
        <figure className="m-0 flex flex-col gap-2">
          <svg viewBox={`0 0 ${us.width} ${us.height + 12}`} role="img" aria-label={`Map of the contiguous United States with ${rivers.length} rivers and their road bridges`} className="block h-auto w-full">
            <path d={us.statesPath} fill="#eef2f6" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
            {rivers.map(({ r, n }) => {
              const pts = r.line.map(([lo, la]) => us.project(lo, la));
              const d = `M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}`;
              const len = Math.ceil(pts.slice(1).reduce((l, p, i) => l + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0)) + 2;
              return (
                <a key={r.key} href={riverPath(r)} className={s.riverPick}>
                  <title>{`${r.name}: ${n} road bridges`}</title>
                  <path d={d} fill="none" stroke="transparent" strokeWidth="16" strokeLinejoin="round" />
                  <path d={d} fill="none" stroke="#6b94ad" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={s.riverLine} style={{ '--len': len } as React.CSSProperties} />
                  {waves(r.rows.filter((b) => b.lat != null), (b) => b.at, 12).map((w) => (
                    <g key={w.at} className={s.landIn} strokeLinecap="round" strokeWidth="4.6" style={{ animationDelay: `${(0.6 + w.at * 6).toFixed(2)}s` }}>
                      {(['#17212b', '#c62828'] as const).map((ink) => {
                        const d = w.dots.filter((b) => (b.cond === 'poor') === (ink === '#c62828')).map((b) => us.project(b.lon as number, b.lat as number).map((v) => v.toFixed(1)).join(','));
                        return d.length > 0 && <path key={ink} d={d.map((p) => `M${p}h0`).join('')} stroke={ink} />;
                      })}
                    </g>
                  ))}
                </a>
              );
            })}
          </svg>
          <figcaption className="text-[15px] text-ink-2">One dot per road crossing. Red: rated poor. Select a river.</figcaption>
        </figure>
      </PageHead>

      <Band title="The rivers and their bridges" lede={<p className="m-0">Bridges on public roads over the main channel. Twin spans count once.</p>}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule}`} style={{ minWidth: 760 }}>
            <thead>
              <tr>
                <th scope="col">River</th>
                <th scope="col" className={`${s.r} w-20 sm:w-[10%]`}>Bridges</th>
                <th scope="col" className={`${s.wide} w-[33%]`}>Longest</th>
                <th scope="col" className={`${s.wide} w-[28%]`}>Oldest</th>
                <th scope="col" className={`${s.r} w-20 sm:w-[10%]`}>Rated poor</th>
              </tr>
            </thead>
            <tbody>
              {rivers.map(({ r, n, long: l, old: o, poor }) => (
                <tr key={r.key}>
                  <th scope="row">
                    <a href={riverPath(r)}>{r.name}</a>
                  </th>
                  <td className={s.r}>{n}</td>
                  <td className={s.wide}>
                    <a href={bridgePath(l.id)}>{l.call}</a>
                    <span className={s.under}>{lengthPhrase(l.lengthFt)}</span>
                  </td>
                  <td className={s.wide}>
                    {o.page ? <a href={bridgePath(o.id)}>{o.call}</a> : o.call}
                    <span className={s.under}>{[o.year, o.named ? at(o) : null].filter(Boolean).join(', ')}</span>
                  </td>
                  <td className={`${s.r} ${poor / n > 0.15 ? s.bad : ''}`}>{poor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Band title="Roads known for their bridges" lede={<p className="m-0">The same idea along a road: every bridge in the order it comes.</p>}>
        <ul className="m-0 grid list-none grid-cols-1 gap-x-10 gap-y-3 p-0 text-lg md:grid-cols-3">
          <li>
            <TextLink href="/florida-keys-bridges">Florida Keys bridges</TextLink>
            <span className="block text-[16px] text-ink-2">42 on the Overseas Highway to Key West</span>
          </li>
          <li>
            <TextLink href="/oregon-coast-bridges">Oregon Coast bridges</TextLink>
            <span className="block text-[16px] text-ink-2">The big ones on US 101, Astoria to Brookings</span>
          </li>
          <li>
            <TextLink href="/big-sur-bridges">Big Sur bridges</TextLink>
            <span className="block text-[16px] text-ink-2">44 on Highway 1, with seven concrete arches</span>
          </li>
        </ul>
      </Band>

      <Questions title="Questions about river bridges" faq={faq} />

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              The {total} crossings are filed under <Fig>{formatNumber(rivers.reduce((a, x) => a + x.r.records, 0))}</Fig> records of the 2025 National Bridge Inventory; twin spans, approaches and the records of two states count once.
            </>,
            <>Railroad bridges, foot bridges, ferries and tunnels are not in the inventory.</>,
            <>
              The {worst.r.name} has the largest share rated poor: <Fig>{worst.poor}</Fig> of {worst.n}.
            </>,
            <>The rivers&apos; courses are from Natural Earth. Which bridge crosses which river comes from the inventory&apos;s own text, positions and Wikidata.</>,
          ]}
        />
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/longest-bridges">Longest bridges in the US</TextLink>
          <TextLink href="/famous-bridges">Famous bridges</TextLink>
          <TextLink href="/longest-span-bridges">Longest suspension bridges and spans</TextLink>
          <TextLink href="/types-of-bridges">Types of bridges</TextLink>
          <TextLink href="/bridges-near-me">Bridges near you</TextLink>
        </p>
      </Band>

      <TitleBlock drawing="Road crossings of twelve rivers" source="FHWA National Bridge Inventory 2025, Wikidata, Natural Earth" sheet={formatNumber(rivers.reduce((a, x) => a + x.r.records, 0))} scale="Map to scale" />
      <DataSourceFooter />
    </>
  );
}
