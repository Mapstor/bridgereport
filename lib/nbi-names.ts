// Readable forms of the inventory's road (item 7) and crossing (item 6A) text, which states file
// in capitals with their own abbreviations: "RYERSON ROAD" / "CEDAR CRK" → "Ryerson Road" /
// "Cedar Creek". Only unambiguous abbreviations are spelled out; the filed text stays on the
// record page.

const STATES = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA PR RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));
const KEEP = new Set(
  'US SR CR SH FM RM PR TR CTH STH USH CSAH MSAS NE NW SE SW RR CSX CSXT NS BNSF UP UPRR SPRR ATSF KCS CN CP GTW GTWRR NSRR NSRC BIA FDR MLK JFK LBJ II III IV VI VII VIII IX HOV LRT MBTA MTA MNRR LIRR NYCTA PATH SEPTA BART RTA DART MARTA PATCO CSS USFS TVA BLM FAS FAU FAP NFA IRR ML FR LRD NHS CTA RTD UTA'.split(' ')
);
const SMALL = new Set(['of', 'the', 'and', 'at', 'over', 'on', 'to', 'in', 'by', 'near', 'de', 'del', 'la', 'under', 'from', 'with']);
const BOUND: Record<string, string> = {
  NB: 'northbound', SB: 'southbound', EB: 'eastbound', WB: 'westbound', NBL: 'northbound', SBL: 'southbound', EBL: 'eastbound', WBL: 'westbound',
  'N/B': 'northbound', 'S/B': 'southbound', 'E/B': 'eastbound', 'W/B': 'westbound', 'N.B.': 'northbound', 'S.B.': 'southbound', 'E.B.': 'eastbound', 'W.B.': 'westbound',
  NORT: 'northbound', SOUT: 'southbound', NORTHB: 'northbound', SOUTHB: 'southbound', EASTB: 'eastbound', WESTB: 'westbound',
  NORTHBO: 'northbound', SOUTHBO: 'southbound', EASTBO: 'eastbound', WESTBO: 'westbound', NORTHBOU: 'northbound', SOUTHBOU: 'southbound', EASTBOU: 'eastbound', WESTBOU: 'westbound',
  NORTHBOUN: 'northbound', SOUTHBOUN: 'southbound', EASTBOUN: 'eastbound', WESTBOUN: 'westbound',
  NORTHBOUND: 'northbound', SOUTHBOUND: 'southbound', EASTBOUND: 'eastbound', WESTBOUND: 'westbound',
};
const ROAD_END: Record<string, string> = {
  RD: 'Road', ROA: 'Road', HY: 'Highway', ST: 'Street', STR: 'Street', AVE: 'Avenue', AV: 'Avenue', AVEN: 'Avenue', BLVD: 'Boulevard', BLV: 'Boulevard', BVD: 'Boulevard', DR: 'Drive', LN: 'Lane', LA: 'Lane', HWY: 'Highway', PKWY: 'Parkway',
  PKY: 'Parkway', PWY: 'Parkway', CT: 'Court', PL: 'Place', TPK: 'Turnpike', TPKE: 'Turnpike', EXPWY: 'Expressway', EXPY: 'Expressway', EXWAY: 'Expressway', EXPWAY: 'Expressway', FRWY: 'Freeway',
  FWY: 'Freeway', CIR: 'Circle', CSWY: 'Causeway', VIAD: 'Viaduct', BR: 'Bridge', BRG: 'Bridge', BRDG: 'Bridge', BRDGE: 'Bridge', BRIDG: 'Bridge', CONN: 'Connector', TRL: 'Trail', TER: 'Terrace', XING: 'Crossing', PIKE: 'Pike',
};
const ROAD_ANY: Record<string, string> = { TWP: 'Township', CNTY: 'County', MEM: 'Memorial', MEML: 'Memorial', HWY: 'Highway', RTE: 'Route', RT: 'Route', JCT: 'Junction', BUS: 'Business' };
const WATER_END: Record<string, string> = {
  CR: 'Creek', CK: 'Creek', CRK: 'Creek', CREE: 'Creek', CRE: 'Creek', CREEK: 'Creek', RV: 'River', RIV: 'River', RVR: 'River', RIVR: 'River', RIVE: 'River', RIVER: 'River', R: 'River', BR: 'Branch', BRNCH: 'Branch', BRAN: 'Branch', FK: 'Fork',
  FRK: 'Fork', DTCH: 'Ditch', DT: 'Ditch', CHAN: 'Channel', CHNL: 'Channel', CNL: 'Canal', CAN: 'Canal', STRM: 'Stream', TRIB: 'Tributary', LK: 'Lake', RD: 'Road', ST: 'Street', AVE: 'Avenue', AV: 'Avenue', BLVD: 'Boulevard', DR: 'Drive',
  HWY: 'Highway', PKWY: 'Parkway', LN: 'Lane', RR: 'Railroad', RWY: 'Railway', RY: 'Railway', OFLOW: 'Overflow', REL: 'Relief', SL: 'Slough', SLU: 'Slough', GUL: 'Gulch', HOL: 'Hollow', CYN: 'Canyon', DRN: 'Drain', SWP: 'Swamp', BYU: 'Bayou', BAYO: 'Bayou', BAYOUS: 'Bayous', BK: 'Brook', RES: 'Reservoir',
};
const DIR: Record<string, string> = { N: 'North', S: 'South', E: 'East', W: 'West', NO: 'North', SO: 'South', EA: 'East', MID: 'Middle', LIT: 'Little', LTL: 'Little' };
// read the same in a road and in a crossing, wherever they stand
const ANYWHERE: Record<string, string> = { RDS: 'Roads', STS: 'Streets', LOC: 'Local', RMP: 'Ramp', RMPS: 'Ramps', FRTG: 'Frontage', FRNTG: 'Frontage', RV: 'River', RIV: 'River', RVR: 'River', CRK: 'Creek', TENN: 'Tennessee', MISS: 'Mississippi', INTERCHG: 'Interchange', UNDERCRSG: 'Undercrossing', FLDWY: 'Floodway', FLDWAY: 'Floodway' };
const FORKISH = new Set(['FK', 'FORK', 'FRK', 'BR', 'BRANCH', 'PRONG', 'CHANNEL', 'CHAN', 'CANAL', 'ARM', 'TRIB']);

