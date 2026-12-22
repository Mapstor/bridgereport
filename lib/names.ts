import { readFileSync } from 'fs';
import path from 'path';

// Names of bridges by NBI record id. The inventory itself carries only the road and the feature
// crossed. Curated files win (longest crossings, longest spans, historic names, known bridges tied
// by hand); then data/meta/bridge-names.json, matched from Wikidata and the USGS place-name file
// by scripts/build_names.py.
export interface NameInfo {
  name: string;
  /** c: curated by hand, w: Wikidata, g: USGS Geographic Names Information System */
  source: 'c' | 'w' | 'g';
  /** Wikidata item */
  q?: string;
  /** English Wikipedia article title */
  wiki?: string;
}

// "David McCullough (16th Street) Bridge" and "David McCullough Bridge" are one name
const plain = (n: string) => n.replace(/ \([^)]*\)/g, '').replace(/s$/, '');

let cache: { byId: Map<string, NameInfo>; byName: Map<string, string[]>; anywhere: Map<string, string[]> } | null = null;

function load() {
  if (cache) return cache;
  const byId = new Map<string, NameInfo>();
  const read = (...f: string[]) => {
    try {
      return JSON.parse(readFileSync(path.join(process.cwd(), 'data', ...f), 'utf8'));
    } catch {
      return null;
    }
  };
  const matched = (read('meta', 'bridge-names.json') ?? {}) as Record<string, { n: string; s: 'w' | 'g'; q?: string; w?: string }>;
  const none = new Set<string>(); // records whose match was wrong: an empty name in known-bridges.json
  const curate = (id: string, name: string) => {
    if (!name) none.add(id);
    else if (!byId.has(id)) byId.set(id, { name, source: 'c', ...(matched[id] && plain(matched[id].n) === plain(name) ? { q: matched[id].q, wiki: matched[id].w } : {}) });
  };
  for (const f of ['longest-crossings.json', 'longest-spans.json']) {
    for (const c of read('curated', f)?.crossings ?? []) for (const id of [...(c.ids ?? []), ...(c.sectionIds ?? [])]) curate(id, c.name);
  }
  for (const f of ['historic-names.json', 'known-bridges.json']) {
    for (const [id, name] of Object.entries((read('curated', f)?.names ?? {}) as Record<string, string>)) curate(id, name);
  }
  // Wikidata's label can end in a small letter: "4th Street bridge"
  for (const [id, v] of Object.entries(matched)) if (!byId.has(id) && !none.has(id)) byId.set(id, { name: v.n.replace(/ bridge$/, ' Bridge'), source: v.s, q: v.q, wiki: v.w });
  const [byName, anywhere] = [new Map<string, string[]>(), new Map<string, string[]>()];
  for (const [id, v] of byId) {
    const k = `${id.slice(0, 2)}|${v.name}`;
    byName.set(k, [...(byName.get(k) ?? []), id]);
    anywhere.set(plain(v.name), [...(anywhere.get(plain(v.name)) ?? []), id]);
  }
  cache = { byId, byName, anywhere };
  return cache;
}

let shared: Set<string> | null = null;
/** "Veterans Memorial Bridge": more than one bridge in the country goes by the name */
export function sharedName(name: string): boolean {
  if (!shared) {
    try {
      shared = new Set(JSON.parse(readFileSync(path.join(process.cwd(), 'data', 'meta', 'shared-names.json'), 'utf8')) as string[]);
    } catch {
      shared = new Set();
    }
  }
  return shared.has(name);
}

/** every record with a name of its own */
export const allNames = (): Map<string, NameInfo> => load().byId;

export function nameInfo(id: string): NameInfo | null {
  return load().byId.get(id) ?? null;
}

export function commonName(id: string): string | null {
  return nameInfo(id)?.name ?? null;
}

/** other records in the same state that carry the same name (parallel spans, sections; may include namesakes elsewhere in the state) */
export function sameName(id: string): string[] {
  const n = nameInfo(id);
  return n ? (load().byName.get(`${id.slice(0, 2)}|${n.name}`) ?? []).filter((x) => x !== id) : [];
}

/** records of other states with the same name: the same bridge where it crosses the line, namesakes elsewhere */
export function sameNameAcross(id: string): string[] {
  const n = nameInfo(id);
  return n ? (load().anywhere.get(plain(n.name)) ?? []).filter((x) => x.slice(0, 2) !== id.slice(0, 2)) : [];
}

// Coding Guide design names (item 43B) as they read in a sentence
const DESIGN: Record<string, string> = {
  Slab: 'slab',
  'Stringer/Multi-beam or Girder': 'girder',
  'Girder and Floorbeam': 'girder-and-floorbeam',
  'Tee Beam': 'tee-beam',
  'Box Beam - Multiple': 'multiple box beam',
  'Box Beam - Single/Spread': 'box beam',
  Frame: 'frame',
  Orthotropic: 'orthotropic',
  'Truss - Deck': 'deck truss',
  'Truss - Thru': 'through truss',
  'Arch - Deck': 'deck arch',
  'Arch - Thru': 'through arch',
  Suspension: 'suspension',
  'Cable-Stayed': 'cable-stayed',
  'Movable - Lift': 'lift',
  'Movable - Bascule': 'bascule',
  'Movable - Swing': 'swing',
  Tunnel: 'tunnel',
  Culvert: 'culvert',
  'Mixed Types': 'mixed-design',
  'Segmental Box Girder': 'segmental box girder',
  'Channel Beam': 'channel beam',
};

export function designPhrase(designTypeName?: string | null): string {
  if (!designTypeName) return '';
  return DESIGN[designTypeName] ?? (/^other$/i.test(designTypeName) ? '' : designTypeName.toLowerCase());
}
