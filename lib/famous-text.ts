import { formatNumber } from './format';
import { STATUS, RATING_MEANS, monthYear } from './bridge-text';
import { ownerLabel } from './codes';
import { stateNameMap } from './data';
import type { BridgeRecord } from './records';
import { allFamous, byHeight, dateText, feet, longBoth, longText, type Famous } from './famous';

// Title, description, headline and questions of a famous bridge's page. One place, so that the page,
// its schema and its share card say the same.

/** the year the page is built in */
const NOW = new Date().getFullYear();
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const about = (f: { note: string | null }) => (f.note === 'about' || f.note === 'more than' || f.note === 'over' ? `${f.note} ` : '');
/** "which makes it 89 years old in 2026" */
const age = (year: number) => (NOW - year < 1 ? '' : `, which makes it ${NOW - year} ${NOW - year === 1 ? 'year' : 'years'} old in ${NOW}`);
/** "ft tall": towers count for "tall", the drop under the road for "high" */
export const heightOf = (f: Famous) => f.deck ?? f.tower;

/** the minutes it takes to cross, by car or on foot */
export function crossing(f: Famous) {
  const mph = f.length.ft >= 5 * 5280 ? 60 : 45;
  const say = (min: number) => (min < 1 ? 'less than a minute' : min < 1.75 ? 'about a minute and a half' : `about ${Math.round(min)} minutes`);
  return { mph, car: say(f.length.ft / (mph * 88)), foot: say(f.length.ft / (3 * 88)) };
}

export function famousTitle(f: Famous, b: BridgeRecord): string {
  if (f.say.title) return f.say.title;
  const long = `${longText(f.length).replace(/ (miles|feet)$/, (_, u) => ` ${cap(u)}`)} Long`;
  const high = f.deck ? `${formatNumber(f.deck.ft)} Feet High` : f.tower ? `${formatNumber(f.tower.ft)} Feet Tall` : null;
  const built = f.year ? `${f.opened ? 'Opened' : 'Built'} ${f.year}` : null;
  const rated = b.conditionCategory && !f.keep ? `Rated ${cap(b.conditionCategory)}` : null;
  const join = (...p: (string | null)[]) => `${f.call}: ${p.filter(Boolean).join(', ')}`;
  const tries = high
    ? [join(...(f.deck ? [high, long] : [long, high]), built), join(...(f.deck ? [high, long] : [long, high])), join(high, built), join(high)]
    : [join(long, built, rated), join(long, built), join(long)];
  return tries.find((t) => t.length <= 63) ?? tries[tries.length - 1];
}

export function famousDescription(f: Famous, b: BridgeRecord): string {
  if (f.say.description) return f.say.description;
  const seen = monthYear(b.inspect);
  const bits = [
    `${cap(f.ref)} is ${longBoth(f.length)} long${f.tower ? ` with towers ${feet(f.tower.ft)} tall` : ''}${f.deck ? ` and stands ${about(f.deck)}${feet(f.deck.ft)} above ${f.deck.above}` : ''}.`,
    f.year ? `${f.opened ? 'Opened' : 'Built'} in ${f.year}${f.adt ? `, ${formatNumber(f.adt.n)} vehicles a day` : ''}.` : '',
    !f.keep && b.lowestRating != null ? `Rated ${b.conditionCategory}, ${b.lowestRating} of 9${seen ? `, in ${seen}` : ''}.` : '',
    'Drawn to scale, with a map.',
  ].filter(Boolean);
  while (bits.join(' ').length > 158 && bits.length > 1) bits.pop();
  return bits.join(' ');
}

export function famousHeadline(f: Famous): string {
  if (f.say.headline) return f.say.headline;
  if (f.deck) return `${cap(f.ref)} stands ${about(f.deck)}${feet(f.deck.ft)} above ${f.deck.above}. It is ${longText(f.length)} long.`;
  if (f.tower) return `${cap(f.ref)} is ${longText(f.length)} long and ${feet(f.tower.ft)} tall.`;
  return `${cap(f.ref)} is ${longText(f.length)} long${f.year ? ` and ${f.opened ? 'opened' : 'was built'} in ${f.year}` : ''}.`;
}

/** "suspension bridge", "cable-stayed bridge": the word for it in a sentence */
export function kindWord(f: Famous): string {
  if (f.type) return f.type;
  if (f.kind === 'suspension') return 'suspension bridge';
  if (f.kind === 'stayed') return 'cable-stayed bridge';
  if (f.kind === 'archDeck' || f.kind === 'archThru') return 'arch bridge';
  if (f.kind === 'trussDeck' || f.kind === 'trussThru') return 'truss bridge';
  const d = f.design ?? '';
  return d === 'Floating' ? 'floating bridge' : /box/i.test(d) ? 'box girder bridge' : d === 'Orthotropic' ? 'steel girder bridge' : /girder|beam/i.test(d) ? 'girder bridge' : 'bridge';
}
const HOLDS: Partial<Record<Famous['kind'], string>> = {
  suspension: 'The road hangs from big cables that run over the towers and are anchored at both ends.',
  stayed: 'Straight cables tie the road to the towers.',
  archDeck: 'An arch under the road carries it and pushes against the ground at both ends.',
  archThru: 'The road hangs from an arch that rises above it.',
  trussDeck: 'A frame of steel triangles under the road carries it.',
  trussThru: 'Steel frames made of triangles stand on both sides of the road and carry it.',
};

