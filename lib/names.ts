import { readFileSync } from 'fs';
import path from 'path';

// Common names of well-known bridges, by NBI record id, from the curated files
// (longest crossings, longest spans, historic names). The inventory itself carries
// only the road and the feature crossed.
let cache: Map<string, string> | null = null;

function load(): Map<string, string> {
  if (cache) return cache;
  const m = new Map<string, string>();
  const read = (f: string) => {
    try {
      return JSON.parse(readFileSync(path.join(process.cwd(), 'data', 'curated', f), 'utf8'));
    } catch {
      return null;
    }
  };
  for (const f of ['longest-crossings.json', 'longest-spans.json']) {
    for (const c of read(f)?.crossings ?? []) {
      for (const id of [...(c.ids ?? []), ...(c.sectionIds ?? [])]) if (!m.has(id)) m.set(id, c.name);
    }
  }
  for (const [id, name] of Object.entries((read('historic-names.json')?.names ?? {}) as Record<string, string>)) {
    if (!m.has(id)) m.set(id, name);
  }
  cache = m;
  return m;
}

export function commonName(id: string): string | null {
  return load().get(id) ?? null;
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