const bare = (t: string) => t.replace(/[.,;:]+$/, '').toUpperCase();

function cap(t: string): string {
  if (/^Mc[A-Z]{3,}$/.test(t)) return t.slice(0, 3) + t.slice(3).toLowerCase(); // "McEVER"
  if (/[a-z]/.test(t) && !/^[a-z]+$/.test(t)) return t; // already cased by the state
  const u = t.toUpperCase();
  if (/^\(?[^AEIOUY\d]{2,}\)?$/.test(u) && /[A-Z]{2}/.test(u)) return u; // no vowel: an abbreviation (HCFCD, CST)
  if (/^\d+(ST|ND|RD|TH)$/.test(u)) return u.toLowerCase();
  if (/\d/.test(u)) return u;
  return u
    .toLowerCase()
    .replace(/(^|[-/(.])([a-z])/g, (_, a, b) => a + b.toUpperCase())
    .replace(/^(O|D|L)'([a-z])/i, (_, a, b) => `${a.toUpperCase()}'${b.toUpperCase()}`)
    .replace(/^Mc([a-z])/, (_, a) => `Mc${a.toUpperCase()}`);
}

/** route numbers as signs write them, whatever the state's prefix */
function route(s: string, st: string): string {
  let t = s;
  t = t.replace(/^(?:INTERSTATE(?: HIGHWAY| ROUTE)?|IS|IH|FAI|RTE I|I)[\s-]*0*(\d{1,3})(?=\D|$)/i, 'I-$1');
  if (st === 'OH' || st === 'IN') t = t.replace(/^IR[\s-]*0*(\d{1,3})(?=\D|$)/i, 'I-$1');
  t = t.replace(/^(?:USR|USH|U\.?\s?S\.?)(?:\s*(?:HIGHWAY|HWY|ROUTE|RTE|RT))?[\s-]*0*(\d{1,3})(?=\D|$)/i, 'US $1');
  t = t.replace(/^(?:S\.H\.|SH)[\s-]*0*(\d{1,4})(?=\D|$)/i, 'SH $1').replace(/^(?:S\.R\.|SR)[\s-]*0*(\d{1,4})(?=\D|$)/i, 'SR $1');
  if (st === 'NY' || st === 'NJ' || st === 'CT') t = t.replace(/^(?:RTE|RT|ROUTE)\.?\s+0*(\d{1,3}[A-Z]?)(?=\W|$)/i, 'Route $1');
  t = t.replace(new RegExp(`^${st}\\s+(?:ROUTE|RTE|RT)\\s+0*(\\d{1,3}[A-Z]?)(?=\\W|$)`, 'i'), st === 'MA' || st === 'CT' || st === 'NJ' || st === 'NY' ? 'Route $1' : `${st} $1`);
  if (st === 'MA') t = t.replace(/^ST\s+(\d{1,3}\s?[A-Z]?)(?=\W|$)/i, (_, n) => `Route ${n.replace(/\s/g, '')}`);
  t = t.replace(/^([A-Z]{2})[\s-]*0*(\d{1,4})(?=\D|$)/i, (m, a, n) => (STATES.has(a.toUpperCase()) && a.toUpperCase() === st ? `${a.toUpperCase()} ${n}` : m));
  return t;
}

function tokens(raw: string, st: string, water: boolean): string {
  // letters glued by the filing: "SIXTEENTHSTREET", "RD.EAST" stay as they are
  const list = raw.split(' ').filter(Boolean);
  const lastWord = (() => {
    for (let i = list.length - 1; i >= 0; i--) if (!BOUND[bare(list[i])] && !/^\(/.test(list[i])) return i;
    return list.length - 1;
  })();
  const word = (tok: string, i: number): string => {
    const b = bare(tok).replace(/^\(|\)$/g, '');
    const tail = tok.slice(tok.replace(/[.,;:]+$/, '').length).replace(/\./g, '');
    const next = list[i + 1] ? bare(list[i + 1]) : '';
    if (BOUND[tok.toUpperCase()] || BOUND[b]) return (BOUND[tok.toUpperCase()] ?? BOUND[b]) + tail;
    if (/^I-\d/.test(tok)) return tok.toUpperCase();
    if (ANYWHERE[b] && !(b === 'MISS' && !next)) return ANYWHERE[b] + tail;
    if (water) {
      if (i === 0 && (b === 'BR' || b === 'BRANCH') && (next === 'OF' || next === 'TO')) return 'Branch';
      if (b === 'TRIB') return 'Tributary' + tail;
      if (b === 'UNN' || b === 'UNNAMED') return 'Unnamed';
      if (DIR[b] && next && (i === 0 || FORKISH.has(next)) && !/^\d/.test(next)) return DIR[b];
      if (FORKISH.has(b) && b !== 'TRIB' && next && !/^\d/.test(next) && WATER_END[b]) return WATER_END[b];
      if (i === lastWord && i > 0 && WATER_END[b]) return WATER_END[b] + tail;
    } else {
      if (b === 'CO' && (next === 'RD' || next === 'ROAD' || next === 'HWY' || next === 'RTE' || next === 'RT')) return 'County';
      if (i === lastWord && i > 0 && ROAD_END[b] && !/^\d+$/.test(bare(list[i - 1] ?? ''))) return ROAD_END[b] + tail;
      if ((b === 'RD' || b === 'HWY' || b === 'RT' || b === 'RTE') && (/^\d/.test(next) || i === 1)) return b === 'RD' ? 'Road' : b === 'HWY' ? 'Highway' : 'Route';
      if (ROAD_ANY[b]) return ROAD_ANY[b] + tail;
    }
    if (b === 'ST' && next && !/^\d/.test(next) && i < lastWord) return 'St.';
    if (b === 'MT' && next && !/^\d/.test(next)) return 'Mt.';
    if (KEEP.has(b) || (STATES.has(b) && /^\d/.test(next))) return tok.toUpperCase();
    if (/^[A-Z]$/.test(b) || (/^([A-Z])\1$/.test(b) && i === 1)) return b + tail; // initials, Missouri's Route JJ
    if (i > 0 && SMALL.has(tok.toLowerCase())) return tok.toLowerCase();
    return cap(tok).replace(/([A-Za-z]{4,})\.$/, '$1');
  };
  return list
    .map((tok, i) => {
      const w = word(tok, i);
      return (tok.startsWith('(') && !w.startsWith('(') ? '(' : '') + w + (tok.endsWith(')') && !w.endsWith(')') ? ')' : '');
    })
    .join(' ');
}

/** filing quirks that would confuse the word rules */
function tidy(raw: string): string {
  return raw
    .replace(/`/g, "'")
    .replace(/\b([A-Z]{1,3})\s{2,}(\d)/g, '$1 $2') // "I  93"
    .replace(/(\d)(NB|SB|EB|WB)L?\b/g, '$1 $2') // "NC16SBL"
    .replace(/\b(\d+)\s+(ST|ND|RD|TH)\b(?=\s+[A-Z]{2})/g, '$1$2') // "145 TH AVE"
    .replace(/\s*\([^)]*$/, '') // bracket cut off by the field length
    .replace(/\b(US|NC|SC|SR|SH|FM|LA|MD|VA|GA|FL|TX|CC|NJ|NY|PA|OH|WV|NH|VT)-?(\d{1,4})(BYP|BUS|ALT)?\b/g, (_, a, n, x) => `${a} ${n}${x ? ` ${{ BYP: 'Bypass', BUS: 'Business', ALT: 'Alt' }[x as 'BYP' | 'BUS' | 'ALT']}` : ''}`) // "US264BYP"
    .replace(/(\b(?:US|NC|SC|SR|SH|FM|LA|MD|VA|GA|FL|TX|NJ|NY|PA|OH|WV|NH|VT) \d{1,4}(?: Bypass| Business| Alt)?) (?=(?:US|NC|SC|SR|SH|FM|LA|MD|VA|GA|FL|TX|NJ|NY|PA|OH|WV|NH|VT) \d)/g, '$1/') // "US 64 US 264"
    .replace(/\s+(?:NB|EB)\s?&\s?(?:SB|WB)\b/g, '') // both directions
    .replace(/\s+UNDER$/i, '')
    .replace(/\s*\(?\bCLOSED\b\)?/gi, '')
    .replace(/\s+KM\.?\s*\d+(?:\.\d+)?\b/gi, '') // "PR 145 KM 1.0"
    .replace(/(\d)\s+\d+(?:\.\d+)?\s*KM\b/gi, '$1') // "PR 890 0.4 KM"
    .replace(/\s+(?:RT|LT)\.?\s+(?:LANES?|LNS?)\b/gi, '') // "I-26 RT LANE"
    .replace(/_+/g, ' ')
    .trim();
}

/** shorthand one state's inspectors use throughout */
function local(s: string, state: string): string {
  if (state === 'TX')
    return s
      .replace(/\b(IH?|SH|US|LP|BW|SS|FM|RM|LOOP|SPUR)[ -]*(\d+[EW]?)[ -]*([NSEW]B)(?:[ -]*(?:ML|GP|CD))?\b/gi, '$1 $2 $3')
      .replace(/([NSEW]B) FR\b/gi, '$1 FRONTAGE ROAD')
      .replace(/([NSEW]B)\/(?=IH|US|SH|LP)/g, '$1  ')
      .replace(/\bLP[ -]?(?=\d)/gi, 'LOOP ')
      .replace(/\bBW[ -]?8\b/gi, 'BELTWAY 8')
      .replace(/\bSS[ -]?(?=\d)/gi, 'SPUR ')
      .replace(/\s+(?:ML|GP LANES?|MAIN ?LANES?)\b/gi, '')
      .replace(/\bFR\b$/i, 'FRONTAGE ROAD');
  if (state === 'CO') return s.replace(/\s+ML\b/g, '').replace(/\b([NSEW]B)ND\b/g, '$1').replace(/^IRR\d+\s+/, '');
  if (state === 'PA') return pennsylvania(s);
  if (state === 'NY') return newYork(s);
  if (state === 'MO')
    return s
      .replace(/^(IS\s+\d+)\s+([NSEW])$/i, '$1 $2B')
      .replace(/(^|\s)CST\s+/g, '$1') // city street
      .replace(/(^|\s)CRD\s+(?=(?:[NSEW]{1,2}\s)?\d)/g, '$1COUNTY ROAD ')
      .replace(/(^|\s)CRD\s+/g, '$1')
      .replace(/(^|\s)RP\s+(?=(?:IS|US|MO|RT|BU)\s?\d)/g, '$1RAMP ')
      .replace(/\bIS\s?(\d+)([NSEW])\b/g, 'I-$1 $2B')
      .replace(/\b(US|MO|RT)\s?(\d+)([NSEW])\b/g, '$1 $2 $3B')
      .replace(/\bIS\s?(\d+)\b/g, 'I-$1')
      .replace(/^((?:US|MO|RT|RTE)\s+[A-Z0-9]{1,4})\s+[NSEW]$/i, '$1')
      .replace(/^OR\s+(\d+)\s+[NSEW]$/i, 'OUTER ROAD $1')
      .replace(/^(.*[A-Z]{2,}\.? (?:RD|ST|AVE|BLVD|DR|LN|PKWY|PL|CT|TRL|WAY|CIR|TER|ROAD|STREET))\.?\s+[NSEW]$/i, '$1');
  if (state === 'KY') return s.replace(/\s+(?:NON[- ]?CARDINAL|CARDINAL|NC)$/i, '');
  if (state === 'AZ')
    return s
      .replace(/^SR\s*(101|202|303)\s*L\b/i, 'LOOP $1')
      .replace(/^US A\s?(\d+)/i, 'US $1A')
      .replace(/^(?:S (\d{2,3})|(\d{2,3}) S)$/i, (_, a, b) => `SR ${a ?? b}`);
  if (state === 'KS') return s.replace(/\b((?:US|I|K)[ -]?\d+[A-Z]?) (?:HWY|HIGHWAY)\b/gi, '$1');
  if (state === 'NE') return s.replace(/[\s,]+\d{2,3}-\d{3}-[A-Z]\s*$/, '');
  // Minnesota's route systems: county state-aid highway, township road, municipal state-aid street
  if (state === 'MN')
    return s
      .replace(/^(?:CSAH|CR)\s+(?=[A-Z]?\d|[A-Z]\b)/i, 'COUNTY ROAD ')
      .replace(/^(?:T|UT)\s+(?=\d)/i, 'TOWNSHIP ROAD ')
      .replace(/^((?:MSAS|M)\s+\d+)/i, 'CITY STREET ($1)');
  if (state === 'OR')
    return s
      .replace(/^1-(?=(?:105|205|405)\b)/, 'I-')
      .replace(/^(?:HWY|HIGHWAY)\.?\s*0*\d+\s*\((I-\d+)((?:\s*[NSEW]B)?)\)/i, '$1$2')
      .replace(/^(?:HWY|HIGHWAY)\.?\s*0*\d+\s*\(((?:OR|US)\s?\d+\w?)\)/i, '$1')
      .replace(/^(?:HWY|HIGHWAY)\.?\s*0*(\d+)\b/i, (m, n: string) => OREGON[n] ?? m)
      .replace(/^((?:OR|US|I)[- ]?\d+\w?)\s*\((?:HWY|HIGHWAY)\s*\w+\)/i, '$1 ')
      .replace(/\s+CON?$/, ' CONNECTION');
  return s;
}

// New York files its parkways under reference numbers that no sign shows ("RTE 907M"). The location
// column of the same records names them: GCP, BRP, TSP, SMRP, HRP …
const PARKWAYS: Record<string, string> = {
  '906A': 'I-495 service road', '906B': 'I-495 service road',
  '907A': 'Cross Island Parkway', '907B': 'Belt Parkway', '907C': 'Belt Parkway', '907D': 'Belt Parkway', '907E': 'Bethpage State Parkway', '907F': 'Pelham Parkway',
  '907G': 'Bronx River Parkway', '907H': 'Bronx River Parkway', '907K': 'Cross County Parkway', '907L': 'FDR Drive', '907M': 'Grand Central Parkway', '907P': 'Harlem River Drive',
  '907V': 'Henry Hudson Parkway', '907W': 'Hutchinson River Parkway', '908A': 'Hutchinson River Parkway', '908B': 'Jackie Robinson Parkway', '908C': 'Loop Parkway',
  '908E': 'Meadowbrook State Parkway', '908F': 'Mosholu Parkway', '908G': 'Northern State Parkway', '908J': 'Robert Moses Causeway', '908K': 'Sunken Meadow State Parkway',
  '908M': 'Southern State Parkway', '908T': 'Wantagh State Parkway', '947A': 'Lake Ontario State Parkway', '951A': 'LaSalle Expressway', '957A': 'Niagara Scenic Parkway', '957C': 'Niagara Scenic Parkway',
  '987A': 'Lake Welch Parkway', '987C': 'Palisades Interstate Parkway', '987D': 'Saw Mill River Parkway', '987F': 'Sprain Brook Parkway', '987G': 'Taconic State Parkway', '987H': 'Bear Mountain Parkway',
};
function newYork(raw: string): string {
  const s = raw
    .replace(/\b(?:(?:RTE?|ROUTE|SH|NY)\.?\s*)?(\d{3}[A-Z])(?:\1\w*|\s?X\w*|\d\w*)?(?=\W|$)/gi, (m, c: string) => PARKWAYS[c.toUpperCase()] ?? m)
    // the state's reference markers: "495I495IX5C14A04", "22  22 82051019", "86I 14 62013004"
    .replace(/\b(\d{2,3})I(?:\s*\1I\w*|X\w*)(?=\W|$)/g, 'I-$1')
    .replace(/\b(?:RTE?|ROUTE)\s+(\d{2,3})I(?=\W|$)/g, 'I-$1')
    .replace(/\b0*(\d{1,3})([A-Z]?)\s*(?:\d{1,3}[A-Z]?)?\s*\d{4} ?\d{4}(?=\W|$)/g, (_, n: string, x: string) => (x === 'I' ? `I-${n}` : PARKWAYS[n + x] ?? `Route ${n}${x}`))
    .replace(/\b(\d{2,3})I\b(?: X\b)?/g, 'I-$1')
    .replace(/\b((?:[A-Z][a-z]+ )+(?:Parkway|Drive|Causeway|Expressway))\s+\1\b/g, '$1');
  // the field holds 24 characters: a second route cut off at its end says nothing
  return raw.length >= 23 ? s.replace(/(\S)\s{2,}(?:R|RTE?|ROUTE)\b\.?\s*[A-Z]?\d{0,3}$/i, '$1') : s;
}

// Pennsylvania's four-digit state routes: 0001 to 0999 carry the signed number, 1000 and up do not
const PA_US = new Set([1, 6, 11, 13, 15, 19, 20, 22, 30, 40, 62, 119, 202, 209, 219, 220, 222, 224, 322, 422, 522]);
const PA_I = new Set([70, 76, 78, 79, 80, 81, 83, 84, 86, 90, 95, 99, 176, 180, 276, 279, 283, 295, 376, 380, 476, 579, 676]);
const paSign = (n: number) => (PA_I.has(n) ? `I-${n}` : PA_US.has(n) ? `US ${n}` : `PA ${n}`);

function pennsylvania(raw: string): string {
  const s = raw
    .replace(/\s*\(\s*LR[^)]*\)/gi, '') // old legislative route: "SR 0061 (LR 160)"
    .replace(/^ON TSR\s*/i, 'SR ')
    .replace(/\b(?:S\.?\s?R\.?|SR|TRAFFIC ROUTE)\s*0*(\d{1,3})(?![\d])/gi, (_, n) => paSign(Number(n)))
    .replace(/\b((?:I-|US |PA )(\d+))\s+TR\.?\s*0*\2\b/gi, '$1')
    .replace(/\bI[- ]?0*(\d{2,3})(?=\D|$)/g, 'I-$1')
    .replace(/\b((?:I-|US |PA )\d+)\b(?:[\s;,/-]+\1\b)+/gi, '$1')
    .replace(/^((?:I-|US |PA )\d+)(\s+[NSEW]BL?)\s*;\s*\1$/i, '$1$2') // "I-81 NB; SR 0081"
    .replace(/^((?:I-|US |PA )\d+)\s+SH$/, '$1')
    .replace(/^PA TPK\b/i, 'PENNSYLVANIA TURNPIKE')
    .replace(/^T-0*(?=\d)/i, 'TOWNSHIP ROAD ')
    .replace(/^\(([^()]*)\)$/, '$1');
  // "SR 1011 PIERCE ST" is Pierce Street
  return s.replace(/^SR\s*(\d{4})[\s,-]+((?:[NSEW]\.? )?[A-Z][A-Z.' ]*?) (ST|STREET|AVE|AVENUE|AV|RD|ROAD|BLVD|DR|DRIVE|LN|LANE|PIKE|WAY)\.?$/i, (_, n, name, end: string) => `${name} ${ROAD_END[end.toUpperCase()] ?? end} (SR ${n})`);
}

/** the state's own highway numbers that carry one signed route all along */
const OREGON: Record<string, string> = { 1: 'I-5', 6: 'I-84', 9: 'US 101', 61: 'I-405', 64: 'I-205', 70: 'I-82' };

function parts(raw: string): string[] {
  // commas were lost in the federal file: two or more spaces separate features
  return raw
    .replace(/\s*[;*]\s*/g, '  ')
    .replace(/\s*@\s*/g, ' ')
    .split(/\s{2,}|,\s*/)
    .map((p) => p.trim().replace(/^[-–.\s]+|[-–\s]+$/g, ''))
    .filter(Boolean);
}

/** "RYERSON ROAD" → "Ryerson Road", "I0010" → "I-10", "US 17 SB" → "US 17 southbound" */
export function roadName(raw: string | null | undefined, state: string): string {
  // IRR marks a road on the Indian Reservation Roads list; the route follows it
  let s = tidy(local((raw ?? '').replace(/^IRR(?:A\b|FB\b)?\s*[-/]?\s*(?=[A-Z])/i, '').replace(/\bBIA\s+(RTE|ROUTE)\s+/i, 'BIA $1 '), state));
  if (!s) return 'Unnamed road';
  if (state === 'MA') s = s.replace(/^HWY\s{2,}/i, '');
  s = s.replace(/([A-Z]{3,})\s{2,}(?=(?:ROAD|RD|STREET|AVENUE|AVE|BOULEVARD|BLVD|DRIVE|LANE|PARKWAY|PKWY|HIGHWAY|HWY|BRIDGE|TURNPIKE)\.?$)/i, '$1 '); // "CLOVE  ROAD"
  const p = [...new Set(parts(s).map((x) => tokens(route(x, state), state, false)))];
  return (
    p
      .join(', ')
      .replace(/, (north|south|east|west)bound/g, ' $1bound')
      .replace(/^((?:north|south|east|west)bound) ((?:I-|US |[A-Z]{2} |Route )\d+[A-Z]?)$/, '$2 $1') // "WB I 80"
      .replace(/^FM$/, state === 'IA' ? 'Farm-to-market road' : 'FM')
      .replace(/^Local$/, 'Local road')
      .replace(/^No Data Entered$/, 'Unnamed road') || 'Unnamed road'
  );
}

/** "BR OF PERKIOMEN CRK" → "Branch of Perkiomen Creek" */
export function crossingName(raw: string | null | undefined, state: string): string {
  let s = tidy(local(raw ?? '', state));
  if (!s) return '';
  if (state === 'MA') s = s.replace(/^(WATER|HWY|RR|COMB|OTHER)\s+/i, '');
  s = s.replace(/^OVER\s+/i, '');
  if (state === 'PA')
    s = s
      .replace(/[\s,/]+\d{4}-?[A-Z]\d{1,2}\b.*$/, '') // map grid: "ROCK CREEK 3370E08"
      .replace(/\bMON\.?\s*R(IV(ER)?)?\b\.?/gi, 'MONONGAHELA RIVER,')
      .replace(/\bALLEGH?\.?\s*R(IV(ER)?)?\b\.?/gi, 'ALLEGHENY RIVER,')
      .replace(/\bSCHUYL?\.?\s*R(IV(ER)?)?\b\.?/gi, 'SCHUYLKILL RIVER,')
      .replace(/\bSUSQ?\.?\s*R(IV(ER)?)?\b\.?/gi, 'SUSQUEHANNA RIVER,');
  if (state === 'MT') s = s.replace(/[\s,]+0\d{2}$/, ''); // milepost: "JEFFERSON RIVER  063"
  if (/^R\.?\s?R\.?$/i.test(s)) return 'railroad';
  const p = [...new Set(parts(s).map((x) => tokens(route(x, state), state, true)))];
  return p.slice(0, 3).join(', ');
}

/** "Ryerson Road over Cedar Creek" */
export function recordName(b: { facilityCarried: string | null; featuresIntersected: string | null; state: string }): string {
  const over = crossingName(b.featuresIntersected, b.state);
  const road = roadName(b.facilityCarried, b.state);
  return over ? `${road} over ${over}` : road;
}