/** "It crosses the Hudson River between New York and New Jersey." */
export function whereIs(f: Famous): string {
  const names = stateNameMap();
  const [town, state] = [f.place.replace(/, [^,]+$/, ''), names[f.states[0]]];
  const said = / (at|in|near) (?!the )[A-Z]/.test(f.over); // "the Cooper River at Charleston"
  const at = f.at ? ` ${f.at}`
    : / between |the Florida Keys|New York Harbor/.test(f.over) || f.over.endsWith(`, ${state}`) ? ''
    : f.states.length > 1 ? `${said ? ',' : ''} between ${f.states.slice(0, 2).map((s) => names[s]).join(' and ')}`
    : said || f.over.includes(town) ? `, ${state}`
    : `${f.over.includes(',') ? ',' : ''} ${/County$|Parish$/.test(town) || town === 'New York City' ? 'in' : 'at'} ${town === 'New York City' ? town : `${town}, ${state}`}`;
  return `${cap(f.ref)} crosses ${f.over}${at}.${f.said.connects ? ` ${f.said.connects.text}` : ''}`;
}

/** the time from the first work to the opening: "four years and five months" */
export function buildTime(f: Famous): string | null {
  if (!f.begun || !f.opened) return null;
  const n = (w: string) => { const [y, m] = w.split('-').map(Number); return y * 12 + ((m || 7) - 1); };
  const rough = !/-/.test(f.begun) || !/-/.test(f.opened.when);
  const months = n(f.opened.when) - n(f.begun);
  if (months < 3) return null;
  const [y, m] = [Math.floor(months / 12), months % 12];
  const word = (k: number, w: string) => `${['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'][k] ?? k} ${w}${k === 1 ? '' : 's'}`;
  if (rough) return `about ${word(Math.max(1, Math.round(months / 12)), 'year')}`;
  return [y ? word(y, 'year') : '', m ? word(m, 'month') : ''].filter(Boolean).join(' and ');
}

/** the owner as the inventory files it, for the bridges whose owner says nothing about it on the linked pages; one between two states may have two */
export function ownerFiled(f: Famous, b: BridgeRecord): string | null {
  const l = b.ownerName && f.states.length === 1 ? ownerLabel(b.ownerName, b.state) : null;
  if (!l || /^(Another|Other)/.test(l)) return null;
  const town = f.place.split(', ')[0];
  if (l === 'City') return /City$/.test(town) ? town : `The city of ${town}`;
  return l === 'State highway agency' ? `The state of ${stateNameMap()[b.state]}, through its highway agency` : /^Army/.test(l) ? `The US ${l}` : /toll authority/.test(l) ? `A ${l.toLowerCase()}` : `The ${l.toLowerCase()}`;
}

