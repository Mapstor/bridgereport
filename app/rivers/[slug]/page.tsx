import { readFileSync } from 'fs';
import { join } from 'path';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { formatNumber, stateNameMap } from '@/lib/data';
import { pageMeta } from '@/lib/page-meta';
import { allRivers, borderQuestion, bordersOf, reaches, river, riverPath, say, type RiverCrossing } from '@/lib/rivers';
import { lengthPhrase } from '@/lib/state-lists';
import { SITE, bridgePath } from '@/lib/urls';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import RiverTable, { BridgeName } from '@/components/RiverTable';
import Questions from '@/components/look/Questions';
import RiverMap from '@/components/look/RiverMap';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';
import { PIC } from '@/lib/pictures';

export const dynamicParams = false;
export const generateStaticParams = () => allRivers().map((r) => ({ slug: r.slug }));

const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const listOf = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
/** 1800, 1850 and 1900 are what states file when nobody knows */
const dated = (b: RiverCrossing) => !!b.year && (b.named || ![1800, 1850, 1900].includes(b.year));

function facts(slug: string) {
  const r = river(slug);
  if (!r) return null;
  const by = <T,>(key: (b: RiverCrossing) => T | null | undefined, up = false) =>
    r.rows.filter((b) => key(b) != null).sort((a, b) => (up ? 1 : -1) * (Number(key(a)) - Number(key(b))));
  return { r, long: by((b) => b.lengthFt), old: by((b) => (dated(b) ? b.year : null), true), busy: by((b) => b.adt), poor: r.rows.filter((b) => b.cond === 'poor') };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const f = facts((await params).slug);
  if (!f) return { title: 'River not found' };
  const { r, long, old } = f;
  const lead = `Every road bridge over the ${r.name} in order, source to mouth: ${r.rows.length} crossings with length, year built, traffic and condition.`;
  const tail = [` The longest is ${say(long[0])}, the oldest ${say(old[0])}.`, ` The longest is ${say(long[0])}.`, ` With a map.`].find((t) => (lead + t).length <= 160) ?? '';
  return pageMeta({ title: `${r.name} Bridges: All ${r.rows.length} in Order, With a Map`, description: lead + tail, url: SITE + riverPath(r), picture: PIC.river });
}

