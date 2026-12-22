import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { commonName } from './names';
import { famousOf } from './famous';
import { getRecord } from './records';
import { openedYears } from './state-lists';
import { bridgePath } from './urls';
import type { City } from './cities';

// Which bridge goes where, for the cities people ask that about: data/curated/city-ways.json names
// the places and the records; what a bridge is called, when it opened and its page come from there.

export interface WayBridge {
  name: string;
  year: number | null;
  /** its page; null for a record without one */
  href: string | null;
}
export interface Way {
  /** "Manhattan – Brooklyn", or "Over the Ship Canal, from west to east" */
  way: string;
  /** the water between the two */
  over: string;
  bridges: WayBridge[];
  /** the question people type that this row answers */
  ask: string | null;
}
export interface Ways {
  title: string;
  lede: string;
  rows: Way[];
}

interface File {
  tables: Record<string, { title: string; lede: string; rows: [string, string, string[], string | null][] }>;
  cities: Record<string, string>;
  lead: Record<string, string[]>;
}
let file: File | null = null;
const read = (): File => (file ??= JSON.parse(readFileSync(join(process.cwd(), 'data', 'curated', 'city-ways.json'), 'utf-8')) as File);

/** the bridges a city is known for, where the count of articles puts others first */
export const leadOf = (c: City): string[] => read().lead[`${c.state}-${c.fips}`] ?? [];

export function waysOf(c: City): Ways | null {
  const f = read();
  const t = f.tables[f.cities[`${c.state}-${c.fips}`]];
  if (!t) return null;
  const bridge = (entry: string): WayBridge | null => {
    const [id, label, built] = entry.split('|');
    const fame = famousOf(id);
    const b = getRecord(id);
    const name = label ?? fame?.name ?? commonName(id);
    if (!b && label && built) return { name: label, year: Number(built), href: null };
    if (!b || !name) return null;
    return { name, year: fame?.year ?? openedYears([id], b.yearBuilt ? [b.yearBuilt] : [])[0] ?? null, href: bridgePath(id) };
  };
  const rows = t.rows.map(([way, over, ids, ask]) => ({ way, over, ask, bridges: ids.map(bridge).filter((b): b is WayBridge => !!b) })).filter((r) => r.bridges.length);
  return rows.length ? { title: t.title, lede: t.lede, rows } : null;
}

const the = (n: string) => (/^the |^\S+['’]s /i.test(n) ? n : `the ${n}`);
const list = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);

/** the rows as questions and answers: "Which bridges connect Manhattan and Brooklyn?" */
export function wayQuestions(w: Ways): [string, string][] {
  return w.rows
    .filter((r) => r.ask)
    .map((r) => {
      const names = r.bridges.map((b, i) => `${i ? b.name : the(b.name)}${b.year ? ` (${b.year})` : ''}`);
      // "Over the Allegheny, going upstream from the Point", or said once above the table
      const going = r.way.match(/going ([a-z ]+)$/i)?.[1] ?? (/^Over /.test(r.way) && /going downstream/.test(w.lede) ? 'downstream' : null);
      // the water, unless the question names it: "Which bridges cross the Mississippi at Memphis?"
      const over = r.over && !r.ask!.includes(r.over.replace(/ River$/, '')) ? r.over : '';
      const said = `${going ? `Going ${going}: ` : ''}${list(names)}${over ? `, across ${/^the /i.test(over) ? over.replace(/^The /, 'the ') : /^(Kill|Lake|Lady|San|Old|Tampa|Clearwater)/.test(over) ? over : `the ${over}`}` : ''}.`;
      return [r.ask!, said[0].toUpperCase() + said.slice(1)];
    });
}
