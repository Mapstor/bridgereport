import { numbersIn, roadsNamedIn, type BridgeRecord } from './records';

// What the inventory's codes mean (FHWA Recording and Coding Guide), in words people use.
// Until 2026-12-22 tolls coded 4 and 5 were shown as "No" and owners coded 72 to 76 as "Unknown".

const OWNER: Record<string, string> = {
  'State Highway Agency': 'State highway agency',
  'County Highway Agency': 'County',
  'Town/Township': 'Town or township',
  'City/Municipal': 'City',
  'State Park/Forest': 'State park or forest agency',
  'Local Park/Forest': 'Local park or forest agency',
  'Other State': 'Another state agency',
  'Other Local': 'Another local agency',
  Private: 'Private owner',
  'State Toll Authority': 'State toll authority',
  'Local Toll Authority': 'Local toll authority',
  'Other Federal': 'Another federal agency',
  Tribal: 'Tribal government',
  'Fish and Wildlife': 'U.S. Fish and Wildlife Service',
  TVA: 'Tennessee Valley Authority',
  'Corps of Engineers': 'Army Corps of Engineers',
  'Air Force': 'U.S. Air Force',
  'Navy and Marine Corps': 'U.S. Navy or Marine Corps',
  Army: 'U.S. Army',
  'Metropolitan Washington Airports': 'Metropolitan Washington airports',
};
/** Louisiana has parishes */
const inState = (text: string, st: string) => (st === 'LA' ? text.replace('County', 'Parish') : text);
/** null where the file does not say */
export const ownerLabel = (name: string, st: string): string | null => (name === 'Unknown' ? null : inState(OWNER[name] ?? name, st));

const BUILT_OF: Record<string, string> = {
  'Prestressed Concrete': 'Prestressed concrete',
  'Wood or Timber': 'Wood',
  'Wood/Timber': 'Wood',
  Masonry: 'Stone or brick',
  'Aluminum/Wrought Iron/Cast Iron': 'Iron or aluminum',
  'Metal (Other)': 'Iron or aluminum',
};
/** item 43A for a count: "Steel Continuous" and "Steel" are both steel */
export const builtOf = (name: string): string => {
  const n = name.replace(/ Continuous$/, '');
  return BUILT_OF[n] ?? n;
};

// iron and aluminum share a code; aluminum came to bridges in the 1930s
const isIron = (b: BridgeRecord) => /aluminum/i.test(b.materialName) && b.yearBuilt != null && b.yearBuilt < 1930;
/** for the record: "Steel, continuous spans" */
export const materialText = (b: BridgeRecord): string | null =>
  /^(other|unknown)/i.test(b.materialName) ? null : `${isIron(b) ? 'Iron' : builtOf(b.materialName)}${/ Continuous$/.test(b.materialName) ? ', continuous spans' : ''}`;
/** in a sentence: "a 120-foot iron through truss bridge" */
export const materialWord = (b: BridgeRecord): string => {
  if (!b.materialName || /^(other|unknown)/i.test(b.materialName)) return '';
  if (/aluminum/i.test(b.materialName)) return isIron(b) ? 'iron' : 'metal';
  return b.materialName.toLowerCase().replace(/ continuous$/, '').replace('wood or timber', 'timber');
};

const DESIGN: Record<string, string> = {
  'Stringer/Multi-beam or Girder': 'Girder (stringer or multi-beam)',
  'Girder and Floorbeam': 'Girder and floorbeam',
  'Tee Beam': 'Tee beam',
  'Box Beam - Multiple': 'Multiple box beams',
  'Box Beam - Single/Spread': 'Single or spread box beams',
  'Truss - Deck': 'Deck truss',
  'Truss - Thru': 'Through truss',
  'Arch - Deck': 'Deck arch',
  'Arch - Thru': 'Through arch',
  'Cable-Stayed': 'Cable-stayed',
  'Movable - Lift': 'Vertical lift',
  'Movable - Bascule': 'Bascule',
  'Movable - Swing': 'Swing',
  'Mixed Types': 'Mixed types',
  'Segmental Box Girder': 'Segmental box girder',
  'Channel Beam': 'Channel beam',
};
/** item 43B for the record and for lists */
export const designText = (name: string | null | undefined): string | null => (!name || /^(other|unknown)$/i.test(name) ? null : (DESIGN[name] ?? name));

/** the longest rows of a state's or city's counts, labelled for a list */
export const ownerRows = (d: Record<string, number>, st: string) => rowsOf(d, (k) => ownerLabel(k, st));
export const materialRows = (d: Record<string, number>) => rowsOf(d, builtOf);
const rowsOf = (d: Record<string, number>, name: (k: string) => string | null) =>
  Object.entries(d)
    .map(([k, value]) => ({ label: name(k) ?? '', value }))
    .filter((r) => r.label)
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

/** Item 20. Ferry docks and a few creek bridges are filed as toll bridges too: nothing is said
 *  where the rest of the record does not fit. */