function Five({ title, rows, value }: { title: string; rows: RiverCrossing[]; value: (b: RiverCrossing) => string }) {
  return (
    <div>
      <h3 className="m-0 mb-1 font-cond text-[24px] font-bold">{title}</h3>
      <ol className="m-0 list-none p-0 text-[17px]">
        {rows.map((b) => (
          <li key={b.id} className={`flex items-baseline justify-between gap-4 border-b border-rule py-2 ${s.schedule}`}>
            <span>
              <span className="font-semibold">
                <BridgeName b={b} />
              </span>
              <span className={s.under}>{[b.where, b.states.join('–')].filter(Boolean).join(', ')}</span>
            </span>
            <span className="flex-none tabular-nums">{value(b)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const noteOf = (key: string): string | null => JSON.parse(readFileSync(join(process.cwd(), 'data', 'curated', 'rivers.json'), 'utf-8'))[key]?.note ?? null;

export default async function RiverPage({ params }: { params: Promise<{ slug: string }> }) {
  const f = facts((await params).slug);
  if (!f) notFound();
  const { r, long, old, busy, poor } = f;
  const names = stateNameMap();
  const place = (st: string) => (st === 'DC' ? 'Washington, D.C.' : names[st] ?? st);
  const n = r.rows.length;
  const parts = reaches(r.rows);
  const touch = new Map<string, number>();
  for (const b of r.rows) for (const st of b.states) touch.set(st, (touch.get(st) ?? 0) + 1);
  const states = [...touch].sort((a, b) => b[1] - a[1]);
  const first = r.rows[0];
  const last = r.rows[n - 1];
  const at = (b: RiverCrossing) => `${b.where ?? 'the last crossing'}${b.where && !b.where.includes('D.C.') ? `, ${place(b.states[0])}` : ''}`;
  const spot = (b: RiverCrossing) => (b.named && b.where ? `${/ (County|Parish|Borough)$/.test(b.where) ? ' in ' : ' at '}${at(b)}` : '');
  const shut = r.rows.filter((b) => b.closed);
  const worst = [...poor].sort((a, b) => (b.adt ?? 0) - (a.adt ?? 0));
  const note = noteOf(r.key);
  const before1900 = r.rows.filter((b) => dated(b) && b.year! < 1900).length;
  const since2000 = r.rows.filter((b) => b.built !== '—' && Number(b.built.slice(-4)) >= 2000).length;
  const url = SITE + riverPath(r);
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Rivers', href: '/rivers' }, { label: r.name }];

  const faq: [string, string][] = [
    [
      `How many bridges cross the ${r.name}?`,
      `${n} bridges carry public roads over it, from ${at(first)}, to ${at(last)}, counting twin spans once. ${states.length > 1 ? `${listOf(states.slice(0, 3).map(([st, c]) => `${place(st)} has ${c}`))}, border bridges counted in both states. ` : ''}Railroad and foot bridges come on top: the federal inventory holds only road bridges.`,
    ],
    ...bordersOf(r).slice(0, 5).map((b) => borderQuestion(b, place)),
    [`What is the longest bridge over the ${r.name}?`, `${cap(say(long[0]))}: ${lengthPhrase(long[0].lengthFt)}${long[0].lengthFt >= 5280 ? ` (${formatNumber(Math.round(long[0].lengthFt))} feet)` : ''} with its approaches${long[0].year ? `, built in ${long[0].built.replace(', ', ' and ')}` : ''}. Next come ${say(long[1])}, ${lengthPhrase(long[1].lengthFt)}, and ${say(long[2])}, ${lengthPhrase(long[2].lengthFt)}.`],
    [`What is the oldest bridge over the ${r.name}?`, `${cap(say(old[0]))}${spot(old[0])}, built in ${old[0].year}. ${old[1].year === old[0].year ? `${cap(say(old[1]))} is dated the same year.` : `${cap(say(old[1]))} followed in ${old[1].year}.`}`],
    [`What is the busiest bridge over the ${r.name}?`, `${cap(say(busy[0]))}${spot(busy[0])}, with about ${formatNumber(busy[0].adt!)} vehicles a day on the last count filed.`],
    [
      `How many ${r.name} bridges are in poor condition?`,
      poor.length
        ? `${poor.length === 1 ? 'One' : poor.length} of ${n}: ${poor.length > 6 ? `among them ${listOf(worst.filter((b) => b.named).slice(0, 3).map(say))}` : listOf(poor.map(say))}. Poor means that a main part scored 4 or lower out of 9 at the last inspection. A poor bridge is not by itself unsafe; one that cannot carry legal loads must be posted or closed.`
        : `None of the ${n}. Every one is rated good or fair in the 2025 inventory.`,
    ],
  ];

  return (
    <>
      <PageJsonLd
        headline={`${r.name} bridges, in order from source to mouth`}
        description={`The ${n} road bridges over the ${r.name}, with length, year built, traffic and condition.`}
        url={url}
        picture={PIC.river}
        crumbs={crumbs}
        faq={faq}
        extra={[
          {
            '@type': 'ItemList',
            name: `Road bridges over the ${r.name}, source to mouth`,
            numberOfItems: n,
            itemListElement: r.rows.map((b) => ({ '@type': 'ListItem', position: b.no, name: b.call, ...(b.page ? { url: SITE + bridgePath(b.id) } : {}) })),
          },
        ]}
      />
      <PageHead
        crumbs={crumbs}
        title={
          <>
            Roads cross the {r.name} on {n} bridges. The longest is {say(long[0])}: {lengthPhrase(long[0].lengthFt)}.
          </>
        }
        lede={
          <p className="m-0">
            In order from {at(first)}, to {at(last)}, with the length, age, traffic and condition of each. The oldest is {say(old[0])}, built in {old[0].year}
            {poor.length ? `; ${poor.length === 1 ? 'one is' : `${poor.length} are`} rated poor` : ''}.
          </p>
        }
      >
        <figure className="m-0 flex flex-col gap-2">
          <RiverMap river={r} mark={long[0]} />
          <figcaption className="text-[15px] text-ink-2">One dot per crossing. Red: rated poor. Select a dot for the bridge&apos;s record.</figcaption>
        </figure>
      </PageHead>

      <Band id="in-order" title={`Every ${r.name} bridge, from source to mouth`} lede={<p className="m-0">Bridges on public roads, twin spans counted once. On a stretch that is a state line, both states are named.</p>}>
        <RiverTable reaches={parts} names={names} river={r.name} />
      </Band>

      <Band title="The longest, the oldest and the busiest">
        <div className="grid grid-cols-1 gap-x-12 gap-y-9 md:grid-cols-3">
          <Five title="Longest" rows={long.slice(0, 5)} value={(b) => (b.lengthFt >= 5280 ? `${(b.lengthFt / 5280).toFixed(1)} mi` : `${formatNumber(Math.round(b.lengthFt))} ft`)} />
          <Five title="Oldest" rows={old.slice(0, 5)} value={(b) => String(b.year)} />
          <Five title="Busiest, vehicles a day" rows={busy.slice(0, 5)} value={(b) => formatNumber(b.adt!)} />
        </div>
      </Band>

      <Questions title={`Questions about ${r.name} bridges`} faq={faq} />

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              The {n} crossings are filed under <Fig>{r.records}</Fig> records of the 2025 National Bridge Inventory: twin spans, approaches and the two states&apos; own records of one bridge count once here.
            </>,
            ...(note ? [<>{note}</>] : []),
            <>
              {before1900 ? (
                <>
                  <Fig>{before1900}</Fig> {before1900 === 1 ? 'was' : 'were'} built before 1900; {since2000} were built or replaced since 2000.
                </>
              ) : (
                <>
                  <Fig>{since2000}</Fig> were built or replaced since 2000.
                </>
              )}
            </>,
            ...(shut.length ? [<>Filed as closed to traffic: {listOf(shut.map(say))}.</>] : []),
            <>Bridges to islands and over side channels are in the list when the state files them as crossing the river.</>,
            <>Railroad bridges, foot bridges, ferries and tunnels are not in it.</>,
            <>The river&apos;s course on the map is from Natural Earth; dots sit on it at each bridge&apos;s recorded position.</>,
          ]}
        />
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          {states.slice(0, 6).map(([st]) => (
            <TextLink key={st} href={`/state/${st.toLowerCase()}`}>
              {place(st)} bridges
            </TextLink>
          ))}
          <TextLink href="/longest-bridges">Longest bridges in the US</TextLink>
        </p>
      </Band>

      <Band title="Other rivers">
        <ul className="m-0 list-none gap-x-10 p-0 sm:columns-2 lg:columns-3">
          {allRivers()
            .filter((x) => x.key !== r.key)
            .map((x) => (
              <li key={x.key} className="flex break-inside-avoid items-baseline justify-between gap-3 border-b border-rule py-1.5 text-[17px]">
                <TextLink href={riverPath(x)}>{x.name} bridges</TextLink>
                <span className="tabular-nums text-ink-2">{x.rows.length}</span>
              </li>
            ))}
        </ul>
      </Band>

      <TitleBlock drawing={`${r.name} road crossings`} source="FHWA National Bridge Inventory 2025, Wikidata, Natural Earth" sheet={r.records} scale="Map to scale" />
      <DataSourceFooter />
    </>
  );
}
