import type { Kind } from '@/components/look/BridgeElevation';

// Two bridges measured against each other, in sentences. Runs on the server for the page's text and
// in the browser when the reader picks another pair, so that both say the same.

export interface Side {
  slug: string;
  name: string;
  /** in a sentence: "the Golden Gate Bridge" */
  ref: string;
  place: string;
  kind: Kind;
  /** end to end, ft */
  ft: number;
  /** its owner gives the length in miles, to one decimal */
  miles: boolean;
  lengthNote: string | null;
  span: number | null;
  /** towers above the water, ft */
  tower: number | null;
  towerNote: string | null;
  /** road above a river or canyon floor, ft */
  deck: number | null;
  /** "about", "more than" */
  deckNote: string | null;
  above: string | null;
  /** room for ships, ft */
  under: number | null;
  /** null where it was built in stages, or stood elsewhere before */
  year: number | null;
  /** its years where one does not say it: "built 1982, 2007 and 2009" */
  built: string | null;
  /** the year it opened, not the year built as filed */
  opened: boolean;
  adt: number | null;
  adtYear: number | null;
  foot: 'yes' | 'part' | 'no' | null;
  /** the inventory holds it in parts: its towers stand on another part than its longest span */
  parts: boolean;
  /** it lies on pontoons */
  floats: boolean;
}

const MILE = 5280;
const n = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 1 });
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const feet = (v: number) => `${n(v)} feet`;
const mi = (v: number) => `${n(Math.round((v / MILE) * 10) / 10)} miles`;
const at = (note: string | null) => (note ? `${note} ` : '');

/** both lengths in one unit: miles when both are long, or when an owner gives no feet */
export function lengths(a: Side, b: Side): [string, string] {
  const long = (Math.min(a.ft, b.ft) >= MILE && Math.max(a.ft, b.ft) >= 5 * MILE) || ((a.miles || b.miles) && Math.min(a.ft, b.ft) >= MILE);
  const say = (s: Side) => (long || s.miles ? mi(s.ft) : feet(s.ft));
  return [say(a), say(b)];
}

/** "8,981 feet against 6,016", the unit said once when both share it */
function against([l, s]: [string, string]): string {
  const unit = l.split(' ').pop()!;
  return `${l} against ${s.endsWith(` ${unit}`) ? s.slice(0, -unit.length - 1) : s}`;
}

