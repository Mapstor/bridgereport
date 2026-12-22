import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { crossing, type Raw } from './state-lists';
import { allFamous, famousOf, famousPath, type Famous } from './famous';
import { coveredRecord } from './covered';
import { typePath } from './bridge-types';
import { bridgePath } from './urls';
import { hasBridgePage } from './pages';

// The bridges a state is known for: the famous ones first, then by how widely each is written
// about, its listing on the National Register, length and traffic (scripts/build_near.py).

export interface KnownBridge {
  no: number;
  key: string;
  name: string;
  /** road and crossing, under the name */
  under: string;
  where: string | null;
  built: string;
  lengthFt: number | null;
  /** "Suspension", "Truss", "Drawbridge" */
  type: string;
  typeHref: string | null;
  href: string | null;
  lat: number | null;
  lon: number | null;
  famous: Famous | null;
  weight: number;
}

const TYPES: [RegExp, string][] = [
  [/^Suspension/, 'Suspension'],
  [/^Cable/, 'Cable-stayed'],
  [/^Arch/, 'Arch'],
  [/^Truss/, 'Truss'],
  [/Bascule/, 'Drawbridge'],
  [/Lift/, 'Lift bridge'],
  [/Swing/, 'Swing bridge'],
  [/Stringer|Slab|Beam|Girder|Orthotropic/, 'Beam'],
  [/^Frame/, 'Frame'],
];
const typeWord = (design: string | null) => TYPES.find(([re]) => re.test(design ?? ''))?.[1] ?? '';

let file: Record<string, [number, Raw][]> | null = null;
const cache = new Map<string, KnownBridge[]>();

export function bestKnown(state: string): KnownBridge[] {
  const st = state.toUpperCase();
  const have = cache.get(st);
  if (have) return have;
  file ??= JSON.parse(readFileSync(join(process.cwd(), 'data', 'near', 'by-state.json'), 'utf-8')) as Record<string, [number, Raw][]>;
  const fames = allFamous();
  const out: Omit<KnownBridge, 'no'>[] = [];
  const slugs = new Set<string>();
  for (const [weight, raw] of file[st] ?? []) {
    const c = crossing(raw);
    const f = c.ids.map((i) => famousOf(i)).find(Boolean) ?? null;
    if (f && slugs.has(f.slug)) continue; // the Bay Bridge is filed as two
    if (f) slugs.add(f.slug);
    const covered = c.ids.some((i) => coveredRecord(i));
    const design = f?.design ?? c.design;
    out.push({
      key: c.id,
      name: f ? f.name : c.title.replace(/ \(collapsed.*\)$/, ''),
      under: f?.gone ? `collapsed in ${c.title.match(/collapsed (\w+ \d{4})/)?.[1] ?? 'March 2024'}` : f && !c.under ? `over ${f.over}` : c.under,
      where: c.where,
      built: f?.year ? String(f.year) : c.built,
      lengthFt: f ? f.length.ft : c.lengthFt || null,
      type: covered ? 'Covered' : typeWord(design),
      typeHref: covered ? '/covered-bridges' : typeWord(design) && !/^Frame/.test(design ?? '') ? typePath(design) : null,
      href: f ? famousPath(f) : hasBridgePage(c.id) ? bridgePath(c.id) : null,
      lat: f?.lat ?? c.lat,
      lon: f?.lon ?? c.lon,
      famous: f,
      weight,
    });
  }
  // the ones the federal inventory does not hold: Royal Gorge, Ambassador, Gordie Howe
  for (const f of fames) {
    if (!f.states.includes(st) || slugs.has(f.slug)) continue;
    out.push({
      key: f.slug, name: f.name, under: `over ${f.over.split(' between ')[0].split(', ')[0]}`, where: f.place.split(', ').length > 1 ? f.place.split(', ')[0] : null, built: String(f.year ?? '—'), lengthFt: f.length.ft,
      type: typeWord(f.design), typeHref: typePath(f.design), href: famousPath(f), lat: f.lat, lon: f.lon, famous: f, weight: 20,
    });
  }
  const place = (b: { famous: Famous | null }) => (b.famous ? fames.indexOf(b.famous) : fames.length);
  const l = out.sort((a, b) => place(a) - place(b) || b.weight - a.weight).map((b, i) => ({ ...b, no: i + 1 }));
  cache.set(st, l);
  return l;
}

/** what people call the famous ones in a title */
const CALLED: Record<string, string> = {
  'san-francisco-oakland-bay-bridge': 'Bay Bridge', 'zakim-bridge': 'Zakim Bridge', 'arthur-ravenel-jr-bridge': 'Ravenel Bridge', 'roebling-suspension-bridge': 'Roebling Bridge',
  'benjamin-franklin-bridge': 'Ben Franklin Bridge', 'verrazzano-narrows-bridge': 'Verrazzano', 'robert-f-kennedy-bridge': 'RFK Bridge', 'talmadge-memorial-bridge': 'Talmadge Bridge',
  'newport-bridge': 'Newport Bridge', 'mario-cuomo-bridge': 'Tappan Zee Bridge', 'hoover-dam-bridge': 'Hoover Dam Bridge',
};
export const calledInTitle = (name: string, f: Famous | null) => ((f && CALLED[f.slug]) ?? f?.call ?? name).replace(/^the /i, '').replace(/ \(.*\)$/, '').replace(/, .*$/, '');
/** "Mackinac Bridge" → "Mackinac" beside others; short names keep the word */
export const shortInTitle = (t: string) => (t.length < 12 ? t : t.replace(/ Bridge$/, ''));