export function tollText(b: BridgeRecord): string | null {
  if (b.toll === 3) return 'No';
  if (b.toll === 2) return 'On a toll road';
  if (b.toll === 4) return 'On a toll segment of an Interstate';
  if (b.toll !== 1) return null;
  const what = `${b.facilityCarried} ${b.featuresIntersected} ${b.location}`;
  const fits = ['26', '27', '31', '32'].includes(b.owner) || (b.lengthFt ?? 0) >= 1000 || /rio grande/i.test(what);
  return fits && !/ferry|puget s/i.test(what) ? 'Toll bridge' : null;
}

// one- and two-digit Interstates of the mainland; three-digit ones end in the number of theirs (I-238 in California does not)
const MAINLAND = new Set([2, 4, 5, 8, 10, 11, 12, 14, 15, 16, 17, 19, 20, 22, 24, 25, 26, 27, 29, 30, 35, 37, 39, 40, 41, 42, 43, 44, 45, 49, 55, 57, 59, 64, 65, 66, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 93, 94, 95, 96, 97, 99]);
const isInterstate = (n: number) => n > 0 && n < 1000 && (n === 238 || MAINLAND.has(n % 100));
const isUs = (n: number) => n > 0 && n <= 830;

/** Items 5B and 5D. States fill the number in their own ways: West Virginia files I-77 as 77 or as
 *  7700, Colorado adds the letter of a stretch, Hawaii calls state roads US highways. It is shown where
 *  the state has such a road and the text of this one names no other. */
export function routeText(b: BridgeRecord): string | null {
  const kind = b.routePrefix;
  const filed = (b.routeNumber ?? '').toUpperCase();
  const whole = (ok: (n: number) => boolean) => {
    const digits = b.state === 'CO' ? filed.replace(/[A-Z]$/, '') : filed.replace(/^(?:I|US)-?0*(?=\d)/, '');
    if (!/^\d{1,5}$/.test(digits)) return null;
    const n = Number(digits);
    return ok(n) ? n : b.state === 'WV' && n % 100 === 0 && ok(n / 100) ? n / 100 : null;
  };
  if (kind === '1' || kind === '2') {
    const word = kind === '1' ? 'I' : 'US';
    const here = numbersIn(b.facilityCarried)[word];
    const holds = (n: number | null) => !!n && (here.length ? here.includes(n) : roadsNamedIn(b.state)[word].has(n));
    if (kind === '1') {
      if (b.state === 'HI') return /^H0*(\d+)$/.test(filed) ? `Interstate H-${filed.replace(/^H0*/, '')}` : null;
      if (/^(35[EW]|69[CEW])$/.test(filed)) return `Interstate ${filed}`;
      const n = whole(isInterstate);
      return holds(n) && !['AK', 'PR'].includes(b.state) ? `Interstate ${n}` : null;
    }
    const n = whole(isUs);
    if (n) return holds(n) ? `US Highway ${n}` : null;
    const m = filed.match(/^(\d{1,3})([ABENSTW])$/);
    return m && isUs(Number(m[1])) && holds(Number(m[1])) ? `US Highway ${m[1]}${m[2] === 'B' ? ' Business' : m[2] === 'T' ? ' Truck' : m[2]}` : null;
  }
  const own = { 3: 'State highway', 4: inState('County road', b.state), 5: 'City street', 6: 'Federal lands road', 7: 'State lands road' }[kind];
  if (!own) return null;
  const named = (b.facilityCarried.match(/\d+/g) ?? []).map(Number);
  return (kind === '3' || kind === '4') && /^\d+$/.test(filed) && Number(filed) > 0 && named.includes(Number(filed)) ? `${own} ${filed}` : own;
}

/** item 37 */
const REGISTER: Record<string, string> = {
  1: 'On the National Register of Historic Places',
  2: 'Eligible for the National Register',
  3: 'Possibly eligible, or on a state or local register',
  4: 'Not determined',
  5: 'Not eligible',
};
export const registerText = (code: string | null): string | null => (code ? (REGISTER[code] ?? null) : null);

/** item 113, shortened */
const SCOUR: Record<string, string> = {
  N: 'Not over a waterway',
  U: 'Unknown foundations, not evaluated',
  T: 'Tidal water, not evaluated, low risk',
  9: 'On dry land, above flood level',
  8: 'Stable, scour stays above the footings',
  7: 'Protected by countermeasures',
  6: 'Not yet evaluated',
  5: 'Stable, scour stays within the footings or piles',
  4: 'Stable, but exposed foundations need protection',
  3: 'Scour-critical, foundations unstable in a flood',
  2: 'Scour-critical, extensive scour at the foundations',
  1: 'Scour-critical, failure of a pier or abutment imminent',
  0: 'Scour-critical, the bridge has failed',
};
export const scourText = (code: string | null | undefined): string | null => (code && SCOUR[code] ? `${SCOUR[code]}${/\d/.test(code) ? ` (code ${code})` : ''}` : null);