const WORD: Record<number, string> = { 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine' };
/** 1.49 → "1.5 times", 2.03 → "twice" */
export function times(r: number): string {
  if (r >= 9.5) return `${n(Math.round(r))} times`;
  const w = Math.round(r * 10) / 10;
  return w === 2 ? 'twice' : WORD[w] ? `${WORD[w]} times` : `${n(w)} times`;
}

/** the longer first */
const order = (a: Side, b: Side, f: (s: Side) => number): [Side, Side] => (f(a) >= f(b) ? [a, b] : [b, a]);

/** one sentence, said in full or with "its" when the bridge before was the same one */
interface Said {
  who: Side | null;
  full: string;
  its: string;
  /** it ends on the other bridge's name: no "it" after it */
  turns?: boolean;
}
const both = (text: string): Said => ({ who: null, full: text, its: text });

function lengthSaid(a: Side, b: Side): Said {
  const [l, s] = order(a, b, (x) => x.ft);
  const [tl, ts] = lengths(l, s);
  const r = l.ft / s.ft;
  if (tl === ts) return both(`${cap(a.ref)} and ${b.ref} are both ${tl} long.`);
  if (r < 1.25) {
    const d = l.ft - s.ft;
    const by = l.miles || s.miles || d >= MILE ? '' : ` by ${feet(d)}`;
    return { who: l, full: `${cap(l.ref)} is longer${by}: ${against([tl, ts])}.`, its: `End to end it is longer${by}: ${against([tl, ts])}.` };
  }
  return { who: l, full: `${cap(l.ref)} is ${times(r)} as long as ${s.ref}: ${against([tl, ts])}.`, its: `End to end it is ${times(r)} as long: ${against([tl, ts])}.` };
}

function heightSaid(a: Side, b: Side): Said | null {
  if (a.tower && b.tower && !a.parts && !b.parts) {
    const [t, s] = order(a, b, (x) => x.tower!);
    if (t.tower === s.tower) return both(`Both rise ${feet(t.tower!)}.`);
    const r = t.tower! / s.tower!;
    const rest = r < 1.25
      ? `are ${feet(Math.round((t.tower! - s.tower!) * 10) / 10)} taller: ${n(t.tower!)} against ${n(s.tower!)}.`
      : `are ${times(r)} as tall: ${feet(t.tower!)} against ${n(s.tower!)}.`;
    return { who: t, full: `The towers of ${t.ref} ${rest}`, its: `Its towers ${rest}` };
  }
  if (a.deck && b.deck) {
    const [h, l] = order(a, b, (x) => x.deck!);
    const rest = `${at(h.deckNote)}${feet(h.deck!)} above ${h.above}, against ${at(l.deckNote)}${n(l.deck!)} on ${l.ref}.`;
    return { who: h, full: `The road runs higher on ${h.ref}: ${rest}`, its: `Its road runs higher: ${rest}`, turns: true };
  }
  const [d, t] = a.deck ? [a, b] : [b, a];
  if (d.deck && t.tower && !t.parts) {
    const rest = `runs ${at(d.deckNote)}${feet(d.deck)} above ${d.above}, ${d.deck > t.tower ? 'higher than' : 'lower than'} the tops of the towers of ${t.ref} at ${feet(t.tower)}.`;
    return { who: d, full: `The road of ${d.ref} ${rest}`, its: `Its road ${rest}`, turns: true };
  }
  if (a.under && b.under) {
    const [h, l] = order(a, b, (x) => x.under!);
    if (h.under === l.under) return both(`Both leave ${feet(h.under!)} for ships.`);
    return { who: h, full: `Ships have ${feet(h.under!)} of room under ${h.ref} and ${n(l.under!)} under ${l.ref}.`, its: `Ships have ${feet(h.under!)} of room under it and ${n(l.under!)} under ${l.ref}.`, turns: true };
  }
  if (d.deck && t.under) {
    const rest = `runs ${at(d.deckNote)}${feet(d.deck)} above ${d.above}; under ${t.ref} there are ${feet(t.under)} for ships.`;
    return { who: d, full: `The road of ${d.ref} ${rest}`, its: `Its road ${rest}`, turns: true };
  }
  return null;
}

function spanSaid(a: Side, b: Side): Said | null {
  if (!a.span || !b.span) return null;
  const [l, s] = order(a, b, (x) => x.span!);
  if (l.span === s.span) return both(`Both have a main span of ${feet(l.span!)}.`);
  const r = l.span! / s.span!;
  const rest = r < 1.25
    ? `is ${feet(Math.round((l.span! - s.span!) * 10) / 10)} longer: ${n(l.span!)} against ${n(s.span!)}.`
    : `is ${times(r)} as long: ${feet(l.span!)} against ${n(s.span!)}.`;
  return { who: l, full: `The main span of ${l.ref} ${rest}`, its: `Its main span ${rest}` };
}

function ageSaid(a: Side, b: Side): Said | null {
  if (!a.year || !b.year) return null;
  if (a.year === b.year) return both(`Both date from ${a.year}.`);
  const [y, o] = order(a, b, (x) => x.year!);
  const d = y.year! - o.year!;
  const rest = `is ${d} ${d === 1 ? 'year' : 'years'} older: ${o.year} against ${y.year}.`;
  return { who: o, full: `${cap(o.ref)} ${rest}`, its: `It ${rest}` };
}

export type Say = 'length' | 'height' | 'span' | 'age';
const SAID: Record<Say, (a: Side, b: Side) => Said | null> = { length: lengthSaid, height: heightSaid, span: spanSaid, age: ageSaid };

/** the two bridges in sentences; what a reader wants to hear first unless told otherwise */
export function compare(a: Side, b: Side, say: Say[] = ['length', 'height', 'span']): string {
  const out: string[] = [];
  let last: Side | null = null;
  for (const k of say) {
    const x = SAID[k](a, b);
    if (!x) continue;
    out.push(x.who && x.who === last ? x.its : x.full);
    last = x.turns ? null : x.who;
  }
  return out.join(' ');
}

/** is a the bigger one: "Yes, by every measure." or measure by measure */
export function bigger(a: Side, b: Side): string {
  const by: [string, number][] = [['height', a.tower && b.tower ? a.tower - b.tower : 0], ['span', a.span && b.span ? a.span - b.span : 0], ['length', a.ft - b.ft]];
  const list = (l: string[]) => l.join(' and ');
  const [yes, no] = [by.filter(([, d]) => d > 0).map(([k]) => k), by.filter(([, d]) => d < 0).map(([k]) => k)];
  if (!no.length) return 'Yes, by every measure.';
  if (!yes.length) return 'No, by no measure.';
  return `By ${list(yes)}, yes; by ${list(no)}, no.`;
}

export interface Line {
  label: string;
  a: string;
  b: string;
  /** what separates them, said from the side of the greater */
  diff: string;
}

/** the table under the drawing */
export function lines(a: Side, b: Side): Line[] {
  const none = 'not on file';
  const gap = (x: number | null, y: number | null, unit = ' ft') => (x == null || y == null ? '—' : x === y ? 'the same' : `${n(Math.round(Math.abs(x - y) * 10) / 10)}${unit}`);
  const len = (s: Side) => (s.miles ? mi(s.ft) : s.ft >= MILE ? `${n(s.ft)} ft (${mi(s.ft)})` : `${n(s.ft)} ft`);
  const out: Line[] = [
    { label: 'Length', a: len(a), b: len(b), diff: a.miles || b.miles ? mi(Math.abs(a.ft - b.ft)).replace(/^0 miles$/, 'the same') : gap(a.ft, b.ft) },
    { label: 'Main span', a: a.span ? `${n(a.span)} ft` : none, b: b.span ? `${n(b.span)} ft` : none, diff: gap(a.span, b.span) },
  ];
  if (a.tower || b.tower) {
    const t = (s: Side) => (s.tower ? `${n(s.tower)} ft${s.towerNote ? `, ${s.towerNote}` : ''}` : /^(suspension|stayed|trussThru)$/.test(s.kind) ? none : 'no towers');
    out.push({ label: 'Top of the towers', a: t(a), b: t(b), diff: gap(a.tower, b.tower) });
  }
  if (a.deck || b.deck) {
    const t = (s: Side) => (s.deck ? `${at(s.deckNote)}${n(s.deck)} ft above ${s.above}` : s.under ? `${n(s.under)} ft for ships` : none);
    out.push({ label: 'Height of the road', a: t(a), b: t(b), diff: a.deck && b.deck ? gap(a.deck, b.deck) : '—' });
  } else if (a.under || b.under) out.push({ label: 'Room for ships', a: a.under ? `${n(a.under)} ft` : none, b: b.under ? `${n(b.under)} ft` : none, diff: gap(a.under, b.under) });
  const y = (s: Side) => (s.year ? `${s.opened ? 'opened' : 'built'} ${s.year}` : s.built ?? none);
  out.push({ label: 'Age', a: y(a), b: y(b), diff: a.year && b.year ? gap(a.year, b.year, Math.abs(a.year - b.year) === 1 ? ' year' : ' years') : '—' });
  if (a.adt || b.adt) out.push({ label: 'Vehicles a day', a: a.adt ? `${n(a.adt)}${a.adtYear ? ` (${a.adtYear})` : ''}` : none, b: b.adt ? `${n(b.adt)}${b.adtYear ? ` (${b.adtYear})` : ''}` : none, diff: gap(a.adt, b.adt, '') });
  if (a.foot || b.foot) {
    const w = (s: Side) => (s.foot === 'yes' ? `yes, about ${Math.round(s.ft / 264)} minutes` : s.foot === 'part' ? 'part of the way' : s.foot === 'no' ? 'no' : 'see its page');
    out.push({ label: 'On foot', a: w(a), b: w(b), diff: '—' });
  }
  return out;
}
