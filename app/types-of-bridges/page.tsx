import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { formatNumber } from '@/lib/data';
import { HUB_DIAGRAM } from '@/lib/diagrams';
import { bridgeTypes, family, FAMILIES, type Family } from '@/lib/bridge-types';
import { pageMeta } from '@/lib/page-meta';
import { spanFacts, type Crossing } from '@/lib/state-lists';
import { rowData, typeData, typeUrl, type RowSlug, type TypeSlug } from '@/lib/type-data';
import { SITE, bridgePath } from '@/lib/urls';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import { TypeDrawing, type Kind } from '@/components/look/BridgeElevation';
import Diagrams from '@/components/look/Diagrams';
import Questions from '@/components/look/Questions';
import { PageHead, Band, TitleBlock, TextLink } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';
import { PIC, TYPE_PICTURE } from '@/lib/pictures';
import PagePicture from '@/components/look/PagePicture';

const URL = `${SITE}/types-of-bridges`;

export const metadata: Metadata = pageMeta({
  title: 'Types of Bridges, With Drawings and How Many the US Has',
  description: 'How beam, truss, arch, suspension, cable-stayed and movable bridges work, each one drawn, with how many the US has and the longest of each type.',
  url: URL,
  picture: PIC.types,
});

const pct = (a: number, b: number) => {
  const p = (100 * a) / b;
  return p >= 10 ? `${Math.round(p)}%` : p >= 0.1 ? `${p.toFixed(1)}%` : p > 0 ? 'under 0.1%' : '0%';
};
const ft = (b: Crossing) => `${formatNumber(Math.round(b.maxSpanFt ?? 0))} feet`;
const Bridge = ({ b, children }: { b: Crossing; children?: ReactNode }) => (
  <a href={bridgePath(b.id)} className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
    {children ?? b.title}
  </a>
);
const NAMES: Record<string, string> = { beam: 'Beam', culvert: 'Culvert', truss: 'Truss', arch: 'Arch', frame: 'Rigid frame', movable: 'Movable', suspension: 'Suspension', stayed: 'Cable-stayed' };
const DESIGN: Record<string, string> = {
  'Stringer/Multi-beam or Girder': 'Several beams or girders side by side',
  Slab: 'Slab',
  'Box Beam - Multiple': 'Box beams side by side',
  'Tee Beam': 'Tee beam',
  'Channel Beam': 'Channel beam',
  'Box Beam - Single/Spread': 'Single or spread box beam',
  'Girder and Floorbeam': 'Two girders with floor beams',
  'Segmental Box Girder': 'Segmental box girder',
  Orthotropic: 'Orthotropic steel deck',
  Culvert: 'Culvert',
  'Truss - Thru': 'Through truss (road between the trusses)',
  'Truss - Deck': 'Deck truss (road on top)',
  'Arch - Deck': 'Deck arch (road above the arch)',
  'Arch - Thru': 'Through arch (road hung from the arch)',
  Frame: 'Rigid frame',
  'Movable - Bascule': 'Bascule (tips up)',
  'Movable - Lift': 'Vertical lift',
  'Movable - Swing': 'Swing',
  Suspension: 'Suspension',
  'Cable-Stayed': 'Cable-stayed',
};

function Type({ id, kind, name, count, page, more, children }: { id: string; kind: Kind | 'cantilever' | 'frame'; name: string; count?: string; page?: TypeSlug; more?: string; children: ReactNode }) {
  return (
    <div id={id} className="grid scroll-mt-20 grid-cols-1 items-center gap-x-12 gap-y-3 border-t border-rule py-7 first:border-t-0 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <TypeDrawing kind={kind} label={`Side view of a ${name.toLowerCase()}`} />
      <div className="flex flex-col gap-2 text-lg leading-normal text-ink-2">
        <h3 className="m-0 flex flex-wrap items-baseline gap-x-4 font-cond text-[28px] font-bold leading-tight text-ink">
          {page ? <TextLink href={typeUrl(page)}>{name}</TextLink> : name}
          {count && <span className="text-[24px] text-pencil">{count}</span>}
        </h3>
        {children}
        {page && more && <p className="m-0"><TextLink href={typeUrl(page)}>{more}</TextLink></p>}
      </div>
    </div>
  );
}

