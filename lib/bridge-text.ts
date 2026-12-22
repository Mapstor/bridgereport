import { formatNumber } from './format';
import { nameInfo, sameName, designPhrase } from './names';
import { labels } from './labels';
import { wholeBridge } from './sections';
import { getCountyName } from './data';
import { cityByFips, cityPath, cityIndexed, type City } from './cities';
import type { BridgeRecord } from './records';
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
  /** tells parallel spans and sections of one name apart: "northbound", "record 28 0153L" */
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
  const kin = sameName(b.id);
  const dir = road.match(/\b(north|south|east|west)bound\b/)?.[0] ?? null;
  const part = kin.length ? dir ?? `record ${b.structureNumber.trim().replace(/^0+(?=\d)/, '')}` : null;

  const what = isCulvert ? 'culvert' : 'bridge';
  const plainRoad = road.replace(/ (north|south|east|west)bound\b/, '');
  const ref = known ? `the ${trimThe(known)}` : GENERIC.test(plainRoad) || !/[a-z]/i.test(plainRoad) ? `this ${what}` : `the ${plainRoad} ${/bridge$/i.test(plainRoad) ? '' : what}`.trim();

  // titles: what the bridge is called, where it is, inside about 60 characters
  const where = cityRec && b.state !== 'DC' ? cityRec.name : county && county !== stateName ? county : null;
  let metaTitle: string;
  if (known) {
    const own = `${trimThe(known)}${part ? ` (${part})` : ''}`;
    const tries = [`${own}: Length, Traffic and Condition Rating`, `${own}: Length and Condition, ${b.state}`, `${own}, ${where ? `${where}, ` : ''}${b.state}`, `${own}, ${b.state}`];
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
      ...(shut ? [`${plainRoad}${noun} over ${first}, ${where ? `${where}, ` : ''}${b.state}${shut}`, `${plainRoad}${noun}, ${where ? `${where}, ` : ''}${b.state}${shut}`, `${plainRoad}${noun}, ${b.state}${shut}`] : []),
      `${plainRoad}${noun}${way} over ${over}, ${where ? `${where}, ` : ''}${b.state}`,
      `${plainRoad}${noun}${way} over ${first}, ${where ? `${where}, ` : ''}${b.state}`,
      `${plainRoad}${noun} over ${first}, ${where ? `${where}, ` : ''}${b.state}`,
      `${plainRoad} over ${first}, ${where ? `${where}, ` : ''}${b.state}`,
      `${plainRoad} over ${first}, ${b.state}`,
    ];
    metaTitle = over ? tries.find((t) => t.length <= LIMIT) ?? tries[tries.length - 1] : `${road}${noun}, ${where ? `${where}, ` : ''}${b.state}`;
  }

  const seen = monthYear(b.inspect);
  const bits = [
    b.lowestRating != null
      ? `Rated ${b.conditionCategory}: lowest element ${b.lowestRating} of 9${seen ? ` at the ${seen} inspection` : ''}.`
      : `Not rated in the 2025 inventory.`,
    [b.yearBuilt ? `Built in ${b.yearBuilt}` : null, b.lengthFt ? `${formatNumber(Math.round(b.lengthFt))} ft long` : null, b.adt ? `${formatNumber(b.adt)} vehicles a day` : null].filter(Boolean).join(', ') + '.',
    `${cap(STATUS[b.status]?.split(' (')[0] ?? 'status not filed')}.`,
  ];
  if (known) bits.unshift(`${road}${over ? ` over ${over}` : ''}, ${b.stateName}.`);
  let metaDescription = bits.join(' ');
  if (metaDescription.length > 160) metaDescription = bits.slice(0, -1).join(' ');
  if (metaDescription.length > 160) metaDescription = bits.slice(1).join(' ');

  const heading = known ?? (GENERIC.test(plainRoad) && over ? `${isCulvert ? 'Culvert' : 'Bridge'} over ${over}` : `${plainRoad}${isCulvert || /bridge$/i.test(plainRoad) || !over ? '' : ' Bridge'}${over ? ` over ${over}` : ''}${dir ? `, ${dir}` : ''}`);
  return { title: known ?? filed, heading, road, over, filed, known, ref, county, city, place, isCulvert, part, metaTitle, metaDescription };
}

export const detour = (km: number) => {
  const mi = Math.max(1, Math.round(km * 0.621371));
  return `${mi} ${mi === 1 ? 'mile' : 'miles'}`;
};
const ft = (v: number) => `${formatNumber(Math.round(v))} feet`;

/** questions people type about a bridge, answered from its record */
export function bridgeQuestions(b: BridgeRecord, t: BridgeText): [string, string][] {
  const out: [string, string][] = [];
  const Ref = cap(t.ref);
  const seen = monthYear(b.inspect);
  const kin = sameName(b.id).length;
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
  const mat = b.materialName && !/^(other|unknown)/i.test(b.materialName) ? `${b.materialName.toLowerCase().replace(/ continuous$/, '').replace('wood or timber', 'timber')} ` : '';
  const design = isCulvert ? '' : designPhrase(b.designTypeName);
  const n = b.lengthFt ? formatNumber(Math.round(b.lengthFt)) : '';
  const text = `${n ? `${n}-foot ` : ''}${mat}${design ? `${design} ` : ''}${isCulvert ? 'culvert' : 'bridge'}`;
  return `${/^(8|11,|11-|18,|18-|[aeiou])/i.test(text) ? 'an' : 'a'} ${text}`;
}

export { cityPath };
