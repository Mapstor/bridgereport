import { formatNumber } from './format';
import { nameInfo, designPhrase, sharedName } from './names';
import { materialWord } from './codes';
import { labels } from './labels';
import { wholeBridge } from './sections';
import { getCountyName } from './data';
import { cityByFips, cityPath, cityIndexed, type City } from './cities';
import { countyRecords, kinOf, type BridgeRecord } from './records';
import { kindOf } from '@/components/look/BridgeElevation';

// Wording shared by a bridge's page, its title, description, schema and share card.

/** item 41, how a sentence says it */
export const STATUS: Record<string, string> = {
  A: 'open with no restriction',
  B: 'open, with a load posting recommended but not in place',
  D: 'open with temporary shoring or supports',
  E: 'closed, with a temporary bridge carrying its traffic',
  G: 'new and not yet open to traffic',
  K: 'closed to all traffic',
  P: 'open, posted with a load limit',
  R: 'open, posted for another restriction (speed or number of vehicles)',
};

/** items 58–62, shortened from the FHWA Coding Guide */
export const RATING_MEANS: Record<number, string> = {
  9: 'excellent condition',
  8: 'very good, no problems noted',
  7: 'good, some minor problems',
  6: 'satisfactory, minor deterioration of structural elements',
  5: 'fair, main elements sound but with minor section loss, cracking, spalling or scour',
  4: 'poor, advanced section loss, deterioration, spalling or scour',
  3: 'serious, deterioration has seriously affected main structural elements and local failures are possible',
  2: 'critical, advanced deterioration of main structural elements; it may have to be closed unless closely monitored',
  1: 'imminent failure, major deterioration in critical elements; closed to traffic until corrected',
  0: 'failed, out of service and beyond corrective action',
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "2023-05" → "May 2023" */
export const monthYear = (m: string | null) => (m ? `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}` : null);

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const trimThe = (n: string) => n.replace(/^the /i, '');

export interface BridgeText {
  /** link text: the name people use, else road over crossing */
  title: string;
  /** H1: "Roscoe Road Bridge over Rock River", the way people look for it */
  heading: string;
  /** "Ryerson Road" */
  road: string;
  /** "Cedar Creek" */
  over: string;
  /** "Ryerson Road over Cedar Creek" */
  filed: string;
  /** the name people use, when it is known */
  known: string | null;
  /** how a sentence refers to it: "the Golden Gate Bridge", "the Ryerson Road bridge" */
  ref: string;
  county: string | null;
  city: City | null;
  /** "Muskegon County, Michigan" */
  place: string;
  isCulvert: boolean;
  /** tells parallel spans and sections of one name apart: "northbound", "2 of 5" */
  part: string | null;
  metaTitle: string;
  metaDescription: string;
}

const LIMIT = 62;
/** a road without a name of its own: the bridge is then known by what it crosses */
const GENERIC = /^(unnamed|local|farm-to-market|county|township|town|city|private|access|frontage|service|rural|forest|public)?\s?(road|roads|street|highway|route|drive|lane)$/i;

export function bridgeText(b: BridgeRecord): BridgeText {
  const info = nameInfo(b.id);
  const known = info?.name ?? null;
  const { road, over } = labels(b.id, b.facilityCarried, b.featuresIntersected);
  const filed = over ? `${road} over ${over}` : road;
  const county = getCountyName(b.state, b.countyFips);
  const cityRec = cityByFips(b.state, b.city);
  const city = cityRec && cityIndexed(cityRec) ? cityRec : null;
  const isCulvert = kindOf(b.designTypeName) === 'culvert';
  const stateName = b.stateName;
  const place = b.state === 'DC' ? 'Washington, D.C.' : `${cityRec ? `${cityRec.name}, ` : county && county !== stateName ? `${county}, ` : ''}${stateName}`;

  // twins and sections share a name; say which one this is
  const kin = kinOf(b);
  const dir = road.match(/\b(north|south|east|west)bound\b/i)?.[0].toLowerCase() ?? null;
  // the longest record stands for the bridge and keeps the plain name
  const size = (x: { lengthFt?: number | null }) => x.lengthFt ?? 0;
  const order = [b, ...kin].sort((x, y) => size(y) - size(x) || x.id.localeCompare(y.id));
  const no = order.findIndex((x) => x.id === b.id) + 1;
  const part = !kin.length ? null : dir ?? (no > 1 ? `${no} of ${order.length}` : null);

  const what = isCulvert ? 'culvert' : 'bridge';
  const plainRoad = road.replace(/ (north|south|east|west)bound\b/, '');
  const ref = known ? `the ${trimThe(known)}` : GENERIC.test(plainRoad) || !/[a-z]/i.test(plainRoad) ? `this ${what}` : `the ${plainRoad} ${/bridge$/i.test(plainRoad) ? '' : what}`.trim();

  // titles: what the bridge is called, where it is, inside about 60 characters
  const where = cityRec && b.state !== 'DC' ? cityRec.name : county && county !== stateName ? county : null;
  let metaTitle: string;
  if (known) {
    // many towns have a Veterans Memorial Bridge: the place goes into the title
    const own = `${trimThe(known)}${part ? ` (${part})` : ''}`;
    const at = `${where && !own.includes(where) ? `${where}, ` : ''}${b.state}`;
    const tries = [`${own}, ${at}: Length, Traffic and Rating`, `${own}, ${at}: Length and Condition`, `${own}, ${at}: Condition`, `${own}, ${at}`, `${own}, ${b.state}`];
    metaTitle = tries.find((t) => t.length <= LIMIT) ?? tries[tries.length - 1];
  } else {
    const noun = isCulvert ? '' : /bridge$/i.test(plainRoad) ? '' : ' Bridge';
    const first = over.split(', ')[0];
    const nameless = GENERIC.test(plainRoad) && !!over;
    const way = dir ? ` (${dir})` : '';
    // people look a closed bridge up to learn that it is closed; the date says how old the word is
    const shut = b.status === 'K' && b.inspect ? `: Closed as of ${MONTHS[Number(b.inspect.slice(5)) - 1].slice(0, 3)} ${b.inspect.slice(0, 4)}` : null;
    const tries = [
      ...(nameless ? [`${isCulvert ? 'Culvert' : 'Bridge'} over ${over}, ${where ? `${where}, ` : ''}${b.state}${shut ?? ''}`, `${isCulvert ? 'Culvert' : 'Bridge'} over ${first}, ${where ? `${where}, ` : ''}${b.state}${shut ?? ''}`, `${isCulvert ? 'Culvert' : 'Bridge'} over ${first}, ${where ? `${where}, ` : ''}${b.state}`] : []),
      ...(shut
        ? [
            `${plainRoad}${noun} over ${first}, ${where ? `${where}, ` : ''}${b.state}${shut}`,
            `${plainRoad}${noun} over ${first}, ${b.state}${shut}`,
            `${plainRoad} over ${first}, ${b.state}${shut}`,
            `${plainRoad} over ${first}${shut}`,
            `${plainRoad}${noun}, ${where ? `${where}, ` : ''}${b.state}${shut}`,
            `${plainRoad}${noun}, ${b.state}${shut}`,
          ]
        : []),
      `${plainRoad}${noun}${way} over ${over}, ${where ? `${where}, ` : ''}${b.state}`,
      `${plainRoad}${noun}${way} over ${first}, ${where ? `${where}, ` : ''}${b.state}`,
      `${plainRoad}${noun} over ${first}, ${where ? `${where}, ` : ''}${b.state}`,
      `${plainRoad} over ${first}, ${where ? `${where}, ` : ''}${b.state}`,
      `${plainRoad} over ${first}, ${b.state}`,
    ];
    // a closed bridge may run a little longer: what it crosses tells it from the next one
    metaTitle = over ? tries.find((t) => t.length <= (shut ? LIMIT + 6 : LIMIT)) ?? tries[tries.length - 1] : `${road}${noun}, ${where ? `${where}, ` : ''}${b.state}`;
  }

  // what it is and where, its rating, then its figures, inside 160 characters
  const seen = monthYear(b.inspect);
  const here = b.state === 'DC' ? 'Washington, D.C.' : `${where ? `${where}, ` : ''}${b.state}`;
  // twins say which one they are
  const who = known ? `${trimThe(known)}${part ? `, ${part.endsWith('bound') ? part : `record ${part}`}` : ''}` : filed;
  const shutNow = b.status === 'K' || b.status === 'E';
  const score = b.lowestRating != null ? `rated ${b.conditionCategory}, ${b.lowestRating} of 9 at its lowest` : 'not rated in the 2025 inventory';
  const facts = [b.yearBuilt ? `Built in ${b.yearBuilt}` : null, b.lengthFt ? `${formatNumber(Math.round(b.lengthFt))} ft long` : null, b.adt ? `${formatNumber(b.adt)} vehicles a day` : null].filter(Boolean).join(', ');
  const status = b.status && STATUS[b.status] ? `${cap(STATUS[b.status].split(' (')[0])}.` : '';
  const say = (w: string, month: boolean, end: boolean) => {
    const when = month && seen ? seen : null;
    const lead = shutNow ? `closed${when ? ` as of ${when}` : ''}, ${score}` : `${score}${when && b.lowestRating != null ? ` (${when})` : ''}`;
    return `${w}, ${here}: ${lead}.${facts ? ` ${facts}.` : ''}${end && status && !shutNow ? ` ${status}` : ''}`;
  };
  const whos = [...(known && road && road !== known ? [`${who} (${filed})`] : []), who, ...(over.includes(', ') ? [`${known ? who : `${road} over ${over.split(', ')[0]}`}`] : [])];
  // a load limit is worth the room, "open with no restriction" is not
  const lines = whos.flatMap((w) => [say(w, true, true), ...(b.status !== 'A' && !shutNow ? [say(w, false, true)] : []), say(w, true, false), say(w, false, false)]);
  const metaDescription = lines.find((x) => x.length <= 160) ?? lines[lines.length - 1];

  // the headline says where it stands unless the name alone does
  const spot = where && where !== b.stateName ? `, ${where}` : '';
  const what_ = isCulvert ? 'Culvert' : 'Bridge';
  const heading = known
    ? `${known}${sharedName(known) && !known.includes(where ?? '-') ? spot : ''}`
    : GENERIC.test(plainRoad) && over
      ? `${what_} over ${over}${spot}`
      : `${plainRoad}${isCulvert || /bridge$/i.test(plainRoad) || !over ? '' : ' Bridge'}${dir ? ` (${dir})` : ''}${over ? ` over ${over}` : ''}${spot}`;
  return { title: known ?? filed, heading, road, over, filed, known, ref, county, city, place, isCulvert, part, metaTitle, metaDescription };
}

/** What tells a bridge from the others of its county with the same title: the direction it carries,
 *  its year, its length, and at last its number. */
function apart(b: BridgeRecord, same: BridgeRecord[]): string {
  const alone = (v: (x: BridgeRecord) => string | null) => {
    const own = v(b);
    return own && same.every((x) => x.id === b.id || v(x) !== own) ? own : null;
  };
  return (
    alone((x) => labels(x.id, x.facilityCarried, x.featuresIntersected).road.match(/\b(north|south|east|west)bound\b/i)?.[0].toLowerCase() ?? null) ??
    alone((x) => (x.yearBuilt ? `built ${x.yearBuilt}` : null)) ??
    alone((x) => (x.lengthFt ? `${formatNumber(Math.round(x.lengthFt))} ft` : null)) ??
    `No. ${b.structureNumber.trim().replace(/^0+(?=\d)/, '')}`
  );
}

const titled = new Map<string, Map<string, BridgeRecord[]>>();
/** the records of its county that would have the same title, or the same headline */
function namesakes(b: BridgeRecord, t: BridgeText, what: 'metaTitle' | 'heading' = 'metaTitle'): BridgeRecord[] {
  const key = `${b.state}-${b.countyFips}`;
  let by = titled.get(key);
  if (!by) {
    by = new Map();
    for (const x of countyRecords(b.state, b.countyFips)) {
      const text = bridgeText(x);
      for (const k of ['metaTitle', 'heading'] as const) by.set(`${k} ${text[k]}`, [...(by.get(`${k} ${text[k]}`) ?? []), x]);
    }
    if (titled.size > 40) titled.clear();
    titled.set(key, by);
  }
  return by.get(`${what} ${t[what]}`) ?? [];
}

/** the page's headline: records that share a name, or a road and a crossing, say which one they are */
export function bridgeHeadline(b: BridgeRecord, t: BridgeText): string {
  if (t.known) return t.part ? `${t.heading} (${t.part})` : t.heading;
  const same = namesakes(b, t, 'heading');
  const mark = same.length > 1 ? apart(b, same) : null;
  return mark && !mark.endsWith('bound') ? `${t.heading} (${mark})` : t.heading;
}

/** title and description of a bridge's page, both unlike those of any other */
export function bridgeMeta(b: BridgeRecord, t: BridgeText): { title: string; description: string } {
  const same = namesakes(b, t);
  if (same.length < 2) return { title: t.metaTitle, description: t.metaDescription };
  const mark = apart(b, same);
  const again = same.some((x) => x.id !== b.id && bridgeText(x).metaDescription === t.metaDescription);
  return { title: `${t.metaTitle} (${mark})`, description: again ? `${t.metaDescription.replace(/ [A-Z][^.]*\.$/, '')} Structure ${b.structureNumber.trim().replace(/^0+(?=\d)/, '')}.` : t.metaDescription };
}

export const detour = (km: number) => {
  const mi = Math.max(1, Math.round(km * 0.621371));
  return `${mi} ${mi === 1 ? 'mile' : 'miles'}`;
};
const ft = (v: number) => `${formatNumber(Math.round(v))} feet`;

/** questions people type about a bridge, answered from its record */
export function bridgeQuestions(b: BridgeRecord, t: BridgeText): [string, string][] {
  const out: [string, string][] = [];
  const seen = monthYear(b.inspect);
  const kin = kinOf(b).length;
  if (b.lengthFt && (t.known || b.lengthFt >= 500)) {
    const mi = b.lengthFt / 5280;
    const size = `${ft(b.lengthFt)}${mi >= 0.5 ? ` (${mi.toFixed(2)} miles, ${formatNumber(Math.round(b.lengthM ?? 0))} meters)` : ` (${formatNumber(Math.round(b.lengthM ?? 0))} meters)`}`;
    const whole = wholeBridge(b.id);
    out.push([
      `How long is ${t.ref}?`,
      whole
        ? `The whole crossing is ${(whole.lengthFt / 5280).toFixed(1)} miles (${ft(whole.lengthFt)}): the inventory files it as ${whole.parts} records end to end, and this one covers ${size}.`
        : kin && !t.part?.endsWith('bound')
          ? `This record covers ${size}. The inventory files the bridge as more than one structure, so the whole crossing can be longer.`
          : `${size}, measured as structure length in the National Bridge Inventory${b.maxSpanFt && b.maxSpanFt < b.lengthFt * 0.98 ? `. Its longest span is ${ft(b.maxSpanFt)}` : ''}.`,
    ]);
  }
  out.push([
    `What condition is ${t.ref} in?`,
    b.lowestRating != null
      ? `It is rated ${b.conditionCategory}${seen ? ` from its ${seen} inspection` : ''}: the lowest score among its main elements is ${b.lowestRating} of 9 (${RATING_MEANS[b.lowestRating]}).`
      : 'The 2025 National Bridge Inventory carries no condition rating for it.',
  ]);
  if (STATUS[b.status]) {
    out.push([
      `Is ${t.ref} open?`,
      `The 2025 inventory files it as ${STATUS[b.status]}${seen ? `, as of its ${seen} inspection` : ''}. Closures since then do not show here; ask the ${ownerWord(b)}.${b.detourKm && b.detourKm < 199 ? ` The filed detour around it is ${detour(b.detourKm)}.` : ''}`,
    ]);
  }
  if (b.yearBuilt) out.push([`When was ${t.ref} built?`, `In ${b.yearBuilt}${b.yearReconstructed ? `, with a reconstruction in ${b.yearReconstructed}` : ''}.`]);
  if (b.adt) out.push([`How many vehicles use ${t.ref}?`, `About ${formatNumber(b.adt)} a day${b.adtYear ? `, from a ${b.adtYear} count` : ''}${b.truckPct ? `; ${b.truckPct}% are trucks` : ''}.`]);
  out.push([`Where is ${t.ref}?`, `In ${t.place}${b.location ? `. The inventory describes the spot as “${b.location}”` : ''}${b.lat != null && b.lon != null ? `, at ${b.lat.toFixed(5)}, ${b.lon.toFixed(5)}` : ''}.`]);
  return out;
}

function ownerWord(b: BridgeRecord): string {
  const o = b.ownerName.toLowerCase();
  if (/state highway/.test(o)) return `${b.stateName} transportation department`;
  if (/county/.test(o)) return 'county road department';
  if (/town|township/.test(o)) return 'town';
  if (/city|municipal/.test(o)) return 'city';
  if (/toll/.test(o)) return 'toll authority that owns it';
  return 'owner';
}

/** "a 30-foot steel girder bridge", "an 8,997-foot suspension bridge" */
export function describe(b: BridgeRecord, isCulvert: boolean): string {
  const mat = materialWord(b);
  const design = isCulvert ? '' : designPhrase(b.designTypeName);
  const n = b.lengthFt ? formatNumber(Math.round(b.lengthFt)) : '';
  const text = `${n ? `${n}-foot ` : ''}${mat ? `${mat} ` : ''}${design ? `${design} ` : ''}${isCulvert ? 'culvert' : 'bridge'}`;
  return `${/^(8|11,|11-|18,|18-|[aeiou])/i.test(text) ? 'an' : 'a'} ${text}`;
}

export { cityPath };