export default function TypesOfBridgesPage() {
  const { total, periods } = bridgeTypes();
  const f = Object.fromEntries(Object.keys(FAMILIES).map((k) => [k, family(k)])) as Record<string, Family>;
  const plain = f.beam.n + f.culvert.n;
  const design = (code: string) => bridgeTypes().designs.get(code)!;
  const thru = design('Truss - Thru');
  const girder = design('Stringer/Multi-beam or Girder');
  const top = (k: string, n: number) => f[k].top.filter((b) => b.named).slice(0, n);
  const [truss1, truss2] = top('truss', 2);
  const [arch1] = top('arch', 1);
  const [susp1, susp2, susp3] = top('suspension', 3);
  const [stay1] = top('stayed', 1);
  const beam1 = f.beam.top[0];
  const bascule = design('Movable - Bascule');
  const lift = design('Movable - Lift');
  const swing = design('Movable - Swing');
  const howe = spanFacts().unfiled.find((x) => x.name.startsWith('Gordie Howe'));
  const inPeriod = periods.map((_, i) => Object.values(f).reduce((a, x) => a + x.periods[i], 0));
  const last = periods.length - 1;

  const faq: [string, string][] = [
    ['What are the seven types of bridges?', 'Beam, truss, arch, cantilever, tied arch, suspension and cable-stayed. Shorter lists name four: beam, truss, arch and suspension. The federal inventory sorts by how the main span is built, so it has no code for a cantilever or a tied arch and adds culverts, rigid frames and movable bridges.'],
    ['What is the most common type of bridge in the United States?', `The beam bridge: ${formatNumber(f.beam.n)} of ${formatNumber(total)}, or ${pct(f.beam.n, total)}. Most of those rest on several parallel beams or girders with a typical span of ${girder.span} feet. Culverts come second with ${formatNumber(f.culvert.n)}.`],
    ['Which type of bridge spans the farthest?', `The suspension bridge. The ${susp1.title} in New York reaches ${ft(susp1)} between its towers, the ${susp2.title} ${ft(susp2)}. ${howe ? `The longest cable-stayed span on the continent, the ${howe.name} between Detroit and Windsor, is ${formatNumber(howe.ft)} feet.` : ''}`],
    ['Which type of bridge is in the worst condition?', `The through truss: ${pct(thru.poor, thru.n)} of the ${formatNumber(thru.n)} still in the inventory are rated poor, against ${pct(f.beam.poor + f.culvert.poor, plain)} of beams and culverts. They are old: the average one dates from ${thru.year}.`],
    ['What is the difference between a suspension and a cable-stayed bridge?', 'In a suspension bridge the main cables hang in a curve between the towers and are anchored in the ground at both ends; the deck hangs from them on vertical ropes. In a cable-stayed bridge straight cables run from the towers directly to the deck, and nothing needs anchoring on shore.'],
    ['What is the difference between a trestle and a viaduct?', 'Both are rows of short spans. A trestle stands on open braced frames, called bents; a viaduct stands on piers of stone, concrete or steel. The names overlap in practice.'],
    ['What is the strongest type of bridge?', `No type is strongest at every distance. The typical span in the inventory shows what each is trusted with: ${girder.span} feet for girders, ${thru.span} for through trusses, ${design('Arch - Thru').span} for through arches, ${design('Suspension').span} for suspension bridges and ${design('Cable-Stayed').span} for cable-stayed ones.`],
  ];
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Types of Bridges' }];

  return (
    <>
      <PageJsonLd headline="Types of bridges, with drawings and counts" description="How each type of bridge works, drawn and counted across all US highway bridges." url={URL} picture={PIC.types} crumbs={crumbs} faq={faq} diagrams={[HUB_DIAGRAM]} />
      <PageHead
        crumbs={crumbs}
        title={
          <>
            {pct(plain, total)} of America&apos;s bridges are plain beams and culverts. Trusses, arches and cable bridges make up the rest.
          </>
        }
        lede={
          <p className="m-0">
            The main types of bridges are <strong className="text-ink">beam, truss, arch, cantilever, tied arch, suspension and cable-stayed</strong>. The federal inventory adds culverts, rigid frames and movable bridges. Here is each one, drawn, explained and counted
            across {formatNumber(total)} highway bridges.
          </p>
        }
      >
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule}`}>
            <thead>
              <tr>
                <th scope="col">Type</th>
                <th scope="col" className={`${s.r} w-24 sm:w-[16%]`}>Bridges</th>
                <th scope="col" className={`${s.r} w-20 sm:w-[14%]`}>Share</th>
                <th scope="col" className={`${s.r} ${s.wide} w-[14%]`}>Rated poor</th>
                <th scope="col" className={`${s.wide} w-[34%]`}>Longest span</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(f).map((x) => {
                const b = x.key === 'culvert' || x.key === 'movable' ? null : x.top[0];
                return (
                  <tr key={x.key}>
                    <th scope="row">
                      <a href={`#${x.key}`}>{NAMES[x.key]}</a>
                    </th>
                    <td className={s.r}>{formatNumber(x.n)}</td>
                    <td className={s.r}>{pct(x.n, total)}</td>
                    <td className={`${s.r} ${s.wide} ${x.poor / x.n > 0.15 ? s.bad : ''}`}>{pct(x.poor, x.n)}</td>
                    <td className={s.wide}>
                      {b ? (
                        <>
                          <Bridge b={b} />, {formatNumber(Math.round(b.maxSpanFt ?? 0))} ft
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </PageHead>

      <Band title="Each type, and how it carries its load">
        <Type id="beam" kind="girder" name="Beam bridge" count={formatNumber(f.beam.n)} page="beam" more="The 9 types of beam and girder bridges, cut through">
          <p className="m-0">
            A stiff deck resting on a support at each end. The load bends it: the top is squeezed, the bottom is stretched. A longer reach needs a deeper beam or another pier, so most stay short; the typical girder span is {girder.span} feet.
          </p>
          <p className="m-0">
            The longest, <Bridge b={beam1} />, spans {ft(beam1)}.
          </p>
        </Type>
        <Type id="truss" kind="trussThru" name="Truss bridge" count={formatNumber(f.truss.n)} page="truss" more="12 types of truss, from Pratt to Warren, with their forces">
          <p className="m-0">
            Straight members joined in triangles. Each one is only pulled or pushed along its length, so a truss reaches far on little material. In a through truss you drive between the two sides; a deck truss runs under the road. A <TextLink href="/covered-bridges">covered bridge</TextLink> is a timber truss with a roof.
          </p>
          <p className="m-0">
            {pct(thru.poor, thru.n)} of the through trusses are rated poor, more than of any other common type.
          </p>
        </Type>
        <Type id="cantilever" kind="cantilever" name="Cantilever bridge" page="cantilever" more={`How a cantilever balances, and ${typeData('cantilever').m} of them in the US`}>
          <p className="m-0">
            Arms reach out from piers on both sides and hold the middle between them, so nothing has to stand in the channel while it is built. The inventory files them with the trusses.
          </p>
          <p className="m-0">
            The <Bridge b={truss1} /> ({ft(truss1)}) and the <Bridge b={truss2} /> ({ft(truss2)}) have the longest truss spans in the country, and both are cantilevers.
          </p>
        </Type>
        <Type id="arch" kind="archDeck" name="Arch bridge" count={formatNumber(f.arch.n)} page="arch" more="Parts of an arch bridge, and where they stand">
          <p className="m-0">
            A curve that turns the load into a push against the ground at each end. Stone, which cannot be stretched, works well in an arch, and the <TextLink href="/oldest-bridges">oldest bridges in the country</TextLink> are stone arches.
          </p>
          <p className="m-0">
            The longest is the <Bridge b={arch1} />, {ft(arch1)}.
          </p>
        </Type>
        <Type id="tied-arch" kind="archThru" name="Tied-arch bridge">
          <p className="m-0">
            An arch whose two feet are held together by a tie along the deck, like a bow by its string. It needs no rock to push against, so it suits soft river banks. The road hangs from the arch. The inventory counts it among the {formatNumber(design('Arch - Thru').n)} through arches.
          </p>
        </Type>
        <Type id="suspension" kind="suspension" name="Suspension bridge" count={String(f.suspension.n)} page="suspension" more={`Parts of a suspension bridge, and all ${typeData('suspension').m} on a map, twin spans counted once`}>
          <p className="m-0">
            Cables draped over two towers and anchored in the ground at both ends; the deck hangs from them. It reaches farther than any other type.
          </p>
          <p className="m-0">
            The longest are the <Bridge b={susp1} />, the <Bridge b={susp2} /> and the <Bridge b={susp3} />. See the <TextLink href="/longest-span-bridges">100 longest spans</TextLink>.
          </p>
        </Type>
        <Type id="stayed" kind="stayed" name="Cable-stayed bridge" count={String(f.stayed.n)} page="cable-stayed" more={`Fan and harp cables, and all ${typeData('cable-stayed').m} on a map, twin spans counted once`}>
          <p className="m-0">
            Straight cables run from the towers to the deck. The pull on one side of a tower balances the other, so no anchorage is needed on shore. It is the youngest type here: the average one was built in {design('Cable-Stayed').year}, the average deck truss in {design('Truss - Deck').year}.
          </p>
          <p className="m-0">
            The longest in the 2025 inventory is the <Bridge b={stay1} />, {ft(stay1)}.{howe ? ` The ${howe.name} (${formatNumber(howe.ft)} feet) opened after it was filed.` : ''}
          </p>
        </Type>
        <Type id="movable" kind="movable" name="Movable bridge" count={formatNumber(f.movable.n)} page="drawbridge" more={`Drawbridges in motion, and all ${typeData('drawbridge').m} by state, twin spans counted once`}>
          <p className="m-0">
            The span gets out of the way of ships. A bascule tips up ({bascule.n} in the inventory), a lift span rises between two towers ({lift.n}), and a <TextLink href="/types-of-bridges/swing">swing bridge</TextLink> turns on a pier ({swing.n}).
          </p>
          <p className="m-0">
            {pct(f.movable.poor, f.movable.n)} of them are rated poor, three times the national share.
          </p>
        </Type>
        <Type id="frame" kind="frame" name="Rigid-frame bridge" count={formatNumber(f.frame.n)}>
          <p className="m-0">Deck and legs are one piece, so the corners share the bending. The typical one spans {f.frame.designs[0].span} feet.</p>
        </Type>
        <Type id="culvert" kind="culvert" name="Culvert" count={formatNumber(f.culvert.n)}>
          <p className="m-0">
            A pipe or concrete box under the road with earth on top. The inventory counts one as a bridge when its opening, measured along the road, is longer than 20 feet. Few people would call it a bridge, but it makes up {pct(f.culvert.n, total)} of the national count.
          </p>
        </Type>
      </Band>

      <Band title="Trestles and viaducts" lede={<p className="m-0">Two names for bridges on a long row of short spans, whatever their type. The inventory has no code for them.</p>}>
        <div className="grid grid-cols-1 gap-x-12 gap-y-8 md:grid-cols-2">
          {([
            ['trestle', 'Trestle bridge', <>Short beams on a row of braced frames, called bents. Railroads crossed many valleys on them. {formatNumber(rowData('trestle').n)} timber ones still carry roads, and {pct(rowData('trestle').poor, rowData('trestle').n)} of those are rated poor.</>, 'Parts of a trestle, and the best-known railroad trestles'],
            ['viaduct', 'Viaduct', <>Many like spans on piers, over a valley or a city rather than a river. The longest road bridge that goes by the name, the {rowData('viaduct').longest[0].title}, runs {(rowData('viaduct').longest[0].lengthFt / 5280).toFixed(1)} miles.</>, 'Viaduct or trestle, and the longest viaducts in the US'],
          ] as [RowSlug, string, ReactNode, string][]).map(([slug, name, text, more]) => (
            <div key={slug} id={slug} className="flex scroll-mt-20 flex-col gap-3 text-lg leading-normal text-ink-2">
              <PagePicture p={TYPE_PICTURE[slug]} />
              <h3 className="m-0 font-cond text-[28px] font-bold leading-tight text-ink"><TextLink href={typeUrl(slug)}>{name}</TextLink></h3>
              <p className="m-0">{text}</p>
              <p className="m-0"><TextLink href={typeUrl(slug)}>{more}</TextLink></p>
            </div>
          ))}
        </div>
      </Band>

      <Band
        title="What gets built, then and now"
        lede={<p className="m-0">Of the bridges standing today, the share of each type by the period it was built in. Trusses went from {pct(f.truss.periods[1], inPeriod[1])} of what survives from 1900–1929 to {pct(f.truss.periods[last], inPeriod[last])} since 2010.</p>}
      >
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule}`} style={{ minWidth: 760 }}>
            <thead>
              <tr>
                <th scope="col" className="w-[17%]">Type</th>
                {periods.map(([a, b]) => (
                  <th key={a} scope="col" className={s.r}>
                    {a === 0 ? `Before ${b + 1}` : b >= 2025 ? `Since ${a}` : `${a}–${b}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.values(f).map((x) => (
                <tr key={x.key}>
                  <th scope="row">{NAMES[x.key]}</th>
                  {x.periods.map((n, i) => (
                    <td key={i} className={s.r}>{pct(n, inPeriod[i])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Band title="Types of bridges on one chart">
        <Diagrams items={[HUB_DIAGRAM]} page="/types-of-bridges" />
      </Band>

      <Band title="Every design in the inventory" lede={<p className="m-0">Item 43 of the federal coding guide, as filed for the main span. Typical means the median. A few hundred bridges are filed as mixed or other.</p>}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${s.table} ${s.schedule}`}>
            <thead>
              <tr>
                <th scope="col">Design</th>
                <th scope="col" className={`${s.r} w-24 sm:w-[13%]`}>Bridges</th>
                <th scope="col" className={`${s.r} ${s.wide} w-[13%]`}>Typical span</th>
                <th scope="col" className={`${s.r} ${s.wide} w-[13%]`}>Typical length</th>
                <th scope="col" className={`${s.r} w-20 sm:w-[12%]`}>Rated poor</th>
                <th scope="col" className={`${s.r} ${s.wide} w-[13%]`}>Average year</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(f)
                .flatMap((x) => x.designs)
                .sort((a, b) => b.n - a.n)
                .map((d) => (
                  <tr key={d.code}>
                    <th scope="row">{DESIGN[d.code] ?? d.code}</th>
                    <td className={s.r}>{formatNumber(d.n)}</td>
                    <td className={`${s.r} ${s.wide}`}>{d.span ? `${formatNumber(d.span)} ft` : '—'}</td>
                    <td className={`${s.r} ${s.wide}`}>{d.length ? `${formatNumber(d.length)} ft` : '—'}</td>
                    <td className={`${s.r} ${d.poor / d.n > 0.15 ? s.bad : ''}`}>{pct(d.poor, d.n)}</td>
                    <td className={`${s.r} ${s.wide}`}>{d.year}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Questions title="Questions about bridge types" faq={faq}>
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/longest-span-bridges">Longest suspension bridges and spans</TextLink>
          <TextLink href="/covered-bridges">Covered bridges</TextLink>
          <TextLink href="/longest-bridges">Longest bridges</TextLink>
          <TextLink href="/tallest-bridges">Tallest and highest bridges</TextLink>
          <TextLink href="/famous-bridges">Famous bridges</TextLink>
          <TextLink href="/compare-bridges">Compare two bridges</TextLink>
          <TextLink href="/bridges-near-me">Bridges near you</TextLink>
        </p>
      </Questions>

      <TitleBlock drawing="Types of bridges, counted" sheet={formatNumber(total)} scale="Drawings not to scale" />
      <DataSourceFooter />
    </>
  );
}
