import { readFileSync } from 'fs';
import { join } from 'path';
import { roadName, crossingName } from './nbi-names';

// Road and crossing of a record as the pages print them. The filed text is spelled out by
// lib/nbi-names.ts; data/curated/record-text.json holds the few prominent records whose text is
// too cut-down for rules ("IH35E IH635 N E DC").
let text: Record<string, { road?: string; over?: string }> | null = null;

export function labels(id: string, road: string | null, crossing: string | null): { road: string; over: string } {
  if (!text) {
    try {
      text = JSON.parse(readFileSync(join(process.cwd(), 'data', 'curated', 'record-text.json'), 'utf-8')).records;
    } catch {
      text = {};
    }
  }
  const o = text![id];
  const st = id.slice(0, 2);
  return { road: o?.road ?? both(roadName(road, st)), over: o?.over ?? both(crossingName(crossing, st)) };
}

/** "I-95 northbound & southbound" says nothing more than "I-95" */
const both = (t: string) => t.replace(/ (?:north|east)bound ?(?:&|and|\/|-|,) ?(?:south|west)bound\b/g, '');

/** "Ryerson Road over Cedar Creek" */
export function label(id: string, road: string | null, crossing: string | null): string {
  const l = labels(id, road, crossing);
  return l.over ? `${l.road} over ${l.over}` : l.road;
}
