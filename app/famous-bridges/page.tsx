import type { Metadata } from 'next';
import { formatNumber, stateNameMap } from '@/lib/data';
import { pageMeta } from '@/lib/page-meta';
import { allFamous, famousPath, feet, longText, recordOf, type Famous } from '@/lib/famous';
import { SITE } from '@/lib/urls';
import DataSourceFooter from '@/components/DataSourceFooter';
import PageJsonLd from '@/components/PageJsonLd';
import GreatRows from '@/components/look/GreatRows';
import Questions from '@/components/look/Questions';
import { Band, Notes, PageHead, TextLink, TitleBlock, hide, tableClass } from '@/components/look/Sheet';
import s from '@/components/look/look.module.css';
import { famousPicture } from '@/lib/pictures';

const URL_ = `${SITE}/famous-bridges`;
const PICTURE = famousPicture({ slug: 'golden-gate-bridge', ref: 'the Golden Gate Bridge' }, 'suspension bridge');
const N = allFamous().length;
const TITLE = `Famous Bridges in the US: ${N} by Length, Height and Age`;
const DESCRIPTION = `The Golden Gate, the Brooklyn and ${N - 2} more famous American bridges: how long, how tall, how old, and how they rated at the last inspection.`;

export const metadata: Metadata = pageMeta({ title: TITLE, description: DESCRIPTION, url: URL_, picture: PICTURE });

const height = (f: Famous) => (f.tower ? `${formatNumber(f.tower.ft)} ft tall` : f.deck ? `${formatNumber(f.deck.ft)} ft up` : '—');

