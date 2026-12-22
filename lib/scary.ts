import 'server-only';
import { allFamous, famousPath, shipRoom, type Famous } from './famous';
import { getRecord } from './records';
import { commonName } from './names';
import { labels } from './labels';
import { stateNameMap } from './data';
import { bridgePath } from './urls';

// Bridges over water by what makes a drive across feel frightening: how high the road runs, how long
// it stays out there, how few lanes there are and how narrow. Heights and lengths come from the
// bridge's own page (owner or inventory), lanes and the width between the curbs from the inventory
// (items 28A and 51, both decks and both directions together where one record covers them).

export interface Scary {
  key: string;
  name: string;
  href: string;
  where: string;
  over: string;
  /** feet under the main span */
  ft: number;
  miles: number;
  /** lanes of the narrower span, and feet of road for each */
  lanes: number;
  lane: number;
  points: { all: number; high: number; long: number; few: number; narrow: number };
  rating: number | null;
  cond: 'good' | 'fair' | 'poor' | null;
  /** the filed detour, miles; null where the other span of a pair is the way around */
  around: number | null;
  famous: Famous | null;
}

/** what each measure can add, with the value that earns it all and the one that earns nothing */
export const MARKS = {
  high: { max: 40, full: 200, none: 0 },
  long: { max: 30, full: 4, none: 0 },
  few: { max: 15, full: 2, none: 8 },
  narrow: { max: 15, full: 10, none: 16 },
} as const;
const mark = (k: keyof typeof MARKS, v: number) => MARKS[k].max * Math.min(1, Math.max(0, (v - MARKS[k].none) / (MARKS[k].full - MARKS[k].none)));

/** its filed 20 feet are one side of a road split by the cables */
const DOUBTFUL = new Set(['penobscot-narrows-bridge']);

let list: { rows: Scary[]; missing: Famous[] } | null = null;

export function scaryBridges(): { rows: Scary[]; missing: Famous[] } {
  if (list) return list;
  const names = stateNameMap();
  const rows: Scary[] = [];
  const missing: Famous[] = [];
  const add = (p: Omit<Scary, 'points' | 'lane' | 'lanes' | 'rating' | 'cond' | 'around'>, ids: string[]) => {
    const recs = ids.map((i) => getRecord(i)).filter((r) => !!r);
    const long = Math.max(0, ...recs.map((r) => r!.lengthFt ?? 0));
    const roads = recs
      .filter((r) => (r!.lengthFt ?? 0) >= long / 2 && r!.roadwayWidthM && r!.lanesOn)
      .map((r) => ({ lane: (r!.roadwayWidthM! * 3.28084) / r!.lanesOn!, lanes: r!.lanesOn! }))
      .filter((r) => r.lane >= 9 && r.lane <= 40)
      .sort((a, b) => a.lanes - b.lanes || a.lane - b.lane);
    if (!roads.length) return false;
    const { lane, lanes } = roads[0];
    const pts = { high: mark('high', p.ft), long: mark('long', p.miles), few: mark('few', lanes), narrow: mark('narrow', lane) };
    const rated = recs.filter((r) => r!.lowestRating != null).sort((a, b) => a!.lowestRating! - b!.lowestRating!)[0];
    const way = Math.min(...recs.map((r) => r!.detourKm ?? 0));
    rows.push({
      ...p, lanes, lane: Math.round(lane * 10) / 10, points: { all: pts.high + pts.long + pts.few + pts.narrow, ...pts },
      rating: rated?.lowestRating ?? null, cond: (rated?.conditionCategory as Scary['cond']) ?? null, around: way >= 16 && way < 199 ? Math.round(way * 0.621371) : null,
    });
    return true;
  };
  for (const f of allFamous()) {
    if (f.gone || f.deck || !f.ids.length) continue; // a canyon crossing is on the page of the highest bridges
    const ok = f.under && !DOUBTFUL.has(f.slug) && add({ key: f.slug, name: f.call, href: famousPath(f), where: f.states.map((s) => names[s] ?? s).join(' and '), over: f.over, ft: f.under.ft, miles: f.length.ft / 5280, famous: f }, f.records.map((r) => r.id));
    if (!ok) missing.push(f);
  }
  // four more big spans whose clearance was checked for the list of the most room for ships
  for (const x of shipRoom()) {
    const r = x.slug ? null : getRecord(x.id);
    if (!r) continue;
    add({ key: x.id, name: commonName(x.id) ?? x.name, href: bridgePath(x.id), where: x.states.split('–').map((s) => names[s] ?? s).join(' and '), over: labels(x.id, r.facilityCarried, r.featuresIntersected).over, ft: x.ft, miles: (r.lengthFt ?? 0) / 5280, famous: null }, [x.id]);
  }
  rows.sort((a, b) => b.points.all - a.points.all);
  return (list = { rows, missing });
}