/** what people type about the bridge, in the order they ask it */
export function famousQuestions(f: Famous, b: BridgeRecord): [string, string][] {
  const out: [string, string][] = f.now ? [[f.now.q, f.now.text]] : [];
  out.push(...f.ask.map((x): [string, string] => [x.q, x.a]));
  if (f.gone) return out;
  const Ref = cap(f.ref);
  const seen = monthYear(b.inspect);
  const note = f.length.note ? `, ${f.length.note}` : '';
  const say = f.said;
  out.push([
    `How long is ${f.ref}?`,
    `${Ref} is ${longBoth(f.length)} long${note}.${f.filedFt ? ` The federal inventory, which measures the structure alone, has ${feet(f.filedFt)}.` : ''}${f.span && f.span.ft < f.length.ft * 0.9 && f.span.ft >= 200 ? ` Its longest span is ${feet(Math.round(f.span.ft))}.` : ''}`,
  ]);
  out.push([`Where is ${f.ref}?`, whereIs(f)]);
  if (f.deck) out.push([`How high is ${f.ref}?`, `The road is ${about(f.deck)}${feet(f.deck.ft)} above ${f.deck.above}. That is ${(f.deck.ft / 305).toFixed(1)} times the height of the Statue of Liberty from the ground to the torch.`]);
  if (f.tower) {
    const list = byHeight('tall');
    const at = list.findIndex((x) => x.slug === f.slug);
    out.push([
      `How tall is ${f.ref}?`,
      `${f.kind === 'stayed' || f.kind === 'suspension' ? 'Its towers rise' : 'It rises'} ${feet(f.tower.ft)} above the ${f.tower.note === 'above the ground' ? 'ground' : 'water'}${f.tower.note && f.tower.note !== 'above the ground' ? ` (${f.tower.note})` : ''}.${at === 0 ? ' No bridge in the United States is taller.' : at === 1 ? ` Only one US bridge is taller, the ${list[0].name}.` : at > 1 ? ` ${['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][at] ?? at} US bridges are taller, the tallest being the ${list[0].name}.` : ''}`,
    ]);
  }
  if (f.aboveText) out.push([`How high above the water is ${f.ref}?`, f.aboveText]);
  else if (f.under) out.push([`How high above the water is ${f.ref}?`, `Ships have ${feet(f.under.ft)} of room under it${f.under.src.url.startsWith('/') ? ', the clearance filed in the federal inventory' : ''}.`]);
  if (f.year) {
    const took = buildTime(f);
    out.push([
      `When was ${f.ref} built, and how old is it?`,
      f.opened
        ? `${f.begun ? `Work began in ${dateText(f.begun).replace(/ \d+,/, '')}. ` : ''}It opened ${/^\d{4}-\d\d-/.test(f.opened.when) ? 'on' : 'in'} ${dateText(f.opened.when)}${f.opened.note ? ` (${f.opened.note})` : ''}${age(f.year)}.${took ? ` Building it took ${took}.` : ''}`
        : `The federal inventory files it as built in ${f.years.length > 1 ? f.years.join(' and ') : f.year}${age(f.year)}.`,
    ]);
  }
  if (say.by) out.push([`Who designed and built ${f.ref}?`, say.by.text]);
  if (say.died) out.push([`How many workers died building ${f.ref}?`, say.died.text]);
  if (say.cost) out.push([`How much did ${f.ref} cost to build?`, say.cost.text]);
  if (say.named) out.push([`Why is it called ${f.ref}?`, say.named.text]);
  if (say.color) out.push([`What color is ${f.ref}?`, say.color.text]);
  if (kindWord(f) !== 'bridge') out.push([`What type of bridge is ${f.ref}?`, `${/^[aeiou]/.test(kindWord(f)) ? 'An' : 'A'} ${kindWord(f)}${f.type || !f.span || f.span.ft < 200 ? '' : f.kind === 'suspension' || f.kind === 'stayed' ? ` with ${feet(Math.round(f.span.ft))} between its towers` : ` with a main span of ${feet(Math.round(f.span.ft))}`}.${!f.type && HOLDS[f.kind] ? ` ${HOLDS[f.kind]}` : ''}`]);
  if (f.toll) out.push([`How much is the toll on ${f.ref}?`, `${f.toll.text}.`]);
  const t = crossing(f);
  if (f.foot) out.push([`Can you walk across ${f.ref}?`, f.foot.text]);
  if (f.foot?.yes && !f.foot.part) out.push([`How long does it take to walk across ${f.ref}?`, `${cap(t.foot)} for the ${longText(f.length)} from end to end, at a normal walking pace of 3 miles an hour. Allow more to stop and look.`]);
  if (!f.now && !(f.why && f.deck) && f.length.ft >= 5280) out.push([`How long does it take to drive across ${f.ref}?`, `${cap(t.car)} at ${t.mph} miles an hour.`]);
  if (f.adt) out.push([`How many cars cross ${f.ref} every day?`, `About ${formatNumber(f.adt.n)}${f.adt.total ? `, worked out from the yearly count: ${f.adt.total}` : f.adt.year ? `, from a ${f.adt.year} count` : ''}.${f.records.length > 1 && f.adt.src.url.startsWith('/') ? ' That is the busiest of its records in the inventory, which counts some bridges deck by deck.' : ''}`]);
  const filed = ownerFiled(f, b);
  if (say.owner || filed) out.push([`Who owns ${f.ref}?`, say.owner?.text ?? `${filed}. That is the owner on file in the federal inventory.`]);
  if (!f.keep && b.lowestRating != null) {
    out.push([
      `Is ${f.ref} safe?`,
      `At its last inspection on file${seen ? `, in ${seen}` : ''}, it was rated ${b.conditionCategory}: the lowest score among its main parts was ${b.lowestRating} of 9 (${RATING_MEANS[b.lowestRating]}). ${STATUS[b.status] ? `The inventory files it as ${STATUS[b.status]}.` : ''} A bridge that cannot carry legal loads must be posted or closed.`,
    ]);
  }
  return out;
}

/** bridges of about its size, longest first, for the comparison drawing */
export function besideIt(f: Famous, n = 9): Famous[] {
  const all = allFamous().filter((x) => !x.gone || x.slug === f.slug).sort((a, b) => b.length.ft - a.length.ft);
  const at = all.findIndex((x) => x.slug === f.slug);
  const from = Math.max(0, Math.min(at - Math.floor(n / 2), all.length - n));
  return all.slice(from, from + n);
}