export default function FamousBridges() {
  const all = allFamous();
  const names = stateNameMap();
  const [first, second, third] = all;
  const drawn = all.filter((f) => !f.keep && f.tower && f.span && f.span.ft >= 1000 && (f.kind === 'suspension' || f.kind === 'stayed')).slice(0, 8);
  const byAge = all.filter((f) => f.year).sort((a, b) => a.year! - b.year!);
  const byLength = [...all].sort((a, b) => b.length.ft - a.length.ft);
  const states = [...new Set(all.flatMap((f) => f.states))].map((st) => [st, all.filter((f) => f.states.includes(st))] as const).sort((a, b) => b[1].length - a[1].length);
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Famous bridges' }];
  const ten = all.slice(0, 10);
  const rating = (f: Famous) => {
    if (f.gone) return 'collapsed';
    if (f.keep) return 'in parts';
    const b = recordOf(f);
    return b.lowestRating != null ? `${b.lowestRating}, ${b.conditionCategory}` : 'not filed';
  };

  const faq: [string, string][] = [
    ['What is the most famous bridge in the United States?', `The Golden Gate Bridge in San Francisco. Wikipedia has an article on it in ${first.langs} languages, more than on any other American bridge; the Brooklyn Bridge follows with ${second.langs} and the ${third.name} with ${third.langs}.`],
    ['What are the 10 most famous bridges in America?', `By the number of languages Wikipedia covers them in: ${ten.slice(0, 9).map((f) => f.ref).join(', ')} and ${ten[9].ref}.`],
    ['Which famous bridge is the longest?', `${byLength[0].ref[0].toUpperCase()}${byLength[0].ref.slice(1)} in Louisiana, ${longText(byLength[0].length)} from shore to shore. The ${byLength[1].name} is next with ${longText(byLength[1].length)}.`],
    ['Which famous bridge is the oldest?', `The ${byAge[0].name} over ${byAge[0].over.replace(/^the /, 'the ')}, of ${byAge[0].year}. The ${byAge[1].name} followed in ${byAge[1].year}, the ${byAge[2].name} in ${byAge[2].year} and the ${byAge[3].name} in ${byAge[3].year}.`],
    ['How tall is the Golden Gate Bridge?', `Its towers rise ${feet(first.tower!.ft)} above the water, the tallest of any bridge in the United States.`],
    ['Which state has the most famous bridges?', `${names[states[0][0]]}, with ${states[0][1].length} of the ${N} here. ${names[states[1][0]]} has ${states[1][1].length} and ${names[states[2][0]]} ${states[2][1].length}, border bridges counted in both states.`],
  ];

  return (
    <>
      <PageJsonLd
        headline="Famous bridges in the United States"
        description={DESCRIPTION}
        url={URL_}
        picture={PICTURE}
        crumbs={crumbs}
        faq={faq}
        extra={[{ '@type': 'ItemList', name: 'Famous bridges in the United States', numberOfItems: N, itemListElement: all.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: f.name, url: SITE + famousPath(f) })) }]}
      />
      <PageHead
        crumbs={crumbs}
        title={<>The Golden Gate is America&apos;s best-known bridge: Wikipedia covers it in {first.langs} languages.</>}
        lede={<p className="m-0">{N} famous American bridges by the same measure, each with a page of its own: how long and how tall it is, when it opened and what the last inspection found.</p>}
      >
        <GreatRows
          rows={drawn.map((f) => ({ key: f.slug, name: f.call, href: famousPath(f), stayed: f.kind === 'stayed', span: f.span!.ft, tower: f.tower!.ft, under: f.under?.ft ?? null }))}
          caption="Towers, main span and clearance of the best-known suspension and cable-stayed bridges, one scale. Side spans are schematic."
        />
      </PageHead>

      <Band id="list" title={`All ${N}, best known first`}>
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${tableClass} ${hide(4, 5, 6, 7)}`}>
            <thead>
              <tr>
                <th scope="col" style={{ width: 48 }}>No.</th>
                <th scope="col">Bridge</th>
                <th scope="col" style={{ textAlign: 'right' }}>Length</th>
                <th scope="col" style={{ textAlign: 'right' }}>Height</th>
                <th scope="col" style={{ textAlign: 'right' }}>Year</th>
                <th scope="col" style={{ textAlign: 'right' }}>Rating</th>
                <th scope="col" style={{ textAlign: 'right' }}>Languages</th>
              </tr>
            </thead>
            <tbody>
              {all.map((f, i) => {
                const score = rating(f);
                return (
                  <tr key={f.slug}>
                    <td>{i + 1}</td>
                    <th scope="row" style={{ fontWeight: 600 }}>
                      <TextLink href={famousPath(f)}>{f.name}</TextLink>
                      <span className={s.under}>{f.place}</span>
                    </th>
                    <td style={{ textAlign: 'right' }}>{longText(f.length).replace(' feet', ' ft').replace(' miles', ' mi')}</td>
                    <td style={{ textAlign: 'right' }}>{height(f)}</td>
                    <td style={{ textAlign: 'right' }}>{f.year ?? '—'}</td>
                    <td style={{ textAlign: 'right', color: /poor|collapsed/.test(score) ? '#c62828' : undefined }}>{score}</td>
                    <td style={{ textAlign: 'right' }}>{f.langs || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Band>

      <Band title="Famous bridges by state">
        <ul className="m-0 list-none gap-x-10 p-0 text-[17px] sm:columns-2 lg:columns-3">
          {states.map(([st, l]) => (
            <li key={st} className="mb-3 break-inside-avoid">
              <span className="block font-cond text-[22px] font-bold"><TextLink href={`/state/${st.toLowerCase()}`}>{names[st]}</TextLink></span>
              {l.map((f, i) => (
                <span key={f.slug}>{i > 0 ? ', ' : ''}<TextLink href={famousPath(f)}>{f.call}</TextLink></span>
              ))}
            </li>
          ))}
        </ul>
      </Band>

      <Questions title="Questions about famous bridges" faq={faq} />

      <Band panel title="General notes">
        <Notes
          items={[
            <>The order is by the number of Wikipedia language editions with an article on the bridge, read from Wikidata in December 2026.</>,
            <>The list holds bridges on public roads that people look up by name. Railroad bridges such as Hell Gate and footbridges such as the Stone Arch Bridge in Minneapolis are not in the federal inventory.</>,
            <>Length and height are the owners&apos; figures where they publish them, linked on each bridge&apos;s page. The rest is as filed in the 2025 National Bridge Inventory.</>,
            <>Three of them are not in the 2025 inventory and have no rating here: the Ambassador Bridge is privately owned, the Gordie Howe International Bridge opened in July 2026, and the Royal Gorge Bridge stands in a private park.</>,
            <>The rating is the lowest score of deck, superstructure and substructure at the last inspection on file: 7 to 9 good, 5 or 6 fair, 4 or lower poor.</>,
          ]}
        />
        <p className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-2 text-lg">
          <TextLink href="/compare-bridges">Compare two bridges</TextLink>
          <TextLink href="/tallest-bridges">Tallest and highest bridges</TextLink>
          <TextLink href="/scariest-bridges">Scariest bridges</TextLink>
          <TextLink href="/longest-bridges">Longest bridges</TextLink>
          <TextLink href="/historic-bridges">Historic bridges</TextLink>
          <TextLink href="/covered-bridges">Covered bridges</TextLink>
        </p>
      </Band>
      <TitleBlock drawing="Famous bridges" source="Owners, linked on each page; National Bridge Inventory 2025; Wikidata" scale="Drawings to one scale" sheet={N} />
      <DataSourceFooter />
    </>
  );
}
