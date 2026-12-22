import { readFileSync } from 'fs';
import { join } from 'path';
import { roadName, crossingName } from './nbi-names';

// Road and crossing of a record as the pages print them. The filed text is spelled out by
// lib/nbi-names.ts; data/curated/record-text.json holds the few prominent records whose text is
// too cut-down for rules ("IH35E IH635 N E DC").
let text: Record<string, { road?: string; over?: string }> | null = null;
let rivers: Record<string, [string, number]> | null = null;

/** the big river a record crosses (data/meta/river-of.json), for the records that file it as
 *  "MISS R; RR; STRS" or name only the street below */
function bigRiver(id: string): string | null {
  if (!rivers) {
    try {
      rivers = JSON.parse(readFileSync(join(process.cwd(), 'data', 'meta', 'river-of.json'), 'utf-8'));
    } catch {
      rivers = {};
    }
  }
  const key = rivers![id]?.[0];
  return key ? `${key[0].toUpperCase()}${key.slice(1)} River` : null;
}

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
  // Tennessee files the federal-aid number as the road and the state route in the bridge number
  const tn = st === 'TN' && /^FA[PSU] /.test(road ?? '') ? id.match(/^TN-\d{2}SR(\d{3})\d{4}$/) : null;
  if (tn) road = `SR ${Number(tn[1])}`;
  const over = o?.over ?? both(crossingName(crossing, st));
  const river = bigRiver(id);
  return { road: o?.road ?? both(roadName(road, st)), over: river && !over.includes(river) ? river : over };
}

/** "I-95 northbound & southbound" says nothing more than "I-95" */
const both = (t: string) => t.replace(/ (?:north|east)bound ?(?:&|and|\/|-|,)? ?(?:south|west)bound\b/g, '');

/** "Ryerson Road over Cedar Creek" */
export function label(id: string, road: string | null, crossing: string | null): string {
  const l = labels(id, road, crossing);
  return l.over ? `${l.road} over ${l.over}` : l.road;
}

const SAID = new Set('UPRR CSX BNSF MBTA DART HOV MTA PATH LIRR SEPTA BART NASA JFK FDR MLK BIA NE NW SE SW US SR SH FM RM CR PR CTH STH USH CSAH MSAS WIS WYO II III IV AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));
const SHORT = new Set('a of to at on in by st mt ft dr jr sr la el le de du al ox no'.split(' '));

/** true when filed text reads as words: "Allegheny River", not "Mon R I376 0837 2 Av Arl" */
export function readable(t: string): boolean {
  return t
    .split(/[\s,/–-]+/)
    .filter(Boolean)
    .every((w, i, all) => {
      const b = w.replace(/^[("']+|[)"'.,;]+$/g, '');
      if (!b || b === '&' || SAID.has(b)) return true;
      if (/^(St|Mt|Ft)$/.test(b)) return i < all.length - 1; // "St. Joseph River", not a street
      if (/^\d{1,3}(st|nd|rd|th)$/.test(b)) return true;
      if (/\d/.test(b)) return /^[A-Z]{0,2}\d{1,4}[A-Z]?$/.test(b) && !/^0/.test(b);
      if (/^[A-Z]$/.test(b)) return true; // an initial
      if (/^[A-Z.]{2,}$/.test(b) || !/^[\p{L}'’.]+$/u.test(b)) return false;
      return /[aeiouyáéíóú]/i.test(b) && (b.length > 2 || SHORT.has(b.toLowerCase()));
    });
}

/** the line under a bridge's name: its road and crossing as filed, or only the part that reads as words */
export function underName(name: string, road: string, over: string): string {
  const bare = (t: string) => t.toLowerCase().replace(/\b(the|bridge|memorial|street|st|avenue|ave|\.)\b/g, '').replace(/[^a-z0-9]/g, '');
  // "OR 99W, (Steel Bridge)" under "Steel Bridge" is OR 99W
  const parts = road.split(', ');
  if (parts.length > 1) road = parts.filter((p) => !bare(p) || !bare(name).includes(bare(p))).join(', ') || road;
  // "Liberty Bridge" carries "Liberty Bridge"; New York's 900 numbers stand on no sign
  const same = (!!bare(road) && bare(name).includes(bare(road))) || /^Route 9\d\d[A-Z]?$/.test(road);
  const first = over.split(', ').filter(readable).slice(0, 2).join(', ');
  if (!first) return !same && readable(road) ? road : '';
  if (name.includes(` over ${over}`)) return '';
  return same || !readable(road) ? `over ${first}` : `${road} over ${first}`;
}
